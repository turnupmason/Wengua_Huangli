// @vitest-environment jsdom
/** 第十一轮 T 组，今日页：出门避一处算、首屏一句、倒数一行、最近的日子、宝宝的事从满月起找、提醒页次序。生日、称呼虚构。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { answerOften, handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { spanSay } from '../src/domain/goodHours';
import { eventHours, todayZiliao } from '../server/today-extra';
import { farAvoid, farRowSay, hourWhy, jieTag } from '../src/domain/hourSay';
import { dayLead } from './lead-help';
import { todayHoursPick, todayHoursShort } from './hours-help';
import { lunarBirthdays } from '../src/domain/lunarNext';
import type { Jia } from '../src/services/jia';
import { PickedDays } from '../src/ui/PickedDays';
import { RemindView } from '../src/ui/RemindView';
import { HourClock } from '../src/ui/HourViews';
import { TodayView } from '../src/ui/TodayView';

const TODAY = '2026-12-22';
const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const zhis = (t: string) => [...new Set([...t.matchAll(/([子丑寅卯辰巳午未申酉戌亥])时/g)].map((m) => m[1]))];
/** 「避开 9–11、15–19 点」是哪几个时辰。 */
const zhiOf = (t: string) => { const xs = [...t.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]) % 23, Number(m[2])]); return [...'子丑寅卯辰巳午未申酉戌亥'].filter((_, i) => xs.some(([a, b]) => 2 * i >= a && 2 * i < b)); };
beforeEach(() => {
  localStorage.clear();
  location.hash = '#/today';
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:00:00`) });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  // 真接口的判定，只把网络换成直接调用
  vi.stubGlobal('fetch', vi.fn(async (u: string | URL, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    if (url.pathname === '/api/almanac/often') { const r = answerOften(JSON.parse(String(init!.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }
    if (url.pathname === '/api/almanac/digest') return new Response(JSON.stringify({ days: digestOf(url.searchParams.get('d')!, 35) }));
    const r = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body)) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(r.body), { status: r.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const jia = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));
const page = (date: string) => render(<TodayView date={date} onDate={() => {}} onPick={() => {}} member />);
const T = (r: { container: HTMLElement }, s: string) => r.container.querySelector(s)?.textContent ?? '';

describe('跑长途避：盘、文字、「要办事就挑」只有一份名单（r08-1、r27-1、r27-2、r30-8；D-0042 起叫「长途避」）', () => {
  it('逐天扫 60 天', () => {
    const off: string[] = [];
    for (let i = 0; i < 60; i++) {
      const d = add(TODAY, i);
      const hours = todayZiliao(d).hours;
      const far = farAvoid(hours);
      const r = render(<HourClock hours={hours} far={new Set(far)} caption="" />);
      const clock = [...r.container.querySelectorAll('.zl-clock li')].filter((li) => /跑长途避开/.test(li.textContent!)).map((li) => li.querySelector('b')!.textContent![0]);
      cleanup();
      const row = zhiOf(farRowSay(spanSay(far)).replace(/(?:早上|凌晨) (\d+) 点以前/, '23–$1'));
      if (clock.join() !== row.join()) off.push(`${d} 盘${clock} 文字${row}`);
      // 首屏先推盘上不带「避」的；最好那一等全带「避」的照样推（D-0045）
      const { pick } = todayHoursPick(hours);
      if (pick.some((h) => far.includes(h.zhi)) && !pick.every((h) => far.includes(h.zhi))) off.push(`${d} 首屏「${todayHoursShort(hours)}」盘${far}`);
      // 逐时辰的原因：标了的说避开，不又说「利出门」
      for (const h of hours) if (far.includes(h.zhi) && /吉/.test(h.verdict) && (!/出远门/.test(hourWhy(h)) || /利出门/.test(hourWhy(h)))) off.push(`${d} ${h.zhi} ${hourWhy(h)}`);
      // 选日子「出行」判凶的，盘上不是凶就是跑长途避
      for (const e of eventHours(d, 'chuxing').hours) { const h = hours.find((x) => x.zhi === e.zhi)!; if (/凶/.test(e.verdict) && !/凶/.test(h.verdict) && !jieTag(h) && !far.includes(h.zhi)) off.push(`${d} ${h.zhi} 选日子出行${e.verdict}，盘上没标`); }
    }
    expect(off).toEqual([]);
  }, 120_000);

  for (const d of ['2027-01-12', '2027-01-23', '2026-12-23', '2026-12-28']) it(`整页 ${d}`, async () => {
    const r = page(d);
    await waitFor(() => expect(r.container.querySelector('.zl-clock')).not.toBeNull(), { timeout: 8000 });
    await waitFor(() => expect(T(r, '.today-hours')).toMatch(/出远门.*避开 \d/), { timeout: 8000 });
    const clock = [...r.container.querySelectorAll('.zl-clock li')].filter((li) => /跑长途避开/.test(li.textContent!)).map((li) => li.querySelector('b')!.textContent![0]);
    const dd = [...r.container.querySelectorAll('.today-hours dl > div')];
    const row = (dt: RegExp) => dd.filter((x) => dt.test(x.querySelector('dt')!.textContent!)).map((x) => x.querySelector('dd')!.textContent!).join('');
    const go = row(/出远门/), most = /最要避开 [^；。]*；/.exec(go)?.[0] ?? '';
    // 「最要避开」的是盘上标「凶」的几格，另说在前头
    for (const z of zhiOf(most)) expect([...r.container.querySelectorAll('.zl-clock li')].find((li) => li.querySelector('b')!.textContent![0] === z)!.textContent).toMatch(/凶/);
    expect(zhiOf(go.replace(most, '').replace(/照常走，挑 [^。]*。/, '') /* 先给的是能走的（盲审六 x31m-5） */)).toEqual(clock); // 第三十三批：行头已写「出远门」，那句不再重复「出远门的，」
    expect(row(/最好/)).not.toMatch(/跑长途/); // 要避开的只在「出远门」那行说（32j-9）
    for (const x of [row(/也可以/), row(/大吉$/)]) {
      const [list, away = ''] = x.split('；跑长途避开');
      expect(zhis(away)).toEqual(zhis(list).filter((z) => clock.includes(z)));
    }
  }, 30_000);
  it('一行一句，不重复行头（第三十三批）', () => { expect([farRowSay('11–13 点'), farRowSay('')]).toEqual(['避开 11–13 点，标「凶」的也别挑。', '避开标「凶」的时辰就行。']); });
});

describe('首屏一句（r01-9、r39-1、r39-9）', () => {
  it('连着 30 天：先说今天能做什么，不拿「没有特别宜办的大事」开头，相邻两天不是同一句', () => {
    let last = '';
    for (let i = 0; i < 30; i++) {
      const f = leafAnswer(add(TODAY, i));
      const s = dayLead(f);
      expect(s).toMatch(/^([^。；]*今天|[^。；]*理发|[^。]{2,5}：)/);
      expect(s).not.toMatch(/^[^。]*(没有|不宜|凶)/);
      expect(s.length).toBeLessThanOrEqual(52);
      expect(s).not.toMatch(/（逢）|undefined|没有特别/);
      expect(s).not.toBe(last);
      last = s;
    }
  });
  it('冲到自己先说大事另挑、别的照常', () => {
    const f = leafAnswer('2026-12-24');
    expect(dayLead(f, { me: '你' })).toMatch(/^今天冲你，大事另挑日子，平常事照常[；。]/);
  });
});

describe('倒数只占一行', () => {
  it('同一天的合成一句，只剩一件的直接写是哪件，点开看；只有一件的直接去那天', async () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-02-12'], anchuang: ['2027-02-12'], chuxing: ['2027-03-06'] }));
    const r = render(<PickedDays today={TODAY} onPick={() => {}} />);
    const btns = () => [...r.container.querySelectorAll('.today-picked button')].map((b) => b.textContent!.replace(/\s/g, ''));
    expect(btns()).toHaveLength(1);
    expect(btns()[0]).toMatch(/(搬家.*安床|安床.*搬家).*还有52天出远门还有74天/);
    fireEvent.click(r.container.querySelector('.today-picked button')!);
    await waitFor(() => expect([...r.container.querySelectorAll('.next-more a')].map((a) => a.textContent!.replace(/\s/g, '')).join()).toMatch(/搬家还有52天.*安床还有52天.*出远门还有74天/), { timeout: 8000 }); // 合并 M 组后点开是 LineMore
    expect(btns()).toHaveLength(1);
    cleanup();
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ libei: ['2027-02-12'] }));
    const go = vi.fn();
    const q = render(<PickedDays today={TODAY} onPick={go} />);
    const b = q.container.querySelector('.today-picked button')!;
    expect(b.className).toBe('is-sang'); // r19-10：白事不用绿字
    fireEvent.click(b);
    expect(go).toHaveBeenCalledWith('libei', '2027-02-12');
  });
});

describe('最近的日子', () => {
  it('不写「近期没有」，多远都写日期（r04-4、r16-3）；日子定了的单独一行（r01-12）', async () => {
    jia({ single: true, birth: '1997-05-05', sex: '男', places: [{ name: '新房', shan: '亥', newHome: true }] } as Jia); // 属牛、新房朝东南
    localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'banjia', 'kaoshi']));
    const r = page(TODAY);
    await waitFor(() => expect(T(r, '.today-hero')).toMatch(/最近的一天/), { timeout: 8000 }); // 有「照常考」在，标题不说「都不合适」
    await waitFor(() => { const xs = [...r.container.querySelectorAll('.today-quick > div:first-child button')].map((b) => b.textContent!); expect(xs).toHaveLength(2); for (const x of xs) expect(x).toMatch(/日 (上吉|次吉|平)$/); }, { timeout: 20000 });
    expect(T(r, '.today-quick > div + div')).toBe('考试照常考'); // 第三十三批：单独那行也画成一样的格子（原来是一行散字）
  }, 60_000);
  for (const [name, birth] of [['已出生（r23-2）', '2026-12-10'], ['预产期（r13-5）', '2026-12-30']]) it(`接着看满月：从满月那天起找，${name}`, async () => {
    jia({ name: '我们家', birth: '1990-03-02', nvBirth: '1994-08-09', kids: [{ name: '宝宝', birth }] } as Jia);
    localStorage.setItem('huangli.last.v1', 'manyue');
    const r = page(TODAY);
    await waitFor(() => expect(T(r, '.leaf-ahead')).toMatch(/接着看满月：(?:最近 ?)?(\d+)月/), { timeout: 20000 });
    const [, m, d] = /接着看满月：(?:最近 ?)?(\d+)月(\d+)日/.exec(T(r, '.leaf-ahead'))!;
    expect(`2027-${m.padStart(2, '0')}-${d.padStart(2, '0')}` >= add(birth, 29)).toBe(true);
  }, 60_000);
  it('明天十五：早上、晚上九点后都只说一回「先备好」', async () => {
    for (const t of ['10:00', '21:30']) {
      vi.setSystemTime(new Date(`${TODAY}T${t}:00`));
      const r = page(TODAY);
      await waitFor(() => expect(r.container.textContent!.match(/拜神的先备好|拜神、上香、吃斋的先备好/g), t).toHaveLength(1), { timeout: 20000 });
      r.unmount();
    }
  }, 60_000);
  it('下个初一十五写在「明天」下面（r05-2）；翻日子念出来、标题跟着变（r29-5）', async () => {
    const r = page(TODAY);
    // 明天就是十五：不跳过去说下个，说明天要备什么（N03-7、L04-B）
    await waitFor(() => expect(T(r, '.leaf-ahead')).toMatch(/明天周三，十五。/), { timeout: 20000 });
    await waitFor(() => expect(r.container.textContent!.match(/拜神的先备好|拜神、上香、吃斋的先备好/g)).toHaveLength(1), { timeout: 20000 }); // 只说一回，不两行都说
    expect(T(r, '.leaf-ahead')).not.toMatch(/下个初一十五/);
    fireEvent.click(screen.getByLabelText('后一天'));
    await waitFor(() => expect(document.title).toMatch(/^12月23日黄历/));
    expect([...r.container.querySelectorAll('.sr[role=status]')].map((x) => x.textContent).join()).toMatch(/明天，2026年12月23日/);
  }, 60_000);
});

describe('提醒页', () => {
  it('自己定的日子在最上面（r07-8、r10-8）；明年的写年份（r11-6、r12-9）', () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-02-12'] }));
    render(<RemindView />);
    expect(screen.getAllByRole('heading', { level: 2 })[0].textContent).toBe('定好的日子');
    expect(document.querySelector('.home-rows')!.textContent).toMatch(/搬家2月12日/); // D-0047 第 154 条：跨了年、又在两个月以外才写年份（12月22日看 2月12日是五十二天）
  });
  it('农历生日一次存五年（r37-7）', () => {
    const xs = lunarBirthdays([['奶奶', '农历5-20']], TODAY, 5);
    expect(xs.map((x) => x.date.slice(0, 4))).toEqual(['2027', '2028', '2029', '2030', '2031']);
  });
});
