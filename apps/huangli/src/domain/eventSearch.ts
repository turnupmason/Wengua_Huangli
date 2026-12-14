/**
 * 事项搜索与现代说法的对照（第三轮 F-01，D-0020「按建议执行」）：只做对照、不新增用事——古书里没有的说法，
 * 跳到古书里最接近的那件事，并写一句「古书里没有『面试』，按『上任入职』看」。表白、约会古书没有相近的事，不硬对。
 * 对照表按裁决建议与试用用户（n1、y1、y2、y4）提的说法整理；只影响找事，不影响判定。
 */
import { Lunar } from 'lunar-javascript';
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, showLabel, type EventId } from './almanacShared';
import { toJian } from './fanti';
import { searchNotes } from './dianji';

/**
 * 现代说法 → 古书里最接近的事；note 写在结果旁边，{q} 换成用户打的词（第四轮 Q-07：提示里的词要和输入一样）。
 * 没有 note 的是同一件事的别称（乔迁、入伙、入厝、移徙＝搬家入宅），直接给结果，不说「古书里没有」（第四轮 Q-19）。
 * 第四轮 Q-01～Q-18 补的说法：只对到现有事项，不新增事项。D-0021 第 29 条：百日宴、抓周指到满月酒（Q-20），车子开光指到提车（Q-21）。
 */
/** today：另给「今天宜不宜出门见人」出口（D-0023 第 23 点：约会、表白一类不硬对古书条目）。 */
const ALIAS: { words: string[]; to: EventId[]; note?: string; today?: boolean }[] = [
  // D-0023 第 23 点：约会、表白、相亲、见网友、520、七夕、纪念日古书没有专条，给今日（宜不宜出门见人）与出行两个出口；Q-31 结婚纪念日不带去挑婚期
  { words: ['约会', '表白', '告白', '相亲', '见网友', '网友见面', '奔现', '520', '七夕', '情人节', '纪念日', '恋爱纪念日', '恋爱'], to: ['chuxing'], today: true, note: '古书里没有「{q}」的专条：想知道今天宜不宜出门见人，看今日的吉凶和冲不冲你；要出远门见面，看「出行远行」' },
  { words: ['结婚纪念日', '结婚周年', '婚后纪念日'], to: ['chuxing'], today: true, note: '纪念日不用挑婚期，古书也没有专条：想知道今天宜不宜出门庆祝，看今日的吉凶和冲不冲你；出远门庆祝看「出行远行」' },
  // D-0023 第 23 点：见家长对宴客开席与出行
  { words: ['见家长', '见公婆', '见岳父母', '见丈母娘'], to: ['yanke', 'chuxing'], note: '古书里没有「{q}」：请两家人吃饭按「宴客开席」看；出远门去对方家按「出行远行」看' },
  // 第六轮 Q-23：求职、找工作要的多是面试那天，和「面试」一样给两件
  // fix16 E-03e：粤语「见工」就是面试
  { words: ['面试', '求职', '找工作', '见工'], to: ['kaoshi', 'shangren'], note: '面试当天看「应试赴考」，入职报到看「上任入职」' },
  // 第六轮 Q-02：面签、签证面谈的日子是约好的
  { words: ['面签', '签证面试', '入籍面试', '入籍宣誓'], to: ['kaoshi'], note: '古书里没有「{q}」：面签、面谈的日子是约好的，按「应试赴考」看当天的时辰' },
  // 第六轮回归 rL 新发现：办签证、递材料不是面谈，不套面签的说法
  { words: ['签证', '办签证', '递签', '递材料'], to: ['kaoshi', 'chuxing'], note: '古书里没有「{q}」：办签证、递材料不用挑日子；约了面签的，面谈那天按「应试赴考」看时辰，出国那天看「出行远行」' },
  // fix16 E-03i：绿卡、移民同签证
  { words: ['绿卡', '移民', '拿绿卡', '办绿卡'], to: ['kaoshi', 'chuxing'], note: '古书里没有「{q}」：递材料、等批不用挑日子；约了面谈的，面谈那天按「应试赴考」看时辰，动身出国那天看「出行远行」' },
  // 第六轮回归 rL 新发现：刻图章就是「刻章刻碑」，直接给，不先说没找到
  { words: ['刻图章', '刻章', '刻印章', '刻公章', '刻私章', '做图章', '刻印'], to: ['kezhang'] },
  { words: ['换工作', '跳槽', '上班', '新工作', '升职', '报到', '实习', '签offer', 'offer'], to: ['shangren'], note: '古书里没有「{q}」，按「上任入职」看' },
  { words: ['入职', '就职', '上任'], to: ['shangren'] },
  // 第六轮 F-85：搜「成服」也说一句白话
  { words: ['成服', '戴孝', '披麻戴孝', '穿孝', '守孝'], to: ['chengfu'], note: '成服戴孝一般在过世当天或第二天就办，不另择日；要另挑日子的看「成服戴孝」' },
  { words: ['考试', '高考', '中考', '考研', '考公', '考证', '笔试', '考驾照', '驾照', '科目一', '科目二', '科目三', '科目四', '四六级', '考级', '雅思', '托福', '期末考', '月考', '会考'], to: ['kaoshi'], note: '考试的日子一般是定好的，按「应试赴考」看动身、报名的日子' },
  { words: ['考试', '高考', '中考', '考研', '考公', '考证', '笔试', '考驾照', '驾照', '科目一', '科目二', '科目三', '科目四', '四六级', '考级', '雅思', '托福', '期末考', '月考', '会考', '报名', /* fix16 E-03g */ '复试', '初试', '公务员', '考公务员', '国考', '省考', '事业编', '考编', '教资', '考教资', '教练证', '考车牌', '答辩', '论文答辩'], to: ['kaoshi'], note: '考试的日子一般是定好的，按「应试赴考」看动身、报名的日子' },
  { words: ['剪头发', '剪发', '理发', '烫发', '染发', '烫头', '做头发', '染头', /* fix16 E-03f */ '理个发', '剪个头', '剪个发', '剪头', '理头', '修头发'], to: ['titou'] },
  // 第五轮 Q-17：只说「剃头」的，也可能是给宝宝剃胎头
  { words: ['剃头'], to: ['titou', 'titai'] },
  // fix16 E-04b：说了宝宝的，先给剃胎头，并说清第一次剃满月头看哪件
  { words: ['宝宝剃头', '婴儿剃头', '小孩剃头', '孩子剃头', '剃满月头', '满月头', '满月剃头'], to: ['titai', 'titou'], note: '宝宝第一次剃头（满月头）看「剃胎头」；以后平常理发看「理发剃头」' },
  { words: ['乔迁', '入伙', '入宅', '进宅', '移徙', '入厝', '搬厝', '进火', '入火', '搬屋', '新居', '入住', '进新房', '搬新家', '新屋'], to: ['banjia'] },
  // fix16 E-04f：暖房是搬进去后请亲友吃饭，两件都给
  { words: ['暖房', '暖厝', '暖屋', '温居'], to: ['banjia', 'yanke'], note: '「{q}」是搬进新家后请亲友来吃饭：搬进去按「搬家入宅」看，请客那天按「宴客开席」看' },
  { words: ['搬宿舍', '搬寝室'], to: ['banjia'], note: '古书里没有「{q}」，按「搬家入宅」看' },
  // 第五轮 Q-02：搬几件东西不是搬家
  { words: ['搬东西', '搬几件', '几件东西', '搬一些', '搬些', '搬个', '搬点', '搬小', '搬柜子', '搬家具', '挪家具', '搬沙发', '搬货', '搬行李', '挪柜子'], to: ['banjia'], note: '搬几件东西、挪家具一般不用挑日子；整屋搬进新家才看「搬家入宅」' },
  { words: ['租房', '合租', '搬出合租', '租屋'], to: ['banjia', 'qiyue'], note: '古书里没有「{q}」：搬进去按「搬家入宅」看，签租约按「签约交易」看' },
  { words: ['交房', '收房', '交楼', '收楼', '拿钥匙'], to: ['maifang', 'banjia'], note: '古书里没有「{q}」：办手续、交钥匙按「买房置产」看；住进去另看「搬家入宅」' },
  { words: ['搬厂', '厂房', '公司搬迁', '搬公司', '搬办公室', '搬铺', '搬店'], to: ['banjia', 'kaiye'], note: '古书里没有「{q}」：搬进去按「搬家入宅」看，重新开门营业按「开业开张」看' },
  // fix16 E-03h：摊位挪地方，新摊头一天开门
  { words: ['搬摊位', '换摊位', '挪摊位', '搬档口', '换档口', '搬摊'], to: ['kaiye'], note: '古书里没有「{q}」：在新摊位、新档口头一天开门按「开业开张」看；搬东西本身不用挑日子' },
  // fix16 E-03k：设备挪地方后装好开机
  { words: ['搬设备', '搬机器', '挪设备', '挪机器'], to: ['anji'], note: '古书里没有「{q}」：搬到新地方后装好、开机按「安装机器」看；只是挪个位置一般不用挑日子' },
  // fix16 E-03m：开荒保洁不挑日子，打扫好了搬进去
  { words: ['开荒保洁', '开荒', '保洁'], to: ['banjia'], note: '「{q}」不用挑日子；打扫好了搬进去，看「搬家入宅」' },
  // 第七轮 x18：出差、跑业务一并给「外出经商」，说清看哪件
  { words: ['出差', '公干', '外派', '跑业务', '跑客户', '跑生意', '展会', '参展', '看展会'], to: ['chuxing', 'xingfan'], note: '古书里没有「{q}」：出门办事按「出行远行」看；专为做买卖、跑生意出门的，古书另有「外出经商」，两件都看看' },
  { words: ['旅游', '旅行', '度假', '出门', '出国', '出远门', '远门', '坐飞机', '坐火车', '坐高铁', '探亲', '自驾', '自驾游', '开车', '长途', /* fix16 E-01 */ '出发', '动身', '启程', '出游', '游玩', '郊游', '踏青', '露营', '徒步', '爬山', '登山', '行山', '蜜月', '度蜜月', '骑车', '骑行'], to: ['chuxing'], note: '古书里没有「{q}」，按「出行远行」看' },
  // 第五轮 Q-24：回家这一趟另要避开归忌；Q-08、Q-13：回乡、回国、回娘家
  { words: ['回老家', '回家', '回乡', '回国', '回娘家', '回外家', '过年回家', '走亲戚', '返乡', '春运'], to: ['chuxing'], note: '古书里没有「{q}」，按「出行远行」看；回家这一趟还要避开「归忌」日（出行远行的日子里会提醒）' },
  { words: ['回门', '归宁'], to: ['jiaqu', 'chuxing'], note: '「{q}」一般跟着婚期走（多在婚后第三天），看「婚嫁」定的日子；另挑日子回娘家按「出行远行」看' },
  { words: ['车子开光', '汽车开光', '新车开光', '车开光'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」，和提车一起看：签单付款、过户按「签约交易」看；提车后要开远路的，另看「出行远行」；只给车子求平安的，看「祈福还愿」' },
  // 第六轮 Q-11、Q-17、Q-29：三轮车、电动车也是买车；交车同提车
  { words: ['提车', '买车', '新车', '攞车', '上牌', '过户', '交车', '三轮车', '电动车', '电瓶车', '摩托车'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」，买车、提车看这两件：签单付款、过户按「签约交易」看；提车后要开远路的，另看「出行远行」' },
  { words: ['签约', '交易'], to: ['qiyue'] },
  { words: ['签合同', '签合约', '合约', '合同', '租店面', '租店', '买卖', '成交', '立契', '签租约', '租铺', '租铺面', '租工作室', '落订', '合伙', '谈判', '贷款', '付定金', '交定金', '定金', '订金', '付订金', '租门面', '租门店', '买设备', '买电脑', '买手机', '买家电'], to: ['qiyue'], note: '「{q}」按「签约交易」看' },
  // fix16 E-03k：买小东西一般不挑日子
  { words: ['买相机', '买东西', '买首饰', '买黄金', '买金子', '买衣服', '买家具'], to: ['qiyue'], note: '「{q}」一般不用挑日子；真想挑一天，按「签约交易」看' },
  // 第六轮 Q-14、Q-07：签购房合同、网签两件都给；退租、验房
  { words: ['网签', '签购房合同', '购房合同', '买房合同'], to: ['maifang', 'qiyue'], note: '「{q}」是签买房的合同，按「买房置产」看；别的合同看「签约交易」' },
  { words: ['退租'], to: ['banjia', 'qiyue'], note: '古书里没有「{q}」：搬去新住处按「搬家入宅」看；签退租协议按「签约交易」看' },
  { words: ['验房'], to: ['maifang', 'banjia'], note: '验房不用挑日子；收房、交钥匙按「买房置产」看，住进去看「搬家入宅」' },
  // 第六轮 Q-09：进货多是跑一趟外地批发市场
  { words: ['进货', '拿货', '批发'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」：下单付款按「签约交易」看；跑外地批发市场另看「出行远行」' },
  // 第五轮 Q-09：见客户多半只是出门会面，不一定签约；第六轮 Q-25：同城见面不用挑日子
  { words: ['见客户', '拜访客户', '谈生意', '谈合作', '见客', '会客', /* fix16 E-03k */ '谈客户', '约客户'], to: ['chuxing', 'qiyue', 'xingfan'], note: '古书里没有「{q}」：同城见面不用挑日子；出远门去见按「出行远行」看，专为跑生意出门的另看「外出经商」；要签单、成交再看「签约交易」' },
  // 第六轮 Q-21：装修队说的开工多是装修开工
  { words: ['开工', '复工', '开年'], to: ['kaiye', 'zhuangxiu', 'dongtu'], note: '古书里没有「{q}」：年后开工、复工看「开业开张」；装修开工看「室内装修」；工地破土开工看「破土动工」' },
  // 1.25.0（D-0021 第 13 点）：「动土装修」拆成「室内装修」（只看日子）与「破土动工」（照开山看）
  { words: ['装修', '翻新', '吊顶', '铺地砖', '贴瓷砖', '刷墙', '软装', '换门窗', '局部装修', '装新房', '装房子', '水电', '水电改造', '改水电', '防水', '做防水', '封阳台', /* fix16 E-03m */ '装橱柜', '橱柜', '装柜子', '全屋定制', '铺地板', '装地板', '地板', '砸墙', '敲墙', '打墙', '进场', '装修进场', '安装灯具', '装灯具', '装灯', '灯具'], to: ['zhuangxiu'], note: '楼房、旧房里面装修按「室内装修」看' },
  { words: ['动土装修', '动土'], to: ['zhuangxiu', 'dongtu'], note: '楼房、旧房里面装修看「室内装修」；破土、打地基、新建看「破土动工」' },
  { words: ['墓地破土', '墓穴破土', '斩草破土', '破土安葬'], to: ['pochou'], note: '墓地开挖前除草动土，看「斩草破土（葬）」' },
  { words: ['破土'], to: ['dongtu', 'pochou'], note: '建房打地基看「破土动工」，墓地开挖看「斩草破土（葬）」' },
  { words: ['动工', '奠基', '打地基', '挖地基'], to: ['dongtu'], note: '「{q}」按「破土动工」看' },
  // 第五轮 Q-10：装门、换门、换锁按「安门」
  { words: ['装门', '换门', '装大门', '换大门', '装防盗门'], to: ['anmen'], note: '古书里没有「{q}」：装门、换门按「安门」看' },
  // fix16 E-04e：只换锁不用挑日子
  { words: ['换门锁', '换锁', '门锁', '换锁芯', '装锁', '装智能锁'], to: ['anmen'], note: '只换锁、换锁芯不用挑日子；连门一起装、换的，按「安门」看' },
  { words: ['翻修', '修房子', '盖房', '建房', '起房', '自建房', '盖新房', '盖房子', '建新房', '起新房'], to: ['xiuzao', 'dongtu', 'zhuangxiu'], note: '古书里没有「{q}」：盖房、大修按「修造起房」看；破土开工看「破土动工」；只在里面装修看「室内装修」' },
  { words: ['拆墙', '拆旧房', '拆房'], to: ['chaiwu'] },
  { words: ['砌墙', '垒墙', '垒院墙', '院墙', '围墙', '砌围墙'], to: ['zhuqiang'] },
  { words: ['打井', '挖井'], to: ['chuanjing'] },
  { words: ['打灶', '开灶', '新灶'], to: ['anzao'] },
  { words: ['装空调', '装机器', '装设备'], to: ['anji'] },
  // fix16 E-03i：婚宴跟着婚期，另请客按宴客
  { words: ['婚宴', '喜宴', '喜酒', '办喜酒'], to: ['jiaqu', 'yanke'], note: '「{q}」跟着婚期走，日子按「婚嫁」看；另外请亲友吃饭按「宴客开席」看' },
  { words: ['领证', '登记结婚', '结婚登记', '注册结婚'], to: ['jiaqu'], note: '领证是登记手续，古书没有专门的说法；想挑个好日子，可以参考「婚嫁」' },
  { words: ['结婚', '婚礼', '摆喜酒', '办婚礼', '迎娶', '过门', '上头', '斟茶', '敬茶'], to: ['jiaqu'], note: '「{q}」的日子按「婚嫁」看' },
  // 第五轮 Q-07：婚房
  { words: ['婚房'], to: ['zhuangxiu', 'banjia', 'anchuang'], note: '古书里没有「婚房」：装修按「室内装修」看，搬进去按「搬家入宅」看，放新床按「安床」看' },
  { words: ['试婚纱', '订婚纱', '做礼服'], to: ['caiyi', 'jiaqu'], note: '古书里没有「{q}」：做衣服按「裁衣做衣」看，婚期按「婚嫁」看' },
  { words: ['订婚', '提亲', '下聘', '过大礼', '文定', '送定', '过彩礼', '彩礼', '纳采'], to: ['dinghun'] },
  { words: ['求婚'], to: ['dinghun'], note: '古时求婚就是提亲，可以看「订婚定亲」的日子' },
  { words: ['开店', '开张', '开市', '开公司', '新店', '开铺', '开档', '新铺', '剪彩', '开机仪式', '开机', '注册公司', '营业执照', '做生意', '奶茶店', '咖啡店', '开咖啡店', '开餐厅', '开饭店', '挂招牌', '招牌', '试营业', '开幕'], to: ['kaiye'] },
  { words: ['开工作室'], to: ['kaiye'], note: '「{q}」按「开业开张」看' },
  // 第六轮 Q-03：小摊主
  { words: ['摆摊', '出摊', '摆地摊', '开档口'], to: ['kaiye'], note: '古书里没有「{q}」：第一次出摊、开档按「开业开张」看' },
  // 第五轮 Q-11：招人
  { words: ['招工', '招聘', '招人', '请人', '雇人'], to: ['kaiye', 'shangren'], note: '古书里没有「{q}」：新店开门按「开业开张」看；新人上工按「上任入职」看' },
  { words: ['买房', '置业', '买楼', '买地'], to: ['maifang'] },
  // fix15 T11（w8）：卖房、卖车签约过户
  { words: ['卖房', '卖楼', '卖屋', '卖车', '卖铺'], to: ['qiyue'], note: '古书里没有「{q}」：卖方签约、过户按「签约交易」看' },
  // 第六轮 Q-26
  { words: ['看房', '看楼', '睇楼'], to: ['maifang'], note: '看房不用挑日子；签约、过户按「买房置产」看' },
  // 第五轮 Q-27：买铺、买车位也看买房置产，写一句
  { words: ['买铺', '买铺位', '商铺', '铺面', '买车位', '车位', '买店面'], to: ['maifang'], note: '买铺、买车位也按「买房置产」看' },
  { words: ['看病', '看医生', '就医', '体检', '求医', '复查', '产检', '住院', '手术', '做手术', '开刀', '拔牙', '治病', '去医院', '医院', '看牙', '牙医', '补牙', '种牙', '植牙', '矫正牙齿', '箍牙', /* fix15 T11（w8） */ '洗牙', '打疫苗', '疫苗', '打针', '挂号', '输液', '打点滴', '睇医生', '看中医', '针灸', 'b超', '胃镜', '肠镜', '智齿', '抽血', '化验', '核磁'], to: ['qiuyi'], note: '看病、打针、手术的时间以医生、医院安排为准；按「求医就诊」只作参考' },
  { words: ['请客', '聚餐', '宴请', '摆酒', '生日宴', '寿宴', '开席', '做生日', '做寿', /* fix16 E-03i */ '办酒席', '酒席', '摆酒席', '办酒', '摆桌'], to: ['yanke'] },
  // 第六轮 Q-16
  { words: ['拜年'], to: ['chuxing', 'yanke'], note: '拜年一般不用挑日子；出远门回乡看「出行远行」，请亲友吃饭看「宴客开席」' },
  { words: ['满月', '满月酒', '弥月'], to: ['manyue'] },
  // 1.28.0（D-0024 第 5 点）：百日宴单独一个入口（判定同满月酒）
  { words: ['百天', '百日宴', '百日酒', '百岁宴'], to: ['bairi'] },
  { words: ['周岁', '抓周', '洗三'], to: ['manyue'], note: '古书里没有「{q}」，按「满月酒」看' },
  // fix15 T11（m2）：台湾、闽南常说的收涎（四个月）
  { words: ['收涎', '收口水', '四月日'], to: ['manyue'], note: '「{q}」民间多在孩子满四个月时办，古书没有专条；要挑日子按「满月酒」看' },
  // 第五轮 Q-20：「百日」有两种
  { words: ['百日'], to: ['bairi'], note: '「百日」有两种：孩子的百日看「百日宴」（古书里没有百日，按满月酒的判定看）；过世的人的百日，日子是定的，在「推算 › 做七排期」里算' },
  { words: ['剃胎毛', '剃胎发', '胎毛'], to: ['titai'] },
  { words: ['打耳洞', '穿耳'], to: ['chuaner'] },
  { words: ['断奶'], to: ['duanru'] },
  { words: ['还愿', '许愿', '祈福', '寺庙'], to: ['qifu'] },
  // fix16 E-04c、d：日常上香不用挑日子（同安太岁一句说清）
  { words: ['拜佛', '烧香', '上香', '拜庙', '进香'], to: ['qifu'], note: '日常「{q}」、初一十五上香照常，不用挑日子；专门挑日子去庙里许愿、还愿按「祈福还愿」看' },
  // 第六轮 Q-30
  // 第七轮 x20：点光明灯同安太岁，到庙里办
  // fix15 T11（m2）：补财库同安太岁、点光明灯，到庙里办
  { words: ['安太岁', '拜太岁', '犯太岁', '冲太岁', '点光明灯', '光明灯', '补财库', '补库', '还库'], to: ['qifu'], note: '「{q}」一般到庙里办，照庙方的日子；自己挑日子按「祈福还愿」看' },
  // fix15 T11（m2）：求签随时去，不挑日子
  { words: ['求签', '抽签', '解签', '求灵签'], to: ['qifu'], note: '「{q}」随时可以去，不用挑日子；专门挑日子去庙里许愿、还愿按「祈福还愿」看' },
  // 第五轮 Q-01：闽台、潮汕说的「拜拜」就是拜神
  { words: ['拜拜', '拜神明', '去庙里', '烧香拜佛', /* fix16 E-03b */ '拜老爷', '拜伯公', '拜大伯公', '拜土地公', '拜土地', '拜妈祖', '拜关公', '拜观音', '拜菩萨', '拜王爷'], to: ['qifu', 'jisi'], note: '「{q}」去庙里求平安、许愿还愿按「祈福还愿」看；在家拜神、拜祖先按「祭祀拜神」看' },
  // 第五轮 Q-23：只搜「开光」时也指给车子、挂件开光的人（「车子开光」这类长说法另有一条，见上）
  { words: ['开光'], to: ['kaiguang', 'qifu'], note: '给神像开光看「神像开光」；给车子、挂件、手串求平安看「祈福还愿」' },
  { words: ['转运', '改运', '运势'], to: ['qifu'], note: '古书里没有「{q}」这件事，可以看「祈福还愿」' },
  { words: ['求财', '招财', '财运', '财神', '拜财神'], to: ['qifu', 'shoucai'], note: '古书里没有「{q}」这件事：拜财神按「祈福还愿」看；收钱进账按「收账纳财」看' },
  { words: ['上坟', '扫墓', '清明祭祖', '拜山', '烧纸', '上供'], to: ['saomu', 'jisi'] },
  { words: ['祭祖', '拜祖先', '拜神', '拜四角', '拜地基主', '地基主'], to: ['jisi'] },
  { words: ['冬至', '做冬'], to: ['jisi'], note: '冬至祭祖照节俗在冬至当天；另挑日子拜祭按「祭祀拜神」看' },
  { words: ['安香', '安神位', '安公妈', '安祖先', '香火', '神位', '牌位'], to: ['chuhuo', 'jisi'], note: '请出香火暂移按「出火移香火」看；安好之后拜祭按「祭祀拜神」看' },
  // 1.28.0（D-0024 第 3 点）：出殡（移柩、发引）、入殓各有入口（《永吉通书》卷十三），下葬仍看安葬
  { words: ['出殡', '出山', '移柩', '发引', '送殡', '起灵', '送葬'], to: ['chubin', 'anzang'], note: '灵柩出门看「出殡（移柩）」，下葬入土看「安葬」' },
  { words: ['下葬', '落葬', '葬礼', '白事', '丧事', '骨灰', '入土', '进塔', '晋塔', '树葬', '海葬'], to: ['anzang', 'chubin'], note: '下葬（骨灰进塔、树葬、海葬也一样）看「安葬」，灵柩出门看「出殡（移柩）」' },
  { words: ['入殓', '大殓', '小殓', '入棺', '封钉', '封棺'], to: ['rulian'] },
  // 第七轮 x20：合炉（新亡者的香炉、牌位合进祖先牌位，多在对年前后）
  { words: ['合炉', '合香', '合祖先牌位'], to: ['jisi', 'chuhuo'], note: '古书里没有「{q}」：合炉多在对年前后办，拜祭按「祭祀拜神」看，请出香火、牌位暂移看「出火移香火」' },
  // 第七轮 x20：台湾说的培墓（新坟头几年清明前后去扫墓、培土）
  { words: ['培墓'], to: ['saomu', 'gaizang'], note: '「{q}」是新坟头几年清明前后的扫墓祭拜（培土、整理），按「扫墓祭墓」看；要动土修坟看「修坟改葬」' },
  // 第六轮 Q-15
  { words: ['追悼会', '告别仪式', '告别式', '遗体告别'], to: ['anzang', 'chubin'], note: '追悼会、告别仪式一般由殡仪馆排；下葬看「安葬」，灵柩出门看「出殡（移柩）」' },
  { words: ['奔丧'], to: ['anzang', 'chubin'], note: '奔丧接到消息就动身，不用挑日子；下葬看「安葬」，灵柩出门看「出殡（移柩）」' },
  // 第五轮 Q-19：火化多由殡仪馆排，下葬另挑
  { words: ['火化', '火葬'], to: ['anzang'], note: '火化的日子一般由殡仪馆排；骨灰下葬（常在百日、周年或清明）另挑日子，看「安葬」' },
  { words: ['除服', '脱孝', '除孝'], to: ['chuling'], note: '古书里没有「{q}」，按「除灵」看' },
  { words: ['守孝', '戴孝', '披麻'], to: ['chengfu'] },
  { words: ['迁坟', '挪坟', '起坟', '修坟'], to: ['gaizang'] },
  // 1.29.0（D-0025 第 17 点）：拾骨、立碑、安灵各有入口；做功德、坟墓谢土沿用祭祀拜神、谢土的判定
  { words: ['捡骨', '拾骨', '拾金', '洗骨', '检骨', '启攒', '起攒'], to: ['shigu', 'gaizang'], note: '捡骨（拾金、洗骨）看「拾骨（启攒）」；迁坟另葬看「修坟改葬」' },
  { words: ['立碑', '竖碑', '立墓碑'], to: ['libei', 'kezhang'], note: '墓碑立起来看「立碑」；刻碑文另看「刻章刻碑」（古书把刻图章、刻碑放在同一项）' },
  { words: ['安灵', '安灵位', '安神主', '安牌位', '立灵', '灵位', '灵堂'], to: ['anling'] },
  { words: ['做功德', '功德', '做法事', '法事', '超度', '拜忏'], to: ['jisi'], note: '「{q}」按「祭祀拜神」看（填了过世的人的生日按过世的人算）' },
  { words: ['坟墓谢土', '完坟谢土', '安龙谢土', '谢坟'], to: ['xietu'], note: '安葬当天接着谢土的不必另择日；停工以后另办的看「谢土」' },
  { words: ['做七', '作七', '头七', '烧七', '七七', '尾七', '满七'], to: ['jisi'], note: '做七按过世的日子往后数，日子是定的，可以在「推算 › 做七排期」里算出来；另挑日子拜祭按「祭祀拜神」看' },
  { words: ['合寿木开生坟'], to: ['shoumu', 'shengji'], note: '做寿材和修生基已分开择日，请选要办的事' },
  { words: ['寿材', '寿木', '棺材', '做寿材', '合寿木'], to: ['shoumu'] },
  { words: ['寿衣', '寿裤', '长生衣', '做寿衣', '裁寿衣', '老衣'], to: ['caishouyi'] },
  { words: ['生基', '寿坟', '生坟', '修生基', '开生坟', '寿域'], to: ['shengji'] },
  // 1.30.0（D-0026 第 5 条）：灵屋两件、附葬祖坟、修方各有入口
  { words: ['灵屋', '糊灵屋', '烧灵屋', '糊灵厝', '灵厝', '纸厝', '纸屋', '烧纸屋', '烧灵厝', '化灵屋', '烧厝'], to: ['hulingcuo', 'rulingcuo'], note: '纸扎灵屋焚化看「烧灵屋（糊灵厝）」；安放到位看「安灵屋（入灵厝）」' },
  { words: ['入灵厝', '安灵屋', '安灵厝', '入厝灵屋'], to: ['rulingcuo'] },
  { words: ['附葬', '附葬祖坟', '添葬', '合葬', '傍附而葬', '葬祖坟'], to: ['fuzang', 'anzang'], note: '葬在祖坟旁边（同一处坟地添葬）看「附葬祖坟」；另起新坟看「安葬」' },
  { words: ['修方', '修一方', '修一角', '局部修缮', '修房子一角', '修一面墙'], to: ['xiufang', 'zhuangxiu'], note: '只修房子某一方位看「修方」；屋里整体装修看「室内装修」' },
  { words: ['新床', '换床', '买床'], to: ['anchuang'] },
  // fix16 E-03j：床挪位置也按安床
  { words: ['搬床', '挪床', '移床', '换床位'], to: ['anchuang'], note: '古书里没有「{q}」：床挪个位置、换个房间放，按「安床」看' },
  // 第六轮 Q-06
  { words: ['婴儿床', '儿童床', '宝宝床'], to: ['anchuang'], note: '放婴儿床、儿童床按「安床」看' },
  { words: ['做衣服', '定做衣服', '做西装', '裁缝'], to: ['caiyi'] },
  { words: ['放贷', '借给'], to: ['jiechu'] },
  // 第六轮 Q-10：「借钱」多半是向人借，古书只有借出
  { words: ['借钱', '借款', '还钱', '还款', '还债'], to: ['jiechu'], note: '古书只有「借出钱款」（把钱借给别人）；向别人借钱、还钱古书没有专条，不用挑日子' },
  { words: ['收钱', '讨债', '收款', '要账'], to: ['shoucai'] },
  { words: ['打官司', '起诉', '诉讼'], to: ['susong'] },
  { words: ['种树', '种花', '种菜'], to: ['zaizhong', 'zaihua'] },
  { words: ['种地', '种田', '种麦子', '种麦', '种庄稼', '种玉米', '播种'], to: ['zaizhong', 'xiayang', 'zaihe'] },
  { words: ['割麦', '收麦', '收庄稼', '收稻', '秋收', '收粮'], to: ['gehe'] },
  { words: ['赶集', '赶会', '赶墟'], to: ['chuxing', 'qiyue'], note: '古书里没有「{q}」：出门按「出行远行」看，买卖按「签约交易」看' },
  { words: ['养宠物', '领养猫', '接猫'], to: ['namao'] },
  { words: ['领养狗', '接狗'], to: ['naquan'] },
  { words: ['上学', '入学', '开学', '拜师', '学艺'], to: ['ruxue', 'xueyi'] },
  // 第六轮 Q-19
  { words: ['幼儿园', '上幼儿园', '入园'], to: ['ruxue'], note: '古书里没有「{q}」：孩子上学、入园按「入学拜师」看' },
  { words: ['上契', '认干亲', '认干爹', '认干妈', '契爷', '契妈'], to: ['jiebai'] },
  { words: ['拍照', '婚纱照', '画像', '拍摄', '写真', '证件照', '全家福', /* fix16 E-03e */ '影相', '影婚纱相'], to: ['xiezhen'] },
  { words: ['刻章', '刻印章'], to: ['kezhang'] },
  { words: ['灭鼠', '杀虫', '除虫', '白蚁'], to: ['chuchong'] },
  { words: ['洗澡', '洗头', '沐浴'], to: ['muyu'] },
  // D-0022 第 39 点（Q-12）：《协纪辨方书》卷十宜忌把「整容」「剃头」「整手足甲」排在一起，美容、做脸、美甲按「理发剃头」看
  // D-0023 第 23 点：纹眉、纹绣也是整容
  // fix16 E-03a、l（主会话 Z-04 定）：美睫、护肤、facial 也是整容一类，给最接近的理发剃头并说明
  { words: ['美容', '做脸', '美甲', '做指甲', '纹眉', '纹绣', '美睫', '睫毛', '种睫毛', '嫁接睫毛', '护肤', '皮肤管理', 'facial', '做facial', '面部护理', '修眉'], to: ['titou'], note: '古书里没有「{q}」，按「理发剃头」看（古书把整容、修指甲和剃头归在一起）' },
];
/** 古书没有相近的事、不硬对的说法（第四轮 Q-04，D-0021 第 29 条维持不硬对）。 */
// D-0023 第 23 点：约会、表白一类改给今日与出行两个出口（见上），分手、健身、纹身仍直说没有
const NO_MATCH = ['分手', '纹身', '健身', '家长会',
  // 第五轮 Q-04、Q-12：日常小事、古书不讲的事，直说没有，不按字面猜
  '医美', '买彩票', '彩票', '直播', '辞职', '离职', '上夜班', '夜班', '开会', '订酒店', '饮茶', '喝茶', '杀猪', '宰猪', '杀鸡'];
/** 民间俗忌，古书里没有、选日子不按它算的（第七轮 x18：搜不到时说清楚，不说「古书里没有对得上的事」）；文字与典籍检索的说明同一份。 */
const FOLK: { words: string[]; to?: EventId[] }[] = [{ words: ['三娘煞'], to: ['jiaqu', 'dinghun'] }, { words: ['赤狗'] }];
/** 不择日、听医生安排的事（D-0021 第 29 条，第四轮 Q-05）。 */
const DOCTOR = ['剖腹产', '剖宫产', '剖腹', '备孕', '怀孕', '试管', '顺产', '生孩子', '生小孩', '坐月子', /* fix16 E-03e */ '生bb', '生宝宝', '生娃', '生仔'];
/** 胎神、孕妇一类（第六轮 Q-06）：不挑日子，指到「我家」勾家有孕妇、今日页看胎神。 */
const TAI = ['胎神', '孕妇', '孕期', '打孔', '钉钉子', '钉钉', '打钉子'];
/** 「开＋店名」「X 开业」（第六轮 Q-03：开健身房、健身房开业、开工作室）。 */
const KAIYE_RE = /开业|开张|开店|开铺|^开.{1,6}(店|馆|房|室|院|厂|铺|档|吧|行|厅)$/;
/** 不是挑日子的事，指到推算（第四轮 Q-17）。第六轮 Q-28：周年、三周年在做七排期里。 */
const TOOL_WORDS: { words: string[]; href: string; label: string }[] = [
  { words: ['起名', '取名', '改名', '测名', '名字'], href: '#/tuisuan/qiming', label: '推算 › 起名' },
  { words: ['合婚', '八字'], href: '#/tuisuan/hehun', label: '推算 › 八字合婚' },
  { words: ['解梦', '做梦', '梦见'], href: '#/tuisuan/jiemeng', label: '推算 › 解梦' },
  { words: ['做七', '作七', '头七', '二七', '三七', '四七', '五七', '六七', '烧七', '七七', '尾七', '满七', /* fix15 T11（w6）：二七到六七也到做七排期 */ '百日祭', '做百日', '做旬', '周年', '三周年', '周年祭', '对年', '忌日'], href: '#/tuisuan/zuoqi', label: '推算 › 做七排期' },
];
/** fix16 E-01：问钟点的（几点出门、什么时辰）另给今日页的好时辰。 */
const HOUR_RE = /几点|几时|吉时|好时辰|什么时辰|哪个时辰/;
/** fix16 E-03c：只说挑日子、没说哪件事的。 */
const GENERIC = ['看日子', '挑日子', '选日子', '择日', '择吉', '好日子', '吉日', '看黄历', '查黄历'];
/** fix16 E-04a：打扫不挑日子。 */
const CLEAN = ['大扫除', '扫尘', '除尘', '打扫', '搞卫生'];
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
/** 从 now 起（含当天）下一个公历 m 月 d 日、农历 m 月 d 日。 */
const nextSolar = (m: number, d: number) => (now: Date) => { const y = now.getFullYear(), t = iso(y, now.getMonth() + 1, now.getDate()); return iso(y, m, d) >= t ? iso(y, m, d) : iso(y + 1, m, d); };
const nextLunar = (m: number, d: number) => (now: Date) => {
  const t = iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) { const s = Lunar.fromYmd(y, m, d).getSolar().toYmd(); if (s >= t) return s; }
  return t;
};
/** fix16 E-04g：有固定日子的纪念日，链到那一天。 */
const DAYS: { words: string[]; next: (now: Date) => string }[] = [{ words: ['520'], next: nextSolar(5, 20) }, { words: ['七夕'], next: nextLunar(7, 7) }, { words: ['情人节'], next: nextSolar(2, 14) }];
/** 英文与拼音（第四轮 Q-13）：几个常用词；事项的拼音编号（kaiye、banjia）也认。 */
const EN: Record<string, EventId> = { jiehun: 'jiaqu', hunli: 'jiaqu', qiaoqian: 'banjia', lvyou: 'chuxing', lifa: 'titou', wedding: 'jiaqu', marry: 'jiaqu', marriage: 'jiaqu', move: 'banjia', moving: 'banjia', 'open house': 'banjia', opening: 'kaiye', open: 'kaiye', travel: 'chuxing', trip: 'chuxing', funeral: 'anzang', haircut: 'titou' };

export interface EventHit { id: EventId; label: string; note?: string }
// 112 项的日常说法。只补整词命中，不拿短词去猜长句，不改变既有现代类比说明。
export const EVENT_TERMS: Partial<Record<EventId, string[]>> = {
  jiaqu: ['办婚礼', '迎亲'],
  dinghun: ['过大礼', '送聘礼'],
  anchuang: ['摆放新床', '摆床'],
  guanji: ['成人礼', '成年礼'],
  qiusi: ['求子嗣'],
  fenjia: ['分家立户'],
  yangzi: ['收养', '入赘', '招女婿'],
  jiebai: ['认干亲', '结拜'],
  zhuanglian: ['打首饰', '备嫁妆'],
  manyue: ['宝宝满月宴', '满月宴'],
  titai: ['宝宝第一次理发', '剃胎发'],
  duanru: ['宝宝断奶'],
  chuaner: ['打耳洞'],
  zuolan: ['坐栏', '宝宝学坐'],
  banjia: ['搬进新家', '入伙', '入厝'],
  maifang: ['买房买地', '买地'],
  dongtu: ['新建动工', '打地基'],
  xiuzao: ['建房', '翻建房屋'],
  shangliang: ['架主梁'],
  anmen: ['换大门', '安装大门', '安装店门'],
  anzao: ['安装炉灶', '换灶'],
  xiuchu: ['装修厨房'],
  zuoce: ['改卫生间', '建卫生间'],
  chuanjing: ['打井', '修井'],
  cangku: ['建仓库', '修仓库'],
  kaitang: ['挖鱼塘', '挖水池'],
  pingji: ['地基找平'],
  jiama: ['木工开工'],
  dingsang: ['安放柱脚石'],
  shuzhu: ['立柱'],
  gaiwu: ['屋顶封顶'],
  zhuqiang: ['砌墙', '修围墙'],
  kaigou: ['挖沟', '做排水'],
  xietu: ['完工谢土'],
  zhuangxiu: ['室内开工'],
  chuhuo: ['暂移神位', '移祖先香火'],
  chaiwu: ['拆旧房'],
  zaochuang: ['做新床'],
  nibi: ['粉刷墙面'],
  caihua: ['装饰刷漆', '彩绘'],
  andui: ['装石碓', '装石磨'],
  anji: ['安装设备'],
  xiuqiao: ['修路', '建桥'],
  kaiye: ['开店', '新店开张'],
  qiyue: ['签合同', '成交'],
  shoucai: ['收款', '收回欠款'],
  jiechu: ['把钱借出去', '借钱给人'],
  shangren: ['报到入职'],
  xingfan: ['异地做生意'],
  shoufeng: ['正式接受任命'],
  shangshu: ['递交申请'],
  susong: ['诉讼日期'],
  kezhang: ['刻印章', '刻碑'],
  chuxing: ['长途出行'],
  xingchuan: ['坐船出行'],
  ruxue: ['开学', '拜师'],
  kaoshi: ['参加考试'],
  xueyi: ['开始学一门手艺'],
  zaochuan: ['建船', '修船'],
  diaoyu: ['钓鱼', '捕鱼'],
  caiyi: ['裁布', '做衣服'],
  titou: ['常规理发'],
  qiuyi: ['看病'],
  namao: ['接猫回家', '领养猫'],
  naquan: ['接狗回家', '领养狗'],
  xiezhen: ['拍照', '画像'],
  ranbu: ['布料染色'],
  zaojiu: ['制曲', '做酒曲'],
  hejiang: ['制酱'],
  chuchong: ['灭鼠', '除白蚁'],
  muyu: ['洗头', '洗澡'],
  yanke: ['请客办酒'],
  qifu: ['许愿', '还愿'],
  jizao: ['祭灶神'],
  jisi: ['祭祖', '拜神'],
  saomu: ['上坟'],
  suxiang: ['塑像'],
  kaiguang: ['给神像开光'],
  shezhai: ['做法事'],
  anzang: ['下葬'],
  rulian: ['入棺', '封棺'],
  chubin: ['移柩', '发引'],
  bairi: ['百日宴', '百日酒'],
  chuling: ['除灵仪式'],
  pochou: ['墓地破土'],
  shoumu: ['做寿材', '寿木'],
  caishouyi: ['做寿衣', '寿衣'],
  shengji: ['修生基', '生基'],
  shigu: ['捡骨', '启攒'],
  libei: ['立墓碑', '竖碑'],
  anling: ['安灵位', '安牌位'],
  hulingcuo: ['烧灵屋', '糊灵厝'],
  rulingcuo: ['安灵屋', '入灵厝'],
  fuzang: ['附葬', '添葬'],
  xiufang: ['修方', '局部修缮'],
  chengfu: ['成服', '戴孝'],
  gaizang: ['迁葬', '修坟'],
  zaizhong: ['栽种作物', '种花木'],
  jingu: ['泡种催芽'],
  xiayang: ['播种育苗'],
  zaihe: ['移栽秧苗'],
  gehe: ['收割庄稼'],
  rucang: ['新粮入库'],
  yangcan: ['开始养蚕'],
  famu: ['砍树备料'],
  gemi: ['采蜜', '收蜂'],
  shixin: ['尝新粮', '祭新'],
  zaihua: ['嫁接花木果树'],
  maima: ['购入马匹'],
  maoniu: ['购入牛只'],
  majiu: ['盖马棚'],
  niulan: ['盖牛棚'],
  maizhu: ['购入生猪'],
  zhujuan: ['搭建猪舍'],
  maiqin: ['购入家禽', '买鸡', '买鸭', '买鹅'],
  qinshe: ['建禽舍'],
  baochu: ['孵化鸡鸭'],
};
const plainIndex = new Map<string, EventId>();
for (const [id, terms] of Object.entries(EVENT_TERMS)) {
  for (const term of terms) plainIndex.set(term, id as EventId);
}

export interface EventSearch { hits: EventHit[]; none?: string; link?: { href: string; label: string } }
/**
 * 搜一件事：先按名字，再按现代说法；繁体先转简体再比（第四轮 Q-08、K-08）。
 * 没有对应时 none 给一句说明，hits 放字面最接近的几件（第四轮 Q-14）；link 指到推算或今日。q 为空返回空。
 * 第五轮 Q-01～Q-04：只和事项名、说法共一个字的不猜（「拜拜」的拜→入学拜师、「打疫苗」的打→破土动工），宁可直说古书里没有。
 */
export function searchEvents(q0: string, now = new Date()): EventSearch {
  const raw = q0.trim();
  if (!raw) return { hits: [] };
  const q = toJian(raw).replace(/收帐/g, '收账').toLowerCase();
  // 第五轮 Q-25：备孕的人另指到求子、胎神
  // 第六轮 Q-18：备孕、怀孕不说「产期」
  if (DOCTOR.some((w) => q.includes(w)))
    return { hits: [], none: /备孕|怀孕|试管/.test(q) ? `「${raw}」不挑日子：备孕、怀孕的时间听医生安排，古书不挑。想去庙里求子，看「求子」；家有孕妇的，在「我家」勾上「家有孕妇」，每天就能看胎神在哪。` : `「${raw}」不挑日子：生产、剖腹产、坐月子的时间听医生安排，古书也不挑产期。` };
  if (TAI.some((w) => q.includes(w))) return { hits: [], link: { href: '#/today', label: '看今日胎神在哪' }, none: `「${raw}」不用挑日子：家有孕妇的，在「我家」勾上「家有孕妇」，今日页每天写胎神在哪个方位；打孔、钉钉子、搬动家具避开那里就行（旧时说法，只作提醒）。` };
  const shown = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
  const label = (id: EventId) => showLabel(EVENT_LIST.find((e) => e.id === id)!.label);
  const folk = FOLK.find((f) => f.words.some((w) => q.includes(w)));
  if (folk) {
    const say = searchNotes(q)[0];
    return { hits: (folk.to ?? []).map((id) => ({ id, label: label(id), note: say })), link: { href: '#/today', label: '看今日宜忌' }, ...(folk.to ? {} : { none: say }) };
  }
  const hits: EventHit[] = [];
  const add = (h: EventHit) => !hits.some((x) => x.id === h.id) && hits.push(h);
  // 打的词里含整个说法（或事项名）时只认这些；只是某个说法的一段时才放宽（「订婚」不再带出「订婚纱」）
  const whole = (x: string) => q.includes(x);
  // 第六轮 Q-28：只搜「周年」这类推算的词时，不按一段去配「结婚周年」
  const exact = ALIAS.some((a) => a.words.some(whole)) || shown.some((e) => e.label.includes(q) || whole(e.label)) || TOOL_WORDS.some((t) => t.words.includes(q));
  // 打的词里已含更长的说法或事项名时，短的那个不再单算（第五轮 Q-28：搜「室内装修」不说古书里没有「装修」；Q-23：「车子开光」不带出神像开光）
  const longer = [...ALIAS.flatMap((a) => a.words.filter(whole)), ...shown.map((e) => e.label).filter(whole)];
  const covered = (x: string) => longer.some((o) => o.length > x.length && o.includes(x));
  // 「开＋店名」「X 开业」先给开业开张（事项名本身、已收的说法不另加说明）
  if (KAIYE_RE.test(q) && !shown.some((e) => e.label.includes(q)) && !ALIAS.some((a) => a.words.includes(q))) add({ id: 'kaiye', label: label('kaiye'), note: `「${raw}」按「开业开张」看` });
  let social = false;
  for (const a of ALIAS) {
    const w = a.words.find((x) => (whole(x) && !covered(x)) || (!exact && x.includes(q)));
    if (!w) continue;
    social ||= !!a.today;
    for (const id of a.to) add({ id, label: label(id), note: q.length > 1 ? a.note?.replace('{q}', q.length <= w.length ? raw : w) : undefined });
  }
  const direct = plainIndex.get(q);
  if (direct) {
    const prior = hits.findIndex(h => h.id === direct);
    const hit = prior >= 0 ? hits.splice(prior, 1)[0] : { id: direct, label: label(direct) };
    hits.unshift(hit);
  }
  // 第六轮 Q-20：「回重庆」这类回＋地名
  if (!hits.length && /^[回返]\p{Script=Han}{1,4}$/u.test(q)) add({ id: 'chuxing', label: label('chuxing'), note: `古书里没有「${raw}」，按「出行远行」看；回家这一趟还要避开「归忌」日（出行远行的日子里会提醒）` });
  // fix16 E-03d、e：「去香港」「去日本」这类去＋地名
  if (!hits.length && /^去\p{Script=Han}{1,4}$/u.test(q) && !/^去(世|逝)/.test(q)) add({ id: 'chuxing', label: label('chuxing'), note: `古书里没有「${raw}」，按「出行远行」看` });
  for (const e of shown) if (e.label.includes(q) || q.includes(e.label)) add({ id: e.id, label: e.label });
  const en = EN[q] ?? shown.find((e) => e.id === q.replace(/\s+/g, ''))?.id;
  if (en) add({ id: en, label: label(en) });
  // 名字里有的放前面（搜「搬家」先给「搬家入宅」本身）
  hits.sort((a, b) => Number(!a.label.includes(q)) - Number(!b.label.includes(q)));
  const tool = !social && TOOL_WORDS.find((t) => t.words.some((w) => w.includes(q) || q.includes(w)));
  if (tool) return { hits, link: { href: tool.href, label: tool.label }, ...(hits.length ? {} : { none: `「${raw}」不用挑日子，可以到推算里看。` }) };
  // fix16 E-01：问几点、什么时辰的，给今日页的好时辰
  if (hits.length && HOUR_RE.test(q)) return { hits, link: { href: '#/today', label: '看今天的好时辰' } };
  // fix16 E-04g：520、七夕、情人节链到那一天（今天就是的，链今天）
  const day = DAYS.find((d) => d.words.some((w) => q.includes(w)));
  if (hits.length && social && day) {
    const d = day.next(now);
    return { hits: hits.map((h) => ({ ...h, note: h.note?.replace('今天', '那天').replace('今日', '那天') })), link: { href: `#/today?d=${d}`, label: `${+d.slice(5, 7)}月${+d.slice(8)}日（${WEEK[new Date(`${d}T12:00:00`).getDay()]}）宜不宜出门见人（看那天吉凶和冲不冲你）` } };
  }
  if (hits.length) return social ? { hits, link: { href: '#/today', label: '今天宜不宜出门见人（看今日吉凶和冲不冲你）' } } : { hits };
  // 第五轮 Q-06：给一个直接去今日宜忌的链接，不用自己找
  const today = { href: '#/today', label: '看今日宜忌' };
  // fix16 E-03c：只说「看日子」「挑日子」的，先说要选一件事，给常用几件
  if (HOUR_RE.test(q)) return { hits, link: { href: '#/today', label: '看今天的好时辰' }, none: `「${raw}」：今天的好时辰写在今日页第一屏；要看哪件事的时辰，先搜那件事（如「出门」「搬家」）。` };
  if (GENERIC.some((w) => q.includes(w) && !q.replace(w, '').replace(/[看挑选找查个哪天的要怎么什么一]/g, ''))) return { hits: EVENT_GROUPS[0].ids.slice(0, 8).map((id) => ({ id, label: label(id) })), link: today, none: '挑日子要先选一件事：下面是常用的几件，点一件就列出这个月哪天好；别的事清空搜索框在分组里找。只想看今天好不好，看今日宜忌。' };
  // fix16 E-04a：打扫一类不挑日子
  if (CLEAN.some((w) => q.includes(w))) return { hits, link: today, none: `「${raw}」不用挑日子，打扫随时可以做；旧俗腊月二十四前后扫尘，照节俗办就行。` };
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
    // fix16 E-03k：给了相近的几件就不以「没有找到」开头
    ? { hits: near, none: `「${raw}」可能是下面这几件，点开看看；都不是的话，清空搜索框在分组里找。` }
    : { hits, link: today, none: `没有找到「${raw}」：古书里没有对得上的事，不硬猜。可以换个说法，或清空搜索框在分组里找；日常小事看「今日」页每天的宜忌就行。` };
}
