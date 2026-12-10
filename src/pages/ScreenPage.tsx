import {
  Code2,
  Crown,
  ImageIcon,
  Loader2,
  Maximize2,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { CountdownBadge } from '../components/CountdownBadge';
import {
  DevFestAiBadge,
  DevFestCodeTag,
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
  usePlayers,
  useRoundSubmissions,
} from '../hooks/useGameData';
import type { SubmissionDoc } from '../types/game';

const STATUS_LABELS: Record<string, string> = {
  lobby: 'SALA DE ESPERA',
  open: 'RONDA EN VIVO',
  closed: 'TABLERO DE CREACIONES',
  results: 'RESULTADOS',
  final: 'PODIO FINAL',
};

const CHIP_PASTELS = [
  'bg-[#C3ECF6]',
  'bg-[#FFE7A5]',
  'bg-[#CCF6C5]',
  'bg-[#F8D8D8]',
];

function ProcessingSubmissionCard({ alias }: { alias: string }) {
  return (
    <article className="df-card p-4 flex flex-col justify-between gap-4 min-h-[280px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-base font-extrabold text-[#1E1E1E] truncate">
          @{alias}
        </span>
        <Loader2 className="w-5 h-5 animate-spin text-[#1A73E8] shrink-0" />
      </div>
      <div className="flex-1 rounded-xl border-2 border-dashed border-[#1E1E1E] bg-[#C3ECF6]/55 animate-pulse flex flex-col items-center justify-center p-4 text-center gap-2">
        <Sparkles className="w-7 h-7 text-[#1E1E1E]" />
        <span className="text-sm font-bold text-[#1E1E1E]">
          Generando con IA...
        </span>
      </div>
    </article>
  );
}

function CreationBoardCard({
  submission,
  onSelect,
  showPrompt = true,
  compact = false,
}: {
  submission: SubmissionDoc;
  onSelect: (sub: SubmissionDoc) => void;
  showPrompt?: boolean;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(submission)}
      aria-label={`Ampliar creación de ${submission.alias}`}
      className="group df-card df-card-hover text-left overflow-hidden flex flex-col cursor-pointer"
    >
      <div className="aspect-square w-full bg-[#F7F7F5] border-b-2 border-[#1E1E1E] overflow-hidden relative">
        {submission.imageUrl && (
          <img
            src={submission.imageUrl}
            alt={`Creación de ${submission.alias}`}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        )}
        <div className="absolute top-2.5 right-2.5">
          <ScoreBadge score={submission.score} size={compact ? 'sm' : 'md'} />
        </div>
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-xl border-2 border-[#1E1E1E] bg-white text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] opacity-0 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="w-4 h-4" />
        </span>
      </div>

      <div
        className={`${compact ? 'p-3' : 'p-4'} space-y-2 flex-1 flex flex-col justify-between w-full bg-white`}
      >
        <div className="space-y-1.5">
          <p
            className={`font-display ${compact ? 'text-base' : 'text-lg'} font-extrabold text-[#1E1E1E] truncate`}
          >
            @{submission.alias}
          </p>
          {showPrompt && (
            <p className="text-xs font-medium text-[#1E1E1E] bg-[#C3ECF6]/65 border border-[#1E1E1E]/30 rounded-lg px-2 py-1 line-clamp-2 italic leading-snug">
              “{submission.prompt}”
            </p>
          )}
        </div>
        {submission.judgeComment && (
          <p className="text-sm text-[#4B5563] line-clamp-2 leading-snug">
            “{submission.judgeComment}”
          </p>
        )}
      </div>
    </button>
  );
}

export default function ScreenPage() {
  const { game } = useGameCurrent();
  const { players, playerCount } = usePlayers();
  const activeRoundId = game?.roundId ? game.roundId : null;
  const { submissions, doneSubmissions, processingCount } =
    useRoundSubmissions(activeRoundId);
  const { entries: leaderboard } = useLeaderboard(15);
  const top10Leaderboard = leaderboard.slice(0, 10);
  const finalPodiumEntries =
    leaderboard.length >= 3
      ? [
          { entry: leaderboard[1], rank: 2 },
          { entry: leaderboard[0], rank: 1 },
          { entry: leaderboard[2], rank: 3 },
        ]
      : leaderboard.map((entry, idx) => ({ entry, rank: idx + 1 }));
  const finalRestEntries = leaderboard.slice(3);
  const [selectedSubmission, setSelectedSubmission] =
    useState<SubmissionDoc | null>(null);

  const status = game?.status ?? 'lobby';
  const joinUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://sobaofest-demo.web.app';
  const displayJoinUrl = joinUrl.replace(/^https?:\/\//, '');

  const visibleLobbyPlayers = players.slice(0, 36);
  const hiddenLobbyCount = Math.max(0, players.length - visibleLobbyPlayers.length);
  const recentCreations = leaderboard.filter((e) => Boolean(e.lastImageUrl)).slice(0, 6);

  const latestDoneSubmission = doneSubmissions.reduce<SubmissionDoc | null>(
    (newest, sub) => {
      if (!newest) return sub;
      const subTs = sub.evaluatedAt?.toMillis?.() ?? sub.createdAt?.toMillis?.() ?? 0;
      const newestTs =
        newest.evaluatedAt?.toMillis?.() ?? newest.createdAt?.toMillis?.() ?? 0;
      return subTs >= newestTs ? sub : newest;
    },
    null
  );
  const otherOpenSubmissions = latestDoneSubmission
    ? submissions.filter((s) => s.sessionId !== latestDoneSubmission.sessionId)
    : submissions;

  const podium = doneSubmissions.slice(0, 3);
  const restSubmissions = doneSubmissions.slice(3);

  const statusPillBg =
    status === 'open'
      ? 'bg-[#CCF6C5]'
      : status === 'results' || status === 'closed' || status === 'final'
        ? 'bg-[#FFE7A5]'
        : 'bg-[#C3ECF6]';

  return (
    <div className="min-h-screen w-full df-canvas-bg text-[#1E1E1E] flex flex-col">
      <GoogleColorStrip />

      <div className="flex-1 w-full px-6 xl:px-8 py-5 flex flex-col gap-6">
        {/* Broadcast Top Header */}
        <header className="df-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5 min-w-0">
            <GdgLogo />
            <div className="h-6 w-[2px] bg-[#1E1E1E]/20 hidden sm:block" />
            <DevFestLockup size="sm" />
            <span className="hidden xl:inline text-sm font-bold text-[#4B5563]">
              · Duelo de Prompts con IA
            </span>
            <span
              className={`px-3.5 py-1 rounded-full border-2 border-[#1E1E1E] font-mono text-xs font-bold tracking-wider uppercase text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${statusPillBg}`}
            >
              {STATUS_LABELS[status] ?? 'EN VIVO'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] px-4 py-2 shadow-[2px_2px_0px_#1E1E1E]">
              <Users className="w-5 h-5 text-[#1A73E8]" />
              <span className="font-mono text-xl font-bold tabular-nums text-[#1E1E1E]">
                {playerCount}
              </span>
              <span className="text-sm font-semibold text-[#4B5563]">jugadores</span>
            </div>

            {status !== 'lobby' && (
              <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] px-4 py-2 shadow-[2px_2px_0px_#1E1E1E]">
                <ImageIcon className="w-5 h-5 text-[#1E1E1E]" />
                <span className="font-mono text-xl font-bold tabular-nums text-[#1E1E1E]">
                  {submissions.length}
                </span>
                <span className="text-sm font-semibold text-[#1E1E1E]">envíos</span>
              </div>
            )}

            {status === 'open' && (
              <CountdownBadge roundEndsAt={game?.roundEndsAt} size="xl" />
            )}
          </div>
        </header>

        {/* LOBBY VIEW */}
        {status === 'lobby' && (
          <main className="animate-sf-in flex-1 grid grid-cols-12 gap-8 items-center">
            <section className="col-span-7 flex flex-col gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <DevFestAiBadge label="AI @DevFest · Gartic Phone" size="md" />
                  <DevFestCodeTag tone="green">
                    <Code2 className="w-3.5 h-3.5" />
                    <span>SobaoFest 2026</span>
                  </DevFestCodeTag>
                </div>

                <DevFestLockup size="lg" />

                <h1 className="font-display text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.04] text-[#1E1E1E]">
                  DUELO DE PROMPTS CON IA
                </h1>
                <p className="text-xl text-[#4B5563] max-w-2xl leading-relaxed font-medium">
                  Escanea el código QR desde tu móvil, elige tu alias y compite en
                  directo contra todo SobaoFest. Sin descargas ni registros.
                </p>
              </div>

              <DevFestWindowCard
                title="players_online.log"
                headerTone="mint"
                rightSlot={
                  <span className="font-mono text-sm font-bold text-[#1E1E1E] bg-white px-2.5 py-0.5 rounded-full border border-[#1E1E1E]">
                    {playerCount} conectados
                  </span>
                }
              >
                <div className="p-6">
                  {players.length === 0 ? (
                    <p className="text-base font-medium text-[#4B5563] py-3">
                      Esperando a los primeros valientes... ¡Escanea el QR de la derecha!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      {visibleLobbyPlayers.map((p, idx) => (
                        <span
                          key={p.sessionId}
                          className={`px-3.5 py-1.5 rounded-full border-2 border-[#1E1E1E] text-sm font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${
                            CHIP_PASTELS[idx % CHIP_PASTELS.length]
                          }`}
                        >
                          @{p.alias}
                        </span>
                      ))}
                      {hiddenLobbyCount > 0 && (
                        <span className="px-3.5 py-1.5 rounded-full border-2 border-[#1E1E1E] bg-[#1E1E1E] font-mono text-sm font-bold text-white shadow-[2px_2px_0px_#4285F4]">
                          +{hiddenLobbyCount} más
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </DevFestWindowCard>

              {recentCreations.length > 0 && (
                <DevFestWindowCard title="últimas_creaciones.gallery" headerTone="butter">
                  <div className="p-4 grid grid-cols-6 gap-3">
                    {recentCreations.map((entry) => (
                      <div
                        key={entry.sessionId}
                        className="rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] overflow-hidden"
                      >
                        <div className="aspect-square overflow-hidden border-b-2 border-[#1E1E1E]">
                          {entry.lastImageUrl && (
                            <img
                              src={entry.lastImageUrl}
                              alt={`Última obra de ${entry.alias}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="px-2 py-1.5 flex items-center justify-between gap-1 bg-white">
                          <span className="text-xs font-bold text-[#1E1E1E] truncate">
                            @{entry.alias}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#1A73E8] shrink-0">
                            {entry.totalScore}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </DevFestWindowCard>
              )}
            </section>

            <section className="col-span-5 flex flex-col items-center justify-center">
              <DevFestWindowCard
                title="import SobaoFest2026"
                headerTone="sky"
                className="w-full max-w-md"
              >
                <div className="p-8 flex flex-col items-center gap-6 bg-white">
                  <div className="flex items-center gap-2">
                    <span className="px-3.5 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#FFE7A5] font-display text-base font-extrabold uppercase tracking-wider text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                      Escanea para jugar
                    </span>
                  </div>
                  <div className="rounded-2xl border-2 border-[#1E1E1E] bg-white p-5 shadow-[4px_4px_0px_#1E1E1E]">
                    <QRCodeSVG value={joinUrl} size={300} level="M" />
                  </div>
                  <p className="font-mono text-base font-bold text-[#1E1E1E] bg-[#F7F7F5] border-2 border-[#1E1E1E] rounded-xl px-4 py-2 text-center break-all w-full">
                    {displayJoinUrl}
                  </p>
                </div>
              </DevFestWindowCard>
            </section>
          </main>
        )}

        {/* OPEN ROUND: LIVE GALLERY VIEW */}
        {status === 'open' && (
          <main className="animate-sf-in flex-1 grid grid-cols-12 gap-6 items-start">
            {/* Left Column: Challenge + Target + Mini QR */}
            <aside className="col-span-4 flex flex-col gap-5">
              <DevFestWindowCard
                title={game?.mode === 'replica' ? 'mode: replica' : 'mode: creative'}
                headerTone={game?.mode === 'replica' ? 'butter' : 'sky'}
              >
                <div className="p-6 space-y-4">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full border-2 border-[#1E1E1E] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E] ${
                      game?.mode === 'replica' ? 'bg-[#FFE7A5]' : 'bg-[#C3ECF6]'
                    }`}
                  >
                    {game?.mode === 'replica' ? 'Ronda de Réplica' : 'Reto Creativo Libre'}
                  </span>

                  <h1 className="font-display text-3xl font-extrabold leading-tight text-[#1E1E1E]">
                    {game?.title}
                  </h1>

                  <p className="text-lg text-[#4B5563] leading-relaxed font-medium">
                    {game?.promptBrief}
                  </p>
                </div>
              </DevFestWindowCard>

              {game?.mode === 'replica' && game.targetImageUrl && (
                <TargetImageCard
                  src={game.targetImageUrl}
                  title={game.title}
                  label="OBJETIVO A REPLICAR"
                />
              )}

              <div className="df-card p-4 flex items-center gap-4">
                <div className="rounded-xl border-2 border-[#1E1E1E] bg-white p-2 shrink-0">
                  <QRCodeSVG value={joinUrl} size={84} level="M" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1A73E8]">
                    ¿Acabas de llegar?
                  </p>
                  <p className="text-sm font-semibold text-[#1E1E1E]">
                    Escanea el QR para unirte.
                  </p>
                  <p className="font-mono text-xs text-[#4B5563] truncate">
                    {displayJoinUrl}
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Column: Live Gallery */}
            <section className="col-span-8 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                  Galería en vivo
                </h2>
                <div className="flex items-center gap-3 text-sm">
                  <span className="px-3.5 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#CCF6C5] font-mono font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                    {doneSubmissions.length} listas
                  </span>
                  {processingCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#C3ECF6] font-mono font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {processingCount} generando
                    </span>
                  )}
                </div>
              </div>

              {submissions.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#1E1E1E] bg-white/80 p-12 text-center space-y-2">
                  <p className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                    Esperando los primeros prompts...
                  </p>
                  <p className="text-base font-medium text-[#4B5563]">
                    En cuanto los asistentes envíen desde su móvil, las imágenes
                    aparecerán aquí en directo.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {latestDoneSubmission && (
                    <button
                      type="button"
                      onClick={() => setSelectedSubmission(latestDoneSubmission)}
                      aria-label={`Ampliar recién llegado de ${latestDoneSubmission.alias}`}
                      className="group text-left rounded-2xl border-2 border-[#1E1E1E] bg-white overflow-hidden grid grid-cols-12 shadow-[6px_6px_0px_#1E1E1E] hover:-translate-y-0.5 hover:shadow-[8px_8px_0px_#1E1E1E] transition duration-200 ease-out cursor-pointer"
                    >
                      <div className="col-span-5 aspect-square bg-[#F7F7F5] border-r-2 border-[#1E1E1E] overflow-hidden relative">
                        {latestDoneSubmission.imageUrl && (
                          <img
                            src={latestDoneSubmission.imageUrl}
                            alt={`Recién creado por ${latestDoneSubmission.alias}`}
                            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                          />
                        )}
                        <span className="absolute top-3 left-3 px-3 py-1 rounded-full border-2 border-[#1E1E1E] bg-[#F9AB00] text-[#1E1E1E] text-xs font-extrabold uppercase tracking-wider shadow-[2px_2px_0px_#1E1E1E]">
                          Recién salido del horno
                        </span>
                      </div>

                      <div className="col-span-7 p-6 flex flex-col justify-between gap-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#1A73E8]">
                              Último envío en directo
                            </p>
                            <h3 className="font-display text-3xl font-extrabold text-[#1E1E1E] truncate mt-1">
                              @{latestDoneSubmission.alias}
                            </h3>
                          </div>
                          <ScoreBadge score={latestDoneSubmission.score} size="lg" />
                        </div>

                        <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#C3ECF6] p-3.5 space-y-1">
                          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                            Prompt
                          </p>
                          <p className="text-base font-medium text-[#1E1E1E] italic leading-snug line-clamp-3">
                            “{latestDoneSubmission.prompt}”
                          </p>
                        </div>

                        {latestDoneSubmission.judgeComment && (
                          <div className="rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] p-3.5">
                            <p className="text-base font-semibold text-[#1E1E1E] leading-snug">
                              “{latestDoneSubmission.judgeComment}”
                            </p>
                          </div>
                        )}
                      </div>
                    </button>
                  )}

                  {otherOpenSubmissions.length > 0 && (
                    <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                      {otherOpenSubmissions.map((sub) =>
                        sub.status === 'processing' ? (
                          <ProcessingSubmissionCard
                            key={sub.sessionId}
                            alias={sub.alias}
                          />
                        ) : (
                          <CreationBoardCard
                            key={sub.sessionId}
                            submission={sub}
                            onSelect={setSelectedSubmission}
                          />
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          </main>
        )}

        {/* CLOSED ROUND: FULL-WIDTH CREATIONS BOARD */}
        {status === 'closed' && (
          <main className="animate-sf-in flex-1 flex flex-col gap-5">
            <div className="df-card px-6 py-4 flex flex-wrap items-center justify-between gap-4 bg-white">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-3 py-0.5 rounded-full border-2 border-[#1E1E1E] bg-[#FFE7A5] font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                    Tablero de la Ronda
                  </span>
                  <span className="px-3 py-0.5 rounded-full border-2 border-[#1E1E1E] bg-[#CCF6C5] font-mono text-xs font-bold text-[#1E1E1E]">
                    {doneSubmissions.length} obras completadas
                  </span>
                  {processingCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border-2 border-[#1E1E1E] bg-[#C3ECF6] font-mono text-xs font-bold text-[#1E1E1E]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {processingCount} terminando
                    </span>
                  )}
                </div>
                <h1 className="font-display text-3xl font-extrabold text-[#1E1E1E] truncate">
                  {game?.title}
                </h1>
                <p className="text-sm font-medium text-[#4B5563]">
                  Pulsa cualquier obra para ampliarla en pantalla con su prompt y
                  comentario del jurado.
                </p>
              </div>

              {game?.mode === 'replica' && game.targetImageUrl && (
                <div className="flex items-center gap-3 rounded-xl border-2 border-[#1E1E1E] bg-[#FFE7A5] p-2 pr-4 shrink-0 shadow-[3px_3px_0px_#1E1E1E]">
                  <img
                    src={game.targetImageUrl}
                    alt="Objetivo a replicar"
                    className="w-16 h-16 rounded-lg border-2 border-[#1E1E1E] object-cover bg-white"
                  />
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                      Imagen objetivo
                    </p>
                    <p className="text-xs font-semibold text-[#4B5563]">
                      Referencia de la ronda
                    </p>
                  </div>
                </div>
              )}
            </div>

            {submissions.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#1E1E1E] bg-white/80 p-14 text-center space-y-2">
                <p className="font-display text-2xl font-extrabold text-[#1E1E1E]">
                  No se recibieron creaciones en esta ronda
                </p>
                <p className="text-base font-medium text-[#4B5563]">
                  El presentador puede lanzar la siguiente ronda desde el panel
                  admin.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {submissions.map((sub) =>
                  sub.status === 'processing' ? (
                    <ProcessingSubmissionCard
                      key={sub.sessionId}
                      alias={sub.alias}
                    />
                  ) : (
                    <CreationBoardCard
                      key={sub.sessionId}
                      submission={sub}
                      onSelect={setSelectedSubmission}
                    />
                  )
                )}
              </div>
            )}
          </main>
        )}

        {/* RESULTS VIEW */}
        {status === 'results' && (
          <main className="animate-sf-in flex-1 grid grid-cols-12 gap-6 items-start">
            {/* Left 8 cols: Round Podium + Remaining */}
            <section className="col-span-8 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#1A73E8]">
                    {game?.title}
                  </p>
                  <h1 className="font-display text-3xl font-extrabold text-[#1E1E1E]">
                    Podio de la Ronda
                  </h1>
                </div>
                <span className="text-sm font-semibold text-[#4B5563]">
                  Pulsa cualquier tarjeta para ampliar
                </span>
              </div>

              {podium.length === 0 ? (
                <div className="df-card p-10 text-center font-medium text-[#4B5563]">
                  No se completaron envíos en esta ronda.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {podium.map((sub, idx) => {
                    const isFirst = idx === 0;
                    const headerBg =
                      idx === 0
                        ? 'bg-[#FFE7A5]'
                        : idx === 1
                          ? 'bg-[#C3ECF6]'
                          : 'bg-[#CCF6C5]';
                    return (
                      <button
                        type="button"
                        key={sub.sessionId}
                        onClick={() => setSelectedSubmission(sub)}
                        aria-label={`Ampliar podio número ${idx + 1} de ${sub.alias}`}
                        className={`group text-left rounded-2xl border-2 border-[#1E1E1E] overflow-hidden flex flex-col bg-white transition duration-200 ease-out hover:-translate-y-0.5 cursor-pointer ${
                          isFirst
                            ? 'shadow-[6px_6px_0px_#1E1E1E]'
                            : 'shadow-[4px_4px_0px_#1E1E1E]'
                        }`}
                      >
                        <div
                          className={`w-full px-4 py-2.5 border-b-2 border-[#1E1E1E] flex items-center justify-between gap-2 ${headerBg}`}
                        >
                          <span className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-[#1E1E1E]">
                            {isFirst && <Crown className="w-5 h-5 text-[#1E1E1E]" />}
                            <span>#{idx + 1}</span>
                          </span>
                          <ScoreBadge score={sub.score} size="sm" />
                        </div>

                        <div className="aspect-square w-full bg-[#F7F7F5] border-b-2 border-[#1E1E1E] overflow-hidden">
                          {sub.imageUrl && (
                            <img
                              src={sub.imageUrl}
                              alt={`Podio ${idx + 1}: ${sub.alias}`}
                              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                            />
                          )}
                        </div>

                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between w-full">
                          <div>
                            <p className="font-display text-xl font-extrabold text-[#1E1E1E] truncate">
                              @{sub.alias}
                            </p>
                            <p className="text-xs font-medium text-[#4B5563] line-clamp-2 mt-1 italic">
                              Prompt: “{sub.prompt}”
                            </p>
                          </div>
                          {sub.judgeComment && (
                            <p className="rounded-xl border border-[#1E1E1E] bg-[#F7F7F5] p-2.5 text-sm font-medium text-[#1E1E1E] leading-snug">
                              “{sub.judgeComment}”
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {restSubmissions.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-extrabold text-[#1E1E1E]">
                    Tablero completo de la ronda ({restSubmissions.length} más)
                  </h2>
                  <div className="grid grid-cols-3 xl:grid-cols-4 gap-3">
                    {restSubmissions.map((sub) => (
                      <CreationBoardCard
                        key={sub.sessionId}
                        submission={sub}
                        onSelect={setSelectedSubmission}
                        compact
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Right 4 cols: Top 10 Global Leaderboard */}
            <aside className="col-span-4">
              <DevFestWindowCard
                title="leaderboard.top10"
                headerTone="butter"
                rightSlot={
                  <Trophy className="w-5 h-5 text-[#1E1E1E]" />
                }
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-extrabold text-[#1E1E1E]">
                      Ranking Global
                    </h2>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                      Acumulado
                    </span>
                  </div>

                  {top10Leaderboard.length === 0 ? (
                    <p className="text-sm font-medium text-[#4B5563] py-4">
                      Todavía no hay puntos acumulados.
                    </p>
                  ) : (
                    <ol className="space-y-2.5">
                      {top10Leaderboard.map((entry, idx) => (
                        <li
                          key={entry.sessionId}
                          className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#1E1E1E] px-3.5 py-2.5 ${
                            idx === 0
                              ? 'bg-[#FFE7A5] shadow-[2px_2px_0px_#1E1E1E]'
                              : idx === 1
                                ? 'bg-[#C3ECF6]'
                                : idx === 2
                                  ? 'bg-[#CCF6C5]'
                                  : 'bg-[#F7F7F5]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-lg font-bold w-7 shrink-0 text-[#1E1E1E]">
                              #{idx + 1}
                            </span>
                            {entry.lastImageUrl && (
                              <img
                                src={entry.lastImageUrl}
                                alt={`Última creación de ${entry.alias}`}
                                className="w-10 h-10 rounded-lg object-cover border-2 border-[#1E1E1E] shrink-0 bg-white"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-base text-[#1E1E1E] truncate">
                                @{entry.alias}
                              </p>
                              <p className="text-xs font-medium text-[#4B5563]">
                                {entry.roundsPlayed}{' '}
                                {entry.roundsPlayed === 1 ? 'ronda' : 'rondas'} · mejor{' '}
                                {entry.bestScore}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xl font-bold text-[#1E1E1E] shrink-0 tabular-nums">
                            {entry.totalScore}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </DevFestWindowCard>
            </aside>
          </main>
        )}

        {/* GRAND FINALE: GLOBAL PODIUM VIEW */}
        {status === 'final' && (
          <main className="animate-sf-in flex-1 flex flex-col gap-8">
            <div className="text-center space-y-3">
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <DevFestAiBadge label="Gran Final · DevFest 2026" size="md" />
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 border-[#1E1E1E] bg-[#FFE7A5] font-mono text-xs font-extrabold uppercase tracking-widest text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                  <Crown className="w-4 h-4" />
                  SobaoFest
                </span>
              </div>
              <h1 className="font-display text-5xl font-extrabold tracking-tight text-[#1E1E1E]">
                PODIO DE MEJORES PROMPTERS
              </h1>
              <p className="text-lg font-medium text-[#4B5563]">
                Clasificación acumulada de todas las rondas ({leaderboard.length}{' '}
                {leaderboard.length === 1 ? 'jugador clasificado' : 'jugadores clasificados'})
              </p>
            </div>

            {leaderboard.length === 0 ? (
              <div className="df-card p-12 text-center text-[#4B5563] font-medium text-lg">
                Todavía no hay puntuaciones registradas en el ranking global.
              </div>
            ) : (
              <>
                <section
                  className={`grid gap-6 items-start max-w-6xl w-full mx-auto ${
                    finalPodiumEntries.length === 1
                      ? 'grid-cols-1 max-w-md'
                      : finalPodiumEntries.length === 2
                        ? 'grid-cols-2 max-w-3xl'
                        : 'grid-cols-3'
                  }`}
                >
                  {finalPodiumEntries.map(({ entry, rank }) => {
                    const isFirst = rank === 1;
                    const isSecond = rank === 2;
                    const offsetClass =
                      finalPodiumEntries.length >= 3
                        ? isFirst
                          ? ''
                          : isSecond
                            ? 'mt-8'
                            : 'mt-12'
                        : '';
                    const medalLabel =
                      rank === 1 ? 'ORO · CAMPEÓN' : rank === 2 ? 'PLATA' : 'BRONCE';
                    const headerBg = isFirst
                      ? 'bg-[#FFE7A5]'
                      : isSecond
                        ? 'bg-[#C3ECF6]'
                        : 'bg-[#CCF6C5]';
                    const pointsBg = isFirst
                      ? 'bg-[#F9AB00]'
                      : isSecond
                        ? 'bg-[#C3ECF6]'
                        : 'bg-[#CCF6C5]';

                    return (
                      <article
                        key={entry.sessionId}
                        className={`rounded-3xl border-2 border-[#1E1E1E] overflow-hidden flex flex-col bg-white ${offsetClass} ${
                          isFirst
                            ? 'shadow-[8px_8px_0px_#1E1E1E]'
                            : 'shadow-[5px_5px_0px_#1E1E1E]'
                        }`}
                      >
                        <div
                          className={`px-5 py-3.5 border-b-2 border-[#1E1E1E] flex items-center justify-between gap-2 ${headerBg}`}
                        >
                          <span className="inline-flex items-center gap-2 font-display text-base font-extrabold uppercase tracking-wider text-[#1E1E1E]">
                            {isFirst ? (
                              <Crown className="w-5 h-5 text-[#1E1E1E]" />
                            ) : (
                              <Trophy className="w-4 h-4 text-[#1E1E1E]" />
                            )}
                            <span>
                              #{rank} · {medalLabel}
                            </span>
                          </span>
                        </div>

                        {entry.lastImageUrl && (
                          <div className="aspect-square w-full bg-[#F7F7F5] border-b-2 border-[#1E1E1E] overflow-hidden">
                            <img
                              src={entry.lastImageUrl}
                              alt={`Última creación de ${entry.alias}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        <div className="p-5 flex items-center justify-between gap-4 bg-white">
                          <div className="min-w-0">
                            <p
                              className={`font-display font-extrabold text-[#1E1E1E] truncate ${
                                isFirst ? 'text-3xl' : 'text-2xl'
                              }`}
                            >
                              @{entry.alias}
                            </p>
                            <p className="text-sm font-medium text-[#4B5563] mt-1">
                              {entry.roundsPlayed}{' '}
                              {entry.roundsPlayed === 1 ? 'ronda' : 'rondas'} · mejor{' '}
                              <span className="font-mono font-bold text-[#1E1E1E]">
                                {entry.bestScore}
                              </span>
                            </p>
                          </div>

                          <div
                            className={`text-right shrink-0 px-3.5 py-2 rounded-xl border-2 border-[#1E1E1E] ${pointsBg}`}
                          >
                            <p
                              className={`font-mono font-bold tabular-nums leading-none text-[#1E1E1E] ${
                                isFirst ? 'text-3xl' : 'text-2xl'
                              }`}
                            >
                              {entry.totalScore}
                            </p>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1E1E1E] mt-1">
                              pts
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </section>

                {finalRestEntries.length > 0 && (
                  <DevFestWindowCard
                    title={`ranking_general (#4 - #${leaderboard.length})`}
                    headerTone="subtle"
                    className="max-w-6xl w-full mx-auto"
                  >
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                      {finalRestEntries.map((entry, idx) => (
                        <div
                          key={entry.sessionId}
                          className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#1E1E1E] bg-[#F7F7F5] px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-lg font-bold text-[#4B5563] w-8 shrink-0">
                              #{idx + 4}
                            </span>
                            {entry.lastImageUrl && (
                              <img
                                src={entry.lastImageUrl}
                                alt={`Obra de ${entry.alias}`}
                                className="w-11 h-11 rounded-lg object-cover border-2 border-[#1E1E1E] shrink-0 bg-white"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-base text-[#1E1E1E] truncate">
                                @{entry.alias}
                              </p>
                              <p className="text-xs font-medium text-[#4B5563]">
                                {entry.roundsPlayed}{' '}
                                {entry.roundsPlayed === 1 ? 'ronda' : 'rondas'} · mejor{' '}
                                {entry.bestScore}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-lg font-bold text-[#1E1E1E] bg-[#FFE7A5] border border-[#1E1E1E] px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                            {entry.totalScore} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </DevFestWindowCard>
                )}
              </>
            )}
          </main>
        )}
      </div>

      <SubmissionLightbox
        submission={selectedSubmission}
        onClose={() => setSelectedSubmission(null)}
      />
    </div>
  );
}
