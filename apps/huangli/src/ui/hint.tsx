import { tidy } from './tidy';

/** 表单标签：「问题（提示）」拆成问题＋下一行小字提示，括号不要；以「必填」开头的提示标赭色 */
export const hint = (t: string) => {
  let i = t.indexOf('（');
  const end = t.endsWith('）');
  // 提示在结尾：从后往前找配对的「（」，称呼里的括号（「丈夫（爸爸）的生日（建议填）」）留在问题里
  if (end) for (let k = t.length - 1, d = 0; k >= 0; k--) if (t[k] === '）') d++; else if (t[k] === '（' && !--d) { i = k; break; }
  // 第九轮 D7（v5-T3）：「妻子（妈妈）的出生地」的括号是称呼，不是提示，不拆成「妻子」「妈妈的出生地」两截
  if (!end && i > 0 && t[t.indexOf('）', i) + 1] !== '：') return t;
  // 括号拆到第二行后就不要了：「（选填）：店铺……」→「选填：店铺……」
  const rest = end ? t.slice(i + 1, -1) : t.slice(i + 1).replace('）', '');
  if (rest === '选填') return t; // 全站一种写法：「出生日期（选填）」
  return i <= 0 ? t : <>{t.slice(0, i)}<small className={`alm-jia-hint${rest.startsWith('必填') ? ' is-must' : ''}${rest.length <= 3 ? ' is-inline' : '' /* 设计复审 g3-A1：「选填」这类两三个字的跟在标签同一行，同一排的标签不再一高一低 */}`}>{tidy(rest)}</small></>;
};
