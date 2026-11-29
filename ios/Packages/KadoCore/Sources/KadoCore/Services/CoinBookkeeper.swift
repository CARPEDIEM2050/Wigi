import Foundation
import SwiftData

/// Keeps the coin ledger in line with a habit's completion on a given
/// day. Completing awards `habit.coins`; undoing reverses it; a
/// negative habit's slip subtracts the same amount. Callers pass the
/// value they just wrote — SwiftData's inverse relationship is not
/// always visible on an unsaved insert, which is why Avoid slips were
/// silently earning nothing.
@MainActor
public struct CoinBookkeeper {
    public let calendar: Calendar

    public init(calendar: Calendar = .current) {
        self.calendar = calendar
    }

    public func sync(
        habit: HabitRecord,
        on date: Date,
        in context: ModelContext,
        recordedValue: Double? = nil
    ) {
        let day = calendar.startOfDay(for: date)
        let coins = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, habit.coins))
        let value = recordedValue ?? lookupValue(habit: habit, on: date, in: context)

        let desired: Int
        switch habit.type {
        case .negative:
            desired = value > 0 ? -coins : 0
        case .binary:
            desired = value > 0 ? coins : 0
        case .counter(let target):
            if target <= 0 {
                desired = max(0, Int(value.rounded())) * coins
            } else {
                desired = value >= target ? coins : 0
            }
        case .timer(let target):
            desired = value >= target ? coins : 0
        }

        let awarded = ledgerTotal(habitID: habit.id, day: day, in: context)
        let delta = desired - awarded
        guard delta != 0 else { return }

        let kind: String
        if case .negative = habit.type, delta < 0 {
            kind = "fail"
        } else if delta > 0 {
            kind = "earn"
        } else {
            kind = "undo"
        }

        context.insert(
            LedgerEntryRecord(
                amount: delta,
                kind: kind,
                label: habit.name,
                habitID: habit.id,
                day: day
            )
        )
    }

    public func balance(in context: ModelContext) -> Int {
        ledgerEntries(in: context).reduce(0) { $0 + $1.amount }
    }

    /// Net change on the logical day — earns, slips, claims, unclaims.
    public func todayNet(on date: Date = .now, in context: ModelContext) -> Int {
        let day = calendar.startOfDay(for: date)
        return ledgerEntries(in: context)
            .filter { calendar.isDate($0.day, inSameDayAs: day) }
            .reduce(0) { $0 + $1.amount }
    }

    public func isOutstanding(_ reward: RewardRecord, in context: ModelContext) -> Bool {
        reward.repeats || !hasRedemption(rewardID: reward.id, in: context)
    }

    @discardableResult
    public func redeem(
        _ reward: RewardRecord,
        on date: Date = .now,
        in context: ModelContext
    ) -> Bool {
        let current = balance(in: context)
        guard current >= reward.price else { return false }
        if !reward.repeats, hasRedemption(rewardID: reward.id, in: context) {
            return false
        }
        let day = calendar.startOfDay(for: date)
        context.insert(
            LedgerEntryRecord(
                amount: -reward.price,
                kind: "redeem",
                label: reward.name,
                rewardID: reward.id,
                day: day
            )
        )
        context.insert(
            RedemptionRecord(
                rewardID: reward.id,
                name: reward.name,
                icon: reward.icon,
                color: reward.color,
                price: reward.price
            )
        )
        return true
    }

    @discardableResult
    public func unclaim(
        _ redemption: RedemptionRecord,
        on date: Date = .now,
        in context: ModelContext
    ) -> Bool {
        let day = calendar.startOfDay(for: date)
        context.insert(
            LedgerEntryRecord(
                amount: redemption.price,
                kind: "unclaim",
                label: redemption.name,
                rewardID: redemption.rewardID,
                day: day
            )
        )
        context.delete(redemption)
        return true
    }

    private func lookupValue(habit: HabitRecord, on date: Date, in context: ModelContext) -> Double {
        if let value = habit.completions?.first(where: {
            calendar.isDate($0.date, inSameDayAs: date)
        })?.value {
            return value
        }
        return (try? context.fetch(FetchDescriptor<CompletionRecord>()))?
            .first { $0.habit?.id == habit.id && calendar.isDate($0.date, inSameDayAs: date) }?
            .value ?? 0
    }

    private func hasRedemption(rewardID: UUID, in context: ModelContext) -> Bool {
        let pool = (try? context.fetch(FetchDescriptor<RedemptionRecord>())) ?? []
        return pool.contains { $0.rewardID == rewardID }
    }

    private func ledgerEntries(in context: ModelContext) -> [LedgerEntryRecord] {
        (try? context.fetch(FetchDescriptor<LedgerEntryRecord>())) ?? []
    }

    private func ledgerTotal(habitID: UUID, day: Date, in context: ModelContext) -> Int {
        ledgerEntries(in: context)
            .filter { $0.habitID == habitID && calendar.isDate($0.day, inSameDayAs: day) }
            .reduce(0) { $0 + $1.amount }
    }
}
