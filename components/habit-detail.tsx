"use client";

import { HabitMark } from "@/components/habit-mark";
import { CircleIconButton, MetricChip, SectionLabel } from "@/components/kado";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  addDays,
  formatDayLabel,
  formatFullDate,
  formatMonthTitle,
  monthGrid,
  weekdayShort,
} from "@/lib/dates";
import {
  bestStreak,
  completionOn,
  currentStreak,
  frequencyLabel,
  habitScore,
  rowState,
  typeLabel,
} from "@/lib/logic";
import { useStore } from "@/lib/store";
import { habitColor, isDark } from "@/lib/theme";
import type { Habit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

export function HabitDetail({
  habit,
  onBack,
  onEdit,
  embedded = false,
}: {
  habit: Habit;
  onBack: () => void;
  onEdit: () => void;
  embedded?: boolean;
}) {
  const store = useStore();
  const { t, locale } = store;
  const [month, setMonth] = useState(store.today.slice(0, 7) + "-01");
  const [picked, setPicked] = useState<string | null>(null);
  const completions = store.state.completions;
  const theme = store.state.settings.habitTheme;
  const weekStartsOn = store.state.settings.weekStartsOn;
  const score = Math.round(habitScore(habit, completions, store.today) * 100);
  const streak = currentStreak(habit, completions, store.today);
  const best = bestStreak(habit, completions, store.today);
  const history = useMemo(() => {
    const items = [];
    for (let i = 0; i < 14; i++) {
      const day = addDays(store.today, -i);
      const item = completionOn(store.state, habit.id, day);
      items.push({ day, item });
    }
    return items;
  }, [habit.id, store.state, store.today]);

  const grid = monthGrid(month, weekStartsOn);
  const headers = Array.from({ length: 7 }, (_, i) =>
    weekdayShort((weekStartsOn + i) % 7, locale)
  );
  const pickedDay = picked ?? store.today;
  const pickedRow = rowState(habit, completions, pickedDay);
  const note = completionOn(store.state, habit.id, pickedDay)?.note ?? "";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[720px] flex-col px-5 pt-3 pb-10 md:pb-8",
        embedded && "max-w-none px-8 pt-6"
      )}
    >
      <div className="sticky top-0 z-10 mb-4 flex items-center justify-between bg-background py-1">
        {embedded ? (
          <div />
        ) : (
          <CircleIconButton label={t("habit.back")} onClick={onBack}>
            <ChevronLeft className="size-4" />
          </CircleIconButton>
        )}
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="text-primary" onClick={onEdit}>
            {t("habit.editShort")}
          </Button>
          <CircleIconButton label={t("habit.more")} onClick={onEdit}>
            <MoreHorizontal className="size-4" />
          </CircleIconButton>
        </div>
      </div>

      <div className="mb-1 flex items-center gap-3">
        <HabitMark
          color={habit.color}
          icon={habit.icon}
          theme={theme}
          filled
          size={44}
        />
        <div>
          <h1 className="font-display text-[32px] leading-none tracking-[-0.4px]">
            {habit.name}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {frequencyLabel(habit.frequency, locale)} · {typeLabel(habit, locale)}{" "}
            · {t("habit.coinsUnit", { n: habit.coins })}
          </p>
        </div>
      </div>

      <div className="mt-5 flex gap-3">
        <MetricChip label={t("habit.score")} value={`${score}%`} />
        <MetricChip
          label={t("habit.streak")}
          value={`${streak}`}
          hint={t("habit.best", { n: best })}
        />
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <CircleIconButton
            label={t("habit.prevMonth")}
            onClick={() => setMonth(addDays(month, -15).slice(0, 7) + "-01")}
          >
            <ChevronLeft className="size-4" />
          </CircleIconButton>
          <p className="text-[15px] font-medium">
            {formatMonthTitle(month, locale)}
          </p>
          <CircleIconButton
            label={t("habit.nextMonth")}
            onClick={() => setMonth(addDays(month, 40).slice(0, 7) + "-01")}
          >
            <ChevronRight className="size-4" />
          </CircleIconButton>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {headers.map((label, index) => (
            <div
              key={`${label}-${index}`}
              className="pb-1 text-[11px] font-medium text-muted-foreground"
            >
              {label}
            </div>
          ))}
          {grid.map((day, index) =>
            day ? (
              <DayCell
                key={day}
                day={day}
                today={store.today}
                selected={pickedDay === day}
                habit={habit}
                onPick={() => {
                  setPicked(day);
                  if (day <= store.today) store.logDay(habit.id, day);
                }}
              />
            ) : (
              <div key={`e-${index}`} />
            )
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[18px] bg-card p-3">
        <p className="text-[13px] text-muted-foreground">
          {formatFullDate(pickedDay, locale)}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {habit.type.kind === "negative" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => store.markFail(habit.id, pickedDay)}
            >
              {pickedRow.status === "fail"
                ? t("habit.unslip")
                : t("habit.markSlipped")}
            </Button>
          ) : habit.type.kind === "counter" ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => store.bumpCounter(habit.id, -1, pickedDay)}
              >
                −1
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => store.bumpCounter(habit.id, 1, pickedDay)}
              >
                ＋1
              </Button>
            </>
          ) : habit.type.kind === "timer" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => store.addTimerMinutes(habit.id, 5, pickedDay)}
            >
              ＋5
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => store.toggleBinary(habit.id, pickedDay)}
            >
              {pickedRow.status === "complete"
                ? t("habit.uncheck")
                : t("habit.check")}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => store.skipHabit(habit.id, pickedDay)}
          >
            {t("habit.skipDay")}
          </Button>
        </div>
        <Textarea
          value={note}
          placeholder={t("habit.note")}
          className="mt-3 min-h-16 resize-none border-0 bg-background"
          onChange={(event) =>
            store.setDayNote(habit.id, pickedDay, event.target.value)
          }
        />
      </div>

      <div className="mt-8">
        <SectionLabel className="mb-3">{t("habit.history")}</SectionLabel>
        <div className="divide-y divide-border">
          {history.map(({ day, item }) => (
            <div key={day} className="flex items-center justify-between py-3">
              <div>
                <p className="text-[15px]">
                  {formatDayLabel(day, store.today, locale)}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {formatFullDate(day, locale)}
                </p>
              </div>
              <p className="text-[14px] text-muted-foreground">
                {item?.status === "skip"
                  ? t("habit.skipped")
                  : item?.status === "fail"
                    ? t("habit.slipped")
                    : item && item.value > 0
                      ? habit.type.kind === "timer"
                        ? `${Math.round(item.value / 60)}m`
                        : habit.type.kind === "counter"
                          ? `${item.value}`
                          : t("habit.done")
                      : "—"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DayCell({
  day,
  today,
  selected,
  habit,
  onPick,
}: {
  day: string;
  today: string;
  selected: boolean;
  habit: Habit;
  onPick: () => void;
}) {
  const store = useStore();
  const row = rowState(habit, store.state.completions, day);
  const dark = isDark();
  const base = habitColor(habit.color, store.state.settings.habitTheme, dark);
  const complete =
    habit.type.kind === "negative"
      ? row.status !== "fail" && day <= today && row.status !== "none"
        ? false
        : row.status === "fail"
      : row.status === "complete" || row.status === "skip";
  const filled =
    habit.type.kind === "negative"
      ? row.status !== "fail" && day < today
      : complete;
  const amount =
    row.status === "skip"
      ? 0.35
      : row.status === "partial"
        ? 0.45
        : filled ||
            (habit.type.kind === "negative" &&
              row.status !== "fail" &&
              day <= today &&
              day >= habit.createdAt.slice(0, 10))
          ? habit.type.kind === "negative" && row.status !== "fail"
            ? day === today && row.status === "none"
              ? 0
              : 1
            : 1
          : 0;

  const bg =
    amount <= 0
      ? "var(--card)"
      : `color-mix(in oklab, ${base} ${Math.round(amount * 100)}%, var(--background))`;

  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "flex aspect-square items-center justify-center rounded-[10px] text-[13px] tabular-nums",
        selected ? "ring-1 ring-primary" : "",
        day === today ? "font-semibold" : ""
      )}
      style={{
        background: bg,
        color: amount > 0.6 ? "var(--background)" : "var(--foreground)",
      }}
    >
      {Number(day.slice(8))}
    </button>
  );
}
