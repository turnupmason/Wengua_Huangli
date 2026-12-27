/** 典籍：对得上才答（askFit.ts）；真没有的那一屏给点用得上的（nearAsk.ts）。 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { gap, things } from '../src/domain/askFit';
import type { DianjiBook } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { heldQ } from '../src/domain/held';
import { isAsk, missSay, NEAR, nearAsks } from '../src/domain/nearAsk';
import { readAsk } from '../src/ui/dianji/DianjiBook';
import { FankuiView } from '../src/ui/FankuiView';

const NOW = new Date('2026-12-27T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const read = (q: string) => readAsk(q, ALL, NOW), near = (q: string) => nearAsks(q, read(q).half, NOW, { books: ALL, tools: [] });

describe('对得上才答', () => {
  it.each(['家里养乌龟要朝哪边', '微信头像用什么好运', '面试穿什么颜色的衣服', '平安夜为什么送苹果', '路由器放床头好吗', '搬家旧扫把要不要带走', '端午能不能洗冷水澡'])('%s：只对上一半，不答', (q) => {
    const r = read(q);
    expect(r.ask?.say ?? r.lib?.say).toBeUndefined();
    expect(r.q).toBe(q); // 也不拿里头认得的那一个词去书里找
  });
  it.each([['养乌龟风水好吗', /龟长寿/], ['福字能倒着贴吗', /福到了/], ['养黑狗好吗', /黑狗/], ['孕妇能剪指甲吗', /孕妇/], ['探病能送菊花吗', /病人/], ['床头朝哪边好', /朝东/]])('%s：照答', (q, re) => expect(read(q).ask?.say).toMatch(re));
  it('抽得出问的东西，问的那一点答不到就算差', () => {
    expect(things('家里养乌龟要朝哪边')).toEqual(['乌龟']);
    expect(gap('鱼缸朝哪边', '鱼缸勤换水就好')).toMatch(/^点/); expect(gap('鱼缸朝哪边', '鱼缸靠墙放')).toBe('');
  });
});
describe('真没有的那一屏', () => {
  it('表里每一句点进去都有答案，没有重复的', () => {
    expect(NEAR.filter((q) => !read(q).ask)).toEqual([]);
    expect(new Set(NEAR).size).toBe(NEAR.length);
  });
  it('相近的从同一样东西里挑，最多三条，挑不出就不摆', () => {
    expect(near('家里养乌龟要朝哪边')[0]).toBe('养乌龟风水好吗');
    expect(near('坐月子能喝奶茶吗')).toHaveLength(3);
    expect(near('分手后东西要还吗')).toEqual([]);
  });
  it('一句老实话说清是哪样东西', () => {
    expect(missSay('家里养乌龟要朝哪边', [])).toMatch(/没找到「乌龟」朝哪边的说法。各地说法不一/);
    expect(missSay('坐月子能喝奶茶吗', [])).toContain('听医生的');
  });
  it('只搜一个老词的不算在问一件事，照旧给改搜', () => { for (const q of ['阿凡达', '入宅', '入宅 先后']) expect(isAsk(q), q).toBe(false); });
  it('「告诉我们」把原话带过去，网址里没有那句话', () => {
    const p = heldQ('分手后东西要还吗', true); expect(p).toMatch(/^m=\d+$/);
    location.hash = `#/fankui?t=4&${p}`;
    expect(renderToStaticMarkup(<FankuiView from="" />)).toContain('典籍里问「分手后东西要还吗」');
  });
});
