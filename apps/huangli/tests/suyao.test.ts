/**
 * 推算「宿曜本命宿」：经文推法与简算逐日相合、与 B056 月宿表逐格相合；经文、景风注举例；三九与结交的正反例。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Solar } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { NAMES, WANG, XIU27, dayFor, lunarOf, posOf, relation, sanjiu, specialOf, xiuJian, xiuOf } from '../src/domain/suyao';

const load = (n: string) => readFileSync(path.resolve('../../docs/sources/data', n), 'utf8');
const T2S: Record<string, string> = { 虛: '虚', 婁: '娄', 畢: '毕', 參: '参', 張: '张', 軫: '轸', 榮: '荣', 壞: '坏', 親: '亲', 業: '业' };
const s = (t: string) => [...t].map((c) => T2S[c] ?? c).join('');

describe('宿曜本命宿', () => {
  it('经文推法（望宿前逆后顺）与简算（生日＋13）在 12 个月 × 30 日全相同，且与 B056 月宿表逐格相同', () => {
    const yx = JSON.parse(load('B056-yuexiu.json'));
    for (let m = 1; m <= 12; m++) {
      expect(s(yx.wang_xiu[m])).toBe(WANG[m - 1]);
      for (let d = 1; d <= 30; d++) {
        expect(xiuJian(m, d)).toBe(xiuOf(m, d));
        expect(xiuOf(m, d)).toBe(s(yx.table_by_rule[m][d]));
      }
      expect(xiuOf(m, 1)).toBe(s(yx.first_day_by_rule[m]));
    }
  });
  it('《选择》逐宿表的「为某月望宿」与经文望宿相同', () => {
    const MN = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
    const rows = load('B085-xiuyao-28su.tsv').trim().split('\n').slice(1).map((r) => r.split('\t'));
    for (const r of rows.filter((r) => r[3])) expect(WANG[MN.indexOf(r[3])]).toBe(r[0]);
    expect(rows.filter((r) => r[1] === '是').map((r) => r[0]).join('')).toBe(XIU27);
  });
  it('经文例：二月十七日生是氐宿；景风例：二月五日生是毕宿', () => {
    expect(xiuJian(2, 17)).toBe('氐');
    expect(xiuOf(2, 5)).toBe('毕');
  });
  it('三九：本命毕的一九、二九、三九与景风例逐字相同', () => {
    const ex = JSON.parse(load('B056-tables.json')).sanjiu_P11_P12_P26_P27;
    expect(NAMES).toEqual(ex.names_by_offset.map(s));
    const got = sanjiu('毕').map((p) => p.xiu + p.name);
    expect(got.slice(0, 9).join(' ')).toBe(s(ex.example_P12_P27['一九']));
    expect(got.slice(9, 18).join(' ')).toBe(s(ex.example_P12_P27['二九']));
    expect(got.slice(18).join(' ')).toBe(s(ex.example_P12_P27['三九']));
  });
  it('两人互看：对方在我的第 k 位，我在对方的第 27−k 位（荣对亲、衰对友、安对坏、危对成、业对胎）', () => {
    for (const a of XIU27) for (const b of XIU27) {
      const r = relation(a, b);
      expect((r.bInA.k + r.aInB.k) % 27).toBe(0);
    }
    expect(posOf('毕', '觜').name).toBe('荣');
    expect(posOf('觜', '毕').name).toBe('亲');
    // 毕与觜：荣、亲都是善位，两说都可交
    expect(relation('毕', '觜')).toMatchObject({ jing: true, xuanze: true });
    // 毕与井：井在毕的安、毕在井的坏——经说坏不可交
    expect(relation('毕', '井')).toMatchObject({ jing: false, xuanze: false });
    // 毕与轸（业）、毕与女（胎）：不在善位
    expect(relation('毕', '轸').jing).toBe(false);
  });
  it('某天：2026-12-06（农历十月廿八）宿曜为心宿，黄历值日为星宿，两套不同', () => {
    const d = lunarOf('2026-12-06');
    expect([d.m, d.d, d.xiu, d.xiu28]).toEqual([10, 28, '心', '星']);
    const f = dayFor('心', '2026-12-06');
    expect(f.pos.name).toBe('命');
    expect(f.also).toBe(true);
    expect(dayFor('房', '2026-12-06').pos).toMatchObject({ name: '荣', jiu: '一九' });
    expect(dayFor(XIU27[(XIU27.indexOf('心') + 27 - 18) % 27], '2026-12-06').pos).toMatchObject({ name: '胎', jiu: '三九' });
  });
  it('业宿两卷说法相反都给；卷上没有「荣」', () => {
    const ye = dayFor('心', '2026-12-06'); // 找一个落在业的
    expect(ye.pos.name).toBe('命');
    const b = XIU27[(XIU27.indexOf('心') + 27 - 9) % 27]; // 心在 b 的第 10 位＝业
    const f = dayFor(b, '2026-12-06');
    expect(f.pos.name).toBe('业');
    expect(f.shang).toContain('吉祥');
    expect(f.xia).toContain('不顺');
    expect(dayFor(XIU27[(XIU27.indexOf('心') + 26) % 27], '2026-12-06').pos.name).toBe('荣');
    expect(dayFor(XIU27[(XIU27.indexOf('心') + 26) % 27], '2026-12-06').shang).toBeUndefined();
  });
  it('甘露、金刚峰、罗刹日：七曜与宿相配，各曜不重', () => {
    expect(specialOf(0, '轸')?.name).toBe('甘露日');
    expect(specialOf(1, '心')?.name).toBe('金刚峰日');
    expect(specialOf(6, '柳')?.name).toBe('罗刹日');
    expect(specialOf(0, '角')).toBeUndefined();
    const t = JSON.parse(load('B056-tables.json')).ganlu_jingang_luocha_P15_P27;
    const fix = (c: string) => s(c);
    for (const [k, name] of [['甘露日', '甘露日'], ['金剛峯日', '金刚峰日'], ['羅剎日', '罗刹日']]) {
      [...'日月火水木金土'].forEach((y, w) => expect(specialOf(w, fix(t[k][y]))?.name).toBe(name));
    }
  });
  it('闰月按本月：2023 年闰二月初一按二月初一推', () => {
    const d = lunarOf('2023-03-22');
    expect([d.leap, d.m, d.d, d.xiu]).toEqual([true, 2, 1, xiuOf(2, 1)]);
  });
});

it('照表算的农历、宿、星期，1901–2099 年逐日和历法库一致', () => {
  for (let n = Date.parse('1901-01-01T00:00:00Z'); n < Date.parse('2100-01-01T00:00:00Z'); n += 864e5) {
    const date = new Date(n).toISOString().slice(0, 10), [y, mo, d] = date.split('-').map(Number), s = Solar.fromYmd(y, mo, d), l = s.getLunar(), x = lunarOf(date);
    const jie = l.getJieQi() as string;
    if (JSON.stringify([x.leap ? -x.m : x.m, x.d, x.text, x.week, x.xiu28, x.jie]) !== JSON.stringify([l.getMonth(), l.getDay(), `${l.getMonthInChinese()}月${l.getDayInChinese()}`, s.getWeek(), l.getXiu(), /^(?:立.|.分|清明|.至)$/.test(jie) ? jie : ''])) expect([date, x]).toBe('和历法库一致');
  }
});
