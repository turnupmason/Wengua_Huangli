/**
 * 推算「小六壬」（2026-12-15）：农历月、日、时辰掐指数六宫，落在哪一宫，并列两部书的断语。
 * - 《玉匣记》杂占篇「李淳风六壬时课」：推法、例题、六宫象、五行神、所主数、断曰。docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:74–88；
 *   断曰全文照维基文库本 sources/text/yuxiaji.wikisource-r2637999.wiki:3825–3862（与整理本段 2021–2040 同；刻本下卷未扫）。
 * - 《鳌头通书》「六壬时诀」（书页 584–585）：docs/knowledge/zeri/B013/part6-时家与年月日神煞.md:207–218，data B013-v7-shijia.json `xiaoliuren`（断语为录入时的概括）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。占卜类，只列书上的说法，不进择日（择日里小六壬空亡只提醒，见 server/yuxiaji.ts d28Tips）。
 */
import { Solar } from 'lunar-javascript';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';

export interface Gong {
  name: string;
  /** 《玉匣记》宫象，如「身不动时」 */
  xiang: string;
  /** 五行与神，两书同 */
  shen: string;
  /** 《玉匣记》「凡谋事主」几数；空亡印「一、五、七」与大安、小吉重，另一读法作三、六、九 */
  shu: string;
  shuAlt?: string;
  /** 《玉匣记》断曰（八句）。形近错字已改：速喜「立」→主、「田定」→田宅，赤口「赤日」→赤口、「访咒诅」→防咒诅（据《鳌头》） */
  yxj: string;
  /** 《鳌头通书》断语（概括） */
  aotou: string;
  /** 白话一句（据两书断语归纳，不加书外的话） */
  plain: string;
}

export const GONGS: Gong[] = [
  { name: '大安', xiang: '身不动时', shen: '木，青龙', shu: '一、五、七', yxj: '大安事事昌，求谋在神方，失物去不远，宅舍保安康，行人身未动，病者主无妨，将军回田野，仔细与推详。', aotou: '人不动；万事昌，求财坤方，失物不远，宅舍安康，行人未动，病者无殃。', plain: '诸事平安顺当；丢的东西没走远；等的人还没动身；家宅安稳。' },
  { name: '留连', xiang: '卒未妆时', shen: '水，玄武', shu: '二、八、十', yxj: '留连事难成，求谋日示明，官事只宜缓，去者未回程，失物南方见，急讨方称心，更须防口舌，人口且平平。', aotou: '卒未归；事难成，官事宜缓，去者未回，失物巽上寻，防口舌。', plain: '事情要拖一拖，急不得；出门的人还没回；少说两句，免得口角。' },
  { name: '速喜', xiang: '人便至时', shen: '火，朱雀', shu: '三、六、九', yxj: '速喜喜来临，求财向南行，失物申未午，逢人路上寻，官事有福德，病者无祸侵，田宅六畜吉，行人有信音。', aotou: '人便至；喜来，求财离方，失物坤午未，官司有福，病无祸，田宅六畜吉，行人有信。', plain: '喜事很快就来；求财往南；等的人有音信。' },
  { name: '赤口', xiang: '官事凶时', shen: '金，白虎', shu: '四、七、十', yxj: '赤口主口舌，官非切要防，失物急去寻，行人有惊慌，鸡犬多作怪，病者出西方，更须防咒诅，恐怕染瘟癀。', aotou: '官事凶；口舌官灾，失物急寻，行人有惊，鸡犬怪，病出坤方，防咒诅瘟疫。', plain: '这一宫要防口舌是非，说话和气些；丢了东西赶快去找。' },
  { name: '小吉', xiang: '人来喜时', shen: '木，六合', shu: '一、五、七', yxj: '小吉最吉昌，路上好商量，阴人来报喜，失物在坤方，行人立便至，交关甚是强，凡事皆和合，病者祷上苍。', aotou: '人来喜；最吉，阴人报喜，失物坤方，行人即至，交易顺，凡事和合。', plain: '六宫里最吉的一宫：有女眷来报喜；丢的东西往西南找；等的人马上到；买卖顺当。' },
  { name: '空亡', xiang: '信音稀时', shen: '土，勾陈', shu: '一、五、七', shuAlt: '三、六、九', yxj: '空亡事不长，阴人小乖张，求财无利益，行人有灾殃，失物寻不见，官事有刑场，病人逢暗鬼，禳解保安康。', aotou: '音信稀；事不长，阴人乖张，求财无信，行人有灾，失物在土，官事损，病逢暗鬼，解愿保安。', plain: '这一宫事情难长久，求财不容易，音信少；书上说祈福禳解，可保平安。' },
];

export interface Xlr {
  month: number;
  leap: boolean;
  day: number;
  zhi: string;
  /** 月、日、时三步各落哪一宫（下标） */
  steps: [number, number, number];
  gong: Gong;
}

/** 正月起大安，月上起日（本月宫作初一），日上起时（本日宫作子时）。 */
export function xiaoliuren(month: number, day: number, zhi: string, leap = false): Xlr {
  const h = ZHI.indexOf(zhi);
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 30 && h >= 0)) throw new Error(`月日时不对：${month}月${day}日${zhi}时`);
  const m = (month - 1) % 6;
  const d = (m + day - 1) % 6;
  const t = (d + h) % 6;
  return { month, leap, day, zhi, steps: [m, d, t], gong: GONGS[t] };
}

/** 公历日期、时刻 → 农历月日与时辰。23 点后仍按当天的农历日、时辰算子时（与全站同一口径）；闰月按本月数。 */
export function lunarOf(date: string, time: string) {
  const [y, mo, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const l = Solar.fromYmdHms(y, mo, d, hh, mm, 0).getLunar();
  const month = l.getMonth() as number;
  return { month: Math.abs(month), leap: month < 0, day: l.getDay() as number, zhi: l.getTimeZhi() as string };
}

// 第八轮 P13（k23-T7）：和全站农历同一叫法（lunar-javascript 的冬月、腊月；繁体界面由 fanti.ts 换回十一月、十二月）
export const MON_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
export const dayCn = (d: number) => (d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${'一二三四五六七八九'[d - 21]}` : '三十');

/** 掐算三步的白话。 */
export function stepsSay(x: Xlr): string[] {
  const [m, d, t] = x.steps.map((i) => GONGS[i].name);
  return [
    `第一步，月上起：正月从「大安」起，顺着大安、留连、速喜、赤口、小吉、空亡数，数到${x.leap ? '闰' : ''}${MON_CN[x.month - 1]}月是「${m}」${x.leap ? '（闰月按本月数）' : ''}。`,
    `第二步，日上起：把「${m}」当初一，接着往下数，数到${dayCn(x.day)}是「${d}」。`,
    `第三步，时上起：把「${d}」当子时，接着往下数，数到${x.zhi}时是「${t}」。`,
  ];
}
