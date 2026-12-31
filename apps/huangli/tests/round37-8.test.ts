/** 第三十批第 8 组第二轮（D-0047）：正月不做牙，全站一处判断；「下一条会是这样」是真排的头一条；大事不宜的日子通知也说。App 里的样子（手机那两个插件记在内存里）。资料全是虚构的。 */
import { fireEvent } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayFacts } from '../server/yuxiaji';
import { feedAnswer } from '../server/ical';
import { folkFixedOf } from '../src/domain/almanacShared';
import { clockOf } from '../src/domain/drive';
import { bigSay, HOURS_SAID, yaName } from '../src/domain/remind';
import { askSearch } from '../src/domain/searchAsk';
import { isYa } from '../src/domain/ya';
import { jielingOf } from '../src/ui/common';
import { see, settle, setup } from './one-voice/kit';

/** 多数条是 App 里的样子；看网页的那几条把 native 关掉。 */
const mode = vi.hoisted(() => ({ native: true }));
const phone = { notices: [] as { id: number; title: string; body: string; schedule: { at: Date }; extra: Record<string, unknown> }[] };
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => mode.native }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async () => {} }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), addListener: async () => ({}), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices.push(...o.notifications); } } }));

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); phone.notices = []; });
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const span = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = plus(d, 1)) out.push(d); return out; };
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const bare = (s: string) => s.replace(/[\s\u00a0\u2060\u200b]/g, '');
const put = (o: Record<string, unknown>) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };
/** 手机里排着的，按响的先后。 */
/** 预览头上写的是哪天几点响（盲审四 v23m-Q2）。 */
const atSay = (at: string) => `${+at.slice(5, 7)}月${+at.slice(8, 10)}日${clockOf(at.slice(11, 16))}：`;
const rings = () => [...phone.notices].sort((a, b) => a.schedule.at.getTime() - b.schedule.at.getTime()).map((x) => ({ at: local(x.schedule.at), title: x.title, body: x.body, daily: !!x.extra.daily }));

// 丁未年（2027-02-06 起，没有闰月）、戊申年（2028-01-26 起，闰五月）：各从除夕看一整年
describe.each([['丁未年', '2027-02-05', '2028-01-25', 22], ['戊申年（闰五月）', '2028-01-25', '2029-02-12', 24]] as const)('做牙的日子：%s', (_n, eve, last, count) => {
  const days = span(plus(eve, 1), last), facts = days.map((d) => ({ d, f: dayFacts(d) }));
  // 选日子「祭祀」那天写不写「日子是定的」：server/almanac.ts 问的就是这一句
  const fixed = facts.filter(({ f }) => /牙/.test(folkFixedOf('jisi', f.lunarMonth, f.lunarDay)));

  it('提醒排的、日历订阅里的、选日子祭祀「日子是定的」是同一批日子；正月一天没有', async () => {
    at(`${eve}T09:00`);
    const { planned } = await import('../src/services/remind');
    const rung = (await planned({ ya: true }, [])).flatMap((x) => { const m = /^明天(.+)，(头牙|尾牙|做牙)$/.exec(x.title); return m && x.at.endsWith('T20:00') ? [{ d: plus(x.at.slice(0, 10), 1), lunar: m[1], name: m[2] }] : []; }).filter((x) => x.d <= last);
    const far = plus(eve, 365); // 提醒往后排一年（366 天）：闰月年 384 天，最后那个尾牙到时候再排
    const ics = feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'ya' }), new Date(`${eve}T09:00:00+08:00`))!.body;
    const fed = [...ics.matchAll(/DTSTART;VALUE=DATE:(\d{4})(\d\d)(\d\d)[\s\S]*?SUMMARY:([^\r\n]+)/g)].map((m) => ({ d: `${m[1]}-${m[2]}-${m[3]}`, title: m[4] })).filter((x) => x.d > eve && x.d <= last);
    expect(fixed.length).toBe(count);
    expect(rung.map((x) => x.d)).toEqual(fixed.map((x) => x.d).filter((d) => d <= far));
    expect(fed.map((x) => x.d)).toEqual(fixed.map((x) => x.d));
    // 正月初二、正月十六不在里面；闰月照做
    expect(fixed.some(({ f }) => Math.abs(f.lunarMonth) === 1)).toBe(false);
    expect(fixed.filter(({ f }) => f.lunarMonth < 0).length).toBe(count === 24 ? 2 : 0);
    for (const { d, f } of facts) expect(isYa(f.lunarMonth, f.lunarDay), d).toBe(fixed.some((x) => x.d === d));
    // 叫法：二月初二头牙，腊月十六尾牙，别的做牙；三处一样
    const name = (lunar: string) => (lunar === '二月初二' ? '头牙' : lunar === '腊月十六' ? '尾牙' : '做牙');
    for (const [i, { f }] of fixed.entries()) {
      expect(yaName(f.lunarLabel), f.lunarLabel).toBe(name(f.lunarLabel));
      if (rung[i]) expect(rung[i], f.lunarLabel).toMatchObject({ lunar: f.lunarLabel, name: name(f.lunarLabel) });
      expect(fed[i].title, f.lunarLabel).toBe(`${f.lunarLabel}，${name(f.lunarLabel)}`);
      expect(folkFixedOf('jisi', f.lunarMonth, f.lunarDay), f.lunarLabel).toMatch(name(f.lunarLabel) === '做牙' ? /^做牙的日子（农历(初二|十六)）$/ : new RegExp(`^${name(f.lunarLabel)}$`));
    }
    expect(fixed.filter(({ f }) => yaName(f.lunarLabel) !== '做牙').map(({ f }) => f.lunarLabel)).toEqual(['二月初二', '腊月十六']);
  }, 120_000);

  it('免费的撕页（没有逐日结论）认的也是这一批：正月初二、十六不写做牙', () => {
    for (const { d, f } of facts) {
      const say = jielingOf('jisi', null, { jieqi: f.jieqi, festival: f.festival, lunarLabel: f.lunarLabel });
      if (/牙/.test(say)) expect(fixed.some((x) => x.d === d), d).toBe(true);
      // 清明、冬至这些节令碰上初二、十六的，先说节令
      else if (fixed.some((x) => x.d === d)) expect(say, d).not.toBe('');
    }
  });
});

describe('做牙：下一个、搜索', () => {
  it('正月里问「下个初二十六」，给的是二月初二头牙，不是正月十六', async () => {
    at('2027-02-06T09:00'); // 丁未年正月初一
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ ya: true }));
    const { baiNext } = await import('../src/services/bai');
    expect(baiNext('2027-02-06')).toEqual({ date: '2027-03-09', say: '初二头牙还有 31 天' });
    expect(baiNext('2028-01-10')).toEqual({ date: '2028-01-12', say: '十六尾牙还有 2 天' });
  });
  it('搜「做牙」那句写明正月不做', () => {
    expect(askSearch('做牙', new Date('2027-02-06T09:00:00+08:00'))?.say).toBe('做牙是每月初二、十六拜土地公（正月不做：二月初二头牙起，腊月十六尾牙止），照这两天办，不用另挑。接下来是3月9日（周二）、3月23日（周二）。'); // 正月初二、十六不列进去
  });
});

/** 开着的提醒各种搭法；家里的日子、定好的事都是虚构的。 */
const FAM = [{ id: 'a', kind: 'wed', name: '在一起', m: 12, d: 25, from: '2016-12-25' }, { id: 'b', kind: 'birth', name: '妈妈', m: 11, d: 27 }];
const TRIP = { 'huangli.picked.v1': { chuxing: ['2027-01-01'] }, 'huangli.picked.info.v1': { 'chuxing|2027-01-01': { n: '回老家', a: '2026-12-20' } } };
const ME = { single: true, birth: '1994-07-09' };
const COMBOS: [string, string, Record<string, unknown>, RegExp?][] = [
  ['只开每天一句，早上', '2026-12-24T07:30', { 'huangli.remind.v1': { daily: '08:00' } }, /^周四，农历冬月十六/],
  ['每天一句＋拜财神：带财神方位', '2026-12-24T07:30', { 'huangli.remind.v1': { daily: '08:00', gods: ['财神'] } }, /财神在/],
  ['晚上响的，说明天', '2026-12-24T12:10', { 'huangli.remind.v1': { daily: '21:00' } }, /^明天周五/],
  ['明天是家里的纪念日：今晚那条在前，不是每天那句', '2026-12-24T12:10', { 'huangli.remind.v1': { daily: '08:00', birth: true }, 'huangli.family.v1': FAM }, /在一起/],
  ['样样都开，定了出远门', '2026-12-24T12:10', { 'huangli.remind.v1': { daily: '08:00', wd: '12345', picked: true, moon: true, moonAm: true, ya: true, birth: true, fest: true, week: true, cut: true, gods: ['观音', '财神'], full: true }, 'huangli.family.v1': FAM, ...TRIP }],
  ['周末不响的，周五晚上看', '2026-12-25T20:30', { 'huangli.remind.v1': { daily: '08:00', wd: '12345', picked: true }, ...TRIP }],
];
describe('提醒页「下一条会是这样」＝真排进手机的头一条（D-0047）', () => {
  it.each(COMBOS)('%s', async (name, now, ls, must) => {
    at(now);
    const p = await see('#/tixing', { jia: ME, ls, tag: name });
    const peek = bare(p.el.querySelector('.remind-peek')?.textContent ?? '');
    put({ 'huangli.jia.v2': { cur: 0, sets: [ME] }, ...ls });
    const { syncRemind } = await import('../src/services/remind');
    await syncRemind();
    const [first] = rings();
    expect(first, name).toBeTruthy();
    expect(peek).toBe(bare(`${first.daily ? '下一条会是这样' : '先响的是别的提醒，会是这样'}${atSay(first.at)}${first.title}。${first.body}`));
    if (must) expect(`${first.title}。${first.body}`).toMatch(must);
  }, 120_000);
  it('没开每天一句的：写「开了以后是这样」，给的是开了以后真排的头一条每天一句', async () => {
    at('2026-12-24T12:10');
    const ls = { 'huangli.remind.v1': { birth: true }, 'huangli.family.v1': FAM };
    const p = await see('#/tixing', { jia: ME, ls, tag: '没开' });
    const peek = bare(p.el.querySelector('.remind-peek')?.textContent ?? '');
    put({ 'huangli.jia.v2': { cur: 0, sets: [ME] }, ...ls, 'huangli.remind.v1': { birth: true, daily: '08:00' } });
    const { syncRemind } = await import('../src/services/remind');
    await syncRemind();
    const first = rings().find((x) => x.daily)!;
    expect(peek).toBe(bare(`开了以后是这样${atSay(first.at)}${first.title}。${first.body}`));
  }, 120_000);
});

describe('大事不宜的日子，通知也说（D-0047）', () => {
  // 第三十三批（N32-20）：原来点一两件的名、后面跟「别的不受影响」，点开却是「大事另挑日子」；改成和首页首句同一处定范围，后半句拿掉。说法照 r35h-1、N36h-1 收短，在 talk.ts bigOff 一处轮二十一种
  it('和首页首句同一个范围：没有平常会办的宜就说大事，还能办的写明哪几件，说过的不说两遍', () => {
    const D = '2026-12-24'; // 这天轮到「另挑日子」
    expect(bigSay({ d: D, yi: [] }, '今天适合列个计划：给这阵子列个单子，先做头一件。')).toBe('大事另挑日子。');
    expect(bigSay({ d: D, yi: ['理发剃头'], bad: true }, '今天可以安排理发。')).toBe('大事另挑日子。'); // 月忌、杨公忌、诸事不宜：宜理发也照说
    expect(bigSay({ d: D, yi: [], ok: ['签约'] }, '今天适合泡壶茶。')).toBe('签约可以，别的大事另挑日子。');
    expect(bigSay({ d: D, yi: [], ok: ['签约'] }, '今天适合泡壶茶。大事换一天。')).toBe('不过签约还能办。');
    expect(bigSay({ d: D, yi: [] }, '今天冲你，大事另挑日子，平常事照常。')).toBe('');
    expect(bigSay({ d: D, yi: ['宴客开席'] }, '今天日子好，想请客吃饭的正好；开业另挑日子。')).toBe('');
    expect(bigSay({ d: D, yi: ['宴客开席'] }, '今天日子好，想请客吃饭的正好。')).toBe(''); // 有平常会办的宜：今日页也不说另挑
    // 换着说，不出「凶」字，不许诺「别的不受影响」
    const says = span('2026-12-24', '2027-01-12').map((d) => bigSay({ d, yi: [] }, ''));
    expect(new Set(says).size).toBe(20) /* 连着二十天，没有一模一样的一句 */;
    expect(says.join('')).not.toMatch(/别的|不用多想/);
    expect(says.join('')).not.toMatch(/凶|不吉|诸事不宜/);
  });

  it('订阅日历里「每天一句」那条，和通知是同一句（都问 bigSay）', () => {
    const ics = feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'day' }), new Date('2026-12-24T09:00:00+08:00'))!.body.replace(/\r?\n /g, '');
    const one = ics.split('BEGIN:VEVENT').find((v) => /DTSTART[^\n]*20261228/.test(v))!;
    expect(one).toContain('大事最好别排今天。');
    expect(ics).not.toMatch(/凶|诸事不宜|别的(不用操心|不受影响)|不用多想/);
  });

  // 60 天 × 三种人：真的接口、真的排法、真的今日页。全年 365 天、没填生日的在 round40-5
  /** 大事说到什么范围：没提、大事另挑、哪几件还能办（N32-20）。 */
  const scope = (s: string) => ((can) => (can ? `还能办：${can}` : /大事/.test(s) ? '大事' : ''))(/([^。；，]+)(?:还能办|可以，别的大事)/.exec(s.replace(/不过/g, '，').replace('、理发可以，别的', '可以，别的'))?.[1]);
  it.each([['没填生日', undefined], ['上班的', { single: true, birth: '1994-07-09' }], ['骑手', { single: true, birth: '1996-08-14' }]] as const)('今日页首句说「大事别专门挑／另挑」的那天，早上那条通知也是这个意思：%s', async (who, jia) => {
    const { syncRemind } = await import('../src/services/remind');
    let keep: Record<string, string> = { 'huangli.remind.v1': JSON.stringify({ daily: '08:00' }) };
    let said = 0;
    const all: string[] = [];
    for (let i = 0; i < 60; i++) {
      const day = plus('2026-12-24', i);
      at(`${day}T07:30`);
      const p = await see('#/today', { jia: jia as never, ls: keep, tag: `${who}${day}` });
      const lead = (p.el.querySelector('.leaf-sum')?.textContent ?? '').replace(/[\u2060\u200b]/g, '');
      localStorage.clear(); put({ ...(jia ? { 'huangli.jia.v2': { cur: 0, sets: [jia] } } : {}), ...keep });
      phone.notices = []; await syncRemind();
      keep = Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'huangli.jia.v2' && k !== 'huangli.couple'));
      const n = rings().find((x) => x.at === `${day}T08:00`);
      expect(n, `${who} ${day} 早上没排上`).toBeTruthy();
      // 通知一周最多说两回大事（D-0047 第 155 条，数在 round40-5c），可以不提；提了，范围就和今日页一样
      if (scope(n!.body)) expect(scope(n!.body), `${who} ${day}｜今日页：${lead}｜通知：${n!.body}`).toBe(scope(lead));
      if (/大事(最好)?(别专门挑|另挑)/.test(lead)) said++;
      expect(n!.body, `${who} ${day}`).not.toMatch(/凶|诸事不宜|不吉|别的不受影响|别的不用操心/);
      // 要紧的在前：紧跟头一句，在好时辰、「点开看」前面
      const m = /[^。；]*大事(最好)?(另挑日子|换一天|往后放一放|不赶今天|别排今天|改天再办|过几天再办)[，。]/.exec(n!.body);
      const hrs = HOURS_SAID.exec(n!.body); // 好时辰那半句主线改成七种说法轮着说，照它认
      if (m && hrs) expect(hrs.index, `${who} ${day}`).toBeGreaterThan(m.index);
      if (m) all.push(m[0]);
    }
    // 换着说：这 60 天里说法不止一两种
    // 通知一周最多说两回大事（D-0047 第 155 条），六十天只剩十来回，不再是几十回：至少五种，前后两回不同一种
    expect(new Set(all).size, all.join('｜')).toBeGreaterThanOrEqual(5);
    all.forEach((v, i) => i && expect(v, all.join('｜')).not.toBe(all[i - 1]));
    expect(said).toBeGreaterThan(25);
  }, 900_000);
});

// 第一轮那几条原来是对着源码的字查的，改成打开页面看（第二轮第 4、5 条）
describe('网页上打开看', () => {
  beforeAll(() => { mode.native = false; });
  afterAll(() => { mode.native = true; });
  const txt = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/[\s\u00a0\u2060\u200b]/g, '');

  it('这一周：定了装修的那天，「装修」底下不再跟一行「装修的日子」', async () => {
    at('2026-12-24T10:05');
    const ls = { 'huangli.picked.v1': { zhuangxiu: ['2026-12-27'] }, 'huangli.picked.info.v1': { 'zhuangxiu|2026-12-27': { a: '2026-12-20' } } };
    const p = await see('#/zhou', { jia: ME, member: true, ls, tag: '装修' });
    const li = [...p.el.querySelectorAll('.home-rows li')].find((x) => x.querySelector('.shun-day a')?.getAttribute('href')?.endsWith('d=2026-12-27'))!;
    const said = [...li.querySelectorAll(':scope > span > span:not(.shun-day)')].map(txt);
    expect(said.filter((x) => /装修/.test(x)).length, said.join('｜')).toBe(1);
    expect(said.join('｜')).not.toMatch(/装修的日子/);
    // 那天的话本来就叫「装修的日子」：不去重就会出两行
    put({ 'huangli.jia.v2': { cur: 0, sets: [ME] }, ...ls });
    const { myDigest } = await import('../src/services/digest'), { myTalks } = await import('../src/services/talk');
    expect((await myTalks(await myDigest())).find((x) => x.d === '2026-12-27')?.t).toBe('装修的日子');
  }, 120_000);

  it('我的：「以后每月都不记了」点了能撤回（读屏的名字以「去掉」开头，全站的撤回条才认）', async () => {
    at('2026-12-24T10:05');
    const kept = { next: [{ name: '交房租', date: '2027-01-05', every: true }] };
    await see('#/wode', { jia: ME, ls: { 'huangli.kept.v1': kept }, tag: '每月', act: async (c) => {
      // 只有一件事的直接能去掉，不先问「去掉哪一件」（看图 73）；每月都记的，先点「去掉」，再问一句
      expect([...c.querySelectorAll('button')].some((x) => /^去掉哪一件/.test(txt(x)))).toBe(false);
      fireEvent.click([...c.querySelectorAll('button')].find((x) => /^去掉：交房租/.test(x.getAttribute('aria-label') ?? ''))!); await settle(c);
      const b = [...c.querySelectorAll('button')].find((x) => txt(x) === '以后每月都不记了')!;
      expect(b.getAttribute('aria-label')).toBe('以后每月都不记了，交房租');
      fireEvent.click(b); await settle(c);
      expect(JSON.parse(localStorage.getItem('huangli.kept.v1') ?? '{}').next?.some((x: { every?: boolean }) => x.every) ?? false).toBe(false);
      const undo = [...c.ownerDocument.querySelectorAll('button')].find((x) => txt(x) === '撤回')!;
      expect(undo, '没出撤回').toBeTruthy();
      fireEvent.click(undo); await settle(c);
      expect(JSON.parse(localStorage.getItem('huangli.kept.v1')!).next).toEqual(kept.next);
    } });
  }, 120_000);

  it('我的：会员状态没取到时，「我们家的一年」那颗按钮不叫人「免费试」；点了是真的再问一次，还没连上的说一声', async () => {
    at('2026-12-24T10:05');
    const real = globalThis.fetch;
    let asked = 0;
    vi.stubGlobal('fetch', (u: string, i?: RequestInit) => (String(u).includes('/api/entitlement') ? (asked++, Promise.reject(new Error('没连上'))) : real(u, i)));
    try {
      await see('#/wode', { jia: { birth: '1990-05-01', nvBirth: '1992-08-08', shan: '子' }, ls: { 'huangli.family.v1': FAM }, tag: '没取到', act: async (c) => {
        fireEvent.click([...c.querySelectorAll('.mine-year button')].find((x) => /^看这一年/.test(txt(x)))!); await settle(c); // 平常收着
        const year = c.querySelector('.mine-year')!, b = [...year.querySelectorAll('button')].find((x) => /刚才没连上/.test(txt(x)))!;
        expect(txt(b)).toBe('刚才没连上，点这里重试');
        expect(txt(year)).toMatch(/开过会员的，连上就能看全年。/);
        expect(txt(year)).not.toMatch(/免费试/);
        const n0 = asked;
        fireEvent.click(b); await settle(c);
        expect(asked).toBeGreaterThan(n0); // 真的又问了一次
        expect(c.ownerDocument.querySelector('[role="dialog"]'), '点重试不该弹出开通会员').toBeNull();
        expect(txt(year)).toMatch(/还是没连上。上面这个月的照常能看，过一会儿再试。/);
        expect(txt(year)).not.toMatch(/免费试/);
      } });
    } finally { vi.stubGlobal('fetch', real); }
  }, 120_000);

  it('提醒：订阅地址里只有订哪几样、拜的神、送灶哪天、时区、简繁，家里人的生日、名字一样没有', async () => {
    at('2026-12-24T10:05');
    const p = await see('#/tixing', { jia: { birth: '1990-05-01', nvBirth: '1992-08-08', kids: [{ name: '小宝', birth: '2020-06-01' }] }, ls: { 'huangli.family.v1': FAM, 'huangli.remind.v1': { gods: ['财神'], zao: '23' } }, tag: '订阅' });
    const urls = [...p.el.querySelectorAll('a[href^="webcal:"]')].map((a) => a.getAttribute('href')!);
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      const q = new URL(u.replace(/^webcal:/, 'http:')).searchParams;
      expect([...q.keys()].filter((k) => !['k', 'g', 'zao', 'tzn', 'lang'].includes(k))).toEqual([]);
      expect(q.get('g')).toBe('财神');
      expect(decodeURIComponent(u)).not.toMatch(/1990|1992|2020|05-01|08-08|06-01|妈妈|小宝|在一起/);
    }
  }, 120_000);
});
