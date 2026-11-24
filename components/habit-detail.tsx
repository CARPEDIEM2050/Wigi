"use client";

import { HabitMark } from "@/components/habit-mark";
import { CircleIconButton, Eyebrow, MetricChip } from "@/components/kado";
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
    weekdayShort((weekStartsOn + i) % 7)
  );
  const pickedDay = picked ?? store.today;
  const pickedRow = rowState(habit, completions, pickedDay);
  const note = completionOn(store.state, habit.id, pickedDay)?.note ?? "";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[720px] flex-col px-5 pb-28 pt-3 md:pb-8",
        embedded && "max-w-none px-8 pt-6"
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        {embedded ? (
          <div />
        ) : (
          <CircleIconButton label="返回" onClick={onBack}>
            <ChevronLeft className="size-4" />
          </CircleIconButton>
        )}
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="text-primary" onClick={onEdit}>
            编辑
          </Button>
          <CircleIconButton label="更多" onClick={onEdit}>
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
            {frequencyLabel(habit.frequency)} · {typeLabel(habit)} ·{" "}
            {habit.coins} 币
          </p>
        </div>
      </div>

      <div className="mt-5 flex gap-3">
        <MetricChip label="习惯分数" value={`${score}%`} />
        <MetricChip label="连续" value={`${streak}`} hint={`最长 ${best}`} />
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <CircleIconButton
            label="上个月"
            onClick={() => setMonth(addDays(month, -15).slice(0, 7) + "-01")}
          >
            <ChevronLeft className="size-4" />
          </CircleIconButton>
          <p className="text-[15px] font-medium">{formatMonthTitle(month)}</p>
          <CircleIconButton
            label="下个月"
            onClick={() => setMonth(addDays(month, 40).slice(0, 7) + "-01")}
          >
            <ChevronRight className="size-4" />
          </CircleIconButton>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {headers.map((label) => (
            <div
              key={label}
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
                onPick={() => setPicked(day)}
              />
            ) : (
              <div key={`e-${index}`} />
            )
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[10px] bg-card p-3">
        <p className="text-[13px] text-muted-foreground">
          {formatFullDate(pickedDay)}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {habit.type.kind === "negative" ? (
            <Button size="sm" variant="outline" onClick={() => store.markFail(habit.id, pickedDay)}>
              {pickedRow.status === "fail" ? "取消破戒" : "标记破戒"}
            </Button>
          ) : habit.type.kind === "counter" ? (
            <>
              <Button size="sm" variant="outline" onClick={() => store.bumpCounter(habit.id, -1, pickedDay)}>
                −1
              </Button>
              <Button size="sm" variant="outline" onClick={() => store.bumpCounter(habit.id, 1, pickedDay)}>
                ＋1
              </Button>
            </>
          ) : habit.type.kind === "timer" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => store.addTimerMinutes(habit.id, 5, pickedDay)}
            >
              ＋5 分钟
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => store.toggleBinary(habit.id, pickedDay)}
            >
              {pickedRow.status === "complete" ? "撤销打卡" : "补打卡"}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => store.skipHabit(habit.id, pickedDay)}
          >
            跳过这天
          </Button>
        </div>
        <Textarea
          value={note}
          placeholder="给这一天留一句备注"
          className="mt-3 min-h-16 resize-none border-0 bg-background"
          onChange={(event) =>
            store.setDayNote(habit.id, pickedDay, event.target.value)
          }
        />
      </div>

      <div className="mt-8">
        <Eyebrow className="mb-3">记录</Eyebrow>
        <div className="divide-y divide-border">
          {history.map(({ day, item }) => (
            <div key={day} className="flex items-center justify-between py-3">
              <div>
                <p className="text-[15px]">{formatDayLabel(day, store.today)}</p>
                <p className="text-[12px] text-muted-foreground">
                  {formatFullDate(day)}
                </p>
              </div>
              <p className="text-[14px] text-muted-foreground">
                {item?.status === "skip"
                  ? "跳过"
                  : item?.status === "fail"
                    ? "破戒"
                    : item && item.value > 0
                      ? habit.type.kind === "timer"
                        ? `${Math.round(item.value / 60)} 分钟`
                        : habit.type.kind === "counter"
                          ? `${item.value}`
                          : "完成"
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
    habit.type.kind === "negative" ? row.status !== "fail" && day < today : complete;
  const amount =
    row.status === "skip"
      ? 0.35
      : row.status === "partial"
        ? 0.45
        : filled || (habit.type.kind === "negative" && row.status !== "fail" && day <= today && day >= habit.createdAt.slice(0, 10))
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
