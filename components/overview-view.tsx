"use client";

import { HabitGlyph } from "@/lib/icons";
import { DisplayTitle, EmptyState, Screen } from "@/components/kado";
import { lastNDays, weekdayShort } from "@/lib/dates";
import {
  activeHabits,
  currentStreak,
  habitScore,
  rowState,
} from "@/lib/logic";
import { useStore } from "@/lib/store";
import { habitColor, habitInk, isDark } from "@/lib/theme";
import type { Habit } from "@/lib/types";
import { Flame } from "lucide-react";

export function OverviewView() {
  const store = useStore();
  const habits = activeHabits(store.state).filter(
    (habit) => habit.type.kind !== "task"
  );
  const days = lastNDays(store.today, 30);

  if (habits.length === 0) {
    return (
      <Screen>
        <DisplayTitle className="mb-6 pt-2">总览</DisplayTitle>
        <EmptyState
          title="还没有可看的格子"
          description="习惯出现在今天之后，这里会铺开最近三十天。"
        />
      </Screen>
    );
  }

  return (
    <Screen className="md:max-w-[960px]">
      <DisplayTitle className="mb-6 pt-2">总览</DisplayTitle>
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[720px]">
          <div
            className="mb-2 grid items-center gap-1.5 pl-[168px]"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          >
            {days.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] text-muted-foreground"
              >
                {weekdayShort(day)}
                <div className="tabular-nums">{Number(day.slice(8))}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-5">
            {habits.map((habit) => (
              <OverviewRow key={habit.id} habit={habit} days={days} />
            ))}
          </div>
        </div>
      </div>
    </Screen>
  );
}

function OverviewRow({ habit, days }: { habit: Habit; days: string[] }) {
  const store = useStore();
  const dark = isDark();
  const theme = store.state.settings.habitTheme;
  const base = habitColor(habit.color, theme, dark);
  const ink = habitInk(habit.color, theme, dark);
  const streak = currentStreak(habit, store.state.completions, store.today);
  const score = Math.round(
    habitScore(habit, store.state.completions, store.today) * 100
  );

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span style={{ color: ink }}>
            <HabitGlyph id={habit.icon} className="size-4" />
          </span>
          <span className="text-[14px] font-medium">{habit.name}</span>
        </div>
        <p className="flex items-center gap-1 text-[12px] text-muted-foreground">
          <Flame className="size-3 text-[oklch(0.64_0.12_65)]" />
          {streak} · {score}%
        </p>
      </div>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      >
        {days.map((day) => {
          const row = rowState(habit, store.state.completions, day);
          const amount =
            habit.type.kind === "negative"
              ? row.status === "fail"
                ? 0.2
                : day <= store.today
                  ? 1
                  : 0
              : row.status === "complete"
                ? 1
                : row.status === "skip"
                  ? 0.35
                  : row.status === "partial"
                    ? Math.max(0.2, row.progress)
                    : 0;
          const bg =
            amount <= 0
              ? "var(--card)"
              : `color-mix(in oklab, ${base} ${Math.round(amount * 100)}%, var(--background))`;
          return (
            <button
              key={day}
              type="button"
              aria-label={`${habit.name} ${day}`}
              onClick={() => {
                if (habit.type.kind === "binary" || habit.type.kind === "task") {
                  store.toggleBinary(habit.id, day);
                } else if (habit.type.kind === "negative") {
                  store.markFail(habit.id, day);
                } else if (habit.type.kind === "counter") {
                  store.bumpCounter(habit.id, row.status === "complete" ? -row.valueToday : (habit.type.target - row.valueToday), day);
                } else if (habit.type.kind === "timer") {
                  if (row.status === "complete") return;
                  store.addTimerMinutes(
                    habit.id,
                    Math.ceil((habit.type.targetSeconds - row.valueToday) / 60),
                    day
                  );
                }
              }}
              className="aspect-square rounded-[8px] transition-colors duration-200 ease-out"
              style={{ background: bg }}
            />
          );
        })}
      </div>
    </div>
  );
}
