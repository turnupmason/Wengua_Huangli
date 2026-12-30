# 发布清单（问卦•黄历）

每一项是独立的发布动作，按真实授权执行并在此记录日期、执行人与结果。R2、R3 已于 2026-12-07 执行（见下表）；R1 的「main」实为主线 `claude/huangli-bootstrap`，推送即自动部署。

| # | 动作 | 前置 | 状态 |
|---|---|---|---|
| R1 | 合并开发分支到 `main` | 创始人审阅 | 待定 |
| R2 | 部署黄历 Worker（`apps/huangli/wrangler.jsonc`，名称 `wengua-huangli`） | Cloudflare 权限；用 `npm run build:site` 构建（地址已定 wengualabs.com/huangli/app/，接口 /huangli/api/*，创始人 2026-12-07；见 docs/site/INTEGRATION.md 第 0、2 节）；`SUPABASE_URL`、`SUPABASE_ANON_KEY` 填原项目公开值；`ALLOWED_ORIGINS` | **2026-12-07 已执行**：创始人在 Cloudflare 从本仓库 `claude/huangli-bootstrap`（apps/huangli）自动部署 `wengua-huangli` |
| R3 | 官网接入 `/huangli` 介绍页、`/huangli/app/` 转发与首页「黄历」入口 | 原仓库单独分支，见 docs/site/INTEGRATION.md | **2026-12-07 已上线**：原仓库 main `3dcbb35`、`87df399`；线上实测 `/`、`/huangli/`、`/huangli/app/`、`/huangli/api/*` 正常 |
| R4 | Supabase：在 Authentication → URL Configuration 加黄历网页版回跳地址 | 地址 `https://wengualabs.com/huangli/app/` | 不需要：已有 `https://wengualabs.com/**` |
| R5 | 客户端登录界面接入（Apple、Google、邮箱验证码、内部号密码、手机号） | 已迁（`src/services/accounts.ts`、`src/ui/AccountSheet.tsx`）；需 `VITE_SUPABASE_*`，Supabase 后台 Redirect URLs 加黄历网址；真账号创始人用过（2026-12-29「存到账号」两台设备都登录过） | 已上线 |
| R6 | iOS：Apple Developer 新建 App ID `com.wengualabs.huangli`（建议），开 Sign in with Apple；Supabase 的 Apple Client IDs 加上它 | 团队 MQCLK7GGD2 管理员 | 创始人那边已建：2026-12-29 App 内用真钱买成了（没有它买不了）；本仓库没有后台记录（步骤见 docs/ios/IOS.md 2.1、2.2） |
| R7 | App Store Connect 新建 App「问卦•黄历」，SKU `huangli-ios`（建议）。现有的 App 记录「问卦 · 梅花易数」（iOS 1.0 准备提交）留给梅花易数，黄历另开一条（创始人 2026-12-10） | R6 | 创始人那边已建（同上，内购买得成）；提交审核前还差的见 docs/ios/IOS.md（步骤、内购商品表、App 隐私填法见 docs/ios/IOS.md 2.3） |
| R8 | Capacitor 壳：`npx cap add ios`，`appId` = R6，`appName` = 问卦•黄历；Keychain 与登录回调、推送、关联域名、恢复购买逐项核对 | Mac + Xcode | 已做（`apps/huangli/ios/`，2026-12-22 起；模拟器逐屏走过），真 iPhone 上的罗盘、通知、小组件、打印待创始人走 |
| R9 | 黄历内购商品：`huangli.member.monthly` $5.99、`huangli.member.yearly` $29.99，先免费试用 7 天、每个账号一次（App Store 里设「推介促销优惠：免费，1 周」；D-0023 2026-12-09 由 3 天改；价格 D-0017）；RevenueCat 新建权益 `huangli_member`，只挂这两个商品，**不挂 `member`**；黄历单独的 Offering；黄历 Worker 设密钥 `REVENUECAT_SECRET_KEY` 查该权益（D-0009）。网页端代码已做：`src/services/store.ts`（只读 Offering `huangli`）、`server/almanac.ts` `membershipOf`（梅花易数会员或 `huangli_member`） | R7；RevenueCat 后台 | 网页已验证（2026-12-07 Stripe 沙盒测试卡：黄历月度开通，`huangli_member` 生效，梅花易数 `member` 未生效）；正式 Worker 不认沙盒购买（`REVENUECAT_ALLOW_SANDBOX` 不设）；3 天试用未设；App 内购创始人 2026-12-29 用真钱买过，可以买 |
| R10 | 生产数据库迁移（如需黄历专用表） | 目前不需要 | — |
| R11 | 黄历 Worker 设密钥 `SHARE_SIGNING_KEY`（随机长串，`npx wrangler secret put SHARE_SIGNING_KEY`）：选日子分享链接的签名（D-0022 第 33 点，`server/shareSign.ts`）。不设时分享链接不带签名，收件人打开只引导自己查、不显示等级；换密钥后旧链接核对不上 | R2 | **2026-12-09 已设**（只存在 Cloudflare） |
| R12 | 放出「存到账号」（D-0041）：①隐私政策改好上线（**2026-12-29 已上线**，官网 PR #26）；②Cloudflare 后台给 `wengua-huangli` 设密钥 `SUPABASE_SERVICE_ROLE_KEY`（Supabase → Project Settings → API；微信登录也用它），**必须先设**：隐私政策写了在梅花易数那边注销的，黄历资料几天内自动删，不设要等一年；③`apps/huangli/wrangler.jsonc` 里去掉 `durable_objects`、`migrations` 两行的注释，同一次把 `KEEP_ON` 改成 `"1"`，合主线自动部署（建过以后后台退不回之前的版本，所以开之前不建，2026-12-22）；④真账号在两台设备上走一遍：存、合、删、注销。Durable Object 随部署自己建好，不用在后台建东西 | 创始人点头；R2 | **2026-12-29 放开**：①②③已做；④创始人 2026-12-29 用测试账号在两台设备上走过：「都可以」 |
| R13 | 放出网页版微信扫码登录（D-0049）：①微信开放平台网站应用审核通过；②`WECHAT_WEB_APP_ID`（wrangler.jsonc）与 `VITE_WECHAT_WEB_APP_ID`（.env.site）填同一个 AppID；③Worker 设密钥 `WECHAT_WEB_APP_SECRET`；④隐私政策、使用条款写上微信登录（原仓库） | 创始人后台 | 代码已做，编号空着时不出现按钮 |

「存到账号」要留意的（R12）：
- 要停就把 `KEEP_ON` 改回 `""`：不再存取，用户仍删得掉自己的。**不要删 `wrangler.jsonc` 的 `durable_objects`、`migrations`**，也不要改类名 `Keep`，那等于删掉所有人存的资料。
- 第一次带着 `migrations` 部署以后，后台「回滚」退不到这次之前的版本；要退就在主线上改回来再部署。
- 部署命令要是 `wrangler deploy`（现在就是）。`wrangler versions upload` 不能带新的 Durable Object 类。

## 首发平台判断

已能独立运行的是**网页版**（Vite 构建产物 + Worker）。iOS 需要 Mac、签名与新 App 记录，本环境不具备。建议首发网页版（R1→R2→R3→R4→R5），iOS 随后。

## 验证命令（每次发布前）

```bash
cd apps/huangli && npm ci && npm test && npm run build
HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180 &
node e2e/flow.cjs http://127.0.0.1:5180 /tmp/shots && node e2e/pro.cjs http://127.0.0.1:5180 /tmp/shots
```
