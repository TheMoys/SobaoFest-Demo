interface ScoreBadgeProps {
  score: number | null;
  size?: 'sm' | 'md' | 'lg';
}

export function ScoreBadge({ score, size = 'md' }: ScoreBadgeProps) {
  const safeScore = score ?? 0;

  const tierClasses =
    safeScore >= 80
      ? 'bg-[#F9AB00] text-[#1E1E1E]'
      : safeScore >= 60
        ? 'bg-[#C3ECF6] text-[#1E1E1E]'
        : 'bg-[#F0F0EE] text-[#1E1E1E]';

  const sizeClasses =
    size === 'lg'
      ? 'px-4 py-1.5 text-2xl rounded-xl'
      : size === 'sm'
        ? 'px-2.5 py-0.5 text-sm rounded-lg'
        : 'px-3 py-1 text-lg rounded-xl';

  return (
    <span
      className={`inline-flex items-baseline gap-1 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-mono font-bold tabular-nums ${tierClasses} ${sizeClasses}`}
    >
      <span>{safeScore}</span>
      <span className="text-xs opacity-80">/100</span>
    </span>
  );
}
