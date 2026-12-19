/**
 * 规则变化表（第八轮 F04，D-0035 推荐 B）：拿前后两版基线（tests/fixtures/baseline-<规则集>-<版本>.json）逐日比，
 * 生成「事×日」等级变化表 server/data/rule-change.json，选日子详情据此说「这天在某月更新后从 X 改成 Y，因为……」。
 * 只覆盖基线里的对照（不填「我家」；婚嫁是基线里只填生肖的三对），填了「我家」的页面另说「不看家里情况时」。
 *
 * 用法（升规则集、重做基线之后跑一次，产物入库）：
 *   npx vite-node scripts/build-rule-change.ts            生成
 *   npx vite-node scripts/build-rule-change.ts --check    只核对入库的表与两版基线是否一致（npm run build 会跑）
 * 每个变化都要找得到原因（WHY 按这一版的改动逐条认）；认不出的脚本报错，不写空理由。
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { RULESET, TIP_DOWN, tipKind, type Couple, type EventId } from '../src/domain/almanacShared';
import { judgeAs, zongOf } from '../server/almanac';
import { TIP_STACK_DOWN } from '../server/zonghe';

/** 这一版的改动（R-YXJ-2D0-001～）：按当天的判语认是哪一条让等级变了。 */
const FROM = '1.39.0';
/** 1.40.1 和 1.40.0 同批发（第八轮），表仍从 1.39.0 算起；MID 是中间那一版，用来认哪些变化是 1.40.1 那一条带来的。 */
const MID = '1.40.0';
const AT = '2026-12-19';
// 第八轮第二轮 share#2（新-1）：原因句是给用户看的，不说「只提醒的」「降一等」这类内部话；第 2 条只用在不动土的事上，说「这件事」，不点婚嫁
const REASONS = [
  '归忌对婚嫁不再算不好，只提个醒（官修《协纪辨方书》说归忌只忌搬家、远行回家，不忌嫁娶）',
  '新人的婚凶年、太岁冲新人、当天与新人相害不再算不好，只提个醒，同样等级的日子排在后面',
  '几条老讲究碰在同一天，这件事不再因此算差一些，只把这天排在同样等级的后面',
  '室内装修不再借《玉匣记》动土篇（那一篇讲破土）算一票',
  '安床「家有孕妇」那一句只给家里有孕妇的，不再算进几条老讲究',
  '上任的两种兀日算法同一天都落在兀日，只算一条老讲究',
  '婚嫁这天能挑的时段里，和新人生肖相刑、相破、相害的时辰不推荐，剩下没有好时辰，所以最多算「平」',
];
const COUPLES: Record<string, Couple> = { 子寅: { bride: '子', groom: '寅' }, 卯酉: { bride: '卯', groom: '酉' }, 未辰: { bride: '未', groom: '辰' } };
const CODE: Record<string, string> = { A: '上吉', B: '次吉', P: '平', X: '凶', Z: '大凶' };
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);

function why(event: EventId, date: string, couple?: Couple): number[] {
  const j = judgeAs(event, date, couple);
  const z = zongOf(event, j, j.facts, undefined, undefined, couple);
  const c = j.cautions;
  const nJ = [...c, ...(z.xz?.notes ?? [])].filter((x) => tipKind(x) === 'J').length;
  const out: number[] = [];
  if (event === 'jiaqu' && c.some((x) => /^《剋择讲义》：归忌日/.test(x))) out.push(0);
  if (event === 'jiaqu' && c.some((x) => /婚凶年|太岁冲新|生肖相害（/.test(x) && /，只提醒（等级不变）$/.test(x))) out.push(1);
  // 旧书讲究：这一版不再降的（婚嫁、不动土的事满两条）；安床的孕妇一句、两种兀法少算一条的，叠的条数也跟着变
  const k = JZ.indexOf(j.facts.ganzhi);
  const preg = event === 'anchuang' && k >= 29 && k <= 44;
  const wu = event === 'shangren' && c.some((x) => /旧书另一种兀法也是/.test(x));
  if (!TIP_STACK_DOWN.has(event) && nJ >= TIP_DOWN) out.push(2);
  if (event === 'zhuangxiu') out.push(3);
  if (preg && nJ + 1 >= TIP_DOWN) out.push(4);
  if (wu && nJ + 1 >= TIP_DOWN) out.push(5);
  return out;
}

type Base = { ruleset: string; zonghe: Record<string, Record<string, string>>; zongheJiaqu: Record<string, Record<string, string>> };
const fx = (v: string) => resolve(process.cwd(), `tests/fixtures/baseline-${RULESET.id}-${v}.json`);
const read = (v: string) => JSON.parse(readFileSync(fx(v), 'utf8')) as Base;

function buildChange() {
  const a = read(FROM);
  const m = read(MID);
  const b = read(RULESET.version);
  const days: Record<string, Record<string, string>> = {};
  const add = (key: string, ev: EventId, couple: Couple | undefined, ma: Record<string, string>, mm: Record<string, string>, mb: Record<string, string>) => {
    for (const [mo, sb] of Object.entries(mb)) {
      const sa = ma[mo] ?? '';
      const sm = mm[mo] ?? '';
      for (let i = 0; i < sb.length; i++) {
        if (!sa[i] || sa[i] === sb[i] || !CODE[sa[i]] || !CODE[sb[i]]) continue;
        const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
        // 1.39.0→1.40.0 变了的按当天判语认 0–5；1.40.0→1.40.1 变了的就是第 6 条（这一版只改了这一处）
        const w = [...(sm[i] !== sa[i] ? why(ev, date, couple) : []), ...(sm[i] !== sb[i] ? [6] : [])];
        if (!w.length) throw new Error(`认不出原因：${key} ${date} ${sa[i]}→${sb[i]}`);
        (days[key] ??= {})[date] = `${sa[i]}${sb[i]}${w.join('')}`;
      }
    }
  };
  for (const [ev, mb] of Object.entries(b.zonghe)) add(ev, ev as EventId, undefined, a.zonghe[ev] ?? {}, m.zonghe[ev] ?? {}, mb);
  for (const [ck, mb] of Object.entries(b.zongheJiaqu)) add(`jiaqu|${ck}`, 'jiaqu', COUPLES[ck], a.zongheJiaqu[ck] ?? {}, m.zongheJiaqu[ck] ?? {}, mb);
  return { from: FROM, to: RULESET.version, at: AT, reasons: REASONS, days };
}

const OUT = resolve(process.cwd(), 'server/data/rule-change.json');
if (process.argv.includes('--check')) {
  // 只比入库的表和两版基线的「旧→新」字母（不重算原因，build 时快）
  const t = JSON.parse(readFileSync(OUT, 'utf8')) as ReturnType<typeof buildChange>;
  if (t.to !== RULESET.version || !existsSync(fx(t.from))) throw new Error(`规则变化表是 ${t.from}→${t.to}，现行 ${RULESET.version}：请重跑 scripts/build-rule-change.ts`);
  const a = read(t.from), b = read(t.to);
  let n = 0;
  const cmp = (key: string, ma: Record<string, string>, mb: Record<string, string>) => {
    for (const [mo, sb] of Object.entries(mb)) for (let i = 0; i < sb.length; i++) {
      const sa = (ma[mo] ?? '')[i];
      if (!sa || sa === sb[i]) continue;
      n++;
      const got = t.days[key]?.[`${mo}-${String(i + 1).padStart(2, '0')}`];
      if (!got || got.slice(0, 2) !== `${sa}${sb[i]}`) throw new Error(`规则变化表和基线对不上：${key} ${mo} 第 ${i + 1} 天`);
    }
  };
  for (const [ev, mb] of Object.entries(b.zonghe)) cmp(ev, a.zonghe[ev] ?? {}, mb);
  for (const [ck, mb] of Object.entries(b.zongheJiaqu)) cmp(`jiaqu|${ck}`, a.zongheJiaqu[ck] ?? {}, mb);
  const m = Object.values(t.days).reduce((s, x) => s + Object.keys(x).length, 0);
  if (m !== n) throw new Error(`规则变化表 ${m} 条，基线变化 ${n} 处`);
  console.log(`规则变化表与基线一致（${t.from}→${t.to}，${n} 处）`);
} else {
  const t = buildChange();
  writeFileSync(OUT, JSON.stringify(t));
  console.log(`写出 ${OUT}：${Object.values(t.days).reduce((s, x) => s + Object.keys(x).length, 0)} 处`);
}
