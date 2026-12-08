/**
 * 「典籍」频道：领域分组、免费／会员分界、接口格式。服务器（server/knowledge.ts）与界面共用。
 * 显示给用户的文字一律经 dianjiClean.ts 清理（创始人 2026-12-06：内部语句不上 App）。
 */
import type { EntitlementState } from '../services/entitlement';

export type DianjiFeature = 'index' | 'summary' | 'fulltext' | 'search' | 'tools';
/**
 * 免费与会员的分界——只改这里（服务器按它拦，界面按它显示锁）。
 * 书目与每本书的摘要、目录免费；全文、全文检索与互动工具要会员。
 */
export const DIANJI_ACCESS: Record<DianjiFeature, 'free' | 'member'> = { index: 'free', summary: 'free', fulltext: 'member', search: 'member', tools: 'member' };

/** open 可看；locked 已确认免费；checking 会员查询中；error 查询失败。 */
export function dianjiAccess(f: DianjiFeature, state: EntitlementState): 'open' | 'locked' | 'checking' | 'error' {
  if (DIANJI_ACCESS[f] === 'free' || state === 'member') return 'open';
  return state === 'free' ? 'locked' : state;
}
export const dianjiAllowed = (f: DianjiFeature, member: boolean) => DIANJI_ACCESS[f] === 'free' || member;

export interface DianjiField { id: string; label: string; blurb: string; health?: boolean }
/** 按 docs/knowledge/ 下的目录分领域。 */
export const FIELDS: DianjiField[] = [
  { id: 'zeri', label: '择日通书', blurb: '历代通书的神煞、宜忌、日表' },
  { id: 'liuren', label: '六壬', blurb: '起课九宗门、天将、课体、毕法' },
  { id: 'qimen', label: '奇门', blurb: '时家转盘、置闰、格局、八门九星' },
  { id: 'bazi', label: '八字合婚', blurb: '纳音、属相、吕才九宫、四柱合婚与神煞' },
  { id: 'tianwen', label: '天文历算·七政', blurb: '历法、天象、七政推步、宿曜' },
  { id: 'fengshui', label: '风水坐山', blurb: '地理、二十四山' },
  { id: 'qinxing', label: '禽星', blurb: '演禽、二十八宿值日' },
  { id: 'xiangshu', label: '相术', blurb: '相法' },
  { id: 'minsu', label: '民俗·解梦', blurb: '岁时、年景、梦与人生' },
  { id: 'qiming', label: '起名', blurb: '五格、八十一数、起名用字与规范读音' },
  { id: 'daojiao', label: '道教科仪', blurb: '斋醮程序、章表、坛场与日时禁忌' },
  { id: 'yunqi', label: '运气·医时', blurb: '五运六气、时日宜忌', health: true },
  { id: 'riben', label: '日本历注', blurb: '日本传承的历注' },
];

export const CULTURE_LINE = '仅作文化参考';
export const HEALTH_LINE = '不作医疗建议';

export interface DianjiDoc { path: string; title: string }
/** id 只用于地址，不显示；书名、摘要、目录都已清理。 */
export interface DianjiBook { id: string; title: string; field: string; author: string; era: string; about: string; method: string; toc: string[]; docs: DianjiDoc[] }
export interface DianjiIndex { fields: { id: string; books: DianjiBook[] }[]; docCount: number }
export interface DianjiHit { path: string; title: string; book: string; line: number; heading: string; text: string }
/** 检索一页的处数；按书、按门类筛选时 total 为筛选后的处数，books 为不筛选时每本书的处数（给筛选框用）。 */
export const SEARCH_PAGE = 300;
export interface DianjiSearch {
  q: string;
  total: number;
  offset: number;
  hits: DianjiHit[];
  books: { id: string; title: string; field: string; n: number }[];
  /** 正文里实际命中的写法（含繁简异写），界面拿来标亮。 */
  forms: string[];
}
export interface DianjiFile { path: string; text: string }

/** 白话 → 古书常用的说法（检索框下提示，可一键改搜）。 */
export const SEARCH_HINTS: Record<string, string[]> = {
  开业: ['开市', '开张'],
  搬家: ['移徙', '入宅'],
  结婚: ['嫁娶'],
  装修: ['修造', '动土'],
  签约: ['立券交易'],
  订婚: ['纳采'],
  出门: ['出行'],
  下葬: ['安葬'],
  // 港台叫「通胜」（忌「书」音同「输」），即通书；《象吉通书》是其源头之一
  通胜: ['通书', '象吉通书'],
  通勝: ['通书', '象吉通书'],
};
export const searchHints = (q: string) => Object.entries(SEARCH_HINTS).filter(([w]) => q.includes(w)).map(([word, alts]) => ({ word, alts }));
