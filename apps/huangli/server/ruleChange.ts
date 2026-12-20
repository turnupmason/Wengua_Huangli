/**
 * 规则更新后这一天的等级变了没有（第八轮 F04，D-0035 推荐 B）：查 server/data/rule-change.json（scripts/build-rule-change.ts 按前后两版基线生成）。
 * 只覆盖基线里的对照：不填「我家」各事；婚嫁是只填生肖的三对（新娘属鼠新郎属虎、新娘属兔新郎属鸡、新娘属羊新郎属龙）。
 * 填了「我家」（或新人填了生年）的，给的是「不看家里情况时」的变化（general），页面照实说。
 */
import T from './data/rule-change.json';
import type { Couple, EventId, Zhu, ZongTier } from '../src/domain/almanacShared';

const TABLE = T as { from: string; to: string; at: string; reasons: string[]; days: Record<string, Record<string, string>> };
const CODE: Record<string, ZongTier> = { A: '上吉', B: '次吉', P: '平', X: '凶', Z: '大凶' };

export interface RuleChange {
  /** 更新日期（ISO，如 2026-12-19）。 */
  at: string;
  from: ZongTier;
  to: ZongTier;
  why: string[];
  /** 填了「我家」或新人生年：这是不看家里情况时的变化。 */
  general?: true;
  /** 现成的一句（不出版本号、规则集名）。 */
  say: string;
}

export function ruleChangeOf(event: EventId, date: string, couple?: Couple, zhu?: Zhu): RuleChange | undefined {
  const key = event === 'jiaqu' ? (couple?.bride && couple?.groom ? `jiaqu|${couple.bride}${couple.groom}` : '') : event;
  const v = key ? TABLE.days[key]?.[date] : undefined;
  if (!v) return undefined;
  const general = event === 'jiaqu' ? !!(couple?.brideGz || couple?.groomGz) : !!(zhu && (zhu.gz || zhu.nv || zhu.shan || zhu.fen || zhu.wang));
  const [from, to] = [CODE[v[0]], CODE[v[1]]];
  const why = [...v.slice(2)].map((c) => TABLE.reasons[Number(c)]);
  const [y, m] = TABLE.at.split('-').map(Number);
  // 第九轮 X2（k7-T1）：「不看家里的情况时」括号太小像写错，说「不按你家算时」
  const say = `${y} 年 ${m} 月黄历更新后，这天${general ? '不按你家算时' : ''}从「${from}」改成「${to}」：${why.join('；')}`;
  return { at: TABLE.at, from, to, why, ...(general ? { general: true as const } : {}), say };
}
