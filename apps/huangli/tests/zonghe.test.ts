/** 综合评级与排序（1.13.0 起，docs/decisions/0008-zonghe.md；1.14.0 六票合看，0010-zonghe-liujia.md）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DENG, DENGDI, dengdiOf, zongheOf } from '../server/zonghe';
import { duizhaoOf } from '../server/duizhao';
import { eventMonth, leafOf } from '../server/almanac';
import { dayFacts, judge } from '../server/yuxiaji';
import { compareZonghe, isGood, TIERS } from '../src/domain/almanacShared';

const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));
const ZHI = '子丑寅卯辰巳午未申酉戌亥';

it('等第表逐格与协纪卷十（B007-p350-384.json）一致', () => {
  const t = JSON.parse(readFileSync(resolve('../../docs/sources/data/B007-p350-384.json'), 'utf8')).dengdi_table;
  const mon = Array.from({ length: 12 }, (_, i) => ZHI[(i + 2) % 12]);
  expect(Object.keys(DENGDI).sort()).toEqual(Object.keys(t.rows).sort());
  for (const [k, cols] of Object.entries(t.rows as Record<string, string[][][]>)) {
    const g: string[] = Array(12).fill('');
    cols.forEach((col, i) =>
      col.forEach(([grp]) => {
        // 原表「辰戌丑半月[?丑未]」为「辰戌丑未月」之误（见数据 notes）。
        const s = grp.replace('辰戌丑半月[?丑未]', '辰戌丑未月').replace(/\[.*?\]/g, '');
        mon.forEach((z, mi) => {
          if (s.replace(/月/g, '').includes(z)) {
            expect(g[mi], `${k} ${z}月重复`).toBe('');
            g[mi] = t.cols[i];
          }
        });
      }),
    );
    expect(DENGDI[k], k).toEqual(g);
  }
});

it('等第：多项并见取最重', () => {
  // 卯月（2）：灾煞「下下」、劫煞「中次」并见取下下。
  expect(dengdiOf(2, '成', ['劫煞', '灾煞'])).toEqual({ grade: '下下', by: ['灾煞'] });
  expect(dengdiOf(2, '成', [])).toEqual({ grade: null, by: [] });
  expect(DENG.indexOf(dengdiOf(1, '平', []).grade!)).toBe(DENG.indexOf('中次'));
});

it('等级规则：上吉须无书言忌、玉匣记可用且至少三家言宜；婚嫁冲刑新人者不高于凶；诸事不宜为大凶', () => {
  let buyiSeen = 0;
  for (const d of days(2027))
    for (const ev of ['banjia', 'kaiye', 'anzang', 'jisi'] as const) {
      const lv = judge(ev, d).level;
      const z = zongheOf(d, ev, lv);
      // 1.27.0（D-0023 第 1 点）：祭祀等月忌日十事、日常小事的杨公忌，《玉匣记》那一票按不算月忌、杨公忌看（z.yes 里有玉匣记）
      if (z.tier === '上吉') expect(z.no.length === 0 && (lv !== '忌' || z.yes.includes('玉匣记')) && z.yes.length >= 3, `${ev} ${d}`).toBe(true);
      if (z.tier === '次吉') expect(z.no, `${ev} ${d}`).toEqual([]);
      if (z.no.length > z.yes.length) expect(['凶', '大凶']).toContain(z.tier);
      // 回归 A-03：月忌日（不逢月破）《协纪》只写诸事不宜的，祭祀等卷十所宜十事按卷十不算（duizhao.ts YUEJI_YI）
      if (duizhaoOf(d, ev).books.find((b) => b.id === 'xieji')?.buyi) {
        buyiSeen++;
        expect(z.tier).toBe('大凶');
      }
    }
  expect(buyiSeen).toBeGreaterThan(0);
  // 1.20.0（D-0018）：带生肖时看新人——冲刑新人生肖的日子不高于凶（玉匣记不再一票否决）
  const couple = { bride: '子', groom: '午' };
  for (const mo of ['2027-03', '2027-10']) for (const d of eventMonth(mo, 'jiaqu', couple).days) if (d.zonghe!.why.some((w) => /^这天(冲|刑)新/.test(w))) expect(['凶', '大凶']).toContain(d.zonghe!.tier);
});

it('候选排序：等级在前，同级逐项比较；排出来的次序单调', () => {
  const good = eventMonth('2027-03', 'banjia').days.filter(isGood).sort(compareZonghe);
  expect(good.length).toBeGreaterThan(0);
  for (let i = 1; i < good.length; i++) {
    const [a, b] = [good[i - 1].zonghe!, good[i].zonghe!];
    const t = TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier);
    expect(t).toBeLessThanOrEqual(0);
    if (t === 0) expect(compareZonghe(good[i - 1], good[i])).toBeLessThanOrEqual(0);
  }
});

it('今日页：协纪诸事不宜之日，宜为空、忌写诸事不宜', () => {
  const d = days(2027).find((x) => duizhaoOf(x, undefined, dayFacts(x)).books.find((b) => b.id === 'xieji')?.buyi)!;
  const leaf = leafOf(d);
  expect(leaf.yi).toEqual([]);
  expect(leaf.ji).toContain('诸事不宜');
});

describe('1.14.0 六票合看（D-0010）', () => {
  it('协纪与诹吉合一票：协纪有宜忌时不再记诹吉（宜、忌两边都合）', () => {
    for (const d of ['2026-12-18', '2026-12-31', '2027-03-21']) {
      const z = zongheOf(d, 'chuxing', judge('chuxing', d).level);
      expect(z.yes.concat(z.no).filter((x) => x === '协纪辨方书' || x === '诹吉便览').length, d).toBeLessThanOrEqual(1);
    }
  });
  it('董公、历学会通参与计票', () => {
    const z = zongheOf('2026-12-18', 'chuxing', judge('chuxing', '2026-12-18').level);
    expect(z.yes).toEqual(expect.arrayContaining(['董公选择日要览', '历学会通']));
  });
});
