import SwiftUI
import KadoCore

/// Coin mark in the same voice as the streak flame: a small filled
/// symbol in a palette hue, meant to sit beside a count.
struct CoinMark: View {
    @Environment(\.habitTheme) private var habitTheme
    var size: CGFloat = 11
    var tint: Color? = nil

    var body: some View {
        Image(systemName: "centsign.circle.fill")
            .font(.system(size: size, weight: .semibold))
            .foregroundStyle(tint ?? HabitColor.orange.color(in: habitTheme))
            .accessibilityHidden(true)
    }
}

#Preview {
    HStack(spacing: 6) {
        CoinMark(size: 14)
        Text("128")
            .font(.title2.weight(.bold).monospacedDigit())
    }
    .padding()
}

#Preview("Dark") {
    HStack(spacing: 6) {
        CoinMark(size: 14)
        Text("128")
            .font(.title2.weight(.bold).monospacedDigit())
    }
    .padding()
    .preferredColorScheme(.dark)
}
