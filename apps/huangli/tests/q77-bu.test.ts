/**
 * D-0028 Q77（《铅弹子》各条全部只提醒）补落三样（2026-12-15 全面检查）：金神七煞（月、日）、病符、本命座。
 * 只进「坐山另有……：只提醒」，不改等级。对照：金神按五虎遁在测试里另推一遍；本命座用书中例子（庚午命，甲子年太岁入中庚午到坤）。
 */
import { describe, expect, it } from 'vitest';
import { xiangzhuOf } from '../server/xiangzhu';
import { dayFacts } from '../server/yuxiaji';
import { daoShan, GONG } from '../src/domain/diaogong';
import { plainXz } from '../src/domain/plain';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const SHAN_ZHI: Record<string, string> = { 壬: '亥', 子: '子', 癸: '子', 丑: '丑', 艮: '寅', 寅: '寅', 甲: '寅', 卯: '卯', 乙: '辰', 辰: '辰', 巽: '巳', 巳: '巳', 丙: '巳', 午: '午', 丁: '未', 未: '未', 坤: '申', 申: '申', 庚: '申', 酉: '酉', 辛: '戌', 戌: '戌', 乾: '亥', 亥: '亥' };
/** 五虎遁：某干起正月（寅）的月干，庚、辛两月所临之支 */
const jinshen = (g: string) => { const start = [2, 4, 6, 8, 0][GAN.indexOf(g) % 5]; return [...Array(12)].map((_, i) => [GAN[(start + i) % 10], ZHI[(2 + i) % 12]]).filter(([x]) => x === '庚' || x === '辛').map(([, z]) => z); };
const notes = (d: string, ev: 'xiuzao' | 'anzang', zhu: { shan: string; gz?: string; wang?: string }) => xiangzhuOf(d, ev, dayFacts(d), zhu).notes.join('；');

describe('《铅弹子》卷七补落（只提醒）', () => {
  it('书例：庚午命，甲子年太岁入中庚午到坤；三月戊辰入中庚午到兑（酉山）', () => {
    expect(daoShan('甲子', '坤')).toBe('庚午');
    expect(daoShan('戊辰', '酉')).toBe('庚午');
  });
  it('2027 年竖造：金神七煞、病符按坐山逐日核对（五虎遁另推）', () => {
    let jin = 0, bing = 0;
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      const f = dayFacts(d);
      for (const shan of ['子', '午', '卯', '酉', '乾', '坤']) {
        const sz = SHAN_ZHI[shan];
        const n = notes(d, 'xiuzao', { shan });
        const wantJin = [f.monthGanzhi[0], f.gan].some((g) => jinshen(g).includes(sz));
        const wantBing = ZHI[(ZHI.indexOf(f.yearZhi) + 11) % 12] === sz;
        expect(n.includes('金神七煞（月、日）'), `${d} ${shan} 金神`).toBe(wantJin);
        expect(n.includes('病符'), `${d} ${shan} 病符`).toBe(wantBing);
        jin += +wantJin; bing += +wantBing;
      }
    }
    expect(jin).toBeGreaterThan(100);
    expect(bing).toBeGreaterThan(100);
  });
  it('本命座：竖造填了事主生年才看；年、月、日哪一柱吊到坐山就写哪一柱；安葬不看', () => {
    let hit = 0;
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      const f = dayFacts(d);
      const at = [daoShan(f.yearGanzhi, '坤') === '庚午' && '年', daoShan(f.monthGanzhi, '坤') === '庚午' && '月', daoShan(f.ganzhi, '坤') === '庚午' && '日'].filter(Boolean);
      const n = notes(d, 'xiuzao', { shan: '坤', gz: '庚午' });
      expect(n.includes(`本命座（${at.join('、')}）`), d).toBe(at.length > 0);
      if (at.length) { hit += 1; expect(notes(d, 'xiuzao', { shan: '坤' })).not.toContain('本命座'); expect(notes(d, 'anzang', { shan: '坤', gz: '庚午', wang: '庚午' })).not.toContain('本命座'); }
    }
    expect(hit).toBeGreaterThan(0);
  });
  it('白话：括号里的顿号不拆；只提醒', () => {
    expect(plainXz('坐山另有金神七煞（月、日）、病符、本命座（日）：只提醒', false, false)).toMatch(/「金神七煞（月、日）」「病符」「本命座（日）」.*只提醒/);
  });
  it('不改等级：三样只进 notes，不进 veto、minor（全年、六个坐山、竖造与安葬）', () => {
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      for (const shan of ['子', '午', '卯', '酉', '乾', '坤']) for (const ev of ['xiuzao', 'anzang'] as const) {
        const x = xiangzhuOf(d, ev, dayFacts(d), { shan, gz: '庚午', wang: '庚午' });
        expect([...x.veto, ...x.minor].join('；'), `${d} ${shan} ${ev}`).not.toMatch(/金神七煞|病符|本命座/);
      }
    }
  });
});
