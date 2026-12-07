# D-0009 黄历会员与梅花易数会员分开（2026-12-07，创始人定）

## 决定
- **黄历会员只开黄历**：买 `huangli.member.monthly`／`huangli.member.yearly` 的人，只得到黄历会员功能，看不到梅花易数断语全文。
- **梅花易数会员照现行规定，也能用黄历**（与 D-0005、D-0007 一致）：`memberships` 未过期、`comp_members`（永久会员）、新账号 3 天体验。
- 黄历服务器判断会员 = 「梅花易数会员」**或**「RevenueCat 权益 `huangli_member` 有效」。

## RevenueCat 配置（创始人在后台做）
- 新建权益 **`huangli_member`**，只挂 `huangli.member.monthly`、`huangli.member.yearly`（App Store 与 Stripe 两边的对应商品）。
- **这两个商品绝不能挂到权益 `member` 上**——`member` 是梅花易数会员。
- 黄历另建一个 Offering（如 `huangli`），不要放进梅花易数现用的 Offering。

## 对原仓库（Wengua_Meihua）的影响
读 `apps/mobile/supabase/functions/claim-purchases/index.ts`（@1549c7c）的结论：它只读权益 `member`（第 82–99 行）写 `memberships`，单买、香火包按 `UNITS` 表计次。只要上面的配置成立，**黄历订阅不会被当成梅花易数会员，原仓库不需要改代码**。
需要在原仓库那边确认的两点（由梅花易数一侧安排，本仓库不推送）：
1. 第 46–52 行从 Offering 里找 `$rc_annual` 套餐来判断「年度」：黄历 Offering 如果也有年度套餐，它的商品 id 会进入这个集合。目前只用于判断 `member` 权益的商品是不是年度，黄历商品不会出现在 `member` 上，所以无影响；若以后改动这段，要排除黄历 Offering。
2. Stripe 一次性商品环境变量 `STRIPE_PRODUCTS` 不要加入黄历商品。

## 黄历服务器怎么查 `huangli_member`（待实现，R9）
- 方案（建议）：黄历 Worker 用 RevenueCat REST API `GET /v1/subscribers/{Supabase 用户 id}` 读权益 `huangli_member` 的 `expires_date`，与现有 `isMember`（梅花易数口径）取「或」，结果沿用现有的实例缓存（会员 5 分钟、非会员 20 秒）。
- 需要 Worker 密钥 `REVENUECAT_SECRET_KEY`（RevenueCat → API keys → secret key；用 `npx wrangler secret put` 设置，不写进代码、不进 Git）。
- RevenueCat 的 App User ID 必须是 Supabase 用户 id（与梅花易数现行做法一致，见原仓库 services/webStore.ts、store.ts）。
- 测试：会员、免费、永久会员三个测试账号 + 一个用 Stripe 测试卡买了黄历月度的账号；验证「只买黄历的账号」在梅花易数里仍只有免费权限。
