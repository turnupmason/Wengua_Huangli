// @vitest-environment jsdom
/** 解梦拿不准的：头一句不下结论，问醒来是什么感觉，点了再答；拿得准的不问；求助的不出；老存档照旧能开。 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askSay, dreamSure, dreamThemes, dreamWhole, feelSaid, feelSay } from '../src/domain/dreamFeel';
import { dreamHalf } from '../src/domain/dreamJudge';
import { FEELS } from '../src/domain/myDreams';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import { menglinRes } from './menglinStub';

const see = (q: string) => { const whole = dreamWhole(q, dreamHalf(q), []), l = dreamThemes(whole, 5); return { whole, l, ...dreamSure(q, whole, l.slice(0, 2)) }; };

describe('拿不拿得准', () => {
  it.each(['梦见掉牙', '梦见去世的奶奶给我包饺子', '梦到电梯一直往下掉 最后停住了', '梦见家里着火，东西一样都没烧坏', '梦见中了五百万，去兑奖人家说彩票是去年的', '梦见有人要捅我 被我躲开了', '梦见老公有别的女人，推开门他在偷偷给我做生日蛋糕'])('直接给：%s', (q) => expect(see(q).sure).toBe(true));
  it.each([
    ['和男朋友分手了在梦里，他一句挽留都没有，我反倒松了口气', '我反倒松了口气'],
    ['梦见搬家，新房子特别漂亮，住进去发现没有窗户', '住进去发现没有窗户'],
    ['彩票中了，梦里号码记得清清楚楚，醒了全忘了', '醒了全忘了'],
    ['梦见家里进小偷了，他坐在沙发上帮我把毛衣叠好了', '他坐在沙发上帮我把毛衣叠好了'],
    ['梦见打麻将胡了个清一色，没人给钱', '没人给钱'],
  ])('先问：%s', (q, tail) => { const x = see(q); expect(x.sure).toBe(false); expect(x.tail).toBe(tail); expect(askSay(x.l.slice(0, 2)).head).not.toMatch(/怕|想要|你是/); });
  it('坏事最后没成，说有惊无险；长辈喊吃饭，先说惦记', () => {
    for (const q of ['梦到电梯一直往下掉 最后停住了', '梦见从楼上掉下来 有人接住我', '快摔到地上的时候醒了', '梦见有人要捅我 被我躲开了']) expect(see(q).l[0].t.head, q).toMatch(/有惊无险/);
    for (const q of ['梦见外婆在厨房喊我吃饭', '奶奶给我包饺子', '我妈喊我回家吃饭']) expect(see(q).l[0].t.head, q).toMatch(/惦记着这个人/);
  });
  it('他自己说了的感觉先认出来', () => {
    expect(feelSaid('气死我了')).toBe('mad'); expect(feelSaid('醒来枕头湿的')).toBe('sad'); expect(feelSaid('我居然不害怕')).toBe(''); expect(feelSaid('吓醒了，还好是梦')).toBe('ease');
  });
});

describe('点了感觉以后的话', () => {
  const Q = ['和男朋友分手了，我反倒松了口气', '跟老板吵架，工牌摔桌上', '被人追，跑进电影院', '梦见地震，我去拿充电器', '梦见去医院拿报告，报告是空白的', '梦见考试，卷子是菜单', '捡到金子，变成石头', '手机丢了，在冰箱里响', '一直拨号，怎么都拨不出去', '猫变成老虎', '梦见同事搬到楼道', '一口大钟', '梦见去世的爷爷，他不理我', '流产了，肚子还在'];
  it('每一格都有短标题、有正文、有一件能做的事，不说吉凶、不预告', () => {
    for (const q of Q) { const x = see(q); for (const [f] of FEELS) { const a = feelSay(f, x.whole, x.l, x.tail), all = `${a.head}。${a.say}${a.todo}`; expect(a.head.length, all).toBeLessThan(26); expect(a.say.length, all).toBeGreaterThan(12); expect(a.todo.length, all).toBeGreaterThan(8); expect(all).not.toMatch(/吉|凶|兆|[好喜]事|发财|运气|会死|undefined|。。/); } }
  });
  it('把后来那段原样接住', () => expect(feelSay('sad', '捡到金子，变成石头', [], '变成石头').say).toMatch(/「变成石头」这一段/));
});

const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');
beforeEach(() => {
  localStorage.clear(); Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('fetch', async (u: string) => { const url = decodeURIComponent(String(u)), data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url); return menglinRes(url) ?? (data ? Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]!), 'utf8') }) : url.includes('/api/knowledge/dream') ? Response.json({ symbols: [] }) : new Response('{}', { status: 403 })); });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const ask = async (q: string) => {
  const c = render(<DreamTool />).container;
  fireEvent.change(c.querySelector('textarea')!, { target: { value: q } });
  fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '解梦')!);
  await waitFor(() => expect(c.querySelector('.dj-ans-head, .dj-result button')).toBeTruthy(), { timeout: 30_000 });
  return c;
};

describe('页面', () => {
  it('拿不准的出问句和六颗按钮，点了出答话、能改点、记进「我的梦」、再看时还在', async () => {
    const q = '梦见搬家，新房子特别漂亮，住进去发现没有窗户', c = await ask(q);
    const g = await screen.findByRole('group', { name: '醒来是什么感觉？' }), btn = (n: string) => within(g).getByRole('button', { name: n });
    expect(within(g).getAllByRole('button').map((b) => b.textContent)).toEqual(FEELS.map(([, w]) => w));
    expect(flat(c.querySelector('.dj-ans'))).toMatch(/梦里的「搬家」，多半说的是/);
    const say = c.querySelector('.dj-feel [role=status]')!; expect(flat(say)).toBe('');
    fireEvent.click(btn('难过'));
    expect(btn('难过').getAttribute('aria-pressed')).toBe('true'); expect(flat(say)).toMatch(/「住进去发现没有窗户」.*难过.*可以这样做/);
    fireEvent.click(btn('说不上来'));
    expect(btn('难过').getAttribute('aria-pressed')).toBe('false'); expect(c.querySelector('.dj-feel [role=status]')).toBe(say);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('huangli.dreams')!)[0]).toMatchObject({ q, feel: 'none' }));
    expect(flat(c.querySelector('.xl-asks'))).toMatch(/醒来：说不上来/);
    cleanup();
    const d = render(<DreamTool />).container; fireEvent.click(within(d).getByRole('button', { name: `再看「${q}」` }));
    await waitFor(() => expect(within(d).getByRole('button', { name: '说不上来' }).getAttribute('aria-pressed')).toBe('true'), { timeout: 30_000 });
  }, 90_000);
  it('一样都没解到的，也问，不说「换个写法」', async () => {
    const c = await ask('梦见一颗螺帽在念经');
    expect(await screen.findByRole('group', { name: '醒来是什么感觉？' })).toBeTruthy(); expect(flat(c.querySelector('.dj-result'))).not.toMatch(/换个写法|没对上/);
  }, 60_000);
  it('拿得准的、求助的不问；没有感觉的老存档照旧', async () => {
    localStorage.setItem('huangli.dreams', JSON.stringify([{ q: '梦见掉牙', date: '2026-12-01', head: '梦见掉牙：多半是压力大，不用怕' }]));
    let c = await ask('梦见掉牙'); await waitFor(() => expect(c.querySelector('.dj-ans-head')).toBeTruthy(), { timeout: 30_000 });
    expect(c.querySelector('.dj-feel')).toBeNull(); expect(flat(c.querySelector('.xl-asks'))).toMatch(/多半是压力大，不用怕/); expect(flat(c.querySelector('.xl-asks'))).not.toMatch(/醒来：/);
    cleanup();
    c = await ask('不想活了，昨晚梦见站在楼顶'); expect(c.querySelector('.dj-feel')).toBeNull();
  }, 90_000);
});
