// @vitest-environment jsdom
/** 第二十九批 4 组（2026-12-24）：定了以后、办完以后、家里的日子、装修线。编号见 docs/feedback 三十天验收。 */
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { asks, doneWord, finWord, giftHash, giftOf, memoDone, STEP_NAME } from '../src/domain/after';
import { nianOf } from '../src/domain/talk';
import { prepOf, stepsOf } from '../src/domain/nextThing';
import { cutBefore } from '../src/domain/pickCard';
import { lunarMd } from '../src/domain/familyDays';
import { settle, see, setup, tap, tick, type Look } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (d: string, h = 10) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:05:00+08:00`)); };
const put = (x: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(x)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); };
beforeEach(() => at('2026-12-24'));
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

const HOME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1996-08-14', nvBirth: '1998-03-25' }] } };
/** 定下的：事、日子、叫法。 */
const picked = (...xs: [string, string, string][]) => ({
  'huangli.picked.v1': xs.reduce<Record<string, string[]>>((o, [e, d]) => ({ ...o, [e]: [...(o[e] ?? []), d] }), {}),
  'huangli.picked.info.v1': Object.fromEntries(xs.map(([e, d, n]) => [`${e}|${d}`, { n }])),
});
const fam = (...xs: Record<string, unknown>[]) => ({ 'huangli.family.v1': xs.map((x, i) => ({ id: `f${i}`, ...x })) });
const JI = { kind: 'ji', name: '外婆', m: 12, d: 16 }; // 2027 年是1月23日（周六）
/** 首页最上面那行点开。 */
const openLine = async (c: HTMLElement) => {
  let on = false;
  for (let i = 0; i < 600; i++) { // 点开的那张是分开加载的，机器忙时慢
    const b = c.querySelector<HTMLElement>('.today-picked button[aria-expanded]');
    if (b && !on) { if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b); on = true; } /* 有问话的一打开就摊着，再点是收起（34h-6） */
    if (on && c.querySelector('.next-more')?.textContent) return settle(c);
    await tick();
  }
  throw Error('首页最上面那行没有，或点不开');
};
const page = (hash: string, d: string, ls: Record<string, unknown>, o: Look & { h?: number } = {}) => { at(d, o.h); return see(hash, { member: true, ...o, ls, tag: `32-4|${d}|${o.h ?? ''}|${o.tag ?? ''}` }); };

describe('前一件办完才轮到的，从它第二天起挑', () => {
  it('上牌、头一次出远门、暖房带着自己的叫法和起头那天；前一件早过了的从今天找（N02f-1、16g-D）', () => {
    const car = stepsOf('car', '2026-12-26', '2026-12-24', { name: '提新车' }), of = (n: string) => car.find((s) => s.name === n)?.hash;
    expect(of('上牌')).toBe(`#/pick?e=qiyue&m=2026-12&af=2026-12-27&n=${encodeURIComponent('上牌')}`);
    expect(of('头一次出远门')).toBe(`#/pick?e=chuxing&m=2026-12&af=2026-12-27&n=${encodeURIComponent('头一次出远门')}`);
    expect(stepsOf('move', '2026-12-26', '2027-01-10', {}).find((s) => s.name === '暖房')!.hash).toBe(`#/pick?e=yanke&m=2027-01&n=${encodeURIComponent('暖房')}`);
    expect(STEP_NAME.暖房).toBe('yanke');
    for (const s of car) if (s.hash) expect(s.hash).not.toContain('约饭');
  });
  it('早于那天的一样都不剩；剩下的没有好日子，不说「还有好日子」', () => {
    const d = (date: string, tier = '上吉') => ({ date, tier });
    const t = cutBefore({ top: 3, flat: 1, days: [d('2026-12-25'), d('2026-12-28', '平')], best: d('2026-12-25'), lead: d('2026-12-25'), near: d('2026-12-26'), year: { top: 9, near: d('2026-12-26'), lead: d('2027-01-03') } } as never, '2026-12-27');
    expect(t.best!.date).toBe('2026-12-28');
    expect([t.top, t.days!.length, t.near, t.lead]).toEqual([0, 1, undefined, undefined]);
    expect([t.year!.near, t.year!.lead!.date]).toEqual([undefined, '2027-01-03']);
  });
  it('选日子那页照着起头那天列，刷新、返回都还在（N02f-1）', async () => {
    const { parseRoute, pickHash } = await import('../src/ui/App');
    const r = parseRoute('#/pick?e=qiyue&m=2026-12&af=2026-12-27&n=上牌', '2026-12-24') as { pick: Parameters<typeof pickHash>[0] };
    expect(r.pick).toMatchObject({ after: '2026-12-27', name: '上牌' });
    expect(decodeURIComponent(pickHash(r.pick))).toContain('af=2026-12-27&n=上牌');
    expect(parseRoute('#/pick?e=jiaqu&m=2027-10&d=2027-10-30&lz=0', '2026-12-24')).toMatchObject({ pick: { cert: false } });
    const ls = { ...HOME, ...picked(['qiyue', '2026-12-26', '提新车']) };
    for (const member of [false, true]) {
      const p = await page('#/pick?e=qiyue&m=2026-12&af=2026-12-27&n=上牌', '2026-12-24', ls, { member }), sum = p.face.join('|');
      expect(p.txt).toContain('上牌');
      if (!member) expect(p.txt).toContain('12月27日起');
      // 推的、停的都在 27 日以后（月历格子只写号数，不算）
      for (const x of sum.matchAll(/12月(\d+)日（周.）/g)) expect(Number(x[1]), `${member}：${x[0]}`).toBeGreaterThan(26);
    }
  }, 60_000);
  it('上牌办完不问付款、交车；新车不提过户，清单是买车那几样单子（N02g-1、N02g-2、N02g-4）', async () => {
    expect(prepOf('上牌', 'qiyue')!.eve!.join()).toContain('购车发票、合格证、购置税和交强险');
    expect(prepOf('提新车', 'qiyue')!.week!.join()).toContain('上牌谁去办');
    expect(asks('上牌')).toBe(true);
    let t = '';
    await page('#/today', '2026-12-27', { ...HOME, ...picked(['qiyue', '2026-12-26', '上牌']) }, { act: async (c) => { await openLine(c); await tap(/^顺利$/)(c); await settle(c); t = c.querySelector('.next-more')!.textContent!; } });
    expect(t).toContain('办好了，证件收好') /* 第 14 组：每件事一句 */;
    expect(t).toContain('头一次出远门');
    expect(t).not.toMatch(/付款|交车|过户|哪天交/);
  }, 60_000);
  it('定了出门、定了开工：中间哪天回，点一下就定；定过返程的不再问（N02g-5）', async () => {
    const ls = { ...HOME, ...picked(['chuxing', '2027-02-03', '回老家']), 'huangli.kept.v1': { next: [{ name: '年后开工', date: '2027-02-13' }] } };
    at('2027-01-25'); put(ls);
    const { backDays } = await import('../src/services/nextTrip');
    const x = (await backDays('2027-01-25'))!;
    expect([x.by, x.on]).toEqual(['年后开工', '2027-02-13']);
    expect(x.days.length).toBeGreaterThan(0);
    expect(x.days.every((v) => v.date > '2027-02-06' && v.date < '2027-02-13')).toBe(true); // 年前走的，除夕、初一不叫他回
    put({ ...ls, 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-08-14', nvBirth: '1992-03-03' }] }, ...picked(['chuxing', '2027-02-04', '回老家']) });
    expect((await backDays('2027-01-25'))!.days.map((v) => v.date)).not.toContain('2027-02-05'); // 那天自己是吉日，可是除夕
    put({ ...ls, ...picked(['chuxing', '2027-02-03', '回老家'], ['chuxing', '2027-02-11', '返程']) });
    expect(await backDays('2027-01-25')).toBeNull();
    put({ ...ls, 'huangli.kept.v1': {} });
    expect(await backDays('2027-01-25')).toBeNull();
    // 12i-2：飞过去就是为了 17 号订婚，原来叫他 16 号飞回来
    put({ ...HOME, ...picked(['chuxing', '2027-02-14', '出远门'], ['dinghun', '2027-02-17', '订婚']) });
    expect(await backDays('2027-01-01')).toMatchObject({ by: '订婚', on: '2027-02-17', ask: true, days: [] });
    const { answerGo } = await import('../src/services/nextTrip');
    answerGo('2027-02-14', '2027-02-17', true);
    const y = (await backDays('2027-01-01'))!;
    expect(y).toMatchObject({ by: '订婚', there: true });
    expect(y.days.length > 0 && y.days.every((v) => v.date > '2027-02-17')).toBe(true);
    answerGo('2027-02-14', '2027-02-17', false);
    expect((await backDays('2027-01-01'))!.days.every((v) => v.date < '2027-02-17')).toBe(true);
    put({ ...HOME, ...picked(['chuxing', '2027-02-16', '出远门'], ['dinghun', '2027-02-17', '订婚']) }); // 第二天就办的不用问
    expect(await backDays('2027-01-01')).toMatchObject({ by: '订婚', there: true });
  }, 60_000);
});

describe('办过的事', () => {
  it('搬完了：付款、交房不再问，只问合同到哪天；没搬的照旧（16g-E）', async () => {
    const { nextDays } = await import('../src/services/homeLine');
    put(picked(['qiyue', '2026-12-10', '签租房合同']));
    expect(nextDays('签租房合同', 'qiyue', '2026-12-24').map((x) => x.what)).toContain('付款');
    put({ ...picked(['qiyue', '2026-12-10', '签租房合同'], ['banjia', '2026-12-20', '搬家']), 'huangli.after.v1': { '搬家|2026-12-20': 'ok' } });
    expect(nextDays('签租房合同', 'qiyue', '2026-12-24').map((x) => x.what)).toEqual(['合同到期']);
  });
  it('搬完的年前不再叫人搬，过年安排和两条提醒同一处（16g-B）', async () => {
    const { beforeOf, beforeLeft } = await import('../src/services/guonian');
    const names = (d: string) => beforeOf(d).map(([, n]) => n);
    put({});
    expect(names('2026-12-24')).toEqual(['理发', '搬家', '出远门']);
    put({ ...picked(['banjia', '2026-12-20', '搬家']), 'huangli.after.v1': { '搬家|2026-12-20': 'ok' } });
    expect(names('2026-12-24')).toEqual(['理发', '出远门']);
    put(picked(['titou', '2027-01-27', '理发'], ['chuxing', '2027-02-03', '回老家']));
    expect(beforeLeft('2027-01-18', '2027-02-05')).toEqual(['搬家']);
  });
  it('请客当天主人不用「去」；暖房到处都叫暖房（16g-D、16g-G）', async () => {
    const p = await page('#/today', '2026-12-26', { ...HOME, ...picked(['yanke', '2026-12-26', '暖房']) });
    expect(p.txt).toContain('暖房');
    expect(p.txt).not.toMatch(/约饭摆酒|约好的照去|别忘了去/);
    expect(giftOf('暖房')).toBe('搬家');
  }, 60_000);
  it('办完两周的退出「常看」，刚办完的还在（N02f-6）', async () => {
    const f = (d: string) => page('#/today', d, { ...HOME, ...picked(['qiyue', '2026-12-05', '上牌']), 'huangli.after.v1': { '上牌|2026-12-05': 'ok' }, 'huangli.last.v1': { e: 'qiyue', d: '2026-12-04' } }, { tag: 'often' });
    const [near, far] = [await f('2026-12-10'), await f('2026-12-28')];
    expect(near.txt).toMatch(/办过了|签过了|上牌/);
    expect(far.face.join('|')).not.toMatch(/办过了|签过了/);
  }, 60_000);
  it('自家办完酒席三天内留一行，记过、点了「不用了」就收（N19g-1）', async () => {
    const { giftDue } = await import('../src/services/homeLine');
    const { addGift, giftBack, giftsOn } = await import('../src/services/gifts');
    const ls = { ...picked(['manyue', '2027-01-17', '满月酒']), 'huangli.after.v1': { '满月酒|2027-01-17': 'ok' } };
    put(ls);
    expect([giftDue('2027-01-18', 3)?.name, giftDue('2027-01-20', 3)?.name, giftDue('2027-01-21', 3)]).toEqual(['满月酒', '满月酒', undefined]);
    addGift({ who: '二姨', in: true, n: 500, what: '满月、周岁', date: '2027-01-17' });
    expect([giftDue('2027-01-18', 3), giftsOn('2027-01-17')]).toEqual([undefined, 1]);
    expect(giftBack('二姨家满月酒')).toBe('二姨上回给了 500 元（满月、周岁）');
    expect(giftBack('同事满月酒')).toBe('');
    addGift({ who: '二姨', n: 600, what: '满月、周岁', date: '2027-03-01' });
    expect(giftBack('二姨家满月酒')).toBe('');
    // 约朋友吃饭、白事都不问随了多少
    put({ ...picked(['yanke', '2027-01-17', '请客']), 'huangli.after.v1': { '请客|2027-01-17': 'ok' } });
    expect(giftDue('2027-01-18', 3)).toBeUndefined();
    expect(giftOf('酒席', true)).toBe('');
    let left: (Element | null)[] = [];
    const row = (c: Element) => c.querySelector(`a[href="${giftHash('满月酒', '2027-01-17')}"]`);
    const p = await page('#/today', '2027-01-18', { ...HOME, ...ls }, { act: async (c) => { left = [row(c)]; await tap(/^不用了$/)(c); await settle(c); left.push(row(c)); } });
    expect(left[0]!.textContent).toMatch(/^满月酒谁随了多少，记一笔/);
    expect(left[1]).toBeNull();
    expect(p.txt).not.toContain('谁随了多少');
  }, 60_000);
  it('从庙里回来：道一声辛苦，点一下就记下回；首页不写名字（N23）', async () => {
    expect([finWord('求子'), doneWord('还愿', 'qifu')]).toEqual(['去过了', '去过了']);
    let first = '', said = '';
    await page('#/today', '2026-12-26', { ...HOME, ...picked(['qiusi', '2026-12-26', '求子']) }, {
      h: 19, act: async (c) => {
        first = c.querySelector('.today-picked')!.textContent!;
        await openLine(c); expect(c.textContent).toMatch(/辛苦了。下回/);
        await tap(/^就定\d/) /* 「下回」几处同一个词（第 14 组） */(c); await settle(c); said = c.querySelector('.next-more')!.textContent!;
        expect((JSON.parse(localStorage.getItem('huangli.picked.v1')!) as Record<string, string[]>).qiusi).toHaveLength(2);
      },
    });
    expect(first).not.toContain('求子');
    expect(said).toContain('到时候只说「你记下的事」，不写是什么。');
  }, 60_000);
  it('占过的事没应验，写「不准」，不写「没准」（N06-8）', async () => {
    const p = await page('#/wode', '2026-12-24', { ...HOME, 'huangli.asks': [{ q: '钥匙在哪', date: '2026-12-20', time: '10:00', gong: '空亡', hit: false }] });
    expect(p.txt).toContain('你记的：不准');
    expect(p.txt).not.toContain('没准');
  }, 60_000);
});

describe('先放着（14g-A、14g-C、r14-I）', () => {
  it('大事放两周问一回，往后每月一回，再是前十天、前三天；领证是手续，提前十天；除夕到初三不问', async () => {
    const { heldDates, holdDay, holdLater } = await import('../src/services/homeLine');
    at('2027-01-21'); put({});
    holdDay('jiaqu', '2027-10-30', '婚礼', '2027-01-21');
    const asksOf = (d: string) => heldDates(d)[0].asks, xs = asksOf('2027-01-21');
    expect(xs.slice(0, 3)).toEqual(['2027-02-04', '2027-03-06', '2027-04-05']);
    expect(xs.slice(-2)).toEqual(['2027-10-20', '2027-10-27']);
    for (let i = 1; i < xs.length; i++) expect((Date.parse(xs[i]) - Date.parse(xs[i - 1])) / 864e5).toBeLessThanOrEqual(37);
    // 问着的那几天说「再放放」：这回不问了，下回照排好的
    expect(heldDates('2027-02-04')[0]).toMatchObject({ now: true, at: '2027-02-04' });
    expect(holdLater({ event: 'jiaqu', date: '2027-10-30' }, '2027-02-04')).toBe('2027-03-06');
    expect(heldDates('2027-02-05')[0].now).toBe(false);
    // 四天没理的先收起来，不天天挂着
    put({}); holdDay('jiaqu', '2027-10-30', '婚礼', '2027-01-21');
    expect([heldDates('2027-02-07')[0].now, heldDates('2027-02-08')[0].now]).toEqual([true, false]);
    put({}); holdDay('jiaqu', '2027-02-14', '领证', '2027-01-21');
    expect(asksOf('2027-01-21')).toEqual(['2027-02-04', '2027-02-11']);
    // 以前存的（婚礼前七天才问一回）也照新的问
    put({ 'huangli.hold.v1': { 'jiaqu|2027-10-30': { n: '婚礼', at: '2027-10-23' } } });
    expect(asksOf('2027-01-21').length).toBeGreaterThan(6);
    put({}); holdDay('banjia', '2027-05-20', '搬家', '2027-01-23');
    expect(asksOf('2027-01-23').every((d) => d < '2027-02-05' || d > '2027-02-08')).toBe(true);
  });
  it('提醒照这几天说，三种说法轮着，二十天内不重样', async () => {
    const { holdDay } = await import('../src/services/homeLine');
    const { moreNotices } = await import('../src/services/homePlan');
    at('2027-01-21'); put({}); holdDay('jiaqu', '2027-10-30', '婚礼', '2027-01-21');
    const xs = moreNotices({ picked: true } as never, '2027-01-21', []).filter((x) => /婚礼/.test(x.title));
    expect(xs.map((x) => x.at.slice(0, 10)).slice(0, 2)).toEqual(['2027-02-04', '2027-03-06']);
    for (const a of xs) for (const b of xs) if (a !== b && Math.abs(Date.parse(a.at) - Date.parse(b.at)) <= 20 * 864e5) expect(a.title).not.toBe(b.title);
    expect(new Set(xs.map((x) => x.title.replace(/\d+/, 'n'))).size).toBe(3);
  });
  it('两件同一天问，一回只问一件，答完再问下一件；首页一直留着放下的那天', async () => {
    const ls = { ...HOME, 'huangli.hold.v1': { 'banjia|2027-06-06': { n: '搬家', at: '2027-02-04' }, 'jiaqu|2027-10-30': { n: '婚礼', at: '2027-02-04' } } };
    const n: number[] = [];
    let said = '';
    await page('#/today', '2027-02-04', ls, {
      act: async (c) => {
        const count = () => [...c.querySelectorAll('.next-more button')].filter((b) => b.textContent === '去定').length;
        await openLine(c); n.push(count());
        await tap(/^再放放$/)(c); await settle(c); n.push(count()); said = c.querySelector('.next-more')!.textContent!;
      },
    });
    expect(n).toEqual([1, 1]);
    expect(said).toMatch(/好，3月\d+日（周.）再问你。/);
    expect(said).toContain('你看过10月30日婚礼，定不定？');
    const later = await page('#/today', '2027-02-20', { ...HOME, 'huangli.hold.v1': { 'jiaqu|2027-10-30': { n: '婚礼', at: '2027-02-04' } } });
    expect(later.txt).toMatch(/婚礼先放着：10月30日/);
  }, 60_000);
  it('挑过没定的婚礼，看了别的事还留一行「接着看婚礼」；定了就收', async () => {
    const { bigLooks, setLastEvent, setLastMonth } = await import('../src/services/picked');
    at('2027-01-20'); put({});
    setLastEvent('jiaqu'); setLastMonth('2027-10', 'jiaqu'); setLastEvent('titou'); setLastMonth('2027-01');
    expect(bigLooks('2027-01-21')).toEqual([['jiaqu', '2027-10']]);
    expect(bigLooks('2027-03-01')).toEqual([]);
    const last = { 'huangli.last.v1': localStorage.getItem('huangli.last.v1')! };
    expect((await page('#/today', '2027-01-21', { ...HOME, ...last })).txt).toMatch(/接着看婚礼：10月/);
    expect((await page('#/today', '2027-01-21', { ...HOME, ...last, ...picked(['jiaqu', '2027-10-30', '婚礼']) }, { tag: '定了' })).txt).not.toContain('接着看婚礼');
  }, 60_000);
});

describe('定好的那几天', () => {
  it('婚礼大字，给婚礼安的床跟在后面，临到前三天才提上来（N04-14）；三个月前先看迎亲往哪边走（N04f-2）', async () => {
    const { lineItems } = await import('../src/services/homeLine');
    const names = (d: string) => { at(d); return lineItems(d).filter((x) => !x.ask).map((x) => x.name); };
    put(picked(['anchuang', '2027-03-01', '安床'], ['jiaqu', '2027-03-06', '婚礼']));
    expect(names('2027-01-20').slice(0, 2)).toEqual(['婚礼', '安床']);
    expect(names('2027-02-27')[0]).toBe('安床');
    put(picked(['anchuang', '2027-03-01', '安床']));
    expect(names('2027-01-20')).toEqual(['安床']);
    expect(prepOf('婚礼', 'jiaqu')!.d90!.join()).toContain('迎亲往哪边走');
  });
  it('那天正好是忌日、做七，点那天就问；定了的叫他先上香；考试看病不劝换，祭祀不说（N37g-1）', async () => {
    const { homeOn } = await import('../src/services/homePlan');
    at('2027-01-10'); put(fam(JI, { kind: 'birth', name: '妈妈', m: 1, d: 25, solar: true }));
    expect(homeOn('titou', '2027-01-23', '理发', false)).toBe('这天是外婆的忌日，要不要换一天？'); // 没给钟点的不说几点，不写死「上午」（盲审五 w54m-3）
    expect(homeOn('titou', '2027-01-23', '理发', true)).toBe('这天也是外婆的忌日。想换的点「换一天」。');
    expect(homeOn('kaoshi', '2027-01-23', '考试', true)).toBe('这天也是外婆的忌日。');
    expect(homeOn('jisi', '2027-01-23', '上香', true)).toBe('这天是外婆的忌日，日子是定的，照常办，不用另挑。'); // 第三十一批乙（N26f-4）：刷新、从月历点到这天的也说一声
    expect(homeOn('titou', '2027-01-25', '理发', false)).toMatch(/^这天也是妈妈的(公历)?生日。$/);
    expect(homeOn('yanke', '2027-01-25', '妈妈生日', true)).toBe('');
    expect(homeOn('titou', '2027-01-24', '理发', false)).toBe('');
  });
  it('推理发的日子让开忌日，说一声为什么；自己点开那天，页面上写着（N37g-1）', async () => {
    const { nextCut } = await import('../src/services/goodDays');
    at('2027-01-10'); put({ ...HOME, ...picked(['titou', '2026-12-30', '理发']) });
    const was = (await nextCut('2026-12-30'))!, [, m, d] = was.date.split('-').map(Number);
    put({ ...HOME, ...picked(['titou', '2026-12-30', '理发']), ...fam({ ...JI, ...lunarMd(was.date) }) });
    const now = (await nextCut('2026-12-30'))!;
    expect(now.date).not.toBe(was.date);
    if (now.date > was.date) expect(now.skip).toBe(`${m}月${d}日是外婆的忌日，避开了`);
    // 刚记下忌日、没回过首页，直接开选日子：也不往那天推
    const near = /1月23日（周六）[^\n]*\n[^\n]*周末/; // 第三十三批：这一句改成结论卡上的一行（日子一行、说明一行）
    expect((await page('#/pick?e=titou&m=2027-01&d=2027-01-15', '2027-01-10', HOME, { tag: 'ji0' })).txt).toMatch(near);
    expect((await page('#/pick?e=titou&m=2027-01&d=2027-01-15', '2027-01-10', { ...HOME, ...fam(JI) }, { tag: 'ji1' })).txt).not.toMatch(near);
    const p = await page('#/pick?e=titou&m=2027-01&d=2027-01-23', '2027-01-10', { ...HOME, ...fam(JI) });
    expect(p.txt).toMatch(/这天是外婆的忌日，(上香、上坟挑 \d+–\d+ 点|上香照家里平常的时间)，要不要换一天？/);
  }, 60_000);
});

describe('记一个日子', () => {
  it('记好了停在那一行，写哪天、周几，旁边能再存一份（N37g-2、N17g-12）', async () => {
    let row = '';
    await page('#/wode', '2027-01-10', HOME, {
      act: async (c) => {
        await tap(/记一个日子/)(c); await tick(30);
        await tap(/^忌日$/)(c);
        const box = [...c.querySelectorAll<HTMLElement>('.home-form')].at(-1)!;
        fireEvent.change(box.querySelector('input:not([type=date]):not([type=checkbox]):not([type=radio])')!, { target: { value: '外婆' } });
        await tick(20);
        const solar = [...box.querySelectorAll<HTMLElement>('button')].find((b) => /^公历$/.test(b.textContent ?? '')); if (solar) fireEvent.click(solar);
        await tick(20);
        const dates = [...box.querySelectorAll('input[type=date]')], sel = [...box.querySelectorAll('select')];
        if (dates[0]) fireEvent.change(dates[0], { target: { value: '2020-01-23' } });
        else { fireEvent.change(sel.at(-2)!, { target: { value: '1' } }); fireEvent.change(sel.at(-1)!, { target: { value: '23' } }); }
        await tick(20);
        await tap(/^(记下|记好|存|保存)/)(c); await settle(c);
        row = [...c.querySelectorAll('li')].find((x) => x.querySelector('.home-said'))?.textContent ?? '';
      },
    });
    expect(row).toMatch(/外婆的忌日/);
    expect(row).toMatch(/记好了，.*\d+月\d+日（周.）。/);
    expect(row).toMatch(/存一份，换手机不丢/);
  }, 60_000);
  it('两处记的「在一起」只有一份；满 100 天只有一条，去掉就跟着没了（N17g-1）', async () => {
    const { addFamily, readFamily } = await import('../src/services/family');
    const { dropHund, keepHund } = await import('../src/ui/Nexts');
    const { readKept } = await import('../src/services/picked');
    const x = { kind: 'other' as const, name: '在一起', m: 12, d: 20, from: '2026-12-20' };
    put({}); addFamily([x]); addFamily([{ ...x, lead: 3 }]);
    expect(readFamily()).toHaveLength(1);
    expect(keepHund('2026-12-20', '2026-12-24')).toBe('2027-03-29');
    expect(keepHund('2026-12-21', '2026-12-24')).toBe('2027-03-30');
    expect((readKept().next ?? []).map((k) => k.date)).toEqual(['2027-03-30']);
    dropHund();
    expect(readKept().next ?? []).toEqual([]);
    expect(keepHund('2026-01-01', '2026-12-24')).toBe('');
  });
  it('存的时候就知道是对象的，直接问哪天在一起，不再问「是你对象吗」（N25g-3、N17g-11）', async () => {
    const { isMate } = await import('../src/services/meet');
    put({ 'huangli.ta.v1': { name: '小雅', birth: '1998-03-25', mate: true } });
    expect([isMate('小雅'), isMate('新娘'), isMate('小王')]).toEqual([true, true, false]);
    put({ 'huangli.ta.v1': { name: '小雅', birth: '1998-03-25' } });
    expect(isMate('小雅')).toBe(false);
    put({ ...HOME, 'huangli.ta.v1': { name: '小雅', birth: '1998-03-25' } }); // 「我家」里的另一半
    expect(isMate('小雅')).toBe(true);
  });
  it('「去填」：表单打开，光标在头一格空的生日上（N04f-1、N25g-2）', async () => {
    let on: Element | null = null;
    await page('#/pick?e=jiaqu&m=2027-03', '2026-12-24', {}, { act: async (c) => { await tap(/去填|填生日/)(c); for (let i = 0; i < 60 && !on?.closest('.alm-jia-birth'); i++) { await tick(50); on = document.activeElement; } } });
    expect(on!.closest('.alm-jia-birth')).not.toBeNull();
    expect((on as unknown as HTMLInputElement).value).toBe('');
  }, 60_000);
});

describe('过年和这一周，照这一家的情形说', () => {
  const OP = { ...HOME, ...picked(['qiuyi', '2027-01-20', '眼睛手术']) };
  it('手术后养着那半个月，过年安排、这一周都不推理发，约饭照推（10g-C）', async () => {
    const { bigOn } = await import('../src/services/digest');
    at('2027-01-21'); put({ ...OP, 'huangli.after.v1': { '眼睛手术|2027-01-20': 'seen' } });
    expect([bigOn('2027-01-21', '2027-01-26', 'titou'), bigOn('2027-01-21', '2027-02-20', 'titou')]).toEqual([true, false]);
    expect(bigOn('2027-01-21', '2027-01-26', 'yanke')).toBe(false);
    const p = await page('#/guonian', '2027-01-21', { ...OP, 'huangli.after.v1': { '眼睛手术|2027-01-20': 'seen' } });
    expect(p.txt).toContain('先养着，能洗头了再理');
    const t = p.txt.slice(p.txt.indexOf('先养着'), p.txt.indexOf('搬家', p.txt.indexOf('先养着')));
    for (const m of t.matchAll(/(\d+)月(\d+)日/g)) expect(`2027-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` > '2027-02-01', m[0]).toBe(true);
  }, 60_000);
  it('白事头一年：过年安排、提醒、每天那句都不叫人拜年、发红包、贴红（N26g-2）；一年满了照旧', async () => {
    const DEAD = fam({ ...JI, m: 11, d: 20, from: '2026-11-20' });
    const { mournYear } = await import('../src/services/family');
    const { myFests } = await import('../src/services/homePlan');
    at('2027-02-01'); put({ ...HOME, ...DEAD });
    expect([mournYear('2027-02-06'), mournYear('2028-01-26'), mournYear('2026-11-01')]).toEqual([true, false, false]);
    const own = myFests('2027-02-01').filter((s) => /^chu/.test(s.key)).map((s) => s.what);
    expect(own.join('')).toContain('照家里长辈说的办');
    const p = await page('#/guonian', '2027-02-01', { ...HOME, ...DEAD });
    for (const s of own) expect(p.txt.replace(/\s/g, '')).toContain(s.replace(/\s/g, ''));
    expect(own.join('')).not.toMatch(/红包|(?<!不)贴春联/);
    const { talkOf } = await import('../src/domain/talk');
    const d = { d: '2027-02-06', n: '春节', l: '正月初一', t: '', y: [], j: [] } as never;
    expect(talkOf(d, undefined, { mourn: true }).say).toBe('大年初一：在家陪陪家里人，照家里长辈说的办。');
    expect(talkOf(d, undefined).say).toContain(nianOf({ n: '春节', l: '正月初一' } as never)[1]);
  }, 60_000);
  // 2026-12-24 第 12 组：屠苏酒是药酒，不给了；除夕换成《梦林玄解》那句，名字点开是「古书里的除夕」一屏
  it('过年安排里除夕给的是书里那一句；做七的日子不列进「年前宜办事」（N34f-6、N26g-3）', async () => {
    const p = await page('#/guonian', '2027-01-18', HOME, { tag: '除夕' });
    expect(p.txt).toContain('《梦林玄解》');
    const { beforeDays } = await import('../src/services/guonian');
    const { loadStore } = await import('../src/services/jia');
    at('2027-01-18'); put(HOME);
    const free = (await beforeDays('2027-01-18', '2027-02-05', loadStore().sets[0])).titou!, hit = free.find((x) => x.date < '2027-02-04')!;
    put({ ...HOME, 'huangli.kept.v1': { zuoqi: [{ name: '六七', date: hit.date, sang: true }] } });
    const left = (await beforeDays('2027-01-18', '2027-02-05', loadStore().sets[0])).titou!;
    expect(left.map((x) => x.date)).not.toContain(hit.date);
  }, 60_000);
});

describe('装修那条线（N24g-1、N24g-2、N24g-6）', () => {
  const OPEN = '2026-12-25', RENO = { name: '装修', date: OPEN };
  const line = async () => (await import('../src/services/reno')).renoLine(RENO);
  const dates = async () => Object.fromEntries((await line()).map((s) => [s.name, s.date]));
  const inRest = (d: string) => d >= '2027-01-29' && d <= '2027-02-20';

  it('过年停工不算工期：腊月廿三到正月十五一天都不排', async () => {
    const { addWork, workGap } = await import('../src/services/reno');
    expect([addWork(OPEN, 30), addWork(OPEN, 42), addWork(OPEN, 60)]).toEqual(['2027-01-24', '2027-02-28', '2027-03-18']);
    expect([workGap('2027-01-24', OPEN), workGap('2027-02-17', OPEN), workGap('2027-02-28', OPEN)]).toEqual([30, 35, 42]);
    for (let n = 1; n < 400; n++) { const d = addWork(OPEN, n); expect(inRest(d), d).toBe(false); expect(workGap(d, OPEN)).toBe(n); }
  });
  it('只定了开工：水电、量门、墙面、保洁都让开过年，搬家从全弄完那天起挑', async () => {
    const { moveFrom } = await import('../src/services/reno');
    put(picked(['zhuangxiu', OPEN, '装修']));
    expect(await dates()).toMatchObject({ 水电验收: '2027-01-09', 量门和橱柜: '2027-01-21', 墙面瓷砖验收: '2027-02-28', 约保洁清垃圾: '2027-03-13' });
    expect((await line()).map((s) => s.name)).toEqual(['水电验收', '量门和橱柜', '墙面瓷砖验收', '装门', '安灶', '约保洁清垃圾', '搬家']);
    expect((await line()).filter((s) => inRest(s.date))).toEqual([]);
    expect(moveFrom('2026-12-26')).toBe((await dates()).搬家);
    expect((await line()).at(-1)!.hash).toBe('#/pick?e=banjia&m=2027-03&af=2027-03-18');
  });
  it('搬家自己定得比估的早：「从哪天列起」跟着定的那天，不把定好的那天也当成还轮不到', async () => {
    const { moveFrom } = await import('../src/services/reno');
    put(picked(['zhuangxiu', OPEN, '装修'], ['banjia', '2027-03-06', '搬家']));
    expect(moveFrom('2026-12-26')).toBe('2027-03-06'); // 按工期估是 3月18日
    expect((await line()).filter((s) => s.name !== '搬家').every((s) => s.date < '2027-03-06')).toBe(true); // 前面几步都收到它以前
    put(picked(['zhuangxiu', OPEN, '装修'], ['banjia', '2027-04-02', '搬家']));
    expect(moveFrom('2026-12-26')).toBe('2027-03-18'); // 定得晚的照估的
  });
  it('自己定好的不动，别的让开它：墙面在装门前，保洁在安灶以后、搬家以前（N24g-6）', async () => {
    put(picked(['zhuangxiu', OPEN, '装修'], ['anmen', '2027-02-17', '装门'], ['anzao', '2027-03-06', '安灶'], ['banjia', '2027-04-02', '搬家']));
    const d = await dates();
    expect(d).toMatchObject({ 装门: '2027-02-17', 安灶: '2027-03-06', 搬家: '2027-04-02' });
    expect(d).toMatchObject({ 水电验收: '2027-01-06', 量门和橱柜: '2027-01-16', 墙面瓷砖验收: '2027-01-28', 约保洁清垃圾: '2027-03-13' });
    expect((await line()).some((s) => s.late)).toBe(false);
    // 刚开工就换的入户门，不是这条线后头的那扇
    put(picked(['zhuangxiu', OPEN, '装修'], ['anmen', '2026-12-28', '换门']));
    expect((await line()).find((s) => s.name === '装门')!.set).toBeUndefined();
    // 装的是店面：不安灶，后面接开业
    put(picked(['zhuangxiu', OPEN, '装修'], ['kaiye', '2027-05-01', '开业']));
    const shop = (await import('../src/services/reno')).renoLine({ name: '店面装修', date: OPEN });
    expect(shop.map((s) => s.name)).toEqual(['水电验收', '量门和橱柜', '墙面瓷砖验收', '装门', '约保洁清垃圾', '开业']);
    expect(shop.at(-1)).toMatchObject({ date: '2027-05-01', set: true });
  });
  it('改了一步，后面跟着挪，改过的不再说是估的；赶不上自己定的那天，照实说（N24g-2）', async () => {
    const { renoMove } = await import('../src/services/reno');
    const { followRows } = await import('../src/services/homePlan');
    put(picked(['zhuangxiu', OPEN, '装修'], ['anmen', '2027-02-17', '装门'], ['anzao', '2027-03-06', '安灶'], ['banjia', '2027-04-02', '搬家']));
    at('2027-01-04'); renoMove((await line())[0], '2027-01-13');
    expect(await dates()).toMatchObject({ 水电验收: '2027-01-13', 量门和橱柜: '2027-01-23', 墙面瓷砖验收: '2027-02-27', 约保洁清垃圾: '2027-03-20' });
    expect((await line()).filter((s) => s.late).map((s) => s.name)).toEqual(['装门']);
    const rows = followRows('2027-01-04');
    expect(rows.find((x) => x.name === '水电验收')!.guess).toBeUndefined();
    expect(rows.find((x) => x.name === '量门和橱柜')!.guess).toMatch(/两个月工期估的，过年停工不算，哪天跟工长对一下，不对就改日子/);
  });
  it('「拖了一周」后面都挪；「验过了」进办过的事，首页那行换下一件；点错了改个日子就回来', async () => {
    const { renoDone, renoLater, renoMove, renoNow } = await import('../src/services/reno');
    const { followRows } = await import('../src/services/homePlan');
    const { doneDates } = await import('../src/services/homeLine');
    put(picked(['zhuangxiu', OPEN, '装修']));
    at('2027-01-09'); const was = await dates();
    renoLater((await line())[0], '2027-01-09');
    const now = await dates();
    expect(now.水电验收).toBe('2027-01-16');
    for (const n of ['量门和橱柜', '墙面瓷砖验收', '约保洁清垃圾']) expect(now[n] > was[n], n).toBe(true);
    expect(Object.values(now).some(inRest)).toBe(false);
    at('2027-01-17'); renoDone((await line())[0], '2027-01-17'); // 第二天才点，算验收那天的
    expect((await line())[0]).toMatchObject({ date: '2027-01-16', done: true });
    expect(doneDates('2027-01-17').map((x) => [x.name, x.date])).toContainEqual(['水电验收', '2027-01-16']);
    expect(followRows('2027-01-17').map((x) => x.name)).not.toContain('水电验收');
    expect(renoNow('2027-01-17')?.date).toBe(OPEN);
    expect(memoDone('水电验收')).toBe('验过了');
    renoMove((await line())[0], '2027-01-20');
    expect((await line())[0]).toMatchObject({ date: '2027-01-20' });
    expect((await line())[0].done).toBeUndefined();
    expect(doneDates('2027-01-21').map((x) => x.name)).not.toContain('水电验收');
  });
  it('工地上的都办完了，搬家还没挑：线还在，首页说两个礼拜；挑了、点了「不用挑了」就收；搬家那天过了整条收', async () => {
    const { renoDone, renoNow } = await import('../src/services/reno'), { soonDays } = await import('../src/services/homePlan');
    const base = picked(['zhuangxiu', OPEN, '装修']);
    put(base); at('2027-01-09');
    expect((await line()).find((s) => s.key?.startsWith('约保洁'))).toMatchObject({ note: '柜子装完再打扫，搬家哪天也该挑了。', tip: '搬家哪天也该挑了' });
    at('2027-03-13');
    for (const s of (await line()).filter((x) => x.key)) renoDone(s, '2027-03-13');
    const ask = async (d: string) => { at(d); return (await soonDays(d)).filter((x) => x.reno).map((x) => x.name); };
    expect(await ask('2027-03-13')).toEqual(['搬家的日子还没挑']);
    expect(await ask('2027-03-27')).toEqual(['搬家的日子还没挑']);
    expect(await ask('2027-03-28')).toEqual([]);
    expect(renoNow('2027-04-10')?.date).toBe(OPEN); // 首页不催了，「我的」里还在
    expect(renoNow('2027-05-20')).toBeUndefined();
    const ls = Object.fromEntries(Object.entries({ ...localStorage })) as Record<string, string>, raw = Object.fromEntries(Object.entries(ls).map(([k, v]) => { try { return [k, JSON.parse(v) as unknown]; } catch { return [k, v]; } }));
    let t = '', after = '';
    await page('#/wode', '2027-03-14', { ...HOME, ...raw }, { act: async (c) => {
      const li = () => c.querySelector<HTMLElement>('.next-steps li:last-child')!;
      t = li().textContent!; await tap(/^不用挑了$/)(li()); await settle(c); after = li().textContent!;
    } });
    expect(t).toMatch(/搬家大约3月中，还没定去挑/);
    expect(after).toContain('好，不再提。要挑的时候，去「选日子」。');
    expect(after).not.toMatch(/去挑|不用挑了/);
    expect(renoNow('2027-03-14')).toBeUndefined();
    put({ ...picked(['zhuangxiu', OPEN, '装修'], ['banjia', '2027-04-02', '搬家']) }); at('2027-03-14');
    expect([renoNow('2027-04-02')?.date, renoNow('2027-04-03')]).toEqual([OPEN, undefined]);
    expect((await line()).find((s) => s.key?.startsWith('约保洁'))!.tip).toBe('搬家的车也可以先问价');
    // 店面后面是开业，不说搬家的车
    const { renoLine } = await import('../src/services/reno');
    put(picked(['zhuangxiu', OPEN, '店面装修'], ['kaiye', '2027-05-01', '开业']));
    expect(renoLine({ name: '店面装修', date: OPEN }).map((s) => s.note ?? '').join('')).not.toContain('搬家');
  }, 60_000);
  it('首页点开就是整条线：说「不对就改」的地方有「改日子」；点「验过了」那行收走', async () => {
    const ls = { ...HOME, ...picked(['zhuangxiu', OPEN, '装修']) };
    let t = '', first: string[] = [];
    await page('#/today', '2027-01-09', ls, {
      act: async (c) => {
        first = [c.querySelector('.today-picked')!.textContent!];
        await openLine(c); t = c.querySelector('.next-more')!.textContent!;
        expect([...c.querySelectorAll('.next-more button')].filter((b) => /^改日子/.test(b.textContent ?? '')).length).toBe(4);
        await tap(/^验过了$/)(c); await settle(c);
        first.push(c.querySelector('.today-picked')?.textContent ?? '', c.querySelector('.next-more')!.textContent!);
      },
    });
    expect(t).toContain('装修到哪了');
    expect(t).toContain('不对就改日子');
    expect(first[0]).toContain('今天验水电');
    expect(first[1]).not.toContain('水电');
    expect(first[2]).toContain('1月9日水电验过了');
    const mine = await page('#/wode', '2027-01-09', ls);
    expect(mine.txt).toContain('装修到哪了');
    expect(mine.txt).not.toContain('还没有。挑到合适的一天');
  }, 60_000);
  it('估的那天过了、没点「验过了」的，首页接着问，七天以后不再问；点开就能答', async () => {
    const ls = { ...HOME, ...picked(['zhuangxiu', OPEN, '装修']) };
    const strip = async (d: string) => (await page('#/today', d, ls)).el.querySelector('.today-picked')?.textContent ?? '';
    expect(await strip('2027-01-08')).toContain('明天验水电'); // 不说「明天是水电验收」
    expect(await strip('2027-01-10')).toContain('水电验过了吗？');
    expect(await strip('2027-01-17')).not.toContain('水电');
    let t = '';
    await page('#/today', '2027-01-10', ls, { tag: '答', act: async (c) => { await openLine(c); await tap(/^验过了$/)(c); await settle(c); t = c.querySelector('.next-more')!.textContent!; } });
    expect(t).toContain('1月9日水电验过了'); // 过了才点的算原来那天
  }, 90_000);
  it('从那条线去挑装门：一路叫装门，说明从哪天列起，前面几天不盖章；说能早办的就从今天挑', async () => {
    const hash = `#/pick?e=anmen&m=2027-03&af=2027-03-23&n=${encodeURIComponent('装门')}`, ls = { ...HOME, ...picked(['zhuangxiu', '2027-01-14', '装修']) };
    const cell = (c: HTMLElement, d: string) => c.querySelector(`[data-date="${d}"]`)!.className;
    let a: string[] = [], b: string[] = [];
    const p = await page(hash, '2027-03-08', ls, { act: async (c) => { a = [cell(c, '2027-03-09'), cell(c, '2027-03-27')]; await tap(/能早办的，看近的/)(c); await settle(c); b = [cell(c, '2027-03-09')]; } });
    expect(p.txt).toContain('装门');
    expect(a[0]).toContain('is-past'); expect(a[0]).not.toMatch(/lv-/); expect(a[1]).toMatch(/lv-/);
    expect(b[0]).toMatch(/lv-top/);
  }, 60_000);
});
