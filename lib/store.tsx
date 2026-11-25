"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { currentDayKey } from "./dates";
import { translate, type MessageKey } from "./i18n";
import {
  activeHabits,
  balance,
  completionOn,
  isDue,
  nid,
  pushLedger,
  rowState,
  syncCoinsForDay,
  targetMet,
  weekEarned,
} from "./logic";
import { emptyState } from "./seed";
import { applyAppearance } from "./theme";
import { SKIP_CARD_PRICE, STARTING_SKIP_CARDS } from "./types";
import type {
  AppState,
  Completion,
  Habit,
  Locale,
  Reward,
  Settings,
} from "./types";

const STORAGE_KEY = "kado-wigi-v2";

export type Toast = { id: string; text: string; tone?: "earn" | "spend" | "warn" };

export type Celebration = {
  title: string;
  caption: string;
};

type StoreValue = {
  ready: boolean;
  state: AppState;
  today: string;
  balance: number;
  weekEarned: number;
  toast: Toast | null;
  celebration: Celebration | null;
  dayComplete: boolean;
  setTodayOverride: (day: string | null) => void;
  toggleBinary: (habitId: string, day?: string) => void;
  skipHabit: (habitId: string, day?: string) => { ok: boolean; reason?: string };
  markFail: (habitId: string, day?: string) => void;
  bumpCounter: (habitId: string, delta: number, day?: string) => void;
  addTimerMinutes: (habitId: string, minutes: number, day?: string) => void;
  setDayNote: (habitId: string, day: string, note: string) => void;
  addHabit: (habit: Omit<Habit, "id" | "sortOrder" | "createdAt"> & { createdAt?: string }) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  archiveHabit: (id: string) => void;
  unarchiveHabit: (id: string) => void;
  deleteHabit: (id: string) => void;
  addReward: (reward: Omit<Reward, "id" | "sortOrder">) => void;
  updateReward: (id: string, patch: Partial<Reward>) => void;
  deleteReward: (id: string) => void;
  redeem: (rewardId: string) => { ok: boolean; reason?: string };
  buySkipCard: () => { ok: boolean; reason?: string };
  logDay: (habitId: string, day?: string) => void;
  locale: Locale;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  updateSettings: (patch: Partial<Settings>) => void;
  dismissCelebration: () => void;
  dismissToast: () => void;
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; reason?: string };
  resetSample: () => void;
  clearAll: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function normalizeState(parsed: Partial<AppState> | null | undefined): AppState {
  const blank = emptyState();
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.habits)) {
    return blank;
  }
  return {
    ...blank,
    ...parsed,
    version: 1,
    habits: parsed.habits ?? [],
    completions: parsed.completions ?? [],
    rewards: parsed.rewards ?? [],
    ledger: parsed.ledger ?? [],
    redemptions: parsed.redemptions ?? [],
    skipCards: parsed.skipCards ?? STARTING_SKIP_CARDS,
    settings: { ...blank.settings, ...parsed.settings },
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw) as AppState);
  } catch {
    return emptyState();
  }
}

function persist(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function upsertCompletion(
  state: AppState,
  habitId: string,
  day: string,
  patch: Partial<Completion>
): AppState {
  const existing = completionOn(state, habitId, day);
  if (!existing) {
    const next: Completion = {
      id: nid(),
      habitId,
      day,
      value: 0,
      status: "done",
      ...patch,
    };
    return { ...state, completions: [...state.completions, next] };
  }
  return {
    ...state,
    completions: state.completions.map((item) =>
      item.id === existing.id ? { ...item, ...patch } : item
    ),
  };
}

function removeCompletion(state: AppState, habitId: string, day: string): AppState {
  return {
    ...state,
    completions: state.completions.filter(
      (item) => !(item.habitId === habitId && item.day === day)
    ),
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<AppState>(emptyState);
  const [todayOverride, setTodayOverride] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  const today =
    todayOverride ??
    currentDayKey(now ?? new Date(0), state.settings.dayStartHour);

  useEffect(() => {
    const current = new Date();
    const loaded = loadState();
    applyAppearance(loaded.settings.appearance);
    // Hydrate from localStorage — an external store, not derived UI state.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage bootstrap
    setNow(current);
    setState(loaded);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    persist(state);
  }, [ready, state]);

  useEffect(() => {
    if (!ready) return;
    applyAppearance(state.settings.appearance);
  }, [ready, state.settings.appearance]);

  useEffect(() => {
    if (!ready || typeof document === "undefined") return;
    document.documentElement.lang =
      state.settings.locale === "en" ? "en" : "zh-CN";
  }, [ready, state.settings.locale]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((text: string, tone?: Toast["tone"]) => {
    setToast({ id: nid(), text, tone });
  }, []);

  const maybeCelebrateDay = useCallback(
    (next: AppState, day: string) => {
      const due = activeHabits(next).filter(
        (habit) =>
          habit.type.kind !== "task" &&
          isDue(habit, day, next.completions)
      );
      if (due.length === 0) return next;
      const allDone = due.every((habit) => {
        const row = rowState(habit, next.completions, day);
        if (habit.type.kind === "negative") return row.status !== "fail";
        return row.status === "complete" || row.status === "skip";
      });
      if (!allDone) return next;
      if (next.settings.lastCelebratedDay === day) return next;
      const locale = next.settings.locale ?? "zh";
      setCelebration({
        title: translate(locale, "dayDone.title"),
        caption: translate(locale, "dayDone.caption"),
      });
      return {
        ...next,
        settings: { ...next.settings, lastCelebratedDay: day },
      };
    },
    []
  );

  const locale: Locale = state.settings.locale ?? "zh";
  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale]
  );

  const coinDeltaToast = useCallback(
    (before: AppState, after: AppState) => {
      const delta = balance(after) - balance(before);
      const loc = after.settings.locale ?? "zh";
      if (delta > 0) {
        showToast(translate(loc, "toast.earn", { n: delta }), "earn");
      }
      if (delta < 0) {
        showToast(translate(loc, "toast.spend", { n: delta }), "spend");
      }
    },
    [showToast]
  );

  const toggleBinary = useCallback(
    (habitId: string, day = today) => {
      setState((prev) => {
        const habit = prev.habits.find((item) => item.id === habitId);
        if (!habit) return prev;
        const existing = completionOn(prev, habitId, day);
        let next = prev;
        if (habit.type.kind === "negative") {
          if (existing?.status === "fail") {
            next = removeCompletion(prev, habitId, day);
          } else {
            next = upsertCompletion(prev, habitId, day, {
              value: 1,
              status: "fail",
            });
          }
          next = syncCoinsForDay(next, habit, day);
          coinDeltaToast(prev, next);
          return next;
        }
        if (existing?.status === "skip") {
          next = {
            ...removeCompletion(prev, habitId, day),
            skipCards: prev.skipCards + 1,
          };
          next = syncCoinsForDay(next, habit, day);
          showToast(translate(prev.settings.locale ?? "zh", "toast.unskip"), "warn");
          return next;
        }
        if (existing && existing.value > 0) {
          next = removeCompletion(prev, habitId, day);
          if (habit.type.kind === "task") {
            next = {
              ...next,
              habits: next.habits.map((item) =>
                item.id === habitId ? { ...item, completedAt: undefined } : item
              ),
            };
          }
        } else {
          next = upsertCompletion(prev, habitId, day, {
            value: 1,
            status: "done",
          });
          if (habit.type.kind === "task") {
            next = {
              ...next,
              habits: next.habits.map((item) =>
                item.id === habitId
                  ? { ...item, completedAt: new Date().toISOString() }
                  : item
              ),
            };
          }
        }
        next = syncCoinsForDay(next, habit, day);
        next = maybeCelebrateDay(next, day);
        coinDeltaToast(prev, next);
        return next;
      });
    },
    [coinDeltaToast, maybeCelebrateDay, showToast, today]
  );

  const skipHabit = useCallback(
    (habitId: string, day = today) => {
      let result: { ok: boolean; reason?: string } = { ok: true };
      setState((prev) => {
        let current = prev;
        if (current.skipCards < 1) {
          if (balance(current) < SKIP_CARD_PRICE) {
            result = { ok: false, reason: "broke" };
            showToast(translate(current.settings.locale ?? "zh", "toast.broke"), "warn");
            return prev;
          }
          current = {
            ...pushLedger(current, {
              amount: -SKIP_CARD_PRICE,
              kind: "skip-card",
              label: translate(current.settings.locale ?? "zh", "ledger.skipCard"),
              day,
            }),
            skipCards: current.skipCards + 1,
          };
        }
        if (current.skipCards < 1) {
          result = { ok: false, reason: "no-cards" };
          return prev;
        }
        const habit = current.habits.find((item) => item.id === habitId);
        if (!habit) {
          result = { ok: false, reason: "missing" };
          return prev;
        }
        const existing = completionOn(current, habitId, day);
        if (existing?.status === "skip") {
          result = { ok: false, reason: "already" };
          return prev;
        }
        let next: AppState = {
          ...upsertCompletion(current, habitId, day, {
            value: 0,
            status: "skip",
          }),
          skipCards: current.skipCards - 1,
        };
        next = syncCoinsForDay(next, habit, day);
        next = maybeCelebrateDay(next, day);
        showToast(translate(next.settings.locale ?? "zh", "toast.skip"), "warn");
        return next;
      });
      return result;
    },
    [maybeCelebrateDay, showToast, today]
  );

  const markFail = useCallback(
    (habitId: string, day = today) => toggleBinary(habitId, day),
    [today, toggleBinary]
  );

  const bumpCounter = useCallback(
    (habitId: string, delta: number, day = today) => {
      setState((prev) => {
        const habit = prev.habits.find((item) => item.id === habitId);
        if (!habit || habit.type.kind !== "counter") return prev;
        const existing = completionOn(prev, habitId, day);
        const value = Math.max(0, (existing?.value ?? 0) + delta);
        const wasMet = existing ? targetMet(habit, existing.value) : false;
        let next =
          value === 0
            ? removeCompletion(prev, habitId, day)
            : upsertCompletion(prev, habitId, day, { value, status: "done" });
        next = syncCoinsForDay(next, habit, day);
        next = maybeCelebrateDay(next, day);
        const nowMet = targetMet(habit, value);
        if (nowMet && !wasMet) coinDeltaToast(prev, next);
        if (!nowMet && wasMet) coinDeltaToast(prev, next);
        return next;
      });
    },
    [coinDeltaToast, maybeCelebrateDay, today]
  );

  const addTimerMinutes = useCallback(
    (habitId: string, minutes: number, day = today) => {
      setState((prev) => {
        const habit = prev.habits.find((item) => item.id === habitId);
        if (!habit || habit.type.kind !== "timer") return prev;
        const existing = completionOn(prev, habitId, day);
        const value = Math.max(0, (existing?.value ?? 0) + minutes * 60);
        const wasMet = existing ? targetMet(habit, existing.value) : false;
        let next =
          value === 0
            ? removeCompletion(prev, habitId, day)
            : upsertCompletion(prev, habitId, day, {
                value,
                status: "done",
              });
        next = syncCoinsForDay(next, habit, day);
        next = maybeCelebrateDay(next, day);
        const nowMet = targetMet(habit, value);
        if (nowMet !== wasMet) coinDeltaToast(prev, next);
        return next;
      });
    },
    [coinDeltaToast, maybeCelebrateDay, today]
  );

  const logDay = useCallback(
    (habitId: string, day = today) => {
      const habit = state.habits.find((item) => item.id === habitId);
      if (!habit) return;
      const row = rowState(habit, state.completions, day);
      switch (habit.type.kind) {
        case "binary":
        case "task":
        case "negative":
          toggleBinary(habitId, day);
          return;
        case "counter": {
          const delta =
            row.status === "complete"
              ? -row.valueToday
              : habit.type.target - row.valueToday;
          if (delta !== 0) bumpCounter(habitId, delta, day);
          return;
        }
        case "timer": {
          if (row.status === "complete") {
            const minutes = Math.max(1, Math.ceil(row.valueToday / 60));
            addTimerMinutes(habitId, -minutes, day);
          } else {
            const minutes = Math.max(
              1,
              Math.ceil((habit.type.targetSeconds - row.valueToday) / 60)
            );
            addTimerMinutes(habitId, minutes, day);
          }
        }
      }
    },
    [
      addTimerMinutes,
      bumpCounter,
      state.completions,
      state.habits,
      today,
      toggleBinary,
    ]
  );

  const setDayNote = useCallback((habitId: string, day: string, note: string) => {
    setState((prev) => {
      const existing = completionOn(prev, habitId, day);
      if (!existing) {
        return upsertCompletion(prev, habitId, day, {
          value: 0,
          status: "done",
          note,
        });
      }
      return upsertCompletion(prev, habitId, day, { note });
    });
  }, []);

  const addHabit: StoreValue["addHabit"] = useCallback((habit) => {
    setState((prev) => {
      const maxOrder = prev.habits.reduce(
        (max, item) => Math.max(max, item.sortOrder),
        -1
      );
      const next: Habit = {
        ...habit,
        id: nid(),
        createdAt: habit.createdAt ?? new Date().toISOString(),
        sortOrder: maxOrder + 1,
      };
      return { ...prev, habits: [...prev.habits, next] };
    });
  }, []);

  const updateHabit: StoreValue["updateHabit"] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((habit) =>
        habit.id === id ? { ...habit, ...patch, id: habit.id } : habit
      ),
    }));
  }, []);

  const archiveHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((habit) =>
        habit.id === id
          ? { ...habit, archivedAt: new Date().toISOString() }
          : habit
      ),
    }));
  }, []);

  const unarchiveHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((habit) =>
        habit.id === id ? { ...habit, archivedAt: undefined } : habit
      ),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((habit) => habit.id !== id),
      completions: prev.completions.filter((item) => item.habitId !== id),
    }));
  }, []);

  const addReward: StoreValue["addReward"] = useCallback((reward) => {
    setState((prev) => {
      const maxOrder = prev.rewards.reduce(
        (max, item) => Math.max(max, item.sortOrder),
        -1
      );
      return {
        ...prev,
        rewards: [
          ...prev.rewards,
          { ...reward, id: nid(), sortOrder: maxOrder + 1 },
        ],
      };
    });
  }, []);

  const updateReward: StoreValue["updateReward"] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      rewards: prev.rewards.map((reward) =>
        reward.id === id ? { ...reward, ...patch, id: reward.id } : reward
      ),
    }));
  }, []);

  const deleteReward = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((reward) => reward.id !== id),
    }));
  }, []);

  const redeem = useCallback(
    (rewardId: string) => {
      let result: { ok: boolean; reason?: string } = { ok: true };
      setState((prev) => {
        const reward = prev.rewards.find((item) => item.id === rewardId);
        if (!reward) {
          result = { ok: false, reason: "missing" };
          return prev;
        }
        if (balance(prev) < reward.price) {
          result = { ok: false, reason: "broke" };
          return prev;
        }
        const loc = prev.settings.locale ?? "zh";
        const next = pushLedger(prev, {
          amount: -reward.price,
          kind: "redeem",
          label: translate(loc, "ledger.redeem", { name: reward.name }),
          rewardId: reward.id,
          day: today,
        });
        setCelebration({
          title: reward.name,
          caption: translate(loc, "celebration.enjoy"),
        });
        return {
          ...next,
          redemptions: [
            {
              id: nid(),
              rewardId: reward.id,
              name: reward.name,
              icon: reward.icon,
              color: reward.color,
              price: reward.price,
              at: new Date().toISOString(),
            },
            ...(next.redemptions ?? []),
          ],
        };
      });
      return result;
    },
    [today]
  );

  const buySkipCard = useCallback(() => {
    let result: { ok: boolean; reason?: string } = { ok: true };
    setState((prev) => {
      if (balance(prev) < SKIP_CARD_PRICE) {
        result = { ok: false, reason: "broke" };
        return prev;
      }
      const loc = prev.settings.locale ?? "zh";
      const next = pushLedger(prev, {
        amount: -SKIP_CARD_PRICE,
        kind: "skip-card",
        label: translate(loc, "ledger.skipCard"),
        day: today,
      });
      showToast(translate(loc, "toast.skipCard"), "earn");
      return { ...next, skipCards: prev.skipCards + 1 };
    });
    return result;
  }, [showToast, today]);

  const updateSettings: StoreValue["updateSettings"] = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.habits)) {
        return { ok: false, reason: "invalid" };
      }
      const next = normalizeState(parsed);
      setState(next);
      applyAppearance(next.settings.appearance);
      return { ok: true };
    } catch {
      return { ok: false, reason: "invalid" };
    }
  }, []);

  const resetSample = useCallback(() => {
    const blank = emptyState();
    setState(blank);
    applyAppearance(blank.settings.appearance);
    showToast(translate(locale, "toast.cleared"), "warn");
  }, [locale, showToast]);

  const clearAll = useCallback(() => {
    const blank = emptyState();
    blank.skipCards = STARTING_SKIP_CARDS;
    blank.settings.locale = locale;
    setState(blank);
    showToast(translate(locale, "toast.cleared"), "warn");
  }, [locale, showToast]);

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      state,
      today,
      balance: balance(state),
      weekEarned: weekEarned(state, today),
      toast,
      celebration,
      dayComplete: state.settings.lastCelebratedDay === today,
      setTodayOverride,
      toggleBinary,
      skipHabit,
      markFail,
      bumpCounter,
      addTimerMinutes,
      setDayNote,
      addHabit,
      updateHabit,
      archiveHabit,
      unarchiveHabit,
      deleteHabit,
      addReward,
      updateReward,
      deleteReward,
      redeem,
      buySkipCard,
      logDay,
      locale,
      t,
      updateSettings,
      dismissCelebration: () => setCelebration(null),
      dismissToast: () => setToast(null),
      exportJson,
      importJson,
      resetSample,
      clearAll,
    }),
    [
      addHabit,
      addReward,
      addTimerMinutes,
      archiveHabit,
      bumpCounter,
      buySkipCard,
      celebration,
      clearAll,
      deleteHabit,
      deleteReward,
      exportJson,
      importJson,
      locale,
      logDay,
      markFail,
      ready,
      redeem,
      resetSample,
      setDayNote,
      skipHabit,
      state,
      t,
      toast,
      today,
      toggleBinary,
      unarchiveHabit,
      updateHabit,
      updateReward,
      updateSettings,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}
