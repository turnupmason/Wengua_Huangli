/** 普通月历和各页共用的分享文字。保持复制离线可用，不加载专项判语。 */
export { hunDownSay } from './hunSay';
import { askWhere, hereName } from './placeClock';
import { nianSay, pageEvent, overseas, chosenZone, cityName, isGood, showLabel, type AlmanacJudgedData, type Couple, type AlmanacLeafData, type EventId, type ZiliaoHour, ruleOf, sanniangSay } from './almanacShared';
import { BRAND_URL, shareBase } from './shareBase';
import { byCourt } from './errand';
import { follow } from './lang';
import { CHONG, dayGz } from './ganzhi';
import { LEAF_EVENT, goodYi, laoJi, MONTH_OFF, yearSlow, yiTop } from './plain';
import { say, sayLite, whoSay, type WhoWords } from './say';
import { zhengOf } from './leafExplain';
import { NOON_NOTE, hourLabel, hourTag, zhiRange } from './hourSay';

const WEEK = '日一二三四五六';
export function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${y}年${m}月${d}日（周${WEEK[wd]}）`;
}

export { BRAND_URL, shareBase };
export const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const byClock = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => ZHI.indexOf(a.zhi) - ZHI.indexOf(b.zhi));
/** 推荐时辰的说法是「好时辰：…」或「7–21 点没有……」（页面上要接这一句的认这个）。 */
export const HOURS_LINE = /^(好时辰|今[天晚]还能用|\d+–\d+ 点(?:没有|的时辰都一般|里最好的是次吉|(?:剩下)?的好时辰都和新人))/;
/** 清明、冬至、初一十五按节令办的那一句（结论第一行，第五轮 F-02）。 */
// fix14 K12：做七（头七……三周年）从做七排期点进来的，日子也是定的，和节令同一说法
export const jieLingOf = (cautions: string[]) => cautions.find((c) => /^这天是\S+：(按节令|做七的日子)/.test(c));
/** 日子定了的（节令、做七）：「这天是冬至」「这天是头七」；不是的为空（分享第一行、印章用）。 */
export const fixedDay = (cautions: string[]) => /^(这天是\S+?)：/.exec(jieLingOf(cautions) ?? '')?.[1] ?? '';
/** 日子照习俗定的，第一句这么说（D-0039：先说照办，等级放后）。day＝fixedDay 去掉「这天是」。专页、落地页、朋友那张卡、选日子页同一句。 */
export const folkGo = (ev: string | undefined, day: string) => (({ kaiye: '照习俗开工就好', jizao: '照习俗祭灶就好', jisi: /牙/.test(day) ? '照习俗做牙就好' : /小年/.test(day) ? '照习俗祭灶就好' : '照习俗祭拜就好', saomu: '照习俗扫墓就好', qifu: '照习俗上香就好', shezhai: '庙里定的日子，照常办就好', libei: '照习俗立碑、修坟就好', gaizang: '照习俗修坟、添土就好', yanke: '一家人聚餐，照常办就好' } as Record<string, string>)[ev ?? ''] ?? '照常办就好');
/** 上面那句后面的一行：等级是给谁看的。 */
export const folkElse = (ev: string | undefined, tier: string) => `${ev === 'kaiye' ? '新店头一次开张' : ev === 'gaizang' ? '要迁坟的' : '想另外择日的'}看这里：这天${tier}`;
/** 图上、文字里那句等级是给谁看的（同 folkElse）。 */
export const elseWho = (ev: string | undefined) => (ev === 'gaizang' ? '要迁坟的' : '另外择日办的');
/** 不急的丧事（坟早就在了），最近的日子在半年以后：清明当天就能办的说清明；迁坟、拾骨、寿材没有这个说法，不说（盲审四 v11m-1）。 */
/** 坟的坐山整年不合，先劝什么：只因兼的那一边犯的才调得了兼向；正山本身犯的，兼哪边都一样（第七轮 y09m-4）。 */
export const tuneShan = (days: { zonghe?: { xz?: { veto: string[] }; unYear?: { why: string[] } } }[]) => { const why = days.flatMap((d) => [...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.unYear?.why ?? [])]).filter((x) => /今年逢/.test(x)); return why.length && why.every((x) => x.includes('兼向三煞')) ? '调整兼向' : '另立坐向'; };
export const graveWait = (ev: string) => `不急的往后挑${({ gaizang: '；只修坟、添土的，清明当天就能办，不用另挑', libei: '，或照老规矩清明当天立，不用另挑', saomu: '，或照老规矩清明、冬至当天去，不用另挑' } as Record<string, string>)[ev] ?? ''}。`;
/** D-0037 Q7 B：考试、面试的日子是别人定的——不是好日子时分享第一行、印章也先说照常去（等级放后，不改等级）；节令、做七照 fixedDay。 */
export const fixedOf = (ev: string | undefined, j: Pick<AlmanacJudgedData, 'cautions' | 'level' | 'zonghe'>) => fixedDay(j.cautions) || (goAnyway(ev) && !isGood(j) ? goAnyway(ev).split('，')[0] : '');
/** D-0039：考试、看病、已买票的出行，日子改不了——不宜的日子第一句只说照常去（会员接钟点），等级放第二行灰字；各页、分享同一句。别的事给空。tier：给了这天的等级，出行逢凶先说不算好（D-0042，r03-8）；入职也是公司定的（D-0042 第八节 5）。 */
/** 正月初二、初三回娘家：老习俗就是这天，不写大凶（N22-5）。选日子页按农历认了才给这个名字。 */
export const NIANG = /^初[二三]回娘家$/;
export const niangName = (word: string, md: { m: number; d: number }): string => (/回娘家|回外家/.test(word) && md.m === 1 && (md.d === 2 || md.d === 3) ? `初${'二三'[md.d - 2]}回娘家` : '');
/** name：他选的叫法，考试和面试各说各的（N01-21）。 */
export const goAnyway = (ev?: string, tier = '', name = '') => (({ kaoshi: /面试|见工/.test(name) ? '面试的日子是定的，照常去' : name && name !== '考试面试' ? '考试的日子是定的，照常去考' : '考试、面试的日子是定的，照常去考', qiuyi: '看病、手术听医院安排，照常去', susong: byCourt(ev, name) ? `${name}的日子是定的，照定好的时间去` : '', shangren: '公司定的日子，照常去报到', titou: name === '二月二' ? '二月二剃头是图彩头，照剃没事' : '', chuxing: NIANG.test(name) ? '老习俗就是这天回娘家，照常回' : /吉/.test(tier) ? `${tier}，放心出门` /* 好日子不拿安慰的话说（N02-10） */ : `${/凶/.test(tier) ? '这天不算好，' : tier === '平' ? `${FLAT}，` : ''}行程定了的，照常走` } as Record<string, string>)[ev ?? ''] ?? '');
/** 从手机日历点回来的那天是他自己定下的：照常开、照常搬，不是谁都「照常去」（34j-6）。 */
const STILL: Partial<Record<string, string>> = { kaiye: '开', banjia: '搬', zhuangxiu: '动工', dongtu: '动工', shangliang: '上梁', titou: '剪', kaoshi: '去', shangren: '去', qiuyi: '去', chuxing: '去', yanke: '去', diaoyu: '去', susong: '去' };
export const stillGo = (ev: string, name: string): string => `照常${/收工|放假/.test(name) ? '收工' : /签/.test(name) ? '签' : /[提买].*车/.test(name) ? '去' : STILL[ev] ?? '办'}`;
/** 出行是「平」的那天，几处同一句（decisive.ts flatGo）。 */
export const FLAT = '没有大好，也没有大忌';
/** 逢杨公忌、四离四绝的那天，不说「没有大忌」（App 走查：出行页这么写，签约页同一天点名杨公忌）。 */
export const noFlat = (say: string, avoid: string): string => (/杨公忌|四[离绝]/.test(avoid) ? say.replace(`${FLAT}，`, '') : say);
/** 日子是别人定的：等级不当面说，收进「还能挑日子的点这里」（N01-2、L01-A）。 */
export const ELSE_FOLD = new Set<string>(['kaoshi', 'shangren', 'susong' /* 只有开庭这类会走到（goAnyway） */]);
/** 看病、手术的人哪里都不给「凶」字（r10-4），这一句整个不说，给空。 */
export const elseSay = (tier: string, ev?: string, name = '') => (ev === 'qiuyi' || NIANG.test(name) || (ev === 'chuxing' && tier === '平') /* 前一句已经说了 */ ? '' : ev === 'chuxing' && /凶/.test(tier) ? '还能挑日子的，另挑一天更好' /* 前一句刚叫他照常走，不再甩一个「大凶」（r08-32-5）；等级在「这天书上怎么说」里 */ : `还能挑日子的看这里：这天${tier}`);

/**
 * 分享链接里的「要留意」短码（第六轮 E-05、E-27、P-09：整句签进链接，链接长、二维码密，还把分享人的生肖带出去）。
 * 链接只带这几个码（签名照样防改），落地页照码写出同一句；家里人的提醒（太岁冲谁、和谁相冲）不进链接。
 */
export const HEED_CODE: Record<string, string> = {
  gj: '这天是忌远行回家的日子（归忌）',
  wg: '这天逢往亡，古书说忌出行、搬家',
  zy: '七月十五是中元节（鬼节），民间不办喜事',
  gy: '农历七月（鬼月），民间多不办喜事',
  c1: '正月初一（春节），一般不办喜事',
  cg: '正月初三（赤狗日）：台湾、闽南习俗这天不访客、不办喜事；别处一般不讲究',
  yx: '正月十五元宵，一般在家团圆，少办喜事',
  qm: '清明是扫墓祭祖的日子，民间少办喜事',
  cx: '除夕在家团圆守岁，一般不办喜事',
  // 第九轮 S3（n2-T2、w7-B3）：不是喜事（出行、剃胎头等）的除夕、初一，和页面同一句，不挂「不办喜事」
  cx1: '除夕多数人放假、在家团圆，能改期的另挑一天',
  c1a: '正月初一（春节）多数人放假、走亲访友，能改期的另挑一天',
  mt: '闽台通书（《剋择讲义》）另把这天列为嫁娶忌，只作提醒',
  // 第九轮 S2（v4-T3、w6-B3）：凶日落地页和分享文字同几条；过世的人被冲（分享人按他的出生年算过）
  yp: '这天是月破日，老通书说诸事难成',
  hz: '这天是亥日，彭祖百忌说「亥不嫁娶」',
  wc: '这天冲过世的人的生肖，分享的人已按这一条算过',
  // 1.27.0（D-0023 第 3、4、11 点）新加的提醒
  gb: '这天是忌搬家的日子（归忌），已降一等',
  wj: '这天逢往亡，古书说忌嫁娶，已降一等',
  wq: '这天逢往亡，古书说不宜求医；看病照常去，只提醒',
  qw: '这天逢气往亡（交节后固定的第几天），古书说和往亡一样忌讳，已降一等',
  // 第二次回归 F 新 2：这天本来就是凶、大凶，没再往下降（落地页不知道是哪一等，不写等级）
  gb0: '这天是忌搬家的日子（归忌），这天本来就不宜，不再往下降',
  wj0: '这天逢往亡，古书说忌嫁娶，这天本来就不宜，不再往下降',
  qw0: '这天逢气往亡（交节后固定的第几天），古书说和往亡一样忌讳，这天本来就不宜，不再往下降',
  sx: '除夕、大年初一一般不出殡、不办丧事，闽南等地年关尤其避开',
  cn: '彭祖百忌「辰不哭泣」是民间口诀，辰日安葬、出殡是否回避按各地习俗',
  cy: '大年初一忌看病是旧说，就医请按医生安排，不要因择日推迟',
  // fix14 K2（x20）：丧事逢寅日
  yr: '这天是寅日，彭祖百忌说「寅不祭祀」，下葬、除灵当天一般都要祭拜，留意',
  // 第二十轮 M2：做寿材、修生基是给在世的人办的，不按丧事说
  yr1: '这天是寅日，彭祖百忌说「寅不祭祀」，介意的另挑一天',
  cn1: '彭祖百忌「辰不哭泣」是民间口诀，介意的另挑一天',
  D: '这件事一般办的时段里没有能用的时辰',
  // fix16 B2-06b（r4·m5）：婚嫁逢归忌只是闽台通书列的嫁娶忌，等级不降，落地页和全年列表同一说法
  // 第八轮三 A5（finA share#6）：不说「不降级」这类算法话，同 rank.ts 月表小标「婚嫁照常」
  gm: '这天是忌远行回家的日子（归忌），婚嫁照常',
};
/** 原来没有短码、分享文字里常列的几句（第十一轮 r12-6：落地页漏了「周堂落在新郎」）。share.ts 按整句反查，改了那边的说法对不上时只算进「另有 N 条」，不会写错。 */
const HEED_MORE: Record<string, string> = {
  ...Object.fromEntries([['zb', '新娘'], ['zg', '新郎']].map(([k, w]) => [k, `周堂落在${w}，老书说忌嫁娶，清代官书已不用`])),
  ...Object.fromEntries([['me', '春', '东'], ['ms', '夏', '南'], ['mw', '秋', '西'], ['mn', '冬', '北']].map(([k, s, d]) => [k, `${s}天不宜造${d}门（大门朝${d}的才要留意）`])),
  hx: '按《玉匣记》建除口诀，这天算「黑道」（和上面的黄道黑道是两套说法）：老办法是让新人穿黄鞋化解',
  qz: '《选择求真》说这天不宜嫁娶鼓乐',
  xj: '官修《星历考原》剃头忌建日',
  xw: '官修《星历考原》（引《天宝历》）剃头忌每月十五日（人神在头）',
  tw: '「土王用事」期间，《选择求真》只忌其中的戊日、己日（并忌修房屋正中），这里按《协纪辨方书》整段都忌；说的是动土，屋里装修不按它算',
};
const TITOU = ['「建」日', '「破」日', '丙日', '丁日', '农历十五'], CN_MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
/** 带字的几句：码 → 句子。 */
const HEED_FORM: [RegExp, (m: RegExpExecArray, zhi: (k: string) => string) => string][] = [
  [/^l(\d{1,2})$/, (m) => `${CN_MONTH[Number(m[1]) - 1]}月是女方的「小利月」，可以出嫁，但比「大利月」差一些`],
  [/^i([bg])$/, (m, zhi) => `这天和${m[1] === 'b' ? '新娘' : '新郎'}（属${zhi(m[1])}）的生肖相害，留意即可`],
  [/^a([0-4]{1,3})$/, (m) => `这天是${[...m[1]].map((k) => TITOU[Number(k)]).join('、')}，《鳌头通书》剃头篇说不宜剃头`],
  [/^v([0-2])$/, (m) => `这天是${'平建收'[Number(m[1])]}日，《选择求真》说安床只忌破日，建、平、收日不忌；这里照多部书仍忌`],
];
/** 分享文字里的一句 → 短码；认不出给空。 */
export function heedCodeOf(t: string): string {
  const k = Object.keys(HEED_MORE).find((x) => HEED_MORE[x] === t);
  if (k) return k;
  let m;
  if ((m = /^(\S+)月是女方的「小利月」/.exec(t))) return CN_MONTH.includes(m[1]) ? `l${CN_MONTH.indexOf(m[1]) + 1}` : '';
  if ((m = /^这天和(新娘|新郎)（属.）的生肖相害，留意即可$/.exec(t))) return m[1] === '新娘' ? 'ib' : 'ig';
  if ((m = /^这天是(.+)，《鳌头通书》剃头篇说不宜剃头$/.exec(t))) { const xs = m[1].split('、').map((x) => TITOU.indexOf(x)); return xs.includes(-1) ? '' : `a${xs.join('')}`; }
  if ((m = /^这天是([平建收])日，《选择求真》说安床只忌破日/.exec(t))) return `v${'平建收'.indexOf(m[1])}`;
  return '';
}
/** 开席不择时（D-0021 第 17 点，C-08）：婚嫁、满月酒、宴客都只写这一行。 */
// 第六轮 F-82（D-0023 第 15 点）：满月酒、宴客写「开席不择时」
export const BANQUET_LINE = '开席不择时，按习惯的时间开席就行（介意的落在不凶的时辰）';
/**
 * 「几点办」一句的短码（第十一轮裁决：朋友点开的卡片和发的人看到的一样）。链接的 hs 只带好日子的时辰；不得不这天办的、只在时段外、都和新人相害这些，
 * 把原句拆成词和时辰，一个写成一个字母（H 开头），读回来一字不差；拆不开的给空，不带。词表只能往后加：旧链接照这个次序读。
 */
const HOUR_WORDS = ['好时辰：', '不得不这天办的，挑', '的时辰都一般，挑次吉的：', '上午不凶的有', '没有好时辰', '；不凶的有', '，最好赶早：', '；能用的只在时段外：', '；这段时间的时辰都不太好，日子定了的挑凶得轻的，能改的另挑一天', '的好时辰都和新人', '，实在要用这天，可退一步用', '；也和新人', '，介意的另挑一天', '相刑', '相破', '相害', '，大吉）', '，吉）', '，次吉）', '，平）', `，${NOON_NOTE}）`, '）', '、', ' 点', '；交节以后能用的只有',
  BANQUET_LINE, '开席不择时：这天', '午宴（11–15 点）', '晚宴（17–21 点）', '的时辰都标凶，古书对开席没有另外的忌，按习惯的时间开席就行；介意的另挑一天', '；白天剃头、拜神挑', '；剃头、拜神挑', '；晚上的话', '看病的时辰听医院安排，急病照常去', '里最好的是次吉：', '；白天拜神挑', '；拜神挑', '剩下', '；中午以后能用的有'];
const HOUR_TOKENS: [string, string][] = [...[...ZHI].flatMap((z, i): [string, string][] => ((k) => [[hourLabel({ zhi: z, range: zhiRange(z) }).slice(0, -1), k], [`${z}时后段（`, `_${k}`], [` 以后，${hourTag(z)}）`, `*${k}`]])('abcdefghijkl'[i])), ...HOUR_WORDS.map((w, i): [string, string] => [w, 'ABCDEFGHIJKLMNOPQRSTUVWXYZmnopqrstuvwxyz'[i]]), ['–', '-'], [':', '**'], ...[...'0123456789'].map((d): [string, string] => [d, d])];
const swap = (t: string, from: 0 | 1): string => {
  let out = '';
  for (let r = t; r;) {
    const k = HOUR_TOKENS.find((x) => r.startsWith(x[from]));
    if (!k) return '';
    out += k[1 - from];
    r = r.slice(k[from].length);
  }
  return out;
};
export const hourCodeOf = (t: string) => ((c) => c && `H${c}`)(swap(t, 0));
/** 服务器核对签名后另给的（server/almanac.ts shareMore）：理由、「另有 N 条」是哪几条；home＝不看家里情况时的理由。 */
/** fixed：这天是照习俗定的——是什么日子、挑几点（「挑上午 9–11 点」）。 */
export interface ShareMore { why: string[]; rest: string[]; home?: true; fixed?: { day: string; open: string } }
export const XPH_CODE: Record<string, string> = { 刑: 'x', 破: 'p', 害: 'h' };
/**
 * 分享（图、文字、落地页）不说「已是「大凶」，不再往下降」——那是等级怎么算的话，家里人用不着（创始人 2026-12-17「去掉」）。
 * App 里「为什么是这个等级」照旧写。
 */
export const noDownSay = (t: string) => say(t
  .replace(/（(?:这天)?已(?:经)?是「?[^」，（）]+」?，不再往下降）/g, '')
  .replace(/，(?:这天)?已(?:经)?是「?[^」，（）]+」?，不再往下降/g, '')
  .replace(/，不再往下降/g, ''));
/** 「和上面的黄道黑道是两套说法」：图上、字里没有「上面」（盲审五 w48m-9）。 */
export const noAbove = (x: string) => x.replace(/（和上面的黄道黑道是两套说法）|；和上面的黄道黑道是两套说法/g, '');
/** 落地页：照链接里的短码写回「要留意」（couple 用链接里的新人生肖写「新娘（属兔）」）；认不出的码不写。 */
/** _tier：链接带的等级（原来用来写「已是「凶」，不再往下降」；2026-12-17 分享不再说这句，留着参数不改调用处）。 */
/** up：按分享人家里的情况总的升了（链接 v 好于 v0，第九轮回归 k1-B2）——不利的几条照列，不说「所以差一些」。 */
export function heedFromCodes(h: string, couple: { bride?: string; groom?: string } = {}, tier = '', up = false): string[] {
  return h.split('.').flatMap((c) => {
    if (HEED_CODE[c]) return [noAbove(noDownSay(nianSay(HEED_CODE[c])))];
    if (HEED_MORE[c]) return [noAbove(HEED_MORE[c])];
    if (c[0] === 'H') return [swap(c.slice(1), 1)].filter(Boolean);
    for (const [re, f] of HEED_FORM) { const m = re.exec(c), z = m && /^i/.test(c) ? (m[1] === 'b' ? couple.bride : couple.groom) : '子'; if (m && z && ZHI.includes(z)) return [f(m, () => '鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(z)])]; }
    const late = /^J(\d{1,2})(\d{2})$/.exec(c);
    // 第九轮 S2（x5-B3）：凶日交节和分享文字同一轻重（lateSay），不说「几点以后能用」
    if (late) return [/凶/.test(tier) ? `这天北京时间 ${Number(late[1])}:${late[2]} 才交节，交节以前的时辰不推荐，交节以后也只是相对好一点` : `这天交节，只有北京时间 ${Number(late[1])}:${late[2]} 以后能用`];
    // 第九轮 S2（v4-T3）：凶日落地页也带几部书说不宜（B＋说不宜的部数＋说可以的部数）
    const bk = /^B(\d)(\d)$/.exec(c);
    if (bk) return [Number(bk[2]) ? `有 ${bk[1]} 部古书说不宜（${bk[2]} 部说可以）` : `说到的 ${bk[1]} 部古书都说不宜`];
    if (c === 'J') return ['这天交节，前后都没有能用的时辰'];
    if (c === 'ys') return [yearSlow('这一')];
    const more = /^([opq])(\d{1,2})$/.exec(c); // 第十一轮 r12-6：文字里的「另有 N 条」
    if (more) return [`另有 ${more[2]} 条${more[1] === 'o' ? '旧俗讲究' : more[1] === 'p' ? '小提醒' : '小提醒和旧俗讲究'}`];
    const n = /^n(\d)$/.exec(c);
    if (n) return [`有 ${n[1]} 部古书说不宜（说可以的更多）`];
    // fix16 B2-06a（r4·k14）：婚嫁按新人降的等（太岁冲、婚凶年、相害、忌月），落地页没有升降那一句，照短码写出来
    // 末尾带 0 的：这天已是凶、封顶了，这一条实际没再降（noDownFix 同一认法）
    const y = /^([tkh])([bg])(0?)$/.exec(c);
    const yz = y && (y[2] === 'b' ? couple.bride : couple.groom);
    const down = up || (y?.[3] ?? /^f[1-4](0?)$/.exec(c)?.[1]) ? '' : /凶/.test(tier) && c[0] === 'f' ? '，所以不宜' /* 和分享文字升降一句同一个字 */ : '，已降一等';
    if (y && yz && ZHI.includes(yz)) { const who = `${y[2] === 'b' ? '新娘' : '新郎'}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(yz)]}）`; return [y[1] === 't' || y[1] === 'k' ? yearSlow('这一') /* 和分享文字同一句 */ : `这天和${who}生肖相害${down}`]; }
    const fy = /^f([1-4])0?$/.exec(c);
    if (fy) return [`${MONTH_OFF}${down}`]; // 和分享升降一句（hunShort）同一说法：不写对谁不利（r14h-1），落地页另带降没降
    const x = /^x([bg])([xph])$/.exec(c);
    const z = x && (x[1] === 'b' ? couple.bride : couple.groom);
    if (x && z && ZHI.includes(z)) return [`和${x[1] === 'b' ? '新娘' : '新郎'}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[ZHI.indexOf(z)]}）相${Object.keys(XPH_CODE).find((k) => XPH_CODE[k] === x[2])}（只提醒）`];
    return [];
  }).filter((t, i, all) => all.indexOf(t) === i);
}

/** 分享里写明是哪一年（第十轮 p11-10：发出去的话过几个月再看，「今年」不知道是哪年）。shortcut: 立春按 2 月 4 日换年，差一天的年份在 2 月 3、5 日；句子里带「（未年）」的按那个字认，不受影响。 */
export const shareYear = (date: string) => Number(date.slice(0, 4)) - (date.slice(5) < '02-04' ? 1 : 0);
export const sayYear = (t: string, date: string) => t
  .replace(/今年（(.)年）/g, (all, z: string) => { const y = shareYear(date); const hit = [y, y - 1, y + 1].find((n) => '子丑寅卯辰巳午未申酉戌亥'[(((n - 4) % 12) + 12) % 12] === z); return hit ? `${hit}年（${z}年）` : all; })
  .replace(/今年/g, `${shareYear(date)}年`);
/** 屏上说整年的忌（岁破、三煞、年克）：那天算的那一年（立春换年）正是眼下公历这一年的写「今年」，不是的写出哪一年（12 月 30 日看明年三月写「2027年犯三煞」）。只在最后显示时换，认字用的原话不动。 */
export const thatYear = (t: string, date: string, today: string) => (`${shareYear(date)}` === today.slice(0, 4) ? t : sayYear(t, date));
/** 婚凶年、太岁冲新人（只提醒、不改等级）发给两家父母的说法（第十轮 p11-N1、p38-N2）：照实说有这一条，不印「男厄、女产」。分享图、分享文字、落地页、合婚图同一句。 */
export { yearSlow };
/** 婚凶年（与推算「八字合婚」同口径）：女方一个、男方两个（《八字合婚》表一、《剋择讲义》）。 */
const step = (z: string, n: number) => ZHI[(ZHI.indexOf(z) + n) % 12];
export function hunXiongYears(c: Couple): { who: '新娘' | '新郎'; zhi: string; book: string }[] {
  return [
    ...(c.bride ? [{ who: '新娘' as const, zhi: step('卯', 12 - ZHI.indexOf(c.bride)), book: '' }] : []),
    ...(c.groom ? [{ who: '新郎' as const, zhi: step(c.groom, 5), book: '' }, { who: '新郎' as const, zhi: step(c.groom, 7), book: '《剋择讲义》' }] : []),
  ];
}
/** 那天（立春分年）落在新人的婚凶年里：给那一句；不改等级。 */
export const slowSay = (date: string, c?: Couple) => { const y = shareYear(date); const yz = ZHI[(y - 4) % 12], hun = !!c && hunXiongYears(c).some((x) => x.zhi === yz), sui = hun ? '' : c?.groom && step(c.groom, 6) === yz ? '新郎' : c?.bride && step(c.bride, 6) === yz ? '新娘' : ''; /* 太岁冲新人，合婚那边也算宜缓（r12-N8）；写明是这一条，合婚提示里「宜缓」另列的是别的年份（盲审五 w03m-7） */ return hun || sui ? `${yearSlow(y).replace('宜缓', sui ? `宜缓（太岁冲${sui}）` : '宜缓')}${y < Number(date.slice(0, 4)) ? `（立春前还算${y}年）` : '' /* 看的是 1 月，写着上一年（盲审三 t03m-8） */}` : ''; };
export const YEAR_SLOW = /婚凶年|新人宜缓|太岁冲(?:新娘|新郎)|太岁冲\S*(?:女方|男方)/;
/** 冲煞一句（第四轮 E-10：选日子的分享也要写冲哪个属相；E-20：「属猴的亲友当天回避」太硬）。 */
export const SHA: Record<string, string> = { 申: '南', 子: '南', 辰: '南', 寅: '北', 午: '北', 戌: '北', 巳: '东', 酉: '东', 丑: '东', 亥: '西', 卯: '西', 未: '西' };
/** 这天煞在哪一方（日支三合局的对冲方，第五轮 F-34：出行不宜往这边去）。 */
export const shaOf = (ganzhi: string) => SHA[ganzhi[1]] ?? '';
/**
 * 第五轮 E-09、B-04：names＝「我家」里冲到的人（点名，只作提醒）；known＝填了「我家」、家里人都核过没冲到；small＝考试、理发这类个人小事。
 * 后两种只写冲煞；其余写「属×的家人当天留意即可」（D-0022 第 5 点：不再叫人「请择日师再看」）。
 */
export const ZANG_EV = new Set(['anzang', 'pochou', 'gaizang', 'saomu', 'chuling', 'chengfu', 'shoumu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'shengji', 'hulingcuo', 'rulingcuo', 'fuzang']);
export const KID_EV = new Set(['manyue', 'bairi', 'titai', 'duanru', 'zuolan']);
/** 不用家里人出面的事（开业、签约、入职这类，「事业财务」一组）。 */
export const BIZ_EV = new Set(['kaiye', 'qiyue', 'shoucai', 'jiechu', 'shangren', 'xingfan', 'shoufeng', 'shangshu', 'susong', 'kezhang']);
/** 冲到不主事的家人怎么办，按事说（fix16 B1-02：丧事不说「要去的可以另挑」，签约、入职不叫宝宝、配偶「要去的另挑」）。 */
// 婚嫁、订婚：婚期是新人的，家里人（尤其看别人婚期时）不说「另挑」，到场的留意即可（fix16 B1-03）
// 第九轮 S7（n1-T1）：丧事不说两个「即可」；S3（x8-B2）：订婚说「订婚日子」，不说婚期
// 立碑、扫墓、除灵这些没有入殓、下葬，只说当天留意，不叫人回避（盲审七 y11m-3）；给空的调用处不接
export const minorWay = (ev?: string) => (ev && ZANG_EV.has(ev) ? (/^(anzang|fuzang|rulian|chubin)$/.test(ev) ? '入殓、封棺、下葬时回避一下' : ev === 'shigu' ? '起坟、落葬时回避一下' : ev === 'gaizang' ? '要迁坟的，起坟、落葬时回避一下' : '') : ev && BIZ_EV.has(ev) ? '不用出面就不碍事' : ev === 'jiaqu' ? '婚期按新人定，不必为此另挑' : ev === 'dinghun' ? '订婚日子按新人定，不必为此另挑' : '要去的可以另挑');
/** 最吉卡、候选、免费预告里冲到家里另一位（夫妻另一位、办酒的爸妈）的后半句，已说过「只提醒、不降等」（fix16 B1-02 a、c）。 */
// 第九轮 S7（k21-R6、z14-A4）：搬家全家都去、装修动工不是人去，不说「X也要去的，可以另挑」（返回空，调用处不接）
const HOUSE_EV = new Set(['banjia', 'zhuangxiu', 'dongtu', 'xiuzao', 'shangliang', 'anmen', 'anzao', 'xiuchu', 'nibi', 'gaiwu', 'chaiwu', 'pingji', 'zhuqiang']);
export const spouseWay = (n: string, ev?: string) => (ev && KID_EV.has(ev) ? `${n}要${ev === 'manyue' || ev === 'bairi' ? '到场' : '在场'}，介意的可以另挑` : ev && BIZ_EV.has(ev) ? `${n}不用出面就不碍事` : ev && HOUSE_EV.has(ev) ? '' : `${n}也要去的，可以另挑`);
/** 落地页的冲一句（第二次回归 s4 新发现 4：安葬、上梁和分享文字冲煞一句同一说法，见 chongRule）。 */
/** small：考试、理发这类个人小事（同 chongLine small），只说冲谁，不提家人。 */
/**
 * cg：这天正冲的生年干支（日柱天克地冲那一年）。落地页不知道分享人那边冲到谁（名字不进链接），fix16 B2-06d（r3·k9）：
 * 分享文字写「正冲合伙人老王…最要避开」，落地页却只说「家人当天留意即可」——给了 cg 就把哪一年生的是正冲说出来，轻重和分享文字一致。
 */
// 第八轮 S5（w10）：收件人自己填了「我家」的，冲到他家里谁也点名（mine：收件人家里属这个生肖的人）
// 第九轮 S2（w10-B3、x1-B2、x3-B3）：mine 可直接给今日页同一句（common.tsx chongSay），正冲不再说轻成「当天留意即可」
export const snapChongLine = (ev: string, a: string, small = false, cg = '', dayGz = '', mine: string[] | string = []) => snapChong0(ev, a, small, cg, dayGz) + (typeof mine === 'string' ? (mine ? `按你填的「我家」，${mine}。` : '') : mine.length ? `按你填的「我家」，${mine.map((n) => (n === '你' ? '你自己' : n)).join('、')}属${a}，当天留意即可。` : '');
const snapChong0 = (ev: string, a: string, small = false, cg = '', dayGz = '') =>
  cg && !small && ev !== 'anzang' && ev !== 'shangliang' && !(ZANG_EV.has(ev) && !minorWay(ev)) /* 没有要回避的那一刻，正冲不正冲都是当天留意 */ ? `这天冲属${a}的人：${(dayGz ? zhengOf(dayGz) : zhengPair(cg)).map((g) => `${g}年（${gzYears(g)}）`).join('、')}生的是正冲，${ZANG_EV.has(ev) ? minorWay(ev).replace('时回避', '那一刻回避') /* 第八轮第二轮 pick#6（x20-T3）：丧事和详情「孝子当天留意」同一轻重 */ : '古书说最要避开'}；其余属${a}的当天留意即可。` : ev === 'anzang' ? `这天冲属${a}的人：属${a}的子女当天留意即可。` /* 第九轮 S2（w6-B3、x3-B5）：不写「过世的人属×的，安葬降一等」假设句；过世的人真被冲时链接带 wc */ : ev === 'shangliang' ? `这天冲属${a}的人：房主属${a}的不要用这天；属${a}的其他家人当天留意即可。` : small ? `这天冲属${a}的人。` : `这天冲属${a}的人；属${a}的家人当天留意即可。`; // 第三次回归 t2（fx3 照实记录①）：和分享文字冲煞一句、选日子详情同一说法（chongLine）
/** 某个生年干支最近两轮的公历年（立春换年；落地页说正冲用）。第八轮 R12-2：九十岁以上的不列（和今日页冲煞一段同一截断）。 */
const gzYears = (gz: string) => { const i = [...Array(60).keys()].find((k) => '甲乙丙丁戊己庚辛壬癸'[k % 10] + ZHI[k % 12] === gz) ?? 0; const now = new Date().getFullYear(); const y = 1984 + i + (1984 + i > now ? -60 : 0); return `${[y - 60, y].filter((x) => x >= 1901 && now - x + 1 <= 90).join('、')}年`; };
/**
 * 第八轮 R12-1：日柱天克地冲的生年有两个（这天的天干克它、它克这天的天干，和今日页 tkdc、分享图同一份）；
 * 落地页只拿到撕页的「日冲」那一个（这天克它的），另一个天干往后数两位（庚申→壬申）。
 */
const zhengPair = (cg: string) => [cg, '甲乙丙丁戊己庚辛壬癸'[('甲乙丙丁戊己庚辛壬癸'.indexOf(cg[0]) + 2) % 10] + cg[1]];
/** 这天冲的地支（日支对冲），给「我家」比生年用。 */
export const chongZhi = (ganzhi: string) => { const i = ZHI.indexOf(ganzhi[1]); return i < 0 ? '' : ZHI[(i + 6) % 12]; };
/** 喜事（ui/common.tsx XI_SHI 同一组；domain 不引 ui）。 */
export const XI_SHI = new Set(['婚嫁', '订婚定亲', '安床', '宴客开席', '满月酒', '开业开张', '搬家入宅', '求子', '收养入赘', '认亲结拜', '冠笄成人礼']);
/** 宜栏空时也写一句（第四轮 E-15：只写忌，发出去看着都是不好）。 */
// D-0022（H-30）：和今日页通用宜栏空时同一句
export const YI_NONE = '没有特别宜办的大事';
/**
 * 分享末行的钟点说法（fix16 B2-07，r1·x17 多伦多）：收件人多在国内，「当地」不知是哪里——东八区或选了「按北京时间排」写北京时间；
 * 海外写分享人当地，比北京早／晚几小时（按那一天算，夏令时跟着走）。
 */
export function clockSay(date: string, event?: string): string {
  const zone = chosenZone(event); // 已含 D-0024 第 25 点：当前这一套「我家」记的北京时间
  // 2026-12-17 创始人：「比北京晚多少小时不需要，都是当地时间起的」——不写时差；只在选了别处办事地时写哪里的时间
  if (zone && zone !== 'Asia/Shanghai') return `时辰按${cityName(zone)}时间`;
  // 第九轮 S4（x7-B2、x10-T2）：人在海外、按手机所在地排的，也写是哪里的时间（国内的爸妈会按北京时间读）；不写时差（2026-12-17 创始人）
  if (!zone && overseas(Date.parse(`${date.slice(0, 10)}T12:00:00Z`))) { let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* 取不到时区名说「当地」 */ } const n = tz && tz !== 'Asia/Shanghai' ? cityName(tz) : '当地'; return n === '当地' ? '' /* 说不出是哪里的不写（x17：「当地」收件人不知是哪里） */ : `时辰按${n}时间`; }
  return '';
}
/** 选日子那件事的（发出去的字和图、日历备注）：人在海外，事不一定在那边办（r12d-1：人在芝加哥、婚礼在广东，写成了「时辰按芝加哥时间」）；自己选了办事城市的照写那个城市。 */
/** 扫墓、修坟这类多半托国内的人办：写明是按哪边算的，收的人不会照自己那边的 7 点去（盲审七 y18m-2）。 */
export const workClock = (date: string, event = pageEvent()): string => (clockSay(date, event) && !chosenZone(event) ? /^(saomu|gaizang|libei|anzang|chubin|rulian)$/.test(event) && askWhere(event) && hereName() ? `时辰是按${hereName()}时间算的，在国内办要另算` : '时辰按办事当地的钟点' : clockSay(date, event));
/**
 * 发出去的文字、图、日历写了钟点的，都带这一句：是哪边的时间（盲审七 y18m-2、y58m-2）。只此一处，别另写。
 * 国内的也写「时辰按北京时间」，收的人可能在国外；页面上自己看的用 workClock，国内不写。event 给 '' 是今日黄历（不挑事），不给就是页面正看的那件。
 */
export const whoseClock = (date: string, event?: string): string => (event === '' ? clockSay(date, '') : workClock(date, event))
  || (chosenZone(event) || !overseas(Date.parse(`${date.slice(0, 10)}T12:00:00Z`)) ? '时辰按北京时间' : '时辰按发的人当地时间');
/** 写了几点的一句：「挑下午 13–15 点」「挑卯时（5–7 点）」「午宴（11–15 点）」「8:30 走」。 */
const HAS_CLOCK = /\d+–\d+ 点|\d:\d\d 走/;
/** 只给写了钟点的分享标时区。开席有时会写午宴、晚宴的时段，看病听医院安排则不标。 */
export function shareClock(date: string, hours?: string, event?: string): string {
  return hours && (HOURS_LINE.test(hours) || HAS_CLOCK.test(hours)) ? whoseClock(date, event) : '';
}
/** placeLine：按谁、按哪一处算（第四轮 E-04，不带自己起的处所名）；note：分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
/** 选日子分享的选项。jiaWord：「和你家很合」的「你家」（分享人口吻）；chong：冲到谁（chongLine）；fang：出行、婚嫁、开业的喜神财神方位（第五轮 E-38）。 */
/** leaf、needCouple：还没有这件事的结论时（婚嫁没选新人生肖、只看黄历），复制文字带这一天通用的宜忌和一句该做什么（fix15 T13，n4：原来只有日期）。 */
export interface DayShareOpts { /** 考试的日子自己挑的（errand.ts setGo） */ own?: boolean; /** 只是去领证：大利月、公婆父母那几句不说（r14h-1） */ cert?: boolean; /** 只有几点能用、清明（r33-30-1）、接亲几点、备选（N04-13）：图和文字同一份 */ notes?: string[]; /** 照习俗办，不写等级（r33-30-2） */ asIs?: boolean; /** 已经定下的：叫什么（r07-N2：定好的返程不再问「行不行」） */ fixed?: string; /** 有书说忌时，几部说宜、几部说忌照页面的数写 */ books?: string; /** 坏日子的出路：「本月最好的一天是1月23日（周六），上吉」（第十一轮，D-0038 第五节） */ out?: string; previewTier?: string; previewMine?: boolean; /** 家里人的 [称呼, 生年干支]，免费的凶日写冲谁 */ famGz?: [string, string][]; leaf?: Pick<AlmanacLeafData, 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'lunarLabel' | 'tiers'>> | null; needCouple?: boolean; fam?: string; shop?: boolean; ban?: Set<string>; date: string; eventLabel?: string; judged?: AlmanacJudgedData | null; coupleLine?: string; url?: string; hours?: ZiliaoHour[]; win?: string; placeLine?: string; owners?: Record<string, string>; single?: boolean; note?: string; jiaWord?: string; chong?: { names?: string[]; zheng?: string[]; known?: boolean; small?: boolean; parents?: string[] }; fang?: string; ev?: string; shan?: string; grave?: boolean; couple?: { bride?: string; groom?: string }; xph?: string[]; taishen?: string; topSaid?: Set<string>; /** 第九轮 K1：两位的叫法，同选日子页 */ who?: WhoWords }

const ANIMAL = (zhi: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi)];
/** 免费分享（图、文字同一份）末几句：凶的先说冲谁、换到哪天，不问「行不行」；按谁算的照实写，选了两位新人生肖的写两位（N25-1、N25-6）。fam：家里人 [称呼, 生年干支]。 */
export function shareTail(o: { date: string; tier?: string; couple?: { groom?: string; bride?: string }; mine?: boolean; fam?: [string, string][]; out?: string }): { why: string; by: string; end: string } {
  const bad = /凶/.test(o.tier ?? ''), two = ([['新郎', o.couple?.groom], ['新娘', o.couple?.bride]] as const).filter((x): x is readonly ['新郎' | '新娘', string] => !!x[1]);
  const z = CHONG(dayGz(o.date)[1]), who = (o.couple ? two : (o.fam ?? []).map(([n, gz]) => [n, gz[1]] as const)).filter(([, x]) => x === z).map(([n]) => n);
  return {
    why: bad && who.length ? `这天冲${who.join('、')}（属${ANIMAL(z)}）` : '',
    by: two.length ? `按${two.map(([n, x]) => `${n}属${ANIMAL(x)}`).join('、')}算的` : o.mine ? '按我家的情况算的' : '',
    end: !bad ? '你看这天行不行？' : o.out ? `换到${o.out.replace(/^[^，]*?是/, '')}` : '',
  };
}

/** 只复制日签或免费预告时，不依赖会员判语和专项时辰的生成逻辑。 */
export function previewShareText(opts: DayShareOpts): string {
  const { date, eventLabel } = opts, notes = (opts.notes ?? []).map((x) => `${x}。`), hour = notes.find((x) => HAS_CLOCK.test(x));
  if (opts.fixed) return formatShare([`${opts.fixed}：${dateLabel(date)}，已定`, ...notes], opts, hour);
  if (opts.asIs) return formatShare([`${eventLabel}，${dateLabel(date)}`, ...notes], opts, hour);
  const lines: string[] = [];
  // 第八轮 S7①（n1、k1、x8）：分享人自己就是免费用户，不说「按分享方的条件」；按没按「我家」照实说
  // 第九轮 S5（x10-B1）：没有预告等级时，用页面「常看」同一份等级（调用处并进 leaf.tiers），不说「未作专项判断」
  const pt = opts.previewTier || (opts.ev ? opts.leaf?.tiers?.[opts.ev as EventId] : undefined);
  const tail = shareTail({ date, tier: pt, couple: opts.couple, mine: opts.previewMine, fam: opts.famGz, out: opts.out });
  if (eventLabel && pt) lines.push(`${eventLabel}，${dateLabel(date)}：${pt}（${tail.by.replace(/算的$/, '') || '没按个人生肖算'}）`);
  else lines.push(eventLabel ? `${eventLabel}，${dateLabel(date)}（通用宜忌，未作专项判断）` : dateLabel(date));
  lines.push(...notes);
  if (tail.why) lines.push(`${tail.why}。`);
  if (opts.out) lines.push(`${/凶/.test(pt ?? '') ? tail.end : opts.out}。`);
  if (opts.needCouple) lines.push('婚嫁要按新郎、新娘的生肖合看：打开链接，选好双方的生肖再看这一天合不合适');
  if (opts.leaf) {
    // 第九轮 S5（x3-B2、x8-B1）：宜和免费页面同一份——调用处把按我家合看的等级（常看同一份）和这件事的预告等级并进 leaf.tiers，凶的不当宜；赤狗日不列喜事并带那一句
    const tiers = { ...opts.leaf.tiers, ...(opts.ev && opts.previewTier ? { [opts.ev]: opts.previewTier } : {}) } as typeof opts.leaf.tiers;
    const chigou = opts.leaf.lunarLabel === '正月初三';
    const yi = yiTop(goodYi(opts.leaf.yi, tiers).filter((x) => LEAF_EVENT.has(x) && !(chigou && XI_SHI.has(x)))).map(showLabel);
    const ji = opts.leaf.ji.filter((x) => LEAF_EVENT.has(x) && !/求医|考试/.test(x) /* 首页写「看病、考试照常去」，发出去的不列（38d-1） */).map(showLabel);
    const all = opts.leaf.ji.includes('诸事不宜') || !!laoJi(opts.leaf.ji);
    lines.push(`${opts.previewMine ? '这天的宜忌（按我家调过）' : '这天通用的宜忌'}：${all ? '诸事不宜' : yi.length ? `宜${yi.slice(0, 4).join('、')}${yi.length > 4 ? '等' : ''}` : YI_NONE}${ji.length && !all ? `；忌${ji.slice(0, 4).join('、')}${ji.length > 4 ? '等' : ''}` : ''}`);
    if (chigou) lines.push(HEED_CODE.cg);
    // 第十二轮回归 j2-5：免费（没有这件事的结论）也带三娘煞那句，同会员
    const sn = opts.ev ? sanniangSay(opts.leaf.lunarLabel, ruleOf(opts.ev as EventId)) : '';
    if (sn) lines.push(sn);
  }
  if (opts.previewTier && !/凶/.test(opts.previewTier)) lines.push('你看这天行不行？'); // 发给家人是来商量的，不是发通知
  return formatShare(lines, opts, hour);
}

export function formatShare(lines: string[], opts: DayShareOpts, h?: string): string {
  const { date, url } = opts;
  const clock = shareClock(date, h);
  lines.push(`（问卦•黄历；${clock ? `${clock}；` : ''}传统民俗参考）`); // 第四轮 O-10；fix16 B2-07 写明哪里的钟点
  lines.push(url ?? BRAND_URL);
  return follow(lines.map((l) => whoSay(sayLite(l), opts.who)).join('\n')); // 繁体设置下分享文字也是繁体；2026-12-17：复制出去的文字也去内部话（原来「只作提醒，不影响推荐」「降一等」原样发出）
}
