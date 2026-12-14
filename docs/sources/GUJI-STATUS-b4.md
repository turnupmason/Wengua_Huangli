# 古籍补齐第 4 批状态（B045、B046、B047、B055、B043）

2026-12-14。分支 `claude/guji-b4-dab42b`，基线 `12ca84a`。换账号中途停下：**四本都没达标，都是 WIP**。验收线见 `STANDARD.md`，做法见 `BUQI-BRIEF.md`。各书盘点 `books/Bxxx.md` 都**还没改**（没有「按 STANDARD 逐项」一节）。
下面的数字是从已提交文件里数出来的，没有复核内容对不对。

| 书 | 状态 | 提交 | 已有 | 还差（S 项） | 下一步从哪接 |
|---|---|---|---|---|---|
| B045 六壬大全 | WIP | `08e620e` | `scripts/B045-六壬大全/`：cunyi_extract.py（抽出 378 条存疑，编 Y 号）、cunyi_jielun.tsv（**Y001–Y061 已给结论**：刻改 31、本改 10、刻同 7、并存 8、无从 5）、banxin.py、render_kb.py。刻本 NLC892 第1冊 49 页：PDF p11–p48＝卷之一叶一至叶卅九，内无叶十二 | S6 Y062–Y378 共 317 条；S4 课经、毕法、兵占等表 json＋txt，已有 shensha、fenye 补 txt；S5 数据自检；S2 刻本 49 页逐页覆盖表；S1 刻本登记（sha256、字节数）；S7 candidates/B045-buqi.md；盘点逐项 | 跑 cunyi_extract.py，从 Y062 接着写 cunyi_jielun.tsv；刻本只管卷之一，卷一以外的存疑只能「本改／并存／无从」 |
| B046 奇门遁甲统宗 | WIP | `baf8c88` | data/B046-geju.json（四十格）、B046-qiju.json（节气局数、八节卦宫等）、B046-wangxiang.json、B046-xiongshi.json（五不遇、入墓、击刑等）；`scripts/B046-B047-奇门/`：extract.py、build_data.py、geju.py、qimen_core.py、lipan_data.py、yiwu_data.py、zhirun.cjs | S2 221 段覆盖表；S4 全部 .txt（新 4 份＋旧 1080ju、tables）；S5 自检；S6 yiwu json（yiwu_data.py 已起头）；S7 candidates/B046-buqi.md；盘点逐项 | 先跑 build_data.py 看产出是否齐，再写 txt 与自检 |
| B047 御定奇门宝鉴 | WIP | `baf8c88`（同上脚本） | 只有旧的 B047-qimen-tables.json | S2 471 段覆盖表；S4 全部表 json＋txt；S5；S6；S7；盘点逐项 | 用 extract.py 抽 B047 段文本，建段覆盖表 |
| B055 道门定制 | WIP | `9a26a8b` | `scripts/B055-道门定制/`：render.py、half.py、banxin_sheet.py、banxin_compact.py（版心核页码）、s7-impact.ts（对照现行判定数天数，2025–2028） | S1 页码逐页对版心结果；S4 T01–T68 及其他表 json＋txt；S5；S6 yiwu；S7 candidates/B055-buqi.md；《元始上真眾仙記》（Downloads，975 432 字节）过目结论；盘点逐项 | 从 T01–T68 转 JSON 开始（底本 PDF 162 页，渲染图在草稿区，需重渲） |
| B043 禽星易见 | WIP | `deed19f` | data/B043-duikan.json：docx 281 段与文渊阁影印本（NTUT-9910016158，110 页）**逐页对勘已完**——pages 110、异文 39、docx 漏文 10、图 2、表 16；脚本迁入 `scripts/B043-禽星易见/`（旧脚本在「旧脚本-20261206/」），含 zhishi.py（知识点，未完）、B043-impact.cjs | S3 演禽术写进 knowledge/qinxing/B043-*；S4 旧 3 表补 txt、刻本 16 表入 json＋txt；S5 自检；S6 39 条异文＋10 条漏文＋「番到」逐条结论（yiwu json）；S7 candidates/B043-buqi.md；S1 刻本 sha256 登记；盘点逐项 | 跑 zhishi.py 接着写知识库；再按 duikan.json 的 variants 逐条定结论 |

草稿区（渲染图等，不进 Git，换账号后可能看不到）：`C:\Users\wtmas\AppData\Local\Temp\claude\6f45193c3399b4d3\1a9d412d-0a02-4ff3-94d8-1d1deb933a97\scratchpad\B04x\`。需要时用各书 render.py 重渲。

BOOKS.md／AUDIT.md：四本都未达标，本批暂不改。
