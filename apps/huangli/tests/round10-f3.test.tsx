/** 第十轮 F3：解梦先给白话与安心话、推算首页、典籍里不露工作记号。例句都出自试用报告。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { TOOL_GROUPS, TOOL_TOP, TOOLS } from '../src/ui/dianji/DianjiView';
import { cleanDoc } from '../src/domain/dianjiClean';
import { bookHref, ORIGINAL_BOOKS } from '../src/domain/dianji';
import { matchZhougong, matchDream, type ZhougongEntry } from '../src/domain/dream';
import { dreamThemes, oldBooks, themeSay, themeTitle } from '../src/domain/dreamPlain';
import { whole } from './whole';
import { matchMenglin, mlClean, mlOrder, type MenglinData } from '../src/domain/menglin';
import { menglinRes } from './menglinStub';

const DOCS = resolve(__dirname, '../../../docs');
const doc = (p: string) => readFileSync(resolve(DOCS, p), 'utf8');
const ML = mlClean(JSON.parse(doc('sources/data/B102-menglin-jiemeng.json')) as MenglinData);
const ZG = JSON.parse(doc('sources/data/B097-zhougong.json')).entries as ZhougongEntry[];
const BH = JSON.parse(doc('sources/data/B097-zhougong-baihua.json')).baihua as Record<string, string>;
const look = (q: string) => {
  const t = dreamThemes(q);
  return { title: themeTitle(t), head: t[0]?.t.head ?? '', plain: themeSay(t), ...oldBooks(q, t, mlOrder(matchMenglin(ML.entries, q, 30), q).hits, matchZhougong(ZG, q), BH) };
};
const HARSH = /死|亡|丧|大凶|主父母|横祸|戴孝/;

describe('解梦：报告里的例句', () => {
  it.each([
    ['梦到掉牙', '掉牙'],
    ['牙齿掉光了', '掉牙'],
    ['大蛇追我，我一直跑，被蛇咬了手', '被蛇追着咬'],
    ['梦见下大雪', '下雪'],
    ['梦见我赶不上飞机，在机场一直跑', '赶不上飞机'],
    ['梦见在考试，笔写不出字，后来发现没穿鞋', '考试'],
    ['设计稿被水泡湿，我在找伞', '伞'],
    ['肖战给我煮火锅', '火锅'],
    ['我去剪头发，照镜子发现剪得很短', '剪头发'],
    ['梦见我的偶像牵我的手一起看演唱会', '牵手'],
    ['梦见过世的爷爷回家坐在客厅不说话', '过世的爷爷'],
  ])('%s：题目用自己的词（%s），头几行没有吓人的话', (q, word) => {
    const x = look(q);
    expect(x.title).toContain(word);
    expect(`${x.title}${x.head}${x.plain}${x.good}${x.say}`).not.toMatch(HARSH);
    expect(x.good).not.toBe('');
  });
  it('p01-1、p21-1：掉牙说不用怕；被蛇咬先说到咬的那句', () => {
    expect(look('梦到掉牙').head).toMatch(/不用怕/);
    expect(look('大蛇追我，我一直跑，被蛇咬了手').say).toMatch(/咬/);
  });
  it('p28-2：过世的亲人不说彩头、不标好坏', () => {
    const x = look('梦见过世的爷爷回家');
    expect(x.good).toBe('不是坏兆头');
    expect(`${x.head}${x.say}`).not.toMatch(/彩头|吉利|财/);
  });
  it('p30-8：只写一样东西也先说多半算好还是不好，条数和两部书对得上', () => {
    const x = look('梦见钱');
    expect(x.good).toBe('多半算好');
    expect(x.say).toMatch(/对上「钱」的 \d+ 条里，\d+ 条说好/);
    expect(look('梦见掉牙').say).not.toMatch(/条里/); // 掉牙另有一句能听的，不数条数
  });
  it('p38-1：「发现、看见、觉得、后来」不当象征', () => {
    const w = (name: string) => ({ name, theme: '', text: '' });
    expect(matchDream([w('发现'), w('看见'), w('觉得'), w('后来'), w('鞋子')], '后来我发现没穿鞋子，看见人就觉得难堪').map((d) => d.name)).toEqual(['鞋子']);
  });
});

describe('解梦页', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const ml = menglinRes(url);
      if (ml) return ml;
      if (url.includes('/api/knowledge/dream')) return new Response(JSON.stringify({ symbols: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
      const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      return m ? new Response(JSON.stringify({ path: m[1], text: doc(m[1]) }), { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
    }));
  });
  afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });
  it('免费的只带字进框，不替他用掉今天那一次', () => {
    location.hash = `#/tuisuan/jiemeng?q=${encodeURIComponent('梦到掉牙')}`;
    render(<Tools id="jiemeng" trial />);
    expect((screen.getByPlaceholderText('梦见……') as HTMLTextAreaElement).value).toBe('梦到掉牙');
    expect(document.querySelector('.dj-result')?.textContent ?? '').toBe('');
  });
  it('搜索词带进输入框（p21-7），会员不用再点一下就出结果；选填收着；重话、禳解都收着，不出红标', async () => {
    location.hash = `#/tuisuan/jiemeng?q=${encodeURIComponent('梦到掉牙')}`;
    render(<Tools id="jiemeng" />);
    const box = screen.getByPlaceholderText('梦见……') as HTMLTextAreaElement;
    expect(box.value).toBe('梦到掉牙');
    expect(screen.getByText(whole(/^选填：/)).closest('details')!.open).toBe(false);
    const head = await screen.findByText(whole(/^老书的原话（旧时说得重/), undefined, { timeout: 15000 });
    expect(head.closest('details')!.open).toBe(false);
    expect(screen.getByText(whole('做了不好的梦，心里不安怎么办')).closest('details')!.open).toBe(false);
    const res = document.querySelector('.dj-result')!;
    expect(res.querySelector('.is-xiong')).toBeNull();
    const shown = res.cloneNode(true) as HTMLElement;
    shown.querySelectorAll('details > :not(summary)').forEach((x) => x.remove());
    expect(shown.textContent).not.toMatch(HARSH);
  }, 30000);
  it('没对上的不算用掉今天那一次，也不出分享（p13-9）', async () => {
    render(<Tools id="jiemeng" />);
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '嗯嗯啊' } });
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await screen.findByText(whole(/没对上你写的梦/), undefined, { timeout: 15000 });
    expect(screen.queryByRole('button', { name: '分享图片' })).toBeNull();
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
  }, 30000);
});

describe('推算首页', () => {
  it('常用四项在最上；每项各归一组，房子六项在一起（九宫格露在外面，其余五项收着）；说明一行放得下', () => {
    expect(TOOL_TOP).toEqual(['jiemeng', 'xiaoliuren', 'hehun', 'qiming']);
    expect(TOOL_TOP.every((id) => TOOLS.some((t) => t.id === id))).toBe(true);
    expect(TOOLS.every((t) => TOOL_GROUPS.some((g) => g.id === t.group))).toBe(true);
    expect(TOOLS.filter((t) => t.group === 'fang')).toHaveLength(6);
    for (const t of TOOLS) expect([...t.text].length, t.id).toBeLessThanOrEqual(13);
  });
});

describe('典籍', () => {
  it('行号、页码、验算打勾、不录、无图、未扫不显示（p26-2～4），行数不变', () => {
    for (const p of ['knowledge/yunqi/B051-素问运气.md', 'knowledge/zeri/B007/06-卷六-义例四.md', 'knowledge/minsu/B018-玉匣记-杂占与星命.md', 'knowledge/tianwen/B031-开元占经/卷01-05.md', 'knowledge/zeri/B050-剋择讲义.md']) {
      const raw = doc(p).replace(/\r/g, '');
      const t = cleanDoc(raw, {}, p);
      expect(t.split('\n').length, p).toBe(raw.split('\n').length);
      expect(t, p).not.toMatch(/[✓✔]|（无图）|未扫|（(?:全文)?行 ?\d|（\d{4}–\d{4}）/);
    }
    const su = 'knowledge/yunqi/B051-素问运气.md';
    expect(cleanDoc(doc(su), {}, su)).not.toContain('不录');
    expect(cleanDoc(doc(su), {}, su)).toContain('以下只录天时物候。');
    const x = 'knowledge/tianwen/B031-开元占经/卷01-05.md';
    expect(cleanDoc('日行 13 度，岁行 30 度。', {}, x)).toBe('日行 13 度，岁行 30 度。'); // 天文数字不动
    expect(cleanDoc('郭璞（276–324）字景纯。', {}, 'knowledge/zeri/B007/33-34-卷三十三至三十四-利用.md')).toContain('276–324'); // 生卒年不动
  });
  it('标「有原文」的几部确实有原文；依据里的书名能点进典籍（p26-1、p26-6）', () => {
    expect(cleanDoc(doc('knowledge/zeri/B068-造命千金歌.md'), {}, 'knowledge/zeri/B068-造命千金歌.md')).toContain('天機妙訣值千金');
    expect(cleanDoc(doc('dianji/B097-表.md'), {}, 'dianji/B097-表.md')).toContain('登天上屋得高官');
    expect(cleanDoc(doc('knowledge/minsu/B101-解梦灵书-梦象.md'), {}, 'knowledge/minsu/B101-解梦灵书-梦象.md')).toContain('天晴雨散百憂去');
    expect(cleanDoc(doc('knowledge/minsu/B102-03-卷三-地理部.md'), {}, 'knowledge/minsu/B102-03-卷三-地理部.md')).toContain('占曰');
    // 第十轮余项 p26-1：逐部清点后补地母经、四民月令、素问、宿曜经、武经总要（各部原文核对在 round11-T）
    expect(Object.keys(ORIGINAL_BOOKS).sort()).toEqual(['B020', 'B051', 'B056', 'B064', 'B068', 'B097', 'B099', 'B101', 'B102']);
    for (const n of ['《玉匣记》', '《协纪》', '《诹吉便览》', '《鳌头》', '《臞仙》', '《董公》', '《历学会通》']) expect(bookHref(n), n).toMatch(/^#\/dianji\/book\?b=B\d{3}$/);
    expect(bookHref('《没收的书》')).toBeNull();
  });
});

// 第十轮回归 p21：头一句说「心里没底」，下面不再挂「多半算好」
it('在天上飞又掉下来：好话只说是老书的，不和头一句打架', () => {
  const r = look('在天上飞，然后掉下来');
  expect(r.head).toBe('多半是心里没底');
  expect(r.good).not.toMatch(/好兆头|老书说好/); // 第十一轮 p21-N8：老书说好的是「上天」，没说到掉下来，不拿来说这个梦好
  expect(r.tone).not.toBe('吉');
});
