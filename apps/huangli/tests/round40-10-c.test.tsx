// @vitest-environment jsdom
/** 第 33 批第 10 组「定好以后」之三：第二轮补的（D-0047 第 154 条），和原来只在浏览器里看过的几件。资料全是虚构的。 */
import { waitFor } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayOf, dropLabel, plus, yearOf } from '../src/domain/familyDays';
import type { DigestDay } from '../src/domain/digest';
import type { Talk } from '../src/domain/talk';
import { lineItems, lineOf } from '../src/services/homeLine';
import { pickedPlan, soonDays } from '../src/services/homePlan';
import { notices } from '../src/domain/remind';
import { widgetJson } from '../src/services/remind';
import { see, setup } from './one-voice/kit';

const phone = vi.hoisted(() => ({ on: false }));
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => phone.on }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => ({ notifications: [] }), addListener: async () => ({ remove() {} }) } }));

beforeAll(setup);
beforeEach(() => { phone.on = false; });
const at = (t: string, tz = 'Asia/Shanghai') => { process.env.TZ = tz; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };
type Set = [event: string, date: string, info?: object];
const picked = (...xs: Set[]) => ({ 'huangli.picked.v1': Object.fromEntries(xs.map(([e, d]) => [e, [d]])), 'huangli.picked.info.v1': Object.fromEntries(xs.map(([e, d, o]) => [`${e}|${d}`, { a: '2026-12-01', ...o }])) });
const put = (o: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, JSON.stringify(v)); };
const flat = (s: string) => s.replace(/\s/g, '');

describe('年份只有一条规矩：跨了年、又在两个月以外才写', () => {
  it('两个月整不写，多一天就写；往前也一样；同一年不写', () => {
    const t = '2026-12-24';
    expect(yearOf(plus(t, 60), t)).toBe('');
    expect(yearOf(plus(t, 61), t)).toBe('2027年');
    expect(yearOf('2026-12-31', '2026-01-01')).toBe('');
    expect(dayOf('2026-12-10', '2027-01-30')).toBe('12月10日');
    expect(dayOf('2026-09-10', '2027-01-30')).toBe('2026年9月10日');
    expect(dropLabel('搬家', '2027-05-21', t)).toBe('去掉：搬家 2027年5月21日');
  });
  it('已定那张卡、「我的」列表、手机上的通知，同一天同一个写法', async () => {
    at('2026-12-24T10:00:00+08:00');
    const ls = picked(['banjia', '2027-05-21'], ['titou', '2027-01-10']);
    for (const [e, d, say] of [['banjia', '2027-05-21', '搬家已定2027年5月21日'], ['titou', '2027-01-10', '理发已定1月10日']]) expect(flat((await see(`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`, { ls, tag: '年份' })).txt), e).toContain(say);
    const mine = flat((await see('#/wode', { ls, tag: '年份' })).txt);
    expect(mine).toContain('2027年5月21日');
    expect(mine).toContain('2027年1月10日'); // 同一张单子里有一行写了年份的，明年的都写，不一行有一行没有（iPhone 免-28）
    put(ls);
    const say = notices({ picked: true } as never, '2026-12-24T10:00', { days: [], picked: await pickedPlan('2026-12-24'), home: [], moons: [], yas: [], gods: [] } as never);
    const move = say.filter((x) => x.of?.some((k) => k.startsWith('搬家|')));
    expect(move.length).toBeGreaterThan(2);
    // 响的那天看：半年前响的写年份，临到跟前、同一年里的不写
    for (const x of move) expect(/2027年5月21日/.test(x.body), `${x.at} ${x.body}`).toBe(/5月21日/.test(x.body) && x.at < '2027');
  }, 120000);
  it('先放着的、问你定不定那句也是', () => {
    at('2026-12-24T10:00:00+08:00');
    put({ 'huangli.hold.v1': { 'banjia|2027-05-21': { n: '搬家', at: '2026-12-24' } } });
    expect(lineItems('2026-12-24').map((x) => x.name)).toContain('你看过2027年5月21日搬家，定不定？');
  });
  it('别处不自己算年份（只到月份的抬头不算）', () => {
    const own = /slice\(0, 4\)(\)|) ?(===|!==)[^;\n]{0,80}\? '' : `\$\{[^`]{0,40}slice\(0, 4\)\}年`/;
    const bad = ['src/domain', 'src/services', 'src/ui'].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).flatMap((f) => readFileSync(`${d}/${f}`, 'utf8').split('\n').filter((x) => own.test(x)).map(() => `${d}/${f}`)));
    expect(bad.sort()).toEqual(['src/domain/familyDays.ts' /* yearsIn：一张单子一起写不写，就在 yearOf 旁边 */, 'src/domain/pickCard.ts' /* 清明那句：和正看的那天比，不是和今天比 */, 'src/domain/pickCard.ts', 'src/services/homeYear.ts' /* 这两处是「2027年1月」这样的月份 */, 'src/ui/NextThing.tsx' /* 办过的那天：底下就是今年的「一周年」，同一个月日，去年的一律写年份（盲审六 x19m-2） */, 'src/ui/SpanSay.tsx' /* 和问的那段头一天比 */]);
  });
});

describe('大事办完第二天，先接昨天那件', () => {
  const line = async (t: string, ls: object) => { at(`${t}T10:00:00+08:00`); put(ls as never); const xs = lineItems(t, await soonDays(t)); return { xs, l: lineOf(xs, t)! }; };
  it('婚礼第二天：先问昨天的婚礼，明天的回门写在后面，不收进「另有 1 件」', async () => {
    const { xs, l } = await line('2027-05-16', picked(['jiaqu', '2027-05-15']));
    expect(xs.slice(0, 2).map((x) => [x.ask ?? '', x.of ?? x.name])).toEqual([['after', '婚礼'], ['', '回门']]);
    expect(l.say).toMatch(/^昨天的婚礼/);
    expect(l.soon).toBe('明天回门');
  });
  it('今天就有事的、明天要考试的，还是那件在前；昨天只是理发的不抢', async () => {
    expect((await line('2027-05-16', picked(['jiaqu', '2027-05-15'], ['qiyue', '2027-05-16']))).xs[0]!.event).toBe('qiyue');
    expect((await line('2027-05-16', picked(['banjia', '2027-05-15'], ['kaoshi', '2027-05-17']))).xs[0]!.event).toBe('kaoshi');
    expect((await line('2027-05-16', picked(['banjia', '2027-05-15'], ['qiyue', '2027-05-17']))).xs[0]!.of).toBe('搬家');
    expect((await line('2027-05-16', picked(['chuxing', '2027-05-15'], ['qiyue', '2027-05-17']))).xs[0]!.event).toBe('qiyue');
  });
});

it('办事要缓的那天，桌面小组件不给钟点；天天开车的照样写避开几点（14h-2）', () => {
  at('2026-12-24T10:00:00+08:00');
  localStorage.clear();
  const day = (d: string) => ({ d, w: '周四', l: '冬月十六', t: '宜理发', yi: ['理发'], ji: [], h: '9–11 点', v: '避开 13–15 点', p: { t: '', s: '' } }) as unknown as DigestDay;
  const talk = (d: string, o: object) => ({ d, say: '', brief: '', t: '办事缓一缓', ...o }) as Talk;
  const hs = () => (JSON.parse(widgetJson([day('2026-12-24'), day('2026-12-25'), day('2026-12-26')], '2026-12-24', [], () => '', undefined, [talk('2026-12-24', { hold: true }), talk('2026-12-25', {}), talk('2026-12-26', { mute: true })])) as { days: { h: string }[] }).days.map((x) => x.h);
  expect(hs()).toEqual(['', '9–11 点', '']);
  localStorage.setItem('huangli.drive.v1', JSON.stringify({ on: true, far: true }));
  expect(hs()[0]).not.toBe('');
});

describe('原来只在浏览器里看过的', () => {
  it('当天的事不问「到时提醒我」，明天的照问（15）', async () => {
    phone.on = true; at('2027-01-05T09:00:00+08:00');
    const ask = async (d: string) => (await see(`#/pick?e=qiyue&m=2027-01&d=${d}`, { ls: picked(['qiyue', d]), tag: '问提醒', act: async (c) => { await waitFor(() => expect(c.querySelector('.next-thing')).toBeTruthy(), { timeout: 20000 }); } })).txt;
    expect(await ask('2027-01-05')).not.toMatch(/到时提醒我|到时会提醒你/);
    expect(await ask('2027-01-06')).toMatch(/到时提醒我/);
  }, 120000);
  it('过了那天不说两边钟点（16）', async () => {
    const say = async (now: string) => { at(now, 'America/Los_Angeles'); return (await see('#/pick?e=kaiye&m=2027-01&d=2027-01-05', { member: true, ls: picked(['kaiye', '2027-01-05']), tag: `两边${now}`, act: (c) => c.querySelectorAll('details').forEach((x) => { x.open = true; }) })).txt; };
    expect(await say('2027-01-04T10:00:00-08:00')).toMatch(/北京/);
    expect(await say('2027-01-07T10:00:00-08:00')).not.toMatch(/北京[^，。]*平/);
  }, 120000);
  it('提醒几次都写日期，不和天数混着（N32-12）；多于三次的不排一长串（28）', async () => {
    phone.on = true; at('2026-12-24T10:00:00+08:00');
    const how = async (e: string, d: string) => { let s = ''; await see(`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`, { ls: { ...picked([e, d]), 'huangli.remind.v1': { picked: true } }, tag: '几次', act: async (c) => { await waitFor(() => { s = c.querySelector('.next-on small')?.textContent ?? ''; expect(s).toMatch(/说一次|一共说/); }, { timeout: 20000 }); } }); return s.replace(/[\u00a0\u2060\u200b]/g, (x) => (x === '\u00a0' ? ' ' : '')); };
    expect(await how('jiaqu', '2027-05-15')).toMatch(/^一共说 \d+ 次：明天（12月25日）说要先办的几样，(?:\d+月\d+日、?)+说该办的事，最后是前一晚 8 点和当天早上(?: \d+(?::\d+)? 点?)?$/ /* 盲审三 t05m-8：列出哪几天 */);
    const few = await how('qiyue', '2027-01-07');
    expect(few).toMatch(/^12月31日、前一晚 8 点、当天早上/);
    expect(few).not.toMatch(/提前/);
  }, 120000);
});
