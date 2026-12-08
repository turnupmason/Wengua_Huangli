import { describe, expect, it } from 'vitest';
import { zhishiNote } from '../server/shichen';

describe('《选择》直时图校记（J-02）', () => {
  it('去掉排版位置记录与 [?]，留校勘结论', () => {
    expect(zhishiNote('八禄：挤在第二列')).toBe('');
    expect(zhishiNote('天德黄道：亥行第二列无「道」，「宝光」二字挤在戌亥之间；时破：后三项字位偏在戌行，按例属亥')).toBe('');
    expect(zhishiNote('天开星：原印「天德星」，按递移规律当为「天开星」，[?]')).toBe('天开星：原印「天德星」，按递移规律当为「天开星」');
    expect(zhishiNote('天开星：「天开」挤在第二列；天官贵人·福星贵人：印「天官福」「星责人」，「责」为「贵」之讹')).toBe('天官贵人·福星贵人：印「天官福」「星责人」，「责」为「贵」之讹');
  });
});
