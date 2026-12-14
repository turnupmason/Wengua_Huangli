/**
 * 坐山资料（ZHENGLI R35，1.10.0）：职业「造葬日课」选了坐山后，照录两部通书的坐山表，不参与逐日判定。
 * - 《永吉通书》卷八：各山六十年吉凶、逐月竖造／安葬吉日（四维山分兼向）、避忌与名课。
 * - 《剋择讲义》第十、十一期：各山诸杀、山运龙运，六十甲子年 × 二十四山吉凶神。
 * 数据是 docs/sources/data/ 的副本（tests/rule-1100.test.ts 校验一致），AI 看图照录，创始人 2026-12-06 授权默认审定。
 */
import YJ from './data/B078-24shan.json';
import KZ from './data/B050-24shan.json';
import { dayFacts } from './yuxiaji';
import type { AlmanacShanAnswer } from '../src/domain/almanacShared';

type YjShan = { shan: string; xiang: string; title: string; pages: string; notes: string[]; text: string[]; years: Record<string, { grade: string | null; sha: string[] }>; shuzao: Record<string, Record<string, string>>; anzang: Record<string, Record<string, string>>; ke: string[] };
type KzShan = { shan: string; pages: string; notes: string[]; basic: string[]; shanyun: string[]; longyun: string[]; zhengti: string[]; liuqi: string[]; tiandi_taiyang: string[]; sha: Record<string, string>; more: Record<string, string[]> };

const YJ_SHAN = YJ.shan as unknown as YjShan[];
const KZ_SHAN = KZ.shan as unknown as KzShan[];
const KZ_YEARS = KZ.years as unknown as Record<string, Record<string, string[]>>;
export const SHAN_24: string[] = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
/** 四维山的兼向（《永吉通书》两表之名）。 */
export const SHAN_JIAN: Record<string, string[]> = Object.fromEntries(YJ_SHAN.map((s) => [s.shan, Object.keys(s.shuzao).filter(Boolean)]));

const GZ = /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g;
/** 逐月吉日格是否列入某日：干支照列；「卯日」「寅午日」之类按日支；犯坐三煞、冲山、无吉不列。 */
export function listed(cell: string | undefined, ganzhi: string): boolean {
  if (!cell || /犯坐|冲山|^冲$|无吉|^-$|●/.test(cell)) return false;
  const gzs: string[] = cell.match(GZ) ?? [];
  if (gzs.includes(ganzhi)) return true;
  const zhiOnly = cell.replace(GZ, '').match(/[子丑寅卯辰巳午未申酉戌亥]+日/g) ?? [];
  return zhiOnly.some((x) => x.includes(ganzhi[1]));
}

/**
 * 页面上不露书里的圈点和录文记号（第十三轮回归 k 全站-3，创始人 2026-12-13）：龙运「子午◎金龙」写成「子午金龙（吉）」、●写「（凶）」；
 * 「○○ 年月」（按年月取的空格）写「按年月」；缺字「□」写「几」；「（字小难辨）」这类录文说明去掉。原样只留在典籍与 docs/sources。
 */
export const unmark = (s: string): string =>
  s
    .replace(/([◎●])([^\s；，◎●]*龙)/g, (_m, k: string, n: string) => `${n}（${k === '◎' ? '吉' : '凶'}）`)
    .replace(/◎(不忌葬吉|葬吉，葬不忌)/g, (_m, t: string) => `书中标吉的${t === '不忌葬吉' ? '不忌、葬吉' : '葬吉、不忌'}`)
    .replace(/^●（无字）$/, '（无）')
    .replace(/○+\s*(?=年)/g, '按')
    .replace(/（[^（）]*(字小|难辨)[^（）]*）/g, '')
    .replace(/□/g, '几')
    .replace(/[◎●○]/g, '');
const deep = <T,>(x: T): T => (typeof x === 'string' ? (unmark(x) as T) : Array.isArray(x) ? (x.map(deep) as T) : x && typeof x === 'object' ? (Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v)])) as T) : x);

const pad = (n: number) => String(n).padStart(2, '0');
const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

export function shanAnswer(shan: string, jian: string, months: string[]): AlmanacShanAnswer {
  const yj = YJ_SHAN.find((s) => s.shan === shan)!;
  const kz = KZ_SHAN.find((s) => s.shan === shan)!;
  const key = jian && yj.shuzao[jian] ? jian : Object.keys(yj.shuzao)[0];
  const days: AlmanacShanAnswer['days'] = {};
  const years = new Set<string>();
  const monthNos = new Set<number>();
  for (const m of months) {
    for (let d = 1; d <= daysIn(m); d++) {
      const date = `${m}-${pad(d)}`;
      const f = dayFacts(date);
      years.add(f.yearGanzhi);
      monthNos.add(f.monthNo);
      days[date] = { yearGz: f.yearGanzhi, monthNo: f.monthNo, shuzao: listed(yj.shuzao[key]?.[f.monthNo], f.ganzhi), anzang: listed(yj.anzang[key]?.[f.monthNo], f.ganzhi) };
    }
  }
  const pick = <T,>(o: Record<string, T>, ks: Iterable<string | number>) => Object.fromEntries([...ks].map((k) => [String(k), o[String(k)]]).filter(([, v]) => v !== undefined)) as Record<string, T>;
  return {
    shan,
    jian: key,
    // 录文说明（notes：原印、存疑、复核）只留在 docs，不发给页面（第十三轮回归 k 全站-3）
    yongji: deep({ title: yj.title, pages: yj.pages, text: yj.text, notes: [] as string[], ke: yj.ke, years: pick(yj.years, years), shuzao: pick(yj.shuzao[key], monthNos), anzang: pick(yj.anzang[key], monthNos) }),
    kezhe: deep({ pages: kz.pages, basic: kz.basic, shanyun: kz.shanyun, longyun: kz.longyun, zhengti: kz.zhengti, liuqi: kz.liuqi, tiandi: kz.tiandi_taiyang, sha: kz.sha, more: kz.more, notes: [] as string[], years: pick(Object.fromEntries(Object.entries(KZ_YEARS).map(([y, row]) => [y, row[shan]])), years) }),
    days,
  };
}
