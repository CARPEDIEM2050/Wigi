import SwiftUI

/// One cell in the Overview matrix. Four looks only: complete, partial,
/// incomplete, and future. Off-schedule logs use the same ramp as a
/// scheduled day so a bonus check-in reads as done or partial, not as
/// a hollow extra shape.
public struct MatrixCell: View {
    public let state: DayCell
    public let color: HabitColor
    public var size: CGFloat = 32

    @Environment(\.habitTheme) private var habitTheme

    public init(state: DayCell, color: HabitColor, size: CGFloat = 32) {
        self.state = state
        self.color = color
        self.size = size
    }

    public var body: some View {
        RoundedRectangle(cornerRadius: 6, style: .continuous)
            .fill(fill)
            .frame(width: size, height: size)
    }

    private var fill: Color {
        switch state {
        case .future, .notDue, .beforeStart:
            Color.kadoBackgroundSecondary
        case .scored(let value), .offSchedule(let value):
            if value <= 0 {
                Color.kadoBackgroundSecondary
            } else {
                color.tint(state.colorOpacity ?? 0.2, in: habitTheme)
            }
        }
    }
}

#Preview("Cell states") {
    VStack(alignment: .leading, spacing: 8) {
        ForEach(HabitColor.allCases, id: \.self) { color in
            HStack(spacing: 4) {
                Text(color.rawValue.capitalized)
                    .font(.caption.monospaced())
                    .frame(width: 60, alignment: .leading)
                MatrixCell(state: .future, color: color)
                MatrixCell(state: .notDue, color: color)
                ForEach([0.1, 0.5, 1.0], id: \.self) { s in
                    MatrixCell(state: .scored(s), color: color)
                }
                ForEach([0.0, 0.5, 1.0], id: \.self) { s in
                    MatrixCell(state: .offSchedule(s), color: color)
                }
            }
        }
    }
    .padding()
}

#Preview("Dark") {
    VStack(alignment: .leading, spacing: 8) {
        ForEach(HabitColor.allCases, id: \.self) { color in
            HStack(spacing: 4) {
                Text(color.rawValue.capitalized)
                    .font(.caption.monospaced())
                    .frame(width: 60, alignment: .leading)
                MatrixCell(state: .future, color: color)
                MatrixCell(state: .notDue, color: color)
                ForEach([0.1, 0.5, 1.0], id: \.self) { s in
                    MatrixCell(state: .scored(s), color: color)
                }
                ForEach([0.0, 0.5, 1.0], id: \.self) { s in
                    MatrixCell(state: .offSchedule(s), color: color)
                }
            }
        }
    }
    .padding()
    .preferredColorScheme(.dark)
}
