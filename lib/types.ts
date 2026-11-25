export const HABIT_COLOR_IDS = [
  "red",
  "orange",
  "yellow",
  "green",
  "mint",
  "teal",
  "blue",
  "purple",
] as const;

export type HabitColor = (typeof HABIT_COLOR_IDS)[number];

export const HABIT_ICON_IDS = [
  "walk",
  "run",
  "dumbbell",
  "yoga",
  "bike",
  "swim",
  "lotus",
  "leaf",
  "moon",
  "bed",
  "droplet",
  "coffee",
  "utensils",
  "carrot",
  "book",
  "pencil",
  "music",
  "paintbrush",
  "camera",
  "heart",
  "pill",
  "sun",
  "flame",
  "sparkles",
  "star",
  "check",
  "target",
  "laptop",
  "phone",
  "house",
  "gift",
  "clapperboard",
  "bath",
  "ticket",
  "shoe",
] as const;

export type HabitIconId = (typeof HABIT_ICON_IDS)[number];

export type HabitType =
  | { kind: "binary" }
  | { kind: "counter"; target: number }
  | { kind: "timer"; targetSeconds: number }
  | { kind: "negative" }
  | { kind: "task" };

export type Frequency =
  | { kind: "daily" }
  | { kind: "daysPerWeek"; count: number }
  | { kind: "specificDays"; days: number[] }
  | { kind: "everyNDays"; interval: number }
  | { kind: "once" };

export type CompletionStatus = "done" | "skip" | "fail";

export type Habit = {
  id: string;
  name: string;
  color: HabitColor;
  icon: HabitIconId;
  type: HabitType;
  frequency: Frequency;
  coins: number;
  createdAt: string;
  archivedAt?: string;
  completedAt?: string;
  sortOrder: number;
};

export type Completion = {
  id: string;
  habitId: string;
  day: string;
  value: number;
  status: CompletionStatus;
  note?: string;
};

export type Reward = {
  id: string;
  name: string;
  icon: HabitIconId;
  color: HabitColor;
  price: number;
  sortOrder: number;
  archived?: boolean;
};

export type LedgerKind =
  | "earn"
  | "undo"
  | "fail"
  | "redeem"
  | "skip-card"
  | "adjust";

export type LedgerEntry = {
  id: string;
  at: string;
  amount: number;
  kind: LedgerKind;
  label: string;
  habitId?: string;
  rewardId?: string;
  day?: string;
};

export type Locale = "zh" | "en";

export type Redemption = {
  id: string;
  rewardId: string;
  name: string;
  icon: HabitIconId;
  color: HabitColor;
  price: number;
  at: string;
};

export type Appearance = "system" | "light" | "dark";

export type HabitThemeId =
  | "kado"
  | "classic"
  | "muted"
  | "vivid"
  | "autumn"
  | "monochromeSage";

export type Settings = {
  appearance: Appearance;
  habitTheme: HabitThemeId;
  dayStartHour: number;
  weekStartsOn: 0 | 1;
  locale: Locale;
  lastCelebratedDay?: string;
  seeded?: boolean;
};

export type AppState = {
  version: 1;
  habits: Habit[];
  completions: Completion[];
  rewards: Reward[];
  ledger: LedgerEntry[];
  redemptions: Redemption[];
  skipCards: number;
  settings: Settings;
};

export const COIN_PRESETS = [
  { coins: 1, label: "简单", hint: "每天都能轻松做到" },
  { coins: 4, label: "普通", hint: "需要一点认真" },
  { coins: 8, label: "困难", hint: "会占用时间和力气" },
  { coins: 16, label: "超难", hint: "真正花力气的那件" },
] as const;

export const SKIP_CARD_PRICE = 10;
export const STARTING_SKIP_CARDS = 1;
export const SCORE_ALPHA = 0.05;
