"use client";

import { HabitGlyph } from "@/lib/icons";
import { DisplayTitle, EmptyState, Screen } from "@/components/kado";
import { StreakFlame } from "@/components/streak-flame";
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
import { useEffect, useRef } from "react";

export function OverviewView() {
  const store = useStore();
  const { t, locale } = store;
  const habits = activeHabits(store.state).filter(
    (habit) => habit.type.kind !== "task"
  );
  const days = lastNDays(store.today, 30);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    node.scrollLeft = node.scrollWidth;
  }, [habits.length, days.length]);

  if (habits.length === 0) {
    return (
      <Screen>
        <DisplayTitle className="mb-6 pt-2">{t("tab.overview")}</DisplayTitle>
        <EmptyState
          title={t("overview.emptyTitle")}
          description={t("overview.emptyBody") || undefined}
        />
      </Screen>
    );
  }

  return (
    <Screen className="md:max-w-[960px]">
      <DisplayTitle className="mb-6 pt-2">{t("tab.overview")}</DisplayTitle>
      <div ref={scroller} className="overflow-x-auto pb-4">
        <div className="min-w-[720px]">
          <DayStrip count={days.length}>
            {days.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] leading-tight text-muted-foreground"
              >
                {weekdayShort(day, locale)}
                <div className="tabular-nums">{Number(day.slice(8))}</div>
              </div>
            ))}
          </DayStrip>
          <div className="mt-2 flex flex-col gap-5">
            {habits.map((habit) => (
              <OverviewRow key={habit.id} habit={habit} days={days} />
            ))}
          </div>
        </div>
      </div>
    </Screen>
  );
}

function DayStrip({
  children,
  count,
}: {
  children: React.ReactNode;
  count: number;
}) {
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {children}
    </div>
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
      <div className="sticky left-0 z-10 mb-1.5 flex w-fit max-w-[min(280px,70vw)] items-center gap-2 bg-background pr-3">
        <span style={{ color: ink }}>
          <HabitGlyph id={habit.icon} className="size-4" />
        </span>
        <span className="truncate text-[14px] font-medium">{habit.name}</span>
        <p className="flex shrink-0 items-center gap-1 text-[12px] text-muted-foreground">
          <StreakFlame streak={streak} />
          {streak > 0 ? `${streak} · ${score}%` : `${score}%`}
        </p>
      </div>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      >
        {days.map((day) => {
          const row = rowState(habit, store.state.completions, day);
          const created = habit.createdAt.slice(0, 10);
          const amount =
            day < created
              ? 0
              : habit.type.kind === "negative"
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
              aria-label={store.t("overview.aria", {
                name: habit.name,
                day,
              })}
              onClick={() => store.logDay(habit.id, day)}
              className="aspect-square rounded-[8px] transition-colors duration-200 ease-out"
              style={{ background: bg }}
            />
          );
        })}
      </div>
    </div>
  );
}
