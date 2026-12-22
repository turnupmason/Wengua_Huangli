/**
 * 眼跳耳鸣占：《玉匣记》十二种 × 十二时辰齐全，抽核原句；《臞仙》并列只在同一征兆出现。
 */
import { describe, expect, it } from 'vitest';
import { SIGNS, calmOf, dayRow, plainOf, signLabel, toneOf, zhanyan } from '../src/domain/zhanyan';
import { SHICHEN, YAMING } from '../src/domain/zhanyanData';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';

describe('眼跳耳鸣占', () => {
  it('十二种征兆都有白话名（火逸、衣留书上未释，2026-12-16 按民间通行说法补上）', () => {
    expect(SIGNS.every((x) => x.plain)).toBe(true);
    expect(signLabel('火逸')).toBe('灶火、灯火忽然往外窜');
    expect(signLabel('衣留')).toBe('衣服被东西勾住');
  });
  it('十二种征兆各十二句，共 144 格', () => {
    expect(SIGNS.map((s) => s.key).sort()).toEqual(Object.keys(SHICHEN).sort());
    expect(Object.values(SHICHEN).flat()).toHaveLength(144);
    for (const s of SIGNS) for (const z of ZHI) expect(zhanyan(s.key, z).yxj.length).toBeGreaterThan(3);
  });
  it('抽核原句：面热子时主喜庆得财；釜鸣寅时家宅怪事；心惊戌时贵人至', () => {
    expect(zhanyan('面热', '子').yxj).toBe('主喜庆事，又主得财。');
    expect(zhanyan('釜鸣', '寅').yxj).toContain('家宅凶、怪事');
    expect(zhanyan('心惊', '戌').yxj).toBe('主有贵人即至，大吉。');
    expect(zhanyan('心惊', '戌').heavy).toBe(false);
    expect(zhanyan('肉颤', '辰').heavy).toBe(true);
  });
  it('眼跳、耳鸣分左右；形近错字已改（丑时「在」作左、亥时「有」作右）', () => {
    expect(zhanyan('眼跳', '午').lr).toEqual([['左眼跳', '主饮食'], ['右眼跳', '主凶事']]);
    expect(zhanyan('眼跳', '丑').lr![0]).toEqual(['左眼跳', '有忧疑']);
    expect(zhanyan('眼跳', '亥').lr![1]).toEqual(['右眼跳', '主官事']);
    expect(zhanyan('耳鸣', '子').lr).toEqual([['左耳鸣', '主友思'], ['右耳鸣', '主失财']]);
    for (const k of ['眼跳', '耳鸣']) for (const z of ZHI) expect(zhanyan(k, z).lr).toHaveLength(2);
    expect(zhanyan('面热', '子').lr).toBeUndefined();
  });
  it('《臞仙》并列：眼跳有左右目瞤；鹊噪按鸦鸣时段列八方，夜里不列', () => {
    expect(zhanyan('眼跳', '子').quxian[0][0]).toContain('左目瞤，为他人事');
    expect(zhanyan('面热', '子').quxian).toEqual([]);
    const q = zhanyan('鹊噪', '卯').yaming!;
    expect(q.col).toBe('寅卯');
    expect(q.rows).toHaveLength(8);
    expect(q.rows.find(([f]) => f === '正南')![1]).toBe('主大吉');
    expect(zhanyan('鹊噪', '午').yaming!.rows.find(([f]) => f === '西北')![1]).toBe('主有酒');
    expect(zhanyan('鹊噪', '子').yaming).toBeNull();
    expect(zhanyan('面热', '卯').yaming).toBeUndefined();
    expect(Object.keys(YAMING)).toHaveLength(8);
  });
  it('一天十二句；输入不对报错', () => {
    expect(dayRow('鹊噪')).toHaveLength(12);
    expect(() => zhanyan('打雷', '子')).toThrow();
    expect(() => zhanyan('眼跳', '甲')).toThrow();
  });
});

describe('眼跳耳鸣占：页面上的白话与好坏', () => {
  it('书上的词换成白话，不留「主」字头', () => {
    expect(plainOf('主有词讼口舌是非。')).toBe('会有口舌是非');
    expect(plainOf('主饮食')).toBe('饭局'); // 第十轮 p39-8：「吃请」现在没人说
    expect(plainOf('主有贵人即至，大吉。')).toBe('会有贵人即来，大吉');
    for (const s of SIGNS) for (const z of ZHI) {
      const r = zhanyan(s.key, z);
      for (const t of r.lr ? r.lr.map((x) => x[1]) : [r.yxj]) expect(plainOf(t)).not.toMatch(/^主|。$/);
    }
  });
  it('重话说得平和：偏凶的说「留心……」，不留官司、大凶这类字眼', () => {
    expect(calmOf('主官事。')).toBe('留心口舌是非');
    expect(calmOf('主有凶祸之事，不利。')).toBe('留心不顺的事');
    expect(calmOf('主有贵人即至，大吉。')).toBe('会有贵人即来，大吉');
    for (const s of SIGNS) for (const z of ZHI) {
      const r = zhanyan(s.key, z);
      for (const t of r.lr ? r.lr.map((x) => x[1]) : [r.yxj]) expect(calmOf(t)).not.toMatch(/官司|大凶|凶事|祸|外心|的事的事|留心有/);
    }
  });
  it('好坏：有重话没吉话算凶，化凶为吉不算凶，不吉利不算吉', () => {
    expect(toneOf('主有凶恶临身，大凶。')).toBe('xiong');
    expect(toneOf('主有凶事，化凶为吉。')).toBe('ji');
    expect(toneOf('女心向外，大不吉利。')).toBe('xiong');
    expect(toneOf('主有客至、破财，不利。')).toBe('ping');
  });
});
