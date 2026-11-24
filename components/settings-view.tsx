"use client";

import { DisplayTitle, Eyebrow, GroupedCard, Screen } from "@/components/kado";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { habitColor, isDark, THEME_LABELS } from "@/lib/theme";
import { HABIT_COLOR_IDS, type HabitThemeId } from "@/lib/types";
import { useRef } from "react";

const THEMES: HabitThemeId[] = [
  "kado",
  "classic",
  "muted",
  "vivid",
  "autumn",
  "monochromeSage",
];

export function SettingsView() {
  const store = useStore();
  const archived = store.state.habits.filter((habit) => habit.archivedAt);
  const fileRef = useRef<HTMLInputElement>(null);
  const dark = isDark();

  const exportFile = () => {
    const blob = new Blob([store.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kado-rewards.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Screen>
      <DisplayTitle className="mb-6 pt-2">设置</DisplayTitle>

      <section className="mb-6">
        <Eyebrow className="mb-2 px-1">外观</Eyebrow>
        <GroupedCard>
          <Row label="颜色模式">
            <Choice
              value={store.state.settings.appearance}
              onChange={(appearance) => store.updateSettings({ appearance })}
              options={[
                { value: "system", label: "跟随系统" },
                { value: "light", label: "浅色" },
                { value: "dark", label: "深色" },
              ]}
            />
          </Row>
        </GroupedCard>
        <div className="mt-2 flex flex-col gap-2">
          {THEMES.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => store.updateSettings({ habitTheme: id })}
              className="rounded-[10px] bg-card px-4 py-3 text-left"
              style={
                store.state.settings.habitTheme === id
                  ? { boxShadow: "inset 0 0 0 1px var(--primary)" }
                  : undefined
              }
            >
              <p className="text-[15px] font-medium">{THEME_LABELS[id].name}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {THEME_LABELS[id].blurb}
              </p>
              <div className="mt-2 flex gap-1.5">
                {HABIT_COLOR_IDS.map((color) => (
                  <span
                    key={color}
                    className="size-3.5 rounded-full"
                    style={{ background: habitColor(color, id, dark) }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <Eyebrow className="mb-2 px-1">一天从几点算起</Eyebrow>
        <GroupedCard>
          <Row label="日界线">
            <select
              className="bg-transparent text-right text-[15px] text-primary outline-none"
              value={store.state.settings.dayStartHour}
              onChange={(event) =>
                store.updateSettings({
                  dayStartHour: Number(event.target.value),
                })
              }
            >
              <option value={0}>午夜</option>
              {Array.from({ length: 11 }, (_, i) => i + 1).map((hour) => (
                <option key={hour} value={hour}>
                  凌晨 {hour} 点
                </option>
              ))}
            </select>
          </Row>
        </GroupedCard>
        <p className="mt-2 px-1 text-[12px] leading-relaxed text-muted-foreground">
          过了午夜还在做事，可以把日界线往后推。改这个不会重算已经记下的日子。
        </p>
      </section>

      <section className="mb-6">
        <Eyebrow className="mb-2 px-1">一周从哪天开始</Eyebrow>
        <GroupedCard>
          <Row label="周起始">
            <Choice
              value={store.state.settings.weekStartsOn}
              onChange={(weekStartsOn) => store.updateSettings({ weekStartsOn })}
              options={[
                { value: 1, label: "星期一" },
                { value: 0, label: "星期日" },
              ]}
            />
          </Row>
        </GroupedCard>
      </section>

      <section className="mb-6">
        <Eyebrow className="mb-2 px-1">归档的习惯</Eyebrow>
        {archived.length === 0 ? (
          <p className="px-1 text-[14px] text-muted-foreground">
            归档的习惯会离开今天，历史还在。
          </p>
        ) : (
          <GroupedCard>
            {archived.map((habit) => (
              <div
                key={habit.id}
                className="flex items-center justify-between px-3 py-2.5"
              >
                <span className="text-[15px]">{habit.name}</span>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => store.unarchiveHabit(habit.id)}
                  >
                    恢复
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => store.deleteHabit(habit.id)}
                  >
                    删除
                  </Button>
                </div>
              </div>
            ))}
          </GroupedCard>
        )}
      </section>

      <section className="mb-6">
        <Eyebrow className="mb-2 px-1">数据</Eyebrow>
        <GroupedCard>
          <button
            type="button"
            onClick={exportFile}
            className="flex h-12 w-full items-center px-3 text-left text-[15px]"
          >
            导出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-12 w-full items-center px-3 text-left text-[15px]"
          >
            导入 JSON
          </button>
          <button
            type="button"
            onClick={store.resetSample}
            className="flex h-12 w-full items-center px-3 text-left text-[15px]"
          >
            恢复示例数据
          </button>
          <button
            type="button"
            onClick={store.clearAll}
            className="flex h-12 w-full items-center px-3 text-left text-[15px] text-destructive"
          >
            清空本地数据
          </button>
        </GroupedCard>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const text = await file.text();
            store.importJson(text);
            event.target.value = "";
          }}
        />
        <p className="mt-2 px-1 text-[12px] leading-relaxed text-muted-foreground">
          数据只存在这台设备的浏览器里，没有账号，也不会上传。奖励币不是钱，不能买，也不能兑成现金。
        </p>
      </section>
    </Screen>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
      <span className="shrink-0 text-[15px]">{label}</span>
      {children}
    </div>
  );
}

function Choice<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-1">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          onClick={() => onChange(option.value)}
          className={
            value === option.value
              ? "rounded-full bg-accent px-2.5 py-1 text-[13px] font-medium text-primary"
              : "rounded-full px-2.5 py-1 text-[13px] text-muted-foreground"
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
