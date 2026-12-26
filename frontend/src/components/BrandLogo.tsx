interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/10 shadow-[0_0_22px_rgba(52,211,153,0.22)]">
        <svg
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5 text-emerald-300"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.2 14.9 9.1 21.8 12 14.9 14.9 12 21.8 9.1 14.9 2.2 12 9.1 9.1 12 2.2Z"
            fill="currentColor"
          />
          <circle cx="12" cy="12" r="2.2" fill="#06221c" />
        </svg>
      </span>
      <span className="inline-flex items-baseline gap-1 font-semibold tracking-[-0.03em] text-white">
        <span className={compact ? "text-[1rem]" : "text-[1.12rem]"}>PathFinder</span>
        <span className="font-mono text-[0.7rem] font-medium text-emerald-300/90">2.0</span>
      </span>
    </span>
  );
}
