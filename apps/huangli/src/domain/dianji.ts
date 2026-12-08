/**
 * 「典籍」频道：领域分组、免费／会员分界、接口格式。服务器（server/knowledge.ts）与界面共用。
 * 显示给用户的文字一律经 dianjiClean.ts 清理（创始人 2026-12-06：内部语句不上 App）。
 */
import type { EntitlementState } from '../services/entitlement';

export type DianjiFeature = 'index' | 'summary' | 'fulltext' | 'search' | 'tools';
/**
 * 免费与会员的分界——只改这里（服务器按它拦，界面按它显示锁）。
 * 书目与每本书的摘要、目录免费；全文、全文检索与互动工具要会员。
 * 例外：每本书的第一篇（书目顺序，即白话讲解）免费试读，见 isTrialDoc（第二轮试用 u4、n3、n4）。
 */
export const DIANJI_ACCESS: Record<DianjiFeature, 'free' | 'member'> = { index: 'free', summary: 'free', fulltext: 'member', search: 'member', tools: 'member' };

/** open 可看；locked 已确认免费；checking 会员查询中；error 查询失败。 */
export function dianjiAccess(f: DianjiFeature, state: EntitlementState): 'open' | 'locked' | 'checking' | 'error' {
  if (DIANJI_ACCESS[f] === 'free' || state === 'member') return 'open';
  return state === 'free' ? 'locked' : state;
}
export const dianjiAllowed = (f: DianjiFeature, member: boolean) => DIANJI_ACCESS[f] === 'free' || member;
/** 免费试读：这一篇是不是某本书的第一篇（按书目顺序）。服务器用自己建的书目判定，不信客户端。 */
export const isTrialDoc = (index: DianjiIndex | null | undefined, path: string) =>
  !!index?.fields.some((f) => f.books.some((b) => b.docs[0]?.path === path));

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
  // 《四民月令》按月安排农事家事，原归「民俗·解梦」不对（第二轮试用 n4）
  { id: 'suishi', label: '岁时·农事', blurb: '按月令安排农事、蚕桑与家事' },
  { id: 'minsu', label: '民俗·解梦', blurb: '年景、梦与人生' },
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
export const SEARCH_PAGE = 50;
export interface DianjiSearch {
  q: string;
  total: number;
  offset: number;
  hits: DianjiHit[];
  books: { id: string; title: string; field: string; n: number }[];
  /** 正文里实际命中的写法（含繁简异写），界面拿来标亮。 */
  forms: string[];
  /** 0 处时：查得到的近义说法或更短的词（服务器已试过，确有结果）。 */
  suggest?: string[];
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

/**
 * 书目首页的导读：按要办的事，各挑 2–3 篇先读。都链接到该书第一篇（白话讲解，免费试读）里的某一节。
 * section 为白话讲解里的标题原文（## 或 ###），tests/knowledge.test.ts 核对它们都在。
 * 选篇理由：都是白话、篇幅短、和这件事直接相关；同一件事尽量一本当代讲解 + 一两本老通书。
 */
export interface DianjiGuidePick { book: string; section: string; why: string }
export const DIANJI_GUIDES: { id: string; label: string; picks: DianjiGuidePick[] }[] = [
  {
    id: 'jiehun',
    label: '结婚',
    picks: [
      { book: 'B080', section: '嫁娶时机：婚期怎么看', why: '婚期怎么挑、哪些年月要避开，当代人写的白话' },
      { book: 'B013', section: '婚嫁合婚', why: '老通书怎样合婚、挑婚日，女命利月、周堂都在这里' },
      { book: 'B018', section: '十五、婚嫁', why: '民间最熟的老黄历，婚嫁宜忌多从这里来' },
    ],
  },
  {
    id: 'banjia',
    label: '搬家',
    picks: [
      { book: 'B011', section: '入宅、分居与家宅杂作', why: '入宅、分家各宜什么日子，附逐月吉日' },
      { book: 'B013', section: '起屋全程：从动土到入宅', why: '从动土、上梁一路讲到入宅，先后次序清楚' },
      { book: 'B078', section: '卷十（下）：入宅、灶、井、仓、厕、六畜', why: '入宅连同安灶等家事一起讲' },
    ],
  },
  {
    id: 'kaiye',
    label: '开业',
    picks: [
      { book: 'B011', section: '开张店肆', why: '开张、立契的逐月吉日表；港台通胜就源出这类通书' },
      { book: 'B081', section: '第五章 因事之择吉', why: '一张表说清开市等常办的事宜什么、忌什么' },
      { book: 'B013', section: '开张交易、学业官事与出兵', why: '老通书讲开张交易怎样挑日子' },
    ],
  },
  {
    id: 'qiming',
    label: '起名',
    picks: [
      { book: 'B096', section: '读音', why: '名字顺不顺口、声调怎么配，最实在的讲究' },
      { book: 'B096', section: '重名问题', why: '为什么要避开重名、怎样避' },
      { book: 'B093', section: '姓名判断术从哪里来（第三章）', why: '五格算名从日本传来，读了心里有数' },
    ],
  },
];
/** 导读链接：书目里找不到的书或篇不出链接。 */
export function guideLinks(index: DianjiIndex | null | undefined) {
  const books = index?.fields.flatMap((f) => f.books) ?? [];
  return DIANJI_GUIDES.map((g) => ({
    ...g,
    picks: g.picks.flatMap((p) => {
      const b = books.find((x) => x.id === p.book);
      const d = b?.docs[0]?.path;
      return b && d ? [{ ...p, title: b.title, href: `#/dianji/book?b=${b.id}&d=${encodeURIComponent(d)}&s=${encodeURIComponent(p.section)}` }] : [];
    }),
  })).filter((g) => g.picks.length);
}
