# 交接：古籍统一标准补齐 ＋ 规则集 1.30.0／1.31.0（2026-12-14，换账号接着做）

你在问卦•黄历仓库（`D:\Wengua_Huangli`，GitHub `turnupmason/Wengua_Huangli`）工作。先读仓库根 `CLAUDE.md` 和 `docs/HANDOFF.md`。所有回复用中文。

## 在 Mac 上接手（另一账号）
- 书：创始人从 Windows 拷来文件夹「给Mac的古籍」（1.6G），里面三样：
  - `Huangli/`＝Windows 的 `C:\Users\wtmas\Desktop\Huangli\`（`Recorded/` 65 个交付文件＋根目录 3 个：周公解梦.docx、汇刊本增补选择通书玉匣记、汇刊本子平真诠）；
  - `Downloads里的书/`＝本文与各分支盘点里提到的 `C:\Users\wtmas\Downloads\…` 的 30 个文件（同名）；
  - `b6-scratch/`＝第六批的草稿成果（B087 阐微本 OCR 513 页、align.json 等；GUJI-STATUS-b6.md 里写的「共享笔记目录 b6-scratch/」就是它）。
  文中所有 Windows 路径按上面对应换成 Mac 上的位置（先问创始人拷到了哪）。书文件仍不进 Git。
- 代码：`git clone https://github.com/turnupmason/Wengua_Huangli.git`（或已有仓库 `git fetch origin`），各分支 `git worktree add ../wh-<名> origin/<分支>` 后在本地建同名分支接着提交。下文的 `.claude\worktrees\…` 是 Windows 上的工作树，Mac 上不存在，按分支名找即可。
- 环境：Node ≥ 20（`cd apps/huangli && npm install`）；Python 3 装 `pip3 install pymupdf python-docx`，用 `python3 -X utf8` 跑脚本。
- 做完把这些分支推回 GitHub（`git push origin <分支>`，只推开发分支，**不碰主线**），告诉创始人，原会话在 Windows 上 fetch 后合并。

## 铁规矩
- **只在下面列的分支上提交；这些开发分支可推回 GitHub，主线 `claude/huangli-bootstrap` 绝不推、不合并任何分支。** 做完后由创始人回原会话说一声，原会话统一合并、回归、合进主线 `claude/huangli-bootstrap`（一推就自动部署线上）。
- 提交用 `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`，说明末尾一行 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 书文件不进 Git；不上网搜书。App 页面、打印、分享不出现规则集名、版本、内部路径、校记、●◎○□、审定标记。
- 改等级、改判定必须有创始人裁决（CLAUDE.md 第四节）；新候选先汇总成选择题请创始人拍板，定了才改软件。
- python 读 PDF 用 `python -X utf8 -P -E`（pymupdf 装在用户目录，不能用 `-I`）。

## 一、古籍：52 部已收书＋新书，全部做到 `docs/sources/STANDARD.md` 十项（S1–S10）
创始人原话：「所有古籍都是一样最高标准顶尖一视同仁」「52本书按你说的做到极致完美才能停」；Downloads 里未登记的书「每本过一下，有新的知识或者查漏补缺的就算进去，没用的就不用」。
做法与只许写哪些文件：`docs/sources/BUQI-BRIEF.md`；差距表：`docs/sources/GAP-20261214.md`。每本书开一个子代理并行做，你逐本核是否真达标（覆盖脚本漏 0、每张表 json＋同名 .txt、自检跑过、疑误逐条有结论、候选写进 `docs/rules/candidates/<书号>-buqi.md`），不达标就补完。BOOKS.md、AUDIT.md、ZHENGLI.md 不改（每本盘点末尾写「BOOKS.md／AUDIT.md 应改为……」，原会话合并时统一改）。

**已达标、已提交（不用再做）**：B050 剋择讲义（s1、s2、yiwu 三部分）、B007 协纪、B078 永吉、B015 董公、B085 选择、B066 诹吉、B013 鳌头——都在分支 `claude/r14-merge`。

**要接着做的：**
1. 分支 `claude/r14-merge`（工作树 `D:\Wengua_Huangli\.claude\worktrees\r14-merge`）：提交 `497a1cb` 是中途停下的 WIP——**B011 象吉通书（含 Downloads 康熙刻本对勘）、B012 永宁通书（含 Downloads 精校本）、B014 选择求真（含 Downloads 竹林书局本）、B018 玉匣记（含创始人新收的桌面 `Huangli\增补四库未收方术汇刊 第1辑 增补选择通书玉匣记 一册_14398261.pdf`，用来核现行规则「底本待核」）、B079 臞仙肘后神枢（含 Downloads NLC 第 2 冊；另要对图改正 `B079-fangshen.json` 的山家火血、山家刀砧、隐伏血刃三项）**。每本对照 STANDARD 查缺项补完，在这个分支提交。各书原始要求见 `docs/sources/BUQI-BRIEF.md` 与本仓库 git log 里各书提交说明。
2. 第三至十批各在自己的分支／工作树（原会话已让它们停下，把进度写进分支里的 `docs/sources/GUJI-STATUS-bN.md`；没有这个文件就看分支 git log 和 `docs/sources/books/` 自己判断）：

| 批 | 分支 | 工作树 | 书 |
|---|---|---|---|
| 3 | `claude/guji-b3-4d5f2c` | `.claude\worktrees\dreamy-poincare-8dc8e5` | B089 造命宗镜集、B091 铅弹子（含 Downloads 458 页本）、B008 星历考原（含 NLC 第 3 冊）、Downloads《三台便览通书正宗》过目 |
| 4 | `claude/guji-b4-dab42b` | `.claude\worktrees\exciting-goldstine-c37231` | B045 六壬大全（含 NLC 刻本）、B046、B047 奇门、B055 道门定制（含《元始上真众仙记》过目）、B043 禽星易见（含 NTUT 本） |
| 5 | `claude/guji-b5-0a982a` | `.claude\worktrees\elastic-einstein-a39729` | B033 七政推步、B031 开元占经（Downloads 648 页本补卷三十一以后）、B010、B029（已完）、B026；Downloads 四部总录天文编、武经总要、Astronomical-Algorithms、行星与天气 过目 |
| 6 | `claude/guji-b6-1a9160` | `.claude\worktrees\guji-b6-1a9160` | B049 地理正宗、B090 罗经解定、B087 滴天髓（含阐微）、B088 子平真诠（含创始人新收桌面汇刊本 180 页）、B082 玉管照神局；Downloads 地理五决 过目 |
| 7 | `claude/guji-b7-a3952a` | `.claude\worktrees\guji-b7-a3952a` | B080、B081、B083、B084、B086 |
| 8 | `claude/guji-b8-cf0724` | `.claude\worktrees\guji-b8-cf0724` | B051 素问、B052 千金（只作历史文献）、B056 宿曜经（含大正藏 T1299）、B044、B016；Downloads 遵生八笺 过目 |
| 9 | `claude/guji-b9-7d5212` | `.claude\worktrees\guji-b9-7d5212` | B069 乌兔经、B072 簠簋内传（含金乌玉兔集）、B020（已完）、B068、B064 |
| 10 | `claude/guji-b10-7745b6` | `.claude\worktrees\guji-b10-7745b6` | B092–B096 起名、B097（已完）、Downloads 解梦灵书与杂项（杂项已完） |

工作树都是 `D:\Wengua_Huangli\` 下的相对路径。在各自工作树里接着做、提交到各自分支。

3. 待创始人补的书（做不到就照记「无从核定」）：协纪「论补龙」全篇、「阴府」原文、日表 21 格——需四库本《钦定协纪辨方书》卷三十二至三十四，或 NLC 刻本后续冊。创始人另有三本四库术数类命理书（《玉照定真经》《星命溯源》《珞琭子赋注》）若放进 Recorded，归命理一并整理。

## 二、规则集 1.30.0（D-0026）——分支 `claude/r1300`（工作树 `D:\Wengua_Huangli\.claude\worktrees\agent-af9fe26b191b300ff`）
提交 `2a1aaac` 是中途停下的 WIP（可能编译不过）。裁决：`docs/decisions/0026-b050-buqi-gujibiaozhun.md`（规则部分第 1–6 条）；要做的逐条清单：本文件同目录下的 `docs/HANDOFF-20261214-r130-brief.md`（原派单全文）。完成标准：规则记录 `docs/rules/R-YXJ-1T0-*.md`、`RULESET.version` 升 1.30.0、`docs/rules/CHANGES.md` 1.30.0 节、`MAKE_BASELINE=1 npx vitest run tests/make-baseline.test.ts` 重做基线、`tests/rule-1300.test.ts`、`npx tsc --noEmit -p .`、全量 `npx vitest run`、`npm run build`、e2e（`node e2e/flow.cjs`、`node e2e/pro.cjs`、代码残留扫描，会员与免费各一遍，开发服务器用 5811／5812）全部通过。
注意：分支基于 `68701bb`，之后 `claude/r14-merge` 又有提交（古籍、银联、董公数据），与本分支不冲突的不用管，原会话合并。

## 三、1.30.0 之后（同在 `claude/r1300` 上接着做）
1. **B050 下册疑误补丁落库**：`docs/sources/scripts/B078-B050-B066-永吉剋择诹吉补录/B050-yiwu-apply.py`（六十女 16 格、二十四山 12 格、第六至九期 build 字面值；改后重生成 docs 与 `apps/huangli/server/data/` 两份；日子等级不变，提醒文字 7 处变——这是录入错误改正）。这个补丁在 `claude/r14-merge` 上，先把 `claude/r14-merge` 合进 `claude/r1300`（只这一次本地合并，供落库用）。
2. **B050 汇总**：把 s1.md、s2.md、yiwu.md 的结论并进 `docs/sources/books/B050.md`、知识库主文件 `docs/knowledge/zeri/B050-剋择讲义.md`（s1 录错 25 条、s2 录错 20 条、下册更正 4 处）、`B050-taishen.json` 乙酉条读法（据卯酉门读作碓磨门）。
3. **规则集 1.31.0（D-0027，`docs/decisions/0027-b050-shangce-caijue.md`）**：上册各事忌例整张照三级、纳采纳婿周堂最多降一等（安床周堂只提醒）、本命三杀回头贡杀照三级、箭刃维持降一等写两说、生年干支几条照三级、婚嫁十来条提醒（家庭版折叠，界面交另一账户）、裁寿衣入口等。候选原文：`docs/rules/candidates/B050-s1.md`、`B050-s2.md`。同样走 RULE_PROCESS 全套。
4. **其余书的规则候选**：`docs/rules/candidates/` 下 B007、B013、B015、B066、B078、B085 的 `-buqi.md`，以及各批做完后的新候选——汇总、去重，写成选择题（每题注明影响天数、推荐选项）请创始人在你的对话里拍板，记成 `docs/decisions/0028-*.md`，再做成 1.32.0。已知要紧的：协纪「造修仓库」别名误配（综合等级五年 57 天）、《鳌头》卷六 14 格忌栏衍文（年均约 6.7 天）、董公「不宜用事」两处算法不一、诹吉一票用校正后宜事、嫁娶不将日。

**进度（2026-12-14）**：第 1 条已做（`b178ba3e`）；第 2 条已做（`6045f90c`）；第 3 条已做成 1.31.0（本分支下一个提交，见 `docs/rules/CHANGES.md` 1.31.0 节；家庭版折叠界面未做，交界面账户）；第 4 条未做。

## 四、做完以后
- 每个分支最后提交一份 `docs/sources/GUJI-STATUS-<分支>.md` 或在 HANDOFF 写清：每本书 S1–S10 达标情况、规则集做到哪、测试结果、最后 SHA。
- 告诉创始人「做完了」，由他回原会话让原会话合并。
