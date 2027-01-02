# 网页版微信登录、微信和支付宝付款：方案（2026-12-29）

**创始人 2026-12-29 已选：付款走甲（先问 Stripe），微信登录现在写。** 见 [D-0049](../decisions/0049-web-wechat-login.md)。以下是选之前的原文。

只查了官方文档和现有代码，没有写功能代码，没有动任何后台。下面的官方页面都是 2026-12-29 打开看的。

## 先看这三条

1. **付款有拦路的规定。** 微信支付和支付宝都把「迷信服务（如风水、算命、塔罗占卜）」列为**禁止**类目 [1][2]。黄历择日算不算，条文没写；但网站上有小六壬、罗盘、解梦、合婚，同一个 Stripe 账户还可能在收梅花易数的款，被划进去的可能不小。通过 Stripe 收也一样要守，支付宝可以随时让 Stripe 停掉 [1]。
2. **就算准用，也不能自动续费、不能试用 7 天。** 只能「一次买一个月或一年」[3][4]。
3. **大陆 iPhone 用户已经能用微信、支付宝付。** 苹果把两样都列为大陆 Apple 账户的付款方式 [5]，走苹果内购，自动续费和 7 天试用照旧。App 1.0 在大陆上架就有，会员跟着账号走，登录同一个账号，网页版也能用。

## 一、微信扫码登录

| | |
|---|---|
| 创始人办什么 | 微信开放平台（与移动应用**同一个账号**）→ 管理中心 → 网站应用 → 创建；交官网、《网站信息登记表》（海外公司没有公章，可以手写签名 [6]）；申请「微信登录」；授权回调域填 `wengualabs.com`（只能填一个，每月最多改 5 次 [7]） |
| 认得出同一个人吗 | 能。同一个开放平台账号下，同一个人的 unionid 相同 [8]。服务器现在就按 unionid 找账号，App 和网页会是同一个账号、同一份会员 |
| 费用 | 创建应用的收费没查到官方说明；开发者认证 99 美元已经交过（本项目 2026-12 记录） |
| 多久 | 官方没写天数。移动应用当时提示 1–7 个工作日 |
| 最大的不确定 | **备案。** 审核规范要求官网有「网站备案信息」、登记表的备案号写成「粤ICP备…号」[6]，同一份规范又收海外公司的登记表。wengualabs.com 没有备案记录，能不能过，文档没说，只能问微信客服或直接提交 |
| 用起来的限制 | 只适合电脑：官方写的是在 PC 端打开 [8]。手机浏览器里的人扫不了自己屏幕上的码；在微信里打开网页要直接登录，得另有「已认证的服务号」[9]，这次不含。手机上照旧用 Apple、Google、邮箱 |

代码改动小：网页加一个按钮跳去微信，服务器沿用 `server/wechat.ts`，多认一组网站应用的编号和密钥（`WECHAT_WEB_APP_ID`、`WECHAT_WEB_APP_SECRET`）。没填编号时按钮不出现，所以可以先写好等审核。

## 二、付款

| | 自动续费 | 7 天试用 | 要不要审批 | 手机上 |
|---|---|---|---|---|
| RevenueCat 网页付款（现在用的） | **不支持这两种**，只有银行卡、Apple Pay、Google Pay [10]；改接 Stripe Billing 也不支持要跳转去确认的付款方式 [11] | — | — | — |
| Stripe＋支付宝 | 不行；自动续费只限邀请，还要支付宝逐个批 [3] | 不行 | 开通后要审网站 [3] | 能跳到支付宝 |
| Stripe＋微信支付 | 不行；自动续费在内测，要申请 [4] | 不行 | 开通后要审网站 [4] | 只有电脑扫码；手机网页付款在内测 [4] |

微信支付另有一条：准许的「软件服务」里写明**不含会员充值** [2]，比支付宝更难过。

### 三种走法

**甲（建议）：网页先不接，先问清楚。** 大陆 iPhone 用户在 App 里开通。同时创始人把下面那封信发给 Stripe 客服，得到书面答复再定乙。不花钱，不写代码。缺口：大陆的安卓和只用电脑的人，还是只能用银行卡。

**乙：Stripe 书面说可以，再做「一次买一段」。**
- **创始人办**：Stripe 后台 → 付款方式里打开支付宝（准用的话再开微信支付）；建一把只管收款和退款的受限密钥；设一个付款通知地址。密钥自己放进 Worker：`STRIPE_SECRET_KEY`、`STRIPE_WEBHOOK_SECRET`。
- **费用**：每笔 2.9%＋0.30 美元，要换汇再加 1% [12]。照现价，月付约 0.47–0.53 美元，年付约 1.17–1.47 美元。没有查到开通费。
- **到账**：付完 Stripe 通知我们的服务器，服务器在 RevenueCat 给这个账号开黄历会员到某一天 [13]。现有的查会员代码、网页和 App 都不用改。没到期又买的，从原到期日往后加。正在自动续费的人不给买，免得付两份。
- **到期**：不自动扣。会员页写明「到某月某日，不自动续费」；快到期时沿用现有的「到期前提醒我（加到日历）」，网页里再提醒一句。微信登录的人没有邮箱，不能靠发信。
- **试用**：没有。页面要写清「这种付法不含 7 天试用」。
- **退款**：创始人在 Stripe 后台点退，原路回；支付宝 90 天内、微信 180 天内 [3][4]，手续费不退 [14]。服务器收到退款通知，收回这一笔的会员天数。
- **价格**：可以仍按 5.99、29.99 美元，付款时对方看到人民币 [3][4]。要不要定人民币整数价由创始人定。
- **上线前**：使用条款、隐私政策（在 Wengua_Meihua 仓库）要加上这两种付款方式。

**丙：不问，直接打开。** 不建议。条款已经写明禁止的类目，被认定后可以立刻停用，买了会员的人要逐个退；也不能把业务说成别的来过审。

直接找微信支付、支付宝办境外商户解决不了问题：微信支付那份规定适用于所有境外商户 [2]。

## 三、请创始人选

1. **付款**：甲（先问，建议）、乙、丙。
2. **微信登录**：现在写好代码、同时去建网站应用（建议），或者等微信审核过了再写。

不管怎么选，都不动 iPhone App，也不影响送审。

## 四、给 Stripe 的信（创始人自己发）

发到 https://support.stripe.com/contact ，要对方**书面**答复：

> We are a US LLC selling a subscription to a Chinese almanac website, https://wengualabs.com/huangli/. Customers look up auspicious dates for weddings, moving and similar events, with citations from historical almanac books. The site also includes traditional divination and culture tools: Xiao Liu Ren, a feng shui compass, dream interpretation, name suggestions and marriage compatibility. Our company also sells a separate I Ching (Plum Blossom) app.
>
> We would like to accept Alipay and WeChat Pay for one-time purchases of 1 month or 1 year of access. Both providers prohibit "superstition services (e.g. Feng Shui, fortune-telling or tarot divination services)". WeChat Pay also excludes membership top-ups.
>
> 1. Is our business eligible for Alipay? For WeChat Pay?
> 2. If the almanac alone is eligible but the divination tools are not, what would we need to separate?
> 3. Would enabling these methods put our existing card payments at risk?
>
> Please confirm in writing before we enable anything.

## 出处

1. 支付宝条款第 5、7 条：https://stripe.com/legal/alipay
2. 微信支付使用规则，第 1 节第 9 类、第 2 节 A 部分第 63 类：https://pay.weixin.qq.com/index.php/public/wechatpay_en/proper_rule
3. Stripe 支付宝：https://docs.stripe.com/payments/alipay
4. Stripe 微信支付：https://docs.stripe.com/payments/wechat-pay
5. 苹果，各地可用的付款方式：https://support.apple.com/zh-cn/111741
6. 微信开放平台，网站应用审核规范第四、八节：https://developers.weixin.qq.com/doc/oplatform/Website_App/operation.html
7. 微信，域名管理第 4.1 节：https://developers.weixin.qq.com/doc/oplatform/developers/basic_func/domain.html
8. 微信，网站应用登录：https://developers.weixin.qq.com/doc/oplatform/Website_App/WeChat_Login/Wechat_Login.html ；unionid：同目录 `Authorized_Interface_Calling_UnionID.html`
9. 微信，微信内网页授权：https://developers.weixin.qq.com/doc/oplatform/developers/dev/auth/h5.html
10. RevenueCat 网页付款方式：https://www.revenuecat.com/docs/web/web-billing/payment-methods
11. RevenueCat 接 Stripe Billing 的限制：https://www.revenuecat.com/docs/web/integrations/stripe
12. Stripe 费率：https://stripe.com/pricing/local-payment-methods
13. RevenueCat 开通会员接口：https://www.revenuecat.com/docs/api-v1/entitlements
14. Stripe 退款：https://docs.stripe.com/refunds
