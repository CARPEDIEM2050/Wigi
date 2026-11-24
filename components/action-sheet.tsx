"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ReactNode } from "react";

export function ActionSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-[20px] border-border bg-background pb-8"
      >
        <SheetHeader className="pb-2">
          <SheetTitle className="font-display text-[22px] tracking-[-0.3px]">
            {title}
          </SheetTitle>
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : null}
        </SheetHeader>
        <div className="flex flex-col gap-1 px-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function ActionItem({
  children,
  onClick,
  destructive,
}: {
  children: ReactNode;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-12 items-center rounded-[10px] px-3 text-left text-[15px] ${
        destructive
          ? "text-destructive"
          : "text-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}
