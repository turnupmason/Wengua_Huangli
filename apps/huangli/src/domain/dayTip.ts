/**
 * 没有大事可办的日子，写一件当天做得了的小事（第十一轮 r01、r03、r04、r07、r38、r39：连着几天首页的字和昨天一样）。
 * 小事只取书里当天说宜的：《协纪辨方书》月表这一天的宜（撕页 xiao，docs/sources/data/B007-yuebiao.json），《宿曜经》当天那一曜（星期几）的宜（B056-tables.json）。
 * q 是原文，tests/round11-daytip.test.ts 逐条对回书里。这件事当天合看是凶、忌里点了名的，不说。
 * 书里一件都没有的（诸事不宜、破日多半这样），写当天别的实在信息：几点办事好、冲哪个属相。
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
  /** 出处：书名、原文；写钟点、属相的没有。 */
  book?: string; q?: string;
  /** 和「选日子」里哪件事是一回事（显示名）：按我家再看一遍用。 */
  k?: string;
}
/** ids：和哪几件事相干，有一件合看是凶就不说。t、s 轮着用。 */
export interface Small { q: string; ids: EventId[]; t: string[]; s: string[] }
const small = (q: string, ids: EventId[], t: string[], ...s: string[]): Small => ({ q, ids, t, s });

const SAO = small('扫舍宇', [], ['适合打扫归置', '适合清旧东西'], '扫扫地，用不着的旧东西扔掉', '把柜子抽屉理一遍，该扔的扔', '拖拖地、擦擦窗，屋里清爽点');
const JIA = small('整手足甲', [], ['适合剪指甲', '适合修修指甲'], '手脚的指甲长了，剪一剪磨一磨', '给自己和孩子剪剪指甲');
const XI = small('沐浴', ['muyu'], ['适合洗头泡澡', '适合好好洗澡'], '洗个头、泡个热水澡，舒服一下', '好好洗个澡，头发也仔细洗洗');
const YOU = small('会亲友', ['yanke'], ['适合会会朋友', '适合走走亲戚'], '约老朋友见个面，喝杯茶聊聊', '有阵子没走动的亲戚，去看看');
const YI = small('求医疗病', ['qiuyi'], ['适合看病体检', '适合看看医生'], '拖着没看的小毛病，去看一看', '体检、洗牙一直没约的，去约上');
const XUE = small('入学', ['ruxue'], ['适合看书听课', '适合学点东西'], '想学的东西，先翻开第一页', '报了名没听的课，听上一节');
/** 《协纪辨方书》月表里，如今天天做得了的小事。 */
export const XIEJI_SMALL: Small[] = [
  SAO, JIA, XI, YOU, YI, XUE,
  small('剃头', ['titou'], ['适合理发', '适合剪头发'], '去理发，只修修刘海也行', '头发长了没空剪的，去剪一剪'),
  small('纳财', ['shoucai'], ['适合收账报销', '适合结账对账'], '该收的钱去收，该报销的报了', '对一对这个月的账，该收的收回来'),
  small('裁衣', ['caiyi'], ['适合补衣改衣', '适合缝缝补补'], '掉了的扣子、开了的线，缝上', '裤脚长了、腰身大了的，拿去改'),
  small('栽种', ['zaizhong'], ['适合种花种菜', '适合换盆栽苗'], '空着的花盆，种点葱蒜或薄荷', '给绿植换个大点的盆，添点土'),
  small('补垣塞穴', ['zhuqiang', 'chuchong', 'nibi'], ['适合修修补补', '适合堵漏补缝'], '漏风的窗缝、墙上的洞，补一补', '门窗漏风漏水的地方，堵一堵'),
  small('修饰垣墙', ['nibi'], ['适合收拾墙面', '适合擦墙补墙'], '墙上脏了、掉皮的地方，擦擦补补', '墙上旧挂钩、旧胶印，清一清'),
  small('取鱼', ['diaoyu'], ['适合去钓鱼', '适合水边坐坐'], '带上鱼竿，去水边坐一下午', '好久没钓鱼的，去甩两竿'),
  small('酝酿', ['zaojiu'], ['适合泡酒酿酒', '适合酿点米酒'], '泡一罐果酒，过阵子正好喝', '买点糯米酒曲，酿一小坛米酒'),
  small('经络', ['anji'], ['适合织织毛线', '适合织条围巾'], '毛线钩针拿出来，织上几行', '织了一半的围巾，接着织完'),
];
/** 不少人家里不拜，别的都没有才说它。 */
export const JISI = small('祭祀', ['jisi'], ['适合上香祭拜', '适合敬敬祖先'], '给祖先上炷香，摆点水果清茶', '家里供着神位的，添香换水');
/** 撕页带上的《协纪》原词（server/almanac.ts）。 */
export const XIAO = new Set([...XIEJI_SMALL, JISI].map((x) => x.q));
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
const dayNo = (d: string) => Date.parse(`${d}T00:00:00Z`) / 864e5;
/** 逢双的日子为真：相邻两天换一种说法用。 */
export const evenDay = (d: string) => dayNo(d) % 2 === 0;
const at = <T,>(xs: T[], n: number) => xs[((n % xs.length) + xs.length) % xs.length];

/** 相连的两个时辰并成一段，只留钟点：「好时辰：巳时（9–11 点，上午）、…」→「9–11、15–17 点」。和今日页一样全列（第十一轮 r27-6）；只给坐车、开车出远门挑的那几个不算平常办事的钟点。 */
export const spanOf = (hours = ''): string | undefined => {
  const span = [...hours.split('（坐车、开车出远门')[0].matchAll(/时（(\d+–\d+) ?点/g)].map((m) => m[1].split('–').map(Number)).sort((a, b) => a[0] - b[0])
    .reduce<number[][]>((out, x) => (out.at(-1)?.[1] === x[0] ? [...out.slice(0, -1), [out.at(-1)![0], x[1]]] : [...out, x]), []);
  return span.length ? `${span.map((x) => x.join('–')).join('、')} 点` : undefined;
};

/** 书里没有小事可说的：几点办事好、冲哪个属相，隔天换着说；没有钟点的只说属相。chong：冲的干支；span：spanOf 的钟点，全说。 */
export function plainTip(d: string, chong: string, span?: string): DayTip {
  const h = evenDay(d) ? undefined : span;
  const shu = '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(chong[1])];
  return h ? { d, t: `办事挑 ${h}`, s: `有事要办的，放在 ${h}之间` } : { d, t: `属${shu}的悠着点`, s: `上班、平常出门照常，属${shu}的慢半拍` };
}

/** 这天能做的一件小事。hours：todayShare 的好时辰那句，有就给。 */
export function dayTip(leaf: Pick<AlmanacLeafData, 'date' | 'ji' | 'tiers' | 'xiao'> & { chongGanzhi?: string }, hours?: string): DayTip {
  const n = dayNo(leaf.date);
  const ok = (x: Small) => !x.ids.some((id) => /凶/.test(leaf.tiers?.[id] ?? '') || leaf.ji.includes(LABEL.get(id)!));
  const xieji = (xs: Small[]) => xs.filter((x) => leaf.xiao?.includes(x.q) && ok(x)).map((x) => ({ ...x, book: '协纪辨方书' }));
  const bad = leaf.ji.some((x) => /诸事不宜|月忌|杨公忌|月破/.test(x));
  const pool = [...xieji(XIEJI_SMALL), ...(bad ? [] : at(YAO_SMALL, n + 4).filter(ok).map((x) => ({ ...x, book: '宿曜经' })))];
  const x = at(pool.length ? pool : xieji([JISI]), n);
  return x ? { d: leaf.date, t: at(x.t, n), s: at(x.s, n), book: x.book, q: x.q, ...(x.ids[0] ? { k: showLabel(LABEL.get(x.ids[0])!) } : {}) } : plainTip(leaf.date, leaf.chongGanzhi ?? '', spanOf(hours));
}
