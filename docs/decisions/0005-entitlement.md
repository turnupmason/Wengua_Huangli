# D-0005 账号与会员权益映射（2026-12-06，过渡方案）

- 共享服务：Supabase 项目（账号、`memberships`、`comp_members`、新账号 3 天体验），所有者为原问卦项目。问卦•黄历只读调用：`/auth/v1/.well-known/jwks.json`（验令牌）、`/auth/v1/user`、`/rest/v1/memberships`、`/rest/v1/comp_members`（都用调用者自己的令牌）。接口版本：Supabase REST v1；调用方：本仓库 `server/almanac.ts`。
- 已定（D-0009，2026-12-07）：黄历会员 =「梅花易数会员」或「RevenueCat 权益 `huangli_member` 有效」；只买黄历的人不得到梅花易数权益。
- 过渡口径：黄历会员功能 = 原问卦会员（与原 App 黄历同一判断）。故障时：会员查询失败 → 服务器 500，客户端显示「查询失败、重试」，免费内容照常。
- 价格已定（D-0007）：只有包月 $14.99、包年 $69.99，各送 3 天；独立 Bundle ID 下恢复购买、跨 App 权益互通须在真机与真账号验证后才能对外承诺。
- 2026-12-06 创始人：「问卦」是品牌，问卦•黄历与问卦 · 梅花易数用同一个账号、同一份会员。过渡口径就此成为正式口径：黄历会员 = 问卦会员，两边通用。
- 客户端登录已接入（`src/services/accounts.ts`、`src/ui/AccountSheet.tsx`），迁自问卦网页的登录与开通；会话存 `wengua.auth.v1`，与问卦网页同名。
- `/api/entitlement` 另回 `plan`（yearly／monthly／permanent／trial）与 `until`，供账号页显示到期日；这个接口每次都重查，不用缓存。
- 网页开通走问卦同一个 RevenueCat 项目（Stripe），买完调用问卦的 edge function `claim-purchases` 把记录写进 `memberships`（与问卦网页相同的做法）；删除账号调用 `delete-account`（会一并删除问卦里的记录，界面上明说）。除这两个之外仍只读。
