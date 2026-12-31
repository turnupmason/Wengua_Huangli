import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { occurrences, type FamilyDay } from '../src/domain/familyDays';
import { familyAll, homeDays } from '../src/services/homePlan';
import { closeTa, exName, putTa, readTa } from '../src/services/ta';
import { duoDays, duoSay } from '../src/domain/duo';
import type { ForMe } from '../src/domain/forMe';
import { SaveTa } from '../src/ui/dianji/toolKit';
import { addFamily, readFamily } from '../src/services/family';
import { exportAll, markSaved, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';
import { notices } from '../src/domain/remind';
import { FamilyDays } from '../src/ui/FamilyDays';
import { KeepLine } from '../src/ui/KeepLine';
import { nowClock } from '../src/domain/almanacShared';
import { newCommission } from '../src/domain/pro';
import { MineView } from '../src/ui/MineView';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const day = (o: Partial<FamilyDay>): FamilyDay => ({ id: 'a', kind: 'other', name: '车险到期', m: 1, d: 4, ...o });
afterEach(() => { cleanup(); localStorage.clear(); });
const text = () => document.body.textContent!.replace(/[\u2060\u200b\s]/g, '');

describe('「别的」记还没到的日子（N38）', () => {
  it('那天就是头一回，不说周年；认识的那天照旧数周年', () => {
    expect(occurrences(day({ from: '2027-01-04' }), '2026-12-23', 2).map((o) => [o.date, o.title])).toEqual([['2027-01-04', '车险到期'], ['2028-01-04', '车险到期']]);
    expect(occurrences(day({ name: '认识的那天', from: '2024-01-04' }), '2026-12-23')[0].title).toBe('认识的那天三周年');
    expect(occurrences(day({ kind: 'wed', name: '', from: '2026-12-23', m: 12, d: 23 }), '2026-12-23')[0].date).toBe('2027-12-23'); // 办婚礼当天还不是周年
  });
  it('提前几天自己选；已经过了提前两周那天的，退回提前 3 天说', () => {
    expect(homeDays([day({ from: '2027-01-04', lead: 7 })], '2026-12-23')[0]).toMatchObject({ tell: '2026-12-28', plain: true });
    expect(homeDays([day({ from: '2027-01-04', lead: 14 })], '2026-12-23')[0].tell).toBe('2027-01-01');
  });
  it('提醒只说一声，不叫人吃饭；结婚纪念日照旧', () => {
    const say = (x: FamilyDay) => notices({ birth: true }, '2026-12-23T12:00', { days: [], picked: [], home: homeDays([x], '2026-12-23') }).map((n) => `${n.title}｜${n.body}`).join('\n');
    const car = say(day({ from: '2027-01-04', lead: 7 }));
    expect(car).toContain('今天车险到期｜别忘了。' /* 5.11：不是节日、生日的不说「是」；「今天」后面不再写一遍日期 */);
    expect(car).not.toMatch(/周年|吃顿饭/);
    expect(say(day({ kind: 'wed', name: '', from: '2024-01-04' }))).toContain('一起吃顿饭吧');
  });
  it('页面上照原步骤记：车险到期、还没到的日子、默认提前两周，能改', async () => {
    const at = plus(nowClock().day, 40);
    const r = render(<FamilyDays />);
    const tap = (t: string) => fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent!.replace(/[\u2060\s]/g, '') === t.replace(/\s/g, ''))!);
    tap('＋记一个日子'); tap('别的');
    fireEvent.change(r.container.querySelector('input[placeholder^="如："]')!, { target: { value: '车险到期' } });
    fireEvent.change(r.container.querySelector('input[type="date"]')!, { target: { value: at } });
    expect(r.container.querySelector('[aria-label="提前几天说"] [aria-pressed="true"]')!.textContent).toBe('14 天');
    tap('30 天'); tap('记下');
    expect(readFamily()).toMatchObject([{ name: '车险到期', from: at, lead: 30 }]);
    expect(text()).toMatch(/车险到期.*记好了，.*\d+月\d+日（周.）。/);
  });
});

describe('存过一份以后又添的（N37-2）', () => {
  it('说上次哪天存的、添了几样；换手机拿回来就是新的一份', () => {
    addFamily([{ kind: 'birth', name: '妈妈', m: 3, d: 8 }]);
    expect(sinceSaved()).toBeNull();
    markSaved('2026-12-23');
    expect(sinceSaved()).toEqual({ at: '2026-12-23', n: 0 });
    addFamily([{ kind: 'ji', name: '外婆', m: 12, d: 15 }, day({ from: '2027-01-04', lead: 30 })]);
    expect(sinceSaved()!.n).toBe(2);
    render(<KeepLine />); expect(text()).toContain('上次存过以后，家里的日子有添改，再存一份');
    const file = exportAll(); localStorage.clear();
    const f = readKeepFile(file)!; expect(takeBack(f).ok).toBe(true);
    expect(readFamily().map((x) => [x.name, x.lead])).toEqual([['妈妈', undefined], ['外婆', undefined], ['车险到期', 30]]);
  });
});

describe('存下的是前任，或自己冲日（N31-3、4、5）', () => {
  const me = (d: string, chong: boolean) => ({ date: d, chong, items: [{ kind: 'ren', word: '顺' }, { kind: 'men', word: '顺' }] }) as unknown as ForMe;
  it('自己冲的那天不劝约，往后几天也不挑', () => {
    expect(duoSay(me('2027-01-06', true), me('2027-01-06', false), '他')).toBe('今天照平常来往，走远点也行');
    expect(duoDays([me('2027-01-06', true), me('2027-01-07', false)], [me('2027-01-06', false), me('2027-01-07', false)]).map((x) => x.d)).toEqual(['2027-01-07']);
  });
  it('只记着的：生日不进家里的日子，不约，卡上不劝；存一份带得走', () => {
    putTa({ name: '前任', birth: '1998-03-02', quiet: true });
    expect([readTa()?.quiet, closeTa(), familyAll('2026-12-23')]).toEqual([true, null, []]);
    putTa({ name: '小林', birth: '1998-03-02' });
    expect([closeTa()?.name, familyAll('2026-12-23').length]).toEqual(['小林', 1]);
    expect([exName('前男友'), exName('前任'), exName('小林')]).toEqual([true, true, false]);
  });
  it('存的时候写明会记生日、会提醒，能选只记着', async () => {
    const r = render(<SaveTa me={{ birth: '1999-05-05' } as never} ta={{ birth: '1998-03-02' } as never} call="他" />);
    expect(text()).toMatch(/生日也记进「家里的日子」。/); // 网页响不了，不写「会提醒」（N17g-5）
    expect(text()).not.toMatch(/会提醒/);
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '只记着，不提醒')!);
    expect(readTa()).toMatchObject({ birth: '1998-03-02', quiet: true });
    await waitFor(() => expect(text()).toMatch(/好，只记着「.+」，不提醒/));
    cleanup(); localStorage.clear(); localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '21:00', birth: true }));
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    render(<SaveTa me={{ birth: '1999-05-05' } as never} ta={{ birth: '1998-03-02' } as never} call="他" />);
    expect(text()).toMatch(/生日也记进「家里的日子」，到日子、合适见面的前一晚会提醒/); // App 里真开着才写
    vi.stubGlobal('Capacitor', undefined);
  });
});

it('「我的」列最近动过的日课单，点了进那一张；没存过的不列（N39-6）', async () => {
  const c = { ...newCommission('marriage', '2027-01'), client: '甲先生（虚构）' };
  const { unmount } = render(<MineView user={null} state="free" />);
  expect(text()).not.toContain('日课单');
  unmount();
  localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
  const r = render(<MineView user={null} state="free" />);
  await waitFor(() => expect(text()).toContain('甲先生（虚构），还没定日子'));
  expect(r.container.querySelector(`a[href="#/pro?c=${encodeURIComponent(c.id)}"]`)).toBeTruthy();
});

it('两人生日都填了、没说自己是哪一位的，存 TA 不盖掉已填的生日，对得上就记下是哪一位', () => {
  const read = () => { const s = JSON.parse(localStorage.getItem('huangli.jia.v2')!); return s.sets[s.cur]; };
  for (const [birth, self] of [['1990-05-05', '男'], ['1992-06-06', '女'], ['1980-01-01', undefined]] as const) {
    cleanup(); localStorage.clear();
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ birth: '1990-05-05', nvBirth: '1992-06-06' }] }));
    const r = render(<SaveTa me={{ birth } as never} ta={{ birth: '1998-03-02' } as never} call="小林" />);
    const b = [...r.container.querySelectorAll('button')].find((x) => x.textContent === '保存');
    if (b) fireEvent.click(b);
    expect(read()).toMatchObject({ birth: '1990-05-05', nvBirth: '1992-06-06' });
    if (b) expect(read().self).toBe(self);
  }
});
