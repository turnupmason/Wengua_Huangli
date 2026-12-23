// @vitest-environment jsdom
/** D-0044分给 M 组的界面：开提醒的每个入口点完真排得出来、周末提前过先看宜不宜请客。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { phone, server } from './round13-M-walk';
import { addFamily } from '../src/services/family';
import { addPicked } from '../src/services/picked';
import { readRemind, saveRemind } from '../src/services/remind';
import { NextThing, RemindMe } from '../src/ui/NextThing';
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
  ['家里的日子：到日子提醒我', async () => { addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }]); render(<RemindMe kind="birth" />); await tap(/到日子提醒我/); }],
  ['理发：过四周说一声', async () => { saveRemind({ picked: true }); addPicked('titou', '2026-12-26'); render(<NextThing name="理发" date="2026-12-26" event="titou" today={TODAY} />); await tap(/^好$/); }],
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
    await waitFor(() => expect(text()).toContain('手机还没问过要不要允许通知'));
    expect(bare(document.querySelector('.remind-switch')!.textContent!)).toBe('初一、十五');
    await tap(/现在就问/);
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
      if (!e) continue;
      said++;
      const [, mo, da] = /选(\d+)月(\d+)日/.exec(e)!, at = `${mo === '12' ? 2026 : 2027}-${mo.padStart(2, '0')}-${da.padStart(2, '0')}`;
      expect((await fetchOften(at, 1, [{ e: 'yanke' }])).days[0].tiers[0].tier, e).not.toMatch(/凶/);
      if (/周六那天不宜请客/.test(e)) sunday++;
    }
    expect([said > 5, sunday > 0]).toEqual([true, true]);
  }, 120000);
});
