// B043《禽星易见》择日相关条目 × 2025-01-01～2028-12-31 逐日计数（S7 影响天数）＋ 七元起点与 lunar-javascript 核对（S5）。
// 运行（仓库根目录）：node "docs/sources/scripts/B043-禽星易见/B043-impact.cjs"
// 只读 apps/huangli/node_modules/lunar-javascript，不改任何文件；结果打印到屏幕，抄入 docs/rules/candidates/B043-buqi.md 与盘点。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
const path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const { Solar } = require(path.join(ROOT, 'apps/huangli/node_modules/lunar-javascript'));

const X = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GAN = '甲乙丙丁戊己庚辛壬癸';
const JZ = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const HEAD = '虚奎毕鬼翼氐箕';
const mod = (a, n) => ((a % n) + n) % n;
const FUDUAN = { 子: '虚', 丑: '斗', 寅: '室', 卯: '女', 辰: '箕', 巳: '房', 午: '角', 未: '张', 申: '鬼', 酉: '觜', 戌: '胃', 亥: '壁' };

// ---- 1. 七元与值日宿：1900–2100 每个甲子日的值日宿必为「虚奎毕鬼翼氐箕」之一，且逐元递进
{
  let s = Solar.fromYmd(1900, 1, 1), n = 0, bad = 0, prev = null;
  const end = Solar.fromYmd(2100, 12, 31);
  while (s.isBefore(end)) {
    const l = s.getLunar();
    if (l.getDayInGanZhi() === '甲子') {
      const h = l.getXiu(); const k = HEAD.indexOf(h);
      if (k < 0 || (prev !== null && k !== (prev + 1) % 7)) bad++;
      prev = k; n++;
    }
    s = s.next(1);
  }
  console.log(`七元核对：1900–2100 甲子日 ${n} 个，值日宿不在七元首或不按一至七元递进 ${bad} 个`);
  const a = Solar.fromYmd(2026, 10, 17).getLunar();
  console.log(`锚点：2026-10-17 ${a.getDayInGanZhi()} 值${a.getXiu()} → 第${HEAD.indexOf(a.getXiu()) + 1}元（today-extra.ts qiYuan 同）`);
}

// ---- 2. 2025–2028 逐日
const SHIE_YXJ = { 甲己: { 3: ['戊戌'], 7: ['癸亥'], 10: ['丙申'], 12: ['丁亥'] }, 乙庚: { 4: ['壬申'], 9: ['乙巳'] }, 丙辛: { 3: ['辛巳'], 9: ['庚辰'], 10: ['甲辰'] }, 戊癸: { 6: ['己丑'] }, 丁壬: {} };
const SHIE13 = '甲辰 乙巳 壬申 丙申 丁亥 庚辰 戊戌 癸亥 辛巳 己丑 丙子 己亥 丁丑'.split(' ');
const HT = { 1: '房星娄', 2: '虚室亢', 3: '星鬼室', 4: '房参虚', 5: '鬼翼觜', 6: '尾鬼星', 7: '昴觜虚牛', 8: '危娄尾星', 9: '昴娄房', 10: '亢翼娄室觜', 11: '翼鬼室虚', 12: '亢鬼昴房' };
const TY_XIU = ['尾', '室鬼', '翼', '参觜']; // 正五九、二六十、三七十一、四八十二（按宿）
const TY_ZHI = ['寅', '亥未', '巳', '申']; // 按地支
const SIJI = '箕轸参壁'; // 春夏秋冬
const DABAI = '轸氐室虚鬼壁张';
const ANJIN7 = '鬼房星虚翼觜亢'; // 本书原文（四虚；七取亢）
const ANJIN7_ALT = '鬼房星尾翼觜角'; // 四作虎（鳌头、择吉术），七取角
const JIELU12 = '氐房心虚室奎娄昴觜鬼柳参';
const RIJIA = { 甲: '星', 乙: '星', 丙: '鬼', 丁: '鬼', 戊: '娄', 己: '娄', 庚: '危', 辛: '危', 壬: '翼', 癸: '翼' };
const GUI = { 日: '午', 月: '寅', 火: '巳', 水: '申', 金: '辰', 木: '未', 土: '卯' };
const JIAOSHANG = '午巳辰卯寅丑子亥戌酉申未'; // 正月起午逆行（段 210）
const YAO = (x) => '木金土日月火水'[X.indexOf(x) % 7];

const C = {}; const inc = (k) => (C[k] = (C[k] || 0) + 1);
let days = 0, hours = 0;
let s = Solar.fromYmd(2025, 1, 1);
const end = Solar.fromYmd(2028, 12, 31);
while (!s.isAfter(end)) {
  const l = s.getLunar();
  const gz = l.getDayInGanZhi(); const zhi = gz[1]; const xiu = l.getXiu();
  const jm = mod(ZHI.indexOf(l.getMonthZhi()) - 2, 12) + 1; // 节气月 寅=1
  const lm = Math.abs(l.getMonth()); const ld = l.getDay();
  const gzi = JZ.indexOf(gz);
  const head = X[mod(X.indexOf(xiu) - gzi, 28)]; const yuan = HEAD.indexOf(head);
  days++;
  // 横天伏断
  if (HT[jm].includes(xiu)) inc('横天伏断·节气月·龙=亢');
  if (HT[lm].includes(xiu)) inc('横天伏断·农历月·龙=亢');
  if (HT[jm].replace('亢', '角').includes(xiu)) inc('横天伏断·节气月·龙=角');
  // 天影日
  const g = (jm - 1) % 4, gl = (lm - 1) % 4;
  if (TY_XIU[g].includes(xiu)) inc('天影日·节气月·按宿');
  if (TY_ZHI[g].includes(zhi)) inc('天影日·节气月·按地支');
  if (TY_XIU[gl].includes(xiu)) inc('天影日·农历月·按宿');
  // 十恶大败
  const grp = Object.keys(SHIE_YXJ).find((k) => k.includes(l.getYearGanByLiChun()));
  const cur = (SHIE_YXJ[grp][jm] || []).includes(gz);
  const b43 = SHIE13.includes(gz);
  if (cur) inc('十恶·现行玉匣记'); if (b43) inc('十恶·本书13日'); if (b43 && !cur) inc('十恶·本书有现行无'); if (cur && !b43) inc('十恶·现行有本书无');
  // 太白、毕宿、暗金、伏断
  if ('奎娄角亢'.includes(xiu)) inc('入太白·奎娄角亢');
  if ('斗女鬼牛'.includes(xiu)) inc('入太白·斗女鬼牛');
  if ('奎娄角亢斗女鬼牛'.includes(xiu) && !'角亢奎娄鬼牛星'.includes(xiu)) inc('入太白八宿·不在现行QIXING(斗女)');
  if (xiu === '毕' && lm === 6 && ld === 16 && l.getMonth() > 0) inc('毕宿六月十六');
  if (xiu === '毕' && jm === 6 && ld === 16) inc('毕宿六月十六·节气月');
  if (SIJI[Math.floor((jm - 1) / 3)] === xiu) inc('四季暗金煞(日禽)');
  if (DABAI[yuan] === xiu) inc('七元大败煞(日禽)');
  if (ANJIN7[yuan] === xiu) inc('七元暗金煞(日禽,原文)');
  if (ANJIN7_ALT[yuan] === xiu) inc('七元暗金煞(日禽,四虎七角)');
  if ('亢牛娄鬼'.includes(xiu)) inc('暗金(日禽亢牛娄鬼)');
  if (FUDUAN[zhi] === xiu) inc('伏断日');
  // 时辰
  for (let h = 0; h < 12; h++) {
    hours++;
    const tq = X[mod(X.indexOf(xiu) + 11 * gzi + h, 28)];
    const hg = GAN[mod((GAN.indexOf(gz[0]) % 5) * 2 + h, 10)];
    if (hg === '壬' || hg === '癸') { inc('截路·时干壬癸(现行)'); if (JIELU12.includes(tq)) inc('截路·禽书(壬癸且时禽12宿)'); }
    if (RIJIA[gz[0]] === tq) inc('日家时煞(时)');
    if (GUI[YAO(xiu)] === ZHI[h]) inc('禽星贵人时');
    if (FUDUAN[ZHI[h]] === tq) inc('伏断时');
    if ('亢牛娄鬼'.includes(tq)) inc('暗金时');
    // 时禽两法：本书「倒指」（每元从元首重起）与《鳌头》卷十书页 943–945、《剋择讲义》书页 628 的「连续」（子时起宿只看日禽七曜：日虚月鬼火箕水毕木氐金奎土翼）
    const tqLian = X[mod(X.indexOf('虚鬼箕毕氐奎翼'['日月火水木金土'.indexOf(YAO(xiu))]) + h, 28)];
    if (tq !== tqLian) inc('时禽·本书倒指与鳌头连续不同(时)');
    // 交伤流血（《鳌头》书页 963 读法：本月起支作子时，顺数到用时，落子午卯酉）
    if ('子午卯酉'.includes(ZHI[mod(ZHI.indexOf(JIAOSHANG[jm - 1]) + h, 12)])) inc('交伤流血时(鳌头读法)');
  }
  { const tq0 = X[mod(X.indexOf(xiu) + 11 * gzi, 28)], l0 = '虚鬼箕毕氐奎翼'['日月火水木金土'.indexOf(YAO(xiu))]; if (tq0 !== l0) inc('时禽·两法不同(日)'); }
  s = s.next(1);
}
console.log(`2025-01-01～2028-12-31 共 ${days} 天、${hours} 个时辰`);
for (const [k, v] of Object.entries(C)) console.log(`${k}\t${v}`);
