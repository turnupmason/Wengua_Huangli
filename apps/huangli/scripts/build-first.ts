/**
 * 头一回来的手机先看到的那一屏（2026-12-25：慢网上脚本要十几秒才下完）。构建时把真页面（src/ui/App.tsx）按每一天、每个钟点画一遍，
 * 存下第一屏的 HTML；scripts/first-hint.js 先摆上，脚本到了由 src/services/first.ts 接过去。句子、等级全由页面自己的代码算，这里不另写。
 * 在 build-daily.ts 之后跑（要它写好的日签）。画不出来不拦发布：没有这份，页面照旧从「正在加载」开始。
 */
import { spawn } from 'node:child_process';
import { availableParallelism, freemem, totalmem } from 'node:os';
import { FIRST_ZONES } from './first-pages';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';

// shortcut: 别的时区照旧等脚本；那边头一回来的人多了，在 first-pages.ts 加一条
const ZONES = process.env.FIRST_ZONES?.split(',') ?? Object.keys(FIRST_ZONES);
// 最多四个一起画。前四个（国内、美国）每个最多 5 分钟（连装程序的时间算在内），后面的 3 分钟：到点就停，画到哪天算哪天，整步 8 分钟出头；线上别的步骤要六七分钟（2026-12-29 整趟 17 分 50 秒），不顶着 Cloudflare 20 分钟的上限
const AT_ONCE = Math.min(4, availableParallelism()), minutes = (i: number) => (i < 4 ? 5 : 3) * AT_ONCE / 4;
// shortcut: 从构建那天起画 30 天，超过 30 天没发新版就照旧等脚本；发版变稀了再加长
const DAYS = Number(process.env.FIRST_DAYS ?? 30);
const tmp = 'dist/daily/first-tmp';
const html = readFileSync('dist/index.html', 'utf8');
if (!html.includes('__FIRST__')) throw Error('官网入口缺少第一屏的位置');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const log = [`${availableParallelism()} 核，内存 ${Math.round(totalmem() / 1e6)} MB、空 ${Math.round(freemem() / 1e6)} MB，node ${process.version}`];
const one = (zone: string, max: number) => new Promise<boolean>((done) => {
  const t = Date.now(); let said = '';
  const p = spawn(process.execPath, ['--max-old-space-size=1200' /* 不限的话一个吃到 1.4 GB */, 'node_modules/vite-node/vite-node.mjs', '--mode', 'site', 'scripts/first-draw.ts', zone, String(DAYS), String(max), tmp], { stdio: ['ignore', 'inherit', 'pipe'], timeout: (max + 1) * 60_000 /* 卡住了也不拖住发布 */, env: { ...process.env, TZ: zone, NODE_ENV: 'production' } });
  p.stderr.on('data', (x) => { process.stderr.write(x); said = (said + x).slice(-1500); });
  p.on('close', (code, signal) => { log.push(`${zone} ${Math.round((Date.now() - t) / 1000)} 秒，退出 ${code ?? signal}，空 ${Math.round(freemem() / 1e6)} MB${code === 0 ? '' : `\n${said}`}`); done(code === 0); });
});
const ok: boolean[] = [], queue = ZONES.keys();
// 云端一次会有几个刚启动就停掉，每次不是同一批（2026-12-29）：一分半内停的马上重开，最多三次；原因记在 daily/first-log.txt，线上能直接看
await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (const i of queue) for (let k = 0; k < 3 && !ok[i]; k++) { const t = Date.now(); ok[i] = await one(ZONES[i], minutes(i)); if (Date.now() - t > 90_000) break; } }));
writeFileSync('dist/daily/first-log.txt', log.join('\n').replaceAll(process.cwd(), '.'));
const zones = ZONES.filter((_, i) => ok[i]);
if (zones.length) {
  const hash = createHash('sha256');
  for (const f of readdirSync(tmp).sort()) hash.update(f).update(readFileSync(`${tmp}/${f}`));
  const dir = `first-${hash.digest('hex').slice(0, 10)}`;
  rmSync(`dist/daily/${dir}`, { recursive: true, force: true });
  renameSync(tmp, `dist/daily/${dir}`);
  writeFileSync('dist/index.html', html.replace('__FIRST__', [dir, ...zones.map((z) => (FIRST_ZONES[z] === 'zh-CN' ? z : `${z}@${FIRST_ZONES[z]}`))].join()));
} else rmSync(tmp, { recursive: true, force: true });
console.log(ok.every(Boolean) ? '第一屏画好了' : `⚠ 第一屏没画成：${ZONES.filter((_, i) => !ok[i]).join('、')}，这些时区照旧等脚本`);
