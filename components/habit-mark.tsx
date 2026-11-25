"use client";

import { HabitGlyph } from "@/lib/icons";
import { habitColor, habitInk, isDark } from "@/lib/theme";
import type { HabitColor, HabitIconId, HabitThemeId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export function HabitMark({
  color,
  icon,
  theme,
  filled,
  progress = 0,
  size = 38,
}: {
  color: HabitColor;
  icon: HabitIconId;
  theme: HabitThemeId;
  filled?: boolean;
  progress?: number;
  size?: number;
}) {
  const dark = isDark();
  const base = habitColor(color, theme, dark);
  const ink = habitInk(color, theme, dark);
  const r = (size - 3) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span
        className="absolute inset-0 rounded-full transition-colors duration-200 ease-out"
        style={{
          background: filled
            ? base
            : `color-mix(in oklab, ${base} 16%, var(--background))`,
        }}
      />
      {!filled ? (
        <svg
          className="absolute inset-0"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={base}
            strokeOpacity={0.36}
            strokeWidth={1.5}
          />
          {progress > 0 && progress < 1 ? (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={base}
              strokeWidth={1.5}
              strokeDasharray={c}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          ) : null}
        </svg>
      ) : null}
      <span
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ color: filled ? "var(--background)" : ink }}
      >
        <HabitGlyph id={icon} className="size-[18px]" />
      </span>
    </span>
  );
}

export function CheckControl({
  color,
  theme,
  complete,
  onClick,
  label,
}: {
  color: HabitColor;
  theme: HabitThemeId;
  complete: boolean;
  onClick: () => void;
  label: string;
}) {
  const dark = isDark();
  const base = habitColor(color, theme, dark);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex size-[28px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ease-out",
        complete ? "text-[var(--background)]" : ""
      )}
      style={{
        background: complete
          ? base
          : `color-mix(in oklab, ${base} 14%, var(--background))`,
        color: complete ? "var(--background)" : habitInk(color, theme, dark),
      }}
    >
      <Check className="size-3.5" strokeWidth={2.4} />
    </button>
  );
}

export function ColorDot({
  color,
  theme,
  selected,
  onClick,
}: {
  color: HabitColor;
  theme: HabitThemeId;
  selected?: boolean;
  onClick?: () => void;
}) {
  const dark = isDark();
  const base = habitColor(color, theme, dark);
  return (
    <button
      type="button"
      aria-label={color}
      onClick={onClick}
      className="relative size-8 rounded-full"
      style={{ background: base }}
    >
      {selected ? (
        <span className="absolute inset-0 flex items-center justify-center text-[var(--background)]">
          <Check className="size-3.5" strokeWidth={2.6} />
        </span>
      ) : null}
    </button>
  );
}

