/** 定好的日子按现在的「我家」重算：为什么是这个等级、哪几天变了。从 picked.ts 分出来：只记日子、读日子的用不着这一大串说法。 */
import { useEffect, useState } from 'react';
import { nowClock, type EventId } from '../domain/almanacShared';
import { dayReason, softMonth } from '../domain/decisive';
import { dayOf } from '../domain/familyDays';
import { zhiRange } from '../domain/hourSay';
import { springSkip } from '../domain/nearBest';
import { plainXz, xzOwners } from '../domain/plain';
import { say } from '../domain/say';
import { fetchOften, fetchTeaser, fetchWhy } from './api';
import { holidayDefault } from './holidayRegion';
import { gzFor, loadStore, meBirth, readPlace, type Jia, type JiaStore } from './jia';
import type { Couple } from '../domain/almanacShared';
import { pickDefaults } from './pickArgs';
import { EVT, HELD, INFO, badSay, canBad, comingDates, daysTo, folkPick, infos, readPicked, toldAt, useTick, type Coming, type Info } from './picked';

const jiaNow = (): Jia => { const s = loadStore(); return s.sets[s.cur] ?? {}; };
/** 「11–13 点每天都冲属鼠的，」：是哪一段不能用，说出来（r36-C：点「看看原因」没有原因）。 */
const chongHour = (gz?: string, shan = '') => { const z = shan || gz?.[1], i = z ? '子丑寅卯辰巳午未申酉戌亥'.indexOf(z) : -1; return i < 0 ? '' : `${zhiRange('子丑寅卯辰巳午未申酉戌亥'[(i + 6) % 12])}每天都冲${shan ? '房子朝向' : `属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'[i]}的`}，`; };
const softSay = (t: string) => softMonth(say(t)).replace(/。$/, '').replace('这件事一般办的时段里没有能用的时辰', '白天没有能用的时辰');
/** 按孩子看的，理由里写孩子的名字，不写「你」（盲审七 y26f-3：孩子入学写成「你出生年的贵人」）。 */
const ownersOf = (zhu: ReturnType<typeof pickDefaults>['zhu'], kid: { name: string } | undefined, jia: Jia) => xzOwners(kid && zhu && !zhu.who ? { ...zhu, who: [kid.name || '孩子', kid.name || '孩子'] } : zhu, jia.single);
/**
 * 这件事这天为什么是这个等级，一句白话，免费也给（D-0039：坏消息的原因不收费）；没有特别原因给空。jia 不给就用现在这一套「我家」。
 * 取的是 POST /api/almanac/often 带 why 的那一条，和今日页、选日子同一个判定。
 */
export async function whyOf(event: EventId, date: string, jia: Jia = jiaNow()): Promise<string> {
  const { couple, zhu, kid } = pickDefaults(event, jia, nowClock().day, date);
  if (event === 'jiaqu' && !couple) return '';
  const j = await fetchWhy(date, { e: event, couple, zhu });
  return j ? softSay(dayReason(j, { single: jia.single, owners: ownersOf(zhu, kid, jia) })) : '';
}

/** 定好的日子里等级变了的一天。say：「搬家 1月23日：按家里人重算，从上吉变成平。」；why：原因一句（可能为空）；hash 看这天，swap 去换一天。 */
export interface PickChange { event: EventId; date: string; name: string; from: string; to: string; worse: boolean; say: string; why: string; hash: string; swap: string }
const TIER = ['上吉', '次吉', '平', '凶', '大凶'];
/** 这回算出来的等级：日课单里自己定的凶日，定的时候没记等级，照这里的说。 */
const nowTier = new Map<string, string>();
/** 自己挑得动日子的几件，才说「有更早的」。 */
const EARLIER = new Set<EventId>(['jiaqu', 'dinghun', 'banjia', 'kaiye', 'zhuangxiu', 'anchuang', 'qiyue']);
const md = (d: string) => dayOf(d, nowClock().day);
/**
 * 定好的日子（给 list，或自己读）按现在的「我家」重算，哪几天和定的时候不一样（D-0039）。头一次见到的一天只记下等级，不算变。
 * 不替人改日子；看过了点「知道了」用 keepChange 记成新的。
 */
export async function pickChanges(list: Pick<Coming, 'event' | 'date' | 'name'>[] = comingDates(nowClock().day), store: JiaStore = loadStore()): Promise<PickChange[]> {
  const today = nowClock().day;
  const out: PickChange[] = [];
  const seen: Record<string, Info> = {};
  await Promise.all(list.map(async ({ event, date, name }) => {
    if (!event || date < today) return;
    const told = toldAt(event, date), info = infos()[`${event}|${date}`], was = told ? { ...info, t: told.tier } : info;
    // 给爸妈家定的日子，切回「我家」看时仍按爸妈家对
    const jia = store.sets.find((x) => was?.j && x.name === was.j) ?? store.sets[store.cur] ?? {}, alone = jia.single && !jia.kids?.length;
    const { couple: couple0, zhu, kid } = pickDefaults(event, jia, today, date);
    // 定的时候是哪两位新人就按哪两位对：后来替别人看婚期换了生肖，不拿那一对来重算（盲审五 w28m-6）；只是补上另一位的，照新的算
    const pair = event === 'jiaqu' && !jia.engaged && was?.s ? (JSON.parse(was.s) as [Couple | null])[0] : null;
    const couple = pair && couple0 && ((pair.groom && pair.groom !== couple0.groom) || (pair.bride && pair.bride !== couple0.bride)) ? pair : couple0;
    if (event === 'jiaqu' && !couple) return; // 没选新人生肖的没有等级
    // 照对方链接定下、这台手机上又没有两人（家里人）生日的：等级就是他那边那一等，不拿粗看的去比
    if (told && !(couple ? couple.brideGz && couple.groomGz : zhu?.gz || zhu?.nv)) return;
    const to = (await fetchOften(date, 1, [{ e: event, couple, zhu }])).days[0]?.tiers[0]?.tier;
    if (!to) return;
    nowTier.set(`${event}|${date}`, to);
    const s = JSON.stringify([couple, zhu?.gz, zhu?.nv, zhu?.shan, zhu?.wang, zhu?.fen]);
    const bare = !couple && !zhu?.gz && !zhu?.nv, wiped = '生日删掉以后，改按通用的看'; // 刚删了生日，不说「按出生年算」（盲审三 t25f-1、盲审五 w22m-5）
    // 填了生日以后，前面冒出一样好、更好的一天，照实告诉他（p13-L1：定了 5月24日，存完生日 3月4日也行，没人说）
    if (was?.t && was.s && was.s !== s && !(was.v && was.v < today) && EARLIER.has(event) && daysTo(date, today) > 30) {
      const y = (await fetchTeaser(today.slice(0, 7), event, today, couple, zhu, false, undefined, 'year', /领证|过户|上牌/.test(name) ? holidayDefault() || 'x' : undefined /* 春节放假的上班日也不算（p13c-1） */, undefined, springSkip('', today, 184)).catch(() => null))?.year, near = y?.lead ?? y?.near; // 和翻到那个月时卡上头一行同一天（r12d-2）
      if (near && daysTo(date, near.date) > 30 /* 早一个月以上才值得说；同一个月里的，点「换一天」就荐 */ && TIER.indexOf(near.tier) <= TIER.indexOf(to)) return void out.push({ event, date, name, from: was.t, to, worse: false, why: '', say: `${TIER.indexOf(to) > TIER.indexOf(was.t) ? `${name} ${md(date)}${bare ? `：${wiped}，` : ''}从${was.t}变成${to}，照用也行。` : '' /* 降了先说降了（r12-2） */}${bare ? '' : `按${alone ? '你的' : '家里人的'}出生年算，`}${md(near.date)}${near.tier === to ? '也' : ''}是${near.tier}，比定的${md(date)}早 ${daysTo(date, near.date)} 天。不想换的，照原来的办。`, hash: `#/pick?e=${event}&m=${near.date.slice(0, 7)}&d=${near.date}&look=1`, swap: '' });
    }
    if (!was?.t || was.t === to || HELD.has(event) || folkPick({ event, date, name }) /* 复查前一晚不弹「从平变成大凶，换一天」：同一屏正说听医院的、照常去 */) return void (seen[`${event}|${date}`] = { t: to, s, ...(jia.name ? { j: jia.name } : {}) });
    const worse = TIER.indexOf(to) > TIER.indexOf(was.t);
    // 只补了大门朝向才变的，不说「按你的生日重算」（盲审二 s20f-M1）
    const old = was.s && was.s !== s ? (JSON.parse(was.s) as (string | null)[]) : undefined;
    let door = !!old && !!zhu?.shan && old[3] !== zhu.shan, born = !!old && !(door && JSON.stringify(old.map((x, i) => (i === 3 ? zhu!.shan : x))) === s);
    // 丧事按坟的方向、过世的人看：刚填的、去掉的是哪样照说（盲审四 v11m-3：填了坟的方向，写成「生日删掉以后」）
    const graveCh = old ? ([[4, zhu?.wang, '过世的人的生日'], [5, zhu?.fen, '坟的方向']] as const).filter(([i, v]) => (old[i] ?? '') !== (v ?? '')) : [], filled = graveCh.filter(([, v]) => v);
    const graveSay = (filled.length ? filled : graveCh).map(([, , w]) => w).join('和');
    if (!worse && was.v && was.v < today) return void (seen[`${event}|${date}`] = { t: to, s, v: undefined });
    // 先后补了朝向和生日：各单独换上算一回，真让它变的才写（盲审三 t20m-B1：朝向变的，说成生日）
    if (door && born) {
      const [a, b] = await fetchOften(date, 1, [{ e: event, couple, zhu: { ...zhu, gz: old![1] ?? undefined, nv: old![2] ?? undefined } }, { e: event, couple, zhu: { ...zhu, shan: old![3] ?? undefined } }]).then((r) => r.days[0]!.tiers.map((x) => !!x && x.tier !== was.t), () => [true, true]);
      if (a !== b) [door, born] = [a, b];
    }
    // 先说是不是和家里人不合；取不到原因（断网）照样说变了
    const why = await fetchWhy(date, { e: event, couple, zhu }).then((j) => {
      const xz = j?.zonghe?.xz;
      const x = worse ? xz?.veto[0] ?? xz?.minor[0] : xz?.good[0];
      const owners = ownersOf(zhu, kid, jia);
      return !x && worse && j?.zonghe?.why.some((w) => w.includes('没有能用的时辰')) && was.s !== s ? graveSay ? `避开和${graveSay}不合的时辰以后，白天没有能用的了` : `${door ? chongHour(undefined, zhu!.shan) : ''}${born && alone ? chongHour(gzFor(jia, meBirth(jia))) : ''}避开和${[door && '房子朝向', born && (alone ? '你' : '家里人')].filter(Boolean).join('、')}不合的时辰以后，白天没有能用的了` : x ? ((t) => (event === 'jiaqu' && /女方|男方/.test(x) && !/新[娘郎]|你|妻|丈夫/.test(t) ? `按${/女方/.test(x) ? '新娘' : '新郎'}的出生年推，${t}` /* 问的就是谁的生日（r12-N3） */ : t))(softSay(plainXz(x, jia.single, xz!.cls === '葬事', owners))) : worse && j ? softSay(dayReason(j, { single: jia.single, owners })) : '';
    }).catch(() => '');
    out.push({ event, date, name, from: was.t, to, worse, why, say: `${name} ${md(date)}：${was.s === s ? '重新算过' : graveSay ? `${filled.length ? '填了' : '去掉'}${graveSay}以后` : born && !door && bare ? wiped : `按${[door && '大门朝向', born && (alone ? '你的生日' : '家里人')].filter(Boolean).join('和')}重算`}，从${was.t}变成${to}。`, hash: `#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}&why=1`, swap: `#/pick?e=${event}&m=${date.slice(0, 7)}&huan=${date}` });
  }));
  if (Object.keys(seen).length) {
    const all = infos();
    const picked = readPicked();
    for (const [k, v] of Object.entries(seen)) { const [e, d] = k.split('|'); if (picked[e as EventId]?.includes(d)) all[k] = { ...all[k], ...v }; }
    try { localStorage.setItem(INFO, JSON.stringify(all)); } catch { /* 存不了：下次再记 */ }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
/** 定好的日子按现在的「我家」是凶、大凶的（N32-2）：提醒不说「顺顺利利」；ask：刚变成的、还没点「知道了」，提醒里问一句换不换，swap 去换。 */
export async function badPicks(list: Pick<Coming, 'event' | 'date' | 'name'>[]): Promise<Map<string, { ask?: string }>> {
  const out = new Map<string, { ask?: string }>();
  const own = list.filter((x) => x.event && !HELD.has(x.event) && !x.name.includes('领证') && !folkPick(x));
  for (const x of await pickChanges(own).catch((): PickChange[] => [])) if (x.worse && /凶/.test(x.to)) out.set(`${x.event}|${x.date}`, { ask: x.swap });
  const all = infos();
  for (const x of own) { const k = `${x.event}|${x.date}`; if (!out.has(k) && /凶/.test(all[k]?.t ?? '')) out.set(k, {}); }
  return out;
}
/** 定好的日子里现在算凶的，各说一句（「事项|日期」→ 那一句）。首页、我的、提醒、这一周、一年、手机日历、古书论日都从这里取。 */
export async function badLines(list: Coming[] = comingDates(nowClock().day)): Promise<Map<string, string>> {
  const xs = list.filter(canBad);
  return xs.length ? linesOf(xs, await pickChanges(xs).catch((): PickChange[] => [])) : new Map();
}
/** 这几天里现在算凶的（「事项|日期」）：出远门不说「这天算凶」，格子也不涂绿（盲审七 y10f-7：上面红框说变凶，下面还是绿的）。 */
export async function redKeys(keys: string[]): Promise<string[]> {
  await pickChanges().catch(() => []);
  const folk = new Set(comingDates(nowClock().day).filter(folkPick).map((x) => `${x.event}|${x.date}`));
  return keys.filter((k) => !HELD.has(k.split('|')[0] as EventId) && !folk.has(k) && /凶/.test(nowTier.get(k) ?? infos()[k]?.t ?? ''));
}
/** 没重算过的，照定的时候记下的等级。 */
function linesOf(xs: Coming[], cs: PickChange[]): Map<string, string> {
  const out = new Map<string, string>(), all = infos();
  for (const x of xs) { const t = cs.find((c) => c.event === x.event && c.date === x.date)?.to ?? all[`${x.event}|${x.date}`]?.t ?? nowTier.get(`${x.event}|${x.date}`); if (t?.includes('凶')) out.set(`${x.event}|${x.date}`, badSay(t)); }
  return out;
}
/** 页面用的同一份。 */
export function useBadPicks(): Map<string, string> {
  const [m, set] = useState(() => linesOf(comingDates(nowClock().day).filter(canBad), [])); // 先照定的时候记下的写，重算完才不多出一行把下面推开
  const n = useTick(EVT, 'huangli:jia');
  useEffect(() => {
    let live = true;
    void badLines().then((v) => { if (live) set(v); });
    return () => { live = false; };
  }, [n]);
  return m;
}
/** 变好的那句摆出来过，记一下哪天；不叫页面重算，当天照留着。 */
export function sawChange({ event, date }: PickChange) {
  const all = infos(), k = `${event}|${date}`;
  if (all[k] && !all[k].v) try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...all[k], v: nowClock().day } })); } catch { /* 记不下，下次再说一回 */ }
}
/** 「知道了」：以后拿现在的等级对，这一条不再提。 */
export function keepChange({ event, date }: PickChange) {
  const all = infos();
  const k = `${event}|${date}`;
  const { n, at, j, c, h, o, g } = all[k] ?? {}; // h 是日历里那条写的钟点：没换掉以前一直要说（r36c-1）
  try { localStorage.setItem(INFO, JSON.stringify({ ...all, [k]: { ...(n ? { n } : {}), ...(at !== undefined ? { at } : {}), ...(j ? { j } : {}), ...(c ? { c } : {}), ...(h !== undefined ? { h } : {}), ...(o ? { o } : {}), ...(g ? { g } : {}) } })); } catch { return; }
  window.dispatchEvent(new Event(EVT));
}
/** 上回算好的，资料没变就先摆上：不等重算完才冒出来，把下面顶下去一百多像素。 */
const SHOWN = 'huangli.change.v1';
const shownKey = () => JSON.stringify([nowClock().day, readPicked(), loadStore(), readPlace(), infos()], (k, v) => (k === 'v' ? undefined : v));
const shown = (): PickChange[] => { try { const [k, xs] = JSON.parse(localStorage.getItem(SHOWN) ?? '[]'); return k === shownKey() && Array.isArray(xs) ? xs : []; } catch { return []; } };
/** 页面用：定了日子、改了「我家」、换了时区都自己重算。 */
export function usePickChanges(): PickChange[] {
  const [xs, set] = useState(shown);
  const n = useTick(EVT, 'huangli:jia');
  useEffect(() => {
    let live = true;
    pickChanges().then((v) => {
      try { if (v.length) localStorage.setItem(SHOWN, JSON.stringify([shownKey(), v])); else localStorage.removeItem(SHOWN); } catch { /* 存不下，下回照旧等 */ }
      if (live) set(v);
    }, () => {});
    return () => { live = false; };
  }, [n]);
  return xs;
}
