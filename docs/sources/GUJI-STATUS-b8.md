# 古籍补齐第 8 批状态（分支 claude/guji-b8-cf0724，2026-12-14）

> 因换账号中途停：5 个书代理在做到一半时被主会话叫停，**没有一本核到 S1–S10 全达标**。已写文件全部在 WIP 提交 `706fa93`（基线 `12ca84a`）。
> 下面「还差」是按工作树里实际有的文件列的；已写文件的内容（覆盖是否完整、数据是否逐格核过）**还没有经本会话核验**，接手时先核再续。
> 通用做法与只许写的文件见 `docs/sources/BUQI-BRIEF.md`，验收线见 `docs/sources/STANDARD.md`。书文件路径见 `GAP-20261214.md` 第三节（【R】＝`C:\Users\wtmas\Desktop\Huangli\Recorded\`，【D】＝`C:\Users\wtmas\Downloads\`）。

| 书 | 状态 | 提交 | 已有（WIP） | 还差（STANDARD） | 下一步从哪接 |
|---|---|---|---|---|---|
| B051 黄帝内经·素问 | WIP | 706fa93 | 知识库 `docs/knowledge/yunqi/B051/` 13 篇（卷首至卷六、卷九至卷二十、卷二十二至二十四及后序）；`data/B051-*` 41 份 json（约 15 份缺 .txt，如 bazheng-shenming、juan5-8-zabiao、maiyao-jingwei、pianmu、sanbu-jiuhou、sishi-maixiang、xuanming-wuqi、xueqi-xingzhi、yuji-chuanbian、zangqi-fashi、zhenzang-mai）；脚本 `scripts/B051-黄帝内经素问/` | S1（盘点第一节、对勘 PDF `SSID-80406803_黃帝內經素問_下.pdf` 登记）；S2 逐段覆盖表（553 段，脚本核漏段 0）；S3 缺**卷七至八、卷二十一**两篇（文件编号 04、10b/11/12 空着）；S4 补缺的 .txt；S5 自检结果写进盘点；S6 与下册 PDF 对勘异文、疑误核定；S7 `rules/candidates/B051-buqi.md`；S10 书目卡改名（现为「运气篇」）写进应改；`books/B051.md` 未改 | 先写 `04-卷七至八.md`、卷二十一篇；再做覆盖表与盘点 |
| B052 备急千金要方 | WIP | 706fa93 | 知识库 `docs/knowledge/yunqi/B052/` 00 覆盖清单＋30 卷 32 篇（脚本 `build_kb.py` 生成，1.8MB）；`books/B052/yaodian/` 逐卷要点 23 卷（另 README）；脚本 `scripts/B052-备急千金要方/`（extract、structure、classify、build_kb、check_cover、render_pdf、montage） | S1 盘点改 sha（实为 `…de8bbae5d8e720`）、对勘 PDF `SSID-12635710_正統道藏本醫書_孫真人備急千金要方_1.pdf` 登记；S2 跑 `check_cover.py` 并把结果写进盘点；S3 yaodian 缺卷三、四、七、十五、十七、二十二、二十八、二十九、三十；S4 旧 3 份 json 补 .txt，新表（人神、月忌、合药日等）未录；S5、S6（道藏本对勘）、S7 `B052-buqi.md` 未做；知识库 1.8MB 会进 App 典籍包，请主会话定是否全进；`books/B052.md` 未改 | 跑 `check_cover.py` 核覆盖；补齐 yaodian 缺卷；再做表格与盘点 |
| B056 宿曜经 | WIP（离达标最近） | 706fa93 | 知识库 `docs/knowledge/tianwen/B056-宿曜经/` 卷上、卷下；`books/B056/fugai.md`（逐页覆盖）、`yingxiang.md`（影响天数）；data 新 4 份（fanming、qilei、riming、tu）＋旧 3 份补 .txt；脚本 `scripts/B056-宿曜经/`（build、segments、pdfinfo、impact、mk056） | S1 盘点第一节写对勘本 `T21n1299.pdf` sha／页栏对应；S5 自检结果写进盘点；S6 两本异文逐条结论；S7 `B056-buqi.md`（yingxiang.md 已有影响数可用）；`books/B056.md` 末「按 STANDARD 逐项」与「BOOKS／AUDIT 应改」两节 | 核 fugai.md 34 页无漏，写盘点与候选 |
| B044 大六壬指南 | WIP | 706fa93 | `data/B044-*` 8 份 json＋txt（duanfa、jigong、jiuzongmen、keti、tianjiang、tianjiang-linzhi、yuejiang、yueshen）；脚本 `scripts/B044-B016-六壬指南神枢经/`（extract、build_data、selfcheck、lunar_check，及旧 b6 三个脚本复制） | S1 sha 全值；S2 301 段覆盖表；S3 知识库扩写（现 `knowledge/liuren/B044-大六壬指南.md` 13KB 未动）；S5 跑 selfcheck 写结果；S6；S7 逐条确认无择日条；独立盘点 `books/B044.md` 未建 | 建 `books/B044.md` 与段覆盖表，再扩知识库 |
| B016 神枢经 | WIP | 706fa93 | `data/B016-*` 7 份 json＋txt（dizhi、faze、guishen、likes、siwei、tiangan、wuxing）；同上脚本目录 | S1、S2（155 段覆盖表）；S3 知识库 `knowledge/liuren/B016-神枢经.md` 未扩；S5 17 例课复算结果写盘点；S6 已有「存疑若干」逐条核定；S7；`books/B016.md` 未改 | 跑 selfcheck／例课复算，写盘点 |
| B053 遵生八笺（Downloads 两册 `SSID-12754946_遵生八箋_1.pdf`、`SSID-12754957_遵生八箋_12.pdf`，心远堂藏板，高濂万历十九年序） | WIP | 706fa93 | `books/B053/覆盖表.md`（脚本生成，逐页）；`data/B053-shiling`、`shilvyue`、`yesu` json＋txt；脚本 `scripts/B053-遵生八笺/`（render、crop、contact、foldstrip、build、six、sanfu-impact） | 盘点 `books/B053.md`（sha、字节、页数、版本、所含卷）未建；S3 知识库未写；S5 结果；S6；S7 `B053-buqi.md`（sanfu-impact.cjs 已有，似涉三伏）；书号是否就是台账 B053 待主会话定 | 建 `books/B053.md`；核覆盖表页数总和；写知识库与候选 |

## 主会话合并时注意

- 本批**没有**改 BOOKS.md、AUDIT.md、ZHENGLI.md、apps/huangli。BOOKS／AUDIT 应改内容要等各书盘点写完「应改」一节再定；目前已知：B052 sha256 末段 BOOKS.md 应改为 `…de8bbae5d8e720`（GAP 表第 22 行）。
- 未跑任何测试；新加 docs/knowledge 文件会进 `npm run build` 的典籍包（尤其 B052 1.8MB），合并后要跑一次 build 看 kb 体积与 `kb:` 自检。
- 新规则候选：本批 0 条已写成（candidates 都未建）。
