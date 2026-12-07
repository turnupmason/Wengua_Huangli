/**
 * 「今日」古籍资料（ZHENGLI 11.5 T1，创始人 2026-12-06「按建议执行」「把所有古籍学到的知识全部在 App 里展示」）。
 * 只作资料：不判吉凶，不影响 yuxiaji.ts 的任何宜忌，不升规则集版本。各书说法不同时并列，每项注明书名与卷页。
 * 数据是 docs/sources/data/ 的副本（tests/today-extra.test.ts 校验逐字节一致）。白话释义见 today-explain.ts。
 */
import { Solar } from 'lunar-javascript';
import XIEJI from './data/B007-p269-305.json';
import QIN from './data/B043-qinxing.json';
import YUNQI from './data/B051-yunqi-60.json';
import DIMU from './data/B064-dimujing.json';
import QUXIAN_FANG from './data/B079-fangshen.json';
import ZHUYUE from './data/B079-zhuyue.json';
import ZHISHI_RAW from './data/B085-zhishi-720.jsonl';
import { dayFacts, riZibai } from './yuxiaji';
import { DAO_ALIAS, DAO_YI, DIMU_BAIHUA, LIUQI, QIN_YAO, SHEN, WUYUN, ZIBAI_MEANING, toJian } from './today-explain';
import type { AlmanacZiliao, ZiliaoHour, ZiliaoSection } from '../src/domain/almanacShared';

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
const TIANMEN_TABLE = X['贵登天门时_表'] as unknown as { rows: Record<string, [string, string][]> };

/** 协纪总表与推法不合的两格（B007 整理时已放大复核，存疑 p287），照录并注明。 */
const TIANMEN_DOUBT: Record<string, string> = {
  小满申将丙: '本格协纪表夕作「戌」，实为阳贵所得之时，疑误（存疑 p287）。',
  小雪寅将甲: '本格协纪表夕作「亥」，推法与甲阴图均为「子」，疑表误（存疑 p287）。',
};

type ZhishiRow = { day: string; hour: string; dao: string; dao_type: string; items: string[]; note: string };
const ZHISHI = new Map<string, ZhishiRow>();
for (const line of (ZHISHI_RAW as string).split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line) as ZhishiRow;
  ZHISHI.set(r.day + r.hour, r);
}

// ---------------------------------------------------------------- 1 年家、月家紫白

/** 年家紫白（《永宁通书》年白九宫表）：上元 1864 甲子一白、中元 1924 四绿、下元 1984 七赤，逐年逆行；以立春换年。 */
export function nianZibai(year: number): { star: string; yuan: string } {
  const n = year - 1864;
  const yuan = mod(Math.floor(n / 60), 3);
  return { star: ZIBAI[mod([0, 3, 6][yuan] - mod(n, 60), 9)], yuan: '上中下'[yuan] + '元' };
}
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


// ---------------------------------------------------------------- 3、4 时辰

const HUANG = ['青龙', '明堂', '金匮', '天德', '玉堂', '司命'];
const daoName = (s: string) => s.replace(/\(.*\)|[黄黑]道$/g, '').replace('玄', '元');
/** 乌兔经日上起时（《天元乌兔经》书页 11–14）：太阳时、太阴时；丁壬日亥时太阴为按起时法补（捷诀漏列）。 */
const WUTU: Record<string, { yang: string; yin: string }> = {
  甲: { yang: '未', yin: '丑戌' }, 己: { yang: '未', yin: '丑戌' },
  丁: { yang: '申', yin: '寅亥' }, 壬: { yang: '申', yin: '寅亥' },
  戊: { yang: '卯', yin: '午' }, 癸: { yang: '卯', yin: '午' },
  乙: { yang: '申', yin: '巳' }, 庚: { yang: '申', yin: '巳' },
  丙: { yang: '辰', yin: '丑戌' }, 辛: { yang: '辰', yin: '丑戌' },
};
const rangeOf = (i: number) => `${String(mod(2 * i - 1, 24)).padStart(2, '0')}–${String(2 * i + 1).padStart(2, '0')}点`;
const shi = (zs: string[]) => zs.map((z) => `${z}时（${rangeOf(ZHI.indexOf(z))}）`).join('、');

/**
 * 每个时辰的综合吉凶（各书说法合看，书名随条注明）：先看黄黑道（协纪：黄道吉、黑道凶；司命只白天吉），
 * 再看吉神（贵人、禄、马、建、合、贵登天门、喜神、乌兔太阳太阴）与凶神（破、害、截路、旬空、五不遇、孤寡、罡魁、十恶）。
 * 黄道（或协纪贵登天门之时）无凶神：有吉神为「大吉」，否则「吉」；有凶神为「次吉」；黑道有吉神无凶神为「平」；其余「凶」。
 * 异说（协纪不取的支克支五不遇、《选择》时支克日干五不遇）只列出，不计入。
 */
function hoursOf(gan: string, zhi: string, ganzhi: string, qi: string) {
  const g = GAN.indexOf(gan);
  const daoRow = Object.entries(X['黄道黑道'].rows).find(([k]) => k.includes(zhi))![1];
  const qiCol = X['贵登天门时_图'].cols.findIndex((c) => c.startsWith(qi));
  const jiang = X['贵登天门时_图'].cols[qiCol];
  const [dan, xi] = TIANMEN_TABLE.rows[jiang][g].map((s) => s.replace('?', ''));
  const tuKey = gan === '戊' || gan === '庚' ? '戊庚' : gan;
  const yangGui = X['贵登天门时_图'].rows[`${tuKey}阳`][qiCol];
  const yinGui = X['贵登天门时_图'].rows[`${tuKey}阴`][qiCol];
  const wubuyu = X['五不遇时'].rows['五鼠遁所得时辰(笔记者推算)'][g];
  const wubuyuZhi = X['五不遇_支克支(遁甲隐公歌注,按语不取)'].rows['克日支之时'][ZHI.indexOf(zhi)];
  const jieluXj = X['截路空亡'].rows['时'][g];
  const jieluQx = (QUXIAN_FANG as unknown as { 按日干: Record<string, string[]> }).按日干.截路空亡[g];
  const xishen = X['喜神'].rows['方/时'][g];
  const wutu = WUTU[gan];
  const hours: ZiliaoHour[] = [...ZHI].map((h, i) => {
    const name = daoName(X['黄道黑道'].cols[daoRow.indexOf(h)]);
    const z = ZHISHI.get(ganzhi + h);
    const good: string[] = [];
    const bad: string[] = [];
    const other: string[] = [];
    if (h === dan || h === xi) good.push('贵人登天门（协纪），一天里最好的时辰');
    else if (h === yangGui || h === yinGui) good.push(`${h === yangGui ? '阳' : '阴'}贵临天门（按推法；协纪表此时不取）`);
    if (xishen.endsWith(h)) good.push(`喜神时（协纪），喜神在${GUA_FANG[xishen[0]]}`);
    if (wutu.yang === h) good.push('太阳时（乌兔经），最吉');
    if (wutu.yin.includes(h)) good.push('太阴时（乌兔经），最吉');
    if (wubuyu.includes(h)) bad.push(`五不遇（协纪：时干克日干），${SHEN['五不遇'].text}`);
    if (jieluXj.includes(h) || jieluQx.includes(h)) bad.push(`截路空亡（${jieluXj.includes(h) && jieluQx.includes(h) ? '协纪、臞仙' : jieluXj.includes(h) ? '协纪；臞仙不列' : '臞仙；协纪不列'}），${SHEN['截路空亡'].text}`);
    if (wubuyuZhi.includes(h)) other.push('支克支五不遇（协纪按语不取，不计入）');
    for (const it of z?.items ?? []) {
      const n = it.replace(/[「」]/g, '');
      if (DAO_ALIAS.has(n) || n === '截路空亡') continue;
      if (n === '五不遇') other.push('五不遇（《选择》按时支克日干，与协纪算法不同，不计入）');
      else if (SHEN[n]) (SHEN[n].ji ? good : bad).push(`${n}（《选择》），${SHEN[n].text}`);
      else other.push(`${n}（《选择》）`);
    }
    if (z?.note) other.push(`《选择》原书注：${z.note}`);
    if (z && daoName(z.dao) !== name) other.push(`《选择》直时图此时作${z.dao}`);
    const siming = name === '司命' && '酉戌亥子丑'.includes(h);
    const huang = HUANG.includes(name) && !siming;
    // 协纪：贵登天门为选时第一义，「贵登天门即神藏煞没」，故不论黄黑道，有凶神为次吉，否则大吉。
    const tianmen = h === dan || h === xi;
    const verdict: ZiliaoHour['verdict'] = tianmen || huang ? (bad.length ? '次吉' : good.length ? '大吉' : '吉') : good.length && !bad.length ? '平' : '凶';
    return { zhi: h, range: rangeOf(i), dao: `${name}${HUANG.includes(name) ? '黄道' : '黑道'}`, huang, verdict, yi: DAO_YI[name], good, bad, other };
  });
  const list = (s: string) => [...s].join('、');
  const pick = (v: string[]) => hours.filter((x) => v.includes(x.verdict)).map((x) => x.zhi);
  const best = pick(['大吉']);
  const sections: ZiliaoSection[] = [
    {
      id: 'huangdao',
      title: '黄道吉时（十二时辰吉凶）',
      now: `今天最好的时辰：${best.length ? shi(best) : '无'}；也可用：${pick(['吉', '次吉']).join('、') || '无'}${pick(['吉', '次吉']).length ? '时' : ''}；宜避开：${pick(['凶']).join('、') || '无'}${pick(['凶']).length ? '时' : ''}。`,
      rows: [
        ['黄道（吉）', hours.filter((x) => x.dao.endsWith('黄道')).map((x) => `${x.zhi}（${x.dao.slice(0, 2)}）`).join('　')],
        ['黑道（凶）', hours.filter((x) => x.dao.endsWith('黑道')).map((x) => `${x.zhi}（${x.dao.slice(0, 2)}）`).join('　')],
      ],
      src: '黄黑道：《协纪辨方书》卷七「黄道黑道」（p269–272）、《臞仙肘后神枢》日家黄黑道时；各时宜忌：《选择》（古今图书集成）卷四「择时断例」；逐时神煞：同书卷三「天运星煞直时傍图」',
      note: '综合吉凶先看黄道黑道，再看各书所列吉神凶神，逐时写在下面「十二时辰逐时」。',
    },
    {
      id: 'tianmen',
      title: '贵人登天门时',
      now: dan || xi ? `今天贵人登天门在${shi([dan, xi].filter(Boolean))}。` : `协纪表今天不取（贵人临天门的时辰不在相应的白天或夜里）；按推法是${shi([yangGui, yinGui])}。`,
      rows: [
        [`协纪表（${jiang}）`, `白天：${dan || '不取'}　夜里：${xi || '不取'}`],
        ['按推法（月将加时）', `阳贵：${yangGui}时　阴贵：${yinGui}时`],
      ],
      src: '《协纪辨方书》卷七「贵登天门时」图与总表（p283–288）；推法同《选择求真》卷二、《永吉通书》卷四',
      note: `月将每过一个中气换一次。${TIANMEN_DOUBT[jiang + gan] ?? ''}`,
    },
    {
      id: 'wubuyu',
      title: '五不遇时',
      now: `今天宜避开${shi([...wubuyu])}。`,
      rows: [
        ['协纪（时干克日干，取此说）', list(wubuyu) + '时'],
        ['另一说（时支克日支，协纪不取）', list(wubuyuZhi) + '时'],
      ],
      src: '《协纪辨方书》卷七「五不遇时」（p289–290）；《选择求真》卷二亦以时干克日干为五不遇',
    },
    {
      id: 'jielu',
      title: '截路空亡',
      now: `今天走陆路出门宜避开${shi([...new Set([...jieluXj, ...jieluQx])].sort((a, b) => ZHI.indexOf(a) - ZHI.indexOf(b)))}。`,
      rows: [
        ['协纪', list(jieluXj) + '时'],
        ['臞仙', list(jieluQx) + '时'],
      ],
      src: '《协纪辨方书》卷七「截路空亡」（p294）；《臞仙肘后神枢》下卷 定时吉凶；宜忌见《选择》卷四「择时断例」',
      note: jieluXj === jieluQx ? undefined : '戊、癸日协纪多算戌、亥两时，臞仙只列子、丑，两说都列出。',
    },
  ];
  return { hours, sections };
}

// ---------------------------------------------------------------- 7 岁阳岁阴

const SUIYANG = ['阏逢', '旃蒙', '柔兆', '强圉', '著雍', '屠维', '上章', '重光', '玄黓', '昭阳'];
const SUIYIN = ['困敦', '赤奋若', '摄提格', '单阏', '执徐', '大荒落', '敦牂', '协洽', '涒滩', '作鄂', '阉茂', '大渊献'];
const SUIMING_NOTE: Record<string, string> = { 甲: '《淮南子》原文作「阏蓬」', 戊: '《淮南子》原文作「著雝」', 戌: '《淮南子》¶88 又作「掩茂」' };

// ---------------------------------------------------------------- 6 五运六气：当前之气（注家通说以大寒起初之气）

const STEP_OF_QI: Record<string, number> = { 大寒: 0, 雨水: 0, 春分: 1, 谷雨: 1, 小满: 2, 夏至: 2, 大暑: 3, 处暑: 3, 秋分: 4, 霜降: 4, 小雪: 5, 冬至: 5 };
const STEP_RANGE = ['大寒到春分', '春分到小满', '小满到大暑', '大暑到秋分', '秋分到小雪', '小雪到大寒'];
const qiOf = (s: string) => `${s}（${LIUQI[s] ?? ''}）`;

// ---------------------------------------------------------------- 汇总

type Yunqi = { ganzhi: string; dayun: { wuxing: string; taiguo_buji: string; yin: string; ji: string }; sitian: string; zaiquan: string; zhuyun: string[]; keyun: string[]; kezhu: { step: string; keqi: string; zhuqi: string; note: string }[]; source_line: number };
type ZhuyueData = { days: Record<string, string[]>; _doubtful: { day: string; month: number; read: string; note: string }[] };

export function todayZiliao(date: string): AlmanacZiliao {
  const f = dayFacts(date);
  const [y, m, d] = date.split('-').map(Number);
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const qi = lunar.getPrevQi(true).getName() as string;
  const sections: ZiliaoSection[] = [];

  // 1 紫白
  const nb = nianZibai(liChunYear(date, f.yearGanzhi));
  const yb = yueZibai(f.yearZhi, f.monthNo);
  const rb = riZibai(date);
  const star = (s: string) => `${s}（${ZIBAI_MEANING[s].ji}）`;
  sections.push({
    id: 'zibai',
    title: '年家、月家、日家紫白',
    now: `今年${star(nb.star)}、本月${star(yb)}、今天${star(rb.slice(0, 2))}当值（入中宫）。`,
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
    now: xiu ? `今天值日禽星是${xiu.name}，${QIN_YAO[xiu.yao]}。` : `今天值日${f.xiu}宿。`,
    rows: [
      ['值元', `第${'一二三四五六七'[yuan - 1]}元（这一元的甲子日值${qy.jiazi_xiu}宿）`],
      ['本元四将', Object.entries(qy.si_jiang).map(([k, v]) => `${k}日${v}`).join('、')],
      ['本日禽星', xiu ? `${xiu.name}，属${xiu.yao}禽` : f.xiu],
    ],
    src: '《禽星易见》七元四将（段 14、17）；《鳌头通书》卷九（七元甲子依次起虚、奎、毕、鬼、翼、氐、箕）、禽星造葬宜忌（七曜分宿吉凶）',
    note: '七元以 2026-10-17 甲子为第六元（值氐）推排；年禽各书起点不一，不列。',
  });

  // 3、4 时辰
  const h = hoursOf(f.gan, f.zhi, f.ganzhi, qi);
  sections.push(...h.sections);

  // 8 喜神、财神、贵神
  const g = GAN.indexOf(f.gan);
  const xi = X['喜神'].rows['方/时'][g];
  const tianyi = X['天乙贵人'] as unknown as Table;
  const yang = tianyi.rows['阳贵(昼)'][g];
  const yin = tianyi.rows['阴贵(夜)'][g];
  const DONG_CAI = ['东南', '东南', '正东', '正东', '正北', '正南', '西南', '西南', '西北', '正西'];
  const caiNow = lunar.getDayPositionCaiDesc() as string;
  sections.push({
    id: 'fangwei',
    title: '喜神、财神、贵神方位',
    now: `今天喜神在${GUA_FANG[xi[0]]}；财神在${DONG_CAI[g]}（董公）${caiNow === DONG_CAI[g] ? '' : `，今通行历书作${caiNow}`}；贵神白天在${FANG[yang]}、夜里在${FANG[yin]}。`,
    rows: [
      ['喜神', `${GUA_FANG[xi[0]]}（${xi[0]}方），最好用${xi[1]}时；协纪、董公两书相同`],
      ['财神·董公', DONG_CAI[g]],
      ['财神·今通行历书', `${caiNow}（不是古籍，是今日万年历常用说法）`],
      ['贵神·协纪', `白天（阳贵）在${yang}，${FANG[yang]}；夜里（阴贵）在${yin}，${FANG[yin]}`],
      ['贵神·曹震圭说', `白天在${yin}，${FANG[yin]}；夜里在${yang}，${FANG[yang]}（与协纪相反，协纪认为不对）`],
    ],
    src: '《协纪辨方书》卷七「喜神」（p280）、「天乙贵人」（p275）；《董公选择日要览》喜神、财神（段 181–183）',
    note: '财神方各书出入较大，并列备查。',
  });

  // 9 臞仙逐月吉凶日
  const zy = ZHUYUE as unknown as ZhuyueData;
  const grade = zy.days[f.ganzhi][f.monthNo - 1];
  const level = /和$/.test(grade) ? '上吉' : /宁$/.test(grade) ? '中吉' : '凶';
  const doubt = zy._doubtful.find((x) => x.day === f.ganzhi && x.month === f.monthNo);
  sections.push({
    id: 'zhuyue',
    title: '臞仙逐月吉凶日',
    now: `今天在这张表里是「${grade}」，属${level}${level === '凶' ? '；书里说遇到这类日子，即使有吉星也应回避' : ''}。`,
    rows: [[`${MONTH_CN[f.monthNo - 1]}月${f.ganzhi}日`, `${grade}（${level}）`]],
    src: '《臞仙肘后神枢》下卷 神机鬼藏章「逐月吉凶日」（明成化余庆书堂刊本）',
    note: `天和、地和、人和为上吉；天宁、地宁、人宁为中吉；建、破、天罡、河魁、受死、四废、墓为凶。按月建（寅月为正月）。${doubt ? `本格存疑：${doubt.note}。` : ''}`,
  });

  // 7 岁阳岁阴
  const yg = GAN.indexOf(f.yearGan);
  const yz = ZHI.indexOf(f.yearZhi);
  sections.push({
    id: 'suiming',
    title: '岁阳、岁阴（古年名）',
    now: `今年（${f.yearGanzhi}年）的古称是「${SUIYANG[yg]}${SUIYIN[yz]}」。`,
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
    now: `今年大意：${DIMU_BAIHUA[f.yearGanzhi]}`,
    rows: [['诗', toJian(dm.shi)], ['卜', toJian(dm.bu)]],
    src: '《太岁地母经》（通书所载六十甲子本）；原书繁体，这里转为简体',
    note: '旧时预卜一年农桑年景的诗，只作民俗资料。白话大意只概括字面，「白鹤」「黄龙」「空心草」等隐语说法不一，不作解释。',
  });

  // 6 五运六气（运气年与六步按注家通说以大寒为界）
  const yqGz = STEP_OF_QI[qi] === 0 && f.monthZhi === '丑' ? JIAZI[mod(JIAZI.indexOf(f.yearGanzhi) + 1, 60)] : f.yearGanzhi;
  const yq = (YUNQI.years as unknown as Yunqi[]).find((x) => x.ganzhi === yqGz)!;
  const stepNo = STEP_OF_QI[qi];
  const step = yq.kezhu[stepNo];
  const j = toJian;
  const dy = yq.dayun;
  const tai = j(dy.taiguo_buji);
  sections.push({
    id: 'yunqi',
    title: `五运六气（${yqGz}年）`,
    now: `今年${j(dy.wuxing)}运${tai}（${WUYUN[j(dy.wuxing)]}气${tai === '太过' ? '偏盛' : '偏弱'}）；上半年${qiOf(j(yq.sitian))}司天，下半年${qiOf(j(yq.zaiquan))}在泉。现在是${j(step.step)}（${STEP_RANGE[stepNo]}）：客气${qiOf(j(step.keqi))}，主气${qiOf(j(step.zhuqi))}。`,
    rows: [
      ['大运', `${j(dy.wuxing)}运${tai}（${j(dy.yin)}，${j(dy.ji)}）`],
      ['司天（管上半年）', qiOf(j(yq.sitian))],
      ['在泉（管下半年）', qiOf(j(yq.zaiquan))],
      ['主运', j(yq.zhuyun.join('、'))],
      ['客运', j(yq.keyun.join('、'))],
      ...yq.kezhu.map((k, i): [string, string] => [`${j(k.step)}（${STEP_RANGE[i]}）${i === stepNo ? '←现在' : ''}`, `客气${qiOf(j(k.keqi))}，主气${qiOf(j(k.zhuqi))}${k.note ? `；${j(k.note)}` : ''}`]),
    ],
    src: `《黄帝内经素问》天元纪、五运行、六微旨、五常政、六元正纪诸篇（六元正纪行 ${yq.source_line}；按经文推法计算，与原文逐条互校）；原书繁体，这里转为简体`,
    note: '古籍养生记载，不作医疗建议。六步从哪个节气起算经文未明，这里按注家通说以大寒为初之气开始，运气年也以大寒为界。',
  });

  return { date, sections, hours: h.hours };
}
