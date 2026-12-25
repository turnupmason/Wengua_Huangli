import CoreText
import SwiftUI
import WidgetKit

/// App 写、小组件读的数据（src/services/remind.ts widgetJson）。文字都由 App 给好，简繁已转好。
struct Almanac: Decodable {
    /// t：当天那句；s：一行放得下的说法；o：定好的事明天、今天就办，该做什么（没有就不给）。
    struct Day: Decodable { let d, w, l, n, t, h: String; let s, o: String?; let yi, ji: [String] }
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
    /// 往后哪天的一句：那天定了事的写那件事，没定的写一行放得下的说法。
    func brief(_ day: Day) -> String { picks.first { $0.d == day.d }?.name ?? day.s ?? day.t }
    /// 「搬家还有 12 天」「明天：搬家」「今天：搬家」，天数和 App 今日页一样。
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
    static let leaf = pair(0xFFFDF9, 0x202A26)
    static let band = pair(0x1D2C28, 0x2B3A34)
    static let rule = pair(0xDEDCD7, 0x3B443F)
    static let ink = pair(0x211F1A, 0xF1EBDD)
    static let soft = pair(0x665F52, 0xBBB3A2)
    static let red = pair(0x9E382C, 0xFF9181)
    static let green = pair(0x226243, 0x83CDA1)
    static let onSeal = pair(0xFFFAF0, 0xFFFAF0)
}

/// 和 App 同一套宋体（scripts/build-ui-fonts.py 出的 ttf）。句子里有一个字没收（多半是繁体），整句用系统字，不夹着两种字。
enum Serif {
    static let day = "WenguaUISerif-Black", text = "WenguaUISerif-SemiBold"
    static func font(_ s: String, _ size: CGFloat, _ style: Font.TextStyle) -> Font {
        let ct = CTFontCreateWithName(text as CFString, size, nil)
        let u = Array(s.utf16)
        var g = [CGGlyph](repeating: 0, count: u.count)
        return CTFontGetGlyphsForCharacters(ct, u, &g, u.count) ? .custom(text, size: size, relativeTo: style) : .system(style, design: .serif).weight(.semibold)
    }
}

/// 一张日签：墨色抬头、大日期、当天那句，和 App 今日页那张一样。这个文件 App 也编一份（写资料用），App 从 iOS 15 起，画面这部分只给小组件（iOS 16 起）。
@available(iOS 16.0, *)
struct AlmanacView: View {
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    let data: Almanac?
    let date: Date
    let family: WidgetFamily

    var body: some View {
        if let data, let day = data.day(date) {
            switch family {
            case .accessoryInline:
                // 锁屏钟上面那一行放几个字随机型、随系统的日期写法变：放不下就换短的，不出半句
                ViewThatFits(in: .horizontal) {
                    Text(data.countdown(date) ?? "\(day.l) \(day.t)")
                    Text(day.t)
                    Text(data.brief(day))
                }
            case .accessoryRectangular: lock(data, day)
            case .systemMedium: medium(data, day)
            default: page(data, day, hours: true)
            }
        } else if family == .systemSmall || family == .systemMedium {
            VStack(alignment: .leading, spacing: 0) {
                head(blank)
                Spacer(minLength: 4)
                ask
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else {
            ask
        }
    }

    /// 没有这天的资料（没打开过 App，或很久没打开）：说怎么才有。
    private var ask: some View {
        Text(keep(data?.say.stale ?? "打开问卦•黄历，这里就有今天的黄历"))
            .font(.footnote).foregroundStyle(Color.soft).multilineTextAlignment(.leading)
    }

    /// 没资料也写得出今天几号、周几。
    private var blank: Almanac.Day {
        let c = (data?.calendar ?? Calendar(identifier: .gregorian)).dateComponents([.year, .month, .day, .weekday], from: date)
        let names = ["日", "一", "二", "三", "四", "五", "六"]
        let zhou = data?.days.first?.w.prefix(1) ?? "周" // 繁体的资料里写「週」
        return Almanac.Day(d: "\(c.year!)-\(c.month!)-\(c.day!)", w: "\(zhou)\(names[c.weekday! - 1])", l: "", n: "", t: "", h: "", s: nil, o: nil, yi: [], ji: [])
    }

    /// 逗号、顿号、冒号后面才换行，「请客吃饭」不拆成两行。
    private func keep(_ s: String) -> String {
        var out = ""
        for c in s {
            if let l = out.last, !"，、；：。 ".contains(l) { out += "\u{2060}" }
            out.append(c)
        }
        return out
    }

    private func head(_ day: Almanac.Day) -> some View {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        return HStack(spacing: 8) {
            Text(verbatim: "\(p[2])").font(.custom(Serif.day, fixedSize: 46)).foregroundStyle(Color.ink)
                .fixedSize().frame(height: 36).offset(y: -3)
            VStack(alignment: .leading, spacing: 1) {
                Text(verbatim: "\(p[1])月 \(day.w)").foregroundStyle(Color.soft)
                if !day.l.isEmpty { Text(day.l).foregroundStyle(Color.soft) }
                if !day.n.isEmpty { Text(day.n).fontWeight(.semibold).foregroundStyle(Color.ink) }
            }
            .font(.caption).lineLimit(1).minimumScaleFactor(0.7)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(p[1])月\(p[2])日 \(day.w) \(day.l) \(day.n)"))
    }

    /// 小号整张，中号的左半张。
    private func page(_ data: Almanac, _ day: Almanac.Day, hours: Bool) -> some View {
        // 定好的事明天、今天就办（day.o）：小号大字写该做什么；中号右边「宜」里有这句了，大字写是哪件事。同一件事不写两遍
        let left = data.countdown(date)
        let big = (hours ? day.o : day.o.flatMap { _ in left }) ?? day.t
        return VStack(alignment: .leading, spacing: 0) {
            head(day)
            Spacer(minLength: 4)
            Text(keep(big)).font(Serif.font(big, 17, .headline)).foregroundStyle(Color.ink).lineLimit(3).minimumScaleFactor(0.75)
            if let left, left != big {
                Text(left).font(.footnote.weight(.semibold)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.7).padding(.top, 4)
            } else if hours, !day.h.isEmpty {
                hour(data, day).padding(.top, 4)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func hour(_ data: Almanac, _ day: Almanac.Day) -> some View {
        Text("\(data.say.hour) \(day.h)").font(.caption).foregroundStyle(Color.soft).lineLimit(1).minimumScaleFactor(0.7)
    }

    /// 宜、忌两个印。深色里淡底描边，和 App 深色一样；桌面换成单色、透明样子时系统把底和字染成一色，也只能描边。
    private func seal(_ mark: String, _ color: Color) -> some View {
        let solid = mode == .fullColor && scheme == .light
        return Text(mark).font(.custom(Serif.day, fixedSize: 13)).foregroundStyle(solid ? Color.onSeal : color)
            .frame(width: 21, height: 21)
            .background(RoundedRectangle(cornerRadius: 4).fill(color.opacity(solid ? 1 : 0.18)))
            .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(color, lineWidth: 1))
    }

    private func row(_ mark: String, _ text: String, _ color: Color) -> some View {
        HStack(alignment: .top, spacing: 8) {
            seal(mark, color)
            Text(keep(text)).font(.footnote).foregroundStyle(Color.ink).lineLimit(2).minimumScaleFactor(0.8).padding(.top, 2)
        }
        .accessibilityElement(children: .combine)
    }

    private func medium(_ data: Almanac, _ day: Almanac.Day) -> some View {
        HStack(spacing: 14) {
            page(data, day, hours: false).frame(width: 126)
            Rectangle().fill(Color.rule).frame(width: 1)
            // 空着的地方接着写往后两天；宜忌字多、放不下时少写一天，再不行不写
            ViewThatFits(in: .vertical) {
                right(data, day, 2)
                right(data, day, 1)
                right(data, day, 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private func right(_ data: Almanac, _ day: Almanac.Day, _ n: Int) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            row(data.say.yi, day.yi.isEmpty ? "\(data.say.none)，\(data.say.rest)" : day.yi.prefix(4).joined(separator: "、"), .green)
            if !day.ji.isEmpty { row(data.say.ji, day.ji.joined(separator: "、"), .red) }
            Spacer(minLength: 0)
            if n > 0 {
                VStack(alignment: .leading, spacing: 3) {
                    ForEach(data.days.filter { $0.d > day.d }.prefix(n), id: \.d) { x in
                        HStack(spacing: 6) {
                            Text(x.w).foregroundStyle(Color.soft)
                            Text(data.brief(x)).foregroundStyle(Color.ink)
                        }
                        .font(.caption).lineLimit(1).minimumScaleFactor(0.75)
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            if !day.h.isEmpty { hour(data, day) }
        }
    }

    private func lock(_ data: Almanac, _ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(data.countdown(date) ?? (day.t.count > 14 ? data.brief(day) : day.t)).font(.headline).lineLimit(1).minimumScaleFactor(0.65) // 一行最多十四个字
            Text([day.l, day.n].filter { !$0.isEmpty }.joined(separator: " · ")).font(.caption).lineLimit(1).minimumScaleFactor(0.7) // 闰月、节气又勾了财神时十五个字，折成两行会把下面钟点那行挤出去
            // 定好的事明天、今天就办的不给钟点，写该做什么
            if let last = day.o ?? (day.h.isEmpty ? nil : "\(data.say.hour) \(day.h)") { Text(last).font(.caption).lineLimit(1).minimumScaleFactor(0.7) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
