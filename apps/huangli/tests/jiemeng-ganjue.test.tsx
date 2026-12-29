// @vitest-environment jsdom
/** 解梦头一屏：整句都认得的才说整句，其余照书一样一样说、问醒来是什么感觉；求助的不出；老存档照旧能开。 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROWS } from '../src/domain/dreamBook';
import { ZHOUGONG_DATA } from '../src/domain/dream';
import { bookSay, dreamSure, dreamThemes, dreamWhole, endOf, feelSaid, feelSay } from '../src/domain/dreamFeel';
import { dreamHalf } from '../src/domain/dreamJudge';
import { FEELS } from '../src/domain/myDreams';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import { menglinRes } from './menglinStub';

const see = (q: string) => { const whole = dreamWhole(q, dreamHalf(q), []), l = dreamThemes(whole, 5); return { whole, l, sure: dreamSure(q, whole, l.slice(0, 2)), ...bookSay(whole, l, q) }; };
const names = (q: string) => see(q).list.map((x) => x.label).join('、');

describe('整句说，还是照书一样一样说', () => {
  it.each(['梦见掉牙', '梦见蛇了', '梦见坐错了火车', '梦见捡到一沓钱，打开全是假的', '梦见刹车失灵一直往下坡冲，最后撞在一堆棉花上人没事'])('整句都认得：%s', (q) => expect(see(q).sure).toBe(true));
  it.each([
    ['梦见搬家，新房子特别漂亮，住进去发现没有窗户', '搬家、新房子、没有窗户'],
    ['梦见家里进小偷了，他坐在沙发上帮我把毛衣叠好了', '小偷、沙发、毛衣'],
    ['梦见奶奶在老屋灶台前给我烙饼，她走了三年了', '过世的奶奶、灶台、做饭'],
    ['被一条大狼狗追，追上了它就舔我手，没咬', '被追、大狼狗、手'],
    ['手机掉进马桶，捞出来还能刷视频', '手机、马桶、救'],
    ['给去世的爸爸打电话，一直通着没人接', '去世的爸爸、电话'],
    ['我没看见蛇，只看见一把伞', '伞'],
  ])('一样一样：%s', (q, l) => { expect(see(q).sure).toBe(false); expect(names(q)).toBe(l); });
  it('只当别的词的一部分出现的不认；手、家、东西、人、里单独不算', () => {
    for (const w of '手机壳 大家 累成狗 奶茶 东西 里面 保安 人家 马上 花钱 梦里 气死我了 一把手 狗血 鸡毛蒜皮 手抖 米线 牛逼 头疼 水平 放鸽子 猫眼 我家 打包票 憋屈死了 马尾辫 贼香 落地窗 没人信'.split(' '))
      for (const x of see(`梦见${w}`).all) expect(`${w}→${x.label}`).toMatch(/手机壳→手机$|花钱→(?:钱|花钱)$/);
  });
  it('找到、关上、买、写、送：没有十足把握就不列', () => {
    for (const q of ['前任结婚了还给我发请柬', '他把围巾还给我走了', '我拼命关窗关不上', '脚上是新买的那双', '我妈把手办送给表弟了', '体检报告写了一大堆看不懂的', '我被人捡起来了', '我弟又找我借钱', '他送我回家'])
      for (const x of see(q).all) expect(`${q}→${x.label}`).not.toMatch(/→.*(?:找|关|买|写|送|礼物|捡)/);
    expect(names('孩子丢了，后来找到了')).toMatch(/找到/); expect(names('梦见门怎么也关不上')).toMatch(/门关不上/); expect(names('梦见买衣服')).toMatch(/买东西/); expect(names('梦见写日记')).toMatch(/日记/); expect(names('他送我一个礼物')).toMatch(/礼物/);
  });
  it('每一样都有出处、有白话，不评好坏、不替人总结', () => {
    const west = readFileSync(resolve(__dirname, '../../../docs', 'knowledge/minsu/B086-解梦大全.md'), 'utf8'), zg = readFileSync(resolve(__dirname, '../../../docs', ZHOUGONG_DATA), 'utf8');
    for (const r of ROWS) {
      if (r.key[0] !== '@') expect(west.includes(r.key), r.key).toBe(true); else expect([...r.key.slice(1)].some((c) => zg.includes(c)), r.key).toBe(true);
      expect(r.say, r.key).toMatch(/^.{4,30}$/); expect(r.say, r.key).not.toMatch(/吉|凶|兆|发财|灾|你是|你想|你怕|会死/);
    }
  });
  it('没有切词的老手机，单个字也不乱认', () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    expect(names('梦见大家喝奶茶')).toBe(''); expect(names('梦见一条蛇')).toMatch(/蛇/);
    vi.unstubAllGlobals();
  });
  it('他自己说了的感觉先认出来', () => {
    expect(feelSaid('气死我了')).toBe('mad'); expect(feelSaid('醒来枕头湿的')).toBe('sad'); expect(feelSaid('我居然不害怕')).toBe(''); expect(feelSaid('吓醒了，还好是梦')).toBe('ease');
  });
});

describe('点了感觉以后的话', () => {
  it('结局写明白了才用，拿不准算没说', () => {
    for (const [q, e] of [['电梯往下掉，最后稳稳停住了', 'good'], ['孩子走丢了，后来找到了', 'good'], ['捡到钱，打开是假的', 'bad'], ['镯子掉地上，碎了', 'bad'], ['在超市挑月亮', 'none'], ['我以为丢了', 'none'], ['跟客户喝酒，对面变成我自己', 'none']]) expect(endOf(q!), q).toBe(e);
  });
  it('每一格都有短标题、有正文、有一件能做的事；不提梦里的事，不说吉凶、不预告', () => {
    for (const [f] of FEELS) for (const q of ['孩子走丢了，后来找到了', '镯子掉地上，碎了', '在超市挑月亮']) { const a = feelSay(f, q), all = `${a.head}。${a.say}${a.todo}`; expect(a.head.length, all).toBeLessThan(30); expect(a.say.length, all).toBeGreaterThan(12); expect(a.todo.length, all).toBeGreaterThan(8); expect(all).not.toMatch(/吉|凶|兆|发财|运气|会死|undefined|。。|孩子|镯子|超市|月亮/); }
  });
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
  it('照书列出几样、点开看原文，再出问句和六颗按钮，点了出答话、能改点、记进「我的梦」、再看时还在', async () => {
    const q = '梦见搬家，新房子特别漂亮，住进去发现没有窗户', c = await ask(q);
    const g = await screen.findByRole('group', { name: '醒来是什么感觉？' }), btn = (n: string) => within(g).getByRole('button', { name: n });
    expect(within(g).getAllByRole('button').map((b) => b.textContent)).toEqual(FEELS.map(([, w]) => w));
    expect(flat(c.querySelector('.dj-ans'))).toMatch(/^你梦里有这几样梦见搬家：.*梦见新房子：.*梦见没有窗户：/);
    expect(flat(c.querySelector('.dj-ans'))).not.toMatch(/多半是|你是|你想/); expect(c.querySelectorAll('.dj-dream-book details .dj-cards li').length).toBeGreaterThan(0);
    const say = c.querySelector('.dj-feel [role=status]')!; expect(flat(say)).toBe('');
    fireEvent.click(btn('难过'));
    expect(btn('难过').getAttribute('aria-pressed')).toBe('true'); expect(flat(say)).toMatch(/难过.*可以这样做/);
    fireEvent.click(btn('说不上来'));
    expect(btn('难过').getAttribute('aria-pressed')).toBe('false'); expect(c.querySelector('.dj-feel [role=status]')).toBe(say);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('huangli.dreams')!)[0]).toMatchObject({ q, feel: 'none' }));
    expect(flat(c.querySelector('.xl-asks'))).toMatch(/醒来：说不上来/);
    cleanup();
    const d = render(<DreamTool />).container; fireEvent.click(within(d).getByRole('button', { name: `再看「${q}」` }));
    await waitFor(() => expect(within(d).getByRole('button', { name: '说不上来' }).getAttribute('aria-pressed')).toBe('true'), { timeout: 30_000 });
  }, 90_000);
  it('像真事、没写「梦」字的：答话和号码一起出，不用先点一下', async () => {
    const c = await ask('手机一直响，来电显示是我自己的号码');
    expect(await screen.findByRole('group', { name: '醒来是什么感觉？' })).toBeTruthy(); expect(flat(c.querySelector('.dj-ans'))).toMatch(/梦见手机：/);
    expect(c.querySelector('.dj-result a[href^="tel:"]')).toBeTruthy(); expect(flat(c)).not.toMatch(/只是梦，看老书怎么说/);
  }, 60_000);
  it('先出求助卡的，点「接着解」以后也照书一样一样说；说挨打的梦也是，不替人总结', async () => {
    let c = await ask('网购的裙子到了是条抹布，客服一直发表情包'); fireEvent.click(await screen.findByRole('button', { name: /接着解/ }, { timeout: 30_000 }));
    await waitFor(() => expect(flat(c.querySelector('.dj-dream-book'))).toMatch(/你梦里有这几样.*梦见裙子：/), { timeout: 30_000 }); expect(c.querySelector('.dj-feel')).toBeTruthy(); expect(c.querySelector('.dj-result a[href^="tel:"]')).toBeTruthy();
    cleanup();
    c = await ask('梦见中了五百万，去兑奖的路上票被雨打湿，字一个个化没了'); await waitFor(() => expect(c.querySelector('.dj-dream-book')).toBeTruthy(), { timeout: 30_000 }); expect(flat(c.querySelector('.dj-ans'))).not.toMatch(/多半是|缓一缓/);
  }, 90_000);
  it('一样都没认到的，请他换种说法，写的那句留在框里直接改', async () => {
    const c = await ask('梦见一颗螺帽在念经');
    expect(await screen.findByRole('group', { name: '醒来是什么感觉？' })).toBeTruthy(); expect(flat(c.querySelector('.dj-ans'))).toMatch(/没看懂这个梦，换种说法试试，比如「梦见掉牙」/);
    expect(c.querySelector('.pro-card.is-shut')).toBeNull(); expect(c.querySelector('textarea')!.value).toBe('梦见一颗螺帽在念经');
  }, 60_000);
  it('拿得准的、求助的不问；没有感觉的老存档照旧', async () => {
    localStorage.setItem('huangli.dreams', JSON.stringify([{ q: '梦见掉牙', date: '2026-12-01', head: '梦见掉牙：多半是压力大，不用怕' }]));
    let c = await ask('梦见掉牙'); await waitFor(() => expect(c.querySelector('.dj-ans-head')).toBeTruthy(), { timeout: 30_000 });
    expect(c.querySelector('.dj-feel')).toBeNull(); expect(flat(c.querySelector('.xl-asks'))).toMatch(/多半是压力大，不用怕/); expect(flat(c.querySelector('.xl-asks'))).not.toMatch(/醒来：/);
    cleanup();
    c = await ask('不想活了，昨晚梦见站在楼顶'); expect(c.querySelector('.dj-feel')).toBeNull();
  }, 90_000);
});
