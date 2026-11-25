"use client";

import { FormScreen } from "@/components/form-screen";
import { ColorDot } from "@/components/habit-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HabitGlyph } from "@/lib/icons";
import { WEEKDAY_SHORT } from "@/lib/i18n";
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

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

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
  const { t, locale } = store;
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
      coins: Math.max(1, Math.round(draft.coins) || 1),
      type: toType(draft),
      frequency: toFrequency(draft),
    };
    if (habit) store.updateHabit(habit.id, payload);
    else store.addHabit(payload);
    onOpenChange(false);
  };

  const typeOptions = [
    ["binary", "habit.binary"],
    ["counter", "habit.counter"],
    ["timer", "habit.timer"],
    ["negative", "habit.negative"],
    ["task", "habit.task"],
  ] as const;

  const freqOptions = [
    ["daily", "habit.daily"],
    ["daysPerWeek", "habit.daysPerWeek"],
    ["specificDays", "habit.specificDays"],
    ["everyNDays", "habit.everyNDays"],
  ] as const;

  return (
    <FormScreen
      open={open}
      title={habit ? t("habit.edit") : t("habit.new")}
      cancelLabel={t("habit.cancel")}
      saveLabel={t("habit.save")}
      saveDisabled={!draft.name.trim()}
      onCancel={() => onOpenChange(false)}
      onSave={save}
    >
      <div className="flex flex-col gap-5">
        <Input
          autoFocus
          placeholder={t("habit.name")}
          value={draft.name}
          onChange={(event) =>
            setDraft((d) => ({ ...d, name: event.target.value }))
          }
          className="h-12 rounded-[18px] border-0 bg-card text-[16px]"
        />

        <section>
          <Label className="mb-2 text-muted-foreground">
            {t("habit.appearance")}
          </Label>
          <div className="rounded-[18px] bg-card p-3">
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
          <Label className="mb-2 text-muted-foreground">{t("habit.coins")}</Label>
          <div className="flex h-12 items-center justify-between rounded-[18px] bg-card px-3">
            <span className="text-[15px]">{t("habit.coins")}</span>
            <Input
              type="number"
              min={1}
              inputMode="numeric"
              value={draft.coins}
              onChange={(event) =>
                setDraft((d) => ({
                  ...d,
                  coins: Math.max(1, Number(event.target.value) || 1),
                }))
              }
              className="h-9 w-24 border-0 bg-transparent text-right tabular-nums"
            />
          </div>
          <div className="mt-2 flex gap-2">
            {COIN_PRESETS.map((preset) => (
              <button
                key={preset.coins}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, coins: preset.coins }))}
                className={cn(
                  "h-8 flex-1 rounded-full text-[13px]",
                  draft.coins === preset.coins
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground"
                )}
              >
                {preset.coins}
              </button>
            ))}
          </div>
          {t("habit.coinsHint") ? (
            <p className="mt-2 text-[12px] text-muted-foreground">
              {t("habit.coinsHint")}
            </p>
          ) : null}
        </section>

        <section>
          <Label className="mb-2 text-muted-foreground">{t("habit.type")}</Label>
          <div className="overflow-hidden rounded-[18px] bg-card">
            {typeOptions.map(([kind, key]) => (
              <button
                key={kind}
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    typeKind: kind,
                    freqKind:
                      kind === "task"
                        ? "once"
                        : d.freqKind === "once"
                          ? "daily"
                          : d.freqKind,
                  }))
                }
                className="flex h-11 w-full items-center justify-between border-b border-border px-3 text-[15px] last:border-0"
              >
                <span>{t(key)}</span>
                {draft.typeKind === kind && t("habit.selected") ? (
                  <span className="text-primary">{t("habit.selected")}</span>
                ) : null}
              </button>
            ))}
          </div>
          {draft.typeKind === "counter" ? (
            <NumberRow
              label={t("habit.counterTarget")}
              value={draft.counterTarget}
              onChange={(counterTarget) =>
                setDraft((d) => ({ ...d, counterTarget }))
              }
            />
          ) : null}
          {draft.typeKind === "timer" ? (
            <NumberRow
              label={t("habit.timerMinutes")}
              value={draft.timerMinutes}
              onChange={(timerMinutes) =>
                setDraft((d) => ({ ...d, timerMinutes }))
              }
            />
          ) : null}
        </section>

        {draft.typeKind !== "task" ? (
          <section>
            <Label className="mb-2 text-muted-foreground">
              {t("habit.frequency")}
            </Label>
            <div className="overflow-hidden rounded-[18px] bg-card">
              {freqOptions.map(([kind, key]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, freqKind: kind }))}
                  className="flex h-11 w-full items-center justify-between border-b border-border px-3 text-[15px] last:border-0"
                >
                  <span>{t(key)}</span>
                  {draft.freqKind === kind && t("habit.selected") ? (
                    <span className="text-primary">{t("habit.selected")}</span>
                  ) : null}
                </button>
              ))}
            </div>
            {draft.freqKind === "daysPerWeek" ? (
              <NumberRow
                label={t("habit.daysCount")}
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
                label={t("habit.interval")}
                value={draft.everyN}
                min={1}
                max={30}
                onChange={(everyN) => setDraft((d) => ({ ...d, everyN }))}
              />
            ) : null}
            {draft.freqKind === "specificDays" ? (
              <div className="mt-2 flex gap-1.5">
                {WEEKDAY_ORDER.map((id) => {
                  const on = draft.specificDays.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          specificDays: on
                            ? d.specificDays.filter((x) => x !== id)
                            : [...d.specificDays, id],
                        }))
                      }
                      className={cn(
                        "flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px]",
                        on
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-foreground"
                      )}
                    >
                      {WEEKDAY_SHORT[locale][id]}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </FormScreen>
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
    <div className="mt-2 flex h-12 items-center justify-between rounded-[18px] bg-card px-3">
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
