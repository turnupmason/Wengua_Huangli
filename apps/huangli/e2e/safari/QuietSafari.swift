import XCTest

/// 逐屏走一遍之前（e2e/safari/ios-walk.sh）：把 Safari 自己的新手提示（「查看书签、共享菜单和打开标签页」）和系统弹窗点掉，
/// 再重开 Safari 看还出不出来；重开后连着两回干净才算过。2026-12-25：它盖住了 1443 张图的下半截和底栏。
/// 借 e2e/ios-store 那个工程编译（project.yml）。
final class QuietSafari: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    private func note(_ name: String) {
        let tree = XCTAttachment(string: safari.debugDescription), pic = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        for (a, n) in [(tree, "树"), (pic, "图")] { a.name = "\(name)-\(n)"; a.lifetime = .keepAlways; add(a) }
    }
    /// 网页里的「关闭」不算，网址栏里「停止加载」那个叉（也叫「关闭」）也不算：只点 Safari 和系统的提示
    private func closers() -> [XCUIElement] {
        let p = NSPredicate(format: "label IN %@", ["关闭", "关闭提示", "以后", "暂不", "以后再说", "不允许", "继续", "Close", "Not Now", "Continue", "Don’t Allow"])
        let web = Set(safari.webViews.buttons.matching(p).allElementsBoundByIndex.map { "\($0.frame)" })
        return safari.buttons.matching(p).allElementsBoundByIndex.filter { $0.identifier != "StopButton" && $0.isHittable && !web.contains("\($0.frame)") }
            + home.alerts.buttons.matching(p).allElementsBoundByIndex
    }
    func testQuiet() {
        continueAfterFailure = false
        var clean = 0
        for round in 1...7 {
            if round == 1 { safari.activate() } else { safari.terminate(); safari.open(URL(string: "http://127.0.0.1:5198/#/today")!) } // 头一回看热身时弹出来的，先别关 Safari
            sleep(round == 1 ? 5 : 12)
            note("第\(round)回")
            let found = closers()
            print("第\(round)回：要关的 \(found.count) 个 \(found.map { $0.label })")
            clean = found.isEmpty && round > 1 ? clean + 1 : 0
            if clean == 2 { return }
            for x in found where x.exists && x.isHittable { x.tap(); sleep(2) }
            if !found.isEmpty { note("第\(round)回-关了") }
        }
        XCTFail("Safari 的提示关不掉")
    }
}
