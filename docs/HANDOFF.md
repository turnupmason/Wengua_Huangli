# 交接（HANDOFF）

## 2026-12-30 · 官网盲审第一至第十二轮（分支 claude/r11-he；规则集不变 1.41.1）

- **创始人要求**：官网每一页都要满分、把卖点讲清，AI 盲审过了才算。做法：审一轮、逐条核、真的全改，再换一批没看过的人审，直到没人列「必须改」「该改」。第一轮六份 7.6–8.1 分，第二轮五份 8.1–9.0，第三轮五份 8.3–9.1，第四轮见本节末。
- **黄历这边**改了什么见 CHANGELOG 同日一节。改介绍页文字后要跑：`MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts` → `scripts/build-intro-fonts.py`（现在只有标题一份字体）→ `scripts/build-ui-fonts.py`。
- **《董公》《臞仙》**：`duizhao-720.json` 的董公格多一项 `zd`（当天总断），没点名这件事时照写，不记票（D-0010 不变）；重建用 `docs/sources/data/duizhao_build.py`，两份 json 一起换。
- **发布**：`dist/intro/` 改由 `scripts/publish-intro.mjs` 出，去掉备注；网页里还有备注就报错停住。
- **本机跑整套**：四份一起跑、不限进程数会把内存吃满（Channel closed），用 `--maxWorkers=4` 两份两份跑。
- **App Store Connect 里的描述草稿**还写 4 月 17 日搬家「《玉匣记》《诹吉便览》《历学会通》说宜」；没错，但和软件现在列的《协纪》不是同一个名字，送审前照 `docs/ios/APP_STORE.md` 换（简繁各一处）。
- **测试**：整套分四份跑，另有 10 条没过，都是页面文字改了测试没跟上，已改、重跑过；四份各有一次 `onTaskUpdate` 超时，是机器忙。
- **第四轮**（8.3–8.6 分）改完：各页「每月哪天」统一取 `teaserOf(..., 'month').lead ?? best`，新写页面照用，别再取 `best`；公司站首页加了八部书一段（`WebWelcome.tsx` 的 `TOMES`，和介绍页第三步同一天同一组章，一处改两处都改）。
- **第五轮**（8.0–9.0 分）改完：定日子只在 `server/zeri.ts` 的 `answerOf`；快照多一项 `ans`，改它的格式要连 `scripts/build-topics.ts` 和 `worker/topics.ts` 的 `?v=` 一起改。介绍页首屏、海外提示问 `teaser?scope=year`，别再逐月自己挑日子。App 和服务端要一起发（《剋择讲义》小忌的字样两边都有）。
- **第六轮**（8.7–9.2 分）改完。试看机 `_web2.ts`（未入库）要套 `server/typeset.ts`，不然会把线上没有的断行当毛病。
- **第七轮**（7.4–8.4 分）改完，接着请第八轮。`booksSay.ts` 的 `BookRow.also`：八部书里另有一条点名说不宜的（只提醒、不记票），由提醒那句认出来；新写这类提醒照「《书名》说不宜某某」的写法，才认得。服务端排版会给词包 `span.w`，页内脚本别用 `querySelector('span')` 取位置。
- **第八轮**（8.6–9.2 分，五位都说能上线）改完，接着请第九轮。扫墓「忌祭祀」、设斋「不宜建醮」、外出经商「忌出行」算不算票，会动等级，留给创始人定，页面只写明并另给一天（`zeriMonth.ts` 的 `cleanAlt`）。
- **第九轮**（8.6–9.0 分，五位都说能上线）改完，接着请第十轮。预告多一项 `qmt`（介意清明时另给那天的等级），App 不用它。婚嫁按月页多一格 `Main.mid`（生肖表＋八部书），电脑上左右两栏各自往下排（`.two.qu`）。目录页搜索词前面带 `~` 的，是顺带指过来的事，排在正主后面。只把字放大到 200%（不是整页放大）时手机顶栏会挤，没改。
- **第十轮**（8.5–9.1 分，都说能上线）改完，接着请第十一轮。安葬类「复日」（按通行排法，1 月 9 日、29 日、2 月 20 日）规则集未用，见 R-YXJ-180-001「待核」，页面没提。
- **第十一轮**（8.7–9.3 分，都说能上线）改完。留着没动：清明交节写 8:18（历法库比公开节气表多几秒，四舍五入多一分，和 App 一致）；修坟改葬逢虚宿等只提醒，安葬、附葬才降一等（D-0028 Q40）。
- **第十二轮**（8.9–9.5 分，五位都没有「必须改」）「该改」的全部改完、逐条复查过。官网盲审到此收尾。
- **等创始人定**：买房要不要计《协纪》「立券交易」一票（ZHENGLI 十八）；《协纪》月表要不要整本对四库书影；官网其余页（Wengua_Meihua）合并要点头。

## 2026-12-29 深夜 · 介绍页两处（分支 claude/r11-he；App 代码、规则集不变）

- 二十一项推算去框、对齐，推算第二、三步讲清《玉匣记》只是举例；典籍一节写出稀见底本和五百多万字。改了什么见 CHANGELOG 同日一节；App 只换了字体文件。
- **手上不全的八部**：《开元占经》缺卷三十一至六十九；《三台通书》只第一册；《地理五诀》只后四卷；《地理正宗》《簠簋内传》只上册；《遵生八笺》只两册；《武经总要》是残册；《臞仙肘后神枢》是残本。另：《象吉通书》卷八以后只有 Word 本，没逐页对过。创始人若有全本，补齐后再改介绍页。
- **黄历这边已上线**（2026-12-30）：[PR #81](https://github.com/turnupmason/Wengua_Huangli/pull/81)，合并提交 fdf3c21b；线上核过 6 页、纽约时区、点进黄历的落点。
- **等创始人点头**：官网 [Wengua_Meihua PR #31](https://github.com/turnupmason/Wengua_Meihua/pull/31)（首页、关于、梅花页、帮助、隐私、条款、404，含 PR #30 的全部内容），合并就上线；合并后关掉 #30，核 `/`、`/about`、`/meihua`、`/og-meihua.png`、`/app`。那边的 `validate` 检查从 12-17 起在主线上就不过（找宠物断语缺审读记录），与此无关。

## 2026-12-29 深夜 · 送审图逐张改、iPhone 不登录也能开通（分支 claude/visual-audit，上一提交 9a5e25b8；规则集不变 1.41.1）

- **创始人要求**「送审图百分百完美才可以，所有事情做到极致」。改了什么见 CHANGELOG 同日「送审图逐张改」一节；**没上线、没传新构建、没送审**，都要创始人点头。
- **不登录也能开通**：只在 App 里。付款、恢复那一刻才建 Supabase 匿名身份；登录后 `store.carry` 把会员带过去。RevenueCat 后台「Handling multiple app user IDs」看过是 Transfer to new App User ID，沙盒测试权限是 Anybody，正合用；服务器不用改。没登录也能删（同一个 delete-account）。
- **送审图已换**：简繁各十张新图传到 App Store Connect（6.1／6.3 寸那格），刷新后逐张看过顺序和画面。原图是云端 run 52644204513。PR #77 等创始人同意合并；合并后再传构建 7。
- **测试**：代码 c08d241f 整套在云端跑过，10,599 条过，9 条跳过。
- **没核**：TestFlight 里真的不登录买一次、再登录带过去、换手机恢复，仿真里都是假的商店。
- **隐私政策**（在 Wengua_Meihua 仓库）建议补一句：没登录就开通，会有一个不带邮箱的匿名标识。
- **商店图重拍**：GitHub 的 Mac 排不上时，15 分钟没人接就整趟作废，日志里一步都没有；`gh run rerun <run 号>` 再排就行。

## 2026-12-29 夜 · 送审前核对（分支 claude/visual-audit，上一提交 150a1f83；规则集不变 1.41.1，App 代码没动）

- **App Store Connect 已存草稿，没有送审**：简体、繁体、英文的名称、副标题、描述、关键词、推广文本、网址、版权；分类「生活」＋「参考」；简繁各十张图（必填的是 6.1／6.3 寸，用 `docs/ios/store/6.3/`），英文没有单独的图。
- **已核齐**：隐私已发布；协议、银行、税表有效；两个订阅 7 天试用、审核截图都在（价格表没点开看数）。
- **还空着**：审核登录账号、联系人（填了这两样，审核说明才存得住，正文在 `docs/ios/APP_STORE.md`）；构建没选；价格、上架地区、年龄分级、内容版权没填；订阅要和 1.0 一起加进送审。
- **等创始人定**：大陆要不要上（要安全评估、AIGC 声明）；典籍里 9 部当代著作的版权声明。
- **没核**：TestFlight 里真买一次、恢复购买、管理订阅；锁屏通知、小组件过零点、打印、读屏。
- **检查**：App 仿真 41 屏，会员、免费、深色、375 宽超大字四种都过；流程检查 3 条报错是脚本没跟上 Google 登录和深浅色设置，改后过。

## 2026-12-29 晚 · 创始人试 TestFlight 后的四件（分支 claude/visual-audit，上一提交 f085469e；规则集不变 1.41.1）

- **改了什么**见 CHANGELOG 同日「创始人试 TestFlight 后」一节。月历、单日接口变快只要服务器上线就生效；Google 登录、深浅色、小组件小样要装新构建才有，而且 Google 登录要服务器先上线（`/api/auth/google`、`/api/auth/back`）。
- **核过**：iPhone 17（iOS 27）模拟器里，手机浅色、App 选深色，状态栏跟着变，关掉重开一开始就是深色；小组件小样点进去落在「放到桌面和锁屏」；Google 登录小窗弹得出、Google 页打得开、点叉退出不报错。`npm run build:site` 过（退出码 0，`kb/months.json` 27 个月，静态月份仍 13 个；这一趟是在加存储键登记、小样留白之前的代码上跑的）。
- **已上线**（创始人 2026-12-29 同意，PR #73，主线 b2fe2ad6，15:35 换新）；TestFlight 构建 6 已上传（15:24）。上线前后同一条接口：换月 13 秒 → 0.5–0.7 秒，看一天 2.7 秒 → 0.4 秒。两年以外的月份头一次仍要 11 秒左右，算过存好后 0.1–0.4 秒。Google 登录的 `/api/auth/google`、`/api/auth/back` 线上跳转都对。
- **云端整套**：今日页 H-27 偶发 `callHead is not a function`，是 vitest 并发加载互相引用的模块给出半份，改前的代码也会；测试开头先载好 homePlan，连跑 8 遍过。
- **Google 真登录**：创始人 2026-12-29 16:03 用构建 6 报「登录未完成」，当天 17:58 前再试说「已经好了」。**那时线上还是旧版**，所以不是改动治好的，头一次为什么没成仍不知道。随后上线的 PR #74（主线 1f068a91）修了一处必错的（回来的网址末尾带「#」会粘在登录码上，见 CHANGELOG），可能是它，没证实。再出现就看 Supabase 的 Auth 日志（要创始人登录）和 Worker 日志里的 `google-back`。
- **后续**：Google 登录页上写的是「继续前往 yjrldt….supabase.co」，要显示「问卦」得在 Google 后台改品牌并过审，网页版也一样。

## 2026-12-29 · 收尾：以前记着「以后再改」的几条（分支 claude/r11-he，PR #72，合并 c34cca39；规则集不变 1.41.1，判定、免费范围、价格都不变）

- **改了什么**见 CHANGELOG 2026-12-29 一节：上牌、过户只荐上班日；过世的日子可填农历；等级变了那张卡不晚到；没填资料的人问「往后哪天最好」的答案存边缘缓存；长按页头不弹「拷贝」。
- **公共答案的缓存**（`worker/index.ts` 的 `isCommonAsk`）：请求里只许有事项、日子、钟点、时区、哪里的假日；`answerTeaser`、`answerOften` 新加参数的，若和个人有关就别放进那张名单（不在名单上就现算、不存）。键带部署编号（`wrangler.jsonc` 的 `version_metadata`）和世界时日期，换版、过零点就重算。
- **先摆的第一屏**只给手指点的窄屏（`scripts/first-hint.js`）：电脑缩窄的窗口少一颗「罗盘」，字对不上要等满 8 秒兜底。
- **「存到账号」**：创始人用测试账号在两台设备上走过，「都可以」。
- **和「试 TestFlight 后」那批合在一起再核**（代码 54c055f7）：整套 10,599 条，43 条头一遍没过，都是机器忙超时；那 18 份单独重跑只剩一条，是测试把日子写死、到点了，已改。iPhone 17 模拟器：App 209 屏、网页超大字 374 屏，字没有切掉、压住；典籍跳转、客户单折行那几处标红，一处是云端慢，几处是特意折的（见 docs/ui/R11-jiemian-qingdan.md 第八节）。
- **拨钟再跑**：把钟拨到 2027-02-20 跑整套，10,599 条只有 6 条没过，都是测试写死的日子过去了，已定住；软件没有「到了那天才坏」的。
- **商店配图**：20 张重拍好在 `docs/ios/store/`，要创始人传到 App Store Connect（或同意由会话传）。
- **已上线**（创始人 2026-12-29 点头）：官网 [Wengua_Meihua PR #29](https://github.com/turnupmason/Wengua_Meihua/pull/29)（首页头一句断行、网页标题），合并 0fe0f67，线上 5 种宽度核过。
- **结果**：整套测试 10,587 条，9 条头一遍没过，都是机器忙超时，那六份单独重跑全过。iPhone 17 模拟器真 Safari「标准」209 屏看过，没有切字、错位。
- **打 App 包**：购买用的公开密钥已填进 `.env.app`（PR #71 那边做的）；以后万一漏了，`npm run build:app` 会提醒「这个包里买不了会员」。

## 2026-12-29 · 上 TestFlight 前最后一遍（分支 claude/visual-audit，上一提交 95a2089c，已合主线 d19c66c9；规则集不变 1.41.1，判定、价格都不变）

- **改了四处**（细的见 CHANGELOG）：忌栏那句在 iOS 27 上被卡片切掉；海外过年安排那几行误套小按钮；日课单说明贴着勾选框；加小组件的步骤认得 iOS 27 左上角的小刷子。
- **iOS 27 的毛病记一笔**：按内容定宽的盒子（`display:flex` 竖排＋`align-items:flex-start` 这类）里，既有 `white-space:nowrap` 又有 `inline-block` 时，iOS 27.0 把最小宽度算大，字撑出卡片。iOS 26 和电脑上的 WebKit 都看不出，要在 iOS 27 模拟器里量；给里面那层写 `max-width:100%` 就好。`e2e/box-out.cjs` 专门量这个，iPhone 逐屏走（`e2e/safari`）时一起量。
- **怎么查的**：iPhone 17（iOS 27.0）模拟器的真 Safari 逐屏 268 屏；今日页填了资料的 100 天、没填的 60 天、超大字 60 天，字都没有伸出卡片；App 装进模拟器亲手点过今日、选日子搜索、日课单、会员页、登录页、典籍、推算、我的、加小组件并点开。逐屏走时模拟器是纽约时区，脚本里写死「12月24日」的几条会报没过，页面写 23 日是对的。
- **云端走查的两项红都不是软件毛病**：「没有打字的格子」是新机第一次出键盘时系统那张提示挡着；「找不到添加小组件」是 iOS 27 把「编辑」换成了小刷子。检查脚本还没跟着改。
- **整套测试**：在云端拆开跑。头一遍典籍「犯太岁怎么化解」「今天冲什么」两条没过，查出是测试工具在查找那一包下载完之前就拍了页面，真页面 0.3–1 秒就出答案；`tests/one-voice/kit.tsx` 先取好那一包后过。另有几份条目全过、但测试程序自己报 `Timeout calling "onTaskUpdate"` 而标红，那是机器慢，不是没过。
- **两个后台填好的**（创始人登录、授权，本会话操作）：
  - App Store Connect：包月、包年两个订阅补齐了 175 个地区、中文名和说明、新用户免费 1 周（12-29 起）、审核截图，状态都是 Prepare for Submission；订阅组中文名「黄历会员」。App 隐私填好六项（邮箱、姓名、用户 ID、购买历史、其他用户内容、其他数据；都是「App 功能、关联身份、不追踪」）和政策网址，**已发布**（创始人 12-29 同意）。
  - RevenueCat：新建黄历的 App Store 应用（`app8e15ea9fc2`），两个商品挂到 `Huangli_Member`，Offering `Huangli` 的包年、包月各接上，公开 key 填进 `.env.app`；用这把 key 查过，两个套餐都取得到。梅花易数的应用、权益没动。
  - 订阅组里包月排第 1 级、包年第 2 级：包月换包年要等到期才换，想当场换就把包年拖到第 1 级。
- **创始人 12-29「一起办」**：合并上线、传 TestFlight、出口合规、发布隐私申报四件都同意，已办：
  - PR #71 合主线（`3e150180`）。云端整套（run 52582812485，代码 47ab2b82）20 份 10577 条过、9 条跳过、没有没过的；其中几份标红都是测试程序自己超时。
  - 出口合规写进 `Info.plist`（`ITSAppUsesNonExemptEncryption` = false），以后不用再答；旧构建 1–3 没答，不用管。
  - App Group `group.com.wengualabs.huangli` 在苹果开发者后台手动新建，挂到 App 和小组件两个标识。命令行打包只会自动建小组件标识、打开能力，组不会自己建，缺它就报描述文件对不上。
  - 合并时主线刚好先进了 PR #72，合在一起的主线（`3e150180`）又在云端整套跑了一遍（run 52586840286）：10588 条过、9 条跳过、没有没过的。线上已换新版，今日、选日子打开正常。
  - 1.0（构建 4）从 PR #71 的分支传，少了 #72；随后按主线补传**构建 5**，内容和网站一致，测这一版。两版都已处理好。建了内部测试组「内部测试」（自动分发），已邀请账号持有人（创始人 12-29 同意）。**没有提交审核**。
- **没核**：真 iPhone 上的沙盒购买、锁屏通知、小组件过零点、打印、读屏（罗盘已由创始人 2026-12-29 真机试过，可以）。

## 2026-12-28 · 随口问的话收尾，经 PR #64 合主线（分支 claude/r11-he，上一提交 7d65ce01；规则集不变 1.41.1，判定、免费范围、价格都不变）

- **创始人定**（D-0048）：随口说的句子认到这里为止，认不出就说「换种说法试试」；AI 先不接，等收益好了由创始人再提。以后随平常的更新慢慢补，不再一轮轮写新句子盲测。
- **这几天做了什么**（细的见 CHANGELOG 2026-12-27、12-28 各节）：
  - 选日子：日期、改口、两件事一起说、换说法都认得；没有的日子（4月31号）直说没有。
  - 解梦：整句都认得才给整句的解法，其余「你梦里有这几样」照书说，再问醒来的感觉。
  - 小六壬：拿不准先说这一宫的意思，再问「你盼的是？」。
  - 典籍：对得上才直接答，拿不准列三条「你想问的是不是」。问答表 `src/domain/mulu*.ts` 是白话，没有书证，用到才下（约 705 KB，不进首屏、不在后台预存）。
  - 求助：按身上正在发生什么定是哪张卡，整卡底下有「不是这个？」可以换。`tests/round71-butui.test.ts` 守着旧句子不退步，`ALL=1` 全跑。
- **改这几块的规矩**：求助的词一加，先跑 `ALL=1 npx vitest run tests/round71-butui.test.ts`。解梦首屏离上限只剩不到 1 KB（359.87／360），再加词先挪东西到后取的块。Node 比 Safari 宽松：`Date.parse('2026-04-31')` 在 Safari 是坏日子，判日子用 `almanacShared.ts` 的 `isDay`。
- **结果**：整套测试在 7d65ce01 上 10,609 过、0 没过，提醒组合 9 过。打包后的网页版第一屏纽约、上海两个时区都一样；页面检查（点按不挪位 1,056 下、返回、弹层、点字正中、断词）都过。iPhone 模拟器：标准和三套 App 拍的是 5292bb9e，免费、大屏、超大拍的是 b5df8071，都看过；深色网页版补拍的是 7d65ce01，也看过。手指点 App 全过；网页版、小组件每一项都至少过了一次，没过的几次是检查脚本认错或云端机器慢。真 iPhone 没测。
- **线上**：2026-12-29 02:51（UTC）上线（合并 da4d38ac）。线上只读核过：今日、选日子、推算、日课单、典籍、我的、登录、提醒页、解梦（含求助卡）、小六壬、日历订阅（几点说、节气也响、小年哪天）、分享短链和日期卡图、按事看吉日。头几次上线第一屏只画成三个时区：打包脚本盯着源文件，几个一起开超过云端机器的上限（ENOSPC），已在 `vite.config.ts` 关掉（PR #65–#68）。云端打包机看不到日志，画的情况看 `https://wengualabs.com/huangli/app/daily/first-log.txt`。以后上线看网页源码里 `first-…` 后面列了几个时区，应有 8 个（2026-12-29 05:33 UTC 起 8 个都有，慢机器上每个画 8 天左右，过了那几天没发新版就照旧等脚本）。Cloudflare 打包上限 20 分钟，慢机器整趟到过 18 分，往构建里加步骤前先量。
- **官网首页、隐私政策 2026-12-29 上线**（创始人看过样子后同意）：官网 [PR #26](https://github.com/turnupmason/Wengua_Meihua/pull/26)，合并提交 f30a2491，线上已核。「存到账号」放开以后，首页、帮助、条款里「只存在当前浏览器」「不随账号同步」几句也改了（官网 PR #27、#28，创始人同意，线上已核）。App 内购创始人已用真钱买过，可以买。密钥创始人已填，「存到账号」当天放开（PR #70，16:24 UTC 起线上 `/huangli/api/keep` 没登录回 401、不再回 off），创始人当天用测试账号在两台设备上走过，「都可以」。

## 2026-12-25 · 31 人重走 30 天、十八个组逐屏挑到满分（分支 claude/r11-he，上一提交 e7451304；规则集不变 1.41.1，判定不变；**未合主线、未上线**）

- **做了什么**：用的人看到什么变了，见 CHANGELOG 最上面一节；给界面账户的（按屏、按文件）见 `docs/ui/R11-jiemian-qingdan.md` 第七节；每屏改前改后在 `docs/ui/r11-清单/`；替创始人定的在 `docs/decisions/0047-tuisuan-dianji-dingduo.md` 第 115–263 条，都可逆。
- **结果**（合主线前填，没跑出来不许写数字）：
  - 整套测试（版本 28a3fa65，2026-12-26）：502 个文件、8,402 条全过；提醒的全部组合（remind-combos）另跑，9 条全过。
  - 改完以后 30 天重走：没到 8 分的都补走到 8 分，31 位每一位都过线；后面几遍的分数见 `docs/feedback/2026-12-26-30天重走/总表.md`。改之前那一次（版本 482a1cc0）31 位都走完了，过 8 分线的 9 位、没过的 22 位，见 `docs/feedback/2026-12-24-30天重走/问题总表.md`；这回怎么走见 `docs/feedback/30天走查工具/第十二批.md`。
  - iPhone 模拟器逐屏（`ios-walk.yml`）：见上面 2026-12-28 那一节。
- **公共规矩**（写新页面照这个，详细的在上面那份清单第七节）：
  - 圆角四档 4、10、12、16，圆的 999（D-0046 第七节）。
  - 带箭头的链接用 `withGo('…')`；字一律过 `tidy()`，书里的原文用 `tidyBook()`，用户填的用 `tidyUser()`。
  - 弹层开关用 `ui/layer.ts` 的 `pushLayer`、`popLayer`，别自己写浏览器历史。
  - 年份用 `domain/familyDays.ts` 的 `yearOf`、`dayOf`；定好的事叫什么用 `services/picked.ts` 的 `calledAs`；几点好、大事要不要另挑，取 `domain/goodHours.ts`、`domain/talk.ts` 现成的，页面不自己写。
  - 会过零点的地方用 `services/now.ts` 的 `useNow`；劝人热闹的话先问 `services/family.ts` 的 `mournYear`。
  - 罗盘、繁体宋体、分享图的样子都是用到才下载，别引进首屏。入口样式上限 204,800 字节，开工时量到 195,621。
  - 首屏脚本（分支 claude/f33-28）：各入口上限在 `tests/first-load.test.ts`，红了先看它写的「谁引进来的」。第一眼用不到的走 `late()`／`afterFirstView`；选日子要用的规则函数经 `ui/pickRules.ts` 晚到，新加的要在那里登记；第一眼要农历的用 `domain/lunarLite.ts`，不引 lunar-javascript。画完在后台取的走 `services/startup.ts` 的 `inTurn`（一块一块排队，点了别的页先让它），别直接 `import()`。
  - 先摆的第一屏（`scripts/first-draw.ts` 画，`services/first.ts` 换）：页面第一眼要问的接口，画的时候也要答得出，不然画的少一块、换的时候要等 8 秒兜底；第一眼看得见的样式放 `feel.css` 这类第一屏就取的文件。改完用 `e2e/first-screen.cjs` 逐页比，另抽查 `AT='America/New_York -05:00'`。
  - 小组件里用自带宋体的字一律走 `Serif.say(…)`（`ios/App/HuangliWidget/Almanac.swift`），不然中文手机上会截成「…」。
- **检查脚本怎么跑**：都在 `apps/huangli/e2e/`，先在 `apps/huangli` 起会员开发服务器（`HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180`），再 `node e2e/<脚本> http://127.0.0.1:5180`。有问题的列出来，多数同时退出码 1。脚本自己会几页一起开（`JOBS=` 改），**两个脚本不要同时跑**。2026-12-24 夜里起新加的：

  | 脚本 | 查什么 |
  |---|---|
  | `after-pick.cjs` | 定好以后那张卡：行距、方框对没对中、点一下自己挪没挪 |
  | `edges.cjs <地址> <方式>` | 极端情况逐屏：`net` 断网和坏答复、`store` 存满存坏、`rich` 名字很长事很多、`leak` 塞脚本和露隐私、`a11y` 标题层级和没名字的按钮、`wechat` 微信里 |
  | `fast-tap.cjs` | 手快连点：翻月、翻日子、日历上点两格、弹层里连点，对不对得上 |
  | `field-edge.cjs` | 输入框四条边画没画全、伸没伸出屏幕 |
  | `go-line.cjs` | 「›」底下有没有下划线 |
  | `link-left.cjs` | 链接折到行首，和左边线对没对齐 |
  | `layer-back.cjs` | 弹层开了再关，停没停在原处 |
  | `pick-stay.cjs` | 选日子页的按钮点前点后挪没挪 |
  | `pill-clear.cjs` | 「回到刚才」「撤回」压没压住字和按钮 |
  | `style-census.cjs` | 按钮、卡片、标签各有几种样子，只在一两屏出现的列出来 |
  | `tap-center.cjs` | 点字的正中，点到的是不是它自己 |
  | `css-order.cjs` | 逛过别的页再回来，这一页有没有变样（后下的样式串门） |
  | `today-lines.cjs` | 今日页一天一天换着看排版 |
  | `word-split.cjs` | 词从中间折开（`CHECK=1` 时大字有拆词就算没过） |

  旧的几样加长了：`load-shift.cjs` 加「先滑下去再等」（`ONLY=scroll`）；`back-restore.cjs` 每页走两遍；`tap-center.cjs`、`go-line.cjs`、`field-edge.cjs`、`word-split.cjs`、`style-census.cjs` 和原来的 `line-start.cjs`、`press-audit.cjs` 一样，加 `RESULTS=1` 就连推算结果页一起查。
- **苹果机器上的检查**（GitHub 的 Mac，真 iOS 模拟器）：`ios-walk.yml` 逐屏走，推到 `ios-walk/**` 分支八套全走，手动运行可以只走几套几屏，一次最多排三套；`ios-widget.yml` 看小组件和提醒；`ios-store.yml` 拍商店配图。本机先试走得通走不通用 `e2e/safari/local.cjs`。
- **合并时别丢东西**（这轮合并很多，核出来真丢过 4 处，都补了、都有测试）：
  1. 两边都加了的，两边都留；说法冲突的，照 D-0047 里那一条，没有就问。
  2. 每次合完，把两边各自新加的行拿出来，看合好的文件里还在不在；不在的一条一条判，是有意改掉的，还是丢了。没报冲突的文件也要看。
  3. 真丢的补回来，同时留一条测试。
  4. 旧测试红了，先看页面是不是丢了东西，再决定改不改断言；改了断言写明为什么。
  5. 介绍页 `site/huangli/index.html` 两边都改过的，合完重做繁体字表：`MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts`。换行符照原样，不然整份文件都算冲突。
- **还没核，要真 iPhone**（怎么走写在 `docs/ios/SIM-CHECK.md` 第四、五节，罗盘、Safari 打印也在里面）：罗盘和手机自带的指南针对着看准不准；内购用沙盒账号走一遍（出价格、开通、恢复购买、管理订阅）；通知在锁屏上怎么显示；小组件过零点换不换页；从手机日历点回来；Safari 自己的打印。真的读屏软件、真微信也没试。
- **还没做的**：商店配图要按最后的代码重拍（`node ../../docs/ios/store-shots.cjs shoot`，在 `apps/huangli` 下跑）；网很慢时第一次打开仍慢。
- **留给创始人的**：
  - 商店文案、配图点头（`docs/ios/APP_STORE.md`），审核用的账号密码自己填。
  - `.env.app` 的 `VITE_REVENUECAT_IOS_KEY` 还空着；锁不锁竖屏；`ITSAppUsesNonExemptEncryption` 写不写。
  - 官网仓库三处小毛病点不点头（`docs/site/INTEGRATION.md`「官网三处小毛病」），介绍页什么时候接。
  - 定在「大凶」那天再分享，图上只写「已定」和时辰，要不要加一句；在微信里记的资料要不要做成能带到浏览器去。
  - 典籍里《周公解梦》等书名，苹果审核时算不算露出没上架的推算。

## 2026-12-24 · 逐屏做到满分：排版根因、推算 20 项、典籍、日课单、官网、iPhone 版（分支 claude/r11-fix，上一提交 cb19807f；规则集不变 1.41.1；**未合主线、未上线**）

- 做了什么：见 CHANGELOG 最上面两节（2026-12-24、2026-12-24 晚）；替创始人定的事在 `docs/decisions/0047-tuisuan-dianji-dingduo.md`（第 54–88 条，都可逆）；给界面账户的清单在 `docs/ui/R11-jiemian-qingdan.md` 末尾。
- **排版的公共规矩**（新写页面照此，别各写各的）：
  - 文字一律过 `tidy()`／`tidyUser()`；带箭头的链接用 `withGo('…')`，别写成 `{tidy('…')}<span className="go"> ›</span>`（箭头会单独折到下一行）。2026-12-25 剩下的旧写法都换了，再写旧写法 `tests/round40-15-ting.test.tsx` 会红；只有七处例外（`.go-rows`、`.fm-daily`、首页财神那行，箭头钉在行的最右边，不会掉行），名单写在那条测试里。
  - 排版用的小 span（`.pq-l`、`.pq-r`、`.zw`、只带 `alm-nw` 的块）一律跟父元素：`redesign.css` 有防漏规则。新样式别再写「这一块里所有的 span」。
  - 「占满一行」写 `grid-column: 1 / span N`，不写 `1 / -1`（旁边有隐式列时只到显式列为止）。
  - 分享图折行只走 `domain/shareImage.ts` 的 `wrapRows`（按词、不多占行）；靠左的行用 `hang()` 让行首括号顶格。
- **检查脚本**（都在 `apps/huangli/e2e/`，本机 WebKit，只算预筛）：`typo-audit.cjs`（`CHECK=1`，字号、行距、按钮高等规矩）、`line-start.cjs`（行首括号、箭头落单、时辰名拆行；`RESULTS=1` 连推算结果页和日课单）、`span-leak.cjs`、`press-audit.cjs`、`result-audit.cjs`（结果页，2026-12-25 有 225 个）、`back-restore.cjs`、`contrast.cjs`、`load-shift.cjs`、`link-gap.cjs`、`today-fold.cjs`（`APP=1`、`HL_FIRSTDAY=1`）。App 构建在本机仿原生壳走：`app-serve.cjs`、`app-walk.cjs`、`app-flows.cjs`。**这些脚本一次只跑一个**，同时跑会超时成假失败。
- **App 内购**（2026-12-29 创始人用真钱买过，可以买，下面的沙盒一遍不用再走）：原来整条线卡死（见 CHANGELOG），已修，只在仿真和单元测试验过。**上架前必须用沙盒账号走：出价格 → 开通 → 恢复购买 → 管理订阅。**清单在 `docs/ios/SIM-CHECK.md` 第五节。
- 留给创始人的（没动）：`.env.app` 的 `VITE_REVENUECAT_IOS_KEY` 空着；锁不锁竖屏、`ITSAppUsesNonExemptEncryption`；典籍里《周公解梦》等书名在审核时算不算露出没上架的推算；官网介绍页接入原仓库（`docs/site/INTEGRATION.md`，hero 四张和公司首页共用、要一起带）。
- 首版带不带 iPad 已定：只上 iPhone（D-0047 第 170 条，工程文件里已改）。
- 没核：真机内购、通知、小组件、存图、分享。30 天验收当天 21:50 已走完 31 位；iPhone 模拟器的小组件检查、逐屏走后来都接上了，现状看上一节。

## 2026-12-23 · 第十四轮甲组：同一个问题只有一个答案（分支 claude/r14-t，上一提交 f5a42c05，已合入 claude/r11-fix b721b21e（乙、丙两组）；规则集不变 1.41.1）

- 做了什么：见 CHANGELOG 同名一节；口径见 `docs/decisions/0044-meitian-yiju.md` 末尾「追加」。
- **改「今天怎么样」只动这几处**：钟点 `src/domain/goodHours.ts`；那句话 `src/domain/talk.ts`（页面经 `src/ui/LeadSay.tsx`，提醒、小组件经 `src/services/remind.ts`）；说别的日子用 `src/domain/digest.ts` 的 `onDay`。别在页面里另拼一句。
- **「对你」一律用 `meBirth`**（拿手机的本人）；`leadBirth` 是大事的主事人，只给择日用。
- 验证：`tests/round14-one-answer.test.tsx`（约 5 分钟，十一种人各走 60 天）、`tests/round14-M4.test.ts`、`tests/round14-P4.test.tsx`、one-voice 四个文件。`round13-T-same` 的内容并进 `round14-one-answer`，旧文件已删。
- 没核：真机小组件与提醒（只在本机 WebKit 里看过假的通知和小组件数据）。

## 2026-12-22 · 第十轮 46 人重测的修正，加小组件、手机提醒、倒数（分支 claude/round11，上一提交 a0a905a0，含主线 572dbd78；规则集不变 1.41.1）

- 做了什么：见 CHANGELOG 最上面一节「第十轮 46 人重测」；267 条逐条结论与打分在 `docs/feedback/2026-12-21-第十轮-汇总.md` 第九节；替创始人定的事在 `docs/decisions/0038-round10-daiding.md`；给界面账户的清单在 `docs/ui/R11-jiemian-qingdan.md`。
- 验证：vitest 293 files / 4536 passed、1 skipped；build:site、build:app；e2e flow×2、share、pro、pro-templates、pick-cell-fit、red-long-addr、round9-jia、round9-dianji、today-fold、no-code-leak；主线的加载检查 sw-pick-timeout、pick-react-stage、pick-start-parallel、pick-quick-month、pick-handoff、startup、topic-month、pick-copy-parity（在本机正式包上跑）。
- **全量单元测试要一次跑完**：`npx vitest run --maxWorkers=20 --minWorkers=8`，约 3 分多钟。拆成四份同时跑会抢处理器，首屏挂载超时是假失败。
- **历法缓存** `src/domain/lunarCache.ts`：lunar-javascript 只记一个农历年，1 月、跨年的月份来回重算（一个月 4 秒多）；现在记 16 年，0.6 秒。新增用 `Solar`／`Lunar` 的文件要引它。
- **入口样式上限** `e2e/startup.cjs` 从 192 改为 200 KiB（线上旧版已 195）；这次清掉约 40 条没人用的样式。再加样式先看能不能删。
- **小组件与提醒**：推到 `ios-widget/r11` 就跑「iOS 小组件与提醒检查」。**提交 App Store 前创始人要做**：苹果开发者后台给 App 和小组件两个标识都开 App Groups（见 `docs/ios/IOS.md`）。
- 没核到：微信、iMessage 里的分享卡片（要真机）；锁屏小组件；真机上的提醒到点弹出。
- 没做：p11-2 要改规则（D-0024 第 26 条已裁决，不动）。

## 2026-12-22（续二十二）· 官网与 iOS 再逐页看一遍，已上线（PR #61，合并提交 20ae749c；规则集不变）

- 改了什么见 CHANGELOG「续二十二」。测试 4299 过、1 跳过。线上介绍页、今日、选日子、推算、解梦、日课单、典籍都打开看过，无报错。
- `<details>` 上写 `display: grid; gap` 在新版 Safari、Chrome 不起作用（内容另包了一层 `::details-content`），行距要写在子元素的外边距上。
- 自动检查在平板、电脑宽度报典籍书页「文字相叠」是误报：那是可滚动的目录框里看不见的部分。
- **待创始人**：同续二十一（免费版露不露「几部说宜、几部说忌」、发帖、商店上传）。

## 2026-12-22（续二十一）· 新用户走查，已上线（PR #57，合并提交 7cdd58ba，含第十轮 f1fe1134；规则集不变）

- **已上线并核对**：介绍页、今日、选日子（就定这天→今日页倒数）、推算、解梦、日课单、典籍在正式网站上都打开看过，无报错；推算卡片圆角正常。测试 4296 过、1 跳过；iPhone 17 模拟器里做七「加到日历」一次加 10 天，日期与前一晚 8 点提醒都对。
- 改了什么见 CHANGELOG「续二十一」。只改文字、展示、分享，没有动判定。
- 留给创始人定：①免费版要不要露出「几部说宜、几部说忌」当理由；②发帖稿 `docs/site/LAUNCH_POSTS.md` 由谁、何时发。（起名字补在前，第十轮已改。）
- 看版面要看正式包：开发环境和正式包的样式先后曾经不同，光看 5180 看不出来。`npx vite build --mode app` 后用静态服务打开比。
- App 一次加多天（`CalendarPlugin.addMany`）要系统日历的写入权限（Info.plist 两条说明）；下次提交 App Store 时，隐私问卷不用改（只写进用户自己的日历，不收集、不上传）。
- 没做：App Store、TestFlight 上传；真机与 VoiceOver 没核。
- iOS 编译：桌面 App 内置的编译工具会卡在 macOS「访问文稿文件夹」授权上，用终端 `xcodebuild … -derivedDataPath <目录>` 即可。

## 2026-12-22（续二十）· 上线后逐页检查（分支 claude/visual-audit，上一提交 7b750d7f；规则集不变）

- 续十九已合进主线并上线（合并提交 7b750d7f）。本轮改了什么见 CHANGELOG「续二十」。
- 中文段落别用 `text-wrap: balance / pretty`（Safari 会把字挤窄）；防孤字交给 `src/ui/tidy.tsx`。折叠箭头带左内边距时要配 `transform-origin`，不然转 90° 会偏。
- **待创始人**：同续十九（商店文案与上传、发帖、真机与 VoiceOver）。

## 2026-12-22 · 第十轮收尾（claude/round10，含主线 f6200f74；规则集不变）

- **已合进主线并上线**：[PR #58](https://github.com/turnupmason/Wengua_Huangli/pull/58)，合并提交 a24c6b7b；iPhone 17、17 Pro、17 Pro Max 模拟器都通过（各 36 项、80 张图，跑在 c9fd6936）。线上看过介绍页、今日、选日子、推算、日课单，无报错。之后介绍页预告改为只问当月（`teaser?scope=month`），点一件事更快出日子。
- 改了什么见 CHANGELOG「第十轮」。问题清单、打分、待创始人定的事都在 `docs/feedback/2026-12-21-第十轮-汇总.md`；给界面账户的说明在 `docs/ui/R10-jiemian-qingdan.md`。
- **日历**：`src/ui/AddToCalendar.tsx` 的 `deliverIcs`（选日子、做七、满月、初一十五共用）。App 内走 `CalendarPlugin`（`ios/App/App/AppleSignIn.swift`，EKEventEditViewController，不要日历权限）；iPhone Safari 走系统添加框；其余浏览器分享或下载。
- **介绍页重拍**：`docs/site/site-shots.cjs`、`docs/site/og-shot.cjs`（介绍页的图全在 `site-shots.cjs`；`docs/ios/store-shots.cjs` 只管 App Store 商店图）。改字后仍要重做繁体表与字体。
- **公司首页新版已上线**（创始人 2026-12-22 同意）：原仓库 [PR #25](https://github.com/turnupmason/Wengua_Meihua/pull/25)，合并提交 b44e0e17b；`/company` 跳到 `/about`。原仓库的 `validate` 检查在此之前就不过（梅花断语 hex-001 的审读记录过期），与官网无关，没有动。
- 仍未做：桌面小组件、每日提醒、访问统计、2027 按月专题页。TestFlight 仍不传。

## 2026-12-22（续十九）· 版面自动检查、介绍页首屏重做、App Store 文案与配图（分支 claude/visual-audit，上一提交 8048f66f；规则集不变）

- 改了什么见 CHANGELOG「续十九」。
- **版面检查**：`LINT=1 SHARD=1/12 node e2e/ui-shots.cjs <开发服务器> <输出目录> <设定>`，不出图，只写问题清单；12 份并行约一两分钟一种设定。
- **介绍页**合进主线即上线。改了首屏文字要依次跑：`MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts`、`python3 scripts/build-intro-fonts.py <Wengua_Meihua 的 apps/mobile/public/fonts>`（删掉旧的两个 woff2）。首屏「你要办什么事」走 `/huangli/app/api/almanac/teaser`，逐月问，最多四个月。
- 介绍页和商店配图里的日子（2027 年 4 月搬家、2026-12-24 今日）写死了；规则改了，介绍页用 `docs/site/site-shots.cjs`、商店图用 `docs/ios/store-shots.cjs shoot` 重拍，`tests/site-examples.test.ts`、`tests/round40-18.test.ts` 会提醒。
- **待创始人**：App Store 文案定稿与上传；发帖稿由本人发。TestFlight 仍先不传；真机与 VoiceOver 未复查。

## 2026-12-21 · 第九轮收尾（claude/r9-close，基于主线 3bb51e9a；规则集 1.41.0 → 1.41.1，只改名字）
- 创始人 2026-12-21：「应试赴考／考试面试」交 Claude 定，第十轮先不做，先把第九轮的问题都解决。
- 统一叫「考试面试」（1.41.1；基线换名后与 1.41.0 逐字相同；老叫法仍搜得到；`tests/r9-close.test.ts`）。
- 今日页大字号：手机特大字号常看满 5 件也挪到撕页后；超大字号提醒按钮去「还有」与「改我家 ›」并行；冲煞小链接点按区不再叠好时辰。WebKit 预筛常规四档 × 45 屏、重资料特大 24/24 全过，超大 22/24（「姐姐家」12/22 差 21px，记在 CHANGELOG）。
- 核过不改：长馆址竖排红单（新回归 `e2e/red-long-addr.cjs`）、解梦头条、交节时刻与时段写法、界面清单 3–8 项。
- 验证：vitest 261 files / 4163 passed、1 skipped；build；e2e flow×2、pro、pro-templates、share、no-code-leak×2、round9-jia、round9-dianji、red-long-addr、today-fold（超大）全过。iOS 模拟器检查见交接回复。
- 合入主线 6d2d7c00 后：**手机今日页点开「要办什么事？」整页横滚约 578px**（线上同样复现；设计复审把分类排成一行横滑后，今日主列是单列 grid 未限宽，被横滑行撑到 952px）——`.today-main, .today-side` 加 `grid-template-columns: minmax(0, 1fr)`；`e2e/round9-jia.cjs` 版式检查原就会查出，现 0 溢出。
- 官网介绍页 `site/huangli/index.html`「考试、面试」一行原写「都按「应试赴考」看」，改「升学、考证、求职都能看」，繁体字表重做（`MAKE_SITE_FANTI=1`）。
- 测试跟主线现行说法：`e2e/flow.cjs` 免费月历允许顶上预告说出的那一天盖章（设计复审 cbffe03b 起）；`e2e/round9-jia.cjs` 五处期望（「建议填」同行、「改我家›」、时辰格两行、时辰禁忌合句）；`e2e/today-fold.cjs` O-04 认「12月22日，冬至」。
- iOS 真 Safari（b12b2ff5）：常看满 5 件＋夫妻孕妇（couple5）12/22，「宜」第一行掉到底栏下 8–13px——主线设计复审 cbffe03b 把冲煞小字逐条另起一行、「改我家 ›」也独占一行，比原来高 66px。最后一条小字改行内、「改我家 ›」接在它句末（前面零高块状 ::before 断行，仍每条另起一行），省一行约 20px（本机 WebKit 669→649，底栏 653）。
- iOS 逐页「日课单-家用版」：17 Pro 两次停在日课单首页（慢启动静态首屏点了没反应）——`src/devFold.ts`（只在开发服务器）没进表单就隔 2 秒再点，最多 30 秒。

## 2026-12-21（续十八）· 全站逐屏截图审图后的修正（同分支 claude/visual-audit，上一提交 c74beb4f；规则集不变）

- 创始人 2026-12-21「合并上线，再逐张查，全部弄完。UI设计必须都满分」。改了什么见 CHANGELOG「续十八」。
- **逐屏截图**：`node e2e/ui-shots.cjs <开发服务器> <输出目录> <设定>`，设定 w375 | dark375 | big320 | fan375 | ipad768 | desk1280；`SHOT_ONLY=<页名正则>` 只截一部分；免费页用「端口 +1」的免费开发服务器。每页最多 40 屏（解梦停在第 40 屏是上限，不是截断）。
- **WebKit 断行根因**：`word-break: keep-all` 下中文标点后没有断行点，整句不可断，`overflow-wrap: anywhere` 就随处硬拆（行首「，」、怪拆词）。`tidy()` 现在在「，、。；：！？）」』》」后插 `<wbr>`；新写长句仍走 `tidy()` 就行。`span.tw` 对样式透明（`all: unset !important`），要改排版只能改它的父元素（例：折叠标题 `summary:has(> .tw:only-child)`）。
- 服务器「只有…能用：…这段时间里能用的只有…」那句前后说两遍时辰，**没改**：日课单客户单靠句尾「能用的只有(.+)$」取时辰，要改得两边一起改。
- 审图清单里没改的低优先级项（叫法细节、典籍表格样式、九宫格宽度等）留在本次会话草稿，未入库；宽屏选日子右栏是可单独滚动的固定栏，不是被裁。
- 仍未做：TestFlight 上传（创始人 12-21 说先不传）；真机与 VoiceOver 未复查。

## 2026-12-21（续十七）· 设计复审余下 6 条按创始人裁决改完；Chrome 标点叠字；线上会员逐页复查（同分支 claude/visual-audit，上一提交 585038f9；规则集不变）

- 创始人 2026-12-21 裁决 g1-9、g1-51、g2-48、g2-61、g4-35（推翻前几轮对应决定），g1-49 更正为已改；台账「部分改」清零。详见 CHANGELOG「续十七」、docs/review/design-2026-12-20/ledger-main.md。
- **家人叫法**：页面一律「我家」/「家里人」。服务器给 App 的逐时项内部标记仍是「你家：」（已上架 App 按它认，`server/shichen.ts`），客户端匹配也照旧认「你家：」，只在 `common.tsx` 的 markText 显示时换成「我家：」。新写说明别再写「你家」。
- **标点挤压分内核**：`.pq-r`/`.pq-l` 只在 `@supports not (text-spacing-trim: normal)`（WebKit）生效，`.pq-x`（收尾接开括号）一律生效——Chrome 只自己挤同向的一对。改这块要两个内核都量（Playwright webkit + chromium，看两字左缘距是否 0.5em）。
- **线上会员页复查法**：创始人在内置浏览器里自己登录内部号（不由 Claude 输密码），检查脚本贴进页面跑（页面 CSP 不让从本机加载），进度存 sessionStorage 防整页刷新丢结果。结果：144 页，空折叠 0、报错 0、撑宽 0。出远门一页 30 秒没等到结论是会员确认慢，单独复看正常。
- 行首开括号半格：按 clreq 属允许排法，不改（理由见 CHANGELOG）。
- 仍未做：TestFlight 上传（创始人 12-21 说先不传）。

## 2026-12-21（续十六）· iOS 壳内逐页逐折叠复查、标点挤压、知识稿标点复核（同分支 claude/visual-audit，上一提交 36e40f33；规则集不变）

- 创始人 2026-12-21「iOS 每页每个折叠也逐个点开查一遍，不完美的地方全部弄完」。改了什么见 CHANGELOG「续十六」。
- iOS 检查法：`e2e/ios-audit.cjs` 文件头写了四步（检查用构建 + 注入脚本的本地服务器 + 临时改 cap 生成的 capacitor.config.json 指过去 + 模拟器启动；跑完 `npm run ios:sync` 恢复）。推算工具、典籍各本的地址在 `e2e/ios-audit-routes.json`，入口变了要重收。
- 相邻全角标点：iOS 的 WebKit 不认 `halt`／`chws`／`text-spacing-trim`，改用 `tidy()`／`squeeze()` 包 `.pq-r`／`.pq-l` 负边距。不走 `tidy` 的新文字要自己套 `squeeze()`，否则又会空一字。行首开括号（一行以「（」「「」起头）左边的半格空白没处理：浏览器不告诉哪里折行，只能等 `text-spacing-trim` 普及。
- 知识稿「——」替换已分五组逐行复核（约 840 行改动），子代理报的拿不准处已逐条看过并处理。
- 仍待创始人定：设计复审台账部分改的 6 条（g1-9、g1-49、g1-51、g2-48、g2-61、g4-35，卡在前几轮裁决）；会员页截图仍缺测试账号。

## 2026-12-21（续十五）· 全站折叠复查与套话清理（同分支 claude/visual-audit，上一提交 50caccf3；规则集不变）

- 创始人 2026-12-21「所有折叠都点开查一遍，修完合并上线」。扫法：`e2e/fold-content.cjs` 四种组合（Chromium 1280 会员简体；WebKit 390 会员填「我家」；WebKit 390 免费繁体；Chromium 390 繁体填「我家」），80 件事 × 每月若干天、今日、推算 20 个工具（填好提交后再查）、日课单定稿、典籍全部书页；另跑 zeri-scan（专题页 118 页 0 处）、orphan-audit site（线上介绍页段尾孤字 10 处，已加不拆行）。
- 改了什么见 CHANGELOG「续十五」。典籍「——」是批量规则改的（脚本草稿在会话草稿区，未入库：只是一次性文字改写，不是复刻流程），知识稿只抽查。
- iOS：重建后在 iPhone 17 模拟器看了今日、选日子、推算、日课单、典籍五个标签首屏。
- 已知未解：全角标点相邻（「（过大礼）、安床」）中间空一字宽；WebKit 里 `chws`、`halt`、`text-spacing-trim` 对系统字体回退的苹方都不起作用，Chromium 的 `halt` 会把所有标点减半，没改。
- 没做到：iOS 没逐页逐折叠对照（折叠检查在 WebKit 网页上做）；主线需要真 Worker 的 e2e（pick-wait 等）本地跑不了；会员页截图仍缺假账号。

## 2026-12-20（续十四）· 空折叠修复，合入主线第二十二～二十八轮（同分支 claude/visual-audit，上一提交 547a65f9；规则集不变）

- 创始人报「其他依据（原话、神煞）」点开是空的：已修（DayDetail 先算要列的，一条没有就不画）。新增 `e2e/fold-content.cjs` 逐个点开全站折叠查空，用法见文件头；本轮 80 件事 × 6 天、今日、推算 20 个工具、日课单、典籍首页 0 处空。
- 已把 origin/claude/huangli-bootstrap（第二十二～二十八轮）合进本分支；冲突取舍见 CHANGELOG「续十四」。复审台账 g3-51（客户单「原项目顺序」）改为不改（按第九轮 J5）。
- 解梦：主线 `mlPlain`（只返回文字，读入时 mlClean 整份清）与复审的同名函数冲突，复审那个改名 `mlPlainCut`；资料读入时已清过，原文行「白话里从略」小注不再出现。
- 2026-12-21 创始人同意合并 PR #47；合并前又合入主线第二十九、三十轮与第九轮 iOS 终版（撕页挪到 `src/ui/AlmanacLeaf.tsx`，改撕页去那里改）。

## 2026-12-20（续十三）· 设计复审逐条销账（同分支 claude/visual-audit，上一提交 76bb38a0；规则集不变）

- 280 条逐条有结论，以 `docs/review/design-2026-12-20/ledger-main.md`（g1 与主会话那几条）和 ledger-g2～g5 各行为准；部分 6 条、不改 13 条的理由都在表里。
- 剩下：部分改的 6 条（g1-9「我们家」叫法、g1-49「日／子」行尾、g1-51 依据卡开通按钮、g2-48 空月默认选日、g2-61 按钮全名、g4-35 隐私句）都卡在前几轮裁决或测试上，要改须创始人另定；会员页截图（要假账号）。PR #47 未合并。

## 2026-12-20（续十二）· 官网复审（同分支 claude/visual-audit，上一提交 4ab412f7；规则集不变）

- 黄历介绍页 `site/huangli/` 已改（见 CHANGELOG「续十二」）；线上 /huangli 比本分支旧，合并部署后才一致。
- 首页（原仓库）只查不改：带链接的行行距不齐、手机页脚过长、首页与 /huangli 页头页脚两套，见 `docs/review/design-2026-12-20/site.md` 第二节，等创始人决定在原仓库改。
- 复审剩下：会员页截图（要假账号）。PR #47 未合并。

## 2026-12-20（续十一）· 横排日课单（同分支 claude/visual-audit，上一提交 b5881f0a；规则集不变）

- 复审 g3 第 85、87、90、92、93 条（见 CHANGELOG「续十一」）；另修打印时表格右框线被裁。93 实量已居中，不改。

## 2026-12-20（续十）· 竖排红单（同分支 claude/visual-audit，上一提交 e7ca553c；规则集不变）

- 复审 g3 第 20、21、88、89、91 条：堂号字号、盖章字、家用版无落款的空栏、打印工具条、底部返回、客户单次序说明（见 CHANGELOG「续十」）。

## 2026-12-20（续九）· 结论卡左栏（同分支 claude/visual-audit，上一提交 2fcf659c；规则集不变）

- 复审 g5 第 20 条、g4 第 17 条：左栏宽度前几轮已统一（7.5em、手机上下排），本轮逐工具量过只剩合婚一处折行，已改；合婚「要留意」改琥珀色（见 CHANGELOG「续九」）。

## 2026-12-20（续八）· 方位图与用语（同分支 claude/visual-audit，上一提交 9c7ba162；规则集不变）

- 复审 g5 共性 13、14 条与 g4 门水色条：五处方位图同一写法、宿曜／安灶／修房成对用词、出行忌讳凶色小字（见 CHANGELOG「续八」）。
- 没做：动工月份的「好」不改（见 CHANGELOG）；门水等正文里「北、东」这类方位写法不改（只统一了图）。

## 2026-12-20（续七）· 不适用表单项（同分支 claude/visual-audit，上一提交 58b24411；规则集不变）

- 复审 g5「不适用的字段仍显示」：神诞名字框、本命出生年、动工兼向改为按条件显示（见 CHANGELOG「续七」）；门水兼向、农历年月日、日课单生肖→生年这类先后两步的照旧灰着。
- 上一提交 58b24411 的 tests/round3-hecha 留了多余导入，tsc 不过，本提交已修。
- 复审剩下的大项：工具方位图与吉凶用语统一、竖排红单版式、会员页截图（要假账号）、官网（原仓库）。PR #47 未合并。

## 2026-12-20（续六）· 日期框改中文（同分支 claude/visual-audit，上一提交 57cbb644；规则集不变）

- 复审 g2、g3、g4「原生日期月份控件英文」：`DateBox` 盖中文，36 处换完（见 CHANGELOG「续六」）。英文环境（Playwright locale en-US）核对过没点进去时显示中文、点进去露原生；iOS 模拟器显示「2026年12月20日」，点开是中文日历。
- 已知：电脑浏览器点进去编辑时露出的仍是浏览器自己的格式（英文系统是英文），点完即恢复中文；要完全中文得自绘年月日下拉，暂不做。
- 复审剩下的大项：工具方位图与吉凶用语统一、不适用的表单项仍显示、竖排红单版式、会员页截图（要假账号）、官网（原仓库）。PR #47 未合并。

## 2026-12-20（续五）· 文字链接统一（同分支 claude/visual-audit，上一提交 02a360ec；规则集不变）

- 复审 g1「链接四种样子」：正文链接统一一种，日期推荐保留绿色加下划线（见 CHANGELOG「续五」）。全站逐页按计算样式归类核对过（今日、选日子、日课单、典籍、推算 20 个工具算完后）。
- 复审剩下的大项：原生日期月份控件英文、工具方位图与吉凶用语统一、不适用的表单项仍显示、竖排红单版式、会员页截图（要假账号）、官网（原仓库）。PR #47 未合并。

## 2026-12-20（续四）· 选日子去重（同分支 claude/visual-audit，上一提交 50b23721；规则集不变）

- 做了复审 g2-A2：日历上方那句只说天数；单一候选月不另列列表卡；详情结论卡标题不重复撕页那句（见 CHANGELOG「续四」）。页头「本月最好…」与「最吉」卡保留（一个在第一屏、一个带理由）。
- 验证：tsc 通过；vitest 全量见本提交说明；e2e flow 36 条、pro 125 条全过；iOS 模拟器构建通过（模拟器未登录，会员页靠网页截图核对）。
- 复审里剩下的大项：四种链接样式、原生日期月份控件英文、工具方位图与吉凶用语统一、不适用的表单项仍显示、竖排红单版式、会员页截图（要假账号）、官网（原仓库）。PR #47 未合并。

## 2026-12-20（续三）· 设计复审 B 级第二批（同分支 claude/visual-audit，上一提交 cbffe03b；规则集不变）

- 照 `docs/review/design-2026-12-20/` 改了 B 级六十来条（见 CHANGELOG「续三」）。还没做的大项：选日子同一候选日一屏说四五遍（要重排信息结构，先请创始人看方向）；链接四种样子统一；原生日期、月份控件在英文系统显示英文；工具页各自的方位图与吉凶用词统一；表单不适用字段仍显示；打印竖排单落款与家用版空列。
- 会员页仍没截到（要假账号）。PR #47 未合并。

## 2026-12-20（续二）· 设计复审（同分支 claude/visual-audit，上一提交 c544ae65；规则集不变）

- 全站 35 页 × 四种情况截图 236 张，五份独立设计审查 280 条，报告在 `docs/review/design-2026-12-20/`（g1 今日与选日子入口、g2 选日子各状态、g3 日课单与账号、g4 典籍与前半推算、g5 后半推算）。
- A 级 17 条全改；跨页 B 级先改十几条（见 CHANGELOG 同日「续二」）。其余 B、C 级照报告逐条做；最大的一条是选日子同一候选日一屏说四五遍，要重排信息结构，先请创始人看方向。
- 会员页（#/account 登录后）这次没截到（开发服务器的会员模式不登录），下一轮用假账号补截。官网问题清单仍在 `docs/site/OFFICIAL_SITE_AUDIT_2026-12-20.md`，要在原仓库改。
- PR #47 未合并；合并要创始人明说。

## 2026-12-20（续）· 版式重整（同分支 claude/visual-audit；规则集不变）
- 创始人看了电脑版选日子页说「很乱」，按设计逐块重排：选日子页头、月历工具条、右栏自滚、时辰块次序；今日两栏平衡；日课单卡片对齐；典籍书单与按钮。明细见 CHANGELOG 同日（续）条。
- `topic-previews` 4 条已修（测试环境问题，见 CHANGELOG）。
- 还没逐屏重看的：推算 20 个工具的内页、日课单委托内页与打印、我家表单展开态、登录与会员页；官网仍只查不改。

## 2026-12-20 · 全面走查（claude/visual-audit，基于主线 810002dc；规则集不变）
- 网页（390 浅深、1280）、iOS 模拟器、介绍页、推算 20 个工具逐屏走查并修完，明细见 CHANGELOG 同日条。验证：tsc 通过；vitest 只剩 `topic-previews` 4 条（主线同样失败）；截断、孤字、推算全量三个审计 0 处。
- 官网首页等七页（Wengua_Meihua）只查不改：`docs/site/OFFICIAL_SITE_AUDIT_2026-12-20.md`，由创始人定何时在原仓库改。
- 不改的判断项：日期时间不加空格（「22时10分」）为全站写法；载入中一律「……」；日课单仍叫「委托」；今日页桌面两栏高低不齐（B1）、日课单桌面版本卡与类型网格不对齐（B14）留待后续版式调整。
- 待办：`topic-previews` 4 条在主线也失败（serveTopic 不调用 assets.fetch），需单独查；未传 TestFlight。
## 2026-12-21 · 第九轮 iOS 终版合入主线（PR #49，claude/r9-ios-polish，合并提交 1b7f5d1f；规则集仍 1.41.0）
- 按 e51dfb95 三机型真 Safari 截图修的 20 多项（首屏「忌」被底栏挡、动土句子被按钮切开、修房下拉截断、「你家好时辰」与等级、断行标点等），清单见 `docs/ui/R9-jiemian-qingdan.md` 第三节。
- 期间主线第二十七～三十轮两次合进来（分享拆 todayShare.ts、日签拆 AlmanacLeaf.tsx），验证：tsc；vitest 4160 通过；build；e2e flow×2、pro、pro-templates、share、no-code-leak×2、round9-jia、round9-dianji 全过；部署检查通过。
- iOS 检查脚本：家用版日课单页等回传放长，预热页没回传不计；ca1096df 那次 108 项首屏测量全 ✓、各 80 张；合并后 ce58075b 再跑一次（运行 50764271561）：108 ✓、各 80 张，预热没回传按新规只记一句；iPhone 17 与 Pro Max 的「今日-交节」（2027-01-05）页两次都显示「黄历暂时连不上」未回传，Pro 同页正常，同一套代码 ca1096df 三台都过、本机该日接口半秒内返回，判为云端模拟器网络偶发，未改代码。
- 待创始人定：「应试赴考／考试面试」叫法。

## 2026-12-20 · 第九轮试用、修复、两遍独立回归（集成分支 claude/r9-fix，基于主线 8822ed98，已合入主线 810002dc；规则集 1.41.0）
- 91 位虚构试用（76 老＋15 新），898 条→70 组；修 1–7、D-0037（创始人选定 12 题，Q5 升规则集 1.41.0：女方满 50 周岁不看偏冲天嗣）、补做 2、三路独立回归、回归后三组修复。逐项见 `docs/feedback/2026-12-19-第九轮-汇总.md`、`docs/feedback/2026-12-20-第九轮-修复与回归.md`、`docs/decisions/0037-round9-daiding.md`。
- 验证（16307f18）：tsc；vitest 4078 通过；e2e flow／pro／no-code-leak 两套、pro-templates、share、round9-jia、round9-dianji、主线 pick-* 10 项、offline-recovery 全过；1.41.0 基线重做无变化。第二遍独立回归与 iOS 模拟器结果见交接回复与修复与回归记录第三节。
- 给界面账户：`docs/ui/R9-jiemian-qingdan.md`（本轮改了什么＋界面清单；iPhone 17 超大字号首屏要改结构，解梦 menglin.ts 头条取法改了请看）。
- 待创始人定：今日凶神栏补「受死」、出行签约加「为谁办」、求医按性别、应试赴考／考试面试改名、交节时刻与时段词写法统一。

## 2026-12-19 · 《梦林玄解》（B102）收书与解梦接入（claude/menglin-xuanjie，已合入当时的主线；PR 待创始人看，不合并）
- 31 册 2495 页逐页录文、8821 条机读、5746 条白话全部完成；甘德图 3075 格按做梦那天显示。详细见 CHANGELOG 同日条与 `docs/sources/books/B102.md`。
- 要人看的：`docs/sources/books/B102/bh/v*-疑.md`（白话拿不准的条目，典故人物多凭常识写，没逐条查史书）；`books/B102/抽查50.md`（随机 50 条对图结果）。
- 浏览器已走查（创始人在 launch.json 加了 `menglin` 配置，端口 5251），修了排序、去世亲人、甘德图对格、复制文字次序等，见 CHANGELOG。
- 没做：`topic-previews` 4 条在 Node 26 本机失败，主线同样失败，需在 Node 22 上复跑确认。
- 改了解梦页结构；另一会话 `claude/jiemeng-shuo` 在改《解梦大全》数据，合并时两边都保留。
## 2026-12-19 · 黄历第十三轮（dev/huangli-pick-13-20261219，基于 fbbd141，规则集仍为 1.40.1）
- npm run build:site、Vitest 全量 3734 通过，跳过 1 个基线生成测试。新增 public-month 正文损坏、错月、短周和 400 处理。望日间距由 scripts/build-startup-calendar.ts 生成，1901–2100 年 2474 个望日与原算法逐个核对。
- 选日窗口挂起月份请求时，公历按钮与日历同时出现，1.2 秒后才考虑补算本机农历。e2e/pick-network.cjs、pick-boundaries、pick-warm 传本地官网构建 /huangli/app/ 地址。e2e/offline-recovery.cjs 传本地开发服务器地址，涵盖无响应、200 后正文挂起、截断、503 和 404。
- 两种引擎模拟连续截断、错月后手动重试并保留 2028-02-29。离线入口保护仅适用于已有外壳的回访。福州联通 AS4837 在入口、专题、官网根路径与 www 的请求均出现 TLS 完成前重置，同网 Cloudflare 对照可达。未修改站外 DNS 和安全配置，待运营商与 Cloudflare 结合握手记录排查。

## 2026-12-19 · 黄历第十二轮（dev/huangli-pick-12-20261219，基于 aba1b32，规则集仍为 1.40.1）
- 对照 aba1b32，用 2025–2030 年七个地区共 15337 个日期与地区组合比对假日。全量 Vitest 首次 3732 通过、1 项基线生成跳过。后续发现婚嫁等待文案遗漏“确认后自动标出”，恢复原文后定向复跑 6 文件 59 项通过。
- 用 npm run build:site 后的本地官网构建对接免费 API，node e2e/pick-stable.cjs <本地 /huangli/app/ 地址> 检查会员确认、月度预告、登录分包卡住时关闭与重开。pick-network、pick-core、pick-warm、pick-fold、启动恢复、跨时区、“我家”及推算 20 项另测。桌面日签的细微文字位移与各类个性化长文仍需持续观察。
- 福州联通 IPv4 在 TLS 完成前重置。无当地用户和福州 IPv6 测速点，未变更 DNS、Cloudflare 配置和安全策略，需运营商与边缘服务双方排查。

## 2026-12-19 · 黄历第十一轮（dev/huangli-pick-11-20261219，基于 f996748，规则集仍为 1.40.1）
- npm run build:site 通过。Vitest 首次运行因进程通信中断，按文件补跑，合计 3724 通过，1 个基线生成跳过。核对 13 个月历、236 张简繁专题、117 个选日入口。node e2e/pick-fold.cjs 和 pick-network.cjs 传本地官网构建 /huangli/app/ 地址可复验，另测离线、旧缓存升级和失败回退。
- 福州联通 AS4837 探针在取得 HTTP 响应前反复断开，其他城市同运营商可达。未获 ICP 备案确认，未切换 DNS、Cloudflare 配置或调整安全策略。需联通线路排查与同点复测，不能用前端部署成功代替恢复证明。

## 2026-12-19 · 黄历第十轮（dev/huangli-pick-10-20261219，基于 8822ed9）
- 选日历的预取时机、搜索词典和离线首装见本轮 CHANGELOG。正式站构建后对接本地 API，用 node e2e/pick-warm.cjs 和 node e2e/pick-core.cjs 分别传入本地 /huangli/app/ 地址复验。前者在 Chromium、WebKit 做首屏和重连检查，后者用 Chromium 禁用空闲回调，模拟未等后台任务就关页。
- 核验 npm test -- --maxWorkers=6 --minWorkers=1 --silent（3724 通过，1 个基线生成跳过）、npm run build:site、13 个月历、236 张简繁专题和 117 个专题到选日子入口。会员单据用本地模拟会员测试，没有真实付款或退款。
- 福州联通仍需运营商排查。Globalping AS4837 对本站两个 IPv4 地址的 TCP 连接都成功过，随后在 TLS 完成前出现 read ECONNRESET。独立平台 ITDOG 的 90 个联通点中只有福州家庭点没拿到页面，厦门、龙岩成功。不能据此锁定重置的发送方或推断全市受影响。未改全站 DNS、证书或安全设置。

## 2026-12-19 · D-0036 第八轮待定 15 条落实（claude/d0036，基于主线 c9b113ff，后 merge claude/r8-final；规则集 1.40.1，目前仅本地）
- 决定记录 docs/decisions/0036-round8-daiding.md；逐条改动见 CHANGELOG 本节，排序变化见 docs/rules/CHANGES.md 同日一节。
- 新字段：`Zhu.one`（「我家」这一套是一个人，`'1'`，服务器只收这个值）；免费预告参数 `pd`（预产期）；撕页 `smallWhy` 的值可以是书名（带书名号）。
- 改前改后 Playwright 走查脚本与截图在 scratchpad（不入库）。
- 第 11 条按创始人补充不限两部书：只因《剋择讲义》俗忌降等的也说书名；2025–2028 撕页总评已无「另有老书说」。
- 第 10 条只改排序、不升版本（CHANGES.md）；第 8 条只管开店日课第一件。
- reg9 补修 N1、N2、S1 已做；S2 创始人 2026-12-19 定做：规则集 1.40.1（R-YXJ-2D0-010），单身女性安床时辰不看六十女，不填「我家」逐日同 1.40.0，单身女性×日 32 个平升次吉／上吉；已先 merge claude/r8-final（ee15df43）。免费今日页单事等级保持可见（只记决定）。
## 2026-12-19 · 钟点写法统一、免费版端到端（claude/clock-e2e，基于主线 c9b113ff；规则集仍 1.40.0，目前仅本地）
- 钟点全站「7–9 点」：服务器 `range` 早已是这个写法（12-17 第三批），本分支改了显示层剩下的今日首屏好时辰、「还能用」、交节子时、日课单子时跨日、时辰盘交节子时格；服务器没动。改前改后全站扫、改了哪些旧断言见 CHANGELOG 本节；扫描脚本在会话草稿区（不入库，思路同 CHANGELOG）。
- e2e/flow.cjs、e2e/pro.cjs 按 `/api/entitlement` 自动分会员、免费；免费跑法：`node e2e/flow.cjs <免费地址> <截图目录> <会员地址>`、`node e2e/pro.cjs <免费地址> <输出目录> <会员地址>`（第三个参数可省，省了跳过落地页、已定稿单子两步）。预告只答今天起的月份，免费 flow 不固定时钟。
- 免费看得到所选那天「对某事来说：平」一句（撕页 tiers，common.tsx），e2e 没把它当逐日等级拦；要不要也收进会员，需创始人定。
- 验收：见本分支提交说明。没做：e2e/pro-templates.cjs 竖排裁切仍失败（排版，界面账户）；iOS 包没重打。
## 2026-12-19 · 黄历第九轮选日入口和范围边界

- 在 apps/huangli 运行 npm run build:site，确认直达 #/pick 只预载对应分包及静态依赖。今日的静态依赖仍放入离线 CORE。prepareFirstPage 最多等 80 毫秒，分包挂起仍可切页。月历预取沿用 fetchMonth 的月份缓存和请求去重。
- 以本地官网构建的 /huangli/app/ 完整 URL 运行 node e2e/pick-boundaries.cjs，核对首次展开「我家」、草稿、无效日期、月份冲突、首尾日期、闰年键盘跨月、今日模块重试与返回、分包挂起时页脚不挤入首屏。另跑第八轮网络与启动用例。用本地会员开发服根地址运行 node e2e/backup-recovery.cjs，核对两种浏览器互相恢复。
- 首月的第一天不可查，默认选择与 Tab 停靠点都必须是可用日期。直接点击「点这里加孩子的生日」要同步提供输入框，脚本展开还需支持 toggle。保留 tests/round6-jia.test.tsx 中的即时输入断言。
- 网络复测要区分 TCP 建立、TLS 完成、HTTP 状态和浏览器绘制。仅有地域探针的连接重置无法定位责任方。安全事件抽样为空也不能证明握手成功。复测应保留同运营商其他城市与相同地区公共对照，缺少 IPv6 探针时单列缺测。

## 2026-12-19 · 黄历第八轮选日加载、断网与恢复

- 在 apps/huangli 运行 npm run build:site。官网仅为 #/pick 预载 PickView 与静态依赖。核对公开月历、缓存的规则键、日期连续性与周数，切勿为展示首屏而把未经校验的前月数据沿用到下月。calendarDates 只生成公历日期，补农历、节气时才使用 offlineMonth。个人生日在本机核对，做寿材需要的生年规则不可用时不输出未经修正的结论。
- 本地启动带 API 的官网构建，以 http://127.0.0.1:端口/huangli/app/ 作为参数，分别运行 node e2e/pick-network.cjs、node e2e/topic-month.cjs、node e2e/startup.cjs、node e2e/startup-resilience.cjs、node e2e/startup-regions.cjs 和 node e2e/day-hint.cjs。node e2e/offline-recovery.cjs 的参数则为本地 Vite API 根地址。
- 等待月历 1.2 秒可先用本地公历，静态请求 3.5 秒后可退回原 API，接口 10 秒未完成则允许重试。慢网回归应分别验证首次可点日、原数据落盘和跨月键盘焦点。应用入口复访等待 1.5 秒已有同版外壳才可提前回退，不持久化带参数的导航。
- 大陆网络按 IPv4、IPv6 分开记录。福州联通单点出现 TLS 完成前连接重置，南宁偶有 AAAA 解析无结果。判断线路时须区分探针缺测、解析失败、无 HTTP 响应和应用错误。首次到站前的故障需在网络侧继续核查，不能用缓存成功代替。

## 2026-12-19 · 黄历第七轮专题与月历

- 在 apps/huangli 运行 npm run build:site，再执行 npx vite-node scripts/verify-topics.ts <临时目录>。检查 13 个月历、135 天的 116 项公开预告，逐页对照当日简繁正文。专题预告须在 build-kb 后写入 dist/kb/zeri，只含公开信息。超出覆盖期、资源缺失或校验失败时按原规则实时生成。缓存键含北京时间日期、规则和语言，过期时间最多到次日零点。
- 专题标题改字后，从上一步得到的全量 HTML 运行 python -B scripts/build-topic-font.py <临时目录>，按新摘要替换 server/zeri.ts 的字体路径，并同步 public/assets。使用项目的 Noto Serif SC 和 src/fonts/OFL.txt，需 fonttools[woff]。繁体保留系统字体。
- 运行 node e2e/zeri-scan.cjs、node e2e/topic-links.cjs 核对页面，用带 API 代理的本地官网构建运行 node e2e/topic-month.cjs。复测冷开、断网、延迟、静态资源故障和月历分包恢复。公开月历只保存通用日期信息，不写入个人资料。在线上通过站点地图逐项核对简繁内容、分享地址与字体，再复核应用入口和缓存策略。
- 大陆区域测量使用 Globalping 运营商网络对公开地址发起 HTTPS GET。下载时长与浏览器首绘、首次看见月历须分项记录。单次探针、弱网模拟都不能替代真实手机和长时间线上用户数据。

## 2026-12-19 · 黄历第六轮会员确认、退款入口与网络

- 账号内通过同一批商店套餐显示价格和试用天数。取消、商品不可用、状态未知、商店受理及服务器确认分别处理。不要把商店受理或客户端缓存当成发放权益的依据。会话内按账号保留未完成操作，待同步时只自动重读两次权益。查价 12 秒、核对购买记录和会员资格各 15 秒后可重试，实际付款不设自动重试。
- 退款与停止续费分开说明。网页购买联系支持，App Store 走 Apple。退款后是否继续享有会员取决于服务端最新有效权益。没有接入 Stripe + RevenueCat 独立沙盒，本轮均为 SDK 替身和本地开发账号，未操作实际订单。实体手机和实际退款到账仍须另验。
- 在 apps/huangli 运行 npm test。用未配置账号与商店密钥的本地 Vite 开发站，HUANGLI_DEV_ENTITLEMENT=free，Playwright 安装 Chromium 和 WebKit 后运行 node e2e/billing-flow.cjs http://127.0.0.1:端口 和 node e2e/join-recovery.cjs http://127.0.0.1:端口。两份脚本均只允许本地站，拦截外部请求。
- public/_headers 只对 /assets/* 和 /daily/* 设一年 immutable。构建时检查 Vite 指纹，日签目录使用全批内容摘要。不要在这两个目录放未版本化文件或用户数据。部署后通过官网检查 HTML、sw.js 仍可重新验证，会员接口仍为 no-store，再检查新版本主脚本、CSS 和日签，并用禁用 Service Worker 的浏览器核实复访传输。
- Globalping 对公开页面和静态资源按城市选 eyeball-network 探针。它是 ISP 网络中的 HTTPS 探测，不能代替实体手机的渲染、触控、付款或到账验证。

## 2026-12-19 · 黄历第五轮手机首屏与地区测试

- 网站构建仍只预取目标日的一份通用 JSON。135 天窗口随 UTC 构建日滚动。每份含北京基准、东京、纽约、洛杉矶、多伦多、伦敦、巴黎、悉尼的差异，以及节气和七地假日。按办事时区名称和当日偏移双重匹配，七日内遇夏令时变化逐日计算。其他城市继续使用原接口。切勿将个人资料写入静态文件。
- 在 apps/huangli 下运行 npm run build:site 后执行 npx vite-node scripts/verify-daily.ts。逐日检查八组时区的公开结果，含常看八天与宜栏的额外事项。普通构建无静态日签，继续单独运行离线恢复测试。
- 对带 API 代理的本地官网构建运行 node e2e/startup-regions.cjs http://127.0.0.1:端口/huangli/app/（替换端口）。Chromium、WebKit 各测 11 组，先选窗口内的夏令时切换日。另跑 startup、day-hint、startup-resilience，覆盖未收录时区、失败重试和已保存资料等。
- 手机冷启动复测用 node e2e/mobile-cold.cjs http://127.0.0.1:端口/huangli/app/ today 1。可把 today 换为窗口内的日期，每组跑 1 到 3 轮。比较同一测试机、相同日期和网络配置下的就绪中位数与 shiftSum。该值只覆盖到就绪后约 1.9 秒，不等同于线上真实用户的 CLS。
- 修改日期字体后用 scripts/build-ui-fonts.py 同步生成数字子集。首屏观察从导航开始，等宜忌、时辰、常看都可用后继续记录晚到字体引发的位移。测试时标明模拟带宽、时区和实际出口，不用模拟值代表当地用户数据。

## 2026-12-19 · 黄历第四轮首访、离线更新与手机排版（dev/huangli-coldstart-4-20261219，基于 6337452）
- 介绍页修改文字后可从官网 /fonts/ 取 wengua-serif-heading.woff2 和 wengua-serif-body.woff2，放在同一个目录。进入 apps/huangli，执行 python scripts/build-intro-fonts.py <目录>，检查 site/huangli 下的字库与页面引用一同提交。仅需 fonttools[woff]、Node Playwright 和 Chromium。
- 官网按 npm run build:site 构建。scripts/build-daily.ts 使用构建 UTC 日期前 14 天至后 120 天，按内容哈希生成 dist/daily 子目录、替换入口清单和 SW 版本。新访客只读目标日的一个文件。过期仍可正常查日，需重新构建才能滚动首访加速区间。无需改动部署命令。
- 官网构建后执行 npx vite-node scripts/verify-daily.ts 逐日核对 135 天、3 个公开接口。普通构建不生成这些文件。服务端历法变更后重新构建并更新规则版本。当前规则 1.40.0。
- 在 apps/huangli 目录以本机官网入口（末尾带 /）分别执行 node e2e/startup.cjs、node e2e/startup-resilience.cjs、node e2e/day-hint.cjs，均需提供 API 代理。另用 node e2e/offline-recovery.cjs 加本机开发服地址验证入口 503 与断网恢复。入口 JS 511,813 字节，CSS 174,669 字节，仍有构建体积提示。
- 会员与免费开发服务分别作为 node e2e/zw.cjs 的前两个参数，第三个参数指定截图输出目录。覆盖空月份接续查找、字号和简繁、假日说明、日课定稿存图、合婚资料说明、官网分组及窄屏布局。

## 2026-12-19 · 黄历第三轮首屏与离线恢复（dev/huangli-startup-20261219，基于 96efc95）
- 追加首访优化（基于 af955c7）。最终全量回归 229 个文件、3,656 项通过，生成基线 1 项跳过。官网第一次查看今日时并行请求公开日签。已有缓存、家庭资料、办事地设置、直接进其他栏目和无效日期不预取。按完整网址复用请求，防止切日串数据和 WebKit 重复下载。最终入口 JS 510,768 字节，首屏三类数据就绪中位耗时由 2,531 ms 降到 1,248 ms（本地同条件各三次，官网受线路影响）。
- e2e/day-hint.cjs 与 e2e/startup.cjs 共用本地官网入口。Chromium 与 WebKit 均验证首访只下载一次，刷新走本机缓存。两种构建断网重开通过，另模拟了从 96efc95 切换后离线再打开。tests/startup-day.test.ts 覆盖并发复用、网络失败和切日。
- 首个提交 af955c7 仅改黄历。npm test -- --maxWorkers=7 --minWorkers=1 通过 228 个文件、3,653 项，生成基线的 1 项跳过。两种构建均通过。规则 1.40.0。官网版首屏入口 JS 510,613 字节、CSS 174,442 字节。构建仍有 500 kB 提示，付款大包不在入口。日期表用 npx vite-node scripts/build-startup-calendar.ts 生成，改月相或历法库后重建。字体子集见 scripts/build-ui-fonts.py 与 src/fonts/OFL.txt，保留原字库作回退。
- 在 apps/huangli 构建 npm run build 与 npm run build:site。用会员、免费两个本地开发服跑 flow、share、round9-jia、round16-b1、round10-jia-tuisuan、backup-recovery 等。旧文案按实际的普通冲与正冲区分、立春换年、同级排序、出生年提醒和新屋名单更新检查。benming 单测补 jsdom 滚动模拟并等待结果定位。
- e2e/offline-recovery.cjs 对两种 dist 断网重载、切日和重连。e2e/startup.cjs 参数为本地官网构建完整入口（含末尾 /），需将 /huangli/api/ 代理给本地 /api/。模拟慢响应、分包失败和重试，检查入口预算、日期、首次分享图。e2e/cold-load.cjs 同一入口取三次独立上下文，输出各次毫秒数与资源字节。本轮同机 gzip、同一 API，390 × 844、5 Mbps、延迟 100 ms、CPU 降速四倍，2027-01-05 的宜忌、时辰与首个常看等级均出现的中位耗时由 2,531 ms 到 1,602 ms。

## 2026-12-19 · 黄历换机、离线与窄屏复测（dev/huangli-release-followup-20261219，基于 52fc520）
- 仅改黄历网页和回归用例。备份 v2 增加可选 cur，旧文件仍可导入。空设备恢复选择，合入已有设备保留本机选择。错误日期跳过并提示，不修改现存历史生日。
- 在 apps/huangli 运行 npm test -- --maxWorkers=7 --minWorkers=1，226 个文件、3649 项通过，手动制作基线的 1 项跳过。npm run build 与 npm run build:site 均通过。规则仍为 1.40.0，主包仍有体积提示。
- 本地会员开发服配合 e2e/backup-recovery.cjs 真实下载文件，在 Chromium、WebKit 之间双向导入，再刷新核对。e2e/offline-recovery.cjs 用构建出的 dist 和本地 API 实测缓存满、断网、切日、重连。普通版和官网版均通过。
- clip-audit 检查 160 组。interaction-audit 覆盖 390、1280 下各 29 页，发现新建日课焦点问题，修复后在 320、390、1280 单独复跑该页，0 处。iphone-navigation 检查 24 组，iphone-layout 验证 300 次尺寸变化。普通行按已有样式检查点按区至少 44px 且不重叠，警告行仍需留 4px。
- 更新旧端到端断言以对应第八轮 T10 的自用称呼、D9 的回程提示、按行搜典籍和「出远门」标签。测试资料均为虚构，未进行实际付款、收发验证码、苹果真机或实体打印测试。

## 2026-12-19 · 黄历网页核查与修复（dev/huangli-web-qa-20261219，基于 c9b113f）
- 范围仅黄历应用、专题页和本仓库的介绍页，等级、计费、会员权限及存储格式不变。已有生日只存公历，不能反推出当初是否误选闰月，未改写历史资料。
- 用 2026-12-19 15:27:53 UTC 重放求子，定位到按日反复取节气和空月整年查找。开发机首轮约 4.3 秒，优化后约 0.27 秒，机器负载会影响结果。未取得原 1101 的生产日志，不能据此认定唯一原因。
- 本地验证用虚构资料。会员服跑 e2e/web-qa.cjs、tools-all.cjs、flow.cjs、pro.cjs、pro-templates.cjs，另起免费服跑 share.cjs。分享检查按 S1 验证空白账号，用 OpenCV 核对原图和压缩图二维码，需 Python、opencv-python 及 Playwright。未操作真实订阅、真机或实体打印机。
- Chromium/WebKit 在 320、390 超大字下验证换闰月、重选、保存与刷新。20 个工具均返回结果。6 类日课模板 × 家用/专业 × 两种引擎共 24 组横竖排通过。专题页 117 项加目录，简繁各在 320、375、1280 检查，末次扫描 0 处。发布时以远端 SHA 和官网实际内容为准。
- 最终验证 npm test -- --maxWorkers=7 --minWorkers=1，224 个测试文件、3636 项通过，手动生成基线的 1 项按设计跳过，进程退出码 0。长循环分批让出事件循环，避免 onTaskUpdate 超时，检查范围不变。npm run typecheck、npm run build、npm run build:site 通过。构建仍有大于 500 kB 的分包提示。

## 2026-12-18 · 第八轮试用、三轮修复、两遍独立回归（集成分支 claude/round8，基于主线 c4674c8a；规则集 1.40.0）
- 试用 76 人与问题汇总：docs/feedback/2026-12-18-第八轮-汇总.md；裁决 D-0035（含 2026-12-18 追加 R-YXJ-2D0-009）；修复与回归记录、待创始人定 15 条：docs/feedback/2026-12-18-第八轮-修复与回归.md。
- 给界面账户的清单：docs/ui/R8-jiemian-qingdan.md。
- 集成分支上一个已知提交 11fcfbef（fix3）；全量 vitest 3629 过，build、e2e 会员与免费 no-code-leak 过；iOS 首屏 25071bfb 108/108，最终版另跑。
- 新：丧事日课；规则变化表 `server/data/rule-change.json`（build 核对）与分享链接签进 `r`；`AlmanacJudgedData` 加 `change`、`soon`、`few`、`smallWhy`（撕页）；`hourSay.ts` `noRec`、`xphFallback`。
- 已知未做：典籍「出处」折叠里的卷数；e2e/pro-templates.cjs 竖排裁切（排版，交界面）；e2e flow/pro 免费版停在会员步骤（脚本按会员写；2026-12-19 claude/clock-e2e 已补免费分支）。

## 2026-12-19 · 第八轮第二轮修复组 pick2（claude/r8b-pick2，基于 ee3661a2，后并入 claude/round8 7c8ec23f；规则集仍 1.40.0，目前仅本地）
- 修的是独立回归 pick.md、share.md 要修清单里归选日子与服务器的几条，逐条见 CHANGELOG 本节；改前改后 Playwright 走查脚本在 scratchpad（不入库）。
- pick#1 按创始人 2026-12-18 追加裁定：婚嫁只剩刑破害新人的时辰时日子不降等、时辰退一步列出（R-YXJ-2D0-009，`hourSay.ts` `xphFallback`），先做的 1.40.1 已撤回。
- 新字段 `AlmanacJudgedData.few`（时段里能用的时辰只剩一两个，非交节日）只用于列表、最吉卡注一句，不进 cautions、不改先后。
- 没做、待定见交付：非交节日只剩一两个能用时辰要不要也同级排后；安床同级都排后时（冲夫妻一方 vs 除夕）谁当首选。

## 2026-12-17 · 全站扫重复句和内部话（claude/say-sweep，基于主线 90a6f408）
- PR #40（分享图改版＋断语四遍清理）已合（90a6f408），已上线（线上 index 里查到新说法）。
- 本分支：全站 136 页展开后找同页重复与讲算法的话，逐条改，见 CHANGELOG 本节。显示层过滤仍只在 `src/domain/say.ts`；`RankCard` 三行现在也过 `sayLite`。
- 复扫方法：起开发服务器（会员）后用 Playwright 打开今日 15 天、选日子每件事一天，`main details` 全展开取 innerText，按句切开找同页重复（8 字以下不算）。
- 第二批：推算 20 项逐项出结果、全展开读、截手机图（深色也看），改法见 CHANGELOG。复看脚本思路：每项填好资料（日期、空的下拉选第一项）提交，`main details` 全展开取 `.dj-result` 文字，按句切开找同页重复；另查 flex/grid 容器里被拆开的文字段（图例空格就是这样查出来的）。
- 第三批：钟点统一「7–9 点」、样式漏网（span.tw、alm-nw）、修房／春牛表格、日课单比较页空格等，见 CHANGELOG。未做：iOS 包没重打。
- 第四批：「降一等／升一等／整年降一等，见上」等讲算法的话全站改说结果与好坏（say.ts 末尾一组规则，服务器原句仍不动）；复制文字、分享图、今日分享文字补过 `sayLite`（原来内部话会原样发出去）；安床等的六十女原话、时辰依据里的六十女文言注改白话。选日子 121 件浅深两色、今日页、日课单 PDF、推算 20 项全部复扫（脚本在会话草稿区：Playwright 打开每件事、`details` 全展开取 innerText，正则找「一等｜升等｜降等｜算票｜定级｜只作提醒｜不影响推荐｜口径｜见上）」）。
- 第六批：121 件事逐页通读后按类改（等级推导不再逐级报、不报「只有一部书」、年克山家长段只讲一次、计票说明删、交节时辰说反、版本号外露等）；要动判定的 16 处见 docs/rules/READTHROUGH-20261217.md。
- 第七批（规则集 **1.38.0**，D-0033、R-YXJ-2B0-001）：创始人「没改的全部按照专业黄历给我改好」，16 处逐条查书改完：4 处改等级（上梁竖柱岁破、斩草破土七宿、田痕、泥壁修饰垣墙，2025–2028 综合等级 458 个「事×日」变）、3 处改时辰和「我家」（入殓吉时、本事所忌时辰不推荐、整年坐向提醒与两说不叠降等）、其余只改说法。四个更严的另案创始人让按专业黄历定，都照书做了（勾陈压过天门、天门抵不过大事冲太岁、《鳌头》玉堂对灶说忌、灭白蚁暗金伏断时），只动时辰。第八批（同分支）：撕页小字不再「以上面的…为准」「下表只列…」绕三遍；「另外几天为什么差一点」原因一样的并成一行；「本月…本月首选」改「最好的一天是」。PR #41 合并仍待创始人点头。
- 第五批：逐句通读整页、统计每页都出现的整句，删同页重复（几部说可以说四遍、黄道日说三遍、书目列两遍）与空话（「《玉匣记》对这件事没有别的忌讳」「吉神 N 个」「（点开看）」），见 CHANGELOG。
- 第八批（2026-12-18，等级不变）：两份通读清单逐条改说法、排版、官网重复句，见 CHANGELOG 同日一节。
- 第九批（2026-12-18，规则集 **1.39.0**，D-0034、R-YXJ-2C0-001）：第八批留下的四处逐条对原书改完——受封授职补算《玉匣记》原文所忌的黑道、受死、休废、灭没（2025–2028 综合等级 153 天变，只会变差）；送亲按新娘出生年（几部书一致，按今年太岁是误会）；成服按《协纪》卷三十五「入殓、成服各有礼制，不问阴阳」、旧时过世后第三天前后；燃气灶写明出自《剋择讲义》注解本。另把两份通读清单里跳过、存疑的逐条做完（今日页、选日子、推算、典籍、日课单打印跨页），见 CHANGELOG 同日第九批。没做：《解梦大全》928 条释义里的碎句（数据整理，量大，另做）；iOS 包没重打（原生壳读线上服务器，服务器说法要部署后才变）。
- 动工「稍差」：《协纪》卷三十三修造逢年克不能制，所以页面不再说「能化解」；要不要另做化解说明，需创始人定。
- 还没做：「各书怎么说」折叠里的「合算一票」是讲各书怎么合看的，保留；时辰钟点在选日子／房子朝向写「07–09点」、推算其他页写「7–9 点」，两种写法没统一（牵涉服务器时辰数据和多处测试，单独做；2026-12-19 claude/clock-e2e 已统一成「7–9 点」，服务器那边第三批其实已改好）。

## 2026-12-17 · 分享图、分享落地页改版（claude/share-look，基于主线 753b51d）
- PR #39 已合（753b51d）、官网 PR #24 已合，均已上线。
- 本分支：`src/domain/shareImage.ts` 新增日历页公用画法（paintLeaf 顶条、paintHero 竖写农历星期的大号日子、paintFooter 撕页栏、noWidow、splitDate），今日、选日子分享图重画；`src/ui/dianji/toolShare.ts` 推算分享图同版式；`PickView.tsx` 分享落地页卡片改版（almanac.css `.alm-snap-*`）。
- 分享里不写时差（`clockSay` 只在选了别处办事地时写「时辰按某地时间」），创始人 2026-12-17 定。
- 对照截图：`node apps/huangli/e2e/share-shots.cjs http://127.0.0.1:5821 <输出目录>`（今日、搬家、安葬、解梦四张）。
- 断语说人话：显示层统一过滤在 `src/domain/say.ts`（`say` 带标点收尾、`sayLite` 只删词，`src/ui/tidy.tsx` 排版时调用）。**服务器 notes 原句不要改**——`tipOnly`/`tipKind` 靠「只提醒」「等级不变」「降一等」等字样分类、排序；要改说法就在 say.ts 加一条。
- 2026-12-17 四个只读审查（今日 38 条、选日子 48 条、日课单 35 条、推算 40 条）与第二遍清理已做的见 CHANGELOG 本节。第三遍已修排序说法错位（`src/domain/rank.ts` keyAt：服务器 stackTips 在键第二位插了一项，说法表按实际位置取）、日课单卡片重叠；签约己日、合婚亥亥两件创始人交我定，维持现状（见 CHANGELOG）。推算各工具填表提示靠 CSS `:has` 在「怎么用」展开时隐藏（iOS 15.4 以下照旧显示）。审查用的只读脚本在会话草稿区，未入库。

## 2026-12-17 · iOS 构建 2 上传、逐页再看（claude/page-audit-1217，基于主线 5191fe57）
- PR #38 已合（5191fe57），已上线；官网仓库 PR #23（/company 中文在前、英文另起一节）已合、已上线；官网 PR #24（首页三处段尾单字）待创始人点头合并。首页价格「美元」等 wengua-app 重新部署后生效。
- iOS：1.0 构建 2 已上传（12-16 晚），等苹果处理后进 TestFlight。以后发版用 `cd apps/huangli && bash scripts/ios-release.sh <输出目录>`（含微信组件最低系统版本修正；上传前要创始人同意）。
- 本分支：今日页「宜忌没列的」标题包成一块（弹性排版不再断成两截）；介绍页数字与单位不断行、页脚链接改名。
- 还没做：官网 /support 页头仍有英文「Support」字样（在官网仓库）。

## 2026-12-16 · 典籍逐篇起名、排版、计数加空格（claude/chapter-names，基于主线 6308fb1）
- PR #37 已合（6308fb1），已上线。规则集仍 1.37.0（只改「另有 N 条」字面，对照文件已重做）。
- 本分支：典籍分篇篇名逐篇人工写（`src/domain/dianjiClean.ts` FILE_TITLE，可用「书目录/文件名」作键）；`server/knowledge.ts` volKey 认「补录（N）」「上/下卷（上/下）」「又N卷」，按章分篇的不另排；四处排版；计数加空格；介绍页手机版场景卡等高、对比改成表格。
- 还没做：官网 /company 页英文怎么留（建议中文为主、英文另起一节，要在官网仓库改，需创始人点头）；首页「US$」价格；iOS 新版本上传（需创始人点头）。

## 2026-12-16 · 不出英文和内部代号（claude/audit-screens3，基于主线 01d6ba4）
- PR #36 已合（01d6ba4），已上线。规则集不变。
- 本分支：典籍篇名、分篇次序、正文里的整理代号；价格、时区、页脚等英文改中文；介绍页同改；`e2e/latin.cjs` 查英文。
- 官网仓库（Wengua_Meihua）还有英文，本分支没动：公司介绍页 /company 整页中英对照（是否保留英文要创始人定）、首页「US$5.99」「US$29.99」。
- 典籍里分篇按页码切的几本（起名四本、《滴天髓》等）篇名取自该篇第一个标题，读来像「讼卦」「十画」这样的片段，要逐篇起名才能更好。
- iOS 要出新版本，应用里的修改才到 App 用户手上；模拟器已装本分支版本看过。

## 2026-12-16 · 段尾不剩一两个字、日课单窄栏（claude/audit-screens2，基于主线 68bb40c）
- PR #35 已合（68bb40c）；原仓库 PR #22 已合（dc64a1a）。规则集不变（只改了时辰说明一句白话，不在基线里）。
- 本分支：所有动态段落过 `tidy()`（含夹链接的段落、典籍正文）；日课单用事、农历、竖排干支不拆；`e2e/lastline.cjs` 逐页查段尾单字。
- 测试里按整句找文字的改用 `tests/whole.ts`（tidy 把段尾拆进 span，getByText 默认只看元素自己的文字）。
- 已知没改：「另有3条」和「3 部」空格不一致（要重做 1.34–1.37 基线）；奇门例子里的人名小签。
- iOS 要出新版本，应用里的修改才到 App 用户手上。

## 2026-12-16 · 逐页再看一遍（claude/audit-screens，基于主线 0c4ce17）
- PR #34 已合（0c4ce17）并上线；原仓库 PR #21（公司首页两款产品并列、/meihua 梅花标志＋全名）已合并（b0a37bd）并上线，线上已核：首页两张产品卡，/meihua 顶栏「问卦•梅花易数」。
- 本分支：应用段落去掉全部 `text-wrap: pretty`（iPhone 右边留白）、几处重复的话与箭头、典籍「展开其余 N 部」按钮；介绍页今日示例与 og.png 按 1.37.0 重做，加测试防示例过期。规则集不变。
- 原仓库 PR #22（/about 统计条不再重复产品卡里的数，「七部书」→「八部书」）已合并（dc64a1a）并上线。
- 已知没改：服务端判语里「另有3条」和「3 部」空格不一致，改要重做 1.34–1.37 基线，留着。
- iOS 要出新版本，应用里的修改才到 App 用户手上。

## 2026-12-16 · 介绍页八部书都列出、FAQ 直说「不是」、顶栏圆点（claude/site-polish，基于主线 c15ce58）
- PR #33（1.37.0）已合（c15ce58）并上线。规则集不变。
- 介绍页「每部书怎么说」表加《剋择讲义》复核一行；FAQ「这是算命软件吗」答「不是」并先讲八部书合看。应用顶栏圆点改固定宽度居中（redesign.css `.nm-dot`）。
- 官网首页（公司首页，两款产品并列）与 /meihua 顶栏（梅花标志＋全名）在原仓库 turnupmason/Wengua_Meihua PR #21，main 一合并就部署，等创始人点头。
- iOS 要出新版本，顶栏圆点修正才到 App 用户手上。

## 2026-12-16 · 规则集 1.37.0：忌栏只看合看；每件事的等级都能看到（claude/yiji-heikan，基于主线 3e17941）
- PR #32（1.36.0）已合（3e17941）并上线。
- 规矩：撕页宜忌两栏只看几部书合看（宜＝上吉、次吉；忌＝大凶，或凶且两部以上书说忌），不让任何一本书单独决定；其余各事今日页宜忌下面「宜忌没列的 N 件事」里列出。宜栏、总评、分享用同一个 `goodYi`。
- iOS 要出新版本，新的今日页（等级表、宜栏只列吉）才到 App 用户手上；旧版连新服务器，宜忌栏内容已按新规矩。

## 2026-12-16 · 规则集 1.36.0：祈福还愿按合看进宜忌；宜栏不列合看凶（claude/yi-no-xiong，基于主线 c0ec248）
- PR #31 已合（c0ec248）并上线。
- 规矩：宜栏、总评、分享里的「宜」只列合看不是凶、大凶的（`yiShown`，填了我家按我家的等级）；不要再让单独一本书把事放进宜忌栏。
- 留着没动（已向创始人说明）：忌栏只列大凶和「合看凶且《玉匣记》明文忌」的，其余合看凶的两栏都不出现（为了忌栏不至于几十项）；宜栏里按我家是「平」的照列并标「合看：平」。
- iOS 要出新版本才到用户手上；旧版 App 连新服务器时，祈福按新规矩，按我家是凶的仍会留在宜栏（旧客户端）。

## 2026-12-16 · 合婚婚期按逐日等级、避开加本身凶的时辰、眼跳补白话（claude/xiaobai-fix2，基于主线 19cbfb6）
- PR #30 已合（19cbfb6）并上线；官网 Wengua_Meihua PR #19 创始人同意后已合（06b45fe），`/huangli/` 已由黄历 Worker 出介绍页（图片 200，`/huangli` 301 到 `/huangli/`）。
- 上轮四问已答：①合婚婚期改按「选日子 › 婚嫁」逐日等级列具体日子（书里月份只作说明）；②「避开」加本身凶、大凶的时辰；③火逸、衣留补白话；④美区一句照旧。
- 合婚婚期以后的规矩：推荐给用户的日子只取选日子逐日的等级，不再拿书里的月份当「最合」；改年数（`HUN_YEARS`）时一并改「往后三年」两处说法。
- iOS 要出新版本才到用户手上。

## 2026-12-15 · 微信登录（D-0032，claude/wechat-login，基于主线 1eb25ad）
- 做了：iOS 微信登录（官方 SDK 2.1.0 按地址与校验值拉取）、服务器 `/api/auth/wechat`、账号页按钮与称呼。按钮只在 AppID、密钥都齐且装了微信时出现，所以合进主线不影响现有用户。
- 等创始人：微信审核通过后给 AppID；设 Worker 密钥 WECHAT_APP_SECRET、SUPABASE_SERVICE_ROLE_KEY；同意合并 PR #25 与官网验证文件 turnupmason/Wengua_Meihua#20（Team ID MQCLK7GGD2，分支 claude/huangli-aasa）。
- 没验证：真机微信跳转与回调（要真 AppID 与装了微信的 iPhone）；Supabase 是否接受 @wechat.wengualabs.com 这类建号邮箱（要 service_role 才能试）。

## 2026-12-16 · 小白通读第三轮：推算、今日、选日子、日课单、典籍、官网（claude/xiaobai-pass，基于主线 dcbc5a4）
- PR #29 已合（dcbc5a4），已上线。本轮只改说明文字与版式，不改等级、排序与推算结果。
- 写给不懂黄历的人的规矩（新增）：地支年写生肖年（「今年（马年）」不写「午年」）；单写的山名、干支要带方向或一句解释；「本月最好」卡上不列值日宿、吉神名和旧讲究名目，点进那天再看；一句话里的「几项」要在下面的表里数得出来。
- （已答，见上一节）待创始人：①合婚「最合」的月份常常逐日没有上吉、次吉的日子（例：男 1990-05-12、女 1992-11-03，2028 年几段都是），现在写明「按生肖这段合适，但一天天细看没有」，要不要改挑法；②「房子朝向配日子」的「避开」只列冲你家的时辰，本身大凶但不冲的时辰不在里面（例：2027-01-20 搬家巳时）；③《眼跳》「火逸」「衣留」删不删（上轮遗留）；④官网「iPhone 版将先在美区 App Store 上架」一句请确认。
- 官网 Wengua_Meihua PR #19 仍等创始人同意。iOS 要出新版本才到用户手上。

## 2026-12-16 · 推算第二轮：措辞、电脑居中、关煞白话、手机逐页（claude/tuisuan-ux2，基于主线 3f40c4f）
- PR #28 已合（3f40c4f），已上线。官网 Wengua_Meihua PR #19（`/huangli/` 转黄历 Worker）仍等创始人同意合并；它的 validate 失败是原仓库主线已有的（宠物收据 hex-001），与该 PR 无关。
- 措辞规矩（以后写推算结果照做）：不评判用户的房子、名字、八字（不说「配不上」「不好」一类）；不写自言自语（「书里没有」「这里不算」「看不清」「两个都列出」）；名字吓人的关、凶神先说「是旧时的叫法」再说意思。`e2e/menshui.cjs` 会查「配不上」「别的书都没有」。
- 推算页电脑上一栏居中：`.dj-page.dj-toolpage { max-width: 46rem }`（toolResults.css）。新推算不要再给表单、图表单设 max-width。
- 待创始人回答：《眼跳》书里「火逸」「衣留」两兆没有解释，是删掉还是照原文留着。
- 小儿关煞的 27 条白话（`GuanshaTool.tsx` 的 `PLAIN`）照书上俗忌与关名本意写，请创始人过目。
- iOS：同一套网页代码，要 `build:app`、`cap sync`、出新版本提交审核才到用户手上。

## 2026-12-16 · 推算结果改版与表单不跳（claude/tuisuan-ux，基于主线 be92b4e）
- PR #27 已合（be92b4e）。官网 Wengua_Meihua PR #19（`/huangli/` 转黄历 Worker）仍等创始人同意合并。
- 15 项推算按 `answer.tsx` 统一版式重做；以后新加推算照这个顺序：Answer → Todo → 至多一张图表 → More → Basis；表单里不许按条件出现或消失的栏和说明。
- 待创始人过目：小六壬各宫、宿曜每天的白话是按原话改写；动工月历「好」很少（书上有一点要留意的都不算好），所以结论指最近的「平」。
- 已知小处：宿曜、神诞的「公历／农历」切换换成农历时表单会变高（是切换输入方式，不算选项跳动）。
- iOS：App 用同一套网页代码，要重新 `build:app`、`cap sync`、出新版本提交审核才到用户手上。

## 2026-12-16 · 介绍页搬回本仓库出（claude/huangli-intro，基于主线 ec7460a）
- PR #26 已合（ec7460a），线上 App `index-BWmM_7YH.js` 与本地按主线构建一致。
- 介绍页 `/huangli/` 改由黄历 Worker 的 `dist/intro/` 出；上线顺序：先合本仓库（黄历 Worker 有了 `/intro/`，可经 `/huangli/app/intro/` 核对），再合原仓库分支 `claude/huangli-intro-forward`（worker.js 转发、删 `site/public/huangli/`）。反过来会让 `/huangli/` 打不开。
- 本地 `wrangler dev` 已核：`/intro/` 200、`/intro/img/*.webp` 200、`/intro` 与 `/intro/index.html` 307 到 `/intro/`。不存在的图片回网页 200（单页应用兜底），与原先静态 404 不同。

## 2026-12-15 · 推算新增 12 项与介绍卡（claude/zhishi-quan，基于主线 6979c8e）
- 逐书盘点知识点（共享笔记 zhishi-*.md），能单独成推算的做成工具，共 20 项；依据与取舍见 `docs/sources/tools/`。
- 不做（理由）：造命四柱（遥格未定）、三元命宫（合婚已有）、金锁玉环、五音姓、斗首金精雷霆、测字、失物、本命禽星、太阳到山；六壬、奇门、八字排盘照创始人 2026-12-07 决定留给以后的软件。
- 工具里并列而未定的书间分歧（待创始人知道）：文昌丙丁年《协纪》巳午、余书申酉；太白九日十日两说；《永宁》日家八门表两处错排按《鳌头》三日一换；丙申巡山罗睺抄本作亥、按法作庚（待对扫描）；井位「生旺方」是推论。
- 盘点里提出、要改等级的条目没做，待创始人裁决：金神七煞与三吉星冲突、设斋还愿、上下元、燥火时、永吉按山消灭煞、李广箭一箭两箭、日家紫白交中气换、巡山罗睺死符六害、贵人时昼夜、吉星到坐山、新入口大扫除剪指甲、岁活禄马、四月六月不兴土功、起命活禄马五鼠遁与五虎遁。
- 《铅弹子》Q77 已定只提示、尚未做进去的四条：贵人会窠、运用贵人到山、驿马兼向、暗冲神煞（要升规则集版本，另做）。

## 2026-12-15 · 规则集 1.35.0 本命真禄马贵人（claude/zhen-luma-gui，基于 claude/tips-1340 fb8461f）
- 创始人要真贵、真马「弄好，没依据就去查」：依据在《协纪》卷三十四、卷七（《永吉》卷七、《鳌头》卷五、《选择求真》卷四同），见 `docs/rules/R-YXJ-1Y0-001.md`。
- 排前覆盖面大（抽样 86.9% 的「山×生年×日」），因为年月柱一个节气月里不变——作用是分年分月，同月日子之间先后不变；如嫌多可只取「今年」或只取「到坐山」，要创始人定。
- 同分支：推算新工具「大门与水路方位」（选风水）。原判「按来龙、换坐山没依据」只对五鬼运财成立，其余各法各书有按向／坐山的明文，见 `docs/sources/books/B091/xuanfengshui.md`。
- 待创始人知道：择日代码坐山忌日里的八山官鬼按后天三山归卦，与《永吉》「不管三山」、《铅弹子》纳甲两说不同（工具里三说并列，择日未改）。
- 要等 PR #23（1.34.0）先合；本分支在它之上。

## 2026-12-15 · 规则集 1.34.0（D-0031，claude/tips-1340，基于主线 579c892）
- 1.33.0 已经 PR #22 合进主线（合并提交 579c892）。
- 创始人：「只提醒」没人看，要放进结论 → 选「分轻重」。`tipKind`（almanacShared）按判语文字分说忌／说吉／纯说明；`zongOf`（server/almanac.ts）排序键第二项＝说吉−说忌，说忌 ≥2 条降一等。新加只提醒的话时注意：措辞决定它算哪一类（写「只说明、只作资料」就不进结论）。
- 页顶「这件事的说明」：纯说明＋本月每天都一样的话（PickView `shuoTop`），详情不再逐日列。
- 约 55 条旧场景测试的日子被这次降等改到：能换日子保原意的换了日子，换不了的改期望并注「1.34.0（D-0031）」。
- 三处已定（创始人 2026-12-15 授权按专业口径定，见 D-0031）：冲家人本命、冲坐向不参与叠加；交节封顶平后仍可叠降到凶；升降逐步说明叠讲究放最后。交节前按上个月重判同样叠讲究（`stackTips`）。时辰一层核过叠不到两条，不改。
- 旧暂存 ui-audit-wip（2026-12-10，界面触控区、对齐等约 23 行未进主线）已原样存为远端分支 `claude/ui-audit-wip-20261210`，本地暂存清掉。

## 2026-12-15 · 规则集 1.33.0（D-0030，claude/audit-20261215）
- 创始人裁决：天星地曜并入坐山忌日降一等；《铅弹子》分三层（本命座日柱降等，喜的排前、煞的排后，其余提醒）。规则记录 R-YXJ-1W0-001～003，裁决 `docs/decisions/0030-tianxing-diyao-qiandanzi.md`。
- 《铅弹子》紫白录入表核对完：13 处全是原书印误（B091 yiwu Y33–Y46、Y160–Y162），程序用推算值。
- 排前排后走相主分（`XiangzhuResult.rank`，已算进 `score`），不改等级。
- 仍未裁决：《永吉》卷八按山消灭煞、燥火时。

## 2026-12-15 · 全面检查（claude/audit-20261215，基于 claude/r20-fix b740447）
- 第二十轮分支已经 PR #21 合进主线（合并提交 14b3a2d），线上 `index-UiWtkAFZ.js` 与本地按主线构建一致。
- 报告 `docs/AUDIT-20261215.md`（十节：古籍去向、遗漏与修复、新功能、历法、引用、iOS／网页、官网、测试、未解决）。
- 《永吉通书》卷八每山天星地曜忌日、《铅弹子》坐山紫白生旺退死：已裁决做成 1.33.0（见上节）。
- 不做（无依据）：《铅弹子》「选风水」按来龙论，不能换成坐山；真贵、真马书分两说且自注存疑。

## 2026-12-15 · 第二十轮回归 22 条、D-0029 提醒折叠（claude/r20-fix，基于 claude/r15-merge 1c9e19d）

- 改动见 CHANGELOG 同日条目。只改说法与前端显示，规则集仍 1.32.0，服务器等级与基线不变。
- 做寿材上马杀日只能在手机上算（要实际岁数，服务器不收生日）：`src/domain/shangma.ts` 的 `shangmaFix` 是唯一入口，PickView 里所有用到选日子判语的地方都取修过的那份；以后新加用到做寿材等级的地方也要过它。分享链接带 `sm=1`，服务器签名只许往下压到凶。
- D-0029 判别在 `almanacShared.ts` 的 `tipOnly`、`yearWide`（按文字认）；新写「只提醒」类提醒照这个说法写，自动进折叠。
- 发现未改（规则判定，待创始人看）：无。

## 2026-12-15 · 网页收款打通（PR #18、#19 已合并上线，上一个已知提交 74282f6）

- 专题页已上线（黄历 PR #16、官网 PR #16）：线上 113 页 × 320/375/1280 × 简繁扫描 0 处；http 已 301 到 https（创始人在 Cloudflare 开了 Always Use HTTPS）。
- 正式收款链路（创始人实付一笔月度试用验证，Stripe 显示 Trialing，黄历显示「月度会员 · 至 2026年12月21日」）：
  - Stripe 正式：`问卦•黄历 月度会员` $5.99/月 `price_1UjrpVCSRpJPE1R1m5OSkfby`，`年度会员` $29.99/年 `price_1UjrphCSRpJPE1R1Mx5exwRq`；RevenueCat 导入时各加 7 天试用，挂在 Offering `Huangli` 的 `$rc_monthly`／`$rc_annual`（网页公开 key 实查通过）。RevenueCat 里这两个商品的 Display Name 仍是旧的「US$14.99／69.99 monthly」，后台改不了，付款页用 Stripe 商品名，不影响。
  - 权益标识后台建成 `Huangli_Member`（大写）：代码改为不分大小写（`huangliOf`、`huangliActive`）。
  - Worker 机密 `REVENUECAT_SECRET_KEY`：创始人 12-15 重新生成（V1）并设好；不设则黄历会员一律当免费。`REVENUECAT_ALLOW_SANDBOX` 不设。
  - 「管理订阅」：直接接 Stripe 时 RevenueCat 不给 managementURL，改为打开 Stripe Customer portal 登录页 `STRIPE_PORTAL`（已开取消、换卡、账单）。门户「Business information」的条款、隐私、返回地址待创始人填。
  - 正式网站「恢复购买」不认沙盒；同一账号沙盒与真订阅并存时取真订阅。
- 未做：付款页是英文（代码传了 zh_Hans，Stripe 结账页未采用），待查；vitest 机器忙时有「Timeout calling onTaskUpdate」，为几个老的长测试，测试本身全过。

## 2026-12-14 · 按事看吉日专题页（claude/zeri-pages，上一个已知提交 cc4dfa7）

- 起因：创始人拿来一份官网与推广方案，问哪些值得做；定下先做「按事看吉日」专题页、介绍页补问答与繁体地址、发帖稿（https 跳转创始人自己在 Cloudflare 打开「Always Use HTTPS」）。改动见 CHANGELOG 同日条目。
- 上线顺序：**先合本仓库**（黄历 Worker 有了 `/zeri/*`），再合官网仓库分支 `claude/huangli-zeri`（worker.js 转发 `/huangli/zeri*`、robots.txt 列专题页站点地图、sitemap.xml 加目录页、介绍页同步）。反过来的话 `/huangli/zeri/` 会落到网页版首页。
- 专题页只给免费那一层；放多少由创始人定（`server/zeri.ts` 文件头）。改了免费预告的口径，这里自动跟着变。
- 改了专题页文字或样式：跑 `node e2e/zeri-scan.cjs <网址>/huangli` 应为 0；`tests/zeri-pages.test.ts` 管内容与不露内部字样。
- 没做：Google Search Console 验证与提交站点地图（要创始人的 Google 账号）；访问统计（要定用哪家并改隐私说明）；节气页、日期页（判断为暂不值得）。

## 2026-12-14 · 交互逻辑全面自查、介绍页文案（claude/ui-polish-4，上一个已知提交 5091416）

- 起因：创始人发现今日「常看 → 编辑」删加事项后关不上，要求「所有逻辑要检查」。改动见 CHANGELOG 同日条目。
- 两个自查脚本入库，改界面后都要跑，都应是 0：
  - `e2e/interaction-audit.cjs <网址>`：每页逐个点开带 aria-expanded／aria-haspopup 或字面像「编辑、设置、更多、添加…」的按钮，翻到展开内容最底下看还能不能收、Esc 能不能收、收了是否复原，兼查点了没反应、`<details>` 打开是空的、脚本报错。默认 390、1280 宽，16 个页面；会员（5181）、免费（5244）各跑一次。对线上旧版能抓到「常看 → 编辑」关不上。
  - `e2e/orphan-audit.cjs <网址>`：全部事项 × 320/390/768/1280 × 简繁，段落最后一行只剩 1–2 个字、「[object」「undefined」「NaN」、横向溢出。按字的中线认行（繁体常落到后备字体，上沿差几像素）；报出时写出末行和上一行末几个字。
- 新的共用件：`src/ui/motion.ts` 的 `backIntoView(el)`（收起长内容后标题若已在顶栏下或屏外，翻回来）；`common.tsx` 的 `FoldEnd`（长折叠段底部的「收起」，全站同一个样子 `.fold-end`；典籍页另有 `dianji/FoldEnd.tsx` 是同一做法的典籍样式）。新加很长的展开块，底部放 `FoldEnd`。
- App 级：按钮打开的账号页压一条同地址历史记录，返回先关它；滚动位置记在当前历史记录 `history.state.y`（停 250ms 记一次），返回、前进到看过的页时恢复，`history.scrollRestoration = 'manual'`。选日子的列表视图、全年列表等记在 `history.state.pv`。
- 已知没做：320 宽大字号今日页「看周六」仍藏（第六轮 L-22 的取舍）；从今日的常看点进选日子，日子显示「已选」而不是「当前」（链接与普通带日期链接一样，PickView 里有 shortcut 注释）；日课单非会员的「没改动」比较不看生肖、坐向、生日（会员照常全比，ProView 有 shortcut 注释）；推算页填错后焦点移到日期框，iPhone 上可能直接弹出日期轮（模拟器核对见下）。
- 测试默认超时改 180 秒（vite.config.ts）；整套并行跑偶见「[vitest-worker]: Timeout calling onTaskUpdate」，是机器忙时测试进程通信超时，不是用例失败。

## 2026-12-14 · 自查遗留项收尾（claude/ui-polish-3，上一个已知提交 c8d26c8）

- 改动见 CHANGELOG 同日「自查遗留项收尾」。新写长段说明文字照样套 `tidy()`（现在可直接传任何节点，非纯文字原样返回；默认 6 字以上才处理）。注意：用模板字符串拼进 `tidy()` 的值必须是字符串，JSX（如 `bedLink` 链接）要放在 `tidy()` 外面，否则会显示「[object Object]」。
- 段尾单字自查脚本已于 ui-polish-4 入库为 `e2e/orphan-audit.cjs`。
- 创始人 2026-12-14「全部合然后上线最新」：官网仓库 PR #14（含 PR #13）已合，Wengua_Meihua main @ 4746585，Cloudflare wengualabs、wengua-app 构建成功。线上已核：/meihua/、/about/ 301 到不带斜杠地址；/meihua/assets/…、/app/assets/…、/app/x/assets/…、/app/icon.svg 回 JS/SVG；/meihua/、/about/、/app/、/huangli 渲染正常、无 4xx 与脚本错误；/huangli/ 与本仓库 `site/huangli/index.html` 逐字节相同，截图哈希一致，没有银联一句；隐私、条款为「日课单」。
- 官网仓库 validate 工作流（scripts/build-promotion-pay.mjs lost-pet-recovery「Pet author full-read receipt is missing or stale: hex-001」）自 12-09 起 main 每次都失败，与黄历无关，不挡部署；属原仓库。
- 未合：本仓库 PR #1（12-10 旧稿，合了会退回旧页面）；官网仓库 PR #11（draft，勿合并）。

## 2026-12-14 · 合进主线并同步官网（claude/site-sync-20261214，上一个已知提交 e17d752）

- 创始人 2026-12-14「全部合，推送部署新网站」：PR #11（claude/ui-polish-2）已合进主线 e17d752，Cloudflare 构建成功；线上 /huangli/app/ 的 index-Bd0Pn5x8.js 与本地 build:site 相同，day、entitlement、sw.js 200。
- 介绍页付款说明照官网仓库 PR #13（黄历 D-0024 第 27 条）去掉「银联」一句，繁体字表重做；本仓库 `site/huangli/` 与官网仓库分支 `claude/huangli-site-sync-20261214`（基于 PR #13 头 ccab534）的 `site/public/huangli/` 逐字节相同，截图换成 12-13 重拍的版本。App 开通卡 `PAY_NOTE` 同改（原仍写银联，与第 27 条不符）；创始人在 Stripe 核实银联后，两处一起加回。
- 官网仓库 main 的合并（部署 wengualabs.com/huangli）需创始人放行；合并后在线上复核字体、截图、简繁。
- 未合：本仓库 PR #1（claude/site-huangli，12-10 旧稿，与现稿冲突，合了会退回旧截图与旧文字）；官网仓库 PR #11（标明 draft 勿合并）。

## 2026-12-14 · 续审收尾（claude/ui-polish-2，上一个已知提交 92bc097）

- 改动见 CHANGELOG「续审：外部复验表剩余项…」。复验表本地能做的 D56、D19、V18 已改，V01 当前版本不复现。
- 官网介绍页 `site/huangli/index.html` 这次改了三处（日课单一节按钮排版、两处句尾不拆行），与官网仓库 Wengua_Meihua main 的 `site/public/huangli/index.html` 不再逐字节相同；要上线需在原仓库重新接入（docs/site/INTEGRATION.md），由创始人定。截图未变。
- 新 `src/ui/tidy.tsx`：中文句尾、书名不断行。新写的长段说明文字可以直接套 `tidy()`（只接纯字符串）。
- 已合主线（见上一节）。
- 仍待真机、真人的项目同上一节。

## 2026-12-14 · 合并主线进 claude/ui-polish-2（上一个已知提交 c39c1c3）

- 主线 `claude/huangli-bootstrap` 已到 5474e09（PR #8、PR #10 已合，规则集 1.29.0）。本分支合进主线后，与主线只差本分支的界面修订（10 个提交）、这次的合并与四处自查修正，内容见 CHANGELOG 同日一节。PR #8 已合进主线，不用再关。
- 官网仓库 Wengua_Meihua 的 main 已到 22fe4e15c（含 c17838a），`site/public/huangli/index.html` 与本仓库主线 `site/huangli/index.html` 逐字节相同。
- 线上发现、不在本仓库：`https://wengualabs.com/meihua/`、`/about/`（多一个斜杠）整页空白。根 SPA 用相对路径 `./assets/…`，多了斜杠就去 `/meihua/assets/` 取脚本，服务器回的是 HTML。`/support/`、`/privacy/` 会 307 到不带斜杠的地址，所以正常。修法（任选一种）：worker 对 SPA 路由也去掉结尾斜杠；或 vite `base: '/'`。属于原仓库，由创始人安排。
- 外部复验表（234 项，2026-12-14）未过的大多要真机或真人：实体 iPhone、Android、微信、VoiceOver、iPad 分屏、4K、Windows Edge/Firefox、真人试用。本环境做不了，仍待验。
- 新增自查脚本 `e2e/clip-audit.cjs`（被裁切的按钮、字）；`e2e/page-audit.js`（对比度、点按区、横滑）照旧。

## 2026-12-13 · 合并 PR #8 进 claude/ui-polish-2（上一个已知提交 4364014）

- 把 PR #8（`ios-check/wengua-polish-20261212` @ eaae069：官网介绍页改版、选日与分享纠错、五频道、日课排期、典籍阅读；配套官网 Wengua_Meihua#12）合进本分支。冲突怎么取舍见 CHANGELOG 同名一节；办事地时区以 PR #8 的「按套记、连城市一起记」为准。
- PR #8 仍开着、指向主线。本分支合主线时它的内容会一起带进去；PR #8 可在本分支合入后关掉，或先合 PR #8 再合本分支（两者已无冲突）。由创始人定。
- 上一节「最好的一天按正文折行」当时没生效（权重低于全局按钮 keep-all），本次改正并量过。
- 官网样图截图时刻改为北京 6:30（PR #8 加了「时段已过」提示，10 点拍会出「辰时已过」）；14 张按合并后界面重拍。
- 本机同时有别的会话在跑 vitest、Playwright 和另一台模拟器，负载 300–500：整套 vitest 有长测试超时（逐个重跑都过，见 CHANGELOG），模拟器一度连主屏都画不出。负载正常时应再跑一遍整套 vitest 确认。

## 2026-12-13 · 界面清单逐项收尾（claude/ui-polish-2，上一个已知提交 6d7234e）

- 改动见 CHANGELOG「界面清单逐项收尾」。docs/ui 第二次回归清单里 U-5、U-6、U-7、U-9、U-14、U-15 与 J-02～J-14 逐项核过并标了现状。
- 全站自查脚本（对比度、点按区、横向溢出）：`apps/huangli/e2e/page-audit.js`，在浏览器里对当前页求值（用法见文件头）。
- 官网样图已重拍到 site/huangli/img/，正式站要等原仓库重新接入才换（docs/site/INTEGRATION.md）。截图脚本现固定北京时区。
- 本批验证是在仓库副本里跑的：本机弹出 macOS「访问文稿文件夹」授权框未答，凡要列出 ~/Documents 的工具（vitest、vite build、Playwright）在仓库里都会卡住；副本里 vitest、`build:app`、`cap sync ios`、xcodebuild 均过，模拟器重装逐页对过网页。`e2e/today-fold.cjs`、`e2e/pro.cjs` 本批**没跑**（Playwright 同样卡住）——授权框答完后先补跑这两个。
- 仍是取舍、没改：320 宽大字号今日「看周六」藏（L-22）；特大字号选日子首屏看不到日子格（U-3）；大字号今日首屏四样（U-13 分档）。

## 2026-12-13 · 界面细节第三批（claude/ui-polish-2，上一个已知提交 ed8240f）

- 改动见 CHANGELOG「界面细节第三批」。J-16、J-17、J-18、U-10、U-13 已改；U-3 标准字号已改、特大仍是取舍；U-14 只去掉竖排里的时区代码，整张缩放未动；U-15：「冲新郎」那句上移；手机上选了某件事时通用宜忌整栏默认收起（创始人让界面账户定）；撕页小章「理发剃头 上吉」去掉（和第一句重复），等级字在第一句里上色，依据卡标题照留（创始人 2026-12-13 让界面账户定）。
- `e2e/today-fold.cjs` 新增 `HL_FS`（字号 0–3）、`HL_HEAVY`（两组虚构重资料）、`HL_DAYS`（逗号分隔日期）；四样的要求按字号分档（特大三样、超大两样）。`e2e/zw.cjs` 的 L-12 只查标准字号。
- 本批与之前的 bb895b4、5bd2461、664a010、ed8240f 一起推送到 `claude/ui-polish-2`。

## 2026-12-13 · 界面细节会话续（claude/ui-polish-2，上一个已知提交 5bd2461）

- 改动见 CHANGELOG「界面细节续」。bb895b4、5bd2461 与本次提交目前仅本地，未推送。
- iOS 打印桥已在模拟器实测（八字合婚结果 → 系统打印框，7 页预览）；导出分享、典籍页、账号与字号面板仍待逐页对照。
- 已合并主分支（PR #9，规则集 1.28.0；创始人 2026-12-13「必须 match」）。办事城市时区与按套「我家」钟点并存：chosenZone() 先看当前这一套记的北京时间，再看全站城市；setZone 同时改当前这一套。合并后本地与正式接口日签逐日一致；时辰「怎么合看」一句（190794c 改的说法）要等本分支部署后两边才一致。
- 未做：J-16、J-17、J-18、U-3、U-10、U-13、U-14、U-15。

## 2026-12-12 · 界面细节会话（claude/ui-polish-2，基于 ce04e68）

- 改动见 CHANGELOG 同日「界面细节」一条。目前只在本地，未推送。
- 已复核今日页 320／402 宽、四档字号、深浅色；报告里的跨年日期栏（2027-07-12，两个「今天」按钮）四档无重叠。
- 待办：两项在 ce04e68 上就失败的测试（pick-filter、round13-fx4）需查清是否和当天日期有关；iOS 模拟器实测打印、导出分享、启动图；docs/ui 里 U-3、U-6、U-7、U-10、U-13–U-15，以及 J-03、J-06、J-09、J-11–J-14、J-16–J-18 仍未做。

## 2026-12-12 · 续改与验证范围

配套官网 [PR #12](https://github.com/turnupmason/Wengua_Meihua/pull/12) 的产品页和隐私说明已同步。两条分支分别验证，不以正式站替代预览。第 16 次 Actions 只代表 63bdc0c，此后以新提交的产物为准。

- 在 apps/huangli 用会员与游客开发服务分别运行 e2e/iphone-layout.cjs、iphone-navigation.cjs、iphone-december.cjs。布局脚本每种身份实测三机、四档、五日，每次从竖屏进入两种横向尺寸并回竖屏。大字允许滚动，首屏四项另测。
- e2e/pro-templates.cjs 覆盖六模板与两种模式。先用虚构资料核对导入冲突和旧版定稿，避免用真实备份。
- 选日二维码新增签名时差，旧签名兼容。客户端与服务端需同版部署。今日链接只带日期和时差，接收端按自己的资料重算。
- iOS 工作流先单独上传 ios-native，再传 ios-fold 与 ios-check。官网需要从另一仓库预览。本轮只验证本地模拟账号，不能据此验收 Apple 登录、沙盒扣款和恢复、日历导入、实体机或打印机。

## 2026-12-12 · 官网、黄历与 iOS 体验改版（基于 24232ca）

- 分支 `ios-check/wengua-polish-20261212`，配套官网 [PR 12](https://github.com/turnupmason/Wengua_Meihua/pull/12)。未修改历法规则、订阅价格和权限。
- 保留手选日期，周末筛选同步推荐与分享，海外时间提示随日期更新。新增五频道导航、105 项查找回归、日课排期校验、七项推算说明、典籍续读及手机布局回归。
- 续改（前一提交 `9b9a673`）支持把做七排期导出为本地日历文件，沿用表中十个全天日期，周年按农历计算。
- 网页构建、App 构建与 Capacitor 同步通过。Xcode 模拟器与实机另验。见[逐项记录和截图](ui/review-20261212/README.md)。

最后更新：2026-12-12 · 第七轮试用修复与两次独立回归后（第 000 节）；此前 2026-12-11 · 第三次独立回归后（第 00 节）。第 000 节是最新状态；以 `git log` 为准。

## 000. 最新状态（2026-12-12，非界面会话；先读这里）
- **2026-12-14（D-0028 补落）**：分支 `claude/r1300`（上一个已知提交 `7bfb95ec`，目前仅本地）把 1.32.0 CHANGES「未做」各题全部落实（R-YXJ-1V0-009～014；只提醒、说明、数据更正、结案，等级 0 变动，版本仍 1.32.0）。Q57 没有看原页图像（本机无 B007 PDF），据重录稿与推法；Q77 本命座、到山刑害、紫白煞退气、排序加分等推法未定的只记文档。逐题去向见 `docs/rules/CHANGES.md` 1.32.0「补落」。
- **2026-12-14（D-0028）**：分支 `claude/r1300`（上一个已知提交 `711ac1f4` 决策记录，目前仅本地）把 D-0028「全部按推荐」Q01–Q110 做成规则集 `yuxiaji-compat@1.32.0`（R-YXJ-1V0-001～008；对照表综合等级 3235 个「事×日」变，见 `docs/rules/CHANGES.md` 1.32.0）。只提醒、只改说明的一部分（Q03、Q04、Q15、Q24、Q25、Q37、Q38、Q51、Q53–Q55、Q57、Q58 第 3、4 条、Q59–Q66、Q68–Q82）未落，下一版接着做；Q111–Q115 归别的分支。
- **2026-12-14（续）**：分支 `claude/r1300`（上一个已知提交 `6045f90c`，目前仅本地）接着做完交接文件 `docs/HANDOFF-20261214-guji-r130.md` 第三节第 1–3 条：B050 下册疑误补丁落库（`b178ba3e`，不升版本）、B050 汇总（`6045f90c`）、D-0027 做成规则集 `yuxiaji-compat@1.31.0`（上册各事忌例表照三级、纳采纳婿周堂、本命三杀回头贡杀、生年干支几条、婚嫁旧俗提醒、新入口裁寿衣共 117 件；对照表 522 个「事×日」变、全部变差；规则记录 `docs/rules/R-YXJ-1U0-001～008`，测试 `tests/rule-1310.test.ts`）。AI 推定待创始人确认的逐条列在各规则记录「AI 推定」行。婚嫁旧俗讲究的家庭版折叠界面未做（交界面账户）。
- **2026-12-14**：D-0026 做成规则集 `yuxiaji-compat@1.30.0`（分支 `claude/r1300`，基于 `68701bb`，WIP `2a1aaac` 之后接着做；目前仅本地）：营造各表整张照三级、真灭没、日月食、灵屋附葬修方四入口、做寿材上马杀与建破魁罡年、核查报告其余各行、N4／N6／N7／N8、地空。规则记录 `docs/rules/R-YXJ-1T0-001～010`，同说补核 `candidates/B050-TONGSHUO.md` 1.30.0 节，CHANGES 1.30.0 节；待创始人确认的几处写在各规则记录「AI 推定」。
- 集成分支 `claude/r14-merge`（上一个已知提交 `5983585`）＝`claude/qiming`＋第七轮试用（61 人）后两批修复（fix14／fix15 七组、fix16 九组）＋两次独立回归（regress9、regress10）后的修复。规则集仍 `yuxiaji-compat@1.27.0`，等级、基线不改。
- **2026-12-13～14**：创始人裁决 D-0025（《剋择讲义》下册 22 题＋追加）做成规则集 `yuxiaji-compat@1.29.0`：三级口径（大忌不能用、俗忌降一等、他书同说不能用、可制提醒；证据 `docs/rules/candidates/B050-TONGSHUO.md`）、丧葬营造入宅开业补忌、按事忌时、落枕空收窄、正八座按当年、四维兼向三煞、冬至年克换用（并修冬至日期取错）、入宅周堂只提醒、其余周堂最多降一等、天牛守冢降一等；新入口拾骨、立碑、安灵、修生基（共 112 件）；专业版日课单「当天回避」；新加一套我家按手机所在地钟点；免费也显示三娘煞；时辰与胎神的校勘话不上页面（只留典籍）。第十二、十三轮独立回归后修完；vitest 2495 passed；e2e flow 36、pro 122、no-code-leak 0；全站扫 660 页次无真问题；iOS 云端第十八次（5f0892c）108／108。
- **2026-12-12 晚**：D-0024 已做成规则集 `yuxiaji-compat@1.28.0`（鳌头一书一票、董公细判记票、破土不算安葬、入殓出殡百日宴入口、往亡归忌不升回、祭祀按过世的人、胎神排后、婚嫁鬼月排后、未婚单人事时辰、本命日提醒、自刑不算）＋说法功能（宝宝日课家用版客户单、出行页顶、三娘煞、我家按套记国内海外）；第十一轮回归 41 行 0 不过，已修。原仓库官网文字 PR：turnupmason/Wengua_Meihua#13（待创始人合；带进一句银联说明，合前可删）。《剋择讲义》下册逐页整理完，ZHENGLI 第十六节 84 条待定（问题清单 20 题）。入殓、出殡暂依《永吉》卷十三，待第十六节裁决后据本书补全。
- **创始人 2026-12-12 已裁决 28 条（D-0024，`docs/decisions/0024-round7-caijue.md`）**：要改等级、排序的照第四节流程做成规则集 1.28.0；说法、功能的照改；原仓库文字另开分支交创始人合。
- 第七轮报告：`docs/feedback/2026-12-11-第七轮.md`（老用户 8.04→8.58，降 0；新用户 7.2）。待创始人定 28 条：`docs/feedback/2026-12-11-第七轮-待定.md`（鳌头一书一票、董公细判记票、破土算不算安葬、往亡进不进候选、百日入口、头七按谁、胎神口径、首屏放不下时挪哪句等）。
- 界面：本会话代改的在 `docs/ui/2026-12-11-非界面会话代改的界面.md` 第 5、5b、5c 节；待界面账户的在 `docs/ui/2026-12-11-第二次回归-界面问题.md`（U-3、U-5–U-7、U-9–U-11、U-13–U-15，J-01–J-18）。
- iOS 云端（`ios-check/run-*`，真 Safari 自己量首屏四样）：第十一次 be58847 iPhone 17 只差 1 个（已修），开发服务器中途退出（已修）；第十二次 02f6535 量全 107 个差 1 个；**第十三次 5983585：iPhone 17、17 Pro、17 Pro Max × 不填／一个人／夫妻孕妇／带孩子长辈／夫妻常看 5 件／带孩子常看 5 件 × 6 个难日子，108／108 全过，最小余量 7px**；真 App 三机型今日页截图正常。
- 创始人「弄完一系列没问题就自动合进主线」：iOS 首屏、vitest、build、e2e 过了就把 `claude/r14-merge` 合进 `claude/huangli-bootstrap`（推送即部署 wengualabs.com/huangli/app/）。
- 仍待创始人：App Store Connect、RevenueCat、Stripe 的 7 天试用设置；开通卡「网页版银行卡」银联能否付（待定第 27 条）。

## 00. 最新状态（2026-12-11，非界面会话；先读这里）
- `claude/qiming`（上一个已知提交 `3ab99d8`）：第二次独立回归后四组修复（jt3、pk3、pr3、fx3）＋界面三处代改（r12-ui）＋第三次独立回归（`scratchpad/regress8/t1–t3`）后的修复（fx4 与主会话小修）。规则集仍 1.27.0。vitest 1791 passed，build、e2e 过。创始人 2026-12-11「弄完一系列没问题就自动合进主线」——合主线前要 iOS 云端检查（ios-check/run-5 起）首屏过。
- 界面：界面账户 usage 用完期间，创始人授权本会话只改影响第七轮试用的界面；改了什么见 `docs/ui/2026-12-11-非界面会话代改的界面.md`，待界面账户的见 `docs/ui/2026-12-11-第二次回归-界面问题.md`。
- 第七轮 AI 试用进行中（2026-12-11）：新用户 x11–x20（25–35 岁）＋第六轮老用户 51 人复测；说明 `scratchpad/users7/BRIEF.md`，摘要 `scratchpad/round7/`。完了整理问题、修、回归、合主线（创始人「期间不要停」）。
- 仍待创始人：App Store Connect、RevenueCat、Stripe 的 7 天试用设置；「做到人人愿买」的通过标准。

## 0. 最新状态（2026-12-10，界面改版会话；先读这里）

- **已上线**：创始人 2026-12-10「合进主线上线」，`claude/merge-qiming-ui`（= 界面改版 ＋ qiming 七天试用与 1.27.0 ＋ App 文案审查 ＋ 官网介绍页同步）经 PR turnupmason/Wengua_Huangli#5 合入主线 `claude/huangli-bootstrap` @ 7ed1fb6。线上新包 `index-DLXEJDWD.js` 已核：「3 天」「新账号登录」「出日课」「师傅版」「各书判定一览」「本 App」均为 0，「日课单」在；/huangli/api 正常；iPhone 模拟器看过（老用户第一次打开可能先看到离线缓存的旧版，刷新即新版）。
- 官网 PR #10 已由创始人「合并上线」（原仓库 main e6a13375），PR #7 已关。
- App Store：现有 App 记录「问卦 · 梅花易数」（iOS 1.0 准备提交）留给梅花易数；黄历另开一条（RELEASE R6、R7），内购试用 7 天（R9 已改）。
- 七天试用：创始人 2026-12-10 确认梅花易数 App 与 RevenueCat 也是「先免费试用 7 天、每账号一次」，官网 PR #10 照此写。代码已在本分支；App Store Connect、RevenueCat、Stripe 的 7 天设置记为「待创始人」，本会话看不到后台，未核对。原仓库 PR #7（条款、隐私写 7 天）仍开着。
- 官网 PR #10（`claude/site-redesign`）c82db0b 有前 12 条；e6c7f99 已含 7 天、删「42 天」、全站文案审查；`site/huangli/` 已同步（7f2f329），PR #7 的内容已全部在 PR #10 里，合 PR #10 后可关 PR #7。线上仍是旧版，等创始人决定合并。
- 梅花易数界面对齐（同一套骨架、各自气质，创始人 2026-12-10「按这个做」）：原仓库另开会话 meihua-design-align，独立分支、只开 draft PR；共用深色底色待三边一起定。
- 待创始人看：server/ 里还有几句会显示给用户的同类话（改要走规则流程）：yuxiaji.ts「只作民俗参考；《玉匣记》无求嗣专篇，此据…」、「（闽台通书口径，只作提醒）」、shichen.ts「…只作参考」、today-extra.ts「神煞名照原书…」；典籍书页 B092「下面照实转述」、B090「照实介绍」、B094 指向隐藏小节的一句。

## 0b. 上一版最新状态（2026-12-09）

### 0.1 线上与分支
- **【下次先看】第六轮修改到哪了（2026-12-09 晚）**：`claude/qiming` 上一个已知提交 `a942eb1`（规则集 1.27.0，vitest 1621 passed，e2e flow／pro 过）。已合：第一轮六组（r9-*）＋第二轮回归后修复 5 组（r10-fx、r10-gz、r10-pr、r10-zw、r10-jia）＋午时前半段只给婚嫁。今日组第二轮 `claude/r10-jt`（ed8fd84）也已快进合入（vitest 1650 passed，首屏 98 个状态全过，no-code-leak 212 页过；交付 `scratchpad/fix11/jt2.md`）。第二轮六组全部合完。
  - 独立回归第一次结果（`scratchpad/regress6/`）：第六轮 551 条过 428、不过 61；第五轮已修 561 条过 543、不过 15；新发现 59。不过与新发现已全部派给第二轮修复（`fix11/BRIEF2.md`，各组交付 `fix11/*2.md`）。
  - **下一步（创始人 2026-12-09：等用量恢复再做）**：缩小版第二次回归——只走这 135 条（`regress6/FAILS.md`、`regress6/NEW.md`）加按改动页面抽查第一轮已过条目，约 5 组；版式类（浮条、顶栏、首屏、日历首屏、红单预览）等创始人新界面合入后再一次性回归，同时重量首屏四样、重拍官网样图（`docs/site/site-shots.cjs`）。全部过了才问创始人合主线。
  - 创始人正在另一处更新界面（UI），代码里出现界面变动属正常；合并时保留创始人的界面，只套文字与逻辑。
  - 待创始人：原仓库条款 PR turnupmason/Wengua_Meihua#7（7 天试用、隐私照实写合婚发什么）；后台设 7 天试用（App Store Connect、RevenueCat、Stripe）；梅花易数 /meihua 价格段要不要标即将上线、/api/reading 要不要关。
- **梅花易数「即将上线」（2026-12-09，创始人「合并上线」）**：原仓库 turnupmason/Wengua_Meihua#8 已合并（main `8a89c36ce`），总开关 `apps/mobile/src/domain/launch.ts` 的 `MEIHUA_OPEN = false`；官网首页、/meihua、问卦 App 的发起问卦入口全部关闭，标「即将上线」；登录、会员、条款、黄历入口照常，旧问事录只读；断语与 /api/reading 未动。线上已核（首页、/meihua、/app 无可发起问卦的入口）。静态页 site/public 读不到开关，重新开放时要手工改回（见 launch.ts 注释）。待定：/meihua 价格与「免费能用什么」段要不要也标即将上线；/api/reading 要不要关。
- **第六轮修改进行中（D-0023）**：六组已合进 `claude/qiming`（上一个已知提交 `13dc07c`，规则集 1.27.0，vitest 1556 passed），规则组收尾 4 条（O-06 海外按当地钟点判能用时辰、L-11 术语白话、A-32 叫法、A-18 维持）后做独立回归，再问合主线。原仓库条款 PR #7（7 天试用）待创始人看。需创始人后台设 7 天试用（App Store Connect、RevenueCat、Stripe）。
- **第六轮 AI 用户试用（2026-12-09，主线 cd89939、规则集 1.26.0）**：51 人（新用户 x1–x10 共 10 人，25–35 岁；老用户 41 人，去掉超过 40 岁的家庭用户 11 人）。报告 `docs/feedback/2026-12-09-第六轮.md`（含进步表与七个根因），全量清单 `2026-12-09-第六轮-问题清单.md`（553 条，每条带根因与复发／改坏标记）。老用户 8.25（上轮 7.53，39 升 2 平 0 降），新用户 7.15（上轮 6.65）；上轮问题复核改好 77%（上轮 64%），没改 46（上轮 134），**改坏 11（上轮 8）**，写已修没修 3。创始人本轮定：iPhone 测试机型主力 17／18 及 Pro／Pro Max、最低 16；要确保每轮看得出进步（先收口、结论只一处算、前后一致写成自动测试、每轮进步表）。试用中改正：正式站条款与首页的黄历价（原仓库 PR #6）。下一步：出裁决建议（78 条需裁决）→ 先修改坏与白屏 → 按七个根因收口。
- **2026-12-09 第十一次「合进主线」**：`claude/qiming`（上一个已知提交 `af4a851`）＋创始人再补充，主线快进到本批提交（SHA 见交接回复）。第五轮裁决 D-0022 全部实施——规则集 **1.26.0**（R-YXJ-1P0-001～009：交节当天没有能用时辰封顶「平」、立春交节前时辰冲太岁按旧年、出行归忌往亡与搬家往亡降一等、旬空压过贵登天门、丧事按远近排、满月逢丁前移、刑破害只提醒、孤辰寡宿缺格按推法补；不带我家 307 处「事×日」全部变差，理发时段维持 7–19、出行 5–21），基线 `baseline-yuxiaji-compat-1.26.0.json`；界面：常看的几件、犯太岁提示、合伙人、长辈 4 位与我家 5 套、宝宝日课与开店日课、「建房安葬日课」、嫁娶周堂（只加资料，R-PRO-ZHOUTANG-001）、后项只列前项之后、分享二维码与签名、房子朝向免费试 1 次、解梦每天 1 次、新加坡马来西亚（2026 照官方 PDF、2027）美国假日、起名字库 235 字（照「警示」去 33 字）。诸事不宜日「常看的几件」日常小事没单独列忌标「平」（与总评一致）。胎神方位与大门朝向不算相犯（不加）。
  - Cloudflare 黄历 Worker 的机密 `SHARE_SIGNING_KEY` 已于 2026-12-09 设好（随机 32 字节，只存在 Cloudflare，本地与仓库都没有；要换就 `wrangler secret put` 重设，旧分享链接的签名随之失效）。本机 Node 20 只能用 `npx wrangler@3.114.0`，且要在没有 wrangler.jsonc 的目录里加 `--name wengua-huangli` 运行（3.x 不认 `run_worker_first` 数组写法）。
  - 官网介绍页：创始人 2026-12-09「合 PR #2」，turnupmason/Wengua_Meihua#2 已合并（原仓库 main `815274af4`），wengualabs.com/huangli/ 线上已核（七种日课、建房安葬日课、做七周年、新示例图全部加载，无报错）。原仓库 main 的「validate」检查合并前就一直失败（宠物断语核对凭据过期，与介绍页无关）。
  - 隐私政策（#3）与全产品使用条款（#4）：创始人 2026-12-09「都合并上线」，已合并（原仓库 main `d03c4f847`），wengualabs.com/privacy、/terms 线上已核。黄历 `LEGAL.terms` 改指 wengualabs.com/terms、介绍页页脚加「使用条款」：创始人「都合上线」，黄历主线快进到 `cd89939`（线上新包已含 /terms 链接），原仓库 #5 已合并（main `e27209894`），介绍页页脚线上已核。条款文本未经律师审阅。
  - App Store：**还没上架**，创始人 2026-12-09：这几轮改完、人工 iOS 测试通过后再上架；官网「iPhone 版筹备中」照旧。手机号登录（Supabase 短信）后面再弄。
- **第五轮 AI 用户试用（2026-12-09，主线 0651bbd、规则集 1.25.0）**：52 人（新用户 w1–w10 共 10 人、老用户复测 42 人），iOS 用 Playwright WebKit 模拟。报告 `docs/feedback/2026-12-09-第五轮.md`，全量清单 `2026-12-09-第五轮-问题清单.md`（718 条：可直接改 549、需裁决 134、需提供 6、待核实 85、上大陆前 6、不处理 9）。新用户平均 6.65（上轮 6.2），老用户 7.86（上轮 6.9），无人降分；复核 1204 条改好约 62%、改坏 8。最多人提：搜索口语乱猜（46）、交节当天无时辰仍排最吉（22）、窄屏大字溢出（22）、官网四种日课（31）。等创始人：立春交节前冲太岁按哪年、繁体「台灣時間」转换错修不修、是否已在美区上架、需裁决 134 条；创始人本轮另定：用户大多随手看吉凶与小事、语言问题不处理、渠道美区→大陆＋网页、下轮起 18–40 岁（职业择日师除外）；做七排期整项免费与台湾假日附件核对不做。
- 主线 `claude/huangli-bootstrap` @ `0651bbd`（2026-12-08 第十次「合进主线」：第四轮裁决 D-0021，规则集 1.25.0，R-YXJ-1O0-001／-002）。线上已核对：新包 `index-DCBngMCP.js` 含「室内装修」「破土动工」「做七排期」「家有孕妇」「只按一方算」；sw.js BUILD 已换；/huangli/app/api/almanac/day、month、entitlement 200；免费预告 POST 新事项 zhuangxiu 正常。说明：Cloudflare 上 `claude/qiming` 的预览构建（`wrangler preview`）一直失败（缺 previews 配置），与正式站无关，GitHub 上那条红叉就是它。等创始人：台湾 2026–2027 假日与官方附件逐日表抽查；做七排期是否整项免费（F-38 创始人定维持现在，见 D-0021 追加）；D-0011 Y4 改法、司命入夜 14 个时辰变差、知识数据接口对免费开放，请知悉。
- 主线 `claude/huangli-bootstrap` @ `7ed00d2`（2026-12-08 第九次「合进主线」：第四轮试用清单「先改能直接改的」，已修 415、部分修 83）。Cloudflare 第一次构建（384d1189）构建成功、部署失败：wrangler 校验 Worker 名时 Cloudflare 接口回「未知错误」code 10013，属对方偶发；创始人点重试（4fef8ffd）成功。线上已核对：新包 `index-CXxGU19d.js` 含「最晚能查」；sw.js 注入了 BUILD 与预存清单；/huangli/app/api/almanac/day、month、entitlement 200；免费预告 POST /api/almanac/teaser 正常（2026-12 搬家最好 12/08 次吉）。以后再遇部署失败：先在 Cloudflare 构建页看日志，10013 这类直接重试。
- 主线 `claude/huangli-bootstrap` @ `1bea93a`（2026-12-08 第八次「合进主线」：今日分享图内容多时加高、胎神不重复提孕妇，加文档）。合并后线上已核对：新包 `index-COW_9sgK.js` 含修复（部分边缘节点几分钟内仍返回旧包名）。
- 主线 `claude/huangli-bootstrap` @ `b521788`（2026-12-08 创始人第七次「合进主线」：第三轮裁决实施 D-0020，规则集 1.24.0）。合并后线上已核对：新包含「按哪一套资料」「为谁办」「要留意」「迎亲、拜堂」；免费预告给最好一天（2027-01 搬家 1/23 上吉）；没填「我家」打开选日子不再卡死；375 宽无横向滚动；繁体页无残留简体；离线外壳 sw.js 作用范围 `/huangli/app/` 已接管页面、缓存外壳；典籍按篇读（《鳌头》首篇 91KB，首开 0.95 秒、再开 0.39 秒），会员篇未登录 401。B-30 卷三书页 193 看 PDF 核过，与数据逐字一致。之后 `claude/qiming` 又修了今日分享图内容多时压页脚（未合主线）。
- 会员篇线上已核（2026-12-08，创始人在内置浏览器登录内测账号）：带「¶」路径的 B089 两篇 200、无开通锁，点开到出内容约 0.4 秒（单篇 46–60KB）；最大一篇《鳌头》表 1.9MB（传输 479KB）0.93 秒；《六壬大全》0.84 秒。选日子理发剃头 2026-12-18 丙寅为「平」，有卷三剃头篇提醒，《鳌头》一行按卷三判。
- 仍未验证：竖排红单在 Safari 与实体打印机；手机上导出委托文件、真机与真读屏软件。
- 主线 `claude/huangli-bootstrap` @ `b47dd30`（2026-12-08 创始人第六次「合进主线」，快进合并第三轮试用清单的「可直接改」211 条（已修 196、部分修 14、核实 1）。合并前 837 个测试通过、构建通过、e2e flow 36／pro 60 通过；合并后线上已核对：新包含「US$5.99」「宝宝满月」「网络不好」「胎神」，/huangli/api/almanac/day、/teaser、/knowledge/index、/entitlement 均 200，sw.js 200，375 宽今日页无横向滚动）。之前 `532eeac`（2026-12-08 创始人第五次「合进主线」：规则集 1.22.0 剃胎头、满月酒与满三十天满月日，周公解梦校读。合并后线上已核对：新包含「剃胎头」「满月酒」「满三十天」，/api/knowledge/index 与 /api/almanac/day 均 200）。之前 `923c65c`（2026-12-07 深夜第四次「合进主线」：规则集 1.21.0（D-0019）、繁体、《周公解梦》B097、胎神与孩子生日、婚嫁全年视图等。合并后线上已核对：新包含 zh-Hant 切换、「杨公忌日，已降一等」「全年可办」；/api/almanac/day?d=2026-12-07 黄黑道为黄道（青龙起例）；典籍索引含 B097；/api/knowledge/index 200）。之前 `e22536d`（第三次「合进主线」，快进合并第二轮试用第二批：今日页精简与分享、视觉规范、典籍导航与首篇试读、选日子免费预告、官网重排。合并后线上已核对：新包含「分享这一天」「夜里还有」与 /api/almanac/teaser；未登录取每本书第一篇 200、第二篇与检索 401；/api/knowledge/index 200）。之前 `33ea9b1`：第二轮 AI 用户试用报告与第一批修改；此前 `8019b71` 含 mobile-ui、起名、第八批书、规则集 1.19.0／1.20.0、改价、第一轮试用修改）。合并后线上已核对：新包已上线（含「七部古书里」「超出可查范围」「推算：八字合婚」等新文字），`/api/knowledge/index` 连续 5 次 200，越界日期 400 且页面提示「查不到，已回到今天」，375 宽无横向滚动。**推主线 = 上线**：Cloudflare 自动构建（`npm run build:site`）并部署 Worker `wengua-huangli`，网页版在 https://wengualabs.com/huangli/app/ 。
- 线上已核对（2026-12-07 夜，合并后）：新包已上线（今日页顶部「按要办的事挑日子」、撕页总评、时辰小表）；推算 6 个工具含起名；典籍 51 部；`/huangli/api/knowledge/index` 连续 10 次 200；375 宽无横向滚动。会员内容未登录回 sign-in。
- 官网介绍页在 Wengua_Meihua（线上仍是「四十六部古籍」旧版）；本仓库 `site/huangli/index.html` 已改为五十一部典籍、新价格 $5.99／$29.99、新主标题，交官网会话接入（docs/site/INTEGRATION.md）。本仓库不推那个仓库。
- App Store Connect、RevenueCat 后台价格要创始人改成 $5.99／$29.99（D-0017）；改之前 App 内显示的价格与商店实收可能不一致（网页版尚未开收费，原生壳未上架）。
- 本机 `D:\Wengua_Huangli` 的检出还停在旧的 `0d5558c`，用前先 fetch。

### 0.2 这几天做完的（详见 CHANGELOG 2026-12-07 各条）
- 规则集 1.14.0–1.18.0：六票合看、相主扶山（「我家」）、第七批书修订、年克阴府放宽、十二时辰四家合看（D-0010–D-0014，ZHENGLI 第十二至十五节）。
- 「推算」频道：八字合婚、解梦、古书论日、房子坐向配日子、古书论年。删掉了六壬起课、奇门起局、八字排盘、大字。
- 典籍 46 部；32 个表格页都有新手说明；页面去掉内部计算用语。
- 主线合入了账号登录与会员开通（另一分支做的）。
- 典籍、推算线上可用：构建时由 `scripts/build-kb.ts` 生成 `dist/kb/`，Worker 的 `/api/knowledge/*` 只读现成结果。
- 手机窄屏修了横向溢出（320–680 宽）。

### 0.3 交给另一个账户的（2026-12-07 晚起）
- 提示词：[HANDOFF-qiming-books.md](HANDOFF-qiming-books.md)。内容是起名的书（第八批，B092 起）与「起名」推算工具、手机界面重做、iOS（Capacitor）与网页上架。
- 本账户回来时：`git fetch origin && git branch -r`，看 `claude/qiming`、`claude/mobile-ui`、`claude/ios-shell` 等分支和主线的新提交；再看本节有没有被另一个账户补写「另一个账户做了什么」。

### 0.4 没做完、留给后续
- 官网截图 `site/huangli/img/dianji.webp` 还是旧版，上面有六壬起课，要重拍。重拍后交给官网会话。
- 选日子页底部写「宜忌是把……五部古书合起来看的」，与上面的「七部古书」读起来不一致，要统一说法。
- 时辰：真太阳到向用的是近似办法；二遁八门没列。
- 会员登录后的典籍全文、检索、解梦、坐向配日子，只在本机模拟验证过，线上没用会员账号实测。
- RevenueCat 的 3 天试用还没设（RELEASE R9）；iOS 壳未建（R6–R8，需要 Mac）。
- 选日子不显示「牛马羊」四项（规则集仍是 106 个入口，界面 102 件、12 类；CLAUDE.md 第八节的「106 件事」指规则入口）。
- CLAUDE.md 第二节写的测试数（71 passed）早已过时，现在是 620 passed、1 skipped（claude/qiming）。

### 0.5 等创始人决定的事
- **第四轮「可直接改」已做（2026-12-08，`claude/qiming`，上一个已知提交 `c3a8cb0`，未合主线）**：清单 642 条每条有状态（已修 415、部分修 83、需裁决 89、核实 30、未修 25），开头有核销汇总。等创始人：①说「合进主线」；②看清单汇总一的需裁决条目；③确认 G-34（入宅不列冲宅主女主人的日子）、只办孩子／婚嫁／丧葬不强制大人生日、今日忌栏按常用排与 H-21；④核对加元、澳元、英镑约合汇率。首屏主包涨到 275KB（gzip 约 114KB），下一轮可再拆。
- **第四轮 AI 用户试用（2026-12-08，主线 1bea93a、规则集 1.24.0）**：42 人（新用户 23、老用户复测 19）。报告 `docs/feedback/2026-12-08-第四轮.md`，全量清单 `2026-12-08-第四轮-问题清单.md`（642 条：可直接改 521、需裁决 117、需提供 5、待核实 49；新用户提到 408 条，高 68 条）。新用户平均 6.2，老用户 7.7（上轮 6.8），上轮问题复核 490 条改好 66%、部分 24%、没改 5%、改坏 0。优先：我家称呼随请求上传（隐私）、繁体搜不到、多套推荐时辰、交节当天月柱与等级、竖排红单、分享落地页自相矛盾。等创始人：①先改可直接改的；②需裁决 117 条请看清单汇总一（整年降级、时冲月建、民俗鬼月初一十五、新事项、日课套餐、家庭日课单、人民币与微信支付宝、单次付费等）；③需提供：马新台假日数据、隐私政策黄历一节、网页条款、发票与公司信息。
- **第三轮裁决已实施（2026-12-08，`claude/qiming`，上一个已知提交 `2e08ac6`，未合主线）**：创始人「按建议执行」与追加（D-0020）全部做完，规则集 1.23.0（13 条）→1.24.0（B-30《鳌头》剃头篇）；问题清单 279 条每条有最终状态。等创始人：①说「合进主线」；②提供 J-10 香港通胜底本、J-14《枕中记》全文、I-17 重名数据；③后台：Supabase 短信登录、RevenueCat 本地货币、App Store 价格；④G-32 台湾用事待按书整理后再定。B-30 实施时另加一条「同书宜忌冲突从忌」、「四季午日」读作季月午日，见 R-YXJ-1N0-001。
- **第三轮续改（2026-12-08，`claude/qiming`，上一个已知提交 `96567ae`，未合主线）**：部分修 14 条做完不需裁决的部分；待核实 16 条核完（结论 `docs/feedback/2026-12-08-第三轮-待核实结论.md`）；需裁决 53 条写好建议 `docs/feedback/2026-12-08-第三轮-裁决建议.md`。清单每条加了「状态（2026-12-08 续改）」。等创始人：①看裁决建议，回「按建议执行」或逐条改（会改结论的 12＋1 条走规则流程合成一个版本）；②说「合进主线」再合；③后台：Supabase 短信登录（D-09）、RevenueCat 本地货币、App Store 价格。
- **第三轮「可直接改」已做完（2026-12-08，`claude/qiming`，上一个已知提交 `142c6b1`，未合主线）**：清单每条有状态，开头有核销汇总（可直接改 211 条：已修 196、部分修 14、核实 1）。等创始人：①说「合进主线」再合；②裁决 53 条；③确认 E-01（分享落地页）、K-01（整篇转繁）两条原标需裁决、已照任务做的是否保留；④需提供 5 条（通胜底本、《枕中记》全文等）。线上要用真账号复核：会员典籍首开速度（M-09）、离线外壳在 /huangli/app/ 子目录的作用范围（M-02）。
- **第三轮 AI 用户试用（2026-12-08）**：报告 `docs/feedback/2026-12-08-第三轮.md`，全量清单 `2026-12-08-第三轮-问题清单.md`（279 条，需创始人裁决 53 条）。创始人要求「所有问题都要考虑解决」：按清单逐条修、逐条核销，修完再请 19 人复测。
- **D-0019 追加确认已实施并合进主线 `532eeac`（2026-12-08）**：规则集 1.22.0（剃胎头、满月酒，满三十天满月日）；周公解梦校读；下文五件待确认事项中①–④已由创始人确认，只剩⑤官网截图。
- **D-0019 已实施并合进主线 `923c65c`（2026-12-07 深夜）**：规则集 1.21.0、繁体、《周公解梦》B097、胎神与孩子生日、婚嫁全年视图等（见 CHANGELOG）。待创始人：①审 `docs/rules/R-BABY-draft.md`（剃胎头建议复用理发剃头、满月酒复用宴客开席、剖腹产暂不做；满月按满三十天还是农历满月）；②胎神表 5 天按干支两表改读（丁卯、戊辰、辛未、辛丑、乙酉），请确认；③繁体字形用台湾写法（著、裡），品牌繁体显示「問卦•黃曆」，请确认；④《周公解梦》疑似错字 30 处（B097.md 第五节）与 27 门划分（首段作第一条、拟名「天文」）请确认；⑤官网新稿补浅色截图。
- **第二轮 AI 用户试用（2026-12-07 深夜）**：报告 `docs/feedback/2026-12-07-第二轮.md`（10 人，约 6.6/10）。第十节第一批已做完并合进主线 `33ea9b1`（见 CHANGELOG「第二轮试用第一批修改」）；第二批（今日页精简、桌面加宽、字号对比度、典籍导航、典籍首篇试读与选日子免费预告、官网重排）已做完并合进主线 `e22536d`（见 CHANGELOG「第二轮试用第二批修改」）；官网新稿要补浅色截图（婚嫁选日子、开业、起名推荐，pick.webp、pro.webp 重拍），旧条目「dianji.webp 要重拍」作废（该图已删）；第九节 15 条规则问题待创始人裁决。未核实：Stripe 试用是否要先填卡、到期是否提醒；农历闰月下拉各用户说法不一。
- **AI 用户试用（2026-12-07）**：第五节改进清单已全部做（主会话＋三个助手分支，已合入 claude/qiming）；第四节第 1 条（搬家）已定为只提醒（1.19.0，D-0016）；改价 $5.99／$29.99（D-0017，后台价格待创始人改）。第四节其余 5 条已定（D-0018，规则集 1.20.0）（搬家安床被朝向年家忌整年挡、嫁娶上吉带刑冲与合婚忌年未带进选日子、造葬不看坐山、出日课择时、撕页总评、典籍称「古籍」）；第二节定价建议待定。
- **起名工具**：创始人 2026-12-07 已定 D1（八字选填，知道就用）、D2（古籍规矩不用于起名）、D3（断语显示）、D4（81 数用 B092）、D7（三字名）、D10（典籍收录）、自动配字、五格三书合编、康熙笔画库与带调拼音库（见 docs/decisions/0015-qiming.md）。D6 三才判吉凶、D8 笔画全部还原（2026-12-07 晚定）。待定：D9 改名、D11 重名数据；字库已建（docs/sources/data/qiming-zi.json，8 105 字，康熙笔画与三书已录字 94.5% 一致；说明 docs/knowledge/qiming/起名-字库说明.md）。新旧字形例外表（城、诚等）是否加待定。
- 其他：暂无。

### 0.6 另一个账户做了什么（由另一个账户补写：分支、提交号、状态）
- `claude/qiming`：**起名第二版**（2026-12-07 晚）：三字名、白话断语、自动配字、典籍收五书（共 51 部）、官网介绍页改五十一部；另按创始人反馈改了坐向、合婚、日子理由的白话，「我家」改必填。e2e/flow.cjs 已按「我家」必填更新并全过。未合主线。
- `claude/qiming`：推算「起名」第一版（`#/tuisuan/qiming`，D-0015 口径：五格三书合编、81 数用 B092、八字选填只数五行缺补、读音用字按《起名指南》、本姓吉数笔画）；已合入 claude/mobile-ui。未合主线。未做：三字名（D7）、判语（D3）、配字、典籍收这五本（D10）。
- `claude/qiming`：第八批起名用书 B092–B096 全部逐页整理完（1 214 页，覆盖自检全过），每本一个提交（7ee27de 登记、64c1c6d B093、c96b199 B092、be87505 B094、4bb1932 B096、b75de3a B095），结论另一提交。起名工具未做，等创始人拍板。**未合进主线**。
- `claude/mobile-ui`：手机版界面（底部标签栏、选日子选事区折叠、典籍阅读排版）、「房子坐向配日子」白话重排、e2e 按 1.18.0 更新且全部通过（最新 e630dea）。已推送，未合主线。`claude/qiming` 已合入它（起名工具用到它的界面件）。
- `claude/ios-shell`：iOS 壳准备（f564ce9），已推送未合主线；iOS 工程需在 Mac 上生成。
- `claude/ios-shell`：iOS 壳准备（Capacitor 8 配置、App 内购、原生 Apple 登录、App 内隐藏 Google 与网页付款、ALLOWED_ORIGINS）。已推送，**未合进主线**；iOS 工程要在 Mac 上 `npx cap add ios` 生成（Node ≥ 22），步骤见 docs/ios/IOS.md。待创始人定：Keychain 存会话。
- `claude/mobile-ui`、`claude/qiming`：见各自分支的本节。

## 1. 仓库与分支

| 仓库 | 分支 | 状态 |
|---|---|---|
| `turnupmason/Wengua_Huangli` | **`claude/huangli-bootstrap`**（唯一开发分支，已推送；`main` 远端仍为空，待创始人审阅后合并） | 全部工作 |
| 同上 | `claude/hko-and-books` | 已全部合并进上面分支，**不再使用** |
| `turnupmason/Wengua_Meihua` | 只读，基线 `1549c7c13343c647136972716e0af8f31c414525` | 未改、未推送 |

本分支提交顺序：`1d420eb` 迁移推算 → `b520c1a` 独立客户端与出日课 → `56e4811` 项目记忆 → `b28542c` 定价 → `a86ff97` 合并 HKO 比对与古籍文本 → `14cedc3` 规则 1.1.0 → `a643e3f` 闰月显示修复 → `5e48fc9` 交接（古籍改由创始人交付）→ B018 盘点（SHA 用 `git log -1` 查）。
远端核对：`git ls-remote origin claude/huangli-bootstrap`。云端搜书会话已由创始人停止，没有其他会话在改本仓库。

## 2. 当前目标

问卦•黄历网页版已能独立运行。接下来：①按创始人交来的古籍逐本盘点 ②裁决《玉匣记》剩余 3 处差异 ③官网接入 ④账号登录 ⑤部署与原生壳上架。

## 3. 已完成且已验证

| 项 | 怎么验证的 | 结果 |
|---|---|---|
| 推算与 API 迁移 | `tests/baseline.test.ts` | 1.0.0 与原 App 逐日一致；现行 1.1.0 相对 1.0.0 的 122 处变化全部由两条改动解释；2026-12 搬家候选 5、8、18 日 |
| 规则 1.1.0（创始人定） | 同上 + `tests/rule-banjia.test.ts` | 「壬成」认作「壬戌」；交节当天按新月建、立春当天按新年（D-0006） |
| 规则 1.5.0：B 级 16 个新入口 + 「阴干＋已→巳」校正（创始人确认） | `tests/rule-b-events.test.ts` + `tests/baseline.test.ts`（原有入口等级逐日不变）+ 浏览器实看（乘船出行；手机 375 宽 40 个入口无溢出，但按钮区占屏 554/812） | `npm test` 151 passed／1 skipped |
| 规则 1.3.0：A 级 10 个新入口（创始人确认） | `tests/rule-a-events.test.ts`（12 项）+ `tests/baseline.test.ts`（原有入口与婚嫁逐日不变）+ 浏览器实看（安葬、求医、理发；手机 375 宽 24 个按钮无溢出） | 订婚定亲、上梁、修造起房、安灶、安门、祭灶、求医就诊、理发剃头、安葬、除灵；`npm test` 105 passed／1 skipped |
| 规则 1.2.0（创始人确认 ZHENGLI.md R4、R8） | `tests/rule-r4-r8.test.ts` + `tests/baseline.test.ts`（相对 1.1.0 的 43 处变化全部由两条改动解释） | 正月短星二十一；动土加忌土符、天贼、土王用事后；毕宿引文改回原文；`npm test` 80 passed／1 skipped，`npm run build` 通过 |
| 香港天文台 1901–2100 逐日比对 | `tests/calendar-hko.test.ts`、`docs/calendar/HKO_COMPARISON.md` | 73 049 天，42 天差异全部已解释（2057 九月、1912–1928 五个节气、1979 大寒），闰月、年干支、日干支全一致 |
| 《玉匣记》代码 ↔ 维基文库原文 | `docs/rules/YUXIAJI_TEXT_CHECK.md`；原文入库 `sources/text/` | 干支表逐字一致；3 处判定差异待裁决（见第 5 节） |
| 闰月农历显示「闰闰」 | `tests/calendar-hko.test.ts` | 已修（不影响判定） |
| 主流程：今日 → 搬家入宅 → 候选 → 详情 → 跨月跨年 | `node e2e/flow.cjs` | 手机、桌面各 13 项通过 |
| 跨月详情错位、权益加载时序 | `tests/selection.test.ts`、`tests/entitlement.test.tsx` + e2e | 通过（新 App） |
| 出日课（婚嫁：纳采／安床／嫁娶；入宅） | `tests/pro.test.ts` + `node e2e/pro.cjs` 20 项（纳采接订婚后脚本已改，本机无 Playwright 未重跑；浏览器手动走通纳采候选→定稿→客户日课表） | 通过；A4 PDF 每页带馆号署名 |
| 定价（D-0017，原 D-0007） | `tests/products.test.ts` | 只有包月 $5.99、包年 $29.99，各 3 天免费 |
| 官网介绍页 `site/huangli/index.html` | 本地静态服务器，手机与桌面 | 通过（**未部署**） |
| 规则 1.8.0（ZHENGLI 第六节 R18、R20、R22、R26 + 提醒类） | `tests/rule-180.test.ts` + `tests/baseline.test.ts` 第 9 项（相对 1.7.0 的 235 处变化全部可解释，婚嫁不变） | 通过 |
| 规则 1.9.0：新增 41 个入口（R-YXJ-C41-001） | `tests/rule-190.test.ts` + baseline 第 10 项（原有入口逐日不变）+ 浏览器手机宽实看 | 通过 |
| 全量 | `npx vitest run` 286 passed／1 skipped；`npx tsc --noEmit` | 通过 |

## 3b. 进行中的并行会话（2026-12-06 起，各在自己的 worktree 分支，只推自己分支，共用文件由主会话 `huangli-books` 合并）

| 会话 | 范围 | 基线 |
|---|---|---|
| 黄历第十三轮 dev/huangli-pick-13-20261219 | 月历首帧、弱网与正文中断恢复、宽屏日签稳定性 | fbbd141 |
| 黄历第十二轮 dev/huangli-pick-12-20261219 | 选日冷启、布局偏移与福州联通复验 | aba1b32 |
| 黄历第十一轮 dev/huangli-pick-11-20261219 | 选日首帧、快网及福州联通跟进 | f996748 |
| 黄历第十轮 dev/huangli-pick-10-20261219 | 选日历首屏、断网与福州联通复核 | 8822ed9 |
| 黄历第九轮 dev/huangli-pick-9-20261219 | 选日首屏、交互与线路复核 | 6e9968a |
| 黄历第八轮 dev/huangli-pick-8-20261219 | 地区访问、弱网恢复和选日首屏 | 2d57d18 |
| 黄历第七轮 dev/huangli-mainland-7-20261219 | 公开专题、月历与大陆访问复测 | 2d92839 |
| 六壬大全逐卷研读进知识库 | B045 | 9c9c189 |
| 奇门两部与道门定制逐章研读 | B046、B047、B055 | 9c9c189 |
| 臞仙720格录入与淮南子簠簋整理 | B079、B026、B072 | 9c9c189 |
| 协纪辨方书PDF逐页研读 | B007（PDF 430 页） | 16b507b |
| 七政推步四册逐页研读 | B033（PDF 四册 488 页） | 16b507b |
| 大统历志·周髀·开元占经研读 | B010、B029、B031 | 16b507b |
| 择吉通书逐页研读 | B084 | 16b507b |
| 择吉术与中华择吉研读 | B083、B081 | 16b507b |
| 选择与永宁通书PDF研读 | B085、B012（PDF） | 16b507b |
| 界面改版（配色、宋体、吉凶分等、三格导航、iPhone 分享预览） | `claude/ui-redesign`：apps/huangli 的样式（新增 src/redesign.css）、App.tsx 顶栏与底栏、ShareButtons、shareImage；第二轮逐页细修（JiaCard 标签拆两层、会员锁清单）；第三轮（出日课表单标签同样拆两层、分享图配色归一、账号页会员改墨色、查询失败改中性、推算与典籍细节、iPhone 日期框）；第四轮（深色只管屏幕、打印一律浅色，推算排名与免费小标去色，iPhone 分享已重测）；PR #2 已合入 claude/huangli-bootstrap 并上线（d4e28b1）；第五轮（线上 iPhone 逐页：重复标题、点开看统一、行首标点、对齐），PR #3 已合入并上线（3bf6d3a）；第六轮（大字、320 小屏、iPad、横屏、iPhone 键盘收起底栏、定稿缺项可点、日课表打印去空白页与栏宽）；规则不动 | 3bf6d3a（首轮 cedd015） |
| 八字合婚与玉管照神局研读 | B080、B082 | 16b507b |
| 地理辨正疏与解梦大全研读 | B049、B086 | 16b507b |
| 补齐永吉其余卷·剋择上册·诹吉逐日 | B078、B050、B066 | 16b507b |
| 鳌头·考原·乌兔等补读进知识库 | B013、B008、B069 及 B015、B016、B043、B056、B051、B052 入知识库 | 16b507b |

合并时统一：标签改为「AI 录入整理；创始人 2026-12-06 授权默认审定」（**创始人 2026-12-06 在主会话亲自确认「合并时统一改」**；六壬大全、补齐永吉、鳌头·考原·乌兔三个会话的权限检查拦下了在分支内改标，各分支保持原标签，由主会话合并时改）；候选规则从 `docs/rules/candidates/` 汇入 ZHENGLI；更新 AUDIT、BOOKS、知识库 README、CHANGELOG。

**第一轮已合并（2026-12-06）**：六壬大全、臞仙＋淮南子＋簠簋、协纪 PDF、七政以外的历算三部、择吉通书、择吉术＋中华择吉、八字合婚＋玉管、地理＋解梦 共 8 个分支已并入本分支并改标。另已合并：选择＋永宁、奇门＋道门、补齐永吉／剋择／诹吉。另已合并：七政推步、鳌头·考原·乌兔、协纪中下册。**13 个并行会话全部合并完毕**；候选已汇成 ZHENGLI 第十一节决策清单（D1–D11、N1–N11、E1–E4、G1、T1），**待创始人拍板**。

**第二轮（ZHENGLI 11 执行）**：1.11.0、1.12.0、诸书对照（9990c5b）已入本分支；「今日」古籍资料（claude/today-ziliao-fbff11，c5268b9）已合并；「典籍知识频道」（claude/dianji-channel-f881cf）仍在做。App 页面一律不显示审定标记、规则集版本号、底本待核、docs 路径（创始人 2026-12-06）。

**1.13.0 综合评级（D-0008）**：结论改为五家合看（玉匣记专项、协纪、诹吉、鳌头、臞仙），候选按好坏排序；门槛与排序在 `server/zonghe.ts`。下一步可接入更多逐日表（永吉、选择求真、象吉、B085 臞仙抄本）。
**1.14.0 六票合看（D-0010，2026-12-07）**：协纪、诹吉合一票，加董公、历学会通（`duizhao-720.json` 由 `duizhao_build.py` 重生成，六部书）；基线 1.14.0，玉匣记专项逐日不变，候选 28 881→26 652；董公只记点名之事（创始人补定）。官网对外说法交 `docs/site/GUJI_USAGE.md`，由官网会话改 `site/huangli/index.html`。

**「今日」资料**：已合并至 9a13513（时辰综合、最吉最凶、判语白话）。**典籍频道**：claude/dianji-channel-v4（2f2810a）已合并：41 部书、6 个工具。旧分支 dianji-channel-f881cf／v2／v3 作废（未删）。

## 4. 古籍：创始人决定（2026-12-06）

- **全部由创始人本人人工搜集整理**，按书交来 PDF 或 Word。找得到的就用；**实在找不到的不用**，台账标「不收录（创始人决定）」，不再搜索。不要再开网络搜书任务。
- 台账：`docs/sources/BOOKS.md`，78 条线索（第四批新增 B078），其中 6 部现代著作已移出（B060、B061、B062、B075、B076、B077），在册 72。
- 已入库的网络公开文本：维基文库《玉匣記》（修订号 2637999）、《欽定協紀辨方書》卷十一（修订号 787353），在 `sources/text/`。
- **收到一本书时**：
  1. 文件不进 Git；在 BOOKS.md 该行填文件名、sha256、存放位置、版本、册卷，进度改「已取得（创始人提供）」。
  2. 建 `docs/sources/books/Bxxx.md`，按 BOOKS.md「怎样续做」逐卷盘点：已核页段、下一页、提取的用事／规则／例外（保留原词与页码）、产品去向。
  3. 盘点出的规则只记录；要改或加规则，先问创始人，再按 `docs/rules/RULE_PROCESS.md` 升版本、记 CHANGES、重做基线。
  4. 更新 BOOKS.md 顶部汇总、`docs/catalog/EVENTS.md`、CHANGELOG。
- **进度（逐本）**：创始人一本一本交，每本提交推送一次并汇报。**每本都要整理**（创始人 2026-12-06 更正：不是等全部交完）：抽全部用事（不限 14 个入口）、对照现行规则与已收各书，更新 `docs/rules/ZHENGLI.md` 的规则修改清单与新增入口候选，请创始人确认；确认后才改软件。

| 编号 | 交付文件 | 盘点 | 要点 |
|---|---|---|---|
| B018 | `玉匣记.docx`（sha256 `ae470ce2…7a04`） | 已通读（段 1–2040），`docs/sources/books/B018.md` | 与 A1 维基文库本逐字同本（简体），不是独立底本；书内旁证：月德歌、月德合表指向「甲」，男命禁婚卯、酉两条重出；16 处图表缺失；创始人已确认即《增补万全玉匣记》（B018） |
| B007 | 三册 docx（中医古籍 2012 注译本，sha256 上 `1e14393f…`、中 `1079b1b3…`、下 `2949f6c7…`） | 36 卷已盘点，`docs/sources/books/B007.md` | OCR 本，规则取用须按影像校；月德作甲、杨公忌六月初三（但判伪）、正月短星二十一（新差异）、四不祥／杨公忌／合婚大利月被辨伪卷删去；纳采问名、不将、嫁娶周堂可补料；卷十一与维基本 8 条异文 |
| B012 | `永宁通书 现代版.docx`（只有扫描图，sha256 `0bcbbde2…`） | 全册已盘点，`docs/sources/books/B012.md`（Windows OCR 检索 + 原图转录） | 通书旁证：正月短星廿一、杨公忌六月初三、杨公忌只忌入宅分居、月忌只忌经商出行；**天贼排法与象吉同、与协纪异**（ZHENGLI R11 待裁决）；成服、除服、除灵周堂、天牛不守坟日 |
| B013 | 《鳌头通书大全》PDF（494 页，sha256 `ed828b34…`） | 目录全读、规则页已核，`docs/sources/books/B013.md`（创始人同意后装 PyMuPDF 渲染，看图读） | 第四本书支持正月短星廿一；杨公忌六月初三、忌入宅分居归火；**天贼正月在辰**（三部通书一致，R11）；卷三至五用事吉日表未录入 |
| B011 | 三册 docx（中医古籍 2010 注释本，sha256 上 `ad263a6a…`、中 `1f9b1ea8…`、下 `dc38c685…`） | 二十九卷已盘点，`docs/sources/books/B011.md`；107 张逐月吉日表 `docs/sources/data/B011-jiri.json` | 通书口径，吉日表与玉匣记差别大（入宅重合 10/21，动土 6/15），不并入现行表；杨公忌六月初二、初三两说并存；正月短星廿一；逐月不将吉日表 |
| B008 | `御定星历考原.docx`（四库本六卷，简体，sha256 `75de8b84…`） | 六卷全读，`docs/sources/books/B008.md` | 官修推法考证（早于协纪）；卷六 48 个用事宜忌，与现行忌丁剃头、丑冠带、申安床、亥嫁娶、戌纳犬、乙栽植一致；天贼正月丑（官修）；**二十八宿七元与现行值日宿一致（脚本核 1900–2100）**；新候选沐浴洗头、剪指甲、祭祀 |
| B020 | `四民月令.docx`（辑佚本，sha256 `c93ce6a9…`） | 全文，`docs/sources/books/B020.md` | 东汉逐月家政农事；正月择元日冠子、二月元日结婚、八月纳妇；正月至六月不伐竹木（R14） |
| B043 | `禽星易见.docx`（四库本，明池本理，sha256 `9f28b15c…`） | 全文 280 段，`docs/sources/books/B043.md` | 演禽：七元日禽与现行一致；横天伏断、天影日、十恶大败十三日说（R16） |
| B051 | `黄帝内经·素问.docx`（王冰本经文，含遗篇，sha256 `c4ff98db…`） | 81 篇，`docs/sources/books/B051.md` | 无择日神煞；运气七篇可做「今日」五运六气（文化资料，不作医疗建议） |
| B052 | `备急千金要方.docx`（三十卷，sha256 `4f4d26ab…`） | 全书，`docs/sources/books/B052.md` | 卷二十九「太医针灸宜忌」月表、人神八种、日忌最全；与 B008 人神多处不同；**建议不做针灸入口** |
| B078 | 《崇正辟谬永吉通书》PDF（276 页，sha256 `19e46b50…`） | 十四卷全部看图，卷九至十三细读，`docs/sources/books/B078.md` | 通书旁证：火星日推法、天贼、土符、伏断、长短星均与现行一致；十恶大败「十一月丁亥」（R19）；安葬重丧等推法（R20）；养猫「乙丑」（R22）；入宅、动土、嫁娶全套凶日表 |
| B050 | 《剋择讲义注解》上下册 PDF（310＋457 页，sha256 `717c55a4…`、`df0ac3b9…`） | 十一期全部过目，忌例表放大照录，`docs/sources/books/B050.md` | 闽台洪潮和一系，各事逐月忌例三级分等；**门光星大月十一凶、十二吉**（R18）；长短星逐项一致；职业日课加忌主来源（R23、R25、R27、R28） |
| B014 | 胡晖《精订选择求真》PDF（241 页，sha256 `52465e3e…`） | 目录全读、嫁娶安床作灶辨伪各卷细读，`docs/sources/books/B014.md` | 辨伪派，引钦天监奏删大利月、周堂（R24）；火星日推法 |
| B066 | 《诹吉便览》合订《宝镜图》《八门九星阴阳二遁》PDF（232 页，sha256 `53525fe0…`） | 全部过目，`docs/sources/books/B066.md` | 依协纪编的官修速查本：六十甲子 × 十二月宜忌（720 格，官修口径机读候选）；二十八宿吉凶与现行全一致 |
| B046、B047、B055（深读） | `奇门遁甲统宗.docx`、`御定奇门宝鉴.docx`、`道门定制.pdf` | 全文逐章／162 页逐页，`docs/knowledge/qimen/`、`docs/knowledge/daojiao/`、`docs/sources/books/B046.md`、`B047.md`、`B055.md`（分支 `claude/charming-shirley-4c7c17`，待合并） | 奇门起局算法与 1 080 盘推算、两书异同；道门日时条目 68 条；ZHENGLI 第九节 RQ1–RQ7 待定 |
| B015、B056、B069、B068、B033 | docx／PDF（sha256 见 BOOKS.md） | 全文，各自 `docs/sources/books/` | 董公逐日断语与十恶异文；宿曜经裁衣宿、太白游方；乌兔值日星推法（已验算）；造命千金歌；七政推步缺表 |
| B016、B065、B064 | `神枢经.docx`、`枕中记.docx`、`地母经.pdf` | 全文 | **交付本与台账线索不是同一部书**（六壬占课书、唐传奇、宝卷），待创始人确认 |

## 4之二. 会员与登录（创始人 2026-12-07 定，D-0009）

- 黄历会员只开黄历；梅花易数会员照现行规定也能用黄历。黄历服务器判断会员 =「梅花易数会员」或「RevenueCat 权益 `huangli_member` 有效」。
- 待做 R5（登录界面）与 R9（付费）：从原仓库只读参考 `apps/mobile/src/services/{cloud,accounts,appAuth,comp,webStore}.ts`、`domain/{profile,membership}.ts`、`ui/MembershipSheet.tsx`、`App.tsx` 登录卡片；不迁 vault、historySync、readings、单篇解锁、香火包、每天卦数。
- 原仓库 `claim-purchases` 只读权益 `member`，按 D-0009 配置后无需改代码；两点确认事项见 D-0009。

## 5. 待创始人拍板

- **第七批书复核相主扶山（2026-12-07）**：W1–W12 已定，实施为 1.16.0（D-0012）；补用神不做。分支 `claude/dreamy-poincare-8dc8e5`，待创始人点头合主线。
- **相主扶山（2026-12-07）**：Y2–Y9 已定，第一层已实施为 1.15.0（D-0011）；**Y1（补用神底本）待第七批书**（分支 `claude/books-b087-b091`，另一账户整理）。原条：ZHENGLI 第十三节 Y1–Y9。所有用事都结合事主八字与住宅坐向；分山重、命重、通用三类；时柱化解。古籍只看生年，补用神需另交底本（Y1）。证据见 `docs/rules/candidates/XIANGZHU-FUSHAN.md`。
- 《玉匣记》代码与维基文库本不一致的 3 处（都影响判定）：月德二、六、十月；杨公忌六月初三；男命禁婚年卯、酉年。另有毕宿歌引文「主光前」与原文「主无光」意思相反。详见 `docs/rules/YUXIAJI_TEXT_CHECK.md` 第三节；书内旁证见 `docs/sources/books/B018.md` 5.1，官修旁证见 `docs/sources/books/B007.md` 5.1（另有新差异：正月短星二十一／二十七）。创始人已定：裁决留到全部书交完、说「开始整理」时一并做。
- 1929 年以前的节气是否按北京地方平时（D-0002）：目前沿用 UTC+8。

## 6. 未完成

| 项 | 下一步 |
|---|---|
| 官网双产品入口与 `/huangli` | 创始人决定后，在原仓库单独分支照 `docs/site/INTEGRATION.md` 接入 |
| 账号登录界面 | 迁 `accounts.ts`／`appAuth.ts` 或复用原登录；接 `setTokenProvider`（`src/services/api.ts`） |
| 黄历商品 | App Store Connect／RevenueCat 建 `huangli.member.monthly`、`huangli.member.yearly`（RELEASE R9） |
| 字体 | 为黄历用字重做字体子集（原 `scripts/subset-font.mjs`） |
| 第二规则集（协纪辨方书） | 卷十一文本已入库，待按 RULE_PROCESS 建档 |
| 部署与原生壳 | 见 `docs/RELEASE.md`（需 Cloudflare 权限、Mac 与 Xcode） |

## 7. 待验证（需要外部条件）

- 真账号权益（免费、已登录、有效会员、永久会员）：需测试账号与 `.env`（变量名见 `.env.example`）。
- 原 App 回归：只在只读克隆上跑过单元测试（294 passed），未做登录、网页冒烟与真机。原 App 权益时序的根因是读代码推断，未用真账号复现。
- 原 App 仍按规则 1.0.0，且有同样的「闰闰」显示问题；是否同步改原 App，由创始人决定（在原仓库做）。

## 8. 第一项可继续执行的任务

ZHENGLI.md 第二节 R1–R10 已执行（1.2.0）；第三节 A 级 10 个入口已上线（1.3.0）。上梁表「乙己」已裁决认作「乙巳」（1.4.0）。婚嫁日课「纳采」已接「订婚定亲」；B 级 16 个入口已上线（1.5.0）。选日子页与今日页的按钮已分组（8 组，`EVENT_GROUPS`）。伐木「王午」已裁决认作「壬午」（1.6.0）。R11 天贼已按通书改（1.7.0）。R12、R13 已按建议加注（判定不变）。第三批五本（B008、B020、B043、B051、B052）已盘点整理：ZHENGLI 新增 R14–R17（均建议判定不改，R14、R15 只加注）、C 级新增沐浴洗头／剪指甲／祭祀（通用）、第五节「今日」资料候选（五运六气、七元禽名、岁时月令等）。R14–R17 创始人「按建议执行」：R14 伐木、R15 剃头已在提示里加注（判定不变，`tests/note-r14-r15.test.ts`），R16、R17 不改。待创始人定：⑥C 级入口（含新增三行，针灸建议不做）；第五节资料候选；养猫「乙辰」、养狗「壬癸」与「忌成日」（见 R-YXJ-B16-001 第三节）。**第四批 12 本（B014、B015、B016、B033、B050、B056、B064、B065、B066、B068、B069、B078）已盘点整理，ZHENGLI 第六节新增 R18–R30（R18、R20、R22、R26 改判定，合并为 1.8.0；其余只加提醒或不改）、6.3 新入口、6.4「今日」资料、6.5 数据录入候选，创始人「按建议执行」：R18、R20、R22、R26 已实施为 yuxiaji-compat@1.8.0（R-YXJ-180-001，`tests/rule-180.test.ts`，基线 1.8.0；235 个「日 × 用事」改变，婚嫁等级不变），R19、R23–R25、R27、R28 已加提醒，R21 不改。仍待定：6.3 新入口、6.4「今日」资料、6.5 数据录入；B016、B065、B064、B033 交付本确认。** **第五批 9 部已盘点（B079 新编号等，见 BATCH5.md）；据《玉匣记》余篇新增 41 个入口，规则集 1.9.0（共 81 个入口）。ZHENGLI 第七节 R31–R34 待定。第六批（创始人「都给我弄」）已完成：《永吉通书》卷八二十四山表、《克择讲义》六十女逐女总局与二十四山总局逐格录入为 `docs/sources/data/B078-24shan.*`、`B050-60nv.*`、`B050-24shan.*`（各带自检与存疑注）；胡晖《选择求真》卷二至卷十逐页读完（`docs/sources/books/B014-read.md`、`data/B014-guke.txt`、`B014-qizheng.txt`）。ZHENGLI 第八节 R35–R46 创始人「按建议执行」，已实施为 yuxiaji-compat@1.10.0（R-YXJ-1A0-001：除白蚁灭鼠新入口、造船加忌、造葬日课坐山资料、婚嫁生年干支看六十女与主命、日家紫白、旺相休囚等；共 82 个入口）。**进行中（创始人 2026-12-06「不能落任何东西」「每本都要学透彻，后面还要做八字、六壬」）**：①补录六十女、二十四山未逐格录入的栏目（**已完成**：B050-60nv-extra、B050-24shan-more、B050-longyun，首遍约四十处改正）；胡晖书已于第六批逐页读完；②第五批深读：大六壬指南已整理进 `docs/knowledge/liuren/`，地母经六十年已录 `B064-dimujing.json`（提交 9c9c189）；六壬大全、奇门两部＋道门定制、臞仙 720 格＋淮南子＋簠簋 已拆成三个独立会话提案（各在自己的分支上做，完成后待合并）；③`Desktop\Huangli` 根目录 16 个文件（七政推步 1–4、八字合婚、协纪辨方书、周髀算经、地理辨正疏、大统历、开元占经、中华择吉、玉管照神局、择吉术、择吉通书、永宁通书 pdf、选择）与解梦大全逐本研究；所有知识（含八字、六壬、奇门、天星等黄历不用的）整理进知识库，供后续八字、六壬 App。** 同时继续收下一本书，照第 4 节盘点并更新 ZHENGLI.md。

## 9. 重现步骤

```bash
git clone https://github.com/turnupmason/Wengua_Huangli.git && cd Wengua_Huangli
git checkout claude/huangli-bootstrap
cd apps/huangli && npm install && npm test && npm run build
HUANGLI_DEV_ENTITLEMENT=member HUANGLI_DEV_DELAY_MS=800 npx vite --host 127.0.0.1 --port 5180 &
node e2e/flow.cjs http://127.0.0.1:5180 /tmp/shots
node e2e/pro.cjs  http://127.0.0.1:5180 /tmp/shots
```

e2e 不依赖系统日期（都从带日期的地址进入）。

## 10. 职业日课进度

| 用事 | 实现 | 验证 | 下一项缺口 |
|---|---|---|---|
| 嫁娶 | 规则候选（女命行嫁月、当梁勾绞、冲穿、九星） | 单元 + e2e + 基线 | 底本核对；与《协纪辨方书》口径并列 |
| 安床 | 规则候选 | 单元 + e2e + 基线 | 底本核对 |
| 纳采 | 规则候选：接「订婚定亲」（《纳婿定亲吉日》） | 单元 + 浏览器手动（e2e 脚本已改未重跑） | 魁星、勾绞未计；底本核对 |
| 入宅 | 规则候选 | 单元 + e2e + 基线 + 录入范例 | 底本核对 |
| 时辰 | 师傅自填，注明来源 | e2e | 需经核实的择时规则 |
| 专业复核 | 无师傅参与、无旧日课 | — | 需愿意参加的师傅与经同意脱敏的旧日课 |
