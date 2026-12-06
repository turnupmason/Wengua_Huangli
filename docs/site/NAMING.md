# 产品命名与标识梳理（2026-12-06）

依据：原仓库 `Wengua_Meihua@1549c7c` 的代码与文档；App Store Connect 后台本会话无权访问，凡需后台确认的标「待确认」。

## 一、原问卦 App（保留原标识与发布历史，不改 Bundle ID）

| 项 | 值 | 出处 |
|---|---|---|
| 商店名称（中文） | 问卦 · 梅花易数 | `docs/app-store/LISTING.md`「已在 App Store Connect 建好，不改」 |
| 商店名称（英文） | Wengua · Meihua Yishu | 同上 |
| 副标题 | 梅花易数起卦，一盘一篇断语（备选：梅花易数起卦，古籍断语） | 同上 |
| 桌面显示名（appName） | 问卦 | `apps/mobile/capacitor.config.ts` |
| 网页 title | 问卦 · 梅花易数；关于页「关于问卦 · Wengua」 | `apps/mobile/index.html`、`WebWelcome.tsx:621` |
| 官网导航品牌 | 问卦 / WENGUA LABS | `WebWelcome.tsx:693–698` |
| Bundle ID / applicationId | com.wengualabs.wengua | `capacitor.config.ts`、`ios/App/App.xcodeproj/project.pbxproj`、`android/app/build.gradle` |
| Team ID | MQCLK7GGD2 | `docs/IOS_APP_STORE_RELEASE.md` |
| SKU | wengua-ios | 同上 |
| 数字 App Store ID | **待确认**（上架后在 App Store Connect → App 信息 → Apple ID） | 原仓库未记录 |
| URL scheme | 仅 Google 登录回调 `com.googleusercontent.apps.…`；无自有 scheme | `ios/App/App/Info.plist` |
| Universal Links / 关联域名 | 未发现配置 | 原仓库无 entitlements 文件含 applinks |
| 内购 Product ID | wengua.member.monthly、wengua.member.yearly、wengua.reading.single、wengua.reading.pack5；权益 `member` | `domain/membership.ts`、RevenueCat |
| Android 商店记录 | **待确认**（有 android 工程，未见 Play 上架记录） | — |

**命名建议（不改正式名，只做区分）**：原 App 的正式名已是「问卦 · 梅花易数」，已含「梅花易数」说明，无需改名。官网与黄历页提到它时统一写「问卦 · 梅花易数」；桌面名「问卦」保持不变。

## 二、问卦•黄历（新）

| 项 | 值 | 状态 |
|---|---|---|
| 正式名称 | 问卦•黄历（U+2022） | 已定（创始人） |
| 网页 title / 关于 / 分享卡 | 问卦•黄历 | 已用于 `apps/huangli/index.html`、App 头部、分享文字、日课表「问卦•黄历 出具」、`site/huangli/index.html` |
| 桌面显示名 | 建议「问卦•黄历」（iOS 主屏约 6 个汉字内可完整显示，需真机确认） | 待真机确认 |
| Bundle ID（iOS） | 建议 `com.wengualabs.huangli` | **待申请**（Apple Developer → Identifiers），沿用原命名规范 |
| applicationId（Android） | 建议 `com.wengualabs.huangli` | 待定（首发平台未定 Android） |
| App Store Connect 记录 | 建议名称「问卦•黄历」，SKU `huangli-ios` | **待建** |
| 内购商品 | `huangli.member.monthly`（$14.99/月）、`huangli.member.yearly`（$69.99/年），各 3 天免费（D-0007） | 价格已定，商品待建 |
| 网址 | 介绍页 `https://wengualabs.com/huangli`（提议）；网页版地址待定 | 见 D-0004 |

## 三、修改位置清单（正式改名时）

本轮没有对原产品做任何正式改名。若将来改原 App 显示名，需要同改：App Store Connect 名称、`capacitor.config.ts` 的 `appName`、iOS `Info.plist` 的 `CFBundleDisplayName`（若有）、`apps/mobile/index.html` title、`WebWelcome.tsx` 品牌与 title、`site/public/*.html` 页脚、商店截图文字；Bundle ID 与发布历史保持不变。
