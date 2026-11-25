import SwiftData
import SwiftUI
import KadoCore

/// Rewards tab. Same paper/list language as Today and Settings:
/// grouped lists, Kadō colors, no extra chrome.
struct RewardsView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.habitTheme) private var habitTheme
    @Query(sort: \RewardRecord.sortOrder) private var rewards: [RewardRecord]
    @Query(sort: \LedgerEntryRecord.at, order: .reverse) private var ledger: [LedgerEntryRecord]
    @Query(sort: \RedemptionRecord.at, order: .reverse) private var pool: [RedemptionRecord]

    @State private var showingNew = false
    @State private var editing: RewardRecord?
    @State private var toast: String?

    private var balance: Int {
        ledger.reduce(0) { $0 + $1.amount }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    LabeledContent(String(localized: "Balance"), value: "\(balance)")
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    if rewards.isEmpty {
                        Text(String(localized: "No rewards yet"))
                            .foregroundStyle(Color.kadoForegroundSecondary)
                    } else {
                        ForEach(rewards) { reward in
                            rewardRow(reward)
                                .swipeActions {
                                    Button(String(localized: "Edit")) { editing = reward }
                                    Button(String(localized: "Delete"), role: .destructive) {
                                        modelContext.delete(reward)
                                        try? modelContext.save()
                                    }
                                }
                        }
                    }
                } header: {
                    Text("Redeem")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }

                Section {
                    if pool.isEmpty {
                        Text(String(localized: "Claimed rewards land here."))
                            .foregroundStyle(Color.kadoForegroundSecondary)
                    } else {
                        ForEach(pool) { item in
                            HStack {
                                Image(systemName: item.icon)
                                    .foregroundStyle(item.color.color(in: habitTheme))
                                VStack(alignment: .leading) {
                                    Text(item.name)
                                    Text(item.at, style: .date)
                                        .font(.caption)
                                        .foregroundStyle(Color.kadoForegroundSecondary)
                                }
                                Spacer()
                                Text("−\(item.price)")
                                    .font(.body.monospacedDigit())
                            }
                        }
                    }
                } header: {
                    Text("Claimed")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }

                Section {
                    if ledger.isEmpty {
                        Text("—")
                            .foregroundStyle(Color.kadoForegroundSecondary)
                    } else {
                        ForEach(Array(ledger.prefix(40))) { entry in
                            HStack {
                                Text(entry.label)
                                Spacer()
                                Text(entry.amount > 0 ? "+\(entry.amount)" : "\(entry.amount)")
                                    .font(.body.monospacedDigit())
                                    .foregroundStyle(entry.amount > 0 ? Color.kadoAccent : Color.kadoForeground)
                            }
                        }
                    }
                } header: {
                    Text("Ledger")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle(String(localized: "Rewards"))
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showingNew = true
                    } label: {
                        Image(systemName: "plus")
                    }
                    .accessibilityLabel(String(localized: "New reward"))
                }
            }
            .sheet(isPresented: $showingNew) {
                RewardFormView()
            }
            .sheet(item: $editing) { reward in
                RewardFormView(editing: reward)
            }
            .alert(toast ?? "", isPresented: Binding(
                get: { toast != nil },
                set: { if !$0 { toast = nil } }
            )) {
                Button("OK", role: .cancel) { toast = nil }
            }
        }
    }

    private func rewardRow(_ reward: RewardRecord) -> some View {
        HStack {
            Image(systemName: reward.icon)
                .foregroundStyle(reward.color.color(in: habitTheme))
            VStack(alignment: .leading) {
                Text(reward.name)
                Text(String(localized: "\(reward.price) coins"))
                    .font(.caption)
                    .foregroundStyle(Color.kadoForegroundSecondary)
            }
            Spacer()
            Button(String(localized: "Claim")) {
                let ok = CoinBookkeeper().redeem(reward, in: modelContext)
                if ok {
                    try? modelContext.save()
                } else {
                    toast = String(localized: "Not enough coins")
                }
            }
            .disabled(balance < reward.price)
        }
    }
}

#Preview {
    RewardsView()
        .modelContainer(PreviewContainer.shared)
}

#Preview("Dark") {
    RewardsView()
        .modelContainer(PreviewContainer.shared)
        .preferredColorScheme(.dark)
}
