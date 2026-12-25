/**
 * 头一回来的手机先看到的那一屏（2026-12-25：慢网上脚本要十几秒才下完）。构建时把真页面（src/ui/App.tsx）按每一天、每个钟点画一遍，
 * 存下第一屏的 HTML；scripts/first-hint.js 先摆上，脚本到了由 src/services/first.ts 接过去。句子、等级全由页面自己的代码算，这里不另写。
 * 在 build-daily.ts 之后跑（要它写好的日签）。画不出来不拦发布：没有这份，页面照旧从「正在加载」开始。
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';

// shortcut: 只画国内和美国东、中、西部时间，别的时区照旧等脚本；那边头一回来的人多了再加
const ZONES = (process.env.FIRST_ZONES ?? 'Asia/Shanghai,America/New_York,America/Chicago,America/Los_Angeles').split(',');
// shortcut: 从构建那天起画 30 天，超过 30 天没发新版就照旧等脚本；发版变稀了再加长
const DAYS = Number(process.env.FIRST_DAYS ?? 30);
const tmp = 'dist/daily/first-tmp';
const html = readFileSync('dist/index.html', 'utf8');
if (!html.includes('__FIRST__')) throw Error('官网入口缺少第一屏的位置');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const one = (zone: string) => new Promise<boolean>((done) => {
  const p = spawn(process.execPath, ['node_modules/vite-node/vite-node.mjs', '--mode', 'site', 'scripts/first-draw.ts', zone, String(DAYS), tmp], { stdio: 'inherit', timeout: 12 * 60_000 /* 卡住了也不拖住发布 */, env: { ...process.env, TZ: zone, NODE_ENV: 'production' } });
  p.on('exit', (code) => done(code === 0));
});
const ok = await Promise.all(ZONES.map(one));
const zones = ZONES.filter((_, i) => ok[i]);
if (zones.length) {
  const hash = createHash('sha256');
  for (const f of readdirSync(tmp).sort()) hash.update(f).update(readFileSync(`${tmp}/${f}`));
  const dir = `first-${hash.digest('hex').slice(0, 10)}`;
  rmSync(`dist/daily/${dir}`, { recursive: true, force: true });
  renameSync(tmp, `dist/daily/${dir}`);
  writeFileSync('dist/index.html', html.replace('__FIRST__', [dir, ...zones].join()));
} else rmSync(tmp, { recursive: true, force: true });
console.log(ok.every(Boolean) ? '第一屏画好了' : `⚠ 第一屏没画成：${ZONES.filter((_, i) => !ok[i]).join('、')}，这些时区照旧等脚本`);
