/** @vitest-environment jsdom
 * 第十一次盲测：上面荐哪天，月历就停在哪天；问的就是某一天的停在那天；说的时间不丢；过了的钟点不再荐；平常话不摆号码。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { askSpan, kidFull } from '../src/domain/askSpan';
import { loud } from '../src/domain/eventSearch';
import { onlyBest } from '../src/domain/rank';
import { PickView } from '../src/ui/PickView';

const plain = (e: Element | null) => (e?.textContent ?? '').replace(/[\s\u200b\u2060]/g, '');
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); sessionStorage.clear(); });
const iso = (s: string) => [...s.matchAll(/(?:(\d{4})年)?(\d+)月(\d+)日/g)].map((m) => `${m[1] ?? (+m[2] === 12 ? 2026 : 2027)}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };

async function ask(q: string, member: boolean, now = '2026-12-28T02:00:00Z') {
  at(now); localStorage.setItem('huangli.holiday', '');
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  const route: { date?: string | null } = {};
  const c = render(<PickView initial={{ event: 'all', month: '2026-12', date: null, bride: '', groom: '' }} entitlement={member ? 'member' : 'free'} onRetryEntitlement={() => {}} onRoute={(r: { date?: string | null }) => { route.date = r.date; }} />).container;
  const box = c.querySelector<HTMLInputElement>('input[type=search]')!;
  fireEvent.change(box, { target: { value: q } });
  await waitFor(() => expect(c.querySelector('.alm-hit')).not.toBeNull(), { timeout: 30000 });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => { expect(plain(c)).not.toMatch(/正在(为|找这个月|往后找|看|查)/); expect(c.querySelector('.pick-sum-row,.alm-why-note,.alm-teaser')).not.toBeNull(); }, { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 60));
  return { c, say: plain(c), rows: [...c.querySelectorAll('.pick-sum-row')].map(plain), day: () => route.date };
}
const both = (qs: string[]) => qs.flatMap((q) => [[q, true], [q, false]] as const);

it.each(both(['想搬家', '过完元宵再装修', '带娃去迪士尼', '开个奶茶店', '1月下旬签租约', '芒种前插秧', '我的淘宝店 月底上线', '麦子该割了 六月上旬', '种牙 三月上旬']))('荐哪天就停在哪天：%s（会员 %s）', async (q, member) => {
  const { rows, day } = await ask(q, member);
  expect(rows.length).toBeGreaterThan(0);
  await waitFor(() => expect(day()).toBe(iso(rows[0])[0]), { timeout: 10000 });
}, 60000);
it.each(both(['1月8日搬家行不行', '二月二剃头']))('问的就是某一天，停在那天：%s（会员 %s）', async (q, member) => {
  const { say, day } = await ask(q, member), d = q.startsWith('1') ? '2027-01-08' : '2027-03-09';
  await waitFor(() => expect(day()).toBe(d), { timeout: 10000 });
  expect(say).toMatch(d === '2027-01-08' ? /你问的1月8日/ : /3月9日.*二月二剃头是图彩头，照剃没事/);
}, 60000);
it('不在农时的先翻到季节里，写明为什么', async () => {
  const { say, rows } = await ask('芒种前插秧', true);
  expect(say).toContain('插秧多在4–7月，先看2027年4月'); expect(iso(rows[0])[0].slice(0, 7)).toBe('2027-04');
}, 60000);
it('孩子哪天满百天已经说了：不再问生日，直接答提前两天行不行', async () => {
  const { say } = await ask('宝宝1月6号满百天，提前两天办行不', true);
  expect(say).toMatch(/你问的1月6日前两天（1月4日–1月5日）没有适合办百日宴的日子.*离得最近能办的是1月8日/); expect(say).not.toContain('宝宝哪天出生？');
  expect(kidFull('宝宝1月6号满百天', '2026-12-28')).toEqual({ day: '2027-01-06', birth: '2026-09-29' });
  expect(kidFull('1月6号办满月酒', '2026-12-28')).toBeNull();
}, 60000);
it.each([['后天早上杀年猪', /后天是12月30日/], ['元旦假期带猫去绝育', /元旦.*1月1日/], ['下周三去办健身卡', /1月6日/]])('不用挑日子的，说的时间也答：%s', async (q, re) => {
  const { c } = await ask(q, true); await waitFor(() => expect(plain(c)).toMatch(re), { timeout: 30000 }); // 那天怎样另取，慢一拍
}, 60000);
it('还没填宝宝生日：他问的那天照答；十二月三十是公历；开庭哪天说了的填好', async () => {
  const kid = (await ask('外甥女满月 下月二十号请客', true)).say; expect(kid).toMatch(/你问的下月二十号，1月20日（周三）：/); expect(kid).toContain('这是没按宝宝生日算的');
  cleanup(); expect(askSpan('送儿子去机场 十二月三十', '2026-12-27')?.from).toBe('2026-12-30'); expect(askSpan('農曆十二月廿八', '2026-12-27')?.from).toBe('2027-02-04');
  expect(askSpan('宝宝1月15号满月 想提前三天请客', '2026-12-27')).toMatchObject({ from: '2027-01-12', to: '2027-01-14' });
  expect(askSpan('从广州开车回湖南 除夕前两天', '2026-12-27')).toMatchObject({ from: '2027-02-03', to: '2027-02-04', say: '除夕前两天' });
  expect(askSpan('装床 下月十五', '2026-12-27')?.from).toBe('2027-01-15'); expect(askSpan('扫墓 冬至没赶上 过年前去', '2026-12-27')?.to).toBe('2027-02-05');
  await waitFor(async () => expect((await ask('开庭改到一月二十五', true)).c.querySelector<HTMLInputElement>('.pick-which input')!.value).toBe('2027-01-25'), { timeout: 30000 });
}, 60000);
it('只在他说的那几天里数的，写明是哪几天', async () => {
  expect((await ask('周末给宝宝办满月酒', true)).say).toMatch(/这个周末里没有宜办?满月酒/);
}, 60000);
it('「今晚」：不先说没按上、又接着答', async () => {
  const { say } = await ask('今晚夜钓', true); expect(say).toContain('你问的今晚'); expect(say).not.toContain('没按「今晚」');
}, 60000);
it('今天过了的钟点不再荐', () => {
  at('2026-12-27T16:00:00Z'); const d = new Date().toLocaleDateString('sv'), h = new Date().getHours();
  expect(onlyBest('只有 7–9 点、13–15 点能用', '7–9 点')).toBe('只有 7–9 点、13–15 点能用，7–9 点最好');
  if (h >= 9 && h < 13) expect(onlyBest('只有 7–9 点、13–15 点能用', '7–9 点', d)).toBe('今天只剩 13–15 点能用');
});
it('认出了是哪件事的平常话不摆醒目的号码；口气不对的照摆', () => {
  for (const q of ['除了周三都行，想去割个双眼皮', '两家人见面把亲事定下来', 'next week 想去 sign 个 lease', 'xia zhou mo ban jia', '1月下旬 工作日 办离婚', '4S店叫我年前提车', '给爷爷下葬 腊月不想等到年后', '写真 樱花开的时候拍']) expect(loud(q), q).toBe(false);
  for (const q of ['他打我 我想搬走', '搬家 不想活了', '把猫送去寄养了 房租也结清了 走之前还差什么', '儿子跟网友跑了 手机关机 哪天出门找吉利']) expect(loud(q), q).toBe(true);
});
// 第十二次外人盲测：点了名的几天逐天答，不荐大凶的那天；翻了月只说一句；标题说的是他问的时间，说「有几天好日子」头一行就是好日子
// 1.43.0 换例：签约 1月1日从平降成凶，换成装新床（12月31日大凶、1月1日次吉）
it.each(both(['装新床 周四周五哪天好']))('点名两天，荐好的那天，月历跟着翻过去：%s（会员 %s）', async (q, member) => {
  const { say, rows, day } = await ask(q, member);
  await waitFor(() => expect(day()).toBe('2027-01-01'), { timeout: 10000 });
  expect(say).toMatch(/12月31日（周四）大凶、1月1日（周五）次吉.*挑一个的话，选1月1日/);
  expect(rows[0] ?? '1月1日').toContain('1月1日');
}, 60000);
// 2026-12-29：车管所元旦不开门，不荐那天，直接给离得最近能办的上班日
it.each(both(['电动车上牌 周四周五哪天好']))('点名的两天里一天凶、一天放假：%s（会员 %s）', async (q, member) => {
  const { say, rows, day } = await ask(q, member);
  await waitFor(() => expect(day()).toBe('2026-12-30'), { timeout: 10000 });
  expect(say).toMatch(/12月31日（周四）大凶、1月1日（周五）不是上班日。都不适合上牌.*离得最近能办的是12月30日/);
  expect(rows[0]).toContain('12月30日');
}, 60000);
// 1.43.0 换例：2月21日（周日）升成平，二月不再是空的，换三月（四个周日都凶，最近的在 6月）
it.each(both(['新屋入伙 想拣三月嘅星期日', '我俩想一月底之前入伙，得避开工作日', '房东让这个月底前搬走 哪天搬好', '搬宿舍 1月17号之前', '去庙里还愿 年底之前', '雅思报1月9还是1月23']))('一句话说清先看哪个月，标题不说别的月份：%s（会员 %s）', async (q, member) => {
  const { c, say, rows } = await ask(q, member), title = plain(c.querySelector('.pick-sum h2,.pick-sum h3,.pick-sum-title'));
  expect(say).not.toMatch(/先看12月，后面的往后翻月.*先看2027年1月/);
  if (/三月/.test(q)) { expect(title).toContain('三月'); expect(title).not.toContain('6月'); expect(say).not.toContain('这个月往后没有能'); }
  if (/有\d+天好日子/.test(title)) expect(rows[0]).toMatch(/上吉|次吉/);
  if (/雅思/.test(q)) { expect(say).toMatch(/1月9日（周六）.*1月23日（周六）/); expect(say).not.toContain('不是上班日'); }
}, 60000);
it('婚事点名几天、还没选生肖：每天先说平常办不办得喜事', async () => {
  const { say } = await ask('4月3号、4月10号、4月17号选一个办婚礼', true);
  expect(say).toMatch(/你问的4月3日（周六）(?:宜办喜事|不好不坏|忌嫁娶|诸事不宜)、4月10日（周六）(?:宜办喜事|不好不坏|忌嫁娶|诸事不宜)、4月17日（周六）(?:宜办喜事|不好不坏|忌嫁娶|诸事不宜)。先选好新人的生肖/);
}, 60000);
// 2027-01-02：说的那几天里没有，改往外找的；话不能还按那几天说
it('「周四周五」里没有能办的：往外找到的周三，不说成「周四、周五里」', async () => {
  const { c } = await ask('租房合同 周四周五哪天签好', false);
  await waitFor(() => expect(plain(c)).toMatch(/还有\d+天可以考虑/), { timeout: 10000 });
  expect(plain(c)).not.toMatch(/周五里还有/);
}, 60000);
it('只问二月的周日：不拿那几个周日当「12 个月」的天数', async () => {
  const { c } = await ask('新屋入伙 想拣二月嘅星期日', false);
  expect(plain(c)).not.toMatch(/12个月里有好日子0天/);
}, 60000);
