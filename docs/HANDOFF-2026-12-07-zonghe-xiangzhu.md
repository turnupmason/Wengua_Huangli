# 两个账户的分工（2026-12-07）

- **搭建账户**：本会话，分支 `claude/dreamy-poincare-8dc8e5`。
  - 负责：1.14.0 合并、相主扶山的实施，以及 App 与网页。
- **书籍账户**：另一个账户，分支 `claude/books-b087-b091`。
  - 负责：逐页整理第七批 5 部书。
  - 做完推送分支后，由搭建账户合并，把结论接进 ZHENGLI 第十三节和代码。

下面「---」线以下，是给书籍账户的提示，整段贴进去即可。

---

你在问卦•黄历仓库 `turnupmason/Wengua_Huangli` 里整理古籍。本机检出在 `D:\Wengua_Huangli`。只负责整理书，不改 App 代码，不改评级规则。

## 开始

1. `git fetch origin`，检出分支 `claude/books-b087-b091`，最好建一个单独的 worktree。
   - 这个分支已有：5 部书的登记（`docs/sources/AUDIT.md` 第七批）和几个起步脚本（`docs/sources/scripts/B08x…`、`B09x…`）。
   - 起步脚本已有：B087–B088 抽文本、B089 抽文本与分类、B090 页面渲染、B091 页面渲染与放大。
   - 这些只是起步，正文整理一本都还没开始。
2. 先读：
   - 仓库的 `CLAUDE.md`，尤其第四之二节古籍规矩。
   - `docs/knowledge/README.md` 的「规矩」。
   - `docs/sources/books/B085.md`：格式范例。
   - `docs/rules/ZHENGLI.md` 第十三节：相主扶山方案。
   - `docs/rules/candidates/XIANGZHU-FUSHAN.md`：F1–F9 证据底稿。
3. 一律用中文回复创始人，也就是用户本人。

## 五部书

文件在 `C:\Users\wtmas\Desktop\Huangli\`，书文件不进 Git。

| 台账 | 文件 | 情况 |
|---|---|---|
| B089 | 造命宗镜集.docx | 约 56.5 万字、11 909 段，繁体原文附现代白话译文。白话译文有版权，不照抄 |
| B087 | 滴天髓.pdf、滴天髓.docx | pdf 121 页，有文字层，注家待核；docx 是原文加简注。两本要对勘 |
| B088 | 子平真诠-沈孝瞻原著.pdf | 27 页，有文字层 |
| B090 | 罗经解定.pdf | 240 页扫描，无文字层 |
| B091 | 地理铅弹子砂水要诀.pdf | 232 页扫描 |

两本扫描书的读法：用 pymupdf 渲染成图，放在草稿区，不进仓库；然后逐页看图读，每页都要记。

## 每本要交的东西

照 CLAUDE.md 第四之二节：「必须任何知识点都不能落下，绝对不能偷懒」。

## 已完成：第七批 5 部书（台账 B087 至 B091，2026-12-07，分支 `claude/books-b087-b091`）

五部书全部逐页、逐段整理完并已推送（覆盖自检 `python -X utf8 -I docs/sources/scripts/第七批-覆盖自检.py` 全过：B087 121 页＋383 段、B088 27 页、B089 11 908 段、B090 240 页、B091 232 页）。

- **给搭建账户的总结论**：[docs/sources/books/第七批-结论.md](sources/books/第七批-结论.md)（F1–F9 逐条、专题问题、Y1–Y9 建议、对现行规则可能有影响的发现、机读表索引）。
- 各书：总纲 `docs/knowledge/{bazi,zeri,fengshui}/B08x/B09x-*.md`，盘点 `docs/sources/books/B087–B091.md`，规则候选 `docs/rules/candidates/B087–B091.md`，数据 `docs/sources/data/B087–B091-*.json`，脚本 `docs/sources/scripts/B08x/B09x-*/`。
- 要点：Y1「补用神」五部书都无古籍择日底本（择日书只论生年；八字书有用神法但不讲择日），只能作类推参考；「宁可命不合，不可山受克」五部书都无原句；取合解冲有 B091 原文可作 Y7 出处。
- **ZHENGLI 第十三节未改**（创始人 2026-12-07 交代：留给搭建账户合并时改）。合并时按结论文档第五节更新 13.1、13.3 的 Y1、Y7，补原句与出处。

### 等创始人决定的事

- 第十三节 Y1 到 Y9 拍板以后，照第四节流程实施相主扶山。实施次序见 13.3 末尾。
  - 新文件 `server/xiangzhu.ts`。
  - 「我家」资料卡：生日只存在设备上，接口只传干支和坐山。
  - 升 1.15.0，重做基线。
- 1.14.0 是否合进主线。

## 搭建账户现状（2026-12-07 更新）

- 分支 `claude/dreamy-poincare-8dc8e5` 已做到规则集 **1.18.0**（时辰诸书合看，D-0014）。1.15.0–1.17.0 相主扶山、推算频道、去内部用语等都在这条分支上。
- **未合进主线** `claude/huangli-bootstrap`：46c16ca、999ac44、d0e0551、7b9fa2d 与 1.18.0 提交，等创始人说合再合。
- 未做：官网截图 `site/huangli/img/dianji.webp` 仍是旧版（有六壬起课），需重拍；时辰的真太阳到向、二遁八门；起名工具等第八批书（`claude/books-qiming`）。
