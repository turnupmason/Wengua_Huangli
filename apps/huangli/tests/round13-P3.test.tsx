/** 30 天验收第三轮「选日子」（D-0042 第八节，编号见 liu30/gai3.md P 组和「补二」）。 */
process.env.TZ = 'Asia/Shanghai';
import { answerTeaser } from '../server/almanac';
import { goneToday } from '../src/domain/decisive';
import { cutSlow } from '../src/domain/forMe';
import { searchEvents } from '../src/domain/eventSearch';
import { SLOW_CUT, kaigongSay, nearBest, nearSay, nextSpring } from '../src/domain/nearBest';
import { prepOf, stageAt } from '../src/domain/nextThing';
import { cardRows, type CardOpts } from '../src/domain/pickCard';
import { notices } from '../src/domain/remind';
import { aheadDay } from '../src/services/ahead';
import { fetchOften, type Teaser } from '../src/services/api';
import { goodDays, hairSkip } from '../src/services/goodDays';
import { beforeDays } from '../src/services/guonian';
import { cutNote, noCutFrom } from '../src/services/homePlan';
import { addPicked } from '../src/services/picked';
import { pickDefaults } from '../src/services/pickArgs';
import { weekOfDays } from '../src/services/week';
import { useSoon } from '../src/ui/TodayView';
import { renderHook } from '@testing-library/react';
import { see, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, h = 10) => vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:00:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-22'); });
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const gap = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 864e5;
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const teaser = (o: Record<string, string>) => answerTeaser((k) => o[k] ?? null, new Date()).body as Teaser;

describe('理发按生日：几页一个结论（N03-12、L04-H、L02-J、L03-K）', () => {
  it('几个生日 × 60 天：首页、这一周、过年安排、选日子推的是同一天，不宜剪的不推', async () => {
    const bad: string[] = [];
    for (const birth of ['1996-08-17', '1998-04-12', '1993-11-02', '2001-01-30']) {
      const jia = { single: true as const, birth };
      const { pickDefaults } = await import('../src/services/pickArgs');
      for (let i = 0; i < 60; i++) {
        const day = plus('2026-12-22', i);
        at(day, 9);
        const { zhu } = pickDefaults('titou', jia, day);
        const all = (await goodDays(day, 16, [{ e: 'titou', zhu }], birth)).titou!;
        const os = [...(await fetchOften(day, 8, [{ e: 'titou', zhu }])).days, ...(await fetchOften(plus(day, 8), 8, [{ e: 'titou', zhu }])).days];
        const home = nearBest(os.map((x) => ({ d: x.date, tier: x.tiers[0].tier, none: x.tiers[0].none || hairSkip(x.date, 1).length > 0 || (x.date === day && goneToday('titou', x.tiers[0], 9)), slow: cutSlow(birth, x.date) })));
        const no = (where: string, d?: string) => { if (d && cutSlow(birth, d)) bad.push(`${birth} ${day} ${where} 推了不宜剪的 ${d}`); };
        const near = all.find((x) => /最近的|挑这天/.test(x.note))?.date;
        no('首页', home?.d); no('首页更好', home?.best?.d); all.filter((x) => x.top).forEach((x) => no('标的', x.date));
        if (home && near && near !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，列的 ${near}`);
        for (const x of all) if (!!x.slow !== cutSlow(birth, x.date) || (x.slow && !x.note.includes(SLOW_CUT))) bad.push(`${birth} ${day} ${x.date} 没写明`);
        const t = teaser({ m: day.slice(0, 7), e: 'titou', from: day, h: '9', scope: 'now', ...(zhu ? { gz: zhu.gz! } : {}), skip: hairSkip(`${day.slice(0, 7)}-01`, 62, birth).join() });
        const some = all.some((x) => !x.slow && x.date.startsWith(day.slice(0, 7)));
        if (some) { no('选日子头一行', t.lead?.date); no('选日子最好', t.best?.date); no('选日子最近', t.near?.date); no('选日子周末', t.weekend?.date); }
        if (home && /吉/.test(home.t) && home.d.startsWith(day.slice(0, 7)) && ![t.lead?.date, t.near?.date].includes(home.d)) bad.push(`${birth} ${day} 首页 ${home.d}，选日子 ${t.lead?.date}／${t.near?.date}`);
        if (i % 5 === 0 && new Date(day).getUTCDay() /* 周日看的是下周 */) {
          const w = (await weekOfDays(day, jia)).things.find((x) => x.event === 'titou')!;
          const wd = w.days.find((x) => /最近的|挑这天/.test(x.note))?.date;
          if (home && wd && wd !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，这一周 ${wd}`);
          if (day < '2027-02-04') { const b = (await beforeDays(day, '2027-02-05', jia)).titou!; const bd = b.find((x) => /最近的|挑这天/.test(x.note))?.date; if (home && bd && bd !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，过年安排 ${bd}`); if (b.some((x) => x.date > '2027-02-04')) bad.push(`${day} 过年安排列了除夕`); }
        }
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 600_000);
  it('提醒里不宜剪的日子也是同一处；不写「慢半拍」', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth: '1996-08-17' }] }));
    expect(noCutFrom('2026-12-22')).toEqual(hairSkip('2026-12-22', 41, '1996-08-17').filter((d) => cutSlow('1996-08-17', d)));
    at('2027-01-21');
    const t = await face('#/pick?e=titou', { jia: { single: true, birth: '1996-08-17' } });
    expect(t).not.toMatch(/慢半拍/);
    expect(t).toContain(SLOW_CUT);
  });
  it('「该理发了」提醒也让开按生日不宜剪的日子，和理发页同一天', async () => {
    let skipped = 0;
    for (const birth of ['1996-08-17', '1998-04-12', '1993-11-02']) for (let i = 0; i < 28; i += 3) {
      localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth }] }));
      const cut = plus('2026-12-23', i); addPicked('titou', cut);
      const [n] = await cutNote('2026-12-22'), said = /&d=(.+)$/.exec(n.hash)?.[1];
      const good = (await goodDays(plus(cut, 21), 8, [{ e: 'titou', zhu: pickDefaults('titou', { single: true, birth }, '2026-12-22').zhu }], birth)).titou!;
      expect(said, `${birth} ${cut}`).toBe(good.find((d) => !d.slow)?.date);
      if (said) expect(cutSlow(birth, said), `${birth} ${cut}`).toBe(false);
      if (good[0]?.slow) skipped++;
    }
    expect(skipped).toBeGreaterThan(0);
  }, 60_000);
  it('刚剪过的，过年安排不推三周内的（L03-O）', async () => {
    at('2027-01-21', 15);
    const t = await face('#/guonian', { ls: { 'huangli.picked.v1': { titou: '2027-01-20' }, 'huangli.after.v1': { '理发|2027-01-20': 'seen' } } });
    expect(t).toMatch(/1月20日刚剪过，年前不用再剪/);
    expect(t).not.toMatch(/理发[^搬]*1月2\d日（周/);
  });
});

describe('首页那一侧（页面上真用的那一份）', () => {
  it('几个生日 × 60 天：首页理发推的和「这一周」列的同一天，都不是按生日不宜剪的', async () => {
    const bad: string[] = [];
    for (const birth of ['1996-08-17', '1998-04-12', '2001-01-30']) {
      const jia = { single: true as const, birth };
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', ...jia }] }));
      const { zhu } = pickDefaults('titou', jia, '2026-12-22');
      for (let i = 0; i < 60; i++) {
        const day = plus('2026-12-22', i);
        at(day, 9);
        const near = (await goodDays(day, 16, [{ e: 'titou', zhu }], birth)).titou!.find((x) => /最近的|挑这天/.test(x.note))?.date;
        const { result, unmount } = renderHook(() => useSoon(day, ['titou'], 0));
        await vi.waitFor(() => { if (result.current.at('titou') === undefined) throw Error('还在取'); }, 8000);
        const d = result.current.at('titou')?.d;
        unmount();
        if (!d || cutSlow(birth, d)) bad.push(`${birth} ${day} 首页推了 ${d}`);
        if (near && near !== d) bad.push(`${birth} ${day} 首页 ${d}，这一周 ${near}`);
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 600_000);
  it('今天理发是吉、按生日不宜剪：常看底下写明，不写「慢半拍」；接着看写「最近…，更好的…」', async () => {
    at('2027-01-21');
    const t = await face('#/today', { jia: { single: true, birth: '1996-08-17' } });
    if (cutSlow('1996-08-17', '2027-01-21')) expect(t).toContain(SLOW_CUT);
    expect(t).not.toMatch(/慢半拍/);
  });
});

describe('等不了的事、年后开工、过年（N02-1、N02-2、N02-4、N05-3）', () => {
  const o: CardOpts = { month: '2026-12', today: '2026-12-23', soon: '2026-12-23', weekend: () => false };
  it('提车头一个答案在两周内，更好的写后面；婚嫁、搬家照旧', () => {
    at('2026-12-23', 8);
    const q = { m: '2026-12', from: '2026-12-23', e: 'qiyue' };
    const t = { ...teaser({ ...q, scope: 'now' }), year: teaser({ ...q, scope: 'year' }).year };
    const [a, b] = cardRows(t, o);
    expect([a.day.date, a.day.tier, b.day.date, b.pre]).toEqual(['2026-12-23', '平', '2027-03-29', '更好的：']);
    expect(cardRows(t, { ...o, soon: undefined })[0].day.date).toBe('2027-03-29');
  });
  it('点到凶日，换到后面最近能办的那天', async () => {
    at('2026-12-23', 8);
    const t = await face('#/pick?e=qiyue&m=2026-12&d=2026-12-25', { ls: { 'huangli.said': { e: 'qiyue', w: '提新车' } } });
    expect(t).toMatch(/换到 12月30日（周三），平/);
  });
  it('年后开工：先答初四到初八，点进去从正月初一起，不推清明', async () => {
    const now = new Date('2027-01-05T04:00:00Z');
    for (const q of ['年后开工', '年后开门', '开年', '节后复工']) expect(searchEvents(q, now).none, q).toMatch(/^年后开工、开门多在初四到初八.*初四2月9日（周二）.*初八2月13日/);
    expect(kaigongSay('2027-02-20')).toContain('初八2028年'.slice(0, 2));
    at('2027-01-05', 12);
    const t = await face('#/pick?e=kaiye&m=2027-02', { ls: { 'huangli.said': { e: 'kaiye', w: '年后开工' } } });
    expect(t.indexOf('初四2月9日')).toBeGreaterThan(-1);
    expect(t).not.toMatch(/清明|4月5日/);
    expect(t).not.toMatch(/2月[1-5]日（周.）\s*(上吉|次吉|平)/);
  });
  it('问过年的先到「过年安排」；别的事不抢', () => {
    const now = new Date('2027-01-05T04:00:00Z');
    for (const q of ['过年', '过年怎么拜', '过年安排', '除夕', '年初一', '拜年', '办年货', '除夕拜神', '年廿八洗邋遢', '大年三十']) expect(searchEvents(q, now).link?.href, q).toBe('#/guonian');
    expect(searchEvents('除夕拜神', now).none).toMatch(/^除夕是2027年2月5日/);
    for (const q of ['谢灶', '送灶', '小年']) expect(searchEvents(q, now).link?.href, q).toBe('#/today?d=2027-01-30');
    expect(searchEvents('过年回家', now).hits[0].id).toBe('chuxing');
    expect(searchEvents('摆寿酒', now).hits[0].id).toBe('yanke');
  });
  it('腊月初一到元宵，选日子和「我的」有一行过年安排；平常没有', async () => {
    at('2027-01-21');
    for (const h of ['#/pick', '#/pick?e=banjia', '#/wode']) expect(await face(h), h).toMatch(/过年安排：北方小年还有 9 天/);
  });
  it('过了元宵就没有那一行', async () => {
    at('2027-03-21');
    expect((await face('#/pick', { tag: '三月' })).split('\n').filter((x) => /过年安排/.test(x))).toEqual([]);
    expect([nextSpring('2027-02-13'), nextSpring('2027-02-14'), nextSpring('2027-02-20', 15)]).toEqual(['2027-02-06', '2028-01-26', '2027-02-06']);
  });
});

describe('早早定下的大事：现在就有得办（N04-1）', () => {
  it('婚礼、搬家、开业：离得多远说哪一段；头一条一周内，中间不断一百天', () => {
    expect([200, 90, 45, 7, 1].map((n) => stageAt(prepOf('婚礼')!, n)![0])).toEqual(['现在就能办的', '提前三个月', '提前一个半月', '提前几天备好', '前一晚']);
    expect(prepOf('婚礼')!.now![0]).toMatch(/酒店/);
    for (const name of ['婚礼', '搬家', '开业']) for (const n of [95, 150, 240, 360]) {
      const p = prepOf(name)!, date = plus('2026-12-23', n);
      const xs = notices({ picked: true }, '2026-12-23T21:43', { days: [], picked: [{ name, date, hash: '', set: '2026-12-23', ...p }] }).map((x) => x.at.slice(0, 10));
      expect(gap(xs[0], '2026-12-23'), `${name} ${n}`).toBeLessThanOrEqual(7);
      expect(Math.max(...xs.slice(1).map((d, i) => gap(d, xs[i]))), `${name} ${n} ${xs}`).toBeLessThan(100);
    }
  });
  it('今日页点开只露当下那一段', async () => {
    at('2026-12-29');
    const t = await face('#/today', { ls: { 'huangli.picked.v1': { jiaqu: '2027-05-22' } }, act: async (c) => { await tap(/婚礼\s*还有/)(c); await vi.waitFor(() => { if (!/现在就能办的/.test(c.textContent ?? '')) throw Error(c.querySelector('.next-more, .today-picked')?.textContent ?? '没开'); }, 8000); } });
    expect(t).toMatch(/现在就能办的/);
    expect(t).toMatch(/酒店或场地先订下来/);
    expect(t).not.toMatch(/请帖发出去|提前三个月/);
  });
});

describe('首页「接着看」和点进去的卡（16-K、N01-11、N02-1）', () => {
  it('搬家：两边都写最近、更好的；入职不推周末；提车先给最近能办的', async () => {
    const card = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${'日一二三四五六'[new Date(d).getUTCDay()]}）`;
    let two = 0;
    for (const e of ['banjia', 'kaiye', 'shangren', 'qiyue', 'chuxing'] as const) for (const day of ['2026-12-29', '2027-01-05', '2027-02-24']) {
      at(day, 8);
      const jia = { single: true as const, birth: '1997-05-20', sex: '男' as const };
      const h = (await aheadDay(day, e, jia))!;
      const t = await face(`#/pick?e=${e}&m=${day.slice(0, 7)}`, { tag: day, jia });
      const title = t.split('\n').find((x) => /的?好日子/.test(x) && /这个月/.test(x)) ?? '';
      if (h.best && h.t !== '平') { two++; expect(title, `${e} ${day}`).toContain(nearSay(h, card)); }
      expect(t, `${e} ${day} ${h.d}`).toContain(card(h.d));
      if (e === 'shangren' || e === 'qiyue') expect(new Date(h.d).getUTCDay() % 6, `${e} ${day} ${h.d}`).not.toBe(0);
    }
    expect(two).toBeGreaterThan(0);
  }, 120_000);
});
