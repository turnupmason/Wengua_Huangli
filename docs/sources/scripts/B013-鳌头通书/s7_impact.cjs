// B013 S7：B013-buqi.md 各候选的影响天数（2026-01-01 至 2035-12-31 十年逐日数，取年均）。
// 月一律节气月（立春起寅月＝1），日干支、农历月日、节气取 lunar-javascript 1.7.7（与 app 同库）。
// 用法（仓库根）：node docs/sources/scripts/B013-鳌头通书/s7_impact.cjs
const path = require('path');
const { Solar } = require(path.resolve('apps/huangli/node_modules/lunar-javascript'));
const D = (f) => require(path.resolve('docs/sources/data/' + f));
const V3 = D('B013-v3-jiri.json').用事, V4 = D('B013-v4-jiri.json'), V5 = D('B013-v5-jiri.json').表, M6 = D('B013-v6-months.json').months;
const Z = '子丑寅卯辰巳午未申酉戌亥';
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const DAYS = Object.keys(M6[0].byLunarDay);
const months = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [MN.indexOf(k) + 1, new Set([...(v.主 || []), ...(v.外 || [])])]));
const chengfu = months(V5.find((x) => x.篇名 === '逐月成服吉日').months);
const zuolan = months(V3.find((x) => x.用事.startsWith('小兒坐欄')).逐月);
const muyu = new Set(V3.find((x) => x.用事.startsWith('洗頭沐浴')).吉日);
const chaiwu = new Set(V4.通用吉日['拆屋吉日'].日);
const ZHONGSANG = '甲乙戊丙丁己庚辛戊壬癸己', ZS_BOOK = '甲乙己丙丁己庚辛己壬癸己';
const YANGCUO = ['甲寅', '乙卯', '甲辰', '丁巳', '丙午', '丁未', '庚申', '辛酉', '庚戌', '癸亥', '壬子', '癸丑'];
const YINCUO = ['庚戌', '辛酉', '庚申', '丁未', '丙午', '丁巳', '甲辰', '乙卯', '甲寅', '癸丑', '壬子', '癸亥'];
const SIFEI = [['庚申', '辛酉'], ['壬子', '癸亥'], ['甲寅', '乙卯'], ['丙午', '丁巳']];
const SHOUSI = '戌辰亥巳子午丑未寅申卯酉';
const SHANGSHUO = { 甲: '癸亥', 乙: '己巳', 丙: '乙亥', 丁: '辛巳', 戊: '丁亥', 己: '癸巳', 庚: '己亥', 辛: '乙巳', 壬: '辛亥', 癸: '丁巳' };
const YIHOU = '子午丑未寅申卯酉辰戌巳亥', XUSHI = '丑未寅申卯酉辰戌巳亥午子', TIANXI = '戌亥子丑寅卯辰巳午未申酉';
const XIANCHI = '卯子酉午卯子酉午卯子酉午';
// 卷六逐日表的赤口（按农历月日）
const chikou = M6.map((m) => new Set(Object.entries(m.byLunarDay).filter(([, v]) => v.includes('赤口')).map(([k]) => DAYS.indexOf(k) + 1)));
// B13-07：宜忌同列、象吉定为忌栏衍文的格（月序号, 干支, 事）
const B07 = [[2, '己丑', '祭祀'], [4, '丁卯', '穿井'], [4, '辛卯', '栽种'], [5, '辛未', '安葬'], [6, '丙寅', '上官'], [6, '庚申', '动土'], [7, '癸未', '出行'],
  [7, '甲午', '出行'], [7, '甲午', '牧养'], [7, '丙辰', '上梁'], [8, '丁丑', '牧养'], [8, '甲申', '交易'], [8, '辛亥', '移徙'], [9, '辛卯', '嫁娶']];
// 三伏：夏至后第三庚日起（初伏），至立秋后第一庚日起算的末伏十日止
const FU = [];
for (let y = 2026; y <= 2035; y++) {
  const t = Solar.fromYmd(y, 7, 1).getLunar().getJieQiTable();
  let d = t['夏至'], n = 0; while (n < 3) { d = d.next(1); if (d.getLunar().getDayGan() === '庚') n++; }
  let e = t['立秋']; while (e.getLunar().getDayGan() !== '庚') e = e.next(1);
  FU.push([d.toYmd(), e.next(9).toYmd()]);
}
const cnt = {}; const add = (k) => (cnt[k] = (cnt[k] || 0) + 1);
let s = Solar.fromYmd(2026, 1, 1); const end = Solar.fromYmd(2035, 12, 31);
while (s.toYmd() <= end.toYmd()) {
  const l = s.getLunar();
  const gz = l.getDayInGanZhiExact(), gan = gz[0], zhi = gz[1];
  const mz = l.getMonthZhiExact(); const m = (Z.indexOf(mz) - 2 + 12) % 12 + 1;
  const lm = Math.abs(l.getMonth()), ld = l.getDay();
  const yg = l.getYearGanExact();
  const ymd = s.toYmd(); const inFu = FU.some(([a, b]) => ymd >= a && ymd <= b);
  const ck = chikou[lm - 1]?.has(ld);
  const ZS = ZHONGSANG[m - 1] === gan, ZSB = ZS_BOOK[m - 1] === gan;
  const cuo = YANGCUO[m - 1] === gz || YINCUO[m - 1] === gz;
  if (chengfu[m]?.has(gz)) { add('成服日表'); if (ZS || zhi === '巳' || zhi === '亥' || cuo) add('B13-01 成服日表内逢重丧／重复／阴阳错'); }
  if (muyu.has(gz)) { add('沐浴日表'); if (inFu) add('B13-02 沐浴日表内逢三伏'); }
  const yan = '除满定执危成开'.includes(l.getZhiXing()) ; // 建除
  if (yan) { if (SHANGSHUO[yg] === gz) add('B13-03 铺筵宜日逢上朔'); if (ck) add('B13-03 铺筵宜日逢赤口（卷六）'); }
  if (YIHOU[m - 1] === zhi || XUSHI[m - 1] === zhi || TIANXI[m - 1] === zhi) add('B13-04 逢益后／续世／天喜（毛数）');
  if (ck) add('B13-05/13 赤口日（卷六逐日表）');
  if (XIANCHI[m - 1] === zhi) add('B13-05 咸池日');
  if (B07.some(([mm, g]) => mm === m && g === gz)) add('B13-07 宜忌同列格（14 格）出现');
  if (m === 1 && gz === '癸丑') add('B13-08 正月癸丑');
  if (zuolan[m]?.has(gz)) { add('坐栏日表'); if (SIFEI[Math.floor((m - 1) / 3)].includes(gz) || SHOUSI[m - 1] === zhi) add('B13-11 坐栏日表内逢四废／受死'); }
  if (ZS !== ZSB) add('B13-12 重丧三九月戊／己两说不同之日');
  if (chaiwu.has(gz) && ck) add('B13-13 拆屋日表内逢赤口');
  s = s.next(1);
}
for (const [k, v] of Object.entries(cnt).sort()) console.log(`${k}：十年 ${v} 天，年均 ${(v / 10).toFixed(1)}`);
