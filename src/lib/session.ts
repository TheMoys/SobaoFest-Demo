import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const SESSION_ID_KEY = 'sobaofest_session_id';
const ALIAS_KEY = 'sobaofest_alias';

function generateSafeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  const timePart = Date.now().toString(36);
  return `sf_${timePart}_${randomPart}`.slice(0, 48);
}

export function getOrCreateSessionId(): string {
  const existing = localStorage.getItem(SESSION_ID_KEY)?.trim();
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
    return existing;
  }
  const created = generateSafeId();
  localStorage.setItem(SESSION_ID_KEY, created);
  return created;
}

export function getStoredAlias(): string {
  return localStorage.getItem(ALIAS_KEY)?.trim() ?? '';
}

export function setStoredAlias(alias: string): string {
  const trimmed = alias.trim().slice(0, 24);
  if (trimmed) {
    localStorage.setItem(ALIAS_KEY, trimmed);
  }
  return trimmed;
}

export async function registerPlayerSession(sessionId: string, alias: string): Promise<string> {
  const cleanAlias = setStoredAlias(alias);
  if (!cleanAlias) {
    throw new Error('Escribe un alias de al menos 1 carácter.');
  }

  await setDoc(
    doc(db, 'players', sessionId),
    {
      sessionId,
      alias: cleanAlias,
      joinedAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
    },
    { merge: true }
  );

  return cleanAlias;
}
