import SwiftUI
import WidgetKit

/// 桌面与锁屏小组件（D-0038 第四节）。只读 App 写好的本机文件，不联网；每天零点换一天。
struct Entry: TimelineEntry { let date: Date; let data: Almanac? }

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: Almanac.load()) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(placeholder(in: context)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let data = Almanac.load()
        let cal = data?.calendar ?? .current
        let now = Date()
        let start = cal.startOfDay(for: now)
        // 往后七天各排一条，到期系统会再来要；App 每次打开也会重排
        let later = (1...7).compactMap { cal.date(byAdding: .day, value: $0, to: start) }
        completion(Timeline(entries: ([now] + later).map { Entry(date: $0, data: data) }, policy: .atEnd))
    }
}

struct EntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry
    var body: some View {
        // 系统字放到再大也只跟到 xxLarge：小组件的格子不会跟着长
        let view = AlmanacView(data: entry.data, date: entry.date, family: family).dynamicTypeSize(...DynamicTypeSize.xxLarge).widgetURL(URL(string: "huangli://today"))
        if #available(iOS 17.0, *) {
            view.containerBackground(for: .widget) { Leaf() }
        } else {
            view.padding(family == .systemSmall || family == .systemMedium ? 16 : 0).background { Leaf() }
        }
    }
}

/// 日签的底：纸色，顶上一道墨色抬头。
struct Leaf: View {
    var body: some View { Color.leaf.overlay(alignment: .top) { Color.band.frame(height: 7) } }
}

@main
struct HuangliWidgets: WidgetBundle {
    var body: some Widget {
        HuangliWidget()
        TearWidget()
    }
}

struct HuangliWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HuangliWidget", provider: Provider()) { EntryView(entry: $0) }
            .configurationDisplayName("今日黄历")
            .description("宜什么、几点好，定好的日子还有几天。") // 小组件库里一行二十个字，长了会把「倒数」拆成两行
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

/// 「撕历」：和「分享这一天」那张图一个样子（src/domain/shareImage.ts drawTodayShort），每天零点换一页（r31：有它就天天看）。
struct TearWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HuangliTear", provider: Provider()) { TearEntry(entry: $0) }
            .configurationDisplayName("撕历")
            .description("大号日子、竖排农历、一行宜一行忌。")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
            .contentMarginsDisabled()
    }
}

struct TearEntry: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry
    var body: some View {
        let view = TearView(data: entry.data, date: entry.date, family: family).dynamicTypeSize(...DynamicTypeSize.xxLarge).widgetURL(URL(string: "huangli://today"))
        let leaf = TearLeaf(red: entry.data?.day(entry.date)?.r == true, family: family)
        if #available(iOS 17.0, *) {
            view.containerBackground(for: .widget) { leaf }
        } else {
            view.background { leaf }
        }
    }
}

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
                switch family {
                case .systemSmall: small(day, known != nil, k)
                case .systemMedium: medium(day, known != nil, k)
                default: large(day, known != nil, k)
                }
            }
            .frame(width: g.size.width, height: g.size.height)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: spoken(day, known != nil)))
    }

    private func month(_ day: Almanac.Day) -> String {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        return family == .systemSmall ? "\(p[1])月" : "\(p[0])年\(p[1])月"
    }
    private func spoken(_ day: Almanac.Day, _ known: Bool) -> String {
        let p = day.d.split(separator: "-").compactMap { Int($0) }
        let head = "\(p[1])月\(p[2])日 \(day.w) \(day.l) \(day.e ?? "")"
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
                    pair(short(day.yi.prefix(2).joined(separator: "、"), day.y), short(day.ji.joined(separator: "、"), day.j), [(99, 14), (99, 13), (9, 14), (6, 14), (9, 13), (6, 13), (9, 12), (10, 11)], k, seal: 21, gap: 10)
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
        VStack(spacing: 0) {
            Spacer(minLength: 6 * k)
            hero(day, 116 * k, 20 * k, 16 * k)
            Spacer(minLength: 6 * k)
            if known, let data {
                if let g = day.g { ganzhi(g, 14 * k) }
                Spacer(minLength: 4 * k)
                Fit(text: day.o ?? day.t, lines: 2, tries: tries([(14, 19), (14, 17.5), (14, 16)], day.o ?? day.t, k))
                    .foregroundStyle(Color.ink).multilineTextAlignment(.center).layoutPriority(1)
                Spacer(minLength: 4 * k)
                pair(day.yi.prefix(4).joined(separator: "、"), day.ji.joined(separator: "、"), [(99, 15), (99, 14), (18, 15), (18, 14), (18, 13)], k, seal: 21, gap: 0, rule: true)
                    .layoutPriority(2)
                foot(data, day, k)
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
        let half: CGFloat? = family == .systemMedium ? nil : .infinity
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

    /// 大号撕口下面一条：几点好；定好的事还有几天，没有就说明天。
    private func foot(_ data: Almanac, _ day: Almanac.Day, _ k: CGFloat) -> some View {
        HStack(spacing: 12 * k) {
            if !day.h.isEmpty {
                Text("\(data.say.hour) \(day.h)").foregroundStyle(Color.soft)
                Spacer(minLength: 0)
            }
            if let left = data.countdown(date) {
                Text(left).fontWeight(.semibold).foregroundStyle(Color.ink)
            } else if let next = data.days.first(where: { $0.d > day.d }) {
                Text("\(data.say.tomorrow)\(data.brief(next))").foregroundStyle(Color.soft)
            }
        }
        .font(.system(size: 13 * k)).lineLimit(1).minimumScaleFactor(0.8)
        .frame(maxWidth: .infinity, alignment: .leading).frame(height: 38 * k)
        .overlay(alignment: .top) { Dashes().stroke(Color.rule, style: StrokeStyle(lineWidth: 1, dash: [5, 4])).frame(height: 1).padding(.horizontal, -20 * k) }
    }
}
