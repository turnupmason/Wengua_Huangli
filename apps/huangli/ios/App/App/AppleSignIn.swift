import UIKit
import Capacitor
import AuthenticationServices
import WebKit

/// 页面容器：在 Capacitor 的容器上注册本工程自带的插件（Main.storyboard 指向这里）。
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppleSignInPlugin())
        // 与 HTML 首屏和下拉回弹区使用同一张纸，深浅色切换时由 UIKit 更新。
        let paper = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 23/255, green: 31/255, blue: 29/255, alpha: 1)
                : UIColor(red: 248/255, green: 245/255, blue: 236/255, alpha: 1)
        }
        view.backgroundColor = paper
        bridge?.webView?.backgroundColor = paper
        bridge?.webView?.scrollView.backgroundColor = paper
        // WKWebView 里 window.print() 什么都不弹：转给系统打印框（可打印、可存 PDF），照用页面的 @media print 排版
        guard let ucc = webView?.configuration.userContentController else { return }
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
