# 复审 g3 逐条核对台账（2026-12-20）

核对对象：`g3.md` 全部 53 条（A 2、B 30、C 21），按出现次序编号 g3-1…g3-53（括注 g3.md 行号，HANDOFF「复审 g3 第 85 条」一类说法用的就是这个行号）。
截图（本次重拍）：`/private/tmp/claude-501/s/779274284006/scratchpad/va/now/`（pro-list、pro-new、login、member 四组；另有探针图 g3-pick-bottom.png）与 `/private/tmp/claude-501/s/779274284006/scratchpad/va/now-e2e/`（e2e/pro.cjs、e2e/flow.cjs 重新生成）。下文简写 now/、e2e/。源码路径相对 `apps/huangli/src/`。
会员页本身（`#/account` 登录后）仍没截到：member-* 与 login-* 仍完全一样（dev 会员不登录），g3.md 里那条「—」记录不计等级，这里不列；要补截须假账号登录。

| 序号 | 等级 | 原问题（一句） | 现状 | 依据 | 还要怎么改（只对 部分/没改） |
|---|---|---|---|---|---|
| g3-1（L15） | B | 中文断行把词、数字拆开（「十/八」「廿/七」「纳采（过大/礼）」「好的在/前。」「我/家」「八/部古书」「81/岁者」） | 转交 | now/pro-new-1280dark-1「十三、十／八」；now/pro-new-390light-1「廿二、廿／七」「纳采（过大／礼）」「好的在／前。」（「前。」独占一行）；now/pro-new-390light-3 又见「自己定日／期」；now/login-390light-0「「我／家」」；e2e/pro-print-preview「八／部古书」「72 岁／者」；e2e/pro-baobao-print-mobile「81／岁者」。tidy.tsx:8 的 TOKEN 只加了方位、时辰串 | 范围外：tidy.tsx:8 TOKEN（农历日、岁者、部古书、「」短词）与 common.tsx RankCard 标题；ProView.tsx「候选 N 天，好的在前。」一句可由改 tidy 的会话一并处理（本轮 g3-32「我家」、g3-12「不用填馆号」已在各自处局部包不断行） |
| g3-2（L16） | B | 说明段末孤字成行 | 已改 | pro.css:287、306 加 `text-wrap: pretty`；now/pro-new-1280dark-2 末行「里取消勾选。」六字，不再孤字 | — |
| g3-3（L17） | B | 月份、日期框显示英文「December 2026」「mm/dd/yyyy」 | 已改 | 新组件 ui/DateBox.tsx 盖中文（CHANGELOG 续六）；now/pro-new-1280dark-0「2026年12月」，-1/-2 空框「年　月　日」。点进去编辑时仍露浏览器原生格式（HANDOFF 续六 已知） | — |
| g3-4（L18） | B | 候选卡「看理由和留意」看不出能点 | 已改 | pro.css:289–292 summary 加 ›、展开转向；now/pro-new-1280dark-1、e2e/pro-compare-390「看理由和留意 ›」 | — |
| g3-5（L19） | B | 第一名标记四种叫法（最好／★最好／★最吉／本月最好） | 不改 | CHANGELOG「续三」核过不改的：「最吉」「最好」有意区分（上吉才叫最吉，多轮测试锁定）；ProView.tsx:1562 | — |
| g3-6（L20） | B | 打印工具条次按钮折 2–3 行、三种单子排法不一 | 已改 | CHANGELOG 续十；ProView 工具条按钮只写「存成图片」、说明行另写微信；pro.css:319–321；e2e/pro-print-preview、pro-red-mobile、pro-zang-white-mobile 两键各半宽、勾选靠左、「放大阅读」靠右 | — |
| g3-7（L21） | C | 「‹ 返回」顶部文字链接、底部带框大按钮 | 已改 | pro.css:323 底部也成文字链接；e2e/pro-print-preview 上下两处同样 | — |
| g3-8（L22） | C | 同屏顶栏「登录」又页脚「现在是会员」（仅开发态） | 不改 | now/pro-list-1280dark-0、e2e/* 仍同时出现（dev 开关造成，线上不出现） | 只在开发态（dev 会员开关造成，线上不出现） |
| g3-9（L28） | B | 步骤①「点下面要办的事」与「先选」次序打架、单选无默认 | 已改 | ProView.tsx:559–561「先选」与单选挪到步骤前；没选就点新建卡会先问（ProView.tsx:520 `setAskType`）；now/pro-list-1280dark-0 | — |
| g3-10（L29） | B | 单选卡透明底、新建卡白底像两套组件；单选只占三栏的两栏 | 本轮已改（底色）；列宽不改 | now/pro-list-1280light 单选卡是页面底色、新建卡白底，右侧空一栏（HANDOFF 2026-12-20 把「版本卡与类型网格不对齐 B14」记为留待版式调整，非不改） | pro.css 末尾 `.pro-edition .pro-check:not(:has(:checked))` 底色 var(--leaf)，与新建卡同底；g3fix/pro-list-1280light、1280dark-0 两种卡同底。列宽仍三栏只占两栏：pro.css:182「走查 2026-12-20：两张版本卡与下面的新建卡同列宽、同间距，左右边对齐」是有意的，不推翻 |
| g3-11（L30） | B | 新建卡副标题过早折行、同排卡不等高 | 已改 | pro.css:305 `text-wrap: balance` 两行排匀；now/pro-list-1280dark-0 第二排三卡等高 | — |
| g3-12（L31） | C | 手机上「家用版：不用填／馆号、署名，默认从／「我家」带入」三行、拆开「不用填馆号」 | 本轮已改 | now/pro-list-390light-0 仍三行同样断法；ProView.tsx:344 的 nobr 把「不用填」单独切块 | ProView.tsx Edition：家用版说明只留「家用版：」「不用填馆号、署名」两段 nobr，删「默认从「我家」带入」（资料里另有「从「我家」带入」一项）；专业版「要填馆号、署名」同样整块；g3fix/pro-list-390light-0、390dark 两卡都两行，不拆「不用填馆号」「要填馆号」 |
| g3-13（L32） | C | 「换手机：导出、导入委托」无衬线小标题，说明 70 多字含别处操作 | 本轮已改 | now/pro-list-1280dark-0；ProView.tsx:389–390 | pro.css `.pro-io h3` 用 var(--hd) 衬线 600；ProView.tsx ImportPanel 说明删成一句「导出的文件含称呼、生日等资料，请妥善保管；导入前先核对，已有的同一份委托不会被覆盖。」（不说「客户」，家用版也通；不再讲委托页底下「导出这一份」）；g3fix/pro-list-1280dark-0 |
| g3-14（L33） | C | 末行「资料只存在这台手机（电脑）上。」重复 | 本轮已改 | now/pro-list-1280dark-0、390light-0 仍在 | 删 ProView.tsx 列表页末行「资料只存在这台手机（电脑）上。」；g3fix/pro-list-* |
| g3-15（L39） | A | 有「选填」的标签比同排高一行，四个标签错开 | 已改 | common.tsx:1496 两三字提示加 `is-inline`、redesign.css:1148 同行显示；now/pro-new-1280dark-0「男方生肖／男方生年 选填」「从哪个月起／抬头 选填」同一水平 | — |
| g3-16（L40） | A | 「家有孕妇」勾选夹在输入框一排，经办人另起一行 | 已改 | pro.css:285 勾选框一律自成一行；now/pro-new-1280dark-0 家有孕妇单独一行，「从哪个月起／看几个月／抬头／经办人」一排（未照建议挪进父母一组，但所报的错位与混排已消除） | — |
| g3-17（L41） | B | 「按生肖、生年具体看什么 ›」的 › 停在半截 | 已改 | pro.css:296–297；now/pro-new-1280dark-0 › 在卡片右缘，与「这一项怎么挑 ›」对齐 | — |
| g3-18（L42） | B | 第一节纵向间距忽松忽紧 | 本轮已改 | 探针（1280）：每个勾选行高 44px＋行距 16px，「男方父母」y882 →「女方父母」y942 与组间（打印双方生肖 y779 → 说明 y843）一样宽；now/pro-new-1280dark-0 两条父母勾选之间约 60px | pro.css `.pro-form > .pro-check + .pro-check`、`> p.pro-why + .pro-check` margin-top −12px：「以下两项选填」与两条父母勾选挨成一组（行距 16→4px），组间仍 16px 以上；只认 p，不把「家有孕妇」吸到上面的折叠行；g3fix/pro-new-1280dark-0、390light-0 |
| g3-19（L43） | B | 「再列其余」按钮和下面标签挤；日期框拉满整卡 | 已改 | pro.css:310 `button.pro-later + .pro-form { margin-top: 16px }`、pro.css:299 日期框 `max-width: 16em`；now/pro-new-1280dark-1 间距约 22px、框宽约 270px | — |
| g3-20（L44） | B | 两栏候选卡日期不齐、分隔线一栏有一栏无 | 已改 | pro.css:308 `.seals` 等高、pro.css:312 内容靠上按钮压底；now/pro-new-1280dark-1 左右两卡日期同在 y≈443，两栏顶线都有 | — |
| g3-21（L45） | B | 红色删除放在导出前、最左且缩进不齐 | 已改 | ProView 导出在前、删除另起一行；pro.css:294；now/pro-new-1280dark-2 删除在最底、左缘 x=83 与内容齐 | — |
| g3-22（L46） | B | 手机吸顶步骤条内缩带圆角，像浮卡 | 已改 | pro.css:302 吸顶时铺满整宽、页面底色、下边线；e2e/pro-mobile、pro-compare-390 | — |
| g3-23（L47） | B | 步骤条「1 资料 去补填」看不出能点、看不出当前步 | 本轮已改 | now/pro-new-1280dark-0、390light-0 仍无下划线／当前步标记；ProView.tsx:1072–1076、pro.css:198–206 只有 hover 底色 | pro.css 步骤条小字加下划线（三格都能点、跳到那一节）；ProView.tsx CommissionView 按屏幕中线落在哪一节给对应按钮 `aria-current="step"`，CSS 底部 2px 墨线；g3fix/pro-new-1280dark-0、390dark「1 资料」带底线；脚本滚到嫁娶、定稿区时 aria-current 依次换到「2 排期」「3 定稿与打印」（scratchpad/stepcheck.cjs） |
| g3-24（L48） | C | 定稿区同一件事说三遍 | 本轮已改 | now/pro-new-1280dark-2：清单 4 项＋「在上面各项里点…」＋「定稿键要等上面列的 4 项补齐才能点。」 | ProView.tsx 定稿区 `problems.length > 0` 时不再出「定稿键要等上面列的 N 项补齐才能点。」；g3fix/pro-new-1280dark-2 只剩清单＋一句怎么补 |
| g3-25（L49） | C | 勾选次序「纳采、安床、嫁娶」与各节「嫁娶、纳采、安床」不一致且没说为什么 | 本轮已改（补说明） | now/pro-new-1280dark-0 | 不改 domain/pro.ts 勾选次序；ProView.tsx ItemPanel 嫁娶一节（勾了别的项时）在「这一项怎么挑」下加「先定婚期，纳采、安床按婚期往前挑。」（按实际勾的项列名）；第八轮 F25 只说不在每张卡重复，这里只在嫁娶一处；g3fix/pro-new-1280dark-0 |
| g3-26（L50） | C | 家用版也写「即「客户称呼」」 | 不改 | now/pro-new-1280dark-0「即「客户称呼」，选填」 | tests/round16-c2.test.tsx:63「C2-06：家用版「单子写给谁」带原来的叫法」锁定 `单子写给谁（即「客户称呼」，选填）`，是 fix16 C2-06 有意让家用版对得上原叫法，不推翻 |
| g3-27（L51） | C | 眉题「婚嫁日课」与大标题「新的婚嫁日课单」重复 | 本轮已改 | now/pro-new-1280dark-0 | ProView.tsx 页头：家用版且没填称呼（大标题是「新的××日课单」）时不出眉题；填了称呼或专业版照旧；g3fix/pro-new-1280dark-0、390dark 只剩大标题 |
| g3-28（L52） | C | 「最好」汇总框与第一张「★ 最好」候选卡上下说两遍 | 不改 | now/pro-new-1280dark-1、390light-1 汇总框（1月23日）下面紧接同一天的卡 | ProView.tsx:1850 前后注释「2026-12-17：上面最好的那张已说理由，同一天这里折起」——重复已按那次裁定处理（第一张理由折起）；候选卡按日期排时最好的一天不一定在第一张，卡上还有「比较」，汇总框不带比较，删卡会少入口 |
| g3-29（L53） | C | 「家有孕妇（…胎神在／床、在灶时提醒）」拆开「在床」、括号太长 | 本轮已改 | now/pro-new-390light-0「胎神在／床」 | ProView.tsx 勾选标签只写「家有孕妇」，说明改 `<small>`；pro.css `.pro-check:has(> small)` 换行、小字缩进 30px 与标签字对齐；g3fix/pro-new-390light-0 不再拆「在床」，也不挤成「家有孕／妇」 |
| g3-30（L59） | B | 登录单第一段三句讲本机存储、换手机导出，把按钮往下推 | 本轮已改 | now/login-1280dark-0、login-390light-0 | AccountSheet.tsx：SHARED 只留「会员跟着账号走，换设备登录照样能用。」；第八轮 S9 的本机存储与「换手机」位置一句原样挪到登录单底部 `acct-fine` 小字（LOCAL_NOTE，round8-share/round16-e/account 测试的原文仍在）；g3fix/login-390light-0、1280dark-0 第一段一行，按钮上移 |
| g3-31（L60） | B | 浅色下 Apple 黑底与「获取验证码」墨绿实底主次不分 | 本轮已改 | now/login-1280light、login-390light-0 | AccountSheet.tsx 邮箱（手机号）为空且未发码时按钮加 `is-idle`；account.css `.acct-primary.is-idle` 描边次按钮，填了再变实心；g3fix/login-1280light、390light-0、1280dark-0 |
| g3-32（L61） | B | 「「我／家」卡片」把「我家」拆两行 | 本轮已改 | now/login-390light-0、login-390dark | 这句挪到单底后，LOCAL_NOTE 按「我家」切开、「我家」包 `alm-nw`；g3fix/login-390light-0 两处「我家」都不拆 |
| g3-33（L62） | C | 开发预览虚线框只排到 3/4 就折行、「验证／码」拆开（仅开发态） | 本轮已改 | now/login-1280dark-0、login-390light-0。account.css:55 本身没有限宽，折行出在 tidy 把句尾「码填 000000。」粘成一块 | AccountSheet.tsx 开发预览一句不过 tidy，「验证码填 000000。」整块 `alm-nw`；g3fix/login-390light-0、1280dark-0「验证码」不拆（仅开发态） |
| g3-34（L63） | C | 登录单底部「回官网」分散注意 | 本轮已改 | now/login-* 仍有 | AccountFrame.tsx「回官网」改 `ON_SITE && user`：登录单、开通会员单（未登录）不出，账号页保留；g3fix/login-* 已无 |
| g3-35（L75） | B | 电脑右栏吸顶日卡在「忌」中间被切 | 已改 | pick.css 右栏底部渐隐（续二 g2-A1）；探针：`.alm-side` sticky、top 72px、max-height 812px、overflow auto；e2e/desktop-pick 底部渐隐 | — |
| g3-36（L76） | B | 月历首末行邻月日期与本月同色同粗 | 转交 | 探针：邻月日期 rgb(102,95,82) 字重 400，本月凶日也是 rgb(102,95,82)（字重 600），只差字重，和凶日混；e2e/desktop-pick 首行 29、30，末行 1、2 | 范围外：app.css:602 `.alm-cell.is-out`（PickView.tsx 月历） |
| g3-37（L77） | B | 「美国（联邦）」被右缘切掉、无提示 | 已改 | 行尾渐隐＋电脑上细滚动条（redesign.css:1172，续三）；e2e/desktop-pick「美国（联邦）」渐隐 | — |
| g3-38（L78） | B | 电脑右栏在 y≈1140 结束、右下 1150px 空白 | 误报 | 右栏是 `position: sticky` 自己滚动（CHANGELOG「续」，审查前已做），整页截图才显得空；真实滚到底右栏跟着视口（now/g3-pick-bottom.png） | — |
| g3-39（L79） | C | 图例「15 凶（印灰）」用印刷说法 | 已改 | 图例改「凶（日期变灰）」（续二）；样本即灰色日期，e2e/desktop-pick | — |
| g3-40（L80） | C | 「按你的资料，时间用手机上的」电脑上也说手机、句子不完整 | 转交 | e2e/desktop-pick 页头仍是这句 | 范围外：PickView.tsx:1226 |
| g3-41（L81） | C | 「看全年可办的日子 ↓」箭头装饰；「点选12月16日（我这天能办）」读不懂 | 转交 | e2e/desktop-pick | 范围外：PickView.tsx:1628、1783 |
| g3-42（L82） | B | 「看周六 ›」「今天」两颗按钮样式不同 | 已改 | redesign.css:1236 `.today-nav .today-back` 同一种描边；e2e/mobile-today 两颗一样 | — |
| g3-43（L83） | C | 宜栏「没有特别宜／办的大事」拆开「宜办」 | 转交 | e2e/mobile-today | 范围外：domain/plain.ts:206（或 TodayView.tsx:723） |
| g3-44（L84） | C | 「避开未时（13–15 点）：和你（属牛）的／生肖相冲」右边空约 90px 就折 | 本轮已改 | DayDetail.tsx XzHours「避开…」一句把「和你（属牛）的生肖相冲」说成「和你（属牛）相冲」，390 宽一行放得下（探针：原第一行止于 297px、余 58px，「生肖相冲」要 60px，是真放不下，不是限宽） | — |
| g3-45（L85） | B | 「某年某月某日择」比表格框内缩 | 已改 | pro.css:331–335 手机上居中；e2e/pro-print-preview、pro-baobao-print-mobile 居中 | — |
| g3-46（L86） | B | 「竖排红单」勾选单独一行居中 | 已改 | pro.css:320 `justify-content: flex-start`；e2e/pro-print-preview、pro-baobao-print-mobile 靠左 | — |
| g3-47（L87） | C | 时辰格「时辰另定」与栏名重复 | 已改 | ProView.tsx:2395 改写「另定」；e2e/pro-print-preview、pro-kaiye-print-desktop | — |
| g3-48（L88） | B | 红单堂号全单最小、盖章字看不清 | 已改 | pro.css:315 堂号 1.25em、盖章不小于 11px（续十）；e2e/pro-red-mobile「某某堂」与「入宅」同级 | — |
| g3-49（L89） | B | 家用版白底单两条竖线中间空一整栏 | 已改 | pro.css:317 `footer.is-bare`；e2e/pro-zang-white-mobile 无空栏 | — |
| g3-50（L90） | B | 剃胎头干支被交节说明撑断 | 已改 | ProView.tsx:2383 交节说明另起 `p.ps-sub`、pro.css:330；e2e/pro-baobao-print-mobile「年月日：丁未年 丁未月 己未日」一行，交节小字另行 | — |
| g3-51（L91） | C | 客户单印「原项目顺序为…」 | 已改 | ProView.tsx:2105 `kind !== 'client'`；e2e/pro-baobao-print-mobile 不再出现 | — |
| g3-52（L92） | B | A4 表农历列最窄折 7 行、时辰列空 | 已改 | pro.css:326–329 公历 6.6em、农历 15em、时辰 6em（续十一）；e2e/pro-kaiye-print-desktop 农历一格 5 行、干支一行 | — |
| g3-53（L93） | C | 电脑上 A4 纸不居中 | 误报 | 原图是手机 context 改宽截的；CHANGELOG 续十一、HANDOFF 续十一「93 实量已居中（左右各 243px），不改」 | — |

## 统计

- 已改 26（上一轮核对时）：g3-2、3、4、6、7、9、11、15、16、17、19、20、21、22、35、37、39、42、45、46、47、48、49、50、51、52
- 本轮已改 15（2026-12-20 设计复审修正轮，截图 `/private/tmp/claude-501/s/779274284006/scratchpad/va/g3fix/`）：g3-10（只改底色）、12、13、14、18、23、24、25（补说明）、27、29、30、31、32、33、34
- 不改 4：g3-5、g3-8（只在开发态）、g3-26（round16-c2 C2-06）、g3-28（2026-12-17 已折起）
- 转交 6：g3-1（tidy.tsx、common.tsx）、g3-36（app.css）、g3-40、41（PickView.tsx）、g3-43（plain.ts）、g3-44（DayDetail.tsx）
- 误报 2：g3-38、g3-53
- 合计 53（26＋15＋4＋6＋2）
