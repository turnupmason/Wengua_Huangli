/**
 * 家里的情况怎么改写「每天一句」（D-0042 第二节第 3 条）：忌日、定好的日子、怀孕、没满月、要开店、刚办完的。
 * 只此一处：今日页首句、「明天」那行、提醒、小组件都从这里取，不各说各的。
 */
import type { EventId } from './almanacShared';
import { dayNo, plainTip, type DayTip } from './dayTip';

export interface Home {
  /** 忌日、做七、定好的日子。sang：素净的说法。 */
  days: { name: string; date: string; sang?: boolean; event?: EventId }[];
  /** 这天还怀着。 */
  preg?: (d: string) => boolean;
  /** 这天还在月子里（孩子出生 42 天内，L05-G）。 */
  yue?: (d: string) => boolean;
  /** 定了开业的那天。 */
  open?: string;
  /** 已经开了业的那天。 */
  shop?: string;
  /** 当地放假：街上冷清，店里的事也歇一天。 */
  off?: (d: string) => boolean;
  /** 这件事（显示名）刚办完、刚看过病先别做，或已经定了哪天，别的天不推荐。 */
  done?: (label: string, d: string) => boolean;
  /** 只管刚办完、刚看过病的：定在今天的，宜忌里照样列。 */
  rest?: (label: string, d: string) => boolean;
  /** 这天按主事那位的宿曜不剃头、不剪指甲、不做新衣服（N11-2）。 */
  noCut?: (d: string) => boolean;
  /** 已经成家的，不再说订婚、结婚。 */
  wed?: boolean;
}

const next = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 记日子的（忌日、头七、百日、三周年），不是「办」的事。 */
const isMemo = (x: { name: string; sang?: boolean; event?: EventId }) => !!x.sang && !x.event && /忌日|七$|百日|周年|对年/.test(x.name);
/** 定的是一件小事：当天提一声就够，提醒也不提前 7 天说。 */
export const LITTLE = new Set<EventId>(['titou', 'muyu', 'yanke', 'caiyi', 'xiezhen']);

/** 当天或前一天有家里的事，头一句说它；没有给 null。day：页面上「今天」「明天」「这天」，提醒、小组件不带。都不带句号。 */
export function homeSay(h: Home | undefined, d: string, day = ''): { t: string; s: string } | null {
  if (!h) return null;
  const is = day && `${day}是`;
  const now = h.days.filter((x) => x.date === d).sort((a, b) => Number(isMemo(b)) - Number(isMemo(a)))[0];
  if (now) {
    if (isMemo(now)) return { t: now.name, s: `${is}${now.name}，上炷香，或者和家里人说说话` };
    if (now.event && LITTLE.has(now.event)) return { t: `定好了${now.name}`, s: `${day}定好了${now.name}，别忘了去` };
    return { t: `${now.name}的日子`, s: `${is}${now.name}的日子，${now.sang ? '慢慢来，累了就歇一歇' : now.event === 'qiuyi' ? '照医生说的来，放宽心' : now.event === 'kaoshi' ? '证件带好，沉住气' : '顺顺利利，要带的再看一眼'}` };
  }
  const e = next(d), eve = h.days.filter((x) => x.date === e && !(x.event && LITTLE.has(x.event))).sort((a, b) => Number(isMemo(b)) - Number(isMemo(a)))[0];
  if (!eve) return null;
  const on = day === '今天' ? '明天' : md(e);
  if (isMemo(eve)) return { t: `${md(e)}${eve.name}`, s: `${on}是${eve.name}，要备的先备好` };
  return { t: `${md(e)}${eve.name}`, s: `${on}${eve.name}，${eve.sang ? '要备的先备好，早点歇着' : eve.event === 'qiuyi' ? '证件、病历先找出来，早点睡' : eve.event === 'kaoshi' ? '证件、文具先放进包里，早点睡' : '日子早就定好了，要带的先备齐'}` };
}

/** 坐月子：只说歇着、搭把手、带宝宝，不说上班出门，不说看病吃药的话。二十多件，二十天里不重（D-0044）。 */
const YUE: [string, string][] = [
  ['适合多睡一会儿', '宝宝睡了，你也跟着歇一会儿'], ['适合拍张照', '给宝宝拍张照，一天一个样'], ['适合让人搭把手', '洗洗涮涮的活，交给家里人'],
  ['适合吃口热的', '饭趁热吃，别等忙完再说'], ['适合理证件', '给宝宝上户口的材料，先放一起'], ['适合少见客', '想来看宝宝的，先发照片给他们看'],
  ['适合记两笔', '宝宝几点吃、几点睡，记一记'], ['适合说说话', '累了就说出来，让家里人多分担'],
  ['适合晒晒被褥', '小被子、小衣服拿去晒一晒'], ['适合量量个头', '宝宝多重、多长，记一笔'], ['适合剪小指甲', '宝宝指甲长了，睡着时轻轻剪'],
  ['适合点点尿布', '尿布、湿巾还剩多少，点一点'], ['适合听听音乐', '放首轻快的歌，和宝宝一起听'], ['适合报个平安', '给爸妈发张宝宝的照片'],
  ['适合换换床单', '床单让家里人换，睡得舒服点'], ['适合理小衣服', '宝宝穿小了的，先收起来'], ['适合存好照片', '手机里宝宝的照片，备份一下'],
  ['适合喝碗热汤', '让家里人煲个汤，清淡点'], ['适合留个手印', '给宝宝留个小手印、小脚印'], ['适合开窗换气', '你和宝宝换个屋，开窗透透气'],
  ['适合看看疫苗本', '下回打疫苗是哪天，翻翻本子'], ['适合夸夸自己', '带宝宝不容易，对自己好一点'], ['适合分分工', '夜里谁起来喂，和家里人排一排'],
  ['适合回回祝福', '朋友发来的祝福，有空回一句'], ['适合理理奶瓶', '奶瓶、奶嘴看看要不要换新'],
];
/** 定了开业的：小事往店里靠。 */
const DIAN: [string, string][] = [
  ['适合列开业单子', '开业前要办的，列个单子对一对'], ['适合查查证照', '执照、收款码办到哪步了，问一声'], ['适合问问价钱', '进货多问两家，价钱比一比'],
  ['适合定价目表', '价目表写出来，念给朋友听听'], ['适合看看街坊', '去店附近走一圈，看看人流'], ['适合记开店账', '这几天花的钱，记到开店账上'],
  ['适合想想活动', '开业头几天做什么活动，先想好'], ['适合试试手艺', '招牌那一样，做给熟人尝尝'],
];
/** 开了业的，隔一天说一件店里的事；十二件轮完二十四天（D-0042 第八节，L06-C）。 */
const KAI: [string, string][] = [
  ['适合盘盘货', '货架、冰箱点一遍，缺的补上'], ['适合对对账', '这几天进出的账，对一对'], ['适合备备货', '卖得快的，多备一点'],
  ['适合想想活动', '下回做什么活动，先写两条'], ['适合问问老客', '跟常来的客人聊几句，听听意见'], ['适合擦擦招牌', '招牌、门口擦干净，灯看看亮不亮'],
  ['适合拍拍店里', '拍两张店里的照片，发出去'], ['适合清清积货', '放久了的，打个折清掉'], ['适合比比进价', '常进的几样，再问一家价钱'],
  ['适合排排班', '下周谁来谁歇，先排好'], ['适合谢谢帮手', '帮过忙的人，发个消息谢一声'], ['适合看看评价', '客人写的评价，看一遍，回一句'],
];
/** 当地放假那天，店里的事也歇一歇（L06-E：圣诞节街上的店都关着，叫人去看人流）。 */
const DIAN_OFF = { t: '适合歇一天', s: '店里的事先放放，陪陪家里人' };
/** 这天的小事说店里的：开业前天天说，开了业隔天说。 */
export const shopDay = (h: Home | undefined, d: string) => !!h && ((!!h.open && d < h.open) || (!!h.shop && d >= h.shop && dayNo(d) % 2 === 0));
/** 怀着孩子不说的小事：修补、钉墙、挪柜子。 */
const HEAVY = /修|补|钉|螺丝|柜|墙|搬|囤/;
const pick = (xs: [string, string][], d: string): DayTip => { const [t, s] = xs[dayNo(d) % xs.length]; return { d, t, s }; };
/** 这天那件小事，按家里情况换。b：建除那个字。 */
export function homeTip(h: Home | undefined, d: string, b: string, p: DayTip): DayTip {
  if (h?.yue?.(d)) return pick(YUE, d);
  if (h && shopDay(h, d)) {
    if (h.off?.(d)) return { d, ...DIAN_OFF };
    if (h.open && d < h.open) return pick(DIAN, d);
    const [t, s] = KAI[Math.floor(dayNo(d) / 2) % KAI.length];
    return { d, t, s };
  }
  if ((p.k && h?.done?.(p.k, d)) || (h?.noCut?.(d) && (p.k === '理发' || /新衣|新买的衣服/.test(p.t + p.s))) || (h?.preg?.(d) && HEAVY.test(p.t + p.s))) {
    const q = plainTip(d, b);
    return h?.preg?.(d) && HEAVY.test(q.t + q.s) ? { d, t: '适合早点休息', s: '忙完手头的，早点躺下歇着' } : q;
  }
  return p;
}
/** 宜的事按家里情况去掉几样：刚办完的；成了家的不说订婚、结婚；怀着的不说搬家、装修、动土、安床。 */
export const homeYi = (h: Home | undefined, d: string, yi: string[]): string[] => !h ? yi : h.yue?.(d) ? []
  : yi.filter((l) => !h.done?.(l, d) && !(h.wed && /^(订婚|结婚|嫁娶|婚嫁)/.test(l)) && !(h.preg?.(d) && /搬家|装修|动土|破土|安床|安门|安灶|修|拆/.test(l)));
