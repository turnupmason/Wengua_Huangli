/** 头一回来先摆的那一屏：谁有、谁没有；换到真页面时等的时候点过的补点一下（2026-12-25 慢网，scripts/build-first.ts）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_PAGES } from '../scripts/first-pages';
import { firstShown, takeOver } from '../src/services/first';

type Boot = { on?: boolean; off?: boolean; ready: Promise<boolean>; tap?: [string, number] };
const g = globalThis as unknown as { __first?: Boot };
const hint = (conf = `first-x,${Intl.DateTimeFormat().resolvedOptions().timeZone}`) => readFileSync(resolve('scripts/first-hint.js'), 'utf8')
  .replace('__FIRST__', conf).replace("'__PAGES__'", JSON.stringify(FIRST_PAGES)).replace("'__FIRST_CSS__'", '{"today":[],"pick":[]}');
const PAGE = (n: string) => `<div class="app"><main><button>展开</button><button>展开</button><p>${n}今天适合收拾屋子，大事另挑日子，这一句要够长才算画好了，再多写几个字凑到四十个。</p></main></div>`;
const run = async (conf?: string) => {
  new Function(hint(conf))();
  const css = document.querySelector('link[data-boot-css]')!;
  css.dispatchEvent(new Event('load'));
  await vi.waitFor(async () => { await Promise.resolve(); if (g.__first && !g.__first.on) throw Error('还没摆'); }, { timeout: 300 }).catch(() => {});
  return document.getElementById('first');
};
beforeEach(() => {
  localStorage.clear(); delete g.__first; delete document.documentElement.dataset.first;
  Object.defineProperty(window, 'innerWidth', { value: 402, configurable: true });
  vi.stubGlobal('scrollTo', () => {}); window.scrollTo = () => {};
  history.replaceState(null, '', '#/today');
  document.body.innerHTML = '<div id="root"><div class="boot"><div class="boot-main"><p role="status">正在加载黄历…</p></div></div></div><link data-boot-css>';
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ at: Array(24).fill(0), html: [PAGE('')] }))));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('先摆的第一屏', () => {
  it('什么都没存过的手机：摆上；今日、选日子、理发、搬家四页都有', async () => {
    for (const h of ['', '#/today', '#/pick', '#/pick?e=titou', '#/pick?e=banjia']) {
      document.getElementById('first')?.remove(); delete g.__first; history.replaceState(null, '', location.pathname + h);
      expect((await run())?.textContent, h).toContain('今天适合收拾屋子');
    }
  });
  it('存过东西的、别的页、别的时区、宽屏、没跑 build-first 的，都不摆', async () => {
    localStorage.setItem('huangli.jia.v2', '{}'); expect(await run()).toBeNull();
    localStorage.clear(); localStorage.setItem('wengua.web.theme', 'dark'); expect(await run()).not.toBeNull(); // 官网选过深色的照样是新人
    document.getElementById('first')!.remove(); delete g.__first;
    localStorage.clear(); history.replaceState(null, '', '#/pick?e=jiaqu'); expect(await run()).toBeNull();
    history.replaceState(null, '', '#/today'); expect(await run('first-x,Asia/Nowhere')).toBeNull();
    expect(await run('__FIRST__')).toBeNull();
    Object.defineProperty(window, 'innerWidth', { value: 1200, configurable: true }); expect(await run()).toBeNull();
  });
  it('脚本先到的就不摆了', async () => {
    new Function(hint())(); expect(firstShown()).toBe(false);
    document.querySelector('link[data-boot-css]')!.dispatchEvent(new Event('load')); await new Promise((r) => setTimeout(r, 30));
    expect(document.getElementById('first')).toBeNull();
  });
  it('等的时候点了：记着、说一声；真页面画出来就换，补点同一颗', async () => {
    const box = (await run())!, root = document.getElementById('root')!; expect(firstShown()).toBe(true);
    box.querySelectorAll('button')[1].click();
    expect(document.documentElement.dataset.first).toBe('wait');
    takeOver(root); await new Promise((r) => setTimeout(r, 80)); expect(document.getElementById('first')).not.toBeNull(); // 还没画好，不换
    root.innerHTML = PAGE('另一句：'); const hit: number[] = []; root.querySelectorAll('button').forEach((b, i) => { b.onclick = () => hit.push(i); });
    await vi.waitFor(() => { expect(document.getElementById('first')).toBeNull(); });
    expect(hit).toEqual([1]); expect(document.documentElement.dataset.first).toBeUndefined();
  });
  it('没点过的，字对上了才换', async () => {
    await run(); const root = document.getElementById('root')!; root.innerHTML = PAGE('正在看：'); takeOver(root);
    await new Promise((r) => setTimeout(r, 80)); expect(document.getElementById('first')).not.toBeNull();
    root.innerHTML = PAGE('') + '';
    await vi.waitFor(() => { expect(document.getElementById('first')).toBeNull(); });
  });
  it('随入口带的两个月历格不漏「能办的事不多」（空心点）', () => {
    expect(readFileSync(resolve('scripts/build-daily.ts'), 'utf8')).toMatch(/c\.baishi, \.\.\.\(c\.soft \? \[true\] : \[\]\)\]/);
    expect(readFileSync(resolve('vite.config.ts'), 'utf8')).toMatch(/baishi: c\[4\], \.\.\.\(c\[5\] && \{ soft: true \}\)/);
  });
});
