# iPhone 显示检查（Mac 上做）

创始人 2026-12-10：越接近 iOS 越好，就怕分辨率、显示不一样；机型测 iPhone 17、17 Pro、17 Pro Max（「16e 啥的不需要，就 17 18」；2026-12-11「17 18 这两个尺寸应该是一样的」，17 系列的结果同时代表 18 系列）。云端也可跑：推到 `ios-check/**` 分支或在 Actions 手动运行 `.github/workflows/ios-sim.yml`，结果在本次运行的 Artifacts「ios-check」。

本机（Windows）的 WebKit 模拟只能先筛：Windows 没有 iOS 的「宋体-简」「苹方」，换成思源宋体、思源黑体，折行和行高会略有出入；另外按 Safari 算可视高度（iPhone 17 是 681 点），App 里没有地址栏、接近整屏。**显示类结论（首屏四样、折行、溢出、字号、颜色）以 Mac 上的结果为准。**

## 一、Xcode 模拟器截图（真 iOS 字体与排版）

```bash
bash apps/huangli/e2e/ios-sim-shots.sh https://wengualabs.com ios-shots
```

- 自动打开上述机型的模拟器，用 Safari 逐页打开（今日月忌、冬至月破、交节、春节；选日子出行、婚嫁、搬家详情、安葬；日课单、推算、典籍；黄历介绍页、公司首页）并截图。
- Xcode 里没有的机型写进 `ios-shots/missing.txt`。要换机型：`SIM_DEVICES="iPhone 18,iPhone 18 Pro Max" bash …`。
- 要测本机开发版：把第一个参数换成开发服务器在局域网里的地址（如 `http://192.168.x.x:5198`）。
- 截图提交到 `docs/ios/shots/<日期>/` 或发给主会话；主会话逐张看首屏、溢出、折行、字号、对比度。

## 二、首屏四样在 iOS 模拟器真 Safari 里量（作数）

```bash
safaridriver --enable            # 只需一次；Mac Safari「开发」菜单再勾「允许远程自动化」
cd apps/huangli && npm i --no-save selenium-webdriver
node e2e/ios-fold.cjs https://wengualabs.com/huangli/app/ ios-fold-out
```

- 在 iPhone 17、17 Pro、17 Pro Max、18、18 Pro、18 Pro Max 的模拟器里，用真 Safari 填好「我家」（无、一个人、带孩子长辈、夫妻孕妇），打开 6 个难日子（月忌、冬至月破、诸事不宜、交节、立春往亡、春节），量四样是否都在底栏以上、有无横向溢出、页面有无代码残留，每个状态都截图。
- 机型改 `IOS_DEVICES="iPhone 18,iPhone 18 Pro Max"`；没有的记「缺」。模拟器里的钟改不了，半夜状态看第三节。

## 三、Playwright 在 Mac 上跑（字体与 iOS 同一套，能自动填「我家」测最挤的情况）

```bash
cd apps/huangli && npm ci
HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5198 &
npx playwright install webkit
node e2e/today-fold.cjs http://127.0.0.1:5198 out-fold
node e2e/no-code-leak.cjs http://127.0.0.1:5198 out-leak
```

- 机型默认 iPhone 17、17 Pro、17 Pro Max（`e2e/devices.cjs`）。iPhone 18 系列 Playwright 还没有，用 Xcode 模拟器看过屏幕尺寸后写成「名字=宽x可视高x屏高」加进去，例：
  `HL_DEVICES="iPhone 17,iPhone 17 Pro Max,iPhone 18 Pro Max=宽x高x屏高" node e2e/today-fold.cjs …`
- 有一条不过，退出码 1，输出目录里有每个状态的位置数据与截图。

## 四、只有 App 才有的（Xcode 里装 App 手点）

原生 Apple 登录；App 内购买与 7 天试用（沙盒账号）；系统分享面板；存图到相册；系统日期滚轮；刘海与底部安全区；断网后从安装包打开。逐条记「好／不好＋截图」交主会话。

## 五、App 版逐屏预筛，和模拟器上必须亲眼看的（2026-12-24）

没有 Mac 的机器先这样预筛（Playwright 的 WebKit 装成 iOS 壳，安全区换成实数；虚构账号，不连真服务，不走真付款）：

```bash
cd apps/huangli
HUANGLI_DEV_ENTITLEMENT=member node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 6441 --strictPort &   # 会员接口
HUANGLI_DEV_ENTITLEMENT=free   node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 6442 --strictPort &   # 免费接口
VITE_API_BASE=http://127.0.0.1:6443 VITE_SUPABASE_URL=http://127.0.0.1:6443/__sb VITE_REVENUECAT_IOS_KEY=appl_test \
  node node_modules/vite/bin/vite.js build --mode app --outDir <目录>/app-build --emptyOutDir
node e2e/app-serve.cjs <目录>/app-build 6443 &
node e2e/app-walk.cjs  http://127.0.0.1:6443 <输出>      # 41 屏：三样不露、没有网页的话、不被撑宽、不压安全区
node e2e/app-flows.cjs http://127.0.0.1:6443 <输出>      # 设置、账号、开通卡各种回法、Apple 登录取消、提醒四种权限、横屏、小屏、首次启动
APP=1 CHECK=1 node e2e/typo-audit.cjs http://127.0.0.1:6443 <输出>   # 四把尺子加 APP=1 就对 App 版量
APP=1 OUT=<输出> node e2e/press-audit.cjs http://127.0.0.1:6443
APP=1 node e2e/today-fold.cjs  http://127.0.0.1:6443 <输出>   # 首屏四样，量平常的日子；HL_FIRSTDAY=1 量头一天（多一块「每晚说一声，要不要」）
```

- 换机型、字号、深色：`W=440 H=956`、`W=375 H=667 SAFE=20,0,0,0 TOP=20 BOTTOM=0`、`W=320 H=568 SAFE=20,0,0,0 TOP=20 BOTTOM=0`、`FS=超大`、`DARK=1`、`FREE=1`、`NOAPI=1`。
- 出包后 `node node_modules/vite-node/vite-node.mjs scripts/check-calendar-only.ts <目录>/app-build` 查三样（小六壬、眼跳耳鸣占、解梦）没打进去。

预筛看不到、**模拟器（或真机）上必须亲眼看的**——逐条记「好／不好＋截图」：

| 哪里 | 怎么走 | 该是什么样 |
|---|---|---|
| 启动 | 冷启动，浅色、深色各一次 | 启动画面到首屏之间没有白闪；中间那一屏「问卦•黄历　正在加载黄历…」的底色和启动画面一样，名字中间那个点和顶栏上的一样大；状态栏的字跟着深浅色变 |
| 今日首屏 | 新装、填了「我家」（一个人；带孩子长辈），头一天打开今日页，iPhone 17／17 Pro | 「每晚 9 点说一声…要不要？」那块出现时，好时辰、宜第一行还在不在底栏上面（本机量：17／17 Pro 上 60 种里 18 种被挤到底栏下 5–53px，Pro Max 都在；平常的日子都在。头一天这块怎么收，等创始人定） |
| 安全区 | 今日、选日子、推算、日课单、典籍、「我的」，竖屏 | 顶栏不钻到灵动岛下面；底栏的字在主屏幕横条上面；滚到底最后一行不被横条压住 |
| 横屏 | 今日、选日子转成横屏（两个方向） | 左右不被灵动岛挡住；转回竖屏排版照旧。首版要不要锁竖屏见「要定的事」 |
| 键盘 | 账号弹层填邮箱、验证码；「我家」填名字；搜索；反馈 | 输入框不被键盘盖住；收起键盘后页面不留空白、不卡在半截 |
| 回弹与左缘 | 各页顶、底用力拉；从左边缘右划 | 拉过头露出的底色是页面的颜色；右划回上一页，弹层开着时不把底下的页划走 |
| Apple 登录 | 点「通过 Apple 登录」后在系统框上点取消；再点一次登录成功 | 取消后不出红字；成功后弹层换成账号页 |
| 开通 | 沙盒账号：开通卡出当地价和「免费试 7 天」→ 点年度 → 系统确认框上取消 → 再买成功 | 价格是商店回的那句；取消不出红字；买成后几秒内变会员（「正在确认」不超过一分钟）；试用过的账号不再写「免费试」 |
| 恢复购买、管理订阅 | 账号页点「恢复购买」；会员点「管理订阅」 | 没买过的说没找到记录；「管理订阅」跳到系统的订阅页，回来 App 还在原处 |
| 通知权限 | 提醒页开一样 → 系统问 → 点不允许 → 点「打开手机设置」→ 打开通知 → 切回 App | 「打开手机设置」跳到系统设置里本 App 那一页；回来后红字自己消掉，开着的提醒到点会响 |
| 提醒 | 开「初一、十五」「定好的日子」，把模拟器的钟拨到前一晚 8 点 | 锁屏上的标题、正文不被截断；点通知进到对应那一页；不想让人看见的事只写「明天有件你记下的事」 |
| 日历 | 定日卡「加到日历」（单日）；「我的」里「一次放进手机日历」（多日）点不允许 | 单日出系统的新建日程框；多日被拒后那句话说清去哪里打开，打开后再点能成 |
| 分享、存文件 | 今日「分享图片」；存一份资料；日课单导出 | 出系统分享面板；面板里那一项的叫法和页面上写的「存储到“文件”」一样 |
| 存图到相册 | 分享图预览里长按图片 →「存储到“照片”」；分享面板里点「存储图像」 | 头一次问要不要允许添加照片（Info.plist 的 NSPhotoLibraryAddUsageDescription），允许后相册里有这张图；不闪退 |
| 震动 | 定日、开关、切换底栏 | 有轻震；系统关了触感反馈时不震也不报错 |
| 小组件·小号 | 加小号，换到一年里短题最长的那天（14 个字） | 两行排得下，不出省略号；农历、干支不挤 |
| 小组件·中号 | 宜最多（6 条、最长 19 个字）的一天 | 宜、忌不叠；往后两天那一栏看得全 |
| 小组件·锁屏 | 长条、内联两种；闰月又逢节气、勾了财神的一天 | 长条第二行不折行、钟点那行还在；内联不截断成半句 |
| 小组件·其他 | 没开过 App 就加；深色；有色、透明（iOS 18 起）；系统字号调到最大；点小组件 | 没数据时那句提示看得全；有色模式下印章、等级还认得出；点了进今日页 |
| 系统字号 | 系统「更大字体」开到最大，再看设置里的四档字号 | App 里的字不跟着系统翻倍叠加；四档切换后底栏、弹层不破 |
| 老系统 | iOS 15、16 的模拟器各开一次 | 不白屏；今日、选日子、推算能用 |
| 断网 | 飞行模式冷启动；用到一半断网 | 从安装包打开，说「连不上」的那句不提浏览器、刷新；连上后自己好 |
