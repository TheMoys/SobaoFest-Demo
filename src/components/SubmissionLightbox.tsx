import { MessageSquareQuote, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import type { SubmissionDoc } from '../types/game';
import { ScoreBadge } from './ScoreBadge';

interface SubmissionLightboxProps {
  submission: SubmissionDoc | null;
  onClose: () => void;
}

export function SubmissionLightbox({ submission, onClose }: SubmissionLightboxProps) {
  useEffect(() => {
    if (!submission) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [submission, onClose]);

  if (!submission) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Obra de ${submission.alias}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1E1E1E]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-3xl border-2 border-[#1E1E1E] bg-white overflow-hidden shadow-[8px_8px_0px_#1E1E1E] my-auto"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b-2 border-[#1E1E1E] bg-[#F7F7F5]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#EA4335]" />
              <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#F9AB00]" />
              <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#34A853]" />
            </div>
            <span className="font-display text-lg sm:text-xl font-extrabold text-[#1E1E1E] truncate">
              @{submission.alias}
            </span>
            <ScoreBadge score={submission.score} size="lg" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#1E1E1E] bg-white text-[#1E1E1E] hover:bg-[#F8D8D8] shadow-[2px_2px_0px_#1E1E1E] active:translate-y-0.5 active:shadow-none transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-square w-full bg-[#F7F7F5] border-b-2 md:border-b-0 md:border-r-2 border-[#1E1E1E] overflow-hidden flex items-center justify-center">
            {submission.imageUrl ? (
              <img
                src={submission.imageUrl}
                alt={`Creación de ${submission.alias}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-medium text-[#4B5563]">Sin imagen</span>
            )}
          </div>

          <div className="p-5 sm:p-6 flex flex-col justify-center gap-4 bg-white">
            <div className="rounded-2xl border-2 border-[#1E1E1E] bg-[#C3ECF6] p-4 space-y-1.5 shadow-[3px_3px_0px_#1E1E1E]">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Prompt escrito</span>
              </p>
              <p className="text-sm sm:text-base font-medium text-[#1E1E1E] leading-relaxed italic">
                “{submission.prompt}”
              </p>
            </div>

            {submission.judgeComment && (
              <div className="rounded-2xl border-2 border-[#1E1E1E] bg-[#FFE7A5] p-4 space-y-1.5 shadow-[3px_3px_0px_#1E1E1E]">
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
                  <MessageSquareQuote className="w-3.5 h-3.5" />
                  <span>Veredicto del Jurado IA</span>
                </p>
                <p className="text-sm sm:text-base font-semibold text-[#1E1E1E] leading-relaxed">
                  “{submission.judgeComment}”
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
