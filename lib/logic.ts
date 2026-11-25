import { addDays, daysBetween, eachDay, weekday } from "./dates";
import { translate, WEEKDAY_SHORT } from "./i18n";
import { SCORE_ALPHA } from "./types";
import type {
  AppState,
  Completion,
  Frequency,
  Habit,
  LedgerEntry,
  Locale,
} from "./types";

export function nid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function activeHabits(state: AppState): Habit[] {
  return state.habits
    .filter((habit) => !habit.archivedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function completionsFor(
  state: AppState,
  habitId: string
): Completion[] {
  return state.completions.filter((item) => item.habitId === habitId);
}

export function completionOn(
  state: AppState,
  habitId: string,
  day: string
): Completion | undefined {
  return state.completions.find(
    (item) => item.habitId === habitId && item.day === day
  );
}

export function balance(state: AppState): number {
  return state.ledger.reduce((sum, entry) => sum + entry.amount, 0);
}

export function weekEarned(state: AppState, today: string): number {
  const from = addDays(today, -6);
  return state.ledger
    .filter((entry) => entry.amount > 0 && entry.day && entry.day >= from)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function ledgerForDay(
  state: AppState,
  habitId: string,
  day: string
): number {
  return state.ledger
    .filter((entry) => entry.habitId === habitId && entry.day === day)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

function createdDay(habit: Habit): string {
  return habit.createdAt.slice(0, 10);
}

function lastDoneBefore(
  habit: Habit,
  completions: Completion[],
  day: string
): string | null {
  let latest: string | null = null;
  for (const item of completions) {
    if (item.habitId !== habit.id) continue;
    if (item.day >= day) continue;
    if (item.status === "fail") continue;
    if (item.status !== "skip" && item.value <= 0) continue;
    if (!latest || item.day > latest) latest = item.day;
  }
  return latest;
}

export function isDue(
  habit: Habit,
  day: string,
  completions: Completion[]
): boolean {
  if (habit.archivedAt && habit.archivedAt.slice(0, 10) < day) return false;
  if (habit.completedAt) return false;
  const start = createdDay(habit);
  if (day < start) return false;

  switch (habit.frequency.kind) {
    case "daily":
      return true;
    case "once":
      return !habit.completedAt;
    case "specificDays":
      return habit.frequency.days.includes(weekday(day));
    case "everyNDays": {
      const interval = Math.max(1, habit.frequency.interval);
      const anchor = lastDoneBefore(habit, completions, day) ?? start;
      const gap = daysBetween(anchor, day);
      return gap >= 0 && gap % interval === 0;
    }
    case "daysPerWeek": {
      const target = habit.frequency.count;
      if (target <= 0) return false;
      const windowStart = addDays(day, -6);
      const windowEnd = addDays(day, -1);
      let count = 0;
      for (const item of completions) {
        if (item.habitId !== habit.id) continue;
        if (item.day < windowStart || item.day > windowEnd) continue;
        if (item.status === "fail") continue;
        if (item.status === "skip" || item.value > 0) count += 1;
      }
      return count < target;
    }
  }
}

export function hasProgress(
  habit: Habit,
  day: string,
  completions: Completion[]
): boolean {
  const item = completions.find((c) => c.habitId === habit.id && c.day === day);
  if (!item) return false;
  if (item.status === "skip") return true;
  if (habit.type.kind === "negative") return item.status === "fail";
  return item.value > 0;
}

export function isDueOrLogged(
  habit: Habit,
  day: string,
  completions: Completion[]
): boolean {
  return isDue(habit, day, completions) || hasProgress(habit, day, completions);
}

export type RowStatus = "none" | "partial" | "complete" | "skip" | "fail";

export type RowState = {
  status: RowStatus;
  progress: number;
  valueToday: number;
};

export function rowState(
  habit: Habit,
  completions: Completion[],
  day: string
): RowState {
  const item = completions.find((c) => c.habitId === habit.id && c.day === day);
  if (!item) {
    return { status: "none", progress: 0, valueToday: 0 };
  }
  if (item.status === "skip") {
    return { status: "skip", progress: 1, valueToday: 0 };
  }
  if (habit.type.kind === "negative" || item.status === "fail") {
    return item.status === "fail" || item.value > 0
      ? { status: "fail", progress: 1, valueToday: item.value }
      : { status: "none", progress: 0, valueToday: 0 };
  }
  switch (habit.type.kind) {
    case "binary":
    case "task":
      return item.value > 0
        ? { status: "complete", progress: 1, valueToday: item.value }
        : { status: "none", progress: 0, valueToday: 0 };
    case "counter": {
      const target = habit.type.target || 1;
      const progress = Math.min(1, item.value / target);
      const status: RowStatus =
        item.value >= target ? "complete" : item.value > 0 ? "partial" : "none";
      return { status, progress, valueToday: item.value };
    }
    case "timer": {
      const target = habit.type.targetSeconds || 1;
      const progress = Math.min(1, item.value / target);
      const status: RowStatus =
        item.value >= target ? "complete" : item.value > 0 ? "partial" : "none";
      return { status, progress, valueToday: item.value };
    }
  }
}

export function isDone(habit: Habit, state: RowState): boolean {
  if (habit.type.kind === "negative") return state.status !== "fail";
  return state.status === "complete" || state.status === "skip";
}

function dailyValue(habit: Habit, item: Completion | undefined): number {
  if (habit.type.kind === "negative") {
    return item && item.status === "fail" ? 0 : 1;
  }
  if (!item || item.status === "skip") return 0;
  if (item.value <= 0) return 0;
  switch (habit.type.kind) {
    case "binary":
    case "task":
      return 1;
    case "counter":
      return Math.min(1, item.value / (habit.type.target || 1));
    case "timer":
      return Math.min(1, item.value / (habit.type.targetSeconds || 1));
  }
}

function isCountedDay(
  habit: Habit,
  day: string,
  completions: Completion[]
): boolean {
  if (isDue(habit, day, completions)) return true;
  const item = completions.find((c) => c.habitId === habit.id && c.day === day);
  if (!item) return false;
  if (item.status === "skip") return false;
  return item.value > 0 || item.status === "fail";
}

export function habitScore(
  habit: Habit,
  completions: Completion[],
  asOf: string
): number {
  const start = createdDay(habit);
  if (asOf < start) return 0;
  let score = 0;
  for (const day of eachDay(start, asOf)) {
    if (!isCountedDay(habit, day, completions)) continue;
    const item = completions.find(
      (c) => c.habitId === habit.id && c.day === day
    );
    if (item?.status === "skip") continue;
    const value = dailyValue(habit, item);
    score = (1 - SCORE_ALPHA) * score + SCORE_ALPHA * value;
  }
  return score;
}

function dayHelpsStreak(
  habit: Habit,
  day: string,
  completions: Completion[]
): boolean {
  const item = completions.find((c) => c.habitId === habit.id && c.day === day);
  if (item?.status === "skip") return true;
  if (habit.type.kind === "negative") {
    return !(item && item.status === "fail");
  }
  const state = rowState(habit, completions, day);
  if (habit.type.kind === "counter" || habit.type.kind === "timer") {
    return state.status === "complete";
  }
  return state.status === "complete";
}

export function currentStreak(
  habit: Habit,
  completions: Completion[],
  asOf: string
): number {
  const start = createdDay(habit);
  if (asOf < start) return 0;
  let streak = 0;
  let day = asOf;
  let isEnd = true;
  while (day >= start) {
    const due = isDue(habit, day, completions);
    const logged = hasProgress(habit, day, completions);
    if (!due && !logged) {
      day = addDays(day, -1);
      isEnd = false;
      continue;
    }
    if (dayHelpsStreak(habit, day, completions)) {
      streak += 1;
    } else if (isEnd) {
      // Grace for today.
    } else {
      break;
    }
    day = addDays(day, -1);
    isEnd = false;
  }
  return streak;
}

export function bestStreak(
  habit: Habit,
  completions: Completion[],
  asOf: string
): number {
  const start = createdDay(habit);
  if (asOf < start) return 0;
  let best = 0;
  let run = 0;
  for (const day of eachDay(start, asOf)) {
    const due = isDue(habit, day, completions);
    const logged = hasProgress(habit, day, completions);
    if (!due && !logged) continue;
    if (dayHelpsStreak(habit, day, completions)) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return Math.max(best, currentStreak(habit, completions, asOf));
}

export function frequencyLabel(
  frequency: Frequency,
  locale: Locale = "zh"
): string {
  switch (frequency.kind) {
    case "daily":
      return translate(locale, "habit.daily");
    case "once":
      return translate(locale, "habit.once");
    case "daysPerWeek":
      return translate(locale, "freq.weekly", { n: frequency.count });
    case "specificDays": {
      const names = WEEKDAY_SHORT[locale];
      const ordered = [...frequency.days].sort((a, b) => a - b);
      const sep = locale === "en" ? " " : "、";
      return ordered.map((d) => names[d]).join(sep);
    }
    case "everyNDays":
      return frequency.interval === 1
        ? translate(locale, "habit.daily")
        : translate(locale, "freq.everyN", { n: frequency.interval });
  }
}

export function typeLabel(habit: Habit, locale: Locale = "zh"): string {
  switch (habit.type.kind) {
    case "binary":
      return translate(locale, "habit.binary");
    case "negative":
      return translate(locale, "habit.negative");
    case "task":
      return translate(locale, "habit.task");
    case "counter":
      return translate(locale, "type.counter", { n: habit.type.target });
    case "timer":
      return translate(locale, "type.timer", {
        n: Math.round(habit.type.targetSeconds / 60),
      });
  }
}

export function formatTimer(seconds: number): string {
  const m = Math.round(seconds / 60);
  return `${m}m`;
}

export function targetMet(habit: Habit, value: number): boolean {
  switch (habit.type.kind) {
    case "binary":
    case "task":
      return value > 0;
    case "negative":
      return false;
    case "counter":
      return value >= habit.type.target;
    case "timer":
      return value >= habit.type.targetSeconds;
  }
}

export function shouldAwardCoins(habit: Habit, value: number, status: Completion["status"]): boolean {
  if (status === "skip" || status === "fail") return false;
  return targetMet(habit, value);
}

export function pushLedger(
  state: AppState,
  entry: Omit<LedgerEntry, "id" | "at"> & { at?: string; id?: string }
): AppState {
  const next: LedgerEntry = {
    id: entry.id ?? nid(),
    at: entry.at ?? new Date().toISOString(),
    amount: entry.amount,
    kind: entry.kind,
    label: entry.label,
    habitId: entry.habitId,
    rewardId: entry.rewardId,
    day: entry.day,
  };
  return { ...state, ledger: [next, ...state.ledger] };
}

export function syncCoinsForDay(
  state: AppState,
  habit: Habit,
  day: string
): AppState {
  const item = completionOn(state, habit.id, day);
  const awarded = ledgerForDay(state, habit.id, day);
  let desired = 0;
  if (item?.status === "fail") desired = -habit.coins;
  else if (item && shouldAwardCoins(habit, item.value, item.status)) {
    desired = habit.coins;
  }
  const delta = desired - awarded;
  if (delta === 0) return state;
  const kind: LedgerEntry["kind"] =
    item?.status === "fail"
      ? "fail"
      : delta > 0
        ? "earn"
        : "undo";
  const locale = state.settings.locale ?? "zh";
  const label =
    kind === "fail"
      ? translate(locale, "ledger.fail", { name: habit.name })
      : kind === "earn"
        ? translate(locale, "ledger.check", { name: habit.name })
        : translate(locale, "ledger.undo", { name: habit.name });
  return pushLedger(state, {
    amount: delta,
    kind,
    label,
    habitId: habit.id,
    day,
  });
}
