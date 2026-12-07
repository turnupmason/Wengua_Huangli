/**
 * 房子坐向配日子（《地理正义铅弹子砂水要诀》卷二九宫吊替、卷六吊宫喜忌、卷七二十四山所喜干支与消灭日）。
 * 年、月、日、时各柱干支入中宫，依洛书乾、兑、艮、离、坎、坤、震、巽顺飞；飞到坐向所在宫的叫「到山干支」，
 * 看它与坐向宫五行的生克，以及是否在本书为这一坐向列出的「所喜干支」里。纯计算，不上传。
 * 「所喜干支」表由调用方读入后传入（tables['B091-p196-p232-zaoming.json']）。
 */
import { Solar } from 'lunar-javascript';
import { JIAZI, jiaziIndex, xing, type Xing } from './ganzhi';

/** 二十四山所在之宫。 */
export const GONG: Record<string, string> = { 壬: '坎', 子: '坎', 癸: '坎', 丑: '艮', 艮: '艮', 寅: '艮', 甲: '震', 卯: '震', 乙: '震', 辰: '巽', 巽: '巽', 巳: '巽', 丙: '离', 午: '离', 丁: '离', 未: '坤', 坤: '坤', 申: '坤', 庚: '兑', 酉: '兑', 辛: '兑', 戌: '乾', 乾: '乾', 亥: '乾' };
/** 洛书顺飞次序。 */
export const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
export const GONG_WX: Record<string, Xing> = { 乾: '金', 兑: '金', 艮: '土', 坤: '土', 离: '火', 坎: '水', 震: '木', 巽: '木' };

/** 九宫吊替：某柱干支入中宫，飞到坐山所在宫的干支（书页 375 第 43 局：戊申入中，乾己酉……巽丙辰）。 */
export function daoShan(pillar: string, shan: string): string {
  return JIAZI[(jiaziIndex(pillar) + FEI.indexOf(GONG[shan])) % 60];
}
/** 九宫全图：中宫与八宫各是什么干支。 */
export const flight = (pillar: string): Record<string, string> => Object.fromEntries(FEI.map((g, i) => [g, JIAZI[(jiaziIndex(pillar) + i) % 60]]));

/** 消灭日（卷二书页 85、卷七 402–413）：农历日段内、忌日干之日，被消灭卦纳甲之山忌造葬。 */
export const XIAOMIE: [number, number, string, string][] = [[3, 7, '庚', '坤'], [8, 12, '丁', '震'], [13, 17, '甲', '兑'], [18, 22, '辛', '乾'], [23, 27, '丙', '巽'], [28, 2, '乙', '艮']];
export const NAJIA: Record<string, string> = { 乾: '乾甲', 坤: '坤乙', 艮: '艮丙', 巽: '巽辛', 坎: '子癸申辰', 离: '午壬寅戌', 震: '卯庚亥未', 兑: '酉丁巳丑' };
const inSeg = (d: number, a: number, b: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
export function xiaomie(lunarDay: number, dayGan: string, shan: string): string | null {
  const x = XIAOMIE.find(([a, b, g]) => inSeg(Math.abs(lunarDay), a, b) && g === dayGan);
  return x && NAJIA[x[3]].includes(shan) ? x[3] : null;
}

export type Rel = '生山' | '比山' | '克山' | '泄山' | '山克';
/** 到山干支（取天干五行，书例皆干支同气）与坐向宫五行的关系。 */
export function relOf(gz: string, shan: string): Rel {
  const a = xing(gz[0]);
  const s = GONG_WX[GONG[shan]];
  if (a === s) return '比山';
  if (SHENG[a] === s) return '生山';
  if (KE[a] === s) return '克山';
  if (SHENG[s] === a) return '泄山';
  return '山克';
}
const SHENG: Record<Xing, Xing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<Xing, Xing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
export const REL_PLAIN: Record<Rel, string> = {
  生山: '生扶坐向（印），吉',
  比山: '与坐向同气（比旺），吉',
  克山: '克坐向，凶；可取通关五行的时辰化解',
  泄山: '泄坐向之气，不利；可取生扶坐向的时辰化解',
  山克: '坐向克它（为财），平',
};

export type XiganTables = Record<string, { xigan_24shan: { mountains: { shan: string; categories: Record<string, string[]> }[] } }>;
/** 本书为坐向列的「所喜干支」：干支 → 取法名（可多个）。 */
export function xiganOf(shan: string, t: XiganTables): Map<string, string[]> {
  const m = new Map<string, string[]>();
  const rec = t['B091-p196-p232-zaoming.json'].xigan_24shan.mountains.find((x) => x.shan === shan);
  for (const [cat, items] of Object.entries(rec?.categories ?? {})) for (const it of items) {
    const gz = it.slice(0, 2);
    if (JIAZI.includes(gz)) m.set(gz, [...(m.get(gz) ?? []), cat.replace(/^取/, '')]);
  }
  return m;
}

export interface PillarDao { name: '年' | '月' | '日' | '时'; pillar: string; dao: string; rel: Rel; xi: string[] }
export interface DiaoResult {
  pillars: PillarDao[];
  xiaomie: string | null;
  /** 日柱克或泄坐向时，可用来化解的时辰（时柱到山为通关五行，或生扶坐向）。 */
  fixHours: { gz: string; dao: string; why: string }[];
  score: number;
}

/** 某日（可带时辰）四柱各自吊到坐向的干支与喜忌。 */
export function diaoOf(y: number, m: number, d: number, hh: number | null, shan: string, t: XiganTables): DiaoResult {
  const lunar = Solar.fromYmdHms(y, m, d, hh ?? 12, 0, 0).getLunar();
  const ec = lunar.getEightChar();
  const cols: [PillarDao['name'], string][] = [['年', ec.getYear()], ['月', ec.getMonth()], ['日', ec.getDay()], ...(hh === null ? [] : [['时', ec.getTime()] as [PillarDao['name'], string]])];
  const xi = xiganOf(shan, t);
  const pillars = cols.map(([name, p]) => {
    const dao = daoShan(p, shan);
    return { name, pillar: p, dao, rel: relOf(dao, shan), xi: xi.get(dao) ?? [] };
  });
  const day = pillars[2];
  const gwx = GONG_WX[GONG[shan]];
  const fixHours: DiaoResult['fixHours'] = [];
  if (day.rel === '克山' || day.rel === '泄山') {
    const dayGanIdx = '甲乙丙丁戊己庚辛壬癸'.indexOf(day.pillar[0]) % 5;
    const start = [0, 2, 4, 6, 8][dayGanIdx]; // 五鼠遁：甲己日甲子时……
    for (let i = 0; i < 12; i++) {
      const hp = JIAZI[(jiaziIndex('甲乙丙丁戊己庚辛壬癸'[start] + '子') + i) % 60];
      const hd = daoShan(hp, shan);
      const hx = xing(hd[0]);
      if (day.rel === '克山' && hx === SHENG[xing(day.dao[0])] && SHENG[hx] === gwx) fixHours.push({ gz: hp, dao: hd, why: `${hd}（${hx}）通关：${xing(day.dao[0])}生${hx}、${hx}生${gwx}` });
      if (day.rel === '泄山' && (hx === gwx || SHENG[hx] === gwx)) fixHours.push({ gz: hp, dao: hd, why: `${hd}（${hx}）${hx === gwx ? '比助' : '生扶'}坐向` });
    }
  }
  const w: Record<Rel, number> = { 生山: 2, 比山: 2, 山克: 0, 泄山: -1, 克山: -2 };
  const xm = xiaomie(lunar.getDay(), day.pillar[0], shan);
  const score = pillars.reduce((s, p) => s + w[p.rel] + (p.xi.length ? 1 : 0), 0) - (xm ? 3 : 0);
  return { pillars, xiaomie: xm, fixHours, score };
}

/** 反推：某月里吊到坐向最好的日子（不看时辰），分数高的在前。 */
export function bestDays(y: number, m: number, shan: string, t: XiganTables, top = 6): { date: string; r: DiaoResult }[] {
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const all = Array.from({ length: n }, (_, i) => ({ date: `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, r: diaoOf(y, m, i + 1, null, shan, t) }));
  return all.filter((x) => !x.r.xiaomie && x.r.pillars[2].rel !== '克山').sort((a, b) => b.r.score - a.r.score).slice(0, top);
}
