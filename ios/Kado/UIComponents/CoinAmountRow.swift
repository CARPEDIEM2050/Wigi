import SwiftUI
import KadoCore

/// One compact coin editor: minus, a typed number, plus. The previous
/// stepper + extra "total" field showed the same value twice.
struct CoinAmountRow: View {
    @Binding var value: Int
    var range: ClosedRange<Int> = CoinLimits.minAmount...CoinLimits.maxAmount

    @State private var text: String = ""
    @FocusState private var focused: Bool

    var body: some View {
        HStack(spacing: 12) {
            stepButton(systemImage: "minus", enabled: value > range.lowerBound) {
                value = max(range.lowerBound, value - 1)
                syncText()
            }
            TextField(String(localized: "Coins"), text: $text)
                .keyboardType(.numberPad)
                .multilineTextAlignment(.center)
                .font(.body.monospacedDigit())
                .focused($focused)
                .frame(minWidth: 64)
                .onChange(of: text) { _, new in
                    commit(new)
                }
                .onChange(of: focused) { _, isFocused in
                    if !isFocused { commit(text); syncText() }
                }
            stepButton(systemImage: "plus", enabled: value < range.upperBound) {
                value = min(range.upperBound, value + 1)
                syncText()
            }
        }
        .onAppear { syncText() }
        .onChange(of: value) { _, _ in
            if !focused { syncText() }
        }
    }

    private func stepButton(
        systemImage: String,
        enabled: Bool,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.body.weight(.semibold))
                .frame(width: 28, height: 28)
                .foregroundStyle(enabled ? Color.kadoForeground : Color.kadoForegroundSecondary)
                .background(Circle().fill(Color.kadoHairline))
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
        .accessibilityLabel(systemImage == "plus"
            ? String(localized: "Increase")
            : String(localized: "Decrease"))
    }

    private func commit(_ raw: String) {
        let digits = raw.filter(\.isWholeNumber)
        guard let parsed = Int(digits) else { return }
        value = min(range.upperBound, max(range.lowerBound, parsed))
    }

    private func syncText() {
        text = String(value)
    }
}
