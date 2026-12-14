# 古籍补齐第 5 批状态（B033、B031、B010、B029、B026＋Downloads 新书过目）

> 2026-12-14，分支 `claude/guji-b5-0a982a`。主会话通知换账号，所有子代理已停，已写的文件按书提交。做法与验收线见 BUQI-BRIEF.md、STANDARD.md。
> 「已达标」两本由本会话重跑自检核过；WIP 各本的进度是按已提交文件判断的，子代理被停前没回报，接手时先读这些文件再接着做。

| 书 | 状态 | 提交 | S1–S10 还差 | 下一步从哪接 |
|---|---|---|---|---|
| B029 周髀算经 | **已达标** | 1b370e5 | 无（自检 49 项全过；疑误 30 条定案；规则比对 9 条无不同） | — 合并时照 books/B029.md 第十二节改 BOOKS／AUDIT |
| B026 淮南子·天文训 | **已达标** | 8eb979a | 无（B026-check.py 全部通过；疑误 39 条定案；候选 B026-buqi.md） | 代理在最后润色盘点时被停：接手者把 books/B026.md 通读一遍；合并时照第十节改 BOOKS（sha256 全值 `36cdb884…e5de`） |
| B010 大统历志 | WIP | 8071b7c | S1 未写进盘点、S2 覆盖表、S3 补遗、S6、S7、逐项节；S4 已有 9 份表（changshu、guozhuan、huoxing、licheng、lizhi、sancha、shixian、sihai、xiudu）＋txt，S5 脚本已有未写结果 | 跑 `scripts/B010-大统历志/b010_check.py`，结果写进 books/B010.md；再从行 1 起做逐行覆盖表与知识补遗，写 books/B010/yiwu.md、candidates/B010-buqi.md |
| B031 开元占经 | WIP | 36f92e9 | S1 盘点未更新；S2；S4 卷一至三十 9 份表已有＋txt（自检未写）；**S6 479 处存疑未核**；S7；新本整理 | NCL 本是清抄本（陆香圃三间草堂藏），**只有卷七十末葉至卷一百二十**，卷页表见 data/B031-ncl-juan-pages.txt（卷八十五以后部分要接着核）。卷一至三十无扫描本对勘，479 条只能据本书他处、他书（B029 yiwu T01–T12 已定开元占经转引周髀之误）与文理核。卷三十一至六十九两本都没有，请创始人补书。卷七十至一百二十按卷页表分段开代理整理（约 640 页） |
| B033 七政推步 | WIP | be85276 | S1 全值、S4 8 份 txt、**S6 195 页存疑**、S5 结果、逐项节 | 已有脚本 b033lib.py、cellcrop.py、arbiter.py、selfcheck.py、fix_data.py、show.py（对勘 SSID 本与裁格用）。还没写 books/B033/yiwu.md，JSON 未改。先跑 selfcheck.py 看现状，再从 data/B033-pages.md 第一册第 1 个存疑页起逐条核 |
| Downloads 新书 | WIP | 967fbab | 武经总要 part4：知识稿 knowledge/liuren/待定-武经总要-出军择日占候.md 与表 data/待定-武经总要-biao.json＋txt 已录，**盘点 books/待定-武经总要.md 未建**（知识稿已链接它）；Meeus 核验脚本 scripts/待定-Meeus核验/meeus-check.mjs 草稿未跑出结论；四部总录天文编第 2 册（已认出是第二版，正读目录 PDF 11–12）与《评〈行星与长期天气预报〉》无结论；过目汇总 books/待定-下载过目-20261214.md 未建 | 建武经总要盘点（14 PDF 页＝28 半叶，sha256 `5d482f03…4cdf6a`）；跑 meeus-check.mjs；读四部总录目录定收不收；行星一文写一行结论；写过目汇总 |

规则候选（本批已出）：B026-buqi.md（冬至／夏至当日忌凿地、上屋等，见文件）。B029 无。其余各本未出。
