/**
 * 推算「迎亲方位」（2026-12-15）：按新娘属相与婚期，列《诹吉便览》宝镜图的上下轿（车）方向、安床坐帐方、拜堂忌踏的天狗头尾，
 * 以及当天太白所在方（迎婚忌）。只列书上的说法，不进选日子判定。
 * 依据（详见 docs/sources/tools/yingqin.md）：《诹吉便览》docs/sources/data/B066-baojing.txt:702–786（宝镜图 PDF 161R–162R），
 * 存疑 BJ-21（「尅子」归头归尾）、BJ-22（天狗口四季顺行）照 B066-baojing.txt:741–742；太白另见《协纪辨方书》卷三十五
 * （docs/knowledge/zeri/B007/35-卷三十五-附录.md:58–60），两说见 chuxing.ts。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { ZHI } from './ganzhi';
import { XISHEN, taibai, type Fang } from './chuxing';

/** 新娘生年支归四组：寅卯辰、巳午未、申酉戌、亥子丑。 */
const groupOf = (zhi: string) => Math.floor(((ZHI.indexOf(zhi) - 2 + 12) % 12) / 3);
export const GROUPS = ['寅卯辰', '巳午未', '申酉戌', '亥子丑'];
/** 上下轿车方（B066-baojing.txt:769–775）：面向；「宜背本命」。 */
const JIAO: Fang[] = ['正西', '正北', '正东', '正南'];
/** 安床坐帐方（B066-baojing.txt:777–782）：[房间, 坐, 向]。 */
const CHUANG: [string, string, string][] = [
  ['堂房西间、南房东间', '丙', '壬'],
  ['东房北间、西房南间', '庚', '甲'],
  ['堂房西间、南房东间', '壬', '丙'],
  ['东房北间、西房南间', '甲', '庚'],
];
/** 天狗七处（B066-baojing.txt:706–741）：春夏秋冬所在地支。头尾忌踏。 */
export const TIANGOU: [string, string, string][] = [
  ['头', '酉午卯子', '书上说踩了对公婆不好'],
  ['尾', '卯子酉午', '书上说踩了对丈夫不好'],
  ['口', '寅巳申亥', ''],
  ['腹', '午卯子酉', '书上说当年就有孩子'],
  ['背', '子酉午卯', '书上说三年有孩子'],
  ['前足', '戌未辰丑', '书上说六年有孩子'],
  ['后足', '辰丑戌未', '书上说九年有孩子'],
];
/** 地支 → 八方。 */
export const ZHI_FANG: Record<string, Fang> = { 子: '正北', 丑: '东北', 寅: '东北', 卯: '正东', 辰: '东南', 巳: '东南', 午: '正南', 未: '西南', 申: '西南', 酉: '正西', 戌: '西北', 亥: '西北' };

export interface Yingqin {
  zhi: string;
  group: string;
  jiao: Fang;
  chuang: { rooms: string; zuo: string; xiang: string };
  season: '春' | '夏' | '秋' | '冬';
  tiangou: { part: string; zhi: string; note: string }[];
  /** 婚期农历日、太白（a：协纪、诹吉；b：星历考原） */
  lunarText: string;
  taibai: ReturnType<typeof taibai>;
  xishen: Fang;
  dayGz: string;
}

const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊'];
export function yingqin(brideZhi: string, date: string): Yingqin {
  if (!ZHI.includes(brideZhi) || brideZhi.length !== 1) throw new Error(`属相不对：${brideZhi}`);
  const [y, m, d] = date.split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const g = groupOf(brideZhi);
  const s = Math.floor(((ZHI.indexOf(lunar.getMonthZhi()) - 2 + 12) % 12) / 3); // 按节气分四季，立春起春
  const [rooms, zuo, xiang] = CHUANG[g];
  const lm: number = lunar.getMonth();
  const dayGz: string = lunar.getDayInGanZhi();
  return {
    zhi: brideZhi, group: GROUPS[g], jiao: JIAO[g], chuang: { rooms, zuo, xiang },
    season: (['春', '夏', '秋', '冬'] as const)[s],
    tiangou: TIANGOU.map(([part, z, note]) => ({ part, zhi: z[s], note })),
    lunarText: `${lm < 0 ? '闰' : ''}${MON[Math.abs(lm) - 1]}月${lunar.getDayInChinese()}`,
    taibai: taibai(lunar.getDay()),
    xishen: XISHEN[dayGz[0]],
    dayGz,
  };
}
