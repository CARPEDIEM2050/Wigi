"use client";

import { CheckControl, HabitMark } from "@/components/habit-mark";
import { StreakFlame } from "@/components/streak-flame";
import {
  currentStreak,
  formatTimer,
  habitScore,
  rowState,
  type RowState,
} from "@/lib/logic";
import { useStore } from "@/lib/store";
import { habitColor, habitInk, isDark } from "@/lib/theme";
import type { Habit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { useRef } from "react";

export function HabitRow({
  habit,
  selected,
  showChevron = true,
  onOpen,
  onLongPress,
}: {
  habit: Habit;
  selected?: boolean;
  showChevron?: boolean;
  onOpen: () => void;
  onLongPress: () => void;
}) {
  const store = useStore();
  const completions = store.state.completions;
  const theme = store.state.settings.habitTheme;
  const row = rowState(habit, completions, store.today);
  const streak = currentStreak(habit, completions, store.today);
  const score = Math.round(habitScore(habit, completions, store.today) * 100);
  const timer = useRef<number | null>(null);

  const filled =
    habit.type.kind === "negative"
      ? row.status === "fail"
      : row.status === "complete";

  const progress =
    habit.type.kind === "counter" || habit.type.kind === "timer"
      ? row.progress
      : filled
        ? 1
        : 0;

  return (
    <div
      data-row
      className={cn(
        "flex items-center gap-3 px-3.5 py-3.5 transition-colors duration-200 ease-out",
        selected ? "bg-accent" : "bg-transparent"
      )}
      onClick={onOpen}
      onContextMenu={(event) => {
        event.preventDefault();
        onLongPress();
      }}
      onPointerDown={() => {
        timer.current = window.setTimeout(() => onLongPress(), 480);
      }}
      onPointerUp={() => {
        if (timer.current) window.clearTimeout(timer.current);
      }}
      onPointerLeave={() => {
        if (timer.current) window.clearTimeout(timer.current);
      }}
    >
      <HabitMark
        color={habit.color}
        icon={habit.icon}
        theme={theme}
        filled={filled}
        progress={progress}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-foreground">
          {habit.name}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
          <StreakFlame streak={streak} />
          <span>
            {streak > 0 ? `${streak} · ${score}%` : `${score}%`}
          </span>
        </p>
      </div>
      <Trailing
        habit={habit}
        row={row}
        checkLabel={row.status === "complete" ? store.t("habit.uncheck") : store.t("habit.check")}
        slippedLabel={store.t("habit.slipped")}
        skippedLabel={store.t("habit.skipped")}
        onToggle={() => store.toggleBinary(habit.id)}
        onInc={() => store.bumpCounter(habit.id, 1)}
        onDec={() => store.bumpCounter(habit.id, -1)}
        onTimer={() => store.addTimerMinutes(habit.id, 5)}
      />
      {showChevron ? (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
      ) : null}
    </div>
  );
}

function Trailing({
  habit,
  row,
  checkLabel,
  slippedLabel,
  skippedLabel,
  onToggle,
  onInc,
  onDec,
  onTimer,
}: {
  habit: Habit;
  row: RowState;
  checkLabel: string;
  slippedLabel: string;
  skippedLabel: string;
  onToggle: () => void;
  onInc: () => void;
  onDec: () => void;
  onTimer: () => void;
}) {
  const theme = useStore().state.settings.habitTheme;

  if (habit.type.kind === "counter") {
    return (
      <div
        className="flex items-center gap-1.5"
        onClick={(event) => event.stopPropagation()}
      >
        <StepButton onClick={onDec} disabled={row.valueToday <= 0} label="减少">
          <Minus className="size-3.5" />
        </StepButton>
        <span className="w-5 text-center text-[14px] font-medium tabular-nums">
          {row.valueToday || 0}
        </span>
        <StepButton onClick={onInc} label="增加" accent color={habit.color} theme={theme}>
          <Plus className="size-3.5" />
        </StepButton>
      </div>
    );
  }

  if (habit.type.kind === "timer") {
    return (
      <div
        className="flex items-center gap-2"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="text-[13px] tabular-nums text-muted-foreground">
          {formatTimer(row.valueToday)}
        </span>
        <TimerChip color={habit.color} theme={theme} onClick={onTimer} />
      </div>
    );
  }

  if (habit.type.kind === "negative") {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        className={cn(
          "h-7 rounded-full px-2.5 text-[12px] font-medium",
          row.status === "fail"
            ? "bg-accent text-primary"
            : "bg-transparent text-primary ring-1 ring-primary/25"
        )}
      >
        {slippedLabel}
      </button>
    );
  }

  if (row.status === "skip") {
    return (
      <span className="h-7 rounded-full bg-muted px-2.5 text-[12px] font-medium text-muted-foreground">
        {skippedLabel}
      </span>
    );
  }

  return (
    <CheckControl
      color={habit.color}
      theme={theme}
      complete={row.status === "complete"}
      onClick={onToggle}
      label={checkLabel}
    />
  );
}

function TimerChip({
  color,
  theme,
  onClick,
}: {
  color: Habit["color"];
  theme: ReturnType<typeof useStore>["state"]["settings"]["habitTheme"];
  onClick: () => void;
}) {
  const dark = isDark();
  const base = habitColor(color, theme, dark);
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-7 items-center gap-0.5 rounded-full px-2.5 text-[12px] font-medium"
      style={{
        background: `color-mix(in oklab, ${base} 18%, var(--background))`,
        color: habitInk(color, theme, dark),
      }}
    >
      <Plus className="size-3" />
      5m
    </button>
  );
}

function StepButton({
  children,
  onClick,
  disabled,
  label,
  accent,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  accent?: boolean;
  color?: string;
  theme?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-7 items-center justify-center rounded-full text-[13px] disabled:opacity-30",
        accent
          ? "bg-primary/15 text-primary"
          : "bg-muted text-foreground"
      )}
    >
      {children}
    </button>
  );
}

export function CoinBalanceButton({
  balance,
  onClick,
}: {
  balance: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[13px] font-medium"
    >
      <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground">
        币
      </span>
      {balance}
    </button>
  );
}
