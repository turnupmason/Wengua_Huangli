/**
 * 「某本书有没有讲某件事」「哪本书讲某件事」（第十三次盲测乙）：照那本书自己的目录答，讲就带到那一篇，目录里没有单列的照实说。
 * 目录就是典籍页左边那一份（toc），这里不另记哪本书讲什么。
 */
import { CALENDAR_ONLY } from './flags';
import { doc, type Go } from './searchTerms';

export interface TocBook { id: string; title: string; toc?: string[] }
const HAS = '(?:到底|究竟|是不是|会不会)?(?:有没有|有无|有没|讲不讲|说不说|写不写|提不提|管不管|讲没讲|写没写|有(?=[讲说写提]|.{1,6}吗$))';
const SAID = '(?:专门|单独)?(?:讲到?|说到?|写到?|提到?|收录?|记载?|教|关于)?过?(?:关于)?(?:怎么|如何)?';
const END = '(?:的)?(?:内容|说法|规矩|部分|章节|事情?|日子|吉日|东西)?(?:的)?(?:吗|嘛|么|呢|啊|没有|没)?';
/** 去掉书名（□）以后的问话里，问的是哪件事；不是这种问法的给空 */
export const askedOf = (left: string): string => new RegExp(`^□(?:这一?[本部]书?|那[本部]书?|里面?|里头|书|上面?|中)*(?:${HAS}${SAID}|(?:讲|说|写|提)过?)(.{1,8}?)${END}$`).exec(left)?.[1]?.replace(/^的|□/g, '').replace(/^是?(?:[什哪].?|啥).*$/, '') ?? '';
/** 事情 → 目录里会用的字，靠前的先找；一件事只写一行 */
const SAME: [RegExp, string][] = [
  [/盖房|建房|造房|起房|起屋|修房|房子|装修|动土|动工|上梁/, '起屋 动土 修造 营造 竖造 造作 修方 造葬'], [/搬家|入宅|入伙|新家|新房/, '入宅 移徙 搬家 移居'],
  [/合婚/, '合婚 婚'], [/结婚|嫁|娶|婚|领证/, '婚 嫁娶'], [/安葬|下葬|埋|坟|葬|丧/, '葬 丧 坟 茔'], [/开业|开张|开店|开市|生意|买卖|签约/, '开张 开市 交易 经商'],
  [/出行|出门|旅|坐船/, '出行 行船 出门'], [/种地|种田|种菜|种树|栽|庄稼|农/, '农 栽 种 耕'], [/养[猪牛羊鸡狗猫]|牲|畜|买[牛马猪]/, '畜'], [/理发|剃头|剪头|头发/, '剃头 理发 整容'],
  [/生孩子|小孩|孩子|满月|宝宝/, '小儿 子嗣 胎产'], [/厨房|灶/, '灶'], [/床/, '安床 床'], [/大门|门/, '门、 安门 大门'], [/井/, '井'], [/厕所/, '厕'], [/衣/, '裁衣 衣'],
  [/风水|坐山|朝向|方位/, '风水 山向 二十四山 方位 坐山'], [/时辰|几点/, '时辰 择时 定时 日时'], ...(CALENDAR_ONLY ? [] : [[/打喷嚏|眼跳|耳热|耳鸣|乌鸦/, '杂占 占事'] as [RegExp, string]]), [/拜神|祭|祈福|烧香|许愿/, '祭祀 祈福 祀 神诞'],
  [/看病|吃药|治病|针灸/, '医 人神 病'], [/上任|当官|升职|考试|读书|上学/, '仕进 学业 上任 官'], [/太岁/, '太岁 年神'], [/起名|名字/, '起名 名字 姓名'], [/面相|手相|看相/, '相'], [/蚂蚁|白蚁|老鼠/, '白蚁 鼠'],
  [/酿酒|做酱|醋/, '酿'], [/打猎|钓鱼|打鱼/, '渔'], [/黄道|黑道/, '黄道'], [/彭祖/, '彭祖'], [/属相|生肖/, '合婚 年命'],
];
const EACH = /用事|按事|因事之?择吉/;
const bare = (t: string) => t.replace(/^(?:[一二三四五六七八九十]+、|(?:下卷|上卷)?\s*·\s*)/, '');
const wordsOf = (what: string) => SAME.find(([a]) => a.test(what))?.[1].split(' ');
/** 目录里单列着的那一篇 */
const own = (b: TocBook, what: string) => { for (const [n, w] of [what, ...(wordsOf(what) ?? [])].entries()) { const p = b.toc?.find((t) => t.includes(w)); if (p) return { b, p, n }; } };
const partOf = (b: TocBook, what: string) => own(b, what)?.p ?? (wordsOf(what) && b.toc?.find((x) => EACH.test(x)));
const go = (b: TocBook, part: string): Go => doc(b.id, part, `翻到${b.title}那一篇`), open = (b: TocBook): Go => ({ href: `#/dianji/book?b=${b.id}`, label: `打开${b.title}` });

/** 这本书讲不讲 what */
export function hasIt(b: TocBook, what: string): { say: string; go: Go[] } {
  if (!CALENDAR_ONLY && /^(?:B097|B102|B086|B101)$/.test(b.id)) return { say: `想知道${b.title}怎么说「${what}」，到「解梦」里打「梦见${what}」，书里对得上的原话会一条条列出来。`, go: [{ href: '#/tuisuan/jiemeng', label: '解梦：查这个梦' }, open(b)] };
  const p = partOf(b, what), t = b.id === 'B085' ? '《历学会通》的《选择》' : b.title;
  if (!p && /[婚嫁娶葬坟埋丧]|盖房|建房|造房|起屋|动土|动工|上梁|搬家|入宅|开业|开张|开市|出行/.test(what) && (b.toc?.filter((x) => /^[正一二三四五六七八九十冬腊]+月/.test(x)).length ?? 0) >= 6) return { say: `讲。${t}按月、按日讲，「${what}」这类事写在每一天底下，没有单独一篇；翻到要办事的那个月，找那一天看。`, go: [open(b)] };
  if (!p) return { say: `${t}的目录里没有单列「${what}」这一篇，别的篇里提没提到要翻开看。只在上面打「${what}」两个字，能看到别的书有没有说到。`.replace('两个字', what.length === 2 ? '两个字' : '这几个字'), go: [open(b)] };
  if (EACH.test(p) && !p.includes(what)) return { say: `${t}把各样要办的事放在「${bare(p)}」这一篇里一起讲，找「${what}」，点下面翻到那里看。`, go: [go(b, p), open(b)] };
  return { say: `讲。${t}里有一篇「${bare(p)}」，说的就有「${what}」这类事，点下面直接翻到。`, go: [go(b, p), open(b)] };
}
/** 哪几本讲 what：目录里单列着的先说，最多两本；except：问的那本这里没收 */
export function whichHas(books: TocBook[], what: string, except = ''): { say: string; go: Go[] } | null {
  const at = except && books.map((b) => ({ b, p: b.toc?.find((t) => t.includes(`《${except}》`)) })).find((x) => x.p);
  if (at) return { say: `《${except}》收在${at.b.title}里，在「${bare(at.p!)}」这一篇。讲没讲「${what}」，点下面翻到那里看。`, go: [go(at.b, at.p!), open(at.b)] };
  const got = books.map((b) => own(b, what)).filter((x) => !!x).sort((x, y) => x.n - y.n).slice(0, 2);
  if (!got.length && !except) return null;
  const list = got.map(({ b, p }) => `${b.title}的「${bare(p)}」`).join('、');
  return { say: `${except ? `典籍里没有收《${except}》，它讲没讲「${what}」，这里说不准。` : ''}${list ? `讲「${what}」的，先看${list}。` : ''}`, go: got.map(({ b, p }) => go(b, p)) };
}
/** 「鲁班经有没有讲床」：像书名、这里又没收的 */
export const strange = (s: string): { name: string; what: string } | null => {
  const m = new RegExp(`^([^的有没讲说哪什么]{1,6}(?:经|全书|秘旨|秘籍|宝典|宝鉴|集|诀|录))(.+)$`).exec(s), what = m && askedOf(`□${m[2]}`);
  return what ? { name: m![1], what } : null;
};
