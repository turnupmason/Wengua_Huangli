/**
 * 「一处一个说法」全套（往后 60 天），分 60 块、一次只跑一块，每块两个工人。在 apps/huangli 里：
 *   node tests/one-voice/full.mjs            从头跑完
 *   node tests/one-voice/full.mjs 12 20      只跑第 12–20 块（第 N 块＝从 TODAY 起第 N 天；第 1 块另带和日子无关的，较久）
 * 每条命中存在系统临时目录 one-voice-full.jsonl；从第 1 块起会清掉旧的，从中间起接着记，跑完按规则汇总。
 * 机器空着时：ONE_VOICE_WORKERS=6 能快些。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BLOCKS = 60;
const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? (process.argv[2] ? from : BLOCKS));
const workers = process.env.ONE_VOICE_WORKERS ?? '2';
const out = join(tmpdir(), 'one-voice-full.jsonl');
if (from === 1) rmSync(out, { force: true });
const t0 = Date.now();
let broken = 0;
for (let b = from; b <= to; b++) {
  const t = Date.now();
  const files = ['tests/one-voice.test.tsx', 'tests/one-voice-screen.test.tsx', ...(b === 1 ? ['tests/one-voice-more.test.tsx'] : [])];
  const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...files, `--maxWorkers=${workers}`, '--minWorkers=1'], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, ONE_VOICE: 'full', ONE_VOICE_SHARD: `${b}/${BLOCKS}`, ONE_VOICE_OUT: out } });
  const log = `${r.stdout}\n${r.stderr}`;
  // 每个文件跑完都打印「查了 M/N 条」；少一句或 M<N 就是没跑成，不能当没问题
  const done = [...log.matchAll(/查了 (\d+)\/(\d+) 条/g)];
  const whole = done.length === files.length && done.every((m) => m[1] === m[2]);
  if (!whole) { broken++; writeFileSync(join(tmpdir(), `one-voice-full-${b}.log`), log); }
  console.log(`第 ${b}/${BLOCKS} 块${whole ? '跑完' : '没跑完，日志在临时目录 one-voice-full-' + b + '.log'}（${Math.round((Date.now() - t) / 1000)} 秒）`);
}
const hits = existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const by = new Map();
for (const h of hits) by.set(h.id, [...(by.get(h.id) ?? []), h]);
for (const [id, hs] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(hs.length).padStart(5)}  ${id}\n         例：${hs[0].at}｜${hs[0].a.join('：')}｜${hs[0].b.join('：')}`);
console.log(`共 ${hits.length} 处、${by.size} 种，用了 ${Math.round((Date.now() - t0) / 1000)} 秒。逐条在 ${out}`);
process.exit(hits.length || broken ? 1 : 0);
