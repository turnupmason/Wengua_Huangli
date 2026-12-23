import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calendarOf } from '../server/ical';
import { digestOf } from '../server/digest';
import { todayZiliao } from '../server/today-extra';
import { todayHoursPick } from './hours-help';
import { calDay } from '../src/domain/calTimes';
import { AddToCalendar } from '../src/ui/AddToCalendar';

const rows = (k: string) => {
  const t = calendarOf(new URLSearchParams(k), new Date('2026-12-22T04:00:00Z'))!.replace(/\r\n /g, '');
  return t.split('BEGIN:VEVENT').slice(1).map((e) => ({ d: /DTSTART[^:]*:(\d+)/.exec(e)![1], t: /SUMMARY:(.*)/.exec(e)![1].trim(), alarm: e.includes('VALARM'), note: /DESCRIPTION:(.*)/.exec(e)?.[1] ?? '' }));
};
describe('第十一轮：日历', () => {
  it('订阅同一天只一条，标题是人话（r37-9）', () => {
    for (const k of ['k=moon,jie', 'k=moon,jie,day,god&g=观音菩萨,财神,关圣帝君']) { const r = rows(k); expect(new Set(r.map((x) => x.d)).size).toBe(r.length); }
    const r = rows('k=moon,jie');
    expect(r.find((x) => x.d === '20270915')).toMatchObject({ t: '中秋（八月十五）', alarm: true });
    expect(r.find((x) => x.d === '20270206')).toMatchObject({ t: '春节（正月初一）', alarm: true });
    expect(r.find((x) => x.d === '20261223')?.t).toBe('冬月十五');
    expect(r.find((x) => x.d === '20270309')?.t).toBe('龙抬头');
    // 过年安排里有的，订阅也有（N34-5）；只标不响
    for (const [d, t] of [['20270123', /尾牙/], ['20270130', /小年/], ['20270207', /初二/], ['20270213', /初八/]] as const) { const x = rows('k=jie').find((v) => v.d === d); expect(x?.t).toMatch(t); expect(x?.alarm).toBeFalsy(); }
    const dz = rows('k=jie,day').find((x) => x.d === '20261222')!;
    expect(dz.t).toMatch(/^冬至，适合/); // D-0042（L02-9）：15–17 点要避开跑长途，不推荐了，写能做的小事； 十一轮 K 组：有好时辰的日子说几点，不再天天写「大事缓一缓」
    expect(dz.note.match(/做冬/g)).toHaveLength(1); // 节日那句不写两遍
  });
  it('每天一句的好时辰和今日页一样全列（r27-6）', () => {
    const [x] = digestOf('2026-12-24', 1);
    const n = todayHoursPick(todayZiliao('2026-12-24', 0).hours).pick.length;
    expect(n).toBeGreaterThan(2);
    expect(x.h).toBe('7–11、13–15 点');
  });
});
describe('第十一轮：加到日历', () => {
  beforeEach(() => { localStorage.clear(); URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn(); });
  it('凶日存的时候说一句，标题照旧不写凶（r14-4）', async () => {
    const day = calDay({ ev: 'jiaqu', name: '领证', date: '2027-02-14', tier: '凶', ban: new Set() });
    expect(day.title).toBe('领证');
    render(<AddToCalendar {...day} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/这天对「领证」是凶/));
    expect(calDay({ ev: 'banjia', name: '搬家', date: '2027-01-23', tier: '上吉', ban: new Set() })).toMatchObject({ title: '搬家（上吉）' });
    expect(calDay({ ev: 'anzang', name: '安葬', date: '2027-01-23', tier: '凶', zang: true, ban: new Set() }).warn).toBeUndefined();
  });
});
