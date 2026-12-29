/**
 * 交互自查（2026-12-14 入库；起因：今日「常看 → 编辑」删加事项后关不上）。
 * 每页逐个点开能展开的东西（带 aria-expanded 的按钮、弹出层 role=dialog），检查：
 *   1. 点了有反应（aria-expanded 变 true、或出现对话框、或页面内容变了）；
 *   2. 打开后翻到展开内容的最底下，屏幕上仍能找到收起的办法（原按钮、「完成／关闭／收起／取消／×」按钮），或按 Esc 能收；
 *   3. 收起后状态复原（aria-expanded 回到 false、对话框消失）；
 *   4. 全程没有脚本报错。
 * <details> 是普通折叠段落（点标题收），只查能否打开、打开后不空。
 *   node e2e/interaction-audit.cjs http://127.0.0.1:5180
 * 环境变量：WIDTHS（默认 390,1280）、ONLY（只跑路径含此字串的页）。有问题时退出码 1。需要 Playwright。
 */
const { chromium } = require('playwright');

const BASE = process.argv[2];
if (!BASE) throw new Error('用法：node e2e/interaction-audit.cjs <网址>');
const WIDTHS = (process.env.WIDTHS || '390,1280').split(',').map(Number);
const PAGES = ['#/today', '#/today?d=2027-01-05', '#/pick?e=banjia&m=2027-01', '#/pick?e=jiaqu&m=2027-01', '#/pick?e=anzang&m=2027-01', '#/pick?e=titai&m=2027-01', '#/pick?e=kaoshi&m=2027-01',
  '#/tuisuan', '#/tuisuan/qiming', '#/tuisuan/hehun', '#/tuisuan/jiemeng', '#/tuisuan/zuoqi', '#/tuisuan/riqi', '#/tuisuan/nianjing', '#/tuisuan/menshui', '#/tuisuan/xiaoliuren', '#/tuisuan/zhanyan', '#/tuisuan/shendan', '#/tuisuan/chuxing', '#/tuisuan/yingqin', '#/tuisuan/wenchang', '#/tuisuan/suyao', '#/tuisuan/guansha', '#/tuisuan/anzao', '#/tuisuan/xiufang', '#/tuisuan/donggong', '#/tuisuan/benming', '#/pro', '#/dianji']
  .filter((p) => !process.env.ONLY || p.includes(process.env.ONLY));
const CLOSE = /^(完成|关闭|關閉|收起|取消|×|✕|返回|好|知道了|Close|Done)$|关闭|收起|關閉/;

(async () => {
  const browser = await chromium.launch();
  let problems = 0;
  const say = (w, pg, msg) => { problems++; console.log(`${w} ${pg}  ${msg}`); };
  for (const w of WIDTHS) {
    const mobile = w < 700;
    const ctx = await browser.newContext({ viewport: { width: w, height: mobile ? 844 : 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript(() => { try { localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })); } catch {} });
    for (const pg of PAGES) {
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`${BASE}/${pg}`, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
      await page.waitForTimeout(1500);
      // 给每个可展开的按钮编号（只编一次：展开后新冒出来的不追）
      const n = await page.evaluate(() => {
        // 带 aria-expanded／aria-haspopup 的，加上字面是「编辑、设置、筛选、更多、添加、新建、填、分享、换」开头的按钮（删除、清空、退出、付款类不点）
        const OPENER = /^(编辑|修改|设置|筛选|更多|展开|添加|新建|填|分享|换|选择|切换|字号|繁|简|登录|我家|看全部|全部)/;
        const RISKY = /删|清空|退出|付|订阅|恢复购买|导入|重置/;
        const xs = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && !b.closest('[hidden]') && !b.disabled
          && (b.getAttribute('aria-expanded') === 'false' || b.hasAttribute('aria-haspopup') || OPENER.test((b.textContent || '').trim()))
          // “我家”可能是当前选中的资料套名。它保持选中状态，不是打开面板的开关。
          && !b.matches('.alm-jia-sets > button[aria-pressed="true"]')
          && !RISKY.test((b.getAttribute('aria-label') || '') + (b.textContent || '')));
        xs.forEach((b, i) => b.setAttribute('data-ia', String(i)));
        return xs.length;
      });
      for (let i = 0; i < n; i++) {
        const sel = `[data-ia="${i}"]`;
        const el = await page.$(sel);
        if (!el || !(await el.isVisible())) continue;
        const label = (await el.evaluate((b) => (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 20))) || `#${i}`;
        const before = await page.evaluate((s) => {
          const hs = []; for (let a = document.querySelector(s); a && a !== document.body; a = a.parentElement) hs.push(a.getBoundingClientRect().height);
          return { y: scrollY, html: document.body.innerHTML.length, dialogs: document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]').length, hash: location.hash, hs };
        }, sel);
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await el.click({ timeout: 5000 }).catch((e) => say(w, pg, `「${label}」点不到：${e.message.split('\n')[0]}`));
        await page.waitForTimeout(500);
        // 分享图等字体和绘制完成才弹窗。先等当前按钮结束忙碌，再检查弹窗并按 Esc。
        await page.waitForFunction(s => document.querySelector(s)?.getAttribute('aria-busy') !== 'true', sel, { timeout: 15000 });
        const after = await page.evaluate((s) => {
          const b = document.querySelector(s);
          const dlg = [...document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]')].filter((d) => d.getClientRects().length);
          const ctrl = b?.getAttribute('aria-controls');
          const region = dlg.at(-1) || (ctrl && document.getElementById(ctrl)) || null;
          return { y: scrollY, exp: b?.getAttribute('aria-expanded'), dialogs: dlg.length, html: document.body.innerHTML.length, hash: location.hash, region: !!region, gone: !b || !b.isConnected };
        }, sel);
        if (after.hash !== before.hash) { await page.goBack().catch(() => {}); await page.waitForTimeout(800); continue; } // 跳页的按钮另算
        const opened = after.exp === 'true' || after.dialogs > before.dialogs || Math.abs(after.html - before.html) > 40;
        if (!opened) { if (Math.abs(after.y - before.y) < 40) say(w, pg, `「${label}」点了没反应`); await page.evaluate(() => scrollTo(0, 0)); continue; } // 只是翻到页面别处的，算有反应
        // 翻到打开内容的最底下，看还找不找得到收起的办法
        const reach = await page.evaluate(([s, re, hs]) => {
          const CLOSE_RE = new RegExp(re);
          const b = document.querySelector(s);
          const dlg = [...document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]')].filter((d) => d.getClientRects().length).at(-1);
          const ctrl = b?.getAttribute('aria-controls');
          let region = dlg || (ctrl && document.getElementById(ctrl)) || null;
          if (!region && b) { let k = 0; for (let a = b; a && a !== document.body; a = a.parentElement, k++) if (a.getBoundingClientRect().height - (hs[k] ?? 0) > 120) { region = a; break; } }
          if (!region) return 'small'; // 展开的东西不高，原按钮就在旁边
          if (!dlg) {
            const r = region.getBoundingClientRect();
            const panel = region.closest('.alm-side');
            if (panel && panel !== region && panel.scrollHeight > panel.clientHeight && /auto|scroll/.test(getComputedStyle(panel).overflowY)) {
              // 桌面日签在独立的滚动栏内，翻动外层页面无法到达宜忌列表末尾。
              const end = panel.getBoundingClientRect().top + panel.clientTop + panel.clientHeight;
              panel.scrollBy({ top: r.bottom - end + 10, behavior: 'instant' });
              if (panel.getBoundingClientRect().bottom > innerHeight) panel.scrollIntoView({ block: 'end', behavior: 'instant' });
            } else {
              if (r.height < innerHeight * 0.8) return 'small';
              const bar = [...document.querySelectorAll('.app-tabbar')].find((x) => x.getClientRects().length);
              window.scrollBy(0, r.bottom - innerHeight + 10 + (bar ? bar.getBoundingClientRect().height : 0));
            }
          }
          const inView = (e) => { const r = e.getBoundingClientRect(); if (!r.width || r.bottom <= 0 || r.top >= innerHeight) return false; const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20)); return !!hit && (hit === e || e.contains(hit)); };
          if (b && b.isConnected && inView(b)) return 'toggle';
          const scope = dlg || document;
          const closer = [...scope.querySelectorAll('button, a[role="button"]')].find((x) => CLOSE_RE.test((x.getAttribute('aria-label') || x.textContent || '').trim()) && inView(x));
          return closer ? 'closer:' + (closer.getAttribute('aria-label') || closer.textContent).trim() : '';
        }, [sel, CLOSE.source, before.hs]);
        if (reach === 'toggle' && await el.evaluate(b => b.classList.contains('leaf-more'))) {
          // 宜忌按钮展开后移到列表末尾。实际点按复核，避免只靠 DOM 模拟点击而漏掉遮挡。
          await el.click({ timeout: 3000 });
          await page.waitForFunction(s => document.querySelector(s)?.getAttribute('aria-expanded') === 'false', sel, { timeout: 3000 });
        } else await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        const closed = await page.evaluate(([s, n0]) => { const b = document.querySelector(s); const d = [...document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]')].filter((x) => x.getClientRects().length).length; return (b ? b.getAttribute('aria-expanded') !== 'true' : true) && d <= n0; }, [sel, before.dialogs]);
        if (!reach && !closed) say(w, pg, `「${label}」打开后翻到底，屏幕上找不到收起的按钮，Esc 也收不了`);
        if (!closed) {
          // 用找到的办法收
          await page.evaluate(([s, re]) => {
            const CLOSE_RE = new RegExp(re);
            const b = document.querySelector(s);
            const dlg = [...document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]')].filter((d) => d.getClientRects().length).at(-1);
            const c = (dlg || document).querySelector('button[aria-label*="关闭"], button[aria-label*="收起"]') || [...(dlg || document).querySelectorAll('button')].find((x) => CLOSE_RE.test((x.getAttribute('aria-label') || x.textContent || '').trim()));
            if (dlg && c) c.click(); else if (b && b.getAttribute('aria-expanded') === 'true') b.click();
          }, [sel, CLOSE.source]);
          await page.waitForTimeout(500);
          const ok = await page.evaluate(([s, n0]) => { const b = document.querySelector(s); const d = [...document.querySelectorAll('[role="dialog"]:not([hidden]), dialog[open]')].filter((x) => x.getClientRects().length).length; return (b ? b.getAttribute('aria-expanded') !== 'true' : true) && d <= n0; }, [sel, before.dialogs]);
          if (!ok) say(w, pg, `「${label}」收不回去（按钮还是展开状态或对话框还在）`);
        }
        await page.evaluate(() => scrollTo(0, 0));
      }
      // <details>：打开后不空
      // 「我家」等表单首次展开才挂载。实际点标题，等浏览器派发 toggle 后再查内容。
      for (const summary of await page.$$('details > summary:visible')) {
        if (!await summary.isVisible()) continue;
        const label = (await summary.textContent() || '').trim().slice(0, 20);
        const wasOpen = await summary.evaluate(el => el.parentElement.open);
        await page.waitForTimeout(600); // 上一段刚收起，页面还在往回挪，停稳了再点
        if (!wasOpen) await summary.click({ timeout: 5000 });
        const ok = await page.waitForFunction(el => {
          const d = el.parentElement;
          return d?.open && [...d.children].some(c =>
            c.tagName !== 'SUMMARY' && c.getClientRects().length &&
            (c.textContent.trim() || c.matches('img,svg,canvas,button,input') || c.querySelector('img,svg,canvas,button,input')));
        }, summary, { timeout: 2000 }).catch(() => false);
        if (!ok) say(w, pg, `折叠段「${label}」未打开或内容为空`);
        if (!wasOpen && await summary.isVisible() && await summary.evaluate(el => el.parentElement.open)) await summary.click({ timeout: 5000 });
      }
      for (const e of errs) say(w, pg, `脚本报错：${e.slice(0, 120)}`);
      console.error(`… ${w} ${pg} ${n} 个可展开`);
      await page.close();
    }
    await ctx.close();
  }
  console.log(`共 ${problems} 处`);
  await browser.close();
  process.exit(problems ? 1 : 0);
})();
