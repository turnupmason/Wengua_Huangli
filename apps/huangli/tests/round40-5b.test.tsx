// @vitest-environment jsdom
/** 第三十三批第 5 组，整页打开看的那几条。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Jia } from '../src/services/jia';
import { shunSays, shunTitle, type Shuns } from '../src/domain/shun';
import { cellCode } from '../src/domain/shun';
import { duoNotes } from '../src/domain/duo';
import { forMeDays } from '../src/services/forMe';
import { setAnswer } from '../src/services/homeLine';
import { outOn } from '../src/services/meet';
import { comingDates } from '../src/services/picked';
import { dayFacts, readShuns } from '../src/services/shun';
import { add, see, setup, settle, tap, type Page } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const ME = (birth: string, x: Partial<Jia> = {}) => ({ name: '我', single: true, birth, ...x }) as never;
let k = 0;
const open = (s: { at: string; jia?: never; ls?: Record<string, unknown>; hash?: string; act?: (c: HTMLElement) => Promise<void> | void }) => { vi.setSystemTime(new Date(s.at)); return see(s.hash ?? '#/today', { member: true, tag: `r405b${k++}`, ...s }); };
const plain = (s = '') => s.replace(/[\u2060\u200b\u00a0\s]/g, '');
const lead = (p: Page) => plain(p.el.querySelector('.leaf-sum')?.textContent ?? '');

describe('顺不顺：问哪句答哪句，「黄历说」照抄那天首页（L01h-3、r01h-3、N34g-4）', () => {
  it('首页问哪几天，点进去头一句就答那几天；一天没顺、天数少也照实答', () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n, seen = new Set<string>();
    for (let i = 0; i < 4000; i++) {
      const all = Object.fromEntries(Array.from({ length: 3 + rnd(20) }, (_, j) => [add('2026-12-01', j), { v: ([1, 0, -1] as const)[rnd(3)], j: !rnd(4), ...(rnd(5) ? { f: Array.from({ length: 4 }, () => '11120'[rnd(5)]).join('') } : {}) }])) as Shuns;
      const title = shunTitle(all), first = shunSays(all)[0], asked = /^黄历(.+)那几天，你过得怎样$/.exec(title)?.[1];
      seen.add(asked ? '问那几天' : title);
      expect(first, title).toMatch(asked ? new RegExp(`黄历${asked}`) : title === '看你的规律' ? /^记了 \d+ 天：/ : /^(对得上|大致对得上|两边差不多|和说的反过来)/);
      expect(first).not.toMatch(/ 0 天/);
    }
    expect([...seen].sort()).toEqual(['看你的规律', '看黄历说的准不准', '问那几天']);
  });
  it('大事另挑日子的是哪几天，写出来（35h-7）', () => {
    const says = (n: number) => shunSays(Object.fromEntries(Array.from({ length: 6 }, (_, i) => [add('2026-12-29', i), { v: i ? 1 : 0, s: i < n ? '冲你；大事另挑日子' : '见面顺' }])) as Shuns).find((s) => /大事另挑/.test(s));
    expect([says(0), says(1), says(4), says(5)]).toEqual([undefined, '黄历叫大事另挑日子的有 1 天，没有不顺：12月29日。', '黄历叫大事另挑日子的有 4 天，没有不顺：12月29日、30日、31日、1月1日。', '黄历叫大事另挑日子的有 5 天，没有不顺。']);
  });
  it('记的那句就是那天首页说的那句：没填生日的、填了的，整整两周', async () => {
    const bad: string[] = [];
    for (const jia of [undefined, ME('1996-08-14')]) for (let i = 0; i < 14; i++) {
      const day = add('2026-12-24', i), p = await open({ at: `${day}T20:10`, jia }), home = lead(p), big = plain(p.el.querySelector('.leaf-body, .leaf')?.textContent ?? '');
      const said = (await dayFacts(day)).s ?? '';
      if (!said) bad.push(`${day} 没记下`);
      for (const x of plain(said).split('；')) if (!home.replace(/今天/g, '').includes(x.replace(/那天/g, '').slice(0, 9)) && !(/大事另挑日子$/.test(x) && /大事/.test(big))) bad.push(`${day}｜首页：${home}｜记下：${said}`);
      if (/日子吉利/.test(said) !== /日子吉利|日子好|好日子/.test(home) && /日子吉利/.test(said)) bad.push(`${day}｜首页没说吉利：${home}｜${said}`);
    }
    expect(bad).toEqual([]);
  }, 300_000);
  it('以前记的打开规律页时补上；取的时候说正在取，不说没取到；补上以后一行一行就是那天首页那句', async () => {
    const day = '2026-12-24', old = Object.fromEntries([0, -1, -2, -3].map((n) => [add(day, n), { v: 1 }]));
    const p = await open({ at: `${day}T20:10`, jia: ME('1996-08-14'), hash: '#/shun', ls: { 'huangli.shun.v1': old } });
    await vi.waitFor(() => expect(Object.values(readShuns()).every((x) => x.s)).toBe(true), { timeout: 20_000 });
    await settle(p.el);
    const page = plain(p.el.textContent ?? '');
    expect(page).not.toMatch(/没取到|没特别说/);
    for (const x of Object.values(readShuns())) expect(page).toContain(plain(x.s!).split('；')[0]);
  }, 60_000);
});

describe('约 TA：首页、这一周、提醒一处算（05h-3、05h-4、35h-3）', () => {
  const XZ = { 'huangli.ta.v1': { name: '学长', birth: '2006-10-05', mate: true } }, me = ME('2007-06-20');
  const row = (p: Page, name: string) => plain([...p.el.querySelectorAll('.shun-thing')].find((x) => plain(x.textContent ?? '').startsWith(name))?.textContent ?? '');
  it('首页叫先忙自己的那天，下周怎么安排也写；没有哪天合适也不说「哪天都行，大家有空就好」', async () => {
    const at = '2026-12-27T21:12', ls = { ...XZ, 'huangli.picked.v1': { chuaner: ['2026-12-30'] }, 'huangli.picked.info.v1': { 'chuaner|2026-12-30': { a: '2026-12-23', j: '我', c: 1 } } };
    expect(plain((await open({ at, jia: me, ls })).el.querySelector('.ta-line')?.textContent ?? '')).toMatch(/明天先忙完自己的，再找学长/);
    const x = row(await open({ at, jia: me, ls, hash: '#/zhou' }), '约学长');
    expect(x).toMatch(/12月30日（周三）.*周一、周二先忙自己的/);
    expect(x).not.toMatch(/哪天都行|另有定好的事/); // 那天只是去穿个耳洞
  }, 60_000);
  it('同一个「更好」；那天定好的就是去见 TA，不说「另有定好的事」', async () => {
    const at = '2026-12-23T23:33', ls = { ...XZ, 'huangli.kept.v1': { meet: [{ name: '表白', date: '2026-12-25', hash: '#/today?d=2026-12-25' }] } };
    const home = plain((await open({ at, jia: me, ls, act: tap(/^明天和学长/) /* 约 TA 平常只占一行，点开才说哪天更好（第三十三批第 1 组） */ })).el.textContent ?? '');
    expect(home).toMatch(/不急的，周五更好/);
    expect(home).toMatch(/约学长最近24日，更好的25日/);
    expect(row(await open({ at, jia: me, ls, hash: '#/zhou' }), '约学长')).toMatch(/12月24日（周四）12月25日（周五）更好/);
  }, 60_000);
  it('随便挑的十几对人，60 天里随便哪七天都不超过三回，也不是一回都没有', async () => {
    vi.setSystemTime(new Date('2026-12-24T10:00'));
    localStorage.clear();
    const all = await Promise.all(['2001-08-14', '2002-11-05', '1994-07-09', '1996-08-14', '1988-11-05', '1999-02-20'].map((b) => forMeDays(b, '2026-12-21', 67, {})));
    for (const a of all) for (const b of all) if (a !== b) {
      const d = duoNotes(a, b, '小鹿', () => '').map((x) => x.d);
      expect(d.length).toBeGreaterThan(7);
      for (const x of d) expect(d.filter((y) => y >= x && y <= add(x, 6)).length, `${x} 起七天`).toBeLessThanOrEqual(3);
    }
  }, 120_000);
  it('定了出门没定哪天回的，走的那天起四天不劝约；定了返程的到返程那天；天天跑车的不管', () => {
    const go = (picked: object, drive?: object) => { localStorage.clear(); localStorage.setItem('huangli.picked.v1', JSON.stringify(picked)); if (drive) localStorage.setItem('huangli.drive.v1', JSON.stringify(drive)); return Array.from({ length: 7 }, (_, i) => add('2027-01-20', i)).filter(outOn).map((d) => d.slice(8)); };
    vi.setSystemTime(new Date('2027-01-18T10:00'));
    expect(go({ chuxing: ['2027-01-21'] })).toEqual(['21', '22', '23', '24']);
    expect(go({ chuxing: ['2027-01-21'] }, { on: true })).toEqual(['21']);
    expect(go({ kaoshi: ['2027-01-24'] })).toEqual(['23', '24']); // 考前一天也不约
    expect(go({ chuaner: ['2027-01-22'], titou: ['2027-01-23'] })).toEqual([]);
  });
});

describe('同一天的四格，哪儿写的都一个字不差（05h-5）', () => {
  it('60 天：三天前「往后 7 天」、当天早上、办完了以后、记「顺不顺」的、第二天补记的', async () => {
    const births = ['2007-06-20', '1994-07-09', '1996-08-14', '1988-11-05', '1999-02-20'], events = ['chuaner', '', 'banjia', 'chuxing', 'kaoshi', 'qiyue', 'titou'], bad: string[] = [];
    let saved = 0;
    for (let i = 0; i < 60; i++) {
      const day = add('2026-12-26', i), birth = births[i % 5], event = events[i % 7], at = (d: string, t: string) => vi.setSystemTime(new Date(`${d}T${t}`));
      const code = async (from: string, n: number) => cellCode((await forMeDays(birth, from, n)).find((x) => x.date === day)!.items);
      localStorage.clear();
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [ME(birth)] }));
      if (event) localStorage.setItem('huangli.picked.v1', JSON.stringify({ [event]: [day] }));
      at(add(day, -3), '10:00');
      const far = await code(add(day, -3), 4);
      at(day, '09:00');
      const home = await code(day, 8);
      at(day, '21:30');
      const own = comingDates('').find((x) => x.date === day);
      if (own) setAnswer(own, 'ok');
      const done = await code(day, 8), kept = i % 4 ? done : (await dayFacts(day)).f;
      at(add(day, 1), '09:00');
      const next = await code(day, 1);
      await new Promise((r) => { setTimeout(r); }); // 让一让，别把测试工具憋超时
      saved += home.includes('0') ? 1 : 0;
      if (new Set([far, home, done, kept, next]).size > 1) bad.push(`${day} ${event} ${[far, home, done, kept, next].join(' ')}`);
    }
    expect(bad).toEqual([]);
    expect(saved).toBeGreaterThan(5); // 真有「缓一缓」的那几天才试得出
  }, 300_000);
  it('首页上过屏的那四格记下来，排提醒重算、第二天补记都照它', async () => {
    const day = '2026-12-30', p = await open({ at: `${day}T10:00`, jia: ME('2007-06-20') });
    await settle(p.el);
    const f = () => (JSON.parse(localStorage.getItem('huangli.talk.v1') ?? '[]') as { d: string; f?: string }[]).find((x) => x.d === day)?.f;
    const had = f();
    expect(had).toMatch(/^[012]{4}$/);
    const { saveTalks, readTalks } = await import('../src/services/talk');
    saveTalks(readTalks().map(({ said: _s, f: _f, ...t }) => t), day);
    expect(f()).toBe(had);
    vi.setSystemTime(new Date('2026-12-31T09:00'));
    expect((await dayFacts(day)).f).toBe(had);
  }, 60_000);
});
