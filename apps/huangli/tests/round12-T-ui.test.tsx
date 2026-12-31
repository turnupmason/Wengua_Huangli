// @vitest-environment jsdom
/** 30 天验收 T 组，今日页看得见的那些（D-0042）：四格、晚上先给明天、交节那天、时辰推荐、就地问生日、宿曜页同一句。生日、称呼虚构。 */
process.env.TZ = 'Asia/Shanghai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { answerOften, handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { tierWord } from '../src/domain/almanacShared';
import { todayHoursPick, todayHoursShort } from './hours-help';
import { jiBody } from '../src/domain/todayShare';
import { nearBest } from '../src/domain/nearBest';
import { whyDay } from '../src/domain/whyDay';
import type { Jia } from '../src/services/jia';
import { afterCare, TodayView } from '../src/ui/TodayView';
import { dayLead } from './lead-help';

const at = (d: string, hm = '12:10') => vi.setSystemTime(new Date(`${d}T${hm}:00`));
beforeEach(() => {
  localStorage.clear();
  location.hash = '#/today';
  vi.useFakeTimers({ toFake: ['Date'] }); at('2026-12-23');
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async (u: string | URL, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    if (url.pathname === '/api/almanac/often') { const r = answerOften(JSON.parse(String(init!.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }
    if (url.pathname === '/api/almanac/digest') return new Response(JSON.stringify({ days: digestOf(url.searchParams.get('d')!, 35) }));
    const r = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body)) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false });
    return new Response(JSON.stringify(r.body), { status: r.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const jia = (j: Partial<Jia>) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, ...j }] }));
const picked = (o: object) => localStorage.setItem('huangli.picked.v1', JSON.stringify(o));
const page = (date: string) => render(<TodayView date={date} onDate={() => {}} onPick={() => {}} />).container;
const T = (c: Element, s: string) => (c.querySelector(s)?.textContent ?? '').replace(/[\s\u2060\u200b]/g, '');
/** 常看那四格：[名, 小字]。 */
const cells = (c: Element) => [...c.querySelectorAll('.today-quick button')].map((b) => b.textContent!.replace(/[\s\u2060\u200b]/g, ''));
const quick = async (c: Element, n = 4) => { await waitFor(() => { expect(cells(c)).toHaveLength(n); expect(cells(c).join()).not.toMatch(/…/); }, { timeout: 20000 }); return cells(c); };

describe('四格站在他那边（D-0042 第二节第 1、2 条）', () => {
  it('定了的写定的那天、刚剪完的写「刚剪过」，不再推；定过的排前面（r02-1、r16-7、r02-4）', async () => {
    at('2026-12-29');
    jia({ birth: '1998-04-22' });
    picked({ banjia: '2027-01-23', titou: ['2026-12-27'] });
    localStorage.setItem('huangli.last.v1', 'titou');
    const c = page('2026-12-29');
    const xs = await quick(c);
    expect(xs[0]).toMatch(/^搬家定1月23日$/);
    expect(xs.find((x) => x.startsWith('理发'))).toBe('理发刚剪过');
    await waitFor(() => expect(T(c, '.leaf-ahead')).toMatch(/明天/), { timeout: 20000 });
    await waitFor(() => expect(T(c, '.fm-ahead')).toMatch(/往后几天/), { timeout: 20000 });
    expect(c.textContent).not.toMatch(/接着看理发|接着看搬家|理发挑/);
  }, 60_000);
  it('隔了三周多：上次哪天剪的，哪天合适（r02-1）', async () => {
    at('2027-01-21');
    picked({ titou: ['2026-12-27'] });
    const c = page('2027-01-21');
    await waitFor(() => expect(T(c, '.leaf-ahead')).toMatch(/上次12月27日剪的，(今天|明天|这周.|下周.|周.|\d+月\d+日).*合适/), { timeout: 20000 });
  }, 60_000);
  it('约饭不写凶、大凶；没有一格是大凶就不挂那句解释（L03-3、L03-10）', async () => {
    expect([tierWord('大凶', 'yanke'), tierWord('凶', 'titou'), tierWord('大凶', 'banjia')]).toEqual(['不宜', '不宜', '大凶']);
    at('2026-12-25');
    localStorage.setItem('huangli.often', JSON.stringify(['titou', 'muyu', 'yanke', 'caiyi']));
    const c = page('2026-12-25');
    expect((await quick(c)).join()).not.toMatch(/凶/);
    expect(c.textContent).not.toMatch(/「大凶」是说/);
  }, 60_000);
  it('推的那天没过之前不变来变去：平的只在往后七天没有吉的才算（L03-1 取舍）', () => {
    const d = (n: number, tier: string) => ({ d: `2027-01-${String(n).padStart(2, '0')}`, tier });
    const xs = [d(1, '凶'), d(2, '平'), d(3, '凶'), d(4, '次吉'), ...Array.from({ length: 10 }, (_, i) => d(5 + i, '凶'))];
    expect(nearBest(xs as never)?.d).toBe('2027-01-04');
    expect(nearBest(xs.slice(2) as never)?.d).toBe('2027-01-04'); // 过了两天还是那天
  });
  it('看病办完说一句就收，不接着催（r10-5）；没办过的不说', () => {
    expect(afterCare('2027-01-21')).toBe('');
    picked({ qiuyi: ['2027-01-19'] });
    for (const n of ['打疫苗', '体检', '洗牙']) { localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'qiuyi|2027-01-19': { n } })); expect(afterCare('2027-01-20'), n).toBe(''); }
    localStorage.removeItem('huangli.picked.info.v1');
    expect(['2027-01-20', '2027-01-22', '2027-01-23'].map(afterCare).map((x) => !!x)).toEqual([true, true, false]); // 一天一句，最多三天（N22-3）
  });
});

describe('晚上 21 点以后先给明天（D-0042 第二节第 4 条，L02-1）', () => {
  it('21:30 明天那块在撕页上面，今天的还在；20:00 照旧', async () => {
    jia({ birth: '1998-04-22' });
    at('2026-12-25', '21:30');
    let c = page('2026-12-25');
    await waitFor(() => expect(T(c, '.today-tm')).toMatch(/明天周六.*明天对你.*看今天的/), { timeout: 20000 });
    const tm = c.querySelector('.today-tm')!, hero = c.querySelector('.today-hero')!;
    expect(tm.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(T(c, '.today-page') || c.textContent!).not.toMatch(/明天明天|今天的好时辰都已过/);
    fireEvent.click([...c.querySelectorAll('.today-tm .fm-head button')].find((b) => /看今天的/.test(b.textContent!))!);
    await waitFor(() => expect(T(c, '.today-tm')).toMatch(/今天对你/), { timeout: 8000 });
    cleanup(); at('2026-12-25', '20:00');
    c = page('2026-12-25');
    await waitFor(() => expect(T(c, '.leaf-ahead')).toMatch(/明天周六/), { timeout: 20000 });
    expect(c.querySelector('.today-tm')).toBeNull();
  }, 60_000);
});

describe('交节那天（L01-8、r03-6、L02-7、r14-7）', () => {
  it('白天只留一句结论和怎么办，几点交节放在点开的说明里（第三十三批 H4）；不拿半夜剩下的一段推荐（N12-5）', async () => {
    at('2027-01-05', '06:40');
    const c = page('2027-01-05');
    await waitFor(() => expect(T(c, '.leaf-hours')).toMatch(/^今天白天没有推荐的时辰（22:10 ?才交小寒），照原来的时间就行/), { timeout: 20000 });
    cleanup(); at('2027-01-05', '22:20');
    const n = page('2027-01-05');
    await waitFor(() => expect(n.textContent!.replace(/\s/g, '')).toMatch(/那以前的时辰按上个月排，格里写「不算」，点开看好坏/) /* 十七轮 N18-G、二十九批 03-E */, { timeout: 20000 });
    expect(T(n, '.zl-sum') + T(n, '.leaf-hours')).not.toMatch(/22:10至23:00可用|到23点能用/);
  }, 60_000);
});

describe('推荐的时辰（L02-9）', () => {
  const h = (zhi: string, jielu = false) => ({ zhi, range: '9–11 点', verdict: '大吉', ji: [], xiong: [], notes: jielu ? ['出门注意：截路空亡'] : [] }) as never;
  it('先给不用避开出远门的；白天那一等全要避开的照样推，不拿夜里的顶（D-0045）', () => {
    expect(todayHoursPick([h('巳', true), h('申')]).pick.map((x: { zhi: string }) => x.zhi)).toEqual(["申"]);
    expect(todayHoursShort([h('巳', true), h('子')])).toMatch(/巳时/);
  });
});

describe('就地问生日（L01-4）', () => {
  it('点「填生日，看今天对你怎样」就在今日页问生日一样，不跳我家；存了马上有结果', async () => {
    const c = page('2026-12-23');
    await waitFor(() => expect(c.textContent).toMatch(/填生日，看今天对你怎样/), { timeout: 20000 });
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /填生日，看今天对你怎样/.test(b.textContent!))!);
    const box = await waitFor(() => { const x = c.querySelector<HTMLInputElement>('.fm-ask input[type="date"]'); expect(x).not.toBeNull(); return x!; }, { timeout: 8000 });
    expect(location.hash).toBe('#/today');
    expect(T(c, '.fm-ask')).not.toMatch(/已婚|怀孕|孕妇/);
    fireEvent.change(box, { target: { value: '1998-04-22' } });
    fireEvent.submit(c.querySelector('.fm-ask')!);
    await waitFor(() => expect(T(c, '.fm-four')).toMatch(/和人(顺|照常|缓一缓).*出门/), { timeout: 20000 });
  }, 60_000);
});

describe('一处一个说法', () => {
  it('冲我那天宿曜页用今日页同一句，不再「吉利的一天，宜扫墓」（L02-3）；不冲的也先说能做的小事', () => {
    const f = leafAnswer('2026-12-24');
    expect(dayLead(f, { me: '你' })).toMatch(/^今天冲你，大事另挑日子，/);
    for (const d of ['2026-12-23', '2026-12-25', '2027-01-04', '2027-01-05']) expect(dayLead(leafAnswer(d)), d).not.toMatch(/扫墓|祭墓/);
  });
  it('有一件大事还能办的，分享图写「多半不宜」（L03-7）', () => {
    const t = { ji: [], jiMore: 0, jiNote: '逢月忌' };
    expect(jiBody({ ...t, okBig: true } as never)).toMatch(/多半不宜/);
    expect(jiBody({ ...t, okBig: false } as never)).toMatch(/都不宜/);
  });
  it('「为什么」真说原因：月忌是什么、只管哪些事，不把上一句再说一遍（L01-5、L05-11）', () => {
    const f = leafAnswer('2027-01-21');
    const w = whyDay(f, '今天', f.tiers, {});
    expect(w).toMatch(/月忌是每月初五、十四、廿三/);
    expect(w).not.toMatch(/大事最好另挑日子/);
    expect(w).toMatch(/签约是「平」：定了的照办/); // L06-6：签约到底行不行
  });
});
