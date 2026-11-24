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

const WEEKDAY_SHORT = ["日", "一", "二", "三", "四", "五", "六"];
const WEEKDAY_LONG = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];

export function weekdayShort(day: string | number): string {
  const n = typeof day === "number" ? day : weekday(day);
  return WEEKDAY_SHORT[n] ?? "";
}

export function weekdayLong(day: string): string {
  return WEEKDAY_LONG[weekday(day)] ?? "";
}

export function formatDayLabel(day: string, today: string): string {
  const diff = daysBetween(day, today);
  if (diff === 0) return "今天";
  if (diff === 1) return "昨天";
  if (diff === 2) return "前天";
  if (diff > 2 && diff < 7) return `${diff} 天前`;
  const date = parseDay(day);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatFullDate(day: string): string {
  const date = parseDay(day);
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function formatMonthTitle(day: string): string {
  const date = parseDay(day);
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
