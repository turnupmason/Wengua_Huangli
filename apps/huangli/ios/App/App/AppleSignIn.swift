import UIKit
import WebKit
import Capacitor
import AuthenticationServices
import EventKitUI
import WechatSDK

/// 页面容器：在 Capacitor 的容器上注册本工程自带的插件（Main.storyboard 指向这里）。
class MainViewController: CAPBridgeViewController {
    private var startup: NSKeyValueObservation?
    /// 这次是点小组件打开的（SceneDelegate 在页面载入前写上）。
    var fromWidget: String?
    private let retry = UIButton(type: .system)
    /// 键盘出来时盖在状态栏底下的一条纸：系统把页面往上推，页头推出去了，页面的字会和钟点、电量叠在一起。
    private let cover = UIView()

    // 首次导航或手动重试后，给网页提供当前窗口的实际安全区。旋转时也要能回到零。
    private func syncSafeArea() {
        guard let webView, let window = webView.window, !webView.isLoading else { return }
        let top = window.safeAreaInsets.top
        webView.evaluateJavaScript("document.documentElement.style.setProperty('--ios-safe-top', '\(top)px')")
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        syncSafeArea()
    }

    private func offerRetryIfNeeded() {
        retry.isHidden = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 15) { [weak self] in
            guard let self, self.startup != nil, self.retry.isHidden else { return }
            self.retry.isHidden = false
            UIAccessibility.post(notification: .layoutChanged, argument: self.retry)
        }
    }

    @objc private func retryLaunch() {
        guard startup != nil else { return }
        offerRetryIfNeeded()
        loadWebView()
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppleSignInPlugin())
        bridge?.registerPluginInstance(WebSignInPlugin())
        bridge?.registerPluginInstance(LookPlugin())
        bridge?.registerPluginInstance(WechatSignInPlugin())
        bridge?.registerPluginInstance(CalendarPlugin())
        bridge?.registerPluginInstance(WidgetDataPlugin())
        bridge?.registerPluginInstance(HapticPlugin())
        // 与 HTML 首屏和下拉回弹区使用同一张纸，深浅色切换时由 UIKit 更新。
        let paper = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 23/255, green: 31/255, blue: 29/255, alpha: 1)
                : UIColor(red: 248/255, green: 245/255, blue: 236/255, alpha: 1)
        }
        view.backgroundColor = paper
        guard let webView else { return }
        #if DEBUG
        // 只给模拟器自动检查用（e2e/ios-widget）：开页前先跑一段脚本，正式包没有
        if let js = ProcessInfo.processInfo.environment["HUANGLI_JS"] {
            webView.configuration.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        if let page = fromWidget { // 赶在页面自己那段「打开先看：整月」（index.html）前面
            webView.configuration.userContentController.addUserScript(WKUserScript(source: "if(!location.hash)history.replaceState(null,'','\(page)')", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView.backgroundColor = paper
        webView.scrollView.backgroundColor = paper
        webView.allowsBackForwardNavigationGestures = true // 从左边缘滑回上一页，和 Safari 一样；页面自己的左右滑让开了边上 24 点（src/ui/swipe.ts）

        cover.backgroundColor = paper
        cover.isHidden = true
        cover.isUserInteractionEnabled = false
        cover.translatesAutoresizingMaskIntoConstraints = false
        webView.addSubview(cover)
        NSLayoutConstraint.activate([
            cover.topAnchor.constraint(equalTo: webView.topAnchor),
            cover.leadingAnchor.constraint(equalTo: webView.leadingAnchor),
            cover.trailingAnchor.constraint(equalTo: webView.trailingAnchor),
            cover.bottomAnchor.constraint(equalTo: webView.safeAreaLayoutGuide.topAnchor)
        ])
        // 收起时等键盘走完、页面落回原位再撤
        for (name, hidden) in [(UIResponder.keyboardWillShowNotification, false), (UIResponder.keyboardDidHideNotification, true)] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in self?.cover.isHidden = hidden }
        }

        // WebKit 冷启动到 HTML 骨架出现之间，先给出原生反馈。只观察首次导航。
        let spinner = UIActivityIndicatorView(style: .medium)
        spinner.accessibilityLabel = "正在打开黄历"
        spinner.isUserInteractionEnabled = false
        spinner.translatesAutoresizingMaskIntoConstraints = false
        webView.addSubview(spinner)
        NSLayoutConstraint.activate([
            spinner.centerXAnchor.constraint(equalTo: webView.centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: webView.centerYAnchor)
        ])
        // 首次导航卡住时允许手动重新打开。页面就绪后不再打断用户操作。
        retry.setTitle("重新打开黄历", for: .normal)
        retry.setTitleColor(.label, for: .normal)
        retry.titleLabel?.font = .preferredFont(forTextStyle: .body)
        retry.titleLabel?.adjustsFontForContentSizeCategory = true
        retry.addTarget(self, action: #selector(retryLaunch), for: .touchUpInside)
        retry.translatesAutoresizingMaskIntoConstraints = false
        webView.addSubview(retry)
        NSLayoutConstraint.activate([
            retry.centerXAnchor.constraint(equalTo: spinner.centerXAnchor),
            retry.topAnchor.constraint(equalTo: spinner.bottomAnchor, constant: 12),
            retry.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
        ])
        offerRetryIfNeeded()
        spinner.startAnimating()
        startup = webView.observe(\.isLoading, options: [.new]) { [weak self] _, change in
            guard change.newValue == false else { return }
            DispatchQueue.main.async {
                guard let self, let webView = self.webView, !webView.isLoading else { return }
                guard webView.url != nil else {
                    self.retry.isHidden = false
                    return
                }
                self.syncSafeArea()
                self.startup = nil
                self.retry.removeFromSuperview()
                spinner.removeFromSuperview()
            }
        }
        // WKWebView 里 window.print() 什么都不弹：转给系统打印框（可打印、可存 PDF），照用页面的 @media print 排版
        let ucc = webView.configuration.userContentController
        ucc.add(PrintHandler(self), name: "print")
        ucc.addUserScript(WKUserScript(source: "window.print=function(){webkit.messageHandlers.print.postMessage(document.title)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}

/// 单独一个对象接消息：userContentController 会强引用 handler，避免和页面容器互相持有。
final class PrintHandler: NSObject, WKScriptMessageHandler {
    private weak var host: CAPBridgeViewController?
    init(_ host: CAPBridgeViewController) { self.host = host }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let webView = host?.webView else { return }
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = (message.body as? String) ?? "问卦•黄历"
        let pc = UIPrintInteractionController.shared
        pc.printInfo = info
        pc.printFormatter = webView.viewPrintFormatter()
        pc.present(animated: true)
    }
}

/// 原生「通过 Apple 登录」：只取 identity token 交给前端（前端再交 Supabase）。
/// 自带而不用 @capacitor-community/apple-sign-in：它最新 7.1.0 的 Swift 包锁在 Capacitor 7，与 Capacitor 8 解析冲突。
@objc(AppleSignInPlugin)
public class AppleSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "AppleSignInPlugin"
    public let jsName = "AppleSignIn"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)]
    private var pending: CAPPluginCall?

    @objc func authorize(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil else {
                call.reject("正在通过 Apple 登录，请先完成这次登录。")
                return
            }
            self.pending = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.email, .fullName]
            request.nonce = call.getString("nonce")
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = credential.identityToken, let token = String(data: data, encoding: .utf8) else {
            pending?.reject("没有拿到 Apple 的登录凭证，请再试一次。")
            pending = nil
            return
        }
        pending?.resolve(["identityToken": token])
        pending = nil
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        pending?.reject(canceled ? "已取消登录。" : error.localizedDescription, canceled ? "canceled" : nil)
        pending = nil
    }
}

/// 通过 Google 登录：开系统自带的登录小窗（和 Safari 共用登录状态），登完跳回 huangli://login，把那条网址交给前端（src/services/native.ts）。
class WebSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    let identifier = "WebSignInPlugin"
    let jsName = "WebSignIn"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)]
    private var session: ASWebAuthenticationSession?

    @objc func open(_ call: CAPPluginCall) {
        guard let url = call.getString("url").flatMap({ URL(string: $0) }), url.scheme == "https" else { return call.reject("登录地址不对。") }
        DispatchQueue.main.async {
            guard self.session == nil else { return call.reject("正在登录，请先完成这次登录。") }
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "huangli") { [weak self] back, error in
                DispatchQueue.main.async { self?.session = nil }
                if let back { return call.resolve(["url": back.absoluteString]) }
                let canceled = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                call.reject(canceled ? "已取消登录。" : "登录未完成，请再试一次。", canceled ? "canceled" : nil)
            }
            session.presentationContextProvider = self
            self.session = session
            session.start()
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.webView?.window ?? ASPresentationAnchor()
    }
}

/// 设置里的深浅色（自动、浅色、深色）：换整个窗口的，状态栏、键盘、日期框、网页一起变。记在本机，下次打开前就换好（SceneDelegate）。
class LookPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LookPlugin"
    let jsName = "Look"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]
    private static let key = "huangli.look"

    static func apply(to window: UIWindow?) {
        switch UserDefaults.standard.string(forKey: key) {
        case "light": window?.overrideUserInterfaceStyle = .light
        case "dark": window?.overrideUserInterfaceStyle = .dark
        default: window?.overrideUserInterfaceStyle = .unspecified
        }
    }

    @objc func set(_ call: CAPPluginCall) {
        UserDefaults.standard.set(call.getString("look") ?? "", forKey: Self.key)
        DispatchQueue.main.async {
            Self.apply(to: self.bridge?.webView?.window)
            call.resolve()
        }
    }
}

/// 微信登录：只取微信给的一次性 code 交给前端（前端交服务器 /api/auth/wechat，server/wechat.ts）。
/// AppID 在 Info.plist 的 WechatAppID（构建设置 WECHAT_APP_ID，还没批下来时是占位的 wengua-weixin：它也是跳回本 App 的网址名，空着上传会被退回）；不是 wx 开头或没装微信时 available 回 false，页面不显示按钮。
@objc(WechatSignInPlugin)
public class WechatSignInPlugin: CAPPlugin, CAPBridgedPlugin, WXApiDelegate {
    public let identifier = "WechatSignInPlugin"
    public let jsName = "WechatSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise),
    ]
    /// 与微信开放平台「问卦•黄历」填的 Universal Links 一致；wengualabs.com 的 apple-app-site-association 认这一段。
    static let universalLink = "https://wengualabs.com/huangli/wx/"
    private static weak var shared: WechatSignInPlugin?
    private static let registered: Bool = {
        guard let id = Bundle.main.object(forInfoDictionaryKey: "WechatAppID") as? String, id.hasPrefix("wx") else { return false }
        return WXApi.registerApp(id, universalLink: universalLink)
    }()
    private var pending: CAPPluginCall?
    private var state = ""

    override public func load() {
        WechatSignInPlugin.shared = self
    }

    /// SceneDelegate 收到跳回本 App 的链接时先问这里；是微信的就由微信 SDK 处理。
    static func handle(url: URL) -> Bool {
        guard registered, let s = shared else { return false }
        return WXApi.handleOpen(url, delegate: s)
    }

    static func handle(activity: NSUserActivity) -> Bool {
        guard registered, let s = shared else { return false }
        return WXApi.handleOpenUniversalLink(activity, delegate: s)
    }

    @objc func available(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["available": WechatSignInPlugin.registered && WXApi.isWXAppInstalled()])
        }
    }

    @objc func authorize(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard WechatSignInPlugin.registered, WXApi.isWXAppInstalled() else {
                call.reject("这台手机没有装微信。")
                return
            }
            guard self.pending == nil else {
                call.reject("正在微信登录，请先完成这次登录。")
                return
            }
            self.pending = call
            self.state = UUID().uuidString
            let req = SendAuthReq()
            req.scope = "snsapi_userinfo"
            req.state = self.state
            WXApi.send(req) { ok in
                if !ok { self.finish(nil, "没能打开微信，请再试一次。") }
            }
        }
    }

    public func onResp(_ resp: BaseResp) {
        guard let r = resp as? SendAuthResp else { return }
        if r.errCode == 0, let code = r.code, r.state == state {
            finish(code, nil)
        } else {
            // -2：用户在微信里点了取消
            finish(nil, r.errCode == -2 ? "已取消登录。" : "微信登录未完成，请再试一次。", canceled: r.errCode == -2)
        }
    }

    private func finish(_ code: String?, _ error: String?, canceled: Bool = false) {
        guard let call = pending else { return }
        pending = nil
        if let code { call.resolve(["code": code]) } else { call.reject(error ?? "微信登录未完成。", canceled ? "canceled" : nil) }
    }
}

/// 轻震（src/services/haptic.ts）：选中、拿掉、撕一页、办成、没成各一种。系统设置里关了触感的，系统自己不震。
class HapticPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "HapticPlugin"
    let jsName = "Haptic"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise)]

    @objc func play(_ call: CAPPluginCall) {
        let kind = call.getString("kind")
        DispatchQueue.main.async {
            switch kind {
            case "ok": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "bad": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "off": UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "tear": UIImpactFeedbackGenerator(style: .soft).impactOccurred()
            default: UISelectionFeedbackGenerator().selectionChanged()
            }
            call.resolve()
        }
    }
}

/// 加到日历：弹出系统自带的新建日程框，标题、日期、前一晚 8 点提醒都填好，用户自己点「添加」。
/// iOS 17 起这个框不用读日历的权限；更早的系统回错误，网页那边改走系统分享。
class CalendarPlugin: CAPPlugin, CAPBridgedPlugin, EKEventEditViewDelegate {
    let identifier = "CalendarPlugin"
    let jsName = "CalendarAdd"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "add", returnType: CAPPluginReturnPromise), CAPPluginMethod(name: "addMany", returnType: CAPPluginReturnPromise)]
    private let store = EKEventStore()
    private static let format = {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.calendar = Calendar(identifier: .gregorian)
        format.dateFormat = "yyyy-MM-dd"
        return format
    }()
    private var pending: CAPPluginCall?

    @objc func add(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *), let title = call.getString("title"),
              let day = call.getString("date").flatMap({ Self.format.date(from: $0) }) else { return call.reject("unavailable") }
        DispatchQueue.main.async {
            guard self.pending == nil, let page = self.bridge?.viewController else { return call.reject("unavailable") }
            let store = EKEventStore()
            let event = EKEvent(eventStore: store)
            event.title = title
            event.notes = call.getString("notes")
            // 有推荐时辰的放在那个钟点（手机当地时间），没有的全天；都在前一晚 8 点提醒
            let clock = Calendar(identifier: .gregorian)
            if let from = call.getInt("from"), let to = call.getInt("to"),
               let start = clock.date(bySettingHour: from, minute: 0, second: 0, of: day),
               let end = clock.date(bySettingHour: to, minute: 0, second: 0, of: day) {
                event.startDate = start
                event.endDate = end
                event.addAlarm(EKAlarm(relativeOffset: -Double(4 + from) * 3600))
            } else {
                event.isAllDay = true
                event.startDate = day
                event.endDate = day
                event.addAlarm(EKAlarm(relativeOffset: -4 * 3600))
            }
            // 要早备的（立碑、婚礼、搬家）再提前几天响一次，上午 10 点；和日历文件同一个算法（src/domain/ics.ts）
            for days in (call.getArray("ahead") ?? []).compactMap({ ($0 as? NSNumber)?.intValue }) {
                event.addAlarm(EKAlarm(relativeOffset: -Double(days * 24 - 10 + (event.isAllDay ? 0 : call.getInt("from") ?? 0)) * 3600))
            }
            let editor = EKEventEditViewController()
            editor.eventStore = store
            editor.event = event
            editor.editViewDelegate = self
            self.pending = call
            page.present(editor, animated: true)
        }
    }

    /// 一次加好几天（做七排期）：系统新建日程框一次只能填一条，分享面板里又没有「日历」，所以直接写进系统日历。只要写入权限（iOS 17 起），读不到用户的日程。
    @objc func addMany(_ call: CAPPluginCall) {
        let days = (call.getArray("days") ?? []).compactMap { $0 as? JSObject }
        let done: (Bool, Error?) -> Void = { ok, _ in
            DispatchQueue.main.async { ok ? self.save(days, call) : call.reject("没有日历权限。", "denied") }
        }
        if #available(iOS 17.0, *) { store.requestWriteOnlyAccessToEvents(completion: done) } else { store.requestAccess(to: .event, completion: done) }
    }

    private func save(_ days: [JSObject], _ call: CAPPluginCall) {
        guard !days.isEmpty, let calendar = store.defaultCalendarForNewEvents else { return call.reject("没有可用的日历。") }
        do {
            for day in days {
                guard let title = day["title"] as? String, let date = (day["date"] as? String).flatMap({ Self.format.date(from: $0) }) else {
                    throw CocoaError(.formatting)
                }
                let event = EKEvent(eventStore: store)
                event.calendar = calendar
                event.title = title
                event.notes = day["notes"] as? String
                event.isAllDay = true
                event.startDate = date
                event.endDate = date
                event.availability = .free
                event.addAlarm(EKAlarm(relativeOffset: -4 * 3600))
                try store.save(event, span: .thisEvent, commit: false)
            }
            try store.commit()
            call.resolve()
        } catch {
            store.reset() // 有一条没存成就都不存，免得只加了一半
            call.reject("没能加进日历，请再试一次。")
        }
    }

    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
        pending?.resolve(["saved": action == .saved])
        pending = nil
    }
}
