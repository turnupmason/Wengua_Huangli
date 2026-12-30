/** @vitest-environment jsdom
 * iPhone App 首版实拍（2026-12-27）：里面几页的返回固定在顶栏，每页底下不挂网站那一条；推算几处说法。资料都是虚构的。 */
import { readFileSync } from 'node:fs';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { hourRow } from '../src/domain/tripWay';
import { App } from '../src/ui/App';
import { setup } from './one-voice/kit';

let app = true;
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'prompt' }), getPending: async () => ({ notifications: [] }), addListener: async () => ({ remove: () => {} }) } }));
beforeAll(setup);
afterEach(() => { cleanup(); app = true; localStorage.clear(); });
const open = async (hash: string) => { cleanup(); location.hash = hash; await new Promise((r) => setTimeout(r, 20)); /* 换地址那一下的事件先过去，当成直接打开的 */ const { container } = render(<App />); await waitFor(() => expect(container.querySelector('main h1, main h2, .dj-page')).toBeTruthy(), { timeout: 60000 }); return container; };

it('App：推算、书、检索、「我的」里面几页，顶栏左边是「返回」，点了回上一层；几个栏目的首页还是品牌', async () => {
  for (const [hash, up] of [['#/dianji/book?b=B013', '#/dianji'], ['#/dianji/search?q=搬家', '#/dianji'], ['#/tixing', '#/wode'], ['#/renqing', '#/wode'], ['#/tuisuan/benming', '#/tuisuan'] /* 放最后：从推算点进书的，返回本来就回推算 */]) {
    const c = await open(hash), back = c.querySelector<HTMLElement>('.app-head button.app-brand');
    expect(back?.textContent, hash).toBe('‹ 返回');
    await act(async () => { back!.click(); });
    await waitFor(() => expect(location.hash).toBe(up));
  }
  // 从今日页的设置点进来的，回今日页（盲审二 s22m-7）
  const c = await open('#/today'); await act(async () => { location.hash = '#/tixing'; });
  await waitFor(() => expect(c.querySelector('.app-head button.app-brand')).toBeTruthy(), { timeout: 60000 });
  await act(async () => { c.querySelector<HTMLElement>('.app-head button.app-brand')!.click(); });
  await waitFor(() => expect(location.hash).toBe('#/today'));
  for (const hash of ['#/today', '#/tuisuan', '#/dianji', '#/pro', '#/wode']) expect((await open(hash)).querySelector('.app-head a.app-brand'), hash).toBeTruthy();
}, 200000);

it('公司名、联系、条款：App 里只在「我的」，别页留一句「仅供参考」；网页每页都有', async () => {
  const links = (c: Element) => c.querySelectorAll('.app-foot-links a').length;
  expect(links(await open('#/tuisuan'))).toBe(0);
  expect(document.querySelector('.app-foot')?.textContent).toContain('仅供参考');
  expect(links(await open('#/wode'))).toBeGreaterThan(2);
  app = false;
  const c = await open('#/tuisuan/benming');
  expect(links(c)).toBeGreaterThan(2);
  expect(c.querySelector('.app-head a.app-brand')).toBeTruthy();
}, 200000);

it('正文里那几处返回只在 App 里收起，网页照旧', () => {
  const css = readFileSync('src/redesign.css', 'utf8'); // 跟首屏一起到，不闪一下再收
  expect(css).toMatch(/\.native \.app :is\(\.app-back, [^)]*\) \{ display: none; \}/);
});

it('出行时辰表：凶时写「不拿来挑」，不写「不看方向」（和上面「照常走」不打架）', () => {
  expect(hourRow('寅', { say: '', zs: [], able: [], why: { 寅: '凶时' } })).toEqual({ off: true, say: '这天是凶时，不拿来挑' });
});
