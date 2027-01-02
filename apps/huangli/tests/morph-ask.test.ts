/**
 * 问法自动变形（第十四次盲测乙）：单搜有答案的词，换着问法问，答的还是同一条；小六壬换物件、换问法，题类和好坏方向不变；解梦换句式，解的还是同一样。
 * 词都从表里全取，不手挑；典籍、小六壬平时轮着看几种问法（一分钟内跑完），ALL=1 全看。
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BOOKS } from '../src/domain/dianjiBooks';
import { dreamIndex } from '../server/knowledge';
import { askKindOf, dreamHalf, surely } from '../src/domain/askKind';
import { COMMON_TERMS, type DianjiBook } from '../src/domain/dianji';
import { APPROX, TONGYI, dreamText, matchDream } from '../src/domain/dream';
import { dreamThemes } from '../src/domain/dreamPlain';
import { toJian } from '../src/domain/fanti';
import { FEST_NAMES, GODS, ROWS } from '../src/domain/folkAsk';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import { TERM_WORDS } from '../src/domain/searchTerms';
import { SHEN_NAMES } from '../src/domain/shenPlain';
import { everyday, knows, sayOf } from '../src/domain/xiaoliuren';
import { readAsk } from '../src/ui/dianji/DianjiBook';
import { ASKED } from './fixtures/xlr-asked';

const NOW = new Date('2026-12-28T10:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
/** 求助那边认的字（阎王），先问一声是有意的。 */
const HELD = /^(?:阎王|订婚$)/; // 订婚是选日子的事项，另有答法
/** 换了问法，问的就是另一样：八字里的喜神是用神，八字里的选择是挑生辰。 */
const ELSE = /^八字里的(?:喜神|选择)是啥$/;

it('典籍：单搜有答案的词，套上问法还答同一条，也不说没找到', () => {
  const words = [...new Set([...TERM_WORDS(), ...FEST_NAMES, ...GODS.flatMap((g) => g[0].split(' ')), ...SHEN_NAMES, ...COMMON_TERMS, ...ROWS.map((r) => r[1]), ...ALL.map((b) => b.title.replace(/[《》]/g, ''))])].filter((w) => !HELD.test(w));
  // 问它是什么的：和单搜说的是同一条
  const WHAT = ['X是什么', '什么是X', 'X讲的什么', 'X是啥意思', '八字里的X是啥', '请问X是什么意思', '那个X到底是啥呀', 'X是什么东西', 'X是怎么回事', '老黄历上写的X是什么意思', 'X是干嘛的', '啥叫X', 'X咋回事', '我想问下X是什么意思啊 谢谢', '书里说的X是指什么', 'X是神马意思'];
  // 问怎么做的：可以有更对题的话，但不能没有话
  const HOW = ['X怎么数', 'X怎么弄', '为什么有X', 'X怎么看', 'X有什么用'];
  const say = (q: string) => { const r = readAsk(q, ALL, NOW); return { hold: r.hold, say: r.lib?.say ?? (r.named[0]?.title ?? '') }; };
  const bad: string[] = [], titles = new Set(ALL.map((b) => b.title.replace(/[《》]/g, ''))); let asked = 0;
  words.forEach((w, i) => {
    const one = say(w); if (!one.say) return; asked++;
    WHAT.forEach((f, j) => { if ((!process.env.ALL && (i + j) % 16) || ELSE.test(f.replace('X', w))) return; const g = say(f.replace('X', w)); if (g.hold || /^(?:你问的这个没有|没有一条)/.test(g.say) || !(g.say === one.say || g.say.slice(0, 24).includes(one.say.slice(1, 9)) || (titles.has(w) && g.say.includes(w.slice(0, 2))))) bad.push(`${f.replace('X', w)} → ${g.say.slice(0, 20)}`); });
    HOW.forEach((f, j) => { if (!process.env.ALL && (i + j) % 10) return; const g = say(f.replace('X', w)); if (g.hold || !g.say) bad.push(`${f.replace('X', w)} → 没有话`); });
  });
  expect(asked).toBeGreaterThan(900);
  expect(bad).toEqual([]);
}, 600_000);

const GOOD = ['大安', '速喜', '小吉'], POOR = ['留连', '赤口', '空亡'];
/** 题类、物件、动作（头一种说的是盼着的结果）。 */
const XLR: [string, string[], string[]][] = [
  ['sell', ['房子', '这辆车', '旧手机', '二手包', '店面', '老家那套房', '沙发'], ['卖掉', '卖出去', '出手']],
  ['utility', ['小区停水', '家里停电', '网断了', '暖气停了'], ['恢复', '来']],
  ['mend', ['楼上漏水', '空调', '马桶', '电梯', '热水器', '门锁'], ['修好']],
  ['weather', ['雨', '雪', '雾', '大风', '冰雹'], ['停', '小一点']],
  ['find', ['护照', '手表', '钥匙', '身份证', '耳机', '戒指', '户口本', '眼镜', '充电宝'], ['找到', '找回来']],
];
const ASKS = ['X能不能V', 'X会不会V', 'X能V吗', 'X什么时候能V', 'X几时V', '我想问下X能不能V', 'X到底能不能V啊', 'X能不能V 都好几天了', 'X今天能V吗 急死了', 'X还能V不 愁人', 'X多久能V', '那个X能V么'];
it.each(XLR)('小六壬 %s：换物件、换问法，六宫都是这一类，不反问，好坏不反', (id, things, acts) => {
  const bad: string[] = [];
  for (const o of things) for (const v of acts) for (const f of ASKS) {
    const q = f.replace('X', o).replace('V', v); if (helpKind(q) || surely(q)) continue; // 出求助卡的归求助那边，这里只管认题
    const k = everyday(q) ?? askKindOf(q); if (!knows(q) || isUnsure(q)) { bad.push(`${q} → 反问`); continue; }
    for (const g of [...GOOD, ...POOR] as const) {
      const r = sayOf(g as never, q, k), h = r?.head ?? ''; if ((r?.topic ?? k) !== id) { bad.push(`${q} ${g} → ${r?.topic ?? k}`); break; }
      if (id === 'weather') continue; // 一律说看不出天气
      if (GOOD.includes(g) ? /难|不容易|不好|悬|没戏|找不/.test(h) : /很快|顺利|容易(?!找不)|能成|有戏/.test(h) && !/不/.test(h)) bad.push(`${q} ${g} → ${h}`);
    }
  }
  expect(bad).toEqual([]);
}, 60_000);

/** 物件、解出来该有的话。 */
const DREAM: [string[], RegExp][] = [
  [['手机掉水里了', '钥匙掉下水道', '耳机掉井里', '钱包掉河里', '手机泡水了'], /没了着落/],
  [['给孩子喂奶', '喂奶粉', '给宝宝喂奶'], /惦记谁/],
  [['被人追', '有人追我', '被狗追'], /躲|追|压力/],
  [['中彩票', '中了五百万', '刮刮乐中奖'], /高兴/],
  [['跟死去的同学打球', '跟过世的战友喝酒', '去世的邻居来串门'], /想念/],
  [['我奶奶走了八年了，她在包饺子', '外公回来了，他走了五年', '我爸去世三年了，他跟我说冷'], /想念/],
  [['下大雪', '满地都是雪'], /静一静/],
  [['妖怪', '大灰狼'], /害怕|厉害/],
  [['老板给我夹菜', '领导请我吃饭'], /看见/],
];
it('解梦：换句式、前后加话，解的还是同一样', () => {
  const FORMS = ['梦见X', '昨晚梦见X', '我又梦到X', '做梦梦见X 是什么意思', '梦见X 吓醒了', '梦见X 梦里急得不行', '请问梦见X好不好', '连着几天梦见X'];
  const bad: string[] = [];
  for (const [xs, re] of DREAM) for (const x of xs) for (const f of FORMS) { const q = f.replace('X', x), t = dreamThemes(dreamText(q)); if (!t.slice(0, 2).some((y) => re.test(y.t.head + y.t.say))) bad.push(`${q} → ${t.map((y) => y.t.head).join('/') || '没有'}`); }
  expect(bad).toEqual([]);
});

/** 每一样：有自己说法的看说法，没有的看《解梦大全》对上哪一条。 */
it('解梦：每一个象，换二十种平常问法，解的还是同一条', async () => {
  const west = await dreamIndex({ read: async (p: string) => readFileSync(`../../docs/${p}`, 'utf8') } as never, {});
  const words = [...new Set([...west.map((x) => x.name), ...Object.keys(TONGYI), ...Object.keys(APPROX)])];
  const FORMS = ['昨晚梦见X', '梦到X好不好', '梦见X是什么意思', '我梦见X了', '做梦梦到X', '梦见X代表什么', '夜里梦见X', '请问梦见X好吗', '老是梦见X', '梦里有X', '昨天晚上做梦梦见X 啥意思', '梦见X吉凶', '梦见X怎么回事', '刚刚梦见X', '今天早上梦见X', '梦见X有什么说法', '夢見X', '梦见X 吓醒了', '又梦见X', '我昨晚做了个梦 梦见X'];
  /** 加了字就成了另一样的：知了是虫；「有死、有飞、有四轮马车」不是一句话；有贼、破坏了、空的容器各有自己的说法，单写时只有老书。 */
  const LET = ['我梦见先知了', '我梦见破坏了', '梦里有空的容器', '梦里有死', '梦里有死了', '梦里有飞', '梦里有四轮马车', '梦里有贼'];
  const ans = (q: string) => { const t = dreamText(dreamHalf(toJian(q))); return dreamThemes(t)[0]?.t.head ?? matchDream(west, t)[0]?.name ?? ''; };
  const bad: string[] = []; let n = 0;
  words.forEach((w) => { const one = ans(`梦见${w}`); if (!one) return; FORMS.forEach((f) => { const q = f.replace('X', w); if (LET.includes(q)) return; n++; const g = ans(q); if (g !== one) bad.push(`${q} → ${g}，单说是 ${one}`); }); });
  expect(n).toBeGreaterThan(20000);
  expect(bad).toEqual([]);
}, 300_000);

/** 每一类题的样句（round50 用的同一份）前后加客气话、口头话：题类、六宫的答案一字不变，也不弹求助卡。 */
it('小六壬：每一类题，前后加平常话，答的一字不差，也不弹求助卡', () => {
  const FORMS = ['请问X', '我想问下X', '想知道X', 'X啊', 'X呀', 'X 急', 'X 谢谢', 'X 在线等', 'X 求解', '帮我看看X', '问一下X', '我就想问X', 'X 愁死了', 'X 急死了', '麻烦看下X', 'X？？', '老师，X', '那个 X', 'X 都好几天了', '唉 X'];
  const ans = (q: string) => { const k = everyday(q) ?? askKindOf(q); return !knows(q) || isUnsure(q) ? '反问' : `${k}${['大安', '赤口', '空亡'].map((g) => sayOf(g, q, k)?.head).join('／')}`; };
  const card = (q: string) => !!helpKind(q) || !!surely(q), bad: string[] = [];
  /** 天天吵、又急死了、都好几天了：先问一声是有意的。 */
  const LET = /^(?:唉 )?邻居天天吵 要不要去说(?: (?:急|愁死了|急死了|都好几天了))?$/;
  Object.values(ASKED).flatMap(([qs]) => qs).forEach((q, i) => { const one = ans(q); if (card(q) || one === '反问') return; FORMS.forEach((f, j) => { const s = f.replace('X', q); if ((!process.env.ALL && (i + j) % 10) || LET.test(s)) return; if (card(s)) { bad.push(`${s} → 弹卡`); return; } const g = ans(s); if (g !== one) bad.push(`${s} → ${g}，单问是 ${one}`); }); });
  expect(bad).toEqual([]);
}, 300_000);
