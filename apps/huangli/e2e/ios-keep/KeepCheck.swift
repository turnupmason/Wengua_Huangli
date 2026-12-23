import XCTest

/// 照用户的走法：Safari 打开 → 分享 → 添加到主屏幕 → 从桌面图标打开。每步留图；页面收到什么由服务器日志核对。
final class KeepCheck: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    override func setUp() { continueAfterFailure = false }
    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways
        add(a)
    }
    private func tapFirst(_ root: XCUIApplication, _ words: [String], _ wait: TimeInterval = 8) -> Bool {
        let p = NSPredicate(format: words.map { _ in "label ==[c] %@ OR identifier ==[c] %@" }.joined(separator: " OR "), argumentArray: words.flatMap { [$0, $0] })
        let q = root.descendants(matching: .any).matching(p)
        guard q.firstMatch.waitForExistence(timeout: wait) else { return false }
        let x = q.allElementsBoundByIndex.last { $0.isHittable } ?? q.firstMatch
        x.tap()
        return true
    }
    private func addToHome(_ url: String, _ icon: String, _ wait: UInt32 = 12) {
        XCUIDevice.shared.system.open(URL(string: url)!)
        XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 60))
        sleep(wait)
        _ = tapFirst(safari, ["Continue", "继续"], 2)
        shot("\(icon)-1-Safari")
        // 新版 Safari 分享按钮收在「⋯」里
        if !tapFirst(safari, ["ShareButton", "Share"], 5) {
            // iOS 26 收在右下角「⋯」；左边的页面菜单（PageFormatMenuButton）里没有
            let more = safari.buttons.matching(NSPredicate(format: "label == %@ AND identifier != %@", "More", "MoreMenuItem")).firstMatch
            XCTAssertTrue(more.waitForExistence(timeout: 5), "找不到分享\n\(safari.debugDescription)")
            more.tap()
            sleep(2); shot("\(icon)-2-更多")
            XCTAssertTrue(tapFirst(safari, ["ShareButton", "Share"], 5), "更多里没有分享\n\(safari.debugDescription)")
        }
        sleep(3)
        shot("\(icon)-3-分享")
        let row = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", "Add to Home Screen")).firstMatch
        for _ in 0..<5 where !(row.exists && row.isHittable) { safari.swipeUp(); sleep(1) }
        if !row.exists { _ = tapFirst(safari, ["View More", "More"], 3); sleep(2); for _ in 0..<4 where !(row.exists && row.isHittable) { safari.swipeUp(); sleep(1) } }
        shot("\(icon)-4-找到添加")
        XCTAssertTrue(row.exists, "分享里没有添加到主屏幕\n\(safari.debugDescription)")
        row.tap()
        sleep(4)
        shot("\(icon)-5-添加页")
        XCTAssertTrue(tapFirst(safari, ["Add"], 10), "没有「添加」\n\(safari.debugDescription)")
        sleep(4)
        XCUIDevice.shared.press(.home); sleep(2)
        let app = home.icons[icon]
        for _ in 0..<4 where !(app.exists && app.isHittable) { home.swipeLeft(); sleep(1) }
        shot("\(icon)-6-桌面")
        XCTAssertTrue(app.exists, "桌面上没有图标 \(icon)")
        app.tap()
        sleep(wait)
        shot("\(icon)-7-从图标打开")
        XCUIDevice.shared.press(.home); sleep(2)
    }
    let probe = "http://127.0.0.1:5199/probe.html"
    func testA_old() { addToHome("\(probe)?m=old", "Pold") }
    func testB_data() { addToHome("\(probe)?m=data", "Pdata") }
    func testC_blob() { addToHome("\(probe)?m=blob", "Pblob") }
    func testD_nostart() { addToHome("\(probe)?m=nostart", "Pnostart") }
    /// 真的页面：Safari 里填好生日，加到主屏幕，从图标打开还在
    func testF_app() {
        addToHome("http://127.0.0.1:5180/e2e/ios-keep/seed.html", "问卦•黄历", 40)
        home.icons["问卦•黄历"].tap(); sleep(6)
        let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
        let me = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "属虎")).firstMatch
        XCTAssertTrue(me.waitForExistence(timeout: 30), "从图标打开没有带上生日")
        shot("真页面-带过来了")
    }
    func testE_long() { addToHome("\(probe)?m=data&n=6000", "Pdata") }
}
