// Home Screen and Lock Screen widgets of PFinance: goals, this month's
// expenses, the budget, the accounts, the month in short and the calendar
// of expenses.
//
// The app writes a ready-made snapshot (texts already formatted in the app's
// language and number style) into the shared App Group; the widgets only
// draw it. See lib/state/widget_snapshot.dart.
import SwiftUI
import WidgetKit

let pfAppGroup = "group.com.northbeamapps.pfinance"
let pfSnapshotKey = "snapshot"

// MARK: - Snapshot

struct PFSnapshot: Decodable {
  let goals: PFGoals
  let spend: PFSpend
  // Absent in a snapshot written by an app version older than the widgets.
  let budget: PFBudget?
  let accounts: PFAccounts?
  let month: PFMonth?
  let calendar: PFCalendar?

  static func load() -> PFSnapshot? {
    guard let text = UserDefaults(suiteName: pfAppGroup)?.string(forKey: pfSnapshotKey),
      let data = text.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(PFSnapshot.self, from: data)
  }
}

struct PFGoals: Decodable {
  let title: String
  let empty: String
  let count: String
  let behind: String
  let pct: Int
  let share: Double
  let line: String
  let savedLabel: String
  let saved: String
  let targetLabel: String
  let target: String
  let monthlyLabel: String
  let monthly: String
  let items: [PFGoal]
}

struct PFGoal: Decodable {
  let name: String
  let pct: Int
  let share: Double
  let line: String
  let status: String
  let kind: String
  let due: String
}

struct PFSpend: Decodable {
  let title: String
  let empty: String
  let month: String
  let monthLong: String
  let total: String
  let totalExact: String
  let cats: [PFCategory]
  let avgTitle: String
  let avgSub: String
  let dayLabel: String
  let weekLabel: String
  let monthLabel: String
  let avgDayLabel: String
  let day: String
  let week: String
  let perMonth: String
  let dayExact: String
  let weekExact: String
  let perMonthExact: String
  let vsLabel: String
  let vs: String
  let vsGood: Bool
  let income: String
  let diff: String
  let diffNeg: Bool
}

struct PFCategory: Decodable {
  let name: String
  let pct: String
  let amount: String
  let share: Double
  let color: String
}

struct PFBudget: Decodable {
  let title: String
  let empty: String
  let has: Bool
  let month: String
  let leftLabel: String
  let left: String
  let leftNeg: Bool
  let perDayLabel: String
  let perDay: String
  let limitLabel: String
  let limit: String
  let spentLabel: String
  let spent: String
  let share: Double
  let over: Bool
  let pace: Double
  let pct: String
  let line: String
  let rows: [PFBudgetRow]
}

struct PFBudgetRow: Decodable {
  let name: String
  let pct: String
  let share: Double
  let over: Bool
  let line: String
  let left: String
}

struct PFAccounts: Decodable {
  let title: String
  let empty: String
  let totalLabel: String
  let total: String
  let totalWhole: String
  let totalNeg: Bool
  let assetsLabel: String
  let assets: String
  let liabLabel: String
  let liab: String
  let items: [PFAccount]
}

struct PFAccount: Decodable {
  let name: String
  let balance: String
  let pct: String
  let neg: Bool
  let muted: Bool
}

struct PFMonth: Decodable {
  let title: String
  let short: String
  let prevShort: String
  let incomeLabel: String
  let income: String
  let expenseLabel: String
  let expense: String
  let totalLabel: String
  let total: String
  let totalNeg: Bool
  let days: Int
  let line: [Double]
  let prevLine: [Double]
  let todayLabel: String
  let todayIso: String
  let today: String
  let todayNone: String
}

struct PFCalendar: Decodable {
  let title: String
  let empty: String
  let month: String
  let total: String
  let lead: Int
  let weekdays: [String]
  /// "sat", "sun" or "" for each weekday label (absent in older snapshots).
  let weekends: [String]?
  let topLabel: String
  let topDay: String
  let topAmount: String
  let quietLabel: String
  let quiet: String
  let days: [PFDay]
}

struct PFDay: Decodable {
  let d: String
  let iso: String
  /// "sat", "sun" or "" (absent in older snapshots).
  let we: String?
  let level: Double
  let amount: String
}

/// The day of [date] as the snapshot writes days ("2026-12-18").
func pfDay(_ date: Date) -> String {
  let format = DateFormatter()
  format.calendar = Calendar(identifier: .gregorian)
  format.locale = Locale(identifier: "en_US_POSIX")
  format.dateFormat = "yyyy-MM-dd"
  return format.string(from: date)
}

// MARK: - Timeline

struct PFEntry: TimelineEntry {
  let date: Date
  let snapshot: PFSnapshot?
}

struct PFProvider: TimelineProvider {
  func placeholder(in context: Context) -> PFEntry {
    PFEntry(date: Date(), snapshot: PFSnapshot.load())
  }

  func getSnapshot(in context: Context, completion: @escaping (PFEntry) -> Void) {
    completion(PFEntry(date: Date(), snapshot: PFSnapshot.load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<PFEntry>) -> Void) {
    // The app asks for a redraw whenever its data changes; the hourly
    // refresh is only a safety net.
    let entry = PFEntry(date: Date(), snapshot: PFSnapshot.load())
    completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(3600))))
  }
}

// MARK: - Colours

extension Color {
  init(pfHex: String) {
    var value: UInt64 = 0
    Scanner(string: pfHex).scanHexInt64(&value)
    self.init(
      red: Double((value >> 16) & 0xFF) / 255,
      green: Double((value >> 8) & 0xFF) / 255,
      blue: Double(value & 0xFF) / 255)
  }
}

struct PFPalette {
  let dark: Bool

  var background: Color { dark ? Color(pfHex: "1B1E25") : Color.white }
  var text: Color { dark ? Color.white : Color(pfHex: "1A1D29") }
  var muted: Color { dark ? Color(pfHex: "9AA0AE") : Color(pfHex: "6B7280") }
  var track: Color { dark ? Color.white.opacity(0.10) : Color.black.opacity(0.09) }
  var line: Color { dark ? Color.white.opacity(0.14) : Color.black.opacity(0.16) }
  var good: Color { dark ? Color(pfHex: "4ADE80") : Color(pfHex: "16A34A") }
  /// Saturday blue, Sunday red, as everywhere in the app.
  func weekend(_ kind: String?) -> Color? {
    switch kind {
    case "sat": return Color(pfHex: "4F9DF0")
    case "sun": return bad
    default: return nil
    }
  }
  var bad: Color { dark ? Color(pfHex: "F0544F") : Color(pfHex: "D92D20") }
  var accent: Color { Color(pfHex: "22B8F0") }
  var gradient: [Color] { [Color(pfHex: "22D3EE"), Color(pfHex: "4F8CF7"), Color(pfHex: "8B5CF6")] }
}

// MARK: - Pieces

struct PFRing: View {
  let share: Double
  let text: String
  let palette: PFPalette

  var body: some View {
    ZStack {
      Circle().stroke(palette.track, lineWidth: 8)
      Circle()
        .trim(from: 0, to: CGFloat(max(0.004, min(1, share))))
        .stroke(
          AngularGradient(
            gradient: Gradient(colors: palette.gradient), center: .center, startAngle: .degrees(0),
            endAngle: .degrees(360 * max(0.004, min(1, share)))),
          style: StrokeStyle(lineWidth: 8, lineCap: .round)
        )
        .rotationEffect(.degrees(-90))
      // The round cap at the start would take the gradient's last colour.
      GeometryReader { geo in
        Circle()
          .fill(palette.gradient[0])
          .frame(width: 8, height: 8)
          .position(x: geo.size.width / 2, y: 0)
      }
      Text(text)
        .font(.system(size: 22, weight: .bold, design: .rounded))
        .foregroundColor(palette.text)
        .minimumScaleFactor(0.6)
        .lineLimit(1)
        .padding(.horizontal, 12)
    }
  }
}

struct PFBar: View {
  let share: Double
  let palette: PFPalette
  /// A budget that is overspent: the bar turns red.
  var over: Bool = false
  /// Where today stands in the month (0…1): a small tick over the bar.
  var mark: Double? = nil

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .leading) {
        Capsule().fill(palette.track)
        Capsule()
          .fill(
            LinearGradient(
              gradient: Gradient(colors: over ? [palette.bad, palette.bad] : palette.gradient), startPoint: .leading,
              endPoint: .trailing)
          )
          .frame(width: max(5, geo.size.width * CGFloat(max(0, min(1, share)))))
        if let mark = mark {
          Rectangle()
            .fill(palette.text)
            .frame(width: 1.5, height: 11)
            .offset(x: geo.size.width * CGFloat(max(0, min(1, mark))) - 0.75)
        }
      }
    }
    .frame(height: 5)
  }
}

struct PFGoalRow: View {
  let goal: PFGoal
  let palette: PFPalette

  var statusColor: Color {
    switch goal.kind {
    case "behind": return palette.bad
    case "done": return palette.good
    default: return palette.muted
    }
  }

  var body: some View {
    VStack(spacing: 4) {
      HStack {
        Text(goal.name).font(.system(size: 14, weight: .medium)).foregroundColor(palette.text).lineLimit(1)
        Spacer(minLength: 6)
        Text("\(goal.pct) %").font(.system(size: 14, weight: .medium)).foregroundColor(palette.text)
      }
      PFBar(share: goal.share, palette: palette)
      HStack {
        Text(goal.line).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
        Spacer(minLength: 6)
        Text(goal.status).font(.system(size: 11)).foregroundColor(statusColor).lineLimit(1)
      }
    }
  }
}

struct PFPetal: Shape {
  let start: Double
  let end: Double
  let inner: CGFloat
  let outer: CGFloat

  func path(in rect: CGRect) -> Path {
    let center = CGPoint(x: rect.midX, y: rect.midY)
    var path = Path()
    path.addArc(center: center, radius: outer, startAngle: .degrees(start), endAngle: .degrees(end), clockwise: false)
    path.addArc(center: center, radius: inner, startAngle: .degrees(end), endAngle: .degrees(start), clockwise: true)
    path.closeSubpath()
    return path
  }
}

struct PFArc: Shape {
  let start: Double
  let end: Double
  let radius: CGFloat

  func path(in rect: CGRect) -> Path {
    var path = Path()
    path.addArc(
      center: CGPoint(x: rect.midX, y: rect.midY), radius: radius, startAngle: .degrees(start), endAngle: .degrees(end),
      clockwise: false)
    return path
  }
}

/// The rose of Statistics: one petal per category, the longer the bigger.
struct PFRose: View {
  let cats: [PFCategory]
  let palette: PFPalette
  let top: String
  let bottom: String

  var body: some View {
    GeometryReader { geo in
      let side = min(geo.size.width, geo.size.height)
      let outer = side / 2 - 2
      let inner = outer * 0.38
      let count = max(cats.count, 1)
      let step = 360.0 / Double(count)
      ZStack {
        ForEach(1..<4, id: \.self) { ring in
          Circle()
            .stroke(palette.track, lineWidth: 0.7)
            .frame(width: (inner + (outer - inner) * CGFloat(ring) / 3) * 2, height: (inner + (outer - inner) * CGFloat(ring) / 3) * 2)
        }
        ForEach(0..<cats.count, id: \.self) { i in
          let from = -90.0 + step * Double(i) + 1.5
          let to = -90.0 + step * Double(i + 1) - 1.5
          let radius = inner + (outer - inner) * CGFloat(max(0.18, min(1, cats[i].share)))
          let color = Color(pfHex: cats[i].color)
          PFPetal(start: from, end: to, inner: inner, outer: radius).fill(color.opacity(palette.dark ? 0.34 : 0.28))
          PFArc(start: from, end: to, radius: radius).stroke(color, style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
        }
        if !top.isEmpty || !bottom.isEmpty {
          VStack(spacing: 0) {
            Text(top).font(.system(size: 8.5)).foregroundColor(palette.muted).lineLimit(1).minimumScaleFactor(0.7)
            Text(bottom).font(.system(size: 10.5, weight: .semibold)).foregroundColor(palette.text).lineLimit(1).minimumScaleFactor(0.6)
          }
          .frame(width: inner * 1.6)
        }
      }
      .frame(width: geo.size.width, height: geo.size.height)
    }
  }
}

struct PFLegendRow: View {
  let cat: PFCategory
  let palette: PFPalette

  var body: some View {
    HStack(spacing: 6) {
      Text(cat.pct)
        .font(.system(size: 10, weight: .semibold))
        .foregroundColor(.white)
        .frame(width: 34, height: 17)
        .background(RoundedRectangle(cornerRadius: 5).fill(Color(pfHex: cat.color)))
      Text(cat.name).font(.system(size: 12.5)).foregroundColor(palette.text).lineLimit(1)
      Spacer(minLength: 4)
      Text(cat.amount).font(.system(size: 12.5)).foregroundColor(palette.text).lineLimit(1).layoutPriority(1)
    }
  }
}

struct PFHeader: View {
  let title: String
  let trailing: String
  let palette: PFPalette
  var trailingColor: Color? = nil

  var body: some View {
    HStack {
      Text(title).font(.system(size: 14, weight: .semibold)).foregroundColor(palette.text).lineLimit(1)
      Spacer(minLength: 6)
      Text(trailing).font(.system(size: 12)).foregroundColor(trailingColor ?? palette.muted).lineLimit(1)
    }
  }
}

struct PFEmpty: View {
  let text: String
  let palette: PFPalette

  var body: some View {
    Text(text)
      .font(.system(size: 13))
      .foregroundColor(palette.muted)
      .multilineTextAlignment(.center)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
  }
}

struct PFStat: View {
  let label: String
  let value: String
  let color: Color
  let palette: PFPalette
  var alignment: HorizontalAlignment = .leading

  var body: some View {
    VStack(alignment: alignment, spacing: 2) {
      Text(label).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
      Text(value).font(.system(size: 15, weight: .semibold)).foregroundColor(color).lineLimit(1).minimumScaleFactor(0.7)
    }
  }
}

// MARK: - Goals

struct PFGoalsView: View {
  let entry: PFEntry
  /// The small widget of one goal (the first one) instead of all of them.
  let single: Bool
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let goals = entry.snapshot?.goals {
        if goals.items.isEmpty {
          VStack(spacing: 0) {
            PFHeader(title: goals.title, trailing: "", palette: palette)
            PFEmpty(text: goals.empty, palette: palette)
          }
        } else {
          content(goals, palette)
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  @ViewBuilder
  func content(_ goals: PFGoals, _ palette: PFPalette) -> some View {
    switch family {
    case .systemSmall:
      if single, let goal = goals.items.first {
        VStack(spacing: 6) {
          PFHeader(title: goal.name, trailing: goal.due, palette: palette)
          PFRing(share: goal.share, text: "\(goal.pct) %", palette: palette)
          Text(goal.line).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1).minimumScaleFactor(0.7)
        }
      } else {
        VStack(spacing: 6) {
          PFHeader(title: goals.title, trailing: goals.count, palette: palette)
          PFRing(share: goals.share, text: "\(goals.pct) %", palette: palette)
          Text(goals.line).font(.system(size: 11)).foregroundColor(palette.good).lineLimit(1).minimumScaleFactor(0.7)
        }
      }
    case .systemMedium:
      VStack(spacing: 9) {
        PFHeader(title: goals.title, trailing: goals.behind, palette: palette)
        ForEach(0..<min(2, goals.items.count), id: \.self) { i in
          PFGoalRow(goal: goals.items[i], palette: palette)
        }
        Spacer(minLength: 0)
      }
    default:
      VStack(spacing: 10) {
        PFHeader(title: goals.title, trailing: goals.behind, palette: palette, trailingColor: palette.bad)
        HStack(alignment: .top) {
          PFStat(label: goals.savedLabel, value: goals.saved, color: palette.good, palette: palette)
          Spacer(minLength: 4)
          PFStat(label: goals.targetLabel, value: goals.target, color: palette.text, palette: palette, alignment: .center)
          Spacer(minLength: 4)
          PFStat(label: goals.monthlyLabel, value: goals.monthly, color: palette.text, palette: palette, alignment: .trailing)
        }
        Rectangle().fill(palette.line).frame(height: 1)
        ForEach(0..<min(4, goals.items.count), id: \.self) { i in
          PFGoalRow(goal: goals.items[i], palette: palette)
        }
        Spacer(minLength: 0)
      }
    }
  }
}

struct PFGoalsWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFGoals", provider: PFProvider()) { entry in
      PFGoalsView(entry: entry, single: false)
    }
    .configurationDisplayName(PFSnapshot.load()?.goals.title ?? "Goals")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

struct PFGoalWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFGoal", provider: PFProvider()) { entry in
      PFGoalsView(entry: entry, single: true)
    }
    .configurationDisplayName(PFSnapshot.load()?.goals.targetLabel ?? "Goal")
    .description("PFinance")
    .supportedFamilies([.systemSmall])
  }
}

// MARK: - Expenses

struct PFSpendView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let spend = entry.snapshot?.spend {
        if spend.cats.isEmpty {
          VStack(spacing: 0) {
            PFHeader(title: spend.title, trailing: spend.month, palette: palette)
            PFEmpty(text: spend.empty, palette: palette)
          }
        } else {
          content(spend, palette)
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  @ViewBuilder
  func content(_ spend: PFSpend, _ palette: PFPalette) -> some View {
    switch family {
    case .systemSmall:
      VStack(spacing: 5) {
        PFHeader(title: spend.title, trailing: spend.month, palette: palette)
        PFRose(cats: spend.cats, palette: palette, top: "", bottom: "")
        Text(spend.total).font(.system(size: 15, weight: .semibold)).foregroundColor(palette.text).lineLimit(1)
      }
    case .systemMedium:
      HStack(spacing: 12) {
        PFRose(cats: spend.cats, palette: palette, top: spend.month, bottom: spend.total)
          .frame(maxWidth: 128)
        VStack(spacing: 6) {
          ForEach(0..<min(5, spend.cats.count), id: \.self) { i in
            PFLegendRow(cat: spend.cats[i], palette: palette)
          }
        }
        .frame(maxWidth: .infinity)
      }
    default:
      VStack(spacing: 9) {
        HStack {
          Text("\(spend.title) · \(spend.monthLong)").font(.system(size: 14, weight: .semibold)).foregroundColor(palette.text).lineLimit(1)
          Spacer(minLength: 6)
          Text(spend.totalExact).font(.system(size: 14, weight: .semibold)).foregroundColor(palette.text).lineLimit(1)
        }
        HStack(spacing: 12) {
          PFRose(cats: spend.cats, palette: palette, top: spend.dayLabel, bottom: spend.day)
            .frame(maxWidth: 128)
          VStack(spacing: 6) {
            ForEach(0..<min(8, spend.cats.count), id: \.self) { i in
              PFLegendRow(cat: spend.cats[i], palette: palette)
            }
          }
          .frame(maxWidth: .infinity)
        }
        .frame(maxHeight: .infinity)
        Rectangle().fill(palette.line).frame(height: 1)
        HStack(alignment: .top) {
          PFStat(label: spend.avgDayLabel, value: spend.dayExact, color: palette.text, palette: palette)
          Spacer(minLength: 4)
          PFStat(label: spend.weekLabel, value: spend.weekExact, color: palette.text, palette: palette, alignment: .center)
          Spacer(minLength: 4)
          PFStat(label: spend.monthLabel, value: spend.perMonthExact, color: palette.text, palette: palette, alignment: .trailing)
        }
        Rectangle().fill(palette.line).frame(height: 1)
        HStack {
          Text(spend.income).font(.system(size: 12)).foregroundColor(palette.muted).lineLimit(1)
          Spacer(minLength: 6)
          Text(spend.diff).font(.system(size: 12)).foregroundColor(spend.diffNeg ? palette.bad : palette.good).lineLimit(1)
        }
      }
    }
  }
}

struct PFSpendWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFSpend", provider: PFProvider()) { entry in
      PFSpendView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.spend.title ?? "Expenses")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

struct PFAveragesView: View {
  let entry: PFEntry
  @Environment(\.colorScheme) var scheme

  func row(_ label: String, _ value: String, _ palette: PFPalette) -> some View {
    HStack {
      Text(label).font(.system(size: 12)).foregroundColor(palette.muted).lineLimit(1)
      Spacer(minLength: 4)
      Text(value).font(.system(size: 16, weight: .semibold)).foregroundColor(palette.text).lineLimit(1).minimumScaleFactor(0.7)
    }
  }

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let spend = entry.snapshot?.spend {
        VStack(spacing: 7) {
          PFHeader(title: spend.avgTitle, trailing: spend.avgSub, palette: palette)
          Spacer(minLength: 0)
          row(spend.dayLabel, spend.day, palette)
          row(spend.weekLabel, spend.week, palette)
          row(spend.monthLabel, spend.perMonth, palette)
          Spacer(minLength: 0)
          HStack {
            Text(spend.vsLabel).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
            Spacer(minLength: 4)
            Text(spend.vs).font(.system(size: 11)).foregroundColor(spend.vsGood ? palette.good : palette.bad).lineLimit(1)
          }
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }
}

struct PFAveragesWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFAverages", provider: PFProvider()) { entry in
      PFAveragesView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.spend.avgTitle ?? "Averages")
    .description("PFinance")
    .supportedFamilies([.systemSmall])
  }
}

// MARK: - Budget

struct PFBudgetRowView: View {
  let row: PFBudgetRow
  let palette: PFPalette

  var body: some View {
    VStack(spacing: 4) {
      HStack {
        Text(row.name).font(.system(size: 14, weight: .medium)).foregroundColor(palette.text).lineLimit(1)
        Spacer(minLength: 6)
        Text(row.pct).font(.system(size: 14, weight: .medium)).foregroundColor(row.over ? palette.bad : palette.text)
      }
      PFBar(share: row.share, palette: palette, over: row.over)
      HStack {
        Text(row.line).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
        Spacer(minLength: 6)
        Text(row.left).font(.system(size: 11)).foregroundColor(row.over ? palette.bad : palette.muted).lineLimit(1)
      }
    }
  }
}

struct PFBudgetView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let budget = entry.snapshot?.budget {
        if budget.has {
          content(budget, palette)
        } else {
          VStack(spacing: 0) {
            PFHeader(title: budget.title, trailing: budget.month, palette: palette)
            PFEmpty(text: budget.empty, palette: palette)
          }
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  @ViewBuilder
  func content(_ budget: PFBudget, _ palette: PFPalette) -> some View {
    let leftColor = budget.leftNeg ? palette.bad : palette.text
    switch family {
    case .systemSmall:
      VStack(alignment: .leading, spacing: 3) {
        PFHeader(title: budget.title, trailing: budget.month, palette: palette)
        Spacer(minLength: 0)
        Text(budget.leftLabel).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
        Text(budget.left)
          .font(.system(size: 22, weight: .bold, design: .rounded))
          .foregroundColor(leftColor)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
        Text("\(budget.perDay) \(budget.perDayLabel)").font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
        Spacer(minLength: 0)
        PFBar(share: budget.share, palette: palette, over: budget.over, mark: budget.pace)
          .padding(.vertical, 3)
        Text(budget.line).font(.system(size: 10.5)).foregroundColor(palette.muted).lineLimit(1).minimumScaleFactor(0.7)
      }
    case .systemMedium:
      VStack(spacing: 9) {
        PFHeader(
          title: "\(budget.title) · \(budget.month)", trailing: "\(budget.leftLabel) \(budget.left)", palette: palette,
          trailingColor: budget.leftNeg ? palette.bad : palette.good)
        ForEach(0..<min(2, budget.rows.count), id: \.self) { i in
          PFBudgetRowView(row: budget.rows[i], palette: palette)
        }
        Spacer(minLength: 0)
      }
    default:
      VStack(spacing: 10) {
        PFHeader(
          title: "\(budget.title) · \(budget.month)", trailing: "\(budget.perDay) \(budget.perDayLabel)", palette: palette)
        HStack(alignment: .top) {
          PFStat(label: budget.limitLabel, value: budget.limit, color: palette.text, palette: palette)
          Spacer(minLength: 4)
          PFStat(label: budget.spentLabel, value: budget.spent, color: palette.text, palette: palette, alignment: .center)
          Spacer(minLength: 4)
          PFStat(label: budget.leftLabel, value: budget.left, color: budget.leftNeg ? palette.bad : palette.good, palette: palette, alignment: .trailing)
        }
        PFBar(share: budget.share, palette: palette, over: budget.over, mark: budget.pace)
          .padding(.vertical, 3)
        Rectangle().fill(palette.line).frame(height: 1)
        ForEach(0..<min(4, budget.rows.count), id: \.self) { i in
          PFBudgetRowView(row: budget.rows[i], palette: palette)
        }
        Spacer(minLength: 0)
      }
    }
  }
}

struct PFBudgetWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFBudget", provider: PFProvider()) { entry in
      PFBudgetView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.budget?.title ?? "Budget")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

// MARK: - Accounts

struct PFAccountRow: View {
  let account: PFAccount
  let palette: PFPalette
  let share: Bool

  var body: some View {
    HStack(spacing: 6) {
      Text(account.name)
        .font(.system(size: 12.5))
        .foregroundColor(account.muted ? palette.muted : palette.text)
        .lineLimit(1)
      Spacer(minLength: 4)
      if share && !account.pct.isEmpty {
        Text(account.pct).font(.system(size: 10.5)).foregroundColor(palette.muted).lineLimit(1)
      }
      Text(account.balance)
        .font(.system(size: 12.5))
        .foregroundColor(account.muted ? palette.muted : (account.neg ? palette.bad : palette.text))
        .lineLimit(1)
        .layoutPriority(1)
    }
  }
}

struct PFPair: View {
  let label: String
  let value: String
  let color: Color
  let palette: PFPalette

  var body: some View {
    HStack {
      Text(label).font(.system(size: 11.5)).foregroundColor(palette.muted).lineLimit(1)
      Spacer(minLength: 4)
      Text(value).font(.system(size: 12.5, weight: .medium)).foregroundColor(color).lineLimit(1).minimumScaleFactor(0.7)
    }
  }
}

struct PFAccountsView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let accounts = entry.snapshot?.accounts {
        if accounts.items.isEmpty {
          VStack(spacing: 0) {
            PFHeader(title: accounts.title, trailing: "", palette: palette)
            PFEmpty(text: accounts.empty, palette: palette)
          }
        } else {
          content(accounts, palette)
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  func totals(_ accounts: PFAccounts, _ palette: PFPalette) -> some View {
    VStack(alignment: .leading, spacing: 3) {
      PFHeader(title: accounts.title, trailing: "", palette: palette)
      Spacer(minLength: 0)
      Text(accounts.totalLabel).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
      Text(accounts.totalWhole)
        .font(.system(size: 22, weight: .bold, design: .rounded))
        .foregroundColor(accounts.totalNeg ? palette.bad : palette.text)
        .lineLimit(1)
        .minimumScaleFactor(0.6)
      Spacer(minLength: 0)
      PFPair(label: accounts.assetsLabel, value: accounts.assets, color: palette.good, palette: palette)
      PFPair(label: accounts.liabLabel, value: accounts.liab, color: palette.bad, palette: palette)
    }
  }

  @ViewBuilder
  func content(_ accounts: PFAccounts, _ palette: PFPalette) -> some View {
    switch family {
    case .systemSmall:
      totals(accounts, palette)
    case .systemMedium:
      HStack(spacing: 12) {
        totals(accounts, palette).frame(width: 118)
        Rectangle().fill(palette.line).frame(width: 1)
        VStack(spacing: 6) {
          ForEach(0..<min(5, accounts.items.count), id: \.self) { i in
            PFAccountRow(account: accounts.items[i], palette: palette, share: false)
          }
          Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity)
      }
    default:
      VStack(spacing: 9) {
        PFHeader(title: accounts.title, trailing: "", palette: palette)
        HStack(alignment: .top) {
          PFStat(label: accounts.assetsLabel, value: accounts.assets, color: palette.good, palette: palette)
          Spacer(minLength: 4)
          PFStat(label: accounts.liabLabel, value: accounts.liab, color: palette.bad, palette: palette, alignment: .center)
          Spacer(minLength: 4)
          PFStat(
            label: accounts.totalLabel, value: accounts.totalWhole, color: accounts.totalNeg ? palette.bad : palette.text,
            palette: palette, alignment: .trailing)
        }
        Rectangle().fill(palette.line).frame(height: 1)
        ForEach(0..<min(10, accounts.items.count), id: \.self) { i in
          PFAccountRow(account: accounts.items[i], palette: palette, share: true)
        }
        Spacer(minLength: 0)
      }
    }
  }
}

struct PFAccountsWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFAccounts", provider: PFProvider()) { entry in
      PFAccountsView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.accounts?.title ?? "Accounts")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

// MARK: - Month in short

/// A running total, one point a day, 0…1 of the chart's height.
struct PFLine: Shape {
  let values: [Double]
  let days: Int

  func point(_ i: Int, in rect: CGRect) -> CGPoint {
    let step = rect.width / CGFloat(max(1, days - 1))
    let value = CGFloat(max(0, min(1, values[i])))
    return CGPoint(x: rect.minX + step * CGFloat(i), y: rect.maxY - rect.height * value)
  }

  func path(in rect: CGRect) -> Path {
    var path = Path()
    for i in 0..<values.count {
      if i == 0 {
        path.move(to: point(i, in: rect))
      } else {
        path.addLine(to: point(i, in: rect))
      }
    }
    return path
  }
}

struct PFMonthChart: View {
  let month: PFMonth
  let palette: PFPalette

  var body: some View {
    GeometryReader { geo in
      let rect = CGRect(x: 3, y: 4, width: geo.size.width - 6, height: geo.size.height - 8)
      let now = PFLine(values: month.line, days: month.days)
      ZStack {
        Rectangle().fill(palette.line).frame(height: 1).position(x: geo.size.width / 2, y: geo.size.height - 4)
        PFLine(values: month.prevLine, days: month.days)
          .stroke(palette.muted, style: StrokeStyle(lineWidth: 1.5, lineCap: .round, lineJoin: .round, dash: [3, 4]))
          .padding(.horizontal, 3)
          .padding(.vertical, 4)
        now
          .stroke(
            LinearGradient(gradient: Gradient(colors: palette.gradient), startPoint: .leading, endPoint: .trailing),
            style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round)
          )
          .padding(.horizontal, 3)
          .padding(.vertical, 4)
        if !month.line.isEmpty {
          Circle()
            .fill(palette.gradient[1])
            .frame(width: 6, height: 6)
            .position(now.point(month.line.count - 1, in: rect))
        }
      }
    }
  }
}

struct PFMonthView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let month = entry.snapshot?.month {
        switch family {
        case .systemSmall:
          rows(month, palette)
        default:
          HStack(spacing: 12) {
            rows(month, palette).frame(width: 124)
            VStack(spacing: 4) {
              PFMonthChart(month: month, palette: palette)
              HStack(spacing: 5) {
                Capsule().fill(palette.gradient[1]).frame(width: 12, height: 2.5)
                Text(month.short).font(.system(size: 10.5)).foregroundColor(palette.muted).lineLimit(1)
                Spacer(minLength: 4)
                Capsule().fill(palette.muted).frame(width: 12, height: 1.5)
                Text(month.prevShort).font(.system(size: 10.5)).foregroundColor(palette.muted).lineLimit(1)
              }
            }
            .frame(maxWidth: .infinity)
          }
        }
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  func rows(_ month: PFMonth, _ palette: PFPalette) -> some View {
    VStack(alignment: .leading, spacing: 6) {
      PFHeader(title: month.title, trailing: "", palette: palette)
      Spacer(minLength: 0)
      PFPair(label: month.incomeLabel, value: month.income, color: palette.good, palette: palette)
      PFPair(label: month.expenseLabel, value: month.expense, color: palette.bad, palette: palette)
      Rectangle().fill(palette.line).frame(height: 1)
      HStack {
        Text(month.totalLabel).font(.system(size: 11.5)).foregroundColor(palette.muted).lineLimit(1)
        Spacer(minLength: 4)
        Text(month.total)
          .font(.system(size: 17, weight: .bold, design: .rounded))
          .foregroundColor(month.totalNeg ? palette.bad : palette.text)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
      }
      Spacer(minLength: 0)
    }
  }
}

struct PFMonthWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFMonth", provider: PFProvider()) { entry in
      PFMonthView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.month?.title ?? "Month")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

// MARK: - Calendar of expenses

struct PFDayCell: View {
  let day: PFDay
  let palette: PFPalette
  let today: String
  /// The large widget: the day's amount under its number.
  let amounts: Bool

  var future: Bool { day.iso > today }

  var fill: Color {
    if day.level > 0 {
      let strength: Double = 0.18 + 0.82 * min(1.0, day.level)
      return palette.accent.opacity(strength)
    }
    return palette.track.opacity(future ? 0.45 : 1.0)
  }

  var ink: Color {
    if day.level > 0.55 { return Color.white }
    let base = palette.weekend(day.we) ?? palette.text
    return future ? base.opacity(0.6) : base
  }

  var body: some View {
    ZStack {
      RoundedRectangle(cornerRadius: amounts ? 6 : 4).fill(fill)
      if day.iso == today {
        RoundedRectangle(cornerRadius: amounts ? 6 : 4).stroke(palette.text, lineWidth: 1.3)
      }
      VStack(spacing: 0) {
        Text(day.d).font(.system(size: amounts ? 11.5 : 8.5, weight: .medium)).foregroundColor(ink).lineLimit(1)
        if amounts && !day.amount.isEmpty {
          Text(day.amount).font(.system(size: 8.5)).foregroundColor(ink).lineLimit(1).minimumScaleFactor(0.6)
        }
      }
      .padding(.horizontal, 1)
    }
  }
}

struct PFGrid: View {
  let calendar: PFCalendar
  let palette: PFPalette
  let today: String
  /// Square cells (small and medium) or cells that fill the space (large).
  let square: Bool

  /// The size of a cell and the centre of each day's cell.
  func layout(_ size: CGSize) -> (cell: CGSize, centres: [CGPoint]) {
    let gap: CGFloat = square ? 2 : 3
    let rows = max(1, (calendar.lead + calendar.days.count + 6) / 7)
    let wide: CGFloat = (size.width - gap * 6) / 7
    let tall: CGFloat = (size.height - gap * CGFloat(rows - 1)) / CGFloat(rows)
    let width: CGFloat = square ? min(wide, tall) : wide
    let height: CGFloat = square ? min(wide, tall) : tall
    let left: CGFloat = (size.width - width * 7 - gap * 6) / 2
    let top: CGFloat = (size.height - height * CGFloat(rows) - gap * CGFloat(rows - 1)) / 2
    var centres: [CGPoint] = []
    for i in 0..<calendar.days.count {
      let cell = calendar.lead + i
      let x: CGFloat = left + CGFloat(cell % 7) * (width + gap) + width / 2
      let y: CGFloat = top + CGFloat(cell / 7) * (height + gap) + height / 2
      centres.append(CGPoint(x: x, y: y))
    }
    return (CGSize(width: max(0, width), height: max(0, height)), centres)
  }

  var body: some View {
    GeometryReader { geo in
      let grid = layout(geo.size)
      ForEach(0..<calendar.days.count, id: \.self) { i in
        PFDayCell(day: calendar.days[i], palette: palette, today: today, amounts: !square)
          .frame(width: grid.cell.width, height: grid.cell.height)
          .position(grid.centres[i])
      }
    }
  }
}

struct PFCalendarView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var scheme

  var body: some View {
    let palette = PFPalette(dark: scheme == .dark)
    Group {
      if let calendar = entry.snapshot?.calendar {
        content(calendar, palette, pfDay(entry.date))
      } else {
        PFEmpty(text: "PFinance", palette: palette)
      }
    }
    .containerBackground(for: .widget) { palette.background }
  }

  @ViewBuilder
  func content(_ calendar: PFCalendar, _ palette: PFPalette, _ today: String) -> some View {
    switch family {
    case .systemSmall:
      VStack(spacing: 6) {
        PFHeader(title: calendar.month, trailing: calendar.total, palette: palette)
        PFGrid(calendar: calendar, palette: palette, today: today, square: true)
      }
    case .systemMedium:
      HStack(spacing: 12) {
        PFGrid(calendar: calendar, palette: palette, today: today, square: true)
          .frame(width: 150)
        VStack(alignment: .leading, spacing: 3) {
          Text(calendar.month).font(.system(size: 14, weight: .semibold)).foregroundColor(palette.text).lineLimit(1)
          Text(calendar.total)
            .font(.system(size: 20, weight: .bold, design: .rounded))
            .foregroundColor(palette.text)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
          Spacer(minLength: 0)
          Text(calendar.topLabel).font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1).minimumScaleFactor(0.8)
          Text("\(calendar.topDay) · \(calendar.topAmount)")
            .font(.system(size: 12.5, weight: .medium))
            .foregroundColor(palette.text)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          Spacer(minLength: 0)
          PFPair(label: calendar.quietLabel, value: calendar.quiet, color: palette.good, palette: palette)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
    default:
      VStack(spacing: 7) {
        PFHeader(title: "\(calendar.title) · \(calendar.month)", trailing: calendar.total, palette: palette)
        HStack(spacing: 3) {
          ForEach(0..<calendar.weekdays.count, id: \.self) { i in
            Text(calendar.weekdays[i])
              .font(.system(size: 10.5))
              .foregroundColor(palette.weekend(calendar.weekends?[i]) ?? palette.muted)
              .lineLimit(1)
              .frame(maxWidth: .infinity)
          }
        }
        PFGrid(calendar: calendar, palette: palette, today: today, square: false)
        HStack {
          Text("\(calendar.topLabel): \(calendar.topDay) · \(calendar.topAmount)")
            .font(.system(size: 11))
            .foregroundColor(palette.muted)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          Spacer(minLength: 6)
          Text("\(calendar.quietLabel): \(calendar.quiet)").font(.system(size: 11)).foregroundColor(palette.muted).lineLimit(1)
        }
      }
    }
  }
}

struct PFCalendarWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFCalendar", provider: PFProvider()) { entry in
      PFCalendarView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.calendar?.title ?? "Calendar")
    .description("PFinance")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

// MARK: - Lock Screen

/// The first goal as a ring with its percentage.
struct PFLockGoalView: View {
  let entry: PFEntry

  var body: some View {
    Group {
      if let goal = entry.snapshot?.goals.items.first {
        Gauge(value: max(0, min(1, goal.share))) {
          Text(goal.name)
        } currentValueLabel: {
          Text("\(goal.pct)%")
        }
        .gaugeStyle(.accessoryCircularCapacity)
      } else {
        Text("PF").font(.system(size: 14, weight: .semibold))
      }
    }
    .containerBackground(for: .widget) { Color.clear }
  }
}

struct PFLockGoalWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFLockGoal", provider: PFProvider()) { entry in
      PFLockGoalView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.goals.targetLabel ?? "Goal")
    .description("PFinance")
    .supportedFamilies([.accessoryCircular])
  }
}

/// What is left of the month's budget.
struct PFLockBudgetView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family

  var body: some View {
    Group {
      if let budget = entry.snapshot?.budget, budget.has {
        switch family {
        case .accessoryInline:
          Text("\(budget.title): \(budget.left)")
        default:
          VStack(alignment: .leading, spacing: 1) {
            Text("\(budget.title) · \(budget.leftLabel)").font(.system(size: 12, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7).widgetAccentable()
            Text(budget.left).font(.system(size: 19, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
            Text("\(budget.perDay) \(budget.perDayLabel)").font(.system(size: 12)).lineLimit(1).minimumScaleFactor(0.7)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
        }
      } else {
        Text(entry.snapshot?.budget?.empty ?? "PFinance").font(.system(size: 12)).lineLimit(2)
      }
    }
    .containerBackground(for: .widget) { Color.clear }
  }
}

struct PFLockBudgetWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFLockBudget", provider: PFProvider()) { entry in
      PFLockBudgetView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.budget?.title ?? "Budget")
    .description("PFinance")
    .supportedFamilies([.accessoryRectangular, .accessoryInline])
  }
}

/// What was spent today (nothing yet on a day the app has not been opened).
struct PFLockTodayView: View {
  let entry: PFEntry
  @Environment(\.widgetFamily) var family

  var body: some View {
    Group {
      if let month = entry.snapshot?.month {
        let spent = month.todayIso == pfDay(entry.date) ? month.today : month.todayNone
        switch family {
        case .accessoryInline:
          Text("\(month.todayLabel): \(spent)")
        case .accessoryCircular:
          ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
              Text(month.todayLabel).font(.system(size: 8)).lineLimit(1).minimumScaleFactor(0.6)
              Text(spent).font(.system(size: 13, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.5).widgetAccentable()
            }
            .padding(.horizontal, 4)
          }
        default:
          VStack(alignment: .leading, spacing: 1) {
            Text("\(month.expenseLabel) · \(month.todayLabel)").font(.system(size: 12, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7).widgetAccentable()
            Text(spent).font(.system(size: 19, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
            Text("\(month.title): \(month.expense)").font(.system(size: 12)).lineLimit(1).minimumScaleFactor(0.7)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
        }
      } else {
        Text("PFinance").font(.system(size: 12))
      }
    }
    .containerBackground(for: .widget) { Color.clear }
  }
}

struct PFLockTodayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "PFLockToday", provider: PFProvider()) { entry in
      PFLockTodayView(entry: entry)
    }
    .configurationDisplayName(PFSnapshot.load()?.month?.todayLabel ?? "Today")
    .description("PFinance")
    .supportedFamilies([.accessoryRectangular, .accessoryInline, .accessoryCircular])
  }
}

// MARK: - Bundle

/// The Lock Screen widgets, apart: a bundle's list holds ten widgets at most.
struct PFLockWidgets: WidgetBundle {
  var body: some Widget {
    PFLockGoalWidget()
    PFLockBudgetWidget()
    PFLockTodayWidget()
  }
}

@main
struct PFinanceWidgetBundle: WidgetBundle {
  var body: some Widget {
    PFGoalsWidget()
    PFGoalWidget()
    PFSpendWidget()
    PFAveragesWidget()
    PFBudgetWidget()
    PFAccountsWidget()
    PFMonthWidget()
    PFCalendarWidget()
    PFLockWidgets().body
  }
}
