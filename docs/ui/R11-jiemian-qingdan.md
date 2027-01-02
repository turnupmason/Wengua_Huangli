# 第十一轮界面改动清单（给另一个账户）

2026-12-22。分支 `claude/r11-fix`。你的弱网恢复、不缓存首屏壳、介绍页 12 秒限时都已合在里面，没有回退。
问题逐条的处理见 `docs/feedback/` 第十一轮台账；为什么这样定见 D-0039（说法与收费）、D-0040（让人一直用）、D-0041（存到账号）。

## 零、2027-01-01：界面用词两边各改了一遍，怎么合

- **分工**（创始人 2027-01-01）：你管 App 的界面设计和界面里的字；我管公司官网、介绍页、按事页、典籍和服务端。
- **我改过的界面用词**单独放在分支 `claude/app-yongci`（提交 035367e0），**只供你挑，不要合并**：`git diff 06a931d1 origin/claude/app-yongci -- apps/huangli/src`。你那边动过的那几百行，我在自己的分支里都退回了旧句子，不跟你抢。
- **之后**：等 `claude/visual-audit` 进主线，我把两边都改过的约 376 处并排列出来，每处挑更好的一句（创始人：「两种风格可以综合」）。
- **会撞上的**：`docs/dianji/*.md` 有十几篇两边都改过，典籍的字以我这边为准；`src/domain/plain.ts` 的 `YEAR_TAIL` 和 `plainXz` 里坟地那句是一对，改一个要连另一个（已加测试 `round46-yongci`）；`site/huangli/index.html` 首屏请求里的 `skip=plain` 合并时别丢。
- **典籍改句**在 `docs/knowledge/gaiju.tsv`：路径、原句、改成，`server/knowledge.ts` 显示时换上；底稿不要动，改了原句就换不上了。

## 一、换了位置、换了名字的（截图和说明文字要跟着改）

| 哪里 | 现在 | 文件 |
|---|---|---|
| 右上角 | 「登录」改成「我的」（`#/wode`），账号在那一页第一行；「设置」还在旁边 | `ui/App.tsx`、`ui/MineView.tsx`、`ui/mine.css` |
| 家里的日子 | 从提醒页搬到「我的」；旧链接 `#/tixing?f=…` 会转过来 | `ui/MineView.tsx` |
| 开通按钮 | 没试用过的写「免费试 7 天」，试过的写「开通会员」，都走 `joinLabel()` | `domain/products.ts` |
| 按钮底色 | 主要按钮是墨绿底浅字（深色模式反过来），统一用变量 `--zhu-bg`、`--on-zhu`；名字里有「zhu」，但不是朱红 | `app.css:15`、`app.css:28` |

## 二、今日页和选日子的版面

**今日页**（`ui/TodayView.tsx`、`ui/AlmanacLeaf.tsx`、`ui/r10-today.css`）

- 首屏从上到下：日期、定好的日子倒数、标签（右边一个月历按钮）、一句「今天适合……」、冲不冲你、「今天对你」四格、好时辰、宜忌。
- 那一句只从 `domain/todayLead.ts` 出，分享文字、分享图、提醒、小组件是同一句。先说能做的，不再拿「不算吉日」开头。
- 「给你的一句」换成「今天对你」四格：和人、办事、花钱、出门（`ui/ForMe.tsx`）。没填生日的是一张灰的样子。
- 不写「忌 43 件」这种数。忌栏只列最忌的几件，按钮写「别的大事也多半不宜 ›」。
- 日期卡能左右划换天；日期旁有小三角；手机上只留底部一个「收起」。
- 深色下「大凶」是实心暗红；冲你那天的黄道标签是灰框。
- 首屏量法 `e2e/today-fold.cjs`：402×714、440×796 两种屏都要在底栏以上。

**选日子**（`ui/PickSum.tsx`、`domain/pickCard.ts`、`ui/PickView.tsx`）

- 免费结论从一大段话改成每行一天：日期、等级、还有几天，整行能点；先露两行，其余收起。
- 点到凶日：一句原因，下面一个大按钮「换到 某月某日」；「加到日历」「分享」退到后面。
- 预告出来时月历不再往下跳。量法 `e2e/pick-stable.cjs`，差不能超过 1 点。
- 上班日办的事（签约、领证这些），另有一行给最近的上班日。

**提醒页**（`ui/RemindView.tsx`）：第一块是定好的日子；家里的日子只留一句话和去「我的」的链接。

**我家**（`ui/JiaCard.tsx`）：先问生日，再问一个人还是两个人；「家有孕妇」「有宝宝」放第一层；其余收进「更多」。

## 三、新的页面和部件

- **我的**：定好的日子、家里的日子、我们家的一年、问过的事、我的梦、收藏的名字、存一份。没存过的栏目不出现。
- **我们家的一年**：从今天到明年同月底，打印是一页 A4（样式在 `ui/mine.css` 的 `@media print`）。
- **存一份、拿回来**（`#/cunfen`，`ui/keep.css`）：iPhone Safari 第一次存资料时说一句，只说一次。
- **合伙人**（`ui/Partners.tsx`）：开业、签约、动工用。
- **急事求助卡**（`ui/CrisisHelp.tsx`）：搜到或问到轻生、急病，只给求助办法。

### 30 天验收期间又加的（第十二到十七轮，2026-12-22 至 23；为什么见 D-0042、D-0043、D-0044）

| 哪里 | 现在 | 文件 |
|---|---|---|
| 今日页首句 | 一句话由 `domain/talk.ts` 挑，首页、提醒、小组件、分享图同一句；点「为什么 ›」就地展开理由，填没填生日都有 | `ui/LeadSay.tsx`、`ui/AlmanacLeaf.tsx` |
| 今日页下半 | 「这一周怎么安排 ›」（周日写「下周」）；冬至到元宵多一行「过年安排：除夕还有 N 天 ›」 | `ui/WeekGo.tsx`、`ui/WeekView.tsx`（`#/zhou`）、`ui/GuonianView.tsx`（`#/guonian`） |
| 今天顺不顺 | 晚上问一句，点一下就记；满 3 天给一句，满 7 天给对照 | `ui/ShunCard.tsx`、`ui/ShunView.tsx`（`#/shun`） |
| TA | 合婚、宿曜填过的对方能存下来；可以勾「只记着，不劝约、不提醒」 | `ui/TaLine.tsx`、`ui/dianji/toolKit.tsx` |
| 定日子 | 「就定这天」下面是几点好、提醒、要备什么、下一步；定过一天的，月历下那颗写「换成这天」，点了就换 | `ui/PickedDays.tsx`、`ui/NextThing.tsx`、`ui/next.css` |
| 定的日子变坏了 | 红框写原因，「换一天 ›」直接列好日子 | `ui/PickedDays.tsx`（`PickChanges`） |
| 辞职、年后开工 | 各有一张短单子，不进月历、不评等级 | `ui/OwnDays.tsx` |
| 常跑车的 | 出行远行、提醒、首页都能选每周哪几天、几点走 | `ui/DriveAsk.tsx` |
| 日期框 | 打字没打完整的不存；`2027-03`、`2027年3月5日` 都认 | `ui/DateBox.tsx` |
| 加到日历 | 说清写了哪几天、几点响；iPhone App 里直接写进系统日历 | `ui/AddToCalendar.tsx` |
| 典籍 | 门类按钮滑到那一段的标题；不是会员也能搜白话讲解 | `ui/dianji/DianjiView.tsx` |
| 时令 | 日期后面「二九第 8 天」（没有节日、节气、放假的那天才写），宜忌下面一句物候 | `ui/AlmanacLeaf.tsx` |
| 考试、看病当天 | 「今天哪个时辰好」收成一句，「看时辰盘 ›」点开 | `ui/TodayView.tsx` |
| 出成绩以后 | 「接下来有哪件？」三样：下一场考试、回家出去玩、开学哪天 | `ui/NextThing.tsx`（`NextOn`） |
| 每天说一句 | 今日页的入口到提醒页只列订日历那一块 | `ui/RemindView.tsx`（`#/tixing?to=day`） |
| 从日历点回来 | 存的没了时，这一页能把日子、生日一起填回来 | `ui/NextThing.tsx`（`FromCal`） |
| 日课单候选 | 上吉不折；过去的一件标「已过」；时辰栏多一类「上午没有、午后能用」 | `ui/ProView.tsx` |
| 小六壬两可的话 | 写「撑不住了」这类，先出一句问话、热线、一颗「说的是事情，起一课」（已单独上线，PR #63） | `ui/dianji/tools/XiaoliurenTool.tsx` |
| 人情账 | 新的一页：一人一行，收了多少、回了多少；「过年安排」、办完喜事的卡上有入口 | `ui/GiftsView.tsx`（`#/renqing`） |
| 接着办的几件 | 出成绩、回家、开学、下一场，几颗按钮记哪天 | `ui/Nexts.tsx` |
| 对方定日子的事 | 考试、入职「还能挑日子的点这里」点开，多一句最近的好日子 | `ui/AlmanacLeaf.tsx`（`ElseFold`、`ElseNear`） |
| 太岁那句 | 写清立春以后换成什么 | `ui/AlmanacLeaf.tsx`（`ChongTop`） |
| 好时辰 | 最好那行后面可能跟「；跑长途避开申时」 | `ui/TodayView.tsx` |
| 过年安排 | 腊八、小年、除夕下面各一条「古书里怎么写…… ›」 | `ui/GuonianView.tsx` |
| 典籍复制 | 从搜索点进长的一节，下面是两颗：只复制搜到的那一条、复制整节（写字数） | `ui/dianji/Markdown.tsx`（`CopySection`） |
| 提醒 | 多一行「初二、十六做牙」；网页订日历多两样 | `ui/RemindView.tsx` |
| 全年一览 | 出行、搬家、开工等「全年一览」和「过年安排」可存成一张长图 | `ui/YearImage.tsx`、`ui/GuonianView.tsx` |
| 今日分享图 | 过节那天红顶；另有「大字」「节日（平常日叫月色）」两种样子，选过的记住；不跟手机变深色（D-0047 第 140 条） | `domain/shareImage.ts` |
| 定好的日子 | 换过日子的，多一行「手机日历里还有原来那条」和「删好了」；降等先说降了 | `ui/NextThing.tsx`（`OldCal`）、`ui/PickedDays.tsx` |
| 提醒页 | 多一个开关「带上出远门好不好走」，默认关 | `ui/RemindView.tsx` |
| 选日子卡片 | 一家人出门写「X日冲…」；婚嫁写「白天的钟点都和新人不太合」 | `ui/PickView.tsx`、`domain/pickCard.ts` |
| 月历 | 今天落在上月、下月那几格时照样看得清 | `ui/pick.css` |
| 面试、考试 | 头一屏多一颗「面试能自己挑哪天的，点这里」 | `ui/AlmanacLeaf.tsx`（`ElseFold`） |
| 办过的考试 | 答过「还不知道」的，留一行「好，X月X日再问一声」、「现在就记」、放进手机日历 | `ui/NextThing.tsx`（`NextAsk`）、`ui/MineView.tsx` |
| 领证那天 | 「把这天记成纪念日」在「我的」里也有一颗 | `ui/NextThing.tsx`（`Anniv`） |
| 拜财神的 | 首页好时辰下面多一行「财神在X ›」；「迎财神还有 N 天」点进过年安排 | `ui/TodayView.tsx`（`TopHours`）、`ui/TodayExtras.tsx` |
| 腊八、除夕 | 首页点开倒数，也有「古书里怎么写…… ›」 | `ui/NextThing.tsx`（`LineMore`） |
| 典籍复制（改） | 「复制这一条，带出处」紧跟在搜到的那条下面；「复制整节」在节末 | `ui/dianji/Markdown.tsx` |
| 日课单列表 | 「先导出存一份」点了直接存文件 | `ui/ProView.tsx` |
| 首页 | 「3月4日也是次吉，看这天」点了直接带到那天；财神方位和旁边同色、不断行 | `ui/TodayView.tsx`、`app.css`（`.leaf-cai`） |
| 首页倒数 | 只剩一件的直接写是哪件，不写「另有 1 件」 | `services/homeLine.ts` |
| 小工具结果 | 分享图 3:4、最多三块、字不小于 36 号，不分深浅；「存下，我是男方」「我是女方」并排两颗 | `ui/dianji/toolShare.ts`、`ui/dianji/toolResults.css` |
| 从手机日历点回来 | 资料还在的不问生日；真没了才留一行「以前填过生日的，也填回来 ›」 | `ui/NextThing.tsx`（`CalBirth`） |
| 定过的日子 | 「过了吗？」多一颗「过了」；换过日子的写「换好看一眼日历」 | `ui/NextThing.tsx` |
| 过大礼、订婚 | 时辰和婚嫁同一套：和新人不合的列在「不推荐」 | `ui/DayDetail.tsx`、`ui/ProView.tsx` |
| 选日子「所有事」月历 | 自己定的、家里的日子格子左上角一个小菱形，月历下面一行「你的日子：15日 …，23日 …」 | `ui/PickView.tsx`、`almanac.css`（`.alm-own`） |
| 刚定完那块 | 「放进手机日历」改黑底主按钮，除夕打电话、下回剪发那颗改白底 | `ui/keep.css`、`ui/next.css` |
| 首页第一句 | 「理发改天」后面跟「，周日可以」；晚上「剪了吗？」旁边多「剪完了」 | `ui/AlmanacLeaf.tsx`、`ui/PickedDays.tsx` |
| 顺不顺写一句 | 格子上面一行小字「1月3日写的：…」 | `ui/ShunCard.tsx`、`ui/shun.css` |
| 其它日子的撕页 | 没填生日的，按钮写「填生日，看这天对你怎样」 | `ui/AlmanacLeaf.tsx` |
| 设置 | 多一行「打开先看：今日｜整月」，两颗并排，样式同「字形」 | `ui/App.tsx`、`index.html`（`data-boot-settings`） |
| 今天和 TA | 满 100 天、周年那天多一颗「发一张图」；「TA 的生日」和上面一格同高同色；「不用了」改成下划线小字 | `ui/TaLine.tsx`、`ui/shun.css` |
| 提醒页 | 「初一、十五」开了以后多一行「当天早上也说一声」 | `ui/RemindView.tsx` |
| 我的 · 家里的日子（App） | 放过手机日历的收成一行「都放进手机日历了。再放一次」；又记了人的写「新记的 1 个放进手机日历」 | `ui/FamilyDays.tsx` |
| 首页常看三格 | 「上吉，钟点过了」（原来「上吉好钟点过了」）；理发只有一段能用的写「上吉 15–19 点」 | `ui/TodayView.tsx` |
| 全年一览的图 | 「上吉」「次吉」绿字；「能用」不拆两行 | `ui/YearImage.tsx`、`ui/dianji/toolShare.ts` |
| 定好的那块 | 提醒那行说明另起一整行；下面「手机日历里不写是什么事」的小勾紧跟着提醒，勾 22 像素 | `ui/next.css`、`ui/NextThing.tsx` |
| 设置菜单 | 矮屏（680 以下）留出底栏的高度，末一行不被盖住 | `ui/redesign.css` |
| 合婚结果 | 存资料两颗按钮等宽；「不用」是一行小字 | `ui/dianji/toolResults.css` |
| 考试月历 | 只盖「上吉」「次吉」，图例里不列「凶」 | `ui/PickView.tsx` |
| 时辰盘 | 「你走时」那格多一行小字「照常走」 | `ui/HourViews.tsx` |
| 小工具（免费次数用完） | 「开通会员」放在结果后面，不在结果上面 | `ui/dianji/toolKit.tsx`、`ui/dianji/Tools.tsx` |
| 典籍搜索 | 换了叫法的多一行「也可搜「祀灶」」 | `ui/dianji/DianjiView.tsx` |
| 我的 | 没回的「办了没有」列在最上面；放过日历的写「已放进，再放一次」 | `ui/MineView.tsx` |
| 今天和 TA | 发一张图的按钮晚上也在 | `ui/TaLine.tsx` |
| 日历提醒（网页「想每天看一眼」） | 填过生日的，最上面多两颗按钮「前一晚 8 点响」「当天早上 8 点响」：一次放进 30 天；下面才是通用订阅 | `ui/RemindView.tsx` |
| 选日子：装修 | 「装修大约要」一个下拉框（类名 `reno-long`，还没有专门样式） | `ui/PickView.tsx` |
| 选日子：结婚、订婚、搬家 | 推荐卡小字后面可能多一行按钮：「看几月几日差在哪」「非国庆不可的，看看这几天哪天轻一点」 | `ui/PickView.tsx` |
| 这一周 | 「每周日晚上提醒我看下周」从链接改成按钮，点了就开 | `ui/WeekView.tsx` |
| 今日页（App，没填生日、刚办完一件） | 「填生日」下面多一格「每晚 9 点说一声明天宜什么，要不要？」 | `ui/ForMe.tsx`、`ui/TodayExtras.tsx` |
| 设置菜单 | 「完成」贴在底边一直露着 | `redesign.css` |

## 四、改界面时要留意的

1. **首屏样式只剩 2.5 KB**（上限 204,800 字节，2026-12-24 是 202,262；2026-12-25 开工时量到 195,621，剩约 9 KB）。新样式放按需加载的文件，不要加进 `redesign.css`、`app.css`、`almanac.css`。
2. **一个结论只在一处算**。页面不要自己写等级、好时辰、去或不去的话，取现成的函数；`tests/one-voice*` 会逐屏比，两处说法不同就红。
3. 第一句先说怎么办，等级放后面。考试、看病、已买票的出行，第一句只说「照常去」。
4. 新加存在手机里的东西，要在 `services/keep.ts` 的 `STORE_KEYS` 里写明归哪类，不写测试会红。
5. 走查账号弹层用官网那种包：`npm run build:site`；默认的 `npm run build` 不带登录配置。

## 五、还要你那边做的

- App Store 截图重拍：顶栏、今日页首屏、开通页都变了。
- 苹果后台给 App 和小组件开 App Groups，不开小组件读不到资料。
- 分享卡片、通知弹窗、系统日历要用真机各走一次，模拟器看不全。

## 六、2026-12-23 至 24 的界面、手感收尾（规矩见 D-0046，改界面前先看那一篇）

### 全站

| 哪里 | 现在怎样 | 文件 |
|---|---|---|
| 能点的地方 | 按下浅一层、缩一点；iPhone 的灰方块、连点放大、长按选字都去掉；点得到的范围补到 44 | `ui/feel.css`、`ui/Feel.tsx`（全站只这一处管） |
| 页里跳远了 | 右下出一颗「回到刚才」，换页就收 | `ui/Feel.tsx` |
| 再点一次底栏里当前那一页 | 回到页顶 | `ui/App.tsx` |
| 撕页、月历 | 日签能左右撕，月历能左右翻 | `ui/swipe.ts` |
| App | 轻震五种；从左边缘划回上一页；回车键写「完成」「搜索」并收键盘 | `services/haptic.ts`、`ios/App/App/AppleSignIn.swift` |
| 卡片 | 通栏卡圆角 16、相隔 14；一行的条 12；按钮 10 | `redesign.css`、`ui/feel-more.css` |
| 选中 | 几选一是墨绿实底；开关和列表里当前那行是浅灰底、左边一道 | 同上 |
| 绿色 | 只给「宜」「吉」。倒数条、小组件倒数、日课单选中那天都改墨色 | `ui/review-jia.css`、`HuangliWidget/Almanac.swift` |
| 箭头 | 只有「›」，就地展开的转 90 度；▾ 只留给日期标题和倒数条 | 各页 |
| 宋体 | 只用 400、600；两种粗细的字表一样（`tests/ui-fonts.test.ts`） | `scripts/build-ui-fonts.py`、`e2e/serif-chars.cjs` |
| 没取到、断网、在等 | 一页只说一遍、一个「重试」管全页；等的时候先占好位置 | `ui/common.tsx`、各页 |
| 句尾 | 两个字的词不单独落一行；数字和量词不拆 | `ui/tidy.tsx` |
| 哪里不好，告诉我们 | 「我的」最下面、今日宜忌下面、推算结果下面各一处，用自己的邮箱或系统分享发 | `ui/FankuiView.tsx` |
| 老 iPhone（iOS 15 到 16.3） | 首页打得开（正则不用「(?<=」「(?<!」，`tests/old-iphone.test.ts` 守着）；按下去也有底色 | `domain/cutAfter.ts` |

### 逐页

| 页 | 变了什么 | 文件 |
|---|---|---|
| 今日 | 日期一行放得下；「今天对你」四格重排；宜、忌下面的说明放通栏；「明天／这一周／过年」一串改成整行＋右箭头 | `ui/TodayView.tsx`、`ui/r10-today.css` |
| 今日·倒数条 | 数字用宋体放大一号：「搬家还有 **12** 天」 | `ui/PickedDays.tsx` |
| 今日·对我家来说 | 先一句，原因点「为什么」再看（原来九行） | `ui/AlmanacLeaf.tsx` |
| 十二时辰 | 小标只写「现在」「你走时」；冲谁、长途避写在格子里 | `ui/HourViews.tsx` |
| 选日子·就定这天 | 盖一枚「定」字，还有几天用大数字 | `ui/DayDetail.tsx`、`ui/day-detail.css` |
| 过年安排 | 「家里哪天送灶？」紧跟小年那两行；办丧事的页上不摆过年安排 | `ui/GuonianView.tsx` |
| 我的 | 「我们家的一年」每件写几号、不拆两行 | `ui/mine.css` |
| 这一周 | 整行能点，日期贴着那句 | `ui/WeekView.tsx` |
| 日课单 | 横排单子字大一号、一步一行；安葬单的做七列成一格一格，存成的图也有 | `ui/pro.css`、`domain/redSheetImage.ts` |
| 解梦 | 分类改成一颗一颗；会员从链接进来直接出结果 | `ui/dianji/Tools.tsx` |
| 小组件 | 和 App 同一张日签：大字日子、农历、宜忌、好钟点 | `ios/App/HuangliWidget/Almanac.swift` |

### 2026-12-24 又加的（为什么见 D-0047；各组的在合并后补）

| 哪里 | 改了什么 | 文件 |
|---|---|---|
| 全站 | `tidy(text, min, mid)` 多了第三个参数：这段字在一句话中间（前面还有字）时传 true，开头的开括号不当行首；句中一块不拆的引号、括号用新组件 `Nw`。同一句的字放进同一次 `tidy()`，别写「文字{tidy(…)}」 | `ui/tidy.tsx` |
| 全站 | 不拆的块不以空格打头（空格留在块外），推算结果里「还有 12 天」的空格不再被吃 | `ui/tidy.tsx` |
| 全站 | 几部书名挨着排的「》《」收半格；引号里六个字以内的词不拆两行 | `ui/day-detail.css`、`ui/tidy.tsx` |
| 选日子 | 点「换一天」：回到顶上，多一行「××还定在×月×日。在下面另挑一天，点「换成这天」才换。」＋「不换了」（`.pick-swapping`，话在左、按钮在右）；顶上那张卡小字写「原来定的」 | `ui/PickView.tsx`、`ui/pick.css` |
| 选日子 | 点「已经办完了」：问「哪天办的」那一句带回屏上；辞职、年后开工那张单子点「换一天」同样 | `ui/NextThing.tsx`、`ui/OwnDays.tsx` |
| 选日子 | 进来看的这件事已经定了日子的，等定好的那张卡的内容到了再画（最多 2 秒），不先短后长 | `ui/PickView.tsx` 的 `ready()` |
| 选日子 | 搜索认老黄历上的用事名（嫁娶、会亲友、订盟、作灶……），结果行先说这个词是什么、在这里看哪一件 | `domain/eventSearch.ts`、`ui/common.tsx` |
| 今日 | 「今天对你」四格名字固定：和人、办事、花钱、出门；右边的「›」落在同一条线上 | `domain/forMe.ts`、`redesign.css` |
| 典籍首页 | 「《历学会通》收在《选择》卷五，在这里读」自己一段（`.pro-intro.dj-intro-2`） | `ui/dianji/DianjiView.tsx`、`redesign.css` |
| 全站 | 新 `tidyWords(text)`：显眼的短句（一两行、字大的）按词不拆，虚字「也、不、就、另」跟着后面的词；长段落别用（行尾会参差）。现在用在今日页头一句、节俗那句。答案卡的大字、推算结果的大字要用就直接换 | `ui/tidy.tsx`、`ui/AlmanacLeaf.tsx` |
| 全站 | 单个时辰名（子时…亥时）不拆两行，进了 `tidy` 的词表 | `ui/tidy.tsx` |
| 今日 | 标签（`.leaf-tags > button > span`）行距定 1.4；「月历」小框 `min-height: 26px` | `redesign.css`、`ui/r10-today.css` |
| 全站 | 行首开括号顶格的规则名单加了 `dt`、`h1`、`figcaption`；自己的特别结构（`.dj-ph`、标签表）写在按需加载的样式里，别往 `redesign.css` 加 | `redesign.css`、`ui/dianji/toolResults.css` |
| 全站 | 一句话别直接放进弹性盒：每段字、每个排版小块会各成一格，被 gap 撑开。整句外面包一层 `span` | `ui/ProView.tsx`（「相同点（2）」） |
| 全站 | 新 `NwFit`：带括号的一长块平常不拆，窄到放不下时只在括号前、逗号后折 | `ui/tidy.tsx`、`ui/common.tsx`、`ui/pro.css` |
| 日课单 | 核对单只多出一点时收行距少印一页：看不见的框里照打印样式量，量不出就不收 | `ui/printFit.ts`、`ui/pro.css` |
| 选日子 | 做七、忌日专页：底下「看这天的宜忌 ›」；`NextThing` 新可选参数 `noCal` | `ui/OwnDays.tsx`、`ui/PickView.tsx`、`ui/NextThing.tsx` |
| 检查 | 新脚本 `e2e/word-split.cjs`（词从中间折；`CHECK=1` 时显眼的大字一处不许有）；`e2e/line-start.cjs` 加 `HTML=1`、加查「各成一格」 | `e2e/` |
| 检查 | `e2e/typo-audit.cjs`：`W<360` 时认 14 号字、高 44 的事项格子和「今天」按钮；320、402 两档现在都「都合规矩」 | `e2e/typo-audit.cjs` |
| 检查 | 新脚本 `e2e/line-start.cjs`（行首开括号、行中贴字、引号短词拆行）；`e2e/press-audit.cjs` 加 `RESULTS=1` 连结果页的按钮一起量 | `e2e/` |
| 选日子 | 搜索到得了每一样推算：搜名字或常说的叫法（论日、迎亲、灶口、水路、犯关……）给一条「推算 › ××」；对上了事项的，事在前、推算另给一条 | `domain/eventSearch.ts`、`domain/searchAsk.ts` |
| 全站 | 排版用的小 span（`.pq-l`、`.pq-r`、`.zw`）一律 `display/font/color` 跟父元素，旧的「后代 span」宽选择器改不到它们（原来「（周日）」的开括号小一号、偏灰；图例里「（」会留在行尾）。新写样式别再用 `某块 span { … }`，写清是哪一层 | `redesign.css`、`almanac.css` |
| 选日子 | 月历图例只管自己的两层 span（`.alm-legend > span, .alm-legend-tiers > span`）；「最好／最该避开的一天」那行按钮去掉浏览器默认灰底（深色下曾看不见字） | `almanac.css` |
| 今日 | 「财神××，喜神×× ›」「分享 ›」的箭头和前一个词绑在一起，超大字不单独掉到下一行 | `ui/TodayView.tsx`、`ui/ShareButtons.tsx` |
| 提醒、首页、日历订阅 | 拜的神照书上的叫法：观音六月十九「成道日」、关帝五月十三「降神日」（新加的一天）、正月初五「迎财神」，三处同一个名字 | `domain/lunarNext.ts`、`ui/RemindView.tsx`、`server/ical.ts` |
| 推算 · 古书论年 | 格子里的折叠标题（「京房的原话」）看着一行高，能按的地方 44 | `ui/dianji/toolResults.css` |
| 全站 | 返回、前进回到看过的页：回到原来翻到的位置，原来点开的折叠（`<details>`）照样开着；选日子返回时不再自动带到所选日。折叠靠标题认，同一页里标题别重样 | `ui/App.tsx`、`ui/PickView.tsx` |
| 推算 · 出行看日子 | 分享大字、复制文字里不是今年的日子带年份 | `ui/dianji/tools/ChuxingTool.tsx` |
| 检查 | 新脚本 `e2e/span-leak.cjs`（排版小 span 有没有被别的规则改字号、颜色、盒子）、`e2e/back-restore.cjs`（返回后位置和折叠）；`e2e/line-start.cjs` 加查箭头单独落在行首、开括号留在行尾 | `e2e/` |
| 各组合进来的 | 第 1 组（关煞、迎亲能复制和存图，颜色跟着大字走）、第 5 组（日期打错时旧结果上方有提示、分享图折行）、第 6 组（典籍显示层清录入痕迹、面包屑书名号、全部展开先给反馈）、第 7 组（日课单落款不独占一页、320 宽四处）、甲组（宜栏引子一行、出车那行在答案卡上面、首句引了哪格那格换一句）、乙组（钟点一个说法、闽台俗忌说明、「换一天」落地页带「换成这天」）、官网介绍页重排。细项见各组提交说明和 D-0047 第 41–77 条 | 各处 |
| 今日（App，头一天） | 「要不要每天说一声」收成一行：话＋「好」「不用」，高 36；照来的钟点问早上或晚上那句。按钮样子高 34、能点 44（`::after`） | `ui/TodayExtras.tsx`、`ui/ForMe.css` |
| 今日 | 「白天的好钟点过了…查看明天」480 宽以下都并排一行（原来 390 以下分两行）；长句里的时辰名连顿号不拆 | `redesign.css`、`ui/TodayView.tsx` |
| 全站排版 | 括号前的半格收进前一块（`tuck()`）；只带 `alm-nw` 的块和排版小 span 一律跟父元素（防旧的「后代 span」选择器）；叠成两行的清单说明写 `1 / span 2` 不写 `1 / -1` | `ui/tidy.tsx`、`redesign.css`、`ui/pick.css` |
| 选日子 · 忌日、做七、辞职、年后开工 | 四页的抬头和别的事一样（大标题＋「更换事项」）；忌日、做七的卡里写农历、第几周年、还有几天、备什么；辞职、年后开工定好后用同一张盖「定」字的卡 | `ui/OwnDays.tsx`、`ui/PickView.tsx`（`ownHead`）、`ui/next.css` |
| 选日子 · 婚嫁 | 没选生肖时头一句先请人选，「去选生肖」带到上面两个框 | `ui/AlmanacLeaf.tsx` |
| 清单行 | `.next-steps li` 改成可换行的弹性盒：左边不到 7 个字宽，右边的日子落到下一行 | `ui/next.css` |
| 靠右排的日期 | 结尾的「）」用 `endR()` 收掉右半格，格子要写 `text-align: end`（Safari 仍按原来的宽算） | `ui/tidy.tsx`、`ui/next.css` |
| 我的、提醒、人情账、这一周 | 输入框高 48；按钮行高 1.3、上下 6（折两行时不贴边）；「我们家的一年」窄屏一列（按格子宽判断，`@container`）；每笔「删掉」靠右 | `ui/mine.css`、`ui/remind.css`、`ui/next.css`、`ui/shun.css` |
| 标点 | 各家浏览器同一套：`html { text-spacing-trim: space-all }` 关掉 Chrome 自己的，行首括号顶格、相邻标点收半个字全照 `.pq-r`、`.pq-l`、`.pq-0`、`.zh`；繁体的句读只收四分之一（`.pq-m`）。改样式别再按浏览器分两套，也别给正文另写 `text-indent` 去凑 | `redesign.css`、`ui/tidy.tsx`（`cutNw`） |
| 分享图 | 折行按词（系统分词），不多占行；方位词整块 | `domain/shareImage.ts` |
| App（iPhone） | 内购取插件的写法改了（别把 Capacitor 插件对象直接从 async 函数返回）；没允许通知的那句带「打开手机设置」；App 里不提约合当地价、不出现三样没上架的推算；推算首页「常用」四项 | `services/store.ts`、`ui/RemindView.tsx`、`ui/DianjiView.tsx` 等，见 `docs/ios/SIM-CHECK.md` 第五节 |
| 检查 | `e2e/line-start.cjs` 加 `RESULTS=1`（连推算结果页、日课单）和时辰名拆行；`e2e/app-serve.cjs`、`app-walk.cjs`、`app-flows.cjs`（本机仿原生壳走 App 构建）；`e2e/result-share.cjs` | `e2e/` |
| App：没允许通知、日历 | 只有一处写法：`NoNotify`（照实说发不出来，后面一颗「打开手机设置」）和 `SettingsLink`；话在 `services/platform.ts` 的 `NO_NOTIFY`、`NO_SAVE`。别处要说同一件事就用它，别另写 | `ui/NoNotify.tsx` |
| App：试用那一句 | `trialNote(native)`：App 里写「试用结束前至少 24 小时取消不收钱」和在哪取消，网页版照旧。锁卡、开通卡、丧事页脚同一句 | `domain/products.ts` |
| 今日（App，头一天） | 点了「好」以后收成一行，高 36，下面不往下跳；没点的时候也是 36 | `ui/TodayExtras.tsx`、`ui/ForMe.css` |
| 行尾的「›」 | 又有 33 处改用 `withGo('…')`，箭头跟着最后一个词走。新写的一律用它，不写 `{tidy('…')}<span className="go"> ›</span>` | 13 个页面文件 |
| 官网介绍页 | 词不从中间断（`docs/site/intro-audit.cjs` 查）；月度、年度两栏的价格和说明对齐；三个小标签一个样；行首的书名号、括号顶到左边线；繁体的句读不叠 | `site/huangli/index.html` |

## 七、2026-12-25 之后又改了什么（给界面账户）

照第十一批 30 天走查的问题表，分十八个组逐屏改。每屏改前差在哪、改后几分，在 `docs/ui/r11-清单/` 各组的单子里；为什么这样定，在 `docs/decisions/0047-tuisuan-dianji-dingduo.md` 第 115–178 条。改界面前先看下面「公共的写法」，别在自己那一页另写一套。

### 公共的写法（哪一屏都一样）

| 哪一屏 | 改了什么、为什么 | 哪个文件、公共写法 |
|---|---|---|
| 全站·圆角 | 只有四档，原来同一种卡片几种圆角：小标签、印章 4；按钮、输入框、提示盒、月历格 10；一行的条、小卡 12；卡片、弹层 16；圆的 999。例外三处：不到 8 高的色条 2，分段选择里面那层 8，左上角图标 7 | D-0046 第七节；`redesign.css` 里那行注释还写着「三档」，以 D-0046 为准。查：`e2e/typo-audit.cjs`（`CHECK=1`）、`e2e/style-census.cjs` |
| 全站·带「›」的链接 | 箭头跟着最后几个字走，不单独掉到下一行；箭头底下不画下划线 | `ui/tidy.tsx` 的 `withGo('…')`。箭头在弹性盒里自己占一格的那几种行不用它。查：`e2e/go-line.cjs`、`e2e/line-start.cjs` |
| 全站·折行 | 标点跟着前面那几个字走；长句在窄屏上只在逗号后、括号前折；干支加年月日时、事名、书名、「十二个时辰」这类词不拆 | 一律过 `tidy()`；书里的原文用 `tidyBook()`，只排版不改字；用户自己填的用 `tidyUser()`；大字标题用 `tidyWords()`。新的不拆词加进 `ui/tidy.tsx` 的 `TOKEN`。查：`e2e/word-split.cjs` |
| 全站·电脑上看 | 「手机日历」自动写成「日历」，「手机上的时间」写成「这台电脑的时间」 | `tidy()` 里一处换，页面照常写「手机日历」就行 |
| 全站·弹层 | 开着时按返回先关弹层；关了以后停在原处，页面不重建 | `ui/layer.ts`：开用 `pushLayer(名字, 关的函数)`，关用 `popLayer()`。账号页、罗盘、分享预览都走它；新弹层照用，别自己写 `history.pushState`。查：`e2e/layer-back.cjs` |
| 全站·年份 | 跨了年、又差六十天以上才写「2027年」；原来有的写有的不写 | `domain/familyDays.ts` 的 `yearOf`、`dayOf`；「去掉：某事 某日」用 `dropLabel` |
| 全站·定好的事叫什么 | 用户写过名字的，处处用那个名字 | `services/picked.ts` 的 `calledAs(事项, 日期)`；名字不进网址 |
| 全站·同一句结论 | 大事要不要另挑、几点好、照习俗定的日子怎么说，都只在一处算，页面不自己写 | `domain/talk.ts` 的 `bigOff`；`domain/goodHours.ts` 的 `holdBiz`、`hourLead`；`domain/calendarShare.ts` 的 `fixedDay`、`folkGo`；`domain/errand.ts` 的 `errandOf`、`setGo`。`domain/hourSay.ts` 里也有一个叫 `hourLead` 的，是另一个函数，引的时候看清 |
| 全站·家里有白事 | 一百天内、头一年，两段各自少说什么 | `services/family.ts` 的 `mournYear(日期, 天数)`；新写劝人热闹的话之前先问它 |
| 全站·「回到刚才」「撤回」 | 只在底栏上面让出的一条里出现，不压字、不压按钮；一滑就收 | `ui/shelf.ts`、`ui/Feel.tsx`。查：`e2e/pill-clear.cjs` |
| 全站·勾选框 | 一个样子：圆角方框、黑底白勾，和字对齐 | `redesign.css` 一处，各页不再自己画 |
| 全站·点按区 | 撑大到 44 的时候不许盖到别的字上；不够就把那一行做高 | 查：`e2e/tap-center.cjs` |
| 全站·晚到的内容 | 往下滑过以后，上面的块晚到、变高，眼前那一行不动 | `ui/stay.ts` 的 `useStay`，现在只有今日页接了。查：`e2e/load-shift.cjs`（`ONLY=scroll`） |
| 全站·过零点 | 半夜开着的页面自己换到新的一天 | `services/now.ts` 的 `useNow('hour')`、`useNow('minute')`；别在页面里自己存一个「今天」 |
| 全站·没存下、没允许通知 | 各只有一句话 | `services/platform.ts` 的 `NO_SAVE`、`NO_NOTIFY`；`ui/NoNotify.tsx`；存储出错由 `services/storage.ts` 一处管 |
| 全站·繁体的宋体 | iPhone、安卓没有繁体宋体，标题原来整行变黑体。选了繁体才下载自带的那两份；省流量、网很慢的不下 | `serif-fan.css`（由 `scripts/build-fan-rare.py` 写出，别手改）、`ui/App.tsx`。字体文件换了名字，这份样式、介绍页 `site/huangli/index.html`、专题页 `server/zeri.ts` 三处要一致，`scripts/build-ui-fonts.py` 会一起改；`tests/round40-7.test.ts`、`tests/ui-fonts.test.ts` 守着 |
| 全站·首屏样式 | 上限 204,800 字节，2026-12-25 开工时打包量到 195,621（第四节写的 202,262 是前一天的数） | 新样式照旧放各页自己的文件，不往 `redesign.css`、`app.css`、`almanac.css` 里加 |

### 逐屏

| 哪一屏 | 改了什么、为什么 | 哪个文件、公共写法 |
|---|---|---|
| 今日 | 六段次序定死：日子牌、接下来的事、时辰、老讲究、分享、要办什么事；宽屏左边放前两块，右边放后三块。原来同一个去处一屏里重复几次 | `ui/TodayView.tsx`；D-0047 第 138 条 |
| 今日·财神、喜神那行 | 点了开罗盘 | `ui/CompassGo.tsx` |
| 今日·「古书里的××」 | 过节、交节那几天首页一句，点开是一屏原文，能全部抄走 | `domain/jieQuotes.ts`、`ui/dianji/JieView.tsx`，地址 `#/dianji/jie?k=小年` |
| 今日·在国外过年 | 过年前七周起，一周一件，可以关掉 | `ui/AbroadYear.tsx`、`domain/abroadYear.ts` |
| 今日·给家里打电话 | 两边各是几点一起写 | `ui/CallGo.tsx`、`domain/callHome.ts` |
| 罗盘 | 外圈墨绿描金，里面纸面；指北、记号、对上只用金和墨。点了才下载，下得慢写「正在打开罗盘」；电脑不出 | `ui/CompassGo.tsx`（入口、`canCompass`）、`ui/Compass.tsx`、`domain/compass.ts` |
| 选日子·结论卡 | 会员、免费同一张，电脑上两栏。点「只是去领证」这类按钮，自己停在原处 | `ui/PickView.tsx`。查：`e2e/pick-stay.cjs` |
| 选日子·定好以后 | 清单方框和字对中线，宽屏分栏；换一天、取消、撤回各一种说法 | `ui/PickedDays.tsx`、`ui/NextThing.tsx`。查：`e2e/after-pick.cjs` |
| 办过的事 | 点开是那件事自己的单子，不再跳到那天的黄历 | `ui/DoneSheet.tsx` |
| 推算·我家九宫格 | 新的一样：九格一张图，点一格看那一边 | `ui/dianji/tools/WojiaTool.tsx`、`ui/dianji/tools/Wojia.css`、`domain/wojia.ts`，地址 `#/tuisuan/wojia` |
| 日课单 | 客户单一件一块，文武线框，签名、盖章有位置；屏上预览按纸面缩放，不切字 | `ui/ProView.tsx`、`ui/printFit.ts`、`domain/redSheetImage.ts` |
| 我的·一年到头、每月一条 | 两样都是为一年只来几回的人做的，放进手机日历后点回来有自己的一页 | `ui/YearRound.tsx`、`ui/MonthlyCal.tsx`、`ui/YueView.tsx`，地址 `#/yue?m=2027-01` |
| 从手机日历点回来 | 日历里写的那句原样摆在最上面 | `ui/CalTa.tsx`、`domain/calLink.ts` |
| 过年安排 | 从哪条日历点进来，哪条排最上 | `ui/GuonianView.tsx`，地址 `#/guonian?k=chuwu` |
| 分享预览 | 今日图三个样子，点、左右滑都能换；图不跟深色走 | `ui/SharePreview.tsx`、`domain/shareLooks.ts`、`domain/shareScenes.ts` |
| 典籍 | 长表先出三屏，点开看全；长篇每三四屏一折；手机上日表一件一块 | `ui/dianji/Markdown.tsx`、`ui/dianji/dianjiPages.css` |
| 小组件 | 自带宋体的字一律用 `Serif.say(…)` 写：里头写明了按哪种语言排，不写的话中文手机上会截成「…」。新的一款「撕历」 | `ios/App/HuangliWidget/Almanac.swift`、`ios/App/HuangliWidget/Tear.swift` |

### 收尾又改的（2026-12-25 晚）

- **共用样式的新家**：选日子卡底下那排小字链接在 `src/ui/pick.css`；一排几颗的选择钮 `.sd-pick`（神诞、本命、合婚、文昌）在 `src/ui/dianji/toolResults.css`；「我家」收着的那一行在 `src/almanac.css`。几页都用的样式别写进某一页自己的 css，改完跑 `RESULTS=1 node e2e/css-order.cjs <地址>`。
- **`useStay` 挂在 `App.tsx` 的 `<main>` 上**，每一页都有，别的页不要再挂一次。
- **第一屏先摆**（`scripts/build-first.ts`、`src/services/first.ts`）：官网构建时画好今日、选日子的第一屏。今日页、选日子页改了版面，不用改这里，重新构建就跟上；加了「到几点换一句」的新话，要在 `scripts/first-draw.ts` 的 `HOURS` 里补上，发布前跑 `e2e/first-screen.cjs`。
- **典籍折着的小节**被「出处」链接跳到时，折叠标题左边也有金线。
- **时辰盘**：交节以前的格子「不算／上月／大吉」三行；「22:10 后可用」红签上下留了边。
- **勾选框**：全站 22×22；给输入框写 `min-height` 时别忘了 `:not([type='checkbox'])`。
- **辅助检查**：`tap-center`、`result-share`、`pill-clear`、`fast-tap` 的误报改掉了；报红就是真的。

### 又一批：照 iPhone 截图逐屏改（2026-12-26，为什么见 D-0046、D-0047 第 181–186 条）

| 哪一屏 | 改了什么 | 哪个文件、公共写法 |
|---|---|---|
| 全站 | 选中都是实底加「✓」；填错的红字贴在那一格下面；一屏最多一颗实底主按钮；只有标题、标签、居中的按钮平衡折行 | D-0046；别的页别再写自己的选中样子 |
| 全站 | 顶栏固定在最上面（`position: fixed`），收键盘、滚回页顶不再掉到页面中间 | `src/ui/` 样式里顶栏那段；要贴顶的条照它的高度让开 |
| 全站 | 「定好了」「已复制」「重新算好」不按秒自己收，去看别的才收 | `PickView.tsx`、`ShareButtons`；别再用计时器收提示，一收下面就跳 |
| 推算各样 | 出结果后，填的那张表收成一行，旁边「改」；按钮一律叫「看结果」 | `src/ui/dianji/toolKit.tsx` 的 `Form`，传 `sum` |
| 小六壬、解梦、典籍检索、选日子没找到 | 底下常年一行「找人帮忙」，**不能删、不能折起来** | `src/ui/CrisisHelp.tsx` 的 `HelpLine` |
| 我的 | 首屏只留最近三件，「看全部」展开；「我们家的一年」平常收着；「这个月」改叫「最近」 | `src/ui/MineView.tsx` |
| 今日 | 时辰格交节前只写「不算」；日签和选日子同一排法 | `src/ui/TodayView.tsx` |
| 日课单 | 定过稿的收成一行；手机上两日比较左右两栏；客户单分行标名；竖排单默认放大 | `src/ui/ProView.tsx`；老稿照老样子重印，改单子的排法要用 `proBase.ts` 的单子版本号隔开 |
| 开通会员 | 价钱一档一行，说明折起来，按钮固定在底下 | `src/ui/AccountContent.css` |
| 典籍 | 锁着的篇先露开头几行；检索同一本书归一张卡 | `src/domain/dianjiPlain.ts` 管字怎么显示，书里原文不动 |

### 再一批：30 天重走和 iPhone 实拍看出来的（2026-12-26，为什么见 D-0047 第 187–263 条）
- **先问一声那屏**（`src/ui/CrisisHelp.tsx`）：多一颗「病了、伤了」，四处一样；选日子打长句时先写「正在看…」，不出候选；典籍点「我在查书，接着找」以后只列书，不再叫人挑日子，电话留在底下（D-0047 第 231–233 条）。

| 哪一屏 | 改了什么 | 哪个文件、公共写法 |
|---|---|---|
| 全站 | 日期只写「12月26日（周六），还有 2 天」一种；「）」收尾的下划线用字距收 | `tidy()`、`.pq-r`；别再写负边距 |
| 全站 | 打字时页面不自己跑；回车键写「搜索」「完成」；弹滚轮时框里不空 | `src/ui/common.tsx`、`src/ui/stay.ts` 的 `land()`；新加的框照抄 `enterKeyHint` |
| 今日 | 冲本人那天，大事不列在「宜」里；大年初一不请人开提醒；换月那天最上面写九宫格怎么换 | `AlmanacLeaf.tsx`、`TodayExtras.tsx`；改完跑 `e2e/today-fold.cjs` |
| 今日（网页、什么都没存） | 「填生日」底下一行小字「以前定过日子的……在这里拿回来」；App 和主屏幕图标不出 | `src/ui/ForMe.tsx` |
| 我家 | 打开直接停在卡顶，不慢滚；保存条贴底 | `TodayView.tsx`；别再加「滚到保存条」 |
| 选日子 | 定好以后按先后荐下一件（签约、装修、开业……）；婚礼单子两人一起勾，写「新娘 1月6日勾的」 | `NextThing.tsx`、`src/domain/tickLink.ts`；勾的人和日期放在链接 # 后面，不带生日 |
| 出远门 | 几点走只听时辰盘；「最近哪天」全站同一天 | `src/domain/eventSay.ts`、`src/services/homePlan.ts` 的 `roadAt`；别在页面里自己算 |
| 小六壬、解梦、典籍检索、选日子 | 认不出的先问「是哪一样」，那屏上头就是电话；原话不配吉凶 | `src/ui/CrisisHelp.tsx` 的 `AskFirst`、`AskKind`；**电话和前三颗钮不能删、不能折、不能挪到平常的类后面** |
| 推算 | 两人合八字、宿曜的大字只写合不合；九宫格正中写「大门口」 | `src/ui/dianji/tools/` |
| 日课单 | 定稿列表写等级，不打勾；不足 360 宽页码自占一行 | `ProView.tsx` |
| 典籍节日页 | 照成书先后排，每条带书名、卷次、年代；复制时带出处 | `src/domain/jieQuotes.ts` |
| 设置 | 超大字号时「完成」不盖住开关 | `src/redesign.css` |
| 小组件 | 存三个月的日子；大字、深色、透明、带色桌面都量过 | `ios/App/HuangliWidget/`；改完跑 `ios-widget.yml` |

### 2026-12-27 又改的（为什么见 D-0047 第 264–274 条）

- **按钮叫法**：同一个动作全站一个名字，对照表 `docs/ui/按钮叫法.md`，全部按钮 `docs/ui/按钮叫法-全表.tsv`（`node scripts/button-names.cjs` 重新生成）。新加按钮先查这张表。「加到日历」不再叫「放进手机日历」。
- **「提醒」「我的」**：定好的日子那一排一个样：「换一天」是按钮，「去掉」是淡字，加了「›」的是去别的页。
- **打字格**：`ui/keepTyped.ts` 在 `main.tsx` 最前头装一次，Safari 里打字不再被重画盖掉；谁都不要在它前面加 `input`、`change`、`click` 的捕获监听。
- **求助的话**：日课单点「定稿」后，电话搬到页面最上头那一处（`Say.tsx` 的 `heardIn`、`CrisisHelp.tsx` 的 `LeftCard`）；换到别页第二次才收。
- **典籍阅读条**：到底了还有收着的节，写「还有 N 节没展开」，点了展开下一节；全展开才 100%（`ui/dianji/`）。
- **选日子搜索**：没有真凭据的不进某件事，写「老书没单列，照平常事看」再答那天；定死日子的习俗（年夜饭、拜年、回娘家）直接说哪天。
- **「不宜」**：出行八个方向也用红底，和安灶、修房一样；等级「凶」不挂在方向上。
- **勾选框**一律 22×22、对齐第一行字；设置弹层高 486，375×667 以上不用滚；页脚三处同一句话。
- **首屏样式**压到 198 KB（上限 204,800 字节）；「我家」表单的样式在 `ui/review-jia.css`，日课单打印的在 `ui/pro.css`。
- **服务器闪一下**（502、503、504、52x）自动再取一次，两次都坏才出「没连上」。

### 2026-12-28 又改的（为什么见 D-0048、CHANGELOG 同日各节）

| 屏 | 现在长什么样 | 在哪 |
|---|---|---|
| 求助卡 | 整卡底下多一行「不是这个？」，几颗小字按钮换到别的卡；一格 5em 起的格子，320 宽超大字号也不剩单字 | `src/ui/CrisisHelp.tsx` |
| 解梦 | 整句都认得才给一句大结论；其余头一屏是「你梦里有这几样」一行一行照书说，下面问「醒来是什么感觉？」六颗按钮，点了再给结论 | `src/ui/dianji/tools/DreamTool.tsx`、`src/domain/dreamBook.ts` |
| 小六壬 | 先说这一宫的大意；下面「你盼的是？」四颗，两列两行一样高，点了只换说法、不另算一次 | `src/ui/dianji/tools/XiaoliurenTool.tsx`、`src/ui/dianji/toolResults.css` 的 `.xl-want` |
| 典籍搜索 | 拿不准时不硬答，头一张卡是「你想问的是不是」三条，点哪条答哪条 | `src/ui/dianji/DianjiBook.tsx` |

- 打的字认不出，说「换种说法试试」并给个例子（创始人定）。这句别改长，也别换成「没有结果」。
- 解梦首屏离上限不到 1 KB，加图、加样式前先跑 `npx vitest run tests/first-load.test.ts`。
- 商店配图、官网配图里有解梦、小六壬、典籍搜索这几屏的，要重拍。

### 专题页和官网怎么接

| 哪一屏 | 改了什么、为什么 | 哪个文件、公共写法 |
|---|---|---|
| 介绍页 `/huangli` | 「依据」改成拿一个日子从头推一遍 | `site/huangli/index.html`。改了字要重做繁体字表：在 `apps/huangli` 里跑 `MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts` |
| 按事看吉日 `/huangli/zeri/` | 不用脚本也看得全：服务端直接写出日子和等级；繁体引介绍页同一份宋体 | `server/zeri.ts`、`server/zeriMonth.ts`；上线用的页面由 `npm run build:site` 预先算好（`scripts/build-topics.ts`）。查：`e2e/zeri-scan.cjs` |
| 接到官网 | 三样都由黄历自己的 Worker 出，官网只转发 | `docs/site/INTEGRATION.md` 第 0–2 节，次序不能颠倒 |

**官网仓库（`Wengua_Meihua`）原来记的三处，2026-12-29 核过线上都已改好**；还剩首页断行和标题两处在 PR #29，等创始人点头。原来的三处留作记录：

1. 首页导航、页脚、两张产品卡的「•」画得小（直径 0.14 字，黄历这边是 0.26 字），要重做那两份小字体。
2. 首页手机里那张黄历画面是旧版。官网仓库不用改，黄历 Worker 部署以后自动换。
3. 帮助页一页里有两种大小的点，第 1 条改好就一起好。

## 八、2026-12-29 收尾（PR #72 起，给界面账户）

| 哪里 | 改了什么、为什么 | 哪个文件、要留意的 |
|---|---|---|
| 页头、底栏 | 长按「设置」会弹出「拷贝｜查询」，整条都不许选字 | `src/ui/feel.css` 开头。新加进页头、底栏的字不用再单独写 |
| 打开时先摆的第一屏 | 只给手指点的窄屏；电脑缩窄的窗口字对不上，要空等 8 秒 | `scripts/first-hint.js`。今日页改了字，`tests/round40-8-first` 会提醒 |
| 选日子：上牌、过户 | 只荐办事大厅上班的日子；元旦在哪都算不上班 | `src/ui/PickView.tsx`、`src/domain/holidayTables.ts` 的 `isOfficeDay` |
| 日课单：过世的日子 | 可以按农历填 | `src/ui/ProView.tsx` |
| 等级变了的那张提醒卡 | 跟页面一起出，不晚到把下面推走 | `src/services/pickedCheck.ts` |
| 客户单，特大、超大字 | 「理由」最后一块不拆，末行不剩一个字；中间的书名照字折，不然成三行短的。逐屏走会把这几处报成「不拆的词拆了」，是特意的 | `src/ui/pro.css` 手机横排单那一段 |
| 没填资料的人问「往后哪天最好」 | 答案存在边缘，第二个人几十毫秒就看到 | `worker/index.ts` 的 `isCommonAsk`。请求里加了新参数，和个人有关的千万别放进那张名单 |
| App Store 配图 | 20 张按现在的界面重拍；拍之前核一遍停在该停的地方 | `docs/ios/store/`；界面再改就推一条 `ios-store/…` 分支重拍（`docs/ios/store-shots.cjs`） |

### 官网盲审第一轮（2026-12-30）

| 哪里 | 现在 | 文件 |
|---|---|---|
| 介绍页 | 首屏八件事点了当场出日子；各节换了次序；正文黑体、标题宋体；分享图三张去掉 | `site/huangli/index.html` |
| 按事看吉日 | 新顶栏（手机三横线菜单）、搜索、三栏页脚，标题电脑上 44px | `server/zeri.ts`、`server/zeriMonth.ts` |
| 选日子 | 地址带 `bk=1` 时直接停在「每部书怎么说」 | `ui/PickView.tsx` |
| 分享图 | 日期旁写明是哪件事 | `server/shareCard.ts` |
| 选日子「每部书怎么说」 | 《剋择讲义》有小忌的，那一行和收起时的一句都写「有小忌」；没点名的书照写它的总评（第三至第五轮） | `src/domain/booksSay.ts` |
| 今日、选日子 | 元旦照除夕、初一那样写「这天是元旦」；选日子页脚、日课单末行改成「八部择日书合看」（第六轮） | `server/almanac.ts`、`ui/PickView.tsx`、`ui/ProView.tsx` |
| 选日子「每部书怎么说」 | 有书另有一条点名说不宜的，收起时那句写「《某书》另说这天不宜某某」；《董公》给这天的总评，没点名的事也照写（第七轮） | `src/domain/booksSay.ts`、`server/duizhao.ts` |
| 假日名 | 五月一日前后那几天写「劳动节假期」（原来是「劳动假期」）；「五一这 5 天」不变（第十一、十二轮） | `src/domain/holidayTables.ts`、`src/domain/fewDays.ts` |
| 按事看吉日 | 要避开的生肖逐个写原因；领证只因排不出接亲钟点的照写「平」；目录头一张卡加结婚、领证；折叠一律用「＋／−」（第十二轮，官网盲审到此收尾） | `server/zeri.ts`、`server/zeriMonth.ts` |

## 2027-01-02 · 官网最后一轮盲审顺带动到 App 的几处

| 哪里 | 现在 | 文件 |
|---|---|---|
| 祭祀、设斋 | 《玉匣记》有逐日说法的写「另有讲法」，不算票；没点名这件事的书写「没提这件事，不算票」 | `src/domain/booksSay.ts`、`server/yuxiaji.ts` |
| 每部书怎么说（收起那句） | 没有书说忌、只因冲太岁低一等的，写「另逢岁破，低一等」，不再写「另有小不利」 | `src/domain/booksSay.ts` |
| 今日页 | 链接带 `yun=1` 时直接打开「家有孕妇」那一格 | `ui/TodayView.tsx` |
| 最近的好日子 | 只有「平」的，跳过没有好钟点的那天 | `services/ahead.ts` |
| 分享链接打不开、对不上 | 两句改短，说清请谁再发一次 | `ui/PickView.tsx` |
| 日课单核对单 | 丧事「当天没有天克地冲」，月柱冲亡者生年另写；没算的几样写「请自行核对」 | `ui/ProView.tsx` |

**App 里还没做、你那边看着办**：勾了「家有孕妇」以后，「最近的好日子」「最近的周末」两张卡没标胎神在床的日子。**送审图**：第 1 张（4月17日开业）、第 3 张（六月订婚）的等级随 1.43.0 变了，要重拍。

## 2027-01-02 夜 · 核对单和判语

| 哪里 | 现在 | 文件 |
|---|---|---|
| 日课单核对单 | 说可以、说不宜的书一部一行，写卷次、章名；提醒里的书名后面也写出处 | `ui/ProView.tsx`、`src/domain/placeOf.ts`、`server/juan.ts` |
| 各处判语 | 「这里只说明」「不加分」「约一半日子都这样」「留意即可」这类去掉 | `server/yuxiaji.ts`、`src/domain/plain.ts`、`src/domain/say.ts` |

**App 界面上的字这边停手了，等你的新界面**。逐句改过的两批放在分支 `claude/app-yongci`、`claude/app-yongci-2`（清单在 `docs/ui/app-yongci-2/`），没测过，只当材料；你那边合进主线后再一起挑。
