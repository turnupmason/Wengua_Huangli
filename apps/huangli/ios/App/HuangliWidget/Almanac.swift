import SwiftUI
import WidgetKit

/// App 写、小组件读的数据（src/services/remind.ts widgetJson）。文字都由 App 给好，简繁已转好。
struct Almanac: Decodable {
    struct Day: Decodable { let d, w, l, n, t, h: String; let yi, ji: [String] }
    /// f：从哪天起才倒数（理发、约饭这类小事只在最后两天说）；没有就一直倒数。
    struct Pick: Decodable { let d, name: String; let f: String? }
    struct Say: Decodable { let yi, ji, hour, left, more, day, today, tomorrow, none, rest, stale: String }
    let tz: String
    let days: [Day]
    let picks: [Pick]
    let say: Say

    static let group = "group.com.wengualabs.huangli"
    static var file: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?.appendingPathComponent("almanac.json")
    }
    static func load() -> Almanac? {
        guard let file, let data = try? Data(contentsOf: file) else { return nil }
        return try? JSONDecoder().decode(Almanac.self, from: data)
    }

    /// 用户选了办事地时区的，按那边换日子；没选按手机。
    var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: tz) ?? .current
        return c
    }
    func key(_ date: Date) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }
    func day(_ date: Date) -> Day? { let k = key(date); return days.first { $0.d == k } }
    func date(_ key: String) -> Date? {
        let p = key.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        return calendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }
    /// 今天起最近一个定好的日子，和还有几天。
    func next(_ date: Date) -> (name: String, n: Int, d: String)? {
        let k = key(date)
        guard let p = picks.filter({ $0.d >= k && ($0.f ?? k) <= k }).min(by: { $0.d < $1.d }),
              let to = self.date(p.d), let from = self.date(k),
              let n = calendar.dateComponents([.day], from: from, to: to).day else { return nil }
        return (p.name, n, p.d)
    }
    /// 「离搬家还有 12 天」「明天搬家」「今天搬家」，和 App 今日页同一句。
    func countdown(_ date: Date) -> String? {
        next(date).map { $0.n == 0 ? "\(say.today)\($0.name)" : $0.n == 1 ? "\(say.tomorrow)\($0.name)" : "\(say.left)\($0.name)\(say.more) \($0.n) \(say.day)" }
    }
}

extension Color {
    /// 和 App 同一套颜色（src/app.css），深浅色各一套：绿只给宜，红只给忌，其余用墨。
    static func pair(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(UIColor { t in
            let v = t.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
        })
    }
    static let paper = pair(0xF8F5EC, 0x171F1D)
    static let ink = pair(0x211F1A, 0xF1EBDD)
    static let soft = pair(0x665F52, 0xBBB3A2)
    static let red = pair(0x9E382C, 0xFF9181)
    static let green = pair(0x226243, 0x83CDA1)
}

struct AlmanacView: View {
    let data: Almanac?
    let date: Date
    let family: WidgetFamily

    var body: some View {
        if let data, let day = data.day(date) {
            switch family {
            case .accessoryInline: Text(data.countdown(date) ?? "\(day.l) \(day.t)")
            case .accessoryRectangular: lock(data, day)
            case .systemMedium: medium(data, day)
            default: small(data, day)
            }
        } else {
            Text(data?.say.stale ?? "打开问卦•黄历，这里就有今天的黄历")
                .font(.footnote).foregroundStyle(Color.soft).multilineTextAlignment(.leading)
        }
    }

    private func md(_ day: Almanac.Day) -> String {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        return "\(p[1])月\(p[2])日"
    }
    private func head(_ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("\(md(day)) \(day.w)").font(.headline).foregroundStyle(Color.ink)
            Text([day.l, day.n].filter { !$0.isEmpty }.joined(separator: " · ")).font(.caption).foregroundStyle(Color.soft)
        }
        .lineLimit(1).minimumScaleFactor(0.8)
    }

    private func small(_ data: Almanac, _ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            head(day)
            Spacer(minLength: 0)
            Text(day.t).font(.system(.title3, design: .serif).weight(.semibold)).foregroundStyle(day.yi.isEmpty ? Color.ink : Color.green).lineLimit(2).minimumScaleFactor(0.75)
            if let left = data.countdown(date) {
                Text(left).font(.footnote.weight(.semibold)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.7)
            } else if !day.h.isEmpty {
                Text("\(data.say.hour) \(day.h)").font(.caption).foregroundStyle(Color.soft).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func row(_ mark: String, _ text: String, _ color: Color) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(mark).font(.system(.subheadline, design: .serif).weight(.bold)).foregroundStyle(color)
            Text(text).font(.subheadline).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.75)
        }
        .accessibilityElement(children: .combine)
    }

    private func medium(_ data: Almanac, _ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top) {
                head(day)
                Spacer(minLength: 8)
                if let left = data.countdown(date) {
                    Text(left).font(.footnote.weight(.semibold)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            Spacer(minLength: 0)
            row(data.say.yi, day.yi.isEmpty ? "\(data.say.none)，\(data.say.rest)" : day.yi.joined(separator: "、"), .green)
            if !day.ji.isEmpty { row(data.say.ji, day.ji.joined(separator: "、"), .red) }
            if !day.h.isEmpty { Text("\(data.say.hour) \(day.h)").font(.caption).foregroundStyle(Color.soft).lineLimit(1) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func lock(_ data: Almanac, _ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(data.countdown(date) ?? day.t).font(.headline).lineLimit(1).minimumScaleFactor(0.7)
            Text([day.l, day.n].filter { !$0.isEmpty }.joined(separator: " · ")).font(.caption)
            if !day.h.isEmpty { Text("\(data.say.hour) \(day.h)").font(.caption).lineLimit(1).minimumScaleFactor(0.7) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
