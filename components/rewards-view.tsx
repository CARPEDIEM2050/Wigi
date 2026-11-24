"use client";

import { ActionItem, ActionSheet } from "@/components/action-sheet";
import { HabitMark } from "@/components/habit-mark";
import {
  CircleIconButton,
  DisplayTitle,
  EmptyState,
  Eyebrow,
  GroupedCard,
  MetricChip,
  SagePill,
  Screen,
} from "@/components/kado";
import { RewardFormSheet } from "@/components/reward-form";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { SKIP_CARD_PRICE, type Reward } from "@/lib/types";
import { Plus, Ticket } from "lucide-react";
import { useState } from "react";

export function RewardsView() {
  const store = useStore();
  const rewards = [...store.state.rewards].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reward | undefined>();
  const [menu, setMenu] = useState<Reward | null>(null);

  const redeemable = rewards.filter((reward) => store.balance >= reward.price);
  const waiting = rewards.filter((reward) => store.balance < reward.price);

  return (
    <Screen>
      <div className="mb-5 flex items-start justify-between pt-2">
        <DisplayTitle>奖励</DisplayTitle>
        <CircleIconButton
          label="新奖励"
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
        </CircleIconButton>
      </div>

      <div className="mb-6 flex gap-3">
        <MetricChip label="可用奖励币" value={`${store.balance}`} />
        <MetricChip
          label="本周已赚"
          value={`${store.weekEarned}`}
          hint={`跳过卡 ${store.state.skipCards} 张`}
        />
      </div>

      <div className="mb-6 rounded-[10px] bg-card px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
              <Ticket className="size-4" />
            </span>
            <div>
              <p className="text-[15px] font-medium">跳过卡</p>
              <p className="text-[12px] text-muted-foreground">
                有事做不到的日子，用一张保住连续记录。一开始有一张，之后 {SKIP_CARD_PRICE} 币一张。
              </p>
            </div>
          </div>
          <SagePill
            disabled={store.balance < SKIP_CARD_PRICE}
            onClick={() => store.buySkipCard()}
          >
            换一张
          </SagePill>
        </div>
      </div>

      {rewards.length === 0 ? (
        <EmptyState
          title="还没有奖励"
          description="写下你真正想要的东西，标上价格。余额够了就兑换，心安理得地享受。"
          action={
            <SagePill
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              写下第一个奖励
            </SagePill>
          }
        />
      ) : (
        <>
          {redeemable.length > 0 ? (
            <section className="mb-5">
              <Eyebrow className="mb-2 px-1">可以兑换</Eyebrow>
              <GroupedCard>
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
              <Eyebrow className="mb-2 px-1">还在攒</Eyebrow>
              <GroupedCard>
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

      <section className="mt-2">
        <Eyebrow className="mb-2 px-1">账单</Eyebrow>
        {store.state.ledger.length === 0 ? (
          <p className="px-1 text-[14px] text-muted-foreground">
            打卡或兑换之后，进出账会出现在这里。
          </p>
        ) : (
          <div className="divide-y divide-border">
            {store.state.ledger.slice(0, 40).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <p className="text-[15px]">{entry.label}</p>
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
              编辑
            </ActionItem>
            <ActionItem
              destructive
              onClick={() => {
                store.deleteReward(menu.id);
                setMenu(null);
              }}
            >
              删除
            </ActionItem>
          </>
        ) : null}
      </ActionSheet>
    </Screen>
  );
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
  const theme = useStore().state.settings.habitTheme;
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5"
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
        <p className="text-[12px] text-muted-foreground">{reward.price} 奖励币</p>
      </button>
      <Button
        size="sm"
        disabled={!canRedeem}
        onClick={onRedeem}
        className="rounded-full"
      >
        兑换
      </Button>
    </div>
  );
}
