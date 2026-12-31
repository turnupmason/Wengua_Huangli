// @vitest-environment jsdom
/** 18 位重走（D-0042 第九节）分给 M 组的界面：开提醒的每个入口点完真排得出来、周末提前过先看宜不宜请客。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { phone, server } from './round13-M-walk';
import { addFamily } from '../src/services/family';
import { addPicked } from '../src/services/picked';
import { readRemind, saveRemind } from '../src/services/remind';
import { AskFest, NextThing, RemindMe } from '../src/ui/NextThing';
import { MineView } from '../src/ui/MineView';
import { cutNote, moreNotices } from '../src/services/homePlan';
import { holdDay } from '../src/services/homeLine';
import { homeYear, yearHours } from '../src/services/homeYear';
import { goodDays, nextCut } from '../src/services/goodDays';
import { doneWord } from '../src/domain/after';
import { searchEvents } from '../src/domain/eventSearch';
import { guonian } from '../src/domain/guonian';
import { FamilyDays } from '../src/ui/FamilyDays';
import { RemindView } from '../src/ui/RemindView';
import { AskDaily } from '../src/ui/TodayExtras';
import ShendanTool from '../src/ui/dianji/tools/ShendanTool';

const TODAY = '2026-12-23';
let perm = 'prompt', answer = 'granted';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async () => {} }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {
  checkPermissions: async () => ({ display: perm }), requestPermissions: async () => { perm = answer; return { display: perm }; },
  getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (x: { notifications: typeof phone.notices }) => { phone.notices = [...x.notifications]; },
} }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${TODAY}T09:00`));
  perm = 'prompt'; answer = 'granted'; phone.notices = []; localStorage.clear(); sessionStorage.clear(); location.hash = '#/today'; server();
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const bare = (s: string) => s.replace(/[\s⁠​]/g, '');
const text = () => bare(document.body.textContent!);
const find = (n: RegExp) => [...document.querySelectorAll<HTMLElement>('button,[role=switch]')].find((b) => n.test(bare(b.textContent || b.closest('label')?.textContent || '')));
const tap = async (n: RegExp) => { await waitFor(() => expect(find(n), `没有按钮 ${n}：${text()}`).toBeTruthy()); fireEvent.click(find(n)!); };
const rows = (n: number) => waitFor(() => expect(phone.notices.length).toBeGreaterThan(n), { timeout: 15000 });

/** 每个「顺手开提醒」的入口：先备好这样提醒要说的事，再点。 */
const DOORS: [string, () => Promise<void>][] = [
  ['神诞与斋日：初一、十五前一晚提醒我', async () => { render(<ShendanTool />); await tap(/^农历月$/); await tap(/^查一查/); await tap(/初一、十五前一晚提醒我/); }],
  ['神诞与斋日：哪位神前一晚提醒我', async () => { render(<ShendanTool />); await tap(/找神佛/); await tap(/^观音$/); await tap(/^前一晚提醒我/); }],
  ['定好日子：到时提醒我', async () => { addPicked('banjia', '2027-01-20'); render(<RemindMe kind="picked" />); await tap(/到时提醒我/); }],
  ['家里的日子：到时提醒我', async () => { addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }]); render(<RemindMe kind="birth" />); await tap(/到时提醒我/); }],
  ['理发：下回说一声', async () => { saveRemind({ picked: true }); addPicked('titou', '2026-12-26'); render(<NextThing name="理发" date="2026-12-26" event="titou" today={TODAY} />); await tap(/^好$/); }],
  ['立完碑：清明、中元说一声', async () => { addPicked('libei', '2026-12-22'); render(<AskFest today={TODAY} />); await tap(/^好$/); }],
  ['今天对你：每晚 9 点', async () => { render(<AskDaily />); await tap(/^好$/); }],
  ...(['定好的日子', '家里的日子', '过节', '下周怎么安排', '初一、十五', '每天说一句'].map((t): [string, () => Promise<void>] => [`提醒页开关：${t}`, async () => { if (t === '定好的日子') addPicked('banjia', '2027-01-20'); if (/家里|下周/.test(t)) addFamily([{ kind: 'birth', name: '奶奶', m: 11, d: 20 }]); render(<RemindView />); await tap(new RegExp(`^${t}`)); }])),
  ['提醒页：我拜的神', async () => { render(<RemindView />); await tap(/^观音菩萨$/); }],
];
describe('N05-1 开提醒的入口都走同一条路', () => {
  it.each(DOORS)('%s：问允许，排得出来', async (_n, go) => { await go(); await rows(0); expect(perm).toBe('granted'); }, 30000);
  it('点完当场说哪天响；没允许就照实说', async () => {
    render(<ShendanTool />);
    await tap(/^农历月$/); await tap(/^查一查/);
    await tap(/初一、十五前一晚提醒我/);
    await waitFor(() => expect(text()).toContain('好，1月7日晚上8点提醒你')); // 腊月初一是 1 月 8 日
    await rows(20);
    expect(document.querySelector('a[href="#/tixing?to=moon"]')).toBeTruthy(); // N05-11
    cleanup(); localStorage.clear(); phone.notices = []; perm = 'prompt'; answer = 'denied';
    render(<ShendanTool />);
    await tap(/^农历月$/); await tap(/^查一查/);
    await tap(/初一、十五前一晚提醒我/);
    await waitFor(() => expect(text()).toContain('手机没允许通知，现在发不出来'));
    expect(phone.notices).toEqual([]);
  }, 30000);
  it('N05-1、N05-11：开关早就开着、手机还没问过的，提醒页照实说，点一下就补上；从哪里来停在哪一格', async () => {
    saveRemind({ moon: true });
    location.hash = '#/tixing?to=moon';
    render(<RemindView />);
    await waitFor(() => expect(text()).toContain('还没允许通知，开了也收不到'));
    const sw = document.querySelector('.remind-switch input')!; // 说明写在题目底下（第三十三批 5）：读屏先报题目，说明跟在后面
    expect(sw.getAttribute('aria-label')).toBe('初一、十五');
    expect(document.getElementById(sw.getAttribute('aria-describedby')!)?.textContent).toMatch(/^前一晚/);
    await tap(/去允许/);
    await rows(0);
    await waitFor(() => expect(text()).not.toContain('手机还没问过'));
    expect(readRemind()).toEqual({ moon: true });
  }, 30000);
  it('别处不许自己存了就算开', () => {
    const src = resolve(__dirname, '../src');
    const bad = readdirSync(src, { recursive: true }).map(String).filter((f) => /\.tsx$/.test(f)).flatMap((f) => readFileSync(resolve(src, f), 'utf8').split('\n').filter((l) => /saveRemind\(\{.*\b(moon|picked|birth|fest|week|cut|daily)\b: true/.test(l)).map((l) => `${f}: ${l.trim()}`));
    expect(bad).toEqual([]);
  });
});

describe('N05-2 周末提前过', () => {
  it('那两天宴客都是凶的不写；只有周六凶的说周日，写明白；断网不写', async () => {
    addFamily([{ kind: 'birth', name: '婆婆', m: 12, d: 12 }]); // 1 月 19 日周二，前头 16、17 日
    render(<FamilyDays />);
    await waitFor(() => expect(text()).toContain('1月19日（周二）'));
    await new Promise((r) => setTimeout(r, 1500));
    expect(text(), text()).not.toContain('想周末提前过');
    cleanup(); localStorage.clear();
    const { loadYan, homeDays } = await import('../src/services/homePlan');
    const { fetchOften } = await import('../src/services/api');
    let said = 0, sunday = 0;
    for (const d of [6, 13, 20, 27]) for (let m = 1; m <= 11; m++) {
      const x = { id: '', kind: 'birth' as const, name: '小周', m, d, solar: true as const };
      await loadYan([x], TODAY);
      const e = homeDays([x], TODAY)[0].early;
      if (!e || /就当天过/.test(e)) continue; // 前一个周末两天都不宜请客的，直说当天过（N14f-3）
      said++;
      const [, mo, da] = /选(?:\d+年)?(\d+)月(\d+)日/.exec(e)!, at = `${mo === '12' ? 2026 : 2027}-${mo.padStart(2, '0')}-${da.padStart(2, '0')}`;
      expect((await fetchOften(at, 1, [{ e: 'yanke' }])).days[0].tiers[0].tier, e).not.toMatch(/凶/);
      if (/周六那天不宜请客/.test(e)) sunday++;
    }
    expect([said > 5, sunday > 0]).toEqual([true, true]);
  }, 120000);
});

describe('提醒里别的几条', () => {
  it('L03-L：满三周起头一个合适的日子提前三天说，和理发页同一天；四周里没有的照说；断网照四周说', async () => {
    let early = 0;
    for (const cut of ['2026-12-23', '2027-01-04', '2027-01-21', '2027-02-10', '2027-03-08', '2027-04-02', '2027-05-01', '2027-06-06']) {
      localStorage.clear(); addPicked('titou', cut);
      const [n] = await cutNote(TODAY);
      const at = (k: number) => new Date(Date.parse(cut) + k * 864e5).toISOString().slice(0, 10);
      const good = (await goodDays(at(21), 8, [{ e: 'titou' }])).titou!; // 七天里有周末的先给周末
      if (good.length) { early++; const d = /[?&]d=([\d-]+)/.exec(n.hash)![1], e = (await nextCut(cut))!.early ?? d; /* 先给周末、早几天也有的，照早的那天提前说（r01-30-2） */ expect((await goodDays(at(21), 24, [{ e: 'titou' }])).titou!.map((x) => x.date)).toContain(d); expect(n.at.slice(0, 10)).toBe(e > at(28) ? at(28) : new Date(Date.parse(e) - 3 * 864e5).toISOString().slice(0, 10)); expect(n.title).toMatch(/^该理发了：\d+月\d+日（周.）.*合适$/); }
      else { expect(n.at).toBe(`${at(28)}T10:00`); expect(n.body).toMatch(/满四周了/); }
    }
    expect(early).toBeGreaterThan(5);
    vi.stubGlobal('fetch', async () => { throw new Error('断网'); });
    localStorage.clear(); sessionStorage.clear(); addPicked('titou', '2027-08-03');
    expect((await cutNote(TODAY))[0].at).toBe('2027-08-31T10:00');
  }, 60000);
  it('L04-F、N05-4：初九拜天公前一晚说；过年安排有的，我们家的一年都有；送灶写上广东叫谢灶', () => {
    const xs = moreNotices({ fest: true }, '2027-01-21', []);
    const t = xs.find((x) => /拜天公/.test(x.title))!;
    expect([t.at, t.title]).toEqual(['2027-02-13T20:00', '明天是正月初九，拜天公']);
    expect(t.body).toMatch(/福建、台湾、南洋的福建人.*今晚就备供。$/);
    expect(xs.filter((x) => /小年/.test(x.title)).map((x) => x.body).join()).toMatch(/谢灶/); // 三天前那条说老习俗，前一晚只说今晚备什么
    const year = homeYear('2027-01-10', {}).flatMap((m) => m.rows.map((r) => r.title));
    for (const r of guonian('2027-01-10').rows) expect(year).toContain(r.name);
    expect(xs.map((x) => x.title).join()).not.toMatch(/初二|初三|初七/); // 只列不响
  });
  it('N02-7、N28-3：开了「过节」的，过了腊八、腊月十九各说一次过年安排，点了直达；没开的不说', () => {
    expect(moreNotices({ fest: true }, TODAY, []).filter((x) => x.hash === '#/guonian').map((x) => x.at)).toEqual(['2027-01-02T10:00' /* 离除夕还有 34 天（N34）；元旦让一天（D-0047 第 179 条） */, '2027-01-16T10:00', '2027-01-26T10:00']);
    for (const r of [{}, { moon: true }, { daily: '08:00' }, { gods: ['观音诞'] }, { birth: true }]) expect(moreNotices(r, TODAY, []).filter((x) => x.hash === '#/guonian')).toEqual([]);
  });
  it('N05-2：我们家的一年也先看宜不宜请客', async () => {
    addFamily([{ kind: 'birth', name: '婆婆', m: 12, d: 12 }]);
    const t = await yearHours(TODAY, {});
    const row = homeYear(TODAY, {}, t.hours, t.picks).flatMap((m) => m.rows).find((r) => /婆婆/.test(r.title))!;
    expect(row.says.join()).not.toMatch(/提前过/);
  }, 30000);
});

describe('叫法', () => {
  it('N01-3、N02-8：办过了怎么说，照他自己的叫法', () => {
    expect(([['面试', 'kaoshi'], ['考试', 'kaoshi'], ['提新车', 'qiyue'], ['提车', 'qiyue'], ['签约', 'qiyue'], ['买二手车', 'qiyue'], ['交定金', 'qiyue'], ['近视手术', 'qiuyi'], ['复查', 'qiuyi'], ['理发', 'titou'], ['出远门', 'chuxing'], ['剃胎头', 'titai'], ['搬家', 'banjia'], ['办签证', 'kaoshi']] as const).map(([n, e]) => doneWord(n, e)))
      .toEqual(['面过了', '考完了', '提过了', '提过了', '签过了', '买好了', '办过了', '做完了', '看过了', '刚剪过', '刚去过', '办过了', '搬过了', '办过了']);
  });
  it('N02-8：搜的是东西，定下来补上动词', () => {
    const said = (q: string) => searchEvents(q).hits.find((h) => h.said)?.said;
    expect(['新车', '提新车', '提车', '二手车', '合同', '签合同', '面试', '远门', '近视'].map(said)).toEqual(['提新车', '提新车', '提车', '买二手车', '签合同', '签合同', '面试', '出远门', '近视手术']);
  });
});

describe('我的', () => {
  it('r14-I：先放着的那天列在定好的日子里，写哪天问；能去掉', async () => {
    holdDay('jiaqu', '2027-02-14', '领证', TODAY);
    render(<MineView user={null} state="free" />);
    expect(text()).toContain('领证2月14日（周日），还没定，2月4日问你'.replace(/ /g, ''));
    expect(document.querySelector('[aria-expanded][aria-label], .home-acts [aria-expanded]')?.textContent ?? '').not.toMatch(/去掉哪一件|收起/); // 只有一件：直接能去掉（App 实拍 73）
    await tap(/^去掉$/);
    await waitFor(() => expect(text()).not.toContain('还没定'));
  }, 30000);
  it('N05-7：发给家人的话写明是谁、什么日子、今年哪天，多的只说还有几个', async () => {
    addFamily([['妈妈', 12, 12], ['爸爸', 1, 5], ['奶奶', 3, 3], ['爷爷', 5, 6], ['姑姑', 7, 7], ['舅舅', 8, 8]].map(([name, m, d]) => ({ kind: 'birth' as const, name: name as string, m: m as number, d: d as number })));
    let sent = { text: '', url: '' };
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: typeof sent) => { sent = x; } });
    render(<FamilyDays />);
    await tap(/^发给家人/);
    await waitFor(() => expect(document.querySelector('.home-names')).toBeTruthy());
    fireEvent.click([...document.querySelectorAll<HTMLElement>('.home-names button')].find((b) => b.textContent === '全选')!); // 默认只勾最近五个
    fireEvent.click([...document.querySelectorAll<HTMLElement>('.home-names button')].find((b) => /发给家人/.test(b.textContent!))!);
    await waitFor(() => expect(sent.url).toContain('#/wode?f='));
    expect(sent.text.split('\n')[0]).toBe('妈妈的农历生日，腊月十二，2027年1月19日（周二）');
    expect(sent.text.split('\n').slice(-2)).toEqual(['另外还有 1 个。', '点开能一次加到日历：']);
  }, 30000);
  it('19-G：忌日过后问一次清明、中元；答过不再问；没有这类日子的不问', async () => {
    render(<AskFest today={TODAY} />); expect(text()).toBe(''); cleanup();
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 13 }]); // 冬月十三是 12 月 21 日
    render(<AskFest today={TODAY} />);
    expect(text()).toContain('清明、中元这些节，提前几天说一声，要不要');
    await tap(/^不用$/); expect(text()).toBe(''); cleanup();
    render(<AskFest today={TODAY} />); expect(text()).toBe('');
  });
});
