/**
 * 规则变化表（第八轮 F04，D-0035 推荐 B；第九轮 D-0037 Q6 B 起覆盖 1.27.0 以来各版）：拿各版基线（tests/fixtures/baseline-<规则集>-<版本>.json）逐日比，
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

/**
 * D-0037 Q6 B（第九轮 k6、k7、k18、m5、x7）：覆盖 1.27.0 以来各版——逐版比基线，记下净变化（最早一版→现行）和中间哪几次更新动过它；
 * 1.39.0→1.40.0 那一次按当天的判语逐条认原因（why，认不出报错），其余各次用那一版的改动说一句（STEPS）。
 * 只收 2026-12 以后的日子（1.27.0 是 2026-12-09 上线的，之前的日子没人按旧版定过）。
 */
const BASE = '1.27.0';
const SINCE = '2026-12';
/** 各次更新（有基线的版本）：日期与一句用户话的原因；没动过综合等级的版本也列着，好逐版比。 */
const STEPS: { v: string; at: string; why: string }[] = [
  { v: '1.28.0', at: '2026-12-12', why: '《鳌头通书》改成一部书只算一票，《董公选择日要览》点名这件事的宜忌也算一票' },
  { v: '1.29.0', at: '2026-12-13', why: '加进闽台一派《剋择讲义》的大忌、俗忌（大忌不能用，只这部书说的差一等）' },
  { v: '1.30.0', at: '2026-12-14', why: '《剋择讲义》按每件事自己的忌例表补齐' },
  { v: '1.31.0', at: '2026-12-14', why: '订婚、安床、婚嫁、理发等补看《剋择讲义》的几样讲究（本命三杀、回头贡杀等）' },
  { v: '1.32.0', at: '2026-12-14', why: '《董公选择日要览》只算点名这件事的宜忌；宴客逢赤口、大事逢冲岁日等改算差一等' },
  { v: '1.33.0', at: '2026-12-15', why: '坐山的几样讲究分层' },
  { v: '1.34.0', at: '2026-12-15', why: '旧书里只提醒的小讲究算进结论：说这天不好的有两条以上，差一等' },
  { v: '1.35.0', at: '2026-12-15', why: '坐山逢本命真禄、真马、真贵人' },
  { v: '1.36.0', at: '2026-12-16', why: '祈福还愿按几部书合看' },
  { v: '1.37.0', at: '2026-12-16', why: '忌栏只看几部书合看' },
  { v: '1.38.0', at: '2026-12-17', why: '对着原书改正了几处（泥壁、栽种逢田痕，上梁竖柱逢岁破等）' },
  { v: '1.39.0', at: '2026-12-18', why: '受封授职按原书补算所忌的黑道、受死、休废、灭没' },
  { v: '1.40.0', at: '2026-12-19', why: '' /* 逐条认，见 REASONS */ },
  { v: '1.40.1', at: '2026-12-19', why: '单身女性安床时辰不按六十女排' },
  { v: '1.41.0', at: '2026-12-20', why: '女方过了生育年龄的不再看天嗣' },
  { v: '1.41.1', at: '2026-12-21', why: '「应试赴考」改叫「考试面试」，日子等级不变' },
  { v: '1.42.0', at: '2026-12-31', why: '下葬挑时辰多查一样过世的人生年忌的时辰，日子等级不变' },
  { v: '1.43.0', at: '2027-01-02', why: '更正《臞仙肘后神枢》：书里把天宁、地宁、人宁评为上吉，天和、地和、人和评为中吉，我们以前弄反了' },
];
const DETAIL = '1.40.0';
// 第九轮 X2（z2、x13、z12 等）：不讲算法（「排在同样等级的后面」「只给…」），说用户话；第八轮第二轮 share#2（新-1）：原因句是给用户看的，不说「只提醒的」「降一等」这类内部话；第 2 条只用在不动土的事上，说「这件事」，不点婚嫁
const REASONS = [
  '归忌对婚嫁不再算不好，只提个醒（官修《协纪辨方书》说归忌只忌搬家、远行回家，不忌嫁娶）',
  '新人的婚凶年、太岁冲新人、当天与新人相害现在只影响先后，不再降等',
  '几条小讲究现在只影响先后，不再降等',
  '室内装修不再借破土动工的吉日表来看',
  '家里没有孕妇的，安床不再看孕妇那一条',
  '上任的兀日两种算法落在同一天时只算一次',
];
const COUPLES: Record<string, Couple> = { 子寅: { bride: '子', groom: '寅' }, 卯酉: { bride: '卯', groom: '酉' }, 未辰: { bride: '未', groom: '辰' } };
const CODE: Record<string, string> = { A: '上吉', B: '次吉', P: '平', X: '凶', Z: '大凶' };
const JZ = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);

/** 1.39.0→1.40.0 那一次的原因（按当天判语认）。 */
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
/** 各版基线里「事×月」一串字母（婚嫁三对记作 jiaqu|子寅）。 */
const flat = (b: Base): Record<string, Record<string, string>> => ({ ...b.zonghe, ...Object.fromEntries(Object.entries(b.zongheJiaqu).map(([k, v]) => [`jiaqu|${k}`, v])) });
/** 一天一串：净变化 from、to 两个字母，再接动过它的各次（小写 a＝STEPS[0]……，后接那次改成的等级字母），1.40.0 那次再接原因数字。 */
function buildChange() {
  if (STEPS[STEPS.length - 1].v !== RULESET.version) throw new Error(`STEPS 最后一版是 ${STEPS[STEPS.length - 1].v}，现行 ${RULESET.version}：先在 STEPS 里加这一版`);
  const bs = [BASE, ...STEPS.map((x) => x.v)].map((v) => flat(read(v)));
  const days: Record<string, Record<string, string>> = {};
  for (const [key, mb] of Object.entries(bs[bs.length - 1])) {
    const [ev, ck] = key.split('|');
    for (const [mo, sb] of Object.entries(mb)) {
      if (mo < SINCE) continue;
      for (let i = 0; i < sb.length; i++) {
        const seq = bs.map((b) => b[key]?.[mo]?.[i]).map((x) => (x && CODE[x] ? x : undefined));
        const k0 = seq.findIndex(Boolean);
        if (k0 < 0 || seq[k0] === sb[i] || !CODE[sb[i]]) continue;
        const date = `${mo}-${String(i + 1).padStart(2, '0')}`;
        let steps = '';
        for (let k = k0 + 1; k < seq.length; k++) {
          if (!seq[k - 1] || !seq[k] || seq[k - 1] === seq[k]) continue;
          steps += String.fromCharCode(97 + k - 1) + seq[k];
          if (STEPS[k - 1].v === DETAIL) {
            const w = why(ev as EventId, date, ck ? COUPLES[ck] : undefined);
            if (!w.length) throw new Error(`认不出原因：${key} ${date} ${seq[k - 1]}→${seq[k]}`);
            steps += w.join('');
          } else if (!STEPS[k - 1].why) throw new Error(`${STEPS[k - 1].v} 没写原因：${key} ${date}`);
        }
        (days[key] ??= {})[date] = `${seq[k0]}${sb[i]}${steps}`;
      }
    }
  }
  return { from: BASE, to: RULESET.version, since: SINCE, steps: STEPS, reasons: REASONS, days };
}

const OUT = resolve(process.cwd(), 'server/data/rule-change.json');
if (process.argv.includes('--check')) {
  // 只比入库的表和各版基线的「最早→现行」字母（不重算原因，build 时快）
  const t = JSON.parse(readFileSync(OUT, 'utf8')) as ReturnType<typeof buildChange>;
  if (t.to !== RULESET.version || !existsSync(fx(t.from))) throw new Error(`规则变化表是 ${t.from}→${t.to}，现行 ${RULESET.version}：请重跑 scripts/build-rule-change.ts`);
  const bs = [t.from, ...t.steps.map((x) => x.v)].map((v) => flat(read(v)));
  let n = 0;
  for (const [key, mb] of Object.entries(bs[bs.length - 1])) for (const [mo, sb] of Object.entries(mb)) {
    if (mo < t.since) continue;
    for (let i = 0; i < sb.length; i++) {
      const a = bs.map((b) => b[key]?.[mo]?.[i]).find((x) => x && CODE[x]);
      if (!a || a === sb[i] || !CODE[sb[i]]) continue;
      n++;
      const got = t.days[key]?.[`${mo}-${String(i + 1).padStart(2, '0')}`];
      if (!got || got.slice(0, 2) !== `${a}${sb[i]}`) throw new Error(`规则变化表和基线对不上：${key} ${mo} 第 ${i + 1} 天`);
    }
  }
  const m = Object.values(t.days).reduce((s, x) => s + Object.keys(x).length, 0);
  if (m !== n) throw new Error(`规则变化表 ${m} 条，基线变化 ${n} 处`);
  console.log(`规则变化表与基线一致（${t.from}→${t.to}，${n} 处）`);
} else {
  const t = buildChange();
  writeFileSync(OUT, JSON.stringify(t));
  console.log(`写出 ${OUT}：${Object.values(t.days).reduce((s, x) => s + Object.keys(x).length, 0)} 处`);
}
