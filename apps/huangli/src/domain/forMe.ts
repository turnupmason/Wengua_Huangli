/**
 * 今天对你（D-0040 第二节第 1 条、第六节）：填了生日的，每天四件小事——和人、办事、花钱、出门，各一个词（顺／照常／缓一缓）加半句话。
 * 只出自《宿曜经》卷上、卷下（docs/knowledge/tianwen/B056-宿曜经.md 五节三九秘宿、四节二十七宿、六节七曜、八节禁闭；
 * 数据 docs/sources/data/B056-tables.json、B056-27xiu.json、B056-qilei.json）。每一条的 q 是原文（简体），tests/round11-forme.test.ts 逐条对回数据。
 * 先看这天落在本人三九的哪一位（只管自己的，27 天一轮）；这一位没说到的事，再看当天值日的宿和星期（七曜）；都没说到老实写「照常」。
 * 再用当天黄历过一遍：黄历说忌的不说顺；黄历说吉、书里说不宜的，照实写「两种说法」。不打分、不排名，不写财运桃花，不用「运」字。
 */
import type { EventId } from './almanacShared';
import { CHONG, dayGz } from './ganzhi';
import { birthGz } from './lichun';
import { nearBest, nearSay, shortDay, yearEnd } from './nearBest';
import { dayFor, lunarOf, personOf, yaoOf } from './suyao';

export type Kind = 'ren' | 'shi' | 'qian' | 'men';
export type Word = '顺' | '照常' | '缓一缓';
export type Tiers = Partial<Record<EventId, string>>;
export const KINDS: Kind[] = ['ren', 'shi', 'qian', 'men'];
export const KIND_NAME: Record<Kind, string> = { ren: '和人', shi: '办事', qian: '花钱', men: '出门' };
/** 黄历这天忌摆酒、签约开业的，这里只指平常的事，名字就这么写。 */
const SMALL_NAME: Record<Kind, string> = { ren: '平常见面', shi: '日常办事', qian: '日常花钱', men: '出门' };
/** 要向黄历要等级的几件事（services/forMe.ts 一次取齐，不超过接口的 16 件）。 */
export const FOR_ME_EVENTS: EventId[] = ['yanke', 'qiyue', 'kaiye', 'banjia', 'chuxing', 'titou', 'ruxue', 'shangshu', 'shoucai', 'maifang', 'caiyi', 'dinghun'];

/** 一句；带事项的，黄历这天忌那件事就不用这句。大：大事另挑的日子不说「长久」「开头」；远：这天出远门是吉的才叫人走远（N09-3、10-F）。 */
type S = string | [string, EventId | '大' | '远'];
type Vol = '卷上' | '卷下';
/** but：同一天卷下另有一句限制的原文（女、娄、鬼、轸不往某方走）。 */
export interface Say { w: 1 | -1 | 0; vol: Vol; q: string; s: S[]; but?: string }
const yi = (vol: Vol, q: string, ...s: S[]): Say => ({ w: 1, vol, q, s });
const ji = (vol: Vol, q: string, ...s: S[]): Say => ({ w: -1, vol, q, s });
const both = (vol: Vol, q: string, ...s: S[]): Say => ({ w: 0, vol, q, s });
type Row = Partial<Record<Kind, Say>>;

const BUYI = '不宜远行、出入迁移、买卖';
/** 三九各位。荣衰安危成坏友亲 27 天里各来三回（一九、二九、三九），三句轮着说。 */
export const POS_SAY: Record<string, Row> = {
  命: { shi: ji('卷上', '不宜举动百事', '大事不赶今天，手头的照做'), qian: ji('卷上', '不宜举动百事', '大件先放进购物车'), men: ji('卷下', '不得进路', '不赶远路，附近走走') },
  胎: { shi: ji('卷上', '不宜举动百事', '不开新摊子，收收尾就好'), qian: ji('卷上', '不宜举动百事', '只买日常要用的'), men: ji('卷下', '不得进路', '远门挪一挪，上下班照常') },
  业: { shi: both('卷上', '所作皆吉祥', '两种说法：上卷说样样顺，下卷说难办成') },
  荣: {
    ren: yi('卷下', '见大人', '见长辈、见领导都合适', '平时难约的人，今天去见', '想请教谁，今天开口'),
    shi: yi('卷下', '上书进献', ['该交的材料，今天交', 'shangshu'], '找领导谈事，今天开口', '该汇报的，今天汇报'),
    qian: yi('卷下', '兴营买卖、裁著新衣', '想买的，今天买合适', ['添件新衣服正好', 'caiyi'], ['谈价钱的事，今天谈', 'qiyue']),
  },
  衰: {
    shi: ji('卷下', '唯宜解除诸恶、疗病', '慢半拍，先把身体顾好', '要紧的事隔天办，今天歇歇', '不抢进度，早点收工'),
    qian: ji('卷上', BUYI, '大件再想一晚', '先比比价，不急着付钱', '只买要用的'),
    men: ji('卷上', BUYI, '远路改天，近处照常', '不往远处跑，早点回家', '周边转转就好，不跑长途'),
  },
  安: {
    shi: yi('卷上', '修园宅卧具', '收拾屋子、换换床单正好', '家里拖着的小活，今天做', '把住的地方弄舒服点'),
    men: yi('卷上', '移动远行', ['出远门、回老家都合适', '远'], ['跑一趟外地，今天动身', '远'], ['看亲戚、走远路，今天去', '远']),
  },
  危: {
    ren: yi('卷上', '结交婚姻、欢会宴聚吉', ['约人吃顿饭正好', 'yanke'], ['凑个局，聚一聚', 'yanke'], '新认识的人，多聊两句', '见个面、喝杯茶正好'),
    qian: ji('卷上', BUYI, '看中的先收藏，改天买', '大额的缓一天再付', '今天只逛不买'),
    men: ji('卷上', BUYI, '远路改天，约在近处见', '不奔波，近处走走', '长途挪一挪，短途照常'),
  },
  成: { shi: yi('卷上', '修学问道', '看书、听课，今天正好', ['想学的，今天开个头', 'ruxue'], '想学的小本事，今天练练', '想弄懂的事，今天去问') },
  坏: {
    ren: ji('卷下', '余并不堪', '要紧的话，隔天再说', '先听着，别急着表态', '少聚一场，早点回家'),
    shi: ji('卷下', '余并不堪', '只做手头的，新事隔天开', '急事也慢慢来', '先不拍板，隔天再定'),
    qian: ji('卷上', BUYI, '付钱之前多看一遍', '大单子隔天再下', '不急用的先不买'),
    men: ji('卷上', BUYI, '没急事不跑远路', '远门缓一天，近处照常', '不赶长途，早去早回'),
  },
  友: { ren: yi('卷上', '结交朋友大吉', '约老朋友，今天正好', '约朋友出来坐坐', '有阵子没聊的，发个消息') },
  亲: { ren: yi('卷下', '定婚姻、欢宴聚会吉', ['约会、见家长都合适', 'dinghun'], '想见的人，今天去见', ['叫上朋友热闹一下', 'yanke'], '和家里人好好说说话') },
};
/** 值日宿（27 天一轮，人人一样）。安重四宿（毕翼斗壁）忌远行见 B056-qilei.json；女、娄、鬼、轸不往某方走见 tables.json 禁闭。 */
export const XIU_SAY: Record<string, Row> = {
  角: { shi: yi('卷下', '歌舞咏唱伎艺', '唱歌、练琴、跳舞正好'), qian: yi('卷下', '取杂色衣', ['挑件花衣服正好', 'caiyi']), men: yi('卷下', '进路', '出去转转正好') },
  亢: { ren: yi('卷上', '结交', '认识新朋友，今天合适'), shi: yi('卷上', '教击鼓', '学学乐器、练练鼓'), men: ji('卷下', '自行动', '少跑一趟，近处就好') },
  氐: { shi: ji('卷下', '诸有大为作事', '大动作先放放，小事照做'), men: ji('卷上', '起动房舍车马之事', '车少动，近处走走') },
  房: { ren: yi('卷下', '结朋友', '约朋友、说喜事都合适'), shi: yi('卷下', '学艺', '想学的手艺，今天试试') },
  心: { shi: both('卷上', '严服升位', '两种说法：上卷宜见领导，下卷说先别忙'), qian: ji('卷上', '出财', '往外掏的钱，缓一天') },
  尾: { shi: yi('卷上', '种树', '给家里添盆绿植') },
  箕: { shi: yi('卷上', '修园圃', '打理花草、收拾阳台') },
  斗: { shi: yi('卷上', '安久之事', ['长久打算的事，今天开头', '大'], '往后的打算，先写下来'), qian: yi('卷上', '著新衣', ['换身新衣服正好', 'caiyi']), men: ji('卷上', '远行', '远门改天，近处逛逛') },
  女: { ren: yi('卷下', '供养尊者诸天父母贵胜', '陪爸妈说说话'), shi: yi('卷上', '学伎能', '学样新本事，今天开头'), men: both('卷下', '不得向东行', '往东改天，别的方向照常') },
  虚: { shi: yi('卷上', '学问', '查资料、看书正好'), qian: yi('卷下', '作商业', ['做买卖、谈价钱正好', 'qiyue']) },
  危: { qian: ji('卷下', '出财', ['收钱可以，往外花缓一缓', 'shoucai'], '往外掏的钱，缓一天'), men: yi('卷上', '商人出行', ['出差、跑业务正好', '远'], '见客户、跑腿正好') },
  室: { shi: ji('卷下', '诸事并不宜作', '只做手头的，别开新头') },
  壁: { ren: yi('卷下', '嫁娶婚姻喜善事', '家里的喜事，今天说'), qian: yi('卷下', '取衣取财', ['看中的衣服，今天买', 'caiyi']), men: ji('卷上', '南行', '往南的路改天，近处照常') },
  奎: { shi: yi('卷上', '造仓库', '收纳、理储物间正好'), qian: yi('卷下', '取珍宝', '想买件好的，今天去挑'), men: yi('卷上', '出行', ['想去哪，今天动身', '远'], '想逛哪，今天去') },
  娄: { shi: yi('卷上', '急速之事', '赶着要的事，今天办'), qian: yi('卷下', '出卖', ['闲置的东西，今天挂出去', 'shoucai']), men: both('卷下', '不得向南行', '往南改天，别的方向照常') },
  胃: { shi: yi('卷上', '公事', '跑窗口办证，今天去') },
  昴: { shi: yi('卷上', '火作煎煮', '下厨做顿热乎的'), qian: yi('卷下', '卖物', ['旧东西，今天拿去卖', 'shoucai']), men: ji('卷下', '远行道路', '远路改天，家附近转转') },
  毕: { shi: yi('卷上', '诸安久之事', ['要长久做的事，今天起头', '大'], '想长久做的，先列个单子'), qian: ji('卷上', '放债', '别往外借钱，大件也缓缓'), men: ji('卷上', '远行', '远路缓一天，近处照常') },
  觜: { ren: yi('卷下', '作喜乐', '找朋友乐一乐'), shi: yi('卷上', '床帐家具', '布置房间、装家具正好') },
  井: { ren: yi('卷上', '惠施贫穷', '能帮谁，今天帮一把'), shi: yi('卷上', '凡有所作必得成就', '一直想做的小事，今天动手'), qian: yi('卷上', '纳财', ['该收的钱，今天去要', 'shoucai']) },
  鬼: { shi: yi('卷上', '作百事', '攒着的小事，今天一起办'), men: { ...yi('卷下', '远行进路', '出门合适，只是别往西'), but: '不得向西行' } },
  柳: { shi: yi('卷上', '刚猛断决', ['拖着没定的，今天拍板', '大'], '拖着的小事，今天定下来') },
  星: { shi: yi('卷上', '修宅舍', '家里坏了的，今天修一修') },
  张: { ren: yi('卷上', '喜庆事', '有喜事，今天告诉大家'), qian: yi('卷上', '作新衣', ['做件新衣服正好', 'caiyi']) },
  翼: { shi: yi('卷上', '所作皆吉', '想做的小事，今天开个头'), qian: yi('卷下', '商业', ['做买卖、谈价钱正好', 'qiyue']), men: ji('卷上', '远行', '不跑长途，附近走走') },
  轸: { shi: yi('卷上', '学艺业', '练手艺、学东西正好'), men: { ...yi('卷上', '远行外国', ['出远门合适，只是别往北', '远'], '出门合适，只是别往北'), but: '不得向北行' } },
};
/** 七曜，就是星期（0＝星期日，日曜）。每周一回，三句隔周换着说。 */
export const YAO_SAY: Row[] = [
  { ren: yi('卷下', '见大人', '去看看长辈', '陪老人吃顿饭', '给老师、长辈打个电话'), shi: yi('卷上', '入学', '看看书、学点东西', '想学的，先翻一翻', '找个视频，学点新的'), men: yi('卷上', '远行', '出去走走正好', ['去远一点的地方逛逛', '远'], '看亲戚，今天跑一趟') },
  { ren: ji('卷上', '结交', '新朋友不急着深交', '少应酬，一个人也好', '认识新人的局改天'), shi: yi('卷上', '造家具', '收拾房间、装家具', '修修桌椅柜子', '家里的小活，今天做'), qian: yi('卷上', '买卖财物', '家里缺的，今天补齐', '要买的，今天买', '换季的东西，今天添') },
  { ren: ji('卷下', '结交', '生人不急着熟', '新朋友改天再约', '不凑热闹，回家歇着'), shi: yi('卷上', '种莳', '浇浇花、种点东西', '给绿植换个盆', '种点花草'), qian: ji('卷上', '出财', '大额的钱别急着付', '先不往外掏钱', '账单看清再付') },
  { shi: yi('卷上', '学工巧伎能', '练练手、学门手艺', '不会的，今天搞明白', ['上课、培训正好', 'ruxue']), qian: yi('卷下', '收债', ['该报销的，今天报', 'shoucai'], ['该要的钱，今天开口', 'shoucai'], ['和人把账算清', 'shoucai']), men: yi('卷上', '出行', '出趟门正好', '外出跑腿，今天去', '想去的地方，今天去') },
  { ren: yi('卷上', '结交', '约人见面正好', '认识新朋友，今天合适', '想熟起来的人，多走动'), shi: yi('卷上', '求善知识', '请教懂行的人', '拜访前辈，今天去', '看书、听课正好'), qian: yi('卷上', '著新衣', ['添件新衣服', 'caiyi'], ['换身新衣服', 'caiyi'], ['新衣服，今天去试', 'caiyi']) },
  { ren: yi('卷下', '结交友会朋流', '下班见个朋友', ['约朋友聚一聚', 'yanke'], '老同学、老同事约一约'), shi: yi('卷上', '见大人官长', '找领导谈事正好', '要人点头的，今天去找', '见客户、见上级'), qian: yi('卷下', '著新衣冠带', ['买身新衣服', 'caiyi'], ['挑顶帽子、配条腰带', 'caiyi'], ['添件新外套', 'caiyi']) },
  { ren: ji('卷下', '作喜乐', '不凑热闹，安静待着', '小聚就好，不闹太晚', '一个人也自在'), shi: yi('卷上', '修园圃', '打理花草、收拾院子', '阳台、院子理一理', '花花草草，今天收拾'), qian: yi('卷上', '买卖田地弓马', ['看房、看车正好', 'maifang'], ['大件先去看看', 'qiyue'], ['车和房，今天去问问', 'maifang']), men: ji('卷上', '出行', '远门改天，市里玩照常', '不赶远路，附近逛逛', '周边走走就好') },
];

/** 句子都带着事项、黄历又全忌的，用这几句平常的。 */
const SMALL: Record<Kind, string[]> = {
  ren: ['见个面、聊聊天正好', '打个电话，说说话'], shi: ['手边的小事，今天做', '平常的事，今天理一理'],
  qian: ['日常要添的，今天买', '小东西，今天买合适', '家里缺的，今天补上'], men: ['出去走走正好', '出门办点事正好', '附近逛逛正好'],
};
/** 书里没说到的，照实说没说到。 */
const NONE: Record<Kind, string[]> = {
  ren: ['书里没说到，该见谁见谁', '书里没说到，平常来往', '书里没说到，有约就去'], shi: ['书里没说到，照计划做', '书里没说到，按自己的步子来'],
  qian: ['书里没说到，日常开销照旧', '书里没说到，该花就花', '书里没说到，按平时的来'], men: ['书里没说到，想出门就出门', '书里没说到，平常怎么走就怎么走', '书里没说到，上下班照旧'],
};
/** 出门：黄历这天忌出远门，书里宜走动的（前一组）、没说到的（后一组）。 */
const MEN_OFF: [string[], string[]] = [
  ['附近走走正好，远门改天', '出去透透气，别跑太远', '市里逛逛正好，长途改天', '就近转转，远路缓一缓'],
  ['上下班照常，远门改天', '近处随便走，远路缓缓', '附近办事照常，长途挪挪', '买菜遛弯照常，远门另挑', '市里走动照常，别跑太远'],
];
/** 书里说缓、黄历出远门是「平」（可以办，不好不坏）：和常看说的一样，定了的照去（L06-B）。 */
const MEN_FLAT = ['远路定了的照去，没定的缓缓', '远门定好的照走，不急的改天', '近处照常，远门定了的照去'];
/** 黄历这天诸事不宜，书里却说宜的：不说顺，只说平常过。 */
const QUIET: Record<Kind, string[]> = {
  ren: ['和家里人说说话', '打个电话，聊几句', '小聚照常，不摆场面'], shi: ['手头的小事照做', '理理桌面，收收尾', '照平常做，不起新头'],
  qian: ['日常要用的照买', '买菜添日用照常', '小东西照买，大件改天'], men: ['上下班照常', '附近走走照常'],
};
/** 书里说不宜，黄历说吉。 */
const SPLIT: Record<Kind, string[]> = {
  ren: ['两种说法：黄历宜请客，《宿曜经》说少应酬', '两种说法：黄历宜聚，《宿曜经》说改天'],
  shi: ['两种说法：黄历宜办事，《宿曜经》说缓一天'],
  qian: ['两种说法：黄历宜成交，《宿曜经》说缓一天'],
  men: ['两种说法：黄历宜远行，《宿曜经》说改天', '两种说法：黄历说能走远，《宿曜经》说缓一天'],
};
/** 每件事拿黄历哪一件来对。 */
const EV: Record<Kind, EventId> = { ren: 'yanke', shi: 'qiyue', qian: 'qiyue', men: 'chuxing' };
const EV_SAY: Record<Kind, string> = { ren: '摆酒请客', shi: '签约', qian: '签约成交', men: '出远门' };
/** 书里没说到，黄历说吉。 */
const LEAF_YI: Record<Kind, string[]> = {
  ren: ['黄历说今天宜请客，想聚就聚', '黄历说今天宜聚，叫上几个人'], shi: ['黄历说今天宜签约，书里没说到'],
  qian: ['黄历说今天宜成交，书里没说到'], men: ['黄历说今天宜出远门', '黄历说今天宜远行，想走就走', '黄历说今天能走远，去吧'],
};
/** 黄历这天大事不宜（有一件不宜就算）：办事只指平常的事。 */
const BIG: [EventId, string][] = [['qiyue', '签约'], ['kaiye', '开业'], ['banjia', '搬家']];

const bad = (t: Tiers, e: EventId) => /凶/.test(t[e] ?? '');
/** 黄历这天是不是诸事不宜：这 12 件里 10 件以上大凶（2026-12 起 900 天，写「诸事不宜」的 119 天全在内）。和今日页「大事小事都别专门挑」不打架。 */
const shut = (t: Tiers) => FOR_ME_EVENTS.filter((e) => t[e] === '大凶').length >= 10;
const good = (t: Tiers, e: EventId) => /吉/.test(t[e] ?? '');
const at = <T,>(xs: T[], i: number) => xs[((i % xs.length) + xs.length) % xs.length];
/** 黄历不忌的几句里轮第 i 句。 */
function choose(k: Kind, s: S[], i: number, t: Tiers): string {
  const ok = s.filter((x) => typeof x === 'string' || (x[1] === '远' ? good(t, 'chuxing') : x[1] === '大' ? BIG.some(([e]) => good(t, e)) && !BIG.some(([e]) => bad(t, e)) : !bad(t, x[1]))).map((x) => (typeof x === 'string' ? x : x[0]));
  return at(ok.length ? ok : SMALL[k], i);
}

export interface Item {
  kind: Kind; name: string; word: Word; say: string;
  /** 点开看：哪部书、哪一卷、哪句原文；黄历压下来的也写明。 */
  why: string;
  /** 往后几天里可以挑它：这天写「顺」，或黄历说宜、书里不反对。 */
  open: boolean;
}
export interface ForMe { date: string; birth: string; xiu: string; pos: string; items: Item[]; tiers: Tiers; /** 这天冲本人属相：不叫人挑这天（r14-E） */ chong: boolean }
const WEEK = '日一二三四五六';

/** 家里的情况：只换那半句，词和出处不动（D-0042 第二节第 3 条；domain/homeSay.ts 同一套口径）。 */
export interface Now { /** 怀着孩子 */ preg?: boolean; /** 孩子没满月 */ yue?: boolean; /** 定了开业还没到 */ open?: boolean; /** 成了家 */ wed?: boolean }
/** 没满月：在家带孩子、坐月子能照做的。每件三组：顺、照常、缓一缓。 */
const YUE_SAY: Record<Kind, [string[], string[], string[]]> = {
  ren: [['想聊聊的，打个电话', '和家里人说说话'], ['来看宝宝的，坐坐就好', '家里人搭把手就好'], ['客人先不请，清静几天', '想来看的，约满月后']],
  shi: [['宝宝的证件，问问要啥', '要办的列单子，交家里人'], ['手边的小事，慢慢来', '能交给家里人的就交'], ['事情先放放，歇着要紧', '不赶事，多睡一会儿']],
  qian: [['尿布奶粉，今天补齐', '宝宝缺的，今天买'], ['宝宝要用的照买', '日常开销照旧'], ['大件先收藏，满月再看', '不急用的先不买']],
  men: [['要跑的，让家里人去', '有事出门，早去早回'], ['没事在家陪宝宝', '在家待着就好'], ['不急着出门，陪陪宝宝', '在家歇着，不往外跑']],
};
/** 要开店的：办事、花钱往店里说。 */
const OPEN_SAY: Partial<Record<Kind, [string[], string[], string[]]>> = {
  shi: [['开店要办的，今天去跑', '证照、进货，今天去问'], ['照开店的单子做', '店里的事，一件件来'], ['店里拍板的事，隔天定', '店里的事，今天先想想']],
  qian: [['店里要添的，今天买', '进货的价，今天去谈'], ['开店的账，记一笔', '店里日用的照买'], ['店里大件，比比再买', '定金先不急着付']],
};
/** 怀着孩子不说的：修搬、打鼓跳舞、往远处跑（撕页写着胎神在哪、别搬别钉）。 */
const HEAVY = /修|装家具|搬|柜|储物|仓|床铺|跳舞|鼓|走远路|跑一趟外地|出差|换个盆/;
function byHome(k: Kind, w: number, say: string, no: number, h: Now): string {
  if (say.startsWith('两')) return say;
  const own = h.yue ? YUE_SAY[k] : h.open ? OPEN_SAY[k] : undefined;
  if (own) return at(own[w > 0 ? 0 : w < 0 ? 2 : 1], no);
  if (h.preg && HEAVY.test(say)) return at(k === 'men' ? ['出去走走正好', '附近转转就好'] : SMALL[k], no);
  if (h.wed && /约会|见家长/.test(say)) return '和家里人好好说说话';
  return say;
}

/** birth 公历生日，date 看哪天，t 这天黄历几件事的等级（和选日子同一个判定），h 家里的情况。生日在这天之后给 null。 */
export function forMe(birth: string, date: string, t: Tiers, h: Now = {}): ForMe | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth > date) return null;
  const me = personOf(birth);
  const d = dayFor(me.xiu, date);
  const no = Math.round(Date.parse(date) / 864e5);
  const turn = Math.floor(d.pos.k / 9) + lunarOf(date).m /* 月底和初一常是同一宿，跟着月份换一句 */, wk = Math.floor((no + 4) / 7);
  const ye = d.pos.name === '业'; // 两卷对「所有的事」说法相反：别的事也不说顺、不说缓
  const items = KINDS.map((k): Item => {
    const own = POS_SAY[d.pos.name][k];
    const x = own ? undefined : XIU_SAY[d.xiu]?.[k], y = own ? undefined : YAO_SAY[d.week][k];
    const src: [Say, string][] = own ? [[own, `今天落在你的「${d.pos.name}」位`]] : [...(x ? [[x, `今天是${d.xiu}宿当值`] as [Say, string]] : []), ...(y ? [[y, `星期${WEEK[d.week]}是${yaoOf(d.week)}`] as [Say, string]] : [])];
    const clash = !!x && !!y && x.w * y.w < 0;
    const lead = clash ? undefined : (src.find(([z]) => z.w) ?? src[0])?.[0];
    let w = lead && !ye ? lead.w : 0;
    let say = clash ? `两种说法：看星宿${x!.w > 0 ? '合适' : '缓一天'}，看星期${y!.w > 0 ? '合适' : '缓一天'}` : lead && (!ye || own) ? choose(k, lead.s, own ? turn : wk, t) : at(NONE[k], no);
    let why = src.map(([z, where]) => `${where}，《宿曜经》${z.vol}${own ? '说' : z.w > 0 ? '说宜' : z.w < 0 ? '说忌' : '说'}「${z.q}」${z.but ? `，卷下又说「${z.but}」` : ''}`).join('；') || '《宿曜经》卷上、卷下今天都没说到这件事';
    if (ye) {
      if (!own) say = at(YE[k], no);
      why = '今天落在你的「业」位，《宿曜经》卷上说「所作皆吉祥」，卷下说「所作善恶亦不成就」，两卷相反，不偏哪一边';
    } else if (d.xiu === '心' && k === 'shi' && !own) why = `今天是心宿当值，《宿曜经》卷上说宜「严服升位」，卷下说忌「营功德以外诸事」`;
    const off = bad(t, EV[k]), ok = good(t, EV[k]);
    const leafYes = ok && !clash && !ye && w >= 0 && !shut(t);
    if (!src.length && ok && !ye) { say = at(LEAF_YI[k], no); why += `；黄历这天${EV_SAY[k]}是${t[EV[k]]}`; }
    if (k === 'men' && off && w >= 0 && !clash) {
      if (lead?.w !== 0) say = at(MEN_OFF[w > 0 ? 0 : 1], no); // 「往南的路改天」这类留着，话里已说清
      w = 0;
      why += '；黄历这天忌出远门';
    } else if (w < 0 && ok) {
      w = 0;
      say = at(SPLIT[k], no);
      why += `；黄历这天${EV_SAY[k]}是${t[EV[k]]}`;
    } else if (k === 'men' && w < 0 && t.chuxing === '平') {
      say = at(MEN_FLAT, no);
      why += '；黄历这天出远门是「平」，不好不坏';
    }
    if (w > 0 && shut(t)) {
      w = 0;
      say = at(QUIET[k], no);
      why += '；黄历这天诸事不宜，只说照常';
    }
    const big = BIG.filter(([e]) => bad(t, e)).map(([, n]) => n).join('、');
    const small = k === 'shi' ? !!big : k !== 'men' && w > 0 && off;
    if (small) why += `；黄历这天忌${k === 'ren' ? '摆酒请客' : k === 'qian' ? '签约成交' : big}，这里只说平常的事`;
    return { kind: k, name: small ? SMALL_NAME[k] : KIND_NAME[k], word: w > 0 ? '顺' : w < 0 ? '缓一缓' : '照常', say: byHome(k, w, say, no, h), why: `${why}。`, open: w > 0 || leafYes };
  });
  return { date, birth, xiu: me.xiu, pos: d.pos.name, items, tiers: t, chong: CHONG(dayGz(date)[1]) === birthGz(birth)?.[1] };
}
/** 「业」位：两卷相反，照常过。 */
const YE: Record<Kind, string[]> = {
  ren: ['两卷说法相反，照平常来往'], shi: ['两卷说法相反，照计划做'], qian: ['两卷说法相反，日常开销照旧'], men: ['两卷说法相反，平常出门照旧'],
};

/** 几部书说法相反的，照平常过。 */
export const SPLIT_SAY = '照常过就好';
/** 首屏小格里的短句，最多 11 个字；整句和原文点开看。 */
export function shortSay(s: string): string {
  if (s.startsWith('两种说法')) return SPLIT_SAY; // D-0042（L02-10、r14-7、L03-9）：先给能照做的一句，两种说法点开看
  const t = s.replace(/^(书里没说到|两卷说法相反)，/, '');
  return t.length <= 11 ? t : t.split('，')[0];
}
/** 今天的句子换到别的日子上说：明天、这天。 */
export const sayOn = (s: string, day: string) => (day === '今天' ? s : s.replace(/今天/g, day));
const SHORT: Record<Kind, string> = { ren: '见面', shi: '办事', qian: '花钱', men: '出门' };
/** 四件里三件以上缓一缓：黄历说吉利，首句也说自己慢半拍（N08-2）。 */
export const mostSlow = (f: ForMe) => f.items.filter((x) => x.word === '缓一缓').length >= 3;
/** 哪几件是这个词：「和人、办事」；只指平常事的写「平常见面、办事」。 */
const namesOf = (f: ForMe, w: Word) => {
  const xs = f.items.filter((x) => x.word === w);
  const small = w === '顺' && xs.some((x) => x.name !== KIND_NAME[x.kind]);
  return (small ? '平常' : '') + xs.map((x) => (small ? SHORT : KIND_NAME)[x.kind]).join('、');
};
export const allSlow = (f: ForMe) => f.items.every((x) => x.word === '缓一缓');
export const slowSay = (f: ForMe) => at(['只做手头的事，上班、买菜照常', '日子照平常过，要紧的隔天再办'], Number(f.date.slice(8)));
/** 只说词：「平常见面、办事顺，出门缓一缓」；照常的不说，都照常写「照平常过」。 */
export function wordsLine(f: ForMe): string {
  if (allSlow(f)) return slowSay(f);
  const a = namesOf(f, '顺'), b = namesOf(f, '缓一缓');
  return [a && `${a}顺`, b && `${b}缓一缓`].filter(Boolean).join('，') || '照平常过';
}
/**
 * 一句话：首页、分享图、小组件引用的都是这一句（day：今天、明天、12月24日）。
 * 四件全是「缓一缓」的，写上班、买菜照常，不光说缓。
 */
export function forMeLine(f: ForMe, day = '今天'): string {
  if (allSlow(f)) return `${day}${slowSay(f)}。`;
  const a = namesOf(f, '顺'), b = namesOf(f, '缓一缓');
  const top = f.items.find((x) => x.word === (a ? '顺' : b ? '缓一缓' : '照常') && !x.say.startsWith('两')) ?? f.items[0];
  const say = sayOn(top.say, day);
  return a ? `${day}${a}顺：${say}${b ? `；${b}缓一缓` : ''}。` : b ? `${day}${b}缓一缓：${say}。` : `${day}照平常过：${say}。`;
}

/** 发出去的「今天对我」那张图上的字（N11-6）：只带属相，不带生日。 */
export const forMeCard = (f: ForMe, day = '今天') => ({ tool: `${day}对我`, big: wordsLine(f), sub: `${Number(f.date.slice(0, 4))}年${Number(f.date.slice(5, 7))}月${Number(f.date.slice(8))}日，我属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(birthGz(f.birth)![1])]}`, lines: f.items.map((x) => `${x.name}${x.word}：${sayOn(shortSay(x.say), day)}`), file: `${f.date}-${day}对我` });
/** 往后几天里最顺的一天：顺的件数最多，一样多的看缓的少，再看早。一件顺都没有给 undefined（L02-2、L04-4）。 */
export function bestDay(days: ForMe[]): ForMe | undefined {
  const n = (f: ForMe, w: Word) => f.items.filter((x) => x.word === w).length;
  return days.filter((f) => n(f, '顺') && !f.chong).sort((a, b) => n(b, '顺') - n(a, '顺') || n(a, '缓一缓') - n(b, '缓一缓') || (a.date < b.date ? -1 : 1))[0];
}
/** 「周五（12月25日）见面、办事顺」。 */
export const bestSay = (f: ForMe, today: string) => `${weekday(f.date, today)}（${Number(f.date.slice(5, 7))}月${Number(f.date.slice(8))}日），${namesOf(f, '顺').replace(/^(平常|日常)/, '')}顺`;

export interface Pick { name: string; date: string; /** 还有更好的一天（nearBest.ts） */ best?: string }
/** 理发：《宿曜经》这几位不宜剃头，冲他属相那天也不挑。黄历说可以剪也不推这天，几页都问这一处（domain/nearBest.ts 的 slow）。 */
export const cutSlow = (birth: string, d: string) => /^\d{4}-\d{2}-\d{2}$/.test(birth) && ('衰危坏命胎'.includes(dayFor(personOf(birth).xiu, d).pos.name) || CHONG(dayGz(d)[1]) === birthGz(birth)?.[1]);
/** 「往后几天」和「这一周」同一处挑（D-0043）：哪几天合适，近的在前。 */
export const openDays = (days: ForMe[], k: Kind) => days.filter((x) => !x.chong && x.items.find((i) => i.kind === k)!.open).map((x) => x.date);
export const hairDays = (days: ForMe[]) => days.filter((x) => !x.chong && !yearEnd('titou', x.date) && good(x.tiers, 'titou')).map((x) => x.date);
/** 往后几天里，约人、买东西、出门各找最近合适的一天，和那天四件的词一致；理发最近一天、更好的一天和常看同一处算（nearBest.ts，L02-D）。没有就不说。 */
export function weekPicks(days: ForMe[]): Pick[] {
  const near = (name: string, k: Kind) => openDays(days, k).slice(0, 1).map((date) => ({ name, date }));
  const hair = nearBest(days.filter((x) => !x.chong && !yearEnd('titou', x.date)).map((x) => ({ d: x.date, tier: x.tiers.titou, slow: cutSlow(x.birth, x.date) })));
  return [...near('约人', 'ren'), ...near('买东西', 'qian'), ...near('出门', 'men'), ...(hair ? [{ name: '理发', date: hair.d, ...(hair.best ? { best: hair.best.d } : {}) }] : [])];
}
/** 「周五」「下周二」；明天写「明天」。一周从星期一起。 */
export function weekday(date: string, today: string): string {
  const n = Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
  const mon = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return n === 1 ? '明天' : `${mon + n > 6 ? '下' : ''}周${WEEK[new Date(`${date}T00:00:00Z`).getUTCDay()]}`;
}
/** 「约人挑周五，出门挑周六，理发挑下周一」；一样都没有给空。同一天的并着说；有更好的一天的单说，日子写法和常看一样。 */
export function weekLine(picks: Pick[], today: string): string {
  const by = new Map<string, string[]>();
  for (const p of picks) if (!p.best) by.set(p.date, [...(by.get(p.date) ?? []), p.name]);
  return [...[...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, n]) => `${n.join('、')}挑${weekday(d, today)}`), ...picks.filter((p) => p.best).map((p) => `${p.name}${nearSay({ d: p.date, t: '', best: { d: p.best!, t: '' } }, (x) => shortDay(x, today))}`)].join('，');
}
