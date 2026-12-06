# 交接（HANDOFF）

最后更新：2026-12-06 · 会话代号 `huangli-bootstrap`（Claude，云端会话）

## 1. 仓库与分支

| 仓库 | 分支 | 状态 |
|---|---|---|
| `turnupmason/Wengua_Huangli` | `claude/huangli-bootstrap`（开发分支，已推送；`main` 远端仍为空） | 本轮全部工作 |
| `turnupmason/Wengua_Meihua` | 只读，基线 `1549c7c13343c647136972716e0af8f31c414525` | 未改、未推送 |

已知提交（本分支）：`1d420eb` 迁移推算与服务端 → `b520c1a` 独立客户端与出日课 → 本次文档与介绍页提交（SHA 见交接回复，或 `git log`）。
远端核对：`git ls-remote origin claude/huangli-bootstrap`。

## 2. 当前目标

把原问卦 App 里能用的黄历做成独立软件「问卦•黄历」：先网页版可运行、可验证，再接官网介绍页、账号、原生壳与上架；同时推进规则底本核对与 50 本古籍台账；职业日课首条流程（婚嫁）先走通。

## 3. 已完成且已验证

| 项 | 怎么验证的 | 结果 |
|---|---|---|
| 推算与 API 迁移（1.0.0 与原 App 一致；现行 1.1.0 的变化全部可解释，tests/baseline.test.ts 第二组） | `tests/baseline.test.ts`：2025-01…2028-12 13 个单项用事每日等级、婚嫁 3 对生肖、撕页、月历 | 与 `Wengua_Meihua@1549c7c` 一致；2026-12 搬家入宅 = 5、8、18 日（与旧版实测相同） |
| 独立启动 → 今日黄历 → 搬家入宅 → 本月候选 → 点候选看依据 → 跨月／跨年一致 | `node e2e/flow.cjs`（开发服务器，HUANGLI_DEV_ENTITLEMENT=member，慢网 800ms） | 手机 390×844、桌面 1280×900 各 13 项通过 |
| 跨月详情错位修复 | 单元 `tests/selection.test.ts` + e2e 2026-12-18 → 下个月 → 2027-01-13 | 通过 |
| 权益时序：查询中先选事项不弹锁、确认后生效；失败可重试 | `tests/entitlement.test.tsx`（4 项）+ e2e 慢网 | 通过（新 App） |
| 婚嫁换生肖更新候选与分享 | e2e：2027-03 女鼠男虎 2 天 → 女兔男虎 0 天并提示看下个月 | 通过 |
| 出日课（婚嫁：纳采待考证／安床／嫁娶；入宅） | `tests/pro.test.ts`（5 项）+ `node e2e/pro.cjs`（20 项）：三项异日定稿、比较表同日不同结论（2027-03-20 安床上吉／嫁娶不宜）、客户日课表与核对单 A4 PDF、长单 4 页每页带馆号署名、入宅日课只出入宅栏且无生肖 | 通过 |
| 规则更新后重印旧单 | `tests/pro.test.ts`：以 1.1.0 再定稿，第 1 版快照不变，重印注明版本差异 | 通过（模拟版本号；真实规则升级尚未发生） |
| 官网介绍页 `site/huangli/index.html` | 本地静态服务器，手机与桌面：无 4xx、无横向滚动；截图 | 通过（**未部署**） |
| 构建 | `npm run build`、`tsc --noEmit` | 通过 |

## 4. 进行中 / 未完成

| 项 | 状态 | 下一步 |
|---|---|---|
| 官网双产品入口与 `/huangli` | 页面已交付，原仓库未改 | 创始人决定后，在原仓库分支照 docs/site/INTEGRATION.md 接入 |
| 账号登录界面 | 未迁 | 迁 `accounts.ts`／`appAuth.ts` 或复用原登录；接 `setTokenProvider`（`src/services/api.ts`） |
| 字体 | 用系统宋体 | 为黄历用字重做字体子集（原 `scripts/subset-font.mjs`） |
| 第二规则集（协纪辨方书） | 未开始 | 先取得底本（卷十一），按 RULE_PROCESS 建档 |
| 古籍台账 | 77 条线索已登记，0 本取得 | 向创始人要 50 本实际书单、书影或文件，填「藏书编号」 |
| 历法对照 | 未做 | 取香港天文台 1901–2100 对照表，逐日比对 lunar-javascript；补闰月、跨午夜朔／节气、时区与夏令时样例 |
| 原生壳与上架 | 未开始 | 见 docs/RELEASE.md（需 Mac、团队权限） |

## 5. 待验证（需要外部条件）

- **真账号权益**：免费、已登录、有效会员、永久会员（comp_members）四种身份在 `/api/entitlement` 与择日接口上的表现；需要创始人经受控渠道提供测试账号，并配置 `.env`（变量名见 `.env.example`）。
- **原 App 回归**（第四节第 6 条）：问卦、历史记录、原黄历入口、权益查询。本会话没有改原仓库；只在只读克隆上跑了原 App 全部单元测试（结果见第 8 节），未做登录、网页冒烟与真机。
- **原 App 权益时序问题的根因**：本会话的判断来自读代码（`TempleView.tsx:574` 渲染时读本机缓存 `membership.isMember()`，服务器同步未回时为 false，`AlmanacPage.pick` 直接弹开通页），未用真账号复现。
- **iOS**：本环境无 Xcode，未构建。
- **底本校勘**：维基文库在本环境被网络策略拒绝（403），《玉匣记》原文未能对照。

## 6. 第一项可继续执行的任务

**向创始人确认 50 本实际书单并登记**：打开 `docs/sources/BOOKS.md`，按创始人给的书单／书影把每本对应到 B 编号，填「藏书编号」H01–H50、版本、册卷、书影位置；书单外的条目改记研究线索。然后为第一本已到手的书建 `docs/sources/books/Bxxx.md` 开始逐卷盘点。
（若创始人暂不能提供书单：做「历法对照」——取香港天文台对照表，写 `apps/huangli/tests/calendar-hko.test.ts`。）

## 7. 重现步骤

```bash
git clone https://github.com/turnupmason/Wengua_Huangli.git && cd Wengua_Huangli
git checkout claude/huangli-bootstrap
cd apps/huangli && npm install && npm test && npm run build
HUANGLI_DEV_ENTITLEMENT=member HUANGLI_DEV_DELAY_MS=800 npx vite --host 127.0.0.1 --port 5180 &
node e2e/flow.cjs http://127.0.0.1:5180 /tmp/shots
node e2e/pro.cjs  http://127.0.0.1:5180 /tmp/shots
```

e2e 断言写死了 2026-12、2027-01、2027-03 的数据；不依赖系统日期（都从带日期的地址进入）。

## 8. 记录

- 原仓库只读克隆 `apps/mobile`（@1549c7c，`npm ci` 后）：`npx vitest run` → 53 个文件、294 passed／7 skipped；其中 `tests/yuxiaji.test.ts` 11 passed；`npx tsc --noEmit` 通过。这只证明原 App 代码在基线提交上自洽，不等于登录、真机与线上冒烟。
- 已裁决并实施（1.1.0）：交节当天按新月建、立春当天按新年（D-0006）；「壬成」认作「壬戌」。
- 仍待裁决（YUXIAJI_TEXT_CHECK 第三节）：月德二、六、十月，杨公忌六月初三，男命禁婚年卯、酉年三处代码与维基文库本不同；毕宿歌「主光前／主无光」引文改字。
- 已知问题：纳采无规则（待考证）；时辰无规则（师傅自填）。

## 9. 两类场景与职业日课进度

| 用事 | 实现 | 验证 | 下一项缺口 |
|---|---|---|---|
| 嫁娶 | 规则候选（女命行嫁月、当梁勾绞、冲穿、九星） | 单元 + e2e + 基线 | 底本核对；与《协纪辨方书》口径并列 |
| 安床 | 规则候选 | 单元 + e2e + 基线 | 底本核对 |
| 纳采 | 待考证：师傅自定日期，必填署名意见 | 单元 + e2e | 需底本条文 |
| 入宅 | 规则候选 | 单元 + e2e + 基线 + 录入范例 | 底本核对 |
| 时辰 | 师傅自填，注明来源 | e2e | 需经核实的择时规则 |
| 专业复核 | 无师傅参与、无旧日课 | — | 需愿意参加的师傅与经同意脱敏的旧日课 |
