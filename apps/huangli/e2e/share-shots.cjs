// 把各处分享图存成 PNG，改版式后对照看：node e2e/share-shots.cjs http://127.0.0.1:5821 <输出目录>（会员模式的开发服务器）
const { chromium } = require('playwright');
const fs = require('fs');
const [base, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const pages = [
  ['today', '#/today', '分享图片'],
  ['pick-banjia', '#/pick?e=banjia&m=2027-01&d=2027-01-05', '分享图片'],
  ['pick-anzang', '#/pick?e=anzang&m=2027-01&d=2027-01-11', '分享图片'],
  ['jiemeng', '#/tuisuan/jiemeng', '分享图片', async (p) => { await p.getByPlaceholder('梦见……').fill('梦见一条蛇在水里，我坐船过河'); await p.getByRole('button', { name: '解梦', exact: true }).click(); await p.waitForTimeout(2500); }],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, hash, btn, prep] of pages) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto(base + '/' + hash);
    await p.waitForTimeout(2500);
    if (prep) await prep(p);
    const btns = p.getByRole('button', { name: btn });
    if (!(await btns.count())) { console.log(name, '没有按钮'); await p.close(); continue; }
    await btns.first().click();
    await p.waitForSelector('.share-preview img', { timeout: 20000 });
    await p.waitForTimeout(500);
    const data = await p.evaluate(() => {
      const im = document.querySelector('.share-preview img');
      const c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      c.getContext('2d').drawImage(im, 0, 0);
      return c.toDataURL('image/png');
    });
    fs.writeFileSync(`${out}/${name}.png`, Buffer.from(data.split(',')[1], 'base64'));
    console.log(name, 'ok');
    await p.close();
  }
  await b.close();
})();
