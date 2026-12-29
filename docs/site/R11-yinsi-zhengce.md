# 隐私政策改稿：存到账号（D-0041）

> **2026-12-29 已上线**（创始人同意；官网 [PR #26](https://github.com/turnupmason/Wengua_Meihua/pull/26)，合并提交 f30a2491）。上线稿比下面多：设备上另有人情账、每天顺不顺、「今天和 TA」；加「提醒、手机日历、罗盘和反馈」一节。以官网 `site/public/privacy.html` 为准；它和 `apps/mobile/public/legal/privacy.html` 必须一字不差，改要两份一起改。下面是当时的草稿，留作记录。

给官网仓库 `turnupmason/Wengua_Meihua` 的 `site/public/privacy.html` 用，中英文各一份，照原页的段落顺序。**这里只是草稿，没有推到官网仓库；推上去要创始人点头。**

- 次序：这份先上线 → 再把黄历 Worker 的 `KEEP_ON` 改成 `"1"`（docs/RELEASE.md R12）。没上线之前服务器不接、页面不显示开关。
- 顺带补上原页没写的几样：定好的日子、家里的日子、提醒、问过的事、我的梦也存在设备上。这几样已经在用，不开「存到账号」也该写。
- `〔日期〕` 换成实际上线那天。

## 一、改哪几段（中文）

| 位置 | 怎么改 |
|---|---|
| 页首「最近更新」 | 改成 `最近更新　〔日期〕` |
| 第四条 Cloudflare 一项 | 整项替换（下 1） |
| 第六条第一段最后一句 | 「和本应用不同，黄历不在服务器上保存你的查询记录。」后面加一句（下 2） |
| 第六条「本机保存的完整资料」第一段、清单、末段 | 替换（下 3） |
| 第六条「发给服务器推算的内容」之后 | 新加一节「自己打开才有：存到账号」（下 4） |
| 第六条「删除账号」 | 替换（下 5） |
| 第七条 | 替换第二、三句（下 6） |
| 更新记录 | 末尾加一句（下 7） |

**1 第四条 Cloudflare**

> Cloudflare：网站 wengualabs.com、断语服务与黄历服务的托管；为传送网页和结果，会经手你的 IP 地址与请求，不另作他用。你在「问卦•黄历」里打开「存到账号」的，那份资料也存在 Cloudflare 上（见第六条）。

**2 第六条第一段末尾加**

> 只有你自己登录后打开「存到账号」，才会把下面写明的资料存一份到服务器；默认不打开。

**3 本机保存的完整资料**

第一段：

> 下列资料的完整记录保存在当前设备的浏览器或 App 里，默认只在这台设备上，换设备或换浏览器不会自己带过去。你可以在「设置 → 存一份资料」里存成一个文件自己带走，也可以登录后打开「存到账号」。查询时会按需要发送部分条件，主动分享的内容也可能包含家人资料，详见下文。

清单里「我家」「日课单」两项不变，在它们后面加一项，并把「起名收藏」一项照旧：

> 定好的日子和你给它起的叫法、准备的事打的勾、办完怎么答的、家里的日子（家人的生日、忌日、纪念日）、提醒怎么设的、问过的事和当时的结果、解过的梦。

末段后面加：

> 在 iPhone、iPad 的 Safari 里，如果一段时间没来过本站（苹果的规定是七天），Safari 可能会清掉网页存在设备上的资料。加到主屏幕的不受这条影响。

**4 新加的一节，标题「自己打开才有：存到账号」**

> 登录后，你可以在「存一份资料」里打开「存到账号」，把资料存一份到我们的服务器，换手机、换浏览器登录就能接着用。这个开关默认关着，要你自己打开，不收费。
>
> 存的内容分两项，你可以分别勾选：
>
> - 第一项：「我家」（家里人的生日、出生时刻、出生地时区和称呼，孩子和长辈，房子等处所的名字和朝向）、定好的日子（连同准备的事打的勾、办完怎么答的）、家里的日子、提醒怎么设的、起名收藏。
> - 第二项：问过的事和我的梦。
>
> 永远不存的：日课单和客户的资料（名字里带「客户」的那套「我家」也不存），过世的人的生日和坟的朝向，家里有没有孕妇，拜哪几位神，字号、深浅色这类设备设置，以及涉及看病、受伤、轻生的提问。
>
> 这份资料存在 Cloudflare 的机房，机房位置由 Cloudflare 安排，可能不在你所在的国家或地区。它按账号分开存放，传送和存放都加密，只用来还给你本人，不做分析，不用于广告，也不提供给第三方。为了能还给你，我们的服务器读得出这份资料，所以这不是只有你自己能解开的端到端加密。
>
> 几台设备都打开的，资料会合在一起：同一项以后改的为准，删掉的在各台设备上一起删掉。为此，删掉的那一项会留一个不带内容的记号，但记号里仍有这一项的编号（例如日期、称呼），最多留约 180 天。
>
> 随时可以关掉。关掉时会问你账号里的那份要不要一起删；选删除，马上就取不到了。Cloudflare 为防故障保留的历史备份最多再留 30 天，到期自动清除，这期间我们不会拿它来恢复你已经删掉的资料。注销账号会一起删除这份资料。连续一年没有任何设备来存取过，也会自动删除。
>
> 退出登录时，会问你这台设备上的资料留着还是清掉。

**5 第六条「删除账号」**

> 在黄历的「我的账号」里点「删除账号」，与第五条相同：问卦账号及我们服务器上与之相关的记录一并删除，存到账号的黄历资料也一起删，梅花易数与黄历同时生效。开着的订阅请先在「管理订阅」里取消。设备上的资料按上面的方法另行清除。
>
> 如果你是在「问卦•梅花易数」里删除账号，存到账号的黄历资料会在随后几天内自动删除。

（最后一句要先配好 `SUPABASE_SERVICE_ROLE_KEY`，见 docs/RELEASE.md R12；没配的话改成「最迟一年内自动删除，想马上删，请先在黄历里删」。）

**6 第七条**

> 家长在「问卦•黄历」的「我家」里填写孩子的名字、生日等，完整记录默认只保存在家长自己的设备上；家长自己打开「存到账号」的，也会存一份在家长的账号里，随时可以删除。

**7 更新记录**

> 〔日期〕加「存到账号」一节，补写设备上保存的几样资料。

## 二、改哪几段（英文）

**1 Section 4, Cloudflare**

> Cloudflare: hosting for wengualabs.com, the reading service and the Almanac service; it handles your IP address and requests only to deliver pages and results. If you turn on “存到账号” (Save to account) in Wengua Almanac, that copy is also stored on Cloudflare (see section 6).

**2 Section 6, end of the first paragraph**

> Only if you sign in and turn on “存到账号” (Save to account) yourself is a copy of the records described below kept on our server. It is off by default.

**3 Complete records stored on your device**

First paragraph:

> The complete records listed below are kept in this browser or app. By default they stay on this device only and do not move to another device or browser by themselves. You can save them to a file under 设置 → 存一份资料 (Settings → Save a copy), or sign in and turn on “存到账号” (Save to account). We explain below which details are sent for calculations and which may appear in content you choose to share.

Add to the list:

> Dates you have settled on and the names you gave them, the preparations you ticked off, how you said it went, family dates (birthdays, memorial days, anniversaries), your reminder settings, questions you have asked with their results, and dreams you have looked up.

Add after the last paragraph:

> In Safari on iPhone and iPad, if you have not visited this site for a while (Apple’s rule is seven days), Safari may delete what the site has stored on the device. Sites added to the Home Screen are not affected by this rule.

**4 New subsection: “Only if you turn it on: Save to account”**

> When signed in, you can turn on “存到账号” (Save to account) under 存一份资料 (Save a copy) to keep a copy on our server, so that you can carry on from another phone or browser. It is off by default, you have to turn it on yourself, and it is free.
>
> There are two parts, which you choose separately:
>
> - Part one: My family (birth dates, birth times, birthplace time zones and how you call family members; children and elders; names and facing directions of your home and other places), dates you have settled on (with the preparations you ticked off and how you said it went), family dates, reminder settings and saved baby names.
> - Part two: questions you have asked, and your dreams.
>
> We never store the following there: practitioner commissions and client details (including any “My family” set with 客户, “client”, in its name); a deceased person’s birth date and the grave’s facing direction; whether someone in the family is pregnant; which deities you follow; device settings such as text size and colours; and questions about illness, injury or self-harm.
>
> This copy is kept in Cloudflare’s data centres. Cloudflare decides the location, which may be outside your country or region. It is stored separately for each account and is encrypted in transit and at rest. We use it only to return it to you. We do not analyse it, use it for advertising or provide it to third parties. Our server has to be able to read the copy in order to return it, so this is not end-to-end encryption that only you can unlock.
>
> If you turn it on for several devices, their records are combined: the latest change to an item wins, and an item you delete is deleted on every device. To make that work, a deleted item leaves a marker without its content for up to about 180 days; the marker still contains the item’s key (for example a date or a family name you use).
>
> You can turn it off at any time. We then ask whether to delete the copy in your account as well; if you choose to delete it, it can no longer be retrieved. Cloudflare’s disaster-recovery history is kept for up to 30 more days and then expires; we will not use it to bring back what you deleted. Deleting your account deletes this copy too. If no device has used the copy for a year, it is deleted automatically.
>
> When you sign out, we ask whether to keep or clear the records on that device.

**5 Deleting your account**

> “删除账号” (delete account) in the Almanac’s “我的账号” (My account) works as in section 5: your Wengua account and the records kept with it on our server are deleted, including the Almanac copy saved to your account, for both Meihua and the Almanac. Cancel any running subscription under “管理订阅” first. Data on your device is cleared as described above.
>
> If you delete your account in Wengua Meihua instead, the Almanac copy is deleted automatically within the following days.

**6 Section 7**

> A child’s name, birth date and similar details that a parent enters under “My family” in Wengua Almanac are kept on the parent’s own device by default. If the parent turns on “存到账号” (Save to account), a copy is also kept in the parent’s account and can be deleted at any time.

**7 Update history**

> 〔date〕: added “Save to account” and listed further records kept on the device.

## 三、「只存在这台设备」这类话

App 里能随开关变的，都改成一处出：`apps/huangli/src/services/stays.ts` 的 `stays()`。没打开「存到账号」的人看到的和以前一样；这台设备上打开了的，自动换成「存在这台设备上，你的账号里也有一份」。所以总开关放出来时，App 里不用再改字。

| 在哪 | 现在的话 | 放开关以后 |
|---|---|---|
| `JiaCard.tsx` 三处、`BenmingTool`、`DonggongTool`、`Tools.tsx`（做坐向等） | 生日只存在这台设备上…… | 已接 `stays('home')` |
| `toolKit.tsx` 存进「我家」以后 | 已存进「我家」，只存在这台设备上 | 已接 |
| `JiaCard.tsx` 换手机 | 「我家」不会随账号同步 | 已接，并指到「存一份资料」 |
| `AccountSheet.tsx` 登录单底下 | 「我家」和日课单只存在这台设备上 | 已接；日课单一句不变（永远只在设备上） |
| `HehunTool.tsx` | 生日只在这台设备上计算，不发给服务器 | 已接：打开了的只说「合婚只在这台设备上算」 |
| `QimingTool.tsx` 两处 | 只存在这台设备上；姓名和生日都不上传 | 已接 |
| `XiaoliurenTool.tsx` | 写下来会记在这台设备上 | 已接 `own` |
| 我的梦（`Tools.tsx`） | 只存在这台设备上，回来看不算次数 | 已接 `stays('own')`；解梦介绍里那半句去掉了 |
| 家里的日子（`FamilyDays.tsx`） | 只存在这台设备上，记多少个都行 | 已接 `stays('home')`；另一处「存在你自己的这台设备上，每年替你换成公历」两种情形都对，不变 |
| 今天对你（`ForMe.tsx`） | 生日只存在这台设备上，不上传 | 已接，后半句改成「这里不发给服务器」 |
| `PickView.tsx` 过世的人的生日、坟 | 生日只存在这台设备上 | 不变：这两样不进账号 |
| `eventSearch.ts` 只有这几天能办 | 只存在这台设备上 | 不变：不进账号 |
| 介绍页 `site/huangli/index.html` 906 行 | 「我家」和日课单的完整资料保存在当前设备。 | 「我家」的完整资料默认只在当前设备；登录后可以自己打开「存到账号」存一份，随时能删。日课单只在当前设备。 |
| 介绍页 710 行（日课单委托资料） | 完整的委托资料保存在你自己的设备上 | 不变 |
| `docs/ios/APP_STORE.md` 40 行 | 完整生日只存在你的手机上。 | 完整生日默认只存在你的手机上；想换手机接着用，登录后自己打开「存到账号」。 |
| `docs/ios/APP_STORE.md` 90 行、`docs/ios/store-shots.cjs` 42 行（第 4 张截图） | 完整生日只存在你的手机上 | 完整生日默认只存在你的手机上 |
