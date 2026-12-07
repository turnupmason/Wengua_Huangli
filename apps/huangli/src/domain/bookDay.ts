/**
 * 「各书怎么说」：把典籍的机读表（docs/sources/data）变成某一天、某一年的逐书答案，供典籍频道的工具用。
 * 日：《董公选择日要览》《诹吉便览》（节气月 × 建除／日干支）、《宿曜经》（农历月日推月宿）、
 *     《禽星易见》（值日禽＝二十八宿值日；七元以最近甲子日的值日宿定）、《备急千金要方》（人神所在，只作文化资料）。
 * 年：《太岁地母经》《素问》运气，按公历年里正月初一（与立春同一干支年）起的那个干支年。
 * 表格由调用方读入后按文件名传入（tables['B015-dong-yueri.json'] 等）。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { JIAZI, jiaziIndex, zi } from './ganzhi';

export interface BookLine { label: string; text: string }
export interface BookEntry { book: string; title: string; lines: BookLine[] }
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
  const monName = `${CN[mon - 1]}月（${monthZhi}月，按节气）`;
  const out: BookEntry[] = [];

  // 《董公选择日要览》：月建 × 日支即该月某建除日
  const dong = tables['B015-dong-yueri.json'];
  if (dong) {
    const mo = dong.months.find((x: { yuejian: string }) => x.yuejian === monthZhi);
    const day = mo.days.find((x: { zhi: string }) => x.zhi === zhi);
    const g = day.ganzhi[gz] ?? day.ganzhi[`余${zhi}`];
    const verdict = day.verdict === '分干支' ? '按日干支分别论断' : day.verdict;
    out.push({
      book: '《董公选择日要览》',
      title: `${CN[mon - 1]}月「${day.jianchu}」日：${g?.level ?? verdict}`,
      lines: [
        { label: '月份', text: `${monName}，节气${mo.jieqi}` },
        { label: '建除', text: day.jianchu },
        ...line('神煞', day.shensha.join('、')),
        { label: '总断', text: verdict },
        ...line('宜', day.yi.join('、')),
        ...line('忌', day.ji.join('、')),
        ...line('应验之说', day.ying),
        ...line(`${gz}日细判`, g ? `${g.level}${g.why ? `：${g.why}` : ''}` : day.verdict === '分干支' ? '书中未单列此干支' : ''),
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
      title: `${CN[mon - 1]}月${gz}日：${cell.yi.length ? '有宜事' : '诸事不宜'}`,
      lines: [
        { label: '月份', text: monName },
        { label: '纳音', text: page.nayin },
        { label: '建除', text: cell.jc || jc }, // 丁亥十二月格录入时漏了建除，按推算补
        ...line('吉神', cell.ji.join('、')),
        ...line('凶神', cell.xiong.join('、')),
        { label: '宜', text: cell.yi.length ? cell.yi.join('、') : cell.yi_raw || '诸事不宜' },
        ...line('喜神方位', page.xishen),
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
    out.push({
      book: '《宿曜经》',
      title: `月宿：${s(xiu)}宿`,
      lines: [
        { label: '推法', text: `农历${CN[lm - 1]}月十五日为${s(yx.wang_xiu[lm])}宿，${lunar.getDayInChinese()}数得${s(xiu)}宿` },
        { label: '宿性', text: `${s(info.group_juanxia)}类` },
        ...line('宜', join(info.juanxia_yi)),
        ...line('忌', join(info.juanxia_ji)),
        ...line('裁衣', info.caiyi_song && s(info.caiyi_song)),
        {
          label: '说明',
          text: `这是佛经里的二十七宿（不用牛宿），按农历月日推，与黄历的二十八宿值日是两套，结果一般不同。${(lunar.getMonth() as number) < 0 ? '今天在闰月，按本月推（经文未说闰月怎么取）。' : ''}`,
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
    out.push({
      book: '《禽星易见》',
      title: `值日禽：${q.name}`,
      lines: [
        { label: '值日禽', text: `${q.name}（${q.yao}曜）` },
        { label: '七元', text: `第${CN[yuan.yuan - 1]}元第${back + 1}日，当令将星${jiang}宿` },
        { label: '昼夜', text: q.day_night_seg3 },
        ...line('禽类', q.kind),
        ...line('四时旺衰', q.wangshuai),
        ...line('喜忌', q.xing),
        ...line('暗金', ss.anyao_anjin_seg3.xiu.includes(xiu) ? '四金宿值日为暗金，诸事忌，尤忌拜官、从军' : ''),
        ...line('伏断', ss.fuduan_seg3.table[zhi] === xiu ? `${zhi}日逢${xiu}宿为伏断，极凶，只宜出兵截路把隘` : ''),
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
    out.push({
      book: '《备急千金要方》',
      title: `人神在${s(zr.part)}`,
      lines: [
        { label: '逐日人神', text: `农历${lunar.getDayInChinese()}，在${s(zr.part)}${zr.variant ? `（${s(zr.variant)}）` : ''}` },
        { label: '日干人神', text: `${gan}日在${s(rs.shigan.table[gan])}` },
        { label: '日干忌时', text: `${jishi.days}日${jishi.hour}时，${jishi.part === '闕文' ? '原书此处缺字' : `在${s(jishi.part)}`}` },
        { label: '日支人神', text: `${zhi}日在${s(zz.part)}${alt(zz.waitai)}` },
        { label: '建除人神', text: `${jc}日${jj.hour}时在${s(jj.part)}${alt(jj.waitai)}` },
        { label: '四季人神', text: `${season}季在${s(rs.siji.table[season])}` },
        { label: '说明', text: '古书说人神所在之处不宜针灸。这里只作传统文化资料，不作任何医疗建议。' },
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
      book: '《太岁地母经》',
      title: `${gz}年地母经`,
      lines: [
        { label: '诗', text: dm.shi },
        { label: '卜', text: dm.bu },
        { label: '说明', text: '旧时通书都附的一首诗，预卜这一年庄稼、蚕桑、雨水、牲畜的好坏；诗里的鲁、楚、吴等是古代地名。原文繁体照录，只作民俗资料。' },
      ],
    });
  }

  const yq = tables['B051-yunqi-60.json']?.years.find((x: { ganzhi: string }) => x.ganzhi === gz);
  if (yq) {
    const dy = yq.dayun;
    out.push({
      book: '《素问》',
      title: `${gz}年五运六气：${s(dy.wuxing)}运${s(dy.taiguo_buji)}`,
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
        { label: '说明', text: '古人以年干支推一年的气候与易发病候，只作传统文化资料，不作医疗建议。六步从哪个节气起算经文未明，注家多以大寒为初之气开始。' },
      ],
    });
  }
  return out;
}
