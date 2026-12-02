import Testing
import Foundation
import KadoCore

@Suite("CoinReport")
struct CoinReportTests {
    private let calendar = TestCalendar.utc
    private var today: Date { TestCalendar.day(0) }

    @Test("Empty ledger is zeros and no habits")
    func empty() {
        let days = CoinReport.days(for: .thisWeek, today: today, calendar: calendar)
        let report = CoinReport.build(
            events: [],
            habits: [],
            outstandingRewards: [],
            balance: 0,
            days: days,
            today: today,
            calendar: calendar
        )
        #expect(days.count == 7)
        #expect(report.earned == 0)
        #expect(report.spent == 0)
        #expect(report.net == 0)
        #expect(report.habits.isEmpty)
        #expect(report.rewards.isEmpty)
        #expect(report.days.allSatisfy { $0.net == 0 })
    }

    @Test("Earn and redeem on the same day split earned vs spent")
    func earnAndSpend() {
        let habitID = UUID()
        let events = [
            CoinLedgerEvent(day: today, amount: 10, kind: "earn", habitID: habitID, label: "Run"),
            CoinLedgerEvent(day: today, amount: -6, kind: "redeem", label: "Coffee"),
        ]
        let days = [calendar.startOfDay(for: today)]
        let report = CoinReport.build(
            events: events,
            habits: [CoinHabitInfo(id: habitID, name: "Run", icon: "figure.run", color: .blue)],
            outstandingRewards: [],
            balance: 4,
            days: days,
            today: today,
            calendar: calendar
        )
        #expect(report.earned == 10)
        #expect(report.spent == 6)
        #expect(report.net == 4)
        #expect(report.days[0].earned == 10)
        #expect(report.days[0].spent == 6)
        #expect(report.habits.count == 1)
        #expect(report.habits[0].net == 10)
    }

    @Test("Avoid slips count as spent on the habit")
    func avoidSlip() {
        let habitID = UUID()
        let events = [
            CoinLedgerEvent(day: today, amount: -8, kind: "fail", habitID: habitID, label: "Soda"),
        ]
        let report = CoinReport.build(
            events: events,
            habits: [CoinHabitInfo(id: habitID, name: "Soda", icon: "cup.and.saucer.fill", color: .red)],
            outstandingRewards: [],
            balance: 0,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.earned == 0)
        #expect(report.spent == 8)
        #expect(report.habits[0].spent == 8)
        #expect(report.habits[0].net == -8)
    }

    @Test("Last-30-days span is 30 consecutive days ending today")
    func thirtyDays() {
        let days = CoinReport.days(for: .last30Days, today: today, calendar: calendar)
        #expect(days.count == 30)
        #expect(calendar.isDate(days.last!, inSameDayAs: today))
        #expect(calendar.isDate(days.first!, inSameDayAs: TestCalendar.day(-29)))
    }

    @Test("Every outstanding reward gets a shortfall and a ceiled estimate")
    func rewardEstimates() {
        let habitID = UUID()
        // 14 coins over the last 7 days → 2/day. Cake shortfall 5 → 3 days.
        let events = (0..<7).map { offset in
            CoinLedgerEvent(day: TestCalendar.day(-offset), amount: 2, habitID: habitID, label: "Run")
        }
        let tea = UUID()
        let cake = UUID()
        let report = CoinReport.build(
            events: events,
            habits: [CoinHabitInfo(id: habitID, name: "Run", icon: "figure.run", color: .blue)],
            outstandingRewards: [
                CoinRewardInfo(id: tea, name: "Tea", icon: "🍵", color: .green, price: 4),
                CoinRewardInfo(id: cake, name: "Cake", icon: "🍰", color: .orange, price: 19),
            ],
            balance: 14,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.rewards.map(\.name) == ["Tea", "Cake"])
        #expect(report.rewards[0].shortfall == 0)
        #expect(report.rewards[0].estimatedDays == 0)
        #expect(report.rewards[1].shortfall == 5)
        #expect(report.rewards[1].estimatedDays == 3)
    }

    @Test("Affordable rewards report zero days")
    func rewardReady() {
        let report = CoinReport.build(
            events: [],
            habits: [],
            outstandingRewards: [
                CoinRewardInfo(name: "Tea", icon: "🍵", color: .green, price: 4),
            ],
            balance: 10,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.rewards[0].name == "Tea")
        #expect(report.rewards[0].shortfall == 0)
        #expect(report.rewards[0].estimatedDays == 0)
    }

    @Test("Non-positive habit rate leaves estimated days nil")
    func rewardUnknown() {
        let report = CoinReport.build(
            events: [],
            habits: [],
            outstandingRewards: [
                CoinRewardInfo(name: "Tea", icon: "🍵", color: .green, price: 20),
            ],
            balance: 0,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.rewards[0].estimatedDays == nil)
        #expect(report.rewards[0].shortfall == 20)
    }

    @Test("Habits sort by net descending")
    func habitSort() {
        let slow = UUID()
        let fast = UUID()
        let report = CoinReport.build(
            events: [
                CoinLedgerEvent(day: today, amount: 3, habitID: slow, label: "Walk"),
                CoinLedgerEvent(day: today, amount: 8, habitID: fast, label: "Run"),
            ],
            habits: [
                CoinHabitInfo(id: slow, name: "Walk", icon: "figure.walk", color: .blue),
                CoinHabitInfo(id: fast, name: "Run", icon: "figure.run", color: .orange),
            ],
            outstandingRewards: [],
            balance: 11,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.habits.map(\.name) == ["Run", "Walk"])
    }

    @Test("Redeem without a habit is spent and stays off the habit list")
    func redeemIsNotAHabit() {
        let habitID = UUID()
        let report = CoinReport.build(
            events: [
                CoinLedgerEvent(day: today, amount: 10, habitID: habitID, label: "Run"),
                CoinLedgerEvent(day: today, amount: -6, label: "Coffee"),
            ],
            habits: [CoinHabitInfo(id: habitID, name: "Run", icon: "figure.run", color: .blue)],
            outstandingRewards: [],
            balance: 4,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.spent == 6)
        #expect(report.habits.map(\.name) == ["Run"])
    }

    @Test("Deleted habits are omitted; archived ones still listed")
    func deletedHiddenArchivedKept() {
        let live = UUID()
        let archived = UUID()
        let deleted = UUID()
        let report = CoinReport.build(
            events: [
                CoinLedgerEvent(day: today, amount: 4, habitID: live, label: "Run"),
                CoinLedgerEvent(day: today, amount: 6, habitID: archived, label: "Read"),
                CoinLedgerEvent(day: today, amount: 8, habitID: deleted, label: "test"),
            ],
            habits: [
                CoinHabitInfo(id: live, name: "Run", icon: "figure.run", color: .blue),
                CoinHabitInfo(id: archived, name: "Read", icon: "book.fill", color: .purple),
            ],
            outstandingRewards: [],
            balance: 18,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.habits.map(\.name) == ["Read", "Run"])
        #expect(!report.habits.contains { $0.name == "test" })
        #expect(report.earned == 10)
        #expect(report.net == 10)
    }

    @Test("Undoing a check-in cancels earned coins instead of counting as spent")
    func undoIsNotSpent() {
        let habitID = UUID()
        let report = CoinReport.build(
            events: [
                CoinLedgerEvent(day: today, amount: 20, kind: "earn", habitID: habitID, label: "Behave"),
                CoinLedgerEvent(day: today, amount: -20, kind: "undo", habitID: habitID, label: "Behave"),
                CoinLedgerEvent(day: today, amount: 20, kind: "earn", habitID: habitID, label: "Behave"),
            ],
            habits: [CoinHabitInfo(id: habitID, name: "Behave", icon: "hand.thumbsup.fill", color: .red)],
            outstandingRewards: [],
            balance: 20,
            days: [calendar.startOfDay(for: today)],
            today: today,
            calendar: calendar
        )
        #expect(report.earned == 20)
        #expect(report.spent == 0)
        #expect(report.net == 20)
        #expect(report.habits[0].earned == 20)
        #expect(report.habits[0].spent == 0)
    }
}
