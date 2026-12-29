# 问卦•黄历 iOS 上架步骤（Capacitor 壳；RELEASE R5–R9）

> 2026-12-07 · 分支 `claude/ios-shell` 做了配置（当时在 Windows，未生成工程）。2026-12-10 · 分支 `claude/ios-app` 在 Mac（Xcode 27.2）上生成了 `apps/huangli/ios/`，模拟器编译、运行通过；**未签名、未真机测试****。下面分三部分：已做的；创始人在各后台要做的（只写步骤与要填的值，密钥、密码不进仓库，不替创始人点同意条款或付款）；在 Mac 上要做的。

## 1. 已在本仓库做好的

| 项 | 位置 | 说明 |
|---|---|---|
| Capacitor 8 依赖 | `apps/huangli/package.json` | `@capacitor/core`、`@capacitor/ios` 8.3.8，`@capacitor/cli` 8.3.8（开发依赖），`@revenuecat/purchases-capacitor` 15.1.0（要求 Capacitor 8），原生 Apple 登录改用工程自带插件 `ios/App/App/AppleSignIn.swift`（`@capacitor-community/apple-sign-in` 最新 7.1.0 锁在 Capacitor 7，与 8 解析冲突，2026-12-10 移除） |
| 壳配置 | `apps/huangli/capacitor.config.ts` | `appId` = `com.wengualabs.huangli`，`appName` = 问卦•黄历，`webDir` = `dist` |
| App 用的构建 | `npm run build:app`（`vite build --mode app`，读 `.env.app`）；`npm run ios:sync` = 构建＋`cap sync ios` | 接口走 `https://wengualabs.com/huangli/api`（页面在 `capacitor://localhost`，要写完整地址） |
| 跨域 | `apps/huangli/wrangler.jsonc` `ALLOWED_ORIGINS` 加 `capacitor://localhost` | **合进主线、Worker 重新部署后才生效**；官网 Worker 转发 `/huangli/api/*` 时要把 `Origin` 与 CORS 响应头原样转过去（在 Wengua_Meihua 仓库，由官网会话核对） |
| App 内购 | `src/services/store.ts` 的 `nativeStore` | iOS 壳里自动换用：RevenueCat iOS SDK，只看 Offering `huangli`，只卖 `huangli.member.monthly`／`yearly`，权益 `huangli_member`；App User ID = Supabase 用户 id（与网页同一顾客）；有「恢复购买」与管理订阅入口。**App 里绝不走网页付款**（`VITE_REVENUECAT_WEB_KEY` 不在 `.env.app`） |
| 通过 Apple 登录 | `src/services/native.ts` `signInWithAppleNative` | 原生弹窗拿 identity token（带 SHA-256 nonce），交 Supabase `signInWithIdToken` |
| Google 登录 | `AccountSheet.tsx` | 系统登录小窗（`AppleSignIn.swift` `WebSignInPlugin`），经 `/api/auth/google` 出、`/api/auth/back` 回；Supabase 的 `https://wengualabs.com/**` 已放行，不用另加（2026-12-29）。邮箱验证码、内部号密码照常可用 |
| 「官网」链接 | `App.tsx` `ON_SITE` | 壳里不显示（壳的地址也叫 localhost，先认 http(s)） |
| 梅花易数 | — | App 页面不提梅花易数（D-0005）；会员说明沿用网页版现行文案（已删梅花易数字样） |

工程 2026-12-10 已生成、入库（下面「2026-12-10」一节）。没做、要另定的：Keychain 存登录会话（现用 WKWebView 的 localStorage，手机自己清理存储时可能掉登录；换不换由创始人定）；推送（没有服务器推送，不开；手机提醒走本机，不用推送证书）。
关联域名已经写在 `App.entitlements`（`applinks:wengualabs.com`）：只给微信登录跳回来用，官网只认 `/huangli/wx/*` 这一段（D-0032），别的链接照旧在浏览器里开。

## 2. 创始人在后台要做的（按顺序）

### 2.1 Apple Developer（团队 MQCLK7GGD2）— R6
1. Certificates, Identifiers & Profiles → Identifiers → ＋ → App IDs → App。
   - Description：`Wengua Huangli`；Bundle ID（Explicit）：`com.wengualabs.huangli`。
   - Capabilities 勾：**Sign In with Apple**、**App Groups**（小组件，见下面「2026-12-22」一节）、**Associated Domains**（工程里已写 `applinks:wengualabs.com`，App ID 上不勾就签不了名）、**In-App Purchase**（默认就有）。
2. Sign in with Apple 的 Services ID 不用新建（原生登录用 App ID 本身）。

### 2.2 Supabase（同一项目 `yjrldtbxorarrfkndzzt`）
1. Authentication → Providers → Apple → **Client IDs** 里加上 `com.wengualabs.huangli`（与梅花易数原有的 ID 并列，逗号分隔）。保存。
2. 不需要加新的 Redirect URL（原生登录不跳转）。

### 2.3 App Store Connect — R7、R9
**2026-12-29 已填好**：第 1、2 条，第 3 条六项（已发布），第 4 条。
1. 我的 App → ＋ → 新建 App：平台 iOS；名称 **问卦•黄历**；主要语言 简体中文；套装 ID 选 `com.wengualabs.huangli`；SKU `huangli-ios`；用户访问权限 完全访问。
2. App 内购买项目 → 订阅 → 新建订阅群组 `问卦•黄历会员`，内建两项（D-0007）：

| 参考名称 | 产品 ID | 时长 | 价格 | 推介优惠 |
|---|---|---|---|---|
| 黄历会员 包月 | `huangli.member.monthly` | 1 个月 | US$5.99 | 免费，1 周（新订阅者；每账号一次，D-0023） |
| 黄历会员 包年 | `huangli.member.yearly` | 1 年 | US$29.99 | 免费，1 周（新订阅者；每账号一次，D-0023） |

   每项填本地化显示名称与描述（例：「黄历会员（包月）」「按事选日、候选理由、典籍全文、推算工具」），上传审核截图（开通页截图即可）。
3. App 信息 → App 隐私 → 数据收集（据现行代码如实填）：
   - **联系信息 → 电子邮件地址**：用于 App 功能、账号管理；与用户身份关联；不用于追踪。
   - **标识符 → 用户 ID**（Supabase 账号 id）：App 功能；关联身份；不追踪。
   - **购买项目 → 购买历史**（RevenueCat）：App 功能；关联身份；不追踪。
   - 「我家」的生日、坐向默认只存在设备上，用户自己打开「存到账号」才上传（见下一条）；出日课委托资料同样只在设备上。
   - **「存到账号」（D-0041）2026-12-29 已放开，现在就要勾上这几项**，都选「用于 App 功能」「与用户身份关联」「不用于追踪」：
     - **用户内容 → 其他用户内容**：问过的事、我的梦、定好的日子（连同打的勾、办完怎么答的）、家里的日子、起名收藏。
     - **联系信息 → 姓名**：用户在「我家」里填的自己和家里人的称呼。
     - **其他数据 → 其他数据类型**：生日、出生时刻、房子朝向（Apple 没有单独的「生日」一项）。
     - 不勾「健康」「敏感信息」：家里有没有孕妇、拜哪几位神、过世的人的生日不进账号，看病、受伤、轻生这类提问本来就不记（`src/domain/keepList.ts` 的名单、`src/domain/qiuzhu.ts`）。以后往名单里加东西，先回来看这一条。
     - 开关要在送审之前放出来，或在审核备注里写明；App 上架后才在服务器上打开新功能，容易被当成藏着的功能退回。
     - 第 5.1.1(v) 条（App 里能删账号）：删账号会先删存到账号的资料。
   - 不收集位置（坐向用户手填，或点开罗盘读一下：`ui/CompassGo.tsx` 只用方向传感器，照磁北，不读定位）。
4. 隐私政策网址：`https://wengualabs.com/privacy`（与网页版同一份；上架前确认该页写到黄历）。
5. 年龄分级问卷：无暴力、赌博等，按实际勾选；类别建议「生活」。

### 2.4 RevenueCat（问卦项目）— R9
**2026-12-29 第 1–5 条已做好**（应用 `app8e15ea9fc2`，key 在 `.env.app`）。
1. Project settings → Apps → ＋ App Store：Bundle ID `com.wengualabs.huangli`；App Store Connect 的 **In-App Purchase Key**（.p8）或 App-Specific Shared Secret 按页面提示上传（创始人在 App Store Connect → 用户和访问 → 集成 生成）。
2. Products → 从 App Store 导入 `huangli.member.monthly`、`huangli.member.yearly`。
3. Entitlements → `huangli_member` → 挂上这两个 App Store 商品（**不要挂到 `member`**，D-0009）。
4. Offerings → `huangli`（网页已有）→ 套餐 `$rc_monthly`、`$rc_annual` 各加上对应的 App Store 商品（与 Stripe 商品并列）。
5. API keys → 复制 App Store 应用的 **Public SDK key（`appl_…`）**，交给在 Mac 上打包的人，写进 `apps/huangli/.env.app` 的 `VITE_REVENUECAT_IOS_KEY=`（公开值，可以提交；也可只在本机填）。
6. 网页版的 7 天试用：在 RevenueCat Web Billing（Stripe）给两个商品设 7 天试用，与 App Store 的推介优惠分开设。

## 3. 在 Mac 上要做的（Node ≥ 22、Xcode；插件走 Swift Package Manager，不用 CocoaPods）

```bash
cd apps/huangli
npm ci
npm run ios:sync           # 每次改网页后：构建 dist/ 并拷进 ios（工程已在仓库里，不要再 npx cap add ios）
npx cap open ios
```

Xcode 里：
1. TARGETS → App、HuangliWidget 两个都要 → Signing & Capabilities：Team 选 MQCLK7GGD2。Bundle Identifier（`com.wengualabs.huangli`、`….widget`）和 Sign in with Apple、App Groups、Associated Domains 工程里都已写好；只补 **In-App Purchase**。
2. 名字、最低版本（App iOS 15、小组件 iOS 16）已写好；版本号两个 target 都是 `1.0`、Build `1`，每次上传 Build 加一，两个一起改。
3. `ITSAppUsesNonExemptEncryption` 已写成 NO（只用 HTTPS 和系统自带的加密；创始人 2026-12-29 同意）：以后每次上传不用再在网页上答出口合规。以后加了自己的加密，先回来改这一条。
4. 隐私清单 PrivacyInfo.xcprivacy：Capacitor 与 RevenueCat 自带。App 和小组件自己的 Swift 没用到要申报的接口（UserDefaults、文件时间、开机时间、磁盘空间、键盘列表；2026-12-24 查过），不用另写；以后加了这几类，当场补一份。微信 SDK 是静态库，它自己那份不一定会进安装包，所以 App 自己带一份 `App/PrivacyInfo.xcprivacy`，申报偏好存储（CA92.1）、不追踪（2026-12-29）。
5. Product → Archive → Distribute → App Store Connect，上传后在 TestFlight 装到手机。

## 4. 上架前真机逐项核对（未做，第 1 节代码均未在真机跑过）

| # | 项 | 怎么验 | 期望 |
|---|---|---|---|
| T1 | 打开 App | 首屏今日黄历 | 无「官网」链接；底部五个频道 |
| T2 | 接口 | 今日、选日子出数据 | 走 wengualabs.com，无跨域报错（线上 Worker 要带着 `ALLOWED_ORIGINS`） |
| T3 | 通过 Apple 登录 | 账号页点「通过 Apple 登录」 | 原生弹窗，登录后显示账号。点「通过 Google 登录」也走一遍：提示写 wengualabs.com，选完账号自己回到 App |
| T4 | 邮箱验证码登录 | 填邮箱收码 | 登录成功 |
| T5 | 关 App 再开 | 杀进程重开 | 仍是登录状态 |
| T6 | 开通（沙盒账号） | 开通页点包年 | App Store 付款弹窗，显示 1 周免费；买完会员生效（选日子出候选） |
| T7 | 恢复购买 | 退出登录→重登→恢复购买 | 会员恢复 |
| T8 | 跨端 | 同账号在网页登录 | 网页也是会员 |
| T9 | 梅花易数会员 | 只有梅花易数会员的账号 | 黄历会员功能可用（服务器 `membershipOf`），页面不出现梅花易数字样 |
| T10 | 取消订阅 | 账号页「管理订阅」 | 跳到 App Store 订阅管理 |

## 5. 记录

- 2026-12-07 · Claude（`claude/ios-shell`）：第 1 节代码与配置；`npx tsc --noEmit` 通过，`npx vitest run` 608 passed／1 skipped，`npm run build:site`、`npm run build:app` 通过。`npx cap add ios` 用 Capacitor 7 在 Windows 试过能生成工程，但 RevenueCat 插件要 Capacitor 8，而 Capacitor 8 的 CLI 要 Node ≥ 22（本机 20），所以工程留到 Mac 上生成，未入库。

## 2026-12-10 · 在 Mac 上生成工程（分支 `claude/ios-app`）

- `npx cap add ios`（Capacitor 8.3.8，Swift Package Manager），工程在 `apps/huangli/ios/App`；Bundle ID `com.wengualabs.huangli`，显示名「问卦•黄历」。
- 图标：`brand/huangli/png/huangli-app-icon-1024.png` 去掉透明通道后放进 AppIcon。
- `App.entitlements`：Sign in with Apple；两套构建设置都指向它。
- iOS 27 SDK 要求 UIScene 生命周期：Info.plist 加 `UIApplicationSceneManifest`，`AppDelegate.swift` 加 `SceneDelegate`（链接回调转给 Capacitor）。
- `AppleSignIn.swift`：`MainViewController`（Main.storyboard 指向它）注册自带的 `AppleSignIn` 插件，前端 `src/services/native.ts` 用 `registerPlugin('AppleSignIn')`。
- 模拟器（iPhone 17，2026-12-22）：做七排期点「加到日历」，系统问一次权限，允许后 10 个日子都在日历里，日期正确。真机未核。
- 模拟器（iPhone 18 Pro，iOS 27）：编译通过；今日、选日子、登录页与网页版一致；登录页不显示 Google；点「通过 Apple 登录」已调到系统登录服务，因未签名返回 AKAuthenticationError -7026（缺权限），签名后再测。
- 接口：App 页面来源是 `capacitor://localhost`，`wrangler.jsonc` 的 `ALLOWED_ORIGINS` 已含它，**合进主线、Worker 重新部署后才生效**；在那之前 App 里显示「黄历暂时连不上」。
- 构建：`cd apps/huangli && npm run ios:sync`，再用 Xcode 打开 `ios/App/App.xcodeproj`，选团队 MQCLK7GGD2 签名。

## 2026-12-24 · 手感和老机型（D-0046）

- 最低支持 iOS 15。**页面代码里不能写「(?<=」「(?<!」的正则**：iOS 16.4 以前的 Safari 一读到就报错，整个文件打不开（2026-12-24 查出首页、选日子、推算等 30 处，改掉了；`tests/old-iphone.test.ts` 守着）。这里没有 iOS 15、16 的模拟器，只核了代码和打好的包，**没在老手机上打开过**。
- 从左边缘划回上一页：`MainViewController` 里开 `allowsBackForwardNavigationGestures`，页面自己的左右滑让开边上 24 点。**要真机试一下**：云端模拟器判断不了——2026-12-24 用三种合成滑法（慢拖、快划、拖过去停一下）在 App、同一个壳里的朴素页、Safari 的两张朴素网页、Safari 网页版上各试一遍，连朴素网页都一次没回去，只有系统设置回得去（合成的手指对网页的边缘手势不灵）。对照实验已撤，记录在提交 8a869404。
- 轻震：`src/services/haptic.ts`，用系统自带的，网页上不震。模拟器感觉不到，要真机。
- 长按链接不弹网页预览（`allowsLinkPreview = false`）。

## 2026-12-22 · 桌面小组件与手机提醒（D-0038 第四节）

| 项 | 位置 | 说明 |
|---|---|---|
| 小组件 | `ios/App/HuangliWidget/`（target `HuangliWidget`，bundle `com.wengualabs.huangli.widget`，iOS 16 起） | 两款。「今日黄历」（kind `HuangliWidget`）：桌面小号、中号，锁屏长条、单行；样子同 App 的日签（宋体大字日子、宜绿忌红，深色一套；倒数用墨色）。「撕历」（kind `HuangliTear`，`Tear.swift`，2026-12-24）：小、中、大三号，长得像分享图的「撕页」：墨色抬头带装订孔、大号日子、竖排农历和星期、干支一行、宜忌各一行，大号底下有撕口；元旦、春节、元宵、端午、中秋、除夕抬头换红，家里那天有忌日的不换。都不联网，只读 App 写好的文件，零点自己换页。照片由 `e2e/ios-widget/WidgetCheck.swift` 在模拟器上拍，`e2e/ios-widget/Host.swift` 用同一份画面代码把四种机型大小、深浅、系统字放大一次画全（GitHub 的 `ios-widget`） |
| 数据 | `ios/App/App/WidgetData.swift` → App Group `group.com.wengualabs.huangli` 里的 `almanac.json` | App 每次打开、回到前台、定了日子都会重写；往后 90 天约 27 KB（2026-12-26 起，原来 35 天），约一周取一次；第 36 天起照通用的宜忌，加上冲本人、忌日这些家里的事。小组件一次排 7 天，到期自己重读文件。用完了写日期、农历（从 App 给的每月初一往后数：系统自带的农历把 2027 年春节算成 2月7日，不能用）、定好的事还有几天 |
| 提醒 | `src/domain/remind.ts` 排、`src/services/remind.ts` 发（`@capacitor/local-notifications`） | 全在本机；默认全关，打开第一个开关才问通知权限；最多排 60 条 |
| 点开 | 小组件走 `huangli://today`；提醒带着要去的页。手机时区在日本的多写六曜，「撕历」上点它走 `huangli://liuyao`（D-0047 第 161 条）；有节日图的那天点日子走 `huangli://share`，打开就是那张图 | |

**上架前在 Apple 后台要做的（创始人）**：
1. Certificates, Identifiers & Profiles › Identifiers › App Groups：新建 `group.com.wengualabs.huangli`。
2. `com.wengualabs.huangli` 勾上 App Groups 并选这一组；新建 App ID `com.wengualabs.huangli.widget`，同样勾上。**2026-12-29 两步都做好了**：小组件的标识是命令行打包时自动建的，组要在网页上手动建、再到两个标识里各勾一次（命令行不会代做，缺了就报描述文件与 application-groups 对不上）。
3. App 与小组件的版本号（`MARKETING_VERSION`、`CURRENT_PROJECT_VERSION`）要一起改，不一致传不上去。

不需要推送证书（没有服务器推送）。隐私问卷不变：提醒和小组件都不把资料传出手机（登录后自己打开「存到账号」的另算，见 2.3 第 3 条）。

自动检查：`.github/workflows/ios-widget.yml`（推到 `ios-widget/**` 分支）在 iPhone 17 模拟器里开提醒、等它弹出来、点开，再把两款小组件加到桌面，深色、透明、带色、锁屏各看一遍；手机换成简体、繁体再各看一遍，认图上的字，认出「…」就算没过；出包时核一遍只认 iPhone、繁体那份在包里；17 Pro、17 Pro Max、SE 各加一遍小组件。截图在 Artifacts「ios-widget」，`画/` 里是用同一份画面代码一次画全的各种大小。

小组件的字：`serif-600.ttf` 只收小组件会写到的字。改了 `src/domain/leafDay.ts`、`digest.ts`、`remind.ts`、`homeSay.ts` 一类会写进小组件的话，跑 `python scripts/build-ui-fonts.py` 重出；漏了字，`tests/round40-6.test.ts` 会报。

**自带宋体的字一律用 `Serif.say(...)` 写，不直接 `Text(...)`**：小组件由我们的扩展量宽、系统来画。手机是中文、日文的，系统画自带字体时会给标点后面、数字和字中间另加空，扩展量的时候没有，一行就截成「…」；写明按哪种语言排，两边才一样。2026-12-25 在模拟器上十几种写法并排拍过（run 51789653873）：换字体的标点表、字距、`fixedSize`、环境里换语言都没用。系统自己的字没这个毛病。`tests/round40-6.test.ts` 守着。

**繁体**：手机是繁体的，图标下面的名字、权限框里的话、小组件库里的名字和介绍、没资料那句用 `zh-Hant.lproj` 里的（App 和小组件各一份）；小组件上的字由 App 按「设置」里的简繁写好（`widgetJson`），自己起的名字照原样。
