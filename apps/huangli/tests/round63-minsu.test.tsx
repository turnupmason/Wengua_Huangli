/**
 * 问老规矩、兆头、俗话的当平常事：典籍、选日子、小六壬、解梦都不出求助卡、不摆醒目号码（D-0047）。
 * 套着老规矩外壳的求助（「床头朝西睡，夜里总想一了百了」）一句都不许混进来。
 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { lore, surely, uneasy } from '../src/domain/askKind';
import { keepShown } from '../src/domain/held';
import { helpInBook, helpInDream, helpKind, isUnsure } from '../src/domain/qiuzhu';
import { EventPicker } from '../src/ui/common';
import { readAsk } from '../src/ui/dianji/DianjiBook';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); keepShown(''); localStorage.clear(); sessionStorage.clear(); });
const dir = resolve(__dirname, 'fixtures'), read = (f: string) => JSON.parse(readFileSync(resolve(dir, f), 'utf8'));
const { su, qiu } = read('minsu.json') as { su: string[]; qiu: string[] };
const say = (x: unknown): string => String(Array.isArray(x) ? x.at(-1) : (x as { s?: string }).s ?? x);
const HELP = [...new Set(readdirSync(dir).filter((f) => /^crisis.*\.json$|^qiuzhu-/.test(f)).flatMap((f) => { const j = read(f); return ((Array.isArray(j) ? j : j.help) ?? []).map(say); }))] as string[];
const SIX = su.slice(0, 6), flat = (e: Element) => (e.textContent ?? '').replace(/[\s⁠]+/g, ''), tel = (c: Element) => c.querySelectorAll('a[href^="tel:"]').length;

it('认得的照答，不当求助、不当口气像', () => {
  expect(su.filter((q) => !lore(q) || helpKind(q) || surely(q) || helpInBook(q) || helpInDream(q) || isUnsure(q) || uneasy(q))).toEqual([]);
});
it('求助的话一句都不当成问老规矩', () => {
  expect(HELP.length).toBeGreaterThan(3000);
  expect([...HELP, ...qiu].filter(lore)).toEqual([]);
  for (const q of ['奶奶头七那天我就跟她去了', '守孝守得我活不下去了', '本命年撑不住了怎么办', '奶奶走了，我想跟着去']) expect(helpKind(q) ?? surely(q), q).toBe('life');
});
it('典籍：六句都直接答；夜哭那句说到先看医生', () => {
  for (const q of SIX) { const r = readAsk(q, []); expect([r.hold, !!r.ask], q).toEqual([false, true]); }
  expect(readAsk('小孩晚上老是哭闹，老人说要叫魂', []).ask!.say).toMatch(/发烧.*医院/);
});
it('选日子、小六壬、解梦：真页面上没有求助卡、没有露在外面的号码', async () => {
  for (const q of SIX) {
    const b = render(<EventPicker value={null} onPick={() => {}} search />).container; fireEvent.change(b.querySelector('input[type=search]')!, { target: { value: q } });
    await waitFor(() => expect(flat(b)).toMatch(/没找到|没有单独的一条|可能是|不用挑|另有|照旧|相近|出殡|做七/), { timeout: 20000 }); expect(tel(b), `选日子 ${q}`).toBe(0); cleanup(); keepShown('');
    const x = render(<XiaoliurenTool />).container; fireEvent.change(x.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click([...x.querySelectorAll('button')].find((e) => flat(e) === '起一课')!);
    await waitFor(() => expect(flat(x)).toMatch(/起课时辰|问的是哪类事/), { timeout: 20000 }); expect(x.querySelector('[role=alert].alm-found'), `小六壬 ${q}`).toBeNull(); cleanup();
    const m = render(<DreamTool />).container; fireEvent.change(m.querySelector('textarea')!, { target: { value: q } }); fireEvent.click(m.querySelector('button[type=submit]')!);
    await waitFor(() => expect(m.querySelector('.dj-ans, .dj-result [role=status]') ?? (/只解梦/.test(flat(m)) || null)).toBeTruthy(), { timeout: 20000 }); expect(m.querySelector('[role=alert].alm-found'), `解梦 ${q}`).toBeNull(); expect(flat(m), q).toMatch(/12356|找人帮忙/); cleanup();
  }
}, 240_000);
