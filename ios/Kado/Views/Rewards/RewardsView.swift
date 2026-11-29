import SwiftData
import SwiftUI
import KadoCore

/// Rewards tab. Paper/list language as Today: grouped lists, Kadō
/// colors, Redeem / Claimed as tabs rather than stacked sections.
struct RewardsView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.habitTheme) private var habitTheme
    @Query(sort: \RewardRecord.sortOrder) private var rewards: [RewardRecord]
    @Query(sort: \LedgerEntryRecord.at, order: .reverse) private var ledger: [LedgerEntryRecord]
    @Query(sort: \RedemptionRecord.at, order: .reverse) private var pool: [RedemptionRecord]

    private enum Pane: Hashable {
        case redeem, claimed
    }

    @State private var pane: Pane = .redeem
    @State private var showingNew = false
    @State private var editing: RewardRecord?

    private var book: CoinBookkeeper { CoinBookkeeper() }

    private var balance: Int {
        ledger.reduce(0) { $0 + $1.amount }
    }

    private var todayNet: Int {
        book.todayNet(in: modelContext)
    }

    private var redeemable: [RewardRecord] {
        rewards.filter { book.isOutstanding($0, in: modelContext) }
    }

    var body: some View {
        NavigationStack {
            List {
                coinsHeader
                switch pane {
                case .redeem:
                    redeemSection
                case .claimed:
                    claimedSection
                }
            }
            .scrollContentBackground(.hidden)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle(String(localized: "Rewards"))
            .navigationBarTitleDisplayMode(.inline)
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
                RewardFormView(balance: balance)
            }
            .sheet(item: $editing) { reward in
                RewardFormView(editing: reward, balance: balance)
            }
        }
    }

    private var coinsHeader: some View {
        Section {
            Picker(String(localized: "Rewards"), selection: $pane) {
                Text("Redeem").tag(Pane.redeem)
                Text("Claimed").tag(Pane.claimed)
            }
            .pickerStyle(.segmented)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 4, trailing: 16))

            HStack(spacing: 12) {
                coinCard(
                    title: String(localized: "Coins"),
                    value: "\(balance)"
                )
                coinCard(
                    title: String(localized: "Today"),
                    value: todayNet > 0 ? "+\(todayNet)" : "\(todayNet)"
                )
            }
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 8, trailing: 16))
        }
    }

    private func coinCard(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(Color.kadoForegroundSecondary)
            Text(value)
                .font(.title2.weight(.bold).monospacedDigit())
                .foregroundStyle(Color.kadoForeground)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding()
        .background(
            RoundedRectangle(cornerRadius: KadoRadius.card)
                .fill(Color.kadoBackgroundSecondary)
        )
    }

    @ViewBuilder
    private var redeemSection: some View {
        Section {
            if redeemable.isEmpty {
                Text(String(localized: "No rewards yet"))
                    .foregroundStyle(Color.kadoForegroundSecondary)
            } else {
                ForEach(redeemable) { reward in
                    Button {
                        editing = reward
                    } label: {
                        rewardRow(reward)
                    }
                    .buttonStyle(.plain)
                    .swipeActions {
                        Button(String(localized: "Edit")) { editing = reward }
                        Button(String(localized: "Delete"), role: .destructive) {
                            modelContext.delete(reward)
                            try? modelContext.save()
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private var claimedSection: some View {
        Section {
            if pool.isEmpty {
                Text(String(localized: "Claimed rewards land here."))
                    .foregroundStyle(Color.kadoForegroundSecondary)
            } else {
                ForEach(pool) { item in
                    claimedRow(item)
                        .contextMenu {
                            Button {
                                _ = book.unclaim(item, in: modelContext)
                                try? modelContext.save()
                            } label: {
                                Label("Unclaim", systemImage: "arrow.uturn.backward")
                            }
                        }
                }
            }
        }
    }

    private func rewardRow(_ reward: RewardRecord) -> some View {
        let progress = reward.price > 0
            ? min(1, Double(balance) / Double(reward.price))
            : 1
        return HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(reward.name)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Color.kadoForeground)
                    .lineLimit(1)
                Text(String(localized: "\(reward.price) coins"))
                    .font(.caption.weight(.medium).monospacedDigit())
                    .foregroundStyle(Color.kadoForegroundSecondary)
            }
            Spacer(minLength: 8)
            ZStack {
                Circle()
                    .stroke(Color.kadoHairline, lineWidth: 3)
                Circle()
                    .trim(from: 0, to: progress)
                    .stroke(
                        reward.color.color(in: habitTheme),
                        style: StrokeStyle(lineWidth: 3, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                Text(RewardIcon.display(reward.icon))
                    .font(.title3)
            }
            .frame(width: 44, height: 44)
            .accessibilityHidden(true)
        }
        .padding(.vertical, 4)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            String(localized: "\(reward.name), \(reward.price) coins")
        )
    }

    private func claimedRow(_ item: RedemptionRecord) -> some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(item.name)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Color.kadoForeground)
                Text(item.at, style: .date)
                    .font(.caption)
                    .foregroundStyle(Color.kadoForegroundSecondary)
            }
            Spacer()
            Text("−\(item.price)")
                .font(.body.monospacedDigit())
                .foregroundStyle(Color.kadoForegroundSecondary)
            Text(RewardIcon.display(item.icon))
                .font(.title3)
        }
        .padding(.vertical, 4)
        .accessibilityHint(Text("Long-press to unclaim and refund coins."))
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
