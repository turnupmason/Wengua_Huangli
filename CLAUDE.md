# CLAUDE.md — 问卦•黄历（Wengua_Huangli）

> 新会话先读本文件和 [docs/HANDOFF.md](docs/HANDOFF.md)，再核对 Git（见第五节）。记录与实际 Git 不符时，先核实、更正记录，再动手。

正式产品名：**问卦•黄历**（中间是 U+2022「•」）。仓库：`turnupmason/Wengua_Huangli`。公司：Wengua Labs LLC。
一句话：按要办的事选日子，查看每个候选日的传统依据。同时面向家庭用户（「要看什么事？」）与职业择日师（承接委托、核对取舍、出具日课表）。

## 一、仓库边界：哪些改动归哪里

| 对象 | 所在 | 本仓库怎么做 |
|---|---|---|
| 问卦•黄历 客户端、黄历服务端（/api/almanac、/api/entitlement）、择日规则、历法口径、资料台账、测试、文档、发布记录 | **本仓库** | 在这里改 |
| 原问卦 App（梅花易数、断语、问事录、卦册、收藏、应期回访、会员、原黄历入口） | `turnupmason/Wengua_Meihua`（apps/mobile） | **不在这里改，也不往那里推送**。创始人与另一会话在原仓库并行写断语 |
| 官网 wengualabs.com（首页 WebWelcome.tsx、site/worker.js、site/public/） | `turnupmason/Wengua_Meihua`，**main 一推送就自动部署** | 本仓库交付可集成页面 `site/huangli/` 与精确接入说明 [docs/site/INTEGRATION.md](docs/site/INTEGRATION.md)；由创始人决定何时、由谁在原仓库单独分支接入 |
| 账号与会员（Supabase 项目、memberships、comp_members、RevenueCat） | 原项目共有 | 只读调用；接口与所有权见 [docs/decisions/0005-entitlement.md](docs/decisions/0005-entitlement.md) |

迁移来源基线：`turnupmason/Wengua_Meihua@1549c7c13343c647136972716e0af8f31c414525`（2026-12-04）。逐项见 [docs/MIGRATION.md](docs/MIGRATION.md)。
阅读原仓库：只读克隆到**单独目录**（例如 `/home/user/turnupmason/wengua_meihua`），不要在本仓库里检出别的分支，不要整库导入。

## 二、从干净检出到第一个用户流程（命令均已在本环境跑过）

```bash
cd apps/huangli
npm install                                   # Node ≥ 20.11（本环境 Node 22.23 / npm 10.9）
npm test                                      # vitest：608 passed, 1 skipped（基线生成器默认跳过；2026-12-07）
npm run build                                 # tsc --noEmit + vite build + scripts/build-kb.ts → dist/（含典籍资料 dist/kb/）
HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180   # 开发服务器，含 /api
# 浏览器打开 http://127.0.0.1:5180/#/today → 点「搬家入宅」→ 底部「看候选」→ 点候选 → 下个月
node e2e/flow.cjs http://127.0.0.1:5180 <截图目录>   # 端到端：今日→搬家→候选→详情→跨月跨年（需 Playwright，本环境预装）
node e2e/pro.cjs  http://127.0.0.1:5180 <输出目录>   # 端到端：婚嫁日课 + 入宅日课 → 定稿 → A4 PDF
```

- 没有 `.env` 也能跑：没有 Supabase 配置时，服务器把所有人当免费；`HUANGLI_DEV_ENTITLEMENT=member|free|error` 模拟会员状态，`HUANGLI_DEV_DELAY_MS=1500` 模拟慢网。这两个开关只在开发服务器（vite.config.ts）生效，不进构建产物。
- 需要真账号时：`apps/huangli/.env.example` 列了变量名与来源；真实值向创始人要，不提交。
- iOS/Android 壳尚未建立（见 [docs/RELEASE.md](docs/RELEASE.md)）；本环境无 Xcode。

## 三、实际路径

| 内容 | 路径 |
|---|---|
| App 入口 / 外壳与路由（#/today、#/pick、#/pro） | `apps/huangli/src/main.tsx`、`src/ui/App.tsx` |
| 今日黄历 / 按事选日 / 出日课与打印 | `src/ui/TodayView.tsx`、`src/ui/PickView.tsx`、`src/ui/ProView.tsx` |
| 选中日一致性、分享、日课模型 | `src/domain/selection.ts`、`src/domain/share.ts`、`src/domain/pro.ts` |
| 会员状态四态 | `src/services/entitlement.ts`；请求 `src/services/api.ts` |
| 事项名、规则集版本、时间基准、接口格式 | `src/domain/almanacShared.ts` |
| 历法计算（lunar-javascript 1.7.7）与择日规则 | `server/yuxiaji.ts`（规则集 `yuxiaji-compat@1.12.0`；1.0.0 = 迁移时逐字未改的原 App 口径） |
| 黄历 API / 会员查询 / 令牌校验 | `server/almanac.ts`、`server/auth.ts` |
| Worker（未部署） | `worker/index.ts`、`wrangler.jsonc` |
| 网页产品介绍页（给 wengualabs.com/huangli） | `site/huangli/index.html`、`site/huangli/img/` |
| 用事目录 | [docs/catalog/EVENTS.md](docs/catalog/EVENTS.md) |
| 来源目录 / 50 本古籍台账 | [docs/sources/CATALOG.md](docs/sources/CATALOG.md) / [docs/sources/BOOKS.md](docs/sources/BOOKS.md) |
| 规则流程与录入范例 | [docs/rules/RULE_PROCESS.md](docs/rules/RULE_PROCESS.md)、[docs/rules/R-YXJ-RUZHAI-001.md](docs/rules/R-YXJ-RUZHAI-001.md) |
| 决策记录 | `docs/decisions/` |
| 测试 | `apps/huangli/tests/`（基线 `tests/fixtures/baseline-meihua-1549c7c.json`）、`apps/huangli/e2e/` |
| 发布配置与清单 | [docs/RELEASE.md](docs/RELEASE.md) |

## 四、规则集与改规则的流程

- 当前默认规则集：**`yuxiaji-compat@1.18.0`**（1.15.0 起填了「我家」资料再加相主扶山，D-0011；1.16.0 据第七批书修订，D-0012；1.17.0 年克、阴府改稍有不利，D-0013；1.18.0 时辰诸书合看，D-0014），结论为**七部书六票合看的综合等级**（D-0008、D-0010：玉匣记专项＋协纪与诹吉便览（同源合一票）、鳌头、臞仙、董公、历学会通；上吉／次吉／平／凶／大凶，同级再排先后）。其中《玉匣记》专项口径，状态「沿用旧版、底本待核」。出处为维基文库许真君《玉匣记》（修订号 2637999 已入库 `sources/text/`，代码引文已逐条对照，见 docs/rules/YUXIAJI_TEXT_CHECK.md）；纸本底本、卷页尚未核对。
- 1.1.0 相对 1.0.0（原问卦 App）的两处改动（创始人 2026-12-06 定）：「壬成」认作「壬戌」；交节当天按新月建、立春当天按新年。原 App 仍是 1.0.0，两边在交节日与壬戌日的搬家结论会不同（见 docs/rules/CHANGES.md）。
- 1.2.0 相对 1.1.0（创始人 2026-12-06 确认 docs/rules/ZHENGLI.md R4、R8）：正月短星二十七→二十一；动土加忌土符、天贼、土王用事后（R-YXJ-CHANGDUAN-001、R-YXJ-DONGTU-002）。
- 1.3.0（创始人 2026-12-06，ZHENGLI.md 第三节 A 级）：新增 10 个入口（R-YXJ-A10-001），原有入口结论不变。
- 1.4.0（创始人 2026-12-06 裁决）：《上梁吉日》原文「乙己」认作「乙巳」，只影响上梁。
- 1.5.0（创始人 2026-12-06「B 级全部做」）：新增 16 个入口（R-YXJ-B16-001）；干支校正加「阴干＋已→巳」。原有入口等级不变。
- 1.6.0（创始人 2026-12-06 裁决）：《入山伐木吉日》原文「王午」认作「壬午」，只影响伐木。
- 1.7.0（创始人 2026-12-06 裁决 ZHENGLI R11）：天贼改用通书排法（正辰、二酉……，三部通书一致；R-YXJ-TIANZEI-001），影响动土、上梁、安葬、分家、伐木。旧基线保留。
- 1.8.0（创始人 2026-12-06「按建议执行」ZHENGLI 第六节；R-YXJ-180-001）：门光星大月「十一」认作「十二」；纳猫「乙辰」认作「乙丑」；安葬补判原文所列重丧、重复（巳亥）、天罡河魁、阴阳错；裁衣、上梁、伐木、入学、动土、开池塘补判原文已列的天贼、火星、正四废、土瘟、魁罡；婚嫁、入宅、安门、十恶只加提醒。旧基线保留。
- 1.9.0（创始人 2026-12-06「确定入口如果有新的就加新的」；R-YXJ-C41-001）：据《玉匣记》余篇新增 41 个入口（营造工序、农事、畜牧、生活、丧葬等），原有入口判定不变；界面 11 组。基线 `tests/fixtures/baseline-yuxiaji-compat-1.9.0.json`，旧基线保留。
- 1.10.0（创始人 2026-12-06「按建议执行」ZHENGLI 第八节；R-YXJ-1A0-001）：新增「除白蚁灭鼠」（出《选择求真》）；造船加忌火星、天贼、伏断、正四废；其余只提醒或加资料（造葬日课坐山资料、婚嫁生年干支看六十女与主命、日家紫白、旺相休囚等）。基线 1.10.0，旧基线保留。
- 1.11.0（创始人 2026-12-06「按建议执行」ZHENGLI 第十一节；R-YXJ-1B0-001）：开池塘补判死气、栽种「乙亥」重出认作「己亥」、动土补判天转地转、乘船危日入忌；其余为提醒（出行往亡归忌、嫁娶俗忌、四离四绝等）。基线 1.11.0，旧基线保留。
- 1.12.0（创始人 2026-12-06「按建议执行」ZHENGLI 11.3；R-YXJ-1C0-001）：新增 24 个入口，日表出《鳌头通书》（`server/aotou.ts` 读 B013 数据）；原有入口不变；分组 13 组。共 106 个入口。
- 1.13.0（创始人 2026-12-06「按方案做」；D-0008、R-YXJ-1D0-001）：综合评级与排序（`server/zonghe.ts`），不再只看《玉匣记》；玉匣记专项逐日不变。基线 1.13.0 含 `zonghe` 逐日等级。
- 1.14.0（创始人 2026-12-07「按你说的历学会通·中法选择部也加进去」；D-0010、R-YXJ-1E0-001，ZHENGLI 第十二节）：协纪、诹吉合一票，加董公、历学会通，六票；门槛与排序不变。各书怎么用的对外说法见 docs/site/GUJI_USAGE.md。
- 1.15.0（创始人 2026-12-07「按建议执行」ZHENGLI 第十三节 Y2–Y9；D-0011、R-YXJ-1F0-001）：相主扶山第一层——事主生年干支与住宅坐山（生日只存设备），山重／命重／通用／葬事四类，否决封顶凶、降等、升等，时辰推荐；不填资料与 1.14.0 相同。
- 1.16.0（创始人 2026-12-07「按建议执行」ZHENGLI 第十四节；D-0012、R-YXJ-1G0-001）：四库山冲改提醒、时辰排除加时冲月建太岁、吉项分轻重、消灭日提醒、出处改正；**日课补用神不做**（古籍择日只看生年）。不填资料与 1.15.0 相同。
- 1.17.0（创始人 2026-12-07「放宽成稍有不利」；D-0013）：山重类年克山家、阴府太岁由否决改降一等，岁破、三煞仍否决。不填资料与 1.16.0 相同。
- 1.18.0（创始人 2026-12-07「按建议执行」ZHENGLI 第十五节 H1–H8；D-0014、R-YXJ-1H0-001）：十二时辰四家（协纪、臞仙、鳌头、宗镜）合看加择时断例，六等（`server/shichen.ts`）；时冲月建一律凶，截路、旬空只对所忌的事；「我家」冲本命、冲坐向封顶凶。日子等级与 1.17.0 逐日相同。
- 新增或修改任何规则：照 [docs/rules/RULE_PROCESS.md](docs/rules/RULE_PROCESS.md)——先有底本证据与规则记录（编号、条件、例外、裁决、出处、原文、正反边界例），再改代码并**升规则集版本号**（`RULESET.version`），在 `docs/rules/CHANGES.md` 记录变化样例，最后用 `MAKE_BASELINE=1 npx vitest run tests/make-baseline.test.ts` 重做基线。不要直接改基线断言让测试变绿。
- 工程测试通过、典籍校勘完成、编辑审定通过，三者分开记录。**创始人 2026-12-06 决定：AI 录入整理的古籍资料与知识库「所有东西都默认人工审定」**——统一标「AI 录入整理；创始人 2026-12-06 授权默认审定」，如实保留 AI 录入的来源，不写成某人逐页校过。改规则、改判定仍须创始人逐条拍板（第四节流程不变）。这类标记只留在 docs/ 与代码注释里；**App 页面、打印、分享一律不显示**审定标记、规则集名称与版本号、「底本待核」、内部文件路径等内部语句（创始人 2026-12-06）。
- 旧结果复现：职业日课的每个定稿版本都存规则集版本与当时判语快照，重印按快照，不重新推算（`src/domain/pro.ts` 的 `finalize`、`reprintNote`）。家庭用户的查询结果不存档；要复现旧口径，检出对应 Git 标签/提交运行即可。
- 协纪等各书已在 1.13.0 并入综合评级（D-0008），1.14.0 扩为六票（D-0010）；调整门槛或参与的书，照第四节流程升版本、重做基线。

## 四之二、古籍（创始人决定，2026-12-06）

- **「必须任何知识点都不能落下，绝对不能偷懒」**：每本逐页逐条收录（规则、表格、推法、例外、例题、注语、歌诀要点），覆盖清单精确到页；黄历用不到的知识（六壬、奇门、八字、天星、风水、相术、解梦等）一律进 `docs/knowledge/`，供后续 App。逐本完成等级见 `docs/sources/AUDIT.md`。

- 全部由创始人本人人工搜集整理，按书交来 PDF 或 Word（文件名「台账编号_书名_版本」）。找得到的就用；实在找不到的不用，台账标「不收录（创始人决定）」。**不要自行开网络搜书任务。**
- 收到一本：文件不进 Git；在 `docs/sources/BOOKS.md` 记文件名、sha256、存放位置、版本、册卷；建 `docs/sources/books/Bxxx.md` 逐卷盘点（已核页段、下一页、用事／规则／例外原词与页码、产品去向）。
- **每本都要整理，不只记录**（创始人 2026-12-06）：抽出该书**全部**用事与规则（不限现有 14 个入口，越全越好；可机读的吉日表放 `docs/sources/data/`），对照现行规则与已收各书，更新 [docs/rules/ZHENGLI.md](docs/rules/ZHENGLI.md) 的「规则修改清单」与「新增入口候选」，请创始人逐条决定；**确认后才改软件**，再走第四节流程。
- **复刻脚本一律入库**（创始人 2026-12-06）：录入、渲染、构建、自检用的脚本都放进仓库（`docs/sources/scripts/<书>/` 或 `docs/sources/data/` 的正式脚本），不能只留在草稿区。
- 台账在册 73 部（79 条线索中 6 部现代著作已移出）。

## 五、每次开始与结束

开始：
1. `git fetch origin && git status && git log --oneline -15 && git branch -a`，读 `docs/HANDOFF.md`。
2. 工作树里有别人留下的未提交改动：先辨明是什么，不要覆盖。
3. `cd apps/huangli && npm install && npm test` 确认基线仍绿。

结束（每一项可验收的更新）：
1. 一个可识别的提交：写清行为改变与验证命令、结果。
2. 同批更新 `CHANGELOG.md`；功能状态变化同步 `docs/MIGRATION.md`、`docs/catalog/EVENTS.md`；规则变化同步 `docs/rules/`；资料变化同步 `docs/sources/`。
3. 更新 `docs/HANDOFF.md`（只引用已知的上一个提交；本提交的准确 SHA 用 `git rev-parse HEAD` 取，写在交接回复里，不为写自身哈希再提交）。
4. 有授权时推送开发分支并核对远端 SHA：`git push -u origin <分支>`，`git ls-remote origin <分支>`。只在本地时写明「目前仅本地」。

## 六、并行开发与分支

- 每个会话用独立功能分支（`claude/<主题>` 或 `dev/<主题>`），或 `git worktree`。在 HANDOFF 的「进行中」表里登记：会话代号、范围、分支、基线提交。
- 古籍台账多人同时改时，按书（`docs/sources/books/<编号>.md` 单独文件）或按规则集分文件；合并冲突时保留双方条目与引用，不用整体覆盖解决冲突，不强推。
- 原仓库 Wengua_Meihua 由另一会话维护，本仓库会话一律只读。

## 七、版本与数据安全

- 不提交密钥、`.env`、签名材料、测试账号密码、真实用户数据。需要密钥时只写变量名与获取途径。
- 文档、截图、示例、测试只用虚构资料（如「某某堂」「某师傅」「甲先生、乙女士（虚构）」）。测试账号从创始人处经受控渠道获取。
- 用户邮箱等个人信息不写进文件，不放进外部请求。
- 职业日课的委托资料只存在用户设备的 localStorage，不上传。

## 八、家庭与职业两类场景

- **家庭**：「今日」看宜忌（免费）；「选日子」选 106 件事之一（14 件迁自原 App，1.3.0 起 10 件、1.5.0 起 16 件、1.9.0 起 41 件、1.10.0 起 1 件、1.12.0 起 24 件按古籍整理新增），看本月候选与理由（会员）；婚嫁填双方生肖；分享给家人。
- **职业择日师**：「出日课」建委托 → 各用事分别筛日 → 两日比较（含同日对其他用事的结论）→ 定日、自填时辰、署名意见 → 定稿（快照）→ 客户日课表 / 师傅核对单 A4 打印。
- 已支持的日课：婚嫁日课（纳采＝接「订婚定亲」规则；安床；嫁娶；双方生年干支选填）、入宅日课（入宅；安床）与造葬日课（竖造、安葬；选坐山后照录《永吉》卷八与《剋择讲义》坐山表，不改吉凶）。时辰由师傅自填；选日子与今日页另有十二时辰诸书合看（1.18.0）供参考。
- 当前开发次序：①独立黄历迁移（已完成首版，规则 1.12.0，已与香港天文台逐日比对）②古籍逐本盘点（创始人交书）与《玉匣记》剩余差异裁决 ③官网介绍页接入（原仓库）④账号登录 ⑤部署与原生壳上架。逐项状态见 HANDOFF。
- 定价（D-0017，2026-12-07 改）：只有包月 $5.99、包年 $29.99，各 3 天免费；问卦 · 梅花易数会员同样可用黄历会员功能。
