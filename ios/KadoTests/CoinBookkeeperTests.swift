import Testing
import Foundation
import SwiftData
@testable import Kado
import KadoCore

@Suite("CoinBookkeeper")
@MainActor
struct CoinBookkeeperTests {
    let container: ModelContainer
    let calendar = TestCalendar.utc
    let day = TestCalendar.day(0)

    init() throws {
        container = try ModelContainer(
            for: HabitRecord.self, CompletionRecord.self, RewardRecord.self, LedgerEntryRecord.self, RedemptionRecord.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
    }

    private var context: ModelContext { container.mainContext }

    @Test("Completing a binary habit awards its coin amount")
    func completeAwardsCoins() throws {
        let habit = HabitRecord(name: "Meditate", frequency: .daily, type: .binary, coins: 7)
        context.insert(habit)
        try context.save()

        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == 7)
    }

    @Test("Undoing a completion reverses the coins")
    func undoReversesCoins() throws {
        let habit = HabitRecord(name: "Meditate", frequency: .daily, type: .binary, coins: 4)
        context.insert(habit)
        try context.save()

        let toggler = CompletionToggler(calendar: calendar)
        toggler.toggleToday(for: habit, on: day, in: context)
        toggler.toggleToday(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == 0)
    }

    @Test("Redeeming a reward spends coins and lands in the claimed pool")
    func redeemSpendsAndPools() throws {
        let habit = HabitRecord(name: "Run", frequency: .daily, type: .binary, coins: 10)
        context.insert(habit)
        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        let reward = RewardRecord(name: "Coffee", price: 8)
        context.insert(reward)
        try context.save()

        let book = CoinBookkeeper(calendar: calendar)
        #expect(book.redeem(reward, in: context))
        try context.save()

        #expect(book.balance(in: context) == 2)
        let pool = try context.fetch(FetchDescriptor<RedemptionRecord>())
        #expect(pool.count == 1)
        #expect(pool.first?.name == "Coffee")
        #expect(pool.first?.price == 8)
    }

    @Test("Redeem fails when the balance is too small")
    func redeemRejectsShortBalance() throws {
        let reward = RewardRecord(name: "Trip", price: 50)
        context.insert(reward)
        try context.save()

        let book = CoinBookkeeper(calendar: calendar)
        #expect(!book.redeem(reward, in: context))
        #expect(book.balance(in: context) == 0)
        #expect(try context.fetch(FetchDescriptor<RedemptionRecord>()).isEmpty)
    }

    @Test("A custom coin amount is not snapped to 1/4/8/16")
    func customCoinAmount() throws {
        let habit = HabitRecord(name: "Read", frequency: .daily, type: .binary, coins: 13)
        context.insert(habit)
        try context.save()

        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == 13)
    }
}
