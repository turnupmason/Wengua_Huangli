/**
 * 第三十批第 1 组：发出去的地址。
 * iPhone 版页面开在 capacitor://localhost 里，照当前地址拼出来的链接别人打不开；
 * 复制的文字末尾那行、分享图上的二维码都走 shareBase()（App 里是 wengualabs.com/huangli/app/）。
 */
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { CARD_NOTE, shareCard } from '../src/ui/dianji/toolShare';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));
vi.mock('../src/services/api', async (orig) => ({ ...(await orig<typeof import('../src/services/api')>()), fetchYear: async () => ({ days: [] }) }));
vi.mock('../src/ui/dianji/toolShare', async (orig) => ({ ...(await orig<typeof import('../src/ui/dianji/toolShare')>()), shareCard: vi.fn(async () => '') }));

const APP = 'https://wengualabs.com/huangli/app/#/tuisuan/';
const got: string[] = [];
const real = window.location;
/** 把页面地址装成 iPhone 版的 capacitor://localhost（别的照旧）。 */
const inApp = () => vi.stubGlobal('location', new Proxy(real, {
  get: (t, k) => (k === 'protocol' ? 'capacitor:' : k === 'origin' ? 'capacitor://localhost' : k === 'pathname' ? '/' : Reflect.get(t, k)),
  set: (t, k, v) => Reflect.set(t, k, v),
}));
const lastLine = () => got.at(-1)!.split('\n').at(-1);
const copy = async (i: number) => { const n = got.length; fireEvent.click(screen.getAllByRole('button', { name: '复制文字' }).at(i)!); await waitFor(() => expect(got.length).toBe(n + 1)); return lastLine(); };

beforeEach(() => {
  localStorage.clear(); got.length = 0; Element.prototype.scrollIntoView = () => {};
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => void got.push(t) } });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); location.hash = ''; });

it('合婚：App 里复制的最后一行、分享图二维码都是 wengualabs.com 的地址', async () => {
  render(<Tools id="hehun" />);
  fireEvent.change(screen.getByLabelText('男方出生日期'), { target: { value: '1990-07-01' } });
  fireEvent.change(screen.getByLabelText('女方出生日期'), { target: { value: '1996-10-10' } });
  fireEvent.click(screen.getByRole('button', { name: '测算' }));
  const card = await screen.findByRole('button', { name: '分享图片' }, { timeout: 15000 });
  await waitFor(() => expect((card as HTMLButtonElement).disabled).toBe(false), { timeout: 15000 });
  expect(await copy(0)).toMatch(/^http:\/\/localhost.*#\/tuisuan\/hehun$/); // 网页上照当前地址
  inApp();
  expect(await copy(0)).toBe(`${APP}hehun`);
  expect(got.at(-1)!.split('\n').at(-2)).toBe(`（${CARD_NOTE}）`); // 原来文字写「传统合婚方法，仅作文化参考」，图底是另一句
  fireEvent.click(card);
  expect(vi.mocked(shareCard).mock.calls.at(-1)![0].qr!.url).toBe(`${APP}hehun`);
}, 40000);

it('起名：App 里看名字、收藏的名字两处复制，最后一行都是 wengualabs.com 的地址', async () => {
  render(<Tools id="qiming" />);
  fireEvent.change(screen.getByLabelText('姓'), { target: { value: '李' } });
  fireEvent.change(screen.getByLabelText(/^名（选填）/), { target: { value: '浩然' } });
  fireEvent.click(screen.getByRole('button', { name: '测算' }));
  await waitFor(() => expect(document.querySelector('.dj-share > button[aria-pressed]')).toBeTruthy(), { timeout: 15000 });
  fireEvent.click(document.querySelector('.dj-share > button[aria-pressed]')!); // 结果下面那颗「收藏」
  await waitFor(() => expect(screen.getAllByRole('button', { name: '复制文字' }).length).toBe(2));
  inApp();
  expect(await copy(0)).toBe(`${APP}qiming?from=1`); // 看名字；from=1：朋友点开写着「朋友在这里给孩子起了名」（round40-7b），不带名字和生日
  // 第四轮：分享图上总评一句一条（原来两句挤成六行一大段、末尾单带一个句号）
  fireEvent.click(screen.getAllByRole('button', { name: '分享图片' })[0]);
  const card = vi.mocked(shareCard).mock.calls.at(-1)![0];
  expect(card.lines.length).toBeGreaterThanOrEqual(2);
  for (const l of card.lines) expect(l).not.toContain('。');
  expect(card.lines.at(-1)).toMatch(/^总的看：/); // 第 33 批第 11 组：图上先说字义，末了一句总的看（原来第二条是「名字好不好，主要还在意思……」，和总评说重了）
  expect(got.at(-1)).toMatch(/^起名：李浩然/);
  expect(got.at(-1)!.split('\n').at(-2)).toBe(`（${CARD_NOTE}）`); // 复制的文字末尾和图底同一句（原来起名两处都没有这句）
  expect(await copy(1)).toBe(`${APP}qiming?from=1`); // 收藏的名字
  expect(got.at(-1)).toMatch(/^起名 · 收藏的名字/);
  expect(got.at(-1)!.split('\n').at(-2)).toBe(`（${CARD_NOTE}）`);
}, 40000);

it('关煞、迎亲：App 里复制的最后一行同样是 wengualabs.com 的地址', async () => {
  inApp();
  render(<Tools id="guansha" />);
  fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-06-01' } });
  fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
  expect(await copy(0)).toBe(`${APP}guansha`);
  // 末句：复制的文字和分享图底同一句（ShareBar 的 note）
  expect(got.at(-1)!.split('\n').at(-2)).toBe('（旧时民俗，和孩子的健康无关）');
  fireEvent.click(screen.getByRole('button', { name: '分享图片' }));
  expect(vi.mocked(shareCard).mock.calls.at(-1)![0].note).toBe('旧时民俗，和孩子的健康无关');
  cleanup();
  render(<Tools id="yingqin" />);
  fireEvent.change(screen.getByLabelText('新娘属相'), { target: { value: '子' } });
  fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2027-05-20' } });
  fireEvent.click(screen.getByRole('button', { name: '看方位' }));
  expect(await copy(0)).toBe(`${APP}yingqin`);
  expect(got.at(-1)!.split('\n').at(-2)).toBe(`（${CARD_NOTE}）`); // 没另写的用各处同一句
  fireEvent.click(screen.getByRole('button', { name: '分享图片' }));
  expect(vi.mocked(shareCard).mock.calls.at(-1)![0].note).toBeUndefined();
  expect(readFileSync(resolve(__dirname, '../src/ui/dianji/toolShare.ts'), 'utf8')).toContain('note: x.note'); expect(readFileSync(resolve(__dirname, '../src/domain/shareImage.ts'), 'utf8')).toMatch(/note \?\? CARD_NOTE/); // 图底：给了用给的，没给用同一句
});
