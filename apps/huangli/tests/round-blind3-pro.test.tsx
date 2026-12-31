/** 盲审第三轮日课单（t07m 理发店开业、t08m 师傅婚嫁）改过的几处。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { candBound, candCap, finalize, noCandWhy, orderWarnings, yearDayChong, type Commission } from '../src/domain/pro';
import { eventMonth } from '../server/almanac';
import { chainOf } from '../src/domain/after';
import { tierWhy } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { pickedChoices, up } from '../src/ui/ProHome';
import { sheetWords } from '../src/domain/sheetWords';
import { comingDates, keepDates, setPicked } from '../src/services/picked';
import { see, settle, setup, type Page } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
const at = (d: string) => vi.setSystemTime(new Date(`${d}+08:00`));
const KEY = 'huangli.pro.v1';
const base = { createdAt: '2026-12-23T03:00:04.196Z', office: '某某堂', master: '某师傅', client: '', couple: null, print: { client: true, couple: true }, months: 2, finals: [], choices: {} };
const KD = { ...base, id: '20261223-0011', type: 'kaidian', from: '2026-12', items: ['qiyue', 'dongtu', 'kaiye'] };
const HL = { ...base, id: '20261225-0013', type: 'marriage', couple: { bride: '巳', groom: '酉', groomGz: '', brideGz: '' }, from: '2027-01', months: 2, items: ['dinghun', 'nacai', 'anchuang', 'jiaqu'] };

const open = (c: object, tag: string, act?: (el: HTMLElement) => Promise<void> | void) => see(`#/pro?c=${(c as { id: string }).id}`, { member: true, tag, ls: { [KEY]: [c] }, act: async (el) => { await act?.(el); await settle(el); } });
const item = (p: Page | HTMLElement, id: string) => ('el' in p ? p.el : p).querySelector<HTMLElement>(`#pro-item-${id}`)!;
/** 把折起来的候选都打开。 */
const rest = async (el: HTMLElement, id: string) => { for (const b of [...item(el, id).querySelectorAll('button')].filter((x) => /^看剩下的/.test(x.textContent!))) fireEvent.click(b); await settle(el); };
const by = (o: Record<string, string>) => (id: string) => o[id];

describe('装修开工和开业之间留出工期（t07m-1）', () => {
  beforeEach(() => at('2026-12-30T12:00:00'));
  const c = KD as unknown as Commission;
  it('只勾开业的也从完工后排起；先定开业的，开工往前留；定得太近提醒', () => {
    // 没答「装修要多久」的先按两个月排（盲审五），答了照答的
    expect(candBound(c, 'kaiye', by({ dongtu: '2027-01-14' }))!.date).toBe('2027-03-15');
    expect(candBound({ ...c, gongqi: 30 }, 'kaiye', by({ dongtu: '2027-01-14' }))!.date).toBe('2027-02-13');
    expect(candCap({ ...c, gongqi: 30 }, 'dongtu', by({ kaiye: '2027-03-15' }))!.date).toBe('2027-02-13');
    expect(candCap(c, 'dongtu', by({ kaiye: '2027-01-10' }))!.date).toBe('2027-01-10'); // 留不出来的照旧，只提醒
    expect(orderWarnings('kaidian', by({ dongtu: '2027-01-14', kaiye: '2027-01-29' })).map((x) => x.text).join()).toMatch(/开业.*离装修开工.*只隔 15 天/);
    expect(orderWarnings('kaidian', by({ dongtu: '2027-01-14', kaiye: '2027-02-20' }), false, 30)).toEqual([]);
  });
  it('页面照样问「装修大约要多久」；合伙人只填称呼的留得住，说选了出生年才算', async () => {
    const p = await open({ ...KD, mateName: '老周' }, 't07工期');
    expect(p.txt).toContain('装修大约要多久');
    expect([...p.el.querySelectorAll('input')].some((x) => x.value === '老周')).toBe(true);
    expect(p.txt).toContain('老周还没选出生年');
  });
});

it('年日相冲：挑日子的卡上就说，写明只是提醒（t07m-4）', async () => {
  expect(yearDayChong('2027-01-09')).toMatch(/年支午、日支子相冲.*只是提醒/);
  expect(yearDayChong('2027-01-04')).toBe('');
  at('2026-12-30T12:00:00');
  expect(item(await open(KD, 't07年日', async (el) => { await settle(el); await rest(el, 'qiyue'); }), 'qiyue').textContent).toMatch(/1月9日.*年支午、日支子相冲/s);
});

it('傍晚建单，今天的钟点都过了：不排第一，上午照排（t07m-2）', async () => {
  const top = async (t: string) => { at(t); return item(await open(KD, `t07今天${t}`), 'qiyue').querySelector('.alm-rank-row.is-best')!.textContent!; };
  expect(await top('2026-12-30T20:30:00')).not.toMatch(/^[^月]*12月30日/);
});

it('比较表写出冲合伙人（t07m-3）', async () => {
  at('2026-12-30T12:00:00');
  // 老周属猴，1月23日壬寅日冲
  const p = await open({ ...KD, items: ['dongtu', 'kaiye'], family: [{ name: '老周', gz: '庚申', rel: '合伙人' }] }, 't07比较', async (el) => {
    await settle(el);
    const li = (d: string) => [...item(el, 'dongtu').querySelectorAll('.pro-cands > li')].find((x) => x.textContent!.includes(d))!;
    for (const d of ['1月14日', '1月23日']) { fireEvent.click([...li(d).querySelectorAll('button')].find((b) => /比/.test(b.textContent!))!); await settle(el); }
  });
  expect(item(p, 'dongtu').querySelector('table,.pro-cmp')!.textContent).toMatch(/－这天冲属猴的合伙人老周/);
});

it('槟榔杀日专忌订婚、送聘：挑日子的卡上就写（t08m-4）', async () => {
  at('2026-12-30T12:00:00');
  const p = await open({ ...HL, from: '2027-01', months: 6 }, 't08槟榔', async (el) => { await settle(el); await rest(el, 'dinghun'); });
  expect(item(p, 'dinghun').textContent).toContain('这天是槟榔杀日');
});

it('发给客人的话把安床也说上（t08m-1）', () => {
  const i = (itemId: string, label: string, date: string, hour: string) => ({ itemId, label, date, hour }) as never;
  expect(sheetWords('marriage', { client: '', items: [i('nacai', '纳采', '2027-04-08', ''), i('anchuang', '安床', '2027-06-06', ''), i('jiaqu', '嫁娶（迎亲）', '2027-06-16', '')] }, '2026-12-30')).toMatch(/4月8日.*纳采.*6月6日.*安床.*6月16日.*迎亲/);
});

it('选日子换了一天、日课单还是旧的：两条分得清；换回同一天只剩一条（t07m-7）', () => {
  at('2026-12-30T12:00:00'); localStorage.clear();
  keepDates('pro:x', [{ name: '开业开张', date: '2027-03-15', hash: '#/pro?c=x' }]);
  setPicked('kaiye', '2027-03-15');
  expect(comingDates('2026-12-30').map((x) => x.name)).toEqual(['开业']);
  setPicked('kaiye', '2027-03-27');
  expect(comingDates('2026-12-30').map((x) => [x.date, x.name])).toEqual([['2027-03-15', '开业（日课单上）'], ['2027-03-27', '开业']]);
});

it('店里拜神入伙不当成搬家；没有次吉的几天不再说「另有」', () => {
  expect(chainOf('拜神入伙')).not.toBe('move');
  expect(chainOf('入伙')).toBe('move');
  const d = (date: string, tier: string, cautions: string[] = []) => ({ date, zonghe: { tier }, cautions }) as never;
  const s = noCandWhy([d('2027-01-05', '平', ['这件事一般在 7–19 点办，这段时间里没有能用的时辰']), d('2027-01-06', '凶')], '2026-12-30', { type: 'kaidian' });
  expect(s).toMatch(/平 1 天/); expect(s).not.toContain('另有 1 天');
});


describe('定稿以后「我家」才填、又改了（t20m-B2）', () => {
  beforeEach(() => at('2027-01-04T10:00:00'));
  const RZ = { ...base, id: '20270104-0020', type: 'ruzhai', office: '', master: '', home: true, from: '2027-01', items: ['banjia'], choices: { banjia: { date: '2027-01-23', hour: '午时（11–13 点，中午）' } } };
  const F = finalize(RZ as unknown as Commission, (_, d) => eventMonth(d.slice(0, 7), 'banjia').days.find((x) => x.date === d)!, new Date('2027-01-04T09:00:00+08:00')).finals[0]; // 真单子的样子
  const JIA = { cur: 0, sets: [{ name: '我家', shan: '子', birth: '1990-06-15', sex: '男', single: true }] };
  const go = (c: object, hash = '', jia: object = JIA) => see(`#/pro?c=20270104-0020${hash}`, { member: true, tag: `t20${hash}${JSON.stringify(c).length}`, ls: { [KEY]: [c], 'huangli.jia.v2': jia }, act: async (el) => { await settle(el); } });
  const SAY = '照「我家」现在的资料重算';
  it('页上、打开的单子上说一声哪儿不一样，单子原样不动；印的那块里没有这句', async () => {
    const c = { ...RZ, finals: [F] };
    const p = await go(c);
    expect(p.txt).toContain(SAY);
    expect(p.txt).toMatch(/单子上的11–13 点冲房子朝向/);
    expect(p.txt).toContain('重新排一张');
    const s = await go(c, '&print=client&v=1');
    expect(s.txt).toContain(SAY);
    expect(s.el.querySelector('.print-sheet')!.textContent).not.toContain('我家');
    expect(s.el.querySelector('.print-sheet')!.textContent).toMatch(/上吉|午时/);
  });
  it('替客户出的、手填了别人生日的、选过「不带入」的，都不拿「我家」去比', async () => {
    for (const x of [{ home: undefined }, { zhuBirth: '1970-03-03' }, { noJia: true }]) expect((await go({ ...RZ, ...x, finals: [{ ...F, ...('home' in x ? { home: undefined } : {}) }] })).txt).not.toContain(SAY);
  });
});

it('「定为此日」「比较」的读屏名字带日期（t20m-L1）', async () => {
  at('2026-12-30T12:00:00');
  const names = [...item(await open(KD, 't20读屏'), 'dongtu').querySelectorAll('.pro-cands button')].map((b) => b.getAttribute('aria-label') ?? '').filter((x) => /此日|比较/.test(x));
  expect(names.length).toBeGreaterThan(3);
  expect(new Set(names).size).toBe(names.length);
  expect(names[0]).toMatch(/：2027年1月14日（周四）$/);
});

describe('香港用户排日课（t16m）', () => {
  beforeEach(() => { at('2026-12-30T12:00:00'); localStorage.clear(); });
  it('家里的搬家不带进开店单当拜神入伙；店的照带（t16m-8）', () => {
    setPicked('banjia', '2027-01-23');
    expect(pickedChoices('kaidian', '2026-12-30')).toEqual({});
    expect(pickedChoices('ruzhai', '2026-12-30').banjia).toBe('2027-01-23');
    setPicked('banjia', null); setPicked('banjia', '2027-01-23', '旺角店搬家');
    expect(pickedChoices('kaidian', '2026-12-30', '旺角店').banjia).toBe('2027-01-23');
  });
  it('入伙已定、装修来不及的，不叫最好，直说先把入伙往后改（t16m-8）', async () => {
    const t = item(await open({ ...KD, items: ['qiyue', 'dongtu', 'banjia', 'kaiye'], choices: { banjia: { date: '2027-01-23' } } }, 't16来不及'), 'dongtu').textContent!;
    expect(t).toMatch(/拜神入伙已定1月23日，离1月14日只有 9 天，装修多半来不及/);
    expect(t).not.toContain('最吉');
    expect(t).toContain('候选里最好'); // 盲审六 x53m-7：来不及写在上面那句，章不因此降成「相对好一点」
  });
  it('婚期没定时，纳采说清是照哪个婚期截的（t16m-6）', async () => {
    const t = item(await open({ ...HL, couple: { bride: '卯', groom: '寅', brideGz: '丁卯', groomGz: '丙寅' }, from: '2026-12', months: 6, items: ['nacai', 'jiaqu'] }, 't16纳采'), 'nacai').textContent!;
    expect(t).toMatch(/婚期还没定，先按「嫁娶（迎亲）」眼下排第一的好日子（1月23日）往前找，这一段没有「次吉」以上的日子.*再往后还有 \d+ 天，婚期定得晚些就能用上/);
  });
  it('《玉匣记》因当梁、妖星说不宜的，不说成「不在名单里」（t16m-9）', () => {
    const z = { yes: ['协纪', '鳌头', '董公'], no: ['玉匣记'], tier: '平', base: '平', why: [], lines: [], good: [] } as never;
    expect(tierWhy({ level: '凶', zonghe: z, ji: ['当梁日'] })).not.toContain('不在名单里');
    expect(tierWhy({ level: '平', zonghe: z, ji: ['不在《玉匣记》「嫁娶吉日」的名单里'] })).toContain('不在名单里');
  });
  it('冲子女星的话写对：是日支冲，不是「天干克天干」（t16m-5）', () => {
    expect(say('女方丁卯命偏冲天嗣（卯日，偏冲亦忌）')).toBe('这天冲到按新娘出生年推的「子女星」（不是生肖相冲），老书说对求子不太顺');
  });
});

describe('伦敦新娘排婚嫁日课（t18m）', () => {
  beforeEach(() => { at('2027-03-29T12:00:00'); localStorage.clear(); });
  const L = { ...HL, couple: { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' }, from: '2028-04', months: 1, items: ['nacai', 'anchuang', 'jiaqu'] };
  it('照排头定纳采会挤掉安床的，定之前先说；定了以后安床给一颗按钮，不劝人用冲嫁日的那天（5、6）', async () => {
    const before = item(await open({ ...L, choices: { jiaqu: { date: '2028-04-27' } } }, 't18前'), 'nacai').textContent!;
    expect(before).toMatch(/定在4月23日的话，到婚期前就没有能安床的好日子了；安床也要挑日子的，这一项选\d+月\d+日/);
    localStorage.clear();
    const el = item(await open({ ...L, choices: { nacai: { date: '2028-04-23' }, jiaqu: { date: '2028-04-27' } } }, 't18后'), 'anchuang');
    expect(el.textContent).toMatch(/纳采定在4月23日，安床到嫁娶前就没有能用的日子了。去改纳采的日子/);
    expect(el.textContent).not.toMatch(/可以再往后看|就能用4月21日|还能用[^；。]*4月21日/);
  });
});

describe('免费版的去处、返回（t25f-7、t25f-12、t22m-9）', () => {
  it('还没定的写明要会员；跳到的那张卡上也有这句', async () => {
    at('2026-12-30T12:00:00'); localStorage.clear();
    const RZ = { ...base, id: '20261230-1987', type: 'ruzhai', home: true, from: '2026-12', items: ['banjia', 'anchuang'], choices: { banjia: { date: '2027-01-23' } } };
    const p = await see(`#/pro?c=${RZ.id}`, { member: false, tag: 't25免费', ls: { [KEY]: [RZ] }, act: settle });
    const rows = [...p.el.querySelectorAll('.pro-summary button')].map((b) => b.textContent);
    expect(rows.join('|')).toMatch(/安床.*还没定 · 要会员/);
    expect(item(p, 'anchuang').textContent).toContain('定日子、打印要会员');
    expect(item(p, 'banjia').textContent).not.toContain('定日子、打印要会员');
  });
  it('直接打开的单子点返回：不带着旧的滚动位置', () => {
    history.replaceState({ y: 5000 }, '', '#/pro?c=1');
    up('#/pro');
    expect((history.state as { y?: number } | null)?.y).toBeUndefined();
    expect(location.hash).toBe('#/pro');
  });
});

it('被开张那天夹死的，不给「整份改看 6 个月」；没定开张的照给（t17m-6）', async () => {
  at('2027-02-17T12:00:00'); localStorage.clear();
  const c = { ...KD, home: true, from: '2027-02', months: 1, items: ['qiyue', 'anmen', 'kaiye'] };
  const shut = item(await open({ ...c, choices: { kaiye: { date: '2027-02-20' } } }, 't17夹死'), 'qiyue').textContent!;
  expect(shut).toContain('1 个月内');
  expect(shut).not.toContain('整份改看 6 个月');
  localStorage.clear();
  const free = await open({ ...c, items: ['qiyue'] }, 't17没定');
  if (/候选 [12] 天/.test(item(free, 'qiyue').textContent!)) expect(item(free, 'qiyue').textContent).toContain('整份改看 6 个月');
});
it('离日子只剩三天的单子，不说「提前 7 天」（t17m-L4）', async () => {
  at('2027-02-17T12:00:00'); localStorage.clear();
  const mk = (date: string) => { const c = { ...KD, home: true, from: '2027-02', items: ['kaiye'], choices: { kaiye: { date } } } as unknown as Commission; return finalize(c, (_, d) => eventMonth(d.slice(0, 7), 'kaiye').days.find((x) => x.date === d)!, new Date()); };
  const near = await open(mk('2027-02-20'), 't17近');
  expect(near.txt).toMatch(/要不要提前提醒？/);
  expect(near.txt).not.toContain('提前 7 天');
  expect(near.txt).toContain('前一晚 8 点说一次');
});
