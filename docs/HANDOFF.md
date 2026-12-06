# 交接（HANDOFF）

最后更新：2026-12-06 · 会话代号 `huangli-books`（Claude，创始人本地 Windows 会话，在 `claude/huangli-bootstrap` 上逐本盘点古籍；上一轮 `huangli-bootstrap` 云端会话已结束）

## 1. 仓库与分支

| 仓库 | 分支 | 状态 |
|---|---|---|
| `turnupmason/Wengua_Huangli` | **`claude/huangli-bootstrap`**（唯一开发分支，已推送；`main` 远端仍为空，待创始人审阅后合并） | 全部工作 |
| 同上 | `claude/hko-and-books` | 已全部合并进上面分支，**不再使用** |
| `turnupmason/Wengua_Meihua` | 只读，基线 `1549c7c13343c647136972716e0af8f31c414525` | 未改、未推送 |

本分支提交顺序：`1d420eb` 迁移推算 → `b520c1a` 独立客户端与出日课 → `56e4811` 项目记忆 → `b28542c` 定价 → `a86ff97` 合并 HKO 比对与古籍文本 → `14cedc3` 规则 1.1.0 → `a643e3f` 闰月显示修复 → `5e48fc9` 交接（古籍改由创始人交付）→ B018 盘点（SHA 用 `git log -1` 查）。
远端核对：`git ls-remote origin claude/huangli-bootstrap`。云端搜书会话已由创始人停止，没有其他会话在改本仓库。

## 2. 当前目标

问卦•黄历网页版已能独立运行。接下来：①按创始人交来的古籍逐本盘点 ②裁决《玉匣记》剩余 3 处差异 ③官网接入 ④账号登录 ⑤部署与原生壳上架。

## 3. 已完成且已验证

| 项 | 怎么验证的 | 结果 |
|---|---|---|
| 推算与 API 迁移 | `tests/baseline.test.ts` | 1.0.0 与原 App 逐日一致；现行 1.1.0 相对 1.0.0 的 122 处变化全部由两条改动解释；2026-12 搬家候选 5、8、18 日 |
| 规则 1.1.0（创始人定） | 同上 + `tests/rule-banjia.test.ts` | 「壬成」认作「壬戌」；交节当天按新月建、立春当天按新年（D-0006） |
| 规则 1.5.0：B 级 16 个新入口 + 「阴干＋已→巳」校正（创始人确认） | `tests/rule-b-events.test.ts` + `tests/baseline.test.ts`（原有入口等级逐日不变）+ 浏览器实看（乘船出行；手机 375 宽 40 个入口无溢出，但按钮区占屏 554/812） | `npm test` 151 passed／1 skipped |
| 规则 1.3.0：A 级 10 个新入口（创始人确认） | `tests/rule-a-events.test.ts`（12 项）+ `tests/baseline.test.ts`（原有入口与婚嫁逐日不变）+ 浏览器实看（安葬、求医、理发；手机 375 宽 24 个按钮无溢出） | 订婚定亲、上梁、修造起房、安灶、安门、祭灶、求医就诊、理发剃头、安葬、除灵；`npm test` 105 passed／1 skipped |
| 规则 1.2.0（创始人确认 ZHENGLI.md R4、R8） | `tests/rule-r4-r8.test.ts` + `tests/baseline.test.ts`（相对 1.1.0 的 43 处变化全部由两条改动解释） | 正月短星二十一；动土加忌土符、天贼、土王用事后；毕宿引文改回原文；`npm test` 80 passed／1 skipped，`npm run build` 通过 |
| 香港天文台 1901–2100 逐日比对 | `tests/calendar-hko.test.ts`、`docs/calendar/HKO_COMPARISON.md` | 73 049 天，42 天差异全部已解释（2057 九月、1912–1928 五个节气、1979 大寒），闰月、年干支、日干支全一致 |
| 《玉匣记》代码 ↔ 维基文库原文 | `docs/rules/YUXIAJI_TEXT_CHECK.md`；原文入库 `sources/text/` | 干支表逐字一致；3 处判定差异待裁决（见第 5 节） |
| 闰月农历显示「闰闰」 | `tests/calendar-hko.test.ts` | 已修（不影响判定） |
| 主流程：今日 → 搬家入宅 → 候选 → 详情 → 跨月跨年 | `node e2e/flow.cjs` | 手机、桌面各 13 项通过 |
| 跨月详情错位、权益加载时序 | `tests/selection.test.ts`、`tests/entitlement.test.tsx` + e2e | 通过（新 App） |
| 出日课（婚嫁：纳采／安床／嫁娶；入宅） | `tests/pro.test.ts` + `node e2e/pro.cjs` 20 项（纳采接订婚后脚本已改，本机无 Playwright 未重跑；浏览器手动走通纳采候选→定稿→客户日课表） | 通过；A4 PDF 每页带馆号署名 |
| 定价（D-0007） | `tests/products.test.ts` | 只有包月 $14.99、包年 $69.99，各 3 天免费 |
| 官网介绍页 `site/huangli/index.html` | 本地静态服务器，手机与桌面 | 通过（**未部署**） |
| 全量 | `npm test` 71 passed／1 skipped；`npm run build` | 通过 |

## 4. 古籍：创始人决定（2026-12-06）

- **全部由创始人本人人工搜集整理**，按书交来 PDF 或 Word。找得到的就用；**实在找不到的不用**，台账标「不收录（创始人决定）」，不再搜索。不要再开网络搜书任务。
- 台账：`docs/sources/BOOKS.md`，77 条线索，其中 6 部现代著作已移出（B060、B061、B062、B075、B076、B077），在册 71。
- 已入库的网络公开文本：维基文库《玉匣記》（修订号 2637999）、《欽定協紀辨方書》卷十一（修订号 787353），在 `sources/text/`。
- **收到一本书时**：
  1. 文件不进 Git；在 BOOKS.md 该行填文件名、sha256、存放位置、版本、册卷，进度改「已取得（创始人提供）」。
  2. 建 `docs/sources/books/Bxxx.md`，按 BOOKS.md「怎样续做」逐卷盘点：已核页段、下一页、提取的用事／规则／例外（保留原词与页码）、产品去向。
  3. 盘点出的规则只记录；要改或加规则，先问创始人，再按 `docs/rules/RULE_PROCESS.md` 升版本、记 CHANGES、重做基线。
  4. 更新 BOOKS.md 顶部汇总、`docs/catalog/EVENTS.md`、CHANGELOG。
- **进度（逐本）**：创始人一本一本交，每本提交推送一次并汇报。**每本都要整理**（创始人 2026-12-06 更正：不是等全部交完）：抽全部用事（不限 14 个入口）、对照现行规则与已收各书，更新 `docs/rules/ZHENGLI.md` 的规则修改清单与新增入口候选，请创始人确认；确认后才改软件。

| 编号 | 交付文件 | 盘点 | 要点 |
|---|---|---|---|
| B018 | `玉匣记.docx`（sha256 `ae470ce2…7a04`） | 已通读（段 1–2040），`docs/sources/books/B018.md` | 与 A1 维基文库本逐字同本（简体），不是独立底本；书内旁证：月德歌、月德合表指向「甲」，男命禁婚卯、酉两条重出；16 处图表缺失；创始人已确认即《增补万全玉匣记》（B018） |
| B007 | 三册 docx（中医古籍 2012 注译本，sha256 上 `1e14393f…`、中 `1079b1b3…`、下 `2949f6c7…`） | 36 卷已盘点，`docs/sources/books/B007.md` | OCR 本，规则取用须按影像校；月德作甲、杨公忌六月初三（但判伪）、正月短星二十一（新差异）、四不祥／杨公忌／合婚大利月被辨伪卷删去；纳采问名、不将、嫁娶周堂可补料；卷十一与维基本 8 条异文 |
| B012 | `永宁通书 现代版.docx`（只有扫描图，sha256 `0bcbbde2…`） | 全册已盘点，`docs/sources/books/B012.md`（Windows OCR 检索 + 原图转录） | 通书旁证：正月短星廿一、杨公忌六月初三、杨公忌只忌入宅分居、月忌只忌经商出行；**天贼排法与象吉同、与协纪异**（ZHENGLI R11 待裁决）；成服、除服、除灵周堂、天牛不守坟日 |
| B013 | 《鳌头通书大全》PDF（494 页，sha256 `ed828b34…`） | 目录全读、规则页已核，`docs/sources/books/B013.md`（创始人同意后装 PyMuPDF 渲染，看图读） | 第四本书支持正月短星廿一；杨公忌六月初三、忌入宅分居归火；**天贼正月在辰**（三部通书一致，R11）；卷三至五用事吉日表未录入 |
| B011 | 三册 docx（中医古籍 2010 注释本，sha256 上 `ad263a6a…`、中 `1f9b1ea8…`、下 `dc38c685…`） | 二十九卷已盘点，`docs/sources/books/B011.md`；107 张逐月吉日表 `docs/sources/data/B011-jiri.json` | 通书口径，吉日表与玉匣记差别大（入宅重合 10/21，动土 6/15），不并入现行表；杨公忌六月初二、初三两说并存；正月短星廿一；逐月不将吉日表 |

## 5. 待创始人拍板

- 《玉匣记》代码与维基文库本不一致的 3 处（都影响判定）：月德二、六、十月；杨公忌六月初三；男命禁婚年卯、酉年。另有毕宿歌引文「主光前」与原文「主无光」意思相反。详见 `docs/rules/YUXIAJI_TEXT_CHECK.md` 第三节；书内旁证见 `docs/sources/books/B018.md` 5.1，官修旁证见 `docs/sources/books/B007.md` 5.1（另有新差异：正月短星二十一／二十七）。创始人已定：裁决留到全部书交完、说「开始整理」时一并做。
- 1929 年以前的节气是否按北京地方平时（D-0002）：目前沿用 UTC+8。

## 6. 未完成

| 项 | 下一步 |
|---|---|
| 官网双产品入口与 `/huangli` | 创始人决定后，在原仓库单独分支照 `docs/site/INTEGRATION.md` 接入 |
| 账号登录界面 | 迁 `accounts.ts`／`appAuth.ts` 或复用原登录；接 `setTokenProvider`（`src/services/api.ts`） |
| 黄历商品 | App Store Connect／RevenueCat 建 `huangli.member.monthly`、`huangli.member.yearly`（RELEASE R9） |
| 字体 | 为黄历用字重做字体子集（原 `scripts/subset-font.mjs`） |
| 第二规则集（协纪辨方书） | 卷十一文本已入库，待按 RULE_PROCESS 建档 |
| 部署与原生壳 | 见 `docs/RELEASE.md`（需 Cloudflare 权限、Mac 与 Xcode） |

## 7. 待验证（需要外部条件）

- 真账号权益（免费、已登录、有效会员、永久会员）：需测试账号与 `.env`（变量名见 `.env.example`）。
- 原 App 回归：只在只读克隆上跑过单元测试（294 passed），未做登录、网页冒烟与真机。原 App 权益时序的根因是读代码推断，未用真账号复现。
- 原 App 仍按规则 1.0.0，且有同样的「闰闰」显示问题；是否同步改原 App，由创始人决定（在原仓库做）。

## 8. 第一项可继续执行的任务

ZHENGLI.md 第二节 R1–R10 已执行（1.2.0）；第三节 A 级 10 个入口已上线（1.3.0）。上梁表「乙己」已裁决认作「乙巳」（1.4.0）。婚嫁日课「纳采」已接「订婚定亲」；B 级 16 个入口已上线（1.5.0）。选日子页与今日页的按钮已分组（8 组，`EVENT_GROUPS`）。伐木「王午」已裁决认作「壬午」（1.6.0）。R11 天贼已按通书改（1.7.0）。待创始人定：ZHENGLI R12、R13（杨公忌与月忌所忌之事）；⑥C 级入口；养猫「乙辰」、养狗「壬癸」与「忌成日」（见 R-YXJ-B16-001 第三节）。同时继续收下一本书，照第 4 节盘点并更新 ZHENGLI.md。

## 9. 重现步骤

```bash
git clone https://github.com/turnupmason/Wengua_Huangli.git && cd Wengua_Huangli
git checkout claude/huangli-bootstrap
cd apps/huangli && npm install && npm test && npm run build
HUANGLI_DEV_ENTITLEMENT=member HUANGLI_DEV_DELAY_MS=800 npx vite --host 127.0.0.1 --port 5180 &
node e2e/flow.cjs http://127.0.0.1:5180 /tmp/shots
node e2e/pro.cjs  http://127.0.0.1:5180 /tmp/shots
```

e2e 不依赖系统日期（都从带日期的地址进入）。

## 10. 职业日课进度

| 用事 | 实现 | 验证 | 下一项缺口 |
|---|---|---|---|
| 嫁娶 | 规则候选（女命行嫁月、当梁勾绞、冲穿、九星） | 单元 + e2e + 基线 | 底本核对；与《协纪辨方书》口径并列 |
| 安床 | 规则候选 | 单元 + e2e + 基线 | 底本核对 |
| 纳采 | 规则候选：接「订婚定亲」（《纳婿定亲吉日》） | 单元 + 浏览器手动（e2e 脚本已改未重跑） | 魁星、勾绞未计；底本核对 |
| 入宅 | 规则候选 | 单元 + e2e + 基线 + 录入范例 | 底本核对 |
| 时辰 | 师傅自填，注明来源 | e2e | 需经核实的择时规则 |
| 专业复核 | 无师傅参与、无旧日课 | — | 需愿意参加的师傅与经同意脱敏的旧日课 |
