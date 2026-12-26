import XCTest

/// 假壳（e2e/app-flows.cjs）里看不到、要系统一起动的几样：横屏、键盘、分享存图、断网、系统字号、不允许通知和日历（docs/ios/SIM-CHECK.md 第五节）。每步留图。
extension WidgetCheck {
    /// 换一份虚构资料，从头打开到这一页。
    private func open(_ hash: String, _ js: String = "") {
        app.terminate()
        app.launchEnvironment["HUANGLI_JS"] = """
        if(!sessionStorage.qa){sessionStorage.qa=1;localStorage.clear();localStorage.setItem('huangli.jia.v2','{"cur":0,"sets":[{"name":"我家","birth":"1996-06-15","single":true}]}');localStorage.setItem('huangli.family.v1','[{"id":"a","kind":"birth","name":"妈妈","m":11,"d":28}]');location.hash='\(hash)'}\(js)
        """
        let from = Date()
        app.launch()
        // 云端头一回开得慢，等底栏「今日」出来再走；等满一分钟还在转圈，才是页面毛病
        let up = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", hash == "#/account" ? "获取验证码" : "今日") /* 账号那一页盖住底栏 */).firstMatch.waitForExistence(timeout: 60)
        print("开 \(hash) 等了 \(Int(Date().timeIntervalSince(from))) 秒\(up ? "" : "，底栏没出来")")
        if !up { shot("30-没开出来-\(hash.filter { $0.isLetter })"); XCTFail("\(hash)：等满 60 秒底栏还没出来") }
        sleep(2)
    }

    /// 页面自己在左下角写一行小字：字号第几档、说没说「没允许」。屏上的字拆成好几段，直接按整句找不到。
    private static let probe = "setInterval(()=>{let e=document.getElementById('qa');if(!e&&document.body){e=document.createElement('p');e.id='qa';e.style.cssText='position:fixed;left:0;bottom:0;margin:0;z-index:9;font-size:9px';document.body.append(e)}if(e)e.textContent='字号第'+document.documentElement.dataset.fs+'档，'+(/没允许通知/.test(document.body.innerText)?'说了通知':/没允许.{0,4}日历/.test(document.body.innerText)?'说了日历':'没话')},500);"
    private func says(_ words: String, _ wait: TimeInterval = 10) -> Bool {
        app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch.waitForExistence(timeout: wait)
    }

    /// 屏外的往下滑到看得见、不压在底栏下面，再交出去点。
    private func bring(_ words: String, _ wait: TimeInterval = 20) -> XCUIElement? {
        for i in 0..<10 {
            if let e = hit(app, [words], i == 0 ? wait : 2), e.frame.maxY < app.frame.height * 0.85 { return e }
            app.swipeUp(velocity: .slow)
            sleep(1)
        }
        return nil
    }

    /// 横过来，两个方向；再竖回去，排版照旧。
    func testTurn() {
        for (name, hash) in [("今日", "#/today"), ("选日子", "#/pick?e=titou")] {
            open(hash)
            for (way, word) in [(UIDeviceOrientation.landscapeLeft, "左"), (.landscapeRight, "右"), (.portrait, "竖")] {
                XCUIDevice.shared.orientation = way
                sleep(3)
                shot("31-横屏-\(name)-\(word)")
            }
        }
    }

    /// 键盘弹起来，正在打字的那一格要看得见。每页挑最靠下的一格，最容易被挡。「我家」只有日期格，点了出日历、不出键盘，在 e2e/ios-tap 里走。
    func testKeys() {
        keys("32-键盘", [("账号", "#/account"), ("起名", "#/tuisuan/qiming"), ("反馈", "#/fankui"), ("典籍", "#/dianji"), ("店名", "#/pick?e=kaiye"), ("人情账", "#/renqing")])
    }
    /// 深色再看几页（工作流边跑边切成深色）：盖在状态栏底下那条也要是深的。
    func testKeysDark() {
        keys("37-深色键盘", [("账号", "#/account"), ("起名", "#/tuisuan/qiming"), ("店名", "#/pick?e=kaiye")])
    }
    private func keys(_ no: String, _ pages: [(String, String)]) {
        continueAfterFailure = true
        for (name, hash) in pages {
            open(hash)
            let web = app.webViews.firstMatch
            _ = web.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@", [XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.searchField.rawValue, XCUIElement.ElementType.textView.rawValue])).firstMatch.waitForExistence(timeout: 60) // 慢机器上 9 秒还在转圈
            guard let box = [web.textFields, web.searchFields, web.textViews].flatMap({ $0.allElementsBoundByIndex }).last else { shot("\(no)-\(name)-没有格子"); XCTFail("\(name)：找不到打字的格子"); continue }
            box.tap()
            let keys = app.keyboards.firstMatch
            if !keys.waitForExistence(timeout: 8) { shot("\(no)-\(name)-第一下没弹"); box.tap() } // 刚装好的模拟器，头一回起键盘会吞掉一下；第二下还不弹才算没过
            guard keys.waitForExistence(timeout: 8) else { shot("\(no)-\(name)-没弹"); XCTFail("\(name)：键盘没弹"); continue }
            app.buttons["Continue"].firstMatch.tapIfThere() // 头一回用键盘，系统先教一遍滑动打字
            sleep(1)
            shot("\(no)-\(name)")
            XCTAssertLessThanOrEqual(box.frame.maxY, keys.frame.minY, "\(name)：正在打字的那一格被键盘盖住")
        }
    }

    /// 分享今天的图 → 系统分享面板 → 存进相册（头一次问权限，问的那句写在 Info.plist）。
    func testShare() {
        open("#/today")
        guard let make = bring("分享图片") else { shot("33-分享-没按钮"); return XCTFail("找不到「分享图片」") }
        make.tap()
        let send = app.buttons["分享"].firstMatch
        guard send.waitForExistence(timeout: 30) else { shot("33-分享-没预览"); return XCTFail("预览没出来") }
        sleep(2)
        shot("33-分享-预览")
        send.tap()
        guard let save = hit(app, ["保存图像", "存储图像", "Save Image"], 20) /* App 是中文的，面板也跟着中文 */ else { shot("33-分享-没面板"); return XCTFail("系统分享面板里没有存图") }
        shot("33-分享-面板")
        save.tap()
        let allow = home.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Allow' OR label == 'OK'")).firstMatch
        if allow.waitForExistence(timeout: 10) { shot("33-分享-问相册"); allow.tap() }
        sleep(3)
        shot("33-分享-存好")
        XCTAssertEqual(app.state, .runningForeground, "存图时 App 退出了")
    }

    /// 断网打开：接口一个都不通，页面本身从包里开得出来。
    func testOffline() {
        for (name, hash) in [("今日", "#/today"), ("选日子", "#/pick?e=banjia"), ("推算", "#/tuisuan/qiming"), ("典籍", "#/dianji")] {
            open(hash, "window.fetch=()=>Promise.reject(new TypeError('Load failed'));Object.defineProperty(navigator,'onLine',{get:()=>false});")
            let retry = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS '重试'")).firstMatch.waitForExistence(timeout: 20)
            shot("34-断网-\(name)")
            XCTAssertTrue(retry, "断网开\(name)：屏上没有「重试」")
        }
    }

    /// 手机「设置」里把字调大（工作流先用 simctl 调好），没在 App 里选过字号的跟着走。
    func testFonts() {
        let want = ProcessInfo.processInfo.environment["HUANGLI_FS"] ?? "0"
        open("#/today", Self.probe)
        shot("35-系统字号-\(want)")
        XCTAssertTrue(says("字号第\(want)档"), "手机字调大了，App 没跟到第 \(want) 档")
    }

    private var settings: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.Preferences") }
    /// 系统问的时候点「不允许」。
    private func deny(_ name: String) -> Bool {
        let no = home.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Don'")).firstMatch
        guard no.waitForExistence(timeout: 15) else { shot("36-\(name)-没问"); XCTFail("\(name)：系统没问"); return false }
        shot("36-\(name)-系统问")
        no.tap()
        sleep(3)
        shot("36-\(name)-不允许")
        return true
    }
    /// 点「打开手机设置」，看有没有落到该落的那一页（words）。
    private func toSettings(_ name: String, _ words: [String]) -> Bool {
        guard let go = hit(app, ["打开手机设置"], 5) else { shot("36-\(name)-没按钮"); XCTFail("\(name)：眼前没有「打开手机设置」"); return false }
        go.tap()
        guard settings.wait(for: .runningForeground, timeout: 60) /* 云端机器慢时 20 秒还没起来 */ else { XCTFail("\(name)：没跳到手机设置"); return false }
        let there = hit(settings, words, 20) != nil && hit(settings, ["Apple Account"], 1) == nil // 有「Apple Account」的是设置首页
        shot("36-\(name)-手机设置")
        return there
    }
    /// 对照：空壳原生 App（Host.swift）照苹果的写法打开同一个地址，落不落得到。它也停在首页的，是模拟器的毛病，不是我们写错。
    private func bare(_ name: String, _ url: String, _ words: [String]) -> Bool {
        settings.terminate()
        let host = XCUIApplication()
        host.launchEnvironment["HUANGLI_OPEN"] = url
        host.launch()
        home.buttons["Allow"].firstMatch.tapIfThere(8)
        guard settings.wait(for: .runningForeground, timeout: 60) else { XCTFail("\(name)：空壳 App 没跳到手机设置"); return false }
        let there = hit(settings, words, 20) != nil && hit(settings, ["Apple Account"], 1) == nil // 有「Apple Account」的是设置首页
        shot("36-\(name)-空壳 App-手机设置")
        host.terminate()
        return there
    }
    /// 自己走进去：设置 → Apps → 问卦•黄历。
    private func walkIn() {
        settings.terminate()
        settings.launch()
        for _ in 0..<8 where hit(settings, ["Apps"], 1) == nil { settings.swipeUp(); sleep(1) }
        hit(settings, ["Apps"], 3)?.tap()
        sleep(3)
        for _ in 0..<4 where hit(settings, ["问卦"], 1) == nil { settings.swipeUp(); sleep(1) }
        hit(settings, ["问卦"], 3)?.tap()
        sleep(3)
    }

    /// 通知点不允许：照实说，点得到手机设置；在设置里打开再回来，那句自己消掉。要一台没问过的手机。
    func testDenied() {
        XCTAssertEqual(UIApplication.openNotificationSettingsURLString, "app-settings:notifications", "苹果改了这个地址，页面（NoNotify.tsx）要跟着改")
        open("#/tixing", Self.probe)
        let moon = app.switches.containing(NSPredicate(format: "label CONTAINS %@", "初一")).firstMatch
        XCTAssertTrue(moon.waitForExistence(timeout: 60), "提醒页没出来")
        for _ in 0..<4 where moon.frame.maxY > app.frame.height * 0.8 { app.swipeUp(); sleep(1) }
        moon.tap()
        guard deny("通知") else { return }
        XCTAssertTrue(says("说了通知"), "没说手机没允许通知")
        // 要直接落在通知那一页。模拟器上停在设置首页（2026-12-25 三趟都是，设置开没开着都一样）：空壳 App 也这样的不算我们错，自己走进去接着看
        if !toSettings("通知", ["Allow Notifications"]) {
            XCTAssertFalse(bare("通知", UIApplication.openNotificationSettingsURLString, ["Allow Notifications"]), "空壳 App 直达得了通知那一页，我们的不行")
            walkIn()
            hit(settings, ["Notifications"], 8)?.tap()
            sleep(2)
        }
        let on = settings.switches.firstMatch
        if on.waitForExistence(timeout: 2) {
            on.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)).tap() // 整行都算这个开关，点正中不动
            sleep(1)
            if on.value as? String != "1" { on.switches.firstMatch.tapIfThere() }
        }
        sleep(1)
        shot("36-通知-在设置里打开")
        guard on.exists, on.value as? String == "1" else { return XCTFail("没走到系统设置里本 App 的通知开关") }
        app.activate()
        sleep(4)
        shot("36-通知-回到 App")
        XCTAssertTrue(says("没话"), "通知打开了，那句还在")
    }

    /// 日历点不允许：同样照实说，点得到手机设置里本 App 那一页。和通知分开，那边没过也照走。
    func testDeniedCalendar() {
        open("#/wode", Self.probe)
        guard let cal = bring("放进手机日历") /* App 里和「到日子提醒我」并排，名字短 */ else { shot("36-日历-没按钮"); return XCTFail("找不到「放进手机日历」") }
        cal.tap()
        guard deny("日历") else { return }
        XCTAssertTrue(says("说了日历"), "没说手机没允许日历")
        if !toSettings("日历", ["Calendars"]) {
            XCTAssertFalse(bare("日历", UIApplication.openSettingsURLString, ["Notifications"]), "空壳 App 直达得了自己那一页，我们的不行")
            walkIn()
        }
        guard let row = hit(settings, ["Calendars"], 8) else { shot("36-日历-没走到"); return XCTFail("设置里本 App 那一页没有「日历」") }
        row.tap()
        sleep(2)
        shot("36-日历-在设置里")
    }
}

private extension XCUIElement {
    func tapIfThere(_ wait: TimeInterval = 2) { if waitForExistence(timeout: wait) { tap() } }
}
