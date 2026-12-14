# 古籍补齐第 9 批状态（分支 claude/guji-b9-7d5212，2026-12-14 换账号时停）

按 [STANDARD.md](STANDARD.md) S1–S10、[BUQI-BRIEF.md](BUQI-BRIEF.md)。本批五本；书文件身份已核：Downloads 的孔昭苏合编本（含「 (1)」副本）与 Recorded `天元乌兔经.pdf` 同 sha256 `635bf1bf…992d`；Downloads `NDL1901824_…金烏玉兎集_上.pdf` 与 Recorded `簠簋内传.pdf` 同 sha256 `c010001e4663a61193a9521219f6d577664d07e09734f1efe122f587227c2ab6`（同一上册，**不含卷三以后**，无新内容可补）。

| 书 | 状态 | 提交 | 还差（S 项） | 下一步从哪接 |
|---|---|---|---|---|
| B020 四民月令 | **已达标**（S1–S9 ✓；S10 卡与知识库可从频道查到，卡片措辞建议在 B020.md 第十节） | a8ba2e5 | S10 只剩 apps/dianji 措辞（不归本批写） | 无；合并时照 B020.md 第十二节改 BOOKS/AUDIT。自检：`python -X utf8 -P -E docs/sources/scripts/B020-四民月令/B020-check.py <四民月令.docx>` 全过（主会话已复跑） |
| B064 地母经 | WIP | 431b6c3 | S5／S6：与 B013 只核书页 137、139；347 条「两说并存」只据 B011（现代排印本） | B013《鳌头通书》书页 135–145（PDF 第 ⌊N/2⌋＋1 页）60 年逐字看图录成 `data/B064-B013dimu.json/.txt`，做 B064／B011／B013 三方互校，改 `B064-jiaokan`、`b064_check.py` 加 60 年互核项，更新 B064.md S5/S6 与逐项节。现自检 11 项全过 |
| B068 造命千金歌 | WIP | 580dbc9 | S5／S6：B014《选择求真》只翻书页 032–044，「只收前 36 句」未证实；S7：B068-11(b)、B068-12 影响天数按轮值估，未逐日实算 | ①翻 B014 044 以后与目录，确认末八句有无；②仿 `scripts/B020-四民月令/B020-impact.mjs` 逐日算 2025–2028 影响天数（node_modules 用主检出 `D:/Wengua_Huangli/apps/huangli/node_modules`）。现 `build.py <B089 paras.tsv> <B007 下 jsonl>` 44 句全合（主会话已复跑） |
| B069 天元乌兔经 | WIP（接近达标） | 3236844 | S3：代理写知识库最后一批修改时被停——核整理稿 `knowledge/zeri/B069-天元乌兔经.md` 是否已含 B069.md 第六节「本次新补：知识点 9 处」；其余 S1–S10 第六节已打 ✓ | 逐条对 B069.md 第六节末「本次新补」与整理稿，缺的补上；再跑 `python -X utf8 -P -E docs/sources/scripts/B069-天元乌兔经/check.py`（现 11 组全过） |
| B072 簠簋内传 | WIP | 248a825 | S1：sha 全值未写进盘点；S2：24 页覆盖表未建；S4：futsuki.json 修订中被停（JSON 合法，check.py 108 项全过），各表是否拆分、逐格对图未完；S6：B072.md 第五节待核六项未给结论；S7：`candidates/B072-buqi.md` 未建；B072.md 无「按 STANDARD 逐项」与「BOOKS/AUDIT 应改」节 | 先 `git diff 248a825~1 248a825 -- docs/sources/data/B072-futsuki.json` 看已改到哪，再照 BRIEF 补 S1、S2、S6、S7 与两节；BOOKS 原记「只交卷一」应改为上册（卷一 p4–13R、卷二 p13L–23R） |

各书详细 S1–S10 证据、候选、BOOKS／AUDIT 应改：见各自 `books/Bxxx.md` 末节（B072 尚无）。
