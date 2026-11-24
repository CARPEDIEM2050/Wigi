"use client";

import { ActionItem, ActionSheet } from "@/components/action-sheet";
import { HabitDetail } from "@/components/habit-detail";
import { HabitFormSheet } from "@/components/habit-form";
import { CoinBalanceButton, HabitRow } from "@/components/habit-row";
import {
  CircleIconButton,
  DisplayTitle,
  EmptyState,
  Eyebrow,
  GroupedCard,
  SagePill,
  Screen,
} from "@/components/kado";
import { SKIP_CARD_PRICE } from "@/lib/types";
import { activeHabits, isDueOrLogged } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { Habit } from "@/lib/types";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

export function TodayView({
  split,
  onOpenRewards,
}: {
  split: boolean;
  onOpenRewards: () => void;
}) {
  const store = useStore();
  const habits = activeHabits(store.state);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | undefined>();
  const [menuHabit, setMenuHabit] = useState<Habit | null>(null);
  const [detailHabit, setDetailHabit] = useState<Habit | null>(null);

  const { due, other, tasks } = useMemo(() => {
    const dueList: Habit[] = [];
    const otherList: Habit[] = [];
    const taskList: Habit[] = [];
    for (const habit of habits) {
      if (habit.type.kind === "task") {
        if (!habit.completedAt) taskList.push(habit);
        continue;
      }
      if (isDueOrLogged(habit, store.today, store.state.completions)) {
        dueList.push(habit);
      } else {
        otherList.push(habit);
      }
    }
    return { due: dueList, other: otherList, tasks: taskList };
  }, [habits, store.state.completions, store.today]);

  const selected =
    (selectedId && habits.find((habit) => habit.id === selectedId)) ||
    due[0] ||
    other[0] ||
    tasks[0] ||
    null;

  const openDetail = (habit: Habit) => {
    if (split) setSelectedId(habit.id);
    else setDetailHabit(habit);
  };

  if (habits.length === 0) {
    return (
      <Screen>
        <Header
          balance={store.balance}
          onAdd={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
          onRewards={onOpenRewards}
        />
        <EmptyState
          title="还没有习惯"
          description="建一个习惯，给它标上完成一次能赚多少奖励币。做到了，就入账。"
          action={
            <SagePill
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              创建第一个习惯
            </SagePill>
          }
        />
        <HabitFormSheet
          open={formOpen}
          onOpenChange={setFormOpen}
          habit={editing}
        />
      </Screen>
    );
  }

  const list = (
    <Screen className={split ? "md:max-w-[420px] md:px-5 md:pb-4" : undefined}>
      <Header
        balance={store.balance}
        onAdd={() => {
          setEditing(undefined);
          setFormOpen(true);
        }}
        onRewards={onOpenRewards}
      />
      {tasks.length > 0 ? (
        <Section title="任务">
          {tasks.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              selected={split && selected?.id === habit.id}
              showChevron={!split}
              onOpen={() => openDetail(habit)}
              onLongPress={() => setMenuHabit(habit)}
            />
          ))}
        </Section>
      ) : null}
      {due.length > 0 ? (
        <Section title="今日安排">
          {due.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              selected={split && selected?.id === habit.id}
              showChevron={!split}
              onOpen={() => openDetail(habit)}
              onLongPress={() => setMenuHabit(habit)}
            />
          ))}
        </Section>
      ) : null}
      {other.length > 0 ? (
        <Section title="今天不用做">
          {other.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              selected={split && selected?.id === habit.id}
              showChevron={!split}
              onOpen={() => openDetail(habit)}
              onLongPress={() => setMenuHabit(habit)}
            />
          ))}
        </Section>
      ) : null}
      <p className="mt-4 px-1 text-[12px] leading-relaxed text-muted-foreground">
        点右侧打卡，长按可以跳过、编辑或归档。完成一次就按难度入账奖励币。
      </p>
    </Screen>
  );

  return (
    <>
      {split ? (
        <div className="flex min-h-0 flex-1">
          <div className="min-w-[360px] max-w-[420px] flex-1 overflow-y-auto border-r border-border">
            {list}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto">
            {selected ? (
              <HabitDetail
                habit={selected}
                onBack={() => setSelectedId(null)}
                embedded
                onEdit={() => {
                  setEditing(selected);
                  setFormOpen(true);
                }}
              />
            ) : null}
          </div>
        </div>
      ) : (
        list
      )}

      {detailHabit && !split ? (
        <div className="fixed inset-0 z-40 bg-background">
          <HabitDetail
            habit={detailHabit}
            onBack={() => setDetailHabit(null)}
            onEdit={() => {
              setEditing(detailHabit);
              setFormOpen(true);
            }}
          />
        </div>
      ) : null}

      <HabitFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        habit={editing}
      />

      <ActionSheet
        open={Boolean(menuHabit)}
        onOpenChange={(open) => {
          if (!open) setMenuHabit(null);
        }}
        title={menuHabit?.name ?? ""}
        description="跳过会用掉一张跳过卡，连续记录不断，也不赚币。"
      >
        {menuHabit ? (
          <>
            <ActionItem
              onClick={() => {
                store.skipHabit(menuHabit.id);
                setMenuHabit(null);
              }}
            >
              {store.state.skipCards > 0
                ? `跳过今天（剩余 ${store.state.skipCards} 张卡）`
                : `没有跳过卡 · 花 ${SKIP_CARD_PRICE} 币换一张并跳过`}
            </ActionItem>
            <ActionItem
              onClick={() => {
                setEditing(menuHabit);
                setMenuHabit(null);
                setFormOpen(true);
              }}
            >
              编辑
            </ActionItem>
            <ActionItem
              destructive
              onClick={() => {
                store.archiveHabit(menuHabit.id);
                setMenuHabit(null);
              }}
            >
              归档
            </ActionItem>
          </>
        ) : null}
      </ActionSheet>
    </>
  );
}

function Header({
  balance,
  onAdd,
  onRewards,
}: {
  balance: number;
  onAdd: () => void;
  onRewards: () => void;
}) {
  return (
    <div className="mb-5 flex items-start justify-between pt-2">
      <DisplayTitle>今天</DisplayTitle>
      <div className="flex items-center gap-2 pt-1">
        <CoinBalanceButton balance={balance} onClick={onRewards} />
        <CircleIconButton label="新习惯" onClick={onAdd}>
          <Plus className="size-4" />
        </CircleIconButton>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5">
      <Eyebrow className="mb-2 px-1">{title}</Eyebrow>
      <GroupedCard>{children}</GroupedCard>
    </section>
  );
}

