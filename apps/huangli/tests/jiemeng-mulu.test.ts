/**
 * 解梦总目录（fixtures/jiemeng-mulu.tsv，八百来条「谁×做什么×结果」）：每一条都得解到那样东西、说到那个情形。
 * 走的是页面同一条路（dreamHalf → dreamWhole → dreamThemes）。平时每条跑原话；ALL=1 再套几种平常问法。
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toJian } from '../src/domain/fanti';
import { dreamHalf } from '../src/domain/dreamJudge';
import { dreamHead, dreamThemes, dreamWhole, themeSay } from '../src/domain/dreamPlain';
import { goneWho } from '../src/domain/dreamSits';

const ROWS = readFileSync('tests/fixtures/jiemeng-mulu.tsv', 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map((l) => l.split('\t'));
const read = (ran: string) => {
  const whole = dreamWhole(toJian(ran), dreamHalf(toJian(ran)), []), t = dreamThemes(whole);
  return { t, word: t.length ? dreamHead(whole, t, ran) : '', say: t.length ? `${t[0].t.head}${themeSay(t)}${t[0].t.todo ?? ''}` : '' };
};
const miss = (wrap: (q: string) => string) => ROWS.flatMap(([c, q, x, y]) => { const r = read(wrap(q)); return r.t.length && new RegExp(x).test(r.word) && new RegExp(y).test(r.say) ? [] : [`${c}｜${wrap(q)} → ${r.word}：${r.say}`]; });

describe('解梦总目录', () => {
  it('条数、类都在', () => { expect(ROWS.length).toBeGreaterThan(800); expect(new Set(ROWS.map((r) => r[1])).size).toBe(ROWS.length); });
  it('每一条都解到他说的那样', () => expect(miss((q) => q)).toEqual([]));
  it('好事落空不说成好兆头，坏事没成真不说成坏事', () => {
    for (const [c, q] of ROWS) {
      const h = read(q).t[0].t.head;
      if (c === '好事落空') expect(h, q).not.toMatch(/让人高兴|被看见|老话里/);
      if (c === '坏事化解') expect(h, q).toMatch(/有惊无险/);
      if (/^过世的/.test(c)) expect(h, q).toMatch(/想念|惦记/);
    }
  });
  it('不露内部字样，不说死期、中奖号码', () => { for (const [, q] of ROWS) expect(read(q).say, q).not.toMatch(/[●◎○□]|规则|审定|底本|会中奖|活不过|大限/); });
  it('「走了」是搬走、接走、离职的，不当过世', () => {
    for (const q of ['幼儿园接孩子老师说已经被接走了', '梦见同事去年走了，换了个新人坐那', '梦见儿子早就走了，去上学了', '梦见爸爸去世了，其实他好好的']) expect(goneWho(q), q).toBe('');
  });
  it.runIf(process.env.ALL)('换几种平常问法，还是那样', () => {
    for (const w of [(q: string) => `昨晚${/梦/.test(q) ? '' : '梦见'}${q}`, (q: string) => `${q}是什么意思`, (q: string) => `${q.replace(/，/g, ' ')}😂`]) expect(miss(w)).toEqual([]);
  }, 120_000);
});
