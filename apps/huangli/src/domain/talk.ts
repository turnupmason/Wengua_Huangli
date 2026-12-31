/**
 * 每天那条提醒、小组件、今日页头一句拿什么话打头，只在这里挑（D-0044）。同一天三处说同一件事。
 * 每一天说哪一句，只看那天的黄历、他的生日和家里的事，不看前几天开没开过、说过什么：哪天算、在哪儿算都是同一句（第二十九批 N11g-1、N34g-7：隔几天才开的，日历一句、首页另一句）。
 * 1. 四格里拿哪一格打头，照生日一周一排（leadPlan）：先「顺」后「缓一缓」，「照常」「两种说法」不拿来说；不和前一天同一格，同一格七天最多两回；没排上的从宜的事、小事说起，不硬凑。
 * 2. 出门是「缓」的不说；天天跑长途的只给避开的钟点，不说这一格；怀着的、坐月子的不拿出门说事。四件全缓的说「不用赶」，写明小事放哪天更顺（只看四格，不说「要紧的」：那天大事可能不宜，A2），和「今天对你」同一天。
 * 3. 「缓一缓」不连着两天打头，七天最多两回（三十天里不过三分之一）。
 * 4. 一模一样的句子隔二十天以上：每样话都备二十一种说法，照日子的次序轮（at）。钟点、倒数、胎神在哪是当天的数，不算。
 * 5. 不叫人睡觉、回家歇着（坐月子的除外）。
 * 6. 钟点不在这里挑：goodHours.ts 一处算，响的时候已经过了的由它去掉。
 * 7. 除夕到初三只说过年的事，不叫人动身、不列宜忌。
 */
import { NIAN, nianOf } from './nian';
export { nianOf } from './nian';
import { dayNo } from './dayTip';
import { bigLeft, nice, type DigestDay } from './digest';
import { forMe, shortSay, type ForMe, type Kind, type Word } from './forMe';
import { holdBiz } from './goodHours';
import { GAY, REST, sadTip } from './homeSay';
import { saidAvoid, type Trip } from './drive';

/** 「今天对你」的一格，say 是首屏小格里那半句；not：这句不拿来打头（和存下的那位正好要缓一缓，见别人顺也不大声说）。 */
export interface Cell { k: Kind; word: Word; name: string; say: string; not?: boolean; small?: boolean }
export const cellsOf = (f: Pick<ForMe, 'items'>): Cell[] => f.items.map((x) => ({ k: x.kind, word: x.word, name: x.name, say: shortSay(x.say), ...(x.not ? { not: true } : {}), ...(x.small ? { small: true } : {}) }));
/** 打头的那一格：head「花钱顺」。 */
export interface Lead { k: Kind; slow: boolean; head: string; say: string }
/**
 * 一天的话。d 是说的哪一天（前一晚说的也是那天的）；say 整段，按「今天」写；brief 和别的提醒并成一条时用的短的；
 * t、yi 给小组件：大字、没有大事可办时「宜」那行；mute 这天不说钟点（过年、坐月子、说家里的事）；tip 当天那件小事（换过的），首句也用它；key 认得存下的那份还作不作数（刚填生日、刚定了日子就不作数）。
 */
export interface Talk { d: string; /** 今天说宜理发的，首句写的那几点「13–15 点」：首屏那行、时辰盘都照它，不各算各的（r12j-1、r17j-2）。只有首页的首句带（LeadSay） */ cut?: string; /** 月忌、杨公忌、诸事不宜：通知里数「大事换一天」说过几回用（remind.ts bigDays） */ bad?: true; k?: Kind; slow?: true; say: string; brief: string; t: string; yi?: string; mute?: true; tip?: { t: string; s: string }; /** 平常办事这天要缓（goodHours.ts holdBiz） */ hold?: true; /** 他这几天在挑日子的那件事，这天忌栏正点着它：「签约另挑日子」。只给晚上那条用（r35h-1） */ no?: string; /** 这句说的是家里的事（定好的日子、忌日） */ own?: true; /** 去掉胎神那句剩下的：今日页日期下面已经写着胎神，首句不再说一遍 */ rest?: string; /** 常跑车的，这天出远门是凶（drive.ts roadSay） */ road?: Trip['road']; key: string; /** 首页真说过的那句，收短了（shun.ts saidShort），补记「顺不顺」时照抄 */ said?: string; /** 那天首页那四格（shun.ts cellCode） */ f?: string; /** shortcut: 第二十九批起没有人给这两样了（每天那句只写避开几点），等 domain/remind.ts「要走的，…好些」那半句一起删 */ next?: string; soon?: string }
/** shop：开店的隔天说一件店里的事（homeSay.ts shopDay，L06-C）；who：这天冲主事的谁；name：四格说的不是拿手机的本人时，是谁；tai：家有孕妇，这天胎神在哪；best：四件全缓的那天，小事放哪天更顺「1月2日（周六）」（forMe.ts slowTo）。 */
export interface TalkOpt { /** 理发替谁看的（homeSay.ts hairFor） */ hairFor?: string; /** 从日历「小心的日子」、立春那条点进来：首句先说它 */ heed?: string; /** 不满二十五岁（forMe.ts isYoung） */ young?: boolean; /** 常做的那件事（services/rounds.ts hobbyOf），周末的小事照它说 */ hobby?: Hobby; /** 这几天在挑日子、还没定的那件事，黄历上的叫法 */ mind?: string; /** 家里有白事的头一年 */ mourn?: boolean; /** 这天轮到哪一格打头（leadPlan）；null 这天不拿四格打头，不给就当场挑一格 */ plan?: Plan | null; preg?: boolean; /** 这天是随手记的一件（homeSay.ts isJot） */ jot?: boolean; /** 大事当天已经办完的，不说「大事换一天」（N30f-1） */ fin?: boolean; /** 做七没完 */ sad?: boolean; /** 忌日前后：周末那件、年轻人那件也不劝热闹 */ quiet?: boolean; yue?: boolean; far?: boolean; shop?: boolean; who?: string; name?: string; tai?: string; best?: string; /** 常出门的，今天出远门行不行那一句，有它就不再说那件小事（F5）（domain/drive.ts） */ trip?: string; road?: Trip['road'] }

/** 照日子的次序轮着说：二十一种以上的，二十天里不会碰上同一种。 */
const at = <T,>(xs: readonly T[], n: number): T => xs[((n % xs.length) + xs.length) % xs.length];
export { REST };

const HEAD: Record<Kind, string> = { ren: '见面', shi: '办事', qian: '花钱', men: '出门' };
const leadOf = (x: Cell): Lead => { const slow = x.word === '缓一缓'; return { k: x.k, slow, head: `${x.small && x.k !== 'ren' ? '平常' : ''}${HEAD[x.k]}${slow ? '缓一缓' : '顺'}`, say: x.say }; };
const TIDY = /扔|旧|换季|清理|清清|清过期|收拾(?!打扮)|归置|包装|闲置|退掉/;
/** 头一个周日（书里「扫舍宇」正排在这天，dayTip.ts SLOT）、第二个周六。 */
const tidyDay = (d: string) => [7, 13].includes((dayNo(d) + 4) % 14);
/** 小事和哪一格是一路的：那一格要缓的、已经拿来打头的，这件小事就不说（一边花钱缓一缓，一边叫人去逛街；见面顺后面又叫人会朋友）。 */
const TIP_OF: [RegExp, Kind][] = [[/买|逛街|添|补货|充上|订好|奶茶/, 'qian'], [/朋友|亲戚|长辈|爸妈|约好|约顿饭|叫上/, 'ren'], [/走走亲戚/, 'men']];

/** 这一周哪天拿哪一格打头；没有的那天不拿四格打头。 */
export interface Plan { k: Kind; slow: boolean }
const PLANS = new Map<string, (Plan | null)[]>();
/**
 * 一周一排（周一起），只看生日和那七天的宿曜：哪天打开、隔几天打开，同一天都是同一格。
 * 单双周轮着：两格一周说两回（周一到周三一回、周五到周日一回），另两格只在周三到周五说一回；缓一缓一周最多一回，不排在周一。
 * 这样排，不和前一天同一格、同一格七天不过两回、缓一缓不连着两天，都不用翻前几天说过什么。
 */
export function leadPlan(birth: string, d: string): Plan | null {
  const n = dayNo(d), i = (n + 3) % 7, w = (n - i + 3) / 7, key = `${birth}|${w}`;
  let week = PLANS.get(key);
  if (!week) {
    const words = Array.from({ length: 7 }, (_, j) => new Map(forMe(birth, new Date((n - i + j) * 864e5).toISOString().slice(0, 10), {})?.items.map((x) => [x.kind, x.word])));
    const [two, one]: Kind[][] = w % 2 ? [['shi', 'men'], ['ren', 'qian']] : [['ren', 'qian'], ['shi', 'men']];
    // 早到期的先排
    let left = [...two.map((k) => ({ k, from: 0, to: 2 })), ...one.map((k) => ({ k, from: 2, to: 4 })), ...two.map((k) => ({ k, from: 4, to: 6 }))];
    const out: (Plan | null)[] = Array(7).fill(null);
    for (const slow of [false, true]) for (let j = slow ? 1 : 0; j < 7; j++) {
      const x = out[j] ? undefined : left.find((v) => v.from <= j && j <= v.to && words[j].get(v.k) === (slow ? '缓一缓' : '顺') && !(slow && v.k === 'men'));
      if (!x) continue;
      out[j] = { k: x.k, slow };
      left = left.filter((v) => v !== x);
      if (slow) break;
    }
    PLANS.set(key, week = out);
  }
  return week[i];
}
/** 四格里这天拿哪一格打头；说不得的（叫人歇着的、怀着还说出门的）不硬凑，给 undefined。 */
function pickLead(d: string, cells: Cell[], o: TalkOpt): Lead | undefined {
  const weekend = new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;
  const ok = cells.filter((x) => x.word !== '照常' && !x.not && !x.say.startsWith('两') && !(weekend && /领导谈|汇报|下班/.test(x.say)) && !(x.k === 'men' && (x.word === '缓一缓' || o.preg || o.yue || o.far)) && (o.yue || !REST.test(x.say))).map(leadOf);
  return o.plan === undefined ? ok.find((x) => !x.slow) ?? ok[0] : ok.find((x) => x.k === o.plan?.k && x.slow === o.plan.slow);
}

const YI: ((x: string) => string)[] = [
  (x) => `今天宜${x}`, (x) => `今天${x}正合适`, (x) => `要${x}的，今天可以`, (x) => `今天适合${x}`, (x) => `想${x}的，今天正好`, (x) => `${x}可以挑今天`, (x) => `今天${x}不错`,
  (x) => `今天可以安排${x}`, (x) => `打算${x}的，今天合适`, (x) => `${x}，今天就合适`, (x) => `今天用来${x}正好`, (x) => `最近要${x}的，今天可以`, (x) => `${x}放在今天不错`, (x) => `今天${x}正好` /* 「今天正好理发」听着像碰巧 */,
  (x) => `${x}，挑今天就行`, (x) => `今天是${x}的好时候`, (x) => `计划${x}的，今天可以`, (x) => `今天挺适合${x}`, (x) => `有${x}打算的，今天可以`, (x) => `${x}挑今天正好`, (x) => `准备${x}的，今天正好`,
];
/** 日子吉利的那天：三个开头、七个说法，各轮各的，二十一天才碰上同一句。 */
const JI_HEAD = ['今天日子吉利，', '今天是个好日子，', '今天日子好，'];
/** 开业、签约这些大事不宜、宜的只有小事的吉日：写明说的是平常事（报告 10：这里说「今天日子吉利」，「古书论日」说「开业、签约别选这天」）。 */
const JI_SMALL = ['今天平常事吉利，', '今天平常事好办，', '今天平常小事好，'], SMALL = /^(理发|请客吃饭|收账|报名上课|出远门)$/;
const JI_DAY: ((x: string) => string)[] = [(x) => `宜${x}`, (x) => `${x}正合适`, (x) => `要${x}的可以办`, (x) => `${x}可以安排上`, (x) => `适合${x}`, (x) => `想${x}的正好`, (x) => `可以${x}`];
/**
 * 大事不宜的日子换着说：三种叫法、七种说法各轮各的，二十一天才碰上同一句；首句、提醒、订阅的日历都从这里取。
 * 说到这里为止，后面不接「别的不用操心」「别的不受影响」：点开同一天忌栏有八件（D-0047 第 119 条，三个人报）；也不点哪件的名：没办过开业、签约的天天听（r35h-1、r03h-3），签约这天又可能是「平」（A1）。
 * many：不知道有没有一两件还能办的，说「多数大事」。
 */
const BIG_WHAT = [['大事', '大事最好', '要紧的大事'], ['多数大事', '大多数大事', '不少大事']], BIG_HOW = ['另挑日子', '换一天', '往后放一放', '不赶今天', '别排今天', '改天再办', '过几天再办'];
export const howOff = (d: string) => at(BIG_HOW, dayNo(d));
/** 每天那句里说大事另挑的那半句去掉；冲谁那一句（「今天冲你，大事换一天」）照留。 */
export const noBig = (s: string): string => s.replace('；大事另挑日子', '').replace(new RegExp(`(^|。)(?:${BIG_WHAT.flat().join('|')})(?:${BIG_HOW.join('|')})。`, 'g'), '$1');
export const bigOff = (d: string, many = false): string => `${at(BIG_WHAT[+many], dayNo(d))}${howOff(d)}`;
/** 点名的一件：「签约换一天」「要签约的，别排今天」，一样二十一种。 */
const oneOff = (v: string, d: string) => `${at([v, `${v}最好`, `要${v}的，`], dayNo(d))}${howOff(d).replace('改天再办', '改天').replace('再办', '再说')}`;
/** 四格全缓的那天。 */
const EASY = ['不用赶，照平常过', '慢慢来，手头的照做', '不赶进度，一件件来', '照平常过，大主意先放放', '一次只做一件，做完再说', '按自己的步子来', '先把手上的收个尾', '能不赶的就不赶', '手头的做完就好', '日子照过，不添新的事', '慢一点，稳一点', '不急着拍板，先想想', '平平常常过一天', '先顾好手边这件', '少揽点事，轻松点', '照老样子来就好', '不着急，一样样来', '做多少算多少', '步子放慢点，也挺好', '先看看，不急着动', '手上的事，理一理再做'];
/** 当天的小事是叫人歇着的，或和「缓一缓」的那一格打架，换这几件：不花钱、不约人、不出远门，哪天说都行。只往后添、不挪次序：发出去的链接认第几样（tipNo）。 */
export const DAY_TIP = ([
  ['适合认认花草', '路上见到不认识的，查查叫什么'] /* 不说「拍照」：有的日子「拍照画像」是凶，两处打架（盲审五 w52f-7） */, ['适合学道新菜', '照着视频做一回，好吃就记下来'], ['适合擦擦屏幕', '手机、眼镜都来一遍，看着清楚'], ['适合写张单子', '这几天要办的，一条条列出来'], ['适合听听老歌', '路上放几首以前常听的，松快点'], ['适合换个壁纸', '挑张喜欢的图，手机上天天看着'], ['适合听段故事', '路上放一集，眼睛也松一松'],
  ['适合多喝点水', '杯子放在手边，想起来就来两口'], ['适合看部电影', '收着没看的片子，今天挑一部'], ['适合翻翻旧照', '看看去年这时候，自己在做什么'], ['适合写几行字', '喜欢的一句话，拿笔抄下来'], ['适合伸伸腰', '坐久了站起来，脖子、肩膀也转转'], ['适合抬头看看', '天是什么颜色，云是什么样子'], ['适合记件好事', '遇上什么高兴的，写一句留着'],
  ['适合认个新字', '路上看到念不出的，查一查记下'], ['适合换个铃声', '现在那首听腻了，挑首新的'], ['适合按点吃饭', '别往后拖，热乎的来一顿'], ['适合试个新口味', '平常不吃的菜，今天尝一口'], ['适合认认星星', '晚上出门，找一找最亮的那颗'], ['适合想想下个月', '要做的事，先挑两件写下来'], ['适合猜个谜语', '上网找一个，饭桌上考考大家'],
] as const).map(([t, s]) => ({ t, s }));
/** 不满二十五岁的（35h-6）：修补、打理花草、添家用这类换成下面的。二十三件，照日子轮；次序不挪，发出去的链接认第几样（services/talk.ts sharedTip）。 */
export const GROWN_TIP = /打扫|拖地|亲戚|收账|结账|修修(补补|家具|坏)|堵漏|墙|桌椅|花|长辈|储物柜|家用|日用品|常用药|冰箱|门窗|屋子|热饭/;
export const YOUNG_TIP = ([
  ['适合收个尾', '还差一点的那件，做完就交掉'], ['适合约顿饭', '食堂、小馆子都行，叫上两三个'], ['适合学两句外语', '挑几句常用的，路上念两遍'], ['适合剪个视频', '手机里攒的片段，拼成一分钟'], ['适合去趟图书馆', '挑个靠窗的位子，坐上两小时'], ['适合换个头像', '挑张最近喜欢的，看着新鲜'], ['适合打打球', '叫上几个人，出一身汗'], ['适合抢抢票', '闹钟提前定好，到点就点进去'],
  ['适合学个软件', '剪辑、表格、画图，挑一样试试'], ['适合喝杯奶茶', '挑个没试过的口味，少糖也行'], ['适合挑部新剧', '想看的先存下来，周末慢慢看'], ['适合给家里打电话', '说说最近吃了什么，听听那边的事'], ['适合跑跑步', '操场、江边都行，慢慢来两圈'], ['适合写写简历', '这半年做过的事，先记上两条'], ['适合找找活动', '讲座、市集、比赛，挑一个去'], ['适合唱唱歌', '耳机里循环的那首，跟着哼一遍'],
  ['适合理理包', '小票、空瓶掏出来，背着轻点'], ['适合逛逛书店', '翻到喜欢的，先记下书名'], ['适合看看日程', '要交的、要约的，标在手机上'], ['适合开两局游戏', '约上朋友，赢一把就收'], ['适合骑骑车', '绕两条没去过的街，吹吹风'], ['适合画两笔', '本子边上随手涂一个，不求像'], ['适合拍拍照', '光线好的时候，给自己也来一张'],
] as const).map(([t, s]) => ({ t, s }));
/** 周六、周日换小事的，从出门、见人、吃饭里挑（r26h：周末叫人翻旧照、理柜子）；哪一格缓一缓就不说那一件。 */
export const WEEK_TIP = ([
  ['适合出去走走', '附近没去过的街，走一圈看看'], ['适合见见朋友', '好久没见的朋友，约出来坐坐'], ['适合吃顿好的', '想吃好久的那家，去吃一顿'], ['适合逛逛公园', '带点吃的，去公园坐一会儿'],
  ['适合做顿好的', '菜场挑点新鲜的，做个拿手菜'], ['适合逛逛书店', '去书店翻翻新书，坐一下午'], ['适合聚一聚', '叫上朋友或家里人，吃顿热乎的'],
] as const).map(([t, s]) => ({ t, s }));
/** 周末那件碰上要缓的那一格，换同一格里在家做的：还是照第几周轮，二十八天才碰上同一件（round32-2）。 */
export const HOME_TIP = ([
  ['适合煮锅热汤', '家里有什么放什么，慢慢炖'], ['适合晒晒被子', '太阳好的话，晒上两三个钟头'], ['适合追两集剧', '攒着没看的那部，今天接着看'], ['适合下两盘棋', '扑克也行，和家里人来两局'],
  ['适合烤点东西', '红薯、饼干都行，屋里香香的'], ['适合慢慢吃早饭', '豆浆、粥都好，不赶时间'], ['适合拼拼图', '积木、模型也行，坐下来弄一会儿'],
] as const).map(([t, s]) => ({ t, s }));
export type Hobby = 'diaoyu' | 'play' | 'yanke' | 'zaihua';
/** 常做某件事的人，周六说和它有关的，一样四件、二十八天一轮；周日从 WEEK_TIP 里挑（39h-2：对钓鱼的人说「拆拆旧包装」「看看长辈」，没用）。都是坐在家里就能做的，哪一格缓都不打架；只说给他自己听，不带进分享。 */
export const HOBBY_TIP: Record<Hobby, { t: string; s: string }[]> = {
  diaoyu: [{ t: '适合理理钓箱', s: '鱼线、鱼钩看一眼，缺的记下来' }, { t: '适合备几条子线', s: '坐下来慢慢做，到水边就不忙' }, { t: '适合问问钓友', s: '最近哪儿口好，发个消息聊两句' }, { t: '适合挑个钓点', s: '地图上找一处没去过的水边' }],
  play: [{ t: '适合挑个新地方', s: '地图上找一处没去过的，先存下来' }, { t: '适合看看路线', s: '想走的那条，要多久、车停哪儿，先查好' }, { t: '适合理理背包', s: '外套、充电宝、水壶，看看还在不在' }, { t: '适合挑挑照片', s: '上回出去拍的，留几张最好的' }],
  yanke: [{ t: '适合记几家馆子', s: '想吃的那几家，先存在手机上' }, { t: '适合问问大家', s: '最近想吃什么，群里聊两句' }, { t: '适合学道拿手菜', s: '下回在家里聚，端得出来' }, { t: '适合翻翻合照', s: '上回聚的那张，发给大家看看' }],
  zaihua: [{ t: '适合看看花叶', s: '有黄的、长虫的，剪一剪' }, { t: '适合松松花土', s: '轻轻翻一翻，再浇点水' }, { t: '适合换换位置', s: '花晒得少的，搬到亮一点的地方' }, { t: '适合认个新品种', s: '想养的那样，先查查好不好养' }],
};
const OUT = /走|逛|约出来|去吃/, MEET = /朋友/, PAY = /去吃|菜场/;
const WHO: ((w: string) => string)[] = [(w) => `今天冲${w}，${w === '你' ? '' : `${w}的`}大事另挑日子，平常事照常` /* 不提出门：下面那格可能是「缓一缓」（N25-7） */, (w) => `今天冲${w}，大事换一天，平常过日子没影响`, (w) => `今天冲${w}，要紧的事往后放，平常事照做`];
/** 胎神在哪天天说；怎么避，二十一天说一遍。 */
const WARN = (d: string) => dayNo(d) % 21 === 0;
const WHO_YUE: ((w: string) => string)[] = [(w) => `今天冲${w}，家里的大事先不拿主意，安心带宝宝`, (w) => `今天冲${w}，大事换一天，和宝宝照常过`];
/** 家里有白事的头一年：各地讲究不同，不叫人拜年、派红包（N26g-2）。 */
const NIAN_MOURN: typeof NIAN = {
  除夕: ['一家人吃顿团年饭', '除夕：一家人坐下来，吃顿团年饭', '年夜饭趁热吃', '除夕：年夜饭让家里人张罗，你坐着趁热吃'],
  正月初一: ['陪陪家里人', '大年初一：在家陪陪家里人，照家里长辈说的办', '陪陪家里人', '大年初一：在家歇着，照家里长辈说的办'],
  正月初二: ['陪陪家里人', '正月初二：走不走亲戚，照家里长辈说的办', '来客坐坐就好', '正月初二：来看宝宝的，让他们坐坐就好'],
  正月初三: ['陪家里人说说话', '正月初三：陪家里人说说话', '陪陪宝宝', '正月初三：不用招呼客人，陪宝宝就好'],
};
const stop = (s: string) => (/[。？！]$/.test(s) ? s : `${s}。`);
/** 宜哪几件：首句、提醒、分享同一个说法。plain：他自己三件以上要缓的，只去掉「日子吉利」那半句，后面一字不差。 */
const goodSay = (d: string, names: string, ji?: boolean, small?: boolean, plain?: boolean) => (ji ? `${plain ? '今天' : at(small && names.split('、').every((v) => SMALL.test(v)) ? JI_SMALL : JI_HEAD, dayNo(d))}${at(JI_DAY, dayNo(d))(names)}` : at(YI, dayNo(d))(names));
/** 上坟祭祖的日子（同 leafDay 的 grave）：不接「也适合听听老歌」这类小事（盲审五 w54m-9）。 */
const grave = (x: DigestDay) => /^(清明|中元)/.test(x.e ?? '');
/** 发给别人看的那句：和首句同一个说法、同样的宜、同一件小事，不带他自己的四格和家里的事；「今天」写成「这天」，收的人可能第二天早上才看（N25g-1）。宜的后面带上小事，都宜请客的几天也不是同一句（N13g-3）。 */
export function pubSay(x: DigestDay, tip: DigestDay['p'] | { t: string; s: string; k?: string } = x.p): string {
  const yi = nice(x.yi).slice(0, 2).join('、') || (x.k && !x.e ? '理发' : '');
  return stop(nianOf(x)?.[1] ?? (yi ? `${goodSay(x.d, yi, x.j, x.sm).replace(/今天/g, '这天')}${tip.k && x.yi.includes(tip.k) ? '' : `，也${tip.t}`}` : grave(x) ? x.e! : tipSay(tip)));
}
/** 只说一件小事：「适合泡壶茶：忙完手头的，坐下慢慢喝。」 */
export const tipSay = (tip: { t: string; s: string }) => stop(`${tip.t}：${undated(tip.s)}`);
/** 小事里的「今天」去掉：「答应今天给的，今天就给到」→「答应这天给的，就给到」。 */
const undated = (s: string) => s.replace(/(去年|答应)今天/g, '$1这天').replace(/今天/g, '');
/** 这天能不能推给他办大事（每月一条、那个月的页）：点开那天，首页头一句不能唱反调（r24i-1）。 */
export const canPush = (x: Pick<DigestDay, 'yi' | 'ok' | 'bad'>, t: Talk): boolean => !bigLeft(x) && !t.hold && !t.mute && !/大事|另挑|换一天|往后放/.test(t.say);
/** 一天的话。f：四格；没填生日、断网没有。 */
export function talkOf(x: DigestDay, f: Cell[] | undefined, o: TalkOpt = {}): Talk {
  if (o.sad) f = f?.filter((c) => c.k !== 'ren' || c.word !== '顺'); // 过世一百天以内，不拿「见面顺」劝人聚（D-0047 第 155 条）
  const year = (o.mourn && NIAN_MOURN[x.n === '除夕' ? '除夕' : x.l]) || nianOf(x);
  const d = x.d, n = dayNo(d);
  const mute = { ...(x.bad ? { bad: true as const } : {}), ...(holdBiz(f?.find((c) => c.k === 'shi')?.word, !!x.bad || x.b === '破') ? { hold: true as const } : {}), ...(o.yue ? { mute: true as const } : {}) };
  const slow = (k: Kind) => !!f?.some((c) => c.k === k && c.word === '缓一缓');
  const parts: string[] = [];
  const put = (v?: string) => { if (v) parts.push(v); };
  const end = (t: string, yi?: string, more: Partial<Talk> = {}): Talk => {
    const [, tai = '', how = ''] = /^(胎神在[^：，]+)[：，]?(.*)$/.exec(o.tai ?? '') ?? [];
    // 只有头一句带「今天」
    const oneToday = (xs: string[]) => xs.map((v, i) => (xs.slice(0, i).some((u) => u.includes('今天')) ? v.replace(/^今天/, '') : v)).map(stop);
    const lines = oneToday([...(tai ? [`今天${tai}${how && WARN(d) ? `，${how}` : ''}`] : []), ...parts]);
    const key = [f?.map((c) => c.word[0]).join('') ?? '', o.heed && 'h', o.preg && 'p', o.yue && 'y', o.far && 'f', o.who, x.t, o.trip && 'c', year && o.mourn && 'm'].map((v) => v || '').join('|') + (o.name && o.name !== '你' ? '|n' : '') /* 说清自己是哪一方以后重挑（N25-5） */ + (o.young ? '|u' : '');
    return { d, say: lines.join(''), ...(tai && parts.length ? { rest: oneToday(parts).join('') } : {}), brief: lines.slice(0, tai ? 2 : 1).join(''), t, ...(yi ? { yi } : {}), ...(o.road ? { road: o.road } : {}), key, ...more };
  };
  if (x.own) { // 家里的事在前，过年也一样（N26-1：外婆七七碰上除夕）；有白事的只提除夕，不说拜年、红包
    put(x.s.replace(/，早点(睡|歇着)(?=。|$)/, '').replace(/。$/, ''));
    if (year) put(x.own !== 'sang' ? year[o.yue ? 3 : 1] : x.n === '除夕' ? '今天也是除夕，一家人吃顿团年饭' : undefined);
    if (o.jot && !year) put(o.who ? `今天冲${o.who}，大事换一天` : x.bad || x.b === '破' ? '大事另挑日子' : undefined); // 随手记的一件，不把该提醒的盖掉（盲审四 v26m-M2）
    // 小组件「宜」那行也说这件事该怎么办，不叫他手术当天去拍照（10g-E）
    const how = x.s.replace(/。$/, '').split('，').slice(1).filter((v) => !/^(恭喜|日子定好了|别忘了去)$/.test(v)).join('，');
    return end(x.t, how || undefined, { own: true, mute: true });
  }
  if (year) { // 过年四天：只说过年的事
    put(o.heed);
    put(year[o.yue ? 3 : 1]);
    if (o.trip && (/合适|好日子|不错/.test(o.trip) || saidAvoid(o.trip))) put(o.trip); // 除夕、初三这几天能走的、要避开几点的也说（N18-Z、r03g-1）
    if (o.who && !o.yue && !o.heed) put(`今天冲${o.who}，大事年后再办，过年照常`);
    return end(year[o.yue ? 2 : 0], year[o.yue ? 2 : 0], { mute: true });
  }
  put(o.heed);
  if (!o.heed?.includes('立春') || !x.e?.includes('立春')) put(x.e?.replace(/。$/, ''));
  put(o.trip);
  const bare = saidAvoid(o.trip ?? '') && /^今天跑[^。]*$/.test(o.trip!) ? 1 : 0; // 只写了避开几点的不算说过话，后面照旧有一件小事
  // 平常人自己挑日子办的，最多两件；他自己三件以上要缓的，不说日子吉利（首句也这么说，N08-2）
  const yi = o.yue ? [] : nice(x.yi).slice(0, 2);
  if (o.who) {
    // 十二天冲一回，每回换下一句：隔二十四天也不是同一句（r35d-6）
    const small = yi.filter((v) => /理发|吃饭/.test(v)).map((v) => (v === '理发' ? `${o.hairFor ?? ''}${v}` : v)); // 替谁看的理发，写明是谁的（盲审七 y45f-1）
    put(/^今天冲/.test(o.heed ?? '') ? small.length ? `${small.join('、')}可以` : '' : `${at(o.yue ? WHO_YUE : o.preg ? WHO.slice(1) : WHO, Math.floor(n / 12))(o.who)}${small.length ? `；${small.join('、')}可以` : ''}`);
    if (o.shop) put(x.p.t); // 前面说的是另挑日子，「也」接不上
    return end(`冲${o.who}，大事另挑`, x.yi.length ? undefined : o.yue ? '陪宝宝，照常过' : o.preg ? '平常过日子照常' : '上班、平常出门照常', mute);
  }
  // 有平常人会办的宜，三处都先说它（N09-新2），四格那句接在后面
  const all = !o.yue && !!f?.length && f.every((c) => c.word === '缓一缓'), lead = f && !all ? pickLead(d, f, o) : undefined;
  const whose = o.name && o.name !== '你' ? o.name : '';
  const names = yi.join('、');
  const good = names && goodSay(d, names, x.j, x.sm, (f?.filter((c) => c.word === '缓一缓').length ?? 0) > 2);
  const bad = x.ji.some((v) => v.endsWith('大事'));
  put(good && `${good}${bad && !o.yue && !lead && !all ? '；大事另挑日子' : ''}`);
  put(x.k && !yi.length && !o.yue && parts.length === bare ? at(YI, n)('理发') : undefined);
  const easy = all ? at(EASY, n) : '';
  // 前面有话的接「别的」；这几句自己成句，接上念不顺（「别的日子照过」「别的平平常常过一天」）
  if (all) put(`${!parts.length ? '今天' : /^(先把|先顾|手|日子|平平|少|能|步子)/.test(easy) ? '' : good ? '别的' : '别的事'}${easy}${o.best ? `，小事放${o.best === '明天' ? '' : ' '}${o.best}更顺` : ''}`);
  // 有顺的先带一句顺的，不只说坏的（N14f-2：四格里见面顺，提醒只说办事缓一缓）
  const also = lead?.slow ? f!.find((c) => c.word === '顺' && c.k !== lead.k && !c.say.startsWith('两') && !(c.k === 'men' && (o.preg || o.yue || o.far))) : undefined;
  const head = lead && also ? `${leadOf(also).head}，${lead.head.replace(/^平常/, '')}` : lead?.head;
  const led = lead && `${good ? (lead.slow && !also ? '只是' : '') : '今天'}${whose}${head}：${lead.say}`;
  // 只有「缓一缓」可说的那天，先说适合做什么，再说哪样缓（r35h-1：先说合适做什么）
  const slowOnly = !!lead?.slow && !also && !good && !o.yue;
  if (!slowOnly) put(led);
  // 小事：前面有话了只带一句「也适合…」；叫人歇着的、和要缓的那格打架的，换一件；收拾、清旧东西的两周只说两回，不四天里叫人收拾三回
  const wk = Math.floor((n + 4) / 7) * 2 + ((n + 4) % 7 ? 1 : 0), week = (n + 4) % 7 % 6 || o.preg ? undefined : [at<{ readonly t: string; readonly s: string }>(WEEK_TIP, wk), at<{ readonly t: string; readonly s: string }>(HOME_TIP, wk)].find((v) => !([[OUT, 'men'], [MEET, 'ren'], [PAY, 'qian']] as [RegExp, Kind][]).some(([re, k]) => re.test(v.t + v.s) && (slow(k) || lead?.k === k)));
  const love = o.hobby && !o.sad && !o.quiet && !o.preg && !o.yue && !o.shop && ((n + 4) % 7 === 6 ? at(HOBBY_TIP[o.hobby], Math.floor((n + 4) / 7)) : (n + 4) % 7 ? undefined : week);
  const p = love || (o.young && !o.sad && !o.preg && !o.yue && !o.shop && (GROWN_TIP.test(x.p.t) || n % 2) ? at(YOUNG_TIP, n) : x.p); // 轮不到他的全换，别的隔天换一件
  const no = !o.shop && !o.yue && (yi.some((v) => p.t.includes(v) || (v === '理发' && p.t.includes('头发'))) /* 前面说了宜理发，不再「也适合理发」 */ || (TIDY.test(p.t) && !tidyDay(d)) || REST.test(p.t + p.s) || TIP_OF.some(([re, k]) => re.test(p.t + p.s) && (slow(k) || lead?.k === k)));
  const got = no ? (o.sad ? sadTip(d) : week ?? at<{ readonly t: string; readonly s: string }>(DAY_TIP, n)) : p, tip = o.quiet && GAY.test(got.t + got.s) ? sadTip(d) : got;
  const had = parts.length + (slowOnly ? 1 : 0);
  const sad = grave(x) && !o.yue;
  if (!sad && ((had - bare < 2 && (!o.trip || bare)) || o.yue || o.shop)) put(had === bare ? `今天${tip.t}：${tip.s}` : o.yue && !x.yi.length ? tip.s : `${slowOnly ? '今天' : lead?.slow || /生日$/.test(parts[0]) /* 人日那句没说做什么，「也」接不上 */ ? '' : '也'}${tip.t}`);
  if (slowOnly) put(led);
  // 末尾一句：按他算一件大事都不宜的，四天说一回；只是出行、开业不宜的不说「大事」（N11g-1：签约页说今天最好，这里叫他别排今天）
  put(!o.yue && !o.fin && !yi.length && n % 4 === 0 && bad && !parts.some((v) => v.includes('大事')) /* 四格那句已经说了大事，不说两遍（p16d-1） */ ? bigOff(d, !!x.ok?.length) : undefined);
  const t = all && !yi.length ? easy : lead ? (yi.length ? `宜${yi[0]}，${whose}${head}` : `${whose}${head}：${lead.say}`) : x.yi.length ? x.t.replace(x.p.t, tip.t) : sad ? stop(x.e!).slice(0, -1) : tip.t;
  return end(t, x.yi.length || (x.k && !o.yue) ? undefined : sad ? stop(x.e!).slice(0, -1).replace(/^.*：/, '') : tip.s, { ...mute, tip: { t: tip.t, s: tip.s }, ...(o.mind && x.ji.includes(o.mind) ? { no: oneOff(nice([o.mind])[0] ?? o.mind, d) } : {}), ...(lead ? { k: lead.k, ...(lead.slow ? { slow: true as const } : {}) } : {}) });
}
