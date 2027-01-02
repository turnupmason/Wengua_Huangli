/** 两处比着看的检查：每条自己去打开那两处，取屏上（或发出去）的字来比。 */
import { fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { digestOf } from '../../server/digest';
import { calendarOf } from '../../server/ical';
import { appPage } from '../../server/sharePage';
import { zeriPage } from '../../server/zeri';
import { leafAnswer, oftenOf } from '../../server/almanac';
import { BOOKS_N, EVENT_LIST, showLabel, type EventId } from '../../src/domain/almanacShared';
import { newCommission, saveCommission } from '../../src/domain/pro';
import { notices } from '../../src/domain/remind';
import { dayGood } from '../../src/domain/goodHours';
import { mineDays, nice } from '../../src/domain/digest';
import { talkOf } from '../../src/domain/talk';
import { TODAY, add, cn, copyOf, dateIn, EVENTS, fill, htmlPage, nameOf, see, store, tap, tick, truth, zhisIn, type Page, type Who } from './kit';
import { cut, line, type Hit, type Root } from './rules';

/** cells：全套时这一块要翻的月历（哪个月、第几件事）；抽样时各规则自己挑。 */
export interface Plan { days: string[]; cells: [string, number][]; full: boolean }
const MONTHS = ['2026-12', '2027-01', '2027-02'];
/** screen：要用到「点进某天」那一批页面的，和同屏规则放在一个文件里跑，页面只开一次。 */
type Cross = Root & { screen?: true; /** 逐日的：全套时每一份都跑自己那几天 */ daily?: true; run: (p: Plan) => Promise<Hit[]> };
const GOOD = /^(上吉|次吉)$/;
const BAD = /^大?凶$/;
const T_RE = '(上吉|次吉|大凶|凶|平)';
const DAY = '辰巳午未申酉戌';
const TILE: [RegExp, EventId][] = [[/^出(远)?门|^出行/, 'chuxing'], [/^搬家/, 'banjia'], [/^签约/, 'qiyue'], [/^考试/, 'kaoshi'], [/^理发/, 'titou'], [/^开业/, 'kaiye'], [/^(结婚|婚嫁)/, 'jiaqu'], [/^安床/, 'anchuang'], [/^看病/, 'qiuyi'],
  [/^满月/, 'manyue'], [/^剃胎头/, 'titai'], [/^祭祀/, 'jisi'], [/^祈福/, 'qifu'], [/^安葬/, 'anzang'], [/^立碑/, 'libei'], [/^(破土)?动土/, 'dongtu'], [/^(室内)?装修/, 'zhuangxiu']];
const evOf = (s: string) => TILE.find(([re]) => re.test(s))?.[1];
const LABEL = new Map<string, EventId>(EVENT_LIST.flatMap((e) => [[e.label, e.id], [showLabel(e.label), e.id]] as [string, EventId][]));
/** 古书论日第一句点名的几件大事。 */
const BIG_EV: Record<string, EventId> = { 搬家: 'banjia', 开业: 'kaiye', 签约: 'qiyue', 出远门: 'chuxing', 订婚: 'dinghun', 安床: 'anchuang', 动土: 'dongtu', 买房: 'maifang', 修造: 'xiuzao' };
const jiaName = (w?: Who) => (typeof w === 'object' ? JSON.stringify(w) : w ?? '没填');
/** 要比的那句话屏上找不到了：多半是改了说法，检查也要跟着改。不算不合格，跑完列出来，免得一声不响变绿。 */
export const missed = new Set<string>();
const miss = (what: string): Hit[] => (missed.add(what), []);
const search = (q: string) => async (c: HTMLElement) => {
  const box = () => c.querySelector('input[type=search], input[type=text]');
  for (let i = 0; i < 3000 && !box(); i++) await tick(10);
  fireEvent.change(box()!, { target: { value: q } });
  await tick(80);
};
const at = (d: string, ev: string, who?: Who) => `${d} ${ev}（我家${jiaName(who)}）`;
export const OFTEN = (d: string): EventId[] => { const i = Math.round((Date.parse(d) - Date.parse(TODAY)) / 864e5); return Array.from({ length: 5 }, (_, k) => EVENTS[(i * 5 + k) % EVENTS.length][0]); };
export const todayPage = (d: string, jia: Who | undefined, member: boolean) => see(d === TODAY ? '#/today' : `#/today?d=${d}`, { jia, member, ls: { 'huangli.often': JSON.stringify(OFTEN(d)) } });
export const dayPage = (d: string, ev: string, jia: Who | undefined, member: boolean) => see(`#/pick?e=${ev}&m=${d.slice(0, 7)}&d=${d}`, { jia, member });
export const monthPage = (m: string, ev: string, jia: Who | undefined, member: boolean) => see(`#/pick?e=${ev}&m=${m}`, { jia, member });
export const chuxingPage = (d: string, jia: Who | undefined, member: boolean, more?: { fang: string; time: string }) => see('#/tuisuan/chuxing', { jia, member, tag: `${d}看出行${more ? `${more.time}${more.fang}` : ''}`, act: async (c) => {
  await fill([d], /^看出行/)(c);
  if (more) {
    const s = [...c.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.text === more.fang))!;
    fireEvent.change(s, { target: { value: [...s.options].find((o) => o.text === more.fang)!.value } });
    fireEvent.change(c.querySelector('input[type=time]')!, { target: { value: more.time } });
    await tick(20);
    await tap(/^看出行/)(c);
  }
  for (let i = 0; i < 3000 && !new RegExp(`${cn(d)}：出行(上吉|次吉|平|大?凶)`).test(c.textContent ?? ''); i++) await tick(10);
} });
export const suyaoPage = (d: string, birth: string, member = true) => see(`#/tuisuan/suyao?d=${d}`, { jia: { single: true, birth } as Who, member, tag: '看本命宿', act: async (c) => { for (let i = 0; i < 3000 && !/本命宿是/.test(c.textContent ?? ''); i++) { await tick(10); if (i === 40) await tap(/^看本命宿/)(c).catch(() => {}); } } });
const zeri = (u: string): Page => { const r = zeriPage(`/zeri/${u}`, false, new Date()); return htmlPage(`网页 /huangli/zeri/${u}`, r.html); };
export const JW: (Who | undefined)[] = ['没填', '只填生日', '一家人'];
const uniq = (hs: Hit[]) => [...new Map(hs.map((h) => [h.at + h.a.join() + h.b.join(), h])).values()];

/** 今日页上「出远门」要避开的钟点（文字那一段）与盘上贴的「长途避」。 */
export function farOf(p: Page) {
  const grid = p.lines.flatMap((l) => (/长途避.*([子丑寅卯辰巳午未申酉戌亥])时\d/.exec(l)?.[1] ?? (/^([子丑寅卯辰巳午未申酉戌亥])时\d.*跑长途避开/.exec(l)?.[1] ?? [])));
  const i = p.lines.findIndex((l) => l === '出远门');
  const t = i < 0 ? '' : p.lines[i + 1] ?? '';
  const at = [...(t.split(/避开/)[1]?.split(/[。；]/)[0] ?? '').matchAll(/(\d+)–(\d+)/g)].map((m) => [Number(m[1]) % 23, Number(m[2])]);
  const avoid = [...'子丑寅卯辰巳午未申酉戌亥'].filter((_, i) => at.some(([a, b]) => 2 * i >= a && 2 * i < b)); // 写的是钟点「9–11、15–19 点」
  return { grid, text: t, avoid };
}

export const CROSS: Cross[] = [
  // ───── 等级 ─────
  { id: '月历≠真值', daily: true, say: '月历格子、那天的卡片、常看格、宜忌栏的等级不是同一个判定', group: 'P/Q/T', samples: ['r01-2'], run: async ({ days, cells, full }) => {
    const out: Hit[] = [];
    for (const [m, k] of full ? cells : [0, 4, 8, 12, 16].map((x) => [MONTHS[x % 3], x] as const)) for (const jia of full ? JW : [JW[k % 3]]) {
      const [ev] = EVENTS[k];
      const p = await monthPage(m, ev, jia, true);
      for (const c of p.el.querySelectorAll('.alm-cell')) {
        const d = c.getAttribute('data-date')!;
        const said = /(上吉|次吉|平|凶|✕|无时)$/.exec((c.textContent ?? '').trim())?.[1];
        if (!said || d < TODAY || !d.startsWith(m)) continue;
        const t = truth(d, ev, jia);
        const want = BAD.test(t.tier) ? /凶|✕/ : t.none ? /无时/ : new RegExp(`^${t.tier}$`);
        if (!want.test(said)) out.push({ at: at(d, nameOf(ev), jia), a: ['选日子月历格', said], b: ['判定（常看、详情用的）', t.tier + (t.none ? '（没有能用的时辰）' : '')] });
      }
    }
    for (const d of days) for (const jia of full ? JW : [JW[(days.indexOf(d) + 1) % 3]]) {
      const p = await todayPage(d, jia, jia === '一家人');
      for (const b of p.el.querySelectorAll('.today-quick .is-often')) {
        const txt = (b.textContent ?? '').trim();
        const ev = evOf(txt);
        const said = b.querySelector('b')?.textContent ?? '';
        if (!ev) continue;
        const day = /日(上吉|次吉|平)$/.test(said) ? dateIn(said, d) : new RegExp(`^${T_RE}$|另挑`).test(said) ? d : undefined;
        if (!day) continue;
        const t = truth(day, ev, jia);
        const s = said.replace(/^.*日/, '');
        if (s === '另挑' ? !t.none : s !== t.tier) out.push({ at: at(day, nameOf(ev), jia), a: [`今日页（${cn(d)}）常看`, txt], b: ['选日子', t.tier + (t.none ? '（没有能用的时辰）' : '')] });
      }
      // 宜栏、忌栏
      const i = p.lines.indexOf('宜'), j = p.lines.indexOf('忌', i), e = p.lines.findIndex((l, x) => x > j && /^财神|^冲煞/.test(l));
      if (i > 0 && j > i) for (const [name, ls] of [['宜栏', p.lines.slice(i, j)], ['忌栏', p.lines.slice(j, e)]] as const) for (const l of ls) {
        const ev = LABEL.get(l);
        if (!ev || !EVENTS.some(([x]) => x === ev) || ev === 'jiaqu') continue;
        // 忌栏写明「人人一样」，按没填我家比；宜栏已按我家挑过
        const t = truth(d, ev, name === '忌栏' ? undefined : jia);
        if (name === '宜栏' ? !GOOD.test(t.tier) || t.none : !BAD.test(t.tier)) out.push({ at: at(d, nameOf(ev), jia), a: [`今日页${name}`, l], b: ['选日子', t.tier + (t.none ? '（没有能用的时辰）' : '')] });
      }
    }
    return out;
  } },
  { id: '宜乘船×忌出行', daily: true, say: '同一天「宜」里有一件、「忌」里却有管着它的那一件（宜乘船×忌出行、宜剃胎头×忌理发、宜满月酒×忌宴客）', group: 'T', samples: [], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of full ? days : Array.from({ length: 60 }, (_, i) => add(TODAY, i))) {
      const { yi, ji } = leafAnswer(d);
      const has = (xs: string[], re: RegExp) => xs.find((x) => re.test(x));
      for (const [a, b] of [[/乘船/, /^出行/], [/剃胎头/, /理发/], [/满月酒/, /宴客/]]) {
        const y = has(yi, a), j = has(ji, b);
        if (y && j) out.push({ at: at(d, '宜忌栏'), a: ['宜', y], b: ['忌', j] });
      }
    }
    return out;
  } },
  { id: '详情≠真值', screen: true, say: '点进某一天，卡片上的等级、框里的等级和判定不同，或根本没说这件事行不行', group: 'P/Q', samples: [], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const { d, ev, jia, member } of [...dayScenes(days, full), ...(full ? [] : [{ d: '2026-12-24', ev: 'manyue' as EventId, jia: '一家人' as Who, member: false }])]) {
      const p = await dayPage(d, ev, jia, member);
      const t = truth(d, ev, jia);
      for (const l of p.lines) {
        const m = new RegExp(`(?:对「.*」来说：|这一天对「.*」：|^(?:已选|当前) ${cn(d)}（周.）：)${T_RE}`).exec(l);
        if (m && m[1] !== t.tier) out.push({ at: at(d, nameOf(ev), jia), a: [member ? '会员那天' : '免费那天', cut(l)], b: ['判定', t.tier] });
      }
      if (!p.lines.some((l) => new RegExp(`${T_RE}|照常`).test(l) && /来说|这一天对|照常|已选/.test(l)) && !/满月前|还没(满月|到百日).*这天不办/.test(p.txt) /* 说了从哪天起挑，就是怎么办 */) out.push({ at: at(d, nameOf(ev), jia), a: [member ? '会员那天' : '免费那天', '没有给等级或怎么办'], b: ['判定', t.tier] });
    }
    return out;
  } },
  { id: '免费最好≠会员最好', daily: true, say: '免费预告说的最好一天，和会员月历的头一名不同', group: 'P', samples: ['r21-13'], run: async ({ cells, full }) => {
    const out: Hit[] = [];
    for (const [m, k] of full ? cells : [1, 5, 9, 13].map((x) => [MONTHS[(x + 1) % 3], x] as const)) for (const jia of full ? JW : [JW[(k + 1) % 3]]) {
      const [ev] = EVENTS[k];
      const f = await monthPage(m, ev, jia, false);
      // 预告里点到名的每一天：「X月X日（周X）」下一句是「，次吉……」
      f.lines.forEach((l, i) => {
        const d = /^(\d{4}年)?\d+月\d+日（周.）$/.test(l) && dateIn(l, `${m}-01`);
        const said = d && /^，(上吉|次吉|平)/.exec(f.lines[i + 1] ?? '')?.[1];
        const t = said && truth(d, ev, jia);
        if (t && said !== t.tier) out.push({ at: at(d as string, nameOf(ev), jia), a: ['免费预告', `${l}${said}`], b: ['判定', t.tier] });
      });
      const i = f.lines.findIndex((l) => /最好的一天(是|：)$/.test(l));
      if (i < 0) continue;
      const d = dateIn(f.lines[i + 1], `${m}-01`)!;
      const said = /(上吉|次吉|平)/.exec(f.lines[i + 2] ?? '')?.[1];
      const mem = await monthPage(m, ev, jia, true);
      const top = line(mem, /^\d+月\d+日（周.）「(上吉|次吉|平)」：/);
      const td = top && dateIn(top, `${m}-01`);
      if (td && td !== d) out.push({ at: `${m} ${nameOf(ev)}（我家${jiaName(jia)}）`, a: ['免费说最好的是', `${cn(d)} ${said}`], b: ['会员说最好的是', cut(top!, 40)] });
    }
    return out;
  } },
  { id: '近期没有×有', daily: true, say: '今日页说「近期没有」，点进去却给出一个月内的好日子（今日只往后看 24 天）', group: 'T', samples: ['r04-4', 'r16-3'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of days) for (const jia of full ? JW : ['只填生日' as Who]) {
      const p = await todayPage(d, jia, false);
      for (const b of p.el.querySelectorAll('.today-quick .is-often')) {
        const ev = evOf(b.textContent ?? '');
        if (!ev || !/近期没有/.test(b.textContent ?? '')) continue;
        for (let n = 1; n <= 75; n++) { const x = add(d, n); const t = truth(x, ev, jia); if (GOOD.test(t.tier) && !t.none) { out.push({ at: at(d, nameOf(ev), jia), a: ['今日页', b.textContent!], b: ['选日子', `${cn(x)} ${t.tier}（${n} 天后）`] }); break; } }
      }
    }
    return out;
  } },
  { id: '今日推的×点进去推的', daily: true, say: '今日页推某一天，点进去说的「最好的一天」是另一天', group: 'P', samples: ['r21-13'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of full ? days : [TODAY, days[4]]) {
      const p = await todayPage(d, '没填', false);
      for (const b of p.el.querySelectorAll('.today-quick .is-often')) {
        const ev = evOf(b.textContent ?? '');
        const said = b.querySelector('b')?.textContent ?? '';
        if (!ev || !/日(上吉|次吉|平)$/.test(said)) continue;
        const x = dateIn(said, d)!;
        const q = await dayPage(x, ev, '没填', false);
        const i = q.lines.findIndex((l) => /最好的一天(是|：)$/.test(l));
        const best = i < 0 ? undefined : dateIn(q.lines[i + 1], `${x.slice(0, 7)}-01`);
        // 指着另一天说最好，又没说「你点的是最近的那天」
        if (best && best !== x && best >= d && !q.lines.some((l) => l.includes(cn(x)) && /最近|更早/.test(l))) out.push({ at: at(d, nameOf(ev)), a: ['今日页推', `${cn(x)}`], b: ['点进去第一句', `最好的一天：${cn(best)}`] });
      }
    }
    return out;
  } },
  { id: '没满月就推满月酒', say: '宝宝还没满月，今日页「接着看满月」推满月前的日子', group: 'T', samples: ['r13-5', 'r23-2'], run: async () => {
    const out: Hit[] = [];
    for (const birth of ['2026-12-10', '2026-12-30']) {
      const jia = { name: '我们家', birth: '1996-08-14', nvBirth: '1998-03-25', kids: [{ name: '小宝', birth }] } as Who;
      const p = await see('#/today', { jia, ls: { 'huangli.last.v1': '"manyue"' } });
      const p2 = line(p, /接着看.*满月.*日/) ? p : await see('#/today', { jia, ls: { 'huangli.last.v1': 'manyue' } });
      const l = line(p2, /接着看.*满月.*日/);
      const d = l && dateIn(l);
      if (d && d < add(birth, 29)) out.push({ at: `宝宝 ${birth} 生`, a: ['今日页', cut(l!)], b: ['选日子满月酒', `满月是 ${cn(add(birth, 29))}，满月前的日子不推荐`] });
    }
    return out;
  } },
  { id: '定日后改我家仍倒数', say: '定好的日子，改了「我家」变成不宜，今日页还是绿字倒数', group: 'T/P', samples: ['r16-1', 'r36-1'], run: async () => {
    const out: Hit[] = [];
    for (const [ev, d, jia] of [['qiyue', '2026-12-23', { single: true, birth: '1997-05-20' }], ['banjia', '2027-01-23', { single: true, birth: '1996-08-14' }], ['chuxing', '2027-01-15', '一家人']] as [EventId, string, Who][]) {
      let ls: Record<string, string> = {};
      await see(`#/pick?e=${ev}&m=${d.slice(0, 7)}&d=${d}`, { tag: '就定这天', act: async (c) => { await tap(/^就定这天$/)(c); await tick(30); ls = Object.fromEntries(Object.keys(localStorage).filter((k) => /picked/.test(k)).map((k) => [k, localStorage.getItem(k)!])); } });
      const was = truth(d, ev), now = truth(d, ev, jia);
      if (was.tier === now.tier && was.none === now.none) continue;
      const p = await see('#/today', { jia, ls, tag: `定了${ev}${d}` });
      const i = p.lines.findIndex((l) => l.includes(cn(d)) && !/黄历/.test(l));
      const near = p.lines.slice(Math.max(0, i - 2), i + 4).join('／');
      if (i >= 0 && !/变|改了|重算|原来|现在|不宜|没有能用|凶|平/.test(near)) out.push({ at: at(d, nameOf(ev), jia), a: ['今日页倒数', cut(near)], b: ['选日子', `按这一家是${now.tier}${now.none ? '（没有能用的时辰）' : ''}，定的时候是${was.tier}`] });
    }
    return out;
  } },
  { id: '点进去×刷新', daily: true, say: '免费版在月历上点一天，和直接打开（刷新）同一天，说法不同', group: 'P', samples: ['r06-1', 'r14-1', 'r03-4', 'r07-7'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const [k, d] of (full ? days : days.slice(1, 4)).entries()) {
      const ev = EVENTS[(k * 3 + 3) % EVENTS.length][0];
      const direct = await dayPage(d, ev, '没填', false);
      const tapped = await see(`#/pick?e=${ev}&m=${d.slice(0, 7)}`, { tag: `点${d}`, act: async (c) => { for (let i = 0; i < 3000 && !c.querySelector(`.alm-cell[data-date="${d}"]`); i++) await tick(10); const b = c.querySelector(`.alm-cell[data-date="${d}"]`); if (b) fireEvent.click(b); await tick(350); /* 换一天等 0.3 秒才去取原因（useRemote） */ } });
      const say = (p: Page) => line(p, /对「.*」来说：/) ?? '没有写这件事的等级';
      if (say(direct) !== say(tapped)) out.push({ at: at(d, nameOf(ev)), a: ['月历上点这天', cut(say(tapped))], b: ['刷新、直接打开', cut(say(direct))] });
    }
    return out;
  } },
  { id: '领证逢周末', say: '领证那天是周末、假日，页面照说「可以办」，不提民政局不上班', group: 'P', samples: ['p13-N9'], run: async ({ full }) => {
    const out: Hit[] = [];
    for (const d of full ? ['2026-12-26', '2027-01-02', '2027-01-23', '2027-02-14', '2027-02-21'] : ['2027-01-23', '2027-02-21']) {
      const p = await see(`#/pick?e=jiaqu&m=${d.slice(0, 7)}&d=${d}`, { member: true, ls: { 'huangli.lingzheng': true } });
      const l = line(p, /对「领证」来说：(上吉|次吉|平)/);
      if (l && !p.lines.some((x) => !/只列工作日/.test(x) && /(周末|假日|放假|不上班|不办公|周六|周日).{0,20}(不上班|不办|办不了|多半不|不开)|民政局.{0,12}(不上班|不开|休息)/.test(x))) out.push({ at: `${d} 领证（周末）`, a: ['那天的卡片', cut(l)], b: ['同页「只列工作日」', '这天民政局多半不上班，没有提'] });
    }
    return out;
  } },
  { id: '合婚最近能办×领证没有', say: '合婚说某月最近能办，去看领证那月一天好日子都没有', group: 'C/P', samples: ['p13-N8'], run: async () => {
    const h = await see('#/tuisuan/hehun', { act: fill(['1996-08-12', '1998-03-25'], /^看结果/), tag: '合婚' });
    const l = line(h, /^最近能办\d{4}年\d+月$/);
    if (!l) return miss('合婚页的「最近能办X年X月」');
    const [, y, m] = /(\d{4})年(\d+)月/.exec(l)!;
    const mm = `${y}-${m.padStart(2, '0')}`;
    const p = await see(`#/pick?e=jiaqu&m=${mm}`, { ls: { 'huangli.lingzheng': true } });
    const none = (q: Page) => line(q, /没有.{0,12}(好日子|上吉|次吉|合适)/);
    const no = none(p);
    if (!no) return [];
    // 那个月领证没有的，合婚要另说只领证的最近是哪个月，而且那个月点进去真的有
    const k = line(h, /^只领证\d{4}年\d+月$/);
    if (!k) return [{ at: `${mm}（属鼠＋属虎）`, a: ['合婚', l], b: ['选日子 › 领证', cut(no)] }];
    const [, y2, m2] = /(\d{4})年(\d+)月/.exec(k)!;
    const q = none(await see(`#/pick?e=jiaqu&m=${y2}-${m2.padStart(2, '0')}`, { ls: { 'huangli.lingzheng': true } }));
    return q ? [{ at: `${y2}-${m2}（属鼠＋属虎）`, a: ['合婚', k], b: ['选日子 › 领证', cut(q)] }] : [];
  } },
  // ───── 钟点 ─────
  { id: '出门避开几点', daily: true, say: '今日页「长途避」标在盘上的、下面「出远门」文字里的、选日子出行说的，三处不是同一组钟点', group: 'T（文字用 jielu、盘用 farHour）', samples: ['r08-1', 'r27-1', 'r27-2', 'r30-8'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of days) {
      const p = await todayPage(d, full ? '没填' : JW[days.indexOf(d) % 3], false);
      const f = farOf(p);
      if (!f.text) { miss('今日页「出远门」那句'); continue; }
      const day = (xs: string[]) => xs.filter((z) => DAY.includes(z)).sort((a, b) => DAY.indexOf(a) - DAY.indexOf(b)).join('');
      if (day(f.grid) !== day(f.avoid)) out.push({ at: `${d} 出门避开几点`, a: ['时辰盘「长途避」', day(f.grid) || '没有'], b: ['「出远门」文字', day(f.avoid) || '没有'] });
      const t = truth(d, 'chuxing');
      const bad = f.avoid.filter((z) => t.hours.includes(z));
      if (bad.length) out.push({ at: `${d} 出行`, a: ['今日页叫避开', bad.join('')], b: ['选日子出行推荐', t.hours.join('')] });
      const say = /(出远门的?挑|也可以[^。]*?|非走不可.*挑)([^。]*时)/.exec(f.text)?.[2];
      const no = zhisIn(say ?? '').filter((z) => t.ban.includes(z));
      if (no.length) out.push({ at: `${d} 出行`, a: ['今日页叫挑', no.join('')], b: ['选日子出行说', `${no.join('')}时不宜或不推荐`] });
    }
    return out;
  } },
  { id: '叫人挑的钟点贴着出门避', daily: true, say: '顶上「非办不可就挑X时」，盘上X时贴着「长途避」，又没说跑长途避开它（D-0045：同一等里全标了的照样推，但要说一声）', group: 'T', samples: ['r30-8', 'r08-1'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of days) {
      const p = await todayPage(d, full ? '没填' : JW[days.indexOf(d) % 3], false);
      const l = line(p, /(非办不可就挑|平常办事挑)/);
      const told = zhisIn(p.lines.flatMap((x) => [...x.matchAll(/跑长途避开([子丑寅卯辰巳午未申酉戌亥时、]+)/g)].map((m) => m[1])).join(''));
      const hit = zhisIn(l ?? '').filter((z) => farOf(p).grid.includes(z) && !told.includes(z) && !farOf(p).avoid.includes(z));
      if (l && hit.length && !/出远门|坐车|开车|出门/.test(l)) out.push({ at: d, a: ['首屏', cut(l)], b: ['时辰盘', `${hit.join('')}时贴着「长途避」`] });
    }
    return out;
  } },
  { id: '出行看日子≠选日子', daily: true, say: '出行看日子的等级、几点出发，和选日子的出行不同', group: 'C', samples: ['r07-4'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    if (!full) days = ['2026-12-24', '2027-01-15', '2027-01-23', '2027-02-05'];
    const how = new Map<string, [string, string]>();
    for (const [k, d] of days.entries()) for (const jia of full ? JW : [JW[k % 3]]) {
      const p = await chuxingPage(d, jia, true);
      const t = truth(d, 'chuxing', jia);
      const l = line(p, new RegExp(`出行${T_RE}`));
      const said = l && new RegExp(`出行${T_RE}`).exec(l)![1];
      if (said !== t.tier) out.push({ at: at(d, '出行', jia), a: ['出行看日子', cut(l ?? '没写等级')], b: ['选日子', t.tier] });
      const i = p.lines.indexOf('几点出发好');
      const hs = i < 0 ? [] : zhisIn(p.lines[i + 1] ?? '');
      const bad = hs.filter((z) => t.ban.includes(z));
      if (bad.length && d !== TODAY) out.push({ at: at(d, '出行', jia), a: ['出行看日子叫挑', bad.join('')], b: ['选日子说', '不宜或不推荐'] });
      // 同一个「平」，一天叫另挑、一天叫照常
      const big = p.lines.find((x) => new RegExp(`${cn(d)}：出行${T_RE}`).test(x));
      const tail = big?.replace(/^.*?出行(上吉|次吉|大凶|凶|平)，?/, '');
      if (said && tail) { const w = how.get(said); const mode = /另挑/.test(tail) ? '另挑' : /照常/.test(tail) ? '照常' : ''; if (!w) how.set(said, [mode, `${cn(d)}：${tail}`]); else if (mode && w[0] && w[0] !== mode) out.push({ at: `同样是「${said}」`, a: ['一天', w[1]], b: ['另一天', `${cn(d)}：${tail}`] }); }
    }
    return out;
  } },
  { id: '喜神方位×不宜往', daily: true, say: '今日页叫人先朝某方走（喜神），出行看日子说那一方不宜；今日的煞方，那里又标宜', group: 'C/T', samples: ['r27-3'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of full ? days : ['2026-12-23', '2027-01-23']) {
      const t = await todayPage(d, '没填', false), c = await chuxingPage(d, '没填', true);
      const xi = /出门先朝(正?[东南西北]{1,2})/.exec(t.txt)?.[1];
      const dir = xi && (xi.length === 1 ? `正${xi}` : xi);
      const no = dir && c.lines.find((l) => l === `${dir}不宜` || l.startsWith(`${dir}（不宜）`));
      // D-0040：不宜往的方向就不叫人朝那边走（服务器「方位」那一节的 step 已避开），解释「是两套说法」不算数
      if (no) out.push({ at: d, a: ['今日页', `出门先朝${dir}走几步`], b: ['出行看日子', cut(no, 40)] });
      const sha = /煞([东南西北])/.exec(t.txt)?.[1];
      const yes = sha && c.lines.find((l) => l === `正${sha}宜`);
      if (yes && !/煞/.test(c.txt)) out.push({ at: d, a: ['今日页', `煞${sha}`], b: ['出行看日子', yes] });
    }
    return out;
  } },
  { id: '订阅提醒钟点≠今日页', say: '日历订阅、提醒、小组件的好时辰只写头两段，和今日页不同', group: 'S', samples: ['r27-6'], run: async ({ full }) => {
    const out: Hit[] = [];
    const rows = digestOf(TODAY, 30);
    for (const x of full ? rows : rows.filter((r) => ['2026-12-24', '2027-01-01'].includes(r.d))) {
      const p = await todayPage(x.d, '没填', false);
      const l = line(p, /(非办不可就挑|平常办事挑|平常办事好时辰)/) ?? '';
      const span = (s: string) => new Set([...s.matchAll(/(\d+)–(\d+)/g)].flatMap((m) => Array.from({ length: (Number(m[2]) - Number(m[1])) / 2 }, (_, k) => Number(m[1]) + 2 * k)));
      const a = span(x.h ?? ''), b = span(l);
      const can = nice(mineDays([x], () => undefined, { days: [] })[0].yi).length > 0; // 这天有能办的事：两边都得写上，一字不差（D-0047 第 159 条）
      if (can && x.h ? !l.replace(/[\u2060\u200b]/g, '').includes(x.h) : a.size && b.size && [...a, ...b].some((h) => !a.has(h) || !b.has(h))) out.push({ at: x.d, a: ['日历订阅、提醒、小组件', `时辰：${x.h}`], b: ['今日页', cut(l)] });
    }
    const cal = calendarOf(new URLSearchParams('k=day'), new Date()) ?? '';
    const say = notices({ daily: '08:00' }, `${TODAY}T07:00`, { days: rows, picked: [], home: [], gods: [] });
    for (const x of rows.slice(1, 12)) {
      const t = talkOf(mineDays([x], () => undefined, { days: [] })[0], undefined).t; // 没填资料的，桌面上就是这句（domain/talk.ts）
      if (!cal.includes(t)) out.push({ at: x.d, a: ['日历订阅', '标题不同'], b: ['小组件', t] });
      const n = say.find((v) => v.at.startsWith(x.d));
      // 响的时候已经过了的钟点不写（D-0044 第 6 条）。有能办的事的那天一定带；大事缓的可以不写，写了就要一字不差（D-0047 第 159 条）
      const h = dayGood(x, 8).h, can = nice(mineDays([x], () => undefined, { days: [] })[0].yi).length > 0, wrote = /\d–\d/.test((n?.body ?? '').replace(/(理发|搬家)[^。]*。/g, '') /* 那一件自己的钟点 */);
      if (h && (!n || ((can || wrote) && !n.body.includes(h)))) out.push({ at: x.d, a: ['提醒', cut(n?.body ?? '没有这条')], b: ['小组件', x.h ?? "" ] });
    }
    return out;
  } },
  // ───── 分享、日历、网页 ─────
  { id: '分享文字×朋友看到的', say: '复制出去的文字有等级、有时辰、有留意；朋友点开链接（免费）看不到，或说法不同', group: 'S/Q', samples: ['r27-5', 'r12-6', 'r38-1'], run: async ({ full }) => {
    const out: Hit[] = [];
    for (const [ev, d, jia] of ([['banjia', '2027-01-23'], ['qiyue', '2027-01-04'], ['jiaqu', '2027-06-16'], ...(full ? [['kaiye', '2027-01-09'], ['titou', '2026-12-27'], ['anchuang', '2027-01-15'], ['kaoshi', '2026-12-26'], ['chuxing', '2027-02-20']] : [])] as [EventId, string, Who?][])) {
      const txt = await copyOf(`#/pick?e=${ev}&m=${d.slice(0, 7)}&d=${d}`, { member: true, jia });
      const link = /https?:\S+/.exec(txt)?.[0];
      if (!link) { out.push({ at: at(d, nameOf(ev)), a: ['复制文字', '没有链接'], b: ['应当', '带上那天的链接'] }); continue; }
      const u = new URL(link);
      const s = htmlPage('分享页', appPage(u)!.html);
      const tier = new RegExp(T_RE).exec(txt.split('\n')[0])?.[1];
      const st = new RegExp(`：${T_RE}`).exec(s.txt)?.[1];
      if (tier && st && tier !== st) out.push({ at: at(d, nameOf(ev)), a: ['复制文字', tier], b: ['分享页', st] });
      // 朋友落地：免费版、没有我家。照分享页自己那段脚本走（短代号换回原来的字、问号井号后面的都接上），不另拼一份
      let to = '';
      new Function('location', 'navigator', /<script>([\s\S]*?)<\/script>/.exec(appPage(u)!.html)![1])({ pathname: u.pathname, search: u.search, hash: u.hash, replace: (x: string) => { to = x.slice(x.indexOf('#')); } }, { serviceWorker: { controller: {} } }); // 装过外壳的马上走；头一回的等 App 下齐，见 round40-8-first
      const f = await see(to, { ls: { 'huangli.couple': null }, tag: '朋友打开' });
      const f2 = f.lines.some((l) => /来说：|来看：|^有人分享给你的日子$/.test(l)) ? f : await see(`#/pick?e=${ev}&m=${d.slice(0, 7)}&d=${d}`, { tag: '朋友打开2' });
      const hrs = txt.split('\n').filter((l) => /时（\d/.test(l));
      const mine = zhisIn(hrs.join('')).filter((z) => DAY.includes(z));
      if (mine.length && !mine.some((z) => new RegExp(`${z}[^\\n]{0,6}时（|${z}时\\d`).test(f2.txt))) out.push({ at: at(d, nameOf(ev)), a: ['复制文字', cut(hrs[0])], b: ['朋友免费打开', '一个时辰都没有'] });
      const promise = line(f2, /往下看结论和每部书怎么说/);
      const lock = line(f2, /(各书怎么说|哪部书).{0,30}会员/);
      if (promise && lock) out.push({ at: at(d, nameOf(ev)), a: ['落地页顶上', cut(promise)], b: ['翻下去', cut(lock)] });
      const n = /另有 (\d+) 条旧俗讲究/.exec(txt)?.[1];
      if (n && !/旧俗讲究|老讲究/.test(f2.txt)) out.push({ at: at(d, nameOf(ev)), a: ['复制文字', `要留意：另有 ${n} 条旧俗讲究`], b: ['朋友免费打开', '没有这几条'] });
      // 裁决：发的人看得到的理由、旧俗讲究，朋友点开那张卡片也看得到
      const why = txt.split('\n').find((l) => /^(这天是[黄黑]道日|值日的.宿|这天（..日）在《)/.test(l) && !f2.txt.includes(l));
      if (why) out.push({ at: at(d, nameOf(ev)), a: ['复制文字', why], b: ['朋友免费打开', '没有这条理由'] });
      if (n && !f2.lines.includes('旧俗讲究说了什么（不影响等级）')) out.push({ at: at(d, nameOf(ev)), a: ['复制文字', `另有 ${n} 条旧俗讲究`], b: ['朋友免费打开', '只有条数，没说是哪几条'] });
    }
    return out;
  } },
  { id: '加到日历的等级', say: '加到日历的标题、时辰和页面不同', group: 'S', samples: [], run: async () => {
    const out: Hit[] = [];
    for (const [ev, d, jia] of [['banjia', '2027-01-23', undefined], ['qiyue', '2027-01-04', undefined], ['chuxing', '2027-01-23', '一家人']] as [EventId, string, Who?][]) {
      let blob: Blob | undefined;
      const old = URL.createObjectURL;
      URL.createObjectURL = (b) => { blob = b as Blob; return 'blob:x'; };
      URL.revokeObjectURL ??= () => {};
      await see(`#/pick?e=${ev}&m=${d.slice(0, 7)}&d=${d}`, { member: true, jia, tag: '加到日历', act: async (c) => { await tap(/^加到日历/)(c); for (let i = 0; i < 100 && !blob; i++) await tick(10); } });
      URL.createObjectURL = old;
      const ics = blob ? await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(blob!); }) : '';
      const t = truth(d, ev, jia);
      const said = new RegExp(`SUMMARY:.*（${T_RE}`).exec(ics)?.[1];
      if (!ics) out.push({ at: at(d, nameOf(ev), jia), a: ['加到日历', '没生成文件'], b: ['应当', '生成日程'] });
      // 「平」和凶的日子标题本来就不带等级（calTimes.ts calDay，N01-28：锁屏上弹出「入职（平）」只让人多想）；带了的要和页面一样
      else if (said !== (t.tier === '平' || /凶/.test(t.tier) ? undefined : t.tier)) out.push({ at: at(d, nameOf(ev), jia), a: ['日程标题', said ?? '没写等级'], b: ['选日子', t.tier] });
      const bad = zhisIn(ics.replace(/\r?\n /g, '')).filter((z) => t.ban.includes(z) && new RegExp(`好时辰[^\\\\]*${z}`).test(ics.replace(/\r?\n /g, '')));
      if (bad.length) out.push({ at: at(d, nameOf(ev), jia), a: ['日程里的好时辰', bad.join('')], b: ['选日子说', '不宜或不推荐'] });
    }
    return out;
  } },
  { id: '网页最好×App最好', say: '按月网页说的最好一天、等级、几点才能用，和 App 同月不同', group: 'W/P', samples: ['r07-3', 'r09-1', 'r27-4', 'r27-9', 'r33-1'], run: async ({ full }) => {
    const out: Hit[] = [];
    // 头一句：头一个「几月几日（周几）＋等级＋只有几点能用」。网页按月页取头一张卡，按事页取那个月那行，App 取月历上面那段预告
    const head = (t: string) => /(\d+)月(\d+)日（周.），?(上吉|次吉|平)(?:逢[^只，。]{1,6})?(?:，?但?((?:接亲)?只有[^能]+能用))?/.exec(t.replace(/\s/g, ''));
    const say = (x: RegExpExecArray | null) => (x ? `${x[1]}月${x[2]}日 ${x[3]}${x[4] ? `，${x[4]}` : ''}` : '没说哪天');
    const ms = ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
    for (const [slug, ev, pick] of [['banjia', 'banjia', [1, 4]], ['kaiye', 'kaiye', [0, 4]], ['chuxing', 'chuxing', [0, 2, 4]], ['qiyue', 'qiyue', [2, 4]], ['tiche', 'qiyue', [1, 2, 4]], /* 考试：App 不推哪天，只请人记下来（D-0042 L01-6） */ ['maifang', 'maifang', [0]], ['zhuangxiu', 'zhuangxiu', [0]]] as [string, EventId, number[]][]) {
      const byEvent = slug === 'maifang' || slug === 'zhuangxiu';
      for (const m of ms.filter((_, i) => (byEvent ? i < 3 : true) && (full || pick.includes(i)))) {
        const p = zeri(byEvent ? slug : `${slug}/${m}`);
        // 按事页（第三十三批重做）：头一张卡只答最近哪天，各月收成一行一行（几月｜日子｜等级），不再一月一张卡
        const li = byEvent ? [...p.el.querySelectorAll('.rows li')].find((x) => [`${Number(m.slice(5))}月`, `${m.slice(0, 4)}年${Number(m.slice(5))}月`].includes(x.querySelector('.lab')?.textContent ?? '')) : undefined;
        const site = byEvent ? `${/^[^（]*（周.）/.exec(li?.querySelector('.yd')?.textContent ?? '')?.[0] ?? ''}${li?.querySelector('.seal')?.textContent ?? ''}${li?.querySelector('.only')?.textContent ?? ''}` : p.el.querySelector('section.card')?.textContent ?? '';
        const a = await monthPage(m, ev, '没填', false);
        // 结论卡（第十一轮）：头一行大字是日子和等级，「只有几点能用」在它下面的小字里
        const row = a.el.querySelector('.pick-sum-row'), app = row ? `${row.querySelector('span')!.textContent}，${/但?(接亲)?只有[^能]+能用/.exec(row.querySelector('small')!.textContent!)?.[0] ?? ''}` : a.el.querySelector('.alm-teaser')?.textContent ?? '';
        const [w, x] = [say(head(site)), say(head(app))];
        if (w !== x) out.push({ at: `${m} ${slug === 'tiche' ? '提车' : nameOf(ev)}`, a: ['网页头一句', w], b: ['点进 App 头一句', x] });
      }
    }
    // 出行：往后最近的好日子，和按春节前后分开说的那一处
    const w = zeri('chuxing/2026-12');
    const next = /往后最近的好日子：(.*?)(上吉|次吉)/.exec(w.txt);
    const f = await monthPage('2027-02', 'chuxing', '没填', false);
    const pre = /年前.{0,12}?(\d+月\d+日)/.exec(f.txt.replace(/\n/g, ''))?.[1];
    if (next && pre && !next[1].includes(pre) && !w.txt.includes(pre)) out.push({ at: '2027 年春节前后 出行', a: ['网页「往后最近的好日子」', cut(next[0])], b: ['App 2 月', `年前最好的是 ${pre}`] });
    return out;
  } },
  { id: '开工页大凶×点进去吉利', say: '开工页写「初四 大凶」，点「几点好」进去第一眼是「黄道日：吉利」', group: 'W', samples: ['r33-3'], run: async () => {
    const html = zeriPage('/zeri/kaigong', false, new Date()).html;
    const p = htmlPage('网页 开工吉日', html);
    const out: Hit[] = [];
    for (const a of p.el.querySelectorAll('a')) {
      if (!/几点好|看这天/.test(a.textContent ?? '')) continue;
      const h = (a.getAttribute('href') ?? '').replace(/^.*#/, '#');
      const d = /d=(\d{4}-\d{2}-\d{2})/.exec(h)?.[1];
      if (!d || !/^#\//.test(h)) continue;
      const t = truth(d, 'kaiye').tier;
      if (!BAD.test(t)) continue;
      const q = await see(h, {});
      const g = line(q, /^黄道日：吉利|吉利的一天/);
      if (g && !/照常开|按节令开市|开工开市/.test(q.txt)) out.push({ at: at(d, '开工'), a: ['开工页', t], b: ['点「几点好」进去', cut(g)] });
    }
    return out;
  } },
  // ───── 推算 ─────
  { id: '宿曜不宜×选日子推荐', daily: true, say: '宿曜一周表说某天不宜理发、搬家、谈生意，今日页和选日子却推荐同一天', group: 'C/T', samples: ['r01-2', 'r04-3', 'r25-5'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    const WORD: [RegExp, EventId][] = [[/出远门/, 'chuxing'], [/搬家/, 'banjia'], [/谈生意/, 'qiyue'], [/理发/, 'titou'], [/看病/, 'qiuyi']];
    for (const birth of ['2006-05-18', '1996-08-14', ...(full ? ['1997-08-14', '1998-03-25', '2001-06-15'] : [])]) for (const d0 of full ? days.filter((_, i) => i % 7 === 0) : [TODAY]) {
      const p = await suyaoPage(d0, birth);
      for (const [i, l] of p.lines.entries()) {
        const m = /^(?:不宜)?(\d+月\d+日) 周./.exec(l);
        const no = m && [l, p.lines[i + 1] ?? ''].find((x) => /^不宜[^\d]/.test(x));
        if (!no || /选日子|黄历/.test(no)) continue;
        const d = dateIn(m[1], d0)!;
        for (const [re, ev] of WORD) {
          if (!re.test(no)) continue;
          const t = truth(d, ev, { single: true, birth } as Who);
          if (GOOD.test(t.tier) && !t.none) out.push({ at: at(d, nameOf(ev), { single: true, birth } as Who), a: ['宿曜一周表', cut(no)], b: ['今日页、选日子', t.tier] });
        }
      }
    }
    return out;
  } },
  { id: '论日×选日子', daily: true, say: '古书论日说「大事另挑日子」，同一天选日子有大事是上吉、次吉', group: 'C', samples: ['r09-6', 'r19-3', 'r27-7'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const d of full ? days : ['2027-01-09', '2027-02-23', '2027-01-23']) {
      const p = await riqiPage(d);
      // D-0040：第一句逐件点名，每一件都要和选日子的等级对得上
      const he = /几部书合起来看：(?:([^。；（]+)能办)?；?(?:([^。；（]+)另挑日子)?/.exec(p.txt);
      if (!he) { if (!/几部书合起来看：常办的几件大事都只是「平」/.test(p.txt)) out.push({ at: d, a: ['古书论日', '第一句没有说合看的结论'], b: ['选日子', '有等级'] }); }
      else for (const [part, want] of [[he[1], true], [he[2], false]] as [string | undefined, boolean][]) for (const n of (part ?? '').replace(/这些$/, '').split('、').filter(Boolean)) {
        const ev = BIG_EV[n], t = ev && truth(d, ev);
        if (!t || (GOOD.test(t.tier) && !t.none) !== want || (!want && !/凶/.test(t.tier) && !t.none)) out.push({ at: d, a: ['古书论日', `${n}${want ? '能办' : '另挑日子'}`], b: ['选日子', t ? t.tier : '没有这件事'] });
      }
      const l = line(p, /大事另挑日子|^\d+月\d+日：诸事不宜|诸事不宜，大事换一天/);
      if (!l) continue;
      const ok = EVENTS.filter(([ev]) => !['titou', 'qiuyi', 'jisi', 'kaoshi', 'titai', 'manyue'].includes(ev)).filter(([ev, n]) => { const t = truth(d, ev); return GOOD.test(t.tier) && !t.none && !p.lines.slice(0, 40).some((x) => x.includes(n) || x.includes(showLabel(EVENT_LIST.find((e) => e.id === ev)!.label))); });
      if (ok.length) out.push({ at: d, a: ['古书论日', cut(l)], b: ['选日子', ok.slice(0, 4).map(([ev, n]) => `${n}${truth(d, ev).tier}`).join('、')] });
    }
    return out;
  } },
  { id: '房子朝向≠选日子', say: '房子朝向配日子的等级和选日子不同，或大凶卡里写「相合」', group: 'C', samples: ['r17-8'], run: async ({ full }) => {
    const out: Hit[] = [];
    for (const [ev, d] of ([['安床', TODAY], ...(full ? [['搬家入宅', '2027-01-23'], ['安门', '2027-01-09'], ['开业开张', '2027-01-15']] : [])] as [string, string][])) {
      const p = await zuoxiangPage(ev, d);
      const l = line(p, new RegExp(`^${cn(d)}：${T_RE}`));
      const id = LABEL.get(ev)!;
      const t = truth(d, id, '一家人');
      const said = l && new RegExp(T_RE).exec(l)?.[1];
      if (!l) out.push({ at: at(d, ev, '一家人'), a: ['房子朝向', '没有结论'], b: ['选日子', t.tier] });
      else if (said !== t.tier) out.push({ at: at(d, ev, '一家人'), a: ['房子朝向', cut(l)], b: ['选日子', t.tier] });
      if (/凶/.test(said ?? '') && p.lines.some((x) => /^(这天)?相合$/.test(x))) out.push({ at: at(d, ev, '一家人'), a: ['标题', cut(l!)], b: ['人和房子合不合', '相合'] });
    }
    return out;
  } },
  // ───── 日课单 ─────
  { id: '日课单≠选日子', say: '日课单候选的等级和选日子不同；纳采和嫁娶排在同一天；最好的一天全是坏理由', group: 'J', samples: ['r11-2', 'r11-3', 'r27-10'], run: async ({ full }) => {
    const out: Hit[] = [];
    const G = { bride: '寅', groom: '子' };
    for (const [from, type] of [['2027-03', 'marriage'], ...(full ? [['2027-10', 'marriage'], ['2027-01', 'ruzhai']] : [['2027-01', 'ruzhai']])] as [string, 'marriage' | 'ruzhai'][]) {
      const p = await proPage(type, from);
      let sec = '';
      let cur = '';
      const wed = /「嫁娶（迎亲）」眼下排第一的好日子（(\d+月\d+日)）/.exec(p.txt)?.[1];
      const na = p.txt.split(/三、纳采/)[1]?.split(/四、/)[0] ?? '';
      const first = /距婚期最近的好日子：\n(\d+月\d+日)/.exec(na)?.[1] ?? /距婚期最近的好日子[^\n]*?(\d+月\d+日)/.exec(na)?.[1];
      if (wed && first === wed) out.push({ at: `${from} 起 婚嫁日课`, a: ['纳采', `最近的好日子 ${first}`], b: ['嫁娶', `也是 ${wed}（过大礼要在婚期前）`] });
      for (const [i, l] of p.lines.entries()) {
        if (/^[二三四五]、/.test(l)) sec = l;
        const m = /^(\d{4})年(\d+)月(\d+)日（周.）$/.exec(l);
        if (m) cur = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        const t = cur && new RegExp(`^(?:最好|最近能用)?${T_RE}$`).exec(l)?.[1];
        const ev: EventId | undefined = /嫁娶/.test(sec) ? 'jiaqu' : /入宅/.test(sec) ? 'banjia' : undefined;
        if (t && ev && p.lines[i + 1] === '比较') {
          const z = type === 'marriage' ? undefined : { gz: '丙子', nv: '戊寅', shan: '子' };
          const x = oftenOf(cur, 1, [ev === 'jiaqu' ? { e: ev, couple: G } : { e: ev, zhu: z }]).days[0].tiers[0];
          if (x.tier !== t) out.push({ at: at(cur, nameOf(ev)), a: ['日课单', t], b: ['选日子', x.tier] });
        }
      }
      for (const [i, l] of p.lines.entries()) if (/^最好：|^可考虑：/.test(l)) {
        const s = p.lines[i + 1] ?? '';
        if ((s.match(/诸事难成|不宜用|不利|不顺|相刑|三娘煞|说不宜|不太合/g) ?? []).length >= 3 && !/都说可以|说可以|黄道/.test(s)) out.push({ at: `${from} 起 ${type === 'marriage' ? '婚嫁' : '入宅'}日课`, a: ['最好的一天', cut(l)], b: ['理由', cut(s, 160)] });
      }
    }
    // 清早、夜里另有几个时辰能用：白天有好时辰的一天、白天一个都没有的一天，同一家人（日课单填了宅主、女主人生日和坐山）
    const nights = (p: Page) => /(?:另有|能用的) (\d+) 个(?:吉时|时辰)在清早或夜里/.exec(p.txt)?.[1] ?? (/能用的只在时段外：([^；]*)/.exec(p.txt)?.[1].match(/时（/g)?.length.toString());
    for (const d of ['2027-01-23', '2027-03-09']) {
      const pick = nights(await dayPage(d, 'banjia', { birth: '1996-08-14', nvBirth: '1998-03-25', shan: '子' } as Who, true));
      const pro = nights(await proPage('ruzhai', d.slice(0, 7), d));
      if (!pick || !pro) out.push(...miss(`${d} 搬家清早、夜里另有几个时辰`));
      else if (pick !== pro) out.push({ at: at(d, '搬家'), a: ['选日子', `清早、夜里 ${pick} 个`], b: ['日课单', `${pro} 个`] });
    }
    return out;
  } },
  { id: '婚凶年说得一重一轻', say: '合婚把婚凶年说得很重，选日子首屏、日课单收在折叠里', group: 'C/J/P', samples: ['r11-7', 'r15-4'], run: async () => {
    const h = await see('#/tuisuan/hehun', { act: fill(['1996-08-12', '1998-03-25'], /^看结果/), tag: '合婚' });
    // 2026-12-22 起各处统一说「有老讲究说新人别急着结婚」（calendarShare yearSlow），页面首屏都要有这一句，也不再直接写「婚凶年」
    const SLOW = /年有老讲究说新人别急着结婚/;
    const a = line(h, SLOW);
    if (!a) return miss('合婚页说新人宜缓的那句');
    const out: Hit[] = [];
    const heavy = h.face.find((l) => /婚凶年|不宜(娶亲|出嫁)/.test(l));
    if (heavy || !/照常办/.test(a)) out.push({ at: '2027 年 婚嫁（属鼠＋属虎）', a: ['合婚', cut(a, 120)], b: ['合婚自己说重了', cut(heavy ?? '没说照常办')] });
    for (const [name, p] of [['选日子 6月16日', await dayPage('2027-06-16', 'jiaqu', '没填', false)], ['日课单 2027年3月起', await proPage('marriage', '2027-03')]] as [string, Page][]) {
      const old = p.face.find((l) => /婚凶年/.test(l) && !/只提醒/.test(l));
      if (old || !p.face.some((l) => SLOW.test(l))) out.push({ at: '2027 年 婚嫁（属鼠＋属虎）', a: ['合婚', cut(a, 120)], b: [name, old ? cut(old) : '首屏没有这一句'] });
    }
    return out;
  } },
  // ───── 习俗、节令 ─────
  { id: '照习俗办的日子', say: '尾牙、初八开市这类习俗定死的日子，今日页和选日子一处说照常、一处说不宜', group: 'T/P', samples: ['r18-2', 'r18-6'], run: async () => {
    const out: Hit[] = [];
    for (const [d, ev, name, re] of [['2027-01-23', 'jisi', '尾牙', /尾牙/], ['2027-02-13', 'kaiye', '初八开市', /开市|初八.{0,12}(开工|开门)|照常开门|照习俗开门的照常开/]] as [string, EventId, string, RegExp][]) {
      const t = await see(`#/today?d=${d}`, {}), p = await dayPage(d, ev, '没填', false);
      const has = (x: Page) => x.lines.some((l) => re.test(l) && !/^（?开市）?$/.test(l));
      const say = (x: Page) => (has(x) ? cut(x.lines.find((l) => re.test(l) && !/^（?开市）?$/.test(l))!) : `没提${name}${line(x, /对「.*」来说/) ? `；${cut(line(x, /对「.*」来说/)!, 50)}` : ''}`);
      if (!has(t) || !has(p)) out.push({ at: `${d} ${name}`, a: ['今日页', say(t)], b: ['选日子', say(p)] });
    }
    return out;
  } },
  { id: '生产日×诸事不宜', say: '搜「剖腹产」说不挑日子，点下面的月历却给「诸事不宜」，没说生孩子不看这个', group: 'P', samples: ['r13-3'], run: async () => {
    const p = await see('#/pick', { tag: '搜剖腹产', act: async (c) => {
      await search('剖腹产')(c);
      const cell = () => c.querySelector('.alm-cell[data-date="2026-12-28"]');
      for (let i = 0; i < 3000 && !cell(); i++) await tick(10);
      fireEvent.click(cell()!);
    } });
    const a = line(p, /不挑日子|不挑产期/), b = p.lines.find((l) => /^诸事不宜|大事[^。]{0,4}(别专门挑|不宜|另挑)/.test(l));
    return a && b && !/(生孩子|出生|生产|剖腹产|宝宝)[^。]{0,16}(不看|不必在意|不用在意|不受)/.test(p.txt) ? [{ at: '搜「剖腹产」后点 12月28日', a: ['搜索', cut(a)], b: ['那天', cut(b)] }] : [];
  } },
  { id: '面试签约只给周末', say: '考试面试、签约最好的一天落在周末，免费版不给最近的工作日', group: 'P', samples: ['r22-8'], run: async () => {
    const out: Hit[] = [];
    for (const [ev, m] of [['kaoshi', '2027-01'], ['qiyue', '2027-01'], ['qiyue', '2027-02']] as [EventId, string][]) {
      const p = await monthPage(m, ev, '没填', false);
      const l = p.lines[p.lines.findIndex((x) => /最好的一天(是|：)$/.test(x)) + 1] ?? '';
      if (/（周[六日]）/.test(l) && !/工作日/.test(p.txt)) out.push({ at: `${m} ${nameOf(ev)}`, a: ['免费只给', l], b: ['缺', '最近的工作日好日子'] });
    }
    return out;
  } },
  { id: '拜太岁该哪天', say: '本命页说拜太岁在新年年初，搜「犯太岁」推的却是过年前的日子', group: 'P/S', samples: ['r24-4'], run: async () => {
    const p = await see('#/pick', { tag: '搜犯太岁', act: async (c) => { await search('犯太岁')(c); await tap(/^祈福还愿/)(c); } });
    const i = p.lines.findIndex((l) => /最好的一天(是|：)$/.test(l));
    const d = i < 0 ? undefined : dateIn(p.lines[i + 1]);
    return d && d < '2027-02-04' && !/太岁/.test(p.lines.slice(0, i + 4).join('')) ? [{ at: '搜「犯太岁」→ 祈福还愿', a: ['选日子推', `${cn(d)}`], b: ['本命与流年', '老习俗是年初去拜一拜太岁；新年从 2027年2月4日（立春）起'] }] : [];
  } },
  { id: '半夜23点算哪天', say: '小六壬说 23 点后仍按当天，今日页说 23 点起算明天', group: 'D/T', samples: ['r25-1'], run: async () => {
    const x = readFileSync('src/ui/dianji/tools/XiaoliurenTool.tsx', 'utf8').match(/23 点以后[^`'"]{0,30}/)?.[0];
    vi.setSystemTime(new Date(2026, 11, 22, 23, 20));
    try {
      const a = await see('#/tuisuan/xiaoliuren', { member: true, tag: '23点', act: tap(/^起一课/) });
      const b = await see('#/today', { tag: '23点' });
      const l = line(a, /23 点.{0,12}(按|算)当天/) ?? (x && /当天/.test(x) ? x : undefined);
      const m = line(b, /23 点.{0,6}(起)?.{0,4}算?(明|次|第二)天/);
      return l && m && !/黄历|今日/.test(l) ? [{ at: '夜里 23:20', a: ['小六壬', cut(l)], b: ['今日页', cut(m)] }] : [];
    } finally { vi.setSystemTime(new Date(2026, 11, 22, 9, 20)); }
  } },
  { id: '生肖和出生年两套等级', say: '婚嫁只填生肖是一等，填了出生年是另一等，页面没说会变', group: 'P', samples: ['r12-1'], run: async () => {
    const d = '2027-05-24';
    const [A, B] = [{ bride: '丑', groom: '亥' }, { bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' }];
    const [x, y] = [A, B].map((c) => oftenOf(d, 1, [{ e: 'jiaqu', couple: c }]).days[0].tiers[0].tier);
    const p = await see(`#/pick?e=jiaqu&m=2027-05&d=${d}`, { member: true, ls: { 'huangli.couple': A } });
    return x !== y && !/出生年.{0,40}(更细|更准|可能|不同|会变)/.test(p.txt) ? [{ at: `${d} 婚嫁（属猪＋属牛）`, a: ['只填生肖', x], b: ['填了出生年', y] }] : [];
  } },
  { id: '免费少说了坏处', screen: true, say: '同一天，会员写着「差在哪」，免费那天一句没提', group: 'Q', samples: ['r15-2'], run: async ({ days, full }) => {
    const out: Hit[] = [];
    for (const { d, ev } of [{ d: '2027-06-16', ev: 'jiaqu' as EventId }, ...(full ? dayScenes(days, true).filter((x) => x.jia === '没填' && x.member) : [])]) {
      const m = await dayPage(d, ev, '没填', true), f = await dayPage(d, ev, '没填', false);
      const why = m.lines.find((l) => /所以差一(些|点)/.test(l) && !/^(\d+月|农历)|「/.test(l.slice(0, 6)) && !/^\D{0,4}\d+–\d+ 点/.test(l) /* 说某个时辰的不算 */);
      // 括号里的月名（节气月五月）两边写法不同，去掉再比整句
      const bare = (x: string) => x.replace(/（[^（）]*）/g, '');
      const key = why && /([^，。；：]{4,40})，?所以差一/.exec(bare(why))?.[1];
      if (key && !bare(f.txt).includes(key) && !f.lines.some((l) => l.startsWith(`${cn(d)}：`) && /说忌的是/.test(l))) out.push({ at: at(d, nameOf(ev)), a: ['会员', cut(why!)], b: ['免费', cut(line(f, /来说：/) ?? '没提')] });
    }
    return out;
  } },
  { id: '改按北京时间假日不跟着变', say: '海外改按北京时间后，月历还标美国的假日；开通页默认写人民币', group: 'P/J', samples: ['r12-4', 'r32-7'], run: async () => {
    const tz = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      const p = await see('#/pick?e=jiaqu&m=2027-05', { member: true, ls: { 'huangli.where': 'cn' }, tag: '洛杉矶按北京' });
      const l = line(p, /^日历标假日：/);
      const out: Hit[] = l && /美国/.test(l) ? [{ at: '洛杉矶，改按北京时间', a: ['办事时间', '北京'], b: ['月历', l] }] : [];
      const b = await see('#/pick?e=banjia&m=2027-01', { act: tap(/^(?:开通会员|免费试)/), tag: '洛杉矶开通' });
      const y = line(b, /美元 \/ 年.*人民币/);
      if (y) out.push({ at: '洛杉矶，没选过币种', a: ['开通页', cut(y)], b: ['应当', '不在中国的默认只写美元'] });
      return out;
    } finally { process.env.TZ = tz; }
  } },
  // ───── 解梦、官网 ─────
  { id: '同一个梦两种答案', say: '同一个意思换个说法，解梦的好坏不同；「老书没有说到」下面又列出老书', group: 'D', samples: ['r21-1', 'r21-2', 'r21-3'], run: async () => {
    const out: Hit[] = [];
    const ask = async (q: string) => { const p = await dreamPage(q); return { p, say: p.lines.find((l) => /^老书说(偏|多|是|不|这)|说不上好坏|没对上|没有说到这个/.test(l)) ?? '没有结论' }; };
    const base = await ask('掉头发');
    for (const q of ['梦见脱发', '头发掉光了', '梦到掉发']) { const x = await ask(q); if (x.say !== base.say) out.push({ at: '解梦', a: ['写「掉头发」', cut(base.say)], b: [`写「${q}」`, cut(x.say)] }); }
    for (const q of ['头发掉光了', '梦见前男友']) {
      const { p } = await ask(q);
      const no = line(p, /老书里没有(说到|专门说)/);
      const yes = p.lines.find((l) => /老书说(大?凶|大?吉)$/.test(l));
      if (no && yes) out.push({ at: `解梦「${q}」`, a: ['上面', cut(no)], b: ['下面', cut(yes)] });
      const t = await dreamCopy(q);
      const s = t.split('\n').find((l) => /老书：/.test(l));
      if (no && s && !/没有(说到|专门)/.test(s.split('。')[0])) out.push({ at: `解梦「${q}」`, a: ['页面', cut(no)], b: ['复制文字', cut(s)] });
    }
    return out;
  } },
  { id: '官网话×App', say: '官网首页「每一天都说清为什么」排在免费一起，App 里「这一天的依据」要会员', group: 'W', samples: ['r01-4', 'r32-3'], run: async () => {
    const site = htmlPage('官网 site/huangli/index.html', readFileSync('../../site/huangli/index.html', 'utf8'));
    const l = line(site, /每一天都说清为什么|每天都说清为什么/);
    const p = await dayPage('2026-12-26', 'kaoshi', '没填', false);
    const lock = line(p, /(依据|各书怎么说).{0,40}会员/);
    const out: Hit[] = l && lock ? [{ at: '官网首页 对 App', a: ['官网', cut(l)], b: ['App 免费那天', cut(lock)] }] : [];
    const n = [...site.txt.matchAll(/([一二三四五六七八九十]+部)(?:择日)?古书/g)].find((x) => x[1] !== BOOKS_N);
    if (n) out.push({ at: '官网', a: ['一处', n[0]], b: ['评级用的书', BOOKS_N] });
    const btn = site.lines.find((x) => /^选(月|年)付/.test(x));
    if (btn) out.push({ at: '官网价格', a: ['官网按钮', btn], b: ['App 按钮', '开通会员'] });
    return out;
  } },
  { id: '开通页没说清扣款', say: '开通那一层没说自动续费、几月几日起扣、在哪里取消、退款怎么办', group: 'J', samples: ['r28-4', 'r34-1', 'r34-2', 'r34-8'], run: async () => {
    const p = await see('#/pick?e=banjia&m=2027-01', { act: tap(/^(?:开通会员|免费试)/), tag: '开通层' });
    const i = p.lines.findIndex((l) => /先免费试/.test(l));
    const t = p.lines.slice(Math.max(0, i - 3)).join('\n').replace(/[\u2060\u200b]/g, ''); // 不拆行的隐形字符不算字
    return ([['自动续费', /自动续(费|订)/], ['几月几日起扣款', /12月29日|\d+月\d+日(起)?.{0,6}扣/], ['在哪里取消', /(在|到|去).{0,30}取消/], ['退款怎么办（一句话）', /退款.{0,4}(：|，|可|在|\d)|\d+ 天内.{0,45}退/]] as const).filter(([, re]) => !re.test(t)).map(([n]) => ({ at: '开通会员那一层', a: ['缺', n], b: ['现有', cut(p.lines[i] ?? '没有「先免费试」')] } as Hit));
  } },
  { id: '冲你的原因要会员', say: '今日页说「冲你」，原因却写「会员可看」；推算里同一句免费', group: 'T', samples: ['r09-4', 'r39-3'], run: async ({ days }) => {
    const out: Hit[] = [];
    for (const d of days) {
      const p = await todayPage(d, '只填生日', false);
      const l = line(p, /冲你.*(会员|开通)|为什么？会员/);
      if (l) out.push({ at: at(d, '今日', '只填生日'), a: ['今日页', cut(l)], b: ['本命与流年', '免费写着和哪个生肖相冲'] });
    }
    return out;
  } },
];

// ───── 场景 ─────
export type DayScene = { d: string; ev: EventId; jia: Who; member: boolean };
/** 抽样：每个事项取两天，三种「我家」、免费会员轮着来；全套：天 × 事 × 我家 × 免费会员。 */
export function dayScenes(days: string[], full: boolean): DayScene[] {
  if (full) return days.flatMap((d) => EVENTS.flatMap(([ev]) => JW.flatMap((jia) => [true, false].map((member) => ({ d, ev, jia: jia!, member })))));
  return EVENTS.flatMap(([ev], k) => (k % 2 ? [0] : [0, 1]).map((n) => ({ d: days[(k * 2 + n * 5) % days.length], ev, jia: JW[(k + n) % 3]!, member: (k + n) % 2 === 0 })));
}
export const riqiPage = (d: string) => see('#/tuisuan/riqi', { member: true, tag: d, act: async (c) => { await fill([d], /^看结果/)(c); for (let i = 0; i < 3000 && !/本古书的说法已列出/.test(c.textContent ?? ''); i++) await tick(10); } });
export const zuoxiangPage = (label: string, d: string, jia: Who = '一家人') => see('#/tuisuan/zuoxiang', { jia, member: true, tag: `${label}${d}`, act: async (c) => {
  let s: HTMLSelectElement | undefined;
  for (let i = 0; i < 3000 && !s; i++) { await tick(10); s = [...c.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.text.startsWith(label))); }
  fireEvent.change(s!, { target: { value: [...s!.options].find((o) => o.text.startsWith(label))!.value } });
  await fill([d], /^看结果/)(c);
  for (let i = 0; i < 6000 && !/月可选的日子|没有更好/.test(c.textContent ?? ''); i++) await tick(10);
} });
export function proPage(type: 'marriage' | 'ruzhai', from: string, pick?: string) {
  store({});
  localStorage.removeItem('huangli.pro.v1');
  const c = { ...newCommission(type, from), id: `t-${type}-${from}`, office: '甲堂', master: '甲', ...(type === 'marriage' ? { couple: { bride: '寅', groom: '子' } } : { zhuBirth: '1996-08-14', nvBirth: '1998-03-25', shan: { shan: '子' }, ...(pick ? { choices: { banjia: { date: pick } } } : {}) }) };
  saveCommission(c as never);
  const raw = localStorage.getItem('huangli.pro.v1')!;
  return see(`#/pro?c=${c.id}`, { member: true, ls: { 'huangli.pro.v1': raw }, tag: `${type}${from}${pick ?? ''}` });
}
const typeDream = (q: string) => async (c: HTMLElement) => { let t: Element | null = null; for (let i = 0; i < 3000 && !t; i++) { await tick(10); t = c.querySelector('main textarea'); } fireEvent.change(t!, { target: { value: q } }); await tick(20); await tap(/^解梦$/)(c); for (let i = 0; i < 3000 && !/解梦结果已列出|没对上/.test(c.textContent ?? ''); i++) await tick(10); };
export const dreamPage = (q: string) => see('#/tuisuan/jiemeng', { member: true, tag: q, act: typeDream(q) });
const dreamCopy = async (q: string) => copyOf('#/tuisuan/jiemeng', { member: true, ls: { 'x.q': q }, act: typeDream(q) });
export const namePage = (xing: string, ming: string) => see('#/tuisuan/qiming', { member: true, tag: xing + ming, act: async (c) => {
  let xs: HTMLInputElement[] = [];
  for (let i = 0; i < 3000 && xs.length < 2; i++) { await tick(10); xs = [...c.querySelectorAll<HTMLInputElement>('main form input:not([type]), main form input[type=text]')]; }
  fireEvent.change(xs[0], { target: { value: xing } }); fireEvent.change(xs[1], { target: { value: ming } });
  await tick(20); await tap(/^看结果/)(c);
} });
export { uniq };
