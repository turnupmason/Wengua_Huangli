# g4 复审台账：典籍、书页、推算、7 个推算工具（2026-12-20 核对）

核对方法：开发服务器 5871（会员）重截 dianji、dianji-book、tuisuan 与 7 个工具（工具填表并测算），截图在 `/private/tmp/claude-501/s/779274284006/scratchpad/va/now/`（下表只写文件名）；另用 Playwright 量计算样式（脚本 `/private/tmp/claude-501/s/779274284006/scratchpad/va/probe-g4.cjs`）。截图环境 zh-CN、Asia/Shanghai；脚本会把空下拉选成第一项（合婚出生地因此是「香港、澳门」，门水选了来龙）。源码路径相对 `apps/huangli/src/`。

| 序号 | 等级 | 原问题（一句） | 现状 | 依据 | 还要怎么改（只对 部分/没改） |
|---|---|---|---|---|---|
| g4-1 | B | 折叠行「展开」无箭头，说明卡、工具、书页三套写法 | 本轮已改 | 本轮（2026-12-20 晚）：ui/dianji/dianjiPages.css（新，DianjiView 在 dianji.css 之后载入）`.dj-sec > summary::after` 改 ›、展开转 90°，字色照工具页；g45fix/dianji-book-1280dark-0、-3。原核：工具页折叠已改成 ›、展开转向下（ui/dianji/toolResults.css:182–183，tool-qiming-1280dark-1）；书页各节仍是「展开 ›／收起」（dianji-book-1280dark-0、-3） | dianji.css:301–302 `.dj-sec > summary::after` 改成 `content:'›'`，`[open]` 时 `transform: rotate(90deg)`，字色、字号照 toolResults.css:182 |
| g4-2 | B | 不断行小段开头的「（」被裁成半格 | 已改 | toolResults.css:152 `.dj-tool .alm-nw { text-spacing-trim: space-all }`；实量「（107 个」「（老说法）」「（1 个象征」开括号宽 15px＝字号 15px |  |
| g4-3 | B | 结论卡 4px 色条在圆角上弯成月牙 | 已改 | toolResults.css:159–162 改成 `::before` 卡内直条（tool-qiming-1280dark-0、tool-hehun-390light-1） |  |
| g4-4 | B | 结论表标签列各页宽窄不一、手机上值列挤 | 已改 | toolResults.css:186 统一 7.5em、:165–169 手机上下排；7 个工具实量值列左缘都在 x=429；tool-riqi-390light-0 标签在上 |  |
| g4-5 | B | 手机上三个按钮折成 2+1，第三个独占一行 | 本轮已改 | 本轮（2026-12-20 晚）：没动 redesign.css（不在本轮可改范围）；ui/dianji/toolResults.css 末段在 ≤560px 给「正好三个按钮」的 `.dj-share` 三等分一行，大字号档（data-fs 2/3）退回一列；g45fix/tool-hehun-390light-1、tool-qiming-390light-1。原核：tool-qiming-390light-1、tool-hehun-390light-1 仍是 2+1 | redesign.css:563–565 删掉 `button:nth-child(3):last-child{grid-column:1/-1}`，加 `.app .dj-share:has(> button:nth-child(3)) { grid-template-columns: 1fr; }`；ui/dianji/tools/Qiming.css:2 的 auto-fit 同样在有三个按钮时改 1fr |
| g4-6 | B | riqi、zuoxiang、nianjing、menshui 没有分享图片／复制文字 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 新增 ShareBar（分享图片／复制文字，复制末尾带「传统说法，仅作参考」和链接），古书论日、古书论年、房子朝向配日子、大门与水路方位四页结论后都有；g45fix/tool-riqi-1280dark-0、tool-zuoxiang-1280dark-1、tool-menshui-1280dark-1。原核：四个工具结果区无 `.dj-share`（实测 share 为空）；HANDOFF 未记原因 | ui/dianji/Tools.tsx DayTool（约 483 行结论后）、YearTool（约 698 行）、ZuoxiangTool（约 1027 行）、MenshuiTool（约 1229 行前）各加 `<div className="dj-share no-print">`，用 `shareCard`／`copyWords`，写法照 Tools.tsx:327–328；不做就在 HANDOFF 写明原因 |
| g4-7 | B | 说明卡默认展开，测算后结果在首屏外 | 本轮已改 | 本轮（2026-12-20 晚）：ui/dianji/toolKit.tsx useReveal 出结果时把展开着的说明卡 `.dj-tintro-more` 收起（没动 DianjiView 的 open={first}，首次打开仍展开）；g45fix/tool-zuoxiang-1280dark-0 测算后说明卡已收起。原核：首次打开 `.dj-tintro-more` 仍展开（DianjiView.tsx:662 `open={first}`），测算后不收起不滚动；结果卡顶 y：qiming 1336、hehun 1653、jiemeng 1655 | DianjiView.tsx:662 改受控：有结果（页面出现 `.dj-ans`）后 `open=false`；或在各工具 run 成功后 `document.querySelector('.dj-ans')?.scrollIntoView({block:'start'})` |
| g4-8 | C | 「怎么用」最后一步「点「测算」。」是套话 | 本轮已改 | 本轮（2026-12-20 晚）：20 个 *Intro.ts 的 `how` 都删了末步「点「测算／看方位…」」；解梦第 4 条只留「也可以不写，直接按类别…浏览」。原核：7 个 Intro 仍有（tool-qiming-1280dark-0 等） | ui/dianji/tools/{Qiming,Hehun,Riqi,Zuoxiang,Nianjing}Intro.ts 的 `how` 删最后一条「点「测算」。」；MenshuiIntro.ts 删「点「看方位」。」；JiemengIntro.ts 第 4 条只留「也可以不写，直接按类别（人物、动物、水火……）浏览。」 |
| g4-9 | B | 表单卡标题紧贴第一个字段，字段名比标题更重 | 已改 | toolResults.css:177 `margin-bottom:18px`；实量标题 20px/600、字段名 15px/600（tool-riqi-1280dark-0） |  |
| g4-10 | B | 只有「家」一处也显示「哪一处」芯片 | 已改 | tool-zuoxiang-1280dark-0、tool-menshui-1280dark-0 已无该行（CHANGELOG「续二」） |  |
| g4-11 | C | 原生日期、时间框显示英文格式 | 已改 | DateBox 盖中文（CHANGELOG「续六」）；截图显示「1985年6月12日」「时：分」（tool-hehun-1280dark-0） |  |
| g4-12 | C | 「到「选日子」」下划线划到引号和空格 | 已改 | 引号在链接外（CHANGELOG「续五」）；tool-riqi-1280dark-0、tool-zuoxiang-1280dark-1、tool-nianjing-1280dark-0 |  |
| g4-13 | B | 推算首页→工具页、典籍→书页左缘横跳 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css 工具页外框改 980px、内容列 46rem 居左；dianjiPages.css 书页 ≥1024px 改 980px；g45fix 推算、工具页、典籍、书页 H1 左缘都在 x=150。原核：实量 H1 左缘：推算 150、工具页 272、典籍 150、书页 110 | toolResults.css:105 `.app .dj-page.dj-toolpage { max-width: 46rem }` 改成和推算首页同宽外框（980px），内容列 `max-width:46rem` 居左；书页 dianji.css `@media(min-width:1024px) .dj-page.dj-book { max-width:1060px }` 改 980px |
| g4-14 | C | 页内「仅作参考」与页脚重复 | 本轮已改 | 本轮（2026-12-20 晚）：解梦出处去掉「只作民俗参考」；书页标题下只在医时类书显示 HEALTH_LINE，不再显示「仅作文化参考」（DianjiView 删了未用的 Provenance）；g45fix/dianji-book-1280dark-0。原核：工具页出处行已不带（说明卡 `.dj-tintro-foot` 有结果时隐藏，dianji.css「2026-12-17」条）；解梦出处仍写「只作民俗参考」（tool-jiemeng-1280dark-2），书页标题下仍有「仅作文化参考」（dianji-book-1280dark-0） | ui/dianji/Tools.tsx:340 删「只作民俗参考」半句（留「梦多和白天的经历、心情有关。」）；DianjiView.tsx:361 书页不再渲染 `CULTURE_LINE`（Provenance 加参数或书页只留医时类的 HEALTH_LINE） |
| g4-15 | A | 宽屏显示「展开其余0部」「-1部」 | 已改 | dianji.css:555 `.app .pro-back.dj-more-books.is-narrow-only{display:none}`；dianji-1280dark-0/-1 八字合婚、岁时已无该按钮 |  |
| g4-16 | A | 书卡等高后作者行悬在中间 | 已改 | dianji.css:557 `.dj-books a { align-content: start }`；dianji-1280dark-0 各卡内容顶齐 |  |
| g4-17 | B | 分类跳转与「按要办的事」两排药丸长得一样 | 本轮已改 | 本轮（2026-12-20 晚）：dianjiPages.css `.dj-jump button` 去边框、去底色、悬停下划线，成纯文字导航；没加竖线分隔：电脑上分类折到第二行时行首会挂一道竖线，改用 22px 间距；g45fix/dianji-1280dark-0。原核：dianji-1280dark-0 两排都是胶囊（dianji.css:551 有意统一成胶囊，是复审前的走查改动，不是针对本条的不改记录） | 分类跳转 `.dj-jump button`（dianji.css:31、551；redesign.css:382）改纯文字导航：去边框、去底色，项间加竖线分隔，hover 下划线；胶囊只留给 `.dj-guide-tabs` |
| g4-18 | C | 协纪书卡简介「月｜表」拆行 | 本轮已改 | 本轮（2026-12-20 晚）：dianjiPages.css `.dj-books a > span:not(.alm-nw)` 加 `word-break: keep-all`（保留 anywhere 兜底），只在标点后换行。原核：dianji-1280dark-0「年表、月／表、日表」 | dianji.css:59 `.dj-books span:not(.alm-nw)` 的 `overflow-wrap:anywhere` 改 `normal`（或加 `word-break: keep-all` 只在标点后断） |
| g4-19 | C | 页尾孤句「《历学会通》收在《选择》卷五，在这里读。」 | 不改 | 本轮（2026-12-20 晚）：DianjiView.tsx:289 注释「小白通读第三轮：只有在选日子理由里见过这部书的人才找，挪到书单后面」，是前几轮的定稿。原核：dianji-1280dark-2 仍在页尾 | DianjiView.tsx:299 删掉这行；要保留就挪进择日通书分组说明（`.dj-field h2 small`） |
| g4-20 | C | 手机分类药丸横滑无右侧渐隐、无末尾留白 | 误报 | 复审前已有：redesign.css:380 `.app .dj-jump` 有 `mask-image` 右端渐隐与 `padding-right:32px`（提交 3126faa9）；实量 390 宽 mask 与 32px 都生效，dianji-390light-0 末颗「禽星」已淡出 |  |
| g4-21 | C | 「禽星」「相术」各一张卡，右侧三分之二空 | 不改 | 本轮（2026-12-20 晚）：dianji.css:55 注释「走查 2026-12-20：auto-fill，只露一本时不被拉成整宽」是有意的；并组要改 src/domain/dianji.ts 的门类数据，不在本轮可改范围，要改请转该文件。原核：dianji-1280dark-1 | 分组数据（DianjiView.tsx 门类表）把只有一本的禽星、相术并成「其他术数」；或 dianji.css:55 `.dj-books` 在只有一项时 `grid-template-columns: 1fr` 改横向长卡 |
| g4-22 | B | 「女命行嫁大利月」表把「十二」拆成「十｜二」 | 本轮已改 | 本轮（2026-12-20 晚）：ui/dianji/Markdown.tsx 新增 numRuns：两个以上连着的中文数字（十二、二十二…）包 `.alm-nw` 不断开，表格和正文都生效。原核：dianji-book-390light-1「六、十／二」「五、十／一」 | dianji.css 加 `.dj-md td { word-break: keep-all; }`（表格本可横滑），短格可 `white-space: nowrap` |
| g4-23 | B | 「这本书」信息卡通栏 1060px，行长与正文 700px 不一 | 本轮已改 | 本轮（2026-12-20 晚）：dianjiPages.css `.dj-book .dj-summary .dj-intro { max-width: 700px }`；g45fix/dianji-book-1280dark-0 名目表折在约 855px。原核：dianji-book-1280dark-0「讲什么」一行约 930px | dianji.css:248 `.dj-intro` 加 `max-width: 700px`（或信息卡放进正文列） |
| g4-24 | B | 「下一篇」卡落在右半边、两行右对齐 | 本轮已改 | 本轮（2026-12-20 晚）：DianjiView 篇末链接改一行「‹ 上一篇：…」「下一篇：… ›」；dianjiPages.css `.dj-pager` 放进正文列（680px）、靠左；g45fix/dianji-book-1280dark-3。原核：dianji-book-1280dark-3 卡在 x 645–1152，「下一篇 ›／原书要义」两行 | dianji.css:90 `.dj-pager` 放进正文列（`grid-column:1`、`max-width:700px`），只有下一篇时 `a.is-next{grid-column:1/-1}`；Markdown/DianjiView 的 pager 文字改一行「下一篇：原书要义 ›」 |
| g4-25 | C | 节标题「收起」文字与节末「收起这一节」胶囊两种样式 | 本轮已改 | 本轮（2026-12-20 晚）：随 g4-1：节标题右边不再有「收起」文字，只剩 ›；节末「收起这一节」胶囊在 FoldEnd.tsx（不在本轮可改范围）保持原样。原核：dianji-book-1280dark-1（标题旁文字）、-3（节末胶囊） | ui/dianji/FoldEnd.tsx:14 书页用时不加 `fold-end` 胶囊类，改成与 dianji.css:302 同样的文字按钮；或两处都用胶囊 |
| g4-26 | C | 「太白日游」里「十二」拆到两行 | 本轮已改 | 本轮（2026-12-20 晚）：同 g4-22，Markdown.tsx numRuns 把「十二」「二十二」包成不断行。原核：dianji-book-390light-3「初二、十／二、二十二」 | tidy（或 Markdown 渲染）把中文数字串 `[一二三四五六七八九十廿]{2,}` 包成不断行 `.alm-nw` |
| g4-27 | B | 推算 H1 与分组 H2 大小相近，导语到第一组间距过小 | 本轮已改 | 本轮（2026-12-20 晚）：tuisuan.css H1 放大到 fs-2xl×4/3（约 32px）、分组标题改 fs-xl、导语下 12px 外距；g45fix/tuisuan-1280dark-0。原核：实量 H1 24px、H2「婚嫁与孩子」24px/700，导语底到 H2 顶 16px（tuisuan-1280dark-0） | ui/dianji/tuisuan.css 加 `.app .dj-tuisuan h1 { font-size: 32px }`、`.app .dj-tuisuan .dj-tools-h { font-size: var(--fs-xl) }`（约 20px），导语 `margin-bottom: 28px` |
| g4-28 | C | 推算首页卡片描述三行、末行孤字 | 本轮已改 | 本轮（2026-12-20 晚）：DianjiView.tsx TOOLS 20 条说明都压到一两行；tuisuan.css 卡片说明加 keep-all，只在标点处折行；g45fix/tuisuan-1280dark-0。原核：tuisuan-1280dark-0「几／点办最好」「读音和用字」末行仍短 | DianjiView.tsx:40 起各工具 `text` 压到一两行（如 zuoxiang「看某天和你家朝向、生肖合不合」），细节留给工具说明卡 |
| g4-29 | B | 字卡「字义请查字典」占位且两卡不齐 | 已改 | CHANGELOG「续三」；tool-qiming-1280dark-1 字卡不再有该行 |  |
| g4-30 | C | 起名「能得到什么」第 3 条「收｜在下面」 | 本轮已改 | 本轮（2026-12-20 晚）：QimingIntro.ts 改「五格断语、按生日看五行、自己挑字的建议，都在下面。」。原核：tool-qiming-1280dark-0「自己挑字的建议收／在下面。」 | ui/dianji/tools/QimingIntro.ts 第 5 行改「五格断语、按生日看五行、自己挑字的建议，都在下面。」 |
| g4-31 | C | 起名「可以这样用」两条只是教点按钮 | 本轮已改 | 本轮（2026-12-20 晚）：QimingTool.tsx Todo 两条教点按钮的删掉，收藏了名字时换成「和家人一起把两三个名字念一念、写一写，再比较。」；g45fix/tool-qiming-390light-1。原核：tool-qiming-1280dark-1 两条仍在 | ui/dianji/tools/QimingTool.tsx:385 起的 `Todo` 删这两条，或换成「和家人一起把两三个名字念一念再比较」 |
| g4-32 | A | 合婚「已当作结婚了」说明一字一行 | 已改 | redesign.css:1144 `label:has(> input[type='checkbox']) > small { grid-column: 2 }`；tool-hehun-1280dark-0 一行显示 |  |
| g4-33 | B | 禁用已勾的复选框深色下看不出勾 | 已改 | toolResults.css:188 `accent-color: var(--mo); opacity: .6`（实量生效）；tool-hehun-1280dark-0 |  |
| g4-34 | B | 合婚「要留意」无标记，和其他工具不一致 | 已改 | toolResults.css:200 `.dj-heed` 琥珀色；tool-hehun-1280dark-1「要留意」「没有完全补上」琥珀色（CHANGELOG「续九」） |  |
| g4-35 | C | 合婚「测算」下两行半隐私说明夹导流 | 已改（创始人 2026-12-21 裁决，见 ledger-main） | 本轮（2026-12-20 晚）：导流句「只知道一方生肖…」挪进 HehunIntro.ts「怎么用」；隐私句没压短：tests/round10-zw.test.ts「P-04：合婚说明照实写发了什么」要求原样写出另带出生年干支与房子朝向，属前几轮定稿。原核：tool-hehun-1280dark-0 仍两行半 | ui/dianji/tools/HehunTool.tsx:239 `note` 只留「生日只在这台设备上计算；查婚期时只把两人的生肖发给服务器。」，「只知道一方生肖…」挪到 HehunIntro.ts 的 `how` |
| g4-36 | C | 「再填出生时刻，才会换算。」出现两次、像报错 | 本轮已改 | JiaCard.tsx BirthPlace：同页两处出生地都缺出生时刻时，只在后一处（again，合婚的女方）说一次并点名「男方、女方都填上出生时刻，才会换算成北京时间。」；只缺一方时照旧各说各的（jiafix/tool-hehun-1280dark-0）。没改 HehunTool | — |
| g4-37 | C | 标签「出生年五行（纳音）」折两行 | 已改 | 改叫「纳音五行」（CHANGELOG「续九」，tool-hehun-1280dark-1） |  |
| g4-38 | B | 《梦林玄解》外卡→彩框内卡→引文竖线三层框 | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css `.dj-ml .dj-cards li` 去边框、去底色，条目间一条细线；吉凶只留标题旁 Tag；g45fix/tool-jiemeng-1280dark-1。原核：tool-jiemeng-1280dark-1 内卡仍有红、绿、灰描边 | dianji.css:265–267 在 `.dj-ml .dj-cards li` 下去掉 border、background，条目间用 `border-top:1px solid var(--rule)`；吉凶只留标题旁 Tag |
| g4-39 | B | 解梦 10 个复选框每行 28px | 已改 | toolResults.css:191–193 `.dj-zhun-q label { min-height:44px }`；tool-jiemeng-1280dark-0 行距 44px |  |
| g4-40 | B | 「《周公解梦》没有对上的句子。」裸文字夹在折叠行中间 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 改成 `.dj-more2.dj-none` 一行：左「《周公解梦》」、右灰字「没有对上的句子」，和折叠条同高同线；g45fix/tool-jiemeng-1280dark-1。原核：tool-jiemeng-1280dark-1 | ui/dianji/Tools.tsx:229 改成和 `.dj-more2` 同高同线的一行（左「《周公解梦》」、右灰字「没有对上」），或给 `.dj-basis` 这一处加上下 1px 分隔线与 52px 行高 |
| g4-41 | C | 解梦大字结论正文与第一条白话一字不差 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 解梦大字下的 say 改取白话第一句（只有一句时按吉凶写一句），全文只在条目里。原核：tool-jiemeng-1280dark-1 结论与「阴雨」条白话相同 | ui/dianji/Tools.tsx:311 `say={top ? mlPlain(top.bh).text : …}` 改成一句概括（如取白话第一句或按 jx 写「书里说多烦恼，凡事谨慎」），全文只留在条目里 |
| g4-42 | C | 标签「贞吉　否凶」两判语挤一个标签 | 本轮已改 | 本轮（2026-12-20 晚）：MenglinPart.tsx 标签按全角空格拆成多个 Tag，各自上色；g45fix/tool-jiemeng-1280dark-1「贞吉」「否凶」两枚。原核：tool-jiemeng-1280dark-1 | ui/dianji/tools/MenglinPart.tsx:17 `mlTag(e)` 结果按全角空格拆开，渲染两个 `<Tag>` |
| g4-43 | C | 「分享会带上你写的梦」离按钮约 40px | 本轮已改 | 本轮（2026-12-20 晚）：toolResults.css `.dj-share + .dj-basis { margin-top: -4px }`（结果区 grid 行距 12px），提示离按钮约 8px。原核：tool-jiemeng-1280dark-1 按钮底 418、提示 460 | ui/dianji/Tools.tsx:332 这句改 class（不用 `.dj-basis`）或加 `style`/CSS `.dj-share + .dj-basis { margin-top: 6px }` |
| g4-44 | C | 底部三个「读《…》」与出处书名重复 | 本轮已改 | 本轮（2026-12-20 晚）：解梦出处书名做成书页链接（B102、B097、B086），删了底部三个「读《…》」按钮；g45fix/tool-jiemeng-1280dark-1。原核：tool-jiemeng-1280dark-2 | ui/dianji/Tools.tsx:340 出处书名做成链接（B102、B097、B086），删 Tools.tsx:362 三个按钮 |
| g4-45 | B | 「《诹吉便览》说宜」末字孤行 | 已改 | 左栏 7.5em（toolResults.css:186）；tool-riqi-1280dark-0、-390light-0 一行放下 |  |
| g4-46 | C | 古书论日副标题「《董公…》说好。」与表格第一行重复 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 古书论日 say 去掉「《…》说好。」前缀；g45fix/tool-riqi-1280dark-0。原核：tool-riqi-1280dark-0 仍「《董公选择日要览》说好。想办的小事…」 | ui/dianji/Tools.tsx:483 `say` 去掉 `${why}。` 前缀，只留后半句 |
| g4-47 | C | 手机「按事｜挑。」末行孤字 | 已改 | CHANGELOG「续五」；tool-riqi-390light-1 末行「按事挑。」三字 |  |
| g4-48 | C | 表单卡标题「各部古书怎么看这一天」是问句式 | 本轮已改 | 本轮（2026-12-20 晚）：Form 标题改「选一天」，导语改「1901 至 2099 年里的任一天都能查。」免得重复。原核：tool-riqi-1280dark-0 | ui/dianji/Tools.tsx:450 `<Form title="各部古书怎么看这一天">` 改「选一天」 |
| g4-49 | B | 「12月可选的日子」下两条同分量金线提示框 | 本轮已改 | 本轮（2026-12-20 晚）：随 g5-18：`.dj-tool .dj-scope` 去金线、去底色，成灰色小字；g45fix/tool-zuoxiang-1280dark-1。原核：tool-zuoxiang-1280dark-1 | ui/dianji/Tools.tsx:1050 排序说明改成列表上方灰色小字（`<small className="dj-hun-count">` 或 `.dj-basis`），只留 1049 一条 `.dj-scope` |
| g4-50 | C | 「可以这样用」第 2 条列五个要避开的时辰 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 能用的时辰比要避开的少时，Todo 写「挑辰时（7–9 点）办最稳妥；另有 5 个时辰要避开，原因见下面逐项。」；g45fix/tool-zuoxiang-1280dark-0。原核：tool-zuoxiang-1280dark-1「避开巳时…酉时」 | ui/dianji/Tools.tsx:1040 能用的时辰少于避开的时，改写「这天只有辰时（7–9 点）可用」 |
| g4-51 | C | 字段名「房子大门朝向（室内装修不看朝向，可以不选）」太长 | 本轮已改 | 本轮（2026-12-20 晚）：字段名只写「房子大门朝向」，「室内装修不看朝向，可以不选」并进 Hint 首句；g45fix/tool-zuoxiang-1280dark-0。原核：tool-zuoxiang-1280dark-0 | ui/dianji/Tools.tsx:935 字段名只写「房子大门朝向」，括号说明并进 `<Hint>` 首句 |
| g4-52 | C | 古书论年结果卡没有一句白话正文 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 古书论年 say 用五运六气结论拼一句「按《素问》五运六气，这一年总体寒气偏重；老书的年景说法，不是天气预报。」，气候一行只写司天在泉那半句。原核：tool-nianjing-1280dark-0 标题下直接是表格（Tools.tsx:698 `say={undefined}`） | ui/dianji/Tools.tsx:698 给 `say`：用五运六气与地母经结论拼一句，如「按老说法这一年寒气偏重，春夏多雨水」 |
| g4-53 | C | 年份框只是空文本框，无步进和范围 | 误报 | 复审前已是 `type="number" min={1901} max={2099}`（Tools.tsx:678，提交 27978240），浏览器悬停有步进；范围写在说明卡「1901 到 2099 都可以」 |  |
| g4-54 | B | 「五鬼运财」折叠默认展开，五个小标题与折叠标题同级 | 本轮已改 | 本轮（2026-12-20 晚）：Tools.tsx 五鬼运财去掉 `open`；toolResults.css `.dj-more2-body h4` 改 600 小字号灰色；g45fix/tool-menshui-1280dark-1。原核：tool-menshui-1280dark-1（选了来龙时 `open={!!ran.long}`，Tools.tsx:1229）；小标题与 summary 同为 600 正文字号（toolResults.css:65） | Tools.tsx:1229 去掉 `open`；toolResults.css:65 `.dj-more2-body h4` 改 `font: 400 var(--fs-sm)/1.5 var(--sn); color: var(--mo-2)`，或加 `.dj-more2-body h4 ~ p { padding-inline-start: 1em }` |
| g4-55 | C | 门水导语「哪｜边」拆开，650px 处就折行 | 本轮已改 | 本轮（2026-12-20 晚）：MenshuiIntro.ts 删「想按老书看看：」一句缩短；toolResults.css 宽屏下说明卡句尾不断行保护放开（g5-16），首句铺满卡宽。原核：tool-menshui-1280dark-0「水从哪／边来好。」 | MenshuiIntro.ts 导语里「哪边」包不断行（tidy 保护），并查 `.dj-tintro-use`（dianji.css:517）所在容器的 max-width（文字在约 650px 处折行），让它铺满卡宽 |
| g4-56 | C | 门水结论卡用凶红色条 | 已改 | 改默认金色条（CHANGELOG「续八」）；tool-menshui-1280dark-0 金条 |  |

## 计数

| 现状 | 条数 |
|---|---|
| 已改 | 18 |
| 本轮已改（2026-12-20 晚） | 32 |
| 部分 | 1（g4-35） |
| 没改 | 0 |
| 不改 | 2（g4-19、g4-21） |
| 转交 | 1（g4-36 → src/ui/JiaCard.tsx） |
| 误报 | 2 |
| 无法核 | 0 |
| 合计 | 56 |

本轮核对：`npx tsc --noEmit -p .` 通过；相关 vitest 58 个文件 839 条通过（另 2 条因文字改动先挂、已按原定稿改回措辞后通过）；`e2e/tools-all.cjs` ok（20 项，0 处）；`e2e/menshui.cjs` ok。截图在 scratchpad `va/g45fix/`。
