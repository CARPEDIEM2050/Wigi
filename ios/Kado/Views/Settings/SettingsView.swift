import SwiftUI
import KadoCore

/// The Settings tab. This sideload fork keeps data on-device; the
/// first card says so instead of advertising iCloud.
struct SettingsView: View {
    var body: some View {
        NavigationStack {
            Form {
                SyncStatusSection()
                DayStartSection()
                WeekStartSection()
                AppearanceSection()
                NotificationsSection()
                ArchivedSection()
                BackupSection()
                SupportSection()
                DevModeSection()
                wordmarkFooter
            }
            .scrollContentBackground(.hidden)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .principal) {
                    Text("Settings")
                        .kadoInlineTitle()
                }
            }
        }
    }

    /// Decorative wordmark at the bottom of Settings.
    private var wordmarkFooter: some View {
        Section {
            EmptyView()
        } footer: {
            Text(verbatim: "WIGI")
                .font(.system(size: 13, design: .serif))
                .tracking(2.0)
                .foregroundStyle(Color.kadoForegroundTertiary)
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.vertical, 24)
                .accessibilityLabel("WIGI")
        }
        .listRowBackground(Color.clear)
    }
}

#Preview("Available") {
    SettingsView()
        .environment(\.cloudAccountStatus, MockCloudAccountStatusObserver(status: .available))
}

#Preview("Not signed in") {
    SettingsView()
        .environment(\.cloudAccountStatus, MockCloudAccountStatusObserver(status: .noAccount))
}

#Preview("Dark") {
    SettingsView()
        .preferredColorScheme(.dark)
}
