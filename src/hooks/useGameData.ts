import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  GameCurrentDoc,
  LeaderboardDoc,
  PlayerDoc,
  SubmissionDoc,
} from '../types/game';

export function useGameCurrent() {
  const [game, setGame] = useState<GameCurrentDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'game', 'current'),
      (snap) => {
        setGame(snap.exists() ? (snap.data() as GameCurrentDoc) : null);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  return { game, loading, error };
}

export function usePlayers() {
  const [players, setPlayers] = useState<PlayerDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'players'), orderBy('joinedAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPlayers(snap.docs.map((d) => d.data() as PlayerDoc));
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  return { players, playerCount: players.length, loading };
}

export function useRoundSubmissions(roundId: string | null) {
  const [rawSubmissions, setRawSubmissions] = useState<SubmissionDoc[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!roundId) {
      setRawSubmissions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const colRef = collection(db, 'rounds', roundId, 'submissions');
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        setRawSubmissions(snap.docs.map((d) => d.data() as SubmissionDoc));
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, [roundId]);

  const { submissions, doneSubmissions, processingCount } = useMemo(() => {
    const visible = rawSubmissions.filter((item) => item.status !== 'error');
    const sorted = [...visible].sort((a, b) => {
      if (a.status === 'done' && b.status !== 'done') return -1;
      if (a.status !== 'done' && b.status === 'done') return 1;
      if (a.status === 'done' && b.status === 'done') {
        const diff = (b.score ?? 0) - (a.score ?? 0);
        if (diff !== 0) return diff;
      }
      const timeA = a.createdAt?.toMillis?.() ?? 0;
      const timeB = b.createdAt?.toMillis?.() ?? 0;
      return timeB - timeA;
    });

    const done = sorted.filter((s) => s.status === 'done');
    const processing = sorted.filter((s) => s.status === 'processing').length;

    return {
      submissions: sorted,
      doneSubmissions: done,
      processingCount: processing,
    };
  }, [rawSubmissions]);

  return { submissions, doneSubmissions, processingCount, loading };
}

export function useMySubmission(roundId: string | null, sessionId: string) {
  const [submission, setSubmission] = useState<SubmissionDoc | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!roundId || !sessionId) {
      setSubmission(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = onSnapshot(
      doc(db, 'rounds', roundId, 'submissions', sessionId),
      (snap) => {
        setSubmission(snap.exists() ? (snap.data() as SubmissionDoc) : null);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, [roundId, sessionId]);

  return { submission, loading };
}

export function useLeaderboard(maxItems = 10) {
  const [entries, setEntries] = useState<LeaderboardDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('totalScore', 'desc'),
      limit(maxItems)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEntries(snap.docs.map((d) => d.data() as LeaderboardDoc));
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, [maxItems]);

  return { entries, loading };
}

export function useCountdown(roundEndsAt: Timestamp | null | undefined) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!roundEndsAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(timer);
  }, [roundEndsAt]);

  if (!roundEndsAt) {
    return { secondsLeft: null, formatted: '--:--', isUrgent: false };
  }

  const targetMs = roundEndsAt.toMillis();
  const secondsLeft = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    secondsLeft,
    formatted,
    isUrgent: secondsLeft <= 15,
  };
}
