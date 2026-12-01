import SwiftUI
import KadoCore

/// Categorised emoji grid, in the same fill language as
/// `HabitIconPicker`. Tabs follow the system keyboard: smileys, food,
/// travel, activities, objects, nature, symbols. Flags and skin-tone
/// variants stay out.
struct RewardEmojiPicker: View {
    @Environment(\.habitTheme) private var habitTheme
    @Binding var selection: String
    var tint: HabitColor

    @State private var categoryID: String = RewardIcon.categories[0].id

    private let columns = Array(
        repeating: GridItem(.flexible(minimum: 32), spacing: 8),
        count: 6
    )

    private var category: RewardIcon.Category {
        RewardIcon.categories.first { $0.id == categoryID }
            ?? RewardIcon.categories[0]
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(RewardIcon.categories) { item in
                        Button {
                            categoryID = item.id
                        } label: {
                            Text(title(for: item))
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .foregroundStyle(
                                    categoryID == item.id
                                        ? Color.kadoBackground
                                        : Color.kadoForeground
                                )
                                .background(
                                    Capsule(style: .continuous)
                                        .fill(categoryID == item.id
                                            ? Color.kadoSage
                                            : Color.kadoHairline)
                                )
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(categoryID == item.id ? [.isSelected] : [])
                    }
                }
            }

            LazyVGrid(columns: columns, spacing: 8) {
                ForEach(category.emoji, id: \.self) { emoji in
                    Button {
                        selection = emoji
                    } label: {
                        Text(emoji)
                            .font(.title3)
                            .frame(maxWidth: .infinity)
                            .frame(height: 40)
                            .background {
                                RoundedRectangle(cornerRadius: 8, style: .continuous)
                                    .fill(selection == emoji
                                        ? tint.color(in: habitTheme)
                                        : Color.kadoHairline)
                            }
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(emoji)
                    .accessibilityAddTraits(selection == emoji ? [.isSelected] : [])
                }
            }
        }
        .onAppear {
            if let match = RewardIcon.category(containing: selection) {
                categoryID = match.id
            }
        }
    }

    private func title(for category: RewardIcon.Category) -> String {
        switch category.id {
        case "smileys": String(localized: "Smileys")
        case "people": String(localized: "People")
        case "food": String(localized: "Food & Drink")
        case "travel": String(localized: "Travel")
        case "activities": String(localized: "Activities")
        case "objects": String(localized: "Objects")
        case "nature": String(localized: "Nature")
        case "symbols": String(localized: "Symbols")
        default: category.id
        }
    }
}

#Preview("Picker") {
    @Previewable @State var emoji = RewardIcon.default
    return Form {
        Section("Icon") {
            RewardEmojiPicker(selection: $emoji, tint: .orange)
        }
    }
}

#Preview("Dark") {
    @Previewable @State var emoji = RewardIcon.default
    return Form {
        Section("Icon") {
            RewardEmojiPicker(selection: $emoji, tint: .orange)
        }
    }
    .preferredColorScheme(.dark)
}
