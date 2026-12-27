/**
 * 「典籍」频道：领域分组、免费／会员分界、接口格式。服务器（server/knowledge.ts）与界面共用。
 * 显示给用户的文字一律经 dianjiClean.ts 清理（创始人 2026-12-06：内部语句不上 App）。
 */
import type { EntitlementState } from '../services/entitlement';
import { CALENDAR_ONLY, HIDDEN_BOOKS } from './flags';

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

/**
 * 推算每项免费试 1 次（D-0021 第 26 点，D-07、I-13）。第五轮 D-06、D-11、I-04：算出结果才算用过（没填好、零结果不算）；
 * D-0038 第 1、3 条、D-0039：解梦每天 3 个梦，小六壬、神诞、眼跳、古书论日、宿曜每天 1 次；其余各项头一次算出结果的那一天里随便改、随便重算，第二天起才锁；做七排期不限（N26-9）。
 * 锁上后，最后一次的输入留在本机，回来还能看到结果（只看，不能改了再算）。
 * D-0022 第 30 点：「房子朝向配日子」也给试 1 次（走免费的试用接口 /api/almanac/trial）。
 * shortcut: 只记在本机（localStorage），无痕窗口、清浏览器数据就能再试；要严格限次得按账号在服务器计次。
 */
const TRIAL_KEY = 'huangli.toolTrial';
export const TRIAL_TOOLS = new Set(['benming', 'donggong', 'xiufang', 'anzao', 'guansha', 'suyao', 'wenchang', 'yingqin', 'chuxing', 'shendan', 'zhanyan', 'xiaoliuren', 'qiming', 'hehun', 'jiemeng', 'riqi', 'nianjing', 'zuoqi', 'zuoxiang', 'menshui', 'wojia']);
/** 每天能免费用几次（D-0038 第 1 条、D-0039）；不在里面的每项一共 1 次。改次数只改这里，说法跟着变（TOOL_FREE、trialNote、freeTag）。 */
export const DAILY_COUNT: Record<string, number> = { jiemeng: 3, xiaoliuren: 1, shendan: 1, zhanyan: 1, riqi: 1, suyao: 1, zuoqi: 1, wojia: 1 };
export const DAILY_TOOLS = new Set(Object.keys(DAILY_COUNT));
/** 每天免费的里头，这几样当天可以随便改、随便重看，不再扣（第十轮复测 p02-N3；第十一轮 r01-1：眼跳填错时辰就要付钱；宿曜从今日页点进来不扣）。 */
export const REDO_TOOLS = new Set(['riqi', 'shendan', 'zhanyan', 'suyao', 'zuoqi' /* 丧事不限次数、不推会员（N26-9） */, 'wojia' /* 这个月、下个月的图天天看；再往后的月份在页里给会员 */]);
/** 免费能用几次，一句说全：推算首页、开通页同一句。 */
export const TOOL_FREE = `${CALENDAR_ONLY ? '' : `解梦每天 ${DAILY_COUNT.jiemeng} 个梦，小六壬每天 ${DAILY_COUNT.xiaoliuren} 次，眼跳、`}神诞、古书论日、宿曜、做七排期、我家九宫格天天免费；其余每项免费 1 次，当天随便改`;
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function trialMap(): Record<string, number | string> {
  try {
    const m = JSON.parse(localStorage.getItem(TRIAL_KEY) || '{}');
    return m && typeof m === 'object' ? m : {};
  } catch {
    return {};
  }
}
/** 记的是头一次算出结果的那天（一天能用几次的，后面记「#用了几次」）；早先记的数目（1、2）按已用过算。还剩几天能随便改（含今天），0 为用完，null 为没用过。 */
export function toolLeft(id: string): number | null {
  const v = trialMap()[id];
  if (!v) return null;
  if (DAILY_TOOLS.has(id)) {
    const [day, n = '1'] = String(v).split('#');
    return day !== localDay() ? null : REDO_TOOLS.has(id) ? 1 : Math.max(0, DAILY_COUNT[id] - Number(n));
  }
  if (typeof v !== 'string') return 0;
  return Math.max(0, 1 - Math.max(0, Math.round((Date.parse(localDay()) - Date.parse(v)) / 86400000)));
}
export const toolTried = (id: string) => toolLeft(id) === 0;
const LAST_KEY = 'huangli.toolTrial.last';
function lastMap(): Record<string, unknown> {
  try {
    const m = JSON.parse(localStorage.getItem(LAST_KEY) || '{}');
    return m && typeof m === 'object' ? m : {};
  } catch {
    return {};
  }
}
/** 试用那次的输入（没有给 undefined）。 */
export const toolSaved = (id: string): unknown => lastMap()[id] ?? undefined;
export function markToolTried(id: string, input?: unknown) {
  try {
    const left = toolLeft(id);
    if (left === null) localStorage.setItem(TRIAL_KEY, JSON.stringify({ ...trialMap(), [id]: localDay() }));
    // 一天能用几次的：换了一个才再算一次，回来看刚才那个不算
    else if (left > 0 && DAILY_COUNT[id] > 1 && JSON.stringify(input) !== JSON.stringify(toolSaved(id))) localStorage.setItem(TRIAL_KEY, JSON.stringify({ ...trialMap(), [id]: `${localDay()}#${DAILY_COUNT[id] - left + 1}` }));
    if (input !== undefined) localStorage.setItem(LAST_KEY, JSON.stringify({ ...lastMap(), [id]: input }));
  } catch {
    /* 存不了：只在这一次打开里算 */
  }
}
/** 推算首页每项的小标签。 */
export function freeTag(id: string): string {
  const left = toolLeft(id);
  if (REDO_TOOLS.has(id)) return '每天免费';
  if (DAILY_TOOLS.has(id)) return left === 0 ? '明天再来' : !CALENDAR_ONLY && id === 'jiemeng' ? (left ? `今天还剩 ${left} 个` : `每天免费 ${DAILY_COUNT[id]} 个`) : `每天免费 ${DAILY_COUNT[id]} 次`;
  return left === 0 ? '免费已用完' : left ? '今天随便改' : '免费 1 次';
}
/**
 * 工具页里免费试用的一句说明（第六轮 I-05：只在这里说一次，随用没用过换掉）；用过后输入框锁住、留着那次填的（I-02）。
 * saved：摆着最后那次的结果，这句说在它后面。
 */
export function trialNote(id: string, used: boolean, saved = false): string {
  if (REDO_TOOLS.has(id)) return `每天免费，当天随便${id === 'riqi' || id === 'shendan' ? '换日期' : '改'}。`;
  const left = toolLeft(id);
  if (!CALENDAR_ONLY && id === 'jiemeng') return used ? `今天 ${DAILY_COUNT[id]} 个梦都解过了，明天再来。开通会员随时能用。` : `${left ? `今天还能再解 ${left} 个梦` : `每天免费解 ${DAILY_COUNT[id]} 个梦`}，没对上的不算。`;
  if (DAILY_TOOLS.has(id)) return used ? '今天免费的一次用过了，明天再来。开通会员随时能用。' : `每天免费 ${DAILY_COUNT[id]} 次，算出结果才算用掉。`;
  if (used) return `免费 1 次已用完${saved ? '，上面是最后那次的结果' : ''}。开通会员不限次数。`;
  if (left) return '今天随便改，之后再算要开通会员。';
  return '免费 1 次，当天随便改，之后要开通会员。';
}
const RECENT_KEY = 'huangli.toolRecent';
/** 推算首页「刚用过」（第十轮 p22-8）：最近看过结果的几项，新的在前，只存本机。 */
export function recentTools(): string[] {
  try {
    const l = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function noteRecent(id: string) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...recentTools().filter((x) => x !== id)].slice(0, 8))); } catch { /* 存不了就不列 */ }
}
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
  { id: 'tianwen', label: '天文历算、七政', blurb: '历法、天象、七政推步、宿曜' },
  { id: 'fengshui', label: '风水坐山', blurb: '地理、二十四山' },
  { id: 'qinxing', label: '禽星', blurb: '演禽、二十八宿值日' },
  { id: 'xiangshu', label: '相术', blurb: '面部五官、骨相、气色' },
  // 《四民月令》按月安排农事家事，原归「民俗·解梦」不对（第二轮试用 n4）
  // 《地母经》是按年看年景收成的经卷，不是梦书，从「民俗·解梦」挪到这里（第三轮 n1）
  { id: 'suishi', label: '岁时、年景', blurb: '按月令安排农事家事，按年看年景收成' },
  { id: 'minsu', label: CALENDAR_ONLY ? '民俗' : '民俗、解梦', blurb: CALENDAR_ONLY ? '写黄粱一梦的《枕中记》' : '历代梦书，和写梦的《枕中记》' },
  { id: 'qiming', label: '起名', blurb: '五格、八十一数、起名用字与规范读音' },
  { id: 'daojiao', label: '道教科仪', blurb: '斋醮程序、章表、坛场与日时禁忌' },
  { id: 'yunqi', label: '运气、医时', blurb: '五运六气、时日宜忌', health: true },
  { id: 'riben', label: '日本历注', blurb: '日本阴阳道的方位神与逐月吉凶' },
];

export const CULTURE_LINE = '仅作文化参考';
export const HEALTH_LINE = '不作医疗建议';

export interface DianjiDoc { path: string; title: string }
/** id 只用于地址，不显示；书名、摘要、目录都已清理。 */
/** 书单上的一句简介（四十个字上下，手机上两三行）：收在一句的句号，或中间的顿号、逗号；一长串没列完的补「等」。全文在书页「讲什么」。 */
export function aboutShort(about: string): string {
  const s = about.replace(/（[^（）]{13,}）/g, ''), one = s.split('。')[0];
  if (one.length <= 42) return `${one}。`;
  let cut = 0, deep = 0;
  for (let k = 0; k < 42; k++) { if ('（「《'.includes(one[k])) deep++; else if ('）」》'.includes(one[k])) deep--; else if (!deep && '，、；'.includes(one[k])) cut = k; }
  return cut > 8 ? `${one.slice(0, cut)}${one[cut] === '、' ? '等' : ''}。` : `${one}。`;
}
export interface DianjiBook { id: string; title: string; field: string; author: string; era: string; edition?: string; about: string; method: string; toc: string[]; docs: DianjiDoc[] }
export interface DianjiIndex { fields: { id: string; books: DianjiBook[] }[]; docCount: number }
/** table：命中的是表格的一行（界面把同一张表的几行收成一行摘要）。 */
export interface DianjiHit { path: string; title: string; book: string; line: number; heading: string; text: string; table?: boolean }
/** 检索一页的处数；按书、按门类筛选时 total 为筛选后的处数，books 为不筛选时每本书的处数（给筛选框用）。 */
export const SEARCH_PAGE = 20; // 第五轮 J-10（k22）：每页 50 处手机上太长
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
  /** 不是会员：会员才能看的篇目里还有几处。 */
  locked?: number;
}
/** 书目里去掉这几部：客户端的书单、服务器的检索共用。 */
export const withoutBooks = <T extends DianjiIndex>(index: T, no: readonly string[]): T => (no.length ? { ...index, fields: index.fields.map((f) => ({ ...f, books: f.books.filter((b) => !no.includes(b.id)) })).filter((f) => f.books.length) } : index);
export interface DianjiFile { path: string; text: string }

/** 收了原书字句的几部（第十轮 p26-1；余项逐部清点，补素问、宿曜经、四民月令、地母经、武经总要）：其余只有白话讲解和要点。值是说给读者的一句，写明在哪里看。 */
export const ORIGINAL_BOOKS: Record<string, string> = {
  B102: '三十四卷逐卷录了原文（繁体）。',
  B097: '梦句原文逐句列在「全部表格」里。',
  B101: '卷一的梦句原文列在「原书要义」里。',
  B068: '全篇四十四句原文在「原书要义」里。',
  B064: '六十年的诗和卜辞全文，在「六十甲子年歌」里。',
  B020: '逐月的原句列在「原书要义」里（繁体）。',
  B051: '各卷逐条白话，后面附原句（繁体）。',
  B056: '各宿宜忌的原句列在「全部表格」里（繁体）。',
  B099: '残卷正文照录在「出军择日」那一篇（繁体）。',
};
/** 只有白话的书，进门头一眼就说明白（p26-1）；用的哪个本子写在下面「版本」。 */
export const WHITE_ONLY = '这里只收白话讲解和要点，不收全书原文。';

/** 书的通称 → 典籍里那一本（第十轮 p26-6：选日子「每部书怎么说」的书名要能点进典籍）；没收的给 null。 */
const BOOK_NAMES = ([
  [/玉匣/, 'B018'], [/协纪/, 'B007'], [/诹吉/, 'B066'], [/鳌头/, 'B013'], [/臞仙|肘后/, 'B079'], [/董公/, 'B015'],
  [/历学会通|^《?选择》?$/, 'B085'], [/造命宗镜|^《?宗镜/, 'B089'] /* 《选择宗镜》是《协纪》所录的另一本 */, [/永吉|崇正辟谬/, 'B078'], [/选择求真/, 'B014'], [/象吉/, 'B011'], [/永宁/, 'B012'],
  [/[剋克]择讲义/, 'B050'], [/星历考原/, 'B008'], [/千金歌/, 'B068'], [/宿曜/, 'B056'], [/禽星易见/, 'B043'], [/地母/, 'B064'], [/千金方|千金要方/, 'B052'],
  // 推算各项的出处行（书名点开就是那本）
  [/梦林玄解/, 'B102'], [/周公解梦/, 'B097'], [/解梦大全/, 'B086'], [/八字合婚/, 'B080'], [/铅弹子/, 'B091'], [/罗经解定/, 'B090'], [/地理正宗/, 'B049'], [/四民月令/, 'B020'], [/素问/, 'B051'], [/天文训/, 'B026'], [/开元占经/, 'B031'],
  [/道门定制/, 'B055'], [/中华择吉/, 'B081'], [/择吉通书/, 'B084'], [/五行起名详解/, 'B092'], [/姓名判断术批判/, 'B093'], [/宝宝起名实用宝典/, 'B094'], [/易经与起名/, 'B095'], [/起名指南/, 'B096'],
] as [RegExp, string][]).filter(([, id]) => !HIDDEN_BOOKS.includes(id));
/**
 * 每部书讲这件事的那一节（白话讲解里的标题原文；tests/round10b-D.test.ts 核对都在）。第十轮 p26-6：书名点进去直接到讲它的地方。
 * 逐日的书（《协纪》《诹吉》《臞仙》《选择》）各事都在同一节；《董公》按月。
 */
const SAID_IN: Record<string, string> = {
  B007: '卷十一：用事——每件事看哪些神', B066: '六十甲子日总览：各月宜事', B079: '下卷 · 神机鬼藏章：逐月吉凶日', B085: '卷五　薛凤祚《历学会通·中法选择》',
};
const DONG_MONTH = ['十一月（子月', '十二月（丑月', '正月（寅月', '二月（卯月', '三月（辰月', '四月（巳月', '五月（午月', '六月（未月', '七月（申月', '八月（酉月', '九月（戌月', '十月（亥月'];
const DONG_JIE = ['大雪、冬至', '小寒、大寒', '立春、雨水', '惊蛰、春分', '清明、谷雨', '立夏、小满', '芒种、夏至', '小暑、大暑', '立秋、处暑', '白露、秋分', '寒露、霜降', '立冬、小雪'];
/** [《玉匣记》的节, 《鳌头》的节, 这些事]；没列到的事落到《玉匣记》「用事吉日总表」、《鳌头》「十二月逐日宜忌」。 */
const EVENT_IN: [string, string, string][] = [
  ['十五、婚嫁', '婚嫁合婚', 'jiaqu'],
  ['纳婿定亲与周堂', '婚嫁合婚', 'dinghun yangzi'],
  ['十二、出行', '出行与行船', 'chuxing xingfan'],
  ['商贸与财物', '出行与行船', 'xingchuan'],
  ['造船', '出行与行船', 'zaochuan'],
  ['仕进与学业', '开张交易、学业官事与出兵', 'shangren ruxue kaoshi xueyi shoufeng shangshu susong'],
  ['商贸与财物', '开张交易、学业官事与出兵', 'kaiye qiyue shoucai jiechu maifang'],
  ['商贸与财物', '农桑织染、酿造渔猎与六畜', 'rucang'],
  ['居家与器用', '起屋全程：从动土到入宅', 'banjia chuhuo'],
  ['居家与器用', '门、灶、仓、井、厕与宅经杂说', 'xiuchu anzao jizao chuanjing kaigou zuoce'],
  ['房屋营造', '起屋全程：从动土到入宅', 'dongtu zhuangxiu xiuzao shangliang gaiwu pingji jiama dingsang shuzhu xietu zhuqiang chaiwu nibi xiufang'],
  ['房屋营造', '门、灶、仓、井、厕与宅经杂说', 'cangku'],
  ['居家与器用', '农桑织染、酿造渔猎与六畜', 'caiyi ranbu anchuang zaochuang'],
  ['居家与器用', '门、灶、仓、井、厕与宅经杂说', 'andui anji xiezhen caihua'],
  ['房屋营造', '官署寺庙、桥梁塑像、祭祀斋醮与医药', 'xiuqiao'],
  ['家庭礼俗', '婚嫁合婚', 'guanji'],
  ['家庭礼俗', '小儿诸事与关煞', 'titou titai duanru chuaner zuolan'],
  ['医药', '官署寺庙、桥梁塑像、祭祀斋醮与医药', 'qiuyi'],
  ['三、祈福还愿日期（许真君日期）', '官署寺庙、桥梁塑像、祭祀斋醮与医药', 'qifu jisi'],
  ['四、法师选择记（设斋还愿日）', '官署寺庙、桥梁塑像、祭祀斋醮与医药', 'shezhai'],
  ['雕塑神像与开光', '官署寺庙、桥梁塑像、祭祀斋醮与医药', 'suxiang kaiguang'],
  ['农事', '农桑织染、酿造渔猎与六畜', 'zaizhong jingu xiayang zaihe gehe yangcan gemi diaoyu famu kaitang zaihua'],
  ['畜牧', '农桑织染、酿造渔猎与六畜', 'maima maoniu majiu niulan maizhu zhujuan maiqin qinshe baochu namao naquan'],
  ['酿造', '农桑织染、酿造渔猎与六畜', 'zaojiu hejiang'],
  ['斩草破土（逐月）', '生坟寿木与丧葬', 'pochou'],
  ['十四、丧葬', '生坟寿木与丧葬', 'anzang rulian chubin chengfu chuling anling libei shigu fuzang gaizang shoumu shengji'],
];
const JIANGYI_IN: [string, string][] = [
  ['第三期之三：嫁娶忌例九表与真夫星天嗣', 'jiaqu'],
  ['第一期之七：婚姻六礼与乾坤二造忌例', 'dinghun'],
  ['第一期之十：裁衣合帐、冠笄、整容剃头', 'caiyi guanji titou titai caishouyi'],
  ['第一期之十一：安床', 'anchuang zaochuang'],
  ['第六期：竖造宅舍各事', 'dongtu zhuangxiu xiuzao shangliang gaiwu pingji jiama dingsang shuzhu banjia chuhuo chaiwu xiufang'],
  ['第七期：安门、作灶、穿井、开市等', 'anmen anzao xiuchu chuanjing kaiye qiyue'],
  ['第八期：安葬全章', 'anzang pochou gaizang fuzang'],
  ['第九期：寿木、生坟与六壬演禽', 'shoumu shengji'],
];
/** 单搜一部书的俗称、简称（董公选日、协纪、鳌头通书），是哪一部；不是书名的给空。 */
export const bookIdOf = (q: string): string => (/^[^《》\s]{2,9}$/.test(q) && !/[吗呢？?]|怎么|什么|在哪/.test(q) && BOOK_NAMES.find(([re]) => re.test(q))?.[1]) || '';
/** ev、monthZhi 给了就落到讲这件事（《董公》讲这个月）的那一节，没给到封面。 */
export const bookHref = (name: string, ev?: string, monthZhi?: string): string | null => {
  const id = BOOK_NAMES.find(([re]) => re.test(name))?.[1];
  if (!id) return null;
  const has = (evs: string) => !!ev && evs.split(' ').includes(ev);
  const at = EVENT_IN.find(([, , evs]) => has(evs));
  const m = monthZhi ? '子丑寅卯辰巳午未申酉戌亥'.indexOf(monthZhi) : -1;
  const s = id === 'B018' ? ev && (at?.[0] ?? '十三、用事吉日总表') : id === 'B013' ? ev && (at?.[1] ?? '十二月逐日宜忌') : id === 'B015' ? m >= 0 && `${DONG_MONTH[m]}：${DONG_JIE[m]}）` : id === 'B050' ? JIANGYI_IN.find(([, evs]) => has(evs))?.[0] : ev && SAID_IN[id];
  return goBook(id, s || '');
};
const goBook = (id: string, s: string, h = '') => `#/dianji/book?b=${id}${s ? `&d=${encodeURIComponent(`dianji/${id}.md`)}&s=${encodeURIComponent(s)}${h && `&h=${encodeURIComponent(h)}`}` : ''}`;
/** 「为什么」「出处」里引到书的那一句，落到书里讲它的那一节：[书, 那一句里有这几个字, 节名]（r26h；标题都在，tests/round40-1 核对）。 */
export const SAY_IN: [string, RegExp, string][] = [
  ['B007', /四离|四绝|月忌|河图/, '上朔、反支、四离四绝、月忌'],
  ['B007', /算法|辨伪/, '种种伪日'],
  ['B007', /卷七/, '卷七：义例五——黄道黑道与择时诸神'],
  ['B007', /最末一等/, '宜忌等第：吉凶相抵时怎样裁决'],
  ['B007', /纳音/, '纳音'],
  ['B007', /宜「|月表/, '卷二十至三十一：月表——每月六十日的现成答案'],
  ['B007', /[建除满平定执破危成收开闭]日/, '十二神各管什么'],
  ['B007', /换月|照节气分/, '几个必须先懂的词'],
  ['B008', /俗忌/, '节令与月相'],
  ['B008', /太阳走到/, '天地、历法'],
  ['B056', /位，/, '第三步：看今天落在哪一位'],
  ['B056', /宿当值/, '各宿当值日宜做什么、忌做什么'],
  ['B056', /宜「|忌「|说「/, '各曜当值日的宜忌'],
];
/** 那一行认得出的字：星期几、哪一宿、哪一位、哪个月哪一日，再加引的原话；停到同时写着它们的那一行（inSection；r26i-1）。 */
const lineWords = (name: string, near: string): string => [`${/卷[上下]/.exec(near.split(name)[1] ?? '')?.[0] ?? ''}${/星期[日一二三四五六]|.宿当值|「.」位/.exec(near)?.[0] ?? ''}`, ...(/([子-龥])月([子-龥]{2})日宜「/.exec(near)?.slice(1).map((x, i) => (i ? x : `${x}月`)) ?? []), ...(near.split(name)[1]?.match(/「[^「」]+」/g) ?? []).map((x) => x.slice(1, -1).split('、')[0]).filter((x) => x.length > 1).slice(0, 1)].filter(Boolean).join(' ');
export const sayHref = (name: string, near: string): string | null => {
  const id = BOOK_NAMES.find(([re]) => re.test(name))?.[1];
  return id ? goBook(id, SAY_IN.find(([b, re]) => b === id && re.test(near))?.[2] ?? '', lineWords(name, near)) : null;
};
/** 这一节里写着这几个字的那一行（1 起）：同时有的最好，没有就找写着最后那个的；都没有给空，停在节头。 */
export function inSection(text: string, head: string, terms: string[]): number | null {
  const L = text.split('\n'), at = L.findIndex((l) => /^#/.test(l) && l.replace(/^#+\s*/, '').trim() === head);
  if (at < 0 || !terms.length) return null;
  const n = L.findIndex((l, i) => i > at && /^#/.test(l)), end = n < 0 ? L.length : n;
  const find = (ok: (l: string) => boolean) => L.findIndex((l, i) => i > at && i < end && ok(l)) + 1;
  return find((l) => terms.every((t) => l.includes(t))) || find((l) => l.includes(terms.at(-1)!)) || null;
}

/** 白话 → 古书常用的说法（检索框下提示，可一键改搜）。 */
export const SEARCH_HINTS: Record<string, string[]> = {
  // 第十一轮 N31-1：查梦见前任的，古书只写「夫妻」「妻」
  前男友: ['夫妻'],
  前女友: ['夫妻'],
  前任: ['夫妻'],
  旧情人: ['夫妻'],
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
  // 第三轮试用：粤语、现代说法、英文（u4、y1、y2、y3、y4、m5）
  搬屋: ['入宅', '移徙'],
  入伙: ['入宅'],
  考试: ['应试', '赴举'],
  面试: ['上官赴任', '应试'],
  求职: ['上官赴任'],
  上班: ['上官赴任'],
  婚纱: ['裁衣', '嫁娶'],
  摆酒: ['嫁娶', '会亲友'],
  提车: ['交易', '纳财'],
  买车: ['交易', '纳财'],
  买房: ['交易', '入宅'],
  // fix16 E-05：古书多写「作旬」「作七」「作功德」
  做旬: ['作旬'],
  做功德: ['作功德'],
  // 第八轮 U13（k23-R14、z13-T9、x17-K1；D-0035 F44）：做七古书写作七；掉牙即齿落；丧葬说法给古书的写法
  做七: ['作七'],
  掉牙: ['齿落', '牙落'],
  暂厝: ['攒', '停柩'],
  停棺: ['停柩', '攒'],
  入殓: ['大殓', '入棺'],
  出殡: ['发引', '出柩'],
  戴孝: ['成服'],
  wedding: ['嫁娶'],
  marriage: ['嫁娶'],
  moving: ['入宅', '移徙'],
  funeral: ['安葬'],
  business: ['开市'],
};
/** 检索词旁的一句说明（第三轮 n5：通胜是什么）。 */
export const SEARCH_NOTES: Record<string, string> = {
  通胜: '通胜即通书，粤人避「输」字，把「通书」叫作「通胜」。',
  通勝: '通胜即通书，粤人避「输」字，把「通书」叫作「通胜」。',
  // 第五轮 J-19：App 在正月初三提醒「赤狗日」，收录的书里查不到，说清是民间习俗
  赤狗: '正月初三「赤狗日」是台湾、闽南一带的民间习俗（这天不拜年访客、不办喜事），收录的古书里没有这个说法；这里只作提醒，不改日子的等级。',
  // 第七轮 x18：三娘煞也是民间俗忌，不要拆成「三娘」去配不相干的句子
  三娘煞: '「三娘煞」（农历每月初三、初七、十三、十八、廿二、廿七）是闽南、台湾一带的民间婚嫁俗忌，收录的古书里没有这个说法；这里挑日子不按它算（等级、先后都不变），选纳采、嫁娶的日子碰上这几天会提醒一句，讲究的人家自己避开。',
};
/** 查梦的查不到时给的：梦里常见的几样，[按钮上的字, 搜的词]（书里写「死人」）。 */
export const DREAM_TERMS = [['水', '水'], ['蛇', '蛇'], ['牙齿', '牙齿'], ['考试', '考试'], ['过世的人', '死人']];
/** 检索 0 处又没有改搜建议时，列出古书里最常见的用事名（点一下改搜）。 */
export const COMMON_TERMS = ['嫁娶', '入宅', '移徙', '开市', '动土', '安葬', '出行', '纳采', '上官赴任', '应试'];
export const searchHints = (q: string) => Object.entries(SEARCH_HINTS).filter(([w]) => q.toLowerCase().includes(w)).map(([word, alts]) => ({ word, alts }));
/**
 * 0 处时改搜建议前的一句（第六轮 J-03 y3：「入宅 先后」建议「先后」「入宅」，连着读像「先后入宅」，以为在推荐自己）：
 * 建议都是原来那几个字拆开的，就直说「分开搜」。
 */
export function suggestLead(terms: string[], suggest: string[]): string {
  const joined = terms.join('');
  const split = suggest.length > 0 && suggest.every((s) => s.split(' ').every((p) => joined.includes(p)));
  if (!split) return '换成下面的说法查得到：';
  // 上一行已说「没找到」，这里只说怎么换，不再说一遍没有
  return terms.length > 1 ? '分开搜各有结果：' : suggest.length > 1 ? '连着写的没有，拆开搜各有结果：' : '短一点的查得到：';
}
export const searchNotes = (q: string) => [...new Set(Object.entries(SEARCH_NOTES).filter(([w]) => q.includes(w)).map(([, n]) => n))];

/**
 * 书目首页的导读：按要办的事，各挑 2–3 篇先读。都链接到该书第一篇（白话讲解，免费试读）里的某一节。
 * section 为白话讲解里的标题原文（## 或 ###），tests/knowledge.test.ts 核对它们都在。
 * 选篇理由：都是白话、篇幅短、和这件事直接相关；同一件事尽量一本当代讲解 + 一两本老通书。
 */
/** doc：不在这本书的第一篇时，篇名后缀（如「-表」＝dianji/B085-表.md）。 */
export interface DianjiGuidePick { book: string; section: string; why: string; doc?: string }
export const DIANJI_GUIDES: { id: string; label: string; picks: DianjiGuidePick[] }[] = [
  // 第三十批：手机上排成一行左右滑，随手看的小事（出门、考试、做梦）排到起名、丧葬前面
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
  // 第四轮 J-06（k22）：出门远行、买车
  {
    id: 'chuxing',
    label: '出门远行',
    picks: [
      { book: 'B018', section: '十二、出行', why: '老黄历里出门、远行挑什么日子，哪些日子不宜动身' },
      { book: 'B007', section: '卷六：义例四——三合系月神与往亡、归忌等', why: '「往亡」「归忌」是什么：黄历上说不宜出行、不宜回家的日子从哪来' },
      { book: 'B011', section: '出行与经商', why: '出行、行船、经商的逐月吉日，喜神方位一类讲究' },
    ],
  },
  // 第三轮试用：考试求职（y4）、宝宝孕产（n2、m3、y3）、年轻人爱看的题材（y1）,
  {
    id: 'kaoshi',
    label: '考试求职',
    picks: [
      { book: 'B011', section: '应试赴举', why: '老通书里赴考挑什么日子，今天考试、面试可作参考' },
      { book: 'B011', section: '上官赴任', why: '上任、入职挑日子的老讲究' },
      { book: 'B018', section: '仕进与学业', why: '老黄历里读书、求官的宜忌' },
    ],
  },
  // 第十一轮 N31-2：查梦的找不到从哪本看起（App 首版不放，和解梦工具同一条取舍）
  ...(CALENDAR_ONLY ? [] : [{
    id: 'meng',
    label: '做了个梦',
    picks: [
      { book: 'B097', section: '怎么读', why: '人人听过的那本：先找梦里的东西，再看后半句说什么' },
      { book: 'B097', section: '十四、夫妻产孕交懽（24 句）', why: '梦见另一半、分开、怀孕' },
      { book: 'B102', section: '三、这个梦准不准：书里怎么分', why: '哪些梦书上说不用当真' },
    ],
  }]),
  {
    id: 'qiming',
    label: '起名',
    picks: [
      { book: 'B096', section: '读音', why: '名字顺不顺口、声调怎么配，最实在的讲究' },
      { book: 'B096', section: '重名问题', why: '为什么要避开重名、怎样避' },
      { book: 'B093', section: '姓名判断术从哪里来（第三章）', why: '五格算名从日本传来，读了心里有数' },
    ],
  },
  {
    id: 'baobao',
    label: '宝宝孕产',
    picks: [
      { book: 'B050', section: '胎神', why: '胎神每月在哪，怀孕时家里动土、搬东西的老讲究' },
      { book: 'B052', section: '二、逐月养胎', why: '孙思邈讲怀孕每个月怎样调养（文化参考，不作医疗建议）' },
      { book: 'B013', section: '小儿诸事与关煞', why: '小儿剃头、断乳、穿耳挑日子，和旧时说的小儿关煞' },
      // D-0022 第 39 点（J-18）：《选择》「满月即剃」
      { book: 'B085', doc: '-表', section: '择日断例·胎养类', why: '剃胎头「满月即剃」：满月那天剃，碰上丁日或破败恶星就前后挪一天' },
    ],
  },
  // 第五轮 J-09（w6）：有结婚、搬家、开业，也要有丧葬
  {
    id: 'sangzang',
    label: '丧葬',
    picks: [
      { book: 'B081', section: '第七章 丧葬择吉', why: '当代人写的白话：传统丧礼的次序、安葬怎么挑日子' },
      { book: 'B018', section: '十四、丧葬', why: '民间最熟的老黄历，斩草破土、安葬的逐月吉日' },
      { book: 'B011', section: '寿木与丧葬', why: '老通书从合寿木、开生坟讲到安葬、改墓' },
    ],
  },
  {
    id: 'nianqing',
    label: '阴阳师、面相、桃花',
    picks: [
      { book: 'B072', section: '这部书是什么', why: '题安倍晴明的日本阴阳道历注，阴阳师故事里的那一套' },
      { book: 'B082', section: '卷上二：陈抟先生风鉴——形神气色的总纲', why: '古人看面相先看什么：形、神、气、色' },
      { book: 'B080', section: '桃花', why: '命里的桃花怎么看，墙内墙外各指什么' },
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
      const d = p.doc ? b?.docs.find((x) => x.path === `dianji/${p.book}${p.doc}.md`)?.path : b?.docs[0]?.path;
      return b && d ? [{ ...p, title: b.title, href: `#/dianji/book?b=${b.id}&d=${encodeURIComponent(d)}&s=${encodeURIComponent(p.section)}` }] : [];
    }),
  })).filter((g) => g.picks.length);
}
