/**
 * 「到底是哪一条」（第十轮 F2-4：p07-1、p02-4、p12-5）：数了几部书说可以，等级却是凶、平，用户看不出是谁压低的。
 * 第一句直接说压低它的那一条，再说原来几部书合看是什么。只改说法：等级、升降几步都从 tierTrace 来，不另算。
 */
import { compareZonghe, isGood, noHourDay, nowClock, sujiDay, tierOf, TIERS, type AlmanacJudgedData } from './almanacShared';
import { downWhy, dropTold, hunLax, mildHun, MONTH_OFF, noDownFix, noInlaw, offSlot, SPAN, plainBooks, plainXz, plainYxj, plainZonghe, slotBook, softJi, tierTrace, WED_MONTH } from './plain';
export { noInlaw };
import { oneBook, wgSay } from './rank';
import { noSay } from './booksSay';
import { ROAD_ANY } from './eventSay';
import { AT_WINDOW, isQing } from './altDay';
import { FLAT } from './calendarShare';
import { byCourt } from './errand';
import { afterLabel, bannedHours, bestHours, chongBan, hourLabel, hourWindow, jieTag, noonSay, noRec, orderHours, recLabel, usableWhenNone, usableWindow, xphFallback } from './hourSay';
import { SOON_EV } from './pickCard';
export { qingSay } from './pickCard';
import { shenPlain } from './shenPlain';
import type { EventId } from './almanacShared';

/** 出行、搬家逢往亡、归忌降了一等的那一句（第六轮 F-53；原在 PickView）。 */
export const wgFirst = (j: Pick<AlmanacJudgedData, 'cautions' | 'zonghe' | 'level' | 'ji'>) => {
  if (!j.zonghe?.why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w))) return undefined;
  const c = wgSay(j.cautions.filter((x) => /^(往亡|气往亡|归忌)日：/.test(x) && !/《剋择讲义》列为嫁娶忌/.test(x)))[0];
  // 第二次回归 F 新 2：已经是凶、降不下去的，不说「已降一等」（和「为什么」「不再往下降」同一说法）
  return c ? noDownFix(j)(c.replace(/^这天是/, '逢')) : undefined;
};

type Opts = { single?: boolean; owners?: Record<string, string>; jiaWord?: string; grave?: boolean; /** 只是去领证：公婆、父母那几句不进这一句（r14-B） */ cert?: boolean };
const strip = (x: string) =>
  x.replace(/，?(降|升)一等成「[^」]+」$|，所以最多只算「[^」]+」$/, '').replace(/^和[^：；]{1,16}?(?:的配合|很合)：/, '').replace(/，古书说稍有不利|，稍有不利|（小有不利）/g, '');
/** 第十轮 p12-8：「这个月（节气月四月）」写成「立夏到芒种这一段」，免得和公历、农历的四月混在一起。 */
export const monthSpan = (t: string) => t.replace(/这个月（节气月(正|十[一二]?|[二三四五六七八九])月）/g, (_m, k: string) => `${SPAN[k]}这一段`);
/** 第一句不出「妨夫月」这类名目，也不说对谁不利（p12-4、r14h-1；是哪方在「每部书怎么说」里）。 */
export const softMonth = (t: string) => mildHun(t)
  .replace(/当天值日的九星「[^」]*」是凶星，古书说办大事碰上它不吉/, '值日的九星不吉' /* 和「值日的壁宿」（二十八宿）分得开（盲审三 t24m-8） */); // 16-E：「妖星」这类名字只在「各书怎么说」里
/** 「每部书怎么说」《玉匣记》那一格：行嫁月表讲的是哪一方、哪几部书不认（外面只说「不是新娘的大利月」，r14h-1）。 */
export function monthWho(j: Pick<AlmanacJudgedData, 'zonghe'>): string {
  const w = j.zonghe?.why.find((x) => /^这个月（节气月/.test(x));
  const who = /对(公婆|新娘的父母)不利/.exec(w ?? '')?.[1];
  return w ? `它的行嫁月表说${monthSpan(w).replace(/，降一等$/, '')}${who ? `，${who === '公婆' ? '公婆' : '父母'}已不在的不用避` : ''}。${hunLax(w)}，不讲究的照常办。` : '';
}

/** 平、凶、大凶的第一句理由；没有升降、又说不出更多的给空（照旧用几部书那一句）。 */
export function leadReason(j: AlmanacJudgedData, o: Opts = {}): string {
  const z = j.zonghe;
  if (!z || ['上吉', '次吉'].includes(tierOf(j))) return '';
  const t = tierTrace(j, o);
  if (!t.exact) return '';
  const all = t.steps.filter((x) => /，降一等成「|，所以最多只算「/.test(x)).map(strip), downs = o.cert ? all.filter((x) => !WED_MONTH.test(x)) : all;
  if (all.length && !downs.length) return '';
  const ups = t.steps.filter((x) => /，升一等成「/.test(x)).map(strip);
  const [y, n] = [z.yes.length, z.no.length];
  if (!downs.length) {
    // 只按几部书定的「平」：3 比 1 本来过半，差在有书说不宜
    if (t.final !== '平' || !n || ups.length) return '';
    return `${y > n ? `${y} 部书说可以，但` : ''}${noSay(j) /* 名单里有、被某一条否掉的（第十轮回归 N2，1/11 开业）说「说不宜」，免得和下面「本在名单里」打架 */}，所以只算「平」`;
  }
  // 说「这天」时由调用处接「不宜办：」「可考虑：」
  const wg = wgFirst(j);
  const why = [...downs.filter((x) => !(wg && /^逢/.test(x) && /往亡|归忌/.test(x))), ...(wg ? [wg] : [])].map((x) => x.replace(/，所以差一些|，已?降一等(?=；|$)/, '').replace(/^这天逢/, '逢'));
  const uniq = why.filter((x, i) => why.indexOf(x) === i);
  // 第十轮复测 z7-N2：分享写「不看家里的情况时是「平」」，这里写「本来是「次吉」」——中间差的那一步也写出来，两处对得上
  const v0 = z.xz ? tierTrace({ ...j, zonghe: { ...z, xz: undefined } }, o).final : '';
  // 三个等级按先后说：古书的 → 算上这天的讲究 → 再看我家（盲审三 t28m-10：「本来是「上吉」，不看你的情况是「次吉」」两个「本来」读不懂）
  const jw = o.jiaWord ?? '我家', mid = v0 && v0 !== t.base && v0 !== t.final ? `算上这天的讲究是「${v0}」，` : '';
  const up = ups[0]?.split('；')[0].replace(/^这天/, '').replace(/（[^（）]*）/g, '');
  return `${uniq.slice(0, 2).map((x, i) => softMonth(i ? dropTold(x, uniq[0]) : x)).join('；又').replace(MONTH_OFF, `$&（老讲究，不讲究的照常办）`)}${uniq.length > 2 ? '，另外还有别的不利' : ''}。${up && t.base === t.final ? `好在${up}，好坏相抵，还是「${t.final}」` : `几部书合看${t.base === '平' && n && y > n ? '，多数说可以、也有书说不宜，本来只够「平」' /* 第十轮复测 p07-1：5 比 1 为什么本来是平，说清 */ : `本来是「${t.base}」`}，${mid}${up && mid && (TIERS as readonly string[]).indexOf(t.final) < (TIERS as readonly string[]).indexOf(v0) ? `好在${up}，回到「${t.final}」` /* 由凶回到平是变好，不写「虽然……就只算」（盲审五 w03m-4） */ : `${up ? `虽然${up}，` : ''}${mid ? `再看${jw}的情况，` : uniq.length > 1 || /条?旧(?:书)?讲究/.test(uniq[0]) /* 几条叠在一起的 */ ? '加上这些' : '再加这一条'}就只算「${t.final}」`}`}`;
}

/** 候选列表每行那半句（p09-5：八天都写「也有书不太赞成」）：好处一条，谁说不宜、说了什么。 */
export function rowWhy(j: AlmanacJudgedData, o: Opts = {}): string {
  const z = j.zonghe;
  if (!z) return '';
  const p = plainZonghe(z);
  const good = [z.xz?.good[0] ? plainXz(z.xz.good[0], o.single, o.grave, o.owners) : '', ...p.good].find((x) => x && !/^排序参考/.test(x)) ?? '';
  const no = z.no.length ? noSay(j) : downWhy(z, { ...o, ji: j.ji });
  const short = (x: string) => x.replace(/^另有 (\d+) 条旧书讲究说这天不宜/, '有 $1 条旧讲究说这天不太好').replace(/^这天(逢|是|有|的)?/, '').replace(/（[^）]*）/g, '').replace(/，?古书说(能化解不吉|吉利?)|，能化解不吉/, '').replace(/。$/, '');
  // r31-1、r40-7：推荐的日子不先说坏处——没有别的好处可说的，先说几部书说可以
  return (o.cert ? noInlaw : String)(softMonth([good ? `好在${short(good)}` : no && isGood(j) && z.yes.length > z.no.length ? `${z.yes.length} 部书说可以` : '', no && `差在${short(no).replace(/，(古书说.*|所以差一些)$/, '')}`].filter(Boolean).join('；')));
}

/** 填了生日以后这天的等级变了，一句说清从什么变成什么、为什么（D-0042 r10-6、r16-9）。只有「小不利」的写明是低了一级，免得「小不利」和「凶」对不上；看病不写「凶」。 */
export function movedSay(from: string, to: string, why: string, ev?: string): string {
  const w = why.replace(/。$/, '');
  if (ev === 'qiuyi' && /凶/.test(to)) return `这天没列进「能去的」${w ? `：${w}` : ''}；约好了的照常去`;
  // 往上变的先说为什么好了，再说还差在哪（N01-12：「从凶变成平：逢杨公忌」因果是反的）
  if ((TIERS as string[]).indexOf(to) < (TIERS as string[]).indexOf(from) && !/好在/.test(w)) return `这天从「${from}」变成「${to}」：和出生年合得来，所以好一些${w ? `；还差在${w.replace(/^差在/, '')}` : ''}`;
  const down = (TIERS as string[]).indexOf(to) > (TIERS as string[]).indexOf(from) && /小不利|小有不利|差一些/.test(w) && !/降了?一等/.test(w);
  return `这天从「${from}」变成「${to}」${w ? `：${w}` : ''}${down ? `，比「${from}」低一级就是「${to}」` : ''}`;
}
/** 几部书都说不宜、没点名是哪一条的：书上按哪一条把这天排低的，用白话说出来（N02-3：吓完人不说原因）。 */
function lowWhy(z: NonNullable<AlmanacJudgedData['zonghe']>): string {
  const by = z.no.includes('协纪辨方书') ? /^协纪宜忌等第：\S+?（(.+)）$/.exec(z.why.find((w) => w.startsWith('协纪宜忌等第')) ?? '')?.[1] : '';
  if (by === '诸事不宜') return '老黄历把这天排在最末一等，说诸事不宜';
  const hit = by?.split('、').map((n) => [n, shenPlain(n)]).find(([, s]) => s.includes('忌'));
  return hit ? `这天逢「${hit[0]}」，老说法${hit[1].replace(/^古书说|（几部书[^）]*）$/g, '')}` : '';
}
/** 一天只说一条最要紧的（几天比一比用）。 */
export const dayReason = (j: AlmanacJudgedData, o: Opts = {}): string => (o.cert ? noInlaw : String)(reasonOf(j, o));
function reasonOf(j: AlmanacJudgedData, o: Opts): string {
  const lead = leadReason(j, o);
  const z = j.zonghe;
  const named = j.ji.filter((x) => !x.includes('不在《') && !softJi(j, x)).map(plainYxj)[0]?.replace(/^忌丁火日（.*$/, '老讲究丁日不剃头' /* L03-F：「头上会生疮」这类原话在「每部书怎么说」里 */).replace(/^彭祖百忌说(.)日不宜([^，]+)，古书说.*$/, '老讲究$1日不$2') /* 「夫妻分离」也是（14g-B） */;
  if (lead) {
    const r = lead.replace(/。(几部书合看|好在).*$/, '').replace(/，所以只算「平」$/, '');
    // 只剩「另有几条旧讲究」：前面先说书里点名的那一条，或哪部书说不宜；都没有就直说有几条，「还有」不接在空里
    if (!z || !/^另有 \d+ 条旧书讲究/.test(r)) {
      // 同样逢瘟出日，一天凶、一天次吉：差在另有书说不宜，一起说（盲审五 w06f-3）
      const no = z && /凶/.test(tierOf(j)) && /凶|平/.test(tierTrace(j, o).base) ? [...new Set(z.no.map((b) => slotBook(z, b)))].filter((b) => !r.includes(b)) : [];
      return no.length ? `${r}；${no.length > 2 ? `${no.length} 部书` : no.join('')}也${no.length === 1 && offSlot(j) && no[0] === slotBook(z!, '玉匣记') ? '没把这天列进吉日' : '说不宜'}` : r;
    }
    const first = softMonth(named ?? '') || (z.no.length ? noSay(j) : '');
    return first ? `${first}；${r}` : r.replace(/^另有 (\d+) 条旧书讲究说这天不宜/, '有 $1 条旧讲究说这天不太好');
  }
  if (!z) return '';
  if (isGood(j)) return oneBook(z, rowWhy(j, o) || plainBooks(z, z.tier, offSlot(j)), j);
  // 凶的只说两样：几部书怎么说、《玉匣记》点名的那一条（月忌、杨公忌对这件事不算忌的不拿来说）；同一个忌不说第二遍
  const off = offSlot(j), down = downWhy(z, { ...o, ji: j.ji })?.replace(/；又(?!逢(?:归忌|往亡|气往亡)).*$/, '') /* 归忌、往亡免费也说，和会员同一个理由（盲审七 y59f-11） */;
  return [down, named || (down === plainBooks(z, z.tier, off) ? lowWhy(z) : '')].filter((x): x is string => !!x).map(softMonth).join('；').replace(/（已算进等级[^）]*）/g, '');
}
/**
 * 这件事这天哪些时辰不推荐、按哪一段挑（原在 DayDetail，第十轮挪出来给「我只有这几天能办」同用，钟点只从一处算）。
 * ban：古书点名勿取的、冲新人的（pair）、和新人相刑相破相害的（xph）。
 */
export function hourPlan<T extends Parameters<typeof bestHours>[0][number]>(ev: EventId | undefined, cautions: string[] | undefined, hours: T[] | null | undefined, couple?: { bride?: string; groom?: string } | null, win0 = hourWindow(ev ?? '')) {
  // 第六轮 C-10、u5：选了新人生肖（只选一方也算），冲到的时辰不进推荐、不进分享
  const pair = couple && ev && (ev === 'jiaqu' || ev === 'dinghun') ? chongBan([couple.bride, couple.groom]) : new Set<string>();
  // D-0035 F19：婚嫁时辰和新郎、新娘相刑、相破、相害的不进推荐
  const hit = (h: { notes?: string[]; bad?: string[] }) => !!h.notes?.some((n) => /^刑破害注意：\S时与新(娘|郎)(相刑|相破|相害)/.test(n)) || !!h.bad?.some((b) => /^你家：\S时与新(娘|郎)的生肖相害/.test(b));
  const xph = new Set((ev === 'jiaqu' || ev === 'dinghun') && hours ? hours.filter(hit).map((h) => h.zhi) : []);
  const ban = new Set([...bannedHours(cautions), ...pair, ...xph]);
  // 签约推荐的 9–19 点里没有好时辰的，改按能用的 7–19 点挑（和服务器同一窗口）
  const win = ev === 'qiyue' && hours && !bestHours(hours, ban, win0).hours.length ? usableWindow('qiyue') : win0;
  return { ban, pair, xph, win };
}
/** 看的是今天时，已经过了的时辰（子时是前一天 23 点到 1 点，过了 1 点就过了；今晚 23 点起算明天的，和时辰盘同一个算法，盲审 s19）。 */
export function endedHours(date: string, hours: { zhi: string }[]): Set<string> {
  const now = nowClock(), ended = endedBy(date === now.day ? now.h : 0);
  return new Set(hours.map((h) => h.zhi).filter((z) => ended.has(z)));
}
/** 到了 h 点，哪几个时辰已经过完。 */
export const endedBy = (h: number) => new Set([...'子丑寅卯辰巳午未申酉戌亥'].filter((_, i) => 2 * i + 1 <= h));
/** 今天的好钟点过了时，接在「可以办，但」后面；没过的照旧说只有几点能用。 */
/** 理发只有清早能用的，定之前就说清店没开门怎么办（r02f-3：先说只有 7–9 点，定了又说按店里开门去）。 */
export const onlyNow = (ev: string, d: { date?: string; till?: number }, only: string) => ((n) => (d.date === n.day && goneToday(ev, d, n.h) ? GONE : ev === 'titou' && /–[79] 点能用$/.test(only) && !/、/.test(only) ? `${only}，店没开门的按开门时间去` : OFFICE.has(ev) && /^只有 .+点能用$/.test(only) && [...only.matchAll(/(\d+)(?::\d+)?–(\d+)/g)].every(([, a, b]) => +b <= 9 || +a >= 17) ? `${only}，${offHours(ev)}` /* 定了又换一个说法（34i-5） */ : only))(nowClock());
const offHours = (ev: string) => `上班时间没有好钟点，照约好的${ev === 'shangren' ? '报到' : ev === 'qiyue' ? '签' : '办'}就行`;
/** 理发只剩清早能剪的：店多半没开门，首句、提醒、小组件都不拿它打头；宜栏和理发页照写几点（N09f-3）。 */
export const cutEarly = (ev: string, t: { only?: string; till?: number }) => ev === 'titou' && !!t.only && !!t.till && t.till <= 9;
export const GONE = '今天的好钟点过了';
/** 今天的好钟点是不是都过了（D-0042 第八节 2）：过了就不再推今天。till 是服务器给的最后一个好时辰到几点；没给的到这件事时段末尾。开席、看病、考试不挑钟点。 */
export function goneToday(ev: string, d: { till?: number; tier?: string; zonghe?: { tier: string } }, h: number): boolean {
  if (ev === 'chuxing' && (d.tier ?? d.zonghe?.tier) === '平') return h >= 20; // 平的照方便的钟点走，过了 8 点也还能走（N18-Y）
  const win = usableWindow(ev);
  return !NO_HOUR.has(ev as EventId) && h >= (d.till ?? 2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(win[win.length - 1]) + 1);
}
/** 开席、考试、看病不挑钟点：钟点别人定。 */
export const NO_HOUR = new Set<EventId>(['yanke', 'manyue', 'bairi', 'kaoshi', 'qiuyi']);
/** 定下以后，几点到是别人说了算的：公司、学校、法院、民政局。已定的卡、首页、提醒、日历都不叫他挑钟点（r24k-2）；还在挑哪天的照列。 */
export const clockSet = (ev: string, name = '') => NO_HOUR.has(ev as EventId) || /^(shangren|shoufeng)$/.test(ev) || (ev === 'ruxue' && !/^(拜师|学艺)/.test(name)) || name === '领证' || byCourt(ev, name);
type Hr = Parameters<typeof bestHours>[0][number] & { range: string };
/**
 * 这天最能用的一个钟点（第十轮复测 p16-N2、p12-N2、p06-N1）：有好时辰给好时辰；没有的给白天不凶的那个，再没有给早晚能用的，都没有就直说。
 * 几天比一比、哪天去、单日详情同一处算。t 只在有好时辰时给。passed：今天已经过了的时辰（p29-N3）。
 */
/** 白天先说的事（hourLabels.ts「|」），只剩傍晚夜里的好时辰：不叫人那时候去。 */
export const EVE_ONLY = (win: string | undefined, h: { zhi: string }) => !!win?.split('|')[1]?.includes(h.zhi);
/** 要对方上班才办得了的：9–17 点里挑（34h-5：客户 9 点才上班；r31h-3：7–9 点没人跟我签）。 */
const OFFICE = new Set<string>(['qiyue', 'maifang', 'shangren', ...AT_WINDOW]);
/** 几个都能用时先说哪个：最上面那张卡和下面「按你挑时辰」同一个。出远门的，天没亮的时辰不当首选（r28-新3）；只剩清早、晚上的，两段都说（r25f-2）；早上七点店还没开门（p05-新4）；染发要三四个钟头，晚上七点去店要关门（r01f-1）。 */
export const leadHour = <T extends { zhi: string }>(ev: EventId, bs: T[]): T | undefined => (ev === 'chuxing' ? bs.find((h) => !'寅卯戌亥子丑'.includes(h.zhi)) : OFFICE.has(ev) || ev === 'chuaner' || ev === 'shoucai' || ev === 'titou' ? bs.find((h) => '巳午未申'.includes(h.zhi)) : undefined) ?? bs[0];
/** 就挑哪一个：选日子、今日、提醒、手机日历都取这一个。白天办的事只剩傍晚夜里的、要对方上班却不在上班时间的，不叫人挑。 */
export function topHour<T extends Hr>(ev: EventId, bs: T[], win = ''): { best?: T; not?: 'office' | 'late' | 'eve' } {
  const best = leadHour(ev, bs);
  if (!best) return {};
  if (OFFICE.has(ev) && !'巳午未申'.includes(best.zhi)) return { not: 'office' };
  if (!/^(chuxing|namao|naquan)$/.test(ev) /* 接猫狗回家，傍晚正好 */ && SOON_EV.has(ev) && /傍晚|夜|晚|凌晨/.test(hourLabel(best))) return { not: 'late' };
  return win.includes('|') && EVE_ONLY(win, best) ? { not: 'eve' } : { best };
}
/** 几段好钟点。要对方上班才办得了的：大吉、吉只在清早傍晚，可上班时间里有次吉的，就给那一段，不说「上班时间没有好钟点」（盲审五 w59m-2）。 */
export const hoursFor = <T extends Hr>(ev: EventId, hours: T[], ban: Set<string>, win?: string): T[] => {
  const bs = bestHours(hours, ban, win).hours;
  return OFFICE.has(ev) && bs.length && !bs.some((h) => '巳午未申'.includes(h.zhi)) ? ((at) => (at.length ? at : bs))(bestHours(hours, ban, '巳午未申').hours) : bs;
};
/** 「17–19 点、21–23 点」，连着的并成一段。 */
const spansOf = (hs: Hr[]): string => [...hs].sort((x, y) => '子丑寅卯辰巳午未申酉戌亥'.indexOf(x.zhi) - '子丑寅卯辰巳午未申酉戌亥'.indexOf(y.zhi)).map((h) => h.range.replace(/ ?点$/, '').split('–')).reduce<string[][]>((xs, x) => { const l = xs[xs.length - 1]; if (l?.[1] === x[0]) l[1] = x[1]; else xs.push([...x]); return xs; }, []).map((x) => `${x.join('–')} 点`).join('、');
export function hourUse<T extends Hr>(ev: EventId, j: Pick<AlmanacJudgedData, 'cautions'> | null | undefined, hours: T[], couple?: Parameters<typeof hourPlan>[3], win0?: string, passed: Set<string> = new Set()): { t: string; say: string } {
  const { ban, win } = hourPlan(ev, j?.cautions, hours, couple, win0);
  const left = passed.size ? hours.filter((h) => !passed.has(h.zhi)) : hours;
  const bs = hoursFor(ev, left, ban, win), { best: best0, not } = topHour(ev, bs, win);
  // 出远门没有大吉、吉，可白天只有一两段不凶的：选日子写「只有 7–9 点能用」，推算、定日卡、提醒也荐那一段，不说「照常走」（盲审二 s19m-4）
  const only = ev === 'chuxing' && !bs.length ? usableWhenNone(hours, ban, win).calm : [], best = best0 ?? (only.length && only.length <= 2 ? leadHour(ev, only.filter((h) => left.includes(h))) : undefined);
  if (ev === 'kaoshi') { // 几点考由不得自己：上午、下午各说几点出门（原来只给最好的一个，叫上午考的人下午三点出门）
    const [am, pm] = ['辰', '午未'].map((z) => bs.find((h) => z.includes(h.zhi))?.range);
    return { t: '', say: am || pm ? `上午考${am ? `就 ${am}出门` : '的照常走'}，下午考${pm ? `就 ${pm}出门` : '的照常走'}` : '' };
  }
  if (not === 'office') return { t: '', say: offHours(ev) };
  // 提车、签约这类白天办的，好钟点只在傍晚、夜里，就不叫人挑它（N02-11）
  if (not === 'late') return { t: '', say: '钟点照约好的，能挑再挑' /* 上面说「挑个好时辰」，这里别成了两个主意（r29-新5）； 钟点别人定的，没有好的就不提（N20-8） */ };
  if (not) { // 好钟点只在傍晚夜里的不推（N24-2、N23-5）；和挑日子那张卡「白天只有 17–19 点能用」同一个说法（盲审三 t06f-1）
    const calm = orderHours(usableWhenNone(left, ban, win).calm.filter((h) => !EVE_ONLY(win, h)), win)[0], rest = `照常白天${ev === 'banjia' ? '搬' : ev === 'zhuangxiu' ? '开工' : '去'}就行`;
    if (passed.size && left.length < hours.length) return { t: '', say: `现在还能用的是 ${spansOf(bs)}` };
    return { t: '', say: calm ? `白天没有吉时，${hourLabel(calm)}不凶，可以用` : `${/–(2[0-4]|1)\b/.test(spansOf(bs)) ? '' : '白天'}只有 ${spansOf(bs)}能用，赶不上的${rest}` };
  }
  const later = ev === 'chuxing' && best && '寅卯'.includes(best.zhi) ? spansOf(usableWhenNone(left, ban, win).calm.filter((h) => !'寅卯'.includes(h.zhi) && /吉/.test(h.verdict))) : ''; // 早上七点以后还能用的都列，不只说晚上那段（盲审七 y06m-5：明明下午也有）
  const am = ev === 'kaiye' && best && !'辰巳'.includes(best.zhi) ? left.find((h) => '辰巳'.includes(h.zhi) && !jieTag(h) && /吉/.test(h.verdict) && !ban.has(h.zhi)) : undefined; // 开门的店，上午能用的一起说（r20-30-7）
  const noon = passed.size ? '' : noonSay(hours, ban, win);
  if (best) return { t: hourLabel(best), say: `钟点挑${recLabel(best, ev)}${noon && `；${noon}`}${ev === 'banjia' ? '进新家门' /* 搬家要大半天，说清是哪一步（盲审二 s06f-3） */ : ''}${am ? `；上午开门的，${hourLabel(am)}也行` : ''}${ev === 'chuxing' && '寅卯'.includes(best.zhi) ? `；嫌太早、赶不上的，${later ? `${later}也行` : '照车票走就行'}` : ''}` /* 西边、冬天天亮得晚（N18-C、r08-31-4）；八月五点多就亮，不说「天没亮」（盲审七 y06m-11） */ };
  if (noon) return { t: '', say: noon };
  const had = left.length < hours.length && bestHours(hours, ban, win).hours.length > 0;
  const none = had ? '今天的好时辰已经过了' : '白天没有吉时';
  const u = usableWhenNone(left, ban, win), use = (h: string) => (had ? `${none}，还能用的是${h}` : `${none}，${h}可以用`);
  if (ev === 'shangren' && !orderHours(u.calm, win).length) return { t: '', say: '' }; // 报到几点公司定，白天没有合适的就不提，不说夜里（N01-4）
  // 出远门白天没有吉时的，不叫人半夜走（r37-4：带两个孩子，写「子时 23–1 点可以用」）
  const calm = orderHours(u.calm, win)[0];
  if (ev === 'chuxing' && (!had || !calm || /夜|晚|凌晨/.test(hourLabel(calm)))) return { t: '', say: `${none}，${ROAD_ANY}` };
  if (calm) return { t: '', say: had ? use(`${hourLabel(calm)}，不凶`) : `${none}，${hourLabel(calm)}不凶，可以用` };
  const x = xphFallback(left, ban, win, bannedHours(j?.cautions));
  if (x) return { t: '', say: `白天的好钟点都和新人${x.all || x.kinds || '不合'}，要用这天可以退一步用${hourLabel(x.h)}` };
  if (u.after[0]) return { t: '', say: use(afterLabel(u.after[0])) };
  if (ev === 'titou') return { t: '', say: u.out.some((h) => h.zhi === '辰') ? '只有 7–9 点能用，店没开门的按开门时间去' /* 和定之前的卡同一句（onlyNow） */ : '按店里开门的时间去就行' }; // 只剩店没开门的钟点，不说（L03-6）
  const out = orderHours(ev === 'qiyue' ? u.out.filter((h) => '辰戌'.includes(h.zhi)) : u.out)[0];
  return { t: '', say: out ? use(hourLabel(out)) : `${none}，按方便的钟点办` };
}
/** 出行是「平」的那天怎么办：全站只有这一句（r07-4：同是「平」，一天说照常、一天说另挑）。other：忌栏另有忌出行（月忌、诸事不宜）的，写明是另一说。 */
export const flatGo = (other = false) => `${FLAT}，照常出门就好${other ? '；书上另有忌出行的说法，仅供参考' : ''}`;
/** 喜事最近（最好）的一天正逢清明（第十轮复测 p34-N1、p34-5）：选日子、免费预告、官网同一句；alt 是下一个不逢俗忌的上吉、次吉。 */
export const qingDay = (d?: { cautions?: string[] } | null) => isQing(d?.cautions ? { cautions: d.cautions } : undefined); // 和 altDay.ts 同一处认
/** 清明只在卡上提醒、不排后（D-0037 Q1），算「逢不逢俗忌」时不算它。 */
export const sujiSkip = (cautions: string[] = []) => sujiDay(cautions.filter((c) => !c.startsWith('民间习俗：清明')));
/** 「最近的好日子」挑哪天：逢俗忌的让给不逢的；初一、赤狗、元宵、除夕（jump）连「平」也让。免费预告和会员页同一处挑。ds 按先后排好、都是平以上。 */
export function nearGood<T>(ds: T[], of: (d: T) => { tier: string; sj?: boolean; jump?: boolean }): T | undefined {
  const t = (d: T) => of(d).tier !== '平';
  return ds.find((d) => t(d) && !of(d).sj) ?? ds.find((d) => t(d) && !of(d).jump) ?? ds.find((d) => of(d).tier === '上吉') ?? ds.find((d) => !of(d).sj) ?? ds[0];
}
/** 圈出来的几天排先后（凶的也列）：先比等级，白天没有能用时辰的排在能办的后面（同月历「本月最好」的挑法，第十轮复测 p06-N1），再照选日子同一套同级先后。 */
const cmpMine = (a: AlmanacJudgedData, b: AlmanacJudgedData) => TIERS.indexOf(tierOf(a)) - TIERS.indexOf(tierOf(b)) || Number(noHourDay(a)) - Number(noHourDay(b)) || compareZonghe(a, b);
export const orderMine = <T extends AlmanacJudgedData>(ds: T[]): T[] => [...ds].sort((a, b) => cmpMine(a, b) || (a.date < b.date ? -1 : 1));
/** 相对好的一天：要对方上班的事先挑工作日，再照同一套先后。 */
export function nearBest<T extends AlmanacJudgedData>(days: T[], office?: (d: string) => boolean): T | undefined {
  const work = office ? days.filter((d) => office(d.date)) : days;
  return orderMine(work.length ? work : days)[0];
}
/**
 * 日子定了的，前后三天有没有更好的；没定的，往后 7 天里相对好的（第十轮复测 p10-N1、p07-N1：说「没有更好的」，隔天就是上吉）。
 * better：等级更好；ahead：等级一样、同级里排在前面（和「我只有这几天能办」同一个先后）；none：真的没有。days 要给全前后三天（跨月的由调用处补上邻月）。
 */
export function whichDay<T extends AlmanacJudgedData>(days: T[], picked: T | null | undefined, from: string, office?: (d: string) => boolean): { show: T; kind: 'better' | 'ahead' | 'none' | 'week' } | null {
  const gap = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 864e5;
  const best = nearBest(days.filter((d) => d.date >= from && (picked ? Math.abs(gap(d.date, picked.date)) <= 3 : gap(d.date, from) < 7)), office);
  if (!picked) return best ? { show: best, kind: 'week' } : null;
  if (!best || best.date === picked.date || cmpMine(best, picked) >= 0 || /凶/.test(tierOf(best)) /* 前后最好的也是凶：不劝人改到另一个凶日（r08-3） */) return { show: picked, kind: 'none' };
  return { show: best, kind: tierOf(best) === tierOf(picked) ? 'ahead' : 'better' };
}
/** 婚礼上午 5–13 点里，时辰盘上写凶、标「不推荐」的是哪几段（盲审七 y03m-8：只说避开冲新人的 7–9 点，9–11 点也是大凶）；四段都不合适给「全」。 */
export const amOff = (hours: Hr[], ban: Set<string>): string => { const bad = hours.filter((h) => '卯辰巳午'.includes(h.zhi) && (/凶/.test(h.verdict) || noRec(h) || ban.has(h.zhi))); return bad.length === 4 ? '全' : spansOf(bad); };
/** 上午接亲的那句后面接着说避开哪几段；off 是 amOff。 */
export const amAvoid = (am: string, off: string): string => (!/^上午接亲/.test(am) || !off ? am : off === '全' ? '上午没有好钟点，当地习惯上午接亲的照习惯来' : `${am}，避开 ${off}`);
/** 接亲只有下午的钟点：上午接亲的照当地来（N04-7、N04-13）。定好的那张卡、前一晚和当天的提醒同一句，不带句号；不该说给空。 */
export const amLocal = (event: string | undefined, name: string, hour = ''): string =>
  event === 'jiaqu' && name !== '领证' && Number(/(\d+)(?::\d\d)?–/.exec(hour)?.[1]) >= 11 ? '上午接亲的，照当地习惯定时间'
    : /过大礼|下聘|聘礼|彩礼|纳采/.test(name) && Number(/(\d+)(?::\d\d)?–/.exec(hour)?.[1]) >= 17 ? '白天送礼的，照当地习惯定时间' /* r11e-3 */ : '';
