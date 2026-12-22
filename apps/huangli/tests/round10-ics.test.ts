import { expect, it } from 'vitest';
import { icsCalendar } from '../src/domain/ics';

it('加到日历：全天日程、前一晚提醒，标题说明转义，长行按字节折行后能还原', () => {
  const note = '7–9 点进门; 带米、油\n第二行,' + '搬'.repeat(60);
  const text = icsCalendar([{ title: '搬家入宅（上吉）', date: '2026-12-31', hours: '辰时（7–9 点）', note, url: 'https://wengualabs.com/huangli/app/#/pick?d=2026-12-31' }], new Date('2026-12-21T01:02:03Z'));
  expect(text.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  const flat = text.replace(/\r\n /g, '');
  expect(flat).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\nSUMMARY:搬家入宅（上吉）');
  expect(flat).toContain('时辰：辰时（7–9 点）\\n7–9 点进门\\; 带米、油\\n第二行\\,' + '搬'.repeat(60));
  expect(flat).toContain('BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:明天：搬家入宅（上吉）\r\nTRIGGER:-PT4H');
  expect(() => icsCalendar([{ title: 'x', date: '2026-1-1' }])).toThrow();
});

it('同一天同一件事等级变了，UID 不变（再导一次是更新）', () => {
  const uid = (title: string) => /UID:(.*)/.exec(icsCalendar([{ title, date: '2027-01-09' }]))![1];
  expect(uid('签约交易（平）')).toBe(uid('签约交易（次吉）'));
  expect(uid('签约交易')).not.toBe(uid('搬家入宅'));
});
