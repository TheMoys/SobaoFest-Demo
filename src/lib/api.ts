import { httpsCallable } from 'firebase/functions';
import type { RoundDefinition } from '../types/game';
import { functions } from './firebase';

export type AdminActionName =
  | 'verifyPin'
  | 'setLobby'
  | 'startRound'
  | 'closeSubmissions'
  | 'showResults'
  | 'showFinalPodium'
  | 'resetGame';

export interface SubmitPromptResponse {
  ok: boolean;
  roundId: string;
  imageUrl: string;
  score: number;
  judgeComment: string;
}

export interface AdminActionResponse {
  ok: boolean;
  rounds?: RoundDefinition[];
  round?: RoundDefinition;
  mockAi?: boolean;
}

const submitPromptCallable = httpsCallable<
  { sessionId: string; alias: string; prompt: string },
  SubmitPromptResponse
>(functions, 'submitPrompt');

const adminActionCallable = httpsCallable<
  { pin: string; action: AdminActionName; roundIndex?: number },
  AdminActionResponse
>(functions, 'adminAction');

export async function submitPromptCall(payload: {
  sessionId: string;
  alias: string;
  prompt: string;
}): Promise<SubmitPromptResponse> {
  const res = await submitPromptCallable(payload);
  return res.data;
}

export async function adminActionCall(payload: {
  pin: string;
  action: AdminActionName;
  roundIndex?: number;
}): Promise<AdminActionResponse> {
  const res = await adminActionCallable(payload);
  return res.data;
}

export function extractCallableError(err: unknown): string {
  if (!err || typeof err !== 'object') {
    return 'Ha ocurrido un error inesperado. Inténtalo de nuevo.';
  }
  const maybeErr = err as { message?: string; code?: string };
  if (typeof maybeErr.message === 'string' && maybeErr.message.trim()) {
    return maybeErr.message.replace(/^Firebase:\s*/i, '').trim();
  }
  return 'Error al conectar con el servidor del juego.';
}
