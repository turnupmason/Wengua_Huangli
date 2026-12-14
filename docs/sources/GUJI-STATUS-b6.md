# 古籍补齐第 6 批状态（分支 claude/guji-b6-1a9160，2026-12-14 中途停）

> 主会话因账号额度要换账号，要求停下。六个子代理同时被停，**没有一本达标**，全部是 WIP。
> 基线提交 `12ca84a`。验收线 `docs/sources/STANDARD.md`，做法 `docs/sources/BUQI-BRIEF.md`，差距 `docs/sources/GAP-20261214.md`。
> 草稿区（不在 Git）的文字成果已复制到共享笔记目录 `side-session-notes/local_6bcdc558-66b1-48da-b180-2c8aa298d8ad/b6-scratch/`（B087 阐微 OCR 513 页 txt、align.json、emap.json；B088 刻本 txt；B049、B082、B090、地理五诀草稿）。图片没有复制，用各书脚本重渲。
> 下面「已有」都没逐项复核过（子代理被停前未回报）；接手先核再用。

| 书 | 状态 | 提交 | 已有 | 还差（S 项） | 下一步从哪接 |
|---|---|---|---|---|---|
| B049《地理正宗》上册（文件名「地理辨正疏」） | WIP | `1ee693c` | `books/B049/wip-yiwu-agentB.tsv`：疑误核定 36 条（编号 B001–B035 等，含页、看图所见、结论）；`scripts/B049-地理正宗/render.py、crop.py` | S1（改名登记、Recorded 与 NLC 本 sha 比对、页码逐页核）、S4（二十四山归卦、神名等表 JSON＋.txt）、S5、S6（把 tsv 并入盘点，余条补齐）、S7（`candidates/B049-buqi.md`）、S2/S3 复核、盘点「按 STANDARD 逐项」 | 先算两份 PDF sha；再录表 JSON |
| B090《罗经解定》 | WIP | `fd65e65` | `rules/candidates/B090-buqi.md`：98 条分流总表＋择日相关候选与现行代码比对＋最重要 3 条＋待补；`scripts/B090-罗经解定/s7_*.py/.cjs`、crop.py | S4（13 份 JSON 补 .txt；p079 外圈细字、p097–p101 辟卦七十二爻、p200 三十八将位未录）、S5、S6（印误照录逐条核定，用 NLC 本对勘）、S1（NLC 本 sha 比对）、盘点逐项 | 跑 `s7_fenliu_check.py` 复核 buqi 文件；再补 .txt |
| B087《滴天髓》 | WIP | `467328e` | `scripts/B087-滴天髓/`（OCR、对齐、t2s 等 9 个脚本）；阐微本 OCR 513 页在共享笔记 b6-scratch/B087/ocr/ | S6（01、02 段约 300 命例复核、讹字穷举）、S3（阐微补收）、S4（5 份 .txt）、S5、S7（`candidates/B087-buqi.md`）、S1（Downloads 滴天髓.pdf 与阐微本登记 → `books/B087/chanwei.md`）、盘点逐项 | 用 align.json 对齐结果开始命例复核 |
| B088《子平真诠》 | WIP | `888261a` | `books/B088/huikan-pages.tsv`：九州影印刻本 p001–p134 逐页记录，含异文结论（[取刻]/[取排]/[并存]） | S2（p135–p180 共 46 页）、S1（`books/B088/huikan.md` 登记：sha 全值、版本＝胡焜倬序本、页码对应）、S3（刻本补收进 knowledge/bazi）、S4（geju.json .txt 与刻本核）、S5、S7、盘点逐项 | 从刻本 p135 接着录 |
| B082《玉管照神局》 | WIP | `7471a87` | `knowledge/xiangshu/B082-玉管照神局.md` 45 页逐页稿已改（p034 存疑字读定）；`data/B082-xiangfa.json` 去掉存疑标记；`scripts/B082-玉管照神局/`（render、build、p041-sectors） | S1（盘点写登记，「BOOKS.md 应加一行」）、S4（xiangfa .txt、其余表）、S5（自检脚本）、S6（p041 小字结论与改动依据写进盘点）、S7（`candidates/B082-buqi.md` 写核过 0 条）、盘点逐项 | 核这次知识库改动（`git show 7471a87`），把读定依据写进 B082.md |
| 地理五诀（待定，Downloads `…地理五决  二册_14398266.pdf` 及「(1)」副本） | WIP | `ac9925d` | `books/待定-地理五诀/wip-pages-p001-p084.md`：卷五起逐页录文（水诀、四十八向、二十八图题注等，已标 2 处疑误）；`scripts/待定-地理五诀/`（render、banxin、yema、twoup、zoom） | 全部 S1–S10：两份 sha 比对、p085–末页、登记盘点、知识库、表 JSON＋.txt、自检、疑误、S7。看内容新知识多，应收 | 从 p085 接着录 |

## 本批没动的
BOOKS.md、AUDIT.md、ZHENGLI.md、apps/huangli 均未改。BOOKS.md／AUDIT.md 应改内容待各书做完再报。
