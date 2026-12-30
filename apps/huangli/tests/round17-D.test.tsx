/** 日课单六条（N40-5、8、10–14）：先后等级先比、上吉不折、过去的日子照原定保留、时辰栏和日子卡一句话、核对单写三娘煞。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { withHours, usableSay } from '../src/domain/proHours';
import { finalizeProblems, sinkTier, type Commission } from '../src/domain/pro';
import { hourBads } from '../src/domain/hourSay';
import type { AlmanacJudgedData, ZiliaoHour } from '../src/domain/almanacShared';
import { linesOf, see, settle, setup, tap, type Page } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
const at = (d: string) => vi.setSystemTime(new Date(`${d}T12:15:00+08:00`));
const KEY = 'huangli.pro.v1';
const base = { createdAt: '2026-12-23T03:00:04.196Z', office: '某某堂', master: '某师傅', client: '甲先生（虚构）', couple: null, print: { client: true, couple: true }, months: 2, finals: [], choices: {} };
const KD = { ...base, id: '20261223-0001', type: 'kaidian', from: '2027-03', items: ['qiyue', 'dongtu', 'anmen', 'banjia', 'kaiye'], shan: { shan: '子', jian: '' }, zhuBirth: '1983-05-10', gongqi: 30 /* 没答的按两个月排（盲审五），这里比的是先后，照一个月 */ };
const AZ = { ...base, id: '20270101-0002', type: 'zaozang', from: '2027-01', items: ['anzang'], choices: { anzang: { date: '2027-01-18' } }, fen: { shan: '酉', jian: '' }, wangRole: '亡者' };
const HL = { ...base, id: '20261225-0003', type: 'marriage', couple: { bride: '巳', groom: '酉', groomGz: '', brideGz: '' }, from: '2027-01', months: 6, items: ['nacai', 'anchuang', 'jiaqu'], choices: { nacai: { date: '2027-01-14' }, anchuang: { date: '2027-01-23' }, jiaqu: { date: '2027-02-21', hour: '午时（11–13 点，中午，宜取 11–12 点）', hourFrom: 'pick' } } };
let saved = '';
const open = (c: object, tag: string, act?: (el: HTMLElement) => Promise<void> | void) => see(`#/pro?c=${(c as { id: string }).id}`, { member: true, tag, ls: { [KEY]: [c] }, act: async (el) => { await act?.(el); await settle(el); saved = localStorage.getItem(KEY) ?? ''; } });
const kept = () => (JSON.parse(saved) as Commission[])[0];
const item = (p: Page, id: string) => p.el.querySelector(`#pro-item-${id}`)!;
const cards = (p: Page, id: string) => [...item(p, id).querySelectorAll('.pro-cands > li')].map((x) => x.textContent!);
const count = (p: Page, id: string) => item(p, id).querySelector('.pro-count')!.textContent!;
const topOf = (p: Page, id: string) => item(p, id).querySelector('.alm-rank-row.is-best')!.textContent!;
const day = (s: string) => /(\d+月\d+日)/.exec(s)![1];
/** 定稿：有要核对的先勾。 */
const fix = async (el: HTMLElement) => {
  await settle(el);
  const b = el.querySelector<HTMLInputElement>('.pro-sure input');
  if (b && !b.checked) fireEvent.click(b);
  await tap(/^定稿$|^改动后定稿/)(el);
  await settle(el);
};
const Q = { qiyue: { date: '2027-03-01' } }, D = { ...Q, dongtu: { date: '2027-03-06' } };

describe('开店单：前面几件定没定，先后一个样', () => {
  beforeEach(() => at('2026-12-23'));
  it('拜神入伙（N40-10）：上吉 4月17日排第一，月忌的 4月29日不越过它；不说「另有讲究」', async () => {
    for (const [tag, choices] of [['没定', {}], ['定签约', Q], ['定装修', D]] as const) {
      const p = await open({ ...KD, choices }, `入伙${tag}`);
      expect(day(topOf(p, 'banjia')), tag).toBe('4月17日');
      expect(topOf(p, 'banjia'), tag).toContain('候选里最好');
      expect(day(cards(p, 'banjia')[0]), tag).toBe('4月17日');
      expect(count(p, 'banjia'), tag).toContain('好的在前');
      expect(p.txt, tag).not.toContain('另有讲究');
    }
  });
  it('开业开张（N40-5）：清明 4月5日是唯一的上吉，定没定都排第一、都只写可考虑、提醒是扫墓的日子', async () => {
    for (const [tag, choices] of [['没定', {}], ['定签约', Q], ['定装修', D]] as const) {
      const p = await open({ ...KD, choices }, `入伙${tag}`);
      expect(day(topOf(p, 'kaiye')), tag).toBe('4月5日');
      expect(topOf(p, 'kaiye'), tag).toMatch(/可考虑.*清明.*扫墓/s);
      expect(day(cards(p, 'kaiye')[0]), tag).toBe('4月5日');
    }
  });
  it('装修开工（N40-11）：定了签约还是好的在前，写明最近的是哪天；上吉一天都不折', async () => {
    const p = await open({ ...KD, choices: Q }, '入伙定签约');
    expect(day(topOf(p, 'dongtu'))).toBe('3月6日');
    expect(item(p, 'dongtu').textContent).toContain('从「签约交易」（3月1日）之后挑，好的在前（最近的一天是3月4日，「次吉」）');
  });
  it('签约（第一件，D-0036 第 8 条照旧近的在前）：上吉不折起来，点出是哪天、为什么近的在前', async () => {
    const p = await open(KD, '入伙没定');
    expect(count(p, 'qiyue')).toMatch(/近的在前[^。]*往后放。(?:[^。]*。)?3月29日是「上吉」，等得起的可以选它/);
    expect(cards(p, 'qiyue').some((x) => /^上吉 ?2027年3月29日/.test(x))).toBe(true); // 第三十三批：等级章放日期前面
    expect(item(p, 'qiyue').textContent).toContain('后面几件要跟着它往后排，所以从最近的好日子排起');
    const all = await open(KD, '签约全列', async (el) => { await tap(/^看剩下的/)(el); });
    const top = (q: Page) => cards(q, 'qiyue').filter((x) => x.startsWith('上吉')).length;
    expect(top(all)).toBeGreaterThan(0);
    expect(top(p)).toBe(top(all));
  });
});

it('同级让位时次吉不越过前面的上吉（N40-10）', () => {
  const T = ['上吉', '次吉'];
  const xs = [{ d: 1, t: '次吉', late: true }, { d: 2, t: '上吉' }, { d: 3, t: '次吉' }];
  const run = (same?: (e: (typeof xs)[0], d: (typeof xs)[0]) => boolean) => sinkTier(xs, (x) => x.t, (x) => !!x.late, (x) => !!x.late, true, same).map((x) => x.d);
  expect(run((e, d) => T.indexOf(e.t) <= T.indexOf(d.t))).toEqual([2, 1, 3]);
  expect(run()).toEqual([3, 1, 2]);
});

describe('已经过去的一件（N40-12）', () => {
  it('只改馆号也能定第 2 版；过去的标「已过」、照上一版快照，不要意见、不印意见', async () => {
    at('2026-12-25');
    await open(HL, '婚嫁初定', fix);
    const v1 = kept();
    expect(v1.finals).toHaveLength(1);
    at('2027-01-22');
    const p = await open({ ...v1, office: '某某堂二店' }, '婚嫁改馆号');
    expect(item(p, 'nacai').textContent).toMatch(/2027年1月14日（周四）.*已过 改一下$/); // 定过稿的收成一行
    expect(p.txt).not.toMatch(/不在候选里，算自定|须写明意见/);
    expect(kept().choices.nacai).toEqual(v1.choices.nacai);
    await open({ ...v1, office: '某某堂二店' }, '婚嫁再定', fix);
    const v2 = kept().finals[1];
    expect(v2.office).toBe('某某堂二店');
    const nacai = (v: typeof v2) => v.items.find((x) => x.itemId === 'nacai')!;
    expect(nacai(v2)).toEqual(nacai(v1.finals[0]));
  });
  it('以前误标成自定、逼着写了意见的，按上一版还原，意见不印', async () => {
    at('2026-12-25');
    await open(HL, '婚嫁初定二', fix);
    const v1 = kept();
    at('2027-01-22');
    const bad = { ...v1, office: '某某堂二店', choices: { ...v1.choices, nacai: { ...v1.choices.nacai, custom: true, fell: true, note: '照原定' } } };
    await open(bad, '婚嫁还原', fix);
    expect(kept().finals[1].items.find((x) => x.itemId === 'nacai')).toMatchObject({ dateSource: '规则候选', note: '' });
    const print = await see(`#/pro?c=${HL.id}&print=client&v=2`, { member: true, tag: '婚嫁客户单', ls: { [KEY]: saved } });
    expect(print.txt).toContain('1月14日');
    expect(print.txt).not.toContain('照原定');
  });
  it('还没到的日子因资料改了不在候选里，照旧要意见；师傅自己填的过去日子也照旧', () => {
    const c = (ch: object) => ({ ...AZ, choices: { anzang: ch } }) as unknown as Commission;
    expect(finalizeProblems(c({ date: '2027-01-18', custom: true, fell: true }), '2027-01-10').join()).toContain('须写明意见');
    expect(finalizeProblems(c({ date: '2027-01-18', custom: true }), '2027-01-22').join()).toContain('须写明意见');
    expect(finalizeProblems(c({ date: '2027-01-18', custom: true, fell: true }), '2027-01-22')).toEqual([]);
  });
});

describe('安葬 1月18日坐酉山（N40-13）', () => {
  it('日子卡、时辰栏、核对单同一句；能用的两个直接列出来，凌晨夜里的另收', async () => {
    at('2027-01-01');
    const p = await open(AZ, '安葬', async (el) => { await fix(el); await tap(/^改一下$/)(el); await tap(/^换一天$/)(el); });
    const only = '白天只有 11–13 点、17–19 点能用';
    expect(cards(p, 'anzang').find((x) => x.includes('2027年1月18日'))).toContain(only);
    const h = item(p, 'anzang').querySelector('.pro-hours')!;
    expect(linesOf(h)[0]).toContain('上午 7–11 点没有吉时，午后有 11–13 点'); // 上午没有、午后有的照实说（盲审五 w51m-1）；酉时另列在下面
    expect(h.textContent).not.toMatch(/没有好时辰|这天没有合适的时辰/);
    expect([...h.querySelectorAll(':scope > ul button')].map((x) => x.textContent![0])).toEqual(['午', '酉']);
    expect(kept().finals[0].items[0].dayHours).toContain(only);
    const m = await see(`#/pro?c=${AZ.id}&print=master&v=1`, { member: true, tag: '安葬核对单', ls: { [KEY]: saved } });
    expect(m.txt.replace(/\n/g, '')).toContain(only);
  });
  it('卡和时辰栏从同一份「能用的时辰」来', () => {
    const hs = [['卯', '凶'], ['辰', '凶'], ['巳', '凶'], ['午', '大吉'], ['酉', '吉'], ['亥', '次吉']].map(([zhi, verdict]) => ({ zhi, verdict, range: '', good: [], bad: [] }) as unknown as ZiliaoHour);
    const d = withHours({ date: '2027-01-18', level: '吉', cautions: [], ji: [], reasons: [] } as unknown as AlmanacJudgedData, hs, 'anzang') as { few?: string };
    expect(d.few).toMatch(/^午时.*、酉时/);
    expect(usableSay(hs, [], 'anzang')).toMatch(/只有 11–13 点、17–19 点能用$/);
    expect(usableSay([{ ...hs[1], verdict: '吉' }, ...hs.slice(3)], [], 'anzang')).toBe('');
  });
});

it('核对单写三娘煞（N40-14）：客户单上方叫人看核对单，核对单上就要有', async () => {
  at('2026-12-25');
  const sn = { ...HL, id: '20261225-0004', items: ['nacai', 'jiaqu'], choices: { nacai: { date: '2027-01-14' }, jiaqu: { date: '2027-02-08', custom: true, note: '虚构：家里定的' } } };
  await open(sn, '三娘煞', fix);
  const has = kept().finals[0].items.map((x) => [x.itemId, /初三|初七|十三|十八|廿二|廿七/.test(x.judged!.lunarLabel)]);
  expect(has).toContainEqual(['jiaqu', true]);
  const look = (kind: string) => see(`#/pro?c=${sn.id}&print=${kind}&v=1`, { member: true, tag: `三娘煞${kind}`, ls: { [KEY]: saved } });
  expect((await look('client')).txt).toContain('逢三娘煞');
  expect((await look('master')).txt).toMatch(/三娘煞/);
});

it('孤辰、寡宿怎么算的写在同一处（N40-8）：选日子和日课单同一句', async () => {
  expect(hourBads({ zhi: '巳', bad: ['孤辰：婚嫁忌（《臞仙》《鳌头》）'] })).toBe('逢孤辰（婚嫁忌：未日「开」在巳，《臞仙肘后神枢》《鳌头通书》）');
  expect(hourBads({ zhi: '亥', bad: ['寡宿：婚嫁忌（《臞仙》《鳌头》）'] })).toBe('逢寡宿（婚嫁忌：未日「定」在亥，《臞仙肘后神枢》《鳌头通书》）');
  at('2026-12-25');
  const say = /逢孤辰（婚嫁忌：未日「开」在巳，[^）]*）/;
  const pick = await see('#/pick?e=jiaqu&m=2027-02&d=2027-02-21', { member: true, tag: '孤辰选日子', ls: { 'huangli.couple': { bride: '巳', groom: '酉' } } });
  const pro = await open(HL, '孤辰日课单');
  expect(pro.txt).toMatch(say);
  expect(say.exec(pick.txt)?.[0]).toBe(say.exec(pro.txt)![0]);
});
