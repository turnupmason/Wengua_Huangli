/** 第十一轮 D 组：小六壬、解梦页面上的样子。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';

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
    await screen.findByText(whole(/朋友梦见掉牙/), undefined, { timeout: 15000 });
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
  it('没出生的不查；吓人的旧名字不当标题，收在「书里怎么说」；离开再回来记得', async () => {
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
