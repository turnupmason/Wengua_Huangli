// @vitest-environment jsdom
/** 第 33 批第 10 组「定好以后」：换一天、取消定日、分享给家人、点手机日历那条回来。每条照试用的人原来的日子走一遍。资料全是虚构的。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { canonical, signShare } from '../server/shareSign';
import { yearOf } from '../src/domain/familyDays';
import { calTimes } from '../src/domain/calTimes';
import { clockSay, shareClock } from '../src/domain/share';
import { toldOf, toldSay } from '../src/domain/told';
import { setWhereCn, setZone } from '../src/services/api';
import { readPicked } from '../src/services/picked';
import { Feel } from '../src/ui/Feel';
import { PickThis } from '../src/ui/PickedDays';
import { copyOf, see, setup, store, tap } from './one-voice/kit';

beforeAll(setup);
/** 手机所在地和那一刻（芝加哥冬天 -06:00）。 */
const at = (tz: string, t: string) => { process.env.TZ = tz; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };
const US = () => at('America/Chicago', '2026-12-23T08:42:00-06:00'), CN = () => at('Asia/Shanghai', '2026-12-23T22:50:00+08:00');
const daniel = { engaged: true, birth: '1995-06-18', nvBirth: '1997-11-02', where: 'local', name: '我家', self: '男' } as never;
const picked = (e: string, d: string, info: object = {}) => ({ 'huangli.picked.v1': { [e]: [d] }, 'huangli.picked.info.v1': { [`${e}|${d}`]: { a: '2026-12-23', ...info } } });
const none = { 'huangli.couple': null };
/** 复制出去那段最后一行的链接，照落地页那段脚本走一遍，看进 App 的是哪一串。 */
const land = (text: string) => {
  const u = new URL(text.trim().split('\n').pop()!), p = u.pathname.slice(u.pathname.indexOf('/s/'));
  const { html } = appPage(new URL(p + u.search, 'https://x.y'))!;
  let to = '';
  new Function('location', 'navigator', /<script>([\s\S]*?)<\/script>/.exec(html)![1])({ pathname: u.pathname, search: u.search, hash: u.hash, replace: (x: string) => { to = x; } }, { serviceWorker: { controller: {} } }); // 装过外壳的马上走；头一回的等 App 下齐，见 round40-8-first
  return { hash: to.slice(to.indexOf('#')), title: /<title>(.*?)<\/title>/.exec(html)![1], desc: /name="description" content="(.*?)"/.exec(html)![1], href: u.href };
};
const call = (path: string, body: unknown, member = false) => handleAlmanacRequest({ method: 'POST', path, params: new URLSearchParams(), authorization: null, json: async () => body }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member, shareKey: 'k' });

describe('1 发给对方的链接，两台手机一个说法（r12h-1）', () => {
  const HOUR = '钟点挑酉时（17–19 点，傍晚）';
  let out: ReturnType<typeof land>;
  it('他定了 5月15日（按两人生日算过：次吉）复制出去：链接带等级和钟点，不带生日，标题不说「平」「不宜」', async () => {
    US();
    const hash = '#/pick?e=jiaqu&m=2027-05&d=2027-05-15', ls = { ...picked('jiaqu', '2027-05-15'), ...none };
    const mine = await see(hash, { jia: daniel, ls, tag: '他这边' });
    expect(mine.txt).toContain(`${HOUR.replace('（', '（当地时间 ')}。上午没有好钟点，当地习惯上午接亲的照习惯来。`); // 人在海外的写明是当地时间
    out = land(await copyOf(hash, { jia: daniel, ls }));
    const q = new URLSearchParams(out.hash.split('?')[1]);
    expect([q.get('v'), q.get('hs'), q.get('bd'), q.get('fx'), q.get('b'), q.get('g')]).toEqual(['次吉', '酉', '1', '1', '丑', '亥']);
    expect(decodeURIComponent(out.href + out.hash)).not.toMatch(/1995|1997|06-?18|11-?02|乙亥|丁丑/);
    expect(out.title).toBe('2027年5月15日（周六）结婚：已定 · 问卦•黄历');
    expect(out.title + out.desc).not.toMatch(/平|不宜|凶|更好/);
  }, 90000);
  it('她在国内点开，手机上什么都没填：先看到同一个结论，不荐「更好的一天」', async () => {
    CN();
    const p = await see(out.hash, { ls: none, tag: '她点开' });
    const card = p.face.slice(p.face.findIndex((x) => /已定/.test(x)));
    expect(card[0]).toBe('婚礼已定 2027年5月15日（周六）');
    expect(card.join('')).toContain(`按两人生日算过：次吉。${HOUR}，说的是办事当地的时间。上午接亲的，照当地习惯定时间。`);
    expect(p.face.join('\n')).not.toMatch(/更好的一天|平，可考虑|5月24日|粗看/);
    expect(p.txt).toContain('对「婚嫁」来说：次吉');
    expect(p.txt).not.toMatch(/对「婚嫁」来说：平/);
  }, 90000);
  it('她点了「就定这天」：往后等级、钟点还照他那边说，再转发也是同一条', async () => {
    CN();
    let g = '';
    const p = await see(out.hash, { ls: none, tag: '她定下', act: async (c) => { await tap(/^就定这天$/)(c); for (let i = 0; i < 200 && !g; i++) { await new Promise((r) => setTimeout(r, 10)); g = JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}')['jiaqu|2027-05-15']?.g ?? ''; } } });
    expect(p.txt).toContain(HOUR);
    expect(toldOf(g)?.tier).toBe('次吉');
    const again = land(await copyOf('#/pick?e=jiaqu&m=2027-05&d=2027-05-15&b=丑&g=亥', { ls: { ...none, ...picked('jiaqu', '2027-05-15', { g }) } }));
    expect(new URLSearchParams(again.hash.split('?')[1]).get('s')).toBe(new URLSearchParams(out.hash.split('?')[1]).get('s'));
  }, 90000);
  it('改过等级的不认：不显示那句结论，也说清要再发一次', async () => {
    CN();
    const p = await see(out.hash.replace(encodeURIComponent('次吉'), encodeURIComponent('上吉')), { ls: none, tag: '改过' });
    expect(p.txt).toContain('没通过核对');
    expect(p.txt).not.toContain('按两人生日算过');
  }, 90000);
  it('以前发出去的旧链接（只有 fx=1）照旧打得开，只说日子', async () => {
    CN();
    const p = await see('#/pick?e=jiaqu&m=2027-05&d=2027-05-15&b=丑&g=亥&fx=1', { ls: none, tag: '旧链接' });
    expect(p.face.join('\n')).toContain('婚礼已定 2027年5月15日（周六）');
    expect(p.txt).not.toMatch(/没通过核对|按两人生日算过|更好的一天/);
  }, 90000);
  it('免费签名口：只签免费口本来就给的；旧签名照样核得上', async () => {
    const link = `e=jiaqu&d=2027-05-15&b=丑&g=亥&v=次吉&hs=酉&bd=1&f=1&fx=1`, couple = { bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' };
    const sign = (l: string) => call('/api/almanac/sign', { link: l, couple });
    const ok = await sign(link);
    expect(ok.status).toBe(200);
    const s = (ok.body as { s: string }).s;
    expect((await call('/api/almanac/verify', { q: `${link}&s=${s}` })).body).toMatchObject({ ok: true });
    expect((await call('/api/almanac/verify', { q: `${link}&s=${s}` })).body).not.toHaveProperty('more'); // 会员才有的理由不给
    for (const bad of [link.replace('v=次吉', 'v=上吉'), link.replace('&f=1', ''), `${link}&h=T1`, link.replace('hs=酉', 'hs=子'), link.replace('b=丑', 'b=寅')]) expect((await sign(bad)).status, bad).toBe(409);
    for (const [k, v] of [['v', '上吉'], ['hs', '午'], ['bd', '0'], ['fx', '0']]) { const q = new URLSearchParams(link); q.set(k, v); q.set('s', s); expect((await call('/api/almanac/verify', { q: String(q) })).body, k).toMatchObject({ ok: false }); }
    // 以前的签名串不带新的几项，一字不差
    const old = 'e=banjia&d=2027-01-14&v=上吉&hs=午&off=480&r=1.41.1';
    expect(canonical(new URLSearchParams(old))).toBe('e=banjia&d=2027-01-14&v=上吉&v0=&hs=午&w=&b=&g=&wg=&fm=&h=&off=480&r=1.41.1');
    expect((await call('/api/almanac/verify', { q: `${old}&s=${await signShare('k', new URLSearchParams(old))}` })).body).toMatchObject({ ok: true });
  });
  it('话怎么拼：平不写等级；两边同一个时区不提「当地」；搬家说家里人', () => {
    const say = (q: string, off?: number) => toldSay(toldOf(q)!, off);
    expect(say('v=平&hs=酉&b=丑&g=亥&bd=1')).toBe(`按两人生日算过，${HOUR}`);
    expect(say('v=上吉&hs=巳&j=2&off=480', 480)).toBe('按家里人的生日和房子朝向算过：上吉。钟点挑巳时（9–11 点，上午）');
    expect(say('v=上吉&hs=巳&off=480', -360)).toBe('这天是上吉。钟点挑巳时（9–11 点，上午），说的是办事当地的时间');
    expect(toldOf('v=x')).toBeNull();
    expect([yearOf('2027-05-15', '2026-12-23'), yearOf('2027-01-03', '2026-12-23'), yearOf('2026-12-30', '2026-01-02')]).toEqual(['2027年', '', '']);
  });
});

describe('2 人在海外、婚礼在广东：发出去的写「时辰按办事当地的钟点」（r12d-1）', () => {
  it('复制的字、分享图、日历备注都不写「芝加哥时间」；自己选了办事城市的照写城市；今日页照旧写人在哪里', async () => {
    US();
    const t = await copyOf('#/pick?e=jiaqu&m=2027-05&d=2027-05-15', { jia: daniel, tag: '2', ls: { ...picked('jiaqu', '2027-05-15'), ...none } });
    expect(t).toContain('（问卦•黄历；时辰按办事当地的钟点；传统民俗参考）');
    expect(t).not.toMatch(/芝加哥|美国中部/);
    expect(shareClock('2027-05-15', '挑酉时（17–19 点，傍晚）。')).toBe('时辰按办事当地的钟点');
    expect(calTimes('2027-05-15', [{ zhi: '酉', range: '17–19', verdict: '吉' } as never], new Set()).note).toBe('时辰按办事当地的钟点');
    expect(clockSay('2027-05-15')).toMatch(/^时辰按.+时间$/);
    try { setZone('America/New_York'); expect(shareClock('2027-05-15', '挑酉时（17–19 点，傍晚）。')).toBe('时辰按纽约时间'); } finally { setZone(''); setWhereCn(false); }
    CN();
    expect(shareClock('2027-05-15', '挑酉时（17–19 点，傍晚）。')).toBe('时辰按北京时间'); // 盲审七 y58m-2：国内的也写，收的人可能在国外
  }, 60000);
});

describe('12 「撤回」只撤最近那一步（r21h-1）', () => {
  it('误定 23 日 → 取消 → 改定 27 日：旧的撤回条收掉，27 日还在；取消以后没再动的，撤回照旧能用', async () => {
    CN();
    store({ ls: picked('titou', '2026-12-23') });
    const at = (date: string) => <><PickThis event="titou" date={date} label="理发剃头" /><Feel /></>;
    const r = render(at('2026-12-23'));
    fireEvent.click(await screen.findByText('取消定日'));
    expect((await screen.findByText('撤回')).closest('p')!.textContent).toBe('已取消定日撤回');
    r.rerender(at('2026-12-27'));
    fireEvent.click(await screen.findByText('就定这天'));
    await waitFor(() => expect(screen.queryByText('撤回')).toBeNull());
    expect(readPicked()).toEqual({ titou: ['2026-12-27'] });
    fireEvent.click(await screen.findByText('取消定日'));
    fireEvent.click(await screen.findByText('撤回'));
    expect(readPicked()).toEqual({ titou: ['2026-12-27'] });
    cleanup();
  });
});

const one = (x: object) => ({ single: true, name: '我', ...x }) as never;
describe('3、4 取消定日以后接一句（N32、N32-22）', () => {
  const H = '#/pick?e=jiechu&m=2027-02&d=2027-02-20', o = { jia: one({ birth: '1994-05-20' }), ls: picked('jiechu', '2027-02-20', { c: 1 }) };
  /** 点「取消定日」，等那张卡出来，再照着点；最后把卡上的链接记下来（点进某天的页不留整棵页面）。 */
  let links: string[] = [];
  const then = (...f: RegExp[]) => async (c: HTMLElement) => { await tap(/^取消定日$/)(c); await waitFor(() => expect(c.textContent).toMatch(/取消了/)); for (const x of f) await tap(x)(c); await waitFor(() => expect(c.textContent).toMatch(/取消了|还定在|天好日子|最好/)); links = [...c.querySelectorAll('.pick-fixed a')].map((a) => `${a.textContent!.replace(/\u00a0/g, ' ')}|${a.getAttribute('href')}`); };
  const T = () => at('Asia/Shanghai', '2027-01-05T19:20:00+08:00');
  it('停在这件事最上面：取消了、日历那条要自己删、不借了还是换一天；不摆价钱，不往外推日子', async () => {
    T();
    const p = await see(H, { ...o, tag: '取消', act: then() }), k = p.face.indexOf('借出钱款 2月20日取消了');
    expect(p.face.slice(k, k + 5)).toEqual(['借出钱款 2月20日取消了', '手机日历里那条还会响，记得删掉。', '不借了，还是换一天？', '换一天', '不借了']);
    expect(p.txt).not.toMatch(/会员多看什么|免费试 7 天|(?<!另有 \d )天好日子|去看 ›/);
  }, 90000);
  it('「不借了」给一样对得上的：年前红包、随礼', async () => {
    T();
    const p = await see(H, { ...o, tag: '不借了', act: then(/^不借了$/) });
    expect(p.txt).toContain('好，收起来了。');
    expect(links).toEqual(['年前红包、随礼要不要记一笔 ›|#/renqing']);
  }, 90000);
  it('「换一天」给别的日子，不再推刚取消的那天；免费、会员同一天', async () => {
    T();
    for (const member of [false, true]) {
      const p = await see(H, { ...o, member, tag: `换一天${member}`, act: then(/^换一天$/) });
      expect(p.face.join('\n'), String(member)).toContain('2月8日（周一）');
      expect(p.face.join('\n'), String(member)).not.toMatch(/2月20日/);
    }
  }, 90000);
  it('丧事只说「换一天」，不问「不办了」；没有对得上的下一步，收个尾就好', async () => {
    T();
    const p = await see('#/pick?e=anzang&m=2027-02&d=2027-02-20', { jia: one({ birth: '1994-05-20' }), ls: picked('anzang', '2027-02-20', { s: '1' }), tag: '丧事', act: then() });
    expect(p.txt).toMatch(/换一天/);
    expect(p.txt).not.toMatch(/不办了/);
    const q = await see('#/pick?e=banjia&m=2027-02&d=2027-02-20', { jia: one({ birth: '1994-05-20' }), ls: picked('banjia', '2027-02-20'), tag: '不搬了', act: then(/^不办了$/) });
    expect(q.txt).toContain('好，收起来了。');
    expect(links).toEqual([]);
  }, 90000);
});

describe('8 换日子只荐一天，几处同一天（r12d-2）；换一天那屏只说一遍（r31h-2）', () => {
  const swap = (e: string, d: string, jia: never, member: boolean, info: object = {}) => see(`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`, { jia, member, ls: { ...picked(e, d, info), ...none }, tag: `换${e}${d}${member}${JSON.stringify(info)}`, act: tap(/^换一天$/) });
  /** 绿框里大字那天（跨年又在两个月以外的写年份，D-0047 第 154 条）：免费的卡是标题下面头一行，会员的卡是「1月最好」下面那行。 */
  const lead = (p: Awaited<ReturnType<typeof see>>) => /(?:好日子[^\n]*|最好)\n(?:(?:\d+ 月先标|月历上都标着)[^\n]*\n)?(?:\d{4}年)?(\d+月\d+日)（周.）/.exec(p.face.join('\n'))?.[1];
  it('婚礼 5月24日换一天：免费、会员都只荐 5月21日；原来那天不算在「还有几天」里', async () => {
    US();
    const [a, b] = [await swap('jiaqu', '2027-05-24', daniel, false), await swap('jiaqu', '2027-05-24', daniel, true)];
    expect(a.face.join('\n')).toMatch(/婚礼还定在2027年5月24日（周一）[\s\S]*2027年5月还有 3 天好日子[\s\S]*5月最好的一天/);
    expect([lead(a), lead(b)]).toEqual(['5月21日', '5月21日']);
    for (const p of [a, b]) expect(p.txt).not.toMatch(/更好的一天，|去看 ›|也是次吉，比定的/);
  }, 90000);
  it('几件事各换一回：免费、会员荐的是同一天，都不是原来那天', async () => {
    CN();
    for (const [e, d] of [['banjia', '2027-01-14'], ['kaiye', '2027-02-11'], ['qiyue', '2027-01-04'], ['anchuang', '2027-03-08'], ['zhuangxiu', '2027-03-15'], ['dinghun', '2027-04-18']]) {
      const jia = one({ birth: '1997-06-15', sex: '女' }), [a, b] = [lead(await swap(e, d, jia, false)), lead(await swap(e, d, jia, true))];
      expect(a, e).toMatch(/日$/);
      expect(a, e).toBe(b);
      expect(a, e).not.toBe(`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`);
    }
  }, 180000);
});
