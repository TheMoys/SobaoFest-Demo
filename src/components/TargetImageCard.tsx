import { ImageOff, Maximize2, X } from 'lucide-react';
import { useState } from 'react';

interface TargetImageCardProps {
  src: string;
  title: string;
  allowZoom?: boolean;
  label?: string;
}

export function TargetImageCard({
  src,
  title,
  allowZoom = false,
  label = 'IMAGEN OBJETIVO',
}: TargetImageCardProps) {
  const [hasError, setHasError] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <div className="group relative overflow-hidden rounded-2xl border-2 border-[#1E1E1E] bg-white shadow-[4px_4px_0px_#1E1E1E]">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b-2 border-[#1E1E1E] bg-[#FFE7A5]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full border border-[#1E1E1E] bg-[#EA4335]" />
              <span className="h-2.5 w-2.5 rounded-full border border-[#1E1E1E] bg-[#F9AB00]" />
              <span className="h-2.5 w-2.5 rounded-full border border-[#1E1E1E] bg-[#34A853]" />
            </div>
            <span className="font-mono text-xs font-bold tracking-wider uppercase text-[#1E1E1E] truncate">
              {label}
            </span>
          </div>
          {allowZoom && !hasError && (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              aria-label="Ampliar imagen objetivo"
              className="inline-flex items-center gap-1.5 px-3 py-1 min-h-[36px] rounded-xl border-2 border-[#1E1E1E] bg-white hover:bg-[#F7F7F5] text-xs font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] active:translate-y-0.5 active:shadow-none transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Ampliar</span>
            </button>
          )}
        </div>

        <div className="aspect-square w-full bg-[#F7F7F5] overflow-hidden flex items-center justify-center">
          {hasError ? (
            <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-[#4B5563]">
              <ImageOff className="w-8 h-8 text-[#EA4335]" />
              <p className="text-sm font-semibold">Falta cargar {src}</p>
            </div>
          ) : (
            <img
              src={src}
              alt={title}
              onError={() => setHasError(true)}
              onClick={() => allowZoom && setZoomed(true)}
              className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] ${
                allowZoom ? 'cursor-zoom-in' : ''
              }`}
            />
          )}
        </div>
      </div>

      {allowZoom && zoomed && !hasError && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista ampliada de la imagen objetivo"
          className="fixed inset-0 z-50 bg-[#1E1E1E]/80 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Cerrar vista ampliada"
            className="self-end mb-3 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full border-2 border-[#1E1E1E] bg-white text-[#1E1E1E] hover:bg-[#FFE7A5] shadow-[3px_3px_0px_#1E1E1E] transition"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={src}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82dvh] max-w-full rounded-2xl border-2 border-[#1E1E1E] bg-white shadow-[6px_6px_0px_#1E1E1E] object-contain"
          />
        </div>
      )}
    </>
  );
}
