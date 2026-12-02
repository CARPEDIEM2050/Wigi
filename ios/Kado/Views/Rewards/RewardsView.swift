import SwiftData
import SwiftUI
import KadoCore

/// Rewards tab. Paper tiles in three columns, using Today's circular
/// mark: filled when the balance covers the price, a progress ring
/// otherwise. Redeem tiles drag to reorder.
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
    @State private var showingReport = false
    @State private var claiming: RewardRecord?
    @State private var inspecting: ClaimedGroup?
    @State private var draggingID: UUID?
    @State private var dragOrder: [UUID] = []
    @State private var dragLocation: CGPoint = .zero
    @State private var liftSize: CGSize = .zero
    @State private var cellFrames: [UUID: CGRect] = [:]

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

    /// Query order, or the live shuffle while a tile is held — same
    /// as the Home Screen, the hole moves with the finger.
    private var redeemableOrdered: [RewardRecord] {
        let items = redeemable
        guard draggingID != nil, !dragOrder.isEmpty else { return items }
        let byID = Dictionary(uniqueKeysWithValues: items.map { ($0.id, $0) })
        var ordered = dragOrder.compactMap { byID[$0] }
        for item in items where !dragOrder.contains(item.id) {
            ordered.append(item)
        }
        return ordered
    }

    private var claimedGroups: [ClaimedGroup] {
        Dictionary(grouping: pool, by: \.rewardID)
            .values
            .map { ClaimedGroup(items: $0.sorted { $0.at > $1.at }) }
            .sorted { $0.items[0].at > $1.items[0].at }
    }

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 12) {
                coinsHeader
                Picker(String(localized: "Rewards"), selection: $pane) {
                    Text("Redeem").tag(Pane.redeem)
                    Text("Claimed").tag(Pane.claimed)
                }
                .pickerStyle(.segmented)
                switch pane {
                case .redeem:
                    if redeemable.isEmpty {
                        emptyMessage(String(localized: "No rewards yet"))
                    } else {
                        ScrollView {
                            redeemGrid
                                .padding(.bottom, 8)
                        }
                        .scrollDisabled(draggingID != nil)
                    }
                case .claimed:
                    if pool.isEmpty {
                        emptyMessage(String(localized: "Claimed rewards land here."))
                    } else {
                        ScrollView {
                            claimedGrid
                                .padding(.bottom, 8)
                        }
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle(String(localized: "Rewards"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button {
                        showingReport = true
                    } label: {
                        Image(systemName: "chart.xyaxis.line")
                    }
                    .accessibilityLabel(String(localized: "Coin report"))
                    .accessibilityHint(Text("Shows earned and spent coins."))
                }
                ToolbarItem(placement: .principal) {
                    Text("Rewards")
                        .kadoInlineTitle()
                }
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showingNew = true
                    } label: {
                        Image(systemName: "plus")
                    }
                    .accessibilityLabel(String(localized: "New reward"))
                }
            }
            .navigationDestination(isPresented: $showingReport) {
                CoinReportView()
            }
            .sheet(isPresented: $showingNew) {
                RewardFormView()
            }
            .sheet(item: $claiming) { reward in
                ClaimRewardSheet(reward: reward)
            }
            .sheet(item: $inspecting) { group in
                ClaimedDetailSheet(
                    group: group,
                    detail: rewards.first { $0.id == group.rewardID }?.detail ?? ""
                )
            }
        }
    }

    private var coinsHeader: some View {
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
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(title), \(value)")
    }

    private func emptyMessage(_ text: String) -> some View {
        Text(text)
            .foregroundStyle(Color.kadoForegroundSecondary)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
    }

    @ViewBuilder
    private var redeemGrid: some View {
        let items = redeemableOrdered
        LazyVGrid(
            columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3),
            spacing: 8
        ) {
            ForEach(items) { reward in
                redeemCell(reward)
            }
        }
        .coordinateSpace(.named("rewardGrid"))
        .onPreferenceChange(RewardCellFrameKey.self) { cellFrames = $0 }
        .overlay {
            if let draggingID,
               let reward = items.first(where: { $0.id == draggingID }) {
                rewardTile(reward)
                    .frame(width: liftSize.width, height: liftSize.height)
                    .scaleEffect(1.04)
                    .shadow(color: .black.opacity(0.22), radius: 14, y: 8)
                    .position(dragLocation)
                    .animation(nil, value: dragLocation)
                    .allowsHitTesting(false)
            }
        }
        .animation(
            .interactiveSpring(response: 0.32, dampingFraction: 0.82),
            value: items.map(\.id)
        )
        .sensoryFeedback(.impact(flexibility: .solid, intensity: 0.65), trigger: draggingID)
        .sensoryFeedback(.selection, trigger: dragOrder)
    }

    @ViewBuilder
    private var claimedGrid: some View {
        LazyVGrid(
            columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3),
            spacing: 8
        ) {
            ForEach(claimedGroups) { group in
                claimedTile(group)
                    .contentShape(Rectangle())
                    .onTapGesture { inspecting = group }
                    .contextMenu {
                        if let latest = group.items.first {
                            Button {
                                _ = book.unclaim(latest, in: modelContext)
                                try? modelContext.save()
                            } label: {
                                Label("Unclaim", systemImage: "arrow.uturn.backward")
                            }
                        }
                    }
            }
        }
    }

    private func rewardTile(_ reward: RewardRecord) -> some View {
        let ready = reward.price > 0 && balance >= reward.price
        let progress = reward.price > 0
            ? min(1, Double(balance) / Double(reward.price))
            : 1
        return VStack(spacing: 6) {
            rewardBadge(icon: reward.icon, color: reward.color, filled: ready, progress: progress)
            Text(reward.name)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Color.kadoForeground)
                .lineLimit(1)
                .frame(maxWidth: .infinity)
            coinsCaption(reward.price, color: reward.color)
        }
        .padding(.vertical, 10)
        .padding(.horizontal, 4)
        .frame(maxWidth: .infinity)
        .background(
            RoundedRectangle(cornerRadius: KadoRadius.card, style: .continuous)
                .fill(Color.kadoBackgroundSecondary)
        )
        .clipShape(RoundedRectangle(cornerRadius: KadoRadius.card, style: .continuous))
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            String(localized: "\(reward.name), \(reward.price) coins")
        )
    }

    private func redeemCell(_ reward: RewardRecord) -> some View {
        rewardTile(reward)
            .opacity(draggingID == reward.id ? 0 : 1)
            .animation(nil, value: draggingID)
            .background(
                GeometryReader { geo in
                    Color.clear.preference(
                        key: RewardCellFrameKey.self,
                        value: [reward.id: geo.frame(in: .named("rewardGrid"))]
                    )
                }
            )
            .contentShape(RoundedRectangle(cornerRadius: KadoRadius.card, style: .continuous))
            .onTapGesture {
                guard draggingID == nil else { return }
                claiming = reward
            }
            .gesture(liftGesture(for: reward))
    }

    private func liftGesture(for reward: RewardRecord) -> some Gesture {
        LongPressGesture(minimumDuration: 0.18)
            .sequenced(
                before: DragGesture(minimumDistance: 0, coordinateSpace: .named("rewardGrid"))
            )
            .onChanged { value in
                switch value {
                case .second(true, let drag):
                    if draggingID != reward.id {
                        startLift(reward)
                    }
                    if let drag {
                        dragLocation = drag.location
                        rehome(at: drag.location)
                    }
                default:
                    break
                }
            }
            .onEnded { _ in
                finishLift()
            }
    }

    private func claimedTile(_ group: ClaimedGroup) -> some View {
        ZStack(alignment: .topTrailing) {
            VStack(spacing: 6) {
                rewardBadge(icon: group.icon, color: group.color, filled: true, progress: 1)
                Text(group.name)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.kadoForeground)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity)
                coinsCaption(group.price, color: group.color)
            }
            .padding(.vertical, 10)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity)

            if group.items.count > 1 {
                Text("x\(group.items.count)")
                    .font(.caption2.weight(.semibold).monospacedDigit())
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .padding(.horizontal, 5)
                    .padding(.vertical, 2)
                    .background(Color.kadoBackground, in: Capsule())
                    .padding(6)
            }
        }
        .background(
            RoundedRectangle(cornerRadius: KadoRadius.card)
                .fill(Color.kadoBackgroundSecondary)
        )
        .accessibilityElement(children: .combine)
        .accessibilityLabel(claimedAccessibilityLabel(group))
        .accessibilityHint(Text("Shows claim times. Long-press to unclaim the latest."))
    }

    private func coinsCaption(_ amount: Int, color: HabitColor) -> some View {
        HStack(spacing: 3) {
            CoinMark(size: 10, tint: color.color(in: habitTheme))
            Text(String(localized: "\(amount) coins"))
        }
        .font(.caption2.weight(.medium).monospacedDigit())
        .foregroundStyle(Color.kadoForegroundSecondary)
        .lineLimit(1)
    }

    private func rewardBadge(
        icon: String,
        color: HabitColor,
        filled: Bool,
        progress: Double
    ) -> some View {
        ZStack {
            if filled {
                Circle().fill(color.color(in: habitTheme))
            } else {
                Circle().fill(color.tint(.mark, in: habitTheme))
                Circle()
                    .strokeBorder(color.tint(.outline, in: habitTheme), lineWidth: 2)
                Circle()
                    .trim(from: 0, to: progress)
                    .stroke(
                        color.color(in: habitTheme),
                        style: StrokeStyle(lineWidth: 2, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
            }
            Text(RewardIcon.display(icon))
                .font(.title3)
        }
        .frame(width: 48, height: 48)
        .accessibilityHidden(true)
    }

    private func claimedAccessibilityLabel(_ group: ClaimedGroup) -> String {
        let coins = String(localized: "\(group.name), \(group.price) coins")
        guard group.items.count > 1 else { return coins }
        return "\(coins), x\(group.items.count)"
    }

    private func startLift(_ reward: RewardRecord) {
        let frame = cellFrames[reward.id] ?? .zero
        draggingID = reward.id
        dragOrder = redeemable.map(\.id)
        liftSize = frame.size
        dragLocation = CGPoint(x: frame.midX, y: frame.midY)
    }

    private func rehome(at location: CGPoint) {
        guard let draggingID else { return }
        guard let target = cellFrames.first(where: { $0.value.contains(location) })?.key,
              target != draggingID else { return }
        shiftDragged(to: target)
    }

    private func shiftDragged(to targetID: UUID) {
        guard let draggingID else { return }
        var order = dragOrder.isEmpty ? redeemable.map(\.id) : dragOrder
        guard let from = order.firstIndex(of: draggingID),
              let to = order.firstIndex(of: targetID),
              from != to else { return }
        order.move(
            fromOffsets: IndexSet(integer: from),
            toOffset: to > from ? to + 1 : to
        )
        dragOrder = order
    }

    private func finishLift() {
        if draggingID != nil {
            applyOrder(redeemableOrdered)
        }
        draggingID = nil
        dragOrder = []
    }

    private func applyOrder(_ ordered: [RewardRecord]) {
        let others = rewards.filter { item in
            !ordered.contains { $0.id == item.id }
        }
        for (index, reward) in (ordered + others).enumerated() {
            reward.sortOrder = index
        }
        try? modelContext.save()
    }
}

private struct RewardCellFrameKey: PreferenceKey {
    static var defaultValue: [UUID: CGRect] = [:]

    static func reduce(value: inout [UUID: CGRect], nextValue: () -> [UUID: CGRect]) {
        value.merge(nextValue(), uniquingKeysWith: { $1 })
    }
}

struct ClaimedGroup: Identifiable {
    let items: [RedemptionRecord]

    var id: UUID { items[0].rewardID }
    var rewardID: UUID { items[0].rewardID }
    var name: String { items[0].name }
    var icon: String { items[0].icon }
    var color: HabitColor { items[0].color }
    var price: Int { items[0].price }
}

private struct ClaimedDetailSheet: View {
    @Environment(\.habitTheme) private var habitTheme
    @Environment(\.dismiss) private var dismiss

    let group: ClaimedGroup
    let detail: String

    private var trimmedDetail: String {
        detail.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Color.kadoForeground)
                        .frame(width: 36, height: 36)
                        .background(Color.kadoBackgroundSecondary, in: Circle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text("Close"))
                Spacer()
            }
            .padding(.bottom, 8)

            ZStack {
                Circle()
                    .fill(group.color.color(in: habitTheme))
                    .frame(width: 72, height: 72)
                Text(RewardIcon.display(group.icon))
                    .font(.system(size: 32))
            }
            .padding(.top, 8)

            Text(group.name)
                .font(.title3.weight(.bold))
                .foregroundStyle(Color.kadoForeground)
                .multilineTextAlignment(.center)
                .padding(.top, 14)

            if !trimmedDetail.isEmpty {
                Text(trimmedDetail)
                    .font(.subheadline)
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.top, 8)
            }

            if group.items.count > 1 {
                Text("Claimed \(group.items.count) times", comment: "Claimed-reward sheet header when claimed more than once.")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .padding(.top, 16)
            }

            VStack(alignment: .leading, spacing: 10) {
                ForEach(group.items) { item in
                    HStack {
                        Text(item.at, format: Date.FormatStyle(date: .abbreviated, time: .shortened))
                            .font(.subheadline)
                            .foregroundStyle(Color.kadoForeground)
                        Spacer()
                        Text("−\(item.price)")
                            .font(.subheadline.monospacedDigit())
                            .foregroundStyle(Color.kadoForegroundSecondary)
                    }
                }
            }
            .padding(.top, 16)

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 20)
        .padding(.top, 16)
        .padding(.bottom, 20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(Color.kadoBackground.ignoresSafeArea())
        .presentationDetents([.medium])
        .presentationDragIndicator(.visible)
        .presentationBackground(Color.kadoBackground)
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
