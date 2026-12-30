# 官网接入说明：wengualabs.com 上的问卦•黄历

创始人 2026-12-07 定的口径：正式网站就是 wengualabs.com，所有产品都在上面，点「黄历」进入；黄历这次**介绍页与网页版都上**。

| 地址 | 是什么 | 由谁提供 |
|---|---|---|
| `https://wengualabs.com/huangli/`、`/huangli/img/*` | 黄历介绍页（静态） | 黄历 Worker 的 `dist/intro/`（`npm run build:site` 最后从本仓库 `site/huangli/` 复制），官网 Worker 把 `/huangli/`、`/huangli/img/*` 转成 `/intro/…` 交给它（创始人 2026-12-16「黄历的介绍不该在梅花易数的仓库里」）。改介绍页只改本仓库，合进主线即上线 |
| `https://wengualabs.com/huangli/app/` | 黄历网页版（`apps/huangli` 构建产物，hash 路由 `#/today`、`#/pick`、`#/pro`、`#/dianji`） | 黄历 Worker `wengua-huangli`，由官网 Worker 转发 |
| `https://wengualabs.com/huangli/api/*` | 黄历接口（`/api/almanac`、`/api/entitlement`、`/api/knowledge`） | 同上 |
| `https://wengualabs.com/huangli/zeri/`、`/huangli/zeri/<事>`、`/huangli/zeri/sitemap.xml` | 按事看吉日专题页（2026-12-14，`server/zeri.ts`；Worker 读取按北京时间预生成的公开预告，失败或过期后实时计算，缓存最长一小时且不跨日；繁体 `?lang=zh-Hant`） | 同上；官网 Worker 把 `/huangli/zeri*` 去掉 `/huangli` 转来，`robots.txt` 另列它的站点地图 |
| `/huangli/zeri/<事>/2027-05`、`/huangli/zeri/kaigong`、`/huangli/zeri/chunjie-chuxing` | 按月看吉日（结婚 jiaqu、搬家 banjia、开业 kaiye、出行 chuxing、提车 tiche、签约 qiyue，本月起 13 个月）与应季两页（`server/zeriMonth.ts`，实时算、边缘缓存同上）。过去的月份 301 到事项页 | 同上，不用改官网 Worker |
| `/huangli/app/s/<事>/<日期>`（今日 `s/today/…`，普通月历 `s/all/…`） | 分享落地：给微信、iMessage 抓标题，点开马上进 App 那一天（`server/sharePage.ts`；链接由 `src/domain/shareLink.ts` 的 `shareHref` 出）。`wrangler.jsonc` 的 `run_worker_first` 要有 `/s/*` | 同上，走已有的 `/huangli/app/*` 转发 |
| `/huangli/app/gengxin` | 更新记录与媒体素材（`server/gengxin.ts`，加一天就在 `GENGXIN` 最前面加一项） | 同上 |
| `https://wengualabs.com/api/almanac` | **原问卦 App 的旧黄历接口（规则 1.0.0）**，iOS 版问卦还在用 | `wengua-app`，**不动** |

黄历接口放在 `/huangli/api/` 下，正是为了不和原问卦的 `/api/almanac` 撞路径。同一个域名，所以问卦账号的登录会话（localStorage `wengua.auth.v1`）两边共用。

官网代码在 `turnupmason/Wengua_Meihua`，**main 一推送就由 Cloudflare 自动部署**。创始人 2026-12-07 同意由本会话在原仓库**单独分支 `site/wengualabs-home`**（基于 main@79d04f7）做官网改动；**不推送 main**，由创始人审过后合并。行号以 `Wengua_Meihua@79d04f7`（2026-12-06）为准。

## 0. 前提与顺序（不能颠倒）

1. **黄历 Worker 先部署**（RELEASE R2）。官网 Worker 的服务绑定指向一个还不存在的 Worker 会部署失败（失败时线上旧版照常，不会挂站）。
   创始人 2026-12-07 定：**Cloudflare 后台另接 Wengua_Huangli 仓库自动部署**（一次性设置，以后黄历一推送就更新）：
   1. Cloudflare 控制台 → Workers & Pages → Create → Workers → **Import a repository** → GitHub → `turnupmason/Wengua_Huangli`。
   2. Project name：**`wengua-huangli`**（必须与 `apps/huangli/wrangler.jsonc` 的 `name` 一致，官网的服务绑定按这个名字找）。
   3. Production branch：本仓库用来发布的分支（现为默认分支 `claude/huangli-bootstrap`）。
   4. Root directory：**`apps/huangli`**。
   5. Build command：**`npm ci && npm run build:site`**；Deploy command：**`npx wrangler@4.156.2 deploy`**。
   6. Build variables：`NODE_VERSION` = `22`（wrangler 4 要 Node ≥ 22）。非生产分支构建（preview）关掉。
   7. 保存后点一次部署；Deployments 页显示成功、Worker 列表出现 `wengua-huangli` 即可。不要给它挂域名，访问一律经官网。
   - `wrangler.jsonc` 已填原项目的公开 `SUPABASE_URL`、`SUPABASE_ANON_KEY`（publishable key，非密钥，与原仓库 `apps/mobile/wrangler.jsonc` 相同）。
   - 必须用 `npm run build:site`，不能用 `npm run build`：后者接口打到 `/api/almanac`，在 wengualabs.com 上会打到原问卦的旧接口。
   - 中间会跑 `scripts/build-first.ts`，把往后 30 天的第一屏画好：八个时区，一次画四个，国内和美国的每个最多 6 分钟、其余 3 分钟，到点就停，画到哪天算哪天（整步 8–9 分钟，本机量的；Cloudflare 整个构建上限 20 分钟，头一次部署看一眼总时间，太久就把 `scripts/build-first.ts` 的 `minutes` 改小）。日志里每个时区一行，写着画了几天；有「⚠ 第一屏没画成」不影响发布，只是头一回来的手机照旧要等脚本。
   - 在 Windows 的 Git Bash 里不要写 `VITE_API_BASE=/huangli npm run build`：MSYS 会把 `/huangli` 改写成 `C:/Program Files/Git/huangli`。`build:site` 走 Vite 的 `--mode site` 读 `.env.site`，没有这个问题。
2. **「典籍」与「推算」在 Worker 上**（2026-12-07 已做）：`npm run build:site` 最后跑 `scripts/build-kb.ts`，把书目（built.json）、每本书清理后的讲解稿（book/Bxxx.json）、解梦表（dream.json）与机读数据放进 `dist/kb/`；`worker/index.ts` 的 `/api/knowledge/*` 经 ASSETS 绑定读现成结果（每个接口 1 次读取，检索 46 次），会员把关与开发服务器相同；`/kb/*` 先进 Worker 回 404，不能绕过会员直接下载。最初让 Worker 冷启动自己读原稿建书目，线上超出内存／CPU 回 1101，故改为构建时算好。
3. **账号与开通**（R5、R9，分支 `claude/huangli-accounts`）：介绍页价格节的「打开网页版」按钮链到网页版首页 `/huangli/app/`（网页版没有直接打开开通页的地址），在网页版里登录、开通。若官网接入时开通还没上线，把价格节两个会员卡的按钮换成不带链接的文字「即将开放」（页面已不带禁用按钮的样式）。
4. Supabase 回跳地址（R4）：原仓库 `site/README.md` 记 Redirect URLs 已有 `https://wengualabs.com/**`，已覆盖 `/huangli/app/`，不用再加；接入后登录时核对一次。
5. **官网改动已做好**：原仓库分支 **`site/wengualabs-home`**（见第 3 节）。顺序：先完成上面第 1 步，再把这个分支合并进原仓库 main。

## 1. 介绍页 `/huangli`

> **2026-12-16 起介绍页由黄历 Worker 直接出**（见上表），原仓库 `site/public/huangli/` 已删、`site/worker.js` 只转发；下面是此前「复制文件进原仓库」的旧做法，留作记录。

### 旧做法（2026-12-07 至 12-15）

- 复制本仓库 `site/huangli/index.html` → 原仓库 `site/public/huangli/index.html`
- 复制本仓库 `site/huangli/img/` 全部文件（today、pick、hunjia、kaiye、qiming、pro 六张截图各有简体与繁体 `-fan` 两版，共 12 张；以及黄历图标 `icon.svg`、`favicon-32.png`、`apple-touch-icon.png`）→ 原仓库 `site/public/huangli/img/`。介绍页的标签页图标与「添加到主屏幕」图标用的是黄历自己的图标（见 `brand/huangli/README.md`），不再用问卦的 `/icon.png`。
- 页面里的图片、字体都用绝对路径：`/huangli/img/…`、`/fonts/wengua-serif-*.woff2`（字体由 `wengua-app` 提供，已在线上）。`html_handling: auto-trailing-slash` 让 `/huangli` 与 `/huangli/` 都能直接打开。不能改成相对路径：从不带斜杠的 `/huangli` 打开时，`img/…` 会解析到 `/img/…`。
  - 本地用 `file://` 直接打开时这些绝对路径会 404（第三轮 N-06 核实：属实，是本地打开的限制，不是页面错误；y4 见到 pro.webp 不显示也是这个原因）。本地看页面要把 `/huangli/img/` 路由到本地文件，见 `site-shots.cjs` 旁的做法或下面第 5 节；字体只在线上有，本地显示的是后备字体。接入后在线上复核一次字体与图片都加载。
- 简繁：页尾一段内嵌脚本（无外部依赖），按 App `src/domain/fanti.ts` 的转法逐字转繁体，`<html lang>` 同步改为 `zh-Hant`／`zh-CN`，截图换成 `-fan` 版，繁体时改用繁体字体：标题、正文用网页版繁体那两份宋体（`/huangli/app/assets/fan-*.woff2`，随网页版部署，文件名由 `scripts/build-ui-fonts.py` 改），看简体的、省流量的不下。和网页版共用本机记录 `huangli.zt`（同一个域名，两边切换互相带上）；没选过时，浏览器语言是 zh-HK、zh-TW、zh-MO、zh-Hant 就默认繁体。字表只收本页用到的字和词：**改了页面文字，要在 `apps/huangli` 下跑 `MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts` 重做**，否则 `npm test` 里这个测试会失败。
- 页面内所有「打开」按钮都指向 `/huangli/app/`（带尾斜杠）或其 hash 路由。
- 页面结构：以第 6 节「2026-12-22 第十轮复测」为准（此处原记第四版结构，已过时）。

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

## 3. 首页改为公司主页（已在原仓库分支 `site/wengualabs-home` 完成）

创始人 2026-12-07：「wengualabs.com 是我们的主页，不是梅花易数的首页」，选「公司主页＋两款产品」。分支上的改动：

- `/`：公司主页（`WebWelcome.tsx` 新增 `CompanyHome`，页面 id `home`）。首屏讲 Wengua Labs，「问卦•黄历」「问卦 · 梅花易数」两张产品卡并列（各有「打开」与「了解」），下面一节讲一个问卦账号两款通用、会员怎么算（D-0009）。标题 `Wengua Labs · 问卦`（`apps/mobile/index.html` 同改）。
- `/meihua`：原首页的梅花易数长介绍原样搬过来（页面 id 仍是 `welcome`，iOS App 里「了解问卦」照旧打开它，App 里不出现黄历链接）；其栏目锚点 `/#method` 等改为 `/meihua#method`。`goHomepage` 带栏目时去 `/meihua#…`，不带时回 `/`。
- 顶栏：公司主页与关于我们列「问卦•黄历」「问卦 · 梅花易数」「关于我们」；梅花易数页列它自己的栏目，前面加「问卦•黄历」。去掉了原来的「黄历择日」锚点。页脚加「问卦•黄历」一组，公司简介改为两款产品。
- `site/public/huangli/`（本仓库 `site/huangli/` 的副本）、`site/worker.js` 转发、`site/wrangler.jsonc` 的 `HUANGLI` 绑定、`site/README.md` 说明；`company.html` 顶栏与页脚加黄历、简介改两款产品；`support.html` 页脚加黄历。
- 未改：`privacy.html`（测试要求它与 App 内 `public/legal/privacy.html` 逐字一致，改它要两处一起改、等 App 发版）；`/meihua` 页里的「今日黄历」节（仍打开原 App 内的旧黄历，规则 1.0.0、14 件事，见下表最后几行的建议）。
- 验证：`apps/mobile` 下 `npx tsc --noEmit`、`npm run build` 通过，`npx vitest run` 53 个文件 294 passed / 7 skipped；开发服务器实测 375 与 1280 宽无横向滚动，`/`、`/meihua` 直接打开、品牌回主页、浏览器后退都正常。

下表是最初的逐行建议，保留作对照（前几行已在分支上按「公司主页」方案做了，与表中写法略有不同）：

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

原仓库没有 sitemap.xml。建议新增 `site/public/sitemap.xml`，列 `/`、`/about`、`/company`、`/huangli`、`/privacy`、`/support`（`/huangli/app/` 是应用，不列）；`site/public/robots.txt` 指向它。黄历介绍页已带 canonical、og:title、og:description、og:image（`/huangli/img/today.webp`）。

## 5. 上线后验收

1. 干净浏览器会话打开 `https://wengualabs.com/huangli`，刷新；手机 375 宽与桌面 1280 宽无横向滚动；页脚链接可达。
2. 点「打开黄历」→ 地址为 `/huangli/app/`，今日页有干支与宜忌（不是「暂时连不上」）。
3. 开发者工具网络面板：请求是 `/huangli/api/almanac/day?...`，**不是** `/api/almanac/...`。
4. `https://wengualabs.com/huangli/app`（无尾斜杠）跳到带斜杠的地址。
5. 原问卦不受影响：`/`、`/about`、`/company`、起卦、问卦 iOS 版的 `/api/almanac` 照常。
6. 用梅花易数会员测试账号在 `/` 登录后打开 `/huangli/app/#/pick`，选事能看到候选（会话共用）。

## 6. 介绍页文案的事实依据（改数字时一起改）

2026-12-24 介绍页重排后的现状，下表旧说法与此不同处以这里为准：

- 结构（第三十三批起）：首屏（「你要办什么事？」十六格，点了就地给最好的一天，不替人跳走；一张手机画面）→ 从头推一遍 `#why`（拿 2027-04-17 搬家走四步：一先认日子（公历换成三柱）；二翻书，先看一部（八部里拿《玉匣记》举例，写明记一票：《玉匣记》「入宅移居吉日」排成一页竖行老书，不加句读，照 App 的原文）；三八部都这样翻（八本书封各盖宜、忌，搬家、开业、理发三件可换，下面逐条写说了话的几部、五等里定哪一等）；四再看你家、挑钟点；人在海外、和纸本通书比一比跟在后面，手机上收着。四步那个列表沿用 `id="example"`，老链接照样落得到。每一格由 `tests/round40-7.test.ts` 按程序核）→ 软件画面 `#looks` → 办哪些事 `#scenes`（含白事 `#baishi`）→ 推算 `#tools` → 分享图 `#cards` → 典籍 `#books` → 日课单 `#pro` → 日子定了替你记着 `#keep`（原「日历提醒」`#cal` 并在这里）→ 价格 `#price`（免费版一张卡；会员一张卡，里头月付、年付两种）→ 问答 `#faq`（「方法与依据」`#method` 在最后一条）→ 英文 `#en`。手机上大段说明收在折叠里，电脑全部展开。别的页面链进来的 `#method`、`#price`、`#cal` 都还在。
- 排版只有一套（照 D-0046 第七节，写在页面样式开头的注释里）：黑体 13／14／15／17，宋体 15／17／20／24，大标题 28／34／44；字重 400、600；圆角 4／10／12／16；能点的不小于 44。`tests/site-facts.test.ts` 对着样式表核，`docs/site/intro-audit.cjs` 对着画出来的页面核（另量孤字、行首标点、出屏、键盘、页面跳动）。
- 数字和说法：件数、典籍部数在 `tests/site-count.test.ts`；示例那天在 `tests/site-examples.test.ts`；价钱（含给搜索引擎的那段数据、英文段）、推算项数与免费次数、13 类的名字、能查多少天、八部书的年代、《玉匣记》那份名单、「替你记着」六条各对 App 哪一句、每张图的宽高、本页链接有没有落点，都在 `tests/site-facts.test.ts`。
- 本机照线上地址看这一页：`node docs/site/intro-serve.cjs 6431 http://127.0.0.1:6432`（后一个是开发服务器）；分段截图 `docs/site/intro-shots.cjs`，体检 `docs/site/intro-audit.cjs`，首屏预告的端到端 `apps/huangli/e2e/intro-preview.cjs`。
- 大字有两种，拍的时候都要让窄屏样式真的触发，不用 `body{zoom}` 那种只放大画面的：`ZOOM=1.5 W=375 node docs/site/intro-shots.cjs <目录>` 是 Safari「页面缩放」150%（视口真的变成 250 宽；125%、175%、200% 同理，对应 300、214、188）；`TEXT=1.3 W=375 …` 是只放大字（微信里调字号、安卓系统字号），视口不变、每个字乘 1.3。体检同样按视口宽跑：`W=188,214,250,268,282,300,320,375,390,402,768,1024,1280 CHECK=1 node docs/site/intro-audit.cjs`（282 起要「都合规矩」；268 以下只剩「图比用的大」「/月 单独一行」这类缩放口径的提示，不出横向滚动）。两个脚本关掉 `pretty` 的那条覆盖不带 `!important`，问答标题、宽屏导语的 `balance` 照旧生效，和真 Safari 的层叠一样。
- 词不从中间断（2026-12-24 第三轮）：页面里「词不从中间断」那段脚本分两层包。**词**（`keepRanges` → `span.kw`，不拆）：浏览器自带的分词（`Intl.Segmenter`，同 App 分享图 `shareImage.ts` 的 `words()`）加一份词表 `T`（分词不认得的行话、书名、干支、数量词，就在那段脚本开头），每个词连同后面的标点包成一块；「不」「没」「别」连着后面的词，数字连着量词，一句（一个分句）开头两个字、最后两个字各连着（头一个字不单独留在上一行末，最后一个字不单独甩到下一行）；分词切成单字的，不是虚字（脚本里的 `F`）的两三个挨在一起也当一个词（神名、胎神、扣钱）。**项**（`keepItems` → `span.ki.nw`，整块挪到下一行；格子比它还窄时块里面照词折，不会顶出去）：清单和表格里顿号、逗号分开的一项（八个字以内），正文里顿号并列的几项也一样；这一项前面的开括号、后面的收尾标点跟着它，标点在别的标签里跟不进来的就不包。次序是 包项 → 包段尾（`keepTail`）→ 包词 → 挤标点（`squeeze`），简繁切换时倒着并回再重包。**给后来改样式的人**：这些 `span` 是脚本后加的，样式里别写 `.某某 span` 这种后代选择器（会套到它们身上），写 `.某某 > span`。体检 `intro-audit.cjs` 的「词从中间断」逐字量出每个折行点，用 Node 的分词按同样的规矩再判一遍，另查「不拆的一块顶出格子」，每档报条数：`QUICK=1 W=282,300,320,375,390,402,720,768,900,1024,1280,1440 [OPEN=1] node docs/site/intro-audit.cjs`（`QUICK=1` 只量排版，不量页面跳动和键盘；`FAN=1` 量繁体）。要 0；只有正文长段落里分词器切不准的可以进体检脚本里的 `WRAP_OK`（现在是空的）。一项跨着 `<b>`、链接的，脚本包不到，体检报出来后手工包 `<span class="nw">`（放在 flex 容器的直接文字里要先包一层 `<span>`）。这段脚本不开浏览器的核对在 `tests/site-wrap.test.ts`。
- 小标签（`.chip`）全页只有两种：不花钱就用得到的（限量写在字上，如「今天、明天免费」「最近的月份免费」「每天免费 3 个梦」）和省钱的，用黑框粗字 `chip free`；要会员的用灰框细字 `chip`。`tests/site-wrap.test.ts` 核。
- 价格（第三轮）：窄于 1024 两张卡上下排，1024 起 2:3 并排（并排时两张卡等高，矮的那张多出来的一截不超过一行多：1024 宽 27，1100 起 20 以内）；清单分两栏时一行一行排（同一行两格等高，两栏底边总是齐的），每栏够 240 才分栏；月度、年度两列用子网格逐行对齐。
- 两栏并排的，矮的一边不在下面空一块（第三轮）：推算一节 1024 起左栏那张「免费几次」小表拉到和右边的卡底边齐（多出来的高匀给四行）；日课单一节 720 起样张占满右栏、和左栏一样高（左栏收起时不矮于 440，图照原大露右上一截，栏高了多露几行）；从头推一遍的一、二两步 720 起并排，两张图一样高；八本书封 720 起一排八本，窄屏两排四本。推算五样一组的 1024 起排三加二，最后一排不剩空格。「免费几次」小表不限宽，单栏时和下面的卡一样宽。这几处连同月度、年度逐行对齐、价格清单两栏最后一格的字差不超过一行，由 `intro-audit.cjs` 的「并排对不齐」一项逐档量（拿第二轮的页面跑，768、1024、1280 各报 4–6 条）。
- 分节看图用整数倍率（1、2、3）：Playwright 的 WebKit 在 1.25、1.5 倍下不画表格细线和按钮的一条边，排版也差几十像素，真机没有这种倍率，别当成页面的毛病。
- 页面上的日子只用 2027-04-17（搬家上吉、出远门次吉、签约平、理发凶；好时辰未时；洛杉矶下午 13–15 点是北京次日 4–6 点）和日课单样张五个日子，由 `tests/site-examples.test.ts`、`tests/web-qa.test.tsx` 按现行规则核对。
- 首屏开业逢清明另给一天、出行分年前年后，用的都是选日子免费预告同一份（`best.qm`、`spring`）。
- 对外只说「八部择日古书」；典籍 58 部（古籍 48、当代著作 10），由 `tests/site-count.test.ts` 按 App 书目核对。
- 配色与主按钮照 `apps/huangli/src/app.css`：顶栏、首屏、页脚墨绿 `#1d2c28`；主按钮浅底上墨绿底米白字，墨绿底与深色里米白底墨字，圆角 10。官网（原仓库）同一套，改色要两边一起改。
- 图：`docs/site/site-shots.cjs`（App 截图，简体、繁体 × 浅色、深色，文件名 `名[-fan][-dark].webp`；深色由 `<picture>` 按系统或 App 里选的深浅色换）→ `docs/site/shots-to-webp.py`（转 webp，分享图缩到 720 宽）→ `docs/site/og-shot.cjs`（分享卡）→ 繁体字表（`MAKE_SITE_FANTI=1 npx vitest run tests/site-fanti.test.ts`）→ `apps/huangli/scripts/build-intro-fonts.py`（子集字体；要在字表之后，繁体字也收进去；旧哈希的 woff2 手动删；2026-12-24 起字体里不写当前时间，页面用字没变时重跑，文件名里的哈希不变）。
- 分享图三张 `card-*.webp`（就是 App 里点「分享图片」出来的那张）也由 `site-shots.cjs` 拍：分享图样式改了要重拍，`ONLY=card-xiaoliuren,card-jiemeng,card-today`。重拍后图高会变，页面里 `<img>` 的 `height` 跟着改（`tests/site-facts.test.ts` 会核；2026-12-24 合主线后重拍了小六壬、解梦两张：720×862、720×941）。产品名中间的「•」是单独的小字体 `dot-*.woff2`（`docs/site/make-dot-font.py`），介绍页和按事看吉日页共用。
- 分享卡 `img/og.png`（1200×630；介绍页、`apps/huangli/index.html`、按事看吉日的目录页共用一张；每件事、每个月的页面 2026-12-24 起用写着那天日期和等级的 `/huangli/app/s/card/<日期>-<等级>.png`，和分享链接同一种，由同一个 Worker 出，改了三处的 `og:image:alt` 要跟着看一眼）：`cd apps/huangli && node ../../docs/site/og-shot.cjs <官网仓库>/apps/mobile/public/fonts`。要两样字体：标题宋体 `wengua-serif-heading.woff2` 从传入的官网 fonts 目录读（不进本仓库）；产品名中间的「•」读本仓库 `site/huangli/dot-*.woff2`（原来要官网目录里的 `wengua-dot-heading.woff2`，那一份本来就是从这里抄过去的，旧基线的官网检出里没有，所以改成直接读本仓库的）。出完亲眼看一遍图。2026-12-24 起图上多一行「八部古书合看，每个结论都有出处」。


| 文案 | 依据 |
|---|---|
| 主标题「按要办的事挑日子，每一天都说清为什么」（AI 用户 u3：主标题要讲用户得到什么）；「五十二部典籍（其中古籍 42 部、当代著作 10 部）」（创始人 2026-12-07 定，不再统称古籍；2026-12-07 深夜收《周公解梦》B097 后为 52 部；当代 10 部：起名五本、《八字合婚》《解梦大全》《中华择吉》《择吉术》《择吉通书》） | 典籍频道书目（`apps/huangli/src/domain/dianjiBooks.ts`；2026-12-07 第八批起 51 部、收 B097 后 52 部，含五部当代起名书，书架「起名」一栏）。页面现在不写篇数；若要再写，以 `npm run build:site` 输出的 kb 篇数为准（第一批时为 243） |
| 七部古书逐日合看（《协纪》《诹吉》合一票，共六票）、五个等级；「方法与依据」与问答里的分等说法：没有一部说忌、多部说宜＝上吉（代码：说宜 ≥ 3 部，少数情况 2 部），没有书说忌、说宜的少＝次吉，有书说忌但说宜的多＝平，说忌不少于说宜＝凶，《协纪》诸事不宜＝大凶；「古书论日」另列五部原话、不评等级 | D-0008、D-0010，`server/zonghe.ts`；`src/domain/bookDay.ts` |
| 104 件事、12 类 | 规则集共 106 套判定、108 个入口（1.22.0 加「剃胎头」「满月酒」，新名字沿用理发剃头、宴客开席的判定，`SAME_RULE`），选日子不显示「牛马羊」四项（创始人 2026-12-07；`HIDDEN_EVENTS`）；`EVENT_GROUPS` 共 13 组（1.22.0 加「宝宝」），去掉「常用」（快捷组，与其他组重复）为 12 类 |
| 可查 1901-02-19 至 2099-12-31，共 72,635 天，都与香港天文台逐日比对过（比对本身覆盖 1901–2100 共 73,049 天） | `src/domain/almanacShared.ts` `MIN_DAY`／`MAX_DAY`；`tests/calendar-hko.test.ts`、`docs/calendar/HKO_COMPARISON.md` |
| 价格（美元计价，页面写 US$ 并注明「价格以美元（USD）计」，第三轮 D-06）、3 天免费、免费与会员的分界（免费：每日宜忌、今天哪个时辰好、书目、每本书的白话讲解、出日课先填委托资料与打印已定稿的单子；筛日、比较、定日与定稿是会员；推算全部是会员；开业、签约填了店铺大门朝向按朝向排时辰，不填不按朝向）；「新账号自带 3 天会员，不用绑卡，到期自动结束」＋「订阅前 3 天免费，期间取消不扣款，之后自动续费」 | D-0017、D-0009，`src/domain/products.ts`、`src/domain/dianji.ts` `DIANJI_ACCESS`；新账号 3 天见 `server/almanac.ts`（按注册时间），订阅试用见 `src/services/store.ts` `freeTrials` |
| 委托资料只存在设备上 | CLAUDE.md 第七节，`src/domain/pro.ts` |
| 推算工具（2026-12-07 起 6 个：八字合婚、解梦、古书论日、房子坐向配日子、古书论年、**起名**） | `apps/huangli/src/ui/dianji/DianjiView.tsx` `TOOLS`；起名的口径见 docs/decisions/0015-qiming.md。`site/huangli/index.html` 推算一节 `#tools` 起名放第一，场景「开业」一卡也提起名 |

页面不点名其他产品，不用「最」「第一」之类的绝对用语（比较广告与《广告法》第九条的风险），对照表只和「常见黄历 App」「纸本通书」两类的常见做法比，不列择日先生（第二轮试用：别得罪师傅；表下注明师傅能当面看你家，软件替代不了）；最后一行写清我方免费的部分。截图（`site/huangli/img/`）是 2026-12-08 在本地开发服务器（模拟会员，规则集 1.22.0）截的浅色版，390 宽两倍图，简体、繁体各一套：首屏是 2026-12-24 黄道吉日的今日页（第三轮 y1：不用黑道日）；结婚是 2027-10 婚嫁候选列表（新娘属蛇、新郎属龙）、搬家是 2027-01「本月最好的一天」、开业是 2027-04 开业候选列表（第三轮 u3：不截合婚警告、不截满是 ✕ 的月历）；起名是林姓女孩配名。「我家」与新人生肖、姓名都是虚构示例；日课单截图（pro.webp／pro-fan.webp，开业开店日课竖排红单，只排开业开张一项；第四轮拍，2026-12-10 第六轮回归按合并后的「开业开店日课」重拍）用虚构资料（某某堂、某某商行、某师傅）。2026-12-08 第四轮按 App 现行结论重拍全部截图：婚嫁改截「本月最好的一天」、开业改为 2027-05 前两天（不截「平」与交节行）。截图脚本 `docs/site/site-shots.cjs`；重拍时以 `apps/huangli` 开发服务器为准。2026-12-09 第五轮按 App 现行结论重拍 pick、kaiye、pro（简繁各一，示例「我家」照脚本，所以搬家 1 月最好的是 14 日，不填「我家」时是 23 日）；手机宽度（<720）下起名、红单两张截图不显示（N-05）。年度价卡的「约合」由页尾脚本按访客时区、浏览器语言换成本地币（与 App `src/domain/products.ts` 同一汇率表，`tests/round6-wang.test.tsx` 核对数字），没有脚本时显示人民币。

### 公司首页要配合的（原仓库 `WebWelcome.tsx`，这里不改，第十轮复测 p31-N1、p32-N2）

- 首页手机图直接用本目录的 `hero.webp`（第十一轮起图上只写 4 月 17 日、不写「今天」；深色是 `hero-dark.webp`），黄历 Worker 一部署就是现版截图，不用另传。首页、条款、隐私要改的逐条写在 [R11-shouye-jianyi.md](R11-shouye-jianyi.md)。
- `hero.webp` 这一套四张（`hero.webp`、`hero-dark.webp`、`hero-fan.webp`、`hero-fan-dark.webp`）是介绍页首屏和公司首页**共用**的（D-0047 第 64 条）：重拍、换图两边一起变，接入或单独部署哪一边都要四张一起带，别只带浅色简体那一张；图是 780×1600 的两倍图，`<img>` 上写的是 `width="390" height="800"`，换了尺寸两边都要改。
- 首页手机菜单里补一项「价格」→ `/huangli#price`。

### 官网三处小毛病（第三十三批，2026-12-25 只读看了线上和 `origin/main@b44e0e17b`；等创始人点头，由谁在原仓库改另定）

> 2026-12-29 核过线上：1、2、3 都已改好（点是 0.26 字，首页图已换）；「顺手一处」的标题在 [Wengua_Meihua PR #29](https://github.com/turnupmason/Wengua_Meihua/pull/29)，已上线（2026-12-29）。

| 哪里 | 现在怎样 | 改哪个文件、改成什么 |
|---|---|---|
| 1. 首页导航、页脚、两张产品卡的「问卦•黄历」「问卦•梅花易数」，中间的点看着像「·」 | 字没写错，都是「•」；是垫在宋体前面的小字体把点画小了：直径 0.14 字，黄历 App 顶栏、介绍页是 0.26 字 | `site/make-dot-font.py` 第 8 行的「字宽 460、左移 270」换成本仓库 `docs/site/make-dot-font.py` 的「直径 260、字宽 500」那几行，重做 `apps/mobile/public/fonts/wengua-dot-heading.woff2`、`wengua-dot-body.woff2`；或直接拿本仓库 `site/huangli/dot-*.woff2` 盖掉这两个文件（同一个字、同样授权）。网页文字、样式都不用动。换文件不换名，浏览器会用旧的：引用它的 `@font-face` 地址后加 `?v=2`，在 `apps/mobile/src/site.css` 351、352 行，`site/public/` 的 `support.html`、`terms.html`、`privacy.html`（各 26 行）、`404.html`（16 行），`apps/mobile/public/legal/privacy.html`（26 行）。同 [R11-shouye-jianyi.md](R11-shouye-jianyi.md) 第 8 条 |
| 2. 首页手机里的黄历画面是旧版（写着「今天 12 月 24 日」） | 图是黄历 Worker 给的 `/huangli/img/hero.webp`，线上那份还没换；本仓库这张早已换成 4 月 17 日的 | **原仓库不用改**，黄历 Worker 部署后自动换。`/meihua` 那张 `today.webp` 也由黄历 Worker 给：本仓库重拍它时，`apps/mobile/src/ui/WebWelcome.tsx` 第 163 行「图为 2026 年 12 月 24 日的示例」和第 167 行图片说明里的日期要一起改成图上那天 |
| 3. 帮助页 `/support` 一页里两种点：顶上一行是大点，小标题「问卦•黄历」是小点 | 同第 1 条：顶上一行是黑体，用系统的「•」；小标题是宋体，用那个画小了的字体 | 第 1 条改好，`site/public/support.html`（同一套字体的条款、隐私页也是）跟着好 |

顺手一处：`apps/mobile/index.html` 第 8 行标题写的是「问卦 · 黄历与梅花易数」，网页脚本跑起来后会换成「问卦：挑个好日子，也告诉你为什么好」；搜索引擎和微信先读到前一个，改成后一个，两边一样。

## 7. 价格核对（原问卦，只记录，不改）

| 商品（原问卦） | 创始人最新口径 | 原仓库代码与官网（@1549c7c） | App Store Connect 记录（原仓库文档） |
|---|---|---|---|
| 单篇 `wengua.reading.single` | US$1.99 | $1.99 | $1.99 |
| 5 次 `wengua.reading.pack5` | **US$5.99** | **$7.99**（`domain/membership.ts:36`、`WebWelcome.tsx:254`） | **$7.99**（`docs/IOS_APP_STORE_RELEASE.md:55`） |
| 月费 `wengua.member.monthly` | US$14.99（每日 3 次） | $14.99 / 月，每天三卦 | $14.99，首月 $4.99（12-02 记录；12-04 起改为 3 天免费，见 membership.ts 注释） |
| 年费 `wengua.member.yearly` | US$69.99（每日 5 次） | $69.99 / 年，每天五卦 | $69.99 |

差异：**5 次包** 创始人口径 $5.99，代码、官网与商店记录都是 $7.99。改价属原产品发布动作，本仓库不处理。
