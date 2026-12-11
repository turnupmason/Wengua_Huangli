// 只在开发服务器上用（main.tsx 里 import.meta.env.DEV 才载入）：iOS 模拟器真 Safari 量今日首屏四样（总评、冲不冲你、好时辰、宜第一行）。
// e2e/ios-sim-shots.sh 用 simctl openurl 打开 `/?fold=<标签>&jia=<我家 JSON 或 none>#/today?d=…`：
// 先按 jia 写好「我家」再去掉 jia 重开；第二次打开等页面排好，量位置发给开发服务器 /__fold（vite.config.ts，设了 HUANGLI_FOLD_OUT 才收）。
const q = new URLSearchParams(location.search);
const tag = q.get('fold');
const jia = q.get('jia');
if (tag && jia !== null) {
  try {
    if (jia === 'none') localStorage.removeItem('huangli.jia.v2');
    else localStorage.setItem('huangli.jia.v2', jia);
  } catch {
    /* 私密模式 */
  }
  q.delete('jia');
  location.replace(`${location.pathname}?${q}${location.hash}`);
} else if (tag) {
  const measure = () => {
    const nav = document.querySelector('.app-tabbar');
    const H = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
    const b = (el: Element | null) => (el ? Math.round(el.getBoundingClientRect().bottom) : null);
    const yi = document.querySelector('.leaf-yiji .is-yi li') || document.querySelector('.leaf-yiji .is-yi .none');
    let yiLine: number | null = null;
    if (yi) {
      const r = document.createRange();
      r.selectNodeContents(yi.firstChild || yi);
      yiLine = Math.round((r.getClientRects()[0] || yi.getBoundingClientRect()).bottom);
    }
    const f = { 屏宽: innerWidth, 屏高: innerHeight, 底栏: Math.round(H), 总评: b(document.querySelector('.leaf-sum')), 冲不冲: b(document.querySelector('.leaf-chong-top')), 好时辰: b(document.querySelector('.leaf-hours')), 宜第一行: yiLine, 横向: document.documentElement.scrollWidth - innerWidth };
    const miss = (['总评', '冲不冲', '好时辰', '宜第一行'] as const).filter((k) => f[k] === null || f[k]! > f.底栏);
    const line = `${tag} ${JSON.stringify(f)} ${miss.length || f.横向 > 0 ? `✗${miss.length ? ' 看不到：' + miss.join('、') : ''}${f.横向 > 0 ? ' 横向溢出' : ''}` : '✓'}`;
    fetch('/__fold', { method: 'POST', body: line }).catch(() => {});
  };
  // 等宜忌出来再量（开发服务器头回编译慢）；最多等 20 秒
  const t0 = Date.now();
  const wait = () => (document.querySelector('.leaf-yiji') || Date.now() - t0 > 20000 ? setTimeout(measure, 1500) : setTimeout(wait, 300));
  wait();
}
export {};
