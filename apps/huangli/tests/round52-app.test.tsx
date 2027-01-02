/** 2026-12-26 iPhone 实拍走查（定版前）：推算各页改的，各留一条。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { plus } from '../src/domain/familyDays';
import { nextJi, zuoqi, zuoqiAhead } from '../src/domain/zuoqi';
import Tools from '../src/ui/dianji/Tools';
import { drafts } from '../src/ui/dianji/toolKit';

const DOCS = resolve(__dirname, '../../../docs');
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const bare = (s: string | null | undefined) => (s ?? '').replace(/[\s\u200b\u2060\ufeff]/g, '');
const result = () => bare(document.querySelector('.dj-result')?.textContent);
const open = (id: string) => render(<Tools id={id as Parameters<typeof Tools>[0]['id']} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const until = (s: string | RegExp) => waitFor(() => expect(result()).toMatch(s), { timeout: 20000 });
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getAllByLabelText(label)[0], { target: { value } });
const dates = () => [...document.querySelectorAll<HTMLInputElement>('input[type=date]')];

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); drafts.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), m = /\/api\/knowledge\/data\?p=(.+)$/.exec(decodeURIComponent(String(u)));
    if (m) return json({ path: m[1], text: readFileSync(resolve(DOCS, m[1]), 'utf8') });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return json(a.body, a.status);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); location.hash = ''; });

describe('做七：周年和三周年中间那年的忌日', () => {
  it('随便哪天过世、哪天来看：还没到的头一个就是下一个忌日或更早的做七，日子不重复', () => {
    for (let i = 0; i < 1500; i += 37) {
      const death = plus('2022-11-01', i);
      if (death > '2026-12-24') break;
      const xs = zuoqiAhead(zuoqi(death), death, '2026-12-24'), ds = xs.map((x) => x.date), ji = nextJi(death, '2026-12-24').date;
      expect(ds, death).toContain(ji);
      expect(new Set(ds).size, death).toBe(ds.length);
      expect(xs.every((x) => x.date >= '2026-12-24'), death).toBe(true);
    }
  });
  it('2025 年过世的：大字先说 2027 年忌日，加到日历的也有它', async () => {
    open('zuoqi');
    fireEvent.change(dates()[0], { target: { value: '2025-08-10' } });
    await press('排日期');
    await until(/下一个忌日：2027年7月20日/);
    expect(result()).toMatch(/2个日期：忌日、三周年/);
    expect(result()).not.toMatch(/每七天一次；日子是定的/);
  }, 30000);
});

describe('出行：先答填的钟点，方向上不挂「凶」', () => {
  it('不叫人改到当天；要避的时辰不写「四方都吉」', async () => {
    open('chuxing');
    fireEvent.change(dates()[0], { target: { value: '2026-12-27' } });
    fireEvent.change(document.querySelector('input[type=time]')!, { target: { value: '09:30' } });
    await press('看出行');
    await until(/12月27日：出行凶，能改就改到(?!12月24日)/);
    await waitFor(() => expect(bare(document.querySelector('.dj-ans-rows > div')?.textContent)).toMatch(/^你填的9点半/), { timeout: 15000 });
    expect(bare(document.querySelector('.dj-ans-rows > div')?.textContent)).toMatch(/巳时书上算这天的凶时，定了的照走/); // 下面时辰表写着凶时，上面不能只说照常走（2026-12-27 iPhone 实拍）
    for (const x of document.querySelectorAll('.cx-plan .is-xiong')) expect(bare(x.textContent)).toBe('不宜'); // 2026-12-27 起方向的「不宜」和安灶、修房同一个红底；等级「凶」不挂在方向上
    expect(result()).toContain('不讲究方向的，照常走');
    const off = [...document.querySelectorAll('tr.cx-off')];
    expect(off.length).toBeGreaterThan(0);
    for (const x of off) expect(bare(x.textContent)).not.toMatch(/都吉/);
  }, 40000);
});

describe('修房动土方位：说清管到哪天', () => {
  const see = async (who: () => void) => { open('xiufang'); who(); await press('看方位'); await waitFor(() => expect(result()).not.toBe(''), { timeout: 15000 }); };
  it('忌到 2月3日、4月5日起才行的，中间两个月也说；要化解的先指到自家那一节，点了就展开', async () => {
    await see(() => fireEvent.click([...document.querySelectorAll('.alm-jia-eight button')].find((b) => b.textContent === '北')!));
    await until(/4月5日到5月5日动，就没有这些忌；立春以后到那之前，每个月还另有忌/);
    const go = screen.getByRole('button', { name: '书上说的化解办法' }), box = [...document.querySelectorAll('details.dj-more2')].find((d) => bare(d.firstElementChild!.textContent).startsWith('书上说的化解办法')) as HTMLDetailsElement;
    expect(box.open).toBe(false);
    fireEvent.click(go);
    expect(box.open).toBe(true);
  }, 30000);
  it('看全年的吉方：写到哪天为止', async () => {
    await see(() => { fill(/^哪个月/, ''); fill(/^要动工的方位/, '辰'); });
    await until(/这话管到2027年2月3日/);
  }, 30000);
});

describe('房子朝向配日子', () => {
  it('推荐的那天冲谁当场说；原因只说一遍；不是今年的带年份', async () => {
    // 1.43.0 换例：推荐的从 1 月 15 日（成了凶）换成 1 月 14 日（癸巳，冲猪），妻子改属猪
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1994-06-15', nvBirth: '1995-09-03', shan: '子' }] }));
    open('zuoxiang');
    fill('要办的事', 'banjia');
    await press('看结果');
    await until(/最近2027年1月14日周四（冲妻子，当天留意即可）/);
    expect(bare(document.querySelector('.dj-ans')!.textContent).split('「空亡」日').length - 1).toBe(1);
    expect(result()).toMatch(/本来只够「平」，再加这一条就只算「凶」/);
  }, 40000);
  it('可选的日子按日期排；没填生日的不每行写一遍「可以办」；要避开的点一下就展开', async () => {
    open('zuoxiang');
    fill('要办的事', 'zhuangxiu');
    fireEvent.change(dates().at(-1)!, { target: { value: '2027-03-06' } });
    await press('看结果');
    await until(/2027年3月可选的日子/);
    const days = [...document.querySelectorAll('.dj-zx-days li')].map((x) => bare(x.textContent)), ns = days.map((x) => Number(/3月(\d+)日/.exec(x)![1]));
    expect(ns).toEqual([...ns].sort((a, b) => a - b));
    expect(days.join('')).not.toContain('日子本身可以办');
    fireEvent.click(screen.getByRole('button', { name: /看是哪几个/ }));
    expect((document.querySelector('details.dj-more2') as HTMLDetailsElement).open).toBe(true);
  }, 40000);
});

describe('宿曜、起名、文昌', () => {
  it('孩子的不说谈生意、谈婚事，性情说「长大以后」；看两个人的给两人都顺的日子', async () => {
    open('suyao');
    fill('本人生日', '2020-06-01');
    await press('看本命宿');
    await until(/这一周对你顺|这一周没有|要缓一缓/);
    expect(bare(document.querySelector('.dj-ans')!.textContent)).toContain('的人长大以后');
    const page = bare([...document.querySelectorAll('.dj-ans, .dj-todo, .dj-tt')].map((x) => x.textContent).join(''));
    expect(page.replace(/理发、搬家、签约.*?就好。/, '')).not.toMatch(/谈生意|谈婚事|报到/);
    cleanup(); drafts.clear();
    open('suyao');
    fill('本人生日', '1996-06-15'); fill('对方生日', '1994-06-15');
    await press('看本命宿');
    await until(/这一周(你们两人都顺的日子：|没有两人都顺的日子)/);
  }, 60000);
  it('笔画查不到、读音有的字照常评读音，不说「字库」', async () => {
    open('qiming');
    await waitFor(() => screen.getByLabelText('姓'), { timeout: 15000 });
    fill('姓', '赵'); fill(/^名（选填）/, '龘');
    await press('看结果');
    await until(/「龘」这个字的笔画查不到/);
    expect(bare(document.querySelector('.dj-ans')!.textContent)).toContain('读音顺口');
    expect(result()).not.toMatch(/字库|看不了/); expect(result()).toContain('dá');
  }, 40000);
  it('摘要带上想要的字；配得少的说为什么少、怎么多看', async () => {
    open('qiming');
    await waitFor(() => screen.getByLabelText('姓'), { timeout: 15000 });
    fill('姓', '刘'); fill('男孩还是女孩', '女'); fill(/^想要的字/, '安');
    await press('看结果');
    await waitFor(() => expect(bare(document.body.textContent)).toContain('刘姓，女孩，想要「安」'), { timeout: 20000 });
    expect(result()).toMatch(/带「安」字的名字里合得上的就这么多。想多看几个，去掉「安」再看/);
  }, 60000);
});
