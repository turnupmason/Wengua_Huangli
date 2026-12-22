/** 给模拟器检查用的开页脚本：三分钟后的每天一句、12 天后的搬家；往后 35 天用本次提交现算的，不靠线上。 */
import { digestOf } from '../../server/digest';
const today = new Date().toISOString().slice(0, 10);
const move = new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10);
const days = digestOf(today, 35);
process.stdout.write(`(() => {
  const f = window.fetch.bind(window);
  window.fetch = (u, o) => String(u.url || u).includes('/api/almanac/digest') ? Promise.resolve(new Response(${JSON.stringify(JSON.stringify({ days }))}, { headers: { 'content-type': 'application/json' } })) : f(u, o);
  if (sessionStorage.getItem('seeded')) return;
  sessionStorage.setItem('seeded', '1');
  const t = new Date(Date.now() + 180000), p = (n) => String(n).padStart(2, '0');
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: p(t.getHours()) + ':' + p(t.getMinutes()), picked: true }));
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: '${move}' }));
  location.hash = '#/tixing';
})();`.replace(/\n\s*/g, ' '));
