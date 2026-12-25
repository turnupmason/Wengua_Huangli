/**
 * 搜索里「想知道什么」的那一半（第十一轮 r24-1、r24-2、r17-2、r25-4、r05-1、r36-4 等）：不是要办的事，直接指到推算、神诞页、我家、提醒。
 * 头一个对上的算；eventSearch.ts 在对事项之前先问这里。说法都是平常话，去处都是现成的页面。
 */
import { CALENDAR_ONLY } from './flags';
import { inChina, type EventId } from './almanacShared';
import years from './lunarYears.json';
import { LIUYAO_HREF } from './liuyao';
import { kaigongSay } from './nearBest';

export interface Go { href: string; label: string }
export interface Asked { say: string; go: Go[]; hits?: { id: EventId; note?: string; said?: string }[]; /** 约人见面：列这几天几点合适 */ meet?: true }

const T = (id: string, label: string): Go => ({ href: `#/tuisuan/${id}`, label });
const BENMING = T('benming', '本命与流年：这一年犯不犯太岁');
const SUYAO = T('suyao?week=1' /* 存过生日的打开就出结果，头一行写哪天顺（r25h-3） */, '宿曜：这一周哪天对你顺');
const QIMING = T('qiming', '起名');
export const WENCHANG = T('wenchang', '文昌位与考试：书桌放哪边');
const JIU = T('wojia', '我家九宫格：书桌、床头、动工各在哪一边');
/** 只问书桌的（租房摆家具，不是学生）：进去先说放哪边，考试的日子收起来（r17h-5）。 */
const DESK = T('wenchang?desk=1', '书桌放哪边');
const FANG: Go = { href: '#/today?to=fang', label: '今天财神、喜神在哪边' };
const JIA: Go = { href: '#/today?jia=1', label: '到「我家」填生日' };
const TODAY: Go = { href: '#/today', label: '看今日宜忌' };
const REMIND: Go = { href: '#/tixing?to=moon', label: '前一晚提醒我' };

const WEEK = '日一二三四五六';
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[new Date(`${d}T12:00:00Z`).getUTCDay()]}）`;
/** 从 now 那天起（含当天）下一个农历 m 月 d 日，公历写法；m 给 0 是每个月，月给 12、日给 30 是除夕。闰月不算。表里没有的年份给空。
 * 不用浏览器自带的农历：它把 2027 年春节算成 2 月 7 日（实为 6 日）。 */
export function nextLunarDay(now: Date, m: number, d: number): string {
  const from = iso(now);
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const [first, leap, big] = (years as unknown as Record<string, [string, number, string]>)[y] ?? [];
    if (!first) continue;
    let t = Date.parse(first);
    for (let i = 0; i < big!.length; i++) {
      const len = 29 + Number(big![i]);
      const mo = leap && i >= leap ? i : i + 1; // 闰月紧跟在本月后面，和本月同一个数
      const at = new Date(t + (Math.min(d, len) - 1) * 864e5).toISOString().slice(0, 10);
      if (at >= from && (!m || (mo === m && !(leap && i === leap)))) return at;
      t += len * 864e5;
    }
  }
  return '';
}
/** 日子照习俗定的（D-0039「照习俗的日子办，不用另挑」）：[说法, 叫什么, 农历月, 日, 这天做什么] */
const FEST: [RegExp, string, number, number, string][] = [
  [/小年(?!轻)|[谢送]灶/, '小年', 12, 23, '祭灶（南方多在二十四）'],
  [/尾牙/, '尾牙', 12, 16, '拜土地公、请员工吃饭'], [/头牙/, '头牙', 2, 2, '拜土地公'], [/腊八/, '腊八', 12, 8, '喝腊八粥'],
  [/元宵/, '元宵', 1, 15, '吃元宵、看灯'], [/端午/, '端午', 5, 5, '吃粽子'], [/中秋/, '中秋', 8, 15, '赏月、吃月饼'], [/重阳/, '重阳', 9, 9, '登高、看长辈'],
  [/中元|鬼节|七月半/, '中元节', 7, 15, '祭祖'],
];

const ASK: [RegExp, (q: string, now: Date) => Asked][] = [
  [/[双三]胞胎|龙凤胎|双胎|(?:兄弟|姐妹|姊妹|兄妹|姐弟|弟弟|妹妹|老二|二宝)[^，。]{0,3}[起取]名|小名|乳名|英文名/, (q) => ({ say: `「${q}」不用挑日子，到推算里起。`, go: [QIMING] })],
  // 发红包（N35-6）；结婚、满月的红包是那件事的，不在这里答
  [/^(?!.*(婚|满月|生日|百日)).*(红包|压岁|利是|利市)/, () => ({ say: '不用挑日子：压岁钱除夕给，拜年的红包从初一起给，开工红包开工那天发。', go: [GUONIAN], hits: [{ id: 'kaiye', note: '开工那天发的，先看哪天开工', said: '年后开工' }] })],
  // 日本历注（N36-5）。只认单说的「大安」，不拦去大安这类地名
  [/^大安(吉?日)?$|六曜|友引|^先[胜负勝負]日?$|[佛仏][灭滅]/, (q) => ({ say: `「${q}」是日本历注，不算进这里的吉凶。手机时区在日本的，今日页农历那行写着当天是六曜里的哪一个；怎么轮，《中华择吉》有一段。想知道今天好不好，看今日宜忌。`, go: [{ href: LIUYAO_HREF, label: '《中华择吉》：六曜怎么轮' }, TODAY] })],
  [/花朝|百花生日|花神/, (_, now) => ({ say: `花朝是农历二月十五，民间也叫百花生日，下一个是${md(nextLunarDay(now, 2, 15))}。照这天过，不用挑日子。`, go: [{ href: `#/dianji/jie?k=${encodeURIComponent('花朝')}`, label: '古书里的花朝' }] })],
  [/一粒[万萬]倍|不成就日/, (q) => ({ say: `「${q}」是日本历注，这里没有收，照的是中国的老黄历。想知道今天好不好，看今日宜忌；有事要办，选那件事看哪天好。`, go: [TODAY] })],
  [/书桌|写字台|学习桌|文昌/, (q) => ({ say: '书桌放房间哪一边，古书看的是「文昌位」，填出生年就有。', go: [/文昌/.test(q) ? WENCHANG : DESK, JIU] })],
  // 平常睡觉头朝哪，《备急千金要方》写了（和「我家九宫格」一个说法）；新婚的床另看迎亲方位（r17-N8）
  [/^(?!.*婚床).*(床头|床.{0,2}(朝|怎么|放哪|摆哪|靠哪)|头朝哪|睡觉.{0,3}朝)/, () => ({ say: '平常睡觉，《备急千金要方》说春夏头朝东、秋冬头朝西，别朝北。床不好挪的照旧睡。新婚的床另有摆法。', go: [JIU, T('yingqin', '结婚用的床：看婚床怎么摆')], hits: [{ id: 'anchuang', note: '挪床、换床挑哪天' }] })],
  [/挂画|供桌|供位|神龛|佛龛|奏书/, () => ({ say: '上香的桌子、挂画，书上说选「奏书」那一边，三年换一边。在你家是哪一边，点了大门朝向就看得到。', go: [JIU], hits: [{ id: 'jisi', note: '上香、祭祖挑哪天' }] })],
  // 镜子、绿植、鱼缸这些，收进来的几十部书没写：直说没有，再给能查的（r17-N1）
  [/^(?!.*婚床).*(镜子|窗帘|鞋柜|沙发|书桌|对着(?:门|窗)|门对门|对床|床对|鱼缸|绿植|花瓶|布置|怎么摆|摆哪|^客厅$|^卧室$|^玄关$)/, (q) => ({ say: `「${q}」${/对/.test(q) ? '要不要紧' : /摆|放|布置/.test(q) ? '' : '怎么摆'}，收进来的古书没写，这里不编。照住着舒服、走动不磕碰来就好。书里写了、又不用动工的，是下面几样。`, go: [JIU, DESK, FANG, T('zuoxiang', '房子朝向配日子：哪天和家里的朝向合')], hits: [{ id: 'anchuang', note: '挪床、换床挑哪天' }] })],
  // 回条消息不是出门（r21-30-2）
  [/[回发]不?[回发]?(他|她|TA|ta|前任|对方)?的?(消息|微信|信息|短信)|联系(他|她|前任|对方)|找(他|她|前任)(聊|说)/, () => ({ say: '黄历不管该不该回，你自己拿主意。想看今天和人打交道顺不顺，填了生日，今日页「今天对你」里有「和人」一格。', go: [{ href: '#/today?me=1', label: '看今天对你' }] })],
  [/[朝坐]向.{0,4}日子|日子.{0,4}[朝坐]向/, () => ({ say: '某一天和家里的朝向合不合，在推算里选朝向、选日子就有。', go: [T('zuoxiang', '房子朝向配日子：哪天和家里的朝向合')] })],
  [/风水|[坐朝][东南西北](?!京|安|海|宁)|坐向|朝向|摆设|布局|缺角|户型/, () => ({ say: '房子好不好这里不评。能查的是下面几样，都不用动工，租房子也能看。', go: [JIU, DESK, FANG, T('zuoxiang', '房子朝向配日子：哪天和家里的朝向合')] })],
  [/(今[天日]|明[天日]|每[天日]|[本这]周|一周|星期).{0,3}(运势|运气|运程)|(运势|运气|运程).{0,3}(今[天日]|明[天日]|每[天日]|[本这]周|一周)/, () => ({ say: '每天的运气有两处能看：今天宜什么、几点好；填了生日，还能看这一周哪天对你顺。', go: [TODAY, SUYAO] })],
  [/太岁|流年|本命年|运势|运程|年运|转运|改运|运气/, (q, now) => {
    // 十月起说的是下一年的太岁，过了立春才算新一年，直接带到那年 2 月（同 PickView 祈福页那一句，r24-4）
    const today = iso(now), y = now.getMonth() >= 9 ? now.getFullYear() + 1 : today.slice(5) < '02-04' ? now.getFullYear() : 0;
    const temple = /太岁|转运|改运/.test(q);
    return {
      say: `填出生年，就能看这一年犯不犯太岁、哪几天要小心。${temple && y ? `去庙里安太岁、点灯，一般照庙方的日子；自己挑的，等${y}年立春（2月4日前后）过了再去。` : ''}`,
      go: [BENMING, ...(temple && y ? [{ href: `#/pick?e=qifu&m=${y}-02`, label: `祈福还愿：看${y}年2月哪天好` }] : [])],
      ...(temple && !y ? { hits: [{ id: 'qifu' as EventId, note: '去庙里安太岁、点灯，一般照庙方的日子；想自己挑一天，看「祈福还愿」' }] } : {}),
    };
  }],
  [/神诞|神仙生日|(佛|观音|菩萨|关公|妈祖|财神|土地公)(诞|生日|圣诞)/, () => ({ say: '哪位神哪天生日，在推算里点神名就有。', go: [T('shendan', '神诞与斋日'), { ...REMIND, href: '#/tixing?to=gods' }] })],
  [/吃斋|吃素|素食|斋日|斋戒|持斋|茹素|初一十五|^(拜)?初一$|^十五$|(初一|十五)(上香|吃斋|吃素)/, (_, now) => {
    const two = ([[1, '初一'], [15, '十五']] as const).map(([d, n]) => [nextLunarDay(now, 0, d), n]).filter(([x]) => x).sort((a, b) => a[0].localeCompare(b[0]));
    return { say: `${!two.length ? '' : two[0][0] === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` /* 就是今天（r05-30-5） */ ? `今天就是${two[0][1]}${two[1] ? `；下次是${md(two[1][0])}${two[1][1]}` : ''}。` : `接下来是${two.map(([x, n]) => `${md(x)}${n}`).join('、')}。`}上香、吃斋照初一、十五，不用另挑。`, go: [REMIND, T('shendan', '神诞与斋日：别的斋日、哪位神哪天生日')], hits: [{ id: 'qifu', note: '专门去庙里许愿、还愿的，日子看「祈福还愿」' }] };
  }],
  [/做牙|作牙|牙祭/, () => ({ say: '做牙是每月初二、十六拜土地公（正月不做：二月初二头牙起，腊月十六尾牙止），照这两天办，不用另挑。', go: [], hits: [{ id: 'jisi' }] })],
  // App 首版不带小六壬、眼跳耳鸣占（flags.ts），打包时整段去掉
  ...(CALENDAR_ONLY ? [
    [/小六壬|掐指|掷筊|卜杯|眼皮?跳|跳眼皮|耳鸣|耳热|打喷嚏|心惊/, () => ({ say: '这里没有这一样。拿不定的事照实际情况想清楚；想看这一周哪天对你顺，看宿曜。', go: [SUYAO, TODAY] })],
    [/占卜|算卦|卜卦|起卦|占问|占一卦|算一卦|问事|塔罗/, () => ({ say: '黄历只管哪天办，不管该不该办。拿不定的事照实际情况想清楚，定了要办再来挑日子。想看这一周哪天对你顺，看宿曜。', go: [SUYAO, { href: '#/today', label: '看今日宜忌' }] })],
  ] as [RegExp, (q: string, now: Date) => Asked][] : [
    [/小六壬|占卜|问事|算卦|卜卦|起卦|占问|占一卦|算一卦|掐指|掷筊|卜杯/, () => ({ say: '拿不定的事，挑一样来问。要紧的事照实际情况拿主意。', go: [T('xiaoliuren', '小六壬：拿不定主意，掐指一算'), T('zhanyan', '眼跳耳鸣：老话怎么说'), SUYAO] })],
    [/眼皮?跳|跳眼皮|耳鸣|耳热|打喷嚏|心惊/, () => ({ say: '老话按哪个时辰来说，推算里能查。', go: [T('zhanyan', '眼跳耳鸣：老话怎么说')] })],
  ] as [RegExp, (q: string, now: Date) => Asked][]),
  [/宿曜|本命宿|二十七宿/, () => ({ say: '填农历或公历生日就能看。', go: [SUYAO] })],
  [/关煞|童子煞|小儿煞|犯关/, () => ({ say: '填孩子的生日就能查。', go: [T('guansha', '小儿关煞')] })],
  [/农历|阴历|旧历|阳历|公历|新历|万年历|生日是?(哪天|几号|几月)|^生日$/, () => ({
    say: '想知道公历那天是农历几号，到「今日」点一下日期，选那天。只记得农历生日的，在「我家」的生日里选「农历」，会换成公历。',
    go: [TODAY, JIA, { href: '#/wode', label: '家里人的农历生日，每年提醒' }], hits: [{ id: 'yanke', note: '生日摆酒请客想挑一天，看「宴客开席」' }],
  })],
  // 备孕的几样身体上的事，不拿「搬家」「出行」凑（N23f-6）
  [/同房|排卵|验孕|受孕|备孕检查|测孕/, (q) => ({ say: `「${q}」听医生的，黄历不管这个。想去庙里求一求，看「求子嗣」。`, go: [], hits: [{ id: 'qiusi' }] })],
  [/化疗|放疗|透析|堕胎|打胎|人流|流产|引产|出院|转院|癌|肿瘤|抢救|急诊|病危|病重|生病|发烧|高烧|出血|骨折/, (q) => ({
    say: /抢救|急诊|病危|发烧|高烧|出血|骨折|生病|病重/.test(q) ? '身体的事别等，先去医院，急的打急救电话。不用看日子。' : `「${q}」听医生的，医院排哪天就哪天，不用挑日子。`, go: [],
  })],
  [/网贷|高利贷|借贷|套现/, () => ({ say: '借钱的事别靠看日子来定，说吉说凶都要自己还。先放一晚，和家里人说一声再决定；有人催你马上转钱的，先当骗子防。', go: [] })],
  [/奶粉|尿不湿|尿布|待产包|月嫂|月子餐|月子中心/, (q) => ({ say: `「${q}」不用挑日子，早点备好就行。`, go: [{ href: '#/today?jia=1', label: '到「我家」看宝宝的满月、百日是哪天' }] })],
  [/预产期/, () => ({ say: '在「我家」填预产期，满月、百日是哪天替你算好；生了再改成真实生日。', go: [{ href: '#/today?jia=1', label: '到「我家」填预产期' }, QIMING] })],
  [/送日子|报日子|送日头/, () => ({ say: '男方把挑好的婚期写给女方家，叫送日子。先把婚礼那天定下来，再挑哪天送去。', go: [], hits: [{ id: 'jiaqu', note: '先挑婚期' }, { id: 'dinghun', note: '哪天送过去，和订婚、过大礼一样看' }] })],
  [/剖腹|剖宫|顺产|生孩子|生小孩|生bb|生宝宝|生娃|生仔|[生要][二三]胎|^[二三]胎$/, (q) => ({
    say: /剖/.test(q) ? '医生给的几天都可以，挑哪天都行。生日碰上日历里标「凶」的日子，也不必在意，那些说的是办事，不是生孩子。' : `「${q}」听医生的，哪天生都好，不用挑日子。`,
    go: [{ href: '#/today?jia=1', label: '到「我家」看宝宝的满月、百日是哪天' }, QIMING],
  })],
  [/采访|受访|拜访|做客(?!户)|聚会|见朋友|见同学|同学会|见面(?!礼)/, () => ({ say: '约好的日子照常去。几点合适，看下面。', go: [], meet: true })],
];

/** 年后开工（N02-2）：先说初四到初八照习俗开，不答年前、不答清明。 */
export const KAIGONG = /(年后|节后|过完年|开年|新年|年初[四五六七八]).{0,2}(开工|开门|开业|开张|开市|开档|复工|营业)|^(开年|开市|开工大吉|开工利是)$/;
/** 年前放假收工（34h-2）：以前搜「放假」给的是出行、宴客、签约。 */
export const SHOUGONG = /^(年前|过年|春节|年底)?(厂里|厂子|工厂|厂|店里|店铺|公司|工地|工人)?(什么时候|哪天|几号)?(放假收工|收工放假|放假|停工|收工|歇业|停产|封厂|关厂)(哪天|几号|什么时候|好|日子|的日子)*$/;
/** 问过年的，先到「过年安排」（N05-3）；剩下的话是另一件事（过年搬家、过年回家）的不算。 */
const NIAN = /过大?年|春节|新年|新春|除夕|大?年三十|三十晚上?|大年夜|(?:大年|正月|年)初(?:[一二三四五六七八九十]|十[一二三四五])|年廿?[二]?[四五六七八九]|拜年|年货|年夜饭|团[年圆]饭|守岁|洗邋遢/g;
const NIAN_REST = /安排|怎么|如何|拜|神|祖先|祭|祖|办|买|置|备|准|要|做|什么|哪些?|天|几号|是|的|吃|礼仪|规矩|习俗|日子|时间|今年|明年|注意|事项|过|好|去|在|[，。？?、\s]/g;
const GUONIAN: Go = { href: '#/guonian', label: '过年安排：腊八到元宵哪天做什么' };
const NUM = '一二三四五六七八九十';
/** 不回家、在国外过年的（N34、r08、N36：那张单子一直没看见）：直接到「一周做一件」。人在国内的，去掉寄东西、时差那几件（solo=1）。 */
const YEAR = '过(?:大|新|个)?年|春节|新年|除夕|年夜饭', FAR = '国外|海外|异国|外国|他乡|在外|留学|不回[家国去]|没回[家国去]|回不[了去]|(?:自己)?一个人|独自|英国|美国|加拿大|澳洲|澳大利亚|新西兰|日本|韩国|新加坡|欧洲|德国|法国|伦敦|纽约|洛杉矶|多伦多|温哥华|悉尼|墨尔本|东京';
const AWAY = new RegExp(`(?:${FAR})[^，。]{0,3}(?:${YEAR})|(?:${YEAR})[^，。]{0,3}(?:${FAR})`);
const weekly = (): Go => (inChina() ? { href: '#/guonian?solo=1', label: '一个人过年：一周做一件' } : { href: '#/guonian', label: '在国外过年：一周做一件' });
export function away(q: string, now: Date): Asked | null {
  if (!AWAY.test(q) || /机票|车票|搬家|结婚|旅游|旅行/.test(q)) return null;
  const eve = nextLunarDay(now, 12, 30);
  return { say: `${eve ? `除夕是${eve.slice(0, 4)}年${md(eve)}。` : ''}${inChina() ? '年夜饭吃什么、几天的菜、跟家里几点视频，一周做一件，做完点掉。' : '年夜饭约谁、寄东西回家、和家里几点视频，一周做一件，做完点掉。'}`, go: [weekly()] };
}
function nian(q: string, now: Date): Asked | null {
  const said = q.match(NIAN);
  if (!said || q.replace(NIAN, '').replace(NIAN_REST, '')) return null;
  const k = /初(十?)([一二三四五六七八九十])/.exec(said[0]), n = /年廿?二?([四五六七八九])/.exec(said[0]);
  const eve = !k && !n && /除夕|三十|大年夜|年夜饭|团[年圆]饭|守岁/.test(q);
  const [m, d] = k ? [1, (k[1] ? 10 : 0) + NUM.indexOf(k[2]) + 1] : n ? [12, 21 + NUM.indexOf(n[1])] : eve ? [12, 30] : [1, 1];
  const at = nextLunarDay(now, m, d), name = k ? `正月初${k[1]}${k[2]}` : n ? `腊月廿${n[1]}` : eve ? '除夕' : '大年初一';
  return {
    say: `${at ? `${name}是${at.slice(0, 4)}年${md(at)}。` : ''}${eve ? '贴春联、拜祖先、吃团年饭，都照这天办，不用另挑。' : /年货/.test(q) ? '办年货不用挑日子，除夕前买齐就好。' : /拜年/.test(q) ? '拜年从初一起，不用另挑。' : '哪天拜、哪天做什么照老习俗，不用另挑。'}`,
    go: [inChina() ? GUONIAN : weekly() /* 人在国外的，搜「过年」「除夕」一眼看到那张单子（r32） */, ...(at ? [{ href: `#/today?d=${at}`, label: `${name}那天的宜忌和时辰` }] : [])],
  };
}

export function askSearch(q: string, now: Date): Asked | null {
  if (KAIGONG.test(q)) return { say: kaigongSay(iso(now)), go: [GUONIAN], hits: [{ id: 'kaiye', note: '初四到初八里先挑哪天', said: '年后开工' }] };
  if (SHOUGONG.test(q)) return { say: '厂里、店里年前收工多在尾牙到小年前后，书上没有这一条，不用挑吉日。', go: [GUONIAN], hits: [{ id: 'kaiye', note: '哪天放假收工、哪天请大家吃饭，拜土地公挑几点', said: '放假收工' }] };
  const y = away(q, now) ?? nian(q, now);
  if (y) return y;
  const hit = ASK.find(([re]) => re.test(q));
  if (hit) return hit[1](q, now);
  const f = FEST.find(([re]) => re.test(q));
  // 「中秋回老家」「端午搬家」说的是那件事，不是问哪天过节
  if (!f || q.replace(f[0], '').replace(/节|过|今年|明年|是|哪天|几号|那天|什么时候|公司|宴|聚餐|吃|做|办|请|拜/g, '')) return null; // 「做尾牙」一样是问尾牙（N21f-4）
  const at = nextLunarDay(now, f[2], f[3]);
  const lunar = `${['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][f[2] - 1]}月${f[3] < 11 ? `初${'一二三四五六七八九十'[f[3] - 1]}` : f[3] < 20 ? `十${'一二三四五六'[f[3] - 11]}` : `廿${'一二三四'[f[3] - 21]}`}`;
  return {
    say: `${f[1]}是农历${lunar}${at ? `，下一次是${at.slice(0, 4)}年${md(at)}` : ''}：${f[4]}照这天办，不用另挑。`,
    go: at ? [{ href: `#/today?d=${at}`, label: `看${md(at)}的宜忌和时辰` }, ...(/牙/.test(f[1]) ? [{ href: `#/pick?e=yanke&m=${at.slice(0, 7)}`, label: `公司请客，看${Number(at.slice(5, 7))}月哪天合适` }] : [])] : [], // 直接开在尾牙那个月（N21f-8：12 月底来查，推的是阳历年前）
    ...(f[1] === '小年' ? { hits: [{ id: 'jizao' as EventId }] } : /牙/.test(f[1]) ? { hits: [{ id: 'jisi' as EventId }] } : f[1] === '中元节' ? { hits: [{ id: 'jisi' as EventId }] } : {}),
  };
}
