/**
 * 按事看吉日专题页（官网 wengualabs.com/huangli/zeri/…，2026-12-14 创始人「开始好好做」：搜索来的人先看到干货）。
 * 只给免费那一层：每月最好的一天、好日子几天、最近的周末好日子、今天宜不宜——与 App 免费预告同一个函数（teaserOf、oftenOf），
 * 规则一改这里跟着变；理由、出处、其余候选与推荐时辰留给会员（照现行免费规则，创始人可再定放多少）。
 * 按北京时间、不看「我家」；页面上不出现规则集名称、版本号等内部字样（CLAUDE.md 第四节）。
 * 繁体：同一页 ?lang=zh-Hant，整页逐字转（toFanFor，App 繁体同一份字表），两版互标 hreflang。
 */
import { lateSay } from '../src/domain/rank';
import { publishedHoliday } from '../src/domain/holidayTables';
import { BOOKS_N, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, PICK_COUNT, URGENT_SANG, compareZonghe, isGood, noHourDay, showLabel, sujiNames, tierOf, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { HOME_WORK, yearEnd } from '../src/domain/nearBest';
import { toFanFor } from '../src/domain/fanti';
import { Lunar, Solar } from 'lunar-javascript';
import { eventMonth, oftenOf, qingOther, teaserOf, siteSkip } from './almanac';
import { dayFacts } from './yuxiaji';
import { PRICE_SHORT } from '../src/domain/products';
import { ALIAS, EN, EVENT_TERMS } from '../src/domain/eventSearch';
import { ONLY_WORK, rowCard } from '../src/domain/pickCard';
import { ZANG_EV, goAnyway } from '../src/domain/calendarShare';
import { houseHour } from './shichen';
import { cardPath } from './shareCard';
import { crisisText } from '../src/domain/helpText';
import { HELP_ZONES } from '../src/domain/helpTel';
import { MONTH_TOPICS, chongCard, workday, LOOK, nightSay, tuWangOf, SEASON, SLOW_ANSWER, goneSay, overHour, swap, TOP_EVENTS, WORK_FIRST, afterYear, dayCard, dayRow, jizaoCard, chuxiCard, qingCard, qingRow, graveSay, shopSay, offWork, judged, lateOf, leadOf, monthOnly, office, monthPage, monthWindow, nearestGood, officeFirst, overSay, seasonPage, soonDay, lateJie, soonSay, marksOf, suiPoOf, taiBed, chiKou, chiKouSay, fuDuan, weddingPage, xiaonianOf, zhengSay, banSay, yearCard, yearShown, monthTo, plus, type MonthTopic, type SeasonId, type WedYear } from './zeriMonth';

const SITE = 'https://wengualabs.com';
export const BASE = '/huangli/zeri';
export const APP = '/huangli/app/';
const SHOWN = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
const KID = new Set<EventId>(['manyue', 'bairi', 'titai', 'duanru', 'zuolan']);
/** 家有孕妇的最常问能不能（第二十七轮盲审 i25）。 */
const PREG = (x: string, y = '') => `家有孕妇的也能${x}；<a href="${APP}#/today?jia=1&yun=1"><span class="nw">勾上「家有孕妇」，</span>每天看胎神在哪</a>${y}。`;
/** 题头接一句：哪些情形也看这件事、哪天不用另挑（第十四轮盲审）。 */
const AIM: Partial<Record<EventId, string>> = {
  qiyue: `买房、劳动合同、三方协议也看这里；对方定了日子、有截止期的，照常签。过户、交钥匙看<a href="${'/huangli/zeri'}/maifang">买房置产</a>。`,
  anchuang: '婚房的床，先定婚期，再在婚礼前挑一天；冲到新郎、新娘生肖的，换一天。孩子换床、分房睡，摆婴儿床，也看这一页，看孩子的出生年，冲到孩子的换一天。',
  banjia: '租的房子、旧房重装后搬回去、新店头一次拜神入伙，也看这一页；日子已经定了的照常搬，挑个好钟点进门。',
  zhuangxiu: '这里看的是开工那一天；装修店铺的，下面说的「当家人」就是店主。',
  xingfan: `摆摊、进货、跑客户，为做买卖出门的看这件；平常出远门看<a href="${BASE}/chuxing">出行远行</a>。`,
  cangku: `新仓库启用，看<a href="${BASE}/kaiye">开业开张</a>。`,
  pingji: `头一次往下挖的，看<a href="${BASE}/dongtu">破土动工</a>。`,
  titai: '家里习惯满月当天剃的，照剃就好；想另挑的，看下面哪天好。宝宝头皮有湿疹、破损的，先问医生。',
  chuaner: '宝宝太小、皮肤有湿疹的，先问医生。',
  anzang: `殡仪馆、墓园已经定了日子的，照定的办；骨灰可以先寄存，再挑日子。`,
  chubin: '殡仪馆已经定了日子的，照定的办。',
  chuling: '也叫除孝、脱孝。刚办丧事的，先算好满七、百日是哪天；已经到日子的，看下面。',
  shangliang: '祠堂、公厅上梁也看这一页。',
  xiuzao: `头一锹下土看<a href="${BASE}/dongtu">破土动工</a>；打好地基，开始砌墙、立柱那天，看这一页。祠堂、公厅也一样看。`,
  zhuqiang: `盖新房砌头一块砖，看<a href="${BASE}/xiuzao">修造起房</a>；这里看的是院墙、围墙，和旧墙拆补。`,
  shuzhu: `盖新房立头一根柱子，看<a href="${BASE}/xiuzao">修造起房</a>；这里看的是单独立柱子。`,
  qifu: '谢神、酬神也看这一页。',
  qiusi: '身体上的事先问医生。',
  duanru: '什么时候断，先听医生的；定了要断，再看哪天好。',
  chuhuo: '安好以后平常拜，看<a href="' + BASE + '/jisi">祭祀拜神</a>。',
  zaihua: `只是种下去、移栽、给盆花换盆的，看<a href="${BASE}/zaizhong">栽种</a>。`,
  pochou: `用现成墓穴、骨灰格位的，不用破土，也就不用挑；自家开坟的，要在<a href="${BASE}/anzang">下葬</a>以前挑好。`,
  yanke: '习惯生日当天办的照办，不用另挑。',
  manyue: '满月从出生那天起算满三十天（1月1日生的，1月30日满月），当天在家过，照过就好；要摆酒，或者想往后挪几天的，看下面哪天好。',
  bairi: '百日是从出生那天算起的第一百天（1月1日生的，4月10日百日）；当天在家过，照过就好；要摆酒，或者想挪几天的，看下面哪天好。',
};
/** 往后头一个二月二是公历哪天。 */
const er2 = (today: string) => { const y = Number(today.slice(0, 4)), at = (n: number) => { const d = Lunar.fromYmd(n, 2, 2).getSolar(); return d.toYmd(); }, d = at(y) >= today ? at(y) : at(y + 1); return `${d.slice(0, 4)}年${md(d)}`; };
/** 每月初一、十五是哪天：来看拜神的多半想知道这个（第十四轮盲审）。 */
const moonSay = (today: string) => {
  const ds = Array.from({ length: 32 }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10)).map((d) => [d, dayFacts(d).lunarLabel.slice(-2)] as const).filter(([, l]) => l === '初一' || l === '十五').slice(0, 2);
  return `下一个${ds.map(([d, l]) => `${l}是${md(d)}（${wk(d)}）`).join('，')}。公司、店家初二、十六做牙的，最近是${Array.from({ length: 32 }, (_, i) => plus(today, i)).flatMap((d) => { const l = dayFacts(d).lunarLabel; return /(初二|十六)$/.test(l) ? [`${md(d)}${l === '腊月十六' ? '（尾牙）' : l === '二月初二' ? '（头牙）' : ''}`] : []; }).slice(0, 2).join('和')}，可以设前一晚提醒。${((d) => (d ? `除夕是${md(d)}（${wk(d)}）。` : ''))(Array.from({ length: 60 }, (_, i) => plus(today, i)).find((x) => folkDay(x) === '除夕'))}${zhongDong(today).replace(/^，(中元[^，]*)，.*$/, '$1，祭祖照那天办。')}`;
};
/** 入宅、安神位常连着办：两页互相指过去，再给一天两件都用得上的（第十八轮盲审 z08）。等级各照各的，不另算。 */
const altarSay = (ev: EventId, today: string): string => {
  if (ev !== 'banjia' && ev !== 'chuhuo') return '';
  const o: EventId = ev === 'banjia' ? 'chuhuo' : 'banjia', ok = (d: ReturnType<typeof judged>) => isGood(d) && !noHourDay(d), ms = [today.slice(0, 7)]; while (ms.length < 6) ms.push(nextMonth(ms[ms.length - 1]));
  const both = ms.flatMap((m) => { const b = eventMonth(m, 'chuhuo').days; return eventMonth(m, 'banjia').days.map((a, i) => [a, b[i]] as const); }).filter(([a, b]) => a.date >= today && ok(a) && ok(b) && !yearEnd('', a.date)), d = both.find(([a, b]) => /吉/.test(tierOf(a) + tierOf(b))) ?? both[0];
  const see = `<a class="nw" href="${BASE}/${o}">${labelOf(o)}</a>`, same = d ? `${md(d[0].date)}（${wk(d[0].date)}，搬家${tierOf(d[0])}、安神位${tierOf(d[1])}）` : '';
  return ev === 'banjia' ? `家里供神的，也要挑日子安神位，见${see}${same ? `；两件想同一天办，可以看${same}` : ''}。` : `${same ? `想跟搬家同一天办的，可以看${same}；别的` : ''}搬家日子见${see}。`;
};
/** 盖房、修房请人来做的几件（冲不冲看当家人的）。 */
const BUILD = new Set<EventId>(['dongtu', 'xiuzao', 'shangliang', 'gaiwu', 'pingji', 'zhuqiang', 'jiama', 'dingsang', 'shuzhu', 'kaigou', 'chuanjing']);
/** 出差跑客户的，外出经商、出行两件都看：给一天两件都合适的（第二十九轮盲审 k23：两页各说各的，定不下来）。 */
const tripSay = (today: string): string => {
  const ok = (ev: EventId, m: string) => eventMonth(m, ev).days.filter((d) => d.date >= today && /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d) && !yearEnd('', d.date));
  for (const m of monthWindow(today).slice(0, 6)) { const go = new Map(ok('chuxing', m).map((d) => [d.date, d])), d = ok('xingfan', m).find((x) => go.has(x.date)); if (d) return `想两样都合适的，最近是${md(d.date)}（${[wk(d.date), `外出经商${tierOf(d)}`, `出行${tierOf(go.get(d.date)!)}`].join('，')}）。`; }
  return '';
};
/** 摆酒要提前请人：头一天离得近的，给十天以后头一个好日子（第二十七轮盲审 i20）。 */
const askEarly = (ev: EventId, today: string): string => {
  const at = plus(today, 10), ds = [today, nextMonth(today.slice(0, 7)), nextMonth(nextMonth(today.slice(0, 7)))].flatMap((m) => eventMonth(m.slice(0, 7), ev).days).filter((d) => /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d) && !sujiNames(d.cautions).length && !yearEnd('', d.date) && !marksOf(ev, d.date).length), far = ds.filter((x) => x.date >= at), d = far.find((x) => tierOf(x) === '上吉' && x.date <= plus(at, 14)) ?? far[0];
  return d && ds.some((x) => x.date >= today && x.date < at) ? `<section class="card"><p>要提前发请帖的，看${md(d.date)}（${wk(d.date)}，${tierOf(d)}）。</p></section>` : '';
};
/** 没有按月页的，也给一张全年一览（第十四轮盲审；第二十九轮 k22、k23：封顶、打井、造仓库只列到三月，下雨、工期长的没得换）。白事就近办，只留迁坟、拾骨两件；小年祭灶一年一天。 */
const yearToo = (ev: EventId) => ev !== 'jizao' && (!ZANG_EV.has(ev) || /^(gaizang|shigu)$/.test(ev));
/** 丧葬几件不看坟的坐向的。 */
const NO_FEN = new Set<EventId>(['rulian', 'chubin', 'chengfu', 'chuling', 'saomu', 'anling', 'hulingcuo', 'rulingcuo']);
/** 会员再按谁、按什么筛：丧事看过世的人和坟，店看店主和店门，宝宝的事看宝宝。 */
/** 「为谁办」选得了孩子的几件（FOR_WHO 里去掉只给大人办的）；会员那栏说一声（第二十八轮盲审 j20）。 */
const FOR_KID = new Set<EventId>(['ruxue', 'xueyi', 'kaoshi', 'titou', 'qiuyi', 'chuaner', 'chuxing']);
export const whoSay = (ev?: EventId) => (!ev ? '家人出生年和房子朝向' : /^(jiaqu|dinghun)$/.test(ev) ? '两位新人的出生年' : ev === 'saomu' ? '家人出生年' : ZANG_EV.has(ev) ? `${/^(shoumu|shengji)$/.test(ev) /* 裁寿衣在下面 */ ? '老人的出生年' : '过世的人的出生年'}${NO_FEN.has(ev) || ev === 'shoumu' ? '' : '、坟的坐向'}` : KID.has(ev) ? '宝宝的出生年' : ev === 'caishouyi' ? '老人的出生年' : /^(kaiye|cangku)$/.test(ev) ? '你和合伙人的出生年、店面朝向' : /^(qiyue|shoucai|xingfan)$/.test(ev) ? '你的出生年' : ev === 'zhuangxiu' ? '家人的出生年' : houseHour(ev) /* 朝向只有动工修造、搬家、安床、安灶才算；看病、理发这些不写（第十六轮盲审 x30） */ ? '家人出生年和房子朝向' : '家人出生年');
const OWN_DAY: Partial<Record<EventId, string>> = { kaoshi: '能自己约日子的（驾考、机考）', qiuyi: '不急、能自己定日子的（如体检）', shangren: '上班、实习能自己定哪天去的', chuxing: '还没定哪天走的' };
/** 有一天是照习俗定的：题头先说那天照去、照办，不用挑（D-0039）；哪几天同 folkNotes（server/almanac.ts），tests/round40-7b.test.tsx 逐个核对。 */
const FOLK_DAY: Partial<Record<EventId, [string, string]>> = {
  kaiye: ['老店年后开门，照习俗正月初四到初八开就好', `几点开门，<a href="${BASE}/kaigong">看这里</a>；新店头一次开张，看下面哪天好`],
  saomu: ['清明、中元、冬至扫墓，照习俗去就好', '想另外挑日子的，看下面哪天好'],
  jisi: ['初一、十五和节令祭拜，照习俗办就好', `装修开工、开张那天顺带拜的，跟着那天走；新店装好头一次拜神入伙，看<a href="${BASE}/banjia">搬家入宅</a>。想另外挑日子的，看下面哪天好`],
  qifu: ['初一、十五上香，照习俗去就好', `专程去求福、还愿的，看下面哪天好；要摆三牲祭拜的，看<a href="${BASE}/jisi">祭祀拜神</a>，两件事同一天的等级常常不一样`],
  ruxue: ['学校定了哪天开学、报到，就哪天去', '拜师、学艺这些能自己挑的，看下面哪天好'],
  muyu: ['平常照洗，不用挑', '古人讲究沐浴也看日子，想讨个好彩头的，看下面哪天好'],
  gaizang: ['清明修坟，照习俗办就好', '迁坟，或别的时候修坟的，看下面哪天好；迁坟还要看过世的人的出生年、新坟的坐向，到黄历里填'],
  libei: ['清明立碑、修坟，照习俗办就好', '下葬当天一起立的，照安葬那天；别的时候立碑的，看下面哪天好'],
  // 《协纪》卷三十五「入殓、成服各有礼制，不问阴阳」，和选日子、丧事日课单同一句（第十三轮盲审：家属会以为要等一周才能戴孝）
  chengfu: ['照礼办，一般在第三天（过世那天算第一天），不用挑日子', '《协纪辨方书》卷三十五说入殓、成服「各有礼制，不问阴阳」。家里想另挑的，再看下面'],
  rulian: ['照礼办，家里和殡仪馆定了哪天就哪天', '《协纪辨方书》卷三十五说入殓、成服「各有礼制，不问阴阳」。家里想另挑的，再看下面'],
  // 随手的事：平常照做，不叫人为一天「凶」不敢剪头发
  titou: ['平常照剪，不用挑', '想讨个好彩头的，看下面哪天好。「正月不剃头」是民间说法，古书照样给正月排了剃头的好日子；家里讲究的，赶在年前剪，或者等二月二'],
  caiyi: ['平常做衣服照做，不用挑', '想讨个好彩头的，看下面哪天好'],
  xiezhen: ['平常照拍，不用挑', '拍婚纱照、全家福想挑个好日子的，看下面'],
  diaoyu: ['平常照去，不用挑', '想讨个好彩头的，看下面哪天好'],
  zaizhong: ['家里种花、换盆，平常照种，不用挑', '下田种庄稼、想讨个好彩头的，看下面哪天好；嫁接果木另看<a href="' + BASE + '/zaihua">栽接花果</a>'],
  zaihua: ['家里种花、换盆，平常照种，不用挑', '嫁接花木、果树想挑日子的，看下面哪天好；只是种下去的，看<a href="' + BASE + '/zaizhong">栽种</a>'],
  namao: ['说好了哪天接，照常接', '还没定、想挑个好日子的，看下面'],
  naquan: ['说好了哪天接，照常接', '还没定、想挑个好日子的，看下面'],
};
/** 随手的事：「今天」那行逢凶，接一句照常办（同上面的题头）。 */
const EASY = new Set<EventId>(['titou', 'caiyi', 'xiezhen', 'diaoyu', 'muyu', 'namao', 'naquan', 'zaizhong', 'zaihua', 'chuchong']);
/** 照礼办的两件：不当面说今天是凶。 */
const LI = new Set<EventId>(['chengfu', 'rulian']);
/** 几件常一起办的事：排成一张单（日课单）、去哪算，放在「想看得更细」前面（第十三轮盲审：装修、开店、白事、宝宝各页都找不到）。 */
const sheet = (t: string) => `${APP}#/pro?new=${t}`;
/** 单子长什么样，先看虚构的样单（第二十七轮盲审 i21）。 */
const sample = (t: string) => `${APP}#/pro?sample=${t}`;
const FIT = ['zhuangxiu', 'anmen', 'anzao', 'banjia', 'anchuang'] as EventId[];
const NAMING: [string, string] = ['给宝宝起名', `${APP}#/tuisuan/qiming`], ZUOQI: [string, string] = ['做七的日期', `${APP}#/tuisuan/zuoqi`];
const PAID = '填资料免费，挑日子、比较、定稿要会员。';
/** 《玉匣记》也讲到、却没按它算的几件，说清楚为什么（booksSay.ts YXJ_ELSE）。 */
const YXJ_ELSE_SAY: Partial<Record<EventId, string>> = {
  jisi: '《玉匣记》开头就有一篇讲哪天祭祀求福好，《协纪》说那篇荒诞，所以没拿它定等级；它说不宜的日子，会写出来',
  qifu: '《玉匣记》开头那篇，讲的就是哪天求福、还愿好，所以照它算一票；《协纪》说那篇荒诞，介意的，挑别的书也说宜的日子',
  shezhai: '《玉匣记》有两篇讲哪天设斋好，同一天常常一篇说好、一篇说不好，所以没拿它定等级；专讲设斋的那篇说不宜的，会写出来',
  zaochuang: '《玉匣记》只有一首造床忌宿歌，犯了的日子也算忌',
  yangzi: '《玉匣记》只列了招女婿定亲的日子，没拿它定等级',
  chuchong: '《玉匣记》只说伏断日宜塞鼠洞、断白蚁，没拿它定等级',
};
/** 最近的好日子还要等两周以上的：更早有「平」、又没忌讳的，给最早那天（第三十轮盲审 m16：搬家只列了今天）。 */
const flatSoon = (ev: EventId, months: string[], today: string, date: string) => (date <= plus(today, 14) ? undefined : ((d) => d && { date: d.date, tier: tierOf(d), late: soonSay(ev, d.date) })(months.flatMap((m) => eventMonth(m, ev).days).find((d) => d.date > today && d.date < date && isGood(d) && tierOf(d) === '平' && !noHourDay(d) && !sujiNames(d.cautions).length && !marksOf(ev, d.date).length && !yearEnd('', d.date) && (!WORK_FIRST.has(ev) || office(d.date)))));
const together = (ev: EventId): { h: string; p: string; links: [string, string][] } | undefined => (ev === 'xiufang' ? { h: '先看哪一方能动', p: '填上修哪一边，就告诉你今年能不能动、什么时候动。', links: [['看今年哪一方能动', `${APP}#/tuisuan/xiufang`], [labelOf('zhuangxiu'), `${BASE}/zhuangxiu`]] } : /^(jiaqu|dinghun|anchuang)$/.test(ev) ? { h: '订婚、安床、结婚，一次排好', p: `先订婚，再安床，再办婚礼，排成一张单，先后接得上，能打印、能存图。长辈已经给了日子的，也能填进去，两个日子并排比。${PAID}${ev === 'anchuang' ? `搬新家的，安床可以和入宅同一天，也可以早几天先安好${BOTH}。` : ''}${ev === 'jiaqu' ? '两天都行的，先比等级，再看冲不冲你们俩，再看接亲钟点；都一样，挑方便的。' : ''}`, links: [['排婚嫁单', sheet('marriage')], ['看婚嫁样单', sample('marriage')], [ev === 'anchuang' ? '家里给了婚期，免费查等级' : '家里给了日子，免费查等级', pickUrl(ev === 'dinghun' ? 'dinghun' : 'jiaqu')], ...(ev === 'anchuang' ? [] : [['八字合婚', `${APP}#/tuisuan/hehun`] as [string, string]]), ...(['dinghun', 'anchuang', 'jiaqu'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`]), ...(ev === 'anchuang' ? [['装修到入住的单', sheet('zhuangxiu')] as [string, string]] : [])] }
  : FIT.includes(ev) || ev === 'xiuchu' || ev === 'zuoce' ? { h: '装修到入住，五件事一次排好', p: `先开工、安门、安灶，再入宅、安床。安床可以和入宅同一天，也可以早几天先安好${BOTH}。一件件分开挑，日子容易前后颠倒；排成一张单就不会乱，能打印、能存图。${PAID}${ev === 'anzao' ? '<br>餐馆、店里砌灶：古书只讲住家的灶，冲不冲看女主人。店里的灶，把黄历里女主人那一栏空着，就按店主的出生年看。开店那张单里没有安灶，在这页挑。' : ''}`, links: [['排装修入伙单', sheet('zhuangxiu')], ['看样单', sample('zhuangxiu')], ...FIT.filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`]), ...(ev === 'zhuangxiu' || ev === 'anzao' ? [['开店的：排开店单', sheet('kaidian')] as [string, string]] : [])] }
  : ev === 'kaiye' || ev === 'qiyue' ? { h: '租铺签约、装修、拜神入伙、开张，一张单排好', p: `几件事排在一张单上，先后不会乱，能打印、能存图。新店头一次拜神入伙照「搬家入宅」看。${PAID}`, links: [['排开店单', sheet('kaidian')], ['看样单', sample('kaidian')], ...(['qiyue', 'zhuangxiu', 'kaiye'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`]), ['拜神入伙', `${BASE}/banjia`] as [string, string], ...(ev === 'kaiye' ? [[`餐馆${labelOf('anzao')}`, `${BASE}/anzao`] as [string, string]] : [])] }
  : ev === 'kaoshi' ? { h: '书桌摆哪一方', p: '老讲究看「文昌位」；填考试的人的生日（大人、孩子都行），看书桌宜放家里哪一边。想去拜文昌、孔子的，神诞那页写着是哪天。', links: [['看文昌位', `${APP}#/tuisuan/wenchang`], ['神诞是哪几天', `${APP}#/tuisuan/shendan`], [labelOf('shangren'), `${BASE}/shangren`]] }
  : ev === 'shangren' ? { h: '入职前还有面试', p: '面试、机考能自己选日子的，看考试面试哪天好。', links: [[labelOf('kaoshi'), `${BASE}/kaoshi`]] }
  : /^(dongtu|gaiwu)$/.test(ev) ? { h: '盖房子，一步挑一天', p: '先看你家坐向今年能不能动工、哪个月合适。再顺着往下挑：破土动工、修造起房、上梁、盖屋封顶、搬家入宅。建房单只排起房、上梁（合用一个日子），别的在各自的页上挑。', links: [['你家坐向今年能不能动工', `${APP}#/tuisuan/donggong`], ...(['dongtu', 'xiuzao', 'shangliang', 'gaiwu', 'banjia'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`]), ['排建房单', sheet('zaozang')]] }
  : /^(xiuzao|shangliang|shuzhu)$/.test(ev) ? { h: '起房上梁，出一张单', p: `单子上起房、上梁合用一个日子，合老式木架房立柱、上梁同一天的做法；砖混房两步隔着日子的，上梁再另挑一天。按房子的坐向和当家人的出生年（祠堂、公厅看主事的那位）挑，能打印、能存图；动土、封顶不在单子上，要另挑。单子叫「建房安葬日课」，只盖房的，安葬那一项不勾。${PAID}`, links: [['排建房单', sheet('zaozang')], ['看样单', sample('zaozang')], ['你家坐向今年能不能动工', `${APP}#/tuisuan/donggong`], ...(['dongtu', 'xiuzao', 'shangliang', 'gaiwu', 'banjia'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`])] }
  : KID.has(ev) ? { h: '宝宝的几件事', p: `满月酒、剃胎头、百日，照宝宝的生日一起排。${PAID}`, links: [['一起排成一张单', sheet('baobao')], ['看样单', sample('baobao')], NAMING, [labelOf('jiebai'), `${BASE}/jiebai`], ...(['manyue', 'titai', 'bairi'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`])] }
  : /^(gaizang|shigu)$/.test(ev) ? { h: '迁坟，先后看哪几件', p: '一般先拾骨，再下葬，最后立碑；新坟要自家开挖的，下葬以前先看斩草破土。各地做法有出入，拿不准的问家里长辈或师傅。', links: (['shigu', 'pochou', 'anzang', 'libei', 'gaizang'] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`]) }
  : ['rulian', 'chubin', 'anzang', 'pochou', 'chengfu', 'chuling', 'fuzang', 'anling', 'libei'].includes(ev) ? { h: '几件事一起排', p: `出殡当天就下葬的，要挑一个两件事都能用的日子；成服、出殡、安葬可以排在一张单上，做七的日子一起列出。${/^(anzang|pochou)$/.test(ev) ? `自家开坟的，先在${ev === 'pochou' ? '这页' : `<a href="${BASE}/pochou">斩草破土</a>那页`}挑好破土的日子，这张单不排破土。` : ''}${PAID}`, links: [['几件事一起排', sheet('sangshi')], ['看样单', sample('sangshi')], ZUOQI, ...(['chubin', 'anzang', ...(ev === 'libei' ? ['gaizang'] : [])] as EventId[]).filter((x) => x !== ev).map((x): [string, string] => [labelOf(x), `${BASE}/${x}`])] } : undefined);
/** 搬家、安床两样都能用的头两天（第二十七轮盲审 i22：两页的日子对不上，不知道能不能同一天）。 */
const bedWithMove = (today: string) => { const ok = (ev: EventId, m: string) => eventMonth(m, ev).days.filter((d) => d.date > today && /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d) && !sujiNames(d.cautions).length).map((d) => d.date), out: string[] = []; for (const m of monthWindow(today).slice(0, 5)) { if (out.length > 1) break; const b = new Set(ok('anchuang', m)); out.push(...ok('banjia', m).filter((d) => b.has(d))); } return out.slice(0, 2); };
const BOTH = '{{both}}', fillBoth = (h: string, today?: string) => h.replace(BOTH, () => { const ds = today && bedWithMove(today); return ds && ds.length ? `，两样都合适的有${ds.map((d) => `<span class="nw">${md(d)}（${wk(d)}）</span>`).join('、').replace(/<\/span>、/g, '、</span>')}` : ''; });
export const togetherCard = (ev: EventId, more: [string, string][] = [], today?: string) => fillBoth(((t) => (t ? `<section class="plain"><h2>${t.h}</h2>${more.length ? `<p>出殡、安葬都能用的几天${more.some(([l]) => !/点/.test(l)) ? '（没写钟点的，白天多数时辰都能用）' : ''}：</p>${chips(more)}${more.some(([l]) => /出殡 (\d+–\d+ 点)；安葬 \1$/.test(l)) ? '<p>两样都只有同一个时辰能用的，要在那两小时里办完；路远、赶不及的，看后面几天。</p>' : ''}` : ''}<p>${t.p}</p>${chips(t.links)}</section>` : ''))(together(ev)), /^(banjia|anchuang)$/.test(ev) ? today : undefined);
/** 搜这些字时不列这一件：做寿是寿宴，做寿衣、寿材是后事（第十七轮盲审 y30）。 */
const NOT_WORDS: Partial<Record<EventId, string>> = { yanke: '寿[衣裤材木坟]', manyue: '寿[衣裤材木坟]', fuzang: '^祖坟$', shoumu: '^做寿$|狗|猫|宠物', caishouyi: '^做寿$|狗|猫|宠物', ...Object.fromEntries(['namao', 'naquan'].map((x) => [x, '丢|走失|不见|去世|过世|死|火化'])), ...Object.fromEntries(['rulian', 'chubin', 'chengfu', 'chuling', 'anling', 'anzang'].map((x) => [x, '狗|猫|宠物'])) };
const WEEK = '日一二三四五六';
/** 往后最近的清明：来看扫墓的多半想先知道是哪天（第九轮盲审）。 */
const qingmingDay = (today: string) => { const y = Number(today.slice(0, 4)) + (today.slice(5) > '04-06' ? 1 : 0), d = ['04', '05', '06'].map((x) => `${y}-04-${x}`).find((x) => folkDay(x) === '清明')!; return d; };
/** 拾骨多在清明前后：写清明是哪天、那天什么等级（第二十九轮盲审 k08）。 */
const bonesSay = (today: string) => { const j = judged('shigu', qingmingDay(today)); return `清明前后做的多：${qingmingOf(today)}，单按择日书看，那天拾骨是「${tierOf(j)}」${((l) => (l ? `，${l}${((t) => (t ? `（${t[1]} 交清明）` : ''))(/(\d{1,2}:\d\d)/.exec(l))}` : ''))(lateSay(j, 'shigu'))}。`; };
/** 迁坟当天要重新下葬的，安葬另有讲究：把那天按「安葬」是什么等级也写出来（第二十九轮盲审 k08：两页同一天两个等级）。 */
const reburySay = (ev: EventId, j: Parameters<typeof tierOf>[0] & { date: string }) => { if (!/^(gaizang|shigu)$/.test(ev)) return ''; const a = judged('anzang', j.date), t = tierOf(a); return `当天就重新下葬的，还要看<a class="ml il" href="${BASE}/anzang">安葬</a>：${md(j.date)}安葬是「${t}」${t === tierOf(j) ? '，一样' : '，因为下葬另有几条忌'}${noHourDay(a) ? '，白天没有好钟点' : ''}`; };
/** 中元、冬至是哪天：扫墓页题头和清明一起写。 */
const zhongDong = (today: string) => { const y = Number(qingmingDay(today).slice(0, 4)), at = (m: number, ok: (l: ReturnType<ReturnType<typeof Solar.fromYmd>['getLunar']>) => boolean) => Array.from({ length: 62 }, (_, i) => plus(`${y}-${String(m).padStart(2, '0')}-01`, i)).find((d) => ok(Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar()))!; return [['中元', at(8, (l) => l.getMonth() === 7 && l.getDay() === 15)], ['冬至', at(12, (l) => l.getJieQi() === '冬至')]].map(([n, d]) => `，${n}是${md(d)}（${wk(d)}）`).join(''); };
const qingmingOf = (today: string) => ((d) => `${d.slice(0, 4)}年清明是${md(d)}（${wk(d)}）`)(qingmingDay(today));

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const labelOf = (e: EventId) => (e === 'jiaqu' ? '结婚' : e === 'zuoce' ? '修卫生间（作厕）' : '') || showLabel(EVENT_LIST.find((x) => x.id === e)!.label);
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export const wk = (d: string) => `周${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
export const ym = (m: string) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`;
export const nextMonth = (m: string) => {
  const [y, n] = m.split('-').map(Number);
  return n === 12 ? `${y + 1}-01` : `${y}-${String(n + 1).padStart(2, '0')}`;
};
/** 北京时间的今天（择日按北京时间，TIME_BASIS）。 */
export const beijingToday = (now: Date) => new Date(now.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
/** 等级章：上吉、大凶实底，次吉、平、凶描边，同 App 的月历和介绍页。 */
const TIER_CLS: Record<string, string> = { 上吉: 'top', 次吉: 'ji', 平: 'ping', 凶: 'xiong', 大凶: 'worst' };
export const seal = (t: ZongTier) => `<b class="seal ${TIER_CLS[t]}">${t}</b>`;
/** 标题字（scripts/build-topic-font.py 改名）。 */
const TOPIC_FONT = '/huangli/app/assets/topic-a726e422.woff2';
/** 人不在东八区的：这页按北京时间，说清北京今天是哪天，一点就到黄历里按当地时间看（2026-12-30 盲审：同一件事两页两个日子，没说是时区）。 */
const GO = '@GO@';
const ABROAD = `<p class="bj" hidden><span class="bt">这页的日期按北京时间算，北京今天是<b>${md(beijingToday(new Date()))}</b>；</span><span>${GO}</span><span class="say">在国内办的，照这页看就行。</span><a href="${APP}#/pick">按我这边的时间看 ›</a></p><script>(function(p){var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(x){}
var same=new Date().getTimezoneOffset()===-480,rg={'Asia/Hong_Kong':'hk','Asia/Taipei':'tw','Asia/Singapore':'sg','Asia/Kuala_Lumpur':'my','Asia/Kuching':'my','Asia/Macau':'x'}[tz],wk=p.dataset.wk==='';
if(same&&!rg)return;
if(!rg)rg=/^(US\\/|Pacific\\/Honolulu|America\\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Indiana\\/|Kentucky\\/|North_Dakota\\/))/.test(tz)?'us':/^America\\/(Vancouver|Toronto|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal)$/.test(tz)?'ca':'x';
var land={hk:'香港',tw:'台湾',sg:'新加坡',my:'马来西亚'}[rg]||'当地',t=new Date(),z=function(n){return(n<10?'0':'')+n},f=t.getFullYear()+'-'+z(t.getMonth()+1)+'-'+z(t.getDate()),nm=new Date(t.getFullYear(),t.getMonth()+1,1),fan=document.documentElement.lang==='zh-Hant';
if(!same){var d=new Date(Date.now()+288e5),go=document.querySelector('.sn .go');p.querySelector('b').textContent=(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日';if(go&&/pick/.test(go.href))p.querySelector('a').href=go.href;else if(go=document.querySelector('.ans a.btn[href*="&d="],.ans a.btn[href*="&amp;d="]'))p.querySelector('a').href=go.href.replace(/&(ding|bk)=1/,'');p.hidden=false;
/* 交节那种「22:10 以后」是北京的钟点，写明 */
document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('.yd small').forEach(function(x){if(/照常走；.*\\d:\\d\\d/.test(x.textContent))x.textContent=x.textContent.split('；')[0]});document.querySelectorAll('.only,.yd small,.ans .note,.events .desc').forEach(function(x){if(!/北京/.test(x.textContent))x.innerHTML=x.innerHTML.replace(/((晚上|早上|上午|下午|凌晨|半夜)(\\s|&nbsp;|<[^>]+>)*)?\\d+:\\d\\d/g,'北京时间$&')});document.querySelectorAll('.rows .lab').forEach(function(x){if(x.textContent==='今天')x.textContent='北京今天'})})}
if(!window.fetch)return;
function g(e,q,m){return fetch('${APP}api/almanac/teaser?m='+(m||f.slice(0,7))+'&e='+e+'&from='+f+'&h='+t.getHours()+(same?'':'&tzn='+encodeURIComponent(tz))+q).then(function(r){return r.ok?r.json():{}})}
/* wd：只看当地的上班日（签约、上班、立案这类） */
function near(e,wd,sang){return g(e,(wd?'&wd='+rg:'')+'&scope=month').then(function(x){return(sang?x.best:x.top&&(x.lead||x.best))||(sang?g(e,'&scope=month',nm.getFullYear()+'-'+z(nm.getMonth()+1)).then(function(x){return x.best}):g(e,(wd?'&wo='+rg:'')+'&scope=year').then(function(x){var y=x.year||{};return wd?y.office:y.lead||y.near}))})}
function md(b){var d=b.date.split('-');return(+d[1])+'月'+(+d[2])+'日'}
function day(b){return md(b)+'（'+'周日|周一|周二|周三|周四|周五|周六'.split('|')[new Date(b.date+'T00:00:00Z').getUTCDay()].replace('周',fan?'\\u9031':'周')+'）'}
function late(b){return fan?b.late.replace(/\\u70b9/g,'\\u9ede'):b.late}
var e=p.dataset.e,m=p.dataset.m,sang=p.dataset.sang==='';
if(!e){document.querySelectorAll('.season li[data-e]').forEach(function(l){var w=l.dataset.wk==='';if(same&&!w)return;near(l.dataset.e,w,false).then(function(b){var at=l.querySelector('.at:not([hidden])'),n;if(!b||!at||at.textContent.indexOf(md(b))>=0)return;n=document.createElement('span');n.className='desc nw';n.textContent=(same?land:'你当地')+' '+md(b)+' '+b.tier;at.append(n)}).catch(function(){})});return}
if(same&&(!wk||m)||m&&m<f.slice(0,7))return;
(m?g(e,'&scope=month',m).then(function(x){return x.top?x.lead||x.best:x.best}):near(e,wk,sang)).then(function(b){if(!b)return;
var a=p.querySelector('a'),s=p.querySelector('.say'),n=document.createElement('span'),c=document.querySelector('.ans:not([hidden]) .d'),o=document.querySelector('.ans:not([hidden]) .only'),same1=c&&c.textContent.indexOf(md(b))>=0,
/* 这个月只有「平」的，头一张卡给的是往后的好日子：当地那天常常就在下面「1 月里」那一行 */
row=!same1&&[].some.call(document.querySelectorAll('.rows .yd'),function(x){return x.textContent.replace(/^\\s*(\\d+年)?\\s*/,'').indexOf(md(b))===0});
n.className='nw';n.textContent=day(b);if(same)p.querySelector('.bt').textContent='下面的工作日照大陆的假日算。';
if(same&&same1)return;
s.hidden=!same&&same1&&!m&&!wk&&!b.late&&t.getDate()===new Date(Date.now()+288e5).getUTCDate();if(same1&&!m){s.textContent=wk&&land!=='当地'?'照'+land+'的假日，也是下面这一天':'你当地看，也是下面这一天';s.append((b.late?'，'+late(b):'')+(same?'。':'；替国内家人看的，照这页就行。'));if(wk&&rg==='x')s.append('当地是不是公众假期，请先看一下。')}
else if(row&&!same&&!wk)s.textContent='照你当地的时间算，'+(m?(+m.slice(5))+'月':'这个月')+'可以考虑的也是'+md(b)+'（'+b.tier+'）'+(b.late?'，'+late(b):'')+'。';
else{s.textContent=(same?'照'+land+'的假日，':'按你当地时间，')+(m?(+m.slice(5))+'月'+(b.tier==='上吉'||b.tier==='次吉'?'里可以用':'相对好的一天是'):(wk?'最近的工作日好日子是':'最近'+(sang||p.dataset.zang===''?'能用的日子':b.tier==='平'?'的一天':b.tier==='上吉'?'的上吉日子':'的好日子')+'是'))+' ';
s.append(n,(!m&&!wk&&!sang&&b.tier==='上吉'?'':'，'+b.tier)+(b.qm!=null?'，那天清明':'')+(b.late?'，'+late(b):'')+(same?'。':same1?'，跟下面是同一天。':'。在当地办，看这天；替国内家人办，看下面那张卡。'))}
a.href='${APP}#/pick?e='+e+(e==='kaoshi'?'&zx=1':'')+'&m='+b.date.slice(0,7)+'&d='+b.date;a.textContent='看'+(+b.date.slice(5,7))+'月'+(+b.date.slice(8))+'日 ›';p.hidden=false}).catch(function(){})})(document.querySelector('.bj'))</script>`;
/** 题头：墨绿底，和介绍页首屏一家；下面第一张卡压住它的底边。crumbs：走到哪了（最后一项不带网址）。 */
export const hero = (h1: string, lead: string, crumbs: [string, string?][] = [], more = '', abroad = true) => `<div class="hero"><div class="in">${crumbs.length ? `<nav class="crumb" aria-label="位置">${crumbs.map(([t, u]) => (u ? `<a href="${u}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join('<i aria-hidden="true">›</i>')}</nav>` : ''}
<h1>${esc(h1)}</h1>${lead && `<p class="lead">${lead}</p>`}${more}${abroad ? (/出行/.test(h1) ? ABROAD.replace('在国内办的', '从国内出发的').replace(GO, '从哪里出发，日期、钟点就按哪里的算。') : ABROAD.replace(GO, '几点办，看办事当地的钟。')) : ''}</div></div>
`;
export const HOME: [string, string] = ['按事看吉日', `${BASE}/`];
/** 一排小按钮。 */
export const chips = (xs: [string, string][], now?: string) => `<ul class="chips">${xs.map(([t, u]) => `<li>${u === now ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${u}">${esc(t)}</a>`}</li>`).join('')}</ul>`;
/** 签约、装修另有合伙人、店铺的，跟在后面说（2026-12-31 查说话）。 */
const whoToo = (ev: EventId | undefined, fill: boolean) => (ev && /^(qiyue|shoucai|xingfan)$/.test(ev) ? (fill ? '（有合伙人的一起填）' : '，有合伙人的一起看') : ev === 'zhuangxiu' ? (fill ? '（店铺填你和合伙人的）' : '，店铺按你和合伙人的') : '');
/** 结婚带上 lz=0：先看过领证的，黄历里记着「只是去领证」，再点结婚会落到领证（第十三轮盲审）。领证把它换成 lz=1（topicUrl）。 */
/** 考试指到哪一天、哪个月的，带 zx=1：选日子直接当「自己挑」打开，看得到等级（第十六轮盲审）。 */
export const pickUrl = (e: EventId, m?: string) => `${APP}#/pick?e=${e}${e === 'jiaqu' ? '&lz=0' : e === 'kaoshi' && m ? '&zx=1' : ''}${m ? `&m=${m}` : ''}`;

export type TopicPreview = {
  day: { tier: ZongTier; none?: true };
  months: ReturnType<typeof teaserOf>[];
  /** 按事页头一张卡那天；三个月预告看不出来的才存，目录页用 */
  ans?: { date: string; tier: ZongTier; /** 赶时间也能办的「平」 */ soon?: string; /** 那天不上班时，最近的上班日 */ off?: { date: string; tier: ZongTier }; /** 写的就是当天的：几点过了、换成哪天 */ over?: { h: number; date: string; tier: ZongTier; soon?: string } };
};
export const topicEvents = SHOWN.map(e => e.id).filter(id => id !== 'jiaqu');
/** to：按月页过期、提车不带月份时转去哪里（301、302）。 */
export type ZeriPage = { status: number; html: string; to?: string };

/**
 * 路径是 /zeri、/zeri/、/zeri/<事>、/zeri/<事>/2027-05、/zeri/kaigong、/zeri/chunjie-chuxing（Worker 去掉了 /huangli 前缀）；/zeri/sitemap.xml 另回 XML。
 * preview：这件事预先算好的三个月；all：目录页每件事的（没有的话最上面几件当场算，下面各类不写日子，照样能用）。
 */
export function zeriPage(path: string, hant: boolean, now = new Date(), preview?: TopicPreview, all?: Record<string, TopicPreview>, wed?: WedYear): ZeriPage {
  const id = path.replace(/^\/zeri\/?/, '').replace(/\/$/, '');
  const today = beijingToday(now);
  if (!id) return { status: 200, html: page(indexBody(today, all, wed), indexMeta(), '', hant) };
  const lang = hant ? '?lang=zh-Hant' : '';
  if (Object.hasOwn(SEASON, id)) return guard(SEASON[id as SeasonId], `${BASE}/${id}`, id === 'kaigong' ? 'kaiye' : 'chuxing', hant, () => seasonPage(id as SeasonId, today));
  const [slug, month, more] = id.split('/');
  const topic = more === undefined ? MONTH_TOPICS.find((t) => t.slug === slug) : undefined;
  if (topic && (month !== undefined || monthOnly(topic))) {
    if (month === undefined) return { status: 302, html: '', to: `${BASE}/${slug}/${monthTo(topic, today, wed)}${lang}` }; // 直接到最近有好日子的那个月（第十三轮盲审：领证落在一天都没有的 1 月）
    if (monthWindow(today).includes(month)) return guard(`${ym(month)}${topic.name}吉日`, `${BASE}/${id}`, topic.ev, hant, () => monthPage(topic, month, today, wed));
    // 过去的月份转到这件事现在的页面，搜索里留着的旧网址不落空
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month < today) return { status: monthOnly(topic) ? 302 /* 指向的月份会变 */ : 301, html: '', to: `${BASE}/${monthOnly(topic) ? `${slug}/${today.slice(0, 7)}` : slug}${lang}` };
  }
  const ev = SHOWN.find((e) => e.id === id)?.id;
  if (!ev) return { status: 404, html: page(notFoundBody(), { title: '没有这一页｜问卦•黄历', desc: '网址可能写错了，或者这件事不在选日子的列表里。', canon: `${BASE}/` }, '', hant, true) };
  return guard(labelOf(ev), `${BASE}/${ev}`, ev, hant, () => (ev === 'jiaqu' ? weddingPage(today, wed) : eventPage(ev, today, preview, all)));
}
function guard(name0: string, url: string, ev: EventId, hant: boolean, render: () => { body: string; meta: Meta }): ZeriPage {
  try {
    const { body, meta } = render();
    return { status: 200, html: page(body, meta, ev, hant) };
  } catch (error) {
    console.error('zeri render failed', url, error);
    const name = esc(name0);
    const body = `${hero(name0, '', [HOME, [name0]])}<div class="in"><section class="card"><p>暂时没能算出这几个月的日子，请稍后重试。</p><p class="go2"><a class="btn" href="${url}">重试</a><a class="ml" href="${pickUrl(ev)}">进入黄历查看${name}的日子 ›</a></p></section></div>`;
    return { status: 503, html: page(body, { title: `${name}｜问卦•黄历`, desc: '暂时无法计算', canon: url }, ev, hant, true) };
  }
}

export function zeriSitemap(now = new Date()): string {
  const months = monthWindow(beijingToday(now));
  const urls = [`${BASE}/`, ...SHOWN.map((e) => `${BASE}/${e.id}`), ...MONTH_TOPICS.flatMap((t) => months.map((m) => `${BASE}/${t.slug}/${m}`)), ...Object.keys(SEASON).map((s) => `${BASE}/${s}`), '/huangli/app/gengxin'];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map((u) => `<url><loc>${SITE}${u}</loc>${alt(u).map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${h}"/>`).join('')}</url>`)
    .join('\n')}\n</urlset>\n`;
}
/** 介绍页带 ?lang=zh-Hant 发出去：标题、简介、分享卡的字在服务端就写成繁体（正文由页面自己换）。原来的标题留在 data-jian，点回简体用得上。 */
export const introFan = (html: string) => {
  const end = html.indexOf('<style'), fan = toFanFor('');
  return html.slice(0, end)
    .replace('<html lang="zh-CN"', '<html lang="zh-Hant"')
    .replace(/<title>([^<]*)<\/title>/, (_, t: string) => `<title data-jian="${esc(t)}">${fan(t)}</title>`)
    .replace(/(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt)" content=")([^"]*)/g, (_, a: string, t: string) => a + fan(t))
    .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(?=<\/script>)/g, (_, a: string, t: string) => a + fan(t).replace('"url":"https://wengualabs.com/huangli/"', `"url":"${SITE}/huangli/?lang=zh-Hant"`))
    .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g, `$1${SITE}/huangli/?lang=zh-Hant`)
    .replace('content="zh_CN"', 'content="zh_TW"').replace('locale:alternate" content="zh_TW"', 'locale:alternate" content="zh_CN"')
    // 图直接给繁体那套，不先下一遍简体的
    + html.slice(end).replace(/<picture>.*?data-fan.*?<\/picture>/g, (x) => x.replace(/(-fan)?(-dark)?\.webp"/g, '-fan$2.webp"'));
};
const alt = (u: string): [string, string][] => [['zh-Hans', u], ['zh-Hant', `${u}?lang=zh-Hant`], ['x-default', u]];

/** card：发出去的小图写哪天、什么等级（shareCard.ts，和分享链接同一张）；不给就用总图。 */
export type Meta = { title: string; desc: string; canon: string; card?: string; /** 页头「打开黄历」、「按我这边的时间看」带上这一页的月份、领证 */ go?: string };

/**
 * 按事页头一张卡、目录右边、介绍页首屏写哪天，都从这里来，一件事只有一个答案（2026-12-30 第五轮：出行四处四个日子）。
 * 等不了的事好日子还远时，头一张卡照给好日子，最近能办的「平」另起一行「赶时间」；丧事照就近；考试先给上班日；
 * 其余是等级最高里最早的，这个月没有就往后最近的（D-0038 第五节）。previews：从今天所在的月起三个月的免费预告。
 */
export function answerOf(ev: EventId, today: string, previews: TopicPreview['months']): { date?: string; lab: string; near?: TopicPreview['months'][number]['best']; off?: ReturnType<typeof officeFirst>; far?: ReturnType<typeof nearestGood>; soon?: string } {
  const r = previews[0], m0 = today.slice(0, 7), months = [m0, nextMonth(m0), nextMonth(nextMonth(m0))];
  const near = URGENT_SANG.has(ev) ? previews.find((x) => x.best)?.best : undefined;
  if (near) return { date: near.date, lab: near.tier === '平' ? '可以考虑' : '先看这天', near };
  const lead = leadOf<{ date: string; tier: ZongTier }>(ev, r), off = officeFirst(ev, m0, today, r.top ? (lead ?? r.best)?.date : undefined /* 这个月只有「平」的：看往后最近的好日子是不是上班日，上书陈情不当头给元旦 */);
  const far = r.top ? undefined : nearestGood(ev, today, (m) => previews[months.indexOf(m)]), soon = soonDay(ev, today, far);
  const [date, lab] = off && (!rowCard(ev) || ONLY_WORK.has(ev)) ? [off.date, `工作日里最近的${off.tier === '平' ? '一天' : '好日子'}`]
    : lead ? [lead.date, `${afterYear(r.spring, lead.date)}最近的${lead.tier === '上吉' ? '上吉日子' : '好日子'}`]
    : r.top ? [r.best!.date, `${Number(m0.slice(5))}月里最好的一天`] : far ? [far.date, `${ONLY_WORK.has(ev) ? '工作日里' : ''}最近的${ZANG_EV.has(ev) ? far.word.replace('好日子', '合适日子') : far.word}`] : [r.best?.date, '可以考虑的一天'];
  // 考试、面试：好日子在两周以外的，两周里头一个不好不坏的工作日也写出来，和黄历那句「这两周里挑哪天」同一天（第十七轮盲审 y03）
  const near2 = ev === 'kaoshi' && date && date > plus(today, 14) ? Array.from({ length: 14 }, (_, i) => plus(today, i + 1)).find((d) => office(d) && tierOf(judged(ev, d)) === '平' && !lateJie(d)) : undefined, s = near2 ?? soon;
  return { date, lab, off, far, ...(s && s !== date ? { soon: s } : {}) };
}
/** 出殡当天就下葬的：两样都能用的头几天，不用两页来回对（第十四轮盲审）。 */
const sameDay = (ev: EventId, previews: TopicPreview['months'], today: string, all?: Record<string, TopicPreview>): [string, string][] => {
  const other = ev === 'anzang' ? 'chubin' : 'anzang';
  const of = (xs: TopicPreview['months']) => xs.flatMap((x) => x.sang ?? []), b = new Set(of(all?.[other]?.months ?? teasers(other, today)));
  return of(previews).filter((d) => b.has(d) && !yearEnd('', d)).slice(0, 4).map((d) => [`${md(d)}（${[...new Set([wk(d), ...marksOf('chubin', d), fuRi('chubin', d) ? '复日' : ''].filter(Boolean))].join('，')}）${(['chubin', 'anzang'] as EventId[]).map((x, i) => ((j) => [`${['出殡', '安葬'][i]}${tierOf(j) === '平' ? '（平）' : ''}`, (lateOf(x, j) || '').replace(/^，只有 |能用$/g, '').trim()])(judged(x, d))).filter(([n, h]) => h || n.endsWith('）')).map(([n, h]) => `${n}${h && !n.endsWith('）') ? ' ' : ''}${h}`).join('；')}`, `${pickUrl(ev, d.slice(0, 7))}&d=${d}`]);
};
/** 出殡、入殓：重丧日、重复日都标凶，不会列；「复日」有的师傅也避，日期后写明（第十四轮盲审）。 */
const fuRi = (ev: EventId, d: string) => /^(chubin|rulian)$/.test(ev) && judged(ev, d).cautions.some((c) => c.startsWith('这天是复日'));
/** 成服照礼不挑日子；另挑的人多半会查重丧，逢上的写明（2026-12-30 盲审 y18）。 */
const zhongSang = (ev: EventId, d: string) => ev === 'chengfu' && judged('chubin', d).ji.some((x) => x.startsWith('重丧日'));
/** 没有预先算好的就当场算：从今天所在的月起三个月的免费预告。 */
const teasers = (ev: EventId, today: string): TopicPreview['months'] => monthWindow(today).slice(0, 3).map((m, i) => teaserOf(m, ev, undefined, i === 0 ? today : null, undefined, undefined, false, today, undefined, 'month'));
/** 一件事一页：先一张卡答「最近哪天好」，再列今天、周末和后面几个月。 */
function eventPage(ev: EventId, today: string, preview?: TopicPreview, all?: Record<string, TopicPreview>): { body: string; meta: Meta } {
  const name = labelOf(ev), sang = URGENT_SANG.has(ev);
  const months = monthWindow(today).slice(0, 3), [m0] = months;
  const mon = (m: string) => `${Number(m.slice(5))}月`;
  const previews = preview?.months ?? teasers(ev, today);
  const a1 = answerOf(ev, today, previews), { date, lab, off, soon } = a1;
  const j = date ? judged(ev, date) : undefined;
  // 头一张卡就是今天、好钟点几点过完：到了那时换成从明天算起的那一张，和明天打开看到的同一天
  const end = date === today ? overHour(ev, today) : undefined, tmr = plus(today, 1), pv2 = end ? teasers(ev, tmr) : [], a2 = end ? answerOf(ev, tmr, pv2) : undefined;
  const skipped = [...(siteSkip(ev, today) ?? [])].sort().find((d) => d >= today && !!date && d < date && isGood(judged(ev, d)) && (tierOf(judged(ev, d)) === tierOf(judged(ev, date)) || tierOf(judged(ev, d)) === '上吉') && /吉/.test(tierOf(judged(ev, d))) /* 低一等的在「早一点」那行，不说「也是」 */);
  // 标题说「最近的上吉日子」，更早一天只因钟点少没排头的，写明（第三十轮盲审 m06：理发 1月14日，11 日也是上吉）
  const early1 = date && !skipped && !sang && j && /吉/.test(tierOf(j)) ? months.flatMap((m) => eventMonth(m, ev).days).find((d) => d.date > today && d.date < date && tierOf(d) === tierOf(j) && isGood(d) && !noHourDay(d) && (!!lateOf(ev, d) || suiPoOf(ev, d.date)) && !sujiNames(d.cautions).length && (!WORK_FIRST.has(ev) || office(d.date))) : undefined;
  const card = ({ date, lab, near, far }: ReturnType<typeof answerOf>, previews: TopicPreview['months'], gone = ''): string => {
  const j = date ? judged(ev, date) : undefined, over = far?.over;
  const wg = previews.map((x) => x.best).find((b) => b?.date === date)?.wg;
  return j ? dayCard(ev, j, ev === 'jizao' && xiaonianOf(today).length ? `不赶小年、想另挑一天的：${lab}` : LI.has(ev) && lab === '先看这天' ? (URGENT_SANG.has(ev) ? '想另挑的，先看这天' : '想另挑的，最近是') : lab, `${pickUrl(ev, j.date.slice(0, 7))}&d=${j.date}`, today, [
    gone,
    // 丧事按离今天近的排（App 同）；更早的几天也能用，但有俗忌或冲过世的人，写明为什么排后
    near?.before?.length ? `更早也有能用的日子，只是有讲究：${near.before.map((b) => `<span class="nw">${md(b.date)}</span>，${esc(b.why)}`).join('；')}` : '',
    over && date === far?.date ? overSay(over, tierOf(j!)) : '',
    skipped && date === a1.date ? `<span class="nw">${md(skipped)}（${wk(skipped)}）</span>更早，${tierOf(judged(ev, skipped)) === tierOf(j!) ? '也' : ''}是「${tierOf(judged(ev, skipped))}」，${skipSay(ev, skipped)}` : '',
    early1 && date === a1.date ? `<span class="nw">${md(early1.date)}（${wk(early1.date)}）</span>更早，也是「${tierOf(early1)}」，${lateOf(ev, early1) ? `但${lateOf(ev, early1).slice(1)}${lateOf(ev, j!) ? '' : `；${md(j!.date)}别的钟点也能用`}` : '但逢岁破，讲究的人家另挑'}` : '',
    graveSay(ev, j.date, today), reburySay(ev, j), shopSay(ev, j), zhongSang(ev, j.date) ? '这天是重丧日：成服照礼办，不挑日子；介意的另择一天' : '',
    ev === 'kaoshi' && /吉/.test(tierOf(j)) && date! > plus(today, 30) ? '在这之前没有上吉、次吉的工作日，约到哪天就照常去考' : '',
    wg?.length ? `这一天逢${wg.join('、')}，出门、回程最好另挑日子` : '',
  ]) : `<section class="card ans"><h2 class="lab">往后一年都没有特别合适的</h2><p>到黄历里看相对好的几天，写明差在哪。</p><p><a class="btn" href="${pickUrl(ev)}">看相对好的几天 ›</a></p></section>`;
  };
  const main = end ? swap(card(a1, previews), card(a2!, pv2, goneSay(today, tierOf(j!))), today, end) : card(a1, previews);

  // 日子多半是别人定的，题头先说照常去，和 App 同一句（D-0042 L01-6）；祭灶先说小年那天照习俗祭
  const go = OWN_DAY[ev] && goAnyway(ev), folk = FOLK_DAY[ev], xiaonian = ev === 'jizao' ? jizaoCard(today) : ev === 'jisi' ? chuxiCard(today) : ev === 'saomu' ? qingCard(today, qingmingDay(today)) : /^(libei|gaizang)$/.test(ev) ? qingRow(ev, today, qingmingDay(today)) : '';
  // 今天、周末、上班日、过年前后各一行，再一个月一行；上面那张卡说过的不再列
  const t = preview?.day ?? oftenOf(today, 1, [{ e: ev }]).days[0]?.tiers[0];
  const monthly = MONTH_TOPICS.find((x) => x.slug === ev) ?? (yearToo(ev) ? { slug: ev, name, ev, doing: name, solo: true as const } : undefined);
  const to = (d: string) => `${pickUrl(ev, d.slice(0, 7))}&d=${d}${LOOK}`, seen = new Set([date]);
  // 最近的周末好日子：各月最好那天本身就是周末的也算；先好日子，没有才写「平」。就是上面那张卡、下面某个月那行的，不再列（原来会跳过它们，写到后面月份一个更差的）
  const days6 = off || sang ? [] : months.flatMap((m) => eventMonth(m, ev).days).filter((d) => d.date >= today && /[六日]/.test(wk(d.date)) && isGood(d) && !noHourDay(d) && !sujiNames(d.cautions).length && !yearEnd('', d.date));
  const clean6 = days6.filter((d) => !banSay(d.date) && !marksOf(ev, d.date).length).map((d) => ({ date: d.date, tier: tierOf(d), late: soonSay(ev, d.date) })); // 一样是「平」的，周末先给不逢岁破的（第二十九轮盲审 k02：签约给了 1月9日，1月23日没忌讳）
  const sat = off ? undefined : sang ? ((d) => d && { ...d, late: soonSay(ev, d.date) })(previews.map((x) => x.weekend).find((x) => x && x.date !== date) /* 和黄历里「最近的周末」同一天（第二十一轮盲审） */ ?? previews.flatMap((x) => x.sang ?? []).filter((d) => /[六日]/.test(wk(d)) && d !== date && !suiPoOf(ev, d) && !yearEnd('', d)).map((d) => ({ date: d, tier: tierOf(judged(ev, d)) }))[0]) : [...(j && date ? [{ date, tier: tierOf(j) }] : []), ...previews.flatMap((x) => [x.best, x.weekend]), ...clean6].filter((d): d is NonNullable<typeof d> => !!d && /[六日]/.test(wk(d.date)))
    .sort((a, b) => Number(/凶|平/.test(a.tier)) - Number(/凶|平/.test(b.tier)) || Number(suiPoOf(ev, a.date)) - Number(suiPoOf(ev, b.date)) || (a.date < b.date ? -1 : 1))[0];
  const weekend = previews.some((x) => x.best?.date === sat?.date) && !(date && sat && date.startsWith(sat.date.slice(0, 7))) /* 大字那天同月时，那个月写的是大字那天，周末另给（第二十八轮盲审 j10） */ ? undefined : sat;
  // 更早还有一样好的周末、只因大陆调休上班才跳过的：说一声，不叫人以为漏了（第二十九轮盲审 k02）
  const ban6 = weekend && days6.find((d) => d.date < weekend.date && d.date !== date && tierOf(d) === weekend.tier && banSay(d.date) && !marksOf(ev, d.date).length)?.date;
  const row = (l: string, d?: { date: string; tier: ZongTier; late?: string } | null, notes: string[] = []) => (!d || seen.has(d.date) ? '' : (seen.add(d.date), dayRow(l, to(d.date), d, [d.late ?? '', taiBed(ev, judged(ev, d.date)), suiPoOf(ev, d.date) ? `逢岁破${fuRi(ev, d.date) ? '、复日' : ''}，讲究的人家另挑` : fuRi(ev, d.date) ? '逢复日，有的师傅也避' : zhongSang(ev, d.date) ? '逢重丧日，介意的另择' : chiKou(ev, d.date) ? '逢赤口日，老讲究忌请客' : '', tuWangOf(ev, d.date) ? '在土王用事期间' : '', ZANG_EV.has(ev) && fuDuan(ev, judged(ev, d.date)) ? '逢伏断日' : '', l === '工作日' ? '' : banSay(d.date), ...notes])));
  const sp = previews.find((x) => x.spring)?.spring;
  // 赶时间的那天就是今天的，好钟点过了换成从明天算起的那一天
  const soonRow = () => {
    const s = officeSoon(ev, soon!), at = (d: string) => ({ date: d, tier: tierOf(judged(ev, d)), late: ev === 'kaoshi' ? `不好不坏，照常去考${lateJie(d)}` : soonSay(ev, d) || (ev === 'shangren' ? '钟点照约好的报到就行' : '') }), h = s === today ? overHour(ev, today) : undefined, a = row('赶时间', at(s));
    const next = h ? answerOf(ev, tmr, teasers(ev, tmr)).soon : undefined;
    return h ? `${a.replace('<li>', `<li data-h="${h}" data-d="${today}">`)}${next ? dayRow('赶时间', to(next), at(next), [at(next).late ?? '']).replace('<li>', '<li data-alt hidden>') : ''}` : a;
  };
  const rows = [
    t && date !== today && soon !== today /* 「赶时间」那行就是今天 */ && !((go || LI.has(ev)) && /凶/.test(t.tier)) /* 日子改不了的，不当面说今天是凶（r10-4、N01-2） */ ? dayRow('今天', to(today), { date: today, tier: t.none ? '平' : t.tier }, [t.none ? '没有合适的时辰' : /凶/.test(t.tier) ? (EASY.has(ev) ? '平常事照常办' : ZANG_EV.has(ev) ? '已经定了的，照定的办' : '') : '', today.endsWith('-01-01') ? '元旦' : '']) : t && ev === 'chuxing' && date !== today && soon !== today ? dayRow('今天', to(today), null, [], '不算好，行程定了的照常走') : '',
    soon ? soonRow() : '', monthly && !soon && date ? ((b) => row('早一点', b, [b?.date.endsWith('-01-01') ? '元旦' : '']))(months.flatMap((m) => eventMonth(m, ev).days).filter((d) => d.date > today /* 今天另有一行（第二十九轮盲审 k24：装修页两行都是 1月1日） */ && d.date < date && isGood(d) && /吉/.test(tierOf(d)) && !noHourDay(d) && !sujiNames(d.cautions).length && (!WORK_FIRST.has(ev) || office(d.date))).map((d) => ({ date: d.date, tier: tierOf(d), late: soonSay(ev, d.date) }))[0] ?? previews.map((x) => x.best).find((b) => !!b && b.date > today && b.date < date && !/凶/.test(b.tier)) ?? flatSoon(ev, months, today, date)) /* 最近的好日子要等几个月的，先给一个近的（第十轮盲审：开业等 96 天，访客当场想走） */ : '', row('工作日', off), row('周末', weekend, ban6 ? [`更早的${md(ban6)}（${wk(ban6)}）也是同一等，只是大陆那天调休上班`] : []),
    row('年前回家', sp?.before, [sp?.before ? folkDay(sp.before.date) : '']), row('年后返程', sp?.after),
    ...months.map((m, i) => {
      const x = previews[i], b0 = x.best && x.lead && zhengSay(ev, x.best.date) && !zhengSay(ev, x.lead.date) && x.lead.tier === x.best.tier ? x.lead /* 正月剪头有人忌：年前有一样好的，先写年前（第十七轮盲审） */ : x.best, alt = !b0 || !ZANG_EV.has(ev) || !yearEnd('', b0.date) ? undefined : sang ? ((ds) => ds.find((d) => /吉/.test(tierOf(judged(ev, d)))) ?? ds[0])((x.sang ?? []).filter((d) => d.startsWith(m) && !yearEnd('', d))) : eventMonth(m, ev).days.filter((d) => d.date >= today && isGood(d) && !noHourDay(d) && !yearEnd('', d.date)).sort(compareZonghe)[0]?.date, clean = !alt && b0 && !sang && ZANG_EV.has(ev) && b0.date !== date && marksOf(ev, b0.date).length ? eventMonth(m, ev).days.find((d) => d.date >= today && tierOf(d) === b0.tier && isGood(d) && !noHourDay(d) && !yearEnd('', d.date) && !marksOf(ev, d.date).length)?.date : undefined /* 同一等里有没讲究的，不先写逢伏断、岁破的（扫墓 2 月） */, b = alt || clean ? ((d) => ({ date: d, tier: tierOf(judged(ev, d)), late: soonSay(ev, d), sj: undefined }))((alt || clean)!) : b0 && date && j && b0.date !== date && date.startsWith(m) && tierOf(j) === b0.tier ? { date, tier: b0.tier, late: undefined, sj: undefined } /* 一样好的，和头一张卡写同一天（第十六轮盲审） */ : b0 /* 过年那几天不当头给（第十五轮盲审） */, days = sang ? (x.sang ?? []).filter((d) => d.startsWith(m)) : [];
      if (monthly && m.slice(0, 4) === String(yearShown(today))) return ''; // 下面有全年一览的，这里只补今年剩下的
      const rest = days.filter((d) => d !== b?.date), also = rest.filter((d) => !yearEnd('', d)), note = also.length ? `也能用：${also.map((d) => `<span class="nw">${md(d)}${((xs) => (xs.length ? `（${xs.join('，')}）` : ''))([tierOf(judged(ev, d)) !== b?.tier ? tierOf(judged(ev, d)) : '', ...new Set([...marksOf(ev, d), fuRi(ev, d) ? '复日' : ''])].filter(Boolean))}</span>`).join('、').replace(/<\/span>、/g, '、</span>')}${also.length < rest.length ? '；除夕到初三没列' : ''}` : x.top > 1 ? `${ZANG_EV.has(ev) ? '' : `共 ${x.top} 天好日子`}${((ds) => (ds.length && ds.length < 9 ? `${ZANG_EV.has(ev) ? '' : '，'}另有${ds.map((d) => `<span class="nw">${md(d.date)}${((xs) => (xs.length ? `（${xs.join('，')}）` : ''))([tierOf(d), ...new Set(marksOf(ev, d.date)), b && !zhengSay(ev, b.date) && zhengSay(ev, d.date) ? '正月里' : ''].filter(Boolean))}</span>`).join('、').replace(/<\/span>、/g, '、</span>')}` : ''))(eventMonth(m, ev).days.filter((d) => d.date >= today && d.date !== b?.date && /吉/.test(tierOf(d)) && isGood(d) && !noHourDay(d) && !(ZANG_EV.has(ev) && yearEnd('', d.date))))}` : '';
      if (b && b.date === today && date !== today && t && !go && !LI.has(ev)) return ''; // 上面「今天」那行就是它
      if (b && b.date === soon && b.tier === '平') return ''; // 「赶时间」那行就是它
      return dayRow(m.slice(0, 4) === String(yearShown(today)) ? mon(m) : `<span class="yy">${m.slice(0, 4)}年</span>${mon(m)}` /* 下面全年一览是明年的，年底两个「12月」分得开 */, monthly && !monthly.solo ? `${BASE}/${ev}/${m}` : b ? to(b.date) : pickUrl(ev, m), b && { date: b.date, tier: b.tier }, b ? [b.late ?? '', suiPoOf(ev, b.date) ? (b.date === date ? '逢岁破' : `逢岁破${fuRi(ev, b.date) ? '、复日' : ''}，讲究的人家另挑`) : b.date !== date && fuRi(ev, b.date) ? '逢复日，有的师傅也避' : b.date !== date && zhongSang(ev, b.date) ? '逢重丧日，介意的另择' : '', tuWangOf(ev, b.date) ? '在土王用事期间' : '', b.date !== date && ZANG_EV.has(ev) && fuDuan(ev, judged(ev, b.date)) ? '逢伏断日' : '', ZANG_EV.has(ev) && yearEnd('', b.date) && !b.sj ? `${dayFacts(b.date).lunarLabel}，过年期间一般不办` : '', b.date === date ? '' /* 上面那张卡说过 */ : b.sj ?? (b.date.endsWith('-01-01') ? '元旦' : [zhengSay(ev, b.date), /[六日]/.test(wk(b.date)) ? banSay(b.date) : ''].filter(Boolean).join('；')), date && b.date < date && !('sj' in b && b.sj) ? /《[^》]+》另说这天不宜[^；，]*/.exec((b as { say?: string }).say ?? '')?.[0] ?? '' : '', note, b.date !== date && WORK_FIRST.has(ev) && !office(b.date) ? ((w) => (w ? `要工作日，用${w}` : '这个月工作日没有合适的'))(workday(ev, m, i === 0 ? today : null, b.date, true)) : ''] : [], i === 0 ? '这个月没有合适的了' : '没有合适的日子');
    }),
  ].join('');
  const group = EVENT_GROUPS.find((g) => g.label !== '常用' && g.ids.includes(ev));
  const both = /^(anzang|chubin)$/.test(ev) ? sameDay(ev, previews, today, all) : [], box = togetherCard(ev, both, today).replace('<section class="plain"', both.length ? '<section class="plain" id="same"' : '$&'), cta = ctaCard(`${pickUrl(ev)}${ev === 'kaoshi' ? '&zx=1' : ''}`, `打开黄历，<span class="nw">挑${esc(name.replace(/（.*/, ''))}的日子</span>`, ev); // 右边有全年一览的，这张卡放左栏，电脑上左边不空一大块
  const sibs = (ev === 'qiuyi' ? (['qifu', ...(group?.ids ?? [])] as EventId[]) : group?.ids ?? []).filter((x) => x !== ev && !HIDDEN_EVENTS.includes(x) && !together(ev)?.links.some(([, u]) => u === `${BASE}/${x}`) /* 上面「一起排」已经列了 */);
  const how = `<section class="plain"><h2>怎么挑出来的</h2>
<p>${BOOKS_N}择日书，每一天都合起来看：说宜的越多、说忌的越少，等级越高。「平」多半是有书说忌、但说宜的更多，也有的是几样旧讲究叠着降下来的：不好不坏，可以办${sang || ZANG_EV.has(ev) ? '' : '，等得起就挑上吉、次吉'}。标「凶」的，有的是犯了忌，有的只是没有一部书说宜。<span class="nw">《剋择讲义》</span>只用来查忌日。${j?.zonghe?.slot ? `${YXJ_ELSE_SAY[ev] ? `${YXJ_ELSE_SAY[ev]}。` : '《玉匣记》没给这件事列吉日，'}${j.zonghe.slot !== '鳌头通书' /* 不在八部里 */ ? `加看《${j.zonghe.slot}》。` : YXJ_ELSE_SAY[ev] ? '' : '等级看另外七部。'}` : ev === 'qifu' ? `${YXJ_ELSE_SAY.qifu}。` : ''}${ev === 'titou' ? '《玉匣记》《鳌头通书》的剃头日子原是给小孩列的，没有专给大人的，大人理发也照着看。' : ''}</p>
${!main.includes('正好相冲') ? '' /* 卡片里没有这个词 */ : '<p>「正好相冲」指天干、地支都相冲相克，冲得最重；也有师傅把天干相同的一起避开。</p>'}
<p>以上按北京时间算，没算你家的情况。人在海外的，农历日期照北京不变；节气、上下弦、新月满月的时刻换成当地时间，前后几天的等级可能不一样（港澳台、新加坡、马来西亚没有时差，不受影响）。${KID.has(ev) ? '宝宝的事要看宝宝的出生年，到黄历里填上，结果更准。' : `在黄历里填上${whoSay(ev).replace('和房子', '、房子')}${whoToo(ev, true)}，同一天的等级可能不同。`}${sang ? ev === 'chengfu' ? '先推荐离今天近的；逢重丧日、辰日（老口诀说「辰不哭泣」）的，日子旁边写着。' : /^(anling|hulingcuo|rulingcuo)$/.test(ev) ? '先推荐离今天近的；逢辰日（老口诀说「辰不哭泣」）、岁破（冲当年太岁）的，不先推荐。' : '丧事等不得，先推荐离今天近的。日子旁边写着「寅日」「辰日」的，老口诀说「寅不祭祀、辰不哭泣」，介意的另挑；逢岁破（冲当年太岁）、伏断日（有的书说诸事难成）的也写着' + (/^(chubin|rulian)$/.test(ev) ? '；岁破又逢复日的，不先推荐' : '') + (/^(anzang|fuzang)$/.test(ev) ? '。岁破降一等；别的单逢一样不影响等级，几样叠在一起，也降一等。' : /^(pochou|shigu|gaizang)$/.test(ev) ? '。单逢一样不影响等级，几样叠在一起，降一等。' : '。这些都不影响等级。') : ''}${/^(anzang|fuzang|chubin|rulian)$/.test(ev) ? `「重丧日」和逢巳、亥的「重日」都标凶或大凶，不会推荐${/^(anzang|fuzang)$/.test(ev) ? '' : '；「复日」有的书也算重丧，介意的避开'}。` : ''}</p>
<!--yin--><p><a class="ml" href="/huangli/#method">方法与依据 ›</a></p>${monthly ? cta : ''}</section>`; // 没有全年一览的放右栏，电脑上右边不空一大块
  const body = `${hero(`${name}，哪天好`, go ? `<b>${go}。</b>${OWN_DAY[ev]}，再看哪天好。${ev === 'chuxing' ? `平常上班、逛街不用挑。${sp?.before ? `过年回家、年后返程，看<a href="${BASE}/chunjie-chuxing">过年哪天出行</a>。` : ''}` : ''}` : folk ? `<b>${folk[0]}。</b>${/^(saomu|libei|gaizang)$/.test(ev) ? `${qingmingOf(today)}${ev === 'saomu' ? zhongDong(today) : ''}。` : ''}${ev === 'titou' ? folk[1].replace('等二月二', `等二月二（${er2(today)}）`) : folk[1]}。${ev === 'kaiye' ? '挂招牌、试营业也看这一项。' : ''}${/^(jisi|qifu)$/.test(ev) ? moonSay(today).replace(/除夕是[^。]*。/, '') : ''}` : `${ECHO.has(ev) ? '' : `${esc(sayOf(ev).replace(/^(除白蚁、灭老鼠；|孵小鸡、小鸭。)/, ''))}。`}${AIM[ev] ?? ''}${BUILD.has(ev) ? `下面说的「当家人」是房主${/^(xiuzao|shangliang)$/.test(ev) ? '（祠堂、公厅就是主事的那位）' : ''}，包工头、工人不用算。` : ''}${ev === 'xingfan' ? tripSay(today) : ''}${ev === 'chuhuo' ? altarSay(ev, today) : ev === 'shigu' ? bonesSay(today) : ''}${ev === 'dinghun' ? `上门提亲、过大礼、男家「送日子」，也看这件；婚期看<a href="${BASE}/jiaqu">结婚</a>。<a href="${pickUrl(ev)}">填两人生肖，避开相冲的日子 ›</a>` : ev === 'yanke' ? `朋友平常聚餐不用挑。婚宴看<a href="${BASE}/jiaqu">结婚</a>；<a href="${BASE}/manyue">满月酒</a>、<a href="${BASE}/bairi">百日宴</a>各有一页。` : ev === 'dongtu' ? `这里说的是头一次往下挖，古书叫「动土」；只推平场地的，看<a href="${BASE}/pingji">${labelOf('pingji')}</a>；坟地开挖（古书叫「破土」），看<a href="${BASE}/pochou">${labelOf('pochou')}</a>。` : ev === 'anji' ? `只签采购合同的，看<a href="${BASE}/qiyue">${labelOf('qiyue')}</a>；整个厂搬过去，看<a href="${BASE}/banjia">${labelOf('banjia')}</a>。` : /^(zhuangxiu|xiuchu|zuoce)$/.test(ev) ? '敲墙、打孔先问物业哪天、几点能施工。' : ''}`.replace('看「签约交易」', `看<a href="${BASE}/qiyue">签约交易</a>`).replace('「室内装修」', `<a href="${BASE}/zhuangxiu">室内装修</a>`).replace('「修厨房」', `<a href="${BASE}/xiuchu">修厨房</a>`).replace('「修房子一方」', `<a href="${BASE}/xiufang">修房子一方</a>`).replace('「推算」里的「修房动土方位」', `<a href="${APP}#/tuisuan/xiufang">修房动土方位</a>`), [HOME, [name]], go ? `<p class="ask"><a class="hb" href="${pickUrl(ev)}${ev === 'kaoshi' ? '' : '&amp;to=cal'}">${ev === 'kaoshi' ? '日子已经定了？填上，替你倒数' : '日子已经定了，到月历上点那天'} ›</a></p>` : KID.has(ev) ? `<p class="ask"><a class="hb" href="${pickUrl(ev)}">填宝宝生日（或预产期），看从哪天起能办 ›</a></p>` : /^(jisi|qifu)$/.test(ev) ? `<p class="ask"><a class="hb" href="${APP}#/tixing?to=moon">初一十五、初二十六提醒 ›</a><a class="hb" href="${APP}#/tuisuan/shendan">神诞是哪几天 ›</a><a class="hb" href="${APP}#/guonian">过年安排 ›</a></p>` : ev === 'jizao' ? `<p class="ask"><a class="hb" href="${APP}#/guonian">除夕、过年安排 ›</a></p>` : ev === 'chuling' ? `<p class="ask"><a class="hb" href="${ZUOQI[1]}">先算满七、百日是哪天 ›</a></p>` : !EASY.has(ev) && ev !== 'chengfu' && (!folk || /^(kaiye|ruxue|libei|gaizang)$/.test(ev)) ? `<p class="ask"><a class="hb" href="${pickUrl(ev)}&amp;to=cal">日子已经定了，到月历上点那天 ›</a>${both.length ? '<a class="hb" href="#same">当天出殡、当天下葬，哪几天合适 ›</a>' : ''}</p>` : '').replace('<p class="bj"', xiaonian ? '<p class="bj"' /* 头一张是小年，日子照习俗，不另给当地的好日子 */ : `<p class="bj" data-e="${ev}"${WORK_FIRST.has(ev) && date && office(date) /* 头一张卡就是工作日的 */ ? ' data-wk' : ''}${URGENT_SANG.has(ev) ? ' data-sang' : ''}${ZANG_EV.has(ev) ? ' data-zang' : ''}`)}<div class="in two">
${xiaonian ? `<div>${xiaonian}
${quiet(main)}</div>` : main}
<div class="rt">
${/^(yanke|manyue|bairi)$/.test(ev) ? askEarly(ev, today) : ev === 'anchuang' ? `<section class="card"><p>${PREG('安床', '；选日子里每月最好的那天，会让开胎神在床的日子，别的日子点开看那天写的胎神')}</p></section>` : ''}${rows && `<section class="card list"><h2>再看别的日子</h2><ul class="rows">${rows}</ul>${/另有/.test(rows) && !ZANG_EV.has(ev) ? '<p class="note">同一个月有几天等级一样的，先写没忌讳、说宜的书多的那天；「另有」的也能用。</p>' : ''}${monthly ? '' : `<p><a class="ml" href="${pickUrl(ev, nextMonth(months[2]))}">${mon(nextMonth(months[2]))}以后的，到黄历里看 ›</a></p>`}${/data-h/.test(rows) ? '<script>wgOver()</script>' : ''}${legend(rows, EASY.has(ev), ZANG_EV.has(ev))}${monthly ? '' : chiKouSay(rows)}</section>`}
${ev === 'banjia' ? `<section class="card"><p>${altarSay(ev, today)}</p><p>${PREG('搬，老讲究只避开胎神那天在的地方')}</p></section>` : ''}
${monthly ? yearCard(monthly, today, Object.fromEntries(months.map((m, i) => [m, previews[i]]))) : how}</div>
${monthly ? how : ''}${ev === 'dinghun' ? chongCard : ''}
</div>
<div class="in">
${monthly ? box : box + cta}
${sibs.length ? `<section class="plain"><h2>${KID.has(ev) ? '孩子大一点再办的' : `${esc(group!.label)}类的其他事`}</h2>${chips(sibs.map((x) => [labelOf(x), `${BASE}/${x}`]))}<p><a class="ml" href="${BASE}/">全部 ${PICK_COUNT} 件事 ›</a></p></section>` : ''}
</div>`;
  const last = months[2], span = `${ym(m0)}到${last.slice(0, 4) === m0.slice(0, 4) ? mon(last) : ym(last)}`;
  return { body: body.replace('<!--yin-->', ZANG_EV.has(ev) && !sang && /[（，]寅日/.test(body) ? '<p>日子旁边写着「寅日」的，老口诀说「寅不祭祀」，介意的另挑；不影响等级。</p>' : ''), meta: {
    title: `${name}吉日：${monthly ? `${yearShown(today)}年每月哪天好` : j && j.date.slice(0, 7) > last ? '最近哪天好' : `${span}哪天好`}｜问卦•黄历`,
    desc: j ? `${name}，${lab === '先看这天' ? '可以先看' : `${lab.replace(/^可(?:优先|以)考虑$/, '最近能用的一天')}是`}${j.date.slice(0, 4)}年${md(j.date)}（${wk(j.date)}）${lab.includes(tierOf(j)) ? '' : `，${tierOf(j)}`}${lateOf(ev, j)}。${BOOKS_N}择日书一起看，每部书怎么说都写出来，免费看，不用登录。` : `${name}挑日子：${BOOKS_N}择日书一起看，免费看每月最好的一天。`,
    canon: `${BASE}/${ev}`, card: j && cardPath(j.date, tierOf(j), ev) } };
}

/** 同一页第二张答案卡：不带影子，只有头一张是主角。 */
export const quiet = (card: string) => card.replace(' ans"', '"');
/** 免费、会员各看什么（D-0038 第 2 条：最好那天每部书怎么说免费给）；专题页、按月页同一张。 */
export const ctaCard = (href: string, label: string, ev?: EventId) => `<section class="card cta">
<h2>想看得更细？</h2>
<dl><div><dt>免费</dt><dd>点哪天都能看等级；${ev && URGENT_SANG.has(ev) ? '每个月先推荐的那一天（离得最近的）' : '每个月最好的一天'}，还能看每部书怎么说；最近的周末好日子、每天的宜忌也都能看。没有广告，不用登录。</dd></div>
<div><dt>会员</dt><dd>每一天都能看每部书怎么说、十二个时辰哪个好；还能按${whoSay(ev)}筛日子${whoToo(ev, false)}${ev && FOR_KID.has(ev) ? '，也可以改按孩子的出生年筛' : ''}。${ev === 'banjia' ? '比如当家人是 1987 年属兔的，4月2日搬家就从「上吉」降成「次吉」。' : ''}<small>${ev && ZANG_EV.has(ev) ? '' /* 白事页不摆价格，只留一条去价格说明的路（第二十九轮盲审 k13） */ : `${PRICE_SHORT}。每个账号可先免费试 7 天，限一次；要先填付款方式（银行卡、Apple Pay、Google Pay，暂不能用微信、支付宝），第 8 天起扣款，之后自动续费；第 8 天前取消不收钱。`}<a class="nw" style="padding-block:12px" href="/huangli/#price">价格说明 ›</a></small></dd></div></dl>
<p><a class="btn" href="${href}">${label} ›</a></p>
</section>`;

function indexMeta(): Meta {
  return { title: `按事看吉日：${PICK_COUNT} 件事哪天好｜问卦•黄历`, desc: `结婚、搬家、开业、安葬等 ${PICK_COUNT} 件事，${BOOKS_N}择日书一起看，免费看每月最好的一天。`, canon: `${BASE}/` };
}
/** 这件事是什么，照 App 的说明；出处、「宜成、开日」「三合入墓」这些行话到黄历里看。 */
/** 说明只是把名字换个词的，进了那一页就不再念一遍（2027-01-01 逐句读）；目录里照写。 */
const ECHO = new Set<EventId>(['xingfan', 'kezhang', 'xingchuan', 'zaochuan', 'gehe', 'yangcan', 'maima', 'maoniu', 'maizhu', 'zhujuan', 'maiqin', 'qinshe', 'xueyi', 'ranbu', 'zaojiu', 'kaiguang', 'rucang', 'niulan', 'majiu']);
const sayOf = (ev: EventId) => EVENT_PLAIN[ev].replace(/（(《|旧书说).*$|，日子照「裁剪做衣」看.*$/, '');
/** 要对方上班的几件，目录只写一天：那天放假的写最近的上班日，和点进去「上班日」那行同一天。 */
export const at0 = (a: NonNullable<TopicPreview['ans']>) => ({ date: a.date, tier: a.tier, ...(a.soon ? { soon: a.soon } : {}), ...(a.over ? { over: a.over } : {}) });
/** 打包时每件事都算好存进快照；没有快照的当场算。 */
export const answerAt = (ev: EventId, today: string, previews: TopicPreview['months']): TopicPreview['ans'] => { const { date, soon } = answerOf(ev, today, previews); return date ? { date, tier: tierOf(judged(ev, date)), ...(soon ? { soon } : {}) } : undefined; };
/** 目录里一件事最近哪天好：和点进去那页头一张卡同一天。按三个月的预告说不准的给 undefined，快照（build-topics.ts）替它们另算好存在 ans 里。 */
export function nextDay(ev: EventId, p?: TopicPreview): { date: string; tier: ZongTier; soon?: string; over?: NonNullable<TopicPreview['ans']>['over'] } | undefined {
  if (p?.ans || SLOW_ANSWER.has(ev)) return p?.ans && at0(p.ans);
  const sang = URGENT_SANG.has(ev), i = p?.months.findIndex((x) => (sang ? x.best : x.top)) ?? -1, r = p?.months[i];
  const lead = r && !sang ? leadOf<{ date: string; tier: ZongTier }>(ev, r) : undefined;
  // 修坟、寿木这类快照里不带「最早那天」：往后那个月不止一天的，点进去先写哪天这里不知道，不写
  return i > 0 && !sang && !lead && r!.top > 1 ? undefined : lead ?? r?.best;
}
/** 最上面那几件标题就写着「最近哪天好」：没有预先算好的也当场算出来，不留空。 */
function liveDay(ev: EventId, today: string): { date: string; tier: ZongTier; soon?: string } | undefined {
  try {
    const a = answerAt(ev, today, teasers(ev, today));
    return a && at0(a);
  } catch (error) { console.error('zeri index day failed', ev, error); return undefined; }
}
const nwMd = (d: string) => `<span class="nw">${md(d)}</span>`;
/** 目录右边要先说一声的几天：清明、除夕、大年初一。 */
/** 更早那天为什么没推：装修逢放假、除夕到初三、满月百日冲宝宝（siteSkip 让开的三样）。 */
/** 大陆放假的日子，连着的周末也算。 */
const restHere = (d: string) => ((h) => !!h && !h.work)(publishedHoliday(d, 'cn'));
export const skipSay = (ev: EventId, d: string) => (HOME_WORK.has(ev) && restHere(d) ? '只是那天放假，工人多半不开工' : yearEnd(ev, d) ? (folkDay(d) === '除夕' ? '只是赶上除夕，老辈人多避开；不讲究的可以用' : '只是还在过年；不讲究的可以用') : '只是冲这阵子出生的宝宝');
export function folkDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number), l = Solar.fromYmd(y, m, d).getLunar();
  return l.getJieQi() === '清明' ? '清明' : l.getMonth() === 1 && l.getDay() === 1 ? '大年初一' : l.next(1).getMonth() === 1 && l.next(1).getDay() === 1 ? '除夕' : '';
}
/** 「赶时间」那天逢放假、又要对方上班的：换成往后头一个能办的上班日；目录、按事页同一天。 */
const officeSoon = (x: EventId, s: string): string => (offWork(x, s) ? [s.slice(0, 7), nextMonth(s.slice(0, 7))].flatMap((m) => eventMonth(m, x).days).find((d) => d.date > s && office(d.date) && isGood(d) && tierOf(d) === '平' && !noHourDay(d))?.date ?? s : s);
function indexBody(today: string, all?: Record<string, TopicPreview>, wed?: WedYear): string {
  const gs = EVENT_GROUPS.filter((g) => g.label !== '常用');
  const row = (x: EventId, k = '') => {
    // 最上面那几件只写头一句
    const nian = x === 'jizao' && all && xiaonianOf(today)[0], d = nian ? { date: nian.d } : k && LI.has(x) ? undefined /* 照礼办的不给日期（第二十八轮盲审 j08） */ : nextDay(x, all?.[x]) ?? (k || x === 'jiaqu' ? undefined : liveDay(x, today)), say = k && LI.has(x) ? FOLK_DAY[x]![0].replace('照礼办，', '') : sayOf(x); // 祭灶照小年，和点进去头一张卡一样
    const hours = !k && d && !nian ? ((l) => (/^只有/.test(l) ? `；这天${l}` : ''))(lateSay(judged(x, d.date), x) ?? '') : ''; // 头一天只有一两段能用的，列表里就说（第二十九轮盲审 k10：理发只有 7–9 点）
    const at: { date: string; tier?: ZongTier; soon?: unknown; over?: NonNullable<TopicPreview['ans']>['over'] } | undefined = d, over = at?.over;
    const right = (a: { date: string; tier?: ZongTier }) => `<span class="at"><span class="nw">${md(a.date)}</span><span class="nw"><span class="desc">${folkDay(a.date) || wk(a.date)}${WORK_FIRST.has(x) && office(a.date) ? '<span class="cnh">，工作日</span>' : ''}</span>${a.tier ? seal(a.tier) : '<b class="seal">小年</b>'}</span></span>`;
    const twin = (a: string, b: string) => (over && a !== b ? `${a.replace(/^<span/, `<span data-h="${over.h}" data-d="${today}"`)}${b.replace(/^<span/, '<span data-alt hidden')}` : a);
    const qingAlt = !k && at?.tier && folkDay(at.date) === '清明' && qingOther(x, at.date) ? `介意清明的，用${nwMd(qingOther(x, at.date))}（${tierOf(judged(x, qingOther(x, at.date)))}）` : '';
    const soonSpan = (s0?: unknown, s = typeof s0 === 'string' ? officeSoon(x, s0) : s0) => (typeof s === 'string' ? `赶时间的，${nwMd(s)}${x === 'chuxing' ? `也能走（平）${((n) => (n ? `，不过那天的好钟点${n.replace(/（.*/, '')}` : ''))(nightSay(x, s))}` : x === 'kaoshi' ? '照常去考' : '也能办'}${x === 'chuxing' ? '' : `（平${offWork(x, s) ? `，${offWork(x, s).split('，')[0]}` : ''}）`}` : '');
    return `<li${k}${!k && x !== 'jiaqu' ? ` data-e="${x}"${WORK_FIRST.has(x) && at && office(at.date) ? ' data-wk' : ''}` : ''}><a href="${BASE}/${x}"><b class="nm">${x === 'jiaqu' ? '结婚（婚嫁）' /* 点进去叫「结婚」 */ : esc(labelOf(x))}</b>${twin(`<span class="desc">${x === 'jiaqu' ? '办婚礼或迎亲；只领证的，看「领证」' : typeof at?.soon === 'string' /* 丧事预告里另有一个数字的 soon */ ? `${soonSpan(at.soon)}${!k && x !== 'chuxing' ? qingAlt.replace(/^(?=.)/, '；') : ''}` : nian && xiaonianOf(today)[1] ? `北方廿三过小年；南方多在廿四，${nwMd(xiaonianOf(today)[1].d)}` : x === 'kaoshi' && !k ? '能自己约的看这天；定好了的照常去' : qingAlt ? qingAlt : esc(k ? x === 'kaiye' ? `${say.replace(/；想挑日子的也按这一项看$/, '')}；挂招牌、试营业也看这一项` : say : ECHO.has(x) ? hours.replace(/^[；，。]/, '') : `${say.split(/[；。]/)[0]}${hours}`)}</span>`, `<span class="desc">${soonSpan(over?.soon) || (ECHO.has(x) ? '' : esc(k ? say : say.split(/[；。]/)[0]))}</span>`)}${at ? twin(right(at), over ? right(over) : '') : x === 'jiaqu' ? '<span class="at"><span class="desc">按生肖看 ›</span></span>' : ''}</a></li>`;
  };
  const next = nextMonth(today.slice(0, 7));
  const to = (t: MonthTopic) => `${BASE}/${t.slug}${t.cert ? (wed ? `/${monthTo(t, today, wed)}` : '') : t.as ? `/${(all?.[t.ev]?.ans?.date ?? next).slice(0, 7)}` : `/${next}`}`;
  const groups = gs.map((g, i) => {
    const ids = g.ids.filter((x) => !HIDDEN_EVENTS.includes(x));
    // 城里人少用的几类先收起（r38-9：打开一长条「定磉立柱础」）；搜到、点类别时打开
    return `<details class="grp" id="g${i}"${COLD.test(g.label) ? '' : ' open'}><summary><h2>${esc(g.label)}</h2><small>${ids.length} 件${COLD.test(g.label) ? `：${ids.slice(0, 3).map((x) => labelOf(COLD_LEAD[g.label]?.[ids.indexOf(x)] ?? x)).join('、')}等` : ''}</small></summary><ul class="events">${ids.map((x) => row(x, ` data-k="${esc(wordsOf(x))}"${NOT_WORDS[x] ? ` data-no="${NOT_WORDS[x]}"` : ''}`)).join('')}</ul>${g.ids.includes('jiaqu') ? `<p class="go2" data-on="jiaqu"><a class="ml" href="${to(MONTH_TOPICS.find((t) => t.cert)!)}">只去民政局领证，看哪个工作日 ›</a></p>` : ''}${g.label === '宝宝' ? `<p class="go2" data-on="manyue|bairi"><a class="ml" href="${NAMING[1]}">给宝宝起名 ›</a> <a class="ml" href="${APP}#/today?jia=1">家有孕妇，看今天胎神在哪 ›</a></p>` : ''}${g.label === '丧葬' ? `<p class="go2" data-on="anzang|chubin|rulian|chengfu|chuling|anling"><a class="ml" href="${ZUOQI[1]}">头七到七七、百日、周年是哪天 ›</a></p>` : ''}</details>`;
  });
  return `${hero('按事看吉日', `${PICK_COUNT} 件事，点开看最近哪天好。${BOOKS_N}择日书合看，不用登录。`, [], `<form class="find" role="search" hidden><input type="search" name="q" placeholder="搜一件事，如提车、面试" aria-label="搜一件事" autocomplete="off" enterkeyhint="search"><p role="status"></p></form><script>document.querySelector('.find').hidden=false</script>`)}<div class="in">
<section class="card season"><h2>常看的几件，最近挑哪天</h2><ul class="events">${TOP_EVENTS.map((x) => row(x)).join('')}${row('jiaqu')}<li><a href="${to(MONTH_TOPICS.find((t) => t.cert)!)}"><b class="nm">领证</b><span class="desc">去民政局登记，哪个工作日好</span><span class="at"><span class="desc">按生肖看 ›</span></span></a></li></ul>${legend('')}
<h2>过年前后</h2>${chips([...(xiaonianOf(today).length ? [['小年祭灶', `${BASE}/jizao`] as [string, string]] : []), ...Object.entries(SEASON).map(([s, l]): [string, string] => [l, `${BASE}/${s}`]), ['过年每天做什么', `${APP}#/guonian`]])}<h2>按月看</h2>${chips([...MONTH_TOPICS.map((t): [string, string] => [t.name, to(t)])])}</section>
<nav class="jump" aria-label="按类别跳转"><ul class="chips">${gs.map((g, i) => `<li><a href="#g${i}">${esc(g.label)}</a></li>`).join('')}</ul></nav>
${groups.join('\n')}
<section class="grp" id="only" hidden><ul class="events">${MONTH_TOPICS.filter(monthOnly).map((t) => `<li data-k="${esc(ONLY_WORDS[t.slug])}"><a href="${to(t)}"><b class="nm">${esc(t.name)}</b><span class="desc">看最近哪天好，也能换别的月份</span>${t.as && all?.[t.ev]?.ans ? `<span class="at"><span class="nw">${md(all[t.ev].ans!.date)}</span><span class="nw"><span class="desc">${wk(all[t.ev].ans!.date)}</span>${seal(all[t.ev].ans!.tier)}</span></span>` : ''}</a></li>`).join('')}${Object.entries(SEASON).map(([s, l]) => `<li data-k="${SEASON_WORDS[s as SeasonId]}"><a href="${BASE}/${s}"><b class="nm">${l}</b><span class="desc">${s === 'kaigong' ? '年后哪天开工、几点开门' : '年前回家、年后返程各看一天'}</span></a></li>`).join('')}${ELSE.map(([n, u, say, k]) => `<li data-k="${k}"><a href="${u.startsWith('/') ? u.replace('@MAY', `${+today.slice(0, 4) + (today.slice(5) > '05-20' ? 1 : 0)}-05`).replace('@FEB', `${+today.slice(0, 4) + (today.slice(5) > '02-14' ? 1 : 0)}-02`) : `${APP}${u}`}"><b class="nm">${n}</b><span class="desc">${say.replace('@YA', () => { const d = weiYa(today); return `${md(d)}（${wk(d)}）`; })}</span></a></li>`).join('')}</ul></section>
<ul id="hints" hidden>${HINTS(today)}</ul>
${lifeCard()}
<section class="card" id="zero" hidden><h2>没找到，换种说法试试</h2><p>比如「装修」「搬家」「理发」。这里只列要挑日子的事；平常的小事，到黄历里搜一下，看今天行不行、几点好。</p><p><a class="btn" id="zhao" href="${APP}#/pick">到黄历里找 ›</a></p><p>要挑日子的，先看这几件常办的：</p>${chips([...TOP_EVENTS.map((x): [string, string] => [labelOf(x), `${BASE}/${x}`])])}<p><a class="ml" href="${BASE}/qiuyi">看病、手术，听医院安排 ›</a></p><p><a class="ml" href="/huangli/#baishi">家里办白事 ›</a></p><p><a class="ml" href="/support#cancel">会员、取消订阅、退款，看帮助 ›</a></p></section>
</div>
<script>wgOver();${FIND.replace('@@N@@', String(gs.length))}</script>`;
}
const COLD = /营造工序|修坟寿材|农事|畜牧/;
/** 收着的类别写三件常问的，不点开也知道里面有什么（第二十九轮盲审 k22：封顶、围墙藏在「营造工序」里）。 */
const COLD_LEAD: Record<string, EventId[]> = { 营造工序: ['gaiwu', 'zhuqiang', 'shuzhu'] };
/** 第二十五轮盲审（教师编、买设备、搬工厂都搜不到）：各行各业常说的 640 个词和黄历程序逐个对过，程序认得、这里落空的补在这里，叫法照程序指的那一件。 */
const SAID: Partial<Record<EventId, string>> = {
  anji: '制冰机 冰箱 装冰箱 刷卡机 咖啡机 设备 买设备 进设备 设备进场 设备安装 装设备 买机器 进机器 装机器 试机 调试设备 装电梯 装太阳能', qiyue: '收铺 拍卖 竞拍 签铺 签铺面 铺面 谈铺面 找铺面 铺位 商铺 店面 门面 设备 买设备 进设备 租厂房 租厂 租仓库 租车间 租办公室 装货 送货 装柜 装集装箱 货柜 接手店铺 签订单 签大单 签协议 续约 续签 投资',
  kaiye: '开仓库 新仓库 仓库启用 仓库投用 启用仓库 开业 开张 投产 试产 量产 新厂开业 工厂开业 复工 分店开业 开餐馆 五金店 五金 开诊所 开公众号 重新开业 软开业 开标 上市', xiuzao: '建厂 建厂房 盖厂房 修院子 盖楼 起楼 建楼', cangku: '租仓库 搬仓库 换仓库 仓库搬迁 ~开仓库 ~新仓库 ~仓库启用',
  banjia: '搬进店里 店铺入伙 拜神入伙 搬工厂 工厂搬迁 搬厂房 搬仓库 换仓库 仓库搬迁 搬车间 搬去外地', chuhuo: '请财神 供财神 安财神 摆财神 财神 财神爷 供关公 请关公', jisi: '请财神 供财神 安财神 摆财神 财神 财神爷 供关公 请关公 接神 送寒衣 寒衣节', yanke: '散伙饭 毕业聚会 毕业聚餐 店庆 周年庆 毕业 毕业典礼 毕业酒 聚会 谢师宴 庆功宴',
  maifang: '买屋 买公寓 买婚房 给儿子买婚房 给女儿买房 给孩子买房 买房子', anmen: '卷帘门 装卷帘门 卷闸门',
  shangren: '上岗 返工 招学徒 公示 选岗 递补', ruxue: '上小学 转学 插班 升学 报到 开学报到', zhuanglian: '买婚戒 婚戒 对戒', shangliang: '上大梁 架大梁 架梁', jiaqu: '送日子 送日头 送日 看日子 请期 选日子 出嫁 发请帖 发喜帖 请帖 喜帖 嫁女 嫁女儿 娶儿媳 娶媳妇 娶亲 娶老婆 娶妻 讨老婆 ~提亲 ~上门提亲 ~去提亲 婚车 订婚车 租婚车', dinghun: '提亲 上门提亲 去提亲', gaiwu: '圈梁 浇圈梁 浇筑楼板 浇楼板 打楼板 封顶大吉 楼顶浇筑 浇筑楼顶 浇顶 浇楼顶 楼面浇筑 倒顶', kaigou: '下水道 做下水道 装下水道 排下水道', chuanjing: '钻井 打水井 打机井', zhuqiang: '围挡 打围挡 做围挡', dongtu: '放线 定位放线 化粪池 挖化粪池 做化粪池 挖机 挖机进场', chuxing: '回美国 回英国 回加拿大 回澳洲 回欧洲 回日本 回新加坡 ~发货 ~出货 ~装货 ~装柜 ~装集装箱 ~货柜', anchuang: '小床 婴儿床 换小床 压床 装婚床 买婚床 挪婚床', yangzi: '上门女婿 入赘 领养', titai: '理胎发', manyue: '办酒 摆酒 办酒席', bairi: '办酒 摆酒 办酒席', qiusi: '试管 做试管 移植 促排 冻卵 胚胎移植',
  zhuangxiu: '装窗 装窗帘 挂窗帘 打孔 钻孔 定制柜 全屋定制 装柜子', xiuchu: '装厨房 改厨房', xiuqiao: '铺路', zaizhong: '移树 种果树 种瓜 下种 施肥', zaihua: '种果树 种瓜', famu: '修剪树 修树', zaochuan: '买船 开船 新船下水', gaizang: '移坟 挪坟', qifu: '拜文昌 拜孔子 孔庙 求姻缘 拜月老 斋戒 吃素 化太岁 谢太岁', shezhai: '做道场',
  rucang: '晒谷', maizhu: '养猪 抓猪仔 买猪仔', diaoyu: '打鱼 放鱼苗', gemi: '养蜂 分蜂', qiuyi: '吃药 催产',
};
/** 第十五轮盲审：搜了落空、或只出了不相干的那件。 */
const EXTRA: Partial<Record<EventId, string[]>> = {
  ruxue: ['报名', '补习', '补习班', '兴趣班'],
  chuling: ['孝满', '满孝', '除孝', '脱孝', '脱服', '除服'],
  shigu: ['二次葬'], gaizang: ['二次葬', '祖坟', '做风水', '修墓', '修祖坟', '修祖墓', '修墓地', '整修墓地', '修缮墓地', '修缮祖坟', '重修祖坟', '修坟墓', '维修坟墓'], gaiwu: ['换屋顶'], xiuzao: ['换屋顶', '起造', '竖造', '造屋', '起屋', '起房子', '造房子', '建别墅', '盖别墅', '砌墙'], chuhuo: ['安神位', '安神', '归火', '神明', '神明厅', '神桌', '神台', '神枱', '祖先牌位', '公妈', '拜拜', '安地主', '装地主', '地主公', '安土地公', '请土地公', '门口土地', '安门口土地'], jisi: ['神明', '拜拜', '土地公', '拜土地公', '福德正神', '土地公生日', '七月半', '中元', '做牙', '头牙', '尾牙', '天公', '拜天公', '天公生', '拜祖', '拜祖先', '拜佛'], qifu: ['神明', '拜拜', '发财', '安太岁', '拜太岁', '犯太岁', '点太岁灯'], xiuchu: ['翻新厨房', '翻修厨房'], anmen: ['换防盗门', '防盗门', '入户门', '换入户门'],
  yanke: ['同学会', '大寿', '办寿', '老人生日', '春酒', '请春酒', '生日酒', '给老人过生日', '过生日', '生日', '生日聚会'], zuoce: ['修厕所', '翻新厕所'], anji: ['换油烟机', '装油烟机', '换空调'],
  shoucai: ['收债', '收货款', '结货款', '发财', '赚钱'],
  kaiye: ['公司登记', '公司设立登记', '设立登记', '设立公司', '营业登记', '商业登记', '工商登记', '工商注册', '公司注册', '成立公司', '公司成立', '注册公司', '办执照', '营业执照', '领执照', '开公司', '试营运', '试业', '开舖', '铺头', 'shop', 'open shop', 'opening', 'store', 'business'], qiyue: ['录用', '录用通知', '三方协议', '签三方', '三方', '就业协议', '劳动合同', '签劳动合同', '签offer', 'offer', '融资', '加盟', '入股', '家具', '买家具', '沙发', '买沙发', '家电', '买家电', '设备', '买设备', '大件', 'contract', 'sign'],
  duanru: ['断母乳', '回奶', '离乳'], titai: ['剪胎发', '剪胎毛', '胎毛笔'], maifang: ['学区房', '买学区房', 'closing', 'close', '收楼', '交割', 'settlement'],
  kaoshi: ['sat', '升学', '事业单位', '事业编', '考编', '教师编', '教师招聘', '教招', '特岗', '特岗教师', '考教师', '教师资格', '教师资格证', '教资', '试讲', '说课', '结构化面试', '国考', '省考', '考公', '选调', '选调生', '三支一扶', '军队文职', '笔试', '资格复审', '校招', '秋招', '春招', '群面', '复试', '考研', '考证'], shangren: ['事业单位', '教师招聘', '编制', '入编', '报到证'],
  zhuangxiu: ['旧房改造', '老房改造', '旧屋改造', '老屋翻新', '老房翻新', '二手房装修', '厨房改造', '卫生间改造', '拆旧', '拆除', '砸墙', '敲墙', '换窗', '换窗户', '贴壁纸', '贴墙纸', '拆墙', 'renovation', 'renovate'], banjia: ['搬出去', '搬新厝', '入新厝', '搬出租屋', '归火', '家具', '家具进场', '搬家具', '组屋', '办公室搬迁', '办公室搬家', '公司搬迁', 'condo', 'hdb', 'bto', 'move', 'moving', 'house moving'], jiaqu: ['完婚', '成婚', 'wedding', 'marriage'], chuxing: ['出去玩', '去玩', 'travel', 'trip', '订酒店'],
  zaizhong: ['养花', '种花', '盆栽', '换盆', '绿植', '养绿植', '移盆', '多肉', '养多肉', '花草', '买花', '移栽'], zaihua: ['养花', '种花', '嫁接', '扦插'], saomu: ['祖坟', '祭祖', '清明节', '挂纸', '过纸', '挂青', '七月半', '中元'], caiyi: ['做旗袍', '旗袍', '做西装', '订做衣服', '改衣服'], kaitang: ['养鱼', '鱼塘', '挖鱼塘'], anchuang: ['儿童房', '婴儿房', '婴儿床', '分房睡', '分床', '搬房间', '换房间'], pochou: ['打墓', '开坟', '挖墓'], dinghun: ['过礼', '过定', '换戒指', '送日子', '送日头', '请期', '看日子'], libei: ['安碑', '竖碑'], anzang: ['造葬', '埋人', '入土', '做风水', '入塔', '上山', '出葬'], dongtu: ['开工动土', '动土开工', '起基', '竖造'], shangliang: ['竖造'], shuzhu: ['竖造'], chubin: ['移灵', '上山', '出葬', '送葬', '起灵'], jizao: ['送神', '送灶', '灶神', '谢灶', '辞灶'], qiuyi: ['剖腹产', '剖宫产', '出院', '住院'], titou: ['剪指甲'],
};
/** 搜到了先说一句怎么看：和 App 选日子同一份说明（第十五轮盲审：搜「沙发」「进货」出来两件，不知道看哪件）。只说 App 里才有的那几处的不带。 */
/** 下一个尾牙（腊月十六）。 */
const weiYa = (today: string) => { let d = today; while (dayFacts(d).lunarLabel !== '腊月十六') d = plus(d, 1); return d; };
const MY_HINTS: [string, string][] = [
  ['提亲 上门提亲 去提亲', '头一回上门提亲，看「订婚定亲」；办婚礼的日子，看「结婚」'],
  ['发货 出货 装货 送货 货柜', '「{q}」一般不用挑日子；真想挑一天，签单看「签约交易」，货上路看「出行远行」'],
  ['装柜 装集装箱', '货装集装箱，一般不用挑日子；真想挑一天，签单看「签约交易」，货上路看「出行远行」。装柜子看「室内装修」'],
  ['开仓库 新仓库 仓库启用 仓库投用 启用仓库', '新仓库启用，看「开业开张」；要建、要修仓库的，看「造修仓库」'],
  ['换仓库 搬仓库 仓库搬迁', '搬到新仓库那天，看「搬家入宅」；新仓库要建、要修的，看「造修仓库」'],
  ['公示 选岗 递补', '「{q}」的时间由单位定，不用挑；入职报到，看「上任入职」'],
  ['婚车 订婚车 租婚车', '婚车跟着婚期走，看「结婚」那天几点接亲'],
];
/** 搜节日的，先说那天是几号（第三十轮盲审 m02：搜「拜天公」「清明」只看到另挑的好日子，容易记错）。 */
const FEST_HINTS = (today: string): [string, string][] => { const y = +today.slice(0, 4), day = (l: string) => { let d = today; while (dayFacts(d).lunarLabel !== l) d = plus(d, 1); return d; }, at = (d: string) => `${+d.slice(0, 4) > y ? `${d.slice(0, 4)}年` : ''}${md(d)}（${wk(d)}）`, t = day('正月初九'), q = qingmingDay(today); return [
  ['拜天公 天公诞 天公生 玉皇诞 正月初九', `拜天公是${at(t)}，正月初九；多在前一夜 11 点起拜，照习俗来，不用另挑`],
  ['拜财神 财神 接财神 迎财神 财神生日', `迎财神多在正月初五（${at(day('正月初五'))}），照习俗来，不用另挑`],
  ['接神 迎神 送神 接老爷 落天', `送神多在腊月廿四（${at(day('腊月廿四'))}），接神多在正月初四（${at(day('正月初四'))}），是闽南、潮汕、台湾一带的习俗，不用另挑`],
  ['清明 清明节 清明扫墓', `清明是${at(q)}，照习俗去，不用另挑；想错开人多的，再看下面`],
]; };
const HINTS = (today: string) => [...FEST_HINTS(today), ...MY_HINTS].map(([w, s]) => `<li data-w="${w}">${s}</li>`).join('') + ALIAS.filter((a) => a.note && a.to.length && !/今日页|点进去|下面这几天|「我的」|搜「|九宫格/.test(a.note)).map((a) => `<li data-w="${esc(a.words.filter((w) => !a.note!.replace('「婚嫁」', '「结婚」').includes(`按「${w}」看`) /* 「结婚」的日子按「结婚」看，等于没说（第二十九轮盲审 k26） */).join(' '))}">${esc(a.note!.replace('参考「婚嫁」', '看「领证」').replace('「婚嫁」', '「结婚」').replace('年后开工、复工看「开业开张」', '年后开工、复工看「开工吉日」').replace('。记下是哪天，到时提醒你带材料', '') /* 官网这里没处记 */)}</li>`).join('');
/** 搜索认的现代说法：和选日子的搜索同一份对照表（乔迁、提车、面试……）。 */
const wordsOf = (id: EventId) => [...new Set([...EVENT_GROUPS.filter((g) => g.label !== '常用' && g.ids.includes(id)).flatMap((g) => (g.label === '丧葬' ? ['丧葬', '殡葬'] : [g.label])) /* 「丧葬」这类组名也搜得到 */, ...(EXTRA[id] ?? []), ...(SAID[id]?.split(' ') ?? []), ...Object.keys(EN).filter((w) => EN[w] === id && w.length > 3), ...(id === 'yanke' ? ['升学宴', '祝寿', '过寿', '寿宴', '过生日', '生日宴', '周岁', '抓周', '周岁宴'] : id === 'kaiye' ? ['*店', '开网店', '开小店', '开业大吉', '招牌', '挂招牌', '门头', '店招', '挂牌', '试营业'] : id === 'dinghun' ? ['相亲', '见家长', '提亲'] : id === 'jiaqu' ? ['嫁娶', '接亲', '迎亲', '办酒'] : id === 'qiyue' ? ['签字'] : id === 'banjia' ? ['移居', '搬回', '搬回旧房', '搬回去'] : id === 'qiusi' ? ['备孕', '生孩子'] : id === 'namao' ? ['宠物', '养宠物', '买猫', '领猫', '小猫', '猫咪', '买猫咪'] : id === 'naquan' ? ['宠物', '养宠物', '买狗', '领狗', '小狗', '狗狗', '买狗狗'] : id === 'xiezhen' ? ['照相', '拍写真', '证件照', '全家福'] : id === 'chubin' ? ['火化', '火葬', '追悼会', '告别仪式'] : id === 'anzang' ? ['骨灰', '骨灰安放', '落葬'] : id === 'manyue' ? ['满月'] : id === 'shangren' ? ['招人', '招聘', '招员工', '新员工入职', '跳槽', '新工作'] : id === 'jizao' ? ['小年'] : id === 'chuxing' ? ['过年出行', '春节出行'] : id === 'zhuangxiu' ? ['贴砖', '打柜子'] : id === 'kaoshi' ? ['公考', '申论', '选调生', '三支一扶', '四级', '六级', '四六级', '考编'] : id === 'maiqin' ? ['养鸡', '养鸭'] : []), ...(EVENT_TERMS[id] ?? []), ...ALIAS.filter((a) => a.to.includes(id)).flatMap((a) => (a.to[0] === id ? a.words : a.words.map((w) => `~${w}`) /* 顺带指过来的，排在正主后面 */))])].filter((w) => (id !== 'chubin' || w !== '下葬' /* 下葬先看安葬 */) && !/离职|辞职|健身/.test(w) /* 书里没有对应的事 */).join(' ');
/** 只有按月页的两件（提车、领证）：目录里不占一行，搜得到。 */
const ONLY_WORDS: Record<string, string> = { tiche: 'car buy a car 提车 拿车 牵车 买车 新车 接车 交车 车 提新车 买新车 买新能源车 买二手车', lingzheng: 'marriage certificate 领证 领结婚证 登记 结婚登记 扯证 民政局 注册 注册结婚 结婚注册' };
/** 过年前后那两页：平时在「常看的」那张卡里，一搜就收起来，另放一份搜得到（第九轮盲审）。 */
const SEASON_WORDS: Record<SeasonId, string> = { kaigong: '开工 年后开工 初八开工 复工 开年 开门 年后开门 开市', 'chunjie-chuxing': '春节 春节回家 春节回国 chinesenewyear lunarnewyear springfestival cny 正月出行 春节出行 过年出行 年后返程 返程 年前回家 回家过年 过年回家 回国过年 过年回国 过年回老家 过年机票 过年车票 春运 春运抢票 年后出门 返乡 ~回国 ~机票 ~火车票 ~回老家' };
/** 不是挑日子、可常有人来这里搜的：直接指到黄历里那一处（第十三轮盲审：搜「起名」「头七」「今天」「除夕」都落空）。 */
const ELSE: [string, string, string, string][] = [
  ['初一十五、初二十六提醒', '#/tixing?to=moon', '前一晚提醒，也能订到日历；做牙拜初二、十六', '初一 十五 初一十五 吃斋 斋日 初二 十六 初二十六 初二、十六 做牙 土地公 拜土地公'],
  ['神诞是哪几天', '#/tuisuan/shendan', '观音、妈祖、关公、财神、文昌等都查得到', '拜文昌 文昌诞 文昌帝君 文昌生日 文昌帝君诞 拜孔子 孔庙 孔子诞 孔子生日 神诞 佛生日 佛祖生日 天公生 妈祖 天后 观音诞 观音生日 妈祖诞 关公诞 财神诞 财神生日 菩萨生日 神明生日 佛诞'],
  ['做七的日期', '#/tuisuan/zuoqi', '过世的人头七到七七、过世百日、周年是哪天', '做七 头七 二七 三七 五七 七七 断七 尾七 满七 百日祭 周年 忌日 百日 烧七 对年 三周年 撤灵'],
  ['圆坟', '#/tuisuan/zuoqi', '照习俗在下葬后第三天，不用挑日子；头七、百日是哪天，点进去算', '圆坟 复山 三天圆坟 复三'],
  ['祠堂、公厅上梁', `${BASE}/shangliang`, '和自家上梁看同一件；冲不冲看主事的那位', '祠堂 宗祠 家庙 公厅 祠堂上梁 公厅上梁 宗祠上梁 家庙上梁'],
  ['祠堂、家庙动工', `${BASE}/xiuzao`, '动工看「修造起房」', '祠堂 宗祠 家庙 修祠堂 建祠堂 盖祠堂 祠堂动工 祠堂落成 建寺庙 修庙 修寺庙'],
  ['神主、牌位进祠堂', `${BASE}/chuhuo`, '和请神位、移香火一样看', '进主 晋主 入祠 进祠 点主 神主 牌位进祠 祖先牌位 祠堂落成'],
  ['养鱼、买鱼、摆鱼缸', '#/today', '平常小事，不用挑日子；挖鱼塘的，看「开池塘」', '养鱼 买鱼 鱼缸 摆鱼缸 水族箱 金鱼'],
  ['买手机、电脑、家电', `${BASE}/qiyue`, '不用挑日子，想买就买；真想挑一天，按「签约交易」看', '手机 买手机 换手机 电脑 买电脑 换电脑 家电 买家电 换家电 空调 买空调 冰箱 买冰箱 电视 买电视 洗衣机 买洗衣机 平板 耳机'],
  ['冲生肖、属相', '#/today', '今天冲哪个生肖、谁要避一避，看今天这一页；日子定了的，点开要办的那件事，就能看到那天冲谁', '冲 相冲 犯冲 冲煞 煞方 生肖 属相 冲生肖 冲太岁 冲鼠 属鼠 冲牛 属牛 冲虎 属虎 冲兔 属兔 冲龙 属龙 冲蛇 属蛇 冲马 属马 冲羊 属羊 冲猴 属猴 冲鸡 属鸡 冲狗 属狗 冲猪 属猪'],
  ['本命年、流年', '#/tuisuan/benming', '填生日，看今年和你的属相合不合', '本命年 流年 犯太岁 值太岁 本命'],
  ['想问一件事成不成', '#/tuisuan/xiaoliuren', '用小六壬掐一课，每天免费 1 次', '小六壬 算卦 占卜 算命 起卦 卜卦 问卦 占卦 求卦 问事 测吉凶 运势 运气 找东西 丢东西 失物'],
  ['宠物走丢', '#/tuisuan/xiaoliuren', '先去附近找、贴寻物启事；心里没底的，用小六壬掐一课，每天免费 1 次', '宠物走丢 宠物丢了 走丢 走失 狗丢了 猫丢了 狗走丢 猫走丢 狗狗走丢 猫咪走丢 找猫 找狗 丢猫 丢狗'],
  ['宠物去世', '#/today', '不用挑日子', '宠物去世 狗狗去世 猫咪去世 狗去世 猫去世 狗死了 猫死了 宠物火化 埋狗 埋猫'],
  ['书桌、文昌位', '#/tuisuan/wenchang', '填生日，看文昌在哪一方、书桌放哪边', '文昌 文昌位 书桌 书桌朝向 书房 摆书桌 学习桌'],
  ['家里的风水、方位', '#/tuisuan/wojia', '点大门朝哪边，看书桌、床头放哪边，哪边先别动工', '风水 看风水 家居风水 方位 布局 九宫格 飞星 床头 床头朝向 房子坐向'],
  ['大门开哪边', '#/tuisuan/menshui', '按房子朝向，看几部书怎么说大门和水路', '大门 大门朝向 大门方位 门向 开门方向 水路 朝向 坐向'],
  ['房子朝向合不合日子', '#/tuisuan/zuoxiang', '某一天和你家朝向合不合，看几部书怎么说', '朝向 坐向 坐山 三煞 罗盘'],
  ['今年房子哪一方先别修', '#/tuisuan/xiufang', '看今年哪一方能动工', '方位 动土方位 修方 三煞 太岁方'],
  ['利年、利月', '#/tuisuan/donggong', '三年里哪个月适合动工', '利年 大利年 利月 哪年盖房 今年能不能盖房'],
  ['灶口朝哪边', '#/tuisuan/anzao', '灶口朝哪、灶放哪边', '灶台朝向 灶口 厨房方位 厨房风水 方位'],
  ['接亲朝哪边、床怎么摆', '#/tuisuan/yingqin', '看几部书怎么说', '接亲方向 迎亲方位 喜神 床头朝向 床朝向'],
  ['眼皮跳、耳朵热', '#/tuisuan/zhanyan', '老话怎么说，选一下就能看到', '眼皮跳 眼跳 左眼跳 右眼跳 耳鸣 耳热 打喷嚏 喜鹊叫 兆头'],
  ['小儿关煞', '#/tuisuan/guansha', '老人说孩子「犯关」，看看书上怎么说', '关煞 小儿关煞 犯关 过关'],
  ['按生日看星宿', '#/tuisuan/suyao', '本命宿是哪一宿，两人合不合', '宿曜 星宿 本命宿 二十八宿'],
  ['离婚、办离婚手续', '#/today', '不用挑日子；照约好的那天去办', '离婚 办离婚 协议离婚 离婚登记 离婚手续 离婚证 领离婚证'],
  ['朋友聚会、聚餐', '#/today', '平常吃饭、聚会不用挑日子；摆酒请客，看「宴客开席」', '聚会 朋友聚会 同事聚会 吃饭 请吃饭 聚餐 约饭'],
  ['摆收银台', `${BASE}/kaiye`, '平常摆就好，不用挑日子；想讨彩头的，跟开业挑同一天', '收银台 收银 摆收银台 收银机'],
  ['这一周哪天办什么', '#/zhou', '常办的几件事，往后 7 天各挑哪天', '周末 这周末 这周 这个星期 本周 下周 一周'],
  ['平常小事', '#/today', '不用挑日子；想讲究的，看今天的宜忌和钟点', '跑步 相亲 见网友 晨跑 夜跑 单车 自行车 骑自行车 买自行车 骑摩托 浇花 进原料 验厂 换厂长 停工 发红包 预订会 买股票 炒股 买基金 买彩票 彩票 刮刮乐 申请专利 填志愿 返校 见父母 纪念日 清洗空调 验车 打小人 放生 受戒 皈依 打药 灌溉 配种 杀猪 宰猪 阉猪 放牧 打猎 做腊肉 文身 纹身 医美 串门 探病 游泳 断舍离 扔东西 写遗嘱 立遗嘱 送走猫 挂钟 学走路 囤货 促销 双十一 双11 双十二 双12 清仓 报税 辞职 离职 漏水 通下水道 除甲醛 换灯 家长会 补课 寄件 寄快递 寄东西 寄护照 取快递 送礼 送东西 遛狗 买菜 逛街 约会 表白 洗车 修车 健身 减肥 戒烟 晒被子 剃须 刮胡子 晒书 存钱 挂画 挂镜子 路演 试吃 首映 纹身 上户口 注册商标 看电影 唱歌 睡觉'],
  ['办签证、护照', `${BASE}/chuxing`, '递材料、等批不用挑日子；动身那天看「出行远行」', 'visa passport 护照 办护照 换护照 签证 办签证 递签 港澳通行证'],
  ['关店、停业', `${BASE}/qiyue`, '不用挑日子；转让、退租要签合同的，看「签约交易」', '关店 关门 停业 歇业 撤店 关张 倒闭 收店 退店 店不开了 注销公司'],
  ['发工资', '#/today', '到日子照常发，不用挑日子', '发工资 发薪 发薪水 发奖金'],
  ['直播', `${BASE}/kaiye`, '平常开播天天都行；头一场看「开业开张」', '直播 开直播 直播带货 开播'],
  ['打扫、开荒保洁', `${BASE}/banjia`, '不用挑日子；打扫好了搬进去，看「搬家入宅」', '打扫 打扫新房 打扫卫生 打扫屋子 收拾屋子 收拾新房 收拾房子 搞卫生 保洁 开荒保洁 开荒'],
  ['开火做饭', `${BASE}/anzao`, '租房的，搬进去当天开火就行；装新灶、换灶台，看「安灶」', '开火 开火做饭 头一回开火 第一次开火'],
  ['猫狗绝育、打疫苗', '#/today', '听兽医的，不用挑日子', '绝育 猫绝育 狗绝育 打疫苗 驱虫 宠物医院 兽医'],
  ['杨公忌、四离四绝、伏断日', '/huangli/#method', '这些忌日怎么算进等级，见「方法与依据」', '杨公忌 四离 四绝 四离四绝 伏断 伏断日 金神七煞 忌日 十恶大败 月忌'],
  ['宝宝打疫苗', '#/today', '照接种本上约的日子去，不用挑', '疫苗 打疫苗 打预防针 预防针 接种 宝宝体检'],
  ['给宝宝起名', '#/tuisuan/qiming', '填上姓和生日，帮着配名字', '起名 取名 名字 改名 起名字 取名字 宝宝起名 宝宝取名'],
  ['尾牙、做牙', `${BASE}/jisi`, '尾牙是@YA；初二、十六做牙，几点拜也写着', '尾牙 头牙 做牙 牙祭 打牙祭 初二十六 初二 十六 拜土地公'],
  ['日课单', '/huangli/#pro', '几件事各挑一天，排成一张单，能打印、存图', '日课 日课表 日课单 择日单 日子单 择日师 日师'],
  ['过年每天做什么', '#/guonian', '腊八到元宵，哪天做什么', '过年 春节 除夕 大年初一 年初一 尾牙 年三十 大扫除 扫尘 年夜饭 团年饭 团圆饭 贴春联 贴对联 贴福字 封年 收工 守岁 元宵 初五 迎财神 拜年 过年安排 拜天公 天公生 正月初九 初九 接神 迎神 送神 接财神 拜财神 财神 newyear chinesenewyear lunarnewyear springfestival cny'],
  ['今天、明天的宜忌', '#/today', '今天宜什么、忌什么、几点好；往后翻一页就是明天', '黄道吉日 黄道日 万年历 今日宜忌 明天 明日 后天 明天宜忌 今天 今日 运势 今日运势 宜忌 黄历 老黄历 吉时 时辰'],
  ['生孩子、出院', '#/today?jia=1', '听医生的，不用挑日子；填预产期，算满月、百日是哪天', '剖腹产 剖宫产 顺产 生孩子 生宝宝 生娃 出院 预产期 坐月子 出月子 待产 怀孕 孕妇 月子中心 挪窝 满月挪窝 办出生证 出生证 出生证明'],
  ['胎神在哪', '#/today?jia=1&yun=1', '勾上「家有孕妇」，每天写明胎神在哪、哪里先别动', '胎神 孕妇 怀孕 安胎 动胎气 胎气 钉钉子 敲钉子'],
  ['解梦', '#/tuisuan/jiemeng', '梦见什么，古书怎么说', '解梦 梦见 做梦 周公解梦'],
  ['2月14日领证', `${BASE}/lingzheng/@FEB`, '那天民政局上不上班、日子好不好，那个月各生肖挑哪天', '214 二一四 情人节 2月14日 2月14 情人节领证 214领证'],
  ['5月20日领证', `${BASE}/lingzheng/@MAY`, '那个月十二个生肖各挑哪天；就图好记的，照常去', '520 521 五二零 我爱你'],
  ['两人属相相冲', `${BASE}/jiaqu#chong`, '能结婚。选好两人生肖，冲你们的日子会避开', '属相相冲 生肖相冲 属相不合 生肖不合 八字不合 相冲能结婚吗 鼠马相冲 牛羊相冲 虎猴相冲 兔鸡相冲 龙狗相冲 蛇猪相冲 马鼠相冲 羊牛相冲 猴虎相冲 鸡兔相冲 狗龙相冲 猪蛇相冲 兔和鸡 鸡和兔'],
  ['八字合婚', '#/tuisuan/hehun', '按两人生日看合不合', '合婚 八字 合八字 属相合不合 生肖配对'],
];
/** 目录页的搜索与开合（r33-9）：只在本页筛，不发给服务器；没有脚本时不显示搜索框。空格去掉、繁体先换成简体再比；名字对上的排在前面。 */
const FIND = `(function(){var f=document.querySelector('.find'),q=f.q,o=f.querySelector('p'),g=[].slice.call(document.querySelectorAll('.grp')),was=g.map(function(d){return d.open}),box=g[0].parentNode,end=g[g.length-1].nextSibling,lis=g.map(function(d){return [].slice.call(d.querySelectorAll('li'))}),rest=document.querySelectorAll('.jump,.season'),zero=document.getElementById('zero'),H0=zero.querySelector('h2').textContent,B0=document.getElementById('zhao').textContent,M='@@MAP@@';
function norm(s){return s.toLowerCase().replace(/[\\s。，、；：？！.,;:?!]+/g,'').replace(/[\\u3400-\\u9fff]/g,function(c){for(var i=1;i<M.length;i+=2)if(M[i]===c)return M[i-1];return c})}
var life=document.getElementById('qiuzhu');function run(){var v0=q.value;if(life){life.hidden=!@@LIFE@@.test(v0.replace(/\\s/g,''))||/[\\u68a6\\u5922]/.test(v0);if(!life.hidden){rest.forEach(function(x){x.hidden=true});g.forEach(function(d){d.hidden=true});zero.hidden=true;o.textContent='';if(!life.dataset.on){life.dataset.on=1;var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}var d=JSON.parse(life.dataset.t),r=d.filter(function(x){return x[0]&&new RegExp(x[0]).test(tz)})[0]||d[d.length-1];life.querySelector('.tel').innerHTML=r[2].map(function(x){return '<a class="btn" href="tel:'+x[1].replace(/-/g,'')+'">'+x[0]+' '+x[1]+'</a>'}).join('');life.querySelector('.dg').textContent=r[1]}return}}var v=norm(q.value).replace(/[做作办过](?:[二三四五六七八九]十|[2-9]0)(?!天|日|分)大?[寿岁]?/,'做寿').replace(/^敬(?=天公|神|祖|佛|土地|灶)/,'拜'),n=0,hit=0;document.documentElement.classList.toggle('finding',!!v);rest.forEach(function(x){x.hidden=!!v});g.forEach(function(d,i){var c=0,top=9;lis[i].forEach(function(l){var nm=norm(l.querySelector('.nm').textContent),t=norm(l.querySelector('.desc').textContent),s=!v||nm===v?0:nm.indexOf(v)>=0||v.indexOf(nm)>=0?1:l.dataset.k.split(' ').some(function(w){return norm(w)===v||(w[0]==='*'&&v.length>1&&!/^[订住逛关撤退收]/.test(v)&&v.slice(-1)===w[1])})?2:l.dataset.k.split(' ').some(function(w){return norm(w)==='~'+v})?3:l.dataset.k.split(' ').some(function(w){w=norm(w);return w&&w[0]!=='~'&&(w.indexOf(v)>=0||(w.length>1&&v.indexOf(w)>=0))})?4:l.dataset.k.split(' ').some(function(w){w=norm(w).replace('~','');return w&&(w.indexOf(v)>=0||(w.length>1&&v.indexOf(w)>=0))})?5:t.indexOf(v)>=0?6:9;if(v&&l.dataset.no&&new RegExp(l.dataset.no).test(v))s=9;l.hidden=s>8;l.sc=s;if(s<3)hit=1;if(s<9)c++;if(s<top)top=s});var u=d.querySelector('ul');lis[i].slice().sort(function(a,b){return v?a.sc-b.sc:0}).forEach(function(l){u.appendChild(l)});d.hidden=d.id==='only'?!v||!c:!c;d.sc=top*2+(d.id!=='only'?0:v.length>1?-1:1);if('open' in d)d.open=v?!!c:was[i];if(d.id!=='only'||v)n+=c});if(v&&hit){n=0;g.forEach(function(d,i){var c=0;lis[i].forEach(function(l){if(l.sc>3)l.hidden=true;if(!l.hidden)c++});d.hidden=!c;n+=c})}/* 有叫得正好的，就不带上只沾一个字的（搜「旅行」带出「结婚」，第十三轮盲审）；真的挪位置，不用 CSS order：Tab、读屏的次序要和看到的一样 */g.slice().sort(function(a,b){return v?a.sc-b.sc:0}).forEach(function(d){box.insertBefore(d,end)});document.querySelectorAll('.go2[data-on]').forEach(function(p){p.hidden=!!v&&![].some.call(p.parentNode.querySelectorAll('li:not([hidden])>a'),function(a){return new RegExp('/('+p.dataset.on+')$').test(a.pathname)})});history.replaceState(q.value?{q:q.value}:null,'');zero.hidden=!v||!!n;var ri=/^(\\d{4}年)?(\\d{1,2}|[正一二三四五六七八九十冬腊臘]{1,2})月(\\d{1,2}|[初十廿二三一四五六七八九]{1,3})[日号號]?$/.test(v);zero.querySelector('h2').textContent=ri?'这是个日子，到黄历里查':H0;zero.querySelector('p').hidden=ri;document.getElementById('zhao').textContent=ri?'查 '+q.value.trim()+' ›':B0;var say='';if(v&&n)[].some.call(document.querySelectorAll('#hints li'),function(l){return l.dataset.w.split(' ').some(function(w){return norm(w)===v})&&(say=l.textContent.replace(/\{q\}/g,q.value.trim()))});if(lis.some(function(l){return l.some(function(x){return !x.hidden&&!x.sc})}))say='';document.getElementById('zhao').href='${APP}#/pick'+(v?'?zhao='+encodeURIComponent(q.value.trim().slice(0,30)):'');o.classList.toggle('vh',!!v&&!n);o.textContent=!v?'':n?say.replace(/「[^」]{2,8}」/g,function(w){return w.split('').join('\\u2060')})||'找到 '+n+' 件':'没有找到'}
q.addEventListener('input',function(e){e.isComposing||run()});q.addEventListener('compositionend',run);f.addEventListener('submit',function(e){e.preventDefault();var a=document.querySelector('.grp:not([hidden]) li:not([hidden]) a');q.value.trim()&&a&&!zero.hidden===false?a.click():q.blur()});document.querySelectorAll('.jump a').forEach(function(a){a.addEventListener('click',function(){document.querySelector(a.hash).open=true})});var h=document.getElementById(location.hash.slice(1));if(h&&'open' in h)h.open=true;q.value=history.state&&history.state.q||q.value;if(q.value)run()})()`;
/** 搜索用的简繁对照：只收目录里出现的字，「简繁简繁…」。 */
let findMap: string | undefined;
const FIND_MAP = () => (findMap ??= (() => {
  const fan = toFanFor(''), all = [...SHOWN.map((e) => `${labelOf(e.id)}${sayOf(e.id)}${wordsOf(e.id)}`), ...Object.values(ONLY_WORDS), ...ELSE.flat()].join(' '), out = new Map<string, string>();
  const conv = fan(all), hk: [string, string][] = [['里', '裏'], ['灶', '竈'], ['床', '牀']];
  const from = [...all], to = [...conv]; // 先拆好：在循环里拆，目录页头一次打开要多等三秒半（第三十轮盲审 m19）
  if (to.length === from.length) from.forEach((c, i) => { const t = to[i]; if (t !== c) out.set(t, c); });
  for (const [c, t] of hk) out.set(t, c);
  return [...out].map(([t, c]) => c + t).join('');
})());
function notFoundBody(): string {
  return `${hero('没有这一页', '网址可能写错了，或者这件事不在列表里。', [HOME, ['没有这一页']])}<div class="in"><section class="card"><h2>常看的几件</h2>${chips([...MONTH_TOPICS.filter((t) => !monthOnly(t)).map((t): [string, string] => [t.name, `${BASE}/${t.slug}`]), ['理发', `${BASE}/titou`], ['考试', `${BASE}/kaoshi`], ['领证', `${BASE}/lingzheng`]])}<p class="go2"><a class="btn" href="${BASE}/">看全部 ${PICK_COUNT} 件事 ›</a></p></section></div>`;
}

/** 面包屑照页面上那一条写给搜索引擎，不另立一份。 */
const crumbLd = (body: string, hant: boolean) => {
  const xs = [...(/<nav class="crumb"[^>]*>(.*?)<\/nav>/.exec(body)?.[1] ?? '').matchAll(/<(?:a href="([^"]+)"|span)>([^<]+)</g)].flatMap(([m, u, name], i, l) => (u || i === l.length - 1 ? [[m, u, i && !l[i - 1][1] ? `${l[i - 1][2]} ${name}` : name]] : [])); // 中间没有网址的一级（领证、提车）并进下一级：缺 item 会报错
  return xs.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: xs.map(([, u, name], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(u ? { item: SITE + u + (hant ? '?lang=zh-Hant' : '') } : {}) })) })}</script>\n` : '';
};
/** 搜到轻生一类的话：不出日子、不说「换种说法」，只给关心的话和当地电话；话和号码同黄历程序那一份（第二十九轮盲审 k13）。 */
const LIFE = '不想活|不要活|活不下去|活[着著]没意思|活[着著]沒意思|活够了|活夠了|想死(?!你|妳|他|她|我)|去死|寻死|尋死|自[杀殺尽盡]|轻生|輕生|跳[楼樓河江海桥橋]|割腕|上吊|[烧燒]炭自|[结結]束(?:自己|生命)|suicid|killmyself|wanttodie';
const lifeRe = () => `/${LIFE.replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)}/i`;
const lifeCard = () => { const base = crisisText('cn', 'life'), t = [...HELP_ZONES.map(([r, re]): [string, string, string[][]] => [re.source, crisisText(r, 'life').danger, crisisText(r, 'life').tel.map((x) => [x.label, x.tel])]), ['', crisisText('', 'life').danger, crisisText('', 'life').tel.map((x) => [x.label, x.tel])]]; return `<section class="card" id="qiuzhu" role="alert" hidden data-t="${esc(JSON.stringify(t))}"><h2>${esc(base.head)}</h2><p class="tel"></p><p>${esc(base.near)}</p><p class="dg"></p></section>`; };
/** 正文里的「2月20日」「2.50 美元」整段不拆行（第十三轮盲审：手机上断成「2／月20日」）。脚本、样式、标签里的不动。 */
const noBreak = (html: string) => html.split(/(<script[^]*?<\/script>|<[^>]+>)/).map((x, i, xs) => (i % 2 || /class="(?:nw|d)"/.test(xs[i - 1] ?? '') ? x : x.replace(/\d+月\d+日(?:（周.）)?|约? ?[\d.]+ 美元/g, (d) => `<span class="nw">${d}</span>`))).join('');
export function page(body0: string, meta: Meta, ev: string, hant: boolean, noindex = false): string {
  const body = noBreak(noindex ? body0.replace(/<p class="bj"[^]*?<\/script>/, '') /* 没有这一页的，不说北京时间 */ : body0);
  const self = meta.canon;
  const switchTo = hant ? `<a class="lang" href="${self}" lang="zh-CN" data-z="jian">简体</a>` : `<a class="lang" href="${self}?lang=zh-Hant" lang="zh-Hant" data-z="fan">繁體</a>`;
  // 繁体页里的站内链接（专题页、介绍页）带上 ?lang=zh-Hant，点过去还是繁体
  const keep = (s: string) => (hant ? s.replace(/href="(\/huangli\/(?:zeri\/[^"?#]*|app\/gengxin)?)(#[^"]*)?"/g, (_, u: string, h = '') => `href="${u}?lang=zh-Hant${h}"`) : s);
  const html = `<!doctype html>
<html lang="${hant ? 'zh-Hant' : 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${self}${hant ? '?lang=zh-Hant' : ''}">
${alt(self).map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${h}">`).join('\n')}`}
${noindex ? '' : crumbLd(body, hant)}<link rel="icon" href="/huangli/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/huangli/img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="${hant ? 'zh_TW' : 'zh_CN'}">
<meta property="og:site_name" content="Wengua Labs">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.desc)}">
<meta property="og:url" content="${SITE}${self}${hant ? '?lang=zh-Hant' : ''}">
<meta property="og:image" content="${SITE}${meta.card ? APP + meta.card : '/huangli/img/og.png'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(meta.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1d2c28">
${hant ? '' : `<link rel="preload" href="${TOPIC_FONT}" as="font" type="font/woff2" crossorigin>\n`}<style>${CSS.replace(/\/\*[^]*?\*\//g, '')}</style>${hant ? FAN : ''}
<style id="night" media="screen and (prefers-color-scheme: dark)">:root{color-scheme:dark;--xuan:#171f1d;--card:#232e29;--mo:#f1ebdd;--mo-2:#d9d1c0;--mo-3:#bbb3a2;--rule:rgba(237,227,200,.12);--rule-2:rgba(237,227,200,.22);--ji:#83cda1;--xiong:#ff9181;--jin:#c9a86a;--zhu:#f1ebdd;--on:#171f1d}</style>
<script>try{var t=localStorage.getItem('wengua.web.theme');if(t==='dark'||t==='light')document.getElementById('night').media=t==='dark'?'screen':'not all'}catch(e){}${OVER}${hant ? '' : "try{var z=localStorage.getItem('huangli.zt');if((z==='fan'||!z&&/^zh-(hk|tw|mo|hant)\\b/i.test(navigator.language||''))&&!/[?&]lang=/.test(location.search))location.replace(location.pathname+(location.search?location.search+'&':'?')+'lang=zh-Hant'+location.hash)}catch(e){}"}</script>
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="sn"><div class="in">
${keep(`<a class="brand" href="/huangli/">${CAL_LOGO}<b>问卦•黄历</b></a>`)}
<nav class="ln" id="ln" aria-label="主导航">${keep(`<a href="${BASE}/"${ev || self === `${BASE}/` ? ` aria-current="${self === `${BASE}/` ? 'page' : 'true'}"` : ''}>按事看吉日</a><a href="/huangli/#books">典籍</a><a href="/huangli/#price">价格</a><a href="/huangli/#faq">常见问题</a><a href="/support#almanac">帮助</a><a class="in-menu" href="/about">关于我们</a><a class="in-menu en" href="/huangli/#en" lang="en">English</a>`)}</nav>
@@SWITCH@@
<button class="ic" id="theme" type="button" aria-label="切换深浅色" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg></button>
<a class="go" href="${meta.go ?? (ev ? pickUrl(ev as EventId) : APP)}">打开黄历</a>
<button class="ic mn" type="button" aria-label="菜单" aria-controls="ln" aria-expanded="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
</div></header>
<main id="main" tabindex="-1">
${keep(body)}
</main>
<footer><div class="in">
<div class="ft"><p class="fb">${LOGO}<b>问卦</b></p><p>做有出处的黄历与易学应用。</p><p><a href="mailto:support@wengualabs.com">support@wengualabs.com</a></p></div>
<nav aria-label="页脚">${keep(`<div><b>产品</b><a href="/huangli/">问卦•黄历</a><a href="${BASE}/">按事看吉日</a><a href="/meihua">问卦•梅花易数</a></div><div><b>支持</b><a href="/support#almanac">帮助</a><a href="/huangli/#faq">常见问题</a><a href="/huangli/app/gengxin">更新记录</a></div><div><b>公司</b><a href="/about">关于我们</a><a href="/terms#almanac">使用条款</a><a href="/privacy#almanac">隐私政策</a><a href="/huangli/#en" lang="en">English</a></div>`)}</nav>
<p class="fl"><span>传统民俗文化，仅供参考。</span><span class="nw">© 2026–2027 Wengua Labs LLC</span></p>
</div></footer>
<script>${TOP}</script>
<script async src="/huangli/app/pick-intent.js"></script>
</body>
</html>
`;
  // 切换链接的「简体」「繁體」各用自己的字，不跟着转
  return (hant ? toFanFor('')(html) : html).replace('@@SWITCH@@', switchTo).replace('@@MAP@@', () => FIND_MAP()).replace('@@LIFE@@', lifeRe);
}
/**
 * 当天的好钟点过了就换下一张：wgLate 照看的人自己的日期和钟点判断（海外的早上不会被说成「过了」）。data-h 是几点，后面紧跟着的 data-alt 换上来。
 * 不在大陆时区的，大陆放假、调休的小字收起（.cnh）。
 */
const OVER = `function wgLate(d,h){var t=new Date(),z=function(n){return(n<10?'0':'')+n},f=t.getFullYear()+'-'+z(t.getMonth()+1)+'-'+z(t.getDate());return f>d||f===d&&t.getHours()>=h}function wgOver(){document.querySelectorAll('[data-h]').forEach(function(a){if(!wgLate(a.dataset.d,+a.dataset.h))return;a.hidden=true;var b=a.nextElementSibling;if(b&&b.dataset.alt==='')b.hidden=false})}try{if(!/^(Asia\\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar)|PRC)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Shanghai'))document.documentElement.classList.add('abroad')}catch(e){}`;
/** 顶栏的深浅色、菜单、简繁记住（和介绍页、公司首页同一份本机记录）。 */
const TOP = `(function(){document.addEventListener('touchstart',function(){},{passive:true});var d=document,N=new Date(),T=Date.UTC(N.getFullYear(),N.getMonth(),N.getDate());d.querySelectorAll('[data-cd]').forEach(function(x){var c=Math.round((Date.parse(x.dataset.cd)-T)/864e5),s=x.textContent,o=s.replace(/^，/,'');if(c<0)return;var v=c>1?(d.documentElement.lang==='zh-Hant'?'還有 ':'还有 ')+c+' 天':c?'明天':'就是今天';if(c!==Math.round((Date.parse(x.dataset.cd)-Date.parse(new Date(Date.now()+288e5).toISOString().slice(0,10)))/864e5))v=(d.documentElement.lang==='zh-Hant'?'按你當地':'按你当地')+v;if(o.replace(/\\s/g,'')!==v.replace(/\\s/g,''))x.textContent=(o===s?'':'，')+v});var n=d.getElementById('night'),t=d.getElementById('theme'),m=d.querySelector('.mn'),l=d.getElementById('ln');function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function dark(){return matchMedia(n.media).matches}function bar(o){m.querySelector('path').setAttribute('d',o?'M6 6l12 12M18 6 6 18':'M4 7h16M4 12h16M4 17h16');m.setAttribute('aria-expanded',String(o));m.setAttribute('aria-label',o?'收起菜单':'菜单');l.classList.toggle('on',o)}function shut(){bar(false)}
var MOON='M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z',SUN='M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8';function ic(){t.querySelector('path').setAttribute('d',dark()?SUN:MOON);t.setAttribute('aria-label',dark()?'换成浅色':'换成深色')}
t.hidden=m.hidden=false;ic();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',ic);t.onclick=function(){var x=dark()?'light':'dark';n.media=x==='dark'?'screen':'not all';put('wengua.web.theme',x);ic()};
m.onclick=function(e){var o=m.getAttribute('aria-expanded')!=='true';bar(o);if(o){if(e.detail)l.tabIndex=-1;(e.detail?l:l.querySelector('a')).focus({preventScroll:true})}};
d.addEventListener('keydown',function(e){if(e.key==='Escape'&&l.classList.contains('on')){shut();m.focus()}});
d.addEventListener('pointerdown',function(e){if(!l.classList.contains('on')||m.contains(e.target)||l.contains(e.target))return;shut();var f=function(x){x.preventDefault();x.stopPropagation()};d.addEventListener('click',f,{capture:true,once:true});setTimeout(function(){d.removeEventListener('click',f,true)},400)}); /* 点菜单外面，第一下只关菜单，不点到底下的链接 */
['click','focusin'].forEach(function(k){d.addEventListener(k,function(e){if(!m.contains(e.target)&&(!l.contains(e.target)||(k==='click'&&e.target.closest('a'))))shut()})});
var z=d.querySelector('[data-z]');addEventListener('pageshow',function(e){if(e.persisted)try{var s=localStorage.getItem('wengua.web.theme'),f=localStorage.getItem('huangli.zt');if(f&&f===z.dataset.z)location.replace(z.href+location.hash);else if(s&&(s==='dark')!==dark())location.reload()}catch(x){}});z.onauxclick=function(){put('huangli.zt',z.dataset.z)};var Q=function(){return d.querySelector('.find input')},D=function(){return [].slice.call(d.querySelectorAll('main details'))},K='huangli.zeri.at';z.onclick=function(e){put('huangli.zt',z.dataset.z);if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();try{sessionStorage.setItem(K,JSON.stringify({p:location.pathname,y:scrollY,q:Q()?Q().value:'',o:D().map(function(x){return x.open})}))}catch(x){}location.replace(z.href+location.hash)};
/* 切完繁简：接着原来的地方看 */try{var W=JSON.parse(sessionStorage.getItem(K)||'null');sessionStorage.removeItem(K);if(W&&W.p===location.pathname){D().forEach(function(x,i){x.open=!!W.o[i]});if(W.q&&Q()){Q().value=W.q;Q().dispatchEvent(new Event('input'))}var Y=function(){scrollTo({top:W.y,behavior:'instant'})};Y();requestAnimationFrame(Y)}}catch(x){}if(d.documentElement.lang==='zh-Hant')d.addEventListener('click',function(e){var a=e.target.closest('a[href^="${APP}"]');try{if(a&&!localStorage.getItem('huangli.zt'))put('huangli.zt','fan')}catch(x){}},true) /* 看繁体的人点进黄历，还是繁体 */})()`;
/** 公司标志，同介绍页顶栏。 */
/** 产品标：小日历，和首页产品卡、App 图标同一个；公司标 LOGO 只放页脚。 */
export const CAL_LOGO = '<svg viewBox="20 18 60 68" aria-hidden="true"><path d="M20 26h13v-8h7v8h20v-8h7v8h13v60H20zM27 37v42h46V37zM35 43h12v6H35zM53 43h12v6H53zM35 56h12v6H35zM53 56h12v6H53zM35 69h12v6H35zM53 69h12v6H53z" fill-rule="evenodd"/></svg>';
export const LOGO = '<svg viewBox="20 18 60 66" aria-hidden="true"><path d="M20 18h13v7h-6v59h-7zM39 18h41v66h-7V25H39zM35 38h12v6H35zM53 38h12v6H53zM35 51h30v6H35zM35 64h30v6H35z"/></svg>';

/** 等级怎么读：放在头一张列表底下。 */
/** 等级章的意思；列表里没有凶的就不提。 */
export const legend = (rows: string, /** 剪头发、种花这类小事 */ easy = false, /** 白事不说「好日子」 */ zang = false) => `<p class="legend"><span class="nw">${seal('上吉')}${seal('次吉')}${zang ? '合适' : '好日子'}</span>${rows && !/平(?:<\/b>|）|，)/.test(rows) ? '' : `<span class="nw">${seal('平')}可以考虑</span>`}${/凶<\/b>/.test(rows) ? `<span class="nw">${seal('凶')}${seal('大凶')}${easy ? '讲究的避开' : '不推荐'}</span>` : ''}${rows.includes('土王用事') ? '<span class="say">「土王用事」是立春、立夏、立秋、立冬前约十八天，老书说忌动工，介意的避开</span>' : ''}</p>`;

// 样子照官网介绍页（site/huangli/index.html）和 D-0046 第七节：黑体 13／14／16／17，宋体 16／17／20／24，大标题 28／44／48（和公司首页同一套）；字重 400、600；圆角 4／10／12／16；按钮高 44 字 16，主按钮高 52 字 17。
// 绿只给宜、吉，红只给忌、凶。弹性、网格排版的框里不直接放字（server/typeset.ts 会把字拆成几截）。tests/round40-7.test.ts 核字号、圆角。
// 繁体标题的宋体（iPhone、安卓没有自带的）：和 App 繁体用同一份文件（scripts/build-ui-fonts.py），只写进繁体页，简体页一个字不多；省流量、网慢的不下，条件同介绍页。
const FAN = `
<style>@font-face{font-family:'WG Fan';src:url('/huangli/app/assets/fan-600-8f93bb98.woff2') format('woff2');font-weight:600;font-display:swap}
:root:lang(zh-Hant):not([data-local-fonts]){--song:'WenguaDot','Noto Serif TC','Songti TC','Source Han Serif TC','WG Fan','Times New Roman','MingLiU','SimSun',serif}</style>
<script>(function(n){if(n&&(n.saveData||/^(slow-2g|2g)$/.test(n.effectiveType)||n.downlink>0&&n.downlink<=2.5))document.documentElement.dataset.localFonts=''})(navigator.connection);if(/^zh-(hk|mo)\\b/i.test(navigator.language))document.addEventListener('DOMContentLoaded',function(){var w=document.createTreeWalker(document.body,4),n;while(n=w.nextNode())if(n.data.indexOf('裡')>=0&&n.parentNode.nodeName!=='SCRIPT')n.data=n.data.replace(/裡/g,'裏')/* 介绍页对港澳写「裏」，这里一样 */})</script>`;
const CSS = `
@font-face{font-family:'WenguaSerifHeading';src:url('${TOPIC_FONT}') format('woff2'),url('/fonts/wengua-serif-heading.woff2') format('woff2');font-weight:600;font-display:swap}
@font-face{font-family:'WenguaDot';src:url('/huangli/app/intro/dot-e3b7af52bf.woff2') format('woff2');font-weight:100 900;font-display:swap;unicode-range:U+2022}
:root{--xuan:#f8f5ec;--card:#fffdf7;--mo:#211f1a;--mo-2:#4a453c;--mo-3:#665f52;--rule:rgba(31,28,23,.1);--rule-2:rgba(31,28,23,.18);--ji:#226243;--xiong:#9e382c;--jin:#805713;--zhu:#1d2c28;--on:#f8f5ec;--lu:#1d2c28;--ya:#f1ebdd;--ya-2:#cfcabb;--gold:#d8bd86;
--song:'WenguaDot','WenguaSerifHeading','Noto Serif SC','Songti SC','Source Han Serif SC','STSong',serif;
--sans:'WenguaDot',-apple-system,BlinkMacSystemFont,'PingFang SC','Noto Sans SC','Segoe UI','Microsoft YaHei',sans-serif}
:root:lang(zh-Hant){--song:'WenguaDot','Noto Serif TC','Songti TC','Source Han Serif TC','Times New Roman','MingLiU','SimSun',serif;--sans:'WenguaDot',-apple-system,BlinkMacSystemFont,'PingFang TC','PingFang HK','Noto Sans TC','Segoe UI','Microsoft JhengHei',sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;scroll-padding-top:calc(72px + env(safe-area-inset-top,0px))}
body{display:flex;flex-direction:column;min-height:100vh;margin:0;background:var(--xuan);color:var(--mo);font:1rem/1.6 var(--sans);text-spacing-trim:space-all;-webkit-font-smoothing:antialiased;overflow-x:hidden}
main{flex:1}
h1,h2,h3,p,ul,ol,dl,dd,figure,blockquote{margin:0}
ul,ol{padding:0;list-style:none}
a{color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}
b{font-weight:600}
main p a,main small a{text-decoration:underline;text-underline-offset:3px}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible{outline:3px solid var(--jin);outline-offset:2px;border-radius:4px}
.sn :focus-visible,.hero :focus-visible,footer :focus-visible{outline-color:var(--gold)}
a:active,summary:active{opacity:.6}
[hidden]{display:none!important}
.w,.nw{white-space:nowrap}
@media (max-width:18.6875em){.w,.nw,.btn,.fit dt{white-space:normal}} /* 手机上再放大一倍：让它折行，不切字 */
.pq-r{letter-spacing:-.5em}.shu .pq-r{letter-spacing:normal;margin-inline-end:-.5em}
:lang(zh-Hant) .pq-m{margin-inline-end:-.25em}
.pq-l{margin-inline-start:-.5em}.ml .pq-l{margin-inline-start:0}h2 .ml.il{text-decoration:underline}/* 链接折行后，下划线不伸出左边 */
.zh{padding-inline-start:.5em}.zh::before{content:'\\200B'}
.in{width:100%;max-width:1200px;margin:0 auto;padding:0 16px}:is(.in,.ln.on){border-left:env(safe-area-inset-left,0px) solid transparent;border-right:env(safe-area-inset-right,0px) solid transparent}
.skip{position:absolute;left:max(16px,env(safe-area-inset-left,0px));top:-60px;z-index:3;padding:10px 16px;border-radius:0 0 10px 10px;background:var(--ya);color:#171f1d}.skip:focus{top:0}main:focus{outline:0}

.sn{container:nav/inline-size;position:sticky;top:0;z-index:2;padding-top:env(safe-area-inset-top,0px);border-bottom:1px solid #d8bd8647;background:var(--lu);color:var(--ya)}
.sn .in{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:4px;min-height:60px}
.brand{display:flex;align-items:center;gap:8px;min-height:44px;margin-right:auto;white-space:nowrap}
.brand svg{flex:none;width:22px;height:24px;fill:var(--gold)}
.brand b{font:400 1.125rem/1.2 var(--song);letter-spacing:.04em}.brand b::after{content:'WENGUA LABS';display:block;margin-top:2px;color:var(--gold);font:600 0.8125rem/1.2 var(--sans);letter-spacing:.08em}
.lang,.go{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;white-space:nowrap}
.lang{padding:0 8px;color:var(--ya-2)}
.go{padding:0 16px;border-radius:10px;background:var(--ya);color:#171f1d;font-weight:600}
.ic{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:10px;background:none;color:var(--ya);cursor:pointer}
.ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.ln:focus{outline:none}.ln{display:none;color:var(--ya-2);white-space:nowrap}
.ln a[aria-current]{color:var(--gold)}.ln a{display:flex;align-items:center;min-height:48px;padding:0 8px}
@media (max-width:59.9375em){.mn{margin-right:-12px}.ln.on{position:absolute;top:100%;left:0;right:0;display:grid;max-height:calc(100dvh - 64px);overflow-y:auto;padding:4px 16px 14px;border-bottom:1px solid #d8bd8647;background:var(--lu);color:var(--ya);font-size:1rem}.ln a{min-height:50px;padding:0;border-bottom:1px solid #d8bd8620}.ln a::after{content:'›';margin-left:auto;color:var(--gold);font-size:1.25rem}}
@media (max-width:25.8125em){.sn .in{gap:0}.go{padding:0 10px}.lang{padding:0 4px;min-width:40px}.brand{gap:6px}.brand b{font-size:1.0625rem;letter-spacing:0}.brand b::after{letter-spacing:0}}@media (max-width:22.75em){.brand b::after{display:none}}
.bj{margin-top:12px;color:var(--ya-2)}.bj :is(b,a){white-space:nowrap}.bj a{padding-block:10px}.bj b{color:var(--ya)}

/* 题头和下面那张卡：墨绿底往下多铺一截，卡压住它的底边 */
.hero{padding:4px 0 72px;color:var(--ya);background:linear-gradient(160deg,#24362f,var(--lu) 60%)}
.hero:not(:has(.crumb)){padding-top:24px}
.hero+.in{margin-top:-52px}
.finding .hero{padding-bottom:24px}.finding .hero+.in{display:flex;flex-direction:column;margin-top:0;padding-top:24px}.finding .events{display:grid;grid-template-columns:minmax(0,1fr);border-top:0;max-width:720px}.finding .grp{margin-top:0}.finding .grp summary{display:none}
.crumb{display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;font:0.875rem/1.5 var(--sans);color:var(--ya-2)}
.crumb a{display:inline-block;margin:0 -8px;padding:11.5px 8px;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#f1ebdd66}
.crumb i{font-style:normal}
h1{font:400 1.75rem/1.3 var(--song);text-wrap:balance}
p,li,dd,.desc{text-wrap-style:pretty}@supports (hanging-punctuation:first){p,li,dd,.desc{text-wrap-style:auto}}/* Safari 的 pretty 会整段提早折行 */
@media (forced-colors:active){.btn,.go,.chips>*>*{border:1px solid}.chips span[aria-current]{outline:2px solid Highlight}}
.lead{margin-top:8px;max-width:40em;color:var(--ya-2)}
h2{font:400 1.25rem/1.4 var(--song);letter-spacing:.04em;text-wrap:balance}
h3{font:400 1.0625rem/1.4 var(--song);letter-spacing:.04em}

.card{padding:16px;border:1px solid var(--rule-2);border-radius:16px;background:var(--card)}
.card+.card,.rt>*+*{margin-top:16px}
.qu>.card,.qu>.rt{margin-top:0}
:is(.card,.plain)>*+:is(p,dl,.chips,.months){margin-top:12px}
.card>*+h2{margin-top:20px}
.two{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.card[data-alt]{margin-top:0}
.ask{margin-top:16px;display:flex;flex-wrap:wrap;gap:8px 10px}.hb{display:inline-block;min-height:44px;padding:9px 18px;line-height:1.5rem;border:1px solid var(--gold);border-radius:10px;color:var(--ya)}main p .hb{text-decoration:none}
.abroad .cnh,.finding .bj,html:not(.abroad) .abo{display:none}
.plain{padding:24px 0 0;color:var(--mo-2)}.plain+.card{margin-top:24px}
.plain h2{color:var(--mo)}
.plain p{max-width:46em}

/* 答案：大日期、等级，下面八部书 */
.ans{box-shadow:0 18px 40px -30px #0009}
.lab{font:400 1rem/1.6 var(--sans);letter-spacing:0;color:var(--mo-2)}
.lab small{font:inherit;color:var(--mo-3)}
.day{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px}
.d{font:400 1.75rem/1.4 var(--song);font-variant-numeric:lining-nums}
.d small{font-size:1.0625rem}.yr .d small{margin-right:6px}.il small{font-size:inherit}
.seal{display:inline-block;flex:none;padding:0 8px;border:1px solid currentColor;border-radius:4px;font:600 1rem/1.6 var(--sans);letter-spacing:0;white-space:nowrap;color:var(--jin)}
@media print{.skip{display:none!important}.sn{position:static!important}.btn,.btn *{color:#1d2c28!important;background:none!important}.btn{border:1px solid!important}.sn button{display:none!important}.hero,.hero *{color:#1d2c28!important;background:none!important;border-color:currentColor!important}h2,h3{break-after:avoid}.seal,.qian *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}/* 打印时底色照印，不然「上吉」是白纸上的白字 */
.seal.ji,.seal.top{color:var(--ji)}.seal.xiong,.seal.worst{color:var(--xiong)}
.seal.top{background:var(--ji);border-color:var(--ji);color:var(--card)}
.seal.worst{background:var(--xiong);border-color:var(--xiong);color:var(--card)}
.only{display:block;flex-basis:100%;font-weight:600;color:var(--jin)}
.note{color:var(--mo-2)}
/* 八部书的题签排一排，下面各盖一个章；没提到这件事的退后 */
.qian{margin-top:16px;padding-top:16px;border-top:1px solid var(--rule)}
.qian ol{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));margin-top:12px;padding:12px 4px;border-radius:12px;background:linear-gradient(#fff1,transparent 40%),#2c4150;color:var(--ya)}
.qian ol li{display:grid;grid-template-rows:8.2em auto;align-content:start;justify-items:center;gap:8px;font-size:1rem}
.qian b{display:block;padding:4px 3px;background:#f3ecd9;box-shadow:inset 0 0 0 1px #f3ecd9,inset 0 0 0 2px #21201a33;color:#211f1a;font:400 1rem/1.2 var(--song);text-align:center;white-space:nowrap}
.qian i{font:normal 0.8125rem/1.2 var(--sans);white-space:nowrap}
.qian :is(.yes,.no) i{align-self:start;width:26px;border-radius:4px;background:#226243;color:#fffdf7;font:normal 1.0625rem/1.5 var(--song);text-align:center;box-shadow:0 0 0 1px #fffdf755}
.qian .yes i.shu{width:auto;padding:5px 3px;font:normal 0.875rem/1.2 var(--song)}
.qian .no i{background:#9e382c}
@media (hover:hover){.ml:hover{text-decoration-thickness:2px}}
.qian .mu b{background:#aeb1a6;box-shadow:none;color:#1b1d1a}
.qian .nine{grid-template-columns:repeat(9,minmax(0,1fr))}
.qian p{margin-top:12px}
.shu{writing-mode:vertical-rl}

.btn{display:block;padding:13px 16px;border-radius:10px;background:var(--zhu);color:var(--on);font:600 1.0625rem/1.5 var(--sans);text-align:center;text-wrap:balance}
main p a.btn{text-decoration:none}
.go2{display:grid;gap:4px 20px}
.ml.il{margin-block:-10px;font-weight:inherit;font-size:inherit}/* 句子里的链接：点得到 44 高，不撑开行距 */
.in.two:has(.rt>.plain:last-child)+.in>.card:first-child{margin-top:24px}
.ml{display:inline-block;padding:10px 0;font:600 1rem/1.6 var(--sans);text-underline-offset:4px;text-decoration-color:var(--rule-2)!important}

/* 一行一个日子：左边哪一段，中间日期（下面小字），右边等级；整行能点 */
.card>*+.rows{margin-top:8px}
.rows li{border-top:1px solid var(--rule)}
.rows li:first-child{border-top:0}
.rows a,.rows li>div{display:grid;grid-template-columns:var(--lab,4em) minmax(0,1fr) auto;gap:0 12px;align-items:center;min-height:52px;padding:8px 0}
.rows .lab{color:var(--mo);font-weight:600;white-space:nowrap}.lab .yy{display:block;font:0.875rem/1.4 var(--sans);color:var(--mo-2)}
@media (min-width:22.5em){.rows a:not(:has(>i)){grid-template-columns:var(--lab,4em) minmax(0,1fr) auto auto}.rows a:not(:has(>i))::after{content:'›';content:'›' / '';grid-column:4;grid-row:1;color:var(--mo-3)}}
.rows .yd{font:400 1.0625rem/1.5 var(--song);font-variant-numeric:lining-nums}
.rows .yd.none{font:400 1rem/1.6 var(--sans);color:var(--mo-3)}
.rows small{display:block;font:0.875rem/1.6 var(--sans);color:var(--mo-2)}
.rows .wide{grid-column:1/-1;margin-top:4px}.rows .wide .nw{display:inline-block;max-width:100%;white-space:normal}
.rows small.only{color:var(--jin)}
.rows small.hrs{font-size:1rem;font-weight:600;color:var(--mo)}
.legend{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:12px;padding-top:12px;border-top:1px solid var(--rule);font:0.875rem/1.6 var(--sans);color:var(--mo-3)}
.legend span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.legend .say{display:block;white-space:normal}
.legend .seal{padding:0 6px;font-size:0.8125rem}
.src{font-size:0.8125rem;color:var(--mo-3)}

.chips li{min-width:0}.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips :is(a,span[aria-current]){display:inline-block;padding:9.5px 14px;border:1px solid var(--rule-2);border-radius:10px;background:var(--card);line-height:1.4375rem;color:var(--mo)}.months .chips a{white-space:nowrap}
.chips span[aria-current]{border-color:var(--zhu);background:var(--zhu);color:var(--on);font-weight:600}
.months .chips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.months .chips li>*{display:block;padding-inline:2px;text-align:center}
.rows i,.ml i{font-style:normal}
.hturn{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:8px}.hturn .ml{color:inherit}.hturn span:empty{display:none}.pager{display:flex;justify-content:space-between;gap:16px}

.cta{margin-top:24px}
.cta dl{display:grid;gap:12px}
.cta dl div{display:grid;grid-template-columns:2em minmax(0,1fr);gap:16px}
.cta dt{font-weight:600}
.cta dd{color:var(--mo-2)}
.cta small{display:block;margin-top:4px;font:0.875rem/1.6 var(--sans);color:var(--mo-3)}

/* 十二生肖一格一个：找到自己那格就是答案 */
.zoo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.zoo :is(a,div){display:grid;grid-template-columns:minmax(0,1fr);align-content:center;justify-items:center;gap:2px;min-height:88px;height:100%;padding:8px 4px;border:1px solid var(--rule-2);border-radius:12px;background:var(--card);text-align:center}
.zoo .nm{font:400 1.0625rem/1.4 var(--song);letter-spacing:.04em}
.zoo .desc{font:0.875rem/1.5 var(--sans);color:var(--mo-2)}
.zoo .seal{margin-top:2px;font-size:0.8125rem}
.zoo div{background:none;color:var(--mo-3)}
.fit{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px}
.fit div{display:contents}
.why ul{margin:0 0 8px;padding-left:1.1em}.why li{margin-top:6px}.why li:first-child{margin-top:0}.fit dt{color:var(--mo-2);white-space:nowrap}.fit .seal{padding:0 6px;font-size:0.8125rem}
.why summary{position:relative;min-height:48px;padding:12px 32px 12px 0;line-height:1.5rem;color:var(--mo-2);cursor:pointer;list-style:none}.why summary::-webkit-details-marker{display:none}.why summary::after{content:'+';position:absolute;top:50%;right:0;translate:0 -50%;width:24px;text-align:center;font:400 1.5rem/1 var(--sans);color:var(--mo-3)}.why[open] summary::after{content:'−'}.why p{margin:0 0 12px;color:var(--mo-2)}
/* 窄屏上下排：左边那句最长的把生肖挤成一字一行（2026-12-30 官网盲审） */
@media (max-width:29.9375em){.fit{display:block}.fit div{--s:50px;display:block;margin-bottom:6px}.fit div:has(.xiong){--s:76px}.fit div:has(dd>.seal) dt{padding-right:var(--s)}.fit dd:has(>.seal){margin-left:calc(8px - var(--s))}.fit div:has(.ping){--s:36px}.fit dt,.fit dd{display:inline;white-space:normal}}

/* 目录：一行一件事，名字、说明在左，最近哪天好在右 */
.find{margin-top:16px}
.find input{display:block;width:100%;max-width:560px;min-height:52px;padding:0 16px;border:1px solid #f1ebdd66;border-radius:12px;background:var(--card);color:var(--mo);font:1.0625rem/1.5 var(--sans)}
.find input::placeholder{color:var(--mo-3);opacity:1}
.find input::-webkit-search-cancel-button{-webkit-appearance:none;width:24px;height:24px;cursor:pointer;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 6l12 12M18 6 6 18' stroke='%23000' stroke-width='2'/%3E%3C/svg%3E") center/contain}
.find p{margin-top:8px;color:var(--ya-2)}
.find p:empty{display:none}
.jump{margin-top:16px}
@media (min-width:60em){.jump .chips a{padding-inline:12px}}
.grp{margin-top:24px}.grp:not([open]) summary{border-bottom:1px solid var(--rule)}
.grp summary{display:flex;align-items:center;gap:8px;min-height:52px;cursor:pointer;list-style:none}
.grp summary::-webkit-details-marker{display:none}
.grp summary small{font:0.875rem/1.5 var(--sans);color:var(--mo-3)}
.grp summary::after{content:'+';width:24px;margin-left:auto;text-align:center;font:400 1.5rem/1 var(--sans);color:var(--mo-3)}
.grp[open] summary::after{content:'−'}
.events{border-top:1px solid var(--rule-2)}
.card .events{margin-top:4px;border-top:0}.card .events li:last-child{border-bottom:0}
.events li{border-bottom:1px solid var(--rule)}
.events a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:start;align-content:start;min-height:64px;padding:10px 0}
.events a::after{content:'›';grid-column:2;grid-row:1/3;align-self:center;color:var(--mo-3)}
.events a:has(.at)::after{content:none}
.events .nm{font:400 1.0625rem/1.4 var(--song);letter-spacing:.04em}
.events .desc{font:0.875rem/1.6 var(--sans);color:var(--mo-3)}
.events .at{grid-column:2;grid-row:1/3;align-self:start;display:grid;justify-items:end;gap:4px;font:400 1.0625rem/1.4 var(--song);font-variant-numeric:lining-nums;white-space:nowrap}
.events .seal{margin-left:8px;font-size:0.8125rem}

/* 更新记录：一天一段，日期在左；底下媒体素材 */
.log section+section{margin-top:16px;padding-top:16px;border-top:1px solid var(--rule)}
.log h2{font-size:1.0625rem}
.log li{position:relative;margin-top:8px;padding-left:14px}
.log li::before{content:'';position:absolute;left:0;top:.7em;width:4px;height:4px;border-radius:4px;background:var(--jin)}
.log+p{margin-top:16px}
blockquote{margin:16px 0 0;padding-left:16px;border-left:2px solid var(--jin);max-width:46em}
.plain h3{margin-top:24px;color:var(--mo)}
.logos{display:flex;flex-wrap:wrap;align-items:center;gap:8px 24px;margin-top:12px}
.logos img{border-radius:16px}
.shots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px;max-width:640px;text-align:center}
.shots a{display:block;font-weight:600}
.shots img{display:block;width:100%;height:auto;margin-bottom:8px;border:1px solid var(--rule-2);border-radius:12px}

/* 页脚：和公司首页、帮助那几页同一套尺寸 */
footer{margin-top:48px;padding:48px 0 24px;background:var(--lu);color:var(--ya-2);font:0.875rem/1.7 var(--sans)}
footer .in{display:grid;gap:28px}
.fb{display:flex;align-items:center;gap:10px;margin-bottom:8px;color:var(--ya)}.fb svg{width:22px;height:24px;fill:var(--gold)}.fb b{font:400 1.125rem/1.2 var(--song);letter-spacing:.18em}.fb b::after{content:'WENGUA LABS';display:block;margin-top:2px;color:var(--gold);font:600 0.8125rem/1.2 var(--sans);letter-spacing:.06em}
footer nav{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px}
footer nav b{display:block;margin-bottom:4px;color:var(--gold)}
footer a{display:flex;align-items:center;min-height:44px;white-space:nowrap}footer p a{white-space:normal;overflow-wrap:anywhere}
.fl{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 24px;padding-top:20px;border-top:1px solid #d8bd8647;font-size:0.8125rem}
@media (hover:hover){.chips a:hover,.zoo a:hover{border-color:var(--mo-3)}.btn:hover,.go:hover{opacity:.9}.sn .lang:hover,.sn button:hover{color:var(--gold)}.btn:active,.go:active{opacity:.6}.ln a:hover{color:var(--gold)}.rows a:hover .yd,.events a:hover .nm{text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--rule-2)}footer a:hover,.lang:hover{color:var(--gold)}}
@media (max-width:21.5em){.sn .brand svg{display:none}}
@media (max-width:22.4375em){h2>.nw{display:inline-block}.rows .seal.n{padding:0 4px;font-size:0.8125rem}.d{font-size:1.5rem}.rows .yd{font-size:1rem;white-space:nowrap}.rows .yd.none,.rows .yd small{white-space:normal}.qian ol{padding-inline:5px}.qian .nine :is(.yes,.no) i:not(.shu){width:22px;font-size:1rem;line-height:1.6}.rows a,.rows li>div{grid-template-columns:var(--lab,4em) minmax(0,1fr) auto;column-gap:8px}}@media (max-width:23.6875em){.rows:has(.yy):has(.seal.n){--lab:3em}}
@media (max-width:21.1875em){.rows .yd{letter-spacing:-.04em}.ans h2.lab{text-wrap:wrap}.yy{display:block}.list h2 .nw{white-space:normal}.months .chips,.zoo{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:26.8125em){.yr .d{font-size:1.75rem}.yr .d small{display:block;margin-bottom:-4px;font-size:1rem}}
@media (max-height:420px){.sn{position:relative}html{scroll-padding-top:8px}}
@media (min-width:35em){.btn{display:inline-block;padding-inline:28px}.btn+.ml{margin-left:20px}.yr .d small{margin-right:8px}.go2{display:flex;flex-wrap:wrap;align-items:center}.zoo{grid-template-columns:repeat(4,minmax(0,1fr))}.months .chips{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (min-width:45em){.in{padding:0 24px}footer{padding:56px 0 28px}footer .in{grid-template-columns:minmax(0,1fr) auto;gap:28px 48px}footer nav{gap:20px 72px}.fl{grid-column:1/-1}.log section{display:grid;grid-template-columns:10em minmax(0,1fr);gap:16px}.log li:first-child{margin-top:0}.hero{padding-bottom:88px}.hero:not(:has(.crumb)){padding-top:40px}h1{font-size:2.75rem}.d{font-size:2.125rem}h2{font-size:1.5rem;letter-spacing:0}.lab{letter-spacing:0}.card{padding:24px}.card h2{font-size:1.25rem}.events{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px}.card .events li:nth-last-child(2):nth-child(odd){border-bottom:0}.cta dl{grid-template-columns:repeat(2,minmax(0,1fr));gap:40px}}
.sn [lang=en],footer [lang=en]{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}.mn[aria-expanded=true]{background:#fff2;border-radius:10px}@media (min-width:68.75em){.ln .in-menu.en{display:flex}}@container nav (max-width:19.5em){.sn #theme{display:none}.sn .in{gap:0;padding:0 8px}.go{padding:0 8px}.lang{padding:0 4px;min-width:40px}.sn .mn{margin-right:-8px}}@container nav (max-width:16em){.sn .mn{margin-right:-6px}.brand b{display:none}.sn .brand svg{display:block}}
@media (min-width:45em) and (max-width:59.9375em){.ln.on{padding-inline:24px}}
@media (min-width:64em){h1{font-size:3rem;letter-spacing:.02em}}
@media (min-width:64em){.sn .in{min-height:68px}}
@media (min-width:60em){.in>#year .rows{columns:2;column-gap:48px;clip-path:inset(1px 0 0)}.in>#year .rows li{break-inside:avoid;border-top:1px solid var(--rule)}.ln{display:flex}.mn,.ln .in-menu{display:none}.plain .cta{margin-top:24px;color:var(--mo)}.plain .cta dl{grid-template-columns:minmax(0,1fr);gap:12px}.two{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr;gap:16px 24px;align-items:start}.rt{grid-column:2;grid-row:1/3}/* 左右两栏各自往下排：第二行只补头一张卡比生肖表高出来的那一截 */.two.qu{grid-template-rows:minmax(min-content,0px) auto 1fr auto}.qu>.card,.qu>.rt{margin-top:0}.qu>.ans{grid-row:1/3}.qu>.bk{grid-area:3/1}.qu>.few{grid-area:4/1/auto/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px}.few>:is(h2,p:last-child){grid-column:1/-1}.qu .rt{grid-row:2/4}}
.bk .qian{margin-top:0;padding-top:0;border-top:0}
`;
