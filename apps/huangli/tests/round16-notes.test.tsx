import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { occurrences, type FamilyDay } from '../src/domain/familyDays';
import { homeDays } from '../src/services/homePlan';
import { addFamily, readFamily } from '../src/services/family';
import { exportAll, markSaved, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';
import { notices } from '../src/domain/remind';
import { FamilyDays } from '../src/ui/FamilyDays';
import { KeepLine } from '../src/ui/KeepLine';
import { nowClock } from '../src/domain/almanacShared';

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
  it('提醒只报日子，不叫人吃饭；结婚纪念日照旧', () => {
    const say = (x: FamilyDay) => notices({ birth: true }, '2026-12-23T12:00', { days: [], picked: [], home: homeDays([x], '2026-12-23') }).map((n) => `${n.title}｜${n.body}`).join('\n');
    const car = say(day({ from: '2027-01-04', lead: 7 }));
    expect(car).toContain('今天是车险到期｜1月4日（周一）。');
    expect(car).not.toMatch(/周年|吃顿饭/);
    expect(say(day({ kind: 'wed', name: '', from: '2024-01-04' }))).toContain('一起吃顿饭吧');
  });
  it('页面上照原步骤记：车险到期、还没到的日子、默认提前两周，能改', async () => {
    const at = plus(nowClock().day, 40);
    const r = render(<FamilyDays />);
    const tap = (t: string) => fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent!.replace(/[\u2060\s]/g, '') === t.replace(/\s/g, ''))!);
    tap('＋记一个日子'); tap('别的');
    fireEvent.change(r.container.querySelector('input[maxlength="12"]')!, { target: { value: '车险到期' } });
    fireEvent.change(r.container.querySelector('input[type="date"]')!, { target: { value: at } });
    expect(r.container.querySelector('[aria-label="提前几天说"] [aria-pressed="true"]')!.textContent).toBe('14 天');
    tap('30 天'); tap('记下');
    expect(readFamily()).toMatchObject([{ name: '车险到期', from: at, lead: 30 }]);
    expect(text()).toContain('记好了。车险到期：');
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
    render(<KeepLine />); expect(text()).toContain('上次存过以后又添了2样，再存一份');
    const file = exportAll(); localStorage.clear();
    const f = readKeepFile(file)!; expect(takeBack(f).ok).toBe(true);
    expect(readFamily().map((x) => [x.name, x.lead])).toEqual([['妈妈', undefined], ['外婆', undefined], ['车险到期', 30]]);
  });
});
