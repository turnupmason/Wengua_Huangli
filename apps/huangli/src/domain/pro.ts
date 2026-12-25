/**
 * 职业择日：委托、比较、定稿与重印（2026-12-06 首版，婚嫁先行，入宅复核通用流程）。
 *
 * - 一份委托选一种日课（婚嫁／入宅／造葬／开业），可选其中一项或多项用事，各自在日期范围内得到候选，各自定日（允许异日）。
 * - 只有现行规则集里有条文的用事才给候选；没有可核条文的标「待考证」，师傅可以自定日期，
 *   但必须写明署名意见，日课表上注明「师傅自定」。（纳采 2026-12-06 起接「订婚定亲」，用《玉匣记》纳婿定亲吉日，不再待考证。）
 *   有条文的用事，师傅也可以定候选以外的任意日子（第三轮 G-01）：照样看判语，同样须写意见、标「师傅自定」。
 * - 时辰：可点推荐时辰带入，也可师傅手填（可留空）；记下是推荐的还是手填的（旧数据按手填）。空着的客户单印「另定」、核对单印「师傅另定」。
 * - 定稿是快照：记下各用事、日期、时辰、时间基准、规则集版本与师傅意见，以及定稿时的判语。
 *   规则以后更新，重印旧单仍按快照（不重新推算）。
 * 数据只存在本机（localStorage），不上传；示例与测试只用虚构资料。
 */
import { jieClock, jieHm } from './jiaojie';
import { NOON_NOTE, noonNote, bestHours, hourTag, isNightHour, orderHours, zhiRange } from './hourSay';
import { LunarMonth, Solar } from 'lunar-javascript';
import { BOOKS_N, nowClock, ymd, MAX_DAY, LATE_RE, RULESET_TAG, SHAN_RING, chongWang, sujiDay, sujiNames, nearFirst, jumpBand, noHourDay, TIERS, TIME_BASIS, ZODIAC, isGood, tierOf, menXiang, type AlmanacJudgedData, type Couple, type EventId, type ZiliaoHour, type Zhu, type ZongTier } from './almanacShared';
import { shiftMonth } from './selection';
import { plainVotes, plainXz, plainYxj, plainZonghe, suDup, tierTrace, YEAR_TAIL_RE } from './plain';
export { suDup };
import { birthGz } from './lichun';
import { dayGz } from './ganzhi';
import { zuoqi } from './zuoqi';
import { manyueDay, normTime, partnerLabel, toBeijing } from '../services/jia';
import { zhengOf } from './leafExplain';
import { BIZ_EV } from './share';
import { shareYear, yearSlow } from './calendarShare';

export type KeTypeId = 'marriage' | 'ruzhai' | 'zaozang' | 'kaiye' | 'zhuangxiu' | 'kaidian' | 'baobao' | 'sangshi';
/** 开业、开店两种日课看店主与店门朝向（开店日课，第五轮裁决 38）。 */
export const isShop = (t: KeTypeId) => t === 'kaiye' || t === 'kaidian';
/** 几件事有先后、后一件的候选只列前一件定的日子之后的（第五轮裁决 37，G-07）：装修入伙、开店按 KE_TYPES 的次序两两都比。 */
const SEQ = new Set<KeTypeId>(['zhuangxiu', 'kaidian', 'kaiye', 'sangshi']);
/** 有过世的人的日课（第八轮 F18）：建房安葬日课勾了安葬的，丧事日课。过世的人、主祭的生日都填在 wangBirth。 */
export const hasWang = (c: Pick<Commission, 'type' | 'items'>) => c.type === 'sangshi' || (c.type === 'zaozang' && c.items.includes('anzang'));
/** 要选坟的坐山的日课（勾了安葬）。 */
export const hasFen = (c: Pick<Commission, 'type' | 'items'>) => (c.type === 'zaozang' || c.type === 'sangshi') && c.items.includes('anzang');
/** 入宅、装修入伙两种日课都看宅主与女主人、大门朝向（装修入伙日课，第四轮裁决 28）。 */
export const isZhai = (t: KeTypeId) => t === 'ruzhai' || t === 'zhuangxiu';
/** 师傅自定了不宜的日子，勾选后客户单印这一句（第四轮 G-08 u3）。 */
export const BUYI = '此日另有不宜，经师傅权衡选定';
/** 家用版不说「师傅」（第五轮 G-01）：自定日的那一句、意见栏、核对单的「另定」「自定」都换成家常说法。 */
// fix16 C2-04：家用版不用「经权衡选定」这种择日师口气
export const BUYI_HOME = '这天另有不宜，商量后仍定这天';
export const buyiText = (home?: boolean) => (home ? BUYI_HOME : BUYI);
/** 单子上意见一栏的名称：职业版「师傅意见」，家用版「备注」（第五轮 G-01）。 */
export const noteName = (home?: boolean) => (home ? '备注' : '师傅意见');

/** 坐山（二十四山）与四维山兼向（ZHENGLI R35，1.10.0）。 */
export interface Shan {
  shan: string;
  /** 艮巽坤乾四维山：《永吉通书》按兼向分两表（如「兼丑未」）；其余为空。 */
  jian: string;
}
export const SHAN_24 = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
export const SHAN_JIAN: Record<string, string[]> = { 艮: ['兼丑未', '兼寅申'], 巽: ['兼辰戌', '兼巳亥'], 坤: ['兼未丑', '兼申寅'], 乾: ['兼戌辰', '兼亥巳'] };
/** 四维山不兼（第八轮 F14，D-0035「推荐 B」）：选「正向」的照二十四山算，不带兼向；《永吉通书》按兼向分的两表不列。 */
export const ZHENG_XIANG = '正向';
/** 发给服务器的兼向：正向不带。 */
export const jianWire = (j?: string) => (j && j !== ZHENG_XIANG ? j : undefined);

export interface KeItemDef {
  id: string;
  /** 用户看到的名称。 */
  label: string;
  /** 传统用事原名。 */
  ancient: string;
  /** 现行规则集中对应的事项；null 表示没有可核条文（待考证）。 */
  ruleEvent: EventId | null;
  /** 这一项推算要用到的资料（只收集这些）。 */
  needs: ('couple' | 'shan')[];
  /** 给师傅看的说明。 */
  note: string;
}

export interface KeTypeDef {
  id: KeTypeId;
  label: string;
  items: KeItemDef[];
}

const KE_BASE: Record<Exclude<KeTypeId, 'kaiye'>, KeTypeDef> = {
  marriage: {
    id: 'marriage',
    label: '婚嫁日课',
    items: [
      // 第十一轮 r11-8：订婚、过大礼、结婚三个日子排一张单子；挑法同「选日子」的订婚定亲，默认不勾
      { id: 'dinghun', label: '订婚', ancient: '纳采', ruleEvent: 'dinghun', needs: [], note: '和「选日子」里的「订婚定亲」挑法相同，排在过大礼、婚期之前。冲、刑新郎或新娘生肖的日子不列。' },
      { id: 'nacai', label: '纳采（过大礼）', ancient: '纳采', ruleEvent: 'dinghun', needs: [], note: '依《纳婿定亲吉日》干支表、定成日宜、建破日忌。冲、刑新郎或新娘生肖的日子不列。' },
      { id: 'anchuang', label: '安床', ancient: '安床', ruleEvent: 'anchuang', needs: [], note: '依《安床吉日》干支表、开危日宜、建破平收与申日忌、造床忌宿歌。冲新郎或新娘生肖的日子不列。' },
      { id: 'jiaqu', label: '嫁娶（迎亲）', ancient: '嫁娶', ruleEvent: 'jiaqu', needs: ['couple'], note: `候选依${BOOKS_N}古书合看（《剋择讲义》专查忌日；《玉匣记》的女命行嫁大利月、当梁勾绞、亥不嫁娶与九星只算其中一部的说法）；要选生肖：冲、刑新人生肖的日子不列，这个月对新人或长辈不利的降一等；和新人生肖相害的日子、老讲究说新人宜缓的年份只提醒，同样好的日子里排后。只知一方生肖的，先按这一方挑。` },
    ],
  },
  ruzhai: {
    id: 'ruzhai',
    label: '入宅日课',
    items: [
      // 第十一轮 r16-10：买房的签约、交房也排得进来，默认不勾；古书没有「交房」，两件都按「买房置产」挑（同选日子搜「收楼」）
      { id: 'qianyue', label: '签约（买房）', ancient: '置产', ruleEvent: 'maifang', needs: [], note: '买房签合同按「选日子」里的「买房置产」挑。' },
      { id: 'jiaofang', label: '交房（收楼）', ancient: '置产', ruleEvent: 'maifang', needs: [], note: '古书里没有「交房」：办手续、拿钥匙按「买房置产」挑；日子由开发商定的，填在「自己定日期」里就行。' },
      { id: 'banjia', label: '入宅（搬家入宅）', ancient: '入宅、移徙', ruleEvent: 'banjia', needs: [], note: '依《入宅移居吉日》干支表、破日与九星所害、四离四绝。填了宅主生日、选了大门朝向，再按生年、朝向看：冲宅主生肖不宜，房子朝向的年家忌只提醒。' },
      { id: 'anchuang', label: '安床', ancient: '安床', ruleEvent: 'anchuang', needs: [], note: '依《安床吉日》。' },
    ],
  },
  zaozang: {
    id: 'zaozang',
    label: '建房安葬日课', // 第五轮裁决 38（G-67）：原名「造葬日课」听着像丧事，自建房的人不会点
    items: [
      // 第六轮 G-58：自建房上梁的一眼找得到
      { id: 'shuzao', label: '竖造（起房、上梁）', ancient: '竖造', ruleEvent: 'xiuzao', needs: ['shan'], note: `候选依${BOOKS_N}古书合看（《玉匣记》看《起造吉日》一篇，《剋择讲义》专查忌日）；选了坐山、填了主事人生日后再筛：岁破、坐三煞到山不宜，月建冲山不宜，日冲山稍有不利。另列《永吉通书》卷八该山本月竖造吉日与《剋择讲义》该山诸杀，供对照。` },
      { id: 'anzang', label: '安葬', ancient: '安葬', ruleEvent: 'anzang', needs: ['shan'], note: '候选依《安葬吉日》等古书合看；选了坟的坐山后，按坐山筛：岁破、坐三煞到山不宜，月建冲山不宜，日冲山稍有不利；填了亡者或主祭者生日，另避天克地冲。另列《永吉通书》卷八该山本月安葬吉日与《剋择讲义》该山诸杀，供对照。' },
    ],
  },
  // 装修入伙日课（第四轮裁决 28：G-09、F-25、F-29）：动土→安门→安灶→入宅→安床先后联排；各项用现有事项的规则筛日，不新增规则。
  zhuangxiu: {
    id: 'zhuangxiu',
    label: '装修入伙日课',
    items: [
      { id: 'dongtu', label: '装修开工', ancient: '动土', ruleEvent: 'zhuangxiu', needs: [], note: '按「室内装修」挑：只看日子，不论坐山、大门朝向；自建、新建要破土的，另看「破土动工」。填了宅主生日，再按生年看冲合。' },
      { id: 'anmen', label: '安门（装大门）', ancient: '安门', ruleEvent: 'anmen', needs: [], note: '依《门光星吉日》（大小月各有其日）、庚寅日忌。选了大门朝向，按朝向筛：今年朝向逢岁破、三煞不宜，本月冲朝向不宜，当天冲朝向稍有不利；填了宅主生日，冲宅主生肖的日子稍有不利。四季不作某方门只作提醒，请师傅按大门朝向自定。' },
      { id: 'anzao', label: '安灶', ancient: '安灶', ruleEvent: 'anzao', needs: [], note: '与「选日子」里的「安灶」挑法相同。' },
      { id: 'banjia', label: '入宅（入伙）', ancient: '入宅、移徙', ruleEvent: 'banjia', needs: [], note: '依《入宅移居吉日》干支表、破日与九星所害、四离四绝；冲宅主生肖不宜。' },
      { id: 'anchuang', label: '安床', ancient: '安床', ruleEvent: 'anchuang', needs: [], note: '依《安床吉日》。' },
    ],
  },
  // 开业开店日课（D-0023 第 20 点，G-02：原「开业日课」「开店日课」合成一个，进去勾要哪几项）：签约→装修开工→安门→拜神入伙→开张；
  // 各项用现有事项的规则筛日，不新增规则。旧的「开业日课」委托（type kaiye）照样打开，按这一个看。
  kaidian: {
    id: 'kaidian',
    label: '开业开店日课',
    items: [
      { id: 'qiyue', label: '签约交易', ancient: '立契交易', ruleEvent: 'qiyue', needs: [], note: '租铺、买铺落订签约，或开业当天和客户签单：依《立契交易吉日》干支表、天德月德与执成日宜、破日与长短星忌。填了店主生日，冲店主生肖的日子不列。店门朝向不影响签约日，只用来排推荐时辰。' },
      { id: 'dongtu', label: '装修开工', ancient: '动土', ruleEvent: 'zhuangxiu', needs: [], note: '按「室内装修」挑：只看日子，不论坐山；新建铺面要破土的，另看「破土动工」。' },
      { id: 'anmen', label: '安门（装店门）', ancient: '安门', ruleEvent: 'anmen', needs: [], note: '依《门光星吉日》（大小月各有其日）、庚寅日忌。选了店门朝向，按朝向筛：今年朝向逢岁破、三煞不宜，本月冲朝向不宜，当天冲朝向稍有不利；填了店主生日，冲店主生肖的日子稍有不利。四季不作某方门只作提醒，请师傅按店门朝向自定。' },
      { id: 'banjia', label: '拜神入伙', ancient: '入宅、移徙', ruleEvent: 'banjia', needs: [], note: '入伙（搬进铺子、安神拜神）按「搬家入宅」挑：《入宅移居吉日》干支表、破日与九星所害、四离四绝；选了店门朝向、填了店主生日，再按朝向、生年看。' },
      { id: 'kaiye', label: '开业开张', ancient: '开张店肆', ruleEvent: 'kaiye', needs: [], note: '依《开张店肆吉日》干支表、成满开日宜、闭破日忌、九星开店所忌。填了店主生日，和店主生肖相冲的日子不列为候选，另有几种对店主不利的日子降一等；和店主生肖相合、逢店主禄或贵人、又没有不利的日子升一等。店门朝向对开业日没有影响，只用来排推荐时辰。' },
    ],
  },
  // 丧事日课（第八轮 F18，D-0035「推荐 B」）：成服、出殡、安葬三件按日子先后联排（同一天可以），各用选日子里同名事项的规则；
  // 做七不择日（按过世的日子推，D-0021 第 29 条），填了过世的日子就把头七到七七附在单子上。不新增规则。
  sangshi: {
    id: 'sangshi',
    label: '丧事日课',
    items: [
      { id: 'chengfu', label: '成服（戴孝）', ancient: '成服', ruleEvent: 'chengfu', needs: [], note: '成服照礼办：旧礼在大殓以后，一般是过世后第三天（过世当天算第一天）；《协纪辨方书》说入殓、成服「各有礼制，不问阴阳」。这里从第三天（已过了就从今天）起列 5 天，按日子先后，等级照通书成服吉日表写，供参考；没填过世的日子从今天起列。' },
      { id: 'chubin', label: '出殡（移柩）', ancient: '出殡、移柩', ruleEvent: 'chubin', needs: [], note: '与「选日子」里的「出殡」挑法相同：按离今天近的排；填了过世的人生日，冲过世的人生肖的差一些。' },
      { id: 'anzang', label: '安葬（下葬）', ancient: '安葬', ruleEvent: 'anzang', needs: ['shan'], note: '与建房安葬日课的「安葬」挑法相同：候选依《安葬吉日》等古书合看；选了坟的坐山，按坐山筛；填了过世的人生日，另避天克地冲。另列《永吉通书》卷八该山本月安葬吉日与《剋择讲义》该山诸杀，供对照。' },
    ],
  },
  // 宝宝日课（第五轮裁决 38，G-19）：满月酒、剃胎头、百日；各项用选日子里同名事项的规则筛日（百日按满月酒），宝宝生日从「我家」带入。
  baobao: {
    id: 'baobao',
    label: '宝宝日课',
    items: [
      { id: 'manyue', label: '满月酒', ancient: '宴客', ruleEvent: 'manyue', needs: [], note: '填了宝宝生日，按宝宝的出生年看冲合，从满月那天（出生第 30 天）起挑。' },
      { id: 'titai', label: '剃胎头', ancient: '剃头', ruleEvent: 'titai', needs: [], note: '填了宝宝生日，按宝宝的出生年看冲合，从满月那天起挑，满月逢丁日则提前一天开始看。' },
      { id: 'bairi', label: '百日', ancient: '宴客', ruleEvent: 'bairi', needs: [], note: '百日宴和满月酒同是请客的喜宴，按满月酒的讲究挑；填了宝宝生日，从出生第 100 天起挑，排在满月之后。' },
    ],
  },
};
/** 旧委托的「开业日课」（type kaiye，D-0023 第 20 点前建的）：按合成后的开业开店日课看（项目编号都在里面，旧委托、旧导出文件照样打开）。 */
export const KE_TYPES: Record<KeTypeId, KeTypeDef> = { ...KE_BASE, kaiye: { ...KE_BASE.kaidian, id: 'kaiye' } };
/** 可以勾、默认不勾的几件（第十一轮 r11-8、r16-10）：婚嫁的订婚，入宅的签约、交房。 */
export const OPTIONAL = new Set(['dinghun', 'qianyue', 'jiaofang']);
/** 新建日课的入口（不含旧的开业日课）。 */
export const NEW_TYPES = (Object.keys(KE_TYPES) as KeTypeId[]).filter((t) => t !== 'kaiye').sort((a, b) => Number(a === 'sangshi') - Number(b === 'sangshi')); // 第十轮 p17-11、p19-7：丧事放最后，不夹在喜事中间

export interface ItemChoice {
  /** 选定日期（YYYY-MM-DD）。 */
  date?: string;
  /** 时辰（可空）。 */
  hour?: string;
  /** 时辰是点推荐带入的（pick）还是手填的（hand）；旧数据没有此项，按手填。 */
  hourFrom?: 'pick' | 'hand';
  /** 师傅意见（待考证项必填）。 */
  note?: string;
  /** 只这一项往后看：起始月（看的月数同委托），不改整份委托的起始月（第三轮 m2）。 */
  from?: string;
  /** 师傅自定的日子（不在候选里；第三轮 G-01）：须写意见，定稿标「师傅自定」。 */
  custom?: boolean;
  /** 点「定为此日」时上面推荐的是哪天（嫁娶）：推荐的那张不跟着他点的走（N39g-1）。 */
  rec?: { date: string; tier: string };
  /** fix16 C2-34：原来从候选定的，资料（生日、朝向、以谁为主）改了以后不在候选里、自动算成自定的。 */
  fell?: true;
  /** 客户单理由（师傅删改过的，最多两条；没动过为 undefined，用 clientReasons 的建议；第三轮 G-09）。 */
  reasons?: string[];
  /** 自定的日子客户单印「此日另有不宜，经师傅权衡选定」（第四轮 G-08 u3）。 */
  buyi?: boolean;
  /** 所定时辰在这天的等级与原因（推荐时辰表里对上的那一个；第四轮 G-39），印在核对单上。 */
  hourNote?: string;
}

export interface FinalItem {
  /** 定稿时的四柱（2026-12-23 起存）：重印照这个，不重新推算。 */
  zhu?: string;
  itemId: string;
  label: string;
  ancient: string;
  date: string;
  hour: string;
  /** 日期来源：规则候选或师傅自定（待考证项）。 */
  dateSource: '规则候选' | '师傅自定';
  /** 「师傅自填」也是旧定稿里所有填了的时辰（当时不分来源）。 */
  hourSource: '推荐' | '师傅自填' | '未选';
  /** 定稿时规则给出的判语（待考证项为 null）。 */
  judged: Pick<AlmanacJudgedData, 'level' | 'reasons' | 'cautions' | 'ji' | 'lunarLabel' | 'ganzhi' | 'jianchu' | 'zonghe' | 'huibi' | 'ziliao'> | null;
  note: string;
  /** 客户单上印的理由（最多两条，师傅可删改；第三轮 G-09 起存；旧定稿没有，按快照里的判语取建议）。 */
  clientReasons?: string[];
  /** 所定时辰的等级与原因（第四轮 G-39）。 */
  hourNote?: string;
  /** 客户单印 BUYI 那一句（第四轮 G-08 u3）。 */
  buyi?: true;
  /** 没定时辰、这天时段里又没有好时辰的那一句（第七轮 x1）：「这天5–21 点没有好时辰；不凶的有巳时（9–11点，平）」。 */
  dayHours?: string;
}

export interface FinalVersion {
  /** 人在海外时，时辰按哪里的钟点定的（第七轮 x7、x17）：cn 北京时间，local 手机所在地；国内的不记。 */
  where?: 'cn' | 'local';
  zone?: string;
  /** 重印时只用定稿当时的称呼与提醒条件，不把生日写进快照。 */
  context?: Pick<Commission, 'family' | 'zhuName' | 'pregnant' | 'due' | 'gongqi'> & { expected?: boolean };
  version: number;
  at: string;
  ruleset: string;
  timeBasis: string;
  office: string;
  master: string;
  client: string;
  /** 馆址、电话（第三轮 G-32 起，填了才存）。 */
  addr?: string;
  phone?: string;
  couple: Couple | null;
  /** 坐山：造葬为房子坐山（竖造），入宅、开业为大门、店门坐山（第三轮起存；之前只有造葬存）。 */
  shan?: Shan | null;
  /** 坟的坐山（造葬日课选了安葬时，第三轮起）。 */
  fen?: Shan | null;
  /** 主事人（宅主、店主、亡者或主祭）与女主人的生年干支（第三轮起存；生日本身不进快照）。 */
  zhuGz?: string;
  nvGz?: string;
  /** 造葬安葬的亡者或主祭的人（第四轮 G-36：与竖造的宅主分开）。 */
  wangGz?: string;
  /** 安葬那位是亡者还是主祭（第六轮 G-27）。 */
  wangRole?: '亡者' | '主祭';
  /** 打印时带哪些客户资料。 */
  /** songqin：客户单印送亲要避的属相（N39-12，默认不印）。 */
  print: { client: boolean; couple: boolean; songqin?: boolean };
  /** 家用版：客户单不印择日师、盖章处（第四轮 G-05）。 */
  home?: true;
  /** 以女主人为主（第五轮裁决 27）：单子上女主人称「宅主（女主人）」、另一位称「男主人」。 */
  nvLead?: true;
  /** 分金（第八轮 F28：资料区选填，填了才印）：[哪一处（店门、大门、房子、坟）, 分金]。 */
  fenjin?: [string, string][];
  /** 丧事日课附的做七日子（第八轮 F18）：按过世的日子推，过世当天算第一天。 */
  zuoqi?: { label: string; date: string }[];
  items: FinalItem[];
}

export interface Commission {
  id: string;
  type: KeTypeId;
  createdAt: string;
  office: string;
  master: string;
  client: string;
  /** 馆址、电话（选填，印在客户单上；第三轮 G-32）。 */
  addr?: string;
  phone?: string;
  /** 家用版（自家、公司自用）：馆号、署名选填，客户单不印择日师、盖章处（第四轮 G-05）。 */
  home?: boolean;
  /** 客户单样式：竖排红单（第三轮 G-32）；没有为横排表格。不进快照，旧定稿也能换样式重印。 */
  sheet?: 'red';
  couple: Couple | null;
  shan?: Shan | null;
  /** 坟的坐山（造葬日课：竖造看房子、安葬看坟，可以不是同一座山）；没填（undefined）就用 shan。 */
  fen?: Shan | null;
  /** 主事人生日（宅主、店主；安葬填亡者或主祭的人），只存本机，推出生年干支筛日（1.20.0，D-0018）。 */
  zhuBirth?: string;
  /** 出生时刻 HH:mm（选填）：立春当天出生的才用得上。 */
  zhuTime?: string;
  /** 女主人生日与时刻（入宅日课，选填）：只把生年干支作 zhu.nv 发出。 */
  nvBirth?: string;
  nvTime?: string;
  /** 以女主人为主（第四轮 G-27；第五轮裁决 27、47：入宅、安门、装修开工都是，同「我家」以妻子为主）：按女主人看全，另一位只看冲；安床、安灶本来就以女主人为主。 */
  nvLead?: boolean;
  /** 造葬：安葬的亡者或主祭的人生日（第四轮 G-36）；没填而只择安葬的旧委托，用 zhuBirth。 */
  wangBirth?: string;
  wangTime?: string;
  /** 亡者、主祭的出生地时区（第五轮 G-83，同宅主）。 */
  wangTz?: string;
  /** 从「我家」带入的其他家人（孩子、长辈、另一位大人；第五轮 G-16）：只提醒这天冲不冲，不改候选、不降等，只存本机。 */
  /** kid：从「我家」带入的孩子（第八轮 D15-7：签约、开业这类店里的事不提孩子）。 */
  family?: { name: string; gz: string; rel?: string; kid?: boolean }[];
  /** 装修入伙日课：装修大约要几天（第七轮 k7、x12、k10）；填了，入宅、安床只列装修开工这么多天以后的日子。没填只提醒。 */
  gongqi?: number;
  /** 预产期（第六轮 G-70，从「我家」还没出生的孩子带入或手填）：入宅、安床落在前后一个月内提醒一句，只存本机。 */
  due?: string;
  /** 安葬填的是谁的生日（第六轮 G-27）：亡者或主祭；没选的旧委托印「亡者或主祭」。第七轮 C10：新建的默认「亡者」（不选时本来就按亡者算），客户单印「亡者」。 */
  wangRole?: '亡者' | '主祭';
  /** 建房安葬日课从「我家」带入的是哪一套（套名；第七轮 k11）：没填过世的人生日时主祭按这一套算，不按当前选中的另一套。只存本机。 */
  jiaSet?: string;
  /** 只在页面上推出、不存：安葬没填过世的人生日时，按「我家」的主祭算（创始人 2026-12-09 定 G-55，同选日子 PickView zangZhu）。 */
  jiaZang?: Zhu;
  /** 丧事日课：过世的日子（第八轮 F18，选填）；填了单子上附做七的日子（头七到七七）。 */
  death?: string;
  /** 宝宝日课：孩子的称呼（第六轮 G-52，从「我家」带入时记下），单子与提醒里用它，不叫「宝宝」。 */
  zhuName?: string;
  /** 家有孕妇（第五轮 B-12，同「我家」的勾选）：安床、安灶碰上月胎神在床、在灶时提醒一句，不改候选、不降等，只存本机。 */
  pregnant?: boolean;
  /** 出生地时区（IANA，选填）：生日照当地写，算生年时才换成北京时间（第四轮 O-11：从「我家」带入后生日显示成换算后的日子）。 */
  zhuTz?: string;
  nvTz?: string;
  /** songqin：客户单印送亲要避的属相（N39-12，默认不印）。 */
  print: { client: boolean; couple: boolean; songqin?: boolean };
  /** 办事地（第八轮 K3）：时辰、交节按哪里的钟点——cn 北京时间，local 手机所在地，或时区名；从「我家」带入时取那一套记的，没记的照全站开关。 */
  where?: string;
  /** 我家忌三娘煞（第十一轮 r11-4）：勾了，订婚、过大礼、嫁娶的候选不列这几天；不改等级。 */
  noSanniang?: true;
  /** 分金（第八轮 F28，选填）：店门、大门、房子、坟各一栏，填了才印在客户单上。 */
  fenjin?: Record<string, string>;
  /** 选了「不带入」（第八轮 F27）：安葬没填过世的人生日时，也不按「我家」的主祭算。 */
  noJia?: true;
  /** 新建时自动从「我家」带入的那一套（第八轮 F26）；之后动过任何资料就去掉。只用来认「新建了什么都没动」。 */
  jiaAuto?: string;
  /** 新建家用单子时从「选日子」带来的日子（N24-4）：哪一项、哪天。改过的不再写「带来的」。 */
  fromPick?: Record<string, string>;
  /** 起始月份与月数（1–6，第五轮裁决 37 G-53）。 */
  from: string;
  months: number;
  items: string[];
  choices: Record<string, ItemChoice>;
  finals: FinalVersion[];
}

export const animal = (zhi: string) => ZODIAC.find((z) => z.zhi === zhi)?.animal ?? '';
export const shanText = (s: Shan) => `坐${s.shan}山${s.jian ? `（${s.jian}）` : ''}`;
// 只知一方的写明只按这一方算（第五轮 G-14）
/** 单子上的新人生肖。第七轮 R3（k21）：新郎在前，和选日子、委托资料栏位同一顺序。第九轮 K1：按身份叫新郎、新娘，和单子正文同一叫法（原「男方属…女方属…」）。 */
export const coupleText = (c: Couple) =>
  [c.groom && `新郎属${animal(c.groom)}${c.groomGz ? `（${c.groomGz}年生）` : ''}`, c.bride && `新娘属${animal(c.bride)}${c.brideGz ? `（${c.brideGz}年生）` : ''}`].filter(Boolean).join('，') + (!c.bride !== !c.groom ? `（只按${c.bride ? '新娘' : '新郎'}算）` : '');
/** 发给服务器的新人生肖：只知一方的只发这一方（空串不发；第五轮 G-14、G-22，同选日子）；一方都没选为 null。 */
export const coupleOf = (c?: Couple | null): Couple | null =>
  c && (c.bride || c.groom) ? { ...c, bride: c.bride || undefined, groom: c.groom || undefined, brideGz: (c.bride && c.brideGz) || undefined, groomGz: (c.groom && c.groomGz) || undefined } : null;

/** 开业开店日课进去勾要哪几项（D-0023 第 20 点），建房安葬同；宝宝日课默认家用版（第六轮 G-49：多是家里自己用）。 */
export function newCommission(type: KeTypeId, from: string, now = new Date()): Commission {
  const id = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`; // 委托编号只用数字（2026-12-16 创始人「不要用英文」；原「K20261216-CXUW」）
  // D-0037 Q11 C：婚嫁先问婚期大概几月，默认从下个月起看 6 个月（本月看两个月常常婚期就在后天，纳采、安床排不下）
  const wed = type === 'marriage';
  return { id, type, createdAt: now.toISOString(), office: '', master: '', client: '', couple: null, print: { client: true, couple: true }, from: wed ? shiftMonth(from, 1) : from, months: wed ? 6 : 2, items: type === 'zaozang' || isShop(type) ? [] : KE_TYPES[type].items.map((i) => i.id).filter((x) => !OPTIONAL.has(x)), choices: {}, finals: [], ...(type === 'zaozang' || type === 'sangshi' ? { fen: null, wangRole: '亡者' as const } : {}) }; // 第七轮 pr5 x7、x9、x1：宝宝日课也不默认勾家用版（六种一致）；core4 C10：建房安葬新建默认「亡者」
}

/** 这份委托实际要收集的资料（只问会影响推算的）。 */
export function neededInputs(c: Commission): Set<'couple' | 'shan'> {
  const out = new Set<'couple' | 'shan'>();
  for (const it of KE_TYPES[c.type].items) if (c.items.includes(it.id)) for (const n of it.needs) out.add(n);
  return out;
}

/** 定稿前检查：返回缺什么（空数组表示可以定稿）。 */
/** 已经过去的日子（N40-12）：候选只列今天起的，过去的那件不在候选里不是资料改了；照原定保留，不算自定、不要意见。师傅自己填的自定日照旧。 */
export const pastKept = (ch: Pick<ItemChoice, 'date' | 'custom' | 'fell'> | undefined, today: string) => !!ch?.date && ch.date < today && (!ch.custom || !!ch.fell);
export function finalizeProblems(c: Commission, today = ymd(new Date())): string[] {
  const out: string[] = [];
  if (!c.home && !c.office.trim()) out.push('请填写馆号');
  if (!c.home && !c.master.trim()) out.push('请填写师傅署名');
  if (!c.items.length) out.push('至少勾一件要办的事');
  for (const it of KE_TYPES[c.type].items) {
    if (!c.items.includes(it.id)) continue;
    const ch = c.choices[it.id] ?? {};
    if (!ch.date) out.push(`${it.label}还没有定日`);
    if (!it.ruleEvent && !ch.note?.trim()) out.push(`${it.label}为待考证项，师傅自定日期须写明意见`);
    // 第五轮 G-30、G-01：写明意见要填在哪一栏；家用版不说「师傅」
    // 第五轮裁决 37（G-39）：家用版自定日期，备注选填
    else if (ch.date && ch.custom && !pastKept(ch, today) && !c.home && !ch.note?.trim()) out.push(`${it.label}${ch.fell ? `原定的${md(ch.date)}按现在的资料（生日、朝向、以谁为主）已不在候选里，算` : '是'}自定的日子，须写明意见：填在这一项的「师傅意见」栏`);
  }
  // 第五轮 G-14：嫁娶只知一方生肖也能挑（同选日子，D-0021 第 23 点）
  if (neededInputs(c).has('couple') && !c.couple?.bride && !c.couple?.groom) out.push('嫁娶至少要选一方的生肖');
  const shanOk = (s?: Shan | null) => !!(s?.shan && (!SHAN_JIAN[s.shan] || s.jian));
  if (c.type === 'zaozang' && c.items.includes('shuzao') && !shanOk(c.shan)) out.push('竖造需要房子的坐山（四维山再选兼向或正向）');
  // 第五轮 G-24：坟的坐山可以不知道（同选日子）；选了四维山的要选兼向
  if (hasFen(c) && fenOf(c)?.shan && !shanOk(fenOf(c))) out.push('坟背靠的方向（坐山）选了四维山，请再选兼向或正向');
  return out;
}

/** 分金填在哪几处（第八轮 F28）：有坐山（朝向）的那几处。 */
export const fenjinPlaces = (c: Pick<Commission, 'type' | 'items' | 'shan' | 'fen'>): string[] =>
  c.type === 'zaozang' || c.type === 'sangshi' ? [c.type === 'zaozang' && c.items.includes('shuzao') && c.shan?.shan && '房子', c.items.includes('anzang') && fenOf(c)?.shan && '坟'].filter((x): x is string => !!x) : (isZhai(c.type) || isShop(c.type)) && c.shan?.shan ? [isShop(c.type) ? '店门' : '大门'] : [];
/** 填了的分金（只收这份委托有坐山的那几处）。 */
export const fenjinOf = (c: Pick<Commission, 'type' | 'items' | 'shan' | 'fen' | 'fenjin'>): [string, string][] =>
  fenjinPlaces(c).flatMap((p) => (c.fenjin?.[p]?.trim() ? [[p, c.fenjin[p].trim()] as [string, string]] : []));
/** 坟的坐山：单独填了用单独的，否则同房子坐山（旧委托只有一个坐山）。第七轮 C9（x15）：新建的建房安葬日课 fen 先是 null（不知道），不随房子坐山。 */
export const fenOf = (c: Pick<Commission, 'shan' | 'fen'>) => (c.fen === undefined ? c.shan : c.fen);

/** 出生年干支：挪到 lichun.ts（不依赖 lunar-javascript，首屏的「我家」也用；第三轮 M-08）。 */
export { birthGz };

/** 生成新的定稿版本（快照）。judgedOf 给出每项所选日期在现行规则下的判语。 */
export function finalize(c: Commission, judgedOf: (itemId: string, date: string) => AlmanacJudgedData | null, now = new Date(), ruleset = RULESET_TAG): Commission {
  const today = ymd(now);
  const problems = finalizeProblems(c, today);
  if (problems.length) throw new Error(problems.join('；'));
  const last = c.finals[c.finals.length - 1];
  const items: FinalItem[] = KE_TYPES[c.type].items
    .filter((it) => c.items.includes(it.id))
    .map((it) => {
      const ch0 = c.choices[it.id]!;
      const past = pastKept(ch0, today);
      const ch = past && ch0.fell ? { ...ch0, custom: undefined, fell: undefined } : ch0;
      // N40-12：过去的一件，上一版定过、日子时辰没动的，照上一版那份快照，不重新推算
      const was = past ? last?.items.find((x) => x.itemId === it.id && x.date === ch.date && tidyHour(x.hour, it.id) === tidyHour(ch.hour?.trim() ?? '', it.id)) : undefined;
      if (was) return { ...was, note: ch0.fell ? was.note : ch.note?.trim() ?? '', ...(ch.reasons ? { clientReasons: ch.reasons.map((r) => r.trim()).filter(Boolean).slice(0, 2) } : {}) };
      const j0 = it.ruleEvent ? judgedOf(it.id, ch.date!) : null;
      // 1.26.0（D-0022 第 1 点，G-42）：定在交节以前的时辰，等级与理由按上个月这天写
      const j = j0 && byHour(j0, ch.date!, ch.hour);
      const buyi = !(liChengfu(c, it.id) && !ch.custom) && buyiOn(c, ch, j); // 第九轮：成服照礼排的，不印「另有不宜」
      return {
        itemId: it.id,
        label: it.label,
        ancient: it.ancient,
        date: ch.date!,
        hour: tidyHour(ch.hour?.trim() ?? '', it.id),
        dateSource: it.ruleEvent && !ch.custom ? '规则候选' : '师傅自定',
        hourSource: ch.hour?.trim() ? (ch.hourFrom === 'pick' ? '推荐' : '师傅自填') : '未选',
        judged: j ? { level: j.level, reasons: j.reasons, cautions: j.cautions, ji: j.ji, lunarLabel: j.lunarLabel, ganzhi: j.ganzhi, jianchu: j.jianchu, zonghe: j.zonghe, ...(j.huibi ? { huibi: j.huibi } : {}), ...(j.ziliao ? { ziliao: j.ziliao } : {}) } : null,
        note: ch.note?.trim() ?? '',
        zhu: siZhu(ch.date!, tidyHour(ch.hour?.trim() ?? '', it.id).replace(/時/g, '时').replace(/點/g, '点')),
        clientReasons: ch.reasons ? ch.reasons.map((r) => r.trim()).filter(Boolean).slice(0, 2) : defaultReasons(c, it.id, ch, j),
        ...(ch.hour?.trim() && ch.hourNote ? { hourNote: ch.hourNote } : {}),
        ...(buyi ? { buyi: true as const } : {}),
      };
    });
  const v: FinalVersion = {
    version: c.finals.length + 1,
    context: {
      family: c.family, zhuName: c.zhuName, pregnant: c.pregnant, due: c.due, gongqi: c.gongqi,
      expected: c.type === 'baobao' && !!c.zhuBirth && c.zhuBirth > ymd(now) || undefined,
    },
    at: now.toISOString(),
    ruleset,
    timeBasis: TIME_BASIS.monthBuild,
    office: c.office.trim(),
    master: c.master.trim(),
    client: c.client.trim(),
    ...(c.addr?.trim() ? { addr: c.addr.trim() } : {}),
    ...(c.phone?.trim() ? { phone: c.phone.trim() } : {}),
    couple: neededInputs(c).has('couple') ? c.couple : null,
    shan: c.type === 'marriage' || c.type === 'sangshi' || (c.type === 'zaozang' && !c.items.includes('shuzao')) ? null : c.shan ?? null,
    ...(hasFen(c) ? { fen: fenOf(c) ?? null } : {}),
    ...(c.type !== 'marriage' && c.type !== 'sangshi' && (c.type !== 'zaozang' || c.items.includes('shuzao')) && gzOfBirth(c, 'zhu') ? { zhuGz: gzOfBirth(c, 'zhu') } : {}),
    ...(hasWang(c) && wangGzOf(c) ? { wangGz: wangGzOf(c), ...(c.wangRole ? { wangRole: c.wangRole } : {}) } : {}),
    ...(c.type === 'sangshi' && c.death ? { zuoqi: zuoqi(c.death).slice(0, 7).map(({ label, date }) => ({ label, date })) } : {}),
    ...(isZhai(c.type) && gzOfBirth(c, 'nv') ? { nvGz: gzOfBirth(c, 'nv') } : {}),
    print: { ...c.print },
    ...(c.home ? { home: true as const } : {}),
    ...(isZhai(c.type) && c.nvLead && gzOfBirth(c, 'zhu') && gzOfBirth(c, 'nv') ? { nvLead: true as const } : {}),
    ...(fenjinOf(c).length ? { fenjin: fenjinOf(c) } : {}),
    items,
  };
  return { ...c, finals: [...c.finals, v] };
}

/**
 * 客户单理由的默认（页面输入框与定稿同一个，第五轮 G-08 u2）：自定的日子冲到主事人、新人（第四轮 G-08 u5），
 * 或自定的日子本身不是吉日（第五轮 G-08：别让客户以为「有书说可以」），默认留空，要写再写。
 */
/** 第七轮 R14（u2）：自定的日子不是吉日，或是「这件事的时段里没有能用的时辰、最多算平」的日子（noHourDay）：理由默认留空、「此日另有不宜」默认勾，平、凶一样。 */
const oddDay = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'> & Partial<Pick<AlmanacJudgedData, 'cautions'>>) => !isGood(j) || noHourDay({ cautions: j.cautions ?? [] });
export function defaultReasons(c: Commission, itemId: string, ch: ItemChoice, j: (Pick<AlmanacJudgedData, 'level' | 'reasons' | 'zonghe' | 'ganzhi' | 'date'> & Partial<Pick<AlmanacJudgedData, 'ji' | 'cautions'>>) | null): string[] {
  if (j && !ch.custom && liChengfu(c, itemId) && !isGood(j)) return [CHENGFU_LI]; // 第九轮：成服照礼排的日子
  if (!j || (ch.custom && (chongWho(c, itemId, j.ganzhi).length || oddDay(j)))) return [];
  // 第六轮 G-16：这天没有能用的时辰（或定的时辰在交节以前、交节以后才能用）的，不列好处
  if (j.cautions?.some((x) => x.startsWith('这天没有能用的时辰') || (/^只有[^：]+以后能用：/.test(x) && (!proTime(ch.hour ?? '') || preJieHour(j.date, ch.hour))))) return [];
  // 第三十批 7-7：好处不到两条的（几部书的名单里没有这天），拿和事主相合的那几条（六合、贵人、禄……候选卡、核对单上本来就有）补上，客户单不再整格空着；寅亥、巳申既六合又相破，不拿来印
  const base = clientReasons(j);
  const fit = base.length < 2 && isGood(j) ? (j.zonghe?.xz?.good ?? []).filter((x) => !/日支[寅亥巳申]与本命[寅亥巳申]六合/.test(x)).map((x) => proXz(x, { type: c.type, grave: itemId === 'anzang', shan: (itemId === 'anzang' ? c.fen ?? c.shan : c.shan)?.shan, date: j.date, owners: ownersOf(c, itemId, swapOfItem(c, itemId)) })) : [];
  return [...base, ...fit.filter((x) => !base.includes(x))].slice(0, 2);
}
/** 相主的话里「事主」「女主人」换成这张单子上的称呼（原在 ProView）。 */
export function ownersOf(c: Commission, itemId: string, swap = false): Record<string, string> {
  const ps = peopleOf(c, itemId).map(([w, g]) => [w, g.replace('?', '')] as [string, string]);
  const o: Record<string, string> = {};
  for (const [w, g] of ps) for (const ch of g) o[ch] = o[ch] && o[ch] !== w ? `${o[ch]}和${w}` : w;
  // 第六轮 G-40：婚嫁的纳采、安床按新人生年看（新郎为主），「事主」就是新郎（只填新娘的是新娘），不叫「主事人」
  if (c.type === 'marriage') Object.assign(o, { 事主: c.couple?.groomGz ? '新郎' : '新娘', 女主人: '新娘' });
  else Object.assign(o, swap ? { 事主: '女主人', 女主人: zhaiNames(c)[0] } : { 事主: mainName(c, itemId), 女主人: '女主人' }, itemId === 'anzang' ? { 祭主: mainName(c, itemId) } : {});
  return o;
}
/**
 * 要不要问「此日另有不宜」：自定的日子；或在候选里、但手填的时辰在交节以前，按上个月算成了凶（第六轮 G-66）。j 已按时辰换过（byHour）。
 */
// fix16 C1-02：自定的日子本身是吉日（不是 oddDay）的不问——上吉的日子印「另有不宜」不对
// 第八轮 K8-4（w1-T3）：自定的「平」日也给这个勾选（默认不勾）
export const buyiAsk = (ch: ItemChoice, j: (Pick<AlmanacJudgedData, 'level' | 'zonghe'> & Partial<Pick<AlmanacJudgedData, 'cautions'>>) | null) => (!!ch.custom && (!j || oddDay(j) || tierOf(j) === '平')) || (!!j && !isGood(j));
/** 印「此日另有不宜」：勾了就印；没动过勾选的，日子（或按时辰）不是吉日默认印（第五轮 G-08 u3；第六轮 G-64：职业版同家用版默认勾上）。 */
// 第八轮 K8-3（z6-T5）：专业版默认不勾（客户看了犯嘀咕），师傅要印再勾；家用版照旧默认勾
export const buyiOn = (c: Pick<Commission, 'home'>, ch: ItemChoice, j: (Pick<AlmanacJudgedData, 'level' | 'zonghe'> & Partial<Pick<AlmanacJudgedData, 'cautions'>>) | null) => buyiAsk(ch, j) && (ch.buyi ?? (!!c.home && !!j && (!isGood(j) || (!!ch.custom && oddDay(j)))));

/** 两版定稿内容一样（不看版次与时间）：不再出新版（第三轮 u1、m2）。 */
const cmpOf = (v: FinalVersion) => JSON.stringify({ ...v, version: 0, at: '', items: v.items.map((i) => ({ ...i, hour: tidyHour(i.hour, i.itemId), zhu: undefined })) }); // N39-13：只是时辰写法换了，不算改动；四柱由日子、时辰定，旧定稿没存
export const sameFinal = (a: FinalVersion, b: FinalVersion) => cmpOf(a) === cmpOf(b);
/**
 * 不取判语也能看出的「和这一版一样」（会员资格还没确认、免费版时用，2026-12-14 交互自查）：用事、日子、时辰、意见、改过的理由与抬头署名都没动。
 * shortcut: 不比生肖、坐山、生日这些（要判语才知道改了以后单子变不变），会员取到判语后照 sameFinal 严格比。
 */
export function sameAsFinal(c: Commission, v: FinalVersion): boolean {
  const its = KE_TYPES[c.type].items.filter((it) => c.items.includes(it.id));
  return its.length === v.items.length && its.every((it, i) => {
    const ch = c.choices[it.id] ?? {};
    const f = v.items[i];
    return f.itemId === it.id && f.date === ch.date && tidyHour(f.hour, it.id) === tidyHour(ch.hour?.trim() ?? '', it.id) && f.note === (ch.note?.trim() ?? '') && (!ch.reasons || JSON.stringify(ch.reasons.map((r) => r.trim()).filter(Boolean).slice(0, 2)) === JSON.stringify(f.clientReasons));
  }) && v.office === c.office.trim() && v.master === c.master.trim() && v.client === c.client.trim() && !!v.home === !!c.home && JSON.stringify(v.print) === JSON.stringify(c.print);
}

type ScheduleNote = Pick<FinalItem, 'itemId' | 'date' | 'hour' | 'note'>;
export function retainedNotes<T extends ScheduleNote>(before: ScheduleNote[], after: T[]): T[] {
  const old = new Map(before.map(it => [it.itemId, it]));
  const changed = before.length !== after.length || after.some(it => {
    const prev = old.get(it.itemId);
    return !prev || prev.date !== it.date || tidyHour(prev.hour, it.itemId) !== tidyHour(it.hour, it.itemId);
  });
  return changed ? after.filter(it => it.note && it.note === old.get(it.itemId)?.note) : [];
}


/** 主事人的称呼（单子上、时辰理由里用）。造葬：竖造是宅主，安葬是亡者或主祭的人（第四轮 G-36）。 */
export const zhuWho = (type: KeTypeId, itemId?: string) => (isShop(type) ? '店主' : type === 'baobao' ? '宝宝' : isZhai(type) ? '宅主' : itemId === 'anzang' || type === 'sangshi' ? '亡者或主祭' : itemId === 'shuzao' ? '宅主' : '主事人');
/** 以女主人为主时两位的称呼（第五轮裁决 27：宅主就是「以谁为主」选的那位）：[填在宅主栏的那位, 女主人]。 */
export const zhaiNames = (c: Pick<Commission, 'type' | 'nvLead'>): [string, string] => (isZhai(c.type) && c.nvLead ? ['男主人', '女主人'] : [zhuWho(c.type), '女主人']);
/** 安葬的亡者或主祭的生年：单独填了用单独的；只择安葬的旧委托用主事人生日。 */
export const wangGzOf = (c: Pick<Commission, 'wangBirth' | 'wangTime' | 'wangTz' | 'zhuBirth' | 'zhuTime' | 'items' | 'jiaZang'>) =>
  (c.wangBirth !== undefined || c.items.includes('shuzao') ? birthGz(...toBeijing(c.wangBirth, c.wangTime, c.wangTz)) : birthGz(c.zhuBirth, c.zhuTime)) || c.jiaZang?.gz;
/**
 * 安葬没填过世的人生日（也没有旧委托的主事人生日）时，按「我家」的主祭算（G-55，创始人 2026-12-09）：页面用这份带 jiaZang 的委托推算、定稿，
 * 存回本机的仍是原委托。home：选日子同一套「我家」对安葬的资料（services/jia.ts zhuFor(jia, 'anzang')）。
 */
export function withJiaZang(c: Commission, home?: Zhu): Commission {
  if (!hasWang(c) || !home?.gz || c.wangBirth || (c.type === 'zaozang' && !c.items.includes('shuzao') && birthGz(c.zhuBirth, c.zhuTime))) return c;
  return { ...c, jiaZang: { gz: home.gz, nv: home.nv, shan: home.shan }, wangRole: '主祭' };
}
/** 主事人在这份委托里的称呼：宝宝用孩子的称呼（G-52），安葬按填的是亡者还是主祭（G-27），入宅看以谁为主。 */
export const mainName = (c: Pick<Commission, 'type' | 'nvLead' | 'zhuName' | 'wangRole'>, itemId?: string) =>
  isZhai(c.type) ? zhaiNames(c)[0] : c.type === 'baobao' ? c.zhuName?.trim() || '宝宝' : itemId === 'anzang' || c.type === 'sangshi' ? c.wangRole ?? '亡者或主祭' : zhuWho(c.type, itemId);
// 打印使用版本里保存的生年，防止改过生日或换了家庭后，把新资料印在旧单上。
const printed = Symbol();
export function forPrint(c: Commission, v: FinalVersion) {
  return {
    ...c, [printed]: v, couple: v.couple, nvLead: v.nvLead, wangRole: v.wangRole,
    family: v.context?.family, zhuName: v.context?.zhuName, pregnant: v.context?.pregnant,
    due: v.context?.due, gongqi: v.context?.gongqi,
  };
}
/** 这一项看的是谁的生年：[称呼, 生年干支][]（婚嫁只有生肖时干支只有地支一位，用「?支」）。 */
export function peopleOf(c: Commission & { [printed]?: FinalVersion }, itemId: string): [string, string][] {
  if (c.type === 'marriage') return ([['新娘', c.couple?.brideGz || (c.couple?.bride ? `?${c.couple.bride}` : '')], ['新郎', c.couple?.groomGz || (c.couple?.groom ? `?${c.couple.groom}` : '')]] as [string, string][]).filter(([, g]) => g);
  const v = c[printed];
  const zang = itemId === 'anzang' || c.type === 'sangshi';
  const main: [string, string | undefined] = [mainName(c, itemId), v ? (zang ? v.wangGz : v.zhuGz) : zang ? wangGzOf(c) : birthGz(c.zhuBirth, c.zhuTime)];
  const nv: [string, string | undefined] = ['女主人', v ? v.nvGz : isZhai(c.type) ? birthGz(c.nvBirth, c.nvTime) : undefined];
  return [main, nv].filter((p): p is [string, string] => !!p[1]);
}
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
/** 这天（日干支）冲到谁的生肖：「新郎（属龙）」（第四轮 G-18、G-08、G-34）。只看日支对冲，不改等级。 */
export const chongWho = (c: Commission, itemId: string, ganzhi: string): string[] =>
  peopleOf(c, itemId)
    .filter(([, g]) => (ZHI12.indexOf(g[1]) + 6) % 12 === ZHI12.indexOf(ganzhi[1]))
    .map(([w, g]) => `${w}（属${animal(g[1])}）`);
/**
 * 核对单「已查」那一句要和同一格上面列的对得上（第二次回归 s3 新发现：上面「✕ 这天冲新郎」「这天刑新娘」，下面又「已查……当天没有冲、刑」）。
 * lines：同一格里其余各条（整年的太岁冲、婚凶年不算当天）。返回上面已说到当天冲、刑的人。
 */
export function dayHits(lines: string[], names: string[]): { chong: string[]; xing: string[] } {
  const day = lines.filter((x) => !/太岁|婚凶年|整年/.test(x));
  return {
    chong: names.filter((w) => day.some((x) => new RegExp(`冲${w}[（的，：]|[和、]${w}[^，；：]{0,16}相冲|${w}[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]命正冲`).test(x))), // 第九轮回归 N8：「男方庚辰命正冲天官」（页面说成「和新郎的出生年正好相冲」）也算列了冲
    xing: names.filter((w) => day.some((x) => new RegExp(`刑${w}[（的，：]|[和、]${w}[^，；：]{0,16}相刑`).test(x))), // 第七轮：同生肖几个人合成「和宅主、外婆（都属虎）」（xphLine）
  };
}
/** 婚嫁「已查新人」那一句：上面已列了冲、刑的不再说「没有」；两样都列了就不写这一句。 */
export const newlywedChecked = (h: { chong: string[]; xing: string[] }, yearNote = false) => {
  const no = [!h.chong.length && '冲', !h.xing.length && '刑'].filter(Boolean);
  return no.length ? `新人的生肖、生年：当天没有${no.join('、')}${yearNote ? '（整年的太岁冲、婚凶年见上面）' : ''}` : '';
};
/** 这天冲到从「我家」带入的其他家人（孩子、长辈；第五轮 G-16）：只提醒，不改候选、不降等。 */
// 第六轮 G-21：开业开店带入的合伙人写「合伙人某某」，不叫「家里的」
// 第十一轮回归 h2：宝宝日课给全家看，「我家」里叫「老公」「老婆」的，单子上写孩子爸爸、孩子妈妈（不印「家里的老公」）
const BABY_KIN: Record<string, string> = { 老公: '孩子爸爸', 丈夫: '孩子爸爸', 先生: '孩子爸爸', 老婆: '孩子妈妈', 妻子: '孩子妈妈', 太太: '孩子妈妈' };
/** 第八轮 D15-7（u5-R7）：签约、开业这类店里的事（share.ts BIZ_EV）不提家里的孩子（同选日子、分享的 kidOff）；别的事原样。 */
export const famFor = <C extends Pick<Commission, 'family'>>(c: C, rule?: string | null): C => (rule && BIZ_EV.has(rule) && c.family?.some((p) => p.kid) ? { ...c, family: c.family.filter((p) => !p.kid) } : c);
export const chongFamilyOf = (c: Pick<Commission, 'family'> & Partial<Pick<Commission, 'type'>>, ganzhi: string): string[] =>
  (c.family ?? []).filter((p) => (ZHI12.indexOf(p.gz[1]) + 6) % 12 === ZHI12.indexOf(ganzhi[1])).map((p) => (p.name === '你' ? `家长（属${animal(p.gz[1])}）` /* fix16 C1-15：旧委托带入的「你」，单子上不叫你 */ : c.type === 'baobao' && BABY_KIN[p.name] ? `${BABY_KIN[p.name]}（属${animal(p.gz[1])}）` : c.type === 'baobao' && /^(爸爸|妈妈|爸|妈)$/.test(p.name) && !p.rel ? `家里长辈${p.name}（属${animal(p.gz[1])}）` /* 第九轮 J7（k12-T4）：宝宝日课里「我家」的长辈爸爸不和孩子爸爸混 */ : p.rel === '合伙人' ? `${partnerLabel(p.name)}（属${animal(p.gz[1])}）` /* 第八轮 K13-3（n4）：不出「合伙人合伙人甲」 */ : `${p.name === p.rel || p.name === '我' /* 第九轮 J7（n1-T3）：本人不加「家里的」 */ ? '' : p.rel ?? '家里的'}${p.name}（属${animal(p.gz[1])}）`));

/** 坐山、朝向的说法（第三轮 n3、u2、m2）：坐山不是朝向；店门不说房子；「年运」改用术语「年克山家」；「今年」写明哪一年（跨立春不混）。 */
export function placeXz(s: string, o: { type: KeTypeId; grave?: boolean; shan?: string; date?: string }): string {
  // 第四轮 G-54：「店门坐酉山」→「店坐酉山（店门朝东）」：坐山说房子、铺子，朝向说门
  const where = o.grave ? '坟' : isShop(o.type) ? '店' : '房子';
  const door = o.grave || !o.shan ? '' : `（${isShop(o.type) ? '店门' : '大门'}朝${menXiang(o.shan).dir}）`;
  const yr = o.date ? `${yearGzOf(o.date)}年` : '今年';
  return s
    .replace(/房子(这个朝向|朝向|坐的那一方（大门背后）)(今年)?/g, (_m, _a, y) => (o.shan ? `${where}坐${o.shan}山${door}` : `${where}的坐山`) + (y ? '，今年' : ''))
    .replace(/今年被这一年的年份五行所克（老书叫「年克山家」）/g, `${yr}年克山家`)
    .replace(/「年运克」/g, '「年克山家」')
    .replace(/今年/g, yr);
}
/** 相主扶山（xz）原话 → 出日课的白话：「我家」里的丈夫、妻子在委托里是宅主（店主、主事人）与女主人。 */
// 选日子那句「这一条整年都在……降一等」出日课不用：候选卡另写降等，没候选时另说原因
// owners：生年干支、生肖的字是谁的（第四轮 G-03、G-10、G-11：「这天和生肖三合」写明是谁）
export const proXz = (x: string, o: Parameters<typeof placeXz>[1] & { owners?: Record<string, string> }) => placeXz(plainXz(x, false, false, { 女主人: o.type === 'marriage' ? '新娘' : '女主人', ...o.owners }).replace(YEAR_TAIL_RE, ''), o).replace(/丈夫/g, zhuWho(o.type)).replace(/妻子/g, '女主人').replace(/新娘（女主人）/g, o.type === 'marriage' ? '新娘' : '女主人');

/**
 * 「只搬进去、不动工就不受影响」一类提醒的整理（第五轮 G-35）：安床、安灶说「只安床」「只安灶」；
 * 同一处坐山同一年的岁破、三煞合成一句，不各写一遍。notes 已是 proXz 后的白话。
 */
export function mergeNotes(notes: string[], itemId: string): string[] {
  const act = itemId === 'anchuang' ? '安床' : itemId === 'anzao' ? '安灶' : '搬进去';
  const NO_WORK = /^只搬进去、不动工就不受影响(（[^）]*」[^）]*）)?：(.+?，)(\S\S年)(.+)$/;
  const groups = new Map<string, { tail: string; parts: string[] }>();
  const out: string[] = [];
  for (const n of notes) {
    const m = NO_WORK.exec(n);
    if (!m) {
      // 第九轮 DB（y1-T3）：合不成一句的（「今年五黄到了房子坐子山」）也先说是什么，再说只搬进去不受影响
      const h = /^只搬进去、不动工就不受影响(（[^）]*」[^）]*）)?：(.+)$/.exec(n);
      out.push(h ? `${h[2]}：只${act}、不动工就不受影响${h[1] ?? ''}` : n.replace(/只搬进去、不动工/g, `只${act}、不动工`));
      continue;
    }
    const k = `\u0000${m[2]}${m[3]}`;
    if (!groups.has(k)) groups.set(k, { tail: m[1] ?? '', parts: [] }), out.push(k);
    groups.get(k)!.parts.push(m[4]);
  }
  const res = [...new Set(out.map((x) => (groups.has(x) ? `${x.slice(1)}${groups.get(x)!.parts.join('、')}：只${act}、不动工就不受影响${groups.get(x)!.tail}` : x)))];
  // 第六轮回归 G-42：安床、安灶不说「要装修请另挑室内装修」（不对题），核对单与页面同一句
  return act === '搬进去' ? res : res.map((x) => x.replace(/（要装修请另挑「室内装修」的日子）/g, ''));
}

/** 整年提醒里「只搬进去（安床、安灶）、不动工就不受影响」这一尾巴（第六轮 G-42：跨年份的几条各带一遍）：先去掉，整段末尾只说一次。 */
const NO_WORK_TAIL = /：?只(?:搬进去|安床|安灶)、不动工就不受影响(?:（[^）]*）)?：?/g;
export const stripNoWork = (x: string) => x.replace(NO_WORK_TAIL, '');
/** 那一句尾巴：安床、安灶不说「要装修请另挑室内装修」（不对题，G-42）。 */
export const noWorkTail = (itemId: string) => (itemId === 'anchuang' ? '只安床、不动工就不受影响' : itemId === 'anzao' ? '只安灶、不动工就不受影响' : '只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）');
/** 整年提醒标题已说「不降等」，句里不再说（第六轮 G-43）。 */
export const yearNoteSay = (x: string) => stripNoWork(x).replace(/（只提醒，不降等；/g, '（').replace(/（只提醒，不降等）/g, '');

/** 委托里某人的生年干支：生日、时刻照出生地写，先换成北京时间再按立春分年（第四轮 O-11）。 */
export const gzOfBirth = (c: Pick<Commission, 'zhuBirth' | 'zhuTime' | 'zhuTz' | 'nvBirth' | 'nvTime' | 'nvTz'>, k: 'zhu' | 'nv') => birthGz(...toBeijing(c[`${k}Birth`], c[`${k}Time`], c[`${k}Tz`]));

/**
 * 海外按当地钟点（第二次回归 O-02；与时辰盘、服务器 tz 同一换算，D-0021 第 30 点）：当地比北京差多少分钟（美洲为负）。
 * 出日课页面按办事地设（services/api tzOf；选了「按北京时间」或在东八区就是 0）；默认 0＝北京时间，测试与旧调用不变。
 */
let jieShift: (date: string) => number = () => 0;
export const setJieShift = (f: (date: string) => number) => void (jieShift = f);
/** 交节在当地这一天的第几分钟（<0：当地这天开始前已交；≥1440：当地这天过完才交）。 */
const jieMinOf = (date: string, s: Parameters<typeof jieHm>[0]) => { const [h, m] = jieHm(s); return h * 60 + m + jieShift(date); };
const hm2 = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; // D-0037 追加：钟点写「22:10」
/** 当地 date 这天第 min 分钟是北京的哪一刻（年柱、月柱按这一刻对节气）。 */
const bjSolar = (date: string, min: number) => {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, 0, min - jieShift(date)));
  return Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0);
};
const solarOf = (date: string, h = 12) => {
  const [y, m, d] = date.split('-').map(Number);
  return Solar.fromYmdHms(y, m, d, h, 0, 0);
};
/** 这天所属的年干支（立春当天起算新年，与规则口径一致）。 */
export const yearGzOf = (date: string): string => solarOf(date).getLunar().getYearInGanZhiByLiChun();

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/** 日课手填钟点按当地时间解读。23 点涉及子时跨日，须由用户明确选子时。 */
export function proTime(value: string) {
  const h = value.trim().replace(/時/g, '时').replace(/點/g, '点');
  const named = /^([子丑寅卯辰巳午未申酉戌亥])时/.exec(h)?.[1];
  if (named) {
    if (/[子丑寅卯辰巳午未申酉戌亥]时/.test(h.slice(2))) return null;
    const mid = ZHI.indexOf(named) * 2;
    const range = /(\d{1,2})\s*[-–—至]\s*(\d{1,2})\s*点/.exec(h);
    if (range && (+range[1] !== (mid + 23) % 24 || +range[2] !== mid + 1)) return null;
    const hm = clockIn(h, named);
    if (!hm && /\d\s*[:：点]\s*\d/.test(h)) return null;
    return { zhi: named, hm };
  }
  const clock = /^(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2}|十[一二]?|[零一二两兩三四五六七八九])(?:[:：]([0-5]\d)|点(半|[0-5]?\d分?|整)?)$/.exec(h);
  if (!clock) return null;
  const [, period, raw, minutes, suffix] = clock;
  if (!period && !/^\d+$/.test(raw)) return null;
  let hr = /^\d+$/.test(raw) ? +raw : '零一二三四五六七八九十'.indexOf(raw.replace(/[两兩]/, '二'));
  if (raw === '十一' || raw === '十二') hr = raw === '十一' ? 11 : 12;
  if (period) {
    if (period === '中午') {
      if (hr !== 11 && hr !== 12) return null;
    } else {
      if (hr > 11 || (!hr && period !== '凌晨')) return null;
      if (['下午', '傍晚', '晚上'].includes(period)) hr += 12;
    }
  }
  if (hr >= 23) return null;
  const min = suffix === '半' ? 30 : Number(minutes ?? suffix?.replace(/[分整]/, '') ?? 0);
  return { zhi: ZHI[Math.floor((hr + 1) / 2)], hm: [hr, min] as [number, number] };
}
/**
 * 四柱（第三轮 u2、m2、n3）：时柱按五鼠遁取这一天的时辰（子时取这天的子时，与推荐时辰一致）；时辰没定只写到日，年月按规则口径（立春、交节当天起算）。
 * 第四轮 O-08：定了时辰的，年柱、月柱按这个时辰的时刻（取时辰正中）对交节、立春——交节前的时辰仍是上个月、立春前仍是上一年。
 * 手打繁体「時」也认（第四轮 C-24）。
 */
/** old：2026-12-23 以前定稿的单子没存四柱，重印照那时的写法（先写交节以前的月）。 */
export function siZhu(date: string, hour = '', old = false): string {
  const { zhi, hm } = proTime(hour) ?? {};
  // 第五轮 G-51：手填了钟点（「亥时（22:30 以后）」）按这个钟点对交节；钟点不在这个时辰里的不认
  const ymd3 = date.split('-').map(Number) as [number, number, number];
  const l = (hm ? Solar.fromYmdHms(...ymd3, hm[0], hm[1], 0) : solarOf(date, zhi ? ZHI.indexOf(zhi) * 2 : 12)).getLunar();
  // 第二次回归 O-02：海外按当地钟点——日柱、时柱按当地这天这个时辰，年柱、月柱按同一刻（北京）对节气
  const sh = jieShift(date);
  const ab = zhi && sh ? bjSolar(date, hm ? hm[0] * 60 + hm[1] : ZHI.indexOf(zhi) * 120).getLunar() : l;
  // 第六轮 G-68：时辰没定、这天又交节换月的，月柱（立春还有年柱）写明交节前后各是哪个
  const jq = zhi ? null : l.getCurrentJieQi();
  const jm = jq && JIE_MONTH[jq.getName()] ? jieMinOf(date, jq.getSolar()) : -1;
  if (jq && jm >= 0 && jm < 1440) {
    const a = (sh ? bjSolar(date, 30) : Solar.fromYmdHms(...ymd3, 0, 30, 0)).getLunar();
    const b = (sh ? bjSolar(date, 1410) : Solar.fromYmdHms(...ymd3, 23, 30, 0)).getLunar();
    const [ya, yb] = [a.getYearInGanZhiExact(), b.getYearInGanZhiExact()];
    if (old) return `${ya}年 ${a.getMonthInGanZhiExact()}月（${sh ? '当地 ' : ''}${hm2(jm)} 交${jq.getName()}以后为${ya === yb ? '' : `${yb}年`}${b.getMonthInGanZhiExact()}月） ${l.getDayInGanZhi()}日`;
    // N40-7：这天的吉神、宜忌都按交节以后的新月算，月柱也先写新月，交节以前的放括号里
    return `${yb}年 ${b.getMonthInGanZhiExact()}月（${sh ? '当地 ' : ''}${hm2(jm)} 交${jq.getName()}，以前为${ya === yb ? '' : `${ya}年`}${a.getMonthInGanZhiExact()}月） ${l.getDayInGanZhi()}日`;
  }
  // 海外当地整天都在交节以后（以前）：月柱按当地这一天的那一刻
  const ow = !zhi && jq && JIE_MONTH[jq.getName()] && sh ? bjSolar(date, 720).getLunar() : null;
  const [y, m] = ow ? [ow.getYearInGanZhiExact(), ow.getMonthInGanZhiExact()] : zhi ? [ab.getYearInGanZhiExact(), ab.getMonthInGanZhiExact()] : [l.getYearInGanZhiByLiChun(), l.getMonthInGanZhi()];
  return [`${y}年`, `${m}月`, `${l.getDayInGanZhi()}日`, zhi ? `${l.getTimeInGanZhi()}时` : ''].filter(Boolean).join(' ');
}
/** 三刑（子卯、寅巳申、丑戌未；辰午酉亥自刑不算）。 */
const XING2: Record<string, string> = { 子: '卯', 卯: '子', 寅: '巳申', 巳: '寅申', 申: '寅巳', 丑: '戌未', 戌: '丑未', 未: '丑戌' };
/**
 * 日课四柱之间互冲、互刑（1.31.0，D-0027 第 5 条，候选 S1-15；《剋择讲义》书页 47、51）：定了时辰才看，师傅核对单提醒一句，等级不改。
 * 例：甲戌年辛未月——戌刑未；庚子日己卯时——子刑卯。
 */
export function siZhuClash(date: string, hour = '', old = false): string {
  const zs = siZhu(date, hour).split(' ');
  if (zs.length !== 4 || !/时$/.test(zs[3])) return '';
  const names = ['年', '月', '日', '时'];
  const out: string[] = [];
  for (let i = 0; i < 4; i++)
    for (let k = i + 1; k < 4; k++) {
      const [a, b] = [zs[i][1], zs[k][1]];
      if ((ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b)) out.push(`${names[i]}${a}${names[k]}${b}相冲`);
      else if (!old && (a + b) === '巳申' || !old && (a + b) === '申巳') out.push(`${names[i]}${a}${names[k]}${b}合中带刑`); // N39-11：巳申是六合，也相刑
      else if (XING2[a]?.includes(b)) out.push(`${names[i]}${a}${names[k]}${b}相刑`);
    }
  // 第八轮 K14-5（m2-T4、k23-T5）：只有相冲说相冲、只有相刑说相刑，不前后各讲一样
  const chong = out.some((x) => x.endsWith('相冲'));
  const xing = out.some((x) => x.endsWith('相刑'));
  return out.length ? `四柱之间${out.join('、')}：${[chong && '旧书说择日四柱不可互冲', xing && '相刑旧书说要有贵人、六合来解', out.some((x) => x.endsWith('合中带刑')) && '巳申是六合，也相刑'].filter(Boolean).join('；')}` : '';
}
/** 时辰里手填的钟点（22:30、22点30分）：在这个时辰的两个钟头里才认（子时 23 点起算这一天的，取不了前一天，不认 23 点）。 */
function clockIn(hour: string, zhi: string): [number, number] | null {
  const m = /(\d{1,2})\s*(?:[:：]|[点點])\s*(\d{1,2})/.exec(hour);
  if (!m) return null;
  const [h, mi] = [Number(m[1]), Number(m[2])];
  const i = ZHI.indexOf(zhi);
  const ok = mi < 60 && (i === 0 ? h === 0 : h === 2 * i - 1 || h === 2 * i);
  return ok ? [h, mi] : null;
}
/** 冲某煞某方：「冲猴（戊申）煞北」。 */
export function chongSha(date: string): string {
  const l = solarOf(date).getLunar();
  return `冲${chongAnimal(l.getDayInGanZhi())}（${l.getDayChongGan()}${l.getDayChong()}）煞${l.getDaySha()}`;
}
const gzIdx = (gz: string) => [...Array(60).keys()].find((k) => '甲乙丙丁戊己庚辛壬癸'[k % 10] + ZHI[k % 12] === gz) ?? 0;
/**
 * 单子上的冲煞一句（第三轮 G-06）：「冲马（庚午）煞南，属马 38、98 岁者当天宜谨慎」。
 * 岁数是虚岁：生在所冲干支那一年、到办事这天所在的年（立春为界）的岁数；第五轮 G-74 再大一轮（60 岁）的也列；第八轮 R12-2 起到 90 岁为止，和今日页、落地页同一截断。
 * 第五轮 G-69：和选日子、分享同一口径，不说「回避」。
 */
// 第八轮 K13-4、R12（k18-T8、x19-T2、w5-T2、w2-T5）：和今日页同一套——正冲按天克地冲列两个干支（leafExplain zhengOf），九十岁以上不列
export function chongLine(date: string): string {
  const l = solarOf(date).getLunar();
  const zs = zhengOf(l.getDayInGanZhi());
  const yIdx = gzIdx(yearGzOf(date));
  const ages = zs.flatMap((gz) => { const a = ((yIdx - gzIdx(gz) + 60) % 60) + 1; return [a, a + 60]; }).filter((a) => a <= 90).sort((a, b) => a - b);
  return `冲${chongAnimal(l.getDayInGanZhi())}（${zs.join('、')}正冲），煞${l.getDaySha()}${ages.length ? `，属${chongAnimal(l.getDayInGanZhi())} ${ages.join('、')} 岁者当天宜谨慎` : ''}`;
}

const CN_DIGIT = '〇一二三四五六七八九';
const cnN = (n: number) => (n <= 10 ? '〇一二三四五六七八九十'[n] : n < 20 ? `十${CN_DIGIT[n % 10]}` : `${CN_DIGIT[Math.floor(n / 10)]}十${n % 10 ? CN_DIGIT[n % 10] : ''}`);
/** 竖排红单的公历日期用汉字（数字竖排难认）：二〇二七年三月十五日。 */
export const cnDate = (date: string) => {
  const [y, m, d] = date.split('-');
  return `${[...y].map((x) => CN_DIGIT[Number(x)]).join('')}年${cnN(Number(m))}月${cnN(Number(d))}日`;
};
/** 竖排里的阿拉伯数字改汉字（第四轮 G-15：「1 1 岁」「7–9 点」竖排一字一行或横躺）：百以内读作十一、二十七，长的逐位写；「7–9」写「七至九」。 */
export const cnNums = (s: string) =>
  s
    // 第七轮 C11（x20）：备注里的「頭七 12/14」写成「頭七　十二月十四日」（原来空格被吃掉、连成「頭七十二/十四」）
    .replace(/(\s*)(?:(\d{4})\/)?(\d{1,2})\/(\d{1,2})(?!\d)/g, (_m, sp: string, y: string | undefined, mo: string, d: string) => `${sp ? '　' : ''}${y ? `${[...y].map((x) => CN_DIGIT[Number(x)]).join('')}年` : ''}${cnN(Number(mo))}月${cnN(Number(d))}日`)
    .replace(/\s*(\d{1,2}):(\d{2})\s*/g, (_m, h: string, m: string) => `${cnN(Number(h))}点${Number(m) ? `${cnN(Number(m))}分` : '整'}`)
    .replace(/(\d+)\s*[–-]\s*(\d+)(?=\s*点)/g, '$1至$2')
    .replace(/\s*(\d+)\s*/g, (_m, n: string) => (n.length <= 2 ? cnN(Number(n)) : [...n].map((x) => CN_DIGIT[Number(x)]).join('')));
/** 民国纪年（第四轮 G-40：台湾红单习惯印民国年）：民國一一六年；arabic 给横排用：民国116年（第五轮 G-58）。 */
export const minguo = (date: string, arabic = false) => `民国${[...String(Number(date.slice(0, 4)) - 1911)].map((x) => (arabic ? x : CN_DIGIT[Number(x)])).join('')}年`;

const JIE_MONTH: Record<string, string> = { 立春: '正月（寅月）', 惊蛰: '二月（卯月）', 清明: '三月（辰月）', 立夏: '四月（巳月）', 芒种: '五月（午月）', 小暑: '六月（未月）', 立秋: '七月（申月）', 白露: '八月（酉月）', 寒露: '九月（戌月）', 立冬: '十月（亥月）', 大雪: '十一月（子月）', 小寒: '十二月（丑月）' };
const MONTH_ORDER = Object.keys(JIE_MONTH);
/**
 * 交节、中气时刻（第三轮 O-02、O-03、O-06、O-07）：注明北京时间，按秒四舍五入到分；中气注明不换月。
 * 第四轮 O-01、O-03、A-28：钟点和选日子、时辰盘同一个（jiaojie.ts jieClock）；不再说「这天整天按某月」，写明交节以前是哪几个时辰、仍属哪个月。
 */
export function jieText(date: string): string {
  const jq = solarOf(date).getLunar().getCurrentJieQi();
  if (!jq) return '';
  const s = jq.getSolar();
  const name: string = jq.getName();
  const mon = JIE_MONTH[name];
  if (!mon) return `${jieClock(s)} 交${name}（中气，不换月）`;
  const prev = `${name === '立春' ? '上一年的' : ''}${JIE_MONTH[MONTH_ORDER[(MONTH_ORDER.indexOf(name) + 11) % 12]]}`;
  // 第五轮 G-73：不再列「交节以前的子时到亥时（亥时有一部分在交节以后）」，直说几点以前
  // 第三次回归 t1 新发现 4：当地整天在交节以前的，写明日子照北京时间、时辰照当地钟点，不然「日子按新月、时辰按旧月」读着绕
  // 第二次回归 O-02：海外按当地钟点说（与时辰盘同一时区）；当地整天都在交节以后（以前）的直说
  const jm = jieMinOf(date, s);
  const sh = !!jieShift(date);
  const tail = !sh ? `当天 ${hm2(jm)} 以前仍属${prev}` : jm < 0 ? '当地这一整天都在交节以后' : jm >= 1440 ? `当地这一整天的时辰都还在交节以前，时辰仍按${prev}看（日子照北京时间换月，时辰照当地钟点）` : `当地当天 ${hm2(jm)} 以前仍属${prev}`;
  return `${jieClock(s)} 交${name}：日子按${name === '立春' ? '新一年的' : ''}${mon}论；${tail}`;
}
/** 定的时辰整个在交节以前（手填了钟点的按钟点）：true。没定时辰、不是换月的交节日、跨着交节或在交节以后：false。 */
export function preJieHour(date: string, hour = ''): boolean {
  const { zhi, hm } = proTime(hour) ?? {};
  const jq = zhi ? solarOf(date).getLunar().getCurrentJieQi() : null;
  if (!zhi || !jq || !JIE_MONTH[jq.getName()]) return false;
  const i = ZHI.indexOf(zhi);
  // 第二次回归 O-02：海外的时辰是当地钟点，交节也换成当地这一天的第几分钟再比
  return (hm ? hm[0] * 60 + hm[1] : i === 0 ? 59 : (2 * i + 1) * 60 - 1) < jieMinOf(date, jq.getSolar());
}
/**
 * 定在交节以前的时辰：这天的等级、理由按上个月这天（服务器 jieOld；1.26.0，D-0022 第 1 点，G-42：子时在交惊蛰前，
 * 核对单与客户单不再印新月才有的「月德」）。没有 jieOld、时辰不在交节前的照旧。
 */
export function byHour<T extends Pick<AlmanacJudgedData, 'level' | 'reasons' | 'zonghe' | 'jieOld'>>(j: T, date: string, hour = ''): T {
  // 第六轮 G-32：建除也按上个月（「危日」是新月的建除，交节前按旧月是「成日」）
  return j.jieOld && preJieHour(date, hour) ? { ...j, level: j.jieOld.level, reasons: j.jieOld.reasons, zonghe: j.jieOld.zonghe, ...('jianchu' in j ? { jianchu: oldJianchu(date) } : {}) } : j;
}
const JIANCHU = '建除满平定执破危成收开闭';
/** 交节当天、交节以前那一段的建除（按上个月的月建；第六轮 G-32）。 */
export function oldJianchu(date: string): string {
  const l = solarOf(date, 0).getLunar();
  return JIANCHU[(ZHI.indexOf(l.getDayZhi()) - ZHI.indexOf(l.getMonthZhiExact()) + 12) % 12];
}

/**
 * 客户单上的交节提醒（第四轮 G-20）：只在换月的交节日印。钟点同 jieClock（第四轮 O-01）。
 * 第五轮 G-41：时辰没定的不再说「时辰请定在交节以后」（交节以后的时辰这天也可能不合适），只说交节前后按不同的月算（单子另印「时辰另定」）；
 * G-51：定了的时辰跨着交节、又没写几点的，说一句月柱以交节为准。
 */
export function jieClient(date: string, hour = ''): string {
  const jq = solarOf(date).getLunar().getCurrentJieQi();
  if (!jq || !JIE_MONTH[jq.getName()]) return '';
  const head = `这天${jieClock(jq.getSolar())} 交${jq.getName()}`;
  const jm = jieMinOf(date, jq.getSolar()); // 海外按当地钟点（第二次回归 O-02）
  if (jm < 0 || jm >= 1440) return head; // 海外当地整天都在交节以后（以前），不说「交节前后按不同的月份」
  if (!hour.trim()) return ''; // 2026-12-18：时辰没定的，四柱那行已写「X时交Y，以前为Z月」，不再说第二遍
  const { zhi, hm } = proTime(hour) ?? {};
  const i = zhi ? ZHI.indexOf(zhi) : -1;
  // 子时这一天的从前一天 23 点起，交节在 0–1 点之间才算跨
  const [a, b] = i === 0 ? [-60, 60] : [(2 * i - 1) * 60, (2 * i + 1) * 60];
  const span = i >= 0 && a < jm && jm < b && !hm;
  return span ? `${head}，${zhi}时跨着交节：交节以前的那一段仍属上个月，四柱的月柱以交节为准` : head;
}

/** 「春不作东门」一类：只在门朝那一方时提醒；没选朝向不提醒（门的朝向＝坐山的对面；第三轮 u2、u5、m3）。 */
const MEN_FANG: Record<string, string> = { 东: '甲卯乙', 南: '丙午丁', 西: '庚酉辛', 北: '壬子癸' };
export function menSeasonShown(caution: string, shan?: string): boolean {
  const m = /^[春夏秋冬]不作([东南西北])门/.exec(caution);
  if (!m) return true;
  return !!shan && MEN_FANG[m[1]].includes(SHAN_RING[(SHAN_RING.indexOf(shan) + 12) % 24]);
}

const GZ_HEAD = /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]日/;
/** 两日比较：理由去掉各自的日干支再比（「庚寅日在…之列」与「壬寅日在…之列」是同一条理由；第三轮 y2）。 */
export function splitReasons(a: string[], b: string[]): { common: string[]; onlyA: string[]; onlyB: string[] } {
  const key = (r: string) => r.replace(GZ_HEAD, '');
  const kb = new Set(b.map(key));
  const ka = new Set(a.map(key));
  return { common: a.filter((r) => kb.has(key(r))), onlyA: a.filter((r) => !kb.has(key(r))), onlyB: b.filter((r) => !ka.has(key(r))) };
}

/** 客户单不体面的理由：九星长句、大利月、名字带「煞」「杀」的（第三轮 G-09，m1、m2、m5）。 */
const UGLY = /煞|杀|利月|九星/;
/**
 * 客户单理由的建议（第三轮 G-09，不印等级）：最多两条，先吉神（天德、月德、天赦、天愿、三合、六合之类），
 * 再《玉匣记》名单理由（去掉它自己的「上吉」「次吉」），再黄道、值日宿；都没有才说几部古书说可以。师傅可删改。
 */
export function clientReasons(j: Pick<AlmanacJudgedData, 'level' | 'reasons' | 'zonghe'> & Partial<Pick<AlmanacJudgedData, 'ji' | 'cautions'>> & { date?: string }): string[] {
  const z = j.zonghe;
  const shen = (z?.why ?? []).flatMap((w) => /^大吉神：(.+)$/.exec(w)?.[1].split('、').filter((n) => !UGLY.test(n)) ?? []);
  const out = [
    // 第四轮 G-46：「古书说能化解不吉」让客户以为这天有不吉，客户单只说吉神
    ...(shen.length ? [`这天有${shen.join('、')}吉神`] : []),
    // 吉神已在上一句说过的不再说（第四轮 G-48：「这天有月德合吉神」「这天有月德合（嫁娶宜用的吉神）」）
    ...(j.level !== '忌' ? j.reasons.map((r) => plainYxj(r).replace(/，[^，]*?(上吉|次吉)$/, '')).filter((r) => !/^这天有([^，；（]+)/.exec(r)?.[1].split('、').every((n) => shen.includes(n))) : []),
    // 第四轮 G-42：黄道日不等于吉日，写明值的是哪位黄道神
    ...(z ? plainZonghe(z).good.filter((l) => !l.startsWith('这天逢')).map((l) => (l === '这天是黄道日' ? (j.date ? `这天值${solarOf(j.date).getLunar().getDayTianShen()}黄道` : '这天是黄道日') : l)) : []),
  ].filter((l) => l && !UGLY.test(l) && !suClash(l, j));
  // N39-3、N40-6：客人拿到的单子默认只印好的，没有第二条就空着；哪几部书说不宜留在核对单
  return out.length || z?.no.length || !z?.yes.length ? out.slice(0, 2) : [plainVotes(z)];
}

/**
 * 「值日的娄宿古书说吉利」是一般的说法；这件事自己的歌诀忌这个宿（造床忌宿歌、上梁忌七星等）时，对这件事不算（第五轮 G-08 y2）。
 * 冲突返回 true。
 */
export function suClash(line: string, j: Partial<Pick<AlmanacJudgedData, 'ji' | 'cautions'>>): boolean {
  const su = /值日的(\S)宿古书说吉利/.exec(line)?.[1];
  return !!su && [...(j.ji ?? []), ...(j.cautions ?? [])].some((x) => /忌/.test(x) && x.includes(`（今日${su}宿）`));
}
/** fix16 C2-29：「夏天不宜造南门（大门朝南的才要留意）」在日课单上按自家大门朝向说清（选了朝向才换）。 */
export const doorSay = (s: string, shan?: string, shop = false) =>
  shan ? s.replace(/（大门朝(\S)的才要留意）/, (_m, f: string) => `（${shop ? '店门' : '大门'}朝${menXiang(shan).dir}，${menXiang(shan).dir.includes(f) ? '正要留意' : '不碍事'}）`) : s;
/** fix16 C2-10：相合（禄、贵人……）那一句后面说清升没升（同「为什么」）：升了的「（升一等）」，和「（降一等）」对得上；几部书已是上吉的「不再往上升」；不吉的日子不升等。 */
export const xzGoodTail = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe' | 'ji'>) =>
  // 第八轮 T4.1（w10-T4、u3-T3、k12-T3）：不说「不再往上升」「相合不升等」这类讲算法的话
  ((st) => (st.some((x) => x.includes('不再往上升')) ? (tierOf(j) === '上吉' ? '（几部书合看本来就是「上吉」）' : `（本来是「上吉」；这天另有不利，相抵后是「${tierOf(j)}」）`) : st.some((x) => /很合.*，升一等成「/.test(x)) ? '，所以更好' /* 第八轮二轮 pro#5（T2.3、T4.1）：不说「算高一等」，同选日子「所以更好」 */ : !isGood(j) ? '（但抵不过这天的不利）' : ''))(tierTrace(j).steps);

/** 第八轮 X8-2（z2-T5）：前一句以括号收尾、后一句又以括号起头的，合进一个括号（「（也算相破）（好上加好，算高一等）」→「（也算相破，好上加好，算高一等）」）。 */
export const joinParen = (a: string, b: string) => (a.endsWith('）') && b.startsWith('（') ? `${a.slice(0, -1)}，${b.slice(1)}` : a + b);

type DayLike = Pick<AlmanacJudgedData, 'date' | 'zonghe'> & { cautions?: string[] };
const lcOf = (y: number): string => Solar.fromYmd(y, 3, 1).getLunar().getJieQiTable()['立春'].toYmd();
/** 候选为 0 天时的真正原因（第三轮 u2、m2、u5）：日子都已过去；或整段都犯的年份忌（岁破、三煞、年克、太岁冲）；否则说几天各是什么等级。 */
/** later：服务器往后找到的最近一天（丧事）；在下一个立春以后的，不说「换年后再看」（回归 F-83）。 */
export function noCandWhy(days: DayLike[], today: string, o: { type: KeTypeId; grave?: boolean; shan?: string; later?: string | null; nextDown?: { year: number; why: string[] } | null }): string {
  if (!days.length) return '';
  const future = days.filter((d) => d.date >= today);
  if (!future.length) return '所看月份的日子都已经过去了，请把「从哪个月起」改到本月或以后。';
  const yearOf = (d: DayLike) => [
    ...[...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].filter((x) => /今年逢|太岁\S冲本命/.test(x)).map((x) => proXz(x, { ...o, date: d.date })),
    ...(d.zonghe?.why ?? []).filter((w) => w.startsWith('今年（')).map((w) => w.replace(/^今年（\S年）/, `${yearGzOf(d.date)}年`).replace(/，降一等$/, '')),
  ];
  const lists = future.map(yearOf);
  // 第二次回归 s3（k14）：等级够、但这件事一般办的钟点里没有能用时辰的不当候选（1.27.0，C-08），也要说出来，免得以为只差整年的讲究
  const noHour = future.filter((d) => TIERS.indexOf(d.zonghe?.tier ?? '凶') <= 2 && noHourDay({ cautions: d.cautions ?? [] }));
  const span = noHour.map((d) => /这件事一般在 ?([^办]+?) ?办/.exec((d.cautions ?? []).find((x) => LATE_RE.test(x)) ?? '')?.[1]).find(Boolean);
  const tiers = [...new Set(noHour.map((d) => d.zonghe!.tier))].map((t) => `「${t}」`).join('、');
  const hourNote = noHour.length ? `另有 ${noHour.length} 天（${noHour.slice(0, 3).map((d) => md(d.date)).join('、')}${noHour.length > 3 ? '等' : ''}）等级是${tiers}，但${span ? `这件事一般在 ${span}办，这段时间里` : '这件事一般办的钟点里'}没有能用的时辰，所以不列；要在别的钟点办的，可以自定日期。` : '';
  // 每一天都犯的才算整段的原因（跨立春时前后两年各自算）
  const byYear = new Map<string, string[][]>();
  future.forEach((d, i) => byYear.set(yearGzOf(d.date), [...(byYear.get(yearGzOf(d.date)) ?? []), lists[i]]));
  const perYear = [...byYear.values()].map((ls) => ls[0].filter((x) => ls.every((l) => l.includes(x))));
  // 第八轮 K7-2（m3-B2）：跨立春时每一年都有整年的原因才算整段的原因；只有立春前几天那一年有的，不拿来说整段
  const all = perYear.every((x) => x.length) ? perYear.flat() : [];
  // 第八轮 T4.2（w6-T2）：只看一两个月的，不说「这几个月」
  const nm = new Set(days.map((d) => d.date.slice(0, 7))).size;
  const inSpan = nm === 1 ? '这个月' : nm === 2 ? '这两个月' : '这几个月';
  if (all.length) {
    // 第四轮 G-53：整年都犯的，说到哪一天以后才不犯（下一个立春）
    const last = future[future.length - 1].date;
    const lc = lcOf(Number(last.slice(0, 4))) > last ? lcOf(Number(last.slice(0, 4))) : lcOf(Number(last.slice(0, 4)) + 1);
    const yearly = [...byYear.keys()].length === 1;
    // 第五轮 F-42：下一年可能又犯别的（如岁破），不说「以后就不犯」
    // 第五轮裁决 37（G-66）：说法不吓人——是整年的讲究，不是这些天本身不好
    // 回归 F-29、F-83：「坟坐子山，」「店坐子山（店门朝南），」这类同一个开头只说一次
    const items = [...new Set(all)];
    const head = /^[^，]+，/.exec(items[0])?.[0];
    // 第七轮 k11：整年的讲究只是降一等（婚凶年、太岁冲新人等，不是不宜）的，往后看还会有降一等后仍到「次吉」的日子，不叫人等到换年
    const vetoed = new Set(future.flatMap((d) => (d.zonghe?.xz?.veto ?? []).filter((x) => /今年逢|太岁\S冲本命/.test(x)).map((x) => proXz(x, { ...o, date: d.date }))));
    if (!items.some((x) => vetoed.has(x))) {
      const sd = head && items.length > 1 && items.every((x) => x.startsWith(head)) ? `${head}${items.map((x) => x.slice(head.length)).join('；')}` : items.join('；');
      // fix16 C1-25：服务器找到的最早一天已过了立春（换年），不再说「不用等到换年」
      // 第八轮 K6-2（x6-B3）、K7-3（k23-B3）：不说往后的是「次吉」（服务器给的最早一天可能只是「平」），也不说「换年以后」，直接给最早那天
      const tail = o.later ? '最早能办的日子见下面' : '可以再往后看看，不用等到换年';
      // 补做2（z12-A2）：连「平」都没有的（年克再加这些天本身的不利），不说「没有一天到次吉」（读着像有「平」可退）
      const anyFlat = future.some((d) => d.zonghe?.tier === '平');
      return `${inSpan}里，${sd}：这一年办都要差一些（不是不能办），${anyFlat ? '所以没有一天到「次吉」以上' : '加上这些天本身的不利，没有一天到「平」以上'}；${tail}。${hourNote}`;
    }
    // 第九轮 J3（m3-B6）：只降一等的（年克山家等）不列进「挑不出」的原因，只说真正挡住的那几条
    const hard = items.filter((x) => vetoed.has(x));
    const said = head && hard.length > 1 && hard.every((x) => x.startsWith(head)) ? `${head}${hard.map((x) => x.slice(head.length)).join('；')}` : hard.join('；');
    // 第七轮 R15（w6）：换年后又犯的（年克山家等）点名，和选日子同一说法；最早的日子见下面按钮
    // 第八轮二轮 pick#10（R9-2）：换年后又犯的，前面已按那一年说过的（「丁未年年克山家」）不再说第二遍
    const nGz = o.nextDown ? yearGzOf(`${o.nextDown.year}-06-01`) : '';
    const nx = [...new Set((o.nextDown?.why ?? []).map((w) => (/今年逢(.+?)（/.exec(w)?.[1] ?? '').replace(/^坐三煞$/, '三煞')))].filter((x) => x && !items.some((y) => y.includes(`${nGz}年`) && y.includes(x)));
    const after = o.later && o.later >= lc ? (nx.length ? `；${o.nextDown!.year} 年（立春起）又犯${nx.join('、')}${o.grave ? '' : '（差一些）'}，最早能办的日子见下面` : (o.nextDown?.why ?? []).some((w) => /今年逢/.test(w)) ? '；最早能办的日子见下面' /* 换年后犯的前面已说过 */ : '；换年后仍有讲究，最早能办的日子见下面') : o.later ? '；最早能办的日子见下面' : yearly ? `；到${yearGzOf(lc)}年立春（${Number(lc.slice(0, 4))}年${md(lc)}）换年后再看，那时可能另有讲究` : '，可以再往后看';
    return `${inSpan}里，${said}：这是整年的讲究，不是这些天本身不好，只是按它挑不出日子${after}。${hourNote}`;
  }
  const n = (t: string) => future.filter((d) => d.zonghe?.tier === t).length;
  const parts = (['平', '凶', '大凶'] as const).map((t) => (n(t) ? `${t} ${n(t)} 天` : '')).filter(Boolean);
  return `${inSpan}诸书合看，没有一天到「次吉」以上（${parts.join('、') || '都不宜'}），可以再往后看。${hourNote}`;
}

/**
 * D-0037 Q9 A（创始人 2026-12-19，v15、x4）：安门维持看房子（店）坐山；所看的日子每一天都因坐山逢今年三煞挑不出时，卡上直说「房子坐酉山，今年犯三煞，
 * 装大门要等明年」（入宅、拜神入伙排在装门之后，也跟着等）。不改判定。不是这种情况的给空。
 */
/** 第三十批 7-1：候选的那一年不是眼下这一年（年底排明年立春以后的日子）的，不说「今年」「明年」，写明哪一年、等到哪年立春。[这一年, 等到, 跟着等到] */
export const shaYears = (date: string, today: string): [string, string, string] => {
  if (yearGzOf(date) === yearGzOf(today)) return ['今年', '明年', '明年'];
  const y = Number(date.slice(0, 4));
  return [`${yearGzOf(date)}年`, ` ${date >= lcOf(y) ? y + 1 : y} 年立春以后`, '到那时'];
};
export function shaWait(days: DayLike[], today: string, o: { shop?: boolean; ruzhai?: boolean } = {}): string {
  const fut = days.filter((d) => d.date >= today);
  const shanOf = (d: DayLike) => (d.zonghe?.xz?.veto ?? []).map((x) => /^房子坐向（(\S+?)山）今年逢(?:坐|兼向)?三煞/.exec(x)?.[1]).find(Boolean);
  if (!fut.length || !fut.every(shanOf)) return '';
  const home = o.shop ? '店' : '房子';
  const sh = shanOf(fut[0])!;
  const [yr, till, too] = shaYears(fut[0].date, today);
  return `${home}坐${sh}山（${o.shop ? '店' : '大'}门朝${menXiang(sh).dir}），${yearGzOf(fut[0].date)}年犯三煞：按坐山算，${yr === '今年' ? '今年' : '这一年'}不宜装${o.shop ? '店' : '大'}门，要等${till}${yr === '今年' ? '（立春以后）' : ''}${o.ruzhai ? `；要先装好门再${o.shop ? '拜神入伙' : '入宅'}的，也跟着等${too}（下面的${o.shop ? '拜神入伙' : '入宅'}先没算装门，照常排）` : ''}。这是整年的讲究，不是这些天本身不好`;
}

/** 重印：总是按定稿快照，注明与现行规则是否一致。 */
export function reprintNote(v: FinalVersion, current = RULESET_TAG): string | null {
  return v.ruleset === current ? null : '重印按定稿时的内容，不重新挑日子。';
}

/** 用事先后（只提醒，不否决、不改候选）：[先, 后, 可否同日, 提醒]。 */
const ORDER: Record<KeTypeId, [string, string, boolean, string][]> = {
  marriage: [
    ['dinghun', 'nacai', true, '订婚一般早于过大礼（也有同一天办的）'],
    ['dinghun', 'anchuang', false, '订婚应早于安床'],
    ['dinghun', 'jiaqu', false, '订婚应早于嫁娶'],
    // 第四轮 G-57：同一天不提醒
    ['nacai', 'anchuang', true, '过大礼（纳采）应早于安床'],
    ['nacai', 'jiaqu', false, '纳采应早于嫁娶'],
    ['anchuang', 'jiaqu', false, '安床应在嫁娶之前（通常婚前几天）'],
  ],
  ruzhai: [
    ['qianyue', 'jiaofang', false, '先签约，再交房'],
    ['qianyue', 'banjia', false, '先签约，再入宅'],
    ['qianyue', 'anchuang', false, '先签约，再安床'],
    ['jiaofang', 'banjia', true, '先交房（拿到钥匙），再入宅'],
    ['jiaofang', 'anchuang', true, '先交房（拿到钥匙），再安床'],
    ['banjia', 'anchuang', true, '一般入宅当天或之后安床（闽粤也有先安床后入宅的，按当地习惯由师傅定）'],
  ], // 家用版「由师傅定」→「自己定」（第六轮回归 G-01，见 orderWarnings）
  zaozang: [],
  sangshi: [], // 第八轮 F18：按 KE_TYPES 的次序两两比（成服、出殡、安葬，同一天可以）
  zhuangxiu: [], // 按 KE_TYPES.zhuangxiu 的次序，已定日子的两两都比（见 orderWarnings）
  kaidian: [], // 同上，按签约、装修开工、安门、拜神入伙、开张的次序
  baobao: [
    ['manyue', 'bairi', false, '百日在满月之后'],
    ['titai', 'bairi', false, '剃胎头一般在满月，早于百日'],
  ],
  kaiye: [], // 旧的开业日课：同开业开店日课（D-0023 第 20 点）
};
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
/** 早于委托起始月的写上年份（fix16 C1-14：大孩子的满月是好几年前，只写「5月8日」看不出）。 */
const mdy = (d: string, from = '') => (from && d.slice(0, 7) < from ? `${Number(d.slice(0, 4))}年${md(d)}` : md(d));
/**
 * 不能同一天的几对（第六轮 G-34：装修开工当天不能就拜神入伙、开张；安门、租铺签约要早于开张，同旧开业日课）。
 * 其余按次序的两项同一天可以（装修入伙的安门、安灶，入宅当天安床）。
 */
// 第八轮 F29（n1-B2）：开店日课装修开工不和签约同一天
const STRICT = new Set(['dongtu>banjia', 'dongtu>kaiye', 'anmen>kaiye', 'qiyue>kaiye', 'qiyue>dongtu']);
/** 先后要求 [先, 后, 可否同日]：装修入伙、开业开店按 KE_TYPES 的次序两两都比（第五轮 G-06：不只比相邻两项）。 */
// 第八轮二轮 pro#9（N6，w10、ky）：开店没有工期一栏，店门不和装修开工同一天（同 F29 签约、装修开工不同日）
const SHOP_STRICT = new Set(['dongtu>anmen']);
const pairsOf = (type: KeTypeId): [string, string, boolean][] =>
  SEQ.has(type) ? KE_TYPES[type].items.flatMap((a, i) => KE_TYPES[type].items.slice(i + 1).map((b): [string, string, boolean] => [a.id, b.id, !STRICT.has(`${a.id}>${b.id}`) && !(isShop(type) && SHOP_STRICT.has(`${a.id}>${b.id}`))])) : ORDER[type].map(([a, b, same]) => [a, b, same]);
const shortLabel = (type: KeTypeId, id: string) => KE_TYPES[type].items.find((i) => i.id === id)!.label.replace(/（.*?）/g, '');
/** 第九轮回归（z6-B4，J4 改法）：装修入伙的安床可以和入宅同一天，也可以在入宅前几天（先安好床再搬进去）——这几天不算先后反了。入宅日课照旧（ORDER 已说闽粤也有先安床的，由师傅定）。 */
export const EARLY_OK: Record<string, number> = { 'zhuangxiu:banjia>anchuang': 7 };
const earlyOk = (type: KeTypeId, a: string, b: string, da: string, db: string) => !!EARLY_OK[`${type}:${a}>${b}`] && da > db && Date.parse(da) - Date.parse(db) <= EARLY_OK[`${type}:${a}>${b}`] * 86_400_000;
/**
 * 后一件的候选只列前一件定的日子之后的（第五轮裁决 37，G-07）：排在它前面、已定的几项里最晚的那一天。
 * strict：不能同一天（只算这一天之后）。只管列不列候选，不改等级；已定的那天照列。
 */
export function prevBound(type: KeTypeId, itemId: string, dateOf: (itemId: string) => string | undefined): { date: string; strict: boolean; label: string } | undefined {
  const label = (id: string) => KE_TYPES[type].items.find((i) => i.id === id)!.label;
  let out: { date: string; strict: boolean; label: string } | undefined;
  for (const [a, b, same] of pairsOf(type)) {
    const d0 = b === itemId ? dateOf(a) : undefined;
    const ahead = d0 ? EARLY_OK[`${type}:${a}>${b}`] ?? 0 : 0;
    const d = d0 && ahead ? plusDays(d0, -ahead) : d0;
    if (!d || (out && d < out.date)) continue;
    out = out && d === out.date ? { ...out, strict: out.strict || !same } : { date: d, strict: !same, label: ahead ? `「${label(a)}」（${md(d0!)}）前 ${ahead} 天（${md(d)}）` : `「${label(a)}」（${md(d)}）` };
  }
  return out;
}
/** 宝宝日课（第五轮裁决 38）：满月日（出生第 30 天，同选日子）与百日（出生第 100 天）；生日照出生地写，按北京时间的日子算。 */
export function babyDays(c: Pick<Commission, 'zhuBirth' | 'zhuTime' | 'zhuTz'>): { manyue: string; bairi: string } | null {
  const b = toBeijing(c.zhuBirth, c.zhuTime, c.zhuTz)[0];
  if (!b || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return null;
  const d = new Date(`${b}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 99);
  return { manyue: manyueDay(b), bairi: d.toISOString().slice(0, 10) };
}
/**
 * 候选的下限：前一件定的日子（prevBound）；宝宝日课满月酒、剃胎头另不早于满月那天，百日不早于出生第 100 天（同选日子「满月前的日子不推荐」；
 * 第六轮 G-11：百日早于第 100 天的不列）。
 */
export function candBound(c: Commission, itemId: string, dateOf: (itemId: string) => string | undefined): { date: string; strict: boolean; label: string } | undefined {
  const prev0 = prevBound(c.type, itemId, dateOf);
  // 第七轮 k7、x12、k10：装修入伙填了工期的，入宅、安床从装完以后挑
  // 第八轮 F29（w2-B1、m2-B2）：安门、安灶排在装修后段（开工后过了一半工期）
  // 第九轮 J4（F29 B，v12-B2、z14-B1、z3-B1、w4-B3、v14-B6）：没填工期按约一个月排（安门、安灶在后段、入宅在装完以后）；开店勾了装修同样
  const gq = gongqiOf(c);
  const dt = gq && ['banjia', 'anchuang', 'anmen', 'anzao'].includes(itemId) && (c.type === 'zhuangxiu' || itemId !== 'anchuang') ? dateOf('dongtu') : undefined;
  const half = itemId === 'anmen' || itemId === 'anzao';
  const span = half ? Math.round(gq! / 2) : gq!;
  const done = dt ? { date: plusDays(dt, span), strict: false, label: half ? `装修后段（开工后约 ${span} 天${c.gongqi ? '' : '，工期没填按约一个月算'}，${md(plusDays(dt, span))}）` : `装修完工（开工后${yue(gq!)}${c.gongqi ? '' : '，工期没填按这么算'}，${md(plusDays(dt, gq!))}）` } : undefined;
  const prev = done && (!prev0 || done.date > prev0.date) ? done : prev0;
  const bb = c.type === 'baobao' ? babyDays(c) : null;
  // 第七轮 R6（n3）：剃胎头满月逢丁，按《选择》前移一天，那一天也列（同选日子 dingShift）
  const ding = bb && itemId === 'titai' && dayGz(bb.manyue)[0] === '丁' ? plusDays(bb.manyue, -1) : null;
  const own = ding ? { date: ding, label: `满月（${mdy(bb!.manyue, c.from)}）是丁日，老说法丁日不剃头，提前一天（${mdy(ding, c.from)}）` } /* 第九轮 J5（x5-T3、y4-T3）：不说「逢丁前移」 */ : bb && (itemId === 'manyue' || itemId === 'titai') ? { date: bb.manyue, label: `满月（${mdy(bb.manyue, c.from)}）` } : bb && itemId === 'bairi' ? { date: bb.bairi, label: `百日（${mdy(bb.bairi, c.from)}）` } : null;
  return own && (!prev || own.date > prev.date) ? { ...own, strict: false } : prev;
}
/**
 * 免费版几件事各给一天，照先后排（第十一轮 r16-9：安床写在入宅后面，日子却早一个月）。best 是「选日子」免费预告的那一天（D-0038）；
 * 婚嫁先看婚期，别的件往前找；不合先后的换相邻的月份，都不合就给 after（排在哪一件前后），不硬给一个反的日子。
 */
export type FreePick<T> = { day?: T; after?: string };
export async function freePlan<T extends { date: string }>(c: Commission, today: string, items: KeItemDef[], months: string[], best: (it: KeItemDef, month: string, from: string) => Promise<T | null | undefined>): Promise<Record<string, FreePick<T>>> {
  const got: Record<string, FreePick<T>> = {};
  const dateOf = (id: string) => (c.items.includes(id) ? got[id]?.day?.date ?? c.choices[id]?.date : undefined);
  for (const it of [...items].sort((a, b) => (c.type === 'marriage' ? Number(b.id === 'jiaqu') - Number(a.id === 'jiaqu') : 0))) {
    if (!it.ruleEvent || chengfuSpan(c, it.id, today)) continue;
    const [low, cap] = [candBound(c, it.id, dateOf), candCap(c, it.id, dateOf)];
    const back = c.type === 'marriage' && it.id !== 'jiaqu' && !!cap;
    const [lo, now] = [low?.date.slice(0, 7) ?? '', today.slice(0, 7)];
    const start = lo > (months[0] ?? now) ? lo : months[0] ?? now;
    const ms = Array.from({ length: back ? 3 : months.length }, (_, i) => shiftMonth(back ? cap!.date.slice(0, 7) : start, back ? -i : i)).filter((m) => m >= now && m >= lo && m <= MAX_DAY.slice(0, 7));
    const from = c.type === 'baobao' && low && low.date > today ? low.date : today;
    const gap = it.id === 'nacai' || it.id === 'dinghun' ? dateOf('jiaqu') : undefined;
    got[it.id] = {};
    for (const m of ms) {
      const d = await best(it, m, from);
      if (!d) continue;
      if (afterBound(d.date, low) && beforeCap(d.date, cap) && (!gap || d.date <= plusDays(gap, -WED_GAP))) { got[it.id] = { day: d }; break; }
      got[it.id] = { after: cap && !beforeCap(d.date, cap) ? `${cap.label}之前` : low && !afterBound(d.date, low) ? `${low.label}之后` : '婚期之前' };
    }
  }
  return got;
}
/** 过大礼（订婚）离婚期至少几天（第十一轮 r11-2）。 */
export const WED_GAP = 3;
/**
 * 丧事日课的成服照礼排（第九轮 w6、v15 等 13 人：按成服吉日表挑，12 月一天都没有，排到三七，出殡被拖到五七）：
 * 《协纪》卷三十五「入殓、成服各有礼制，不问阴阳」，旧礼一般过世后第三天（过世当天算第一天，同做七）。
 * 候选从第三天（已过了就从今天）起连列 CHENGFU_SPAN 天，按日子先后，等级照写不当门槛；没填过世的日子从今天起。不改任何一天的等级。
 */
export const CHENGFU_SPAN = 5;
export const liChengfu = (c: Pick<Commission, 'type'>, itemId: string) => c.type === 'sangshi' && itemId === 'chengfu';
export function chengfuSpan(c: Pick<Commission, 'type' | 'death'>, itemId: string, today: string): { from: string; to: string; third?: string } | null {
  if (!liChengfu(c, itemId)) return null;
  const third = c.death ? plusDays(c.death, 2) : undefined;
  const from = third && third > today ? third : today;
  return { from, to: plusDays(from, CHENGFU_SPAN - 1), ...(third ? { third } : {}) };
}
/** 成服照礼定的日子不是吉日时，单子上的理由（不印「另有不宜」）。 */
export const CHENGFU_LI = '成服照礼在大殓以后办，一般是过世后第三天；官修《协纪辨方书》说「不问阴阳」';
/** 这一天在不在下限之后（已定的那天另算）。 */
export const afterBound = (date: string, b?: { date: string; strict: boolean }) => !b || date > b.date || (!b.strict && date === b.date);
/** 宝宝日课最多看到满月、百日后几天（D-0023 第 15 点）。 */
export const BABY_SPAN = 30;
export const plusDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/**
 * 候选的上限：排在它后面、已定的几项里最早的那一天（第六轮 G-72：先定了后面的，前面的不再列在它之后的日子）；
 * 宝宝日课满月酒、剃胎头最多到满月后 30 天，百日最多到第 100 天后 30 天（D-0023 第 15 点）。已定的那天另算。
 */
export function candCap(c: Commission, itemId: string, dateOf: (itemId: string) => string | undefined): { date: string; strict: boolean; label: string } | undefined {
  let out: { date: string; strict: boolean; label: string } | undefined;
  const low = candBound(c, itemId, dateOf);
  for (const [a, b, same] of pairsOf(c.type)) {
    const d = a === itemId ? dateOf(b) : undefined;
    // 第八轮 K11-1（k1-R5、k1-T9）：自己定的后一项已经早于这一项定的日子（先后已反），只提醒，不拿来缩这一项的候选
    const mine = dateOf(itemId);
    if (d && c.choices[b]?.custom && mine && !beforeCap(mine, { date: d, strict: !same })) continue;
    // 第八轮二轮 pro#8（K11-1）：自己定的后一项早于这一项的下限（前一件已定的日子），先后已反，不拿来把还没定的这一项卡成 0 天
    if (d && c.choices[b]?.custom && low && !afterBound(d, { date: low.date, strict: low.strict || !same })) continue;
    if (!d || (out && d > out.date)) continue;
    out = out && d === out.date ? { ...out, strict: out.strict || !same } : { date: d, strict: !same, label: `「${KE_TYPES[c.type].items.find((i) => i.id === b)!.label}」（${md(d)}）` };
  }
  const bb = c.type === 'baobao' ? babyDays(c) : null;
  const own = bb && (itemId === 'manyue' || itemId === 'titai') ? { date: plusDays(bb.manyue, BABY_SPAN), label: `满月后 ${BABY_SPAN} 天（${mdy(plusDays(bb.manyue, BABY_SPAN), c.from)}）` } : bb && itemId === 'bairi' ? { date: plusDays(bb.bairi, BABY_SPAN), label: `百日后 ${BABY_SPAN} 天（${mdy(plusDays(bb.bairi, BABY_SPAN), c.from)}）` } : null;
  return own && (!out || own.date < out.date) ? { ...own, strict: false } : out;
}
/** 这一天在不在上限之前。 */
export const beforeCap = (date: string, b?: { date: string; strict: boolean }) => !b || date < b.date || (!b.strict && date === b.date);
/** 交节当天能用的时辰只剩一两个（或一个都没有）的日子（server/almanac.ts hourInfo）：只在同一等级里排后（rank.ts RANK_RULE；第十轮 p18-2、v12-N1：日课单原来把这样的「次吉」排到「平」后面）。 */
export const lateDay = (d: Pick<AlmanacJudgedData, 'cautions'>) => d.cautions.some((x) => LATE_RE.test(x));
/**
 * 按日期挑（第六轮根因「出日课按名次取日子」，G-07、G-04、G-11、G-10）：有前一件（满月、百日）的，从它之后最近的好日子排起——
 * 先次吉以上、再平，同一档按日期先后；时段里一个能用的时辰都没有的排最后。丧事（nearOnly）只按日期，等级照标。
 */
/** today：入殓、出殡离今天三天以内的俗忌日不让（第八轮 F16，服务器给 d.soon；almanacShared nearFirst），由页面传当天。 */
/** jump：跨档排后（D-0037 Q1、Q2；almanacShared jumpBand）——这一档里不跨档的排完，才轮到它；丧事（nearOnly）不用。 */
export function nearOrder<T extends Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'> & { soon?: number }>(days: T[], nearOnly = false, push = true, today?: string, jump?: (d: T) => number): T[] {
  const band = (d: T) => (noHourDay(d) ? 2 : nearOnly || TIERS.indexOf(tierOf(d)) <= 1 ? 0 : 1);
  if (jump && !nearOnly) return jumpBand(nearOrder(days, false, push, today), band, jump, 1);
  const sorted = [...days].sort((a, b) => band(a) - band(b) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  // 1.27.0（D-0023 第 6、11 点）：丧事冲过世的人、俗忌日（除夕初一、辰日）有别的日子时不当第一张（同选日子 nearFirst）
  // 第七轮 k10、x9：按前一件挑的（嫁娶跟纳采）也一样——俗忌日（中元、鬼月）有别的日子时不当第一张，列表第一张和「最近的好日子」卡是同一天（同 rank.ts rankMonth byDate）；
  // 宝宝日课（push=false）同选日子满月酒（rank.ts kidOrder）只按远近，不因鬼月往后推
  if (!push) return sorted;
  const first = sorted.filter((d) => band(d) === 0);
  const out = [...nearFirst(first, today, nearOnly), ...sorted.filter((d) => band(d) !== 0)];
  // 第八轮 F06 B（n1-B2、z6、z7、z8）：除夕、正月初一有别的能用的日子时不当第一张，就算只有它是次吉（丧事照 nearFirst，不在这里让）
  const k = nearOnly ? -1 : out.findIndex((d) => !newYearDay(d.date) && band(d) < 2);
  return k > 0 && newYearDay(out[0].date) ? [out[k], ...out.slice(0, k), ...out.slice(k + 1)] : out;
}
/** 除夕、正月初一（第八轮 F06 B）：服务器没给这天俗忌提醒的事（签约、装修等）也认，按农历算。 */
export function newYearDay(date: string): '除夕' | '正月初一' | '' {
  const l = solarOf(date).getLunar();
  if (l.getMonth() === 1 && l.getDay() === 1) return '正月初一';
  const n = solarOf(plusDays(date, 1)).getLunar();
  return n.getMonth() === 1 && n.getDay() === 1 ? '除夕' : '';
}
/** 农历七月（鬼月；第八轮 F30：开业开张同级排后）。 */
export const ghostMonth = (date: string) => solarOf(date).getLunar().getMonth() === 7;
/**
 * 同一等级里把 late 的排到后面（第八轮 F30、K12：冲宅主、本命日、俗忌日、除夕初一；等级不变）：按 key 连成一段的才算同级，段内不动其余先后。
 */
export function sinkSame<T>(days: T[], key: (d: T) => string, late: (d: T) => boolean): T[] {
  const out: T[] = [];
  for (let i = 0; i < days.length; ) {
    let j = i;
    while (j < days.length && key(days[j]) === key(days[i])) j++;
    const run = days.slice(i, j);
    out.push(...run.filter((d) => !late(d)), ...run.filter(late));
    i = j;
  }
  return out;
}
/**
 * 按日子先后排的列表里同级排后（第九轮回归 k18-B1、k18-B3；D-0037 Q2：冲夫妻一方、本命日不跨档）：
 * move 的那天只让给它后面第一个同 key、又不 stay 的日子；后面没有这样的日子就不动。
 * pull（默认）：把那天提到 move 的位置（上吉次吉算一段的日课单，不让上吉排到次吉后面）；pull=false：move 的那天挪到它后面（丧事严格按日子先后，其余不动）。
 */
/** same：谁算「同级」（默认 key 一样）；日课单传「一样好或更好」，次吉让位时不越过前面的上吉（N40-10）。 */
export function sinkTier<T>(days: T[], key: (d: T) => string, move: (d: T) => boolean, stay: (d: T) => boolean = move, pull = true, same = (e: T, d: T) => key(e) === key(d)): T[] {
  const to = days.map((d, i) => (move(d) ? days.findIndex((e, k) => k > i && !stay(e) && key(e) === key(d)) : -1));
  if (!pull) {
    const out: T[] = [];
    days.forEach((d, i) => { if (to[i] < 0) out.push(d); days.forEach((h, k) => { if (to[k] === i) out.push(h); }); });
    return out;
  }
  const used = new Set<number>();
  const out: T[] = [];
  days.forEach((d, i) => {
    if (used.has(i)) return;
    const j = move(d) ? days.findIndex((e, k) => k > i && !used.has(k) && !stay(e) && same(e, d)) : -1;
    if (j > 0) { used.add(j); out.push(days[j]); }
    out.push(d);
  });
  return out;
}
/** 本命日（第八轮 F30、K12-2）：这天日干支和委托里某人的出生年干支相同。返回那几位的称呼。 */
export const benmingWho = (c: Commission, itemId: string, ganzhi: string): string[] => peopleOf(c, itemId).filter(([, g]) => g === ganzhi).map(([w]) => w);
/**
 * 婚嫁的安床按婚期往前挑（第七轮 x8、k7、k11：安床原跟着纳采排，婚期一往后，安床就离婚期几十上百天）：
 * 先次吉以上、再平，同一档离婚期近的在前；交节当天只有夜里能用的排最后；俗忌日有别的日子时不当第一张（同 nearOrder）。
 */
export function backOrder<T extends Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'>>(days: T[], jump?: (d: T) => number): T[] {
  const band = (d: T) => (noHourDay(d) ? 2 : TIERS.indexOf(tierOf(d)) <= 1 ? 0 : 1);
  const sorted = [...days].sort((a, b) => band(a) - band(b) || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const i = sorted.findIndex((d) => band(d) === band(sorted[0]) && !sujiDay(d.cautions));
  const out = i > 0 && band(sorted[i]) === band(sorted[0]) ? [sorted[i], ...sorted.slice(0, i), ...sorted.slice(i + 1)] : sorted;
  return jump ? jumpBand(out, band, jump, 1) : out;
}
/**
 * 安床按婚期往前挑（fix16 C1-23、C1-24）：婚期（定了的，或还没定时嫁娶眼下最近的好日子）之前的按 backOrder，之后的排在最后。
 * 要先按上下限筛好再排：否则俗忌日的对调会落在筛掉的日子上，列表第一张和卡对不上（C1-23）。
 */
export function wedOrder<T extends Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'>>(days: T[], wed: { date: string; strict: boolean }, jump?: (d: T) => number): T[] {
  return [...backOrder(days.filter((d) => beforeCap(d.date, wed)), jump), ...nearOrder(days.filter((d) => !beforeCap(d.date, wed)), false, false, undefined, jump)];
}
/**
 * 某一项定在 date 会和已定的哪几项先后反了（第五轮 G-07：候选卡标出「早于装修开工（1月5日）」「晚于开业（2月26日）」）。只标，不删候选、不改排序。
 */
/** 婚嫁日课安床日与嫁娶日日支相冲互查（1.30.0，ZHENGLI N8「按建议执行」；《剋择讲义》上册书页 100–102「新床大忌冲嫁日」），只提醒。 */
export function chongClash(type: KeTypeId, itemId: string, date: string, dateOf: (itemId: string) => string | undefined): string[] {
  const other = type === 'marriage' && (itemId === 'anchuang' || itemId === 'jiaqu') ? (itemId === 'anchuang' ? 'jiaqu' : 'anchuang') : '';
  const d = other && dateOf(other);
  const zz = '子丑寅卯辰巳午未申酉戌亥';
  return d && (zz.indexOf(dayGz(date)[1]) + 6) % 12 === zz.indexOf(dayGz(d)[1]) ? [`和${shortLabel(type, other)}（${md(d)}）日支相冲：《剋择讲义》说新床大忌冲嫁日，最好另挑一天`] : [];
}
export function orderClash(type: KeTypeId, itemId: string, date: string, dateOf: (itemId: string) => string | undefined): string[] {
  return pairsOf(type).flatMap(([a, b, same]) => {
    const other = itemId === a ? b : itemId === b ? a : '';
    const d = other && dateOf(other);
    if (!d) return [];
    const [da, db] = itemId === a ? [date, d] : [d, date];
    if (da < db || (same && da === db) || earlyOk(type, a, b, da, db)) return [];
    // 第六轮 G-22：同一天不说「晚于」
    const rule = `按理${shortLabel(type, a)}要在${shortLabel(type, b)}之前`;
    return [da === db ? `和${shortLabel(type, other)}同一天（${md(d)}）：${rule}` : `${itemId === a ? '晚于' : '早于'}${shortLabel(type, other)}（${md(d)}）：${rule}`];
  });
}
/** 装修工期的选项（天）与说法（第七轮 k7）。 */
export const GONGQI = [15, 30, 60, 90, 120, 180];
/** 排期用的装修工期（天）：填了用填的；装修入伙、开店勾了装修开工而没填的，按约一个月（第九轮 J4，F29 B）。 */
export const gongqiOf = (c: Pick<Commission, 'type' | 'gongqi' | 'items'>) => c.gongqi ?? ((c.type === 'zhuangxiu' || isShop(c.type)) && c.items.includes('dongtu') ? 30 : undefined);
export const gongqiText = (n: number) => (n === 15 ? '半个月' : n === 180 ? '半年' : n % 30 === 0 ? `${n / 30} 个月` : `${n} 天`);
/** 「约」后接数字的空一格（第八轮 K14-1：「约2 个月」）。 */
const yue = (n: number) => `约${/^\d/.test(gongqiText(n)) ? ' ' : ''}${gongqiText(n)}`;
/** 已定日期里先后不对的几处（ids 为涉及的几项）。home：家用版不说「客户」（第五轮 G-01）。gongqi：装修入伙填的工期（天）。 */
export function orderWarnings(type: KeTypeId, dateOf: (itemId: string) => string | undefined, home = false, gongqi?: number): { ids: string[]; text: string; pair?: true }[] {
  const label = (id: string) => KE_TYPES[type].items.find((i) => i.id === id)!.label;
  // pair：两项先后反了（或不该同一天）的，候选卡上「先后：」已逐项写了（fix16 C2-03）
  const out: { ids: string[]; text: string; pair?: true }[] = ORDER[type].flatMap(([a, b, same, text]) => {
    const [da, db] = [dateOf(a), dateOf(b)];
    if (!da || !db || da < db || (same && da === db) || earlyOk(type, a, b, da, db)) return [];
    // 第五轮 G-11：签约、开业同一天，和下面「只隔 0 天」合成一条
    if (a === 'qiyue' && b === 'kaiye' && da === db) return [{ ids: [a, b], pair: true, text: `签约和开业定在同一天（${md(da)}）：签的若是租铺、买铺的约，一般要早于开业，中间留出收铺、装修的时间；开业当天和客户签单的不用管。` }];
    return [{ ids: [a, b], pair: true, text: `${home ? text.replace(/由师傅定/g, '自己定') : text}：现在${label(a)}定在${md(da)}，${label(b)}定在${md(db)}。` }];
  });
  // 装修入伙（第四轮裁决 28）、开店（第五轮裁决 38）：按 KE_TYPES 的先后，每一项都和排在它前面的所有已定项比（第五轮 G-06；同一天不算反）
  if (SEQ.has(type)) {
    const seq = KE_TYPES[type].items.filter((i) => dateOf(i.id));
    const names = KE_TYPES[type].items.map((i) => i.label.replace(/（.*?）/g, '')).join('、');
    const pairs = pairsOf(type);
    // fix16 C2-03：几项都排在同一项之前的，「一般按……的先后」只说一次，合成一条（原来一项一条，开头三遍一样）
    const late = new Map<string, { ids: string[]; bs: string[] }>();
    const at0 = out.length;
    seq.forEach((b, k) => {
      const early = seq.slice(0, k).filter((a) => dateOf(b.id)! < dateOf(a.id)! && !earlyOk(type, a.id, b.id, dateOf(a.id)!, dateOf(b.id)!));
      if (early.length) {
        const key = early.map((a) => `${a.label}（${md(dateOf(a.id)!)}）`).join('、');
        const g = late.get(key) ?? { ids: early.map((a) => a.id), bs: [] };
        g.ids.push(b.id);
        g.bs.push(`${b.label}（${md(dateOf(b.id)!)}）`);
        late.set(key, g);
      }
      // 第六轮 G-34：不能同一天的两项定在同一天
      for (const a of seq.slice(0, k).filter((a) => dateOf(a.id) === dateOf(b.id) && pairs.some(([x, y, same]) => x === a.id && y === b.id && !same)))
        out.push({ ids: [a.id, b.id], pair: true, text: a.id === 'qiyue' && b.id === 'kaiye' ? `签约和开业定在同一天（${md(dateOf(a.id)!)}）：签的若是租铺、买铺的约，一般要早于开业，中间留出收铺、装修的时间；开业当天和客户签单的不用管。` : `${a.label}和${b.label}定在同一天（${md(dateOf(a.id)!)}）：${b.label}一般要在${a.label}之后另挑一天。` });
    });
    if (late.size) out.splice(at0, 0, { pair: true, ids: [...new Set([...late.values()].flatMap((g) => g.ids))], text: `${KE_TYPES[type].label.replace(/日课$/, '')}一般按${names}的先后：现在${[...late].map(([key, g]) => `${g.bs.join('、')}排在了${key}之前`).join('；')}。` });
  }
  // 第七轮 k7、x12、k10：装修开工后几天就入宅，装不完；没填工期按一个月提醒，填了按工期
  const [dt, bj0] = [dateOf('dongtu'), dateOf('banjia')];
  const work = dt && bj0 ? Math.round((Date.parse(bj0) - Date.parse(dt)) / 86400000) : -1;
  if (type === 'zhuangxiu' && work > 0 && work < (gongqi ?? 30))
    out.push({ ids: ['dongtu', 'banjia'], text: `入宅（${md(bj0!)}）离装修开工（${md(dt!)}）只隔 ${work} 天${gongqi ? `，比填的工期（${yue(gongqi)}）短：装得完再入宅` : `：装修一般要一两个月以上，装得完再入宅；在上面「装修大约要多久」填了工期，入宅、安床就从装完以后挑。只是小修小补的不用管`}。` });
  // 第八轮 K2-5（z5-B7）：纳采和安床同一天，提醒一句
  const [nc, ac0] = [dateOf('nacai'), dateOf('anchuang')];
  if (type === 'marriage' && nc && nc === ac0) out.push({ ids: ['nacai', 'anchuang'], text: `纳采（过大礼）和安床定在同一天（${md(nc)}）：一般先过大礼、再安床，按当地习惯同一天办也可以。` });
  // 第八轮 F29（w2-B1）：没填工期，安门、安灶和装修开工同一天
  const sameDt = type === 'zhuangxiu' && dt && !gongqi ? (['anmen', 'anzao'] as const).filter((x) => dateOf(x) === dt) : [];
  if (sameDt.length) out.push({ ids: ['dongtu', ...sameDt], text: `${sameDt.map((x) => label(x)).join('、')}和装修开工定在同一天（${md(dt!)}）：大门、灶一般在装修后段才装；在上面「装修大约要多久」填了工期，就从装修后段挑。` });
  // 第九轮 J4（u2-B5）：安门、安灶同一天，定稿前也核对一次（同一天办可以，只是提醒）
  const [am, az] = [dateOf('anmen'), dateOf('anzao')];
  if (type === 'zhuangxiu' && am && am === az) out.push({ ids: ['anmen', 'anzao'], text: `安门和安灶定在同一天（${md(am)}）：同一天办也可以，装门、砌灶的师傅要错开时辰；想分开的，安灶另挑一天。` });
  // 安床离婚期太远（第三轮 G-14）：只提醒
  const [ac, jq] = [dateOf('anchuang'), dateOf('jiaqu')];
  const gap = ac && jq ? (Date.parse(jq) - Date.parse(ac)) / 86400000 : 0;
  if (type === 'marriage' && gap > 7) out.push({ ids: ['anchuang', 'jiaqu'], text: `安床定在${md(ac!)}，离嫁娶（${md(jq!)}）有 ${gap} 天：通常婚前几天安床，按当地习惯早些安床也可以。` });
  // 第四轮 G-13：入宅后太久才安床、签约离开张太近，也提醒一句
  const [bj, ac2] = [dateOf('banjia'), dateOf('anchuang')];
  const after = bj && ac2 ? (Date.parse(ac2) - Date.parse(bj)) / 86400000 : 0;
  // 第九轮二遍回归 z6-B4：入宅后头几天就进了农历七月的，说清为什么隔这么久（鬼月同级排后，D-0037 口径不变）
  const ghost = isZhai(type) && after > 7 ? Array.from({ length: after - 1 }, (_, i) => plusDays(bj!, i + 1)).filter(ghostMonth) : [];
  const ghostWhy = ghost.length && ghost[0] <= plusDays(bj!, 7) ? `入宅后到${md(ghost[ghost.length - 1])}都在农历七月（鬼月，民间多不办喜事），这些天的好日子排在后面，所以隔得久；` : '';
  if (isZhai(type) && after > 7) out.push({ ids: ['banjia', 'anchuang'], text: `安床定在${md(ac2!)}，入宅（${md(bj!)}）之后 ${after} 天：${ghostWhy}一般入宅当天或之后几天安床，中间这些天睡哪里${home ? '，家里先商量好' : '请和客户说清'}。` });
  const [qy, ky] = [dateOf('qiyue'), dateOf('kaiye')];
  const lead = qy && ky ? (Date.parse(ky) - Date.parse(qy)) / 86400000 : -1;
  if (isShop(type) && lead > 0 && lead < 7) out.push({ ids: ['qiyue', 'kaiye'], text: `签约（${md(qy!)}）到开业（${md(ky!)}）只隔 ${lead} 天：签的若是租铺、买铺的约，中间要留出收铺、装修的时间。` });
  return out;
}

/**
 * 嫁娶周堂（第五轮裁决 38，G-18；只作资料、不改等级，见 docs/rules/R-PRO-ZHOUTANG-001.md）：
 * 八位「夫、姑、堂、翁、第、灶、妇、厨」，农历大月初一从夫顺数，小月初一从妇逆数（《星历考原》卷三、《协纪辨方书》卷三十五、《鳌头通书》）。
 */
const ZT = [...'夫姑堂翁第灶妇厨'];
export function zhouTang(date: string): { pos: string; big: boolean } {
  const l = solarOf(date).getLunar();
  const big = LunarMonth.fromYm(l.getYear(), l.getMonth()).getDayCount() === 30;
  const k = (l.getDay() - 1) % 8;
  return { pos: big ? ZT[k] : ZT[(6 - k + 8) % 8], big };
}
/** 周堂一句：值翁、姑的说旧俗新人进门时翁姑暂避（男方父母已不在的不必理会）；值夫、妇的忌讳另在「留意」里（规则集已有提醒）。 */
export function zhouTangText(date: string, noWengGu?: boolean): string {
  const { pos, big } = zhouTang(date);
  const head = `周堂值${pos}（${big ? '大月从夫顺数' : '小月从妇逆数'}）`;
  if (pos !== '翁' && pos !== '姑') return pos === '夫' || pos === '妇' ? `${head}：古书忌嫁娶` : `${head}：值第、堂、厨、灶，古书说可用`;
  return `${head}：旧俗新人进门时，${pos === '翁' ? '公公' : '婆婆'}暂时出门回避，等新人坐床后再回来${noWengGu ? '（男方父母已不在，不必理会）' : '（旧俗，照不照办由家里定）'}`;
}

/** 当日冲的生肖（日支对冲）：打印「属 X 者回避」。 */
export function chongAnimal(ganzhi: string): string {
  const i = ZODIAC.findIndex((z) => z.zhi === ganzhi[1]);
  return i < 0 ? '' : ZODIAC[(i + 6) % 12].animal;
}

/**
 * 推荐时辰排序（第三轮 C-01；第四轮 C-01、C-06）：最前面就是选日子「最好的时辰」、分享里的「好时辰」那几个（hourSay.ts bestHours），
 * 其余按全站同一个排法（hourSay.ts orderHours：先 7–21 点，再清早卯时，最后夜间亥子丑寅；同段先等级、同级没毛病的在前）。不删时辰，不改等级。
 * win：这件事的推荐时段（hourSay.ts hourWindow，D-0021 第 16、19 点）。
 */
export function sortHours<T extends Pick<ZiliaoHour, 'zhi' | 'verdict'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>>(hours: T[], win?: string): T[] {
  const best = bestHours(hours, undefined, win).hours;
  return [...best, ...orderHours(hours.filter((h) => !best.includes(h)))];
}
/** 时辰钟点的白话：夜间（亥子丑寅）标出，子时注跨日。 */
/** 1.23.0（F-34，D-0020）：婚嫁日课里纳采、安床也避新人——当天地支冲新郎或新娘生肖的日子不列（同嫁娶）。 */
export const chongNewlywed = (itemId: string, ganzhi: string, couple?: { bride?: string; groom?: string } | null) =>
  (itemId === 'dinghun' || itemId === 'nacai' || itemId === 'anchuang') && !!couple && [couple.bride, couple.groom].some((z) => !!z && ('子丑寅卯辰巳午未申酉戌亥'.indexOf(z) + 6) % 12 === '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganzhi[1]));
/** date：给了日子时，子时写清公历起讫——这一天的子时从前一天 23 点起（1.23.0 O-01，第三轮 m2：单子印「3/6 子时」客户会在 3/6 夜里办）。 */
export function hourSpan(zhi: string, range: string, date?: string): { span: string; night: boolean } {
  if (zhi === '子' && date) {
    const d = new Date(`${date}T12:00:00Z`);
    const p = new Date(d.getTime() - 86_400_000);
    return { span: `${p.getUTCMonth() + 1}月${p.getUTCDate()}日 23 点到 ${d.getUTCMonth() + 1}月${d.getUTCDate()}日 1 点`, night: true };
  }
  if (zhi === '子') return { span: '23 点到次日 1 点', night: true };
  return { span: range.replace(/^0/, '').replace(/–0/, '–').replace(/(\d)点/, '$1 点'), night: isNightHour(zhi) }; // 亥时也算夜间，和选日子同一口径（第四轮 C-06）
}
/** 日课单上的时辰「巳时（9–11 点，上午）」「子时（12月5日 23 点到 12月6日 1 点，半夜）」：时段词同选日子（hourSay hourTag，D-0037 追加）；more 接在同一个括号里。 */
export const proHourLabel = (zhi: string, range: string, date?: string, more = '') => `${zhi}时（${hourSpan(zhi, range, date).span}，${hourTag(zhi)}${more}）`;

// ---------------------------------------------------------------- 本机存储

const KEY = 'huangli.pro.v1';
/** 第七轮 R12（同「我家」pk5 K19）：旧数据、导入文件里看不懂的出生时刻（「9点」）读出时按没填算，不让推生年时出错。 */
export function fixTimes(c: Commission): Commission {
  const bad = (['zhuTime', 'nvTime', 'wangTime'] as const).filter((k) => c[k] !== undefined && normTime(c[k]) !== c[k]);
  return bad.length ? { ...c, ...Object.fromEntries(bad.map((k) => [k, normTime(c[k])])) } : c;
}
const ymOk = (x: unknown) => isStr(x) && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
const dayOk = (x: unknown) => realDay(x) && (x as string) >= '1901-01-01' && (x as string) <= MAX_DAY;
/** N40-1、2：手打到一半存坏的单子（从「2」月起、定在「2」日）照样打得开：月份看不懂的当本月，日期看不懂的当没填；别的一概不动。 */
export function fixDays(c: Commission): Commission {
  const out = { ...c };
  if (!ymOk(c.from)) out.from = nowClock().day.slice(0, 7);
  for (const k of ['zhuBirth', 'nvBirth', 'wangBirth', 'due', 'death'] as const) if (c[k] !== undefined && !realDay(c[k])) delete out[k];
  if (obj(c.choices)) out.choices = Object.fromEntries(Object.entries(c.choices).map(([id, ch]) => {
    if (!obj(ch) || ((ch.date === undefined || dayOk(ch.date)) && (ch.from === undefined || ymOk(ch.from)))) return [id, ch];
    const { date, from, custom, ...rest } = ch;
    return [id, { ...rest, ...(dayOk(date) ? { date, ...(custom === undefined ? {} : { custom }) } : {}), ...(ymOk(from) ? { from } : {}) }];
  }));
  return out;
}
const rawList = (): unknown[] => { const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(all) ? all : []; };
/** 少了这几样的单子（存到一半的），列表、「我的」和单子本身都画不出来。 */
const openable = (x: unknown): x is Commission => { const c = obj(x); return !!c && [c.id, c.createdAt, c.office, c.master, c.client].every(isStr) && Number.isFinite(Date.parse(c.createdAt as string)) && Object.keys(KE_TYPES).includes(c.type as string) && Array.isArray(c.items) && Array.isArray(c.finals) && !!obj(c.choices) && !!obj(c.print); };
// 导入时读取失败不能当作空列表，否则会覆盖原来的委托。
/** 夹着一张打不开的，别的照列（原来一张都不出来）。 */
const readCommissions = (): Commission[] => rawList().filter(openable).map((c) => fixDays(fixTimes(c)));
/** 打不开的那张不列，也不替人删：原样留在后面。 */
const writeCommissions = (list: Commission[]) => localStorage.setItem(KEY, JSON.stringify([...list, ...rawList().filter((c) => obj(c) && !openable(c))]));
export function loadCommissions(): Commission[] {
  try {
    return readCommissions();
  } catch {
    return [];
  }
}
/** 这一类日课里大家说「哪天办」指的那一件。 */
const MAIN_ITEM: Record<KeTypeId, string> = { marriage: 'jiaqu', ruzhai: 'banjia', zhuangxiu: 'banjia', kaidian: 'kaiye', kaiye: 'kaiye', zaozang: 'anzang', sangshi: 'anzang', baobao: 'manyue' };
/** 几张单子靠它分得开：自家开店的写抬头（店名），别的写给谁，没写给谁的写抬头。 */
export const orderWho = (c: Commission): string => (c.home && isShop(c.type) && c.office.trim()) || c.client.trim() || (c.home ? c.office.trim() : '');
/** 单子叫什么（N39-9）：写客人和哪天办；主要那件没定的说别的已定的那件，都没定就说还没定。 */
export function orderTitle(c: Commission): string {
  const ids = c.items.filter((id) => c.choices[id]?.date);
  const id = ids.includes(MAIN_ITEM[c.type]) ? MAIN_ITEM[c.type] : ids.sort((a, b) => c.choices[b].date!.localeCompare(c.choices[a].date!))[0];
  const it = KE_TYPES[c.type].items.find((i) => i.id === id);
  const d = it && c.choices[it.id].date!;
  return `${orderWho(c) || c.zhuName || KE_TYPES[c.type].label}，${d ? `${Number(d.slice(0, 4))}年${md(d)}${it.label.replace(/（.*?）/g, '')}` : '还没定日子'}`;
}
/** 这张单子里今天起最近要办的那一件。 */
const soonest = (c: Commission, today: string) => KE_TYPES[c.type].items.flatMap((it) => { const d = c.items.includes(it.id) && c.choices[it.id]?.date; return d && d >= today ? [{ it, d }] : []; }).sort((a, b) => a.d.localeCompare(b.d))[0];
/** 最近要办的排前（N39g-3：后天就要纳采的那张沉在最底下），没有要办的照原来的次序接在后面。 */
export const bySoon = (xs: Commission[], today = ymd(new Date())): Commission[] => [...xs].sort((a, b) => (soonest(a, today)?.d ?? '9').localeCompare(soonest(b, today)?.d ?? '9'));
/** 单子名字里写的是主要那件，最近要办的是别的，补一句（不然看不出为什么排在前面）。 */
export const soonSay = (c: Commission, today = ymd(new Date())): string => { const x = soonest(c, today); return x && !orderTitle(c).endsWith(`${md(x.d)}${x.it.label.replace(/（.*?）/g, '')}`) ? `最近 ${md(x.d)}${x.it.label.replace(/（.*?）/g, '')}` : ''; };
/** 要办的几张单子（N39-6）：「我的」列一行用；点 hash 进那一张。空单子不列；all 一共几张。 */
export const recentSheets = (n = 3): { all: number; rows: { id: string; title: string; small: string; hash: string }[] } => {
  const xs = bySoon(loadCommissions().filter((c) => !isBlank(c)));
  return { all: xs.length, rows: xs.slice(0, n).map((c) => ({ id: c.id, title: orderTitle(c), small: [soonSay(c), KE_TYPES[c.type].label, c.finals.length ? `已定稿第 ${c.finals.length} 版` : '未定稿'].filter(Boolean).join('，'), hash: `#/pro?c=${encodeURIComponent(c.id)}` })) };
};
type Office = Partial<Pick<Commission, 'office' | 'master' | 'addr' | 'phone'>>;
/** 上一张替客户出的单子上的馆号、署名、馆址、电话（N39-7）：新单子照着带，在新单子上改了、清了，再下一张就跟着新的。 */
export function lastOffice(but?: string, list = loadCommissions()): Office {
  const c = list.filter((x) => !x.home && x.id !== but && (x.office.trim() || x.master.trim())).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return c ? { office: c.office, master: c.master, ...(c.addr ? { addr: c.addr } : {}), ...(c.phone ? { phone: c.phone } : {}) } : {};
}
/** 委托多于这个数时提醒清理（不再静默丢掉旧委托，第三轮 u5）。 */
export const MANY_COMMISSIONS = 200;
/** 存进本机；存不下（设备空间满）返回 false，由页面提示，不丢别的委托。 */
export function saveCommission(c: Commission): boolean {
  try {
    writeCommissions([c, ...readCommissions().filter((x) => x.id !== c.id)]);
    return true;
  } catch {
    return false;
  }
}

/** 导出全部委托（换机用；第三轮 G-32）：只生成文件内容，由页面存到本机，不上传。 */
export const exportText = (list: Commission[], now = new Date()) => JSON.stringify({ app: 'huangli-pro', version: 1, exportedAt: now.toISOString(), commissions: list }, null, 1);

const isStr = (x: unknown) => typeof x === 'string';
/** 导入的文件来自外部：只收结构对得上的委托（缺这些字段页面会打不开）；新字段都是选填，旧版导出的也收。 */
function validShape(x: unknown): x is Commission {
  const c = x as Commission;
  return (
    !!c && typeof c === 'object' && isStr(c.id) && !!c.id && Object.keys(KE_TYPES).includes(c.type) && isStr(c.createdAt) && Number.isFinite(Date.parse(c.createdAt)) && isStr(c.office) && isStr(c.master) && isStr(c.client) &&
    ymOk(c.from) && Number.isInteger(c.months) && c.months >= 1 && c.months <= 6 && Array.isArray(c.items) && c.items.every(isStr) && !!c.choices && typeof c.choices === 'object' &&
    Object.values(c.choices).every((ch) => !!ch && typeof ch === 'object' && [ch.date, ch.from, ch.note, ch.hour].every((val) => val === undefined || isStr(val))) &&
    Array.isArray(c.finals) && c.finals.every((v) => v && isStr(v.at) && isStr(v.ruleset) && isStr(v.timeBasis) && Number.isInteger(v.version) &&
      Array.isArray(v.items) && v.items.every((i) => i && isStr(i.itemId) && isStr(i.label) && isStr(i.date) && isStr(i.hour) && (!i.judged || (Array.isArray(i.judged.reasons) && Array.isArray(i.judged.cautions)))) && !!v.print) && !!c.print && typeof c.print === 'object'
  );
}
// 导入文件里层的栏位（2026-12-14 交互自查：family 是字符串、日期是乱码、生肖是数字、定稿缺干支，页面整个白屏）
type Loose = Record<string, unknown>;
const obj = (x: unknown): Loose | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Loose) : null);
const opt = (x: unknown, ok: (y: unknown) => boolean) => x === undefined || ok(x);
const strs = (x: unknown) => Array.isArray(x) && x.every(isStr);
const GAN10 = '甲乙丙丁戊己庚辛壬癸';
const gzOk = (x: unknown) => isStr(x) && x.length === 2 && GAN10.includes(x[0]) && ZHI12.includes(x[1]) && GAN10.indexOf(x[0]) % 2 === ZHI12.indexOf(x[1]) % 2;
/** 真有这一天（2026-02-30、乱码都不算）。 */
const realDay = (x: unknown) => isStr(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().slice(0, 10) === x;
const shanFine = (x: unknown) => { const s = obj(x); return x === null || (!!s && isStr(s.shan) && SHAN_24.includes(s.shan) && (!s.jian || (s.jian === ZHENG_XIANG && !!SHAN_JIAN[s.shan]) || (SHAN_JIAN[s.shan] ?? []).includes(s.jian as string))); };
const personOk = (x: unknown) => { const p = obj(x); return !!p && isStr(p.name) && gzOk(p.gz) && opt(p.rel, isStr); };
/** 新人生肖：只删看不懂的那几格（生肖要是十二地支之一，生年干支要和生肖对得上）。 */
function coupleFix(x: unknown): Couple | null {
  const o0 = obj(x);
  if (!o0) return null;
  const o: Loose = { ...o0 };
  for (const k of ['bride', 'groom']) if (o[k] !== undefined && o[k] !== '' && !(isStr(o[k]) && o[k].length === 1 && ZHI12.includes(o[k]))) delete o[k];
  for (const [k, z] of [['brideGz', 'bride'], ['groomGz', 'groom']]) if (o[k] !== undefined && o[k] !== '' && !(gzOk(o[k]) && (o[k] as string)[1] === o[z])) delete o[k];
  for (const k of ['noWengGu', 'noFumu']) if (o[k] !== undefined && typeof o[k] !== 'boolean') delete o[k];
  return o as Couple;
}
const zongheOk = (x: unknown) => { const z = obj(x); return x === undefined || (!!z && TIERS.includes(z.tier as ZongTier) && strs(z.why) && strs(z.yes) && strs(z.no) && opt(z.xz, (y) => { const t = obj(y); return !!t && ['veto', 'minor', 'good', 'notes'].every((k) => strs(t[k])); })); };
const judgedOk = (x: unknown) => { const j = obj(x); return x == null || (!!j && isStr(j.level) && strs(j.reasons) && strs(j.cautions) && strs(j.ji) && isStr(j.lunarLabel) && gzOk(j.ganzhi) && isStr(j.jianchu) && zongheOk(j.zonghe) && opt(j.huibi, strs)); };
/** 一版定稿重印要用到的都在、都看得懂。 */
const finalOk = (x: unknown) => {
  const v = obj(x);
  return !!v && [v.office, v.master, v.client].every((s) => opt(s, isStr)) && opt(v.couple, (c) => c === null || JSON.stringify(coupleFix(c)) === JSON.stringify(c)) &&
    ['zhuGz', 'nvGz', 'wangGz'].every((k) => opt(v[k], gzOk)) && opt(v.shan, shanFine) && opt(v.fen, shanFine) &&
    opt(v.fenjin, (f) => Array.isArray(f) && f.every((x) => Array.isArray(x) && x.length === 2 && x.every(isStr))) &&
    opt(v.zuoqi, (f) => Array.isArray(f) && f.every((x) => { const t = obj(x); return !!t && isStr(t.label) && realDay(t.date); })) &&
    opt(v.context, (y) => { const t = obj(y); return !!t && opt(t.family, (f) => Array.isArray(f) && f.every(personOk)) && opt(t.due, realDay) && opt(t.zhuName, isStr); }) &&
    Array.isArray(v.items) && v.items.every((y) => { const t = obj(y); return !!t && realDay(t.date) && judgedOk(t.judged) && opt(t.clientReasons, strs) && [t.note, t.hourNote, t.dayHours].every((s) => opt(s, isStr)); });
};
/**
 * 导入的委托里层看不懂的栏位：去掉或改回默认（整份照收），返回去掉了哪几样，导入预览里说出来。
 * 定稿缺东西的，从那一版起不收（版次不跳号）。本机已存的旧资料不在这里改，页面另有兜底（ProView OrderGuard）。
 */
export function sanitizeImport(c0: Commission): { c: Commission; dropped: string[] } {
  const c = { ...c0 } as Commission & Loose;
  const dropped: string[] = [];
  const bad = (what: string) => { if (!dropped.includes(what)) dropped.push(what); };
  const check = (keys: string[], ok: (x: unknown) => boolean, what: string) => { for (const k of keys) if (c[k] !== undefined && !ok(c[k])) (delete c[k], bad(what)); };
  check(['addr', 'phone'], isStr, '馆址、电话');
  check(['zhuBirth', 'nvBirth', 'wangBirth'], realDay, '生日');
  check(['zhuTime', 'nvTime', 'wangTime', 'zhuTz', 'nvTz', 'wangTz'], isStr, '出生时刻、出生地');
  check(['due', 'death'], realDay, '日子');
  check(['zhuName', 'jiaSet'], isStr, '称呼');
  check(['home', 'nvLead', 'pregnant'], (x) => typeof x === 'boolean', '勾选项');
  check(['sheet'], (x) => x === 'red', '单子样式');
  check(['wangRole'], (x) => x === '亡者' || x === '主祭', '安葬填谁的生日');
  check(['gongqi'], (x) => typeof x === 'number' && Number.isFinite(x) && x > 0, '装修工期');
  check(['where'], (x) => isStr(x) && (x === 'cn' || x === 'local' || /^[A-Za-z0-9_+\-/]{1,64}$/.test(x)), '办事地');
  check(['fenjin'], (x) => !!obj(x) && Object.values(obj(x)!).every((y) => isStr(y) && y.length <= SHORT_MAX), '分金');
  check(['noJia', 'noSanniang'], (x) => x === true, '勾选项');
  check(['jiaAuto'], isStr, '称呼');
  check(['fromPick'], (x) => !!obj(x) && Object.values(obj(x)!).every(realDay), '日子');
  if (c.family !== undefined) {
    const f = Array.isArray(c.family) ? c.family.filter(personOk) : [];
    if (!Array.isArray(c.family) || f.length < c.family.length) {
      bad('家人');
      if (f.length) c.family = f;
      else delete c.family;
    }
  }
  if (c.couple != null) {
    const f = coupleFix(c.couple);
    if (JSON.stringify(f) !== JSON.stringify(c.couple)) (c.couple = f, bad('新人生肖、生年'));
  }
  for (const k of ['shan', 'fen'] as const) if (c[k] != null && !shanFine(c[k])) (c[k] = null, bad('坐山、朝向'));
  const ids = KE_TYPES[c.type].items.map((i) => i.id);
  if (c.items.some((x, i, a) => !ids.includes(x) || a.indexOf(x) !== i)) (c.items = c.items.filter((x, i, a) => ids.includes(x) && a.indexOf(x) === i), bad('用事'));
  if (typeof c.print.client !== 'boolean' || typeof c.print.couple !== 'boolean') (c.print = { client: c.print.client !== false, couple: c.print.couple !== false }, bad('打印设置'));
  const choices: Record<string, ItemChoice> = {};
  for (const [id, ch0] of Object.entries(c.choices)) {
    const ch: Loose = { ...ch0 };
    const label = KE_TYPES[c.type].items.find((i) => i.id === id)?.label ?? id;
    if (ch.date !== undefined && !dayOk(ch.date)) (delete ch.date, bad(`${label}定的日子`));
    const rest: [string, (x: unknown) => boolean][] = [['from', ymOk], ['hourFrom', (x) => x === 'pick' || x === 'hand'], ['custom', (x) => typeof x === 'boolean'], ['buyi', (x) => typeof x === 'boolean'], ['fell', (x) => x === true], ['rec', (x) => !!obj(x) && realDay(obj(x)!.date) && isStr(obj(x)!.tier)], ['reasons', strs], ['hourNote', isStr]];
    for (const [k, ok] of rest) if (ch[k] !== undefined && !ok(ch[k])) (delete ch[k], bad(`${label}的其他资料`));
    choices[id] = ch as ItemChoice;
  }
  c.choices = choices;
  const n = c.finals.findIndex((v) => !finalOk(v));
  if (n >= 0) (c.finals = c.finals.slice(0, n), bad(n ? `第 ${n + 1} 版起的定稿` : '定稿'));
  return { c, dropped };
}

// 第五轮 G-55：称呼、馆号这类短栏过长的（改过的文件）不收
const shortOk = (c: Commission) => [c.id, c.office, c.master, c.client, c.addr, c.phone].every((x) => x === undefined || (isStr(x) && x.length <= SHORT_MAX));
/** 短栏（委托号、馆号、署名、称呼、馆址、电话）最长几个字（第五轮 G-55）。 */
export const SHORT_MAX = 100;
type ImportRow = { status: '新增' | '重复' | '冲突' | '跳过'; file?: Commission; local?: Commission; reason?: string; fixed?: string[] };

/** 选文件时只比对。同一文件有重复编号只取第一份有效记录，后面的不能覆盖。 */
export function previewImport(text: string, list: Commission[]) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const arr = Array.isArray(data) ? data : (data as { commissions?: unknown })?.commissions;
  if (!Array.isArray(arr)) return null;
  const byId = new Map(list.map((c) => [c.id, c]));
  const seen = new Set<string>();
  let long = 0;
  const rows = arr.map((x0): ImportRow => {
    // N40-2：只是「从哪个月起」坏了的，当本月，整份照收
    const noFrom = !!obj(x0) && !ymOk((x0 as Commission).from);
    const x = noFrom ? { ...x0, from: nowClock().day.slice(0, 7) } : x0;
    if (!validShape(x)) return { status: '跳过', reason: '委托资料缺失或格式有误' };
    if (!shortOk(x)) {
      long++;
      return { status: '跳过', reason: '称呼、馆号等超过 100 字' };
    }
    const { c: clean, dropped } = sanitizeImport(x);
    if (noFrom) dropped.unshift('从哪个月起（改成本月）');
    const file = fixTimes(clean);
    if (seen.has(file.id)) return { status: '重复', file, reason: '文件内同号，只取第一份' };
    seen.add(file.id);
    const fixed = dropped.length ? { fixed: dropped } : {};
    const local = byId.get(file.id);
    if (!local) return { status: '新增', file, ...fixed };
    return { status: JSON.stringify(file) === JSON.stringify(local) ? '重复' : '冲突', file, local, ...fixed };
  });
  return { rows, list, long };
}

/** 第九轮 J9（v15-B6）：导入冲突时说哪里不一样（各项日期、时辰、资料、定稿版数），不只说「冲突」。 */
export function importDiff(local: Commission, file: Commission): string[] {
  const md = (d?: string) => (d ? `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日` : '没定');
  const out: string[] = [];
  for (const it of KE_TYPES[file.type]?.items ?? []) {
    const [a, b] = [local.choices[it.id], file.choices[it.id]];
    const lab = it.label.replace(/（.*?）/g, '');
    if ((a?.date ?? '') !== (b?.date ?? '')) out.push(`${lab}：本机 ${md(a?.date)}，文件 ${md(b?.date)}`);
    else if ((a?.hour ?? '') !== (b?.hour ?? '')) out.push(`${lab}时辰：本机 ${a?.hour || '没定'}，文件 ${b?.hour || '没定'}`);
    else if ((a?.note ?? '') !== (b?.note ?? '')) out.push(`${lab}的意见不同`);
  }
  if (local.finals.length !== file.finals.length) out.push(`定稿：本机 ${local.finals.length} 版，文件 ${file.finals.length} 版`);
  const names: [keyof Commission, string][] = [['client', '称呼'], ['couple', '新人生肖、生年'], ['zhuBirth', '生日'], ['nvBirth', '女主人生日'], ['wangBirth', '过世的人生日'], ['shan', '坐山、朝向'], ['fen', '坟的坐山'], ['from', '从哪个月起'], ['months', '看几个月'], ['items', '要择的用事'], ['home', '家用版、专业版'], ['office', '馆号'], ['master', '署名'], ['death', '过世的日子'], ['gongqi', '装修工期']];
  const other = names.filter(([k]) => JSON.stringify(local[k] ?? null) !== JSON.stringify(file[k] ?? null)).map(([, t]) => t);
  if (other.length) out.push(`${other.join('、')}不同`);
  return out.length ? out : ['只有打印设置等小处不同'];
}

type ImportPlan = NonNullable<ReturnType<typeof previewImport>>;

/** 兼容旧的文本导入。界面确认只覆盖逐项勾选的冲突，预览后本机有改动则重新核对。 */
export function importText(source: string | ImportPlan, overwrite: boolean | ReadonlySet<string> = false) {
  const plan = typeof source === 'string' ? previewImport(source, loadCommissions()) : source;
  if (!plan) return null;
  const { rows, list, long } = plan;
  const fresh: Commission[] = [];
  const newer: string[] = [];
  let bad = 0;
  for (const { file, local, status } of rows) {
    if (!file) bad++;
    else if (status === '新增' || (status === '冲突' && (overwrite === true || (overwrite && overwrite.has(file.id))))) fresh.push(file);
    else if (local && local.finals.length > file.finals.length) newer.push(file.id);
  }
  const ids = new Set(fresh.map((c) => c.id));
  const counts = { skipped: rows.length - fresh.length - bad, bad, long, ...(newer.length ? { newer } : {}) };
  try {
    if (JSON.stringify(readCommissions()) !== JSON.stringify(list)) return { ...counts, added: 0, ok: false, changed: true };
    if (fresh.length) writeCommissions([...list.filter((c) => !ids.has(c.id)), ...fresh]);
    return { ...counts, added: fresh.length, ok: true };
  } catch {
    return { ...counts, added: 0, ok: false };
  }
}

/** 新建后什么都没动过的委托（第五轮 G-65：点进去看看又退出，不留一份空委托）。 */
export function isBlank(c0: Commission): boolean {
  // 从「选日子」带来、没改过的日子不算动过
  // 工期新建时自动填、下一张也跟着用，不算动过（N24g-3：装修入伙日课因此没带「我家」）
  const { fromPick, gongqi: _gq, ...rest } = c0;
  const c: Commission = fromPick && Object.entries(rest.choices).every(([id, x]) => x.date === fromPick[id]) ? { ...rest, choices: {} } : rest;
  // 第八轮 F26：新建时自动从「我家」带入、之后什么都没动的，也算空（set 动过资料会去掉 jiaAuto）
  if (c.jiaAuto) return !c.finals.length && !Object.keys(c.choices).length;
  // 第九轮回归 k21-B6：婚嫁新建时起始月已往后挪一个月（Q11 C），这里按挪之前的月份重建，不然新建的婚嫁永远不算空（不默认带入「我家」）
  const n = newCommission(c.type, c.type === 'marriage' ? shiftMonth(c.from, -1) : c.from, new Date(c.createdAt));
  // N39-7：馆号这几栏是照上一单带进来的，不算填过
  return !c.finals.length && [n, { ...n, ...lastOffice(c.id) }].some((x) => JSON.stringify({ ...c, id: '', createdAt: '' }) === JSON.stringify({ ...x, id: '', createdAt: '' }));
}

export function deleteCommission(id: string) {
  try {
    const list = readCommissions();
    if (!list.some((c) => c.id === id)) return false;
    writeCommissions(list.filter((x) => x.id !== id));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- 第六轮（D-0023）日课组：页面与单子共用的几样，放这里好测

/** 入宅、装修入伙以女主人为主时，入宅、安门、装修开工服务器的事主换成女主人（安床、安灶本来就以女主人为主，不换）。 */
/**
 * 补做2（原 ProView 的 shortcut）：以女主人为主的宅类日课，入宅、安门、装修开工这几项服务器的「事主」是女主人；
 * 页面整页的叫法（setPageWho）按主事人换，这几项先在这里把「事主」「女主人」对调成男主人、女主人，不叫错人。
 */
export const swapZhu = (s: string, on: boolean) => (on ? s.replace(/(属.的|按)(事主|女主人)(?=本命|的生肖|回头贡杀)/g, (_m, a: string, x: string) => `${a}${x === '事主' ? '女主人' : '男主人'}`) : s);
export const swapOfItem = (c: Commission, itemId: string) => isZhai(c.type) && !!c.nvLead && itemId !== 'anchuang' && itemId !== 'anzao' && !!gzOfBirth(c, 'zhu') && !!gzOfBirth(c, 'nv');
/**
 * 这一项发给服务器的「我家」资料（坐山与主命，1.20.0，D-0018；与选日子「我家」同一套规则，一致性测试对照 services/jia.ts zhuFor）。
 * 安葬用坟的坐山与亡者或主祭的生年；婚嫁的纳采、安床按新人生年（新郎为主、新娘为女主人；D-0022 第 18 点）；嫁娶只发新人生肖（不发 zhu）。
 */
export function zhuOfItemOf(c: Commission, it: Pick<KeItemDef, 'id' | 'ruleEvent'>): Zhu | undefined {
  if (it.ruleEvent === 'jiaqu') return undefined;
  const couple = coupleOf(c.couple);
  if (c.type === 'marriage' && (it.ruleEvent === 'dinghun' || it.ruleEvent === 'anchuang') && (couple?.groomGz || couple?.brideGz)) {
    const z: Zhu = { gz: couple.groomGz, nv: couple.brideGz, shan: c.shan?.shan || undefined };
    return z.gz ? z : { ...z, gz: z.nv, nv: undefined };
  }
  const [zhuGz, nvGz] = [gzOfBirth(c, 'zhu'), isZhai(c.type) ? gzOfBirth(c, 'nv') : undefined];
  const swap = swapOfItem(c, it.id);
  const zang = it.ruleEvent === 'anzang' || c.type === 'sangshi'; // 第八轮 F18：丧事日课三件都按过世的人（或主祭）看
  const gz = zang ? wangGzOf(c) : c.type === 'zaozang' && !c.items.includes('shuzao') ? undefined : zhuGz;
  // 1.27.0（D-0023 第 6 点）：填了亡者生日的按亡者看（wang：冲生肖的安葬降一等）；只填主祭的人的，冲主祭只提醒
  // G-55：没填过世的人生日、按「我家」主祭的，和选日子一样：填了坟的坐山只带主祭生年，没填带「我家」整套（主祭、配偶、房子）
  if (zang && it.ruleEvent !== 'anzang' && c.jiaZang && !c.wangBirth) return { gz: c.jiaZang.gz };
  if (it.ruleEvent === 'anzang' && c.jiaZang && !c.wangBirth) return fenOf(c)?.shan ? { gz: c.jiaZang.gz, fen: fenOf(c)!.shan, ...(fenOf(c)!.jian ? { jian: fenOf(c)!.jian } : {}) } : { gz: c.jiaZang.gz, ...(c.jiaZang.nv ? { nv: c.jiaZang.nv } : {}), ...(c.jiaZang.shan ? { shan: c.jiaZang.shan } : {}) };
  // 填的是主祭的人（G-27 选了「主祭」），冲主祭只提醒，不按亡者降等
  const wang = zang && !!c.wangBirth && !!gz && c.wangRole !== '主祭';
  const z: Zhu = { ...(wang ? { wang: gz } : { gz: swap ? nvGz : gz }), ...(nvGz ? { nv: swap ? zhuGz : nvGz } : {}), ...(it.ruleEvent === 'anzang' ? { fen: fenOf(c)?.shan || undefined } : c.type === 'sangshi' ? {} : { shan: c.shan?.shan || undefined }) };
  // 1.29.0（D-0025 第 3 点）：四维山选了兼向的一并带上（兼向一侧逢三煞不选）
  const jian = jianWire(it.ruleEvent === 'anzang' ? fenOf(c)?.jian : c.shan?.jian);
  if (jian && (z.fen || z.shan)) z.jian = jian;
  return z.gz || z.nv || z.shan || z.fen || z.wang ? z : undefined;
}

/**
 * 这天能不能用的那一句（第六轮 G-16）：交节当天没有能用的时辰；或只有交节以后才能用、而定的时辰（没定的也算）在交节以前。没有问题给空。
 */
export function noUseHour(j: Pick<AlmanacJudgedData, 'cautions' | 'date'>, hour = ''): string {
  const x = j.cautions.find((c) => /^(只有[^：]+以后能用|这天没有能用的时辰)：/.test(c));
  if (!x) return '';
  if (x.startsWith('这天没有能用的时辰')) return '这天没有能用的时辰';
  const zhi = proTime(hour)?.zhi;
  return zhi && !preJieHour(j.date, hour.replace(/時/g, '时').replace(/點/g, '点')) ? '' : x.replace(/：.*$/, '') + (zhi ? `，定的${zhi}时在交节以前` : '');
}
/**
 * 丧事按日子先后、却排到第一张之后的那几天为什么（第七轮 x9；D-0023 第 6、11 点，同 almanacShared nearFirst）：
 * 「12月18日、12月30日是寅日（老口诀说这天不宜祭拜）」。
 */
export function pushedWhy(days: Pick<AlmanacJudgedData, 'date' | 'cautions' | 'zonghe'>[], word = '更早'): string {
  const why = (d: (typeof days)[number]) =>
    chongWang(d) ? '冲过世的人的生肖（已降一等）' : d.cautions.some((x) => /^寅日：/.test(x)) ? '是寅日（老口诀说这天不宜祭拜）' : d.cautions.some((x) => /辰不哭泣/.test(x)) ? '是辰日（彭祖百忌说辰不哭泣）'
      : d.cautions.some((x) => /中元节/.test(x)) ? '是中元节（民间不办喜事）' : d.cautions.some((x) => /鬼月/.test(x)) ? '在农历七月（鬼月，民间多不办喜事）' : sujiNames(d.cautions)[0] ? `逢${sujiNames(d.cautions)[0].replace(/（([^（）]{1,4})）$/, '$1')}（民间俗忌）` /* 第九轮 X9（x14-T2）：不再两个括号挨着 */ /* 第十轮回归 g4：元宵等也说出名字 */ : '逢民间俗忌';
  const by = new Map<string, string[]>();
  for (const d of days) by.set(why(d), [...(by.get(why(d)) ?? []), md(d.date)]);
  return [...by].map(([w, ds]) => `${ds.join('、')}${word}，但${ds.length > 1 ? '都' : ''}${w}`).join('；');
}
/**
 * 定稿时把「这天时段里没有好时辰」记进刚出的那一版（第七轮 x1；定了时辰的不记，of 取不到的给空）；
 * where：人在海外时时辰按哪里的钟点（第七轮 x7、x17：'cn' 按北京时间，'local' 按手机所在地），单子上照写。
 */
export function withDayHours(c: Commission, of: (itemId: string) => string, where?: 'cn' | 'local', zone?: string): Commission {
  const v = c.finals[c.finals.length - 1];
  if (!v) return c;
  return { ...c, finals: [...c.finals.slice(0, -1), { ...v, ...(where ? { where } : {}), ...(zone ? { zone } : {}), items: v.items.map((x) => (x.hour || x.dayHours /* 过去的一件照上一版的快照（N40-12） */ || !of(x.itemId) ? x : { ...x, dayHours: of(x.itemId) })) }] };
}
/**
 * 朝向整年的讲究（岁破、三煞、年克、阴府）合成一句（第六轮 F-43；第七轮 k12：核对单也合成，不逐条列）。raw：服务器 xz.veto、xz.minor 原文。
 * 没有整年的讲究给空。place：坟、店、房子（婚嫁不写）。
 */
export function yearXzLine(raw: string[], place: string): string {
  const ys = raw.filter((x) => /今年逢/.test(x));
  if (!ys.length) return '';
  const names = [...new Set(ys.map((x) => (/今年逢(.+?)（/.exec(x)?.[1] ?? '').replace('年克山家', '年运克').replace('坐三煞', '三煞')))].filter(Boolean).join('、');
  const act = place === '坟' ? '下葬、修坟' : '动工'; // 第七轮 R15（w6）：坟说下葬
  // 第十二轮回归 j2-1：乾亥酉丁四山的年克冬至起换用新山运（D-0025 第 2 条追加），只有年克这一条的不说「整年」
  const jin = /房子坐向（([乾亥酉丁])山）今年逢年克/.exec(ys.join('\n'));
  if (jin && ys.every((x) => /今年逢年克/.test(x))) return `${place}的朝向这一段逢年运克（坐${jin[1]}山的年克按冬至前后分开算，不是整年），这段时间${act}都受影响，不是这天本身不好`;
  return `${place}的朝向有整年的讲究（${names}${jin ? `；其中年运克坐${jin[1]}山按冬至前后分开算` : ''}），这一年${act}都受影响，不是这天本身不好`;
}
/** 判语里的「今年（未年）」说的是那天所在的年：看 2028 年 1 月的日子写成「2027 农历年（未年）」，不像在说现在（第十一轮 r11-12）。 */
const yearOfDate = (z: string, date: string) => { const y = Number(date.slice(0, 4)); return ZHI12[(((y - 4) % 12) + 12) % 12] === z ? y : y - 1; };
export const yearWord = (x: string, date: string) => x.replace(/今年（([子丑寅卯辰巳午未申酉戌亥])年）/g, (_m, z: string) => `${yearOfDate(z, date)} 农历年（${z}年）`).replace('今年是新人的婚凶年（男厄、女产年）', yearSlow(shareYear(date)));
/** 婚凶年、太岁冲新人（服务器提醒原文）说的是哪一年；页面上和合婚同一句（calendarShare hunDownSay、yearSlow，第十一轮 r11-7）。 */
export const HUN_YEAR_RE = /^今年（(.)年）(?:是属.的新[郎娘]不宜(?:出嫁|娶亲)的年份|太岁冲新[郎娘]的生肖)/;
export const hunYearOf = (x: string, date: string) => { const m = HUN_YEAR_RE.exec(x); return m ? yearOfDate(m[1], date) : undefined; };
/** 「年克山家」「阴府太岁」那一句提醒只说这天真碰上的（第七轮 k12：店只逢阴府太岁，却也说年克山家）。raw：服务器 xz.veto、xz.minor 原文。 */
export const softYearNote = (note: string, raw: string[]) => {
  // 第七轮 R15（w6）：这一年本身犯岁破、三煞（整年不宜）的，「只降一等，不像岁破、三煞那样整年不宜」读着矛盾，不说
  if (/各书说法不一，也能化解，不像岁破、三煞/.test(note) && raw.some((x) => /今年逢(岁破|坐三煞|三煞)/.test(x))) return '';
  const hit = [raw.some((x) => /年克山家/.test(x)) && '「年克山家」', raw.some((x) => /阴府/.test(x)) && '「阴府太岁」'].filter(Boolean).join('');
  return hit ? note.replace(/^「年克山家」「阴府太岁」各书说法不一/, `${hit}各书说法不一`) : note;
};
/**
 * 候选卡头上「这天冲某某」那一句（第四轮 G-18）。第七轮 x9：安葬按过世的人看，冲生肖的服务器已降一等（同选日子「△ 降一等」），
 * 说「已降一等」，不说「只作提醒，不降等」；「亡者」同全站叫「过世的人」。wangDown：这天冲过世的人且已降等（almanacShared chongWang），
 * 或主事人被冲、服务器已降一等（CHONG_DOWN_RE，第七轮 R2：竖造、装修开工冲宅主）。
 */
/** 服务器相主「主事人当天被冲、降一等」那一条原文（xiangzhu：山重类、安葬 minor「日支X冲事主本命Y」）。第七轮 R2。 */
export const CHONG_DOWN_RE = /^日支.冲\S+本命.$/;
export function chongHead(who: string[], type: KeTypeId, wangDown: boolean, good: boolean, acts: boolean): string {
  const ws = who.map((w) => w.replace(/^亡者（/, '过世的人（')).join('、');
  return `这天冲${ws}${type === 'marriage' ? (!acts && good ? '（等级没算相冲，请掂量）' : '') : wangDown ? '，已降一等' : good ? '，留意即可' /* 第八轮 K13-2：不说「只作提醒」 */ : ''}`;
}
/** 婚嫁行嫁月那一条降等（server zonghe「这个月（节气月X月）对某某不利，降一等」）。 */
export const HUN_MONTH_RE = /^这个月（节气月\S+?月）对\S+?不利，降一等$/;
/**
 * 第七轮 k4：《玉匣记》吉日名单里有这天（说可以），只是行嫁月按女方生肖不宜、已在综合评级降一等——
 * 不说「说到的 3 部古书都说可以」紧接「《玉匣记》说不宜」，合成一句；「不利」里同一条不再列。
 */
export const yxjMonthOnly = (d: Pick<AlmanacJudgedData, 'level' | 'zonghe'>) => d.level === '忌' && !!d.zonghe?.yes.some((n) => n.includes('玉匣记')) && (d.zonghe?.why ?? []).some((w) => HUN_MONTH_RE.test(w));
export const yxjMonthLine = (ji: string[]) => `其中《玉匣记》另按新娘的生肖说：${ji.map((x) => x.replace(/^按女方生肖，/, '')).join('；')}，已降一等`;
/**
 * 候选少时「因……降过一等」说实际的原因（第七轮 x10、k1：婚嫁降等是因这个月对公婆不利，不是「对新人不利」）。
 * who：说不出具体原因时（坐山、生年的不利）用的人。没有降过等的给空。
 */
/** fix16 C2-30：place（房子、店、坟）：坐山整年的讲究（年克山家、阴府太岁）单独说，不笼统说「对宅主、女主人或大门朝向不利」。 */
export function downCause(days: Pick<AlmanacJudgedData, 'zonghe'>[], who: string, place?: string): string {
  const out = new Set<string>();
  for (const d of days) {
    for (const w of d.zonghe?.why ?? []) {
      if (!/降一等$/.test(w)) continue;
      const m = /^这个月（节气月\S+?月）对(\S+?)不利/.exec(w) ?? null;
      const t = /太岁冲(\S+?)的生肖/.exec(w);
      const h = /与(\S+?)的生肖相害/.exec(w);
      if (m) out.add(`这个月对${m[1]}不利`);
      else if (t) out.add(`这一年太岁冲${t[1]}`);
      else if (h) out.add(`和${h[1]}的生肖相害`);
      else if (/^(往亡|气往亡)/.test(w)) out.add('逢往亡');
      else if (/^归忌/.test(w)) out.add('逢归忌');
      else if (/^杨公忌/.test(w)) out.add('逢杨公忌');
      // 2026-12-17（日课单审查第 5 条）：旧书讲究叠在一起降的等，原来兜底说成「对宅主不利」，是错话
      else if (/^另有 \d+ 条旧书讲究/.test(w)) out.add('几条旧讲究不太好');
      else out.add(`对${who}不利`);
    }
    for (const x of d.zonghe?.xz?.minor ?? []) {
      const y = place && /今年逢(年克山家|阴府)/.exec(x);
      out.add(y ? `${place}的朝向这一年逢${y[1] === '阴府' ? '阴府太岁' : '年克山家'}` : `对${who}不利`);
    }
  }
  return out.size ? `因${[...out].join('、')}，差了一些` /* 第八轮 T4.2：不说「降过一等」 */ : '';
}
/** 入宅、安床、安灶落在预产期前后一个月内（第六轮 G-70，D-0023 第 10 点）：提醒一句，不改等级。 */
// fix16 D-21b：挪到 taishen.ts（选日子也用，不把历法库带进选日子）
export { dueNear } from './taishen';
/** 整年提醒后面的「（X至Y的候选）」（第六轮 G-03）：起止按日期先后，不按候选名次；每个候选都一样的不写。 */
export const candRange = (x: string, dates: string[], total: number) => {
  const ds = [...dates].sort();
  const y2 = ds[0].slice(0, 4) !== ds[ds.length - 1].slice(0, 4); // 第九轮 J5（k4-T3）：跨年写年份
  const f = (d: string) => (y2 ? `${Number(d.slice(0, 4))}年${md(d)}` : md(d));
  return ds.length === total ? x : `${x}（${f(ds[0])}${ds.length > 1 ? `至${f(ds[ds.length - 1])}` : ''}的候选）`;
};
/** 候选里最好的那一等（第六轮 G-09：候选按日期排后，第一张不一定最好）。 */
export const bestTierOf = (days: Pick<AlmanacJudgedData, 'level' | 'zonghe'>[]): ZongTier | null => (days.length ? TIERS[Math.min(...days.map((d) => TIERS.indexOf(tierOf(d))))] : null);
export { heXing, xphLine } from './plain'; // fix16 B1-05：选日子也用这一句，挪到 plain.ts；heXing 补做2 同理（DayDetail 不连带日课与农历库）
/** 单子上的冲煞一句（第六轮 G-12）：点名委托里被冲的人；家用版连家里其他人（D-0024 第 8 点：宝宝日课家用版也印，专业版客户单仍不印）。 */
export function chongNamedLine(c: Commission, itemId: string, date: string, ganzhi: string | undefined, home: boolean): string {
  if (!ganzhi) return chongLine(date);
  // 第九轮 J7（x20-B3、w9-B3、z11-B1）：天克地冲（正冲）的照说「正冲」，和选日子、候选卡同一判法；只是属相相冲的「当天也留意」
  const fc = famFor(c, KE_TYPES[c.type]?.items.find((y) => y.id === itemId)?.ruleEvent);
  const famGz = (fc.family ?? []).filter((p) => (ZHI12.indexOf(p.gz[1]) + 6) % 12 === ZHI12.indexOf(ganzhi[1])).map((p) => p.gz);
  const ps: [string, string][] = [...chongWho(c, itemId, ganzhi).map((w, i): [string, string] => [w, peopleOf(c, itemId).filter(([, g]) => (ZHI12.indexOf(g[1]) + 6) % 12 === ZHI12.indexOf(ganzhi[1]))[i]?.[1] ?? '']), ...(home ? chongFamilyOf(fc, ganzhi).map((w, i): [string, string] => [w, famGz[i] ?? '']) : [])]; // 第八轮 D15-7：签约、开业不提孩子
  const zs = zhengOf(ganzhi);
  const zheng = ps.filter(([, g]) => zs.includes(g)).map(([w]) => w);
  const soft = ps.filter(([, g]) => !zs.includes(g)).map(([w]) => w);
  return `${chongLine(date)}${zheng.length ? `；正冲${zheng.map((w) => w.replace(/）$/, '，天克地冲）')).join('、')}，介意的可以另挑` : ''}${soft.length ? `；${soft.join('、')}当天也留意` : ''}`;
}
/** 这一位（生年干支）是不是被这天天克地冲（正冲）：第九轮 J7，候选卡与单子同一判法。 */
export const zhengChong = (dayGz: string, gz?: string) => !!gz && zhengOf(dayGz).includes(gz);
/** 升等的相合是和谁（第七轮 C8，x16）：相主扶山的吉项里写「坐向」的是坐山（坟、房子、店门），其余是人；没填生日时只有坐山能合，不说成「和主事人」。 */
export const upWhoOf = (good: string[], person: string, place: string) => [good.some((g) => !/坐向/.test(g)) && person, good.some((g) => /坐向/.test(g)) && place].filter(Boolean).join('、');
/** 单子的标题（第七轮 C11，x20）：建房安葬日课只勾了安葬的叫「安葬日课」、只勾竖造的叫「建房日课」；其余照日课名。 */
export const sheetTitle = (type: KeTypeId, itemIds: string[]) =>
  type === 'zaozang' && itemIds.length && itemIds.every((x) => x === 'anzang') ? '安葬日课' : type === 'zaozang' && itemIds.length && itemIds.every((x) => x === 'shuzao') ? '建房日课' : KE_TYPES[type].label;
/** 存图的文件名（第六轮 G-63）：红单另标；家用版不带委托编号，用抬头和版次。 */
export const sheetFile = (c: Pick<Commission, 'id' | 'type'>, v: Pick<FinalVersion, 'office' | 'version' | 'home'> & Partial<Pick<FinalVersion, 'items'>>, red: '' | '红单' | '竖排单') =>
  `${v.home ? `${v.office ? `${v.office}-` : ''}${sheetTitle(c.type, v.items?.map((x) => x.itemId) ?? [])}` : `${sheetTitle(c.type, v.items?.map((x) => x.itemId) ?? [])}-${c.id}`}${red ? `-${red}` : ''}${v.home ? `-第${v.version}版` : ''}.png`.replace(/[\\/:*?"<>|]/g, '');
/** 时辰理由里「和属狗的家人相害」点名是谁（第六轮 G-41）：owners 是生年干支的字 → 称呼（婚嫁里是新郎、新娘）。认不出的照旧。 */
export const namedKin = (t: string, owners: Record<string, string>) =>
  t.replace(/属(\S)的家人/g, (m, a: string) => { const z = ZHI['鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(a)]; return owners[z] ? `${owners[z]}（属${a}）` : m; });
/** 时辰栏手打的「巳时」「巳时（9–11 点）」「9:30」写成和推荐时辰一样（N39-13）；子时要带前一晚的日期，由 hourText 印时补；带别的话的一字不动。 */
export function tidyHour(hour: string, ev?: string): string {
  const h = hour.trim().replace(/時/g, '时').replace(/點/g, '点');
  const t = proTime(h);
  if (!t || t.zhi === '子' || !/^\S时(?:[（(][^（()），,]*点[）)])?$|^[^时]+$/.test(h)) return hour;
  return t.hm ? `${t.zhi}时（${t.hm[0]}:${String(t.hm[1]).padStart(2, '0')}，${hourTag(t.zhi)}）` : proHourLabel(t.zhi, zhiRange(t.zhi), undefined, t.zhi === '午' && noonNote(ev) ? `，${NOON_NOTE}` : '');
}
/**
 * 单子上的时辰（认繁体「時」）：手填的子时写清是前一晚（第四轮 G-28）；午时注明取前半段（第六轮 G-39，同推荐时辰），写了钟点的不加。
 */
export function hourText(hour: string, date: string, ev?: string): string {
  const h = hour.replace(/時/g, '时').replace(/點/g, '点');
  const zhi = /([子丑寅卯辰巳午未申酉戌亥])时/.exec(h)?.[1];
  if (zhi === '午' && noonNote(ev) && !/前半段|\d[:：]\d/.test(h)) return `${h}（${NOON_NOTE}）`;
  // 第三十批 7-16：写「早子时」「晚子时」「夜子时」的是师傅自己的分法，照原样印，不替他补成整个子时的钟点（原来「早子时（前一晚 23 点到当天 1 点）」）
  return zhi === '子' && !/[早晚夜]子时/.test(h) && !/日 ?23 ?点/.test(h) ? `${h}（${hourSpan('子', '', date).span}，${hourTag('子')}）` : h;
}

/**
 * 核对单同一格里说同一件事的几条只留一条（第六轮回归 G-40、新发现 2）：冲某人、和某人生肖相冲；刑某人、和某人生肖相刑；太岁冲某人。
 * 留最重的那条（✕ 先于 ·），已查（✓）的不动。lines：[记号, 文字]。
 */
const SHU12 = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
export function topicOf(x: string): string {
  if (/^已查|^✓/.test(x)) return '';
  // 第八轮 K14-7（u2-RT8）：「最多算平」和「只有 22:10 以后能用」是同一件事（交节当天能用的时辰）
  if (/^(只有[^：]+以后能用|这天没有能用的时辰)|没有能用的时辰，最多算「平」|最多算「平」.*能用的时辰/.test(x)) return 'jie';
  // 第八轮 K14-8（w6-T5）：值日星宿不吉说两遍（「值日的虚宿老说法不吉」「虚宿值日……古书说忌」）
  const su = /值日的(\S)宿|(\S)宿值日|今日(\S)宿/.exec(x);
  if (su && /不吉|忌|凶/.test(x)) return `su:${su[1] ?? su[2] ?? su[3]}`;
  const shu = /（属(\S)）/.exec(x)?.[1] ?? (/（(\S\S)年生/.exec(x) ? SHU12[ZHI.indexOf(/（(\S\S)年生/.exec(x)![1][1])] : '');
  if (!shu) return '';
  // 是谁：「冲新郎（属龙）」「和男方的生肖（属龙）相冲」「刑新娘的生肖」「和新娘（属牛）相刑」；男方、女方就是新郎、新娘
  const who0 = /(?:冲|刑|和)(?:家里的)?([^\s（，、：]+?)(?:的生肖)?（(?:属\S|\S\S年生)/.exec(x.replace(/^提醒：/, '').replace(/^这天(（\S\S?日）)?/, ''))?.[1] ?? '';
  const who = who0 === '男方' ? '新郎' : who0 === '女方' ? '新娘' : who0;
  const k = /太岁/.test(x) ? '岁' : /相刑|刑\S*的生肖/.test(x) ? '刑' : /冲/.test(x) && !/冲\S（\S\S）煞/.test(x) ? '冲' : '';
  return k ? `${k}:${who}:${shu}` : '';
}
export function dedupeLines(lines: [string, string][]): [string, string][] {
  const rank = (m: string) => (m === '✕' ? 0 : m === '·' ? 1 : 2);
  const best = new Map<string, number>();
  lines.forEach(([m, x], i) => { const k = topicOf(x); if (k && (!best.has(k) || rank(m) < rank(lines[best.get(k)!][0]))) best.set(k, i); });
  return lines.filter(([, x], i) => { const k = topicOf(x); return !k || best.get(k) === i; });
}
/** 黑道日对上吉、次吉、平的日子不算不利（第五轮 A-02，同选日子「黑道日，对××不碍事」）。 */
export const heidaoOk = (l: string, label: string) => (/^这天是黑道日/.test(l) ? `这天按通用说法是黑道日（对${label}不碍事）` : l);
// 第七轮 R7：已填过世的人生日的假设句处理挪到 plain.ts（fix16 D-22：选日子、分享与日课单同一处）
export { deadKnownSay } from './plain';
