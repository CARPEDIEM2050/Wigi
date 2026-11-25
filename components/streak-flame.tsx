"use client";

import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

/** Outline at 1, solid fill when the streak is longer than a day. */
export function StreakFlame({
  streak,
  className,
}: {
  streak: number;
  className?: string;
}) {
  if (streak <= 0) return null;
  const solid = streak > 1;
  return (
    <Flame
      className={cn("size-3 text-[oklch(0.64_0.12_65)]", className)}
      fill={solid ? "currentColor" : "none"}
      strokeWidth={solid ? 1.5 : 2}
    />
  );
}
