import type { ReactNode } from 'react';

// 中文段落的两处断行讲究（不用 text-wrap: pretty：Safari 会把整段中文排窄，2026-12-13 已去掉）：
// 一、6 字以内的书名整段不拆（不出「《宗｜镜》」）；二、句尾最后 3 个字连同后面的标点不拆，最后一行不只剩「无」「考。」。
// 只加不断行的 span，复制、读屏的文字不变。只处理纯文字；短于 min 字（默认 6；超大字号、320 宽时一行只放得下十来个字，十字上下的短句也会剩一个字）的原样返回。
const TOKEN = /《[^《》]{1,6}》|[\s\S]/gu;
const PUNCT = /^[。，、；：！？…—）」』》〉】\s]$/u;
const OPEN = /^[（「『《〈【]$/u;

export function tidy(text: ReactNode, min = 6): ReactNode {
  if (typeof text !== 'string' || text.length < min) return text; // 不是纯文字的原样返回
  const toks = text.match(TOKEN) ?? [];
  // 从句尾往前收，收够 3 个字（书名算一整块）
  let i = toks.length, n = 0;
  while (i > 0 && n < 3) { const t = toks[--i]; if (!PUNCT.test(t)) n += t.length > 1 ? 3 : 1; }
  while (i > 0 && /^[0-9A-Za-z]$/.test(toks[i - 1]) && /^[0-9A-Za-z]$/.test(toks[i])) i--; // 第二十轮 M6：数字、英文词不拆（不出「（1｜739）」）
  while (i > 0 && OPEN.test(toks[i - 1])) i--; // 前面紧挨的开括号也跟着走，不留在上一行行尾
  if (i === 0) return text;
  const out: ReactNode[] = [];
  let buf = '';
  toks.slice(0, i).forEach((t, k) => {
    if (t.length > 1) { if (buf) out.push(buf); buf = ''; out.push(<span key={k} className="alm-nw">{t}</span>); } else buf += t;
  });
  if (buf) out.push(buf);
  out.push(<span key="end" className="alm-nw">{toks.slice(i).join('')}</span>);
  return out;
}
