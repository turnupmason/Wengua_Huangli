/**
 * 家里的情况怎么改写「每天一句」（D-0042 第二节第 3 条）：忌日、定好的日子、怀孕、没满月、要开店、刚办完的。
 * 只此一处：今日页首句、「明天」那行、提醒、小组件都从这里取，不各说各的。
 */
import { HUSH, isSecretWord } from './secret';
import { memoOf, scoreOf } from './after';
import { errandOf, overAt, shown } from './errand';
import { shopOf } from './countdown';
import { nowClock, type EventId } from './almanacShared';
import { dayNo, plainTip, type DayTip } from './dayTip';

/** 装修中间的一步：做什么、那天一句；est：日子是估的，自己改过的不算。 */
export interface Step { do: string; tip: string; est?: true }
export interface Home {
  /** 忌日、做七、定好的日子。sang：素净的说法。 */
  days: { name: string; date: string; /** 单按国内时间定、这边差一天的，原来是哪天 */ on?: string; sang?: boolean; event?: EventId; every?: true; /** 自己记的，没填过钟点 */ mine?: true; /** 替客人定的 */ guest?: true; /** 自己家的日课单上定的，挑钟点照哪件事 */ sheet?: EventId; /** 单子上定的钟点 */ hour?: string; /** 成绩、结果当天答过的（services/homeLine.ts outOf） */ out?: '出了' | '还没出' }[];
  /** 装修中间那几步，正好是哪天（homePlan.ts，N24g-7：明天要去工地，大字叫人挑照片） */
  steps?: ({ date: string } & Step)[];
  /** 家里人的生日：倒数那行已经说了，不另起一句。 */
  born?: { name: string; date: string; child?: true }[];
  /** 这天还怀着。 */
  preg?: (d: string) => boolean;
  /** 给锁屏、桌面看的：小事里不提宝宝、待产（盲审七 y56f-5）。 */
  noYun?: boolean;
  /** 这天还在坐月子（孩子出生 42 天内，L05-G）。 */
  yue?: (d: string) => boolean;
  /** 宝宝满月、百日、周岁正好是这天：叫什么 */
  kid?: (d: string) => { who: string; what: string } | undefined;
  /** 在外面：去的那天和返程那天当中 */
  away?: (d: string) => boolean;
  /** 那几天是回家住（回国、回老家），到家那天起、走以前；说在家的话（r08h-2）。 */
  homing?: (d: string) => boolean;
  /** 定了开业的那天。 */
  open?: string;
  /** 已经开了业的那天。 */
  shop?: string;
  /** 厂子、店早就开着，定的是年后开工、复工那天：不当开新店（N21-3）。 */
  again?: string;
  /** 开业那张准备单里已经勾掉的，原文（L06-H）。 */
  did?: string[];
  /** 忌日、做七前后七天（19-E）。 */
  mourn?: (d: string) => boolean;
  /** 做七没完、出殡前后七天、忌日当天（甲补1、C3）：不拿理发、喜事打头，不叫人扔东西，不问过得顺不顺。 */
  sad?: (d: string) => boolean;
  /** 真在办丧事：过世一百天以内、出殡前后七天。只逢周年忌日的不算，理发、约人照常（盲审六 x31m-1）。 */
  qi?: (d: string) => boolean;
  /** 过世一年以内（services/family.ts mournYear）：元旦只说放假 */
  year?: (d: string) => boolean;
  /** 考试、看病、不写名字的事当天已经办完了：那天首句一直是「好好歇着」「好好放松」，不接家里的小活、记账（r10h-3）。 */
  rested?: (d: string) => string;
  /** 当地放假：街上冷清，店里的事也歇一天。 */
  /** 当天就办完了的那件（理发、约饭这类小事不算）。 */
  fin?: (d: string) => { event?: EventId } | undefined;
  off?: (d: string) => boolean;
  /** 这件事（显示名）刚办完、刚看过病先别做，或已经定了哪天，别的天不推荐。 */
  done?: (label: string, d: string) => boolean;
  /** 只管刚办完、刚看过病的：定在今天的，宜忌里照样列。 */
  rest?: (label: string, d: string) => boolean;
  /** 本人那天还不满十八。 */
  minor?: (d: string) => boolean;
  /** 已经成家的，不再说订婚、结婚。 */
  wed?: boolean;
  /** 他家送灶是廿三还是廿四，提醒页选过的；没选过两天都说。 */
  zao?: '23' | '24';
  /** 做生意的、拜神的；false：尾牙、开门那几句不放在头一句。 */
  trade?: boolean;
  /** 从来不看理发的：不说「理发改天」。 */
  noHair?: boolean;
  /** 理发上回选了替谁看：首句写明是谁的；没选过、那天又冲「你」的，写是家里别人（盲审七 y45f-1：「今天冲你……理发可以」，照着去的是冲的那个人）。 */
  hairFor?: (d: string) => string;
  /** 一件事都没问过的：「理发改天」只在周六说。 */
  hairRare?: boolean;
  /** 这件事（显示名）他查过、定过：才点名说「开业另挑日子」。 */
  asks?: (label: string) => boolean;
}
/** 腊月廿三、廿四里不是他家送灶的那天，不提小年（乙 2、N15-5）。 */
export const notMyZao = (h: Home | undefined, lunar: string) => !!h?.zao && /^腊月廿[三四]$/.test(lunar) && lunar.endsWith('三') !== (h.zao === '23');
/** 尾牙、头牙、正月开门那几句：没有店、不拜神的不放在头一句，写在下面「节俗」里（N23g-7、N01g-5）。 */
export const folkLow = (h: Home | undefined, lunar: string) => h?.trade === false && /^(腊月十六|二月初二|正月初[四六八])$/.test(lunar);

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10), next = (d: string) => plus(d, 1);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 记日子的（忌日、头七、百日、三周年），不是「办」的事。 */
export const isMemo = (x: { name: string; sang?: boolean; event?: EventId }) => !!x.sang && !x.event && /忌日|七$|百日|周年|对年/.test(x.name);
/** 自己随手记的一件，没从选日子里定过：那天冲你、大事另挑、几点好照常说，不当「定好了、照办」（盲审四 v26m-M2）。 */
export const isJot = (x?: { name: string; sang?: boolean; event?: EventId; mine?: true }): boolean => !!x?.mine && !x.event && !x.sang;
const JOT_BIG: [RegExp, EventId, string][] = [[/签.{0,6}(合同|约|字)|过户|买房|购房/, 'qiyue', '签约'], [/搬家|入宅|入伙/, 'banjia', '搬家'], [/开业|开张/, 'kaiye', '开业'], [/装修|动工/, 'zhuangxiu', '装修'], [/订婚|定亲/, 'dinghun', '订婚']];
/** 随手记的，看名字认得出是哪件大事的：照那件事的结论说。到期、周年不算。 */
export const jotBig = (x?: Parameters<typeof isJot>[0]) => (isJot(x) && !/到期|周年|纪念|酒/.test(x!.name) ? JOT_BIG.find(([re]) => re.test(x!.name)) : undefined);
/** 定的是一件小事：当天提一声就够，提醒也不提前 7 天说。 */
export const LITTLE = new Set<EventId>(['titou', 'muyu', 'yanke', 'caiyi', 'xiezhen']);

/**
 * 这天定好要办的那件、忌日做七（理发、约饭这类小事，出成绩、发工资这类只是记一下的都不算）：首页整页跟着它说，不劝改日子（C1）。只此一处判定。
 */
export const dueOn = (h: Home | undefined, d: string) => h?.days.filter((x) => x.date === d && !(x.event && LITTLE.has(x.event)) && !memoOf(x)).sort((a, b) => Number(isMemo(b)) - Number(isMemo(a)))[0];
/**
 * 辞职、看病、手术、备孕、分手这类（domain/secret.ts 一处认），首页大字、桌面都只说「你记下的事」（r24-B、N23f-1、10g-A）；要备什么，点开倒数看。
 * 自己勾了「不写是什么事」的只管锁屏、桌面，那边传来时已经换成这个叫法（r15-N6）。
 */
const shy = (x: { name: string; event?: EventId }) => x.name === HUSH || isSecretWord(x.name, x.event);
const quit = (x: { name: string; event?: EventId }) => /辞|离职|跳槽/.test(x.name) || x.event === 'jiechu';
/** 做七一个礼拜一回：当天一句、前一天一句，二七到七七各说各的，不连着几个礼拜只换一个字（和 familyDays.ts 那几句老习俗一个意思）；头七、忌日、百日照通用的。 */
const QI: Record<string, [string, string]> = {
  二: ['上炷香，摆点水果、清茶', '香、水果先买好'], 三: ['供一碗生前爱吃的，说说近况', '生前爱吃的那样先备好'], 四: ['上炷香，一家人吃顿饭', '谁来、几点到，先说好'],
  五: ['上炷香，翻翻老照片', '怎么办，先问问长辈'], 六: ['做两样生前爱吃的，供上', '香烛看看还够不够'], 七: ['做七最后一回，好好上炷香', '最后一回，要用的备齐'],
};
const qi = (name: string, eve: 0 | 1) => QI[/([二三四五六七])七$/.exec(name)?.[1] ?? '']?.[eve] ?? ['上炷香，或者和家里人说说话', '要备的先备好'][eve];
/** 就是今天，这件事办得差不多的钟点已经过了（errand.ts overAt）：不再叫他带东西、别忘了去。 */
const over = (x: Home['days'][number], d: string) => ((n) => n.day === (x.on ?? d) && n.h >= overAt(x.name, x.event))(nowClock(undefined, x.event));
/** 同一天好几家客人的：合成一句，一家都不藏进「另有几件」（盲审六 x53m-5）。只有一家给空。 */
export const crowdSay = (names: string[]): string => { const n = names.length, jobs = [...new Set(names.map((x) => x.replace(/^.*：/, '')))]; return n < 2 ? '' : `${'两三四五六七八九'[n - 2] ?? `${n} `}家客人${jobs.length === 1 ? jobs[0] : '办事'}`; };
/** 自己开的几家店同一天都有事：一家都不漏（第七轮 y07m-M2）。t「两家店开业」；s 写出是哪几家，同一个招牌的只写分店；n 是其中几件。不到两家的给空。 */
export const shopsSay = (names: string[]): { t: string; s: string; n: number } | null => {
  const xs = names.flatMap((x) => { const m = /^(.*[店铺馆厂]）?)(签约|装修|安门|拜神入伙|开业)$/.exec(x) ?? /^(.+)(拜神入伙)$/.exec(x); return m ? [{ shop: m[1], job: m[2] }] : shopOf(x) ? [{ shop: shopOf(x), job: x.slice(shopOf(x).length) }] : []; });
  const shops = [...new Set(xs.map((x) => x.shop))], jobs = [...new Set(xs.map((x) => x.job))];
  if (shops.length < 2) return null;
  const br = shops.map((x) => /^(.+)（(.+)）$/.exec(x)), one = br.every((b) => b && b[1] === br[0]![1]);
  return { n: xs.length, t: `${'两三四五六七八九'[shops.length - 2] ?? `${shops.length} `}家店${jobs.length === 1 ? jobs[0] : '有事'}`, s: shops.map((s, i) => `${one ? br[i]![2] : s}${jobs.length === 1 ? '' : xs.filter((x) => x.shop === s).map((x) => x.job).join('、')}`).join('、') };
};
/** 当天或前一天有家里的事，头一句说它；没有给 null。day：每天那句一律传「今天」，换成别的日子由 digest.ts onDay 管。都不带句号。 */
export function homeSay(h: Home | undefined, d: string, day = ''): { t: string; s: string } | null {
  if (!h) return null;
  const is = day && `${day}是`;
  const rank = (x: Home['days'][number]) => (isMemo(x) ? 0 : memoOf(x) ? 2 : 1);
  // 同一天两位的忌日、做七：两件都说到，不只说排前面的那件（g29：外公忌日和外婆三七同一天，大字、日历只说一件）
  const both = (x: Home['days'][number]) => [x, ...h.days.filter((v) => v.date === x.date && v.name !== x.name && isMemo(v))].slice(0, 2).map((v) => v.name).join('、'); // 和顶上那行一个写法：「外婆三七、外公的忌日」
  const now = h.days.filter((x) => x.date === d).sort((a, b) => rank(a) - rank(b))[0];
  if (now) {
    const e = errandOf(now.name, now.event, now.sang), it = shown(now.name), say = over(now, d) ? e.night : e.day;
    if (shy(now)) return { t: HUSH, s: `${day}有件${HUSH}，${over(now, d) ? '辛苦了' : `${quit(now) ? '好好说' : '放宽心'}，慢慢来`}` };
    const m = memoOf(now);
    if (now.out) return { t: scoreOf(now.name) + now.out, s: `${day}${scoreOf(now.name)}${now.out}，${now.out === '出了' ? '辛苦了' : '再等等，先忙别的'}` };
    if (m) return { t: now.name, s: [`${day}${now.name}`, m.day ?? m.say] /* 当天另有一句，不把前两天的再说一遍（L01-X） */.filter(Boolean).join('，') };
    if (isMemo(now)) return { t: both(now), s: `${is}${both(now)}，${qi(now.name, 0)}` };
    // 在自家请客的，他是主人，不叫他「去」（16g-G）
    if (now.event === 'yanke' && !/^约|饭|聚/.test(now.name)) return { t: `定好了${it}`, s: `${day}${it}，${say}` };
    if (now.event && LITTLE.has(now.event)) return { t: `定好了${it}`, s: `${day}定好了${it}，${say}` };
    const guests = now.guest ? h.days.filter((x) => x.date === d && x.guest) : [], who = crowdSay(guests.map((x) => shown(x.name))) || it.replace('：', '');
    const dian = now.guest ? null : shopsSay(h.days.filter((x) => x.date === d && !x.guest && !shy(x)).map((x) => x.name));
    if (dian) return { t: dian.t, s: `${day}${dian.t}：${dian.s}，${say}` };
    return { t: `${who}的日子`, s: `${is}${who}的日子，${now.guest && !over(now, d) ? `单子带上，${guests.every((x) => x.hour) ? '时辰看准' : guests.some((x) => x.hour) ? '有的还没选时辰' : '时辰还没选' /* 盲审六 x53m-12 */}` : say}` }; // 不说「顺顺利利」：同一屏的忌里可能就有这件事（N02-9）
  }
  const rest = h.rested?.(d);
  if (rest) return { t: rest.slice(-4), s: `${day}${rest}` };
  const k = h.kid?.(d);
  if (k) return { t: `${k.who}${k.what}`, s: `${is}${k.who}${k.what}，${k.what === '周岁' ? '恭喜，摆几样东西抓个周' : '恭喜，拍张照留个念'}` }; // r23f-6：百日当天首句还叫他退会员
  const v = h.steps?.find((x) => x.date === d);
  if (v) return { t: v.do, s: `${v.est ? `按估的日子，${day}该${v.do}了` : `${day}${v.do}`}，${v.tip}` };
  const e = next(d), eve = h.days.filter((x) => x.date === e && !(x.event && LITTLE.has(x.event)) && memoOf(x)?.at.includes(1) !== false).sort((a, b) => rank(a) - rank(b))[0];
  if (!eve) {
    // 考前两三天也先说考试，不劝他请客、认识新人（r06-32-3，提了两次）
    const x = [2, 3].flatMap((n) => h.days.filter((v) => v.event === 'kaoshi' && !shy(v) && v.date === plus(d, n)))[0];
    if (!x || h.sad?.(d)) return null;
    const it = shown(x.name), talk = /面试|见工/.test(x.name);
    return { t: `先顾${it}`, s: `${day}先顾${it}，${x.date === plus(d, 2) ? '怎么去、几点到先查好' : talk ? '想问的、要答的，先写几条' : '错过的题再看一遍'}` };
  }
  const on = day === '今天' ? '明天' : md(e);
  if (shy(eve)) return { t: `${md(e)}${HUSH}` /* 前一天的小组件，不当成今天 */, s: `${on}有件${HUSH}，${quit(eve) ? '先想好怎么说，别熬夜' : '放宽心'}` };
  const m = memoOf(eve);
  if (m) return { t: `${md(e)}${eve.name}`, s: [`${on}${eve.name}`, m.eve ?? m.say].filter(Boolean).join('，') };
  if (isMemo(eve)) return { t: `${md(e)}${both(eve)}`, s: `${on}是${both(eve)}，${qi(eve.name, 1)}` };
  return { t: `${md(e)}${shown(eve.name)}`, s: `${on}${shown(eve.name)}，${eve.guest ? '单子再看一眼' /* 要带什么是客人家的事（N39g-5） */ : errandOf(eve.name, eve.event, eve.sang).eve}` };
}

/**
 * 晚上最上面那张先给了明天，撕页里明天的事不再说第二遍；明天就考试的照旧说它，后面几天的考试等明天过了再说。
 * 不然明天考高数，晚上 8 点反倒写「今天先顾英语考试」（01i-1）。
 */
export const nightHome = (h: Home, d: string): Home => {
  const due = dueOn(h, next(d));
  return { ...h, days: h.days.filter((x) => (x.date === next(d) ? x.event === 'kaoshi' : !(due && x.event === 'kaoshi' && x.date > d))) };
};

/** 忌日前后不说的：穿新衣、逛街、玩乐；四格也照它。 */
export const GAY = /新衣|花衣服|外套|帽子|打扮|逛|热闹|乐一乐|凑个局|会会朋友|老朋友见个面|喜事|约人|约朋友|约个|约饭|约顿|今天约|那顿饭|聚|叫上|请客|出去吃/;
/** 叫人歇着、睡觉、回家的：早上六点看见触霉头（N08-12、D-0044）；提醒、小组件（talk.ts）和首句都照它。 */
export const REST = /早点睡|早睡|早点回家|早点收工|歇|躺|泡.{0,2}脚|休息|熬夜/;
/** 开店的人没有「上班」「下班」（L06-C）。 */
export const noJob = (h: Home | undefined, s: string) => (h?.open || h?.shop || h?.again ? s.replace(/上班、/g, '') : s);

/** 坐月子：只说歇着、搭把手、带宝宝，不说上班出门，不说看病吃药的话。二十多件，二十天里不重（D-0044）。 */
const YUE: [string, string][] = [
  ['适合多睡一会儿', '宝宝睡了，你也跟着歇一会儿'], ['适合拍张照', '给宝宝拍张照，一天一个样'], ['适合让人搭把手', '洗洗涮涮的活，交给家里人'],
  ['适合吃口热的', '饭趁热吃，别等忙完再说'], ['适合整理证件', '给宝宝上户口的材料，先放一起'], ['适合少见客', '想来看宝宝的，先发照片给他们看'],
  ['适合记两笔', '宝宝几点吃、几点睡，记一记'], ['适合说说话', '累了就说出来，让家里人多分担'],
  ['适合晒晒被褥', '小被子、小衣服拿去晒一晒'], ['适合量量个头', '宝宝多重、多长，记一笔'], ['适合剪小指甲', '宝宝指甲长了，睡着时轻轻剪'],
  ['适合点点尿布', '尿布、湿巾还剩多少，点一点'], ['适合听听音乐', '放首轻快的歌，和宝宝一起听'], ['适合报个平安', '给爸妈发张宝宝的照片'],
  ['适合换换床单', '床单换一换，睡得舒服点'], ['适合理小衣服', '宝宝穿小了的，先收起来'], ['适合存好照片', '手机里宝宝的照片，备份一下'],
  ['适合喝碗热汤', '家里煲个汤，清淡点'], ['适合留个手印', '给宝宝留个小手印、小脚印'], ['适合开窗换气', '先抱宝宝去别的屋，再开窗透透气'],
  ['适合看看疫苗本', '下回打疫苗是哪天，翻翻本子'], ['适合夸夸自己', '带宝宝不容易，对自己好一点'], ['适合分分工', '夜里谁起来喂，和家里人排一排'],
  ['适合回回祝福', '朋友发来的祝福，有空回一句'], ['适合理理奶瓶', '奶瓶、奶嘴看看要不要换新'],
];
/** 定了开业的：小事往店里靠，隔天说一件；十二件轮完二十四天。第三位：准备单里勾掉了这个，就不再叫他办（L06-H）。 */
const DIAN: [string, string, RegExp?][] = [
  ['适合列开业单子', '开业前要办的，列个单子对一对'], ['适合查查证照', '执照、收款码办到哪步了，记一记', /执照|许可证/], ['适合问问价钱', '进货多问两家，价钱比一比', /货/],
  ['适合定价目表', '价目表写出来，念给朋友听听'], ['适合看看街坊', '去店附近走一圈，看看人流'], ['适合记开店账', '这几天花的钱，记到开店账上'],
  ['适合想想活动', '开业头几天做什么活动，先想好'], ['适合试试招牌货', '招牌那一样，先拿给熟人试试'],
  ['适合想想店名', '店名、招牌字念给家里人听听', /招牌/], ['适合看看同行', '找一家生意好的，看看人家怎么摆'], ['适合想想开门话', '客人进门头一句说什么，先练练'], ['适合拍拍准备', '店里现在的样子拍一张，留个念想'],
  ['适合想好钟点', '店里几点开门、几点关门，先定下来'], ['适合走一遍', '从进门到结账，自己先当一回客人'], // 勾掉四件还剩十件，隔天一件，二十天不重
];
/** 开了业的，隔一天说一件店里的事；十二件轮完二十四天（D-0042 第八节，L06-C）。 */
const KAI: [string, string][] = [
  ['适合盘盘货', '货架、冰箱点一遍，缺的补上'], ['适合对对账', '这几天进出的账，对一对'], ['适合备备货', '卖得快的，多备一点'],
  ['适合想想活动', '下回做什么活动，先写两条'], ['适合问问老客', '跟常来的客人聊几句，听听意见'], ['适合擦擦招牌', '招牌、门口擦干净，灯看看亮不亮'],
  ['适合拍拍店里', '拍两张店里的照片，发出去'], ['适合清清积货', '放久了的，打个折清掉'], ['适合比比进价', '常进的几样，再问一家价钱'],
  ['适合排排班', '下周谁哪天来，先排好'], ['适合谢谢帮手', '帮过忙的人，发个消息谢一声'], ['适合看看评价', '客人写的评价，看一遍，回一句'],
];
/** 定了年后开工、复工的，开工前隔天说一件（N21-3：开了好几年的厂，叫他想店名、看人流）。 */
const GONG: [string, string][] = [
  ['适合问问工人', '过年谁哪天走、初几回来，先问清'], ['适合备红包', '开工红包包多少，先算个数'], ['适合点点料', '年后头一批要用的料，点一点缺什么'],
  ['适合订开工饭', '开工那天一起吃顿饭，位子先订'], ['适合看看机器', '机器、电路看一遍，有毛病的记下来报修'], ['适合对对账', '年前该收该付的，对一对'],
  ['适合问问老客', '老客户年后要什么，先问一声'], ['适合排排班', '开工头一周谁做哪样，先排好'], ['适合发个通知', '哪天开工，写一条发到群里'],
  ['适合理理仓库', '仓库、车间收拾一下，回来就能干'], ['适合约试机器', '开工前一天机器先空转一遍，定好谁来试'], ['适合查查安全', '灭火器、电闸看一眼，到期的换掉'],
];
/** 当地放假那天，店里的事也歇一歇（L06-E：圣诞节街上的店都关着，叫人去看人流）。 */
const DIAN_OFF: [string, string][] = [
  ['适合陪陪家里人', '店里的事先放放，和家里人吃顿饭'], ['适合想想店里', '店里哪样做得最好，记下来'], ['适合给老客问好', '给常来的客人发句问候'],
  ['适合看看街景', '路过别家店，看看人家怎么布置'], ['适合翻翻旧账', '翻翻店里的老照片、旧单子'],
];
/** 家里人（不是自己）过生日的那天。 */
const bornOn = (h: Home, d: string) => (h.sad?.(d) ? undefined : [...(h.born ?? []), ...h.days].find((x) => x.date === d && /生日$/.test(x.name) && !/^[你我]/.test(x.name)) as { name: string; child?: true } | undefined);
/** 这天的小事说店里的：开业前、开了业都隔天说，三天里至少有一天（L06-C）。 */
export const shopDay = (h: Home | undefined, d: string) => !!h && ((!!h.open && d < h.open) || (!!h.shop && d >= h.shop) || (!!h.again && d < h.again)) && dayNo(d) % 2 === 0 && !bornOn(h, d);
/** 家里有白事时不说的：扔东西、理发、收拾打扮、热闹事。 */
const SAD = /扔|清出|旧|删|过期|退掉|剪|理发|新衣|打扮|逛|会会朋友|见个面/;
/** 二十一件，四十九天里隔二十天才碰上同一件（D-0044）。 */
const SAD_TIP: [string, string][] = [['适合说说话', '和家里人坐坐，说说话'], ['适合吃口热的', '饭趁热吃，别顾不上自己'], ['适合回回问候', '亲友发来的问候，有空慢慢回'], ['适合记两笔', '要办的写在纸上，不怕漏'], ['适合看看照片', '想看照片的，翻出来看看'], ['适合擦擦桌子', '桌子、台面擦一遍，看着清爽'], ['适合走一走', '出门走一段，透透气'], ['适合打个电话', '给家里人打个电话，问声好'], ['适合整理证件', '要用的证件、单子放一起'],
  ['适合开窗透气', '屋里开开窗，换换气'], ['适合吃点清淡的', '煮碗粥，吃点清淡的'], ['适合浇浇花', '给家里的花草浇点水'], ['适合写几句话', '想说的话，写几句留着'], ['适合搭把手', '家里有跑腿的事，搭把手'], ['适合说声谢谢', '这阵子帮过忙的，说声谢谢'],
  ['适合晒晒太阳', '有太阳就出去站一会儿'], ['适合下厨', '做两样家常菜，慢慢吃'], ['适合喝杯热茶', '忙完手头的，喝杯热茶'], ['适合聊聊从前', '和家里人聊聊从前的事'], ['适合听点安静的', '放首安静的曲子，听一会儿'], ['适合坐一坐', '找个安静的地方，坐一会儿']];
/** 做七那阵子，当天那件和四格打架时换的也从这里出（不叫人猜谜语、换铃声）。 */
export const sadTip = (d: string): DayTip => pick(SAD_TIP, d);
/** 那天的小事怀着孩子做不得、换一件还是做不得的，说这几件（一个月里碰上一两回，隔几天就换）。 */
const PREG: [string, string][] = [['适合听听音乐', '放几首喜欢的歌，松快松快'], ['适合想想小名', '宝宝的小名，先想两个'], ['适合写给宝宝', '想跟宝宝说的，写两句留着'], ['适合吃点水果', '洗个水果，慢慢吃'], ['适合列待产单', '待产包要带的，先写在纸上'], ['适合陪宝宝说话', '摸摸肚子，跟宝宝说两句'], ['适合记一笔', '今天胃口好不好，写两个字记着']];
/** 怀着孩子不说的小事：修补、钉墙、挪柜子、泡脚（L05-I）。 */
const HEAVY = /修|补|钉|螺丝|柜|墙|搬|囤|泡脚/;
function pick(xs: [string, string, RegExp?][], d: string, n = dayNo(d)): DayTip { const [t, s] = xs[n % xs.length]; return { d, t, s }; }
/** 定了出门又定了返程的：两头当中哪几天人在外面（不含头尾；r07d-1、r25d-1）。 */
export function awayDays(xs: { name: string; date: string; event?: string }[], home = false): [string, string][] {
  const go = xs.filter((x) => x.event === 'chuxing');
  return go.filter((x) => x.name !== '返程' && (!home || HOMING.test(x.name))).flatMap((x) => {
    const back = go.filter((y) => y.name === '返程' && y.date > x.date && Date.parse(y.date) - Date.parse(x.date) <= 30 * 864e5).map((y) => y.date).sort()[0];
    return back ? [[x.date, back] as [string, string]] : [];
  });
}
/** 这一趟是回家的（r08h-2：回国住十来天，天天叫他尝当地菜、记住酒店地址）。 */
export const HOMING = /回国|回家|回老家|老家|探亲|过年回|回乡|返乡|回娘家|看爸妈/;
/** 回家住的那几天；二十四件，住三个星期不重。 */
const AT_HOME: [string, string][] = [
  ['适合陪爸妈坐坐', '不用做什么，坐着说说话'], ['适合吃家里的菜', '想吃哪样，跟家里人说一声'], ['适合搭把手', '洗碗、倒垃圾，顺手做了'], ['适合翻翻旧照', '老相册拿出来，一起看看'], ['适合走走老路', '以前常走的那条街，去走一圈'], ['适合见见老友', '老同学在家的，约着坐坐'],
  ['适合修修手机', '爸妈手机上不会弄的，帮着弄好'], ['适合拍张合影', '一家人凑齐了，拍一张'], ['适合问问身体', '爸妈最近睡得好不好，问一句'], ['适合看看药箱', '家里的药过没过期，看一眼'], ['适合去趟菜场', '跟着去买菜，听听家里人讲价'], ['适合看看长辈', '住得近的长辈，去坐一会儿'],
  ['适合睡个懒觉', '难得在家，多睡一会儿'], ['适合学道家常菜', '爱吃的那道菜，问问怎么做'], ['适合理理旧物', '自己屋里的旧东西，理一理'], ['适合陪着散散步', '晚饭后，陪家里人走一圈'], ['适合听听从前', '家里的旧事，请老人讲一段'], ['适合教教视频', '教会家里人打视频，回去好常见面'],
  ['适合换个灯泡', '家里哪盏灯不亮，顺手换了'], ['适合记记口味', '家里人爱吃什么，记一笔'], ['适合喝喝茶', '泡壶茶，陪家里人慢慢喝'], ['适合晒晒被子', '天好就把被子抱出去晒晒'], ['适合备好带走的', '要带走的家乡味，先列个单子'], ['适合说声谢谢', '平时照应家里的邻居，道声谢'],
];
const AWAY: [string, string][] = [
  ['适合报个平安', '到哪儿了，给家里发张照片'], ['适合看好证件', '身份证、护照、房卡分开放，别落在车上'], ['适合尝尝当地的', '找一家本地人常去的，坐下慢慢吃'],
  ['适合早点出门', '人多的地方早点去，少排队'], ['适合充满电', '手机、充电宝晚上都充满'], ['适合记一笔', '今天花了多少，记一记'], ['适合拍张合影', '一起来的人，拍张合影'],
  ['适合看看回程', '回程的票再看一眼，别记错点'], ['适合带件外套', '早晚凉，出门带件外套'], ['适合带瓶水', '走路多，包里放瓶水'], ['适合慢慢看', '不赶景点，挑一处慢慢看'], ['适合留张票根', '门票、车票留一张，回去贴起来'],
  ['适合问问当地人', '哪家好吃、哪条路近，问问当地人'], ['适合穿双软底鞋', '今天走路多，穿双舒服的鞋'], ['适合带点小药', '创可贴、肠胃药，包里放一份'], ['适合挑份小礼', '带给家里人的，挑一两样'], ['适合看眼天气', '出门前看眼天气，带不带伞心里有数'],
  ['适合错开饭点', '饭点人多，早半个钟头去吃'], ['适合记住地址', '住的地方、停车的地方，拍张照记着'], ['适合走走小巷', '大街以外的小巷子，也去走一走'], ['适合备份照片', '拍的照片先存一份，手机腾出地方'],
]; // 二十一件：在外面半个多月的也不重（D-0044）
/** 这天那件小事，按家里情况换。b：建除那个字。 */
export function homeTip(h: Home | undefined, d: string, b: string, p: DayTip): DayTip {
  if (h?.yue?.(d)) return pick(YUE, d);
  if ((h?.away?.(d) || h?.days.some((x) => x.event === 'chuxing' && x.date === d) /* 去和回的那天也是（r25f-5） */) && !h?.sad?.(d)) return pick(h?.homing?.(d) ? AT_HOME : AWAY, d);
  // 家里人过生日的那天先说生日，不说店里的事（r18c-3）
  if (h && bornOn(h, d)?.child) return { d, t: '适合陪孩子玩一会儿', s: '蛋糕、蜡烛摆上，拍张照' };
  const born = h && bornOn(h, d);
  if (born) return { d, t: '适合陪陪寿星', s: /^(老伴|爱人|老婆|老公|妻子|丈夫|太太|媳妇|先生|对象)/.test(born.name) ? '一起吃顿饭，煮碗长寿面' /* 住一起的，不说「回去」（盲审七 y30m-8） */ : '回去一起吃顿饭，回不去的打个电话' };
  if (h && shopDay(h, d)) {
    const n = Math.floor(dayNo(d) / 2);
    return pick(h.again && d < h.again ? GONG : h.off?.(d) ? DIAN_OFF : h.open && d < h.open ? DIAN.filter(([, , re]) => !re || !h.did?.some((x) => re.test(x))) : KAI, d, n);
  }
  if (h?.sad?.(d) && (SAD.test(p.t + p.s) || GAY.test(p.t + p.s))) return pick(SAD_TIP, d);
  if ((p.k && h?.done?.(p.k, d)) || (h?.preg?.(d) && HEAVY.test(p.t + p.s)) || (h?.mourn?.(d) && GAY.test(p.t + p.s))) {
    const q = plainTip(d, b);
    return h?.preg?.(d) && HEAVY.test(q.t + q.s) ? pick(h.noYun ? PREG.filter(([t, s]) => !/宝宝|待产|小名|肚子|胃口/.test(t + s)) : PREG, d) : h?.mourn?.(d) && GAY.test(q.t + q.s) ? pick(SAD_TIP, d) /* 换来的那件也是热闹的（忌日前后） */ : q;
  }
  return p;
}
/** 忌日、做七前后七天，请客不往前排：写明是挨着谁的日子（盲审七 y30m-1：不声不响没了，看不出为什么）。当天自己就写着，给空。 */
export const mournNear = (h: Home | undefined, d: string): string => {
  if (!h?.mourn?.(d) || h.sad?.(d)) return '';
  const x = h.days.filter((v) => isMemo(v) && v.date > d && v.date <= plus(d, 7)).sort((a, b) => a.date.localeCompare(b.date))[0];
  return x ? `快到${x.name}` : '忌日刚过';
};
/** 白事没完不打头的：理发、喜事、搬家开业。 */
export const GLAD = /^(理发|剃胎头|满月|百日宴|宴客|结婚|嫁娶|婚嫁|订婚|搬家|开业|(室内)?装修)/;
/** 成年人才办的：本人不满十八的，宜里不列、不拿来举例（盲审六 x14f-2：十二岁看到「今天宜订婚，按你算」）。 */
export const GROWN_UP = /^(签约|订婚|定亲|结婚|嫁娶|婚嫁|领证|买房|开业|求子|上任|入职|借出|收养|外出经商|诉讼|打造首饰)/;
/** 宜的事按家里情况去掉几样：刚办完的；成了家的不说订婚、结婚；怀着的不说搬家、装修、动土、安床。 */
export const homeYi = (h: Home | undefined, d: string, yi: string[]): string[] => !h ? yi : h.yue?.(d) || h.away?.(d) ? []
  : yi.filter((l) => !(h.minor?.(d) && GROWN_UP.test(l)) && !h.done?.(l, d) && !(h.mourn?.(d) && /^宴客/.test(l)) && !(h.sad?.(d) && GLAD.test(l)) && !(h.wed && /^(订婚|结婚|嫁娶|婚嫁)/.test(l)) && !(h.preg?.(d) && /搬家|装修|动土|破土|安床|安门|安灶|修|拆/.test(l)));
