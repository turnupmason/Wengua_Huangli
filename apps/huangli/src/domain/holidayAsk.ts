/** 搜节日名：按「日历标假日」选的地方答哪天；那里不放的，写明是哪里的（盲审五 w17m-3、L2）。日子都从 holidayTables.ts 来，这里不另记。 */
import { toJian } from './jianti';
import { holidayDefault } from '../services/holidayRegion';
import { FIRST_YEAR, holidayShort, isGuessYear, partialHoliday, publishedHoliday, REGIONS, type Holiday, type HolidayRegion } from './holidayTables';
import { nextSpring } from './nearBest';
import { addDays, iso, md, ymdSay } from './searchDays';
import type { Asked } from './searchAsk';

const PLACE: Record<HolidayRegion, string> = { cn: '中国大陆', hk: '香港', mo: '澳门', tw: '台湾', sg: '新加坡', my: '马来西亚', jp: '日本', uk: '英国', us: '美国', ca: '加拿大', 'ca-on': '安大略', 'ca-bc': '卑诗' };
/** 各地日子一样的，原来就答得好；国庆、劳动节、感恩节本地没有的，也照原来答。 */
const SAME = /^(?:年初一?|元旦|新年|一月一|春节|农历新年|除夕|清明|端午|中秋|重阳|冬至|佛诞|圣诞|平安夜?)$/, OLD = /^(?:国庆|劳动|感恩|复活)$/;
const core = (n: string) => n.replace(/(?:纪念日|节日|节|日)$/, '');
/** 当地另有叫法的 */
const CALL: Record<string, string> = { 劳工: '劳动', 耶诞: '圣诞', 排灯: '屠妖', 古尔邦: '哈芝', 宰牲: '哈芝' };
const names = (h: Holiday, r: HolidayRegion): string[] => {
  if (h.work || /(?:补假|连假|假期)$/.test(h.name)) return [];
  const xs = h.name.replace(/，部分州$/, '').replace(/（.*$/, '').split('、'), s = holidayShort(h);
  return [...xs, ...xs.map(core), ...(/假$/.test(s) ? [] : [s]), ...(r === 'us' && xs[0] === '独立日' ? ['国庆'] : r === 'tw' && xs[0] === '国庆日' ? ['双十'] : [])].map((x) => CALL[x] ?? x);
};
export function holidayAsk(q: string, now: Date): Asked | null {
  const m = /^(?:(20\d\d)年?|(今|明|后)年)?的?(.{2,}?)(?:是?(?:哪[天日]|几号|什么时候)|放假|当天|那天)*[？?]?$/.exec(q), n0 = m?.[3];
  if (!n0) return null;
  const key = CALL[core(n0)] ?? CALL[n0] ?? core(n0), hit = (h: Holiday | null, r: HolidayRegion) => !!h && names(h, r).some((x) => x === n0 || x === key);
  if (SAME.test(key) || SAME.test(n0)) return null;
  const today = iso(now), y0 = Number(today.slice(0, 4)), y = m[1] ? Number(m[1]) : m[2] ? y0 + { 今: 0, 明: 1, 后: 2 }[m[2] as '今']! : 0;
  const from = y > y0 ? `${y}-01-01` : today, days = Array.from({ length: y ? 366 : 731 }, (_, i) => addDays(from, i)).filter((d) => !y || d.startsWith(String(y)));
  const find = (r: HolidayRegion) => days.find((d) => hit(publishedHoliday(d, r), r)), knows = (r: HolidayRegion) => Array.from({ length: 731 }, (_, i) => addDays('2026-01-01', i)).some((d) => hit(publishedHoliday(d, r), r));
  const go = (d: string) => ({ href: d === today ? '#/today' : `#/today?d=${d}`, label: `看${md(d)}的宜忌和时辰` }), mine = holidayDefault(), title = (d: string, r: HolidayRegion) => publishedHoliday(d, r)!.name.replace(/，部分州$/, '');
  if (mine && knows(mine)) {
    const d = find(mine);
    if (!d) return { say: `${PLACE[mine]}${y || y0 + 1}年的假日，官方还没公布，等出来了再看。`, go: [] };
    if (key === '国庆' && d.endsWith('-10-01')) return null; // 大陆、港澳：原来那句
    return { say: `${PLACE[mine]}的${title(d, mine)}是${ymdSay(d)}，照常过就好，不用另挑。${key === '国庆' ? '中国大陆的国庆节是10月1日。' : ''}`, go: [go(d)] };
  }
  if (OLD.test(key)) return null;
  const all = REGIONS.filter((r) => !r.startsWith('ca-')).flatMap((r) => { const d = find(r); return d ? [{ r, d }] : []; });
  if (!all.length) return null;
  const by = [...new Set(all.map((x) => x.d))].slice(0, 3).map((d) => ({ d, at: all.filter((x) => x.d === d).map((x) => PLACE[x.r]).join('、') }));
  return { say: `「${n0}」${by.map((x) => `${x.at}是${ymdSay(x.d)}`).join('；')}，照常过就好，不用另挑。`, go: by.map((x) => go(x.d)) };
}

const OFF = /^(?:(20\d\d)年?|(今|明|后)年)?的?(?:国家|法定|我们|公司|单位)?(元旦|春节|过年|清明节?|五一|劳动节|端午节?|中秋节?|国庆节?|十一)?(?:的|小?长假|假期)?(?:(?:从|到底|一共|总共|要|有|都|会|能)*(?:法定假[日期]?|节假日|放假|假[日期]|调休|补班|休假|放|休|哪[几一]?[天日]上班|上班))(?:的?(?:安排|时间|日历|表|通知|日期|日子|有哪些|怎么[放休安排]*|是?哪[几一]?[天日]|到?几[天号日]|从几[号日]到几[号日]|什么时候|多久|多少天|要?上班|吗|呢))*[？?]?$/;
const FEAST: Record<string, RegExp> = { 元旦: /元旦|开国|一月一/, 春节: /春节|农历|新年/, 清明: /清明/, 五一: /劳/, 端午: /端午/, 中秋: /中秋/, 国庆: /国庆/ };
/** 问放假、调休的：照月历上「休」「班」同一份表，说清哪天到哪天放、哪天上班；没公布的年份直说（盲审五 w49f-3）。 */
export function offAsk(raw: string, now: Date): (Asked & { plain: boolean }) | null {
  // 「香港2027年放假」「公眾假期」「紅日」「台湾国定假日」（盲审六 x16m-7）
  const q0 = toJian(raw), where = /香港|澳门|台湾|新加坡|马来西亚|大马|中国大陆|大陆|中国/.exec(q0)?.[0], q = (where ? q0.replace(new RegExp(`(?:在)?${where}的?`), '') : q0).replace(/公[众共]假[期日]?|国定假[期日]|政府假[期日]|红字?日子?|公假/, '放假');
  const m = OFF.exec(q);
  if (!m || /^(?:休|放|上班)$/.test(q)) return null;
  const today = iso(now), y0 = Number(today.slice(0, 4)), said = m[1] ? Number(m[1]) : m[2] ? y0 + { 今: 0, 明: 1, 后: 2 }[m[2] as '今']! : 0;
  let r: HolidayRegion = where ? (({ 香港: 'hk', 澳门: 'mo', 台湾: 'tw', 新加坡: 'sg', 马来西亚: 'my', 大马: 'my' } as Record<string, HolidayRegion>)[where] ?? 'cn') : holidayDefault() || 'cn';
  const f0 = m[3]?.replace(/节$/, ''), f = f0 === '劳动' ? '五一' : f0 === '十一' ? '国庆' : f0 === '春' || f0 === '过年' ? '春节' : f0;
  if (/上班$/.test(q) && !f) return null;
  if (f && !Array.from({ length: 366 }, (_, i) => publishedHoliday(addDays(`${y0 + 1}-01-01`, i), r)).some((h) => h && !partialHoliday(h) && FEAST[f]!.test(h.name))) r = 'cn'; // 本地不放这个节的，说大陆的
  const at = PLACE[r];
  const runs = (y: number) => {
    const xs: { from: string; to: string; name: string; work: string[] }[] = [], work: string[] = [];
    for (let d = `${y}-01-01`; d <= `${y}-12-31`; d = addDays(d, 1)) {
      const h = publishedHoliday(d, r); if (!h || partialHoliday(h)) continue;
      if (h.work) { work.push(d); continue; }
      const last = xs[xs.length - 1], n = h.name.replace(/(?:翌日|假期|连假|补假)$/, '').replace(/（.*$/, '').replace(/^一月一日$/, '元旦');
      if (last && addDays(last.to, 1) === d) { last.to = d; if (n.includes(last.name)) last.name = n; else if (!last.name.includes(n)) last.name += `、${n}`; } else xs.push({ from: d, to: d, name: n, work: [] });
    }
    for (const w of work) xs.reduce((a, b) => (gap(w, b) < gap(w, a) ? b : a)).work.push(w);
    return xs;
  };
  const go = (d: string) => [{ href: `#/pick?m=${d.slice(0, 7)}`, label: '到月历看「休」和「班」' }], none = (y: number) => ({ say: `${at}${y}年${f ?? ''}的放假安排还没公布，一般年底出下一年的，出来了月历上会标「休」和「班」。`, go: [], plain: !f });
  if (said && (said < FIRST_YEAR || isGuessYear(said, r))) return said < FIRST_YEAR ? { say: `${said}年已经过去，这里没有那年的放假安排。`, go: [], plain: !f } : none(said);
  const all = (said ? [said] : [y0, y0 + 1]).filter((y) => !isGuessYear(y, r)).flatMap(runs).filter((x) => said || x.to >= today), hit = f ? all.filter((x) => FEAST[f]!.test(x.name)).slice(0, 1) : all;
  if (!hit.length) return f && !said && !all.some((x) => x.from > `${y0 + 1}`) ? none(y0 + 1) : null;
  const sm = (d: string) => md(d).replace(/（.*/, ''), one = (x: (typeof all)[number]) => `${x.name}${!f ? `${sm(x.from)}${x.from === x.to ? '' : `到${x.from.slice(5, 7) === x.to.slice(5, 7) ? `${Number(x.to.slice(8))}日` : sm(x.to)}`}` : x.from === x.to ? md(x.from) : `${md(x.from)}到${md(x.to)}，共${(Date.parse(x.to) - Date.parse(x.from)) / 864e5 + 1}天`}${!x.work.length ? '' : f ? `，${x.work.map(md).join('、')}上班` : `（${x.work.map(sm).join('、')}上班）`}`;
  const y1 = hit[0]!.from.slice(0, 4), list = hit.filter((x) => x.from.startsWith(y1)); // 一整年列全（盲审六 x16m-7）
  return { say: `${at}${y1}年放假：${list.map(one).join('；')}。${r === 'cn' ? '单位另有安排的，照单位的。' : ''}`, go: go(hit[0]!.from), plain: !f };
}
const gap = (d: string, x: { from: string; to: string }) => Math.min(Math.abs(Date.parse(d) - Date.parse(x.from)), Math.abs(Date.parse(d) - Date.parse(x.to)));
/** 过年的法定假放到哪天、哪天调休上班：年后开工、上班都带上这句，不叫人赶在假里开工（盲审七 y57f-3、4）。还没公布的那年给空。 */
export function backSay(today: string, year = 0): string {
  const s = nextSpring(year && `${year}-01-01` > today ? `${year}-01-01` : today, 15), y = Number(s.slice(0, 4)), mine = holidayDefault();
  if (!s || isGuessYear(y, 'cn') || !publishedHoliday(s, 'cn')) return '';
  let to = s; for (let h = publishedHoliday(addDays(to, 1), 'cn'); h && !h.work; h = publishedHoliday(addDays(to, 1), 'cn')) to = addDays(to, 1);
  let back = addDays(to, 1); while (!publishedHoliday(back, 'cn')?.work && [0, 6].includes(new Date(`${back}T12:00:00Z`).getUTCDay())) back = addDays(back, 1);
  return `${mine && mine !== 'cn' ? '中国大陆' : ''}法定假放到${md(to)}，${md(back)}${publishedHoliday(back, 'cn')?.work ? '调休上班' : '上班'}。`;
}
/** 「年后上班」「节后返工」：照单位排的来，说清法定哪天上班 */
export function backAsk(q: string, now: Date): { none: string; hits: { id: 'shangren'; note: string }[]; link: { href: string; label: string } } | null {
  if (!/^(?:过?年后|过完年|春节后|春节以后|节后|年初)(?:第一天|头一天|哪天|几号|什么时候|该|要|的)*(?:上班|返工|返岗|回去上班)(?:哪天|几号|的?日子|好|第一天)*[？?]?$/.test(toJian(q))) return null;
  const t = iso(now), say = backSay(t);
  return { none: `年后上班照单位排的来，不用挑日子。${say}`, hits: [{ id: 'shangren', note: '换了新单位、头一天去报到的，看「上任入职」' }], link: { href: `#/pick?m=${(nextSpring(t, 15) || t).slice(0, 7)}`, label: '到月历看「休」和「班」' } };
}
