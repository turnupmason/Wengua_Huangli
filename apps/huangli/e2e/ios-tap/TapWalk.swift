import XCTest

/// 用手指点一遍页面里的 JS 点不到的东西：软键盘、日期和时间滚轮、系统下拉、权限框、分享单、日历、打印预览、左缘右滑（.github/workflows/ios-tap.yml）。
/// 同一份在 Safari 和装好的 App 里各走一遍（环境变量 TAP_APP）。每步留图，图还是要人看；这里只断言量得出的：键盘没盖住正在填的那格、收了键盘顶栏在原处。
final class TapWalk: XCTestCase {
    static let inApp = ProcessInfo.processInfo.environment["TAP_APP"] == "1"
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let app = XCUIApplication(bundleIdentifier: inApp ? "com.wengualabs.huangli" : "com.apple.mobilesafari")
    var web: XCUIElement { app.webViews.firstMatch }
    var tall: CGFloat { app.frame.height }
    /// 虚构资料
    static let me = ["huangli.jia.v2": #"{"cur":0,"sets":[{"name":"我家","birth":"1996-06-15","single":true}]}"#]
    static let two = ["huangli.jia.v2": #"{"cur":0,"sets":[{"name":"我们","birth":"1998-08-20","nvBirth":"2000-06-06","lead":"丈夫","self":"女","engaged":true}]}"#]
    static let family = me.merging(["huangli.family.v1": #"[{"id":"a","kind":"birth","name":"妈妈","m":11,"d":28}]"#]) { a, _ in a }

    override func setUp() { continueAfterFailure = true; if ProcessInfo.processInfo.environment["TAP_DARK"] != "1" { XCUIDevice.shared.appearance = .light } }

    // MARK: 工具
    func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways
        add(a)
    }
    func note(_ name: String, _ text: String) {
        let t = XCTAttachment(string: text)
        t.name = name; t.lifetime = .keepAlways
        add(t)
    }
    func fail(_ name: String, _ say: String) { shot("✗\(name)"); note("✗\(name)-树", app.debugDescription); XCTFail("\(name)：\(say)") }

    /// 清掉旧资料，放好虚构的，从头打开这一页。free：问免费那台开发服务器。
    func open(_ hash: String, _ ls: [String: String] = [:], free: Bool = false, sheet: [Any]? = nil, rest: UInt32 = 4) {
        var x: [String: Any] = ["to": hash, "ls": ls]; x["单子"] = sheet
        let json = String(data: try! JSONSerialization.data(withJSONObject: x), encoding: .utf8)!
        if Self.inApp {
            app.terminate()
            app.launchEnvironment["HUANGLI_JS"] = "if(!sessionStorage.tap){sessionStorage.tap=1;localStorage.clear();const x=\(json);for(const k in x.ls)localStorage.setItem(k,x.ls[k]);location.hash=x.to}"
                // 记下手指点下去以后页面收到了什么，松手三秒后才写进页面（先写会搅动这一下）：点了没反应时看卡在哪一步
                + "{const L=[],n=(e)=>L.push(Math.round(performance.now()/100)/10+e.type+(e.type==='click'?'「'+(e.target.textContent||'').slice(0,8)+'」':''));for(const k of ['touchstart','touchend','touchcancel','click'])addEventListener(k,n,true);addEventListener('touchend',()=>setTimeout(()=>{let p=document.getElementById('tap-log');if(!p){p=document.createElement('p');p.id='tap-log';p.style.cssText='position:fixed;left:0;top:0;z-index:9;font-size:9px;pointer-events:none';document.body.append(p)}p.textContent='点记 '+L.join(' ')},3000),true);addEventListener('DOMContentLoaded',()=>{const q=window.print;window.print=function(){L.push('print字体'+document.fonts.status);q.call(window)}})}"
                + (free ? "{const f=window.fetch.bind(window);window.fetch=(u,o)=>f(typeof u==='string'?u.replace(':5198',':5199'):u,o)}" : "")
            app.launch()
        } else {
            app.open(URL(string: "http://127.0.0.1:\(free ? 5199 : 5198)/e2e/ios-tap/seed.html#\(json.addingPercentEncoding(withAllowedCharacters: .alphanumerics)!)")!)
        }
        _ = web.links.matching(NSPredicate(format: "label CONTAINS %@", "问卦")).firstMatch.waitForExistence(timeout: 25)
        sleep(rest)
    }
    func find(_ words: String, _ type: XCUIElement.ElementType = .any, exact: Bool = false, _ wait: TimeInterval = 10) -> XCUIElement? {
        let q = web.descendants(matching: type).matching(NSPredicate(format: exact ? "label == %@" : "label CONTAINS %@", words))
        return q.firstMatch.waitForExistence(timeout: wait) ? q.firstMatch : nil
    }
    /// 系统那一层（弹窗、滚轮、分享单、键盘上面那条）里的按钮，网页里的不算
    func sys(_ words: [String], _ wait: TimeInterval = 5) -> XCUIElement? {
        let p = NSPredicate(format: "label IN %@", words)
        for _ in 0...Int(wait) {
            let mine = Set(web.exists ? web.buttons.matching(p).allElementsBoundByIndex.map { "\($0.frame)" } : [])
            for a in [app, home] {
                if let x = a.buttons.matching(p).allElementsBoundByIndex.first(where: { $0.isHittable && !mine.contains("\($0.frame)") }) { return x }
            }
            sleep(1)
        }
        return nil
    }
    func press(_ e: XCUIElement) { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
    /// 拖到屏幕当中（顶栏、底栏都不压着）
    func bring(_ e: XCUIElement) {
        for _ in 0..<16 {
            let y = e.frame.midY
            if y > tall * 0.2 && y < tall * 0.72 { return }
            let d = y - tall * 0.45, x = app.frame.width * 0.5
            if abs(d) > tall * 1.2 { d > 0 ? app.swipeUp(velocity: .fast) : app.swipeDown(velocity: .fast) } else {
                let half = max(-0.27, min(0.27, d / tall / 2)) * tall
                at(x, tall * 0.48 + half).press(forDuration: 0.05, thenDragTo: at(x, tall * 0.48 - half), withVelocity: .default, thenHoldForDuration: 0.2)
            }
            usleep(700_000)
        }
    }
    @discardableResult func tap(_ step: String, _ words: String, _ type: XCUIElement.ElementType = .any, exact: Bool = false, then: UInt32 = 2) -> Bool {
        guard let e = find(words, type, exact: exact) else { fail(step, "找不到「\(words)」"); return false }
        bring(e); press(e); sleep(then)
        return true
    }
    /// 顶栏的高度；有弹层盖着时读不到，给 -1
    var head: CGFloat { let e = web.links.matching(NSPredicate(format: "label CONTAINS %@", "问卦")).firstMatch; return e.exists ? e.frame.minY : -1 }
    /// 收起日历、时间滚轮（点「✓」）、下拉菜单（点旁边）
    func shutPicker() {
        if let ok = sys(["完成", "Done"], 1) { ok.tap() } else { let out = app.otherElements["PopoverDismissRegion"]; if out.exists { at(8, tall * 0.55).tap() } else { at(8, 130).tap() } }
        sleep(2)
    }
    /// 点进一格打字：键盘要弹、不盖住这一格
    @discardableResult func type(_ step: String, _ box: XCUIElement, _ words: String, shotFirst: Bool = false) -> Bool {
        guard box.waitForExistence(timeout: 20) else { fail(step, "没有打字的格子"); return false }
        bring(box); press(box)
        let keys = app.keyboards.firstMatch
        if !keys.waitForExistence(timeout: 6) { press(box) } // 刚开机头一回起键盘会吞掉一下
        guard keys.waitForExistence(timeout: 8) else { fail(step, "键盘没弹"); return false }
        sleep(1)
        if shotFirst { shot("\(step)-键盘") }
        if !words.isEmpty { box.typeText(words); sleep(2) }
        shot("\(step)-打字")
        note("\(step)-量", "格子 \(box.frame) 键盘 \(keys.frame) 键盘上的 \(app.keyboards.buttons.allElementsBoundByIndex.map { $0.label }) 条上的 \(app.toolbars.buttons.allElementsBoundByIndex.map { $0.label }) 顶栏 \(head)")
        XCTAssertLessThanOrEqual(box.frame.maxY, keys.frame.minY, "\(step)：正在填的那格被键盘盖住")
        return true
    }
    /// 收键盘：先点键盘上的回车键（搜索、完成），没有就点上面那条的「完成」。收了以后顶栏要在 top 那个高度。
    func hide(_ step: String, _ top: CGFloat, bar: Bool = false) {
        let go = ["搜索", "完成", "Search", "Done", "search", "done"]
        let key = app.keyboards.buttons.matching(NSPredicate(format: "label IN %@", go)).firstMatch
        if !bar && key.exists { key.tap() } else if let d = sys(["完成", "Done"], 2) { d.tap() } else { fail(step, "没有收键盘的键"); return }
        sleep(3)
        shot("\(step)-收了键盘")
        XCTAssertFalse(app.keyboards.firstMatch.exists, "\(step)：键盘没收")
        XCTAssertEqual(head, top, accuracy: 2, "\(step)：收了键盘顶栏不在原处")
    }
    /// 左缘右滑：XCUITest 在 Safari、App 里都划不出这一下（什么脚本都没有的空白网页也一样，试过五种手势），要真机看。Safari 的「返回」键走同一条历史，拿它代替。
    func goBack(_ step: String, _ ok: () -> Bool) {
        var b = sys(["返回", "Back"], 2)
        if b == nil { at(app.frame.width / 2, tall - 30).tap(); sleep(2); b = sys(["返回", "Back"], 2) } // 往下滑过，Safari 底栏收成一小条，点一下才展开
        b?.tap()
        sleep(4); shot(step)
        if !ok() { fail(step, "没退回去") }
    }

    /// 离左边 x 点那一竖条上的颜色（避开字和按钮），from 到 to 是离屏顶几点
    func strip(_ x: CGFloat, _ from: CGFloat, _ to: CGFloat) -> [[Int]] {
        let img = XCUIScreen.main.screenshot().image.cgImage!, k = CGFloat(img.width) / app.frame.width
        let c = CGContext(data: nil, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        return stride(from: from, through: to, by: 2).map { y in
            c.draw(img.cropping(to: CGRect(x: x * k, y: y * k, width: 1, height: 1))!, in: CGRect(x: 0, y: 0, width: 1, height: 1))
            let p = c.data!.assumingMemoryBound(to: UInt8.self); return (0..<3).map { Int(p[$0]) }
        }
    }
    /// 弹层开着：状态栏到顶栏、单子到 Safari 底栏，一路同一个颜色，没有硬边
    func seam(_ step: String) {
        shot(step)
        for (n, x, a, b) in [("上", CGFloat(6), CGFloat(4), CGFloat(80)), ("上当中", app.frame.width / 2, 4, 80), ("下", 6, tall - 130, tall - 4)] {
            let v = strip(x, a, b), gap = (0..<3).map { i in v.map { $0[i] }.max()! - v.map { $0[i] }.min()! }.max()!
            note("\(step)-\(n)", "差 \(gap)：\(v)")
            XCTAssertLessThanOrEqual(gap, 16, "\(step)：\(n)边有一道硬边 \(v.first!) … \(v.last!)")
        }
    }

    // MARK: 1 选日子搜索框
    func test01Search() {
        open("#/pick")
        let top = head, box = web.searchFields.firstMatch
        if type("01-搜索", box, "领证", shotFirst: true) {
            hide("01-搜索", top)
            if let m = find("月", .any, exact: true, 3) { bring(m); press(m); sleep(2); shot("01-月份下拉"); shutPicker() }
        }
        open("#/pick")
        if type("01-搜索-没有的", web.searchFields.firstMatch, "xyz") { hide("01-搜索-没有的", top, bar: true) }
    }

    // MARK: 2 「我家」：日期、时间滚轮、系统下拉
    func test02Jia() {
        open("#/today?jia=1")
        guard let birth = find("你的生日") else { return fail("02-生日", "没有格子") }
        sleep(2); let top = head // 刚开页还在滚，读早了基准不准（2026-12-29）
        let box = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '你的生日' AND NOT label CONTAINS '公历'")).allElementsBoundByIndex.last ?? birth
        bring(box); shot("02-生日-之前"); press(box); sleep(3)
        if !app.otherElements["PopoverDismissRegion"].exists && app.datePickers.count == 0 { shot("02-生日-第一下没弹"); press(box); sleep(3) } // 刚开的 App 偶尔吞掉头一下（12-26 五趟里一趟），第二下还不弹才算没过
        shot("02-生日-1-点开"); note("02-生日-1-树", app.debugDescription)
        let year = app.buttons.matching(NSPredicate(format: "label CONTAINS '年' AND (label CONTAINS '月' OR label CONTAINS '选择器')")).allElementsBoundByIndex.first { $0.isHittable && $0.frame.width < 200 }
        if app.pickerWheels.count == 0 { year?.tap(); sleep(2) }
        shot("02-生日-2-滚轮")
        let wheels = app.pickerWheels.allElementsBoundByIndex
        if wheels.count >= 2 { wheels[0].adjust(toPickerWheelValue: "1996年"); wheels[1].adjust(toPickerWheelValue: "6月"); sleep(1); shot("02-生日-3-滚好") } else { fail("02-生日", "没有滚轮") }
        shutPicker(); shot("02-生日-4-收了")
        tap("02-更多", "更多：")
        shot("02-更多")
        tap("02-时刻", "你的出生时刻、")
        if let t = web.descendants(matching: .any).matching(NSPredicate(format: "label == '你的出生时刻'")).allElementsBoundByIndex.last(where: { $0.frame.height >= 36 }) {
            bring(t); press(t); sleep(3); shot("02-时刻-1-滚轮"); note("02-时刻-树", app.debugDescription)
            let w = app.pickerWheels.allElementsBoundByIndex
            if w.count >= 2 { w[0].swipeUp(); sleep(1); shot("02-时刻-2-滚好") } else { fail("02-时刻", "没有滚轮") }
            shutPicker(); shot("02-时刻-3-收了")
        } else { fail("02-时刻", "没有格子") }
        if let e = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '出生地' AND NOT label CONTAINS '出生时刻'")).allElementsBoundByIndex.last(where: { $0.frame.height >= 36 && $0.frame.height < 70 }) {
            bring(e); press(e); sleep(3); shot("02-出生地-下拉"); shutPicker()
        } else { fail("02-出生地", "没有下拉") }
        tap("02-朝向", "房子大门朝向、")
        if let e = find("大门朝向", .any, exact: true, 3) { bring(e); shot("02-朝向"); if let n = find("东南", .switch, exact: true, 3) { bring(n); press(n); sleep(1); shot("02-朝向-选了") } } else { fail("02-朝向", "没有") }
        shot("02-我家-末了")
        if tap("02-保存", "保存", .button, exact: true, then: 4) { shot("02-保存了"); sleep(3) /* 页面还在滚时读到的高度不准，图上顶栏没动（第八趟） */; XCTAssertEqual(head, top, accuracy: 2, "02：存完顶栏不在原处") }
    }

    // MARK: 3 别处打字；填错时的红字
    func test03Typing() {
        let pages: [(String, String, String)] = Self.inApp ? [("起名", "#/tuisuan/qiming", "李"), ("典籍", "#/dianji", "嫁娶"), ("意见", "#/fankui", "这里看不懂")]
            : [("小六壬", "#/tuisuan/xiaoliuren", "钥匙丢哪了"), ("解梦", "#/tuisuan/jiemeng", "梦见下雨"), ("典籍", "#/dianji", "嫁娶"), ("意见", "#/fankui", "这里看不懂")]
        for (name, hash, words) in pages {
            open(hash)
            let top = head, kinds = [XCUIElement.ElementType.textField, .searchField, .textView].map { $0.rawValue }
            let box = ["解梦", "意见"].contains(name) ? web.textViews.firstMatch : web.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@", kinds)).firstMatch
            if type("03-\(name)", box, words) { hide("03-\(name)", top, bar: box.elementType == .textView) }
        }
        if let s = web.buttons.matching(NSPredicate(format: "label CONTAINS '复制这段话'")).firstMatch as XCUIElement?, s.exists { bring(s); press(s); sleep(2); shot("03-意见-复制了") }
        // 填错：农历年写 1857，红字、红框要在键盘上面
        open("#/today?jia=1")
        guard tap("03-填错", "农历", .switch, exact: true, then: 4) else { return }
        if type("03-填错-农历年", web.textFields.matching(NSPredicate(format: "label CONTAINS '农历年'")).firstMatch, "1857") {
            if let red = find("1901", .any, 3) { XCTAssertLessThan(red.frame.maxY, app.keyboards.firstMatch.frame.minY, "03：红字在键盘底下") } else { fail("03-填错", "没有红字") }
            if let d = sys(["完成", "Done"], 2) { d.tap(); sleep(2); shot("03-填错-收了键盘") }
        }
    }

    // MARK: 4 「设置」弹层
    func test04Settings() {
        open("#/today", Self.me)
        guard tap("04-设置", "设置：字号", .button) else { return }
        shot("04-设置-1-打开")
        for (n, w) in [("2-超大", "超大"), ("3-繁体", "繁體")] { if let b = find(w, exact: true) { press(b); sleep(3); shot("04-设置-\(n)") } else { fail("04-设置-\(n)", "没有「\(w)」") } }
        if let z = find("跟隨裝置", .any, 2) { press(z); sleep(2); shot("04-设置-时区下拉"); shutPicker() }
        if let d = find("深色", exact: true, 3) { press(d); sleep(4) }
        shot("04-设置-4-深色")
        let menu = find("完成", .button, exact: true, 3)
        note("04-设置-量", "完成 \(menu?.frame ?? .zero) 去处 \(web.links.allElementsBoundByIndex.map { "\($0.label) \($0.frame)" }.suffix(60).joined(separator: "\n"))")
        at(app.frame.width / 2, tall * 0.6).press(forDuration: 0.05, thenDragTo: at(app.frame.width / 2, tall * 0.25), withVelocity: .default, thenHoldForDuration: 0.2); sleep(1)
        shot("04-设置-5-往下拖")
        if let d = find("完成", .button, exact: true, 3) { press(d); sleep(2); shot("04-设置-6-完成"); app.swipeUp(); sleep(1); app.swipeDown(); sleep(2); shot("04-设置-7-滑一下") } else { fail("04-设置", "没有「完成」") }
        if !Self.inApp, let r = sys(["刷新", "Reload"], 2) { r.tap(); sleep(8); shot("04-设置-8-重开一次") }
    }

    // MARK: 5 会员页（免费的人）
    func test05Join() {
        open("#/pick?e=banjia&m=2027-04", Self.me, free: true)
        guard tap("05-开通", "免费试 7 天", .button, then: 6) else { return }
        guard find("年度会员", .any, 45) != nil else { return fail("05-开通", "价钱没出来") } // 开发版现打包，头一回要十几秒
        shot("05-开通-1-打开")
        app.swipeUp(velocity: .slow); sleep(2); shot("05-开通-2-往下")
        for i in 3...5 { app.swipeUp(velocity: .default); sleep(2); shot("05-开通-\(i)-再往下") }
        guard let go = find(Self.inApp ? "登录／恢复购买" : "已有账号，登录", .button) else { return fail("05-开通-登录", "没有登录") } // 先看价钱，再到填邮箱那步
        press(go); sleep(4) // 贴着底的，不用拖
        let email = web.textFields.firstMatch
        if type("05-开通-邮箱", email, "jia@") {
            if let d = sys(["完成", "Done"], 2) { d.tap(); sleep(3) }
            shot("05-开通-邮箱-收了键盘")
            if tap("05-开通-取码", "获取验证码", .button, then: 3) { shot("05-开通-邮箱-填错") }
        }
        tap("05-开通-关", "关闭", .button, exact: true, then: 3)
        shot("05-开通-6-关了")
    }

    // MARK: 6 提醒（只有 App）
    func ask(_ step: String, _ words: [String]) {
        open("#/tixing", Self.family)
        guard let on = find("每天说一句", .switch) else { return fail(step, "没有开关") }
        bring(on); shot("\(step)-1-之前"); press(on)
        let b = home.alerts.buttons.matching(NSPredicate(format: "label IN %@", words)).firstMatch
        guard b.waitForExistence(timeout: 15) else { return fail(step, "系统没问") }
        sleep(1); shot("\(step)-2-系统问"); b.tap(); sleep(4)
        shot("\(step)-3-之后")
    }
    func test06Remind() throws {
        try XCTSkipUnless(Self.inApp, "网页发不了通知")
        ask("06-提醒-允许", ["允许", "Allow"])
        // 钟点那格的时间滚轮
        let t = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '几点提醒'")).allElementsBoundByIndex.last { $0.frame.height >= 40 }
        if let t { bring(t); at(t.frame.maxX - 40, t.frame.midY).tap(); sleep(3); shot("06-提醒-4-钟点滚轮"); at(app.frame.width / 2, 90).tap(); sleep(2); shot("06-提醒-5-收了") } else { fail("06-提醒-钟点", "没有格子") }
    }
    func test11Denied() { ask("11-提醒-不允许", ["不允许", "Don’t Allow"]) }

    // MARK: 7 复制、分享
    func test07Share() {
        open("#/today", Self.me)
        if tap("07-复制", "复制文字", .button) { shot("07-复制-提示") }
        guard tap("07-分享", "分享图片", .button, then: 7) else { return }
        shot("07-分享-1-预览")
        for (n, w) in [("2-大字", "大字"), ("3-月色", "月色")] { if let b = find(w, exact: true, 3) { press(b); sleep(4); shot("07-分享-\(n)") } }
        guard let go = find("分享", .button, exact: true, 5) else { return fail("07-分享", "预览里没有「分享」") }
        press(go); sleep(6)
        shot("07-分享-4-系统单子"); note("07-分享-树", app.debugDescription)
        if let x = sys(["关闭", "Close", "取消"]) { x.tap() } else { app.swipeDown(velocity: .fast) }
        sleep(3); shot("07-分享-5-关了系统单子")
        tap("07-分享-关", "关闭", .button, exact: true, then: 3)
        shot("07-分享-6-关了预览")
    }

    // MARK: 8 日历
    func test08Calendar() {
        open("#/pick?e=banjia&m=2027-04", Self.me)
        if tap("08-日历", "加到日历", .button, then: 7) {
            shot("08-日历-1-加到日历"); note("08-日历-树", app.debugDescription)
            if let x = sys(["添加到日历", "添加", "Add"]) ?? sys(["完成"]) { x.tap(); sleep(4); shot("08-日历-2-点了添加"); sleep(2); shot("08-日历-2-过一会"); if let y = sys(["完成", "Done", "关闭"], 2) { y.tap(); sleep(3) } } else { fail("08-日历", "系统那页没有「添加」") }
            app.activate(); sleep(3); shot("08-日历-3-回来")
        }
        open("#/wode", Self.family)
        if tap("08-日历-我的", "加到日历", .button, then: 6) {
            shot("08-日历-4-我的"); note("08-日历-我的-树", app.debugDescription)
            if let x = sys(["允许", "添加全部", "添加", "好", "OK"]) { x.tap(); sleep(4); shot("08-日历-5-我的-点了"); if let y = sys(["添加", "全部添加", "完成", "关闭"], 3) { y.tap(); sleep(3) } }
            app.activate(); sleep(3); shot("08-日历-6-我的-回来")
        }
        open("#/tixing", Self.family)
        if Self.inApp { tap("08-日历-订", "家里人一起看", .any) }
        if tap("08-日历-订", "订到苹果日历", .link, then: 8) {
            shot("08-日历-7-订阅")
            app.activate(); sleep(3); shot("08-日历-8-订阅-回来")
        }
    }

    // MARK: 9 左缘右滑
    func test09Back() throws {
        try XCTSkipIf(Self.inApp, "App 里没有返回键，右滑要真机")
        open("#/today", Self.me)
        guard let tab = find("选日子", .link, exact: true) else { return fail("09-右滑", "底栏没有「选日子」") }
        press(tab); sleep(5); shot("09-右滑-1-选日子")
        goBack("09-右滑-2-回今日") { find("分享图片", .button, 3) != nil }
        if tap("09-右滑", "分享图片", .button, then: 7) { goBack("09-右滑-4-预览里返回") { find("换长图", .button, 1) == nil } }
        open("#/pick?e=banjia&m=2027-04", Self.me, free: true)
        if tap("09-右滑", "免费试 7 天", .button, then: 5) { goBack("09-右滑-7-会员页里返回") { find("开通会员", .any, exact: true, 1) == nil } }
    }

    // MARK: 10 日课单走到打印
    func test10Pro() {
        open("#/pro", Self.two)
        guard tap("10-日课单", "自己家用"), tap("10-日课单", "婚嫁日课", .button, then: 12) else { return }
        shot("10-日课单-1-建好")
        if let y = find("生年", .any, 3) { let box = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '生年' AND value CONTAINS '19'")).allElementsBoundByIndex.last ?? y; press(box); sleep(2); shot("10-日课单-1-生年下拉"); shutPicker() }
        for i in 1...3 { guard tap("10-日课单-定\(i)", "定为此日", .switch, exact: true, then: 5) else { return }; shot("10-日课单-2-定了\(i)") }
        if let sure = find("日子定稿", .switch, 15) { bring(sure); press(sure); sleep(2); shot("10-日课单-3-核对") }
        guard tap("10-日课单-定稿", "定稿", .button, exact: true, then: 5) else { return }
        shot("10-日课单-4-定稿")
        guard tap("10-日课单-看", "日课单", .button, exact: true, then: 6) else { return }
        shot("10-日课单-5-单子")
        guard tap("10-日课单-打印", "打印或保存", .button, then: 8) else { return }
        XCTAssertEqual(pages("10-日课单-6-打印预览"), 1, "10：写着一张 A4，印出来不止一张")
        shot("10-日课单-7-回来")
        for (n, words) in [("8-竖排", "竖排红单"), ("9-核对单", "核对单")] {
            if n == "8-竖排" { guard tap("10-日课单-\(n)", words, .switch, then: 4) else { return } } else {
                guard tap("10-日课单-\(n)", "返回", .button), tap("10-日课单-\(n)", words, .button, exact: true, then: 6) else { return }
            }
            guard tap("10-日课单-\(n)", "打印或保存", .button, then: 8) else { return }
            let got = pages("10-日课单-\(n)-打印预览")
            if n == "8-竖排" { XCTAssertEqual(got, 1, "10：竖排单印出来不止一张") }
        }
    }

    /// 打印那一屏：拍下、关掉；交回一共几页
    /// 同一页打印第二回，Safari 自己问「已阻止此网站进行自动打印」；这个框读出来算在网页里面，sys 找不到
    func allow(_ step: String) {
        guard app.staticTexts["忽略"].waitForExistence(timeout: 2) else { return }
        shot("\(step)-Safari问"); app.buttons["允许"].firstMatch.tap(); sleep(6)
    }
    @discardableResult func pages(_ step: String) -> Int {
        allow(step)
        shot(step); note("\(step)-树", app.debugDescription)
        let all = app.cells.matching(NSPredicate(format: "label CONTAINS '页码' OR label BEGINSWITH 'Page '")), n = all.count
        if let x = sys(["取消", "关闭", "Cancel", "Close"]) { x.tap(); sleep(3) }
        return max(n, 1)
    }

    // MARK: 13 美国的手机，两种纸都印得下：美国信纸比 A4 矮 18 毫米。客户单一张纸一页，核对单只留图看分页（sheets.json 是定了稿的虚构委托）
    func test13Paper() throws {
        let all = try JSONSerialization.jsonObject(with: Data(contentsOf: Bundle(for: Self.self).url(forResource: "sheets", withExtension: "json")!)) as! [String: [String: Any]]
        for name in ["婚嫁", "装修入伙", "建房安葬", "长"] { for (kind, red) in [("client", false), ("client", true), ("master", false)] {
            var c = all[name]!; if red { c["sheet"] = "red" }
            let hash = "#/pro?c=\(c["id"]!)&print=\(kind)&v=1", step = "13-\(name)-\(kind == "master" ? "核对单" : red ? "竖排" : "横排")"
            if Self.inApp { open(hash, ["huangli.pro.v1": String(data: try JSONSerialization.data(withJSONObject: [c]), encoding: .utf8)!]) } else { open(hash, sheet: [name, red]) }
            sleep(3)
            guard tap(step, "打印或保存", .button, then: 6) else { continue }
            allow(step)
            if !paperRow.waitForExistence(timeout: 6) { shot("\(step)-第一下没弹"); note("\(step)-第一下没弹-点记", find("点记", .any, 2)?.label ?? "没有"); tap(step, "打印或保存", .button, then: 6); allow(step) } // 12-26 三十几下里一下：按钮按下去了，预览没出来
            let want = kind == "master" ? nil : red && name == "装修入伙" ? 2 : 1
            if name == "婚嫁" { shot("\(step)-默认的纸") }
            for paper in ["Letter", "A4"] {
                if !size(paper) { swap(step, paper) }
                guard size(paper) else { note("✗\(step)-\(paper)-树", app.debugDescription); shot("✗\(step)-\(paper)"); XCTFail("换不了纸：\(step) \(paper)"); continue }
                sleep(3); let n = total(); shot("\(step)-\(paper)-共\(n)页")
                if let want { XCTAssertEqual(n, want, "\(step) \(paper)：该 \(want) 页，印了 \(n) 页") }
                if n > 1 { app.cells.matching(NSPredicate(format: "label CONTAINS '页码'")).firstMatch.swipeLeft(); sleep(2); shot("\(step)-\(paper)-后面几页") }
            }
            if let x = sys(["取消", "关闭", "Cancel", "Close"]) { x.tap(); sleep(2) }
        } }
    }
    // MARK: 14 刚打开页面的第一下有没有反应：同一页反复重开，空白页（只有 Safari）、「设置」、打印键各点几十下。只记数，不算没过
    func test14FirstTap() throws {
        let all = try JSONSerialization.jsonObject(with: Data(contentsOf: Bundle(for: Self.self).url(forResource: "sheets", withExtension: "json")!)) as! [String: [String: Any]]
        let c = all["建房安葬"]!, ls = ["huangli.pro.v1": String(data: try JSONSerialization.data(withJSONObject: [c]), encoding: .utf8)!], hash = "#/pro?c=\(c["id"]!)&print=client&v=1"
        func reopen() { if Self.inApp { open(hash, ls) } else { open(hash, sheet: ["建房安葬", false]) } }
        var log: [String] = []
        for i in 1...20 {
            if !Self.inApp {
                app.open(URL(string: "http://127.0.0.1:5198/e2e/ios-tap/blank.html?\(i)")!)
                if let b = find("点我", .button, 15) { sleep(3); press(b); log.append("空白\(i) \(find("点到了", .button, 5) != nil ? "有" : "没反应")") } else { log.append("空白\(i) 没打开") }
            }
            reopen()
            if let b = find("设置", .button, exact: true, 20) { press(b); let ok = find("完成", .button, exact: true, 6) != nil; if !ok { shot("14-设置\(i)-没反应") }; log.append("设置\(i) \(ok ? "有" : "没反应") \(find("touchstart", .any, 1)?.label ?? "")") } else { log.append("设置\(i) 没打开") }
            reopen()
            if let b = find("打印或保存", .button, 20) {
                press(b); let ok = paperRow.waitForExistence(timeout: 12)
                if !ok { shot("14-打印\(i)-没反应") }
                log.append("打印\(i) \(ok ? "有" : "没反应 \(find("touchstart", .any, 1)?.label ?? "")")")
                if ok, let x = sys(["取消", "关闭", "Cancel", "Close"]) { x.tap(); sleep(1) }
            } else { log.append("打印\(i) 没打开") }
            note("14-记到\(i)", log.joined(separator: "\n")); print("第一下 " + log.suffix(3).joined(separator: "｜"))
        }
    }
    // MARK: 15 单子一露面就点「打印或保存」（不等那四秒），十回。Safari 再拿一页最简单的（print.html）看：有东西在下载时 window.print() 是不是真的不出声就作罢
    func test15PrintNow() throws {
        let all = try JSONSerialization.jsonObject(with: Data(contentsOf: Bundle(for: Self.self).url(forResource: "sheets", withExtension: "json")!)) as! [String: [String: Any]]
        let c = all["建房安葬"]!, ls = ["huangli.pro.v1": String(data: try JSONSerialization.data(withJSONObject: [c]), encoding: .utf8)!], hash = "#/pro?c=\(c["id"]!)&print=client&v=1"
        func shut() { if let x = sys(["取消", "关闭", "Cancel", "Close"]) { x.tap(); sleep(1) } }
        var log: [String] = [], bad = 0
        if !Self.inApp {
            for (i, way) in ["空着", "在下载", "晚1秒", "晚3秒", "晚8秒"].enumerated() {
                app.open(URL(string: "http://127.0.0.1:5198/e2e/ios-tap/print.html?\(i)")!)
                guard let b = find(way, .button, exact: true, 20) else { log.append("\(way) 没打开"); continue }
                sleep(3); press(b); let now = paperRow.waitForExistence(timeout: way.hasPrefix("晚") ? 13 : 5); shot("15-\(i)-\(way)")
                let late = !now && paperRow.waitForExistence(timeout: 12); if now || late { shut() } // 八秒时那张图不取了，看它会不会自己补弹
                log.append("\(way)：\(now ? "马上弹" : late ? "下载完才弹" : "没弹") \(find("记：", .any, 3)?.label ?? "")")
            }
        }
        for i in 1...10 {
            open(hash, ls, sheet: Self.inApp ? nil : ["建房安葬", false], rest: 0)
            guard let b = find("打印或保存", .button, 30) else { log.append("\(i) 没打开"); bad += 1; continue }
            press(b); if i < 4 { usleep(300_000); shot("15-第\(i)回-刚点") }
            let from = Date(), ok = paperRow.waitForExistence(timeout: 12)
            if ok { log.append("\(i) 弹了 \(Int(Date().timeIntervalSince(from)))秒内"); shut(); if app.staticTexts.matching(NSPredicate(format: "label CONTAINS '自动打印'")).firstMatch.waitForExistence(timeout: 2) { bad += 1; log[log.count - 1] += "，叫了两回"; shot("15-第\(i)回-叫了两回"); sys(["忽略"])?.tap() } } else { bad += 1; shot("15-第\(i)回-没弹"); note("15-第\(i)回-没弹-树", app.debugDescription); log.append("\(i) 没弹 \(find("touchstart", .any, 1)?.label ?? "")") }
        }
        note("15-记到", log.joined(separator: "\n")); for l in log { print("第一下 " + l) }
        XCTAssertEqual(bad, 0, "15：\(bad) 回没弹")
    }
    static let papers = ["A4": "label == 'A4' OR label BEGINSWITH 'ISO A4'", "Letter": "label CONTAINS[c] 'Letter' OR label CONTAINS '信纸' OR label CONTAINS '信函'"]
    var paperRow: XCUIElement { app.cells.containing(NSPredicate(format: "label == '纸张大小'")).firstMatch }
    func size(_ paper: String) -> Bool { paperRow.waitForExistence(timeout: 5) && paperRow.staticTexts.matching(NSPredicate(format: Self.papers[paper]!)).firstMatch.exists }
    /// 点开「纸张大小」挑一种，再退回来
    func swap(_ step: String, _ paper: String) {
        guard paperRow.exists else { return }
        paperRow.tap(); sleep(2)
        if step.hasPrefix("13-婚嫁-横排") { shot("\(step)-纸张单子"); note("\(step)-纸张单子-树", app.debugDescription) }
        let row = app.staticTexts.matching(NSPredicate(format: Self.papers[paper]!)).allElementsBoundByIndex.last { $0.isHittable }
        row?.tap(); sleep(2)
        if !paperRow.isHittable, let back = sys(["选项", "返回", "Back", "Options"], 2) { back.tap(); sleep(2) }
    }
    /// 「页码：1/2」后面那个数；只有一页时有的版本不写
    func total() -> Int {
        let l = app.cells.matching(NSPredicate(format: "label CONTAINS '页码' OR label BEGINSWITH 'Page '")).firstMatch
        return l.waitForExistence(timeout: 10) ? Int(l.label.split(whereSeparator: { "/ ".contains($0) }).last ?? "") ?? 1 : 0
    }

    // MARK: 12 带着 jia=1 进来：停在「我家」卡上不晃（小组件那趟录到过：十秒里来回滑，手指点到了底栏）
    func test12Land() {
        open("#/today?jia=1", Self.me)
        settle("12-直接开", [3, 8, 15])
        open("#/wode", Self.me)
        if tap("12-我的", "家里人的生日", .link, then: 0) { settle("12-我的去改", [3, 8]) }
        open("#/today?jia=1") // 只填朝向就存：要回到最上面、说「存好了」，不留在页底
        if tap("12-只填朝向", "更多："), tap("12-只填朝向", "房子大门朝向、"), tap("12-只填朝向", "东南", .switch, exact: true), tap("12-只填朝向", "保存", .button, exact: true, then: 2) {
            shot("12-只填朝向-存了"); XCTAssertTrue((find("月历", .any, 2)?.frame.minY ?? -1) > 0, "12：存完没回到最上面")
        }
    }
    /// 过几秒各拍一张，生日那格要在屏当中；头几秒上面的字晚到，许差一行，末了要停稳
    func settle(_ step: String, _ secs: [Double]) {
        let from = Date(); var ys: [CGFloat] = []
        for s in secs {
            usleep(UInt32(max(0, s - Date().timeIntervalSince(from)) * 1_000_000)); shot("\(step)-\(Int(s))秒")
            ys.append(web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '你的生日' AND NOT label CONTAINS '公历'")).allElementsBoundByIndex.last?.frame.midY ?? -1)
        }
        note("\(step)-量", "\(ys)")
        XCTAssertTrue(ys.allSatisfy { $0 > 120 && $0 < tall * 0.8 && abs($0 - ys[ys.count - 1]) < 40 } && abs(ys[ys.count - 1] - ys[ys.count - 2]) < (ys.count > 2 ? 2 : 40), "\(step)：没停在「我家」上 \(ys)")
    }

    // MARK: 16 弹层开着时屏幕上下两头的颜色（网页版登录、分享图、典籍目录，深浅各一遍）
    func test16Edge() throws {
        try XCTSkipIf(Self.inApp, "App 里没有 Safari 的栏")
        for (n, ls) in [("浅", Self.me), ("深", Self.me.merging(["wengua.web.theme": "dark"]) { a, _ in a })] {
            open("#/wode?join=1", ls, free: true, rest: 8); seam("16-\(n)-开通")
            if tap("16-\(n)-开通-关", "关闭", .button, exact: true, then: 3) { shot("16-\(n)-开通-关了") }
            open("#/wode", ls, free: true)
            if tap("16-\(n)-登录", "登录", .button, then: 4) { seam("16-\(n)-登录") }
            open("#/today", ls)
            if tap("16-\(n)-分享", "分享图片", .button, then: 7) { seam("16-\(n)-分享"); if tap("16-\(n)-分享-关", "关闭", .button, exact: true, then: 3) { shot("16-\(n)-分享-关了") } }
            open("#/dianji/book?b=B018&d=dianji%2FB018.md", ls, rest: 8)
            // 页面里还有一节也叫「目录」，要阅读条上那个小的
            let toc = web.buttons.matching(NSPredicate(format: "label == '目录'")).allElementsBoundByIndex.first { $0.frame.width < 90 && $0.frame.maxY < tall }
            if let toc { press(toc); if find("本篇目录", .any, 5) == nil { press(toc) } } // 刚打开的页偶尔吞掉头一下
            if find("本篇目录", .any, 3) != nil { seam("16-\(n)-目录") } else { fail("16-\(n)-目录", "没打开") }
        }
    }
}
