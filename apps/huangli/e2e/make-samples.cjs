/**
 * 付费卡上「先看一张样单」：每种日课单各一张（丧事、安葬白底）。用 e2e/results/pro.cjs 的虚构委托，改成家用，照常定稿，
 * 存下快照 src/domain/sampleSheet.ts 和缩略图 src/ui/samples/<类>.webp。单子的样子大改了才要重跑。
 * node e2e/make-samples.cjs <会员的开发服务器>      要 chromium（存 webp）
 * node e2e/make-samples.cjs <服务器> marriage    只重出这几类，别的原样留着
 */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const { open } = require('./screens.cjs');
const { seeds } = require('./results/pro.cjs');
const SRC = path.join(__dirname, '../src'), DATA = path.join(SRC, 'domain/sampleSheet.ts'), PICS = path.join(SRC, 'ui/samples');
const only = (c, id) => ({ ...c, items: [id], choices: { [id]: c.choices[id] } });
const d = (date, hour) => ({ date, hour, hourFrom: 'pick' });
/** 新郎属兔（2027 未年不逢冲太岁）；新娘属蛇：和官网「2027 年 9 月结婚」那页写的一样，9 月 11 日六部书都说可以、她也不逢行嫁月不利。 */
const wed = { ...seeds.婚嫁, couple: { groom: '卯', groomGz: '己卯', bride: '巳', brideGz: '辛巳' }, from: '2027-07', months: 3, choices: { nacai: d('2027-07-23', '巳时（9–11 点，上午）'), anchuang: d('2027-09-06', '酉时（17–19 点，傍晚）'), jiaqu: d('2027-09-11', '巳时（9–11 点，上午）') } };
const ALL = { marriage: wed, ruzhai: seeds.入宅, zhuangxiu: seeds.装修入伙, kaidian: seeds.开店, baobao: seeds.宝宝, zaozang: { ...only(seeds.建房安葬, 'shuzao'), fen: null }, anzang: only(seeds.建房安葬, 'anzang'), sangshi: seeds.丧事 };
const settle = async (page) => { for (let i = 0, last = -1, same = 0; i < 80 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (/正在.{1,14}…/.test(document.body.innerText) ? Math.random() : 0)); same = l === last ? same + 1 : 0; last = l; } };
const LIST = process.argv[3] ? Object.fromEntries(process.argv[3].split(',').map((k) => [k, ALL[k]])) : ALL;
(async () => {
  const out = Object.fromEntries([...fs.readFileSync(DATA, 'utf8').matchAll(/^  (\w+): (\{.*\}),\r?$/gm)].map((m) => [m[1], JSON.parse(m[2])])); fs.mkdirSync(PICS, { recursive: true });
  const b = await chromium.launch();
  for (const [key, c] of Object.entries(LIST)) {
    const mine = { ...c, home: true, office: '', master: '', addr: undefined, phone: undefined, client: key === 'sangshi' || key === 'anzang' ? '家里人' : '爸妈' };
    const { page, ctx } = await open(b, process.argv[2], { name: key, hash: `#/pro?c=${c.id}`, ls: { 'huangli.pro.v1': JSON.stringify([mine]) }, at: '2026-12-24T10:05' }, { width: 1100, height: 1300 });
    await settle(page);
    const sure = page.getByRole('checkbox', { name: /^已核对/ }); if (await sure.count()) { await sure.check(); await page.clock.runFor(400); }
    await page.getByRole('button', { name: '定稿', exact: true }).click(); await settle(page);
    const done = await page.evaluate(() => JSON.parse(localStorage.getItem('huangli.pro.v1'))[0]);
    out[key] = { ...done, choices: {} };
    await page.locator('#pro-client-1').click(); await settle(page);
    const png = (await page.locator('.print-sheet').first().screenshot()).toString('base64');
    const webp = await page.evaluate(async (src) => { const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode(); const cv = document.createElement('canvas'); cv.width = 348; cv.height = 492; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 348, 492); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 348, (i.height * 348) / i.width); return cv.toDataURL('image/webp', 0.8).split(',')[1]; }, png);
    fs.writeFileSync(path.join(PICS, `${key}.webp`), Buffer.from(webp, 'base64'));
    console.log(key, Buffer.from(webp, 'base64').length); await ctx.close();
  }
  await b.close();
  fs.writeFileSync(DATA, `import type { Commission } from './pro';\n/** 给免费用户看的样单（第十一轮 r30-5）：人名、日子都是虚构的，在日课单页照常定稿后存下的快照；只看成品长什么样，不随规则重算。每种单子一张，由 e2e/make-samples.cjs 生成。 */\nexport const SAMPLES = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},\n`).join('')}} as unknown as Record<string, Commission>;\nexport const SAMPLE = SAMPLES.marriage;\n`);
})();
