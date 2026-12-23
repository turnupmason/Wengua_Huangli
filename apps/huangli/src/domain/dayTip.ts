/**
 * 没有大事可办的日子，写一件当天做得了的小事（第十一轮 r01、r03、r04、r07、r38、r39：连着几天首页的字和昨天一样）。
 * 小事只取书里当天说宜的：《协纪辨方书》月表这一天的宜（撕页 xiao，docs/sources/data/B007-yuebiao.json），《宿曜经》当天那一曜（星期几）的宜（B056-tables.json）。
 * q 是原文，tests/round11-daytip.test.ts 逐条对回书里。这件事当天合看是凶、忌里点了名的，不说。
 * 书里一件都没有的（诸事不宜、破日多半这样），照这天建除那个字的本义说一件平常事（JIAN_SMALL）；不说别人的属相（D-0042 第三条）。
 * 只留人人做得到的：酿酒、种菜、缝补、钓鱼、上香不说；洗澡天天洗，也不当一件事说（D-0042；r10-9、L05-5、L04-3、L02-6）。
 * 只看这一天的撕页就能算，谁来算、从哪天算起都一样。每件小事两周只排一天（SLOT），同一句隔二十天以上：谁也不会两天剪一回指甲（30 天验收第二次，八位都说到）。
 * 看病不当小事说：早上六点出门的人头一句看见「看病」，心里不舒服（N08-6）；宜栏照列。
 */
import { EVENT_LIST, showLabel, type AlmanacLeafData, type EventId } from './almanacShared';

export interface DayTip {
  /** 哪一天。 */
  d: string;
  /** 短题：「适合打扫归置」。 */
  t: string;
  /** 一句大白话，10–22 字，不带句号。 */
  s: string;
  /** 出处：书名、原文；照建除说的没有。 */
  book?: string; q?: string;
  /** 和「选日子」里哪件事是一回事（显示名）：按我家再看一遍用。 */
  k?: string;
}
/** ids：和哪几件事相干，有一件合看是凶就不说。t、s 轮着用。 */
export interface Small { q: string; ids: EventId[]; t: string[]; s: string[] }
const small = (q: string, ids: EventId[], t: string[], ...s: string[]): Small => ({ q, ids, t, s });

const SAO = small('扫舍宇', [], ['适合打扫归置', '适合清旧东西'], '扫扫地，用不着的旧东西扔掉', '把柜子抽屉理一遍，该扔的扔', '拖拖地、擦擦窗，屋里清爽点');
const JIA = small('整手足甲', ['titou'] /* 理发不宜的日子也不说剪指甲：宿曜页把这两样放在一起说（N11-2） */, ['适合剪指甲', '适合修修指甲'], '手脚的指甲长了，剪一剪磨一磨', '手脚的指甲修一修，毛刺剪掉');
const YOU = small('会亲友', ['yanke'], ['适合会会朋友', '适合走走亲戚'], '约老朋友见个面，喝杯茶聊聊', '有阵子没走动的亲戚，去看看');
const XUE = small('入学', ['ruxue'], ['适合看书听课', '适合学点东西'], '想学的东西，先翻开第一页', '报了名没听的课，听上一节');
const TI = small('剃头', ['titou'], ['适合理发', '适合剪头发'], '去理发，只修修刘海也行', '头发长了没空剪的，去剪一剪');
const CAI = small('纳财', ['shoucai'], ['适合收账报销', '适合结账对账'], '该收的钱去收，该报销的报了', '对一对这个月的账，该收的收回来');
const BU = small('补垣塞穴', ['zhuqiang', 'chuchong', 'nibi'], ['适合修修补补', '适合堵漏补缝'], '漏风的窗缝、墙上的洞，补一补', '门窗漏风漏水的地方，堵一堵');
const QIANG = small('修饰垣墙', ['nibi'], ['适合收拾墙面', '适合擦墙补墙'], '墙上脏了、掉皮的地方，擦擦补补', '墙上旧挂钩、旧胶印，清一清');
/** 《协纪辨方书》月表里，如今天天做得了的小事。 */
export const XIEJI_SMALL: Small[] = [SAO, JIA, YOU, XUE, TI, CAI, BU, QIANG];
/** 撕页带上的《协纪》原词（server/almanac.ts，逐日基线里有，不减）；后面几样如今不是人人做得到，页面上不说。 */
export const XIAO = new Set([...XIEJI_SMALL.map((x) => x.q), '沐浴', '裁衣', '栽种', '取鱼', '酝酿', '经络', '祭祀', '求医疗病']);
const JIAN_REN = small('見大人', [], ['适合看看长辈', '适合陪陪爸妈'], '去看看长辈，陪着吃顿饭', '给爸妈打个电话，多聊几句');
const JIA_JU = small('造家具', ['zaochuang'], ['适合修修家具', '适合拧紧桌椅'], '桌椅晃的，把螺丝拧一拧', '柜门抽屉不顺手的，修一修');
const MAI = small('買賣財物', [], ['适合买日用品', '适合逛街添置'], '家里缺的日用品，列个单子买齐', '用不着的好东西，挂出去卖掉');
const HUA = small('種蒔', ['zaizhong', 'zaihua'], ['适合浇花养草', '适合打理花草'], '给绿植浇浇水，黄叶剪掉', '给花草剪剪枝，添点新土');
const YI_NENG = small('學工巧伎能', ['xueyi'], ['适合学门手艺', '适合练练手艺'], '照着视频学个小手艺，试着做', '学了一半的手艺，再练一练');
const QING_JIAO = small('求善知識', [], ['适合请教别人', '适合问问内行'], '想不明白的事，找懂行的人问', '请教一位前辈，比自己琢磨快');
const SHI = small('布施', [], ['适合捐旧衣物', '适合做件好事'], '穿不着的衣服，洗干净捐出去', '顺手帮人一个忙，心里也舒坦');
const XIN_YI = small('著新衣', [], ['适合穿新衣服', '适合收拾打扮'], '新买的衣服拿出来穿，精神点', '换身清爽衣服，把自己收拾好');
const CANG = small('內倉庫', [], ['适合理储物柜', '适合收纳囤货'], '储物柜理一理，囤的东西放好', '换季的衣服被子，收进柜子');
/**
 * 两周十四天各排哪件，从星期日数起：xie 要《协纪》当天说宜才说，yao 是《宿曜经》这个星期几的宜（诸事不宜、月忌、杨公忌、破日那天不用它）。原文照书里用字。
 * 一件事只占一天，所以两周内不会说第二回；都轮不上的照建除说。
 */
export const SLOT: { xie?: Small[]; yao?: Small }[] = [
  { yao: JIAN_REN }, { yao: JIA_JU }, { yao: HUA }, { yao: YI_NENG }, { yao: QING_JIAO }, { xie: [YOU], yao: { ...YOU, q: '結交友會朋流' } }, { yao: CANG },
  { xie: [SAO, XUE] }, { yao: MAI }, { xie: [BU, QIANG] }, { xie: [JIA], yao: { ...JIA, q: '割甲' } }, { yao: SHI }, { yao: XIN_YI }, { xie: [TI, CAI] },
];
export const YAO_SMALL: Small[] = SLOT.flatMap((x) => x.yao ?? []);

const LABEL = new Map(EVENT_LIST.map((e) => [e.id, e.label]));
/** 从 1970 年起第几天：一天一天轮着说用。 */
export const dayNo = (d: string) => Date.parse(`${d}T00:00:00Z`) / 864e5;
/** 逢双的日子为真：相邻两天换一种说法用。 */
export const evenDay = (d: string) => dayNo(d) % 2 === 0;
const at = <T,>(xs: T[], n: number) => xs[((n % xs.length) + xs.length) % xs.length];

/** 相连的两个时辰并成一段，只留钟点：「好时辰：巳时（9–11 点，上午）、…」→「9–11、15–17 点」。和今日页一样全列（第十一轮 r27-6）；只给坐车、开车出远门挑的那几个不算平常办事的钟点。 */
export const spanOf = (hours = ''): string | undefined => {
  const span = [...hours.split('（坐车、开车出远门')[0].matchAll(/时（(\d+–\d+) ?点/g)].map((m) => m[1].split('–').map(Number)).sort((a, b) => a[0] - b[0])
    .reduce<number[][]>((out, x) => (out.at(-1)?.[1] === x[0] ? [...out.slice(0, -1), [out.at(-1)![0], x[1]]] : [...out, x]), []);
  return span.length ? `${span.map((x) => x.join('–')).join('、')} 点` : undefined;
};

/** 建除十二个字的本义（plain.ts JIANCHU_SAY：除＝除旧、收＝收进来、闭＝关上……），说成人人做得到的平常事；十二天一轮，每个字四句。 */
const JIAN_SMALL: Record<string, [t: string[], s: string[]]> = {
  建: [['适合开个头', '适合列个计划', '适合起个头', '适合定个小目标'], ['想做的事，先写下第一步', '给这阵子列个单子，先做头一件', '拖着没开头的事，今天先动手', '定个小目标，这周就能做到的']],
  除: [['适合扔旧东西', '适合清理手机', '适合清清冰箱', '适合理理钥匙包'], ['用不着的旧东西，理出来扔掉', '手机里没用的照片，删一删', '冰箱里放久了的，清出去', '包里的旧票据、废纸，掏一掏']],
  满: [['适合补齐家用', '适合添日用品', '适合备点常用药', '适合给手机充话费'], ['纸巾、洗衣液快没了的，买齐', '冰箱、米桶看一眼，缺的补上', '创可贴、退烧药，看看过没过期', '水电、话费快没了的，先充上']],
  平: [['适合理顺手头事', '适合收拾桌面', '适合回回消息', '适合擦擦桌椅'], ['手头的事排个先后，一件件做', '桌面理干净，做事也顺手', '欠着没回的消息，一条条回了', '桌椅、门把手擦一擦，看着清爽']],
  定: [['适合定个计划', '适合记好日程', '适合约好时间', '适合订票订座'], ['拖着没定的小事，先定下来', '下个月要做的事，先记进日历', '要见的人，先把时间约好', '下回出门的票、吃饭的座，先订好']],
  执: [['适合收个尾', '适合补完欠的事', '适合还东西', '适合修修坏掉的'], ['做了一半的事，把它做完', '答应别人的小事，给办了', '借来的书、伞，记得还回去', '灯泡、水龙头有不好使的，修一修']],
  破: [['适合扔坏东西', '适合清过期的', '适合退掉不用的', '适合拆拆旧包装'], ['坏了用不了的，扔出去', '过期的药和吃的，清一清', '不用的会员、订阅，去退掉', '攒着的快递盒，拆平了扔掉']],
  危: [['适合早点休息', '适合换洗床单', '适合慢慢来', '适合泡脚松松劲'], ['别赶，忙完手头的早点睡', '床单被套换一换，睡得舒服点', '事情一件件来，少熬夜', '晚上泡个脚，早点躺下']],
  成: [['适合做完一件事', '适合交掉手头活', '适合把话说开', '适合交差收工'], ['就差一点的事，一口气做完', '该交的东西检查一遍，交掉', '有误会的，找个空把话说开', '答应今天给的，今天就给到']],
  收: [['适合收拾屋子', '适合记记账', '适合收衣叠被', '适合存点钱'], ['衣柜理一理，过季的收起来', '这个月花了多少，记一记', '晾着的衣服收进来，叠一叠', '零钱归拢归拢，存起来一点']],
  开: [['适合出去走走', '适合晒晒太阳', '适合走走新路', '适合开窗透气'], ['饭后出去走一圈，透透气', '中午出去晒晒太阳，动一动', '换条没走过的路，散散步', '开窗通通风，屋里换换气']],
  闭: [['适合早点回家', '适合在家歇着', '适合关灯早睡', '适合看本书'], ['早点回家，做顿热的吃', '不加班，晚上好好歇一歇', '手机放远点，早点关灯睡', '泡杯热茶，安静看几页书']],
};
/** 书里没有小事可说的，照建除那个字说一件平常事。 */
export function plainTip(d: string, jianchu: string): DayTip {
  const [t, s] = JIAN_SMALL[jianchu] ?? JIAN_SMALL.平, n = dayNo(d), i = n % 2 + 2 * (Math.floor(n / 12) % 2); // 同一个字隔 1、11、12、13 天再来，都换一句
  return { d, t: at(t, i), s: at(s, i) };
}

/** 换月的十二个节：交节前的时辰按上个月算，理发这类白天常常挑不出时辰，不拿它当这天能做的小事。 */
const JIE = /^(立|惊蛰|清明|芒种|小暑|白露|寒露|大雪|小寒)/;
/** 这天能做的一件小事。 */
export function dayTip(leaf: Pick<AlmanacLeafData, 'date' | 'ji' | 'tiers' | 'xiao'> & { jianchu?: string; jieqi?: string }): DayTip {
  const n = dayNo(leaf.date) + 4, turn = Math.floor(n / 14); // 加 4：1970-01-01 是星期四
  const ok = (x: Small) => !x.ids.some((id) => /凶/.test(leaf.tiers?.[id] ?? '') || leaf.ji.includes(LABEL.get(id)!));
  const bad = leaf.ji.some((x) => /诸事不宜|月忌|杨公忌|月破/.test(x));
  const slot = at(SLOT, n);
  const xie = slot.xie?.find((x) => leaf.xiao?.includes(x.q) && ok(x) && !(x === TI && JIE.test(leaf.jieqi ?? '')));
  const x = xie ? { ...xie, book: '协纪辨方书' } : slot.yao && !bad && ok(slot.yao) ? { ...slot.yao, book: '宿曜经' } : undefined;
  return x ? { d: leaf.date, t: at(x.t, turn), s: at(x.s, turn), book: x.book, q: x.q, ...(x.ids[0] ? { k: showLabel(LABEL.get(x.ids[0])!) } : {}) } : plainTip(leaf.date, leaf.jianchu ?? '');
}
