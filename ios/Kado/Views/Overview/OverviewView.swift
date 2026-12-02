import SwiftData
import SwiftUI
import KadoCore

/// Overview tab: a week of day cells, or a year heatmap.
///
/// Week cells still open `DayEditPopover`. Tapping a habit name pushes
/// the detail screen. Heatmap cells are display-only.
struct OverviewView: View {
    @Environment(\.habitTheme) private var habitTheme
    @Query(
        filter: #Predicate<HabitRecord> { $0.archivedAt == nil },
        sort: \HabitRecord.sortOrder
    )
    private var records: [HabitRecord]

    @Environment(\.calendar) private var calendar
    @Environment(\.today) private var now
    @Environment(\.frequencyEvaluator) private var frequencyEvaluator
    @Environment(\.streakCalculator) private var streakCalculator
    @Environment(\.habitScoreCalculator) private var scoreCalculator
    @Environment(\.modelContext) private var modelContext

    private enum OverviewMode: Hashable {
        case week, heatmap
    }

    @State private var mode: OverviewMode = .week
    @State private var path = NavigationPath()
    @State private var selection: CellSelection?
    @State private var showingNewHabit = false
    @State private var quickLog: QuickLogEvent?

    private static let cellSize: CGFloat = 36
    private static let cellSpacing: CGFloat = 6
    private static let heatmapRowGap: CGFloat = 3

    struct CellSelection: Equatable {
        let habitID: UUID
        let date: Date
    }

    var body: some View {
        NavigationStack(path: $path) {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color.kadoBackground.ignoresSafeArea())
                .navigationTitle("Overview")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .principal) {
                        Text("Overview")
                            .kadoInlineTitle()
                    }
                    if !records.isEmpty {
                        ToolbarItem(placement: .primaryAction) {
                            Button {
                                mode = mode == .week ? .heatmap : .week
                            } label: {
                                Image(systemName: mode == .week ? "square.grid.3x3" : "calendar")
                            }
                            .accessibilityLabel(
                                mode == .week
                                    ? String(localized: "Show heatmap")
                                    : String(localized: "Show week")
                            )
                        }
                    }
                }
                .navigationDestination(for: HabitRoute.self) { route in
                    HabitDetailLoader(habitID: route.id)
                }
                .sheet(isPresented: $showingNewHabit) {
                    NewHabitFormView(model: NewHabitFormModel())
                }
        }
    }

    @ViewBuilder
    private var content: some View {
        if records.isEmpty {
            emptyState
        } else {
            switch mode {
            case .week:
                weekView
            case .heatmap:
                heatmapView
            }
        }
    }

    private var emptyState: some View {
        ContentUnavailableView {
            Label("No habits yet", systemImage: "square.grid.2x2")
        } description: {
            Text("Habits you create will appear here.")
        } actions: {
            Button {
                showingNewHabit = true
            } label: {
                Label("Create your first habit", systemImage: "plus")
            }
            .buttonStyle(.borderedProminent)
        }
    }

    private var snapshots: [(Habit, [Completion])] {
        records.map { record in
            (record.snapshot, (record.completions ?? []).compactMap(\.snapshot))
        }
    }

    private var metrics: [UUID: (streak: Int, scorePercent: Int)] {
        Dictionary(uniqueKeysWithValues: snapshots.map { (habit, comps) in
            let streak = streakCalculator.current(for: habit, completions: comps, asOf: now)
            let score = scoreCalculator.currentScore(for: habit, completions: comps, asOf: now)
            return (habit.id, (streak: streak, scorePercent: Int((score * 100).rounded())))
        })
    }

    private var weekView: some View {
        let today = calendar.startOfDay(for: now)
        let days = Self.daysOfCurrentWeek(containing: today, calendar: calendar)
        let habits = snapshots.map(\.0)
        let completions = snapshots.flatMap(\.1)
        let rows = OverviewMatrix.compute(
            habits: habits,
            completions: completions,
            days: days,
            today: today,
            calendar: calendar,
            frequencyEvaluator: frequencyEvaluator
        )
        let completionsByHabit = Dictionary(uniqueKeysWithValues: snapshots.map { ($0.id, $1) })
        let metrics = self.metrics

        return ScrollView(.vertical) {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: Self.cellSpacing) {
                    ForEach(days, id: \.self) { day in
                        DayColumnHeader(date: day, width: Self.cellSize)
                    }
                }
                .frame(maxWidth: .infinity)

                ForEach(rows, id: \.habit.id) { row in
                    VStack(alignment: .leading, spacing: 8) {
                        habitHeader(row.habit, metrics: metrics)
                        cellRow(
                            row,
                            days: days,
                            today: today,
                            completions: completionsByHabit[row.habit.id] ?? []
                        )
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 8)
        }
        .scrollContentBackground(.hidden)
        .background(Color.kadoBackground.ignoresSafeArea())
        .quickLogFeedback(quickLog)
    }

    private var heatmapView: some View {
        let today = calendar.startOfDay(for: now)
        let year = calendar.component(.year, from: today)
        let days = Self.daysOfYear(year, calendar: calendar)
        let habits = snapshots.map(\.0)
        let completions = snapshots.flatMap(\.1)
        let rows = OverviewMatrix.compute(
            habits: habits,
            completions: completions,
            days: days,
            today: today,
            calendar: calendar,
            frequencyEvaluator: frequencyEvaluator
        )
        let metrics = self.metrics

        return GeometryReader { geo in
            let contentWidth = max(0, geo.size.width - 32)
            let columns = heatmapColumnCount(days: days)
            let gaps = CGFloat(max(0, columns - 1))
            let cell = max(1, (contentWidth - gaps) / CGFloat(max(1, columns)))
            ScrollView(.vertical) {
                VStack(alignment: .leading, spacing: 20) {
                    ForEach(rows, id: \.habit.id) { row in
                        VStack(alignment: .leading, spacing: 10) {
                            habitHeader(row.habit, metrics: metrics)
                            heatmapGrid(row: row, days: days, cellSize: cell)
                                .frame(height: 7 * cell + 6 * Self.heatmapRowGap)
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
            }
            .scrollContentBackground(.hidden)
        }
        .background(Color.kadoBackground.ignoresSafeArea())
    }

    private func habitHeader(
        _ habit: Habit,
        metrics: [UUID: (streak: Int, scorePercent: Int)]
    ) -> some View {
        Button {
            path.append(HabitRoute(id: habit.id))
        } label: {
            HStack(spacing: 8) {
                Image(systemName: habit.icon)
                    .font(.callout.weight(.semibold))
                    .foregroundStyle(habit.color.color(in: habitTheme))
                Text(habit.name)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(Color.kadoForeground)
                    .lineLimit(1)
                    .truncationMode(.tail)
                    .accessibilityIdentifier(
                        AccessibilityID.Overview.habitLabel(habit.id)
                    )
                Spacer(minLength: 8)
                HStack(spacing: 6) {
                    if let m = metrics[habit.id], habit.frequency.tracksStreak {
                        MetricsChip(
                            streak: m.streak,
                            scorePercent: m.scorePercent,
                            accent: habit.color.color(in: habitTheme)
                        )
                    }
                    HStack(spacing: 2) {
                        CoinMark(size: 11, tint: habit.color.color(in: habitTheme))
                        Text("\(habit.coins)")
                    }
                    .font(.system(size: 11, weight: .semibold, design: .monospaced))
                    .foregroundStyle(habit.color.color(in: habitTheme))
                    .accessibilityLabel(String(localized: "\(habit.coins) coins"))
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityHint(Text("Opens habit details."))
    }

    private func cellRow(
        _ row: MatrixRow,
        days: [Date],
        today: Date,
        completions: [Completion]
    ) -> some View {
        HStack(spacing: Self.cellSpacing) {
            ForEach(Array(zip(days, row.days).enumerated()), id: \.offset) { _, pair in
                let (day, cell) = pair
                matrixCell(
                    row: row,
                    day: day,
                    cell: cell,
                    today: today,
                    completions: completions
                )
            }
        }
        .frame(height: Self.cellSize)
        .frame(maxWidth: .infinity)
    }

    private func heatmapGrid(row: MatrixRow, days: [Date], cellSize: CGFloat) -> some View {
        let columns = heatmapWeeks(days: days, cells: row.days)
        return HStack(alignment: .top, spacing: 1) {
            ForEach(Array(columns.enumerated()), id: \.offset) { _, week in
                VStack(spacing: Self.heatmapRowGap) {
                    ForEach(0..<7, id: \.self) { index in
                        if index < week.count, let item = week[index] {
                            MatrixCell(state: item.cell, color: row.habit.color, size: cellSize)
                        } else {
                            Color.clear.frame(width: cellSize, height: cellSize)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityHidden(true)
    }

    private func heatmapColumnCount(days: [Date]) -> Int {
        heatmapWeeks(days: days, cells: Array(repeating: DayCell.notDue, count: days.count)).count
    }

    private func heatmapWeeks(
        days: [Date],
        cells: [DayCell]
    ) -> [[(day: Date, cell: DayCell)?]] {
        guard let first = days.first else { return [] }
        let weekday = calendar.component(.weekday, from: first)
        let pad = (weekday - calendar.firstWeekday + 7) % 7
        var padded: [(day: Date, cell: DayCell)?] = Array(repeating: nil, count: pad)
        padded += zip(days, cells).map { (day: $0.0, cell: $0.1) }
        while padded.count % 7 != 0 { padded.append(nil) }
        return stride(from: 0, to: padded.count, by: 7).map { start in
            Array(padded[start..<(start + 7)])
        }
    }

    private func isSelected(habitID: UUID, date: Date) -> Bool {
        guard let sel = selection else { return false }
        return sel.habitID == habitID && calendar.isDate(sel.date, inSameDayAs: date)
    }

    private func selectionBinding(habitID: UUID, date: Date) -> Binding<Bool> {
        Binding(
            get: { isSelected(habitID: habitID, date: date) },
            set: { newValue in
                if !newValue,
                   let sel = selection,
                   sel.habitID == habitID,
                   calendar.isDate(sel.date, inSameDayAs: date) {
                    selection = nil
                }
            }
        )
    }

    @ViewBuilder
    private func matrixCell(
        row: MatrixRow,
        day: Date,
        cell: DayCell,
        today: Date,
        completions: [Completion]
    ) -> some View {
        let label = Self.accessibilityLabel(habit: row.habit, date: day, cell: cell, calendar: calendar)
        let daysAgo = calendar.dateComponents(
            [.day],
            from: calendar.startOfDay(for: day),
            to: today
        ).day ?? 0
        let identifier = AccessibilityID.Overview.cell(row.habit.id, daysAgo: daysAgo)
        let visual = MatrixCell(state: cell, color: row.habit.color, size: Self.cellSize)
        if cell.isEditable || isSelected(habitID: row.habit.id, date: day) {
            Button {
                selection = CellSelection(habitID: row.habit.id, date: day)
            } label: {
                visual
            }
            .buttonStyle(.plain)
            .accessibilityLabel(label)
            .accessibilityHint(Text("Double-tap to edit this day."))
            .accessibilityIdentifier(identifier)
            .popover(isPresented: selectionBinding(habitID: row.habit.id, date: day)) {
                dayEditPopover(for: row.habit, on: day, cell: cell, completions: completions)
            }
        } else {
            visual
                .accessibilityElement()
                .accessibilityLabel(label)
                .accessibilityIdentifier(identifier)
        }
    }

    private func dayEditPopover(
        for habit: Habit,
        on day: Date,
        cell: DayCell,
        completions: [Completion]
    ) -> some View {
        let completion = completions.first { calendar.isDate($0.date, inSameDayAs: day) }
        let backdatesStart = habit.loggingBackdatesStart(
            on: day, completions: completions, calendar: calendar
        )
        let notScheduled: Bool
        switch cell {
        case .notDue, .offSchedule:
            notScheduled = !backdatesStart
        case .future, .beforeStart, .scored:
            notScheduled = false
        }
        return DayEditPopover(
            habit: habit,
            date: day,
            currentValue: completion?.value ?? 0,
            currentNote: completion?.note,
            onToggle: { toggle(habit, on: day) },
            onSetCounter: { value in setCounter(value, for: habit, on: day) },
            onSetTimerSeconds: { seconds in setTimerSeconds(seconds, for: habit, on: day) },
            onClear: { clear(habit, on: day) },
            onNoteChanged: { note in setNote(note, for: habit, on: day) },
            notScheduled: notScheduled,
            backdatesStart: backdatesStart
        )
        .presentationCompactAdaptation(.popover)
    }

    // MARK: - Cell popover mutations

    private var dayEditor: DayCompletionEditor { DayCompletionEditor(calendar: calendar) }

    private func record(for habit: Habit) -> HabitRecord? {
        records.first { $0.id == habit.id }
    }

    private func recordQuickLog(_ change: DayCompletionEditor.Change, type: HabitType) {
        guard let event = QuickLogEvent.next(
            after: quickLog, type: type, oldValue: change.before, newValue: change.after
        ) else { return }
        quickLog = event
    }

    private func toggle(_ habit: Habit, on day: Date) {
        guard let record = record(for: habit) else { return }
        let change = dayEditor.toggle(for: record, on: day, in: modelContext)
        recordQuickLog(change, type: habit.type)
    }

    private func setCounter(_ value: Double, for habit: Habit, on day: Date) {
        guard let record = record(for: habit) else { return }
        let change = dayEditor.setCounter(value, for: record, on: day, in: modelContext)
        recordQuickLog(change, type: habit.type)
    }

    private func setTimerSeconds(_ seconds: TimeInterval, for habit: Habit, on day: Date) {
        guard let record = record(for: habit) else { return }
        let change = dayEditor.setTimerSeconds(seconds, for: record, on: day, in: modelContext)
        recordQuickLog(change, type: habit.type)
    }

    private func clear(_ habit: Habit, on day: Date) {
        guard let record = record(for: habit) else { return }
        let change = dayEditor.clear(for: record, on: day, in: modelContext)
        recordQuickLog(change, type: habit.type)
    }

    private func setNote(_ note: String?, for habit: Habit, on day: Date) {
        guard let record = record(for: habit) else { return }
        dayEditor.setNote(note, for: record, on: day, in: modelContext)
    }

    static func daysOfCurrentWeek(containing today: Date, calendar: Calendar) -> [Date] {
        let todayStart = calendar.startOfDay(for: today)
        let weekday = calendar.component(.weekday, from: todayStart)
        let offset = (weekday - calendar.firstWeekday + 7) % 7
        guard let start = calendar.date(byAdding: .day, value: -offset, to: todayStart) else {
            return []
        }
        return (0..<7).compactMap { calendar.date(byAdding: .day, value: $0, to: start) }
            .map { calendar.startOfDay(for: $0) }
    }

    static func daysOfYear(_ year: Int, calendar: Calendar) -> [Date] {
        var components = DateComponents()
        components.year = year
        components.month = 1
        components.day = 1
        guard let start = calendar.date(from: components) else { return [] }
        var days: [Date] = []
        var day = calendar.startOfDay(for: start)
        while calendar.component(.year, from: day) == year {
            days.append(day)
            guard let next = calendar.date(byAdding: .day, value: 1, to: day) else { break }
            day = next
        }
        return days
    }

    private static func accessibilityLabel(
        habit: Habit,
        date: Date,
        cell: DayCell,
        calendar: Calendar
    ) -> String {
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = calendar.locale ?? .current
        formatter.dateStyle = .full
        let dateString = formatter.string(from: date)

        let state: String
        switch cell {
        case .future:
            state = String(localized: "upcoming")
        case .notDue:
            state = String(localized: "not scheduled")
        case .beforeStart:
            state = String(localized: "before tracking started")
        case .scored(let s):
            state = completionPhrase(for: s)
        case .offSchedule(let s):
            state = String(
                localized: "\(completionPhrase(for: s)), off schedule",
                comment: "Overview cell state for a day logged outside the habit's schedule. Argument: the completion phrase, e.g. 'completed'."
            )
        }
        return "\(habit.name), \(dateString), \(state)"
    }

    private static func completionPhrase(for value: Double) -> String {
        if value >= 1.0 {
            return String(localized: "completed")
        } else if value <= 0.0 {
            return String(localized: "missed")
        } else {
            let percent = Int((value * 100).rounded())
            return String(localized: "\(percent)% complete")
        }
    }
}

#Preview("Populated") {
    OverviewView()
        .modelContainer(PreviewContainer.shared)
}

#Preview("Empty") {
    OverviewView()
        .modelContainer(PreviewContainer.emptyContainer())
}

#Preview("Dark") {
    OverviewView()
        .modelContainer(PreviewContainer.shared)
        .preferredColorScheme(.dark)
}

#Preview("Dynamic Type XXXL") {
    OverviewView()
        .modelContainer(PreviewContainer.shared)
        .environment(\.dynamicTypeSize, .accessibility3)
}
