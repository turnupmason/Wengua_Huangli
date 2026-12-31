/** 第十四次盲测乙：一件事、一段时间，换几十种说法（口头禅、改口、避开、两选一、参照节日、四位数字、错一个字），事和日子都不许变；外加盲测里那几句和自己写的一套（fixtures/shisi-lines.tsv：句、哪几天、哪件事，「!」是按不上要明说）。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { askMiss, askOff, askSpan, inSpan } from '../src/domain/askSpan';
import { bookAsk } from '../src/domain/bookAsk';
import { partFor, searchEvents } from '../src/domain/eventSearch';
import { nianAsk } from '../src/domain/nianAsk';
import { cases, sameDays } from './fixtures/bianxing';

const T = '2026-12-28', now = new Date(`${T}T12:00:00`), hit = (q: string) => { const r = searchEvents(q, now); return r.maybe ? '' : r.hits[0]?.id ?? ''; };
const free = (q: string, d: string) => { const s = askSpan(q, T), o = askOff(q, T); return (!s || inSpan(s, d)) && (!o || o.ok(d)); };

describe('同一句换说法', () => {
  const all = cases();
  it.each([...new Set(all.map((c) => c.how))])('%s', (how) => {
    const bad = all.filter((c) => c.how === how).flatMap(({ q, want, no, id }) => {
      const s = askSpan(q, T), why = [!sameDays(s, want) && `日子 ${s?.from ?? '无'}~${s?.to ?? ''}`, askMiss(q, T) && `说按不上「${askMiss(q, T)}」`, no && free(q, no) && '没避开', hit(q) !== id && `进了 ${hit(q) || '没进'}`].filter(Boolean);
      return why.length ? [`${q}：${why.join('、')}（要 ${want} ${id}）`] : [];
    });
    expect(bad).toEqual([]);
  });
});
describe('没见过的句子', () => {
  const day = (d: string) => (d.length > 5 ? `20${d}` : `${d >= '12-28' ? 2026 : 2027}-${d}`);
  it.each(readFileSync('tests/fixtures/shisi-lines.tsv', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')))('%s', (q, when = '', id = '') => {
    const [w, no] = when.split(',off:');
    if (w === '!') expect(askMiss(q!, T)).not.toBe('');
    else if (w) { expect(sameDays(askSpan(q!, T), w.split(' ').map((p) => p.split('~').map(day).join('~')).join(' ')), JSON.stringify(askSpan(q!, T))).toBe(true); expect(askMiss(q!, T)).toBe(''); }
    if (no) expect(free(q!, day(no))).toBe(false);
    if (id) expect(hit(q!)).toBe(id);
  });
});
it('一句两件、各有各的日子：点哪件认哪件的', () => {
  const at = (q: string, id: 'banjia' | 'yanke' | 'zhuangxiu' | 'kaiye') => askSpan(partFor(id, q, searchEvents(q, now), now), T)?.from;
  expect([at('26号搬27号摆酒', 'banjia'), at('26号搬27号摆酒', 'yanke'), at('三月初装修四月开业', 'zhuangxiu'), at('三月初装修四月开业', 'kaiye')]).toEqual(['2027-01-26', '2027-01-27', '2027-03-01', '2027-04-01']);
  expect(partFor('banjia', '三月搬家四月前搞定', searchEvents('三月搬家四月前搞定', now), now)).toBe('三月搬家四月前搞定'); // 后半句不是另一件
});
it('过年的老规矩：选日子和典籍一句话', () => {
  for (const q of ['大年初一能扫地吗', '初一能倒垃圾吗', '大年初一能洗头吗', '过年能动剪刀吗', '过年能不能去讨债', '初一打碎碗了怎么办']) {
    const say = nianAsk(q);
    expect(say, q).not.toBe('');
    expect(searchEvents(q, now).none, q).toBe(say);
    expect(bookAsk(q, now, { books: [], tools: [] })?.say, q).toContain(say);
  }
  expect(searchEvents('过年哪天去讨债', now).hits[0]?.id).toBe('shoucai');
});
it('接亲几点：指到问的那天；婚期查询里没有办丧事的', () => {
  expect(searchEvents('下周四早上几点出门接亲', now).link).toEqual({ href: '#/today?d=2027-01-07', label: '看2027年1月7日的好时辰' });
  expect(JSON.stringify(searchEvents('二零二七年四月适合结婚的日子', now))).not.toMatch(/做七/);
});
