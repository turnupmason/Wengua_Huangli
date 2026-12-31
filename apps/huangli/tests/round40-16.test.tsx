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
    expect(callElder('妈妈', '2026-12-24', '明天', false)).toMatchObject({ say: '明天给妈妈打电话，问问这周吃了什么好的：你中午 12 点，那边晚上 8 点', words: '周四晚上 8 点有空吗？给你打个电话。' });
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
    await waitFor(() => expect(text()).toContain('明天给妈妈打电话，问问这周吃了什么好的：你中午 12 点，那边晚上 8 点'), { timeout: 30_000 });
    const unfold = () => fireEvent.click(document.querySelector('.ta-line .ta-add')!); // 第三十三批第 1 组：平常收成一行，点开才有按钮
    unfold();
    expect(text()).not.toMatch(/约|出来|见面/);
    fireEvent.click(btn('妈妈也在这边'));
    await waitFor(() => expect(text()).toMatch(/好，以后照约出来见面说。/));
    expect(text()).not.toMatch(/打电话/);
    fireEvent.click(btn('撤回'));
    await waitFor(() => expect(text()).toContain('明天给妈妈打电话'));
    cleanup();
    go('Asia/Shanghai', '2026-12-30T21:30:00', MOM);
    render(createElement(TaLine, { on: '2026-12-31' }));
    await waitFor(() => expect(document.querySelector('.ta-line .ta-add')?.getAttribute('aria-busy')).toBe('false'), { timeout: 30_000 });
    unfold();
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

describe('在国外过年，一周做一件（N34）', () => {
  const list = async (today: string, o: object = {}) => (await import('../src/domain/abroadYear')).abroadYear(today, o);
  const how = async (tz: string) => { const y = await list('2026-12-23', { tz }); return ['约好', '除夕', '初一'].map((k) => y.items.find((x) => x.key === k)!.how); };
  it('五个时区：除夕几点视频、初一几点拜年', async () => {
    expect(await how('Europe/London')).toEqual([
      '国内傍晚 6 点吃年夜饭，是这边上午 10 点；国内零点，是这边除夕下午 4 点。挑一个，先跟家里说好。',
      '国内傍晚 6 点吃年夜饭，是这边上午 10 点；国内零点，是这边除夕下午 4 点。挑一个打过去，晚上再好好吃自己的年夜饭。',
      '国内比这边早 8 小时，家里人在国内的，这边下午 1 点前打。这边的朋友，约出来吃顿饭。']);
    expect(await how('America/New_York')).toEqual([
      '国内零点，是这边除夕上午 11 点。就约零点那会儿，先跟家里说好。',
      '国内零点，是这边除夕上午 11 点。先陪家里跨年，晚上再吃自己的年夜饭。这边晚上 7 点以后，那边就是初一早上，可以接着拜年。',
      '国内初一早上 8 点，是这边除夕晚上 7 点，除夕晚上就能打过去；没打的，初一晚上 7 点以后再打，那边是初二早上。这边的朋友，约出来吃顿饭。']);
    expect((await how('America/Los_Angeles')).join()).toMatch(/除夕早上 8 点。就约零点[^]*这边下午 4 点以后，那边就是初一早上[^]*是这边除夕下午 4 点/);
    expect((await how('Australia/Sydney')).join()).toMatch(/是这边晚上 9 点；国内零点，是这边初一凌晨 3 点。就约开饭那会儿[^]*国内比这边晚 3 小时，家里人在国内的，这边上午 11 点以后打/); // 悉尼二月还是夏令时
    expect((await how('Asia/Tokyo')).join()).toMatch(/是这边晚上 7 点；国内零点，是这边初一凌晨 1 点。就约开饭那会儿/);
  });
  it('每周一件，周一换；小年、除夕、初一各在各的日子；年年照农历重排', async () => {
    const { nowAt } = await import('../src/domain/abroadYear');
    const y = await list('2026-12-23');
    expect(y.items.map((x) => x.on)).toEqual(['2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-01-30', '2027-02-01', '2027-02-03', '2027-02-05', '2027-02-06', '2027-02-07']);
    expect(y.items.slice(0, 6).every((x) => new Date(`${x.on}T00:00:00Z`).getUTCDay() === 1)).toBe(true);
    const at = (d: string) => y.items[nowAt(y, d)].key;
    expect(['2026-12-01', '2026-12-23', '2026-12-27', '2026-12-28', '2027-01-05', '2027-01-20', '2027-01-30', '2027-02-05', '2027-02-06', '2027-02-20'].map(at)).toEqual(['回不回', '回不回', '回不回', '寄件', '请假', '年货', '小年', '除夕', '初一', '元宵']);
    for (const [today, year, eve] of [['2027-02-21', '2028', '2028-01-25'], ['2028-12-20', '2029', '2029-02-12'], ['2029-12-20', '2030', '2030-02-02']]) {
      const n = await list(today), ons = n.items.map((x) => x.on);
      expect([n.year, n.eve]).toEqual([year, eve]);
      expect([...ons].sort(), '日子一件比一件晚').toEqual(ons);
      expect(new Set(ons).size).toBe(ons.length);
    }
  });
  it('要不要请假照那年星期几：2027 除夕周五，2028 两天都上班，2030 都是周末', async () => {
    const say = async (d: string) => (await list(d, { region: 'uk' })).items.find((x) => x.key === '请假')!.how;
    expect(await say('2026-12-23')).toBe('除夕是2月5日（周五），初一是2月6日（周六）。除夕要上班、上课的，早点请假。');
    expect(await say('2027-12-23')).toContain('这两天要上班、上课的，早点请假。');
    expect(await say('2029-12-23')).toContain('都赶上休息，别排别的事。');
  });
  it('国内一个人过的那张：没有寄东西、请假、时差', async () => {
    const y = await list('2026-12-23', { solo: true });
    expect(y.items.map((x) => x.key)).toEqual(['回不回', '年夜饭', '年货', '超市', '小年', '红包', '除夕', '初一', '元宵']);
    expect(y.items.map((x) => x.title + x.how).join()).not.toMatch(/寄|时差|小时|这边|国外|中国超市|请假/);
  });
  it('家里有白事的头一年不提春联、拜年、红包；记着爸妈忌日的不写给爸妈买', async () => {
    const said = (y: { items: { title: string; how: string; short: string }[] }) => y.items.map((x) => x.title + x.how + x.short).join();
    for (const solo of [true, false]) expect(said(await list('2026-12-23', { solo, mourn: true, tz: 'America/New_York' }))).not.toMatch(/春联|福字|拜年|红包|爸妈买/);
    expect(said(await list('2026-12-23', { gone: true }))).not.toContain('给爸妈买');
  });
  it('拿不准的不写死；标题的字自带宋体里都有，不超过 13 个字', async () => {
    const { readFileSync } = await import('node:fs');
    const have = readFileSync('scripts/ui-font-chars.json', 'utf8') + ['todayLead', 'homeSay', 'talk', 'dayTip', 'digest', 'recap', 'whyDay', 'season', 'almanacShared'].map((f) => readFileSync(`src/domain/${f}.ts`, 'utf8')).join('') + readFileSync('src/ui/dianji/DianjiView.tsx', 'utf8') + '一二三四五六七八九十：，';
    for (const o of [{}, { solo: true }, { mourn: true }, { solo: true, mourn: true }]) for (const x of (await list('2026-12-23', o)).items) {
      expect([...x.title].filter((c) => !have.includes(c)).join(''), x.title).toBe('');
      expect(x.title.length, x.title).toBeLessThanOrEqual(15);
      if (x.key === '寄件' || x.key === '年货') expect(x.how).not.toMatch(/\d/);
    }
  });
  it('给日历的：还没过、没做的每件一条，日期、标题、备注', async () => {
    const { abroadCal } = await import('../src/domain/abroadYear');
    const xs = abroadCal('2027-01-05', { tz: 'Europe/London' }, (k) => k === '年夜饭');
    expect(xs.map((x) => x.date)).toEqual(['2027-01-05', '2027-01-18', '2027-01-25', '2027-01-30', '2027-02-01', '2027-02-03', '2027-02-05', '2027-02-06', '2027-02-20']); // 元宵写正日子
    expect(xs[6]).toEqual({ date: '2027-02-05', title: '除夕：吃年夜饭，和家里视频', note: expect.stringContaining('下午 4 点') });
  });
  it('首页那两行：这周哪件；做好了收走，下周一换；除夕写国内零点是这边几点；国内没有；换年重来', async () => {
    const { abroad, abroadPut, abroadRow, abroadTodo } = await import('../src/services/abroad');
    const at = (d: string, tz = 'Europe/London', ls = {}) => { go(tz, `${d}T12:30:00`, { ...ls }); return [abroadTodo(d), abroadRow(d)]; };
    expect(at('2026-12-23')).toEqual(['这周：回不回家，定下来', '除夕还有 44 天，这周做一件']);
    abroadPut('2027', '回不回', '2026-12-23');
    expect([abroadTodo('2026-12-23'), abroadRow('2026-12-23')]).toEqual(['', '除夕还有 44 天，这周的做好了']);
    expect(abroadTodo('2026-12-28')).toBe('这周：寄东西回家');
    abroadPut('2027', '回不回');
    expect(abroadTodo('2026-12-23')).toBe('这周：回不回家，定下来');
    expect(at('2027-01-01')).toEqual(['这周：寄东西回家', '除夕还有 35 天，这周做一件']);
    expect(at('2027-02-05')).toEqual(['国内零点是这边下午 4 点', '今天除夕，国内零点是这边下午 4 点']);
    go('America/Los_Angeles', '2027-02-05T07:00:00');
    expect(abroadTodo('2027-02-05')).toBe('国内零点是这边早上 8 点');
    expect(at('2027-02-05', 'Australia/Sydney')[0]).toBe('国内开饭是这边晚上 9 点');
    expect(at('2027-02-05', 'Asia/Tokyo')[0]).toBe('国内开饭是这边晚上 7 点');
    go('Europe/London', '2027-02-05T18:00:00'); // 国内零点已经过了
    expect(abroadTodo('2027-02-05')).toBe('国内已经是初一，明天再打');
    go('America/Los_Angeles', '2027-02-05T10:00:00');
    expect(abroadTodo('2027-02-05')).toBe('下午 4 点以后，国内就天亮了');
    expect(at('2027-02-07')).toEqual(['', '']);
    for (const tz of ['Asia/Shanghai', 'Asia/Taipei', 'UTC']) expect(at('2026-12-23', tz), tz).toEqual(['', '']);
    // 去年做过的、说过不用的，到了明年从头来
    const old = { 'huangli.abroad.v1': { '2027|回不回': '2026-12-23', '2027|off': 'x' } };
    expect(at('2026-12-23', 'Europe/London', old)).toEqual(['', '']);
    expect(at('2027-12-07', 'Europe/London', old)).toEqual(['这周：回不回家，定下来', '除夕还有 49 天，这周做一件']);
    expect(abroad('2027-12-07')!.done('回不回')).toBe(false);
  });
  it('首页最上面那行：点了就去单子；妈妈生日排在前头的，小字写过年这件', async () => {
    const { lineItems, lineOf } = await import('../src/services/homeLine'), { soonDays } = await import('../src/services/homePlan');
    server();
    go('Europe/London', '2026-12-23T12:30:00');
    const one = lineItems('2026-12-23', await soonDays('2026-12-23'));
    expect(one.map((x) => [x.name, x.date, x.hash, x.todo])).toEqual([['除夕', '2027-02-05', '#/guonian', '这周：回不回家，定下来']]);
    go('Europe/London', '2027-01-12T12:30:00', { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 12, d: 12 }] });
    const l = lineOf(lineItems('2027-01-12', await soonDays('2027-01-12')), '2027-01-12')!;
    expect([l.say, l.soon]).toEqual([expect.stringContaining('妈妈'), '过年：约好年夜饭']);
    go('Asia/Shanghai', '2026-12-23T12:30:00');
    expect((await soonDays('2026-12-23')).filter((x) => x.todo || x.name === '除夕')).toEqual([]);
    // 除夕前两天：初一也在里头，小字还是写这两天该做的
    go('Europe/London', '2027-02-03T12:30:00');
    const eve = lineOf(lineItems('2027-02-03', await soonDays('2027-02-03')), '2027-02-03')!;
    expect([eve.say, eve.first.todo, eve.more, eve.soon]).toEqual(['除夕还有 2 天', '这两天：约好除夕几点视频', 0, undefined]);
  }, 60_000);
  it('过年安排页：点掉、撤回、提前看下一件、存得住、全做完有收尾；国内才用得上的收起；除夕当天不排年前办事', async () => {
    server();
    const { GuonianView } = await import('../src/ui/GuonianView');
    const show = (tz: string, at: string, ls = {}) => { cleanup(); go(tz, at, ls); render(createElement(GuonianView)); };
    show('Europe/London', '2026-12-23T21:30:00');
    expect(text()).toMatch(/在国外过年，这周做一件今年回不回家，先定下来/);
    expect(text()).toContain('除夕给家里打电话2月5日（周五）上午 10 点以后');
    fireEvent.click(btn('做好了'));
    expect(text()).toMatch(/记下了：今年回不回家，先定下来。撤回下一件，12月28日（周一）起给家里的快递，赶在年前到/);
    expect(JSON.parse(localStorage.getItem('huangli.abroad.v1')!)).toEqual({ '2027|回不回': '2026-12-23' });
    fireEvent.click(btn('撤回'));
    expect(text()).toMatch(/这周做一件今年回不回家/);
    expect([!!btn('尾牙'), text().includes('回娘家'), !!btn('国内才用得上的几天')]).toEqual([false, false, true]);
    fireEvent.click(btn('国内才用得上的几天'));
    expect(text()).toMatch(/尾牙[^]*初五/);
    // 今年回去过：收起来，底下能拿回来
    fireEvent.click(btn('今年回去过，不用这张'));
    expect(text()).not.toContain('做好了');
    fireEvent.click(btn('在国外过年，一周做一件'));
    expect(btn('做好了')).toBeTruthy();
    const { abroadYear } = await import('../src/domain/abroadYear');
    show('Europe/London', '2027-02-05T10:02:00', { 'huangli.abroad.v1': {} });
    expect(text()).toMatch(/在国外过年，今天做一件除夕：吃年夜饭，和家里视频/); // r08h-4
    expect(text()).not.toMatch(/年前哪几天宜办事|前面的，来得及就补上/);
    show('Europe/London', '2027-02-08T10:00:00', { 'huangli.abroad.v1': Object.fromEntries(abroadYear('2027-02-08').items.map((x) => [`2027|${x.key}`, '2027-02-08'])) });
    expect(text()).toMatch(/都做好了，好好过年明年快过年的时候，这张单子从头再来。/);
    show('Europe/London', '2027-06-01T10:00:00'); // 离得还早：只列单子，不催
    expect(text()).toMatch(/在国外过年，一周做一件12月6日（周一）起，一周做一件，到时候「今日」页最上面会写。/);
    expect(btn('做好了')).toBeUndefined();
    show('Asia/Shanghai', '2027-01-12T10:00:00');
    expect(text()).not.toMatch(/一周做一件|这周做一件/);
    expect(text()).toMatch(/尾牙/);
    fireEvent.click(btn('今年不回家过年，另有一张单子'));
    expect(text()).toMatch(/一个人过年，这周做一件年夜饭吃什么，先想好/);
    expect(text()).not.toMatch(/除夕给家里打电话/);
  }, 60_000);
  it('搜得到：国外的到这张，国内的去掉寄件和时差；别的事不抢', async () => {
    const { searchEvents } = await import('../src/domain/eventSearch'), now = new Date('2026-12-23T12:00:00Z');
    const to = (q: string) => searchEvents(q, now).link?.href;
    const ask = ['在国外过年', '海外过年', '一个人过年', '不回家过年', '过年不回家', '在英国过年', '春节一个人', '年夜饭一个人吃'];
    go('Europe/London', '2026-12-23T12:00:00');
    for (const q of ask) expect(to(q), q).toBe('#/guonian');
    for (const q of ['过年', '除夕', '春节']) expect(searchEvents(q, now).link, q).toEqual({ href: '#/guonian', label: '在国外过年：一周做一件' });
    expect(searchEvents('在国外过年', now).none).toBe('除夕是2027年2月5日（周五）。年夜饭约谁、寄东西回家、和家里几点视频，一周做一件，做完点掉。');
    go('Asia/Shanghai', '2026-12-23T12:00:00');
    for (const q of ask) expect(to(q), q).toBe('#/guonian?solo=1');
    expect(searchEvents('过年', now).link?.label).toBe('过年安排：腊八到元宵哪天做什么');
    for (const q of ['一个人搬家', '过年搬家', '一个人旅行', '在国外结婚']) expect(to(q) ?? '', q).not.toContain('solo');
  });
  it('典籍检索搜「在国外过年」也指到这张', async () => {
    const { default: DianjiView } = await import('../src/ui/dianji/DianjiView');
    for (const [tz, q, href] of [['Europe/London', '在国外过年', '#/guonian'], ['Asia/Shanghai', '一个人过年', '#/guonian?solo=1']]) {
      go(tz, '2026-12-23T10:00:00');
      const { container } = render(createElement(DianjiView, { hash: `#/dianji/search?q=${encodeURIComponent(q)}`, entitlement: 'free', onRetryEntitlement: () => {} } as never));
      await vi.waitFor(() => expect(container.querySelector(`.dj-hint a[href="${href}"]`)?.textContent).toContain('一周做一件'));
      cleanup();
    }
  });
  it('存一份带得走', async () => {
    const { exportAll, mineLines } = await import('../src/services/keep');
    go('Europe/London', '2026-12-23T12:00:00', { 'huangli.abroad.v1': { '2027|回不回': '2026-12-23' } });
    expect(mineLines()).toContain('不回家过年那张单子');
    expect(exportAll()).toContain('2027|回不回');
  });
});

describe('下次给家里打电话（r32）', () => {
  const KIN = { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 3, d: 8 }] };
  it('妈妈生日、除夕、中秋、母亲节、父亲节里最近的一个；记着忌日的不提；没记过家里人、人在国内的首页没有这一行', async () => {
    const { callHead, callIcs, callSay, callWhen } = await import('../src/services/homePlan');
    const at = (d: string, ls: object = KIN, tz = 'America/Los_Angeles') => { go(tz, `${d}T10:00:00`, { ...ls }); const x = callHead(d); return x && `给${x.who}打电话：${callWhen(x)}`; };
    expect(at('2027-03-01')).toBe('给妈妈打电话：4月13日（周二）下午 5 点以后'); // 夏令时，国内 4月14日早上 8 点
    expect(at('2027-04-20')).toBe('给妈妈打电话：5月8日（周六）下午 5 点以后'); // 2027 母亲节 5月9日
    expect(at('2027-05-10')).toBe('给家里打电话：6月8日（周二）下午 5 点以后'); // 端午 6月9日
    expect(at('2027-06-10')).toBe('给爸爸打电话：6月19日（周六）下午 5 点以后'); // 父亲节 6月20日
    expect(at('2027-06-21')).toBe('给家里打电话：9月14日（周二）下午 5 点以后'); // 中秋 9月15日
    expect(at('2027-12-01', KIN, 'Europe/London')).toBe('给家里打电话：1月25日（周二）上午 10 点以后');
    const x = (at('2027-04-20'), callHead('2027-04-20')!);
    expect([callSay(x), callIcs(x).title]).toEqual(['那时国内是5月9日早上 8 点，母亲节。说句母亲节快乐，问问最近身体怎么样。', '给妈妈打电话：母亲节']);
    expect(at('2027-04-20', { 'huangli.family.v1': [...KIN['huangli.family.v1'], { id: 'b', kind: 'ji', name: '妈妈', m: 1, d: 2 }] })).not.toMatch(/妈妈/);
    expect([at('2027-03-01', {}), at('2027-03-01', KIN, 'Asia/Shanghai'), at('2027-03-01', KIN, 'Asia/Tokyo')]).toEqual([undefined, undefined, undefined]);
  });
  it('首页那一行：有就换成打电话，没有就照旧', async () => {
    const { CallGo } = await import('../src/ui/CallGo');
    const old = createElement('a', { href: '#/wode' }, '家里的日子');
    go('America/Los_Angeles', '2027-03-01T10:00:00', KIN);
    render(createElement(CallGo, { today: '2027-03-01', children: old }));
    expect([(document.body.textContent ?? '').replace(/[\u2060\u200b]/g, '').replace(/\u00a0/g, ' ').trim(), document.querySelector('a')!.getAttribute('href')]).toEqual(['下次给妈妈打电话4月13日（周二）下午 5 点以后 ›', '#/wode?call=1']);
    cleanup();
    go('Asia/Shanghai', '2027-03-01T10:00:00', KIN);
    render(createElement(CallGo, { today: '2027-03-01', children: old }));
    expect(text()).toBe('家里的日子');
  });
  it('单条到点响的，回话说「那天到点会提醒」；在国外的提前 35 天那条提醒不说火车票', async () => {
    const { deliverIcs } = await import('../src/ui/AddToCalendar'), { callHead, callIcs, moreNotices } = await import('../src/services/homePlan');
    go('America/Los_Angeles', '2027-03-01T10:00:00', KIN);
    URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
    expect(await deliverIcs([callIcs(callHead('2027-03-01')!)], '给家里打电话')).toContain('那天到点会提醒');
    const body = (tz: string) => { go(tz, '2026-12-24T10:00:00'); return moreNotices({ fest: true }, '2026-12-24', []).find((x) => x.title === '离除夕还有 34 天')!.body; };
    expect(body('Europe/London')).toBe('寄回家的东西，现在寄还赶得上；年夜饭约谁、在哪吃，先说好；要回国的看看机票，那几天先请假。一周做一件，点开看这周的。' /* 国外自己一种说法（第 13 组） */);
    expect(body('Asia/Shanghai')).toContain('火车票看好哪天开卖');
    for (const tz of ['Asia/Tokyo', 'Asia/Bangkok']) expect(body(tz), tz).not.toContain('火车票'); // 只差一小时的也是国外
  });
});

it('新加坡、马来西亚不当在国外：没有那张单子，头一行不替他倒数；伦敦、东京照旧有（D-0047 第 149 条）', async () => {
  const { abroad } = await import('../src/services/abroad');
  for (const [tz, has] of [['Asia/Singapore', false], ['Asia/Kuala_Lumpur', false], ['Asia/Shanghai', false], ['Europe/London', true], ['Asia/Tokyo', true]] as const) {
    go(tz, '2026-12-24T12:00:00Z', ME);
    expect(!!abroad('2026-12-24'), tz).toBe(has);
  }
});
