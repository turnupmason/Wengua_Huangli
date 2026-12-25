// @vitest-environment jsdom
/**
 * 第三十三批第 16 组：在国外过年。资料全是虚构的。
 * 时间都是手算的：冬天伦敦比国内慢 8 小时、纽约慢 13、洛杉矶慢 16，悉尼夏令时快 3，东京快 1（差一小时以内的不说）。
 */
import { createElement } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from './round13-M-walk';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); location.hash = ''; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); delete process.env.TZ; localStorage.clear(); });
/** 站在哪个时区、那边几点。 */
const go = (tz: string, at: string, ls: Record<string, unknown> = {}) => {
  process.env.TZ = tz;
  vi.setSystemTime(new Date(at));
  localStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
};
const text = () => (document.body.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '');
/** 按字找按钮（字里夹着不折行的小段，getByText 找不到）。 */
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button, a')].find((x) => (x.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '').includes(t))!;
const ME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, birth: '2001-06-12' }] } };
const MOM = { ...ME, 'huangli.ta.v1': { name: '妈妈', birth: '1974-04-19' } };

describe('r08h-3 人在国外，写的是国内的长辈：说打电话，不约出来', () => {
  it('挑两边都醒着的钟点，先挑国内吃过晚饭；不差钟点的、今天来不及的不给', async () => {
    const { talkAt } = await import('../src/domain/callHome');
    const at = (tz: string, after = -1) => talkAt('2026-12-24', after, tz)?.say;
    expect(['Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'].map((z) => at(z))).toEqual([
      '你中午 12 点，那边晚上 8 点', '你晚上 9 点，那边第二天上午 10 点', '你晚上 8 点，那边第二天中午 12 点', '你晚上 9 点，那边晚上 6 点',
    ]);
    expect(['Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore', 'UTC'].map((z) => at(z))).toEqual([undefined, undefined, undefined, undefined]);
    // 伦敦今天中午以后，那边九点就睡了：13 点＝国内 21 点还赶得上，再晚就明天
    expect([at('Europe/London', 12), at('Europe/London', 13)]).toEqual(['你下午 1 点，那边晚上 9 点', undefined]);
  });
  it('伦敦：明天、今天晚了、除夕；复制好的话写国内的日子和钟点', async () => {
    const { callElder } = await import('../src/services/meet');
    go('Europe/London', '2026-12-23T21:30:00', MOM);
    expect(callElder('妈妈', '2026-12-24', '明天', false)).toMatchObject({ say: '明天给妈妈打电话：你中午 12 点，那边晚上 8 点', words: '周四晚上 8 点有空吗？给你打个电话。' });
    expect(callElder('奶奶', '2026-12-24', '今天', false, 15)).toMatchObject({ say: '那边已经晚了，明天给奶奶打：你中午 12 点，那边晚上 8 点', words: '周五晚上 8 点有空吗？给您打个电话。' });
    expect(callElder('妈妈', '2027-02-05', '明天', false)).toMatchObject({ say: '明天除夕，给妈妈打电话：国内傍晚 6 点吃年夜饭，是这边上午 10 点；国内零点，是这边除夕下午 4 点', more: '拜个年，问问年夜饭吃了什么', words: '除夕给你打电话，家里几点开饭？' });
    go('Asia/Tokyo', '2026-12-23T21:30:00', MOM); // 只差一小时，不写两个钟点
    expect(callElder('妈妈', '2026-12-24', '明天', false).say).toBe('明天给妈妈打个电话，说说话');
  });
  it('谁算国内的长辈：爸妈、爷爷奶奶、外公外婆；朋友、对象不算；人在国内的照旧约', async () => {
    const { farElder, meetTa } = await import('../src/services/meet');
    const far = (name: string) => farElder({ name, birth: '1974-04-19' });
    go('Europe/London', '2026-12-23T21:30:00', MOM);
    expect(['妈妈', '爸', '爷爷', '奶奶', '外公', '外婆', '姥姥'].map(far)).toEqual(Array(7).fill(true));
    expect(['小林', '对象', '老公', '室友'].map(far)).toEqual(Array(4).fill(false));
    expect([meetTa(), farElder({ name: '妈妈', birth: '1974-04-19', near: true })]).toEqual([null, false]);
    for (const tz of ['Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Taipei', 'UTC']) { go(tz, '2026-12-23T21:30:00', MOM); expect([far('妈妈'), meetTa()?.name], tz).toEqual([false, '妈妈']); }
  });
  it('首页那一块：说打电话，没有「出来吃个饭」；妈妈也在这边的点一下照旧约，能撤回；回到国内照旧约', async () => {
    server();
    const { TaLine } = await import('../src/ui/TaLine');
    go('Europe/London', '2026-12-23T21:30:00', MOM);
    render(createElement(TaLine, { on: '2026-12-24' }));
    await waitFor(() => expect(text()).toContain('明天给妈妈打电话：你中午 12 点，那边晚上 8 点。'), { timeout: 30_000 });
    expect(text()).not.toMatch(/约|出来|见面/);
    fireEvent.click(btn('妈妈也在这边'));
    await waitFor(() => expect(text()).toMatch(/好，以后照约出来见面说。/));
    expect(text()).not.toMatch(/打电话/);
    fireEvent.click(btn('撤回'));
    await waitFor(() => expect(text()).toContain('明天给妈妈打电话'));
    cleanup();
    go('Asia/Shanghai', '2026-12-30T21:30:00', MOM);
    render(createElement(TaLine, { on: '2026-12-31' }));
    await waitFor(() => expect(text()).toMatch(/为什么/), { timeout: 30_000 });
    expect(text()).not.toMatch(/打电话：|也在这边/);
  }, 90_000);
});

describe('N36h-5 除夕、初一不放假的地方，不说「店多半早关」「工人放假」', () => {
  const HOME = ['Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Singapore', 'Asia/Kuala_Lumpur'], AWAY = ['Asia/Tokyo', 'Europe/London', 'America/Toronto', 'America/Los_Angeles', 'Australia/Sydney'];
  it('放不放假照当地；办事地选了国内的照国内', async () => {
    const { nianOff } = await import('../src/domain/almanacShared');
    for (const [zs, v] of [[HOME, true], [AWAY, false]] as const) for (const tz of zs) { go(tz, '2027-01-20T10:00:00'); expect(nianOff(), tz).toBe(v); }
    go('Asia/Tokyo', '2027-01-20T10:00:00', { 'huangli.where': 'cn' });
    expect(nianOff()).toBe(true);
  });
  it('理发、过年安排：东京、伦敦只写「除夕」', async () => {
    server();
    const { beforeDays } = await import('../src/services/guonian');
    const eve = async (tz: string) => { go(tz, '2027-01-20T10:00:00', ME); return (await beforeDays('2027-01-20', '2027-02-05', ME['huangli.jia.v2'].sets[0])).titou?.find((x) => x.date === '2027-02-05')?.note ?? ''; };
    expect(await eve('Asia/Shanghai')).toContain('除夕，店多半早关');
    for (const tz of ['Asia/Tokyo', 'Europe/London']) { const n = await eve(tz); expect(n, tz).toContain('除夕'); expect(n, tz).not.toMatch(/早关|放假/); }
  }, 60_000);
  it('除夕、初一那句旧俗提醒：详情、分享、日历三处都不说多数人放假', async () => {
    const { plainCaution } = await import('../src/domain/plain'), { nianSay } = await import('../src/domain/almanacShared');
    const raw = ['民间习俗：除夕多数人放假、在家团圆，能改期的另挑一天（只提醒，等级不变）', '民间习俗：正月初一（春节）多数人放假、走亲访友，能改期的另挑一天（只提醒，等级不变）'];
    go('Asia/Shanghai', '2027-01-20T10:00:00');
    expect(raw.map(plainCaution).every((x) => x.includes('多数人放假'))).toBe(true);
    go('Asia/Tokyo', '2027-01-20T10:00:00');
    expect(raw.map(plainCaution).join()).not.toMatch(/放假/);
    expect(raw.map(plainCaution)[0]).toContain('除夕多在家团圆');
    expect(raw.map(nianSay)[1]).toContain('正月初一（春节）多走亲访友');
  });
  it('装修：国内过年停工，国外照样干', async () => {
    const { addWork, renoGuess } = await import('../src/services/reno');
    go('Asia/Shanghai', '2027-01-20T10:00:00');
    expect([addWork('2027-01-20', 30), renoGuess({ name: '装修', date: '2027-01-20' })]).toEqual(['2027-03-14', expect.stringContaining('过年停工不算')]);
    go('America/Toronto', '2027-01-20T10:00:00');
    expect([addWork('2027-01-20', 30), renoGuess({ name: '装修', date: '2027-01-20' })]).toEqual(['2027-02-19', expect.not.stringContaining('过年')]);
  });
});
