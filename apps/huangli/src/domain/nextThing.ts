/**
 * 办完一件，接下一件（D-0040 第二节第 3 条）：定下一天以后，后面跟着哪几件、隔多久、要先备什么。
 * 能算的直接给公历哪天，要另外挑的给「去挑」。只列日子，不判吉凶。带历法库（做七、农历），按需加载。
 * 出处：满月、百日、周岁同「我家」kidMarks；满月即剃见《选择》（docs/dianji/B085-表.md 3065）；胎神见《剋择讲义》（TaishenDays）；抓周见 docs/knowledge/qiming/B094/03-p081-p115.md（江浙风俗）；
 * 做七、百日、周年同做七排期（zuoqi.ts）；初五、初八同今日页节俗。其余是民间通行的，写「老习俗」；没有出处又拿不准的（圆坟哪天、几年立碑）不写日子。
 */
import { kidMarks } from '../services/jia';
import { CAR, memoOf, SCHOOL, type Chain } from './after';
import type { EventId } from './almanacShared';
import { FAR_DAYS } from './countdown';
import { lunarMd, occurrences, plus, yearsOn } from './familyDays';
import { nextLunar } from './lunarNext';
import { zuoqi } from './zuoqi';

/** when：隔多久；date：算得出的公历哪天；hash：去哪一页（没有 date 的是去挑）；e：要另挑的那件事；src：依据。 */
export interface Step { name: string; when: string; date?: string; hash?: string; e?: EventId; note?: string; src?: string }
const LAO = '老习俗';
/** 去挑：从 from 那天找起，也写进网址（af=），免得挑到前一件的前头去（N02f-1）；过了的从今天找。n：带着自己的叫法去。 */
const go = (e: EventId, from: string, today: string, n = '') => ({ e, hash: `#/pick?e=${e}&m=${(from > today ? from : today).slice(0, 7)}${from > today ? `&af=${from}` : ''}${n && `&n=${encodeURIComponent(n)}`}` });
/** date：定的那天；宝宝是生日或预产期。wedding：领证的人已定的婚礼；death：过世那天。 */
const YING: Step = { name: '迎亲方位、婚床怎么摆', when: '婚礼前', hash: '#/tuisuan/yingqin', note: '接亲往哪边走、上下车朝哪边、床头靠哪面。' };
export function stepsOf(chain: Chain, date: string, today: string, o: { wedding?: string; death?: string; name?: string; /** 说了不办婚礼 */ noWed?: boolean; /** 「我家」里填了店铺 */ shop?: boolean; /** 已经搬进去、或定了哪天搬 */ moved?: boolean } = {}): Step[] {
  const year = (what: string): Step => ({ name: `${what}一周年`, when: '满一年', date: yearsOn(date, 1) });
  const huimen = (w?: string): Step => ({ name: '回门', when: '婚礼第三天', ...(w ? { date: plus(w, 2) } : {}), src: LAO, note: '婚礼当天算第一天；也有当天就回的，问问家里长辈。' });
  // 婚床从哪天看起，选日子那页自己算（ahead.ts bedSpan）
  const bed = (w: string): Step => ({ name: '安床', when: '婚礼前几天', e: 'anchuang', hash: `#/pick?e=anchuang&m=${[plus(w, -7), today].sort()[1].slice(0, 7)}`, src: LAO, note: '新床在婚礼前铺好。' });
  // 只领证的先给一周年，婚礼那几条排后面，说了不办就不列（r15-N1）
  if (chain === 'cert') return [year('领证'), ...(o.noWed ? [] : [
    { name: '婚礼', when: o.wedding ? '已定' : '另挑日子', ...(o.wedding ? { date: o.wedding } : {}), ...go('jiaqu', plus(date, 1), today), note: '办酒席的日子和领证分开挑。' },
    ...(o.wedding ? [bed(o.wedding), huimen(o.wedding)] : [])])];
  if (chain === 'engage') return [
    ...(/^(订婚|定亲|文定|提亲)/.test(o.name ?? '') ? [{ name: '过大礼', when: '订婚以后、婚礼以前', ...go('dinghun', date, today, '过大礼'), note: '男方把聘礼送到女方家；也有和订婚同一天的，两家商量。' }] : []),
    { name: '婚礼', when: o.wedding ? '已定' : '另挑日子', ...(o.wedding ? { date: o.wedding } : {}), ...go('jiaqu', plus(date, 1), today) }, ...(o.wedding ? [bed(o.wedding)] : [] /* 婚礼没定，安床没有日子可挑 */)];
  // 婚礼用的床：接着看迎亲方位、床怎么摆，不给学生看的书桌（N04f-2）
  if (chain === 'bed') return o.wedding ? [YING, huimen(o.wedding)] : [{ name: '书桌摆哪边', when: '有空就能挪', hash: '#/tuisuan/wenchang', note: '不用动工，填出生年就看得到。' }];
  if (chain === 'wed') return [bed(date), YING, huimen(date), year('结婚')];
  if (chain === 'baby') {
    const due = date > today;
    const [man, bai, zhou] = kidMarks(date).map(([, d]) => d);
    const est = due ? '按预产期估的，生了以后改成真实生日。' : '';
    return [
      ...(due ? [{ name: '每天的胎神', when: '怀着的时候', hash: '#/today', src: '《剋择讲义》', note: '今日页看这天家里哪儿先别动。' }] : []),
      // 生了以后正是办出生证要名字的时候，留到满月（L05-C）
      ...(today <= man ? [{ name: '起名', when: '出生前后', hash: '#/tuisuan/qiming', note: '办出生证要写名字，先想几个。' }] : []),
      // 过了一个月的收掉，只留还没到的（N19f-3）
      ...(today > plus(man, 30) ? [] : [{ name: '满月', when: '第 30 天', date: man, src: LAO, note: `出生当天算第一天。${est}` },
      { name: '剃胎头', when: '满月前后', ...go('titai', man, today), src: '《选择》', note: '书上说满月即剃。' },
      { name: '满月酒', when: '满月以后', ...go('manyue', man, today), src: LAO }]),
      ...(today > plus(bai, 30) ? [] : [{ name: '百日', when: '第 100 天', date: bai, src: LAO },
      { name: '百日宴', when: '百日前后', ...go('bairi', bai, today), src: LAO }]),
      { name: '周岁', when: '满一年', date: zhou, src: LAO, note: '抓周：摆上书、笔、算盘，看孩子先抓哪样。' }];
  }
  if (chain === 'move') return [
    { name: '安床', when: '搬进去当天或之后', ...go('anchuang', date, today), src: LAO },
    { name: '水电、物业', when: '搬进去一周左右', date: plus(date, 7), note: '水、电、燃气过户，宽带移机，物业登记车位和门禁。' },
    { name: '暖房', when: '搬进去以后', ...go('yanke', plus(date, 1), today, '暖房'), src: LAO, note: '请亲友来新家坐坐、吃顿饭。' }, year('搬家')];
  if (chain === 'open') return [
    { name: '初五迎财神、开市', when: '过完年', date: nextLunar(1, 5, plus(date, 1)).date, src: LAO },
    { name: '初八开工', when: '过完年', date: nextLunar(1, 8, plus(date, 1)).date, src: LAO, note: '年后开市多在初四到初八，各地不一，照习俗的日子办就好。' }, year('开业')];
  if (chain === 'car') return [
    ...(/过户|上牌/.test(o.name ?? '') ? [] : [((neu) => ({ name: neu ? '上牌' : '过户、上牌', when: '提车以后，要上班日办', ...go('qiyue', plus(date, 1), today, neu ? '上牌' : '过户'), note: neu ? '先问车管所要带什么。' : '二手车要两边一起去，先问车管所要带什么。' }))(/新/.test(o.name ?? '') /* 新车没有过户（N02f-2） */)]),
    { name: '头一次出远门', when: '提车以后', ...go('chuxing', plus(date, 1), today, '头一次出远门') },
    ...(/^上牌/.test(o.name ?? '') ? [] /* 提车那天已经替他排了一条 */ : [{ name: '车险续保', when: '约一年', date: yearsOn(date, 1), note: '多是一年一续，以保单上的日子为准。' }])];
  // 有店的，签完是装修、开业，不是搬家、买车（r20-30-5）
  if (chain === 'deal' && o.shop) return [
    { name: '装修开工', when: '店面交到手以后', ...go('zhuangxiu', plus(date, 1), today) },
    { name: '开业', when: '装修好、执照办下来', ...go('kaiye', plus(date, 45), today) }];
  // 只说签合同的，不猜是买房还是买车（34d-3）
  if (chain === 'deal' && /合同|协议/.test(o.name ?? '') && !/房|车|租/.test(o.name ?? '')) return [];
  // 说了是房是车的，或者搬家都定了、搬完了的，另一样不列（16g-E）
  if (chain === 'deal') return [
    ...(/车/.test(o.name ?? '') ? [] : [{ name: '搬家', when: '买房、租房的', ...go('banjia', plus(date, 1), today) }]),
    ...(o.moved || /房|租/.test(o.name ?? '') ? [] : [{ name: '头一次出远门', when: '买车的', ...go('chuxing', plus(date, 1), today, '头一次出远门') }])];
  if (chain === 'house') return [
    { name: '装修开工', when: '收房以后', ...go('zhuangxiu', plus(date, 1), today) },
    { name: '搬家', when: '装修好以后', ...go('banjia', plus(date, 1), today) }];
  if (chain === 'reno') return []; // 那条线另排（services/reno.ts）
  if (chain === 'quit') return [
    { name: '社保、公积金接上', when: '走的那个月', note: '问清这边哪个月停、新单位哪个月接，中间别断。' },
    { name: '离职证明', when: '最后一天', note: '新单位入职要用，走之前拿到手。' }];
  const stone: Step = { name: '立碑', when: '各地时候不同', ...go('libei', date, today), note: '先问问家里长辈，再挑日子。' };
  if (!o.death) return [stone];
  const l = zuoqi(o.death);
  const last = l[l.length - 1].date;
  const ji = occurrences({ id: '', kind: 'ji', name: '', ...lunarMd(o.death), from: o.death }, last < today ? today : plus(last, 1))[0];
  return [...l.map((x) => ({ name: x.label, when: /周年/.test(x.label) ? '按农历算' : `第 ${x.day} 天`, date: x.date, src: LAO, ...(x.note ? { note: `${x.note}。` } : {}) })), stone, { name: '以后每年的忌日', when: '按农历算', date: ji.date, src: LAO, note: `农历${ji.lunar}${ji.note ? `，${ji.note}` : ''}。` }];
}
/** 往后还用得着的：过了的日子不列。 */
export const stepsAhead = (xs: Step[], today: string) => xs.filter((x) => !x.date || x.date >= today || x.when === '已定');

/** 定好的日子前 7 天（week）、前一晚（eve）要准备的事，far 是要早办的，提前一个多月说（countdown.ts FAR_DAYS）；now 是三个月以前就要办的（订酒店），定下没几天就说，d90 提前三个月说（N04-1）：都是实用的，老习俗写明，不写忌讳。改字会让已打的勾失效，只在必要时改。 */
export interface Prep { now?: string[]; d90?: string[]; far?: string[]; /** 提前两周：出远门定下到出发，中间不能一句话都没有（r07-N3） */ d14?: string[]; week: string[]; eve: string[] }
/** 先认叫法（搜「近视手术」「回老家」定的，后加的「复查」「返程」），认不出的按事项给（D-0042）。 */
const PREP: [RegExp, Prep, EventId[]?][] = [
  [/近视|激光手术/, { week: ['隐形眼镜要提前停戴，停几天问医院', '问清术前滴什么药、要带什么、那天能不能开车'], eve: ['约好人接，刚做完看不清', '身份证、医保卡、检查单放一起'] }],
  [/复查/, { week: ['问清要不要预约、要不要空腹'], eve: ['上次的病历、检查单带上', '想问医生的写在纸上'] }],
  [/返程/, { week: ['回程的票、几点走再对一遍'], eve: ['屋里看一圈：充电器、药、证件别落下', '查路况，路上吃的喝的备一点'] }],
  [/回老家|回家|回乡|回国|回娘家|返乡/, { week: ['票买好，或说好谁开车、几点走', '给家里人带什么，先买好'], eve: ['查天气和路况', '关水、关燃气，证件和充电器装好'] }],
  [/装门|安门|换门/, { week: ['问清门几号送到、师傅几点来', '锁、拉手、合页配齐了没，旧门拆下来放哪'], eve: ['门口清空，墙角和地面盖好', '新锁的钥匙当面数清'] }],
  [/安灶|装灶|改灶/, { week: ['灶具尺寸和台面开孔对一遍', '燃气改管要燃气公司来，先约好'], eve: ['灶台擦干净，锅先洗好', '想好头一顿煮什么'] }],
  [/^辞职$/, { week: ['辞职信写好：谢一句、写明哪天走，不写抱怨', '手上的活列一张：做到哪、交给谁', '年假、奖金、最后一个月工资怎么算，先看一眼合同'], eve: ['先和领导约十分钟，当面说', '自己的照片、文件先存走，公司的别带'] }],
  [/^(入职|报到|上任|到岗)/, { week: ['问清要带什么：身份证、学历证、离职证明、银行卡、照片', '第一天几点到、找谁、怎么走，先记下来'], eve: ['要带的装进包里，衣服挑好', '路上多留半小时，早点睡'] }],
  [/年后开工|复工/, { far: ['年前定好哪天放假收工、哪天回来', '停工前机器断电、料收好，要修的趁年前约师傅'], week: ['问清工人哪天到、回来几个', '机器先空转试一遍，水电也查一查', '头几天的料备好，和供货的对好哪天送'], eve: ['开工红包装好，开工饭定个地方', '群里说一声几点到、先做哪样'] }],
  [/面试/, { week: ['地点、联系人、要带的材料对一遍'], eve: ['衣服、简历备好', '路上多留半小时'] }],
  [/搬家|入宅|入伙/, { now: ['要定做的柜子、家具先量尺寸，问清多久能送到', '旧房的租约哪天到期、押金怎么退，先看一眼', '新房还差哪几样没弄完，列个单子'], far: ['约搬家公司，周末和月底要早约', '旧房退租、新房交钥匙的日子对好', '要换的家具、电器先下单，说好哪天送'], week: ['约好搬家公司，问清几点到、要不要预约电梯', '水、电、燃气过户，网络移机', '老习俗：米和水先送到新家'], eve: ['证件、钥匙、贵重东西单独一包，自己带', '第二天要用的装一箱：洗漱、充电器、换洗衣服'] }],
  [/安床/, { week: ['量一下床和门、窗、衣柜的距离，摆过去别挡路'], eve: ['把地方先腾出来，床底扫干净', '床单被套洗好晒好'] }, ['anchuang']],
  // 新车没有过户，上牌要的是买车那几样单子（N02g-2、N02g-4）
  [/[提买].{0,2}新.{0,2}车|^新车$/, { week: ['合同写清：上牌谁去办、哪天办好', '尾款怎么付、能转多少，先问银行'], eve: ['身份证、驾驶证、银行卡放一起', '保险哪天生效问清楚，没生效别开走', '看一遍新车：漆面、内饰、里程，发票和合格证点清'] }],
  [/^上牌/, { week: ['问清要带什么、要不要预约、那天上不上班', '购置税先交、交强险先买好，少一样都上不了牌'], eve: ['身份证、购车发票、合格证、购置税和交强险的单子放一起'] }],
  [CAR, { week: ['合同写清：过户、上牌谁去办，哪天办好', '尾款怎么付、能转多少，先问银行'], eve: ['身份证、驾驶证、银行卡放一起', '保险哪天生效问清楚，没生效别开走', '看一遍车况：外观、里程、随车证件'] }],
  [/订婚|定亲|文定/, { week: ['请谁来、几点到，两家对一遍', '戒指、信物取回来'], eve: ['衣服、鞋备好', '红包、喜糖分好装袋'] }],
  [/过户/, { week: ['问清要带什么、要不要预约、那天上不上班'], eve: ['证件、车的登记证和行驶证放一起'] }],
  [/过大礼|下聘|聘礼|彩礼|纳采/, { week: ['聘礼照两家商量的单子备齐', '谁送去、几点到，两家先说好' /* 看的人可能就是女方（r11f-5） */], eve: ['单子对一遍，红包、红纸装好'] }],
  [/领证/, { week: ['问清要带什么、要不要预约、那天上不上班', '看一眼证件有没有过期，拍好合照'], eve: ['证件、照片装进一个袋子', '说好几点在哪儿碰头'] }],
  [/婚礼|结婚|嫁娶/, { now: ['酒店或场地先订下来，好日子订得早', '婚庆、司仪、摄影、化妆先约好', '客人名单两家先写一份，估一下几桌'], d90: ['婚纱照拍好，礼服、西装去试', '请帖、喜糖的样子定下来', '婚假、蜜月的证件和票先办', '迎亲往哪边走、婚床怎么摆，先看一遍' /* N04f-2 */], far: ['请帖发出去，问清来几个人', '礼服试好，要改的来得及', '接亲的车、化妆、摄影再确认一遍', '外地来的客人先订好住处'], week: ['和酒店、司仪、摄影再对一遍时间和人数', '红包、喜糖分好装好'], eve: ['戒指、红包、敬茶的东西交给一个人管', '把化妆、接亲的钟点发给所有人', '手机充满电，早点睡'] }],
  [/^开业|开张/, { now: ['执照、许可证先去问清要办哪些、多久能下来', '铺面的合同、装修哪天能完，先定下来', '设备、招牌先问价，要定做的先下单'], far: ['执照、许可证办到哪一步，问清还差什么', '招牌、桌椅、设备哪天能到，和师傅对一遍', '头一批货和人手先定下来'], week: ['执照、许可证挂好，收款码试一遍', '给亲友、老客人发消息，说好几点开门'], eve: ['招牌灯、音响试一次，零钱备好', '花篮、红绸先摆到位'] }],
  [/满月酒|百日宴/, { far: ['酒店或场地先订，客人名单写一份', '要做蛋糕、拍照的先约好', '外地来的亲友先说一声，好订票'], week: ['定好桌数，告诉亲友几点到', '老习俗：备好红鸡蛋和回礼'], eve: ['宝宝的奶、尿布、换洗衣服装一包', '和家里说好：人多时少让人轮着抱'] }],
  [/签约|签合同|买房|租房/, { week: ['合同先要一份，从头看一遍，不懂的圈出来问', '钱款一天能转多少，先看一眼限额，大额的问银行'], eve: ['身份证、银行卡放一起；买房的带户口本，公司签的带公章、营业执照', '合同再看一遍：金额、付款的日子、违约怎么算', '手机充满电，转账的 App 先登进去'] }],
  [/出远门|出行|出差|旅游/, { d14: ['票、住处订好，问清能不能退改', '开车去的先做个保养，看一眼沿途的天气', '要请假、托人看家的先说好'], week: ['证件看一眼有效期，票和住处对一遍', '常用的药先备好'], eve: ['查天气和路况', '关水、关燃气，证件和充电器装好'] }, ['chuxing']],
  [/安葬|出殡|附葬/, { week: ['和墓园、殡仪馆对好时间和要带的证件', '把时间、地点、怎么去告诉亲友'], eve: ['照片、花、祭品放在一起', '安排好车，和照顾老人孩子的人', '带上水和厚一点的衣服'] }],
  [/立碑/, { far: ['碑文写好，名字、生卒年月请家里人再核一遍', '石料、刻字先和石匠定，问清哪几天歇工', '问清墓园或村里要办什么手续', '几周年立、要备什么，先问家里长辈'], week: ['和石匠、吊车对好几点到', '碑上的字最后再核一遍', '把时间、地点告诉要来的亲戚'], eve: ['香、花、供品放在一起', '看一眼天气，带上水、伞和厚衣服'] }, ['libei']],
  [/扫墓|上坟/, { week: ['和家里人说好哪天去、坐谁的车', '墓园要不要预约、能不能烧纸，先问一下'], eve: ['鲜花、水果、抹布、手套放在一起', '查天气，穿防滑的鞋'] }, ['saomu']],
  [/请客|宴/, { week: ['问清来几个人、有没有忌口', '定好位子或列好菜单，说好几点开饭'], eve: ['再给客人说一声时间、地点', '茶水、饮料、碗筷够不够，看一眼'] }, ['yanke']],
  [/疫苗|打针|接种|预防针/, { week: ['打电话问清在哪打、要不要预约', '接种本找出来'], eve: ['接种本带上', '量一下体温，发烧、不舒服就改天', '打完坐半小时再走'] }],
  [/看病|手术|体检|拔牙|产检/, { week: ['挂好号，问清要不要空腹、要带什么', '在吃的药记下来，停不停听医生的'], eve: ['病历、检查单、医保卡放在一起', '想问医生的写在纸上', '要打麻药的，约好人陪'] }, ['qiuyi']],
  [SCHOOL, { week: ['要考哪几科、几点开始，抄一份贴起来', '错题再看一遍'], eve: ['笔、橡皮、尺子、水杯装好', '闹钟定好，别熬夜'] }],
  [/考试/, { week: ['准考证、身份证找出来，看清考场在哪', '考场没去过的，先查好怎么走'], eve: ['证件、笔、水装进一个袋子', '闹钟定两个，早点睡'] }, ['kaoshi']],
  [/装修/, { far: ['量好尺寸，要做的一样一样写进报价', '地板、橱柜这类要定做的先定', '问物业：押金多少、几点能施工、垃圾放哪'], week: ['和师傅说好几点进场、钥匙交给谁', '先找到水电总闸在哪', '跟上下左右的邻居打声招呼'], eve: ['要留的家具搬开、盖好', '贵重东西先拿走'] }, ['zhuangxiu']],
];
/** 跟人家约过日子的那几样：换了一天就要再对一遍（N04h-5）。 */
export const isDated = (t: string) => /酒店|场地|司仪|摄影|请帖|亲友|亲戚|外地来的|接亲的|搬家公司|师傅|石匠|墓园|回程的票|票买好|住处|预约|约好人|约十分|先约好|哪天送|几号送|哪天能到|先送到|位子|请假|婚假|挂好号|碰头|告诉|说一声|工人哪天|几点到，两家|先和领导/.test(t);
/** 离那天还有 n 天，清单分几段：[标题, 几件, 提前多少天起]；头一段不限多早。 */
export const stagesOf = (p: Prep): [string, string[], number][] => ([
  ['现在就能办的', p.now, Infinity], ['提前三个月', p.d90, 90], [p.now ? '提前一个半月' : '要早办的', p.far, FAR_DAYS], ['提前两周', p.d14, 14], ['提前几天备好', p.week, 7], ['前一晚', p.eve, 1],
] as [string, string[] | undefined, number][]).filter((x): x is [string, string[], number] => !!x[1]?.length);
/** 眼下该办的那一段；还没到头一段的给空。 */
export const stageAt = (p: Prep, n: number) => stagesOf(p).filter(([, , at]) => n <= at).pop();
/** event：选日子里定的那件事。叫法和事项都认不出的给空。 */
/** 日历里提前几天各响一次：要备的事 7 天，立碑、婚礼、搬家这类再加 45 天（L06-A）；已经过了的不排。 */
export const aheadOf = (name: string, event: EventId | undefined, left: number): number[] => { const p = prepOf(name, event); return [p?.d90 ? 90 : 0, p?.far ? FAR_DAYS : 0, p?.d14 ? 14 : 0, p ? 7 : 0].filter((n) => n && n < left); };
const ANNI: Prep = { week: ['想出去吃的先订位子', '花或小礼物先买好'], eve: ['明天早点收工，手机里那张老照片翻出来看看'] };
const OWNER = /定做的柜子|新房还差|新房交钥匙|过户/; // 租房的用不上（p16d-2）
export const prepOf = (name: string, event?: EventId): Prep | undefined => { const p = prep0(name, event); return p && /租/.test(name) && /搬/.test(name) ? Object.fromEntries(Object.entries(p).map(([k, xs]) => [k, (xs as string[]).filter((x) => !OWNER.test(x))])) as unknown as Prep : p; };
const ANNI_OF = /(结婚|领证|婚礼|搬家|入宅|入伙|开业|开张|认识|相识|在一起|恋爱).*(周年|纪念)/, SHOP_ANNI = /搬家|入宅|入伙|开业|开张/;
const prep0 = (name: string, event?: EventId): Prep | undefined => (memoOf({ name, event }) ? undefined : ANNI_OF.test(name) ? (SHOP_ANNI.test(name) ? undefined : ANNI) /* 十一周年不用备戒指、接亲（37f-2） */ : (PREP.find(([re]) => re.test(name)) ?? PREP.find(([, , es]) => event && es?.includes(event)))?.[1]);
