/**
 * 综合评级与排序（规则集 1.13.0 起；决策记录 docs/decisions/0008-zonghe.md、0010-zonghe-liujia.md）。
 * 六票合看定等级（1.14.0，D-0010）：玉匣记专项、协纪（与诹吉便览合一票）、鳌头、臞仙逐月吉凶日、董公、历学会通；
 * 同一等级内依说宜减说忌的书数、《协纪辨方书》卷十「宜忌等第表」、大吉神、吉凶神数、臞仙等级、黄道、二十八宿依次比较排先后。
 */
import { duizhaoOf } from './duizhao';
import { xiangzhuOf, type Zhu } from './xiangzhu';
import { XIU, coupleChecks, dayFacts, huangHei, type DayFacts } from './yuxiaji';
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

/** 当日在协纪等第表中的等第（多项并见取最重；都不在表中为 null）。 */
export function dengdiOf(monthNo: number, jianchu: string, xiongshen: string[]): { grade: string | null; by: string[] } {
  const keys = [`${jianchu}日`, ...xiongshen].filter((k) => DENGDI[k]);
  if (!keys.length) return { grade: null, by: [] };
  const worst = Math.max(...keys.map((k) => DENG.indexOf(DENGDI[k][monthNo - 1])));
  return { grade: DENG[worst], by: keys.filter((k) => DENG.indexOf(DENGDI[k][monthNo - 1]) === worst) };
}

/** level：该日《玉匣记》专项判定；dz：该事的诸书对照。 */
/** zhu：事主生年干支与住宅坐山（1.15.0 相主扶山，D-0011）；没填照六票评级。 */
export function zongheOf(date: string, event: EventId, level: Level, f: DayFacts = dayFacts(date), dz: AlmanacDuizhao = duizhaoOf(date, event, f), zhu?: Zhu, couple?: Couple): AlmanacZonghe {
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
  else if (hun?.minor.length && TIERS.indexOf(tier) <= TIERS.indexOf('平')) tier = TIERS[TIERS.indexOf(tier) + 1];
  // 相主扶山（D-0011 Y3、Y4）：否决项封顶「凶」；降等项降一等；命、山都有吉项且无忌项，升一等（只到上吉）。
  const xz = zhu && (zhu.gz || zhu.shan || zhu.fen) ? xiangzhuOf(date, event, f, zhu) : null;
  if (xz && (xz.ming || xz.fushan)) {
    const i = TIERS.indexOf(tier);
    if (xz.veto.length) tier = TIERS[Math.max(i, TIERS.indexOf('凶'))];
    else if (xz.minor.length) tier = i <= TIERS.indexOf('平') ? TIERS[i + 1] : tier;
    else if ((!xz.ming || xz.mingGood) && (!(xz.fushan && xz.cls === '山重') || xz.shanGood) && (xz.mingGood || xz.shanGood) && (tier === '平' || tier === '次吉')) tier = TIERS[i - 1];
  }

  const big = BIG_DE.filter((s) => xj.jishen.includes(s));
  const hh = huangHei(f.jianchu).label;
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
  ];
  const xzOut = xz && (xz.ming || xz.fushan) ? { cls: xz.cls, veto: xz.veto, minor: xz.minor, good: xz.good, notes: xz.notes } : undefined;
  return { tier, key, yes, no, dengdi: grade, why, ...(xzOut ? { xz: xzOut } : {}) };
}

