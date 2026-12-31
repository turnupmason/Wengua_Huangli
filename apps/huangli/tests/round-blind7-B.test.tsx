// @vitest-environment jsdom
/** 盲审第七轮，选日子：存出来的图和页面同一个算法。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { see, setup, tap, tick, type Look } from './one-voice/kit';
import { prepOf } from '../src/domain/nextThing';
import { moreSay } from '../src/ui/PickSum';
import { cardBase, cardRows } from '../src/domain/pickCard';
import { bookTally } from '../src/domain/booksSay';
import { rankMonth } from '../src/domain/rank';
import { keepSaid, pickDefaults, saidOf } from '../src/services/pickArgs';

const tools: { sub: string; lines: string[]; qr: { url: string } }[] = [];
vi.mock('../src/ui/dianji/toolShare', async (orig) => ({ ...(await orig<object>()), shareCard: async (x: never) => void tools.push(x) }));
beforeAll(setup);
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); });

const FAMILY = { birth: '1996-08-14', nvBirth: '1998-03-25', shan: '子' };
const CASES: [string, string, Look, string][] = [
  ['订婚，两位都选了', 'e=dinghun&b=寅&g=申', {}, '已按新郎属猴、新娘属虎算'],
  ['订婚，只选了一位', 'e=dinghun&g=申', { ls: { 'huangli.couple': null } }, '已按新郎属猴算，新娘的还没选'],
  ['订婚，没选', 'e=dinghun', { ls: { 'huangli.couple': null } }, '还没按双方的生肖算'],
  ['搬家，填了我家', 'e=banjia', { jia: FAMILY as never }, '的情况算'],
  ['搬家，家里有孕妇', 'e=banjia', { jia: { ...FAMILY, pregnant: true, due: '2027-04-10' } as never }, '的情况算'],
  ['签约，有合伙人', 'e=qiyue', { jia: { ...FAMILY, partners: [{ name: '老周', year: 1986 }] } as never }, '算'],
  ['出行', 'e=chuxing', { jia: FAMILY as never }, '算'],
  ['理发', 'e=titou', {}, '还没按家里人的生肖算'],
];
it.each(CASES)('全年一览和翻到那个月时头一天一样：%s（y34f-1）', async (_n, q, o, whose) => {
  tools.length = 0;
  await see(`#/pick?${q}&m=2027-03`, { ...o, tag: `图${q}`, act: async (c) => { await tap(/全年一览，存成图片/)(c); for (let i = 0; i < 500 && !tools.length; i++) await tick(20); } });
  expect(tools[0].sub).toContain(whose);
  for (const m of [1, 3, 4, 9]) {
    const { face } = await see(`#/pick?${q}&m=2027-0${m}`, { ...o, tag: `页${q}` });
    const line = tools[0].lines.find((x) => x.startsWith(`${m}月`))!, [, day, tier] = /^(\d+月\d+日（周.）)(上吉|次吉|平)/.exec(line) ?? [];
    if (!day) { expect(line).toBe(`${m}月没有`); continue; }
    expect(face.find((x) => new RegExp(`${day} *${tier}`).test(x)) ?? face.join('\n').slice(0, 1500), line).toContain(day);
  }
}, 120000);

const flat = (s: string) => s.replace(/[\s\u200b\u2060]/g, '');
it('修坟的单子不提殡仪馆，要起骨的另看一天（y34f-4、16）', () => {
  const all = JSON.stringify(prepOf('修坟改葬', 'gaizang'));
  expect(all).not.toContain('殡仪馆'); expect(all).toContain('起骨那天另看');
  expect(JSON.stringify(prepOf('安葬', 'anzang'))).toContain('殡仪馆');
});
it('修坟推荐卡：那天不宜起骨的，卡上就写（y34f-4）', async () => {
  const { txt } = await see('#/pick?e=gaizang&m=2027-01', { act: async () => { for (let i = 0; i < 50 && !document.querySelector('.pick-sum')?.textContent?.includes('起骨'); i++) await tick(20); } });
  expect(flat(txt)).toContain('只修坟的可以；迁坟要起骨的，起骨另挑一天');
}, 60000);
it('「也行」里等级不一样的分开写（y01f-13）', () => {
  const r = (date: string, tier: string) => ({ date, tier, day: `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日（周一）`, say: '' });
  expect(moreSay([r('2027-01-05', '次吉')], [r('2027-01-15', '平'), r('2027-04-02', '次吉')])).toBe('1月15日（平）、4月2日（次吉）也行，为什么');
});
it('搜过「走亲戚」，点进出远门、请客，抬头写那件事自己的名（y02f-2、3）', () => {
  expect(keepSaid('yanke', '走亲戚', '走亲戚').said).toBe(''); expect(saidOf('yanke')).toBe('');
  expect(keepSaid('qiyue', '买车', '买车').said).toBe('买车'); keepSaid('qiyue');
});
it('宝宝生日没填，当天那张卡不说能办、不给定（y34f-12）', async () => {
  const { txt } = await see('#/pick?e=titai&m=2026-12&d=2026-12-30', {});
  expect(flat(txt)).toContain('先填宝宝的生日，才知道从哪天起能办'); expect(flat(txt)).not.toContain('就定这天');
}, 60000);

it('没勾孕妇的，不拿「家有孕妇」当理由（y31m-1）', () => {
  const d = (date: string, tier: string, key: number[]) => ({ date, ganzhi: '乙卯', lunarLabel: '', level: '宜', ji: [], cautions: [], reasons: [], zonghe: { tier, key, why: [], yes: [], no: [] } }) as never;
  const r = rankMonth([d('2027-02-05', '上吉', [0, 5]), d('2027-02-27', '次吉', [0, 1])], false, { of: () => 1, jump: (x) => 2 * Number(x.date === '2027-02-05'), loss: '正逢过年' });
  expect(r.skipped).toBe('2月5日虽是「上吉」，但正逢过年，所以不排第一');
});
it('没点名、没列进名单的，不数成「没提」「说忌」（y04m-8、y42f-7）', () => {
  const r = (name: string, says: string, what = '', day?: string) => ({ name, says, what, ...(day ? { day } : {}) }) as never;
  expect(bookTally([r('《甲》', 'yes'), r('《乙》', 'no', '说这天忌「结婚」'), r('《丙》', 'no', '没把这天列进吉日，按不宜算'), r('《丁》', 'mute', '', '中吉'), r('《戊》', 'mute')])).toBe('5 部书里，1 部说宜、1 部说忌、1 部没把这天列进吉日、1 部没点名这件事、1 部没提');
});
it('婚嫁两天理由一样：并成一句，再说 21 日为什么排前（y40m-6）；读屏念的不写成「2027年和你相冲」（y20m-4）', async () => {
  let t = '', far: string[] = [];
  await see('#/pick?e=jiaqu&m=2027-05', { member: true, jia: { birth: '1995-08-20', nvBirth: '1997-03-12', engaged: true } as never, ls: { 'huangli.couple': { groom: '亥', bride: '丑' } }, act: async () => {
    for (let i = 0; i < 100 && !document.querySelector('.pick-sum')?.textContent?.includes('排在前面'); i++) await tick(20);
    t = document.querySelector('.pick-sum')?.textContent ?? ''; far = [...document.querySelectorAll('.alm-cell')].map((x) => x.getAttribute('aria-description') ?? '');
  } });
  expect(flat(t)).toContain('这天和新人很合，所以更好。5月21日旧书里的小讲究说不好的少一些，排在前面。');
  expect(far.some((x) => /^2027年，这天/.test(x))).toBe(true); expect(far.filter((x) => /^\d{4}年 ?和/.test(x))).toEqual([]);
}, 60000);
it('换成列表的，下回还是列表；选了 2026 年再选 6 月，不改成明年（y20m-6、y17f-10）', async () => {
  let ym = '';
  await see('#/pick?m=2026-12', { ls: { 'huangli.callist': 1 }, act: async (c) => {
    expect(c.querySelector('.alm-grid.as-list')).toBeTruthy();
    const pick = async (l: string, v: string) => { const s = c.querySelector<HTMLSelectElement>(`select[aria-label="${l}"]`)!; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await tick(60); };
    await pick('年', '2027'); await pick('年', '2026'); await pick('月', '6');
    ym = [...c.querySelectorAll<HTMLElement>('.alm-ymsel')].map((x) => x.dataset.l).join('');
  } });
  expect(ym).toBe('2026年6月');
}, 60000);
it('搜「出车」「跑车」「滴滴」进出行，都算出车（y25m-5）', () => {
  for (const q of ['出车', '跑车', '跑滴滴']) expect(keepSaid('chuxing', q).said).toBe('出车');
  expect(keepSaid('chuxing', '回老家').said).toBe(''); keepSaid('chuxing');
});
it('上面已有更早的好日子，不再叫「等不及的」；那天逢鬼月的写「想避开鬼月的」（y29f-2）', () => {
  const day = (date: string, tier: string, sj?: string) => ({ date, tier, ...(sj ? { sj } : {}) });
  const rows = (sj?: string) => cardRows({ top: 1, flat: 0, part: null, best: { ...day('2027-08-16', '次吉', sj), ties: 1 }, days: [], year: { top: 2, flat: 3, near: day('2027-11-05', '次吉'), wait: day('2027-09-17', '平') } } as never, { ...cardBase('kaiye', '2027-08-05'), today: '2027-08-05', month: '2027-08', weekend: () => false } as never).map((r) => `${r.pre ?? ''}${r.day.date}`);
  expect(rows('中元节（农历七月十五）').join()).toContain('想避开鬼月的：2027-09-17');
  expect([...rows('中元节（农历七月十五）'), ...rows()].join()).not.toContain('等不及的');
});
it('报到不叫人中午才去；面试最近那天就是上班日的只说一天（y55m-1、7）', async () => {
  vi.setSystemTime(new Date('2027-06-14T10:00:00+08:00'));
  const has = (w: string) => flat(document.body.textContent ?? '').includes(w), till = async (w: string) => { for (let i = 0; i < 150 && !has(w); i++) await tick(20); };
  let a = '', b = '';
  await see('#/pick?e=shangren&m=2027-07&d=2027-07-01', { member: true, act: async () => { await till('几点到听公司的'); a = flat(document.body.textContent ?? ''); } });
  expect(a).toContain('照常去报到；几点到听公司的，想讨个好时辰，早上7–9点出门'); expect(a).not.toContain('报到挑');
  await see('#/pick?e=kaoshi', { member: true, act: async (c) => { await tap(/^面试$/)(c); await tick(100); await tap(/能自己挑哪天的，点这里/)(c); await till('太远不用等'); b = flat(document.body.textContent ?? ''); } });
  expect(b).toContain('周一到周五里最近的好日子是6月25日（周五）'); expect(b).not.toContain('周末也能约的，最近的好日子是6月25日');
}, 90000);
it('同一天已定了别的事，推荐那行先说（y05f-9）；跳过的那个月说一声（y32f-13）', async () => {
  const card = async (hash: string, w: string, ls = {}) => { let t = ''; await see(hash, { member: true, ls, act: async () => { for (let i = 0; i < 200 && !flat(t).includes(w); i++) { await tick(20); t = document.querySelector('.pick-sum')?.textContent ?? ''; } } }); return flat(t); };
  expect(await card('#/pick?e=zhuqiang&m=2027-05', '这天你定了', { 'huangli.picked.v1': { zhujuan: '2027-05-09' } })).toContain('这天你定了建猪圈，看赶不赶得开');
  expect(await card('#/pick?e=dongtu&m=2027-01', '2月也没有')).toContain('2月也没有好日子，看2027年3月');
}, 90000);
it('入学：家里三个孩子、没选为谁办的，先给通用结论；选了才按那个孩子，不拿妈妈的出生年改等级（y26f-3）', () => {
  const kids = [{ name: '老大', birth: '2016-04-05' }, { name: '老二', birth: '2018-08-09' }], mum = { nvBirth: '1992-03-04', self: '女' }, day = '2026-12-30';
  localStorage.clear();
  expect([pickDefaults('ruxue', { ...mum, kids } as never, day).zhu, pickDefaults('ruxue', { ...mum, kids: kids.slice(0, 1) } as never, day).zhu?.gz]).toEqual([undefined, '丙申']);
  expect(pickDefaults('ruxue', mum as never, day).zhu?.gz).toBe('壬申'); // 没有孩子：自己拜师的，照旧按自己
});
it('满月那天不宜摆酒的，未满月那天的按钮领人去好日子（y02f-6）；大人生日没填的，不说「没有相冲」（E 转来）', async () => {
  const read = async (hash: string, w: string, jia: object, wait: string) => { let t = ''; await see(hash, { member: true, jia, act: async () => { for (let i = 0; i < 300 && !flat(t).includes(wait); i++) { await tick(20); t = document.querySelector('main')?.textContent ?? ''; } } }); return flat(t).includes(w); };
  expect(await read('#/pick?e=manyue&m=2026-12&d=2026-12-30', '看1月14日（上吉）', { birth: '1990-05-05', nvBirth: '1992-06-06', kids: [{ name: '小满', birth: '2026-12-08' }] }, '看1月14日（上吉）')).toBe(true);
  expect(await read('#/pick?e=banjia&m=2027-01&d=2027-01-23', '大人的生日没填，冲不冲不知道', { shan: '子' }, '冲不冲不知道')).toBe(true);
}, 90000);
