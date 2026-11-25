"use client";

import {
  DisplayTitle,
  GroupedCard,
  Screen,
  SectionLabel,
} from "@/components/kado";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { habitColor, isDark } from "@/lib/theme";
import { HABIT_COLOR_IDS, type HabitThemeId, type Locale } from "@/lib/types";
import { useRef } from "react";

const THEMES: { id: HabitThemeId; name: MessageKey; blurb: MessageKey }[] = [
  { id: "kado", name: "theme.kado", blurb: "theme.kadoBlurb" },
  { id: "classic", name: "theme.classic", blurb: "theme.classicBlurb" },
  { id: "muted", name: "theme.muted", blurb: "theme.mutedBlurb" },
  { id: "vivid", name: "theme.vivid", blurb: "theme.vividBlurb" },
  { id: "autumn", name: "theme.autumn", blurb: "theme.autumnBlurb" },
  { id: "monochromeSage", name: "theme.sage", blurb: "theme.sageBlurb" },
];

export function SettingsView() {
  const store = useStore();
  const { t } = store;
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
      <DisplayTitle className="mb-6 pt-2">{t("settings.title")}</DisplayTitle>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.language")}</SectionLabel>
        <GroupedCard>
          <Row>
            <Choice<Locale>
              value={store.locale}
              onChange={(locale) => store.updateSettings({ locale })}
              options={[
                { value: "zh", label: t("settings.zh") },
                { value: "en", label: t("settings.en") },
              ]}
            />
          </Row>
        </GroupedCard>
      </section>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.appearance")}</SectionLabel>
        <GroupedCard>
          <Row>
            <Choice
              value={store.state.settings.appearance}
              onChange={(appearance) => store.updateSettings({ appearance })}
              options={[
                { value: "system", label: t("settings.system") },
                { value: "light", label: t("settings.light") },
                { value: "dark", label: t("settings.dark") },
              ]}
            />
          </Row>
        </GroupedCard>
        <div className="mt-2 flex flex-col gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => store.updateSettings({ habitTheme: theme.id })}
              className="rounded-[18px] bg-card px-4 py-3 text-left"
              style={
                store.state.settings.habitTheme === theme.id
                  ? { boxShadow: "inset 0 0 0 1px var(--primary)" }
                  : undefined
              }
            >
              <p className="text-[15px] font-medium">{t(theme.name)}</p>
              {t(theme.blurb) ? (
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {t(theme.blurb)}
                </p>
              ) : null}
              <div className="mt-2 flex gap-1.5">
                {HABIT_COLOR_IDS.map((color) => (
                  <span
                    key={color}
                    className="size-3.5 rounded-full"
                    style={{
                      background: habitColor(color, theme.id, dark),
                    }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.dayStart")}</SectionLabel>
        <GroupedCard>
          <Row>
            <select
              className="bg-transparent text-right text-[15px] text-primary outline-none"
              value={store.state.settings.dayStartHour}
              onChange={(event) =>
                store.updateSettings({
                  dayStartHour: Number(event.target.value),
                })
              }
            >
              <option value={0}>{t("settings.midnight")}</option>
              {Array.from({ length: 11 }, (_, i) => i + 1).map((hour) => (
                <option key={hour} value={hour}>
                  {t("settings.hour", { n: hour })}
                </option>
              ))}
            </select>
          </Row>
        </GroupedCard>
      </section>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.week")}</SectionLabel>
        <GroupedCard>
          <Row>
            <Choice
              value={store.state.settings.weekStartsOn}
              onChange={(weekStartsOn) => store.updateSettings({ weekStartsOn })}
              options={[
                { value: 1, label: t("settings.monday") },
                { value: 0, label: t("settings.sunday") },
              ]}
            />
          </Row>
        </GroupedCard>
      </section>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.archived")}</SectionLabel>
        {archived.length === 0 ? (
          t("settings.archivedEmpty") ? (
            <p className="px-1 text-[14px] text-muted-foreground">
              {t("settings.archivedEmpty")}
            </p>
          ) : null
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
                    {t("settings.restore")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => store.deleteHabit(habit.id)}
                  >
                    {t("settings.delete")}
                  </Button>
                </div>
              </div>
            ))}
          </GroupedCard>
        )}
      </section>

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("settings.data")}</SectionLabel>
        <GroupedCard>
          <button
            type="button"
            onClick={exportFile}
            className="flex h-12 w-full items-center px-3 text-left text-[15px]"
          >
            {t("settings.export")}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-12 w-full items-center px-3 text-left text-[15px]"
          >
            {t("settings.import")}
          </button>
          <button
            type="button"
            onClick={store.clearAll}
            className="flex h-12 w-full items-center px-3 text-left text-[15px] text-destructive"
          >
            {t("settings.clear")}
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
      </section>
    </Screen>
  );
}

function Row({
  label,
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
      {label ? <span className="shrink-0 text-[15px]">{label}</span> : null}
      <div className="min-w-0 flex-1">{children}</div>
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
    <div className="flex flex-wrap justify-start gap-1">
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
