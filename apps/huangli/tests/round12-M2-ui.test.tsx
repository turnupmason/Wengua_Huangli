// @vitest-environment jsdom
/** D-0042 第八节分给 M 组的界面：就地问一次要不要提醒、停在那一格、我家「你」、合婚带生日、「我的」过了的日子。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { addFamily } from '../src/services/family';
import { addPicked } from '../src/services/picked';
import { readRemind, saveRemind } from '../src/services/remind';
import { NextThing, RemindMe } from '../src/ui/NextThing';
import { JiaCard } from '../src/ui/JiaCard';
import { MineView } from '../src/ui/MineView';
import { RemindView } from '../src/ui/RemindView';
import { AskDaily } from '../src/ui/TodayExtras';
import HehunTool from '../src/ui/dianji/tools/HehunTool';

const TODAY = '2026-12-22';
let day = TODAY, app = true, perm = 'granted', hour = 20;
vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day, h: hour }) }; });
vi.mock('../src/services/digest', () => ({ digest: async () => [], myDigest: async () => { throw new Error('断网'); }, homeNow: () => ({ days: [] }) }));
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: perm }), requestPermissions: async () => ({ display: perm }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {} } }));
beforeEach(() => { day = TODAY; app = true; perm = 'granted'; hour = 20; localStorage.clear(); sessionStorage.clear(); location.hash = '#/today'; vi.stubGlobal('fetch', vi.fn(async () => new Response('{"hours":{}}'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const bare = (s: string) => s.replace(/[\s\u2060\u200b]/g, '');
const text = () => bare(document.body.textContent!);
const find = (n: string | RegExp) => screen.queryAllByRole('button').find((b) => { const t = bare(b.textContent!); return typeof n === 'string' ? t === bare(n) : n.test(t); });
const tap = (n: string | RegExp) => { const b = find(n); if (!b) throw new Error(`没有按钮 ${n}：${text()}`); fireEvent.click(b); };
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const saved = () => JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets.at(-1);

describe('要不要提醒，就地问一次', () => {
  it('L02-A：看到「今天对你」就问，点「好」就开每晚 9 点；第二天不再问，留一行小字', async () => {
    render(<AskDaily />);
    expect(text()).toMatch(/每晚9点说一声明天对你怎样？/);
    expect(screen.queryAllByRole('button').map((b) => bare(b.textContent!))).toEqual(['好', '不用']); // D-0047 第 78 条：只两颗按钮，排得进一行
    expect(readRemind().daily).toBeUndefined(); // 没点之前不替他开
    tap('好');
    await waitFor(() => expect(text()).toMatch(/好，每晚9点说明天/));
    expect(readRemind().daily).toBe('21:00');
    // 点完和问话同一种一行：两个链接包成一组（一行放不下整组折下去），「改钟点」不再带「周几响」
    expect([...document.querySelectorAll('.fm-remind.is-said > .fm-links > a')].map((a) => [bare(a.textContent!), a.getAttribute('href')])).toEqual([['改钟点›', '#/tixing?to=day'], ['放到桌面上›', '#/tixing?to=desk']]);
    cleanup(); localStorage.clear();
    render(<AskDaily />);
    await waitFor(() => expect(localStorage.getItem('huangli.askremind.v1')).toMatch(TODAY));
    cleanup(); day = '2026-12-23';
    render(<AskDaily />);
    expect(find('好')).toBeUndefined();
    expect(document.querySelector('a')!.getAttribute('href')).toBe('#/tixing?to=day');
  });
  it('D-0047 第 78 条：早上 5 点到 11 点来的问早上那句，点「好」开的是早上 8 点；别的钟点（半夜也算）问晚上那句', async () => {
    hour = 9;
    render(<AskDaily />);
    expect(text()).toMatch(/每早8点说一声今天对你怎样？/);
    tap('好');
    await waitFor(() => expect(text()).toMatch(/好，每早8点说今天。改钟点/)); // 和问话同一个说法，402 宽才放得进一行
    expect(readRemind().daily).toBe('08:00');
    for (const h of [11, 1, 4]) { cleanup(); localStorage.clear(); hour = h; render(<AskDaily />); expect(text(), `${h} 点`).toMatch(/每晚9点说一声明天对你怎样？/); }
    cleanup(); localStorage.clear(); hour = 9;
    render(<AskDaily plain />);
    expect(text()).toMatch(/每早8点说一声今天宜什么？/);
  });
  it('手机没允许通知的，照实说发不出来；网页不问，给去订日历的小字', async () => {
    perm = 'denied';
    render(<AskDaily />); tap('好');
    await waitFor(() => expect(text()).toMatch(/没允许通知，现在发不出来/));
    expect(document.querySelector('.fm-remind')!.className).toBe('fm-remind'); // 这句长，照旧多行，不套一行的排法
    expect(bare(document.querySelector('.fm-remind > p')!.textContent!)).toMatch(/打开「通知」就好。打开手机设置$/); // D-0047 交主线 B3：一下到系统设置
    cleanup(); localStorage.clear(); app = false;
    render(<AskDaily />);
    expect(find('好')).toBeUndefined();
    expect(text()).toMatch(/每天早上或晚上，提醒我看一句/);
  });
  it('N14-3：从提醒点进来（me=1）先停在「今天对你」，地址收干净', () => {
    const roll = vi.fn(); Element.prototype.scrollIntoView = roll;
    location.hash = '#/today?me=1';
    render(<section className="leaf-foryou"><AskDaily /></section>);
    expect(roll).toHaveBeenCalled();
    expect(location.hash).toBe('#/today');
  });
  it('N14-1：家里的日子已经开着的写清、能一下关掉，关了不自己又开', async () => {
    addFamily([{ kind: 'birth', name: '妈妈', m: 12, d: 12 }]);
    saveRemind({ birth: true });
    render(<RemindMe kind="birth" />);
    expect(text()).toMatch(/到日子会提醒你/);
    tap('关掉提醒'); // 盲审四：光写「关掉」，读屏听不出关的是什么
    expect(readRemind().birth).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('huangli.askremind.v1')!).birth).toBe('off');
  });
  it('N03-4、N03-9：定下理发时问一次过四周说不说；会响几次照剩下的天数写', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 10) }); // 会响几次看真钟点；离 12-30 不到七天、还没到前一晚
    saveRemind({ picked: true });
    addPicked('titou', '2026-12-30');
    const at = (<NextThing name="理发" date="2026-12-30" today={TODAY} event="titou" />);
    render(at);
    await waitFor(() => expect(text()).toMatch(/前一晚8点、当天早上各说一次/));
    expect(text()).not.toMatch(/提前7天/);
    expect(text()).toMatch(/剪完三四周，挑个合适的日子说一声/);
    tap('不用');
    cleanup(); render(at);
    expect(text()).not.toMatch(/剪完三四周/);
    expect(readRemind().cut).toBeUndefined();
  });
});

describe('进提醒页停在那一格', () => {
  const first = () => bare(document.querySelector('.remind-card')!.textContent!);
  it('N08-4、N09-4、N11-5：带 to 的那一格放最上面；没带的照旧次序；网页从「每天一句」进来只勾这一样', async () => {
    location.hash = '#/tixing?to=day';
    render(<RemindView />); expect(first()).toMatch(/^每天说一句.*早上说今天.*晚上说明天/); expect(readRemind().daily).toBeUndefined();
    cleanup(); location.hash = '#/tixing?to=desk';
    render(<RemindView />); expect(first()).toMatch(/^放到桌面和锁屏/);
    cleanup(); location.hash = '#/tixing';
    render(<RemindView />); expect(first()).toMatch(/^每天说一句/);
    cleanup(); app = false; location.hash = '#/tixing?to=day';
    render(<RemindView />); expect(first()).toMatch(/^订到手机日历里/);
    const on = () => [...document.querySelectorAll<HTMLInputElement>('.remind-feeds input')].map((x) => x.checked);
    expect(on()).toEqual([false, false, false, false, true]);
    cleanup(); location.hash = '#/tixing';
    render(<RemindView />); expect(on()).toEqual([true, true, false, true, false, false]); // 节气下面多一格「前一晚也响」，默认不勾;
  });
});

describe('我家、合婚、我的', () => {
  it('L04-A：先填生日再选「已婚」没说哪一方，存了叫「你」；回来选「妻子」，生日跟着搬过去', () => {
    jia({ single: true, birth: '1996-06-18' });
    render(<JiaCard />);
    tap('已婚');
    expect(text()).toMatch(/不选就先叫「你」/);
    expect(text()).toMatch(/你的生日/);
    tap('保存');
    expect(saved()).toMatchObject({ birth: '1996-06-18', yet: true });
    cleanup();
    render(<JiaCard />);
    expect(text()).toMatch(/你是哪一方/);
    tap('妻子');
    tap('保存');
    expect(saved()).toMatchObject({ nvBirth: '1996-06-18', self: '女' });
    expect([saved().birth, saved().yet]).toEqual([undefined, undefined]);
  });
  it('L04-A：回来选「丈夫」就留在原处；放弃修改照旧叫「你」', () => {
    jia({ yet: true, birth: '1996-06-18' });
    render(<JiaCard />);
    tap('丈夫');
    tap('保存');
    expect(saved()).toMatchObject({ birth: '1996-06-18', self: '男' });
    expect(saved().yet).toBeUndefined();
  });
  it('N14-5：填过自己生日、没说性别的，合婚点一下填到男方或女方', () => {
    jia({ single: true, birth: '1996-06-18', time: '08:30' });
    render(<HehunTool />);
    const v = () => [...document.querySelectorAll<HTMLInputElement>('.hh-who .alm-jia-birth input')].map((x) => x.value).filter((x) => x.startsWith('1996'));
    expect(text()).toMatch(/你的生日填到/);
    expect(find('这一套没有填生日')).toBeUndefined();
    tap('女方');
    expect(v()).toHaveLength(1);
    expect(document.querySelectorAll('.hh-who')[1].querySelector<HTMLInputElement>('.alm-jia-birth input')!.value).toMatch(/^1996/);
  });
  it('L04-D：「这个月」列出过了的忌日、生日', () => {
    location.hash = '#/wode';
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 5 }]); // 2026 年冬月初五＝12月13日
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/过了的12月13日（周日）爷爷的忌日/);
  });
  it('L01-F：「我的」里问过考试的，写考完第二天再问', () => {
    location.hash = '#/wode'; app = false;
    localStorage.setItem('huangli.asks', JSON.stringify([{ q: '高数能不能过', date: TODAY, at: TODAY, time: '10:00', gong: '大安' }]));
    addPicked('kaoshi', '2027-01-06');
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/1月7日再问你准不准/);
  });
});
