/** 第十七轮乙组：30 天试用（N18、N36、r05～r08）提的几条，每条一个，照试用的人走的那几步。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { goodHours, leftSay } from '../src/domain/goodHours';
import { holidayShort } from '../src/domain/holidayTables';
import { fetchZiliao } from '../src/services/api';
import { hoursFor } from '../src/services/hours';
import { bestHour } from '../src/services/homePlan';
import { loadStore } from '../src/services/jia';
import { previewShareText } from '../src/domain/calendarShare';
import { jieLocalDay } from '../src/domain/almanacShared';
import { setup, see, store, tap, tick, type Look, type Page, type Who } from './one-voice/kit';

const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const N18 = { single: true, birth: '1996-05-20' } as Who, N36 = { single: true, birth: '1995-08-15' } as Who, R07 = { single: true, birth: '2001-06-10' } as Who;
beforeEach(async () => { await setup(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
/** 到那天那个钟点打开一页（一样的页不会记成同一页）。 */
const at = (when: string, hash: string, o: Look = {}): Promise<Page> => { vi.setSystemTime(new Date(when)); return see(hash, { ...o, tag: `${when}${o.tag ?? ''}` }); };
/** 定好的一件。 */
const picked = (ev: string, d: string, n?: string) => ({ 'huangli.picked.v1': { [ev]: d }, 'huangli.picked.info.v1': { [`${ev}|${d}`]: { a: '2026-12-22', ...(n ? { n } : {}) } } });
const ROAD = { 'huangli.last.v1': { e: 'chuxing', d: '2027-01-05' } };
/** 「标题」那一行起往后几行，连成一句。 */
const from = (p: Page, re: RegExp, n = 40) => { const i = p.lines.findIndex((x) => re.test(x)); return i < 0 ? '' : p.lines.slice(i, i + n).join(' / '); };

describe('出远门凶的那天（N18-A、N18-F、N18-B、N18-C、N18-D、N18-E）', () => {
  it('常看出远门的：首句、四格「出门」、时辰盘「出远门」都不单给避开的钟点；常跑车的照给，「出门」那格写缓一缓（r03h-2 改）', async () => {
    for (const d of ['2027-01-07', '2027-01-14']) for (const car of [true, false]) {
      const p = await at(`${d}T09:12`, '#/today', { jia: N18, ls: { ...ROAD, ...(car && { 'huangli.drive.v1': { on: true, wd: '1234567' } }) } }), w = `${d} ${car}`;
      if (car) expect(p.txt, w).toMatch(/出门 ?\n?缓一缓 ?\n?(避开 \d|定了的照走)/); // 不跑车的，那格只说平常出门
      if (car) { expect(p.txt, w).not.toMatch(/不算好走/); continue; }
      expect(p.txt, w).toMatch(/不宜出远门/);
      expect(p.txt, w).not.toMatch(/跑长途避开 \d/);
    }
  }, 240_000);
  it('这个月一天好的都没有：头一行先答这个月哪天比别的好些，照实写凶、给钟点；除夕不排第一', async () => {
    const p = await at('2027-01-05T09:07', '#/pick?e=chuxing', { jia: N18, ls: ROAD });
    const t = p.lines.join(' / ');
    expect(t).toMatch(/1月5日（周二） 平[^月]*能走的，不好不坏，照常走，就是今天。1月23日也能走 /); // 逢平、白天没有能用时辰的，不再写只有夜里能用（盲审二 s28m-1）
    expect(t).not.toMatch(/只有北京时间 22:10 以后能用/); // 不推凶日（D-0045 第十节）；最早能走的那天，另一天只说一遍（32k-1）
    expect(t.indexOf('1月5日（周二）')).toBeLessThan(t.search(/2月14日（周日） 上吉/));
    expect(t).toMatch(/2月5日（周五） 上吉 \/ 除夕那天，赶着回家的选这天/); // r09-A1：不当头一个，可也要说
    expect(t).not.toMatch(/逢除夕，不讲究/);
    const home = await at('2027-01-05T09:12', '#/today', { jia: N18, ls: ROAD, tag: '接着看' }); // 首页那格、「接着看」和这张卡同一天，不推除夕
    expect(home.txt.match(/接着看出远门：[^\n]*/)?.[0]).toMatch(/^接着看出远门：(?:最近 ?)?(?:今天|1月5日（周二）)「平」，更好的 ?2月5日（周五）除夕/); // 和卡上头一行同一天
    expect(home.txt).not.toMatch(/出远门 ?\n?2月5日/);
  }, 240_000);
  it('从首页点进出远门，凶的那天停在最上面，填没填生日一样', async () => {
    const run = vi.fn();
    const old = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function () { run((this as Element).className); };
    try {
      for (const jia of [undefined, N18]) {
        run.mockClear();
        await at('2026-12-23T09:12', '#/pick?e=chuxing&d=2026-12-23&m=2026-12', { jia, tag: '停在哪' });
        expect(run.mock.calls.flat().join(), String(!!jia)).not.toMatch(/alm-say|today-ask|alm-day/);
      }
    } finally { Element.prototype.scrollIntoView = old; }
  }, 240_000);
  it('清早 5–7 点出发的补一句「天亮再走」，只给出远门；设置里写西藏、新疆也按北京时间', async () => {
    expect(await bestHour('chuxing', '出远门', '2027-01-15')).toBe('钟点挑卯时（5–7 点，清早）；嫌太早、赶不上的，照车票走就行');
    for (let i = 1; i < 40; i++) expect(await bestHour('qiyue', '签约', shift('2026-12-22', i))).not.toContain('天亮再走');
    const p = await see('#/today', { tag: '设置', act: tap(/^设置$/) });
    expect(p.txt).toContain('西藏、新疆也按北京时间，手表几点就看几点');
  }, 240_000);
});

describe('出远门第二天、交节、理发（N18-E、N18-G、N36-A、N36-D、N36-F）', () => {
  it('出远门第二天不说「不宜出远门」，照旧只说避开几点（第二十九批 r03g-1）', async () => {
    vi.setSystemTime(new Date('2026-12-29T08:30'));
    store({ jia: N18, ls: { ...ROAD, ...picked('chuxing', '2026-12-29'), 'huangli.drive.v1': { far: true } } });
    const { tripsOf } = await import('../src/services/talk');
    const x = (await tripsOf('2026-12-29'))['2026-12-30'];
    expect(x.road).toBeUndefined();
    expect(x.s).toMatch(/跑长途(避开 [\d–、]+ 点|没有特别要避的钟点)$/);
    expect(x.s).not.toMatch(/不宜出远门/);
  });
  it('交节前那几格写「不算」，不写成大吉；说明一句讲清', async () => {
    const p = await at('2027-01-05T09:30', '#/today', { jia: N36, tag: '交节' });
    const cells = [...p.el.querySelectorAll('.zl-clock li')];
    expect(cells.length).toBe(12);
    const pre = cells.filter((x) => /交节前/.test(x.textContent!));
    expect(pre.length).toBeGreaterThan(8);
    for (const c of pre) { expect(c.querySelector('em')!.textContent).toMatch(/^不算/); expect(c.className).not.toMatch(/is-ji|is-xiong/); }
    expect(p.txt).toMatch(/那以前的时辰按上个月排，格里写「不算」，点开看好坏/);
  }, 240_000);
  it('理发的好钟点过了：首页不叫人今天去，那格写明过了；理发页第一句先说今天', async () => {
    const often = { 'huangli.often': JSON.stringify(['titou', 'chuxing', 'qiyue']) };
    const am = await at('2027-01-11T08:10', '#/today', { jia: N36, ls: often }), pm = await at('2027-01-11T10:30', '#/today', { jia: N36, ls: often });
    expect(am.txt).not.toContain('钟点过了');
    expect(pm.txt).toMatch(/理发 ?\n?上吉 ?\n?钟点过了/); // 格子里分两小段排，不用逗号（第三十三批 A8）
    expect(pm.lines.find((x) => /^今天.*宜/.test(x)) ?? '').not.toContain('理发');
    const p = await at('2027-01-11T10:30', '#/pick?e=titou', { jia: N36 }), t = p.lines.join(' / ');
    expect(t).toContain('今天理发：上吉，但好钟点（7–9 点）过了');
    expect(t.indexOf('今天理发：上吉')).toBeLessThan(t.search(/1月1[2-9]日（/));
  }, 240_000);
  it('时辰冲属相的写「每天都冲」；日本假日照当地写全', async () => {
    const p = await at('2027-01-06T10:10', '#/today', { jia: N36, tag: '巳时' });
    expect(p.txt).toContain('巳时每天都冲属猪的');
    expect(p.txt).not.toContain('年年月月');
    const on = (name: string) => holidayShort({ name, off: true } as never);
    expect(['成人之日', '天皇诞生日', '建国纪念日', '勤劳感谢日'].map(on)).toEqual(['成人之日', '天皇诞生日', '建国纪念日', '勤劳感谢日']);
  }, 240_000);
});

describe('A、B 出发的钟点只有一处（r07-N1、r08-N1、r08-N2）', () => {
  it.each([['没填', undefined], ['只填生日', R07]] as const)('往后 60 天，挑的钟点不在要避开的里面（%s）', async (_n, jia) => {
    store({ jia: jia as Who });
    const bad: string[] = [];
    for (let i = 1; i <= 60; i++) {
      const d = shift('2026-12-22', i), say = await bestHour('chuxing', '出远门', d), z = await fetchZiliao(d);
      const g = goodHours(z.hours, new Set(hoursFor(z.hours, loadStore().sets[0] ?? {}).off.map((o) => o.zhi)));
      const pick = [...say.matchAll(/([子丑寅卯辰巳午未申酉戌亥])时/g)].map((m) => m[1]);
      if (pick.some((x) => g.far.includes(x))) bad.push(`${d} ${say}｜避开 ${g.v}`);
    }
    expect(bad).toEqual([]);
  }, 120_000);
  const tui = (d: string, jia?: Who) => see('#/tuisuan/chuxing', { jia, member: true, tag: `${d}看出行17`, act: async (c) => {
    for (let i = 0; i < 200 && !c.querySelector('input[type=date]'); i++) await tick(10);
    fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: d } });
    await tick(20);
    await tap(/^看出行/)(c);
    for (let i = 0; i < 300 && !/几点出发好(?!.*正在取)/.test(c.textContent ?? ''); i++) await tick(10);
  } });
  it('推算「出行看日子」、今日页、定好的日子三处同一个钟点；叫人改去的那天有能用的时辰', async () => {
    for (const jia of [undefined, R07]) for (const d of ['2027-01-15', '2027-01-23', '2026-12-28']) {
      const t = await tui(d, jia), line = from(t, /^几点出发好$/, 3);
      store({ jia });
      const best = (await bestHour('chuxing', '出远门', d)).replace(/^钟点挑/, '');
      const z = await fetchZiliao(d), g = goodHours(z.hours, new Set(hoursFor(z.hours, loadStore().sets[0] ?? {}).off.map((o) => o.zhi)));
      expect(line.replace(/\s/g, ''), d).toContain(best.replace(/\s/g, ''));
      expect(line, d).toMatch(new RegExp(`避开 ${g.out}|避开 ${g.no}|避开 ${g.v}|${g.w ? `最要避开 ${g.w}` : '$^'}`)); // 白天没有好钟点、盘上有「大凶」的，先叫避开那几段（盲审三 t24m-1）
      const day = await at('2026-12-22T09:20', `#/today?d=${d}`, { jia, tag: '三处' });
      for (const x of g.far) expect(from(day, /哪个时辰好$/, 70), `${d}${x}`).toMatch(new RegExp(`${x}时[^/]*（跑长途避开）`)) /* 格里只留等级，要避开的读屏照念，眼睛看下面「出远门」那行（003-4） */;
    }
    const p = await tui('2027-01-02', R07);
    expect(p.txt).toMatch(/能改就改到1月5日（平）/); expect(p.txt).toMatch(/更好的是1月15日（次吉）。/); expect(p.txt).not.toContain('12月29日'); /* 自己又逢忌的不荐 */ // 前几天是「平」的也给（32d-6）；大字写最近能走的，和首页、选日子同一天（32k-1）
  }, 120_000);
});

describe('C～E、G、H', () => {
  it('C：定好的返程，分享写事名、已定、几点，不问「行不行」', () => {
    const t = previewShareText({ date: '2027-01-23', eventLabel: '出行远行', ev: 'chuxing', previewTier: '次吉', fixed: '返程', notes: ['挑午时（11–13 点，中午）'] } as never);
    expect(t).toMatch(/^返程：.*1月23日.*已定\n挑午时（11–13 点，中午）。/);
    expect(t).not.toMatch(/行不行|没按个人生肖|次吉/);
  });
  const go = { ...picked('chuxing', '2026-12-28'), 'huangli.drive.v1': { go: { '2026-12-28': '21:30' } } };
  it('D：填了 21 点半走，亥时那格写「你走的时候」，不写「避开」；问的是几点出家门', async () => {
    const p = await at('2026-12-23T09:12', '#/today?d=2026-12-28', { jia: R07, ls: go });
    const hai = [...p.el.querySelectorAll('.zl-clock li')].find((x) => /亥时/.test(x.textContent!))!.textContent!;
    expect(hai).toContain('你走的时候');
    expect(hai).not.toMatch(/避开|冲你/);
    expect(p.txt).toContain('你 21 点半走，亥时冲你：照票上的时间走就行，头一段慢一点'); // 时辰盘上标着冲他，这里不说照常（盲审七 y06m-1）
    expect(from(p, /^避开$/, 2)).not.toContain('亥时');
    expect((await at('2026-12-23T09:12', '#/pick?e=chuxing&d=2026-12-28&m=2026-12', { jia: R07, ls: go })).txt).not.toContain('我几点走');
  }, 240_000);
  it('E：平常写「今天冲你，平常过日子没影响」；明天有定好的事，前一晚头一句不说，只留这一句', async () => {
    const day = await at('2026-12-27T20:05', '#/today', { jia: R07 });
    expect(day.txt).toContain('今天冲你，大事另挑日子，平常事照常');
    expect(day.txt.match(/今天冲你/g)).toHaveLength(1); // 不说两遍（r04-31-6、r20-30-6）
    expect(day.txt).not.toMatch(/干支都相冲/);
    const eve = await at('2026-12-27T20:05', '#/today', { jia: R07, ls: go, tag: '前一晚' });
    expect(eve.el.querySelector('.leaf-chong-top')!.textContent!.replace(/[\u2060\u200b\s]/g, '')).toMatch(/^今天冲你（属.），平常过日子没影响。/); // r24j-5：中午有、晚上没了
    expect(eve.txt.match(/今天冲你/g)).toHaveLength(1); expect(eve.txt).not.toMatch(/都相冲/);
  }, 240_000);
  it('G：国外交节那天，下面那句先说这天算十二月，和顶上的「辛丑月」对得上', () => {
    const t = jieLocalDay('当地 1月6日 1:10（北京时间 1月5日 22:10）交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月', '2027-01-05');
    expect(t).toBe('当地 1月6日 1:10（北京时间 1月5日 22:10）交小寒：这天照历书算十二月；当地的时辰都还在交节以前，按十一月排');
  });
  it('H：好钟点都过了，一遍读懂', () => {
    expect(leftSay({ good: [], past: [{ zhi: '辰' }], jh: undefined } as never)).toBe('白天的好钟点过了，平常事照常');
  });
});
