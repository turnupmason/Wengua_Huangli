/**
 * 判语的白话（创始人 2026-12-06：「写的东西看不懂，是不是直接古籍抓出来的」）。
 * 服务器给的综合依据与《玉匣记》判语是原文或术语；这里译成一般人看得懂的话，原文另在「看原文」里照列。
 */
import { yearSlow } from './hunSay';
import { godDay, lunarMD } from './ya';
export { yearSlow };
import { bigBad, laoJi } from './laoJi';
export { bigBad, laoJi };
import { LABEL_ID, groupOf, isSang } from './eventGroup';
export { isSang };
import { EVENT_LIST, HIDDEN_EVENTS, SHAN_RING, TIP_DOWN, menXiang, nianSay, overseas, showLabel, tipKind, type AlmanacLeafData, type AlmanacZonghe, type EventId } from './almanacShared';
import { commonYi } from './digest';
import { HE_SHANG, oneVoice, taishenSay } from './voice';
export { HE_SHANG, oneVoice, taishenSay };
/** 节气月是哪一段：和屏上的农历月不是一回事，只写起止节气（N25-3）。 */
export const SPAN: Record<string, string> = { 正: '立春到惊蛰', 二: '惊蛰到清明', 三: '清明到立夏', 四: '立夏到芒种', 五: '芒种到小暑', 六: '小暑到立秋', 七: '立秋到白露', 八: '白露到寒露', 九: '寒露到立冬', 十: '立冬到大雪', 十一: '大雪到小寒', 十二: '小寒到立春' };

// 第六轮 L-11：坐山、归忌、四煞、凶煞这几个术语说白话，括号留原名（选日子理由、时辰表、今日、分享同一说法）
/** 葬事的坐山：墓碑背后那一方。 */
export const FEN_ZUO = '坟背靠的方向（坐山）';
/** 「坟坐北（子山）」：坐山换成背靠的方位。 */
export const fenZuo = (shan: string) => `坟坐${menXiang(SHAN_RING[(SHAN_RING.indexOf(shan) + 12) % 24]).dir}（${shan}山）`;
/** 归忌：出处说忌般移、入宅的是忌搬家，其余忌远回、归家。 */
export const guijiSay = (src = '') => `${/般移|入宅|移徙/.test(src) ? '忌搬家' : '忌回家'}的日子（归忌）`;
/** fix16 B3-11（x10）：「逢忌回家的日子」拗口，说「逢归忌（古书说忌远行回家）」；免费预告、免费那一天、最吉卡同一句。 */
export const wgName = (w: string, ev = '') => (w === '归忌' ? `归忌（古书说${ev === 'banjia' ? '忌搬家' : '忌远行回家'}）` : w === '气往亡' ? '气往亡（交节后固定的一天，老书说大事不宜）' : w);
export const wgFreeLine = (wg: string[], ev = '') => `这天逢${wg.map((w) => wgName(w, ev)).join('、')}，所以差一些${wg.includes('归忌') && ev === 'chuxing' ? '；回老家、回程的另挑日子' : ''}`;

const BOOK: Record<string, string> = { 玉匣记: '《玉匣记》', 协纪辨方书: '《协纪辨方书》', 诹吉便览: '《诹吉便览》', 鳌头通书: '《鳌头通书》' };
// 没在表里的书名也加书名号（AI 用户 u1、u3、u5：「董公选择日要览说不宜」）
const bookName = (s: string) => (s.startsWith('臞仙') ? `《臞仙肘后神枢》${s.slice(2)}` : BOOK[s] ?? (s.startsWith('《') ? s : `《${s}》`));

/**
 * 撕页日期下的标签，各配一句白话（创始人 2026-12-07「日子下面的这些东西都啥意思没人看的懂」）。
 * 第二轮试用（n1 n2 n5 u3）：黄黑道、建除、星宿、九星四个标签常一吉一凶并排，读者不知信哪个；
 * 只留黄黑道与建除（总评也是按这两样和宜忌说的），星宿收进今日页「其他老说法」，九星挪到撕页下方单列一行（starPlain）。
 */
// 只说这类日子的性子，不点具体的事（第四轮 H-08：「执日 · 宜守成、收账」而忌里有「收账纳财」，两句打架；具体宜忌看下面）
/** 「平日」会读成平常的日子，又和等级的「平」撞字：写「建除平日」（盲审 s24）。 */
const jianDay = (x: string) => (x === '平' ? '建除平日' : `${x}日`);
const JIANCHU_PLAIN: Record<string, string> = { 建: '万事起头', 除: '除旧布新', 满: '圆满丰收', 平: '平治道路' /* 第九轮 D3（v3-B4）：「平平常常」配一排凶读着像结论；建除平日本义是平治道涂、修饰垣墙 */, 定: '安定', 执: '守成', 破: '大事不宜', 危: '稳着点来' /* 30 天验收 L01-9：「凡事小心」红框像今天会出事 */, 成: '容易办成', 收: '收成、收尾', 开: '开通', 闭: '收藏、闭合' };
/** 撕页宜忌里算「一件事」的名称（其余是神煞名，如「月破（破日）」「诸事不宜」，第四轮 H-25）。「嫁娶」是亥日彭祖忌加的。 */
export const LEAF_EVENT = new Set<string>([...EVENT_LIST.map((e) => e.label), '嫁娶']);
/** 胎神一行去掉「家里没有孕妇不用管」（第四轮 H-29：家里有孕妇时；H-30：正文和说明各说一次）。 */
export const taishenOnly = (now: string) => now.replace(/家里没有孕妇不用管。?/, '');
/** 分享里的胎神一句（第十轮 p14-5：和今日页同一套白话，不说石碓石磨、鸡窝）；后面另接的（「这件事……」）照留，认不得的照原文。 */
export function taishenPlain(now: string, day: string): string {
  const t = taishenOnly(now).replace(/[。；，\s]+$/, '');
  const m = /^这天在.+?；农历这个月在[^。；]+/.exec(t);
  const s = m && taishenSay(`${m[0]}。`, day);
  return s ? `${s.day}；${s.month}${t.slice(m![0].length)}` : t;
}
/** 老黄历、通胜上的叫法（第四轮 H-14）：现代说法后面小字带上；叫法一样或一看就懂的不带。 */
export const OLD_NAME: Record<string, string> = {
  婚嫁: '嫁娶', 订婚定亲: '纳采', 搬家入宅: '入宅、移徙', 求医就诊: '求医疗病', 开业开张: '开市', 签约交易: '立券交易',
  收账纳财: '纳财', 破土动工: '动土', 上任入职: '上官赴任', 祈福还愿: '祈福', 宴客开席: '会亲友',
};
// 标签服从总评（第三轮 A-02、A-03）：诸事不宜、破日旁不挂绿色「吉利」；黑道日而仍有宜办的事，不说「不太吉利」
/** soft：首句说大事另挑、放一放的那天，黄道日只留名称，不写「吉利」「容易办成」（N19-5：绿牌说吉利，下一句叫他别办）。 */
export function leafTags(f0: { huangHei: string; jianchu: string; yi?: string[]; ji?: string[]; tiers?: Tiers }, soft = false, /** 填了生日的：办事顺不顺下面四格按他说，「成日」不再跟一句「容易办成」（r26h：和「办事 缓一缓」同一屏） */ own = false): { text: string; good: boolean | null }[] {
  // 第六轮回归 A-07、新发现 6：宜栏里按这件事合看都不吉的，不当「宜」算（不挂「吉利」）
  const f = { ...f0, yi: f0.yi && goodYi(f0.yi, f0.tiers) };
  const HH: Record<string, [string, boolean]> = { 黄道: ['黄道日：吉利', true], 黑道: ['黑道日：不太吉利', false], 可用: ['可用的日子', true], 不宜: ['不宜办事的日子', false] };
  const hh = HH[f.huangHei];
  const wang = laoJi(f.ji ?? []);
  // 第四轮 A-06：黄道日而宜栏空（月忌、杨公忌、没有特别宜的事）不挂「吉利」
  // 第五轮 A-04、A-23：「黑道日（下面几件事仍宜）」和「不算吉日，但宜……」第一眼像矛盾，说成不碍事
  // 第十轮 p39-6、p25-10：诸事不宜、月忌、杨公忌的日子，「建日：万事起头」这类吉利话不配在旁边，只留名称；破日也只写两个字，「大事不宜」总评已说
  const noDay = !!wang || !!f.ji?.includes('诸事不宜');
  // 第五轮 A-07：月忌先说「逢月忌」（同是月忌的两天写法一样）；诸事不宜先说结论
  // 第十一轮 r04-8、r36-8：诸事不宜、月忌、破日不再写「虽是黄道日」，又好又坏不知道听哪句（点标签、点「?」仍讲黄道是什么）
  const but = hh?.[1] ? (wang ? `逢${wang}` : f.ji?.includes('诸事不宜') ? bigMost(f.tiers) : f.jianchu === '破' ? '逢破日' : f.yi && !f.yi.length ? (f0.ji && fewYi(f0.yi ?? [], f0.ji) ? '黄道日，但能办的事不多' : '黄道日') : f.yi && f.ji && fewYi(f.yi, f.ji) ? '黄道日，但能办的事不多' /* 第八轮 D9（x13、x14、x15）：和宜栏空那一支同一句 */ : ((s) => (s ? `逢${s.slice(0, 3)}` : ''))(f.ji?.find((x) => /^四[离绝]日/.test(x)))) : f.huangHei === '黑道' && !f.ji?.includes('诸事不宜') && f.jianchu !== '破' && f.yi?.length ? '黑道日，宜的几件照办' : '';
  // 30 天验收 L02-9：黑道又没有宜办的，合成一枚，只留一个结论（原来「黑道日：不太吉利」旁边挂「建日：万事起头」）
  if (f.huangHei === '黑道' && f.yi && !f.yi.length) return [{ text: `黑道日、${jianDay(f.jianchu)}：大事另挑`, good: null }];
  // fix16 A06（x11、x14、x16）：「黑道日，但对下面几件事不碍事」和「危日 · 凡事小心」并排读成一句、一个说不碍一个说小心：危日、闭日合成一块说清；和没有宜的那种同一句，一行放得下（r26h）
  if (but === '黑道日，宜的几件照办' && (f.jianchu === '危' || f.jianchu === '闭')) return [{ text: `黑道日、${f.jianchu}日${f.yi!.some((x) => /^(签约|搬家|开业|订婚|结婚|买房|装修)/.test(x)) ? '' /* 下一句就说签约可以（r31j-2） */ : '：大事另挑'}`, good: null }];
  // 第八轮 D9（x16）：黑道日宜的几件照办，和建除那一枚合成一枚，不再两枚标签各说各的
  if (but === '黑道日，宜的几件照办') return [{ text: `黑道日、${jianDay(f.jianchu)}：宜的${f.jianchu === '平' || f.yi!.length > 9 /* 除夕四十多项，不是「几件」（盲审五 w31m-10） */ ? '' : '几件'}照办`, good: null }];
  if (but === '逢破日') return [{ text: '逢破日：大事不宜', good: false }]; // 原来「逢破日」「破日：大事不宜」两枚挨着说同一件事
  if (soft && hh?.[1] && !but && f.jianchu !== '破') return [{ text: `${f.huangHei === '黄道' ? '黄道日' : '可用的日子'}、${jianDay(f.jianchu)}`, good: null }];
  return [
    but ? { text: but, good: null } : hh ? { text: hh[0], good: hh[1] } : { text: f.huangHei, good: null },
    { text: noDay || ((soft || own) && f.jianchu !== '破') ? jianDay(f.jianchu) : `${jianDay(f.jianchu)}：${JIANCHU_PLAIN[f.jianchu] ?? ''}`, good: f.jianchu === '破' ? false : null },
  ];
}

/** 建除十二个字各自宜什么、小心什么（标签点开，第十轮复测 p28-10）。宜忌照《协纪辨方书》卷十，危日忌乘船照通书行船忌日。 */
export const JIANCHU_SAY: Record<string, string> = {
  建: '十二天一轮的头一天，书上说宜上任、出行', 除: '取除旧的意思，书上说宜看病、理发、洗澡、打扫', 满: '取装满的意思，书上说宜收钱、签约、裁衣', 平: '取平整的意思，书上说宜修墙、修路',
  定: '取安定的意思，书上说宜成人礼', 执: '取抓牢的意思，书上说宜捕捉', 破: '这天和这个月相冲。书上说只宜看病、拆旧房，搬家、结婚、开业、签约这些大事避开', 危: '取居安思危的意思，书上说宜安床；通书说乘船、行船避开这天，别的大事也多留个心',
  成: '取办成的意思，书上说宜入学、搬家、开业', 收: '取收进来的意思，书上说宜收钱、添人口', 开: '取打开的意思，书上说宜入学、上任、请客，不办丧葬', 闭: '取关上的意思。书上说只宜修堤、补墙，结婚、搬家、上任、安床这些避开',
};
export const tagSay = (huangHei: string, jianchu: string) => `${huangHei === '黄道' ? '黄道日：老说法里吉神当值的一天。' : huangHei === '黑道' ? '黑道日：老说法里凶神当值的一天，办大事差一些。' : ''}${jianchu}日：${JIANCHU_SAY[jianchu] ?? ''}。这只是单看这一个字，某件事能不能办，看下面那件事的结论；上班、平常出门照常。`;

/** 金符九星值日一行（《玉匣记》金符经；与紫白九星不是一回事，第三轮 A-04 改名）：「立早（凶星）」加一句白话。 */
export function starPlain(star: string): { name: string; text: string; good: boolean | null } {
  const st = STAR[star];
  if (!st) return { name: star, text: '', good: null };
  const good = st.startsWith('吉');
  return { name: `${star}（${good ? '吉星' : '凶星'}）`, text: st.replace(/^[吉凶]星[，。]?/, '').replace(/^（(.*?)）/, '$1'), good };
}

// 宜栏与总评的先后（第二轮试用 n2、n5）：填了「我家」后宜的项数变多、丧葬排到前头。判定不改，只改挑哪几项说、怎么排。
/** 总评优先挑的常用事（按这个次序）。 */
// 理发、洗浴这类日常小事也排前头（第四轮 H-10：理发剃头在第 40 多项，要「看全部」）
// 第五轮 H-01：认亲结拜（会亲友）、考试、学手艺也算常见
const COMMON: EventId[] = ['jiaqu', 'banjia', 'kaiye', 'chuxing', 'titou', 'jisi', 'yanke', 'qiyue', 'dinghun', 'anchuang', 'dongtu', 'qifu', 'maifang', 'shoucai', 'ruxue', 'kaoshi', 'caiyi', 'qiuyi', 'muyu', 'jiebai', 'xueyi'];
const isFarm = (label: string) => HIDDEN_EVENTS.includes(LABEL_ID.get(label)!) || ['农事', '畜牧'].includes(groupOf(label) ?? '');
/**
 * 宜栏按常用程度排：常用事（COMMON 的次序）在前，其次别的，再次丧葬，农事畜牧最后；同一档照原来的好坏次序（第三轮 H-03、H-04：
 * 填了「我家」后宜项变多、安葬排到最前；总评说「宜搬家」，前 8 项里却找不到）。
 */
/** 常见事（第六轮 H-34：举例先挑这些）。 */
export const isCommonLabel = (x: string) => COMMON.includes(LABEL_ID.get(x)!);
/**
 * 第二档：不在 COMMON 里、但一看就懂的居家、生活事（第二次回归 rH H-34：「定磉立柱础、泥壁粉刷」这类工序术语打头）。
 * 宜栏、总评、「按我家另算」、宜栏下合成的一句都按 yiOrder 这一个次序（全站一套）。
 */
const COMMON2: EventId[] = ['zhuangxiu', 'xiuzao', 'anmen', 'anzao', 'xiuchu', 'pingji', 'shangliang', 'gaiwu', 'chaiwu', 'zuoce', 'zhuqiang', 'chuanjing', 'jizao', 'xiezhen', 'namao', 'naquan', 'shangren', 'jiechu', 'saomu'];
/** 今日页宜栏：平常人会办的排前头，买房置产往后（30 天验收 L01-3、19-B）；冷门的排在丧事前面。只改先后。 */
const DAILY: EventId[] = ['jisi', 'titou', 'yanke', 'chuxing', 'qiyue', 'banjia', 'xiezhen', 'xueyi', 'caiyi', 'kaoshi', 'ruxue', 'namao', 'naquan'];
const COLD: EventId[] = ['chuaner', 'titai', 'xiuchu', 'jiebai', 'maifang'];
const yiRank = (x: string) => { const id = LABEL_ID.get(x)!; const i = COMMON.indexOf(id); const j = COMMON2.indexOf(id); return i >= 0 ? i : j >= 0 ? 50 + j : isFarm(x) ? 300 : isSang(x) ? 200 : 100; };
/** 丧事、农事、养殖：宜忌里先收着，点「展开」才列（第十轮 p39-5、p20-8、p03-6、p09-12、p12-11）。 */
export const isQuiet = (x: string) => isSang(x) || isFarm(x) || OLDIE.has(x);
/** 如今几乎没人办的老事，也先收着（第十轮复测 p05-7：首屏「祭灶、安碓磨」）。 */
const OLDIE = new Set(['祭灶', '安碓磨', '染布作染', '酿酒造曲', '做酱', '上书陈情', '受封授职', '造船修船', '起工架马', '定磉立柱础', '设斋建醮', '作厕' /* 1/2 的图上印着它（N13f-5） */]);
export const yiOrder = (yi: string[], daily = false) => { const r = (x: string) => { const i = daily ? DAILY.indexOf(LABEL_ID.get(x)!) : -1; return i >= 0 ? i - DAILY.length : daily && COLD.includes(LABEL_ID.get(x)!) ? 150 : yiRank(x); }; return [...yi].sort((a, b) => r(a) - r(b)); };
/** 今日页宜栏里一件常办的都没有（买房、修厨房、认亲、扫墓、下秧这类）：先说一声（L01-3）。 */
export const coldOnly = (yi: string[]) => yi.length > 0 && !yi.some((x) => ((id) => COMMON.includes(id) && !COLD.includes(id))(LABEL_ID.get(x)!));
/** 头一句不举的：上坟、祭祀、洗头（D-0042 第三条）。 */
export const HUSH = new Set(['扫墓祭墓', '祭祀拜神', '洗头沐浴']);
/** 一句话里举例的几项（第二次回归 H-34）：只举常见的（COMMON、COMMON2），一项常见的都没有才按次序举；后面「等 N 项」由调用处接。 */
export const exampleOf = (xs: string[], n = 3) => { const o = yiOrder(xs); const c = o.filter((x) => yiRank(x) < 100 && !isQuiet(x) /* 宜忌里收着的作厕、祭灶，也不拿来举例 */); return (c.length ? c : o).slice(0, n); };
/** 总评挑的几项：与宜栏同一次序，丧葬类不进总评，除非只剩丧葬类。 */
export function yiTop(yi: string[]): string[] {
  const rest = yiOrder(yi).filter((x) => !isSang(x));
  return rest.length ? rest : yi;
}


/**
 * 撕页一句总评（创始人 2026-12-07「加一句总评」）：只用撕页已有的百事忌、黄黑道与当天宜忌，不另立规则。
 * 诸事不宜时讲清它和时辰的关系（第二轮试用 n1、u1：「诸事不宜」与时辰表上的大吉看着矛盾）。
 */
type Tiers = Partial<Record<EventId, string>>;
/** 宜栏里按这件事合看（选日子同一个结论，撕页 tiers）不到「平」以上吉的去掉；没有 tiers 的照旧。 */
/** 宜栏、总评、分享里的「宜」只列合看上吉、次吉的（填了我家按我家的等级；2026-12-16 创始人「凶在宜里」让人困惑、「没动的都必须处理好」）。 */
export const goodYi = (yi: string[], tiers?: Tiers) => (tiers ? yi.filter((l) => { const id = LABEL_ID.get(l); const t = id && tiers[id]; return !t || /吉/.test(t); }) : yi);
/** 这天按选日子合看不宜的日常小事（理发、看病、考试；第六轮回归 A-03、H-03：只有这几件这天都不忌，才说「日常小事照常」）。洗澡天天洗，不当一件忌（D-0042 第三条，L02-6）。 */
const SMALL: [EventId, string][] = [['titou', '理发'], ['qiuyi', '看病'], ['kaoshi', '考试']];
/** 改不了日子的（同 calendarShare.goAnyway）：总评不说它们「不宜」，要提就写「照常去」（D-0039）；宜忌栏书上原词照列。 */
const GO = new Set<EventId>(['qiuyi', 'kaoshi', 'chuxing']);
export const smallBad = (tiers?: Tiers) => (tiers ? SMALL.filter(([id]) => /凶/.test(tiers[id] ?? '')).map(([, l]) => l) : []);
/**
 * night：这几件这天按选日子是「这件事的时段里没有能用的时辰」（交节当天白天在交节前，常看的 none；第七轮 J3、D-0023 第 2 点）——不说「照常」。
 * yueji：逢月忌（第七轮 J1）：月忌不管理发、洗澡、看病（1.27.0，《协纪》卷十所宜），这几件不宜是别的书、别的原因，分开说，不写进月忌那半句。
 */
/** me：冲到主事的人时他的称呼（第八轮 F22 按 C：宜的只剩宝宝、丧事这类替别人办的事时，总评说「今天冲你，没有特别宜你办的事」）。 */
/** why：这天另逢的神煞（月破、天瘟等，第八轮 D7：不再只说「另有原因」）；yang：逢杨公忌（不宜的小事是别的书另说的）。 */
/**
 * own：这几件小事按「我家」才不宜（通用不凶），单说是按谁的出生年（第八轮二 today#6，x2 阿凯的「空亡」：原来并进「别的古书另说」）。
 * 只说按谁、不说名目：免费和会员、页面和分享同一句（具体名目在会员「按你家另算」那一行）。
 */
export const smallOwn = (generic: Tiers | undefined, tiers: Tiers | undefined, who: string): SmallOpt['own'] => {
  const ids = SMALL.map(([id]) => id).filter((id) => /凶/.test(tiers?.[id] ?? '') && !!generic?.[id] && !/凶/.test(generic[id]!));
  return ids.length ? { ids, who } : undefined;
};
/** jieTail：交节落在白天时「白天没有能用的时辰」后补的半句（第八轮二 today#13）。 */
/** smallWhy：理发、洗澡、看病这天逢的、书上点名忌这件事的凶日（服务器 leaf.smallWhy，第八轮三 today#6）。 */
/** okTail：「照常」后面补一句（第九轮回归 k22-R5：海外交节当天按当地钟点照常的，说为什么）。 */
export type SmallOpt = { okTail?: string; night?: EventId[]; jieTail?: string; yueji?: boolean; why?: string; yang?: boolean; me?: string; own?: { ids: EventId[]; who: string }; smallWhy?: Partial<Record<EventId, string[]>>; /** 发出去的（分享的字、图、链接卡片）：不写凶神的名字，逢什么只写头一样，和首页首句一样（N13g-1）；点不出名、有书的照写书名（D-0036 第 11 条） */ pub?: true };
/** 月忌不管的三件（《协纪辨方书》卷十月忌日所宜：沐浴、整容剃头、求医疗病；考试不在内，server/zonghe.ts YUEJI_YI）。 */
const YUEJI_SMALL = new Set<EventId>(['titou', 'muyu', 'qiuyi']);
/**
 * 大事（常看、选日子常挑的几件）。月忌、杨公忌、诸事不宜的日子，按各件事合看（选日子同一个结论，填了我家按我家）仍是上吉、次吉的，
 * 总评、忌栏不一刀说「大事别办」（第七轮 x10：2027-04-29 月忌又逢天赦，常看搬家、签约次吉，总评却说诸事不宜）。
 */
const BIG: [EventId, string][] = [['banjia', '搬家'], ['kaiye', '开业'], ['qiyue', '签约'], ['chuxing', '出远门'], ['dinghun', '订婚'], ['anchuang', '安床'], ['dongtu', '动土'], ['maifang', '买房'], ['xiuzao', '修造']];
export const BIG_IDS = BIG.map(([id]) => id);
/** 这几件的短叫法认回哪件事：签过、搬过的不再说「不过签约还能办」（16-I）。 */
export const BIG_NAME = new Map(BIG.map(([id, l]) => [l, id]));
/** 这天按各件事合看仍可办的大事（举前三件）。 */
export const bigOk = (tiers?: Tiers) => BIG.filter(([id]) => /吉/.test(tiers?.[id] ?? '')).map(([, l]) => l);
/** 这天按各件事合看是凶的大事（论日第一句用）。 */
export const bigNo = (tiers?: Tiers) => BIG.filter(([id]) => /凶/.test(tiers?.[id] ?? '')).map(([, l]) => l);
/** 这天能不能办大事，一句话：古书论日的大字和宿曜「黄历怎么说」同一句，不留半句「没有特别合适的」。ok：按家里的情况去掉不劝的几件以后剩的。 */
export function bigHead(tiers?: Tiers, ok = bigOk(tiers)): string {
  const no = bigNo(tiers);
  if (ok.length) return `${ok.slice(0, 3).join('、')}${ok.length > 3 ? '等' : ''}能办`;
  if (no.length === BIG.length) return '不宜办大事，平常事照常';
  return no.length ? `${no.slice(0, 2).join('、')}${no.length > 2 ? '等' : ''}别选这天，平常事照常` : '大事可以考虑，算不上好日子';
}
/** 诸事不宜的日子按各件事合看仍吉的大事（选日子同一结论）：总评说「不过签约这天还能办」，宜栏也列出来（第八轮 D7 z8：总评说签约能办、宜栏没有签约）。 */
/** 「大事都不宜」已经包进去的事（分享「另忌」不再逐件列）。 */
export const BIG_LABELS = new Set(['嫁娶', ...EVENT_LIST.filter((e) => [...BIG_IDS, 'jiaqu', 'zhuangxiu', 'shangliang', 'gaiwu', 'anmen', 'anzao', 'shangren', 'xingfan', 'xingchuan', 'anzang', 'pochou', 'gaizang', 'chubin', 'fenjia', 'yangzi', 'shoucai', 'jiechu'].includes(e.id)).map((e) => e.label)]);
export const bigOkLabels = (tiers?: Tiers) => BIG.filter(([id]) => /吉/.test(tiers?.[id] ?? '')).map(([id]) => EVENT_LIST.find((e) => e.id === id)!.label);
const bigList = (ok: string[]) => `${ok.slice(0, 3).join('、')}${ok.length > 3 ? '等' : ''}`;
/**
 * 大事不宜的日子，忌栏的第一句（第十轮 p31-7、p36-5、p27-3、p27-4）：原来只写「书上另外点名忌：祈福还愿」，看着像今天只忌拜佛。
 * 点名几件大事，和复制文字「大事都不宜」同一句；按等级仍可办的（填了我家按我家）不列。
 */
const JI_BIG: [EventId, string][] = [['banjia', '搬家'], ['qiyue', '签约'], ['kaiye', '开业'], ['jiaqu', '结婚'], ['dongtu', '动土'], ['anchuang', '安床']];
export const jiLead = (tiers?: Tiers) => {
  const xs = JI_BIG.filter(([id]) => !tiers?.[id] || /凶/.test(tiers[id]!)).slice(0, 4).map(([, l]) => l);
  return `${xs.length ? `${xs.join('、')}等` : ''}${bigMost(tiers)}`;
};
/** 大事里有一件不到「凶」的就说「多半」（第十四轮 N16-3：「诸事不宜」下面写着「理发 上吉」「签约 平」）。 */
export const bigMost = (tiers?: Tiers) => `大事${BIG.some(([id]) => tiers?.[id] && !/凶/.test(tiers[id]!)) ? '多半' : '都'}不宜`;
/** 照习俗拜神的日子：初一、十五，尾牙、送灶、除夕、清明、中元、冬至，大家常拜的神诞、迎财神、头牙（ya.ts godDay，和选日子祭祀那天同一份）。 */
const BAI = /月(初一|十五)$|^腊月(十六|廿三|廿四)$/;
type JiLeaf = Pick<AlmanacLeafData, 'ji'> & Partial<Pick<AlmanacLeafData, 'lunarLabel' | 'festival' | 'jieqi'>>;
const isGodDay = (f: Omit<JiLeaf, 'ji'>) => !!((x) => x && godDay(...x))(lunarMD(f.lunarLabel ?? ''));
const baiDay = (f: Omit<JiLeaf, 'ji'>) => /除夕|中元/.test(f.festival ?? '') || /清明|冬至/.test(f.jieqi ?? '') || BAI.test(f.lunarLabel ?? '') || isGodDay(f);
/** 忌里不列的：考试、看病的日子不是自己挑的，照常去（N07-3、N13-1）；求子不挂在首页（N23-3）；拜神的日子照常拜（N21-5）。页面、分享、「其余」同一份。 */
export const jiHush = (x: string, f: Omit<JiLeaf, 'ji'>) => /^(考试|求医|看病|求子)/.test(x) || (x === '祭祀拜神' && baiDay(f)) || (x === '祈福还愿' && isGodDay(f)) /* 佛诞那天写「点名忌：祈福还愿」，点进去又说照习俗上香（盲审七 y54f-3） */;
export const jiShown = (f: JiLeaf) => f.ji.filter((x) => !jiHush(x, f));
/** 上面不列的，说一句照常：「上班、开车、接送孩子、考试、看病照常；拜神照常拜。」日子改不了的一起说，不漏一样（N07-B）。 */
export const jiGoSay = (f: JiLeaf, tiers?: Tiers, preg = false) => { const go = f.ji.some((x) => /^(考试面试|求医就诊|诸事不宜)$/.test(x)) || /凶/.test(`${tiers?.kaoshi}${tiers?.qiuyi}`); return [go && '上班、开车、接送孩子、考试、看病照常' /* 常看里「出远门 凶」，怕连开车都不行（盲审七 y25m-7） */, f.ji.some((x) => /^(祭祀拜神|祈福还愿|诸事不宜)$/.test(x)) && baiDay(f) && '拜神照常拜', go && preg && '生孩子不看这个' /* r13-B4 */].filter(Boolean).join('；'); };
/** 不能说「照常」的几件：凶的，加上时段里没有能用时辰的。 */
export const smallOff = (tiers?: Tiers, o: SmallOpt = {}) => SMALL.filter(([id]) => /凶/.test(tiers?.[id] ?? '') || !!o.night?.includes(id)).map(([, l]) => l);
/** 不是吉日、只宜几件的日子（leafSummary 那一句）：不用绿色，也不当「吉利的一天」。 */
export const PLAIN_DAY = /别的大事(?:另挑日子|看宜忌)|不算吉日/;
/** 总评点名不宜的小事里书上没单列的（显示名）：忌栏一并列出，和总评同一份（第十一轮 r27-7：总评说洗澡、考试不宜，忌栏没有）。 */
export const smallMissing = (ji: string[], tiers?: Tiers): string[] => SMALL.filter(([id]) => !GO.has(id) && /凶/.test(tiers?.[id] ?? '')).map(([id]) => EVENT_LIST.find((e) => e.id === id)!.label).filter((l) => !ji.includes(l));
/** 「日常小事照常」那半句：按这天各件小事的实际等级说哪件照常、哪件不宜（第六轮回归 A-03：月忌等日子四件全不忌的很少，不能一律说照常）。 */
export const smallSay = (tiers?: Tiers, o: SmallOpt = {}): string => {
  const own = SMALL.filter(([id]) => !GO.has(id) && /凶/.test(tiers?.[id] ?? '') && !!o.own?.ids.includes(id));
  if (!own.length) return smallSay0(tiers, o);
  // 第九轮 D1：按出生年已说不宜的，不再进「白天没有能用的时辰」（1/5「理发、洗澡按你的出生年不宜；理发、洗澡、考试白天没有…」说两遍）
  const rest = smallSay0(Object.fromEntries(Object.entries(tiers ?? {}).filter(([id]) => !own.some(([x]) => x === id))) as Tiers, { ...o, own: undefined, night: o.night?.filter((id) => !own.some(([x]) => x === id)) });
  return [`${own.map(([, l]) => l).join('、')}按${o.own!.who}的出生年不宜`, rest.replace(/^小事、日常出门照常(（[^）]*）)?；?/, '')].filter(Boolean).join('；');
};
const smallSay0 = (tiers?: Tiers, o: SmallOpt = {}) => {
  const all = smallBad(tiers).length === SMALL.length;
  // 改不了日子的，白天没有能用的时辰也是照常去，不说「改天」（L01-CC2）
  const gone = SMALL.filter(([id]) => GO.has(id) && (/凶/.test(tiers?.[id] ?? '') || !!o.night?.includes(id)));
  const bad = SMALL.filter(([id]) => (all || !GO.has(id)) && /凶/.test(tiers?.[id] ?? ''));
  const night = SMALL.filter(([id]) => ![...bad, ...gone].some(([b]) => b === id) && !!o.night?.includes(id));
  const ok = SMALL.filter(([id]) => tiers?.[id] && ![...bad, ...gone, ...night].some(([b]) => b === id));
  const L = (xs: [EventId, string][]) => xs.map(([, l]) => l).join('、');
  const nightSay = night.length ? `${L(night)}白天没有能用的时辰${(o.jieTail ?? '').replace('这几件', night.length > 1 ? '这几件' : '它')}` : '';
  const tail = (night.some(([id]) => id === 'qiuyi') ? '；真有病照常看医生' : bad.length || night.length ? '，不急的改天' : '') + (gone.length ? `；${L(gone)}照常去` : '');
  // 第十轮回归 iOS（iPhone 17 冬至 12/22 宜第一行掉出首屏 9px）：四件全不宜时一句说完，只点明不是因为月忌
  // 第八轮 D7（k12、k16、z8）：「另有原因」说出是什么——逢别的神煞就点名
  // 第八轮三 today#6：没有别的神煞可点名时，按这几件各自书上点名的凶日说（「看病逢「天吏」凶日，老书说不宜」）；书上没点名的说「另有老书说这天不宜」
  const hush = o.pub && Object.values(o.smallWhy ?? {}).some((w) => w.some((n) => !n.startsWith('《'))), whys = (id: EventId) => (hush ? [] : o.smallWhy?.[id] ?? []);
  const named = (xs: [EventId, string][]) => [...new Set(xs.flatMap(([id]) => whys(id).filter((n) => !n.startsWith('《'))))].slice(0, 2);
  // D-0036 第 11 条：点不出凶日名的，说出是哪部书说不宜（不写卷数；《剋择讲义》是俗忌，不说「逐日表」）；服务器没给书名的仍说「另有老书说这天不宜」
  const bookOf = (id: EventId) => whys(id).find((n) => n.startsWith('《'));
  const bookSay = (xs: [EventId, string][]) => [...[...new Set(xs.map(([id]) => bookOf(id)).filter(Boolean))].map((b) => `${b}${b === '《剋择讲义》' ? '' : '逐日表'}说这天不宜${L(xs.filter(([id]) => bookOf(id) === b))}`), ...(xs.some(([id]) => !bookOf(id)) ? [`${L(xs.filter(([id]) => !bookOf(id)))}${o.pub ? '' : '另有老书说'}这天不宜`] : [])].join('；');
  // 回归 rg3 z8-B2：几件各逢各的凶日时分开说（「理发逢「天瘟」、看病逢「灾煞」凶日」），不把别件的主因安到这件头上
  const nm = (id: EventId) => whys(id).filter((n) => !n.startsWith('《')).slice(0, 2).join('|');
  const groups = (xs: [EventId, string][]) => { const g = new Map<string, [EventId, string][]>(); const k0 = xs.map(([id]) => nm(id)).find(Boolean) ?? ''; for (const x of xs) { const k = nm(x[0]) || k0; g.set(k, [...(g.get(k) ?? []), x]); } return [...g]; };
  // 第九轮回归（RF3）：名字本身以「日」结尾的（平日、收日、满日）不再接「凶日」；分开说时「凶日」和最后一组相同的前几组共用句尾那一个
  const sfx = (ns: string[]) => (ns.every((n) => /日$/.test(n)) ? '' : '凶日');
  const q = (ns: string[]) => ns.map((n) => `「${n}」`).join('');
  const feng = (ns: string[]) => `${q(ns)}${sfx(ns)}`;
  const badSay = (xs: [EventId, string][]) => {
    if (o.why) return `${L(xs)}逢${o.why}不宜`;
    const gs = groups(xs);
    if (gs.length > 1) { const last = sfx(gs[gs.length - 1][0].split('|')); return `${gs.map(([k, ys], i) => `${L(ys)}逢${q(k.split('|'))}${i < gs.length - 1 && sfx(k.split('|')) === last ? '' : sfx(k.split('|'))}`).join('、')}，老书说不宜`; }
    return named(xs).length ? `${L(xs)}逢${feng(named(xs))}，老书说不宜` : bookSay(xs);
  };
  // 第九轮 D3（x20-T2、z12-T4、ios17-3）：前半句已说「大事逢月忌别办」，小事直说因为什么也不宜，不再括号里「不是月忌」
  if (o.yueji && bad.length === SMALL.length) return `${o.why || !named(bad).length ? '' : ((x) => (x.length ? `${L(x)}这类` : ''))(bad.filter(([id]) => id !== 'qiuyi' && id !== 'kaoshi')) /* 看病、考试改不了日子，不列成不宜（D-0039） */}小事${o.why ? `因为${o.why}也不宜` : named(bad).length ? '，老书说也不宜' /* 不写「丁凶、灾煞」这些没解释的名目，写清是哪几件（盲审六 x18m-15） */ : bad.some(([id]) => bookOf(id)) ? `也不宜（${bookSay(bad.filter(([id]) => bookOf(id)))}）` : o.pub ? '也不宜' : '也都不宜（另有老书说不宜）'}；真有病照常看医生`;
  if (o.yueji) {
    const ex = (xs: [EventId, string][]) => xs.filter(([id]) => YUEJI_SMALL.has(id));
    const eb = ex(bad);
    const eo = ex(ok);
    const kb = bad.filter(([id]) => !YUEJI_SMALL.has(id));
    // 第十轮回归（真 Safari 首屏）：一句说短——照常的说照常，不宜的说「另有原因」（不是月忌），考试照月忌说不宜
    if (!eb.length && !ex(night).length) return ([!tiers ? '理发、看病这类小事月忌不管，照常' : eo.length ? `${L(eo)}这类小事月忌不管，照常` : '', nightSay, kb.length ? `${L(kb)}这天不宜` : ''].filter(Boolean).join('；') + tail).replace(/^；/, '');
    return [
      eo.length ? `${L(eo)}照常` : '',
      eb.length ? `${badSay(eb)}${o.pub ? '' : '（不是月忌）'}` : '',
      nightSay,
      kb.length ? `${L(kb)}${eb.length ? '也' : '这天'}不宜` : '',
    ].filter(Boolean).join('；') + tail;
  }
  if (!bad.length && !night.length) return `小事、日常出门照常${o.okTail ?? ''}${tail}`;
  // 四件全不宜时一句说完（H-01：免费＋16e＋冬至那一屏总评多一行就把宜栏挤出首屏）
  // 第九轮 D3（k10-T1、x12-T4）：说出是哪条（D-0036 第 11 条），不光说「小事也都不宜」
  if (bad.length === SMALL.length) { const r = o.why ? `逢${o.why}` : named(bad).length ? `逢${feng(named(bad))}` : bad.every(([id]) => bookOf(id)) ? bookSay(bad) : ''; return `理发这类小事也不宜${r ? `（${r}）` : ''}；真有病照常看医生`; } // 第十一轮：首屏说「适合剪指甲」的日子，不能又写成什么小事都不行
  // 第八轮 D7（z15）：杨公忌本身只管大事，小事不宜是别的古书这天另说的（所以两次杨公忌小事说法会不同）
  return [ok.length ? `${L(ok)}照常${o.okTail ?? ''}` : '', nightSay, bad.length ? (o.yang ? badSay(bad) : `${L(bad)}这天${ok.length ? '' : '也'}不宜`) : ''].filter(Boolean).join('；') + tail;
};
/** D-0038 第五节：小事里没有一句「照常」时，先说还能照常做什么，不只剩一串「不宜」。 */
/** 平常小事里这天算吉的一两件（坏日子的总评先说它，第十轮复测 p28-1）。 */
const FIT: [EventId, string][] = [...SMALL, ['caiyi', '做衣服'], ['xiezhen', '拍照'], ['diaoyu', '钓鱼'], ['chuchong', '除虫']];
/** 前面已说「上班、平常出门照常」的，后面只接小事里不一样的。 */
const smallTail = (tiers?: Tiers, o: SmallOpt = {}) => { const s = smallSay(tiers, o); return !s || s.startsWith('小事、日常出门照常') ? '' : `；${s}`; };
const goOn = (s: string) => (/照常(?!看|去)/.test(s) ? s : `上班、平常出门照常；${s}`);
/** 「平常干活、出门、买卖照常」这类话（第二次回归 A-06、新发现 3、4）：只有这四件小事这天都不凶时才说；有凶的改照 smallSay 逐件说。far：书上这天忌出远门。 */
const dailySay = (tiers: Tiers | undefined, far: boolean, o: SmallOpt = {}) => {
  const b = smallOff(tiers, o);
  if (!b.length) return far ? '平常干活、买卖照常，出远门最好改天' : '平常干活、出门、买卖照常';
  return `${goOn(smallSay(tiers, o))}${far && smallBad(tiers).length < SMALL.length ? '；出远门最好改天' : ''}`;
};
/** 宜栏空时那一句（今日页、选日子页撕页同一句）：「日常照常」也只在四件小事都不凶时说（第二次回归 A-06、新发现 3）。 */
// fix16 A10（x12）：月忌、诸事不宜的日子宜栏同一句开头（原来 12/13「没有特别宜办的大事」、12/22「没有宜办的事」，分享三天都是前者）
export const yiNone = (ji: string[], tiers?: Tiers, o: SmallOpt = {}) => (smallOff(tiers, o).length ? '没有特别宜办的大事；做家务、收拾屋子这些照常' /* 30 天验收 L02-2：不只剩一句没有；花钱、见面归「今天对你」说，这里不提（r01-30-4、r04-30-4） */ : ji.includes('诸事不宜') ? '没有特别宜办的大事，日常小事照常' : '没有特别宜办的大事，日常照常');
/** 总评「冲主事的人」那一句的开头（leafSummary o.me）；选日子这件事可以办时改说「别的事：这天冲×，别的大事另挑日子」（补做2 k19-B5）。 */
export const meLead = /^总的来说：(这天|今天)冲(.+?)，没有特别宜.+?办的事，大事另挑日子；/;
/** notYi：同一页「按我家另算」说不太合适的几项，总评不拿来举例（第二次回归 A-07、新发现 5）。 */
/** o.night：时段里没有能用时辰的几件小事（交节当天，第七轮 J3）。 */
export function leafSummary(huangHei: string, yi0: string[], ji: string[], day: '今天' | '这天' = '这天', tiers?: Tiers, notYi: string[] = [], o: SmallOpt = {}): { text: string; good: boolean } {
  // 第六轮回归 A-07、新发现 6：总评说「宜某事」，只说按这件事合看也吉的（不和宜栏旁「按这件事合看：凶」打架）
  const yi = ((xs) => (o.pub && xs.every(isSang) ? [] /* 发出去的不说丧事 */ : xs))(goodYi(yi0, tiers).filter((x) => !notYi.includes(x)));
  // 第五轮 H-01：有常见事就只挑常见事说（春节总评原来是「宜学手艺、穿耳洞、雕塑神像」），冷门的留在下面宜栏
  const top = (xs0: string[]) => {
    // 上坟、祭祀、洗头不当头一句的例子，除非只有它们（D-0042 第三条，r03-1）
    const loud = xs0.filter((x) => !HUSH.has(x));
    const all = yiTop(loud.length ? loud : xs0);
    // 举的几件和「每天一句」（提醒、小组件、「明天」那行）同一份
    const c = commonYi(all.map(showLabel)).slice(0, 3);
    const xs = c.length ? c : exampleOf(all).map(showLabel);
    return `${xs.join('、')}${xs0.length > xs.length ? '等' : ''}`;
  };
  // 月忌、杨公忌与「诸事不宜」同一套写法（第四轮 A-06：12/13 月忌写「平常的一天」，12/22 月忌写「诸事不宜」）
  const wang = laoJi(ji);
  const huang = huangHei === '黄道' || huangHei === '可用';
  // 第五轮 H-05：黄道日又诸事不宜，头一句就说清以哪个为准；第六轮 H-22：月忌、杨公忌、月破等诸事不宜的日子同一句（原来两种说法读着像两种轻重）
  // 第十轮复测 p27-3、p28-1：破日又没有宜的，也走这一套（原来「虽是黄道日，但没有特别宜办的大事；搬家……这些都忌；上班照常……」，照常的话在最后）
  if (wang || ji.includes('诸事不宜') || (!yi.length && bigBad(ji))) {
    // 2026-12-17：月忌又逢杨公忌（端午）两样都说，和下面宜忌说明对得上
    // 第十轮 p25-10：标签写「破日」、正文写「月破」是一回事，只叫一种
    const mark = [...new Set([wang, ...ji.filter((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜')].filter((x): x is string => !!x).map((x) => x.replace(/日$|（.*?）$/g, '').replace('月破', '破日')))].slice(0, o.pub ? 1 : 9).join('、');
    // 第七轮 J1：月忌不管理发、洗澡、看病（1.27.0），这几件这天不宜另有原因，分开说
    const others = mark.split('、').filter((x) => x && x !== wang).join('、');
    // 第十轮 p01-7、p02-3、p03-5、p06-11、p16-9、p26-7：先一句能照做的话（大事别挑、上班出门照常），逢什么放后面括号里；「虽是黄道日，但」上面标签已说，不再拐弯
    const small = smallSay(tiers, { ...o, yueji: wang === '月忌', yang: wang === '杨公忌', why: others });
    const ok = bigOk(tiers);
    // 大事都凶才说「另挑日子」（原来写「别专门挑」，和忌栏两个说法，还有人听反，盲审七 y30m-2）；有只到「平」的（常看里写「平」），说「最好另挑日子」，不和「平，可考虑」打架
    const flat = !!tiers && BIG.some(([id]) => tiers[id] && !/凶/.test(tiers[id]!));
    const why = (extra = '') => { const t = [mark && `逢${mark}`, extra].filter(Boolean).join('；'); return t ? `（${t}）` : ''; };
    if (!ok.length && !flat && !o.own && smallBad(tiers).length === SMALL.length) {
      // 大事小事都不宜：一句说完；小事另有原因的（不是同一个破日）带在括号里
      const extra = others || (mark && (o.pub || /^[^、]*「?(?:天罡|河魁)」?[^、]*$/.test(small))) ? '' /* 前面说了逢什么，不再单补一个没解释的「天罡」（盲审二 s06f-10）；天瘟、灾煞是理发、看病自己的忌，照说 */ : small.replace(/；真有病照常看医生$/, '').replace(/^理发这类小事也不宜（(.*)）$/, '$1').replace(/^小事因为(.*)也不宜$/, '另逢$1').replace(/^小事(?=逢)/, '另').replace(/^小事也不宜（(.*)）$/, '$1').replace(/^(理发这类)?小事也不宜$/, '');
      return { text: `总的来说：${day}上班、平常出门照常；大事小事都另挑日子${why(extra)}；真有病照常看医生。`, good: false };
    }
    const big = ok.length ? `大事多半不宜，不过${bigList(ok)}这天还能办` : flat ? '大事最好另挑日子' : '大事另挑日子';
    // 第十轮复测 p28-1：先说这天适合什么（没有就说上班出门照常），再说不宜；已说适合的几件后面不再说「照常」
    const fit = tiers ? FIT.filter(([id]) => /吉/.test(tiers[id] ?? '') && !o.night?.includes(id)).slice(0, 2) : [];
    const small2 = fit.length ? smallSay(Object.fromEntries(Object.entries(tiers!).filter(([id]) => !fit.some(([x]) => x === id))) as Tiers, { ...o, yueji: wang === '月忌', yang: wang === '杨公忌', why: others }).replace(/^[^；]*这类小事月忌不管，照常(；|$)/, '') : small;
    return { text: `总的来说：${day}${fit.length ? `适合${fit.map(([, l]) => l).join('、')}；` : ''}上班、平常出门照常${o.okTail && small2.startsWith('小事、日常出门照常') ? o.okTail : ''}；${big}${why()}${!small2 || small2.startsWith('小事、日常出门照常') ? '' : `；${small2}`}。`, good: false };
  }
  // 第九轮 D8（k21-B1，F22 C）：冲到主事的人那天，总评先说「冲你，没有特别宜你办的事」，不再「不算吉日，但宜上任入职」「吉利的一天，宜满月酒」
  if (o.me && yi.length) return { text: `总的来说：${day}冲${o.me}，没有特别宜${o.me}办的事，大事另挑日子；${dailySay(tiers, ji.includes('出行远行'), o)}。`, good: false };
  // 第五轮 A-34：黄道而逢破日，忌一大串，不说「吉利的一天」
  if (huang && yi.length && ji.some((x) => /破日/.test(x))) return { text: `总的来说：${day}逢破日，大事不宜；只宜${top(yi)}；上班、平常出门照常。`, good: false };
  // 第六轮 H-29、A-20：黄道日只宜一两件、忌一大串，不说「吉利的一天」
  if (huang && yi.length && fewYi(yi, ji)) {
    const bad = yiTop(ji.filter((x) => LEAF_EVENT.has(x))).filter((x) => COMMON.includes(LABEL_ID.get(x)!) && !GO.has(LABEL_ID.get(x)!)).slice(0, 3).map(showLabel);
    return { text: `总的来说：${day}虽是黄道日，但宜的事少，只宜${top(yi)}${bad.length ? `；${bad.join('、')}这些都忌` : ''}。`, good: false };
  }
  // 按家里算只剩丧事能办的，不说「吉利的一天，宜立碑、修坟改葬」（N13f-3：首页说大事另挑，发出去的图说吉利）
  if (huang && yi.length && yi.every(isSang)) return { text: `总的来说：${day}上班、平常出门照常；没有特别宜办的大事；家里有丧事的，${top(yi)}可以办。`, good: true };
  // 第七轮 J4：吉利的一天里理发、洗澡、看病、考试有不宜的（如 2027 年春节），跟一句，不和常看的「凶」打架；等级不改
  if (huang && yi.length && !ji.some((x) => /^四[离绝]日/.test(x)) /* 立夏等的前一天，月历上是红点（2027-05-05） */) {
    const off = smallOff(tiers, o), go = off.filter((x) => /看病|考试/.test(x)), no = off.filter((x) => !go.includes(x));
    return { text: `总的来说：吉利的一天，宜${top(yi)}${no.length ? `；${no.join('、')}这天不宜` : ''}${go.length ? `；${go.join('、')}照常去` : ''}。`, good: true };
  }
  // fix16 A09（k16 表姐家）：按家里算合适的只剩丧事（除灵）时，不说「但宜除灵」（家里刚生宝宝读着刺眼），先说大事另挑，丧事放后面
  if (yi.length && yi.every(isSang)) return { text: `总的来说：不算吉日，大事另挑日子；家里有丧事的，${top(yi)}可以办。`, good: true };
  // 第十一轮 r01-9、r39-1：先说能做的，不拿「不算吉日」开头（一周里三天都是这句）；PLAIN_DAY 认这一句，颜色用中性的
  const noGo = tiers?.chuxing ? /凶/.test(tiers.chuxing) : noTravel(ji), many = yi.filter((x) => BIG_LABELS.has(x) && !top(yi).includes(showLabel(x))).length > 2;
  if (yi.length) return { text: `总的来说：宜${top(yi)}；上班、平常出门照常，${noGo ? (many ? '出远门另挑日子，' : '出远门和') : '' /* 和「今天不宜出远门」对得上（盲审五 w58f-7） */}别的大事${many ? '看宜忌' /* 宜栏里还有好几件大事，不叫人都另挑（盲审三 t05m-7） */ : '另挑日子'}。` /* 第十轮复测 p03-5 */, good: true };
  // 2026-12-16：只有吉的进宜栏，黄道日宜栏空、忌一大串的（如 2026-12-16），也点出都忌的几件，不只说「没有特别宜办的大事」
  if (huang && fewYi(yi, ji)) {
    const bad = yiTop(ji.filter((x) => LEAF_EVENT.has(x))).filter((x) => COMMON.includes(LABEL_ID.get(x)!) && !GO.has(LABEL_ID.get(x)!) && !/^理发|^洗头/.test(x) /* 后半句会说 */).slice(0, 3).map(showLabel);
    return { text: `总的来说：${day}上班、平常出门照常；虽是黄道日，但没有特别宜办的大事${bad.length ? `；${bad.join('、')}这些都忌` : ''}${smallTail(tiers, o)}。`, good: false };
  }
  // 分开「大事」和平常干活，给出路（第四轮 H-03：老人以为不能赶集、下地）
  // 第五轮 A-09：忌栏有「出行远行」时不说「出门照常」
  const far = ji.includes('出行远行');
  // D-0022 第 35 点（H-30）：宜栏空时说「没有特别宜办的大事」，不像通用栏漏了
  // 第二次回归新发现 3、4：理发、洗澡、看病、考试这天有凶的，不说「小事可以办」「平常干活、买卖照常」（和忌栏「小事也都不宜」、常看「考试 凶」打架）
  if (huang) return smallOff(tiers, o).length ? { text: `总的来说：${day}上班、平常出门照常；没有特别宜办的大事${smallTail(tiers, o)}。`, good: false } : { text: '总的来说：平常的一天，没有特别宜办的大事，小事可以办。', good: true };
  // 第十轮复测 p28-1：先说能照常做什么
  return { text: `总的来说：${day}${dailySay(tiers, far, o)}；日子不太吉利，大事最好另挑日子。`, good: false };
}

/**
 * 节日当天总评先说的节俗（D-0022 第 35 点，H-01：春节总评原来先说「宜学手艺、穿耳洞」）。
 * 键是撕页的节日名（server/almanac.ts festOf，「元宵节」写作「元宵」）或节气名；只写通行节俗，取自今日页节俗栏（server/today-extra.ts JIESU，民间习俗）。
 * 春节一句照裁决原话「拜年、出门照常」。
 */
export const FEST_LEAD: Record<string, string> = {
  元旦: '新年头一天，跟家人朋友说声新年好' /* 小艾 38h-4：元旦那天头一句说的是请客、装修 */, 春节: '拜年、出门照常', 元宵: '赏花灯、吃元宵', 端午: '吃粽子、挂艾草菖蒲', 七夕: '拜七姐、乞巧', 中元: '祭祖', 中秋: '赏月、吃月饼、一家团圆',
  重阳: '登高、敬老', 腊八: '喝腊八粥', 除夕: '吃团年饭、守岁', 清明: '扫墓祭祖、踏青', 冬至: '做冬、拜祖先照常，一家团圆' /* 第十轮 p20-11：后面紧跟「大事小事都另挑日子」，先说清拜祖先不受影响 */,
};
/** 总评已说了 FEST_LEAD 那一句，节俗一行只说没说过的（2026-12-17：清明、中秋、腊八原来一屏一字不差说两遍）；空串＝没有别的可说。 */
const FEST_MORE: Record<string, string> = {
  春节: '派红包（粤港叫「利是」）', 元宵: '猜灯谜；南洋叫「十五暝」，有未婚女子抛柑求姻缘的习俗', 端午: '各地赛龙舟', 七夕: '传说是牛郎织女相会的日子',
  中元: '民间又叫盂兰节，有烧衣、施孤的习俗，有的地方七月十四就办；这天多不办喜事', 中秋: '', 重阳: '岭南有这天前后拜山扫墓的习俗', 腊八: '', 除夕: '贴春联（粤港叫「挥春」）、给小辈压岁钱', 清明: '',
  冬至: '粤港叫「做冬」，有「冬大过年」的说法；北方多吃饺子，南方多吃汤圆',
};
/** 家里有白事的头一年：除夕、春节这一行不叫人贴春联、派红包、给压岁钱；各地不一样，只说照长辈的（D-0047 第 92 条）。 */
const FEST_MOURN: Record<string, string> = { 春节: '今年过年从简，照家里长辈说的办', 除夕: '今年过年从简，照家里长辈说的办' };
/** 节俗各行（[名, 说法]）去掉总评已说过的；返回「名：说法。」连起来。mourn：这家在过世一年以内（services/family.ts mournYear）；发给别人的那份不传。 */
export function jiesuRest(rows: [string, string][], names: string[], mourn = false): string {
  const n = names.find((x) => x && FEST_LEAD[x]);
  return rows.map(([name, t]) => {
    if (mourn && FEST_MOURN[name]) return `${name}：${FEST_MOURN[name]}。`;
    if (!n || (name !== n && name !== `${n}节`)) return `${name}：${t}`;
    return FEST_MORE[n] ? `${name}：${FEST_MORE[n]}。` : '';
  }).join('');
}
/** 节日这一句：节日名或节气名有节俗的给「春节：拜年、出门照常。」；这天书上忌出行远行时，「出门照常」改说出远门另挑（如 2026 年春节）。 */
export function festLead(names: string[], ji: string[]): string {
  const n = names.find((x) => x && FEST_LEAD[x]);
  if (!n) return '';
  const t = FEST_LEAD[n];
  // 第六轮 A-34：和今日页「出远门」那一行同一个判断（诸事不宜、月忌的春节也说出远门改天）
  return `${n}：${noTravel(ji) && t.includes('出门照常') ? t.replace('出门照常', '走亲戚照常；出远门（出差、旅行）最好改天') : t}。`;
}
/** 第十一轮 r18-2、r18-6：没有节日名、日子却由习俗定死的几天，今日页也先说照常办（和选日子祭祀拜神、开业那天同一口气）。 */
const FOLK_OPEN: Record<string, string> = { 四: '民间开工开市的日子（各地不一），照习俗开门的照常开，新店头一次开张另挑', 五: '北方叫「破五」，南方多在这天迎财神', 六: '老话「六六大顺」，也有挑这天开门的', 七: '人日，旧说是人的生日', 八: '图「八」和「发」音近，常有人挑这天开市，照常开' }; // 连着五天不说同一句（r33e-1），开店怎么办只在头一天说（N01g-5）；初五、初七的说法同 season.ts
export const folkLead = (lunar: string): string => (/^正月初[四五六七八]$/.test(lunar) ? `${lunar}：${FOLK_OPEN[lunar.slice(-1)]}。`
  : lunar === '腊月十六' ? '尾牙：商家做牙，拜土地公、请员工吃饭照常。' : lunar === '二月初二' ? '二月初二：龙抬头、头牙，拜土地公照常。' : /^腊月廿[三四]$/.test(lunar) ? `${lunar}：${lunar.endsWith('三') ? '北方' : '南方'}小年，送灶君照常。`
  : lunar === '四月初八' ? '佛诞（释迦牟尼佛圣诞）：上香照常。' : lunar === '正月初九' ? '正月初九：拜天公照常。' /* 盲审七 y54f-3、y16f-10 */
  : lunar === '十月初一' ? '十月初一：寒衣节，给过世的亲人送寒衣、祭拜照常。' : lunar === '十月十五' ? '十月十五：下元节，水官生日，去庙里、在家拜照常。' /* 盲审六 x54m-9、10：原来今日页一个字没提，还叫人穿新衣 */ : '');
/** 第九轮 iOS 终版（春节）：节俗第一句已说「出远门最好改天」的，总评忌的那串不再列「出行远行」（同一段说两遍）。页面、分享共用。 */
export const festNoTravelDup = (fest: string, t: string) => (/出远门/.test(fest) ? t.replace(/、出行远行(?=[、这])|出行远行、/g, '') : t);
/** 这天不宜出远门（第四轮 A-25、第五轮 H-28）：书上忌出行，或诸事不宜、月忌、杨公忌。今日页「出远门」一行、节日总评共用。 */
export const noTravel = (ji: string[]) => ji.some((x) => /出行|远行|诸事不宜|月忌日|杨公忌日/.test(x));
/** 宜少忌多（第六轮 H-29）：宜只有一两件，忌二十件以上。 */
// fix16 A28（k11）：春节这类宜 5 项、忌 33 项的也算宜少忌多（原来只认宜 2 项以内），标签、总评不再挂「吉利」
const fewYi = (yi: string[], ji: string[]) => { const n = ji.filter((x) => LEAF_EVENT.has(x)).length; return n >= 20 && ((yi.length <= 5 && n >= 6 * yi.length) || !yi.some(isCommonLabel) /* 宜的全是穿耳洞、孵小鸡鸭这类，不叫「吉利的一天」 */); };

/** 九星值日（《玉匣记》金符经）白话。 */
const STAR: Record<string, string> = {
  妖星: '凶星。古书说上任、嫁娶、盖房、开店、搬家、入宅碰上它，一年内家人有灾、惹官司、失盗、家产败退',
  惑星: '凶星。古书说修造、嫁娶、搬家、上任、开店、安葬碰上它，一年内诸事衰败',
  禾刀: '凶星。古书说上任、修造、盖房、嫁娶、搬家、开店碰上它，一年内有疾病、丧事、血光之灾',
  卜木: '凶星。古书说修造、嫁娶、搬家、开店、安葬碰上它，三年内有惊吓、口舌是非、破财，诸事衰败',
  角己: '凶星。古书说修造、嫁娶、搬家、开店、安葬、上任碰上它，两年内有失盗、家业败退',
  立早: '凶星。古书说修造、嫁娶、开店、上任碰上它，一年内家人离散、做事不顺',
  煞贡: '吉星（名字里有「煞」字，其实是吉星），能化解不吉。古书说做大事碰上它，三年内升官或添田宅',
  直星: '吉星，能化解不吉。古书说三年内有喜事、生财',
  人专: '吉星，能化解不吉。古书说三年内升官、发财',
};

/** 彭祖百忌二十二句（逐日干、日支各一句）的白话。 */
const PENGZU: Record<string, string> = {
  甲: '甲日不宜开仓，古书说财物会耗散', 乙: '乙日不宜栽种，古书说种下去长不好', 丙: '丙日不宜修灶，古书说会招灾', 丁: '丁日不宜剃头，古书说头上会生疮',
  戊: '戊日不宜接受田地，古书说对田主不利', 己: '己日不宜撕毁契约，古书说双方都受损', 庚: '庚日不宜织布，古书说织机会空转', 辛: '辛日不宜做酱，古书说做出来主人吃不上',
  壬: '壬日不宜放水，古书说堤防难守', 癸: '癸日不宜打官司，古书说理亏敌强',
  子: '子日不宜问卜，古书说自惹灾殃', 丑: '丑日不宜行冠礼、戴冠上任，古书说难回故乡', 寅: '寅日不宜祭祀，古书说鬼神不来享用', 卯: '卯日不宜挖井，古书说水不甜',
  辰: '辰日不宜哭泣，是一条老忌讳', 巳: '巳日不宜出远门，古书说财物会藏匿不见', 午: '午日不宜盖屋顶，古书说屋主会变动', 未: '未日有服药的旧忌讳，仅作民俗参考，服药请遵医嘱',
  申: '申日不宜安床，是一条老忌讳', 酉: '酉日不宜请客，古书说主人客人都受损', 戌: '戌日不宜吃狗肉，古书说夜里作怪', 亥: '亥日不宜嫁娶，古书说夫妻分离',
};
const pengzuPlain = (x: string) => x.replace(/彭祖百忌：([甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥])不[^，）]*，[^（）；]*/g, (_m, k: string) => `彭祖百忌说${PENGZU[k] ?? ''}`);

/** 神煞名的一句解释（「古书说」都是古书的说法）。 */
export const GLOSS: Record<string, string> = {
  天贼: '古书说主失盗', 火星: '古书说主火灾', 天火: '古书说主火灾', 重丧: '老说法办丧事避开这天', 重复: '老说法办丧事避开这天', 阴阳错: '阴阳不和的凶日', 阴错: '阴阳不和的凶日', 阳错: '阴阳不和的凶日',
  长短星: '每月固定的几天，旧说忌签约交易、裁衣、收钱', 河魁: '这个月的凶神', 天罡: '这个月的凶神', 魁罡: '这个月的凶神', 血支: '古书说忌扎针见血', 血忌: '古书说忌扎针见血', 破群: '古书说买禽畜不利', 灭没: '月相和值日星宿相碰的凶日',
  转杀: '凶日', 触水龙: '古书说忌坐船渡水', 龙神会: '古书说龙神聚会，忌行船', 水痕: '古书说忌酿酒、做酱、行船', 猖鬼败亡: '凶日', 死气: '古书说阳气从这里转弱，忌看病、栽种', 月杀: '「三煞」之一', 月厌: '大事多半忌，旧时最忌出门、嫁娶、搬家',
  正四废: '一季里五行最衰弱的日子', 四废: '一季里五行最衰弱的日子', 傍四废: '一季里五行较衰的日子', 归忌: '古书说忌远行回家、搬家', 往亡: '古书说忌出行、搬家', 受死: '凶日，只宜打猎、除虫', 伏断: '古书说诸事难成',
  土符: '古书说忌动土', 土瘟: '古书说忌动土', 天转: '古书说忌动土', 地转: '古书说忌动土', 四离: '春分、夏至、秋分、冬至的前一天，古书说忌出远门、上任、嫁娶、搬家', 四绝: '立春、立夏、立秋、立冬的前一天，古书说忌出远门、上任、嫁娶、搬家', 天狗: '古书说忌拜神求福', 红沙: '凶日', 九丑: '凶日', 杨公忌: '老说法里一年十三天的凶日', 月忌: '每月初五、十四、廿三', 门光星: '古书说值这颗星的日子宜安门',
  江河离: '古书说忌行船', 河伯死: '古书说忌行船', 天地转杀: '古书说忌动土', 冰消瓦解: '凶日', 四逆: '古书说忌出行',
  // 第五轮 H-43
  劫煞: '「三煞」之一', 月德合: '最好的几位吉神之一，大事小事都宜', 空亡: '老书算小不利，办事容易落空', 旬空: '老书算小不利，办事容易落空',
};
const termOf = (t: string, at?: string) => { const x = [at, GLOSS[t]].filter(Boolean).join('；'); return x ? `${t}日（${x}）` : `${t}日`; };

/** 闽台通书（《剋择讲义》）的嫁娶大忌：只提醒、不降级（第三轮 F-33）。 */
/** 只有闽台通书才避的俗忌（披麻日等），免费卡、页顶、会员日详情同一句（D-0047 第 65 条）。 */
export const MINNAN_ONLY = '只有闽南、台湾一带讲究避开，别处照用';
export const MINNAN_TAIL = `官修《协纪辨方书》不忌，${MINNAN_ONLY}`; // 2026-12-17：不说「只提醒、不降级」
/** 这天有闽台通书另列的嫁娶忌（三杀、披麻、天狗、六十女逢凶日等）：好日子的等级旁加小字（第三轮 F-33）。 */
export const minnanJi = (cautions: string[]) => cautions.some((c) => /《剋择讲义》列为(大忌|嫁娶忌)/.test(c) || /女逢\S日凶——.*闽台通书口径/.test(c));
/** 《玉匣记》行嫁月表的「大利月」：不再当好处说（第三轮 F-32）；妨翁姑等月照旧降等。 */
export const isDaliyue = (r: string) => /女命行嫁大利月$/.test(r);
/** 行嫁月表两说并列（第三轮 F-32）：家庭用户折叠里看一次，不在每个候选日重复。 */
export const DALIYUE_NOTE = '行嫁月表（大利月、对父母公婆不利的月份等）出自《玉匣记》等通书；官修《协纪辨方书》和胡晖《选择求真》都认为不可靠、不取。对家里人不利的月份照通书避一避；「大利月」只算《玉匣记》一部书赞成，别的书不看它。';
/** 同上，那条老讲究的化解（服务器原话写「今年是新人的婚凶年（男厄、女产年）：」）。 */
export const slowCure = (t: string) => t.replace(/^今年是新人的婚凶年（[^）]*）：/, '介意「新人宜缓」的，这天有化解：');
/** 婚凶年（第三轮 F-30）：选日子与合婚统一说「婚凶年：降一等，仍可办」，不说「不宜出嫁、不宜娶亲」。 */
/** 同一个属相、同一条忌说了两位的（夫妻同属，或一个人既当主事人又当女主人），并成「属羊的人」一条（r17-3）。 */
export const sameShu = (xs: string[]) => { const f = (x: string) => x.replace(/^(属.的).+?(本命)/, '$1人$2'); return [...new Set(xs.map((x) => (xs.filter((y) => f(y) === f(x)).length > 1 ? f(x) : x)))]; };
/**
 * 第二十轮 M1：《剋择讲义》那句（server/b050.ts b050Why：「《剋择讲义》：这天逢天火日（俗忌不用，《永吉通书》也这么说）；…，不宜」）的短白话。
 * 首句、「为什么」、✕ 不利只说名目；出处、几部书也这么说，只在依据里说一次。句尾「，不宜」「，降一等」照留（tierTrace 认）。
 */
export function kzShort(w: string): string {
  const m = /^《剋择讲义》(（只这一部书说）)?：这天逢(.+?)(，(?:不宜|降一等))?$/.exec(w);
  if (!m) return w;
  const raw = m[2].split(/；(?![^（]*）)/);
  // 新人命冲妻星天官等（「男方辛未命正冲天官（壬寅日）」）本是白话，照原样说
  const ming = raw.filter((x) => /^(男方|女方)\S+命/.test(x));
  const names = sameShu(raw.filter((x) => !ming.includes(x)).map((x) => x.replace(/（[^（）]*(?:（[^（）]*）[^（）]*)*）/g, '').replace(/^(安门|开市)周堂值(?:「[^」]*」|凶)$/, '$1周堂的凶位') /* 「债木」看不懂（N24-8） */));
  // 带引文的括号（「彭祖百忌「亥不嫁娶」」）照留，不然只剩「亥日」看不懂；级别、出处、能不能看见等括号去掉
  const gloss = new Map(raw.map((x) => [x.replace(/（[^（）]*(?:（[^（）]*）[^（）]*)*）/g, ''), (x.match(/（[^（）]*「[^（）]*）/g) ?? []).join('')]));
  const shi = names.filter((x) => /^[日月](全|偏|环|半影|环全)?食$/.test(x));
  const rest = names.filter((x) => !shi.includes(x));
  // 第二十轮 L6：日月食说清对办事的影响（服务器只在办事地能看见时才算进来）
  // 通读 C103：定日、闭日是建除十二日，不是老通书另列的神煞，直说「这天是闭日」
  const jc = rest.filter((x) => /^[建除满平定执破危成收开闭]日$/.test(x));
  const sha = rest.filter((x) => !jc.includes(x));
  const light = m[1] || m[3] === '，降一等' || rest.every((x) => /周堂/.test(x)); /* 周堂类最多降一等（D-0025 追加），不说「诸事难成」 */
  return [...ming, rest.length ? `${jc.length ? `这天是${jc.join('、')}${sha.length ? '，' : ''}` : ''}${sha.length ? `${jc.length ? '又逢' : '老通书说这天逢'}${sha.map((x) => `「${x}」${gloss.get(x) ?? (x.endsWith('周堂的凶位') ? '（按农历日子八天轮一回，这天轮到不好的一格）' : '')}`).join('').replace(/^「属(.)的人本命三杀(日又相刑)?」$/, (_m, a: string, y?: string) => `「三杀」（一种凶煞），犯属${a}的人${y ? '，又相刑' : ''}`)}` : ''}${light ? '，稍有不利' : sha.length && !sha.every((x) => /^(?:[甲乙丙丁戊己庚辛壬癸]日|[长短]星日?)$/.test(x)) /* 「丁日」只忌这一件，不叫诸事难成（r05-30-6）；长短星只忌开店、签约、裁衣几样（盲审七 y59f-7） */ ? '，诸事难成' : '，这件事不宜用'}` : '', shi.length ? `这天有${shi.join('、')}，当地能看见；老通书说日月食当天不宜办事` : ''].filter(Boolean).join('；') + (m[3] ?? '');
}
/** 《剋择讲义》那句留着句尾给 kzShort 分轻重；别的句子照旧先去掉「，降一等」（hunPlain 会把婚凶年的句尾改写）。 */
const kzKeep = (w: string) => (w.startsWith('《剋择讲义》') ? w : w.replace(/，降一等$/, ''));
/** 「命正冲天嗣」一类是推命的行话，备孕、怀孕的看了害怕：只说老书讲的是哪方面不太顺（第十轮复测 z7-N3；意思照《剋择讲义》六十女、D-0037 Q5）。 */
const MING_OF: Record<string, string> = { 天嗣: '求子', 天官: '男方的事业', 妻星: '夫妻和睦', 夫星: '夫妻和睦' };
export const mingSay = (t: string) => t.replace(/(?:这天)?逢?(?:男方|女方|新郎|新娘)[甲-癸\u4e00-\u9fff]{2}命[正偏]冲(天嗣|天官|妻星|夫星)(?:（[^（）]*）)?/g, (_m, s: string) => `老书说这天对${MING_OF[s]}不太顺`);
export const hunPlain = (w: string, now = new Date()) =>
  mingSay(kzShort(yearOfZhi(w, now))).replace('忌般移、远回', '忌搬家、远行回家') /* 「般移」像错字（盲审七 y59f-11） */.replace(/是属(.)的(新郎|新娘)不宜(?:娶亲|出嫁)的年份（合婚说的婚凶年(?:，(.+?))?）(，降一等)?$/, (_x, a: string, who: string, book: string | undefined, down: string | undefined) => `是属${a}${who}的婚凶年（${book ? `${book}的说法` : '合婚的说法'}）${down ? '：降一等' : ''}`)
    // fix16 B1-18（x9）：只知新娘时「对新郎不利」读着像按新郎算的，注明是按新娘生肖查的妨夫月
    .replace(/^这个月（节气月(\S+?)月）对新郎不利/, '这个月（节气月$1月）对新郎不利（按新娘的生肖查行嫁月表，叫「妨夫月」）');
/** 行嫁月里对谁不利的那几个月，头一眼只这么说（主线裁决 r14h-1）。 */
export const MONTH_OFF = '这个月不是新娘的大利月';
/**
 * 头一眼（日签、答案卡、列表、分享、几天比一比）不写「对谁不利、克谁」：是哪一方、哪方面，收在「每部书怎么说」里（r14h-1、r12h-3）。只改说法，等级不动。
 * 师傅核对单照旧写全（ProView 用 hunPlain）。
 */
export const mildHun = (t: string) => t
  .replace(/(?:按(?:女方|新娘)(?:的)?生肖，)?(?:这个月(?:（节气月\S+?月）)?|\S\S到\S\S这一段)(?:出嫁)?对(?:公婆|新娘的父母|女方的父母|新娘自己|新娘本人|新郎|新娘)(?:稍有)?不利(?:（[^（）]*(?:行嫁月表|已不在)[^（）]*）)?/g, MONTH_OFF)
  .replace(/老书说这天对(?:求子|男方的事业|夫妻和睦)不太顺/g, '有一部老书按出生年说另挑')
  .replace(/老通书说这天逢((?:「[^」]+」(?:（[^（）]*）)?)+)(，(?:诸事难成|稍有不利|这件事不宜用))?/g, (all, x: string, tail = '') => {
    const xs = x.match(/「[^」]+」(?:（[^（）]*）)?/g) ?? [], who = xs.flatMap((s) => { const m = /^「属(.)的(\S{1,8}?)本命三杀/.exec(s); return m ? [`${({ 男方: '新郎', 女方: '新娘' } as Record<string, string>)[m[2]] ?? (/^(事主|女主人|祭主)$/.test(m[2]) ? `家里属${m[1]}的人` /* 「事主」是日课单的行话（盲审五 w56m-7） */ : m[2])}`.replace(/^((?!家里).+)$/, `$1（属${m[1]}）`)] : []; });
    const rest = xs.filter((s) => !/^「属.的\S{1,8}?本命三杀/.test(s)).join('');
    return who.length ? `${rest ? `老通书说这天逢${rest}${tail}，也` : '这天'}和${who.join('、')}的生肖不太合` : all;
  })
  .replace(/彭祖百忌说亥日不宜嫁娶，古书说夫妻分离/g, '老讲究亥日不嫁娶')
  .replace(/古书歌诀说对婚姻不利/g, '有一首老歌诀说宜另挑')
  .replace(/^(留意：)?这天是「白虎大杀入中宫」日，(\S+?)说不宜/, '$1$2说这天不宜')
  .replace(/说这是最凶的$/, '说这一种最要避开');
/** 领证只是登记：大利月、对公婆父母好不好那几句不说（r14-B、r14h-1），别的理由照说，等级不动。 */
export const WED_MONTH = /公婆|父母|大利月|行嫁|对新(?:郎|娘)\S{0,4}不利/;
export const noInlaw = (t: string) => (t.match(/[^；。]+[；。]?/g) ?? []).filter((x) => !WED_MONTH.test(x)).join('').replace(/；$/, '');
/**
 * 婚嫁「退一步」写明那一条有多少部书不讲究（1.26.0，D-0022 第 6 点）：
 * 婚凶年（男命禁婚年等）《协纪辨方书》《象吉通书》都没有这一条（B007、B011 全书检索无「禁婚」）；
 * 对新人、父母公婆不利的月份（行嫁月表）《协纪辨方书》判为伪托、《选择求真》不取。
 */
export const hunLax = (w: string) => (/婚凶年|不宜(出嫁|娶亲)的年份/.test(w) ? '《协纪辨方书》《象吉通书》都没有这一条' : /^这个月（节气月/.test(w) ? '《协纪辨方书》判为伪托、《选择求真》不取' : '');
const XPH_XING: Record<string, string> = Object.fromEntries([...'子丑寅卯辰巳午未申酉戌亥'].map((z, i) => [z, '卯戌巳子辰申午丑寅酉未亥'[i]]));
const XPH_PO: Record<string, string> = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
const XPH_HE: Record<string, string> = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
const CHONG_OF: Record<string, string> = Object.fromEntries([...'子丑寅卯辰巳午未申酉戌亥'].map((z, i, a) => [z, a[(i + 6) % 12]]));
const XPH_HAI: Record<string, string> = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
/**
 * 这天和谁相刑、相破、相害（1.26.0，D-0022 第 17、41 点：维持只避冲，候选卡上标出，只提醒、不改等级）。
 * people：[称呼, 生肖地支]；自刑（辰午酉亥）不算；skip 里的几样已另算（婚嫁、订婚的新人刑已不列候选）。
 */
/** xzGood：这天「我家」算进等级的相合（服务器 xz.good）；给了的话，六合不在里面（这件事不按这位升降，如订婚的新娘、不主事的家人）就不说「按六合算」（第二次回归 A-13）。 */
export function xingPoHai(dayZhi: string, people: [string, string][], skip: string[] = [], xzGood?: string[]): string[] {
  const ani = (z: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(z)];
  // 第六轮 A-11：一个人（单身女性）既当主事人又当女命，按人只说一次
  return [...new Set(people.flatMap(([who, z]) => {
    // fix16 B1-04：寅申、巳亥这类既相冲又相刑的，冲已另说（降等或提醒），不再另说一句「相刑（只提醒）」
    if (CHONG_OF[z] === dayZhi) return [];
    const k = z !== dayZhi && (XPH_XING[z] === dayZhi || XPH_XING[dayZhi] === z) ? '刑' : XPH_PO[z] === dayZhi ? '破' : XPH_HAI[z] === dayZhi ? '害' : '';
    // 第六轮 A-24：寅亥、巳申既六合又相破（刑），说清按六合算，相破只提醒
    // fix16 B1-05：和日课单同一句，括号里说完（「既六合又相破（按六合算，相破只提醒）」）；没升等的说为什么
    const heOk = !xzGood || xzGood.some((g) => g.includes(`与本命${z}六合`));
    return k && !skip.includes(k) ? [XPH_HE[z] === dayZhi ? (heOk ? `和${withShu(who, ani(z))}既六合又相${k}（按六合算，相${k}只提醒）` : `和${withShu(who, ani(z))}既六合又相${k}（这件事升等只看主事的那一位，这个六合不加分；相${k}只提醒）`) : `和${withShu(who, ani(z))}相${k}`] : [];
  }))];
}
/** 同一人既六合、又刑（破、害）的合成一句（第六轮 G-23）：good 是相合的白话，xph 是「和某某（属X）相刑」。 */
export function heXing(good: string[], xph: string[]): { good: string[]; xph: string[] } {
  // fix16 C1-06：「和新郎（属猪）既六合又相破，按六合算，相破」也认（寅亥、巳申），不再和「✓ 生肖六合」各说一遍
  const both = xph.map((x) => /^和(.+?（属.）)(?:既六合又)?相(.)/.exec(x)).filter((m): m is RegExpExecArray => !!m && good.some((g) => g.includes(`${m[1]}的生肖六合`)));
  return {
    good: good.map((g) => { const m = both.find((b) => g.includes(`${b[1]}的生肖六合`)); return m ? `${g.replace(/（十二生肖里最相配的一对）(，最好)?/, '')}，也相${m[2]}，不碍事` : g; /* 第八轮 T2.3：不再「（最相配的一对）（也算相刑）（升一等）」三个括号连着，也不「最相配」又「相刑」 */ }),
    xph: xph.filter((x) => !both.some((b) => b.input === x)),
  };
}
/**
 * 候选卡、核对单的刑破害一句（第七轮 k4、x7）：同一生肖、同一种的几个人合成一句（「和宅主、外婆（都属虎）」）；
 * 「既六合又相破，按六合算，相破」改成「既六合又相破（按六合算，相破只提醒）」，不再读不通。
 */
export function xphLine(xs: string[]): string {
  if (!xs.length) return '';
  const groups = new Map<string, { who: string[]; ani: string; tail: string }>();
  for (const x of xs) {
    const m = /^和(.+?)（属(.)）(.*)$/.exec(x);
    if (!m) {
      groups.set(x, { who: [], ani: '', tail: x });
      continue;
    }
    const g = groups.get(m[2] + m[3]) ?? { who: [], ani: m[2], tail: m[3] };
    g.who.push(m[1]);
    groups.set(m[2] + m[3], g);
  }
  const say = [...groups.values()].map((g) => {
    // fix16 B1-05：xingPoHai 已直接给括号写法；旧写法（存档的快照）照旧换掉
    const tail = g.tail.replace(/^既六合又相(.)，按六合算，相.$/, '既六合又相$1（按六合算，相$1只提醒）').replace(/^既六合又相(.)，这件事不因这个六合升等，相.$/, '既六合又相$1（这件事升等只看主事的那一位，这个六合不加分；相$1只提醒）');
    return g.who.length ? `和${g.who.join('、')}（${g.who.length > 1 ? '都' : ''}属${g.ani}）${tail}` : tail;
  });
  // 补做2（x3-T2）：只说「相害」不知道要不要紧——单纯的刑、破、害（新人刑害另算进等级，不在这里）末尾说一句「影响不大」
  return `这天${say.join('、')}${[...groups.values()].every((g) => /^相.$/.test(g.tail)) ? '，影响不大' /* 上一行可能正说「大事要避」，不说「不碍大事」（盲审三 t05m-11） */ : ''}`; // 2026-12-17：不说「只提醒，不改等级」，放在「留意」里就够
}
/** 吉星「三年内升官或添田宅」「升官、发财」对题的事：营造、上任、开业、买房（第六轮 F-46）。 */
export const UP_OK = new Set<string>(['xiuzao', 'dongtu', 'shangliang', 'gaiwu', 'shangren', 'shoufeng', 'maifang', 'kaiye']);
/** fix16 B1-10：别的事（婚嫁、出行、丧葬、宝宝……）去掉「古书说……升官、添田宅、发财」那半句；选日子各处、日课单同一条。 */
export const upOff = (s: string, ev?: string) => (!ev || ev === 'all' || UP_OK.has(ev) ? s : s.replace(/。古书说[^。；]*?(升官|发财|添田宅)[^。；]*/g, ''));
/** 「今年（未年）」：那一天所在的未年不一定是今年（第四轮 F-52），写成「2027 年（未年）」；正是今年的照旧。 */
function yearOfZhi(w: string, now: Date): string {
  const m = /^今年（(.)年）/.exec(w);
  if (!m) return w;
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  // 立春（约 2 月 4 日）前还算上一年
  const y0 = now.getFullYear() - (now.getMonth() === 0 || (now.getMonth() === 1 && now.getDate() < 4) ? 1 : 0);
  const y = y0 + ((ZHI.indexOf(m[1]) - (((y0 - 4) % 12) + 12) % 12 + 12) % 12);
  // 小白不认得「午年」，写成生肖年（马年）
  const an = '鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(m[1])];
  return w.replace(m[0], y === y0 ? `今年（${an}年）` : `${y}年（${an}年）`);
}

/** 只给程序与师傅看的说明（某某未计、请复核），不放进白话。 */
export const isInternal = (s: string) => /未计|尚未计入|请师傅复核/.test(s);

export const liJueSay = (x: string) => (x === '离' ? '春分、夏至、秋分、冬至的前一天叫「四离」' : '立春、立夏、立秋、立冬的前一天叫「四绝」');
const cleanup = (s: string) =>
  pengzuPlain(s)
    // 第八轮三 H2：丁日剃头《玉匣记》引彭祖百忌、《鳌头》剃头篇都忌，合成一句（aotouTitou 不再另说丁日）
    .replace(/^忌丁火日（彭祖百忌说丁日不宜剃头，古书说头上会生疮）$/, '忌丁火日（彭祖百忌说丁日不宜剃头，古书说头上会生疮；《鳌头通书》剃头篇也说丁日不宜）')
    .replace(/；?(专项|本口径)(按|从)《玉匣记》[^；。]*/g, '')
    // 第三轮 F-33：写清是哪一派、本 App 不降级（创始人 1.8.0、1.10.0 定的「只提醒」）
    .replace(/《剋择讲义》列为(大忌|嫁娶忌)(（官修不忌）)?/g, (_x, k: string) => `《剋择讲义》（闽台通书）列为${k}；${MINNAN_TAIL}`)
    .replace(/（闽台通书口径，只作提醒）/g, '（闽台通书的说法）')
    .replace(/（只作提醒）|[，；]只作提醒|（排法据通书）/g, '')
    .replace(/不在《(.+?)》所用之列/g, (_x, b: string) => `${yxjBook(b)}不用这种日子`)
    .replace(/官修已删周堂/g, '清代官修的书已不用周堂这个说法')
    .replace(/（官修不忌）/g, '（清代官修的书不忌）')
    .replace(/相穿（六害）/g, '相害（六害）')
    .replace(/（有姑则忌）/g, '（有婆婆的才忌）')
    // 1.32.0（D-0028 Q24）：写明月厌妨翁、厌对妨姑
    .replace(/（妨翁，有翁则忌）/g, '（古书说妨公公，有公公的才忌）')
    .replace(/（妨姑，有姑则忌）/g, '（古书说妨婆婆，有婆婆的才忌）')
    .replace(/按上个月算这天只到「/g, '按上个月算这天会落到「') // 第四轮 F-81：「只到大凶」不通
    .replace(/(按上个月算这天犯[^「]*?)，只到「/g, '$1，会落到「') // 第五轮 A-45：犯了几条之后的「只到」也改
    .replace(/[；，]+$/, '');

/** 《剋择讲义》六十女所犯名目的一句解释；分享、详情的「时辰不要选」（share.ts）同一份。 */
export const SIXTY: Record<string, string> = { 反目: '老书说夫妻失和', 箭刃: '老书说不吉', 夫星绝墓死: '老书说对丈夫不利', 孤辰寡宿: '老书说主孤独', 河上翁杀: HE_SHANG.split('，')[0], 天嗣绝墓死: '老书说对子嗣不利' };

/** 篇名归书：「某某吉日（《鳌头通书》）」属《鳌头通书》，其余属《玉匣记》。 */
/** 「《甲》冬季与《乙》」这类多篇名：逐篇归书，同一部书只写一次书名。 */
function listsPhrase(mid: string): string {
  const out: string[] = [];
  let depth = 0;
  let buf = '';
  let lastBook = '';
  for (const ch of mid) {
    if (ch === '《') {
      if (depth === 0 && buf) out.push(buf), (buf = '');
      depth++;
      if (depth === 1) continue;
    } else if (ch === '》') {
      depth--;
      if (depth === 0) {
        const p = yxjBook(buf);
        const book = p.slice(0, p.indexOf('》') + 1);
        out.push(book === lastBook ? p.slice(book.length) : p);
        lastBook = book;
        buf = '';
        continue;
      }
    }
    buf += ch;
  }
  if (buf) out.push(buf);
  return out.join('').replace(/」「/g, '」、「');
}

// 2026-12-17：「铺筵设席」出《鳌头通书》卷三，判语里没带书名的也不能说成《玉匣记》
const yxjBook = (b: string) => { const m = /^(.+)（《(.+)》）$/.exec(b); return m ? `《${m[2]}》「${m[1]}」` : b === '铺筵设席' ? '《鳌头通书》「铺筵设席」' : `《玉匣记》「${b}」`; };
const todo = (y: string) => (/^《(.+)》$/.test(y) ? `${yxjBook(y.slice(1, -1))}说这天不宜` : `古书说不宜${y.replace(/^「(.+)」$/, '$1')}`);
const WHO: Record<string, string> = { 女方: '女方', 男方: '男方' };
const MARRY_WHO: Record<string, string> = { 父母: '女方的父母', 翁姑: '公婆', 夫主: '新郎', 本身: '新娘本人' };

/** 判语、留意事项的白话（认不出的去掉内部用语后照原样）。 */
export function plainLine(s0: string): string {
  const s = nianSay(s0.trim()).replace(/（只说明）$/, ''); // 走查 2026-12-20：规则里「只说明」是内部标记，页面不露
  if (s.includes('的孝子当天留意')) return plainLine(s.replace('的孝子', '的子女')); // 女儿也算（盲审六 x51m-9）；服务器、旧单子里存的照原话
  // 走查 2026-12-20：冒号套冒号、讲作灶的话出现在搬家页顶，改成一句白话（等级不变）
  if (s.startsWith('正绝烟火：《选择求真》列表后斥为')) return '正绝烟火日：《剋择讲义》忌这天，这里照它算；另一部书《选择求真》认为这一说是以讹传讹，还说有名家专挑这天作灶';
  let m: RegExpExecArray | null;
  // fix16 C2-18：债木日 1.8.0 定只提醒（ZHENGLI R28）；cleanup 把「只作提醒」删了，读着像忌了还照排，写明等级不变
  // 第十二轮回归 j2-2：1.29.0 起《剋择讲义》安门的灭门、争讼已算进等级，债木仍照 R28 只提醒（D-0025 第 15 条没点名债木）
  if (s.startsWith('安门周堂值「债木」：')) return '安门的「周堂」这天落在凶位「债木」：《剋择讲义》《永吉通书》（债不星日）忌安门；安门周堂里只有「争讼」降等，「债木」照旧只提醒，等级不变';
  // 1.40.0（D-0035 F01 组合 A）：婚凶年、太岁冲新人、新人六害改只提醒（服务器 coupleChecks tips）
  if ((m = /^今年（(.)年）是属(.)的(新郎|新娘)不宜(?:娶亲|出嫁)的年份（合婚说的婚凶年(?:，(.+?))?）(?:，只提醒（等级不变）)?$/.exec(s))) return yearSlow('今').replace('年', `年（${m[1]}年）`);
  if (s.startsWith('今年是新人的婚凶年')) return slowCure(s).replace(/（只说明）$/, '');
  if ((m = /^今年（(.)年）太岁冲(新郎|新娘)的生肖（(属.)(?:，《选择求真》也这么说)?）(?:，只提醒（等级不变）)?$/.exec(s))) return `今年（${m[1]}年）太岁冲${m[2]}（${m[3]}），留意即可`;
  if ((m = /^这天与(新郎|新娘)的生肖相害（\S\S六害，(属.)）(?:，只提醒（等级不变）)?$/.exec(s))) return `这天和${m[1]}（${m[2]}）的生肖相害，留意即可`;
  // 两句判语用「；」连在一起时，各自译
  if (s.includes('；')) {
    const parts = s.split('；');
    const outs = parts.map((x) => plainLine(x));
    if (parts.length > 1 && outs.every((o, i) => o !== parts[i])) return outs.filter(Boolean).join('；');
  }
  // 第五轮 A-25：出行上吉、「七部都赞成」又「《协纪》忌远回」字面打架：说清出门可以、回程另挑
  // 1.26.0（D-0022 第 3 点）：出行逢归忌、往亡，搬家逢往亡，合看降一等
  // 第六轮 F-01：一句说完（降等的那条理由不再另说一遍，见 plainZonghe、bestCaution）；D-0023 第 3 点：卡上写「回家、回程的另挑」
  if (s.startsWith('归忌日：《协纪辨方书》忌远回、归家')) return '这天是归忌日（《协纪辨方书》忌远行回家），已降一等；回老家、回程的另挑日子'; // fix16 B3-11：不说「忌回家的日子」
  if (s.startsWith('往亡日：《协纪辨方书》《永吉通书》均忌远行')) return '这天是往亡日（《协纪辨方书》《永吉通书》忌远行），已降一等';
  if (s.startsWith('往亡日：《协纪》《永吉通书》《剋择讲义》均忌入宅、移徙')) return '这天是往亡日（《协纪》《永吉通书》《剋择讲义》忌搬家入宅），已降一等';
  // 1.27.0（D-0023 第 3、4 点）：搬家逢归忌降一等；气往亡（交节后固定第几天）同往亡；嫁娶逢往亡降一等；看病只提醒
  if (s.startsWith('归忌日：《协纪》《象吉通书》《永吉通书》《剋择讲义》均忌入宅、移徙')) return '这天是归忌日（《协纪》《象吉通书》《永吉通书》《剋择讲义》四部书忌搬家入宅），已降一等';
  if (s.startsWith('气往亡日：《协纪辨方书》与往亡同忌远行')) return '这天是气往亡日（交节后固定的第几天，《协纪辨方书》说和往亡一样忌远行），已降一等';
  if (s.startsWith('气往亡日：《协纪辨方书》与往亡同忌入宅、移徙')) return '这天是气往亡日（交节后固定的第几天，《协纪辨方书》说和往亡一样忌搬家入宅），已降一等';
  if ((m = /^(往亡|气往亡)日：《协纪辨方书》《剋择讲义》均忌嫁娶/.exec(s))) return `这天是${m[1]}日（《协纪辨方书》《剋择讲义》忌嫁娶${m[1] === '气往亡' ? '；气往亡是交节后固定的第几天' : ''}），已降一等`;
  if ((m = /^(往亡|气往亡)日：《协纪辨方书》说忌求医疗病/.exec(s))) return `这天是${m[1]}日：《协纪辨方书》说这天不宜求医；看病日子定了照常去，只提醒，等级不变`;
  if ((m = /^农历(\S+?)周堂值(夫|妇)（(大|小)月）：(.+)$/.exec(s))) return `农历${m[1]}这天，按「周堂」的排法（${m[3]}月从${m[3] === '大' ? '夫顺数' : '妇逆数'}）正落在${m[2] === '夫' ? '新郎' : '新娘'}身上：${cleanup(m[4])}`;
  if ((m = /^农历(\S+?)周堂值夫或值妇：(.+)$/.exec(s))) return `农历${m[1]}这天，按「周堂」的排法正落在新郎或新娘身上：${cleanup(m[2])}`;
  if ((m = /^《(.+?)》只言「宜吉日」，本日无所忌$/.exec(s))) return `${yxjBook(m[1])}只说要选吉日，这天没有它忌讳的`;
  // 名单
  if ((m = /^(\S+?)日不在(《.+》)之列$/.exec(s))) return `这天（${m[1]}日）不在${listsPhrase(m[2])}的名单里`;
  if ((m = /^(\S+?)日在(《.+》)之列$/.exec(s))) return `这天（${m[1]}日）在${listsPhrase(m[2])}的名单里`;
  // 1.32.0（D-0028 Q56）：收养也看益后、续世、天喜
  if ((m = /^(\S+?)日无天德月德、益后续世天喜，非黄道日，不在《(.+)》所宜之列$/.exec(s))) return `这天（${m[1]}日）没有天德、月德、益后、续世、天喜，按《玉匣记》建除口诀也不算「黄道」，不合${yxjBook(m[2])}的要求`;
  if ((m = /^(黄道日、)?值((?:益后|续世|天喜)(?:、(?:益后|续世|天喜))*)，养子所宜$/.exec(s))) return `${m[1] ? '《玉匣记》建除口诀算「黄道」，又' : '这天'}有${m[2]}（古书说的吉神），适合收养子女`;
  if (s === '三伏日，造曲所宜') return '这天在三伏天里，古书说适合造酒曲';
  if ((m = /^(\S+?)日无天德月德、非黄道日，不在《(.+)》所宜之列$/.exec(s))) return `这天（${m[1]}日）没有天德、月德，按《玉匣记》建除口诀也不算「黄道」，不合${yxjBook(m[2])}的要求`;
  if ((m = /^许真君《(.+)》日期未载此日。?$/.exec(s))) return `${yxjBook(m[1])}的日期表里没有这一天`;
  // 九星
  // 第四轮 F-03：凶星的原话（「血光之灾」「家人离散」）吓人，理由里只说凶星、已算进等级；原话在「各书怎么说」
  if ((m = /^九星值(\S{2})(：|，能解诸凶)/.exec(s))) return STAR[m[1]]?.startsWith('凶') ? `当天值日的九星「${m[1]}」是凶星，古书说办大事碰上它不吉（已算进等级，原话见「各书怎么说」）` : `当天值日的九星「${m[1]}」是吉星，能化解不吉`; // 名字带「煞」的解释在下面九星说明里，不说两遍
  // 第四轮 F-03、F-79（n2）：「主儿夭」直接摆出来太吓人
  if ((m = /^(初五|三十)日剃胎头，主儿(黑|夭)/.exec(s))) return m[1] === '初五' ? '初五剃胎头，旧说孩子会长得黑' : '三十剃胎头，旧说对孩子不好';
  if (s.startsWith('《玉匣记》专讲胎头：')) return '《玉匣记》专讲胎头：初五、三十不宜剃胎头';
  // 建除十二日
  if ((m = /^(\S)日，非《(.+)》所宜之(.+)日$/.exec(s)) || (m = /^(\S)日，不在《(.+)》所宜(.+)之列$/.exec(s))) return `这天是「${m[1]}」日，${yxjBook(m[2])}只取${m[3].replace(/日$/, '').split('、').map((x) => `${x}日`).join('、')}`;
  if ((m = /^(\S)日，《(.+)》所宜(；(.+))?$/.exec(s))) return `这天是「${m[1]}」日，正是${yxjBook(m[2])}说适合的日子${m[4] ? `；${m[4].replace(/(\S+)日，江河合，宜渔猎/, '$1日是「江河合」，宜捕鱼')}` : ''}`;
  if ((m = /^(\S)日，(.+?)所忌$/.exec(s))) return `这天是「${m[1]}」日，${yxjBook(m[2].replace(/^《|》$/g, ''))}说这种日子不宜`;
  if ((m = /^(\S)日，正合所宜$/.exec(s))) return `这天是「${m[1]}」日，正是《玉匣记》说适合的日子`;
  if ((m = /^(\S)日，(.+?)所(宜|用)(；(.+))?$/.exec(s))) return `这天是「${m[1]}」日，古书说适合${m[2]}${m[5] ? `；${plainLine(m[5])}` : ''}`;
  if ((m = /^(\S)日，黄道$/.exec(s))) return `这天是「${m[1]}」日，《玉匣记》建除口诀算「黄道」`;
  if ((m = /^(\S)日，闭破不相当$/.exec(s))) return `这天是「${m[1]}」日，古书说闭日、破日都不合用`;
  // 第十二轮回归 j1-2：入殓、出殡平收那句是说明，不是歌诀
  if ((m = /^([平收])日：(入殓不忌平日|《剋择讲义》移柩只忌)(.+)$/.exec(s))) return `这天是「${m[1]}」日：${m[2]}${m[3]}`;
  if ((m = /^([建除满平定执破危成收开闭])日：(.+)$/.exec(s))) return `这天是「${m[1]}」日；歌诀说：「${m[2]}」`;
  // 某日（神煞）：某事所忌
  if ((m = /^([^：（]+?)日(?:（(.+?)）)?：(.+?)所忌(.*)$/.exec(s))) {
    const extra = m[4] ? cleanup(m[4]) : '';
    // 第八轮 X4-2（x14）：名目的白话已是「古书说忌动土」，后面不再接「古书说不宜动土」说第二遍
    const g = GLOSS[m[1]] ?? '';
    if (/^古书说忌/.test(g) && todo(m[3]).endsWith(g.slice(4))) return `这天是${m[1]}日${m[2] ? `（${/^\S\S$/.test(m[2]) ? `${m[2]}日` : m[2]}）` : ''}，${g}${extra}`;
    return `这天是${termOf(m[1], m[2])}，${m[3] === '原文' ? '古书说这天不宜' : todo(m[3])}${extra}`; // 2026-12-17：「原文所忌」不是事名（原来出「不宜原文」）
  }
  if ((m = /^([^：（]+?)日(?:（(.+?)）)?：忌(.+)$/.exec(s))) return `这天是${termOf(m[1], m[2])}，古书说不宜${m[3]}`;
  if ((m = /^(\S+月)：(.+?)所忌(（.+）)?$/.exec(s))) return `这个月（${m[1]}）古书说不宜${m[2]}${m[3] ?? ''}`;
  // 婚嫁：生肖、出嫁月
  if ((m = /^(\S)日冲(女方|男方)本命（(属.)）$/.exec(s))) return `这天（${m[1]}日）和${WHO[m[2]]}的生肖（${m[3]}）相冲`;
  if ((m = /^(\S)日与(女方|男方)本命相穿（六害）$/.exec(s))) return `这天（${m[1]}日）和${WHO[m[2]]}的生肖相害（六害），古书说不和`;
  if ((m = /^(\S)日与(女方|男方)本命（(属.)）相刑：《剋择讲义》称有三合、六合、贵人可化$/.exec(s))) return `这天（${m[1]}日）和${WHO[m[2]]}的生肖（${m[3]}）相刑；《剋择讲义》说如果另有三合、六合或贵人可以化解`;
  if ((m = /^(\S)日为(女方|男方)本命（(属.)）三杀：(.+)$/.exec(s))) return `这天（${m[1]}日）是${WHO[m[2]]}生肖（${m[3]}）的「三杀」日：${cleanup(m[4])}`;
  if ((m = /^年月日三合(\S+?)全，犯(女方|男方)本命（(属.)）回头贡杀：(.+)$/.exec(s))) return `今年、本月、这天的地支凑成「${m[1]}」三合，冲犯${WHO[m[2]]}的生肖（${m[3]}），叫「回头贡杀」；${m[4]}`;
  if ((m = /^年月日已有(\S+)，(女方|男方)(属.)：时辰勿取(\S)时（回头贡杀，《剋择讲义》）$/.exec(s))) return `今年、本月、这天已有${m[1]}，${WHO[m[2]]}${m[3]}：时辰不要选${m[4]}时，否则凑成「回头贡杀」（《剋择讲义》）`;
  if ((m = /^(\S+?)日与(女方|男方)本命(\S+?)天剋地冲：(.+)$/.exec(s))) return `这天（${m[1]}日）和${WHO[m[2]]}出生年（${m[3]}）的干支正好相冲（天干相克、地支相冲），${m[4].replace('称最凶', '说这是最凶的')}`;
  if ((m = /^(\S+?)日旬空落(女方|男方)本命(禄|贵人|驿马)（.+?）：(.+)$/.exec(s))) return `这天会让${WHO[m[2]]}出生年的「${m[3]}」落空，${m[4].replace(/忌$/, '说不宜')}`;
  if ((m = /^(?:《剋择讲义》六十女：)?(\S+?)女逢(\S)日(凶|半吉|吉)——(.+?)（闽台通书口径，只作提醒）$/.exec(s))) return m[3] === '吉' ? `按闽台通书的说法（《剋择讲义》引），${m[1]}年生的女方逢${m[2]}日算「吉」（表上虽注了「${m[4]}」，书里仍判吉，不用避）` /* fix16 C1-26：「吉」和「犯破碎」并列读不通 */ : `按闽台通书的说法（《剋择讲义》引），${m[1]}年生的女方逢${m[2]}日「${m[3]}」（名目：${m[4]}）；${MINNAN_TAIL}`; /* 日课单 ProView sortCautions 按这句合并（组 B）；选日子、分享在 share.ts detailCautions 里再说白话（第八轮 T6.2） */
  if ((m = /^(\S+?)月妨(父母|翁姑|夫主|本身)(（.+）)?$/.exec(s))) return `按女方生肖，${SPAN[m[1]] ? `${SPAN[m[1]]}这一段` : `${m[1]}月`}出嫁对${MARRY_WHO[m[2]]}不利${m[3] ? m[3].replace('（无翁姑或父母者不忌）', '（父母或公婆已不在的不忌）') : ''}`;
  if ((m = /^(\S+?)月为小利月（利媒人），可用而次之$/.exec(s))) return `${m[1]}月是女方的「小利月」，可以出嫁，但比「大利月」差一些`;
  if ((m = /^(\S+?)月为(属.)女命行嫁大利月$/.exec(s))) return `${m[1]}月是${m[2]}的女方出嫁的「大利月」（通书的说法，官修的书不取）`;
  if ((m = /^(\S+?)值日，宿歌于婚姻不利$/.exec(s))) return `这天值日的星宿是${m[1]}，古书歌诀说对婚姻不利`;
  // 星宿
  if ((m = /^造床忌宿歌：(.+?)（今日(\S)宿）$/.exec(s))) return `这天值日的是${m[2]}宿；古书歌诀说造床、安床碰上心、昴、奎、娄、箕、尾、参、危这几个星宿不吉`;
  if ((m = /^(\S)宿值日，非本季开光所用之宿$/.exec(s))) return `这天值日的是${m[1]}宿，不是这个季节开光该用的星宿`;
  if ((m = /^(\S)宿值日，(春秋|夏冬)用(.+?)（(太阳|太阴)）$/.exec(s))) return `这天值日的${m[1]}宿是${m[2]}两季开光可用的星宿`;
  if ((m = /^(\S)宿值日，破土吉宿$/.exec(s))) return `这天值日的${m[1]}宿，古书说是破土的吉宿`;
  if ((m = /^(\S)宿值日：(.+?)所忌$/.exec(s))) return `这天值日的是${m[1]}宿，古书说不宜${m[2]}`;
  if ((m = /^麒麟日（(.+?)）$/.exec(s))) return `这天是麒麟日，吉（${m[1].replace('时宪书吉神；俗说可制白虎天狗', '清代官历列为吉神，俗说能压住白虎、天狗')}）`;
  if ((m = /^(凤凰|麒麟)日（(.+?)）$/.exec(s))) return `这天是${m[1]}日，吉（${m[2].replace(/时宪书吉神；俗说可制(\S+)/, '清代官历列为吉神，俗说能压住$1')}）`;
  // 其他吉日、凶日名目
  if ((m = /^(\S+?)为(地哑|天聋)日，百事吉(；(.+))?$/.exec(s))) return `这天是「${m[2]}日」，古书说百事吉${m[4] ? `；${plainLine(m[4])}` : ''}`;
  if ((m = /^(\S+?)为(伐|制)日（(.+?)），(.+)$/.exec(s))) return `这天是「${m[2]}日」（${m[3].replace('支剋干', '地支克天干').replace('干剋支', '天干克地支')}），古书说${m[4] === '下讼上用' ? '以下告上的官司可用' /* 通读 C115：不是谁打官司都合 */ : '上级告下级可用'}`;
  if ((m = /^(\S+?)为本月「(.)」日，(.+)$/.exec(s))) return `这天是这个月的「${m[2]}」日，${m[3]}`;
  if ((m = /^(\S+?)日为大偷修日（凶神朝天，修造大吉）$/.exec(s))) return '这天是「大偷修日」：古书说凶神都上天去了，修造大吉';
  if ((m = /^(\S+?)日为(大|小)葬日，(.+)$/.exec(s))) return `这天在《玉匣记》「${m[2]}葬日」的名单里`; // 不另写「上吉」「次吉」，免得和综合等级打架（第四轮 A-26）
  if ((m = /^(\S+?)日在《([^》]+)》之列；(.+)$/.exec(s))) return `这天（${m[1]}日）在${yxjBook(m[2])}的名单里；${plainLine(m[3])}`;
  if ((m = /^(\S+?)日不在《(.+?)》(\S*?)之列(，亦非(.+))?$/.exec(s))) return `这天（${m[1]}日）不在${yxjBook(m[2])}${m[3] ? `的${m[3].replace(/、/g, '、')}` : ''}名单里${m[5] ? `，也不是${m[5]}` : ''}`;
  if ((m = /^(.+?)不在《(.+?)》之列$/.exec(s))) return `这天（${m[1]}）不在${yxjBook(m[2])}的名单里`;
  // 1.30.0（ZHENGLI 16B-44）：门光星半吉的几天
  if ((m = /^(.+?)不在《(.+?)》之列（《剋择讲义》作半吉，从权可用）$/.exec(s))) return `这天（${m[1]}）不在${yxjBook(m[2])}的名单里；《剋择讲义》把这几天算半吉，不得已时可以用`;
  if ((m = /^(正|二|三|四|五|六|七|八|九|十|十一|十二)月宜(.+)日$/.exec(s))) return `${m[1]}月宜用${m[2]}日`;
  if ((m = /^(\S+?)日既非(.+?)，亦非(.+?)（(.+?)宜(.+)）$/.exec(s))) return `这天既不是${m[2]}，也不是${m[3]}，而${m[4]}要用${m[5]}`;
  if ((m = /^(\S+?)日非(.+?)，亦非(.+)$/.exec(s))) return `这天不是${m[2]}，也不是${m[3]}`;
  if ((m = /^(\S+?)日既非黄道，亦无天德、月德$/.exec(s))) return '这天没有天德、月德，按《玉匣记》建除口诀也不算「黄道」';
  if ((m = /^(\S+?)日非(.+?)（(.+)）$/.exec(s))) return `这天不是${m[2]}（${cleanup(m[3])}）`;
  if ((m = /^(\S+?)日白虎大杀入中宫：(.+)$/.exec(s))) return `这天是「白虎大杀入中宫」日，${m[2].replace(/忌(.+)$/, '说不宜$1')}`;
  if ((m = /^(\S+?)日，江河合，宜渔猎$/.exec(s))) return '这天是「江河合」日，宜捕鱼打猎';
  if ((m = /^(\S+?)日，(.+?)死日，忌(.+)$/.exec(s))) return `这天是「${m[2]}死日」，古书说不宜${m[3]}`;
  if ((m = /^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])日，(.+?)所宜$/.exec(s))) return `这天（${m[1]}日）古书说适合${m[2]}`;
  if ((m = /^伏断日（(.+?)），(.+?)所宜$/.exec(s))) return `这天是伏断日（${m[1]}），古书说诸事难成，但正适合${m[2]}`;
  if ((m = /^(.+?)，治白蚁塞鼠穴所用$/.exec(s))) return `这天是${m[1]}，正适合灭白蚁、堵鼠洞`;
  if ((m = /^(\S)日火之死绝（白蚁属火），治白蚁所宜$/.exec(s))) return `白蚁属火，${m[1]}日是火气衰绝的日子，正适合灭白蚁`;
  if ((m = /^(\S+?)、(\S+?)日塞鼠穴最验$/.exec(s))) return `${m[1]}、${m[2]}日堵鼠洞最灵`;
  if ((m = /^(正|傍)四废日（(.+?)），(.+?)所宜$/.exec(s))) return `这天是四废日（${m[2]}），一般不吉，但正适合${m[3].replace(/合寿木开生坟|合寿木/, '做寿材、修生基')}`;
  if ((m = /^六癸日，祀灶所宜$/.exec(s))) return '这天是癸日，适合祭灶';
  if (/^值(天德|月德)/.test(s))
    return `这天有${s.slice(1)}`
      .replace(/（凡嫁娶宜用）/g, '（嫁娶宜用的吉神）')
      .replace(/、黄道日/, '，《玉匣记》建除口诀又算「黄道」')
      .replace(/、值(益后|续世|天喜)/g, '、$1')
      .replace(/，养子所宜/, '，适合收养子女')
      .replace(/，结义所宜/, '，适合结拜')
      .replace(/；(\S)日，黄道$/, '；又是「$1」日，《玉匣记》建除口诀算「黄道」');
  if ((m = /^黄道日，(\S+?)所宜$/.exec(s))) return `《玉匣记》建除口诀算「黄道」，适合${m[1] === '养子' ? '收养子女' : m[1] === '结义' ? '结拜' : m[1]}`;
  if ((m = /^(大月|小月)(\S+?)，值门光星$/.exec(s))) return `这天（${m[1]}${m[2]}）值门光星，古书说宜安门`;
  if ((m = /^(\S)为(女方|男方)本命（(\S)）羊刃：《选择求真》称四柱切忌多见$/.exec(s))) return `${m[1]}是${WHO[m[2]]}出生年天干（${m[3]}）的「羊刃」（小有不利），《选择求真》说年、月、日、时里最好不要多见`;
  if ((m = /^《剋择讲义》六十女：年月日(\S+?)全，犯(\S+?)女(\S+?)（(.+?)）$/.exec(s))) return `按《剋择讲义》看女方的出生年（${m[2]}）：今年、本月、这天的地支凑齐了${m[1].split('').join('、')}，犯「${m[3]}」（${SIXTY[m[3]] ?? '凶'}）`;
  if ((m = /^《剋择讲义》六十女：年月日已有(\S+?)，(\S+?)女(\S+?)——时辰勿取(\S)时(?:（只提醒）)?$/.exec(s))) return `按《剋择讲义》看女方的出生年（${m[2]}）：今年、本月、这天已有${m[1].split('').join('、')}，时辰不要选${m[4]}时，否则犯「${m[3]}」（${SIXTY[m[3]] ?? '凶'}）`;
  if ((m = /^女命(勾绞|当梁)日（(属.)忌(\S)日）$/.exec(s))) return `按女方生肖（${m[2]}），这天（${m[3]}日）是「${m[1]}日」（从女方属相起数建除十二位，数到「${m[1] === '勾绞' ? '收' : '平'}」的那一位），古书说不宜嫁娶`;
  if (s.startsWith('女命行嫁大利月出《玉匣记》')) return DALIYUE_NOTE.replace(/。$/, '');
  if ((m = /^岁破日（日支(\S)冲太岁(\S)）$/.exec(s))) return `这天是岁破日（这天的${m[1]}和今年的太岁${m[2]}相冲），古书说诸事不宜`;
  // 第六轮 F-22、A-16（D-0023 第 6 点）：过世的人属这个的，安葬降一等；孝子属这个的只提醒——不再说「不要用这天」
  if ((m = /^日冲(属.)：(?:亡人或孝子(属.)者不用|过世的人(属.)的降一等).*$/.exec(s))) return `这天冲${m[1]}的人：过世的人${m[2] ?? m[3]}的，安葬降一等；${m[2] ?? m[3]}的子女当天留意即可`;
  if ((m = /^日冲(属.)：(宅主)(属.)者不用.*$/.exec(s))) return `这天冲${m[1]}的人：房主${m[3]}的不要用这天`;
  if (s.startsWith('白虎入中宫：忌坐中席')) return '这天是「白虎入中宫」日，古书说宴席不宜坐正中的位子';
  if ((m = /^(春|夏|秋|冬)不作(\S)门$/.exec(s))) return `${m[1]}天不宜造${m[2]}门（大门朝${m[2]}的才要留意）`;
  if ((m = /^(上梁|殡葬日)忌二十八宿中七星：(.+?)（今日(\S)宿）$/.exec(s))) return `这天值日的是${m[3]}宿，古书说${m[1] === '上梁' ? '上梁' : '出殡下葬'}碰上${m[3]}宿不吉（角、亢、奎、娄、鬼、牛、星这七个星宿都忌）`; // 第五轮 F-64：直接说这个宿为什么不行
  if (s.startsWith('土王用事后')) return '这天在「土王用事」期间（立春、立夏、立秋、立冬前约十八天），古书说不宜动土兴造（《协纪辨方书》）'; // reg9 S1：折叠外不写卷数
  if (s.startsWith('土王用事：胡晖《选择求真》只忌此段内戊己日')) return '「土王用事」期间：《选择求真》只忌其中的戊日、己日（并忌修房屋正中），这里按《协纪辨方书》整段都忌；说的是动土，屋里装修不按它算';
  if ((m = /^([^：（]+?)（(.+?)）：(.+?)所忌$/.exec(s))) return `这天（${m[2]}）是「${m[1]}」，${todo(m[3])}`;
  // 第五轮 F-76：「壬申日：诸神在天……」原话放进「各书怎么说」，这里一句白话
  if ((m = /^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])日：((?:诸神|若人|求福|一应诸神|上界|乃六神|小小祈福).+)$/.exec(s))) {
    const say = /半吉|平平|其余求福者凶/.test(m[2]) ? '吉凶参半' : /大凶|凶|殃|祸|疾|伤|死亡/.test(m[2].replace('却去其殃', '').replace(/若此日咒诅，大凶。?/, '')) ? '不吉' : /十倍|大吉/.test(m[2]) ? '最灵，大吉' : '吉利';
    return `《玉匣记》说这天（${m[1]}日）求福祭祀${say}；原话见「各书怎么说」`;
  }
  // 祈福：《玉匣记》原话
  // 「却去其殃」是去掉灾殃、「若此日咒诅，大凶」说的是另一件事，都不算这天求福不吉（第四轮 A-24）
  if (/^(诸神|若人|求福|祭祀河伯|一应诸神|上界|不可祭祀|乃六神|小小祈福)/.test(s)) {
    const q = s.replace('却去其殃', '').replace(/若此日咒诅，大凶。?/, '');
    const say = /半吉|平平|其余求福者凶/.test(s) ? '吉凶参半' : /大凶|凶|殃|祸|疾|伤|死亡/.test(q) ? '不吉' : '吉利';
    return `《玉匣记》说这天求福祭祀${say}，原话：「${s.replace(/。$/, '')}」`;
  }
  // 常见单项
  if (s === '月破（破日）') return '这天是月破日（与本月相冲），诸事不宜';
  if (s.startsWith('四不祥日')) return '这天是「四不祥日」：农历初四、初七、十六、十九、廿八，古书说不宜上任、就职'; // 第十轮 p02-9：口诀写成白话
  if (s === '月忌日') return '这天是月忌日（每月初五、十四、廿三），古书说诸事不宜';
  if (s === '杨公忌日') return '这天逢杨公忌（老说法里一年十三天的凶日，《玉匣记》说诸事不宜）';
  // 第六轮 D-0023 第 14 点（O-01）：日期级按北京日期，海外写明
  // 第三十三批 9.01：分清四离（二分二至前一天）、四绝（四立前一天）；《玉匣记》原文只列出行、上官、嫁娶、进人口、迁移，不是诸事
  if ((m = /^四([离绝])日（明日(\S+)）$/.exec(s))) return `${overseas() ? '按北京日期，' : ''}明天是${m[2]}，${liJueSay(m[1])}，古书说不宜出远门、上任、嫁娶、搬家`;
  if ((m = /^四([离绝])日（明日(\S+)）：(.+)$/.exec(s))) return `${overseas() ? '按北京日期，' : ''}明天是${m[2]}，${liJueSay(m[1])}：${cleanup(m[3])}`;
  if ((m = /^(\S)宿值日：《(.+?)》云「余宿不利」$/.exec(s))) return `这天值日的是${m[1]}宿；${yxjBook(m[2])}说除了它列的吉宿，其余星宿不利`;
  if ((m = /^四逆日：(\S)不行$/.exec(s))) return `这天是四逆日，古书说${m[1]}日不宜出行`;
  if (s === '黑道日') return '按《玉匣记》建除口诀，这天（满、平、收、建这类日子）算「黑道」；和上面的黄道黑道是两套说法，只影响《玉匣记》这一部书';
  if ((m = /^黑道日：(.+)$/.exec(s))) return `按《玉匣记》建除口诀，这天算「黑道」（和上面的黄道黑道是两套说法）：${cleanup(m[1]).replace('命新人穿黄鞋，解之大吉', '老办法是让新人穿黄鞋化解')}`;
  // 1.32.0：已以「这天」开头的整句（如「这天是土痕日：……」）不再加「这天是」
  if ((m = /^(?!这天)([^：《]{1,8}?)日：(.+)$/.exec(s))) return `这天是${termOf(m[1])}：${cleanup(m[2])}`;
  return cleanup(s);
}
/** 月忌、杨公忌对这件事不算忌（只提醒，服务器 why 里写了「月忌日：…不算忌」）的那一条（第二次回归新发现、第七轮 C13：选日子、核对单同一判断）。 */
export const softJi = (j: { zonghe?: { why: string[] } }, x: string) => (x === '月忌日' || x === '杨公忌日') && !!j.zonghe?.why.some((w) => w.startsWith(`${x}：`));
export type OffJ = { ji: string[]; zonghe?: Pick<AlmanacZonghe, 'yes' | 'no' | 'why' | 'slot'> };
/** 专门名单那部书只是名单里没有这天、没写忌：票照旧算不宜，话不能说成「说不宜」（盲审七 y59f-2）。和 booksSay.ts yxjNoWhy 同一认法。 */
export const offSlot = (j: OffJ): boolean => !!j.zonghe?.no.includes('玉匣记') && j.ji.some((x) => x.includes('不在《')) && j.ji.every((x) => x.includes('不在《') || softJi(j, x));
/** 旧名：判语与留意都走 plainLine。 */
export const plainYxj = plainLine;
export const plainCaution = plainLine;
/** 第七轮 R7（m2）：已填过世的人生日（亡者）的，冲不冲他卡头已说，「过世的人属×的，安葬降一等」这种假设句不再说，只留孝子那半句。 */
// 第八轮 R10（u2-B5、w4-B2、w6-B1、z9-B5）：显示层已把「降一等」改成「差一些」的也认（日课单、分享是先改字再去假设句）
export const deadKnownSay = (s: string) => s.replace(/^这天冲(属.)的人：过世的人属.的，(安葬|出殡)(?:降一等|差一些)[^；]*；/, '这天冲$1的人：');
/**
 * 选日子、分享里安葬「这天冲属×的人」一句（fix16 D-22）：填了过世的人的生日，假设句不再说（同 deadKnownSay）；
 * 没填、但「和主祭的人的配合」已说冲主祭的人、孝子当天留意的，这里只留过世的人那半句，孝子那半句不再说第二遍。
 */
export const zangChongSay = (s: string, wang: boolean, zhuji: boolean) => (wang ? deadKnownSay(s) : zhuji ? s.replace(/^(这天冲属.的人：过世的人属.的，(?:安葬|出殡)(?:降一等|差一些)[^；]*)；属.的子女当天留意即可$/, '$1') : s);

export const shortBook = (s: string) => bookName(s).replace(/（.*）$/, '');
type Votes = Pick<AlmanacZonghe, 'yes' | 'no' | 'slot' | 'unvoted'> & Partial<Pick<AlmanacZonghe, 'why'>>;
/** 《剋择讲义》不算票、只列忌：它把这天降了等的，不能说「古书都说可以」（第十轮复测 z7-N2，和 booksSay.ts kzRow 同一认法）。 */
export const kzNo = (z: Partial<Votes>) => !!z.why?.some((w) => w.startsWith('《剋择讲义》') && /，(不宜|降一等)$/.test(w));
/**
 * 第七轮 C4（x19）：《玉匣记》没有专篇、那一票用《鳌头通书》专门名单的事（满月酒、宴客等），《鳌头通书》逐日表另有一票，
 * 「说到的 5 部古书」里《鳌头通书》出现两次。部数按书算（不重数），票数照旧（等级不变），两票分开叫「专门名单」「逐日表」。
 */
export const dupBook = (z: Partial<Votes>) => !!z.slot && [...(z.yes ?? []), ...(z.no ?? [])].includes(z.slot) && [...(z.yes ?? []), ...(z.no ?? [])].includes('玉匣记');
export const slotBook = (z: Partial<Votes>, s: string) => (z.slot && s === '玉匣记' ? `《${z.slot}》${dupBook(z) ? '专门名单' : ''}` : dupBook(z) && s === z.slot ? `《${s}》逐日表` : shortBook(s));

/** 一句话：几部古书说可以、几部说不宜。
 *  2026-12-17 创始人：说话要跟真人一样——不说「没有一部说可以」「其余几部没有提到」「算一部」「各算一票」「没算票」这类凑数、讲算法的话。
 *  同一部书两票（《鳌头》专门名单与逐日表）按一部书数；《董公》没点名这件事的不提。 */
export function plainVotes(z: Votes): string {
  const book = (s: string) => (z.slot && s === '玉匣记' ? `《${z.slot}》` : shortBook(s));
  const yb = [...new Set(z.yes.map(book))];
  const nb = [...new Set(z.no.map(book))].filter((x) => !yb.includes(x) || z.no.length > z.yes.length);
  const [y, n] = [yb.length, nb.length];
  const who = (xs: string[], k: number, tail = '') => (k <= 2 ? xs.join('') : `${k} 部${tail}`);
  if (!n && kzNo(z)) return `${y === 1 ? yb[0] : `${y} 部古书`}说可以，《剋择讲义》说有忌`; // 第十轮 z7-N2
  if (!n) return y === 1 ? `只有${yb[0]}说到，说可以` : allYes(y);
  const kz = kzNo(z) ? '，《剋择讲义》也说有忌' : ''; // 和下面「N 部书里几部说忌」对得上数（盲审 d4）
  if (!y) return n === 1 ? (kz ? `${nb[0]}说不宜${kz}` : `只有${nb[0]}说到，说不宜`) : `说到的 ${n} 部古书都说不宜${kz}`;
  if (n <= y) return `${who(yb, y, '古书')}说可以，${n < y && n === 1 && !kz ? '只有' : ''}${who(nb, n)}说不宜${kz}`;
  return `${who(nb, n, '古书')}说不宜${kz}，${y === 1 ? '只有' : ''}${who(yb, y)}说可以`;
}

/** 说到的书都说可以（列表、详情、分享、复制文字同一句）。 */
export const allYes = (y: number, z: Partial<Votes> = {}) => `说到的 ${dupBook(z) ? y - 1 : y} 部古书都说可以`;
export const ALL_SEVEN = allYes(6);
/**
 * 理由第一行的人话（第三轮 F-18，y1：「能搬，有两本书不太赞成」）：先说能不能办，再说书里有没有反对的；书名、部数放第二层。
 * tier 是综合等级；赞成、不赞成按 plainVotes 同一数法。
 */
// 第五轮 F-113：「平」和列表、日历同叫「可考虑」
const LEAD_WORD: Record<string, string> = { 上吉: '可以办，很好', 次吉: '可以办', 平: '可考虑', 凶: '不宜办', 大凶: '很不宜办' };
/** 后半句：书里有没有反对的（选日子列表每行也用这半句）。 */
/** off：专门名单那部只是没列进这天（booksSay.ts offSlot），不叫「说不宜的书」（盲审七 y59f-2）。 */
export function plainBooks(z: Votes, tier: string, off = false): string {
  const [y, n] = [z.yes.length, z.no.length];
  // 书都赞成却只算平、凶的，是和你家、新人不合或逢杨公忌降下来的，不说成「都赞成」了事
  const down = ['平', '凶', '大凶'].includes(tier);
  if (!y && !n) return '几部古书都没有明说';
  // 第四轮 A-17：「不宜办，多数书赞成」——赞成什么？说成「古书说可以」；F-86：上吉、次吉都写「都赞成」看不出差别，写上几部
  if (!n && kzNo(z)) return `${dupBook(z) ? y - 1 : y} 部古书说可以，${down ? '但另有不利' : '《剋择讲义》说有忌'}`;
  if (!n) return down ? '古书都说可以，但另有不利' : y === 1 ? '古书说可以' : allYes(y, z);
  if (off && n >= y) { const list = `${slotBook(z, '玉匣记')}的吉日名单里${n > 1 ? '也' : ''}没有这天，按不宜算`; return `${y ? `${y} 部书说可以，` : ''}${n > 1 ? `${n - 1} 部说不宜，` : ''}${y && n === 1 ? '但' : ''}${list}`; }
  if (!y) return n === 1 ? '古书说不宜' : '说到的古书都说不宜'; // 第四轮 A-01：只有一部却说「古书都不赞成」
  if (n < y) return tier === '凶' || tier === '大凶' ? '多数古书说可以，但另有不利' : '也有书不太赞成'; // 2026-12-17 创始人：不报「有一部书」
  // 第四轮 A-12：一样多为什么算凶
  // 1.25.0（A-12，D-0021 第 2 点）：维持从严，写明「一比一按从严」
  return n === y && !kzNo(z) ? `说可以和说不宜的书一样多${tier === '凶' || tier === '大凶' ? '，稳妥起见算不宜' : ''}` : '说不宜的书更多' /* 三部忌、两部宜、三部没提，不能叫多数（盲审三 t03m-9） */;
}
/**
 * 第一行。o.why：降等的头一条原因，写进「但另有不利」（第四轮 A-17：「古书都说可以，但和大宝相冲」）；
 * o.bad：好日子下面还列着几处不利时说一声（第四轮 A-08：「说到的古书都赞成」下面紧跟「✕ 不利」）。
 */
/** o.up：靠「我家」升了一等时的半句（第五轮 A-14：「可以办，有两部书不太赞成」推不出次吉）。 */
/** o.pros：不宜的日子下面还列着几处有利（第五轮 A-39：「古书都不赞成」下面又有「✓ 有利」）。 */
/** first：最要紧的降等原因（第六轮 F-53：出行逢归忌、往亡），紧跟几部书那一句说，不等「另 3 条」展开。 */
export function plainLead(z: Votes, tier: string, o: { why?: string; bad?: number; up?: string; pros?: number; first?: string; off?: boolean } = {}): string {
  let b = plainBooks(z, tier, o.off);
  const up = o.up && /^(.+?)，所以更好$/.exec(o.up)?.[1];
  if (up && b.endsWith('也有书不太赞成')) b += `；不过${/^和/.test(up) ? up : `逢${up.replace(/^逢/, '')}`}，更好`; // 前半说不好，接「又逢……更好」读不通（盲审三 t03m-13）
  else if (o.up) b += !up ? `（${o.up}）` : /^\S{0,8}出生年的「/.test(up) ? `，又逢${up}，更好` : `；${up}，更好`; // 括号套括号读不顺（006-6）
  if (o.first) return `${LEAD_WORD[tier] ?? tier}，${b}；${o.first}`;
  if (o.why && b.endsWith('但另有不利')) b = b.replace(/另有不利$/, o.why);
  // 第六轮 A-15：「都赞成」紧跟「另有不利」读着打架：改说「都说可以」，小不利另见下面逐条
  else if (o.bad && /^(说到的 \d+ 部古书都说可以|古书说可以)/.test(b)) b = `${b}；小讲究见下面`; // 2026-12-17：不报数（和下面列的条数对不上）
  // 2026-12-17：不宜的日子不再说「（另有一处小有利，抵不过，见下）」——下面「✓ 有利」照列
  return `${LEAD_WORD[tier] ?? tier}，${b}`;
}
/** 「还有几条旧讲究说这天不太好（横天朱雀日、地空亡）」：前面已经单说过的名目（told），括号里不再列，免得像扣了两次（盲审五 w51m-8）。 */
export const dropTold = (t: string, told: string): string => (!/旧讲究|旧书讲究/.test(t) ? t : t.replace(/（([^（）]+)）/, (_a, inner: string) => ((xs) => (xs.length ? `（${xs.join('、')}）` : ''))(inner.split('、').filter((n) => n.length < 4 || !told.includes(n.replace(/日$/, ''))))));
/** 降等的头一条原因（白话）：和你家不合、新人冲刑婚凶年、杨公忌；没有给空。 */
export function downWhy(z: AlmanacZonghe, opts: { single?: boolean; grave?: boolean; owners?: Record<string, string>; ji?: string[] } = {}): string {
  // 第二次回归新发现：剃胎头初五、三十判凶，结论处说出原因（ji：这天《玉匣记》所忌，认出是初五还是三十）
  if (z.why.some((w) => w.startsWith(TITAI_HEAD))) return titaiJi(opts.ji ?? []) || '这天是农历初五或三十：《玉匣记》专讲胎头，这两天剃胎头是老忌讳';
  const x = z.xz?.veto[0] ?? z.xz?.minor[0], off = offSlot({ ji: opts.ji ?? [], zonghe: z });
  const grave = opts.grave ?? z.xz?.cls === '葬事'; // 第三次回归 t2 新发现 1：葬事说坟，不说房子
  // 第五轮 F-40：书里多数说不宜的，主因是书，先说书，和你家不合的（如空亡）放后面
  if (z.no.length && z.no.length >= z.yes.length) {
    const h = z.why.slice(1).find((w) => /，(不宜|降一等)$/.test(w) && !w.startsWith('杨公忌'));
    // 第九轮 D5（x14-B1）：大凶后面先说几部书都说不宜，不拿一条「稍有不利」的小讲究打头（读着像算错）
    if (h) return `${plainBooks(z, z.tier, off)}；又${hunPlain(h.replace(/，(不宜|降一等)$/, '')).replace(/^这天的?/, '').replace(/^(?=往亡|归忌|气往亡)/, '逢').replace(/，稍有不利$/, '')}`; // 第十轮 F2：原来会出「又的地支冲今年太岁」
    return `${plainBooks(z, z.tier, off)}${x ? `；另外${plainXz(x, opts.single, grave, opts.owners).replace(/^这天/, '')}` : ''}`;
  }
  // 第十一轮 r17-4：定这个等级的是《剋择讲义》那条「不宜」时先说它，不拿「小有不利」的打头
  const kz = !z.xz?.veto.length && z.why.slice(1).find((w) => /^《剋择讲义》.*，不宜$/.test(w));
  if (kz) return hunPlain(kz.replace(/，不宜$/, ''));
  // 第五轮 F-54：又逢杨公忌的一起说，不漏
  if (x) {
    const t = plainXz(x, opts.single, grave, opts.owners);
    // 第六轮 F-80：两样叠起来降成凶的，不再说「稍有不利」
    if (z.why.some((w) => w.startsWith('杨公忌日，降一等'))) return `这天逢杨公忌，又${t.replace(/^这天/, '').replace(/，古书说稍有不利$/, '')}，两样叠起来，所以是「${z.tier}」`;
    // 第六轮回归 A-29：「凶」配「（小有不利）」读着矛盾：降等的原因写明降了一等（几部书合看本来就低的，降一等后才到这一等）
    if (!(!z.xz?.veto.length && !/降/.test(t) && z.base && z.base !== z.tier)) return t;
    // fix16 B3-27（k12）：降一等以后又因时段里没有能用的时辰封顶「平」的，两步都说（原来只说「降了一等」，读出来是次吉）
    const dn = TIER_ORDER[TIER_ORDER.indexOf(z.base) + 1];
    return dn !== z.tier && z.why.some((w) => /^(交节当天|这件事的时段里)没有能用的时辰/.test(w)) ? `${t}，几部书合看本是「${z.base}」，降一等成「${dn}」；这件事一般办的时段里又没有能用的时辰，所以最多只算「${z.tier}」` : dn !== z.tier ? `${t}；${z.why.some((w) => /^另有 \d+ 条旧书讲究/.test(w)) ? '还有几条旧讲究说这天不太好' : '另有不利'}，所以只算「${z.tier}」` /* 2026-12-17：降了不止一等的，不说「因此降了一等」（读出来是次吉） */ : `${t}，几部书合看本是「${z.base}」，因此降了一等`;
  }
  const hun = z.why.slice(1).find((w) => /，(不宜|降一等)$/.test(w) && !w.startsWith('杨公忌'));
  if (hun) return hunPlain(hun.replace(/，(不宜|降一等)$/, ''));
  return z.why.some((w) => w.startsWith('杨公忌日，降一等')) ? '这天逢杨公忌' : '';
}

/**
 * 「我家」逐时项里的化解（合解冲、通关、化泄）各化解了这天的什么不利（第三轮 C-17）；不是化解项给 null。
 * 几条合成一句：「这个时辰能化解这天冲家里人生肖、冲房子朝向的不利」。
 */
export function xzFixWhat(raw: string): string | null {
  if (/^合解冲：日支冲本命/.test(raw)) return '冲家里人生肖';
  if (/^合解冲：当日冲房子坐向/.test(raw)) return '冲房子朝向';
  if (/^通关：日干/.test(raw)) return '和出生年相克';
  if (/^通关：日柱吊到/.test(raw)) return '五行克房子朝向';
  if (/^化泄：/.test(raw)) return '五行耗泄房子朝向';
  return null;
}

/**
 * 「每部书怎么说」每一行算不算一票（与 server/zonghe.ts 的数法相同，第三轮 A-06：标题部数要和列表数得上）：
 * 《诹吉便览》照《协纪》逐日编成，《协纪》有说法时合算一部；《臞仙》天和、地和、人和算说可以，天宁、地宁、人宁不算，其余算说不宜。
 */
export type BookVote = 'yes' | 'no' | 'none' | 'merged';
export function bookVote(b: { id: string; verdict: string | null; grade: string | null; one?: boolean }, books: { id: string; verdict: string | null }[]): BookVote {
  if (b.one) return 'merged'; // 1.28.0（D-0024 第 1 点）：《鳌头》逐日表和那一栏的专门名单合成一票
  if (b.id === 'quxian') { const g = (b.grade ?? '').replace(/（.*/, ''); return !g ? 'none' : /和/.test(g) ? 'yes' : /宁/.test(g) ? 'none' : 'no'; }
  const v = b.verdict === '宜' ? 'yes' : b.verdict === '忌' ? 'no' : 'none';
  const xj = books.find((x) => x.id === 'xieji');
  return b.id === 'zhuji' && v !== 'none' && (xj?.verdict === '宜' || xj?.verdict === '忌') ? 'merged' : v;
}

/** 「这一天本身怎么样」：黄黑道只用青龙起例这一套（与撕页同，第三轮 A-01）；百事忌写成「逢某某」。 */
/** god：青龙起例这天值的神（如「白虎」）。建除与黄道黑道分两句说，免得读成「因为定日所以黑道」（第四轮 A-34）。 */
/** ygjDown：这件事逢杨公忌降了等（第六轮回归 A-03：理发、看病等小事不降，不说「已按老规矩降一等」）。 */
export function dayScope(dao: string, jianchu: string, warns: string[], god = '', ygjDown = true): string {
  const ws = warns.map((w) => w.replace(/日$/, '').replace(/（.*$/, ''));
  return `建除是「${jianchu}」日；另按老黄历的黄道黑道，${god ? `这天轮到「${god}」${god === '元武' ? '（就是玄武）' : ''}，` : ''}${dao === '黄道' ? '是黄道日' : dao === '黑道' ? '是黑道日' : `是${dao}`}${ws.length ? `；又逢${ws.join('、')}（老说法里的凶日${ws.includes('杨公忌') ? (ygjDown ? '，已按老规矩降一等' : '；这件事是小事，不降等') : ''}）` : ''}`;
}

/** 剃胎头的两句提醒只在相关的日子出现（第三轮 B-24、B-28）：逢丁日才说「满月逢丁挪一天」，农历十五才说十五两说。 */
export const titaiNoteShown = (c: string, j: { ganzhi: string; lunarLabel: string }) =>
  c.startsWith('《选择》说剃胎头「满月即剃」') ? j.ganzhi.startsWith('丁') : c.startsWith('农历十五两说') ? /十五$/.test(j.lunarLabel) : true;
/** 《鳌头》剃头篇的提醒只说这天犯的那一条（第四轮 F-16，n2：每天都挂「忌丙丁、建破、十五」）。 */
/**
 * 第八轮三 H2（k19）：不写卷数；丁日已有「忌丁火日（彭祖百忌…）」那一句（DING_JI，已并进《鳌头》也忌丁日），这里不再说丁日，只剩丁日时给空（调用处不列）。
 */
export function aotouTitou(c: string, j: { ganzhi: string; jianchu?: string; lunarLabel: string; ji?: string[] }): string {
  if (c !== '《鳌头通书》卷三剃头篇忌丙丁、建破、十五') return c;
  const ding = j.ganzhi[0] === '丁' && !!j.ji?.some((x) => x.startsWith('忌丁火日'));
  const hit = ['丙丁'.includes(j.ganzhi[0]) && !ding && `${j.ganzhi[0]}日`, (j.jianchu === '建' || j.jianchu === '破') && `「${j.jianchu}」日`, /十五$/.test(j.lunarLabel) && '农历十五'].filter(Boolean);
  return hit.length ? `这天是${hit.join('、')}，《鳌头通书》剃头篇说不宜剃头` : ding ? '' : '《鳌头通书》剃头篇忌丙丁、建破、十五'; // reg9 S1：不写卷数
}

const TIER_ORDER = ['上吉', '次吉', '平', '凶', '大凶'];
/**
 * 等级是怎么来的（第三轮 A-05、B-04：「4 部说可以却是凶」「稍有不利却掉了两级」要说清）：
 * 先按几部书说可以、说不宜定一个等级，再逐条写降了几等、升了几等。与 server/zonghe.ts 同一个算法；推不回同一个等级时只列原因。
 */

/**
 * 第八轮 T4.3（z3-T1）：升降几步合成一句——好的一句、不好的一句，结果只说一次（日课卡、选日子卡同一句；ProView、RankCard 接入交组 B、E）。
 * 例：「几部书合看本是「上吉」；好的：有贵人；不好的：年克山家、日家三煞；最后是「平」」。没有升降的给空。
 */
/** steps：已改成白话的升降几步（rank.ts bestWhy 的「…，所以升了一等」），不给就用 tierTrace 原句。 */
export function tierOneLine(j: Parameters<typeof tierTrace>[0], opts: Parameters<typeof tierTrace>[1] = {}, steps?: string[]): string {
  const t = tierTrace(j, opts);
  const st = steps ?? t.steps;
  if (!st.length) return '';
  const strip = (x: string) => x.replace(/，?(降|升)一等成「[^」]+」$|，所以(升|降)了一等$|（已经是\S+?，不再往[上下][降升]）$|，?但已经是「[^」]+」，不再往上升$/, '').replace(/^和[^：；]{1,16}?(?:的配合|很合)：/, '');
  const isUp = (x: string) => /升一等成|不再往上升|所以升了一等$/.test(x);
  const up = st.filter(isUp).map(strip);
  const down = st.filter((x) => !isUp(x)).map(strip);
  return [`几部书合看本是「${t.base}」`, up.length ? `好的：${up.join('；')}` : '', down.length ? `不好的：${down.join('；')}` : '', `最后是「${t.final}」`].filter(Boolean).join('；');
}

/** jiaWord：「和你家很合」里的「你家」，为孩子办时是孩子的称呼（第四轮 F-82）。 */
export const tierWhy = (j: { level: string; zonghe?: AlmanacZonghe; ji?: string[] }, opts: { single?: boolean; grave?: boolean; owners?: Record<string, string>; jiaWord?: string } = {}) => tierTrace(j, opts).text;
export function tierTrace(j: { level: string; zonghe?: AlmanacZonghe; ji?: string[] }, opts: { single?: boolean; grave?: boolean; owners?: Record<string, string>; jiaWord?: string } = {}): { text: string; exact: boolean; base: string; steps: string[]; final: string } {
  const jw = opts.jiaWord ?? '我家';
  const z = j.zonghe;
  if (!z) return { text: '', exact: false, base: '', steps: [], final: '' };
  const [y, n] = [z.yes.length, z.no.length];
  let t: string;
  let head: string;
  // 2026-12-17 创始人：「说话要跟真人一样」——开头直接说几部书怎么说（和第一行同一句），不讲「定为」「票数相同按从严」「算一票」
  const v = plainVotes(z);
  // 1.38.0 第 12 条：只有《玉匣记》《臞仙》说到的事，两部都说可以时，上吉、次吉差在《玉匣记》是否列为上等吉日，要说出来
  const only2 = y === 2 && (z.mapped === undefined ? ![...z.yes, ...z.no].some((b) => !/^(玉匣记|臞仙)/.test(b)) : !z.mapped);
  const headOf = (tier: string) => (tier === '上吉' ? (only2 ? `${v}；《玉匣记》还把这天列为上等吉日` : v) : only2 && j.level === '吉' ? `${v}；但《玉匣记》只算一般的吉日，不是上等日子` : `${v}，说到的书不多，所以是「次吉」`);
  if (z.dengdi === '下下') [t, head] = ['大凶', '《协纪辨方书》把这天列为最凶的一等，诸事不宜'];
  else if (n >= 3 && !y) [t, head] = ['大凶', v];
  else if (n >= y) [t, head] = ['凶', n === y ? `${v}，一半对一半，稳妥起见算「凶」` : v];
  else if (n) [t, head] = ['平', `${n === 1 && z.no[0] === '玉匣记' && (!j.ji?.length || j.ji.some((x) => x.includes('不在《'))) /* 因当梁、妖星等说不宜的，不说成「不在名单里」，和「看理由」对得上（盲审三 t16m-9） */ ? v.replace(/(?:只有)?《玉匣记》说不宜/, '《玉匣记》有自己的吉日名单，这天不在名单里，按不宜算') /* 书没提的，不说成书说不宜（盲审六 x59m-4）；算法不变 */ : v}；有书说不宜，最多只能算「平」`];
  // 「各书无对应名目」的事（只有《玉匣记》《臞仙》能说到）两部、《玉匣记》上吉就算上吉（server/zonghe.ts）
  else if (y >= 3 || (only2 && j.level === '上吉')) [t, head] = ['上吉', headOf('上吉')];
  else [t, head] = ['次吉', headOf('次吉')];
  // 1.27.0：服务器给了几部书合看的等级（z.base）就照它起算
  if (z.base && z.base !== t) [t, head] = [z.base, z.base === '上吉' || z.base === '次吉' ? headOf(z.base) : head];
  const base = t; // 只按几部书定的等级（升降之前），分享链接带给对方（第四轮 E-01）
  const steps: string[] = [];
  const down = (why: string) => {
    const i = TIER_ORDER.indexOf(t);
    if (i <= 2) (t = TIER_ORDER[i + 1]), steps.push(`${why}，降一等成「${t}」`); // 第四轮 A-15：写明降成了什么
    else steps.push(`${why}（已经是${t}，不再往下降）`);
  };
  const cap = (why: string) => {
    if (TIER_ORDER.indexOf(t) < 3) (t = '凶'), steps.push(`${why}，所以最多只算「凶」`);
    // fix15 T2（u3）：已经是凶、大凶的，封顶没再降，写明（分享原来把这一条补成「，降一等」，看着像降了两次）
    else steps.push(`${why}（已经是${t}，不再往下降）`);
  };
  // 婚嫁：新人的冲刑封顶凶，其余各降一等
  // 杨公忌、往亡归忌（1.26.0）在相主扶山之后降，不算在这里
  const hun = z.why.slice(1).filter((w) => /，(不宜|降一等)$/.test(w) && !/^(杨公忌|往亡|归忌|气往亡|另有 \d+ 条旧书讲究)/.test(w));
  // 1.34.0（D-0031）：叠讲究那一等服务器最后才降（server/zonghe.ts stackTips），这里也放最后说
  const tipW = z.why.find((w) => /^另有 \d+ 条旧书讲究.*，降一等$/.test(w));
  const hv = hun.filter((w) => /，不宜$/.test(w));
  if (hv.length) {
    cap(hv.map((w) => hunPlain(w.replace(/，不宜$/, ''))).join('；')); // 第二十轮 M1：《剋择讲义》那句说短白话
    // 第二次回归 F 新 2：封顶「凶」后，降一等的几条没再降（服务器同），写明，不让下面「✕ 降一等」各说各的
    for (const w of hun.filter((x) => /，降一等$/.test(x))) steps.push(`${hunPlain(kzKeep(w)).replace(/，降一等$/, '')}（已经是${t}，不再往下降）`);
  } else for (const w of hun.filter((x) => /，降一等$/.test(x))) down(hunPlain(kzKeep(w)).replace(/，降一等$/, ''));
  const xz = z.xz;
  // 第三次回归 t2 新发现 1：葬事说坟的坐山，按服务器给的类别认，不靠各处调用记得传 grave
  const px = (x: string) => plainXz(x, opts.single, opts.grave ?? xz?.cls === '葬事', opts.owners);
  // 1.27.0：「杨公忌日：只管大事，这件事不降等」只提醒，不算
  const ygj = z.why.some((w) => w.startsWith('杨公忌日，降一等'));
  const wg = z.why.find((w) => /^(往亡|归忌|气往亡)\S*日（/.test(w));
  // 1.26.0（D-0022 第 1 点）：交节当天没有能用的时辰，最多算「平」；1.27.0（D-0023 第 2 点）：按这件事的时段，不限交节当天
  const noHour = z.why.find((w) => w.startsWith('交节当天没有能用的时辰') || w.startsWith('这件事的时段里没有能用的时辰'));
  const capPing = (x: string) => (noHour && TIER_ORDER.indexOf(x) < 2 ? '平' : x);
  // fix15 T2（u3）：婚嫁冲新娘（新郎）上面「这天冲新娘的生肖」已封顶过，「和新人的配合：相冲」是同一个冲，不再算第二次
  const hunSaid = (v: string) => { const m = /^日支\S(冲|刑)\S*本命(\S)$/.exec(v); return !!m && hv.some((w) => w.includes(`${m[1]}新`) && w.includes(`属${ANIMAL_OF[m[2]]}`)); };
  const veto = xz?.veto.filter((v) => !hunSaid(v)) ?? [];
  // 只说坐山不合的，是和坟山，不是和过世的人（盲审三 t09m-L4）
  const with_ = (xs: string[]) => (xz?.cls === '葬事' && xs.every((x) => /^坟背靠的方向/.test(px(x))) ? '坟山' : jw);
  if (veto.length) cap(`和${with_(veto.slice(0, 1))}的配合：${px(veto[0])}`);
  else if (xz?.veto.length) { /* 同一个冲上面已说 */ }
  else if (xz) {
    // 1.25.0（A-21、F-56，D-0021）：相合照升，有不利再降一等（与 server/zonghe.ts 同）；升没升按最后的等级倒推
    const dn = (x: string) => (TIER_ORDER.indexOf(x) <= 2 ? TIER_ORDER[TIER_ORDER.indexOf(x) + 1] : x);
    const up = TIER_ORDER[TIER_ORDER.indexOf(t) - 1];
    const after = (x: string) => ((y) => (tipW ? dn(y) : y))(capPing([xz.minor.length > 0, ygj, !!wg].reduce((r, on) => (on ? dn(r) : r), x)));
    if (xz.good.length && (t === '平' || t === '次吉') && after(up) === z.tier && after(t) !== z.tier) (t = up), steps.push(`和${with_(xz.good)}很合：${xz.good.map(px).join('；')}，升一等成「${t}」`); // 第六轮 F-21：不再括号套括号
    // 第五轮 F-55：几部书已定上吉的，相合不再升（升到上吉为止），也写出来，免得同一天别的事「升了一等」这件事没升看着不一致
    else if (xz.good.length && t === '上吉' && xz.minor.length) steps.push(`和${with_(xz.good)}很合：${xz.good.map(px).join('；')}，但已经是「上吉」，不再往上升`);
    // 1.28.0（D-0024 第 4 点及追加）：出行、搬家逢往亡、气往亡、归忌，相合不升等（server/zonghe.ts WANG_NO_UP）
    else if (xz.good.length && z.why.some((w) => w.startsWith('逢往亡、归忌：和我家相合也不升等'))) steps.push(`和${with_(xz.good)}很合：${xz.good.map(px).join('；')}，但这天逢${wg ? /^(\S+?)日（/.exec(wg)![1] : '往亡'}，不升等（降的那一等不被相合抵掉）`);
    if (xz.minor.length) down(`和${with_(xz.minor)}的配合：${xz.minor.map(px).join('；')}`);
  }
  if (ygj) down('逢杨公忌');
  if (wg) { const [n, src] = [/^(\S+?)日（/.exec(wg)![1], /（(.+)）/.exec(wg)![1]]; down(`逢${n}（${src.replace('忌般移、远回', '忌搬家、远行回家')}）`); } // fix16 B3-11：归忌同往亡，「逢归忌（《协纪》忌远回、归家）」，不说「逢忌回家的日子」
  // 第二次回归新发现：剃胎头初五、三十（服务器 zongOf 在合看、我家、降等之后封顶「凶」），「为什么」里说出来
  if (z.why.some((w) => w.startsWith(TITAI_HEAD))) cap(titaiJi(j.ji ?? []) || '这天是农历初五或三十：《玉匣记》专讲胎头，这两天剃胎头是老忌讳');
  if (noHour && TIER_ORDER.indexOf(t) < 2) (t = '平'), steps.push(noHour.startsWith('交节') ? '交节当天没有能用的时辰（交节以前按上个月不宜，交节以后的时辰也不合适），所以最多只算「平」' : '这件事一般办的时段里没有能用的时辰，所以最多只算「平」');
  if (tipW) down(tipW.replace(/，降一等$/, ''));
  // 没降下去的照说碰上了什么（剃胎头初五），只是不写「不再往下降」
  const moved = steps.map((x) => x.replace(/（已经是.+?，不再往下降）$/, ''));
  if (t !== z.tier) return { text: oneVoice(`为什么是「${z.tier}」：${[plainVotes(z), ...moved].join('；')}。`), exact: false, base: '', steps, final: t }; // 推不回同一等级（如这件事各书无对应名目）：只列原因
  return { text: oneVoice(`为什么是「${z.tier}」：${[head, ...moved].join('；')}。`), exact: true, base, steps, final: t };
}

/** 服务器 TITAI_WHY 的开头（server/almanac.ts）。 */
const TITAI_HEAD = '《玉匣记》专讲胎头';
/** 剃胎头逢初五、三十（1.23.0 B-29）那一句白话：「这天是农历初五：……」；不是这两天给空（第二次回归新发现：判凶却不写原因）。 */
export function titaiJi(ji: string[]): string {
  const m = ji.map((x) => /^(初五|三十)日剃胎头/.exec(x)?.[1]).find(Boolean);
  return m ? `这天是农历${m}：《玉匣记》专讲胎头，说${m === '初五' ? '初五剃胎头孩子会黑' : '三十剃胎头对孩子不利'}，是老忌讳，不宜剃胎头` : '';
}
/**
 * 写着「降一等」、这天其实没降下去的（已经是凶、大凶，或婚嫁已因冲刑新人封顶「凶」；tierTrace 记作「不再往下降」）：
 * 返回一个函数，把这几条白话里的「，降一等」「，已降一等」换成「（这天已经是「凶」，不再往下降）」（第二次回归 F 新 2：同一处降等只一种说法）。
 */
export function noDownFix(j: { level: string; zonghe?: AlmanacZonghe; ji?: string[] }): (t: string) => string {
  const nd = tierTrace(j).steps.map((s) => /^(.*)（已经是(.+?)，不再往下降）$/.exec(s)).filter((m): m is RegExpExecArray => !!m);
  if (!nd.length) return (t) => t;
  return (t) => {
    if (!/，已?降一等/.test(t)) return t;
    // 第二十轮 M1：《剋择讲义》那句在 tierTrace 里已改成短白话，按短白话认
    const m = nd.find((x) => (/^逢(往亡|气往亡|归忌|忌回家|忌搬家)/.test(x[1]) ? /往亡|归忌|忌回家|忌搬家/.test(t) : t.includes(x[1].replace(/^逢/, '')) || kzShort(t).includes(x[1])));
    // 前面紧接着括号的不再套一层括号
    // 2026-12-17 创始人：不说「这天已经是「大凶」，不再往下降」——没降下去就不写「降一等」，碰上什么照说
    return m ? t.replace(/，已?降一等/, '') : t;
  };
}

/** 第二十轮 L1：一串理由里「这天已经是「大凶」，不再往下降」只在最后一条说一次。 */
export function oneNoDown(items: string[]): string[] {
  const re = /(?:，这天已经是「[^」]+」，不再往下降|（这天已经是「[^」]+」，不再往下降）)/;
  const last = items.map((t) => re.test(t)).lastIndexOf(true);
  return items.map((t, i) => (i < last ? t.replace(re, '') : t));
}
/** 「只提醒」的老讲究叠了两条以上、把等级压下来的那天（D-0031）：配合栏里算进去的那几条。没叠的给空。 */
export const stackedNotes = (z?: AlmanacZonghe | null): string[] => (z?.why.some((w) => /^另有 \d+ 条旧书讲究.*，降一等$/.test(w)) ? (z.xz?.notes ?? []).filter((n) => tipKind(n) === 'J') : []);
const stackN = (z?: AlmanacZonghe | null) => Number(/^另有 (\d+) 条旧书讲究/.exec(z?.why.find((w) => /^另有 \d+ 条旧书讲究.*，降一等$/.test(w)) ?? '')?.[1] ?? 0);
/** 「我家」让这一天升还是降了一等（日历格标 ↑↓，第五轮 F-14）：1 升、-1 降、0 没变（升降相抵也算没变）。 */
export function jiaMove(j: { level: string; zonghe?: AlmanacZonghe }): 1 | -1 | 0 {
  const s = tierTrace(j, { jiaWord: '\u0000' }).steps;
  // 第六轮 F-18：「很合，但已经是上吉，不再往上升」不算升
  const up = s.some((x) => x.startsWith('和\u0000很合') && x.includes('升一等成'));
  // 去掉配合栏那几条就叠不够数的，也是因家里的情况变差（盲审七 y11m-2：10 日变差没标「↓」）
  const mine = stackedNotes(j.zonghe).length, dn = (mine > 0 && stackN(j.zonghe) - mine < TIP_DOWN) || s.some((x) => /^和(?:\u0000|坟山)的配合/.test(x) && /降一等成|最多只算/.test(x));
  return up === dn ? 0 : up ? 1 : -1;
}

/** 合看不凶的日子逢黑道（第六轮回归 A-02）：只作说明，不算不利。 */
export const BLACK_OK = '黑道日，但对这件事不碍事';
// 第六轮回归新发现 7：最吉卡、落地页「为什么」也说「黄道日」（详情、分享、日课单已改），从源头改
const HH: Record<string, string> = { 黄道: '是黄道日', 黑道: '是黑道日', 可用: '算是可用的日子', 不宜: '算是不宜的日子' };
/** 《协纪》等第表里常见凶神的白话（第五轮 F-13）。 */
/** 神煞名的一句白话（今日页「吉神宜趋、凶神宜忌」名单用，第五轮 H-43）；没收的给空。 */
export const shenGloss = (n: string): string => XIONG_GLOSS[n] ?? GLOSS[n] ?? '';
// 第六轮 F-07：不套古书断语（主劫夺、主灾祸）吓人
export const XIONG_GLOSS: Record<string, string> = { 劫煞: '「三煞」之一', 灾煞: '「三煞」之一', 月煞: '「三煞」之一', 月刑: '和这个月相刑', 月害: '和这个月相害', 天吏: '古书说忌上任、出远门、打官司', 致死: '古书说忌上任、出远门、打官司' /* 就是天吏 */, 四废: '一季里五行最衰弱的日子' };

/** 综合评级的白话：一句结论，加几句其他依据（都写成完整的话）。good、bad 是其中有利、不利的几句：
 *  最吉日只列有利的、最凶日只列不利的（AI 用户 u4、n1、n2：最吉日下面混着凶话吓人）。 */
export function plainZonghe(z: AlmanacZonghe): { summary: string; lines: string[]; good: string[]; bad: string[] } {
  const lines: string[] = [];
  const good: string[] = [];
  const bad: string[] = [];
  const put = (s: string, ok: boolean) => (lines.push(s), (ok ? good : bad).push(s));
  for (const w of z.why.slice(1)) {
    let m: RegExpExecArray | null;
    if (w.startsWith('协纪宜忌等第：不在表内')) continue; // 没有扣分项，不必说
    if ((m = /^协纪宜忌等第：(\S+?)（(.+)）$/.exec(w)))
      // 第四轮 A-13：凶神轻重只排先后、不算「说不宜」，和上吉并列时要说清
      // 第五轮 A-06：不写「不算说不宜」（《协纪》那一票可能正是说不宜）；F-08：不改等级的轻凶神说短，标「排序参考」（详情里不放进「✕ 不利」）；F-13：名目加白话
      // 第六轮 F-03、F-70：说短；建除日（平、收、闭）不叫凶神；不说「偏重的一等」（看不懂，以为这天有问题）
      put(m[2] === '诸事不宜' ? '《协纪辨方书》写明这天「诸事不宜」' : `排序参考：${(() => { const ks = m[2].split('、'); const jc = ks.filter((x) => /^[平收闭]日$/.test(x)); const xs = ks.filter((x) => !jc.includes(x)); return [jc.length ? `这天逢${jc.join('、')}（建除十二日之一）` : '', xs.length ? `碰上一个较轻的凶神（${xs.map((x) => (XIONG_GLOSS[x] ? `${x}，${XIONG_GLOSS[x]}` : x)).join('；')}）` : ''].filter(Boolean).join('，又'); })()}，只管同样等级的日子里谁先谁后，等级不变`, false); // fix16 B3-02（k16）：「照常可以办」多余、误导，一律不说（第二次回归 F-03、fix14 K4 只去了凶日、没有能用时辰的）
    else if ((m = /^大吉神：(.+)$/.exec(w))) put(`这天逢${m[1]}，古书说能化解不吉`, true);
    else if (/^协纪吉神 \d+、凶神 \d+$/.test(w)) continue; // 只是排序用的计数，不给用户看（创始人 2026-12-07）
    // 第五轮 F-09：一句说完，不和《玉匣记》那一条各说一遍
    else if (w.startsWith('杨公忌日，降一等')) put('这天逢杨公忌（老说法里一年十三天的凶日；《玉匣记》说诸事不宜，《协纪辨方书》《诹吉便览》认为不可靠），按老规矩降一等', false);
    // 1.27.0（D-0023 第 1 点）：月忌日这十件事古书说宜、杨公忌只管大事——只提醒，不算好也不算不好
    // 第七轮 J1：这件事这天不宜的（别的书、别的原因），不说「古书说宜」，说清月忌不管、不宜另有原因
    else if (w.startsWith('月忌日：')) lines.push(`这天逢月忌（初五、十四、廿三）：《协纪辨方书》说月忌不忌祭祀、宴客、洗浴、理发、看病等这几件小事${/凶/.test(z.tier) ? '；这件事这天不宜是别的书另有说法，不是因为月忌' : '，不算忌'}`);
    else if (w.startsWith('杨公忌日：')) lines.push('这天逢杨公忌：老说法只管婚嫁、动土这类大事，这件事不降等');
    // 第六轮 F-01：往亡、气往亡、归忌降一等由留意那一句说（plainLine），这里不再说一遍
    else if (/^(往亡|气往亡|归忌)\S*日（/.test(w)) continue;
    // 第十一轮回归 h1：相合不升等那条是给「为什么」一步步算的（tierTrace 已说「但这天逢往亡，不升等」），不在不利里另列原话
    else if (w.startsWith('逢往亡、归忌：')) continue;
    else if ((m = /^(黄道|黑道|可用|不宜)(?:，(\S)(\S)(\S)（(吉|凶|伏断)）)?$/.exec(w))) {
      // 第六轮回归 A-02（第五轮）：这件事合看不凶的，黑道日不算「不利」，说「对这件事不碍事」（选日子、日课单候选卡、核对单同一句）
      if (m[1] === '黑道' && !/凶/.test(z.base ?? z.tier)) lines.push(BLACK_OK); // fix16 B3-08（n2）：几部书合看不凶、只因「我家」降成凶的，黑道日同样不碍事（同值白虎两天不再两说）
      else put(`这天${HH[m[1]]}`, m[1] === '黄道' || m[1] === '可用');
      // 第六轮 F-20（D-0023 第 9 点）：伏断日不拿值日宿当吉利理由，只写一句提醒
      if (m[2] && m[5] === '伏断') lines.push(`这天是伏断日（${m[2]}宿值日）：有的书说伏断日诸事难成，《协纪辨方书》不取，只提醒`);
      // 第六轮 A-15：值日星宿不在合看的几部书里，不吉时说清是老说法、只作参考（免得和「都赞成」打架）
      else if (m[2]) { const su = m[2] === '星' ? '星宿（星日马）' : `${m[2]}宿`; put(m[5] === '吉' ? `值日的${su}古书说吉利` : `值日的${su}，老说法不吉`, m[5] === '吉'); } // 2026-12-18：「值日的星宿」读成泛指，写明是星日马
    } else if (/回头贡杀只差一字/.test(w)) lines.push(w); // 第十轮 v10-N7：只是一个时辰别选，不算这天不利（时辰那一句说）
    else if (w.startsWith('《剋择讲义》')) { const t = kzShort(w).replace(/，(不宜|降一等)$/, ''); if (/官修的书不忌，留意即可/.test(w + t)) lines.push(t); else put(t, false); } // 1.29.0（D-0025）：升降在「为什么」里说，这里只列原因（与最不坏那张卡去重）；第九轮 D5（u3-B3）：冲夫星「官修的书不忌，留意即可」不放进「✕ 不利」（核对单已这样）
    else put(hunPlain(w), false); // 其余是婚嫁冲刑、婚凶年等不利项
  }
  return { summary: plainVotes(z), lines, good, bad };
}

/** 「我家」配合（server/xiangzhu.ts）的白话：不出「事主」「本命」「天克地冲」等术语（创始人 2026-12-07）。原话仍在「看原文」里。 */
const xzWho = (single: boolean): Record<string, string> => ({ 事主: single ? '你' : '丈夫', 女主人: single ? '你' : '妻子', 女命: '新娘', 祭主: '主祭的人', 亡命: '过世的人' });
// 第四轮 F-14：岁破、三煞说的是房子坐的那一方（大门背后），三煞宜向不宜坐
const XZ_NIAN = (x: string) =>
  x.startsWith('岁破') ? '今年逢岁破（背后正冲着今年的太岁）' : x.startsWith('坐三煞') ? '今年犯三煞（三煞落在背后这一方，三煞宜向不宜坐）' : x.startsWith('年克') ? '今年被这一年的年份五行所克（老书叫「年克山家」）' : x.startsWith('阴府') ? '今年逢阴府太岁' : x.startsWith('兼向三煞') ? `今年犯兼向三煞${x.slice(4)}` : x;
/** 房子坐的那一方（大门背后）。丧葬改说「坟的坐山」。 */
const ZUO = '房子坐的那一方（大门背后）';
/** of(c)：生年天干或生肖地支 c 是谁的，如「丈夫（属马）的」；认不出给空（第三轮 B-03：相合、相冲、羊刃都要写明是谁）。 */
type Of = (c: string) => string;
const de = (s: string) => (s ? `${s}的` : '');
/** 按被冲、被刑的生肖认人（owners 里地支→称呼）；两人同生肖或没有时按角色。 */
/** 「属马的孩子」后面不再补「（属马）」（第二次回归 s4 新发现 5：链接里的孩子叫「属马的孩子」，写成「属马的孩子（属马）」）。 */
export const withShu = (name: string, a?: string) => (!a || name.includes(`属${a}`) ? name : `${name}（属${a}）`);
const byZhi = (who: Record<string, string>, zhi: string, role: string) => (who[zhi] && who[zhi] !== '你们俩' ? who[zhi] : who[role]);
const XZ: [RegExp, (m: RegExpExecArray, who: Record<string, string>, of: Of) => string][] = [
  // 第二十轮 H1：做寿材的上马杀日（前端 shangma.ts 按「我家」生日算）
  // 健在的人看的，不出「催尸」「黄泉」「上马杀」这些名目，收进「其他依据」（livingYears.ts livingSrc；盲审五 w11m-2）
  [/^上马杀日（(\d+)岁，\S(\S)年生）$/, (m, who) => `这天按${byZhi(who, m[2], '事主')}的岁数（${m[1]} 岁），老书说不宜做寿材，不能用`],
  // 第八轮二 today#1（N1）：做寿材、修生基按在世的人生年的几条（server/xiangzhu.ts shoumuOf），今日页按事说原因时也说白话，不露书名、「降一等」
  [/^寿命建破魁罡年（/, (_m, who) => `今年按${who.事主}的生肖，老书说整年不宜做寿材、修生基`],
  [/^上马杀年（/, (_m, who) => `今年按${who.事主}的岁数，老书说整年不宜做寿材`],
  [/^合寿木杀方：做寿材的地方避开(\S+?)方（/, (m) => `做寿材的地方，老书说避开${m[1]}方`],
  [/^寿生坟寿木年全忌：(.+?)（《/, (m, who) => `这天和${who.事主}的出生年不合，是做寿材、修生基的老忌讳（${m[1].split(/、(?![^（]*）)/).map((x) => ({ 日冲本命: '相冲', 日逢本命三杀: '三杀', 日犯本命三刑: '相刑', 箭刃双全: '箭刃', 回头贡杀: '回头贡杀', 日犯三合: '三合', 日月入墓: '入墓', 本命忌日: '本命忌日' } as Record<string, string>)[x.replace(/（.*$/, '')] ?? x.replace(/（.*$/, '')).join('、')}），只一部老书这样说，所以差一些`],
  [/^(事主|女主人|女命|祭主|亡命)\S+命与日柱\S+天克地冲$/, (m, who) => `这天和${who[m[1]]}的出生年正面相冲，古书说最要避开`],
  // 第六轮回归新发现 1：以妻子为主时，服务器的「事主」「女主人」是按换位后的格子说的；认人先按被冲的生肖（地支）找，找不到再按角色
  [/^日支\S冲(事主|女主人|女命|祭主|亡命)本命(\S)$/, (m, who) => `这天和${withShu(`${byZhi(who, m[2], m[1])}的生肖`, ANIMAL_OF[m[2]])}相冲`],
  // 1.27.0（D-0023 第 5、6 点）：冲到不主事的家人、主祭的人只提醒，不降等；全站一个说法
  [/^只提醒：日支\S冲祭主本命(\S)/, (m, who) => `这天冲${who.祭主}（属${ANIMAL_OF[m[1]]}）：丧事按过世的人看，冲主祭的人、孝子只提醒，不降等；属${ANIMAL_OF[m[1]]}的子女当天留意`],
  [/^只提醒：日支\S冲(事主|女主人|亡命)本命(\S)(（\S+命与日柱\S+天克地冲）)?$/, (m, who) =>
    m[3] ? `这天和${byZhi(who, m[2], m[1])}的出生年正面相冲，当天留意即可` : `这天冲${withShu(byZhi(who, m[2], m[1]), ANIMAL_OF[m[2]])}，当天留意即可`] /* 第八轮 R5（组 D 转）：不说「X不主事」（读着像说他不算数）；丧事冲过世的人也不说「只提醒」（T3.9） */,
  // 1.25.0（F-26）：订婚也看相刑
  [/^日支\S刑(事主|女主人|女命|祭主)本命(\S)$/, (m, who) => `这天和${withShu(`${byZhi(who, m[2], m[1])}的生肖`, ANIMAL_OF[m[2]])}相刑，订婚和婚嫁一样不选`],
  // 1.25.0（F-46）：搬家冲房子朝向只提醒
  [/^只提醒：当日\S日冲房子坐向/, () => '这天和房子朝向相冲：只搬进去、不动工，只提醒，不降等'],
  [/^天比地冲（\S+对(\S)\S）/, (m, _w, of) => `这天和${of(m[1])}出生年天干相同、地支相冲：《协纪辨方书》说要避，《永吉通书》说不必`],
  // 第六轮 F-07：「一种凶煞」吓人（求医分享图也印），说成小有不利
  [/^本命羊刃日（(\S)命/, (m, _w, of) => `这天是${of(m[1])}出生年的「羊刃」日（小有不利）`],
  // 第六轮 F-71：写明推法出处；第八轮二 today#5（D5-3）：App 页面不写卷数（原「《协纪辨方书》卷三十三：」）
  [/^本命天罡四煞（(\S)命忌(\S)日）/, (m, _w, of) => `这天对${of(m[1])}出生年小有不利（四煞日；《协纪辨方书》：属${['寅午戌', '申子辰', '巳酉丑', '亥卯未'].find((g) => g.includes(m[1]))!.split('').map((z) => ANIMAL_OF[z]).join('、')}的忌${m[2]}日）`],
  [/^本命旬空日（(\S)/, (m, _w, of) => `这天是${of(m[1])}出生年的「空亡」日，老书算小不利` /* 第十轮复测 p40-6：同候选列表，不吓人 */],
  // 1.28.0（D-0024 第 19 点追加）：本命日只提醒（选日子详情、日课单、分享同一句）
  [/^本命日（(事主|女主人)(\S)(\S)命，日柱\S+）：部分通书忌(\S+)$/, (m, who) => `这天是${withShu(byZhi(who, m[3], m[1]), ANIMAL_OF[m[3]])}的本命日（干支和出生年一样，都是${m[2]}${m[3]}）：《鳌头通书》等部分通书说${m[4]}忌本命日，《协纪辨方书》不作通忌，只提醒`],
  [/^月建\S冲本命(\S)/, (m, _w, of) => `这个月和${de(of(m[1]))}生肖相冲（比当天相冲轻，只提醒）`],
  [/^太岁\S冲本命(\S)/, (m, _w, of) => `今年太岁冲${de(of(m[1]))}生肖，整年多留意就好（不降等；民间习惯年初拜太岁）`],
  [/^日支\S与本命(\S)六合$/, (m, _w, of) => `这天和${de(of(m[1]))}生肖六合（十二生肖里最相配的一对）`] /* 2026-12-17：不说「最好」，和等级「最好」混 */,
  [/^日支\S与本命(\S)三合$/, (m, _w, of) => `这天和${de(of(m[1]))}生肖三合（三个生肖相配成一组）`],
  [/^本命(\S)禄在\S日$/, (m, _w, of) => `这天是${of(m[1])}出生年的「禄」日（主有福气、财禄）`],
  [/^本命(\S)天乙贵人在\S日$/, (m, _w, of) => `这天有${of(m[1])}出生年的「贵人」（主有人相助）`],
  // 第四轮 F-41：「只搬进去不受影响」放在最前；F-14：说房子坐的那一方
  [/^不动工只提醒：房子坐向（\S+山）今年逢(.+)$/, (m) => `只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：${ZUO}${XZ_NIAN(m[1])}`],
  [/^不动工只提醒：今年五黄飞到房子坐向/, () => `只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：今年「五黄」到了${ZUO}`],
  [/^房子坐向（\S+山）本月逢月三煞/, () => `${ZUO}这个月犯三煞（月家三煞），这个月不宜`],
  // 第六轮 A-36：整年降等只管看房子朝向的事，开业、出行等不受影响，写明
  // fix14 K18：新安葬逢年克山家不选（D-0019 第 7 条，封顶凶），不说「降一等」
  // 第十三轮回归 k 新发现 1：乾亥酉丁只在冬至前（或冬至后）克的，尾巴按冬至切段，不说「整年都在」
  [/^房子坐向（\S+山）今年逢(.+)$/, (m) => `${ZUO}${XZ_NIAN(m[1])}${/新安葬不选$/.test(m[1]) ? `：${jinTail(m[1], ZANG_KE_TAIL)}` : /^(年克|阴府)/.test(m[1]) ? `：${jinTail(m[1], YEAR_TAIL)}` : ''}`],
  // fix14 K18：新安葬逢年克是不选，这句只列实际只降一等的那几条
  [/^((?:年克山家|阴府太岁)(?:、阴府太岁)?)：/, (m) => `${m[1].split('、').map((x) => `「${x}」`).join('')}各书说法不一，也能化解，不像岁破、三煞那么重；${/冬至起换用/.test(m.input) ? '但它管的不是整年，是冬至前或冬至后这一段（坐乾、亥、酉、丁的年克从冬至起换用新的山运），这段时间能挑的好日子会少很多' /* 第十二轮回归 j2-1 */ : '但它管一整年，这一年能挑的好日子会少很多'}`],
  [/^本月月建\S冲房子坐向（\S+山）(，这个坐向不甚忌冲)?$/, (m) => `这个月和房子朝向相冲${m[1] ? '，不过这个朝向不太怕冲' : ''}`],
  [/^当日\S日冲房子坐向（\S+山）(，这个坐向不甚忌冲)?$/, (m) => `这天和房子朝向相冲${m[1] ? '，不过这个朝向不太怕冲' : ''}`],
  [/^消灭日：/, () => '这天是《铅弹子》说的「消灭日」，盖房、动土都要避开'],
  // 1.32.0（D-0028 Q05–Q08、Q34）：造葬坐山另看的几样（都以「房子坐的那一方」开头，同一处只说一次）
  [/^月克山家（/, () => `${ZUO}被这个月的五行所克（老书叫「月克山家」）`],
  [/^日克山家（/, () => `${ZUO}被这天的五行所克（老书叫「日克山家」），留意即可`], // 第八轮 T4.4：不说「只提醒」
  [/^年家(五黄|暗建)到坐山（\S+）(：安葬只提醒)?$/, (m) => `${ZUO}今年逢「${m[1]}」${m[2] ? '，安葬留意即可' : ''}`],
  [/^日家三煞到坐山/, () => `${ZUO}这天犯三煞（日家三煞）`],
  [/^坐山忌日（/, () => `${ZUO}这天逢老书说的坐向忌日（八煞、天星地曜之类）`],
  // 1.33.0（D-0030）：《铅弹子》分三层、紫白到坐山
  [/^本命座（/, () => `${ZUO}这天正好轮到当家人的出生年（《铅弹子》叫「本命座」，说大忌）`],
  [/^坐山另有(\S+)（《地理正义铅弹子砂水要诀》）：同等的日子排在后面，等级不变$/, (m) => `${ZUO}这天还逢${m[1].split(/、(?![^（]*）)/).map((x) => `「${x}」`).join('')}（《铅弹子》说是凶星，到这一方不太好）`], // 第八轮 T4.4（w6-T2）：不讲排序
  [/^紫白到坐山（\S+）：(本月|今年)(?:平平，年紫白)?(\S\S)\S*。.*排在(前面|后面)/, (m) => `${m[1] === '本月' && !m[0].includes('平平，') /* 本月的星平平，看的是今年那颗：写出星名（第七轮 y09m-9） */ ? '这个月' : '今年'}到${ZUO}${m[2] === '暗建' ? '犯「暗建」' : `的紫白星是「${m[2]}」`}，《铅弹子》说是${m[3] === '前面' ? '好方' : '不利的方'}`],
  [/^真禄马贵人到山向：(.*)。《协纪/, (m) => `当家人出生年的${[...new Set(m[1].match(/真禄|真马|真贵人/g))].map((x) => `「${x}」`).join('')}${[/今年/.test(m[1]) && '今年', /本月/.test(m[1]) && '这个月'].filter(Boolean).join('、')}飞到${/坐\S+山/.test(m[1]) ? ZUO : ''}${/坐\S+山/.test(m[1]) && /向首/.test(m[1]) ? '或' : ''}${/向首/.test(m[1]) ? '房子朝的那一方' : ''}，老书说造房大吉，同样等级的日子排在前面`],
  [/^坐山所喜：/, () => `这天到${ZUO}的干支正是它所喜的（《铅弹子》说好）`],
  [/^坐山忌月（/, () => `${ZUO}这个月逢《铅弹子》说的八煞，留意即可`],
  [/^坐山另有(\S+)：只提醒$/, (m) => `${ZUO}这天还逢${m[1].split(/、(?![^（]*）)/).map((x) => `「${x}」`).join('') /* 第二十轮 M5：括号里的顿号不拆 */}（老书的说法，各书不一），只提醒`],
  [/^当日\S日与房子坐向（\S+山）(三合|六合|同气)$/, () => '这天和房子朝向相合'],
  [/^今年五黄飞到房子坐向/, () => `今年「五黄」（最凶的方位星）到了${ZUO}，古书说整年不宜动工`],
  // 时辰
  [/^时支\S冲本命(\S)$/, (m, _w, of) => `和${de(of(m[1]))}生肖相冲`],
  // 写明是谁的生肖、出生年（第四轮 C-09）
  [/^\S时与本命(\S?)六合（但这天天克地冲，时辰化解不了）$/, (m, _w, of) => `虽和${de(of(m[1]))}生肖相合，这天冲得太重，时辰化解不了` /* 后面常接「但……，所以差一点」，不连着两个「但」（盲审四 v09m-10） */],
  [/^合解冲：日支冲本命(\S?)，\S时与本命\S?六合$/, (m, _w, of) => `这天冲${de(of(m[1]))}生肖，这个时辰相合，能化解`],
  [/^\S时与本命(\S?)(六合|三合)$/, (m, _w, of) => `和${de(of(m[1]))}生肖相合`],
  [/^本命禄到时(?:（(\S)禄)?/, (m, _w, of) => `逢${of(m[1] ?? '')}出生年的「禄」（主福气、财禄）`],
  [/^本命贵人到时(?:（(\S)贵人在\S）)?$/, (m, _w, of) => `逢${of(m[1] ?? '')}出生年的「贵人」（主有人相助）`],
  // 「化解」写明化解的是什么（第三轮 C-17）；第四轮 C-26：不说「天干克天干」
  [/^通关：日干\S克本命(\S)?/, (m, w, of) => `能化解这天和${de(of(m[1] ?? '') || w.事主 || '') /* 第九轮 D5（k18-B5、k23-RT3）：没带地支的也说是谁 */}出生年相克的不利`],
  [/^通关：日柱吊到/, () => '能化解这天五行克房子朝向的不利'],
  [/^化泄：/, () => '能补回这天五行耗泄房子朝向的不利'],
  [/^\S时冲房子坐向$/, () => '和房子朝向相冲'],
  [/^合解冲：当日冲房子坐向/, () => '这天冲房子朝向，这个时辰相合，能化解'],
  [/^\S时与房子坐向(六合|三合)$/, () => '和房子朝向相合'],
];
const ANIMAL_OF: Record<string, string> = Object.fromEntries([...'子丑寅卯辰巳午未申酉戌亥'].map((z, i) => [z, '鼠牛虎兔龙蛇马羊猴鸡狗猪'[i]]));
/**
 * 「我家」生年干支 → 「谁的」：天干、地支各对上丈夫（单身是你）或妻子；两人相同时说「你们俩」。
 * zhu 只有生年干支（生日不在这里）。
 */
export function xzOwners(zhu: { gz?: string; nv?: string; who?: [string, string]; her?: string; wang?: string } | undefined, single = false): Record<string, string> {
  const [a, b] = zhu?.who ?? (single ? ['你', '你'] : ['丈夫', '妻子']);
  // 事主、女主人两个角色也按 who 称呼（「我家」改了称呼、准备结婚或以妻子为主，B-11、B-12、B-19）
  // 第六轮 B-15、C-05：女主人按本人（her）取，不按换位后的第二格
  const out: Record<string, string> = zhu?.who ? { 事主: a, 女主人: zhu.her ?? b } : {};
  // 第六轮回归 C-18：过世的人的生年（wang，1.27.0 起单发）也认得出是谁
  for (const [gz, who] of [[zhu?.gz, a], [zhu?.nv, b], [zhu?.wang, '过世的人']] as const)
    for (const c of gz ?? '') out[c] = out[c] && out[c] !== who ? '你们俩' : who;
  return out;
}
/** grave：丧葬看的是坟的坐山，不说「房子朝向」（AI 用户 u2、n3）。 */
/** 年克山家、阴府太岁（整年降一等）后面那半句：只管看房子朝向的事（第六轮 A-36）。 */
/** 新安葬逢年克山家（D-0019 第 7 条）：不选，最多只算凶（fix14 K18）。以「这一条整年都在」起头，和 YEAR_TAIL 一样能被截掉。 */
export const ZANG_KE_TAIL = '这一条整年都在，新安葬逢年克山家不选，这一年在这处坟地安葬的日子最多只算凶';
// 第七轮（x10 Bug 3）：年克、阴府只降营造动工的事（server/xiangzhu.ts 山重类），搬家入住不降，不再写「搬进去……都降一等」
export const YEAR_TAIL = '这一条整年都在，这一年在这处房子动土、修造、上梁这类动工的事都降一等（搬进去住、开业、出行等不受影响）';
/** 金山冬至切段的两种尾巴（server/xiangzhu.ts shanNianSha 原话带「到冬至前一天」「冬至起到立春前一天」）。 */
const JIN_SPAN = (x: string) => (/到冬至前一天/.test(x) ? '这一条到冬至前一天为止（坐乾、亥、酉、丁冬至起换用新的山运）' : /冬至起到立春前一天/.test(x) ? '这一条从冬至起到立春前一天（坐乾、亥、酉、丁冬至起换用新的山运）' : '');
const jinTail = (x: string, tail: string) => (JIN_SPAN(x) ? `${JIN_SPAN(x)}，这段时间${tail.replace(/^这一条整年都在，/, '').replace(/这一年/g, '')}` : tail);
/** 选日子横幅、日课单截掉的那半句（整年的、金山冬至切段的都认）。 */
export const YEAR_TAIL_RE = /：这一条(整年都在|到冬至前一天为止|从冬至起到立春前一天).*$/;
export function plainXz(s: string, single = false, grave = false, owners: Record<string, string> = {}): string {
  const out = plainXz0(s, single, owners).replace(/剋(?!择)/g, '克'); // 书名《剋择讲义》照旧（盲审七 y11m-10）
  return grave ? out.replace(YEAR_TAIL, '这一条整年都在，这一年在这处坟地安葬、修坟的事都降一等').replace('在这处房子动土、修造、上梁这类动工的事都降一等（搬进去住、开业、出行等不受影响）', '在这处坟地安葬、修坟的事都降一等').replace(ZUO, FEN_ZUO).replace(/房子(这个)?朝向/g, FEN_ZUO) : out;
}
function plainXz0(s: string, single: boolean, owners: Record<string, string>): string {
  const of: Of = (c) => (owners[c] ? withShu(owners[c], ANIMAL_OF[c]) : '');
  // 为孩子办（1.23.0 B-05）：owners.事主 是孩子的称呼
  // 第五轮 F-47：填了过世的人，「祭主」那一格说的就是过世的人
  const who = { ...owners, ...xzWho(single), ...(owners.事主 ? { 事主: owners.事主 } : {}), ...(owners.女主人 ? { 女主人: owners.女主人 } : {}), ...(owners.事主 === '过世的人' ? { 祭主: '过世的人' } : {}) };
  // 「埋儿杀」等字眼吓人（AI 用户 u1）：说成古书的讲究
  // 第四轮 C-13：已婚的不叫「新娘」，有名字写名字；「反目」这类说成白话
  // 第四轮 K-18：「我家」给了称呼（新娘、妻子或自填）就用它
  // 第五轮 B-47：称呼填了「我」的，读成「古书说我……」，改说「女主人（我）」
  const her = (gz: string) => (owners.女主人 === '我' ? '女主人（我）' : owners.女主人) ?? (owners[gz[1]] ? of(gz[1]) : '女方');
  const mm = /^女命(\S+)年生，(\S)时犯埋儿杀/.exec(s);
  // 第六轮 G-75：「对小孩不利」读着像婚礼上的小孩，说清是她以后的子女；C-03、I-15：主语写清按谁的出生年
  // fix16 B1-06 c、d：刚生完孩子的妈妈看了心里一紧（x19），说成「旧说不利子嗣」；和同一行六十女那几个时辰一样写出处（k8）
  if (mm) return `${mm[2]}时：旧说按${her(mm[1])}的出生年不利子嗣（《剋择讲义》），只作提醒，信的避开即可`;
  const nv = /^女命(\S+)年生，(\S)时：六十女「(.+?)」/.exec(s);
  // 第五轮 C-36：「对子女不利」「主刑伤」吓孕妇，白话只说不宜，名目留在「看依据」原话里
  if (nv) return `${nv[2]}时：古书按${her(nv[1])}的出生年说，这个时辰不宜（《剋择讲义》），避开即可`;
  // 回归 rg2 N10：「辰时与黄女士的生肖相害（属兔）」「戌时冲陈先生的生肖（属龙）」和同屏「和黄女士（属兔）的生肖相冲」一种语序（同 hourSay phrases）
  const hn = /^\S时(?:冲|与)(新[郎娘])的生肖(相害|相刑|相破)?（(属.)）(：婚嫁不推荐)?$/.exec(s);
  if (hn) return `和${hn[1]}（${hn[3]}）的生肖${hn[2] ?? '相冲'}${hn[4] ? '，婚嫁不推荐' : ''}`;
  for (const [re, f] of XZ) {
    const m = re.exec(s);
    if (m) return f(m, who, of);
  }
  return s;
}

/** fix16 C2-08：这件事自己的歌诀已说「这天值日的是牛宿……不吉」的，一般的「值日星宿（牛宿）的老说法不吉」不再说一遍。重复返回 true。 */
export function suDup(line: string, j: { ji?: string[]; cautions?: string[] }): boolean {
  const su = /^值日的(\S)宿，老说法不吉/.exec(line)?.[1];
  // 第二十轮 L3：婚嫁「柳土獐值日，宿歌于婚姻不利」已说的也算
  return !!su && [...(j.ji ?? []), ...(j.cautions ?? [])].some((x) => (/忌/.test(x) && x.includes(`（今日${su}宿）`)) || x.startsWith(`${su}`) && /^\S{3}值日，宿歌于婚姻不利$/.test(x));
}
