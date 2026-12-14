# 古籍补齐第三批（子集）交接状态 — 2026-12-14

分支 `claude/guji-b3-4d5f2c`，基线 `12ca84a`。主会话因账号额度要换账号，四个子代理中途停止；**四本都是 WIP，没有一本经我核验达标**。下列「已做」是按工作树里实际写出的文件列的，内容没逐项抽查。验收线见 `docs/sources/STANDARD.md`，做法见 `docs/sources/BUQI-BRIEF.md`。

| 书 | 状态 | 提交 |
|---|---|---|
| B089《造命宗镜集》 | WIP | `2ecaa02` |
| B091《地理铅弹子砂水要诀》 | WIP | `3c461a4` |
| B008《御定星历考原》 | WIP | `567ceef`（另在本状态提交里补了 books/B008/wip-collate-1..3.md） |
| 新书《五刻理氣纂要詳辯三台便覽通書正宗》第 1 冊（暂称 BNEW-santai） | WIP | `a195c54`（逐页笔记 books/BNEW-santai-wip-notes.md 在本状态提交里） |

## B089《造命宗镜集》（docx，¶号）

已做：21 份 JSON 补同名 .txt（json2txt.py）；新补 `data/B089-补录表.json/.txt`；自检汇总 `books/B089/zijian.md`（check_all.py）；疑误清单 `books/B089/yiwu.md`（417 行，yiwu_check.py）；知识库按类拆出 `knowledge/qimen/B089-奇门类.md`、`liuren/B089-六壬兵占.md`、`yunqi/B089-运气类.md`、`fengshui/B089-透地分金.md`，原 `knowledge/zeri/B089/01、02、04、05、06` 相应删去长段（**合并时先核对删去的内容都已在新文件里**，抽查「奇门主用精微赋」已在 qimen 文件）。

还差：
- S6：核 yiwu.md 是否条条有结论、无「照录」。
- S7（最大）：`docs/rules/candidates/B089-buqi.md` 未建——candidates/B089.md 191 条逐条对现行（server/yuxiaji.ts、zonghe.ts、b050.ts、xiangzhu.ts、shichen.ts、aotou.ts）、标准格式、影响天数（2025–2028）。
- S1、S2：盘点第一节 sha256／段数、逐段覆盖脚本输出未核。
- S10 与收尾：books/B089.md 末尾「按 STANDARD 逐项」「BOOKS.md／AUDIT.md 应改为」两节未写。
- 下一步：先核 zijian.md、yiwu.md，再从 candidates/B089.md 第 1 条起写 B089-buqi.md。

## B091《地理铅弹子砂水要诀》（PDF 232 页，PDF N 右半＝书页 2N−2、左半＝2N−1）

已做：8 份 JSON 补 .txt（gen_txt.py）；新补 `data/B091-buqi-biao.json/.txt`；自检 `books/B091/zijian.md`（zijian.py）；页脚核对脚本 footer_sheets.py；影响天数脚本 yingxiang.ts／run_yingxiang.py 与结果 `rules/candidates/B091-yingxiang.md`。
Downloads 的「458页」本与 Recorded 本字节数相同（16 258 478）；**sha256 是否相同未记入盘点**，需补核。

还差：
- S6：紫白不合 9、天德合异 4 等约 15 条疑误逐条对图给结论。
- S7：`B091-buqi.md` 未建——candidates/B091.md 约 55 条（含卷六七造葬择日）按标准格式整理，影响天数用 B091-yingxiang.md 的结果。
- S1、S2：页脚逐页对应结果、覆盖表漏页 0 写进盘点。
- 收尾两节未写。
- 下一步：先核两本 sha，再做疑误（从 zijian.md 列出的不合项起），再写 B091-buqi.md。

## B008《御定星历考原》（docx 有文字；刻本【D】NLC892-412000003528-227906_御定星曆考原_第3冊.pdf）

已做：新脚本目录 `scripts/B008-御定星历考原/`（extract.py、render_pdf.py、check.py、scan_yiwu.py、build_bu.py、dump_current.ts）；`data/B008-juan12-bu.json`；刻本第 3 册对勘草稿 `books/B008/wip-collate-1..3.md`——底本 A＝docx 卷四（段 401–454），校本 B＝刻本 p02b–p14b，H1 起逐条（草稿，未定结论）。

还差：
- S4：5 份旧 JSON 和 juan12-bu 都没有 .txt。
- S5：check.py 未见跑过的结果。
- S3：卷一、二逐条整理未做。
- S6：大会立成「癸亥」疑衍等约 10 条未核定；刻本对勘继续从 wip-collate-3.md 末条往后（刻本 p14b 之后）。
- S7：`B008-buqi.md` 未建。
- S1：版本来历、刻本 sha256／页数／卷页对应未写进 books/B008.md。
- 收尾两节未写。

## 新书 三台通书正宗 第 1 冊（【D】NLC892-411999024980-24675_…_第1冊.pdf，107 页扫描）

已做：render.py、crop.py、gen_wannianli.cjs（万年历对照）；逐页笔记 `books/BNEW-santai-wip-notes.md` 覆盖 **p001–p076**（封面、牌记、序、各类定局、通天宝窍、九天玄女点穴、分金卦气等）。

还差：
- p077–p107 逐页过目。
- 收否结论（与 B011、B012、B013、B007、B066、B078 比重复／新知识）。
- 若收：正式盘点 `books/BNEW-santai.md`（S1 sha256、字节数 15 103 896、页数、刊刻年代）及 S2–S10 全套；若不收：盘点写理由一段。
- 下一步：从 p077 起接着看（渲染图在旧草稿区，换会话需用 render.py 重渲）。
