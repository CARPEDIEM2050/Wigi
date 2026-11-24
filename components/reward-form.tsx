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

const PRICE_PRESETS = [
  { price: 8, label: "小" },
  { price: 12, label: "小+" },
  { price: 25, label: "中" },
  { price: 80, label: "大" },
  { price: 160, label: "目标" },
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
            {reward ? "编辑奖励" : "新奖励"}
          </SheetTitle>
          <Button
            variant="ghost"
            className="text-primary"
            disabled={!name.trim() || price < 1}
            onClick={save}
          >
            存储
          </Button>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4 pb-8">
          <Input
            autoFocus
            placeholder="比如：一杯好咖啡"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-12 rounded-[10px] border-0 bg-card text-[16px]"
          />
          <section>
            <Label className="mb-2 text-muted-foreground">外观</Label>
            <div className="rounded-[10px] bg-card p-3">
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
            <Label className="mb-2 text-muted-foreground">价格 · 奖励币</Label>
            <div className="grid grid-cols-5 gap-2">
              {PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.price}
                  type="button"
                  onClick={() => setPrice(preset.price)}
                  className={cn(
                    "rounded-[10px] bg-card py-3 text-center",
                    price === preset.price ? "ring-1 ring-primary" : ""
                  )}
                >
                  <div className="font-display text-[20px] leading-none">
                    {preset.price}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-2 flex h-12 items-center justify-between rounded-[10px] bg-card px-3">
              <span className="text-[15px]">自定义</span>
              <Input
                type="number"
                min={1}
                value={price}
                onChange={(event) =>
                  setPrice(Math.max(1, Number(event.target.value) || 1))
                }
                className="h-9 w-24 border-0 bg-transparent text-right tabular-nums"
              />
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              用「几天的努力」来定价，而不是用钱。小奖励大约一天，中等大约半周，大奖励两到四周。
            </p>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
