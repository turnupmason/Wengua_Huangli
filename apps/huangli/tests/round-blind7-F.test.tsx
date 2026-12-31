/**
 * 盲审第七轮（出行几点走）：同一天、同一个钟点，全站不说反话（y06m-1、2、3）。
 * 36 天 × 24 个钟点 × 五种「我家」：定日卡、今日、前一晚、日历同一句（tripHour），逐个对时辰盘、选日子那页的时辰、推算那张表、这一周、每天那条。资料全是虚构的。
 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { shichenOf } from '../server/shichen';
import { todayZiliao } from '../server/today-extra';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { atPlate, avoidSay, clearOf, goSay, tripLine } from '../src/domain/drive';
import { plus } from '../src/domain/familyDays';
import { goDay } from '../src/domain/goodHours';
import { gongShans } from '../src/domain/xiufang';
import { rowSay } from '../src/domain/pickCard';
import { bestHours, farHour, jieTag } from '../src/domain/hourSay';
import { tripWay } from '../src/domain/tripWay';
import { mineHours } from '../src/services/digest';
import { bestHour, hourAll, roadAt, tripHour, tripLines } from '../src/services/homePlan';
import { hoursFor } from '../src/services/hours';
import type { Jia } from '../src/services/jia';
import { pickDefaults } from '../src/services/pickArgs';
import { TOOL_TOP, toolTop } from '../src/ui/dianji/toolList';
import { nextOk, yearBan } from '../src/ui/dianji/tools/XiufangTool';
import { forMeDays } from '../src/services/forMe';
import { tripsOf } from '../src/services/talk';
import { see, setup, tap } from './one-voice/kit';
import { server } from './round13-M-walk';

const FROM = '2027-07-20', DAYS = Array.from({ length: 36 }, (_, i) => plus(FROM, i + 1)), ZHI = '子丑寅卯辰巳午未申酉戌亥';
const WHO: Record<string, Jia> = {
  没填: {} as Jia, 属虎: { single: true, birth: '1998-03-12' } as Jia, 属鼠: { single: true, birth: '1996-08-14' } as Jia, 属鸡: { single: true, birth: '1993-08-16', self: '女' } as Jia,
  夫妻: { birth: '1996-08-14', nvBirth: '1998-03-25' } as Jia, // 冲的是午时、申时，都是常荐的钟点
};
beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${FROM}T22:00:00+08:00`)); server(); });
afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const FINE = /照常走就行|正在好钟点里/, HARD = /书上算凶|时冲|正赶上要避开|还没交节/;
it('一处说照常、另一处说避开的，一个都没有', async () => {
  let met = 0; const bad: string[] = [], plates = new Map([...DAYS, plus(FROM, 37)].map((d) => [d, todayZiliao(d).hours]));
  for (const [who, jia] of Object.entries(WHO)) {
    localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    const off = (d: string) => hoursFor(plates.get(d)!, jia).off, a = pickDefaults('chuxing', jia, FROM);
    for (const d of DAYS) {
      await new Promise((r) => setTimeout(r));
      const n = plus(d, 1), best = await bestHour('chuxing', '出远门', d), only = oftenOf(d, 1, [{ e: 'chuxing', ...a }]).days[0].tiers[0].only ?? '';
      const [own, own1] = [d, n].map((x) => shichenOf(x, 'chuxing', a.zhu, a.couple).hours), [m, m1] = [d, n].map((x) => mineHours(digestOf(x, 1)[0]));
      const way = [d, n].map((x) => tripWay('', plates.get(x)!, new Set(off(x).map((o) => o.zhi)), '', undefined, Object.fromEntries(off(x).map((o) => [o.zhi, o.who])))), rest = await roadAt(d, true) ?? '', all = await hourAll({ event: 'chuxing', name: '出远门', date: d });
      const inRest = (h: number) => [...rest.matchAll(/(\d+)–(\d+)/g)].some(([, x, y]) => h >= +x && h < +y);
      for (let h = 0; h < 24; h++) {
        const at = `${String(h).padStart(2, '0')}:30`, late = h === 23, zhi = ZHI[Math.floor(((h + 1) % 24) / 2)], day = late ? n : d;
        const say = await tripHour(d, at), x = plates.get(day)!.find((o) => o.zhi === zhi)! as ZiliaoHour, why = way[+late].why[zhi], mark = `${who} ${d} ${at}「${say}」`;
        const no = (t: string) => bad.push(`${mark} ${t}`);
        if (FINE.test(say) === HARD.test(say)) no('两样都说、或都没说');
        // 时辰盘、推算的十二时辰表。没说两口子谁去的，荐的那段冲着其中一位：照样是好钟点，写明冲谁
        const both = !!why && say.includes(`正在好钟点里；这个时辰${why}，`);
        if (why && !both && why !== '赶上交节' && !HARD.test(say)) no(`推算：${why}`);
        if (!why && HARD.test(say)) no('推算：能用');
        if (why?.startsWith('冲') && !both && !say.includes(`${zhi}时${why}`)) no(`没说${why}`);
        if (!why && /吉/.test(x.verdict) && !say.includes('正在好钟点里')) no(`盘上${x.verdict}`);
        // 选日子详情：按这件事、按我家判的那张
        const o = (late ? own1 : own).find((v) => v.zhi === zhi)!;
        if (/凶/.test(o.verdict) && FINE.test(say) && !jieTag(o)) no(`选日子：${o.verdict} ${o.bad}`);
        if (!late && bestHours(own, new Set(), '卯辰巳午未申酉戌').hours[0]?.zhi === zhi && !say.includes('正在好钟点里')) no('选日子推的头一个');
        // 「只有几点能用」：清早五点到晚上九点，不在里头的不说照常
        if (only && h >= 5 && h < 21 && FINE.test(say) && ![...only.matchAll(/(\d+)(?::(\d+))?–(\d+)/g)].some(([, p, q = 0, r]) => h + .5 >= +p + +q / 60 && h < +r)) no(only);
        // 定日卡「避开几点」：不漏凶的、冲他的，也不把能用的列进去
        if (h >= 5 && h < 23 && !jieTag(x) && inRest(h) !== !!why) no(`避开 ${rest}`);
        // 推算那一行（自己取的盘）、这一周、每天那条
        const g = goDay(plates.get(d)!, off(d)), g1 = goDay(plates.get(n)!, off(n)), p = atPlate(at, g, g1), p1 = atPlate(at, m.go, m1.go);
        if (goSay(at, p?.v, best, false, p?.xiong, false, p) !== say) no('推算那一行不一样');
        const slow = !!why && why !== '赶上交节';
        if (/慢一点/.test(tripLine(at, p1?.v, undefined, p1?.xiong, p1)) !== slow) no(`这一周：${tripLine(at, p1?.v, undefined, p1?.xiong, p1)}`);
        if (/照常走就行/.test(avoidSay(m.v ?? '', '', at, '', p1)) && slow) no('每天那条');
      }
      if (/^钟点挑/.test(all) && rest) {
        const { no, hit } = clearOf(rest, all, m.go), [[, p]] = [...all.matchAll(/(\d+)–\d+/g)];
        if ((no && !all.includes(`避开 ${no}`)) || !all.includes(hit) || [...(/避开 ([^；]*)/.exec(all)?.[1] ?? '').matchAll(/(\d+)–(\d+)/g)].some(([, x, y]) => +p >= +x && +p < +y)) bad.push(`${who} ${d} 定日卡「${all}」该避开 ${no}`);
        if (hit) met++;
      }
    }
  }
  expect(bad.slice(0, 40)).toEqual([]);
  expect(met).toBeGreaterThan(0); // 荐的那段冲着另一位的，真碰上过
}, 900_000);

it('属虎的 8 月 23 日：16 点冲他，22 点大吉，中午大凶不漏', async () => {
  localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [WHO.属虎] }));
  expect(await tripHour('2027-08-23', '16:00')).toBe('你 16 点走，申时冲你：票定了的照走，头一段慢一点；没定的改到 9–11 点');
  expect(await tripHour('2027-08-23', '22:00')).toBe('你 22 点走，正在好钟点里');
  expect(await hourAll({ event: 'chuxing', name: '出远门', date: '2027-08-23' })).toMatch(/^钟点挑巳时（9–11 点，上午），避开 5–9、11–19 点$/);
});

it('修房动土：一边里只有一两段整年忌的，不说整边「今年别动」（y05f-6）', () => {
  const f = { shan: '', where: '' as const };
  expect(yearBan(2027, { ...f, fang: '坤宫' }, gongShans('坤'))).toEqual({ till: '', some: ['申'] }); // 正西南、西南偏南 6 月能动
  for (let y = 2026; y < 2038; y++) for (const g of [...'坎坤震巽乾兑艮离']) {
    const { till } = yearBan(y, { ...f, fang: `${g}宫` }, gongShans(g as never));
    if (!till) continue;
    for (let m = 1; m <= 12; m++) for (const s of gongShans(g as never)) { const r = nextOk(y, m, { ...f, fang: s }); expect(!r || r.a > till, `${y} ${g} ${m} ${s} ${r?.a}`).toBe(true); }
  }
});

it('出门最好的在清早：后面还能用的都写上，不只叫照车票走（y06m-5）', async () => {
  localStorage.clear();
  expect(await bestHour('chuxing', '出远门', '2027-08-04')).toBe('钟点挑卯时（5–7 点，清早）；嫌太早、赶不上的，15–17 点、19–21 点也行');
  const o = { month: '2027-08', today: '2027-07-20', must: true, weekend: () => false, wk: () => '', hol: () => undefined, busy: () => false } as never, day = { date: '2027-08-04', tier: '上吉', hour: '5–7 点' };
  expect(rowSay({ day: { ...day, hourTo: '15–17 点、19–21 点' } as never, tags: ['8月最好的一天'] }, o, [])).toContain('挑 5–7 点，赶不上的挑 15–17 点或 19–21 点');
  expect(rowSay({ day: day as never, tags: ['8月最好的一天'] }, o, [])).toContain('挑 5–7 点，赶不上的照车票走');
});

/** 「避开 5–11、15–19 点」是哪几个时辰。 */
/** 该避开的：长途避的加大凶的，天亮前的不数。 */
const mustOf = (hours: ZiliaoHour[]) => hours.filter((x) => !jieTag(x) && !'子丑寅'.includes(x.zhi) && (x.verdict === '大凶' || (!/凶/.test(x.verdict) && farHour(x)))).map((x) => x.zhi);
const zhisOf = (t: string) => new Set([...t.matchAll(/(\d+)–(\d+)/g)].flatMap(([, a, b]) => [...ZHI].filter((_, i) => i * 2 - 1 >= +a && i * 2 + 1 <= +b)).filter((z) => !'子丑寅'.includes(z))), CARS: Record<string, { on?: boolean; far?: true; wd?: string; t?: string } | null> = { 不出车: null, 出车: { on: true, wd: '123456', t: '06:30' }, 出车没填几点: { on: true, wd: '1234567' }, 天天说: { far: true } };
it('设没设出车、填没填生日，避开的都是同一份：长途避的加大凶的（y25m-1、2、8）', async () => {
  const bad: string[] = []; let both = 0, slow = 0;
  for (const [who, jia] of Object.entries({ ...WHO, 属牛: { single: true, birth: '1985-06-15' } as Jia })) for (const [car, drive] of Object.entries(CARS)) {
    localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] })); if (drive) localStorage.setItem('huangli.drive.v1', JSON.stringify(drive));
    const said = await tripsOf(FROM, 32), week = drive && drive.on ? await tripLines(FROM, DAYS.slice(0, 30)) : [], mens = drive?.on && jia.birth ? await forMeDays(jia.birth, FROM, 14, jia) : [];
    for (const d of DAYS.slice(0, 30)) {
      const hours = todayZiliao(d).hours as ZiliaoHour[], must = mustOf(hours), deadly = hours.filter((x) => must.includes(x.zhi) && x.verdict === '大凶');
      if (deadly.length && deadly.length < must.length) both++;
      const same = (where: string, t: string) => { const got = zhisOf(t); if (got.size !== must.length || must.some((z) => !got.has(z))) bad.push(`${who} ${car} ${d} ${where}「${t}」该是 ${must.join('')}`); };
      same('没有好钟点的那天', (await roadAt(d) ?? '').replace(/^23–\d+、?/, '')); // 选日子当天卡、定日卡、推算出行、时辰盘那一行
      const pick = zhisOf(await roadAt(d, true) ?? ''); if (must.some((z) => !pick.has(z))) bad.push(`${who} ${car} ${d} 挑钟点时漏了`);
      if (said[d]) same('首句、提醒', said[d].s.split('。')[0]);
      const line = week.find((x) => x.date === d)?.say ?? '';
      if (drive?.on && !drive.t) same('往后几趟', line);
      if (car !== '出车' || !said[d] /* 周日不出车 */) continue;
      const men = mens.find((x) => x.date === d)?.items.find((x) => x.kind === 'men')?.say ?? '', hard = /书上算凶|时冲/.test(said[d]?.s ?? '');
      if (hard) slow++;
      if (hard && /几点上路都行/.test(men)) bad.push(`${who} ${d} 出门「${men}」首句「${said[d].s}」`);
      if (hard !== /书上算凶|时冲/.test(await tripHour(d, '06:30')) || (said[d] && hard !== /书上算凶|时冲/.test(line))) bad.push(`${who} ${d} 6 点半：${said[d]?.s}｜${line}｜${await tripHour(d, '06:30')}`);
      const rest = /(\d+)–(\d+) 点找地方歇/.exec(said[d]?.s ?? ''); if (rest && +rest[2] - +rest[1] > 4) bad.push(`${d} 歇一整天：${said[d].s}`);
    }
  }
  expect(bad.slice(0, 30)).toEqual([]);
  expect(both).toBeGreaterThan(0); expect(slow).toBeGreaterThan(0);
}, 900_000);

it('照原样打开：首页那句、时辰盘「出远门」同一份；过了钟点不再说几点走（y25m-1、2、10）', async () => {
  await setup();
  let k = 0;
  const open = (at: string, birth: string | undefined, drive?: object | null) => { vi.setSystemTime(new Date(`${at}:00+08:00`)); return see('#/today', { member: true, tag: `b7f${k++}`, ...(birth ? { jia: { name: '我', single: true, birth } as never } : {}), ls: drive ? { 'huangli.drive.v1': drive } : {}, act: tap(/哪个时辰好|时辰/) } as never); };
  const list = (t: string) => [...zhisOf([...t.matchAll(/避开([ \d–、]+)点/g)].map((m) => m[1]).join())].filter((z) => !'子丑寅'.includes(z)).sort().join(''), road = (p: { lines: string[] }) => p.lines.slice(p.lines.indexOf('出远门') + 1)[0] ?? '';
  for (const d of ['2026-12-30', '2027-01-02', '2027-01-04']) for (const birth of [undefined, '1985-06-15']) {
    const off = await open(`${d}T05:40`, birth), on = await open(`${d}T05:40`, birth, CARS.出车), head = on.lines.find((l) => /跑长途避开/.test(l) && !/^出远门/.test(l)) ?? '';
    const hours = todayZiliao(d).hours as ZiliaoHour[], must = mustOf(hours).sort().join('');
    for (const [where, t] of [['首句', head], ['时辰盘', road(on)]]) expect(list(t.split(/。你/)[0]), `${d} ${birth} ${where}「${t}」`).toBe(must);
    if (!birth) expect(list(road(off)), `${d} 没设出车「${road(off)}」`).toBe(must);
    expect(on.txt).not.toMatch(/没有特别要避的钟点/);
  }
  const late = await open('2026-12-30T10:05', '1985-06-15', CARS.出车);
  expect(late.txt).not.toMatch(/6\s*点半走，/);
  expect(late.txt).toMatch(/6\s*点半走的，15–19\s*点找地方歇一歇/);
  const jie = await open('2027-01-05T05:40', '1985-06-15', CARS.出车);
  expect(jie.txt).not.toMatch(/书上算凶/); // 盘上那格写着「不算」
}, 300_000);

it('说了自己「一个人」的，合婚、起名不排头两格（y52m）', () => {
  expect(toolTop(true).slice(0, 2)).toEqual(['chuxing', 'wojia']); expect(toolTop(true)).toHaveLength(4); expect(toolTop(false)).toEqual([...TOOL_TOP]);
});

it('房子朝向配日子：只填了一方的，只说那一位不相冲，没填的写明没算', async () => {
  const run = async (jia: Jia) => (await see('#/tuisuan/zuoxiang', { member: true, jia, tag: 'half', act: async (c: HTMLElement) => {
    for (let i = 0; i < 500 && !c.querySelector('.dj-tool select'); i++) await new Promise((ok) => setTimeout(ok, 20));
    const sel = [...c.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'anchuang'))!;
    fireEvent.change(sel, { target: { value: 'anchuang' } });
    fireEvent.change([...c.querySelectorAll<HTMLInputElement>('.dj-tool input[type=date]')].at(-1)!, { target: { value: '2027-01-08' } });
    fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '看结果')!);
    for (let i = 0; i < 200 && !/月可选的日子/.test(c.textContent ?? ''); i++) await new Promise((ok) => setTimeout(ok, 20));
  } })).txt;
  const half = await run({ birth: '1985-06-15', shan: '子' } as Jia), both = await run({ birth: '1985-06-15', nvBirth: '1987-03-02', shan: '子' } as Jia);
  expect(half).toMatch(/和丈夫不相冲/); expect(half).not.toMatch(/和我家不相冲/); expect(half).toMatch(/妻子没填生日，没算/);
  expect(both).toMatch(/和我家不相冲/); expect(both).not.toMatch(/没填生日，没算/);
}, 90_000);
