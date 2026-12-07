# 迁移清单（问卦•黄历 ← 原问卦 App）

源仓库与基线：`turnupmason/Wengua_Meihua@1549c7c13343c647136972716e0af8f31c414525`（2026-12-04 21:08 -0500，「交接第三节：面试第 11 卦第二阶段改完…」）。只读克隆，未向原仓库推送。
迁移原则：按依赖清单选择性迁移；断语素材、账号数据、3D 道观、梅花易数排盘与无关构建链一律不带入。

状态取值：**已迁移并验证**／已迁移待验证／部分／待迁移／不迁移（留原仓库）／阻塞。

| 能力 | 旧仓库路径（@1549c7c） | 新位置 | 运行依赖 | 兼容路径 | 验收方式 | 状态 |
|---|---|---|---|---|---|---|
| 择日规则与日历事实（玉匣记口径，14 件事） | `apps/mobile/server/yuxiaji.ts` | `apps/huangli/server/yuxiaji.ts`（迁入时逐字未改＝1.0.0；2026-12-06 升 1.1.0：壬成→壬戌、交节当天按新月） | lunar-javascript 1.7.7 | 原 App 仍为 1.0.0；两边在交节日与壬戌日的结论有意不同（docs/rules/CHANGES.md） | `tests/baseline.test.ts`：1.1.0 与自身基线逐日一致，且相对 1.0.0（原 App）的 122 处变化全部由两条改动解释；`tests/yuxiaji.test.ts`（原测试 11 项） | **已迁移并验证**（规则已按裁决演进） |
| 黄历 API（撕页、月历免费；选事、依据会员） | `apps/mobile/server/almanac.ts` | `apps/huangli/server/almanac.ts` | 同上；会员查询需 Supabase URL 与 anon key | 接口与原 `/api/almanac` 完全同形；新增字段 `ruleset` 与新接口 `/api/entitlement` | 基线测试 + `tests/worker.test.ts` | **已迁移并验证** |
| 令牌校验（Supabase ES256） | `apps/mobile/server/reading.ts` 的 `verifiedUser`、`keysOf` | `apps/huangli/server/auth.ts` | Supabase JWKS | 同一账号体系，令牌通用 | 伪造令牌返回 401（`tests/worker.test.ts`）；真令牌**待验证**（需测试账号） | 已迁移待验证 |
| 会员资格口径（memberships 未过期、comp_members、新账号 3 天） | `apps/mobile/server/almanac.ts` 的 `isMember` | 同文件 | Supabase REST（用调用者令牌） | 与原断语、原黄历同一口径 | 真账号**待验证** | 已迁移待验证 |
| 前端请求层（缓存、撕页本机保留） | `apps/mobile/src/services/almanac.ts` | `apps/huangli/src/services/api.ts` | fetch | 本机缓存键改名 `huangli.days.v1`，不与原 App 冲突 | e2e | **已迁移并验证** |
| 共用名目（事项、生肖、接口类型） | `apps/mobile/src/domain/almanacShared.ts` | `apps/huangli/src/domain/almanacShared.ts`（加规则集与时间基准常量） | — | 类型向后兼容 | tsc | **已迁移并验证** |
| 撕页、月历、候选列表、依据（界面） | `apps/mobile/src/ui/AlmanacSheet.tsx`（AlmanacLeaf、AlmanacPage、AlmanacBasis） | `src/ui/common.tsx`、`src/ui/PickView.tsx`、`src/ui/TodayView.tsx` | React 19 | 原 App 不变 | e2e/flow.cjs 26 项（手机、桌面） | **已迁移并验证**（含两处缺陷修复） |
| 黄历样式（深绿、米色、传统排印） | `apps/mobile/src/almanac.css` | `apps/huangli/src/almanac.css`（原样）+ `src/app.css` | — | — | 截图 | **已迁移并验证** |
| 字体子集（WenguaSerif 等） | `apps/mobile/public/fonts/` | 未迁：子集只覆盖原 App 用字，黄历用字不全 | — | 退回系统宋体／Noto Serif SC | 截图 | 待迁移（需为黄历重做子集，见 HANDOFF） |
| 首页「今日黄历」条与方块 | `AlmanacSheet.tsx` 的 `AlmanacStrip` | 「今日」页本身取代 | — | 原 App 首页条不变 | — | 不迁移（形态改为独立首页） |
| 网站首页黄历弹层 | `AlmanacSheet.tsx` 的 `AlmanacSheet`、`WebWelcome.tsx` | 官网仍在原仓库；新介绍页 `site/huangli/` | — | 原首页弹层不变 | 见 docs/site/INTEGRATION.md | 不迁移（官网归原仓库） |
| 跨月详情错位（缺陷） | `AlmanacSheet.tsx` `goMonth` 只改月不改选中日 | `src/domain/selection.ts` + `PickView` | — | — | `tests/selection.test.ts`、e2e 跨年 2026-12→2027-01 | **已修复并验证**（新 App）；原 App 未改 |
| 权益加载时序（缺陷） | `TempleView.tsx:574` 同步读 `membership.isMember()` | `src/services/entitlement.ts`（四态） | /api/entitlement | — | `tests/entitlement.test.tsx`；e2e 慢网 800ms 下先选事项不弹锁 | **新 App 已修复并验证**；原 App 根因为代码推断，**未用真账号复现** |
| 登录界面（Apple、Google、邮箱验证码、内部号密码、手机号）与网页开通黄历会员（Stripe 经 RevenueCat Web Billing，权益 `huangli_member`） | `apps/mobile/src/services/accounts.ts`、`appAuth.ts`、`cloud.ts`、`webStore.ts`、`ui/MembershipSheet.tsx` | `src/services/cloud.ts`、`accounts.ts`、`store.ts`，`src/ui/AccountSheet.tsx`（顶栏入口、会员锁「开通会员」） | Supabase、RevenueCat（同一项目；黄历 Offering 与商品 `huangli.member.*`） | 同一账号，会员分开（D-0009）：服务器认梅花易数会员或 `huangli_member`；只迁网页部分：不建游客账号、原生 Apple／Google 登录等 iOS 壳再迁；问卦的单次解锁不在黄历出售 | `tests/account.test.tsx`；开发假账号下浏览器走通登录、退出、开通入口与四种会员状态；真账号、真付款**待验证** | 已迁移待验证 |
| 购买（RevenueCat / Stripe） | `services/store.ts`、`webStore.ts`、`domain/membership.ts` | 未迁 | RevenueCat | 原 App 内购商品属原产品 | — | 待迁移（价格与商品待创始人定） |
| Capacitor iOS/Android 壳 | `apps/mobile/ios`、`android`、`capacitor.config.ts` | 未建 | Xcode、签名 | 新 Bundle ID 待申请 | — | 待迁移（见 docs/RELEASE.md） |
| 职业日课（委托、比较、定稿、打印） | 无（新功能） | `src/domain/pro.ts`、`src/ui/ProView.tsx` | — | — | `tests/pro.test.ts`、e2e/pro.cjs 20 项、A4 PDF | 新建并验证（婚嫁、入宅） |
| 梅花易数、断语、问事录、卦册、收藏、应期、3D 道观 | 原仓库各处 | — | — | 原 App 继续承担 | — | 不迁移 |

## 原 App 的回归（第四节第 6 条）

本轮没有改动原仓库，也没有可用的测试账号与 iOS 设备。原 App 的问卦、历史记录、原黄历入口与权益查询**未在本会话验证**；需要：测试账号（免费、会员、永久会员各一）、原仓库 `npm --prefix apps/mobile run app:test` 与网页冒烟。见 HANDOFF「待验证」。
