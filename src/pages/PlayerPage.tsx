import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Edit3,
  LayoutGrid,
  Loader2,
  Maximize2,
  Send,
  Trophy,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CountdownBadge } from '../components/CountdownBadge';
import {
  DevFestAiBadge,
  DevFestLockup,
  DevFestWindowCard,
  GdgLogo,
  GoogleColorStrip,
} from '../components/DevFestBrand';
import { ScoreBadge } from '../components/ScoreBadge';
import { SubmissionLightbox } from '../components/SubmissionLightbox';
import { TargetImageCard } from '../components/TargetImageCard';
import {
  useGameCurrent,
  useLeaderboard,
  useMySubmission,
  usePlayers,
  useRoundSubmissions,
} from '../hooks/useGameData';
import { extractCallableError, submitPromptCall } from '../lib/api';
import {
  getOrCreateSessionId,
  getStoredAlias,
  registerPlayerSession,
} from '../lib/session';
import type { SubmissionDoc } from '../types/game';

export default function PlayerPage() {
  const sessionId = useMemo(() => getOrCreateSessionId(), []);
  const [alias, setAlias] = useState<string>(() => getStoredAlias());
  const [aliasDraft, setAliasDraft] = useState<string>(() => getStoredAlias());
  const [editingAlias, setEditingAlias] = useState<boolean>(() => !getStoredAlias());
  const [aliasBusy, setAliasBusy] = useState(false);
  const [aliasError, setAliasError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedSubmission, setSelectedSubmission] =
    useState<SubmissionDoc | null>(null);

  const { game, loading: gameLoading } = useGameCurrent();
  const { playerCount } = usePlayers();
  const activeRoundId = game?.roundId ? game.roundId : null;
  const { submission: mySubmission } = useMySubmission(activeRoundId, sessionId);
  const { doneSubmissions } = useRoundSubmissions(activeRoundId);
  const { entries: allLeaderboard } = useLeaderboard(100);
  const topEntries = allLeaderboard.slice(0, 5);
  const top10Final = allLeaderboard.slice(0, 10);
  const myRankIndex = allLeaderboard.findIndex((e) => e.sessionId === sessionId);
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;
  const myLeaderboardEntry = myRankIndex >= 0 ? allLeaderboard[myRankIndex] : null;

  useEffect(() => {
    if (alias) {
      registerPlayerSession(sessionId, alias).catch(() => {
        // Silent retry when network resumes
      });
    }
  }, [alias, sessionId]);

  useEffect(() => {
    setPrompt('');
    setSubmitError(null);
    setSelectedSubmission(null);
  }, [activeRoundId]);

  async function handleSaveAlias(e: FormEvent) {
    e.preventDefault();
    const cleaned = aliasDraft.trim();
    if (cleaned.length < 1 || cleaned.length > 24) {
      setAliasError('El alias debe tener entre 1 y 24 caracteres.');
      return;
    }
    setAliasBusy(true);
    setAliasError(null);
    try {
      const saved = await registerPlayerSession(sessionId, cleaned);
      setAlias(saved);
      setAliasDraft(saved);
      setEditingAlias(false);
    } catch (err) {
      setAliasError(extractCallableError(err));
    } finally {
      setAliasBusy(false);
    }
  }

  async function handleSubmitPrompt(e: FormEvent) {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (cleaned.length < 3 || cleaned.length > 300) {
      setSubmitError('Escribe un prompt de entre 3 y 300 caracteres.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitPromptCall({
        sessionId,
        alias,
        prompt: cleaned,
      });
    } catch (err) {
      setSubmitError(extractCallableError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const showOnboarding = !alias || editingAlias;
  const status = game?.status ?? 'lobby';
  const canEditPrompt =
    status === 'open' && (!mySubmission || mySubmission.status === 'error');

  return (
    <div className="min-h-dvh w-full df-canvas-bg text-[#1E1E1E] flex flex-col">
      <GoogleColorStrip />

      <main className="w-full max-w-md mx-auto flex-1 flex flex-col px-4 py-4 gap-4">
        {/* Top Bar */}
        <header className="df-card px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <GdgLogo compact />
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-[#1E1E1E] leading-none truncate">
                {'{DevFest}'} SobaoFest
              </p>
              <p className="text-xs font-medium text-[#4B5563] truncate mt-0.5">
                Duelo de Prompts · 2026
              </p>
            </div>
          </div>

          {alias && !showOnboarding && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-3 py-1.5 rounded-full border-2 border-[#1E1E1E] bg-[#C3ECF6] text-sm font-bold text-[#1E1E1E] max-w-[136px] truncate">
                @{alias}
              </span>
              {status === 'lobby' && (
                <button
                  type="button"
                  onClick={() => {
                    setAliasDraft(alias);
                    setEditingAlias(true);
                  }}
                  aria-label="Cambiar alias"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#1E1E1E] bg-white text-[#1E1E1E] hover:bg-[#FFE7A5] active:scale-[0.98] transition"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </header>

        {/* Onboarding / Alias Editor */}
        {showOnboarding ? (
          <section className="animate-sf-in flex-1 flex flex-col justify-center">
            <DevFestWindowCard title="join_sobaofest.sh" headerTone="sky">
              <form onSubmit={handleSaveAlias} className="p-5 sm:p-6 space-y-5 bg-white">
                <div className="space-y-3">
                  <DevFestAiBadge label="AI @DevFest · Sin registro" />
                  <DevFestLockup size="sm" />
                  <h1 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                    Elige tu alias de combate
                  </h1>
                  <p className="text-sm font-medium text-[#4B5563] leading-relaxed">
                    Así aparecerás en la pantalla gigante y en el ranking oficial de
                    SobaoFest.
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="alias-input"
                    className="block text-sm font-bold text-[#1E1E1E]"
                  >
                    Tu alias (máx. 24 caracteres)
                  </label>
                  <input
                    id="alias-input"
                    type="text"
                    value={aliasDraft}
                    onChange={(e) => setAliasDraft(e.target.value)}
                    maxLength={24}
                    autoFocus
                    placeholder="Ej. SobaoMaster99"
                    className="w-full min-h-[48px] rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] px-4 py-3 text-base font-medium text-[#1E1E1E] placeholder:text-[#4B5563]/70 focus:bg-white"
                  />
                </div>

                {aliasError && (
                  <p
                    role="alert"
                    className="rounded-xl border-2 border-[#1E1E1E] bg-[#F8D8D8] px-3.5 py-2.5 text-sm font-semibold text-[#1E1E1E]"
                  >
                    {aliasError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={aliasBusy}
                  className="w-full min-h-[52px] rounded-xl border-2 border-[#1E1E1E] bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 text-white font-extrabold text-base shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 active:translate-y-0.5 active:shadow-none transition"
                >
                  {aliasBusy ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Entrando...</span>
                    </>
                  ) : (
                    <span>Entrar al Duelo</span>
                  )}
                </button>
              </form>
            </DevFestWindowCard>
          </section>
        ) : gameLoading ? (
          <section className="flex-1 flex flex-col items-center justify-center gap-3 text-[#4B5563]">
            <Loader2 className="w-8 h-8 animate-spin text-[#1A73E8]" />
            <p className="text-sm font-semibold">Conectando con el escenario...</p>
          </section>
        ) : status === 'lobby' ? (
          <section className="animate-sf-in flex-1 flex flex-col justify-center gap-4">
            <DevFestWindowCard title="lobby.devfest.2026" headerTone="mint">
              <div className="p-5 sm:p-6 space-y-5 bg-white">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#CCF6C5] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#34A853] border border-[#1E1E1E] animate-pulse" />
                    Sala de espera
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#1E1E1E] bg-[#C3ECF6] text-xs font-mono font-bold text-[#1E1E1E]">
                    <Users className="w-3.5 h-3.5" />
                    {playerCount} conectados
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                    ¡Dentro,{' '}
                    <span className="bg-[#FFE7A5] px-1.5 py-0.5 rounded-md border border-[#1E1E1E]">
                      @{alias}
                    </span>
                    !
                  </h1>
                  <p className="text-sm font-medium text-[#4B5563] leading-relaxed">
                    Espera a que el presentador lance la primera ronda. Tu móvil se
                    actualizará automáticamente.
                  </p>
                </div>

                <ul className="space-y-3 border-t-2 border-[#1E1E1E]/15 pt-4 text-sm font-medium text-[#1E1E1E]">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#1E1E1E] bg-[#C3ECF6] font-mono text-xs font-bold text-[#1E1E1E]">
                      1
                    </span>
                    <span className="text-[#4B5563]">
                      Lee la consigna o observa la imagen objetivo en pantalla.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#1E1E1E] bg-[#FFE7A5] font-mono text-xs font-bold text-[#1E1E1E]">
                      2
                    </span>
                    <span className="text-[#4B5563]">
                      Tienes <strong className="text-[#1E1E1E]">1 único envío</strong>{' '}
                      por ronda para escribir el mejor prompt.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#1E1E1E] bg-[#CCF6C5] font-mono text-xs font-bold text-[#1E1E1E]">
                      3
                    </span>
                    <span className="text-[#4B5563]">
                      La IA genera tu imagen, la puntúa de 0 a 100 y la proyecta
                      en directo.
                    </span>
                  </li>
                </ul>
              </div>
            </DevFestWindowCard>
          </section>
        ) : status === 'final' ? (
          <section className="animate-sf-in flex-1 flex flex-col gap-4 pb-6">
            <DevFestWindowCard
              title="resultados_finales.json"
              headerTone="butter"
            >
              <div className="p-6 text-center space-y-4 bg-white">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#FFE7A5] font-mono text-xs font-extrabold uppercase tracking-wider text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                  <Crown className="w-4 h-4" />
                  {myRank === 1
                    ? 'CAMPEÓN DE SOBAOFEST'
                    : myRank !== null && myRank <= 3
                      ? 'PODIO TOP 3'
                      : 'CLASIFICACIÓN FINAL'}
                </span>

                {myLeaderboardEntry && myRank !== null ? (
                  <>
                    <div className="space-y-1">
                      <p className="font-mono text-5xl font-extrabold text-[#1E1E1E] tabular-nums">
                        #{myRank}
                      </p>
                      <p className="text-sm font-medium text-[#4B5563]">
                        de {allLeaderboard.length}{' '}
                        {allLeaderboard.length === 1 ? 'jugador' : 'jugadores'} ·{' '}
                        <span className="font-bold text-[#1E1E1E]">@{alias}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t-2 border-[#1E1E1E]/15">
                      <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] p-3">
                        <p className="font-mono text-xl font-bold text-[#1E1E1E] tabular-nums">
                          {myLeaderboardEntry.totalScore}
                        </p>
                        <p className="text-xs font-bold text-[#1E1E1E]">pts totales</p>
                      </div>
                      <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#C3ECF6] p-3">
                        <p className="font-mono text-xl font-bold text-[#1E1E1E] tabular-nums">
                          {myLeaderboardEntry.roundsPlayed}
                        </p>
                        <p className="text-xs font-bold text-[#1E1E1E]">rondas</p>
                      </div>
                      <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#CCF6C5] p-3">
                        <p className="font-mono text-xl font-bold text-[#1E1E1E] tabular-nums">
                          {myLeaderboardEntry.bestScore}
                        </p>
                        <p className="text-xs font-bold text-[#1E1E1E]">mejor nota</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 py-2">
                    <h1 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                      ¡Gracias por asistir a SobaoFest!
                    </h1>
                    <p className="text-sm font-medium text-[#4B5563]">
                      Mira en pantalla el podio final de los mejores prompters de
                      la noche.
                    </p>
                  </div>
                )}
              </div>
            </DevFestWindowCard>

            <div className="df-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold flex items-center gap-2 text-[#1E1E1E]">
                  <Trophy className="w-4 h-4 text-[#F9AB00]" />
                  <span>Podio y Top 10 Final</span>
                </h2>
                <span className="font-mono text-xs font-bold text-[#4B5563]">
                  Acumulado
                </span>
              </div>

              {top10Final.length === 0 ? (
                <p className="text-sm font-medium text-[#4B5563] py-2">
                  Todavía no hay puntuaciones registradas.
                </p>
              ) : (
                <ol className="space-y-2">
                  {top10Final.map((entry, idx) => {
                    const isMe = entry.sessionId === sessionId;
                    return (
                      <li
                        key={entry.sessionId}
                        className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#1E1E1E] px-3 py-2.5 ${
                          isMe
                            ? 'bg-[#FFE7A5] shadow-[2px_2px_0px_#1E1E1E]'
                            : idx < 3
                              ? 'bg-[#C3ECF6]/60'
                              : 'bg-[#F7F7F5]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-sm font-bold w-6 shrink-0 text-[#1E1E1E]">
                            #{idx + 1}
                          </span>
                          {entry.lastImageUrl && (
                            <img
                              src={entry.lastImageUrl}
                              alt={`Obra de ${entry.alias}`}
                              className="w-9 h-9 rounded-lg object-cover border border-[#1E1E1E] shrink-0 bg-white"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#1E1E1E] truncate">
                              @{entry.alias}
                              {isMe ? ' (Tú)' : ''}
                            </p>
                            <p className="text-xs font-medium text-[#4B5563]">
                              {entry.roundsPlayed}{' '}
                              {entry.roundsPlayed === 1 ? 'ronda' : 'rondas'} · mejor{' '}
                              {entry.bestScore}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#1E1E1E] shrink-0">
                          {entry.totalScore} pts
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>
        ) : (
          <section className="animate-sf-in flex-1 flex flex-col gap-4 pb-6">
            {/* Round Header Card */}
            <div className="df-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full border-2 border-[#1E1E1E] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E] ${
                    game?.mode === 'replica' ? 'bg-[#FFE7A5]' : 'bg-[#C3ECF6]'
                  }`}
                >
                  {game?.mode === 'replica' ? 'Modo Réplica' : 'Reto Libre'}
                </span>

                {status === 'open' ? (
                  <CountdownBadge roundEndsAt={game?.roundEndsAt} size="md" />
                ) : (
                  <span className="px-3 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#F7F7F5] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                    {status === 'closed' ? 'Envíos cerrados' : 'Resultados'}
                  </span>
                )}
              </div>

              <h1 className="font-display text-xl font-extrabold text-[#1E1E1E]">
                {game?.title}
              </h1>

              <p className="text-sm font-medium text-[#4B5563] leading-relaxed">
                {game?.promptBrief}
              </p>
            </div>

            {/* Replica Target Image */}
            {status === 'open' &&
              game?.mode === 'replica' &&
              game.targetImageUrl && (
                <TargetImageCard
                  src={game.targetImageUrl}
                  title={game.title}
                  allowZoom
                />
              )}

            {/* Open Round: Form / Processing / Done */}
            {status === 'open' && canEditPrompt && (
              <form
                onSubmit={handleSubmitPrompt}
                className="df-card p-4 space-y-3"
              >
                {mySubmission?.status === 'error' && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border-2 border-[#1E1E1E] bg-[#F8D8D8] p-3 text-sm font-semibold text-[#1E1E1E]"
                  >
                    <AlertTriangle className="w-5 h-5 shrink-0 text-[#D93025] mt-0.5" />
                    <span>
                      {mySubmission.errorMessage ||
                        'Hubo un error con tu intento anterior. Modifica el prompt y prueba de nuevo.'}
                    </span>
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border-2 border-[#1E1E1E] bg-[#F8D8D8] p-3 text-sm font-semibold text-[#1E1E1E]"
                  >
                    <AlertTriangle className="w-5 h-5 shrink-0 text-[#D93025] mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="prompt-input"
                    className="text-sm font-extrabold text-[#1E1E1E]"
                  >
                    Tu prompt para la IA
                  </label>
                  <span className="font-mono text-xs font-bold text-[#4B5563]">
                    {prompt.trim().length}/300
                  </span>
                </div>

                <textarea
                  id="prompt-input"
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={300}
                  disabled={submitting}
                  placeholder="Describe estilo, iluminación, colores y detalles clave..."
                  className="w-full rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] px-3.5 py-3 text-base font-medium text-[#1E1E1E] placeholder:text-[#4B5563]/70 focus:bg-white resize-none"
                />

                <button
                  type="submit"
                  disabled={submitting || prompt.trim().length < 3}
                  className="w-full min-h-[52px] rounded-xl border-2 border-[#1E1E1E] bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-50 text-white font-extrabold text-base shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 active:translate-y-0.5 active:shadow-none transition"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Enviando a la IA...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      <span>Generar con IA</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Processing Card */}
            {mySubmission?.status === 'processing' && (
              <div className="df-card p-6 text-center space-y-4 bg-white">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1E1E1E] bg-[#C3ECF6] shadow-[2px_2px_0px_#1E1E1E]">
                  <Loader2 className="w-7 h-7 animate-spin text-[#1E1E1E]" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-lg font-extrabold text-[#1E1E1E]">
                    La IA está dibujando...
                  </h2>
                  <p className="text-sm font-medium text-[#4B5563]">
                    El jurado de SobaoFest está afilando el cuchillo para puntuar
                    tu obra.
                  </p>
                </div>
                <p className="rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] p-3 text-xs font-medium text-[#1E1E1E] italic">
                  “{mySubmission.prompt}”
                </p>
              </div>
            )}

            {/* Done Result Card */}
            {mySubmission?.status === 'done' && (
              <div className="df-card overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b-2 border-[#1E1E1E] bg-[#CCF6C5]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                    <CheckCircle2 className="w-4 h-4" />
                    Tu resultado
                  </span>
                  <ScoreBadge score={mySubmission.score} size="md" />
                </div>

                {mySubmission.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubmission(mySubmission)}
                    aria-label="Ampliar tu creación"
                    className="group relative block aspect-square w-full bg-[#F7F7F5] border-b-2 border-[#1E1E1E] overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={mySubmission.imageUrl}
                      alt={`Imagen generada por ${alias}`}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#1E1E1E] bg-white text-xs font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Ampliar</span>
                    </span>
                  </button>
                )}

                <div className="p-4 space-y-3 bg-white">
                  <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#C3ECF6] px-3.5 py-2.5 space-y-1">
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                      Tu prompt
                    </p>
                    <p className="text-sm font-medium text-[#1E1E1E] italic leading-relaxed">
                      “{mySubmission.prompt}”
                    </p>
                  </div>

                  {mySubmission.judgeComment && (
                    <blockquote className="rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] px-3.5 py-3 text-sm font-semibold text-[#1E1E1E] leading-relaxed">
                      “{mySubmission.judgeComment}”
                    </blockquote>
                  )}
                  <p className="text-xs text-center font-bold text-[#1E8E3E]">
                    ¡Puntos sumados! Mira abajo lo que están creando los demás.
                  </p>
                </div>
              </div>
            )}

            {/* Closed with no submission */}
            {status === 'closed' && !mySubmission && (
              <div className="df-card p-5 text-center space-y-1.5">
                <h2 className="font-display text-lg font-extrabold text-[#1E1E1E]">
                  Envíos cerrados
                </h2>
                <p className="text-sm font-medium text-[#4B5563]">
                  Explora abajo lo que ha creado todo el público en esta ronda.
                </p>
              </div>
            )}

            {/* Mobile Tablero de la Ronda (desbloqueado al enviar, cerrar o en resultados) */}
            {(status === 'closed' ||
              status === 'results' ||
              mySubmission?.status === 'done') && (
              <div className="df-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-extrabold flex items-center gap-2 text-[#1E1E1E]">
                    <LayoutGrid className="w-4 h-4 text-[#1A73E8]" />
                    <span>
                      {status === 'open'
                        ? `En vivo ahora (${doneSubmissions.length} obras)`
                        : `Tablero de la Ronda (${doneSubmissions.length} obras)`}
                    </span>
                  </h2>
                  <span className="text-xs font-semibold text-[#4B5563]">
                    Toca para ampliar
                  </span>
                </div>

                {doneSubmissions.length === 0 ? (
                  <p className="text-sm font-medium text-[#4B5563] py-2">
                    Aún no hay creaciones completadas en esta ronda.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {doneSubmissions.map((sub) => (
                      <button
                        type="button"
                        key={sub.sessionId}
                        onClick={() => setSelectedSubmission(sub)}
                        aria-label={`Ver obra de ${sub.alias}`}
                        className="text-left rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] hover:bg-white shadow-[2px_2px_0px_#1E1E1E] overflow-hidden flex flex-col active:translate-y-0.5 active:shadow-none transition"
                      >
                        <div className="aspect-square w-full bg-white border-b-2 border-[#1E1E1E] overflow-hidden relative">
                          {sub.imageUrl && (
                            <img
                              src={sub.imageUrl}
                              alt={`Creación de ${sub.alias}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                          <div className="absolute top-2 right-2">
                            <ScoreBadge score={sub.score} size="sm" />
                          </div>
                        </div>
                        <div className="p-2.5 space-y-1 bg-white flex-1">
                          <p className="text-xs font-extrabold text-[#1E1E1E] truncate">
                            @{sub.alias}
                          </p>
                          <p className="text-xs font-medium text-[#4B5563] line-clamp-2 italic leading-snug">
                            “{sub.prompt}”
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Results: Compact Top 5 Leaderboard */}
            {status === 'results' && (
              <div className="df-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-extrabold flex items-center gap-2 text-[#1E1E1E]">
                    <Trophy className="w-4 h-4 text-[#F9AB00]" />
                    <span>Top 5 Global</span>
                  </h2>
                  <span className="font-mono text-xs font-bold text-[#4B5563]">
                    Puntos totales
                  </span>
                </div>

                {topEntries.length === 0 ? (
                  <p className="text-sm font-medium text-[#4B5563] py-2">
                    Aún no hay puntuaciones registradas.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {topEntries.map((entry, idx) => {
                      const isMe = entry.sessionId === sessionId;
                      return (
                        <li
                          key={entry.sessionId}
                          className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#1E1E1E] px-3 py-2.5 ${
                            isMe
                              ? 'bg-[#FFE7A5] shadow-[2px_2px_0px_#1E1E1E]'
                              : 'bg-[#F7F7F5]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-sm font-bold text-[#1E1E1E] w-5 shrink-0">
                              #{idx + 1}
                            </span>
                            {entry.lastImageUrl && (
                              <img
                                src={entry.lastImageUrl}
                                alt={`Obra de ${entry.alias}`}
                                className="w-8 h-8 rounded-lg object-cover border border-[#1E1E1E] shrink-0 bg-white"
                              />
                            )}
                            <span className="text-sm font-bold text-[#1E1E1E] truncate">
                              @{entry.alias}
                              {isMe ? ' (Tú)' : ''}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#1E1E1E] shrink-0">
                            {entry.totalScore} pts
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <SubmissionLightbox
        submission={selectedSubmission}
        onClose={() => setSelectedSubmission(null)}
      />
    </div>
  );
}
