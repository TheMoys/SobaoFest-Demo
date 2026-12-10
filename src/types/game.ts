import type { Timestamp } from 'firebase/firestore';

export type RoundMode = 'replica' | 'creative';

export type GameStatus = 'lobby' | 'open' | 'closed' | 'results' | 'final';

export type SubmissionStatus = 'processing' | 'done' | 'error';

export interface RoundDefinition {
  id: string;
  index: number;
  mode: RoundMode;
  title: string;
  promptBrief: string;
  targetImageUrl: string | null;
  durationSec: number;
  judgeCriteria: string;
}

/** Documento único `game/current` sincronizado en tiempo real con móviles y /screen */
export interface GameCurrentDoc {
  status: GameStatus;
  roundId: string;
  roundIndex: number;
  mode: RoundMode;
  title: string;
  promptBrief: string;
  targetImageUrl: string | null;
  durationSec: number;
  roundEndsAt: Timestamp | null;
  submissionCount: number;
  updatedAt: Timestamp;
}

/** Documento `players/{sessionId}` para contador de conectados y alias */
export interface PlayerDoc {
  sessionId: string;
  alias: string;
  joinedAt: Timestamp;
  lastSeenAt: Timestamp;
}

/** Documento `rounds/{roundId}/submissions/{sessionId}` (1 envío por usuario y ronda) */
export interface SubmissionDoc {
  sessionId: string;
  alias: string;
  roundId: string;
  prompt: string;
  status: SubmissionStatus;
  imageUrl: string | null;
  score: number | null;
  judgeComment: string | null;
  errorMessage?: string;
  createdAt: Timestamp;
  evaluatedAt?: Timestamp;
}

/** Documento `leaderboard/{sessionId}` para el ranking global Top 10 */
export interface LeaderboardDoc {
  sessionId: string;
  alias: string;
  totalScore: number;
  roundsPlayed: number;
  bestScore: number;
  lastImageUrl: string | null;
  updatedAt: Timestamp;
}
