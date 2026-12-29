import { HIDDEN_BOOKS } from './flags';

/** 书的通称 → 典籍里那一本（第十轮 p26-6：选日子「每部书怎么说」的书名要能点进典籍）；没收的给 null。 */
export const BOOK_NAMES = ([
  [/玉匣/, 'B018'], [/协纪/, 'B007'], [/诹吉/, 'B066'], [/鳌头/, 'B013'], [/臞仙|肘后/, 'B079'], [/董公/, 'B015'],
  [/历学会通|^《?选择》?$/, 'B085'], [/造命宗镜|^《?宗镜/, 'B089'] /* 《选择宗镜》是《协纪》所录的另一本 */, [/永吉|崇正辟谬/, 'B078'], [/选择求真/, 'B014'], [/象吉/, 'B011'], [/永宁/, 'B012'],
  [/[剋克]择讲义/, 'B050'], [/星历考原/, 'B008'], [/千金歌/, 'B068'], [/宿曜/, 'B056'], [/禽星易见/, 'B043'], [/地母/, 'B064'], [/千金方|千金要方/, 'B052'],
  // 推算各项的出处行（书名点开就是那本）
  [/梦林玄解/, 'B102'], [/周公解梦/, 'B097'], [/解梦大全/, 'B086'], [/八字合婚/, 'B080'], [/铅弹子/, 'B091'], [/罗经解定/, 'B090'], [/地理正宗/, 'B049'], [/四民月令/, 'B020'], [/素问/, 'B051'], [/天文训/, 'B026'], [/开元占经/, 'B031'],
  [/道门定制/, 'B055'], [/中华择吉/, 'B081'], [/择吉通书/, 'B084'], [/五行起名详解/, 'B092'], [/姓名判断术批判/, 'B093'], [/宝宝起名实用宝典/, 'B094'], [/易经与起名/, 'B095'], [/起名指南/, 'B096'],
] as [RegExp, string][]).filter(([, id]) => !HIDDEN_BOOKS.includes(id));
/** 单搜一部书的俗称、简称（董公选日、协纪、鳌头通书），是哪一部；不是书名的给空。 */
export const bookIdOf = (q: string): string => (/^[^《》\s]{2,9}$/.test(q) && !/[吗呢？?]|怎么|什么|在哪/.test(q) && BOOK_NAMES.find(([re]) => re.test(q))?.[1]) || '';
export const goBook = (id: string, s: string, h = '') => `#/dianji/book?b=${id}${s ? `&d=${encodeURIComponent(`dianji/${id}.md`)}&s=${encodeURIComponent(s)}${h && `&h=${encodeURIComponent(h)}`}` : ''}`;
/** 翻到这本的封面；讲哪件事的那一节用 dianji.ts bookHref。 */
export const bookFront = (name: string): string | undefined => { const id = BOOK_NAMES.find(([re]) => re.test(name))?.[1]; return id && goBook(id, ''); };
