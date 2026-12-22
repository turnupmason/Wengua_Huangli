/**
 * 没有大事可办的日子，写一件当天做得了的小事（第十一轮 r01、r03、r04、r07、r38、r39：连着几天首页的字和昨天一样）。
 * 小事只取书里当天说宜的：《协纪辨方书》月表这一天的宜（撕页 xiao，docs/sources/data/B007-yuebiao.json），《宿曜经》当天那一曜（星期几）的宜（B056-tables.json）。
 * q 是原文，tests/round11-daytip.test.ts 逐条对回书里。这件事当天合看是凶、忌里点了名的，不说。
 * 书里一件都没有的（诸事不宜、破日多半这样），照这天建除那个字的本义说一件平常事（JIAN_SMALL）；不说别人的属相（D-0042 第三条）。
 * 只留人人做得到的：酿酒、种菜、缝补、钓鱼、上香不说；洗澡天天洗，也不当一件事说（D-0042；r10-9、L05-5、L04-3、L02-6）。
 * 只看这一天的撕页就能算，谁来算、从哪天算起都一样；轮着说，相邻两天不同句。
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
const JIA = small('整手足甲', [], ['适合剪指甲', '适合修修指甲'], '手脚的指甲长了，剪一剪磨一磨', '手脚的指甲修一修，毛刺剪掉');
const YOU = small('会亲友', ['yanke'], ['适合会会朋友', '适合走走亲戚'], '约老朋友见个面，喝杯茶聊聊', '有阵子没走动的亲戚，去看看');
const YI = small('求医疗病', ['qiuyi'], ['适合看病体检', '适合看看医生'], '拖着没看的小毛病，去看一看', '体检、洗牙一直没约的，去约上');
const XUE = small('入学', ['ruxue'], ['适合看书听课', '适合学点东西'], '想学的东西，先翻开第一页', '报了名没听的课，听上一节');
/** 《协纪辨方书》月表里，如今天天做得了的小事。 */
export const XIEJI_SMALL: Small[] = [
  SAO, JIA, YOU, YI, XUE,
  small('剃头', ['titou'], ['适合理发', '适合剪头发'], '去理发，只修修刘海也行', '头发长了没空剪的，去剪一剪'),
  small('纳财', ['shoucai'], ['适合收账报销', '适合结账对账'], '该收的钱去收，该报销的报了', '对一对这个月的账，该收的收回来'),
  small('补垣塞穴', ['zhuqiang', 'chuchong', 'nibi'], ['适合修修补补', '适合堵漏补缝'], '漏风的窗缝、墙上的洞，补一补', '门窗漏风漏水的地方，堵一堵'),
  small('修饰垣墙', ['nibi'], ['适合收拾墙面', '适合擦墙补墙'], '墙上脏了、掉皮的地方，擦擦补补', '墙上旧挂钩、旧胶印，清一清'),
];
/** 撕页带上的《协纪》原词（server/almanac.ts，逐日基线里有，不减）；后面几样如今不是人人做得到，页面上不说。 */
export const XIAO = new Set([...XIEJI_SMALL.map((x) => x.q), '沐浴', '裁衣', '栽种', '取鱼', '酝酿', '经络', '祭祀']);
const HUA = ['适合浇花养草', '适合打理花草'], HUA_S = ['给绿植浇浇水，黄叶剪掉', '给花草剪剪枝，添点新土'];
/** 《宿曜经》七曜就是星期（0＝星期日）。诸事不宜、月忌、杨公忌、破日那天不用它。原文照书里用字。 */
export const YAO_SMALL: Small[][] = [
  [small('見大人', [], ['适合看看长辈', '适合陪陪爸妈'], '去看看长辈，陪着吃顿饭', '给爸妈打个电话，多聊几句')],
  [small('造家具', ['zaochuang'], ['适合修修家具', '适合拧紧桌椅'], '桌椅晃的，把螺丝拧一拧', '柜门抽屉不顺手的，修一修'), small('買賣財物', [], ['适合买日用品', '适合逛街添置'], '家里缺的日用品，列个单子买齐', '用不着的好东西，挂出去卖掉')],
  [small('種蒔', ['zaizhong', 'zaihua'], HUA, ...HUA_S), { ...YI, q: '療病' }],
  [small('學工巧伎能', ['xueyi'], ['适合学门手艺', '适合练练手艺'], '照着视频学个小手艺，试着做', '学了一半的手艺，再练一练'), { ...JIA, q: '割甲' }],
  [small('求善知識', [], ['适合请教别人', '适合问问内行'], '想不明白的事，找懂行的人问', '请教一位前辈，比自己琢磨快'), small('布施', [], ['适合捐旧衣物', '适合做件好事'], '穿不着的衣服，洗干净捐出去', '顺手帮人一个忙，心里也舒坦')],
  [{ ...YOU, q: '結交友會朋流' }, small('著新衣', [], ['适合穿新衣服', '适合收拾打扮'], '新买的衣服拿出来穿，精神点', '换身清爽衣服，把自己收拾好')],
  [small('修園圃', ['zaizhong', 'zaihua'], HUA, ...HUA_S), small('內倉庫', [], ['适合理储物柜', '适合收纳囤货'], '储物柜理一理，囤的东西放好', '换季的衣服被子，收进柜子')],
];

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

/** 建除十二个字的本义（plain.ts JIANCHU_SAY：除＝除旧、收＝收进来、闭＝关上……），说成人人做得到的平常事；十二天一轮，交节前后同一个字连着两天，用另一句。 */
const JIAN_SMALL: Record<string, [t: string[], s: string[]]> = {
  建: [['适合开个头', '适合列个计划'], ['想做的事，先写下第一步', '给这阵子列个单子，先做头一件']],
  除: [['适合扔旧东西', '适合清理手机'], ['用不着的旧东西，理出来扔掉', '手机里没用的照片，删一删']],
  满: [['适合补齐家用', '适合添日用品'], ['纸巾、洗衣液快没了的，买齐', '冰箱、米桶看一眼，缺的补上']],
  平: [['适合理顺手头事', '适合收拾桌面'], ['手头的事排个先后，一件件做', '桌面理干净，做事也顺手']],
  定: [['适合定个计划', '适合记好日程'], ['拖着没定的小事，先定下来', '下个月要做的事，先记进日历']],
  执: [['适合收个尾', '适合补完欠的事'], ['做了一半的事，把它做完', '答应别人的小事，给办了']],
  破: [['适合扔坏东西', '适合清过期的'], ['坏了用不了的，扔出去', '过期的药和吃的，清一清']],
  危: [['适合早点休息', '适合换洗床单'], ['别赶，忙完手头的早点睡', '床单被套换一换，睡得舒服点']],
  成: [['适合做完一件事', '适合交掉手头活'], ['就差一点的事，一口气做完', '该交的东西检查一遍，交掉']],
  收: [['适合收拾屋子', '适合记记账'], ['衣柜理一理，过季的收起来', '这个月花了多少，记一记']],
  开: [['适合出去走走', '适合晒晒太阳'], ['饭后出去走一圈，透透气', '中午出去晒晒太阳，动一动']],
  闭: [['适合早点回家', '适合在家歇着'], ['早点回家，做顿热的吃', '不加班，晚上好好歇一歇']],
};
/** 书里没有小事可说的，照建除那个字说一件平常事。 */
export function plainTip(d: string, jianchu: string): DayTip {
  const [t, s] = JIAN_SMALL[jianchu] ?? JIAN_SMALL.平;
  return { d, t: at(t, dayNo(d)), s: at(s, dayNo(d)) };
}

/** 换月的十二个节：交节前的时辰按上个月算，理发这类白天常常挑不出时辰，不拿它当这天能做的小事。 */
const JIE = /^(立|惊蛰|清明|芒种|小暑|白露|寒露|大雪|小寒)/;
/** 这天能做的一件小事。 */
export function dayTip(leaf: Pick<AlmanacLeafData, 'date' | 'ji' | 'tiers' | 'xiao'> & { jianchu?: string; jieqi?: string }): DayTip {
  const n = dayNo(leaf.date);
  const ok = (x: Small) => !x.ids.some((id) => /凶/.test(leaf.tiers?.[id] ?? '') || leaf.ji.includes(LABEL.get(id)!));
  const xieji = (xs: Small[]) => xs.filter((x) => leaf.xiao?.includes(x.q) && ok(x) && !(x.q === '剃头' && JIE.test(leaf.jieqi ?? ''))).map((x) => ({ ...x, book: '协纪辨方书' }));
  const bad = leaf.ji.some((x) => /诸事不宜|月忌|杨公忌|月破/.test(x));
  const pool = [...xieji(XIEJI_SMALL), ...(bad ? [] : at(YAO_SMALL, n + 4).filter(ok).map((x) => ({ ...x, book: '宿曜经' })))];
  const x = pool.length ? at(pool, n) : undefined;
  return x ? { d: leaf.date, t: at(x.t, n), s: at(x.s, n), book: x.book, q: x.q, ...(x.ids[0] ? { k: showLabel(LABEL.get(x.ids[0])!) } : {}) } : plainTip(leaf.date, leaf.jianchu ?? '');
}
