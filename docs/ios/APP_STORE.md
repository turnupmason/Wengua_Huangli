# App Store 商店页：文案、配图、给审核员的说明

> 每个方框里的字可以直接粘进 App Store Connect。改了功能、价钱、件数，先改这里，再跑 `tests/round40-18.test.ts`（字数、例子、数字对不上会红）。
> 上传、提交审核由创始人本人做。这里没有上传过任何东西。

## 定下来的（D-0047 第 170 条；创始人点头以后再交）

- **名称**：问卦•黄历：八部古书选日子
- **副标题**：结婚、搬家、开业挑吉日，看宜忌吉时，写明哪部书说的
- **只上 iPhone**：首版不上 iPad。以后要上，得另出一套 13 寸图，大屏也要逐屏检查。
- **配图**：十张，照下面「配图」的次序；第一张用「两本黄历打架？八部古书摊开比」。
- **图上不写「免费」**，写「不用登录，不用会员」。第 2 张画面里 App 自己的「免费试 7 天」按钮照实留着。
- **今日页的「和人、办事、花钱、出门」四格留着**，给审核员的说明里照实写。

| | 名称 | 副标题 | 好处 | 不选的原因 |
|---|---|---|---|---|
| **用这套** | 问卦•黄历：八部古书选日子 | 结婚、搬家、开业挑吉日，看宜忌吉时，写明哪部书说的 | 名称一眼看出和别的黄历哪里不一样；最常搜的结婚、搬家、开业、吉日、宜忌、吉时放进副标题；万年历、农历、老皇历、择日放关键词，三处不重复 | 副标题在搜索结果里可能只露前半句，所以最要紧的「结婚、搬家、开业挑吉日」放在最前 |
| 没用（一） | 问卦•黄历：老黄历万年历择日 | 结婚搬家开业哪天好，八部古书怎么说 | 搜「老黄历」「万年历」时名称里就有 | 名称像堆词，看不出和别人有什么不同；4.3 最怕「和别家一样」 |
| 没用（二） | 问卦•黄历：宜忌吉时有出处 | 八部择日古书对照，结婚搬家开业挑日子 | 直接说「有出处」 | 「有出处」比「八部古书」虚，数字更容易记 |

描述头三行是没点「更多」之前看得到的全部，所以三句各管一件事：听谁的、凭什么、现在能做什么。

## 简体中文

### 名称：13 字（上限 30）

```text
问卦•黄历：八部古书选日子
```

### 副标题：25 字（上限 30）

```text
结婚、搬家、开业挑吉日，看宜忌吉时，写明哪部书说的
```

### 关键词：99 字（上限 100）

```text
万年历,农历,老皇历,通书,择日,择吉,良辰,时辰,婚期,订婚,领证,嫁娶,入宅,乔迁,新居,装修,动土,安床,提车,签约,理发,满月,安葬,日历,节气,生肖,冲煞,胎神,起名,合婚,玉匣记,小组件
```

### 推广文本：83 字（上限 170）

```text
同一天，这本黄历说宜，那本说忌。问卦•黄历把八部择日古书摆在一起，写明哪部说宜、哪部说忌。点一件要办的事，当场看到这个月哪天最好。每天的宜忌不用登录就能看，没有广告。
```

### 描述：1475 字（上限 4000）

```text
同一天，这本黄历说宜，那本说忌，听谁的？
八部择日古书摆在一起比，每条写明哪部书说的。
点一件事，当场看这个月哪天最好，不用登录。

拿 2027年4月17日（周六，农历三月十一）来说：
· 搬家：《玉匣记》《协纪辨方书》《臞仙肘后神枢》《历学会通》说宜，没有一部说忌，合起来是「上吉」。
· 开业：《玉匣记》《协纪辨方书》《臞仙肘后神枢》《历学会通》说宜，《鳌头通书》说忌，合起来是「平」。
· 祭祀：《臞仙肘后神枢》说宜，《鳌头通书》说寅日不宜祭祀，《协纪辨方书》也说忌，合起来是「凶」。
同一天，办的事不同，结果就不同。所以先问你要办什么，再说哪天好。

再看 2027年4月20日搬家：《鳌头通书》《臞仙肘后神枢》《董公选择日要览》说宜，《玉匣记》《协纪辨方书》说忌。三部对两部，我们标「平」，两边的话都给你看，用不用你自己拿主意。

【哪八部书】
《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》《剋择讲义》。
前七部一起定等级，其中《诹吉便览》和《协纪辨方书》同源，合算一票；《剋择讲义》只用来再查一遍忌日。等级分五等：上吉、次吉、平、凶、大凶。

【117 件事，点一件就有答案】
结婚、订婚、领证、搬家、装修、动土、安床、开业、签约、提车、出行、理发、满月酒、安葬……月历上哪天能办，一眼看出。

【每天翻一页】
今天宜什么、忌什么，几点好，冲哪个生肖，胎神在哪，财神在哪边。先用一句大白话说这天怎么样，想细看再点开。节气、节日、农历都在。

【按你家来看】
填上家人生日和大门朝向，冲到谁，写给你看；几点办合适，也按你家来挑。完整生日默认只存在你的手机上。

【定好了，一步步提醒你】
点「就定这天」，今日页和桌面小组件就倒数「搬家还有 19 天」，还有一张要办的清单。打开提醒的，提前 7 天、前一晚、当天各说一次。

【不打开也看得到】
桌面小组件有两款：「今日黄历」和「撕历」。锁屏上也能放一条。

【发给家里人】
选好的日子存成一张图，发给爸妈、亲家、师傅，他们不装 App 也看得懂。

【日课单】
结婚、搬家、装修这样的大事，几件事的日子排在一张单上，能打印。择日师可以替客户出单。

【想知道为什么】
典籍里收了 54 部书，每部都有白话讲解。另有八字合婚、起名、文昌位、做七排期等十几样推算，先说结论，再说依据。

【不用会员就能看的】
每天的宜忌、冲煞、十二时辰和月历；每件事这个月哪天最好；每部典籍的白话讲解；神诞、古书论日、宿曜、做七排期，天天能用；其余每样推算可试 1 次。

【要会员的】
整个月每一天的吉凶和理由、每部书怎么说、办事的好时辰、按你家细算、日课单定稿、典籍其余篇目、推算不限次。

【会员怎么收费】
月度会员 5.99 美元 / 月，年度会员 29.99 美元 / 年，都是自动续期的订阅，费用从你的 Apple 账户扣。
符合条件的账号可先免费试用 7 天，每个账号限一次，第 8 天起扣款；试用结束前至少 24 小时取消，不收钱。
不想续的，到期前至少 24 小时取消：iPhone「设置」› 你的名字 ›「订阅」。
没有广告，也不推送新闻。

使用条款：https://wengualabs.com/terms#almanac
隐私政策：https://wengualabs.com/privacy#almanac
有问题写信：support@wengualabs.com

择日是传统民俗文化，结论供参考，不能替代医疗、法律等专业意见。
```

### 这一版的新东西：122 字（上限 4000）

```text
第一版。
· 117 件事，点一件，先看这个月哪天最好。
· 八部择日古书怎么说，摊开给你看。
· 桌面和锁屏小组件，每天零点自己翻一页。
· 简体、繁体都有，字能放大。
哪天你觉得判得不对，在那天的页面点「觉得不对，告诉我们」，我们去翻原书。
```

## 繁體中文

### 名称：13 字（上限 30）

```text
問卦•黃曆：八部古書選日子
```

### 副标题：25 字（上限 30）

```text
結婚、搬家、開業挑吉日，看宜忌吉時，寫明哪部書說的
```

### 关键词：99 字（上限 100）

```text
萬年曆,農曆,老皇曆,通書,擇日,擇吉,良辰,時辰,婚期,訂婚,領證,嫁娶,入宅,喬遷,新居,裝修,動土,安床,提車,簽約,理髮,滿月,安葬,日曆,節氣,生肖,沖煞,胎神,起名,合婚,玉匣記,小組件
```

### 推广文本：83 字（上限 170）

```text
同一天，這本黃曆說宜，那本說忌。問卦•黃曆把八部擇日古書擺在一起，寫明哪部說宜、哪部說忌。點一件要辦的事，當場看到這個月哪天最好。每天的宜忌不用登入就能看，沒有廣告。
```

### 描述：1475 字（上限 4000）

```text
同一天，這本黃曆說宜，那本說忌，聽誰的？
八部擇日古書擺在一起比，每條寫明哪部書說的。
點一件事，當場看這個月哪天最好，不用登入。

拿 2027年4月17日（週六，農曆三月十一）來說：
· 搬家：《玉匣記》《協紀辨方書》《臞仙肘後神樞》《曆學會通》說宜，沒有一部說忌，合起來是「上吉」。
· 開業：《玉匣記》《協紀辨方書》《臞仙肘後神樞》《曆學會通》說宜，《鰲頭通書》說忌，合起來是「平」。
· 祭祀：《臞仙肘後神樞》說宜，《鰲頭通書》說寅日不宜祭祀，《協紀辨方書》也說忌，合起來是「凶」。
同一天，辦的事不同，結果就不同。所以先問你要辦什麼，再說哪天好。

再看 2027年4月20日搬家：《鰲頭通書》《臞仙肘後神樞》《董公選擇日要覽》說宜，《玉匣記》《協紀辨方書》說忌。三部對兩部，我們標「平」，兩邊的話都給你看，用不用你自己拿主意。

【哪八部書】
《玉匣記》《協紀辨方書》《諏吉便覽》《鰲頭通書》《臞仙肘後神樞》《董公選擇日要覽》《曆學會通》《剋擇講義》。
前七部一起定等級，其中《諏吉便覽》和《協紀辨方書》同源，合算一票；《剋擇講義》只用來再查一遍忌日。等級分五等：上吉、次吉、平、凶、大凶。

【117 件事，點一件就有答案】
結婚、訂婚、領證、搬家、裝修、動土、安床、開業、簽約、提車、出行、理髮、滿月酒、安葬……月曆上哪天能辦，一眼看出。

【每天翻一頁】
今天宜什麼、忌什麼，幾點好，沖哪個生肖，胎神在哪，財神在哪邊。先用一句大白話說這天怎麼樣，想細看再點開。節氣、節日、農曆都在。

【按你家來看】
填上家人生日和大門朝向，沖到誰，寫給你看；幾點辦合適，也按你家來挑。完整生日預設只存在你的手機上。

【定好了，一步步提醒你】
點「就定這天」，今日頁和桌面小組件就倒數「搬家還有 19 天」，還有一張要辦的清單。打開提醒的，提前 7 天、前一晚、當天各說一次。

【不打開也看得到】
桌面小組件有兩款：「今日黃曆」和「撕曆」。鎖屏上也能放一條。

【發給家裡人】
選好的日子存成一張圖，發給爸媽、親家、師傅，他們不裝 App 也看得懂。

【日課單】
結婚、搬家、裝修這樣的大事，幾件事的日子排在一張單上，能列印。擇日師可以替客戶出單。

【想知道為什麼】
典籍裡收了 54 部書，每部都有白話講解。另有八字合婚、起名、文昌位、做七排期等十幾樣推算，先說結論，再說依據。

【不用會員就能看的】
每天的宜忌、沖煞、十二時辰和月曆；每件事這個月哪天最好；每部典籍的白話講解；神誕、古書論日、宿曜、做七排期，天天能用；其餘每樣推算可試 1 次。

【要會員的】
整個月每一天的吉凶和理由、每部書怎麼說、辦事的好時辰、按你家細算、日課單定稿、典籍其餘篇目、推算不限次。

【會員怎麼收費】
月度會員 5.99 美元 / 月，年度會員 29.99 美元 / 年，都是自動續期的訂閱，費用從你的 Apple 帳戶扣。
符合條件的帳號可先免費試用 7 天，每個帳號限一次，第 8 天起扣款；試用結束前至少 24 小時取消，不收錢。
不想續的，到期前至少 24 小時取消：iPhone「設定」› 你的名字 ›「訂閱」。
沒有廣告，也不推送新聞。

使用條款：https://wengualabs.com/terms#almanac
隱私政策：https://wengualabs.com/privacy#almanac
有問題寫信：support@wengualabs.com

擇日是傳統民俗文化，結論供參考，不能替代醫療、法律等專業意見。
```

### 这一版的新东西：122 字（上限 4000）

```text
第一版。
· 117 件事，點一件，先看這個月哪天最好。
· 八部擇日古書怎麼說，攤開給你看。
· 桌面和鎖屏小組件，每天零點自己翻一頁。
· 簡體、繁體都有，字能放大。
哪天你覺得判得不對，在那天的頁面點「覺得不對，告訴我們」，我們去翻原書。
```

繁体由 `toFan` 转出后逐句读过，改了一处：iPhone 繁体系统里叫「設定」，不叫「設置」。

## English

### 名称：21 字（上限 30）

```text
问卦•黄历 Chinese Almanac
```

### 副标题：30 字（上限 30）

```text
Good dates, checked in 8 books
```

### 关键词：97 字（上限 100）

```text
huangli,tung shing,lunar calendar,auspicious,wedding date,moving day,zodiac,tear-off,择日,吉日,万年历,宜忌
```

### 推广文本：154 字（上限 170）

```text
One almanac says yes, another says no. See what eight classical books say, and tap an occasion for the best day this month. No sign-in. App is in Chinese.
```

### 描述：2897 字（上限 4000）

```text
One Chinese almanac says yes, another says no. Which one?
We lay eight classical date books side by side and name who says what.
Tap an occasion and see the best day this month. No sign-in.

The app is in Chinese, Simplified or Traditional.

One real day, April 17, 2027 (Saturday):
· Moving home: four books say yes, none says no. We mark it "very good".
· Opening a shop: four say yes, one says no. We mark it "fair".
· Ancestral worship: one says yes, two say no. We mark it "avoid".
Same day, different occasions, different answers. That is why the app asks what you are planning first.

THE EIGHT BOOKS
玉匣记, 协纪辨方书, 诹吉便览, 鳌头通书, 臞仙肘后神枢, 董公选择日要览, 历学会通 and 剋择讲义. The first seven set the grade (two of them share one source and count as one). The eighth is a second check for days to avoid.

117 OCCASIONS
Weddings, engagements, moving, renovation, shop openings, contracts, a new car, travel, haircuts, a baby's first month, burials and more, on a month calendar you can read at a glance.

A PAGE A DAY
What the day suits, what to leave for another day, the better hours, the zodiac sign it clashes with, the lunar date, solar terms and festivals.

FOR YOUR FAMILY
Add birthdays and the direction your front door faces. The app tells you whom a day clashes with. Full birthdays stay on your phone by default.

ONCE YOU PICK A DAY
A countdown on the Today page and on your Home Screen, a checklist for the move or the wedding, and reminders 7 days before, the night before and on the day, if you turn them on.

WIDGETS
A daily almanac, a tear-off calendar page, and a line for the Lock Screen.

SHARE AND PRINT
Save the day as a picture for your parents, or put several dates on one sheet and print it.

READ THE SOURCES
54 books in the library, each explained in plain Chinese.

WITHOUT MEMBERSHIP
Each day's page, the twelve hours, the calendar, the best day of the month for every occasion, the plain-Chinese guide to each book, and one try of most of the other tools.

WITH MEMBERSHIP
Every day of the month with reasons, what each book says, hours for your occasion, results for your family, finished date sheets, the rest of the library, and all tools without a limit.

SUBSCRIPTION
Monthly membership, US$5.99 per month. Yearly membership, US$29.99 per year. Both renew automatically and are charged to your Apple Account.
Eligible accounts can start with a 7-day free trial, once per account. Billing starts on day 8. Cancel at least 24 hours before the trial ends and you will not be charged.
To stop a renewal, cancel at least 24 hours before the period ends: iPhone Settings > your name > Subscriptions.
No ads.

Terms of use: https://wengualabs.com/terms#almanac
Privacy policy: https://wengualabs.com/privacy#almanac
Contact: support@wengualabs.com

Choosing dates is a traditional folk custom. Results are for reference and do not replace medical, legal or other professional advice.
```

### 这一版的新东西：217 字（上限 4000）

```text
First release.
· 117 occasions: tap one and see the best day this month.
· Eight classical date books, side by side.
· Home Screen and Lock Screen widgets.
· Simplified and Traditional Chinese, with larger text sizes.
```

英文栏给手机是英文系统的华人看：第四行就写明界面是中文。吉凶五等在英文里只说意思，不硬译。

头一版在 App Store Connect 里没有「这一版的新东西」这一栏，从第二次更新起才有；上面那几句先留着，也可以用在发布说明里。

## 例子怎么核对

描述里举的日子都能在 App 里查到，不填「我家」：

| 日子、事 | 说宜 | 说忌 | 合起来 |
|---|---|---|---|
| 2027-04-17 搬家入宅 | 玉匣记、协纪辨方书、臞仙肘后神枢、历学会通 | 没有 | 上吉 |
| 2027-04-17 开业开张 | 玉匣记、协纪辨方书、臞仙肘后神枢、历学会通 | 鳌头通书 | 平 |
| 2027-04-17 祭祀 | 臞仙肘后神枢 | 鳌头通书（寅日不祭祀）、协纪辨方书 | 凶 |
| 2027-04-20 搬家入宅 | 鳌头通书、臞仙肘后神枢、董公选择日要览 | 玉匣记、协纪辨方书 | 平 |

- 在 App 里看：「选日子」› 点那件事 › 翻到那个月 › 点那天 › 「每部书怎么说」（会员）。
- 用程序核：`npx vitest run tests/round40-18.test.ts`，它直接调 `server/almanac.ts` 的 `eventMonth`，逐部书比。
- 2027 年 4 月 20 日过了以后，把那一段换成后面的日子。

## 数字从哪来

| 写的 | 取自 |
|---|---|
| 117 件事 | `src/domain/almanacShared.ts` 的 `PICK_COUNT` |
| 八部书、七部定等级、同源合一票、一部复核 | 同一文件的 `RATING_BOOKS`；对外说法照 `docs/site/GUJI_USAGE.md` |
| 54 部典籍（网页 58 部，首版不列四部梦书） | `src/domain/dianjiBooks.ts`，典籍页自己也写着（古籍 45、当代著作 9，其中 6 部有原文） |
| 十几样推算 | `TOOL_COUNT`；iPhone 首版没有小六壬、眼跳耳鸣占、解梦（D-0038 第 12 条）。不写死数目：各组还在加，写「十几样」不会错 |
| 5.99、29.99 美元，试用 7 天，每账号一次 | `src/domain/products.ts`、D-0017、D-0023 |
| 试用要提前至少 24 小时取消 | `products.ts` 的 `TRIAL_NOTE_APP` |
| 不用会员能看什么 | `src/ui/AccountSheet.tsx` 的 `FREE_NOTE` |
| 提前 7 天、前一晚、当天 | `src/services/remind.ts` |

两句照实收着说：

- 只写「每条写明哪部书说的」，不写「哪一卷」：多数地方只写到书名、篇名。
- 不写「每条都能看原文」：54 部里 6 部有原文，其余是白话讲解。

## 审核指南逐条看过（2026-12-24 看的苹果公开页）

- **4.3(b)**：点名说算命类已经太多，要「明显不同或更好」才收。所以名称、头三行、第一张图都讲古书对照；全文没有运势、算命、改运、灵验这些字，推算只提一句。
- **2.3.2**：要会员的，图上写「这一屏是会员功能」，描述里单列一段。
- **2.3.7**：名称、副标题、图上不写价钱；不提别的 App；不写第一、最准。
- **2.3.3**：每张图都是 App 正在用的画面，不是海报。
- **3.1.2**：订阅的名称、时长、价钱、自动续期、怎么取消、条款和隐私链接都在描述里。

## 给审核员的说明（粘进 App Review Information › Notes）

```text
Hello, and thank you for reviewing.

WHAT THIS IS
问卦•黄历 is a reference app for the traditional Chinese almanac (huangli). People use it to choose a date for a wedding, a move or a shop opening. Choosing dates is the core of the app. Two smaller parts depend on birthdays, and we want to be open about them. If a user adds a birth date, the Today page (今日) also shows whether the day clashes with the family, plus four short notes on people, errands, money and going out. Each note opens to the line of the classical book it comes from (宿曜经). The 推算 tab holds other traditional references, such as names and couple compatibility. All of it is presented as folk custom for reference. There are no daily lucky numbers or colors, no live advisers and no pay-per-reading. Search answers may mention such folk sayings, as sayings.

WHAT IS DIFFERENT (Guideline 4.3)
A usual almanac page gives one list of "good for / avoid" words without saying where it comes from. This app compares eight published date-selection books for the same day and occasion, and names the book behind each statement. To see it: tap 选日子 (second tab) > 开业开张 > go to April 2027 > tap the 17th > scroll to 每部书怎么说. Three books approve the day and one does not. The per-book comparison needs membership or the free trial.
The eight books: 玉匣记, 协纪辨方书, 诹吉便览, 鳌头通书, 臞仙肘后神枢, 董公选择日要览, 历学会通, 剋择讲义.
Sources and plain-Chinese guides are in the last tab, 典籍 (54 books).

TRY IT WITHOUT SIGNING IN
1. First tab 今日: today's page, no account needed.
2. Second tab 选日子 > 搬家入宅: the best day of the month appears at once.
3. Third tab 推算: most tools can be tried once without membership.
4. Widgets: long-press the Home Screen > add widget > search 黄历.

SUBSCRIPTION (Guidelines 3.1.1, 3.1.2)
Tap 我的 (top right) > 登录 (first row) > 不登录，开通会员或恢复购买 (subscribe or restore without signing in). The same screen opens from any 免费试 7 天 button. Two auto-renewable subscriptions in one group: monthly (huangli.member.monthly) and yearly (huangli.member.yearly), each with a 7-day free trial for eligible accounts. Price, length, renewal terms, 恢复购买 (Restore Purchases), terms and privacy links are on the same screen.

ACCOUNT
No account is needed, neither for the free features nor to subscribe (Guideline 5.1.1(v)): 开通会员 > 免费试 7 天 goes straight to the App Store purchase. Signing in is optional; it lets the membership follow the user to another device. Sign in with Apple, Google or email. An account can be deleted inside the app, from 我的账号. Restore Purchases also works without signing in.
The demo account in the sign-in fields already has membership. To use it: 我的 > 登录 > 已设过密码的账号，用密码登录.

WHY THE INTERFACE IS CHINESE ONLY
The source books are in classical Chinese and the terms have no settled English names. The intended users read Chinese. Both Simplified and Traditional are included (设置 > 字形).

DATA
Family birthdays are kept on the device by default. Notifications are off until the user turns them on. No ads, no tracking.

Contact: support@wengualabs.com
```

## 配图

十张，6.9 寸 1320×2868（iPhone 17 Pro Max），简体、繁体各一套。成品在 `docs/ios/store/`；App Store Connect 2026-12-29 起必填的是 6.1／6.3 寸（1206×2622），`docs/ios/store/6.3/` 是从原图直接出的那一套，出图脚本一起做，`缩略.jpg` 是缩到 200 像素宽的样子。苹果每种尺寸最多收十张，收 JPG、PNG，不收透明的。

| 张 | 标题 | 画面 | 会员 |
|---|---|---|---|
| 1 | 两本黄历打架？八部古书摊开比 | 4月17日开业，四部说可以、一部说不宜（规则集 1.43.0 改了《臞仙》一票，这张要重拍） | 是 |
| 2 | 要搬家？先看哪天最好 | 四月搬家，两天上吉（没开会员的样子） | |
| 3 | 订婚挑哪天？月历上一眼看出 | 六月订婚，三天好日子（规则集 1.43.0 以后是一天上吉、两天次吉，这张要重拍） | 是 |
| 4 | 填上家人生日，冲到谁写给你看 | 4月17日搬家，写着这天冲爸爸（属猴） | |
| 5 | 黄历放在桌面，每天翻一页 | 桌面上的「撕历」和「今日黄历」 | |
| 6 | 想知道为什么，54 部书讲给你听 | 典籍首页 | 白话讲解不用 |
| 7 | 日子定好以后，要办的列给你看 | 搬家已定，还有 19 天，一张清单 | |
| 8 | 发给爸妈一张图，不下载也能看 | 分享图预览 | |
| 9 | 几件事的日子，排成一张日课单 | 竖排红单 | 是 |
| 10 | 每天早上，先看一眼今天 | 今日页（深色） | |

- **次序**：头三张在搜索结果里就看得到，分别讲凭什么、马上有答案、月历好认。2026-12-22 找人试看，满屏小字的对照放第一张「看完更晕」；这回第一张标题大、画面里只看得见绿的「说可以」和红的「说不宜」，缩小了也认得。要是试看还是晕，把第 1、3 张对调。
- **为什么是 2027 年 3 月 29 日 9:41、4 月 17 日搬家**：写在 `apps/huangli/e2e/ios-store/scenes.cjs` 开头。
- **资料**：全是虚构的（甲先生、某某堂、某师傅）。
- **重拍全部，一条命令**（在 `apps/huangli` 下）：`node ../../docs/ios/store-shots.cjs shoot`。它把现在的提交推到 `ios-store/…` 分支，等 Mac 拍完，取回原图，加标题，出成品。只改标题不重拍：去掉 `shoot`。
- **iPad**：首版不上，不用出 13 寸图；工程已经改成只有 iPhone（`TARGETED_DEVICE_FAMILY = 1`）。上过 iPad 就不能撤，别改回去。

## 上架以后

- 办完事再请人评分最合适，别一打开就弹。
- 搜「2027 年 1 月搬家吉日」的人，由官网 `/huangli/zeri/` 各事项页接住。
