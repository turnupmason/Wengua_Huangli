/**
 * B011 S7：象吉逐月吉日表（docs/sources/data/B011-jiri.json）与「上吉不犯」名单，对照现行规则集逐日实算（2025-01-01 至 2028-12-31）。
 * 现行结论取 server/almanac.ts eventMonth()（不填「我家」、不填生肖）的综合等级 zonghe.tier。
 * 神煞落在哪天：按《鳌头通书》卷六十二月六十日表（docs/sources/data/B013-v6-months.json，象吉同属通书一系；byGanzhi 按节气月，
 * byLunarDay 按农历月日，zaJi 按节气月）——象吉卷十四逐日表的交付本 docx 不在本机，暂以同系鳌头表代算，结果写明出处。
 * 运行（apps/huangli 目录）：npx tsx --require <本目录>/jsonl-hook.cjs <本目录>/s7_impact.ts > <输出>.json
 * AI 录入整理；创始人 2026-12-06 授权默认审定。只算，不改 App。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as OpenCC from '../../../../apps/huangli/node_modules/opencc-js/dist/umd/full.js';
import { eventMonth } from '../../../../apps/huangli/server/almanac';
import { dayFacts } from '../../../../apps/huangli/server/yuxiaji';

const ROOT = resolve(__dirname, '../../../..');
const t2s = OpenCC.Converter({ from: 'tw', to: 'cn' });
const J = JSON.parse(readFileSync(resolve(ROOT, 'docs/sources/data/B011-jiri.json'), 'utf8'));
const V6 = JSON.parse(readFileSync(resolve(ROOT, 'docs/sources/data/B013-v6-months.json'), 'utf8')).months;
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const LD = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';

// 象吉表（下册段号）→ 现行入口（与 B011-buqi.md 第一节对应表一致）
export const MAP: [number, string, string][] = [
  [11388, 'chuxing', '下'], [11602, 'jiechu', '下'], [11988, 'xingchuan', '下'], [12279, 'kaiye', '下'], [12298, 'kezhang', '下'],
  [12457, 'qiyue', '下'], [8808, 'ruxue', '下'], [8955, 'kaoshi', '下'], [9701, 'shangren', '下'], [8931, 'shoufeng', '下'],
  [10022, 'shangshu', '下'], [13454, 'guanji', '下'], [14330, 'dinghun', '下'], [14942, 'jiaqu', '下'], [15280, 'zuolan', '下'],
  [15705, 'zaojiu', '下'], [15960, 'yangcan', '下'], [16107, 'anji', '下'], [16139, 'ranbu', '下'], [16402, 'caiyi', '下'],
  [16437, 'zaochuang', '下'], [16713, 'anchuang', '下'], [16924, 'zhuanglian', '下'], [17472, 'zaizhong', '下'], [17537, 'shixin', '下'],
  [17960, 'kaitang', '下'], [18593, 'diaoyu', '下'], [19163, 'gemi', '下'], [26158, 'dongtu', '下'], [26479, 'famu', '下'],
  [26824, 'jiama', '下'], [26857, 'caihua', '下'], [27260, 'dingsang', '下'], [28431, 'xiuzao', '下'], [28654, 'gaiwu', '下'],
  [28973, 'anmen', '下'], [30420, 'banjia', '下'], [30558, 'chuhuo', '下'], [30768, 'fenjia', '下'], [31115, 'anzao', '下'],
  [31497, 'andui', '下'], [31529, 'zhuqiang', '下'], [31598, 'zuoce', '下'], [32529, 'jiaoniu', '下'], [32605, 'majiu', '下'],
  [32620, 'jiaomaju', '下'], [32664, 'yangzhan', '下'], [32709, 'zhujuan', '下'], [32743, 'qinshe', '下'], [32865, 'namao', '下'],
  [32865, 'naquan', '下'], [35255, 'suxiang', '下'], [35577, 'xiezhen', '下'], [35987, 'jisi', '下'], [36008, 'shezhai', '下'],
  [36112, 'qifu', '下'], [36125, 'qiusi', '下'], [37001, 'jizao', '下'], [37518, 'qiuyi', '下'], [38370, 'shoumu', '下'],
  [38382, 'shengji', '下'], [38899, 'chengfu', '下'], [39000, 'chuling', '下'], [41250, 'pochou', '下'], [41277, 'anzang', '下'],
];

// 鳌头卷六：节气月 × 干支 → 凶神（简体）；农历月 × 农历日 → 逐日神煞；节气月杂忌
const gzXiong = V6.map((m: any) => Object.fromEntries(Object.entries(m.byGanzhi).map(([g, v]: any) => [g, (v.xiong || []).map((x: string) => t2s(x))])));
const ldXiong = V6.map((m: any) => Object.fromEntries(Object.entries(m.byLunarDay).map(([d, v]: any) => [d, (v as string[]).map((x) => t2s(x))])));
const zaji = V6.map((m: any) => Object.entries(m.zaJi).map(([k, v]: any) => {
  const toks = String(v).split(/\s+/);
  const gz = new Set<string>(), zh = new Set<string>();
  for (const t of toks) {
    if (t.length === 2 && GAN.includes(t[0]) && ZHI.includes(t[1])) gz.add(t);
    else if (/^[子丑寅卯辰巳午未申酉戌亥]+日?$/.test(t)) for (const c of t.replace('日', '')) zh.add(c);
  }
  return { name: t2s(k), gz, zh };
}));
const VOCAB = new Set<string>([...gzXiong.flatMap((m: any) => Object.values(m).flat()), ...ldXiong.flatMap((m: any) => Object.values(m).flat()), ...zaji.flat().map((z: any) => z.name)] as string[]);
const JIANCHU = '建除满平定执破危成收开闭';
// OCR 断词残片（「人民离」断成「离」、「重日」断成「重」、「天地凶败」断成「天地」等），不算
const JUNK = new Set(['离', '重', '天地', '狱']);

/** 象吉「不犯」名单里的一个名称，这天是否落上（只认鳌头卷六表里有的名称与建除；返回 null = 无逐日数据可算）。 */
function hit(name: string, f: any): boolean | null {
  if (name.length === 1 && JIANCHU.includes(name)) return f.jianchu === name;
  if (name.length === 2 && name.endsWith('日') && JIANCHU.includes(name[0])) return f.jianchu === name[0];
  if (name === '建破') return f.jianchu === '建' || f.jianchu === '破';
  if (name.length === 1 && GAN.includes(name)) return f.gan === name; // 丙丁日、庚日
  if (name.length === 1 && ZHI.includes(name)) return f.zhi === name; // 丑日、午日、亥日
  if (JUNK.has(name)) return null;
  const m = f.monthNo - 1, lm = Math.abs(f.lunarMonth) - 1;
  const xs: string[] = [...(gzXiong[m][f.ganzhi] || []), ...(ldXiong[lm]?.[LD[f.lunarDay - 1]] || [])];
  for (const z of zaji[m]) if (z.gz.has(f.ganzhi) || z.zh.has(f.zhi)) xs.push(z.name);
  const alias: Record<string, string[]> = { 黑道: ['黑道'], 朱雀: ['朱雀'], 玄武: ['玄武', '元武'], 天牢: ['天牢'], 白虎: ['白虎'], 魁罡: ['天罡', '河魁'],
    阴阳错: ['阴错', '阳错', '阴阳错'], 阴错: ['阴错'], 阳错: ['阳错'], 空亡: ['空亡'], 四离: ['四离'], 四绝: ['四绝'], 大小耗: ['大耗', '小耗'], 天地贼: ['天贼', '地贼'],
    正四废: ['四废', '正四废'], 四废: ['四废'], 月破: ['月破', '大耗'], 月建转杀: ['月建转杀', '转杀'], 天地转杀: ['天转', '地转', '天地转杀'], 九土鬼: ['九土鬼', '土鬼'] };
  const keys = alias[name] ?? [name];
  if (!keys.some((k) => [...VOCAB].some((v) => v.includes(k)))) return null;
  return xs.some((x) => keys.some((k) => x.includes(k)));
}

function names(notes: string[]): string[] {
  const out = new Set<string>();
  for (const s of notes) {
    for (const seg of s.matchAll(/(?:不犯|忌)[，、:：\s]*([^。；!！]+)/g)) {
      for (let w of seg[1].split(/[、，,\s]+/)) {
        w = w.replace(/(日|等日|凶日|等煞|等杀|凶|等)$/u, '').replace(/^(及|并|与)/, '').trim();
        if (w.length >= 1 && w.length <= 5 && !/[0-9]/.test(w)) out.add(w);
      }
    }
  }
  return [...out];
}

const res: any[] = [];
for (const [duan, ev] of MAP) {
  const T = J.表.find((t: any) => t.段 === duan);
  const inT = (f: any) => {
    const k = MN[f.monthNo - 1];
    return (T.months?.[k] || []).includes(f.ganzhi) || (T.extra?.[k] || []).includes(f.ganzhi) || (T.通用 || []).includes(f.ganzhi);
  };
  const nm = names(T.宜忌注 || []);
  const s = { total: 0, hitDays: 0, curGood: 0, b011: 0, both: 0, b011CurBad: 0, curGoodNotB011: 0, byName: {} as Record<string, number | null> };
  for (const n of nm) s.byName[n] = 0;
  for (let y = 2025; y <= 2028; y++) for (let mo = 1; mo <= 12; mo++) {
    const rs: any[] = [];
    try {
      if (ev === 'jiaqu') for (const z of ZHI) rs.push(eventMonth(`${y}-${String(mo).padStart(2, '0')}`, ev as any, { bride: z } as any));
      else rs.push(eventMonth(`${y}-${String(mo).padStart(2, '0')}`, ev as any));
    } catch (e) { s.byName['(入口出错)'] = null; break; }
    for (const d of rs.flatMap((x) => x.days)) {
      const f = dayFacts(d.date);
      const tier = d.zonghe?.tier;
      const good = tier === '上吉' || tier === '次吉';
      const b = inT(f);
      s.total++; if (good) s.curGood++; if (b) s.b011++; if (good && b) s.both++;
      if (b && (tier === '凶' || tier === '大凶')) s.b011CurBad++;
      if (good && !b) s.curGoodNotB011++;
      let any = false;
      if (good) for (const n of nm) { const h = hit(n, f); if (h === null) s.byName[n] = null; else if (h && s.byName[n] !== null) { (s.byName[n] as number)++; any = true; } }
      if (any) s.hitDays++; // 现行吉而犯本书「不犯」任一项的日数（去重）
    }
  }
  res.push({ 段: duan, 篇名: T.篇名, 入口: ev, ...(ev === 'jiaqu' ? { 说明: '婚嫁须填生肖：新娘十二生肖逐一算，各数为十二种合计' } : {}), ...s });
}
console.log(JSON.stringify(res, null, 1));
