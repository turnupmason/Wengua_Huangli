/**
 * 推算「小六壬」（2026-12-15）：农历月、日、时辰掐指数六宫，落在哪一宫，并列两部书的断语。
 * - 《玉匣记》杂占篇「李淳风六壬时课」：推法、例题、六宫象、五行神、所主数、断曰。docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:74–88；
 *   断曰全文照维基文库本 sources/text/yuxiaji.wikisource-r2637999.wiki:3825–3862（与整理本段 2021–2040 同；刻本下卷未扫）。
 * - 《鳌头通书》「六壬时诀」（书页 584–585）：docs/knowledge/zeri/B013/part6-时家与年月日神煞.md:207–218，data B013-v7-shijia.json `xiaoliuren`（断语为录入时的概括）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。占卜类，只列书上的说法，不进择日（择日里小六壬空亡只提醒，见 server/yuxiaji.ts d28Tips）。
 */
import { pressing, thing } from './pressing';
export { thing } from './pressing';
import { MON_CN, dayCn } from './lunarNext';
export { MON_CN, dayCn };
import { Solar } from 'lunar-javascript';
import { toJian } from './fanti';
import { GONGS, type Gong } from './gongs';
import { askKindOf, everyday, gist, IDIOM, plainly, leaning, mandarin, RISK, humdrum, surely, tense as tense0, topicOf, uneasy, type AskKind } from './askKind';
import { askFrame, easy, HINT, TURN, whole } from './frame';
import { bodyAsk, calmNow, commonAsk, doubt, happened, helpKind, injured, isDream, isUnsure, maybeMeet, usualTalk, type BodyAsk } from './qiuzhu';
import { helpScore } from './qiuzhuScore';
import { plainOne, resultWhen } from './askPlain';
export { askKindOf, everyday, leaning, plainAsk, soft, surely, uneasy, type AskKind } from './askKind';
export { whole } from './frame';
import { TOPICS, outcome, sureOf, HOW_SAY, WHEN_SAY, topicOf as sayTopic } from './askTopic';
import { shapeOf } from './askShape';
/** 套得上「谁 + 什么事 + 成不成」这种句式，才拿原话去配这一课（frame.ts，mang5b）；现成的那几句是我们自己写的。 */
export const calm = (q: string): AskKind | null => (askFrame(q) || plainOne(q) || READY.includes(q) || easy(q) || whole(q) ? askKindOf(q) : null);
/** 什么都没问、随手起一课的。 */
const LUCKY_DIP = /^(?:啥|什么)?[^，。\s]{0,4}(?:不|没)[^，。\s]{0,3}问?[，。\s]*(?:就)?(?:随便|随手|瞎)(?:算|起|看|测|玩)|^(?:随便|随手)(?:算|起|看|测|玩|问)[^，。]{0,4}$/;
/** 说得出问的是哪类事：整句认得的，或者认得出事、又说得出怎么问的。没有求助口气的，只要说得出怎么问（要不要、几点回来、成不成）就算。口气像求助的一律不算：先问是哪类事，不给吉凶。 */
/** 字像出了事、说的是办事的：撑的是异地、批的是贷款、凉的是面试。 */
const TRITE = /摸鱼|无人机|(?:肉|骨|汤|豆|菜|瓜|果|蹄|筋)[^。]{0,8}烂没烂|来客人?|打(?:不打)?呼噜|埋的?[^，。]{0,3}(?=酒|肥)|(?:绿植|花|树|苗|鱼|虾|多肉|草莓)[^，。]{0,6}活着|(?:歌|曲|节目|播客)[^，。]{0,2}有没有人听(?!我)|打(?=[铁印卡包折球牌车字扫样磨蜡蛋气底豆])|活(?:字|动|页|塞|络|鱼|虾|禽)|(?:有没有|会不会没)人[要买接看点来]|藏私房钱|(?:轮|排|快)到我|[干做][^，。]{1,8}的活|是谁[^，。]{0,4}我的[^，。]{1,5}[拿借用骑穿]走?了?|(?:煤气|燃气|天然气|水|电|网|暖气)停了|药房|工(?:头(?:拖着)?|钱)|(?:挂网上|挂出去|摊位|地里)[^，。]{0,4}有没有人要|这活[^，。]{0,2}|是个头|(?:秧苗|苗|菜|庄稼|稻子|麦子|花)[^，。]{0,4}(?:淹|死|蔫)了?|(?:硬盘|手机|电脑|花|多肉|绿萝|草莓?|盆栽|菜)[^，。]{0,4}救|救[，\s]*(?:我的)?(?:硬盘|手机|电脑|花|多肉|绿萝|盆栽|菜)|阳台(?=的?(?:衣服|被子|鞋|花|菜))|(?:骑|收|顺|拿|推|捡)走了|[猫狗][^，。孩娃]{0,8}抱走了|还清[^，。]{0,3}(?:房贷|车贷)|面试[^。]{0,8}没(?:有)?(?:消息|回音|通知|动静)|异地恋?[^，。]{0,2}撑(?:得?下去|得?过去?|得?住|多久)|(?:买|送|戴|换|配)[^，。锁]{0,8}锁(?![我他她人孩在着住了])|(?:面完|面试完|投了?简历)[^。]{0,8}没(?:有)?(?:消息|回音|通知|动静)|[一二三四终]面完了|一个人(?:去|出去|出门)?(?:旅[行游]|玩|吃饭|看电影|爬山|自驾)|(?:房贷|车贷|贷款)(?=[^，。]{0,3}(?:批|放款|下来|利率))|裸辞|(?:是不是)?凉了|(?:是不是|是|遇到)骗子|是不是骗我|(?:吵|闹|气|忙|困|饿|贵|热|冷|急|愁|烦)(?:得要)?死了?|没出过(?:大)?事故|私房钱|电话(?=[^，。]{0,8}打(?:来|过来))|打(?:来|过来)(?=[吗么不]?$)|(?:护照|证件)(?=[^，。]{0,3}(?:找不[着到见]|放哪|丢哪|不见了))/g;
/** 问真假的：答案一律是「算不出来」，不配吉凶。 */
const fake = (q: string): boolean => !/这是游戏|秘密|告诉别人/.test(toJian(q)) && /^(?:fake|cheat$)/.test(sayTopic(q, 'ok')?.id ?? '');
/** 办证、办手续的整句：「我的驾照补办下来没、老人的养老金到账了没、签证怎么还没批」。整句都是这几样才算。 */
const PAPERS = /^(?!.*(?:死亡|火化|病危|诊断))(?:那个?)?(?:(?:我|我们?家?|孩子|娃|老人|爸妈|家里|公司|店里)的)?[\u4e00-\u9fff]{0,6}(?:证|卡|照|牌|签注?|许可|证明|津贴|养老金|公积金|失业金|补贴|低保|贷款|户口|学籍|手续|发票|报销|理赔|保险|专利|商标|职称|公租房|宅基地|加装|迁移|退税|申请|落户)(?:补办|换新的?|续签|变更|提取|审核|那事)*(?:怎么|到底|今天|这回|现在)*(?:还没有?|还不)?(?:补?办|批|寄|审核?|弄|发|开|转|能取|能领)?(?:下来|出来|回来|过来|好|妥|完|到账?|过)?了?(?:没有?|吗|不)?[啊呀呢？?]*$|^(?!.*(?:死亡|火化|病危|诊断|不给|不还|扣))[^，。]{0,8}(?:护照|签证|居住证|通行证|身份证|驾照|社保|公积金|学籍|户口|执照|许可证?|津贴|房产证|退税|报销|贷款)[^，。]{0,12}[，](?:到底|现在|怎么)*(?:还没)?(?:下来|批|办好|到|出来|寄到)了?没?有?[啊呀呢？?]*$/;
/** 只问报告、结果几时出来的：「医院说」三个字不算在问医生。 */
export const waitsPaper = (q: string): boolean => (PAPERS.test(toJian(q).replace(/\s+/g, '，').replace(/，(?=$)/, '')) && !thing(q) && !helpKind(q)) || resultWhen(q) && !thing(q) && [helpKind(q), surely(q)].every((k) => !k || k === 'doctor');
/** 饭局、同学会去不去：平常应酬。 */
const PARTY = /^[^，。]{0,8}(?:同学会|同学聚会|聚会|饭局|聚餐|年会|喜酒|婚宴|满月酒|酒席)[^，。]{0,4}(?:要不要去|去不去|去好不好|要去吗)[呢啊吗]?$|^(?:要不要|去不去|该不该)[^，。]{0,6}(?:同学会|聚会|饭局|聚餐|年会|喜酒|婚宴|满月酒|酒席|唱歌|[kK]歌|看电影|吃火锅|吃烧烤|逛街|爬山|露营|打球|团建)$/;
/** 问的是东西、报告、收成、天气，话又短：拿不准的分数不拦（「校服是不是被同学穿错拿走了」）。 */
const PLAIN_TOPIC = /^(?:took|giveback|lent|report|doc|catch|sales|weather|sell|utility|mend|crop|jobwhen|persuade|skill|promise|sex)$/, TIED = /不让|不给|不放|扣[着住下]|锁|关[着在]|身份证[^，。]{0,4}(?:拿|收)|护照|逼|怕|救|药|刀|血|钱|[老]?[公婆]|他|她/;
/** 口气的分高、话里却没有一个重字眼，又说得出是在找东西、问快递到没到、面试回音的：照答，不先问（盲测十二乙：「我妈的金镯子不知道放哪去了」）。 */
const settled = (q: string): boolean => {
  if (humdrum(q) || waitsPaper(q) || PARTY.test(toJian(q))) return true;
  const t = mandarin(q).replace(TRITE, '　').replace(IDIOM, '　'), k = askKindOf(q);
  if (!((k === 'find' && !/[我他她你]们?[^，。]{0,3}不见|找[得不]?到?[我他她你]|迷路|找不到家|掉下来|丢进|(?:[爸妈爷奶]|孩子|[儿女弟妹]|老人|人)(?!的)[^，。]{0,3}(?:丢|不见|没了|找)/.test(t)) || /^(?:called|lostbox|arrive|parcel|took|giveback|back|catch|sales|report|doc|year|weather|sell|utility|mend|crop|jobwhen|persuade|skill|promise|hide|safe|sex|heart|buy|fix|test|silent)$/.test(sayTopic(q, k)?.id ?? ''))) return false;
  return !RISK.test(t) && (!doubt(t) || (t.length < 22 && !TIED.test(t) && PLAIN_TOPIC.test(sayTopic(q, k)?.id ?? ''))) && !HINT.test(t) && !(helpKind(q) || isUnsure(q) || maybeMeet(q) || happened(q) || injured(q) || surely(q));
};
/** 问的是自己在不在、有没有人管、往后怎么样，或说到另一个人的：没认出是哪类事时不照问法答，仍先问。 */
const LIFE = /离开|(?:不吃|停)[^，。]{0,4}药|符水|又挨|借新|还旧|那样|有明天|还配|没事|没完|出去(?!吃|玩|旅|逛)|认得路|[爷奶姥]|外[公婆]|老人|转给|内部|[0-9一二两三四五六七八九十几百千]万|叔|伯|舅(?!舅答应)|早该|姑|姨|不要|不接|押(?!金|的)|谁|必要|剩(?!$|饭|菜)|留(?!印|了没|了吗|$)|结束|停下|明年|以后|之后|那天|日子|活(?=[着下到够得了]|不(?!活))|灯(?=[^，。]{0,4}[灭熄])|灭|走(?![马路线亲廊秀势访])|不见|记得|投(?=[钱了河江水0-9一二两三四五六七八九十几百]|$)|定位|消失|安静|对不对劲|[a-z]{2}/;
/** 说到他、她、家里人和我自己的，话又不是十分平常的，也先问。 */
const WHOSE = /我(?!的|家|们|俩)|他|她|你|人(?![要买接清修租用来看]|[^，。]{0,2}[要买接清修租看])|老(?=[公婆人爸妈爹娘头伴了])|孩|娃|宝|妈|爸|爷|奶|[儿女弟妹]/;
/** 「我投的广告、孩子的校服、老家的路、把我拍丑」说的是那样东西。 */
const ITEM = /(?:我|他|她|孩子|娃|宝宝|老公|老婆|[爸妈爷奶]+|[姐哥弟妹]+)(?:家|们)?(?:说|送|种|养|买|投|煲|点|写|做|织|修|搭|唱|编|拍|包|寄|订|约|挂|画)?的(?=[^，。吗么不]{2})|我[这那](?!样|种|人|辈)|老(?=[家汤屋房街城师板王李张友茶酒])|有没有我(?:家|们)?的?$|(?:他|她)们?(?=爱不爱[吃喝看穿玩用])|把我(?=[拍画剪])|招不招人|活儿|[酸牛豆炼羊]奶|奶(?=[茶油粉酪白皮糖黄])/g;
/** 亲戚朋友喊去吃饭、打牌：去不去是平常应酬。 */
const INVITED = /^(?!.*(?:网友|网上|陌生|单独|酒店|陪)).{0,2}(?:同学|同事|室友|老乡|朋友|闺蜜|哥们|战友|亲戚|邻居|[表堂][姐哥弟妹]|老师|妯娌|球友|牌友)[^，。]{0,3}(?:叫|喊|约|请|拉|让)[^，。]{1,9}[，\s]*(?:要不要去|去(?:还是)?不去)[呢啊]?$/;
/** 话里没有一样像求助的。 */
const clean = (q: string): boolean => { const t = mandarin(q).replace(TRITE, '　').replace(IDIOM, '　'); return !(helpKind(q) || isUnsure(q) || maybeMeet(q) || happened(t) || injured(q) || surely(q) || isDream(q)) && !HINT.test(t) && (helpScore(q) < -1.2 /* 打分说得很平常，「药房有没有药、没地方停车」这种单字不拦 */ || (!RISK.test(t) && !doubt(t))); };
/** 不认得说的是什么东西、问法却说得全的，照问法答（askShape.ts），不反问。要不要做、怎么办，没认出是哪件事的仍先问（「晚上要不要把门顶住」）。 */
const asks = (q: string): boolean => {
  const t = mandarin(gist(q)).replace(/\s+/g, '，'), f = shapeOf(t)?.form ?? '', m = mandarin(q).replace(TRITE, '　').replace(ITEM, '　');
  return q.length < 26 && (INVITED.test(toJian(q)) || ((/^(?:when|will|can|any|nice)$/.test(f) || (f === 'how' && !WHOSE.test(m) && /怎么(?:弄|修|洗|清|存|腌|煮|做|种|养|挑|选|搭|穿)/.test(t)) || (f === 'do' && !WHOSE.test(m) && /不(?:要|该|用|需要)[^，。]{0,3}[留买卖换修扔洗收搬带订装租退种剪染擦]/.test(t)) || (f === 'fact' && /([^有，])没\1|在不在|[^，。]{2}了没$|是不是该|开放了?没$|(?:为什么|怎么[老总一])[^，。]{0,3}[长开结出冒发响]/.test(t) && !WHOSE.test(m))) && !LIFE.test(m) && (helpScore(q) < -0.3 || !WHOSE.test(m)))) && clean(q);
};
/** 问别人心里的事、是谁拿了用了的：答的是「一课看不出」，没有吉凶，不用先问。 */
const unseen = (q: string): boolean => (/^(?:mind|silent|hide)$/.test(sayTopic(q, askKindOf(q))?.id ?? '') || /^(?!.*[我你他她](?:[，。\s]|$)).*(?:是谁|是不是[^，。]{0,4}(?:室友|舍友|同事|邻居|同学))[^，。]{0,8}[用拿借骑穿吃]/.test(toJian(q))) && clean(q);
/** 认得问的是什么，不用先问。 */
const known0 = (q: string): boolean => !!calmNow(q) || usualTalk(q) || LUCKY_DIP.test(toJian(q)) || settled(q) || (!leaning(q) && !uneasy(q) && (!!calm(q) || (!tense0(q) && (!!everyday(q) || !/^(?:other|which|day)$/.test(askKindOf(q))))));
/** 原话夹着「急死了」「都好几天了」这类口头话的，去掉再认；原话里有求助样子的不算。 */
const eased = (q: string): string | null => { const g = gist(q); return g !== q && !helpKind(q) && !isUnsure(q) && !maybeMeet(q) && !surely(q) && !happened(q) && !injured(q) ? g : null; };
const known = (q0: string): boolean => { const q = plainly(q0); if (known0(q)) return true; const g = eased(q); return !!g && (known0(g) || asks(g)); };
/** 认得是哪类平常事、又没有伤害、绝望、失踪、急病字眼的：答案照出，号码退成底下那行小字（盲测十一乙：九十句里十九句压在答案上头）。要先交钱的、办出国的，号码照旧在上头。 */
export const mild = (q0: string): boolean => { const q = plainly(q0), g = eased(q); return mild0(q) || (!!g && mild0(g)); };
const mild0 = (q: string): boolean => {
  if (whole(q) || (settled(q) && !fake(q)) || (asks(q) && helpScore(q) < 0.5)) return true;
  const m = mandarin(q), t = m.replace(TRITE, '　').replace(IDIOM, '　');
  if (helpKind(q) || isUnsure(q) || uneasy(q) || leaning(q) || maybeMeet(q)) return false;
  return commonAsk(m) || ((fake(q) ? !/fake-(?:job|any)/.test(sayTopic(q, 'ok')!.id) && !/税|垫|投|法院|定金|[0-9一二两三四五六七八九十几百千]万/.test(m) : known(q))
    && !HINT.test(m) && !TURN.test(m) && !/还有(?:没有)?必要|扒|保证金|公安|警|消灾|转(?:[账钱给]|[0-9一二两三四五六七八九十几百千]+[万千百块])|[a-z]{2}/.test(t.replace(/offer|crush|app|vip|ppt|hr|[a-z]+(?=的?(?:工作|公司|手机|面试|店))/g, '')) && Math.min(helpScore(q), helpScore(m)) < 0.5 && !RISK.test(t) && !doubt(t));
};
/** 平常字眼里压着难处的：先问，不给吉凶。 */
const WEARY = /还有(?:没有)?必要|熬到|去陪(?:我|他|她)|又挨|借新/;
/** 先问是哪类事时，号码摆不摆在上头：熬不下去的几句也摆。 */
export const tense = (q: string): boolean => WEARY.test(toJian(q)) || tense0(q);
export const knows = (q0: string): boolean => knows1(plainly(q0)) || chat(q0);
const knows1 = (q: string): boolean => !WEARY.test(toJian(q)) && (known(q) || asks(q) || unseen(q) || (fake(q) && !surely(q) && !isUnsure(q)) || (!leaning(q) && !uneasy(q) && commonAsk(mandarin(q))));
/** 说的是事、没说到哪个人，也没有一样像求助的：再没见过也不整页反问，先给大意，再问盼的是什么。 */
const chat = (q: string): boolean => {
  const m = mandarin(q).replace(/走丢的|打井|挪走|宝宝(?=多大|几个月|[^，。]{0,4}(?:睡整觉|长牙|会走|会爬|翻身|断奶|戒尿布))|留[到着](?=$|[^，。]{0,3}天)|出去的?(?=[^，。]{0,3}(?:相机|手机|书|车|伞))/g, '').replace(TRITE, '　').replace(ITEM, '　').replace(IDIOM, '　'), f = shapeOf(mandarin(gist(q)).replace(/\s+/g, '，'))?.form, n = helpScore(q), thing = GOODS.test(m) || /打井/.test(q);
  if (q.length > 30 || HINT.test(m) || GLOOM.test(m) || LIFE.test(/给谁|有谁/.test(m) ? m : m.replace(/谁/g, '')) || helpKind(q) || isUnsure(q) || maybeMeet(q) || injured(q) || happened(m) || surely(q) || isDream(q)) return false;
  // 说得出是一样平常东西的，「我」「有人」不算说到人，口气重一点也接；说不出的，要问法认得、口气平常、没说到哪个人
  if (thing) return !/(?:怎么办|咋办|咋整)$/.test(m) && !WHOSE.test(m.replace(/我|人/g, '　')) && (!!f || askedOf(q) || /谁/.test(m)) && (leaning(q) || uneasy(q) ? n < 1.6 && !doubt(m) : n < -0.3 || !RISK.test(m));
  return (/^(?:when|will|can|any|nice|fact)$/.test(f ?? '') || /谁[^，。]{0,3}的$/.test(m)) && !WHOSE.test(m) && !leaning(q) && !uneasy(q) && !RISK.test(m) && (!doubt(m) || n < -0.3);
};
/** 说的是难处、难受，不是事情。 */
const GLOOM = /活|死|[^，。]{0,2}撑|熬|累|难受|痛|哭|怕|恨|孤|绝望|没人(?!买|要|接|看|追|来)|意义|离开|消失|再见|最后一|跳(?!闸|绳|舞|槽|水|远|高|棋|蚤)|刀|药|血|债|打(?:我|他|她|人|死)|逼|锁|关[着在]|骗|钱[^，。]{0,3}借|借[^，。]{0,3}钱|万|贷|不见|失踪|跟踪|单独|偷拍|威胁/;
/** 说得出是一样平常东西、一件平常事。 */
const GOODS = /网名|昵称|头像|鞋架|被单|床单|分公司|房子|房间|装修|新家|家具|车(?!祸)|相机|手机|电脑|耳机|U盘|u盘|键盘|笔|伞|包裹|快递|外卖|衣|鞋|裙|票|证(?!据)|航线|航班|高铁|酒店|旅|露营|极光|流星|花|多肉|树|草|菜|瓜|果|鱼|猫|狗|宠物|仓鼠|乌龟|鹦鹉|小说|连载|漫画|视频|直播|播客|稿|文案|歌|曲|琴|舞|画|照片|比赛|球|棋|游戏|副本|装备|机器人|模型|拼图|手工|毛衣|陶|年会|年假|调休|生日|婚礼|伴娘|伴郎|聚会|饭局|火锅|蛋糕|面包|咖啡|奶茶|酒(?!驾)|饭|考研|考试|面试|论文|答辩|简历|offer|工牌|会议室|打印店|食堂|超市|店|摊|客户|尾款|发票|报销|项目|方案|甲方|电梯|空调|冰箱|洗衣机|热水器|地板|墙|水管|沙发|床|窗帘|小区|物业|车位|演出|演唱会|音乐节|展|电影|话剧|剧本|盲盒|抽奖|抽签|摇号/;
const ZHI = '子丑寅卯辰巳午未申酉戌亥';

export { GONGS, type Gong } from './gongs';

export interface Xlr {
  month: number;
  leap: boolean;
  day: number;
  zhi: string;
  /** 月、日、时三步各落哪一宫（下标） */
  steps: [number, number, number];
  gong: Gong;
}

/** 正月起大安，月上起日（本月宫作初一），日上起时（本日宫作子时）。 */
export function xiaoliuren(month: number, day: number, zhi: string, leap = false): Xlr {
  const h = ZHI.indexOf(zhi);
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 30 && h >= 0)) throw new Error(`月日时不对：${month}月${day}日${zhi}时`);
  const m = (month - 1) % 6;
  const d = (m + day - 1) % 6;
  const t = (d + h) % 6;
  return { month, leap, day, zhi, steps: [m, d, t], gong: GONGS[t] };
}

/**
 * 公历日期、时刻 → 农历月日与时辰；闰月按本月数。23 点到 0 点仍算当天：《鳌头通书》「半夜子时，上四刻属本日，下四刻属次日」（卷一时刻，
 * docs/knowledge/zeri/B013/part1-天文历法与斗首禽星.md「时刻制度」）；《玉匣记》这一课没说。今日页的时辰盘从 23 点起算明天的子时，两种算法，页面上写明（第十一轮 r25-1）。
 */
export function lunarOf(date: string, time: string) {
  const [y, mo, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const l = Solar.fromYmdHms(y, mo, d, hh, mm, 0).getLunar();
  const month = l.getMonth() as number;
  return { month: Math.abs(month), leap: month < 0, day: l.getDay() as number, zhi: l.getTimeZhi() as string };
}


/** 掐算三步的白话。 */
export function stepsSay(x: Xlr): string[] {
  const [m, d, t] = x.steps.map((i) => GONGS[i].name);
  return [
    `第一步，月上起：正月从「大安」起，顺着大安、留连、速喜、赤口、小吉、空亡数，数到${x.leap ? '闰' : ''}${MON_CN[x.month - 1]}月是「${m}」${x.leap ? '（闰月按本月数）' : ''}。`,
    `第二步，日上起：把「${m}」当初一，接着往下数，数到${dayCn(x.day)}是「${d}」。`,
    `第三步，时上起：把「${d}」当子时，接着往下数，数到${x.zhi}时是「${t}」。`,
  ];
}

/** 没认出问的是哪类事时，每类给几句现成的（mang3）：点哪句只答哪句，原话不配吉凶。 */
export const READY = ['求财顺不顺', '工作顺不顺', '考试能不能过', '感情顺不顺', '东西丢在哪了', '出门顺不顺', '有没有回信', '官司顺不顺', '孩子的事顺不顺', '今天运气怎么样'];
/** 先问那屏上的几句，猜得最像的放第一。 */
const FIRST: Partial<Record<AskKind, string>> = { money: '求财顺不顺', work: '工作顺不顺', exam: '考试能不能过', love: '感情顺不顺', find: '东西丢在哪了', trip: '出门顺不顺', wait: '有没有回信' };
export const readyFor = (q: string): string[] => { const t = toJian(q), one = /[被人司].?告|官司|起诉|传票|律师/.test(t) ? '官司顺不顺' : /孩|娃|儿子|女儿|闺女/.test(t) ? '孩子的事顺不顺' : FIRST[topicOf(q) ?? 'other'] ?? '今天运气怎么样'; return [one, ...READY.filter((x) => x !== one)]; };
/** 从先问那屏点了一项：点的正是照原话猜的那项、原话又分得出细类，就照原话答；不然照点的那句。 */
export const aim = (q: string, pick: string): string => { const k = askKindOf(q); return pick !== '今天运气怎么样' && readyFor(q)[0] === pick && (!!sayTopic(q, k) || !['which', 'other', 'day'].includes(k)) ? q : pick; };
/** [大字：答的那半句, 可以照做的一条]。照两部书这一宫的意思说（大安不动、留连拖、速喜快、赤口口舌、小吉和合、空亡音信稀），不加书外的吉凶。 */
export const ASK_SAY: Record<string, Record<Exclude<AskKind, 'day' | 'which' | 'other'>, [string, string]>> = {
  大安: {
    do: ['可以，不用赶', '慢慢来，拿不准的先问问人。'],
    ok: ['偏顺，能成', '一步一步来，不用赶。'],
    bad: ['偏安稳，不用太担心', '该备的备一份，心里就踏实了。'],
    wait: ['还没动静，得再等等', '先忙自己的，别干等。'],
    find: ['没丢远，就在家里或附近', '先把家里和楼下找一遍，再往远处找。'],
    exam: ['平稳，照常去考就好', '照平常的样子去考，不用临时换法子。'],
    love: ['偏稳，慢慢来就好', '有话好好说，别急着要一个结果。'],
    work: ['偏顺，稳稳当当', '照定好的步子走，一样样落实。'],
    win: ['偏顺，赢面大一点', '稳着打，不抢不急。'],
    trip: ['偏稳，路上平顺', '定好的路线、车次不用改。'],
    money: ['偏顺，有得收', '稳着来；要跑动，就往西南边去。'],
  },
  留连: {
    do: ['先放一放，别急着定', '没想清楚的想清楚，没备齐的备齐，过两天再看。'],
    ok: ['会拖，一时办不成', '别催，过些时候再看。'],
    bad: ['说不准，可能会拖着', '时间留宽些，话少说两句。'],
    wait: ['还早，要多等些时候', '别一直催，过些时候再问一句。'],
    find: ['往南边、东南边找，抓紧去找', '今天就去找，别等它自己出来。'],
    exam: ['说不准，结果来得慢', '先把没弄熟的补上，别光等。'],
    love: ['还要等等，急不来', '别催，先想清楚自己要什么。'],
    work: ['会拖一拖，眼下定不下来', '手上的先别放，等准备好了再动。'],
    win: ['胶着，一时分不出输赢', '耐着性子，别先急。'],
    trip: ['可能要等，时间留宽些', '早点出门，东西先备齐。'],
    money: ['来得慢，要多催', '该催的催一催，账目记清楚。'],
  },
  速喜: {
    do: ['可以，很快见分晓', '先从小的一步试起，拿不准的先问问人。'],
    ok: ['偏顺，来得快', '留意着消息，来了就接住。'],
    bad: ['偏顺，不用太担心', '有误会的，好好说一声就过去了。'],
    wait: ['快了，很快有消息', '这几天多留意，来了就接住。'],
    find: ['往南、西南找，路上问问人', '现在就去，见人就问一声。'],
    exam: ['偏顺，手感正好', '趁手熟，把常考的再过一遍。'],
    love: ['偏顺，好消息来得快', '想说的话，挑个合适的时候好好说。'],
    work: ['偏顺，很快有回音', '想推的事，今天就主动问一句。'],
    win: ['偏顺，赢面大', '开头放松些，稳住节奏。'],
    trip: ['偏顺，路上走得快', '证件、车票先看一眼。'],
    money: ['偏顺，来得快', '该谈的早点谈；要跑动，就往南边去。'],
  },
  赤口: {
    do: ['先别急，缓两天再说', '一定要做的话，先和有关的人说一声，别当场拍板。'],
    ok: ['偏不顺，别抱太大指望', '再等等看；要跟人打交道的，话说和气些。'],
    bad: ['要当心，留心说话', '话说软一点，别争输赢，时间也留宽些。'],
    wait: ['可能有点波折', '问一声更放心，话说和气些。'],
    find: ['赶紧去找，晚了难找回', '现在就去，先问最后经过的地方。'],
    exam: ['偏不顺，小心丢冤枉分', '题目多看一遍，别在一道题上较劲。'],
    love: ['偏不顺，容易说着说着吵起来', '先缓一缓，话挑软的说，别翻旧账。'],
    work: ['偏不顺，留心为话起争执', '要紧的写成文字，别急着拍板。'],
    win: ['偏不顺，输面大一点', '别上火，别和人争，稳住能扳回来。'],
    trip: ['偏不顺，路上留点心', '慢一点，别和人争执。'],
    money: ['偏不顺，防为钱起口角', '借钱、签字先缓一缓，数目写成字。'],
  },
  小吉: {
    do: ['可以，有人好商量', '要别人点头的，好好说一声。'],
    ok: ['偏顺，有人搭把手', '有要人帮忙的，和气地开口。'],
    bad: ['偏顺，过得去', '有事好好说，多半有商量。'],
    wait: ['快了，就在眼前', '要说的话、要用的东西先备好。'],
    find: ['往西南边找', '也问问身边的女性亲友，可能有人见过。'],
    exam: ['偏顺，发挥得出来', '会做的先拿稳，难的留到后面。'],
    love: ['偏顺，和和气气', '约着见个面，把话说开。'],
    work: ['偏顺，谈得成', '约对方坐下来，有话好好商量。'],
    win: ['偏顺，配合好赢面大', '和队友多配合。'],
    trip: ['偏顺，一路和气', '同行的人多商量，走得更顺。'],
    money: ['偏顺，好商量', '谈钱和气些，有话好好说。'],
  },
  空亡: {
    do: ['先等等，时机还没到', '先备着，过几天再看要不要做。'],
    ok: ['眼下还不成', '先放一放，过些时候再试。'],
    bad: ['说不准，先留点余地', '想好不顺的时候怎么办，要紧的先备一份。'],
    wait: ['音信少，一时没个准', '别干等，想知道就主动问一句。'],
    find: ['一时找不着，先别急', '想想最后一次见到是在哪，回那里登个记、留个电话。'],
    exam: ['眼下偏不顺，别光盼结果', '能补的再补一遍，这一课说了不算。'],
    love: ['偏不顺，时候还没到', '先过好自己的日子，过些时候再看。'],
    work: ['眼下落不了地', '先把材料、话都备齐，晚点再推。'],
    win: ['偏不顺，赢面不大', '当练手，别太在意输赢。'],
    trip: ['偏不顺，容易扑空', '出门前先打个电话，票和时间再看一遍。'],
    money: ['这会儿难有收获', '先别往里投钱，守住手上的。'],
  },
};
/** 身体上的事一律不起课：细类认出是身上的（手术、复查、哪里疼），宠物病了的归兽医（'vet'）。绝育是约好的平常事，照常起课。 */
const PETS = /猫|狗|兔子|仓鼠|鹦鹉|宠物/;
/** 哪里肿、疼、红，问正常不正常、几天好。 */
const ACHING = /(?:落枕|孕吐|积液|结节|淤青|发炎|崴|扭伤|拉肚子|例假|痛经)[^。]{0,14}(?:[吗么嘛不]$|会不会|几天|要不要紧|怎么办)|(?:手指|牙|齿|牙龈|头发|血压|血糖|眼睛?|耳朵|鼻子|嗓子|喉咙|脖子|肩|背|腰|胃|肚子|膝盖|[手脚腿]|脸|皮肤|伤口)[^。]{0,12}(?:肿|疼|痛|青|酸|麻|痒|红|破|高|低|掉|干|起)[^。]{0,12}(?:要不要紧|要紧|严重|正常|没事|几天能?[好消]|会不会自己|什么时候好|怎么回事|是不是[^。]{0,8}(?:问题|毛病))/;
export const bodyOf = (q: string): BodyAsk | 'vet' | null => {
<<<<<<< HEAD
  if (resultWhen(q) || (calmNow(q) === 'calm' && !/疼|痛|病|医|疫苗|烧|住院|手术|孕/.test(q)) || thing(q) || !/^(?:ill|danger)$/.test(pressing(q) ?? 'ill')) return null; // 重的不归「身体的事」，直接出卡（「重度抑郁三年了」「老公吐完就迷糊了」）
=======
  if (resultWhen(q) || thing(q) || /拿[^，。]{1,6}开刀/.test(q) || !/^(?:ill|danger)$/.test(pressing(q) ?? 'ill')) return null; // 重的不归「身体的事」，直接出卡（「重度抑郁三年了」「老公吐完就迷糊了」）
>>>>>>> claude/r11-he
  const b = bodyAsk(q) ?? (ACHING.test(mandarin(q)) && !PETS.test(q) && !helpKind(q) && !surely(q) && !leaning(q) && !uneasy(q) && !isDream(q) ? (/[爸妈爷奶姥婆公哥姐弟妹娃他她]|孩子|宝宝|老人/.test(toJian(q)) ? 'kin' : 'self') : null), t = b ? undefined : sayTopic(q, askKindOf(q));
  return b ?? (!t?.body || t.id === 'spay' || isDream(q) || /探病|看望/.test(q) || helpKind(q) || surely(q) || leaning(q) || uneasy(q) ? null : t.id === 'pet' || PETS.test(q) ? 'vet' : t.id === 'conceive' ? 'hope' : /[爸妈爷奶姥婆公哥姐弟妹娃他她]|孩子|宝宝|儿子|女儿|朋友|老人|家人/.test(toJian(q)) ? 'kin' : 'self');
};
const SMALL = /(得会|一会儿|会儿|拍卖会|大会|太阳能|开会|早会|例会|班会|周会|约会|聚会|机会|社会|年会|晚会|宴会|班会|同学会|家长会|运动会|音乐会|演唱会|展会|庙会|座谈会|会议|会面|会员|会计|功能|性能|可能|只能|智能)|能不能|会不会|可不可以|肯不肯|能否|[能会肯]|可以/g;
/** 他问的那件事，去掉「要不要、能不能、吗」，放在答案头里（盲测十二乙：四个不同的问题都答「偏稳，不用赶」）。拆不干净的给空，不硬凑。 */
export const thingOf = (q: string, /** 「赔不赔、打不打折」留下那个字：保险赔、酸奶打折 */ keep = false): string => {
  const cs = mandarin(gist(q)).replace(/[\s，。,.!！?？、；;:：~～…]+/g, '，').split('，').filter(Boolean);
  const ask = /要不要(?!紧)|该不该|应不应该|需不需要|用不用|值不值|能不能|可不可以|会不会|([\u4e00-\u9fff])不\1|好不好|行不行|[能会该肯]|[吗么嘛]$/;
  const i = cs.findIndex((x) => ask.test(x)), c0 = cs[i] ?? '';
  let c = c0.replace(/打[一二两三四五六七八九0-9.]+折/, '').replace(/^(?:我?想问一?下?|请问|到底|究竟|那(?![个笔件条份套台些张辆边])|所以|你说)+/, '').replace(/(?:到底|究竟)/g, '').replace(/[吗呢啊呀么嘛吧]+$/, '').replace(/([能会肯得].*)不$/, '$1');
  const bare = /[和最看讨友]好$/.test(c) ? c : c.replace(/(?:好不好|行不行|可不可以|合不合适|行得通|合适|可以|行|好)$/, '');
  if (bare !== c) c = bare.length > 1 ? bare : cs[i - 1] ?? '';
  const whether = /^(.*?)(?:要不要(?!紧)|该不该|应不应该|需不需要|用不用|值不值得?|适不适合|应该|该)(.+)$/.exec(c), twice = !whether && /^(.*?)([买卖办换签投搬报去接养租吃剪染退扔送说见来学])不\2(.*)$/.exec(c);
  if (whether || twice) {
    const [a, v] = whether ? [whether[1], whether[2]] : [(twice as RegExpExecArray)[1], (twice as RegExpExecArray)[2] + (twice as RegExpExecArray)[3]], on = (/了/.test(a) ? '' : a).replace(/^(?:今[天晚]|明[天晚]|后天|现在|这?周末|下周|我们?|这次)+/, '') || (!a && v.length === 1 ? (cs[i - 1] ?? '') : '');
    c = /^去好?$/.test(v) && /约|请|叫|喊|拉|让/.test(on) ? '' : !on ? v : v.length < 2 && on.length > 6 ? '' : v.length > 1 || /^[跟和把给对向从]|客户|对方|老板|那边|[他她]/.test(on) ? on + v : v + on;
  } else c = c.replace(/(?:能不能|能否|能)(?=[^，。得能]$)/, '可以').replace(SMALL, (x, had, at, all) => (x === '可以' && at === all.length - 3 ? '能' : had ?? ''));
  c = c.replace(/我/g, '你').replace(/([\u4e00-\u9fff])不\1$/, keep ? '$1' : '');
  c = c.replace(/(.{2})(?:今天|明天|今晚|明早)$/, '$1');
  if (keep) c = c.replace(/([\u4e00-\u9fff])不\1(?!得|了)/, '$1');
  // 「这事儿成」「跟客户谈的那笔拿下」接上「偏顺」就成了病句：说的是哪件事，只留那件事
  if (/的|[这那]|事|和|跟/.test(c)) c = c.replace(/(?:能|[办谈做搞弄]得?)?成功?$|[办谈搞弄拿批定](?:得)?下来?$/, '') || c;
  if (/(?:同意|答应|批准|办成|办好|弄好|出掉|长|通|还)$/.test(c)) return ''; // 「退货商家同意，说不准」「菜地里的瓜长，偏不顺」
  // 拼不通的（「相亲那个男的跟你」「新来的领导对你」「老板答应你」），不拼，用固定的那句
  if (/(?:跟|和|对|给|把|被|让)(?:你|[他她]|对方)$|^(?:你|[他她]们?|这|那|这个|那个|事|成)$|不|没有|[了过着得能会肯该要]$|^[能会]|还没|(?:^|[^生])[活中过赢输]$/.test(c) || /^(?:你|[他她]|老板|领导|房东|对方|客户|爸|妈|孩子)[^的，。]{0,4}(?:会|能|答应|同意|给|理|喜欢)/.test(c)) return '';
  return c.length > 1 && !/[拿考]$|(?:^|[^得])到$/.test(c) && c.length < 13 && !/怎么|为什么|什么|多少|[几哪谁]|还是|是不是|有没有|没[^，]{0,3}了|还[吃活]$|[a-z]/.test(c) ? c : '';
};
/** 问什么时候的，那件事放在头里：「高架封了几号通车」→「高架封了通车」不通的不拼。 */
export const whenOf = (q: string): string => {
  const c = mandarin(gist(q)).split(/[\s，。,.!！?？、；;]+/).find((x) => WHEN_WORD.test(x)) ?? '', m = /^(.{2,7}?)(?:什么时候|啥时候|几时|何时|几[点号月]|哪天)(?:才|能|可以|会|肯)*([^了吗么得]{2,5})$/.exec(c);
  return m && !/了|要|[到没]$|找|等|还|我|他|她|怎/.test(m[1]!) && !/我|他|她|合适|好$/.test(m[2]!) ? m[1]! + m[2]! : '';
};
const WHEN_WORD = /什么时候|啥时候|几时|何时|几[点号月]|哪天/;
/** 接着的一句：这一宫在书上怎么说。写了问什么的一律用这份，「女性亲友带来好消息」只在随手看看时说（301 句新测：问老公外面有没有人也这样答，像讽刺）。 */
export const GONG_SAY: Record<string, string> = {
  大安: '书上比作「身不动」：一切安稳，按部就班就好。', 留连: '书上比作「出门的人还没回来」：事情没着落，要多等些时候。', 速喜: '书上比作「人就要到」：来得快，不会拖很久。',
  赤口: '书上说这一宫口舌多：说话做事，多留一分心。', 小吉: '书上说这一宫「凡事皆和合」：和和气气，多半顺当。', 空亡: '书上比作「音信稀」：事情还没落到实处，不必急在这一时。',
};
/** 拿不准问的是哪样时先说的大意：接得上哪一句问话，不说好坏，六宫各不同。照两部书这一宫的意思（大安不动、留连拖、速喜快、赤口口舌、小吉和合、空亡音信稀）。 */
const MAIN: Record<string, [string, string]> = {
  大安: ['主稳，眼前没什么变动', '照原来的安排走，不用急着改。'], 留连: ['主慢，眼前没动静，过几天再看', '先放几天，别急着定。'], 速喜: ['主快，这几天就见分晓', '这几天多留意消息。'],
  赤口: ['主磕碰，中间容易起波折', '别硬来，要紧的先问清楚、写清楚。'], 小吉: ['主和气，有人搭手，好商量', '拿不准的，开口问问身边的人。'], 空亡: ['主空，还没个准，先别当真', '先备着别的打算，有了准信再动。'],
};
/** 按钮：点了只换说法，还是这一宫。 */
/** 话里有没有在问：只说了一件事、没问的，请他点一样最像的。 */
export const askedOf = (q: string): boolean => !!shapeOf(mandarin(gist(q)).replace(/\s+/g, '，')) || /[？?吗么嘛呢吧]\s*$/.test(q);
/** 点了「你盼的是？」照这张答：只看宫和盼的是哪样，不提是什么事，就不会答偏。次序同 GONGS。 */
export type Want = 'yes' | 'no' | 'when' | 'which';
const PAN: Record<Want, [heads: string[], todo: string]> = {
  yes: [['偏稳，多半能如愿，不用急', '要拖一阵，一时还成不了', '偏顺，多半能如愿，来得快', '偏不顺，别抱太大指望', '偏顺，多半能如愿，有人帮一把', '眼下还不成，先等等'], '能做的先做好，成不成都有下一步。'],
  no: [['偏稳，多半不会来', '说不准，拖着还没定', '偏顺，多半没事，不用担心', '要当心一点，先防着', '偏顺，多半没事，有人能帮忙', '说不准，先留点余地'], '该防的先防一手，心里就踏实了。'],
  when: [WHEN_SAY.map((x) => x[0]), WHEN_SAY[0]![1]],
  which: [HOW_SAY.map((x) => x[0]), '把在意的几样各写一行，一样样比，心里就有数了。'],
};
export const WANTS: [Want, string][] = [['yes', '盼它成'], ['no', '盼它别来'], ['when', '只想知道早晚'], ['which', '选哪个']];
/** 问的那件事怎么答：细分得出的用细分的（askTopic.ts），分不出的用这一大类的。plain：不配吉凶颜色（看不出的、身体上的）。 */
export function sayOf(gong: string, q: string, kind: AskKind, /** 点了「你盼的是？」哪一样 */ want?: Want): { head: string; todo: string; say: string; plain?: boolean; topic?: string; /** 有一样是猜的：先说大意，底下问盼的是什么 */ ask?: true; /** 找东西、问的是几时 */ when?: true } | null {
  const unsure = !sureOf(q, kind) && !bodyAsk(gist(q));
  if (unsure && !want) return { head: MAIN[gong][0], todo: MAIN[gong][1], say: GONG_SAY[gong], plain: true, topic: 'ask', ask: true };
  if (unsure) { const i = GONGS.findIndex((g) => g.name === gong), [heads, todo] = PAN[want!]; return { head: heads[i]!, todo, say: want === 'no' && gong === '速喜' ? '书上比作「人就要到」：很快就有准信。' : GONG_SAY[gong], topic: 'ask', ask: true }; }
  const t = sayTopic(q, kind) ?? (bodyAsk(gist(q)) ? TOPICS.find((x) => x.id === 'heal') : undefined), i = GONGS.findIndex((g) => g.name === gong);
  const said = (kind === 'bad' || /^(?:apart|last|laid|fear)$/.test(t?.id ?? '')) && gong === '速喜' ? '书上比作「人就要到」：很快就有准信。' : GONG_SAY[gong]; // 问「会不会被裁」的，「来得快」听着像坏事来得快；问走不走得下去的也不对题
  if (t?.none) return { head: t.none[0], todo: t.none[1], say: '这一课只看事情快慢、顺不顺，别的看不出来。', plain: true, topic: t.id };
  if (t?.rows?.[i]) return { head: t.rows[i][0], todo: t.rows[i][1], say: t.body ? '掐一课只当宽宽心，身体上的事不靠它断。' : said, plain: t.body, topic: t.id };
  // 只沾到「考、出国」几个字、问的却是别的（答不答应、写没写完）：用成不成那句，不劝人备考、看路线
  const off = (kind === 'exam' && !/考|试|级|科目|驾照|雅思|托福|成绩|录取|及格|上岸/.test(toJian(q))) || (kind === 'trip' && /答应|同意|批|退|赔|报销|结果|丢/.test(toJian(q)));
  const k = t?.id === 'exam' ? 'exam' : t?.id === 'can' ? 'ok' : kind === 'money' && /麻将|手气|打牌|掼蛋|斗地主/.test(toJian(q)) ? 'win' : off || (kind === 'bad' && /能[^，。]{1,8}[吗么嘛不]$/.test(toJian(q))) ? 'ok' : kind === 'do' && outcome(q) ? (/财|钱|赚/.test(toJian(q)) ? 'money' : 'ok') : kind;
  return k === 'day' || k === 'which' || k === 'other' ? null : { head: ASK_SAY[gong][k][0], todo: ASK_SAY[gong][k][1], say: said, topic: t?.id, ...(!t && kind === 'find' && soon(q) ? { head: WHEN_SAY[i][0], when: true as const } : {}) };
}
/** 问几时找到的：头一句先说快慢，往哪边找放在下一句。 */
const soon = (q: string): boolean => shapeOf(mandarin(gist(q)).replace(/\s+/g, '，'))?.form === 'when';
const TABLE = /麻将|打牌|扑克|斗地主/;
/** 钱、官司、身体、一住几年的：才说「照实际情况拿主意」（mang7c：90 课里写了 72 次，问游戏上分也写） */
const GRAVE = /钱(?!包)|财|债|贷|欠|工资|押金|投资|理财|生意|开店|[开盘].{0,5}店|创业|房|合同|签约|官司|起诉|仲裁|律师|传票|被[^，。]{0,3}告|病|药|医院|手术|结婚|离婚/;
const BIG = /分手|离婚|退婚|结婚|领证|绝交|断绝|辞职|裸辞|跳槽|退学|休学|[买卖]房|借钱|钱借|贷款|投资|创业|移民|要孩子|怀上|官司|起诉|仲裁/;
/** 「可以这样用」：每一课至少一条能照做的（other 用这一宫自己那条、day 去选日子，在 XiaoliurenTool 里加）。大事不催人「今天就开个头」，只请他和人商量；靠运气的劝一句。 */
export function askTodo(gong: string, q: string, kind: AskKind = askKindOf(q), want?: Want): string[] {
  const t = toJian(q), a = sayOf(gong, q, kind, want), big = !['bad', 'wait', 'find'].includes(kind) && a?.topic !== 'tell' /* 问的就是要不要跟家里人说 */ && BIG.test(t); // 「会不会分手」没有什么要定的
  if (a?.topic && TOPICS.find((x) => x.id === a.topic)?.body) return [a.todo, /spay|pet/.test(a.topic) ? '吃药、动手术，都听宠物医生的。' : '看病、用药、动手术，都听医生的。'];
  return [
    /被[^，。]{0,4}(?:告了|起诉)|传票/.test(t) ? '法院通知上写了哪天，就按那天办；拿不准的，早点找律师问。' : '',
    a ? ((big && kind === 'do' && !a.topic) || TABLE.test(t) || (/被[^，。]{0,4}(?:告了|起诉)|传票/.test(t) && /律师/.test(a.todo)) /* 上面那句说过律师了 */ ? '' : a.todo) : kind === 'which' ? (/怎么办|咋办|咋整/.test(t) ? ASK_SAY[gong].bad[1] : '改成「要不要……」「能不能……」再问，答得更具体。') : '',
    a?.topic === 'lottery' || TABLE.test(t) ? '输赢靠运气，玩个高兴就好，别多花钱。' : a?.topic === 'stock' ? '涨跌谁也说不准，别照这一课去买卖。' : big ? '这是大事，别只看这一课，和家里人或信得过的人商量过再定。' : a?.plain && a.todo ? '' : GRAVE.test(t) || !(a?.todo || kind === 'which' || kind === 'day' || kind === 'other') ? '要紧的事，照实际情况拿主意。' : '',
  ].filter(Boolean);
}
