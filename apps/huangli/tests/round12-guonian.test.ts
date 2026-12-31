// 过年安排（D-0042 第六节）：日子落在公历哪天、什么时候给入口、和今日页节俗栏同一说法
import { describe, expect, it } from 'vitest';
import { guonian, guonianNext, guonianText, rowSay } from '../src/domain/guonian';
import { JIESU, jiesuOf } from '../server/today-extra';

describe('过年安排', () => {
  it('2027 年：初一 2月6日，除夕 2月5日，腊八到元宵按先后', () => {
    const g = guonian('2026-12-22');
    expect([g.spring, g.eve, g.open]).toEqual(['2027-02-06', '2027-02-05', true]);
    const at = Object.fromEntries(g.rows.map((x) => [x.key, x.date]));
    expect(at).toMatchObject({ laba: '2027-01-15', xiaonian: '2027-01-30', xiaonian2: '2027-01-31', chuxi: '2027-02-05', chuyi: '2027-02-06', chuer: '2027-02-07', chusan: '2027-02-08', chuwu: '2027-02-10', yuanxiao: '2027-02-20' });
    expect(g.rows.map((x) => x.date)).toEqual([...g.rows.map((x) => x.date)].sort());
    expect(g.rows).toHaveLength(14);
  });
  it('冬至到元宵给入口，元宵一过换下一年', () => {
    expect(guonian('2026-12-20').open).toBe(false);
    expect(guonian('2026-12-23').open).toBe(true); // N34-3：腊月才给就晚了
    expect(guonian('2027-02-20')).toMatchObject({ open: true, spring: '2027-02-06' });
    expect(guonian('2027-02-21')).toMatchObject({ open: false, spring: '2028-01-26' });
  });
  it('腊月没有三十的年，除夕是廿九', () => {
    // 2025 年春节 1月29日，腊月只有二十九天
    expect(guonian('2025-01-10').rows.find((x) => x.key === 'chuxi')!.date).toBe('2025-01-28');
    expect(guonian('2025-01-10').eve).toBe('2025-01-28');
  });
  it('入口说下一个日子', () => {
    expect(guonianNext('2026-12-23')).toBe('除夕还有 44 天');
    expect(guonianNext('2027-01-20')).toBe('北方小年还有 10 天，除夕还有 16 天');
    expect(guonianNext('2027-01-20', undefined, true)).toBe('尾牙还有 3 天，除夕还有 16 天'); // 尾牙是做生意的人过的，只跟他们说（N19f-6、N22f-8）
    expect(guonianNext('2027-01-24')).toBe('北方小年还有 6 天，除夕还有 12 天');
    expect(guonianNext('2027-02-04')).toBe('明天是除夕');
    expect(guonianNext('2027-02-06')).toBe('今天是大年初一');
  });
  it('初三、初七、初九和今日页节俗栏同一说法', () => {
    const by = Object.fromEntries(guonian('2026-12-22').rows.map((x) => [x.key, x.what]));
    expect(by.chusan).toContain('台湾、闽南习俗这天不出门拜年访客、不办喜事');
    expect(JIESU.人日).toContain(by.chuqi.replace(/。$/, ''));
    expect(jiesuOf('2027-02-14').find(([n]) => n === '拜天公')![1]).toContain('多在前一晚 11 点以后开始拜，就是2月13日夜里');
    expect(by.chujiu).toMatch(/多在前一晚 11 点以后开始拜，就是\d+月\d+日夜里/);
  });
  it('有定时候的不写钟点；发给家人的每天一行', () => {
    const g = guonian('2026-12-22');
    expect(rowSay(g.rows.find((x) => x.key === 'xiaonian')!, '9–11 点')).not.toContain('9–11');
    expect(rowSay(g.rows.find((x) => x.key === 'chuyi')!, '9–11 点')).toBe('拜年、派红包。拜年多在上午；想挑时辰的挑 9–11 点。'); // 32h-4 起和首页同一句
    expect(guonianText(g.rows, {}).split('\n')).toHaveLength(15);
    expect(guonianText(g.rows, {}, '时辰按北京时间').split('\n').slice(0, 2)).toEqual(['过年安排（照老习俗）', '时辰按北京时间。']); // 先读到按哪里的钟点，再看钟点
    expect(guonianText(g.rows, {})).toContain('2月5日（周五），除夕：');
  });
});
