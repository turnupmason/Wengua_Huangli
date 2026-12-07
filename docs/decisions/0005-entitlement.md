# D-0005 账号与会员权益映射（2026-12-06，过渡方案）

- 共享服务：Supabase 项目（账号、`memberships`、`comp_members`、新账号 3 天体验），所有者为原问卦项目。问卦•黄历只读调用：`/auth/v1/.well-known/jwks.json`（验令牌）、`/auth/v1/user`、`/rest/v1/memberships`、`/rest/v1/comp_members`（都用调用者自己的令牌）。接口版本：Supabase REST v1；调用方：本仓库 `server/almanac.ts`。
- 已定（D-0009，2026-12-07）：黄历会员 =「梅花易数会员」或「RevenueCat 权益 `huangli_member` 有效」；只买黄历的人不得到梅花易数权益。
- 过渡口径：黄历会员功能 = 原问卦会员（与原 App 黄历同一判断）。故障时：会员查询失败 → 服务器 500，客户端显示「查询失败、重试」，免费内容照常。
- 价格已定（D-0007）：只有包月 $14.99、包年 $69.99，各送 3 天；独立 Bundle ID 下恢复购买、跨 App 权益互通须在真机与真账号验证后才能对外承诺。
- 客户端登录界面尚未接入（`setTokenProvider` 为接口），所以当前构建里人人按免费处理，除非在开发服务器用 HUANGLI_DEV_ENTITLEMENT。
