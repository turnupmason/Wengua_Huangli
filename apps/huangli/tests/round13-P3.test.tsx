/** 30 天验收第三轮「选日子」（D-0042 第八节，编号见 liu30/gai3.md P 组和「补二」）。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { answerTeaser } from '../server/almanac';
import { goAnyway } from '../src/domain/calendarShare';
import { goneToday, movedSay } from '../src/domain/decisive';
import { openDays } from '../src/domain/forMe';
import { mingSay } from '../src/domain/plain';
import { searchEvents } from '../src/domain/eventSearch';
import { springSkip, kaigongSay, nearBest, nextSpring } from '../src/domain/nearBest';
import { prepOf, stageAt } from '../src/domain/nextThing';
import { cardRows, type CardOpts } from '../src/domain/pickCard';
import { notices } from '../src/domain/remind';
import { aheadDay, bedSpan } from '../src/services/ahead';
import { forMeDays } from '../src/services/forMe';
import { holdDay } from '../src/services/homeLine';
import { comingDates } from '../src/services/picked';
import { fetchOften, type Teaser } from '../src/services/api';
import { goodDays } from '../src/services/goodDays';
import { beforeDays } from '../src/services/guonian';
import { cutNote } from '../src/services/homePlan';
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
/** 屏上碰到 re 的几行，断言失败时看得见是哪一句。 */
const hit = (t: string, re: RegExp) => t.split('\n').filter((x) => re.test(x));
const teaser = (o: Record<string, string>) => answerTeaser((k) => o[k] ?? null, new Date()).body as Teaser;

describe('理发按生日：几页一个结论（N03-12、L04-H、L02-J、L03-K）', () => {
  it('几个生日 × 60 天：首页、这一周、过年安排、选日子推的是同一天，都是按出生年算过的那个等级', async () => {
    const bad: string[] = [];
    for (const birth of ['1996-08-17', '1998-04-12', '1993-11-02', '2001-01-30']) {
      const jia = { single: true as const, birth };
      const { pickDefaults } = await import('../src/services/pickArgs');
      for (let i = 0; i < 60; i++) {
        const day = plus('2026-12-22', i);
        at(day, 9);
        const { zhu } = pickDefaults('titou', jia, day);
        const all = (await goodDays(day, 16, [{ e: 'titou', zhu }])).titou!;
        const os = [...(await fetchOften(day, 8, [{ e: 'titou', zhu }])).days, ...(await fetchOften(plus(day, 8), 8, [{ e: 'titou', zhu }])).days];
        const home = nearBest(os.map((x) => ({ d: x.date, tier: x.tiers[0].tier, none: x.tiers[0].none || springSkip('titou', x.date, 1).length > 0 || (x.date === day && goneToday('titou', x.tiers[0], 9)) })));
        const near = all.find((x) => /最近的/.test(x.note))?.date;
        if (home && near && near !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，列的 ${near}`);
        const t = teaser({ m: day.slice(0, 7), e: 'titou', from: day, h: '9', scope: 'now', ...(zhu ? { gz: zhu.gz! } : {}), skip: springSkip('titou', `${day.slice(0, 7)}-01`, 62).join() });
        if (home && /吉/.test(home.t) && home.d.startsWith(day.slice(0, 7)) && ![t.lead?.date, t.near?.date].includes(home.d)) bad.push(`${birth} ${day} 首页 ${home.d}，选日子 ${t.lead?.date}／${t.near?.date}`);
        if (i % 5 === 0 && new Date(day).getUTCDay() /* 周日看的是下周 */) {
          const w = (await weekOfDays(day, jia)).things.find((x) => x.event === 'titou')!;
          const wd = w.days.find((x) => /最近的/.test(x.note))?.date;
          if (home && wd && wd !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，这一周 ${wd}`);
          if (day < '2027-02-04') { const b = (await beforeDays(day, '2027-02-05', jia)).titou!; const bd = b.find((x) => /最近的/.test(x.note))?.date; if (home && bd && bd !== home.d) bad.push(`${birth} ${day} 首页 ${home.d}，过年安排 ${bd}`); if (b.some((x) => x.date > '2027-02-05' || (x.date === '2027-02-05' && !/店多半早关/.test(x.note)))) bad.push(`${day} 过年安排列了年后的，或者除夕没写店关得早`); }
        }
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 600_000);
  it('「该理发了」提醒和理发页同一天', async () => {
    for (const birth of ['1996-08-17', '1998-04-12', '1993-11-02']) for (let i = 0; i < 28; i += 3) {
      localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth }] }));
      const cut = plus('2026-12-23', i); addPicked('titou', cut);
      const [n] = await cutNote('2026-12-22'), said = /&d=([\d-]+)/.exec(n.hash)?.[1];
      const good = (await goodDays(plus(cut, 21), 24, [{ e: 'titou', zhu: pickDefaults('titou', { single: true, birth }, '2026-12-22').zhu }])).titou!.filter((x, _i, xs) => x.date !== '2027-02-05' || xs.length === 1); // 除夕店关得早，有别的就不推它
      expect(said, `${birth} ${cut}`).toBe((good.find((x) => x.date <= plus(good[0].date, 7) && new Date(x.date).getUTCDay() % 6 === 0 && !['2027-02-14', '2027-02-20'].includes(x.date) /* 调休上班 */) ?? good[0])?.date); // 七天内有周末先给周末（r02-O）
    }
  }, 60_000);
  it('刚剪过的，过年安排不推三周内的（L03-O）', async () => {
    at('2027-01-21', 15);
    const t = await face('#/guonian', { ls: { 'huangli.picked.v1': { titou: '2027-01-20' }, 'huangli.after.v1': { '理发|2027-01-20': 'seen' } } });
    expect(t).toMatch(/1月20日刚剪过，年前不用再剪/);
    expect(t).not.toMatch(/理发[^搬]*1月2\d日（周/);
  });
});

describe('首页那一侧（页面上真用的那一份）', () => {
  it('几个生日 × 60 天：首页理发推的和「这一周」列的同一天', async () => {
    const bad: string[] = [];
    for (const birth of ['1996-08-17', '1998-04-12', '2001-01-30']) {
      const jia = { single: true as const, birth };
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', ...jia }] }));
      const { zhu } = pickDefaults('titou', jia, '2026-12-22');
      for (let i = 0; i < 60; i++) {
        const day = plus('2026-12-22', i);
        at(day, 9);
        const near = (await goodDays(day, 16, [{ e: 'titou', zhu }])).titou!.find((x) => /最近的/.test(x.note))?.date;
        const { result, unmount } = renderHook(() => useSoon(day, ['titou'], 0));
        await vi.waitFor(() => { if (result.current.at('titou') === undefined) throw Error('还在取'); }, 8000);
        const d = result.current.at('titou')?.d;
        unmount();
        if (!d) bad.push(`${birth} ${day} 首页推了 ${d}`);
        if (near && near !== d) bad.push(`${birth} ${day} 首页 ${d}，这一周 ${near}`);
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 600_000);
  it('理发只有一把尺子：出生年算过是吉的那天，哪一页都不再说「按你的生日换一天」（N03-16、N03-17）', async () => {
    for (const [birth, d] of [['1996-05-10', '2027-01-26'], ['1996-08-17', '2027-01-21'], ['1998-04-12', '2027-01-26']]) for (const member of [false, true]) {
      at('2027-01-20');
      const jia = { single: true as const, birth };
      for (const h of ['#/today', '#/pick?e=titou', `#/pick?e=titou&m=2027-01&d=${d}`, '#/zhou', '#/guonian']) expect(await face(h, { jia, member }), h).not.toMatch(/按你的生日换|慢半拍/);
    }
  }, 120_000);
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
    expect(t).toMatch(/换到12月30日（周三），平/);
  });
  it('年后开工：先答初四到初八，点进去从正月初一起，不推清明', async () => {
    const now = new Date('2027-01-05T04:00:00Z');
    for (const q of ['年后开工', '年后开门', '开年', '节后复工']) expect(searchEvents(q, now).none, q).toMatch(/^年后开工、开门多在初四到初八.*初四2月9日（周二）.*初八2月13日/);
    expect(kaigongSay('2027-02-20')).toContain('初八2028年'.slice(0, 2));
    at('2027-01-05', 12);
    const t = await face('#/pick?e=kaiye&m=2027-02', { ls: { 'huangli.said': { e: 'kaiye', w: '年后开工' } } });
    expect(t).toMatch(/正月初六[\s\S]*2月11日/); // 第四轮 N21-1：按先后列，不再只说初四到初八
    expect(t).not.toMatch(/清明|4月5日/);
    expect(t).not.toMatch(/2月[1-5]日（周.）\s*(上吉|次吉|平)/);
  });
  it('问过年的先到「过年安排」；别的事不抢', () => {
    const now = new Date('2027-01-05T04:00:00Z');
    for (const q of ['过年', '过年怎么拜', '过年安排', '除夕', '年初一', '拜年', '办年货', '除夕拜神', '大年三十']) expect(searchEvents(q, now).link?.href, q).toBe('#/guonian');
    expect(searchEvents('年廿八洗邋遢', now).link?.href).toBe('#/guonian'); // 单子上补了廿八（盲审六）
    expect(searchEvents('腊月廿六', now).link?.href ?? '').not.toBe('#/guonian'); // 单子上没有的，不带过去（盲审六 x16m-10）
    expect(searchEvents('除夕拜神', now).none).toMatch(/^除夕是2027年2月5日/);
    // 第三十三批 H2（r17h-2）：过年做的事一律带到过年安排，公历哪天写在话里（北方廿三、南方廿四两天都写），不再只带到廿三那一天
    for (const q of ['谢灶', '送灶', '小年']) { const r = searchEvents(q, now); expect(r.link?.href, q).toBe('#/guonian'); expect(r.none, q).toMatch(/2027年1月30日（周六）.*2027年1月31日（周日）/); }
    expect(searchEvents('过年回家', now).hits[0].id).toBe('chuxing');
    expect(searchEvents('摆寿酒', now).hits[0].id).toBe('yanke');
  });
  it('冬至到元宵，选日子和「我的」有一行过年安排；平常没有', async () => {
    at('2027-01-21');
    for (const h of ['#/pick', '#/pick?e=banjia', '#/wode']) expect(await face(h), h).toMatch(/过年安排\s*北方小年还有 9 天，除夕还有 15 天/);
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
      if (h.best && !h.best.work && h.t !== '平') { two++; expect(title, `${e} ${day}`).not.toBe(''); expect(t, `${e} ${day}`).toMatch(new RegExp(`${card(h.best.d).replace(/[（）]/g, '.')}|${card(h.best.d).replace(/（.*/, '')}(?:除夕也是${h.best.t}|(?:、|等)[^\\n]*也行|也行|更好)`)); } // 除夕那天收在头一行下面说「赶着回家的，2月5日除夕也是上吉」； 第三十三批：标题不再念日子，两天各占卡上一行
      expect(t, `${e} ${day} ${h.d}`).toContain(card(h.d));
      if (e === 'shangren' || (e === 'qiyue' && !h.best?.work /* 另写了上班日 */)) expect(new Date(h.d).getUTCDay() % 6, `${e} ${day} ${h.d}`).not.toBe(0);
    }
    expect(two).toBeGreaterThan(0);
  }, 120_000);
  it('屏上那句也一样：首页说 1月14日，点进去就是1月14日', async () => {
    at('2027-01-05', 7);
    const jia = { single: true as const, birth: '2004-08-12' };
    const ls = { 'huangli.last.v1': 'shangren' };
    const act = async (c: HTMLElement) => { await vi.waitFor(() => { if (!/接着看入职：/.test(c.textContent ?? '')) throw Error('没出来'); }, 10_000); };
    const home = hit(await face('#/today', { jia, ls, act }), /接着看入职/).join('');
    expect(home).toMatch(/接着看入职：1月14日（周四）/);
    expect(await face('#/pick?e=shangren&m=2027-01', { jia, tag: '点进去' })).toMatch(/1月14日（周四） 次吉/);
  });
});

describe('定了的、办完的不再推别的天（N01-9、03-D、16-G、16-H）', () => {
  const REC = /就定这天|这个月(还有|往后)|等不及的|最近的好日子|最好的一天/;
  it('从日历点回来、从头进来：只说这件事；点「换一天」才推', async () => {
    at('2027-01-05', 7);
    const cal = await face('#/pick?e=shangren&d=2027-01-05&from=cal&n=入职');
    expect(cal).toMatch(/入职.*照常去/s);
    expect(hit(cal, REC)).toEqual([]);
    const ls = { 'huangli.picked.v1': { chuxing: '2027-02-05' }, 'huangli.picked.info.v1': { 'chuxing|2027-02-05': { n: '回老家' } } };
    const own = await face('#/pick?e=chuxing', { ls });
    expect(own).toMatch(/回老家已定 2月5日/);
    expect(hit(own, REC)).toEqual([]);
    const this1 = await face('#/pick?e=chuxing&m=2027-01', { ls });
    expect(this1).toMatch(/回老家已定 2月5日（周五）。/);
    expect(hit(this1, REC)).toEqual([]);
    expect(await face('#/pick?e=chuxing&m=2027-01', { ls, act: tap(/^换一天$/) })).toMatch(/这个月(还有|往后)|最近的好日子/);
  });
  it('点「换一天」：先说原来那天还定着、怎么才算换，给一条「不换了」回去的路（第三十批：原来点了只见整屏换了样）', async () => {
    at('2027-01-05', 7);
    const ls = { 'huangli.picked.v1': { chuxing: '2027-02-05' }, 'huangli.picked.info.v1': { 'chuxing|2027-02-05': { n: '回老家' } } };
    const swap = await face('#/pick?e=chuxing', { ls, act: tap(/^换一天$/) });
    expect(swap).toMatch(/回老家还定在2月5日（周五）。在下面另挑一天，点了「换成」才换。/);
    expect(swap).toMatch(/不换了/);
    expect(swap).not.toMatch(/回老家已定 2月5日/); // 盖章那张卡收起来了，日子没动
    expect(JSON.parse(localStorage.getItem('huangli.picked.v1')!)).toEqual({ chuxing: '2027-02-05' });
    const back = await face('#/pick?e=chuxing', { ls, act: async (c) => { await tap(/^换一天$/)(c); await tap(/^不换了$/)(c); } });
    expect(back).toMatch(/回老家已定 2月5日/);
    expect(back).not.toMatch(/还定在/);
  });
  it('点了「已经办完了」没答就走：选日子、首页接着问三天；不再推下一天，别的日子不写「办完了」', async () => {
    at('2027-01-05', 21);
    const ls = { 'huangli.picked.v1': { banjia: '2027-01-02' }, 'huangli.after.v1': { '搬家|2027-01-02': 'done:2027-01-05' } };
    const t = await face('#/pick?e=banjia', { ls });
    expect(t).toMatch(/1月2日搬家，顺利吗？[^]*还要再搬的，点\s*再挑一天/);
    expect(hit(t, REC)).toEqual([]);
    expect(t.match(/办完了/g) ?? []).toHaveLength(1);
    expect(await face('#/pick?e=banjia', { ls, act: tap(/^顺利$/) })).toMatch(/搬完了，先歇一歇[^]*接下来/);
    expect(await face('#/pick?e=banjia', { ls, act: async (c) => { await tap(/^再挑一天$/)(c); await vi.waitFor(() => expect(c.textContent).toMatch(/这个月(还有|往后)/), 8000); } })).toMatch(/1月23日/);
    expect(await face('#/today', { ls })).toMatch(/1月2日搬家，顺利吗？/);
    at('2027-01-08', 21);
    const late = await face('#/pick?e=banjia', { ls, tag: '过三天' });
    expect(late).toMatch(/搬完了/);
    expect(late).not.toMatch(/顺利吗/);
    expect(await face('#/today', { ls, tag: '过三天' })).not.toMatch(/顺利吗/);
  });
  it('会员也一样', async () => {
    at('2027-01-05', 21);
    const t = await face('#/pick?e=banjia', { member: true, ls: { 'huangli.picked.v1': { banjia: '2027-01-02' }, 'huangli.after.v1': { '搬家|2027-01-02': 'ok' } } });
    expect(t).toMatch(/搬完了/);
    expect(hit(t, /就定这天|本月最好|^看候选$/)).toEqual([]);
  });
});

const store2 = (ls: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
/** 会员、免费的月历上，那天的格子写没写等级。 */
const stamped = (el: Element) => [...el.querySelectorAll<HTMLElement>('.alm-cell')].filter((c) => /[平吉凶]/.test(c.textContent ?? '')).map((c) => c.dataset.date!);
const cardDates = (el: Element, year = 2027) => [...el.querySelectorAll('.pick-sum-row')].map((r) => /(\d+)月(\d+)日/.exec(r.textContent ?? '')).filter(Boolean).map((m) => `${+m![1] >= 12 ? year - 1 : year}-${m![1].padStart(2, '0')}-${m![2].padStart(2, '0')}`);

describe('卡上写的日子，月历上都标着（L03-K、r02-G、N04-2）', () => {
  it('理发、搬家、安床、出行：卡上每一行在当月的格子里都有等级', async () => {
    at('2027-01-05', 15);
    for (const e of ['titou', 'banjia', 'anchuang', 'chuxing', 'qiyue']) {
      const { el } = await see(`#/pick?e=${e}&m=2027-01`, { tag: '盖章' });
      const on = stamped(el), want = cardDates(el).filter((d) => d.startsWith('2027-01'));
      expect(want.length, e).toBeGreaterThan(0);
      for (const d of want) expect(on, `${e} ${d}`).toContain(d);
    }
  }, 60_000);
});

describe('婚床（N04-2～5）', () => {
  const jia = { birth: '1999-03-10', nvBirth: '2000-04-20' }, ls = { 'huangli.picked.v1': { jiaqu: '2027-05-22' }, 'huangli.couple': { bride: '辰', groom: '卯' } };
  it('只给婚礼前一个月里的，冲新人属相的让开；首页那天和点进去的一样，月历上标出来', async () => {
    at('2026-12-29');
    const span = (store2(ls), bedSpan(jia, '2026-12-29'))!;
    expect(span).toMatchObject({ wed: '2027-05-22', from: '2027-04-22', to: '2027-05-21' });
    expect(new Set(Object.values(span.hit).flatMap((x) => x.split('、')))).toEqual(new Set(['新娘', '新郎', '婚礼那天'])); // 第七轮 y03m-5：新床忌冲嫁日，和日课单一起让开
    const h = (await aheadDay('2026-12-29', 'anchuang', jia))!;
    for (const d of [h.d, h.best?.d].filter((x): x is string => !!x)) { expect(d >= span.from && d <= span.to, d).toBe(true); expect(span.hit[d]).toBeUndefined(); }
    const p = await see('#/pick?e=anchuang&m=2027-05', { jia, ls }), t = p.face.join('\n');
    expect(t).toMatch(/婚礼定在\s*5月22日/);
    expect(t).toMatch(/只给婚礼前一个月里的/);
    const rows = cardDates(p.el);
    expect(rows.length).toBeGreaterThan(0);
    for (const d of rows) { expect(d <= span.to, d).toBe(true); expect(span.hit[d], d).toBeUndefined(); if (d.startsWith('2027-05')) expect(stamped(p.el)).toContain(d); }
  }, 60_000);
  it('没定婚礼的、翻到别的月的，照常挑', async () => {
    at('2026-12-29');
    expect((store2({}), bedSpan(jia, '2026-12-29'))).toBeUndefined();
    expect(await face('#/pick?e=anchuang&m=2027-01', { jia, ls })).toMatch(/看婚礼前的/);
    expect(await face('#/pick?e=anchuang&m=2027-01', { jia, tag: '没婚礼' })).not.toMatch(/婚礼/);
  });
  it('服务端：to 以后的一天也不给', () => {
    at('2026-12-29');
    const o = { m: '2027-05', e: 'anchuang', from: '2027-04-22', scope: 'now' };
    const t = teaser({ ...o, to: '2027-05-21' });
    for (const d of [t.best, t.lead, t.near, t.weekend]) if (d) expect(d.date <= '2027-05-21', d.date).toBe(true);
    expect(answerTeaser((k) => ({ ...o, to: '乱写' } as Record<string, string>)[k] ?? null, new Date()).status).toBe(400);
  });
});

describe('只有一地通书才避的（r14-G、N04-6）', () => {
  const jia = { birth: '1999-03-10', nvBirth: '2000-04-20' };
  it('推荐的那几行不写披麻日、厌对，另起一行点开说', async () => {
    at('2026-12-29');
    let seenLocal = 0;
    for (const m of ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-08', '2027-10']) {
      const { el } = await see(`#/pick?e=jiaqu&m=${m}`, { jia });
      for (const r of el.querySelectorAll('.pick-sum-row')) expect(r.textContent, m).not.toMatch(/披麻|厌对/);
      seenLocal += /有的地方有讲究/.test(el.textContent ?? '') ? 1 : 0;
    }
    expect(seenLocal).toBeGreaterThan(0);
  }, 60_000);
});

describe('接亲钟点（N04-7、N04-8）', () => {
  it('只有下午能用的，说上午接亲的怎么办；不拿没有上午钟点的日子叫人换', async () => {
    at('2026-12-29');
    const jia = { birth: '1999-03-10', nvBirth: '2000-04-20', engaged: true }, ls = { 'huangli.couple': { bride: '辰', groom: '卯', brideGz: '庚辰', groomGz: '己卯' } };
    const t = await face('#/pick?e=jiaqu&m=2027-05&d=2027-05-22', { jia, ls });
    expect(t).toMatch(/接亲白天只有 15–17 点能用/ /* 盲审三 t18m：和名单里同一个写法 */);
    expect(t).toMatch(/上午没有好钟点，当地习惯上午接亲的照习惯来。/ /* 那天 5–13 点全是凶，不叫人在上午挑（盲审七 y03m-8） */);
    expect(await face('#/pick?e=jiaqu&m=2027-05&d=2027-05-24', { jia, ls })).not.toMatch(/上午接亲的/);
  });
});

describe('先放着的那天（r14-H、r14-I）', () => {
  it('问的那天碰到长假，挪到放假前最后一个上班日；月历上圈着', async () => {
    at('2026-12-29');
    localStorage.clear();
    const { workDay } = await import('../src/services/remind');
    const back = await workDay();
    holdDay('jiaqu', '2027-02-14', '领证', '2026-12-29', back);
    expect(JSON.parse(localStorage.getItem('huangli.hold.v1')!)['jiaqu|2027-02-14'].at).toBe('2027-02-04');
    const { el } = await see('#/pick?e=banjia&m=2027-01', { ls: { 'huangli.hold.v1': { 'banjia|2027-01-23': { n: '搬家', at: '2027-01-16' } } } });
    const c = el.querySelector('.alm-cell[data-date="2027-01-23"]')!;
    expect(c.className).toMatch(/is-mine/);
    expect(c.getAttribute('aria-description')).toMatch(/先放着/);
  });
});

describe('剃胎头（L05-F、L05-H）', () => {
  const jia = { birth: '1997-03-12', self: '女', nvBirth: '1997-03-12', kids: [{ birth: '2027-01-19', name: '' }], name: '我家' } as never;
  it('逢丁前一天本身不宜的不提，按钮指到能办的那天', async () => {
    at('2027-01-21');
    const t = await face('#/pick?e=titai&m=2027-01&d=2027-01-21', { jia });
    expect(hit(t, /逢丁前一天|逢丁移|2月16日/)).toEqual([]);
    const go = /最近的好日子是(\d+)月(\d+)日/.exec(t)!;
    expect(go).toBeTruthy();
    const d = `2027-${go[1].padStart(2, '0')}-${go[2].padStart(2, '0')}`;
    expect((await fetchOften(d, 1, [{ e: 'titai' }])).days[0].tiers[0].tier, d).not.toMatch(/凶/);
  });
  it('没满月的宝宝不说「正冲」，和首页一样「照常带」', async () => {
    at('2027-01-21');
    let n = 0;
    for (const d of ['2027-01-21', '2027-02-02', '2027-02-14']) {
      const t = await face(`#/pick?e=titai&m=${d.slice(0, 7)}&d=${d}`, { jia });
      expect(hit(t, /冲(?!合).*孩子|孩子.*冲(?!合)/).filter((x) => !/照常带/.test(x)), d).toEqual([]);
      n += /照常带/.test(t) ? 1 : 0;
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe('约人：和首页「往后几天」同一处取（N14-新2）', () => {
  it('填了生日的，搜「约会」列的就是首页那几天，写明只列哪几天', async () => {
    at('2027-01-21', 12);
    const birth = '2000-05-18', jia = { single: true as const, birth };
    const want = openDays((await forMeDays(birth, '2027-01-21', 8, jia)).slice(1), 'ren').slice(0, 2);
    expect(want.length).toBeGreaterThan(0);
    const act = async (c: HTMLElement) => { fireEvent.change(c.querySelector('.alm-search input')!, { target: { value: '约会' } }); await vi.waitFor(() => { if (!c.querySelector('.pick-meet')?.textContent?.includes('只列')) throw Error('没出来'); }, 8000); };
    const { el } = await see('#/pick', { jia, act });
    const t = el.querySelector('.pick-meet')!.textContent!;
    expect(t).not.toContain('一样'); // 两页给的是同样几天就行，不用说出来（第三十三批）
    for (const d of want) expect(t, d).toContain(`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`);
  });
});

describe('几句话的说法', () => {
  it('整月没有好日子那句：到哪个月也没有，和正在看的月份同一年的不再写年份', async () => {
    at('2026-12-24');
    const say = (await see('#/pick?e=dongtu&m=2027-01', { member: true })).face.find((l) => /没有动工的好日子/.test(l)) ?? '';
    expect(say).not.toBe(''); // 原来写「到2027年2月」：年份页头上有，后面按钮上也有
    expect(say).not.toMatch(/到2027年/);
  });
  it('N02-10：定好的出远门那天是吉的，卡上照实说「放心出门」；不好的那天照旧只说照常走、不提等级', async () => {
    at('2027-01-05');
    const span = async (from: string) => (await fetchOften(from, 8, [{ e: 'chuxing' }])).days.map((x, i) => ({ d: new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10), t: x.tiers[0]?.tier ?? '' }));
    const days = [...await span('2027-02-08'), ...await span('2027-02-16'), ...await span('2027-02-24')];
    const good = days.find((x) => /吉/.test(x.t))!, bad = days.find((x) => /凶/.test(x.t))!;
    expect(good && bad).toBeTruthy();
    const card = async (d: string) => (await see(`#/pick?e=chuxing&m=${d.slice(0, 7)}&d=${d}`, { member: true, ls: { 'huangli.picked.v1': { chuxing: [d] } } })).face.find((l) => /^还有 \d+ 天。/.test(l)) ?? ''; // 定日卡上那一句
    const a = await card(good.d), b = await card(bad.d);
    expect(a, good.d).toContain(`${good.t}，放心出门`);
    expect(a).not.toContain('行程定了的，照常走');
    expect(b, bad.d).toContain('行程定了的，照常走');
    expect(b).not.toMatch(/凶|不算好/);
  }, 120_000);
  it('N02-3 凶日原因、N01-12 往上变的因果、N02-10、N02-11、N04-12', () => {
    expect(movedSay('凶', '平', '逢杨公忌', 'shangren')).toMatch(/变成「平」：和出生年合得来，所以好一些；还差在逢杨公忌/);
    expect(movedSay('吉', '平', '冲你', 'shangren')).not.toMatch(/好一些/);
    expect(goAnyway('chuxing', '上吉')).toBe('上吉，放心出门');
    expect(goAnyway('chuxing', '凶')).toMatch(/行程定了的，照常走/);
    expect(mingSay('新娘庚辰命偏冲天嗣')).not.toMatch(/天嗣/);
  });
  it('N02-3 提车点到凶日，免费也有一句人话；说到的书都说不宜的，讲出是哪一条', async () => {
    at('2026-12-23');
    expect(await face('#/pick?e=qiyue&m=2026-12&d=2026-12-25', { tag: '凶因' })).toMatch(/这天逢「大时」，老说法大事多半忌/);
    const row = (await fetchOften('2026-12-23', 8, [{ e: 'qiyue' }])).days.filter((d) => /凶/.test(d.tiers[0].tier)).slice(0, 4);
    expect(row.length).toBeGreaterThan(0);
    for (const r of row) {
      const t = await face(`#/pick?e=qiyue&m=${r.date.slice(0, 7)}&d=${r.date}`, { tag: '凶因' });
      expect(t, r.date).toMatch(/签约交易：大?凶\n[^\n]*(不宜|逢|冲)[^\n]*。\n换到/);
    }
  }, 60_000);
  it('N04-10 一张卡里只有一个「最近」；L06-F 别天的钟点不接在今天头上', async () => {
    for (const day of ['2026-12-29', '2027-01-05', '2027-01-12']) {
      at(day);
      for (const e of ['chuxing', 'banjia', 'qiyue', 'jiaqu']) {
        const { el } = await see(`#/pick?e=${e}&m=${day.slice(0, 7)}`, { tag: day });
        const sum = [...el.querySelectorAll('.pick-sum-row')].map((x) => x.textContent ?? '');
        expect(sum.filter((x) => /最近的(好|上吉|次吉)日子/.test(x)).length, `${e} ${day}`).toBeLessThan(2);
      }
    }
  }, 60_000);
  it('L06-F 「某天也可以考虑」排在整句最后，后面不再跟别天的钟点', async () => {
    at('2027-01-05', 8);
    let n = 0;
    for (const e of ['chuxing', 'qiyue', 'kaiye', 'zhuangxiu', 'dongtu']) for (const m of ['2027-01', '2027-02']) {
      const { el } = await see(`#/pick?e=${e}&m=${m}`, { tag: '也可以' });
      for (const x of el.querySelectorAll('.pick-sum-row')) if (/也可以考虑/.test(x.textContent ?? '')) { n++; expect(x.textContent, `${e} ${m}`).toMatch(/(天|今天|明天|点|点能用)；[^；]*也可以考虑$/); }
    }
    expect(n).toBeGreaterThan(0);
  }, 60_000);
  it('N05-6、N05-10 过年安排：初三带「赤口」，初一有书上的做法，书上没有的照实说，一页只说一遍（r06h-5）', async () => {
    at('2027-01-21');
    const { el, face: f } = await see('#/guonian'), t = f.join('\n');
    expect(t).toMatch(/广东叫「赤口」/);
    expect([...el.querySelectorAll('.nian-more')].map((x) => x.textContent).join()).toMatch(/四民月令/); // 收在「老做法」里，点开看
    expect(t.match(/老规矩/g)).toHaveLength(1);
  });
});

describe('面试照面试说（N01-3）', () => {
  it('前一天叫带简历，不叫带文具；当天那行写「面试」', async () => {
    const ls = { 'huangli.picked.v1': { kaoshi: '2026-12-25' }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-25': { n: '面试' } } };
    at('2026-12-24', 7);
    const eve = await face('#/today', { ls });
    expect(eve).toMatch(/明天面试，证件、简历先放进包里/);
    at('2026-12-25', 7);
    expect(eve + await face('#/today', { ls, tag: '当天' })).not.toMatch(/文具|考试：定了/);
  });
  it('「约了复查，记一下」进去定的叫复查，不带术后三条（10-I）', async () => {
    at('2027-01-21');
    const ls = { 'huangli.said': { e: 'qiuyi', w: '近视手术' }, 'huangli.picked.v1': { qiuyi: '2027-01-18' }, 'huangli.picked.info.v1': { 'qiuyi|2027-01-18': { n: '近视手术' } }, 'huangli.after.v1': { '近视手术|2027-01-18': 'ok' } };
    await see('#/today', { ls, act: tap(/约了下回/) });
    const said = localStorage.getItem('huangli.said');
    expect(JSON.parse(said!)).toEqual({ e: 'qiuyi', w: '复查' });
    const t = await face('#/pick?e=qiuyi&m=2027-01&d=2027-01-25', { ls: { ...ls, 'huangli.said': JSON.parse(said!) }, act: async (c) => { await tap(/^就定这天$/)(c); await vi.waitFor(() => { if (!c.querySelector('.next-prep')) throw Error('单子没出来'); }, 8000); } });
    expect(t).toMatch(/复查已定 1月25日/);
    expect(t).toMatch(/上次的病历、检查单带上/);
    expect(t).not.toMatch(/隐形眼镜|约好人接/);
  });
});

describe('办完有下文（r02、N01、L01）', () => {
    it('网页：理发定了问下回那条，给的是合适的日子；不用了就不再问', async () => {
    at('2026-12-23', 20);
    const ls = { 'huangli.picked.v1': { titou: '2026-12-30' } }, h = '#/pick?e=titou&m=2026-12&d=2026-12-30';
    expect(await face(h, { ls })).toMatch(/下回 1月23日（周六） 11–13 点剪合适。过年前，合适的周末只剩这一天，早点约。[\s\S]*往后半年每月一次，提前一周说/); // N16h：一次放半年
    const no = await face(h, { ls, tag: '不用', act: async (c) => { const b = [...c.querySelectorAll<HTMLButtonElement>('.next-ask button')].find((x) => x.textContent === '不用')!; fireEvent.click(b); await vi.waitFor(() => expect(c.querySelector('.next-ask')).toBeNull()); } });
    expect(no).not.toMatch(/下回/);
    expect(JSON.parse(localStorage.getItem('huangli.nextask.v1')!)).toEqual({ '理发|2026-12-30': 'x' });
  });
  it('面试：问结果哪天出，记下首页会倒数；从日历点回来过了的日子，给下一步', async () => {
    at('2026-12-23', 20);
    const ls = { 'huangli.picked.v1': { kaoshi: '2026-12-25' }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-25': { n: '面试' } } };
    const act = async (c: HTMLElement) => { fireEvent.change(c.querySelector('.next-ask input')!, { target: { value: '2027-01-08' } }); fireEvent.click([...c.querySelectorAll<HTMLButtonElement>('.next-ask button')].find((x) => x.textContent === '记下')!); await vi.waitFor(() => expect(c.textContent).toMatch(/记下了/)); };
    expect(await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-25', { ls, act })).toMatch(/记下了，面试出结果 .*1月8日/);
    expect(comingDates('2026-12-23')).toContainEqual(expect.objectContaining({ name: '面试出结果', date: '2027-01-08' }));
    at('2026-12-28', 20);
    const back = await face(`#/pick?e=kaoshi&m=2026-12&d=2026-12-26&from=cal&n=${encodeURIComponent('考试')}`);
    expect(back).toMatch(/成绩哪天出？记一下/);
    expect(back).toMatch(/还有下一场考试？记一下哪天/);
    expect(back).not.toMatch(/就定这天|最近的好日子|照常去/);
  });
});
