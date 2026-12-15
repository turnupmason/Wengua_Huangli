/**
 * D-0028 Q77（《铅弹子》各条全部只提醒）补落三样（2026-12-15 全面检查）：金神七煞（月、日）、病符、本命座。
 * 只进「坐山另有……：只提醒」，不改等级。1.33.0（D-0030 第 2 条）起：本命座日柱降一等；金神七煞、病符、本命座年月柱同级排后（只改先后）。对照：金神按五虎遁在测试里另推一遍；本命座用书中例子（庚午命，甲子年太岁入中庚午到坤）。
 */
import { describe, expect, it } from 'vitest';
import { xiangzhuOf, zhenLu } from '../server/xiangzhu';
import { dayFacts } from '../server/yuxiaji';
import { daoShan } from '../src/domain/diaogong';
import { plainXz } from '../src/domain/plain';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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
      const x = xiangzhuOf(d, 'xiuzao', f, { shan: '坤', gz: '庚午' });
      const n = x.notes.join('；');
      // 1.33.0：日柱吊到的降一等（进 minor），只年、月柱的同级排后（进 notes）
      if (at.includes('日')) expect(x.minor.join('；'), d).toContain(`本命座（${f.ganzhi}日吊到坐坤山的正是宅长本命庚午`);
      else expect(n.includes(`本命座（${at.join('、')}）`), d).toBe(at.length > 0);
      if (at.length) { hit += 1; expect(notes(d, 'xiuzao', { shan: '坤' })).not.toContain('本命座'); expect(notes(d, 'anzang', { shan: '坤', gz: '庚午', wang: '庚午' })).not.toContain('本命座'); }
    }
    expect(hit).toBeGreaterThan(0);
  });
  it('白话：括号里的顿号不拆；只提醒（1.33.0 起这三样写「同等的日子排在后面」）', () => {
    expect(plainXz('坐山另有金神七煞（月、日）、病符、本命座（日）：只提醒', false, false)).toMatch(/「金神七煞（月、日）」「病符」「本命座（日）」.*只提醒/);
  });
  it('金神七煞、病符不改等级，同级排后；本命座只竖造日柱降一等（全年、六个坐山、竖造与安葬）', () => {
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      const f = dayFacts(d);
      for (const shan of ['子', '午', '卯', '酉', '乾', '坤']) for (const ev of ['xiuzao', 'anzang'] as const) {
        const x = xiangzhuOf(d, ev, f, { shan, gz: '庚午', wang: '庚午' });
        const hard = [...x.veto, ...x.minor].join('；');
        expect(hard, `${d} ${shan} ${ev}`).not.toMatch(/金神七煞|病符/);
        expect(hard.includes('本命座'), `${d} ${shan} ${ev}`).toBe(ev === 'xiuzao' && daoShan(f.ganzhi, shan) === '庚午');
        if (/金神七煞|病符/.test(x.notes.join('；'))) expect(x.notes.join('；')).toMatch(/（《地理正义铅弹子砂水要诀》）：同等的日子排在后面，等级不变/);
      }
    }
  });
  it('坐山所喜：日柱吊到坐山的干支在本山所喜表里才说（表取录入的 JSON，不取代码里的表）', () => {
    const j = JSON.parse(readFileSync(resolve('../../docs/sources/data/B091-p196-p232-zaoming.json'), 'utf8')).xigan_24shan.mountains as { shan: string; categories: Record<string, string[]> }[];
    const XI = new Map(j.map((m) => [m.shan, new Set(Object.values(m.categories).flat().map((x) => x.slice(0, 2)))]));
    expect(XI.size).toBe(24);
    let hit = 0;
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      const f = dayFacts(d);
      for (const shan of ['壬', '子', '艮', '卯', '巽', '午', '坤', '酉', '乾']) {
        const want = XI.get(shan)!.has(daoShan(f.ganzhi, shan));
        expect(notes(d, 'xiuzao', { shan }).includes('坐山所喜'), `${d} ${shan}`).toBe(want);
        hit += +want;
      }
    }
    expect(hit).toBeGreaterThan(200);
  });
  it('真禄到山（C42）：书表十干真禄；书例辛命作壬山三月壬辰丁酉到坎', () => {
    // 书页 418 表「真禄」栏（癸取岁甲子）
    expect([...'甲乙丙丁戊己庚辛壬癸'].map(zhenLu)).toEqual(['丙寅', '己卯', '癸巳', '丙午', '丁巳', '庚午', '甲申', '丁酉', '辛亥', '甲子']);
    expect(daoShan('壬辰', '壬')).toBe('丁酉');
    const f = dayFacts('2031-04-20');
    expect(f.monthGanzhi).toBe('壬辰');
    expect(notes('2031-04-20', 'xiuzao', { shan: '壬', gz: '辛酉' })).toContain('真禄到山：辛酉年生的事主真禄丁酉，本月（壬辰月）吊到坐壬山');
    expect(notes('2031-03-20', 'xiuzao', { shan: '壬', gz: '辛酉' })).not.toContain('真禄到山');
    expect(notes('2031-04-20', 'xiuzao', { shan: '壬' })).not.toContain('真禄到山');
    expect(notes('2031-04-20', 'anzang', { shan: '壬', gz: '辛酉', wang: '辛酉' })).not.toContain('真禄到山');
  });
});
