/** 第十三次盲测乙「答非所问」：问什么答什么。六宫都看，哪一宫答不上问题都算错。 */
import { describe, expect, it } from 'vitest';
import { askKindOf } from '../src/domain/askKind';
import { bookAsk } from '../src/domain/bookAsk';
import { dreamText } from '../src/domain/dream';
import { dreamThemes } from '../src/domain/dreamPlain';
import { bodyOf, knows, sayOf, thingOf } from '../src/domain/xiaoliuren';
import { TOOLS } from '../src/ui/dianji/toolList';

const GONGS = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'];
const heads = (q: string) => GONGS.map((g) => sayOf(g, q, askKindOf(q))?.head ?? '');

describe('小六壬', () => {
  it.each([
    ['快递是不是被邻居拿错了', 'took'], ['我的外卖让谁拿了', 'took'], ['丢的耳环捡到的人会还我吗', 'giveback'], ['手机忘在店里店员会还吗', 'giveback'], ['充电宝借出去还能还回来吗', 'lent'],
    ['等核酸报告', 'report'], ['抽血报告好了没有', 'report'], ['竞标结果怎么还不出', 'doc'],
    ['我哥年底回来不', 'back'], ['客人几时到', 'arrive'], ['他们到哪了', 'arrive'],
    ['今天去水库能钓到大鱼吗', 'catch'], ['今天直播卖得动吗', 'sales'],
    ['我哪年能换车', 'year'], ['几年能还清房贷', 'year'], ['要带伞吗', 'weather'],
  ])('%s → %s', (q, topic) => {
    expect(knows(q)).toBe(true);
    expect(bodyOf(q)).toBeNull();
    for (const g of GONGS) expect(sayOf(g, q, askKindOf(q))?.topic, g).toBe(topic);
  });
  it('是谁拿的不认定；看不了哪一年照实说，再给做得到的', () => {
    expect(heads('放桌上的钱是不是他拿的').join()).not.toMatch(/是他|偷/);
    const y = sayOf('大安', '我哪年能买上房', askKindOf('我哪年能买上房'))!;
    expect(y.head).toBe('哪一年，小六壬看不了');
    expect(y.todo).toMatch(/每月能存多少/);
  });
  it('拼不通的不拼问句', () => {
    for (const q of ['相亲那个男的跟我能成吗', '新来的领导对我好不好', '养的那盆花能活吗', '投的稿子能不能中', '借的那本书还没看完能续借吗']) expect(thingOf(q), q).toBe('');
    expect(thingOf('要不要去健身房')).toBe('去健身房');
  });
});

describe('解梦：字里带着手、头、脚，说的却是别的', () => {
  it.each([
    ['梦见抓了一手好牌', '多半是在掂量一件事'], ['梦见有人递给我一手烂牌', '多半是在掂量一件事'], ['梦见中了头等奖', '是个让人高兴的梦'], ['梦见背剧本', '多半是在排练一件事'],
    ['梦见吃罐头', '多半是想要踏实'], ['梦见桌脚断了', '多半是想要个位置'], ['梦见跟高手下棋', '多半是在盘算下一步'], ['梦见口袋破了', '多半是怕留不住'],
    ['梦见手指流血', '多半是累了或情绪大'], // 真说身体的不变
  ])('%s → %s', (q, head) => expect(dreamThemes(dreamText(q))[0]?.t.head).toBe(head));
});

describe('典籍：怎么做、弄反了、某书有没有讲', () => {
  const books = [
    { id: 'B013', title: '鳌头通书大全', author: '', era: '', about: '', toc: ['起屋全程：从选址到入宅'] },
    { id: 'B014', title: '象吉通书', author: '', era: '', about: '', toc: ['畜养：养猪、养牛'] },
  ];
  const say = (q: string) => bookAsk(q, new Date('2026-12-28T04:00:00Z'), { books, tools: TOOLS })?.say ?? '';
  it.each([
    ['腊八蒜怎么腌', /蒜/], ['门神贴反了会咋样', /揭|换|不要紧|没事/], ['房梁压着床怎么办', /梁/], ['大安留连速喜怎么掐手指头', /食指/], ['香插歪了会怎么样', /不要紧/], ['新婚压床要男孩还是女孩', /新床/],
  ])('%s', (q, re) => expect(say(q)).toMatch(re));
  it('某书有没有讲某事：答讲不讲、在哪一篇', () => {
    expect(say('鳌头通书有没有讲盖房子')).toMatch(/起屋全程/);
    expect(say('象吉通书有没有讲养猪')).toMatch(/讲。.*畜养/);
    expect(say('哪本古书讲养猪')).toMatch(/象吉通书/);
  });
  it('梁压床不说成滚床', () => expect(say('房梁压着床怎么办')).not.toMatch(/滚/));
});
