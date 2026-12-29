// @vitest-environment jsdom
/** 弹了求助卡，点「接着解」：说得到他那个梦，不是只有一句「缓一缓」；寻死的照旧不解。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import { menglinRes } from './menglinStub';

const flat = (el: Element) => (el.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');
beforeEach(() => {
  localStorage.clear(); Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('fetch', async (u: string) => { const url = decodeURIComponent(String(u)), data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url); return menglinRes(url) ?? (data ? Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]!), 'utf8') }) : url.includes('/api/knowledge/dream') ? Response.json({ symbols: [] }) : new Response('{}', { status: 403 })); });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const ask = (q: string) => {
  const c = render(<DreamTool />).container;
  fireEvent.change(c.querySelector('textarea')!, { target: { value: q } });
  fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '解梦')!);
  return c;
};
const goOn = (c: Element) => [...c.querySelectorAll('button')].find((b) => /只是梦|接着解|是梦里的/.test(b.textContent ?? ''));

describe('求助卡后面接着解', () => {
  it.each([
    ['掉进河里了不会游泳，一直往下沉，然后发现水才到膝盖', /梦见落水/],
    ['家里着火了，我第一个抢的是猫，没抢户口本', /着火|着急/],
    ['孩子丢了，最后在滑梯那找到了', /梦见丢了.*梦见找到/],
    ['被困在电梯里出不去', /困/],
    ['梦见孩子发烧，抱着往医院跑', /梦见孩子.*梦见生病/],
  ])('%s', async (q, want) => {
    const c = ask(q);
    await waitFor(() => expect(goOn(c) ?? c.querySelector('.dj-result')).toBeTruthy(), { timeout: 30_000 });
    const go = goOn(c); if (go) fireEvent.click(go);
    await waitFor(() => expect(flat(c.querySelector('.dj-result')!)).toMatch(want), { timeout: 30_000 });
  }, 60_000);
});
