# B007 中、下册 docx 机读脚本（录入时所用，留作复现）

需要本机 docx（创始人交付，不进 Git）。脚本里的 `S`（临时目录）与 docx 路径按本机改。顺序：

1. `docx_dump.py <docx> <out.jsonl>`：按文档顺序导出段落与表格（逐格）。
2. `yb_parse2.py` → `yb_build.py` → `yb_final.py`：月表按六十甲子顺序切日、OCR 校正、按词表切词、与 `B007-yueshen.py` 推算及 B066 比对，写 `B007-yuebiao.json`。
3. `nb_parse.py`：年表六十年，写 `B007-nianbiao.json`。
4. `j1011_cmp.py`：卷十、卷十一 docx 与 PDF 影像本逐条对照（输出供人工核对，结论见 `docs/sources/books/B007.md` 第十一节）。

AI 录入整理；创始人 2026-12-06 授权默认审定。
