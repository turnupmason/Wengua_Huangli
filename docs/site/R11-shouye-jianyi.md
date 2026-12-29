# 公司首页、条款、隐私：第十一轮建议稿（照着改）

> 2026-12-29：第 1–6、8–11、13、16 条已写成补丁 [R11-guanwang.patch](R11-guanwang.patch)（照官网主线 b44e0e1，没有推送），以补丁为准；样子见 [caogao/](caogao/)。隐私政策补了人情账、每天顺不顺、手机日历、小组件、罗盘、反馈几样。等创始人点头，上线时把「〔上线那天〕」「[date]」换成当天日期。

公司首页在另一个仓库（`turnupmason/Wengua_Meihua`，main 一推就自动上线），本仓库不改它。这里每条写清改哪个文件、哪一句、改成什么，行号照 `cddf078f`。

- 改之前先把本仓库这一版发上线：首页用的 `hero.webp`、`hero-dark.webp`，「更新记录」页，都由黄历这边提供。
- 一到六、八的样子已在线上页面上临时套过一遍（只在测试窗口里改）：电脑 1440 宽、手机 402 宽深色各一张，标题和手机图顶对齐，三个按钮同一行，点一样大。
- 标「要创始人定」的两条，没有原文或者动法律文字，不要自己填。

## 一、首屏（`apps/mobile/src/ui/WebWelcome.tsx`，`CompanyHome`）

**1. 主按钮去选日子（r32-2）。** 标题说「挑个好日子」，点开却是「今日」，第一眼可能就是「没有特别宜办的大事」。约 822 行：

```diff
- <a className="btn gold" href="/huangli/app/">打开黄历</a>
+ <a className="btn gold" href="/huangli/app/#/pick">选个日子</a>
```

右上角「打开黄历」照旧进今日页。

**2. 四个小勾（r01-4、r06-9、r12-10）。** 「每一天都说清为什么」会让人以为全免费，App 里逐日依据是会员的。约 826–829 行整段换成：

```tsx
<li>没有广告</li>
<li>不用登录</li>
<li>免费查宜忌和吉时</li>
<li>每月最好的一天，写明为什么</li>
<li>人在海外，按当地钟点</li>
```

**3. 手机图跟着深浅色换（r04-12、r05-9、r35-4）。** 本仓库已重拍 `hero.webp`：现版界面，图上写「4月17日」，不写「今天」；另有深色 `hero-dark.webp`。首页按自己的主题按钮换：

- 813 行 `CompanyHome` 的参数加 `dark`：`function CompanyHome({ dark, onStart, onMeihua }: { dark: boolean; onStart: () => void; onMeihua: (e: React.MouseEvent) => void })`
- 1355 行：`<CompanyHome dark={dark} onStart={onStart} onMeihua={go('welcome')} />`
- 约 834 行的图：

```diff
- <img src="/huangli/img/hero.webp" width={390} height={800} alt="" onError={…原样…} />
+ <img src={dark ? '/huangli/img/hero-dark.webp' : '/huangli/img/hero.webp'} width={390} height={800} alt="" onError={…原样…} />
```

**4. 标题和手机图顶对齐（r31-8）。** 现在 1440 宽时标题在 278、手机图在 173，左上空一大块。`apps/mobile/src/web-welcome.css` 783 行：

```diff
- .ww .hm-in { grid-template-columns: minmax(0, 1fr) 330px; gap: 64px; align-items: center; }
+ .ww .hm-in { grid-template-columns: minmax(0, 1fr) 330px; gap: 64px; align-items: start; }
```

## 二、产品卡（`Products`，约 666–708 行）

**5. 两张卡的按钮同一行（r31-9）。** 「会员价格 ›」现在在按钮下面，左卡按钮比右卡高 50。把这一行挪到 `<div className="co-ctas">` 上面，别的不动：

```tsx
<p className="co-price"><a href="/huangli/#price">会员价格 ›</a></p>
<div className="co-ctas">
  <a className="btn gold" href="/huangli/app/">打开黄历</a>
  <a className="btn line" href="/huangli">了解黄历</a>
</div>
```

**6. 「了解黄历」前两字细、后两字粗（r06-11、r35-9）。** 已复现：这个按钮写的是 500 字重，设备没有中等粗细时，四个字会各找各的字体。首屏同名按钮是 400，没有这个毛病。`apps/mobile/src/site.css` 486 行 `font: 500 16px var(--sans)` 改成 `font: 400 16px var(--sans)`；金色按钮由 761 行管着，仍是粗的。

## 三、顶栏和产品名的点

**7. 两边像一家（r02-10、r31-4）。** 介绍页这边已照首页改：栏高 60／68、同一种宋体、同一个月亮太阳按钮、标志和正文左边对齐。首页不用动。

**8. 产品名的「•」一样大（r31-6）。** 字符没写错，是首页那个小字体里的点画得小。把本仓库 `site/huangli/dot-e3b7af52bf.woff2`（不到 1 KB）复制过去，覆盖这两个文件：

- `apps/mobile/public/fonts/wengua-dot-heading.woff2`
- `apps/mobile/public/fonts/wengua-dot-body.woff2`

首页、关于我们、隐私、条款、帮助、404 都用这两个文件，一起变。浏览器可能还存着旧的，强制刷新再看。

## 四、付费说法（和 App 开通页、介绍页同一套）

**9. 试用要不要先填卡（r34-1）。** `WebWelcome.tsx` 23 行整句换成（和本仓库 `apps/huangli/src/domain/products.ts` 的 `TRIAL_NOTE` 逐字相同）：

```ts
const TRIAL_NOTE = '符合条件的账号可先免费试用 7 天，每个账号限一次。要先填付款方式，第 8 天起扣款，在那之前取消不收钱。试用资格与首次扣款日以付款确认页为准。';
```

231、853、1512 行都引用它，不用另改。1512 行是梅花易数的价格，试用若不是同一套，那里另写。`site/public/support.html` 218 行把「符合条件的账号……试用期间取消不扣费。」换成同一段话。

**10. 退款直接说（r34-2）。** 853 行「自动续费。」后面加一句：

```diff
- {TRIAL_NOTE}未取消会<span className="nw">自动续费。</span><a className="hm-more" href="/support#cancel">如何取消订阅</a>
+ {TRIAL_NOTE}未取消会<span className="nw">自动续费。</span>扣款后，已开始的这一期一般不退剩余天数；重复扣、误扣，或因我们的原因用不了的，30 天内来信，核实后原路退。<a className="hm-more" href="/support#cancel">如何取消订阅</a>
```

`site/public/support.html` 229 行「网页上的购买，请写信到……」后面也接上同一句。都照条款第五条，没有新承诺。

## 五、iPhone 版消息

**11. 上架消息去哪看（r32-4）。** 不收邮箱（D-0038），改成给一个固定的地方。约 836 行首页「两款产品」标题下面，或页脚「问卦•黄历」一栏，加一条：

```tsx
<a href="/huangli/app/gengxin">更新记录与上架消息</a>
```

本仓库发上线以后再加：线上现在打开这个地址还是今日页。

**12. 用户评价、人数、创始人（r32-9）。** 没有真实材料，不放，不编（D-0038 第 11 条）。

## 六、隐私、条款、关于我们

**13. 隐私政策第一句（r34-3，要创始人定）。** 从黄历点进来，第一句说的是还没上线的梅花易数。`site/public/privacy.html` 205 行建议换成：

> 我们是 Wengua Labs LLC，有两款产品，共用一个问卦账号：「问卦•黄历」和「问卦•梅花易数」。本政策说明我们收集哪些信息、怎么用、存在哪里，以及你怎样删除它们。只用黄历的，先看<a href="#almanac">第六条</a>；登录、购买、删除账号两款相同，见第二到第五条。第一条讲「问卦•梅花易数」（下称“本应用”）的起卦记录。

英文第 281 行同步：

> Wengua Labs LLC (“we”) makes two products that share one Wengua account: Wengua Almanac (问卦•黄历) and Wengua · Plum Blossom I Ching (“the app”). This policy explains what we collect, how we use it, where it is kept, and how you can delete it. If you only use the Almanac, start with <a href="#almanac-en">section 6</a>. Signing in, purchases and deleting your account work the same for both (sections 2 to 5). Section 1 covers casts in the app.

312 行的标题同时加 `id="almanac-en" tabindex="-1"`。条号不动，正文里「与第二条相同」这些引用才不会错。改了要在「更新记录」里加一行日期。

**14. 英文另开一页（r34-9）。** 中文后面接整篇英文，手机要滚一万五千多像素。

- 新建 `site/public/privacy-en.html`、`site/public/terms-en.html`：照抄原页的 `<head>`、顶栏、页尾，正文放原页 `<h1 id="english">` 到英文「更新记录」结束那一段；`<html lang="en">`，`canonical` 写自己的地址。
- 原页删掉那一段，只留一行：`<h2 id="english" lang="en"><a href="/privacy-en">Read this in English</a></h2>`，条款页写 `/terms-en`。`#english` 这个锚点要留着，外面可能有人链着。
- 目录里的 `<a href="#english" lang="en">English</a>` 改链到新页；`site/public/sitemap.xml` 加两条。
- App Store 后台填的隐私、条款网址不用换。

**15. 通信地址（r34-4，要创始人定）。** 仓库里没有核过的地址、电话，按 D-0038 第 11 条不写。创始人给了原文，就加在 `WebWelcome.tsx` 733 行「注册地」下面：`<div><dt>通信地址</dt><dd>（原文）</dd></div>`。

**16. 登录、取消订阅的路径（App 右上角「登录」换成「我的」）。** 账号现在在「我的」第一行，点进去才是「我的账号」。`site/public/` 里跟着改：

- `support.html` 218 行：「网页上买的，在「我的账号」里点」→「网页上买的，在右上角「我的」›「我的账号」里点」
- `support.html` 227 行：「网页订阅黄历，打开「我的账号」。」→「网页订阅黄历，点右上角「我的」，再点最上面的账号。」
- `terms.html` 229 行：「问卦•黄历在「我的账号」里」→「问卦•黄历在右上角「我的」›「我的账号」里」
- `privacy.html` 264 行：「在黄历的「我的账号」里点「删除账号」」→「在黄历右上角「我的」›「我的账号」里点「删除账号」」；英文 340 行 `in the Almanac’s “我的账号” (My account)` → `in the Almanac under “我的” (Me) › “我的账号” (My account)`。[R11-yinsi-zhengce.md](R11-yinsi-zhengce.md) 里同一段的新稿也照这样改。
- 英文：`support.html` 248 行 `go to <b>My account</b> in Almanac`、262 行 `in My account`，`terms.html` 315 行 `under My account in the Almanac`，前面都补上 `“我的” (Me) ›`。

## 改完看哪里

1. 首页 402 宽、1440 宽，浅色、深色各看一遍，点一次月亮，手机图要跟着换。
2. 点「选个日子」，到的是「选日子」，不是「今日」。
3. 两张产品卡的按钮在一条线上；「问卦•黄历」的点和 App 顶栏一样大。
4. `/privacy#almanac`、`/privacy#english`、`/terms#almanac`、`/terms#refund` 四个旧链接都还能落到对应的地方。
