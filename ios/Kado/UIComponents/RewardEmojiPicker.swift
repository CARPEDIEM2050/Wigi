import SwiftUI
import KadoCore

/// Grid of gift-themed emoji, matching the habit icon picker layout
/// so New Reward still reads as a Kadō form.
struct RewardEmojiPicker: View {
    @Binding var selection: String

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
                                .fill(selection == emoji ? Color.kadoAccentTint : Color.kadoHairline)
                        }
                        .overlay {
                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                .strokeBorder(
                                    selection == emoji ? Color.kadoAccent : Color.clear,
                                    lineWidth: 1.5
                                )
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
            RewardEmojiPicker(selection: $emoji)
        }
    }
}
