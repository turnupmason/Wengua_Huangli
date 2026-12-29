import SwiftUI
import UserNotifications
import WidgetKit

/// 照小组件真的代码把每种格子画成图：四种 iPhone 的大小、深浅、系统字放大、过节、怀着、没资料（days.json）。桌面上一次只能看一种，这里一次看全。
/// 边距照模拟器桌面量的 18；带色、透明是系统自己染的，这里画不出来，看 WidgetCheck 的 test5Looks。
struct Case: Decodable { let name, day: String; let data: Almanac? }
struct Phone { let name: String; let small, medium, large: CGFloat }

@main struct Host: App {
    var body: some Scene { WindowGroup { if let url = ProcessInfo.processInfo.environment["HUANGLI_OPEN"].flatMap(URL.init) { Opening(url: url) } else { Drawing() } } }
}

/// 对照用：什么都没有的原生 App，照苹果的写法打开手机设置（AppCheck.swift 的 bare）。
struct Opening: View {
    let url: URL
    var body: some View {
        Text("在打开").task {
            _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert])
            try? await Task.sleep(for: .seconds(2))
            await UIApplication.shared.open(url)
        }
    }
}

struct Drawing: View {
    @State private var said = "在画"
    var body: some View {
        Text(said).task { await run() }
    }

    @MainActor private func run() {
        let url = Bundle.main.url(forResource: "days", withExtension: "json")!
        let all = try! JSONDecoder().decode([Case].self, from: Data(contentsOf: url))
        let phones = [Phone(name: "17", small: 164, medium: 349, large: 365), Phone(name: "17ProMax", small: 170, medium: 364, large: 382),
                      Phone(name: "390宽", small: 158, medium: 338, large: 354), Phone(name: "SE", small: 148, medium: 321, large: 324)]
        for p in phones { draw(all, "\(p.name)-浅", p, .light, .large) }
        draw(all, "17-深", phones[0], .dark, .large)
        draw(all, "17-大字", phones[0], .light, .xxLarge)
        draw(all, "SE-大字", phones[3], .light, .xxLarge)
        said = "画好了"
    }

    @MainActor private func draw(_ all: [Case], _ name: String, _ phone: Phone, _ scheme: ColorScheme, _ type: DynamicTypeSize) {
        let out = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        for (part, some) in [("1", Array(all.prefix(5))), ("2", Array(all.dropFirst(5)))] {
            let r = ImageRenderer(content: Board(cases: some, phone: phone).environment(\.colorScheme, scheme).dynamicTypeSize(type))
            r.scale = 2
            try? r.uiImage?.pngData()?.write(to: out.appendingPathComponent("画-\(name)-\(part).png"))
        }
    }
}

struct Board: View {
    let cases: [Case]
    let phone: Phone
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(cases, id: \.name) { c in
                let date = noon(c.day)
                HStack(alignment: .top, spacing: 10) {
                    Text(c.name).font(.system(size: 12)).foregroundStyle(.white).frame(width: 40)
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 10) {
                            today(c, date, .systemSmall, phone.small)
                            today(c, date, .systemMedium, phone.medium)
                            AlmanacView(data: c.data, date: date, family: .accessoryRectangular).frame(width: 160, height: 72).foregroundStyle(.white)
                        }
                        HStack(spacing: 10) {
                            tear(c, date, .systemSmall, phone.small, phone.small)
                            tear(c, date, .systemMedium, phone.medium, phone.small)
                        }
                    }
                    tear(c, date, .systemLarge, phone.medium, phone.large)
                }
            }
        }
        .padding(16).background(Color(white: 0.45))
    }
    private func noon(_ s: String) -> Date {
        let p = s.split(separator: "-").compactMap { Int($0) }
        return Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12))!
    }
    private func today(_ c: Case, _ date: Date, _ family: WidgetFamily, _ width: CGFloat) -> some View {
        AlmanacView(data: c.data, date: date, family: family).padding(18).frame(width: width, height: phone.small)
            .background { Leaf() }.clipShape(RoundedRectangle(cornerRadius: 26))
    }
    private func tear(_ c: Case, _ date: Date, _ family: WidgetFamily, _ width: CGFloat, _ height: CGFloat) -> some View {
        TearView(data: c.data, date: date, family: family).frame(width: width, height: height)
            .background { TearLeaf(red: c.data?.day(date)?.r == true, family: family) }.clipShape(RoundedRectangle(cornerRadius: 26))
    }
}
