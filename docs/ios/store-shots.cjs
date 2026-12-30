/**
 * App Store 商店图：真 iPhone 模拟器里拍的原图（.github/workflows/ios-store.yml）加上标题，出 6.9 寸 1320×2868 和 6.3 寸 1206×2622（6.3/，后台必填的是这一套），简体、繁体各十张。
 * 改版后重拍全部，一条命令（在 apps/huangli 下；要 gh 已登录、NODE_PATH 指到装了 playwright 的 node_modules）：
 *   node ../../docs/ios/store-shots.cjs shoot      # 把现在这个提交推到 ios-store/<提交号> → 等 Mac 拍完 → 取原图 → 出成品
 * 只要其中一段：
 *   node ../../docs/ios/store-shots.cjs get <run 号>   # 取某一次跑出来的原图，再出成品
 *   node ../../docs/ios/store-shots.cjs                # 原图已在手上，只重做标题
 * 原图、无损成品在 apps/huangli/node_modules/.shots/store/（不进 Git）；docs/ios/store/ 里是每张 300 KB 以内的 JPG（苹果收 JPG、PNG，不收透明的）和一张 200 像素宽的缩略拼图。
 * 拍哪几屏、哪一天、为什么：apps/huangli/e2e/ios-store/scenes.cjs。文案和取舍：docs/ios/APP_STORE.md。
 */
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..'), WORK = path.join(ROOT, 'apps/huangli/node_modules/.shots/store'), RAW = path.join(WORK, 'raw'), BIG = path.join(WORK, '成品'), OUT = path.join(__dirname, 'store');
/** 标题两行、每行最多八个字；tag 写明这一屏要不要会员（审核指南 2.3.2），不写价钱（2.3.7）。繁体由 tests/round40-18.test.ts 对着 toFan 核。 */
const COPY = [
  { raw: '1-诸书对照', t: ['两本黄历打架？', '八部古书摊开比'], fan: ['兩本黃曆打架？', '八部古書攤開比'], member: true },
  { raw: '2-最好的一天', t: ['要搬家？', '先看哪天最好'], fan: ['要搬家？', '先看哪天最好'] },
  { raw: '3-月历', t: ['订婚挑哪天？', '月历上一眼看出'], fan: ['訂婚挑哪天？', '月曆上一眼看出'], member: true },
  { raw: '4-冲到谁', t: ['填上家人生日', '冲到谁写给你看'], fan: ['填上家人生日', '沖到誰寫給你看'] },
  { raw: '5-小组件', t: ['黄历放在桌面', '每天翻一页'], fan: ['黃曆放在桌面', '每天翻一頁'], home: true },
  { raw: '6-典籍', t: ['想知道为什么', '54 部书讲给你听'], fan: ['想知道為什麼', '54 部書講給你聽'], tag: ['每部的白话讲解不用会员', '每部的白話講解不用會員'] },
  { raw: '7-办事清单', t: ['日子定好以后', '要办的列给你看'], fan: ['日子定好以後', '要辦的列給你看'] },
  { raw: '8-分享图', t: ['发给爸妈一张图', '不下载也能看'], fan: ['發給爸媽一張圖', '不下載也能看'] },
  { raw: '9-日课单', t: ['几件事的日子', '排成一张日课单'], fan: ['幾件事的日子', '排成一張日課單'], member: true },
  { raw: '10-今日深色', t: ['每天早上', '先看一眼今天'], fan: ['每天早上', '先看一眼今天'], dark: true },
];
const TAG = { member: ['这一屏是会员功能', '這一屏是會員功能'], free: ['不用登录，不用会员', '不用登入，不用會員'] };
const gh = (...a) => execFileSync('gh', a, { cwd: ROOT, encoding: 'utf8' }).trim();
function get(run) {
  const tmp = path.join(WORK, `run-${run}`); fs.mkdirSync(tmp, { recursive: true });
  for (const n of ['ios-store-app', 'ios-store-widget']) if (!fs.existsSync(path.join(tmp, n))) gh('run', 'download', String(run), '-n', n, '-D', path.join(tmp, n));
  for (const z of ['简体', '繁体']) {
    fs.mkdirSync(path.join(RAW, z), { recursive: true });
    for (const f of fs.readdirSync(path.join(tmp, 'ios-store-app', z))) fs.copyFileSync(path.join(tmp, 'ios-store-app', z, f), path.join(RAW, z, f));
    for (const k of ['桌面', '锁屏']) { // 界面测试的附件：manifest.json 里写着哪个文件是哪张
      const d = path.join(tmp, 'ios-store-widget', '过程', `${z}-${k}`), m = path.join(d, 'manifest.json');
      if (!fs.existsSync(m)) { console.log(`✗ ${z}${k}那张没拍到`); continue; }
      for (const a of JSON.parse(fs.readFileSync(m, 'utf8')).flatMap((t) => t.attachments)) { const name = /^(5-小组件|11-锁屏)/.exec(a.suggestedHumanReadableName)?.[1]; if (name) fs.copyFileSync(path.join(d, a.exportedFileName), path.join(RAW, z, `${name}.png`)); }
    }
  }
}
function shoot() {
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(), branch = `ios-store/${sha.slice(0, 8)}`;
  execFileSync('git', ['push', '-q', 'origin', `HEAD:refs/heads/${branch}`], { cwd: ROOT, stdio: 'inherit' });
  let run = ''; for (let i = 0; i < 20 && !run; i++) { execFileSync(process.execPath, ['-e', 'setTimeout(()=>{},6000)']); run = gh('run', 'list', '-b', branch, '-w', 'ios-store.yml', '-L', '1', '--json', 'databaseId', '--jq', '.[0].databaseId // ""'); }
  if (!run) throw new Error('推上去了，但没看到它开始跑：到 GitHub 的 Actions 页看看');
  console.log(`在 Mac 上拍：run ${run}（排队加拍一个钟头上下）`);
  try { execFileSync('gh', ['run', 'watch', run, '--exit-status', '-i', '60'], { cwd: ROOT, stdio: 'ignore' }); } catch { console.log('有几屏没拍成，先把拍到的取回来，看 过程/ 里的记录'); }
  return run;
}
const SERIF = path.join(ROOT, 'apps/huangli/node_modules/@fontsource/noto-serif-sc/900.css'); // 和 App 里大号日子同一套宋体
const HAS = (() => { const r = [...fs.readFileSync(SERIF, 'utf8').matchAll(/unicode-range:\s*([^;]+);/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().slice(2).split('-').map((h) => parseInt(h, 16)))); return (ch) => r.some(([x, y = x]) => ch.codePointAt(0) >= x && ch.codePointAt(0) <= y); })();
const url = (f) => require('node:url').pathToFileURL(f).href;
/** 版式：产品自己的样子——撕历的墨色抬头加九个装订孔，纸底，宋体黑字；手机画面占满下半张，切在底栏上面。 */
const html = (c, i) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${url(SERIF)}"><style>*{margin:0;box-sizing:border-box}
body{width:1320px;height:2870px;overflow:hidden;position:relative;background:${c.dark ? '#171f1d' : '#f8f5ec'};color:${c.dark ? '#f4ecd6' : '#211f1a'};font-family:'Noto Serif SC',"Microsoft YaHei UI",sans-serif}
.band{height:118px;background:${c.dark ? '#2b3b36' : '#1d2c28'};display:flex;justify-content:center;gap:88px;padding-top:34px}.band i{width:26px;height:26px;border-radius:50%;background:#f4ecd6;opacity:.75}
h1{font-weight:900;font-size:146px;line-height:186px;text-align:center;margin-top:62px;white-space:nowrap}
p{font:600 46px/64px "Microsoft YaHei UI","PingFang SC",sans-serif;text-align:center;margin-top:22px;color:${c.dark ? '#c9bfa6' : '#665f52'}}
.m{color:${c.dark ? '#e0b978' : '#8a5a12'}}
.phone{position:absolute;left:96px;top:722px;width:1128px;height:2300px;border-radius:112px 112px 0 0;border:14px solid ${c.dark ? '#3a4a45' : '#1d2c28'};border-bottom:0;overflow:hidden;background:#000}
.phone img{width:1100px;display:block}
.q{margin-right:-.5em} /* 问号的字形只占左半格，按整格居中看着偏左 */
/* 桌面那张是界面测试截的，截不到灵动岛，照别的几张（同一台机型）的位置补上；放大 1.1%，底栏里的图标正好切在画面外 */
.home img{width:1112px;margin-left:-6px}.home::after{content:'';position:absolute;left:394px;top:35px;width:312px;height:92px;border-radius:46px;background:#000}
</style><div class="band">${'<i></i>'.repeat(9)}</div><h1>${(i ? c.fan : c.t).join('<br>').replace(/？/g, '<span class="q">？</span>')}</h1><p class="${c.member ? 'm' : ''}">${c.tag ? c.tag[i] : TAG[c.member ? 'member' : 'free'][i]}</p><div class="phone${c.home ? ' home' : ''}"><img src="${c.img}"></div>`;
async function compose() {
  const { chromium } = require('playwright'), b = await chromium.launch(); let bad = 0;
  fs.mkdirSync(BIG, { recursive: true }); fs.mkdirSync(path.join(OUT, '6.3'), { recursive: true });
  const p = await b.newPage({ viewport: { width: 1320, height: 2868 } }), small = await b.newPage({ viewport: { width: 1320, height: 2870 }, deviceScaleFactor: 1206 / 1320 }), thumbs = [], tmp = path.join(WORK, 'page.html');
  for (const [i, z] of ['简体', '繁体'].entries()) for (const [k, c] of COPY.entries()) {
    const f = path.join(RAW, z, `${c.raw}.png`); if (!fs.existsSync(f)) { console.log(`✗ 缺原图 ${z}/${c.raw}`); bad++; continue; }
    fs.writeFileSync(tmp, html({ ...c, img: url(f) }, i)); for (const x of [p, small]) { await x.goto(url(tmp)); await x.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((m) => m.decode())))); }
    const [w, h, over] = await p.evaluate(() => { const g = document.querySelector('img'), r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return [g.naturalWidth, g.naturalHeight, Math.max(...[...r.getClientRects()].map((x) => x.width))]; });
    const miss = [...(i ? c.fan : c.t).join('')].filter((x) => !HAS(x)).join('');
    if (w !== 1320 || h !== 2868) { console.log(`✗ ${z}/${c.raw} 原图 ${w}×${h}，不是 1320×2868`); bad++; }
    if (over > 1200) { console.log(`✗ ${z} 第 ${k + 1} 张标题太宽 ${Math.round(over)}`); bad++; }
    if (miss) { console.log(`✗ ${z} 第 ${k + 1} 张标题这几个字宋体里没有：${miss}`); bad++; }
    const name = `${z}-${String(k + 1).padStart(2, '0')}`; await p.screenshot({ path: path.join(BIG, `${name}.png`) });
    await small.screenshot({ path: path.join(OUT, '6.3', `${name}.jpg`), type: 'jpeg', quality: 94 }); // 后台必填的那一套：从原图直接出，不拿压过的再缩
    let q = 88, jpg; do { jpg = await p.screenshot({ type: 'jpeg', quality: q }); q -= 4; } while (jpg.length > 300 * 1024 && q > 40);
    fs.writeFileSync(path.join(OUT, `${name}.jpg`), jpg); thumbs.push([z, `data:image/jpeg;base64,${jpg.toString('base64')}`]); console.log(`✓ ${name} ${Math.round(jpg.length / 1024)} KB`);
  }
  // 手机搜索结果里那么小：每张 200 像素宽，看还认不认得出
  await p.setViewportSize({ width: 2120, height: 900 });
  await p.setContent(`<style>body{margin:0;padding:10px;background:#fff;display:grid;grid-template-columns:repeat(10,200px);gap:10px}img{width:200px;border-radius:12px}</style>${thumbs.map(([, u]) => `<img src="${u}">`).join('')}`);
  await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, '缩略.jpg'), type: 'jpeg', quality: 82 }); await b.close();
  if (bad) process.exit(1);
}
module.exports = { COPY, TAG };
if (require.main === module) { const [,, step, id] = process.argv; if (step === 'shoot') get(shoot()); else if (step === 'get') get(id); compose(); }
