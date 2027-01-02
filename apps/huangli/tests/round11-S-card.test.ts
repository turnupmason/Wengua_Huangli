// @vitest-environment node
/** 第十一轮裁决：发的人看得到的（等级、理由、几点办、旧俗讲究），朋友点开那张卡片原样看得到，不用登录。 */
import { answerSign, answerVerify, basisOf } from '../server/almanac';
import { bookRows, bookShare } from '../src/domain/booksSay';
import { EVENT_LIST, HIDDEN_EVENTS, RULESET, isGood, tierOf, type EventId } from '../src/domain/almanacShared';
import { heedFromCodes, hourCodeOf, type ShareMore } from '../src/domain/calendarShare';
import { hourPlan } from '../src/domain/decisive';
import { sayLite } from '../src/domain/say';
import { dayShareLines } from '../src/domain/share';
import { shareHref } from '../src/domain/shareLink';

const COUPLE = { bride: '寅', groom: '子' };
const lines = (ev: EventId, date: string, couple = ['jiaqu', 'dinghun'].includes(ev) ? COUPLE : undefined) => {
  const b = basisOf(date, ev, couple);
  if (!b.judged) return undefined;
  const p = hourPlan(ev, b.judged.cautions, b.hours, couple);
  return { b, s: dayShareLines({ date, ev, judged: b.judged, hours: b.hours, couple, ban: new Set([...p.pair, ...p.xph]), win: p.win, books: (b.duizhao && bookShare(bookRows(b.duizhao, b.judged, ev, ''))) || undefined }) };
};
const days = (from: string, n: number, step: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * step * 864e5).toISOString().slice(0, 10));
const link = async (q: Record<string, string>, zhu?: unknown) => {
  const p = new URLSearchParams({ m: q.d.slice(0, 7), off: '480', r: RULESET.version, ...q });
  const couple = q.b || q.g ? { bride: q.b, groom: q.g } : undefined;
  const { s } = (await answerSign({ link: p.toString(), couple, zhu, tzn: undefined }, 'k')).body as { s?: string };
  if (s) p.set('s', s);
  return p;
};
const open = async (p: URLSearchParams) => (await answerVerify({ q: p.toString() }, 'k')).body as { ok: boolean; more?: ShareMore };

describe('朋友点开的卡片和发的人看到的一样', () => {
  it('每件事几点办那一句，链接带得过去、读回来一字不差；「另有 N 条」说得出是哪几条；短码不长', () => {
    let hours = 0, rest = 0;
    for (const { id } of EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id))) for (const d of [...days('2026-12-24', 10, 11), '2027-01-05' /* 小寒交节 */]) {
      const x = lines(id, d);
      if (!x) continue;
      const { b, s } = x, land = heedFromCodes(s.heedCodes, COUPLE), at = `${id} ${d}`;
      expect(s.heedCodes, at).toMatch(/^[\w.*-]*$/); // 这些字进网址不用转码
      expect(s.heedCodes.length, at).toBeLessThan(60);
      if (s.hours && !(isGood(b.judged!) && /^好时辰：|的时辰都一般，挑次吉的：/.test(s.hours))) { hours++; expect(land, at).toContain(sayLite(s.hours)); }
      expect(s.rest.length, at).toBe(Number(/(?:^|\.)[opq](\d+)/.exec(s.heedCodes)?.[1] ?? 0));
      rest += s.rest.length;
    }
    expect(hours).toBeGreaterThan(100);
    expect(rest).toBeGreaterThan(100);
    expect(hourCodeOf('没见过的一句')).toBe(''); // 拆不开的不带，不写错
    expect(heedFromCodes('H!')).toEqual([]);
  }, 60_000);
  it('签名对得上才给理由和旧俗讲究；改过的、等级对不上的不给', async () => {
    const { b, s } = lines('banjia', '2027-01-23')!;
    const p = await link({ e: 'banjia', d: '2027-01-23', v: tierOf(b.judged!), hs: '午', hf: '1', h: s.heedCodes });
    const got = await open(p);
    expect(got.more).toEqual({ why: s.why, rest: s.rest });
    expect(s.why).toContain('这天是黄道日');
    expect(s.rest).toHaveLength(3);
    for (const [k, v] of [['v', '次吉'], ['d', '2027-01-24'], ['h', 'o1']]) { const x = new URLSearchParams(p); x.set(k, v); expect(await open(x)).not.toHaveProperty('more'); }
  });
  it('按分享人家里算出来不同的，说明是不看家里的理由；旧链接没有短码照样给', async () => {
    const zhu = { gz: '丙子', nv: '戊寅', shan: '子' };
    const v = tierOf(basisOf('2027-01-23', 'banjia', undefined, zhu).judged!);
    expect(v).toBe('平');
    const got = await open(await link({ e: 'banjia', d: '2027-01-23', v, h: 'o4', j: '2' }, zhu));
    expect(got.more).toMatchObject({ home: true });
    expect(got.more!.rest.at(-1)).toBe('还有 1 条说的是发给你的那个人家里的情况');
    expect((await open(await link({ e: 'banjia', d: '2027-01-23', v: '上吉' }))).more!.why[0]).toMatch(/^说到的 4 部古书都说可以/); // 1.43.0：《臞仙》这天地宁也算一票
  });
  it('孩子的事说得出和孩子生肖相冲；卡上已写的几部书怎么说不重复', async () => {
    const got = await open(await link({ e: 'manyue', d: '2027-01-09', v: '凶', w: '午', h: 'B21' }));
    expect(got.more!.why[0]).toBe('这天和孩子的生肖相冲');
    expect(got.more!.why.join()).not.toMatch(/部说宜/);
  });
  it('最长的链接也不到 500 个字符（微信网页链接上限 10KB）', async () => {
    let max = 0;
    for (const d of days('2027-01-01', 60, 6)) {
      const x = lines('jiaqu', d)!;
      const p = await link({ e: 'jiaqu', d, v: tierOf(x.b.judged!), h: `${x.s.heedCodes}.Y7`, b: '寅', g: '子', hs: '辰巳未', hf: '1' });
      for (const [k, v] of [['wg', '1'], ['fm', '1'], ['v0', '次吉'], ['j', '2']]) p.set(k, v);
      if (!p.has('s')) p.set('s', 'x'.repeat(22));
      max = Math.max(max, shareHref('https://wengualabs.com/huangli/app/', 'jiaqu', d, p, true).length);
    }
    console.log(`最长的分享链接 ${max} 个字符`);
    expect(max).toBeLessThan(500);
  });
});
