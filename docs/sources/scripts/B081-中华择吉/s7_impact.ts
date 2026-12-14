/**
 * B081《中华择吉》各条与现行判定逐条比对、算影响（S7）。只读现行代码，不改。
 * 跑法（仓库根目录；apps/huangli 先 npm install）：
 *   apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts docs/sources/scripts/B081-中华择吉/s7_impact.ts
 * 口径：2025-01-01～2028-12-31 共 1461 天，「事×日」用现行综合评级（zongheOf，不填我家）。
 *   本书说忌的：数「书忌而现行仍是上吉／次吉／平」的事×日；本书说宜的：数「书宜而现行是凶／大凶」的事×日。
 *   婚嫁要新人生肖、冲亡人命等要当事人，不在此算（候选表注明）。结果写进 docs/rules/candidates/B081-buqi.md。
 */
import { readFileSync } from 'node:fs';
import { dayFacts, judge, qifu, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { shichenOf } from '../../../../apps/huangli/server/shichen';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const Z = '子丑寅卯辰巳午未申酉戌亥';
const ja = JSON.parse(readFileSync('docs/sources/data/B081-jiaqu-anzang.json', 'utf8'));
const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const F = new Map(days.map((d) => [d, dayFacts(d)]));
const tierCache = new Map<string, string>();
const tier = (d: string, e: EventId) => {
  const k = d + e;
  if (!tierCache.has(k)) {
    const f = F.get(d)!;
    tierCache.set(k, zongheOf(d, e, judge(e, d, undefined, f).level, f).tier);
  }
  return tierCache.get(k)!;
};
const GOOD = new Set(['上吉', '次吉', '平']);
const ld = (f: DayFacts) => f.lunarDay;
const big = (f: DayFacts) => f.lunarMonthDays === 30;
const lm = (f: DayFacts) => Math.abs(f.lunarMonth);
type Rule = { id: string; name: string; side: '忌' | '宜'; events: EventId[]; hit: (f: DayFacts) => boolean };
const R: Rule[] = [
  { id: 'Q1', name: '祈福甲子日大吉（p220，与乙丑同条）', side: '宜', events: ['qifu'], hit: (f) => f.ganzhi === '甲子' },
  { id: 'Q2', name: '绝烟火日（p100：正五九丁卯、二六十甲子、三七十一癸酉、四八十二庚午）忌造房、安葬、移徙', side: '忌', events: ['xiuzao', 'anzang', 'banjia'],
    hit: (f) => ['丁卯', '甲子', '癸酉', '庚午'][(f.monthNo - 1) % 4] === f.ganzhi },
  { id: 'Q3', name: '红沙日（p99：孟月酉、仲月巳、季月丑）忌兴造、出行', side: '忌', events: ['xiuzao', 'dongtu', 'chuxing'], hit: (f) => '酉巳丑'[(f.monthNo - 1) % 3] === f.zhi },
  { id: 'Q4', name: '动土凶日六种（p97 三邻亡、宅蛇、八十二神、飞鹿三杀、鬼神尾造、保吕风）', side: '忌', events: ['dongtu', 'xiuzao'],
    hit: (f) => { const i = f.monthNo - 1; return '亥寅午'[i % 3] === f.zhi || '丑辰戌'[i % 3] === f.zhi || Z[(7 + i) % 12] === f.zhi || Z[(4 + i) % 12] === f.zhi || '申寅巳亥'[Math.floor(i / 3)] === f.zhi || '辰亥未未戌寅寅寅寅丑巳丑'[i] === f.zhi; } },
  { id: 'Q4a', name: '其中三邻亡日（孟月亥、仲月寅、季月午）', side: '忌', events: ['dongtu', 'xiuzao'], hit: (f) => '亥寅午'[(f.monthNo - 1) % 3] === f.zhi },
  { id: 'Q5', name: '大小犯土（p97：庚午至丙子、戊寅至甲申）忌动土', side: '忌', events: ['dongtu', 'xiuzao', 'pingji'],
    hit: (f) => ['庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥', '丙子', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未', '甲申'].includes(f.ganzhi) },
  { id: 'Q6', name: '往亡（p98）忌上任、远行、归家、求医', side: '忌', events: ['shangren', 'chuxing', 'banjia', 'qiuyi'], hit: (f) => '寅巳申亥卯午酉子辰未戌丑'[f.monthNo - 1] === f.zhi },
  { id: 'Q7', name: '四不祥（p98：初四、初七、十六、十九、廿八）忌上官赴任', side: '忌', events: ['shangren'], hit: (f) => [4, 7, 16, 19, 28].includes(ld(f)) },
  { id: 'Q8', name: '殡葬忌七宿（p169：角亢奎娄鬼牛星）', side: '忌', events: ['anzang', 'chubin', 'rulian'], hit: (f) => '角亢奎娄鬼牛星'.includes(f.xiu) },
  { id: 'Q9', name: '殡葬忌红沙（p169）', side: '忌', events: ['anzang', 'chubin'], hit: (f) => '酉巳丑'[(f.monthNo - 1) % 3] === f.zhi },
  { id: 'Q10', name: '水痕（p215 本书：大月二、七、十一、十七、廿二、三十；小月三、七、十二、廿六）忌行船、修池、穿井', side: '忌', events: ['xingchuan', 'kaitang', 'chuanjing', 'zaochuan'],
    hit: (f) => (big(f) ? [2, 7, 11, 17, 22, 30] : [3, 7, 12, 26]).includes(ld(f)) },
  { id: 'Q10a', name: '其中本书有、现行《玉匣记》水痕无的日（大月初二、廿二；小月——）', side: '忌', events: ['xingchuan', 'kaitang', 'chuanjing', 'zaochuan'],
    hit: (f) => big(f) && [2, 22].includes(ld(f)) },
  { id: 'Q11', name: '田痕（p215：大月初六、初八、二十、廿三；小月初八、十一、十二、十七、十九）忌播种', side: '忌', events: ['zaizhong', 'jingu', 'xiayang', 'zaihe'],
    hit: (f) => (big(f) ? [6, 8, 20, 23] : [8, 11, 12, 17, 19]).includes(ld(f)) },
  { id: 'Q12', name: '土痕（p216：大月初三、五、七、十五、十八；小月初一、二、六、廿二、廿六）忌动土', side: '忌', events: ['dongtu', 'pingji', 'xiuzao'],
    hit: (f) => (big(f) ? [3, 5, 7, 15, 18] : [1, 2, 6, 22, 26]).includes(ld(f)) },
  { id: 'Q13', name: '山痕（p216：大月初二、八、十二、十七、二十；小月初五、七、十四、十六、廿二、廿三）忌入山', side: '忌', events: ['famu'],
    hit: (f) => (big(f) ? [2, 8, 12, 17, 20] : [5, 7, 14, 16, 22, 23]).includes(ld(f)) },
  { id: 'Q14', name: '入山忌日（p216 引《酉阳杂俎》：大月三、十一、十五、十八、廿四、廿六、三十；小月一、五、十三、十六、廿六、廿八）', side: '忌', events: ['famu'],
    hit: (f) => (big(f) ? [3, 11, 15, 18, 24, 26, 30] : [1, 5, 13, 16, 26, 28]).includes(ld(f)) },
  { id: 'Q15', name: '十干日忌（p214–215 据《择吉会要》：乙栽植、丙修灶、丁剃头、己破土、辛合酱、壬开渠决水、癸词讼）', side: '忌', events: ['zaizhong', 'anzao', 'xiuchu', 'titou', 'dongtu', 'pochou', 'hejiang', 'kaigou', 'susong'],
    hit: (f) => false },
  { id: 'Q16', name: '十二支日忌（p215：丑冠带、寅祭祀、卯穿井、巳远行、午苫盖、未服药、申安床、酉宴会、亥嫁娶）', side: '忌', events: ['guanji', 'jisi', 'chuanjing', 'chuxing', 'gaiwu', 'qiuyi', 'anchuang', 'yanke'], hit: (f) => false },
  { id: 'Q17', name: '圣贤死日（p219：丙寅入学、丁酉会客、辛未服药、丁亥种五谷、庚申乘船）', side: '忌', events: ['ruxue', 'yanke', 'qiuyi', 'zaizhong', 'xingchuan'], hit: (f) => false },
  { id: 'Q18', name: '敦煌裁衣忌（p212、214、216–217：晦朔、春申夏酉秋未冬酉、丁巳、申日、八月六/十六/廿二、十月十日）', side: '忌', events: ['caiyi'],
    hit: (f) => ld(f) === 1 || ld(f) === f.lunarMonthDays || '申申申酉酉酉未未未酉酉酉'[f.monthNo - 1] === f.zhi || f.ganzhi === '丁巳' || f.zhi === '申' || (lm(f) === 8 && [6, 16, 22].includes(ld(f))) || (lm(f) === 10 && ld(f) === 10) },
  { id: 'Q19', name: '敦煌：巳午日不出财、未日不与人钱（p214）', side: '忌', events: ['jiechu'], hit: (f) => '巳午未'.includes(f.zhi) },
  { id: 'Q20', name: '仕宦忌正、五、九月上任（p217）', side: '忌', events: ['shangren', 'shoufeng'], hit: (f) => [1, 5, 9].includes(lm(f)) },
  { id: 'Q21', name: '五月忌盖屋（p217《荆楚岁时记》）', side: '忌', events: ['gaiwu'], hit: (f) => lm(f) === 5 },
  { id: 'Q22', name: '万事无成日（p248）', side: '忌', events: ['kaiye', 'qiyue', 'shangren', 'chuxing'],
    hit: (f) => ({ 1: [2, 11, 19, 27], 2: [2, 10, 18, 26], 3: [1, 9, 17, 25], 4: [4, 12, 21, 28], 5: [5, 13, 21, 29], 6: [6, 14, 22, 30] } as Record<number, number[]>)[((lm(f) - 1) % 6) + 1].includes(ld(f)) },
  { id: 'Q23', name: '各月实用安葬吉日（p173）', side: '宜', events: ['anzang'], hit: (f) => ja.anzang_jiri[MON[f.monthNo - 1]].includes(f.ganzhi) },
  { id: 'Q24', name: '建破日百事大凶，虽值吉神不可用（p133）', side: '忌', events: ['kaiye', 'banjia', 'xiuzao', 'anzang', 'chuxing', 'qiyue'], hit: (f) => f.jianchu === '建' || f.jianchu === '破' },
  { id: 'Q25', name: '探病凶日（p96：壬寅、壬午、庚午、甲寅、乙卯、己卯）——现行无「探病」入口，借求医就诊看', side: '忌', events: ['qiuyi'], hit: (f) => ['壬寅', '壬午', '庚午', '甲寅', '乙卯', '己卯'].includes(f.ganzhi) },
];
// 十干、十二支、圣贤死日按事配对
const PAIR: Record<string, [EventId, (f: DayFacts) => boolean][]> = {
  Q15: [['zaizhong', (f) => f.gan === '乙'], ['anzao', (f) => f.gan === '丙'], ['xiuchu', (f) => f.gan === '丙'], ['titou', (f) => f.gan === '丁'], ['dongtu', (f) => f.gan === '己'],
    ['pochou', (f) => f.gan === '己'], ['hejiang', (f) => f.gan === '辛'], ['kaigou', (f) => f.gan === '壬'], ['susong', (f) => f.gan === '癸']],
  Q16: [['guanji', (f) => f.zhi === '丑'], ['jisi', (f) => f.zhi === '寅'], ['chuanjing', (f) => f.zhi === '卯'], ['chuxing', (f) => f.zhi === '巳'], ['gaiwu', (f) => f.zhi === '午'],
    ['qiuyi', (f) => f.zhi === '未'], ['anchuang', (f) => f.zhi === '申'], ['yanke', (f) => f.zhi === '酉']],
  Q17: [['ruxue', (f) => f.ganzhi === '丙寅'], ['yanke', (f) => f.ganzhi === '丁酉'], ['qiuyi', (f) => f.ganzhi === '辛未'], ['zaizhong', (f) => f.ganzhi === '丁亥'], ['xingchuan', (f) => f.ganzhi === '庚申']],
};
const out: string[] = [];
for (const r of R) {
  const pairs: [EventId, (f: DayFacts) => boolean][] = PAIR[r.id] ?? r.events.map((e) => [e, r.hit]);
  let hits = 0, diff = 0;
  const per: string[] = [];
  for (const [e, h] of pairs) {
    let eh = 0, ed = 0;
    for (const d of days) {
      const f = F.get(d)!;
      if (!h(f)) continue;
      eh++;
      const t = tier(d, e);
      if (r.side === '忌' ? GOOD.has(t) : !GOOD.has(t)) ed++;
    }
    hits += eh; diff += ed;
    per.push(`${e} ${ed}/${eh}`);
  }
  out.push(`${r.id}｜${r.name}｜${r.side}｜书${r.side}的事×日 ${hits}，现行${r.side === '忌' ? '仍可用（上吉/次吉/平）' : '判凶/大凶'} ${diff}｜${per.join('，')}`);
}
// 祈福甲子：现行专项判语
const jz = days.find((d) => F.get(d)!.ganzhi === '甲子')!;
out.push(`Q1a｜现行 qifu(${jz} 甲子)＝${qifu(F.get(jz)!).verdict}；判定等级 ${judge('qifu', jz).level}；综合 ${tier(jz, 'qifu')}`);
// 大殓吉时 vs 现行入殓时辰
let dlTot = 0, dlBad = 0, dlGood = 0;
for (const d of days) {
  const f = F.get(d)!;
  const want: string[] = ja.dalian_hours[f.ganzhi];
  const hs = shichenOf(d, 'rulian').hours;
  for (const z of want) {
    const h = hs.find((x) => x.zhi === z)!;
    dlTot++;
    if (h.verdict === '凶' || h.verdict === '大凶') dlBad++;
    else if (h.verdict === '大吉' || h.verdict === '吉') dlGood++;
  }
}
out.push(`Q26｜逐日大殓吉时（p171–172）vs 现行入殓十二时辰：书列吉时 ${dlTot} 个（四年），现行判吉/大吉 ${dlGood}，判凶/大凶 ${dlBad}`);
// 大殓吉时逐日与现行《永吉通书》卷十三 DALIAN（yuxiaji.ts 内常量，未导出，按源码文本读）逐日比
const dlSrc = /const DALIAN[^=]*= Object\.fromEntries\('([^']+)'/.exec(readFileSync('apps/huangli/server/yuxiaji.ts', 'utf8'))![1];
const DL: Record<string, string> = Object.fromEntries(dlSrc.split(' ').map((x) => [x.slice(0, 2), x.slice(2)]));
const dlDiff = Object.keys(DL).filter((g) => [...DL[g]].sort().join('') !== [...(ja.dalian_hours[g] as string[])].sort().join(''));
out.push(`Q27｜大殓吉时 本书 vs 现行 DALIAN（《永吉通书》）：60 日中不同 ${dlDiff.length} 日：${dlDiff.map((g) => `${g} 书${ja.dalian_hours[g].join('')}／永吉${DL[g]}`).join('；')}`);
console.log(out.join('\n'));
