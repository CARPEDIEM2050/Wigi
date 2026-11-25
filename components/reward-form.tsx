"use client";

import { FormScreen } from "@/components/form-screen";
import { ColorDot } from "@/components/habit-mark";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HabitGlyph } from "@/lib/icons";
import { useStore } from "@/lib/store";
import { habitInk, isDark } from "@/lib/theme";
import {
  HABIT_COLOR_IDS,
  type HabitColor,
  type HabitIconId,
  type Reward,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useState } from "react";

const REWARD_ICONS: HabitIconId[] = [
  "coffee",
  "clapperboard",
  "ticket",
  "bath",
  "book",
  "gift",
  "shoe",
  "heart",
  "sparkles",
  "star",
  "sun",
  "leaf",
];

export function RewardFormSheet({
  open,
  onOpenChange,
  reward,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reward?: Reward;
}) {
  const store = useStore();
  const { t } = store;
  const theme = store.state.settings.habitTheme;
  const [name, setName] = useState(reward?.name ?? "");
  const [price, setPrice] = useState(reward?.price ?? 10);
  const [color, setColor] = useState<HabitColor>(reward?.color ?? "orange");
  const [icon, setIcon] = useState<HabitIconId>(reward?.icon ?? "gift");
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const openKey = open ? (reward?.id ?? "new") : null;
  if (open && openedFor !== openKey) {
    setOpenedFor(openKey);
    setName(reward?.name ?? "");
    setPrice(reward?.price ?? 10);
    setColor(reward?.color ?? "orange");
    setIcon(reward?.icon ?? "gift");
  }

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed || price < 1) return;
    if (reward) {
      store.updateReward(reward.id, { name: trimmed, price, color, icon });
    } else {
      store.addReward({ name: trimmed, price, color, icon });
    }
    onOpenChange(false);
  };

  return (
    <FormScreen
      open={open}
      title={reward ? t("rewards.formEdit") : t("rewards.formNew")}
      cancelLabel={t("habit.cancel")}
      saveLabel={t("habit.save")}
      saveDisabled={!name.trim() || price < 1}
      onCancel={() => onOpenChange(false)}
      onSave={save}
    >
      <div className="flex flex-col gap-5">
        <Input
          autoFocus
          placeholder={t("rewards.placeholder")}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-12 rounded-[18px] border-0 bg-card text-[16px]"
        />
        <section>
          <Label className="mb-2 text-muted-foreground">
            {t("habit.appearance")}
          </Label>
          <div className="rounded-[18px] bg-card p-3">
            <div className="flex justify-between">
              {HABIT_COLOR_IDS.map((id) => (
                <ColorDot
                  key={id}
                  color={id}
                  theme={theme}
                  selected={color === id}
                  onClick={() => setColor(id)}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-6 gap-2">
              {REWARD_ICONS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setIcon(id)}
                  className={cn(
                    "flex size-11 items-center justify-center rounded-[10px] bg-background",
                    icon === id ? "ring-1 ring-primary" : ""
                  )}
                  style={{
                    color: habitInk(color, theme, isDark()),
                  }}
                >
                  <HabitGlyph id={id} className="size-5" />
                </button>
              ))}
            </div>
          </div>
        </section>
        <section>
          <Label className="mb-2 text-muted-foreground">
            {t("rewards.priceLabel")}
          </Label>
          <div className="flex h-12 items-center justify-between rounded-[18px] bg-card px-3">
            <span className="text-[15px]">{t("rewards.priceLabel")}</span>
            <Input
              type="number"
              min={1}
              inputMode="numeric"
              value={price}
              onChange={(event) =>
                setPrice(Math.max(1, Number(event.target.value) || 1))
              }
              className="h-9 w-24 border-0 bg-transparent text-right tabular-nums"
            />
          </div>
        </section>
      </div>
    </FormScreen>
  );
}
