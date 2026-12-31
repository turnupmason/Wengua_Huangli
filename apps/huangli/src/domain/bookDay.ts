/**
 * 「各书怎么说」：把典籍的机读表（docs/sources/data）变成某一天、某一年的逐书答案，供典籍频道的工具用。
 * 日：《董公选择日要览》《诹吉便览》（节气月 × 建除／日干支）、《宿曜经》（农历月日推月宿）、
 *     《禽星易见》（值日禽＝二十八宿值日；七元以最近甲子日的值日宿定）、《备急千金要方》（人神所在，只作文化资料）。
 * 年：《太岁地母经》《素问》运气，按公历年里正月初一（与立春同一干支年）起的那个干支年。
 * 表格由调用方读入后按文件名传入（tables['B015-dong-yueri.json'] 等）。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';

/** 诹吉宜事的白话与常办的几样（古书论日、典籍书页共用）。 */
export const YI_PLAIN: Record<string, string> = { 嫁娶: '结婚', 入宅: '入住新房', 移徙: '搬家', 出行: '出远门', 开市: '开业', 交易: '买卖', 立券交易: '签合同', 动土: '动土', 修造: '修房子', 安床: '安床', 会亲友: '走亲访友', 祭祀: '祭祀', 祈福: '祈福', 求医疗病: '看病', 沐浴: '沐浴', 裁衣: '做新衣', 纳财: '收账进财', 栽种: '种植', 扫舍宇: '大扫除' };
export const YI_COMMON = ['嫁娶', '入宅', '移徙', '出行', '开市', '交易', '立券交易', '动土', '修造', '安床', '会亲友', '祭祀', '祈福', '求医疗病', '沐浴', '裁衣', '纳财', '栽种', '扫舍宇'];
import { JIAZI, jiaziIndex, zi } from './ganzhi';
// 地母经白话、五运六气的一句话与「今日」页同一份（server/today-explain.ts 是纯数据，不含服务器代码）
import { DIMU_BAIHUA, LIUQI, WUYUN, dimuNote, dimuText } from '../../server/today-explain';

/** fold：吓人的旧说默认收起，text 里「：」前是收起时露出的一句（fix16 E-16）。 */
export interface BookLine { label: string; text: string; fold?: true }
/** plain：一句白话（第三轮试用 n1 n4 y1：照抄原文，没有白话也没有结论）。 */
export interface BookEntry { book: string; title: string; plain: string; lines: BookLine[] }
// 表格是外部 JSON，结构见各文件头的说明。
export type BookTables = Record<string, any>;

/** 相对 docs/ 的路径；键名取文件名。 */
export const BOOK_DAY_TABLES = [
  'sources/data/B015-dong-yueri.json',
  'sources/data/B066-zhuji.json',
  'sources/data/B056-27xiu.json',
  'sources/data/B056-yuexiu.json',
  'sources/data/B043-qinxing.json',
  'sources/data/B043-shensha.json',
  'sources/data/B052-renshen.json',
];
export const BOOK_YEAR_TABLES = ['sources/data/B064-dimujing.json', 'sources/data/B051-yunqi-60.json'];

// 繁→简：只收《宿曜经》《千金方》《素问》运气表输出栏位里出现的字（《地母经》诗文繁体照录，不转）。
const PAIRS =
  '嚴严飾饰雜杂藥药銀银銅铜剛刚諸诸寶宝觀观進进隱隐賞赏將将臥卧詠咏藝艺錦锦繡绣軍军長长調调馬马騾骡驢驴擊击樂乐結结發发讎雠種种蒔莳穀谷烏乌動动輕轻農农麥麦醞酝漿浆為为車车覩睹學学慶庆壇坛頂顶昇升帳帐須须驅驱鬢鬓髮发業业營营財财與与債债職职盜盗賊贼階阶滅灭壓压呪咒湯汤場场厭厌壞坏爛烂師师庫库溝沟決决實实園园橋桥開开醬酱惡恶輿舆戰战敵敌輔辅貴贵勝胜競竞諍诤虛虚問问晝昼羅罗門门還还賣卖莊庄帶带糧粮訶诃納纳醫医兇凶誑诳詭诡並并姦奸轅辕奪夺壽寿獲获倉仓遠远鎔熔蕩荡婁娄內内頭头務务訓训減减檢检溫温黃黄彫雕燒烧畢毕饒饶災灾謹谨術术裝装獵猎關关額额點点婦妇貧贫窮穷參参聲声譽誉鎮镇圍围襲袭潛潜竊窃詐诈斷断棄弃喪丧張张牆墙買买築筑塹堑軫轸國国臺台際际齒齿衝冲脅胁陽阳兩两陰阴脛胫顳颞顬颥項项滿满執执閉闭腳脚腎肾臍脐過过宮宫紀纪濕湿風风順顺從从熱热後后歲岁會会監监堅坚懸悬計计菓果愛爱醜丑終终氣气時时於于經经說说書书儀仪闕阙賜赐樹树養养';
const T2S: Record<string, string> = {};
for (let i = 0; i < PAIRS.length; i += 2) T2S[PAIRS[i]] = PAIRS[i + 1];
const s = (t: string) => [...t].map((c) => T2S[c] ?? c).join('');

const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
/** 月份名：第一个月叫「正月」，不叫「一月」（第三轮试用 n5）。 */
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

/** 董公等级 → 白话。 */
function levelSay(v: string): string {
  if (/^(上吉|大吉)$/.test(v)) return '很好';
  if (/^(吉|次吉|又次吉|小吉|可用|小用)$/.test(v)) return '还可以';
  if (v === '平') return '平常';
  if (v === '—') return '没有明确标注吉凶';
  if (/^(慎用|疑)$/.test(v)) return '要谨慎';
  if (v === '按日干支分别论断') return '没有明确标注吉凶';
  return '不好';
}
/** 《宿曜经》七类宿性的白话。 */
const GROUP_SAY: Record<string, string> = {
  和善: '性情温和，适合办喜庆、和善的事',
  毒害: '只适合办强硬的事，平常的事放一放',
  猛恶: '性情猛烈，适合办刚猛的事',
  '轻（行宿）': '轻快，适合出行、办快事',
  '刚柔（平等）': '不刚不柔，适合农事等平常事',
  安重: '安稳，适合办长久、安定的事',
  急速: '急快，适合办急事',
};
/** 《宿曜经》裁衣歌（「这天裁新衣会怎样」）的白话。 */
const CAIYI_SAY: Record<string, string> = {
  必安隐: '会平安', 得美食: '会有好吃的', 必睹友: '会遇见朋友', 必益衣: '衣服会越来越多', 必盗贼: '会遭盗贼', 必坏烂: '衣服容易坏',
  必得病: '会生病', 得美味: '会有好吃的', 必得疾: '会生病', 必得粮: '会得到粮食', 必毒厄: '会遭毒害', 必水厄: '会遭水灾', 必获财: '会得钱财',
  必获宝: '会得宝物', 必增衣: '衣服会增多', 必减衣: '衣服会减少', 必火烧: '会遭火烧', 饶事务: '事情会多', 必鼠咬: '衣服会被老鼠咬',
  必逢厄: '会遇到灾厄', 必吉祥: '吉祥', 必弃失: '衣服会丢', 必丧服: '会遇丧事', 必官夺: '会被官府夺走', 必恒久: '能穿得长久',
};
const CAIYI_BAD = /病|盗|坏|毒|厄|灾|火|丧|夺|丢|减少|老鼠/;
/** 人神所在里不好懂的部位名。 */
const PART_SAY: Record<string, string> = {
  尻: '尾骨、臀部', 胸乳: '胸口', 鼻柱: '鼻梁', 股内: '大腿内侧', 外踝: '脚踝外侧', 内踝: '脚踝内侧', 足腕: '脚腕', 口舌咽悬雍: '口舌、咽喉',
  发际: '额头的发际', 胃脘: '胃部', 遍身: '全身', 气冲: '小腹下方、大腿根一带', 腹内: '肚子里', 足趺: '脚背', 伏兔: '大腿前侧',
  肝俞: '背上肝俞穴一带', 手阳明两胁: '手臂上手阳明经一线和两肋', 足阳明: '腿上足阳明经一线', 膝胫颞颥: '膝盖、小腿和太阳穴', 关元下至足心: '小腹到脚心',
};
const join = (a: string[] | null | undefined) => (a ?? []).map(s).join('、');
const line = (label: string, text: string | undefined | null): BookLine[] => (text ? [{ label, text }] : []);

/** 某日各书所说。 */
export function bookDay(y: number, m: number, d: number, tables: BookTables): BookEntry[] {
  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const gz: string = lunar.getDayInGanZhi();
  const gan = gz[0];
  const zhi = gz[1];
  const jc: string = lunar.getZhiXing();
  const monthZhi: string = lunar.getMonthZhi(); // 按节交月（寅月起于立春）
  const mon = ((zi(monthZhi) - 2 + 12) % 12) + 1;
  const monName = `${MON[mon - 1]}月（${monthZhi}月，按节气）`;
  const out: BookEntry[] = [];

  // 《董公选择日要览》：月建 × 日支即该月某建除日
  const dong = tables['B015-dong-yueri.json'];
  if (dong) {
    const mo = dong.months.find((x: { yuejian: string }) => x.yuejian === monthZhi);
    const day = mo.days.find((x: { zhi: string }) => x.zhi === zhi);
    const g = day.ganzhi[gz] ?? day.ganzhi[`余${zhi}`];
    const verdict = day.verdict === '分干支' ? '按日干支分别论断' : day.verdict;
    const level = g?.level ?? verdict;
    const general = g && day.verdict !== '分干支' && verdict !== '—' ? `总断为「${verdict}」，` : '';
    const yi = join(day.yi);
    const ji = join(day.ji);
    // 宜忌说的是整个建除日，细判说的是这一天的干支；两边好坏相反时分开说，不连成「这天不好，宜起造」
    const isBad = (v: string) => /不好|谨慎/.test(levelSay(v)), dayName = `「${day.jianchu}」日`;
    const own = !!day.ganzhi[gz] && level !== '—', bad1 = isBad(level), say1 = levelSay(level);
    const yiji = [yi && `${isBad(verdict) ? '只' : '本来'}宜${yi}`, ji && `忌${ji}`].filter(Boolean).join('，') || `书上总说${verdict}`;
    // 第五轮 I-53：细判里「终属不利，宜慎」这类保留意见不能丢
    const why = g?.why && /不利|宜慎|慎用|之疑/.test(g.why) ? `，${bad1 ? '书里还说' : '不过书里又说'}「${g.why}」，要谨慎` : '';
    const head = level === '—' ? `${general}${gz}日的细判${say1}` : `董公说这天${say1}`;
    const plain = own && bad1 && (yi || /很好|还可以/.test(levelSay(verdict))) ? `${dayName}${yiji}；但${gz}这一天书上单独说${level}${say1 === '要谨慎' ? '，要谨慎' : /用$/.test(level) ? '' : '，不用'}${why}。`
      : own && !bad1 && isBad(verdict) ? `${dayName}书上总说${verdict}${ji ? `，忌${ji}` : ''}；但${gz}这一天书上单独说${level}，${say1}${why}。`
        : bad1 && yi ? `${head}${why}${ji ? `，忌${ji}` : ''}，只宜${yi}。`
          : `${head}${why}${yi ? `，宜${yi}` : ''}${ji ? `，忌${ji}` : ''}。`;
    out.push({
      book: '《董公选择日要览》',
      title: `${MON[mon - 1]}月「${day.jianchu}」日：${level === '—' ? '未标吉凶' : level}`,
      plain,
      lines: [
        { label: '月份', text: `${monName}，节气${mo.jieqi}` },
        { label: '建除', text: day.jianchu },
        ...line('神煞', day.shensha.join('、')),
        { label: '总断', text: verdict },
        ...line('宜', day.yi.join('、')),
        ...line('忌', day.ji.join('、')),
        // 第四轮 I-19（n1）：吓人的应验之说加一句白话
        // 第六轮 I-39：「不必当真」放在吓人的旧说前面，先看到这一句
        // fix16 E-16：吓人的那几条默认收起，点开才看
        ...(day.ying && /杀|死|亡|灾|病|祸|败|凶|官司|寡|伤|损|退/.test(day.ying) ? [{ label: '应验之说', text: `旧时的应验说法，不必当真：${day.ying}`, fold: true as const }] : line('应验之说', day.ying)),
        ...line(`${gz}日细判`, g ? `${g.level === '—' ? '未标吉凶' : g.level}${g.why ? `：${g.why}` : ''}` : day.verdict === '分干支' ? '未标吉凶' : ''),
      ],
    });
  }

  // 《诹吉便览》：六十甲子逐日页，每页分十二个节气月
  const zj = tables['B066-zhuji.json'];
  if (zj) {
    const page = zj.days.find((x: { day: string }) => x.day === gz);
    const cell = page.months.find((x: { m: number }) => x.m === mon);
    out.push({
      book: '《诹吉便览》',
      title: `${MON[mon - 1]}月${gz}日：${cell.yi.length ? '有宜事' : '诸事不宜'}`,
      // 2026-12-17：白话不再照抄「宜」那一行的头几样，改成说共几样、常办的是哪些（用今天的话）
      plain: !cell.yi.length ? '这天诸事不宜。' : ((c: string[]) => (c.length ? `书上这天宜做的事有 ${cell.yi.length} 样，常办的有${c.join('、')}。` : `书上这天宜做的事有 ${cell.yi.length} 样，多是旧时的礼仪官事。`))(cell.yi.filter((x: string) => YI_COMMON.includes(x)).map((x: string) => YI_PLAIN[x])),
      lines: [
        { label: '月份', text: monName },
        { label: '纳音', text: page.nayin },
        { label: '建除', text: cell.jc || jc }, // 丁亥十二月格录入时漏了建除，按推算补
        ...line('吉神', cell.ji.map((x: string) => (gz === '戊寅' && mon === 11 && x === '三合' ? '五合（书上印作「三合」，《协纪辨方书》同一天写「五合」）' : x)).join('、')), // 原书误刻，见 B066-cunyi.txt【Z-戊寅-2】（盲审六 x24m）
        ...line('凶神', cell.xiong.join('、')),
        { label: '宜', text: cell.yi.length ? cell.yi.join('、') : cell.yi_raw || '诸事不宜' },
        ...line('喜神方位', page.xishen),
        // 第五轮 H-47：这一栏照原书逐日所列，起法与「今日」页按《协纪》日干天乙贵人（白天、夜里各一方）不同，书中没说起法
        ...line('贵神方位', page.guishen),
      ],
    });
  }

  // 《宿曜经》：农历每月望日（十五）定宿，前逆后顺，二十七宿（无牛）
  const yx = tables['B056-yuexiu.json'];
  const x27 = tables['B056-27xiu.json'];
  if (yx && x27) {
    const lm = Math.abs(lunar.getMonth() as number); // 闰月按本月（经文未说闰月取法）
    const ld: number = lunar.getDay();
    const xiu: string = yx.table_by_rule[lm][ld];
    const info = x27.xiu.find((x: { xiu: string }) => x.xiu === xiu);
    const group = s(info.group_juanxia);
    const cy = info.caiyi_song ? CAIYI_SAY[s(info.caiyi_song)] : '';
    out.push({
      book: '《宿曜经》',
      title: `月宿：${s(xiu)}宿`,
      // 第四轮 I-19（y3）：裁衣一句放在「古印度的旧说」之后，不单独吓人
      // 第五轮 I-55：「裁新衣会生病」这类吓人的旧说不进白话（原话仍在下面「裁衣」一行）
      plain: `这天是${s(xiu)}宿，经里归为「${group}」一类${GROUP_SAY[group] ? `，${GROUP_SAY[group]}` : ''}。经里的宜忌多是古印度的事（作法、调象马之类），今天大多用不上${cy && !CAIYI_BAD.test(cy) ? `；比如经里说这天裁新衣${cy}，只是旧说` : ''}。`,
      lines: [
        { label: '推法', text: `农历${['冬', '腊'][lm - 11] ?? MON[lm - 1]}月十五日为${s(yx.wang_xiu[lm])}宿，${lunar.getDayInChinese()}数得${s(xiu)}宿` },
        { label: '宿性', text: `${s(info.group_juanxia)}类` },
        ...line('宜', join(info.juanxia_yi)),
        ...line('忌', join(info.juanxia_ji)),
        ...line('裁衣', info.caiyi_song && s(info.caiyi_song)),
        {
          label: '说明',
          text: `这是佛经里的二十七宿（不用牛宿），按农历月日推，与黄历的二十八宿值日是两套，常常不一样。${(lunar.getMonth() as number) < 0 ? '这天在闰月，按本月推。' : ''}`,
        },
      ],
    });
  }

  // 《禽星易见》：日禽即二十八宿值日；七元以最近甲子日（含今日）的值日宿定，四将各管十五日
  const qx = tables['B043-qinxing.json'];
  const ss = tables['B043-shensha.json'];
  if (qx && ss) {
    const xiu: string = lunar.getXiu();
    const q = qx.xiu28.find((x: { xiu: string }) => x.xiu === xiu);
    const back = jiaziIndex(gz);
    const head: string = solar.next(-back).getLunar().getXiu();
    const yuan = qx.qiyuan.find((x: { jiazi_xiu: string }) => x.jiazi_xiu === head);
    const jiang: string = yuan.si_jiang[['甲子', '己卯', '甲午', '己酉'][Math.floor(back / 15)]];
    const anjin = ss.anyao_anjin_seg3.xiu.includes(xiu);
    const fuduan = ss.fuduan_seg3.table[zhi] === xiu;
    out.push({
      book: '《禽星易见》',
      title: `值日禽：${q.name}`,
      plain: `${anjin || fuduan ? '' : `这天值日的是「${q.name}」。`}${anjin ? '逢「暗金」，书里说诸事忌，尤忌上任、从军。' : ''}${fuduan ? `${zhi}日逢${xiu}宿为「伏断」，书里说是大忌，诸事不宜。` : ''}${anjin || fuduan ? '' : '按这本书，这天没有暗金、伏断这两种大忌。'}`,
      lines: [
        { label: '值日禽', text: `${q.name}（${q.yao}曜）` },
        { label: '七元', text: `第${CN[yuan.yuan - 1]}元第 ${back + 1} 日，当令将星${jiang}宿` },
        { label: '昼夜', text: q.day_night_seg3 },
        ...line('禽类', q.kind),
        ...line('四时旺衰', q.wangshuai),
        // 只留与吉凶、宜忌有关的句子；「聋，以鼻闻」「鸡有五德」这类禽兽习性与择日无关（第二轮 n2、第三轮 P-02）
        ...line('喜忌', (q.xing ?? '').split('；').filter((x: string) => /[宜忌喜恶畏吉凶]/.test(x)).join('；').replace(/(天寒雨雪|微风暖日)(?=[喜怕])/, '$1，')),
        ...line('暗金', anjin ? '四金宿值日为暗金，诸事忌，尤忌拜官、从军' : ''),
        ...line('伏断', fuduan ? `${zhi}日逢${xiu}宿为伏断，极凶，只宜出兵截路把隘` : ''),
      ],
    });
  }

  // 《备急千金要方》人神所在：只作文化资料
  const rs = tables['B052-renshen.json'];
  if (rs) {
    const ld: number = lunar.getDay();
    const zr = rs.zhuri.table[ld - 1];
    const jishi = rs.shigan_jishi.table.find((x: { days: string }) => x.days.includes(gan));
    const zz = rs.shierzhi.table.find((x: { branch: string }) => x.branch === zhi);
    const jj = rs.jianchu.table.find((x: { jianchu: string }) => s(x.jianchu) === jc);
    const season = ['冬', '冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬'][zi(monthZhi)];
    const alt = (v: string | null) => (v ? `（另说：${s(v)}）` : '');
    const part = s(zr.part) === '阴' ? '下身' : s(zr.part); // 标题、白话用平常说法；原书的字在下面「逐日人神」那行
    out.push({
      book: '《备急千金要方》',
      title: `人神在${part}`,
      plain: `古人认为人身上有「人神」，每天在不同的部位，所在之处不宜针灸。这天在${part}${PART_SAY[part] ? `（${PART_SAY[part]}）` : ''}。这只是旧时针灸的讲究，不作医疗建议，也不管办事的吉凶。`,
      lines: [
        { label: '逐日人神', text: `农历${lunar.getDayInChinese()}，在${s(zr.part)}${zr.variant ? `（${s(zr.variant)}）` : ''}` },
        { label: '日干人神', text: `${gan}日在${s(rs.shigan.table[gan])}` },
        { label: '日干忌时', text: `${jishi.days}日${jishi.hour}时${jishi.part === '闕文' ? '' : `，在${s(jishi.part)}`}` },
        { label: '日支人神', text: `${zhi}日在${s(zz.part)}${alt(zz.waitai)}` },
        { label: '建除人神', text: `${jc}日${jj.hour}时在${s(jj.part)}${alt(jj.waitai)}` },
        { label: '四季人神', text: `${season}季在${s(rs.siji.table[season])}` },
        { label: '说明', text: '只作传统文化资料，不作任何医疗建议。' },
      ],
    });
  }
  return out;
}

/** 公历年取正月初一起的干支年（与立春起算同一干支）。 */
export const yearGanzhi = (y: number) => JIAZI[(((y - 4) % 60) + 60) % 60];
const GONG: Record<number, string> = { 1: '一宫（北方）', 3: '三宫（东方）', 5: '五宫（中央）', 7: '七宫（西方）', 9: '九宫（南方）' };

/** 某年各书所说。 */
export function bookYear(y: number, tables: BookTables): BookEntry[] {
  const gz = yearGanzhi(y);
  const out: BookEntry[] = [];

  const dm = tables['B064-dimujing.json']?.years.find((x: { gz: string }) => x.gz === gz);
  if (dm) {
    out.push({
      book: '《地母经》',
      title: `${gz}年地母经`,
      plain: DIMU_BAIHUA[gz] ?? '',
      // 与「今日」页一样转简体（第三轮试用 y1：这里繁体、今日页简体，不一致）
      lines: [
        { label: '诗', text: dimuText(dm.shi) },
        { label: '卜辞', text: dimuText(dm.bu) },
        ...((n) => (n ? [{ label: '用字', text: n }] : []))(dimuNote(dm.shi + dm.bu)),
        // 2026-12-18：只说这一年诗里真有的古地名、「天虫」（原来每年同一句「鲁、楚、吴」）
        ...((t) => ((ps) => (ps.length || t.includes('天虫') ? [{ label: '说明', text: `${ps.length ? `诗里的${ps.join('、')}是古代地名` : ''}${ps.length && t.includes('天虫') ? '，' : ''}${t.includes('天虫') ? '「天虫」就是蚕' : ''}。` }] : []))(['鲁', '卫', '魏', '楚', '吴', '越', '齐', '晋', '秦', '燕', '赵', '韩', '宋', '郑', '蜀', '荆', '梁', '江东'].filter((x) => t.includes(x))))(`${dimuText(dm.shi)}${dimuText(dm.bu)}`),
      ],
    });
  }

  const yq = tables['B051-yunqi-60.json']?.years.find((x: { ganzhi: string }) => x.ganzhi === gz);
  if (yq) {
    const dy = yq.dayun;
    out.push({
      book: '《黄帝内经·素问》',
      title: `${gz}年五运六气：${s(dy.wuxing)}运${s(dy.taiguo_buji)}`,
      // 一句话总结，与「今日」页同一说法（第三轮试用 u1 n1 y3）
      // 推算 C10：「这一年寒气偏重；上半年偏热」看着打架——写明各按哪一样推的
      plain: `按岁运，这一年总体${WUYUN[s(dy.wuxing)]}气${s(dy.taiguo_buji) === '太过' ? '偏重' : '偏弱'}；按司天、在泉，上半年偏${LIUQI[s(yq.sitian)]}，下半年偏${LIUQI[s(yq.zaiquan)]}。`,
      lines: [
        { label: '岁运', text: `${s(dy.wuxing)}运${s(dy.taiguo_buji)}（${s(dy.yin)}，${s(dy.ji)}）` },
        ...line('平气', yq.pingqi_tongzheng.length ? `与${join(yq.pingqi_tongzheng)}相同` : ''),
        ...line('同化', join(yq.tonghua)),
        { label: '司天（主上半年）', text: s(yq.sitian) },
        { label: '在泉（主下半年）', text: s(yq.zaiquan) },
        ...line('胜复', yq.xieqihua && `先有${s(yq.xieqihua.shengfu.slice(0, 2))}之胜，后有${s(yq.xieqihua.shengfu.slice(2))}之复；灾在${GONG[yq.xieqihua.zaigong]}`),
        { label: '主运五步', text: join(yq.zhuyun) },
        { label: '客运五步', text: join(yq.keyun) },
        ...yq.kezhu.map((k: { step: string; keqi: string; zhuqi: string; note: string }) => ({
          label: s(k.step),
          text: `客气${s(k.keqi)}，主气${s(k.zhuqi)}${k.note ? `；${s(k.note)}` : ''}`,
        })),
        { label: '说明', text: '古人以年干支推一年的气候与易发病候，只作传统文化资料，不作医疗建议。六步从大寒起算，历来注家都这样说。' },
      ],
    });
  }
  return out;
}
