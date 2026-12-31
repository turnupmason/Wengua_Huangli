/** 推算「八字合婚」：两人生日看几种合婚法，并按女方生肖排宜婚的月份。全部在手机上算（domain/hehun.ts）。 */
import { PrintButton } from '../../PrintButton';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { endR, tidy, tidyUser, toldAs, withGo } from '../../tidy';
import { onlyHere } from '../../../services/stays';
import { ZHI } from '../../../domain/ganzhi';
import type { HehunResult, HehunTables } from '../../../domain/hehun';
import { fetchDianjiData } from '../../../services/knowledge';
import { shareCard, copyWords } from '../toolShareLazy';
import { CARD_NOTE } from '../../../domain/shareLimit';
import { MAX_MONTH, noHourDay, sujiDay, tierOf, type Couple, type Zhu } from '../../../domain/almanacShared';
import { jumpName, onlyHours } from '../../../domain/rank';
import { readTa } from '../../../services/ta';
import { normTime, placeFrom, readPlace, toBeijing, useJia, useJiaStore, LICHUN_NOTE, isLichunDay } from '../../../services/jia';
import { HUN_GZ_KEY, pickArgs } from '../../../services/pickArgs';
import { fetchOften, fetchTeaser, fetchYear } from '../../../services/api';
import { shiftMonth, weekOf } from '../../../domain/selection';
import { shareBase } from '../../../domain/shareBase';
import { hunDownSay } from '../../../domain/hunSay';
import { holidayDefault } from '../../../services/holidayRegion';
import { WX5 } from '../../../domain/ganzhi';
import { BirthInput, BirthPlace, birthTz } from '../../BirthInput';
import { nowParts, okTime, BadTime, FastNote, split, ANIMALS, TrialCtx, Spend, useSaved, useDraft, useReplay, Form, Fetching, useReveal, Live, useBad, Bad, RANGE_SAY, TimeZh, SaveBirth, SaveTa, minor, minorSay, LATE_ZI, useRun } from '../toolKit';
import { Answer, More, OpenMore, TagTable, Todo, type Tone } from '../answer';
import { bornAt, bornSum, SetPick, cnDate, inRange, late, lichunSay, loadLunar, otherYear } from '../toolBase';
import { lunarOf } from '../../../domain/lunarLite';
import { openDates } from '../../../services/picked';
import { DateBox } from '../../DateBox';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/hehun'), loadLunar()]).then(([a, b]) => ({ ...a, ...b })));

// ================= 合婚 =================
const TABLES = ['sources/data/B080-hehun.json', 'sources/data/B080-peihun.json', 'sources/data/B050-60nv.json', 'sources/data/B013-v3-jiaqu.json'];
let tablesP: Promise<HehunTables> | null = null;
const loadTables = () => {
  tablesP ??= Promise.all(TABLES.map((p) => fetchDianjiData(p))).then(([a, b, c, d]) => ({ hehun: JSON.parse(a.text), peihun: JSON.parse(b.text), nv60: JSON.parse(c.text), aotou: JSON.parse(d.text)['三元合婚'] }));
  tablesP.catch(() => (tablesP = null));
  return tablesP;
};


/** 合婚逐项结论的叫法：书里「中」的一项（不好不坏）说平常（第三轮 I-02）。 */
// 第六轮 I-17：凶的一项写「要留意」、灰色，不让红「凶」比结论还显眼；2026-12-16 改白话：相合／平常／要留意
const ROW_SAY: Record<HehunResult['items'][number]['verdict'], string> = { 吉: '相合', 中: '平常', 凶: '要留意', 参考: '参考' };

/** 「每种合婚法怎么说」里每一项的结论：只看本人生日的几项说带没带。 */
const itemSay = (it: HehunResult['items'][number]) => (it.method === '生日里的婚姻忌讳' ? (it.verdict === '吉' ? '没有' : '要留意') : it.personal ? `个人提示，${it.verdict === '凶' ? '老说法，看看就好' : '没有带'}` : ROW_SAY[it.verdict]);

/** 结论表里每一行的叫法和书里的方法名；折叠「各种合婚法怎么说」照同一个次序、同一个叫法，一行对一段。 */
const FACT: [string, string][] = [['生肖', '属相合婚'], ['纳音五行', '纳音合婚'], ['命宫配对', '吕才九宫合婚'], ['两人生日', '八字对看'], ['配婚年表', '配婚年表'], ['生日里的忌讳', '生日里的婚姻忌讳']];
const factAt = (m: string) => FACT.findIndex((x) => x[1] === m) + 1 || 99;
const factName = (m: string) => { const l = FACT[factAt(m) - 1]?.[0]; return !l ? m : m.endsWith('合婚') ? `${l}（${m}）` : l; };

/** 窄屏下 .dj-share 两列：单个长按钮占满一行，不断成「生日」两行。 */
const WIDE = { gridColumn: '1 / -1' } as const;

const hunQuery = (r: HehunResult, o: { noWengGu: boolean; noFumu: boolean }) => `&b=${encodeURIComponent(r.female.year[1])}&g=${encodeURIComponent(r.male.year[1])}${o.noWengGu ? '&wg=1' : ''}${o.noFumu ? '&fm=1' : ''}`;
/** 「选日子 › 婚嫁」里的一天和它的等级。 */
export interface HunNear { date: string; tier: string; /** 选日子里写着的老讲究（这个月对新郎不利、披麻日），这里先提一句（第十轮回归 p24）。 */ heed?: string; /** 好时辰都和新人相害（相刑、相破）的，和选日子同一认法（第十轮复测 p24-N2）。 */ hour?: string; /** 接亲只有哪几点能用。 */ only?: string; /** 那天要办退一步用哪个钟点。 */ back?: string }
/** 往后看几年（每年一次 fetchYear；找够 HUN_ENOUGH 天上吉、次吉就不再往后取）。改年数时一并改「往后三年」两处说法。 */
const HUN_YEARS = 3;
const HUN_ENOUGH = 4;
/** 这天婚嫁的老讲究，合婚清单里先提一句。 */
export const hunHeed = (x: Parameters<typeof tierOf>[0] & { cautions?: string[] }): string => {
  const s = JSON.stringify([x.zonghe, x.cautions]);
  return [((m) => m && `这个月对${m[1]}不利`)(/这个月[^"]{0,12}对(新[郎娘](?:的父母)?)/.exec(s)), /披麻/.test(s) && '逢披麻日', ((j) => j && `逢${j}`)(jumpName(x)) /* 赤狗日、元宵，选日子里写着「先选别的」（盲审四 v03m-5） */].filter(Boolean).join('、');
};
/** 选日子那天写「N 点的好时辰都和新人相害……」（few 以「＃」开头）的，取出是哪一种不合。 */
export const hunHour = (few?: string) => /^＃.*?的好时辰都和新人(.+?)，实在/.exec(few ?? '')?.[1];
/** 同一句里退一步能用的钟点：「9–11 点」。 */
const hunBack = (few?: string) => /可退一步用.时（([^，；）]+)/.exec(few ?? '')?.[1];
/** 退一步也只剩天亮前（5–7 点）的：排在最后才列，列了就写明是天亮前。 */
const hunDark = (x: HunNear) => !!x.hour && /–[1-7] 点/.test(x.back ?? '');
/** 婚期核对结果：days 往后三年里的上吉、次吉（按日期），flat 一天都没有时最近的几天「平」；calm 介意婚凶年的，下一个不犯的年份里没有俗忌、没有上面这些讲究的头一天。 */
export interface HunFound { days: HunNear[]; flat: HunNear[]; calm?: string }
/** 白天（5–17 点起）接得了亲：只剩傍晚、夜里能用的，不拿来换白天时辰不合的日子（盲审二 s23m-M1：叫人改看 3月8日，那天只有 19–21 点能用）。 */
export const hunDay = (x: Pick<HunNear, 'only'>) => !x.only || [...x.only.matchAll(/(\d+)–\d+ 点/g)].some(([, a]) => +a >= 5 && +a < 17);
/** 介意时辰的换哪天：一点讲究都没有、白天有好时辰的，离得最近的那天；没有就不指。 */
export const hunSwap = (d: HunNear, list: HunNear[]): HunNear | undefined => {
  const far = (x: HunNear) => Math.abs(Date.parse(x.date) - Date.parse(d.date));
  return list.filter((x) => x !== d && !x.hour && !x.heed && hunDay(x) && !guiyueOf(x.date)).sort((a, b) => far(a) - far(b))[0];
};
const monthHeed = (x: HunNear) => /这个月对/.test(x.heed ?? '');
/** 第十轮复测 p05-N3 p11-N3：页面、分享先列哪几天——月份、时辰对新人没有不利的先给，不够再补；几天都是同一句不利的只说一次（same、sameHour）。 */
export function hunPick(f: HunFound): { shown: HunNear[]; rest: HunNear[]; same: string; sameHour: string; calmFirst: boolean } {
  const list = f.days.length ? f.days : f.flat;
  const rank = (x: HunNear) => (hunDark(x) ? 3 : monthHeed(x) ? 2 : x.hour ? 1 : 0);
  const use = new Set([0, 1, 2, 3].flatMap((k) => list.filter((x) => rank(x) === k)).slice(0, HUN_ENOUGH));
  const shown = list.filter((x) => use.has(x)).sort((a, b) => Number(hunDark(a)) - Number(hunDark(b)));
  const says = new Set(shown.map((x) => /这个月对新[郎娘](?:的父母)?不利/.exec(x.heed ?? '')?.[0] ?? ''));
  return { shown, rest: list.filter((x) => !use.has(x)).slice(0, 8), same: shown.length > 1 && says.size === 1 ? [...says][0] : '', sameHour: shown.length > 1 && shown.every((x) => x.hour) ? [...new Set(shown.flatMap((x) => x.hour!.split('、')))].join('、') : '', calmFirst: shown.some((x, i) => x !== list[i]) };
}
/** 列的日子落在合婚书说不宜的年份：页面先说一次，分享图、复制文字带同一句（第十轮复测 p38-N2）。 */
export const hunDown = (p: HehunResult['plan'], dates: string[]) => { const ys = new Set(dates.map(calc.now!.lichunYear)); return p.downWhy.filter((x) => ys.has(x.y)); };
export { hunDownSay };
/** 大字按表里几项相合、几项要留意分（第十轮复测 p24-5：原来四对里三对同一个标题）。 */
export function hehunHead(g: number, n: number, b: number, noWed: boolean): string {
  const [yi, ok] = noWed ? ['', ''] : ['，宜婚', '，可以结婚'];
  const heed = `${b}\u00a0项要留意`;
  if (!b) return !g ? `两人八字平常，没有不合的${ok}` : g * 2 >= n ? `两人八字相合${yi}` : `两人八字还不错，没有不合的${ok}`;
  if (g > b) return g * 2 >= n ? `两人大体相合，${heed}${yi}` : `两人八字还不错，${heed}${ok}`;
  return g === b ? '有合的也有要留意的，两人处得来最要紧' : g ? '几种合婚法说法不一，两人处得来最要紧' : n > b * 2 ? `大多平常，${heed}，两人处得来最要紧` : '要留意的多一些，两人处得来最要紧';
}
/** 结论卡左边那条的颜色，跟着 hehunHead 的大字走：有相合且多过要留意的用吉色；要留意的不少于相合的用提醒色；全是平常的不分好坏（不用吉色）。 */
export const hehunTone = (g: number, b: number): Tone | undefined => (!b ? (g ? 'ji' : undefined) : g > b ? 'ji' : 'ping');
/** 命宫三等各有多常见：男女命宫九宫配九宫 81 种，上等 31、中等 30、下等 20（测试按配婚表数过）。 */
export const GONG_OFTEN: Record<string, string> = { 上等: '十对里约有四对是这样', 中等: '十对里约有四对是这样', 下等: '四对里约有一对是这样' };
/** 书里月份的叫法（还没一天天核对时用：免费试用、取不到）。发给对方看的，不写节气月名、「未一天天核对」、站内路径（r14h-7）；没核对这件事页面上说。 */
export const HUN_BEST = '按女方生肖的大利月';
const noJie = (x: string) => x.replace(/（[^（）]*）$/, '');
/**
 * 分享里的婚期一句。2026-12-16 创始人：书里「最合」的月份常常一天天细看没有上吉、次吉，
 * 婚期改以「选日子 › 婚嫁」逐日的等级为准（已含两人生肖、婚凶年、对新人不利的月份），书里的月份只作说明。
 */
/** near（免费，D-0036 第 15 条）：一天天核对过、最近有次吉以上日子的月份（YYYY-MM；null 三年里没有）；不给时照书上的月份说。 */
/** 第九轮 T5（x11-B2、z5-T3）：农历七月（鬼月）的日子注一句（选日子、日课单都注；只注，不改等级、不去掉）。 */
export const guiyueOf = (d: string) => Math.abs(calc.now!.Solar.fromYmd(Number(d.slice(0, 4)), Number(d.slice(5, 7)), Number(d.slice(8))).getLunar().getMonth()) === 7;
export function hehunWhen(plan: HehunResult['plan'], found?: HunFound, near?: string | null): string[] {
  const say = (l: HunNear[]) => l.slice(0, 3).map((d, i, a) => `${cnDate(d.date).slice(i && a[i - 1].date.slice(0, 4) === d.date.slice(0, 4) ? 5 : 0) /* 同一年的只写一次年份 */}（${weekOf(d.date)}，${d.tier}${guiyueOf(d.date) ? '，逢农历七月鬼月' : ''}）`).join('、');
  // 前三个里没有上吉、后头有的，补一句（盲审 s04：页面上唯一的上吉没进分享）
  const top = found?.days.find((d) => d.tier === '上吉' && !hunDark(d));
  if (found?.days.length) return [`最近宜婚的日子：${say(hunPick(found).shown)}${top && !hunPick(found).shown.slice(0, 3).some((d) => d.tier === '上吉') ? `；等级最高的是${say([top])}` : ''}`];
  if (found?.flat.length) return [`往后三年没有上吉、次吉的日子；最近「平」的日子：${say(hunPick(found).shown)}`];
  if (found) return [];
  // 第八轮三 H1：先说最近能办的（比书上大利月早），和页面同一个次序
  const soon = near ? [`最近能办的月份：${hunYm(near)}`] : near === null ? [] : plan.soon.length ? [`最近能办的月份：${plan.soon.map(noJie).join('；')}`] : [];
  return [...soon, ...(plan.best.length ? [`${HUN_BEST}：${plan.best.slice(0, 2).map(noJie).join('；')}`] : [])];
}
const hunYm = (m: string) => `${Number(m.slice(0, 4))}年${Number(m.slice(5))}月`;
/**
 * 免费（D-0036 第 15 条）：从这个月起三年里最近有次吉以上日子的月份，和免费「选日子 › 婚嫁」预告同一个接口、同一个结论；只给月份，哪天留给会员。
 * 这个月有就是这个月；没有时预告给 12 个月里最近的月份（year.firstTop），再没有往后一年接着找。
 */
export async function hunNearMonth(couple: Couple, zhu: Zhu | undefined, today: string, teaser = fetchTeaser): Promise<string | null> {
  const end = addYears(today.slice(0, 7), HUN_YEARS);
  for (let m = today.slice(0, 7); m < end && m <= MAX_MONTH; ) {
    const t = await teaser(m, 'jiaqu', today, couple, zhu);
    if (t.top > 0) return m;
    if (!t.year) m = shiftMonth(m, 1); // 这个月只有「平」的，预告不给一年的数，看下个月
    else if (t.year.firstTop) return t.year.firstTop < end ? t.year.firstTop : null;
    else m = addYears(m, 1);
  }
  return null;
}
/** 节气月（立春起为 1；交节当天按新月，与选日子同口径）。 */
const jieMonth = (d: string) => (ZHI.indexOf(calc.now!.Solar.fromYmd(Number(d.slice(0, 4)), Number(d.slice(5, 7)), Number(d.slice(8))).getLunar().getMonthZhi()) + 10) % 12 + 1;
/** 按立春分的年（交节当天算新年）。 */
/** 嫁娶月按节气月（和选日子同一口径，D-0047）；农历月初一和交节最多差半个月。 */
export const MONTH_SAY = '月份按节气算（立春起算正月）；民间也有直接按农历月看的，两种算法每月的起止会差几天到半个月。';
const jieYear = (d: string) => { const y = Number(d.slice(0, 4)); return jieMonth(d) >= 11 && Number(d.slice(5, 7)) <= 2 ? y - 1 : y; };
const addYears = (m: string, k: number) => `${Number(m.slice(0, 4)) + k}${m.slice(4)}`;

/** 定好的那天是这一等，跟着说怎么办；还没取到等级时不说。 */
const WED_SAY: Record<string, string> = { 上吉: '日子不用再挑，时辰再看看' /* 好日子也有好钟点都和新人不合的（盲审四 v04f-5） */, 次吉: '照用也行', 平: '照办也行，想更好的再挑一天', 凶: '还能改的话换一天', 大凶: '还能改的话换一天' };
/** 两人现在到哪一步（第十轮 p05-4）。 */
type Stage = '恋爱' | '结婚' | '已婚';
const STAGES: [Stage, string][] = [['恋爱', '恋爱中'], ['结婚', '准备结婚'], ['已婚', '已结婚' /* 四个字加勾，小屏大字贴到边 */]];

export default function HehunTool() {
  const [jia] = useJia();
  const [store] = useJiaStore();
  const [ta] = useState(readTa);
  // 不填示例生日：直接点「测算」会得出一份像真的结果（AI 用户 u3）
  // 出生地没选过是 undefined（第四轮 O-14：海外不默认北京时间）
  const blank = { md: '', mt: '', mz: undefined as string | undefined, fd: '', ft: '', fz: undefined as string | undefined, noWengGu: false, noFumu: false, stage: (jia.engaged ? '结婚' : '') as Stage | '' /* 没说过的一个都不勾，结果照恋爱中说（N17-10、N14f-5） */ };
  // 「我家」里的生日一键带入（第三轮试用 u3 m3 y3）：夫妻的丈夫、妻子；单身的按性别填一方。
  // 第五轮 I-25：带原来的生日、时刻和出生地（和出日课一样），排八字时才换成北京时间，不再把换算后的日期填进框里
  const man = { md: jia.birth ?? '', mt: jia.time ?? '', mz: birthTz(jia.tz, jia.time) ?? '' };
  const woman = { fd: jia.birth ?? '', ft: jia.time ?? '', fz: birthTz(jia.tz, jia.time) ?? '' };
  const fromJia: Partial<typeof blank> = jia.single ? (jia.sex === '女' ? woman : jia.sex === '男' ? man : {}) : jia.yet ? {} /* 没选自己是哪一方：不替人填，点一下再填（盲审六 x60f-4） */ : { ...man, fd: jia.nvBirth ?? '', ft: jia.nvTime ?? '', fz: birthTz(jia.nvTz, jia.nvTime) ?? '' };
  const ta2 = jia.yet && jia.nvBirth ? { d: jia.nvBirth, t: jia.nvTime ?? '', z: birthTz(jia.nvTz, jia.nvTime) ?? '' } : undefined; // 另一半跟着填到另一边
  const hasJia = !!(fromJia.md || fromJia.fd);
  // N14-5：填过自己的生日、没说性别或哪一方的，点一下填到男方或女方，不用再打一遍
  const myBirth = !!jia.birth && ((!!jia.single && !jia.sex) || !!jia.yet);
  // 第五轮 I-37：「我家」两人的生日都填了，进来就带上（替别人看，改掉就行）
  const saved = useSaved<typeof blank>((x) => (!fromJia.md || x.md === fromJia.md) && (!fromJia.fd || x.fd === fromJia.fd) /* 「我家」后来改过生日的，照改过的填 */);
  const wed = openDates(nowParts().date).find((x) => x.event === 'jiaqu' && x.name !== '领证')?.date;
  const [form, setForm] = useDraft('hehun', saved ?? (!jia.single && jia.birth && jia.nvBirth ? { ...blank, ...fromJia } : blank), JSON.stringify([jia.name, fromJia]));
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<HehunResult | 'bad' | 'net' | null>(null);
  const { fail, ok, at } = useBad();
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState('');
  // undefined 正在核对，false 取不到
  const [found, setFound] = useState<HunFound | false>();
  const [attempt, setAttempt] = useState(0);
  const trial = useContext(TrialCtx);
  const free = !!trial;
  // 免费：最近有次吉以上日子的月份（D-0036 第 15 条）；undefined 正在取，false 取不到（照书上的月份说）
  const [freeNear, setFreeNear] = useState<string | null | false>();
  /** 只领证的（登记处工作日才办）：最近哪个月的工作日里有好日子，和选日子「只是去领证」同一个结论（p13-N8）。 */
  const [certNear, setCertNear] = useState<string | null>();
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const jiaFill = fromJia;
  // 第十轮（回归新发现）：切「哪一套」后生日框跟着换成那一套的（免费试用锁住时不换）
  const lastSet = useRef(jia.name);
  useEffect(() => {
    if (lastSet.current === jia.name) return;
    lastSet.current = jia.name;
    // p36-7：刚把这两个生日存进「我家」的，套名也会变，框里本来就对，不动
    if ((!fromJia.md || fromJia.md === form.md) && (!fromJia.fd || fromJia.fd === form.fd)) return;
    if (!trial?.spent && hasJia) setForm({ ...blank, ...fromJia });
  }, [jia.name]); // eslint-disable-line react-hooks/exhaustive-deps
  // 「我家」选了准备结婚、生日正是带入的那两个：凶项里「晚婚」一说可以不看（I-03 u3）；已婚夫妻不写等级字眼、婚期只作参考（第五轮 I-05、I-36）
  const mine = !!jiaFill.md && !!jiaFill.fd && form.md === jiaFill.md && form.fd === jiaFill.fd;
  const engaged = !!jia.engaged && mine;
  // 第六轮 I-24：手填两人生日的也能说「已经结婚」，同样不写「中下」这类等级字眼
  const jiaWed = !jia.single && !jia.engaged && mine;
  // 第十轮 p05-4：先问两人现在到哪一步；刚认识、恋爱中的不问长辈、不列婚期、不说「宜婚」
  const stageOf = (f: typeof form): Stage => (jiaWed ? '已婚' : f.stage === '' ? '恋爱' : f.stage ?? ((f as { wed?: boolean }).wed ? '已婚' : '结婚'));
  const stage = stageOf(form), keepWed = jiaWed && { stage: '已婚' as const }; // 减一小时退到前一天，生日和「我家」的对不上了，还是这对夫妻
  const married = stageOf(ran ?? form) === '已婚'; // 结果按测算时选的说
  const love = stageOf(ran ?? form) === '恋爱';
  const noDays = married || love; // 不列婚期
  const box = useReveal(res);
  // 只在进页面时按填过的展开；勾掉最后一项时不收起（收起会让下面整块跳动）
  const [eldersOpen] = useState(form.noWengGu || form.noFumu);
  const animal = (gz: string) => ANIMALS[ZHI.indexOf(gz[1])];
  const failed = !free && found === false;
  const when = (r: HehunResult) => married || love ? [] : failed
    ? []
    : [...hehunWhen(r.plan, free ? undefined : found || undefined, free && freeNear !== false ? freeNear : undefined), ...((s) => (s ? [s] : []))(hunDownSay(hunDown(r.plan, !free && found ? hunPick(found).shown.slice(0, 3).map((d) => d.date) : freeNear ? [`${freeNear}-28`] : [])))];
  /** 第十轮 p24-1、p11-1：和「选日子 › 婚嫁」同一份参数（pickArgs），两页同一天才是同一个等级；婚期从两人都能登记那天起（p05-2）。 */
  const hunArgs = (r: HehunResult, f: typeof form) => {
    try { localStorage.setItem(HUN_GZ_KEY, JSON.stringify({ groom: r.male.year, bride: r.female.year })); } catch { /* 存不了：选日子那页只按生肖 */ }
    const a = pickArgs({ event: 'jiaqu', jia, today: nowParts().date, bride: r.female.year[1], groom: r.male.year[1], noWengGu: f.noWengGu, noFumu: f.noFumu, placeShan: jia.places?.find((x) => x.name === placeFrom(readPlace(), jia, 'jiaqu'))?.shan, whoSel: null });
    return { couple: { ...a.couple!, groomGz: r.male.year, brideGz: r.female.year }, zhu: a.zhu };
  };
  const fromDay = (f: typeof form) => { const t = nowParts().date; const ok2 = calc.now!.canMarryFrom(f.md, f.fd); return ok2 > t ? ok2 : t; };
  const run = useRun([calc], async (f: typeof form = form) => {
    setShared('');
    setRes(null);
    setAttempt((n) => n + 1);
    setFound(undefined);
    if (!f.md) return fail('md', '先填男方的出生日期。', !f.fd && ['fd', '先填女方的出生日期。']);
    if (!f.fd) return fail('fd', '先填女方的出生日期。');
    for (const [k, who] of [['md', '男方'], ['fd', '女方']] as const) {
      if (!inRange(f[k])) return fail(k, `${who}出生日期请填 ${RANGE_SAY}。`); // 2100 年也照算的问题（第三轮试用 u5）
      if (f[k] > nowParts().date) return fail(k, `${who}出生日期不能晚于今天，请再看一下填的日子。`); // 第四轮 I-46：直接输入能填到未来
      if (minor(f[k])) return fail(k, minorSay(who, '合婚')); // 第四轮 v14f-1：41 岁配 6 岁也说「相合」
    }
    ok();
    setBusy(true);
    setRan(f);
    try {
      const t = await loadTables();
      // 填了出生地的，先换成北京时间再推（O-04②）
      const P = (d0: string, t0: string, tz?: string) => {
        const [d, tm] = toBeijing(d0, normTime(t0) ?? '', tz) as [string, string];
        return { ...split(d, tm || '12:00'), hh: okTime(tm) ? Number(tm.split(':')[0]) : null };
      };
      try {
        setRes(calc.now!.hehun(P(f.md, f.mt, f.mz), P(f.fd, f.ft, f.fz), t, Number(fromDay(f).slice(0, 4)), fromDay(f), { engaged, married: stageOf(f) === '已婚', noWengGu: f.noWengGu, noFumu: f.noFumu }));
      } catch {
        setRes('bad');
      }
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  });
  useReplay(() => void run(), saved !== undefined);
  // 免费：最近有次吉以上日子的月份（只给月份），和免费选日子预告同一个结论（D-0036 第 15 条）
  useEffect(() => {
    setFreeNear(undefined);
    setCertNear(undefined);
    if (!free || !ran || !res || typeof res !== 'object' || married || love) return;
    let on = true;
    const { couple, zhu } = hunArgs(res, ran);
    hunNearMonth(couple, zhu, fromDay(ran)).then((m) => on && setFreeNear(m), () => on && setFreeNear(false));
    hunNearMonth(couple, zhu, fromDay(ran), (m, e, f, c, z) => fetchTeaser(m, e, f, c, z, false, undefined, undefined, holidayDefault() || 'x')).then((m) => on && setCertNear(m), () => {}); // 取不到就不说
    return () => void (on = false);
  }, [res, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  /** 定好的婚礼那天按两人出生年是什么等级：和首页「定好的日子」同一个接口、选日子同一份参数，不再一处说不用挑、一处说降了级（r12h-4）。 */
  const [wedTier, setWedTier] = useState('');
  useEffect(() => {
    setWedTier('');
    if (!wed || !ran || !res || typeof res !== 'object' || married || love) return;
    let on = true;
    fetchOften(wed, 1, [{ e: 'jiaqu', ...hunArgs(res, ran) }]).then((r) => on && setWedTier(r.days[0]?.tiers[0]?.tier ?? ''), () => {}); // 取不到就只说月份
    return () => void (on = false);
  }, [res, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // 婚期：从这个月起一年一年取「选日子 › 婚嫁」逐日的等级（会员接口），找够几天上吉、次吉或看满三年为止
  useEffect(() => {
    if (free || !ran || !res || typeof res !== 'object' || noDays) return;
    let on = true;
    const { couple, zhu: cz } = hunArgs(res, ran);
    const today = fromDay(ran);
    (async () => {
      const all: HunNear[] = [];
      for (let k = 0; k < HUN_YEARS; k++) {
        const m = addYears(today.slice(0, 7), k);
        if (m > MAX_MONTH) break;
        const y = await fetchYear(m, 'jiaqu', couple, cz);
        all.push(...y.days.filter((x) => x.date >= today && !noHourDay(x)).map((x) => ({ date: x.date, tier: tierOf(x), heed: hunHeed(x), hour: hunHour(x.few), back: hunBack(x.few), only: onlyHours(x, 'jiaqu') })));
        const top = all.filter((x) => x.tier !== '平');
        if (top.length >= HUN_ENOUGH && top.some((x) => !monthHeed(x))) break; // 第十轮复测 p05-N3：够数了、但月份都对新人不利的，再往后找一年
      }
      all.sort((a, b) => (a.date < b.date ? -1 : 1));
      const f: HunFound = { days: all.filter((x) => x.tier !== '平'), flat: all.filter((x) => x.tier === '平').slice(0, HUN_ENOUGH) };
      // 第十轮复测 p24-N3：「介意的看 2029 年」直接落在没有赤狗、披麻这些俗忌的那天
      const hit = hunDown(res.plan, hunPick(f).shown.map((x) => x.date));
      const y1 = hit.length ? res.plan.years.find((y) => y > hit[0].y) : undefined;
      if (y1) {
        const ds = ((await fetchYear(`${y1}-02`, 'jiaqu', couple, cz).catch(() => null))?.days ?? []).filter((x) => calc.now!.lichunYear(x.date) === y1 && x.date >= today && tierOf(x) !== '平' && !noHourDay(x) && !sujiDay(x.cautions));
        f.calm = (ds.find((x) => !hunHeed(x) && !hunHour(x.few) && hunDay({ only: onlyHours(x, 'jiaqu') })) ?? ds.find((x) => !hunHeed(x)) ?? ds[0])?.date;
      }
      return f;
    })().then((f) => on && setFound(f), () => on && setFound(false));
    return () => void (on = false);
  }, [res, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // 收起的细节打印时也要印出来（第五轮 I-22）
  useEffect(() => {
    const on = () => document.querySelectorAll<HTMLDetailsElement>('details.dj-print-open').forEach((d) => (d.open = true));
    window.addEventListener('beforeprint', on);
    return () => window.removeEventListener('beforeprint', on);
  }, []);
  return (
    <div className="dj-tool">
      <div className="no-print"><Form title="双方生辰" onRun={() => void run()} busy={busy} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} sum={!!res && typeof res === 'object' && ran && `男 ${bornSum(ran.md, ran.mt)}${bornAt(ran.mz)}，女 ${bornSum(ran.fd, ran.ft)}${bornAt(ran.fz)}${jiaWed || ran.stage !== '' /* 没选过的不替他写「恋爱中」 */ ? `，${STAGES.find(([v]) => v === stageOf(ran))![1]}` : ''}`} note={onlyHere()} /* 设计复审 g4-35：导流句「只知道一方生肖…」挪进说明卡「怎么用」；隐私句是第十轮 P-04「照实写发了什么」，原样保留 */>
        <p className="alm-place-pick sd-pick pro-wide" role="group" aria-label="两人现在">
          <span>{tidy('两人现在（刚认识的选「恋爱中」，不选也按它说）') /* 超大字号「恋爱中」拆在两行：引号里的短词不拆，走 tidy（D-0047 第 40 条） */}</span>
          {STAGES.map(([v, t]) => <button key={v} type="button" disabled={jiaWed} aria-pressed={stage === v && (jiaWed || form.stage !== '' || !!ran /* 没选就算的照恋爱中说，亮出来 */)} onClick={() => { set({ stage: v }); if (ran && res) void run({ ...form, stage: v }); /* 结果出来后才说准备结婚的，点了就换，不用再按一次测算 */ }}>{t}</button>)}
          {jiaWed && <small className="alm-src">{tidy('你在「我家」填的是夫妻，先选了「已结婚」。要替别人看，先改下面的生日。')}</small>}
        </p>
        {/* 第五轮 I-38：存了几套「我家」时可以切（替女儿合婚） */}
        <SetPick />
        {/* 2026-12-16：哪一套填了生日就一直留这一行，切到没填的那套时按钮变灰，下面不跳 */}
        {myBirth ? <p className="dj-chips pro-wide"><b>{tidy('你的生日填到')}</b><button type="button" onClick={() => set({ ...man, ...(ta2 && { fd: ta2.d, ft: ta2.t, fz: ta2.z }) })}>男方</button><button type="button" onClick={() => set({ ...woman, ...(ta2 && { md: ta2.d, mt: ta2.t, mz: ta2.z }) })}>女方</button></p> : store.sets.some((x) => x.birth || x.nvBirth) && !(hasJia && Object.entries(jiaFill).every(([k, v]) => (form as Record<string, unknown>)[k] === v)) /* 已经是我家的生日，点了什么也不会变 */ && <p className="dj-share pro-wide"><button type="button" style={WIDE} disabled={!hasJia} onClick={() => set(jiaFill)}>{hasJia ? '用我家的生日' : '这一套没有填生日'}</button></p>}
        {/* N17-4：存过的 TA 点一下就填，不再打一遍 */}
        {ta && <p className="dj-chips pro-wide"><b>{tidyUser(`${ta.name}的生日填到`)}</b><button type="button" onClick={() => set({ md: ta.birth, mt: '', mz: undefined })}>男方</button><button type="button" onClick={() => set({ fd: ta.birth, ft: '', fz: undefined })}>女方</button></p>}
        {/* 第十轮 p24-10：男方、女方各一块，标题写在上面，填到一半分得清 */}
        <section className="hh-who pro-wide"><h3>男方</h3>
        <Bad at={at('md')}><BirthInput label="男方出生日期" value={form.md} onChange={(v) => set({ md: v })} /></Bad>
        <label><span>{tidy('男方出生时刻（选填）')}</span><DateBox type="time" value={form.mt} onChange={(e) => set({ mt: e.target.value, mz: birthTz(form.mz, form.mt) })} /><TimeZh t={form.mt} /></label>
        <BadTime t={form.mt} /><FastNote d={form.md} t={form.mt} tz={form.mz} onFix={(md, mt) => set({ md, mt, ...keepWed })} />
        {/* 第九轮 T5（m5-R3）：填的时候就提示立春出生（和「我家」同一句），不等算完 */}
        {isLichunDay(form.md) && !form.mt && <p className="dj-lead pro-wide">{tidy(LICHUN_NOTE('男方'))}</p>}
        <BirthPlace who="男方" date={form.md} time={form.mt} tz={form.mz} onTz={(v) => set({ mz: v })} />
        </section>
        <section className="hh-who pro-wide"><h3>女方</h3>
        <Bad at={at('fd')}><BirthInput label="女方出生日期" value={form.fd} onChange={(v) => set({ fd: v })} /></Bad>
        <label><span>{tidy('女方出生时刻（选填）')}</span><DateBox type="time" value={form.ft} onChange={(e) => set({ ft: e.target.value, fz: birthTz(form.fz, form.ft) })} /><TimeZh t={form.ft} /></label>
        <BadTime t={form.ft} /><FastNote d={form.fd} t={form.ft} tz={form.fz} onFix={(fd, ft) => set({ fd, ft, ...keepWed })} />
        {isLichunDay(form.fd) && !form.ft && <p className="dj-lead pro-wide">{tidy(LICHUN_NOTE('女方'))}</p>}
        <BirthPlace again who="女方" date={form.fd} time={form.ft} tz={form.fz} onTz={(v) => set({ fz: v })} />
        </section>
        {/* 与选日子同一说法（第四轮 I-32）：长辈已不在，对公婆、对女方父母不利的月份不再降一等 */}
        {stage === '结婚' && <details className="alm-elders pro-wide" open={eldersOpen}>
          <summary>{tidy("家里长辈的情况（选填）")}</summary>
          <p className="alm-src">{tidy('长辈已不在的，古书说对公婆、对女方父母不利的月份就不用避开。')}</p>
          <label><input type="checkbox" checked={form.noWengGu} onChange={(e) => set({ noWengGu: e.target.checked })} /><span>{tidy('男方父母（公婆）已不在')}</span></label>
          <label><input type="checkbox" checked={form.noFumu} onChange={(e) => set({ noFumu: e.target.checked })} /><span>{tidy('女方父母已不在')}</span></label>
        </details>}
      </Form></div>
      <Live say={res && typeof res === 'object' ? '合婚结果已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
      {/* 第八轮二 today#16（U9-6，z2）：第一次要载入合婚用表，点了「测算」到出结果之间结果区说一句，不空着 */}
      {/* 等的时候按钮下面已有一句（「正在查，几秒就好」，久了改口「网络有点慢」）；这里原来另有一句「正在算…几秒就好」，两句叠着、久了还互相打架，收掉 */}
      {!busy && <Fetching what="合婚用的资料" busy={false} net={res === 'net'} retry={run} />}
      {res === 'net' ? null : res === 'bad' ? (
        <p className="alm-state is-error" role="alert">{tidy("这个日期推算不了，请换一个1901–2099年间的日期。")}</p>
      ) : (
        res && ran && (() => {
          const checking = !free && !noDays && found === undefined;
          // 小白通读：大字下面那句只数表格里列出来的几项，「1 项相合」在表里找得到（原来连「生日里的忌讳：没有」也算一项相合）
          const LISTED = ['属相合婚', '纳音合婚', '吕才九宫合婚', '八字对看', '配婚年表'];
          // 第八轮 P5（k1 x1 x16 x19）：表里列出「生日里的忌讳（要留意）」那一行时也算一项，项数和表对得上
          const graded = res.items.filter((i) => LISTED.includes(i.method) || (i.method === '生日里的婚姻忌讳' && i.verdict === '凶'));
          const n = (v: string) => graded.filter((i) => i.verdict === v).length;
          const good = !n('凶') || n('吉') > n('凶');
          const item = (m: string) => res.items.find((i) => i.method === m);
          // 2026-12-16：大字只说结论，语气平和；不合的不说「不合」，说以两人相处为重
          const noWed = married || love;
          // 第十一轮 p05-N6：恋爱中的分享图只说合的，不把要留意的发出去
          const loveBig = n('吉') ? `两人有\u00a0${n('吉')}\u00a0项相合，处得来最要紧` : '两人处得来最要紧';
          const head = hehunHead(n('吉'), graded.length, n('凶'), noWed);
          const facts = FACT.flatMap(([label, m]) => {
            const it = item(m);
            if (!it || (m === '生日里的婚姻忌讳' && it.verdict !== '凶')) return [];
            const say = m === '吕才九宫合婚' ? `${it.short.replace(/是下等婚$/, '书里排在下等；书中也说，只要不相妨克，也可以成亲')}（${GONG_OFTEN[/(.等)婚$/.exec(it.short)?.[1] ?? '上等']}）` : it.short;
            return [{ label, v: it.verdict, short: say.replace(/，平常$/, '') }];
          });
          // 设计复审 g4：「要留意」用琥珀色（全站提醒色），和「相合」「平常」分得出；不用红色（第六轮 I-17）
          const rows = facts.map((x): [ReactNode, ReactNode] => [x.label, <>{x.v === '凶' ? <span className="dj-heed">{ROW_SAY[x.v]}</span> : x.v === '吉' ? <span className="dj-good">{ROW_SAY[x.v]}</span> : ROW_SAY[x.v]}<small>{tidy(x.short)}</small></>]);
          // 发出去的和屏上同一句大字、同样几条（N17g-8）；恋爱中的不带要留意的那几条，发出去像劝分（p05-N6）
          const out = {
            big: !love || !n('凶') ? head : n('吉') > n('凶') ? head.replace(/，[^，]*要留意$/, '') : loveBig,
            sub: `男方属${animal(res.male.year)}，女方属${animal(res.female.year)}`,
            lines: [...facts.filter((x) => !love || x.v !== '凶').map((x) => `${x.label}${x.v === '吉' || x.v === '凶' ? `（${ROW_SAY[x.v]}）` : ''}：${x.short.replace(/^两人的生日/, '')}`), !love && /相冲|相害|相刑/.test(item('属相合婚')?.short ?? '') && '生肖只看出生年，是合婚里最粗的一层', ...when(res)].filter((x): x is string => !!x),
          };
          /** 复制文字。文字自成一体、带链接（AI 用户 u3）。 */
          const copyOut = async () => setShared(await copyWords(['八字合婚（问卦•黄历）', out.big, out.sub, ...out.lines, ...(love || married || out.lines.some((l) => l.startsWith('最近宜婚的日子')) /* 已经按两人生日挑出日子的，不说「还要挑」 */ ? [] : ['具体哪一天，还要按两人的生日一天天挑']), `（${CARD_NOTE}）` /* 和分享图底同一句 */, `${shareBase()}#/tuisuan/hehun`].join('\n')));
          const notes = [
            // fix16 E-21：两人生日一样多半是填错了，先问一句，照常算
            ran.md === ran.fd && `男方、女方填的出生日期一样（${Number(ran.md.slice(0, 4))}年${Number(ran.md.slice(5, 7))}月${Number(ran.md.slice(8, 10))}日），请看看是不是填错了；确实同一天生的，结果照常。`,
            // 第七轮 C6：立春当天出生的提醒，和「我家」同一句
            ...((who) => (who ? [LICHUN_NOTE(who)] : []))(([['男方', ran.md, ran.mt], ['女方', ran.fd, ran.ft]] as const).filter(([, d, t]) => isLichunDay(d) && !t).map((x) => x[0]).join('、')), // 两人都是立春生的合成一句
            // 立春和正月初一之间生的：页上的属相和平常说的不一样，说一声（和本命那页同一句）
            ...([['男方', ran.md, ran.mt, res.male.year], ['女方', ran.fd, ran.ft, res.female.year]] as const).map(([w, d, t, g]) => { const y = isLichunDay(d) && !t ? undefined : otherYear(d, g); return y && `${w}${lichunSay(d, g, y)}。`; }),
            (ran.mt >= '23:00' || ran.ft >= '23:00') && LATE_ZI,
          ].filter(Boolean) as string[];
          /** 只看各人自己生日的老说法（孤辰寡宿这些），不算两人不合：写在讲各种合婚法的那一折里，结论里不占地方 */
          const own = res.items.some((i) => i.personal && i.verdict === '凶');
          const p = res.plan;
          // 2026-12-16 创始人：婚期以「选日子 › 婚嫁」逐日的等级为准（两人生肖、婚凶年、对新人不利的月份都已算进去），列具体日子；书里的大利月只作说明
          // 2026-12-16 创始人：逐行同一句像复读机，也不把加减等的过程写给用户；只在大利月、也可以的月份注一句
          const monthSay = (d: HunNear) => (p.bestMonths.includes(jieMonth(d.date)) ? '女方生肖的大利月' : p.okMonths.includes(jieMonth(d.date)) ? '书里说也可以的月份' : monthHeed(d) || /这个月对/.test(picked?.same ?? '') ? '' : '不是新娘的大利月，是老讲究，介意的另挑' /* 上面结论刚说某月是大利月，列的却不在那几个月（盲审三 t28m-6） */);
          const dayRow = (d: HunNear) => { const noClash = d.hour ? hunSwap(d, list) : undefined; return {
            tone: (d.tier === '平' ? 'ping' : 'ji') as Tone,
            tag: d.tier,
            main: <a className="dj-inline" href={`#/pick?e=jiaqu&m=${d.date.slice(0, 7)}&d=${d.date}${hunQuery(res, ran)}&lz=0` /* 宜婚的日子看的是婚礼：以前点过「只是去领证」的也照婚礼开 */}>{endR(`${cnDate(d.date)}（${weekOf(d.date)}）`)}</a>,
            sub: [
              // 日子按先后列，只有天亮前能办的放最后（hunPick）：头一句就说清，不然看着像排错了
              hunDark(d) && `白天的好时辰都和新人${d.hour}，只有天亮前 ${d.back}能办${picked && picked.shown.includes(d) && !hunDark(picked.shown[0]) ? '，所以放在最后' : ''}${noClash ? `；赶不及的看${cnDate(noClash.date)}` : ''}`,
              monthSay(d),
              !d.hour && d.only?.replace('只有 ', '只有\u00a0'), // 结果区的小块开头是普通空格会被吃掉（同 ShendanTool ymdCn）； 盲审 s04：点进去才知道只有傍晚
              // f30-1：上面说「2026 年新人宜缓」、列的却是 2027 年 1 月的日子：还没到立春，行里写明算哪一年
              hunDown(p, [d.date]).length > 0 && jieYear(d.date) !== Number(d.date.slice(0, 4)) && `还没到立春，算${jieYear(d.date)}年`,
              // 第十轮复测 p11-N3：上面已说过的那一年，不再每行重复
              !hunDown(p, [d.date]).every((x) => downHit.includes(x)) && `${jieYear(d.date)}年有老讲究说新人宜缓`,
              guiyueOf(d.date) && `${/7-15$/.test(((l) => `${l.m}-${l.d}`)(lunarOf(d.date))) ? '正逢中元节' : '逢农历七月（鬼月）'}，民间多不办喜事，介意的另挑`,
              ((h) => h && `${h}，是老讲究，介意的另挑`)((d.heed ?? '').split('、').filter((x) => x && x !== picked?.same).join('、')),
              d.hour && !hunDark(d) && !picked?.sameHour && `日子好，只是白天的好时辰都和新人${d.hour}${noClash ? `，介意的看${cnDate(noClash.date)}` : d.back ? `，一定要办，${d.back}相对好些` : ''}`, // 第十轮复测 p24-N2
            ].filter(Boolean).join('；').replace(/，介意的另挑(?=.*介意的)/g, ''), // 「介意的…」只在末尾说一次（盲审二 s24m）
          }; };
          // 还没核对（免费试用、取不到）：只能列书里的月份，写明没一天天核对
          // 第八轮三 H1（k11、x1）：先列最近能办的（p.soon，比书上大利月还早的），不让人以为要等到书上那一年；和会员列 2027 年的日子对得上
          // D-0036 第 15 条：免费的「最近能办」按一天天核对过的月份（只说月份），和会员列的日子、免费选日子预告对得上；取不到时照书上的月份
          const near = free && freeNear !== false ? freeNear : undefined;
          // 第九轮 T5（k11-B2b）：说清按什么核对的
          const nearRow = near ? [[`${hunYm(near)}（有次吉以上的日子，周末也算在内${certNear === near ? '；只领证的，工作日里也有' : ''}；最好的那天免费看）`, near, '最近能办'] as const, ...(certNear && certNear !== near ? [[`${hunYm(certNear)}（登记处工作日才办，这个月的工作日里才有次吉以上的日子）`, certNear, '只领证'] as const] : [])] : [];
          const bookRows = [...(near !== undefined ? nearRow : p.soon.map((x, i) => [x, p.soonAt[i], '最近能办'] as const)), ...p.best.slice(0, 3).map((x, i) => [x, p.bestAt[i], '大利月'] as const), ...p.ok.slice(0, 2).map((x, i) => [x, p.okAt[i], '也可以'] as const)].map(([x, at, tag]) => {
            const [main, rest = ''] = x.split(/（(.*)）$/);
            return {
              tone: (tag === '也可以' ? 'ping' : 'ji') as Tone, tag,
              main,
              sub: <>{rest.replace(/^节气[^，]+月，.月；?/, '').replace(/；?有老讲究说这年新人宜缓/, '').replace(/(.)$/, '$1。') /* 后面跟着链接，先收住这一句 */}{at && <> <a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${at}${hunQuery(res, ran)}${tag === '只领证' ? '&lz=1' : '&lz=0' /* 以前点过「只是去领证」的，从合婚过来也照婚礼看（盲审三 t04f-5） */}`}>{withGo('看这个月的日子')}</a></>}</>,
            };
          });
          const f = found || undefined;
          // 第十轮 p24-2 p13-7：下面列的日子落在合婚书说不宜的年份时，列之前先说一次，并给下一个不犯的年份；不再每行写「合婚书说这一年不宜，选日子照常定等级」
          const start = fromDay(ran);
          const late = start > nowParts().date;
          const list = f ? (f.days.length ? f.days : f.flat) : [];
          const picked = f && hunPick(f);
          const downHit = hunDown(p, picked ? picked.shown.map((d) => d.date) : [...(near ? [`${near}-28`] : near === undefined ? p.soonAt.map((m) => `${m}-28`) : []), ...p.bestAt.slice(0, 3).map((m) => `${m}-28`)]);
          const shown = picked ? picked.shown.map(dayRow) : bookRows;
          const since = late ? '从那天起' : '从这个月起';
          const free1 = downHit.length ? p.years.find((y) => y > downHit[0].y) : undefined;
          const moreDays = picked ? picked.rest.map(dayRow) : [];
          // f30-1：「老书说新人宜缓的年份」「新人宜缓的年份」两个小标题说一件事，书上怎么定的并到年份单子下面
          const slowRule = p.down.length ? res.items.find((i) => i.verdict === '参考' && i.method === '新人宜缓的年份') : undefined;
          const planHead = checking
            ? '正在一天天核对「选日子 › 婚嫁」里的好日子…'
            : !f ? (near ? '最近能办的月份已按两人的生肖和出生年一天天核对；大利月是按女方生肖推的，还没一天天核对；具体哪天能办请到「选日子 › 婚嫁」看。' : `${p.soon.length && near !== null ? '最近能办的月份和' : ''}按女方生肖推的大利月，还没一天天核对；具体哪天能办请到「选日子 › 婚嫁」看。`)
            // 第八轮 R1-4（k11、x11、k14、x1）：合婚好不好和婚期是两回事，先说清；只找到一天的照实说；看的那一段和「选日子 › 婚嫁」从这个月看同一段（这个月起 36 个月）
            : f.days.length === 1 ? `按两人的生肖和出生年一天天细看，${since}三年里只找到这一天上吉、次吉：`
            : f.days.length ? `按两人的生肖和出生年一天天细看，${picked!.calmFirst ? picked!.shown.some((x) => x.heed || x.hour || guiyueOf(x.date)) ? '上吉、次吉里没有讲究的不够几天，讲究少些的也列上，逢什么写在旁边' /* 列出来的正逢鬼月、对新娘不利，不说「讲究少」（盲审七 y23m） */ : '先挑讲究少的上吉、次吉日子，按日期先后列' : '最近的上吉、次吉日子'}${hunDark(picked!.shown.at(-1)!) && !hunDark(picked!.shown[0]) ? '，只有天亮前能办的放最后' : ''}${picked!.same ? `；这几天都逢「${picked!.same}」，是老讲究，不介意就照挑` : ''}${picked!.sameHour ? `；这几天白天的好时辰都和新人${picked!.sameHour}，介意的，点进那天挑别的时辰` : ''}：`
            : `合婚看的是两人合不合，婚期另要一天天挑：${since}三年没有上吉、次吉的日子。婚嫁要同时照顾两人的生肖、出生年和对新人不利的月份，都能避开的日子本来就少。${f.flat.length ? '下面是离现在最近的几个「平」日子，不得不办时可以考虑。' : '请到「选日子 › 婚嫁」看退一步的日子。'}`;
          const firstAt = (picked?.shown[0]?.date ?? (f ? undefined : near ?? (near === null ? undefined : p.soonAt[0])) ?? p.bestAt[0] ?? '').slice(0, 7);
          const plan = (
            <section className="dj-plan">
              <h3 className="dj-h">宜婚的日子</h3>
              {late && <p className="dj-lead">{tidy(`内地登记结婚要男满 22、女满 20 周岁，你们从${cnDate(start)}起才够，日子从那天往后列；在别的地方登记，按当地规定。`)}</p>}
              {!checking && downHit.length > 0 && <p className="dj-lead hh-down">{tidy(`${hunDownSay(downHit)}${!wed ? '，照下面挑就好' : hunDown(p, [wed]).length ? '' : '。年从立春算起，你们定的那天不在内' /* 刚说完不用再挑，紧跟着像在说他们（盲审四 v04f-3） */}。`)}</p>}
              {planHead && <p className="dj-lead" role="status">{tidy(planHead)}</p>}
              {shown.length > 0 && <div hidden={checking}><TagTable caption="宜婚的日子" rows={shown} /></div>}
              {failed && <p className="dj-lead" role="alert">婚期未能核对，分享时不列婚期。<button type="button" onClick={() => { setFound(undefined); setAttempt((k) => k + 1); setShared(''); }}>重新核对</button></p>}
            </section>
          );
          return (
          <>
            <Spend input={ran} />
            <div className="dj-print-head">
              <h1>八字合婚</h1>
              <p>{tidy(["男方 ", cnDate(ran.md), ran.mt ? ` ${ran.mt}` : '', "；女方 ", cnDate(ran.fd), ran.ft ? ` ${ran.ft}` : ''])}</p>
            </div>
            <Answer
              tone={hehunTone(n('吉'), n('凶'))}
              head={head}
              /* 数字和「项」用不断行空格连着（第十轮 p05-8 p33-10） */
              say={`男方属${animal(res.male.year)}，女方属${animal(res.female.year)}。${n('中') === graded.length ? '几种老合婚法看下来都是平常' : `几种老合婚法里，${[n('吉') && `${n('吉')}\u00a0项相合`, n('中') && `${n('中')}\u00a0项平常`, n('凶') && `${n('凶')}\u00a0项要留意`].filter(Boolean).join('、')}`}。${good ? '' : '老书也说单凭哪一项都不能下结论。'}`}
              rows={rows}
            />
            {/* 立春当天没填时刻这类会改结论，先说再叫人存（108） */}
            {notes.map((x) => <p key={x} className="dj-scope">{tidy(x)}</p>)}
            {love ? <SaveTa call="对象" pair={[{ birth: ran.md, time: ran.mt, tz: ran.mz }, { birth: ran.fd, time: ran.ft, tz: ran.fz }]} /> : <SaveBirth pair={[{ birth: ran.md, time: ran.mt, tz: ran.mz }, { birth: ran.fd, time: ran.ft, tz: ran.fz }]} couple={married ? '已婚' : '准备结婚'} />}
            {/* 第十轮 p24-4：生肖相冲相害是长辈最常问的，结论下面就回答，不藏在折叠里 */}
            {item('属相合婚') && /相冲|相害|相刑/.test(item('属相合婚')!.short) && (
              <section className="dj-todo">
                <h3>家里介意生肖？</h3>
                <p>{tidy(`${item('属相合婚')!.short.replace(/，但按书中补充不算忌/, '')}。这一条只看出生年，和你们同年生的人都算进去了，是合婚里最粗的一层；老书说要看两人整个八字，不能单凭生肖说不合。${/不算忌/.test(item('属相合婚')!.short) ? '《八字合婚》还说，像你们这样男方生肖的五行克女方的，冲害不算忌。' : ''}`)}</p>
              </section>
            )}
            <Todo
              items={[
                // 第十轮余项 9：有「要留意」的，先说怎么办（老书自己说单凭一项不能下结论）
                ...(n('凶') ? [tidy(`标「要留意」的不用破解：老书也说单凭一项不能说不合。${married ? '已经结婚的，照常过日子。' : love ? '照常相处就好。' : '想结婚照常结，婚期挑个好日子就行。'}`)] : []),
                ...(love ? [<>{tidy('先处着，合得来最要紧。到谈婚事时，')}<button type="button" className="dj-inline" onClick={() => { const f = { ...form, stage: '结婚' as Stage }; setForm(f); void run(f); }}>按准备结婚看，列出宜婚的日子</button>。</>] : []),
                ...(wed && !married && !love ? [<>{tidy(`你们的婚礼定在${cnDate(wed)}，${p.bestMonths.includes(jieMonth(wed)) ? '正好在大利月里' : p.okMonths.includes(jieMonth(wed)) ? '月份合适' : '不在大利月里，这是老讲究，不讲究的照常办'}${WED_SAY[wedTier] ? `；按你们两人的生日，这天是${wedTier}，${WED_SAY[wedTier]}` : ''}。`)}{/凶/.test(wedTier) && <><a className="dj-inline" href={`#/pick?e=jiaqu&m=${wed.slice(0, 7)}&huan=${wed}${hunQuery(res, ran)}`}>换一天</a>　</>}<a className="dj-inline" href={`#/pick?e=jiaqu&m=${wed.slice(0, 7)}&d=${wed}${hunQuery(res, ran)}`}>{withGo('看那天的时辰')}</a></>] : []) /* 定过的先说定的那天（N04f-4） */,
                ...(married || love || wed ? [] : [<>{tidy(f ? '先看下面宜婚的日子，再到' : near || (p.soon.length && near !== null) ? '先看下面最近能办的月份和大利月，再到' : '先看下面的大利月，再到')}<a className="dj-inline" href={`#/pick?e=jiaqu${firstAt ? `&m=${firstAt}` : ''}${hunQuery(res, ran)}`}>选日子 › 婚嫁</a>{tidy(f ? '看那一天的时辰和讲究。' : '挑具体哪一天。')}</>]),
                // 通读 A89：没填出生时刻那句在下面「两人五行各有几个」里说一次
                ...(love || married ? [] : [tidy('只去领证的，在「选日子 › 婚嫁」里点「只是去领证」，只列工作日。')]),
                <>想看各自多哪样、缺哪样五行，<OpenMore title="两人五行">看两人五行各有几个</OpenMore>。</>,
              ]}
            />
            {!noDays && plan}
            {checking && <p className="dj-lead" role="status">{tidy("正在核对婚期，核对后可分享或打印。")}</p>}
            <div className="dj-share no-print">
              <button type="button" disabled={checking} onClick={() => shareCard({ tool: '八字合婚', ...out, lines: [...new Set([...when(res), ...(!love && facts.some((x) => x.v === '凶') ? [`要留意的：${facts.filter((x) => x.v === '凶').map((x) => x.label).join('、')}，不用破解`] : []) /* 大字说了几项，写出是哪几项（盲审五 w48m-8） */, ...out.lines.filter((l) => !/^[^：]*（要留意）：/.test(l)).sort((a, b) => Number(/^[^：]*（相合）：/.test(b)) - Number(/^[^：]*（相合）：/.test(a))) /* 要留意的上面说过了，接着写相合的（盲审七 y48f-4） */])] /* 图上最多三块，对方最要看的是哪个月能办（r14h-7） */, /* 第七轮 k1（fix14 K9）：分享图也不写等级字眼 */ file: '八字合婚', qr: { url: `${shareBase()}#/tuisuan/hehun`, caption: '扫码自己合一合' } })}>分享图片</button>
              <button type="button" disabled={checking} onClick={() => void copyOut()}>复制文字</button>
              <PrintButton disabled={checking}>保存或打印</PrintButton>
              {shared && <span role={toldAs(shared)}>{shared}</span>}
            </div>
            <More title="各种合婚法怎么说">
              {own && <p className="dj-lead">{tidy('标「个人提示」的只看各人自己的生日，和对方是谁没有关系，不算两人不合。')}</p>}
              {res.items.filter((i) => i.verdict !== '参考').sort((a, b) => factAt(a.method) - factAt(b.method)).map((it) => {
                const jie = it.jie?.replace(calc.now!.HEHUN_WHOLE, '');
                return (
                  <div key={it.method} className="dj-plan-item">
                    <h4 className="dj-h4">{tidy(`${factName(it.method)}：${itemSay(it)}`)}</h4>
                    <p>{tidy(it.text)}</p>
                    {jie && <p>{tidy(jie)}</p>}
                    {it.more && <p>{tidy(it.more)}</p>}
                    <p className="pro-why">{tidy(`这是什么方法：${it.about}`)}</p>
                    {it.src !== '《八字合婚》' && <small className="dj-src">{tidy(["出处：", it.src])}</small> /* 2026-12-17：只出自本书的不逐项写，页底统一列 */}
                  </div>
                );
              })}
            </More>
            <More title="两人五行各有几个">
              <p>{tidy(`一方没有、另一方有的五行，旧书叫「互补」。`)}</p>
              <p className="qm-wx is-who">{tidy([<b>男方</b>, WX5.map((x) => <span key={x} className={res.hubu.male[x] ? '' : 'is-que'}>{x} {res.hubu.male[x]}</span>)])}</p>
              <p className="qm-wx is-who">{tidy([<b>女方</b>, WX5.map((x) => <span key={x} className={res.hubu.female[x] ? '' : 'is-que'}>{x} {res.hubu.female[x]}</span>)])}</p>
              <p>{tidy(res.hubu.text)}</p>
            </More>
            {!noDays && <More title="更多日子，和书里的月份">
              {moreDays.length > 0 && <TagTable caption="更多宜婚的日子" rows={moreDays} />}
              <h4 className="dj-h4">书里按女方生肖排的月份</h4>
              <p>{tidy([p.months, "。", MONTH_SAY])}</p>
              {p.down.length > 0 && <><h4 className="dj-h4">老书说新人宜缓的年份</h4><p className="dj-lead">{tidy('只当参考：选日子不因此降等，只是同样等级的日子排在后面。')}</p><ul className="dj-list">{p.down.map((x) => <li key={x}>{tidy(x.replace(/，降一等$/, ''))}</li>)}</ul>{slowRule && <p>{tidy(slowRule.text)}</p>}{!checking && free1 && <p><a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${f?.calm ? `${f.calm.slice(0, 7)}&d=${f.calm}` : `${free1}-02`}${hunQuery(res, ran)}&lz=0`}>{tidy(f?.calm ? `长辈实在介意的，看${cnDate(f.calm)}` : `长辈实在介意的，看 ${free1}年的日子`) /* 折行时日期不拆 */}</a></p>}</>}
              {p.avoidMonths && <><h4 className="dj-h4">每年差一些的月份</h4><p>{tidy([p.avoidMonths, "（古书说对", [!ran.noWengGu && '公婆', !ran.noFumu && '女方父母', '丈夫或新娘自己'].filter(Boolean).join('、'), "不利，这些月份的日子降一等，不是不能办）"])}</p></>}
              <p>{tidy('挑具体哪一天还要看两人的生肖和当天的宜忌，所以大利月里不一定有好日子，别的月份也可能有。')}</p>
              {res.items.filter((i) => i.verdict === '参考' && i.method !== '适合出嫁的月份' && i !== slowRule /* 2026-12-17：上面「书里按女方生肖排的月份」「每年要避开的月份」已说 */).map((it) => (
                <div key={it.method} className="dj-plan-item">
                  <h4 className="dj-h4">{it.method}</h4>
                  <p>{tidy(it.text)}</p>
                </div>
              ))}
            </More>}
          </>
          );
        })()
      )}
      </div>
    </div>
  );
}
