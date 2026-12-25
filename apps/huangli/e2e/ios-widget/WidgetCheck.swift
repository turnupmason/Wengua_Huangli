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

    func testProbeAdd() { add(size: 4, "探") }
    func testProbeShot() { XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(6); shot("桌面") ; XCUIApplication().launch(); sleep(25); shot("里面") }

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
        let banner = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", "农历", "周")).firstMatch
        XCTAssertTrue(banner.waitForExistence(timeout: 240), "提醒没有到")
        shot("4-提醒来了")
        banner.tap()
        if !app.wait(for: .runningForeground, timeout: 10) { // 横幅几秒就收走，慢机器上点晚了：照用户的走法，从顶上拉下来再点
            home.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.0)).press(forDuration: 0.1, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.9)))
            sleep(3)
            shot("4-通知中心")
            XCTAssertTrue(banner.waitForExistence(timeout: 15), "通知中心里没有这条提醒")
            // 慢机器上通知中心还在滑就点，第一下常落空（2026-12-24）：没打开就再点那一条的正中
            for _ in 0..<4 where app.state != .runningForeground { banner.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(5) }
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
            hit(home, ["Edit"], 5)?.tap()
            sleep(1)
        }
        return hit(home, item, 3)
    }

    private func add(size swipes: Int, _ name: String, again: Int = 3) {
        guard let plus = menu(["Add Widget", "添加小组件"]) else { shot("\(name)-编辑桌面"); return XCTFail("找不到添加小组件") }
        plus.tap()
        let search = home.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "小组件库没打开")
        search.tap()
        search.typeText("黄历")
        sleep(3)
        shot("\(name)-搜黄历")
        if again > 0, home.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'No Results'")).firstMatch.exists { // 刚装好，系统还没登记小组件：等一会儿再搜
            hit(home, ["Close"], 3)?.tap()
            sleep(25)
            return add(size: swipes, name, again: again - 1)
        }
        guard let cell = hit(home, ["问卦•黄历", "今日黄历"]) else { return XCTFail("搜不到问卦•黄历") }
        cell.tap()
        sleep(2)
        for _ in 0..<swipes { home.swipeLeft(); sleep(1) }
        shot("\(name)-选大小")
        guard let ok = hit(home, ["Add Widget", "添加小组件"]) else { return XCTFail("加不上") }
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
        XCUIDevice.shared.press(.home)
        sleep(1)
        XCUIDevice.shared.press(.home)
        sleep(3)
        shot("\(name)-1")
        home.swipeLeft()
        sleep(2)
        shot("\(name)-2")
    }
    /// 桌面长按 → Edit → Customize：图标和小组件换成深色、透明、带色，各看一遍。
    func test5Looks() {
        for (word, name) in [("Dark", "15-桌面选深色"), ("Clear", "16-桌面选透明"), ("Tinted", "17-桌面选带色")] {
            guard let c = menu(["Customize"]) else { return XCTFail("找不到 Customize") }
            c.tap()
            sleep(2)
            guard let look = hit(home, [word], 8) else { shot("\(name)-没找到"); continue }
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
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 2.5)
        sleep(4)
        note("21-锁屏-长按")
        guard tap(["Customize"]) else { return }
        note("22-锁屏-自定义")
        if tap(["Lock Screen"]) { note("23-锁屏-选锁屏") }
        guard tap(["Add Widget"]) else { return }
        note("24-锁屏-加小组件")
        for _ in 0..<4 { if tap(["问卦•黄历"]) { break }; (poster.state == .runningForeground ? poster : home).swipeUp(); sleep(1) }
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

    /// 系统深色（工作流边跑边切，测试一开头会把外观改回浅色）：桌面两页，再点开 App。
    func test7Dark() {
        pages("18-深色桌面")
        app.launch()
        sleep(12)
        shot("19-深色-App")
    }
}
