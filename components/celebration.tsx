"use client";

import { useMemo } from "react";

const COLORS = [
  "oklch(0.58 0.14 305)",
  "oklch(0.60 0.12 145)",
  "oklch(0.64 0.12 65)",
  "oklch(0.58 0.12 250)",
  "oklch(0.60 0.14 30)",
  "oklch(0.341 0.054 158)",
];

export function Confetti({ burst }: { burst: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: `${(i * 17) % 100}%`,
        delay: `${(i % 9) * 0.04}s`,
        duration: `${0.9 + (i % 5) * 0.12}s`,
        color: COLORS[i % COLORS.length],
        rotate: `${(i * 47) % 360}deg`,
        width: 6 + (i % 4) * 2,
        height: 8 + (i % 3) * 3,
      })),
    []
  );

  if (!burst) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="confetti-piece absolute top-[-12px] rounded-[1px]"
          style={{
            left: piece.left,
            width: piece.width,
            height: piece.height,
            background: piece.color,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
            transform: `rotate(${piece.rotate})`,
          }}
        />
      ))}
    </div>
  );
}

export function CelebrationOverlay({
  title,
  caption,
  onDismiss,
}: {
  title: string;
  caption: string;
  onDismiss: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onDismiss}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[color-mix(in_oklab,var(--background)_88%,transparent)] px-8 text-center backdrop-blur-[2px]"
    >
      <Confetti burst />
      <p className="font-display text-[40px] leading-[1.05] tracking-[-0.4px] text-foreground">
        {title}
      </p>
      <p className="mt-3 max-w-sm text-[16px] leading-relaxed text-muted-foreground">
        {caption}
      </p>
      <p className="mt-8 text-[12px] tracking-wide text-muted-foreground">
        点任意处继续
      </p>
    </button>
  );
}

export function CoinToast({
  text,
  tone,
  onClick,
}: {
  text: string;
  tone?: "earn" | "spend" | "warn";
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed top-4 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-border bg-card px-4 py-2 text-[13px] font-medium text-foreground shadow-[0_8px_24px_rgba(27,26,23,0.08)] md:top-[4.75rem]"
    >
      <span
        className={
          tone === "earn"
            ? "text-primary"
            : tone === "spend"
              ? "text-destructive"
              : ""
        }
      >
        {text}
      </span>
    </button>
  );
}
