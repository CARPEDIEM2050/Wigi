"use client";

import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";

export function FormScreen({
  open,
  title,
  cancelLabel,
  saveLabel,
  saveDisabled,
  onCancel,
  onSave,
  children,
}: {
  open: boolean;
  title: string;
  cancelLabel: string;
  saveLabel: string;
  saveDisabled?: boolean;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <Button variant="ghost" className="min-w-14" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <h2 className="text-[15px] font-medium">{title}</h2>
        <Button
          variant="ghost"
          className="min-w-14 text-primary"
          disabled={saveDisabled}
          onClick={onSave}
        >
          {saveLabel}
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
