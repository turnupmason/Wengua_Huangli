import CoreText
import SwiftUI
import WidgetKit

/// App 写、小组件读的数据（src/services/remind.ts widgetJson）。文字都由 App 给好，简繁已转好。
struct Almanac: Decodable {
    /// t：当天那句；s：一行放得下的说法；o：定好的事明天、今天就办，该做什么（没有就不给）。
    /// 「撕历」用的：g 年月日干支，e 节日或节气，y、j 小号里九个字以内的宜忌，r 喜庆的节抬头换红。q 六曜，手机在日本时区才有。p 那天有节日图，点日子到那张图。
    struct Day: Decodable { let d, w, l, n, t, h: String; let s, o, g, e, y, j, q: String?; let r, p: Bool?; let yi, ji: [String] }
    /// f：从哪天起才倒数（理发、约饭这类小事只在最后两天说）；没有就一直倒数。
    struct Pick: Decodable { let d, name: String; let f: String? }
    struct Say: Decodable { let yi, ji, hour, left, more, day, today, tomorrow, none, rest, stale: String }
    let tz: String
    let days: [Day]
    let picks: [Pick]
    /// 往后一年每个农历月的初一和月名。
    let moons: [Pick]?
    let say: Say

    /// 点「撕历」上的六曜：到讲六曜那一段（src/domain/liuyao.ts LIUYAO_HREF，自动测试对着）。别处点开都是今日页。
    static let liuyao = URL(string: "huangli://liuyao")!
    /// 节日那天点「撕历」上的日子：到今天的节日图，能存能发。
    static let share = URL(string: "huangli://share")!
    static func page(_ url: URL?) -> String {
        switch url?.host {
        case "liuyao": return "#/dianji/book?b=B081&s=%E4%BA%94%E3%80%81%E5%85%AD%E6%9B%9C%E6%8B%A9%E5%90%89%E6%9C%AF"
        case "share": return "#/today?pic=1"
        default: return "#/today"
        }
    }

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
    /// 没资料那天的农历，写法和 App 一样（「冬月十八」）：从 App 给的每月初一往后数。系统自带的农历把 2027 年春节算晚一天，不用。
    func lunar(_ date: Date) -> String {
        let k = key(date)
        guard let m = moons?.last(where: { $0.d <= k }), let to = self.date(k), let from = self.date(m.d),
              let n = calendar.dateComponents([.day], from: from, to: to).day, n < 30 else { return "" }
        let ones = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"]
        switch n + 1 {
        case 1...10: return "\(m.name)初\(ones[n])"
        case 11...19: return "\(m.name)十\(ones[n - 10])"
        case 20: return "\(m.name)二十"
        case 30: return "\(m.name)三十"
        default: return "\(m.name)廿\(ones[n - 20])"
        }
    }
    /// 没资料也写得出今天几号、周几、农历。
    static func blank(_ data: Almanac?, _ date: Date) -> Day {
        let c = (data?.calendar ?? Calendar(identifier: .gregorian)).dateComponents([.year, .month, .day, .weekday], from: date)
        let names = ["日", "一", "二", "三", "四", "五", "六"]
        let zhou = (data?.days.first?.w ?? NSLocalizedString("周", comment: "")).prefix(1) // 繁体的资料里写「週」
        return Day(d: "\(c.year!)-\(c.month!)-\(c.day!)", w: "\(zhou)\(names[c.weekday! - 1])", l: data?.lunar(date) ?? "", n: "", t: "", h: "", s: nil, o: nil, g: nil, e: nil, y: nil, j: nil, q: nil, r: nil, p: nil, yi: [], ji: [])
    }
    /// 没有这天的资料（没打开过 App，或三个月没打开）：说怎么才有。
    static func ask(_ data: Almanac?) -> String { data?.say.stale ?? NSLocalizedString("打开问卦•黄历，这里就有今天的黄历", comment: "") }
    /// 「搬家还有 12 天」「明天：搬家」「今天：搬家」，天数和 App 今日页一样。
    func countdown(_ date: Date) -> String? {
        next(date).map { $0.n == 0 ? "\(say.today)\($0.name)" : $0.n == 1 ? "\(say.tomorrow)\($0.name)" : "\(say.left)\($0.name)\(say.more) \($0.n) \(say.day)" }
    }
}

extension Almanac.Day {
    /// 「冬月十七」，在日本的是「冬月十七 先胜」，和今日页那行一样。
    var moon: String { [l, q ?? ""].filter { !$0.isEmpty }.joined(separator: " ") }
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
    static let rule = ink.opacity(0.15) // 用淡墨不用实色：桌面换成透明、带色时系统只认深浅，实色会变成一道亮白线
    static let ink = pair(0x211F1A, 0xF1EBDD)
    static let soft = pair(0x665F52, 0xBBB3A2)
    static let red = pair(0x9E382C, 0xFF9181)
    static let green = pair(0x226243, 0x83CDA1)
    static let onSeal = pair(0xFFFAF0, 0xFFFAF0)
    static let jin = pair(0x805713, 0xC9A86A)
    static let fest = pair(0x9E382C, 0x7C2D24)
}

/// 和 App 同一套宋体（scripts/build-ui-fonts.py 出的 ttf）。句子里有一个字没收（多半是繁体），整句用系统字，不夹着两种字。
enum Serif {
    static let day = "WenguaUISerif-Black", text = "WenguaUISerif-SemiBold"
    static func font(_ s: String, _ size: CGFloat, _ style: Font.TextStyle? = nil) -> Font {
        let ct = CTFontCreateWithName(text as CFString, size, nil)
        let u = Array(s.utf16)
        var g = [CGGlyph](repeating: 0, count: u.count)
        guard CTFontGetGlyphsForCharacters(ct, u, &g, u.count) else { return .system(size: size, weight: .semibold, design: .serif) }
        if let style { return .custom(text, size: size, relativeTo: style) }
        return .custom(text, fixedSize: size)
    }
    /// 用自带宋体的字都从这里出，写明按英文排。小组件由我们量宽、系统来画：手机是中文、日文的，系统画自带的字会给标点后面、数字和字中间另加空，
    /// 量的时候没有，一行就截成「…」（2026-12-25 模拟器上十几种写法并排拍过：写明语言的，量的和画的才一样；改字体、改字距、fixedSize 都没用）。系统自己的字没这个毛病。
    static func say(_ s: String) -> Text {
        var a = AttributedString(s)
        a.languageIdentifier = "en"
        return Text(a)
    }
}

/// 按停顿折行，一行最多 per 个字：标点跟着前半句，「请客吃饭」不拆成两行。
func fold(_ s: String, _ per: Int) -> String {
    var parts = [""]
    for c in s {
        parts[parts.count - 1].append(c)
        if "，、；：。".contains(c) { parts.append("") }
    }
    return parts.filter { !$0.isEmpty }.reduce(into: [String]()) { rows, p in
        if let last = rows.last, last.count + p.count <= per { rows[rows.count - 1] = last + p } else { rows.append(p) }
    }.joined(separator: "\n")
}

/// 一句话挑字号：几档里头一个放得下的；都放不下（自己起的长名字）才由系统断行、再缩。
@available(iOS 16.0, *)
struct Fit: View {
    let text: String
    let lines: Int
    let tries: [(per: Int, font: Font)]
    var body: some View {
        ViewThatFits {
            ForEach(tries.indices.filter { fold(text, tries[$0].per).split(separator: "\n").count <= lines }, id: \.self) { i in
                Serif.say(fold(text, tries[i].per)).font(tries[i].font)
            }
            Serif.say(text).font(tries[tries.count - 1].font).lineLimit(lines).minimumScaleFactor(0.7)
        }
    }
}

/// 宜、忌两个印。深色里淡底描边，和 App 深色一样；桌面换成单色、透明样子时系统把底和字染成一色，也只能描边。
@available(iOS 16.0, *)
struct Seal: View {
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    let mark: String
    let color: Color
    var size: CGFloat = 21
    var body: some View {
        let solid = mode == .fullColor && scheme == .light
        Text(mark).font(.custom(Serif.day, fixedSize: size * 0.62)).foregroundStyle(solid ? Color.onSeal : color)
            .frame(width: size, height: size)
            .background(RoundedRectangle(cornerRadius: size * 0.19).fill(color.opacity(solid ? 1 : 0.18)))
            .overlay(RoundedRectangle(cornerRadius: size * 0.19).strokeBorder(color, lineWidth: 1))
    }
}

/// 日签的底：纸色，顶上一道墨色抬头。
struct Leaf: View {
    var body: some View { Color.leaf.overlay(alignment: .top) { Color.band.frame(height: 7) } }
}

/// 一张日签：墨色抬头、大日期、当天那句，和 App 今日页那张一样。这个文件 App 也编一份（写资料用），App 从 iOS 15 起，画面这部分只给小组件（iOS 16 起）。
@available(iOS 16.0, *)
struct AlmanacView: View {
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
                head(Almanac.blank(data, date))
                Spacer(minLength: 4)
                // 宜忌没有了，定好的日子还有几天照样算得出
                if let left = data?.countdown(date) {
                    Text(left).font(.subheadline.weight(.semibold)).foregroundStyle(Color.ink).lineLimit(2).minimumScaleFactor(0.7).padding(.bottom, 4)
                }
                ask
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else if family == .accessoryInline {
            ViewThatFits(in: .horizontal) {
                Text(data?.countdown(date) ?? "\(data?.lunar(date) ?? "") \(Almanac.ask(data).prefix(while: { $0 != "，" }))") // 「冬月十八 打开问卦•黄历」
                Text(Almanac.ask(data).prefix(while: { $0 != "，" }))
            }
        } else {
            VStack(alignment: .leading, spacing: 1) {
                if let data { Text(data.countdown(date) ?? data.lunar(date)).font(.headline).lineLimit(1).minimumScaleFactor(0.65).truncationMode(.middle) }
                ask
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var ask: some View {
        Fit(text: Almanac.ask(data), lines: 3, tries: [(20, .footnote), (9, .footnote), (9, .caption), (9, .system(size: 12)), (9, .system(size: 11)), (9, .system(size: 10))])
            .foregroundStyle(family == .accessoryRectangular ? Color.primary : Color.soft) // 锁屏上深色的字会淡到看不见
    }

    private func head(_ day: Almanac.Day) -> some View {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        return HStack(spacing: 8) {
            Text(verbatim: "\(p[2])").font(.custom(Serif.day, fixedSize: 46)).foregroundStyle(Color.ink)
                .fixedSize().frame(height: 36).offset(y: -3)
            VStack(alignment: .leading, spacing: 1) {
                Text(verbatim: "\(p[1])月 \(day.w)").foregroundStyle(Color.soft)
                if !day.l.isEmpty { Text(day.moon).foregroundStyle(Color.soft) }
                if !day.n.isEmpty { Text(day.n).fontWeight(.semibold).foregroundStyle(Color.ink) }
            }
            .font(.caption).lineLimit(1).minimumScaleFactor(0.55) // 375 宽的手机系统字放大时，0.7 还会截成「12月…」
        }
        .fixedSize(horizontal: false, vertical: true)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(p[1])月\(p[2])日 \(day.w) \(day.moon) \(day.n)"))
    }

    private static let title: [(Int, CGFloat)] = [(7, 17), (8, 15.5), (7, 15.5), (8, 13.5), (7, 13.5), (10, 12.5), (7, 12), (10, 11.5)]
    /// 小号整张，中号的左半张。
    private func page(_ data: Almanac, _ day: Almanac.Day, hours: Bool) -> some View {
        // 定好的事明天、今天就办（day.o）：小号大字写该做什么；中号右边「宜」里有这句了，大字写是哪件事。同一件事不写两遍
        let left = data.countdown(date)
        let big = (hours ? day.o : day.o.flatMap { _ in left }) ?? day.t
        return VStack(alignment: .leading, spacing: 0) {
            head(day)
            Spacer(minLength: 4)
            Fit(text: big, lines: 3, tries: Self.title.map { ($0.0, Serif.font(big, $0.1, .headline)) } + Self.title.map { ($0.0, Serif.font(big, $0.1)) })
                .foregroundStyle(Color.ink).layoutPriority(1)
            if let left, left != big {
                Text(left).font(.footnote.weight(.semibold)).foregroundStyle(Color.ink).lineLimit(1).minimumScaleFactor(0.7).truncationMode(.middle) // 起名很长的，截中间，「还有 12 天」要留住
                    .fixedSize(horizontal: false, vertical: true).padding(.top, 4)
            } else if hours, !day.h.isEmpty {
                hour(data, day).padding(.top, 4)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func hour(_ data: Almanac, _ day: Almanac.Day) -> some View {
        ViewThatFits(in: .horizontal) {
            Text("\(data.say.hour) \(day.h)")
            Text("\(data.say.hour) \(day.h)").font(.caption2)
            Text("\(data.say.hour) \(day.h)").font(.system(size: 12)) // 系统字放大时一步步小，不一下跳到 10
            Text("\(data.say.hour) \(day.h)").font(.system(size: 11))
            Text("\(data.say.hour) \(day.h)").font(.system(size: 10))
            Text(day.h).minimumScaleFactor(0.7) // 三段钟点小号放不下，去掉前面四个字，不缩成一行蚂蚁字
        }
        .font(.caption).foregroundStyle(Color.soft).lineLimit(1).fixedSize(horizontal: false, vertical: true)
    }

    private static let small: [(per: Int, font: Font)] = [(10, .footnote), (10, .caption), (8, .footnote), (8, .caption), (10, .caption2),
        (10, .system(size: 13)), (10, .system(size: 12)), (10, .system(size: 11)), (10, .system(size: 10))]
    /// 宜、忌两行一起挑同一个字号，不一大一小。
    private func rows(_ data: Almanac, _ day: Almanac.Day) -> some View {
        let all: [(String, String, Color)] = [
            (data.say.yi, day.yi.isEmpty ? "\(data.say.none)，\(data.say.rest)" : day.yi.prefix(4).joined(separator: "、"), .green),
            (data.say.ji, day.ji.joined(separator: "、"), .red),
        ]
        let xs = all.filter { !$0.1.isEmpty }
        func table(_ per: Int?, _ font: Font) -> some View {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(xs, id: \.0) { mark, text, color in
                    HStack(alignment: .top, spacing: 8) {
                        Seal(mark: mark, color: color)
                        Text(per.map { fold(text, $0) } ?? text).font(font).foregroundStyle(Color.ink)
                            .lineLimit(per == nil ? 3 : nil).minimumScaleFactor(per == nil ? 0.7 : 1).padding(.top, 2)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
        let fits = Self.small.indices.filter { i in xs.allSatisfy { fold($0.1, Self.small[i].per).split(separator: "\n").count <= 3 } }
        return ViewThatFits {
            ForEach(fits, id: \.self) { table(Self.small[$0].per, Self.small[$0].font) }
            table(nil, .system(size: 10))
        }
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
            rows(data, day).layoutPriority(1)
            Spacer(minLength: 0)
            if n > 0 {
                VStack(alignment: .leading, spacing: 3) {
                    ForEach(data.days.filter { $0.d > day.d }.prefix(n), id: \.d) { x in
                        HStack(spacing: 6) {
                            Text(x.w).foregroundStyle(Color.soft)
                            ViewThatFits(in: .horizontal) {
                                Text(data.brief(x))
                                Text(data.brief(x)).font(.caption2)
                                Text(data.brief(x).prefix(while: { $0 != "：" })).minimumScaleFactor(0.7) // 「见面顺：新认识的人，多聊两句」放不下，写「见面顺」
                            }
                            .foregroundStyle(Color.ink)
                        }
                        .font(.caption).lineLimit(1)
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            if !day.h.isEmpty { hour(data, day) }
        }
    }

    private func lock(_ data: Almanac, _ day: Almanac.Day) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            let big = data.countdown(date) ?? day.t
            ViewThatFits(in: .horizontal) {
                Text(big)
                Text(big).font(.system(size: 14, weight: .semibold))
                Text(big).font(.system(size: 12, weight: .semibold))
                Text(data.countdown(date) ?? data.brief(day)).minimumScaleFactor(0.65).truncationMode(.middle)
            }
            .font(.headline).lineLimit(1)
            Text([day.moon, day.n].filter { !$0.isEmpty }.joined(separator: " · ")).font(.caption).lineLimit(1).minimumScaleFactor(0.7) // 闰月、节气又勾了财神时十五个字，折成两行会把下面钟点那行挤出去
            // 定好的事明天、今天就办的不给钟点，写该做什么
            if let last = day.o ?? (day.h.isEmpty ? nil : "\(data.say.hour) \(day.h)") { Text(last).font(.caption).lineLimit(1).minimumScaleFactor(0.7) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
