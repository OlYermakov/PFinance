// Home Screen widgets of PFinance: goals and this month's expenses.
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

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .leading) {
        Capsule().fill(palette.track)
        Capsule()
          .fill(LinearGradient(gradient: Gradient(colors: palette.gradient), startPoint: .leading, endPoint: .trailing))
          .frame(width: max(5, geo.size.width * CGFloat(max(0, min(1, share)))))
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

@main
struct PFinanceWidgetBundle: WidgetBundle {
  var body: some Widget {
    PFGoalsWidget()
    PFGoalWidget()
    PFSpendWidget()
    PFAveragesWidget()
  }
}
