import { type MouseEvent, type ReactNode, useRef, useState } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  asButton?: boolean;
}

export function SpotlightCard({
  children,
  className = "",
  onClick,
  asButton = false,
}: SpotlightCardProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const handleLeave = () => setSpot((s) => ({ ...s, active: false }));

  const sharedClasses = `pf-glass group relative overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[rgba(167,243,208,0.2)] ${className}`;
  const overlay = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-500"
      style={{
        opacity: spot.active ? 1 : 0,
        background: `radial-gradient(300px circle at ${spot.x}% ${spot.y}%, rgba(110, 231, 183, 0.09), transparent 68%)`,
      }}
    />
  );

  if (asButton) {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type="button"
        onClick={onClick}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className={`cursor-pointer text-left ${sharedClasses}`}
      >
        {overlay}
        <div className="relative z-10 h-full">{children}</div>
      </button>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={sharedClasses}
    >
      {overlay}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
