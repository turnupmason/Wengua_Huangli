/**
 * 第三十批第 2 组：四个展开逐格对数据文件——页面渲染出来的每一格，对 docs/sources/data 里的那一格。
 * 修房动土方位：「二十四个细方位总表」对《协纪辨方书》年表（B007-nianbiao.json）六十年；
 *   「各书说法不一样的地方」对各书的表（xiufangData.ts 由 scripts/build-xiufang.ts 从 B012、B013、B014、B078 的表生成）。
 * 哪年哪月动工：「吉星凶星细目」里的八节三奇、《永吉通书》月家吉凶星，「《永吉通书》逐年逐月的说法」，对 B078-j04-05.json、B078-24shan.json。
 * 年表、各卦表里的字怎么落到二十四山、十二个月上，这里另写一遍，不用页面自己的推法去核页面。
 * 年表印误（各年 print_notes 记了的）页面照推法，这里放过并数出来；没记的一格也不放。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { guaStars } from '../server/donggong';
import { unmark } from '../server/shan';
import { JIAZI } from '../src/domain/ganzhi';
import { xiufang } from '../src/domain/xiufang';
import { OTHER, OTHER_M } from '../src/domain/xiufangData';
import Tools from '../src/ui/dianji/Tools';
import { yongjiSay } from '../src/ui/dianji/tools/DonggongTool';

const data = (n: string) => JSON.parse(readFileSync(path.resolve(__dirname, '../../../docs/sources/data', `${n}.json`), 'utf8'));
const NB = data('B007-nianbiao');
const YJ = data('B078-24shan');
const SH24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
const GONGS = ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'];
const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const guaOf = (s: string) => GONGS[Math.floor(SH24.indexOf(s) / 3)];
const gong3 = (g: string) => (g === '中' ? ['中'] : GONGS.includes(g) ? [...SH24.slice(GONGS.indexOf(g) * 3, GONGS.indexOf(g) * 3 + 3)] : []);
/** 年表里写卦名的：四正卦指子午卯酉那一山，乾坤艮巽本身就是山。 */
const ZHENG: Record<string, string> = { 坎: '子', 离: '午', 震: '卯', 兑: '酉' };
const shans = (t = '') => [...t].map((c) => ZHENG[c] ?? c).filter((c) => SH24.includes(c));
/** 年表没有、按卷三十三另推的三样：戊己煞（五虎遁得戊己的支）、天金神（遁得庚辛的支）、年天喜（子年酉起逆数）。 */
const WUJI: Record<string, string> = { 甲: '辰巳', 己: '辰巳', 乙: '寅卯子丑', 庚: '寅卯子丑', 丙: '戌亥', 辛: '戌亥', 丁: '申酉', 壬: '申酉', 戊: '午未', 癸: '午未' };
const TIANJIN: Record<string, string> = { 甲: '午未', 己: '午未', 乙: '辰巳', 庚: '辰巳', 丙: '寅卯子丑', 辛: '寅卯子丑', 丁: '戌亥', 壬: '戌亥', 戊: '申酉', 癸: '申酉' };
const TIANXI = '酉申未午巳辰卯寅丑子亥戌';

type Year = { year: string; xiong_text: Record<string, Record<string, string>>; ji_text: Record<string, string> & { 四利三元: Record<string, string>; 三元紫白: Record<string, Record<string, string>> }; month_tables: Record<string, string[]>; print_notes: string[] };
type Want = Record<string, Map<string, string>>; // 山 → 页面上的名字 → 年表里这一栏叫什么
const blank = (): Want => Object.fromEntries([...SH24, '中'].map((s) => [s, new Map()]));
const put = (w: Want, ss: string[], name: string, key: string) => ss.forEach((s) => w[s].set(name, key));

/** 年表某年各栏 → 二十四山和中宫各该有哪些神（页面「某年」一栏）。下元（1984–2043）。 */
function nianWant(y: Year): Want {
  const w = blank();
  const x = y.xiong_text, j = y.ji_text, all = x['开山立向修方凶'];
  put(w, shans(all.太岁), '太岁', '太岁');
  put(w, shans(all.岁破), '岁破', '岁破');
  [...all.三煞].forEach((c, i) => put(w, shans(c), ['劫煞', '灾煞', '岁煞'][i], '三煞'));
  const zuo = all.坐煞向煞.split(' ')[0]; // 前两字是坐煞：伏兵、大祸；后两字是它们的对冲（向煞），修方不列
  put(w, shans(zuo[0]), '伏兵', '坐煞向煞');
  put(w, shans(zuo[1]), '大祸', '坐煞向煞');
  put(w, shans(all.浮天空亡.slice(-1)), '浮天空亡', '浮天空亡'); // 「巽辛」：巽是变卦，辛才是方位（卷八《通书》）
  for (const [k, v] of Object.entries(x['修方凶'])) put(w, shans(v), ({ 大煞: '大煞（打头火）', 独火: '年独火' } as Record<string, string>)[k] ?? k, k);
  for (const s of shans(TIANJIN[y.year[0]])) if (w[s].delete('金神')) w[s].set('金神（天金神）', '金神');
  for (const k of ['岁德', '岁德合', '岁支德', '阳贵人', '阴贵人', '岁禄', '岁马', '奏书', '博士']) put(w, shans(j[k]), k, k);
  for (const k of ['太阳', '太阴', '龙德', '福德']) put(w, shans(j.四利三元[k]), `四利${k}`, k);
  for (const k of ['一白', '六白', '八白', '九紫']) put(w, gong3(j.三元紫白.下元[k]), k, '紫白');
  put(w, shans(WUJI[y.year[0]]), '戊己煞（都天）', '');
  put(w, shans(TIANXI[ZHI12.indexOf(y.year[1])]), '年天喜', '');
  return w;
}
/** 年表某年月表第 m 月 → 各山和中宫该有哪些月神（页面「本月」一栏）。飞宫的格写「丑艮寅」取中间的卦，占一宫三山。 */
function yueWant(y: Year, m: number): Want {
  const w = blank();
  const v = (k: string) => y.month_tables[k]?.[m - 1] ?? '';
  const mid = (s: string) => (s.length === 3 ? s[1] : s);
  for (const [k, n] of [['天官符', '飞天官符'], ['地官符', '飞地官符'], ['小月建', '小月建（小儿煞）'], ['大月建', '大月建'], ['飞大煞', '飞大煞（月打头火）'], ['月游火', '月游火']]) put(w, gong3(mid(v(k))), n, k);
  for (const g of new Set([...v('丙丁独火')].filter((c) => c === '中' || GONGS.includes(c)))) put(w, gong3(g), '丙丁独火', '丙丁独火');
  for (const [k, n] of [['劫煞', '月劫煞'], ['灾煞', '月灾煞'], ['月煞', '月煞'], ['月破', '月破'], ['天德', '天德'], ['天德合', '天德合'], ['月德', '月德'], ['月德合', '月德合'], ['月空', '月空']]) put(w, shans(v(k)), n, k);
  put(w, gong3(GONGS[DIRS.indexOf(v('天道'))]), '天道', '天道');
  for (const k of ['一白', '六白', '八白', '九紫']) put(w, gong3(v(`月紫白_${k}`)), k, '紫白');
  return w;
}
/**
 * 原来年表和推法不合、print_notes 又没记的五格（丙子年月表天官符六、十、十一月，乙巳年丙丁独火十月，丙申年巡山罗睺）：
 * 2026-12-24 对着扫描件核过（中册 PDF 236、328、297 页），都是印面如此、不是录入错，已记进那三年的 print_notes，这里不再单列（docs/sources/tools/xiufang.md）。
 */
/** 页面上的名字 → 在 print_notes 里找哪几个词。 */
const NOTE_KEY: Record<string, string[]> = {
  劫煞: ['三煞', '劫煞'], 灾煞: ['三煞', '灾煞'], 岁煞: ['三煞', '岁煞'], 伏兵: ['坐煞向煞', '伏兵'], 大祸: ['坐煞向煞', '大祸'], '大煞（打头火）': ['大煞'], 年独火: ['独火'], '金神（天金神）': ['金神'],
  四利太阳: ['太阳'], 四利太阴: ['太阴'], 四利龙德: ['龙德'], 四利福德: ['福德'], 一白: ['紫白'], 六白: ['紫白'], 八白: ['紫白'], 九紫: ['紫白'],
  飞天官符: ['天官符'], 飞地官符: ['地官符'], '小月建（小儿煞）': ['小月建'], '飞大煞（月打头火）': ['飞大煞'], 月劫煞: ['劫煞'], 月灾煞: ['灾煞'], '戊己煞（都天）': [], 年天喜: [],
};
/** 一栏二十五格：页面和年表逐格比；返回 [没法解释的, 年表印误已记的]。 */
function diff(tag: string, y: Year, _m: number, want: Want, got: Record<string, string[]>): [string[], string[]] {
  const bad: string[] = [], noted: string[] = [];
  const to = (s: string, n: string, say: string) => ((NOTE_KEY[n] ?? [n]).some((k) => y.print_notes.some((t) => t.includes(k))) ? noted : bad).push(`${tag} ${s}：${say}「${n}」`);
  for (const s of [...SH24, '中']) {
    const g = new Set(got[s]);
    for (const n of want[s].keys()) if (!g.has(n)) to(s, n, '年表有、页面没有');
    for (const n of g) if (!want[s].has(n)) to(s, n, '页面有、年表没有');
  }
  return [bad, noted];
}

/** 「各书说法不一样的地方」：别的书这一年（这个月）的格和《协纪》年表的格不一样的，才该列。键：书|名|他书所在|协纪所在。 */
const stripName = (n: string) => n.replace(/(?:煞方)?（[^）]*）$/, '');
const XJ = new Map([...OTHER, ...OTHER_M].map(([book, name, xj]) => [`${book}|${stripName(name)}`, xj]));
function otherWant(y: Year, m: number): Set<string> {
  const gz = y.year, x = y.xiong_text, all = x['开山立向修方凶'];
  const flat: Record<string, string> = { ...all, ...x['开山凶'], ...x['立向凶'], ...x['修方凶'], 奏书: y.ji_text.奏书, 博士: y.ji_text.博士, 戊己煞: WUJI[gz[0]], 天金神: TIANJIN[gz[0]] };
  [...all.三煞].forEach((c, i) => (flat[['劫煞', '灾煞', '岁煞'][i]] = c));
  [flat.伏兵, flat.大祸] = all.坐煞向煞.split(' ')[0];
  const norm = (v: string, xj: string) => shans(['戊己煞', '天金神', '金神'].includes(xj) ? [...v].filter((c) => ZHI12.includes(c)).join('') : xj === '浮天空亡' ? v.slice(-1) : v).sort().join('');
  const want = new Set<string>();
  for (const [book, name, xj, by] of OTHER) {
    const v = by[gz[1]] ?? by[gz[0]];
    if (v === undefined) continue;
    expect(xj in flat, `年表里没有「${xj}」这一栏`).toBe(true);
    if (norm(v, xj) !== norm(flat[xj], xj)) want.add(`${book}|${stripName(name)}|${norm(v, xj)}|${norm(flat[xj], xj)}`);
  }
  if (m) for (const [book, name, xj, by] of OTHER_M) {
    const a = (by[gz[1]] ?? by[gz[0]])?.[m - 1];
    const raw = y.month_tables[xj]?.[m - 1] ?? '';
    const b = raw.length === 3 ? raw[1] : raw;
    if (a && a !== b) want.add(`${book}|${stripName(name)}|${a}|${b}|月`);
  }
  return want;
}
function otherDiff(tag: string, y: Year, _m: number, want: Set<string>, got: Set<string>): [string[], string[]] {
  const bad: string[] = [], noted: string[] = [];
  const to = (k: string, say: string) => {
    const [book, name] = k.split('|');
    const xj = XJ.get(`${book}|${name}`) ?? name;
    const keys = [xj, ...(NOTE_KEY[xj] ?? []), ...(/^[劫灾岁]煞$/.test(xj) ? ['三煞'] : [])];
    (keys.some((q) => y.print_notes.some((t) => t.includes(q))) ? noted : bad).push(`${tag} ${say}：${k}`);
  };
  for (const k of want) if (!got.has(k)) to(k, '数据不同、页面没列');
  for (const k of got) if (!want.has(k)) to(k, '页面列了、数据对不上');
  return [bad, noted];
}

const stubApi = () => vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
  const url = new URL(u, 'http://x');
  const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
  return new Response(JSON.stringify(a.body), { status: a.status });
}));
const more = (title: string) => [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')!.textContent!.includes(title));
beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00'));
  stubApi();
});
afterEach(() => (cleanup(), vi.unstubAllGlobals(), vi.useRealTimers()));

describe('修房动土方位：二十四个细方位总表、各书说法不一样的地方', () => {
  const cellNames = (td: Element) => { return td.textContent!.trim() === '无' ? [] : [...td.children].map((x) => x.textContent!).flatMap((g) => g.slice(g.indexOf('：') + 1).split('、')); /* 一等一行（原来用「；」连成一段） */ };
  /** 页面上的地方话 → 山或宫：「午山（南）、未山（西南）」→ 午未；「北（坎宫，壬子癸三山）」→ 坎；「中宫（屋子正中）」→ 中。 */
  const place = (t: string): [string, boolean] => (/宫/.test(t) ? [/（(.)宫，/.exec(t)?.[1] ?? '中', true] : [[...t.matchAll(/(.)山（/g)].map((x) => x[1]).sort().join(''), false]);
  const page = (yr: number, m: number) => {
    cleanup();
    localStorage.clear();
    render(<Tools id="xiufang" />);
    fireEvent.change(screen.getByLabelText('哪一年'), { target: { value: String(yr) } });
    fireEvent.change(screen.getByLabelText(/^哪个月/), { target: { value: String(m) } });
    fireEvent.change(screen.getByRole('combobox', { name: /^要动工的方位/ }), { target: { value: '午' } });
    fireEvent.click(screen.getByRole('button', { name: '看方位' }));
    const nian: Record<string, string[]> = {}, yue: Record<string, string[]> = {};
    for (const tr of more(`${yr}年二十四个细方位总表`)!.querySelectorAll('tbody tr')) {
      const td = tr.querySelectorAll('td');
      const s = td[0].textContent === '中宫' ? '中' : td[0].textContent!.at(-2)!;
      nian[s] = cellNames(td[1]);
      yue[s] = cellNames(td[2]);
    }
    const other = new Set<string>();
    for (const el of more('各书说法不一样的地方')?.querySelectorAll('p, li') ?? []) {
      const x = /^((?:《[^》]+》)+)：(.+?)在(.+?)；《协纪辨方书》推?在(.+?)。/.exec(el.textContent!);
      if (!x) continue;
      const [a, isGong] = place(x[3]);
      for (const book of x[1].match(/《[^》]+》/g)!) other.add(`${book}|${x[2]}|${a}|${place(x[4])[0]}${isGong ? '|月' : ''}`);
    }
    return { nian, yue, other };
  };

  it('六十年各画一页（每年换一个月）：「某年」「本月」两栏逐格和年表相同，各书不同的说法逐条和各书的表相同', () => {
    const bad: string[] = [], noted: string[] = [];
    let cells = 0, lines = 0;
    (NB.years as Year[]).forEach((y, i) => {
      const yr = 1984 + i, m = (i % 12) + 1;
      expect(JIAZI[(yr - 4) % 60]).toBe(y.year);
      const p = page(yr, m);
      expect(Object.keys(p.nian).length).toBe(25);
      cells += 50;
      lines += p.other.size;
      for (const [b, n] of [diff(`${y.year}年`, y, 0, nianWant(y), p.nian), diff(`${y.year}年${m}月`, y, m, yueWant(y, m), p.yue), otherDiff(`${y.year}年${m}月`, y, m, otherWant(y, m), p.other)]) (bad.push(...b), noted.push(...n));
    });
    expect(bad).toEqual([]);
    expect([cells, lines, noted.length]).toEqual(PAGE_COUNTS);
  }, 240000);

  it('六十年、每年十二个月全过一遍（页面用的同一份数据，不画页面）：15000 格月神、各书说法不一样的地方', () => {
    const bad: string[] = [], noted: string[] = [];
    let lines = 0;
    (NB.years as Year[]).forEach((y, i) => {
      for (let m = 1; m <= 12; m++) {
        const r = xiufang(1984 + i, '午', { m });
        const got = Object.fromEntries([...r.rows.flatMap((row) => row.shans.map((s) => [s.shan, s.items] as const)), ['中', r.zhong] as const].map(([s, items]) => [s, items.filter((it) => it.yue).map((it) => it.name.replace('（月紫白）', ''))]));
        const other = new Set(r.other.map((o) => `${o.book}|${stripName(o.name)}|${o.theirs}|${o.ours}${o.yue ? '|月' : ''}`));
        lines += other.size;
        for (const [b, n] of [diff(`${y.year}年${m}月`, y, m, yueWant(y, m), got), otherDiff(`${y.year}年${m}月`, y, m, otherWant(y, m), other)]) (bad.push(...b), noted.push(...n));
      }
    });
    expect(bad).toEqual([]);
    expect([lines, noted.length]).toEqual(DATA_COUNTS);
  });

  it('各书的表（xiufangData.ts）就是脚本从 docs/sources/data 现生成的那一份，没手改、没过期', async () => {
    const { out } = await import('../scripts/build-xiufang');
    expect(readFileSync(path.resolve(__dirname, '../src/domain/xiufangData.ts'), 'utf8').replace(/\r\n/g, '\n')).toBe(out);
  });
});

describe('哪年哪月动工：吉星凶星细目、《永吉通书》逐年逐月的说法', () => {
  const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  /** 《永吉通书》卷八各卦月家定局：表头自注○吉、●凶。 */
  const GOOD = ['尊星', '帝星', '活催官', '活天赦', '飞天赦', '壬水德', '癸水德', '一白', '六白', '八白', '九紫', '飞解神'];
  const BAD = ['丙火', '丁火', '天官符', '地官符', '打头火', '小儿煞', '大月建'];
  type Gua = { title: string; cols: string[]; notes: string[]; rows: Record<string, Record<string, string[]>> };
  const has = (cell: string, m: number) => cell !== '-' && cell.split(',').map(Number).includes(m);
  /** 某卦、某年、某月，表里哪些星到坐山、到向首：一格一格读原表（年干表、年支表、续表、表注里的大月建）。 */
  function rawStars(gua: string, gz: string, m: number) {
    const good = new Set<string>(), bad = new Set<string>();
    const add = (star: string, at: string) => {
      expect([...GOOD, ...BAD], `表头里没见过的星「${star}」`).toContain(star);
      (GOOD.includes(star) ? good : bad).add(`${star}到${at === '山' ? '坐山' : '向首'}`);
    };
    for (const g of (YJ.gua as Gua[]).filter((x) => x.title[0] === gua)) {
      const heads = [g.cols[0], ...g.notes.filter((n) => /表续/.test(n)).map((n) => n.slice(n.indexOf('：') + 1))].map((h) => h.split(/[；（]/)[0].split('/'));
      Object.values(g.rows).forEach((rows, bi) => {
        const row = rows[gz[0]] ?? rows[gz[1]];
        expect(row.length).toBe(heads[bi].length);
        row.forEach((cell, ci) => { if (has(cell, m)) add(heads[bi][ci].slice(0, -1).replace(/[坎离艮坤巽乾兑震]$/, ''), heads[bi][ci].at(-1)!); });
      });
      // 大月建在表注里，按年干（坎卦表注印作「七月建」）
      for (const n of g.notes.filter((t) => /[大七]月建/.test(t))) for (const x of n.matchAll(/([甲乙丙丁戊己庚辛壬癸]+)年\s*山([\d,]+)\s*向([\d,]+)/g)) if (x[1].includes(gz[0])) {
        if (has(x[2], m)) add('大月建', '山');
        if (has(x[3], m)) add('大月建', '向');
      }
    }
    return { good: [...good].sort(), bad: [...bad].sort() };
  }

  it('月家吉凶星：七卦、六十年、十二个月，每一格都和原表相同（震卦原书没有）', () => {
    let n = 0;
    for (const s of '子艮卯巽午坤酉乾') for (const gz of JIAZI) for (let m = 1; m <= 12; m++) {
      const want = rawStars(guaOf(s), gz, m), got = guaStars(s, gz, m);
      n += want.good.length + want.bad.length;
      expect([[...got.good].sort(), [...got.bad].sort()], `${s}山 ${gz}年 ${m}月`).toEqual([want.good, want.bad]);
    }
    expect(rawStars('震', '甲子', 1)).toEqual({ good: [], bad: [] });
    expect(n).toBeGreaterThan(7 * 60 * 12); // 平均每个月不止一颗星，表确实读进来了
  });

  type Shan = { shan: string; years: Record<string, { grade: string | null; sha: string[] }>; shuzao: Record<string, Record<string, string>>; anzang: Record<string, Record<string, string>> };
  it('逐月竖造日子：二十四山（连兼向）每一格，页面那句只加标点，不多字不少字', () => {
    // 不成干支的字（两个字都是干支字、不在六十甲子里）全表只有这三格四处，都核过图：不当日子列，照实说（D-0047 第三轮 3）
    const ODD: Record<string, string> = {
      艮兼丑未2: '丁丑、癸丑、丁未、辛未、癸未、辛亥；原表这一格还印了「丑亥」，不成干支，不列',
      未10: '辛未、乙未、丁未，上吉；辛酉、乙酉、丁酉，次吉；原表这一格还印了「巳酉」，不成干支，疑为「己酉」，不列', // 只这一格有把握是己、巳混排，写「疑为」（D-0047 第 49 条）
      乾兼亥巳3: '甲子、丙子、戊子、壬子、甲申、丙申、己巳、癸巳；原表这一格还印了「己壬」「己申」，不成干支，不列',
    };
    let n = 0, odd = 0, blank = 0;
    for (const s of YJ.shan as Shan[]) for (const [k, mm] of Object.entries(s.shuzao)) for (const [m, raw] of Object.entries(mm)) {
      if (raw === '-') continue;
      n++;
      const c = unmark(raw), t = yongjiSay(c), tag = `${s.shan}山${k} ${m}月「${raw}」→「${t}」`;
      if (/^无/.test(c)) expect(t, tag).toBe('没有好日子');
      else if (/犯|冲|煞/.test(c)) expect(t, tag).toBe(`写「${c}」，不列日子`);
      else if (c === '（无）') { blank++; expect(`${s.shan}${k}${m}`, tag).toBe('戌2'); expect(t, tag).toBe('原表这一格只印了凶的记号，没印字，不列日子；同山安葬表同月作「犯坐三煞凶」'); expect(s.anzang[k][m], tag).toBe('犯坐三煞凶'); }
      else if (ODD[`${s.shan}${k}${m}`]) { odd++; expect(t, tag).toBe(ODD[`${s.shan}${k}${m}`]); }
      else {
        for (const x of c.split(/\s+/)) { const y = x.replace(/(俱?上?吉|俱?次[吉之]?)$/, ''); expect(/^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]{2}$/.test(y) && !JIAZI.includes(y), `${tag}：${y} 不成干支，要记进 ODD`).toBe(false); }
        expect(t.replace(/[、；，]|另/g, ''), tag).toBe(c.replace(/\s+/g, ''));
        expect(t, tag).not.toMatch(/[、；，]{2}|、外|外、|^[、；，]|[、；，]$|、[吉次]/);
      }
    }
    expect(n).toBeGreaterThan(24 * 11);
    expect([odd, blank]).toEqual([3, 1]); // 不成干支的三格；只印凶记没印字的一格（戌山二月）
    // 书上的写法照录，只分开：「吉」「次」是前面那一串的，「外」是另外
    expect(yongjiSay('丁丑 己丑 癸丑 乙丑吉 外 己未 丁未 癸未 癸亥')).toBe('丁丑、己丑、癸丑、乙丑，吉；另外己未、丁未、癸未、癸亥');
    expect(yongjiSay('甲辰 丙辰吉 寅 亥 未日次')).toBe('甲辰、丙辰，吉；寅、亥、未日，次');
    expect(yongjiSay('甲午 丙午 戊午 庚午 外 乙酉 己酉 丁酉')).toBe('甲午、丙午、戊午、庚午；另外乙酉、己酉、丁酉');
    expect(yongjiSay('三煞')).toBe('写「三煞」，不列日子'); // 原来显示成「五月：三煞。」
  });

  /** 八节三奇原表（卷四）：某年某节某奇在哪一宫；原表印误的三格、缺的两年回 undefined（页面照推法）。 */
  const SQ = (data('B078-j04-05').tables as { id: string; rows: string[][] }[]).find((t) => t.id === 'j04-bajie-sanqi')!.rows;
  const JIE = ['冬至', '立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬'];
  const MISPRINT = new Set(['乙丑|乙|立冬', '己亥|丙|冬至', '乙亥|丁|立夏']);
  const rawQi = (gz: string, qi: string, jie: string) => { const r = SQ.find((x) => x[2].split(' ').includes(gz) && x[3] === qi); return !r || MISPRINT.has(`${r[2].split(' ')[0]}|${qi}|${jie}`) ? undefined : r[4 + JIE.indexOf(jie)]; };
  /** 每个节气月归哪一节；卯午酉子月中间交春分、夏至、秋分、冬至，前后两节。 */
  const JIE_OF: string[][] = [[], ['立春'], ['立春', '春分'], ['春分'], ['立夏'], ['立夏', '夏至'], ['夏至'], ['立秋'], ['立秋', '秋分'], ['秋分'], ['立冬'], ['立冬', '冬至'], ['冬至']];

  it.each([['子', 2027, ''], ['艮', 2030, ''], ['艮', 2052, '兼寅申'], ['卯', 2033, ''], ['巽', 2036, ''], ['午', 2039, ''], ['坤', 2043, ''], ['酉', 2046, ''], ['乾', 2049, '']] as const)('坐%s山 %i 年起三年（%s）：页面两个展开逐格和原表相同', async (shan, year, jian) => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', shan }] }));
    render(<Tools id="donggong" />);
    fireEvent.change(screen.getByLabelText('从哪一年看起'), { target: { value: String(year) } });
    if (jian) fireEvent.change(screen.getByLabelText(/^门有没有偏一点/), { target: { value: jian } });
    fireEvent.click(screen.getByRole('button', { name: '看年月' }));
    await waitFor(() => expect(more('《永吉通书》逐年逐月的说法')).toBeTruthy(), { timeout: 60000 });
    const raw = (YJ.shan as Shan[]).find((s) => s.shan === shan)!;
    const shuzao = raw.shuzao[jian] ?? Object.values(raw.shuzao)[0];
    const xiang = SH24[(SH24.indexOf(shan) + 12) % 24];

    // 《永吉通书》逐年逐月的说法
    const yj = [...more('《永吉通书》逐年逐月的说法')!.querySelectorAll('.dj-more2-body > div')];
    expect(yj.length).toBe(3);
    yj.forEach((div, k) => {
      const gz = JIAZI[(year + k - 4) % 60], yr = raw.years[gz], h = div.querySelector('h4')!.textContent!;
      const sha = yr.sha.map((x) => unmark(x).replace(/剋/g, '克')).join('、');
      expect(h, `${shan}山 ${gz}年`).toBe(`${year + k}年${yr.grade ? `：书上标「${yr.grade}」` : '：书上没标利、不利'}${sha ? `${yr.grade && yr.grade !== '不利' ? '，但也列了' : '，列了'}${sha}` : ''}`);
      const li = [...div.querySelectorAll('li')].map((x) => x.textContent!);
      for (let m = 1; m <= 12; m++) {
        const cell = shuzao[String(m)], mine = li.filter((t) => t.startsWith(MON[m - 1])), tag = `${shan}山 ${gz}年 ${MON[m - 1]}「${cell}」→「${mine.join('｜')}」`;
        if (!cell || cell === '-') { expect(mine, tag).toEqual([]); continue; }
        expect(mine.length, tag).toBe(1);
        const body = mine[0].slice(mine[0].indexOf('：') + 1, -1), c = unmark(cell);
        if (/^无/.test(c)) expect(body, tag).toBe('没有好日子');
        else if (/犯|冲|煞/.test(c)) expect(body, tag).toBe(`写「${c}」，不列日子`);
        else if (c === '（无）') expect(body, tag).toBe(yongjiSay(c));
        else {
          // 不成干支的字（艮兼丑未二月「丑亥」等）：不在日子那一串里，句末照实说
          const bad = c.split(/\s+/).map((x) => x.replace(/(俱?上?吉|俱?次[吉之]?)$/, '')).filter((x) => /^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]{2}$/.test(x) && !JIAZI.includes(x));
          if (!bad.length) expect(body.replace(/[、；，]|另/g, ''), tag).toBe(c.replace(/\s+/g, ''));
          else {
            const [days, tail] = body.split('；原表这一格还印了');
            expect(tail, tag).toBe(`${bad.map((x) => `「${x}」`).join('')}，不成干支${bad.join() === '巳酉' ? '，疑为「己酉」' : ''}，不列`);
            for (const x of bad) expect(days, tag).not.toContain(x);
          }
        }
      }
      expect(li.length, `${shan}山 ${gz}年 多出来的行`).toBe(Object.values(shuzao).filter((c) => c && c !== '-').length);
    });

    // 吉星凶星细目：每个月的《永吉通书》月家吉星、凶星，八节三奇
    const years = [...more('吉星凶星细目')!.querySelectorAll('.dg-detail > div')];
    expect(years.length).toBe(3);
    let months = 0;
    years.forEach((div, k) => {
      const gz = JIAZI[(year + k - 4) % 60];
      for (const md of div.querySelectorAll(':scope > div:not(.dg-part)')) {
        const h = md.querySelector('h4')!.textContent!, m = MON.findIndex((x) => h.startsWith(`${year + k}年${x}`)) + 1;
        expect(m, h).toBeGreaterThan(0);
        months++;
        const part: Record<string, string[]> = {};
        let cur = '';
        for (const el of md.querySelector('.dg-part')!.children) if (el.tagName === 'P') cur = el.textContent!; else part[cur] = [...el.querySelectorAll('li')].map((x) => x.textContent!);
        const stars = (list: string[] = [], head: string) => list.filter((t) => t.startsWith(head)).flatMap((t) => t.slice(head.length).split('、')).sort();
        const want = rawStars(guaOf(shan), gz, m), tag = `${shan}山 ${gz}年 ${MON[m - 1]}`;
        expect(stars(part['书上说好的：'], '《永吉通书》月家吉星：'), tag).toEqual(want.good);
        expect(stars(part['也提到的凶星：'], '《永吉通书》月家凶星：'), tag).toEqual(want.bad);
        // 三奇：子月分成冬至前、冬至起两段写的，各只管一节；合在一段的写「某节前：」「某节起：」
        const segs = /冬至前/.test(h) ? ['立冬'] : /冬至起/.test(h) ? ['冬至'] : JIE_OF[m];
        const cells = segs.map((j) => [...'乙丙丁'].map((q) => [q, rawQi(gz, q, j)] as const));
        if (cells.flat().some(([, g]) => g === undefined)) continue; // 原表误印的三格、缺的两年
        const wantQi = cells.map((qs, i) => {
          const hit = qs.flatMap(([q, g]) => [g === guaOf(shan) ? `${q}奇到坐山` : '', g === guaOf(xiang) ? `${q}奇到向首` : '']).filter(Boolean);
          return hit.length ? `${segs.length < 2 ? '' : i === 0 ? `${segs[1]}前：` : `${segs[1]}起：`}${hit.join('、')}` : '';
        }).filter(Boolean);
        expect((part['书上说好的：'] ?? []).filter((t) => t.includes('奇到')).map((t) => t.replace(/（八节三奇.*$/, '')), tag).toEqual(wantQi);
      }
    });
    expect(months).toBeGreaterThanOrEqual(36);
  }, 120000);
});

// 数出来的：画了多少格、列了多少条不同说法、其中年表印误已记（照推法）的有多少处。数据或页面变了，这几个数会跟着变，变了要看清原因再改。
const PAGE_COUNTS = [3000, 458, 365];
const DATA_COUNTS = [5496, 4119];
