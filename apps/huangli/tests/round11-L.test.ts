/** 第十一轮 L 组：存一份／拿回来（src/services/keep.ts）。全是假资料。 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JIA_FIELDS, JIA_LISTS, idOf, partOf } from '../src/domain/keepList';
import { KINDS, STORE_KEYS, clearMine, describe as say, exportAll, hasMine, kindOfKey, readKeepFile, readLocalItems, takeBack, writeLocalItems } from '../src/services/keep';
import { exportJia, loadStore, putStore, type Jia } from '../src/services/jia';
import { readPicked } from '../src/services/picked';

const SRC = resolve(__dirname, '../src');
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const get = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
const HOME: Jia = { name: '我家', birth: '1990-03-04', nvBirth: '1992-05-06', nanName: '甲先生', nvName: '乙女士', kids: [{ name: '大宝', birth: '2018-01-02' }, { name: '二宝', birth: '2021-03-04' }], partners: [{ name: '合伙人甲', year: 1988 }], elders: [{ name: '奶奶', year: 1945 }], shan: '子', pregnant: true, self: '女' } as unknown as Jia;
function fill() {
  putStore({ cur: 0, sets: [HOME, { name: '爸妈家', birth: '1962-07-08' } as Jia] });
  set('huangli.picked.v1', { banjia: ['2027-01-03', '2027-02-05'], titou: '2027-01-04' });
  set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '搬新家', t: '次吉', j: '我家' } });
  set('huangli.remind.v1', { picked: true, daily: '08:30', gods: ['观音诞'] });
  set('huangli.family.v1', [{ id: 'a1', kind: 'birth', name: '奶奶', m: 8, d: 15, from: '1945-09-20' }]);
  set('huangli.qiming.fav.v1', [{ name: '李安然', mark: '好', zis: [{ z: '安', wx: '土', yi: '平安', n: 6 }], ren: '1', di: '2', zong: '3', sancai: '吉', bu: '木' }]);
  set('huangli.asks', [{ q: '面试能过吗', date: '2026-12-20', time: '09:30', gong: '大安' }]);
  set('huangli.dreams', [{ q: '梦见下雨', date: '2026-12-21', head: '平常梦' }]);
  set('huangli.after.v1', { '搬新家|2027-01-03': 'ok', '宝宝出生|2026-12-01': 'seen' });
  set('huangli.prep.v1', { '搬家|2027-02-05': ['水、电、燃气过户，网络移机'] });
  set('huangli.wang', '2020-02-03');
  set('huangli.often', ['banjia']);
  set('huangli.pro.v1', { orders: [{ client: '客户甲' }] });
  set('huangli.fs', '大');
  set('wengua.auth.v1', { access_token: 'x' });
}
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe('存储键都归了类', () => {
  it('src 里出现的每个 huangli.* 存储键都在 STORE_KEYS 里（新加的键要归类，见 services/keep.ts）', () => {
    const seen = new Set<string>();
    for (const f of files(SRC)) {
      const t = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const [, k] of t.matchAll(/['"`](huangli\.[A-Za-z][\w.:-]*(?:\$\{)?)/g)) if (!/^huangli\.member/.test(k)) seen.add(k.replace(/\$\{$/, 'x'));
    }
    expect(seen.size).toBeGreaterThan(30);
    expect([...seen].filter((k) => !kindOfKey(k) && !kindOfKey(k + 'x'))).toEqual([]);
  });
  it('归在用户资料里的，都真的会带走（拆条或整项），不是只写了名字', () => {
    const src = readFileSync(join(SRC, 'services/keep.ts'), 'utf8');
    const more = src.slice(src.indexOf('const MORE'), src.indexOf('const readMore'));
    const raws = Object.values(KINDS).flatMap((k) => k.raw);
    const left = Object.keys(STORE_KEYS).filter((k) => STORE_KEYS[k] === 'mine' && !raws.includes(k) && !more.includes(`'${k}'`) && k !== 'huangli.picked.info.v1');
    expect(left).toEqual([]);
  });
  it('「我家」新加了字段要想清楚带不带：带的列进 keepList.ts，不带的列在这里', () => {
    const t = readFileSync(join(SRC, 'services/jia.ts'), 'utf8').replace(/\r/g, '');
    const body = t.slice(t.indexOf('export interface Jia {'), t.indexOf('\n}', t.indexOf('export interface Jia {')));
    const names = [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(10);
    const STAY = ['self', 'yet' /* 还没说自己是哪一方，只对这台手机上的人 */, 'none' /* 都不是、替别人填，同上 */, 'pregnant', 'alias' /* 现算的，从不存 */, 'said' /* 称呼格里写的求助话，原话只留在本机 */, 'sx' /* 日历带来的属相，只在这次打开里，存时去掉（cleanJia） */];
    expect(names.filter((n) => n !== 'name' && !STAY.includes(n) && !([...JIA_FIELDS, ...JIA_LISTS] as string[]).includes(n))).toEqual([]);
  });
});

describe('一个文件带走，另一台拿回来', () => {
  it('来回一趟：什么都在；日课单、登录、字号不带', () => {
    fill();
    const before = readLocalItems();
    const text = exportAll();
    expect(text).not.toMatch(/客户甲|access_token|"huangli\.fs"/);
    localStorage.clear();
    vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00'), toFake: ['Date'] });
    const f = readKeepFile(text)!;
    vi.useRealTimers();
    expect(f.lines).toEqual(['我家：我家、爸妈家', '定好的日子 2 个', '办过的事 1 件' /* D-0042 r16-10：和「我的」一样分开数 */, '家里的日子 1 个', '提醒的设置', '起名收藏：李安然', '问过的事 1 件', '我的梦 1 个', '过世的人的生日', '办过的事顺不顺' /* 原来写「事办得怎么样」，看不出是什么（盲审三 t26m-13） */, '要准备的事打过的勾', '常看的几件事']);
    expect(takeBack(f).ok).toBe(true);
    expect([get('huangli.after.v1'), get('huangli.prep.v1')]).toEqual([{ '搬新家|2027-01-03': 'ok', '宝宝出生|2026-12-01': 'seen' }, { '搬家|2027-02-05': ['水、电、燃气过户，网络移机'] }]);
    expect(readLocalItems()).toEqual(before);
    expect([get('huangli.wang'), get('huangli.often'), readPicked().titou]).toEqual(['2020-02-03', ['banjia'], ['2027-01-04']]);
    expect(loadStore().sets[0]).toMatchObject({ pregnant: true, self: '女' }); // 文件在自己手里，整套都带
  });
  it('再拿一次：不重复；已有的不动，只添没有的', () => {
    fill();
    const text = exportAll();
    const snap = JSON.stringify({ ...localStorage });
    expect(takeBack(readKeepFile(text)!).notes).toEqual(['这些这台设备上都有了，没有重复加']);
    expect(JSON.stringify({ ...localStorage })).toBe(snap);
    localStorage.clear();
    set('huangli.wang', '2019-01-01');
    set('huangli.picked.v1', { banjia: '2027-01-03' });
    set('huangli.picked.info.v1', { 'banjia|2027-01-03': { n: '我自己起的' } });
    set('huangli.dreams', [{ q: '梦见老虎', date: '2026-12-22' }]);
    takeBack(readKeepFile(text)!);
    expect(get('huangli.wang')).toBe('2019-01-01');
    expect(get('huangli.picked.info.v1')['banjia|2027-01-03'].n).toBe('我自己起的');
    expect(readPicked().banjia).toEqual(['2027-01-03', '2027-02-05']);
    expect(get('huangli.dreams').map((x: any) => x.q)).toEqual(['梦见老虎', '梦见下雨']);
  });
  it('以前「我家」单独导出的旧文件照样认得', () => {
    putStore({ cur: 0, sets: [HOME] });
    const old = exportJia(loadStore(), { wang: '2020-02-03', fen: '子' } as never);
    localStorage.clear();
    const f = readKeepFile(old)!;
    expect(f.lines).toEqual(['我家的资料', '过世的人的生日', '坟的朝向']);
    takeBack(f);
    expect(loadStore().sets[0].birth).toBe('1990-03-04');
    expect(get('huangli.wang')).toBe('2020-02-03');
  });
  it('不是我们的、改坏的文件：认不出就说认不出；里面夹带的不收', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 22, 4) }); // 例子里的日子别等真钟走过去
    for (const bad of ['', '{', '[]', 'null', '{"kind":"pro"}', '{"kind":"keep"}', '{"kind":"keep","items":[1],"more":3,"jia":"x"}']) expect(readKeepFile(bad)).toBeNull();
    const f = readKeepFile(JSON.stringify({ kind: 'keep', at: '<b>', items: { [idOf('picked', 'banjia', '2027-01-03')]: {}, [idOf('dreams', '2026-12-22', 'x')]: { q: 1e999, html: '<img>' }, [idOf('asks', 'x')]: {} }, more: { 'huangli.pro.v1': { a: 1 }, 'huangli.wang': 'soon', 'wengua.auth.v1': 'x' } }))!;
    expect([f.at, f.lines]).toEqual(['', ['定好的日子 1 个']]);
    takeBack(f);
    expect(Object.keys(localStorage).sort()).toEqual(['huangli.picked.info.v1', 'huangli.picked.v1']); // 还没到的带上哪天记下的，先办的几样才提醒得到（盲审六 x22m-3）
    expect(localStorage.getItem('huangli.picked.info.v1')).toMatch(/^\{"banjia\|2027-01-03":\{"a":"2026-12-2\d"\}\}$/);
  });
  it('本机原来的读不出来：不碰它，照实说没放进来', () => {
    fill();
    const text = exportAll();
    localStorage.clear();
    localStorage.setItem('huangli.dreams', '[{坏');
    const r = takeBack(readKeepFile(text)!);
    expect(r.ok).toBe(false);
    expect(r.notes.join()).toMatch(/有 1 条没放进来/);
    expect(localStorage.getItem('huangli.dreams')).toBe('[{坏');
  });
  it('什么都没存过：没东西可存', () => {
    expect(hasMine()).toBe(false);
    set('huangli.often', ['banjia']);
    expect(hasMine()).toBe(false);
    set('huangli.wang', '2020-02-03');
    expect(hasMine()).toBe(true);
  });
});

describe('哪些能进账号', () => {
  it('过世的人、孕妇、拜哪几位神、拿手机的是谁、替客户存的、看病出事的话，不进账号那一份', () => {
    fill();
    putStore({ cur: 0, sets: [HOME, { name: '客户王', birth: '1980-01-01' } as Jia] });
    set('huangli.picked.info.v1', { 'titou|2027-01-04': { j: '客户王' } });
    set('huangli.asks', [{ q: '孩子发烧要不要去医院', date: '2026-12-20', time: '09:30', gong: '大安' }, { q: '面试能过吗', date: '2026-12-20', time: '09:30', gong: '大安' }]);
    const ids = [...readLocalItems('home').keys(), ...readLocalItems('own').keys()].join('\n');
    expect(ids).not.toMatch(/客户|pregnant|"self"|titou|wang|gods/);
    expect(JSON.stringify([...readLocalItems('own')])).not.toMatch(/发烧/);
    for (const id of readLocalItems('own').keys()) expect(partOf(id)).toBe('own');
    expect([...readLocalItems('home').keys()].some((id) => /asks|dreams/.test(id))).toBe(false);
    // 自己存的文件里，替客户存的那套和它的日子都在
    expect(exportAll()).toMatch(/客户王[^]*titou/);
  });
  it('打的勾、办完怎么答的跟着自己定的那天进账号；日课单定下的、宝宝出生没出生的不进', () => {
    fill();
    set('huangli.kept.v1', { 'pro:1': [{ name: '搬家', date: '2027-03-06' }] });
    set('huangli.prep.v1', { ...get('huangli.prep.v1'), '搬家|2027-03-06': ['和搬家公司再对一遍：几点到、要不要预约电梯'] });
    const home = readLocalItems('home');
    expect(home.get(idOf('picked', 'banjia', '2027-01-03'))).toEqual({ n: '搬新家', j: '我家', a: 'ok' });
    expect(home.get(idOf('picked', 'banjia', '2027-02-05'))).toEqual({ p: ['水、电、燃气过户，网络移机'] });
    expect(JSON.stringify([...home])).not.toMatch(/2027-03-06|宝宝出生|预约电梯/);
    // 另一台合进来，勾和答的都在；别处把勾去掉了，这台也去掉
    localStorage.clear();
    expect(writeLocalItems(home)).toEqual([]);
    expect(readLocalItems('home')).toEqual(home);
    expect(get('huangli.after.v1')).toEqual({ '搬新家|2027-01-03': 'ok' });
    writeLocalItems(new Map([[idOf('picked', 'banjia', '2027-02-05'), {}]]));
    expect(readLocalItems('home').get(idOf('picked', 'banjia', '2027-02-05'))).toEqual({});
  });
  it('改一条不碰别的：别处删了一个日子、改了一个孩子，这台只有自己的字段照旧', () => {
    fill();
    const bad = writeLocalItems(new Map<string, unknown>([[idOf('picked', 'banjia', '2027-01-03'), null], [idOf('jia', '我家', 'kids', '2018-01-02'), { name: '小明', birth: '2018-01-02' }], [idOf('jia', '我家', 'shan'), null]]));
    expect(bad).toEqual([]);
    expect(readPicked()).toEqual({ banjia: ['2027-02-05'], titou: ['2027-01-04'] });
    const j = loadStore().sets[0] as any;
    expect(j.kids.map((k: any) => k.name)).toEqual(['小明', '二宝']);
    expect([j.shan, j.pregnant, j.self]).toEqual([undefined, true, '女']);
  });
  it('别处把「爸妈家」改了名、删了第一套：第一套（自己）不会因此换成别人', () => {
    fill();
    writeLocalItems(new Map<string, unknown>([[idOf('jia', '我家'), null], [idOf('jia', '新家'), 1], [idOf('jia', '新家', 'birth'), '1990-03-04']]));
    expect(loadStore().sets.map((x) => x.name)).toEqual(['新家', '爸妈家']);
  });
  it('说有什么：用人话', () => { fill(); expect(say(readLocalItems('own'))).toEqual(['问过的事 1 件', '我的梦 1 个']); });
});

it('从这台设备清掉：资料、缓存、上次填的都清；日课单、字号留着', () => {
  fill();
  set('huangli.who:我家:titou', '大宝');
  set('huangli.shareNote.banjia', 'x');
  sessionStorage.setItem('huangli.jia.draft', '{}');
  clearMine();
  expect(Object.keys(localStorage).sort()).toEqual(['huangli.fs', 'huangli.pro.v1', 'wengua.auth.v1']);
  expect(sessionStorage.length).toBe(0);
});
