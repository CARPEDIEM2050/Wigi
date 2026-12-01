import SwiftData
import SwiftUI
import KadoCore

struct RewardFormView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss

    var editing: RewardRecord?

    @State private var name: String = ""
    @State private var price: Int = 10
    @State private var color: HabitColor = .orange
    @State private var icon: String = RewardIcon.default
    @State private var repeats: Bool = false
    @State private var detail: String = ""

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(String(localized: "Reward name"), text: $name)
                    TextField(
                        String(localized: "Description"),
                        text: $detail,
                        axis: .vertical
                    )
                    .lineLimit(3...6)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    CoinAmountRow(value: $price)
                    Toggle(String(localized: "Repeatable"), isOn: $repeats)
                } header: {
                    Text("Coins")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                } footer: {
                    Text("A repeatable reward stays in Redeem after you claim it.")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    HabitColorPicker(selection: $color)
                    RewardEmojiPicker(selection: $icon, tint: color)
                } header: {
                    Text("Appearance")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)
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
                    detail = editing.detail
                }
            }
        }
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedDetail = detail.trimmingCharacters(in: .whitespacesAndNewlines)
        let clamped = min(CoinLimits.maxAmount, max(CoinLimits.minAmount, price))
        guard !trimmed.isEmpty else { return }
        if let editing {
            editing.name = trimmed
            editing.price = clamped
            editing.color = color
            editing.icon = icon
            editing.repeats = repeats
            editing.detail = trimmedDetail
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
                    repeats: repeats,
                    detail: trimmedDetail
                )
            )
        }
        try? modelContext.save()
        dismiss()
    }
}
