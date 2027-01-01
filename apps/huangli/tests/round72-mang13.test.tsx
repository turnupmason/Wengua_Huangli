/** @vitest-environment jsdom
 * 第十三次盲测乙：时间认错、时间丢了不吭声、没找到、进错。句子按类收在 fixtures/mang13-lines.tsv（类、句、哪几天、哪件事）；
 * 时间写「!」的是按不上、要明说的；事写「小」的当小事答，「!sos」不出整张求助卡，「卖」页头写卖。 */
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askMiss, askOff, askSpan } from '../src/domain/askSpan';
import { searchEvents, surely } from '../src/domain/eventSearch';
import { plus } from '../src/domain/familyDays';
import { OwnDays } from '../src/ui/OwnDays';

const T = '2026-12-28', lines = (f: string) => readFileSync(`tests/fixtures/${f}`, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const NEW = lines('mang13-lines.tsv');
const span = (q: string) => { const s = askSpan(q, T), md = (d: string) => d.slice(5); return !s ? '' : s.days ? s.days.map(md).join(' ') : s.from === s.to ? md(s.from) : `${md(s.from)}~${md(s.to)}`; };
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${T}T12:00:00`)); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear(); });

describe.each([...new Set(NEW.map((l) => l[0]))])('第 %s 类', (c) => {
  it.each(NEW.filter((l) => l[0] === c).map(([, q, when = '', what = '']) => ({ q, when, what })))('$q', ({ q, when, what }) => {
    const [a, b] = when.split(' '), run = b && when.split(' ').length === 2 && plus(`2027-${a}`, 1) === `2027-${b}` ? `${a}~${b}` : when; // 挨着的两天，写成从到也对
    if (when === '!') expect(askMiss(q, T)).not.toBe(''); else if (when) { expect([when, run]).toContain(span(q)); expect(askMiss(q, T)).toBe(''); }
    const r = searchEvents(q, new Date(`${T}T12:00:00`)), ids = r.hits.map((h) => h.id as string);
    for (const x of what.split(' ').filter(Boolean)) {
      if (x === '!sos') expect([null, 'doctor', 'vet', 'money']).toContain(surely(q));
      else if (x === '小') { expect(!ids.length || r.maybe).toBe(true); expect(r.none).toMatch(/不用|照平常事|小事/); }
      else if (x === '卖') expect(r.hits[0]!.said).toMatch(/^卖/);
      else if (x === '!卖') expect(r.hits[0]!.said ?? '').not.toMatch(/卖/);
      else if (x[0] === '!') expect(ids).not.toContain(x.slice(1));
      else { expect(ids[0]).toBe(x); expect(r.maybe).toBeFalsy(); }
    }
  });
});

it.each(['避开下个月搬家', '下个月没空，哪天能装修'])('说了避开的那个月不荐：%s', (q) => { expect(askSpan(q, T)).toBeNull(); expect(askOff(q, T)!.ok('2027-01-10')).toBe(false); });

it('「你问的X」「X 按不上」里的 X 不许是半截字', () => {
  const half = /^[个的了呢吧吗嘛、，]|^[日号月](?![初底末中])|(?:[个的了呢吧吗嘛、，和跟或]|还是|[第廿大]|(?<!月)初|(?<![下这本上个一二两三四五六七八九十\d几整每])(?:周|星期))$|^[一-龥\d]$/, bad: string[] = [];
  for (const q of [...NEW.map((l) => l[1]!), ...lines('plain-lines.tsv').map((l) => l[0]!), ...lines('heard-lines.tsv').map((l) => l[0]!).filter((_, i) => i % 4 === 0)]) for (const x of [askSpan(q, T)?.say, askOff(q, T)?.say, askMiss(q, T)]) if (x && half.test(x)) bad.push(`${q} → ${x}`);
  expect(bad).toEqual([]);
}, 300000);

describe('辞职照他说的那段列', () => {
  const show = async (q: string) => { vi.stubGlobal('fetch', async () => { throw new TypeError('x'); }); const v = render(<OwnDays name="辞职" today={T} span={askSpan(q, T)} off={askOff(q, T)} miss={askMiss(q, T)} />); await vi.waitFor(() => expect(v.container.querySelectorAll('.home-rows li').length).toBeGreaterThan(0)); return (v.container.textContent ?? '').replace(/[\s\u200b\u2060]/g, ''); };
  it('说了 2027 年 3 月，列的都是三月', async () => { const t = await show('我想2027年3月辞职'); expect(t).toContain('2027年3月有：'); expect(t).toMatch(/3月\d+日/); expect(t).not.toMatch(/(?:1|12)月\d+日/); });
  it('没说哪天，照旧往后两周', async () => { expect(await show('辞职')).toContain('这两周有：'); });
  it('说的那几天没有上班日，说明白再给两周的', async () => { expect(await show('元旦辞职')).toMatch(/没有合适的上班日，这两周有：/); });
  it('按不上的明说', async () => { expect(await show('生日前一天辞职')).toContain('「生日前一天」这个条件没法算，没按它挑。'); });
});
