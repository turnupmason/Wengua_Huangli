// @vitest-environment jsdom
/** 第十三轮 T 组，今日页看得见的那些。生日、称呼全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { server } from './round13-M-walk';
import type { LineItem } from '../src/services/homeLine';
import type { Jia } from '../src/services/jia';
import { following, markFollow, setLastEvent } from '../src/services/picked';
import { TodayView } from '../src/ui/TodayView';
import { LineMore } from '../src/ui/NextThing';

let app = false;
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
const at = (d: string, hm = '12:10') => vi.setSystemTime(new Date(`${d}T${hm}:00`));
beforeEach(() => {
  app = false; localStorage.clear(); sessionStorage.clear(); location.hash = '#/today';
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  server();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const put = (k: string, v: unknown) => localStorage.setItem(`huangli.${k}`, typeof v === 'string' ? v : JSON.stringify(v));
const jia = (j: Partial<Jia>) => put('jia.v2', { cur: 0, sets: [{ name: '我', single: true, ...j }] });
const picked = (o: object, info?: object) => { put('picked.v1', o); if (info) put('picked.info.v1', info); };
const page = (d: string, hm?: string) => { at(d, hm); return render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />).container; };
const bare = (s: string) => s.replace(/[\s\u2060\u200b]/g, '');
const T = (c: Element, s: string) => [...c.querySelectorAll(s)].map((x) => bare(x.textContent ?? '')).join('|');
const until = (f: () => void) => waitFor(f, { timeout: 25000 });
const btn = (c: Element, re: RegExp) => [...c.querySelectorAll('button')].find((b) => re.test(bare(b.textContent ?? '')));
const ready = (c: Element) => until(() => { expect(T(c, '.leaf-ahead')).toMatch(/明天/); expect(T(c, '.leaf-sum')).not.toBe(''); });

describe('办完问一句（N02-5）', () => {
  it('点完「顺利」写明是哪件；底下不留另一件的「已经办完了」；没答的时候按钮带名字', () => {
    at('2027-01-15');
    const ask: LineItem = { key: 'a', name: '昨天签约，顺利吗？', of: '签约', date: '2027-01-14', event: 'qiyue', ask: 'done', hash: '#/today' } as unknown as LineItem;
    const next: LineItem = { key: 'b', name: '搬家', date: '2027-01-15', event: 'banjia', hash: '#/pick' } /* 只有到了那天的才摆「已经办完了」（N23h-6） */ as unknown as LineItem;
    const c = render(<LineMore items={[ask, next]} today="2027-01-15" />).container;
    expect(btn(c, /办完了/)!.textContent).toMatch(/^搬家：已经办完了/);
    fireEvent.click(btn(c, /^顺利$/)!);
    expect(bare(c.textContent!)).toContain('签好了，合同收在好找的地方') /* 第 14 组：每件事一句 */;
    expect(btn(c, /办完了/)).toBeUndefined();
    expect(bare(c.textContent!)).toContain('搬家'); // 链接仍写名字
  });
});

describe('接着看（N02-6、N04-5、N05-9）', () => {
  it('只在看过三天内出，一件最多三天；老记录照认', () => {
    at('2026-12-23');
    setLastEvent('banjia');
    expect(following('2026-12-23')).toBe('banjia');
    expect(following('2026-12-26')).toBe('banjia');
    expect(following('2026-12-27')).toBeUndefined();
    for (const d of ['2026-12-23', '2026-12-24', '2026-12-25']) markFollow('banjia', d);
    expect(following('2026-12-25')).toBe('banjia'); // 当天再打开还在
    expect(following('2026-12-26')).toBeUndefined();
    put('last.v1', 'titou');
    expect(following('2026-12-26')).toBe('titou');
  });
  const seen = async (d: string, e: Parameters<typeof setLastEvent>[0], more = () => {}) => { at(d); setLastEvent(e); more(); const c = page(d); await ready(c); return c; };
  it('平常日子接着看搬家；拜神的不接', async () => {
    let c = await seen('2027-01-12', 'banjia');
    await until(() => expect(T(c, '.leaf-ahead')).toMatch(/接着看搬家/));
    cleanup(); localStorage.clear();
    c = await seen('2027-01-12', 'jisi');
    expect(c.textContent).not.toMatch(/接着看/);
  }, 60_000);
  it('定了婚礼的不接安床', async () => {
    const c = await seen('2027-01-12', 'anchuang', () => picked({ jiaqu: ['2027-05-20'] }, { 'jiaqu|2027-05-20': { n: '婚礼' } }));
    expect(c.textContent).not.toMatch(/接着看/);
  }, 60_000);
  it('腊月十五以后这一格让给「过年安排」；正月不推开业', async () => {
    const c = await seen('2027-01-25', 'banjia'); // 腊月十八
    await until(() => expect(c.textContent).toMatch(/过年安排/));
    expect(c.textContent).not.toMatch(/接着看/);
    cleanup(); localStorage.clear();
    const c2 = await seen('2027-02-25', 'kaiye'); // 正月二十
    expect(c2.textContent).not.toMatch(/接着看/);
  }, 60_000);
});

describe('家里的日子（N05-8）', () => {
  it('生日、忌日十四天内首屏有倒数，十五天前没有', async () => {
    put('family.v1', [{ kind: 'birth', name: '妈妈', m: 12, d: 20, id: 'a1' }]); // 腊月二十＝2027-01-27
    const line = async (d: string) => { const c = page(d); await ready(c); await until(() => expect(c.querySelector('.leaf-foryou, .today-quick')).toBeTruthy()); return c; };
    const c = await line('2027-01-17');
    await until(() => expect(bare(c.textContent!)).toMatch(/妈妈[^。]*生日[^。]*10天/));
  }, 60_000);
});

describe('夜里（L02-F、L02-I）', () => {
  it('明天那面也问每晚说一声', async () => {
    app = true;
    jia({ birth: '1998-04-22' });
    const c = page('2026-12-24', '23:10');
    await until(() => expect(T(c, '.leaf-foryou')).toMatch(/明天对/));
    await until(() => expect(bare(c.textContent!)).toMatch(/每(天|晚)[^？]*？/));
  }, 60_000);
});

describe('明天、初一十五（L04-G、N04-11）', () => {
  it('十四：首屏日期下面写「明天十五，拜神的先备好 ›」；圣诞和佛诞不放一起', async () => {
    let c = page('2027-01-21', '10:30');
    await until(() => expect(bare(c.textContent!)).toMatch(/明天十五，拜神的先备好›/));
    cleanup();
    c = page('2026-12-24', '10:30');
    await until(() => expect(T(c, '.leaf-ahead')).toMatch(/明天周五，圣诞节/));
    expect(T(c, '.leaf-ahead')).not.toMatch(/诞辰|佛诞/);
  }, 60_000);
});

describe('怀着的（L05-K）', () => {
  it('「填预产期」点「先不填」就收，下回也不出', async () => {
    const mum = () => jia({ single: undefined, birth: '1993-10-12', nvBirth: '1995-04-09', self: '女', pregnant: true } as Partial<Jia>);
    mum();
    let c = page('2027-01-05', '08:10');
    await until(() => expect(btn(c, /先不填/)).toBeTruthy());
    fireEvent.click(btn(c, /先不填/)!);
    expect(btn(c, /填预产期/)).toBeUndefined();
    cleanup();
    c = page('2027-01-06', '08:10');
    await ready(c);
    expect(btn(c, /填预产期/)).toBeUndefined();
  }, 60_000);
});

describe('交节那天（10-L、r14-7、19-I）', () => {
  it('傍晚五点以后说「今晚…才到小寒，今天不用挑钟点」，白天那句不动', async () => {
    let c = page('2027-01-05', '19:30');
    await until(() => expect(T(c, '.leaf-hours')).toMatch(/今晚22:10才到小寒，今天不用挑钟点/));
    cleanup();
    c = page('2027-01-05', '08:30');
    await until(() => expect(T(c, '.leaf-hours')).toMatch(/小寒|时/));
    expect(T(c, '.leaf-hours')).not.toMatch(/今晚/);
  }, 60_000);
});

describe('定好的日子当天（N01-9、N01-15）', () => {
  it('入职那天：四格不缓，首句说这件事', async () => {
    jia({ birth: '1998-04-22' });
    picked({ shangren: ['2027-01-05'] }, { 'shangren|2027-01-05': { n: '入职' } });
    const c = page('2027-01-05', '07:10');
    await until(() => expect(T(c, '.fm-four')).toMatch(/和人/));
    expect(T(c, '.fm-four')).not.toMatch(/缓/);
    await until(() => expect(T(c, '.leaf-sum')).toMatch(/^今天是?入职/));
  }, 60_000);
});

describe('看得见的字', () => {
  it('日期那行：带年份的才标 today-y，手机上星期一律另起一行（r14-N）', () => {
    at('2027-01-12', '10:00');
    const y = (d: string) => render(<TodayView date={d} onDate={() => {}} onPick={() => {}} />).container.querySelector('.today-y')?.textContent;
    expect([y('2027-01-20'), y('2028-01-05')]).toEqual([undefined, '2028年']); // 第三十三批：年份自己一行小字，月日和周几在同一行
    expect(readFileSync('src/ui/r10-today.css', 'utf8')).toMatch(/\.today-y \{/);
  });
  it('日期那行：▾ 和周几在同一个不折行的字里；箭头跟着最后一个字', async () => {
    jia({ birth: '1998-04-22' });
    const c = page('2027-01-12', '10:00');
    await ready(c);
    await until(() => expect(T(c, '.fm-ahead button')).toMatch(/往后几天\S*[^›]/)); // 没算好以前只有行头，箭头先占着位
    const d = c.querySelector('.today-caret')!.parentElement!;
    expect(bare(d.textContent!)).toMatch(/^周.$/); expect(d.querySelector('.today-caret')).not.toBeNull();
    expect(d.style.whiteSpace).toBe('nowrap');
    for (const b of c.querySelectorAll('.leaf-ahead button, .fm-best, .fm-ahead button')) if (/›/.test(b.textContent!)) expect([...b.querySelectorAll('.alm-nw')].pop()?.textContent ?? '', b.textContent!).toMatch(/\S.*›$/);
  }, 60_000);
});
