import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { logger } from 'firebase-functions/v2';
import type { RoundDefinition } from './rounds.js';

const RETRY_BASE_DELAYS_MS = [1200, 2500, 5000, 9000];

const MOCK_COMMENTS = [
  'Esto tiene más mantequilla que criterio artístico, pero el jurado aprueba el descaro.',
  'Casi clavas el encuadre; la IA le puso alma cántabra donde nadie se la pidió.',
  'Una obra maestra que ni el mismísimo sobao gigante del cosmos sabría digerir.',
  'Minimalismo festivalero con sospechosas vibras de madrugada en Santander.',
  'Buen intento, aunque la composición pide un café con leche bien cargado.',
  'La iluminación está tan épica que ya merece cabeza de cartel en el SobaoFest.',
  'Entre genio incomprendido y accidente de prompt: el público pide bis.',
  'Nivel de detalle sorprendente, salvo por esa física cuántica dudosa del fondo.',
  'Pureza pasiega llevada al extremo digital. Sube al escenario a recoger aplausos.',
  'Si la IA pudiera suspirar antes de renderizar esto, habría pedido vacaciones.',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as Record<string, unknown>;
  if (typeof err.status === 'number') return err.status;
  if (typeof err.code === 'number') return err.code;
  return undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function isQuotaError(error: unknown): boolean {
  const status = getErrorStatus(error);
  if (status === 429) return true;
  const msg = getErrorMessage(error);
  return /429|RESOURCE_EXHAUSTED|rate|quota/i.test(msg);
}

function isRetryableError(error: unknown): boolean {
  const status = getErrorStatus(error);
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return false;
  }
  const msg = getErrorMessage(error);
  if (/INVALID_ARGUMENT|SAFETY|PROHIBITED|BLOCKED|API key not valid|limit:\s*0/i.test(msg)) {
    return false;
  }
  if (status === 429 || status === 500 || status === 503) {
    return true;
  }
  return /429|RESOURCE_EXHAUSTED|UNAVAILABLE|rate|quota|overloaded|fetch failed|ETIMEDOUT/i.test(
    msg
  );
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  label: string,
  maxAttempts = 4
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isRetryableError(error) || attempt >= maxAttempts) {
        throw error;
      }
      const baseDelay =
        RETRY_BASE_DELAYS_MS[Math.min(attempt - 1, RETRY_BASE_DELAYS_MS.length - 1)];
      const jitter = Math.floor(Math.random() * 600);
      const delayMs = baseDelay + jitter;
      logger.warn(
        `[withRetry:${label}] Intento ${attempt}/${maxAttempts} fallido; reintentando en ${delayMs}ms`,
        { error: getErrorMessage(error) }
      );
      await sleep(delayMs);
    }
  }
  throw lastError;
}

export function getGenAI(apiVersion?: 'v1' | 'v1beta'): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'PON_AQUI_TU_API_KEY' || apiKey === 'tu_api_key_de_gemini_aqui') {
    throw new Error(
      'Falta configurar GEMINI_API_KEY real en functions/.env (o activar MOCK_AI=true).'
    );
  }
  return new GoogleGenAI({ apiKey, ...(apiVersion ? { apiVersion } : {}) });
}

function inferMimeTypeFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function generateUserImage(
  prompt: string,
  round: RoundDefinition
): Promise<{ buffer: Buffer; mimeType: string }> {
  const ai = getGenAI('v1beta');
  const imageModel = (process.env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image').trim();
  const modeHint =
    round.mode === 'replica'
      ? 'Recreate the visual scene faithfully from the description, clean composition, vibrant lighting, no garbled text or watermarks.'
      : 'Create a bold, colorful festival-grade visual artwork matching the concept, crisp composition, no garbled watermarks.';
  const finalPrompt = `${prompt.trim()}\n\nArt direction: ${modeHint}`;

  return withRetry(async () => {
    if (imageModel.startsWith('imagen-')) {
      const response = await ai.models.generateImages({
        model: imageModel,
        prompt: finalPrompt,
        config: {
          numberOfImages: 1,
          aspectRatio: '1:1',
          outputMimeType: 'image/jpeg',
        },
      });
      const base64 = response?.generatedImages?.[0]?.image?.imageBytes;
      if (!base64) {
        throw new Error('El modelo Imagen no devolvió ninguna imagen (posible filtro de seguridad).');
      }
      return {
        buffer: Buffer.from(base64, 'base64'),
        mimeType: 'image/jpeg',
      };
    }

    const interaction = await ai.interactions.create({
      model: imageModel,
      store: false,
      input: finalPrompt,
      response_modalities: ['image'],
      response_format: {
        type: 'image',
        aspect_ratio: '1:1',
      },
    });

    let imageData = interaction.output_image?.data;
    let imageMime = interaction.output_image?.mime_type;

    if (!imageData && Array.isArray(interaction.steps)) {
      for (const step of interaction.steps) {
        if (step.type !== 'model_output' || !Array.isArray(step.content)) continue;
        for (const item of step.content) {
          if (item.type === 'image' && item.data) {
            imageData = item.data;
            imageMime = item.mime_type;
            break;
          }
        }
        if (imageData) break;
      }
    }

    if (!imageData) {
      throw new Error('La IA no generó ninguna imagen (posible bloqueo de seguridad o prompt vacío).');
    }

    return {
      buffer: Buffer.from(imageData, 'base64'),
      mimeType: imageMime || 'image/png',
    };
  }, 'generateUserImage');
}

export async function loadTargetImage(
  targetImageUrl: string | null
): Promise<{ data: string; mimeType: string } | null> {
  if (!targetImageUrl) return null;

  const fileName = path.basename(targetImageUrl);
  const localPath = path.resolve(__dirname, '..', 'targets', fileName);
  const mimeType = inferMimeTypeFromPath(fileName);

  try {
    const fileBuf = await fs.readFile(localPath);
    return {
      data: fileBuf.toString('base64'),
      mimeType,
    };
  } catch {
    // Fallback to HTTP fetch from Hosting / local Hosting Emulator
  }

  const baseUrl =
    process.env.FUNCTIONS_EMULATOR === 'true'
      ? 'http://127.0.0.1:5000'
      : (process.env.PUBLIC_APP_URL || 'https://sobaofest-demo.web.app').replace(/\/$/, '');
  const fullUrl = targetImageUrl.startsWith('http')
    ? targetImageUrl
    : `${baseUrl}${targetImageUrl.startsWith('/') ? '' : '/'}${targetImageUrl}`;

  try {
    const res = await fetch(fullUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      logger.warn(`[loadTargetImage] HTTP ${res.status} al descargar ${fullUrl}`);
      return null;
    }
    const arrayBuf = await res.arrayBuffer();
    const headerType = res.headers.get('content-type');
    return {
      data: Buffer.from(arrayBuf).toString('base64'),
      mimeType: headerType?.split(';')[0].trim() || mimeType,
    };
  } catch (err) {
    logger.warn(`[loadTargetImage] No se pudo cargar imagen objetivo ${fullUrl}`, {
      error: getErrorMessage(err),
    });
    return null;
  }
}

export async function judgeSubmission(params: {
  generatedBuffer: Buffer;
  generatedMimeType: string;
  round: RoundDefinition;
  prompt: string;
  alias: string;
}): Promise<{ score: number; comment: string }> {
  const { generatedBuffer, generatedMimeType, round, prompt, alias } = params;
  const ai = getGenAI();
  const judgeModel = (process.env.JUDGE_MODEL || 'gemini-4-hydrogen').trim();
  const targetImage =
    round.mode === 'replica' ? await loadTargetImage(round.targetImageUrl) : null;

  const evaluationText = [
    `Ronda: ${round.title} (modo: ${round.mode})`,
    `Consigna de la ronda: ${round.promptBrief}`,
    `Criterios de evaluación: ${round.judgeCriteria}`,
    `Jugador: ${alias}`,
    `Prompt escrito por el jugador: "${prompt}"`,
    targetImage
      ? 'La PRIMERA imagen adjunta es la IMAGEN OBJETIVO y la SEGUNDA imagen es la IMAGEN GENERADA por el jugador.'
      : 'La imagen adjunta es la IMAGEN GENERADA por el jugador.',
    'Puntúa de 0 a 100 (entero) y escribe un comentario corto, ácido y gracioso en español (máximo 160 caracteres).',
  ].join('\n');

  const inputItems: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mime_type: string }
  > = [{ type: 'text', text: evaluationText }];

  if (targetImage) {
    inputItems.push({
      type: 'image',
      data: targetImage.data,
      mime_type: targetImage.mimeType,
    });
  }

  inputItems.push({
    type: 'image',
    data: generatedBuffer.toString('base64'),
    mime_type: generatedMimeType,
  });

  const interaction = await withRetry(
    () =>
      ai.interactions.create({
        model: judgeModel,
        store: false,
        system_instruction:
          'Eres el jurado oficial del Duelo de Prompts de SobaoFest (Cantabria). Eres ingenioso, un poco ácido pero simpático y apto para todo el público del festival (sin insultos ni lenguaje ofensivo). Evalúa con justicia de 0 a 100 y responde siempre en español con un comentario breve (máximo 160 caracteres) en JSON estricto.',
        input: inputItems,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'integer', minimum: 0, maximum: 100 },
              comment: { type: 'string' },
            },
            required: ['score', 'comment'],
          },
        },
      }),
    'judgeSubmission'
  );

  const rawText = (interaction.output_text || '').trim();
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as { score?: unknown; comment?: unknown };
    const rawScore = Number(parsed.score);
    const score = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : 55;
    const rawComment = typeof parsed.comment === 'string' ? parsed.comment.trim() : '';
    const comment = rawComment
      ? rawComment.slice(0, 200)
      : 'El jurado se quedó boquiabierto y prefirió puntuar en silencio.';
    return { score, comment };
  } catch {
    logger.warn('[judgeSubmission] Respuesta JSON no parseable, usando fallback', { rawText });
    return {
      score: 55,
      comment: 'La IA se quedó sin palabras mirando esta obra de arte experimental.',
    };
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function generateMockSubmission(params: {
  alias: string;
  prompt: string;
  round: RoundDefinition;
}): Promise<{ buffer: Buffer; mimeType: string; score: number; comment: string }> {
  await sleep(700);
  const { alias, prompt, round } = params;

  const pastels = ['#C3ECF6', '#FFE7A5', '#CCF6C5', '#F8D8D8'];
  const accentFill = pastels[Math.floor(Math.random() * pastels.length)];
  const snippet = prompt.trim().slice(0, 46) + (prompt.trim().length > 46 ? '…' : '');
  const score = 42 + Math.floor(Math.random() * 57);
  const comment = MOCK_COMMENTS[Math.floor(Math.random() * MOCK_COMMENTS.length)];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#F0F0EE" />
  <rect x="34" y="34" width="444" height="444" rx="22" fill="#1E1E1E" />
  <rect x="26" y="26" width="444" height="444" rx="22" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="4" />
  <path d="M26 48 C26 35.8 35.8 26 48 26 H448 C460.2 26 470 35.8 470 48 V78 H26 V48 Z" fill="${accentFill}" stroke="#1E1E1E" stroke-width="4" />
  <circle cx="52" cy="52" r="7" fill="#EA4335" stroke="#1E1E1E" stroke-width="2" />
  <circle cx="74" cy="52" r="7" fill="#F9AB00" stroke="#1E1E1E" stroke-width="2" />
  <circle cx="96" cy="52" r="7" fill="#34A853" stroke="#1E1E1E" stroke-width="2" />
  <text x="448" y="57" text-anchor="end" fill="#1E1E1E" font-family="monospace" font-size="13" font-weight="700">{ DevFest } 2026</text>
  <rect x="52" y="102" width="392" height="176" rx="16" fill="${accentFill}" stroke="#1E1E1E" stroke-width="3" />
  <rect x="112" y="120" width="272" height="32" rx="16" fill="#FFFFFF" stroke="#1E1E1E" stroke-width="2.5" />
  <text x="248" y="141" text-anchor="middle" fill="#1E1E1E" font-family="sans-serif" font-size="13" font-weight="800" letter-spacing="1">SOBAOFEST · MOCK IA</text>
  <text x="248" y="198" text-anchor="middle" fill="#1E1E1E" font-family="sans-serif" font-size="28" font-weight="800">@${escapeXml(alias)}</text>
  <text x="248" y="232" text-anchor="middle" fill="#4B5563" font-family="sans-serif" font-size="15" font-weight="700">${escapeXml(round.title.slice(0, 38))}</text>
  <rect x="52" y="302" width="392" height="136" rx="16" fill="#F7F7F5" stroke="#1E1E1E" stroke-width="3" />
  <text x="72" y="336" fill="#1A73E8" font-family="monospace" font-size="13" font-weight="700">PROMPT_DE_PRUEBA</text>
  <text x="72" y="376" fill="#1E1E1E" font-family="sans-serif" font-size="16" font-weight="600">“${escapeXml(snippet)}”</text>
  <rect x="72" y="400" width="84" height="22" rx="11" fill="#4285F4" stroke="#1E1E1E" stroke-width="2" />
  <rect x="166" y="400" width="84" height="22" rx="11" fill="#EA4335" stroke="#1E1E1E" stroke-width="2" />
  <rect x="260" y="400" width="84" height="22" rx="11" fill="#F9AB00" stroke="#1E1E1E" stroke-width="2" />
  <rect x="354" y="400" width="70" height="22" rx="11" fill="#34A853" stroke="#1E1E1E" stroke-width="2" />
</svg>`;

  return {
    buffer: Buffer.from(svg, 'utf-8'),
    mimeType: 'image/svg+xml',
    score,
    comment,
  };
}
