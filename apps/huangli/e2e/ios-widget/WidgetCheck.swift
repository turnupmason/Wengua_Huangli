import Vision
import XCTest

/// 照用户的走法：开提醒 → 允许通知 → 回桌面等那条提醒 → 点开；再把小组件加到桌面。每步留图（xcresult 附件）。
final class WidgetCheck: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.wengualabs.huangli")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = false }
    func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways
        add(a)
    }
    /// 模拟器这会儿是哪种语言（工作流换的），英文的是空着。
    var lang: String { ProcessInfo.processInfo.environment["HUANGLI_LANG"] ?? "" }
    /// 认图上的字，认出省略号的那几行：字没写完就截掉了（中文系统下自带宋体每个标点后面多空半格，2026-12-25）。
    static func cut(_ image: CGImage) -> [String] {
        let ask = VNRecognizeTextRequest()
        ask.recognitionLanguages = ["zh-Hans", "zh-Hant", "en-US"]
        ask.usesLanguageCorrection = false
        try? VNImageRequestHandler(cgImage: image).perform([ask])
        return (ask.results ?? []).compactMap { $0.topCandidates(1).first?.string }.filter { $0.range(of: "…|⋯|\\.{2,}|·{2,}|・{2,}", options: .regularExpression) != nil }
    }
    /// 桌面上没有哪一行截成「…」。
    func whole(_ name: String) {
        let banner = home.descendants(matching: .any)["NotificationShortLookView"].firstMatch
        if name != "20-锁屏", banner.exists { _ = banner.waitForNonExistence(timeout: 20) } // 用着手机时系统的横幅只给两行，锁屏上才是全的（2026-12-27 看过图）；桌面等它收走，全不全在锁屏那张查
        guard let image = XCUIScreen.main.screenshot().image.cgImage else { return }
        XCTAssertEqual(Self.cut(image).filter { !$0.contains("Apple") && $0.range(of: "分[钟鐘]前|小[时時]前|[刚剛]", options: .regularExpression) == nil } /* 系统自己那条通知（「Apple 智能已就绪…」），不是我们的字；它叠在上面时，底下那条压成一行、和「3分钟前」连着，点开是全的（12-26 看过图） */, [], "\(name)：有字没写完")
    }
    /// 先拿一张真截过字的（商店图第一版）试认字灵不灵：认不出来，后面全绿也不作数。
    func test0Eyes() throws {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "cut", withExtension: "png"))
        let image = try XCTUnwrap(UIImage(contentsOfFile: url.path)?.cgImage)
        XCTAssertGreaterThanOrEqual(Self.cut(image).count, 3, "认不出省略号")
    }
    /// 任意类型、文字含其一的第一个。
    func hit(_ root: XCUIApplication, _ words: [String], _ wait: TimeInterval = 10) -> XCUIElement? {
        let p = NSPredicate(format: words.map { _ in "label CONTAINS[c] %@" }.joined(separator: " OR "), argumentArray: words)
        let q = root.descendants(matching: .any).matching(p)
        guard q.firstMatch.waitForExistence(timeout: wait) else { return nil }
        let on = q.allElementsBoundByIndex.filter { $0.frame.width > 1 && root.frame.contains(CGPoint(x: $0.frame.midX, y: $0.frame.midY)) } // 别页的小组件、藏着的图标不算
        return on.last { $0.isHittable } ?? on.last
    }

    /// 各种大小、深浅、过节、怀着、没资料，用小组件真的代码画成图（Host.swift），存在 Host 的文件夹里，工作流取出来。
    func test0Draw() {
        let host = XCUIApplication()
        host.launch()
        XCTAssertTrue(host.staticTexts["画好了"].waitForExistence(timeout: 180), "图没画完")
    }

    private func launch() {
        app.launchEnvironment["HUANGLI_JS"] = ProcessInfo.processInfo.environment["HUANGLI_JS"] ?? ""
        app.launch()
    }
    /// 只打开一次，让 App 把小组件的资料写好（别的机型不再走提醒那一遍）。
    func test1Open() {
        launch()
        sleep(15)
        shot("0-打开")
    }

    func test1Remind() throws {
        launch()
        let moon = app.switches.containing(NSPredicate(format: "label CONTAINS %@", "初一")).firstMatch
        XCTAssertTrue(moon.waitForExistence(timeout: 60), "提醒页没出来")
        sleep(8) // 慢机器上开关已经读得到、画面还停在加载页（2026-12-22 截图），这时点下去没有反应
        shot("1-提醒页")
        for _ in 0..<4 where moon.frame.maxY > app.frame.height * 0.8 { app.swipeUp(); sleep(1) } // 开关在底栏后面时会点到「推算」（2026-12-22 录像）
        moon.tap()
        // 系统的允许框
        let allow = home.buttons.matching(NSPredicate(format: "label IN %@", ["Allow", "允许"])).firstMatch
        XCTAssertTrue(allow.waitForExistence(timeout: 15), "没有问通知权限")
        shot("2-问权限")
        allow.tap()
        sleep(4)
        shot("3-已打开")
        XCUIDevice.shared.press(.home)
        // 傍晚跑的，每天那句和「初一十五的提醒设好了」并成一条，标题是后一句（2026-12-25 那趟：响了，没认出来）
        let banner = home.descendants(matching: .any).matching(NSPredicate(format: "(label CONTAINS '农历' AND label CONTAINS '周') OR label CONTAINS '提醒设好了'")).firstMatch
        XCTAssertTrue(banner.waitForExistence(timeout: 240), "提醒没有到")
        shot("4-提醒来了")
        banner.tap()
        if !app.wait(for: .runningForeground, timeout: 10) { // 横幅几秒就收走，慢机器上点晚了：照用户的走法，从顶上拉下来再点
            home.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.0)).press(forDuration: 0.1, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.9)))
            sleep(3)
            shot("4-通知中心")
            XCTAssertTrue(banner.waitForExistence(timeout: 15), "通知中心里没有这条提醒")
            // 慢机器上通知中心还在滑就点，第一下常落空（2026-12-24）：没打开就再点那一条的正中
            // 和苹果的通知叠着时，第一下只是摊开，再点可能滑出「打开」钮（2026-12-29 录像）：有就点它
            let go = home.buttons.matching(NSPredicate(format: "label IN %@", ["Open", "打开"])).firstMatch
            for _ in 0..<4 where app.state != .runningForeground { if go.exists && go.isHittable { go.tap() } else { banner.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }; sleep(5) }
        }
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "点提醒没有打开 App")
        sleep(5)
        shot("5-点开")
    }

    /// 回桌面第一页 → 长按 → Edit → 菜单里这一项。长按落在小组件上，先弹它自己的菜单，多点一次「Edit Home Screen」。
    private func menu(_ item: [String]) -> XCUIElement? {
        XCUIDevice.shared.press(.home)
        sleep(1)
        XCUIDevice.shared.press(.home)
        sleep(1)
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 2.5)
        sleep(1)
        for _ in 0..<3 {
            if let x = hit(home, item, 3) { return x }
            hit(home, ["Edit", "编辑", "編輯"], 5)?.tap()
            sleep(1)
        }
        return hit(home, item, 3)
    }

    private func add(size swipes: Int, _ name: String, again: Int = 3) {
        guard let plus = menu(["Add Widget", "添加小组件", "加入小工具"]) else { shot("\(name)-编辑桌面"); return XCTFail("找不到添加小组件") }
        plus.tap()
        let search = home.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "小组件库没打开")
        search.tap()
        search.typeText(lang == "zh-Hant" ? "黃曆" : "黄历")
        sleep(3)
        shot("\(name)-搜黄历")
        if again > 0, home.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'No Results' OR label CONTAINS '无结果' OR label CONTAINS '没有结果' OR label CONTAINS '無結果' OR label CONTAINS '沒有結果'")).firstMatch.exists { // 刚装好，系统还没登记小组件：等一会儿再搜
            hit(home, ["Close", "关闭", "關閉"], 3)?.tap()
            sleep(25)
            return add(size: swipes, name, again: again - 1)
        }
        guard let cell = hit(home, ["问卦•黄历", "今日黄历", "問卦•黃曆", "今日黃曆"]) else { return XCTFail("搜不到问卦•黄历") }
        cell.tap()
        sleep(2)
        for _ in 0..<swipes { home.swipeLeft(); sleep(1) }
        shot("\(name)-选大小")
        guard let ok = hit(home, ["Add Widget", "添加小组件", "加入小工具"]) else { return XCTFail("加不上") }
        ok.tap()
        sleep(2)
        XCUIDevice.shared.press(.home)
        sleep(3)
        shot("\(name)-在桌面")
    }
    // 小组件库里的次序：今日黄历小、中，撕历小、中、大
    func test2Small() { add(size: 0, "6-小号") }
    func test3Medium() {
        add(size: 1, "7-中号")
        guard let w = hit(home, ["搬家还有", "平常办事"], 15) else { return XCTFail("桌面上读不到小组件") }
        w.tap()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "点小组件没有打开 App")
        sleep(4)
        shot("9-点小组件打开")
    }
    /// 「撕历」三种大小各加一个，点大号打开 App。
    func test4Tear() {
        add(size: 2, "10-撕历小号")
        add(size: 3, "11-撕历中号")
        add(size: 4, "12-撕历大号")
        home.swipeLeft()
        sleep(2)
        shot("13-桌面第二页")
        whole("13-桌面第二页")
        XCUIDevice.shared.press(.home)
        sleep(2)
        let page = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '忌：'")).firstMatch
        XCTAssertTrue(page.waitForExistence(timeout: 15), "桌面上读不到撕历")
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35)).tap() // 大号在第一页最上面；整页是一个读屏标签，按标签点系统说没有落点
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "点撕历没有打开 App")
        sleep(4)
        shot("14-点撕历打开")
    }

    /// 在日本的（页面的时区换成东京）：「撕历」抬头右端多两个字的六曜，点它进讲六曜那一段，不进今日页。看完换回来，后面几步照旧。
    /// shortcut: 模拟器自己的时区没换，东京已经是明天的那几个钟头（世界时 15 点以后）跑，桌面会是没资料的样子；要常跑再改成换系统时区。
    func test4Yao() {
        let js = ProcessInfo.processInfo.environment["HUANGLI_JS"] ?? ""
        app.launchEnvironment["HUANGLI_JS"] = js + ";(()=>{const p=Intl.DateTimeFormat.prototype,o=p.resolvedOptions;p.resolvedOptions=function(){return{...o.call(this),timeZone:'Asia/Tokyo'}}})()"
        app.launch()
        sleep(20)
        shot("14-六曜-今日页")
        XCUIDevice.shared.press(.home)
        sleep(1)
        XCUIDevice.shared.press(.home)
        sleep(5)
        shot("14-六曜-在桌面")
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.86, dy: 0.128)).tap()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "点六曜没有打开 App")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS '六曜'")).firstMatch.waitForExistence(timeout: 20), "点六曜没进讲六曜那一段")
        sleep(3)
        shot("14-六曜-点开")
        app.terminate()
        launch()
        sleep(15)
    }

    /// 桌面两页都留图。
    private func pages(_ name: String) {
        for _ in 0..<3 { XCUIDevice.shared.press(.home); sleep(1) } // 关小组件库、退出编辑、回第一页
        sleep(8) // 刚换样子，系统要重画一遍，早了拍到的是黑块、灰条
        shot("\(name)-1")
        whole("\(name)-1")
        home.swipeLeft()
        sleep(5)
        shot("\(name)-2")
        whole("\(name)-2")
    }
    /// 桌面长按 → Edit → Customize：图标和小组件换成深色、透明、带色，各看一遍。
    func test5Looks() {
        continueAfterFailure = true // 一种样子截了字，别的样子照看
        for (word, name) in [(["Default", "默认", "預設"], "15-桌面选平常"), (["Dark", "深色"], "15-桌面选深色"), (["Clear", "透明", "清透", "通透"], "16-桌面选透明"), (["Tinted", "色调", "着色", "染色", "色調", "著色"], "17-桌面选带色")] {
            guard let c = menu(["Customize", "自定义", "自訂"]) else { return XCTFail("找不到 Customize") }
            c.tap()
            sleep(2)
            guard let look = hit(home, word, 8) else { shot("\(name)-没找到"); continue }
            look.tap()
            sleep(2)
            shot("\(name)-选")
            pages(name)
        }
    }

    /// 锁屏：长按 → Customize → Add Widgets → 问卦•黄历。系统的叫法常变，走不下去的留图和屏上读到的字，不算没过。
    func test6Lock() {
        let poster = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
        func note(_ name: String) {
            shot(name)
            for (n, a) in [("桌面", home), ("壁纸", poster)] where a.state == .runningForeground {
                let t = XCTAttachment(string: a.debugDescription)
                t.name = "\(name)-\(n)"
                t.lifetime = .keepAlways
                add(t)
            }
        }
        func tap(_ words: [String]) -> Bool {
            for a in [poster, home] where a.state == .runningForeground {
                if let x = hit(a, words, 4) { x.tap(); sleep(3); return true }
            }
            return false
        }
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.perform(lock)
        sleep(3)
        XCUIDevice.shared.perform(lock) // 再按一下亮屏，停在锁屏
        sleep(3)
        note("20-锁屏")
        whole("20-锁屏")
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 2.5)
        sleep(4)
        note("21-锁屏-长按")
        guard tap(["Customize"]) else { return }
        note("22-锁屏-自定义")
        if tap(["Lock Screen"]) { note("23-锁屏-选锁屏") }
        guard tap(["Add Widget"]) else { return }
        note("24-锁屏-加小组件")
        for _ in 0..<4 { if tap(["问卦•黄历", "問卦•黃曆"]) { break }; (poster.state == .runningForeground ? poster : home).swipeUp(); sleep(1) }
        note("25-锁屏-问卦黄历")
        _ = tap(["冬月", "腊月", "正月", "平常办事", "今日黄历"])
        note("26-锁屏-加上")
        sleep(5)
        note("26-锁屏-画出来")
        _ = tap(["Close"])
        note("27-锁屏-关上")
        guard tap(["Done"]) else { return }
        note("27-锁屏-好了")
    }

    /// 换成中文系统以后：小组件库里五张（名字、介绍跟着换）、打开 App 让它重写一次资料、桌面两页。桌面上的五个是英文系统那一遍加好的。
    func test1Zh() {
        continueAfterFailure = true
        launch()
        sleep(20)
        shot("40-App")
        guard let plus = menu(["Add Widget", "添加小组件", "加入小工具"]) else { shot("41-编辑桌面"); return XCTFail("找不到添加小组件") }
        plus.tap()
        let search = home.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "小组件库没打开")
        search.tap()
        search.typeText(lang == "zh-Hant" ? "黃曆" : "黄历")
        sleep(3)
        shot("41-库-搜")
        if let cell = hit(home, ["问卦•黄历", "今日黄历", "問卦•黃曆", "今日黃曆"]) {
            cell.tap()
            sleep(2)
            for i in 1...5 {
                shot("42-库-\(i)")
                whole("42-库-\(i)")
                home.swipeLeft()
                sleep(1)
            }
        } else { XCTFail("搜不到问卦•黄历") }
        pages("43-桌面")
    }
    /// 锁屏上那块（英文那一遍加好的）。
    func test9Lock() {
        XCUIDevice.shared.press(.home)
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.perform(lock)
        sleep(3)
        XCUIDevice.shared.perform(lock)
        sleep(5)
        shot("44-锁屏")
        whole("44-锁屏")
    }

    /// 每天那条到了，锁屏上标题写不写得完（通知要先允许过，test1Remind）。开页脚本把它定在三分钟后。
    func test9Title() {
        launch()
        sleep(25)
        shot("45-锁屏标题-App")
        XCUIDevice.shared.press(.home)
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.perform(lock)
        sleep(200)
        XCUIDevice.shared.perform(lock)
        sleep(4)
        shot("45-锁屏标题")
        whole("45-锁屏标题")
    }

    /// 系统深色（工作流边跑边切，测试一开头会把外观改回浅色）：桌面两页，再点开 App。
    func test7Dark() {
        pages("18-深色桌面")
        app.launch()
        sleep(12)
        shot("19-深色-App")
    }
}
