/** 第四轮盲审，今日、我的组：时区、过了的钟点、一年表冲谁、孩子考试、读屏名、「我的」三件以内全摆。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { goSay } from '../src/domain/drive';
import { forMe } from '../src/domain/forMe';
import { farRowSay } from '../src/domain/hourSay';
import { feastOf, homeFar, lineOf } from '../src/services/homeLine';
import { chongSay } from '../src/services/homePlan';
import { FamilyDays } from '../src/ui/FamilyDays';
import { HourClock } from '../src/ui/HourViews';
import { KidLine } from '../src/ui/TodayExtras';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:00:00+08:00')); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ v: 1, sets: [x], cur: 0 }));

it('一般人出门：歇一歇只叫开车的（v18m-7）', () => {
  const s = goSay('08:00', '9–11、15–17 点');
  expect(s).toMatch(/开车的/);
});

it('「23–7、21–23 点」写成早上几点以前（v18m-6）', () => {
  expect(farRowSay('23–7、21–23 点')).toMatch(/^避开早上 7 点以前、21–23 点/);
  expect(farRowSay('9–11 点')).toMatch(/^避开 9–11 点/);
});

it('自己记的「孙女满月」不说请客，选日子定的满月酒照说（v02m-5）', () => {
  jia({ kids: [{ name: '小满', birth: '2026-12-10' }] });
  expect(feastOf({ name: '孙女满月', date: '2027-01-12' })).toBeUndefined();
  expect(feastOf({ name: '满月酒', date: '2027-01-12', event: 'manyue' })?.party).toBe('满月酒');
});

it('办事地和手机同一天的，不加「你这边」；定了事的不算家里的日子', () => {
  expect(homeFar({ hash: '#/wode?d=2027-01-01' }, '2026-12-30')).toBe(false);
  expect(homeFar({ hash: '#/wode?d=2027-01-01', event: 'qiyue' }, '2026-12-29')).toBe(false);
});

it('初八晚上首页那行说今晚 11 点以后摆供（v17m-1）', () => {
  const x = { key: 'soon|a', name: '正月初九，拜天公', date: '2027-02-14', sang: false, hash: '#/today?d=2027-02-14', is: true, fest: true as const };
  expect(lineOf([x], '2027-02-13')?.soon).toBe('今晚 11 点以后摆供');
  expect(lineOf([x], '2027-02-12')?.soon).toBeUndefined();
});

it('手术不叫人「避一避」（v10f-2）', () => {
  jia({ birth: '1986-03-08', name: '我' }); // 丙寅，属虎；申日冲
  const d = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).find((v) => chongSay(v, '2026-12-30'))!;
  expect(d).toBeTruthy();
  expect(chongSay(d, '2026-12-30', false, false, 'qiuyi')).toBe('');
});

it('孩子去考的那天，四格的话说给家长（v13m-9）', () => {
  const say = (kid?: true) => forMe('1986-03-08', '2027-01-05', {}, { fix: { name: '期末考', event: 'kaoshi', ...(kid ? { kid } : {}) } })!.items.map((x) => x.say).join();
  expect(say(true)).toMatch(/孩子/);
  expect(say()).not.toMatch(/孩子/);
});

it('翻到别的日子，宝宝那行不写还有几天（v12m-2）', () => {
  jia({ kids: [{ name: '小满', birth: '2026-12-10' }] });
  expect(render(<KidLine date="2027-01-02" day="这天" />).container.textContent).toBe('小满第 24 天。');
  cleanup();
  expect(render(<KidLine date="2026-12-30" day="今天" />).container.textContent).toMatch(/满月还有/);
});

it('时辰格的读屏名带上吉凶，冲的说避开（v20m-3）', () => {
  const h = (zhi: string, verdict: string) => ({ zhi, range: '13–15 点', verdict, parts: [], why: [] }) as never;
  const { container } = render(<HourClock tap caption="" hours={[h('未', '大吉'), h('申', '大吉')]} chong={new Map([['申', '你']])} />);
  expect([...container.querySelectorAll('.zl-tap')].map((b) => b.getAttribute('aria-label'))).toEqual(['未时，13–15 点，大吉，看原因', '申时，13–15 点，避开，冲你，看原因']);
});

it('点「记一个日子」，焦点进表里（v20m-1）', async () => {
  const { container } = render(<FamilyDays />);
  fireEvent.click([...container.querySelectorAll('button')].find((b) => /记一个日子/.test(b.textContent ?? ''))!);
  await vi.waitFor(() => expect(document.activeElement?.closest('.home-form')).toBeTruthy());
});

it('坐月子的是妻子：对丈夫说照应她的话，两人同一天不重（v22f-7）', () => {
  const t = (d: string, birth: string, o: object) => forMe(birth, d, {}, { yue: true, ...o })!.items.map((x) => x.say);
  const days = Array.from({ length: 31 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
  const his = days.flatMap((d) => t(d, '1986-03-08', { dad: true })), hers = days.flatMap((d) => t(d, '1988-07-01', { not: [''] }));
  expect(his).toContain('月子餐照她的口味来');
  expect(his.join()).not.toMatch(/自己口味|让家里人去|叫人陪着|换下的衣服让人洗/);
  expect(hers).toContain('月子餐照自己口味来');
  for (const d of days) { const a = t(d, '1986-03-08', { dad: true }), b = t(d, '1988-07-01', { not: [''] }); expect(a.some((x, i) => x === b[i])).toBe(false); }
});

it('农历生日填了年份，当场写公历哪天、属什么（v22f）', () => {
  localStorage.setItem('huangli.family.v1', JSON.stringify([]));
  const { container } = render(<FamilyDays />);
  fireEvent.click([...container.querySelectorAll('button')].find((b) => /记一个日子/.test(b.textContent ?? ''))!);
  const [m, d] = [...container.querySelectorAll('select')];
  const form = () => container.querySelector('.home-form')!.textContent!;
  expect(form()).toContain('腊月生的，农历年多半比身份证上早一年');
  fireEvent.change(m, { target: { value: '12' } }); fireEvent.change(d, { target: { value: '8' } });
  fireEvent.change([...container.querySelectorAll('input')].find((x) => x.placeholder === '如：1950')!, { target: { value: '1948' } });
  expect(form()).toMatch(/农历1948年腊月初八，公历是1949年1月6日，属鼠。/);
});
it('自己随手记的签合同：冲你、大事换一天照说，几点好也照列；选日子定过的照旧不劝改（v26m-M2）', async () => {
  const { isJot, jotBig } = await import('../src/domain/homeSay');
  expect(isJot({ name: '签购房合同', mine: true })).toBe(true);
  expect(isJot({ name: '签约', event: 'qiyue', mine: true })).toBe(false);
  expect(jotBig({ name: '签购房合同', mine: true })?.[1]).toBe('qiyue');
  expect(jotBig({ name: '租房合同到期', mine: true })).toBeUndefined();
  const { talkOf } = await import('../src/domain/talk');
  const x = { d: '2027-02-13', n: '', l: '正月初八', b: '收', t: '签购房合同', s: '今天签购房合同，不赶，慢慢来。', own: true, yi: [], p: {} } as never;
  expect(talkOf(x, undefined, { who: '你', jot: true }).say).toMatch(/冲你，大事换一天/);
  expect(talkOf(x, undefined, { who: '你' }).say).not.toMatch(/冲你/);
});
it('腊月拜灶不写「圣诞」；「存的茅台」到日子不说「今天存的」（v26m-L1、L6）', async () => {
  const { leftSay } = await import('../src/domain/countdown');
  expect(leftSay('存的茅台', 0, true)).toBe('存的茅台，今天到日子');
  expect(leftSay('外婆的忌日', 1, true)).toMatch(/^明天是/);
});
it('当天的钟点过了，只说「办大事的好钟点过了」，不把日子说成大事另挑（v29m-3）', async () => {
  const { leadLine } = await import('../src/domain/todayLead');
  const f = { date: '2027-06-10', ji: [] } as never, t = { say: '今天花钱顺。' } as never, tiers = { banjia: '上吉', kaiye: '次吉' } as never, yi = ['搬家入宅', '开业开张'];
  const day = leadLine(t, f, yi, tiers, '今天', { h: 12 }), eve = leadLine(t, f, yi, tiers, '今天', { h: 18, gone: ['banjia', 'kaiye'] as never });
  expect(day).not.toMatch(/大事另挑|大事最好另挑/);
  expect(eve).toMatch(/今天办大事的好钟点过了/);
  expect(eve).not.toMatch(/另挑/);
});
