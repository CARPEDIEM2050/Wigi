import { translate, WEEKDAY_SHORT, type Locale } from "./i18n";

/** YYYY-MM-DD in local time. */
export function formatDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(day: string, n: number): string {
  const date = parseDay(day);
  date.setDate(date.getDate() + n);
  return formatDay(date);
}

export function daysBetween(a: string, b: string): number {
  const ms = parseDay(b).getTime() - parseDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function currentDayKey(now: Date, dayStartHour: number): string {
  const shifted = new Date(now);
  if (shifted.getHours() < dayStartHour) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return formatDay(shifted);
}

export function weekday(day: string): number {
  return parseDay(day).getDay();
}

export function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  let cursor = from;
  while (cursor <= to) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function startOfMonth(day: string): string {
  const date = parseDay(day);
  date.setDate(1);
  return formatDay(date);
}

export function endOfMonth(day: string): string {
  const date = parseDay(day);
  date.setMonth(date.getMonth() + 1, 0);
  return formatDay(date);
}

const WEEKDAY_LONG_ZH = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];
const WEEKDAY_LONG_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function weekdayShort(
  day: string | number,
  locale: Locale = "zh"
): string {
  const n = typeof day === "number" ? day : weekday(day);
  return WEEKDAY_SHORT[locale][n] ?? "";
}

export function weekdayLong(day: string, locale: Locale = "zh"): string {
  const names = locale === "en" ? WEEKDAY_LONG_EN : WEEKDAY_LONG_ZH;
  return names[weekday(day)] ?? "";
}

export function formatDayLabel(
  day: string,
  today: string,
  locale: Locale = "zh"
): string {
  const diff = daysBetween(day, today);
  if (diff === 0) return translate(locale, "day.today");
  if (diff === 1) return translate(locale, "day.yesterday");
  if (diff === 2 && locale === "zh") return "前天";
  if (diff > 1 && diff < 7) return translate(locale, "day.daysAgo", { n: diff });
  const date = parseDay(day);
  if (locale === "en") {
    return date.toLocaleDateString("en", { month: "short", day: "numeric" });
  }
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatFullDate(day: string, locale: Locale = "zh"): string {
  const date = parseDay(day);
  if (locale === "en") {
    return date.toLocaleDateString("en", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatMonthTitle(day: string, locale: Locale = "zh"): string {
  const date = parseDay(day);
  if (locale === "en") {
    return date.toLocaleDateString("en", { month: "long", year: "numeric" });
  }
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
}

export function monthGrid(monthDay: string, weekStartsOn: 0 | 1): (string | null)[] {
  const start = startOfMonth(monthDay);
  const end = endOfMonth(monthDay);
  const startWeekday = weekday(start);
  const leading = (startWeekday - weekStartsOn + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (const day of eachDay(start, end)) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function lastNDays(today: string, n: number): string[] {
  return eachDay(addDays(today, -(n - 1)), today);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
