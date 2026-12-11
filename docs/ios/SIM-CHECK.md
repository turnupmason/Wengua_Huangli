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
