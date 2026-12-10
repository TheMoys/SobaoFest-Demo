import type { ReactNode } from 'react';

export function GoogleColorStrip() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-4 h-2.5 w-full border-b-2 border-[#1E1E1E] shrink-0"
    >
      <div className="bg-[#4285F4]" />
      <div className="bg-[#EA4335]" />
      <div className="bg-[#F9AB00]" />
      <div className="bg-[#34A853]" />
    </div>
  );
}

interface GdgLogoProps {
  showText?: boolean;
  compact?: boolean;
}

export function GdgLogo({ showText = false, compact = false }: GdgLogoProps) {
  const svgSizeClass = compact ? 'w-10 h-6' : 'w-12 h-7';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 84 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgSizeClass}
        aria-hidden="true"
      >
        {/* Left < chevron: Blue bottom bar underneath, Red top bar */}
        <path
          d="M34 34 L12 22 L34 10"
          stroke="none"
          fill="none"
        />
        <rect
          x="10"
          y="21"
          width="27"
          height="11"
          rx="5.5"
          transform="rotate(28 10 21)"
          fill="#4285F4"
          stroke="#1E1E1E"
          strokeWidth="2.2"
        />
        <rect
          x="5"
          y="16"
          width="27"
          height="11"
          rx="5.5"
          transform="rotate(-28 5 16)"
          fill="#EA4335"
          stroke="#1E1E1E"
          strokeWidth="2.2"
        />
        {/* Right > chevron: Yellow bottom bar underneath, Green top bar */}
        <rect
          x="47"
          y="33"
          width="27"
          height="11"
          rx="5.5"
          transform="rotate(-28 47 33)"
          fill="#F9AB00"
          stroke="#1E1E1E"
          strokeWidth="2.2"
        />
        <rect
          x="52"
          y="4"
          width="27"
          height="11"
          rx="5.5"
          transform="rotate(28 52 4)"
          fill="#34A853"
          stroke="#1E1E1E"
          strokeWidth="2.2"
        />
      </svg>

      {showText && (
        <div className="leading-none">
          <p className="text-xs font-extrabold tracking-tight text-[#1E1E1E]">
            Google Developer Groups
          </p>
        </div>
      )}
    </div>
  );
}

interface DevFestLockupProps {
  size?: 'sm' | 'md' | 'lg';
  showChapter?: boolean;
}

export function DevFestLockup({
  size = 'md',
  showChapter = true,
}: DevFestLockupProps) {
  const braceSvgClass =
    size === 'lg'
      ? 'w-8 h-12 sm:w-10 sm:h-14'
      : size === 'sm'
        ? 'w-5 h-7'
        : 'w-6 h-9';

  const wordClass =
    size === 'lg'
      ? 'text-4xl sm:text-5xl font-extrabold tracking-tight'
      : size === 'sm'
        ? 'text-xl font-extrabold tracking-tight'
        : 'text-2xl sm:text-3xl font-extrabold tracking-tight';

  const pillClass =
    size === 'lg'
      ? 'px-3.5 py-1 text-base font-extrabold rounded-full'
      : size === 'sm'
        ? 'px-2.5 py-0.5 text-xs font-bold rounded-full'
        : 'px-3 py-0.5 text-sm font-extrabold rounded-full';

  return (
    <div className="inline-flex flex-wrap items-center gap-2 sm:gap-2.5">
      <div className="inline-flex items-center gap-1">
        {/* Left Curly Brace { */}
        <svg
          viewBox="0 0 28 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={braceSvgClass}
          aria-hidden="true"
        >
          <path
            d="M22 4 H17 C12 4 10 7 10 12 V16 C10 19 8 20.5 4 22 C8 23.5 10 25 10 28 V32 C10 37 12 40 17 40 H22 V33.5 H18.5 C16.5 33.5 16 32.5 16 30.5 V26.5 C16 24 14.8 22.7 13 22 C14.8 21.3 16 20 16 17.5 V13.5 C16 11.5 16.5 10.5 18.5 10.5 H22 V4 Z"
            fill="#F9AB00"
            stroke="#1E1E1E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>

        <span className={`font-display text-[#1E1E1E] leading-none ${wordClass}`}>
          DevFest
        </span>

        {/* Right Curly Brace } */}
        <svg
          viewBox="0 0 28 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={braceSvgClass}
          aria-hidden="true"
        >
          <path
            d="M6 4 H11 C16 4 18 7 18 12 V16 C18 19 20 20.5 24 22 C20 23.5 18 25 18 28 V32 C18 37 16 40 11 40 H6 V33.5 H9.5 C11.5 33.5 12 32.5 12 30.5 V26.5 C12 24 13.2 22.7 15 22 C13.2 21.3 12 20 12 17.5 V13.5 C12 11.5 11.5 10.5 9.5 10.5 H6 V4 Z"
            fill="#F9AB00"
            stroke="#1E1E1E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {showChapter && (
        <div className="inline-flex items-center gap-1.5">
          <span
            className={`border-2 border-[#1E1E1E] bg-white text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] leading-none ${pillClass}`}
          >
            SobaoFest
          </span>
          <span
            className={`border-2 border-[#1E1E1E] bg-[#1E1E1E] text-white font-mono shadow-[2px_2px_0px_#4285F4] leading-none ${pillClass}`}
          >
            2026
          </span>
        </div>
      )}
    </div>
  );
}

interface DevFestAiBadgeProps {
  label?: string;
  size?: 'sm' | 'md';
}

export function DevFestAiBadge({
  label = 'AI @DevFest',
  size = 'sm',
}: DevFestAiBadgeProps) {
  const sizeClasses =
    size === 'md'
      ? 'px-3.5 py-1.5 text-sm gap-2'
      : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full border-2 border-[#1E1E1E] bg-[#F8D8D8] font-display font-extrabold tracking-wide text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${sizeClasses}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
        aria-hidden="true"
      >
        <path
          d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
          stroke="#1E1E1E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}

interface DevFestCodeTagProps {
  children: ReactNode;
  tone?: 'green' | 'sky' | 'butter' | 'pink' | 'white';
}

const CODE_TAG_TONES: Record<NonNullable<DevFestCodeTagProps['tone']>, string> = {
  green: 'bg-[#CCF6C5]',
  sky: 'bg-[#C3ECF6]',
  butter: 'bg-[#FFE7A5]',
  pink: 'bg-[#F8D8D8]',
  white: 'bg-white',
};

export function DevFestCodeTag({
  children,
  tone = 'green',
}: DevFestCodeTagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-[#1E1E1E] font-mono text-xs font-bold text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${CODE_TAG_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

interface DevFestWindowCardProps {
  title: string;
  headerTone?: 'subtle' | 'sky' | 'butter' | 'mint' | 'pink';
  rightSlot?: ReactNode;
  children: ReactNode;
  className?: string;
}

const WINDOW_HEADER_TONES: Record<
  NonNullable<DevFestWindowCardProps['headerTone']>,
  string
> = {
  subtle: 'bg-[#F7F7F5]',
  sky: 'bg-[#C3ECF6]',
  butter: 'bg-[#FFE7A5]',
  mint: 'bg-[#CCF6C5]',
  pink: 'bg-[#F8D8D8]',
};

export function DevFestWindowCard({
  title,
  headerTone = 'subtle',
  rightSlot,
  children,
  className = '',
}: DevFestWindowCardProps) {
  return (
    <div
      className={`rounded-2xl border-2 border-[#1E1E1E] bg-white shadow-[4px_4px_0px_#1E1E1E] overflow-hidden ${className}`}
    >
      <div
        className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-[#1E1E1E] ${WINDOW_HEADER_TONES[headerTone]}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#EA4335]" />
            <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#F9AB00]" />
            <span className="h-3 w-3 rounded-full border border-[#1E1E1E] bg-[#34A853]" />
          </div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1E1E1E] truncate">
            {title}
          </span>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}
