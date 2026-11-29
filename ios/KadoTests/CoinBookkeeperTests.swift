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

    @Test("Slipping an Avoid habit deducts its coin amount")
    func negativeSlipDeducts() throws {
        let habit = HabitRecord(name: "No sugar", frequency: .daily, type: .negative, coins: 8)
        context.insert(habit)
        try context.save()

        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == -8)
    }

    @Test("Clearing an Avoid slip refunds the deducted coins")
    func negativeSlipUndoRefunds() throws {
        let habit = HabitRecord(name: "No sugar", frequency: .daily, type: .negative, coins: 8)
        context.insert(habit)
        try context.save()

        let toggler = CompletionToggler(calendar: calendar)
        toggler.toggleToday(for: habit, on: day, in: context)
        toggler.toggleToday(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == 0)
    }

    @Test("An unlimited counter awards coins for every check-in")
    func unlimitedCounterAwardsPerTap() throws {
        let habit = HabitRecord(
            name: "Push-ups",
            frequency: .daily,
            type: .counter(target: 0),
            coins: 3
        )
        context.insert(habit)
        try context.save()

        let logger = CompletionLogger(calendar: calendar)
        logger.incrementCounter(for: habit, on: day, in: context)
        logger.incrementCounter(for: habit, on: day, in: context)
        logger.incrementCounter(for: habit, on: day, in: context)
        try context.save()

        #expect(CoinBookkeeper(calendar: calendar).balance(in: context) == 9)
    }

    @Test("Unclaiming a reward refunds its coins and leaves Redeem")
    func unclaimRefunds() throws {
        let habit = HabitRecord(name: "Run", frequency: .daily, type: .binary, coins: 10)
        context.insert(habit)
        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        let reward = RewardRecord(name: "Coffee", price: 8)
        context.insert(reward)
        try context.save()

        let book = CoinBookkeeper(calendar: calendar)
        #expect(book.redeem(reward, in: context))
        try context.save()
        #expect(!book.isOutstanding(reward, in: context))

        let pool = try context.fetch(FetchDescriptor<RedemptionRecord>())
        let claimed = try #require(pool.first)
        #expect(book.unclaim(claimed, in: context))
        try context.save()

        #expect(book.balance(in: context) == 10)
        #expect(book.isOutstanding(reward, in: context))
        #expect(try context.fetch(FetchDescriptor<RedemptionRecord>()).isEmpty)
    }

    @Test("A repeatable reward stays in Redeem after a claim")
    func repeatableStaysOutstanding() throws {
        let habit = HabitRecord(name: "Run", frequency: .daily, type: .binary, coins: 20)
        context.insert(habit)
        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        let reward = RewardRecord(name: "Coffee", price: 8, repeats: true)
        context.insert(reward)
        try context.save()

        let book = CoinBookkeeper(calendar: calendar)
        #expect(book.redeem(reward, in: context))
        try context.save()
        #expect(book.isOutstanding(reward, in: context))
        #expect(try context.fetch(FetchDescriptor<RedemptionRecord>()).count == 1)
        #expect(book.redeem(reward, in: context))
        try context.save()
        #expect(try context.fetch(FetchDescriptor<RedemptionRecord>()).count == 2)
    }

    @Test("Today net includes earns, slips and claims on that day")
    func todayNetSumsTheDay() throws {
        let habit = HabitRecord(name: "Run", frequency: .daily, type: .binary, coins: 10)
        context.insert(habit)
        CompletionToggler(calendar: calendar).toggleToday(for: habit, on: day, in: context)
        let reward = RewardRecord(name: "Snack", price: 4)
        context.insert(reward)
        try context.save()

        let book = CoinBookkeeper(calendar: calendar)
        #expect(book.redeem(reward, on: day, in: context))
        try context.save()
        #expect(book.todayNet(on: day, in: context) == 6)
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
