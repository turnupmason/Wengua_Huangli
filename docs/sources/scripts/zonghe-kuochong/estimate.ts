/**
 * 综合评级扩充候选：影响估算（ZHENGLI 第十二节）。只算，不改 App。
 * 读 docs/sources/data/kuochong-720.json（build.py 生成），对 2026–2027 年逐日重算综合等级，
 * 与现行 1.13.0（server/zonghe.ts）比较；输出 docs/rules/ZONGHE_KUOCHONG_ESTIMATE.md。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . docs/sources/scripts/zonghe-kuochong/estimate.ts
 * 注意：这是 1.14.0 实施前的估算，要在 1.13.0 的提交（fbeb6be）上运行才能复现；1.14.0 起 zonghe.ts 已含董公、历学会通与合票，
 * 在新代码上运行会重复计票（V0 自检会报错）。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import KC from '../../data/kuochong-720.json';
import DZJSON from '../../../../apps/huangli/server/data/duizhao-720.json';
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { ALIASES, duizhaoOf } from '../../../../apps/huangli/server/duizhao';
import type { EventId, ZongTier } from '../../../../apps/huangli/src/domain/almanacShared';

type Cell = Record<string, { yi: string[]; ji: string[] }>;
const MONTHS = KC.months as unknown as Record<string, Record<string, Cell>>;
const ALL_JI = /百事|诸事/;
const NAME: Record<string, string> = { dong: '董公', lixue: '历学会通', xiangji: '象吉', yongji: '永吉', zhonghua: '中华择吉', aotou_jiri: '鳌头逐月表' };

/** 候选书对某事某日的票：宜／忌／null（未提）。 */
function vote(book: string, monthNo: number, gz: string, ev: EventId): '宜' | '忌' | null {
  const c = MONTHS[String(monthNo)][gz][book];
  if (!c) return null;
  const al = ALIASES[ev] ?? [];
  const has = (l: string[]) => l.some((t) => al.some((a) => t.includes(a)) && !(ev === 'jiaqu' && /下定/.test(t)));
  if (has(c.ji) || c.ji.some((t) => ALL_JI.test(t))) return '忌';
  if (has(c.yi)) return '宜';
  return null;
}

type Variant = { id: string; label: string; books: string[]; up: number; bigNo: number; merge?: boolean };
const VARIANTS: Variant[] = [
  { id: 'V0', label: '现行五家（1.13.0）', books: [], up: 3, bigNo: 3 },
  { id: 'V1', label: '＋董公', books: ['dong'], up: 3, bigNo: 3 },
  { id: 'V2', label: '＋董公、历学会通', books: ['dong', 'lixue'], up: 3, bigNo: 3 },
  { id: 'V2b', label: 'V2，上吉门槛升为 4 家说宜、大凶门槛升为 4 家说忌', books: ['dong', 'lixue'], up: 4, bigNo: 4 },
  { id: 'V3', label: '**建议**：协纪、诹吉合一票，＋董公、历学会通（仍六家，门槛不变：3 家）', books: ['dong', 'lixue'], up: 3, bigNo: 3, merge: true },
  { id: 'V4', label: 'V2＋永吉（对照：通书一系再加一票，门槛 4）', books: ['dong', 'lixue', 'yongji'], up: 4, bigNo: 4 },
];

/** 协纪、诹吉合一票：协纪有表态（宜或忌）以协纪为准，协纪未提时才记诹吉那一票（与 1.14.0 zonghe.ts 同）。 */
function mergeXZ(yes: string[], no: string[]) {
  if (yes.includes('协纪辨方书') || no.includes('协纪辨方书')) for (const l of [yes, no]) if (l.includes('诹吉便览')) l.splice(l.indexOf('诹吉便览'), 1);
}

function tierOf(yes: number, no: number, grade: string | null, level: string, ev: EventId, v: Variant): ZongTier {
  let t: ZongTier;
  if (grade === '下下' || (no >= v.bigNo && yes === 0)) t = '大凶';
  else if (no >= yes) t = '凶';
  else if (no) t = '平';
  else if (level !== '忌' && yes >= v.up) t = '上吉';
  else t = '次吉';
  if (ev === 'jiaqu' && level === '忌' && (t === '上吉' || t === '次吉' || t === '平')) t = '凶';
  return t;
}

const EVENTS: { id: EventId; label: string }[] = [
  { id: 'banjia', label: '搬家入宅' },
  { id: 'jiaqu', label: '嫁娶（女鼠男虎）' },
  { id: 'kaiye', label: '开业开张' },
  { id: 'dongtu', label: '动土' },
];
const COUPLE = { bride: '子', groom: '寅' } as const;
const dates: string[] = [];
for (let d = new Date(Date.UTC(2026, 0, 1)); d.getUTCFullYear() < 2028; d.setUTCDate(d.getUTCDate() + 1)) dates.push(d.toISOString().slice(0, 10));

type Row = { date: string; tiers: Record<string, ZongTier>; yes: Record<string, string[]>; no: Record<string, string[]> };
const rows: Record<string, Row[]> = {};
for (const e of EVENTS) {
  rows[e.id] = dates.map((date) => {
    const f = dayFacts(date);
    const level = (e.id === 'jiaqu' ? judge('jiaqu', date, COUPLE as never) : judge(e.id, date)).level;
    const z = zongheOf(date, e.id, level, f, duizhaoOf(date, e.id, f));
    const r: Row = { date, tiers: {}, yes: {}, no: {} };
    for (const v of VARIANTS) {
      const yes = [...z.yes];
      const no = [...z.no];
      for (const b of v.books) {
        const x = vote(b, f.monthNo, f.ganzhi, e.id);
        if (x === '宜') yes.push(NAME[b]);
        if (x === '忌') no.push(NAME[b]);
      }
      if (v.merge) mergeXZ(yes, no);
      r.tiers[v.id] = v.id === 'V0' ? z.tier : tierOf(yes.length, no.length, z.dengdi, level, e.id, v);
      r.yes[v.id] = yes;
      r.no[v.id] = no;
    }
    // 自检：V0 用本函数重算须与 zonghe.ts 逐日一致（这四事都有他书名目，zonghe.ts 的「未对上名目」分支不触发）
    const self = tierOf(z.yes.length, z.no.length, z.dengdi, level, e.id, VARIANTS[0]);
    if (self !== z.tier) throw new Error(`V0 重算不一致 ${e.id} ${date} ${self}/${z.tier}`);
    return r;
  });
}

// —— 同源比对：各书「宜」格（节气月×干支）两两重合 ——
const BOOK_IDS = ['xieji', 'zhuji', 'aotou', 'aotou_jiri', 'xiangji', 'yongji', 'dong', 'lixue', 'zhonghua'];
const BNAME: Record<string, string> = { xieji: '协纪', zhuji: '诹吉', aotou: '鳌头逐日', ...NAME };
function yiSet(book: string, ev: EventId): Set<string> {
  const s = new Set<string>();
  for (let m = 1; m <= 12; m++)
    for (const gz of Object.keys(MONTHS[String(m)])) {
      let ok = false;
      if (['xieji', 'zhuji', 'aotou'].includes(book)) {
        // 现行三书直接读 App 用的同一份 720 格数据
        ok = DZ[String(m)][gz][book as 'xieji'].yi.some((t: string) => (ALIASES[ev] ?? []).some((a) => t.includes(a)));
      } else ok = vote(book, m, gz, ev) === '宜';
      if (ok) s.add(`${m}${gz}`);
    }
  return s;
}
const DZ = DZJSON.months as unknown as Record<string, Record<string, Record<'xieji' | 'zhuji' | 'aotou', { yi: string[] }>>>;

const out: string[] = [];
out.push('# 综合评级扩充候选：影响估算表（2026–2027）', '');
out.push('> 由 `docs/sources/scripts/zonghe-kuochong/estimate.ts` 生成（数据 `docs/sources/data/kuochong-720.json`，由同目录 `build.py` 从已录各书数据抽出）。**只是估算，App 未改**：`server/zonghe.ts`、规则集版本、基线都没动。说明见 [ZHENGLI.md 第十二节](ZHENGLI.md)。', '');
out.push('- 期间：2026-01-01 至 2027-12-31，共 730 天。嫁娶按女属鼠、男属虎（与基线第一对相同）。', '- 「候选」＝上吉＋次吉＋平（现行 App 列为候选的三等）。', '- 方案：');
for (const v of VARIANTS) out.push(`  - **${v.id}** ${v.label}`);
out.push('');

out.push('## 一、同源比对：各书「宜」格两两重合（Jaccard，节气月×干支 720 格）', '');
out.push('数值＝两书都说宜的格数 ÷ 任一书说宜的格数。随机两表约 0.05–0.15；0.5 以上可视为同一底本或互相抄录。括号内为该书说宜的格数。', '');
for (const e of EVENTS) {
  const sets = Object.fromEntries(BOOK_IDS.map((b) => [b, yiSet(b, e.id)]));
  const live = BOOK_IDS.filter((b) => sets[b].size);
  out.push(`### ${e.label}`, '', `| | ${live.map((b) => `${BNAME[b]}（${sets[b].size}）`).join(' | ')} |`, `|---|${live.map(() => '---').join('|')}|`);
  for (const a of live) {
    out.push(`| ${BNAME[a]} | ${live.map((b) => { if (a === b) return '—'; const i = [...sets[a]].filter((x) => sets[b].has(x)).length; const u = new Set([...sets[a], ...sets[b]]).size; return (i / u).toFixed(2); }).join(' | ')} |`);
  }
  out.push('');
}

out.push('## 二、各候选书能对上多少个入口（106 个入口，按 server/duizhao.ts ALIASES 包含匹配；只算点名，董公「百事凶」不算）', '');
out.push('| 书 | 对上的入口数 | 入口 |', '|---|---|---|');
for (const b of ['dong', 'lixue', 'xiangji', 'yongji', 'zhonghua', 'aotou_jiri']) {
  const hit = (Object.keys(ALIASES) as EventId[]).filter((ev) => {
    const al = ALIASES[ev] ?? [];
    for (let m = 1; m <= 12; m++) for (const c of Object.values(MONTHS[String(m)])) {
      const x = c[b];
      if (x && [...x.yi, ...x.ji].some((t) => al.some((a) => t.includes(a)))) return true;
    }
    return false;
  });
  out.push(`| ${NAME[b]} | ${hit.length} | ${hit.join('、')} |`);
}
out.push('');

out.push('## 三、等级分布（730 天）', '');
const T: ZongTier[] = ['上吉', '次吉', '平', '凶', '大凶'];
for (const e of EVENTS) {
  out.push(`### ${e.label}`, '', `| 方案 | ${T.join(' | ')} | 候选 | 与 V0 等级不同的天数 | 新成候选 | 不再是候选 |`, '|---|---|---|---|---|---|---|---|---|---|');
  for (const v of VARIANTS) {
    const c = Object.fromEntries(T.map((t) => [t, 0]));
    let diff = 0, gain = 0, lose = 0;
    const cand = (t: ZongTier) => t === '上吉' || t === '次吉' || t === '平';
    for (const r of rows[e.id]) {
      c[r.tiers[v.id]]++;
      if (r.tiers[v.id] !== r.tiers.V0) diff++;
      if (cand(r.tiers[v.id]) && !cand(r.tiers.V0)) gain++;
      if (!cand(r.tiers[v.id]) && cand(r.tiers.V0)) lose++;
    }
    out.push(`| ${v.id} | ${T.map((t) => c[t]).join(' | ')} | ${c['上吉'] + c['次吉'] + c['平']} | ${diff} | ${gain} | ${lose} |`);
  }
  out.push('');
}

out.push('## 四、逐月候选样例', '');
out.push('每格列候选日（日期数字）与等级：A 上吉、B 次吉、P 平。', '');
const SAMPLE: [EventId, string[]][] = [
  ['banjia', ['2026-12', '2027-03', '2027-05']],
  ['jiaqu', ['2026-10', '2027-04']],
  ['kaiye', ['2027-02', '2027-09']],
  ['dongtu', ['2026-12', '2027-03']],
];
const CODE: Record<string, string> = { 上吉: 'A', 次吉: 'B', 平: 'P' };
for (const [ev, ms] of SAMPLE) {
  const label = EVENTS.find((e) => e.id === ev)!.label;
  out.push(`### ${label}`, '', `| 月 | ${VARIANTS.map((v) => v.id).join(' | ')} |`, `|---|${VARIANTS.map(() => '---').join('|')}|`);
  for (const mo of ms) {
    const rs = rows[ev].filter((r) => r.date.startsWith(mo));
    out.push(`| ${mo} | ${VARIANTS.map((v) => rs.filter((r) => CODE[r.tiers[v.id]]).map((r) => `${+r.date.slice(8)}${CODE[r.tiers[v.id]]}`).join(' ') || '无').join(' | ')} |`);
  }
  out.push('');
}

out.push('## 五、V3（建议方案）相对 V0 的变化样例（每事前 8 例）', '');
for (const e of EVENTS) {
  out.push(`### ${e.label}`, '');
  const ch = rows[e.id].filter((r) => r.tiers.V3 !== r.tiers.V0).slice(0, 8);
  for (const r of ch) out.push(`- ${r.date}：${r.tiers.V0} → ${r.tiers.V3}。说宜：${r.yes.V3.join('、') || '无'}；说忌：${r.no.V3.join('、') || '无'}`);
  out.push('');
}

const file = resolve(__dirname, '../../../rules/ZONGHE_KUOCHONG_ESTIMATE.md');
writeFileSync(file, out.join('\n'), 'utf-8');
console.log('wrote', file);
