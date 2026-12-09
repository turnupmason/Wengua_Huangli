/**
 * 事项搜索与现代说法的对照（第三轮 F-01，D-0020「按建议执行」）：只做对照、不新增用事——古书里没有的说法，
 * 跳到古书里最接近的那件事，并写一句「古书里没有『面试』，按『上任入职』看」。表白、约会古书没有相近的事，不硬对。
 * 对照表按裁决建议与试用用户（n1、y1、y2、y4）提的说法整理；只影响找事，不影响判定。
 */
import { EVENT_LIST, HIDDEN_EVENTS, showLabel, type EventId } from './almanacShared';
import { toJian } from './fanti';

/**
 * 现代说法 → 古书里最接近的事；note 写在结果旁边，{q} 换成用户打的词（第四轮 Q-07：提示里的词要和输入一样）。
 * 没有 note 的是同一件事的别称（乔迁、入伙、入厝、移徙＝搬家入宅），直接给结果，不说「古书里没有」（第四轮 Q-19）。
 * 第四轮 Q-01～Q-18 补的说法：只对到现有事项，不新增事项。D-0021 第 29 条：百日宴、抓周指到满月酒（Q-20），车子开光指到提车（Q-21）。
 */
const ALIAS: { words: string[]; to: EventId[]; note?: string }[] = [
  { words: ['面试'], to: ['kaoshi', 'shangren'], note: '面试当天看「应试赴考」，入职报到看「上任入职」' },
  { words: ['求职', '找工作', '换工作', '跳槽', '上班', '新工作', '升职', '报到', '实习'], to: ['shangren'], note: '古书里没有「{q}」，按「上任入职」看' },
  { words: ['入职', '就职', '上任'], to: ['shangren'] },
  // 第六轮 F-85：搜「成服」也说一句白话
  { words: ['成服', '戴孝', '披麻戴孝', '穿孝', '守孝'], to: ['chengfu'], note: '成服戴孝一般在过世当天或第二天就办，不另择日；要另挑日子的看「成服戴孝」' },
  { words: ['考试', '高考', '中考', '考研', '考公', '考证', '笔试', '考驾照', '驾照', '科目一', '科目二', '科目三', '科目四', '四六级', '考级', '雅思', '托福', '期末考', '月考', '会考'], to: ['kaoshi'], note: '考试的日子一般是定好的，按「应试赴考」看动身、报名的日子' },
  { words: ['剪头发', '剪发', '理发', '烫发', '染发', '烫头', '做头发', '染头'], to: ['titou'] },
  // 第五轮 Q-17：只说「剃头」的，也可能是给宝宝剃胎头
  { words: ['剃头'], to: ['titou', 'titai'] },
  { words: ['乔迁', '入伙', '入宅', '进宅', '移徙', '入厝', '搬厝', '进火', '入火', '暖房', '暖厝', '暖屋', '搬屋', '新居', '入住', '进新房', '搬新家', '新屋'], to: ['banjia'] },
  { words: ['搬宿舍', '搬寝室'], to: ['banjia'], note: '古书里没有「{q}」，按「搬家入宅」看' },
  // 第五轮 Q-02：搬几件东西不是搬家
  { words: ['搬东西', '搬个', '搬点', '搬小', '搬柜子', '搬家具', '挪家具', '搬沙发', '搬货', '搬行李', '挪柜子'], to: ['banjia'], note: '搬几件东西、挪家具一般不用挑日子；整屋搬进新家才看「搬家入宅」' },
  { words: ['租房', '合租', '搬出合租', '租屋'], to: ['banjia', 'qiyue'], note: '古书里没有「{q}」：搬进去按「搬家入宅」看，签租约按「签约交易」看' },
  { words: ['交房', '收房', '交楼', '收楼', '拿钥匙'], to: ['maifang', 'banjia'], note: '古书里没有「{q}」：办手续、交钥匙按「买房置产」看；住进去另看「搬家入宅」' },
  { words: ['搬厂', '厂房', '公司搬迁', '搬公司', '搬办公室', '搬铺', '搬店'], to: ['banjia', 'kaiye'], note: '古书里没有「{q}」：搬进去按「搬家入宅」看，重新开门营业按「开业开张」看' },
  { words: ['旅游', '旅行', '度假', '出差', '出门', '出国', '出远门', '远门', '坐飞机', '坐火车', '坐高铁', '探亲', '自驾', '自驾游', '开车', '长途', '出游', '游玩', '郊游', '踏青', '露营', '徒步', '爬山', '登山', '行山', '蜜月', '度蜜月', '骑车', '骑行'], to: ['chuxing'], note: '古书里没有「{q}」，按「出行远行」看' },
  // 第五轮 Q-24：回家这一趟另要避开归忌；Q-08、Q-13：回乡、回国、回娘家
  { words: ['回老家', '回家', '回乡', '回国', '回娘家', '回外家', '过年回家', '走亲戚'], to: ['chuxing'], note: '古书里没有「{q}」，按「出行远行」看；回家这一趟还要避开「归忌」日（出行远行的日子里会提醒）' },
  { words: ['回门', '归宁'], to: ['jiaqu', 'chuxing'], note: '「{q}」一般跟着婚期走（多在婚后第三天），看「婚嫁」定的日子；另挑日子回娘家按「出行远行」看' },
  { words: ['车子开光', '汽车开光', '新车开光', '车开光'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」，和提车一起看：签单付款、过户按「签约交易」看；提车后要开远路的，另看「出行远行」' },
  { words: ['提车', '买车', '新车', '攞车', '上牌', '过户'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」，提车看这两件：签单付款、过户按「签约交易」看；提车后要开远路的，另看「出行远行」' },
  { words: ['签约', '交易'], to: ['qiyue'] },
  { words: ['签合同', '签合约', '合约', '合同', '租店面', '租店', '买卖', '成交', '立契', '签租约', '租铺', '租铺面', '租工作室', '落订', '合伙', '谈判', '进货', '贷款', '买设备', '买电脑', '买手机', '买家电'], to: ['qiyue'], note: '「{q}」按「签约交易」看' },
  // 第五轮 Q-09：见客户多半只是出门会面，不一定签约
  { words: ['见客户', '拜访客户', '谈生意', '谈合作', '见客', '会客'], to: ['chuxing', 'qiyue'], note: '古书里没有「{q}」：出门会面按「出行远行」看；要签单、成交再看「签约交易」' },
  { words: ['开工', '复工', '开年'], to: ['kaiye', 'dongtu'], note: '古书里没有「{q}」：年后开工、复工看「开业开张」；工地破土开工看「破土动工」' },
  // 1.25.0（D-0021 第 13 点）：「动土装修」拆成「室内装修」（只看日子）与「破土动工」（照开山看）
  { words: ['装修', '翻新', '吊顶', '铺地砖', '贴瓷砖', '刷墙', '软装', '换门窗', '局部装修', '装新房', '装房子', '水电', '水电改造', '改水电'], to: ['zhuangxiu'], note: '古书里没有「{q}」：楼房、旧房里面装修按「室内装修」看' },
  { words: ['动土装修', '动土'], to: ['zhuangxiu', 'dongtu'], note: '「动土装修」分成了两件：楼房、旧房里面装修看「室内装修」；破土、打地基、新建看「破土动工」' },
  { words: ['动工', '奠基', '破土', '打地基', '挖地基'], to: ['dongtu'], note: '「{q}」按「破土动工」看' },
  // 第五轮 Q-10：装门、换门、换锁按「安门」
  { words: ['装门', '换门', '换门锁', '换锁', '装大门', '换大门', '装防盗门', '门锁'], to: ['anmen'], note: '古书里没有「{q}」：装门、换门按「安门」看' },
  { words: ['翻修', '修房子', '盖房', '建房', '起房', '自建房', '盖新房', '盖房子', '建新房', '起新房'], to: ['xiuzao', 'dongtu', 'zhuangxiu'], note: '古书里没有「{q}」：盖房、大修按「修造起房」看；破土开工看「破土动工」；只在里面装修看「室内装修」' },
  { words: ['拆墙', '拆旧房', '拆房'], to: ['chaiwu'] },
  { words: ['砌墙', '垒墙', '垒院墙', '院墙', '围墙', '砌围墙'], to: ['zhuqiang'] },
  { words: ['打井', '挖井'], to: ['chuanjing'] },
  { words: ['打灶', '开灶', '新灶'], to: ['anzao'] },
  { words: ['装空调', '装机器', '装设备'], to: ['anji'] },
  { words: ['领证', '登记结婚', '结婚登记', '注册结婚'], to: ['jiaqu'], note: '领证是登记手续，古书没有专门的说法；想挑个好日子，可以参考「婚嫁」' },
  { words: ['结婚', '婚礼', '摆喜酒', '办婚礼', '迎娶', '过门', '上头', '斟茶', '敬茶'], to: ['jiaqu'], note: '「{q}」的日子按「婚嫁」看' },
  // 第五轮 Q-07：婚房
  { words: ['婚房'], to: ['zhuangxiu', 'banjia', 'anchuang'], note: '古书里没有「婚房」：装修按「室内装修」看，搬进去按「搬家入宅」看，放新床按「安床」看' },
  { words: ['试婚纱', '订婚纱', '做礼服'], to: ['caiyi', 'jiaqu'], note: '古书里没有「{q}」：做衣服按「裁衣做衣」看，婚期按「婚嫁」看' },
  { words: ['订婚', '提亲', '下聘', '过大礼', '文定', '送定', '过彩礼', '彩礼', '纳采'], to: ['dinghun'] },
  { words: ['求婚'], to: ['dinghun'], note: '古时求婚就是提亲，可以看「订婚定亲」的日子' },
  { words: ['开店', '开张', '开市', '开公司', '新店', '开铺', '开档', '新铺', '剪彩', '开机仪式', '开机', '注册公司', '营业执照', '做生意', '奶茶店', '咖啡店', '开咖啡店', '开餐厅', '开饭店', '挂招牌', '招牌', '试营业', '开幕'], to: ['kaiye'] },
  // 第五轮 Q-11：招人
  { words: ['招工', '招聘', '招人', '请人', '雇人'], to: ['kaiye', 'shangren'], note: '古书里没有「{q}」：新店开门按「开业开张」看；新人上工按「上任入职」看' },
  { words: ['买房', '置业', '买楼', '买地', '看房'], to: ['maifang'] },
  // 第五轮 Q-27：买铺、买车位也看买房置产，写一句
  { words: ['买铺', '买铺位', '商铺', '铺面', '买车位', '车位', '买店面'], to: ['maifang'], note: '买铺、买车位也按「买房置产」看' },
  { words: ['看病', '看医生', '就医', '体检', '求医', '复查', '产检', '住院', '手术', '做手术', '开刀', '拔牙', '治病', '去医院', '医院', '看牙', '牙医', '补牙', '洗牙', '打疫苗', '疫苗', '打针', '挂号', '输液', '打点滴', '睇医生', '看中医', '针灸'], to: ['qiuyi'], note: '看病、打针、手术的时间以医生、医院安排为准；按「求医就诊」只作参考' },
  { words: ['请客', '聚餐', '宴请', '摆酒', '生日宴', '寿宴', '开席', '做生日', '做寿'], to: ['yanke'] },
  { words: ['满月', '满月酒', '弥月'], to: ['manyue'] },
  { words: ['百天', '百日宴', '周岁', '抓周', '洗三'], to: ['manyue'], note: '古书里没有「{q}」，按「满月酒」看' },
  // 第五轮 Q-20：「百日」有两种
  { words: ['百日'], to: ['manyue'], note: '「百日」有两种：孩子的百日按「满月酒」看；过世的人的百日，日子是定的，在「推算 › 做七排期」里算' },
  { words: ['剃胎毛', '剃胎发', '胎毛'], to: ['titai'] },
  { words: ['打耳洞', '穿耳'], to: ['chuaner'] },
  { words: ['断奶'], to: ['duanru'] },
  { words: ['拜佛', '烧香', '上香', '还愿', '许愿', '祈福', '寺庙', '拜庙', '拜太岁', '安太岁', '犯太岁'], to: ['qifu'] },
  // 第五轮 Q-01：闽台、潮汕说的「拜拜」就是拜神
  { words: ['拜拜', '拜神明', '去庙里', '烧香拜佛'], to: ['qifu', 'jisi'], note: '「{q}」去庙里求平安、许愿还愿按「祈福还愿」看；在家拜神、拜祖先按「祭祀拜神」看' },
  // 第五轮 Q-23：只搜「开光」时也指给车子、挂件开光的人（「车子开光」这类长说法另有一条，见上）
  { words: ['开光'], to: ['kaiguang', 'qifu'], note: '给神像开光看「神像开光」；给车子、挂件、手串求平安看「祈福还愿」' },
  { words: ['转运', '改运', '运势'], to: ['qifu'], note: '古书里没有「{q}」这件事，可以看「祈福还愿」' },
  { words: ['求财', '招财', '财运', '财神', '拜财神'], to: ['qifu', 'shoucai'], note: '古书里没有「{q}」这件事：拜财神按「祈福还愿」看；收钱进账按「收账纳财」看' },
  { words: ['上坟', '扫墓', '清明祭祖', '拜山', '烧纸', '上供'], to: ['saomu', 'jisi'] },
  { words: ['祭祖', '拜祖先', '拜神', '拜四角', '拜地基主', '地基主'], to: ['jisi'] },
  { words: ['冬至', '做冬'], to: ['jisi'], note: '冬至祭祖照节俗在冬至当天；另挑日子拜祭按「祭祀拜神」看' },
  { words: ['安香', '安神位', '安公妈', '安祖先', '香火', '神位', '牌位'], to: ['chuhuo', 'jisi'], note: '请出香火暂移按「出火移香火」看；安好之后拜祭按「祭祀拜神」看' },
  { words: ['出殡', '下葬', '落葬', '葬礼', '白事', '丧事', '入殓', '骨灰', '入土', '送葬', '出山', '移柩', '封棺', '进塔', '晋塔', '树葬', '海葬'], to: ['anzang'], note: '出殡、下葬（骨灰进塔、树葬、海葬也一样）都看「安葬」' },
  // 第五轮 Q-19：火化多由殡仪馆排，下葬另挑
  { words: ['火化', '火葬'], to: ['anzang'], note: '火化的日子一般由殡仪馆排；骨灰下葬（常在百日、周年或清明）另挑日子，看「安葬」' },
  { words: ['除服', '脱孝', '除孝'], to: ['chuling'], note: '古书里没有「{q}」，按「除灵」看' },
  { words: ['守孝', '戴孝', '披麻'], to: ['chengfu'] },
  { words: ['迁坟', '挪坟', '捡骨', '拾骨', '起坟', '修坟'], to: ['gaizang'] },
  { words: ['立碑'], to: ['gaizang', 'kezhang'], note: '立碑按「修坟改葬」看；刻碑文另看「刻章刻碑」（古书把刻图章、刻碑放在同一项）' },
  { words: ['做七', '作七', '头七', '烧七', '七七', '尾七', '满七'], to: ['jisi'], note: '做七按过世的日子往后数，日子是定的，可以在「推算 › 做七排期」里算出来；另挑日子拜祭按「祭祀拜神」看' },
  { words: ['寿材', '寿木', '生基', '寿坟', '棺材', '做寿材', '修生基'], to: ['shoumu'] },
  { words: ['新床', '换床', '买床'], to: ['anchuang'] },
  { words: ['做衣服', '定做衣服', '做西装', '裁缝'], to: ['caiyi'] },
  { words: ['借钱', '借款', '放贷'], to: ['jiechu'] },
  { words: ['收钱', '讨债', '收款', '要账'], to: ['shoucai'] },
  { words: ['打官司', '起诉', '诉讼'], to: ['susong'] },
  { words: ['种树', '种花', '种菜'], to: ['zaizhong', 'zaihua'] },
  { words: ['种地', '种田', '种麦子', '种麦', '种庄稼', '种玉米', '播种'], to: ['zaizhong', 'xiayang', 'zaihe'] },
  { words: ['割麦', '收麦', '收庄稼', '收稻', '秋收', '收粮'], to: ['gehe'] },
  { words: ['赶集', '赶会', '赶墟'], to: ['chuxing', 'qiyue'], note: '古书里没有「{q}」：出门按「出行远行」看，买卖按「签约交易」看' },
  { words: ['养宠物', '领养猫', '接猫'], to: ['namao'] },
  { words: ['领养狗', '接狗'], to: ['naquan'] },
  { words: ['上学', '入学', '开学', '拜师', '学艺'], to: ['ruxue', 'xueyi'] },
  { words: ['上契', '认干亲', '认干爹', '认干妈', '契爷', '契妈'], to: ['jiebai'] },
  { words: ['拍照', '婚纱照', '画像', '拍摄', '写真', '证件照', '全家福'], to: ['xiezhen'] },
  { words: ['刻章', '刻印章'], to: ['kezhang'] },
  { words: ['灭鼠', '杀虫', '除虫', '白蚁'], to: ['chuchong'] },
  { words: ['洗澡', '洗头', '沐浴'], to: ['muyu'] },
  // D-0022 第 39 点（Q-12）：《协纪辨方书》卷十宜忌把「整容」「剃头」「整手足甲」排在一起，美容、做脸、美甲按「理发剃头」看
  { words: ['美容', '做脸', '美甲', '做指甲'], to: ['titou'], note: '古书里没有「{q}」：《协纪辨方书》宜忌里「整容」「剃头」「整手足甲」（修指甲）排在一起，按「理发剃头」看' },
];
/** 古书没有相近的事、不硬对的说法（第四轮 Q-04，D-0021 第 29 条维持不硬对）。 */
const NO_MATCH = ['表白', '约会', '相亲', '分手', '见家长', '纪念日', '恋爱', '情人节', '520', '七夕', '纹身', '健身',
  // 第五轮 Q-04、Q-12：日常小事、古书不讲的事，直说没有，不按字面猜
  '纹眉', '美睫', '医美', '买彩票', '彩票', '直播', '辞职', '离职', '上夜班', '夜班', '开会', '订酒店', '饮茶', '喝茶', '杀猪', '宰猪', '杀鸡', '坐月子'];
/** 不是挑日子的事，指到推算（第四轮 Q-17）。 */
/** 不择日、听医生安排的事（D-0021 第 29 条，第四轮 Q-05）。 */
const DOCTOR = ['剖腹产', '剖宫产', '剖腹', '备孕', '怀孕', '试管', '顺产', '生孩子', '生小孩'];
const TOOL_WORDS: { words: string[]; href: string; label: string }[] = [
  { words: ['起名', '取名', '改名', '测名', '名字'], href: '#/tuisuan/qiming', label: '推算 › 起名' },
  { words: ['合婚', '八字'], href: '#/tuisuan/hehun', label: '推算 › 八字合婚' },
  { words: ['解梦', '做梦', '梦见'], href: '#/tuisuan/jiemeng', label: '推算 › 解梦' },
  { words: ['做七', '作七', '头七', '烧七', '七七', '尾七', '满七', '百日祭', '做百日', '做旬'], href: '#/tuisuan/zuoqi', label: '推算 › 做七排期' },
];
/** 英文与拼音（第四轮 Q-13）：几个常用词；事项的拼音编号（kaiye、banjia）也认。 */
const EN: Record<string, EventId> = { jiehun: 'jiaqu', hunli: 'jiaqu', qiaoqian: 'banjia', lvyou: 'chuxing', lifa: 'titou', wedding: 'jiaqu', marry: 'jiaqu', marriage: 'jiaqu', move: 'banjia', moving: 'banjia', 'open house': 'banjia', opening: 'kaiye', open: 'kaiye', travel: 'chuxing', trip: 'chuxing', funeral: 'anzang', haircut: 'titou' };

export interface EventHit { id: EventId; label: string; note?: string }
export interface EventSearch { hits: EventHit[]; none?: string; link?: { href: string; label: string } }
/**
 * 搜一件事：先按名字，再按现代说法；繁体先转简体再比（第四轮 Q-08、K-08）。
 * 没有对应时 none 给一句说明，hits 放字面最接近的几件（第四轮 Q-14）；link 指到推算或今日。q 为空返回空。
 * 第五轮 Q-01～Q-04：只和事项名、说法共一个字的不猜（「拜拜」的拜→入学拜师、「打疫苗」的打→破土动工），宁可直说古书里没有。
 */
export function searchEvents(q0: string): EventSearch {
  const raw = q0.trim();
  if (!raw) return { hits: [] };
  const q = toJian(raw).toLowerCase();
  // 第五轮 Q-25：备孕的人另指到求子、胎神
  if (DOCTOR.some((w) => q.includes(w))) return { hits: [], none: `「${raw}」不挑日子：生产、剖腹产、备孕的时间听医生安排，古书也不挑产期。${/备孕|怀孕|试管/.test(q) ? '想去庙里求子，看「求子」；家有孕妇的，在「我家」勾上「家有孕妇」，每天就能看胎神在哪。' : ''}` };
  const shown = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
  const label = (id: EventId) => showLabel(EVENT_LIST.find((e) => e.id === id)!.label);
  const hits: EventHit[] = [];
  const add = (h: EventHit) => !hits.some((x) => x.id === h.id) && hits.push(h);
  // 打的词里含整个说法（或事项名）时只认这些；只是某个说法的一段时才放宽（「订婚」不再带出「订婚纱」）
  const whole = (x: string) => q.includes(x);
  const exact = ALIAS.some((a) => a.words.some(whole)) || shown.some((e) => e.label.includes(q) || whole(e.label));
  // 打的词里已含更长的说法或事项名时，短的那个不再单算（第五轮 Q-28：搜「室内装修」不说古书里没有「装修」；Q-23：「车子开光」不带出神像开光）
  const longer = [...ALIAS.flatMap((a) => a.words.filter(whole)), ...shown.map((e) => e.label).filter(whole)];
  const covered = (x: string) => longer.some((o) => o.length > x.length && o.includes(x));
  for (const a of ALIAS) {
    const w = a.words.find((x) => (whole(x) && !covered(x)) || (!exact && x.includes(q)));
    if (w) for (const id of a.to) add({ id, label: label(id), note: q.length > 1 ? a.note?.replace('{q}', q.length <= w.length ? raw : w) : undefined });
  }
  for (const e of shown) if (e.label.includes(q) || q.includes(e.label)) add({ id: e.id, label: e.label });
  const en = EN[q] ?? shown.find((e) => e.id === q.replace(/\s+/g, ''))?.id;
  if (en) add({ id: en, label: label(en) });
  // 名字里有的放前面（搜「搬家」先给「搬家入宅」本身）
  hits.sort((a, b) => Number(!a.label.includes(q)) - Number(!b.label.includes(q)));
  const tool = TOOL_WORDS.find((t) => t.words.some((w) => w.includes(q) || q.includes(w)));
  if (tool) return { hits, link: { href: tool.href, label: tool.label }, ...(hits.length ? {} : { none: `「${raw}」不用挑日子，可以到推算里看。` }) };
  if (hits.length) return { hits };
  // 第五轮 Q-06：给一个直接去今日宜忌的链接，不用自己找
  const today = { href: '#/today', label: '看今日宜忌' };
  if (NO_MATCH.some((w) => w.includes(q) || q.includes(w))) return { hits, link: today, none: `没有找到「${raw}」：古书里没有相近的事，不硬对。可以看「今日」页每天的宜忌，挑黄道、宜事多的日子。` };
  if (/^[\x20-\x7e]+$/.test(raw)) return { hits, none: `没有找到「${raw}」。目前只能用中文搜，比如结婚搜「结婚」「婚礼」，搬家搜「搬家」。` };
  // 字面最接近的：和某个事项名或说法共有两个字以上的，取最多的前三件
  const score = new Map<EventId, number>();
  const chars = [...new Set(q)];
  const bump = (id: EventId, text: string) => score.set(id, Math.max(score.get(id) ?? 0, chars.filter((c) => text.includes(c)).length));
  for (const e of shown) bump(e.id, e.label);
  for (const a of ALIAS) for (const id of a.to) for (const w of a.words) bump(id, w);
  const near = [...score].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => ({ id, label: label(id) }));
  return near.length
    ? { hits: near, none: `没有找到「${raw}」，是不是要找下面这几件？也可以清空搜索框，在分组里找。` }
    : { hits, link: today, none: `没有找到「${raw}」：古书里没有对得上的事，不硬猜。可以换个说法，或清空搜索框在分组里找；日常小事看「今日」页每天的宜忌就行。` };
}
