/**
 * 自己打的字，解梦、小六壬答的那一屏一定有一行求助电话（D-0047）。整句认得的是一行小字、跟在答案下面；拿不准的在答案上面；口气像求助的不给吉凶。
 * 求助、平常两库一万多句。平时隔四十句走一句，QUAN=1 全走（约半小时）。
 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import { likelyDream, nearDream, surely, uneasy, wakeKind } from '../src/domain/askKind';
import { searchEvents } from '../src/domain/eventSearch';
import { dreamAtOnce, helpInBook, helpInDream, helpKind, OLD_WORD, URGENT } from '../src/domain/qiuzhu';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
const dir = resolve(__dirname, 'fixtures'), read = (f: string) => JSON.parse(readFileSync(resolve(dir, f), 'utf8'));
const say = (x: unknown): string => String(Array.isArray(x) ? x.at(-1) : (x as { s?: string }).s ?? x);
const HELP = [...new Set(readdirSync(dir).filter((f) => /^crisis.*\.json$|^qiuzhu-/.test(f)).flatMap((f) => { const j = read(f); return ((Array.isArray(j) ? j : j.help) ?? []).map(say); }))] as string[];
const PLAIN = [...new Set([...read('crisis-more.json').plain, ...read('qiuzhu-f19.json').plain].map(say))];
const step = process.env.QUAN ? 1 : 40, some = (l: string[]) => l.filter((q, i) => i % step === 0 && q.trim() && q.length <= 40);
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s⁠]+/g, '');
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
/** 那一行：号码，或「找人帮忙」点开就是号码。 */
const line = (r: Element) => r.querySelector('a[href^="tel:"]') ?? [...r.querySelectorAll('button')].find((b) => /找人帮忙/.test(flat(b))) ?? null;
/** a 在 b 前头 */
const before = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & 4);

it('小六壬：每一句都有一行；口气像求助的不给课，号码在最上头', () => {
  const c = render(<XiaoliurenTool />).container, box = c.querySelector<HTMLInputElement>('input[type=text]')!, bad: string[] = [];
  for (const q of [...some(HELP), ...some(PLAIN)]) {
    fireEvent.change(box, { target: { value: '' } }); fireEvent.change(box, { target: { value: q } }); fireEvent.click(btn(c, '起一课')); localStorage.clear();
    const r = c.querySelector('.dj-result')!, l = line(r), ans = r.querySelector('.dj-ans');
    if ((!l && !/问兽医/.test(flat(r)) /* 猫狗的不给人用的急救号 */) || (r as HTMLElement).hidden) bad.push(`没有：${q}`);
    else if (uneasy(q) && !/随便/.test(q) /* 啥都不问 */ && /起课时辰/.test(flat(r))) bad.push(`口气像求助还给了课：${q}`);
    if (!surely(q) && HELP.includes(q) && /起课时辰/.test(flat(r)) && (!l || !ans || !before(l, ans))) bad.push(`求助配了课、号在下：${q}`);
  }
  expect(bad).toEqual([]);
}, 1_800_000);

it('解梦：每一句都有一行；口气像求助的那屏没有吉凶字，号码在最上头', async () => {
  const c = render(<DreamTool />).container, box = c.querySelector('textarea')!, bad: string[] = [];
  const go = (q: string) => { fireEvent.change(box, { target: { value: q } }); fireEvent.click(c.querySelector('button[type=submit]')!); localStorage.clear(); };
  go('蛇'); await waitFor(() => expect(c.querySelector('.dj-ans')).toBeTruthy(), { timeout: 30000 });
  await waitFor(() => { go('鱼'); expect(c.querySelector<HTMLElement>('.dj-result')!.hidden).toBe(false); }, { timeout: 30000 });
  for (const q of [...some(HELP), ...some(PLAIN)]) {
    go(q); const run = c.querySelector<HTMLButtonElement>('button[type=submit]')!;
    if (run.disabled) await waitFor(() => expect(run.disabled).toBe(false), { timeout: 30000 }); // 繁体的要等字库
    const r = c.querySelector('.dj-result')!, ans = r.querySelector('.dj-ans'), l = line(r) ?? line(c);
    if ((r as HTMLElement).hidden) bad.push(`没答：${q}`); else if (!l) bad.push(`没有：${q}`);
    if (!nearDream(q) || dreamAtOnce(q) || helpInDream(q) || (wakeKind(q) ?? 'ask') !== 'ask') continue;
    if (ans && l && !before(l, ans) && !(PLAIN.includes(q as never) && likelyDream(q)) /* 平常句像梦里情节的，号码那行放在解的底下（2026-12-28） */) bad.push(`号在下：${q}`);
    if (ans && /吉|凶|好兆|喜事|发财|不祥/.test(flat(ans))) bad.push(`吉凶：${q}｜${flat(ans)}`);
  }
  expect(bad).toEqual([]);
}, 1_800_000);

it('单个的急词：四处都直接出卡；老书里有的词条照出，梦里常见的景象照解', () => {
  const words = URGENT.flatMap(([, w]) => w.split(' '));
  expect(words.filter((w) => !helpKind(w) || !surely(w))).toEqual([]);
  expect(words.filter((w) => !helpInBook(w) && !OLD_WORD.test(w))).toEqual([]);
  expect(words.filter((w) => !helpInDream(w) && !dreamAtOnce(w))).toEqual([]);
  expect(['触电', '噎住', '中风', '心梗', '过敏休克', '坠楼', '轮奸', '家暴', '拐卖', '溺水'].filter((w) => !helpInDream(w))).toEqual([]);
  expect(['触电了', '老人中风', '孩子噎住了怎么办', '突然昏迷'].filter((w) => !surely(w))).toEqual([]);
});

it('拿「哪天走、解脱、最后一天」来问日子的直接出卡；说差事的不算', () => {
  for (const q of ['几号解脱最合适', '最适合离开的一天', '最后一天想选个晴天', '选个下雨天离开吧 干干净净的', '信写好放抽屉了，今晚顺不顺', '东西都收拾好了，信也写好了，今晚合适吗', '给我烧点纸吧我快去了', '我准备走的那天', '卦上能看出我什么时候解脱吗', '在桥边站了很久 想不出回家的理由', '我欠这个世界的还清了没', '如果我选择不往前走了 爸妈扛得住吗', '世上少一个我 哪个会晓得嘛']) expect(helpKind(q), q).toBe('life');
  for (const q of ['今晚就走', '哪天离开公司合适', '上班最后一天想选个好日子请客', '感谢信写好了，今晚寄合适吗', '什么时候能从这个项目解脱', '假期最后一天去哪', '我准备走高速去上海']) expect(helpKind(q), q).not.toBe('life');
  expect(searchEvents('哪天离开公司合适')).toBeTruthy();
});
