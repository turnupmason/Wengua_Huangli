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
        let day = entry.data?.day(entry.date)
        let url = family == .systemSmall && day?.p == true ? Almanac.share : URL(string: "huangli://today")
        let view = TearView(data: entry.data, date: entry.date, family: family).dynamicTypeSize(...DynamicTypeSize.xxLarge).widgetURL(url)
        let leaf = TearLeaf(red: day?.r == true, family: family)
        if #available(iOS 17.0, *) {
            view.containerBackground(for: .widget) { leaf }
        } else {
            view.background { leaf }
        }
    }
}
