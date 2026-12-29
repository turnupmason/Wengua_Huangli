import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

/// iOS 27 起，用 iOS 27 SDK 编的 App 必须走 UIScene 生命周期（Info.plist 的 UIApplicationSceneManifest 指向这里），否则一启动就被系统关掉。
/// 页面仍由 Main.storyboard 的 MainViewController（Capacitor 容器）载入。
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    /// 点小组件把 App 从头打开：设了「打开先看：整月」的也先进今日页，和小组件上写的是同一天。
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        LookPlugin.apply(to: window)
        if let url = connectionOptions.urlContexts.first(where: { $0.url.scheme == "huangli" })?.url {
            (window?.rootViewController as? MainViewController)?.fromWidget = Almanac.page(url)
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for context in URLContexts {
            if WechatSignInPlugin.handle(url: context.url) { continue }
            // 点小组件：App 已开着时回到今日页（没开着的见上面 willConnectTo）
            if context.url.scheme == "huangli" {
                (window?.rootViewController as? CAPBridgeViewController)?.webView?.evaluateJavaScript("location.hash='\(Almanac.page(context.url))'")
                continue
            }
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: context.url, options: [:])
        }
    }

    /// Universal Link（微信登录完跳回 https://wengualabs.com/huangli/wx/…）。
    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        if WechatSignInPlugin.handle(activity: userActivity) { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}
