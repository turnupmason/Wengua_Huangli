// 《梦林玄解》解梦：匹配、准不准自查，以及生成的数据本身（docs/sources/data/B102-menglin-jiemeng.json）
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { gandeOn, matchGande, matchMenglin, mlHitKeys, mlJian, mlOrder, mlPlainCut, zhunStop, zhunVerdict, type DreamDay, type MenglinCheck, type MenglinData, type MenglinGande } from '../src/domain/menglin';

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
    // 推算 A1 起「水里行走」标题里的「行走」梦里没写到，主梦象不再加重，排在「蛇」后面；这里只验两条都列出
    expect(r.map((e) => e.id).sort()).toEqual(['a', 'd']);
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
  it('神灵所告：先把经过记清楚，看后来对不对得上', () => expect(zhunVerdict([c('shen'), c('yes')])).toContain('先把经过记清楚'));
  it('身体引起', () => expect(zhunVerdict([c('body'), c('yes')])).toContain('身体'));
  it('只勾可占的', () => expect(zhunVerdict([c('yes')])).toContain('照书上的条目'));
  it('不占、身体引起的就不解；可占、神灵所告照常解', () => {
    expect(zhunStop([c('yes'), c('no')])).toBe(true);
    expect(zhunStop([c('body')])).toBe(true);
    expect(zhunStop([c('yes'), c('shen')])).toBe(false);
    expect(zhunStop([])).toBe(false);
  });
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
  it('平常说法也对得上：字按次序、相隔不远；太阳、月亮、星星认作日、月、星', () => {
    const c2: MenglinGande[] = [
      { id: '4', b: '天日月星', c: '春季梦', t: '日　映水', g: '吉', y: '', at: '' },
      { id: '5', b: '天日月星', c: '春季梦', t: '天　低黑', g: '', y: '丧事', at: '' },
    ];
    expect(matchGande(c2, '梦见太阳映在水里', d).map((x) => x.id)).toEqual(['4']);
    expect(matchGande(c2, '梦见天很低很黑', d).map((x) => x.id)).toEqual(['5']);
    // 隔得太远不算
    expect(matchGande(c2, '梦见太阳映着远处很远很远的一片水', d)).toEqual([]);
  });
});

describe('梦林玄解排序：主梦象优先、去世的亲人', () => {
  const es = [
    { t: '池中灶', k: ['池塘', '灶台', '水里'] },
    { t: '虺蛇', k: ['蛇', '小蛇', '毒蛇'] },
    { t: '上天见父母', k: ['上天', '父母', '去世的父母'] },
    { t: '命子冠', k: ['给儿子戴帽', '父亲', '儿子'] },
  ];
  it('「蛇在水里」先列说蛇的，不先列只对上「水里」的', () => {
    expect(matchMenglin(es, '梦见一条蛇在水里')[0].t).toBe('虺蛇');
  });
  it('「死去的父亲」「过世的妈妈」对上「去世的父母」', () => {
    expect(matchMenglin(es, '梦见死去的父亲').map((e) => e.t)).toContain('上天见父母');
    expect(matchMenglin(es, '梦见过世的妈妈来看我').map((e) => e.t)).toContain('上天见父母');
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

describe('mlPlainCut：白话里的校勘话不上页面（推算 C1）', () => {
  it('去掉说存疑、缺字的分句和括注，引号里的原文不拆开', () => {
    expect(mlPlainCut('天上下冰块。婚事上大吉（「婚姻」二字存疑）。阴事（原文缺一字）扰乱。')).toEqual({ text: '天上下冰块。婚事上大吉。阴事扰乱。', cut: true });
    expect(mlPlainCut('梦见它，原文说「主鼎，天下之镇」，「鼎」字存疑，意思不明；总之不是一般的兆头。').text).toBe('梦见它，原文说「主鼎，天下之镇」；总之不是一般的兆头。');
  });
  it('没有校勘话的原样', () => {
    expect(mlPlainCut('凡事顺利。')).toEqual({ text: '凡事顺利。', cut: false });
  });
  it('标题转简体，含转换表没收的眞、迴', () => {
    expect(mlJian('大道眞君')).toBe('大道真君');
  });
});

describe('推算 A1：整句对上的排在只沾一个梦象的前面', () => {
  it('「下雨」先列阴雨，不先列标题还说着耕田的「耕田雨下」', () => {
    const es = [
      { t: '耕田雨下', k: ['下雨', '种田', '雨中耕地'] },
      { t: '阴雨', k: ['阴雨', '阴天下雨', '下雨'] },
    ];
    expect(matchMenglin(es, '梦见下雨，走在河边')[0].t).toBe('阴雨');
  });
});

describe('2026-12-21 新用户试用：「牙齿掉了」就是掉牙', () => {
  const es = [
    { t: '齿牙露', k: ['露牙', '龇牙', '牙齿', '嘴唇'] },
    { t: '牙落无血', k: ['掉牙', '牙掉了', '牙齿脱落', '不流血'] },
    { t: '齿落更生', k: ['掉牙又长', '长新牙', '牙齿'] },
  ];
  it('大字不拿「齿牙露」（打官司）；「齿落更生」（吉）排进前两条', () => {
    const r = mlOrder(matchMenglin(es, '梦见牙齿掉了'), '梦见牙齿掉了');
    expect(r.head?.t).toBe('牙落无血');
    expect(r.hits.slice(0, 2).map((e) => e.t)).toContain('齿落更生');
  });
  it('流了血、被拔掉的不添「又长」', () => {
    expect(matchMenglin([es[2]], '梦见牙齿掉了流了好多血')).toHaveLength(1);
    expect(mlOrder(matchMenglin(es, '梦见牙齿掉了流了好多血'), '梦见牙齿掉了流了好多血').head?.t).not.toBe('齿牙露');
  });
});
