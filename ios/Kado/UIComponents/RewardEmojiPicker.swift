import SwiftUI
import KadoCore

/// Grid of gift-themed emoji. The selected cell fills with the reward
/// color, the same way `HabitIconPicker` fills with the habit color.
struct RewardEmojiPicker: View {
    @Environment(\.habitTheme) private var habitTheme
    @Binding var selection: String
    var tint: HabitColor

    private let columns = Array(
        repeating: GridItem(.flexible(minimum: 36), spacing: 10),
        count: 5
    )

    var body: some View {
        LazyVGrid(columns: columns, spacing: 10) {
            ForEach(RewardIcon.curated, id: \.self) { emoji in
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
}

#Preview("Picker") {
    @Previewable @State var emoji = RewardIcon.default
    return Form {
        Section("Icon") {
            RewardEmojiPicker(selection: $emoji, tint: .orange)
        }
    }
}
