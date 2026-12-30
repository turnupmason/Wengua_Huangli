# D-0032 微信登录（iOS App）

- 日期：2026-12-15
- 决定人：创始人（微信开放平台开发者认证已通过；移动应用「问卦•黄历」2026-12-15 提交审核；「好，三项都先做」）
- 状态：代码已做；等微信审核通过拿到 AppID、创始人设密钥后才会出现按钮

## 做法

1. App（iOS，iPhone 与 iPad）用腾讯官方微信 SDK 2.1.0（`ios/App/WechatSDK/`，按官方地址与校验值拉取，SDK 文件不进 Git）拿一次性 code。
2. 服务器 `POST /api/auth/wechat`（`server/wechat.ts`）用 AppSecret 向微信换 unionid，在共用 Supabase 里找到或新建账号，回一次性登录凭据；App 用 `verifyOtp` 换成正常会话。会员、「我家」等照旧按 Supabase 用户 id。
3. 一个微信号（unionid）一个账号：账号邮箱由 unionid 推出（`wx_<哈希>@wechat.wengualabs.com`，不收信、不显示），不另建对照表。以后梅花易数接微信登录照同一规则，同一个人还是同一个账号。
4. 只在装了微信、且 App 填了 AppID 的 iPhone 上显示「微信登录」，排在「通过 Apple 登录」前面；Apple 登录照旧保留（App Store 4.8）。网页版暂不做（要另建「网站应用」扫码登录；2026-12-29 已做，见 D-0049）。

## 与 D-0005 的关系

D-0005 定黄历对共用账号「只读调用」。微信登录需要给新用户建账号，是这一条的例外，只建账号与发一次性凭据，不改别的账号、不读会员表以外的数据。为此黄历 Worker 要有 Supabase service_role 密钥（只在 Worker 密钥里）。

## 待办

- 创始人：微信审核通过后告诉 AppID（公开值，填进 `wrangler.jsonc` 的 `WECHAT_APP_ID` 与 iOS 工程的 `WECHAT_APP_ID` 构建设置）；`npx wrangler secret put WECHAT_APP_SECRET`、`npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`。
- 官网 `/.well-known/apple-app-site-association`：认 `MQCLK7GGD2.com.wengualabs.huangli` 的 `/huangli/wx/*`（Team ID 创始人 2026-12-16 给；原仓库 turnupmason/Wengua_Meihua#20，合并后上线）。
- Apple Developer 的 App ID 要开 Associated Domains（Xcode 自动签名会自动加）。
- 微信「未上架」时每天最多 100 人次微信登录；App Store 上架后回开放平台改成已上架。
- 真机验证（要真 AppID 和装了微信的 iPhone）：本次只在模拟器编译、启动核对。
- 微信支付另议：美国公司开不了国内商户号；iOS App 内只能用苹果内购（D-0021 第 25 点）。
