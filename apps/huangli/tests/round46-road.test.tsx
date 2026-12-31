// @vitest-environment jsdom
/**
 * 出远门几点走，全站同一句（32j-1）：时辰盘、选日子那张卡、定好的卡、提醒，往后 60 天逐天比，没定、定了两种都看。
 * 原来 1月15日一处叫避开 9–11、15–19 点，一处说钟点不用挑，一处说按方便的钟点走，首页腊八那句还叫人挑的正是要避的那几段。
 */
process.env.TZ = 'Asia/Shanghai';
import { oftenOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { plus } from '../src/domain/familyDays';
import { goodHours, pickWhy } from '../src/domain/goodHours';
import { roadHour, worstOr } from '../src/domain/eventSay';
import { seasons } from '../src/domain/season';
import { hoursFor } from '../src/services/hours';
import { clearOf } from '../src/domain/drive';
import { hourAll } from '../src/services/homePlan';
import { hourSay, roadAt } from '../src/services/homePlan';
import { pickDefaults } from '../src/services/pickArgs';
import type { Jia } from '../src/services/jia';
import { add, JIAS, see, setup, store, TODAY, type Page, type Who } from './one-voice/kit';

const DAYS = Array.from({ length: 60 }, (_, i) => add(TODAY, i + 1));
const WHO: Who[] = ['没填', { single: true, birth: '1993-08-16' } as Jia, '一家人'];
const jiaOf = (w: Who) => (typeof w === 'object' ? w : JIAS[w] ?? ({} as Jia));
/** 那天要避开的几段：只从这里来。 */
const gOf = (d: string, w: Who) => { const hs = todayZiliao(d).hours; return goodHours(hs, new Set(hoursFor(hs, jiaOf(w)).off.map((o) => o.zhi))); };
const vOf = (d: string, w: Who) => gOf(d, w).v;
/** 挑了好钟点的，别的要避开的：长途避的、标凶的、冲他的都在里面（盲审七 y06m-3）。 */
const nOf = (d: string, w: Who) => gOf(d, w).no;
/** 白天没有好钟点的：盘上有大凶的，先避开那几段（盲审三 t24m-1）。 */
const rOf = (d: string, w: Who) => { const g = gOf(d, w); return worstOr(g.w, g.out); };
const spans = (s: string) => [...s.matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const cross = (a: string, b: string) => spans(a).some(([p, q]) => spans(b).some(([r, s]) => p < s && r < q));
/** 屏上还留着旧说法的，一处都不许有。 */
const OLD = /照常走，钟点不用挑|按方便的钟点走|照方便的钟点|白天没有特别好的钟点/;
const row = (p: Page) => p.lines[p.lines.lastIndexOf('出远门') + 1] ?? '';
beforeAll(async () => { await setup(); }, 600_000);

it('提醒、定好的卡取的钟点：60 天，三种我家轮着，都是时辰盘那几段', async () => {
  const off: string[] = [];
  for (const [i, d] of DAYS.entries()) {
    const w = WHO[i % 3];
    await new Promise((r) => setTimeout(r)); // 让测试进程喘口气
    store({ jia: w });
    const v = vOf(d, w), a = pickDefaults('chuxing', jiaOf(w), TODAY);
    const t = oftenOf(d, 1, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }], undefined, true).days[0].tiers[0];
    const got = await roadAt(d, true), say = await hourSay({ event: 'chuxing', name: '出远门', date: d });
    if (got !== (nOf(d, w) || undefined)) off.push(`${d} roadAt ${got} 盘 ${nOf(d, w)}`);
    if (/^钟点挑/.test(say) ? ((all) => cross(all.split(/，避开|；/)[0], /，避开 ([^；]*)/.exec(all)?.[1] ?? '') || cross(say.split('；')[0], v) || (cross(say.split('；')[0], nOf(d, w)) && !/；这个时辰冲(丈夫|妻子)，/.test(all)))(await hourAll({ event: 'chuxing', name: '出远门', date: d })) /* 挑的那段冲着另一位的：不列进「避开」，补一句 */ : /^((最要)?避开|几点上路)/.test(say) ? say !== roadHour(rOf(d, w)) : !!say && !/不凶，可以用/.test(say)) off.push(`${d} ${t.tier} 提醒「${say}」盘「${v}」`);
  }
  expect(off).toEqual([]);
}, 600_000);

it('屏上：没定的、定了的，时辰盘和选日子那张卡逐天说一样', async () => {
  const off: string[] = [];
  for (const [i, d] of DAYS.entries()) {
    const w = WHO[i % 3], v = vOf(d, w), member = i % 2 === 0;
    const a = pickDefaults('chuxing', jiaOf(w), TODAY), t = oftenOf(d, 1, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }]).days[0].tiers[0];
    const flat = t.tier === '平' && !!t.none, want = roadHour(rOf(d, w));
    for (const set of [false, true]) {
      const ls = set ? { 'huangli.picked.v1': { chuxing: d } } : {};
      const today = await see(`#/today?d=${d}`, { jia: w, member, ls }), said = row(today).replace(/避开(?:早上|凌晨) (\d+) 点以前/, '避开 23–$1') /* 盲审四 v18m-6：盘底下把 23–3 写成「凌晨 3 点以前」，说的是同几段 */;
      if (OLD.test(today.txt)) off.push(`${d} 今日 ${set ? '定了' : '没定'}：${OLD.exec(today.txt)![0]}`);
      const ok = said.includes(want) || (!flat && said.includes(roadHour(v))) || (set && new RegExp(`照常走，挑 \\d+–\\d+ 点`).test(said) && ((m) => clearOf(nOf(d, w), m![0]).no === (/，避开 ([^；。]*)/.exec(said.slice(m!.index))?.[1] ?? ''))(/挑 \d+–\d+ 点/.exec(said))) /* 有好钟点的，定了以后挑、避一起说（32k-3） */;
      if ((set || flat || v) && !ok) off.push(`${d} ${t.tier} 时辰盘${set ? '（定了）' : ''}「${said}」应是「${want}」`);
      if (!flat) continue;
      const pick = await see(`#/pick?e=chuxing&m=${d.slice(0, 7)}&d=${d}`, { jia: w, member, ls });
      if (OLD.test(pick.txt)) off.push(`${d} 选日子${set ? '定了' : '没定'}：${OLD.exec(pick.txt)![0]}`);
      if (!pick.txt.includes(want)) off.push(`${d} 选日子${set ? '（定了）' : ''}没写「${want}」`);
    }
  }
  expect(off).toEqual([]);
}, 1_800_000);

it('过节那句只说办事、拜年，不叫人出门挑几点', () => {
  for (const s of seasons(TODAY, true)) expect(`${s.hour}${s.usual ?? ''}`, s.name).not.toMatch(/出门|远门/);
});
it('一样是大吉的没列进「最好」，说清为什么（A旧44：五个大吉只推巳时）', () => {
  const hs = todayZiliao('2027-01-04').hours;
  expect(pickWhy(goodHours(hs), hs)).toBe('一样是「大吉」的，寅、卯时太早，亥时太晚；申、酉时在近处办事也一样好，走远路才避开');
  for (let i = 0; i < 365; i++) { const h = todayZiliao(plus('2027-01-01', i)).hours, g = goodHours(h), w = pickWhy(g, h), miss = h.filter((x) => x.verdict === g.level && !g.good.includes(x) && !x.notes?.some((n) => n.startsWith('交节注意'))); expect(g.good.length ? miss.every((x) => w.includes(x.zhi)) : w === '').toBe(true); }
});
