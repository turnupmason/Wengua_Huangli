// @vitest-environment jsdom
/** 第十轮复测，今日页与提醒（J 组）。资料全是虚构的。 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { PickedDays } from '../src/ui/PickedDays';
import { keepFromUrl } from '../src/ui/AddToCalendar';
import { comingDates, keepDates, readPicked, setPicked } from '../src/services/picked';
import { kidDays, kidMarks } from '../src/services/jia';
import { notices } from '../src/domain/remind';
import { calendarOf } from '../server/ical';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const css = (f: string) => readFileSync(`src/${f}`, 'utf8');

describe('定下的日子：选日子、加到日历、日课单、做七同一份', () => {
  it('p37-N2：加到日历就记下；已另定了别的日子的不替人改', () => {
    expect(keepFromUrl('https://x/#/pick?e=banjia&m=2027-01&d=2027-01-14')).toMatch(/倒数/);
    expect(readPicked()).toEqual({ banjia: ['2027-01-14'] });
    expect(keepFromUrl('https://x/#/pick?e=banjia&m=2027-01&d=2027-01-14')).toBe('');
    expect(keepFromUrl('https://x/#/pick?e=banjia&m=2027-01&d=2027-01-23')).toMatch(/1月14日/);
    expect(readPicked()).toEqual({ banjia: ['2027-01-14'] });
    expect(keepFromUrl('https://x/#/today?d=2027-01-14')).toBe('');
  });
  it('y3-N9、z9-N9：整组换、近的在前、同名同日只列一次、能删；丧事不说「离…还有」', () => {
    setPicked('banjia', '2027-01-14');
    keepDates('pro:1', [{ name: '搬家入宅', date: '2027-01-14' }, { name: '安床', date: '2027-01-20' }]);
    keepDates('zuoqi', [{ name: '头七', date: '2026-12-28', sang: true }, { name: '二七', date: '2027-01-04', sang: true }]);
    expect(comingDates('2026-12-22').map((x) => x.name)).toEqual(['头七', '二七', '搬家', '安床']);
    const say = (today: string) => { const r = render(<PickedDays today={today} onPick={() => {}} />); const b = r.container.querySelector('button')!; if (b.hasAttribute('aria-expanded')) fireEvent.click(b); /* 第十一轮首屏版面：先一行，点开逐件列 */ const t = r.container.textContent!; r.unmount(); return t; };
    expect(say('2026-12-22')).toMatch(/^头七还有 6 天.*搬家还有 23 天/);
    expect(say('2026-12-22')).not.toMatch(/离(头|二)七/);
    expect(say('2026-12-28')).toMatch(/^今天是头七/);
    comingDates('2026-12-22').find((x) => x.name === '搬家')!.drop();
    expect(readPicked()).toEqual({});
    expect(comingDates('2026-12-22').map((x) => x.name)).toEqual(['头七', '二七', '安床']);
    keepDates('zuoqi', []);
    expect(comingDates('2026-12-22').map((x) => x.name)).toEqual(['安床']);
  });
  it('提醒：丧事不说「顺顺利利」；宝宝满月、百日、周岁都有（p40-7、p15-N2）', () => {
    const j = { kids: [{ name: '小宝', birth: '2026-12-10' }] };
    expect(kidDays(j, '2026-12-22')).toEqual([{ name: '小宝满月', date: '2027-01-08' }, { name: '小宝百日', date: '2027-03-19' }, { name: '小宝周岁', date: '2027-12-10' }]);
    expect(kidMarks('2024-02-29')[2][1]).toBe('2025-02-28');
    const xs = notices({ picked: true, kid: true }, '2026-12-22T09:00', { days: [], picked: [{ name: '头七', date: '2026-12-28', sang: true, hash: '#/today' }], kids: kidDays(j, '2026-12-22'), births: [], gods: [] });
    const sang = xs.filter((x) => /头七/.test(x.title));
    expect(sang.map((x) => x.at)).toEqual(['2026-12-27T20:00', '2026-12-28T08:00']);
    expect(sang.map((x) => x.title + x.body).join()).not.toMatch(/离头七|顺顺利利/);
    expect(xs.map((x) => x.title)).toEqual(expect.arrayContaining(['明天小宝满月', '再过 3 天小宝百日', '明天小宝周岁']));
  });
  it('p20-3：日历订阅带「我拜的神」，前一晚提醒；名字不对回 400', () => {
    const t = calendarOf(new URLSearchParams({ k: 'god', g: '观音菩萨,关圣帝君' }), new Date('2026-12-22T12:00:00Z'))!;
    expect(t.match(/SUMMARY:观音菩萨神诞/g)).toHaveLength(2);
    expect(t).toMatch(/SUMMARY:关圣帝君神诞/);
    expect(t.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(calendarOf(new URLSearchParams({ k: 'god', g: '某某' }))).toBeNull();
    expect(calendarOf(new URLSearchParams({ k: 'god' }))).toBeNull();
  });
});

describe('样式放对地方', () => {
  it('p04-N3、p13-N6：选日子也用的日签样式不放在今日页懒加载的文件里', () => {
    for (const c of ['.leaf-yi-a', '.leaf-ji-lead.is-big']) { expect(css('redesign.css')).toContain(c); expect(css('ui/r10-today.css')).not.toContain(c); }
  });
  it('z9-N7 等：没点进去时，日期框自带的灰字藏起，不和盖的中文叠', () => {
    expect(css('redesign.css')).toMatch(/\.zh-in > input:not\(:focus\)::placeholder \{ color: transparent/);
  });
});
