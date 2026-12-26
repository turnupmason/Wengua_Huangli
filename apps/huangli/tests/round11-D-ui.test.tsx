/** 第十一轮 D 组：小六壬、解梦页面上的样子。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { lunarOf, xiaoliuren } from '../src/domain/xiaoliuren';
import { whole } from './whole';
import { menglinRes } from './menglinStub';

const SYMBOLS = [
  { name: '孩子', theme: '人物与角色', text: '感情需要；创伤性心理医疗：失去孩子的父母常梦见孩子，反映悲恸，直到接受事实。' },
  { name: '处女', theme: '人物与角色', text: '纯洁、无邪的象征；也可代表不孕。' },
];
const DOCS = resolve(__dirname, '../../../docs');
const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    const url = decodeURIComponent(String(u));
    const ml = menglinRes(url);
    if (ml) return ml;
    if (url.includes('/api/knowledge/dream')) return json({ symbols: SYMBOLS });
    const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
    return m ? json({ path: m[1], text: readFileSync(resolve(DOCS, m[1]), 'utf8') }) : new Response('{}', { status: 404 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });
const dream = (t: string) => {
  render(<Tools id="jiemeng" trial />);
  fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: t } });
  fireEvent.click(screen.getByRole('button', { name: '解梦' }));
};

describe('人命、看病的事（r28-1）', () => {
  it.each(['孩子发烧要不要去医院', '活着没意思，想死', '老公又打我怎么办', '要不要借网贷炒股'])('小六壬问「%s」：不起课、不扣次数、不记占问、没有分享', async (q) => {
    render(<Tools id="xiaoliuren" trial />);
    fireEvent.change(screen.getByPlaceholderText(/面试能不能过/), { target: { value: q } });
    fireEvent.click(screen.getByRole('button', { name: '起一课' }));
    await screen.findByRole('alert');
    const t = document.querySelector('.dj-result')!.textContent!;
    expect(t).not.toMatch(/大安|留连|速喜|赤口|小吉|空亡|吉凶一览/);
    expect(screen.queryByRole('button', { name: '分享图片' })).toBeNull();
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
    expect(localStorage.getItem('huangli.asks')).toBeNull();
  });
  it('解梦：写自己的念头，只给求助办法', async () => {
    dream('活着没意思，想死');
    await screen.findByText(whole(/别一个人扛着/));
    expect(document.querySelector('.dj-ans')).toBeNull();
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
  });
  it('解梦：梦见跳楼，照常给一段温和的话，下面附求助办法，不摆老书、不出分享', async () => {
    dream('梦见有人跳楼');
    await screen.findByText(whole(/不是预告/), undefined, { timeout: 15000 });
    expect(document.querySelector('.dj-ans')).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/别一个人扛着/);
    expect(screen.queryByText(whole(/老书的原话/))).toBeNull();
    expect(screen.queryByRole('button', { name: '分享图片' })).toBeNull();
  }, 30000);
});

describe('解梦：我的梦、朋友的链接、孕妇（r21-7、r38-2、r40-2）', () => {
  it('孕妇梦见生孩子：不出丧子那句、不叫去验孕；记进「我的梦」，再看不算次数', async () => {
    localStorage.setItem('huangli.jia.v1', JSON.stringify({ pregnant: true }));
    dream('生了个女儿');
    await screen.findByText(whole(/多半是有新的事在开头/), undefined, { timeout: 15000 });
    const t = document.body.textContent!;
    expect(t).not.toMatch(/失去孩子|悲恸|不孕|验孕/);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('huangli.dreams')!)).toMatchObject([{ q: '生了个女儿' }]));
    const before = localStorage.getItem('huangli.toolTrial');
    fireEvent.click(screen.getByRole('button', { name: '再看「生了个女儿」' }));
    expect(localStorage.getItem('huangli.toolTrial')).toBe(before);
  }, 30000);
  it('朋友的链接：先看朋友的梦，不扣次数、不记进我的梦', async () => {
    location.hash = `#/tuisuan/jiemeng?from=1&q=${encodeURIComponent('掉牙')}`;
    render(<Tools id="jiemeng" trial />);
    await screen.findByText(whole(/朋友分享给你的梦/), undefined, { timeout: 15000 });
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
    expect(localStorage.getItem('huangli.dreams')).toBeNull();
  }, 30000);
  it('没对上的不扣次数', async () => {
    dream('嗯嗯啊');
    await screen.findByText(whole(/没对上你写的梦/), undefined, { timeout: 15000 });
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
  }, 30000);
});

describe('小儿关煞（r40-3、r23-10、r13-9）', () => {
  const box = (t: 'date' | 'time') => document.querySelector<HTMLInputElement>(`input[type=${t}]`)!;
  it('没出生的不查；吓人的旧名字不当标题，收在「两部古书怎么说」；离开再回来记得', async () => {
    const { unmount } = render(<Tools id="guansha" />);
    fireEvent.change(box('date'), { target: { value: '2099-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    expect(document.body.textContent).toMatch(/还没出生的不查/);
    fireEvent.change(box('date'), { target: { value: '2014-06-20' } }); // 甲午年辰时：短命关
    fireEvent.change(box('time'), { target: { value: '08:00' } });
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    const shown = document.querySelector('.dj-result')!.cloneNode(true) as HTMLElement;
    const folded = [...shown.querySelectorAll('details')].map((d) => (d.remove(), d.textContent)).join('');
    expect(folded).toContain('短命关');
    expect(shown.textContent).not.toMatch(/短命|阎王|鬼门|撞命|五鬼/);
    expect(JSON.parse(localStorage.getItem('huangli.guansha.last')!)).toMatchObject({ date: '2014-06-20', time: '08:00' });
    unmount();
  });
});

describe('同一屏不说两样（说法总检查归 D 的两条）', () => {
  it('林知远：笔画数吉、三才凶，头一句合起来说清、说怎么取舍，不单报「都是吉数」', async () => {
    render(<Tools id="qiming" />);
    fireEvent.change(screen.getByPlaceholderText('如：张、欧阳'), { target: { value: '林' } });
    fireEvent.change(screen.getByLabelText(/^名（选填）/), { target: { value: '知远' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    const t = (await waitFor(() => { const el = document.querySelector('.dj-ans'); expect(el).toBeTruthy(); return el!; }, { timeout: 15000 })).textContent!;
    expect(t).toMatch(/笔画数都吉，三才（这三个数的五行搭配）配得不好，书里算凶。有两本起名书说三才不如笔画数要紧，不必为它改名/);
    expect(t).not.toContain('都是吉数');
  }, 30000);
  it('小六壬 23 点后：写明这一课按哪部书、和今日页的时辰盘是两种算法；别的时辰不提', () => {
    render(<Tools id="xiaoliuren" />);
    fireEvent.change(screen.getByPlaceholderText(/面试能不能过/), { target: { value: '' } }); // 草稿会带来上一条写的
    const time = document.querySelector('input[type=time]')!;
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-22' } });
    fireEvent.change(time, { target: { value: '23:20' } });
    expect(document.querySelector('.dj-tool')!.textContent).toMatch(/这一课按《鳌头通书》，23 点到 0 点仍算当天；今日页的时辰盘从 23 点起算明天的子时，是另一种算法/);
    fireEvent.click(screen.getByRole('button', { name: '起一课' }));
    expect(document.querySelector('.dj-ans')!.textContent).toMatch(/农历冬月十四，子时.*23 点到 0 点仍算当天/);
    fireEvent.change(time, { target: { value: '00:20' } });
    expect(document.querySelector('.dj-tool')!.textContent).not.toContain('这一课按《鳌头通书》');
  });
});

describe('小六壬先看问法（复走退回 r21-7）', () => {
  const ask = (q: string, time: string) => {
    render(<Tools id="xiaoliuren" />);
    fireEvent.change(screen.getByPlaceholderText(/面试能不能过/), { target: { value: q } });
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-22' } });
    fireEvent.change(document.querySelector('input[type=time]')!, { target: { value: time } });
    fireEvent.click(screen.getByRole('button', { name: '起一课' }));
    return { ans: document.querySelector('.dj-ans')!.textContent!, todo: [...document.querySelectorAll('.dj-todo li')].map((x) => x.textContent!) };
  };
  const daan = ['01:00', '03:00', '05:00', '07:00', '09:00', '11:00'].find((t) => { const l = lunarOf('2026-12-22', t); return xiaoliuren(l.month, l.day, l.zhi).gong.name === '大安'; })!;
  it('「要不要回他消息」得大安：答能不能做，不答人还没出门；有一条能照做的', () => {
    const { ans, todo } = ask('要不要回他消息', daan);
    expect(ans).toContain('大安：偏稳，不用赶');
    expect(ans).not.toMatch(/出门|动静/);
    expect(todo).toEqual([expect.stringContaining('拿不准的先问问人'), expect.stringContaining('照实际情况拿主意')]);
  });
  it('分不出类的说这一宫的大意；挑哪天的带去选日子', () => {
    expect(ask('今天运气怎么样', daan).ans).toContain('大安：平稳，照常就好');
    cleanup();
    const { ans, todo } = ask('什么时候搬家比较好', daan);
    expect(ans).toContain('一课答不了');
    expect(todo[0]).toBe('想挑哪一天，去选日子');
  });
});

describe('第一次要取资料：点下去马上有话，没取到能重试（复走退回）', () => {
  const fill: Record<string, () => void> = {
    jiemeng: () => fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '梦见蛇' } }),
    riqi: () => {},
    nianjing: () => {},
    qiming: () => {
      fireEvent.change(screen.getByPlaceholderText('如：张、欧阳'), { target: { value: '王' } });
      fireEvent.change(screen.getByLabelText(/^名（选填）/), { target: { value: '小明' } });
    },
  };
  it.each([['jiemeng', '解梦'], ['riqi', '看结果'], ['nianjing', '看结果'], ['qiming', '看结果']])('%s：慢的时候说正在查、按钮点不动；断网说是网络，重试后出结果', async (id, label) => {
    vi.resetModules();
    const { default: Fresh } = await import('../src/ui/dianji/Tools'); // 资料取过会记住，另起一份
    const good = globalThis.fetch;
    let mode: 'hang' | 'ok' = 'hang';
    const waiting: ((e: Error) => void)[] = [];
    vi.stubGlobal('fetch', vi.fn((u: string) => (mode === 'ok' ? good(u) : new Promise((_, no) => waiting.push(no)))));
    render(<Fresh id={id} />);
    await screen.findByRole('button', { name: label }, { timeout: 20000 }); // 每样各自成包（2026-12-25）：表单先到
    fill[id]();
    fireEvent.click(screen.getByRole('button', { name: label }));
    const btn = await screen.findByRole('button', { name: id === 'qiming' ? /^正在(取字|查)…$/ : '正在查…' });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByRole('status').map((x) => x.textContent).join('')).toContain('正在查');
    const cut = async () => { for (let i = 0; i < 40 && !screen.queryByRole('alert'); i++) { waiting.splice(0).forEach((no) => no(new TypeError('Failed to fetch'))); await act(() => new Promise((r) => setTimeout(r, 100))); } };
    await cut();
    expect(screen.getByRole('alert').textContent).toMatch(/没取到，网络可能断了或太慢/);
    expect(screen.getByRole('button', { name: label })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelector('.dj-result')!.textContent).toContain('正在查…');
    await cut(); // 又断一次，还能再试
    mode = 'ok';
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => expect(document.querySelector('.dj-ans')).not.toBeNull(), { timeout: 20000 });
    expect(screen.queryByRole('alert')).toBeNull();
  }, 60000);
});
