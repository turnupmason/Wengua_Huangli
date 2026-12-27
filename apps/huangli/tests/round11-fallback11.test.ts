import { describe, expect, it } from 'vitest';
import { closest } from '../src/domain/askFit';
import { BOOKS } from '../src/domain/dianjiBooks';
import type { DianjiBook } from '../src/domain/dianji';
import { gzYear, heChong } from '../src/domain/termCan';
import { readAsk } from '../src/ui/dianji/DianjiBook';

const NOW = new Date('2026-12-27T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const said = (q: string) => readAsk(q, ALL, NOW).ask?.say ?? '';
/** 第十一轮自己请人出的题：口语长句里带着老词的，答不到那一点也先说这个词；只差一样的，拿相近的一条说明白。 */
describe('典籍：没有正好的答案时', () => {
  it.each([
    ['黄历上写个“危”日 是不是很危险啊', /先说这个词：「危日」/], ['心月狐是哪路神仙', /「心月狐」是二十八宿/], ['今天写着鬼宿，听着怪吓人的', /鬼宿/],
    ['闭日去看牙行不行', /没有单提看牙/], ['甲子年下一次是哪年', /下一回是 2044 年/], ['寅申巳亥三刑怎么回事', /寅申、巳亥两两相冲/], ['黄厉上的“宜沐浴”是说别的天不能洗澡么', /^不是。「宜沐浴」/],
    ['今年小年是二十三还是二十四，我们南方的', /南方多在廿四/], ['同事家老人走了，白包钱数怎么给', /给单数/], ['坐月子能看手机吗', /没有一条正好说到这一点，相近的是/], ['大年三十的鱼为什么要剩着', /同音/],
    ['黄历上写个“执”字是啥意思', /「执日」是建除/], ['成日和开日哪个更好', /「成日」.*「开日」/], ['我同事说红纱日别结婚', /红纱日是/], ['地支六合都有哪些', /子丑、寅亥/], ['纳音大溪水命是什么命', /1974、1975/],
    ['黄力上的胎伸占门是啥', /胎神是/], ['给领导送钟是不是找死', /送终/], ['看望病人不能带什么水果', /梨听着像/], ['二月二吃猪头肉是什么讲究', /吃猪头/], ['今日啱唔啱去剪頭髮呀', /写在宜里就能/], ['我属鸡老公属兔是不是过不长', /相冲/],
    ['搬家要带什么', /头一趟别空手/], ['老公外公刚走，下个月我们婚礼还办不办', /没有写死的规矩/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
  it('占位都填好；像求助的话照旧先问，不拿老词搪塞', () => {
    expect(said('怀孕可以贴春联吗')).not.toMatch(/[{}]/);
    for (const q of ['我这辈子就这样了，破日算什么', '他走了，今天是不是破日']) expect(said(q), q).not.toMatch(/没有现成的答案/);
  });
  it('只搜老词的照旧，不加「没有现成的答案」', () => { for (const q of ['危日', '天德贵人', '二十八宿']) expect(said(q)).not.toMatch(/没有现成/); });
  it('差两样以上的不凑', () => expect(closest('敬茶能不能戴手表的帽子', [{ say: '敬茶先敬长辈。' }])).toBeNull());
  it('干支年、四个字', () => { expect(gzYear('丙午年是哪一年', NOW)!.say).toMatch(/今年 2026 年就是，属马/); expect(heChong('子午卯酉')!.say).toMatch(/四仲/); });
});
