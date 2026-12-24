"""从官网现有的两份 Noto Serif SC 字体提取介绍页用字。
在 apps/huangli 运行 python scripts/build-intro-fonts.py <官网 fonts 目录>。
需要 fonttools[woff] 和可供 Node 加载的 Playwright Chromium。产物跟随介绍页一起部署。
"""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

out = Path('../../site/huangli')
page = out / 'index.html'
source = Path(sys.argv[1])
# 展开所有可选段落，切换三个示例，按实际 CSS 字族分别收集标题和正文字形。
collect = r"""
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const text = { heading: '', body: '' };
  try {
    for (const width of [390, 1280]) {
      const p = await browser.newPage({ locale: 'zh-CN', viewport: { width, height: 844 } });
      await p.goto(process.argv[1]);
      await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
      const buttons = await p.locator('.sample-switch button').all();
      for (const btn of [null, ...buttons]) {
        if (btn) await btn.click();
        const parts = await p.evaluate(() => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const parts = { heading: '', body: '' };
          for (let n; (n = walker.nextNode());) {
            const el = n.parentElement;
            if (!el || el.closest('script,style')) continue;
            const f = getComputedStyle(el).fontFamily;
            if (f.includes('WenguaSerifHeading')) parts.heading += n.data;
            else if (f.includes('WenguaSerif')) parts.body += n.data;
          }
          return parts;
        });
        for (const k of Object.keys(text)) text[k] += parts[k];
      }
      await p.close();
    }
    console.log(JSON.stringify(text));
  } finally { await browser.close(); }
})();
"""
chars = json.loads(subprocess.check_output(['node', '-e', collect, page.resolve().as_uri()]))
html = page.read_text('utf8')
# 首屏「你要办什么事」的结果是脚本填的，收字时还没有：事名与星期另加
asks = '年月日周一二三四五六' + ''.join(re.findall(r' data-e="\w+">([^<]+)<', html))
for kind, text in chars.items():
    full = 'wengua-serif-' + kind + '.woff2'
    font = TTFont(source / full, recalcTimestamp=False)  # 不写当前时间：页面没变时重跑，文件名里的哈希不变
    assert font['name'].getDebugName(1).startswith('Noto Serif SC') and len(set(text)) > 200
    options = subset.Options()
    options.recalc_timestamp = False
    builder = subset.Subsetter(options=options)
    builder.populate(text=text + '0123456789，。！？：、（）' + asks)
    builder.subset(font)
    buf = BytesIO()
    font.save(buf)
    data = buf.getvalue()
    name = kind + '-' + sha256(data).hexdigest()[:10] + '.woff2'
    (out / name).write_bytes(data)
    print(name, len(data))
    url = "url('/fonts/" + full + "')"
    html = re.sub(r"url\('/huangli/app/intro/" + kind + r"-[a-f0-9]+\.woff2'\) format\('woff2'\), ", '', html)
    assert html.count(url) == 1
    html = html.replace(url, "url('/huangli/app/intro/" + name + "') format('woff2'), " + url)
page.write_text(html, encoding='utf8')
