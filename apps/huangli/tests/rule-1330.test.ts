/**
 * 规则集 1.33.0（D-0030，R-YXJ-1W0-001～003）：
 * 1.《永吉通书》卷八「天星地曜」并入坐山忌日降一等（竖造、新安葬填了坐山）；
 * 2.《铅弹子》分三层（本命座日柱降一等见 q77-bu.test.ts）；
 * 3. 紫白年、月星到坐山生旺排前、煞退排后（月白为准）。
 * 对照数据取录入的 JSON（永吉卷八照录、铅弹子紫白九局照录），不取代码里的表。
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { RULESET } from '../src/domain/almanacShared';
import { xiangzhuOf } from '../server/xiangzhu';
import { dayFacts } from '../server/yuxiaji';

const JIAZI = [...Array(60)].map((_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
const WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水', 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土', 乾: '金', 坤: '土', 艮: '土', 巽: '木' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const days2027 = [...Array(365)].map((_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

it('规则集版本 1.33.0 起（1.34.0 见 rule-1340.test.ts）', () => expect(RULESET.version >= '1.33.0').toBe(true));

describe('R-YXJ-1W0-001 天星地曜（《永吉通书》卷八各山避忌）', () => {
  const book = JSON.parse(readFileSync(resolve('server/data/B078-24shan.json'), 'utf8')).shan as { shan: string; text: string[] }[];
  /** 推法：日柱干支同五行，且克坐山正五行。 */
  const rule = (shan: string) => JIAZI.filter((gz) => WX[gz[0]] === WX[gz[1]] && KE[WX[gz[0]]] === WX[shan]);
  const listed = (shan: string) => {
    const t = book.find((x) => x.shan === shan)!.text.join('；');
    return /天(?:星地|地凶|地星)曜忌([^；]*)/.exec(t)![1];
  };
  it('二十四山：22 山照录与推法逐字相合；甲山「庚甲辛」、亥山「壬辰」是原书印误', () => {
    expect(book.length).toBe(24);
    for (const { shan } of book) {
      const got = listed(shan);
      if (shan === '甲') { expect(got).toBe('庚甲辛'); continue; }
      if (shan === '亥') { expect(got.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g)).toEqual(['壬辰', '戊戌', '己丑', '己未']); continue; }
      expect(new Set(got.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g)), shan).toEqual(new Set(rule(shan)));
    }
  });
  it('竖造、新安葬填了坐山：天星地曜日进「坐山忌日」降一等（2027 全年、24 山）', () => {
    let hit = 0;
    for (const d of days2027) {
      const f = dayFacts(d);
      for (const { shan } of book) for (const ev of ['xiuzao', 'anzang'] as const) {
        const want = rule(shan).includes(f.ganzhi);
        const x = xiangzhuOf(d, ev, f, ev === 'anzang' ? { fen: shan } : { shan });
        const m = x.minor.find((w) => w.startsWith('坐山忌日'));
        expect(!!m?.includes('天星地曜'), `${d} ${shan} ${ev}`).toBe(want);
        hit += +want;
      }
    }
    expect(hit).toBeGreaterThan(500);
  });
  it('搬家（不动工）不看', () => {
    const d = days2027.find((x) => dayFacts(x).ganzhi === '戊辰')!;
    expect(JSON.stringify(xiangzhuOf(d, 'banjia', dayFacts(d), { shan: '子' }))).not.toContain('天星地曜');
  });
});

describe('R-YXJ-1W0-003 紫白到坐山（《铅弹子》九局，月白为准）', () => {
  const zb = JSON.parse(readFileSync(resolve('../../docs/sources/data/B091-p196-p232-zaoming.json'), 'utf8')).zibai_siju;
  const NAME = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
  const HOME: Record<string, string> = { 一白: '坎', 二黑: '坤', 三碧: '震', 四绿: '巽', 六白: '乾', 七赤: '兑', 八白: '艮', 九紫: '离' };
  const ROWS = ['坎', '离', '震巽', '乾兑', '坤艮'];
  const GONG: Record<string, string> = { 子: '坎', 午: '离', 卯: '震', 酉: '兑', 乾: '乾', 坤: '坤', 艮: '艮', 巽: '巽' };
  /** 书的年表：中宫星 c 时，到宫 g 的星和它的生旺退死煞（grid_calc 逐格与书合）。 */
  const cell = (c: string, g: string): [string, number] => {
    const s = zb.stars[c].flight[g] as string;
    if (s === '五黄') return [s, -1];
    if (c !== '五黄' && HOME[c] === g) return [s, -9]; // 暗建
    const q = zb.stars[c].grid_calc[s][ROWS.findIndex((r) => r.includes(g))] as string;
    return [`${s}${q}气`, q === '生' || q === '旺' ? 1 : q === '退' || q === '煞' ? -1 : 0];
  };
  /** 值月：子午卯酉年正月八白、辰戌丑未年五黄、寅申巳亥年二黑，逐月逆行（书九局值月）。 */
  const monthStar = (yz: string, no: number) => NAME[(((('子午卯酉'.includes(yz) ? 8 : '辰戌丑未'.includes(yz) ? 5 : 2) - no) % 9) + 9) % 9];
  it('值月推法与书九局所列相合（书误两处除外）', () => {
    for (const c of NAME) for (const [grp, ms] of Object.entries(zb.stars[c].zhiyue as Record<string, number[]>))
      for (const m of ms) expect(monthStar(grp[0], m), `${c} ${grp} ${m}`).toBe(c);
  });
  it('2027 全年、八个坐山：生旺排前、煞退排后；本月为准，本月死气或年家五黄暗建才看今年', () => {
    let front = 0, back = 0;
    for (const d of days2027) {
      const f = dayFacts(d);
      const ycNow = f.yearZhi === '午' ? '一白' : '九紫'; // 下元甲子七赤逆行：2026 丙午一白，2027 丁未九紫（立春换年）
      for (const shan of Object.keys(GONG)) for (const ev of ['xiuzao', 'anzang'] as const) {
        const g = GONG[shan];
        const [ys, yv0] = cell(ycNow, g);
        const yv = yv0 === -9 || ys === '五黄' ? (ev === 'anzang' ? -1 : 0) : yv0;
        const mc = monthStar(f.yearZhi, f.monthNo);
        const [, mv0] = cell(mc, g);
        const mv = mv0 === -9 ? -1 : mv0;
        const zv = mv !== 0 ? mv : yv;
        const n = xiangzhuOf(d, ev, f, ev === 'anzang' ? { fen: shan } : { shan }).notes.find((x) => x.startsWith('紫白到坐山')) ?? '';
        if (zv > 0) { expect(n, `${d} ${shan} ${ev}`).toContain('排在前面'); front++; }
        else if (zv < 0) { expect(n, `${d} ${shan} ${ev}`).toContain('排在后面'); back++; }
        else expect(n, `${d} ${shan} ${ev}`).toBe('');
      }
    }
    expect(front).toBeGreaterThan(1000);
    expect(back).toBeGreaterThan(1000);
  });
  it('排前排后算进排序分（rank），不进降等', () => {
    const d = '2027-05-10';
    const x = xiangzhuOf(d, 'xiuzao', dayFacts(d), { shan: '子' });
    expect(x.minor.concat(x.veto).join('')).not.toContain('紫白到坐山');
    expect(typeof (x.rank ?? 0)).toBe('number');
  });
});

describe('白话（家庭版不出「坐山」「吊」「某宫」）', () => {
  it('1.33.0 新加的几句都有白话说法', async () => {
    const { plainXz } = await import('../src/domain/plain');
    const seen = new Set<string>();
    for (const d of days2027.filter((_, i) => i % 2 === 0)) for (const shan of ['子', '坤', '卯', '乾', '午'])
      for (const ev of ['xiuzao', 'anzang'] as const) {
        const x = xiangzhuOf(d, ev, dayFacts(d), ev === 'anzang' ? { fen: shan, wang: '庚午' } : { shan, gz: '庚午' });
        for (const n of [...x.minor, ...x.notes].filter((t) => /^(本命座|紫白到坐山|真禄马贵人到山向|坐山所喜|坐山忌日|坐山另有\S+（《地理正义)/.test(t))) {
          seen.add(n.slice(0, 4));
          expect(plainXz(n), n).not.toMatch(/坐山|吊到|[坎离震巽乾兑艮坤]宫|地理正义/);
        }
      }
    expect([...seen].sort()).toEqual(['本命座（', '坐山另有', '坐山忌日', '坐山所喜', '紫白到坐', '真禄马贵'].sort()); // 1.35.0 真禄马贵人按宫算、年月山向都看，不再少见
    // 书例那天（辛酉命作壬山，2031 年三月壬辰）
    const zl = xiangzhuOf('2031-04-20', 'xiuzao', dayFacts('2031-04-20'), { shan: '壬', gz: '辛酉' }).notes.find((t) => t.startsWith('真禄马贵人到山向'))!;
    expect(plainXz(zl)).toMatch(/^当家人出生年的「真禄」.*这个月飞到房子坐的那一方/);
  });
});
