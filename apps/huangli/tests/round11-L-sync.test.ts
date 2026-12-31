/** 第十一轮 L 组：存到账号，几台设备合起来（src/services/keepSync.ts）。用同一个服务端处理函数，资料放内存；全是假资料。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleKeep } from '../server/keep';
import { memoryKeep } from '../server/keepDev';
import { idOf } from '../src/domain/keepList';
import { putStore, loadStore, type Jia } from '../src/services/jia';
import { readPicked } from '../src/services/picked';
import { setTokenProvider } from '../src/services/api';
import { setAnswer, setTicked, ticked, answerOf } from '../src/services/homeLine';
import { readLocalItems } from '../src/services/keep';
import { leave, leftByOther, loadState, peek, sync, turnOff, turnOn } from '../src/services/keepSync';

const who = vi.hoisted(() => ({ id: 'ann' as string | null }));
vi.mock('../src/services/accounts', () => ({ currentUser: async () => (who.id ? { id: who.id } : null) }));

const T0 = Date.parse('2026-12-22T00:00:00Z');
const jwt = (sub: string) => `h.${btoa(JSON.stringify({ sub }))}.s`;
let cloud: ReturnType<typeof memoryKeep>;
let net: 'ok' | 'off' | 'closed' = 'ok';
/** 答复回来之前先做点什么（模拟等答复时又改了、登出了）。 */
let meanwhile: (() => void) | null = null;
let sentBodies: string[] = [];
let clock = T0;
/** 每台设备：各自的存储和钟。 */
const phones: Record<string, { store: Record<string, string>; skew: number }> = {};
let cur = '';
const hold = () => { if (cur) phones[cur].store = { ...localStorage }; };
function use(name: string, skew = 0) {
  hold();
  phones[name] ??= { store: {}, skew };
  localStorage.clear();
  for (const [k, v] of Object.entries(phones[name].store)) localStorage.setItem(k, v);
  cur = name;
  vi.setSystemTime(clock + phones[name].skew);
}
const later = (ms = 60000) => { clock += ms; vi.setSystemTime(clock + phones[cur].skew); };
const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const pick = (...ds: string[]) => set('huangli.picked.v1', { banjia: ds });
const days = () => readPicked().banjia ?? [];
const inCloud = (part = 'home') => { const d = cloud.box('ann').data.get(part); return d ? (JSON.parse(d).items as Record<string, { v: unknown; t: number }>) : {}; };
const on = async (parts: ('home' | 'own')[] = ['home'], uid = 'ann') => { const r = await turnOn(uid, parts, (await peek(uid))!); await sync(); return r; };
const settle = async () => { await sync(); await sync(); };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock = T0; net = 'ok'; meanwhile = null; sentBodies = []; who.id = 'ann'; cur = '';
  for (const k of Object.keys(phones)) delete phones[k];
  localStorage.clear();
  const sub = (a: string | null) => { try { return { sub: JSON.parse(atob(a!.split('.')[1])).sub as string, anonymous: false }; } catch { return null; } };
  cloud = memoryKeep(sub, () => clock);
  setTokenProvider(async () => (who.id ? jwt(who.id) : null));
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (net === 'off') throw new TypeError('offline');
    if (typeof init.body === 'string') sentBodies.push(init.body);
    clock += 20; // 每次存取过一点时间，也省得碰上一分钟 40 次的上限
    const r = await handleKeep(new Request(`https://x${url}`, init), { ...cloud.env, ...(net === 'closed' ? { KEEP_ON: '' } : {}) }, {}, cloud.verify);
    const f = meanwhile; meanwhile = null; f?.();
    return r;
  });
  use('A');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('没打开时', () => {
  it('不联网、不写状态', async () => {
    pick('2027-01-03');
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    await sync();
    expect(f).not.toHaveBeenCalled();
    expect(loadState()).toBeNull();
  });
  it('总开关没开：peek 给 null（页面就不显示开关）', async () => { net = 'closed'; expect(await peek('ann')).toBeNull(); });
});

describe('两台设备', () => {
  it('打开 → 另一台打开：合起来；两边各添一个，都不丢', async () => {
    pick('2027-01-03');
    expect(await on()).toBe('ok');
    use('B'); pick('2027-02-05');
    expect(await on()).toBe('ok');
    expect(days()).toEqual(['2027-01-03', '2027-02-05']);
    use('A'); await settle();
    expect(days()).toEqual(['2027-01-03', '2027-02-05']);
  });
  it('同时改：各改各的都在；同一项后改的为准；两台最后一样', async () => {
    pick('2027-01-03'); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '搬家' } });
    await on(); use('B'); await on();
    use('A'); pick('2027-01-03', '2027-03-01'); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '甲起的' } }); later();
    await sync();
    use('B'); later(); pick('2027-01-03', '2027-04-01'); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '乙后起的' } });
    await settle(); use('A'); await settle();
    for (const p of ['A', 'B']) { use(p); await settle(); expect([p, days(), JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['banjia|2027-01-03'].n]).toEqual([p, ['2027-01-03', '2027-03-01', '2027-04-01'], '乙后起的']); }
  });
  it('准备的事打的勾、办完怎么答的，另一台也看得到', async () => {
    const x = { name: '搬家', date: '2027-01-03' };
    pick(x.date); await on(); use('B'); await on();
    use('A'); later(); setTicked(x, ['水、电、燃气过户，网络移机']); setAnswer(x, 'ok'); await settle();
    use('B'); await settle();
    expect([ticked(x), answerOf(x)]).toEqual([['水、电、燃气过户，网络移机'], 'ok']);
    later(); setTicked(x, []); await settle();
    use('A'); await settle();
    expect([ticked(x), answerOf(x)]).toEqual([[], 'ok']);
  });
  it('删掉的不冒回来：一台删了，另一台一直开着没改过，也跟着删', async () => {
    pick('2027-01-03', '2027-02-05'); await on(); use('B'); await on();
    expect(days()).toHaveLength(2);
    use('A'); later(); pick('2027-02-05'); await settle();
    use('B'); await settle(); expect(days()).toEqual(['2027-02-05']);
    use('A'); await settle(); expect(days()).toEqual(['2027-02-05']);
  });
  it('隔了大半年才打开的那台：删除记号已经过期，删掉的也不冒回来', async () => {
    pick('2027-01-03', '2027-02-05'); await on(); use('B'); await on();
    use('A'); later(); pick('2027-02-05'); await settle();
    later(200 * 864e5); await settle();
    expect(Object.values(inCloud()).filter((x) => x.v === null)).toHaveLength(1);
    pick('2027-02-05', '2027-08-08'); await settle(); // 下一次存的时候清掉过期记号
    expect(Object.values(inCloud()).filter((x) => x.v === null)).toHaveLength(0);
    use('B'); await settle();
    expect(days()).toEqual(['2027-02-05', '2027-08-08']);
  });
  it('断网改完再连：晚到的旧改动不盖掉别处的新改动', async () => {
    set('huangli.picked.v1', { banjia: '2027-01-03' }); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '原来的' } });
    await on(); use('B'); await on();
    net = 'off'; later(); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: 'B 断网时改的' } });
    await sync(); // 没连上，时刻照记
    expect(loadState()!.trouble).toBe('net');
    net = 'ok'; use('A'); later(3600e3); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: 'A 一小时后改的' } }); await settle();
    use('B'); later(3600e3); await settle();
    expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['banjia|2027-01-03'].n).toBe('A 一小时后改的');
    expect(loadState()!.trouble).toBeUndefined();
  });
  it('手机钟快三天：不会一直赢，也不会反复重传', async () => {
    use('fast', 3 * 864e5); pick('2027-01-03'); await on(); await settle();
    use('B'); await on(); later(); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: 'B 后改的' } }); await settle();
    use('fast'); await settle();
    expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['banjia|2027-01-03'].n).toBe('B 后改的');
    const n = sentBodies.length; await settle(); expect(sentBodies.length).toBe(n);
  });
  it('等答复时又改了：新改的不丢，接着存上去', async () => {
    pick('2027-01-03'); await on(); await settle();
    pick('2027-01-03', '2027-02-05'); later();
    meanwhile = () => pick('2027-01-03', '2027-02-05', '2027-03-01');
    await settle(); await settle();
    expect(days()).toHaveLength(3);
    expect(Object.keys(inCloud())).toHaveLength(3);
  });
});

describe('我家', () => {
  const home = (o: object = {}) => ({ name: '我家', birth: '1990-03-04', kids: [{ name: '大宝', birth: '2018-01-02' }], ...o }) as Jia;
  it('孕妇、拿手机的是谁：不上传，合过以后本机的还在', async () => {
    putStore({ cur: 0, sets: [home({ pregnant: true, self: '女' })] });
    await on(); await settle();
    expect(sentBodies.join()).not.toMatch(/pregnant|"self/);
    use('B'); await on(); later(); putStore({ cur: 0, sets: [{ ...loadStore().sets[0], shan: '子' } as Jia] }); await settle();
    use('A'); await settle();
    expect(loadStore().sets[0]).toMatchObject({ pregnant: true, self: '女', shan: '子' });
  });
  it('第一次合、两边「我家」填得不一样：两套都留，各叫各的，日子跟着原来那套', async () => {
    putStore({ cur: 0, sets: [home()] }); await on();
    use('B'); putStore({ cur: 0, sets: [home({ birth: '1988-08-08' })] }); pick('2027-01-03'); set('huangli.picked.info.v1', { 'banjia|2027-01-03': { j: '我家' } });
    expect(await on()).toBe('ok'); await settle();
    expect(loadStore().sets.map((x) => [x.name, x.birth])).toEqual([['我家·2', '1988-08-08'], ['我家', '1990-03-04']]);
    expect(JSON.parse(localStorage.getItem('huangli.picked.info.v1')!)['banjia|2027-01-03'].j).toBe('我家·2');
  });
  it('一台删了整套，另一台断网时又改过：整套留下，两台都有，不只剩改过的那一项', async () => {
    putStore({ cur: 0, sets: [home(), home({ name: '爸妈家', birth: '1960-01-01' })] }); await on(); use('B'); await on();
    use('A'); later(); putStore({ cur: 0, sets: [home()] }); await settle();
    use('B'); later(); putStore({ cur: 0, sets: [home(), home({ name: '爸妈家', birth: '1961-01-01' })] }); await settle(); await settle();
    use('A'); await settle();
    expect(loadStore().sets.find((x) => x.name === '爸妈家')).toMatchObject({ birth: '1961-01-01', kids: [{ birth: '2018-01-02' }] });
  });
  it('一台删了整套，另一台更早时添的孩子晚到：不在账号里留零碎的生日', async () => {
    putStore({ cur: 0, sets: [home(), home({ name: '爸妈家' })] }); await on(); use('B'); await on();
    net = 'off'; later(); putStore({ cur: 0, sets: [home(), home({ name: '爸妈家', kids: [{ name: '大宝', birth: '2018-01-02' }, { name: '二宝', birth: '2024-04-04' }] })] }); await sync(); net = 'ok';
    use('A'); later(); putStore({ cur: 0, sets: [home()] }); await settle();
    use('B'); later(); await settle();
    expect(loadStore().sets.map((x) => x.name)).toEqual(['我家']);
    expect(Object.entries(inCloud()).filter(([id, x]) => id.includes('爸妈家') && x.v !== null)).toEqual([]);
  });
  it('放不下的（最多五套）留在账号里，不当成删了；腾出位置就进来', async () => {
    putStore({ cur: 0, sets: ['一', '二', '三', '四'].map((name, i) => home({ name, birth: `199${i}-01-01` })) }); await on();
    use('B'); putStore({ cur: 0, sets: ['五', '六'].map((name, i) => home({ name, birth: `198${i}-01-01` })) }); await on(); await settle();
    expect(loadStore().sets).toHaveLength(5);
    expect(loadState()!.parts.home!.held).toBe(1);
    expect(Object.entries(inCloud()).filter(([, x]) => x.v === 1).length).toBe(6);
    later(); putStore({ cur: 0, sets: loadStore().sets.slice(1) }); await settle(); await settle();
    expect(loadStore().sets).toHaveLength(5);
    expect(Object.entries(inCloud()).filter(([, x]) => x.v === 1).length).toBe(5);
  });
});

describe('一台旧版一台新版', () => {
  it('新版存的、旧版不认得的：旧版不动它，也不当成删了', async () => {
    pick('2027-01-03'); await on(); await settle();
    const odd = idOf('jia', '我家', 'futureField'), newer = idOf('future', 'x');
    const doc = JSON.parse(cloud.box('ann').data.get('home')!);
    Object.assign(doc.items, { [odd]: { v: 'x', t: clock }, [newer]: { v: 1, t: clock } });
    cloud.box('ann').data.set('home', JSON.stringify(doc));
    await settle(); later(); pick('2027-01-03', '2027-05-05'); await settle();
    expect(inCloud()[odd].v).toBe('x'); expect(inCloud()[newer].v).toBe(1);
    expect(Object.keys(loadState()!.base)).toHaveLength(2);
  });
  it('服务器不收的几条：留在本机，不反复送', async () => {
    pick('2027-01-03'); await on();
    vi.stubGlobal('fetch', ((f) => async (u: string, i: RequestInit) => { const b = i.body ? JSON.parse(i.body as string) : null; if (b) for (const k of Object.keys(b.items)) if (k.includes('2027-09-09')) delete b.items[k]; return f(u, b ? { ...i, body: JSON.stringify(b) } : i); })(fetch));
    pick('2027-01-03', '2027-09-09'); await settle(); await settle();
    expect(days()).toContain('2027-09-09');
    expect(Object.values(loadState()!.base).filter((b) => b[2] === 2)).toHaveLength(1);
  });
});

describe('不能误删', () => {
  it('这台的资料被系统清了（键没了、坏了）：从账号拿回来，不去删账号里的', async () => {
    pick('2027-01-03'); set('huangli.dreams', [{ q: '梦见下雨', date: '2026-12-21', head: 'x' }]); await on(['home', 'own']); await settle();
    localStorage.removeItem('huangli.picked.v1'); localStorage.removeItem('huangli.dreams'); later(); await settle();
    expect(days()).toEqual(['2027-01-03']);
    expect(JSON.parse(localStorage.getItem('huangli.dreams')!)).toHaveLength(1);
    localStorage.setItem('huangli.dreams', '[{坏'); later(); await settle();
    expect(localStorage.getItem('huangli.dreams')).toBe('[{坏');
    expect(loadState()!.trouble).toBe('local');
    expect(Object.values(inCloud('own')).filter((x) => x.v === null)).toEqual([]);
  });
  it('本机全被清了（连状态）：什么都不做，不影响账号', async () => {
    pick('2027-01-03'); await on(); localStorage.clear(); await settle();
    expect(Object.values(inCloud()).filter((x) => x.v !== null)).toHaveLength(1);
  });
});

describe('关掉、登出、换账号、共用电脑', () => {
  it('在另一台关掉并删了：这台不悄悄存回去，停下来说一声，本机的还在', async () => {
    pick('2027-01-03'); await on(); use('B'); await on();
    use('A'); expect(await turnOff('ann', true)).toBe(true);
    expect(cloud.box('ann').data.size).toBe(0);
    use('B'); later(); pick('2027-01-03', '2027-06-06'); await settle();
    expect(cloud.box('ann').data.size).toBe(0);
    expect([loadState()!.trouble, loadState()!.parts, days().length]).toEqual(['gone', {}, 2]);
  });
  it('关掉、账号里留着：再打开照样合，两边的都在', async () => {
    pick('2027-01-03'); await on(); await turnOff('ann', false);
    later(); pick('2027-07-07'); await settle();
    expect(Object.keys(inCloud())).toHaveLength(1);
    await on(); await settle();
    expect(days()).toEqual(['2027-01-03', '2027-07-07']); // 关着的时候删的，不知道是删了还是没有过：宁可留着
  });
  it('断网时删账号里的：删不掉就照实说没删成，开关不动', async () => {
    pick('2027-01-03'); await on(); net = 'off';
    expect(await turnOff('ann', true)).toBe(false);
    expect(loadState()!.parts.home).toBeTruthy();
    net = 'closed'; expect(await turnOff('ann', true)).toBe(true); // 总开关后来关了，仍删得掉
    expect(cloud.box('ann').data.size).toBe(0);
  });
  it('换成另一个账号登录：上一个人的资料一个字都不传；打开前知道是别人留下的', async () => {
    pick('2027-01-03'); await on(); await settle();
    leave(); who.id = 'bob'; sentBodies = [];
    pick('2027-01-03', '2027-08-08'); await settle();
    expect(sentBodies).toEqual([]);
    expect(cloud.boxes.get('bob')?.data.size ?? 0).toBe(0);
    expect(leftByOther('bob')).toBe(true); expect(leftByOther('ann')).toBe(false);
  });
  it('没走登出、直接换了人（会话过期后别人登录）：同样一个字都不传', async () => {
    pick('2027-01-03'); await on(); await settle();
    who.id = 'bob'; sentBodies = []; pick('2027-01-03', '2027-08-08'); await settle();
    expect(sentBodies).toEqual([]);
    expect(leftByOther('bob')).toBe(true);
  });
  it('登录的人和手里的令牌对不上（正在换账号的那一下）：不传', async () => {
    pick('2027-01-03'); await on(); sentBodies = [];
    setTokenProvider(async () => jwt('bob')); pick('2027-01-03', '2027-08-08'); await settle();
    expect(sentBodies).toEqual([]);
    expect(cloud.boxes.has('bob')).toBe(false);
  });
  it('等答复时登出了：答复回来也不写进本机', async () => {
    pick('2027-01-03'); await on(); use('B'); await on(); use('A'); later(); pick('2027-01-03', '2027-02-05'); await settle();
    use('B'); meanwhile = () => leave(); await settle();
    expect(days()).toEqual(['2027-01-03']);
  });
  it('看过时账号里还没有、点下去时别的设备刚存了：先回去给看，不直接合', async () => {
    pick('2027-01-03'); const seen = (await peek('ann'))!; use('B'); pick('2027-02-05'); await on(); use('A');
    expect(await turnOn('ann', ['home'], seen)).toBe('look');
    expect(days()).toEqual(['2027-01-03']);
  });
  it('预产期不进账号：早先存上去的收回，本机的留着；到了那天、家有孕妇还勾着的也不存，满六周才当孩子存', async () => {
    const due = '2027-05-20', kid = idOf('jia', '我家', 'kids', due), row = { name: '老二', birth: due };
    putStore({ cur: 0, sets: [{ name: '我家', birth: '1990-01-01', pregnant: true, kids: [row] }] } as never);
    await on();
    expect(sentBodies.join() + JSON.stringify(inCloud())).not.toContain(due);
    expect(inCloud()[idOf('jia', '我家', 'birth')].v).toBe('1990-01-01');
    // 改之前的版本存过的
    const s = loadState()!, doc = JSON.parse(cloud.box('ann').data.get('home')!);
    doc.items[kid] = { v: row, t: clock }; cloud.box('ann').data.set('home', JSON.stringify(doc));
    localStorage.setItem('huangli.keep.v1', JSON.stringify({ ...s, base: { ...s.base, [kid]: ['old', clock, 0] } }));
    later(); await settle();
    expect(inCloud()[kid]?.v ?? null).toBeNull();
    expect(loadStore().sets[0].kids).toEqual([row]);
    later(Date.parse('2027-05-21T00:00:00Z') - clock); await settle();
    expect(inCloud()[kid]?.v ?? null).toBeNull(); // 没说生了，不当作已经出生（官网第二十九轮盲审 k30）
    later(Date.parse('2027-07-02T12:00:00Z') - clock); await settle();
    expect(inCloud()[kid].v).toEqual(row);
    expect(loadStore().sets[0].kids).toEqual([row]);
  });
  it('只勾第一项：问过的事和梦不上传', async () => {
    set('huangli.dreams', [{ q: '梦见下雨', date: '2026-12-21', head: 'x' }]); pick('2027-01-03'); await on(['home']); await settle();
    expect(sentBodies.join()).not.toMatch(/下雨/);
    expect(cloud.box('ann').data.has('own')).toBe(false);
    expect(readLocalItems('own').size).toBe(1);
  });
});
