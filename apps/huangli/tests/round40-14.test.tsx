// @vitest-environment jsdom
/**
 * 30 天重走第 14 组：一件事的前一晚、当天、办完以后，说的话对得上那件事，办完还有下一步。
 * 105 件事都从真排出来的提醒和首页那句里念，不另拼。资料全是虚构的。
 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS, showLabel, type EventId } from '../src/domain/almanacShared';
import { AGAIN, doneOnce, doneSay, isCare } from '../src/domain/after';
import { dayName } from '../src/domain/countdown';
import { errandOf } from '../src/domain/errand';
import { homeSay } from '../src/domain/homeSay';
import { prepOf } from '../src/domain/nextThing';
import { isSang } from '../src/domain/plain';
import { notices } from '../src/domain/remind';
import { isSecret } from '../src/domain/secret';
import { leadLine } from '../src/domain/todayLead';
import { askItem, fixDay, fuDue, isScoreDue, putAsk, setAnswer, sawTwice, twice } from '../src/services/homeLine';
import { moreNotices, pickedPlan } from '../src/services/homePlan';
import { comingDates, keepDates, setPicked } from '../src/services/picked';
import { putTa, readTa } from '../src/services/ta';
import { DoneSheet, NOTE_KEY, NOTE_MAX } from '../src/ui/DoneSheet';
import { AfterAsk, LineMore, OwedNext } from '../src/ui/NextThing';
import { oftenDefault } from '../src/ui/TodayView';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));

const D = '2027-01-23', E = '2027-01-22', N = '2027-01-24';
const at = (s: string) => vi.setSystemTime(new Date(`${s}+08:00`));
beforeEach(() => { localStorage.clear(); location.hash = ''; vi.useFakeTimers({ toFake: ['Date'] }); at('2027-01-10T09:00:00'); vi.stubGlobal('fetch', () => Promise.reject(new Error('offline'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

const ALL: [EventId, string][] = [...EVENT_LIST.filter((x) => !HIDDEN_EVENTS.includes(x.id)).map((x) => [x.id, dayName(x.id, showLabel(x.label))] as [EventId, string]),
  ['jiaqu', '领证'], ['shangren', '辞职'], ['chuxing', '旅游'], ['chuxing', '出差'], ['yanke', '表白'], ['yanke', '相亲'], ['kaoshi', '面试'], ['qiuyi', '近视手术'], ['qiuyi', '复查']];
/** 前一晚、当天早、当天晚、第二天问、答完（顺利／有点波折），真走一遍。 */
async function five(id: EventId, name: string) {
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ picked: true, daily: '08:00' }));
  setPicked(id, D, name);
  const x = comingDates('').find((v) => v.date === D)!, h = { days: [{ name: x.name, date: x.date, sang: x.sang, event: x.event }] };
  const lead = (d: string, hr: number) => { at(`${d}T${String(hr).padStart(2, '0')}:10:00`); const s = homeSay(h, d, '今天'); return s ? leadLine({ say: `${s.s}。` }, { date: d, ji: [] }, [], undefined, '今天', { h: hr, home: h }) : ''; };
  const ns = notices({ picked: true, daily: '08:00' }, '2027-01-10T09:00', { days: [], picked: await pickedPlan('2027-01-10') });
  const ring = (p: string) => ns.filter((n) => n.at.startsWith(p)).map((n) => `${n.title}｜${n.body}`).join('／');
  const eve = `${lead(E, 20)}｜${ring(`${E}T20`)}`, day = `${lead(D, 8)}｜${ring(D)}`, night = lead(D, 21);
  at(`${N}T09:00:00`);
  const ask = [askItem(x, N).name, ...moreNotices({ picked: true }, N, []).filter((v) => v.at.startsWith(N)).map((v) => `${v.title}｜${v.body}`)].join('｜');
  const e = errandOf(x.name, x.event, x.sang);
  return { x, eve, day, night, ask, ok: x.sang || isCare(x.name, x.event) ? doneSay(x.name, x.sang, x.event) : e.ok, meh: e.meh };
}

describe('五段话：105 件事一件件对', () => {
  it.each(ALL)('%s %s', async (id, name) => {
    const f = await five(id, name), all = [f.eve, f.day, f.night, f.ask, f.ok, f.meh].join('\n');
    expect(f.eve && f.day && f.night && f.ask).toBeTruthy();
    // 瞒着的一个字不漏：首页、提醒都不写是什么事（答完那句在他自己点开的卡里）
    if (isSecret(f.x.name, f.x.event)) expect([f.eve, f.day, f.night, f.ask].join('\n')).not.toContain(f.x.name);
    // 丧事、看病手术不恭喜，不问开不开心
    if (f.x.sang || isCare(f.x.name, f.x.event)) expect(all).not.toMatch(/恭喜|顺利吗|玩得|开心/);
    // 没有清单的不叫人点开看（N23h-2）
    if (!prepOf(f.x.name, f.x.event)) expect(all).not.toMatch(/要备的|要带什么|点开看|点开对/);
    // 不是办喜事的，不提戒指
    if (id !== 'jiaqu' && id !== 'dinghun') expect(all).not.toMatch(/戒指/);
    expect(all).not.toMatch(/undefined|。。|，，/);
  });
  it('只领证：证件照片，不提戒指红包（r15h-1）', async () => {
    const f = await five('jiaqu', '领证');
    for (const s of [f.eve, f.day]) { expect(s).toMatch(/证件/); expect(s).not.toMatch(/戒指|红包|婚礼/); }
  });
  it('出去玩的不像办公事（r39h-5）', async () => {
    const f = await five('diaoyu', '钓鱼');
    expect(f.ask).toContain('钓得怎样');
    expect(`${f.ok}${f.meh}`).not.toMatch(/办好|办成/);
  });
});

const line = (name: string, event: EventId, date: string) => ({ key: `${event}|${date}`, name, event, date, sang: false, hash: `#/pick?e=${event}&d=${date}` });
describe('办完以后', () => {
  it('还没到的那件不放「已经去过了」，当天才有（N23h-6）', () => {
    setPicked('qiusi', '2027-02-14', '求子');
    const { container, unmount } = render(<LineMore items={[line('求子', 'qiusi', '2027-02-14')]} today="2027-01-24" />);
    expect(container.textContent).not.toMatch(/已经/);
    unmount();
    at('2027-02-14T10:00:00');
    render(<LineMore items={[line('求子', 'qiusi', '2027-02-14')]} today="2027-02-14" />);
    expect(screen.getByText(/已经/)).toBeTruthy();
  });
  it('有下回的几件隔几天写明，丧事、领证、手术没有「下回」', () => {
    expect(AGAIN.diaoyu).toBe(5);
    for (const e of ['jiaqu', 'qiuyi', 'anzang', 'banjia', 'qiyue']) expect(e in AGAIN).toBe(false);
  });
  it('表白答「成了」接哪天在一起的，「再等等」不问（05h-1）', () => {
    setPicked('yanke', '2027-01-23', '表白'); at('2027-01-23T23:30:00');
    const it0 = { ...line('表白', 'yanke', '2027-01-23'), ask: 'after' as const, of: '表白' };
    const a = render(<AfterAsk item={it0} today="2027-01-23" />);
    fireEvent.click(screen.getByText('成了'));
    expect(a.container.textContent).toMatch(/哪天在一起的/);
    a.unmount(); localStorage.clear(); setPicked('yanke', '2027-01-23', '表白');
    const b = render(<AfterAsk item={it0} today="2027-01-23" />);
    fireEvent.click(screen.getByText('再等等'));
    expect(b.container.textContent).not.toMatch(/在一起/);
  });
  it('领完证问一句记成家里人，叫法一起换，生日接过去（r15-N4）', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ birth: '1990-03-02', nvBirth: '1992-05-06', engaged: true, self: '女' }] }));
    setPicked('jiaqu', D, '领证'); at(`${N}T09:00:00`);
    render(<AfterAsk item={{ ...line('领证', 'jiaqu', D), ask: 'after', of: '领证' }} today={N} />);
    fireEvent.click(screen.getByText('顺利'));
    expect(screen.getByRole('group', { name: '记成家里人' }).textContent).toMatch(/新郎记成家里人/);
    fireEvent.click(screen.getByText('叫老公'));
    const j = JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0];
    expect(j).toMatchObject({ nanName: '老公', birth: '1990-03-02', nvBirth: '1992-05-06' });
    expect(j.engaged).toBeFalsy();
    expect(readTa()).toMatchObject({ name: '老公', birth: '1990-03-02', mate: true });
  });
  it('考完先问哪天回家、开学哪天；面试不问这两样（r06h）', () => {
    setPicked('kaoshi', D, '期末考试'); at(`${N}T09:00:00`);
    const a = render(<AfterAsk item={{ ...line('期末考试', 'kaoshi', D), ask: 'after', of: '期末考试' }} today={N} />);
    fireEvent.click(a.container.querySelector('button')!);
    expect(a.container.textContent).toMatch(/哪天回家？[\s\S]*开学哪天？/);
    a.unmount(); localStorage.clear(); setPicked('kaoshi', D, '面试');
    const b = render(<AfterAsk item={{ ...line('面试', 'kaoshi', D), ask: 'after', of: '面试' }} today={N} />);
    fireEvent.click(b.container.querySelector('button')!);
    expect(b.container.textContent).not.toMatch(/开学|哪天回家/);
  });
  it('考完两个星期以上，问的是出了没有，不再问哪天出', () => {
    const x = { name: '考研', event: 'kaoshi', date: '2026-12-26' };
    expect(isScoreDue(x, '2026-12-30')).toBe(false);
    expect(isScoreDue(x, '2027-02-22')).toBe(true);
  });
  it('搬完家，首页留着下一件，「不用了」就收，七天后自己没了（r17h-3）', async () => {
    setPicked('banjia', D, '搬家'); at(`${N}T09:00:00`); setAnswer({ name: '搬家', date: D }, 'ok');
    const a = render(<OwedNext today={N} />);
    expect(a.container.textContent).toMatch(/下一件：安床/);
    fireEvent.click(screen.getByText('不用了'));
    a.unmount();
    expect(render(<OwedNext today={N} />).container.textContent).toBe('');
    cleanup(); localStorage.removeItem('huangli.nextask.v1');
    expect(render(<OwedNext today="2027-02-02" />).container.textContent).toBe('');
  });
  it('办过的事一张单：手术和几回复查一回一行，写的那句存住、最多 40 字（第 132 条）', () => {
    setPicked('qiuyi', '2027-01-12', '近视手术'); fixDay('qiuyi', '2027-01-20', '复查'); at('2027-02-01T09:00:00');
    const x = { ...comingDates('').find((v) => v.name === '近视手术')!, drop: () => {} };
    const { container } = render(<DoneSheet x={x as never} today="2027-02-01" />);
    const boxes = container.querySelectorAll('input');
    expect(boxes.length).toBe(2);
    fireEvent.change(boxes[1], { target: { value: '视力一点零'.repeat(20) } });
    expect(Object.values(JSON.parse(localStorage.getItem(NOTE_KEY)!)).map((s) => (s as string).length)).toEqual([NOTE_MAX]);
    expect(container.innerHTML).not.toMatch(/#\/today\?d=/);
  });
});

describe('说一次就一次，没人理的隔三天再说一次（第 126 条）', () => {
  it('问话：当天一直在，第三天再问一回，一共两回', () => {
    expect(twice('x1', '2027-01-10')).toBe(true); sawTwice('x1', '2027-01-10');
    expect([twice('x1', '2027-01-10'), twice('x1', '2027-01-11'), twice('x1', '2027-01-13')]).toEqual([true, false, true]);
    sawTwice('x1', '2027-01-13');
    expect([twice('x1', '2027-01-13'), twice('x1', '2027-01-16'), twice('x1', '2027-02-16')]).toEqual([true, false, false]);
    putAsk('x2', 'x'); expect(twice('x2', '2027-01-10')).toBe(false);
  });
  // 真手机：每天 9:05 打开一次重排，响过的不再排着；一条条记下真响的（r10h-2）
  const phone = (from: string, n: number, on: (d: string) => void) => { const rang: string[] = []; for (let i = 0; i < n; i++) { const d = new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10); at(`${d}T09:05:00`); const ns = moreNotices({ picked: true }, d, []).filter((v) => /复查|约了没有|那件事，过去/ /* 锁屏上不写是什么事 */.test(v.title + v.body) && v.at > `${d}T09:05` && v.at <= `${new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)}T09:05`); rang.push(...ns.map((v) => v.at.slice(0, 10))); on(d); } return rang; };
  it('点了「过三天再说」真等三天：第二天、第三天不响', () => {
    setPicked('qiuyi', '2027-01-18', '近视手术');
    const rang = phone('2027-01-19', 14, (d) => { if (d === '2027-01-25') keepDates('next', [{ name: '约复查', date: '2027-01-28', hash: '#/wode?fu=2027-01-18' }]); });
    expect(rang[0]).toBe('2027-01-25');
    expect(rang).not.toContain('2027-01-26'); expect(rang).not.toContain('2027-01-27');
  });
  it('一直没理：一周那档一共两回，隔三天', () => {
    setPicked('qiuyi', '2027-01-18', '近视手术');
    expect(phone('2027-01-19', 20, () => {})).toEqual(['2027-01-25', '2027-01-28']);
  });
  it('手术后复查：满七天说，没理的隔三天再说一次，然后不说', () => {
    setPicked('qiuyi', '2027-01-10', '近视手术');
    const on = Array.from({ length: 20 }, (_, i) => new Date(Date.UTC(2027, 0, 11 + i)).toISOString().slice(0, 10)).filter((d) => { at(`${d}T09:00:00`); return !!fuDue(d); });
    expect(on[0]).toBe('2027-01-17');
    expect(on.at(-1)! <= '2027-01-23').toBe(true);
  });
});

describe('瞒着的事不连带摆出来（r15h-2、r24h-4）', () => {
  it('定了入职、瞒着的婚事，常看里没有「入职」「结婚」', () => {
    setPicked('shangren', '2027-01-20', '入职');
    expect(oftenDefault({}, '2027-01-10')).not.toContain('shangren');
    localStorage.setItem('huangli.lingzheng', 'true'); setPicked('jiaqu', '2027-01-21', '领证');
    expect(oftenDefault({}, '2027-01-10')).not.toContain('jiaqu');
  });
  it('一回就完的事认事项：自己起过名字的也认得', () => {
    expect(doneOnce('旺角店开业', false, 'kaiye')).toBeTruthy();
    expect(isSang('安葬')).toBe(true);
  });
  it('存着的 TA 不因为别的事改叫法', () => { putTa({ name: '小林', birth: '1995-01-01' }); expect(readTa()!.name).toBe('小林'); });
});
