# g5 复核台账（推算后半 13 页）

复核日期：2026-12-20 晚。分支 claude/visual-audit（最新提交 76bb38a0）。
截图：13 个工具按 `full.cjs tool-<id>` 重截（1280 深色分段、390 浅色分段、1280 浅色、390 深色），存 scratchpad `va/now/`；另用 Playwright 量了计算样式（折叠条高度、表单卡标题下边距、结论表 dd 字重与字号、九宫格格高、`.dj-scope` 个数、出处原文、`.pro-why` 原文）。
说明：截图脚本用的是新浏览器环境，所以说明卡都是「第一次打开」的展开状态；眼跳 390 浅色那张没跑出结果（脚本没选中下拉，和 App 无关），手机上的词语断行改看别的工具。
路径相对 `apps/huangli/src/`。

| 序号 | 等级 | 原问题（一句） | 现状 | 依据 | 还要怎么改（只对 部分/没改：具体到源文件:行号或 CSS 选择器与改法） |
|---|---|---|---|---|---|
| g5-1 | A | 全角括号「（」被裁成半角宽（七页） | 已改 | ui/dianji/toolResults.css:152 `.dj-tool .alm-nw { text-spacing-trim: space-all }`；截图 xiaoliuren「赤口（这一课）」、yingqin「（老说法）」、guansha「（对照表）」、anzao「（女主人）」、suyao「（三九秘宿）」、donggong「2026年（2月4日立春起）」、zuoqi「（2015年5月1日…）」都是全宽 | — |
| g5-2 | B | 手机首屏被默认展开的说明卡占满 | 已改 | ui/dianji/DianjiView.tsx:633-662：只有第一次打开这个工具时 `open={first}`，之后记在 localStorage 里、默认收起（截图是新环境，所以是展开的） | — |
| g5-3 | B | 说明卡里折叠标题比小标题还小，层级倒了 | 已改 | toolResults.css:156-157：折叠标题改 `--fs-md`，`.dj-tintro-h` 改 `--fs-sm`；截图 zuoqi-1280dark-0 | — |
| g5-4 | B | 表单卡标题和页面 h1 一字不差（宿曜、关煞、安灶、动工、本命） | 本轮已改 | 本轮（2026-12-20 晚）：表单标题改：宿曜「你的生日」、关煞「孩子的生日」、安灶「房子与年份」、动工「房子朝向」、本命「看谁、哪一年」。原核：实测 h1 与 `.pro-card > h2` 相同：SuyaoTool.tsx:104、GuanshaTool.tsx:95、AnzaoTool.tsx:64、DonggongTool.tsx:159、BenmingTool.tsx:115 | 把 `title` 改成说明要填什么：宿曜「你的生日」、关煞「孩子的生日」、安灶「房子与年份」、动工「房子朝向」、本命「看谁、哪一年」 |
| g5-5 | B | 表单卡标题紧贴第一个字段（8px） | 已改 | toolResults.css:170 `.dj-tool .pro-card > h2.dj-h { margin-bottom: 18px }`，实测 18px | — |
| g5-6 | B | 「哪一处／看谁」写在行内带冒号；只有「家」一处也摆选择器 | 本轮已改 | 本轮（2026-12-20 晚）：BenmingTool.tsx「看谁」改成 `sd-pick` 写法：标签在上、粗体、无冒号，`role="group" aria-labelledby`；Benming.css 按钮自适应列宽。原核：只有一处时不再显示（安灶、修房、动工截图里都没有了）；本命「看谁：✓丈夫 妻子」仍是行内、带冒号的细字（benming-1280dark-0） | BenmingTool.tsx:122-126：把 `<p className="alm-place-pick">看谁：…` 改成和别的字段一样，标签放上方、粗体、去掉冒号（例如 `<span id="bm-who">看谁</span>` 再加 `role="group" aria-labelledby`，和 ShendanTool.tsx:98-100 的 `sd-pick` 写法一样） |
| g5-7 | B | 用不上的字段仍整块灰着摆出来（神诞名字、本命出生年、动工兼向） | 已改 | CHANGELOG「续七」；ShendanTool.tsx:108 名字框只在「找神佛」时出现；截图 shendan、benming、donggong 都没有灰框了 | — |
| g5-8 | B | 日期显示 05/01/2015、时刻 01:41 AM，做七没有「即…」 | 已改 | CHANGELOG「续六」DateBox：截图里显示「2015年5月1日」，小六壬时刻显示「09:09」（24 小时制），框外也不用再写「即…」 | — |
| g5-9 | B | 结论卡左栏按各页最长标签定宽，换工具时左右跳 | 已改 | toolResults.css:176 统一 7.5em；截图 chuxing「出行专书另一说」一行放下，各页值列起点相同 | — |
| g5-10 | B | dd 里 small 说明字小；dd 主值一律 600 粗体，没有重点 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css 末段 `.dj-ans-rows dd` 改 500；Tag 与单独一行的结论仍醒目。原核：说明已放大：toolResults.css:186，实测 15px；主值仍是 600：toolResults.css:39，实测 13 页 `font-weight: 600` | toolResults.css:39 `.dj-ans-rows dd` 改 `font-weight: 500`；真正的结论（「不宜」「正西最顺」）已经有 `Tag` 或单独一行，需要强调的再单独包 `<b>` |
| g5-11 | B | 折叠条第一条比后面高；标签表底线和第一个折叠条顶线相隔约 30px，成了两条平行线 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css `section:has(> .dj-tt:last-child) + .dj-more2`、`section:has(> .dj-zx-days:last-child) + .dj-more2` 去顶线与上外距；g45fix/tool-zuoxiang-1280dark-1 只剩一条线。原核：高度已一样：实测 53/54px；但双线还在：xiaoliuren、shendan、suyao、chuxing、anzao、xiufang、benming 第一条 `.dj-more2` 前面那一块的底线和它自己的顶线相隔 30px（xiaoliuren-1280dark-1、shendan-1280dark-1） | toolResults.css 加一条 `section:has(> .dj-tt:last-child) + .dj-more2, .dj-plan9 + .dj-more2 { border-top: 0; margin-top: 0; }`（或者把 189 行的 `.dj-more2 { margin-top: 18px }` 在前一块以横线收尾时改成 0） |
| g5-12 | B | 4 页方位九宫格方位名、正中格、格高各不相同 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css 电脑上（≥681px）`.dj-plan9-grid > div { min-height: 7.5rem }`，本命、出行、安灶、修房格高一致。原核：方位名统一写「正北」，正中统一写「房子正中」或「你在这里」，本命也去掉了衬线粗体（CHANGELOG「续八」，截图 anzao、xiufang、benming、chuxing）；格高仍不一样：实测本命 74px，出行 120–134px，安灶 120–124px，修房 122–126px | toolResults.css:77 `.dj-plan9-grid > div { min-height: 7.5em }` 的 em 跟着小字号走，只有约 75px：改成 `min-height: 7.5rem`（约 120px），或者只在电脑上 `@media (min-width:681px)` 统一 |
| g5-13 | B | 吉凶小标签成对的词不对称 | 本轮已改 | 本轮（2026-12-20 晚）：AnzaoIntro.ts 改「宜」「不宜」「两说」；XiufangIntro.ts 改「宜动、可以动、有煞、不宜动」，词条「吉方」改「宜动」；动工「好／平／稍差／不宜」按定稿不动。原核：宿曜「宜／不宜」、安灶「宜／不宜」、修房「宜动／可以动／有煞／不宜动」已改（suyao-1280dark-1、anzao-1280dark-1、xiufang-1280dark-1）；动工「好／平／稍差／不宜」是有意保留的（HANDOFF「续八」没做、CHANGELOG「续八」）；但说明卡还是旧说法：安灶写「宜安灶」「不宜」，修房写「吉方」 | tools/AnzaoIntro.ts:5 改「每个方位标『宜』『不宜』或『两说』」；tools/XiufangIntro.ts:5 改「可以动、有煞、不宜动或宜动」，:7 词条「吉方、可以动」改成「宜动、可以动」，释义里的「吉方：」也改成「宜动：」 |
| g5-14 | B | 做七写「星期四」，别处写「周二」 | 已改 | zuoqi-1280dark-0 表格与结论卡都写「周四」「周六」 | — |
| g5-15 | B | 手机上三个按钮排成 2+1，最后一个独占一行（做七、宿曜） | 本轮已改 | 本轮（2026-12-20 晚）：没动 redesign.css；toolResults.css ≤560px 正好三个按钮时三等分一行（大字号档退回一列）；g45fix/tool-zuoqi-390light-1「导出日历」与前两个同一行。原核：redesign.css:563-565 手机上 `.dj-share` 是两栏，第三个 `grid-column: 1 / -1`；截图 zuoqi-390light-1「导出日历」、suyao-390light-0「清空对方」仍独占一行 | redesign.css:565 删掉，改 `.app .dj-share:has(> button:nth-child(3):last-child) { grid-template-columns: repeat(3, 1fr); }`（三个按钮三等分一行；字放不下时 `padding-inline: 8px`） |
| g5-16 | B | 说明卡首句、要点在电脑上提前折行，右边空一截 | 本轮已改 | 本轮（2026-12-20 晚）：没动 tidy.tsx；toolResults.css 宽屏下说明卡首句、要点的句尾不断行保护放开（`.tw > .alm-nw:last-child { white-space: normal }`）并加 `text-wrap: pretty`，窄屏仍防孤字。原核：shendan「今年的生日／在哪天。」、suyao「两个人合／不合得来。」、chuxing「各标『宜』／『平』『不宜』」、benming「哪几天／要小心。」、anzao「挑哪天／的入口。」、donggong「收在／『展开』里。」都还在（各页 1280dark-0）；原因是 ui/tidy.tsx 句尾 3 字不拆的规则 | DianjiView.tsx:661 首句和 :668/:672 的 li 不过 `tidy`，或者给 `tidy` 传较大的 `min` 只保留书名、日期不拆；也可以只在宽屏跳过句尾保护（窄屏仍防孤字） |
| g5-17 | C | 手机正文、结果说明、「可以这样用」里的词被拆开 | 本轮已改 | 本轮（2026-12-20 晚）：没走 phrases()，改用 CSS：`.dj-ans-say`、`.dj-todo li`、dd 里 small、`.dj-tt small` 加 `word-break: keep-all` + `overflow-wrap: anywhere`，只在标点处换行。原核：yingqin-390light-1「指南／针」×2；chuxing-390light-0「不必担／心」、-1「平／安」；guansha-390light-0「将来没／有关系」「多／照看些」；suyao-390light-1「谈／生意」「做新／衣服」 | ui/dianji/answer.tsx:47 `Todo` 的 `<li>` 和 :24 `.dj-ans-say` 对字符串先过 `phrases()`（照 :22 大字结论的写法）；结论表 dd 里的 `<small>` 在各工具里用 `tidy()`，也改成 `phrases()` 再 `tidy()`，只在标点后换行 |
| g5-18 | B | 结论卡下面又接金色竖线提示框，框和线太多 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css `.dj-tool .dj-scope` 去金线、去底色、无内距，成灰色小字。原核：toolResults.css:2-9 `.dj-tool .dj-scope` 仍有 3px 金色竖线和底色；实测做七 2 个（Tools.tsx:605、:627），动工 2 个（DonggongTool.tsx:255、:278） | toolResults.css:2-9 `.dj-scope` 改成普通灰色说明行：去掉 `border-inline-start`、`background`，`color: var(--mo-2)`、`padding: 0`；真正的警示另加类名 |
| g5-19 | C | 正文里反复出现「选日子 › 出行」这类带 › 的界面路径 | 本轮已改 | 本轮（2026-12-20 晚）：13 页正文改「「选日子」里的「出行」」等，链接文字改「去挑出行／安灶／修造起房／破土动工的日子」；合婚（g4 那一页）的「选日子 › 婚嫁」没动，测试 hehunWhen 依赖原文。原核：tools/*.tsx 与 *Intro.ts 里共 17 处「选日子 › …」；截图 chuxing-1280dark-0 一页 5 处，anzao、xiufang、donggong 也有 | 正文改「『选日子』里的『出行』」，链接文字改「去挑出行的日子」：ChuxingTool.tsx:134、:182，ChuxingIntro.ts:5，AnzaoTool.tsx:69，DonggongTool.tsx:239、:278，以及各页 Todo 里的链接文字（`grep -rn "选日子 ›" src/ui/dianji/tools`） |
| g5-20 | C | 按钮下的注（`.pro-why`）多半不是写给填表人看的，隐私说法不一 | 本轮已改 | 本轮（2026-12-20 晚）：出行、安灶的 note 删掉；动工、本命隐私句挪进生日框 Hint，统一说「这台设备」（和合婚、朝向配日子一致，不说「手机」）；小六壬「夜里 23 点以后算子时」挪进时刻框 Hint。原核：实测原文：ChuxingTool.tsx:134「大字结论和…同一个等级」、AnzaoTool.tsx:69「…到『选日子 › 安灶』挑」、DonggongTool.tsx:165「完整生日留在本机，查询时只提交朝向、兼向…」、BenmingTool.tsx:120「全部在手机上算，生日不上传」、XiaoliurenTool.tsx:51「夜里 23 点以后算子时」仍在按钮下 | 出行、安灶的 `note` 删掉；动工、本命统一成「生日只存在这台手机上」，放到生日框的 Hint；小六壬 :51 的 `note` 挪到时刻框的 `<Hint>` |
| g5-21 | C | 说明卡里写「收在『展开』里」「点开看」，引用控件名 | 本轮已改 | 本轮（2026-12-20 晚）：本命、关煞、动工、出行、迎亲、修房、宿曜、眼跳、小六壬（另解梦）说明卡改「放在结果下方」。原核：BenmingIntro.ts:5、GuanshaIntro.ts:5、DonggongIntro.ts:5、ChuxingIntro.ts:5、YingqinIntro.ts:5、XiufangIntro.ts:5 写「收在『展开』里」；SuyaoIntro.ts:5、ZhanyanIntro.ts:6、XiaoliurenIntro.ts:6 写「点开看」 | 上列各行改「放在结果下方」 |
| g5-22 | C | 出处行混进说明；动工书名之间多一个空格 | 本轮已改 | 本轮（2026-12-20 晚）：做七 Basis 只写「出处：《中华择吉》。」，「日子是定的，不必另挑」进结论 say；小六壬 Basis 只留出处，「要紧的事，照实际情况拿主意」进 Todo；g45fix/tool-zuoqi-390light-1。原核：动工已没有多余空格（实测「《造命宗镜集》《地理正义铅弹子砂水要诀》」）；做七、小六壬的出处行仍混着说明（zuoqi-1280dark-1、xiaoliuren-1280dark-1） | Tools.tsx:632 改 `Basis` 只写「出处：《中华择吉》。」，「是定的，不必另挑日子」挪进结论卡的 say；XiaoliurenTool.tsx:95 只留「出处：《玉匣记》《鳌头通书》。」，后半句挪进 Todo |
| g5-23 | B | 做七「可以这样用」写「用下面的按钮…」，指不到 | 已改 | CHANGELOG「续三」；zuoqi-1280dark-0 已经没有这一块 | — |
| g5-24 | C | 日子都已过时，「已过」重复 10 次 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 全部日子都已过时各行不加「已过」，表上方一句「这些日子都已过。点日期…」；g45fix/tool-zuoqi-1280dark-0。原核：zuoqi-1280dark-0：结论卡 3 次、表格 7 次 | Tools.tsx:597、:615：全部日子都 `< today` 时不在各行加「已过」，在表头上方加一句「这些日子都已过」 |
| g5-25 | B | 手机卡片式表格里日期链接和农历行之间空约 22px | 本轮已改 | 本轮（2026-12-20 晚）：没动 dianji.css；toolResults.css ≤520px `.dj-zuoqi a` 去 min-height、padding 2px，点按区用 `::after` 上下各扩 10px 补足；g45fix/tool-zuoqi-390light-1。原核：实测 390 宽时链接 `display:block; min-height:44px`、高 44px，字只占 24px | dianji.css:465 `.app .dj-zuoqi a` 去掉 `min-height: 44px`、`padding: 6px 0` 改 `padding: 2px 0`（点按区靠整行 tr 补），或者给 `.dj-zuoqi td small { margin-top: -18px }` |
| g5-26 | C | 结论大字「头七 5月7日，七七 6月18日」不写年份 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 过世年份不是今年或跨年时大字用 cnDate 带年份；g45fix/tool-zuoqi-1280dark-0「头七 2015年5月7日」。原核：zuoqi-1280dark-0 | Tools.tsx:595：过世年份不是今年（或头七、七七跨年）时用 `cnDate` 带上年份 |
| g5-27 | B | 小六壬「六宫一览」里这一课只靠文字标出 | 已改 | XiaoliurenTool.tsx:79 `on`，toolResults.css:190 `.dj-tt > li.is-on` 底色加左边色条（xiaoliuren-1280dark-0）；没有挪到第一行，但已经一眼看得到 | — |
| g5-28 | B | 神诞「查什么」与「常查的神」两组按钮一模一样 | 本轮已改 | 本轮（2026-12-20 晚）：「常查的神」做成小号胶囊（36px 高、小字号、全圆角）；仍在三种查法下都显示——第八轮 P7 测试要求在默认「这一天」下点「观音」直接切到按神名查。原核：shendan-1280dark-0：「这一天」模式下仍有 8 个同样大小的描边方框 | ShendanTool.tsx:102-105 改成 `form.mode === 'name' &&` 才显示；tools/Shendan.css 给 `.sd-pick.is-4 button` 做小号 chip（min-height 36px、`--fs-sm`、圆角 999px） |
| g5-29 | C | 神诞结论卡「神佛生日 没有」「斋日 不是」重复大字 | 本轮已改 | 本轮（2026-12-20 晚）：ShendanTool.tsx 没有神诞、不是斋日时这两行不加。原核：shendan-1280dark-0 | ShendanTool.tsx:122-123：没有神诞、也不是斋日时这两行不加，只留「农历」一行 |
| g5-30 | B | 出行八方图电脑上格子太宽；鹤神、太白和门名同样式 | 已改 | toolResults.css:192 限宽 36rem；忌讳改小号凶色字（CHANGELOG「续八」；chuxing-1280dark-1） | — |
| g5-31 | C | 「往正北去 不宜」和「往哪边走」意思重叠 | 本轮已改 | 本轮（2026-12-20 晚）：ChuxingTool.tsx 标签改「往正北」等，和「往哪边走」不再重复。原核：chuxing-1280dark-0 仍是两行 | ChuxingTool.tsx:180：标签改「往正北」，值写成 `不宜（杜门）` 一行，说明并进 small |
| g5-32 | C | 迎亲两次写「…不是一回事」，读着绕 | 本轮已改 | 本轮（2026-12-20 晚）：YingqinTool.tsx「不方便时」一行删掉「…不是一回事」，只留拜堂那一处。原核：yingqin-1280dark-0「不方便时」「拜堂避开」两行都有 | YingqinTool.tsx:81 删掉「；这是新娘上下车时…不是一回事」，只留 :83 一处（或者按原建议放在「迎亲路上」那一行说一次） |
| g5-33 | C | 「新娘属相」说明和说明卡第 1 步重复，而且一直显示 | 本轮已改 | 本轮（2026-12-20 晚）：YingqinTool.tsx Hint 只在属相确是从「我家」带入时显示，文字「已按「我家」带入。」。原核：YingqinTool.tsx:58 的 Hint 写死，不管有没有真的带入都显示 | YingqinTool.tsx:58：只在属相是从「我家」带入时显示，文字改「已按『我家』带入」 |
| g5-34 | C | 文昌「挑日子」第一个不写年、后两个写年 | 本轮已改 | 本轮（2026-12-20 晚）：WenchangTool.tsx 挑日子按年份分组：同年只写月日，跨年用「；」隔开并带年份。原核：wenchang-1280dark-0「12月22日、2027年1月3日、2027年1月15日」 | WenchangTool.tsx:88：按年份分组，「12月22日；2027年1月3日、15日」，或者跨年时每个都带年份 |
| g5-35 | B | 宿曜「本人生日 必填」只此一页，浅色下金褐小字对比低 | 本轮已改 | 本轮（2026-12-20 晚）：SuyaoTool.tsx 去掉 required（不再出「必填」），对方标签改「对方生日（选填）」。原核：suyao-1280dark-0、suyao-390light-0 仍有「必填」；对方生日的「选填…」是标签下另起一行的小字 | SuyaoTool.tsx:110 去掉 `required` 的「必填」标记（或者不让 common.tsx:1496 的 `is-must` 出现在这里）；:112 标签改「对方生日（选填）」，「看两人合不合时填」放进 Hint |
| g5-36 | B | 宿曜「丈夫的生日／妻子的生日」快捷按钮离得远、样式太重 | 本轮已改 | 本轮（2026-12-20 晚）：SuyaoTool.tsx 丈夫／妻子快捷按钮改 `dj-chips` 小号胶囊（toolResults.css），上下间距同字段。原核：suyao-1280dark-0：按钮在日期框下面，上下各空约 30px，样式和分享按钮一样 | SuyaoTool.tsx:97-99 不用 `.dj-share`，改成日期框上方的小号文字按钮或 chip（`--fs-sm`、min-height 36px），上下间距和字段一样 |
| g5-37 | C | 宿曜一周表「吉／不宜」两套词 | 已改 | suyao-1280dark-1 是「宜／不宜」 | — |
| g5-38 | B | 关煞结论卡唯一一行是「出生时刻 没填」，看不到是哪个关 | 本轮已改 | 本轮（2026-12-20 晚）：GuanshaTool.tsx 结论表第一行改「犯到的关」；出生时刻没填时只在末行出灰色小字。原核：guansha-1280dark-0 | GuanshaTool.tsx:123 前面先加关名一行（如「四季关：小时候多照看些」）；「没填」那行改成卡里最后一行灰字提示 |
| g5-39 | C | 「书上说过了童年就不论」在简介、结论里各一次 | 本轮已改 | 本轮（2026-12-20 晚）：GuanshaIntro.ts 删「书上说过了童年就不论」，结论里保留。原核：guansha-1280dark-0 | tools/GuanshaIntro.ts:3 删掉「；书上说过了童年就不论」，保留 GuanshaTool.tsx:121 |
| g5-40 | C | 说明第 1 步「点『我家』里的孩子」，没填孩子时表单里没有这个按钮 | 本轮已改 | 本轮（2026-12-20 晚）：GuanshaIntro.ts 第 1 步改「填孩子的出生日期（「我家」里填过孩子的，点一下就带入）」。原核：GuanshaIntro.ts:4 写死；截图用的「我家」没有孩子，表单里没有孩子按钮 | GuanshaIntro.ts:4 改「填孩子的出生日期（『我家』里填过孩子的，点一下就带入）」，或者说明卡按有没有孩子出两种写法 |
| g5-41 | B | 安灶九宫格电脑上「偏西」和「宜安灶」隔 150px | 已改 | toolResults.css:184 电脑上 `justify-content: flex-start; gap: 8px`；anzao-1280dark-1 | — |
| g5-42 | A | 修房「哪个月」下拉在手机上被截断 | 已改 | xiufang-390light-0「十一月（12月7日到1月4日）」整句放得下 | — |
| g5-43 | C | 选了月份，大字却写「今年不宜动」 | 误报 | XiufangTool.tsx:240-241 是有意这样写：这一方整年都不宜（太岁、岁破）时，就算选了月份也说「今年」，比「这个月」准确；只有副标题 :243 写「这段时间…等明年立春以后再动」，和大字的说法不一样 | （可选）XiufangTool.tsx:243：`headWhen` 是「今年」时，把「这段时间」也改成「今年」 |
| g5-44 | C | 「先修下面图上标绿的方位」只靠颜色 | 已改 | xiufang-1280dark-1「先修下面图上标『宜动』的方位」 | — |
| g5-45 | C | 动工大字与结论第一行重复 | 本轮已改 | 本轮（2026-12-20 晚）：DonggongTool.tsx 大字改「最近能动工：某日至某日」，第一行改「这段时间」只留说明；tests/donggong.test.ts 断言随文字改。原核：donggong-1280dark-0：大字「最近能动工的日子：2028年3月24日」，第一行「2028年3月24日起，到6月4日」 | DonggongTool.tsx:216 大字改「最近能动工：2028年3月24日至6月4日」；:239 那一行去掉日期，只留说明（或者整行删掉，说明挪进 say） |
| g5-46 | B | 动工月份表当前月加白色粗框，图例没说明 | 本轮已改 | 本轮（2026-12-20 晚）：DonggongTool.tsx 图例在有当月时加一条「粗框：本月」（Donggong.css `.dg-key-now`）。原核：donggong-1280dark-1「冬月」格白框；图例只有好、平、稍差、不宜 | DonggongTool.tsx:267 的 `is-now` 格里加一行小字「本月」（或者在 :44 `LV_SAY` 下面的图例加一条「白框：本月」）；tools/Donggong.css:9 保留 |
| g5-47 | B | 本命正中格衬线粗体，和其他格不同 | 已改 | benming-1280dark-1 正中写「房子正中」，常规字 | — |
| g5-48 | C | 眼跳结论卡没有副标题，「什么时候」一行只是重复输入 | 本轮已改 | 本轮（2026-12-20 晚）：ZhanyanTool.tsx 删「什么时候」一行；结论加 say「这是《玉匣记》按X时（…）说的，换个时辰说法就不同；老话听听就好。」。原核：zhanyan-1280dark-0 | ZhanyanTool.tsx:61 删掉 `rows.push(['什么时候', …])`；:66-67 的 `Answer` 加 `say`，一句话说明这是什么兆头（例如按 tone 写「老话说是好兆头，平常心对待」） |

## 统计

共 48 条。

- 已改 16：g5-1、2、3、5、7、8、9、14、23、27、30、37、41、42、44、47
- 本轮已改 31（2026-12-20 晚）：原「部分」6 条 g5-6、10、11、12、13、22，原「没改」25 条 g5-4、15、16、17、18、19、20、21、24、25、26、28、29、31、32、33、34、35、36、38、39、40、45、46、48
- 部分 0、没改 0、转交 0
- 本轮偏离建议的做法：g5-15、g5-25 没动 redesign.css／dianji.css，改在 ui/dianji/toolResults.css 用更具体的选择器覆盖；g5-16、g5-17 没改 tidy／phrases，用 CSS 做；g5-20 隐私句说「这台设备」不说「手机」；g5-28 胶囊仍常显（第八轮 P7）
- 本轮核对：`npx tsc --noEmit -p .` 通过；相关 vitest 58 个文件通过；`e2e/tools-all.cjs` ok（20 项，0 处）；`e2e/menshui.cjs` ok；截图 scratchpad `va/g45fix/`
- 不改 0：动工「好／平／稍差／不宜」是有意保留的，记在 HANDOFF「续八」，已并进 g5-13 一起说
- 误报 1：g5-43
- 无法核 0
