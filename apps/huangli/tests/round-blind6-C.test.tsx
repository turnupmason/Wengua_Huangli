/** 盲审第六轮日课单一区改过的几处（x04f、x05m、x07m、x08m、x35m）。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { eventMonth } from '../server/almanac';
import { tierOf, zhuKey, type Couple, type EventId } from '../src/domain/almanacShared';
import { candBound, candCap, coupleOf, finalize, isBlank, loadCommissions, newCommission, jianSha, KE_TYPES, nayinNote, noHourBuyi, notGanzhi, orderClash, proXz, xzGoodTail, yearXzLine, zhuOfItemOf, type Commission } from '../src/domain/pro';
import { sheetWords } from '../src/domain/sheetWords';
import { homeSay } from '../src/domain/homeSay';
import { homeNow } from '../src/services/digest';
import { lineOf } from '../src/services/homeLine';
import { pickArgs } from '../src/services/pickArgs';
import { toldOfSheet } from '../src/ui/ProView';
import { see, settle, setup, type Page } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
beforeEach(() => vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')));
const KEY = 'huangli.pro.v1';
const base = { createdAt: '2026-12-30T02:05:00.000Z', office: '某某堂', master: '某师傅', client: '', couple: null, print: { client: true, couple: true }, months: 2, finals: [], choices: {} };
const KD = { ...base, id: '20261230-0701', type: 'kaidian', home: true, from: '2026-12', items: ['qiyue', 'banjia', 'kaiye'], family: [{ name: '老钱', gz: '庚申', rel: '合伙人' }], shan: { shan: '子', jian: '' }, zhuBirth: '1975-06-12' };
const RZ = { ...base, id: '20261230-0801', type: 'ruzhai', from: '2027-01', months: 6, items: ['banjia', 'anchuang'], zhuBirth: '1980-04-15', nvBirth: '1983-06-20' };
const open = (c: object, tag: string, act?: (el: HTMLElement) => Promise<void> | void, q = '', member = true) => see(`#/pro?c=${(c as { id: string }).id}${q}`, { member, tag, ls: { [KEY]: [c] }, act: async (el) => { await act?.(el); await settle(el); } });
const item = (p: Page | HTMLElement, id: string) => ('el' in p ? p.el : p).querySelector<HTMLElement>(`#pro-item-${id}`)!;
const click = async (el: HTMLElement, root: HTMLElement, re: RegExp) => { fireEvent.click([...root.querySelectorAll('button')].find((b) => re.test(b.textContent!))!); await settle(el); };

it('自定的日子不交节就不说「这天交节」（x07m-2）', async () => {
  const t = item(await open({ ...KD, choices: { banjia: { date: '2027-01-23', custom: true } } }, 'C自定入伙', async (el) => { await settle(el); await click(el, item(el, 'banjia'), /改一下/); }), 'banjia').textContent!;
  expect(t).toMatch(/这天冲[^。]*老钱/);
  expect(t).not.toContain('这天交节');
  expect(t).toMatch(/能用的时辰不在平常办事的时段|没有能用的时辰/);
});

it('只勾起房的叫「建房日课单」，勾了安葬才说建房安葬（x05m-10）', async () => {
  const c = { ...base, id: '20261230-0510', type: 'zaozang', home: true, office: '', from: '2027-01', items: ['shuzao'] };
  expect((await open(c, 'C建房')).el.querySelector('h2')!.textContent).toBe('新的建房日课单');
  expect((await open({ ...c, id: '20261230-0511', items: ['shuzao', 'anzang'] }, 'C建房安葬')).el.querySelector('h2')!.textContent).toBe('新的建房安葬日课单');
});

it('「年克山家」一个叫法；没有能用的时辰，说的就是判等级看的那一段（x05m-8、x07m-15）', () => {
  expect(yearXzLine(['房子坐向（巽山）今年逢年克山家（丁未年）'], '房子')).toMatch(/年克山家/);
  const j = { level: '忌', zonghe: { tier: '平', yes: [], no: ['玉匣记'], why: ['这件事的时段里没有能用的时辰，最多算「平」'] } } as never;
  expect(noHourBuyi(j, 'kaiye')).toMatch(/^7–19 点没有/); expect(noHourBuyi(j, 'banjia')).toMatch(/^7–21 点没有/);
});

it('发出去的话不写「下周一」，过几天再转也对（x07m-17）', () => {
  const i = (itemId: string, label: string, date: string) => ({ itemId, label, date, hour: '巳时（9–11 点，上午）' }) as never;
  expect(sheetWords('kaidian', { client: '', items: [i('qiyue', '签约', '2026-12-31'), i('banjia', '入伙', '2027-01-04'), i('kaiye', '开业', '2027-01-29')] }, '2026-12-30')).toBe('2026年12月31日（周四）上午 9–11 点签约，2027年1月4日（周一）上午 9–11 点入伙，1月29日（周五）上午 9–11 点开业，日子和时辰都在单子上，东西提前备好。');
});

it('入宅比安床先：不说「按理入宅要在安床之前」（x08m-5）', () => {
  expect(orderClash('ruzhai', 'banjia', '2027-05-15', (id: string) => (id === 'anchuang' ? '2027-04-17' : undefined)).join()).toMatch(/前几天先安好床也行/);
});

describe('入宅单子的排期（x08m）', () => {
  it('安床定在前头，入宅少列的几天当场说，点得过去改（1）；比较先给结论、只有一个收起（22、x33m-M4）', async () => {
    const p = await open({ ...RZ, choices: { anchuang: { date: '2027-04-17' } } }, 'C换一天', async (el) => {
      await settle(el);
      for (const k of [0, 1]) await click(el, item(el, 'banjia').querySelectorAll<HTMLElement>('.pro-cands > li')[k], /^比较|^和.*比$/);
    });
    const el = item(p, 'banjia');
    expect(el.querySelector('.pro-count')!.textContent).toMatch(/还有 \d+ 天晚于.*安床/);
    expect([...el.querySelectorAll('button')].some((b) => b.textContent === '去改安床的日子 ›')).toBe(true);
    expect(el.querySelector('.pro-cmp-say')!.textContent).toMatch(/更好：「..」对「..?」。$|两天都是「/);
    expect([...el.querySelectorAll('button')].filter((b) => b.textContent === '收起比较')).toHaveLength(1);
  });
  it('资料改过后落下来的日子不叫「师傅自定」（6）', async () => {
    const bad = eventMonth('2027-05', 'banjia', undefined, zhuOfItemOf(RZ as never, KE_TYPES.ruzhai.items.find((x) => x.id === 'banjia')!)).days.find((d) => tierOf(d as never) === '凶')!.date;
    const p = await open({ ...RZ, choices: { banjia: { date: bad, custom: true, fell: true } } }, 'C落选');
    expect(item(p, 'banjia').textContent).toContain('原来定的');
    expect(item(p, 'banjia').textContent).not.toContain('师傅自定');
  });
});

it('旧版的单子写明是旧版，点得到最新那版；重印照旧版的日子（x08m-3）', async () => {
  const pick = (date: string) => ({ ...RZ, items: ['anchuang'], choices: { anchuang: { date, custom: true, note: '虚构' } } }) as unknown as Commission;
  const c0 = pick('2027-04-17');
  const judged = (_: string, d: string) => (eventMonth(d.slice(0, 7), 'anchuang').days.find((x) => x.date === d) ?? null) as never;
  const c1 = finalize(c0, judged), c = finalize({ ...c1, choices: pick('2027-04-20').choices }, judged);
  const old = await open(c, 'C旧版', undefined, '&print=client&v=1');
  expect(old.txt).toMatch(/这是第 1 版，已经改过了，最新的是第 2 版/);
  expect(old.txt).toContain('看第 2 版'); expect(old.txt).toContain('发第 1 版给客户');
  expect(old.el.querySelector('.print-sheet')!.textContent).toContain('4月17日');
  expect(old.el.querySelector('.print-sheet')!.textContent).not.toContain('已经改过');
  expect((await open(c, 'C新版', undefined, '&print=client&v=2')).txt).not.toContain('已经改过了');
});

describe('点到选日子，两处按同一份资料判（x39f-1）', () => {
  const B = { ...base, home: true, office: '', master: '', from: '2027-01' };
  const sheets = {
    宝宝: { ...B, type: 'baobao', items: ['manyue', 'titai', 'bairi'], zhuBirth: '2026-12-20' },
    婚嫁: { ...B, type: 'marriage', items: ['nacai', 'anchuang', 'jiaqu'], couple: { bride: '巳', groom: '酉', groomGz: '癸酉', brideGz: '己巳', noWengGu: true } },
    入宅: { ...B, type: 'ruzhai', items: ['banjia', 'anchuang'], zhuBirth: '1980-04-15', nvBirth: '1983-06-20', nvLead: true, shan: { shan: '子', jian: '' } },
    开店: { ...B, type: 'kaidian', items: ['qiyue', 'kaiye'], zhuBirth: '1975-06-12', shan: { shan: '子', jian: '' } },
    丧事: { ...B, type: 'sangshi', items: ['chubin', 'anzang'], wangBirth: '1955-06-20', fen: { shan: '卯', jian: '' } },
    主祭: { ...B, type: 'sangshi', items: ['anzang'], wangBirth: '1980-06-20', wangRole: '主祭', fen: { shan: '卯', jian: '' } },
  } as unknown as Record<string, Commission>;
  for (const [name, c] of Object.entries(sheets)) it(`${name}：带去的人、朝向和单子上一样，不看这台手机自己的「我家」`, () => {
    const couple = coupleOf(c.couple);
    for (const it0 of KE_TYPES[c.type].items.filter((x) => c.items.includes(x.id) && x.ruleEvent)) {
      const zhu = zhuOfItemOf(c, it0), t = toldOfSheet(c, it0, couple, zhu), ev = it0.ruleEvent as EventId;
      expect(zhuKey(t.by!.zhu), it0.id).toBe(zhuKey(zhu));
      // 选日子拿带去的「我家」自己算，也是同一份：页面上写的是谁、按谁算，不会和等级对不上
      const own = pickArgs({ event: ev, jia: t.jia, today: '2026-12-30', bride: couple?.bride ?? '', groom: couple?.groom ?? '', noWengGu: couple?.noWengGu, placeShan: t.jia.places?.[0].shan, whoSel: null, fen: t.fen, wangBirth: t.wang });
      if (ev === 'jiaqu') expect(own.couple).toMatchObject(couple as Couple); else expect(zhuKey(own.zhu), it0.id).toBe(zhuKey(zhu));
    }
  });
  it('免费版点宝宝满月酒那天：选日子不再问宝宝哪天出生，等级和单子一样，手机里自己的资料不动', async () => {
    const c = { ...sheets.宝宝, id: '20261230-3901' }, mine = JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-02-20' }] });
    const p = await see(`#/pro?c=${c.id}`, { member: false, tag: 'C宝宝', ls: { [KEY]: [c], 'huangli.jia.v2': JSON.parse(mine) }, act: async (el) => {
      await settle(el);
      const free = item(el, 'manyue').querySelector('.pro-free')!, a = free.querySelector<HTMLAnchorElement>('a.pro-later')!;
      expect(a.textContent).toBe('看这天的黄历 ›'); expect(a.getAttribute('href')).toContain('tf=pro'); expect(a.getAttribute('href')).not.toContain('2026-12-20');
      seen = [/(\d+月\d+日)/.exec(free.textContent!)![1], free.querySelector('.seal')!.textContent!];
      fireEvent.click(a); window.location.hash = a.getAttribute('href')!.slice(1); await settle(el);
    } });
    expect(p.txt).not.toContain('宝宝哪天出生');
    expect(p.txt).toContain('按你刚在「日课单」填的算');
    expect(p.txt).toMatch(new RegExp(`${seen[0]}[^。]{0,12}${seen[1]}`));
    expect(localStorage.getItem('huangli.jia.v2')).toBe(mine);
  });
  let seen: string[] = [];
});

describe('择日师那份（x09m）', () => {
  const ZZ = { ...base, id: '20261230-0901', type: 'zaozang', from: '2027-03', months: 6, items: ['shuzao'], shan: { shan: '酉', jian: '' } };
  const txt = (el: Element) => item(el as HTMLElement, 'shuzao').textContent!.replace(/[\u200b\u2060]/g, '');
  it('坐酉山 0 天：最早说到「平」那天（和哪年哪月动工一样），再说更好的；换年后不犯就直说', async () => {
    const p = await open(ZZ, 'C酉山', async (el) => { for (let i = 0; i < 40 && !/最早要到/.test(txt(el)); i++) await settle(el); });
    expect(txt(p.el)).toMatch(/最早要到2028年2月16日（周三；?）?（?「平」/);
    expect(txt(p.el)).toContain('更好的要等到2028年4月14日');
    expect(txt(p.el)).toContain('过了立春（2028年2月4日）就不犯');
    expect(txt(p.el)).not.toContain('换年后仍有讲究');
  });
  it('换了坐山，自己翻到后面月份的那一项跟回上面的月份', async () => {
    const p = await open({ ...ZZ, id: '20261230-0902', choices: { shuzao: { from: '2028-02' } } }, 'C跟回', async (el) => {
      expect(txt(el)).toContain('只这一项改了月份');
      fireEvent.change(el.querySelector('#pro-house')!, { target: { value: '子' } }); await settle(el);
    });
    expect(txt(p.el)).toContain('2027年3月起'); expect(txt(p.el)).not.toContain('只这一项改了月份');
  });
  it('五黄、暗建也算整年的讲究；和朝向怎么合写出来', () => {
    expect(yearXzLine(['年家暗建到坐山（艮山，艮宫）'], '房子')).toContain('整年的讲究（暗建）');
    expect(yearXzLine(['房子坐向（子山）今年逢年克山家（丁未年）', '年家五黄到坐山（子山，坎宫）'], '房子')).toContain('年克山家、五黄');
    expect(proXz('当日申日与房子坐向（子山）三合', { type: 'zaozang', shan: '子' })).toMatch(/相合（三合）$/);
  });
  it('只和朝向合、和宅主没有相合的：说明为什么没有升等', () => {
    const day = (gz?: string) => eventMonth('2028-05', 'xiuzao', undefined, { shan: '子', ...(gz ? { gz } : {}) }).days.find((d) => d.date === '2028-05-03')!;
    expect(tierOf(day())).toBe('次吉'); expect(tierOf(day('庚戌'))).toBe('平');
    expect(xzGoodTail(day())).toBe('，所以更好'); expect(xzGoodTail(day('庚戌'))).toContain('和生年没有相合，所以没有升等');
  });
  it('原书印错的干支、纳音只加注，说到兼向的跟着写', () => {
    expect(notGanzhi('丁丑 癸丑 丑亥 辛亥')).toEqual(['丑亥']); expect(notGanzhi('癸酉 己酉吉 冲山')).toEqual([]);
    expect(nayinNote(['辛丑土 癸巳水 辛酉水 癸巳水，取亥卯未木局'])).toBe('「辛酉水」（纳音应为木）和六十甲子纳音对不上，这里照书录，没有改。');
    expect(nayinNote(['丙申火'])).toBe('');
    expect(jianSha(['流财', '亥利', '戌坐煞'], '兼戌辰')).toBe('戌坐煞'); expect(jianSha(['戊巳', '流财'], '兼巳亥')).toBe('');
  });
});

describe('选日子带来的那天、宝宝的家里人、槟榔杀（x43f、x12m、x47m）', () => {
  const HM = { ...base, id: '20261230-4301', type: 'ruzhai', home: true, office: '', from: '2026-12', items: ['banjia'], zhuBirth: '1968-03-12' };
  const flat = (el: Element) => el.textContent!.replace(/[\u200b\u2060]/g, '');
  it('免费：带来的那天对这家人算凶，写明并给「换一天」；在选日子换过，单子跟着换', async () => {
    const at = (d: string) => ({ choices: { banjia: { date: d } }, fromPick: { banjia: d } });
    const look = (d: string, picked: string, tag: string) => see(`#/pro?c=${HM.id}`, { member: false, tag, ls: { [KEY]: [{ ...HM, ...at(d) }], 'huangli.picked.v1': { banjia: [picked] } }, act: async (el) => { for (let i = 0; i < 6; i++) await settle(el); } });
    const p = item(await look('2027-01-23', '2027-01-23', 'C43凶'), 'banjia');
    expect(flat(p)).toMatch(/2027年1月23日（周六）按这张单子上的人算是「凶」：[^。]+，最好换一天。换一天 ›/);
    expect([...p.querySelectorAll('a')].find((a) => /换一天/.test(a.textContent!))!.getAttribute('href')).toContain('huan=2027-01-23');
    const q = item(await look('2027-01-23', '2027-02-26', 'C43换'), 'banjia');
    expect(flat(q)).toContain('已定 2027年2月26日'); expect(flat(q)).not.toContain('1月23日');
  });
  const BB = { ...base, id: '20261230-1201', type: 'baobao', from: '2027-03', items: ['manyue', 'titai'], zhuBirth: '2027-03-02', zhuName: '大宝、小宝', family: [{ name: '孩子妈妈', gz: '乙亥', rel: '孩子妈妈' }] };
  it('宝宝日课家用版：冲孩子妈妈在挑日子时就说；满月酒逢赤口不劝和剃胎头同一天', async () => {
    const t = flat((await open({ ...BB, home: true, office: '' }, 'C12家', async (el) => { for (let i = 0; i < 6; i++) await settle(el); })).el);
    expect(t).toContain("这天冲属猪的孩子妈妈");
    expect(t).toMatch(/这天满月酒也行（..?），只是逢赤口日，老讲究忌请客，介意的分开办/);
  });
  it('订婚头一天逢槟榔杀：不叫「最好」，指出同等的哪天不逢', async () => {
    const HL47 = { ...base, id: '20261230-4702', type: 'marriage', home: true, office: '', from: '2027-01', months: 6, items: ['nacai', 'jiaqu'], couple: { groom: '寅', bride: '巳' }, choices: { jiaqu: { date: '2027-02-21' } } };
    const o = await open(HL47, 'C46', async (el) => { for (let i = 0; i < 6; i++) await settle(el); });
    expect(flat(item(o, 'nacai'))).toMatch(/2月8日虽是「上吉」，但正逢[^，]*赤狗日/); expect(flat(item(o, 'nacai'))).not.toContain('等级最高，所以排第一'); // x46m-2
    const p = await open({ ...base, id: '20261230-4701', type: 'marriage', home: true, office: '', from: '2027-01', months: 3, items: ['nacai', 'jiaqu'], couple: { groom: '辰', bride: '午', groomGz: '戊辰', brideGz: '庚午' }, choices: { jiaqu: { date: '2027-02-21' } } }, 'C47', async (el) => { for (let i = 0; i < 6; i++) await settle(el); });
    const t = flat(item(p, 'nacai'));
    expect(t).toMatch(/可考虑：[^。]*1月14日/); expect(t).toMatch(/槟榔杀日：[^。]*讲究的另挑，可以选\d+月\d+日/); expect(t).not.toMatch(/候选里最好|最吉/);
  });
});

it('定在除夕的，「只是这天是除夕」不说两遍（x20m-10）', async () => {
  const p = await open({ ...RZ, id: '20261230-2001', home: true, office: '', choices: { anchuang: { date: '2027-02-05' } } }, 'C20', async (el) => { for (let i = 0; i < 6; i++) await settle(el); });
  const t = item(p, 'anchuang').textContent!.replace(/[\u200b\u2060]/g, '');
  expect(t).toContain('这天是除夕'); expect(t).not.toContain('这天是除夕、逢除夕');
});

it('出殡定在安葬不宜的一天：说出往前改到哪天，两件能同一天办（x51m-6）', async () => {
  const c = { ...base, id: '20261230-5101', type: 'sangshi', home: true, office: '', from: '2027-07', months: 2, items: ['chubin', 'anzang'], death: '2027-07-06', choices: { chubin: { date: '2027-07-11' } } };
  vi.setSystemTime(new Date('2027-07-07T10:05:00+08:00'));
  const t = item(await open(c, 'C51', async (el) => { for (let i = 0; i < 6; i++) await settle(el); }), 'anzang').textContent!.replace(/[\u200b\u2060]/g, '');
  expect(t).toMatch(/出殡定在7月11日，这天不宜安葬。/);
  expect(t).toMatch(/出殡改到7月10日，两件可以同一天办（逢寅日，在意的另挑）；往后同一天都能办的：8月3日/);
});

it('单子定了开业那天，选日子那边标明；从单子过去不摆自己家的资料（x07m-18、x39f）', async () => {
  const kept = { 'pro:20261230-0701': [{ name: '开业开张', date: '2027-01-29', shop: '老钱汽修', hash: '#/pro?c=20261230-0701' }] };
  const mine = { cur: 0, sets: [{ name: '我家', birth: '1990-02-20' }] };
  const wait = async (el: HTMLElement) => { for (let i = 0; i < 6; i++) await settle(el); };
  const p = await see('#/pick?e=kaiye&m=2027-01&d=2027-01-29', { member: true, tag: 'C07选', ls: { 'huangli.kept.v1': kept, [KEY]: [KD] }, act: wait });
  expect(p.txt).toMatch(/开业已定 2027年1月29日[^。]*，在日课单里|开业已定 1月29日[^。]*，在日课单里/);
  expect(p.txt).toContain('日课单里已定这天');
  const c = { ...RZ, home: true, office: '' };
  const q = await see(`#/pro?c=${c.id}`, { member: false, tag: 'C39选', ls: { [KEY]: [c], 'huangli.jia.v2': mine }, act: async (el) => {
    await wait(el);
    const a = item(el, 'banjia').querySelector<HTMLAnchorElement>('.pro-free a.pro-later')!;
    fireEvent.click(a); window.location.hash = a.getAttribute('href')!.slice(1); await wait(el);
  } });
  expect(q.txt).toMatch(/按你刚在「日课单」填的算（[^）]*属猴、[^）]*属猪）/);
  expect(q.el.querySelector('.alm-jia')).toBeNull();
});

const flat = (el: Element) => el.textContent!.replace(/[\u200b\u2060]/g, '');
describe('装修单停工改期、几张单子分得清（x53m）', () => {
  const ZX = { ...base, id: '20261230-5301', type: 'zhuangxiu', client: '李姐（虚构）', from: '2027-01', items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'], choices: { dongtu: { date: '2027-03-01', custom: true }, anmen: { date: '2027-02-23' }, anzao: { date: '2027-04-02' }, banjia: { date: '2027-04-17' }, anchuang: { date: '2027-04-17' } } };
  const at = () => loadCommissions().find((x) => x.id === ZX.id)!.choices;
  const wait = async (el: HTMLElement) => { for (let i = 0; i < 4; i++) await settle(el); };
  it('工期没填，写按几个月算，不露代码（1）', () => {
    const l = candBound(ZX as never, 'anmen', (id) => (ZX.choices as Record<string, { date?: string }>)[id]?.date)!.label;
    expect(l).toBe('装修后段（开工后约 30 天，工期没填按约 2 个月算，3月31日）');
  });
  it('开工往后挪：后面四件一次放开，能撤回（2）', async () => {
    const go = async (el: HTMLElement, re: RegExp) => click(el, el, re);
    const p = await open(ZX, 'C53', async (el) => {
      await wait(el);
      await go(el, /开工.*2027年3月1日|^装修开工/); await wait(el);
      expect(flat(item(el, 'dongtu'))).toContain('安门、安灶、入宅、安床还是原来的日子');
      await go(el, /放开后面 4 件/); await wait(el);
      expect(Object.entries(at()).filter(([, x]) => x.date).map(([k]) => k)).toEqual(['dongtu']);
      await go(el, /^撤回$/); await wait(el);
      expect(at().banjia.date).toBe('2027-04-17');
      await go(el, /放开后面 4 件/); await wait(el);
    });
    expect(flat(item(p, 'dongtu'))).toContain('的日子放开了，从上往下重新定');
  });
  it('安床先定了，入宅可以在它后面七天内（2）；挪后一件没用的不劝', () => {
    const d = (x: Record<string, string>) => (id: string) => x[id];
    expect(candCap(ZX as never, 'banjia', d({ anchuang: '2027-07-01' }))).toMatchObject({ date: '2027-07-08' });
    expect(orderClash('zhuangxiu', 'banjia', '2027-07-04', d({ anchuang: '2027-07-01' }))).toEqual([]);
  });
  it('只填了馆号的头一张，建第二张以后还在（4）', () => {
    const one = { ...newCommission('zhuangxiu', '2027-01', new Date('2026-12-30T02:05:00Z')), id: 'a', office: '某某装修', master: '某师傅' };
    const two = { ...newCommission('zhuangxiu', '2027-01', new Date('2026-12-30T02:09:00Z')), id: 'b', office: '某某装修', master: '某师傅' };
    localStorage.setItem(KEY, JSON.stringify([two, one]));
    expect([isBlank(one), isBlank(two)]).toEqual([false, true]);
  });
  it('两家同一天：头一行、那句话都说到（5）；没选时辰的不说「时辰看准」（12）', () => {
    const x = (name: string, hour?: string) => ({ key: name, name, date: '2027-01-14', sang: false, hash: '#/', guest: true as const, hour });
    expect(lineOf([x('客人：装修开工'), x('王老板：装修开工'), { ...x('李姐：入宅'), date: '2027-03-01' }] as never, '2027-01-14')).toMatchObject({ say: '今天两家客人装修开工', more: 1 });
    expect(homeSay({ days: [x('客人：装修开工'), x('王老板：安门')] } as never, '2027-01-14', '今天')!.s).toBe('今天是两家客人办事的日子，单子带上，时辰还没选');
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ 'pro:1': [{ name: '王老板：装修开工', date: '2027-01-14', hash: '#/pro?c=1', hour: '未时（13–15 点）' }] }));
    expect(homeSay(homeNow('2027-01-14'), '2027-01-14', '今天')!.s).toContain('时辰看准'); // 选好的时辰要传得到首页
    expect(homeSay({ days: [x('客人：装修开工', '未时'), x('王老板：安门')] } as never, '2027-01-14', '今天')!.s).toContain('有的还没选时辰');
  });
});
