/**
 * 八字排盘（典籍「八字排盘」工具的算法部分）：排四柱与大运、四柱反推生日、《子平真诠》取格、《滴天髓》旺衰与用神。
 * 依据：B088《子平真诠》知识稿「取用神步骤」与 docs/sources/data/B088-geju.json；
 *       B087《滴天髓》知识稿第二节 8 步算法、B087-tiaohou-guina.json、B087-p001-p040-mingli.json（颠倒表 diandao），
 *       回归用 B087-mingli-biaozhu.json 中 method=hand 的任氏命例（tests/bazi.test.ts）。
 * 表格由调用方读入后按文件名传入（tables['B088-geju.json'] 等，同 bookDay.ts），本模块不 import JSON。
 * 全部纯计算，不上传任何数据。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Lunar, Solar } from 'lunar-javascript';
import { GAN, JIAZI, ZHI, gi, isYang, jiaziIndex, xing, zi, type Xing } from './ganzhi';

// 表格是外部 JSON，结构见各文件头的说明。
export type BaziTables = Record<string, any>;
/** 相对 docs/ 的路径；键名取文件名。 */
export const BAZI_TABLES = ['sources/data/B088-geju.json', 'sources/data/B087-tiaohou-guina.json', 'sources/data/B087-p001-p040-mingli.json'];

const WX5: Xing[] = ['木', '火', '土', '金', '水'];
/** 以日主论的五类：比劫（同我）、食伤（我生）、财（我克）、官杀（克我）、印（生我）。 */
export type Lei = '比劫' | '食伤' | '财' | '官杀' | '印';
const LEI: Lei[] = ['比劫', '食伤', '财', '官杀', '印'];
const LEI_PLAIN: Record<Lei, string> = { 比劫: '比劫（与日主同类，帮身）', 食伤: '食伤（日主所生，泄身）', 财: '财（日主所克）', 官杀: '官杀（克日主）', 印: '印（生日主）' };
const relOf = (day: string, c: string) => (WX5.indexOf(xing(c)) - WX5.indexOf(xing(day)) + 5) % 5;
export const leiOf = (day: string, c: string): Lei => LEI[relOf(day, c)];
/** 日主的某一类对应的五行。 */
export const xingOfLei = (day: string, l: Lei): Xing => WX5[(WX5.indexOf(xing(day)) + LEI.indexOf(l)) % 5];

export type ShiShen = '比肩' | '劫财' | '食神' | '伤官' | '偏财' | '正财' | '七杀' | '正官' | '偏印' | '正印';
const SHISHEN: ShiShen[][] = [['比肩', '劫财'], ['食神', '伤官'], ['偏财', '正财'], ['七杀', '正官'], ['偏印', '正印']];
/** 十神（以日干论；阴阳同为偏，异为正）。 */
export const shishen = (day: string, g: string): ShiShen => SHISHEN[relOf(day, g)][isYang(day) === isYang(g) ? 0 : 1];
const isGz = (s: string) => typeof s === 'string' && jiaziIndex(s) >= 0;
const SEASON = (mz: string) => '春春夏夏夏秋秋秋冬冬冬春'[(zi(mz) + 10) % 12] as '春' | '夏' | '秋' | '冬'; // 寅卯辰春……亥子丑冬
const pad = (n: number) => String(n).padStart(2, '0');

/* ───────────────────────── 1. 排盘 ───────────────────────── */

export interface PaiPanInput { y: number; m: number; d: number; hh: number; mm?: number; male: boolean }
export interface Zhu { name: '年柱' | '月柱' | '日柱' | '时柱'; gz: string; gan: string; zhi: string; /** 天干十神；日柱为「日主」 */ ganShen: ShiShen | '日主'; cang: { gan: string; shen: ShiShen }[]; nayin: string }
export interface DaYun { gz: string; startAge: number; startYear: number; ganShen: ShiShen; zhiShen: ShiShen }
export interface PaiPan {
  pillars: [string, string, string, string];
  zhu: Zhu[];
  riZhu: { gan: string; xing: Xing; text: string };
  dayun: { forward: boolean; startText: string; steps: DaYun[] };
  notes: string[];
}

/** 排四柱（年按立春、月按节；晚子时 23 点后日柱仍算当天）、十神、藏干、纳音、大运。 */
export function paiPan(p: PaiPanInput): PaiPan {
  const { y, m, d, hh } = p;
  const mm = p.mm ?? 0;
  if (![y, m, d, hh, mm].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > 31 || hh < 0 || hh > 23 || mm < 0 || mm > 59) throw new Error('出生日期或时间不合法');
  const solar = Solar.fromYmdHms(y, m, d, hh, mm, 0);
  if (solar.getYear() !== y || solar.getMonth() !== m || solar.getDay() !== d) throw new Error('没有这一天');
  const ec = solar.getLunar().getEightChar();
  const gzs: [string, string, string, string] = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
  const hide: string[][] = [ec.getYearHideGan(), ec.getMonthHideGan(), ec.getDayHideGan(), ec.getTimeHideGan()];
  const nayin: string[] = [ec.getYearNaYin(), ec.getMonthNaYin(), ec.getDayNaYin(), ec.getTimeNaYin()];
  const day = gzs[2][0];
  const names = ['年柱', '月柱', '日柱', '时柱'] as const;
  const zhu: Zhu[] = gzs.map((gz, i) => ({
    name: names[i], gz, gan: gz[0], zhi: gz[1],
    ganShen: i === 2 ? '日主' : shishen(day, gz[0]),
    cang: hide[i].map((g) => ({ gan: g, shen: shishen(day, g) })),
    nayin: nayin[i],
  }));
  const yun = ec.getYun(p.male ? 1 : 0);
  const steps: DaYun[] = yun.getDaYun(9).slice(1).map((dy: any) => {
    const gz: string = dy.getGanZhi();
    // 藏干本气作地支十神
    return { gz, startAge: dy.getStartAge(), startYear: dy.getStartYear(), ganShen: shishen(day, gz[0]), zhiShen: shishen(day, hideMain(gz[1])) };
  });
  const fx = xing(day);
  return {
    pillars: gzs,
    zhu,
    riZhu: { gan: day, xing: fx, text: `日主是「${day}」，五行属${fx}${isYang(day) ? '（阳）' : '（阴）'}。八字以出生那天的天干代表本人，其余七个字都按与它的关系来看。` },
    dayun: {
      forward: yun.isForward(),
      startText: `出生后约 ${yun.getStartYear()} 年 ${yun.getStartMonth()} 个月 ${yun.getStartDay()} 天起运（${yun.isForward() ? '顺排' : '逆排'}），之后每十年换一步大运。`,
      steps,
    },
    notes: ['按出生地的钟表时间（北京时间）排，未按真太阳时校正；出生在节气交接前后或时辰交界处的，请核对。', '晚上 11 点以后出生，日柱仍算当天，时柱为子时。'],
  };
}
const hideMain = (z: string) => ({ 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' })[z]!;

/* ───────────────────────── 2. 四柱反推生日 ───────────────────────── */

export interface SizhuMatch { start: string; end: string; text: string }
export interface FromSizhuResult { ok: boolean; reason: string; matches: SizhuMatch[] }

/** 五虎遁：年干定正月（寅月）天干；五鼠遁：日干定子时天干。 */
export const monthGanOf = (yearGan: string, monthZhi: string) => GAN[((gi(yearGan) % 5) * 2 + 2 + ((zi(monthZhi) - 2 + 12) % 12)) % 10];
export const timeGanOf = (dayGan: string, timeZhi: string) => GAN[((gi(dayGan) % 5) * 2 + zi(timeZhi)) % 10];

const fmt = (s: any) => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())} ${pad(s.getHour())}:${pad(s.getMinute())}`;
const ms = (s: any) => Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond());
const fromMs = (t: number) => { const x = new Date(t); return Solar.fromYmdHms(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), x.getUTCHours(), x.getUTCMinutes(), x.getUTCSeconds()); };

/** 反推：与四柱相合的全部公历出生时间段（北京时间，fromYear–toYear）。 */
export function fromSizhu(pillars: string[], fromYear = 1901, toYear = 2099): FromSizhuResult {
  const fail = (reason: string): FromSizhuResult => ({ ok: false, reason, matches: [] });
  if (!Array.isArray(pillars) || pillars.length !== 4) return fail('需要年、月、日、时四柱，每柱两个字。');
  const bad = pillars.findIndex((p) => !isGz(p));
  if (bad >= 0) return fail(`第 ${bad + 1} 柱「${pillars[bad] ?? ''}」不是六十甲子中的一个（天干地支的阴阳要相配，如「甲子」可以，「甲丑」不行）。`);
  const [yz, mz, dz, tz] = pillars;
  if (monthGanOf(yz[0], mz[1]) !== mz[0]) return fail(`月柱不合：${yz[0]}年的${mz[1]}月，天干应为「${monthGanOf(yz[0], mz[1])}」（按年干推月干的「五虎遁」），不会是「${mz[0]}」。`);
  if (timeGanOf(dz[0], tz[1]) !== tz[0]) return fail(`时柱不合：${dz[0]}日的${tz[1]}时，天干应为「${timeGanOf(dz[0], tz[1])}」（按日干推时干的「五鼠遁」），不会是「${tz[0]}」。`);
  const mi = (zi(mz[1]) - 2 + 12) % 12; // 寅月为 0
  const t = zi(tz[1]);
  const out: SizhuMatch[] = [];
  for (let y = fromYear - 1; y <= toYear; y++) {
    if (JIAZI[(((y - 4) % 60) + 60) % 60] !== yz) continue;
    const lunar = Lunar.fromYmd(y, 1, 1);
    const list: string[] = lunar.getJieQiList();
    const table = lunar.getJieQiTable();
    const jieA = table[list[4 + mi * 2]];
    const jieB = table[list[6 + mi * 2]];
    // 节内只有一天日柱合（一个节月不足 60 天）
    const first = Solar.fromYmd(jieA.getYear(), jieA.getMonth(), jieA.getDay());
    const off = (jiaziIndex(dz) - jiaziIndex(first.getLunar().getDayInGanZhiExact2()) + 60) % 60;
    const date = first.next(off);
    const day0 = Date.UTC(date.getYear(), date.getMonth() - 1, date.getDay());
    const H = 3600e3;
    const wins: [number, number][] = t === 0 ? [[day0, day0 + H], [day0 + 23 * H, day0 + 24 * H]] : [[day0 + (2 * t - 1) * H, day0 + (2 * t + 1) * H]];
    for (const [a0, b0] of wins) {
      const cuts = [a0, ...[ms(jieA), ms(jieB)].filter((c) => c > a0 && c < b0), b0].sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [a, b] = [cuts[i], cuts[i + 1]];
        const ec = fromMs((a + b) / 2).getLunar().getEightChar();
        if ([ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()].join() !== pillars.join()) continue;
        const sa = fromMs(a);
        const sb = fromMs(b);
        if (sa.getYear() < fromYear || sa.getYear() > toYear) continue;
        const last = out[out.length - 1];
        if (last && last.end === fmt(sa)) { last.end = fmt(sb); continue; }
        out.push({ start: fmt(sa), end: fmt(sb), text: '' });
      }
    }
  }
  for (const x of out) x.text = `${x.start.slice(0, 4)} 年 ${+x.start.slice(5, 7)} 月 ${+x.start.slice(8, 10)} 日 ${x.start.slice(11)} 起，到 ${x.end.slice(0, 10) === x.start.slice(0, 10) ? '' : `${+x.end.slice(5, 7)} 月 ${+x.end.slice(8, 10)} 日 `}${x.end.slice(11)} 前出生`;
  return {
    ok: true,
    reason: out.length ? `${fromYear}–${toYear} 年间共有 ${out.length} 个出生时段排出这四柱（北京时间，未按真太阳时校正）。` : `${fromYear}–${toYear} 年间没有出生时间排得出这四柱。`,
    matches: out,
  };
}

/* ───────────────────────── 3. 《子平真诠》取格 ───────────────────────── */

export type ZipingGeName = '正官' | '财' | '印绶' | '食神' | '偏官' | '伤官' | '阳刃' | '建禄月劫';
export interface ZipingResult {
  /** 格名（书中名目）；candidates 为候选（第一个即 ge） */
  ge: ZipingGeName; geName: string; candidates: ZipingGeName[];
  /** 格神：月令所取之神（如「辛（正官）」） */
  geShen: string;
  shunni: '顺用' | '逆用';
  xiangShen: string[];
  chengbai: '成格' | '成中有败' | '败中有成' | '败格';
  jiuying: boolean;
  lines: string[];
  waige: string[];
}
const GE_OF: Partial<Record<ShiShen, ZipingGeName>> = { 正官: '正官', 七杀: '偏官', 正财: '财', 偏财: '财', 正印: '印绶', 偏印: '印绶', 食神: '食神', 伤官: '伤官' };
const geOf = (day: string, g: string): ZipingGeName => GE_OF[shishen(day, g)] ?? '建禄月劫';
const HE5 = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
const heGan = (a: string, b: string) => HE5.some((s) => s.includes(a) && s.includes(b) && a !== b);
const LIUCHONG = (a: string, b: string) => (zi(a) - zi(b) + 12) % 12 === 6;

/** 取格候选（B088 取用神步骤第 1–4 步）：阳刃、建禄先判；四正取本气；四生本气为首、他藏干透出为变化候选；四库透干按五行认。 */
export function zipingCandidates(pillars: string[], geju: any): { cands: ZipingGeName[]; shen: string[] } {
  const day = pillars[2][0];
  const mz = pillars[1][1];
  let tou = [pillars[0][0], pillars[1][0], pillars[3][0]];
  if (heGan(tou[0], tou[1])) tou = tou.slice(2); // 年月两干相合，彼此合去，不作透
  if (geju.yangren[day] === mz) return { cands: ['阳刃'], shen: [mz] };
  if (geju.lu[day] === mz) return { cands: ['建禄月劫'], shen: [mz] };
  const cang: string[] = geju.canggan[mz].gan;
  let seq: string[];
  if (geju.siku_wuxing[mz]) {
    const hit = cang.flatMap((c) => tou.filter((t) => xing(t) === xing(c)));
    seq = [...hit.filter((t) => geOf(day, t) !== '建禄月劫'), cang[0], ...hit];
  } else {
    seq = [cang[0], ...cang.slice(1).flatMap((c) => tou.filter((t) => t === c && geOf(day, t) !== '建禄月劫'))];
  }
  const cands: ZipingGeName[] = [];
  const shen: string[] = [];
  for (const g of seq) if (!cands.includes(geOf(day, g))) { cands.push(geOf(day, g)); shen.push(g); }
  return { cands, shen };
}

/** 《子平真诠》取格：格神、相神、成败、救应（只看原局，不看运）。 */
export function zipingGe(pillars: string[], tables: BaziTables): ZipingResult {
  const geju = tables['B088-geju.json'];
  if (!geju) throw new Error('缺少《子平真诠》格局表');
  if (pillars.length !== 4 || !pillars.every(isGz)) throw new Error('四柱不合法');
  const day = pillars[2][0];
  const { cands, shen } = zipingCandidates(pillars, geju);
  const ge = cands[0];
  const gs = shen[0];
  const entry = geju.zhengge.find((g: any) => g.name === ge);
  const tou = [pillars[0][0], pillars[1][0], pillars[3][0]];
  const zhis = pillars.map((p) => p[1]);
  const cangAll = zhis.flatMap((z) => geju.canggan[z].gan as string[]);
  const ts = tou.map((g) => shishen(day, g));
  const T = (...s: ShiShen[]) => ts.some((x) => s.includes(x));
  const Any = (...s: ShiShen[]) => T(...s) || cangAll.some((g) => s.includes(shishen(day, g)));
  const st = strength(pillars, geju);
  const shenQiang = st.ratio >= 0.45;
  const shenRuo = st.ratio < 0.3;
  const monthChong = zhis.some((z, i) => i !== 1 && LIUCHONG(z, zhis[1]));
  const heQu = (s: ShiShen) => tou.some((g, i) => shishen(day, g) === s && tou.some((h, j) => j !== i && heGan(g, h)));
  const xiang: string[] = [];
  const good: string[] = [];
  const bad: string[] = [];
  const save: string[] = [];
  switch (ge) {
    case '正官':
      if (Any('正财', '偏财')) { xiang.push('财'); good.push('有财生官'); }
      if (Any('正印', '偏印')) { xiang.push('印'); good.push('有印护官'); }
      if (T('伤官')) { bad.push('伤官透出克官'); if (T('正印', '偏印')) save.push('有印制伤护官'); }
      if (T('七杀')) { bad.push('官杀混杂'); if (heQu('七杀')) save.push('七杀被合去，合杀留官'); }
      if (monthChong) { bad.push('月令官星被冲'); }
      break;
    case '财':
      if (Any('食神', '伤官')) { xiang.push('食伤'); good.push('食伤生财'); }
      if (Any('正官')) { xiang.push('官'); good.push('财生官旺'); }
      if (T('比肩', '劫财') && !shenRuo) { bad.push('比劫透出分财'); if (T('食神', '伤官')) save.push('食伤化劫生财'); else if (T('正官')) save.push('官星制劫护财'); }
      if (T('七杀')) { bad.push('财透七杀，财去生杀'); if (T('食神')) save.push('食神制杀'); else if (heQu('七杀')) save.push('七杀被合去'); }
      if (shenRuo && !Any('比肩', '劫财', '正印', '偏印')) bad.push('财多身弱，担不起财');
      break;
    case '印绶':
      if (Any('正官', '七杀')) { xiang.push('官杀'); good.push('官杀生印'); }
      if (st.ratio >= 0.55 && Any('食神', '伤官')) { xiang.push('食伤'); good.push('身印两旺，用食伤泄秀'); }
      if (T('正财', '偏财') && !shenQiang) { bad.push('财透坏印'); if (T('比肩', '劫财')) save.push('比劫制财护印'); else if (heQu('正财') || heQu('偏财')) save.push('财被合去'); }
      if (st.ratio >= 0.6 && T('七杀') && !T('正财', '偏财', '食神', '伤官')) bad.push('身强印重又透七杀，杀无所用');
      break;
    case '食神':
      if (Any('正财', '偏财')) { xiang.push('财'); good.push('食神生财'); }
      if (T('七杀') && T('正印', '偏印') && !T('正财', '偏财')) { xiang.push('杀印'); good.push('弃食就杀，以印化杀'); }
      if (T('偏印')) { bad.push('偏印（枭神）夺食'); if (T('正财', '偏财')) save.push('有财制枭'); }
      if (T('正财', '偏财') && T('七杀')) bad.push('食神生财又露七杀');
      break;
    case '偏官':
      if (Any('食神', '伤官')) { xiang.push('食神'); good.push('食神制杀'); } else if (Any('正印', '偏印')) { xiang.push('印'); good.push('以印化杀'); } else if (geju.yangren[day] && zhis.includes(geju.yangren[day])) { xiang.push('羊刃'); good.push('无食用刃敌杀'); }
      if (!Any('食神', '伤官', '正印', '偏印')) bad.push('七杀无制无化');
      if (T('正财', '偏财') && !T('食神', '伤官')) bad.push('财生杀而无制');
      if (T('正官')) { bad.push('官杀混杂'); if (heQu('正官')) save.push('正官被合去'); }
      if (T('偏印') && T('食神')) bad.push('偏印夺食，制杀之神受伤');
      break;
    case '伤官':
      if (Any('正印', '偏印')) { xiang.push('印'); good.push('伤官佩印'); }
      if (Any('正财', '偏财')) { xiang.push('财'); good.push('伤官生财'); }
      if (T('正官')) {
        const jinShui = xing(day) === '金' && SEASON(pillars[1][1]) === '冬';
        if (jinShui) good.push('金水伤官，见官反为秀气'); else { bad.push('伤官见官'); if (T('正印', '偏印')) save.push('有印制伤护官'); }
      }
      if (T('正财', '偏财') && T('七杀')) bad.push('伤官生财又带七杀');
      if (!Any('正印', '偏印', '正财', '偏财')) bad.push('伤官无财无印，泄而无所归');
      break;
    case '阳刃':
    case '建禄月劫':
      if (T('正官')) { xiang.push('官'); good.push(ge === '阳刃' ? '以官制刃' : '用官，财印辅之'); }
      if (T('七杀')) { xiang.push('杀'); good.push(ge === '阳刃' ? '以杀制刃' : '用杀，食神制之'); }
      if (T('正财', '偏财')) { xiang.push('财'); good.push(T('食神', '伤官') ? '用财，以食伤化劫' : '透财可用'); }
      if (!xiang.length && T('食神', '伤官')) { xiang.push('食伤'); good.push('用食伤泄秀'); }
      if (!T('正官', '七杀', '正财', '偏财')) bad.push(ge === '阳刃' ? '阳刃无官杀制伏' : '月令是比劫，干头无财官');
      if (T('伤官') && T('正官')) bad.push('用官又见伤官');
      if (T('七杀') && T('正财', '偏财') && !T('食神')) bad.push('用财又见七杀');
      break;
  }
  const chengbai = bad.length === 0 ? (good.length ? '成格' : '败格') : good.length && save.length >= bad.length ? '败中有成' : good.length ? '成中有败' : save.length ? '败中有成' : '败格';
  const finalCB = bad.length === 0 && !good.length ? '败格' : bad.length && good.length && !save.length ? '成中有败' : chengbai;
  const geName = ge === '建禄月劫' ? (shishen(day, geju.canggan[pillars[1][1]].gan[0]) === '比肩' ? '建禄格' : '月劫格') : ge === '财' ? `${shishen(day, gs) === '正财' ? '正财' : '偏财'}格` : `${ge}格`;
  const lines: string[] = [];
  lines.push(`《子平真诠》取用以出生月（月令）为纲。你生在${pillars[1][1]}月，${ge === '阳刃' || ge === '建禄月劫' ? `月令${pillars[1][1]}是日主「${day}」的${ge === '阳刃' ? '羊刃（最旺之地）' : '禄（帮身之地）'}，本身不能作用神，要到天干另找财、官来用` : `取月令中的「${gs}」，它对日主是${shishen(day, gs)}，所以是${geName}`}。`);
  if (cands.length > 1) lines.push(`月令里还有${cands.slice(1).map((c) => `${c}`).join('、')}透出天干，书中说可以作为变化来参看，主次请命理师再定。`);
  lines.push(entry.shunni === '顺' ? `${geName}属于「顺用」：格神是好东西，要生它、护它。` : `${geName}属于「逆用」：格神本身凶猛，要制它、化它才成格。`);
  if (good.length) lines.push(`成格之处：${good.join('；')}。`);
  else lines.push('原局没有找到辅助成格的字（相神）。');
  if (bad.length) lines.push(`破格之处：${bad.join('；')}。`);
  if (save.length) lines.push(`救应：${save.join('；')}。`);
  lines.push(`结论：${finalCB}。${finalCB === '成格' ? '格局清楚，有相神辅助。' : finalCB === '成中有败' ? '有成格之处，但带着破格的字，要看大运能否去掉它。' : finalCB === '败中有成' ? '有破格的字，但局中有字能化解。' : '格局不成，或缺少辅助，要靠大运补救。'}`);
  // 外格只在月令无用（建禄月劫）且干头无官杀时才看（p013、p026）
  const waige: string[] = [];
  if ((ge === '建禄月劫' || ge === '阳刃') && !T('正官', '七杀')) {
    const fx = xing(day);
    const fang: Record<Xing, string[]> = { 木: ['亥卯未', '寅卯辰'], 火: ['寅午戌', '巳午未'], 土: [], 金: ['巳酉丑', '申酉戌'], 水: ['申子辰', '亥子丑'] };
    if (fang[fx].some((s) => [...s].every((z) => zhis.includes(z)))) waige.push('五行一方秀气（如曲直、炎上之类）');
    const hz = [pillars[1][0], pillars[3][0]].find((g) => heGan(g, day));
    if (hz) waige.push(`日干与「${hz}」相合，可能是化格`);
    if (waige.length) lines.push(`另：月令无用神、干头无官杀，书中此时才看外格。本局可能是${waige.join('，或')}，请命理师复核。`);
  }
  return { ge, geName, candidates: cands, geShen: ge === '阳刃' || ge === '建禄月劫' ? `${pillars[1][1]}（${ge === '阳刃' ? '羊刃' : '禄劫'}）` : `${gs}（${shishen(day, gs)}）`, shunni: entry.shunni === '顺' ? '顺用' : '逆用', xiangShen: xiang, chengbai: finalCB, jiuying: save.length > 0, lines, waige };
}

/* ───────────────────────── 4. 《滴天髓》旺衰与用神 ───────────────────────── */

/**
 * 旺衰打分参数。《滴天髓》没有给任何数字门槛（知识稿 T1–T7），以下数值是整理者用
 * B087-mingli-biaozhu.json 中 method=hand 的任氏人工标注命例回归选定的（见 tests/bazi.test.ts）。
 */
export const DITIAN_PARAMS = {
  /** 天干：年、月、日（不计）、时 */
  gan: [0.8, 1.2, 0, 1.2],
  /** 地支：年、月、日、时 */
  zhi: [0.8, 2.6, 1.3, 1.0],
  /** 藏干：本气、中气、余气 */
  hide: [1, 0.45, 0.25],
  /** 五档分界（帮身分占比）：衰极 < t0 ≤ 偏弱 < t1 ≤ 中和 < t2 ≤ 偏旺 < t3 ≤ 旺极 */
  th: [0.2, 0.4, 0.52, 0.75],
};

export type WangShuai = '旺极' | '偏旺' | '中和' | '偏弱' | '衰极';
export interface Strength { power: Record<Xing, number>; lei: Record<Lei, number>; ratio: number; detail: { pos: string; char: string; lei: Lei; value: number }[] }

/** 日主根气与帮身分：干、支藏干按位置加权，帮身（比劫＋印）占全局之比。 */
export function strength(pillars: string[], geju: any, P = DITIAN_PARAMS): Strength {
  const day = pillars[2][0];
  const power = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 } as Record<Xing, number>;
  const detail: Strength['detail'] = [];
  const POS = ['年', '月', '日', '时'];
  const add = (pos: string, c: string, v: number) => { if (v <= 0) return; power[xing(c)] += v; detail.push({ pos, char: c, lei: leiOf(day, c), value: Math.round(v * 100) / 100 }); };
  pillars.forEach((p, i) => {
    if (i !== 2) add(`${POS[i]}干`, p[0], P.gan[i]);
    (geju.canggan[p[1]].gan as string[]).forEach((g, k) => add(`${POS[i]}支${p[1]}藏`, g, P.zhi[i] * P.hide[k]));
  });
  const lei = Object.fromEntries(LEI.map((l) => [l, power[xingOfLei(day, l)]])) as Record<Lei, number>;
  const total = WX5.reduce((s, x) => s + power[x], 0);
  return { power, lei, ratio: (lei.比劫 + lei.印) / total, detail };
}

export interface YongCandidate { xing: Xing; lei: Lei; why: string }
export interface DitianResult {
  wangshuai: WangShuai;
  /** 帮身分占比（0–100） */
  score: number;
  scoreLines: string[];
  fuyi: YongCandidate;
  tiaohou: { need: Xing | null; youGen: boolean; text: string };
  tongguan: YongCandidate | null;
  special: { name: string; text: string }[];
  /** 首选用神（候选列表第一个） */
  yong: Xing;
  candidates: YongCandidate[];
  notes: string[];
}

const HE_HUA: Record<string, Xing> = { 甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火' };
const huaOf = (a: string, b: string) => Object.entries(HE_HUA).find(([k]) => k.includes(a) && k.includes(b) && a !== b)?.[1];
/** 五行在地支藏干中有无（有根）。 */
const hasRoot = (pillars: string[], geju: any, x: Xing) => pillars.some((p) => (geju.canggan[p[1]].gan as string[]).some((g) => xing(g) === x));
const TONG: Record<string, Xing> = { 木土: '火', 火金: '土', 土水: '金', 金木: '水', 水火: '木' };

/** 《滴天髓》（任铁樵口径）：旺衰五档、扶抑、调候、通关、特殊格局提示与候选用神。 */
export function ditianYong(pillars: string[], tables: BaziTables, P = DITIAN_PARAMS): DitianResult {
  const geju = tables['B088-geju.json'];
  const tiao = tables['B087-tiaohou-guina.json'];
  const diandao = tables['B087-p001-p040-mingli.json']?.diandao;
  if (!geju || !tiao || !diandao) throw new Error('缺少《滴天髓》或《子平真诠》表格');
  if (pillars.length !== 4 || !pillars.every(isGz)) throw new Error('四柱不合法');
  const day = pillars[2][0];
  const fx = xing(day);
  const mz = pillars[1][1];
  const season = SEASON(mz);
  const st = strength(pillars, geju, P);
  const r = st.ratio;
  const [t0, t1, t2, t3] = P.th;
  const ws: WangShuai = r >= t3 ? '旺极' : r >= t2 ? '偏旺' : r >= t1 ? '中和' : r >= t0 ? '偏弱' : '衰极';
  const L = st.lei;
  const X = (l: Lei) => xingOfLei(day, l);
  const C = (l: Lei, why: string): YongCandidate => ({ xing: X(l), lei: l, why });
  const tou = [pillars[0][0], pillars[1][0], pillars[3][0]];
  const touLei = (l: Lei) => tou.some((g) => leiOf(day, g) === l);
  const root = (x: Xing) => hasRoot(pillars, geju, x);
  const cands: YongCandidate[] = [];
  const special: DitianResult['special'] = [];
  const notes: string[] = [];

  // 第 5a 步 扶抑（任氏体用章扶抑总表）；5b 颠倒表只在旺极、衰极用。
  let fuyi: YongCandidate;
  if (ws === '旺极') {
    const dd = diandao[fx]['旺极'];
    fuyi = L.食伤 > 0.6 ? C('食伤', '日主旺到极点，只能顺其气势，用食伤泄其精华') : { xing: dd.yi, lei: leiOf(day, GAN[WX5.indexOf(dd.yi) * 2]), why: '日主旺到极点又无可泄之处，只能顺其旺势，取生扶它的一方' };
  } else if (ws === '偏旺') {
    if (L.印 > L.比劫 * 1.3 && L.财 > 0.5) fuyi = C('财', '日主偏旺而印多，用财去印');
    else if (L.食伤 > 0.5) fuyi = C('食伤', '日主偏旺，用食伤泄其有余');
    else if (L.财 > 0.5) fuyi = C('财', '日主偏旺，局中无食伤，用财耗其有余');
    else fuyi = C('官杀', '日主偏旺，用官杀克制其有余');
  } else if (ws === '中和') {
    const max = (['食伤', '财', '官杀'] as Lei[]).sort((a, b) => L[b] - L[a])[0];
    fuyi = max === '官杀' ? C('印', '日主中和而官杀稍重，用印化杀') : max === '食伤' ? C('财', '日主中和，用财流通食伤之气') : C('食伤', '日主中和，用食伤生财流通');
  } else if (ws === '偏弱') {
    const max = (['食伤', '财', '官杀'] as Lei[]).sort((a, b) => L[b] - L[a])[0];
    fuyi = max === '财' && L.比劫 > 0.3 ? C('比劫', '日主偏弱而财多，用比劫帮身分财') : C('印', max === '官杀' ? '日主偏弱而官杀旺，用印化杀生身' : max === '食伤' ? '日主偏弱而食伤泄气多，用印制食伤生身' : '日主偏弱，用印生身');
  } else {
    const max = (['食伤', '财', '官杀'] as Lei[]).sort((a, b) => L[b] - L[a])[0];
    fuyi = C(max, `日主衰到极点、扶不起来，只能顺从局中最旺的${LEI_PLAIN[max]}`);
  }
  cands.push(fuyi);

  // 第 4 步 特殊局（只作提示，请命理师复核）
  const hz = [pillars[1][0], pillars[3][0]].find((g) => huaOf(g, day));
  if (hz) {
    const hx = huaOf(hz, day)!;
    const zheng = tou.filter((g) => g !== hz && huaOf(g, day)).length > 0;
    if (!zheng && xing(geju.canggan[mz].gan[0]) === hx && st.power[hx] >= Math.max(...WX5.map((x) => st.power[x])) * 0.9) {
      special.push({ name: `化${hx}`, text: `日干「${day}」与紧贴的「${hz}」相合，月令又是${hx}，可能合化为${hx}，以${hx}为用。化与不化要看有无争合、破化之神，请命理师复核。` });
      cands.unshift({ xing: hx, lei: leiOf(day, GAN[WX5.indexOf(hx) * 2]), why: `可能合化为${hx}，化神为用` });
    }
  }
  if (ws === '衰极') special.push({ name: '可能从格', text: `日主帮身之力很少，可能是「从${fuyi.lei === '官杀' ? '杀' : fuyi.lei === '财' ? '财' : '儿'}」之类的从格，以顺从局中旺神为用。真从、假从要看日主有无根气，请命理师复核。` });
  if (ws === '旺极') special.push({ name: '可能从旺', text: '日主之党势力极大，可能是从旺、从强或一行得气之局，只能顺不能逆。请命理师复核。' });
  const ershen = leiOf(day, GAN[WX5.indexOf(xing(geju.canggan[mz].gan[0])) * 2]);
  if (ws !== '旺极' && ershen === '食伤' && L.食伤 >= Math.max(L.财, L.官杀, L.印) && L.印 < 0.8 && r < t1) {
    special.push({ name: '可能从儿（顺局）', text: '月令是食伤，食伤成势而少印，可能是「从儿」顺局，不论身强身弱，以食伤（或食伤所生之财）为用，最忌印。请命理师复核。' });
    cands.unshift(touLei('财') ? C('财', '从儿格，儿又生儿，以财为用') : C('食伤', '从儿格，顺食伤之势'));
  }

  // 第 5e 步 调候：冬月要暖、夏月要寒，调候之神有根才取（任氏寒暖篇）
  let need: Xing | null = null;
  const shigan: { text: string; take: string; by: string }[] = tiao.shigan[day]?.[season] ?? [];
  if (season === '冬' && fx !== '火') need = '火';
  if (season === '夏' && fx !== '水') need = '水';
  const youGen = need ? root(need) : false;
  let tiaoText = '生在春秋，寒暖适中，不需要专门调候。';
  if (need) {
    const book = shigan.find((e) => e.take === need)?.text;
    tiaoText = `${season === '冬' ? '冬天出生，天寒地冻，需要火来温暖' : '夏天出生，火炎土燥，需要水来润泽'}${book ? `（书中说：${book}）` : ''}。局中${need}${youGen ? '有根，可以取用' : '无根，书中说此时反而不必强求，顺其寒暖即可'}。`;
    // 冬金见火只作暖局，不作用神（任氏 p105）；金水伤官另按身旺、中和、衰弱分用火、水、土
    if (fx === '金' && season === '冬') {
      tiaoText += '不过冬天的金见火只是取暖，书中不把火当用神：身旺用火，中和用水，身弱用土。';
      const jx = ws === '旺极' || ws === '偏旺' ? '火' : ws === '中和' ? '水' : '土';
      cands.splice(special.length ? 1 : 0, 0, { xing: jx, lei: leiOf(day, GAN[WX5.indexOf(jx) * 2]), why: `金水伤官${ws === '偏旺' || ws === '旺极' ? '身旺用火' : ws === '中和' ? '中和用水' : '身弱用土'}` });
    } else if (youGen && fx !== '水' && !(need === '水' && (ws === '偏弱' || ws === '衰极') && fx === '火')) {
      cands.splice(special.length && cands[0] !== fuyi ? 1 : 0, 0, { xing: need, lei: leiOf(day, GAN[WX5.indexOf(need) * 2]), why: season === '冬' ? '寒局得火有根，调候为急' : '燥局得水有根，调候为急' });
    }
  }

  // 第 5d 步 通关：两行相战、力量相当（取帮身与克泄两方中最强的一对）
  let tongguan: YongCandidate | null = null;
  const pairs = Object.entries(TONG).map(([k, v]) => ({ a: k[0] as Xing, b: k[1] as Xing, via: v }));
  for (const { a, b, via } of pairs) {
    const [pa, pb] = [st.power[a], st.power[b]];
    if (pa >= 2.5 && pb >= 2.5 && Math.min(pa, pb) / Math.max(pa, pb) >= 0.7 && (a === fx || b === fx || [a, b].includes(X('印')))) {
      tongguan = { xing: via, lei: leiOf(day, GAN[WX5.indexOf(via) * 2]), why: `${a}与${b}两行相战、力量相当，取${via}通关，使${a === fx || b === fx ? '' : '双方'}相生不相克` };
      break;
    }
  }
  if (tongguan) cands.push(tongguan);
  // 去重
  const seen = new Set<Xing>();
  const list = cands.filter((c) => (seen.has(c.xing) ? false : (seen.add(c.xing), true)));
  const yong = list[0].xing;

  const pct = Math.round(r * 100);
  const lineOf = (l: Lei) => `${LEI_PLAIN[l]}：${Math.round(L[l] * 10) / 10} 分`;
  const scoreLines = [
    `按每个字的位置给分：月支最重（月令当旺），日支、月干、时干紧贴日主次之，年柱较远最轻；地支里藏的几个天干，主气分多、余气分少。`,
    ...LEI.map(lineOf),
    `帮身的（比劫＋印）占全局 ${pct}%，定为「${ws}」。`,
  ];
  if (st.lei.印 + st.lei.比劫 > 0 && !hasRoot(pillars, geju, fx) && !hasRoot(pillars, geju, X('印'))) notes.push('日主在地支没有根，也没有印的根，力量全靠天干。');
  notes.push('《滴天髓》没有给出旺衰的数字分界，这里的打分是按书中命例试算的参考值；同一八字，书中也说要看局中气势与意向，结论请命理师复核。');
  return { wangshuai: ws, score: pct, scoreLines, fuyi, tiaohou: { need, youGen, text: tiaoText }, tongguan, special, yong, candidates: list, notes };
}
