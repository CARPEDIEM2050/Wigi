"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Screen({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[720px] flex-1 flex-col px-5 pb-28 pt-3 md:max-w-none md:px-8 md:pb-8",
        className
      )}
    >
      {children}
    </div>
  );
}

export function DisplayTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h1
      className={cn(
        "font-display text-[40px] leading-none tracking-[-0.4px] text-foreground",
        className
      )}
    >
      {children}
    </h1>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "font-mono text-[11px] font-semibold tracking-[1.4px] text-muted-foreground uppercase",
        className
      )}
    >
      {children}
    </p>
  );
}

export function GroupedCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[10px] bg-card divide-y divide-border",
        className
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
      <p className="font-display text-[28px] tracking-[-0.3px] text-foreground">
        {title}
      </p>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function MetricChip({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex-1 rounded-[10px] bg-card px-4 py-3">
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="font-display mt-1 text-[28px] leading-none tracking-[-0.3px]">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[12px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function CircleIconButton({
  children,
  onClick,
  label,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full border border-border bg-card text-primary transition-colors duration-200 ease-out hover:bg-accent",
        className
      )}
    >
      {children}
    </button>
  );
}

export function SagePill({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "h-8 rounded-full bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-opacity duration-200 ease-out disabled:opacity-40",
        className
      )}
    >
      {children}
    </button>
  );
}
