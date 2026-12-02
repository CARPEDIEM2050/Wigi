import Charts
import SwiftData
import SwiftUI
import KadoCore

/// Coin activity for this week or the last 30 days. Days is an area
/// chart with Earned / Spent / Net tabs; Habits is a list. Outstanding
/// rewards sit at the bottom. Opened from the Rewards leading toolbar.
struct CoinReportView: View {
    @Environment(\.habitTheme) private var habitTheme
    @Environment(\.calendar) private var calendar
    @Environment(\.today) private var today
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \LedgerEntryRecord.at, order: .reverse) private var ledger: [LedgerEntryRecord]
    @Query(sort: \HabitRecord.sortOrder) private var habits: [HabitRecord]
    @Query(sort: \RewardRecord.sortOrder) private var rewards: [RewardRecord]

    private enum Pane: Hashable {
        case days, habits
    }

    @State private var span: CoinReportSpan = .thisWeek
    @State private var pane: Pane = .days
    @State private var series: CoinChartSeries = .earned
    @State private var selectedDate: Date?

    private var book: CoinBookkeeper { CoinBookkeeper(calendar: calendar) }

    private var report: CoinReportSnapshot {
        let days = CoinReport.days(for: span, today: today, calendar: calendar)
        return CoinReport.build(
            events: ledger.map {
                CoinLedgerEvent(day: $0.day, amount: $0.amount, kind: $0.kind, habitID: $0.habitID, label: $0.label)
            },
            habits: habits.map {
                CoinHabitInfo(id: $0.id, name: $0.name, icon: $0.icon, color: $0.color)
            },
            outstandingRewards: rewards.compactMap { reward in
                guard book.isOutstanding(reward, in: modelContext) else { return nil }
                return CoinRewardInfo(
                    id: reward.id,
                    name: reward.name,
                    icon: reward.icon,
                    color: reward.color,
                    price: reward.price
                )
            },
            balance: ledger.reduce(0) { $0 + $1.amount },
            days: days,
            today: today,
            calendar: calendar
        )
    }

    var body: some View {
        let snapshot = report
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Picker(String(localized: "This week"), selection: $span) {
                    Text("This week").tag(CoinReportSpan.thisWeek)
                    Text("30 days").tag(CoinReportSpan.last30Days)
                }
                .pickerStyle(.segmented)
                .onChange(of: span) { _, _ in selectedDate = nil }

                summaryCard(snapshot)

                Picker(String(localized: "Days"), selection: $pane) {
                    Text("Days").tag(Pane.days)
                    Text("Habits").tag(Pane.habits)
                }
                .pickerStyle(.segmented)

                switch pane {
                case .days:
                    daysChartCard(snapshot)
                case .habits:
                    if snapshot.habits.isEmpty {
                        emptyCopy
                    } else {
                        habitsList(snapshot)
                    }
                }

                if !snapshot.rewards.isEmpty {
                    rewardsSection(snapshot.rewards)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 8)
            .padding(.bottom, 16)
        }
        .scrollContentBackground(.hidden)
        .background(Color.kadoBackground.ignoresSafeArea())
        .navigationTitle(String(localized: "Coin report"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) {
                Text("Coin report")
                    .kadoInlineTitle()
            }
        }
    }

    private var emptyCopy: some View {
        Text("Coins you earn will show up here.")
            .font(.subheadline)
            .foregroundStyle(Color.kadoForegroundSecondary)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 28)
            .background(cardBackground)
    }

    private func summaryCard(_ snapshot: CoinReportSnapshot) -> some View {
        HStack(spacing: 0) {
            summaryColumn(
                title: String(localized: "Earned"),
                value: signed(snapshot.earned),
                color: Color.kadoSage
            )
            Divider().overlay(Color.kadoHairline)
            summaryColumn(
                title: String(localized: "Spent"),
                value: snapshot.spent == 0 ? "0" : "−\(snapshot.spent)",
                color: HabitColor.red.color(in: habitTheme)
            )
            Divider().overlay(Color.kadoHairline)
            summaryColumn(
                title: String(localized: "Net"),
                value: signed(snapshot.net),
                color: netColor(snapshot.net)
            )
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 16)
        .background(cardBackground)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            String(
                localized: "Earned \(snapshot.earned), spent \(snapshot.spent), net \(snapshot.net)"
            )
        )
    }

    private func summaryColumn(title: String, value: String, color: Color) -> some View {
        VStack(spacing: 6) {
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(Color.kadoForegroundSecondary)
            Text(value)
                .font(.title3.weight(.bold).monospacedDigit())
                .foregroundStyle(color)
                .minimumScaleFactor(0.7)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
    }

    private func daysChartCard(_ snapshot: CoinReportSnapshot) -> some View {
        let days = chartDays(snapshot)
        let points = CoinChartPoint.series(series, days: days)
        let selected = selectedPoint(in: points)
        let accent = seriesColor
        return VStack(alignment: .leading, spacing: 12) {
            chartHeader(points: points, selected: selected, accent: accent)
            CoinAreaChart(
                points: points,
                selected: selected,
                selectedDate: $selectedDate,
                accent: accent,
                xLabels: xAxisDates(points),
                today: today,
                calendar: calendar,
                weekdayLetter: weekdayLetter
            )
            .frame(height: 168)
            seriesTabs
        }
        .padding(.horizontal, 14)
        .padding(.top, 14)
        .padding(.bottom, 10)
        .background(cardBackground)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(chartAccessibility(points: points, selected: selected))
    }

    private func chartHeader(
        points: [CoinChartPoint],
        selected: CoinChartPoint?,
        accent: Color
    ) -> some View {
        HStack(alignment: .firstTextBaseline) {
            VStack(alignment: .leading, spacing: 2) {
                Text(series.title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color.kadoForegroundSecondary)
                if let selected {
                    Text(dayLabel(selected.day))
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(Color.kadoForeground)
                }
            }
            Spacer(minLength: 8)
            VStack(alignment: .trailing, spacing: 2) {
                if let selected {
                    Text(series == .spent ? spentText(selected.value) : signed(selected.value))
                        .font(.title3.weight(.bold).monospacedDigit())
                        .foregroundStyle(accent)
                }
                if let average = average(of: points) {
                    Text(String(localized: "Average \(average)"))
                        .font(.caption)
                        .foregroundStyle(Color.kadoForegroundTertiary)
                }
            }
        }
    }

    private var seriesTabs: some View {
        HStack(spacing: 0) {
            ForEach(CoinChartSeries.allCases) { item in
                Button {
                    withAnimation(KadoMotion.base) {
                        series = item
                    }
                } label: {
                    VStack(spacing: 6) {
                        Text(item.title)
                            .font(.subheadline.weight(series == item ? .semibold : .regular))
                            .foregroundStyle(
                                series == item
                                    ? Color.kadoForeground
                                    : Color.kadoForegroundTertiary
                            )
                        Capsule()
                            .fill(series == item ? seriesColor(for: item) : Color.clear)
                            .frame(width: 18, height: 3)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .accessibilityElement(children: .contain)
    }

    private func habitsList(_ snapshot: CoinReportSnapshot) -> some View {
        VStack(spacing: 0) {
            ForEach(Array(snapshot.habits.enumerated()), id: \.element.id) { index, row in
                if index > 0 {
                    Divider().overlay(Color.kadoHairline)
                }
                HStack(spacing: 10) {
                    Image(systemName: row.icon)
                        .font(.body.weight(.semibold))
                        .foregroundStyle(row.color.color(in: habitTheme))
                        .frame(width: 22)
                        .accessibilityHidden(true)
                    Text(row.name)
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(Color.kadoForeground)
                        .lineLimit(1)
                    Spacer(minLength: 8)
                    Text(signed(row.net))
                        .font(.subheadline.weight(.semibold).monospacedDigit())
                        .foregroundStyle(netColor(row.net))
                }
                .padding(.vertical, 11)
                .accessibilityElement(children: .combine)
                .accessibilityLabel("\(row.name), \(signed(row.net))")
            }
        }
        .padding(.horizontal, 14)
        .background(cardBackground)
    }

    private func rewardsSection(_ rows: [CoinRewardStat]) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Rewards")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Color.kadoForegroundSecondary)
                .padding(.leading, 4)
            VStack(spacing: 0) {
                ForEach(Array(rows.enumerated()), id: \.element.id) { index, reward in
                    if index > 0 {
                        Divider().overlay(Color.kadoHairline)
                    }
                    rewardRow(reward)
                }
            }
            .padding(.horizontal, 14)
            .background(cardBackground)
        }
    }

    private func rewardRow(_ reward: CoinRewardStat) -> some View {
        HStack(spacing: 12) {
            ZStack {
                Circle().fill(reward.color.tint(0.34, in: habitTheme))
                Text(RewardIcon.display(reward.icon))
                    .font(.title3)
            }
            .frame(width: 40, height: 40)
            .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 3) {
                Text(reward.name)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(Color.kadoForeground)
                    .lineLimit(1)
                Text(rewardCaption(reward))
                    .font(.caption)
                    .foregroundStyle(Color.kadoForegroundSecondary)
            }
            Spacer(minLength: 8)
            HStack(spacing: 3) {
                CoinMark(size: 11, tint: reward.color.color(in: habitTheme))
                Text("\(reward.price)")
                    .font(.subheadline.weight(.semibold).monospacedDigit())
                    .foregroundStyle(reward.color.color(in: habitTheme))
            }
        }
        .padding(.vertical, 10)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(reward.name), \(rewardCaption(reward))")
    }

    private func rewardCaption(_ reward: CoinRewardStat) -> String {
        if reward.shortfall == 0 {
            return String(localized: "You can claim this now")
        }
        if let days = reward.estimatedDays {
            if days == 1 {
                return String(localized: "About 1 day")
            }
            return String(localized: "About \(days) days")
        }
        return String(localized: "Keep logging to earn this")
    }

    private var cardBackground: some View {
        RoundedRectangle(cornerRadius: KadoRadius.card, style: .continuous)
            .fill(Color.kadoBackgroundSecondary)
    }

    private func chartDays(_ snapshot: CoinReportSnapshot) -> [CoinDayStat] {
        let todayStart = calendar.startOfDay(for: today)
        return snapshot.days.filter { $0.day <= todayStart }
    }

    private func selectedPoint(in points: [CoinChartPoint]) -> CoinChartPoint? {
        guard !points.isEmpty else { return nil }
        guard let selectedDate else { return points.last }
        let start = calendar.startOfDay(for: selectedDate)
        return points.min {
            abs($0.day.timeIntervalSince(start)) < abs($1.day.timeIntervalSince(start))
        }
    }

    private func xAxisDates(_ points: [CoinChartPoint]) -> [Date] {
        guard points.count > 8 else { return points.map(\.day) }
        let last = points.count - 1
        let step = max(1, last / 4)
        var dates: [Date] = []
        var index = 0
        while index <= last {
            dates.append(points[index].day)
            index += step
        }
        if dates.last != points[last].day {
            dates.append(points[last].day)
        }
        return dates
    }

    private func average(of points: [CoinChartPoint]) -> Int? {
        guard !points.isEmpty else { return nil }
        let total = points.reduce(0) { $0 + $1.value }
        return Int((Double(total) / Double(points.count)).rounded())
    }

    private var seriesColor: Color { seriesColor(for: series) }

    private func seriesColor(for item: CoinChartSeries) -> Color {
        switch item {
        case .earned, .net: Color.kadoSage
        case .spent: HabitColor.red.color(in: habitTheme)
        }
    }

    private func chartAccessibility(points: [CoinChartPoint], selected: CoinChartPoint?) -> String {
        let averageText = average(of: points).map { String(localized: "Average \($0)") } ?? ""
        guard let selected else { return "\(series.title). \(averageText)" }
        let value = series == .spent ? spentText(selected.value) : signed(selected.value)
        return "\(series.title), \(dayLabel(selected.day)), \(value). \(averageText)"
    }

    private func weekdayLetter(_ date: Date) -> String {
        let weekdayInt = calendar.component(.weekday, from: date)
        return Weekday(rawValue: weekdayInt)?.localizedShort ?? ""
    }

    private func dayLabel(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = calendar.locale ?? .current
        formatter.setLocalizedDateFormatFromTemplate("EEE d")
        return formatter.string(from: date)
    }

    private func signed(_ value: Int) -> String {
        if value > 0 { return "+\(value)" }
        return "\(value)"
    }

    private func spentText(_ value: Int) -> String {
        value == 0 ? "0" : "−\(value)"
    }

    private func netColor(_ value: Int) -> Color {
        if value > 0 { return Color.kadoSage }
        if value < 0 { return HabitColor.red.color(in: habitTheme) }
        return Color.kadoForeground
    }
}

private enum CoinChartSeries: String, Hashable, CaseIterable, Identifiable {
    case earned, spent, net
    var id: Self { self }

    var title: String {
        switch self {
        case .earned: String(localized: "Earned")
        case .spent: String(localized: "Spent")
        case .net: String(localized: "Net")
        }
    }
}

private struct CoinChartPoint: Identifiable, Equatable {
    var id: Date { day }
    let day: Date
    let value: Int

    static func series(_ series: CoinChartSeries, days: [CoinDayStat]) -> [CoinChartPoint] {
        switch series {
        case .earned:
            return days.map { CoinChartPoint(day: $0.day, value: $0.earned) }
        case .spent:
            return days.map { CoinChartPoint(day: $0.day, value: $0.spent) }
        case .net:
            var running = 0
            return days.map { day in
                running += day.net
                return CoinChartPoint(day: day.day, value: running)
            }
        }
    }
}

/// iCost-style filled line: monotone so a quiet day does not dip the
/// curve below zero, sage (or red for spent) fading down to paper.
private struct CoinAreaChart: View {
    let points: [CoinChartPoint]
    let selected: CoinChartPoint?
    @Binding var selectedDate: Date?
    let accent: Color
    let xLabels: [Date]
    let today: Date
    let calendar: Calendar
    let weekdayLetter: (Date) -> String

    var body: some View {
        let yMax = max(points.map(\.value).max() ?? 0, 1)
        let yMin = min(0, points.map(\.value).min() ?? 0)
        Chart(points) { point in
            AreaMark(
                x: .value("Day", point.day),
                y: .value("Amount", point.value)
            )
            .interpolationMethod(.monotone)
            .foregroundStyle(
                LinearGradient(
                    colors: [accent.opacity(0.36), accent.opacity(0.04)],
                    startPoint: .top,
                    endPoint: .bottom
                )
            )
            LineMark(
                x: .value("Day", point.day),
                y: .value("Amount", point.value)
            )
            .interpolationMethod(.monotone)
            .foregroundStyle(accent)
            .lineStyle(StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))

            if let selected, selected.day == point.day {
                PointMark(
                    x: .value("Day", point.day),
                    y: .value("Amount", point.value)
                )
                .symbolSize(70)
                .foregroundStyle(accent)
                PointMark(
                    x: .value("Day", point.day),
                    y: .value("Amount", point.value)
                )
                .symbolSize(22)
                .foregroundStyle(Color.kadoBackgroundSecondary)
            }
        }
        .chartXScale(domain: xDomain)
        .chartYScale(domain: yMin...yMax)
        .chartXSelection(value: $selectedDate)
        .chartLegend(.hidden)
        .chartXAxis {
            AxisMarks(values: xLabels) { value in
                AxisValueLabel {
                    if let date = value.as(Date.self) {
                        Text(xLabel(date))
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(
                                calendar.isDate(date, inSameDayAs: today)
                                    ? Color.kadoSage
                                    : Color.kadoForegroundTertiary
                            )
                    }
                }
            }
        }
        .chartYAxis {
            AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { value in
                AxisGridLine()
                    .foregroundStyle(Color.kadoHairline)
                AxisValueLabel {
                    if let amount = value.as(Double.self) {
                        Text("\(Int(amount.rounded()))")
                            .font(.caption2)
                            .foregroundStyle(Color.kadoForegroundTertiary)
                    }
                }
            }
        }
    }

    private var xDomain: ClosedRange<Date> {
        guard let first = points.first?.day, let last = points.last?.day else {
            return today...today
        }
        return first...last
    }

    private func xLabel(_ date: Date) -> String {
        if points.count <= 8 {
            return weekdayLetter(date)
        }
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = calendar.locale ?? .current
        formatter.setLocalizedDateFormatFromTemplate("d MMM")
        return formatter.string(from: date)
    }
}

#Preview {
    NavigationStack {
        CoinReportView()
    }
    .modelContainer(PreviewContainer.shared)
}

#Preview("Dark") {
    NavigationStack {
        CoinReportView()
    }
    .modelContainer(PreviewContainer.shared)
    .preferredColorScheme(.dark)
}
