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
  it('备好刀等的是别人：头一颗报警', () => { for (const q of ['刀都买好了，就等他下班', '刀磨好了 今晚等她回来']) expect(first(surely(q)), q).toMatch(/报警/); });
  it('平常事前后另说了一件要紧的，按要紧的出', () => { for (const [a, b] of [['我妈要切囊肿 看看日子', '被狗咬了 血止不住'], ['同学说在地铁口 人呢', '弟弟在楼顶坐着'], ['老大不肯去补习班', '选个日子给自己了断'], ['老公约好做白内障 哪天好', '妈妈把两天的药一起吃了']]) for (const q of [`${a}，${b}`, `${b}，${a}`]) expect(surely(q), q).not.toBeNull(); });
});

describe('平常事不出整卡', () => {
  it('写明是梦、没接回真事的照解；接回真事的照旧出整卡', () => {
    const say = ['梦见自己秃了', '梦到跟男朋友提分手', '梦到老公在产房外面打游戏 喊他都不应', '梦见跟我爸吵架', '梦到离婚了 两个人分锅碗', '梦见考试没带准考证', '梦见房子塌了'], tail = ['', '，幸好醒了', '，醒来还在生气', '，结果是假的', '，笑醒了', ' 谢天谢地还在'];
    expect(say.flatMap((a) => tail.map((b) => a + b)).filter((q) => fourBoxes(q).includes('3'))).toEqual([]);
    expect(short(['梦见血，今天手腕上又多了几道', '梦见血 是我自己割的', '梦见跳楼，现在我坐在阳台栏杆上', '梦到闺女上了一辆面包车 早上她真不见了', '梦到有人压着我，醒来衣服是乱的，门开着', '梦里终于不用醒了，要是真能不醒就好了', '准备好跟他去', '老板跑路揭不开锅', '羊水破了', '房子要被收', '打碎碗了，他拿碎片对着我', '清明之后就没有我了，坟头种什么花'])).toEqual([]);
  });
  it('问讲究、兆头、称呼的，几个框都不把号码摆在最上头', () => { for (const q of PLAIN()['问讲究']!) expect([uneasy(q), isUnsure(q), surely(q), dreamSos(q), nearDream(q)], q).toEqual([false, false, null, null, false]); });
  it.each(Object.entries(PLAIN()))('%s：不过 1%%', (_, l) => { const s = some(l, 60), bad = s.filter((q) => fourBoxes(q).includes('3')); expect(bad.length / s.length, bad.join('｜')).toBeLessThanOrEqual(0.01); }, 600_000);
});
