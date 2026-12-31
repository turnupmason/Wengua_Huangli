/** 日课单的单子本身：有哪几种、怎么存、列表上怎么写。列表页只用这些，排日子的一大套在 pro.ts */
import { fieldHelp } from './fieldHelp';
import { BOOKS_N, nowClock, ymd, MAX_DAY,      type AlmanacJudgedData, type Couple, type EventId,  type Zhu } from './almanacShared';
import { shiftMonth } from './selection';
import { yearOf } from './familyDays';
import { normTime } from '../services/jia';


export type KeTypeId = 'marriage' | 'ruzhai' | 'zaozang' | 'kaiye' | 'zhuangxiu' | 'kaidian' | 'baobao' | 'sangshi';
/** 开业、开店两种日课看店主与店门朝向（开店日课，第五轮裁决 38）。 */
export const isShop = (t: KeTypeId) => t === 'kaiye' || t === 'kaidian';
/** 入宅、装修入伙两种日课都看宅主与女主人、大门朝向（装修入伙日课，第四轮裁决 28）。 */
export const isZhai = (t: KeTypeId) => t === 'ruzhai' || t === 'zhuangxiu';

/** 坐山（二十四山）与四维山兼向（ZHENGLI R35，1.10.0）。 */
export interface Shan {
  shan: string;
  /** 艮巽坤乾四维山：《永吉通书》按兼向分两表（如「兼丑未」）；其余为空。 */
  jian: string;
}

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

export const KE_BASE: Record<Exclude<KeTypeId, 'kaiye'>, KeTypeDef> = {
  marriage: {
    id: 'marriage',
    label: '婚嫁日课',
    items: [
      // 第十一轮 r11-8：订婚、过大礼、结婚三个日子排一张单子；挑法同「选日子」的订婚定亲，默认不勾
      { id: 'dinghun', label: '订婚', ancient: '纳采', ruleEvent: 'dinghun', needs: [], note: '排在过大礼、婚期之前。冲、刑新郎或新娘生肖的日子不列。' },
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
      // 上梁另有「上梁」一件、吉日也另有一篇，这里按《起造吉日》看，不写「上梁」（盲审四 v05m-3：同一天一吉一凶）
      { id: 'shuzao', label: '竖造（起房）', ancient: '竖造', ruleEvent: 'xiuzao', needs: ['shan'], note: `候选依${BOOKS_N}古书合看（《玉匣记》看《起造吉日》一篇，《剋择讲义》专查忌日）；选了坐山、填了宅主生日后再筛：岁破、坐三煞到山不宜，月建冲山不宜，日冲山稍有不利。另列《永吉通书》卷八该山本月竖造吉日与《剋择讲义》该山诸杀，供对照。` },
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
      { id: 'anzao', label: '安灶', ancient: '安灶', ruleEvent: 'anzao', needs: [], note: '灶口朝哪边、要避开的方位，在推算「安灶方位」里看。' },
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
      { id: 'chubin', label: '出殡（移柩）', ancient: '出殡、移柩', ruleEvent: 'chubin', needs: [], note: '按离今天近的排；填了过世的人生日，冲过世的人生肖的差一些。' },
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
      { id: 'bairi', label: '百日宴', ancient: '宴客', ruleEvent: 'bairi', needs: [], note: '百日宴和满月酒同是请客的喜宴，按满月酒的讲究挑；填了宝宝生日，从出生第 100 天起挑，排在满月之后。' },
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
  /** 安灶：客户单上印这一年灶口朝哪边（勾了才印，第七轮 y53f-F）。 */
  zao?: boolean;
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
  /** 安灶印不印灶口朝向；没有这一项的旧定稿照原来的印。 */
  zao?: boolean;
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
  /** 单子的排法：2 = 2026-12-25 起定的稿（客人的单子不印原项目顺序，四柱、冲、回避分行标名，理由带点）；没有的是老稿，照原来的样子重印。 */
  layout?: 2;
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
  /** 从「我家」哪一套带入的、带入那时的生日朝向（ui/ProView.tsx jiaSig）：之后没手改过的，「我家」改了才好说「和定稿时不一样」（盲审三 t20m-B2）。 */
  fromJia?: string;
  /** 合伙人只填了称呼、还没选出生年的：先记着，选了出生年才算进 family（盲审三 t07m-9：离开再回来就没了）。 */
  mateName?: string;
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

/** 开业开店日课进去勾要哪几项（D-0023 第 20 点），建房安葬同；宝宝日课默认家用版（第六轮 G-49：多是家里自己用）。 */
export function newCommission(type: KeTypeId, from: string, now = new Date()): Commission {
  const id = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`; // 委托编号只用数字（2026-12-16 创始人「不要用英文」；原「K20261216-CXUW」）
  // D-0037 Q11 C：婚嫁先问婚期大概几月，默认从下个月起看 6 个月（本月看两个月常常婚期就在后天，纳采、安床排不下）
  const wed = type === 'marriage';
  return { id, type, createdAt: now.toISOString(), office: '', master: '', client: '', couple: null, print: { client: true, couple: true }, from: wed ? shiftMonth(from, 1) : from, months: wed ? 6 : 2, items: type === 'zaozang' || isShop(type) ? [] : KE_TYPES[type].items.map((i) => i.id).filter((x) => !OPTIONAL.has(x)), choices: {}, finals: [], ...(type === 'zaozang' || type === 'sangshi' ? { fen: null, wangRole: '亡者' as const } : {}) }; // 第七轮 pr5 x7、x9、x1：宝宝日课也不默认勾家用版（六种一致）；core4 C10：建房安葬新建默认「亡者」
}
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
export const plusDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

// ---------------------------------------------------------------- 本机存储

export const KEY = 'huangli.pro.v1';
/** 第七轮 R12（同「我家」pk5 K19）：旧数据、导入文件里看不懂的出生时刻（「9点」）读出时按没填算，不让推生年时出错。 */
export function fixTimes(c: Commission): Commission {
  const bad = (['zhuTime', 'nvTime', 'wangTime'] as const).filter((k) => c[k] !== undefined && normTime(c[k]) !== c[k]);
  return bad.length ? { ...c, ...Object.fromEntries(bad.map((k) => [k, normTime(c[k])])) } : c;
}
export const ymOk = (x: unknown) => isStr(x) && /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
export const dayOk = (x: unknown) => realDay(x) && (x as string) >= '1901-01-01' && (x as string) <= MAX_DAY;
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
export const rawList = (): unknown[] => { const all: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(all) ? all : []; };
/** 少了这几样的单子（存到一半的），列表、「我的」和单子本身都画不出来。 */
export const openable = (x: unknown): x is Commission => { const c = obj(x); return !!c && [c.id, c.createdAt, c.office, c.master, c.client].every(isStr) && Number.isFinite(Date.parse(c.createdAt as string)) && Object.keys(KE_TYPES).includes(c.type as string) && Array.isArray(c.items) && Array.isArray(c.finals) && !!obj(c.choices) && !!obj(c.print); };
// 导入时读取失败不能当作空列表，否则会覆盖原来的委托。
/** 夹着一张打不开的，别的照列（原来一张都不出来）。 */
export const readCommissions = (): Commission[] => rawList().filter(openable).map((c) => fixDays(fixTimes(c)));
/** 打不开的那张不列，也不替人删：原样留在后面。 */
export const writeCommissions = (list: Commission[]) => localStorage.setItem(KEY, JSON.stringify([...list, ...rawList().filter((c) => obj(c) && !openable(c))]));
export function loadCommissions(): Commission[] {
  try {
    return readCommissions();
  } catch {
    return [];
  }
}
/** 这一类日课里大家说「哪天办」指的那一件。 */
export const MAIN_ITEM: Record<KeTypeId, string> = { marriage: 'jiaqu', ruzhai: 'banjia', zhuangxiu: 'banjia', kaidian: 'kaiye', kaiye: 'kaiye', zaozang: 'anzang', sangshi: 'anzang', baobao: 'manyue' };
/** 明确是出事的话才不进单子；光是口气像的（ask）照印——认错了，客户单上会少一句（D-0047 第 258 条）。 */
const stop = (t: string | undefined): boolean => !!fieldHelp(t);
/** 客户称呼格里写的是求助的话（多半是早先存下的）：当没填，原话不进单子的名字、不印。 */
export const clientOf = (c: Pick<Commission, 'client'>): string => (stop(c.client) ? '' : c.client.trim());
/**
 * 手打的字里像求助的（多半是早先存下的），一律照没填的算：清单、排期、定稿、印的单子都从这一份出，和格子底下那句「不存、不印」是一个说法。
 * 存在本机的那份（带原话）不动。
 */
export function saidOf(c: Commission): Commission {
  const said = <T extends string | undefined>(t: T) => (stop(t) ? '' : t) as T;
  return {
    ...c, office: said(c.office), master: said(c.master), client: clientOf(c) && c.client, ...(c.addr && { addr: said(c.addr) }), ...(c.phone && { phone: said(c.phone) }),
    ...(c.fenjin && { fenjin: Object.fromEntries(Object.entries(c.fenjin).map(([k, v]) => [k, said(v)])) }),
    choices: Object.fromEntries(Object.entries(c.choices).map(([k, x]) => [k, { ...x, ...(stop(x.hour) && { hour: undefined, hourFrom: undefined, hourNote: undefined }), ...(stop(x.note) && { note: undefined }), ...(x.reasons && { reasons: x.reasons.map(said) }) }])),
  };
}
/** 几张单子靠它分得开：自家开店的写抬头（店名），别的写给谁，没写给谁的写抬头。 */
/** 自家开店那张是哪家店：填了店名的照写；以前把店名写在「写给谁」里的也认。 */
export const shopNameOf = (x: { office: string; client: string }): string => x.office.trim() || (/[店铺馆厂]$/.test(x.client.trim()) ? x.client.trim() : '');
export const orderWho = (c: Commission): string => (c.home && isShop(c.type) && c.office.trim()) || clientOf(c) || (c.home ? c.office.trim() : '');
/** 单子的标题（第七轮 C11，x20）：建房安葬日课只勾了安葬的叫「安葬日课」、只勾竖造的叫「建房日课」；其余照日课名。列表里的叫法也用它（盲审四 v05m-6）。 */
export const sheetTitle = (type: KeTypeId, itemIds: string[]) =>
  type === 'zaozang' && itemIds.length && itemIds.every((x) => x === 'anzang') ? '安葬日课' : type === 'zaozang' && itemIds.length && itemIds.every((x) => x === 'shuzao') ? '建房日课' : KE_TYPES[type].label;
/** 单子叫什么（N39-9）：写客人和哪天办；主要那件没定的说别的已定的那件，都没定就说还没定。 */
export function orderTitle(c: Commission): string {
  const ids = c.items.filter((id) => c.choices[id]?.date);
  const id = ids.includes(MAIN_ITEM[c.type]) ? MAIN_ITEM[c.type] : ids.sort((a, b) => c.choices[b].date!.localeCompare(c.choices[a].date!))[0];
  const it = KE_TYPES[c.type].items.find((i) => i.id === id);
  const d = it && c.choices[it.id].date!;
  return `${orderWho(c) || c.zhuName || sheetTitle(c.type, c.items)}，${d ? `${Number(d.slice(0, 4))}年${md(d)}${it.label.replace(/（.*?）/g, '')}` : '还没定日子'}`;
}
/** 这张单子里今天起最近要办的那一件。 */
export const soonest = (c: Commission, today: string) => KE_TYPES[c.type].items.flatMap((it) => { const d = c.items.includes(it.id) && c.choices[it.id]?.date; return d && d >= today ? [{ it, d }] : []; }).sort((a, b) => a.d.localeCompare(b.d))[0];
/** 最近要办的排前（N39g-3：后天就要纳采的那张沉在最底下），没有要办的照原来的次序接在后面。 */
export const bySoon = (xs: Commission[], today = ymd(new Date())): Commission[] => [...xs].sort((a, b) => (soonest(a, today)?.d ?? '9').localeCompare(soonest(b, today)?.d ?? '9'));
/** 题目已经叫「婚嫁日课」的（没写称呼），下一行不再说一遍（s24m-28）。 */
export const kindSay = (c: Commission): string => ((k) => (orderTitle(c).startsWith(k) ? '' : k))(sheetTitle(c.type, c.items));
/** 单子名字里写的是主要那件，最近要办的是别的，补一句（不然看不出为什么排在前面）。 */
export const soonSay = (c: Commission, today = ymd(new Date())): string => { const x = soonest(c, today); return x && !orderTitle(c).endsWith(`${md(x.d)}${x.it.label.replace(/（.*?）/g, '')}`) ? `最近一件：${yearOf(x.d, today)}${md(x.d)}${x.it.label.replace(/（.*?）/g, '')}` : ''; };
export type Office = Partial<Pick<Commission, 'office' | 'master' | 'addr' | 'phone'>>;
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

export const isStr = (x: unknown) => typeof x === 'string';
// 导入文件里层的栏位（2026-12-14 交互自查：family 是字符串、日期是乱码、生肖是数字、定稿缺干支，页面整个白屏）
export type Loose = Record<string, unknown>;
export const obj = (x: unknown): Loose | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Loose) : null);
/** 单子列表小字的末一样：定稿第几版；一天都没定的写哪天建的，不和标题的「还没定日子」说两遍（盲审二 s22m-12）。 */
// 定稿后又换了日子、加减了事，还没再定稿的，说一声（盲审四 v07m-3：外面看还是旧日子，提醒也按旧的）
export const redated = (c: Commission): boolean => { const f = c.finals[c.finals.length - 1]; return !!f && (f.items.length !== c.items.length || f.items.some((x) => !c.items.includes(x.itemId) || c.choices[x.itemId]?.date !== x.date)); };
/** 定稿以后店名、称呼、署名改过：那一版印的还是旧的（盲审五 w53m-7）。 */
const renamed = (c: Commission): boolean => { const f = c.finals[c.finals.length - 1]; const was = (x: string | undefined, now: string) => x === undefined /* 早先定的稿没记 */ || x === now.trim(); return !!f && !(was(f.office, c.office) && was(f.master, c.master) && (was(f.client, c.client) || f.client === clientOf(c))); };
/** 定稿以后坐山、过世的日子改过（第七轮 y08m-7）。 */
const turned = (c: Commission): boolean => { const f = c.finals[c.finals.length - 1], at = (s?: Shan | null) => `${s?.shan ?? ''}${s?.jian ?? ''}`; return !!f && ((!!f.shan && at(f.shan) !== at(c.shan)) || (f.fen !== undefined && at(f.fen) !== at(c.fen === undefined ? c.shan : c.fen)) || (!!f.zuoqi?.[0] && !!c.death && f.zuoqi[0].date !== plusDays(c.death, 6))); };
export const stageSay = (c: Commission): string => (c.finals.length ? (redated(c) || renamed(c) || turned(c) ? '有改动，还没定稿' : `已定稿第 ${c.finals.length} 版`) : /还没定日子$/.test(orderTitle(c)) && realDay(c.createdAt.slice(0, 10)) ? `${md(ymd(new Date(c.createdAt)))}建的` : '未定稿');
/** 真有这一天（2026-02-30、乱码都不算）。 */
export const realDay = (x: unknown) => isStr(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().slice(0, 10) === x;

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
  return !c.finals.length && [n, { ...n, ...lastOffice(c.id, loadCommissions().filter((x) => x.createdAt < c.createdAt)) /* 只和比它早的比：后一张照它带的馆号，不能反过来把它当空的删了（盲审六 x53m-4） */ }].some((x) => JSON.stringify({ ...c, id: '', createdAt: '' }) === JSON.stringify({ ...x, id: '', createdAt: '' }));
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
