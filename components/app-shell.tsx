"use client";

import { CelebrationOverlay, CoinToast, Confetti } from "@/components/celebration";
import { OverviewView } from "@/components/overview-view";
import { RewardsView } from "@/components/rewards-view";
import { SettingsView } from "@/components/settings-view";
import { TodayView } from "@/components/today-view";
import type { MessageKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { ClipboardList, Coins, LayoutGrid, Settings } from "lucide-react";
import { useEffect, useState } from "react";

const TABS: { id: TabId; label: MessageKey; Icon: typeof ClipboardList }[] = [
  { id: "today", label: "tab.today", Icon: ClipboardList },
  { id: "overview", label: "tab.overview", Icon: LayoutGrid },
  { id: "rewards", label: "tab.rewards", Icon: Coins },
  { id: "settings", label: "tab.settings", Icon: Settings },
];

type TabId = "today" | "overview" | "rewards" | "settings";

export function AppShell() {
  const store = useStore();
  const [tab, setTab] = useState<TabId>("today");
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 960px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  if (!store.ready) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background">
        <p className="font-display text-[36px] tracking-[-0.4px] text-foreground">
          Kadō
        </p>
        <p className="mt-2 text-[13px] text-muted-foreground">稼働</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {wide ? (
        <header className="sticky top-0 z-20 flex items-center justify-center bg-background/90 px-6 pt-4 pb-2 backdrop-blur">
          <TabBar tab={tab} onChange={setTab} floating={false} />
        </header>
      ) : null}

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {tab === "today" ? (
          <TodayView split={wide} onOpenRewards={() => setTab("rewards")} />
        ) : null}
        {tab === "overview" ? <OverviewView /> : null}
        {tab === "rewards" ? <RewardsView /> : null}
        {tab === "settings" ? <SettingsView /> : null}
      </main>

      {wide ? null : <TabBar tab={tab} onChange={setTab} floating />}

      {store.toast ? (
        <CoinToast
          text={store.toast.text}
          tone={store.toast.tone}
          onClick={store.dismissToast}
        />
      ) : null}
      {store.celebration ? (
        <CelebrationOverlay
          title={store.celebration.title}
          caption={store.celebration.caption}
          onDismiss={store.dismissCelebration}
        />
      ) : (
        <Confetti burst={false} />
      )}
    </div>
  );
}

function TabBar({
  tab,
  onChange,
  floating,
}: {
  tab: TabId;
  onChange: (tab: TabId) => void;
  floating: boolean;
}) {
  const { t } = useStore();
  return (
    <nav
      className={
        floating
          ? "pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4"
          : ""
      }
    >
      <div
        className={
          floating
            ? "pointer-events-auto flex items-center gap-0.5 rounded-full border border-border bg-card px-1.5 py-1 shadow-[0_10px_40px_rgba(27,26,23,0.12)]"
            : "flex items-center gap-0.5 rounded-full border border-border bg-card px-1.5 py-1"
        }
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={
                active
                  ? "flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-full bg-accent px-3 py-1.5 text-primary"
                  : "flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-muted-foreground"
              }
            >
              <Icon className="size-4" strokeWidth={1.8} />
              <span className="text-[11px] font-medium leading-none">
                {t(label)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
