# B007 中、下册 docx 机读脚本（录入时所用，留作复现）

需要本机 docx（创始人交付，不进 Git）。脚本里的 `S`（临时目录）与 docx 路径按本机改。顺序：

1. `docx_dump.py <docx> <out.jsonl>`：按文档顺序导出段落与表格（逐格）。
2. `yb_parse2.py` → `yb_build.py` → `yb_final.py`：月表按六十甲子顺序切日、OCR 校正、按词表切词、与 `B007-yueshen.py` 推算及 B066 比对，写 `B007-yuebiao.json`。
3. `nb_parse.py`：年表六十年，写 `B007-nianbiao.json`。
4. `j1011_cmp.py`：卷十、卷十一 docx 与 PDF 影像本逐条对照（输出供人工核对，结论见 `docs/sources/books/B007.md` 第十一节）。

AI 录入整理；创始人 2026-12-06 授权默认审定。

第三轮（2026-12-06，孙本扫描 PDF 逐页核对）：
5. `yb_merge.py`：十二个月图录（读者 JSON）→ `B007-yuebiao.json`，统一规范名、记印本误字、与推算和旧 docx 稿比对。
6. `merge3.py`：年表六卷图录 → `B007-nianbiao.json`；各卷影像核对版替换 `B007-j12-13/j32/j35/j36.json`、并入 `B007-j33-34.json`；卷十、十一孙本录文 → `B007-sun-j10-11.json`；各卷知识库附录。
读者的逐页图录与生成脚本留在录入临时目录，未入库；结论与更正表已全部写入知识库各篇附录。
