import SwiftData
import SwiftUI
import KadoCore

/// Claim popup for one reward. Editing is a pencil in the top-right
/// corner; the sheet itself only spends coins.
struct ClaimRewardSheet: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Environment(\.habitTheme) private var habitTheme
    @Environment(\.dayCompletionCelebration) private var celebration

    let reward: RewardRecord

    @State private var editing = false
    @State private var toast: String?

    private var balance: Int {
        CoinBookkeeper().balance(in: modelContext)
    }

    private var canClaim: Bool {
        balance >= reward.price && reward.price >= CoinLimits.minAmount
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                mark
                Text(reward.name)
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(Color.kadoForeground)
                    .multilineTextAlignment(.center)
                HStack(spacing: 6) {
                    CoinMark(size: 16)
                    Text("\(reward.price)")
                        .font(.title3.weight(.semibold).monospacedDigit())
                        .foregroundStyle(Color.kadoForeground)
                }
                .accessibilityElement(children: .combine)
                .accessibilityLabel(String(localized: "\(reward.price) coins"))
                if !canClaim {
                    Text(String(localized: "Not enough coins"))
                        .font(.subheadline)
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                Spacer(minLength: 12)
                Button {
                    claim()
                } label: {
                    Text("Claim reward")
                        .font(.body.weight(.semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                }
                .buttonStyle(.plain)
                .foregroundStyle(canClaim ? Color.kadoBackground : Color.kadoForegroundSecondary)
                .background(
                    canClaim ? Color.kadoAccent : Color.kadoHairline,
                    in: Capsule()
                )
                .disabled(!canClaim)
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle(String(localized: "Claim reward"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        editing = true
                    } label: {
                        Image(systemName: "pencil")
                    }
                    .accessibilityLabel(String(localized: "Edit"))
                }
            }
            .sheet(isPresented: $editing) {
                RewardFormView(editing: reward)
            }
            .alert(toast ?? "", isPresented: Binding(
                get: { toast != nil },
                set: { if !$0 { toast = nil } }
            )) {
                Button("OK", role: .cancel) { toast = nil }
            }
        }
        .presentationDetents([.medium])
        .presentationDragIndicator(.visible)
    }

    private var mark: some View {
        ZStack {
            Circle()
                .fill(canClaim
                    ? reward.color.color(in: habitTheme)
                    : Color.kadoBackgroundSecondary)
                .frame(width: 96, height: 96)
            if !canClaim {
                Circle()
                    .stroke(Color.kadoHairline, lineWidth: 3)
                    .frame(width: 96, height: 96)
            }
            Text(RewardIcon.display(reward.icon))
                .font(.system(size: 44))
        }
        .accessibilityHidden(true)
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
