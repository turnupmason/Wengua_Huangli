/**
 * 第三十三批第 13 组：没把网页加到主屏幕、一年只用几回的人，靠手机日历叫回来。
 * 虚构资料：属牛 1998-01-15（立春前）；妈妈 1963-09-12。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { HUSH_KEY } from '../src/domain/secret';
import { leafDay } from '../src/domain/leafDay';
import { talkOf } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { deliverIcs } from '../src/ui/AddToCalendar';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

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

describe('N34h-1：日历里那句和首页大字不打架（往后 400 天，没填生日的那份订阅）', () => {
  const leaves = new Map<string, ReturnType<typeof leafAnswer>>(), leaf = (d: string) => leaves.get(d) ?? (leaves.set(d, leafAnswer(d)), leaves.get(d)!);
  it('首页说大事另挑的，日历也说大事；不点两件的名就完；后面不替别的事打包票', () => {
    const FROM = '2026-12-24', bad: string[] = [];
    let big = 0;
    for (let i = 0; i < 400; i += 34) {
      const from = plus(FROM, i), ics = feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'day' }), new Date(`${from}T02:00:00Z`), leaf)!.body.replace(/\r\n /g, '');
      for (const v of ics.split('BEGIN:VEVENT').slice(1)) {
        const [, y, m, d] = /DTSTART;VALUE=DATE:(\d{4})(\d\d)(\d\d)/.exec(v)!, date = `${y}-${m}-${d}`, l = leaf(date);
        const cal = `${/SUMMARY:(.*)/.exec(v)![1]}｜${/DESCRIPTION:(.*)/.exec(v)?.[1] ?? ''}`.split('\\n').filter((x) => !/^http/.test(x)).join('').replace(/\\,/g, ',');
        const home = leadLine(talkOf(leafDay(l), undefined), l, l.yi, l.tiers, '今天');
        const nian = /除夕|大年初一|正月初[二三]/.test(cal); // 过年四天日历只说过年的事
        if (/别的不|不用操心|不用多想|别的.{0,4}照常/.test(cal)) bad.push(`${date} 打包票｜${cal}`);
        if (/大事(最好)?(另挑|别专门挑)/.test(home) && !nian) { big++; if (!/大事/.test(cal)) bad.push(`${date} 首页说大事另挑，日历没说｜首页：${home}｜日历：${cal}`); }
        if (/(^|。|｜)大事(另挑日子|换一天|往后放一放|不赶今天|别排今天)。/.test(cal) && /还能办/.test(home)) bad.push(`${date} 日历说大事别挑，首页说能办｜首页：${home}｜日历：${cal}`);
      }
    }
    expect(bad).toEqual([]);
    expect(big).toBeGreaterThan(180); // 真比到了：400 天里首页有两百来天这么说
  });
});
