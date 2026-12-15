// B072《簠簋内传》上册：本书择日条对现行综合评级（yuxiaji-compat@1.29.0 基线）的影响天数逐日实算（S7）。只读，不改 apps/huangli。
// 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts --root . "docs/sources/scripts/B072-簠簋内传/impact.ts"
// 算法：读 apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.29.0.json 的 zonghe（A 上吉 B 次吉 P 平 X 凶 Z 大凶；婚嫁取不填生肖的 zonghe.jiaqu），
//   2025-01-01～2028-12-31 共 1461 天；按 dayFacts 取节月（交节当天按新月）、日干支、建除、农历月日。
//   每条候选＝「本书说某事在某些日子凶／不用」：触发天数＝本书条件成立的天数；可选天数＝其中现行综合等级为上吉、次吉、平（A/B/P）的天数，即若照本书改作凶会变的天数。
//   「万事」类按 116 个入口（115 个 zonghe＋婚嫁）逐个数，报「事×日」合计与婚嫁、搬家、开业、安葬四件。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dayFacts, isQiWang, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';

const root = process.cwd();
const B = JSON.parse(readFileSync(path.join(root, 'apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.29.0.json'), 'utf8'));
const data = JSON.parse(readFileSync(path.join(root, 'docs/sources/data/B072-futsuki.json'), 'utf8'));
const M = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => G[i % 10] + Z[i % 12]);
const row = (v: Record<string, string | string[]>) => M.map((m) => (Array.isArray(v[m]) ? (v[m] as string[]).join('') : String(v[m])));

// —— 日子 ——
const days: { date: string; f: DayFacts; tier: Record<string, string> }[] = [];
const ZH: Record<string, Record<string, string>> = B.zonghe;
// 婚嫁不在 zonghe 里，按 zongheJiaqu 三对示例新人（子寅、卯酉、未辰）合成：任一对为 A/B/P 记作 P（可选），否则 X
const ZJ: Record<string, Record<string, string>> = B.zongheJiaqu;
ZH.jiaqu = Object.fromEntries(Object.keys(ZH.chuxing).map((mo) => [mo, [...ZH.chuxing[mo]].map((_, i) => (Object.values(ZJ).some((c) => 'ABP'.includes(c[mo][i])) ? 'P' : 'X')).join('')]));
const EV = Object.keys(ZH);
for (let y = 2025; y <= 2028; y++)
  for (let m = 1; m <= 12; m++) {
    const mo = `${y}-${String(m).padStart(2, '0')}`;
    const n = ZH.chuxing[mo].length;
    for (let d = 1; d <= n; d++) {
      const date = `${mo}-${String(d).padStart(2, '0')}`;
      days.push({ date, f: dayFacts(date), tier: Object.fromEntries(EV.map((e) => [e, ZH[e][mo][d - 1]])) });
    }
  }
console.assert(days.length === 1461, `天数 ${days.length}`);
console.assert(EV.length === 116, `入口 ${EV.length}`);
const OK = new Set(['A', 'B', 'P']);

// —— 本书表 ——
const mrow = (k: string, sub?: string) => row(sub ? data[k].data[sub] : data[k].data);
const mz = (vals: string[]) => (f: DayFacts) => vals[f.monthNo - 1].includes(f.zhi);
const lm = (f: DayFacts) => Math.abs(f.lunarMonth);
const isHui = (f: DayFacts) => f.lunarDay === f.lunarMonthDays;
// 大寒前后最近辰日（同距取前）＝腊日
const laDays = new Set<string>();
for (const y of [2025, 2026, 2027, 2028]) {
  const dh = days.find((x) => x.date.startsWith(`${y}-01`) && x.f.jieqi === '大寒');
  if (!dh) continue;
  const i = days.indexOf(dh);
  for (let k = 0; k <= 6; k++) {
    const a = days[i - k], b = days[i + k];
    if (a && a.f.zhi === '辰') { laDays.add(a.date); break; }
    if (b && b.f.zhi === '辰') { laDays.add(b.date); break; }
  }
}
const chikou = data['赤口日'].data, chishe = data['赤舌日'].data, bucj = data['不成就日'].data;
const firstSeq = (start: number, step: number, f: DayFacts) => f.lunarDay >= start && (f.lunarDay - start) % step === 0;
const tianyiSky = (f: DayFacts) => { const i = JZ.indexOf(f.ganzhi); return i >= 29 && i <= 44; }; // 癸巳至戊申十六日
const fu = mrow('复日');

type Cand = { id: string; name: string; hit: (f: DayFacts) => boolean; events: string[] | 'all'; except?: string[] };
const ALL = 'all' as const;
const C: Cand[] = [
  // 十干（p14R–15L）
  { id: 'C01', name: '甲乙日忌纳财、开仓、伐木、针灸疗病', hit: (f) => '甲乙'.includes(f.gan), events: ['shoucai', 'rucang', 'famu', 'qiuyi'] },
  { id: 'C02', name: '丙丁日忌立家、祭灶、移徙、五谷种、求财、剃小儿发、裁缝、灸、入部、祝言、乘船、掘井、治病', hit: (f) => '丙丁'.includes(f.gan), events: ['xiuzao', 'jizao', 'banjia', 'zaizhong', 'shoucai', 'titai', 'caiyi', 'qiuyi', 'shangren', 'jiaqu', 'xingchuan', 'chuanjing'] },
  { id: 'C03', name: '戊己日忌筑城郭、涂壁、立柱、掘井、葬礼（鼇头：只指土葬）、疗病、造作、求财；裁衣凶', hit: (f) => '戊己'.includes(f.gan), events: ['zhuqiang', 'nibi', 'shuzhu', 'chuanjing', 'anzang', 'qiuyi', 'xiuzao', 'shoucai', 'caiyi'] },
  { id: 'C04', name: '庚辛日忌求六畜、买眷属求养子、裁衣、造酒、针灸、出行、五谷取初、屋立、厩造', hit: (f) => '庚辛'.includes(f.gan), events: ['maima', 'maoniu', 'maizhu', 'maiqin', 'yangzi', 'caiyi', 'zaojiu', 'qiuyi', 'chuxing', 'gehe', 'xiuzao', 'majiu'] },
  { id: 'C05', name: '壬癸日忌掘井、架桥、乘船初、染衣；裁衣凶', hit: (f) => '壬癸'.includes(f.gan), events: ['chuanjing', 'xiuqiao', 'xingchuan', 'ranbu', 'caiyi'] },
  // 十二支（p15L–17R）
  { id: 'C06', name: '子日忌屋造、藏立、纳财、藏开、嫁娶、移徙、五谷取初', hit: (f) => f.zhi === '子', events: ['xiuzao', 'cangku', 'shoucai', 'rucang', 'jiaqu', 'banjia', 'gehe'] },
  { id: 'C07', name: '丑日一切万事不用', hit: (f) => f.zhi === '丑', events: ALL },
  { id: 'C08', name: '寅日忌裁衣、染衣、嫁娶、山猎', hit: (f) => f.zhi === '寅', events: ['caiyi', 'ranbu', 'jiaqu', 'diaoyu'] },
  { id: 'C09', name: '卯日忌嫁娶、穿井', hit: (f) => f.zhi === '卯', events: ['jiaqu', 'chuanjing'] },
  { id: 'C10', name: '辰日忌乘船始、家造、柱立', hit: (f) => f.zhi === '辰', events: ['xingchuan', 'xiuzao', 'shuzhu'] },
  { id: 'C11', name: '巳日忌出行回国、家造', hit: (f) => f.zhi === '巳', events: ['chuxing', 'xiuzao'] },
  { id: 'C12', name: '午日忌求财', hit: (f) => f.zhi === '午', events: ['shoucai'] },
  { id: 'C13', name: '未日万事不吉', hit: (f) => f.zhi === '未', events: ALL },
  { id: 'C14', name: '酉日忌嫁娶', hit: (f) => f.zhi === '酉', events: ['jiaqu'] },
  { id: 'C15', name: '戌日宜出仕、对面、嫁娶、诸役，余事凶', hit: (f) => f.zhi === '戌', events: ALL, except: ['shangren', 'jiaqu', 'shoufeng'] },
  // 十二客（建除，p17R–18R）
  { id: 'C16', name: '危日、闭日万事不用', hit: (f) => f.jianchu === '危' || f.jianchu === '闭', events: ALL },
  { id: 'C17', name: '建日只宜发起建立，余凶', hit: (f) => f.jianchu === '建', events: ALL, except: ['xiuzao', 'dongtu', 'zhuangxiu', 'kaiye', 'shangliang', 'shuzhu', 'gaiwu', 'pingji', 'dingsang', 'jiama'] },
  { id: 'C18', name: '除日只宜扫除、疗病、灸、精进沐浴，余凶', hit: (f) => f.jianchu === '除', events: ALL, except: ['qiuyi', 'muyu'] },
  { id: 'C19', name: '破日只宜合战、山海猎、破屋，余凶', hit: (f) => f.jianchu === '破', events: ALL, except: ['diaoyu', 'chaiwu'] },
  // 日神（p19L–23R）
  { id: 'C20', name: '复日（每月两干）、重日（巳亥）嫁娶结婚凶', hit: (f) => fu[f.monthNo - 1].includes(f.gan) || '巳亥'.includes(f.zhi), events: ['jiaqu'] },
  { id: 'C21', name: '复日「恶事凶」：本书第二干（现行重丧不含）安葬', hit: (f) => fu[f.monthNo - 1].includes(f.gan) && f.gan !== '甲乙戊丙丁己庚辛戊壬癸己'[f.monthNo - 1], events: ['anzang', 'chubin', 'rulian'] },
  { id: 'C22', name: '九坎洗濯、针灸凶', hit: mz(mrow('九坎日')), events: ['muyu', 'qiuyi'] },
  { id: 'C23', name: '血忌人马不取血', hit: mz(mrow('血忌日')), events: ['qiuyi'] },
  { id: 'C24', name: '五贫、八贫、灭食刈取收获不作', hit: (f) => [mrow('五贫日'), mrow('八贫日'), mrow('灭食日')].some((r) => r[f.monthNo - 1] === f.zhi), events: ['gehe'] },
  { id: 'C25', name: '受死万事不吉', hit: mz(mrow('受死日')), events: ALL },
  { id: 'C26', name: '三个恶日（大祸、狼藉、灭门）万事不用', hit: (f) => ['大祸日', '狼藉日', '灭门日'].some((k) => mrow('三个恶日', k)[f.monthNo - 1] === f.zhi), events: ALL },
  { id: 'C27', name: '无翘嫁娶凶', hit: mz(mrow('无翘日')), events: ['jiaqu'] },
  { id: 'C28', name: '厌、厌对出行、出仕、嫁娶凶', hit: (f) => mrow('厌日')[f.monthNo - 1] === f.zhi || mrow('厌对日')[f.monthNo - 1] === f.zhi, events: ['chuxing', 'shangren', 'jiaqu'] },
  { id: 'C29', name: '天一在天上十六日（癸巳—戊申）迁家、犯土、造作、破屋、嫁娶厌之', hit: tianyiSky, events: ['banjia', 'dongtu', 'zhuangxiu', 'xiuzao', 'chaiwu', 'jiaqu'] },
  { id: 'C29b', name: '天一在天上十六日：产妇所厌（＝协纪（B007-p110-153 page 151） 日游神在房内，星历考原安置产室忌游神）', hit: tianyiSky, events: ['anchuang'] },
  { id: 'C30', name: '归忌、往亡（入节后第 n 日）出行、归宅专凶', hit: (f) => '丑寅子'[(f.monthNo - 1) % 3] === f.zhi || isQiWang(f), events: ['chuxing', 'banjia'] },
  { id: 'C31', name: '十死一生、不弔人出死人、葬礼凶', hit: (f) => mrow('十死一生日')[f.monthNo - 1] === f.zhi || mrow('不弔人日')[f.monthNo - 1] === f.zhi, events: ['anzang', 'chubin', 'rulian'] },
  { id: 'C32', name: '忌远行、忌夜行、道虚日出行凶', hit: (f) => mrow('忌远行日')[f.monthNo - 1] === f.zhi || mrow('忌夜行日')[f.monthNo - 1] === f.zhi || [1, 6, 12, 18, 24].includes(f.lunarDay) || isHui(f), events: ['chuxing'] },
  { id: 'C33', name: '不成就日万事不成（农历月日序）', hit: (f) => (bucj[M[lm(f) - 1]] as (number | string)[]).some((x) => (x === '晦日' ? isHui(f) : x === f.lunarDay)), events: ALL },
  { id: 'C34', name: '赤口（每八日）、赤舌（每六日）（农历月日序，取 A 读法）', hit: (f) => firstSeq(chikou[M[lm(f) - 1]], 8, f) || firstSeq(chishe[M[lm(f) - 1]], 6, f), events: ALL },
  { id: 'C35', name: '赤口（本书法）补《鳌头》拆屋、铺筵、结义所忌「赤口」', hit: (f) => firstSeq(chikou[M[lm(f) - 1]], 8, f), events: ['chaiwu', 'yanke', 'manyue', 'bairi', 'jiebai'] },
  { id: 'C36', name: '腊日（大寒前后最近辰日）神事、嫁娶凶', hit: (f) => laDays.has(f.date), events: ['jisi', 'qifu', 'jiaqu'] },
];

const HEAD = ['jiaqu', 'banjia', 'kaiye', 'anzang'];
for (const c of C) {
  const hits = days.filter((x) => c.hit(x.f));
  const evs = c.events === ALL ? EV.filter((e) => !(c.except ?? []).includes(e)) : c.events;
  const per = evs.map((e) => [e, hits.filter((x) => OK.has(x.tier[e])).length] as const);
  const sum = per.reduce((a, [, n]) => a + n, 0);
  const show = c.events === ALL ? per.filter(([e]) => HEAD.includes(e)) : per;
  console.log(`${c.id}｜${c.name}｜触发 ${hits.length} 天｜可选事×日 ${sum}（${evs.length} 事）｜${show.map(([e, n]) => `${e} ${n}`).join('、')}`);
}

// —— 只影响排序的吉神 ——
const TIANDE: Record<number, string> = { 2: '申', 5: '亥', 8: '寅', 11: '巳' };
const td = days.filter((x) => TIANDE[x.f.monthNo] === x.f.zhi);
console.log(`R01｜天德卦月（二坤、五乾、八艮、十一巽）：现行取一支（申、亥、寅、巳）记天德的日子 ${td.length} 天；本书作卦、不落日——若照本书，这些天少一个大吉神（只影响同级排序 BIG_DE）`);
const muc = (f: DayFacts) => [3, 6, 9, 12].includes(f.monthNo) && !f.tuWang;
const mcBook = mrow('七个善日', '母仓日');
const mcDiff = days.filter((x) => muc(x.f) && (mcBook[x.f.monthNo - 1].includes(x.f.zhi) !== ('亥子寅卯辰戌丑未申酉'.slice(...({ 3: [0, 2], 6: [2, 4], 9: [4, 8], 12: [8, 10] } as Record<number, [number, number]>)[x.f.monthNo]).includes(x.f.zhi))));
console.log(`R02｜母仓季月土王用事前：本书巳午、现行（协纪）按本季，两说不同的日子 ${mcDiff.length} 天（只影响同级排序 BIG_DE）`);
const tl = mrow('天牢神');
console.log(`R03｜天牢（本书吉神，奉行诸役大吉）落日 ${days.filter((x) => tl[x.f.monthNo - 1] === x.f.zhi).length} 天；现行「天牢」为黑道（dayHuangHei），名同法异`);
console.log(`R04｜腊日（本书大寒前后最近辰日）：${[...laDays].join('、')}`);
