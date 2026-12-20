// 《梦林玄解》解梦：匹配、准不准自查，以及生成的数据本身（docs/sources/data/B102-menglin-jiemeng.json）
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { gandeOn, matchGande, matchMenglin, mlHitKeys, zhunVerdict, type DreamDay, type MenglinCheck, type MenglinData, type MenglinGande } from '../src/domain/menglin';

// 虚构的小数据，只测匹配规则
const mini = [
  { id: 'a', t: '蛇入水', k: ['蛇', '水里的蛇', '蛇游水'] },
  { id: 'b', t: '乘船渡河', k: ['坐船', '过河', '渡河'] },
  { id: 'c', t: '水涨', k: ['发大水', '水'] },
];

describe('matchMenglin', () => {
  it('长词优先，几个词都对上的排前', () => {
    const r = matchMenglin(mini, '梦见一条蛇在水里，我坐船过河');
    expect(r[0].id).toBe('b');
    expect(r.some((e) => e.id === 'a')).toBe(true);
  });
  it('单字落在别条已对上的长词里不算，单独出现的照算', () => {
    const r = matchMenglin([...mini, { id: 'd', t: '水里行走', k: ['水里', '走路'] }], '我在水里看见蛇');
    expect(r.map((e) => e.id)).toEqual(['d', 'a']);
  });
  it('被更长的已命中词包住的短词不重复算', () => {
    expect(mlHitKeys(mini[0], '水里的蛇')).toEqual(['水里的蛇']);
  });
  it('没对上就是空的', () => {
    expect(matchMenglin(mini, '梦见考试')).toEqual([]);
  });
});

describe('zhunVerdict', () => {
  const c = (kind: MenglinCheck['kind']): MenglinCheck => ({ q: kind, kind, say: '', src: [] });
  it('没勾不下结论', () => expect(zhunVerdict([])).toBe(''));
  it('「不占」优先于神灵所告（如忘了一半）', () => expect(zhunVerdict([c('shen'), c('no')])).toContain('不占'));
  it('神灵所告：记下来等印证', () => expect(zhunVerdict([c('shen'), c('yes')])).toContain('印证'));
  it('身体引起', () => expect(zhunVerdict([c('body'), c('yes')])).toContain('身体'));
  it('只勾可占的', () => expect(zhunVerdict([c('yes')])).toContain('照书上的条目'));
});

describe('甘德图：按时令、日干支', () => {
  const d: DreamDay = { season: '春', term: '春分', gan: '己', zhi: '亥' };
  it('季、二分二至', () => {
    expect(gandeOn('春季梦', d)).toBe(true);
    expect(gandeOn('夏季梦', d)).toBe(false);
    expect(gandeOn('春分梦', d)).toBe(true);
    expect(gandeOn('秋分梦', d)).toBe(false);
  });
  it('天干：书里己常刻作巳；「六己日」按天干', () => {
    expect(gandeOn('戊巳日梦', d)).toBe(true);
    expect(gandeOn('戊己日梦', d)).toBe(true);
    expect(gandeOn('六巳日梦', d)).toBe(true);
    expect(gandeOn('甲乙日梦', d)).toBe(false);
    expect(gandeOn('乙丁巳辛癸日梦', d)).toBe(true);
  });
  it('地支：「五巳日」按地支；巳在地支组里就是巳', () => {
    expect(gandeOn('亥子日梦', d)).toBe(true);
    expect(gandeOn('五巳日梦', d)).toBe(false);
    expect(gandeOn('五亥日梦', d)).toBe(true);
    expect(gandeOn('丑亥酉未巳卯日梦', d)).toBe(true);
    expect(gandeOn('巳午日梦', d)).toBe(false);
  });
  const cells: MenglinGande[] = [
    { id: '1', b: '天日月星', c: '春季梦', t: '月　入怀', g: '', y: '得秀', at: '' },
    { id: '2', b: '天日月星', c: '夏季梦', t: '月　入怀', g: '吉', y: '', at: '' },
    { id: '3', b: '木叶花果', c: '春季梦', t: '竹叶满空飞', g: '大吉', y: '', at: '' },
  ];
  it('横行字和描述都写到才算，只取当天时令', () => {
    expect(matchGande(cells, '梦见月亮入怀', d).map((x) => x.id)).toEqual(['1']);
    expect(matchGande(cells, '梦见竹叶满空飞', d).map((x) => x.id)).toEqual(['3']);
    expect(matchGande(cells, '梦见入怀', d)).toEqual([]);
  });
});

describe('B102 生成数据', () => {
  const file = path.resolve(__dirname, '../../../docs/sources/data/B102-menglin-jiemeng.json');
  const d = JSON.parse(readFileSync(file, 'utf8')) as MenglinData;
  it('有梦象、化解、准不准自查', () => {
    expect(d.entries.length).toBeGreaterThan(3000);
    expect(d.rang.length).toBeGreaterThanOrEqual(10);
    expect(d.check.length).toBeGreaterThanOrEqual(8);
  });
  it('App 上不出现推读记号与内部标记', () => {
    const s = JSON.stringify([d.entries.map((e) => [e.t, e.y, e.bh]), d.rang, d.zhun, d.check]);
    expect(s).not.toMatch(/[〔〕○\u3040-\u30ff]|\?|AI 录入|审定/);
  });
  it('每条梦象都有原文可显示（只附梦例的条目，原文就是梦例）', () => {
    for (const e of d.entries) expect(e.y.length + e.li.length).toBeGreaterThan(0);
    expect(d.entries.some((e) => !e.y.length && e.li.length)).toBe(true);
  });
  it('甘德图每格都有时令标目，且都认得出是哪天', () => {
    const g = d.gande ?? [];
    expect(g.length).toBeGreaterThan(2000);
    const days: DreamDay[] = [];
    for (const season of ['春', '夏', '秋', '冬'] as const)
      for (const term of ['', '春分', '秋分', '夏至', '冬至'])
        for (const gan of '甲乙丙丁戊己庚辛壬癸') for (const zhi of '子丑寅卯辰巳午未申酉戌亥') days.push({ season, term, gan, zhi });
    for (const c of new Set(g.map((x) => x.c))) expect(days.some((x) => gandeOn(c, x)), c).toBe(true);
  });
  it('自查每问都有原文出处', () => {
    for (const c of d.check) expect(c.src.length).toBeGreaterThan(0);
  });
});
