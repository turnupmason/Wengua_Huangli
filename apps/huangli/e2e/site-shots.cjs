/**
 * 官网介绍页（site/huangli/img/）的四张 App 截图。先起会员开发服务器：
 *   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180
 * 再跑：node e2e/site-shots.cjs [http://127.0.0.1:5180] [输出目录]   （无 playwright 浏览器时设 BROWSER_CHANNEL=msedge 或 chrome）
 * 出 PNG（深色、2 倍），转 webp：python -c "from PIL import Image;import sys;[Image.open(f'{n}.png').save(f'{n}.webp',quality=82) for n in ['today','pick','pro','dianji']]"
 * 出日课用虚构资料「某某堂」「某师傅」。
 */
let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const base = process.argv[2] || 'http://127.0.0.1:5180';
const out = process.argv[3] || '.';

(async () => {
  const browser = await pw.chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
  const phone = (h) => browser.newContext({ viewport: { width: 390, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const shot = async (h, url, name) => {
    const page = await (await phone(h)).newPage();
    await page.goto(base + url);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  await shot(700, '/#/today?d=2026-12-08', 'today');
  await shot(800, '/#/pick?e=banjia&m=2026-12&d=2026-12-08', 'pick');
  await shot(1000, '/#/dianji', 'dianji');

  // 出日课：新建婚嫁日课 → 填虚构馆号与署名、双方生肖 → 每项定第一个候选 → 定稿 → 客户日课表
  const ctx = await browser.newContext({ viewport: { width: 860, height: 800 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(base + '/#/pro');
  await page.click('text=新建婚嫁日课');
  await page.fill('input[placeholder="例：某某堂"]', '某某堂');
  await page.fill('input[placeholder="例：某师傅"]', '某师傅');
  const selects = page.locator('#pro-s-info select');
  await selects.nth(0).selectOption({ index: 1 });
  await selects.nth(2).selectOption({ index: 3 });
  for (const it of ['纳采', '安床', '嫁娶']) {
    const card = page.locator('.pro-card', { has: page.locator('h3', { hasText: it }) });
    await card.locator('.pro-cands li').first().waitFor();
    await card.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click();
  }
  await page.click('.pro-final');
  await page.click('text=客户日课表');
  await page.waitForTimeout(800);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${out}/pro.png` });
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
