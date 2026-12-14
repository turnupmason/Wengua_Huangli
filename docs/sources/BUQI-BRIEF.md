# 古籍补齐通用说明（每个书代理都先读）

创始人原话：「所有古籍都是一样最高标准顶尖一视同仁」「必须任何知识点都不能落下，绝对不能偷懒」。

仓库：你所在的工作树（问卦•黄历）。先读：
- docs/sources/STANDARD.md（S1–S10 验收线，逐项做到）
- CLAUDE.md 第四节、四之二节（古籍规矩：文件不进 Git；不要上网搜书；复刻脚本一律入库；AI 录入整理，创始人 2026-12-06 授权默认审定；App 页面不显示审定标记）
- 差距表 docs/sources/GAP-20261214.md 里你这本书的那一行与要点（文件绝对路径、有无文字层、页码对应、已有盘点、已有脚本）
- 你这本书已有的盘点 docs/sources/books/Bxxx.md（或目录）、数据 docs/sources/data/Bxxx-*、知识库 docs/knowledge/ 里相关文件、候选 docs/rules/candidates/Bxxx.md
- 做得最完整的样板：docs/sources/books/B050/q7.md、docs/sources/data/B050-q7-jili.json(.txt)、docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/B050-q7-build.py

读书：扫描 PDF 用 pymupdf 渲染成 PNG 再用 Read 看图（小字放大 2–3 倍或裁半页）；python 要用 `python -X utf8 -P -E`（pymupdf 装在用户目录，不能用 -I）。图放到 你自己的草稿目录（不进 Git）。docx 用 python-docx 或解 zip 读 document.xml。

只许写的文件（避免和别的代理冲突）：
- docs/sources/books/<书号>.md 与 docs/sources/books/<书号>/ 下的文件（你这本书的）
- docs/sources/data/<书号>-*.json 与同名 .txt（新建或改你这本书的）
- docs/knowledge/<类>/<书号>-*.md（你这本书的）
- docs/rules/candidates/<书号>*.md
- 新建脚本目录 docs/sources/scripts/<书号>-<书名>/（不要往已有共用脚本目录加文件）
不许改：BOOKS.md、AUDIT.md、ZHENGLI.md、apps/huangli 下任何文件、别的书的文件。不要 git commit。

要做到（对照 STANDARD）：
1. S1：核 sha256、字节数、页数、页码对应（逐页对页脚），写进盘点第一节；发现台账记错的，在盘点里写「BOOKS.md 应改为……」。
2. S2：逐页／逐段覆盖表，漏页 0，用脚本核总数。
3. S3：每条知识点（规则、表格、推法、例外、例题、注语、歌诀要点）收录；黄历用不到的进 docs/knowledge/<类>/。原来只建索引的部分要真整理。
4. S4：每张表都录成 json＋同名 .txt，逐格对图／对原文。已有 json 缺 .txt 的补 .txt。
5. S5：自检脚本（格数、干支合法、可推的格与推法比对、与已收他书同表互核），跑一遍，结果写进盘点。
6. S6：原书疑误、存疑逐条给结论（据他书某卷页改作／据本书他处改作／两说并存／无从核定并写看过哪些书）。已有的「存疑 N 条」逐条核完，不留「照录」。
7. S7：择日相关的每条与现行判定（apps/huangli/server/yuxiaji.ts、zonghe.ts、b050.ts、xiangzhu.ts、shichen.ts、aotou.ts 等）逐条比对，不同的写进 docs/rules/candidates/<书号>-buqi.md（格式：编号｜事｜本书说法与卷页｜现行怎么判（文件:函数）｜不同在哪｜建议｜影响天数）。不改代码。
8. S8：所有渲染、录入、构建、自检脚本入库到你的脚本目录。
9. 版权：现代著作只录条目、短句与表格。
10. 最后在盘点里写「按 STANDARD 逐项」一节：S1–S10 各打 ✓，写证据（文件路径、核对结果）；做不到的写清为什么（如原书缺页需创始人补扫）。

最后回复（简短）：S1–S10 完成情况、新补知识点／表格／疑误核定的条数、新规则候选条数和最重要的 3 条、BOOKS.md／AUDIT.md 应改的内容（主会话合并时改）。

## 在独立会话里做时（2026-12-14 起）
- 你在自己的工作树分支上，做完一本提交一次（git -c user.name=Claude -c user.email=noreply@anthropic.com commit，说明末尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`），不推送、不合并；主会话来合。
- 每本书用一个子代理按本说明做，几本可并行（它们只写各自的文件）。
- BOOKS.md、AUDIT.md、ZHENGLI.md 不改；每本书盘点末尾写「BOOKS.md／AUDIT.md 应改为……」一节，主会话合并时统一改。
- 规则候选只写 candidates，不改 apps/huangli。
