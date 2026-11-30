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
    @State private var claiming: RewardRecord?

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
                RewardFormView()
            }
            .sheet(item: $editing) { reward in
                RewardFormView(editing: reward)
            }
            .sheet(item: $claiming) { reward in
                ClaimRewardSheet(reward: reward)
            }
        }
    }

    private var coinsHeader: some View {
        Section {
            HStack(spacing: 12) {
                coinCard(
                    title: String(localized: "Coins"),
                    value: "\(balance)",
                    showsCoin: true
                )
                coinCard(
                    title: String(localized: "Today"),
                    value: todayNet > 0 ? "+\(todayNet)" : "\(todayNet)"
                )
            }
            .listRowSeparator(.hidden)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 4, trailing: 16))

            Picker(String(localized: "Rewards"), selection: $pane) {
                Text("Redeem").tag(Pane.redeem)
                Text("Claimed").tag(Pane.claimed)
            }
            .pickerStyle(.segmented)
            .listRowSeparator(.hidden)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 8, trailing: 16))
        }
        .listSectionSeparator(.hidden)
    }

    private func coinCard(title: String, value: String, showsCoin: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            if showsCoin {
                CoinMark(size: 15)
                    .accessibilityLabel(Text(title))
            } else {
                Text(title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color.kadoForegroundSecondary)
            }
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
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(title), \(value)")
    }

    @ViewBuilder
    private var redeemSection: some View {
        Section {
            if redeemable.isEmpty {
                Text(String(localized: "No rewards yet"))
                    .foregroundStyle(Color.kadoForegroundSecondary)
            } else {
                ForEach(redeemable) { reward in
                    let ready = reward.price > 0 && balance >= reward.price
                    rewardRow(reward)
                        .listRowBackground(
                            ready
                                ? reward.color.tint(0.18, in: habitTheme)
                                : Color.kadoBackgroundSecondary
                        )
                        .contentShape(Rectangle())
                        .onTapGesture { claiming = reward }
                        .draggable(reward.id.uuidString)
                        .dropDestination(for: String.self) { items, _ in
                            guard let raw = items.first else { return false }
                            moveReward(raw, before: reward.id)
                            return true
                        }
                        // First trailing action sits on the outer (right) edge.
                        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                            Button(String(localized: "Delete")) {
                                modelContext.delete(reward)
                                try? modelContext.save()
                            }
                            .tint(HabitColor.red.color(in: habitTheme))
                            Button(String(localized: "Edit")) { editing = reward }
                                .tint(Color.kadoAccent)
                        }
                }
                .onMove(perform: moveRewards)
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
        let ready = reward.price > 0 && balance >= reward.price
        let progress = reward.price > 0
            ? min(1, Double(balance) / Double(reward.price))
            : 1
        return HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(reward.name)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Color.kadoForeground)
                    .lineLimit(1)
                HStack(spacing: 4) {
                    CoinMark()
                    Text("\(reward.price)")
                        .font(.caption.weight(.medium).monospacedDigit())
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
            }
            Spacer(minLength: 8)
            ZStack {
                if ready {
                    Circle()
                        .fill(reward.color.color(in: habitTheme))
                } else {
                    Circle()
                        .stroke(Color.kadoHairline, lineWidth: 3)
                    Circle()
                        .trim(from: 0, to: progress)
                        .stroke(
                            reward.color.color(in: habitTheme),
                            style: StrokeStyle(lineWidth: 3, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))
                }
                Text(RewardIcon.display(reward.icon))
                    .font(.title3)
            }
            .frame(width: 44, height: 44)
            .accessibilityHidden(true)
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            String(localized: "\(reward.name), \(reward.price) coins")
        )
    }

    private func moveRewards(from source: IndexSet, to destination: Int) {
        var ordered = redeemable
        ordered.move(fromOffsets: source, toOffset: destination)
        applyOrder(ordered)
    }

    private func moveReward(_ draggedID: String, before targetID: UUID) {
        guard let dragged = UUID(uuidString: draggedID) else { return }
        var ordered = redeemable
        guard let from = ordered.firstIndex(where: { $0.id == dragged }),
              let to = ordered.firstIndex(where: { $0.id == targetID }),
              from != to else { return }
        let item = ordered.remove(at: from)
        ordered.insert(item, at: to)
        applyOrder(ordered)
    }

    private func applyOrder(_ ordered: [RewardRecord]) {
        for (index, reward) in ordered.enumerated() {
            reward.sortOrder = index
        }
        try? modelContext.save()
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
