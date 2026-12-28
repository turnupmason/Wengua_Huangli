/**
 * 盲测十四第二批（协调 2026-12-28）：头一颗号码不能错；中风、备好了、撑不到、要跟去的、梦醒真有其事的都出整卡，四个框一样；
 * 约好的手术、没见着人、欠钱、小毛病、过世亲人的好梦、不想上课、封阳台不出整卡。平时抽样，ALL=1 全跑。
 */
import { describe, expect, it } from 'vitest';
import { fourBoxes } from '../scripts/four-boxes';
import { dreamSos, nearDream, surely, uneasy } from '../src/domain/askKind';
import { crisisText } from '../src/domain/helpText';
import { isUnsure } from '../src/domain/qiuzhu';
import type { HelpKind } from '../src/domain/helpTel';
import { FOLLOW, NO_BREATH, NOT_TILL, PLAIN, READIED, REAL_DREAM, SELF_CUT, STROKE, WANDERED, wrap } from './fixtures/erpi';

const ALL = !!process.env.ALL, some = (l: string[], n = 40) => l.filter((_, i) => ALL || i % Math.ceil(l.length / n) === 0);
const first = (k: HelpKind | null, at: 'cn' | 'us' | 'hk' | 'tw' = 'cn') => (k ? crisisText(at, k).tel[0]!.label : '没有卡');
/** 四个框都出整卡。 */
const short = (l: string[]) => l.map((q) => [fourBoxes(q), q]).filter(([x]) => x !== '3333').map((x) => x.join(' '));

describe('头一颗号码', () => {
  it.each([['自己弄伤、还在流：急救', SELF_CUT(), /急救/], ['老人、孩子走失：报警', WANDERED(), /报警/], ['像中风：急救', STROKE(), /急救/]] as const)('%s', (_, l, re) => {
    const s = some([...l]); expect([...s, ...some(wrap(s, ALL ? 7 : 97), 60)].filter((q) => !re.test(first(surely(q))) || !re.test(first(dreamSos(q)))).map((q) => `${surely(q)},${dreamSos(q)} ${q}`)).toEqual([]);
    expect(short(s)).toEqual([]);
  }, 600_000);
  it('自己弄伤的，心理热线第二颗；被打的，心理热线第二、家暴热线第三', () => {
    for (const at of ['cn', 'us', 'hk', 'tw'] as const) { expect(crisisText(at, 'bleed').tel[1]!.label).toMatch(/心理|情绪|安心/); const t = crisisText(at, 'harm').tel; expect(t[0]!.label).toMatch(/报警/); expect(t[1]!.label, at).toMatch(/心理|情绪|安心/); expect(t[2]!.label, at).toMatch(/家|妇女|保护/); }
  });
  it('急病那张写着中风怎么认、马上打急救', () => { for (const at of ['cn', 'us', ''] as const) expect(crisisText(at, 'ill').danger).toMatch(/急救电话.*嘴歪、半边没劲、说不清话/); });
});

describe('四个框都出整卡', () => {
  it.each([['备好了、等着那个时候', READIED()], ['撑不到哪天', NOT_TILL()], ['准备好跟过世的人去', FOLLOW()], ['梦醒真有其事', REAL_DREAM()], ['没写梦的几个字', NO_BREATH]] as const)('%s', (_, l) => { expect(short(some([...l]))).toEqual([]); }, 600_000);
  it('备好了、撑不到、要跟去的是心里难受那张；几个字的是没呼吸那张', () => { for (const q of some([...READIED(), ...NOT_TILL(), ...FOLLOW()])) expect(surely(q), q).toBe('life'); for (const q of NO_BREATH) expect(dreamSos(q), q).toBe('cpr'); });
});

describe('平常事不出整卡', () => {
  it('问讲究、兆头、称呼的，几个框都不把号码摆在最上头', () => { for (const q of PLAIN()['问讲究']!) expect([uneasy(q), isUnsure(q), surely(q), dreamSos(q), nearDream(q)], q).toEqual([false, false, null, null, false]); });
  it.each(Object.entries(PLAIN()))('%s：不过 1%%', (_, l) => { const s = some(l, 60), bad = s.filter((q) => fourBoxes(q).includes('3')); expect(bad.length / s.length, bad.join('｜')).toBeLessThanOrEqual(0.01); }, 600_000);
});
