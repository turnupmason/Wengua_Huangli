/** 随机拼的话放进真 Safari 内核里问，任何一句都不许出错。电脑上的 Node 认「4月31号」这种没有的日子，Safari 不认，一算就报错，只有在这里才照得出来。
 *  用法：node e2e/fuzz-ask.cjs <开发服务器，如 http://127.0.0.1:5971> [句数] */
const { webkit } = require('playwright');
(async () => {
  const [base, n = '20000'] = process.argv.slice(2), b = await webkit.launch(), p = await b.newPage({ timezoneId: 'America/New_York', locale: 'zh-CN' });
  await p.goto(`${base}/#/today`);
  const bad = await p.evaluate(async (N) => {
    const at = (f) => import(/* @vite-ignore */ `/src/domain/${f}.ts`), [S, E, B, R] = await Promise.all(['askSpan', 'eventSearch', 'bookAsk', 'askRole'].map(at));
    const T = '2026-12-28', now = new Date(`${T}T12:00:00`), out = new Map();
    const u = [...'一二三四五六七八九十〇零两0123456789廿初正冬腊元闰'], w = '月 号 日 年 到 至 、 或 和 还是 周 星期 底 初 中旬 前 后 左右 的 下 下个 上 天 内 个 农历 明年 2027年 2028 避开 除了 不要 不对 . / - 第 半 几 搬家 开业 结婚 春节 立春 大年 除夕 国庆 圣诞 今天 明天 哪天 点 时 尾数 单 双 是周几 宜什么 属龙 生肖'.split(' ');
    let k = 7; const rnd = (m) => { k = (k * 1103515245 + 12345) % 2147483648; return Math.floor(k / 65536) % m; };
    const Q = []; for (let m = 0; m <= 13; m++) for (let d = 0; d <= 32; d++) for (const x of [`${m}月${d}号`, `${m}月${d}`, `${m}.${d}`, `${m}/${d}`, `2027-${m}-${d}`, `${d}号`, `2027年${m}月${d}日`]) for (const e of ['', '搬家', '是周几']) Q.push(x + e);
    while (Q.length < N) { let q = ''; for (let j = 0; j < 2 + rnd(6); j++) q += rnd(2) ? u[rnd(u.length)] + (rnd(2) ? u[rnd(u.length)] : '') : w[rnd(w.length)]; Q.push(q + ['', '搬家', '开业', '哪天好'][rnd(4)]); }
    for (const q of Q) for (const [name, f] of [['askSpan', () => S.askSpan(q, T)], ['askMiss', () => S.askMiss(q, T)], ['searchEvents', () => E.searchEvents(q, now)], ['bookAsk', () => B.bookAsk(q, now, { books: [], tools: [] })], ['noSuchDay', () => R.noSuchDay(q, T)]]) {
      try { const s = f(); if (name === 'askSpan' && s && !(s.from <= s.to && /^\d{4}-\d\d-\d\d$/.test(s.from))) throw new Error(`倒着的一段 ${s.from}~${s.to}`); }
      catch (e) { const key = `${name} ${e.message} ${String(e.stack).split('\n').slice(0, 4).map((l) => l.replace(/@.*domain/, '')).join(' < ')}`; out.set(key, [...(out.get(key) ?? []), q].slice(0, 5)); }
    }
    return [...out].map(([m, q]) => `${m}：${q.join('｜')}`);
  }, Number(n));
  console.log(bad.length ? bad.join('\n') : `✓ ${n} 句都没出错`); await b.close(); process.exit(bad.length ? 1 : 0);
})();
