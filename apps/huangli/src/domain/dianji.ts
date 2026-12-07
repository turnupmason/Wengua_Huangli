/**
 * 「典籍」频道：领域分组、免费／会员分界、接口格式。服务器（server/knowledge.ts）与界面共用。
 */
import type { EntitlementState } from '../services/entitlement';

export type DianjiFeature = 'index' | 'summary' | 'fulltext' | 'search' | 'data' | 'tools';
/**
 * 免费与会员的分界——只改这里（服务器按它拦，界面按它显示锁）。
 * 书目与每本书的摘要、目录免费；全文、全文检索、数据表与互动工具要会员。
 */
export const DIANJI_ACCESS: Record<DianjiFeature, 'free' | 'member'> = { index: 'free', summary: 'free', fulltext: 'member', search: 'member', data: 'member', tools: 'member' };

/** open 可看；locked 已确认免费；checking 会员查询中；error 查询失败。 */
export function dianjiAccess(f: DianjiFeature, state: EntitlementState): 'open' | 'locked' | 'checking' | 'error' {
  if (DIANJI_ACCESS[f] === 'free' || state === 'member') return 'open';
  return state === 'free' ? 'locked' : state;
}
export const dianjiAllowed = (f: DianjiFeature, member: boolean) => DIANJI_ACCESS[f] === 'free' || member;

export interface DianjiField { id: string; label: string; blurb: string; health?: boolean }
/** 按 docs/knowledge/ 下的目录分领域；没有知识稿、只有数据的书按 BOOK_FIELD 归。 */
export const FIELDS: DianjiField[] = [
  { id: 'zeri', label: '择日通书', blurb: '协纪辨方、永吉通书、剋择讲义等历代通书的神煞、宜忌、日表' },
  { id: 'liuren', label: '六壬', blurb: '起课九宗门、天将、课体、毕法' },
  { id: 'qimen', label: '奇门', blurb: '时家转盘、置闰、格局、八门九星' },
  { id: 'bazi', label: '八字合婚', blurb: '纳音、属相、吕才九宫、四柱合婚与神煞' },
  { id: 'tianwen', label: '天文历算·七政', blurb: '大统历、周髀、开元占经、七政推步、宿曜' },
  { id: 'fengshui', label: '风水坐山', blurb: '地理正宗、二十四山' },
  { id: 'qinxing', label: '禽星', blurb: '演禽、二十八宿值日' },
  { id: 'xiangshu', label: '相术', blurb: '玉管照神局' },
  { id: 'minsu', label: '解梦·民俗', blurb: '解梦大全、地母经、岁时' },
  { id: 'daojiao', label: '道教科仪', blurb: '道门定制：斋醮程序、章表、坛场与日时禁忌' },
  { id: 'yunqi', label: '运气·医时', blurb: '素问运气、千金方时日', health: true },
  { id: 'riben', label: '日本历注', blurb: '簠簋内传' },
];
export const BOOK_FIELD: Record<string, string> = { B064: 'minsu', B020: 'minsu', B065: 'minsu' };
export const DEFAULT_FIELD = 'zeri';

export const AI_LINE = 'AI 录入整理；创始人 2026-12-06 授权默认审定';
export const CULTURE_LINE = '仅作文化参考';
export const HEALTH_LINE = '不作医疗建议';

export interface DianjiDoc { path: string; title: string; size: number }
export interface DianjiBook { id: string; title: string; field: string; summary: string; /** 整理稿头部「来源」一行 */ source: string; toc: string[]; docs: DianjiDoc[]; data: DianjiDoc[]; ledger: DianjiDoc[] }
export interface DianjiIndex { fields: { id: string; books: DianjiBook[] }[]; docCount: number; dataCount: number }
export interface DianjiHit { path: string; title: string; book: string; line: number; heading: string; text: string }
export interface DianjiSearch { q: string; total: number; hits: DianjiHit[] }
export interface DianjiFile { path: string; text: string }
