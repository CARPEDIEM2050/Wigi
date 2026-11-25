import Foundation
import SwiftData

/// Keeps the coin ledger in line with a habit's completion on a given
/// day. Completing awards `habit.coins`; undoing reverses it; a
/// negative habit's slip subtracts the same amount.
@MainActor
public struct CoinBookkeeper {
    public let calendar: Calendar

    public init(calendar: Calendar = .current) {
        self.calendar = calendar
    }

    public func sync(habit: HabitRecord, on date: Date, in context: ModelContext) {
        let day = calendar.startOfDay(for: date)
        let coins = max(1, habit.coins)
        let value = habit.completions?.first(where: {
            calendar.isDate($0.date, inSameDayAs: date)
        })?.value ?? 0

        let desired: Int
        switch habit.type {
        case .negative:
            desired = value > 0 ? -coins : 0
        case .binary:
            desired = value > 0 ? coins : 0
        case .counter(let target):
            desired = value >= target ? coins : 0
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
        let entries = (try? context.fetch(FetchDescriptor<LedgerEntryRecord>())) ?? []
        return entries.reduce(0) { $0 + $1.amount }
    }

    @discardableResult
    public func redeem(_ reward: RewardRecord, in context: ModelContext) -> Bool {
        let current = balance(in: context)
        guard current >= reward.price else { return false }
        let day = calendar.startOfDay(for: .now)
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

    private func ledgerTotal(habitID: UUID, day: Date, in context: ModelContext) -> Int {
        let entries = (try? context.fetch(FetchDescriptor<LedgerEntryRecord>())) ?? []
        return entries
            .filter { $0.habitID == habitID && calendar.isDate($0.day, inSameDayAs: day) }
            .reduce(0) { $0 + $1.amount }
    }
}
