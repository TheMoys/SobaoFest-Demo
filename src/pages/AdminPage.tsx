import {
  AlertTriangle,
  Crown,
  ExternalLink,
  Home,
  Loader2,
  Lock,
  LogOut,
  Play,
  RotateCcw,
  Square,
  Trophy,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  DevFestWindowCard,
  GdgLogo,
  GoogleColorStrip,
} from '../components/DevFestBrand';
import { ROUNDS } from '../data/rounds';
import {
  useGameCurrent,
  useLeaderboard,
  usePlayers,
  useRoundSubmissions,
} from '../hooks/useGameData';
import {
  adminActionCall,
  extractCallableError,
  type AdminActionName,
} from '../lib/api';

const ADMIN_PIN_STORAGE_KEY = 'sobaofest_admin_pin';

export default function AdminPage() {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [mockAi, setMockAi] = useState(false);

  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const { game } = useGameCurrent();
  const { playerCount } = usePlayers();
  const activeRoundId = game?.roundId ? game.roundId : null;
  const { submissions, doneSubmissions, processingCount } =
    useRoundSubmissions(activeRoundId);
  const { entries: globalLeaderboard } = useLeaderboard(10);

  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY)?.trim();
    if (!saved) return;

    setAuthBusy(true);
    adminActionCall({ pin: saved, action: 'verifyPin' })
      .then((res) => {
        setVerifiedPin(saved);
        setMockAi(Boolean(res.mockAi));
      })
      .catch(() => {
        sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
      })
      .finally(() => setAuthBusy(false));
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await adminActionCall({ pin: cleaned, action: 'verifyPin' });
      sessionStorage.setItem(ADMIN_PIN_STORAGE_KEY, cleaned);
      setVerifiedPin(cleaned);
      setMockAi(Boolean(res.mockAi));
      setPinInput('');
    } catch (err) {
      setAuthError(extractCallableError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
    setVerifiedPin(null);
    setConfirmReset(false);
    setToast(null);
  }

  async function runAdminAction(
    action: AdminActionName,
    successText: string,
    roundIndex?: number
  ) {
    if (!verifiedPin) return;
    const key = roundIndex !== undefined ? `${action}:${roundIndex}` : action;
    setActionBusy(key);
    setToast(null);
    try {
      await adminActionCall({ pin: verifiedPin, action, roundIndex });
      setToast({ kind: 'ok', text: successText });
      if (action === 'resetGame') {
        setConfirmReset(false);
      }
    } catch (err) {
      setToast({ kind: 'err', text: extractCallableError(err) });
    } finally {
      setActionBusy(null);
    }
  }

  if (!verifiedPin) {
    return (
      <div className="min-h-screen w-full df-canvas-bg text-[#1E1E1E] flex flex-col">
        <GoogleColorStrip />
        <main className="flex-1 flex items-center justify-center p-6">
          <DevFestWindowCard
            title="admin.devfest.2026"
            headerTone="butter"
            className="w-full max-w-sm"
          >
            <form onSubmit={handleLogin} className="p-6 space-y-5 bg-white">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <GdgLogo compact />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#FFE7A5] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                    <Lock className="w-3.5 h-3.5" />
                    Regidor
                  </span>
                </div>
                <h1 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                  Admin SobaoFest
                </h1>
                <p className="text-sm font-medium text-[#4B5563]">
                  Introduce el PIN de administrador configurado en{' '}
                  <code className="font-mono text-xs font-bold text-[#1E1E1E] bg-[#F7F7F5] px-1.5 py-0.5 rounded border border-[#1E1E1E]/25">
                    functions/.env
                  </code>
                  .
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="admin-pin" className="block text-sm font-bold text-[#1E1E1E]">
                  PIN de acceso
                </label>
                <input
                  id="admin-pin"
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="••••"
                  autoFocus
                  className="w-full min-h-[48px] rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] px-4 py-3 font-mono text-lg font-bold tracking-widest text-[#1E1E1E] focus:bg-white"
                />
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border-2 border-[#1E1E1E] bg-[#F8D8D8] px-3.5 py-2.5 text-sm font-semibold text-[#1E1E1E]"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy || !pinInput.trim()}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#1E1E1E] bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-50 text-white font-extrabold text-base shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 active:translate-y-0.5 active:shadow-none transition"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <span>Desbloquear panel</span>
                )}
              </button>
            </form>
          </DevFestWindowCard>
        </main>
      </div>
    );
  }

  const currentStatus = game?.status ?? 'lobby';
  const currentRoundIndex = game?.roundIndex ?? -1;
  const nextRoundIndex = currentRoundIndex + 1;
  const nextRound = ROUNDS[nextRoundIndex] ?? null;

  return (
    <div className="min-h-screen w-full df-canvas-bg text-[#1E1E1E] flex flex-col">
      <GoogleColorStrip />

      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Bar */}
        <header className="df-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <GdgLogo />
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#1A73E8]">
                DevFest 2026 · SobaoFest
              </p>
              <h1 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                Control en directo
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/screen"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-[#C3ECF6] hover:bg-[#AEE3F2] text-sm font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] active:translate-y-0.5 active:shadow-none transition"
            >
              <span>Abrir /screen</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] hover:bg-[#FDD878] text-sm font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] active:translate-y-0.5 active:shadow-none transition"
            >
              <span>Abrir móvil /</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión admin"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#F8D8D8] text-sm font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] active:translate-y-0.5 active:shadow-none transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MOCK_AI Warning Banner */}
        {mockAi && (
          <div className="rounded-2xl border-2 border-[#1E1E1E] bg-[#FFE7A5] px-5 py-4 shadow-[4px_4px_0px_#1E1E1E] flex items-start gap-3 text-[#1E1E1E]">
            <AlertTriangle className="w-6 h-6 shrink-0 text-[#1E1E1E] mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono font-extrabold text-sm uppercase tracking-wider text-[#1E1E1E]">
                MODO PRUEBA ACTIVO (MOCK_AI=true)
              </p>
              <p className="text-sm font-medium text-[#1E1E1E]">
                Las imágenes y puntuaciones son simuladas para pruebas sin gasto
                de cuota. Antes del evento real, pon{' '}
                <code className="font-mono font-bold bg-white border border-[#1E1E1E] px-1.5 py-0.5 rounded">
                  MOCK_AI=false
                </code>{' '}
                y tu{' '}
                <code className="font-mono font-bold bg-white border border-[#1E1E1E] px-1.5 py-0.5 rounded">
                  GEMINI_API_KEY
                </code>{' '}
                en <code className="font-mono font-bold">functions/.env</code> y
                redespliega.
              </p>
            </div>
          </div>
        )}

        {/* Live Metrics Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="df-card p-4 bg-white">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Estado
            </p>
            <p className="font-mono text-xl font-extrabold text-[#1A73E8] mt-1 uppercase">
              {currentStatus}
            </p>
          </div>
          <div className="df-card p-4 bg-white">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Ronda activa
            </p>
            <p className="font-display text-base font-extrabold text-[#1E1E1E] mt-1 truncate">
              {game?.title || 'Sin ronda (Lobby)'}
            </p>
          </div>
          <div className="df-card p-4 bg-white">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Jugadores
            </p>
            <p className="font-mono text-xl font-extrabold text-[#1E1E1E] mt-1">
              {playerCount}
            </p>
          </div>
          <div className="df-card p-4 bg-white">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Envíos ronda
            </p>
            <p className="font-mono text-xl font-extrabold text-[#1E8E3E] mt-1">
              {doneSubmissions.length}/{submissions.length}{' '}
              <span className="text-xs text-[#4B5563] font-semibold">
                ({processingCount} proc.)
              </span>
            </p>
          </div>
        </section>

        {toast && (
          <div
            role="status"
            className={`rounded-xl border-2 border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] px-4 py-3 text-sm font-bold text-[#1E1E1E] ${
              toast.kind === 'ok' ? 'bg-[#CCF6C5]' : 'bg-[#F8D8D8]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Primary Stage Controls */}
        <section className="df-card p-5 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#1E1E1E]">
            Controles de escenario
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <button
              type="button"
              disabled={!nextRound || actionBusy !== null}
              onClick={() =>
                nextRound &&
                runAdminAction(
                  'startRound',
                  `Lanzada: ${nextRound.title}`,
                  nextRound.index
                )
              }
              className="min-h-[56px] rounded-xl border-2 border-[#1E1E1E] bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-45 text-white font-extrabold px-4 py-3 shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 text-sm active:translate-y-0.5 active:shadow-none transition"
            >
              {actionBusy === `startRound:${nextRound?.index}` ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Play className="w-5 h-5" />
              )}
              <span className="truncate">
                {nextRound
                  ? `Siguiente: R${nextRound.index + 1}`
                  : 'Última ronda jugada'}
              </span>
            </button>

            <button
              type="button"
              disabled={actionBusy !== null || currentStatus !== 'open'}
              onClick={() =>
                runAdminAction('closeSubmissions', 'Envíos cerrados correctamente.')
              }
              className="min-h-[56px] rounded-xl border-2 border-[#1E1E1E] bg-[#F8D8D8] hover:bg-[#F3C2C2] disabled:opacity-40 text-[#1E1E1E] font-extrabold px-4 py-3 shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 text-sm active:translate-y-0.5 active:shadow-none transition"
            >
              {actionBusy === 'closeSubmissions' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              <span>Cerrar Envíos</span>
            </button>

            <button
              type="button"
              disabled={actionBusy !== null || !activeRoundId}
              onClick={() =>
                runAdminAction('showResults', 'Mostrando podio y Top 10 en /screen.')
              }
              className="min-h-[56px] rounded-xl border-2 border-[#1E1E1E] bg-[#C3ECF6] hover:bg-[#A6E0EF] disabled:opacity-40 text-[#1E1E1E] font-extrabold px-4 py-3 shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 text-sm active:translate-y-0.5 active:shadow-none transition"
            >
              {actionBusy === 'showResults' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Trophy className="w-5 h-5" />
              )}
              <span>Mostrar Resultados</span>
            </button>

            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() =>
                runAdminAction(
                  'showFinalPodium',
                  'Mostrando Podio Final Global en /screen y móviles.'
                )
              }
              className="min-h-[56px] rounded-xl border-2 border-[#1E1E1E] bg-[#F9AB00] hover:bg-[#E59D00] disabled:opacity-40 text-[#1E1E1E] font-extrabold px-4 py-3 shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 text-sm active:translate-y-0.5 active:shadow-none transition"
            >
              {actionBusy === 'showFinalPodium' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Crown className="w-5 h-5" />
              )}
              <span>Podio Final</span>
            </button>

            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() =>
                runAdminAction('setLobby', 'Juego devuelto a sala de espera.')
              }
              className="min-h-[56px] rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#F7F7F5] disabled:opacity-40 text-[#1E1E1E] font-extrabold px-4 py-3 shadow-[3px_3px_0px_#1E1E1E] flex items-center justify-center gap-2 text-sm active:translate-y-0.5 active:shadow-none transition"
            >
              {actionBusy === 'setLobby' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Home className="w-5 h-5" />
              )}
              <span>Volver a Lobby</span>
            </button>
          </div>
        </section>

        {/* Live Global Ranking Preview */}
        <section className="df-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-display text-lg font-extrabold flex items-center gap-2 text-[#1E1E1E]">
              <Trophy className="w-5 h-5 text-[#F9AB00]" />
              <span>Ranking Global acumulado (Top 10)</span>
            </h2>
            <span className="font-mono text-xs font-semibold text-[#4B5563]">
              Suma automática de todas las rondas
            </span>
          </div>

          {globalLeaderboard.length === 0 ? (
            <p className="text-sm font-medium text-[#4B5563]">
              Todavía no hay puntos acumulados. Aparecerán aquí en tiempo real.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {globalLeaderboard.map((entry, idx) => (
                <div
                  key={entry.sessionId}
                  className={`rounded-xl border-2 border-[#1E1E1E] px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                    idx === 0 ? 'bg-[#FFE7A5]' : 'bg-[#F7F7F5]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1E1E1E] truncate">
                      <span className="font-mono text-[#1A73E8] mr-1.5">
                        #{idx + 1}
                      </span>
                      @{entry.alias}
                    </p>
                    <p className="text-xs font-medium text-[#4B5563]">
                      {entry.roundsPlayed}{' '}
                      {entry.roundsPlayed === 1 ? 'ronda' : 'rondas'} · mejor{' '}
                      {entry.bestScore}
                    </p>
                  </div>
                  <span className="font-mono text-base font-bold text-[#1E1E1E] shrink-0 tabular-nums">
                    {entry.totalScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Direct Round Selector */}
        <section className="df-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-display text-lg font-extrabold text-[#1E1E1E]">
              Rondas predefinidas ({ROUNDS.length})
            </h2>
            <span className="font-mono text-xs font-semibold text-[#4B5563]">
              Alterna entre Réplica y Reto Libre
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ROUNDS.map((round) => {
              const isCurrent = game?.roundId === round.id;
              const isBusy = actionBusy === `startRound:${round.index}`;
              return (
                <article
                  key={round.id}
                  className={`rounded-xl border-2 border-[#1E1E1E] p-4 flex items-center justify-between gap-4 ${
                    isCurrent
                      ? 'bg-[#CCF6C5]/60 shadow-[3px_3px_0px_#1E1E1E]'
                      : 'bg-[#F7F7F5]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {round.targetImageUrl ? (
                      <img
                        src={round.targetImageUrl}
                        alt={round.title}
                        className="w-14 h-14 rounded-lg object-cover border-2 border-[#1E1E1E] shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg border-2 border-[#1E1E1E] bg-[#C3ECF6] flex items-center justify-center font-mono text-xs font-bold text-[#1E1E1E] shrink-0">
                        LIBRE
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-[#1E1E1E] ${
                            round.mode === 'replica'
                              ? 'bg-[#FFE7A5] text-[#1E1E1E]'
                              : 'bg-[#C3ECF6] text-[#1E1E1E]'
                          }`}
                        >
                          {round.mode === 'replica' ? 'Réplica' : 'Libre'}
                        </span>
                        {isCurrent && (
                          <span className="text-xs font-mono font-bold uppercase text-[#1E8E3E]">
                            ● Activa
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-sm font-extrabold text-[#1E1E1E] truncate">
                        {round.title}
                      </h3>
                      <p className="text-xs font-medium text-[#4B5563] line-clamp-2">
                        {round.promptBrief}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={actionBusy !== null}
                    onClick={() =>
                      runAdminAction(
                        'startRound',
                        `Lanzada: ${round.title}`,
                        round.index
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#FFE7A5] disabled:opacity-40 text-[#1E1E1E] font-extrabold text-sm shadow-[2px_2px_0px_#1E1E1E] shrink-0 active:translate-y-0.5 active:shadow-none transition"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Lanzar'
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Danger Zone */}
        <section className="rounded-2xl border-2 border-[#1E1E1E] bg-[#F8D8D8]/75 p-5 shadow-[4px_4px_0px_#1E1E1E] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-extrabold text-[#1E1E1E]">
              Zona de reinicio total
            </h2>
            <p className="text-sm font-medium text-[#1E1E1E]/85">
              Borra jugadores, envíos de todas las rondas y el ranking global
              para empezar una partida limpia.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#FFE7A5] text-[#1E1E1E] font-extrabold text-sm shadow-[2px_2px_0px_#1E1E1E] flex items-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Completo</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() =>
                  runAdminAction(
                    'resetGame',
                    'Partida reiniciada desde cero (lobby limpio).'
                  )
                }
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-[#D93025] hover:bg-[#B3261E] text-white font-extrabold text-sm shadow-[2px_2px_0px_#1E1E1E] flex items-center gap-2 transition"
              >
                {actionBusy === 'resetGame' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                <span>Confirmar borrado total</span>
              </button>
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#F7F7F5] text-sm font-bold text-[#1E1E1E]"
              >
                Cancelar
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
