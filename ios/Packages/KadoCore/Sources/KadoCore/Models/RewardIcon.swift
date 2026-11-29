import Foundation

/// Curated emoji for rewards, separate from the habit SF Symbol set.
public enum RewardIcon {
    public static let `default` = "🎁"

    public static let curated: [String] = [
        "🎁", "☕️", "🍿", "🎬", "🎮", "🎧",
        "📚", "👟", "✈️", "🏖️", "🍕", "🍰",
        "🍦", "🍩", "🍔", "🍺", "🧴", "🛍️",
        "🧸", "🌸", "💎", "🎨", "🧩", "🌙",
        "⭐️", "🔥", "🎯", "🧁",
    ]

    /// SF Symbol names from the first reward picker round-trip to the
    /// default gift emoji so existing rows still render.
    public static func display(_ stored: String) -> String {
        let trimmed = stored.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return `default` }
        if trimmed.contains(".") { return `default` }
        if trimmed.allSatisfy({ $0.isASCII && ($0.isLetter || $0.isNumber) }) {
            return `default`
        }
        return trimmed
    }
}
