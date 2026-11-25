import SwiftUI
import KadoCore

struct SupportSection: View {
    var body: some View {
        Section {
            VStack(alignment: .leading, spacing: 4) {
                Text("Personal Kadō fork")
                Text("Based on Kadō (MIT, Sébastien Castiel). Sideload with a free Apple ID; refresh with SideStore before the 7-day profile expires.")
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
