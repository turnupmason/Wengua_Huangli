# 古籍补齐第 7 批状态（B080、B081、B083、B084、B086）

分支 `claude/guji-b7-a3952a`，2026-12-14。因账号额度换号，主会话要求中途停下；四个子代理在写作中途被停，下列 WIP 状态据工作树实际文件写，**未经核验**。
通用做法见 `docs/sources/BUQI-BRIEF.md`、`STANDARD.md`；子代理通用说明副本在主会话笔记夹 `guji-b7-common-brief.md`（要点：书在 `Desktop\Huangli\Recorded\`，Downloads 同名文件 sha256 相同只记一行；脚本放新建 `docs/sources/scripts/<书号>-<书名>/`；每份 json 配同名 .txt；疑误四选一结论；candidates 写 `<书号>-buqi.md`）。

| 书 | 状态 | 提交 | 已有（WIP 里） | 还差（S 项） | 下一步从哪接 |
|---|---|---|---|---|---|
| B086 解梦大全 | **已达标**（主会话核：check.py 通过，抽 PDF p241 对图 10 条全合） | 45e86ab | 象征 932、上篇 170、目录 1102、逐页 311、与 B097 对照 84，各 json＋txt；疑误 76 条核定 | 无。仅 S10 版本字段属全体通病（主会话统一） | — |
| B080 八字合婚 | WIP | 见下一个 WIP 提交 | 盘点第一节 S1 已改（Recorded、Downloads 重复、页脚 239 页逐页核）；第三、四节对现行 1.29.0 改写；5 份 json 已补 .txt；脚本 `scripts/B080-八字合婚/`（render、footer_montage、txt_and_check、impact.ts） | S5 自检结果未写进盘点；**S6 疑误（子代理称 110 条）逐条结论表未写入**（停在「追加大节」前）；S7 `candidates/B080-buqi.md` 未建；「按 STANDARD 逐项」「BOOKS/AUDIT 应改为」两节未写 | 先跑 `txt_and_check.py`、`impact.ts` 看结果；再逐页看 knowledge/bazi/B080/逐页-*.md 的疑点写 S6 表；写 buqi 候选与末两节 |
| B081 中华择吉 | WIP | 同上 | 3 份旧 json 补 .txt；新录 10 章 json＋txt（ch01–ch10）；脚本 `scripts/B081-中华择吉/`（render、s1_folio、s2_coverage、build、check、s7_impact.ts） | 盘点 B081.md 未改（S1 位置、S2 覆盖核数、S5 结果、S6 疑误、逐项、BOOKS/AUDIT 节都未写）；S7 impact 脚本刚写未跑，`candidates/B081-buqi.md` 未建 | 跑 s1_folio、s2_coverage、check.py，把结果写进盘点；跑 s7_impact.ts 写 buqi；S6 逐条 |
| B083 择吉术 | WIP | 同上 | 补 .txt 3 份；新表 6 份（biao-1/2/3）；`xieji-fulu.json` 修正；`check.py` 跑过「未过项：无」（`check-result.txt`、与 B007 互核 `cmp-result.txt`）；`knowledge/qimen/B083-奇门异同.md`（45 行）；知识库第 2 篇门光星一节改 | 盘点 B083.md 未改（S1、S2、S5 结果、**S6 存疑约 53 条逐条结论**、逐项、BOOKS/AUDIT）；奇门异同需核是否逐处写全；`candidates/B083-buqi.md` 未建 | 核 `B083-奇门异同.md` 完整性；逐条核 53 条存疑；写盘点各节与 buqi |
| B084 择吉通书 | WIP | 同上 | `books/B084/yiwu.md`（1808 行疑误）、`selfcheck.md`（83 行）；`B084-rili.json`（tsv 转）、`B084-tables-buqi.json`；脚本 build_tables_buqi、rili_to_json、s1_footers、selfcheck.cjs | **jiri、tables、tables-buqi、rili 的 .txt 都还没生成**；盘点 B084.md 未改（第三节仍按 1.10.0 对照）；`candidates/B084-buqi.md` 未建；yiwu 是否每条有结论待核 | 写 txt 生成脚本；跑 selfcheck.cjs；核 yiwu 结论；盘点按 1.29.0 改写并加逐项、BOOKS/AUDIT 节 |

另：Downloads 有 `《解梦灵书》.pdf`（三份同字节，63 页）未登记，不在本批范围，请主会话另派。
