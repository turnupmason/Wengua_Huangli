/** 第六轮回归后修复（我家组·推算，r10）：I-07、I-23、I-28／第五轮 I-16、I-30、回归新发现。只改显示与说法，不改等级。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ShareButtons } from '../src/ui/ShareButtons';
import Tools, { westKeep } from '../src/ui/dianji/Tools';
import { LOOSE, matchZhougong, type DreamSymbol, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';
import { menglinRes } from './menglinStub';

const DOCS = resolve(__dirname, '../../../docs');
const doc = (p: string) => readFileSync(resolve(DOCS, p), 'utf8');
const zg: ZhougongEntry[] = JSON.parse(doc('sources/data/B097-zhougong.json')).entries;

describe('I-07：只沾到一个字的句子不算「最贴近」、不进总评', () => {
  it('开新车撞墙：鹤驾车只沾到「车」，不算进「对上 N 句」', () => {
    const q = '梦见自己开新车撞到了墙，车没事';
    const es = matchZhougong(zg, q);
    const he = es.find((e) => e.ju === '鹤驾车主征代事');
    if (he) expect(LOOSE.has(he)).toBe(true);
    const close = es.filter((e) => !LOOSE.has(e)).length;
    // 第八轮 P4（x6-T1）：撞墙、撞到的车不再配书里车的句子，可能一句都不列（原断言只认「没有贴近的句子」）
    if (!close) expect(oldSay(q).tone).toBe(''); // 没有贴近的句子就不判好坏
  });
  it('飞起来：不配「蚤飞不茧」（蚕飞）当贴近的句子，总评不说好兆头', () => {
    const q = '梦见自己飞起来';
    const es = matchZhougong(zg, q);
    expect(es.filter((e) => !LOOSE.has(e)).map((e) => e.ju)).not.toContain('蚤飞不茧主小吉');
    expect(oldSay(q).tone).not.toBe('吉');
  });
});

const SYMBOLS: DreamSymbol[] = [
  { name: '火车', theme: '', text: '弗洛伊德：火车(男生殖器)过隧道(女生殖器)代表性交。梦见火车，表示你正在走的人生道路。' },
  { name: '情人', theme: '', text: '梦见漂亮情人代表内心顿悟、接受自我价值。' },
];
describe('I-28、第五轮 I-16：解梦复制文字与页面同一份', () => {
  let copied = '';
  beforeEach(() => {
    localStorage.clear();
    copied = '';
    Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => void (copied = t) }, configurable: true });
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const ml = menglinRes(url);
      if (ml) return ml;
      if (url.includes('/api/knowledge/dream')) return new Response(JSON.stringify({ symbols: SYMBOLS }), { status: 200, headers: { 'content-type': 'application/json' } });
      const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (m) return new Response(JSON.stringify({ path: m[1], text: doc(m[1]) }), { status: 200, headers: { 'content-type': 'application/json' } });
      return new Response('{}', { status: 404 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());
  const dream = async (q: string) => {
    render(<Tools id="jiemeng" />);
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: q } });
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await screen.findByRole('button', { name: '复制文字' }, { timeout: 8000 });
    fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
    await waitFor(() => expect(copied).not.toBe(''));
  };
  it('支持系统分享时也只复制梦境，权限拒绝后能重试', async () => {
    const share = vi.fn();
    const writeText = vi.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Tools id="jiemeng" />);
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '梦见坐火车赶不上车' } });
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await screen.findByText(/分享会带上你写的梦/);
    const copy = screen.getByRole('button', { name: '复制文字' });
    fireEvent.click(copy);
    await screen.findByText(/没能复制/);
    fireEvent.click(copy);
    await screen.findByText(/已复制/);
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('梦：梦见坐火车赶不上车'));
    expect(share).not.toHaveBeenCalled();
  });
  it('日签复制失败时不弹出分享面板', async () => {
    const share = vi.fn();
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<ShareButtons text={() => '测试文字'} />);
    fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
    await screen.findByText(/没能复制/);
    expect(share).not.toHaveBeenCalled();
  });
  // 第十轮 F3（p21-10）：分享先给结论和白话，不再逐部书各抄一句；仍须和页面答案卡同一份
  it('火车：复制的是页面答案卡那几句，不带折起的弗洛伊德', async () => {
    await dream('梦见坐火车赶不上车');
    for (const s of ['.dj-dream-book summary', '.dj-dream-book > p:not(.dj-ans-head)'] /* 照书一样一样说（解梦第三批） */) {
      const el = document.querySelector(s);
      expect(el, s).toBeTruthy();
      expect(copied.replace(/\s/g, '')).toContain(el!.textContent!.replace(/\s/g, ''));
    }
    expect(westKeep(SYMBOLS[0])).not.toMatch(/弗洛伊德/);
    expect(copied).not.toMatch(/弗洛伊德|生殖器|性交/);
    // 页面正文同一句只出现一次（折起的另列）
    expect(document.body.textContent!.split('表示你正在走的人生道路').length - 1).toBe(1);
  });
  it('前任：复制的不是「漂亮情人顿悟」，是页面那句白话', async () => {
    await dream('梦见前任');
    expect(copied).not.toContain('顿悟');
    expect(copied).toContain('梦见前任：多半是那段日子还没放下');
    expect(copied).not.toContain('梦里的情人');
  });
});

describe('I-23 与合婚切套（回归新发现）', () => {
  const bodies: string[] = [];
  const w1 = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: '小唐', birth: '1990-08-20', nvBirth: '2001-03-15', noHouse: true };
  const bama = { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-08-20', nvBirth: '1964-11-03' };
  beforeEach(() => {
    localStorage.clear();
    bodies.length = 0;
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = decodeURIComponent(String(u));
      bodies.push(`${url} ${String(init?.body ?? '')}`);
      const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (m) return new Response(JSON.stringify({ path: m[1], text: doc(m[1]) }), { status: 200, headers: { 'content-type': 'application/json' } });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());
  it('I-23：用「我家」准备结婚两人的生日合婚，数选日子里的天数时带两人的生年（和选日子同一口径）', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [w1] }));
    render(<Tools id="hehun" />);
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await screen.findByText(/几种老合婚法里/, undefined, { timeout: 8000 });
    await waitFor(() => expect(bodies.some((b) => b.includes('/api/almanac') && b.includes('"brideGz":"辛巳"') && b.includes('"groomGz":"庚午"'))).toBe(true));
  });
  it('切「哪一套」后生日框换成那一套的', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [w1, bama] }));
    render(<Tools id="hehun" />);
    expect((screen.getByLabelText('男方出生日期') as HTMLInputElement).value).toBe('1990-08-20');
    fireEvent.click(screen.getByRole('button', { name: '爸妈家' }));
    await waitFor(() => expect((screen.getByLabelText('男方出生日期') as HTMLInputElement).value).toBe('1962-08-20'));
    expect((screen.getByLabelText('女方出生日期') as HTMLInputElement).value).toBe('1964-11-03');
  });
});
