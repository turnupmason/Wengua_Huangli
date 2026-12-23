/**
 * 第四轮裁决（D-0021）第 30 点：台湾假日（O-02）、时区（O-07、O-10、O-12、O-14）。
 */
import { render, screen } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { TIME_BASIS, bjLocal } from '../src/domain/almanacShared';
import { holidayOf, isGuessYear } from '../src/domain/holidays';
import { BirthPlace } from '../src/ui/JiaCard';

const days = (y: number) => Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10)).filter((d) => d.startsWith(String(y)));
const weekend = (d: string) => [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay());

describe('O-02 台湾假日（人事行政总处办公日历表）', () => {
  it('总放假日数与公告一致：115 年 120 日、116 年 121 日', () => {
    expect(days(2026).filter((d) => weekend(d) || holidayOf(d, 'tw')).length).toBe(120);
    expect(days(2027).filter((d) => weekend(d) || holidayOf(d, 'tw')).length).toBe(121);
  });
  it('新闻稿写明的补假', () => {
    expect(holidayOf('2027-02-09', 'tw')?.name).toBe('春节假期');
    expect(holidayOf('2027-02-10', 'tw')?.name).toBe('春节假期');
    expect(holidayOf('2027-04-06', 'tw')?.name).toBe('儿童节补假'); // 第八轮 D13：补假日写「补假」，节日当天才写名字
    expect(holidayOf('2027-04-05', 'tw')?.name).toBe('儿童节、清明节');
    expect(holidayOf('2027-12-31', 'tw')?.name).toBe('开国纪念日补假');
    expect(holidayOf('2026-02-20', 'tw')?.name).toBe('春节假期'); // 除夕前一日逢星期日补假，春节连假 9 日
    expect(holidayOf('2026-02-23', 'tw')).toBeNull();
  });
  it('2028 年还没公告：不推、不编', () => {
    expect(isGuessYear(2027, 'tw')).toBe(false);
    expect(isGuessYear(2028, 'tw')).toBe(true);
    expect(days(2028).some((d) => holidayOf(d, 'tw'))).toBe(false);
  });
});

describe('O-07、O-12 时间口径', () => {
  it('说明不再叫人先换成北京时间', () => {
    expect(TIME_BASIS.lunar).not.toMatch(/先换成北京时间/);
    expect(TIME_BASIS.lunar).toMatch(/时辰用你所在地的钟点/);
  });
  it('交节时刻在海外另注当地时间，东八区不注', () => {
    const s = '北京时间 10:53 交大雪：这天起按节气算十一月';
    expect(bjLocal(s, '2026-12-07', 'America/Los_Angeles')).toBe('当地 12月6日 18:53（北京时间 12月7日 10:53）交大雪：这天起按节气算十一月') // 第九轮 iOS 终版：北京已是另一天，写日期 // 补做2（x17-T2）：先当地后北京;
    // D-0035 F49（创始人选 B）：港澳台注「台湾同一时间」（原断言 toBe(s)，第六轮 O-05 港澳台不注）
    expect(bjLocal(s, '2026-12-07', 'Asia/Taipei')).toBe('北京时间 10:53（台湾同一时间）交大雪：这天起按节气算十一月');
    expect(bjLocal(s, '2026-12-07', 'Asia/Shanghai')).toBe(s);
    expect(bjLocal('前一天北京时间 23:30 交立春', '2027-02-05', 'Europe/London')).toBe('当地 2月4日 15:30（前一天北京时间 23:30）交立春');
  });
});

describe('O-14 海外出生地不默认北京时间', () => {
  afterEach(() => vi.restoreAllMocks());
  it('设备不在东八区、没选过：显示「请选出生地」', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    render(<BirthPlace who="丈夫" date="1990-02-03" time="23:00" onTz={() => {}} />);
    expect((screen.getByRole('combobox', { name: /丈夫的出生地/ }) as HTMLSelectElement).value).toBe('?');
    expect(screen.getByRole('option', { name: '请选出生地' })).toBeTruthy();
  });
  it('东八区：照旧默认中国大陆', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);
    render(<BirthPlace who="丈夫" date="1990-02-03" time="23:00" onTz={() => {}} />);
    expect((screen.getByRole('combobox', { name: /丈夫的出生地/ }) as HTMLSelectElement).value).toBe('');
    expect(screen.queryByRole('option', { name: '请选出生地' })).toBeNull();
  });
});
