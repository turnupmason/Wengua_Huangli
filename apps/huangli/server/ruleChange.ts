/**
 * 规则更新后这一天的等级变了没有（第八轮 F04，D-0035 推荐 B）：查 server/data/rule-change.json（scripts/build-rule-change.ts 按各版基线生成）。
 * 第九轮 D-0037 Q6 B：覆盖 1.27.0 以来各版，只说净变化（最早一版→现行），几次更新的合成一句「这天在 12 月 X 日以前的版本是 A，几次更新后是 B：主因是……」。
 * 只覆盖基线里的对照：不填「我家」各事；婚嫁是只填生肖的三对（新娘属鼠新郎属虎、新娘属兔新郎属鸡、新娘属羊新郎属龙）。
 * 填了「我家」（或新人填了生年）的，给的是「不看家里情况时」的变化（general），页面照实说。
 */
import T from './data/rule-change.json';
import type { Couple, EventId, Zhu, ZongTier } from '../src/domain/almanacShared';

const TABLE = T as { from: string; to: string; since: string; steps: { v: string; at: string; why: string }[]; reasons: string[]; days: Record<string, Record<string, string>> };
const CODE: Record<string, ZongTier> = { A: '上吉', B: '次吉', P: '平', X: '凶', Z: '大凶' };
const RANK = 'ABPXZ';

export interface RuleChange {
  /** 最后一次动它的更新日期（ISO，如 2026-12-19）。 */
  at: string;
  from: ZongTier;
  to: ZongTier;
  /** 主因（几次更新的，取动得最多、又和净变化同方向的那一次；同样多取后一次）。 */
  why: string[];
  /** 填了「我家」或新人生年：这是不看家里情况时的变化。 */
  general?: true;
  /** 现成的一句（不出版本号、规则集名）。 */
  say: string;
}

/** 「ABaB」「XBcPa2B」：净变化两个字母，再接各次（小写＝第几次更新，大写＝那次改成的等级，数字＝那次逐条认的原因）。 */
function stepsOf(v: string): { k: number; to: string; why: string[] }[] {
  return [...v.slice(2).matchAll(/([a-z])([ABPXZ])(\d*)/g)].map((m) => ({ k: m[1].charCodeAt(0) - 97, to: m[2], why: m[3] ? [...m[3]].map((c) => TABLE.reasons[Number(c)]) : [TABLE.steps[m[1].charCodeAt(0) - 97].why] }));
}

export function ruleChangeOf(event: EventId, date: string, couple?: Couple, zhu?: Zhu): RuleChange | undefined {
  const key = event === 'jiaqu' ? (couple?.bride && couple?.groom ? `jiaqu|${couple.bride}${couple.groom}` : '') : event;
  const v = key ? TABLE.days[key]?.[date] : undefined;
  if (!v) return undefined;
  const general = event === 'jiaqu' ? !!(couple?.brideGz || couple?.groomGz) : !!(zhu && (zhu.gz || zhu.nv || zhu.shan || zhu.fen || zhu.wang));
  const [from, to] = [CODE[v[0]], CODE[v[1]]];
  const steps = TABLE.steps ? stepsOf(v) : [];
  if (!steps.length) return undefined; // 表还是旧格式（重做基线的第一遍）
  const at = TABLE.steps[steps[steps.length - 1].k].at;
  // 第九轮 X2（k7-T1）：「不看家里的情况时」括号太小像写错，说「不按你家算时」
  const who = general ? '不按我家算时' : '';
  if (steps.length === 1) {
    const [y, m] = at.split('-').map(Number);
    return { at, from, to, why: steps[0].why, ...(general ? { general: true as const } : {}), say: `${y} 年 ${m} 月黄历更新后，这天${who}从「${from}」改成「${to}」：${steps[0].why.join('；')}` };
  }
  // 几次更新：主因取往净变化那一边动得最多的那一次（同样多取后一次）
  const sgn = Math.sign(RANK.indexOf(v[1]) - RANK.indexOf(v[0]));
  const move = steps.map((s, i) => (RANK.indexOf(s.to) - RANK.indexOf(i ? steps[i - 1].to : v[0])) * sgn);
  const main = steps[move.lastIndexOf(Math.max(...move))];
  const first = TABLE.steps[steps[0].k].at;
  const [, m0, d0] = first.split('-').map(Number);
  const up = sgn < 0;
  return { at, from, to, why: main.why, ...(general ? { general: true as const } : {}), say: `这天${who}在 ${m0} 月 ${d0} 日以前的版本是「${from}」，几次更新后${up ? '升' : '降'}成「${to}」：主因是${main.why.join('；')}` };
}
