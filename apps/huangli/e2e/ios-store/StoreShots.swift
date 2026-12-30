import XCTest

/// 商店图里小组件那两张：把「撕历」大号、「今日黄历」中号摆上桌面，锁屏也加一个，再各拍一张（.github/workflows/ios-store.yml）。
/// 走法照 e2e/ios-widget/WidgetCheck.swift；加的时候系统是英文，拍的时候换成中文。
final class StoreShots: XCTestCase {
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let poster = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")

    override func setUp() { continueAfterFailure = false }
    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways
        add(a)
    }
    private func hit(_ root: XCUIApplication, _ words: [String], _ wait: TimeInterval = 8) -> XCUIElement? {
        let p = NSPredicate(format: words.map { _ in "label CONTAINS[c] %@" }.joined(separator: " OR "), argumentArray: words)
        let q = root.descendants(matching: .any).matching(p)
        guard q.firstMatch.waitForExistence(timeout: wait) else { return nil }
        return q.allElementsBoundByIndex.last { $0.isHittable } ?? q.firstMatch
    }
    private func goHome() { for _ in 0..<2 { XCUIDevice.shared.press(.home); sleep(1) } }

    /// 小组件库里的次序：今日黄历小、中，撕历小、中、大。
    /// 刚装上的 App，系统要过一阵才把它的小组件登记进库，搜出来是「No Results」（2026-12-24 第一趟）：没有就退出去等一等再搜。
    private func put(_ swipes: Int, _ name: String) {
        for _ in 0..<8 where !find(name) { goHome(); sleep(20) }
        guard let cell = found else { shot("加-\(name)-搜"); return XCTFail("搜不到问卦•黄历") }
        cell.tap()
        sleep(2)
        for _ in 0..<swipes { home.swipeLeft(); sleep(1) }
        shot("加-\(name)")
        guard let ok = hit(home, ["Add Widget"]) else { return XCTFail("加不上") }
        ok.tap()
        sleep(2)
        goHome()
        sleep(2)
        shot("加好-\(name)")
        found = nil
    }
    private var found: XCUIElement?
    private func find(_ name: String) -> Bool {
        if found != nil { return true }
        goHome()
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 2.5)
        sleep(1)
        var plus = hit(home, ["Add Widget"], 3)
        for _ in 0..<3 where plus == nil { hit(home, ["Edit"], 5)?.tap(); sleep(1); plus = hit(home, ["Add Widget"], 3) }
        guard let plus else { shot("加-\(name)-编辑"); XCTFail("找不到添加小组件"); return false }
        plus.tap()
        let search = home.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "小组件库没打开")
        search.tap()
        search.typeText("黄历")
        sleep(3)
        if let cell = hit(home, ["问卦•黄历", "今日黄历"]), cell.isHittable { found = cell } // 库里没有时搜到的是桌面上那个图标，点不着
        return found != nil
    }
    func testAdd() { put(4, "撕历大号"); put(1, "今日黄历中号") }

    private func lockScreen() {
        let lock = NSSelectorFromString("pressLockButton")
        goHome()
        XCUIDevice.shared.perform(lock)
        sleep(3)
        XCUIDevice.shared.perform(lock) // 再按一下亮屏，停在锁屏
        sleep(3)
    }
    /// 锁屏 → 长按 → Customize → 加「今日黄历」那一条。系统的叫法常变，走不下去留图、留屏上读到的字。
    func testLock() {
        func note(_ name: String) {
            shot(name)
            for (n, a) in [("桌面", home), ("壁纸", poster)] where a.state == .runningForeground {
                let t = XCTAttachment(string: a.debugDescription)
                t.name = "\(name)-\(n)"; t.lifetime = .keepAlways
                add(t)
            }
        }
        func tap(_ words: [String]) -> Bool {
            for a in [poster, home] where a.state == .runningForeground {
                if let x = hit(a, words, 4) { x.tap(); sleep(3); return true }
            }
            return false
        }
        lockScreen()
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 2.5)
        sleep(4)
        note("锁屏-1-长按")
        guard tap(["Customize"]) else { return XCTFail("没有 Customize") }
        _ = tap(["Lock Screen"])
        note("锁屏-2-自定义")
        guard tap(["Add Widget"]) else { return XCTFail("没有 Add Widgets") }
        note("锁屏-3-加")
        for _ in 0..<4 { if tap(["问卦•黄历"]) { break }; (poster.state == .runningForeground ? poster : home).swipeUp(); sleep(1) }
        note("锁屏-4-问卦黄历")
        _ = tap(["平常办事", "搬家还有", "今日黄历"])
        note("锁屏-5-加上")
        _ = tap(["Close"])
        // 关掉 App 那张，底下还有一张「Add Widgets」单子盖着 Done：捏着顶上的小横条往下拉走
        for a in [poster, home] where a.state == .runningForeground {
            if let bar = hit(a, ["Sheet Grabber"], 3) { bar.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.1, thenDragTo: a.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.98))); sleep(2); break }
        }
        guard tap(["Done"]) else { note("锁屏-没有Done"); return XCTFail("没有 Done") }
        note("锁屏-6-好了")
    }

    /// 刚换过语言，图标名的影子偶尔还是旧字（2026-12-29 简体、繁体各碰到一回）：翻页、开关一次再各截一张备着，成品挑没有重影的。
    func testHomeShot() {
        goHome(); sleep(4); shot("5-小组件")
        home.swipeLeft(); sleep(2); goHome(); sleep(3); shot("备-5-翻页后")
        let app = XCUIApplication(bundleIdentifier: "com.apple.Preferences"); app.launch(); sleep(3); goHome(); sleep(4); shot("备-5-开关后")
    }
    func testLockShot() { lockScreen(); shot("11-锁屏") }
}
