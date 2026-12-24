import XCTest

/// 照用户的走法：开提醒 → 允许通知 → 回桌面等那条提醒 → 点开；再把小组件加到桌面。每步留图（xcresult 附件）。
final class WidgetCheck: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.wengualabs.huangli")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = false }
    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways
        add(a)
    }
    /// 任意类型、文字含其一的第一个。
    private func hit(_ root: XCUIApplication, _ words: [String], _ wait: TimeInterval = 10) -> XCUIElement? {
        let p = NSPredicate(format: words.map { _ in "label CONTAINS[c] %@" }.joined(separator: " OR "), argumentArray: words)
        let q = root.descendants(matching: .any).matching(p)
        guard q.firstMatch.waitForExistence(timeout: wait) else { return nil }
        return q.allElementsBoundByIndex.last { $0.isHittable } ?? q.firstMatch
    }

    func test1Remind() throws {
        app.launchEnvironment["HUANGLI_JS"] = ProcessInfo.processInfo.environment["HUANGLI_JS"] ?? ""
        app.launch()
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

    private func add(size swipes: Int, _ name: String) {
        XCUIDevice.shared.press(.home)
        sleep(1)
        XCUIDevice.shared.press(.home)
        sleep(1)
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 2.5)
        sleep(1)
        if let edit = hit(home, ["Edit"], 5) { edit.tap(); sleep(1) }
        shot("\(name)-编辑桌面")
        guard let plus = hit(home, ["Add Widget", "添加小组件"]) else { return XCTFail("找不到添加小组件") }
        plus.tap()
        let search = home.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "小组件库没打开")
        search.tap()
        search.typeText("黄历")
        sleep(3)
        shot("\(name)-搜黄历")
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
    func test2Small() { add(size: 0, "6-小号") }
    func test3Medium() {
        add(size: 1, "7-中号")
        guard let w = hit(home, ["搬家还有", "平常办事"], 15) else { return XCTFail("桌面上读不到小组件") }
        w.tap()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "点小组件没有打开 App")
        sleep(4)
        shot("9-点小组件打开")
    }

    /// 从左边缘滑回上一页：iPhone 用户的习惯动作，WKWebView 默认不给。
    func test4EdgeBack() {
        app.launch()
        guard let tab = hit(app, ["推算"], 60) else { return XCTFail("底栏没出来") }
        sleep(6)
        tab.tap()
        XCTAssertNotNil(hit(app, ["八字合婚"], 15), "没到推算页") // App 首版没有解梦，认合婚这张卡
        shot("10-推算页")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.0, dy: 0.5)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)))
        sleep(4)
        shot("11-从左边缘滑回来")
        XCTAssertNil(hit(app, ["八字合婚"], 3), "滑了没有回去")
    }
}
