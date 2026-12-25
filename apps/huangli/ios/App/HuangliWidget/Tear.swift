import CoreText
import SwiftUI
import WidgetKit

/// 抬头多高，按宽等比：各种 iPhone 上都是同一张页。
private func scale(_ width: CGFloat, _ family: WidgetFamily) -> CGFloat { width / (family == .systemSmall ? 164 : 349) }
private func bandHeight(_ family: WidgetFamily) -> CGFloat { family == .systemSmall ? 25 : family == .systemMedium ? 29 : 42 }

/// 纸、墨色抬头、九个装订孔。桌面换成单色、透明样子时系统会拿掉这一层，所以年月那行字画在 TearView 里。
struct TearLeaf: View {
    let red: Bool
    let family: WidgetFamily
    var body: some View {
        GeometryReader { g in
            let h = bandHeight(family) * scale(g.size.width, family), dot = h * 0.11
            Color.leaf.overlay(alignment: .top) {
                (red ? Color.fest : Color.band).frame(height: h).overlay(alignment: .top) {
                    HStack(spacing: dot * 3.6) { ForEach(0..<9, id: \.self) { _ in Circle().fill(Color.onSeal.opacity(0.6)).frame(width: dot, height: dot) } }
                        .padding(.top, h * 0.18)
                }
            }
        }
    }
}

/// 撕口、分栏的虚线。
struct Dashes: Shape {
    func path(in r: CGRect) -> Path {
        Path { p in
            p.move(to: CGPoint(x: r.minX, y: r.minY))
            p.addLine(to: r.width > r.height ? CGPoint(x: r.maxX, y: r.minY) : CGPoint(x: r.minX, y: r.maxY))
        }
    }
}

/// 一张撕页。字号按宽等比，不随系统放大；系统字大的，宜忌两行从更大的字号排起。
struct TearView: View {
    @ScaledMetric(relativeTo: .footnote) private var unit: CGFloat = 1
    let data: Almanac?
    let date: Date
    let family: WidgetFamily

    var body: some View {
        let known = data?.day(date)
        let day = known ?? Almanac.blank(data, date)
        GeometryReader { g in
            let k = scale(g.size.width, family)
            VStack(spacing: 0) {
                Text(verbatim: month(day)).font(Serif.font(month(day), (family == .systemSmall ? 11 : family == .systemMedium ? 13 : 17) * k)).foregroundStyle(Color.onSeal)
                    .frame(height: bandHeight(family) * k * 0.94, alignment: .bottom).padding(.bottom, bandHeight(family) * k * 0.06)
                    .frame(maxWidth: .infinity).overlay(alignment: .trailing) { if let q = day.q { sixth(q, k) } }
                switch family {
                case .systemSmall: small(day, known != nil, k)
                case .systemMedium: medium(day, known != nil, k)
                default: Probe()
                }
            }
            .frame(width: g.size.width, height: g.size.height)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: spoken(day, known != nil)))
    }

    /// 六曜写在抬头右端，哪一号都不挤别的字；中号、大号能单独点（小号系统只给整张一个去处）。
    private func sixth(_ q: String, _ k: CGFloat) -> some View {
        Link(destination: Almanac.liuyao) {
            Text(verbatim: q).font(Serif.font(q, (family == .systemSmall ? 10 : family == .systemMedium ? 12 : 15) * k)).foregroundStyle(Color.onSeal)
                .frame(height: bandHeight(family) * k * 0.94, alignment: .bottom).padding(.bottom, bandHeight(family) * k * 0.06)
                .padding(.trailing, (family == .systemLarge ? 20 : 14) * k).padding(.leading, 30 * k).contentShape(Rectangle())
        }
    }
    private func month(_ day: Almanac.Day) -> String {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        return family == .systemSmall ? "\(p[1])月" : "\(p[0])年\(p[1])月"
    }
    private func spoken(_ day: Almanac.Day, _ known: Bool) -> String {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        let head = "\(p[1])月\(p[2])日 \([day.w, day.moon, day.e ?? ""].filter { !$0.isEmpty }.joined(separator: " "))"
        guard known, let say = data?.say else { return "\(head)。\(Almanac.ask(data))" }
        return "\(head)。\(family == .systemLarge ? "\(day.o ?? day.t)。" : "")\(say.yi)：\(day.yi.joined(separator: "、"))。\(say.ji)：\(day.ji.joined(separator: "、"))"
    }

    private func small(_ day: Almanac.Day, _ known: Bool, _ k: CGFloat) -> some View {
        VStack(spacing: 0) {
            Spacer(minLength: 2 * k)
            hero(day, 62 * k, 12 * k, 7 * k)
            Spacer(minLength: 2 * k)
            if known {
                pair(day.y ?? day.yi.joined(separator: "、"), day.j ?? day.ji.joined(separator: "、"), [(99, 12), (99, 11), (99, 10)], k, seal: 17, gap: 5)
            } else {
                ask([(9, 12), (9, 11)], k)
            }
        }
        .padding(EdgeInsets(top: 0, leading: 14 * k, bottom: 13 * k, trailing: 12 * k))
    }

    private func medium(_ day: Almanac.Day, _ known: Bool, _ k: CGFloat) -> some View {
        // 右边一行十个字、最多两行；再长的写短的那句
        func short(_ s: String, _ other: String?) -> String {
            let rows = fold(s, 10).split(separator: "\n")
            return rows.count <= 2 && rows.allSatisfy { $0.count <= 10 } ? s : other ?? s
        }
        return HStack(spacing: 13 * k) {
            hero(day, 84 * k, 15 * k, 9 * k).fixedSize()
            Dashes().stroke(Color.rule, style: StrokeStyle(lineWidth: 1, dash: [5, 4])).frame(width: 1).padding(.vertical, 12 * k)
            VStack(alignment: .leading, spacing: 10 * k) {
                if known {
                    if let g = day.g { ganzhi(g, 11 * k) }
                    pair(short(day.yi.prefix(2).joined(separator: "、"), day.y), short(day.ji.joined(separator: "、"), day.j), [(99, 14), (99, 13), (9, 14), (6, 14), (9, 13), (6, 13), (9, 12), (6, 12), (10, 11), (6, 11), (9, 10.5)], k, seal: 21, gap: 10)
                        .layoutPriority(1)
                } else {
                    ask([(9, 14), (9, 13)], k)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(EdgeInsets(top: 0, leading: 14 * k, bottom: 0, trailing: 14 * k))
        .frame(maxHeight: .infinity)
    }

    private func large(_ day: Almanac.Day, _ known: Bool, _ k: CGFloat) -> some View {
        // 定好的事明天、今天就办：「宜」里已经是该做什么，中间写是哪件事。同一句不写两遍（春节「拜年、派红包」也是）
        let yi = day.yi.prefix(4).joined(separator: "、")
        let told = day.o != nil ? data?.countdown(date) : nil
        let big = told ?? day.t
        return VStack(spacing: 0) {
            Spacer(minLength: 6 * k)
            hero(day, 116 * k, 20 * k, 16 * k)
            Spacer(minLength: 6 * k)
            if known, let data {
                if let g = day.g { ganzhi(g, 14 * k) }
                Spacer(minLength: 4 * k)
                if big != yi {
                    Fit(text: big, lines: 2, tries: tries([(14, 19), (14, 17.5), (14, 16)], big, k))
                        .foregroundStyle(Color.ink).multilineTextAlignment(.center).layoutPriority(1)
                    Spacer(minLength: 4 * k)
                }
                pair(yi, day.ji.joined(separator: "、"), [(99, 15), (99, 14), (18, 15), (18, 14), (18, 13)], k, seal: 21, gap: 0, rule: true)
                    .layoutPriority(2)
                foot(data, day, told != nil, k)
            } else {
                ask([(20, 16)], k)
                Spacer(minLength: 6 * k)
            }
        }
        .padding(.horizontal, 20 * k)
    }

    private func ask(_ sizes: [(Int, CGFloat)], _ k: CGFloat) -> some View {
        Fit(text: Almanac.ask(data), lines: 2, tries: tries(sizes, Almanac.ask(data), k)).foregroundStyle(Color.soft).multilineTextAlignment(.center)
    }
    private func tries(_ xs: [(Int, CGFloat)], _ s: String, _ k: CGFloat) -> [(per: Int, font: Font)] { xs.map { ($0.0, Serif.font(s, $0.1 * k)) } }

    /// 大号日子，左边竖排农历（过节、节气另起一列金色），右边竖排星期。日子对着抬头正中；中号靠左排。
    private func hero(_ day: Almanac.Day, _ big: CGFloat, _ side: CGFloat, _ gap: CGFloat) -> some View {
        let half: CGFloat? = family == .systemMedium ? nil : CGFloat.infinity
        return HStack(spacing: gap) {
            HStack(spacing: gap / 2) {
                if let e = day.e { upright(e, side, .jin) }
                upright(day.l, side, .soft)
            }
            .frame(maxWidth: half, alignment: .trailing)
            Text(verbatim: "\(Int(day.d.split(separator: "-")[2]) ?? 0)").font(.custom(Serif.day, fixedSize: big)).foregroundStyle(Color.ink)
                .fixedSize().frame(height: big * 0.78).offset(y: -big * 0.065)
            upright("星期\(day.w.suffix(1))", side, .soft).frame(maxWidth: half, alignment: .leading)
        }
    }
    private func upright(_ s: String, _ size: CGFloat, _ color: Color) -> some View {
        VStack(spacing: 0) { ForEach(Array(s.enumerated()), id: \.offset) { Text(String($0.element)).frame(height: size * 1.18) } }
            .font(Serif.font(s, size)).foregroundStyle(color).fixedSize()
    }
    /// 丙午年 庚子月 壬申日，日金色。
    private func ganzhi(_ s: String, _ size: CGFloat) -> some View {
        let xs = s.split(separator: " ").map(String.init)
        return HStack(spacing: size * 0.75) { ForEach(xs.indices, id: \.self) { Text(xs[$0]).foregroundStyle($0 == xs.count - 1 ? Color.jin : Color.soft) } }
            .font(Serif.font(s, size)).fixedSize()
    }

    /// 宜、忌各一行，两行一起挑同一个字号。rule：每行上面一道细线（大号的小表）。
    private func pair(_ yi: String, _ ji: String, _ sizes: [(Int, CGFloat)], _ k: CGFloat, seal: CGFloat, gap: CGFloat, rule: Bool = false) -> some View {
        let up: [(Int, CGFloat)] = unit > 1.1 ? [(sizes[0].0, sizes[0].1 + 2), (sizes[0].0, sizes[0].1 + 1)] : []
        let all = up + sizes, rows = [(data?.say.yi ?? "宜", yi, Color.green), (data?.say.ji ?? "忌", ji, Color.red)]
        func table(_ per: Int?, _ size: CGFloat) -> some View {
            VStack(spacing: gap * k) {
                ForEach(rows, id: \.0) { mark, text, color in
                    VStack(spacing: 7 * k) {
                        if rule { Color.rule.frame(height: 1) }
                        HStack(alignment: .top, spacing: 8 * k) {
                            Seal(mark: mark, color: color, size: seal * k)
                            Text(per.map { fold(text, $0) } ?? text).font(Serif.font(text, size * k)).foregroundStyle(Color.ink)
                                .lineLimit(per == nil ? 2 : nil).minimumScaleFactor(per == nil ? 0.7 : 1)
                                .padding(.top, max(0, (seal - size * 1.437) / 2) * k)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                    .padding(.bottom, rule ? 7 * k : 0)
                }
            }
        }
        return ViewThatFits {
            ForEach(all.indices.filter { i in rows.allSatisfy { fold($0.1, all[i].0).split(separator: "\n").count <= 2 } }, id: \.self) { table(all[$0].0, all[$0].1) }
            table(nil, all[all.count - 1].1)
        }
    }

    /// 大号撕口下面一条：几点好；定好的事还有几天，没有就说明天。一行放不下两样的，只写要紧的那样。
    /// told：是哪件事上面已经写了，这里往后看一天。
    private func foot(_ data: Almanac, _ day: Almanac.Day, _ told: Bool, _ k: CGFloat) -> some View {
        let left = told ? nil : data.countdown(date)
        let later = data.days.filter { $0.d > day.d }, due = data.next(date)?.d
        let next = later.first { !told || $0.d != due }.map { ($0.d == later[0].d ? data.say.tomorrow : "\($0.w)：") + data.brief($0) }
        let hour = day.h.isEmpty ? nil : "\(data.say.hour) \(day.h)"
        return ViewThatFits(in: .horizontal) {
            ForEach([13, 12, 11] as [CGFloat], id: \.self) { size in
                HStack(spacing: 7 * k) {
                    if let hour {
                        Text(hour).foregroundStyle(Color.soft)
                        Spacer(minLength: 0)
                    }
                    Text(left ?? next ?? "").fontWeight(left == nil ? .regular : .semibold).foregroundStyle(left == nil ? Color.soft : Color.ink)
                }
                .font(.system(size: size * k))
            }
            Text(left ?? hour ?? next ?? "").font(.system(size: 13 * k)).foregroundStyle(Color.soft).minimumScaleFactor(0.7).truncationMode(.middle)
        }
        .lineLimit(1).frame(maxWidth: .infinity, alignment: .leading).frame(height: 38 * k)
        .overlay(alignment: .top) { Dashes().stroke(Color.rule, style: StrokeStyle(lineWidth: 1, dash: [5, 4])).frame(height: 1).padding(.horizontal, -20 * k) }
    }
}

struct Probe: View {
    let t = "2027年3月，宜出行、签约"
    static func w(_ name: String, _ s: String, _ lang: String?) -> String {
        var a: [NSAttributedString.Key: Any] = [NSAttributedString.Key(kCTFontAttributeName as String): CTFontCreateWithName(name as CFString, 14, nil)]
        if let lang { a[NSAttributedString.Key(kCTLanguageAttributeName as String)] = lang }
        return String(format: "%.0f", CTLineGetTypographicBounds(CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: a)), nil, nil, nil))
    }
    func ws(_ n: String) -> String { [nil, "en", "zh-Hans", "zh-Hant"].map { Self.w(n, t, $0) }.joined(separator: "/") }
    func f(_ n: String) -> Font { .custom("WenguaUISerif\(n)-SemiBold", fixedSize: 14) }
    func row(_ a: String, _ x: some View) -> some View {
        HStack(spacing: 4) { Text(a).font(.system(size: 9)).frame(width: 74, alignment: .leading); x.background(Color.yellow.opacity(0.4)); Spacer(minLength: 0) }.lineLimit(1)
    }
    func tagged(_ l: String) -> AttributedString { var s = AttributedString(t); s.languageIdentifier = l; return s }
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("\(Locale.current.identifier) \(Bundle.main.preferredLocalizations.joined()) \(Locale.preferredLanguages.joined(separator: ","))").font(.system(size: 9))
            Text("原 \(ws("WenguaUISerif-SemiBold")) H \(ws("WenguaUISerifH-SemiBold")) C \(ws("WenguaUISerifC-SemiBold"))").font(.system(size: 9))
            Group {
                row("原样", Text(verbatim: t).font(f("")))
                if #available(iOS 17.0, *) {
                    row("排版 简", Text(verbatim: t).font(f("")).typesettingLanguage(.explicit(Locale.Language(identifier: "zh-Hans"))))
                    row("排版 英", Text(verbatim: t).font(f("")).typesettingLanguage(.explicit(Locale.Language(identifier: "en"))))
                    row("排版 日", Text(verbatim: t).font(f("")).typesettingLanguage(.explicit(Locale.Language(identifier: "ja"))))
                }
                row("环境 英", Text(verbatim: t).font(f("")).environment(\.locale, Locale(identifier: "en")))
                row("字上标 英", Text(tagged("en")).font(f("")))
                row("字上标 简", Text(tagged("zh-Hans")).font(f("")))
            }
            Group {
                row("不许压", Text(verbatim: t).font(f("")).fixedSize())
                row("字距 0", Text(verbatim: t).font(f("")).kerning(0))
                row("H 半宽表", Text(verbatim: t).font(f("H")))
                row("C 加连排", Text(verbatim: t).font(f("C")))
                row("系统字", Text(verbatim: t).font(.system(size: 14, weight: .semibold)))
                row("系统宋", Text(verbatim: t).font(.system(size: 14, weight: .semibold, design: .serif)))
                if #available(iOS 17.0, *) { row("H 排版 英", Text(verbatim: t).font(f("H")).typesettingLanguage(.explicit(Locale.Language(identifier: "en")))) }
            }
        }.padding(.horizontal, 10).foregroundStyle(Color.ink)
    }
}
