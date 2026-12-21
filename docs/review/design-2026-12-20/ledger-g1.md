# g1 复核台账（today、today-jia、pick-menu、pick-free）

复核日期 2026-12-20 晚。截图用 `full.cjs` 重拍（会员 5871、免费 5872）：`now/today-*`、`now/today-jia-*`、`now/pick-menu-*`、`now/pick-free-*`（下文省去 `now/`）。另用 Playwright 量了计算样式（右栏遮罩、假日行、月历今天格、时辰格底色、太岁段按钮）。截图时间是晚上 20 点，「已过半夜」那句只在 0–5 点出现，按源码判。
行号指 `apps/huangli/src/` 下的文件。

| 序号 | 等级 | 原问题（一句） | 现状 | 依据 | 还要怎么改（只对 部分/没改：具体到源文件:行号或 CSS 选择器与改法） |
|---|---|---|---|---|---|
| g1-1 | B | 文字链接有四种样子 | 已改 | CHANGELOG 续五；redesign.css:1247–1262；today-1280dark-0 里「填生日，看冲不冲你」「什么意思」「去「选日子」选那件事」都是主色细下划线，「理发 12月27日」是绿色加下划线 | |
| g1-2 | B | 宜忌别名另起一行，忌栏长出一倍，两栏按钮错开 | 已改 | redesign.css:1157；today-1280dark-0 别名接在同一行，「展开全部 10 项」「展开全部 33 项」同一高度（y≈957） | |
| g1-3 | B | 撕页卡顶 9 个装订孔压在边线上，深色像噪点、浅色抢眼 | 已改 | redesign.css:1199–1200（6px、不透明度 .7）；pick-menu-1280dark-0 局部放大：孔缩小，落在顶条里面 | |
| g1-4 | B | 深色下「宜」「忌」印是整屏最亮的块 | 已改 | redesign.css:1159–1162 深色改成描边加浅底；today-1280dark-0 | |
| g1-5 | B | 时辰 8 格「凶」都填粉底，满屏粉红 | 已改 | redesign.css:1151–1153；实量「凶」背景透明，「大吉」「大凶」实底，「次吉」有绿边；today-1280light | |
| g1-6 | B | 展开、跳转符号 › ⌄ 混用，› 被下划线包住 | 部分 | 「要办什么事？」的收起改成转向 ⌄（redesign.css:1189–1190）；但「去「选日子」选那件事 ›」「看这天婚嫁 ›」「填生日，看冲不冲你 ›」「改我家 ›」的 › 仍在下划线里（today-1280dark-0）；「关于「搬家入宅」，先看这几句」电脑上是 ⌄、手机上是 ›（pick-free-1280dark-0 对比 pick-free-390light-0） | 在 redesign.css:1262 后加 `.app :is(.dj-inline, .leaf-mine-go, .leaf-chong-edit, .leaf-hours > button) > span[aria-hidden] { display: inline-block; text-decoration: none; }`（› 没包 span 的地方，在 TodayView.tsx、common.tsx 里给 › 包上 `<span aria-hidden>`）；PickView.tsx:1279 那条折叠，电脑、手机统一用 ›，打开后转 90°，写法照 redesign.css:1189–1190 |
| g1-7 | B | 整行折叠条的 › 在 900px 外，看不出是控件 | 部分 | 「结论依据哪几部古书」「会员可看…」的 › 已紧跟在字后（redesign.css:1184–1187）；选日子页头「我家 点开填生日和房子朝向 ›」的 › 仍在 x≈1208（pick-menu-1280dark-0、pick-free-1280dark-0） | redesign.css:1185–1186 的选择器里加上 `.app .alm-page details.alm-jia:not([open]) > summary`（::after 的 margin-left 改 4px，justify-content 改 flex-start）；今日右栏 `.zone-settings > summary`（common.tsx:1273）也一起加 |
| g1-8 | C | 「点开看…」「点开填…」「点开选」出现 6 次 | 没改 | TodayView.tsx:711–713（喜神、胎神、纳音三行）、735（「点开看每个时辰…」）、502（「点开选」）；JiaCard.tsx:682（「点开填生日和房子朝向」）；DayDetail.tsx:386（「点开看黄黑道…」）；today-1280dark-0、pick-menu-1280dark-0 | 把上面几处的「点开看」「点开填」去掉：「喜神、财神、贵神是什么，怎么用」「胎神是什么，原书怎么写」「纳音是什么，年月日各是什么纳音」「每个时辰为什么好、为什么不好」「填生日和房子朝向」「黄黑道、建除、二十八宿等细节」；TodayView.tsx:502 没展开时只留 ›，不写「点开选」 |
| g1-9 | C | 家人有「家里人」「我们家」「你家」「我家」四种叫法 | 已改（创始人 2026-12-21 裁决，见 ledger-main） | today-jia-1280dark-0：「冲你家的已标出」「对「我们家」不太合适」「在「我家」里勾」并存 | TodayView.tsx:642「冲你家的已标出」改成「冲家里人的已标出」；common.tsx:528 `houseWho` 没起名时（`setWho` 默认值）说「我家」，不加引号；再 grep `你家` 把用户能看到的句子改成「家里人」或「我家」 |
| g1-10 | C | 日期写法一处「周一」一处「星期一」 | 没改 | 今日顶部「今天 12月21日 星期一」，撕页「周一」；选日子撕页「星期一」（pick-menu-1280dark-0） | common.tsx:586 `brief ? '周' : '星期'` 一律改 `'周'`；TodayView.tsx:28 `星期${…}` 改 `周${…}` |
| g1-11 | B | 1280 上撕页「好时辰」和右栏「最好」并排说两遍 | 没改 | today-1280dark-0：左边「好时辰：7–9、13–15、19–21 点」，右边「最好 7–9 点…」 | TodayView.tsx:476 `after={…<TopHours …/>}` 只在 `!wide` 时传（电脑双栏不显示撕页里的好时辰行） |
| g1-12 | B | 「好时辰」行比段落多缩进 4px | 已改 | redesign.css:1192；today-1280dark-0 左缘和上面几行齐（x≈85） | |
| g1-13 | C | 标签「黑道日、执日：宜的几件照办」读不顺，和下一句重复 | 没改 | domain/plain.ts:50、52；today-1280dark-0、pick-menu-1280dark-0 | plain.ts:52 改成 `黑道日、${f.jianchu}日`（不接「宜的几件照办」），:50 改成 `黑道日、${f.jianchu}日：大事另挑` |
| g1-14 | C | 「已过半夜：今天是12月21日…」和上一行重复 | 没改 | TodayView.tsx:475 源码未变（截图在 20 点，这一行不出现） | TodayView.tsx:475 改为 `["已过 0 点，明天是", cnDay(addDays(date, 1))[0].slice(5), "。"]` |
| g1-15 | B | 撕页卡下面三种卡加一组裸按钮，像卡片汤 | 没改 | today-1280dark-1：资料列表卡、裸露的分享两颗按钮、单独一张样式不同的「日期、时辰怎么算」卡 | TodayView.tsx:497 的 `basis` 并进 `folds` 那张列表卡作最后一行（同 ZlItem 列表样式）；分享按钮放进撕页卡底部，或在列表卡下面右对齐 |
| g1-16 | B | 分享区小标题灰色粗体小字，像注脚；「分享」和日期之间没有间隔 | 部分 | 改成墨色、正文字号，和按钮隔开 8px（redesign.css:1194–1195）；文字仍是「分享2026年12月21日的黄历」，中间不断开（today-1280dark-1） | TodayView.tsx:804 `<strong>分享{cnDay(date)[0]}的黄历</strong>` 改成当天写「分享今天的黄历」，别的日子写「分享 {日期} 的黄历」；或者去掉这行，按钮写「分享今天的黄历（图片）」 |
| g1-17 | B | 1280 上「要办什么事？」默认展开，比撕页还长，抢主角 | 没改 | TodayView.tsx:358 宽屏默认 `open`；today-1280dark-0 | TodayView.tsx:358 初值改成 `false`；电脑上只露搜索框和「常用」一行，见 EventPicker |
| g1-18 | B | 同一张卡里有两个样式不同的「收起」 | 部分 | 右上改成「收起 ⌄」转向（redesign.css:1189–1190）；底部胶囊「收起」仍在（TodayView.tsx:506 `<FoldEnd />`；today-1280dark-1） | TodayView.tsx:506 改成 `{!wide && <FoldEnd />}` |
| g1-19 | B | 1280 分类胶囊第三行只剩「畜牧」 | 已改 | redesign.css:1202–1203；today-1280dark-0 分类两行放下 | |
| g1-20 | B | 分类胶囊和事项方块挨着，「常用」实心浅底像主按钮 | 没改 | today-1280dark-0、pick-menu-1280dark-0「常用」仍是实心浅底胶囊 | 给 `.app .alm-groups button[aria-pressed='true']`（或 `.on`）设 `background: none; color: var(--mo); box-shadow: inset 0 -2px 0 var(--mo); border-radius: 0`，分类按钮改成文字 tab |
| g1-21 | C | 「要办什么事？」第二句白事分类索引太长 | 没改 | TodayView.tsx:504；today-1280dark-0 | TodayView.tsx:504 只留「选一件事，看这个月哪几天合适、为什么。」；白事那句挪到选了「丧葬」分类时的说明 |
| g1-22 | B | 「非走不可\n的，」行首落单；「申、酉时」被拆开 | 部分 | 手机上「申、酉时」已不拆（today-390light-1）；1280 仍是「非走不可\n的，坐车…」（today-1280dark-0、today-jia-1280dark-0） | TodayView.tsx:657 出远门那句里把「非走不可的」包进 `<span className="alm-nw">`（或在 `tidy` 的整词表里加「非走不可的」） |
| g1-23 | B | 方位「正北」拆成两行 | 已改 | today-390light-1「贵神白天\n正北」整块不拆；CHANGELOG 续三 | |
| g1-24 | C | 「这是通用的时辰」开头是废话 | 没改 | TodayView.tsx:642；today-1280dark-0 | TodayView.tsx:642 caption 改成「想按某件事看时辰：去「选日子」选那件事 ›」；填了我家时在前面加「冲家里人的已标出。」 |
| g1-25 | B | 「现在」签骑在边上，又加 2px 外框 | 已改 | redesign.css:1164–1165 去掉 outline 改格内细框，各行一样高；报告给的方案之一是「去掉 outline 只留签」；today-1280light | |
| g1-26 | B | 手机「今天常看」：「编辑」独占第二行左边，也没有标题 | 部分 | 「编辑」已经并到「全部 ›」旁边靠右（redesign.css:1237–1241）；手机上仍没有「今天常看」标题，第二行左边空着（today-390light-0） | redesign.css:1238 的 390–520px 媒体查询里，让 `.today-hero.is-default-set` 第二行左边露出标题（把电脑上的「今天常看」标签 `display` 打开，`order: 1`），写成「今天常看　　编辑　全部 ›」 |
| g1-27 | B | 手机上「要办什么事？」折在页面最底 | 没改 | TodayView.tsx:501 仍在 `today-side` 最后；today-390light-1 排在资料卡之后 | 手机上（`!wide`）把 TodayView.tsx:501–507 的 `<details className="today-ask">` 挪到 `<NextGood …/>`（:478）后面渲染 |
| g1-28 | C | 「其余 73 件事」下面 3 行灰字价值低、和别处重复 | 没改 | common.tsx:752；today-1280dark-0 | common.tsx:752 的 `leaf-general` 段挪进「其余 N 件事」展开后的内容；或者缩成「和纸本黄历偶有不同。婚嫁要看双方生肖：看这天婚嫁 ›」 |
| g1-29 | A | 太岁一段三种字号，行距忽大忽小，「丈夫」被拆开 | 部分 | 1280 上已改：太岁另起一行小字（app.css:999–1001；today-jia-1280dark-0）；390 上第一行粗体里的「安门、修厨房」是 44px 高的行内块（实量 min-height 44px），一、二行间距约 34px，比后面大（today-jia-390light-0 y≈453→487）；「改我家 ›」单独一行，往右缩进 6px | app.css:1001 后加 `.app .leaf-chong-top button.dj-inline { min-height: 0; padding: 11px 0; margin: -11px 0; vertical-align: baseline; }`（照 app.css:889 的做法，点按区不变）；`.leaf-chong-edit` 的 margin-left 6px 改 0 |
| g1-30 | B | 「安门、修厨房」链接前后多出空格 | 没改 | 实量：1280 上按钮 `padding: 0 6px; margin-left: 6px`，前面空 12px、后面空 6px；390 上右边 padding 6px（today-jia-1280dark-0、today-jia-390light-0） | 同 g1-29 那条规则，`padding-inline: 0; margin-inline: 0` |
| g1-31 | C | 「我们家」说明框重复撕页那句，「人人一样。」落单 | 没改 | today-jia-1280dark-0：说明框又说一遍「安门、修厨房就不太合适」，末行「人人一样。」落单；实量 `.leaf-mine` 是 `text-wrap: wrap` | 加 `.app .leaf-mine { text-wrap: pretty; }`；common.tsx:546 附近，撕页已说结论时，说明框去掉「对…来说，安门、修厨房就不太合适。」，直接从「主要因为…」说起 |
| g1-32 | B | 带「冲丈夫」签的格子更高，签和「现在」同形同色 | 部分 | 各行一样高了（redesign.css:1164 `grid-auto-rows: 1fr`）；「冲丈夫」「冲妻子」仍是 `.zl-now.is-pre` 实底小胶囊（app.css:218），和「现在」同形（today-jia-1280dark-0） | app.css:218 改成 `.zl-clock li .zl-now.is-pre { background: transparent; color: var(--xiong); box-shadow: inset 0 0 0 1px var(--xiong); }` |
| g1-33 | C | 「避开」括号里套分号，「酉时冲\n妻子」被拆开 | 没改 | today-jia-1280dark-0「（巳午未申酉时；未时冲丈夫；酉时冲\n妻子）」 | TodayView.tsx 拼「避开」那一行的地方（:218 起、`offSay` :295）：冲家里人的不放进括号，另起一句「另外 13–15 点冲丈夫，17–19 点冲妻子」，「X时冲某」整块用 `.alm-nw` |
| g1-34 | A | 「最近的好日子」折行后行首挂竖线、行距 3 | 已改 | redesign.css:1145–1147 改成 flex 排、不画竖线、行高 1.6；today-jia-1280dark-0 | |
| g1-35 | B | 手机时辰说明里的链接挤到第二行，第一行末尾悬空 | 没改 | today-jia-390light-1 仍是「…按某件事看，\n去「选日子」选那件事 ›」 | 跟 g1-24 一起改文案（TodayView.tsx:642），句子短了一行放得下 |
| g1-36 | A | 电脑右栏自己滚动，底边把下一节切掉半截，看不出还能滚 | 已改 | 实量 `.alm-side` 有 `mask-image: linear-gradient(… calc(100% - 40px), 透明)`，滚动条 thin；pick-menu-1280dark-0 底部渐隐（CHANGELOG 续二 A 级）。没加「往下滚看更多」文字提示 | |
| g1-37 | B | 月历左栏下方约 350px 空白 | 部分 | 「结论依据哪几部古书」已放回左栏，但它在 grid 的 `foot` 行，排在右栏下面：日历底 y≈1115，它在 y≈1279，下面到页脚又空约 140px（pick-menu-1280dark-0；实量 `.alm-side` 底 1261） | 电脑上的 `.alm-page` grid：让 `.alm-side` 跨两行（`grid-row: span 2`），`.alm-foot` 放在第 1 栏日历下面一行（`grid-column: 1`），不再排到右栏之后 |
| g1-38 | B | 月历今天的圆顶到选中框上沿 | 部分 | 只对 `.alm-grid.is-marking` 往下让 3px（redesign.css:1167）：pick-free 的 24 日已改；pick-menu 没选事项，月历不是 is-marking，实量圆顶 868.8、框顶 863.8，只差 5px，和原来一样（pick-menu-1280dark-0、pick-menu-390light-0） | redesign.css:1167 去掉 `.is-marking`，改成 `.app .alm-grid .alm-cell`（或 `.alm-cell.is-sel, .alm-cell.is-today`），手机上也加 3px |
| g1-39 | B | 次月 1–3 日的「休」贴在格子右边，像右边那格的 | 已改 | redesign.css:1169；pick-menu-1280dark-0、pick-free-1280dark-0「休」贴在数字右上 | |
| g1-40 | B | 「换成列表」小胶囊独占一行 | 没改 | PickView.tsx:1630；pick-menu-1280dark-0、pick-free-1280dark-0 | 把 PickView.tsx:1630 那颗按钮挪到月份标题行，放在「今天」按钮旁边（同一 flex 行） |
| g1-41 | C | 月历说明和图例把黄道、百事忌说两遍 | 没改 | PickView.tsx:1567；pick-menu-1280dark-0 | PickView.tsx:1567 只留「点日期看那天的宜忌。」；图例文字改「黄道日（好日子）」「百事忌（都不宜）」 |
| g1-42 | B | 电脑上「日历标假日」第 7 个被遮罩切半，鼠标难横滑 | 部分 | 指针设备露出细滚动条（redesign.css:1171–1175）；实量仍 `flex-wrap: nowrap`，内容宽 890px、可见 706px，「美国（联邦）」仍被渐隐切掉（pick-menu-1280dark-0） | redesign.css:1171 那条媒体查询里改成 `.app .alm-cal .alm-hol-btns { flex-wrap: wrap; overflow: visible; mask-image: none; -webkit-mask-image: none; }`，横滑只留给手机 |
| g1-43 | B | 手机上分类折成 4 行，事项按钮把月历挤到第二屏 | 部分 | 分类已经排成一行横滑（redesign.css:1177–1182；pick-menu-390light-0）；事项按钮仍有 12 颗、4 行 | 手机上 EventPicker 的「常用」组只露前 6 颗，后面加一颗「更多…」展开（在 EventPicker 里按 `matchMedia('(max-width: 680px)')` 截断） |
| g1-44 | B | 默认选中的「只看黄历」混在事项里，读成又一件事 | 没改 | PickView.tsx:1253（`lead` 按钮，和事项同一种格子）；pick-menu-1280dark-0 | PickView.tsx:1253 的 `lead` 拿出事项网格，放在网格前面单独一行；选中态加 ✓（同「日历标假日」的 ✓ 胶囊） |
| g1-45 | B | 「复制文字」放在讲「细节」的卡里，两层阴影 | 部分 | DayDetail.tsx：分享（复制文字等）单独一张 `.alm-share-card` 卡，不再挂在「黄黑道、建除…细节」卡底（jiafix/pick-menu-390light-1）；e2e/flow.cjs:67、e2e/share.cjs:91、95 的定位跟着改 | 「去掉撕页卡底部那层阴影」转交：撕页卡样式在 redesign.css / common.tsx（AlmanacLeaf），不在本人可改范围 |
| g1-46 | C | 选日子标题「要看什么事？」，今日写「要办什么事？」 | 没改 | PickView.tsx:1147；pick-menu-1280dark-0 | PickView.tsx:1147 改「要办什么事？」 |
| g1-47 | A | 免费选了事，月历上没有记号，图例却写黄道、百事忌 | 已改 | pick-free-1280dark-0：24 日盖「平」印，图例改「平　上面预告里说的那一天」 | |
| g1-48 | B | 免费预告框一行太长，下划线带上了空格，用了「预告」这个内部词 | 部分 | 框限宽约 46 字（redesign.css:1197）；仍是一整段，没分结论和补充；「通用预告。填「我家」生日…」还在（PickView.tsx:1494）；第一、二行间距约 44px，比后面大（日期链接是高的行内块），见 pick-free-1280dark-0、pick-free-390light-0 | PickView.tsx:1494 的「通用预告。」改「这是不分生肖的结果，填我家生日可按你家重算。」；预告框里的日期按钮加 `.app .alm-teaser button.dj-inline { min-height: 0; padding-block: 11px; margin-block: -11px; }`；结论那句单独成一行加粗 |
| g1-49 | B | 「关于搬家入宅」展开段「日\n子」被拆开，右边和摘要框不齐 | 已改（创始人 2026-12-21 裁决，见 ledger-main） | pick-free-1280dark-0「…里定开工的日\n子」；段落右缘 ≈727、框右缘 ≈787 | 给 PickView.tsx:1279 那个 details 的正文 `p` 加 `text-wrap: pretty`，`max-width` 和 `.alm-teaser` 一样（`calc(46em + 30px)`） |
| g1-50 | B | 唯一的升级入口是一行粗体小字，看不出是按钮 | 部分 | › 已经紧跟在字后（redesign.css:1184–1187）；仍是一行粗体小字折叠条，页内没有开通会员的按钮（pick-free-1280dark-0、pick-free-390light-0） | PickView.tsx:1507 附近：在预告框底部加一颗次按钮（描边、44px 高）「开通会员，看逐日等级和依据」，点了走现有开通流程；折叠条保留作说明 |
| g1-51 | B | 「这一天的依据」卡说会员可看，却只有「复制文字」 | 已改（创始人 2026-12-21 裁决，见 ledger-main） | 「复制文字」已挪出「这一天的依据」卡，单独成分享卡（jiafix/pick-free-390light-1），依据卡只说会员可看 | 开通按钮不加：DayDetail.tsx 注释「上面已有一张开通卡时不再放第二张（第三轮 D-11：同一页三张一样的卡）」；要加需创始人另定 |
| g1-52 | B | pick-free 右栏把「冲煞」一行切掉一半 | 已改 | 同 g1-36：pick-free-1280dark-0 底部渐隐 | |
| g1-53 | B | 选中的 24 日数字顶到框的上沿 | 已改 | redesign.css:1167（is-marking 让 3px）；pick-free-1280dark-0 放大看，数字离框约 6px | |
| g1-54 | B | 页头「我家」和「关于…⌄」挤在右边，离事项名 800px | 部分 | 「关于「搬家入宅」，先看这几句」已经挪到左栏标题下；「我家　点开填生日和房子朝向 ›」仍在最右（x≈1005–1210，pick-free-1280dark-0） | 电脑上页头的 `details.alm-jia`（JiaCard.tsx:665）放到事项名下面左对齐，或者做成和「更换事项」一样的小胶囊，紧跟在它后面 |
| g1-55 | C | 「12月24日（周四）看宜忌 ↓」箭头多余，像操作说明 | 没改 | PickView.tsx:1715；pick-free-390light-0 | PickView.tsx:1715 改成「看 {日期} 的宜忌」，去掉 `<span aria-hidden>↓</span>` |
| g1-56 | C | 撕页总评「平」没有等级印 | 没改 | common.tsx:661 `{tierLabel}` 是纯文字；pick-free-1280dark-0「对「搬家入宅」来说：平，可考虑。」 | common.tsx:661 的 `tierLabel` 改成 `<span className="seal" data-lv={tier}>{tierLabel}</span>`（和月历上「平」印同款） |

## 统计

| 现状 | 条数 |
|---|---|
| 已改 | 15 |
| 部分 | 15 |
| 没改 | 26 |
| 不改 | 0 |
| 误报 | 0 |
| 无法核 | 0 |
| 合计 | 56 |

说明：g1-14（已过半夜）在 0–5 点才出现，这次是按源码判的「没改」，没截到图。
