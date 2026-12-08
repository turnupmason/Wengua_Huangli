/**
 * 综合评级与排序（规则集 1.13.0 起；决策记录 docs/decisions/0008-zonghe.md、0010-zonghe-liujia.md）。
 * 六票合看定等级（1.14.0，D-0010）：玉匣记专项、协纪（与诹吉便览合一票）、鳌头、臞仙逐月吉凶日、董公、历学会通；
 * 同一等级内依说宜减说忌的书数、《协纪辨方书》卷十「宜忌等第表」、大吉神、吉凶神数、臞仙等级、黄道、二十八宿依次比较排先后。
 */
import { duizhaoOf } from './duizhao';
import { xiangzhuOf, type Zhu } from './xiangzhu';
import { XIU, baishiJi, coupleChecks, dayFacts, dayHuangHei, jieInHours, judge, oldMonthFacts, type DayFacts } from './yuxiaji';
import { TIERS, type AlmanacDuizhao, type AlmanacZonghe, type Couple, type EventId, type Level, type ZongTier } from '../src/domain/almanacShared';

/** 协纪卷十「宜忌等第表」（书页 382）按节气月展开：键为建除日或凶神，值为寅月起十二个月的等第。
 *  由 docs/sources/data/B007-p350-384.json 的 dengdi_table 推出，tests/zonghe.test.ts 逐格对照。 */
export const DENGDI: Record<string, string[]> = {
  平日: '中次 中次 下 上次 中次 下 中 中次 下 上 下 下'.split(' '),
  收日: '上 下 中 中 中次 中 上 中次 中次 中 中次 中次'.split(' '),
  闭日: '下 中次 中次 下 中次 中次 下 中次 中次 下 中次 中次'.split(' '),
  劫煞: '上 中次 上次 中 中次 上次 上 中次 上次 中 中次 上次'.split(' '),
  灾煞: '上次 下下 中 上次 下 中 上次 下下 中 上次 下 中'.split(' '),
  月煞: '下 上次 下 下 中次 下 下 上次 下 下 中次 下'.split(' '),
  月刑: '中次 下 中次 上次 下 下 下 中次 中次 中次 下 中次'.split(' '),
  月害: '中 上次 中 上次 中 上次 上次 上次 中 上次 中 上次'.split(' '),
  月厌: '中 下下 中次 中次 下 中 中 下下 中次 中次 下 中'.split(' '),
  大时: '上 下 上 上 中次 中 上 中次 上 上 中次 中'.split(' '),
  天吏: '中 中次 中次 中 中次 中次 中 中次 中次 中 下 中次'.split(' '),
};
export const DENG = ['上', '上次', '中', '中次', '下', '下下'];
const BIG_DE = ['天赦', '天愿', '天德', '月德', '天德合', '月德合', '母仓'];
/** 降一等，降到「凶」为止（与 1.20.0 婚嫁降等同一写法）。 */
const down = (t: ZongTier): ZongTier => (TIERS.indexOf(t) <= TIERS.indexOf('平') ? TIERS[TIERS.indexOf(t) + 1] : t);

/** 当日在协纪等第表中的等第（多项并见取最重；都不在表中为 null）。 */
export function dengdiOf(monthNo: number, jianchu: string, xiongshen: string[]): { grade: string | null; by: string[] } {
  const keys = [`${jianchu}日`, ...xiongshen].filter((k) => DENGDI[k]);
  if (!keys.length) return { grade: null, by: [] };
  const worst = Math.max(...keys.map((k) => DENG.indexOf(DENGDI[k][monthNo - 1])));
  return { grade: DENG[worst], by: keys.filter((k) => DENG.indexOf(DENGDI[k][monthNo - 1]) === worst) };
}

/** level：该日《玉匣记》专项判定；dz：该事的诸书对照。 */
/** zhu：事主生年干支与住宅坐山（1.15.0 相主扶山，D-0011）；没填照六票评级。 */
/** relax：婚嫁的降等项前几项不算（只给全年视图列「降一等也能办的周末」作参考，1.23.0 F-06；判定一律传 0）。 */
export function zongheOf(date: string, event: EventId, level: Level, f: DayFacts = dayFacts(date), dz: AlmanacDuizhao = duizhaoOf(date, event, f), zhu?: Zhu, couple?: Couple, relax = 0): AlmanacZonghe {
  const yes: string[] = [];
  const no: string[] = [];
  (level === '忌' ? no : yes).push('玉匣记');
  for (const b of dz.books) {
    if (b.id === 'quxian') {
      const g = (b.grade ?? '').replace(/（.*/, '');
      if (/和/.test(g)) yes.push(`臞仙（${g}）`);
      else if (!/宁/.test(g)) no.push(`臞仙（${g}）`);
    } else if (b.verdict === '宜') yes.push(b.short);
    else if (b.verdict === '忌') no.push(b.short);
  }
  // 诹吉便览依协纪逐日编成，与协纪合一票（D-0010）：协纪有宜忌以协纪为准，协纪未提时才记诹吉那一票。
  if (yes.includes('协纪辨方书') || no.includes('协纪辨方书')) for (const l of [yes, no]) if (l.includes('诹吉便览')) l.splice(l.indexOf('诹吉便览'), 1);
  const xj = dz.books.find((b) => b.id === 'xieji')!;
  const buyi = !!xj.buyi || xj.yi.concat(xj.ji).some((t) => /诸事不宜/.test(t));
  const dd = dengdiOf(f.monthNo, f.jianchu, xj.xiongshen);
  const grade = buyi ? '下下' : dd.grade;

  let tier: ZongTier;
  if (grade === '下下' || (no.length >= 3 && yes.length === 0)) tier = '大凶';
  else if (no.length >= yes.length) tier = '凶'; // 宜忌相当从忌（协纪等第「中」以下从忌不从宜）
  else if (no.length) tier = '平';
  else if (level !== '忌' && (yes.length >= 3 || (!dz.mapped && level === '上吉' && yes.length >= 2))) tier = '上吉';
  else tier = '次吉';
  // 婚嫁：填了双方生肖时直接看新人（1.20.0，D-0018）——冲、刑新人生肖封顶凶；婚凶年、妨翁姑等月降一等；
  // 《玉匣记》只作一票，不再一票否决。没填生肖时（今日撕页等）仍按旧法：玉匣记作忌的不高于「凶」。
  const hun = event === 'jiaqu' && couple?.bride && couple?.groom ? coupleChecks(f, couple) : null;
  if (event === 'jiaqu' && !hun && level === '忌' && TIERS.indexOf(tier) < TIERS.indexOf('凶')) tier = '凶';
  if (hun?.veto.length) tier = TIERS[Math.max(TIERS.indexOf(tier), TIERS.indexOf('凶'))];
  // 1.21.0：每一项各降一等（D-0019 第 5、6 条「各降一等」；1.20.0 时几项合降一等），降到「凶」为止
  else for (const _ of (hun?.minor ?? []).slice(relax)) tier = down(tier);
  // 相主扶山（D-0011 Y3、Y4）：否决项封顶「凶」；降等项降一等；命、山都有吉项且无忌项，升一等（只到上吉）。
  const xz = zhu && (zhu.gz || zhu.nv || zhu.shan || zhu.fen) ? xiangzhuOf(date, event, f, zhu) : null;
  if (xz && (xz.ming || xz.fushan)) {
    const i = TIERS.indexOf(tier);
    if (xz.veto.length) tier = TIERS[Math.max(i, TIERS.indexOf('凶'))];
    else if (xz.minor.length) tier = i <= TIERS.indexOf('平') ? TIERS[i + 1] : tier;
    // 1.23.0（H-04①，D-0020）：山重类（动土、修造等）以坐山为体，没填房子的不因本人生肖升等
    else if ((!xz.ming || xz.mingGood) && (xz.cls !== '山重' || (xz.fushan && xz.shanGood)) && (xz.mingGood || xz.shanGood) && (tier === '平' || tier === '次吉')) tier = TIERS[i - 1];
  }

  // 杨公忌日降一等（1.21.0，D-0019 第 2 条）；《协纪》卷三十六辨其为伪，白话里注明
  const ygj = baishiJi(f).some((w) => w.name === '杨公忌日');
  if (ygj) tier = down(tier);

  const big = BIG_DE.filter((s) => xj.jishen.includes(s));
  // 黄黑道用青龙起例（1.21.0，D-0019 第 1 条）；《玉匣记》建除口诀只在专项判语里用
  const hh = dayHuangHei(f).label;
  const xiu = XIU[f.xiu];
  const qx = (dz.books.find((b) => b.id === 'quxian')?.grade ?? '');
  // 排序键：越大越好，逐项比较（说宜减说忌的书数 → 等第 → 大吉神 → 吉神减凶神 → 臞仙 → 黄道 → 二十八宿 → 玉匣记上吉）。
  const key = [
    xz ? xz.score : 0,
    yes.length - no.length,
    -(grade ? DENG.indexOf(grade) : 0),
    big.length,
    xj.jishen.length - xj.xiongshen.length,
    /和/.test(qx) ? 2 : /宁/.test(qx) ? 1 : 0,
    hh === '黄道' ? 1 : 0,
    xiu?.luck === '吉' ? 1 : 0,
    level === '上吉' ? 1 : 0,
  ];
  const why = [
    `说宜：${yes.join('、') || '无'}；说忌：${no.join('、') || '无'}`,
    grade ? `协纪宜忌等第：${grade}${buyi ? '（诸事不宜）' : `（${dd.by.join('、')}）`}` : '协纪宜忌等第：不在表内（无等第表所列凶神）',
    ...(big.length ? [`大吉神：${big.join('、')}`] : []),
    `协纪吉神 ${xj.jishen.length}、凶神 ${xj.xiongshen.length}`,
    `${hh}${xiu ? `，${xiu.name}（${xiu.luck}）` : ''}`,
    ...(hun ? [...hun.veto, ...hun.minor] : []),
    ...(ygj ? ['杨公忌日，降一等（《协纪辨方书》卷三十六辨其为伪）'] : []),
  ];
  const xzOut = xz && (xz.ming || xz.fushan) ? { cls: xz.cls, veto: xz.veto, minor: xz.minor, good: xz.good, notes: xz.notes } : undefined;
  return { tier, key, yes, no, dengdi: grade, why, ...(xzOut ? { xz: xzOut } : {}) };
}

/**
 * 交节前按旧月看这一天（1.23.0 O-01，D-0020）：交节时刻落在这一天的时辰里时，节前按上一个月重判的综合等级，
 * 以及比按新月多犯的几条（《玉匣记》所忌、「我家」不宜、新人冲刑）。日子本身仍全天按新月（D-0006 不动），这里只给时辰与提醒用。
 * 婚嫁没填新人生肖的不算（返回 null）。
 */
export function beforeJieOf(date: string, event: EventId, zhu?: Zhu, couple?: Couple, f: DayFacts = dayFacts(date)) {
  const jie = jieInHours(date);
  if (!jie || (event === 'jiaqu' && !couple)) return null;
  const old = oldMonthFacts(f, jie.name);
  const zOf = (g: DayFacts) => {
    const j = judge(event, date, couple, g);
    return { j, z: zongheOf(date, event, j.level, g, duizhaoOf(date, event, g), zhu, couple) };
  };
  const now = zOf(f);
  const was = zOf(old);
  // 《玉匣记》所忌只取名目（「破日，安葬吉日所忌」→「破日」）；坐向一类说短些（葬事是坟，不说「房子」）
  const short = (s: string) => s.replace(/^房子坐向（(\S+)山）本月逢月三煞.*$/, '坐$1山逢月三煞').replace(/^本月月建(\S)冲房子坐向（(\S+)山）.*$/, '月建$1冲坐$2山').replace(/^房子坐向（(\S+)山）/, '坐$1山');
  const list = (x: typeof now) => [...x.j.ji.filter((s) => !s.includes('不在《')).map((s) => s.split(/[，：]/)[0]), ...(x.z.xz?.veto ?? []).map(short), ...(event === 'jiaqu' && couple ? coupleChecks(x.j.facts, couple).veto : [])];
  const more = [...new Set(list(was).filter((s) => !list(now).includes(s)))];
  return { jie, monthZhi: old.monthZhi, tier: was.z.tier, worse: TIERS.indexOf(was.z.tier) > TIERS.indexOf(now.z.tier), more };
}

