/**
 * 《梦林玄解》资料拆成小份发（第十一轮：整份压缩后还有 1.6 MB，手机网慢时第一次解梦要等十秒上下）：
 *   idx        梦象的标题、检索词、吉凶，和「这个梦准不准」自查：出结论只要这一份
 *   soft       每条摆得出来的头一两句白话（dreamPlain.mlSoft 算好的）
 *   more       化解法、哪些梦准的论说、甘德图、梦徵的标题与检索词
 *   e0…、z0…   梦象、梦徵的原文、白话、梦例，每份 ML_PER 条，只取对得上的那几份
 * 内容照抄整份（白话先过 mlPlain，和页面原来一样），不改字；tests/round11-D-dream.test.ts 逐条对照。
 * 线上由 scripts/build-kb.ts 拆好放进 kb/menglin/，开发服务器现拆；整份仍在，旧版 App 照旧取它。
 */
import { ML_JX, ML_PER, mlClean, type MenglinData, type MlIdx, type MlMore, type MlPart } from '../src/domain/menglin';
import { mlSoft } from '../src/domain/dreamPlain';

export const MENGLIN_PART = /^(idx|soft|more|[ez]\d{1,3})$/;
const rows = (l: { t: string; k: string[] }[]) => l.map((e) => [e.t, ...e.k.map((k) => (k === e.t ? '' : k))].join(',')).join('|');

export function packMenglin(whole: MenglinData): Record<string, unknown> {
  const d = mlClean(whole);
  const out: Record<string, unknown> = {
    idx: { rows: rows(d.entries), jx: d.entries.map((e) => ML_JX.indexOf(e.jx)).join(''), check: d.check } satisfies MlIdx,
    soft: d.entries.map((e) => mlSoft(e)),
    more: { rang: d.rang, zhun: d.zhun, gande: d.gande ?? [], zheng: rows(d.zheng) } satisfies MlMore,
  };
  const cut = (c: 'e' | 'z', l: MlPart[]) => { for (let i = 0; i < l.length; i += ML_PER) out[`${c}${i / ML_PER}`] = l.slice(i, i + ML_PER); };
  cut('e', d.entries.map(({ g, y, bh, li, at }) => ({ g, y, bh, li, at })));
  cut('z', d.zheng.map(({ ch, y, bh, at }) => ({ ch, y, bh, at })));
  return out;
}
