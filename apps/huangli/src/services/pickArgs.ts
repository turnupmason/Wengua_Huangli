/**
 * 选日子按哪个人、哪对新人、哪处房子判（第六轮 D-0023 第 1 点今日侧，A-02、A-04）：
 * 选日子页和今日「常看的几件」「最近的好日子」共用这一份，同一天同一件事得同一个结论。
 * 只算「发给服务器的新人与我家」（couple、zhu）以及选日子页要显示的几样中间结果；不另判吉凶。
 */
import { cutText } from '../domain/cutText';
import { type Couple, type EventId, type Zhu } from '../domain/almanacShared';
import { comingDates, placeAt, whoAt } from './picked';
import { defaultKid, elderBorn, elderName, elderYear, gzOfYear, jiaNames, kidSince, placeFrom, readPlace, shopHour, unborn, wifeLead, yearGz, zhuFor, zhuOf, type Jia } from './jia';

/** 为谁办（1.23.0 B-05）：宝宝的五件事默认按孩子；入学、应试、理发、求医可选自己或某个孩子。 */
export const KID_EVENTS = new Set<EventId | 'all'>(['manyue', 'bairi', 'titai', 'duanru', 'zuolan']);
// 第七轮 x9、k23（fix14 K11）：穿耳洞大人小孩都可能办，改为「为谁办」可选自己或已出生的孩子
export const FOR_WHO = new Set<EventId | 'all'>(['ruxue', 'kaoshi', 'titou', 'qiuyi', 'xueyi', 'chuaner', 'shoumu', 'shengji', 'shangren' /* D-0035 F46（B）：上任入职只本人去，已婚的也可选为谁办 */, 'chuxing', 'qiyue' /* D-0037 追加（v11-B3）：出行、签约也选家里哪一位去办 */]); // 第四轮 B-54：学手艺也可选；1.30.0：做寿材、修生基可选给哪位大人做
/** 做寿材、修生基是给在世的人做的（1.30.0，D-0026 第 6 条）：按「为谁办」选的那位大人（没选按「我家」本人）算，不问过世的人、不列孩子。 */
export const LIVING_EV = new Set<EventId | 'all'>(['shoumu', 'shengji']);
/** 做寿材、修生基、裁寿衣多是给家里老人备的：「我家」填了长辈的，也列出来选（盲审六 x11m-2）。下标从 -10 往下数，本机记「长1」；名字、生年不进链接。 */
export const eldersFor = (jia: Jia, ev: EventId | 'all') => (LIVING_EV.has(ev) || ev === 'caishouyi' ? (jia.elders ?? []).filter((e) => e.year >= 1901).map((e) => ({ name: elderName(e, jia.elders!), gz: gzOfYear(elderYear(e)), birth: elderBorn(e) })) : []);
/** 家里有孩子时默认按孩子的（第四轮 B-15，m4：入学、应试默认「自己」）。 */
export const KID_FIRST = new Set<EventId | 'all'>(['ruxue', 'kaoshi']);
/** 上学、考试、学手艺：「为谁办」不列不满三岁的孩子（第五轮 B-40：列出 10 天大的婴儿）。 */
export const SCHOOL = new Set<EventId | 'all'>(['ruxue', 'kaoshi', 'xueyi']);
/** 多要对方上班才办得了的事：另给一个上班日。 */
export const WORK_FIRST = new Set<EventId | 'all'>(['kaoshi', 'qiyue', 'maifang', 'shangren', 'shangshu', 'susong', 'yangzi', 'shoufeng']);
/** 新人生肖只用在婚嫁、订婚（第五轮 B-02、E-26：带进搬家的请求、考试的复制文字）。 */
export const COUPLE_EVENTS = new Set<EventId | 'all'>(['jiaqu', 'dinghun']);
/** 丧葬（与 server/xiangzhu.ts ZANG 同）：可填坟的坐山、过世的人的生日（第四轮 B-25、B-26）。 */
export const ZANG_EVENTS = new Set<EventId | 'all'>(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
/** 成服戴孝、除灵在家里办，不看坟的坐山（1.27.0，D-0023 第 7 点；1.28.0 加入殓、出殡、祭祀；同 server/xiangzhu.ts FEN_NO）。 */
export const FEN_NO_EV = new Set<EventId | 'all'>(['chengfu', 'chuling', 'rulian', 'chubin', 'jisi', 'anling', 'hulingcuo', 'rulingcuo']);
/** 祭祀拜神（头七、做七）也可填过世的人的生日（1.28.0，D-0024 第 6 点）：填了以亡命为主；不填照旧按「我家」。不算丧事页（不问坟、不按日子先后）。 */
export const WANG_EVENTS = new Set<EventId | 'all'>([...ZANG_EVENTS, 'jisi']);
/** 准备结婚的一对，一个人去办的事只看本人（1.28.0，D-0024 第 18 点）：签约、出行这类；婚嫁、搬家、安床等两个人的事仍两人都看。 */
export const ENGAGED_SELF = new Set<EventId | 'all'>(['qiyue', 'chuxing', 'shangren', 'kaiye', 'shoucai', 'jiechu', 'xingfan', 'xingchuan', 'susong', 'shangshu', 'shoufeng', 'jiebai', 'guanji']);
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
/** 某天往后 n 天。 */
export const shiftDay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/** 本机小记忆（无痕模式等读写失败就当没有）。 */
export function readLocal<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') as T | null;
  } catch {
    return null;
  }
}
/** 本机记的几样，样子不对的当没填过：存坏了的一项不能把整页带倒。 */
const readText = (k: string, ok: RegExp): string => { const x = readLocal<unknown>(k); return typeof x === 'string' && ok.test(x) ? x : ''; };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 坟背靠的方向；过世的人的生日。 */
export const readFen = () => readText('huangli.fen', /^[壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥]$/);
export const readWang = () => readText('huangli.wang', DAY);
/** 圈出来能办的日子。 */
export const readRest = (): string[] => { const x = readLocal<unknown>('huangli.restDays'); return Array.isArray(x) ? x.filter((d) => typeof d === 'string' && DAY.test(d)) : []; };
/** 两位新人的生肖。 */
export const readCouple = () => { const x = readLocal<Record<string, unknown>>('huangli.couple'), z = (v: unknown) => (typeof v === 'string' && v.length === 1 && ZHI12.includes(v) ? v : ''); return { bride: z(x?.bride), groom: z(x?.groom), noWengGu: x?.noWengGu === true, noFumu: x?.noFumu === true }; };

/** 走亲戚、拜年哪天都行：点进去看的是出远门、请客，抬头照那件事写，不顶着「走亲戚」说不合适（盲审七 y02f-2、3）。 */
const VISIT = /^(走亲|串门|拜年)/;
/** 说的是领结婚证，不是办婚礼（「领结婚证」原来进了婚嫁，301 句新测第 9 条）。 */
export const CERT = /[领領]个?(?:结婚|結婚)?[证證]|[领領]红本|[领領]紅本|扯[证證]|打(?:结婚证|結婚證)|登记|登記|注册|註冊|[领領]正(?=$|日|哪|几|幾)|接婚[证證]|^rom$/i;
/** 天天跑车的：搜这些进出行，先给「每周哪几天出车」（盲审七 y25m-5）。 */
const CAR = /出车|跑车|滴滴|网约|接单|代驾|顺风车|跑单|跑货|拉货/;
/**
 * 从搜索进来的那个叫法（第十一轮 r09-8、r14-8）：搜「买车」选了签约交易，页面、倒数、日历、分享图都写「买车」；搜「领证」的直接按领证看。
 * 只存这台设备；从菜单里另选的清掉。word 由 EventHit.said 给，q 是打的原话。
 */
export function keepSaid(e: EventId | 'all', q = '', word0 = ''): { said: string; cert: boolean } {
  const word = (VISIT.test(word0) ? '' : word0) || (e === 'chuxing' && CAR.test(q) ? '出车' : '') || (e !== 'kaoshi' ? '' : /面试|見工|见工|面試/.test(q) ? '面试' : q ? '' : lastExam());
  const cert = e === 'jiaqu' && CERT.test(q.trim().replace(/不[要想用]?去?[领領][证證]/g, '')) /* 「办婚礼不领证」不算 */;
  try {
    if (word) localStorage.setItem('huangli.said', JSON.stringify({ e, w: word })); else localStorage.removeItem('huangli.said');
    if (e === 'jiaqu') { if (cert) localStorage.setItem('huangli.lingzheng', 'true'); else localStorage.removeItem('huangli.lingzheng'); if (/再婚|二婚|复婚|再嫁|再娶/.test(q)) localStorage.setItem('huangli.zaihun', 'true'); else if (q) localStorage.removeItem('huangli.zaihun'); /* 定下来的单子从简，屏上、分享里都不写这两个字 */ }
  } catch { /* 存不了：只是少一个叫法 */ }
  return { said: word, cert };
}
/** 上一场定的是面试，下一场没说的也按面试（r30-新2）。 */
export const lastExam = () => (/面试/.test(comingDates('').filter((x) => x.event === 'kaoshi').at(-1)?.name ?? '') ? '面试' : '');
export const saidOf = (e: EventId | 'all') => ((x) => (x?.e === e && typeof x.w === 'string' && !VISIT.test(x.w) ? cutText(x.w, 8) : ''))(readLocal<{ e: string; w: string }>('huangli.said'));

/** 八字合婚最近一次算的两人出生年干支（只有干支，不存生日）。 */
export const HUN_GZ_KEY = 'huangli.hunGz';

/** 「我家」准备结婚的那一对（第四轮 B-03）：只填了一方的也带（F-44）。 */
export const engagedOf = (jia: Jia) => { const z = jia.engaged ? zhuOf(jia) : undefined; return z?.gz || z?.nv ? { groom: z.gz?.[1] ?? '', bride: z.nv?.[1] ?? '' } : null; };
/** 这件事「为谁办」能选的孩子。 */
/** 第七轮 x9（fix14 K11）：还没出生的孩子只在满月酒、剃胎头（按预产期推满月）里算，别的事不拿来挑日子。 */
// D-0037 追加：签约不用孩子出面（同分享 BIZ_EV kidOff），「为谁办」只列大人
export const kidsFor = (jia: Jia, event: EventId | 'all', today: string): NonNullable<Jia['kids']> => event === 'qiuyi' ? [...kidsOf(jia, event, today), ...(jia.elders ?? []).filter((e) => e.year >= 1901).map((e) => ({ name: elderName(e, jia.elders!), birth: `${elderYear(e)}-07-01` }))] /* 看病的多是老人：「我家」里填了哪年生的长辈也选得到（盲审四 v10f-1）；只用到生年 */ : kidsOf(jia, event, today);
const kidsOf = (jia: Jia, event: EventId | 'all', today: string) => (LIVING_EV.has(event) || event === 'qiyue' ? [] : jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && (BABY_EV.has(event) || !unborn(jia, k, today) || (KID_EVENTS.has(event) && jia.kids!.every((v) => unborn(jia, v, today))) /* 断奶、学坐：家里只有快出生的，照他说「还早」 */) && (!SCHOOL.has(event) || k.birth <= shiftDay(today, -3 * 365))
  // 第八轮 D15（k11）：满月酒、百日宴、剃胎头只列一岁以内的孩子（1998 年生的阿哲不列进「为谁办」）
  && (!BABY_EV.has(event) || k.birth >= shiftDay(today, -365)));
const BABY_EV = new Set<EventId | 'all'>(['manyue', 'bairi', 'titai']);
/** 网址、本机记的「为谁办」（孩子生年干支或生肖带序号；self；丈夫、妻子）→ 下标（-1 主事人，-2 另一位，≥0 孩子）。 */
export function tokenIdxOf(t: string | null | undefined, jia: Jia, kids: { birth: string; time?: string }[]): number | null {
  if (!t) return null;
  if (t === 'self') return -1;
  if (/^长\d$/.test(t)) return jia.elders?.[Number(t[1]) - 1] ? -9 - Number(t[1]) : null;
  if (t === '丈夫' || t === '妻子') return jia.single ? -1 : (t === '妻子') === wifeLead(jia) ? -1 : -2;
  // D-0022 第 32 点：分享链接里只带孩子的生肖（「午」「午2」），不带出生年；旧链接的干支（「丙午」）照认
  const zo = ZHI12.includes(t[0]);
  const [g, n] = zo ? [t[0], Number(t.slice(1)) || 1] : [t.slice(0, 2), Number(t.slice(2)) || 1];
  let c = 0;
  const i = kids.findIndex((k) => (zo ? yearGz(k.birth, k.time)?.[1] : yearGz(k.birth, k.time)) === g && ++c === n);
  return i >= 0 ? i : null;
}
/** 本机记的「为谁办」（第五轮 B-03：这件事没选过，就用上次在别的事里选的）。 */
/** 第七轮 x19（fix14 K11）：别的事里选的孩子不带过来（看病选了宝宝，理发不该按宝宝算）；带过来的只有大人；说过自己是哪一位的，替另一位挑的那次也不带（给老伴挑了出门日，自己的理发、签约跟着变，盲审三 t02m-2）。 */
export const readWhoOf = (jia: Jia, ev: EventId | 'all') => readText(`huangli.who:${jia.name ?? ''}:${ev}`, /./) || (FOR_WHO.has(ev) ? ((t) => (t === 'self' || (t === '丈夫' && jia.self !== '女') || (t === '妻子' && jia.self !== '男') ? t : null))(readText(`huangli.who:${jia.name ?? ''}:*`, /./)) : null);

export interface PickInput {
  event: EventId | 'all';
  jia: Jia;
  today: string;
  bride: string;
  groom: string;
  noWengGu?: boolean;
  noFumu?: boolean;
  /** 点了「用我家的生日」 */
  fromJia?: boolean;
  /** 选的那一处（店铺、新房）的坐山 */
  placeShan?: string;
  whoSel: number | null;
  /** 链接里带的孩子生年干支（我家里没有这个孩子时） */
  linkGz?: string;
  fen?: string;
  wangBirth?: string;
}

/** 选日子按谁判：新人（婚嫁、订婚）与「我家」（为谁办、店铺、丧葬的过世的人与坟）。 */
export function pickArgs(i: PickInput) {
  const { event, jia, today } = i;
  const engaged = engagedOf(jia);
  // 第五轮 C-03：新人就是「我家」里的两人时，带上出生年，时辰按六十女、孤辰寡宿再筛
  const jiaGz = (() => {
    // 第十轮 p24-1 p11-1：八字合婚算过的两人（生肖都对得上）带上出生年；原来合婚按出生年算、点过来只按生肖，同一天两个等级
    const h = event === 'jiaqu' ? readLocal<{ groom: string; bride: string }>(HUN_GZ_KEY) : null;
    if (h?.groom?.[1] && h.groom[1] === i.groom && h.bride?.[1] === i.bride) return { groomGz: h.groom, brideGz: h.bride };
    if (!jia.engaged && !i.fromJia) return {};
    const z = zhuOf(jia);
    const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
    const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
    return { ...(g && i.groom && g[1] === i.groom ? { groomGz: g } : {}), ...(b && i.bride && b[1] === i.bride ? { brideGz: b } : {}) };
  })();
  const { bride, groom, noWengGu, noFumu } = i;
  const couple: Couple | undefined = COUPLE_EVENTS.has(event) && (bride || groom) ? { ...(bride ? { bride } : {}), ...(groom ? { groom } : {}), ...jiaGz, ...(noWengGu ? { noWengGu } : {}), ...(noFumu ? { noFumu } : {}) } : undefined;
  // 选的就是「我家」准备结婚的那一对
  const ownCouple = !!engaged && engaged.groom === groom && engaged.bride === bride;
  const kids = kidsFor(jia, event, today);
  const forWho = KID_EVENTS.has(event) || FOR_WHO.has(event);
  const linkGz = forWho ? i.linkGz : undefined;
  // 另一位大人（第四轮 B-23：「大人」只代表丈夫）
  const otherGz = !jia.single ? zhuFor(jia, event)?.nv : undefined;
  const adultNames = zhuFor(jia, event)?.who ?? ['大人', '大人'];
  const elders = eldersFor(jia, event);
  const whoAsk = !linkGz && (elders.length > 0 || (KID_EVENTS.has(event) && kids.length > 0) || (FOR_WHO.has(event) && (kids.some((k) => k.birth <= today) || !!otherGz)));
  // 宝宝的事默认满月还没过的（没有就最小的）；入学、应试默认满三岁的孩子里最小的，没有就自己
  const school = kids.map((k, n) => ({ k, n })).filter(({ k }) => k.birth <= shiftDay(today, -3 * 365)).sort((a, b) => (a.k.birth < b.k.birth ? 1 : -1))[0];
  // 断奶、学坐：家里有刚到年纪的（三岁以内）先给他，不先给还没到年纪的小宝宝
  const ripe = event === 'duanru' || event === 'zuolan' ? kids.map((k, n) => ({ k, n })).filter(({ k }) => kidSince(event, k.birth)![0] <= today && k.birth >= shiftDay(today, -3 * 365)).sort((a, b) => (a.k.birth < b.k.birth ? 1 : -1))[0]?.n : undefined;
  const kidDefault = ripe !== undefined ? ripe : KID_EVENTS.has(event) ? defaultKid(kids, today) : KID_FIRST.has(event) ? school?.n ?? -1 : -1;
  const whoSel = i.whoSel;
  // 第六轮 B-05：考试、理发、看病这类只看去办的那个人，夫妻家没选过不替用户挑（不默认丈夫），先给通用结论；
  // 第七轮 J14（k6）：「我家」只有一个大人（孩子不算）时没得挑，默认按本人（原来加了孩子就落到通用结论，冲本人的日子常看写「理发 平」）。宝宝的事照旧默认孩子
  const elder = !linkGz && i.whoSel !== null && i.whoSel <= -10 ? elders[-10 - i.whoSel] : undefined;
  // 入学是孩子去：家里只填了一位大人的，一个孩子就按他；几个孩子没选的先给通用结论，不拿大人的出生年改等级（盲审七 y26f-3）
  const toSchool = event === 'ruxue' && whoAsk && !linkGz && !otherGz && whoSel === null ? kids.filter((k) => k.birth <= shiftDay(today, -3 * 365)).length : 0;
  const unpicked = toSchool > 1 || !elder && whoAsk && (FOR_WHO.has(event) || elders.length > 0) && !linkGz && (!!otherGz || elders.length > 0) && (whoSel === null || (whoSel >= 0 && !(kids[whoSel]?.birth <= today)));
  const oneSelf = !toSchool && whoAsk && FOR_WHO.has(event) && !linkGz && !otherGz && (whoSel === null || (whoSel >= 0 && !(kids[whoSel]?.birth <= today)));
  const whoIdx = !whoAsk ? -1 : elder ? whoSel! : unpicked ? -3 : oneSelf ? -1 : whoSel === null || whoSel >= kids.length || whoSel < -2 || (whoSel < 0 && KID_EVENTS.has(event)) || (whoSel === -2 && !otherGz) ? kidDefault : whoSel;
  const kid = whoIdx >= 0 ? kids[whoIdx] : undefined;
  const kidGz = kid ? yearGz(kid.birth, kid.time) : linkGz;
  // 丧葬（第四轮 B-25、B-26）：坟的坐山、过世的人的生日；只发干支与坐山
  const zang = ZANG_EVENTS.has(event) && !LIVING_EV.has(event);
  const wangEv = WANG_EVENTS.has(event) && !LIVING_EV.has(event);
  const wangGz = wangEv && i.wangBirth ? yearGz(i.wangBirth) : undefined;
  // 开业、签约只按店铺的大门朝向排时辰，没选店铺就不按朝向（D-0021 第 20 点），不拿住家的朝向顶
  const famZhu = zhuFor(i.placeShan ? { ...jia, shan: i.placeShan } : shopHour(event) ? { ...jia, shan: undefined } : jia, event);
  // 第六轮 B-08：考试、理发、看病等只按去办的那个人算，不带另一位
  // 1.28.0（D-0024 第 18 点）：准备结婚的一对，签约、出行这类一个人办的事只按本人（时辰不再避另一位）
  const adultZhu: Zhu | undefined = elder ? { gz: elder.gz, who: [elder.name, elder.name] } : whoIdx === -2 && famZhu?.nv ? { gz: famZhu.nv, who: [famZhu.who?.[1] ?? '妻子', famZhu.who?.[1] ?? '妻子'] } : (FOR_WHO.has(event) || elders.length > 0 || (!!jia.engaged && ENGAGED_SELF.has(event))) && famZhu?.gz ? { ...famZhu, nv: undefined, who: [famZhu.who?.[0] ?? '你', famZhu.who?.[0] ?? '你'] } : famZhu;
  const fen = i.fen;
  // 1.27.0（D-0023 第 6、7 点）：过世的人的生年发 wang；成服戴孝、除灵在家里办，不看坟的坐山
  const zangZhu: Zhu | undefined = (zang && (wangGz || fen)) || (wangEv && wangGz) ? { ...(wangGz ? { wang: wangGz, who: ['过世的人', '过世的人'] as [string, string] } : { ...famZhu, nv: undefined, shan: undefined }), ...(fen && !FEN_NO_EV.has(event) ? { fen } : {}) } : undefined;
  // 宝宝的事还没填孩子：不按大人的出生年算（D-0021 第 21 点）；第五轮 B-27：订婚选了别人的生肖，不夹「我家」
  // 第六轮回归 A-13（k1）：订婚定亲（纳采）按新人生年，新郎为主、新娘为另一方（D-0022 第 18 点，和婚嫁日课 zhuOfItemOf 同一套），不跟「我家」以谁为主走
  const ding = event === 'dinghun' && couple && ownCouple && (couple.groomGz || couple.brideGz) ? (couple.groomGz ? { gz: couple.groomGz, nv: couple.brideGz } : { gz: couple.brideGz }) : null;
  const dingZhu: Zhu | undefined = ding ? { ...ding, ...(adultZhu?.shan ? { shan: adultZhu.shan } : {}), who: couple!.groomGz ? jiaNames(jia) : [jiaNames(jia)[1], jiaNames(jia)[1]] } : undefined;
  const zhu: Zhu | undefined = unpicked ? undefined : kidGz ? { gz: kidGz } : KID_EVENTS.has(event) ? undefined : event === 'dinghun' && couple && !ownCouple ? undefined : dingZhu ?? zangZhu ?? adultZhu;
  return { engaged, couple, ownCouple, kids, forWho, linkGz, otherGz, adultNames, whoAsk, unpicked, elders, elder, kidDefault, whoIdx, kid, kidGz, zang, wangEv, wangGz, famZhu, adultZhu, zangZhu, zhu };
}

/**
 * 不带网址参数打开选日子页时，这件事默认按谁判（今日「常看的几件」用）：新人生肖、为谁办、店铺、坟与过世的人都读本机记的，和选日子页打开时一样。
 * 婚嫁没有新人生肖时 couple 为空（选日子页这时也没有结论）。
 */
/** on：已经定在哪天的，按定的时候选的那处房子算，不跟着眼下选的变。 */
export function pickDefaults(event: EventId, jia: Jia, today: string, on?: string) {
  return pickDefaultsFor(jia, today)(event, on);
}

/** 上回这件事选了替谁看的：首页那一格写上名字（37c-2）；自己的、没选过的给空。 */
export function forName(event: EventId, jia: Jia, today: string): string {
  if (!readWhoOf(jia, event)) return '';
  const { kid, elder, whoIdx, adultNames } = pickDefaults(event, jia, today);
  return elder ? elder.name : kid ? kid.name || '孩子' : whoIdx === -2 ? adultNames[1] : '';
}
/** 宝宝的事默认按哪个孩子、从哪天起推荐；没有孩子的给空。est：还没出生，日子是按预产期估的；late：预产期已经过了，估的也不准。 */
export function kidStart(event: EventId, jia: Jia, today: string): { from: string; mark: string; est: boolean; late: boolean } | undefined {
  const { kid } = pickDefaults(event, jia, today), s = kid && kidSince(event, kid.birth);
  return s && { from: s[0], mark: s[1], est: unborn(jia, kid, today), late: kid.birth <= today && unborn(jia, kid, today) };
}
/** pickDefaults 用到的资料，拼成一串：选了哪一处、为谁办、哪两位新人变了，也要重算（盲审七 y01f-1）。 */
export const factKey = (event: EventId | undefined, jia: Jia) => JSON.stringify([jia, readPlace(), readCouple(), readFen(), readWang(), event && readWhoOf(jia, event)]);
/** 一组宜忌同时判十多件事。只在这一次计算内共用本机设置，下次渲染重新读取，避免沿用旧的一家人。 */
export function pickDefaultsFor(jia: Jia, today: string) {
  const saved = readCouple();
  const engaged = engagedOf(jia);
  const places = readPlace();
  const fen = readFen();
  const wangBirth = readWang();
  return (event: EventId, on?: string) => {
    const place = (on && placeAt(event, on, jia)) ?? placeFrom(places, jia, event);
    return pickArgs({
      event,
      jia,
      today,
      bride: engaged ? engaged.bride : saved.bride,
      groom: engaged ? engaged.groom : saved.groom,
      noWengGu: !!(saved.noWengGu || (jia.engaged && jia.noWengGu)),
      noFumu: !!(saved.noFumu || (jia.engaged && jia.noFumu)),
      placeShan: jia.places?.find((p) => p.name === place)?.shan,
      whoSel: ((kids) => tokenIdxOf(on && whoAt(event, on), jia, kids) ?? tokenIdxOf(readWhoOf(jia, event), jia, kids))(kidsFor(jia, event, today)),
      fen,
      wangBirth,
    });
  };
}
