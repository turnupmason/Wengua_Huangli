/** 第二十五、二十六批：重走（第六批）报的问题，照原路复现。 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerMember } from '../server/almanac';
import { see, setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2027-01-24T10:10:00+08:00')); });
const picked = (o: Record<string, string[]>, n: Record<string, string> = {}) => ({ 'huangli.picked.v1': JSON.stringify(o), 'huangli.picked.info.v1': JSON.stringify(Object.fromEntries(Object.entries(n).map(([k, v]) => [k, { n: v }]))) });
const put = (ls: Record<string, string>) => Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v));
const tier = (date: string) => ((answerMember({ kind: 'event', month: date.slice(0, 7), event: 'chuxing' } as never).body as { days: { date: string; zonghe: { tier: string } }[] }).days.find((d) => d.date === date)!.zonghe.tier);

describe('第六批重走', () => {
  it('下一趟的回程不替人定在凶日（r07e-1、r25e-1）', async () => {
    const { nextTrips } = await import('../src/services/nextTrip');
    expect(tier('2027-02-13')).toMatch(/凶/); // 阿哲那回定的回程
    for (const stay of [2, 8]) for (const x of await nextTrips('2027-01-24', stay)) if (x.back) { expect(tier(x.back), x.back).not.toMatch(/凶/); expect(x.back > x.date).toBe(true); }
    expect((await nextTrips('2027-01-24', 8)).some((x) => x.back)).toBe(true);
    expect((await nextTrips('2027-01-24')).every((x) => !x.back)).toBe(true);
  }, 60000);
  it('满 100 天当天，「今天对我」的图和首页每格同一个词（r04e-1）', async () => {
    put({ 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '2003-06-18', single: true }] }) });
    const { forMeCardOn, forMeDays } = await import('../src/services/forMe'), { loadStore } = await import('../src/services/jia');
    let changed = 0;
    for (let i = 0; i < 27; i++) {
      const d = new Date(Date.parse('2027-01-24T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), s = loadStore();
      const before = (await forMeDays('2003-06-18', d, 1, s.sets[0]))[0].items.map((x) => x.word);
      localStorage.setItem('huangli.kept.v1', JSON.stringify({ next: [{ name: '在一起满 100 天', date: d, hash: '#/today' }] }));
      const page = (await forMeDays('2003-06-18', d, 1, s.sets[0]))[0], card = (await forMeCardOn(d))!;
      if (page.items.some((x, j) => x.word !== before[j])) changed++;
      page.items.forEach((x, j) => { if (!/慢慢来/.test(card.big)) expect(card.lines[j], `${d} ${card.lines[j]}`).toContain(x.word); else expect(page.items.filter((v) => v.word === '缓一缓').length).toBeGreaterThanOrEqual(3); });
      localStorage.removeItem('huangli.kept.v1');
    }
    expect(changed).toBeGreaterThan(0);
  }, 60000);
  it('四格三周内不一字不差（r04-32-5）', async () => {
    const { forMe } = await import('../src/domain/forMe');
    let near = 0, all = 0;
    for (let b = 0; b < 12; b++) {
      const birth = new Date(Date.parse('1996-03-03T00:00:00Z') + b * 137 * 864e5).toISOString().slice(0, 10), last: Record<string, number> = {};
      for (let i = 0; i < 200; i++) for (const x of forMe(birth, new Date(Date.parse('2026-12-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), {} as never)!.items) if (x.word !== '照常') { const k = x.kind + x.say; all++; if (i - (last[k] ?? -99) < 21) near++; last[k] = i; }
    }
    expect(near / all).toBeLessThan(0.08); // 改以前三成多
  });
  it('办完满月酒，问要不要宝宝的提醒，不问过年（r23e-1）', async () => {
    vi.setSystemTime(new Date('2027-01-20T12:06:00+08:00'));
    (window as { webkit?: unknown }).webkit = { messageHandlers: {} };
    const { babyOn } = await import('../src/ui/Nexts');
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ picked: true, birth: true }));
    expect(babyOn()).toBe(false); // 已经开着的不问
    delete (window as { webkit?: unknown }).webkit;
  });
  it('初四到初八，五天不说同一句（r33e-1）；摆酒提前 28 天问（r23e-2）', async () => {
    const { folkLead } = await import('../src/domain/plain'), { holdDay, heldDates } = await import('../src/services/homeLine');
    const xs = [...'四五六七八'].map((c) => folkLead(`正月初${c}`).slice(5, 20));
    expect(new Set(xs).size).toBe(5);
    holdDay('bairi', '2027-03-20', '百日宴', '2027-01-21');
    expect(heldDates('2027-01-21')[0].at).toBe('2027-02-20');
  });
  it('月历上标出自己定的、家里的日子（r36e-1）', async () => {
    vi.setSystemTime(new Date('2027-01-12T10:10:00+08:00'));
    const ls = { ...picked({ banjia: ['2027-01-23'] }), 'huangli.family.v1': JSON.stringify([{ id: 'a', kind: 'birth', name: '奶奶', m: 12, d: 8, from: '1945-01-20' }]) };
    const f = (await see('#/pick?m=2027-01&to=cal', { ls, tag: 'r25-cal' })).face.join('\n');
    expect(f).toMatch(/你的日子：[\s\S]*15日 ?奶奶的农历生日[\s\S]*23日 ?搬家/);
  }, 60000);
  it('出远门：先推「平」的那天，不推凶日；点那天写照常走（N18-X）', async () => {
    const { teaserOf } = await import('../server/almanac'), { pickDefaults } = await import('../src/services/pickArgs');
    vi.setSystemTime(new Date('2027-01-21T09:30:00+08:00'));
    const near = (birth: string) => { const a = pickDefaults('chuxing', { birth, single: true } as never, '2027-01-21'); return teaserOf('2027-01', 'chuxing', a.couple, '2027-01-21', a.zhu, undefined, false, '2027-01-21', undefined, 'now'); };
    expect(near('1984-06-01')).toMatchObject({ flat: 1, days: [{ date: '2027-01-23', tier: '平' }] }); // 原来推 1月22日「凶」
    expect(near('1992-05-05').least!.tier).toBe('凶'); // 一天「平」都没有的，照旧说相对好的那天
    const f = (await see('#/pick?e=chuxing&m=2027-01&d=2027-01-23', { ls: { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1984-06-01', single: true }] }) }, tag: 'r25-ping' })).face.join('\n');
    expect(f).toMatch(/最近能走的，不好不坏/); expect(f).toMatch(/照常走/); expect(f).not.toMatch(/没约的另挑一天/); expect(f).not.toMatch(/1月22日（周五）[^\n]*非走不可/);
  }, 60000);
  it('同住的不叫打越洋电话（r37d-1）；定好「好不好走」的，平日子出门不写缓（N18-F）', async () => {
    const { familyAll } = await import('../src/services/homePlan'), { forMe } = await import('../src/domain/forMe');
    const all = familyAll('2027-01-24', { birth: '1988-09-12', nvBirth: '1990-03-20', me: 'nv' } as never);
    expect(all.length).toBe(2); expect(all.every((x) => x.near)).toBe(true);
    let slow = 0;
    for (let i = 0; i < 60; i++) { const d = new Date(Date.parse('2027-01-24T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), t = { chuxing: '平' } as never; const a = forMe('1990-03-20', d, t)!.items.find((x) => x.kind === 'men')!, b = forMe('1990-03-20', d, t, { go: true })!.items.find((x) => x.kind === 'men')!; if (a.word === '缓一缓') { slow++; expect(b.word).toBe('照常'); } }
    expect(slow).toBeGreaterThan(0);
  });
  it('从日历「该理发了」点进来定那天：写已放进，不再请他放、也不问过年（r02-X）', async () => {
    vi.setSystemTime(new Date('2027-01-16T10:05:00+08:00'));
    const { calFrom, fixDay } = await import('../src/services/homeLine'), { inCal } = await import('../src/services/picked');
    calFrom.add('titou|2027-01-23');
    expect(fixDay('titou', '2027-01-23')).toBe(true);
    expect(inCal('titou', '2027-01-23')).toBe(true);
    expect(fixDay('banjia', '2027-01-23')).toBe(true);
    expect(inCal('banjia', '2027-01-23')).toBe(false); // 别的事照旧请他放
    calFrom.clear();
  });
  it('首页「理发改天」写哪天可以；晚上问剪了吗，旁边就能答（r02-Q、r02e-1）', async () => {
    vi.setSystemTime(new Date('2026-12-23T12:20:00+08:00'));
    const f = (await see('#/today', { ls: { 'huangli.last.v1': 'titou' }, tag: 'r25-hair' })).face.join('\n');
    expect(f).toMatch(/理发改天，(明天|下?周.|\d+月\d+日)(可以|能理)[^。]*。/);
    let lead = '';
    await see('#/today', { ls: { 'huangli.shun.from': '2026-12-20' } /* 头一天来的照说（L01），过了头一天才不念叨 */, tag: 'r25-hair0', act: async () => { lead = document.querySelector('.leaf-sum')!.textContent!; } });
    expect(lead).not.toMatch(/理发改天/); // 一件事都没问过的，平日不念叨，周末才说（N13g-4）
    vi.setSystemTime(new Date('2026-12-27T18:30:00+08:00'));
    const g = (await see('#/today', { ls: picked({ titou: ['2026-12-27'] }), tag: 'r25-cut', act: async () => { const b = [...document.querySelectorAll<HTMLButtonElement>('.leaf-sum button')].find((x) => /剪完了/.test(x.textContent ?? '')); expect(b).toBeTruthy(); b!.click(); await new Promise((r) => setTimeout(r, 300)); } })).face.join('\n');
    expect(g).toMatch(/剪(好|完)了|下回/);
    expect(localStorage.getItem('huangli.after.v1') ?? '').toMatch(/2026-12-27/);
  }, 60000);
  it('小组件的忌和首页忌栏一致（r27e-1）；付过的款列进办过的事（r27d-4）；好钟点过了的发出去不说还能办（r27e-2）', async () => {
    const { leafDay } = await import('../src/domain/leafDay'), { widgetJson } = await import('../src/services/remind'), { doneDates } = await import('../src/services/homeLine');
    const leaf = (await import('../server/almanac')).leafOf('2027-02-17') as never;
    const w = JSON.parse(widgetJson([leafDay(leaf)], '2027-01-24')) as { days: { ji: string[] }[] };
    expect(w.days[0].ji.join()).toMatch(/理发/);
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ next: [{ name: '付款', date: '2027-01-08' }, { name: '对方还钱', date: '2027-01-09' }] }));
    expect(doneDates('2027-01-24')).toEqual([]); // 一个月以内的首页先问办了没有
    expect(doneDates('2027-02-24').map((x) => x.name)).toEqual(['付款']);
  });
  it('「面试能自己挑哪天的」点了要有下文：最近那天是周日，往后找到上班日（r22e-1）', async () => {
    vi.setSystemTime(new Date('2026-12-23T13:22:00+08:00'));
    const { aheadDay } = await import('../src/services/ahead');
    const x = (await aheadDay('2026-12-23', 'kaoshi', {} as never, undefined, undefined, true))!;
    expect(x.t).toMatch(/吉|平/);
    expect(new Date(`${x.d}T00:00:00Z`).getUTCDay() % 6).not.toBe(0);
  }, 60000);
  it('问「今天的……」第二天就问准不准；考试出分那类照旧等（r22-F）', async () => {
    const { askFrom } = await import('../src/domain/asks');
    expect(askFrom({ q: '今天的需求评审能过吗', date: '2026-12-24' } as never)).toBe('2026-12-25');
    expect(askFrom({ q: '今天考研考得过吗', date: '2026-12-24' } as never) > '2026-12-26').toBe(true);
  });
});

describe('到 8 分还差的那一样', () => {
  it('染发就叫染发：搜到带叫法，定了、办完都不说剪（r25-A5）', async () => {
    const { searchEvents } = await import('../src/domain/eventSearch'), { finWord } = await import('../src/domain/after');
    for (const [q, n] of [['染头发', '染发'], ['染发', '染发'], ['烫头', '烫发']]) expect(searchEvents(q).hits.find((x) => x.id === 'titou')?.said, q).toBe(n);
    expect(searchEvents('剪头发').hits.find((x) => x.id === 'titou')?.said).toBeUndefined();
    expect(finWord('染发')).toBe('做完了');
    expect(finWord('理发')).toBe('剪完了');
  });
  it('满 100 天那天能发一张图，写「在一起 100 天」（r04）', async () => {
    const ls = { 'huangli.ta.v1': JSON.stringify({ name: '小林', birth: '1996-04-08' }), 'huangli.kept.v1': JSON.stringify({ next: [{ name: '在一起满 100 天', date: '2027-01-24', hash: '#/today' }] }) };
    const on = await see('#/today', { ls, jia: { birth: '2003-06-18', single: true } as never, tag: '满百天' });
    expect(on.face.join('\n')).toMatch(/今天和小林\s*在一起满 100 天，好好过/); // 第三十三批第 1 组：行头说「今天和小林」，后面不再说一遍今天
    expect(on.face.join('\n')).toContain('发一张图');
    const off = await see('#/today', { ls: { 'huangli.ta.v1': ls['huangli.ta.v1'] }, jia: { birth: '2003-06-18', single: true } as never, tag: '平常天' });
    expect(off.face.join('\n')).not.toContain('发一张图');
  }, 60000);
  it('和 TA 那几句：一个月里同一类不重样（r01e-2）', async () => {
    const { duoSay } = await import('../src/domain/duo');
    const f = (date: string, w: string) => ({ date, items: ['ren', 'shi', 'qian', 'men'].map((kind) => ({ kind, word: w })) }) as never;
    for (const [a, b] of [['顺', '顺'], ['顺', '照常'], ['照常', '照常'], ['缓一缓', '照常'], ['照常', '缓一缓'], ['缓一缓', '缓一缓']]) {
      const xs = Array.from({ length: 9 }, (_, i) => duoSay(f(`2027-01-${String(4 + i).padStart(2, '0')}`, a), f(`2027-01-${String(4 + i).padStart(2, '0')}`, b), '小林'));
      expect(new Set(xs).size, `${a}${b}`).toBe(9);
    }
  });
  it('十二天冲一回，隔两回也不是同一句（r35d-6）', async () => {
    const { talkOf } = await import('../src/domain/talk');
    const day = (d: string) => ({ d, w: '周四', l: '初一', t: '平', p: { t: '', s: '' }, s: '', yi: [], ji: [], h: '', v: '' }) as never;
    const says = ['2026-12-31', '2027-01-12', '2027-01-24'].map((d) => talkOf(day(d), undefined, { who: '你' }).say.split('。')[0]);
    expect(new Set(says).size, says.join('/')).toBe(3);
  });
  it('早上那句：好时辰和避开的钟点撞上一截，只留一句（N18-U）', async () => {
    const { crossHours } = await import('../src/domain/goodHours');
    expect(crossHours('7–9 点', '7–11 点')).toBe(true);
    expect(crossHours('9–11、17–19 点', '15–19 点')).toBe(true);
    expect(crossHours('9–11 点', '11–13 点')).toBe(false);
    expect(crossHours('9–11 点', '')).toBe(false);
  });
  it('初一十五：选了当天早上也说的，早上再响一回（r05e-3）', async () => {
    const { notices } = await import('../src/domain/remind');
    const moons = [{ date: '2027-02-06', lunar: '正月初一' }, { date: '2027-02-20', lunar: '十五' }] as never;
    const at = (r: object) => notices(r as never, '2027-01-24T09:00', { days: [], picked: [], moons }).map((x) => x.at);
    expect(at({ moon: true })).toEqual(['2027-02-05T20:00', '2027-02-19T20:00']);
    expect(at({ moon: true, moonAm: true })).toEqual(['2027-02-05T20:00', '2027-02-06T08:00', '2027-02-19T20:00', '2027-02-20T08:00']);
  });
  it('设置里选了「整月」，图标点开先看月历；带着地址来的照原来（r36e）', async () => {
    const { readFileSync } = await import('node:fs');
    const code = readFileSync('index.html', 'utf8').split('\n').find((x) => x.includes("'huangli.start'"))!;
    const go = (hash: string, start?: string) => { localStorage.clear(); if (start) localStorage.setItem('huangli.start', start); const to: string[] = []; new Function('location', 'localStorage', 'history', code)({ hash, search: '' }, localStorage, { replaceState: (_: unknown, __: string, u: string) => to.push(u) }); return to[0]; };
    expect(go('')).toBeUndefined();
    expect(go('', 'month')).toBe('#/pick?to=cal');
    expect(go('#/today?d=2027-01-30', 'month')).toBeUndefined();
  });
  it('App：头一趟出远门定好，就问每天那句要不要带上跑长途避开几点；放过日历的家人只放新记的（N18-T、37c-4）', async () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    try {
      const { render, cleanup } = await import('@testing-library/react'), { createElement: h } = await import('react');
      const { DriveAsk } = await import('../src/ui/DriveAsk'), { FamilyDays } = await import('../src/ui/FamilyDays');
      put({ ...picked({ chuxing: ['2027-01-29'] }), 'huangli.remind.v1': JSON.stringify({ daily: '08:00', picked: true }) });
      expect(render(h(DriveAsk, { date: '2027-01-29' } as never)).container.textContent).toContain('顺带说跑长途避开几点，要不要？');
      cleanup();
      put({ 'huangli.family.v1': JSON.stringify([{ id: 'a', kind: 'birth', name: '婆婆', m: 2, d: 18 }, { id: 'b', kind: 'birth', name: '我妈', m: 12, d: 6 }]) });
      const text = () => { const t = render(h(FamilyDays)).container.textContent!; cleanup(); return t; };
      expect(text()).toContain('加到日历'); // App 里没开生日提醒的，和「到日子提醒我」并排，只写短的（第 5 组）
      put({ 'huangli.nextask.v1': JSON.stringify({ 历家: '婆婆2-18' }) });
      expect(text()).toContain('新记的 1 个加到日历，往后 5 年');
      put({ 'huangli.nextask.v1': JSON.stringify({ 历家: '婆婆2-18|我妈12-6' }) });
      expect(text()).toMatch(/都加到日历了。再加一次/);
    } finally { vi.unstubAllGlobals(); }
  }, 60000);
  it('订婚同是「平」，白天钟点能用的那天排前面（r11e-2）；满月后最近那天只有几点能用也写（r23e-4）', async () => {
    const { teaserOf } = await import('../server/almanac'), { pickDefaults } = await import('../src/services/pickArgs');
    const { couple, zhu } = pickDefaults('dinghun', { birth: '1996-08-12', nvBirth: '1998-03-25', self: '女', engaged: true } as never, '2026-12-23');
    const t = teaserOf('2027-01', 'dinghun', couple, '2026-12-23', zhu, undefined, false, '2026-12-23');
    expect(t.best).toMatchObject({ date: '2027-01-23', tier: '平', late: '只有 7–9 点能用' });
    const kid = teaserOf('2027-01', 'titai', undefined, '2027-01-08', undefined, undefined, false, '2027-01-01') as { near?: { date: string; late?: string; hour?: string } };
    if (kid.near) expect(kid.near.late ?? kid.near.hour, JSON.stringify(kid.near)).toBeTruthy();
  });
});
