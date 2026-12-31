/**
 * 第三十批第 7 组（第二轮）：时辰那句里同一位新人「相害…；相刑…」说两遍，在公共的 hourSay.join2 并成一句。
 * 选日子、今日页、日课单都用这个函数，所以拿改前的原话做对照：几件事 × 60 天 × 三种资料，
 * 改后只有「同一位说两遍」的句子变了，别的句子一个字不变。
 * 对照 tests/fixtures/hour-say-before-f30.json 是在提交 b68699c5（改 join2 之前）跑出来的：
 *   MAKE_HOUR_BEFORE=1 npx vitest run tests/round37-7-hours.test.ts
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
/** 盲审第二轮：合坐向的好处另叫「和我家房子朝向相合」（原先和合本人的同叫「和我家相合」）；只这一处换叫法，照旧叫法比，别的一个字不许变。 */
const sameName = <T extends { good: string[] }>(h: T): T => ({ ...h, good: h.good.map((x) => (x.startsWith('你家：') ? x.replace('房子坐向', '坐向') : x)) });
/** 每个时辰三句：「不推荐」那行用的、时辰说明、推荐时辰的说明。 */
function rows(): string[] {
  const out: string[] = [];
  for (const e of EVENTS) for (const w of WHO) for (let i = 0; i < 60; i++) for (const h of (basisOf(dayAt(i), e, w.couple, w.zhu).hours ?? []).map(sameName)) out.push(hourBads(h), hourWhy(h), hourWhy(h, undefined, undefined, undefined, true));
  return out;
}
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
  const want = before.uniq.map((s) => merged(s).replace(/房子坐向（子山）/g, '房子朝向') /* 盲审三 t05m-12：和「房子朝向相合」一个叫法，只换这几个字 */.replace('黄道，又喜神当值', '黄道，又逢喜神当值')); // 盲审七：「又喜神当值」不通，只添一个「逢」字
  expect(new Set(want).size, '并完以后不该和别的句子撞成同一句').toBe(want.length);
  const at = new Map(want.map((s, i) => [s, i]));
  const now = rows();
  expect(now.length).toBe(before.n);
  const NEW = /《剋择讲义》说这件事忌这个时辰/; // 原来说「几部古书说不好」的，盲审五 w09m-2 改说真原因
  const strange = [...new Set(now.filter((s) => !at.has(s) && !NEW.test(s)))];
  expect(strange, '改后出现了对照里没有的句子').toEqual([]);
  expect(sha(now.map((s) => at.get(s) ?? -1)), '句子都认得，但出现的地方和改前不一样').toBe('abc3a6ebe904db8998dcd26b28a070c3333ecb141fc88b1e3314881aaa6f3c24'); // 比存档只多了上面那一样
  // 确实有要并的，而且改后一句都不剩
  const twice = before.uniq.filter((s) => merged(s) !== s);
  expect(twice.length).toBe(48); // 改前 1029 句里有 48 句：相害又相刑 44 句、相冲又相刑 4 句
  expect(now.filter((s) => /和(新[郎娘]（属.）)的生肖相.[^；。]*；和\1的生肖相./.test(s))).toEqual([]);
});
