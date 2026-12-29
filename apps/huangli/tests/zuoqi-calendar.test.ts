import { expect, it } from 'vitest';
import { zuoqi, zuoqiCalendar } from '../src/domain/zuoqi';

it('做七日历逐日使用已排出的公历日期，不上传，前一晚提醒（第十轮 p19-13，原不加提醒），周年不按公历重复', () => {
  const days = zuoqi('2024-12-30');
  const text = zuoqiCalendar(days, new Date('2026-07-01T01:02:03Z'));
  const rows = text.split('BEGIN:VEVENT\r\n').slice(1);
  expect(rows).toHaveLength(10);
  expect(text).toContain('DTSTAMP:20260701T010203Z');
  expect(text).not.toMatch(/RRULE|2024-12-30/);
  expect(text.match(/TRIGGER:-PT4H/g)).toHaveLength(10);
  for (const [i, item] of days.entries()) {
    expect(rows[i]).toContain('DTSTART;VALUE=DATE:' + item.date.replace(/-/g, ''));
    expect(rows[i]).toContain('SUMMARY:' + item.label + '\r\n');
    expect(rows[i]).toContain('CLASS:PRIVATE');
  }
  expect(rows[0]).toContain('DTEND;VALUE=DATE:20250106');
  expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
});

it('跨年、闰日与夏令时日仍是一天，拒绝多余日历字段', () => {
  for (const [date, end] of [['2026-12-31', '20270101'], ['2024-02-29', '20240301'], ['2026-03-08', '20260309']]) {
    expect(zuoqiCalendar([{ date, label: '头七', day: 7 }])).toContain('DTEND;VALUE=DATE:' + end);
  }
  expect(() => zuoqiCalendar([{ date: '2026-12-30', label: '头七\nTEST', day: 7 }])).toThrow();
});
