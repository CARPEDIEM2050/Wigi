import SwiftData
import SwiftUI
import KadoCore

struct RewardFormView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dayCompletionCelebration) private var celebration

    var editing: RewardRecord?
    var balance: Int = 0

    @State private var name: String = ""
    @State private var price: Int = 10
    @State private var color: HabitColor = .orange
    @State private var icon: String = RewardIcon.default
    @State private var repeats: Bool = false
    @State private var confirmingClaim = false
    @State private var toast: String?

    private var canClaim: Bool {
        editing != nil && balance >= price && price >= CoinLimits.minAmount
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(String(localized: "Reward name"), text: $name)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    HabitColorPicker(selection: $color)
                    RewardEmojiPicker(selection: $icon)
                } header: {
                    Text("Appearance")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    CoinAmountRow(value: $price)
                    Toggle(String(localized: "Repeatable"), isOn: $repeats)
                } header: {
                    Text("Price")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                } footer: {
                    Text("A repeatable reward stays in Redeem after you claim it.")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                if editing != nil {
                    Section {
                        Button {
                            confirmingClaim = true
                        } label: {
                            Text("Claim reward")
                                .frame(maxWidth: .infinity)
                                .font(.body.weight(.semibold))
                        }
                        .disabled(!canClaim)
                    } footer: {
                        if !canClaim {
                            Text(String(localized: "Not enough coins"))
                                .foregroundStyle(Color.kadoForegroundSecondary)
                        }
                    }
                    .listRowBackground(Color.kadoBackgroundSecondary)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Color.kadoBackground.ignoresSafeArea())
            .navigationTitle(editing == nil
                ? String(localized: "New Reward")
                : String(localized: "Edit Reward"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { save() }
                        .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                                  || price < CoinLimits.minAmount)
                }
            }
            .onAppear {
                if let editing {
                    name = editing.name
                    price = editing.price
                    color = editing.color
                    icon = RewardIcon.display(editing.icon)
                    repeats = editing.repeats
                }
            }
            .confirmationDialog(
                String(localized: "Claim this reward?"),
                isPresented: $confirmingClaim,
                titleVisibility: .visible
            ) {
                Button(String(localized: "Claim")) { claim() }
                Button(String(localized: "Cancel"), role: .cancel) {}
            } message: {
                Text("This spends \(price) coins.")
            }
            .alert(toast ?? "", isPresented: Binding(
                get: { toast != nil },
                set: { if !$0 { toast = nil } }
            )) {
                Button("OK", role: .cancel) { toast = nil }
            }
        }
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let clamped = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, price))
        guard !trimmed.isEmpty else { return }
        if let editing {
            editing.name = trimmed
            editing.price = clamped
            editing.color = color
            editing.icon = icon
            editing.repeats = repeats
        } else {
            let maxOrder = ((try? modelContext.fetch(FetchDescriptor<RewardRecord>())) ?? [])
                .map(\.sortOrder)
                .max() ?? -1
            modelContext.insert(
                RewardRecord(
                    name: trimmed,
                    icon: icon,
                    color: color,
                    price: clamped,
                    sortOrder: maxOrder + 1,
                    repeats: repeats
                )
            )
        }
        try? modelContext.save()
        dismiss()
    }

    private func claim() {
        saveDraftIntoEditing()
        guard let editing else { return }
        let ok = CoinBookkeeper().redeem(editing, in: modelContext)
        if ok {
            try? modelContext.save()
            celebration.celebrate(caption: String(localized: "Reward claimed"))
            dismiss()
        } else {
            toast = String(localized: "Not enough coins")
        }
    }

    private func saveDraftIntoEditing() {
        guard let editing else { return }
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if !trimmed.isEmpty { editing.name = trimmed }
        editing.price = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, price))
        editing.color = color
        editing.icon = icon
        editing.repeats = repeats
    }
}
