/**
 * 「古书论年」补充：春牛芒神、岁首数日、《臞仙》岁占、《淮南子》太阴年景、《开元占经》京房年景，及五运六气年的起止。
 * 出处（AI 录入整理；创始人 2026-12-06 授权默认审定）：
 * - 春牛芒神：《协纪辨方书》卷十二春牛经 21 条（docs/knowledge/zeri/B007/12-13-卷十二至十三-公规.md:56–100；推算同 docs/sources/data/B007-build/j12-13_build.py）；
 *   《臞仙肘后神枢》造土牛芒神式（docs/knowledge/zeri/B079-下卷-候气神符鳌极.md:112–150，data B079-v2-chunniu.json）；
 *   《玉匣记》杂占·春牛芒神（docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:58–68）；《鳌头通书》同《协纪》（B013/part2…:146–157）。
 * - 几龙治水、几日得辛、几牛耕地：《协纪》12-13.md:92–93；《臞仙》B079-下卷…:152–158（B079-v2-tuifa.json）；《鳌头》part2…:133–135；《择吉通书》B084-择吉通书.md:84–103。
 * - 《臞仙》岁占：B079-上卷.md:378–399，data B079-suizhan.json（戊申、己酉、乙亥三年五运误刻，按书中同干各年改）。
 * - 《淮南子·天文训》¶80–¶91：data B026-suiming.json；异文 docs/sources/books/B026/yiwu.md Y-19、Y-30（《开元占经》卷二十三所引）。
 * - 《开元占经》卷一百十一京房太岁十二年：data B031-ncl-j111-taisui-shiernian.json。
 * - 运气年以大寒为界：docs/rules/candidates/B051-buqi.md S03（新校正「初之气交司在前岁大寒日」）。
 */
import { Lunar, LunarUtil, Solar } from 'lunar-javascript';
import { isYang, xing } from './ganzhi';
import { yearGanzhi, type BookEntry, type BookTables } from './bookDay';
import { toJian } from './jianti';

export const YEAR_MORE_TABLES = ['sources/data/B026-suiming.json', 'sources/data/B031-ncl-j111-taisui-shiernian.json', 'sources/data/B079-suizhan.json'];

const COLOR: Record<string, string> = { 木: '青', 火: '红', 土: '黄', 金: '白', 水: '黑' };
const KE_BY: Record<string, string> = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' }; // 克它的五行
const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const col = (c: string) => COLOR[xing(c)];
const nayinOf = (gz: string): string => LunarUtil.NAYIN[gz];
const nyCol = (gz: string) => COLOR[nayinOf(gz).slice(-1)];
const ymd = (s: any): string => s.toYmd();
const dayOf = (s: any) => Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay());
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** 五运六气年（大寒到下一个大寒前一天）与立春。 */
/** 《淮南子·天文训》十二岁年景的白话（推算 C10）。 */
const HUAINAN_PLAIN: Record<string, string> = {
  寅: '上半年多雨、下半年干旱，稻子多病，蚕茧收成差，豆、麦丰收',
  卯: '年景平和，稻、豆、麦、蚕都丰收',
  辰: '上半年干旱、下半年多雨，小有饥荒，蚕事不顺，麦子能熟',
  巳: '有小的战事，蚕茧小有收成，麦子丰收，豆子多病',
  午: '大旱，蚕茧有收成，稻子多病，豆、麦丰收，谷子不结实',
  未: '有小的战事，蚕茧有收成，稻子丰收，豆、麦不结实',
  申: '年景平和，常下小雨，蚕茧有收成，豆、麦丰收',
  酉: '有大的战事，百姓多病，蚕茧收成差，豆、麦不结实，谷子生虫',
  戌: '小有饥荒，有战事，蚕茧收成差，麦子不结实，豆子丰收',
  亥: '有大的战事，大饥荒，蚕事尚可，豆、麦不结实，谷子生虫',
  子: '多起大雾、发大水，蚕、稻、豆、麦都丰收',
  丑: '有小的战事，上半年多雨，蚕不出，稻子多病，豆子不结实，麦子丰收',
};
export function yearSpans(y: number) {
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  return { daHan: ymd(t['大寒']), nextDaHan: ymd(dayOf(t['DA_HAN']).next(-1)), lichun: ymd(t['立春']) };
}

/** 某一天属哪个五运六气年（大寒换年，不按正月初一或立春）。 */
export function yunqiYearOf(date: string): number {
  const y = Number(date.slice(0, 4));
  return date >= yearSpans(y).daHan ? y : y - 1;
}

const MENG = '寅申巳亥';
const ZHONG = '子午卯酉';
const tier = <T,>(z: string, a: T, b: T, c: T) => (MENG.includes(z) ? a : ZHONG.includes(z) ? b : c);
const JI: Record<string, string> = { 金: '两髻在耳前', 木: '两髻在耳后', 水: '右髻在耳后、左髻在耳前', 火: '右髻在耳前、左髻在耳后', 土: '两髻在头顶' };
const XC: Record<string, string> = { 金: '行缠、鞋、裤都齐全，左边行缠挂在腰上', 木: '行缠、鞋、裤都齐全，右边行缠挂在腰上', 水: '行缠、鞋、裤都齐全', 火: '行缠、鞋、裤都没有', 土: '穿裤，不打行缠、不穿鞋' };
const YANER: Record<string, string> = { 子: '全戴', 丑: '全戴', 寅: '戴着，揭起左边', 亥: '戴着，揭起右边' };

export interface ChunNiu {
  gz: string;
  lichun: string;
  dayGz: string;
  hourZhi: string;
  zhengdan: string;
  plain: string;
  /** 三本书说法相同的各项。 */
  same: [string, string][];
  /** 三本书说法不同的各项：《协纪》《臞仙》《玉匣记》。 */
  diff: { part: string; xieji: string; quxian: string; yuxia: string }[];
}

/** 春牛芒神（默认按《协纪辨方书》，《臞仙》《玉匣记》不同处并列）。 */
export function chunNiu(y: number): ChunNiu {
  const gz = yearGanzhi(y);
  const lc = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable()['立春'];
  const ll = lc.getLunar();
  const dgz: string = ll.getDayInGanZhi();
  const hz: string = ll.getTimeZhi();
  const lichun = ymd(lc);
  const zhengdan = ymd(Lunar.fromYmd(y, 1, 1).getSolar());
  const yang = isYang(gz[0]);
  const [dg, dz] = [dgz[0], dgz[1]];
  const gap = days(zhengdan, lichun); // 正数：立春在正旦之后
  const pos = Math.abs(gap) <= 5 ? '和牛并排站（农忙）' : gap < 0 ? '站在牛前（农事早忙）' : '站在牛后（农事晚闲）';
  const age = tier(gz[1], '老人', '壮年人', '孩童');
  const head = col(gz[0]);
  const body = col(gz[1]);
  const belly = nyCol(gz);
  const side = (left: boolean) => (left ? '牛的左边' : '牛的右边');
  const mat = tier(dz, '麻', '苎麻', '丝');
  const zx = xing(dz);
  const yaner = YANER[hz] ?? (isYang(hz) ? '用左手提着' : '用右手提着');
  const plain = `${y}年的春牛：牛头${head}、牛身${body}、牛肚${belly}；芒神是${age}模样，${pos}，站在${side(yang)}（按《协纪辨方书》）。`;
  return {
    gz,
    lichun,
    dayGz: dgz,
    hourZhi: hz,
    zhengdan,
    plain,
    same: [
      ['根据', `${gz}年的年干支、纳音，和立春那天（${cn(lichun)}，${dgz}日，${hz}时交节）的日干支、纳音、时辰；这一年正月初一是${cn(zhengdan)}`],
      ['芒神模样', `${age}（看年支${gz[1]}）`],
      ['芒神站前后', `立春${gap === 0 ? '正在正月初一' : `比正月初一${gap < 0 ? '早' : '晚'} ${Math.abs(gap)} 天`}，${pos}`],
      ['芒神衣、腰带', `${COLOR[KE_BY[zx]]}衣、${COLOR[SHENG[zx]]}腰带（看立春日支${dz}）`],
      ['芒神发髻', `${JI[nayinOf(dgz).slice(-1)]}（看立春日纳音${nayinOf(dgz)}）`],
      ['芒神鞋裤', `${XC[nayinOf(dgz).slice(-1)]}（看立春日纳音）`],
      ['芒神罨耳（护耳）', `${yaner}（看立春时辰${hz}时）`],
      ['鞭子', `柳枝，长二尺四寸；鞭结用${mat}，五色染`],
      ['牛蹄', `${nyCol(dgz)}（看立春日纳音）`],
      ['牛角、耳', `${col(dg)}（看立春日干）`],
      ['牛的尺寸', '高四尺，头到尾桩八尺，尾长一尺二寸'],
    ],
    diff: [
      { part: '牛头', xieji: `${head}（年干）`, quxian: `${col(dg)}（立春日干）`, yuxia: `${head}（年干）` },
      { part: '牛身', xieji: `${body}（年支）`, quxian: `${col(dz)}（立春日支）`, yuxia: `${body}（年支）` },
      { part: '牛肚', xieji: `${belly}（年纳音）`, quxian: `${nyCol(dgz)}（立春日纳音）`, yuxia: `${belly}（年纳音）` },
      { part: '牛尾颜色', xieji: `${col(dg)}（立春日干）`, quxian: `${nyCol(dgz)}（立春日纳音）`, yuxia: `${col(dg)}（立春日干）` },
      { part: '牛胫', xieji: `${col(dz)}（立春日支）`, quxian: '—', yuxia: `${col(dz)}（立春日支）` },
      { part: '牛口、牛尾', xieji: yang ? '口开，尾向左缴' : '口合，尾向右缴', quxian: '—', yuxia: yang ? '口开，尾向左缴' : '口合，尾向右缴' },
      { part: '笼头绳', xieji: `${mat}绳，${COLOR[KE_BY[xing(dg)]]}色`, quxian: `${mat}绳`, yuxia: `${mat}绳，${col(dz)}色` },
      { part: '踏板', xieji: `县衙门${yang ? '左' : '右'}扇`, quxian: `县衙门${yang ? '左' : '右'}扇`, yuxia: '—' },
      { part: '芒神站左右', xieji: side(yang), quxian: side(!yang), yuxia: side(yang) },
      { part: '芒神身高', xieji: '三尺六寸五分', quxian: '三尺六寸', yuxia: '三尺六寸' },
    ],
  };
}

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GAN = '甲乙丙丁戊己庚辛壬癸';
/** 岁首数日：自正月初一（计第一日）数到第一个辰、辛、丑日。 */
export function suishou(y: number) {
  const gz: string = Lunar.fromYmd(y, 1, 1).getDayInGanZhi();
  const n = (s: string, c: string, len: number) => ((s.indexOf(c) - s.indexOf(gz[s === GAN ? 0 : 1]) + len) % len) + 1;
  return { gz, long: n(ZHI, '辰', 12), xin: n(GAN, '辛', 10), niu: n(ZHI, '丑', 12) };
}
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
/** 正月里的第几天：初一到初十，十一、十二（不写「初十一」）。 */
const chu = (n: number) => (n <= 10 ? `初${NUM[n - 1]}` : NUM[n - 1]);

// 《淮南子》年景与《开元占经》卷二十三所引的异文（docs/sources/books/B026/yiwu.md:30、41；「禾为（?）」字未定，不列）
const HUAINAN_ALT: Record<string, string> = {
  卯: '「稻、菽、麦、蚕昌」，《开元占经》引作「菽恶，蚕昌」',
  辰: '「蚕闭」，《开元占经》引作「蚕开」',
  巳: '「蚕小登」，《开元占经》引作「蚕登」',
  酉: '「菽、麦不为，禾虫」，《开元占经》引作「菽麦无穗」',
  戌: '「小饥」，《开元占经》引作「小熟」',
  亥: '「大饥，蚕开，菽、麦不为，禾虫」，《开元占经》引作「大熟，蚕蕃，菽麦不蟊贼」',
  子: '「蚕、稻、菽、麦昌，民食三斗」，《开元占经》引作「蚕登，稻疾，菽麦昌」「民食三升」；这本书其余十一年都写「升」',
  丑: '「稻疾……民食一升」，《开元占经》引作「稻小疾……民食三升」',
};


/** 补充的各书年景（表格按文件名传入）。 */
export function yearMore(y: number, tables: BookTables): BookEntry[] {
  const gz = yearGanzhi(y);
  const out: BookEntry[] = [];
  const ss = suishou(y);
  out.push({
    book: '几龙治水、几日得辛',
    title: `正月初一是${ss.gz}日`,
    plain: `${y}年是${NUM[ss.long - 1]}龙治水、${NUM[ss.xin - 1]}日得辛、${NUM[ss.niu - 1]}牛耕地。这是旧时通书年页上的说法。`,
    lines: [
      { label: '几龙治水', text: `从正月初一（算第一天）往后数，第一个辰日在${chu(ss.long)}，就是${NUM[ss.long - 1]}龙治水` },
      { label: '几日得辛', text: `第一个辛日在${chu(ss.xin)}，就是${NUM[ss.xin - 1]}日得辛；《臞仙肘后神枢》说得辛是祈谷、祭上帝的日子` },
      { label: '几牛耕地', text: `第一个丑日在${chu(ss.niu)}，就是${NUM[ss.niu - 1]}牛耕地` },
      { label: '出处', text: '《协纪辨方书》《臞仙肘后神枢》《鳌头通书》《择吉通书》推法相同；几牛耕地见于《臞仙肘后神枢》《鳌头通书》' },
    ],
  });

  const zy = tables['B079-suizhan.json']?.years.find((x: { gz: string }) => x.gz === gz);
  if (zy) {
    const fix = (book: string, hedin: string | undefined) => {
      const v = hedin ? hedin.split('（')[0] : book;
      return v; // 刻误按同干年份改（docs）；页面不说刻误
    };
    out.push({
      book: '《臞仙肘后神枢》',
      title: `${gz}年岁占`,
      plain: `明代朱权按年干支逐年说年景：${zy.nianjing.join('，')}。`,
      lines: [
        { label: '五运', text: `${fix(zy.wuyun_book, zy.wuyun_hedin)}运` },
        { label: '六气', text: fix(zy.liuqi_book, zy.liuqi_hedin) },
        { label: '这一年的气候', text: zy.yun },
        { label: '说明', text: '五运六气与《黄帝内经·素问》同一推法' },
      ],
    });
  }

  const zhi = gz[1];
  const hn = tables['B026-suiming.json']?.sui.find((x: { 太阴: string }) => x.太阴 === zhi);
  if (hn) {
    const name = toJian(hn.岁名);
    out.push({
      book: '《淮南子·天文训》',
      title: `${name}之岁`,
      // 推算 C10：白话译出来，不照抄原文
      plain: `太阴在${zhi}的年份叫「${name}」。书里说这一年${HUAINAN_PLAIN[zhi] ?? toJian(hn.年景).replace(/^岁/, '')}；书上记「民食${hn.民食 === '三斗' ? '三斗」（《开元占经》引作「三升」）' : `${hn.民食}」`}，说的是年成的丰歉。`,
      lines: [
        // 推算 A3：数据录到了下一句开头的地支（「……民食二升，午」），页面截到「民食几升」为止，原字不改
        { label: '原文', text: `${toJian(hn.年景src).replace(/，[子丑寅卯辰巳午未申酉戌亥]$/, '')}。` },
        { label: '岁星所在', text: `${toJian(hn.岁星舍.join('、'))}，${toJian(hn.晨出)}与太阴同在早晨出现于东方` },
        ...(HUAINAN_ALT[zhi] ? [{ label: '异文', text: `这本书作${HUAINAN_ALT[zhi]}` }] : []),
        { label: '说明', text: '太阴是古人假想的、与岁星反向运行的天体，按年支定所在' },
      ],
    });
  }

  const jf = tables['B031-ncl-j111-taisui-shiernian.json']?.rows.find((x: { 太歲: string }) => x.太歲 === zhi);
  if (jf) {
    out.push({
      book: '《开元占经》',
      title: `京房论太岁在${zhi}之年`,
      plain: `唐代《开元占经》引汉代京房，按太岁所在说一年的旱涝、蚕麦收成${jf['人民食（升）'] ? `，这一年「人民食${NUM[jf['人民食（升）'] - 1]}升」` : ''}。`, // 推算 C4：参考类的话只在出处行说一次
      lines: [{ label: '京房原话', text: toJian(jf['所占（原文）']) }], // 已经收在「看《开元占经》的占辞」里，不再套一层、不重复「占辞」
    });
  }
  return out;
}
