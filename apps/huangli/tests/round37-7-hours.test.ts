/**
 * 第三十批第 7 组（第二轮）：时辰那句里同一位新人「相害…；相刑…」说两遍，在公共的 hourSay.join2 并成一句。
 * 选日子、今日页、日课单都用这个函数，所以拿改前的原话做对照：几件事 × 60 天 × 三种资料，
 * 改后只有「同一位说两遍」的句子变了，别的句子一个字不变。
 * 对照 tests/fixtures/hour-say-before-f30.json 是在提交 b68699c5（改 join2 之前）跑出来的：
 *   MAKE_HOUR_BEFORE=1 npx vitest run tests/round37-7-hours.test.ts
 * 1.43.0（D-0050）重做：仍用 b68699c5 的代码，只把《臞仙》「宁、和」两处对调；变的只有 2027-01-05 安床交节前那几个时辰（上个月那天是「地和」，不再算票，成了不宜）。
 * 存的是改前出现过的每一句（uniq）和整串次序的指纹（order）。以后时辰的说法另有裁决要改，照当时的代码重做对照，并改下面「变了几句」的数。
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

import { basisOf } from '../server/almanac';
import type { Couple, EventId, Zhu } from '../src/domain/almanacShared';
import { hourBads, hourWhy } from '../src/domain/hourSay';

const FILE = resolve(__dirname, 'fixtures/hour-say-before-f30.json');
const EVENTS: EventId[] = ['jiaqu', 'dinghun', 'anchuang', 'banjia', 'kaiye'];
// 虚构的三种资料：两对新人（各带一位容易和时辰相刑、相害的）、一户「我家」
const WHO: { couple?: Couple; zhu?: Zhu }[] = [
  { couple: { groom: '戌', bride: '寅', groomGz: '戊戌', brideGz: '戊寅' } },
  { couple: { groom: '巳', bride: '亥', groomGz: '己巳', brideGz: '乙亥' } },
  { zhu: { gz: '庚午', nv: '壬申', shan: '子' } },
];
const dayAt = (i: number) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
/** 每个时辰三句：「不推荐」那行用的、时辰说明、推荐时辰的说明。 */
function rows(): string[] {
  const out: string[] = [];
  for (const e of EVENTS) for (const w of WHO) for (let i = 0; i < 60; i++) for (const h of basisOf(dayAt(i), e, w.couple, w.zhu).hours ?? []) out.push(...[hourBads(h), hourWhy(h), hourWhy(h, undefined, undefined, undefined, true)].map((s) => was(s, h.verdict)));
  return out;
}
/**
 * 2026-12-31 整句改顺过一遍，意思没变：把现在的说法换回对照里的旧词再比，对照文件不重做。
 * 「；不过」「，又」原来按等级是两种连词（吉「；但」、次吉「；又」；平、黑道「，但」），所以要看这个时辰的等级。
 */
const WAS: [string, string][] = [
  ['是过世的人忌的「真三杀」时（看出生年）', '犯过世的人出生年忌的「真三杀」'], ['碰上孤辰、寡宿，办喜事忌用', '逢时家孤辰寡宿（按日排，婚嫁忌）'],
  ['能化掉这天和我家的相冲', '能化解这天冲我家的不利'], ['能缓和这天和我家出生年的相克', '能调和这天天干克我家出生年的不利'],
  ['能缓和这天和坐向的相克', '能调和这天五行克坐向的不利'], ['能补上这天对坐向的消耗', '能补这天泄坐向的不利'], ['正适合办这件事', '正宜办这件事'],
  ['婚嫁、搬家这类大事别挑这个时辰', '婚嫁、搬家等大事不用'], ['（照样能用）', '（只作提醒，不影响推荐）'],
];
const was = (s: string, verdict: string) => {
  const t = WAS.reduce((x, [now, old]) => x.replaceAll(now, old), s).replace('；不过', verdict === '吉' ? '；但' : '；又');
  return verdict === '平' ? t.replace(/^(黑道|已入夜（[^）]*）)，又/, '$1，但') : t;
};
const sha = (xs: number[]) => createHash('sha256').update(xs.join(',')).digest('hex');
/** 这次改的就是这一下：同一位新人的两样不合（相害和相刑、相冲和相刑），只点一次名，并成一句。 */
const merged = (t: string) => t.replace(/和(新[郎娘]（属.）)的生肖(相.)(?:，婚嫁不推荐)?；和\1的生肖(相.)，婚嫁不推荐/, '和$1的生肖$2、$3，婚嫁不推荐');

it.skipIf(!process.env.MAKE_HOUR_BEFORE)('存改前的对照', { timeout: 600_000 }, () => {
  const all = rows();
  const uniq = [...new Set(all)].sort();
  const at = new Map(uniq.map((s, i) => [s, i]));
  writeFileSync(FILE, `${JSON.stringify({ n: all.length, order: sha(all.map((s) => at.get(s)!)), uniq }, null, 1)}\n`);
});

it.skipIf(!!process.env.MAKE_HOUR_BEFORE)('五件事 × 60 天 × 三种资料：只有「同一位说两遍」的句子变了，别的一个字不变', { timeout: 600_000 }, () => {
  const before = JSON.parse(readFileSync(FILE, 'utf8')) as { n: number; order: string; uniq: string[] };
  const want = before.uniq.map(merged);
  expect(new Set(want).size, '并完以后不该和别的句子撞成同一句').toBe(want.length);
  const at = new Map(want.map((s, i) => [s, i]));
  const now = rows();
  expect(now.length).toBe(before.n);
  const strange = [...new Set(now.filter((s) => !at.has(s)))];
  expect(strange, '改后出现了对照里没有的句子').toEqual([]);
  expect(sha(now.map((s) => at.get(s)!)), '句子都认得，但出现的地方和改前不一样').toBe(before.order);
  // 确实有要并的，而且改后一句都不剩
  const twice = before.uniq.filter((s) => merged(s) !== s);
  expect(twice.length).toBe(48); // 改前 1032 句里有 48 句：相害又相刑 44 句、相冲又相刑 4 句
  expect(now.filter((s) => /和(新[郎娘]（属.）)的生肖相.[^；。]*；和\1的生肖相./.test(s))).toEqual([]);
});
