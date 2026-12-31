/** 盲审第七轮日课单改过的几处（y07m、y01f-5）。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { eventMonth, teaserOf } from '../server/almanac';
import { noneWhy } from '../src/domain/noGood';
import { shanAnswer } from '../server/shan';
import { tuneShan } from '../src/domain/calendarShare';
import { plainXz } from '../src/domain/plain';
import { unitsOf } from '../src/domain/redSheetImage';
import { nobr, otherHour, yongjiSay, zaoSay } from '../src/ui/ProView';
import { sameAsFinal, sameFinal, zaoOn, coupleOf, deathOff, finalize, finalizeProblems, freePlan, jianYue, KE_TYPES, recentSheets, shanXiang, siZhuClash, zhuOfItemOf, type Commission } from '../src/domain/pro';
import { hourKinds } from '../src/domain/proHours';
import { homeSay, shopsSay } from '../src/domain/homeSay';
import { prepOf } from '../src/domain/nextThing';
import { newCommission, stageSay } from '../src/domain/proBase';
import { leadWhy, onlyHours } from '../src/domain/rank';
import { sheetWords } from '../src/domain/sheetWords';
import { fetchBasis, fetchHour } from '../src/services/api';
import { lineOf } from '../src/services/homeLine';
import { sheetHour } from '../src/services/homePlan';
import { comingDates } from '../src/services/picked';
import { see, settle, setup } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
beforeEach(() => vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')));
const KEY = 'huangli.pro.v1', KEPT = 'huangli.kept.v1', RM = '茶小满（人民路店）', DX = '茶小满（大学城店）';
const base = { createdAt: '2026-12-30T02:05:00.000Z', master: '', client: '', couple: null, print: { client: true, couple: true }, months: 4, finals: [], choices: {} };
const shop = (id: string, office: string, shan: string, choices: object, o: object = {}) => ({ ...base, id, type: 'kaidian', home: true, office, from: '2026-12', items: Object.keys(choices), shan: { shan, jian: '' }, zhuBirth: '1983-06-12', choices, ...o }) as unknown as Commission;
const flat = (el: Element) => el.textContent!.replace(/[\u200b\u2060]/g, '');
const wait = async (el: HTMLElement) => { for (let i = 0; i < 6; i++) await settle(el); };
const kept = (...xs: [string, string, [string, string, string?][]][]) => Object.fromEntries(xs.map(([id, s, ds]) => [`pro:${id}`, ds.map(([name, date, hour]) => ({ name, date, ...(hour ? { hour } : {}), shop: s, hash: `#/pro?c=${id}` }))]));
const put = (cs: object[], k: object) => { localStorage.setItem(KEY, JSON.stringify(cs)); localStorage.setItem(KEPT, JSON.stringify(k)); };

describe('定稿的单子推出去的钟点，和单子一个答案（H1）', () => {
  const D = '2027-01-04', a = shop('20261230-0701', RM, '子', { qiyue: { date: D } }), b = shop('20261230-0702', DX, '酉', { qiyue: { date: D } });
  it.each([['朝南', a], ['朝东', b]])('%s：推的那个时辰在单子的推荐里，不在避开里', async (_t, c) => { await see('#/shezhi', { member: true, tag: `C7${_t}`, ls: { [KEY]: [a, b], [KEPT]: kept([a.id, RM, [['签约交易', D]]], [b.id, DX, [['签约交易', D]]]) }, act: async () => {
    const it0 = KE_TYPES.kaidian.items.find((x) => x.id === 'qiyue')!, x = comingDates(D).find((y) => y.key.startsWith(`pro:${c.id}`))!;
    const said = await sheetHour(x), zhi = /挑(\S)时/.exec(said)?.[1] ?? '';
    const r = await fetchBasis(D, 'qiyue', coupleOf(c.couple) ?? undefined, zhuOfItemOf(c, it0)), kinds = hourKinds(r.hours!, r.judged?.cautions, 'qiyue');
    expect(said).toContain(`${c.office}签约`);
    expect(['rec', 'ok']).toContain(kinds.get(zhi));
  } }); });
  it('安床、过大礼、入宅也一样：推的时辰单子上不说避开', async () => { await see('#/shezhi', { member: true, tag: 'C7别的事', act: async () => {
    const c = { ...base, id: '9', type: 'ruzhai', home: true, office: '', from: '2027-01', items: ['banjia', 'anchuang'], zhuBirth: '1980-04-15', nvBirth: '1983-06-20', shan: { shan: '子', jian: '' } } as unknown as Commission, bad: string[] = [];
    for (const [t, id, ev] of [['ruzhai', 'anchuang', 'anchuang'], ['ruzhai', 'banjia', 'banjia'], ['marriage', 'nacai', 'dinghun']] as const) for (const d of eventMonth('2027-02', ev).days.filter((x) => x.level !== '忌').slice(0, 6)) {
      const zhu = t === 'ruzhai' ? zhuOfItemOf(c, KE_TYPES.ruzhai.items.find((x) => x.id === id)!) : undefined;
      const zhi = /挑(\S)时/.exec(await fetchHour(d.date, { e: ev, zhu }))?.[1], r = await fetchBasis(d.date, ev, undefined, zhu);
      if (zhi && !['rec', 'ok'].includes(hourKinds(r.hours!, r.judged?.cautions, ev).get(zhi)!)) bad.push(`${id} ${d.date} ${zhi} ${hourKinds(r.hours!, r.judged?.cautions, ev).get(zhi)}`);
    }
    expect(bad).toEqual([]);
  } }); });
  it('首页两家的钟点都写；自己填了时辰的照单子上的写', async () => {
    vi.setSystemTime(new Date(`${D}T08:00:00+08:00`));
    const p = await see('#/today', { member: true, tag: 'C7首页', ls: { [KEY]: [a, b], [KEPT]: kept([a.id, RM, [['签约交易', D]]], [b.id, DX, [['签约交易', D, '酉时（17–19 点，傍晚）']]]) }, act: wait });
    const t = p.txt.replace(/[\u200b\u2060]/g, '');
    put([a], kept([a.id, RM, [['签约交易', D]]]));
    const only = (await sheetHour(comingDates(D)[0])).replace(/^时辰还没定，/, '').replace(/（.*$/, '');
    expect(t).toContain(only); expect(t).toContain(`${DX}签约定在酉时`);
    expect(t).toMatch(/今天两家店签约/);
  });
});

it('两家同一天：头一句、顶上那行都说到两家（M2）', () => {
  const x = (name: string) => ({ key: name, name, date: '2027-06-16', sang: false, hash: '#/' });
  const xs = [x(`${RM}开业`), x(`${DX}开业`)];
  expect(homeSay({ days: xs } as never, '2027-06-16', '今天')!.s).toMatch(/^今天两家店开业：人民路店、大学城店，/);
  expect(lineOf([...xs, { ...x('搬家'), date: '2027-07-01' }] as never, '2027-06-16')).toMatchObject({ say: '今天两家店开业', more: 1 });
  expect(shopsSay([`${RM}安门`, `${RM}拜神入伙`])).toBeNull(); expect(shopsSay(['搬家', '安床'])).toBeNull();
  expect(shopsSay(['茶小满人民路店签约', '某某铺开业'])).toMatchObject({ t: '两家店有事', s: '茶小满人民路店签约、某某铺开业' });
});
it('选日子里两张单子都写（M2）', async () => {
  const p = await see('#/pick?e=kaiye&m=2027-06', { member: true, tag: 'C7选', ls: { [KEPT]: kept(['1', RM, [['开业开张', '2027-06-16']]], ['2', DX, [['开业开张', '2027-06-16']]]) }, act: wait });
  expect(p.txt.replace(/[\u200b\u2060]/g, '')).toMatch(/茶小满（人民路店）开业已定[^，]*，茶小满（大学城店）开业已定[^，]*，在日课单里/);
});

it('发给店长的话写明哪家店（M1），再定稿的说改了哪天（L2）', () => {
  const i = (itemId: string, label: string, date: string, hour = '') => ({ itemId, label, date, hour }) as never;
  const was = { client: '陈店长', items: [i('qiyue', '签约交易', '2027-01-04'), i('kaiye', '开业开张', '2027-06-16')] }, now = { client: '陈店长', items: [i('qiyue', '签约交易', '2027-01-04'), i('kaiye', '开业开张', '2027-06-10')] };
  expect(sheetWords('kaidian', was, '2026-12-30', { shop: RM })).toMatch(/^陈店长：茶小满（人民路店）2027年1月4日（周一）签约交易，/);
  expect(sheetWords('kaidian', now, '2026-12-30', { shop: RM, was })).toMatch(/^陈店长：茶小满（人民路店）改过了，开业开张从6月16日改到6月10日，以这张为准。2027年1月4日/);
  expect(sheetWords('kaidian', now, '2026-12-30', { was: now })).toMatch(/^陈店长：2027年1月4日/);
});

it('「我的」里日课单那行不掉字（L1）；开店签约不说买房带户口本（L4）', () => {
  put([shop('1', DX, '酉', { kaiye: { date: '2027-06-16' } })], {});
  expect(recentSheets().rows[0].title).toBe(`${DX}，2027年6月16日开业`);
  expect(prepOf(`${RM}签约`, 'qiyue')!.eve[0]).not.toContain('户口本'); expect(prepOf('签约', 'qiyue')!.eve[0]).toContain('户口本');
});

it('免费版：前一件自己定了的，后一件从定的那天往后排（y01f-5）', async () => {
  const c = { ...base, id: '1', type: 'ruzhai', home: true, office: '', from: '2027-01', items: ['banjia', 'anchuang'], choices: { banjia: { date: '2027-01-23' } } } as unknown as Commission;
  const r = await freePlan(c, '2026-12-30', KE_TYPES.ruzhai.items.filter((x) => c.items.includes(x.id)), ['2027-01'], async (it, _m, from) => ({ date: it.id === 'banjia' ? '2027-01-15' : from > '2027-01-10' ? '2027-01-25' : '2027-01-10', tier: '上吉' }));
  expect(JSON.stringify(r.anchuang)).not.toContain('1月15日');
});

const SHEET = shop('20261230-0703', RM, '子', { qiyue: { date: '2027-01-04' }, anmen: { date: '2027-06-05' }, kaiye: { date: '2027-06-16' } });
it('单子：竖排店名挨着标题（M3）；《剋择讲义》说忌的不写「都说可以」（M4）；横排印了、竖排没印的列出来（L5）', async () => {
  const fin = finalize(SHEET, ((id: string, d: string) => ((it) => eventMonth(d.slice(0, 7), it.ruleEvent!, undefined, zhuOfItemOf(SHEET, it)).days.find((x) => x.date === d))(KE_TYPES.kaidian.items.find((x) => x.id === id)!)) as never), show = (sheet: string | undefined, tag: string) => see(`#/pro?c=${SHEET.id}&print=client&v=1`, { member: true, tag, ls: { [KEY]: [{ ...fin, sheet }] }, act: wait });
  const heng = await show(undefined, 'C7横'), h = flat(heng.el.querySelector('.ps-client')!);
  const shu = await show('red', 'C7竖');
  expect(flat(shu.el.querySelector('.ps-red h1')!)).toContain(RM); expect(flat(shu.el.querySelector('.ps-red footer')!)).not.toContain(RM);
  if (/这天逢「/.test(h)) expect(flat(shu.el.querySelector('.ps-unsaid')!)).toMatch(/这天逢「/);
  expect(h).toMatch(/《剋择讲义》说有忌/); expect(h).not.toMatch(/古书都说可以，只是另有小不利/);
});

const go = async (c: Commission, tag: string, id: string) => { const p = await see(`#/pro?c=${c.id}`, { member: true, tag, ls: { [KEY]: [c] }, act: wait }); return p.el.querySelector<HTMLElement>(`#pro-item-${id}`)!; };
it('头一天比同等的晚很多：写出早的那天、早几天（M6）；店门朝东整年不宜装门，头一句先说结论（L3）', async () => {
  const c = shop('20261230-0704', DX, '子', { qiyue: {}, anmen: { date: '2027-06-05' }, banjia: {} }, { from: '2026-12' });
  const t = flat((await go(c, 'C7晚', 'banjia')).querySelector('.pro-count')!), m = /也是「上吉」，早 (\d+) 天/.exec(t);
  expect(m, t).not.toBeNull(); expect(Number(m![1])).toBeGreaterThanOrEqual(30);
  const e = await go(shop('20261230-0705', DX, '酉', { anmen: {}, kaiye: {} }, { from: '2027-03' }), 'C7门', 'anmen');
  expect(flat(e.querySelector('.pro-count')!)).toMatch(/候选 0 天。店门照这个朝向，丁未年不宜装门，要等2028年立春以后，日子见下面。门是现成的、不用装的，在资料里去掉「安门」就行。$/);
  fireEvent.click(e.querySelector('details summary')!); expect(flat(e.querySelector('details')!)).toContain('犯三煞：按坐山算');
});

it('拜神入伙当天：说清忌的「祭祀拜神」不算它（M5）', async () => {
  vi.setSystemTime(new Date('2027-04-17T08:00:00+08:00'));
  const p = await see('#/today', { member: true, tag: 'C7入伙', ls: { [KEPT]: kept(['2', DX, [['拜神入伙', '2027-04-17'], ['开业开张', '2027-06-16']]]) }, act: wait });
  expect(p.txt.replace(/[\u200b\u2060]/g, '')).toContain('定好的拜神入伙是照搬家入宅挑的，不算在内');
});

describe('丧事日课单（y08m）', () => {
  const SS = { ...base, id: '20261230-0801', type: 'sangshi', home: true, office: '', from: '2026-12', months: 2, items: ['chengfu', 'chubin', 'anzang'], choices: {} };
  it('过世的日子晚于今天的不让定稿；去年的问一句，做七写上年份（1）', async () => {
    expect(deathOff({ death: '2027-12-25' }, '2026-12-30')).toBe('future'); expect(deathOff({ death: '2026-12-28' }, '2026-12-30')).toBe('');
    expect(finalizeProblems({ ...SS, death: '2027-12-25' } as never, '2026-12-30').join()).toContain('过世的日子不能晚于今天');
    const p = await see(`#/pro?c=${SS.id}`, { member: true, tag: 'C8年', ls: { [KEY]: [{ ...SS, death: '2025-11-01' }] }, act: wait }), t = p.txt.replace(/[\u200b\u2060]/g, '');
    expect(t).toContain('过世的日子填的是2025年11月1日，七个七都过了，年份对不对'); expect(t).toMatch(/头七 2025年11月7日/);
  });
  it('定稿后改了坐山，列表看得出（7）；四柱几对之间断得开（11）', () => {
    const f = finalize({ ...SS, items: ['chengfu'], fen: { shan: '子', jian: '' }, choices: { chengfu: { date: '2027-01-01' } }, death: '2026-12-30' } as never, () => null);
    expect(stageSay(f)).toBe('已定稿第 1 版'); expect(stageSay({ ...f, death: '2026-12-29' })).toBe('有改动，还没定稿');
    expect(siZhuClash('2026-12-30', '卯时')).not.toMatch(/相[冲刑]、/);
  });
});

describe('打印版面、婚礼前的床（y35f、y03m）', () => {
  it('婚床：冲婚礼那天的让开（y03m-5）；《剋择讲义》说有忌的不写「说到的古书都说可以」（y35f-2）', async () => {
    const z = { key: [0, 1, 0, 0], tier: '次吉', yes: ['玉匣记'], no: [], why: ['《剋择讲义》说纳采，不宜'] }, d = (date: string, zonghe: object) => ({ date, zonghe, cautions: [], reasons: [], ji: [], ganzhi: '甲子' });
    const a = d('2027-02-17', z), say = leadWhy(a as never, [a, d('2027-02-19', { ...z, key: [0, 0, 0, 0], no: ['董公'], why: [] })] as never);
    expect(say).not.toMatch(/2月17日说到的古书都说可以/); expect(say).toContain('除了《剋择讲义》，说到的古书都说可以');
  });
  it('婚嫁家用单：婚礼在「选日子」定了的，生肖跟着「我家」带进来（y03m-10）', async () => {
    const M = { ...newCommission('marriage', '2026-12', new Date('2026-12-30T10:05:00')), home: true };
    const p = await see(`#/pro?c=${M.id}`, { member: true, tag: 'C9婚', jia: { birth: '1999-03-10', nvBirth: '2000-04-20' }, ls: { [KEY]: [M], 'huangli.picked.v1': { jiaqu: '2027-05-15' } }, act: wait });
    expect(p.txt.replace(/[\u200b\u2060]/g, '')).toMatch(/已从「我家」带入/);
  });
});

it('免费版装修入伙：入宅已经定了、开工装不完的，当场说；安床从定好的入宅往后挑（y44f）', async () => {
  const Z = { ...base, id: '20261230-1001', type: 'zhuangxiu', home: true, office: '', from: '2026-12', months: 3, items: ['dongtu', 'banjia', 'anchuang'], choices: { banjia: { date: '2027-02-20' } } };
  const p = await see(`#/pro?c=${Z.id}`, { member: false, tag: 'C10免', ls: { [KEY]: [Z] }, act: wait }), t = p.txt.replace(/[\u200b\u2060]/g, '');
  expect(t).toMatch(/入宅已定2月20日，离1月\d+日只有 \d+ 天，装修多半来不及/);
  expect(t).not.toMatch(/排在「入宅[^」]*」（1月/);
});

describe('坐山（y09m）', () => {
  const QIAN = { shan: '乾', jian: '兼亥巳' };
  it('兼的那一边逢本月三煞照实说（1）；《永吉》写着犯煞的照抄、列入的写列入（1、10）；单子写「某山某向」（5）', () => {
    expect(jianYue(QIAN, '2027-06-22')).toBe('兼亥的那一边这个月正逢三煞（午月三煞在亥子丑）');
    expect([jianYue({ shan: '乾', jian: '兼戌辰' }, '2027-06-22'), jianYue(QIAN, '2027-03-15'), jianYue({ shan: '乾', jian: '正向' }, '2027-06-22'), jianYue(null, '2027-06-22')]).toEqual(['', '', '', '']);
    const s = shanAnswer('乾', '兼亥巳', ['2027-03', '2027-06']);
    expect(yongjiSay(s, 'anzang', '2027-06-22')).toBe('《永吉通书》卷八乾山巽向兼亥巳：本月安葬写着「犯坐三煞凶」');
    expect(yongjiSay(s, 'anzang', Object.keys(s.days).find((d) => s.days[d].anzang)!)).toMatch(/吉日：列入$/);
    expect([shanXiang({ shan: '卯', jian: '' }), shanXiang({ shan: '乾', jian: '正向' })]).toEqual(['卯山酉向', '乾山巽向']);
  });
  it('只因兼向犯的才劝调兼向（4）；紫白写出星名（9）；时辰不拆成两列（6）', () => {
    const d = (veto: string[]) => [{ zonghe: { xz: { veto } } }];
    expect(tuneShan(d(['房子坐向（乾山）今年逢兼向三煞（兼亥巳：亥一侧落在今年三煞亥子丑）']))).toBe('调整兼向');
    expect(tuneShan(d(['房子坐向（子山）今年逢岁破（丙午年）']))).toBe('另立坐向');
    expect(plainXz('紫白到坐山（震宫）：本月平平，年紫白三碧煞气。《地理正义铅弹子砂水要诀》说生旺方最吉：同等的日子排在后面，等级不变')).toMatch(/^今年到.*紫白星是「三碧」/);
    const h = '午时（十一至十三点，中午）';
    expect(nobr(h).replace(/[^\u2060]/g, '')).toHaveLength(h.length - 1); expect(unitsOf([...`四日　${h}　农历`]).map((x) => x.join(''))).toContain(h);
  });
  it('核对单：兼的那一边犯了不写「月三煞没有犯」，《永吉》那句印上（1、10）', async () => {
    const Z = { ...base, id: '20261230-0901', type: 'zaozang', office: '某某堂', master: '某师傅', from: '2027-06', months: 1, items: ['anzang'], fen: QIAN, choices: { anzang: { date: '2027-06-22', hour: '午时（11–13 点）' } } } as unknown as Commission;
    const j = eventMonth('2027-06', 'anzang', undefined, zhuOfItemOf(Z, KE_TYPES.zaozang.items.find((x) => x.id === 'anzang')!)).days.find((x) => x.date === '2027-06-22')!;
    const f = finalize(Z, () => ({ ...j, ziliao: [yongjiSay(shanAnswer('乾', '兼亥巳', ['2027-06']), 'anzang', j.date)] }) as never);
    const p = await see(`#/pro?c=${Z.id}&print=master&v=1`, { member: true, tag: 'C11核', ls: { [KEY]: [f] }, act: wait }), t = p.txt.replace(/[\u200b\u2060]/g, '');
    expect(t).toMatch(/兼亥的那一边这个月正逢三煞（午月三煞在亥子丑），没有算进等级/); expect(t).toContain('本月安葬写着「犯坐三煞凶」');
    expect(t).not.toMatch(/、月三煞、[^。]*都没有犯/); expect(t).toMatch(/乾山巽向兼亥巳/);
  });
});

it('宝宝单子还按预产期、「我家」已记出生：顶上能一键重排，不写「已齐」（y12f-2）', async () => {
  const B = { ...base, id: '20261230-1201', type: 'baobao', home: true, office: '', from: '2027-01', months: 3, items: ['manyue'], choices: {}, zhuBirth: '2027-01-18', due: '2027-01-18', zhuName: '小宝' };
  let t = '';
  const p = await see(`#/pro?c=${B.id}`, { member: true, tag: 'C12宝', jia: { birth: '1996-08-14', nvBirth: '1998-03-25', kids: [{ name: '小宝', birth: '2026-12-26' }] }, ls: { [KEY]: [B] }, act: async (el: HTMLElement) => {
    await wait(el); t = flat(el); fireEvent.click([...el.querySelectorAll('button')].find((b) => flat(b) === '按出生日重排')!); await wait(el);
  } });
  expect(t).toContain('宝宝已在12月26日出生，这张单子还按预产期1月18日排'); expect(t).toContain('生日要改');
  const t2 = p.txt.replace(/[\u200b\u2060]/g, ''); expect(t2).toMatch(/满月（第\s30\s天）为2027年1月24日/); expect(t2).not.toContain('还按预产期');
});

it('「选日子」定的入宅在四月：单子从四月看起，不还从眼下的月份找（y17f-8）', async () => {
  const R = { ...newCommission('ruzhai', '2026-12', new Date('2026-12-30T10:05:00')), home: true };
  await see(`#/pro?c=${R.id}`, { member: false, tag: 'C13宅', ls: { [KEY]: [R], 'huangli.picked.v1': { banjia: '2027-04-17' } }, act: wait });
  const c = JSON.parse(localStorage.getItem(KEY)!)[0]; expect([c.from, c.choices.banjia.date]).toEqual(['2027-04', '2027-04-17']);
});

it('「我家」没选自己是哪一方：入宅单带入时说清先当谁算，不替人猜（y29f）', async () => {
  const R = { ...newCommission('ruzhai', '2026-12', new Date('2026-12-30T10:05:00')), home: true }, jia = { birth: '1996-08-14', nvBirth: '1998-03-25', engaged: true };
  const t = async (o: object, tag: string) => (await see(`#/pro?c=${R.id}`, { member: true, tag, jia: { ...jia, ...o } as never, ls: { [KEY]: [R] }, act: wait })).txt.replace(/[\u200b\u2060]/g, '');
  expect(await t({ yet: true }, 'C14未')).toContain('还没选你是哪一方，先把你当宅主'); expect(await t({ self: '女' }, 'C14女')).not.toContain('还没选你是哪一方');
});

describe('装修设计师那份（y53f）', () => {
  const Z = { ...base, type: 'zhuangxiu', office: '某某装修', master: '周工', client: '王先生', months: 2 };
  it('灶口朝哪边默认不印，勾了才印、写明是哪部书说的；没有这一项的旧定稿照原样（F）', async () => {
    const mk = (id: string, zao?: boolean) => { const c = { ...Z, id, from: '2027-03', items: ['anzao'], choices: { anzao: { date: '2027-03-11', ...(zao ? { zao } : {}) } } } as unknown as Commission; return finalize({ ...c, choices: { anzao: { ...c.choices.anzao, custom: true, note: '照旧例' } } }, () => null, new Date('2026-12-30T10:05:00')).finals[0]; };
    expect(mk('20261230-5301').items[0].zao).toBe(false); expect(mk('20261230-5302', true).items[0].zao).toBe(true); expect(zaoSay('2027-03-11')).toBe('《剋择讲义》：丁未年安灶，灶口朝南，灶背靠北');
    const c = { ...Z, id: '20261230-5303', from: '2027-03', items: ['anzao'], zhuBirth: '1983-06-12', choices: { anzao: { date: '2027-03-11' } } };
    const p = await see(`#/pro?c=${c.id}`, { member: true, tag: 'C53F', ls: { [KEY]: [c] }, act: wait }), t = p.txt.replace(/[\u200b\u2060]/g, '');
    expect(t).toContain('客户单上印一句「《剋择讲义》：丁未年安灶'); expect(t).toContain('只装燃气灶、电磁炉的，不必另挑日子');
  });
  it('早先定过稿、那时都印灶口的：勾还在，没动不算改过；单去掉这一句能出新版', () => {
    const c0 = { ...Z, id: '20261230-5307', from: '2027-03', items: ['anzao'], choices: { anzao: { date: '2027-03-11', custom: true, note: '照旧例' } } } as unknown as Commission, at = new Date('2026-12-30T10:05:00');
    const v1 = finalize(c0, () => null, at).finals[0], { zao: _z, ...it1 } = v1.items[0], old = { ...c0, finals: [{ ...v1, items: [it1] }] } as Commission;
    const again = (zao?: boolean) => { const c = { ...old, choices: { anzao: { ...old.choices.anzao, ...(zao === undefined ? {} : { zao }) } } }; return [sameFinal(finalize(c, () => null, at).finals[1], old.finals[0]), sameAsFinal(c, old.finals[0])]; };
    expect(zaoOn(old, old.choices.anzao)).toBe(true); expect(zaoOn(c0, c0.choices.anzao)).toBe(false);
    expect([again(), again(true), again(false)]).toEqual([[true, true], [true, true], [false, false]]);
  });
  it('没有好日子的月份：扣掉的几天说一声，整年的忌写明哪一年（y53f-M）', () => {
    const zhu = zhuOfItemOf({ ...newCommission('zaozang', '2027-02', new Date('2026-12-30T10:05:00')), shan: { shan: '酉', jian: '' } }, KE_TYPES.zaozang.items.find((x) => x.id === 'shuzao')!), feb = eventMonth('2027-02', 'anmen', undefined, zhu).days;
    const t = teaserOf('2027-02', 'anmen', undefined, undefined, zhu, undefined, false, '2026-12-30', undefined, 'now', undefined, undefined, new Set(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08'])) as { top: number; none?: string };
    expect(t.none).toMatch(/^除去不便办的 4 天，其余 24 天里/);
    const bad = feb.map((d) => ({ ...d, zonghe: { ...d.zonghe!, xz: { cls: '营造', veto: ['房子坐向（卯山）今年犯三煞（虚构）'], minor: [], good: [], notes: [] } } })) as never;
    expect(noneWhy(bad)).toMatch(/2026年、2027年犯了整年的忌/); expect(noneWhy(bad)).not.toContain('今年');
  });
  it('时辰冲家里人：当天真没别的时辰才叫换一天（y53f-J）', () => {
    const j = (few: string) => ({ cautions: [], few }), one = '午时（11–13 点）', two = '午时（11–13 点）、未时（13–15 点）';
    expect(onlyHours(j(one))).toBe('只有 11–13 点能用'); expect(onlyHours(j(two))).toBe('只有 11–15 点能用');
    expect([otherHour(j(one), '午'), otherHour(j(one), '巳'), otherHour(j(two), '午'), otherHour({ cautions: [] }, '午'), otherHour({ cautions: ['这件事的时段里没有能用的时辰'] }, '午')]).toEqual([false, true, true, true, false]);
  });
  it('4月4日只说清明假期，不说这天是清明（D）；土王用事露在外头、不说整段都忌就完（E）', async () => {
    const c = { ...Z, id: '20261230-5304', from: '2027-04', months: 1, items: ['anzao'], choices: {} };
    const t = (await see(`#/pro?c=${c.id}`, { member: true, tag: 'C53D', ls: { [KEY]: [c] }, act: wait })).txt.replace(/[\u200b\u2060]/g, '');
    expect(t).toMatch(/4月4日/); expect(t).not.toMatch(/4月4日[^月]{0,80}这天是清明（放假），是扫墓/);
    const k = { ...Z, id: '20261230-5305', from: '2027-01', months: 1, items: ['dongtu'], choices: {} };
    const t2 = (await see(`#/pro?c=${k.id}`, { member: true, tag: 'C53E', ls: { [KEY]: [k] }, act: wait })).txt.replace(/[\u200b\u2060]/g, '');
    expect(t2).toContain('在「土王用事」期间，古书忌动土：屋里装修照常');
  });
  it('免费头推的晚，前面更早的次吉也说（A）', async () => {
    const c = { ...Z, id: 'x', from: '2027-01', items: ['dongtu'] } as unknown as Commission, it0 = KE_TYPES.zhuangxiu.items.filter((x) => x.id === 'dongtu');
    const r = await freePlan(c, '2026-12-30', it0, ['2027-01', '2027-02', '2027-03'], async (_i, m) => ({ '2027-01': { date: '2027-01-14', tier: '次吉' }, '2027-02': { date: '2027-02-02', tier: '平' } })[m] ?? { date: '2027-03-06', tier: '上吉' });
    expect([r.dongtu.day?.date, r.dongtu.sooner?.date]).toEqual(['2027-03-06', '2027-01-14']);
  });
  it('朝东的大门，免费这边头一屏就说整年犯三煞、最早哪天（B）；已按朝向、女主人算的照实说（C、L）', async () => {
    const c = { ...Z, id: '20261230-5306', from: '2027-02', items: ['anmen'], shan: { shan: '酉', jian: '' }, nvBirth: '1990-06-12' };
    const t = (await see(`#/pro?c=${c.id}`, { member: false, tag: 'C53B', ls: { [KEY]: [c] }, act: async (el) => { for (let i = 0; i < 40 && !/最早要到/.test(el.textContent!); i++) { await settle(el); await new Promise((r) => setTimeout(r, 200)); } } })).txt.replace(/[\u200b\u2060]/g, '');
    expect(t).toContain('2027年犯了整年的忌'); expect(t).toMatch(/最早要到2028年2月/); expect(t).toContain('现在按大门朝东、女主人（属马）挑'); expect(t).not.toContain('已填：大门朝东');
  });
});
