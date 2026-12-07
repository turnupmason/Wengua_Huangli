# 官网接入说明：wengualabs.com 上的问卦•黄历

创始人 2026-12-07 定的口径：正式网站就是 wengualabs.com，所有产品都在上面，点「黄历」进入；黄历这次**介绍页与网页版都上**。

| 地址 | 是什么 | 由谁提供 |
|---|---|---|
| `https://wengualabs.com/huangli` | 黄历介绍页（静态） | 官网 Worker `wengualabs` 的 `site/public/huangli/` |
| `https://wengualabs.com/huangli/app/` | 黄历网页版（`apps/huangli` 构建产物，hash 路由 `#/today`、`#/pick`、`#/pro`、`#/dianji`） | 黄历 Worker `wengua-huangli`，由官网 Worker 转发 |
| `https://wengualabs.com/huangli/api/*` | 黄历接口（`/api/almanac`、`/api/entitlement`、`/api/knowledge`） | 同上 |
| `https://wengualabs.com/api/almanac` | **原问卦 App 的旧黄历接口（规则 1.0.0）**，iOS 版问卦还在用 | `wengua-app`，**不动** |

黄历接口放在 `/huangli/api/` 下，正是为了不和原问卦的 `/api/almanac` 撞路径。同一个域名，所以问卦账号的登录会话（localStorage `wengua.auth.v1`）两边共用。

官网代码在 `turnupmason/Wengua_Meihua`，**main 一推送就由 Cloudflare 自动部署**。本仓库对原仓库只读、不推送。以下改动请在原仓库**单独分支**（建议 `site/huangli`）完成，经创始人确认后合并。行号以 `Wengua_Meihua@79d04f7`（2026-12-06）为准。

## 0. 前提与顺序（不能颠倒）

1. **黄历 Worker 先部署**（RELEASE R2）。官网 Worker 的服务绑定指向一个还不存在的 Worker 会部署失败。
   ```bash
   cd apps/huangli && npm ci && npm test && npm run build:site    # 产物 dist/，接口前缀 /huangli（.env.site）
   npx wrangler deploy                                             # wrangler.jsonc：name wengua-huangli
   ```
   - `wrangler.jsonc` 的 `SUPABASE_URL`、`SUPABASE_ANON_KEY` 填原项目公开值（原仓库 `apps/mobile/wrangler.jsonc` 的同名 vars），否则所有人按免费处理。
   - 必须用 `npm run build:site`，不能用 `npm run build`：后者接口打到 `/api/almanac`，在 wengualabs.com 上会打到原问卦的旧接口。
   - 在 Windows 的 Git Bash 里不要写 `VITE_API_BASE=/huangli npm run build`：MSYS 会把 `/huangli` 改写成 `C:/Program Files/Git/huangli`。`build:site` 走 Vite 的 `--mode site` 读 `.env.site`，没有这个问题。
2. **「典籍」频道要能在 Worker 上跑**：现在 `/api/knowledge` 只在开发服务器上有（vite.config.ts 直接读仓库 `docs/`）；`worker/index.ts` 还没有这条路由，部署后典籍会显示「连不上」。上线前要由典籍一侧把资料打包进 Worker 并加路由。在这之前，介绍页里的「典籍」节可以保留（书目与说明都是事实），但应在接入前确认。
3. **账号与开通**（R5、R9，分支 `claude/huangli-accounts`）：介绍页价格节的「免费试 3 天」按钮链到网页版 `#/pick`，在网页版里登录、开通。若官网接入时开通还没上线，把价格节两个「免费试 3 天」按钮改成「即将开放」并加 `aria-disabled="true"`，FAQ「怎么取消订阅」先删去。
4. Supabase → Authentication → URL Configuration 加回跳地址 `https://wengualabs.com/huangli/app/`（R4）。

## 1. 介绍页 `/huangli`（只加文件）

- 复制本仓库 `site/huangli/index.html` → 原仓库 `site/public/huangli/index.html`
- 复制本仓库 `site/huangli/img/*.webp`（today、pick、pro、dianji 四张）→ 原仓库 `site/public/huangli/img/`
- 页面里的图片、字体都用绝对路径：`/huangli/img/…`、`/fonts/wengua-serif-*.woff2`（字体由 `wengua-app` 提供，已在线上）。`html_handling: auto-trailing-slash` 让 `/huangli` 与 `/huangli/` 都能直接打开。
- 页面内所有「打开」按钮都指向 `/huangli/app/`（带尾斜杠）或其 hash 路由。

## 2. 网页版 `/huangli/app/`：官网 Worker 转发

`site/wrangler.jsonc` 的 `services` 加一条绑定：

```jsonc
"services": [
  { "binding": "APP", "service": "wengua-app" },
  { "binding": "HUANGLI", "service": "wengua-huangli" }
],
```

`site/worker.js` 在 `return env.APP.fetch(request);` 之前加：

```js
    // 问卦•黄历（独立仓库 turnupmason/Wengua_Huangli）：网页版在 /huangli/app/，接口在 /huangli/api/*。
    // 去掉前缀后转给黄历 Worker；/huangli 介绍页本身是 public/huangli/ 里的静态文件，到不了这里。
    if (url.pathname === '/huangli/app') return Response.redirect(`${url.origin}/huangli/app/`, 301);
    if (url.pathname.startsWith('/huangli/app/') || url.pathname.startsWith('/huangli/api/')) {
      url.pathname = url.pathname.replace(/^\/huangli(\/app)?/, '');
      return env.HUANGLI.fetch(new Request(url, request));
    }
```

- `/huangli/app` 不带尾斜杠必须跳转：网页版用相对路径取 `./assets/…`，不带斜杠会解析到 `/huangli/assets/…`。
- 转发后黄历 Worker 看到的是 `/`、`/assets/…`、`/api/almanac/…`，与它单独部署时一样，黄历这边不用改代码。
- 本仓库已用一个按上面规则写的本地服务器验证：`/huangli` 介绍页、`/huangli/app/` 网页版、`/huangli/api/almanac/day`、`/huangli/api/entitlement`、`/huangli/api/knowledge/index` 都通；从介绍页「打开黄历」进入网页版今日页正常。

## 3. 首页上的「黄历」入口（改 `apps/mobile/src/ui/WebWelcome.tsx`）

| 位置（@79d04f7） | 现状 | 改成 |
|---|---|---|
| 675 行 `SECTIONS` 里 `['today', '黄历择日']`（导航 700–711 行 `sn-links`、726 行起 `sn-drop` 都由它生成） | 锚点跳到首页内的黄历节 | 从 `SECTIONS` 去掉这一项，在 `sn-links` 与 `sn-drop` 里「关于我们」之前各加一个 `<a href="/huangli">黄历</a>`（普通链接，不走 `goClose`） |
| 807–814 行首屏 `sh-ctas` 之后、815 行 `sh-free` 之前 | 只有「开始问卦」「看我们怎么做」 | 加一行产品选择（见下） |
| 165–200 行 `TodayAlmanac`（首页 927 行、关于页 1026 行用到） | 「14 件事」「依许真君《玉匣记》原文」；按钮打开原 App 内的黄历抽屉（旧接口 1.0.0） | 文案改为「四十余部古籍、五部通书逐日合看、106 件事」；「打开吉日日历 →」改成 `<a className="btn gold" href="/huangli/app/">打开问卦•黄历 →</a>`，旁边加 `<a className="btn line" href="/huangli">了解黄历</a>`；`hl-leaf` 点击同样去 `/huangli/app/`。今日那一页小黄历（`AlmanacLeaf`）可以留作预览 |
| 762、981 行公司简介 | 「第一款产品是梅花易数「问卦」，附《玉匣记》黄历择日」 | 「两款产品：问卦 · 梅花易数，与问卦•黄历」 |
| 767–772 行页脚「问卦」组 | 方法、一次问卦、价格、常见问题 | 后面新增一组 `<div><b>问卦•黄历</b><a href="/huangli">产品介绍</a><a href="/huangli/app/">网页版</a></div>` |
| 首页价格节（约 936–938 行）三张卡 | 「每天的黄历宜忌」「黄历择日，依据原文全看」 | 可保留（梅花易数会员确实可用黄历会员功能，D-0009）；建议把「黄历择日，依据原文全看」改成「也可使用问卦•黄历会员功能」并链到 `/huangli` |
| 247、254 行 FAQ「黄历要付费吗？」「会员怎么收费？」 | 说「App 里在「黄历」一处」 | 「黄历要付费吗？」改为：每日宜忌免费；黄历会员 $14.99/月或 $69.99/年，前 3 天免费；梅花易数会员同样可用；详见 `/huangli` |

首屏产品选择（814 行 `</div>` 之后）：

```tsx
<div className="sh-products" aria-label="两款产品">
  <a className="sh-prod" href="/huangli">
    <b>我要选日子</b>
    <span>问卦•黄历 · 选一件事，好日子标在日历上，每天写明为什么</span>
  </a>
  <button type="button" className="sh-prod" onClick={onStart}>
    <b>我要问一件事</b>
    <span>问卦 · 梅花易数 · 起一卦，读为这一盘写定的断语</span>
  </button>
</div>
```

样式（`apps/mobile/src/web-welcome.css`）：两张卡片并排（`grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 28px`），≤ 600px 竖排；卡片 `border: 1px solid var(--gold-rule); border-radius: 12px; padding: 16px 18px; min-height: 56px`，`b` 用 `var(--song)` 金色，`span` 用 `var(--ya-2)` 14px。保留现有「开始问卦」按钮与 `/#method` 等锚点。

`site/public/company.html`、`privacy.html`、`support.html` 的页脚各加 `<a href="/huangli">问卦•黄历</a>`；`company.html` 首屏简介「第一款是梅花易数「问卦」，附《玉匣记》黄历择日」同样改为两款产品。

## 4. sitemap / SEO

原仓库没有 sitemap.xml。建议新增 `site/public/sitemap.xml`，列 `/`、`/about`、`/company`、`/huangli`、`/privacy`、`/support`（`/huangli/app/` 是应用，不列）；`site/public/robots.txt` 指向它。黄历介绍页已带 canonical、og:title、og:description、og:image（`/huangli/img/pick.webp`）。

## 5. 上线后验收

1. 干净浏览器会话打开 `https://wengualabs.com/huangli`，刷新；手机 375 宽与桌面 1280 宽无横向滚动；页脚链接可达。
2. 点「打开黄历」→ 地址为 `/huangli/app/`，今日页有干支与宜忌（不是「暂时连不上」）。
3. 开发者工具网络面板：请求是 `/huangli/api/almanac/day?...`，**不是** `/api/almanac/...`。
4. `https://wengualabs.com/huangli/app`（无尾斜杠）跳到带斜杠的地址。
5. 原问卦不受影响：`/`、`/about`、`/company`、起卦、问卦 iOS 版的 `/api/almanac` 照常。
6. 用梅花易数会员测试账号在 `/` 登录后打开 `/huangli/app/#/pick`，选事能看到候选（会话共用）。

## 6. 介绍页文案的事实依据（改数字时一起改）

| 文案 | 依据 |
|---|---|
| 四十余部古籍 | 典籍频道书目（2026-12-07 为 41 部，`/api/knowledge/index`） |
| 五部通书逐日合看、五个等级 | D-0008，`server/zonghe.ts` |
| 106 件事、13 类 | CLAUDE.md 第四节（规则集 1.12.0 起 106 个入口），选日子分组 |
| 200 年、73,049 天与香港天文台逐日比对 | `tests/calendar-hko.test.ts`、`docs/calendar/HKO_COMPARISON.md` |
| 价格、3 天免费、免费与会员的分界 | D-0007、D-0009，`src/domain/products.ts`、`src/domain/dianji.ts` `DIANJI_ACCESS` |
| 委托资料只存在设备上 | CLAUDE.md 第七节，`src/domain/pro.ts` |

页面不点名其他产品，不用「最」「第一」之类的绝对用语（比较广告与《广告法》第九条的风险），对照表只和「一般黄历与择日软件」比。截图（`site/huangli/img/`）是 2026-12-07 在本地按第 2 节的转发规则截的网页版，出日课截图用虚构资料（某某堂、某师傅）。

## 7. 价格核对（原问卦，只记录，不改）

| 商品（原问卦） | 创始人最新口径 | 原仓库代码与官网（@1549c7c） | App Store Connect 记录（原仓库文档） |
|---|---|---|---|
| 单篇 `wengua.reading.single` | US$1.99 | $1.99 | $1.99 |
| 5 次 `wengua.reading.pack5` | **US$5.99** | **$7.99**（`domain/membership.ts:36`、`WebWelcome.tsx:254`） | **$7.99**（`docs/IOS_APP_STORE_RELEASE.md:55`） |
| 月费 `wengua.member.monthly` | US$14.99（每日 3 次） | $14.99 / 月，每天三卦 | $14.99，首月 $4.99（12-02 记录；12-04 起改为 3 天免费，见 membership.ts 注释） |
| 年费 `wengua.member.yearly` | US$69.99（每日 5 次） | $69.99 / 年，每天五卦 | $69.99 |

差异：**5 次包** 创始人口径 $5.99，代码、官网与商店记录都是 $7.99。改价属原产品发布动作，本仓库不处理。
