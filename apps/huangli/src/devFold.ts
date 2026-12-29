// 只在开发服务器上用（main.tsx 里 import.meta.env.DEV 才载入）：iOS 模拟器真 Safari 量今日首屏四样（总评、冲不冲你、好时辰、宜第一行）。
// e2e/ios-sim-shots.sh 用 simctl openurl 打开 `/?fold=<标签>&jia=<预设名或 none>#/today?d=…`：
// 先按 jia 写好「我家」再去掉 jia 重开；第二次打开等页面排好，量位置发给开发服务器 /__fold（vite.config.ts，设了 HUANGLI_FOLD_OUT 才收）。
const q = new URLSearchParams(location.search);
const tag = q.get('fold');
const jia = q.get('jia');
// 虚构的「我家」预设（与 e2e/ios-fold.cjs 同一套）。地址只传英文名字（single 一个人、couple 夫妻孕妇、kids 带孩子长辈）：长串 JSON 经 simctl openurl 传过去会被弄坏（云端第八次四套量出来一样）
const PRESETS: Record<string, object> = {
  single: { name: '我', single: true, sex: '男', birth: '1998-05-16' },
  couple: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true, shan: '子', kids: [{ name: '大宝', birth: '2021-06-01' }] },
  kids: { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] },
};
if (tag && jia !== null) {
  try {
    // 名字后带 5（如 kids5）＝同一套我家、常看存满 5 件（第七轮回归 r1：满 5 件时 iPhone 17 宜第一行掉出首屏，原来只量默认 4 件）
    const five = /5$/.test(jia);
    const set = PRESETS[jia.replace(/5$/, '')];
    if (!set) localStorage.removeItem('huangli.jia.v2');
    else localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [set] }));
    if (five) localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi']));
    else localStorage.removeItem('huangli.often');
  } catch {
    /* 私密模式 */
  }
  q.delete('jia');
  location.replace(`${location.pathname}?${q}${location.hash}`);
} else if (tag) {
  // 逐页检查确认当前标签、事项和指定日期，避免 Safari 截到上一页。
  const sections: Record<string, string> = { pro: '.pro-start', tuisuan: '.dj-tools', dianji: '.dj-books li', profamily: '.print-sheet' };
  const events: Record<string, string> = { banjia: '搬家入宅', jiaqu: '婚嫁', chuxing: '出行', anzang: '安葬' };
  const screenReady = () => {
    const [page, event] = tag.split('_').slice(2);
    if (page !== 'pick' && !Object.hasOwn(sections, page)) return false;
    if (!document.querySelector(`a[aria-current="page"][href="#/${page === 'profamily' ? 'pro' : page}"]`)) return false;
    if (page !== 'pick') return !!document.querySelector(sections[page]);
    const date = document.querySelector('.alm-cell[aria-pressed="true"]')?.getAttribute('data-date');
    if (!events[event] || !document.querySelector('.alm-picked b')?.textContent?.includes(events[event])) return false;
    const target = event === 'banjia' ? '2027-01-23' : event === 'jiaqu' ? '2027-03' : '2027-01';
    // 交节提醒也会使用 .is-error 的颜色。以当月选中日和已排好的该事项结论为准。
    if (!date?.startsWith(target)) return false;
    const basis = document.querySelector('.alm-side .alm-basis[aria-busy="false"]');
    if (!basis || !document.querySelector('.alm-side .leaf-sum')) return false;
    // 婚嫁初次打开还没有填新人生肖，此时只显示通用日历和两个选择框。
    if (event === 'jiaqu') return document.querySelectorAll('.alm-couple select').length === 2;
    return !!basis.querySelector('.alm-verdict-head')?.textContent?.includes(events[event]);
  };
  const measure = () => {
    // Safari 首次打开可能仍在起始页，不能把上一页或后台标签当作目标日。
    const date = document.querySelector<HTMLInputElement>('.today-date input')?.value;
    const expected = tag.match(/_(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (document.hidden || !date || (expected && expected !== date) || Number(document.querySelector('.leaf-day')?.textContent) !== Number(date.slice(-2))) return;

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
    const f = { 屏宽: innerWidth, 屏高: innerHeight, 底栏: Math.round(H), 总评: b(document.querySelector('.leaf-sum')), 冲不冲: b(document.querySelector('.leaf-chong-top')) ?? (/冲/.test(document.querySelector('.leaf-sum')?.textContent ?? '') ? b(document.querySelector('.leaf-sum')) : null) /* 首句已说冲的不另起一行，同 e2e/today-fold.cjs */, 好时辰: b(document.querySelector('.leaf-hours')), 宜第一行: yiLine, 横向: document.documentElement.scrollWidth - innerWidth };
    const miss = (['总评', '冲不冲', '好时辰', '宜第一行'] as const).filter((k) => f[k] === null || f[k]! > f.底栏);
    const line = `${tag} ${JSON.stringify(f)} ${miss.length || f.横向 > 0 ? `✗${miss.length ? ' 看不到：' + miss.join('、') : ''}${f.横向 > 0 ? ' 横向溢出' : ''}` : '✓'}`;
    return line;
  };
  // 第九轮 U6：「日课单-家用版」截家用版日课单本身——在页面里照 e2e/pro-templates.cjs 走一遍：新建入宅日课（家用）→ 每项定第一个候选 → 定稿 → 打开客户单
  if (tag.endsWith('_profamily') && !document.querySelector('.print-sheet')) void (async () => {
    const until = async <T,>(f: () => T | null | undefined | false) => { for (let i = 0; i < 150; i++) { const x = f(); if (x) return x; await new Promise((r) => setTimeout(r, 200)); } throw new Error('日课单走不下去'); };
    const btn = (sel: string, text: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.textContent?.trim().startsWith(text));
    try {
      // 第九轮收尾（iOS b12b2ff5：17 Pro 两次都停在日课单首页）：慢启动时先出的静态首屏点了没反应——没进表单就隔 2 秒再点，最多 30 秒
      for (let i = 0; i < 15 && !document.querySelector('#pro-office'); i++) {
        (await until(() => btn('button', '新建：入宅日课') ?? btn('button', '新建入宅日课'))).click(); /* 回归 ios17p-4 起按钮写「新建：X日课」 */
        for (let k = 0; k < 10 && !document.querySelector('#pro-office'); k++) await new Promise((r) => setTimeout(r, 200));
      }
      await until(() => document.querySelector('#pro-office'));
      for (const id of ['banjia', 'anchuang']) {
        await until(() => document.querySelector(`#pro-item-${id} .pro-count`));
        (await until(() => btn(`#pro-item-${id} .pro-cands li button`, '定为此日'))).click();
      }
      const sure = document.querySelector<HTMLInputElement>('.pro-sure input');
      if (sure && !sure.checked) sure.click();
      (await until(() => document.querySelector<HTMLButtonElement>('.pro-final:not(:disabled)'))).click();
      (await until(() => document.querySelector<HTMLButtonElement>('.pro-versions button'))).click();
    } catch (e) { console.error(e); }
  })();
  // Safari 可能在后台预加载。前台、字体和内容连续就绪后才报到，回传失败可以重试。
  const start = Date.now();
  let stable = 0;
  let previous: string | undefined;
  const wait = async () => {
    if (Date.now() - start > (tag.endsWith('_profamily') ? 180000 : 90000)) return; // 家用版要先走完新建到定稿
    const screen = tag.startsWith('screen_');
    const page = tag.startsWith('page_');
    const today = document.querySelector<HTMLInputElement>('.today-date input')?.value;
    const ready = !document.hidden && document.fonts.status === 'loaded' && (screen ? screenReady()
      : today && tag.endsWith('_' + today) && Number(document.querySelector('.leaf-day')?.textContent) === Number(today.slice(-2))
        && document.querySelector('.leaf-yiji') && document.querySelector('.leaf-hours button')
        && document.querySelector('.today-quick[aria-busy="false"]'));
    // 常看先于家庭总评返回时，单行占位会把首屏余量高估两三行。等正文和位置都稳定。
    const summary = document.querySelector('.leaf-sum')?.textContent;
    const body = ready && (screen || (summary && !summary.startsWith('正在按'))) ? (screen ? tag : measure()) : undefined;
    stable = body ? (body === previous ? stable + 1 : 1) : 0;
    previous = body;
    if (body && stable >= 6) {
      // 第九轮 U6：「今日-某天」不再和「首屏-none-某天」是同一张图：报到前翻到宜忌、时辰，截这一天首屏以下的内容
      if (page) document.querySelector('.today-page .leaf-yiji')?.scrollIntoView({ block: 'start', behavior: 'instant' });
      try {
        const response = await fetch('/__fold' + (page || screen ? '?ready' : ''), { method: 'POST', body: page ? tag : body });
        if (response.ok) return;
      } catch { /* 未回传时不提前截图 */ }
    }
    setTimeout(wait, 300);
  };
  void wait();
}
export {};
