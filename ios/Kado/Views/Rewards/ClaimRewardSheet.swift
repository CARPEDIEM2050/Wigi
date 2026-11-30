import SwiftData
import SwiftUI
import KadoCore

/// Claim sheet: close at the top left, edit and delete at the top
/// right, the reward's mark, then balance against price and a claim
/// button.
struct ClaimRewardSheet: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Environment(\.habitTheme) private var habitTheme
    @Environment(\.dayCompletionCelebration) private var celebration

    let reward: RewardRecord

    @State private var editing = false
    @State private var confirmingDelete = false
    @State private var toast: String?

    private var balance: Int {
        CoinBookkeeper().balance(in: modelContext)
    }

    private var canClaim: Bool {
        balance >= reward.price && reward.price >= CoinLimits.minAmount
    }

    private var trimmedDetail: String {
        reward.detail.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private var progress: Double {
        guard reward.price > 0 else { return 1 }
        return min(1, Double(balance) / Double(reward.price))
    }

    private var claimGreen: Color {
        HabitColor.mint.color(in: habitTheme)
    }

    var body: some View {
        VStack(spacing: 0) {
            header
            mark
                .padding(.top, 8)
            Text(reward.name)
                .font(.title3.weight(.bold))
                .foregroundStyle(Color.kadoForeground)
                .multilineTextAlignment(.center)
                .padding(.top, 16)
            if !trimmedDetail.isEmpty {
                Text(trimmedDetail)
                    .font(.subheadline)
                    .foregroundStyle(Color.kadoForegroundSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.top, 8)
            }
            progressRow
                .padding(.top, 22)
            progressBar
                .padding(.top, 10)
            claimButton
                .padding(.top, 22)
        }
        .padding(.horizontal, 20)
        .padding(.top, 16)
        .padding(.bottom, 20)
        .frame(maxWidth: .infinity, alignment: .top)
        .background(Color.kadoBackground.ignoresSafeArea())
        .presentationDetents([.height(trimmedDetail.isEmpty ? 360 : 400)])
        .presentationDragIndicator(.visible)
        .presentationBackground(Color.kadoBackground)
        .sheet(isPresented: $editing) {
            RewardFormView(editing: reward)
        }
        .confirmationDialog(
            Text("Delete “\(reward.name)”?"),
            isPresented: $confirmingDelete,
            titleVisibility: .visible
        ) {
            Button(String(localized: "Delete"), role: .destructive) {
                deleteReward()
            }
            Button(String(localized: "Cancel"), role: .cancel) {}
        }
        .alert(toast ?? "", isPresented: Binding(
            get: { toast != nil },
            set: { if !$0 { toast = nil } }
        )) {
            Button("OK", role: .cancel) { toast = nil }
        }
    }

    private var header: some View {
        HStack {
            headerButton(systemName: "xmark", label: String(localized: "Close")) {
                dismiss()
            }
            Spacer()
            HStack(spacing: 12) {
                headerButton(systemName: "pencil", label: String(localized: "Edit")) {
                    editing = true
                }
                headerButton(systemName: "trash", label: String(localized: "Delete")) {
                    confirmingDelete = true
                }
            }
        }
    }

    private func headerButton(
        systemName: String,
        label: String,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.kadoForeground)
                .frame(width: 36, height: 36)
                .background(Color.kadoBackgroundSecondary, in: Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(label))
    }

    private var mark: some View {
        ZStack {
            Circle()
                .fill(reward.color.tint(0.34, in: habitTheme))
                .frame(width: 92, height: 92)
            Text(RewardIcon.display(reward.icon))
                .font(.system(size: 42))
        }
        .frame(maxWidth: .infinity)
        .accessibilityHidden(true)
    }

    private var progressRow: some View {
        HStack(spacing: 6) {
            coinBadge
            Text("\(balance) / \(reward.price)")
                .font(.subheadline.weight(.semibold).monospacedDigit())
                .foregroundStyle(Color.kadoForeground)
            Spacer(minLength: 8)
            Text(canClaim
                ? String(localized: "Ready to claim")
                : String(localized: "Not enough coins"))
                .font(.subheadline.weight(.medium))
                .foregroundStyle(canClaim ? claimGreen : Color.kadoForegroundSecondary)
        }
        .accessibilityElement(children: .combine)
    }

    private var coinBadge: some View {
        ZStack {
            Circle()
                .fill(claimGreen)
            Image(systemName: "dollarsign")
                .font(.system(size: 9, weight: .bold))
                .foregroundStyle(Color.white)
        }
        .frame(width: 18, height: 18)
        .accessibilityHidden(true)
    }

    private var progressBar: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule()
                    .fill(Color.kadoHairline)
                Capsule()
                    .fill(claimGreen)
                    .frame(width: max(0, geo.size.width * progress))
            }
        }
        .frame(height: 8)
        .accessibilityHidden(true)
    }

    private var claimButton: some View {
        Button {
            claim()
        } label: {
            Text("Claim reward")
                .font(.body.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
        }
        .buttonStyle(.plain)
        .foregroundStyle(canClaim ? Color.white : Color.kadoForegroundSecondary)
        .background(
            canClaim ? claimGreen : Color.kadoHairline,
            in: RoundedRectangle(cornerRadius: 16, style: .continuous)
        )
        .disabled(!canClaim)
    }

    private func deleteReward() {
        modelContext.delete(reward)
        try? modelContext.save()
        dismiss()
    }

    private func claim() {
        let ok = CoinBookkeeper().redeem(reward, in: modelContext)
        if ok {
            try? modelContext.save()
            celebration.celebrate(caption: String(localized: "Reward claimed"))
            dismiss()
        } else {
            toast = String(localized: "Not enough coins")
        }
    }
}
