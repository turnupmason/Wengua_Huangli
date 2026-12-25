/**
 * 第三十三批第 13 组：没把网页加到主屏幕、一年只用几回的人，靠手机日历叫回来。
 * 虚构资料：属牛 1998-01-15（立春前）；妈妈 1963-09-12。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { HUSH_KEY } from '../src/domain/secret';
import { deliverIcs } from '../src/ui/AddToCalendar';

/** 放进日历那一下：下载的文件名和原文（折行接回去）。 */
const saved: { name: string; text: string }[] = [];
const take = () => {
  saved.length = 0;
  let last: Blob | undefined;
  URL.createObjectURL = (b) => { last = b as Blob; return 'blob:x'; };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { const name = this.download, r = new FileReader(); r.onload = () => saved.push({ name, text: String(r.result).replace(/\r\n /g, '') }); r.readAsText(last!); });
};
const file = async () => { await vi.waitFor(() => expect(saved.length).toBeGreaterThan(0)); return saved.at(-1)!; };
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); location.hash = ''; vi.restoreAllMocks(); vi.useRealTimers(); });

describe('第 8 条：瞒着的事，下载的文件名也不写', () => {
  const day = (title: string, e: string, n = '') => [{ title, date: '2027-01-05', url: `https://x.test/#/pick?e=${e}&d=2027-01-05&from=cal${n && `&n=${encodeURIComponent(n)}`}` }];
  it('辞职、看病：标题、文件名、那句回话都写「你记下的事」；真名只在备注里', async () => {
    take();
    for (const [name, e] of [['辞职', 'shangren'], ['复查', 'qiuyi']]) {
      const say = await deliverIcs(day(name, e, name), name), f = await file();
      expect(f.name).toBe('你记下的事.ics');
      expect(say).toContain('「你记下的事.ics」');
      expect(say + f.name).not.toContain(name);
      expect(f.text).toMatch(new RegExp(`SUMMARY:你记下的事\\r\\nDESCRIPTION:${name}`));
      saved.length = 0;
    }
  });
  it('自己勾了「不写是什么事」的一样；没瞒的照写事名；一次放几天的叫法本来就不说破，照旧', async () => {
    take();
    localStorage.setItem(HUSH_KEY, JSON.stringify(['搬家']));
    await deliverIcs(day('搬家（上吉）', 'banjia'), '搬家');
    expect((await file()).name).toBe('你记下的事.ics');
    saved.length = 0;
    await deliverIcs(day('入职', 'shangren', '入职'), '入职');
    expect((await file()).name).toBe('入职.ics');
    saved.length = 0;
    await deliverIcs([...day('辞职', 'shangren', '辞职'), ...day('理发', 'titou')], '定好的日子');
    expect((await file()).name).toBe('定好的日子.ics');
  });
});
