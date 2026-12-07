# 续做提示：起名推算 ＋ 界面 ＋ iOS 与网页上架（2026-12-07 晚更新）

## 分工

- **另一个账户**（下面整段贴过去）：起名的书与「起名」推算工具、界面（尤其手机布局）、iOS App 与网页上架。
- **本账户**（搭建会话，分支 `claude/dreamy-poincare-8dc8e5`）：usage 恢复后回来，先读 `docs/HANDOFF.md` 第 0 节和 `git log`，看另一个账户改了什么，再接着做。

下面「---」线以下，整段贴给另一个账户。

---

你在问卦•黄历仓库 `turnupmason/Wengua_Huangli` 里继续开发。一律用中文回复创始人（也就是用户本人）。

## 一、开始前

1. 本机检出在 `D:\Wengua_Huangli`，但它的本地分支停在旧提交，**不要在那里直接改**。先 `git fetch origin`，从 `origin/claude/huangli-bootstrap`（主线，现为 `5560851`）新开 worktree 和分支。
   - 每件事开一个分支：`claude/qiming`（起名）、`claude/mobile-ui`（界面）、`claude/ios-shell`（iOS 壳）。
   - 也可以并成一个分支，但提交要分开写清楚。
2. 必读：
   - 仓库的 `CLAUDE.md`：第一节仓库边界、第四节改规则流程、第四之二节古籍规矩、第七节数据安全；
   - `docs/HANDOFF.md` 第 0 节：最新状态；
   - `docs/RELEASE.md`：上架清单 R1–R10；
   - `docs/site/INTEGRATION.md`：网页版怎么部署。
3. `cd apps/huangli && npm install && npx vitest run`，应为 608 passed、1 skipped；`npm run build:site` 应能通过。

## 二、必须知道的现状

- **线上**：网页版 `https://wengualabs.com/huangli/app/` 已上线。
  - 主线 `claude/huangli-bootstrap` 一推送，Cloudflare 就自动构建、部署 Worker `wengua-huangli`。
  - 构建命令是 `npm run build:site`，最后一步 `scripts/build-kb.ts` 会把典籍资料算好，放进 `dist/kb/`。
  - **推主线 = 上线**，推之前务必跑完测试和构建。
  - Cloudflare 已升级 Workers Paid。
- **官网介绍页** `/huangli` 在另一个仓库 `turnupmason/Wengua_Meihua`，由另一个会话维护。46 部的介绍页在那边的分支 `site/huangli-46`。**本仓库会话一律不推那个仓库。**
- **规则集** `yuxiaji-compat@1.18.0`：
  - 选日子为七部书六票合看；
  - 填了「我家」后加相主扶山；
  - 十二时辰为四家合看。
  - 改任何吉凶判定都要创始人逐条拍板，并照 CLAUDE.md 第四节升版本、重做基线。
- **频道**：今日、选日子、出日课、典籍、推算。
  - 推算现有五个工具：八字合婚、解梦、古书论日、房子坐向配日子、古书论年。
  - 工具定义在 `apps/huangli/src/ui/dianji/DianjiView.tsx` 的 `TOOLS`，实现在 `src/ui/dianji/Tools.tsx`，路由是 `#/tuisuan/<id>`。
- **账号与会员**：
  - 已能登录，网页用 Stripe 沙盒验证过会员开通。
  - 正式环境不认沙盒购买；3 天试用还没在后台设（见 RELEASE R9）。
  - 「大字」已按创始人要求删掉，不要加回来。

## 三、创始人定过的界面口径（不能违反）

- App 页面、打印、分享里**不出现内部用语**：
  - 规则集名称或版本号；
  - 「两书合算一票」「共六票」「等级降一等」「不宜用」这类计算话；
  - 书页页码、审定标记、「底本待核」、内部文件路径；
  - 「坤山艮向」一类术语：一律说白话，例如「大门朝东北」。
- 面向新手：每个表格、每个工具都要有白话说明，说清是什么、怎么用。
- 只做跟黄历相关的功能。
  - 八字排盘、六壬起课、奇门起局留给以后的单独软件，不要加回来。
  - 八字合婚、解梦要保留。
- 古籍里查不到依据的，不做。例如「日课补用神」，古籍择日只看生年，所以不做。

## 四、任务 1：起名

### 1a. 整理起名的书

文件在创始人本机，一般在 `C:\Users\wtmas\Desktop\Huangli\`，先向创始人确认。书文件不进 Git，也**不要自行上网搜书**。已知有：

- 五行起名详解
- 姓名判断术批判
- 宝宝起名实用宝典
- 易经与起名
- 起名指南

可能还有第六本，以实际文件为准。

1. **台账与登记**：
   - 台账编号从 **B092** 起顺排（先 `grep B09 docs/sources/BOOKS.md` 确认没被占用）。
   - 在 `docs/sources/AUDIT.md` 加「第八批」表，列文件名、页数、有无文字层、sha256、性质、进度。
   - 在 `docs/sources/BOOKS.md` 登记。
2. **扫描本**：用 pymupdf 渲染成图放草稿区，不进仓库；渲染脚本放 `docs/sources/scripts/Bxxx-*/`，要入库。
3. **版权**：这批多为现代著作，有版权。用自己的话整理，原文只引短句；字库表的说明文字不要照抄。
4. **每本要交**（「任何知识点都不能落下」）：
   - 盘点 `docs/sources/books/Bxxx.md`，精确到页；
   - 知识库 `docs/knowledge/qiming/Bxxx-书名.md`：每个方法写成能编程的步骤，写清输入、计算、输出；开头写来源、编号、「AI 录入整理；创始人 2026-12-06 授权默认审定」；
   - 机读表 `docs/sources/data/Bxxx-*.json`，带自检：字五行、笔画（注明按康熙字典还是简体）、三才五格与 81 数、生肖字根、喜用神取法、音韵、不宜用字；
   - 复刻脚本，一律入库。
5. **结论** `docs/sources/books/第八批-结论.md`，逐条回答，每条带书名和页码：
   - 用户要填什么；
   - 有哪些起名方法，各书怎么评分、有什么分歧（《姓名判断术批判》批的是什么，要照实写）；
   - 哪些能编程、哪些只能提示；
   - 字五行、笔画以哪本书为准，各书的差异；
   - 用完整八字取喜用神，和「八字以后单独做软件」的决定冲不冲突，列出来请创始人定；
   - 建议的最小可用版本。

### 1b. 做「起名」推算工具（创始人看过结论、拍板以后）

- 加进 `TOOLS`，id 用 `qiming`，路由 `#/tuisuan/qiming`。
- 照现有工具的写法：
  - 纯前端计算，不上传；
  - 每一步写明出自哪本书；
  - 结果可以「反推」，例如给一个名字，算它的五格、五行。
- 数据表若要给 Worker 读：放 `docs/sources/data/`，让 `build-kb.ts` 的数据清单收进来，形如 `sources/data/B\d{3}*.json`，书目要在 `src/domain/dianjiBooks.ts` 登记。前端用 `fetchDianjiData(路径)` 读。
- 会员口径和现有工具一致：`dianjiAllowed('tools')`。
- 典籍频道收这几本书：`src/domain/dianjiBooks.ts`，再加 `docs/dianji/Bxxx.md` 白话讲解。
- 官网介绍页的书目和工具数字会变：在 `docs/site/INTEGRATION.md` 第 6 节记下新数字，交给官网会话改，本仓库不推官网仓库。

## 五、任务 2：界面，特别是手机

- 现在的布局按电脑设计，手机上看着别扭，要专门做手机版。
- 已修过的只有横向溢出：320–680 宽都不再出现横向滚动。修法见 `src/app.css`、`src/almanac.css` 的 `max-width: 400px`、`480px`、`359px` 几段。
- 要做的：
  - 手机上的频道导航，五个频道加登录；建议底部标签栏；
  - 选日子页的事项按钮区占屏太多；
  - 日历和撕页的排布；
  - 「我家」卡；
  - 推算和典籍的阅读排版。
- 验证：
  - 开发服务器：`HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180`；
  - 浏览器在 375、390、412 宽和桌面各看一遍；
  - `node e2e/flow.cjs`、`node e2e/pro.cjs` 要能跑通；纳采接订婚以后脚本改过，但还没重跑。
- 不改吉凶判定，只改界面。

## 六、任务 3：上架（iOS 与网页）

- 照 `docs/RELEASE.md` 的 R5–R9。
- iOS 用 Capacitor 包现有网页（R8）：`npx cap add ios`，`appId` 建议 `com.wengualabs.huangli`，名称「问卦•黄历」。
  - **需要 Mac 和 Xcode**；没有就先把能在 Windows 上做的配置写好，并在记录里写明。
- 要逐项核对：
  - 登录回调；
  - Keychain；
  - Sign in with Apple；
  - App 内购，经 RevenueCat：`huangli.member.monthly` $14.99、`huangli.member.yearly` $69.99，各 3 天试用，权益 `huangli_member`（D-0007、D-0009）；
  - 恢复购买；
  - 隐私说明。
- App 里不提梅花易数（D-0005 口径）。
- Apple Developer 后台、App Store Connect、RevenueCat 后台的操作，由创始人本人做。
  - 你只写清楚步骤和要填的值；
  - 密钥、密码不进仓库；
  - 不替创始人点同意条款、不付款。
- 网页上架：网页版已上线。剩下的是：
  - 3 天试用在 RevenueCat 设好；
  - 正式账号实测开通；
  - 典籍全文、检索、解梦、坐向配日子用会员账号在线上实测。目前只在本机模拟验证过。

## 七、记录（很重要：本账户回来要能直接接着做）

每完成一项可验收的改动，都要：

1. 写一个清楚的提交：说明行为怎么变了、用什么命令验证、结果如何。
2. 同批更新 `CHANGELOG.md`。
3. 更新 `docs/HANDOFF.md` 第 0 节：
   - 「另一个账户做了什么」，写分支、提交号、状态；
   - 「没做完、卡在哪」；
   - 「等创始人决定的事」。
4. 上架进度写进 `docs/RELEASE.md` 对应的行，写日期、谁做的、结果。
5. 推送自己的分支，用 `git ls-remote` 核对远端提交号。**合进主线就是上线**，只在创始人说「合进主线」以后才合；合完跑测试和构建，推送后在线上复测。
