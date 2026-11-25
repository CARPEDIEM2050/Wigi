import SwiftUI
import KadoCore

/// This sideload fork keeps data on-device. CloudKit / App Groups are
/// stripped so a free Apple ID can sign the app.
struct SyncStatusSection: View {
    var body: some View {
        Section {
            HStack(spacing: 12) {
                Image(systemName: "iphone")
                    .font(.title3)
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .frame(width: 28)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text("On this iPhone")
                        .font(.body)
                        .foregroundStyle(.primary)
                    Text("Habits, coins and rewards stay on this device. iCloud is off so a free Apple ID can install the app.")
                        .font(.footnote)
                        .foregroundStyle(Color.kadoForegroundSecondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(.vertical, 2)
            .accessibilityElement(children: .combine)
        } header: {
            Text("Data")
                .foregroundStyle(Color.kadoForegroundSecondary)
        }
        .listRowBackground(Color.kadoBackgroundSecondary)
    }
}

#Preview {
    NavigationStack {
        Form {
            SyncStatusSection()
        }
        .navigationTitle("Settings")
    }
}

#Preview("Dark") {
    NavigationStack {
        Form {
            SyncStatusSection()
        }
        .navigationTitle("Settings")
    }
    .preferredColorScheme(.dark)
}
