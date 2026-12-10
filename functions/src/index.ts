import { createHash, timingSafeEqual } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type CollectionReference,
  type DocumentReference,
} from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https';
import {
  generateMockSubmission,
  generateUserImage,
  isQuotaError,
  judgeSubmission,
} from './ai.js';
import { ROUNDS, type RoundDefinition } from './rounds.js';
import { uploadSubmissionImage } from './storage.js';

initializeApp();

const db = getFirestore();
const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

type AdminActionType =
  | 'verifyPin'
  | 'setLobby'
  | 'startRound'
  | 'closeSubmissions'
  | 'showResults'
  | 'showFinalPodium'
  | 'resetGame';

interface SubmitPromptRequest {
  sessionId?: unknown;
  alias?: unknown;
  prompt?: unknown;
}

interface AdminActionRequest {
  pin?: unknown;
  action?: unknown;
  roundIndex?: unknown;
}

function verifyPinConstantTime(providedPin: string, expectedPin: string): boolean {
  const hashA = createHash('sha256').update(providedPin).digest();
  const hashB = createHash('sha256').update(expectedPin).digest();
  return timingSafeEqual(hashA, hashB);
}

function lobbyPayload() {
  return {
    status: 'lobby' as const,
    roundId: '',
    roundIndex: -1,
    mode: 'replica' as const,
    title: 'Sala de espera',
    promptBrief: 'Escanea el QR, elige tu alias y prepárate para el Duelo de Prompts.',
    targetImageUrl: null,
    durationSec: 0,
    roundEndsAt: null,
    submissionCount: 0,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

async function deleteCollectionInBatches(colRef: CollectionReference): Promise<void> {
  const snapshot = await colRef.get();
  if (snapshot.empty) return;

  const docs = snapshot.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    for (const doc of docs.slice(i, i + 400)) {
      batch.delete(doc.ref);
    }
    await batch.commit();
  }
}

export const healthCheck = onRequest({ region: 'europe-west1' }, (_req, res) => {
  res.json({
    ok: true,
    service: 'sobaofest-duelo-prompts',
    mockAi: process.env.MOCK_AI === 'true',
    imageModel: (process.env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image').trim(),
    judgeModel: (process.env.JUDGE_MODEL || 'gemini-4-hydrogen').trim(),
  });
});

export const submitPrompt = onCall<SubmitPromptRequest>(
  {
    region: 'europe-west1',
    timeoutSeconds: 120,
    memory: '512MiB',
    maxInstances: 40,
    concurrency: 10,
  },
  async (request) => {
    const rawSessionId = typeof request.data?.sessionId === 'string' ? request.data.sessionId.trim() : '';
    const rawAlias = typeof request.data?.alias === 'string' ? request.data.alias.trim() : '';
    const rawPrompt = typeof request.data?.prompt === 'string' ? request.data.prompt.trim() : '';

    if (!SESSION_ID_REGEX.test(rawSessionId)) {
      throw new HttpsError('invalid-argument', 'Sesión inválida. Recarga la página e inténtalo de nuevo.');
    }
    if (rawAlias.length < 1 || rawAlias.length > 24) {
      throw new HttpsError('invalid-argument', 'El alias debe tener entre 1 y 24 caracteres.');
    }
    if (rawPrompt.length < 3 || rawPrompt.length > 300) {
      throw new HttpsError('invalid-argument', 'El prompt debe tener entre 3 y 300 caracteres.');
    }

    const gameRef = db.doc('game/current');
    const playerRef = db.doc(`players/${rawSessionId}`);

    let round: RoundDefinition | undefined;
    let submissionRef: DocumentReference | undefined;

    await db.runTransaction(async (tx) => {
      const gameSnap = await tx.get(gameRef);
      const gameData = gameSnap.data();

      if (!gameSnap.exists || !gameData || gameData.status !== 'open') {
        throw new HttpsError(
          'failed-precondition',
          'No hay ninguna ronda abierta en este momento.'
        );
      }

      const activeRoundId = typeof gameData.roundId === 'string' ? gameData.roundId : '';
      const matchedRound = ROUNDS.find((r) => r.id === activeRoundId);
      if (!matchedRound) {
        throw new HttpsError(
          'failed-precondition',
          'La ronda activa no es válida. Espera a que el organizador la reinicie.'
        );
      }

      const subRef = db.doc(`rounds/${matchedRound.id}/submissions/${rawSessionId}`);
      const subSnap = await tx.get(subRef);
      const existingSub = subSnap.data();

      if (subSnap.exists && existingSub?.status !== 'error') {
        throw new HttpsError('already-exists', 'Ya has enviado tu prompt en esta ronda.');
      }

      const playerSnap = await tx.get(playerRef);
      const isRetryAfterError = subSnap.exists && existingSub?.status === 'error';

      tx.set(subRef, {
        sessionId: rawSessionId,
        alias: rawAlias,
        roundId: matchedRound.id,
        prompt: rawPrompt,
        status: 'processing',
        imageUrl: null,
        score: null,
        judgeComment: null,
        createdAt: FieldValue.serverTimestamp(),
      });

      if (!isRetryAfterError) {
        tx.update(gameRef, {
          submissionCount: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      tx.set(
        playerRef,
        {
          sessionId: rawSessionId,
          alias: rawAlias,
          lastSeenAt: FieldValue.serverTimestamp(),
          ...(playerSnap.exists ? {} : { joinedAt: FieldValue.serverTimestamp() }),
        },
        { merge: true }
      );

      round = matchedRound;
      submissionRef = subRef;
    });

    if (!round || !submissionRef) {
      throw new HttpsError('internal', 'No se pudo inicializar el envío.');
    }

    const activeRound = round;
    const activeSubmissionRef = submissionRef;

    try {
      let imageUrl: string;
      let score: number;
      let judgeComment: string;

      if (process.env.MOCK_AI === 'true') {
        const mock = await generateMockSubmission({
          alias: rawAlias,
          prompt: rawPrompt,
          round: activeRound,
        });
        imageUrl = await uploadSubmissionImage({
          roundId: activeRound.id,
          sessionId: rawSessionId,
          buffer: mock.buffer,
          mimeType: mock.mimeType,
        });
        score = mock.score;
        judgeComment = mock.comment;
      } else {
        const generated = await generateUserImage(rawPrompt, activeRound);
        imageUrl = await uploadSubmissionImage({
          roundId: activeRound.id,
          sessionId: rawSessionId,
          buffer: generated.buffer,
          mimeType: generated.mimeType,
        });
        const judged = await judgeSubmission({
          generatedBuffer: generated.buffer,
          generatedMimeType: generated.mimeType,
          round: activeRound,
          prompt: rawPrompt,
          alias: rawAlias,
        });
        score = judged.score;
        judgeComment = judged.comment;
      }

      const leaderboardRef = db.doc(`leaderboard/${rawSessionId}`);
      await db.runTransaction(async (tx) => {
        const lbSnap = await tx.get(leaderboardRef);
        const lbData = lbSnap.data();

        const prevTotal = typeof lbData?.totalScore === 'number' ? lbData.totalScore : 0;
        const prevRounds = typeof lbData?.roundsPlayed === 'number' ? lbData.roundsPlayed : 0;
        const prevBest = typeof lbData?.bestScore === 'number' ? lbData.bestScore : 0;

        tx.update(activeSubmissionRef, {
          status: 'done',
          imageUrl,
          score,
          judgeComment,
          errorMessage: FieldValue.delete(),
          evaluatedAt: FieldValue.serverTimestamp(),
        });

        tx.set(leaderboardRef, {
          sessionId: rawSessionId,
          alias: rawAlias,
          totalScore: prevTotal + score,
          roundsPlayed: prevRounds + 1,
          bestScore: Math.max(prevBest, score),
          lastImageUrl: imageUrl,
          updatedAt: FieldValue.serverTimestamp(),
        });
      });

      return {
        ok: true,
        roundId: activeRound.id,
        imageUrl,
        score,
        judgeComment,
      };
    } catch (error) {
      logger.error('[submitPrompt] Error procesando envío', {
        roundId: activeRound.id,
        sessionId: rawSessionId,
        error: error instanceof Error ? error.message : String(error),
      });

      const quotaExceeded = isQuotaError(error);
      const friendlyMessage = quotaExceeded
        ? 'La IA está saturada ahora mismo por demasiadas peticiones. Espera unos segundos y vuelve a enviarlo.'
        : 'No se pudo generar tu imagen con ese prompt. Modifícalo un poco e inténtalo de nuevo.';

      await activeSubmissionRef.set(
        {
          status: 'error',
          errorMessage: friendlyMessage,
          evaluatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      throw new HttpsError(quotaExceeded ? 'resource-exhausted' : 'internal', friendlyMessage);
    }
  }
);

export const adminAction = onCall<AdminActionRequest>(
  {
    region: 'europe-west1',
    timeoutSeconds: 60,
    memory: '256MiB',
  },
  async (request) => {
    const providedPin = typeof request.data?.pin === 'string' ? request.data.pin.trim() : '';
    const expectedPin = (process.env.ADMIN_PIN || '2026').trim();

    if (!providedPin || !verifyPinConstantTime(providedPin, expectedPin)) {
      throw new HttpsError('permission-denied', 'PIN incorrecto.');
    }

    const action = request.data?.action as AdminActionType | undefined;
    const gameRef = db.doc('game/current');

    switch (action) {
      case 'verifyPin': {
        return {
          ok: true,
          rounds: ROUNDS,
          mockAi: process.env.MOCK_AI === 'true',
        };
      }

      case 'setLobby': {
        await gameRef.set(lobbyPayload());
        return { ok: true };
      }

      case 'startRound': {
        const gameSnap = await gameRef.get();
        const currentIndex =
          typeof gameSnap.data()?.roundIndex === 'number' ? gameSnap.data()!.roundIndex : -1;

        const targetIndex =
          typeof request.data?.roundIndex === 'number' && Number.isInteger(request.data.roundIndex)
            ? request.data.roundIndex
            : currentIndex + 1;

        if (targetIndex < 0 || targetIndex >= ROUNDS.length) {
          throw new HttpsError(
            'invalid-argument',
            `Índice de ronda fuera de rango (0-${ROUNDS.length - 1}).`
          );
        }

        const round = ROUNDS[targetIndex];
        const existingSubsSnap = await db.collection(`rounds/${round.id}/submissions`).get();

        await gameRef.set({
          status: 'open',
          roundId: round.id,
          roundIndex: targetIndex,
          mode: round.mode,
          title: round.title,
          promptBrief: round.promptBrief,
          targetImageUrl: round.targetImageUrl,
          durationSec: round.durationSec,
          roundEndsAt: Timestamp.fromMillis(Date.now() + round.durationSec * 1000),
          submissionCount: existingSubsSnap.size,
          updatedAt: FieldValue.serverTimestamp(),
        });

        return { ok: true, round };
      }

      case 'closeSubmissions': {
        await gameRef.set(
          {
            status: 'closed',
            roundEndsAt: null,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        return { ok: true };
      }

      case 'showResults': {
        await gameRef.set(
          {
            status: 'results',
            roundEndsAt: null,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        return { ok: true };
      }

      case 'showFinalPodium': {
        await gameRef.set(
          {
            status: 'final',
            roundEndsAt: null,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        return { ok: true };
      }

      case 'resetGame': {
        await Promise.all([
          deleteCollectionInBatches(db.collection('leaderboard')),
          deleteCollectionInBatches(db.collection('players')),
          ...ROUNDS.map((round) =>
            deleteCollectionInBatches(db.collection(`rounds/${round.id}/submissions`))
          ),
        ]);
        await gameRef.set(lobbyPayload());
        return { ok: true };
      }

      default: {
        throw new HttpsError('invalid-argument', 'Acción de administrador no reconocida.');
      }
    }
  }
);
