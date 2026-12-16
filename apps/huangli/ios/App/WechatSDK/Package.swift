// swift-tools-version: 5.9
import PackageDescription

// 微信 iOS SDK（腾讯官方 OpenSDK 2.1.0，与 CocoaPods WechatOpenSDK-XCFramework 2.1.0 同一个包；2026-12-15 下载核对，SDK 本身不进 Git）。
// 升级：换 url 里的版本号，checksum 用 `swift package compute-checksum <zip>` 重算。
let package = Package(
    name: "WechatSDK",
    platforms: [.iOS(.v15)],
    products: [.library(name: "WechatSDK", targets: ["WechatSDK"])],
    targets: [
        .binaryTarget(
            name: "WechatOpenSDK",
            url: "https://dldir1.qq.com/WechatWebDev/opensdk/XCFramework/OpenSDK2.1.0.zip",
            checksum: "1f46ce001d14c9aaad598d6ebfd50ddb4113afa31e13a3fbf2366f0488ff1310"),
        // 静态库：照官方 podspec 链上它要的系统库
        .target(
            name: "WechatSDK",
            dependencies: ["WechatOpenSDK"],
            linkerSettings: [
                .linkedLibrary("z"), .linkedLibrary("sqlite3"), .linkedLibrary("c++"),
                .linkedFramework("Security"), .linkedFramework("UIKit"), .linkedFramework("CoreGraphics"), .linkedFramework("WebKit"),
            ]),
    ]
)
