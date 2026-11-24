import type { HabitColor, HabitThemeId } from "./types";
import { HABIT_COLOR_IDS } from "./types";

type Oklch = { l: number; c: number; h: number };

function oklch({ l, c, h }: Oklch): string {
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
}

function kadoBase(color: HabitColor): Oklch {
  switch (color) {
    case "red":
      return { l: 0.6, c: 0.14, h: 30 };
    case "orange":
      return { l: 0.64, c: 0.12, h: 65 };
    case "yellow":
      return { l: 0.64, c: 0.12, h: 95 };
    case "green":
      return { l: 0.6, c: 0.12, h: 145 };
    case "mint":
      return { l: 0.6, c: 0.11, h: 165 };
    case "teal":
      return { l: 0.58, c: 0.105, h: 180 };
    case "blue":
      return { l: 0.58, c: 0.12, h: 250 };
    case "purple":
      return { l: 0.58, c: 0.14, h: 305 };
  }
}

function classicBase(color: HabitColor, dark: boolean): Oklch {
  const light: Record<HabitColor, Oklch> = {
    red: { l: 0.65, c: 0.23, h: 26 },
    orange: { l: 0.75, c: 0.17, h: 56 },
    yellow: { l: 0.84, c: 0.18, h: 90 },
    green: { l: 0.73, c: 0.19, h: 147 },
    mint: { l: 0.75, c: 0.13, h: 182 },
    teal: { l: 0.74, c: 0.13, h: 203 },
    blue: { l: 0.63, c: 0.2, h: 254 },
    purple: { l: 0.62, c: 0.26, h: 323 },
  };
  const darkMap: Record<HabitColor, Oklch> = {
    red: { l: 0.66, c: 0.22, h: 25 },
    orange: { l: 0.76, c: 0.17, h: 57 },
    yellow: { l: 0.88, c: 0.18, h: 95 },
    green: { l: 0.76, c: 0.21, h: 147 },
    mint: { l: 0.8, c: 0.14, h: 182 },
    teal: { l: 0.79, c: 0.13, h: 203 },
    blue: { l: 0.65, c: 0.19, h: 251 },
    purple: { l: 0.66, c: 0.28, h: 322 },
  };
  return dark ? darkMap[color] : light[color];
}

function mutedBase(color: HabitColor): Oklch {
  switch (color) {
    case "red":
      return { l: 0.6, c: 0.065, h: 25 };
    case "orange":
      return { l: 0.63, c: 0.065, h: 60 };
    case "yellow":
      return { l: 0.64, c: 0.065, h: 95 };
    case "green":
      return { l: 0.6, c: 0.065, h: 135 };
    case "mint":
      return { l: 0.6, c: 0.065, h: 170 };
    case "teal":
      return { l: 0.58, c: 0.065, h: 205 };
    case "blue":
      return { l: 0.58, c: 0.065, h: 250 };
    case "purple":
      return { l: 0.58, c: 0.065, h: 310 };
  }
}

function vividBase(color: HabitColor, dark: boolean): Oklch {
  const light: Record<HabitColor, Oklch> = {
    red: { l: 0.62, c: 0.22, h: 28 },
    orange: { l: 0.7, c: 0.16, h: 60 },
    yellow: { l: 0.8, c: 0.16, h: 95 },
    green: { l: 0.68, c: 0.21, h: 145 },
    mint: { l: 0.7, c: 0.135, h: 170 },
    teal: { l: 0.66, c: 0.11, h: 205 },
    blue: { l: 0.58, c: 0.19, h: 255 },
    purple: { l: 0.58, c: 0.22, h: 310 },
  };
  const darkMap: Record<HabitColor, Oklch> = {
    red: { l: 0.72, c: 0.17, h: 28 },
    orange: { l: 0.72, c: 0.165, h: 60 },
    yellow: { l: 0.8, c: 0.16, h: 95 },
    green: { l: 0.72, c: 0.22, h: 145 },
    mint: { l: 0.72, c: 0.14, h: 170 },
    teal: { l: 0.72, c: 0.12, h: 205 },
    blue: { l: 0.72, c: 0.145, h: 255 },
    purple: { l: 0.72, c: 0.195, h: 310 },
  };
  return dark ? darkMap[color] : light[color];
}

function autumnBase(color: HabitColor, dark: boolean): Oklch {
  const light: Record<HabitColor, Oklch> = {
    red: { l: 0.52, c: 0.14, h: 38 },
    orange: { l: 0.66, c: 0.16, h: 52 },
    yellow: { l: 0.8, c: 0.14, h: 72 },
    green: { l: 0.64, c: 0.13, h: 122 },
    mint: { l: 0.76, c: 0.12, h: 132 },
    teal: { l: 0.52, c: 0.11, h: 148 },
    blue: { l: 0.4, c: 0.07, h: 160 },
    purple: { l: 0.42, c: 0.09, h: 50 },
  };
  const darkMap: Record<HabitColor, Oklch> = {
    red: { l: 0.64, c: 0.14, h: 38 },
    orange: { l: 0.76, c: 0.15, h: 52 },
    yellow: { l: 0.84, c: 0.13, h: 72 },
    green: { l: 0.74, c: 0.13, h: 122 },
    mint: { l: 0.86, c: 0.12, h: 132 },
    teal: { l: 0.64, c: 0.11, h: 148 },
    blue: { l: 0.52, c: 0.07, h: 160 },
    purple: { l: 0.54, c: 0.09, h: 50 },
  };
  return dark ? darkMap[color] : light[color];
}

function sageBase(color: HabitColor, dark: boolean): Oklch {
  const index = HABIT_COLOR_IDS.indexOf(color);
  const lightness = (dark ? 0.48 : 0.36) + index * 0.06;
  return { l: lightness, c: 0.065, h: 158 };
}

export function habitBase(
  color: HabitColor,
  theme: HabitThemeId,
  dark: boolean
): Oklch {
  switch (theme) {
    case "kado": {
      const base = kadoBase(color);
      return dark ? { ...base, l: 0.7 } : base;
    }
    case "classic":
      return classicBase(color, dark);
    case "muted": {
      const base = mutedBase(color);
      return dark ? { ...base, l: 0.72 } : base;
    }
    case "vivid":
      return vividBase(color, dark);
    case "autumn":
      return autumnBase(color, dark);
    case "monochromeSage":
      return sageBase(color, dark);
  }
}

export function habitColor(
  color: HabitColor,
  theme: HabitThemeId,
  dark = false
): string {
  return oklch(habitBase(color, theme, dark));
}

export function habitInk(
  color: HabitColor,
  theme: HabitThemeId,
  dark = false
): string {
  const base = habitBase(color, theme, dark);
  return oklch({ l: dark ? 0.78 : 0.46, c: base.c, h: base.h });
}

export const THEME_LABELS: Record<HabitThemeId, { name: string; blurb: string }> =
  {
    kado: { name: "Kadō", blurb: "默认的纸感配色，八个色相亮度对齐。" },
    classic: { name: "经典", blurb: "更接近系统色的鲜艳色相。" },
    muted: { name: "浅墨", blurb: "Kadō 的浅墨洗：同样的色相，一半的彩度。" },
    vivid: { name: "鲜艳", blurb: "每个色相尽量拉到 sRGB 能显示的最响。" },
    autumn: { name: "秋色", blurb: "四档橙、四档绿，像落叶铺在常绿上。" },
    monochromeSage: {
      name: "单色鼠尾草",
      blurb: "只用品牌鼠尾草绿，靠明度区分习惯。",
    },
  };

export function isDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function applyAppearance(appearance: "system" | "light" | "dark") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("dark", "light");
  if (appearance === "dark") {
    root.classList.add("dark");
    return;
  }
  if (appearance === "light") {
    root.classList.add("light");
    return;
  }
  if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.classList.add("dark");
  }
}
