/**
 * 黄历在前端与服务器共用的名目（2026-12-03 用户定：黄历推算全部挪到服务器）。
 * 这里只有事项名、生肖与出处，没有任何择日规则；规则与原文在 server/yuxiaji.ts，只在服务器上运行。
 */
import { godDay, isYa } from './ya';
export const YUXIAJI_SOURCE = { title: '许真君《玉匣记》', url: 'https://zh.wikisource.org/zh-hans/%E7%8E%89%E5%8C%A3%E8%A8%98' };

/**
 * 规则集标识（问卦•黄历 2026-12-06 起）。现行择日规则迁自 Wengua_Meihua@1549c7c，逐字未改，
 * 出处是「现有产品所称来源」：代码注释写维基文库许真君《玉匣记》（用户提供全文），具体底本与卷页尚未核对。
 * 规则有任何改动都要升版本（见 docs/rules/RULE_PROCESS.md），旧定稿按其记录的版本重印。
 */
export const RULESET = {
  id: 'yuxiaji-compat',
  version: '1.41.1',
  label: '现有玉匣记口径',
  status: '沿用旧版、底本待核',
  baseline: 'turnupmason/Wengua_Meihua@1549c7c',
} as const;
export const RULESET_TAG = `${RULESET.id}@${RULESET.version}`;

/**
 * 时间基准（每个字段各用什么时标）。见 docs/decisions/0002-time-basis.md。
 */
export const TIME_BASIS = {
  civilDate: '日期按你手机或电脑所在地的公历日期。',
  // 第四轮 O-07（D-0021 第 30 点）：时辰一律用当地钟点；出生时刻照当地填，出生地选了 App 自己换算，不要先手换
  lunar: '农历日期、节气按北京时间推；时辰用你所在地的钟点。交节时刻在海外另注当地时间。出生时刻照出生地的钟点填，在「出生地」里选地方，这里会自己换算。',
  monthBuild: '按月份论吉凶的（比如黄道黑道、天德月德、出嫁的吉利月），月份以节气为界，不按农历初一：过了立春才算正月，过了惊蛰才算二月，依此类推；交节气当天，这一天的宜忌按新的月份论，交节时刻以前的时辰仍属上个月；立春当天起算新的一年。',
  lunarDayRules: '杨公忌、月忌这类日子按农历算。',
  // 创始人 2026-12-10：「7 万多天里只有 42 天不同…」是自言自语，删掉，只说查得到哪些日子（「核对过」也是自言自语，2026-12-10 一并删）
  supported: '可以查1901年2月19日到2099年12月31日。',
} as const;

export type EventId =
  | 'chuxing' | 'kaiye' | 'qiyue' | 'banjia' | 'maifang' | 'dongtu' | 'shangren' | 'ruxue' | 'kaoshi' | 'shoucai' | 'anchuang' | 'caiyi' | 'qifu' | 'jiaqu'
  // 1.3.0 新增（docs/rules/ZHENGLI.md 第三节 A 级）
  | 'dinghun' | 'shangliang' | 'xiuzao' | 'anzao' | 'anmen' | 'jizao' | 'qiuyi' | 'titou' | 'anzang' | 'chuling'
  // 1.5.0 新增（ZHENGLI.md 第三节 B 级）
  | 'guanji' | 'qiusi' | 'fenjia' | 'jiechu' | 'namao' | 'naquan' | 'zaizhong' | 'maima' | 'maoniu' | 'xingchuan' | 'xiuchu' | 'cangku' | 'zuoce' | 'chuanjing' | 'kaitang' | 'famu'
  // 1.9.0 新增（R-YXJ-C41-001）
  | 'gaiwu' | 'pingji' | 'zhuqiang' | 'jiama' | 'dingsang' | 'shuzhu' | 'kaigou' | 'xietu' | 'andui' | 'anji' | 'caihua' | 'xiezhen' | 'ranbu' | 'xueyi' | 'duanru' | 'chuaner' | 'zaochuan' | 'diaoyu' | 'gemi' | 'zaojiu' | 'hejiang' | 'shangshu' | 'shoufeng' | 'xingfan' | 'jingu' | 'xiayang' | 'zaihe' | 'gehe' | 'rucang' | 'yangcan' | 'majiu' | 'niulan' | 'maizhu' | 'zhujuan' | 'maiqin' | 'qinshe' | 'baochu' | 'pochou' | 'shoumu' | 'suxiang' | 'kaiguang'
  // 1.10.0 新增（ZHENGLI R40，《选择求真》）
  | 'chuchong'
  // 1.12.0 新增（ZHENGLI 11.3，《鳌头通书》）
  | 'jisi' | 'saomu' | 'chuhuo' | 'chaiwu' | 'muyu' | 'yanke' | 'chengfu' | 'gaizang' | 'yangzi' | 'jiebai' | 'susong' | 'xiuqiao' | 'nibi' | 'zhuanglian' | 'kezhang' | 'zuolan' | 'zaochuang' | 'shezhai' | 'jiaoniu' | 'chuanniu' | 'jiaomaju' | 'yangzhan' | 'shixin' | 'zaihua'
  // 1.22.0 新增（R-YXJ-1L0-001）：新名字、沿用旧判定，见 SAME_RULE
  | 'titai' | 'manyue'
  // 1.25.0 新增（D-0021 第 13 点，R-YXJ-1O0-001）：室内装修＝动土的判定，只看日子、不按开山算
  | 'zhuangxiu'
  // 1.28.0 新增（D-0024 第 3、5 点，R-YXJ-1R0-003、005）：入殓、出殡（移柩）出《永吉通书》卷十三；百日宴沿用满月酒（宴客开席）的判定
  | 'rulian' | 'chubin' | 'bairi'
  // 1.29.0 新增（D-0025 第 17 点，R-YXJ-1S0-017）：拾骨（启攒）、立碑、安灵（安牌位）出《剋择讲义》第八、九期；修生基从「合寿木开生坟」拆出
  | 'shigu' | 'libei' | 'anling' | 'shengji'
  // 1.30.0 新增（D-0026 第 5 条，R-YXJ-1T0-005）：烧灵屋（糊灵厝）、安灵屋（入灵厝）、修方、附葬祖坟，忌例出《剋择讲义》；日表沿用 SAME_RULE 指的那件事
  | 'hulingcuo' | 'rulingcuo' | 'xiufang' | 'fuzang'
  // 1.31.0 新增（D-0027 第 7 条，R-YXJ-1U0-007）：裁寿衣，日表与忌例沿用裁衣（《剋择讲义》书页 91 另忌三合入墓、宜娄宿）
  | 'caishouyi';

/** 可择的事，按页面上的次序。 */
export const EVENT_LIST: { id: EventId; label: string }[] = [
  { id: 'jiaqu', label: '婚嫁' },
  { id: 'chuxing', label: '出行远行' },
  { id: 'kaiye', label: '开业开张' },
  { id: 'qiyue', label: '签约交易' },
  { id: 'banjia', label: '搬家入宅' },
  { id: 'maifang', label: '买房置产' },
  { id: 'zhuangxiu', label: '室内装修' },
  { id: 'dongtu', label: '破土动工' },
  { id: 'shangren', label: '上任入职' },
  { id: 'ruxue', label: '入学拜师' },
  { id: 'kaoshi', label: '考试面试' },
  { id: 'shoucai', label: '收账纳财' },
  { id: 'anchuang', label: '安床' },
  { id: 'caiyi', label: '裁衣做衣' },
  { id: 'qifu', label: '祈福还愿' },
  { id: 'dinghun', label: '订婚定亲' },
  { id: 'shangliang', label: '上梁' },
  { id: 'xiuzao', label: '修造起房' },
  { id: 'anzao', label: '安灶' },
  { id: 'anmen', label: '安门' },
  { id: 'jizao', label: '祭灶' },
  { id: 'qiuyi', label: '求医就诊' },
  { id: 'titou', label: '理发剃头' },
  { id: 'anzang', label: '安葬' },
  { id: 'chuling', label: '除灵' },
  { id: 'guanji', label: '冠笄成人礼' },
  { id: 'qiusi', label: '求子' },
  { id: 'fenjia', label: '分家' },
  { id: 'jiechu', label: '借出钱款' },
  { id: 'namao', label: '养猫' },
  { id: 'naquan', label: '养狗' },
  { id: 'zaizhong', label: '栽种' },
  { id: 'maima', label: '买马' },
  { id: 'maoniu', label: '买牛' },
  { id: 'xingchuan', label: '乘船出行' },
  { id: 'xiuchu', label: '修厨房' },
  { id: 'cangku', label: '造修仓库' },
  { id: 'zuoce', label: '作厕' },
  { id: 'chuanjing', label: '穿井修井' },
  { id: 'kaitang', label: '开池塘' },
  { id: 'famu', label: '伐木' },
  { id: 'gaiwu', label: '盖屋封顶' },
  { id: 'pingji', label: '平整地基' },
  { id: 'zhuqiang', label: '筑墙修墙' },
  { id: 'jiama', label: '起工架马' },
  { id: 'dingsang', label: '定磉立柱础' },
  { id: 'shuzhu', label: '竖柱' },
  { id: 'kaigou', label: '开沟排水' },
  { id: 'xietu', label: '谢土' },
  { id: 'andui', label: '安碓磨' },
  { id: 'anji', label: '安装机器' },
  { id: 'caihua', label: '彩画装饰' },
  { id: 'xiezhen', label: '拍照画像' },
  { id: 'ranbu', label: '染布作染' },
  { id: 'xueyi', label: '学手艺' },
  { id: 'duanru', label: '小儿断奶' },
  { id: 'chuaner', label: '穿耳洞' },
  { id: 'zaochuan', label: '造船修船' },
  { id: 'diaoyu', label: '钓鱼捕鱼' },
  { id: 'gemi', label: '收蜂割蜜' },
  { id: 'zaojiu', label: '酿酒造曲' },
  { id: 'hejiang', label: '做酱' },
  { id: 'shangshu', label: '上书陈情' },
  { id: 'shoufeng', label: '受封授职' },
  { id: 'xingfan', label: '外出经商' },
  { id: 'jingu', label: '浸种' },
  { id: 'xiayang', label: '下秧育苗' },
  { id: 'zaihe', label: '插秧' },
  { id: 'gehe', label: '收割' },
  { id: 'rucang', label: '粮食入仓' },
  { id: 'yangcan', label: '养蚕' },
  { id: 'majiu', label: '建马厩' },
  { id: 'niulan', label: '建牛栏' },
  { id: 'maizhu', label: '买猪' },
  { id: 'zhujuan', label: '建猪圈' },
  { id: 'maiqin', label: '买鸡鸭鹅' },
  { id: 'qinshe', label: '建鸡鸭舍' },
  { id: 'baochu', label: '孵小鸡鸭' },
  { id: 'pochou', label: '斩草破土（葬）' },
  { id: 'shoumu', label: '合寿木' }, // 显示为「做寿材」（SHOW_LABEL）；1.29.0 起修生基另为一件（D-0025 第 17 点）
  { id: 'shengji', label: '开生坟' }, // 显示为「修生基」
  { id: 'suxiang', label: '雕塑神像' },
  { id: 'kaiguang', label: '神像开光' },
  { id: 'chuchong', label: '除白蚁灭鼠' },
  { id: 'jisi', label: '祭祀拜神' },
  { id: 'saomu', label: '扫墓祭墓' },
  { id: 'chuhuo', label: '出火移香火' },
  { id: 'chaiwu', label: '拆屋拆旧' },
  { id: 'muyu', label: '洗头沐浴' },
  { id: 'yanke', label: '宴客开席' },
  { id: 'chengfu', label: '成服戴孝' },
  { id: 'gaizang', label: '修坟改葬' },
  { id: 'yangzi', label: '收养入赘' },
  { id: 'jiebai', label: '认亲结拜' },
  { id: 'susong', label: '诉讼打官司' },
  { id: 'xiuqiao', label: '修路建桥' },
  { id: 'nibi', label: '泥壁粉刷' },
  { id: 'zhuanglian', label: '打造首饰妆奁' },
  { id: 'kezhang', label: '刻章刻碑' },
  { id: 'zuolan', label: '小儿学坐' },
  { id: 'zaochuang', label: '造床' },
  { id: 'shezhai', label: '设斋建醮' },
  { id: 'jiaoniu', label: '教牛' },
  { id: 'chuanniu', label: '穿牛鼻' },
  { id: 'jiaomaju', label: '教马驹' },
  { id: 'yangzhan', label: '作羊栈' },
  { id: 'shixin', label: '五谷试新' },
  { id: 'zaihua', label: '栽接花果' },
  { id: 'titai', label: '剃胎头' },
  { id: 'manyue', label: '满月酒' },
  { id: 'bairi', label: '百日宴' },
  { id: 'rulian', label: '入殓' },
  { id: 'chubin', label: '出殡（移柩）' },
  { id: 'shigu', label: '拾骨（启攒）' },
  { id: 'libei', label: '立碑' },
  { id: 'anling', label: '安灵（安牌位）' },
  { id: 'hulingcuo', label: '烧灵屋（糊灵厝）' },
  { id: 'rulingcuo', label: '安灵屋（入灵厝）' },
  { id: 'fuzang', label: '附葬祖坟' },
  { id: 'xiufang', label: '修房子一方' }, // 第二十轮 L11：原「修方（只修房子一方）」放进句子里拗口；搜「修方」照样能找到
  { id: 'caishouyi', label: '裁寿衣' },
];

/**
 * 新名字、沿用旧判定的入口（1.22.0，R-YXJ-1L0-001；创始人 2026-12-07）：服务器按右边那件事判，等级、理由逐日相同，
 * 只让家长找得到；剃胎头另加两句提醒（server/almanac.ts）。撕页宜忌不重复列它们。
 */
/**
 * 只改显示的事项名（D-0022 第 39 点，Q-22：「合寿木开生坟」看不懂）：内部名、接口与基线照旧用古书名，页面、分享上显示这里的名字。
 */
export const SHOW_LABEL: Record<string, string> = { 修房子一方: '修房子的一面' /* 「一方」看不懂（盲审七 y30m-14） */, 作厕: '修厕所' /* 「作厕」没人懂（盲审六 x27m-11、七 y32f-18） */, 理发剃头: '理发', 求医就诊: '看病' /* D-0038 第 7 条：和今日页同名 */, 出火移香火: '安神位（移香火）' /* 第十轮复测 p20-1：搜「安神位」点进去标题、说明都讲安神位 */, 合寿木开生坟: '做寿材、修生基', 合寿木: '做寿材', 开生坟: '修生基' };
export const showLabel = (x: string) => SHOW_LABEL[x] ?? x;
/** 1.30.0（D-0026 第 5 条）：灵屋两件的日表照安灵（祭祀拜神），修方照修造起房，附葬祖坟照安葬；《剋择讲义》忌例各按自己的表（server/b050.ts）。 */
export const SAME_RULE: Partial<Record<EventId, EventId>> = { titai: 'titou', manyue: 'yanke', bairi: 'yanke', zhuangxiu: 'dongtu', hulingcuo: 'anling', rulingcuo: 'anling', xiufang: 'xiuzao', fuzang: 'anzang', caishouyi: 'caiyi' };
export const ruleOf = (e: EventId): EventId => SAME_RULE[e] ?? e;
/**
 * 借日表、但不借《玉匣记》那一篇说宜说忌的事（D-0035 F03 D：室内装修不破土，不借动土篇）。服务器出 judged 时把《玉匣记》动土篇的理由、忌、
 * 和只对破土动工的提醒去掉（server/almanac.ts judgedOf），「每部书怎么说」不列《玉匣记》那一格；等级、先后不变（第九轮 X1）。
 */
export const NO_YXJ = new Set<EventId>(['zhuangxiu']);
/**
 * 不看房子、坟的坐山的事（1.25.0，D-0021 第 13 点）：「室内装修」只看日子，不按开山算（不看岁破、三煞、年克、阴府、月建冲山等）；
 * 破土、新建、自建房看「破土动工」（原「动土装修」，id 仍是 dongtu，旧链接照旧落到它）。
 */
export const NO_SHAN = new Set<EventId>(['zhuangxiu']);

/**
 * 选事分组（界面用，不影响判定）。「常用」与其他组可重复；其余各组合起来须覆盖全部事项（tests/event-groups.test.ts）。
 */
export const EVENT_GROUPS: { label: string; ids: EventId[] }[] = [
  // 第六轮 Q-12（x1）：和今日页快捷条一样，出行、理发、考试面试排前头
  { label: '常用', ids: ['chuxing', 'titou', 'kaoshi', 'jiaqu', 'banjia', 'kaiye', 'qiyue', 'zhuangxiu', 'dongtu', 'anchuang', 'qifu'] },
  { label: '婚嫁家庭', ids: ['jiaqu', 'dinghun', 'anchuang', 'guanji', 'qiusi', 'fenjia', 'yangzi', 'jiebai', 'zhuanglian'] },
  // 1.22.0：宝宝的事归一组，家长好找（D-0019 追加确认）
  { label: '宝宝', ids: ['manyue', 'bairi', 'titai', 'duanru', 'chuaner', 'zuolan'] },
  { label: '居家营造', ids: ['banjia', 'maifang', 'dongtu', 'xiuzao', 'shangliang', 'anmen', 'anzao', 'xiuchu', 'zuoce', 'chuanjing', 'cangku', 'kaitang'] },
  { label: '营造工序', ids: ['pingji', 'jiama', 'dingsang', 'shuzhu', 'gaiwu', 'zhuqiang', 'kaigou', 'xietu'] },
  { label: '装修杂项', ids: ['zhuangxiu', 'xiufang', 'chuhuo', 'chaiwu', 'zaochuang', 'nibi', 'caihua', 'andui', 'anji', 'xiuqiao'] },
  { label: '事业财务', ids: ['kaiye', 'qiyue', 'shoucai', 'jiechu', 'shangren', 'xingfan', 'shoufeng', 'shangshu', 'susong', 'kezhang'] },
  { label: '出行学业', ids: ['chuxing', 'xingchuan', 'ruxue', 'kaoshi', 'xueyi', 'zaochuan', 'diaoyu'] },
  { label: '生活', ids: ['caiyi', 'titou', 'qiuyi', 'namao', 'naquan', 'xiezhen', 'ranbu', 'zaojiu', 'hejiang', 'chuchong', 'muyu', 'yanke'] },
  { label: '祭祀', ids: ['qifu', 'jizao', 'jisi', 'saomu', 'suxiang', 'kaiguang', 'shezhai'] },
  // 1.30.0：丧葬加了灵屋两件、附葬祖坟，一组超过 12 个，修坟与给在世的人做的寿材、生基另成一组（两组都算丧事，src/domain/plain.ts isSang、PickView SANG）
  { label: '丧葬', ids: ['rulian', 'chubin', 'anzang', 'pochou', 'chengfu', 'chuling', 'anling', 'hulingcuo', 'rulingcuo', 'fuzang', 'libei', 'shigu'] },
  { label: '修坟寿材', ids: ['gaizang', 'shoumu', 'shengji', 'caishouyi'] },
  { label: '农事', ids: ['zaizhong', 'jingu', 'xiayang', 'zaihe', 'gehe', 'rucang', 'yangcan', 'famu', 'gemi', 'shixin', 'zaihua'] },
  { label: '畜牧', ids: ['maima', 'maoniu', 'majiu', 'niulan', 'maizhu', 'zhujuan', 'maiqin', 'qinshe', 'baochu'] },
];
/** 不在选事里显示的事项（创始人 2026-12-07「牛马羊可以删除了，没人干这个了」）；规则照旧，地址直接带 e= 仍可查。 */
export const HIDDEN_EVENTS: EventId[] = ['jiaoniu', 'chuanniu', 'jiaomaju', 'yangzhan'];
/** 选事里能选的件数（不算上面四件）：开通卡、官网都写这个数（第五轮 N-04；官网 site/huangli 由 tests/round6-wang.test.ts 核对）。 */
export const PICK_COUNT = EVENT_LIST.length - HIDDEN_EVENTS.length;
/**
 * 综合评级真正参与的择日古书，全站说「八部」只从这里取（tests/round11-W2.test.ts 核对静态页也同数）。出处：server/zonghe.ts——
 * 前七部看说宜、说忌（《协纪》《诹吉》同源合一票，D-0010）；《剋择讲义》不计票，专查忌日，1.29.0 起也升降等级（D-0025 第 1 条）。
 */
export const RATING_BOOKS = ['玉匣记', '协纪辨方书', '诹吉便览', '鳌头通书', '臞仙肘后神枢', '董公选择日要览', '历学会通', '剋择讲义'] as const;
export const BOOKS_N = `${'零一二三四五六七八九十'[RATING_BOOKS.length]}部`;

/** 能查的日期范围（历法库与逐日核对范围；越界的地址回到今天，翻页按钮在边界停住）。 */
export const MIN_DAY = '1901-02-19';
export const MAX_DAY = '2099-12-31';
/** 合法且在范围内的日期（2026-02-30、2026-13、2100-01 之类回到今天，AI 用户 u5）。 */
export const isDay = (s: string | null | undefined): s is string => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s) || s < MIN_DAY || s > MAX_DAY) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getMonth() === m - 1 && t.getDate() === d;
};
export const MIN_MONTH = MIN_DAY.slice(0, 7);
export const MAX_MONTH = MAX_DAY.slice(0, 7);

const ZHI = [...'子丑寅卯辰巳午未申酉戌亥'];
const ANIMAL = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
export const ZODIAC = ZHI.map((zhi, i) => ({ zhi, animal: ANIMAL[i] }));

export interface Couple {
  /** 女方、男方生肖（地支）。1.25.0（D-0021 第 23 点，F-44）：可以只知道一方，另一方不填；只按一方算。 */
  bride?: string;
  groom?: string;
  /** 选填：女方、男方生年干支（立春为界），地支须与生肖一致。填了加看六十女与本命禄贵马空亡等提示（1.10.0，只提醒）。 */
  brideGz?: string;
  groomGz?: string;
  /** 1.23.0（F-06）：男方没有父母（公婆）在、女方没有父母在；勾了不再因「妨翁姑」「妨父母」降等（《玉匣记》「无翁姑或父母者不忌」）。 */
  noWengGu?: boolean;
  noFumu?: boolean;
}
/** 缓存键：生肖加生年干支（加两个勾选）。 */
export const coupleKey = (c?: Couple | null) => (c ? `${c.bride}${c.groom}${c.brideGz ?? ''}${c.groomGz ?? ''}${c.noWengGu ? 'W' : ''}${c.noFumu ? 'F' : ''}` : '');

export type Level = '上吉' | '吉' | '忌';

const pad = (n: number) => String(n).padStart(2, '0');
/** 这台设备现在不在东八区（第四轮 O-14：海外的出生地必选；O-12：交节时刻另注当地时间）。 */
export const overseas = (at = Date.now()) => new Date(at).getTimezoneOffset() !== -480;

/**
 * 交节时刻换成当地时间（第四轮 O-12，D-0021 第 30 点）：文中每个「北京时间H时MM分」（前面可带「前一天」）写成「当地M月D日H时MM分（北京时间H时MM分）」——
 * 补做2（x17-T2）：先当地后北京，和服务器的「当地9时10分（北京时间22时10分）」同一顺序（原来先北京后当地，同屏两种写法）；
 * date 是北京时间那天的公历日期。东八区（大陆、港澳、台湾、新加坡等）不注；tz 不给用设备时区。
 */
/** 某一瞬间（UTC 毫秒）在 tz 的钟面比 UTC 快多少分钟。 */
export function offsetMin(utc: number, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(utc).map((x) => [x.type, x.value]),
  );
  return (Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute)) - Math.floor(utc / 60000) * 60000) / 60000;
}

export const WHERE_KEY = 'huangli.where';
export function validZone(zone?: string | null): zone is string {
  if (!zone || !/^[A-Za-z0-9_+\-/]{1,64}$/.test(zone)) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; }
}
/** 「现在」是哪天几点：按当地；选了「按办事地（北京时间）」的按北京（fix16 B3-16）。event：单选了办事地的那件事，那边现在是哪天几点。 */
export function nowClock(d = new Date(), event = pageEvent()): { day: string; h: number } {
  const timeZone = chosenZone(event);
  if (!timeZone) return { day: ymd(d), h: d.getHours() };
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) };
}
const CITIES: Record<string, string> = {
  'Asia/Shanghai': '北京', 'Asia/Hong_Kong': '香港', 'Asia/Taipei': '台北', 'Asia/Tokyo': '东京',
  'Asia/Singapore': '新加坡', 'Asia/Bangkok': '曼谷', 'Asia/Kuala_Lumpur': '吉隆坡', 'Australia/Sydney': '悉尼',
  'America/New_York': '纽约', 'America/Los_Angeles': '洛杉矶', 'America/Denver': '丹佛', 'America/Chicago': '芝加哥',
  'America/Vancouver': '温哥华', 'America/Toronto': '多伦多', 'Europe/London': '伦敦', 'Europe/Paris': '巴黎',
  // 第八轮 D11（z10、z11、z12、z15）：办事地下拉只列中文常用城市（原来并进系统四百多个英文时区）；常用的放前面，其余按地区排
  'Asia/Macau': '澳门', 'Asia/Seoul': '首尔', 'Asia/Manila': '马尼拉', 'Asia/Jakarta': '雅加达', 'Asia/Ho_Chi_Minh': '胡志明市', 'Asia/Yangon': '仰光',
  'Asia/Phnom_Penh': '金边', 'Asia/Kuching': '古晋', 'Asia/Ulaanbaatar': '乌兰巴托', 'Asia/Kolkata': '新德里', 'Asia/Dubai': '迪拜',
  'Australia/Perth': '珀斯', 'Australia/Melbourne': '墨尔本', 'Australia/Brisbane': '布里斯班', 'Pacific/Auckland': '奥克兰',
  'America/Edmonton': '卡尔加里', 'America/Winnipeg': '温尼伯', 'America/Halifax': '哈利法克斯', 'America/Phoenix': '凤凰城', 'America/Anchorage': '安克雷奇', 'Pacific/Honolulu': '檀香山',
  'America/Mexico_City': '墨西哥城', 'America/Lima': '利马', 'America/Sao_Paulo': '圣保罗', 'America/Argentina/Buenos_Aires': '布宜诺斯艾利斯',
  'Europe/Dublin': '都柏林', 'Europe/Berlin': '柏林', 'Europe/Amsterdam': '阿姆斯特丹', 'Europe/Madrid': '马德里', 'Europe/Rome': '罗马', 'Europe/Moscow': '莫斯科',
  'Africa/Johannesburg': '约翰内斯堡', 'Africa/Cairo': '开罗', 'Africa/Nairobi': '内罗毕', 'Africa/Lagos': '拉各斯',
};
/** 没收录中文名的时区说「当地」，不露英文（第八轮 D11；创始人 2026-12-16「不要用英文」）。 */
export const cityName = (zone: string) => CITIES[zone] ?? '当地';
export const cityZones = () => Object.keys(CITIES);
// 与服务端逐日判定一致，采用选定日期的 UTC 正午偏移。
export function workOffset(date: string, zone = chosenZone()) {
  return zone ? offsetMin(Date.parse(date.slice(0, 10) + 'T12:00:00Z'), zone) : -new Date(date.slice(0, 10) + 'T12:00:00').getTimezoneOffset();
}

const CN_TZ = new Set(['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Chungking', 'Asia/Harbin', 'Asia/Urumqi', 'Asia/Kashgar', 'PRC', 'Asia/Hong_Kong', 'Asia/Macau', 'Asia/Taipei', 'ROC', '']);
const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
/** 手机所在地是不是国内（大陆、港澳台）；认不出、只给 UTC 的当在国内，不说「你在国外」的话。 */
export const inChina = (tz = deviceTz()): boolean => CN_TZ.has(tz) || /^(UTC|GMT|Etc)/.test(tz);
/** 过年当地放不放假：大陆、港澳台、新加坡、马来西亚；按办事地，没选的按手机。别处除夕、初一是平常日子，「店早关」「工人放假」「多数人放假」都不说（N36h-5）。 */
export const nianOff = (tz = chosenZone() ?? deviceTz()): boolean => inChina(tz) || /^Asia\/(Singapore|Kuala_Lumpur|Kuching)$/.test(tz);
/** 手机在过年放假的地方：新加坡、马来西亚和国内同一个钟、当地也过年，不当「在国外过年」（D-0047 第 149 条）；要那张单子的自己点「不回家过年」。 */
export const nianLocal = (): boolean => nianOff(deviceTz());
/** 除夕、初一那句旧俗提醒，不放假的地方去掉「多数人放假」。 */
export const nianSay = (t: string): string => (t.includes('多数人放假、') && !nianOff() ? t.replace('多数人放假、', '多') : t);
/**
 * 时辰按北京时间排（办事地在国内）还是按手机所在地（D-0024 第 25 点）：当前这一套「我家」记的 where 为准；
 * 这一套没记过（旧数据、还没填我家）照全站开关 huangli.where（第六轮回归 O-02）。存在本机。
 */
let whereMemo: [string | null, string | null, string | undefined] | null = null;
/** 日课单按委托自己的办事地（第八轮 K3）：日课单页打开时设，离开时清（null）。shortcut: 模块级状态，同一时刻只有一份日课单页。 */
let zoneOverride: { zone: string | undefined } | null = null;
export const setZoneOverride = (z: { zone: string | undefined } | null) => { zoneOverride = z; };
/** 委托记的办事地 → 时区（cn 北京、local 手机所在地不设、其余照时区名）。 */
export const zoneOfWhere = (w: string) => (w === 'cn' ? 'Asia/Shanghai' : w === 'local' || !validZone(w) ? undefined : w);
/**
 * 只给某件事选的办事地（第十一轮 r12-3：在婚嫁那天改按北京时间，今日页、小六壬全跟着变）：{ 事项: 'cn' | 'local' }，存在本机。
 * 选日子看这件事时生效；今日页常看、倒数、日历取这件事的等级时也照它（services/api.ts zoneOfEvent）。
 */
const EVENT_WHERE = 'huangli.where.event.v1';
const eventWheres = (): Record<string, unknown> => { try { const x: unknown = JSON.parse(localStorage.getItem(EVENT_WHERE) ?? '{}'); return x && typeof x === 'object' ? x as Record<string, unknown> : {}; } catch { return {}; } };
/** 出门、回国、返程的钟点是人在出发地的钟点，一律照手机所在地，不跟着办事地改（盲审五 w18m-4：在温哥华填的 10:30 被当成北京 10:30，临走那天说成「昨天回国」）。 */
export const eventWhere = (e: string): 'cn' | 'local' | undefined => { if (e === 'chuxing') return chosenZone('') ? 'local' : undefined; const v = e ? eventWheres()[e] : undefined; return v === 'cn' || v === 'local' ? v : undefined; };
/** v 为 null：不单选，跟着全部走。存不了返回 false。 */
export function setEventWhere(events: string[], v: 'cn' | 'local' | null): boolean {
  try { localStorage.setItem(EVENT_WHERE, JSON.stringify({ ...eventWheres(), ...Object.fromEntries(events.map((e) => [e, v ?? undefined])) })); return true; } catch { return false; }
}
/** 选日子页正看着哪件事（地址里的 e=）；别的页给空。 */
export const pageEvent = () => (typeof location === 'undefined' ? '' : /^#\/pick\?(?:.*&)?e=(\w+)/.exec(location.hash)?.[1] ?? '');
/** event：按哪件事的办事地；空字符串＝全部的那个。 */
export function chosenZone(event = pageEvent()): string | undefined {
  if (zoneOverride) return zoneOverride.zone;
  const own = eventWhere(event);
  if (own) return own === 'cn' ? 'Asia/Shanghai' : undefined;
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('huangli.jia.v2'), g = localStorage.getItem('huangli.where');
    if (whereMemo && whereMemo[0] === raw && whereMemo[1] === g) return whereMemo[2];
    let w: unknown;
    try {
      const s = JSON.parse(raw || 'null') as { cur?: unknown; sets?: { where?: unknown }[] } | null;
      const sets = Array.isArray(s?.sets) ? s!.sets.filter((x) => x && typeof x === 'object') : [];
      w = sets.length ? sets[Math.min(Math.max(0, Number(s!.cur) || 0), sets.length - 1)].where : undefined;
    } catch { /* 坏了照全站开关 */ }
    const value = typeof w === 'string' && (w === 'cn' || w === 'local' || validZone(w)) ? w : g;
    const zone = value === 'cn' ? 'Asia/Shanghai' : value !== 'local' && validZone(value) ? value : undefined;
    whereMemo = [raw, g, zone];
    return zone;
  } catch { /* 无本机存储时按设备时区 */ }
}
export const whereCnStored = () => chosenZone() === 'Asia/Shanghai';
/** 第八轮 F49（创始人选 B）：港澳台和北京同一时间，「北京时间…」后注一句（今日页时辰卡已有，选日子详情、分享文字补上）。 */
const SAME_TIME: Record<string, string> = { 'Asia/Taipei': '台湾', 'Asia/Hong_Kong': '香港', 'Asia/Macau': '澳门' };
// 繁体台湾、香港的字表已把「北京时间」写成「北京時間（台灣同一時間）」「香港／北京時間」（fanti.ts），不再注第二遍
const fanSaid = () => typeof document !== 'undefined' && document.documentElement.lang === 'zh-Hant'; // 人在港澳台、选了繁体的，字表都照当地说法（fanti.ts toFan）
export function sameTimeNote(text: string, tz = deviceTz()): string {
  const where = SAME_TIME[tz];
  if (!where || chosenZone() || fanSaid()) return text;
  return text.replace(/(北京时间 ?\d{1,2}:\d{2}) ?(?!（)/g, `$1（${where}同一时间）`);
}
export function bjLocal(text: string, date: string, tz?: string): string {
  // 绝大多数宜忌没有交节时间，不必反复读取本机办事地。
  if (!text || !text.includes('北京时间')) return text;
  // 第六轮回归 O-02：海外选了「办事地在国内，按北京时间排」的，不再注当地时间（services/api.ts whereCn）
  tz ??= chosenZone();
  if (tz === 'Asia/Shanghai') return text;
  return text.replace(/(前一天)?北京时间 ?(\d{1,2}):(\d{2})( ?)/g, (all0, prev, h, m, sp: string, at0: number) => {
    const all = all0.slice(0, all0.length - sp.length); // 第九轮 RF5：钟点后的空格换成括号时去掉（「（北京时间 22:10）交」）
    // 第八轮二轮 pro#1（K3-3）：服务器已写成「当地 6:10（北京时间 22:10）」的，括号里那个不再注当地，不出两层括号
    if (text[at0 - 1] === '（') return all0;
    const [y, mo, d] = date.split('-').map(Number);
    const at = Date.UTC(y, mo - 1, d - (prev ? 1 : 0), Number(h) - 8, Number(m));
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }).formatToParts(at).map((x) => [x.type, x.value]));
    const local = `${Number(p.month)}月${Number(p.day)}日 ${Number(p.hour)}:${p.minute}`;
    const bj = new Date(at + 8 * 3600000);
    // 第六轮 O-05：新加坡、吉隆坡、马尼拉、珀斯等同是东八区的海外地方，写明当地同一时间，不让人以为要换算（港澳台、大陆不注）
    if (local === `${bj.getUTCMonth() + 1}月${bj.getUTCDate()}日 ${bj.getUTCHours()}:${m}`) return CN_TZ.has(tz ?? deviceTz()) ? sameTimeNote(all0, tz ?? deviceTz()) : `${all}（当地同一时间）`;
    // 第九轮 iOS 终版（冬至「当地 12月21日 20:50（北京时间 4:50）」）：北京那边已是另一天的，括号里写上北京的日期
    const bjMd = `${bj.getUTCMonth() + 1}月${bj.getUTCDate()}日`;
    return `当地 ${local}（${bjMd === `${Number(p.month)}月${Number(p.day)}日` ? all : `北京时间 ${bjMd} ${Number(h)}:${m}`}）`;
  });
}

/**
 * 交节那句（jiaojieOf 经 bjLocal 注了当地时间）：当地是前一天交的，这天整天都在交节以后；当地是后一天交的，整天都在交节以前（第五轮 O-03 y2）。
 * 时辰盘已按同一时刻比（服务器 tz），这一句跟着改，不再说「交节以前的时辰仍属上个月」。
 */
export function jieLocalDay(text: string, date: string): string {
  const m = /^(.*?当地 ?(\d+)月(\d+)日.+?交\S+?)：交节以后才按节气算(\S+?)，交节以前的时辰仍属(\S+)$/.exec(text);
  if (!m) return text;
  // 节不会落在 1 月 1 日前后（小寒在 1 月 5、6 日），月日直接比
  const local = Number(m[2]) * 100 + Number(m[3]);
  const here = Number(date.slice(5, 7)) * 100 + Number(date.slice(8));
  if (local === here) return text;
  return local < here ? `${m[1]}：当地这一整天都在交节以后，按节气算${m[4]}` : `${m[1]}：这天照历书算${m[4]}；当地的时辰都还在交节以前，按${m[5]}排` /* 和顶上的月柱对得上（r05-30-3） */;
}

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// ---------------------------------------------------------------- 服务器答复的格式（/api/almanac）

/** 撕页：一天的宜忌（免费）。 */
export interface AlmanacLeafData {
  date: string;
  ganzhi: string;
  jianchu: string;
  lunarLabel: string;
  festival: string;
  jieqi: string;
  yearGanzhi: string;
  monthGanzhi: string;
  yearAnimal: string;
  chong: string;
  chongGanzhi: string;
  sha: string;
  /** 黄道 / 黑道 / 可用 / 不宜。 */
  huangHei: string;
  xiu: string;
  star: string;
  pengzu: string;
  /** 1.10.0：日家紫白九星、用日旺相休囚（《选择求真》，只作资料）。 */
  zibai?: string;
  wangxiang?: string;
  yi: string[];
  ji: string[];
  /** 每件事这天的综合等级（1.27.0，D-0023 第 1 点：今日「常看的几件」与选日子取同一结论；婚嫁要双方生肖，不在内）。 */
  tiers?: Partial<Record<EventId, ZongTier>>;
  /** 按「我家」另算时（POST kind:'leaf'）：降等的头几条相主原因（原话，页面译成白话；第五轮 H-17：只说不太适合、不说为什么）。 */
  xzWhy?: string[];
  /** 第八轮 R14：按事给的「我家」降等原因（原话）；页面说哪件事不太合适就取哪件事的，别拿做寿材的理由说出行。 */
  xzWhyBy?: Partial<Record<EventId, string[]>>;
  /** 1.30.0（D-0026 第 4 条）：这天有日食、月食时的一句（「这天有月全食（北京能看见）」）。 */
  eclipse?: string;
  /** 第八轮三 today#6：理发、洗澡、看病这天合看是凶时，书上点了名的凶日（《协纪》卷十忌这件事的神煞、臞仙的凶日名），总评说「逢××」；只是说明，不改等级。 */
  smallWhy?: Partial<Record<EventId, string[]>>;
  /** 第十一轮：《协纪》月表这天宜的日常小事（原词：扫舍宇、沐浴……），没有大事可办的日子拿来说能做什么（dayTip.ts）；不改等级、不进宜忌栏。 */
  xiao?: string[];
  /** 时令：数九、三伏第几天，七十二候到哪一候（dayMore.ts wuhou）；k：过节、交节气前后换成古书里的一句，点开是「古书里的××」（jieQuotes.ts）。 */
  wu?: { n?: string; say: string; k?: string; hou?: string };
}

/** 「今日」古籍资料一项（免费，只作资料、不判吉凶；ZHENGLI 11.5 T1）：几行「名—值」，加出处与按语。 */
export interface ZiliaoSection {
  id: string;
  title: string;
  /** 白话：今天（今年、本月）是什么情况。 */
  now: string;
  rows: [string, string][];
  src: string;
  note?: string;
  /** 只有「方位」（fangwei）给：出门头几步朝哪边（chuxing.ts stepFang）；喜神、财神两边这天都不宜往的不给。 */
  step?: { to: string; by: '喜神' | '财神' };
}
/** 十二时辰之一：黄黑道与其宜忌、诸书合看的吉凶（1.18.0，D-0014），吉神、凶神（各注书名与白话），其他异说。 */
export interface ZiliaoHour {
  zhi: string;
  range: string;
  dao: string;
  huang: boolean;
  verdict: '大吉' | '吉' | '次吉' | '平' | '凶' | '大凶';
  /** 说宜、说忌的书（如「《协纪》」「《鳌头》」）。 */
  yiBy: string[];
  jiBy: string[];
  yi: string;
  good: string[];
  bad: string[];
  /** 只对某些事才忌的提示（截路空亡「出门注意」、旬中空亡「嫁娶、上任、修造注意」），不计入综合。 */
  notes: string[];
  /** 别家之说（乌兔经、《选择》等），列出参考，不计入综合。 */
  ref: string[];
  other: string[];
}
/** GET /api/almanac/ziliao?d=YYYY-MM-DD */
export interface AlmanacZiliao {
  date: string;
  sections: ZiliaoSection[];
  hours: ZiliaoHour[];
}

/** 月历一格（免费）：农历或节日、黄道与百事忌两种小点。 */
export interface AlmanacCellData {
  date: string;
  sub: string;
  subKind: '' | 'fest' | 'jq' | 'month';
  /** 节日那天也交节气（七夕又立秋）：格子里只写节日，节气在月历下面说一句 */
  jq?: string;
  huangdao: boolean;
  baishi: boolean;
  /** 黄道日但能办的事不多（撕页首句同一份判断）：点画空心（第十轮复测 p03-N2） */
  soft?: true;
}

/** 选一件事时一天的判语（会员）。 */
export interface AlmanacJudgedData {
  date: string;
  level: Level;
  reasons: string[];
  cautions: string[];
  ji: string[];
  lunarLabel: string;
  ganzhi: string;
  jianchu: string;
  /** 综合评级（1.13.0 起；1.14.0 起六票合看，D-0010）：等级与排序依据。 */
  zonghe?: AlmanacZonghe;
  /** 交节当天：交节以前（时辰在交节之前）按上个月这天的判语（1.26.0，D-0022 第 1 点；出日课定在交节前的时辰时，等级与理由按它写）。 */
  jieOld?: { level: Level; reasons: string[]; zonghe: AlmanacZonghe };
  /** 海外（第六轮 O-06 按当地钟点判时段里能用的时辰）等级和按北京时间不同的那天：北京的等级、当地这件事时段里能用的钟点（第七轮 C1，只给页面说明）。 */
  tzDiff?: { bj: ZongTier; hours: string };
  /** 好时辰到几点为止；一直到这件事时段末尾的不写（decisive.ts goneToday）。 */
  till?: number;
  /** 只有一两段能用的好日子，其中最好的一段（「15–17 点」，rank.ts bestIn）；写「只有 15–19 点能用，15–17 点最好」用。 */
  best?: string;
  /** 第八轮第二轮 pick#17（X3-2）：不是交节日、这件事的时段里能用的时辰只剩一两个（如「卯时（5–7 点）」），列表、最吉卡注一句；不改等级和先后。 */
  few?: string;
  /** 日课单：这天的时辰按 domain/proHours.ts 分过了；没有这个记号（服务器还是旧的）的，候选卡不写钟点。 */
  proHrs?: true;
  /** 日课单：能用的时辰里一个好的都没有（只剩「平」的，或都和新人不合、要退一步）。和免费预告 TeaserDay.nh 一个意思；不改等级。 */
  nh?: true;
  /** 当天回避（1.29.0，D-0025 第 18 点）：入殓、出殡、下葬那一刻哪些生年、岁数的人避开，出殡周堂值谁；只在师傅的日课单（专业版）上印。 */
  huibi?: string[];
  /** 1.30.0（ZHENGLI 16B-41、16C-05）：师傅核对单上的资料（安后土吉凶方、大小月建），不改判定、只印核对单。 */
  ziliao?: string[];
  /** 入殓、出殡不能等（1.40.0，D-0035 F16 B）：离今天这么多天以内的俗忌日照常排第一，不让（nearFirst）。 */
  soon?: number;
  /**
   * 黄历规则更新后这天的等级变了（第八轮 F04，D-0035 推荐 B；server/ruleChange.ts）：at 更新日期，from／to 前后等级，why 原因，
   * general＝填了「我家」时这是不看家里情况的变化；say 现成一句（不出版本号）。
   */
  change?: { at: string; from: ZongTier; to: ZongTier; why: string[]; general?: true; say: string };
}
/**
 * 海外等级与北京不同的那天说一句（第七轮 C1，x18、x16）：选日子详情、最吉卡、今日常看、分享文字同一句。
 * 日子的干支、宜忌按北京日期；这件事能不能用按所在地的钟点。
 */
export function tzDiffSay(tier: string, t?: { bj: string; hours: string }, who = '你'): string {
  if (!t || t.bj === tier) return '';
  const zone = chosenZone();
  const place = zone ? cityName(zone) : who + '所在地';
  return TIERS.indexOf(tier as ZongTier) < TIERS.indexOf(t.bj as ZongTier)
    ? `这是按${place}的钟点算的（${t.hours}有能用的时辰）；在国内办（按北京时间）只算「${t.bj}」`
    : `按${place}的钟点，这天这件事一般办的时段里没有能用的时辰，所以只算「${tier}」；在国内办（按北京时间）是「${t.bj}」`;
}

export type ZongTier = '上吉' | '次吉' | '平' | '凶' | '大凶';
/** 综合评级（docs/decisions/0008-zonghe.md、0010-zonghe-liujia.md）：玉匣记、协纪（与诹吉便览合一票）、鳌头、臞仙、董公、历学会通六票合看。 */
export interface AlmanacZonghe {
  tier: ZongTier;
  /** 同等级内的排序键，越大越好，逐项比较。 */
  key: number[];
  /** 说宜／说忌的书。 */
  yes: string[];
  no: string[];
  /** 协纪宜忌等第（上、上次、中、中次、下、下下；不在表内为 null）。 */
  dengdi: string | null;
  why: string[];
  /** 相主扶山（1.15.0，D-0011）：填了事主生年或住宅坐山才有。veto 否决（封顶凶）、minor 降一等、good 吉项、notes 只提醒。 */
  xz?: { cls: string; veto: string[]; minor: string[]; good: string[]; notes: string[] };
  /** 不算整年那几条（岁破、三煞、年运克、阴府、婚凶年、太岁冲新人）时的等级与那几条（1.25.0「退一步」，只作参考，等级不变）。 */
  unYear?: { tier: ZongTier; why: string[] };
  /** 别的书有没有这件事的名目（只作说明：页面据此推「为什么是这一等」，第六轮 A-26；不影响等级）。 */
  mapped?: boolean;
  /** 几部书合看的等级（升降之前，1.27.0）：页面「为什么」从这里起算（旧定稿快照没有这一项，按书数倒推）。 */
  base?: ZongTier;
  /** 《玉匣记》没有这件事的专篇、那一票用别的书的专门吉日名单时，是哪部书（第七轮 C4，x19：满月酒、宴客用《鳌头通书》）；只给页面叫名字，不影响等级。 */
  slot?: string;
  /** 说到这件事却没算票的（《董公》干支细判，fix14 K1）：一句如实说明，不影响等级。 */
  unvoted?: string;
  /** 同级排后的「我家」原因（1.40.0，D-0035 F30、F08：冲主事人、本命日、安床冲夫妻另一位）；只说为什么排后，等级不变。D-0037 Q3：宴客赤口、破家日，书点名的伏断也在这里。 */
  back?: string[];
  /** 跨档排后的俗忌（D-0037 Q1 B：婚嫁、订婚、入宅、开业、宴客逢正月初一、初三赤狗、元宵、除夕）：有低一档但不逢俗忌的日子时不当第一张，等级不变（compareZonghe）。 */
  jump?: string[];
}
/** 「我家」资料：事主（宅长）生年干支、女主人生年干支、住宅坐山。生日只存在设备上，只传干支与坐山。 */
export interface Zhu {
  gz?: string;
  nv?: string;
  shan?: string;
  /** 坟的坐山（只给安葬等葬事用；出日课造葬填，「我家」的房子坐山不用于葬事，1.20.0）。 */
  fen?: string;
  /** 四维山（艮巽坤乾）的兼向（如「兼丑未」，坐的一侧是第二个字；1.29.0，D-0025 第 3 点）：出日课选了兼向的才有，管 shan 或 fen 里用到的那一个坐山。 */
  jian?: string;
  /** 过世的人的生年干支（1.27.0，D-0023 第 6 点：丧事冲逝者降一等；gz 是主祭的人，冲主祭只提醒）。 */
  wang?: string;
  /** 「我家」这一套是一个人（单身；D-0036 第 3 条）：gz、nv 是同一个人（单身女性的 nv 当女命用）。夫妻同年同干支的不带，仍算两个人。 */
  one?: '1';
  /** gz、nv 两格各是谁（「我家」的称呼，如丈夫、妻子、新郎、新娘；以妻子为主时换位）。只给页面用，服务器不收。 */
  who?: [string, string];
  /** 女主人（安床、安灶、六十女看的女命）的称呼：不随「以谁为主」换位（第六轮 B-15、C-05）。只给页面用，服务器不收。 */
  her?: string;
}
/** 二十四山（从子起顺时针，每山 15°，子居 0°）。 */
export const SHAN_RING = [...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'];
const DIR16 = ['北', '北偏东', '东北偏北', '东北', '东北偏东', '东偏北', '东', '东偏南', '东南偏东', '东南', '东南偏南', '南偏东', '南', '南偏西', '西南偏南', '西南', '西南偏西', '西偏南', '西', '西偏北', '西北偏西', '西北', '西北偏北', '北偏西'];
/** 坐山 → 大门朝向的白话与度数范围（门朝向＝坐山对面）。 */
export function menXiang(shan: string): { dir: string; from: number; to: number } {
  const i = (SHAN_RING.indexOf(shan) + 12) % 24;
  const c = i * 15;
  return { dir: DIR16[i], from: (c - 7.5 + 360) % 360, to: c + 7.5 };
}
/** 「我家」资料的白话：丈夫（单身说「你」）属什么、妻子属什么、大门朝某方（创始人 2026-12-07：直接说人、不出干支）。 */
const shuOf = (gz: string) => `属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gz[1])]}`;
export const zhuPlain = (z: Zhu, single = false, [a, b] = z.who ?? (single ? ['你', '你'] : ['丈夫', '妻子'])) => [z.gz && `${a}${shuOf(z.gz)}`, !single && z.nv && `${b}${shuOf(z.nv)}`, z.shan && `大门朝${menXiang(z.shan).dir}`].filter(Boolean).join('，');
export const zhuKey = (z?: Zhu) => (z && (z.gz || z.nv || z.shan || z.fen || z.wang) ? `${z.gz ?? ''}${z.nv ?? ''}${z.shan ?? ''}${z.fen ? `/${z.fen}` : ''}${z.jian ? `+${z.jian}` : ''}${z.wang ? `~${z.wang}` : ''}${z.one ? '!' : ''}` : '');
export const TIERS: ZongTier[] = ['上吉', '次吉', '平', '凶', '大凶'];
/** 显示用等级：有综合评级用综合评级；旧定稿快照只有玉匣记等级时照旧折算。 */
export const tierOf = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'>): ZongTier => j.zonghe?.tier ?? (j.level === '忌' ? '凶' : j.level === '上吉' ? '上吉' : '次吉');
/** 候选：上吉、次吉、平（平＝诸书有分歧，排在后面）。 */
export const isGood = (j: Pick<AlmanacJudgedData, 'level' | 'zonghe'>) => TIERS.indexOf(tierOf(j)) <= 2;
/**
 * 退一步的日子（1.25.0，D-0021 第 4、5 点；等级不放宽，只另列，写明是退一步）：
 * 一般的事——只犯整年的一条、不算这一条时到「次吉」以上（其余都吉）的，最多 10 天；
 * 葬事（丧事不能等）——不算整年那几条时不凶（「平」以上）的，离今天最近的 3 天（1.26.0 起按日子先后）。一般的事按不算时的等级排先后。
 */
/**
 * 1.26.0（D-0022 第 45 点）：只降一等的房子坐向逢年克山家、阴府太岁，不算进「只犯一条」的那一条（坐癸新房整年犯坐三煞＋阴府、岁破＋年克，也有退一步名单）。
 * 第 12 点：葬事的退一步按离今天最近排（丧事不能等），列最近的几天「平」以上的日子供和师傅商量。
 */
const SOFT_YEAR = /^房子坐向（\S+山）今年逢(年克|阴府)/;
export function tuiYiBu<T extends Pick<AlmanacJudgedData, 'level' | 'zonghe' | 'date'> & { cautions?: string[] }>(days: T[], grave = false): T[] {
  const as = (d: T) => ({ ...d, zonghe: { ...d.zonghe!, tier: d.zonghe!.unYear!.tier } });
  const ok = days.filter((d) => { const u = d.zonghe?.unYear; return !!u && !isGood(d) && !noHourDay({ cautions: d.cautions ?? [] }) /* 回归新发现 3：退一步也不推时段里没有能用时辰的 */ && TIERS.indexOf(u.tier) <= (grave ? 2 : 1) && (grave || u.why.filter((w) => !SOFT_YEAR.test(w)).length <= 1); });
  // 第六轮 F-86（D-0023 第 11 点）：丧事退一步按日子先后，除夕、大年初一、辰日这类俗忌日有别的日子时不排第一
  if (grave) return nearFirst(ok.map((d) => ({ ...d, cautions: d.cautions ?? [] })) as (T & { cautions: string[] })[]).slice(0, 3);
  return ok.sort((a, b) => compareZonghe(as(a), as(b))).slice(0, 10);
}
/** 丧事不能等（1.26.0，D-0022 第 12 点）：安葬（出殡下葬）、斩草破土、成服戴孝按离今天最近的可用日子排先后，等级照标。 */
export const URGENT_SANG = new Set<EventId>(['anzang', 'pochou', 'chengfu', 'rulian', 'chubin', 'anling', 'hulingcuo', 'rulingcuo']); // 1.30.0：灵屋属丧事，按最近排（附葬祖坟同安葬）
/**
 * 能用的时辰那一句（服务器 hourCaution）：「这天没有能用的时辰：…」「只有北京时间22时10分以后能用：…」「只有清早 5–7 点、夜里 9–11 点能用：…」。
 * 第一段是卡上要先说的那一句（lateHead）。
 */
/**
 * 三娘煞（D-0024 第 17 点）：农历每月初三、初七、十三、十八、廿二、廿七，闽南、台湾一带的民间婚嫁俗忌，收录的古书里没有。
 * 只在纳采（订婚定亲）、嫁娶的选日子详情和日课单候选卡提醒一句；不进 cautions、不算 sujiDay，等级、先后都不变。
 */
export const SANNIANG_DAYS = ['初三', '初七', '十三', '十八', '廿二', '廿七'];
export function sanniangSay(lunarLabel: string | undefined, ev: string | null | undefined): string {
  const day = (ev === 'jiaqu' || ev === 'dinghun') && lunarLabel ? SANNIANG_DAYS.find((x) => lunarLabel.endsWith(x)) : undefined;
  return day ? `这天是农历${day}，闽南、台湾一带婚嫁讲究避「三娘煞」（每月初三、初七、十三、十八、廿二、廿七）。这是民间讲究，不影响等级和先后，介意的另挑一天。` : '';
}
/**
 * 俗忌日（1.26.0，D-0022 第 8、9 点；1.27.0 D-0023 第 11 点扩到除夕初一、辰日的丧事）：民间习俗提醒、闽台通书另列的嫁娶忌、寅日丧事「寅不祭祀」。
 * 只改先后、不改等级：同级排后；丧事按离今天最近排时，有别的日子就不当「最近能用」第一张。
 * D-0037 Q1：清明、法定假日只同级排后、卡上提醒一句，不进跨档（server jumpOf 的 JUMP_RE 不含清明；跨档只管赤狗、初一、元宵、除夕）。
 */
export const sujiDay = (cautions: string[] = []) => cautions.some((c) => /^民间习俗：|^寅日：彭祖百忌/.test(c) || /《剋择讲义》列为(大忌|嫁娶忌)/.test(c) || /女逢\S日凶——.*闽台通书口径/.test(c));
/** 鬼月、中元（第八轮 R8：日课单鬼月的日子不标「最好」；server zongOf 婚嫁、开业鬼月再排后一位，同一认法）。 */
export const guiyueDay = (cautions: string[] = []) => cautions.some((c) => /^民间习俗：(七月十五|农历七月)/.test(c));
/** 这天碰上的俗忌叫什么（fix14 K2：x20、x9、x3、k8、k14，月份说明不再一律写「如春节、鬼月」）；和 sujiDay 同一份认法。 */
export function sujiNames(cautions: string[] = []): string[] {
  const out: string[] = [];
  for (const c of cautions) {
    let m: RegExpExecArray | null;
    if (/^寅日：彭祖百忌/.test(c)) out.push('寅日（老口诀说这天不宜祭拜）');
    else if (/^民间习俗：彭祖百忌「辰不哭泣」/.test(c)) out.push('辰日（老口诀说这天不宜哭丧）');
    else if ((m = /^民间习俗：(除夕|大年初一)一般不出殡/.exec(c))) out.push(`${m[1]}（一般不办丧事）`);
    else if (/^民间习俗：七月十五/.test(c)) out.push('中元节');
    else if (/^民间习俗：农历七月/.test(c)) out.push('农历七月（鬼月）');
    else if (/^民间习俗：(正月初一|俗说大年初一)/.test(c)) out.push('正月初一（春节）');
    else if (/^民间习俗：正月初三/.test(c)) out.push('正月初三（赤狗日）');
    else if (/^民间习俗：正月十五/.test(c)) out.push('元宵');
    else if (/^民间习俗：清明/.test(c)) out.push('清明');
    else if (/^民间习俗：除夕/.test(c)) out.push('除夕');
    else if ((m = /^(\S+?)：《剋择讲义》列为(大忌|嫁娶忌)/.exec(c))) out.push(`${m[1].replace(/^(\S)日为(\S+?)本命（(属.)）三杀$/, '$1日（$2$3的三杀）')}（闽台通书列为${m[2]}）`);
    else if ((m = /(\S{2})女逢(\S)日凶——.*闽台通书口径/.exec(c))) out.push(`按闽台通书，属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(m[1][1])]}的新娘这天不太好`); // 第八轮 T6.3：不写「辛巳年生的女方逢卯日（闽台通书说凶）」
    else if ((m = /^民间习俗：([^，（]+)/.exec(c))) out.push(m[1]);
  }
  return [...new Set(out)];
}
/** 安葬冲过世的人的生肖（1.27.0，D-0023 第 6 点）：已降一等，也不当「最近能用」第一张。 */
export const chongWang = (d: Pick<AlmanacJudgedData, 'zonghe'>) => !!d.zonghe?.xz?.minor.some((x) => /^日支\S冲亡命本命/.test(x));
/** 入殓、出殡三天内的俗忌日不让（1.40.0，D-0035 F16 B）。 */
export const SOON_SANG: Partial<Record<EventId, number>> = { rulian: 3, chubin: 3 };
export const localDay = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const addDay = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** 丧事按离今天最近排（1.26.0）；俗忌日、冲过世的人的日子，有别的日子时不当第一张（1.27.0，D-0023 第 6、11 点）。
 *  1.40.0（F16）：带 soon 的（入殓、出殡）离 today 三天以内的俗忌日不让；today 不传按本机今天。 */
/** D-0037 Q4 C（sang：丧事按日子先后排时）：俗忌日只让给更晚、等级不比它差的日子（同级排后，次吉一定在平前）；冲过世的人的照旧让（已降一等）。
 *  不是丧事的（日课单按前一件挑、上吉次吉算一档）照旧：一档里有别的日子就让。 */
export function nearFirst<T extends Pick<AlmanacJudgedData, 'date' | 'cautions' | 'zonghe' | 'soon'>>(days: T[], today = localDay(), sang = true): T[] {
  const near = [...days].sort((a, b) => (a.date < b.date ? -1 : 1));
  const ok = (d: T) => !chongWang(d) && (!sujiDay(d.cautions) || (!!d.soon && d.date >= today && d.date < addDay(today, d.soon)));
  const ti = (d: T) => (d.zonghe ? TIERS.indexOf(d.zonghe.tier) : 0);
  const i = near.findIndex((d, j) => !chongWang(d) && (ok(d) || (sang && !near.some((e, k) => k > j && ok(e) && ti(e) <= ti(d)))));
  return i > 0 ? [near[i], ...near.slice(0, i), ...near.slice(i + 1)] : near;
}
/** 丧事第一张逢俗忌、仍排第一时（D-0037 Q4：后面没有一样好、又不逢俗忌的），介意的可用哪一天：后面不逢俗忌、不冲过世的人里等级最好、最近的一天。 */
export function sujiAltOf<T extends Pick<AlmanacJudgedData, 'date' | 'cautions' | 'zonghe'>>(near: T[]): T | undefined {
  if (!near[0] || !sujiDay(near[0].cautions) || chongWang(near[0])) return undefined;
  const ok = near.slice(1).filter((d) => !chongWang(d) && !sujiDay(d.cautions));
  const ti = (d: T) => (d.zonghe ? TIERS.indexOf(d.zonghe.tier) : 0);
  return ok.length ? ok.reduce((a, b) => (ti(b) < ti(a) ? b : a)) : undefined;
}
export const LATE_RE = /^(只有[^：]+能用|这天没有能用的时辰)：/;
/** 这件事的时段里没有能用的时辰（1.27.0，D-0023 第 2 点；1.26.0 只看交节当天）：最多「平」，不进最吉、本月最好、最近能用。 */
/** 第十一轮 r02-5：剪头发、洗澡这类小事，不好的日子只写「不宜」，不写「凶」「大凶」吓人（等级照旧，「为什么」里照列）。 */
export const SMALL_SOFT = new Set<string>(['titou', 'titai', 'muyu', 'caiyi', 'yanke' /* D-0042（L03-3）：约饭 */]);
export const tierWord = (tier: string, ev?: string) => (!/凶/.test(tier) ? tier : ev === 'qiusi' ? '不算好' /* 求子的人不看「凶」（N23-4） */ : SMALL_SOFT.has(ev ?? '') ? '不宜' : tier);
export const noHourDay = (d: Pick<AlmanacJudgedData, 'cautions'>) => d.cautions.some((c) => LATE_RE.test(c) && c.includes('没有能用的时辰'));
/** 这天能不能用：白天没有好钟点的不算；出远门逢「平」的照常走，算（D-0045、32k-1：首页、选日子、出行看日子数的是同一批）。 */
export const canUse = (event: EventId | 'all', d: Parameters<typeof tierOf>[0] & Parameters<typeof noHourDay>[0]) => !noHourDay(d) || (event === 'chuxing' && tierOf(d) === '平');
/**
 * 跨档排后（D-0037 Q1、Q2 B；等级不变，只排先后）：j 2＝按低一档排、排在那一档不跨档的日子后面；1＝同上但不拿「平」顶（胎神月，D-0023 第 10 点）；0 不跨。
 * 只管能用的日子（上吉、次吉、平）。zonghe.jump（服务器给的喜事俗忌）算 2。返回 [排序用的档, 跨档的轻重 0/1/2]。
 * 回归 rg2 v7-B1：同一档里胎神月（1）排在日胎神正在床（2）前面——否则上吉跨下来的日胎神日和次吉的胎神月日打平，又按真实等级把日胎神日排回第一。
 */
export function sortTier(d: Pick<AlmanacJudgedData, 'level' | 'zonghe'>, j = 0): [number, number] {
  const t = TIERS.indexOf(tierOf(d));
  const k = t <= 2 ? Math.max(j, d.zonghe?.jump?.length ? 2 : 0) : 0;
  return !k ? [t, 0] : [k === 2 ? t + 1 : Math.max(t, Math.min(t + 1, 1)), k];
}
/** 先比排序用的档，同档里不跨档的在前，再比真实等级。ja、jb：页面另算的跨档（家有孕妇的胎神，rank.ts compareWith）。 */
export function compareTier(a: Pick<AlmanacJudgedData, 'level' | 'zonghe'>, b: Pick<AlmanacJudgedData, 'level' | 'zonghe'>, ja = 0, jb = 0): number {
  const [x, y] = [sortTier(a, ja), sortTier(b, jb)];
  return x[0] - y[0] || x[1] - y[1] || TIERS.indexOf(tierOf(a)) - TIERS.indexOf(tierOf(b));
}
/**
 * 已按档（或日期段）排好的列表，把跨档排后的日子挪到低一档那一段里不跨档的日子后面（D-0037 Q1、Q2；按日子先后排的日课单、宝宝的事用）。
 * band：这一天在第几段（0 上吉次吉、1 平……）；flat：「平」那一段的编号（j＝1 的不挪进这一段）；late 段（> flat）不动。其余先后不变。
 */
export function jumpBand<T>(xs: T[], band: (d: T) => number, jump: (d: T) => number, flat = 1): T[] {
  const at = (d: T): [number, number] => { const b = band(d), k = b <= flat ? jump(d) : 0; return !k ? [b, 0] : [k === 2 ? b + 1 : Math.max(b, Math.min(b + 1, flat - 1)), k]; };
  return xs.map((d, i) => ({ d, i, r: at(d) })).sort((x, y) => x.r[0] - y.r[0] || x.r[1] - y.r[1] || x.i - y.i).map((x) => x.d);
}
export const CHIKOU = '逢赤口日，老书说不宜请客摆酒，不讲究的照用'; // 推荐卡、当天页一句话（盲审六 x16m-4）
/** D-0037 Q3：同级排后的书点名之忌（宴客赤口、「会客主破家」日、伏断、横天伏断；服务器 zongOf 放进 zonghe.back）。 */
export const shuBackOf = (d: Pick<AlmanacJudgedData, 'zonghe'>) => (d.zonghe?.back ?? []).filter((x) => /^(赤口日|「会客主破家」日|横天伏断|伏断日)/.test(x));
/** 服务器给的喜事俗忌（zonghe.jump）。 */
export const jumpDay = (d: Pick<AlmanacJudgedData, 'zonghe'>) => (d.zonghe?.jump?.length ? 2 : 0);
/** 排先后：等级优先（跨档排后的按低一档，D-0037），同级再逐项比较排序键（越大越好）。 */
export function compareZonghe(a: Pick<AlmanacJudgedData, 'level' | 'zonghe' | 'date'>, b: Pick<AlmanacJudgedData, 'level' | 'zonghe' | 'date'>): number {
  const t = compareTier(a, b);
  if (t) return t;
  const [ka, kb] = [a.zonghe?.key ?? [], b.zonghe?.key ?? []];
  for (let i = 0; i < Math.min(ka.length, kb.length); i++) if (ka[i] !== kb[i]) return kb[i] - ka[i];
  return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
}

/** 依据一行（会员）。 */
export interface AlmanacBasisRow {
  k: string;
  v: string;
  tag?: [string, boolean];
  q?: string;
  src?: string;
}

export type AlmanacRequest =
  | { kind: 'event'; month: string; event: EventId; couple?: Couple }
  | { kind: 'basis'; date: string; event?: EventId; couple?: Couple }
  | { kind: 'shan'; shan: string; jian?: string; months: string[] };

/** 坐山资料（会员，1.10.0，ZHENGLI R35）：两部通书坐山表照录，不参与逐日判定。 */
export interface AlmanacShanAnswer {
  shan: string;
  /** 四维山所用兼向表名（如「兼丑未」），其余为空。 */
  jian: string;
  yongji: { title: string; pages: string; text: string[]; notes: string[]; ke: string[]; years: Record<string, { grade: string | null; sha: string[] }>; shuzao: Record<string, string>; anzang: Record<string, string> };
  kezhe: { pages: string; basic: string[]; shanyun: string[]; longyun: string[]; zhengti: string[]; liuqi: string[]; tiandi: string[]; sha: Record<string, string>; more: Record<string, string[]>; notes: unknown[]; years: Record<string, string[]> };
  /** 范围内每天：年干支、节气月序、是否列入《永吉》本月竖造／安葬吉日。 */
  days: Record<string, { yearGz: string; monthNo: number; shuzao: boolean; anzang: boolean }>;
}

export interface AlmanacEventAnswer {
  /** 规则集与版本（yuxiaji-compat@1.0.0）。 */
  ruleset?: string;
  days: AlmanacJudgedData[];
  /** 本月没有吉日时，往后三年里最近的一天。 */
  nextGood: string | null;
  /** nextGood 那天只是「平」（往后没有次吉以上，或丧事按远近取）：页面不叫它「好日子」（第三次回归 t2 新发现 4）。 */
  nextFlat?: boolean;
  /** 婚嫁：当年禁婚年提醒。 */
  yearWarn: string[];
  /** 第八轮 R9-1、R2-1：整月一天都不能用时，这个月卡在哪几条（三分之一以上的日子都犯的，最多 4 条，原话；页面译白话放页顶）。 */
  monthWhy?: string[];
  /** 填了坐山、且是动土修造一类时：坐山本年逢岁破、三煞，整年不宜（1.17.0 起年克山家、阴府只算稍有不利）。 */
  shanBlock?: string[];
  /** 婚嫁：合婚的婚凶年与每年不利的月份（与降等同一套，server/almanac.ts hunNoteOf）。 */
  hunNote?: string;
  /** 立春前几个月：下一年（year 为立春起的那一年）房子朝向整年降一等的几条（第五轮 F-44，只作展示，不改等级）。 */
  nextYearDown?: { year: number; why: string[] };
}

/** 全年可办的日子：从某月起 12 个月里次吉以上与「平」的日子。 */
export interface AlmanacYearAnswer {
  ruleset?: string;
  days: AlmanacJudgedData[];
}

export interface AlmanacBasisAnswer {
  ruleset?: string;
  rows: AlmanacBasisRow[];
  judged: AlmanacJudgedData | null;
  /** 选了事时：办这件事的十二时辰吉凶（1.18.0 诸书合看＋《选择》择时断例的本事宜忌＋「我家」，只作择时参考，不改日子的判定）。 */
  hours?: ZiliaoHour[];
  /** 选了事时：这件事专门吉日名单的篇名与原文（第五轮 J-01，只是显示，不参与判定）。 */
  listQuote?: { section: string; quote: string };
  hoursNote?: string;
  /** 填了「我家」时与你家相关的逐时项（1.15.0，D-0011 Y7）；1.18.0 起已合进 hours，这里只供显示时柱干支。 */
  xzHours?: { zhi: string; gz: string; ok: boolean; why: string[] }[];
  /** 诸书对照（ZHENGLI 11.4）：协纪、诹吉便览、鳌头、臞仙对这一天（及所选之事）怎么说。 */
  duizhao?: AlmanacDuizhao;
}

/** 诸书对照：节气月 × 日干支 720 格；verdict 只在选了事项且该事有对应名目时给出。 */
export interface AlmanacDuizhao {
  monthNo: number;
  ganzhi: string;
  /** 所选之事在各书有无对应名目可查。 */
  mapped: boolean;
  /** note：这部书这一票另有依据时的白话说明（1.24.0 起剃头的《鳌头》按卷三剃头篇）。 */
  books: { id: string; title: string; short: string; grade: string | null; jishen: string[]; xiongshen: string[]; yi: string[]; ji: string[]; verdict: '宜' | '忌' | '未提' | null; hits: string[]; /** 算说忌、可宜栏里也写了这件事的那几个字 */ both?: string[]; buyi?: boolean; note?: string; /** 《董公》没点名这件事时，书上给这天的总断（「大凶」「次吉」），只照写、不记票 */ zd?: string; /** 《董公》干支细判说到这件事、但没算票（fix14 K1；1.28.0 起只剩笼统说「百事皆吉」这类）。 */ xi?: '宜' | '忌'; /** 和《玉匣记》那一栏用的同一部书的专门名单合成一票、这一行不另算（1.28.0，D-0024 第 1 点：《鳌头通书》逐日表）。 */ one?: true }[];
  /** 查漏补缺：哪几部书对所选之事说「忌」。 */
  gaps: string[];
}

/** 会员资格（服务器说了算）：会员、免费（已登录或未登录）。 */
export interface EntitlementAnswer {
  status: 'member' | 'free';
  signedIn: boolean;
  /** 会员从哪来：wengua 梅花易数会员，huangli 黄历会员（权益 huangli_member，D-0009）。 */
  source?: 'wengua' | 'huangli' | null;
  /** yearly／monthly 订阅（含订阅的 7 天免费试用）、permanent 永久（开发开关下没有）。 */
  plan?: 'yearly' | 'monthly' | 'permanent' | null;
  /** 会员到期（ISO；永久会员为 null）。 */
  until?: string | null;
}

/** 宴客开席逢这几个节日：按节令一家人聚餐的照常办（server folkNotes 与免费撕页同一句；第十轮回归 B3-28：免费原来不说）。 */
export const YANKE_FEST = new Set(['元旦', '春节', '元宵节', '端午节', '中秋节', '除夕']);
export const yankeFestSay = (fest: string) => `这天是${fest}：按节令一家人聚餐、团圆饭的，照常办，不必另挑日子`;
/**
 * D-0037 Q7 B（创始人 2026-12-19）：日子由节俗定死的几件——小年祭灶（北方腊月廿三、南方廿四）、正月初四到初八开市。
 * 这天第一句先说「日子是定的，照常办，下面帮你挑时辰」，等级放后一行（不改等级）；server folkNotes 写进逐日提醒，免费撕页按同一口径认。
 */
export function folkFixedOf(event: EventId, lunarMonth: number, lunarDay: number): string {
  if (event === 'jizao' && lunarMonth === 12 && (lunarDay === 23 || lunarDay === 24)) return lunarDay === 23 ? '北方小年' : '南方小年';
  if (event === 'kaiye' && lunarMonth === 1 && lunarDay >= 4 && lunarDay <= 8) return `正月初${'四五六七八'[lunarDay - 4]}`;
  // 第十一轮 r18-2：初二、十六做牙（二月初二头牙、腊月十六尾牙），日子也是定的
  if (event === 'jisi' && isYa(lunarMonth, lunarDay)) return lunarMonth === 12 && lunarDay === 16 ? '尾牙' : lunarMonth === 2 && lunarDay === 2 ? '头牙' : `做牙的日子（农历${lunarDay === 2 ? '初二' : '十六'}）`;
  // 盲审六 x54m-1：送灶、神诞当天拜神，日子也是定的（原来佛诞当天写「大凶，另挑日子」）
  if (event === 'jisi' && lunarMonth === 12 && (lunarDay === 23 || lunarDay === 24)) return `${lunarDay === 23 ? '北方' : '南方'}小年`;
  if (event === 'jisi' || event === 'qifu') return godDay(lunarMonth, lunarDay);
  // 庙里的醮、普渡跟着三元、神诞走，照庙方的日子（盲审六 x54m-3）
  if (event === 'shezhai') return (lunarDay === 15 && ({ 1: '上元节', 7: '中元', 10: '下元节' } as Record<number, string>)[lunarMonth]) || godDay(lunarMonth, lunarDay);
  return '';
}
export const folkFixedSay = (event: EventId, day: string) =>
  event === 'shezhai' ? `这天是${day}：按节令照庙方的日子做醮、普渡的，日子是定的，照常办，下面帮你挑时辰` : /小年/.test(day) ? `这天是${day}：按节令祭灶、送灶君的，日子是定的，照常办，下面帮你挑时辰` : event === 'qifu' || (event === 'jisi' && !/牙/.test(day)) ? `这天是${day}：按节令去庙里、在家拜神上香的，日子是定的，照常拜，下面帮你挑时辰` : event === 'jisi' ? `这天是${day}：按节令做牙、拜土地公（闽台、广东商家的习俗）的，日子是定的，照常拜，下面帮你挑时辰` : `这天是${day}：按节令开市（民间正月初四到初八开工开市，各地不一）的，日子是定的，照常开门，下面帮你挑时辰`;
/**
 * D-0029（创始人 2026-12-15）：家庭版详情里「只提醒、不改等级」的一句收进「还有 N 条旧俗讲究 ›」折叠；改了等级的理由照常直接显示；
 * 师傅日课单、核对单照样全列。按文字认：写了只提醒／只附注／只说明／不另加分，又没说降等、不能用的。
 * yearWide：整年一样的（送亲的人避属某某），婚嫁页顶上说一次，不逐日重复。
 */
export const tipOnly = (c: string) => /只提醒|只附注|只说明|不另加分|只作资料|等级不变/.test(c) && !/降一等|降了一等|不能用|不取用|判凶|封顶/.test(c);
export const yearWide = (c: string) => /^送亲的人：|^不动工只提醒：/.test(c); // 1.38.0 第 16 条：坐向整年的五黄、岁破、三煞（搬家、安床、安灶只提醒，D-0016）不每天叠
/**
 * 1.34.0（D-0031，R-YXJ-1X0-001）：「只提醒」的旧书讲究放进结论——J 说忌（同级排后，同一天两条以上降一等）、G 说吉（同级排前）、
 * S 纯说明（排法两说、资料、照习俗办不必另挑；不进结论，页顶说一次）。null：不是只提醒的那一类。
 * 已由别的规则排前排后的（「排在前面／后面」）不再算。
 */
const TIP_SHUO = /只说明|只作资料|没法按年月算|不必另挑|不另加分|只取各段起讫|^两说：/; // 1.38.0 第 16 条：排法两说是纯说明（D-0031）
const TIP_GOOD = /日干旺相|天干当令|监造二十二吉|天喜日|藏神合朔|生肖三合|生肖六合|六仪日|成局|种瓜宜戊辰|通泉日|不论朝向都好|天牛不守坟/;
export const tipKind = (c: string): 'J' | 'G' | 'S' | null =>
  // 冲家人本命、冲房子坐向是「我家」那一层的事，各有裁决（D-0012 W3、D-0021 第 11 点、D-0023 第 5、6 点：只提醒），不当旧书讲究叠加
  !tipOnly(c) || yearWide(c) || /排在(前面|后面)|多数人放假/.test(c) /* 1.40.0 F06：除夕、初一另按俗忌同级排后，不当旧书讲究 */ || /冲\S{0,6}(本命|坐向|坐山)|^日冲属/.test(c) ? null : TIP_SHUO.test(c) ? 'S' : TIP_GOOD.test(c) && !/休囚|忌|不宜|不用/.test(c) ? 'G' : 'J';
/** 1.34.0：一条讲究的短名（降等理由里点名用）；太长、带书名的不点名，给空。 */
export const tipName = (c: string) => {
  if (/^这个月是女方（属.）的槟榔杀月/.test(c)) return '女方槟榔杀月'; // 第八轮 U14（x8-B4）：别在「（属X）」处截成「这个月是女方」
  const m = /（(日干休囚)）/.exec(c);
  const n = m ? m[1] : c.replace(/^(不动工)?只提醒：/, '').replace(/^《[^》]+》：/, '').replace(/^这天(是|逢|在|按)?/, '').split(/[：，（；]/)[0];
  // 一条里本身带顿号的（「朱雀中、离别日」）改说「和」，免得点名个数看着比条数多
  return n.length <= 8 && !/《|说|^(只提醒|今年|不动工|房子|坟|日支|当日|本月|年月日)/.test(n) ? n.replace(/^「(.+)」$/, '$1').replace(/、/g, '和') : '';
};
/** 1.34.0：同一天说忌的旧书讲究满这么多条，降一等。 */
export const TIP_DOWN = 2;
/** 1.34.0：说忌、说吉的那几条已算进先后和等级，显示时去掉「只提醒」「等级不变」的字样（纯说明的照旧）。 */
export const tipSay = (c: string) => (tipKind(c) === 'J' || tipKind(c) === 'G' ? c.replace(/（(?:这件事)?只(?:提醒|附注)(?:，等级不变)?）/g, '').replace(/[，；,]?\s*(只提醒|只附注)(（等级不变）)?|[，；]?等级照旧[，；]?|（等级不变）/g, '').replace(/[，；：、]+$/, '').replace(/[，；]）/g, '）').replace(/（）/g, '') : c);
