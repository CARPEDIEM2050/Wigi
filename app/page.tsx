"use client";

import { AppShell } from "@/components/app-shell";
import { StoreProvider } from "@/lib/store";
import { Suspense } from "react";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background">
          <p className="font-display text-[36px] tracking-[-0.4px]">WIGI</p>
        </div>
      }
    >
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </Suspense>
  );
}
