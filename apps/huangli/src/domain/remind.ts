/**
 * 手机提醒怎么排（D-0038 第四节）：全在本机，不经服务器；默认全关。这里只排时刻与文字，发送在 services/remind.ts。
 * 一个早上最多一条（D-0042 第八节）：同一个早上的并成一条，晚上也一样；定好的日子当天，用那一条代替每天一句。
 */
import { eveningAt } from './hourLabels';
import type { Memo } from './after';
import { aheadOf, callHome, clock } from './callHome';
import { placeName, ringHere } from './placeClock';
import { avoidLeft, leftOf, ringAt, saidAvoid } from './drive';
import { atDesk, errandOf, EVE_TIPS, shown } from './errand';
import { hushLeft } from './secret';
import { FAR_DAYS, isDay, leftSay } from './countdown';
import { dayOf, offNewYear } from './familyDays';
import { caiFang } from './ganzhi';
import { bigLeft, nice, onDay, type DigestDay } from './digest';
import { crossHours, dayGood, hourLead, nightHours, openHours } from './goodHours';
import { bigOff, howOff, nianOf, noBig, talkOf, type Talk } from './talk';
import { whyAsk } from './whyAsk';

/** daily：每天早上几点（HH:MM），没有就是不要。gods：要提醒的神诞（SHEN 的名字）。birth：家里的日子（生日、忌日、周年；原来只有农历生日，名字不改，旧设置照认）。fest：应景的日子。 */
/** wd：每天一句只在周几响（'1'＝周一……'7'＝周日，如 '13567'），没有就是天天（L03-8）。宝宝满月、百日、周岁并进 birth（L05-3），原来单独的 kid 读出时并过来。 */
/** 二月初二头牙、腊月十六尾牙，别的都叫做牙。 */
/**
 * 大事不宜的日子，早上的通知、订阅的日历也说一声，紧跟头一句（D-0047 第 3、119 条）。说到什么范围和今日页首句同一处定（digest.ts bigLeft）：
 * 首页说「大事另挑日子」的，这里也只说大事，不点一两件的名，也不说「别的不受影响」（N32-20：那天忌的有四十二件）；还有能办的写明是哪几件。
 * 说法在 talk.ts bigOff 一处轮，不说「凶」（D-0038）。say：前面那句，已经说到大事的不说两遍，只补能办的。
 */
export const bigSay = (x: Pick<DigestDay, 'd' | 'yi' | 'bad' | 'ok'>, say: string): string => {
  const left = bigLeft(x), can = left?.length ? left.slice(0, 2).join('、') : '';
  if (/大事|另挑|换一天|往后放/.test(say)) return can && /大事/.test(say) && !/冲/.test(say) ? `不过${can}还能办。` : '';
  return left ? `${can ? `${can}可以，别的大事${howOff(x.d)}` : bigOff(x.d)}。` : ''; // 和首页首句一个次序：先说能办的（r31j-2）
};
/**
 * 通知里「大事换一天」那半句任七天最多两回（D-0047 第 155 条：17 天说了 15 天，天天泼冷水）：冲他的那天在头一句里，照说；
 * 月忌、杨公忌、诸事不宜的，前六天和后六天里冲他的、前六天里别的重日子加起来不到两回才说；别的日子不说。当天有定好的大事，由那件事自己的提醒说。
 * 只看前后几天，不看哪天重排的，隔天再打开也不变。订阅的日历也照它（server/ical.ts）；页面、小组件照旧。
 */
export const bigDays = (ts: Talk[]): Set<string> => {
  const chong = ts.filter((t) => /今天冲/.test(t.say)).map((t) => t.d), bad = ts.filter((t) => t.bad && !chong.includes(t.d)).map((t) => t.d);
  return new Set(bad.filter((d) => chong.filter((c) => Math.abs(daysTo(c, d)) < 7).length + bad.filter((b) => b < d && daysTo(d, b) < 7).length < 2));
};
/** 一条四十五个字（r35h-1：平均 58 字、最长 100，她最想点的那个问题排在最后，锁屏看不到）。 */
export const LINE = 45;
/** 他自己走的那个钟点赶上要避的、冲他的：锁屏上说短，排在好钟点前面（盲审七：「避开」收成一份以后长了，这句被挤掉）。 */
const MINE_BAD = /^你 \d+ 点[^，]*走，(正赶上|这段|.时冲)/;
/** 每天那条的标题：锁屏上一行放得下 13 个字，长了截成「…」（繁体「十一月」还多一个字，模拟器 2026-12-25），所以不带数九数伏；过节的放不下就只说节。 */
export const dayTitle = (day: string, x: Pick<DigestDay, 'l' | 'n'>, /** 六曜，手机在日本时区才给（N36i） */ q = '') => {
  if (q) return [`农历${x.l} ${q}`, `${x.l} ${q}`, q].map((v, i) => [day, ...(i > 1 ? [x.n, v] : [v, x.n])].filter(Boolean).join('，')).find((v, i) => i > 1 || v.length <= 13)!; // 放不下的先省「农历」两个字，再省农历日子
  const t = `${day}，农历${x.l}`; return !x.n ? t : `${t}，${x.n}`.length <= 12 ? `${t}，${x.n}` : `${day}，${x.n}`;
};
/** 只留放得下的几句；大事、财神、避开、胎神、「要走的，几号好些」那句不丢。 */
const fitTo = (room: number, s: string) => { let n = room; return (s.match(/[^。？！]+[。？！]?/g) ?? []).filter((v) => /大事|财神|避开|胎神|点开定下/.test(v) || (n -= v.length) >= 0).join(''); };
/** 一句短的说法：冒号前那截；「小事放哪天」「平常事照常」不带。 */
const PLAIN = /(顺|缓一缓|适合[^：。]+)：.*$/;
export const headShort = (s: string): string => s.replace(PLAIN, '$1。').replace(/，(小事放|平常事|平常过|和宝宝照常|安心带宝宝).*$/, '。');
/** 几句话照说的次序排好，后面的数是先后：0 一定说，别的从小到大，放得下才说。先都按短的排，还有空再换成整句，最后才轮到 2（「也适合看部电影」）。had：前面已经有几个字。 */
type Said = [string, number][];
const packed = (xs: Said, had = 0): string => {
  const out: string[] = [], by = [...xs.entries()].sort(([, a], [, b]) => a[1] - b[1]);
  let left = LINE - had;
  const put = (i: number, s: string, must = false) => { const n = s.length - (out[i]?.length ?? 0); if (must || n <= left) { out[i] = s; left -= n; } };
  for (const [i, [s, n]] of by) if (n < 2) put(i, n ? headShort(s) : s, !n);
  for (const [i, [s, n]] of by) { if (n === 2) put(i, headShort(s)); if (out[i]) put(i, s); }
  return out.join('');
};
const CALM = ['照常过，', '平常事照做，', '平常日子照过，'];
/**
 * 睡前有问题的那几晚只留两句（r35h-1）：[明天怎样, 那个问题, 前面那句放不下时单说的问题（自己带「明天」）]。
 * 问月忌这类的不拿「忌」开头，「明天照常过」和问题连成一句（N23g-3），换着说；真有宜的、冲他的，还是先说那一句。tip：那天的小事，不算宜的。big：这一晚轮到说大事（bigDays、bigSay，和首页同一处定），带上「大事改天」（N32i-5）。
 */
const nightAsk = (q: string, head: string, tip = '', big = ''): string[] => {
  const calms = CALM.map((v) => `${v}${big && '大事改天，'}`), calm = PLAIN.test(head) || (tip && head.includes(tip)) ? calms[q.length % 3] : '', how = head.replace(PLAIN, '$1。').replace('；大事另挑日子', '');
  const ask = (c: string, to = c && '明天') => q.replace(/^今天(?:是|逢)(杨公忌|月忌|破日)，(什么都不宜)?/, (_m, n: string, no?: string) => `${to}${c}老黄历里叫${n}，${no ? '样样不挑' : ''}`).replace(/^今天是(.+?前一天)，为什么也要避？$/, `明天${c}是$1，老黄历里叫什么？`);
  return ask('') === q ? [how, q.replace(/今天/g, '明天')] : [calm ? '' : how, ask(calm, calm || !/明天/.test(how) ? '明天' : '') /* 「腊月廿三：北方小年，送灶君照常」没说是哪天 */, ask(calms[q.length % 3])];
};
export const yaName = (lunar: string) => (/^二月初二/.test(lunar) ? '头牙' : /^(腊|十二)月十六/.test(lunar) ? '尾牙' : '做牙');
export interface RemindSet { /** 只要这一通给家里的电话说一声：那天的日期（r17i-4：点了除夕打电话，别把一年的节都排上） */ call?: string; daily?: string; wd?: string; picked?: boolean; moon?: boolean; /** 初一、十五当天早上也说（r05e-3） */ moonAm?: boolean; /** 自己改过的钟点：前一晚、当天（r05h） */ moonAt?: string; moonAmAt?: string; /** 初二、十六做牙（r18-30-4） */ ya?: boolean; birth?: boolean; fest?: boolean; /** 周日晚上说一句下周（D-0043） */ week?: boolean; /** 理发过四周说一声（N03-4） */ cut?: boolean; /** 我家九宫格：每个月换的那天上午说换到哪边 */ fang?: boolean; gods?: string[]; /** 和 TA 合适见的前一晚说一声（N17-5）：没动过的跟着每天一句，关掉记 off */ ta?: true | 'off'; /** 看病、手术这类锁屏上写明是什么事（10g-A），默认不写 */ full?: boolean; /** 打开了：怀孕的事（胎神、预产期、产检）不上锁屏、桌面；默认照旧写（D-0042、D-0044，盲审七 y56f-5） */ yun?: boolean; /** 家里哪天送灶：廿三、廿四（N15-5） */ zao?: '23' | '24' }
/** at 是手机当地的「YYYY-MM-DDTHH:MM」；hash 点开去哪一页；daily 每天一句那条（取不到新的时候留着不清）。 */
export interface Notice { at: string; title: string; body: string; hash: string; daily?: true; /** 哪天说都行的（婚礼先办什么、谁随了多少、过年安排）：那个早上已有别的就往后挪一天，不并成别人末尾半句；给挪到那天的标题 */ move?: (d: string) => string; /** 说的是定好的哪几件（名字|日子）：卡上「到时会提醒你」照它写（services/remind.ts ringsOf） */ of?: string[]; /** 往后挪的那条的记号，跟着排进手机（并成一条的一起带着）：隔天重排时手机里已经没有它，就是响过了 */ wait?: string[] }
export interface LunarDay { name: string; date: string; lunar: string; /** 不叫「神诞」的（初五迎财神） */ what?: string }
/** 家里的一个日子（services/homePlan.ts homeDays）。title「奶奶的农历生日」；lunar「腊月二十」；note「三周年」；tell 提前说的那天；early「想周末提前过，选…」；sang 忌日、做七；kid 宝宝满月、百日、周岁，要做的一句；care 备什么、几点（familyDays.ts careOf），chong 冲到家里谁。 */
/** 开了任一样提醒的；只选过哪天送灶、周几响、写不写明是什么事的不算。 */
export const anyOn = ({ zao: _z, wd: _w, full: _f, yun: _y, moonAt: _a, moonAmAt: _b, ta, ...r }: RemindSet) => ta === true || Object.values(r).some(Boolean);
export interface HomeDay { near?: boolean; /** 不满 18 岁的孩子 */ child?: boolean; /** 自己记的「拜的神」 */ god?: boolean; /** 「别的」：只报日子，不叫人吃饭 */ plain?: boolean; /** 「今天和 TA」记着的那位 */ ta?: true; title: string; date: string; tell: string; lunar?: string; note?: string; early?: string; sang?: boolean; birth?: boolean; kid?: string; care?: string[]; /** 就是那天才说的几句（忌日几点上香） */ on?: string[]; chong?: string }
/** 位子不够时谁先占：0 当天、前一晚这类误不得的，1 提前几天说的，2 初一十五、神诞、应景，3 每天一句。 */
export type Rank = 0 | 1 | 2 | 3;

const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 苹果每个 App 最多排 64 条，留几条余地；放不下的下次打开 App 再排。先给定好的日子、家里的日子、宝宝的日子，剩下的才给别的（D-0040 第六节：按时间截会把几个月后的生日挤掉）。 */
export const MAX_NOTICES = 60;

/**
 * now：手机当地的「YYYY-MM-DDTHH:MM」。clash：这天冲不冲主事的人（给出称呼）。tai：家有孕妇，这天胎神在哪一句。moons：往后一年的初一、十五。
 * picked 的 week、eve：前 7 天、前一晚要备的事；hour：最好的一段钟点（空的＝这件事不挑钟点，没有＝没去问），chong：冲到家里谁，都是不带句号的一句。more：办完以后、下一件、应景（services/homePlan.ts）。
 */
/** far：要早办的几件，提前 FAR_DAYS 天说一次；still：做七这类只记日子的、理发这类小事，不用提前 7 天说；set：哪天定下的，定下当天不催（N14-4）。 */
export interface PickedDay { /** 上回记的那句（钓鱼：在哪、几斤），前一晚带出来；自己勾了不写是什么事的不带 */ last?: string; /** 按他家算这天是凶（services/picked.ts badPicks）：不说「顺顺利利」；ask：问换不换，点开去哪 */ bad?: { ask?: string }; /** 只是记着哪天的（出成绩、发工资、付款）：提前几天、说哪句（after.ts memoOf） */ memo?: Memo; /** 屏上怎么叫：给宝宝办周岁请客的，和周岁那天分开（N19-4） */ show?: string; /** 不想让旁人看见的（domain/secret.ts）；own：自己勾的「不写是什么事」，开了「写明」也照样不写 */ hide?: true | 'own'; name: string; event?: string; /** 办事地和手机不是一个钟点的，那边的时区（placeClock.ts farZone） */ zone?: string; date: string; hash: string; sang?: boolean; still?: boolean; small?: boolean; set?: string; /** 三个月以前就要办的：定下三天后说，还远的每两个月再说一次（N04-1）；d90：提前三个月 */ now?: string[]; d90?: string[]; far?: string[]; d14?: string[]; week?: string[]; eve?: string[]; hour?: string; chong?: string; /** 自己填的几点走（N12-6） */ go?: string; /** 常跑车的出车日：避开几点那一句（N12-2、r03h-2），只当天早上说 */ drive?: string }
/** 几点以后响的算晚上，说的是明天（D-0042 第六条）。 */
/** 和 TA 合适见的日子怎么说：加 TA 的那页、提醒页同一句（35h-3）；真的不超三回见 domain/duo.ts duoNotes。 */
export const TA_RING = '合适的前一晚说一声，一周最多三回。';
export { eveningAt };
const BAI = '香烛果品今晚先备好。';
/** 初一十五、做牙，一样一句的各备三种，一周一换。 */
const MOON_EVE = [['要拜神、上香、吃斋的，今晚先备好。', '香、水果今晚摆出来，明早不慌。', '吃斋的，明天的菜今晚想好。'], ['香、水果看一眼还够不够；吃斋的，明天的菜今晚想好。', '要上香的，香和水果今晚先备好。', '明天要拜神、吃斋的，今晚先买好菜。']];
const MOON_DAY = ['记得上香、吃斋。', '上炷香，今天吃素的别忘了。', '要拜神、吃斋的，就是今天。'];
const YA_EVE = ['拜土地公的，香烛供品今晚先备好。', '香烛、水果、糕点，今晚看一眼齐不齐。', '拜土地公的供品今晚先买好，明天不赶。'];
type Out = Notice & { /** 自己定的钟点：不和同一晚的并到 8 点去 */ own?: true; rank: Rank; small?: boolean; /** 和别的并成一条时说的一句（初一十五带上要做什么） */ tail?: string; /** 忌日、做七：后面不接每天一句 */ hushed?: true; /** 每天一句：和别的并成一条时只说这几句，放得下才说 */ say?: Said };
const slot = (at: string) => `${at.slice(0, 10)}${eveningAt(at.slice(11)) ? '晚' : '早'}`;
const stop = (s: string) => (/[。？！]$/.test(s) ? s : `${s}。`);
/** 一周换一句的，照第几周轮：隔天重排还是那一句，三句一轮，二十一天才碰上同一句。 */
const turn = (xs: readonly string[], d: string) => xs[Math.floor(Date.parse(d) / 6048e5) % xs.length];
const eveTip = new RegExp(EVE_TIPS.join('|').replace(/今晚/g, '[今明]晚'));
/** 好时辰那半句七天轮着说，连着两条不是同一个尾巴（r14-J：一个月二十多条都是「平常办事好时辰 N 点」）。前半、后半；钟点夹中间。 */
const HOURS_SAY: [string, string][] = [['平常办事好时辰 ', ''], ['平常办事挑 ', ''], ['办事的好钟点在 ', ''], ['平常办事，放在 ', ''], ['平常的事放 ', '办'], ['办平常事，', '最好'], ['平常办事，', '正合适']];
export const hoursSay = (h: string, d: string, hold?: boolean, /** 前面刚说「平常办事顺」 */ said?: boolean) => ((x) => `${x[0]}${h}${x[1]}。`)(hold ? [`${hourLead(true)} `, ''] : said ? HOURS_TOO[Math.floor(Date.parse(d) / 864e5) % 2] : HOURS_SAY[Math.floor(Date.parse(d) / 864e5) % HOURS_SAY.length]);
const HOURS_TOO: [string, string][] = [['钟点挑 ', ''], ['办事的好钟点在 ', '']];
/** 认出那半句，第一组是钟点「7–9、11–15 点」。 */
export const HOURS_SAID = new RegExp(`(?:${[...HOURS_SAY, ...HOURS_TOO].map((x) => x[0]).join('|')}|${hourLead(true)} |。挑 )([\\d:–、]+ 点)`);
/** 一周换一句，四句一轮，隔二十二天以上才碰上：月初、月底各回一趟家，不说一字不差的（round13-M）。 */
const EARLY = ['要备的明晚抽空办好', '要准备的，明晚先弄好', '要备的，明晚列个单子', '要用的，明晚先归到一处'];
/** 晚上说后天的事：不叫人今晚就备好，写明晚，和首页那句、单子上的「前一晚」是同一个时候（39i-2）；第二天晚上那条再说「今晚先备好」。 */
export const early = (s: string, d = '1970-01-01') => { const v = turn(EARLY, d); return s.replace('要备的先备好', v).replace(eveTip, v); };
/** 不写是什么事的：七天前、前一晚、当天各说各的，不是一字不差三遍「点开看」（10g-A、10g-D）。 */
const HIDDEN: Record<number, readonly string[]> = {
  7: ['要先备的、先约的，点开看。', '要先办什么，点开看一眼。', '不急，先点开看一眼要备什么。'],
  1: ['要备的点开对一遍，早点休息。', '要带什么，点开看一眼。', '该备的备好，今晚睡个好觉。'],
  0: ['照记好的来，不着急。', '不赶，慢慢来。', '慢慢来，一样样办。'],
};
/** 这件事没有要备的单子：不叫人点开去看（N23h-2、r34）。 */
const HIDDEN_BARE: Record<number, readonly string[]> = { 7: ['日子记着呢，到时再说一声。', '不急，前一晚再告诉你。'], 1: ['早点休息，明天慢慢来。', '不赶，今晚睡个好觉。'], 0: HIDDEN[0] };
/** 忌日、做七的前一晚。 */
const SANG_EVE = ['香、水果、清茶，今晚先备好。', '香烛、水果今晚先拿出来，明天不慌。', '生前爱吃的做哪几样，今晚先想好；香、清茶也看一眼。'];
const SANG_LEAD = ['要回去看看的，可以先安排。', '家里有谁一起来，先说一声。', '回不去的，在家上炷香也一样。'];
const BIRTH_EVE = ['蛋糕、长寿面今晚想好，明天早点订。', '想吃什么、送点什么，今晚先想好。', '礼物今晚备好，明天早点说声生日快乐。'];
/** 满月、百日、周岁：[前一晚, 当天]。 */
const KID_SAY: [RegExp, string, string][] = [[/满月$/, '要剃胎头、请客的，东西今晚先备好。', '恭喜。抱一抱，拍张满月照。'], [/百日$/, '穿哪件、在哪儿拍，今晚先想好。', '恭喜。拍张百日照，和家里人吃顿饭。'], [/周岁$/, '抓周要摆的书、笔、算盘，今晚先备齐。', '恭喜。抓周那会儿记得拍下来。']];
const kidSay = (h: HomeDay, k: 1 | 2) => (/^已经定好/.test(h.kid ?? '') ? `${k > 1 ? '恭喜。' : ''}${h.kid}。` : KID_SAY.find(([re]) => re.test(h.title))?.[k] ?? `${k > 1 ? '恭喜。' : ''}${h.kid}。`);
/** 家里的日子前一晚要备什么（N26g-1、N17g-9、N04g-3）。 */
function eveSay(h: HomeDay, on: string): string {
  if (h.sang) return `${on}${turn(SANG_EVE, h.date)}`;
  if (h.kid) return kidSay(h, 1);
  if (h.child) return '蛋糕、蜡烛今晚想好，明天早点订。';
  if (h.birth) return /^你的/.test(h.title) ? '想怎么过，今晚想好。' : h.ta ? '礼物、蛋糕今晚备好，明天早点说声生日快乐。' : turn(BIRTH_EVE, h.date);
  return h.plain ? (isDay(h.title) ? '想怎么过，今晚先想好。' : '要带的、要备的，今晚先放好。') : '去哪儿吃、送点什么，今晚先想好。';
}
/** 句子里提到前面已经说过的那件事，就不说这一句（N25g-5：一条里「周六订婚……后天订婚」）。by 从哪断开。 */
const rest1 = (s: string, said: string, names: string[], by = /[^。？！]+[。？！]?/g) => { const xs = names.filter((n) => said.includes(n)); return (s.match(by) ?? []).filter((v) => !xs.some((n) => v.includes(n) && !names.some((m) => m !== n && m.includes(n) && v.includes(m)) /* 说过搬家，搬家酒照说 */)).join(''); };
/** 同一个早上、同一个晚上的并成一条：最要紧的做标题，别的接一句，按最早那个钟点响。rung：每天一句今天已经响过的那一段；names：定好的、家里的叫什么。 */
function oneEach(xs: Out[], rung: Map<string, string>, names: string[]): Out[] {
  const by = new Map<string, Out[]>();
  for (const x of xs) { const k = x.own ? `${x.at}自` : slot(x.at); by.set(k, [...(by.get(k) ?? []), x]); }
  return [...by].map(([k, g]) => {
    const [a, ...rest] = g.sort((x, y) => x.rank - y.rank || Number(!!x.small) - Number(!!y.small) || x.at.localeCompare(y.at));
    if (!rest.length && !rung.has(k)) return a;
    const at = [...g.map((x) => x.at), ...(rung.has(k) ? [rung.get(k)!] : [])].sort()[0];
    // 要紧日子当天的那条不夹一句过年安排，腊月十九那条还会说
    const more = rest.filter((x) => !x.say && x.title !== a.title && !x.title.endsWith('的提醒设好了') /* 只在单独响时说；接在「在一起十周年，今晚先想好。」后面没头没脑 */ && rest1(x.title, a.title, names) && !((a.rank === 0 || a.daily) && (x.hash === '#/guonian' || (x.rank === 2 && /还有 \d+ 天/.test(x.title)) /* 今天回娘家，后面不挂一句初五还有 3 天（N22f-9） */))), daily = rest.find((x) => x.say);
    const wait = [a, ...more.slice(0, 2)].flatMap((x) => x.wait ?? []), of = [a, ...more.slice(0, 2)].flatMap((x) => x.of ?? []);
    const body = `${a.body}${more.slice(0, 2).map((x) => (x.hash === '#/zhou' ? `下周：${rest1(x.body, a.title, names, /[^，。]+[，。]?/g).replace(/，$/, '。')}` /* 只剩「下周怎么安排。」像话断了（N38f-3） */ : x.tail ?? stop(x.title))).join('')}${more.length > 2 ? `另外还有 ${more.length - 2} 件。` : ''}`;
    // 接在「外公的忌日还有 3 天」后面的大事写明哪天，不像是叫他把忌日换一天
    const say = daily && !a.hushed && packed(daily.say!.map(([s, n]) => [rest1(s, a.title + body, names), n]), body.length).replace(/^((?:不少|大?多数)?大事)/, `${a.at.slice(11) < '15' ? '今天' : '明天'}$1`);
    return { ...a, at, body: `${body}${say ?? ''}`, ...(wait.length ? { wait } : {}), ...(of.length ? { of } : {}), ...(say ? { say: daily!.say, daily: undefined } : {}) };
  });
}
/** work：放长假的那天换成放假前最后一个上班日（r14-A）；talks：每天那句说什么（domain/talk.ts，services/talk.ts 照手机里说过的排好），没给就照通用的排；far：常跑长途的，只给避开的钟点。 */
export function notices(r: RemindSet, now: string, src: { days: DigestDay[]; picked: PickedDay[]; home?: HomeDay[]; /** 除夕那天 */ xi?: string; /** 手机里还排着没响的那几条的记号（wait） */ waits?: Set<string>; moons?: LunarDay[]; /** 初二、十六 */ yas?: LunarDay[]; gods?: LunarDay[]; more?: (Notice & { rank: Rank; /** 说的是「这会儿」，不和同一早上的并到前面去 */ own?: true })[]; clash?: (d: DigestDay) => string; tai?: (d: string) => string; work?: (d: string) => string; talks?: Talk[]; /** 前八天排过的那几句 */ past?: Talk[]; far?: (d: string) => boolean; ta?: { d: string; date?: string; title: string; body: string; home?: true }[]; /** 常看的小事（理发、签约）挑中的就是这天：早上那句带一声（N36-G） */ fit?: Record<string, string>; /** 六曜，手机在日本时区才给 */ yao?: (d: string) => string }): Notice[] {
  const out: Out[] = [];
  const add = (rank: Rank, x: Omit<Out, 'rank'>) => out.push({ ...x, rank });
  const work = src.work ?? ((d: string) => d);
  const night = eveningAt(r.daily);
  const morning = (!night && r.daily) || '08:00';
  const bigDay = new Set<string>();
  const dark = (p: PickedDay) => !!p.hide && !(r.full && p.hide !== 'own');
  const todo = (xs?: string[]) => (xs?.length ? `${xs.join('；')}。` : '');
  // 家有孕妇的，每天头一句先说胎神在哪（L05-2）；要紧日子那条代替每天一句，也带上
  const taiSay = (d: string) => { const t = r.daily ? src.tai?.(d) : ''; return t ? `${eveningAt(r.daily) && !bigDay.has(d) ? '明天' : '今天'}${t}。` : ''; };
  /** 哪天提前说过哪一件：那天每天一句末尾不再倒数。 */
  const told = new Set<string>();
  if (r.picked) for (const p0 of src.picked) {
    const p = p0.show ? { ...p0, name: p0.show } : p0;
    const { hash } = p, put = (rank: Rank, x: Omit<Out, 'rank'>) => add(rank, { ...x, of: [`${p0.name}|${p0.date}`], ...(p0.zone && !rank ? { at: ringHere(x.at, p0.zone), title: `${placeName(p0.zone)}${x.title}` } : {}) /* 前一晚、当天那两条照那边的钟点响，写明是国内的今天、明天 */ });
    if (dark(p)) { // 锁屏上只说有件事，几天、哪天都不带事名（N20-4）
      bigDay.add(p.date);
      for (const n of p.memo?.at ?? (p.still ? [1, 0] : [7, 1, 0])) {
        const at = n > 1 ? '10:00' : n ? '20:00' : morning;
        const d = n > 1 ? work(plus(p.date, -n)) : plus(p.date, -n);
        if (d !== p.set || n < 2 /* 今天定明天的，晚上 8 点还没到，照样说一声（盲审七 y10f-4） */) { told.add(`${p.name}|${d}`); put(n > 1 ? 1 : 0, { at: `${d}T${at}`, title: hushLeft(daysTo(p.date, d)), ...(p.bad?.ask && n ? { body: '这天要不要换，点开再看一眼。', hash: p.bad.ask } : { body: turn(((n > 1 ? p.week : p.eve)?.length ? HIDDEN : HIDDEN_BARE)[n > 1 ? 7 : n], p.date), hash }) }); }
      }
      continue;
    }
    if (p.memo) { // 出成绩、发工资、付款：不是去办事，不说「顺顺利利」「东西备好」（H2）
      const { at: ns } = p.memo;
      bigDay.add(p.date);
      for (const n of ns) {
        const d = n > 1 ? work(plus(p.date, -n)) : plus(p.date, -n);
        if (d === p.set && n) continue;
        told.add(`${p.name}|${d}`);
        const say = (n > 1 ? undefined : n ? p.memo.eve : p.memo.day) ?? p.memo.say;
        put(n > 1 ? 1 : 0, { at: `${d}T${n > 1 ? '10:00' : n ? '20:00' : morning}`, title: leftSay(p.name, daysTo(p.date, d)), body: `${n ? `${dayOf(p.date, d)}。` : taiSay(d)}${say ? `${say}。` : n ? '' : '别忘了。'}`, hash });
      }
      continue;
    }
    if (p.drive === undefined) bigDay.add(p.date);
    // 挑好的钟点几点开始；当天那条赶在它前一小时；5–7 点的 5 点整响、不迟过钟点（盲审三 t03m-3：6 点响已过了一半），前一晚也说清
    const from = p.go ? Number(p.go.slice(0, 2)) : Number(/^(最要)?避开/.test(p.hour ?? '') ? 24 /* 那是要避的，不是挑的（32j-1） */ : /(\d+)–\d+ 点/.exec((p.hour ?? '').replace(/^上午 7–11 点没有吉时，/, ''))?.[1] ?? 24);
    const dayAt = /天没亮/.test(p.hour ?? '') && !p.go ? morning /* 几点走没说的，不拿 5–7 点把人叫醒（r25-A2） */ : p.go ? ringAt(p.go, night ? undefined : r.daily) : atDesk(p.name, p.event) ? morning /* 人家八九点才上班（D-0047 第 131 条） */ : from < 5 ? morning : [morning, `${String(Math.max(5, from - 1)).padStart(2, '0')}:00`].sort()[0];
    if (p.drive !== undefined) continue; // 出车的在下面说
    const cai = /收账|要账|买彩票/.test(p.name) ? `财神在${caiFang(p.date)}。` : ''; // p04d-2
    const best = `${cai}${p.hour ? `${p.hour}${from < 7 && !p.zone ? '，要赶早的今晚先定好闹钟' : ''}。` : ''}${p.chong ? `${p.chong}。` : ''}`;
    const swap = p.bad?.ask && !p.sang ? '按你家的生日重算，这天不好了，要换的点开挑一天。' : '';
    const lead = (n: number, body: string, move = false) => {
      const d = n === 100 ? plus(p.date, -n) : work(plus(p.date, -n));
      if (d === p.set || (p.set && daysTo(d, p.set) === 1 && n < 14)) return; // 刚定下的第二天不响：昨晚自己定的，他记得（r17-N5）
      told.add(`${p.name}|${d}`);
      put(1, { at: `${d}T${/考试|面试/.test(p.name) ? '20:00' : '10:00'}` /* 考试的多半在上课、上班（N07-I） */, title: leftSay(p.name, daysTo(p.date, d), p.sang), body: `${dayOf(p.date, d)}${swap ? `。${swap}` : body}`, hash: swap ? p.bad!.ask! : hash, ...(move ? { move: (v: string) => leftSay(p.name, daysTo(p.date, v), p.sang) } : {}) });
    };
    if (p.now && p.set) {
      // 没勾的几样每三周问一回（N04g-1：两个月没声音，酒店、名单没人再提）；都办好了只说一次。过年那几天不问，挪到初八后；婚事挪到除夕前三天，两家过年要见面（N04h-1）
      const next = plus(p.date, -(p.d90 ? 90 : FAR_DAYS)), xi = src.xi, wed = /婚/.test(p.name), ds: string[] = [];
      for (let d = plus(p.set, 3); daysTo(next, d) > 14; d = plus(d, 21)) { const v = xi && Math.abs(daysTo(d, xi) - 2) < 6 ? plus(xi, wed && daysTo(xi, p.set) > 5 ? -3 : 9) : d; if (daysTo(next, v) > 14) ds.push(v); }
      const eat = (d: string) => { if (wed && xi && d < xi && daysTo(xi, d) < 8) return '过年两家见面，把客人名单对一遍。'; const xs = wed && xi && d < xi && daysTo(xi, d) < 35 ? src.days.filter((x) => x.d > d && x.d < xi && /[六日]/.test(x.w) && x.yi.includes('请客吃饭')).slice(0, 2) : []; return xs.length ? `年前想请两家吃顿饭的，${xs.map((x) => `${md(x.d)}（${x.w}）`).join('、')}合适。` : ''; };
      ds.forEach((d, i) => { if (p.now!.length) lead(daysTo(p.date, d), i ? `。还没勾的：${todo(p.now)}办好哪样，点开勾一下。${eat(d)}` : `。现在就能办的：${todo(p.now)}`, true); else if (i === ds.length - 1) lead(daysTo(p.date, d), '。先办的几件都办好了，到下一段再告诉你。', true); });
    }
    // 定得早的领证、婚礼、搬家，满一百天时轻轻说一声（p13）
    if (!p.now && !p.d90?.length && /领证|订婚|婚礼|结婚|搬家/.test(p.name) && p.set && daysTo(p.date, p.set) > 115) lead(100, '。日子记着呢，不用忙。');
    if (p.d90?.length) lead(90, `。提前三个月，该办的：${todo(p.d90)}`);
    if (p.far?.length) lead(FAR_DAYS, `。这几件先办起来：${todo(p.far)}`);
    if (p.d14?.length) lead(14, `。先办这几件：${todo(p.d14)}`);
    // 去程、返程一起定的：出发以前只说一条，带上哪天回；人还没走，不数返程（r25h-6）
    const trip = p.event === 'chuxing' ? src.picked.filter((x) => x.event === 'chuxing' && (p.name === '返程' ? x.name !== '返程' && x.date < p.date : x.name === '返程' && x.date > p.date) && Math.abs(daysTo(x.date, p.date)) <= 30) : [], back = p.name === '返程' ? undefined : trip.map((x) => x.date).sort()[0];
    if (!p.still && !(p.name === '返程' && trip.some((x) => x.date >= plus(p.date, -7)))) lead(7, `${p.sang ? '' : shown(p.name)}${back ? `，${md(back)}返程` : ''}。${todo(p.week) || (p.week ? '该办的都勾好了，到时候再说一声。' : '前一晚再说一声，几点好也写上。')}`);
    if (p.sang) { // 丧事（出殡、头七）：不说「顺顺利利」（y3-N9、z9-N9）
      put(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1, true), body: `${md(p.date)}。${best}${todo(p.eve) || '要备的今晚先备好，早点休息。'}`, hash });
      // 赶在定的时辰前一小时；7 点以前办的，那天不响，前一晚已经说了（盲审五 w51m-3）
      if (from >= 7) put(0, { at: `${p.date}T${[morning, `${String(from - 1).padStart(2, '0')}:00`].sort()[0]}`, title: leftSay(p.name, 0, true), body: best || '慢慢来，累了就歇一歇。', hash });
      continue;
    }
    const small = !!p.small, e = errandOf(p.name, p.event);
    // 没有单子的说这件事今晚能动手做的那句；都勾好了的不再叫他备（errand.ts）
    put(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(shown(p.name), 1), body: `${swap}${best}${p.last && !dark(p) ? `上回：${p.last}。` : ''}${todo(p.eve) || (p.eve ? '单子都勾好了，早点休息。' : `${e.eve}。`)}`, hash, small });
    put(0, { at: `${p.date}T${dayAt}`, title: leftSay(shown(p.name), 0), body: `${taiSay(p.date)}${p.bad ? '照准备好的来，慢慢办' : e.day}。${p.hour && (p.go || from >= 7) ? `${p.hour}。` : from === 5 && dayAt < '07' && !/天没亮/.test(p.hour ?? '') ? '挑好的 5–7 点，这会儿正当时。' : ''}${cai}`, hash, small });
  }
  // 常跑车的，出车那天早上说跑长途避开几点、他那个钟点怎样（N12-2、r03h-2），和首页头一句同一句；代替每天一句
  if (r.picked || r.daily) for (const p of src.picked) if (p.drive !== undefined) {
    const eve = night && !p.go; // 每天那句定在晚上的，前一晚说明天
    const at = eve ? `${plus(p.date, -1)}T${r.daily}` : `${p.date}T${p.go ? ringAt(p.go, night ? undefined : r.daily) : morning}`;
    const say = eve ? p.drive.replace(/今天/g, '明天') : avoidLeft(p.drive, Number(at.slice(11, 13)) /* 响的时候已经过了的不写 */);
    bigDay.add(p.date);
    add(0, { at, title: `${eve ? '明天' : '今天'}${p.name}`, body: `${taiSay(p.date)}${say || '路上顺利'}。`, hash: p.hash, of: [`${p.name}|${p.date}`] });
  }
  if (r.birth) for (const h of src.home ?? []) {
    // 拜的神（N15-1）：前一晚说一声备东西，不挪日子，不说长寿面
    if (h.god) { add(2, { at: `${plus(h.date, -1)}T20:00`, title: `明天是${h.title}`, body: `农历${h.lunar}。${BAI}`, hash: `#/wode?d=${h.date}` }); continue; }
    const hash = `#/wode?d=${h.date}`; // 直接到这一行，点开就是备什么、几点好
    const wk = `周${'日一二三四五六'[new Date(`${h.date}T00:00:00Z`).getUTCDay()]}`;
    const when = `${[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，')}`;
    bigDay.add(h.date);
    const eve = plus(h.date, -1), early = h.tell < eve;
    // 前一晚一定说一声，写上要备什么，不用另开每天一句（N26g-1）；每晚响的跟那条一起响，不说两遍。
    // 人在美洲的：国内已经是正日子，这边还是前一晚，那时打最合适（r37-1）
    if (h.birth && !h.near && !/^你的/.test(h.title) && aheadOf(h.date) <= -12) add(0, { at: `${eve}T20:00`, title: `国内已经是${h.title}`, body: `现在打个电话正好，国内比这边早 ${Math.floor(-aheadOf(h.date))} 小时，那边已经是${md(h.date)}。`, hash });
    else add(0, { at: `${eve}T${night ? r.daily : '20:00'}`, title: leftSay(h.title, 1, true), body: eveSay(h, todo(h.on)), hash, ...(h.sang ? { hushed: true as const } : {}) });
    if (h.kid) {
      if (early) add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）。${h.kid}。`, hash });
      add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: `${taiSay(h.date)}${kidSay(h, 2)}`, hash });
      continue;
    }
    // 忌日、做七只平平说一句，不挪日子
    if (early && !/[二三四六]七$/.test(h.title) /* 七天一回，前一晚、当天都说，不再提前三天说（5.11） */) add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）${when && `，${when}`}。${h.sang ? `${todo(h.care?.filter((x) => !/^上香/.test(x)))}${turn(SANG_LEAD, h.date)}` : `${h.early && !src.picked.some((p) => h.early!.includes(`选${md(p.date)}`)) /* 那天搬家的，不叫他那天提前过 */ ? `${h.early}。` : ''}${h.birth && !h.near && !/^你的/.test(h.title) && callHome(h.date) ? `${callHome(h.date)}。` : ''}`}`, hash });
    add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), ...(h.sang ? { hushed: true as const } : {}), body: h.sang ? `${when && !/^[头二三四五六七]七/.test(h.note ?? '') && !/过世当天/.test(when) ? `${when}。` : ''}${todo(h.on) || '上炷香，或者和家里人说说话。'}` : h.birth ? `${when && `${when}。`}${/^你的/.test(h.title) ? '生日快乐，吃碗长寿面。' : h.child ? '蛋糕、蜡烛摆上，拍张照。' : `一起吃碗长寿面${h.near ? '' : '，不在身边的打个电话'}。${h.near ? '' : aheadOf(h.date) <= -12 ? `国内这会儿是${clock((Number(morning.slice(0, 2)) - aheadOf(h.date)) % 24)}，${Number(morning.slice(0, 2)) - aheadOf(h.date) < 22 ? '昨晚没打的，现在就打' : '昨晚没打的，先发条消息'}。` : callHome(h.date) && `${callHome(h.date)}。`}`}` : /结婚|领证|在一起/.test(h.title) ? '恭喜。今晚一起吃顿饭吧。' : !h.plain ? '日子记着呢，一起吃顿饭吧。' : isDay(h.title) ? '日子记着呢，好好过。' : '别忘了。', hash });
  }
  out.push(...(src.more ?? []));
  const day = night ? '明天' : '今天';
  const rung = new Map<string, string>(), memo = new Set(src.picked.filter((p) => p.memo).map((p) => p.date));
  const talks = new Map((src.talks ?? src.days.map((x) => talkOf(x, undefined, { who: src.clash?.(x), tai: src.tai?.(x.d), far: src.far?.(x.d) }))).map((t) => [t.d, t])), heavy = bigDays([...(src.past ?? []).filter((t) => !src.days.some((x) => x.d === t.d)), ...talks.values()]);
  // 哪天说都行的几条：过了原来那天、手机里又没排着的，就是响过了；没响的从今天起找一个空着的早上
  const am = !!r.daily && !night, rings = (d: string) => am && (!r.wd || r.wd.includes(String(new Date(`${d}T00:00:00Z`).getUTCDay() || 7)));
  const seven = (src.home ?? []).filter((h) => h.sang && /七$/.test(h.title)).map((h) => h.date).sort().pop() ?? ''; // 做七没做完的，不问「为什么」
  if (r.daily) for (const x of src.days) {
    const on = night ? plus(x.d, -1) : x.d, at = `${on}T${r.daily}`, t0 = ((v) => (v && !heavy.has(x.d) ? { ...v, say: noBig(v.say), brief: noBig(v.brief) } : v))(talks.get(x.d)), t = t0 && !night ? { ...t0, say: avoidLeft(t0.say, Number(r.daily.slice(0, 2))), brief: avoidLeft(t0.brief, Number(r.daily.slice(0, 2))) } : t0;
    // 没勾这一天的不响
    if (!t || (bigDay.has(x.d) && !(memo.has(x.d) && nianOf(x)) /* 除夕发工资的，过年那句照说 */) || (r.wd && !r.wd.includes(String(new Date(`${on}T00:00:00Z`).getUTCDay() || 7)))) continue;
    if (at <= now) { rung.set(slot(at), at); continue; }
    // 有定好的日子，末尾顺便倒数（和今日页、小组件同一个数）；理发这类小事只在最后两天说；提前说的那天已经在标题里，不重说
    const p = r.picked ? src.picked.find((v) => v.date > x.d && !v.sang && !v.memo /* 该说的那几天已经另说了 */ && (!v.small || daysTo(v.date, x.d) < 3)) : undefined;
    const left = p ? daysTo(p.date, on) : 0; // 从响的那天数，和打开 App 看到的一个数（p16-L1：晚上锁屏写 28 天，App 写 29 天）
    // 响的时候已经过了的钟点不写（L03-P）
    const g = dayGood(x, night ? undefined : Number(r.daily.slice(0, 2))), good = t.mute ? '' : g.h, road = (s: string) => (src.far?.(x.d) && !t.own /* 说的是明天那件事，不接今天的钟点（N18-D） */ && !nianOf(x) && !saidAvoid(s) /* 打头已经说了避开几点 */ ? ((v) => v && `跑长途避开 ${v}`)(night ? leftOf(g.out, 5) : g.out) : '');
    const hours: string = good && !(road('') && crossHours(good, g.out)) /* 一句说好、一句叫避开，撞上一截也不说（N18-U） */ && !t.say.includes('点之间') ? hoursSay(good, x.d, t.hold, /平常办事/.test(t.say)) : '', cai = r.gods?.includes('财神') ? `财神在${caiFang(x.d)}。` : ''; // 拜财神的，每天带上方位（p04-新4）
    const up = t.mute || t.own || road('') ? '' : nightHours(openHours(x), new Set(x.off ?? []), Number(r.daily.slice(0, 2))); // 23 点以后响的，这会儿的钟点也说（N10-3）
    // 一句一句的；理发、搬家只有几点能用的，紧跟着那一句
    const lines = (s: string) => (((v) => (night && t.own ? early(v, x.d) : v))(onDay(s, day)).match(/[^。？！]+[。？！]?/g) ?? []).map((v) => `${v}${x.cut && /理发/.test(v) ? `理发${x.cut}。` : ''}${x.mv && /搬家/.test(v) ? `搬家${x.mv}。` : ''}`);
    // 说大事的只有 bigDays 那几天；早上和今日页同一个范围，晚上只在明天大事都不宜、忌栏正点着他在挑日子的那件时才说（冲他的，头一句已经说了）（r35h-1）。家里有事的、坐月子的、过年四天，只说那件事
    const big = t.mute ? '' : onDay(heavy.has(x.d) && (!night || x.ji.includes('大事')) ? bigSay(x, t.say) : night && t.no ? `${t.no}。` : '', day);
    // 他自己要的几样：财神在哪、跑长途避开几点
    const own = `${cai}${road(t.say) && `${road(t.say)}。`}`;
    // 后面跟一件要他定的、或他不知道答案的（D-0045）：哪天能走，或者这天的老规矩为什么；晚上响的说明天，不问
    const wait = t.next ? daysTo(t.next, x.d) : 0, go = t.next && !t.own && (wait < 3 || wait % 7 === 0 || src.talks?.find((v) => v.d === plus(x.d, -1))?.next !== t.next) /* 同一天一周说一回（N18-S） */ ? `要走的，${t.soon ? `${md(t.soon)}能走，` : ''}${md(t.next)}（周${'日一二三四五六'[new Date(`${t.next}T00:00:00Z`).getUTCDay()]}${src.days.find((v) => v.d === t.next)?.n === '除夕' ? '，除夕' : ''}）好些，点开定下。` : '', why0 = !go && !t.own && !nianOf(x) && !(x.d < seven) ? whyAsk(x.l, x.n, src.days.find((v) => v.d === plus(x.d, 1))?.n, x.b) : undefined, why = why0?.q.startsWith('今天是「平日」') ? undefined /* 通知里问「平日是平常日子吗？点开看」，像在拉人点开；页上「为什么」照答（盲审七 y60f-4） */ : why0;
    // 头一句已经说见面的，不再说一遍约人（L02f-3、N14f-4）
    const met = /见面|朋友|聊|请客/.test(t.say), fit = (src.fit?.[x.d] ?? (x.k ? '理发' : '') /* 前面说了节气、出门的，理发也带一声，和首页一样（N36-G） */).split('、').filter((v) => !(met && /人|朋友/.test(v))).join('、');
    // 和别的并成一条时标题没了，初一、十五还得说（N23f-5：等着去上香的，靠提醒会错过）
    const moon = /(初一|十五)$/.exec(x.l ?? '')?.[1], tell = moon && !(r.moon && (night || r.moonAm) && src.moons?.some((v) => v.date === x.d)) /* 「今天腊月初一｜记得上香。今天初一。」 */ ? `${day}${moon}。` : '';
    // 和别的并成一条的，初一十五、胎神、家里有事的、过年的一定说
    const often = fit.includes('（') /* 他常做的那件，排在小事前面，有问题的那晚也说（39i-1） */, also: Said[number] = [!t.own && !t.mute && fit && !t.say.includes(fit) ? `${day}${fit}也合适。` : '', often ? .5 : 1];
    const now23 = up && `${up}。`, nian = nianOf(x), brief: Said = [[tell, 0], ...lines((memo.has(x.d) && nian && /(?:^|。)((?:除夕|大年|正月)[^。]*。)/.exec(t.say)?.[1]) || t.brief /* 除夕发工资的，标题已经说了工资，后面接过年那句 */).map((v, i): Said[number] => [`${night && !i && !tell && !/明天|后天/.test(v) ? '明天' : ''}${v}`, t.own || nian || v.includes('胎神在') ? 0 : 1]), [big, 1], [now23, 1], [own, 0]];
    // 已经定好日子的，早上顺便倒数，晚上不提（r35h-1）
    const count: string = !night && p && !dark(p) /* 锁屏上不替他数看病还有几天 */ && left > 1 && ([10, 5, 3, 2].includes(left) || left % 7 === 0) /* 不天天数：整周、最后几天说（N32-5、5.11） */ && !t.say.includes(`${p.small ? '' : '天'}${p.show ?? p.name}`) /* 刚说「后天搬家」，后面不再说还有 2 天；「今天也宜搬家」不算说过 */ && ![-1, 0, 1].some((n) => told.has(`${p.show ?? p.name}|${plus(on, n)}`)) /* 今晚说还有 8 天，明早又说还有 7 天 */ ? `${leftSay(p.show ?? p.name, left)}。` : '';
    const [head = '', ...tail] = lines(t.say), [how, ask, alone = ask] = why && night ? nightAsk(why.q, head, t.tip?.t, big) : [head, why?.q], q = ask ? `${ask}点开看。` : ''; // 点开就是那天的答案（N10f-1）
    // 几点好排在「也适合看部电影」前面：那是当天的数，锁屏上就用得着；宜的、「见面顺」又在几点好前面
    const two = night && !!q,
      // 这天有能办的事：好钟点一定带上，放不下先减别的（D-0047 第 159 条）；大事缓的那天放得下才写
      mine = tail.findIndex((v) => MINE_BAD.test(v)), clock = nice(x.yi).length && !t.hold && mine < 0 ? 0 : 1, over = clock ? 0 : hours.length + own.length + q.length + headShort(how).length > LINE, more: Said = two ? [[now23, 1], [own, 0], ...(clock ? [] : [[hours, 0] as Said[number]]), ...(over ? tail.map((v): Said[number] => [v, t.tip && v.includes(t.tip.t) ? 2 : 1]) : []) /* 那一问放不下了，空出来的地方给「见面顺」这些 */, ...(often ? [also] : []), [q, over ? 1 : 0]]
      : [...tail.map((v, i): Said[number] => i === mine ? [v.replace(/走，.*/, '走，头一段慢一点。') /* 避开哪几点前半句刚说过 */, 1] : [v, t.own || nian || /大事/.test(v) ? 0 : t.tip && v.includes(t.tip.t) ? 2 : 1]), [big, 0], [hours, clock], [now23, .5], [own, 0], also, [go || q, go || !over && !count ? 0 : 1], [count, 0]]; // 倒数一定说
    // 非说不可的加起来放不下，头一句说短的；有问题的晚上还放不下，换后面一句（节日后面的「冲你」）
    const fits = (s: string) => more.reduce((n, [v, k]) => n + (k ? 0 : v.length), s.length) <= LINE, first = (two ? [how, ...(how ? tail.filter((v) => v.includes('冲')) : [])] : [how]).flatMap((v) => [v, headShort(v)]).find(fits) ?? (two ? '' : headShort(how));
    // 要倒数的早上，好钟点也留着：先减头一句冒号后面那半句，再把钟点那句说短，那一问最后才轮到（自己定的大事比小事要紧）
    const hi = count && hours ? more.findIndex(([v]) => v === hours) : -1, base = more.reduce((n, [v, k], i) => n + (k || i === hi ? 0 : v.length), 0);
    const keep = hi < 0 ? undefined : [[how, hours], [headShort(how), hours], [headShort(how), `钟点挑 ${good}。`], [headShort(how), `挑 ${good}。`]].find(([a, b]) => base + a.length + b.length <= LINE);
    if (keep) more[hi] = [keep[1], 0];
    if (two && !first && !q.startsWith('明天')) { if (own) more[1][0] = `明天${own}`; else if (!clock && hours) more[2][0] = `明天${hours}`; else more[more.length - 1][0] = `${alone}点开看。`; } // 说明天的话，字上要有「明天」（D-0047 第 116 条）
    const body = packed([[keep?.[0] ?? first, 0], ...more]), asked = body.includes('？点开看'); // 那一问放不下、没写进正文的，点开照平常看
    add(nian && !memo.has(x.d) && !night /* 前一晚有「明天是除夕，春联今晚找出来」，让它 */ ? 1 : 3 /* 除夕到初三，那句自己当标题，不缩在「初五还有 3 天」后面 */, { at, say: brief, title: dayTitle(`${night ? '明天' : ''}${x.w}`, x, src.yao?.(x.d)), body, hash: go ? `#/pick?e=chuxing&m=${t.next!.slice(0, 7)}&d=${t.next}` : why && asked ? `#/today?d=${x.d}&why=1` : `#/today${[src.talks?.some((v) => v.k) && 'me=1', night && 'eve=1' /* 点开先给明天的 */].filter(Boolean).join('&').replace(/^(?=.)/, '?')}`, daily: true });
  }
  if (r.moon) for (const x of src.moons ?? []) add(2, { ...(r.moonAt ? { own: true } : {}), at: `${plus(x.date, -1)}T${r.moonAt ?? '20:00'}`, title: `明天是${x.lunar}`, tail: `明天是${x.lunar}，要上香、吃斋的先备好。`, body: /^(正月|大年)初一$/.test(x.lunar) ? '要上头香、拜神、吃斋的，今晚先备好。' : MOON_EVE[/初一$/.test(x.lunar) ? 0 : 1][Math.floor(Date.parse(x.date) / 2592e6) % 3] /* 一个月一换 */, hash: `#/tuisuan/shendan?d=${x.date}` });
  if (r.moon && r.moonAm) for (const x of src.moons ?? []) add(2, { ...(r.moonAmAt ? { own: true } : {}), at: `${x.date}T${r.moonAmAt ?? morning}`, title: `今天${x.lunar}`, tail: `今天${x.lunar}，记得上香、吃斋。`, body: MOON_DAY[Math.floor(Date.parse(x.date) / 1296e6) % 3], hash: `#/tuisuan/shendan?d=${x.date}` }); // 晚上忙的，当天早上再说一声（r05e-3）
  if (r.ya) for (const x of src.yas ?? []) add(2, { at: `${plus(x.date, -1)}T20:00`, title: `明天${x.lunar}，${yaName(x.lunar)}`, tail: `明天${yaName(x.lunar)}，供品先备好。`, body: YA_EVE[Math.floor(Date.parse(x.date) / 1296e6) % 3], hash: `#/today?d=${x.date}` });
  for (const b of src.gods ?? []) if (r.gods?.includes(b.name)) add(2, { at: `${plus(b.date, -1)}T20:00`, title: b.what ? `明天${b.lunar}，${b.what}` : `明天是${b.name}神诞`, body: b.what ? BAI : `农历${b.lunar}。${BAI}`, hash: `#/today?d=${b.date}` });
  for (const t of src.ta ?? []) add(2, { at: `${t.d}T${night ? r.daily : '20:00'}`, title: t.title, body: t.body, hash: t.home ? '#/today?two=1' /* 住一起的：往后 7 天两个人并排（r15h 要什么） */ : `#/today?${t.date ? `d=${t.date}&` : ''}ta=1` /* 点开就是说的那天和 TA 怎样（16g-A） */ });
  const big = new Set(out.filter((x) => !x.rank).map((x) => slot(x.at))), busy = new Set([...out.filter((x) => !x.move && x.rank < 3).map((x) => slot(x.at)), ...(am ? [...talks.values()].filter((t) => t.own).map((t) => `${t.d}早`) : [])]);
  for (const x of out) if (x.move) {
    const o = offNewYear(x.at.slice(0, 10)), wait = `${x.at.slice(0, 10)}|${x.hash.split('&')[0]}`, gone = (d: string) => (rings(d) && r.daily! < x.at.slice(11) ? `${d}T${r.daily}` : `${d}${x.at.slice(10)}`) <= now;
    if (gone(o) && !src.waits?.has(wait)) { x.at = ''; continue; }
    let d = [o, now.slice(0, 10)].sort()[1];
    while (gone(d) || d !== offNewYear(d) || (d < plus(o, 10) ? busy : big).has(`${d}早`)) d = plus(d, 1); // 天天都有事的，十天以后并进别的那条，只避开要紧日子当天
    const title = x.move(d);
    Object.assign(x, title ? { at: `${d}${x.at.slice(10)}`, title, wait: [wait] } : { at: '' });
    if (!title) continue;
    busy.add(`${d}早`);
  }
  const byTime = (a: Notice, b: Notice) => a.at.localeCompare(b.at);
  // 两周内的先占位，再照要紧的排：样样都开的人，原来每天一句一条都排不上，让给了一年后的生日。
  // 一个半月以外的让到后面（一个多月没打开的，除夕、小年让给了明年冬天的忌日）；每天一句排最后，打开一次就接着排
  const near = plus(now.slice(0, 10), 14), far = plus(now.slice(0, 10), 45), pri = (x: Out) => (x.at < near ? -1 : x.rank === 3 ? 9 : x.rank + (x.at < far ? 0 : 3));
  const names = [...src.picked.filter((p) => !dark(p)).map((p) => p.show ?? p.name), ...(src.home ?? []).map((h) => h.title), ...src.days.flatMap((x) => [...(x.n ? [x.n] : []), ...(x.own && x.t ? [x.t] : [])])]; // own：家里的事那句的叫法（验水电），前一晚那条说过的不再带
  // 元旦早上人人先收到「说声新年好」那句：碰上别的事的，接在标题后面第一句（白事头一年只说放假，忌日、做七当天不接）（D-0047 第 179 条）
  const hi = night || !r.daily ? undefined : src.days.find((x) => x.d.endsWith('-01-01')), first = (x: Out) => (hi?.e && !x.hushed && x.at.slice(0, 10) === hi.d && x.at.slice(11) < '12' && !x.body.includes('元旦：') ? { ...x, body: `${stop(hi.e)}${x.body}` } : x);
  const list = oneEach(out.filter((x) => x.at), rung, names).map(first).filter((x) => x.at > now).sort((a, b) => pri(a) - pri(b) || byTime(a, b)).slice(0, MAX_NOTICES).sort(byTime);
  // 手机最多排这么多条：每天一句排到头的那条说明白，不悄悄停（L04-6）
  const last = list.filter((x) => x.say).pop();
  const cut = last ? fitTo(LINE - 17 /* 后面这句的字数 */, last.body) : '';
  return list.map((x): Notice => ({ at: x.at, title: x.title, hash: x === last && !cut.includes('？点开看') ? x.hash.replace(/&why=1$/, '') /* 那一问截掉了，点开也不展开 */ : x.hash, body: x === last ? `${cut}往后的，打开一下 App 才接着说。` : x.body, ...(x.daily ? { daily: true as const } : {}), ...(x.wait ? { wait: x.wait } : {}), ...(x.of ? { of: x.of } : {}) }));
}
