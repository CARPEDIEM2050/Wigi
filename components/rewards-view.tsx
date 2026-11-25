"use client";

import { ActionItem, ActionSheet } from "@/components/action-sheet";
import { HabitMark } from "@/components/habit-mark";
import {
  CircleIconButton,
  DisplayTitle,
  EmptyState,
  GroupedCard,
  MetricChip,
  SagePill,
  Screen,
  SectionLabel,
} from "@/components/kado";
import { RewardFormSheet } from "@/components/reward-form";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/dates";
import type { MessageKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { SKIP_CARD_PRICE, type LedgerEntry, type Reward } from "@/lib/types";
import { Plus, Ticket } from "lucide-react";
import { useState } from "react";

export function RewardsView() {
  const store = useStore();
  const { t } = store;
  const rewards = [...store.state.rewards].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reward | undefined>();
  const [menu, setMenu] = useState<Reward | null>(null);
  const pool = store.state.redemptions ?? [];

  const redeemable = rewards.filter((reward) => store.balance >= reward.price);
  const waiting = rewards.filter((reward) => store.balance < reward.price);

  return (
    <Screen>
      <div className="mb-5 flex items-start justify-between pt-2">
        <DisplayTitle>{t("rewards.title")}</DisplayTitle>
        <CircleIconButton
          label={t("rewards.new")}
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
        </CircleIconButton>
      </div>

      <div className="mb-6 flex gap-3">
        <MetricChip label={t("rewards.balance")} value={`${store.balance}`} />
        <MetricChip
          label={t("rewards.week")}
          value={`${store.weekEarned}`}
          hint={t("rewards.skips", { n: store.state.skipCards })}
        />
      </div>

      <div className="mb-6 rounded-[18px] bg-card px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
              <Ticket className="size-4" />
            </span>
            <div>
              <p className="text-[15px] font-medium">{t("rewards.skipTitle")}</p>
              {t("rewards.skipBody") ? (
                <p className="text-[12px] text-muted-foreground">
                  {t("rewards.skipBody", { n: SKIP_CARD_PRICE })}
                </p>
              ) : null}
            </div>
          </div>
          <SagePill
            disabled={store.balance < SKIP_CARD_PRICE}
            onClick={() => store.buySkipCard()}
          >
            {t("rewards.buy")}
          </SagePill>
        </div>
      </div>

      {rewards.length === 0 ? (
        <EmptyState
          title={t("rewards.emptyTitle")}
          description={t("rewards.emptyBody") || undefined}
          action={
            <SagePill
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              {t("rewards.emptyAction")}
            </SagePill>
          }
        />
      ) : (
        <>
          {redeemable.length > 0 ? (
            <section className="mb-5">
              <SectionLabel className="mb-2">{t("rewards.shop")}</SectionLabel>
              <GroupedCard inset>
                {redeemable.map((reward) => (
                  <RewardRow
                    key={reward.id}
                    reward={reward}
                    canRedeem
                    onRedeem={() => store.redeem(reward.id)}
                    onMenu={() => setMenu(reward)}
                  />
                ))}
              </GroupedCard>
            </section>
          ) : null}
          {waiting.length > 0 ? (
            <section className="mb-5">
              <SectionLabel className="mb-2">
                {t("rewards.waiting")}
              </SectionLabel>
              <GroupedCard inset>
                {waiting.map((reward) => (
                  <RewardRow
                    key={reward.id}
                    reward={reward}
                    canRedeem={false}
                    onRedeem={() => undefined}
                    onMenu={() => setMenu(reward)}
                  />
                ))}
              </GroupedCard>
            </section>
          ) : null}
        </>
      )}

      <section className="mb-6">
        <SectionLabel className="mb-2">{t("rewards.pool")}</SectionLabel>
        {pool.length === 0 ? (
          t("rewards.poolEmpty") ? (
            <p className="px-1 text-[14px] text-muted-foreground">
              {t("rewards.poolEmpty")}
            </p>
          ) : null
        ) : (
          <GroupedCard inset>
            {pool.map((item) => (
              <div
                key={item.id}
                data-row
                className="flex items-center gap-3 px-3.5 py-3"
              >
                <HabitMark
                  color={item.color}
                  icon={item.icon}
                  theme={store.state.settings.habitTheme}
                  filled
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{item.name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {formatTime(item.at)}
                  </p>
                </div>
                <p className="text-[15px] font-medium">−{item.price}</p>
              </div>
            ))}
          </GroupedCard>
        )}
      </section>

      <section className="mt-2">
        <SectionLabel className="mb-2">{t("rewards.ledger")}</SectionLabel>
        {store.state.ledger.length === 0 ? (
          t("rewards.ledgerEmpty") ? (
            <p className="px-1 text-[14px] text-muted-foreground">
              {t("rewards.ledgerEmpty")}
            </p>
          ) : null
        ) : (
          <div className="divide-y divide-border">
            {store.state.ledger.slice(0, 40).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <p className="text-[15px]">{ledgerText(entry, store)}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {formatTime(entry.at)}
                  </p>
                </div>
                <p
                  className={
                    entry.amount > 0
                      ? "text-[15px] font-medium text-primary"
                      : "text-[15px] font-medium text-foreground"
                  }
                >
                  {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <RewardFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        reward={editing}
      />
      <ActionSheet
        open={Boolean(menu)}
        onOpenChange={(open) => {
          if (!open) setMenu(null);
        }}
        title={menu?.name ?? ""}
      >
        {menu ? (
          <>
            <ActionItem
              onClick={() => {
                setEditing(menu);
                setMenu(null);
                setFormOpen(true);
              }}
            >
              {t("habit.editShort")}
            </ActionItem>
            <ActionItem
              destructive
              onClick={() => {
                store.deleteReward(menu.id);
                setMenu(null);
              }}
            >
              {t("rewards.delete")}
            </ActionItem>
          </>
        ) : null}
      </ActionSheet>
    </Screen>
  );
}

function ledgerText(
  entry: LedgerEntry,
  store: ReturnType<typeof useStore>
): string {
  const habit = store.state.habits.find((item) => item.id === entry.habitId);
  const reward = store.state.rewards.find((item) => item.id === entry.rewardId);
  const redeemed = store.state.redemptions.find(
    (item) => item.rewardId === entry.rewardId
  );
  const name = habit?.name ?? reward?.name ?? redeemed?.name ?? "";
  const key: MessageKey | null =
    entry.kind === "earn"
      ? "ledger.check"
      : entry.kind === "undo"
        ? "ledger.undo"
        : entry.kind === "fail"
          ? "ledger.fail"
          : entry.kind === "redeem"
            ? "ledger.redeem"
            : entry.kind === "skip-card"
              ? "ledger.skipCard"
              : null;
  if (!key) return entry.label;
  return store.t(key, { name });
}

function RewardRow({
  reward,
  canRedeem,
  onRedeem,
  onMenu,
}: {
  reward: Reward;
  canRedeem: boolean;
  onRedeem: () => void;
  onMenu: () => void;
}) {
  const store = useStore();
  const theme = store.state.settings.habitTheme;
  return (
    <div
      data-row
      className="flex items-center gap-3 px-3.5 py-3"
      onContextMenu={(event) => {
        event.preventDefault();
        onMenu();
      }}
    >
      <HabitMark
        color={reward.color}
        icon={reward.icon}
        theme={theme}
        filled={canRedeem}
      />
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={onMenu}
      >
        <p className="truncate text-[15px] font-medium">{reward.name}</p>
        <p className="text-[12px] text-muted-foreground">
          {store.t("rewards.price", { n: reward.price })}
        </p>
      </button>
      <Button
        size="sm"
        disabled={!canRedeem}
        onClick={onRedeem}
        className="rounded-full"
      >
        {store.t("rewards.claim")}
      </Button>
    </div>
  );
}
