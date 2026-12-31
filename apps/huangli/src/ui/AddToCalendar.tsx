import { useEffect, useState, useRef } from 'react';
import { icsCalendar, icsText, type IcsDay } from '../domain/ics';
import { dayOf } from '../domain/familyDays';
import { follow } from '../domain/lang';
import { tidy, tidyUser } from './tidy';
import { calSays, hushDay, thenOf } from '../services/nextAsk';
import { TO_BROWSER, hasNativeBridge, inChat } from '../services/platform';
import { SettingsLink } from './NoNotify';
import { haptic } from '../services/haptic';
import { HUSH, offLock } from '../domain/secret';
import { fixDay, openDates, putAsk, readAsk } from '../services/homeLine';
import { onDesk } from '../services/deviceZone';
import { loadStore } from '../services/jia';
import { withBits } from '../services/calBits';
import { safariWeb } from '../services/stays';
import { comingDates, markCal } from '../services/picked';
import { EVENT_LIST, nowClock, showLabel } from '../domain/almanacShared';

/** iPhone、iPad 上只有 Safari 点日历文件会直接弹出系统「添加到日历」（2026-12-22 模拟器 iPhone 17 实测）；App、桌面图标打开的、别的浏览器和微信里不行，走系统分享。 */
const opensDirect = () => {
  const ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return !ios || (/Version\/[\d.]+.*Safari\//.test(ua) && !(navigator as { standalone?: boolean }).standalone);
};
/** 前一天晚上 8 点已经过了的（晚上才定明天的）。 */
const isLate = (d: IcsDay) => { const now = nowClock(), n = Math.round((Date.parse(d.date) - Date.parse(now.day)) / 864e5); return !d.morning && !d.quiet && !d.every && (n <= 0 || (n === 1 && now.h >= 20)); };
/** 黄历 App：系统自带的新建日程框（ios/App/App/AppleSignIn.swift 的 CalendarPlugin），标题、日期、提醒都填好，点「添加」就行。iOS 17 以前没有，回 null 改走分享。 */
async function addNative(d: IcsDay): Promise<string | null> {
  if (!hasNativeBridge()) return null;
  try {
    const { registerPlugin } = await import('@capacitor/core');
    const ahead = [d.ahead || []].flat();
    const { saved } = await registerPlugin<{ add(o: { title: string; date: string; notes: string; from?: number; to?: number; ahead?: number[] }): Promise<{ saved: boolean }> }>('CalendarAdd').add({ title: d.title, date: d.date, notes: icsText(d), ...(d.at && { from: d.at[0], to: d.at[1] }), ...(ahead.length ? { ahead } : {}) });
    return saved ? isLate(d) ? '已加到日历。' : d.ring ? `已加到日历，会在${d.ring}提醒。` : `已加到日历，${ahead.length ? `提前 ${ahead.join(' 天、')} 天和` : ''}前一晚 8 点会提醒。` : NOT_YET;
  } catch { return null; }
}

/** 系统那张日程框没点「添加」就关了：不出声的话，怕忘的人以为加好了（盲审七 y21m-1）。 */
const NOT_YET = '没加到日历。要加的，再点一下。';
/** 没给日历权限时的一句；后面跟「打开手机设置」（D-0047 交主线 B3）。 */
export const NO_CALENDAR = '手机没允许加日历，现在加不进去。到手机「设置」里找到「问卦•黄历」，打开「日历」再点一次。';
/** 回来的那句是没放成的：没允许的也是，不记成放过了（模拟器 2026-12-25：点了不允许，还写「都加到日历了」）。 */
const calBad = (said: string) => said === NO_CALENDAR || /^没/.test(said);
/** 黄历 App 一次加好几天（做七排期）：苹果分享面板里没有「日历」，直接写进系统日历（CalendarPlugin.addMany，只要写入权限）。不是 App 回 null。 */
async function addMany(days: IcsDay[]): Promise<string | null> {
  if (!hasNativeBridge()) return null;
  try {
    const { registerPlugin } = await import('@capacitor/core');
    await registerPlugin<{ addMany(o: { days: { title: string; date: string; notes: string }[] }): Promise<void> }>('CalendarAdd').addMany({ days: days.map((d) => ({ title: d.title, date: d.date, notes: icsText(d) })) });
    return `${days.length} 个日子都加到日历了，每个都在前一晚 8 点提醒。`;
  } catch (e) {
    return (e as { code?: string } | null)?.code === 'denied' ? NO_CALENDAR : '没能加到日历，请再试一次。';
  }
}

/**
 * 把日历文件交给手机（第十轮 F2-1）。返回要告诉用户的一句话。
 */
export async function deliverIcs(days: IcsDay[], name0: string): Promise<string> {
  try {
    const say = (d: IcsDay): IcsDay => ({ ...d, title: follow(d.title), hours: d.hours && follow(d.hours), note: d.note && follow(d.note) });
    const hid = days.map((d) => (d.every ? d : hushDay(d, pickOf(d.url).ev?.id)));
    const list = await Promise.all(hid.map(async (d) => ({ ...backBy(await withBits(say(d))), ...(isLate(d) ? { late: true as const } : {}) })));
    const native = list.length === 1 ? await addNative(list[0]) : await addMany(list);
    if (native !== null) { if (native !== NOT_YET) haptic(calBad(native) ? 'bad' : 'ok'); return native; }
    // 标题写着「你记下的事」的，下载的文件、那句回话也不写真名（r24h-5：「文件」App 里、下载提示上旁人看得见「辞职.ics」）
    const name = offLock(name0) || hid.some((d, i) => d.title === HUSH && (hid.length < 2 || name0.includes(bare(days[i])))) ? HUSH : name0;
    const file = new File([icsCalendar(list.flatMap((d) => (d.then ? [d, say(d.then)] : [d])))], `${follow(name)}.ics`, { type: 'text/calendar' });
    const one = list.length === 1 ? list[0] : undefined, n = [one?.ahead || []].flat(), some = list.some((d) => d.morning), all = list.every((d) => d.morning);
    const at = one?.ring && !one.late ? one.ring : list[0]?.every && list.length > 1 && list.every((d) => d.date.endsWith('-01')) ? '每月 1 号晚上 8 点' : one?.weekly ? '每周那天到点' : one?.every ? '那天到点' /* 给家里打电话那条（32h） */ : list[0]?.every ? `每天${list[0].every} 8 点` /* L06g-1 */ : !one && list.every((d) => d.quiet && d.ahead) ? '每周四晚上 8 点' /* 周末约人那几条（05d-3） */ : !one && some && !all ? '前一晚 8 点或者当天上午 10 点' : !one && !some && list.every((d) => d.ahead) ? `每个日子提前${new Set(list.map((d) => String(d.ahead))).size === 1 ? ` ${[list[0].ahead!].flat().join(' 天、')} 天上午 10 点` : '几天'}和前一晚 8 点` /* r36f-6、N16i-5 */ : one?.late ? (one.at ? '当天提前 2 小时' : '当天早上 8 点') : `${one?.monthly ? '每月' : ''}${n.length ? `提前 ${n.join(' 天、')} 天和` : ''}${all ? '当天上午 10 点' /* r06-32-5 */ : `前一晚 8 点${one?.dawn ? '、当天上午 10 点' /* N29d-6 */ : ''}`}${one?.then ? '、第二天上午 10 点' : ''}`;
    const direct = opensDirect();
    if (!direct && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '在弹出的单子里选「日历」；没有的话先「存储到“文件”」，再到「文件」里点开它、点「添加」。会在' + at + '提醒你。';
    }
    if (inChat()) return `没能加到日历：这里打开的网页存不了文件。${TO_BROWSER}，再点一次就好。`; // 原来说「已下载」、还记成放过了，其实什么也没有
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) return `在弹出的页面点「添加到日历」就好，${at}会提醒。`;
    return `已下载「${name}.ics」：点开它就能加到日历，${at}会提醒。`;
  } catch (e) {
    return e instanceof Error && e.name === 'AbortError' ? '' : '没能生成日历文件，请先复制文字记下来。';
  }
}

/** Safari 里存的一周就可能清掉：日历那条自己写明，点进来还看得到（05i-1）。 */
const back = (d: IcsDay) => safariWeb() && /[?&]from=cal/.test(d.url ?? '');
const backBy = (d: IcsDay): IcsDay => (back(d) ? { ...d, note: [d.note?.replace(/。$/, ''), follow('网页里要是没了，点下面这条进来还看得到。')].filter(Boolean).join('。') } : d);
const bare = (d: IcsDay) => d.title.replace(/（.*$/, '');
/** 刚加到日历时说的那句，键「事|日期」：月历下面那颗一放就定下、按钮收起，话接到顶上那张卡里说（H4）。 */
export const calSaid = new Map<string, string>();
/** 一次加几天的按钮；days 可以现算（点了才算）。 */
/** warn：这天不好时，存的时候说一句（第十一轮 r14-4）。says：放进去不止一条的，按之前先写明几条、各是哪天（nextAsk.ts calSays）。 */
export function CalendarButton({ label = '加到日历，前一晚提醒', wait = '正在准备…', name, days, warn = '', says = '', auto = false, once, done }: { /** 放好就收掉这颗，只留那句话（r24k-4） */ once?: boolean; /** 放进去以后 */ done?: () => void;  /** 点「换掉」「再加一次」来的：一出来就放，不用再点一下（r36c-2） */ auto?: boolean; says?: string; label?: string; /** 现算要等的，按钮上写着在做什么（r24i-3） */ wait?: string; name: string; warn?: string; days: () => IcsDay[] | Promise<IcsDay[]> }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false), [put, setPut] = useState(false), [slow, setSlow] = useState(false);
  const did = useRef(0);
  async function add() {
    if (Date.now() - did.current < 1500) return; // 手快点两下：不下两份、不记成「换过一回」
    setBusy(true);
    setMsg('');
    const t = setTimeout(() => setSlow(true), 300); // 一下就好的不闪这一行字
    try {
      const all = await days(), fresh = hasNativeBridge() ? all.filter((d) => !d.mark || !readAsk()[d.mark]) : all;
      clearTimeout(t); setSlow(false);
      const list = fresh.length ? fresh : all; // App 直接写进系统日历，认不出旧的那条：别处放过的不再放（网页的编号一样，再放是换掉）
      const said = await deliverIcs(list, name);
      const ok = !!said && !calBad(said), one = list.length === 1 ? pickOf(list[0].url) : undefined;
      // 不想让旁人看见的，放好了当场说一声（D-0047 第 118 条）
      const mum = ok && list.some((d) => !d.every && offLock(bare(d), pickOf(d.url).ev?.id)) ? '锁屏上不写是什么事。' : '';
      const kept = ok && one ? keepFromUrl(list[0].url, list[0].title.replace(/（.*$/, '')) : '';
      // 一放就定下、换了一屏：那屏顶上要接着说放进去了，也说这天定下了（盲审五 w33m-1、w42m-1）
      if (ok && one?.ev) calSaid.set(`${one.ev.id}|${one.d}`, said + mum + (/^「今日」页也/.test(kept) ? '这天也定下了，「今日」页会倒数。' : ''));
      setMsg((ok ? warn : '') + said + mum + (ok && list.some(back) ? '以后从日历那条点进来，这件事都在。' : '') + kept);
      if (ok) for (const x of list) { const { ev, d } = pickOf(x.url); if (ev) markCal(ev.id, d, x.hours ?? ''); if (x.mark) putAsk(x.mark, nowClock().day); }
      if (ok) { did.current = Date.now(); setPut(true); done?.(); }
    } catch {
      // 批量日期由按需加载的历法模块生成，断网时可能还没进入 deliverIcs 就失败。
      setMsg('暂时无法准备日程，请稍后重试。');
    } finally {
      clearTimeout(t); setSlow(false);
      setBusy(false);
    }
  }
  useEffect(() => { if (auto) void add(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className="add-cal">
      {says && <small>{tidyUser(says)}</small>}
      {!(once && put) && <button type="button" disabled={busy} aria-busy={busy} onClick={add}>{tidy(slow ? wait : onDesk() ? label.replace('手机日历', '日历') : label)}</button>}
      {msg && <small role="status">{tidy(msg)}{msg === NO_CALENDAR && <SettingsLink cal />}</small>}
    </span>
  );
}

/** 日历那条带的链接里是哪件事、哪天。 */
function pickOf(url = '') {
  const q = new URLSearchParams(/#\/pick\?(.*)$/.exec(url)?.[1] ?? '');
  return { ev: EVENT_LIST.find((x) => x.id === q.get('e')), d: q.get('d') ?? '' };
}
/** p37-N2：加到日历的那一天也记成定下的日子（今日页倒数、提醒页都认，提醒页能去掉）；这件事已另定了别的日子的，不替人改。 */
export function keepFromUrl(url = '', name = ''): string {
  const { ev, d } = pickOf(url);
  const e = ev?.id;
  // 年后开工、辞职记在自己那一格：已经有这一天的不另记一份（34h-1：换一天只换掉一份，旧的那天还在倒数）
  if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(d) || d < nowClock().day /* 「成绩出了没有？」那条连的是考完那天，不是又定了一件 */ || comingDates('').some((x) => x.name === name && x.date === d)) return '';
  // 办过的不算；领证和婚礼是两件事
  const at = openDates(nowClock().day).filter((x) => x.event === e && (e !== 'jiaqu' || (x.name === '领证') === (name === '领证'))).map((x) => x.date);
  const next = /^该理发了/.test(name); // 下回剪的，不是把这回换掉
  if (at.includes(d) || (next && at.length)) return '';
  if (at.length) return `「今日」页倒数的还是${at.map((x) => dayOf(x, nowClock().day)).join('、')}，要换就点「换成」。`;
  // 日历里叫「领证」，今日页也叫「领证」（第十一轮 r14-6）
  return fixDay(e, d, next ? undefined /* 定的是「理发」，不叫「该理发了」（r02-S、N16-13） */ : name && name !== showLabel(ev!.label) ? name : undefined) ? '「今日」页也会倒数。' : '';
}
/** 加到日历：标题如「搬家入宅（上吉）」，好时辰、说明、链接写进日程。 */
export function AddToCalendar({ label, warn, set, ...d }: IcsDay & { label?: string; warn?: string; /** 日子已经定死的，备注里不写还有哪天也行 */ set?: boolean }) {
  const name = d.title.replace(/（.*$/, ''), pick = { name, date: d.date, event: pickOf(d.url).ev?.id };
  return <CalendarButton key={d.date} label={label} warn={warn} name={name} says={calSays([pick])} days={async () => { /* 几时响、备注和定日卡那颗一样（L01-T） */ const s = loadStore(), x = pick.event && await import('../services/pickedIcs').then((m) => m.pickedIcs([{ ...pick, hash: '' }], s.sets[s.cur] ?? {})).then((xs) => xs[0]).catch(() => undefined); return [{ ...x, ...d, note: [...new Set([d.note, set ? '' : x?.note])].filter(Boolean).join('。') || undefined, then: thenOf(pick) }]; }} />;
}
