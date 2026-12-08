/**
 * 《周公解梦》（B097）：机读数据自身完整；解梦按梦象匹配；白话只换词。
 * 与 docx 原文逐条对照在 docs/sources/scripts/B097-周公解梦/check.py（要原书文件，这里不读）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { matchZhougong, zgPlain, ZG_TONGYI, type ZhougongEntry } from '../src/domain/dream';
import { BOOKS } from '../src/domain/dianjiBooks';

const d = JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B097-zhougong.json'), 'utf8')) as {
  check: { paragraphs: number; fullwidthSpaces: number; headings: number };
  men: { name: string }[];
  entries: ZhougongEntry[];
};
const all = d.entries;
const hit = (q: string) => matchZhougong(all, q).map((e) => e.ju);

describe('周公解梦：数据', () => {
  it('条数＝段数＋全角空格数−门类名数（988 条，27 门）', () => {
    expect(all.length).toBe(d.check.paragraphs + d.check.fullwidthSpaces - d.check.headings);
    expect(all.length).toBe(988);
    expect(d.men.length).toBe(27);
    expect(new Set(all.map((e) => e.men))).toEqual(new Set(d.men.map((m) => m.name)));
  });
  it('每条字段齐全：七字原句＝梦象＋（者）＋断语，吉凶只取吉凶平，段号递增', () => {
    const bad = all.filter(
      (e) => [...e.ju].length !== 7 || !e.xiang || !e.duan || ![e.xiang + e.duan, `${e.xiang}者${e.duan}`].includes(e.ju) || !['吉', '凶', '平'].includes(e.jx) || !(e.line >= 1),
    );
    expect(bad.map((e) => e.ju)).toEqual([]);
    expect(all.every((e, i) => i === 0 || e.line >= all[i - 1].line)).toBe(true);
  });
  it('吉凶按断语：病除、忧去算吉，口舌、孝服算凶，吉凶两说的算平', () => {
    const jx = (ju: string) => all.find((e) => e.ju === ju)!.jx;
    expect(jx('天光照主疾病除')).toBe('吉');
    expect(jx('天晴雨散百忧去')).toBe('吉');
    expect(jx('雪不沾身主孝服')).toBe('凶');
    expect(jx('与恶人言主口舌')).toBe('凶');
    expect(jx('云赤白吉青黑凶')).toBe('平');
    expect(jx('树木枯死宅不安')).toBe('凶');
  });
  it('书目收《周公解梦》，归「民俗·解梦」，算古籍', () => {
    expect(BOOKS.B097).toMatchObject({ field: 'minsu', title: '《周公解梦》' });
    expect(BOOKS.B097.era.startsWith('当代')).toBe(false);
  });
});

describe('周公解梦：按梦象匹配', () => {
  it('梦见一条蛇：书里梦象有蛇的条目都列出', () => {
    const r = hit('梦见一条蛇');
    expect(r).toEqual(expect.arrayContaining(['蛇入怀中生贵子', '蛇绕身者生贵子', '蛇化龙得贵人助', '龟蛇相同主生财']));
    expect(r.length).toBe(all.filter((e) => e.xiang.includes('蛇')).length);
  });
  it('梦见牙齿掉了：牙齿→齿，掉→落；「齿自落」排在最前，不拉进只有「落」的条目', () => {
    const r = hit('梦见牙齿掉了');
    expect(r[0]).toBe('齿自落者父母凶');
    expect(r).toContain('齿落更生子孙兴');
    expect(r).not.toContain('日月落忧没父母');
  });
  it('梦见金鱼跳进怀里：入怀的胎梦条目在前，鱼的条目也列出', () => {
    const r = hit('梦见金鱼跳进怀里');
    expect(r.slice(0, 6)).toEqual(expect.arrayContaining(['星入怀主生贵子', '蛇入怀中生贵子', '鹤入怀中生贵子', '燕飞入怀妻贵子']));
    expect(r).toContain('日入怀贵子月女');
    expect(r).toContain('鲤鱼妻有孕大吉');
  });
  it('梦见下大雨：「狂风大雨」最前，其余带雨的也列出', () => {
    const r = hit('梦见下大雨');
    expect(r[0]).toBe('狂风大雨人死亡');
    expect(r).toEqual(expect.arrayContaining(['行路逢雨有酒食', '阴雨晦暗主凶事']));
  });
  it('梦见死去的母亲：先亡尊长最前，再是死人、尊长；不拆出「天」「死」之外的杂项', () => {
    const r = hit('梦见死去的母亲');
    expect(r[0]).toBe('见先亡尊长大吉');
    expect(r).toEqual(expect.arrayContaining(['死人复活主有信', '身拜尊长大吉昌']));
  });
  it('「今天」「手机」不当作梦见天、手；同义词表指向的字都在梦象里出现过', () => {
    expect(hit('今天梦见手机')).toEqual([]);
    const xs = all.map((e) => e.xiang).join('|');
    expect(Object.values(ZG_TONGYI).flatMap((v) => v.split(' ')).filter((w) => !xs.includes(w))).toEqual([]);
  });
});

describe('周公解梦：白话', () => {
  const e = (ju: string) => all.find((x) => x.ju === ju)!;
  it('「主○○」→「预示○○」，旧词换今天的说法', () => {
    expect(zgPlain(e('天光照主疾病除'))).toBe('预示疾病消除。');
    expect(zgPlain(e('风如吼主远信至'))).toBe('预示远方的消息到来。');
    expect(zgPlain(e('与恶人言主口舌'))).toBe('预示口角是非。');
    expect(zgPlain(e('蛇入怀中生贵子'))).toBe('预示生贵子。');
  });
  it('断语吉凶两说的，不硬说', () => {
    expect(zgPlain(e('云赤白吉青黑凶'))).toBe('吉凶要看梦里的情形，见原句。');
  });
});
