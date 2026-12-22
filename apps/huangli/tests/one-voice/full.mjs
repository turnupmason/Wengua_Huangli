/**
 * 「一处一个说法」全套（往后 60 天）。在 apps/huangli 里：node tests/one-voice/full.mjs [分几份，默认 6]
 * 分几份一起跑，最后按规则汇总；每条命中另存在系统临时目录的 one-voice-full.jsonl。
 */
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const n = Number(process.argv[2] ?? 6);
const out = join(tmpdir(), 'one-voice-full.jsonl');
rmSync(out, { force: true });
const t0 = Date.now();
const codes = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done) => {
  const log = createWriteStream(join(tmpdir(), `one-voice-full-${i + 1}.log`));
  const p = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'tests/one-voice'], { env: { ...process.env, ONE_VOICE: 'full', ONE_VOICE_SHARD: `${i + 1}/${n}`, ONE_VOICE_OUT: out } });
  p.stdout.pipe(log); p.stderr.pipe(log);
  p.on('close', (code) => { console.log(`第 ${i + 1}/${n} 份跑完（${Math.round((Date.now() - t0) / 1000)} 秒）`); done(code); });
})));
const hits = existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
const by = Map.groupBy ? Map.groupBy(hits, (h) => h.id) : hits.reduce((m, h) => m.set(h.id, [...(m.get(h.id) ?? []), h]), new Map());
for (const [id, hs] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(hs.length).padStart(5)}  ${id}\n         例：${hs[0].at}｜${hs[0].a.join('：')}｜${hs[0].b.join('：')}`);
console.log(`共 ${hits.length} 处、${by.size} 种，用了 ${Math.round((Date.now() - t0) / 1000)} 秒。逐条在 ${out}；每份的日志是同目录 one-voice-full-N.log`);
process.exit(codes.some(Boolean) ? 1 : 0);
