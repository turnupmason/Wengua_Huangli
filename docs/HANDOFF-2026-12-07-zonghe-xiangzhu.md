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

## 进行中：新交 5 部书（台账 B087 至 B091，登记在 `docs/sources/AUDIT.md` 第七批）

文件都在 `C:\Users\wtmas\Desktop\Huangli\`，不进 Git。上一个会话派了四个后台子代理去逐页整理，**可能没做完就因用量到了中断**。

| 书 | 应产出的文件 |
|---|---|
| B089《造命宗镜集》.docx（56.5 万字） | `docs/sources/books/B089.md`、`docs/knowledge/zeri/B089*`、`docs/rules/candidates/B089.md`、`docs/sources/data/B089-*`、`docs/sources/scripts/B089-造命宗镜集/` |
| B087《滴天髓》.pdf 加 .docx；B088《子平真诠》.pdf | `docs/sources/books/B087.md`、`B088.md`、`docs/knowledge/bazi/B087-*`、`B088-*`、`docs/rules/candidates/B087-B088.md`、`docs/sources/scripts/B087-B088-滴天髓子平真诠/` |
| B090《罗经解定》.pdf（240 页扫描） | `docs/sources/books/B090.md`（逐页覆盖表）、`docs/knowledge/fengshui/B090*`、`docs/sources/data/B090-*`、`docs/rules/candidates/B090.md`、`docs/sources/scripts/B090-罗经解定/` |
| B091《地理铅弹子砂水要诀》.pdf（232 页扫描） | `docs/sources/books/B091.md`（逐页覆盖表）、`docs/knowledge/fengshui/B091*`、`docs/sources/data/B091-*`、`docs/rules/candidates/B091.md`、`docs/sources/scripts/B091-地理铅弹子/` |

### 续做步骤

1. 到上一个会话的工作树里，用 `git status` 看上面这些文件已经写到哪里：它们未提交，留在工作树里。逐本判断做到第几卷、第几页或第几段，**接着做，不要从头覆盖**。
2. 每本都照 CLAUDE.md 第四之二节做：逐页、逐段一条不落；复刻脚本入库；书文件不进 Git。
3. 扫描本的做法：用 pymupdf 渲染成图，放草稿区，不要放进仓库；再逐页看图读。
4. 规则候选文件（`docs/rules/candidates/Bxxx.md`）要回答 ZHENGLI 第十三节和 XIANGZHU-FUSHAN.md 里 F1 到 F9 的核对问题。
   - 例：《造命宗镜集》有没有「补其原局之不足，损其有余」这句、出在哪里。
   - 例：两部八字书怎样取用神，写成能编程的步骤。
   - 例：《罗经解定》有没有「山命相参」，以及怎样教用户用手机指南针定坐山。
   - 例：《铅弹子砂水要诀》有没有择日内容；如果只讲砂水，照实写「本书未见」。
5. 全部整理完后，把结论合进 ZHENGLI 第十三节：更新 13.1 和 Y1，并补上原句与出处。再同步更新 AUDIT.md（第七批的进度栏）、BOOKS.md、`docs/knowledge/README.md`、CHANGELOG、HANDOFF。
6. 提交到 `claude/dreamy-poincare-8dc8e5`（或新开分支），推送，并用 `git ls-remote` 核对远端提交号。

### 等创始人决定的事

- 第十三节 Y1 到 Y9 拍板以后，照第四节流程实施相主扶山。实施次序见 13.3 末尾。
  - 新文件 `server/xiangzhu.ts`。
  - 「我家」资料卡：生日只存在设备上，接口只传干支和坐山。
  - 升 1.15.0，重做基线。
- 1.14.0 是否合进主线。
