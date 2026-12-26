// @vitest-environment jsdom
/** 两位试用者重走 30 天留下的小问题（r39i 常钓鱼的、r38i 爱发图的），改过以后留个底。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { linkName } from '../src/domain/after';
import { onDay } from '../src/domain/digest';
import { HOBBY_TIP } from '../src/domain/talk';
import { festPic } from '../src/domain/todayShare';
import { nextRounds } from '../src/services/goodDays';
import { doneDates, setAnswer } from '../src/services/homeLine';
import { setPicked } from '../src/services/picked';
import { syncRemind } from '../src/services/remind';
import { hobbyOf, openRounds } from '../src/services/rounds';
import { shareSays } from '../src/services/talk';
import { leafAnswer } from '../server/almanac';
import { Feel } from '../src/ui/Feel';
import { AskBack } from '../src/ui/TodayExtras';
import { see, setup } from './one-voice/kit';
import { phone, server } from './round13-M-walk';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices = o.notifications; } } }));

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+08:00`));
const evening = (d: string) => new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10);
const here = (x: Date) => new Date(+x + 8 * 36e5).toISOString();
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); server(); phone.notices = []; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('常做的事，下回哪天留得住（39i）', () => {
  it('钓过、没定下回的给一天，没去成的也给；定了下回就不提', async () => {
    at('2027-01-04T09:00');
    setPicked('diaoyu', '2027-01-02', '钓鱼');
    setAnswer({ name: '钓鱼', date: '2027-01-02' }, 'moved');
    const [x] = await nextRounds('2027-01-04');
    expect(x).toMatchObject({ event: 'diaoyu', name: '钓鱼', hid: false });
    expect(x.date > '2027-01-04').toBe(true);
    expect(x.hash).toContain(`e=diaoyu&m=${x.date.slice(0, 7)}&d=${x.date}`);
    setPicked('diaoyu', '2027-01-23', '钓鱼');
    expect(openRounds('2027-01-04')).toEqual([]);
  }, 60_000);
  it('那天的前一晚带一句，不多响一条', async () => {
    at('2027-01-04T09:00');
    setPicked('diaoyu', '2027-01-02', '钓鱼');
    const [x] = await nextRounds('2027-01-04'), eve = evening(x.date);
    at(`${eve}T10:00`);
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: '1996-08-12' }] }));
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '21:00', picked: true, birth: true }));
    await syncRemind();
    const night = phone.notices.map((n) => ({ at: here(n.schedule.at), body: n.body })).filter((n) => n.at > `${eve}T17` && n.at < `${eve}T24`);
    expect(night.map((n) => n.body)).toHaveLength(1);
    expect(night[0].body).toMatch(/明天钓鱼（\d+–\d+ 点）也合适/);
    expect(night[0].body.length).toBeLessThanOrEqual(45);
  }, 60_000);
  it('周末前一晚说和钓鱼有关的，只说给自己听，不进发出去的图', () => {
    at('2027-01-04T09:00');
    setPicked('diaoyu', '2027-01-02', '钓鱼');
    expect(hobbyOf('2027-01-08')).toBe('diaoyu');
    const own = Object.values(HOBBY_TIP).flat().map((x) => x.t.replace('适合', ''));
    for (const d of ['2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30']) { const l = leafAnswer(d); for (const s of shareSays(l, l.tiers)) expect(own.filter((t) => s.say.includes(t)), d).toEqual([]); }
  });
  it('点「没什么鱼」就记「没什么鱼」；前一天的「今晚」，早一天说成「明晚」', () => {
    at('2027-01-04T09:00');
    setPicked('diaoyu', '2027-01-02', '钓鱼');
    setAnswer({ name: '钓鱼', date: '2027-01-02' }, 'bumpy');
    expect(doneDates('2027-01-04')[0].how).toBe('没什么鱼');
    expect(onDay('明天钓鱼，竿、饵、凳子今晚放车上', '明天')).toBe('后天钓鱼，竿、饵、凳子明晚放车上');
  });
});

describe('发给朋友、过节、占问（38i）', () => {
  it('链接只带平常词，店名、谁家不带', () => {
    expect([linkName('染发'), linkName(undefined, '过户'), linkName('托尼的店染发'), linkName('爸妈家'), linkName(undefined)]).toEqual(['染发', '过户', undefined, undefined, undefined]);
  });
  it('朋友点开定好的那天，标题写染发', async () => {
    setup();
    const p = await see('#/pick?e=titou&m=2026-12&d=2026-12-27&fx=1&off=480&n=%E6%9F%93%E5%8F%91');
    expect(p.txt).toMatch(/染发已定/);
    expect(p.txt).not.toMatch(/理发已定/);
  }, 60_000);
  it('过节当天提一句图，写哪个节；平常日子、清明不提', () => {
    expect([festPic({ date: '2026-12-25' }), festPic({ date: '2027-01-01', festival: '元旦' }), festPic({ date: '2027-04-05', festival: '清明' }), festPic({ date: '2026-12-26' })]).toEqual(['圣诞', '元旦', '', '']);
  });
  it('首页真有这一行；朋友发来的明天，不问今天过得顺不顺', async () => {
    setup();
    at('2026-12-25T12:30');
    expect((await see('#/today', { tag: '圣诞' })).txt).toContain('今天的圣诞图');
    at('2026-12-26T12:30');
    expect((await see('#/today', { tag: '平常' })).txt).not.toMatch(/今天的.{1,3}图/);
    at('2026-12-23T18:00');
    const ls = { 'huangli.shun.from': '2026-12-01' };
    expect((await see('#/today?d=2026-12-24&off=480', { ls })).txt).not.toContain('过得顺不顺');
  }, 120_000);
  it('占问准不准：头一天在最上面，没理的第二天起挪到下面', async () => {
    at('2026-12-24T09:00');
    const ask = { q: '这次约拍顺不顺', date: '2026-12-23', at: '2026-12-23', time: '10:00', gong: '小吉' };
    const both = async () => { const a = render(<><i data-testid="up"><AskBack today="2026-12-24" old={false} /></i><i data-testid="low"><AskBack today="2026-12-24" old /></i></>); await vi.waitFor(() => expect(a.container.textContent).toMatch(/准不准/)); const t = ['up', 'low'].map((k) => /准不准/.test(a.getByTestId(k).textContent!)); cleanup(); return t; };
    localStorage.setItem('huangli.asks', JSON.stringify([ask]));
    expect(await both()).toEqual([true, false]);
    localStorage.setItem('huangli.asks', JSON.stringify([{ ...ask, date: '2026-12-22', at: '2026-12-22', s: ['2026-12-23'] }]));
    expect(await both()).toEqual([false, true]);
  });
  it('存进日历时程序自己点的下载链接，不带着页面往下滑（38i-2）', async () => {
    const by = vi.fn(); vi.stubGlobal('scrollBy', by); vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let tall = 1000; const h = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => tall);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 700, left: 0, bottom: 740, right: 0, width: 0, height: 40 } as DOMRect);
    const r = render(<><Feel /><a download="a.ics" aria-expanded="true">存</a><button aria-expanded="true">展开</button></>);
    const tap = async (t: string) => { by.mockClear(); tall = 1000; fireEvent.click(r.getByText(t)); tall = 1400; await new Promise((f) => setTimeout(f, 200)); return by.mock.calls.length; };
    expect([await tap('展开'), await tap('存')]).toEqual([1, 0]);
    h.mockRestore(); vi.restoreAllMocks();
  });
});
