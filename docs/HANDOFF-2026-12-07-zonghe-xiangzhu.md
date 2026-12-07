# 续做提示：综合评级 1.14.0 与「相主扶山」（2026-12-07）

把下面整段贴给新会话即可。

---

你在问卦•黄历仓库 `turnupmason/Wengua_Huangli` 续做上一个会话的工作。本机检出在 `D:\Wengua_Huangli`。上一个会话的工作树是 `D:\Wengua_Huangli\.claude\worktrees\dreamy-poincare-8dc8e5`，分支是 `claude/dreamy-poincare-8dc8e5`（已推送到 origin）。

## 先读

1. 仓库的 `CLAUDE.md`，以及 `docs/HANDOFF.md`。
2. `docs/rules/ZHENGLI.md` 第十二节（综合评级扩充，已实施）和第十三节（相主扶山，待定）。
3. `docs/rules/candidates/XIANGZHU-FUSHAN.md`。
4. `docs/decisions/0010-zonghe-liujia.md`。

一律用中文回复创始人，也就是用户本人。

## 已完成（分支 `claude/dreamy-poincare-8dc8e5`）

### 规则集 `yuxiaji-compat@1.14.0`（D-0010）：七部书、六票合看

- 六票：
  1. 《玉匣记》专项。
  2. 《协纪》与《诹吉便览》：两书同源，合一票。
  3. 《鳌头》。
  4. 《臞仙》。
  5. 《董公选择日要览》：只记书中点名的事。创始人原话：「不必被《董公选》里苛刻的神煞吓到」。
  6. 《历学会通·中法选择部》。
- 改动的文件：
  - 数据：`docs/sources/data/duizhao_build.py` 重新生成 `duizhao-720.json`（docs 和 server 两份）。
  - 代码：`server/duizhao.ts`、`server/zonghe.ts`（合票）。
  - 界面：选日子页的说明文字。
  - 基线：`tests/fixtures/baseline-yuxiaji-compat-1.14.0.json`。
  - 规则记录 R-YXJ-1E0-001，变更记录 CHANGES.md。
- 测试：`npx vitest run` 533 项通过、1 项跳过；`npm run build` 通过。
- **还没合进主线 `claude/huangli-bootstrap`。** 合进去可能会触发自动部署，所以要等创始人点头才能合。
  - 合好后，要把合并提交号告诉官网会话「黄历官网界面」（会话 id `local_8d179bd3-4851-44ca-b92e-5c3de0a9d6dd`）。
  - 官网介绍页已按 `docs/site/GUJI_USAGE.md` 改好，在分支 `claude/huangli-site`，提交 `7ad9111`。它要等 1.14.0 合并后一起上线。

### 「相主扶山」方案（ZHENGLI 第十三节，**代码未改**）

- 创始人的要求：
  - 所有用事都要结合事主八字和**住宅**房屋坐向（不是坟地），以五行生克为主轴。
  - 要分清什么时候以主为重、什么时候以山向为重。
  - 要会用吉时通关化解。
- 方案内容：
  - 106 个入口分三类：山重、命重、通用。
  - 相主、扶山的判法，以及怎样并进综合评级。
  - 时柱化解。
  - 分两层做。第一层按古籍口径，只看生年。第二层是子平造命补用神。
- 待创始人逐条拍板：Y1 到 Y9。
- 已查明，写进方案前要注意：
  - 古籍择日书只看事主生年。《协纪》原话：「向来只论生年，不论生日」。
  - 创始人资料里引的两句《协纪》，库里的全文找不到原句。对外文案只用 13.1 节列出的三句原话。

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
