import Foundation
import SwiftData

/// Version 7 adds an optional description on rewards, shown on the
/// claim sheet and not in the grid.
public enum KadoSchemaV7: VersionedSchema {
    public static let versionIdentifier = Schema.Version(7, 0, 0)

    public static var models: [any PersistentModel.Type] {
        [
            HabitRecord.self,
            CompletionRecord.self,
            RewardRecord.self,
            LedgerEntryRecord.self,
            RedemptionRecord.self,
        ]
    }
}

public extension KadoSchemaV7 {
    @Model
    public final class HabitRecord {
        public var id: UUID = UUID()
        public var name: String = ""
        private var frequencyData: Data = Data()
        private var typeData: Data = Data()
        public var createdAt: Date = Date()
        public var archivedAt: Date?
        private var colorRaw: String = "blue"
        public var icon: String = "circle"
        public var remindersEnabled: Bool = false
        public var reminderHour: Int = 9
        public var reminderMinute: Int = 0
        public var sortOrder: Int = 0
        public var coins: Int = 4

        @Relationship(deleteRule: .cascade, inverse: \CompletionRecord.habit)
        public var completions: [CompletionRecord]? = []

        public init(
            id: UUID = UUID(),
            name: String = "",
            frequency: Frequency = .daily,
            type: HabitType = .binary,
            createdAt: Date = .now,
            archivedAt: Date? = nil,
            color: HabitColor = HabitColor.blue,
            icon: String = HabitIcon.default,
            remindersEnabled: Bool = false,
            reminderHour: Int = 9,
            reminderMinute: Int = 0,
            sortOrder: Int = 0,
            coins: Int = 4,
            completions: [CompletionRecord]? = []
        ) {
            self.id = id
            self.name = name
            self.frequencyData = Self.encode(frequency)
            self.typeData = Self.encode(type)
            self.createdAt = createdAt
            self.archivedAt = archivedAt
            self.colorRaw = color.rawValue
            self.icon = icon
            self.remindersEnabled = remindersEnabled
            self.reminderHour = reminderHour
            self.reminderMinute = reminderMinute
            self.sortOrder = sortOrder
            self.coins = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, coins))
            self.completions = completions
        }

        public var frequency: Frequency {
            get { Self.decode(frequencyData, fallback: .daily) }
            set { frequencyData = Self.encode(newValue) }
        }

        public var type: HabitType {
            get { Self.decode(typeData, fallback: .binary) }
            set { typeData = Self.encode(newValue) }
        }

        public var color: HabitColor {
            get { HabitColor(rawValue: colorRaw) ?? .blue }
            set { colorRaw = newValue.rawValue }
        }

        public var snapshot: Habit {
            Habit(
                id: id,
                name: name,
                frequency: frequency,
                type: type,
                createdAt: createdAt,
                archivedAt: archivedAt,
                color: color,
                icon: icon,
                remindersEnabled: remindersEnabled,
                reminderHour: reminderHour,
                reminderMinute: reminderMinute,
                sortOrder: sortOrder,
                coins: coins
            )
        }

        private static func encode<T: Encodable>(_ value: T) -> Data {
            try! JSONEncoder().encode(value)
        }

        private static func decode<T: Decodable>(_ data: Data, fallback: T) -> T {
            (try? JSONDecoder().decode(T.self, from: data)) ?? fallback
        }
    }

    @Model
    public final class CompletionRecord {
        public var id: UUID = UUID()
        public var date: Date = Date()
        public var value: Double = 1.0
        public var note: String?
        public var habit: HabitRecord?

        public init(
            id: UUID = UUID(),
            date: Date = .now,
            value: Double = 1.0,
            note: String? = nil,
            habit: HabitRecord? = nil
        ) {
            self.id = id
            self.date = date
            self.value = value
            self.note = note
            self.habit = habit
        }

        public var snapshot: Completion? {
            guard let habitID = habit?.id else { return nil }
            return Completion(
                id: id,
                habitID: habitID,
                date: date,
                value: value,
                note: note
            )
        }
    }

    @Model
    public final class RewardRecord {
        public var id: UUID = UUID()
        public var name: String = ""
        public var icon: String = "gift"
        private var colorRaw: String = "orange"
        public var price: Int = 10
        public var sortOrder: Int = 0
        public var repeats: Bool = false
        public var detail: String = ""

        public init(
            id: UUID = UUID(),
            name: String = "",
            icon: String = "gift",
            color: HabitColor = .orange,
            price: Int = 10,
            sortOrder: Int = 0,
            repeats: Bool = false,
            detail: String = ""
        ) {
            self.id = id
            self.name = name
            self.icon = icon
            self.colorRaw = color.rawValue
            self.price = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, price))
            self.sortOrder = sortOrder
            self.repeats = repeats
            self.detail = detail
        }

        public var color: HabitColor {
            get { HabitColor(rawValue: colorRaw) ?? .orange }
            set { colorRaw = newValue.rawValue }
        }
    }

    @Model
    public final class LedgerEntryRecord {
        public var id: UUID = UUID()
        public var at: Date = Date()
        public var amount: Int = 0
        public var kind: String = "earn"
        public var label: String = ""
        public var habitID: UUID?
        public var rewardID: UUID?
        public var day: Date = Date()

        public init(
            id: UUID = UUID(),
            at: Date = .now,
            amount: Int,
            kind: String,
            label: String,
            habitID: UUID? = nil,
            rewardID: UUID? = nil,
            day: Date
        ) {
            self.id = id
            self.at = at
            self.amount = amount
            self.kind = kind
            self.label = label
            self.habitID = habitID
            self.rewardID = rewardID
            self.day = day
        }
    }

    @Model
    public final class RedemptionRecord {
        public var id: UUID = UUID()
        public var rewardID: UUID = UUID()
        public var name: String = ""
        public var icon: String = "gift"
        private var colorRaw: String = "orange"
        public var price: Int = 0
        public var at: Date = Date()

        public init(
            id: UUID = UUID(),
            rewardID: UUID,
            name: String,
            icon: String,
            color: HabitColor,
            price: Int,
            at: Date = .now
        ) {
            self.id = id
            self.rewardID = rewardID
            self.name = name
            self.icon = icon
            self.colorRaw = color.rawValue
            self.price = price
            self.at = at
        }

        public var color: HabitColor {
            get { HabitColor(rawValue: colorRaw) ?? .orange }
            set { colorRaw = newValue.rawValue }
        }
    }
}

public typealias HabitRecord = KadoSchemaV7.HabitRecord
public typealias CompletionRecord = KadoSchemaV7.CompletionRecord
public typealias RewardRecord = KadoSchemaV7.RewardRecord
public typealias LedgerEntryRecord = KadoSchemaV7.LedgerEntryRecord
public typealias RedemptionRecord = KadoSchemaV7.RedemptionRecord
