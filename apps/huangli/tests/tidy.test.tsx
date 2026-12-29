/** 中文断行（tidy）：书名不拆、句尾 3 个字不单独落行；文字本身不变（复制、读屏照旧）。 */
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { cutNw, tidy, tidyBook, withGo } from '../src/ui/tidy';

const html = (t: string) => render(<p>{tidy(t)}</p>).container.firstElementChild!;

it('文字不变，句尾 3 个字连标点包在一起', () => {
  const p = html('说宜：《协纪》《臞仙》《鳌头》《宗镜》；说忌：无');
  expect(p.textContent).toBe('说宜：《协纪》《臞仙》《鳌头》《宗镜》；说忌：无');
  const nw = [...p.querySelectorAll('.alm-nw')].map((s) => s.textContent);
  expect(nw.at(-1)).toBe('说忌：无');
  expect(nw).toContain('《宗镜》；'); // 2026-12-17：书名后紧跟的标点一起不拆
});
it('句尾是书名：书名整块算 3 个字', () => {
  const p = html('参与计票的七部古书（收在《选择》）');
  expect(p.textContent).toBe('参与计票的七部古书（收在《选择》）');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('《选择》）');
});
it('收到的 3 个字前面紧挨开括号：开括号跟着走，不留在上一行行尾', () => {
  const p = html('只管出远门，办别的事照常（甲乙丙）');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('（甲乙丙）');
});
it('短句原样返回', () => {
  expect(tidy('只作参考')).toBe('只作参考');
});
it('文字夹着链接：只把最后一段文字的句尾包起来，前面的链接原样', () => {
  const p = render(<p>{tidy(['要动手算，请到', <a key="a" href="#/tuisuan">推算</a>, '，填一两项就能看到白话结论。'])}</p>).container.firstElementChild!;
  expect(p.textContent).toBe('要动手算，请到推算，填一两项就能看到白话结论。');
  expect(p.querySelector('a')!.textContent).toBe('推算');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('白话结论。'); // 2026-12-17：从整词「白话」开头算起
});
it('数组里全是文字和数字：拼起来照常处理；空值、false 跳过', () => {
  const p = render(<p>{tidy(['共 ', 57, ' 部典籍，都能读原文', false, null])}</p>).container.firstElementChild!;
  expect(p.textContent).toBe('共 57 部典籍，都能读原文');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('都能读原文');
});
it('开引号不算字：句尾「平」前面再带一个字', () => {
  const p = render(<p>{tidy('出行走景门远处要防盗，所以上图算「平」。')}</p>).container.firstElementChild!;
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('图算「平」。');
});
it('链接后面只剩一两个字：链接连同这几个字一起不拆', () => {
  const p = render(<p>{tidy(['具体哪一天到', <a key="a" href="#/pick">选日子 › 修造起房</a>, '里挑。'])}</p>).container.firstElementChild!;
  expect(p.textContent).toBe('具体哪一天到选日子 › 修造起房里挑。');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('选日子 › 修造起房里挑。');
});
it('数字整个带上；英文括号也算括号', () => {
  const nw = (s: string) => [...render(<p>{tidy(s)}</p>).container.querySelectorAll('.alm-nw')].at(-1)!.textContent;
  expect(nw('这是2026年的讲究；2027年朝南')).toBe('2027年朝南');
  expect(nw('竖柱、上梁、割蜂取蜜、(末字残)')).toBe('(末字残)');
});
it('前面那一块很长时不整块包起来（免得撑出屏幕）', () => {
  const long = '不将日凡事都可用，不只宜嫁娶；只有六月戊午日是「逐阵」，不可用';
  const p = render(<p>{tidy([<b key="b">{long}</b>, '。'])}</p>).container.firstElementChild!;
  expect(p.textContent).toBe(long + '。');
  expect([...p.querySelectorAll('.alm-nw')].some((e) => e.textContent!.includes(long))).toBe(false);
});
it('标亮的词在句尾：再借前面一个字（「忌嫁娶。」）', () => {
  const p = render(<p>{tidy(['四忌、四穷，仍注忌', <mark key="m">嫁娶</mark>, '。'])}</p>).container.firstElementChild!;
  expect(p.textContent).toBe('四忌、四穷，仍注忌嫁娶。');
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('忌嫁娶。');
});
it('链接后面正好三个字：这三个字也不拆', () => {
  const p = render(<p>{tidy(['到', <a key="a" href="#/pick">「选日子」</a>, '按事看。'])}</p>).container.firstElementChild!;
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('按事看。');
});
it('句尾那一块从整词开头算起，不把「适合」拆成「适｜合开工」', () => {
  const p = render(<p>{tidy('看接下来三年里哪些月份老书说适合开工。')}</p>).container.firstElementChild!;
  expect([...p.querySelectorAll('.alm-nw')].at(-1)!.textContent).toBe('适合开工。');
});

it('书名前的开括号、后面的标点跟书名一起不拆（不出行尾一个「（」）', () => {
  const { container } = render(<p>{tidy('另按朝向，亥方忌水流走（《罗经解定》「向忌去、山忌来」）。')}</p>);
  const nw = [...container.querySelectorAll('.alm-nw')].map((s) => s.textContent);
  expect(nw).toContain('（《罗经解定》');
  expect(container.textContent).toBe('另按朝向，亥方忌水流走（《罗经解定》「向忌去、山忌来」）。');
});

it.each([
  ['关于「搬家」，先看这几句', '先看这几句'],
  ['搬家的日子，不用重新选。', '不用重新选。'],
  ['正在找这个月的候选日…', '候选日…'],
  ['择日是传统民俗，只供参考。', '只供参考。'],
  ['选合适的日子最好', '日子最好'],
  ['办事地时区 · 东京时间', '东京时间'],
])('专题固定说明保留整词和标点 %s', (text, tail) => {
  const p = html(text);
  expect(p.textContent).toBe(text);
  expect([...p.querySelectorAll('.alm-nw')].at(-1)?.textContent).toBe(tail);
});

it('标点后面只剩一两个散字的，不吊在上一行行尾', () => {
  const last = (x: string) => [...html(x).querySelectorAll('.alm-nw')].at(-1)!.textContent;
  expect(last('故曰：血之餘为汗，汗出于肾。')).toBe('汗出于肾。');
  expect(last('这份单子上写的是甲先生、乙女士（虚构）')).toBe('乙女士（虚构）');
  expect([...html('书名旁边，标「有原文」的书，点开就能逐字对照着看').querySelectorAll('.alm-nw')].map((x) => x.textContent)).toContain('标「有原文」');
});

it('单个时辰名整块不拆（超大字今日页折成「亥｜时」）；「时辰」「时候」不误并', () => {
  const p = html('过了半夜就算明天，今天还能用的只剩亥时这一段，别的钟点照常');
  expect(p.textContent).toBe('过了半夜就算明天，今天还能用的只剩亥时这一段，别的钟点照常');
  expect([...p.querySelectorAll('.alm-nw')].some((x) => x.textContent === '亥时')).toBe(true);
  const q = html('午时辰光正好，未时候着也行，慢慢来不用着急赶路');
  expect([...q.querySelectorAll('.alm-nw')].map((x) => x.textContent).filter((t) => /^[午未]时$/.test(t ?? ''))).toEqual([]);
});

it('tidyWords：显眼短句里分词器认得的词各自不拆；文字不变；平常的 tidy 不受影响', async () => {
  const { tidyWords } = await import('../src/ui/tidy');
  const t = '今天日子平常，不赶时间的事照常办，也适合伸伸懒腰、收拾屋子，大事另挑日子。';
  const { container: a } = render(<p>{tidyWords(t)}</p>);
  expect(a.textContent).toBe(t);
  const nw = [...a.querySelectorAll('.alm-nw')].map((x) => x.textContent);
  expect(nw).toEqual(expect.arrayContaining(['也适合', '收拾'])); // 「也」跟着「适合」走，不留在上一行行尾
  expect([...render(<p>{tidyWords('今天日子吉利，宜请客吃饭；签约、开业另挑日子。也适合拍张照。')}</p>).container.querySelectorAll('.alm-nw')].map((x) => x.textContent)).toEqual(expect.arrayContaining(['签约、', '另挑日子。']));
  const { container: b } = render(<p>{tidy(t)}</p>);
  expect(b.textContent).toBe(t);
  expect([...b.querySelectorAll('.alm-nw')].map((x) => x.textContent)).not.toContain('适合');
});

it('俗忌、神煞的名字整块不拆（披麻日、杨公忌、黄道日）', () => {
  const { container } = render(<p>{tidy('5月3日、5月24日逢披麻日；这天是黄道日，不逢杨公忌、三娘煞。')}</p>);
  expect([...container.querySelectorAll('.alm-nw')].map((x) => x.textContent).join('|')).toMatch(/披麻日.*黄道日.*杨公忌.*三娘煞/);
});

describe('2026-12-24：连着箭头、日期的几个字不拆', () => {
  const nw = (x: React.ReactNode) => [...render(<p>{x}</p>).container.querySelectorAll('.alm-nw')].map((e) => e.textContent);
  it('日期后面剩两三个字的合成一块，不折成「12月26日装｜修」', () => {
    expect(nw(tidy('12月26日装修'))).toEqual(['12月26日', '装修']);
    expect(nw(tidy('3月6日搬家'))).toEqual(['3月6日', '搬家']);
  });
  it('整句就是一长块时辰：只在开括号前、逗号后折，不折成「早／上）」；打印单格子同一个写法', () => {
    expect(nw(tidy('辰时（7–9 点，早上）'))).toEqual(['辰时', '（7–9 点，', '早上）']);
    expect(nw(cutNw('酉时（17–19 点，傍晚）（推荐）'))).toEqual(['酉时', '（17–19 点，', '傍晚）', '（推荐）']);
    const { container } = render(<p>{cutNw('1月1日（周五），元旦')}</p>);
    expect(container.textContent).toBe('1月1日（周五），元旦');
    expect(container.querySelector('.pq-r')!.textContent).toBe('）'); // 「），」挨着收半个字
  });
  it('箭头跟着整个词走：「还有 43 天 ›」「日子提醒 ›」不从中间切；日期连着「（周三） ›」整块走（2026-12-24 起和日期一起，不剩「（周三）」单独一行），块里不补半格', () => {
    expect(nw(withGo('除夕还有 43 天'))).toEqual(['还有 43 天 ›']);
    expect(nw(withGo('家里的日子、到日子提醒')).pop()).toBe('日子提醒 ›');
    const { container } = render(<p>{withGo('下次是12月30日（周三）')}</p>), last = [...container.querySelectorAll('.alm-nw')].pop()!;
    expect(last.textContent).toBe('12月30日（周三） ›');
    expect(last.querySelector('.zw.zh')).toBeNull();
  });
});

it('目录里空一格隔开的几个词各自不拆，字和空格一个不少', () => {
  const { container } = render(<p>{tidyBook('疾疫　火盜　恩讐　殺鬭　毆詈')}</p>);
  expect(container.textContent).toBe('疾疫　火盜　恩讐　殺鬭　毆詈');
  expect([...container.querySelectorAll('.alm-nw')].map((x) => x.textContent)).toEqual(['疾疫', '火盜', '恩讐', '殺鬭', '毆詈']);
});

it('「12 层 1203 室（虚构）」：层跟着 12，不被句尾那块拉走', () => {
  const { container } = render(<p>{tidy('某某街道某某路 1234 号某某大厦 12 层 1203 室（虚构）')}</p>);
  expect([...container.querySelectorAll('.alm-nw')].map((x) => x.textContent)).toEqual(['1234 号', '12 层', '1203 室（虚构）']);
});
