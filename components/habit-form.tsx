"use client";

import { ColorDot } from "@/components/habit-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { HabitGlyph } from "@/lib/icons";
import { useStore } from "@/lib/store";
import { habitInk, isDark } from "@/lib/theme";
import {
  COIN_PRESETS,
  HABIT_COLOR_IDS,
  HABIT_ICON_IDS,
  type Frequency,
  type Habit,
  type HabitColor,
  type HabitIconId,
  type HabitType,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useState } from "react";

const WEEKDAYS = [
  { id: 1, label: "一" },
  { id: 2, label: "二" },
  { id: 3, label: "三" },
  { id: 4, label: "四" },
  { id: 5, label: "五" },
  { id: 6, label: "六" },
  { id: 0, label: "日" },
];

type Draft = {
  name: string;
  color: HabitColor;
  icon: HabitIconId;
  coins: number;
  typeKind: HabitType["kind"];
  counterTarget: number;
  timerMinutes: number;
  freqKind: Frequency["kind"];
  daysPerWeek: number;
  specificDays: number[];
  everyN: number;
};

function fromHabit(habit?: Habit): Draft {
  if (!habit) {
    return {
      name: "",
      color: "green",
      icon: "lotus",
      coins: 4,
      typeKind: "binary",
      counterTarget: 8,
      timerMinutes: 30,
      freqKind: "daily",
      daysPerWeek: 3,
      specificDays: [1, 3, 5],
      everyN: 2,
    };
  }
  return {
    name: habit.name,
    color: habit.color,
    icon: habit.icon,
    coins: habit.coins,
    typeKind: habit.type.kind,
    counterTarget: habit.type.kind === "counter" ? habit.type.target : 8,
    timerMinutes:
      habit.type.kind === "timer" ? Math.round(habit.type.targetSeconds / 60) : 30,
    freqKind: habit.frequency.kind,
    daysPerWeek:
      habit.frequency.kind === "daysPerWeek" ? habit.frequency.count : 3,
    specificDays:
      habit.frequency.kind === "specificDays"
        ? habit.frequency.days
        : [1, 3, 5],
    everyN: habit.frequency.kind === "everyNDays" ? habit.frequency.interval : 2,
  };
}

function toType(draft: Draft): HabitType {
  switch (draft.typeKind) {
    case "counter":
      return { kind: "counter", target: Math.max(1, draft.counterTarget) };
    case "timer":
      return {
        kind: "timer",
        targetSeconds: Math.max(1, draft.timerMinutes) * 60,
      };
    case "negative":
      return { kind: "negative" };
    case "task":
      return { kind: "task" };
    default:
      return { kind: "binary" };
  }
}

function toFrequency(draft: Draft): Frequency {
  if (draft.typeKind === "task") return { kind: "once" };
  switch (draft.freqKind) {
    case "daysPerWeek":
      return { kind: "daysPerWeek", count: draft.daysPerWeek };
    case "specificDays":
      return {
        kind: "specificDays",
        days: draft.specificDays.length ? draft.specificDays : [1],
      };
    case "everyNDays":
      return { kind: "everyNDays", interval: Math.max(1, draft.everyN) };
    case "once":
      return { kind: "once" };
    default:
      return { kind: "daily" };
  }
}

export function HabitFormSheet({
  open,
  onOpenChange,
  habit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: Habit;
}) {
  const store = useStore();
  const theme = store.state.settings.habitTheme;
  const [draft, setDraft] = useState<Draft>(() => fromHabit(habit));
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const openKey = open ? (habit?.id ?? "new") : null;
  if (open && openedFor !== openKey) {
    setOpenedFor(openKey);
    setDraft(fromHabit(habit));
  }

  const save = () => {
    const name = draft.name.trim();
    if (!name) return;
    const payload = {
      name,
      color: draft.color,
      icon: draft.icon,
      coins: draft.coins,
      type: toType(draft),
      frequency: toFrequency(draft),
    };
    if (habit) store.updateHabit(habit.id, payload);
    else store.addHabit(payload);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92vh] overflow-y-auto rounded-t-[20px] bg-background"
      >
        <SheetHeader className="flex-row items-center justify-between space-y-0 px-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <SheetTitle className="text-[15px] font-medium">
            {habit ? "编辑习惯" : "新习惯"}
          </SheetTitle>
          <Button
            variant="ghost"
            className="text-primary"
            disabled={!draft.name.trim()}
            onClick={save}
          >
            存储
          </Button>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-8">
          <Input
            autoFocus
            placeholder="习惯名称"
            value={draft.name}
            onChange={(event) =>
              setDraft((d) => ({ ...d, name: event.target.value }))
            }
            className="h-12 rounded-[10px] border-0 bg-card text-[16px]"
          />

          <section>
            <Label className="mb-2 text-muted-foreground">外观</Label>
            <div className="rounded-[10px] bg-card p-3">
              <div className="flex justify-between">
                {HABIT_COLOR_IDS.map((color) => (
                  <ColorDot
                    key={color}
                    color={color}
                    theme={theme}
                    selected={draft.color === color}
                    onClick={() => setDraft((d) => ({ ...d, color }))}
                  />
                ))}
              </div>
              <div className="mt-3 grid grid-cols-6 gap-2">
                {HABIT_ICON_IDS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, icon }))}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-[10px] bg-background",
                      draft.icon === icon ? "ring-1 ring-primary" : ""
                    )}
                    style={{
                      color: habitInk(draft.color, theme, isDark()),
                    }}
                  >
                    <HabitGlyph id={icon} className="size-5" />
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section>
            <Label className="mb-2 text-muted-foreground">完成一次可得</Label>
            <div className="grid grid-cols-4 gap-2">
              {COIN_PRESETS.map((preset) => (
                <button
                  key={preset.coins}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, coins: preset.coins }))}
                  className={cn(
                    "rounded-[10px] bg-card py-3 text-center",
                    draft.coins === preset.coins ? "ring-1 ring-primary" : ""
                  )}
                >
                  <div className="font-display text-[22px] leading-none">
                    {preset.coins}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-muted-foreground">
              奖励币不是钱，只是你和自己的约定。难度越高，换奖励越快。
            </p>
          </section>

          <section>
            <Label className="mb-2 text-muted-foreground">类型</Label>
            <div className="overflow-hidden rounded-[10px] bg-card">
              {(
                [
                  ["binary", "是 / 否"],
                  ["counter", "计数"],
                  ["timer", "计时"],
                  ["negative", "戒掉"],
                  ["task", "一次性任务"],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      typeKind: kind,
                      freqKind: kind === "task" ? "once" : d.freqKind === "once" ? "daily" : d.freqKind,
                    }))
                  }
                  className="flex h-11 w-full items-center justify-between border-b border-border px-3 text-[15px] last:border-0"
                >
                  <span>{label}</span>
                  {draft.typeKind === kind ? (
                    <span className="text-primary">已选</span>
                  ) : null}
                </button>
              ))}
            </div>
            {draft.typeKind === "counter" ? (
              <NumberRow
                label="每天目标"
                value={draft.counterTarget}
                onChange={(counterTarget) =>
                  setDraft((d) => ({ ...d, counterTarget }))
                }
              />
            ) : null}
            {draft.typeKind === "timer" ? (
              <NumberRow
                label="每天分钟"
                value={draft.timerMinutes}
                onChange={(timerMinutes) =>
                  setDraft((d) => ({ ...d, timerMinutes }))
                }
              />
            ) : null}
          </section>

          {draft.typeKind !== "task" ? (
            <section>
              <Label className="mb-2 text-muted-foreground">频率</Label>
              <div className="overflow-hidden rounded-[10px] bg-card">
                {(
                  [
                    ["daily", "每天"],
                    ["daysPerWeek", "每周几天"],
                    ["specificDays", "指定星期"],
                    ["everyNDays", "每 N 天"],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, freqKind: kind }))}
                    className="flex h-11 w-full items-center justify-between border-b border-border px-3 text-[15px] last:border-0"
                  >
                    <span>{label}</span>
                    {draft.freqKind === kind ? (
                      <span className="text-primary">已选</span>
                    ) : null}
                  </button>
                ))}
              </div>
              {draft.freqKind === "daysPerWeek" ? (
                <NumberRow
                  label="每周几天"
                  value={draft.daysPerWeek}
                  min={1}
                  max={6}
                  onChange={(daysPerWeek) =>
                    setDraft((d) => ({ ...d, daysPerWeek }))
                  }
                />
              ) : null}
              {draft.freqKind === "everyNDays" ? (
                <NumberRow
                  label="间隔天数"
                  value={draft.everyN}
                  min={1}
                  max={30}
                  onChange={(everyN) => setDraft((d) => ({ ...d, everyN }))}
                />
              ) : null}
              {draft.freqKind === "specificDays" ? (
                <div className="mt-2 flex gap-1.5">
                  {WEEKDAYS.map((day) => {
                    const on = draft.specificDays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            specificDays: on
                              ? d.specificDays.filter((x) => x !== day.id)
                              : [...d.specificDays, day.id],
                          }))
                        }
                        className={cn(
                          "flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px]",
                          on
                            ? "bg-primary text-primary-foreground"
                            : "bg-card text-foreground"
                        )}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NumberRow({
  label,
  value,
  onChange,
  min = 1,
  max = 999,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="mt-2 flex h-12 items-center justify-between rounded-[10px] bg-card px-3">
      <span className="text-[15px]">{label}</span>
      <div className="flex items-center gap-2">
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </Button>
        <span className="w-8 text-center tabular-nums">{value}</span>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </Button>
      </div>
    </div>
  );
}
