/**
 * 「今日」古籍资料（ZHENGLI 11.5 T1，创始人 2026-12-06「按建议执行」「把所有古籍学到的知识全部在 App 里展示」）。
 * 只作资料：不判吉凶，不影响 yuxiaji.ts 的任何宜忌，不升规则集版本。各书说法不同时并列，每项注明书名与卷页。
 * 数据是 docs/sources/data/ 的副本（tests/today-extra.test.ts 校验逐字节一致）。白话释义见 today-explain.ts。
 */
import { LunarUtil, Solar } from 'lunar-javascript';
import XIEJI from './data/B007-p269-305.json';
import QIN from './data/B043-qinxing.json';
import YUNQI from './data/B051-yunqi-60.json';
import DIMU from './data/B064-dimujing.json';
import ZHUYUE from './data/B079-zhuyue.json';
import TAISHEN from './data/B050-taishen.json';
import { dayFacts, nianZibai, riZibai } from './yuxiaji';
import { DIMU_BAIHUA, LIUQI, QIN_YAO, WUYUN, ZIBAI_MEANING, dimuText, toJian } from './today-explain';
import { shichenOf } from './shichen';
import { duizhaoOf } from './duizhao';
import { stepFang } from '../src/domain/chuxing';
import type { AlmanacZiliao, EventId, ZiliaoHour, ZiliaoSection } from '../src/domain/almanacShared';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const ZIBAI = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
const mod = (a: number, n: number) => ((a % n) + n) % n;
const FANG: Record<string, string> = { 子: '正北', 丑: '东北', 寅: '东北', 卯: '正东', 辰: '东南', 巳: '东南', 午: '正南', 未: '西南', 申: '西南', 酉: '正西', 戌: '西北', 亥: '西北' };
const GUA_FANG: Record<string, string> = { 艮: '东北', 乾: '西北', 坤: '西南', 离: '正南', 巽: '东南' };
const MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const dayNo = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400_000;

type Table = { cols: string[]; rows: Record<string, string[]> };
const X = XIEJI as unknown as Record<string, Table & Record<string, unknown>>;

// ---------------------------------------------------------------- 1 年家、月家紫白

export { nianZibai };
/** 月家紫白（同书月白表）：子午卯酉年正月八白、辰戌丑未年五黄、寅申巳亥年二黑，逐月逆行；以交节换月。 */
export function yueZibai(yearZhi: string, monthNo: number): string {
  const base = '子午卯酉'.includes(yearZhi) ? 7 : '辰戌丑未'.includes(yearZhi) ? 4 : 1;
  return ZIBAI[mod(base - (monthNo - 1), 9)];
}
/** 立春年的公历年号（立春前属上一年）。 */
const liChunYear = (date: string, yearGanzhi: string) => {
  const y = Number(date.slice(0, 4));
  return mod(y - 4, 60) === JIAZI.indexOf(yearGanzhi) ? y : y - 1;
};

// ---------------------------------------------------------------- 2 七元禽星

/** 七元：每六十日一元，七元四百二十日一周；2026-10-17 甲子为第六元（甲子值氐），据《鳌头通书》卷九实算（候选 B013-9-01）。 */
export function qiYuan(date: string): number {
  return mod(Math.floor((dayNo(date) - dayNo('2026-10-17')) / 60) + 5, 7) + 1;
}


/** 出处只留书名卷篇：去掉页码、段号、行号和过程说明。 */
const plainSrc = (t?: string) =>
  t
    ?.replace(/[（(][^（）()]*(?:p\d|¶|段\s?\d|行\s?\d|互校|推法计算)[^（）()]*[）)]/g, '')
    .replace(/；?原书繁体，这里转为简体/g, '')
    .replace(/[^。；]*存疑[^。；]*[。；]?/g, '')
    .replace(/[；，\s]+$/, '');

// ---------------------------------------------------------------- 10 胎神占方（D-0019 第 13 条：只作提醒，不影响任何宜忌、等级）

type TaishenDay = { zhan: string; fang: string; printed?: string; an?: string };
/** 逐日胎神占方，如「占门碓，外东南」（《剋择讲义注解》六十甲子日胎神占方，数据见 B050-taishen.json）。 */
export const taishenOf = (ganzhi: string) => {
  const t = (TAISHEN.day as Record<string, TaishenDay>)[ganzhi];
  return `${t.zhan}，${t.fang}`;
};
/** 胎神所占之处的白话（第三轮 H-06，n2：「厨灶栖」没写白话）：先认两字词，再认单字。 */
const TS_WORD: [string, string][] = [
  ['仓库', '仓库'], ['房床', '卧房的床'], ['碓磨', '石碓石磨'], ['鸡栖', '鸡窝'], ['大门', '大门'], ['身床', '孕妇睡的床'],
  ['门', '门口'], ['床', '床'], ['厨', '厨房'], ['灶', '灶台'], ['炉', '炉子'], ['厕', '厕所'], ['碓', '石碓（舂米的石臼）'], ['磨', '石磨'],
  ['户', '门户'], ['窗', '窗'], ['堂', '厅堂'], ['房', '卧房'], ['仓', '仓房'], ['栖', '鸡窝'],
];
export function taishenPlace(zhan: string): string {
  const out: string[] = [];
  for (let s = zhan.replace(/^占/, ''); s; ) {
    const w = TS_WORD.find(([k]) => s.startsWith(k));
    if (!w) { out.push(s[0]); s = s.slice(1); continue; }
    if (!out.includes(w[1])) out.push(w[1]);
    s = s.slice(w[0].length);
  }
  return out.join('、');
}
/** 「外东南」→「屋外东南方」，「房内北」→「屋里北边」。 */
const taishenFang = (fang: string) => fang.replace(/^外(.+)$/, '屋外$1方').replace(/^房内(.+)$/, '屋里$1边');
/** 逐月胎神按农历月，不问节气；闰月按本月。 */
const taishenMonth = (lunarMonth: number) => (TAISHEN.month as Record<string, string>)[MONTH_CN[Math.abs(lunarMonth) - 1]];

// ---------------------------------------------------------------- 7 岁阳岁阴

const SUIYANG = ['阏逢', '旃蒙', '柔兆', '强圉', '著雍', '屠维', '上章', '重光', '玄黓', '昭阳'];
const SUIYIN = ['困敦', '赤奋若', '摄提格', '单阏', '执徐', '大荒落', '敦牂', '协洽', '涒滩', '作鄂', '阉茂', '大渊献'];
const SUIMING_NOTE: Record<string, string> = { 甲: '《淮南子》原文作「阏蓬」', 戊: '《淮南子》原文作「著雝」', 戌: '《淮南子》¶88 又作「掩茂」' };

// ---------------------------------------------------------------- 6 五运六气：当前之气（注家通说以大寒起初之气）

const STEP_OF_QI: Record<string, number> = { 大寒: 0, 雨水: 0, 春分: 1, 谷雨: 1, 小满: 2, 夏至: 2, 大暑: 3, 处暑: 3, 秋分: 4, 霜降: 4, 小雪: 5, 冬至: 5 };
const STEP_RANGE = ['大寒到春分', '春分到小满', '小满到大暑', '大暑到秋分', '秋分到小雪', '小雪到大寒'];
const qiOf = (s: string) => `${s}（${LIUQI[s] ?? ''}）`;

// ---------------------------------------------------------------- 11 节俗（第三轮 H-05：只写民俗，不判吉凶；节日、节气当天才有）

/** 键是 lunar-javascript 的节日名或节气名。各地习俗不一，只写通行的说法。 */
export const JIESU: Record<string, string> = {
  春节: '农历新年，拜年、贴春联（粤港叫「挥春」）、派红包（利是）。',
  人日: '正月初七「人日」，旧说是人的生日，有吃七样菜做的「七宝羹」的习俗。',
  元宵节: '正月十五，赏花灯、猜灯谜、吃元宵（汤圆）。南洋叫「十五暝」，有未婚女子抛柑求姻缘的习俗。',
  // 第四轮 H-26（n5）：初五、初九也写
  隔开日: '正月初五俗称「破五」，北方吃饺子；粤闽、南洋多在这天迎财神、开市。',
  天日: '正月初九玉皇诞，福建、台湾、南洋的福建人「拜天公」，多在初八夜到初九子时摆供祭拜，是正月里最隆重的一拜。',
  龙头节: '二月初二「龙抬头」，北方有理发、吃春饼的习俗，说是讨个好彩头。',
  寒食节: '旧俗这天不生火、吃冷食，后来多和清明合在一起过。',
  端午节: '吃粽子、挂艾草菖蒲，南方有扒龙舟。',
  七夕节: '牛郎织女相会的日子，旧俗女子拜七姐、乞巧。',
  中元节: '祭祖的日子；民间又叫盂兰节，有烧衣、施孤的习俗，多不办喜事。',
  中秋节: '赏月、吃月饼，一家团圆。',
  重阳节: '登高、敬老；岭南有这天前后拜山扫墓的习俗。',
  寒衣节: '十月初一，旧俗给先人烧寒衣。',
  腊八节: '喝腊八粥。',
  祭灶日: '旧俗送灶君上天，叫「小年」；北方多在腊月廿三，南方多在廿四。',
  除夕: '一年最后一晚，吃团年饭、守岁、给小辈压岁钱。',
  立春: '北方叫「打春」，有吃春饼、咬萝卜「咬春」的习俗。',
  惊蛰: '粤港旧俗「打小人」，这天前后最盛；北方有吃梨的习俗。',
  清明: '扫墓祭祖、踏青。',
  // 第五轮 H-40：冬至祭祖
  // fix16 A16（w8）：12/25 日期行写了「圣诞节」，节俗也说一句（只写民俗，不判吉凶）
  圣诞节: '西方节日，华人多是聚餐、交换礼物，不涉黄历宜忌。',
  冬至: '粤港叫「做冬」，一家人早点回家吃团圆饭、拜祖先，有「冬大过年」的说法；北方多吃饺子，江南吃汤圆。',
};
/** 这天的节俗：节日、节气各取有说法的，如「冬至：粤港叫「做冬」……」；没有就空。 */
export function jiesuOf(date: string): [string, string][] {
  const [y, m, d] = date.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const names: string[] = [...l.getFestivals(), ...l.getOtherFestivals(), l.getJieQi(), ...Solar.fromYmd(y, m, d).getFestivals().filter((n: string) => n === '圣诞节')];
  const out: [string, string][] = [...new Set(names)].filter((n) => JIESU[n]).map((n) => [({ 龙头节: '龙抬头', 隔开日: '破五', 天日: '拜天公' } as Record<string, string>)[n] ?? n, JIESU[n]]);
  // fix16 A16（k8）：腊月廿三北方小年（lunar-javascript 只在廿四标「祭灶日」）
  if (l.getMonth() === 12 && l.getDay() === 23) out.push(['北方小年', '北方旧俗腊月廿三祭灶、送灶君上天，叫「小年」；南方多在廿四。']);
  // 第五轮 H-38：正月初三赤狗日（选日子喜事里已有提醒，今日页也说）
  if (l.getMonth() === 1 && l.getDay() === 3) out.push(['赤狗日', '正月初三俗称「赤狗日」，台湾、闽南习俗这天不出门拜年访客、不办喜事。']);
  return out;
}

// ---------------------------------------------------------------- 汇总

type Yunqi = { ganzhi: string; dayun: { wuxing: string; taiguo_buji: string; yin: string; ji: string }; sitian: string; zaiquan: string; zhuyun: string[]; keyun: string[]; kezhu: { step: string; keqi: string; zhuqi: string; note: string }[]; source_line: number };
type ZhuyueData = { days: Record<string, string[]>; _doubtful: { day: string; month: number; read: string; note: string }[] };

export function todayZiliao(date: string, tzShift = 0): AlmanacZiliao {
  const f = dayFacts(date);
  const [y, m, d] = date.split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const qi = lunar.getPrevQi(true).getName() as string;
  const sections: ZiliaoSection[] = [];

  // 1 紫白
  const nb = nianZibai(liChunYear(date, f.yearGanzhi));
  const yb = yueZibai(f.yearZhi, f.monthNo);
  const rb = riZibai(date);
  // 第一层只说一句白话（第二轮试用 n1、u1：星名、术语看不懂），星名与含义在「看依据」里
  const zbNow = (() => {
    const by: Record<string, string[]> = { 吉: [], 平: [], 凶: [] };
    for (const [who, s] of [['这一年', nb.star], ['这个月', yb], ['这天', rb.slice(0, 2)]]) by[ZIBAI_MEANING[s].ji].push(who);
    const say: Record<string, string> = { 吉: '轮到吉星', 平: '轮到平常的星', 凶: '轮到凶星' };
    return ['吉', '平', '凶'].filter((k) => by[k].length).map((k) => `${by[k].join('、')}${say[k]}`).join('，') + (by.凶.length ? '；修房、动方位时多留意。' : '。');
  })();
  sections.push({
    id: 'zibai',
    title: '年家、月家、日家紫白',
    now: zbNow,
    rows: [
      ['年家', `${nb.star}入中（${nb.yuan}${f.yearGanzhi}年）：${ZIBAI_MEANING[nb.star].text}`],
      ['月家', `${yb}入中（${f.monthZhi}月）：${ZIBAI_MEANING[yb].text}`],
      ['日家', `${rb}：${ZIBAI_MEANING[rb.slice(0, 2)].text}`],
    ],
    src: '年家：《永宁通书》天集「年白九宫」（p43–44）；月家：同书「月白」表；《选择求真》卷七、《永吉通书》卷四「三元紫白」同法；日家：《选择求真》卷七；吉凶：《协纪辨方书》卷八（紫白为吉，三白尤吉）；各星性情：《天元乌兔经》流年九星断诀',
    note: '年以立春、月以交节为界。',
  });

  // 2 七元禽星
  const yuan = qiYuan(date);
  const qy = QIN.qiyuan[yuan - 1];
  const xiu = QIN.xiu28.find((x) => x.xiu === f.xiu);
  sections.push({
    id: 'qinxing',
    title: '七元禽星',
    now: xiu ? `${xiu.name}值日，${QIN_YAO[xiu.yao].replace(/^.禽：/, '')}${'虚斗室女箕房角张鬼觜胃壁'['子丑寅卯辰巳午未申酉戌亥'.indexOf(f.zhi)] === f.xiu ? `；但${f.zhi}日逢${f.xiu}宿是伏断日，《禽星易见》说诸事不宜` : ''}。` : `${f.xiu}宿值日。`,
    rows: [
      ['值元', `第${'一二三四五六七'[yuan - 1]}元（这一元的甲子日值${qy.jiazi_xiu}宿）`],
      ['本元四将', Object.entries(qy.si_jiang).map(([k, v]) => `${k}日${v}`).join('、')],
      ['本日禽星', xiu ? `${xiu.name}，属${xiu.yao}禽` : f.xiu],
    ],
    src: '《禽星易见》七元四将（段 14、17）；《鳌头通书》卷九（七元甲子依次起虚、奎、毕、鬼、翼、氐、箕）、禽星造葬宜忌（七曜分宿吉凶）',
    note: '',
  });

  // 3、4 时辰
  const h = shichenOf(date, undefined, undefined, undefined, tzShift); // 第五轮 O-03：时辰按当地钟点比交节
  sections.push(...h.sections);

  // 8 喜神、财神、贵神
  const g = GAN.indexOf(f.gan);
  const xi = X['喜神'].rows['方/时'][g];
  const tianyi = X['天乙贵人'] as unknown as Table;
  const yang = tianyi.rows['阳贵(昼)'][g];
  const yin = tianyi.rows['阴贵(夜)'][g];
  const DONG_CAI = ['东南', '东南', '正东', '正东', '正北', '正南', '西南', '西南', '西北', '正西'];
  const caiNow = lunar.getDayPositionCaiDesc() as string;
  const step = stepFang(date);
  sections.push({
    id: 'fangwei',
    title: '喜神、财神、贵神方位',
    // 财神只给一个方位（第二轮试用 u1、n5）：以今通行历书为主，和市面黄历一致；董公之说列作另一说
    now: `喜神${GUA_FANG[xi[0]]}，财神${caiNow}，贵神白天${FANG[yang]}、夜里${FANG[yin]}。`,
    rows: [
      ['喜神', `${GUA_FANG[xi[0]]}（${xi[0]}方），最好用${xi[1]}时；《协纪》《董公》两书相同`],
      ['财神', `${caiNow}（现在的黄历多用这个说法）`],
      ['财神·另一说', `${DONG_CAI[g]}（《董公选择日要览》）`],
      ['贵神·协纪', `白天（阳贵）在${yang}，${FANG[yang]}；夜里（阴贵）在${yin}，${FANG[yin]}`],
      ['贵神·曹震圭说', `白天在${yin}，${FANG[yin]}；夜里在${yang}，${FANG[yang]}（与协纪相反，协纪认为不对）`],
    ],
    src: '《协纪辨方书》卷七「喜神」（p280）、「天乙贵人」（p275）；《董公选择日要览》喜神、财神（段 181–183）',
    note: '',
    ...(step ? { step } : {}),
  });

  // 9 臞仙逐月吉凶日
  const zy = ZHUYUE as unknown as ZhuyueData;
  const grade = zy.days[f.ganzhi][f.monthNo - 1];
  const level = /和$/.test(grade) ? '上吉' : /宁$/.test(grade) ? '中吉' : '凶';
  // 第九轮 v15-B7：表里一格只写一个名，十月申日、冬月卯日受死与天罡同位，把受死也说出来（受死：正戌二辰三亥四巳……）
  const alsoShousi = level === '凶' && grade !== '受死' && '戌辰亥巳子午丑未寅申卯酉'[f.monthNo - 1] === f.zhi;
  sections.push({
    id: 'zhuyue',
    title: '臞仙逐月吉凶日',
    now: `「${grade}」日${alsoShousi ? '（同一天也是「受死」日）' : ''}，${level}${level === '凶' ? '，宜回避' : ''}。`,
    rows: [[`${MONTH_CN[f.monthNo - 1]}月${f.ganzhi}日`, `${grade}（${level}）`]],
    src: '《臞仙肘后神枢》下卷 神机鬼藏章「逐月吉凶日」',
  });

  // 10 胎神占方
  const ts = (TAISHEN.day as Record<string, TaishenDay>)[f.ganzhi];
  const tsMonth = taishenMonth(lunar.getMonth());
  sections.push({
    id: 'taishen',
    title: '胎神占方',
    // 一句白话：日胎神、月胎神都在主行里（第三轮 H-06：月胎神藏在「看依据」里；n2：没有孕妇的不用管）
    // 第五轮 H-49：月胎神按农历月（同一个节气月里前后会不同），主行就说明
    now: `这天在${taishenPlace(ts.zhan)}一带、${taishenFang(ts.fang)}；农历这个月在${taishenPlace(tsMonth)}。家里没有孕妇不用管。`,
    rows: [
      [`${f.ganzhi}日`, taishenOf(f.ganzhi)],
      [`农历${MONTH_CN[Math.abs(lunar.getMonth()) - 1]}月`, tsMonth],
    ],
    src: '《剋择讲义注解》六十甲子日胎神占方、十二个月胎神占方；所占之处与《选择》卷四、《永吉通书》卷九的逐日胎神干支两表相合',
    // 创始人 2026-12-13：只写校读后的结论（ts.zhan，如「房床栖」）；「原书这天印作……」只留在典籍（第十三轮回归 k 全站-2）
    note: '逐月的按农历月算，不看节气。',
  });

  // 11 纳音（第三轮 H-05）：年、月、日干支的纳音，只作资料
  const NY = LunarUtil.NAYIN as Record<string, string>;
  sections.push({
    id: 'nayin',
    title: '纳音',
    now: `「${f.ganzhi}」日，纳音「${NY[f.ganzhi]}」，五行属${NY[f.ganzhi].slice(-1)}。`,
    rows: [
      [`${f.yearGanzhi}年`, NY[f.yearGanzhi]],
      [`${f.monthGanzhi}月`, NY[f.monthGanzhi]],
      [`${f.ganzhi}日`, NY[f.ganzhi]],
    ],
    src: '《协纪辨方书》卷二「纳音」（六十甲子纳音）',
  });

  // 11 之二 宝义制专伐（1.32.0，D-0028 Q64）：日干与日支五行的生克，只作资料，不进判定
  const WXI = (c: string) => Math.floor('甲乙丙丁戊己庚辛壬癸'.indexOf(c) / 2);
  const ZWX: Record<string, number> = { 寅: 0, 卯: 0, 巳: 1, 午: 1, 辰: 2, 戌: 2, 丑: 2, 未: 2, 申: 3, 酉: 3, 亥: 4, 子: 4 };
  const [gw, zw] = [WXI(f.gan), ZWX[f.zhi]];
  const fa = gw === zw ? '专' : (gw + 1) % 5 === zw ? '宝' : (zw + 1) % 5 === gw ? '义' : (gw + 2) % 5 === zw ? '制' : '伐';
  const FA_SAY: Record<string, string> = { 宝: '天干生地支，叫「宝日」（又叫义日），古书说吉', 义: '地支生天干，叫「义日」（又叫宝日），古书说吉', 专: '天干地支五行相同，叫「专日」（又叫和日），古书说平', 制: '天干克地支，叫「制日」，古书说小有不利', 伐: '地支克天干，叫「伐日」（又叫困日），古书说不利' };
  sections.push({
    id: 'baoyi',
    title: '宝、义、制、专、伐',
    now: `「${f.ganzhi}」日${FA_SAY[fa]}。`,
    rows: [[`${f.ganzhi}日`, `${f.gan}属${'木火土金水'[gw]}，${f.zhi}属${'木火土金水'[zw]}：${fa}日`], ['各书叫法', '《淮南子·天文训》作保、义、专、制、困；《奇门遁甲统宗》作宝、和、义、制、伏；宝日、义日两名各书互换']],
    src: '《淮南子·天文训》；《奇门遁甲统宗》卷二「宝和义制伏」；《永宁通书》；《造命宗镜集》说古人最忌伐日',
    note: '',
  });

  // 12 吉神宜趋、凶神宜忌（第三轮 H-05）：照录《协纪》月表这一天的神煞名，不另判吉凶
  const xj = duizhaoOf(date, undefined, f).books.find((b) => b.id === 'xieji')!;
  sections.push({
    id: 'shensha',
    title: '吉神宜趋、凶神宜忌',
    now: xj.xiongshen.length ? (xj.jishen.length ? `值日的吉神 ${xj.jishen.length} 位、凶神 ${xj.xiongshen.length} 位。` : `这天值日的只有凶神，${xj.xiongshen.length} 位。`) : `这天值日的都是吉神，没有凶神。`,
    rows: [...(xj.jishen.length ? [['吉神宜趋', xj.jishen.join('、')]] : []), ...(xj.xiongshen.length ? [['凶神宜忌', xj.xiongshen.join('、')]] : [])] as [string, string][], // 通读 A32：上面一句已说「没有凶神」，表里不再列「无」
    src: '《协纪辨方书》月表（卷二十至三十一）逐日「吉神宜趋」「凶神宜忌」',
  });

  // 13 节俗：节日、节气当天才有
  const js = jiesuOf(date);
  if (js.length) sections.push({ id: 'jiesu', title: '节俗', now: js.map(([n, t]) => `${n}：${t}`).join(''), rows: js, src: '民间习俗，各地不一' });

  // 7 岁阳岁阴
  const yg = GAN.indexOf(f.yearGan);
  const yz = ZHI.indexOf(f.yearZhi);
  sections.push({
    id: 'suiming',
    title: '岁阳、岁阴（古年名）',
    now: `「${f.yearGanzhi}」年，古称「${SUIYANG[yg]}${SUIYIN[yz]}」。`,
    rows: [
      ['岁阳（配天干）', `${SUIYANG[yg]}＝${f.yearGan}${SUIMING_NOTE[f.yearGan] ? `；${SUIMING_NOTE[f.yearGan]}` : ''}`],
      ['岁阴（配地支）', `${SUIYIN[yz]}＝${f.yearZhi}${SUIMING_NOTE[f.yearZhi] ? `；${SUIMING_NOTE[f.yearZhi]}` : ''}`],
    ],
    src: '《淮南子·天文训》岁阴十二名、岁阳十名（¶38–¶49、¶80–¶91）；岁阳配年干、岁阴配年支为今通行用法，写法从《尔雅》',
  });

  // 5 地母经
  const dm = (DIMU.years as { gz: string; shi: string; bu: string }[]).find((x) => x.gz === f.yearGanzhi)!;
  sections.push({
    id: 'dimu',
    title: `地母经（${f.yearGanzhi}年）`,
    now: DIMU_BAIHUA[f.yearGanzhi],
    rows: [['诗', dimuText(dm.shi)], ['卜', dimuText(dm.bu)]],
    src: '《太岁地母经》（通书所载六十甲子本）；原书繁体，这里转为简体',
    note: undefined,
  });

  // 6 五运六气（运气年与六步按注家通说以大寒为界）
  const yqGz = STEP_OF_QI[qi] === 0 && f.monthZhi === '丑' ? JIAZI[mod(JIAZI.indexOf(f.yearGanzhi) + 1, 60)] : f.yearGanzhi;
  const yq = (YUNQI.years as unknown as Yunqi[]).find((x) => x.ganzhi === yqGz)!;
  const stepNo = STEP_OF_QI[qi];
  const j = toJian;
  const dy = yq.dayun;
  const tai = j(dy.taiguo_buji);
  sections.push({
    id: 'yunqi',
    title: `五运六气（${yqGz}年）`,
    // 第一层只说一句白话（第二轮试用 n1、u1：「太羽流衍之纪」「君位臣」看不懂），术语表在「看依据」里
    // 上下半年与全年底子分开说，不写成「寒气偏重；上半年偏热」两句打架（第三轮 H-02，u1）
    now: (() => {
      const [all, up, down] = [WUYUN[j(dy.wuxing)], LIUQI[j(yq.sitian)], LIUQI[j(yq.zaiquan)]];
      // 第四轮 H-27（u1）：「偏热」和「寒气偏多」放一句仍看不懂到底冷不冷——说清是古书推算、冷热会交替、实际看天气预报
      const base = tai === '太过' ? `全年还夹着偏多的${all}气` : `全年${all}气不足`;
      return `按古书推算：上半年偏${up}，下半年偏${down}；${base}${tai === '太过' && all !== up && all !== down ? `，所以不是一直${up}，冷热干湿会交替` : ''}。实际冷不冷看当地天气预报。`;
    })(),
    rows: [
      ['大运', `${j(dy.wuxing)}运${tai}（${j(dy.yin)}，${j(dy.ji)}）`],
      ['司天（管上半年）', qiOf(j(yq.sitian))],
      ['在泉（管下半年）', qiOf(j(yq.zaiquan))],
      ['主运', j(yq.zhuyun.join('、'))],
      ['客运', j(yq.keyun.join('、'))],
      ...yq.kezhu.map((k, i): [string, string] => [`${j(k.step)}（${STEP_RANGE[i]}）${i === stepNo ? '←现在' : ''}`, `客气${qiOf(j(k.keqi))}，主气${qiOf(j(k.zhuqi))}${k.note ? `；${j(k.note)}` : ''}`]),
    ],
    src: `《黄帝内经·素问》天元纪、五运行、六微旨、五常政、六元正纪诸篇（六元正纪行 ${yq.source_line}；按经文推法计算，与原文逐条互校）；原书繁体，这里转为简体`,
    note: '古籍养生记载，不作医疗建议。',
  });

  return { date, sections: sections.map((x) => ({ ...x, src: plainSrc(x.src) ?? '', note: plainSrc(x.note) || undefined })), hours: h.hours };
}

// ---------------------------------------------------------------- 选了要办的事：按这件事重算时辰（server/shichen.ts，诸书合看）

/** 某日办某事的十二时辰（与「选日子」时辰盘同一个结论）。 */
export function eventHours(date: string, event: EventId): { hours: ZiliaoHour[]; note: string } {
  const { hours, note } = shichenOf(date, event);
  return { hours, note };
}
