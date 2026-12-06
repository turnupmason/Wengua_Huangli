# 官网接入说明（wengualabs.com 双产品）

官网所在：`turnupmason/Wengua_Meihua`（**main 一推送就由 Cloudflare 自动部署**）。本会话对原仓库只读，没有改动它。
以下改动请在原仓库**单独分支**（建议 `site/huangli-intro`）完成，经创始人确认后合并。行号以 `Wengua_Meihua@1549c7c` 为准。

## 1. 新增黄历独立介绍页 `/huangli`（低风险，只加文件）

- 复制本仓库 `site/huangli/index.html` → 原仓库 `site/public/huangli/index.html`
- 复制本仓库 `site/huangli/img/*.webp` → 原仓库 `site/public/huangli/img/`
- 原因：官网 Worker `wengualabs`（`site/wrangler.jsonc`）先发 `site/public/` 里的静态文件，`html_handling: auto-trailing-slash` 让 `/huangli` 与 `/huangli/` 都可直接访问、刷新与分享；其余请求仍转 `wengua-app`。不动 `/`、`/app`、`/about`、`/company`、`/privacy`、`/support`。
- 页面内图片用绝对路径 `/huangli/img/…`，与是否带尾斜杠无关。
- 上线后验收：干净浏览器会话打开 `https://wengualabs.com/huangli`，刷新；手机 390 宽与桌面 1280 宽无横向滚动；页脚链接可达。本仓库已在本地静态服务器上验证这三项（无 4xx、无横向滚动）。

## 2. 首页一屏内分出两款产品（改 `apps/mobile/src/ui/WebWelcome.tsx`）

现状：首屏（约 796–815 行）只有「开始问卦 →」「看我们怎么做」；黄历在下方「黄历择日」节（`TodayAlmanac`，164–200 行）。
建议在首屏 `sh-ctas` 之后（`<p className="sh-free">` 之前，约 814 行）加一行产品选择：

```tsx
<div className="sh-products" aria-label="两款产品">
  <a className="sh-prod" href="/huangli">
    <b>我要查日子</b>
    <span>问卦•黄历 · 按要办的事选日子，每个候选日写明依据</span>
  </a>
  <button type="button" className="sh-prod" onClick={onStart}>
    <b>我要问一件事</b>
    <span>问卦 · 梅花易数 · 起一卦，读为这一盘写定的断语</span>
  </button>
</div>
```

样式（`apps/mobile/src/web-welcome.css`）：两张卡片并排，手机上竖排，触控高度 ≥ 56px；沿用首页金色描边。
保留现有「开始问卦」按钮与 `/#method` 等锚点，旧链接照常到达。

## 3. 导航、页脚、文案

| 位置（@1549c7c） | 现文案 | 建议 |
|---|---|---|
| `WebWelcome.tsx` 700–709 行 `sn-links` | 我们的方法…黄历择日…关于我们 | 在「关于我们」前加 `<a href="/huangli">问卦•黄历</a>`；`sn-drop`（724 行起）同样加 |
| `WebWelcome.tsx` 762、981 行 公司简介 | 「第一款产品是梅花易数「问卦」，附《玉匣记》黄历择日」 | 「两款产品：问卦 · 梅花易数，与问卦•黄历」 |
| `WebWelcome.tsx` 767–772 行 页脚「问卦」组 | 方法、一次问卦、价格、常见问题 | 新增一组「问卦•黄历」：产品介绍 `/huangli` |
| `WebWelcome.tsx` 171 行 黄历节 kicker | 今日黄历 · 吉日查询 | 「问卦•黄历 · 今日黄历」，节末加「了解问卦•黄历 →」链到 `/huangli` |
| `site/public/company.html`、`privacy.html`、`support.html` 页脚 | 「问卦首页」 | 加「问卦•黄历」→ `/huangli` |
| `apps/mobile/index.html` `<title>` | 问卦 · 梅花易数 | 不改（首页仍属原产品）；`/huangli` 有自己的 title、description、og |

## 4. sitemap / SEO

原仓库没有 sitemap.xml。建议新增 `site/public/sitemap.xml`，列 `/`、`/about`、`/company`、`/huangli`、`/privacy`、`/support`；`site/public/robots.txt` 指向它。黄历页已带 canonical、og:title、og:description、og:image（`/huangli/img/calendar-banjia-2026-12.webp`）。

## 5. 下载按钮

- 黄历页的「网页版筹备中」「iOS 版筹备中」是占位：问卦•黄历尚未部署网页版，也没有 App Store 记录。部署后把按钮 `href` 换成真实地址、去掉 `aria-disabled`。
- 原问卦的 App Store 按钮由原仓库环境变量 `VITE_APP_STORE_URL` 控制（`WebWelcome.tsx` 579–615 行），与黄历无关，不要混用。

## 6. 价格核对（只记录，不改）

| 商品（原问卦） | 创始人最新口径 | 原仓库代码与官网（@1549c7c） | App Store Connect 记录（原仓库文档） |
|---|---|---|---|
| 单篇 `wengua.reading.single` | US$1.99 | $1.99 | $1.99 |
| 5 次 `wengua.reading.pack5` | **US$5.99** | **$7.99**（`domain/membership.ts:36`、`WebWelcome.tsx:254`） | **$7.99**（`docs/IOS_APP_STORE_RELEASE.md:55`） |
| 月费 `wengua.member.monthly` | US$14.99（每日 3 次） | $14.99 / 月，每天三卦 | $14.99，首月 $4.99（12-02 记录；12-04 起改为 3 天免费，见 membership.ts 注释） |
| 年费 `wengua.member.yearly` | US$69.99（每日 5 次） | $69.99 / 年，每天五卦 | $69.99 |

差异：**5 次包** 创始人口径 $5.99，代码、官网与商店记录都是 $7.99。改价要同时改 App Store Connect 商品价格、`membership.ts`、`WebWelcome.tsx` 文案，属原产品发布动作，本仓库不处理。月费首月 $4.99 的商店优惠是否仍在，需在 App Store Connect 核对。
问卦•黄历的独立价格已定（D-0007）：月度 $14.99、年度 $69.99，各 3 天免费；黄历介绍页已写入。
