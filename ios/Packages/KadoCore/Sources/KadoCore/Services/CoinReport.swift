import Foundation

/// One signed ledger line, stripped of SwiftData so reports can be
/// built in tests and in the UI from the same function.
public struct CoinLedgerEvent: Equatable, Sendable {
    public let day: Date
    public let amount: Int
    public let kind: String
    public let habitID: UUID?
    public let label: String

    public init(
        day: Date,
        amount: Int,
        kind: String = "",
        habitID: UUID? = nil,
        label: String = ""
    ) {
        self.day = day
        self.amount = amount
        self.kind = kind
        self.habitID = habitID
        self.label = label
    }
}

public struct CoinHabitInfo: Equatable, Sendable {
    public let id: UUID
    public let name: String
    public let icon: String
    public let color: HabitColor

    public init(id: UUID, name: String, icon: String, color: HabitColor) {
        self.id = id
        self.name = name
        self.icon = icon
        self.color = color
    }
}

public struct CoinRewardInfo: Equatable, Sendable {
    public let id: UUID
    public let name: String
    public let icon: String
    public let color: HabitColor
    public let price: Int

    public init(
        id: UUID = UUID(),
        name: String,
        icon: String,
        color: HabitColor,
        price: Int
    ) {
        self.id = id
        self.name = name
        self.icon = icon
        self.color = color
        self.price = price
    }
}

public struct CoinDayStat: Equatable, Sendable, Identifiable {
    public var id: Date { day }
    public let day: Date
    public let earned: Int
    public let spent: Int

    public var net: Int { earned - spent }

    public init(day: Date, earned: Int, spent: Int) {
        self.day = day
        self.earned = earned
        self.spent = spent
    }
}

public struct CoinHabitStat: Equatable, Sendable, Identifiable {
    public var id: UUID { habitID }
    public let habitID: UUID
    public let name: String
    public let icon: String
    public let color: HabitColor
    public let earned: Int
    public let spent: Int

    public var net: Int { earned - spent }

    public init(
        habitID: UUID,
        name: String,
        icon: String,
        color: HabitColor,
        earned: Int,
        spent: Int
    ) {
        self.habitID = habitID
        self.name = name
        self.icon = icon
        self.color = color
        self.earned = earned
        self.spent = spent
    }
}

/// One outstanding reward with how far the current balance is from
/// its price. `estimatedDays` is `nil` when recent habit net is not
/// positive, so a count would lie.
public struct CoinRewardStat: Equatable, Sendable, Identifiable {
    public let id: UUID
    public let name: String
    public let icon: String
    public let color: HabitColor
    public let price: Int
    public let shortfall: Int
    public let estimatedDays: Int?

    public init(
        id: UUID,
        name: String,
        icon: String,
        color: HabitColor,
        price: Int,
        shortfall: Int,
        estimatedDays: Int?
    ) {
        self.id = id
        self.name = name
        self.icon = icon
        self.color = color
        self.price = price
        self.shortfall = shortfall
        self.estimatedDays = estimatedDays
    }
}

public struct CoinReportSnapshot: Equatable, Sendable {
    public let earned: Int
    public let spent: Int
    public let net: Int
    public let days: [CoinDayStat]
    public let habits: [CoinHabitStat]
    public let rewards: [CoinRewardStat]

    public init(
        earned: Int,
        spent: Int,
        net: Int,
        days: [CoinDayStat],
        habits: [CoinHabitStat],
        rewards: [CoinRewardStat]
    ) {
        self.earned = earned
        self.spent = spent
        self.net = net
        self.days = days
        self.habits = habits
        self.rewards = rewards
    }
}

public enum CoinReportSpan: Hashable, Sendable {
    case thisWeek
    case last30Days
}

/// Builds the Rewards coin report from ledger events. Completing and
/// undoing a habit net as earned; slips and claims count as spent.
public enum CoinReport {
    public static func days(
        for span: CoinReportSpan,
        today: Date,
        calendar: Calendar
    ) -> [Date] {
        let todayStart = calendar.startOfDay(for: today)
        switch span {
        case .thisWeek:
            return currentWeek(containing: todayStart, calendar: calendar)
        case .last30Days:
            return (0..<30).compactMap { offset in
                calendar.date(byAdding: .day, value: offset - 29, to: todayStart)
            }.map { calendar.startOfDay(for: $0) }
        }
    }

    public static func build(
        events: [CoinLedgerEvent],
        habits: [CoinHabitInfo],
        outstandingRewards: [CoinRewardInfo],
        balance: Int,
        days: [Date],
        today: Date,
        calendar: Calendar
    ) -> CoinReportSnapshot {
        let dayStarts = days.map { calendar.startOfDay(for: $0) }
        let inRange = Set(dayStarts)
        let knownIDs = Set(habits.map(\.id))
        // Drop ledger lines for deleted habits. Archived habits are
        // still in `habits` and stay. Reward redeem/unclaim has no
        // habitID and still counts as spent.
        let live = events.filter { event in
            guard let id = event.habitID else { return true }
            return knownIDs.contains(id)
        }
        let ranged = live.filter { inRange.contains(calendar.startOfDay(for: $0.day)) }

        var dayBuckets: [Date: CoinBuckets] = [:]
        var habitBuckets: [UUID: CoinBuckets] = [:]
        for event in ranged {
            let day = calendar.startOfDay(for: event.day)
            dayBuckets[day, default: CoinBuckets()].add(event)
            if let id = event.habitID {
                habitBuckets[id, default: CoinBuckets()].add(event)
            }
        }

        let dayStats = dayStarts.map { day -> CoinDayStat in
            var bucket = dayBuckets[day] ?? CoinBuckets()
            bucket.normalize()
            return CoinDayStat(day: day, earned: bucket.earned, spent: bucket.spent)
        }
        let earned = dayStats.reduce(0) { $0 + $1.earned }
        let spent = dayStats.reduce(0) { $0 + $1.spent }

        let habitByID = Dictionary(uniqueKeysWithValues: habits.map { ($0.id, $0) })
        let habitStats = habitBuckets.keys
            .compactMap { id -> CoinHabitStat? in
                guard let info = habitByID[id] else { return nil }
                var bucket = habitBuckets[id] ?? CoinBuckets()
                bucket.normalize()
                guard bucket.earned != 0 || bucket.spent != 0 else { return nil }
                return CoinHabitStat(
                    habitID: id,
                    name: info.name,
                    icon: info.icon,
                    color: info.color,
                    earned: bucket.earned,
                    spent: bucket.spent
                )
            }
            .sorted {
                if $0.net != $1.net { return $0.net > $1.net }
                return $0.name.localizedStandardCompare($1.name) == .orderedAscending
            }

        return CoinReportSnapshot(
            earned: earned,
            spent: spent,
            net: earned - spent,
            days: dayStats,
            habits: habitStats,
            rewards: rewardStats(
                events: live,
                outstandingRewards: outstandingRewards,
                balance: balance,
                today: today,
                calendar: calendar
            )
        )
    }

    /// Habit-only net over the last seven calendar days, including
    /// empty ones, so a bursty week does not invent a fast runway.
    public static func dailyHabitRate(
        events: [CoinLedgerEvent],
        today: Date,
        calendar: Calendar
    ) -> Double {
        let todayStart = calendar.startOfDay(for: today)
        let window: Set<Date> = Set((0..<7).compactMap { offset in
            calendar.date(byAdding: .day, value: -offset, to: todayStart)
        }.map { calendar.startOfDay(for: $0) })
        let total = events.reduce(0) { sum, event in
            guard event.habitID != nil else { return sum }
            guard window.contains(calendar.startOfDay(for: event.day)) else { return sum }
            return sum + event.amount
        }
        return Double(total) / 7.0
    }

    private static func rewardStats(
        events: [CoinLedgerEvent],
        outstandingRewards: [CoinRewardInfo],
        balance: Int,
        today: Date,
        calendar: Calendar
    ) -> [CoinRewardStat] {
        let rate = dailyHabitRate(events: events, today: today, calendar: calendar)
        return outstandingRewards.map { reward in
            let shortfall = max(0, reward.price - balance)
            let estimated: Int?
            if shortfall == 0 {
                estimated = 0
            } else if rate > 0 {
                estimated = Int((Double(shortfall) / rate).rounded(.up))
            } else {
                estimated = nil
            }
            return CoinRewardStat(
                id: reward.id,
                name: reward.name,
                icon: reward.icon,
                color: reward.color,
                price: reward.price,
                shortfall: shortfall,
                estimatedDays: estimated
            )
        }
    }

    private static func currentWeek(containing today: Date, calendar: Calendar) -> [Date] {
        let weekday = calendar.component(.weekday, from: today)
        let offset = (weekday - calendar.firstWeekday + 7) % 7
        guard let start = calendar.date(byAdding: .day, value: -offset, to: today) else {
            return []
        }
        return (0..<7).compactMap { calendar.date(byAdding: .day, value: $0, to: start) }
            .map { calendar.startOfDay(for: $0) }
    }
}

/// Completing and undoing net as earned. Slips and claims are spent.
/// An unknown kind falls back to the sign of the amount.
private struct CoinBuckets {
    var earned: Int = 0
    var spent: Int = 0

    mutating func add(_ event: CoinLedgerEvent) {
        switch event.kind {
        case "earn", "undo":
            earned += event.amount
        case "fail", "redeem":
            spent += -event.amount
        case "unclaim":
            spent -= event.amount
        default:
            if event.amount > 0 {
                earned += event.amount
            } else if event.amount < 0 {
                spent += -event.amount
            }
        }
    }

    mutating func normalize() {
        if earned < 0 {
            spent += -earned
            earned = 0
        }
        if spent < 0 {
            earned += -spent
            spent = 0
        }
    }
}
