/**
 * 解梦：《解梦大全》下篇的象征条目（服务器从整理稿取出、清理后发来），在这里匹配用户描述的梦。
 */
export interface DreamSymbol { name: string; theme: string; text: string }

/** 梦里出现的象征：描述里含有的条目名优先（长名在前），其次条目名含描述中的词。 */
export function matchDream(all: DreamSymbol[], q: string, limit = 24): DreamSymbol[] {
  const text = q.replace(/\s+/g, '');
  const terms = q.split(/[\s，。、；,.;!?！？]+/).filter((t) => t.length >= 2);
  return all
    .map((d) => ({ d, s: text.includes(d.name) ? 10 + d.name.length : terms.some((t) => d.name.includes(t)) ? 1 : 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.d);
}

/** 条目里的简写符号换成句子：「A=B」→「A，表示B」。 */
export const readable = (t: string) => t.replace(/\s*[=＝]\s*/g, '，表示').replace(/\s*→\s*/g, '，所以').replace(/\//g, '、');
