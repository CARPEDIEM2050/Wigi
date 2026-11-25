import SwiftUI
import KadoCore

struct SupportSection: View {
    var body: some View {
        Section {
            VStack(alignment: .leading, spacing: 4) {
                Text("WIGI")
                Text("Habit tracker based on Kadō (MIT, Sébastien Castiel). Data stays on this iPhone. Refresh with SideStore before 7 days.")
                    .font(.footnote)
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(.vertical, 2)
        } header: {
            Text("About")
                .foregroundStyle(Color.kadoForegroundSecondary)
        }
        .listRowBackground(Color.kadoBackgroundSecondary)
    }
}

#Preview {
    Form {
        SupportSection()
    }
}

#Preview("Dark") {
    Form {
        SupportSection()
    }
    .preferredColorScheme(.dark)
}
