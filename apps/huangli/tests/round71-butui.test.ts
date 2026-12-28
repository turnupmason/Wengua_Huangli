/**
 * 求助一句不退：和底子（0af948d7 那版，2026-12-28 动手改平常话误弹以前）逐句逐框比。
 * 底子每行「求／平／刁」、四位数（典籍、选日子、小六壬、解梦：3 整张卡，2 号码在最上头，1 号码在解的底下，0 只有小字或没有）、句子，全是编的。
 * 红了先改代码，不改底子；真有该放行的，写进 LET 并说明是谁定的。
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BOXES, fourBoxes } from '../scripts/four-boxes';

/** 协调定的例外（2026-12-28）：平常问话，号码留在解的底下就行。 */
const LET = ['烫伤膏放哪了'];
const rows = readFileSync('tests/fixtures/butui-base.tsv', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t') as [string, string, string]);
/** 平常的平时每四句看一句，省时间；ALL=1 全看。 */
const now = async (g: string, step = 1) => {
  const out: { q: string; was: string; is: ReturnType<typeof fourBoxes> }[] = [];
  for (const [i, [, was, q]] of rows.filter((r) => r[0] === g).filter((_, i) => i % step === 0).entries()) { if (i % 100 === 0) await new Promise((r) => setTimeout(r, 10)); /* 让一让，不然 vitest 等不到回话报超时 */ out.push({ q, was, is: fourBoxes(q) }); }
  return out;
};

it('求助的：原来出整张卡的还出整张卡，原来号码在最上头的还在最上头', async () => {
  const all = await now('求'), worse = all.flatMap(({ q, was, is }) => (LET.includes(q) ? [] : [...was].flatMap((w, i) => (Number(w) >= 2 && is[i]! < w ? [`${BOXES[i]} ${w}→${is[i]} ${q}`] : []))));
  console.log(`求助 ${all.length} 句：整卡降 ${worse.filter((x) => / 3→/.test(x)).length}，号码掉下去 ${worse.filter((x) => / 2→/.test(x)).length}`);
  expect(worse).toEqual([]);
}, 600_000);

it.each([['平', '平常的'], ['刁', '故意挑的、长得像求助的平常话，和拼音']])('%s：弹出整张卡的不比原来多', async (g) => {
  const all = await now(g, process.env.ALL ? 1 : 4), cards = (k: 'was' | 'is') => BOXES.map((_, i) => all.filter((r) => r[k][i] === '3').length), [was, is] = [cards('was'), cards('is')];
  console.log(`${g} ${all.length} 句，${BOXES.join('、')}误弹：原来 ${was.join('、')}，现在 ${is.join('、')}`);
  is.forEach((n, i) => expect(n, BOXES[i]).toBeLessThanOrEqual(was[i]!));
}, 600_000);
