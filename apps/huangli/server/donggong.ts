/**
 * 「哪年哪月适合动工」（2026-12-15）：给一个房子坐山（可加当家人生年），列三年里逐年、逐节气月书上对竖造怎么说。
 * 依据与取舍见 docs/sources/tools/donggong.md。AI 录入整理；创始人 2026-12-06 授权默认审定。
 *
 * 不另立规则：年、月两层的忌（岁破、三煞、年克山家、阴府、月三煞、月建冲山、月克山家、年家五黄暗建、戊己等）
 * 全部取「选日子 → 竖造」逐日判定（server/xiangzhu.ts 相主扶山、server/b050.ts《剋择讲义》）在这个月每一天都出现的那几条，
 * 所以这里说「不宜」的月份，选日子里这个月每一天都会封顶；日子本身的好坏仍归选日子。
 * 另加只作说明、不改等级的几样：本命真禄马贵人到山向（zhenDao，《协纪》卷三十三）、八节三奇到山向（《永吉通书》卷四、《造命宗镜集》）、
 * 《永吉通书》卷八各卦月家吉凶定局（原书没有震卦）、卷八各山六十年利不利与逐月竖造日子。
 */
import YJ from './data/B078-24shan.json';
import { dayFacts } from './yuxiaji';
import { daoShan, xiangzhuOf, zhenDao } from './xiangzhu';
import { b050Of } from './b050';
import { SHAN_24, SHAN_JIAN, unmark } from './shan';
import { GONG } from '../src/domain/diaogong';
import { wuhu } from '../src/domain/benmingFei';
import { jiaziIndex } from '../src/domain/ganzhi';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const SH = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
const xiangOf = (s: string) => SH[(SH.indexOf(s) + 12) % 24];
const gzOfYear = (y: number) => GAN[(((y - 4) % 10) + 10) % 10] + ZHI[(((y - 4) % 12) + 12) % 12];

// ---------------------------------------------------------------- 八节三奇（《永吉通书》卷四书页 74–77；《造命宗镜集》同法）
/** 洛书数（1 坎 … 9 离）。 */
const LUOSHU = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
/** 二十四气归八节。 */
const BAJIE: Record<string, string> = Object.fromEntries(
  ['冬至小寒大寒', '立春雨水惊蛰', '春分清明谷雨', '立夏小满芒种', '夏至小暑大暑', '立秋处暑白露', '秋分寒露霜降', '立冬小雪大雪'].flatMap((g) => [0, 2, 4].map((i) => [g.slice(i, i + 2), g.slice(0, 2)])),
);
/** 八节本宫（洛书数）与飞向：冬至坎、立春艮、春分震、立夏巽顺飞；夏至离、立秋坤、秋分兑、立冬乾逆飞。 */
const BEN: Record<string, [number, 1 | -1]> = { 冬至: [1, 1], 立春: [8, 1], 春分: [3, 1], 立夏: [4, 1], 夏至: [9, -1], 立秋: [2, -1], 秋分: [7, -1], 立冬: [6, -1] };
const wrap = (p: number) => ((((p - 1) % 9) + 9) % 9) + 1;
/** 某年某八节乙、丙、丁三奇所到之宫：本宫起甲子数到太岁，在太岁宫起本年五虎遁寅月干，同向数到乙丙丁。 */
export function sanqi(yearGz: string, jie: string): Record<'乙' | '丙' | '丁', string> {
  const [ben, dir] = BEN[jie];
  const tai = wrap(ben + dir * (jiaziIndex(yearGz) % 9));
  const yin = wuhu(yearGz[0], '寅')[0];
  const at = (q: string) => LUOSHU[wrap(tai + dir * ((GAN.indexOf(q) - GAN.indexOf(yin) + 10) % 10))];
  return { 乙: at('乙'), 丙: at('丙'), 丁: at('丁') };
}

// ---------------------------------------------------------------- 《永吉通书》卷八各卦月家吉凶定局（原书没有震卦）
type YjShan = { shan: string; years: Record<string, { grade: string | null; sha: string[] }>; shuzao: Record<string, Record<string, string>> };
type YjGua = { title: string; cols: string[]; notes: string[]; rows: Record<string, Record<string, string[]>> };
const YJ_SHAN = (YJ as unknown as { shan: YjShan[] }).shan;
const GOOD_STAR = new Set(['尊星', '帝星', '活催官', '活天赦', '飞天赦', '壬水德', '癸水德', '一白', '六白', '八白', '九紫', '飞解神']);
/** 卦 → 星名（带山／向）→ 年干或年支 → 月份。 */
type GuaTable = Record<string, Record<string, number[]>>;
const months = (v: string) => (v === '-' ? [] : v.split(',').map(Number));
const colsOf = (s: string) => s.split(/[；（]/)[0].split('/').map((c) => c.trim().replace(/[坎离艮坤巽乾兑震](?=[山向]$)/, ''));
function parseGua(): Record<string, GuaTable> {
  const out: Record<string, GuaTable> = {};
  for (const g of (YJ as unknown as { gua: YjGua[] }).gua) {
    const gua = g.title[0];
    const t = (out[gua] ??= {});
    const blocks = Object.entries(g.rows);
    const cont = g.notes.map((n) => /表续[^：]*：([^（]+)/.exec(n)?.[1]).find(Boolean);
    blocks.forEach(([name, rows], bi) => {
      const cols = bi === 0 ? colsOf(g.cols[0]) : colsOf(cont ?? '');
      for (const [key, vals] of Object.entries(rows)) {
        if (vals.length !== cols.length) throw new Error(`${g.title} ${name} ${key}：${vals.length} 格对不上 ${cols.length} 栏`);
        vals.forEach((v, i) => (((t[cols[i]] ??= {})[key] = months(v))));
      }
    });
    // 大月建（坎卦表注印作「七月建」，他卦都作「大月建」）：按年干
    const dy = g.notes.find((n) => /[大七]月建/.test(n));
    if (dy) for (const m of dy.matchAll(/([甲乙丙丁戊己庚辛壬癸]+)年\s*山([\d,]+)\s*向([\d,]+)/g)) for (const gan of m[1]) {
      ((t['大月建山'] ??= {})[gan] = months(m[2]));
      ((t['大月建向'] ??= {})[gan] = months(m[3]));
    }
  }
  return out;
}
export const GUA_TABLE = parseGua();
/** 本月《永吉》月家吉、凶星到坐山或向首。 */
export function guaStars(shan: string, yearGz: string, monthNo: number): { good: string[]; bad: string[] } {
  const t = GUA_TABLE[GONG[shan]];
  const good: string[] = [];
  const bad: string[] = [];
  if (!t) return { good, bad };
  for (const [col, byKey] of Object.entries(t)) {
    const ms = byKey[yearGz[0]] ?? byKey[yearGz[1]];
    if (!ms?.includes(monthNo)) continue;
    const star = col.slice(0, -1);
    const at = col.endsWith('山') ? '坐山' : '向首';
    (GOOD_STAR.has(star) ? good : bad).push(`${star}到${at}`);
  }
  return { good, bad };
}

// ---------------------------------------------------------------- 逐日取年、月两层
export type Verdict = '书上看好' | '平' | '不宜';
export interface DgPart {
  /** 不宜：选日子竖造这个月每天都不选的原因；minor：每天都降一等或稍有不利；good、caution：只作说明；notes：只提醒。 */
  bad: string[];
  minor: string[];
  good: string[];
  caution: string[];
  notes: string[];
}
export interface DgMonth extends DgPart {
  monthNo: number;
  monthGz: string;
  from: string;
  to: string;
  /** 子月冬至前后不一样（坐乾亥兑丁的年克冬至起换用）时分两段。 */
  part?: '冬至前' | '冬至起';
  verdict: Verdict;
  /** 《永吉通书》卷八本山本月列的竖造日子（原格，「无」＝书上说无吉）；null＝书上空格。 */
  yongji: string | null;
  /** 第八轮 D-0035 F33：这个月里按「选日子 › 修造起房」逐日等级是「平」以上、时段里有能用时辰的日子（server/almanac.ts answerDonggong 补上）。 */
  okDays?: string[];
  /** okDays 里逐日等级是次吉、上吉的：头一个能用的日子只是「平」时，页面说一句哪天更好 */
  goodDays?: string[];
}
export interface DgYear extends DgPart {
  yearGz: string;
  from: string;
  to: string;
  /** 《永吉通书》卷八本山这一年：大利、利、不利（null＝书上没标）与所列神煞。 */
  yongji: { grade: string | null; sha: string[] };
  months: DgMonth[];
}
export interface DonggongAnswer {
  shan: string;
  jian: string;
  xiang: string;
  gong: string;
  gz?: string;
  /** 坐山是震卦（甲卯乙）：《永吉通书》卷八没有震卦的月家定局。 */
  noGua: boolean;
  years: DgYear[];
}

const TIP = /^坐山另有(.+?)(：只提醒|（《地理正义铅弹子砂水要诀》）：同等的日子排在后面，等级不变)$/;
/** 「、」分开但括号里的不分（「金神七煞（月、日）」）。 */
const splitTop = (s: string) => s.match(/[^、（]+(（[^）]*）)?/g) ?? [];
const PLAIN_TIP: Record<string, string> = { '金神七煞（月、日）': '金神七煞', '正阴符（月、日）': '正阴符' };
/** 一天里属于这个工具的条目（带类别前缀，好做交集）。 */
function dayItems(date: string, shan: string, jian: string, gz: string | undefined): Set<string> {
  const f = dayFacts(date);
  const x = xiangzhuOf(date, 'xiuzao', f, { shan, ...(jian ? { jian } : {}), ...(gz ? { gz } : {}) });
  const b = b050Of('xiuzao', f, {});
  const s = new Set<string>();
  x.veto.forEach((v) => s.add(`v${v}`));
  x.minor.forEach((v) => s.add(`m${v}`));
  b.veto.forEach((v) => s.add(`v《剋择讲义》：${v}`));
  b.down.forEach((v) => s.add(`m《剋择讲义》：${v}`));
  b.notes.forEach((v) => s.add(`n《剋择讲义》：${v}，书说可以制化`)); // 第八轮 T12：页面「另有一说」一栏已说明不改标记，不再写「只提醒」
  b.tips.forEach((v) => s.add(`n《剋择讲义》：${v}`));
  for (const n of x.notes) {
    const t = TIP.exec(n);
    if (t) {
      // 本命座年、月两层另算（日柱那一层并进同一个名字，交集会丢）
      for (const k of splitTop(t[1])) if (!k.startsWith('本命座')) s.add(`${t[2] === '：只提醒' ? 'n' : 'c'}坐山另有${PLAIN_TIP[k] ?? k}${t[2] === '：只提醒' ? '' : '（《地理正义铅弹子砂水要诀》）'}`);
    } else if (n.startsWith('紫白到坐山')) {
      const good = n.includes('排在前面');
      s.add(`${good ? 'g' : 'c'}${n.replace(/。《地理正义铅弹子砂水要诀》说.*$/, '')}（《地理正义铅弹子砂水要诀》说生旺方最吉、煞退方凶）`);
    } else if (!/^(真禄马贵人到山向|坐山所喜)/.test(n)) s.add(`n${n}`);
  }
  // 本命座（年、月）：宅长本命干支被年、月柱吊到坐山（《地理正义铅弹子砂水要诀》卷七）
  if (gz) for (const [w, p] of [['今年', f.yearGanzhi], ['本月', f.monthGanzhi]] as const) if (daoShan(p, shan) === gz) s.add(`c本命座：${w}（${p}）吊到坐${shan}山的正是当家人的本命${gz}（《地理正义铅弹子砂水要诀》说是本命的煞）`);
  // 本命真禄马贵人到山向（《协纪辨方书》卷三十三）：今年的归年，本月的归月
  if (gz) for (const z of zhenDao(shan, f, gz)) s.add(`g${z.replace(/^(今年|本月)（(..)入中）/, '$1（$2入中宫顺飞）')}：本命真禄马贵人到山向，《协纪辨方书》说造葬大吉`);
  return s;
}
const bucket = (items: Iterable<string>): DgPart => {
  const p: DgPart = { bad: [], minor: [], good: [], caution: [], notes: [] };
  const to: Record<string, keyof DgPart> = { v: 'bad', m: 'minor', g: 'good', c: 'caution', n: 'notes' };
  for (const it of items) p[to[it[0]]].push(it.slice(1));
  return p;
};
const inter = (sets: Set<string>[]) => new Set([...sets[0]].filter((x) => sets.every((s) => s.has(x))));
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** 起始年立春起三个干支年（到第四年立春前一天）。year：1902–2096。 */
export function donggongOf(shan: string, jian: string, gz: string | undefined, year: number, nYears = 3): DonggongAnswer {
  if (!SHAN_24.includes(shan) || (jian && !SHAN_JIAN[shan]?.includes(jian))) throw new Error('坐山不对');
  const yj = YJ_SHAN.find((s) => s.shan === shan)!;
  const key = jian && yj.shuzao[jian] ? jian : Object.keys(yj.shuzao)[0];
  let d = `${year}-01-25`;
  while (dayFacts(d).yearGanzhi !== gzOfYear(year)) d = addDay(d, 1);
  // 逐日：按（干支年、月建、子月冬至前后）分段
  type Seg = { yearGz: string; monthGz: string; monthNo: number; part?: '冬至前' | '冬至起'; days: string[]; sets: Set<string>[]; jie: { from: string; jie: string }[] };
  const segs: Seg[] = [];
  let jie = '立春';
  const end = gzOfYear(year + nYears);
  for (; ; d = addDay(d, 1)) {
    const f = dayFacts(d);
    if (f.yearGanzhi === end) break;
    if (f.jieqi && BAJIE[f.jieqi]) jie = BAJIE[f.jieqi];
    const part = f.monthNo !== 11 ? undefined : jie === '冬至' ? '冬至起' : '冬至前';
    let s = segs[segs.length - 1];
    if (!s || s.monthGz !== f.monthGanzhi || s.yearGz !== f.yearGanzhi || s.part !== part) segs.push((s = { yearGz: f.yearGanzhi, monthGz: f.monthGanzhi, monthNo: f.monthNo, part, days: [], sets: [], jie: [] }));
    if (s.jie[s.jie.length - 1]?.jie !== jie) s.jie.push({ from: d, jie });
    s.days.push(d);
    // 第八轮 P2（z14-B1）：没选兼向就不按兼向判（选日子同样不传）；key 只用来查《永吉》表
    s.sets.push(dayItems(d, shan, jian, gz));
  }
  // 子月冬至前后一样就并成一段
  for (let i = segs.length - 1; i > 0; i--) {
    const [a, b] = [segs[i - 1], segs[i]];
    const ia = inter(a.sets), ib = inter(b.sets);
    if (a.monthGz === b.monthGz && a.yearGz === b.yearGz && ia.size === ib.size && [...ia].every((x) => ib.has(x))) segs.splice(i - 1, 2, { ...a, part: undefined, days: [...a.days, ...b.days], sets: [...a.sets, ...b.sets], jie: [...a.jie, ...b.jie] });
  }
  const years: DgYear[] = [];
  for (const y of [...new Set(segs.map((s) => s.yearGz))]) {
    const ys = segs.filter((s) => s.yearGz === y);
    const mi = ys.map((s) => inter(s.sets));
    const yi = inter(mi);
    const yr = YJ_SHAN.find((s) => s.shan === shan)!.years[y];
    const yPart = bucket(yi);
    years.push({
      yearGz: y,
      from: ys[0].days[0],
      to: ys[ys.length - 1].days[ys[ys.length - 1].days.length - 1],
      ...yPart,
      yongji: { grade: yr?.grade ?? null, sha: (yr?.sha ?? []).map(unmark) },
      months: ys.map((s, i) => {
        const p = bucket([...mi[i]].filter((x) => !yi.has(x)));
        s.jie.forEach((j, k) => {
          const q = sanqi(y, j.jie);
          const hit = (Object.entries(q) as [string, string][]).flatMap(([n, g]) => [g === GONG[shan] && `${n}奇到坐山`, g === GONG[xiangOf(shan)] && `${n}奇到向首`]).filter(Boolean);
          // 卯午酉子月中间交春分、夏至、秋分、冬至，前后两节三奇不同
          const when = s.jie.length < 2 ? '' : k === 0 ? `${s.jie[1].jie}前：` : `${j.jie}起：`;
          if (hit.length) p.good.push(`${when}${hit.join('、')}（八节三奇，《永吉通书》《造命宗镜集》说三奇能降一切神煞）`);
        });
        const gs = guaStars(shan, y, s.monthNo);
        if (gs.good.length) p.good.push(`《永吉通书》月家吉星：${gs.good.join('、')}`);
        if (gs.bad.length) p.caution.push(`《永吉通书》月家凶星：${gs.bad.join('、')}`);
        const all = bucket([...mi[i]]);
        const verdict: Verdict = all.bad.length ? '不宜' : all.minor.length ? '平' : p.good.length + yPart.good.length > 0 && !p.caution.length && !yPart.caution.length ? '书上看好' : '平';
        const cell = yj.shuzao[key]?.[String(s.monthNo)];
        return { monthNo: s.monthNo, monthGz: s.monthGz, from: s.days[0], to: s.days[s.days.length - 1], ...(s.part ? { part: s.part } : {}), verdict, ...p, yongji: !cell || cell === '-' ? null : unmark(cell) };
      }),
    });
  }
  return { shan, jian: key, xiang: xiangOf(shan), gong: GONG[shan], ...(gz ? { gz } : {}), noGua: !GUA_TABLE[GONG[shan]], years };
}

/** 年份范围：立春起三个干支年都要在 1901-02-19 到 2099-12-31 之内。 */
export const DG_YEAR_MIN = 1902;
export const DG_YEAR_MAX = 2096;
