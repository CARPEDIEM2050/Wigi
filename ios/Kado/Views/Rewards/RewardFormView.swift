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
    @State private var icon: String = "star.fill"

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(String(localized: "Reward name"), text: $name)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    HabitColorPicker(selection: $color)
                    HabitIconPicker(selection: $icon, tint: color)
                } header: {
                    Text("Appearance")
                        .foregroundStyle(Color.kadoForegroundSecondary)
                }
                .listRowBackground(Color.kadoBackgroundSecondary)

                Section {
                    Stepper(
                        String(localized: "\(price) coins"),
                        value: $price,
                        in: 1...9999
                    )
                    TextField(
                        String(localized: "Custom price"),
                        value: $price,
                        format: .number
                    )
                    .keyboardType(.numberPad)
                } header: {
                    Text("Price")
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
                        .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || price < 1)
                }
            }
            .onAppear {
                if let editing {
                    name = editing.name
                    price = editing.price
                    color = editing.color
                    icon = editing.icon
                }
            }
        }
    }

    private func save() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, price >= 1 else { return }
        if let editing {
            editing.name = trimmed
            editing.price = price
            editing.color = color
            editing.icon = icon
        } else {
            let maxOrder = ((try? modelContext.fetch(FetchDescriptor<RewardRecord>())) ?? [])
                .map(\.sortOrder)
                .max() ?? -1
            modelContext.insert(
                RewardRecord(
                    name: trimmed,
                    icon: icon,
                    color: color,
                    price: price,
                    sortOrder: maxOrder + 1
                )
            )
        }
        try? modelContext.save()
        dismiss()
    }
}
