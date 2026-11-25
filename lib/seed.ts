import { addDays, weekday } from "./dates";
import { nid, pushLedger } from "./logic";
import type { AppState, Completion, Habit, Reward } from "./types";
import { STARTING_SKIP_CARDS } from "./types";

function completion(
  habitId: string,
  day: string,
  value: number,
  status: Completion["status"] = "done"
): Completion {
  return { id: nid(), habitId, day, value, status };
}

export function createSeed(today: string): AppState {
  const meditation: Habit = {
    id: nid(),
    name: "晨间冥想",
    color: "purple",
    icon: "lotus",
    type: { kind: "binary" },
    frequency: { kind: "daily" },
    coins: 4,
    createdAt: `${addDays(today, -45)}T07:00:00.000Z`,
    sortOrder: 0,
  };
  const read: Habit = {
    id: nid(),
    name: "阅读",
    color: "mint",
    icon: "book",
    type: { kind: "timer", targetSeconds: 1800 },
    frequency: { kind: "daily" },
    coins: 8,
    createdAt: `${addDays(today, -40)}T07:00:00.000Z`,
    sortOrder: 1,
  };
  const water: Habit = {
    id: nid(),
    name: "喝水",
    color: "blue",
    icon: "droplet",
    type: { kind: "counter", target: 8 },
    frequency: { kind: "daily" },
    coins: 1,
    createdAt: `${addDays(today, -30)}T07:00:00.000Z`,
    sortOrder: 2,
  };
  const running: Habit = {
    id: nid(),
    name: "跑步",
    color: "green",
    icon: "run",
    type: { kind: "binary" },
    frequency: { kind: "daysPerWeek", count: 5 },
    coins: 8,
    createdAt: `${addDays(today, -50)}T07:00:00.000Z`,
    sortOrder: 3,
  };
  const gym: Habit = {
    id: nid(),
    name: "健身",
    color: "orange",
    icon: "dumbbell",
    type: { kind: "binary" },
    frequency: { kind: "specificDays", days: [1, 3, 5] },
    coins: 8,
    createdAt: `${addDays(today, -60)}T07:00:00.000Z`,
    sortOrder: 4,
  };
  const social: Habit = {
    id: nid(),
    name: "不刷社交媒体",
    color: "red",
    icon: "flame",
    type: { kind: "negative" },
    frequency: { kind: "daily" },
    coins: 4,
    createdAt: `${addDays(today, -30)}T07:00:00.000Z`,
    sortOrder: 5,
  };
  const dentist: Habit = {
    id: nid(),
    name: "预约牙医",
    color: "teal",
    icon: "phone",
    type: { kind: "task" },
    frequency: { kind: "once" },
    coins: 8,
    createdAt: `${addDays(today, -3)}T07:00:00.000Z`,
    sortOrder: 6,
  };

  const habits = [meditation, read, water, running, gym, social, dentist];
  const completions: Completion[] = [];

  for (let ago = 40; ago >= 1; ago--) {
    const day = addDays(today, -ago);
    const wd = weekday(day);
    if (ago % 2 === 1 || ago % 5 !== 0) {
      completions.push(completion(meditation.id, day, 1));
    }
    if (ago % 2 === 1) {
      completions.push(completion(read.id, day, 1500));
    } else if (ago % 3 === 0) {
      completions.push(completion(read.id, day, 1800));
    }
    if (ago <= 30) {
      completions.push(completion(water.id, day, ago % 7 === 0 ? 5 : 8));
    }
    if (wd !== 0 && wd !== 6) {
      completions.push(completion(running.id, day, 1));
    }
    if (wd === 1 || wd === 3 || wd === 5) {
      completions.push(completion(gym.id, day, 1));
    }
    if (ago <= 30 && ago % 11 === 0) {
      completions.push(completion(social.id, day, 1, "fail"));
    }
  }

  // Today: water partial, running done if weekday, gym done if MWF.
  completions.push(completion(water.id, today, 5));
  const todayWeekday = weekday(today);
  if (todayWeekday !== 0 && todayWeekday !== 6) {
    completions.push(completion(running.id, today, 1));
  }
  if (todayWeekday === 1 || todayWeekday === 3 || todayWeekday === 5) {
    completions.push(completion(gym.id, today, 1));
  }

  const rewards: Reward[] = [
    {
      id: nid(),
      name: "一杯好咖啡",
      icon: "coffee",
      color: "orange",
      price: 10,
      sortOrder: 0,
    },
    {
      id: nid(),
      name: "心安理得看一集剧",
      icon: "clapperboard",
      color: "purple",
      price: 12,
      sortOrder: 1,
    },
    {
      id: nid(),
      name: "电影之夜",
      icon: "ticket",
      color: "blue",
      price: 25,
      sortOrder: 2,
    },
    {
      id: nid(),
      name: "好好泡个澡",
      icon: "bath",
      color: "teal",
      price: 8,
      sortOrder: 3,
    },
    {
      id: nid(),
      name: "一双新跑鞋",
      icon: "shoe",
      color: "green",
      price: 160,
      sortOrder: 4,
    },
  ];

  let state: AppState = {
    version: 1,
    habits,
    completions,
    rewards,
    ledger: [],
    skipCards: STARTING_SKIP_CARDS,
    redemptions: [],
    settings: {
      appearance: "system",
      habitTheme: "kado",
      dayStartHour: 0,
      weekStartsOn: 1,
      locale: "zh",
      seeded: true,
    },
  };

  const habitById = new Map(habits.map((habit) => [habit.id, habit]));
  const seen = new Set<string>();
  for (const item of completions) {
    const key = `${item.habitId}:${item.day}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const habit = habitById.get(item.habitId);
    if (!habit) continue;
    if (item.status === "fail") {
      state = pushLedger(state, {
        amount: -habit.coins,
        kind: "fail",
        label: `${habit.name} · 破戒`,
        habitId: habit.id,
        day: item.day,
        at: new Date(`${item.day}T12:00:00`).toISOString(),
      });
    } else if (item.status !== "skip") {
      const met =
        habit.type.kind === "binary" || habit.type.kind === "task"
          ? item.value > 0
          : habit.type.kind === "counter"
            ? item.value >= habit.type.target
            : habit.type.kind === "timer"
              ? item.value >= habit.type.targetSeconds
              : false;
      if (met) {
        state = pushLedger(state, {
          amount: habit.coins,
          kind: "earn",
          label: `${habit.name} · 打卡`,
          habitId: habit.id,
          day: item.day,
          at: new Date(`${item.day}T12:00:00`).toISOString(),
        });
      }
    }
  }

  return state;
}

export function emptyState(): AppState {
  return {
    version: 1,
    habits: [],
    completions: [],
    rewards: [],
    ledger: [],
    skipCards: STARTING_SKIP_CARDS,
    redemptions: [],
    settings: {
      appearance: "system",
      habitTheme: "kado",
      dayStartHour: 0,
      weekStartsOn: 1,
      locale: "zh",
    },
  };
}
