import { Timer } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import { useCountdown } from '../hooks/useGameData';

interface CountdownBadgeProps {
  roundEndsAt: Timestamp | null | undefined;
  size?: 'md' | 'lg' | 'xl';
}

export function CountdownBadge({ roundEndsAt, size = 'md' }: CountdownBadgeProps) {
  const { secondsLeft, formatted, isUrgent } = useCountdown(roundEndsAt);
  const isWarning = secondsLeft !== null && secondsLeft <= 30 && !isUrgent;

  const toneClasses = isUrgent
    ? 'bg-[#D93025] text-white'
    : isWarning
      ? 'bg-[#FFE7A5] text-[#1E1E1E]'
      : 'bg-[#C3ECF6] text-[#1E1E1E]';

  const sizeClasses =
    size === 'xl'
      ? 'px-5 py-2.5 text-3xl gap-3 rounded-2xl'
      : size === 'lg'
        ? 'px-4 py-2 text-xl gap-2.5 rounded-xl'
        : 'px-3 py-1.5 text-sm gap-1.5 rounded-xl';

  const iconSize = size === 'xl' ? 'w-7 h-7' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <div
      className={`inline-flex items-center border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-mono font-bold tabular-nums transition-colors duration-200 ${toneClasses} ${sizeClasses}`}
      aria-label={`Tiempo restante ${formatted}`}
    >
      <Timer className={iconSize} />
      <span>{formatted}</span>
    </div>
  );
}
