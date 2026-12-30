# D-0005 账号与会员权益映射（2026-12-06，过渡方案）

- 共享服务：Supabase 项目（账号、`memberships`、`comp_members`、新账号 3 天体验），所有者为原问卦项目。问卦•黄历只读调用：`/auth/v1/.well-known/jwks.json`（验令牌）、`/auth/v1/user`、`/rest/v1/memberships`、`/rest/v1/comp_members`（都用调用者自己的令牌）。接口版本：Supabase REST v1；调用方：本仓库 `server/almanac.ts`。
- 已定（D-0009，2026-12-07）：黄历会员 =「梅花易数会员」或「RevenueCat 权益 `huangli_member` 有效」；只买黄历的人不得到梅花易数权益。
- 过渡口径：黄历会员功能 = 原问卦会员（与原 App 黄历同一判断）。故障时：会员查询失败 → 服务器 500，客户端显示「查询失败、重试」，免费内容照常。
- 价格已定（D-0017，原 D-0007 的 $14.99／$69.99 已改）：只有包月 $5.99、包年 $29.99，各送 3 天；独立 Bundle ID 下恢复购买、跨 App 权益互通须在真机与真账号验证后才能对外承诺。
- 客户端登录已接入（`src/services/accounts.ts`、`src/ui/AccountSheet.tsx`），迁自梅花易数网页的登录；同一个问卦账号，会话存 `wengua.auth.v1`，与梅花易数网页同名。
- `/api/entitlement` 另回 `source`（wengua／huangli）、`plan`（yearly／monthly／permanent／trial）与 `until`，供账号页显示；这个接口每次都重查，不用缓存。
- 黄历网页开通（D-0009）：RevenueCat 的黄历 Offering（默认 `huangli`），权益 `huangli_member`；服务器用 `REVENUECAT_SECRET_KEY` 读 RevenueCat `GET /v1/subscribers/{用户 id}`。不调用 `claim-purchases`（它只管 `member`）。删除账号调用梅花易数的 `delete-account`（会一并删除梅花易数里的记录，界面上明说）。
- 创始人 2026-12-07：正式网站就是 wengualabs.com（所有产品都在上面，点「黄历」进入）；App 各自独立。网页上黄历与梅花易数同一域名、同一登录（会话 `wengua.auth.v1`），登录一次两边都登着；两边「通用」之类的介绍只放官网，黄历 App 页面里不出现梅花易数。Supabase Redirect URLs 需允许 `https://wengualabs.com/**`。
- 2026-12-29（送审前，待创始人同意上线）：iPhone 上不登录也能开通、恢复购买（审核指南 5.1.1(v)）。只看价钱不建身份；点付款或恢复时才用 Supabase 匿名登录建一个不带邮箱的身份，它的 id 就是 RevenueCat App User ID，服务器认会员的办法不变。它不算登录：「存到账号」照旧要真登录。以后登录时 App 调一次 `syncPurchases` 把会员带到账号上（`src/services/store.ts` carry），前提是 RevenueCat 项目的「Transfer behavior」是转到新的 App User ID。网页付款仍要先登录。
