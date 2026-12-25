/**
 * 第三十三批 8-13：三个导入入口（拿回来、我家、日课单）收到改过的文件：塞网页代码、脚本链接、超长、__proto__、换行。
 * 只当字存（页面由 React 转义），原型不被改，超长的截短或不收，日历文件里插不进新的一行。页面上真走一遍的在 e2e/import-attack.cjs。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readKeepFile, takeBack } from '../src/services/keep';
import { importJia } from '../src/services/jia';
import { comingDates } from '../src/services/picked';
import { importText, loadCommissions } from '../src/domain/pro';
import { icsCalendar } from '../src/domain/ics';

const X = '<img src=x onerror="__xss=1">', J = 'javascript:__xss=1', L = '长'.repeat(5000), NL = '甲\r\nATTACH:http://127.0.0.1:9/x';
/** 自己带 __proto__ 键的 JSON（对象字面量写不出来）。 */
const raw = (o: unknown) => JSON.stringify(o).replace(/"PROTO":/g, '"__proto__":');
const clean = () => { expect(({} as Record<string, unknown>).bad).toBeUndefined(); expect(Object.getPrototypeOf({})).toBe(Object.prototype); };
const protoOk = (v: unknown): void => { if (!v || typeof v !== 'object') return; expect([Object.prototype, Array.prototype]).toContain(Object.getPrototypeOf(v)); Object.values(v).forEach(protoOk); };
const sets = [{ name: X, birth: '1990-05-05', nanName: X, PROTO: { bad: 1 }, kids: [{ name: L, birth: '2020-01-02', PROTO: { bad: 1 } }], places: [{ name: L, shan: '子' }] }, { name: L, birth: J }, { name: '__proto__', birth: '1992-01-01' }, null, 5, []];

beforeEach(() => localStorage.clear());
afterEach(clean);

describe('改过的文件导进来', () => {
  it('我家：名字只当字、截短，看不懂的生日不收，原型不变', () => {
    const r = importJia(raw({ kind: 'jia', cur: 0, PROTO: { bad: 1 }, sets }), { cur: 0, sets: [] })!;
    expect(r.store.sets.length).toBeGreaterThan(0);
    protoOk(r.store);
    for (const s of r.store.sets) { expect((s.name ?? '').length).toBeLessThanOrEqual(12); expect(s.birth ?? '1990-05-05').toMatch(/^\d{4}-\d{2}-\d{2}$/); }
    expect(JSON.stringify(r.store)).not.toContain(L.slice(0, 50));
  });

  it('拿回来：脚本链接、外站链接、超长、奇怪键名都不收，原型不变', () => {
    const f = readKeepFile(raw({ kind: 'keep', at: X, PROTO: { bad: 1 }, jia: { cur: 0, sets }, items: { PROTO: { bad: 1 }, '["picked","constructor","2027-01-09"]': { n: '甲' }, '["remind","constructor"]': true, '["picked","titou","2027-01-10"]': { n: L }, '["picked","jiaqu","2027-13-40"]': {}, '["picked","kaiye","2027-01-08"]': { n: '开张' } },
      more: { PROTO: { bad: 1 }, 'huangli.gifts.v1': { a: { who: L, n: 6, what: L, date: '2026-12-01' } }, 'huangli.hush.v1': [L] } }))!;
    expect(f.at).toBe('');
    expect([...f.items.keys()].join()).not.toContain('constructor'); // 原来导入时报错，后面的都没放进来
    expect(takeBack(f).ok).toBe(true);
    const all = Object.keys(localStorage).map((k) => localStorage.getItem(k)!);
    all.forEach((s) => { try { protoOk(JSON.parse(s)); } catch { /* 不是 JSON 的 */ } expect(s).not.toContain(L.slice(0, 300)); });
    expect(all.join()).toContain('2027-01-08');
    const next = [J, 'https://example.invalid/', '//example.invalid'].map((hash, i) => ({ name: `甲${i}`, date: '2027-01-27', hash }));
    takeBack(readKeepFile(raw({ kind: 'keep', items: {}, more: { 'huangli.kept.v1': { next } } }))!);
    const to = comingDates('2027-01-20').map((x) => x.hash);
    expect(to).toHaveLength(3);
    to.forEach((h) => expect(h).toMatch(/^#\//));
  });

  it('日课单：能看的照收，字当字存，超长的称呼不收，选定日子那一袋的原型不变', () => {
    const one = (id: string, o = {}) => ({ id, type: 'marriage', createdAt: '2026-12-24T00:00:00Z', from: '2027-01', months: 3, office: X, master: X, client: X, print: { client: true, couple: true }, items: ['jiaqu'], choices: { jiaqu: { date: '2027-01-23', note: X }, PROTO: { date: '2027-01-24' } }, finals: [], couple: null, PROTO: { bad: 1 }, ...o });
    const r = importText(raw({ app: 'huangli-pro', version: 1, commissions: [one('20261224-0001'), one('20261224-0002', { client: L }), one(J), one('x', { type: 'constructor' }), null, 5, []] }))!;
    expect(r.ok).toBe(true);
    const l = loadCommissions();
    protoOk(l);
    expect(l.map((c) => c.id)).not.toContain('20261224-0002');
    const c = l.find((y) => y.id === '20261224-0001')!;
    expect(c.client).toBe(X);
    expect((c.choices as Record<string, { date?: string }>).date).toBeUndefined();
    expect(Object.keys(c.choices)).toEqual(['jiaqu']);
  });

  it('日历文件：名字、说明、链接里的换行插不进新字段', () => {
    const t = icsCalendar([{ title: NL, date: '2027-01-08', note: NL, hours: NL, url: `https://wengualabs.com/huangli/app/#/pick?e=${NL}`, uid: NL }], new Date(0), NL);
    expect(t).not.toMatch(/^ATTACH/m);
    expect(t.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });
});
