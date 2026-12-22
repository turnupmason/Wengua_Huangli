/**
 * 手机提醒与桌面小组件（D-0038 第四节）：只在 iPhone App 里动。全部在本机排好，不经服务器；小组件的数据写进 App 与小组件共用的本机文件（ios/App/App/WidgetData.swift）。
 */
import { useEffect, useState } from 'react';
import { registerPlugin } from '@capacitor/core';
import { chosenZone, nowClock, ymd } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { follow } from '../domain/fanti';
import { notices, type RemindSet } from '../domain/remind';
import { myDigest } from './digest';
import { elderName, chongFamily, jiaNames, kidDays, leadBirth, loadStore, wifeLead, type Jia } from './jia';
import { hasNativeBridge } from './platform';
import { comingDates } from './picked';

const KEY = 'huangli.remind.v1';
const EVT = 'huangli:remind';

export function readRemind(): RemindSet {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as RemindSet;
    return {
      ...(/^([01]\d|2[0-3]):[0-5]\d$/.test(x.daily ?? '') ? { daily: x.daily } : {}),
      ...(x.picked === true ? { picked: true } : {}), ...(x.moon === true ? { moon: true } : {}), ...(x.birth === true ? { birth: true } : {}), ...(x.kid === true ? { kid: true } : {}), ...(x.fest === true ? { fest: true } : {}),
      ...(Array.isArray(x.gods) && x.gods.length ? { gods: x.gods.filter((g) => typeof g === 'string').slice(0, 20) } : {}),
    };
  } catch { return {}; }
}
export function saveRemind(r: RemindSet) {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* 存不了：这次打开里有效 */ }
  window.dispatchEvent(new Event(EVT));
}
export function useRemind(): RemindSet {
  const [r, set] = useState(readRemind);
  useEffect(() => { const on = () => set(readRemind()); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  return r;
}

/** 家里填了生日的人：[称呼, 公历生日]；自己那位写「你」；长辈只填农历月日，写成「农历5-20」（第十一轮 r37-1）。 */
export function familyBirths(j: Jia): [string, string][] {
  const [a, b] = jiaNames(j);
  return [[a, j.birth ?? ''], ...(j.single ? [] : [[b, j.nvBirth ?? '']]), ...(j.kids ?? []).map((k) => [k.name || '宝宝', k.birth]), ...(j.elders ?? []).map((e) => [elderName(e, j.elders!), e.lunar && `农历${e.lunar}`])].filter(([, d]) => !!d) as [string, string][];
}
const jiaNow = () => { const s = loadStore(); return s.sets[s.cur] ?? {}; };
/** 这天冲主事的人时，怎么称呼。 */
export function clashOf(j: Jia, today: string) {
  if (!leadBirth(j)) return () => '';
  const lead = jiaNames(j)[wifeLead(j) || (!j.birth && !j.single) ? 1 : 0];
  return (d: DigestDay) => (chongFamily(j, d.c, today, d.g).some((x) => x.name === lead) ? lead : '');
}

export async function planned(r: RemindSet, days: DigestDay[]) {
  const today = ymd(new Date());
  const j = jiaNow();
  // 历法库按需加载：家里的日子、下一件、神诞
  const [m, { shenDays }] = await Promise.all([import('./homePlan'), import('../domain/lunarNext')]);
  const now = new Date();
  const at = `${today}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return notices(r, at, { days, picked: r.picked ? await m.pickedPlan(today) : [], kids: kidDays(j, today), home: r.birth ? m.homeDays(m.familyAll(today, j), today) : [], gods: r.gods?.length ? shenDays(r.gods, today) : [], more: m.moreNotices(r, today, days), clash: clashOf(j, today) });
}

const WidgetData = registerPlugin<{ set(o: { json: string }): Promise<void> }>('WidgetData');
/** 小组件显示的全部文字都从这里给（简繁已转好）；倒数的天数由小组件按当天日期算。 */
export function widgetJson(days: DigestDay[], today: string): string {
  const f = follow;
  return JSON.stringify({
    tz: chosenZone() ?? '',
    days: days.map((x) => ({ d: x.d, w: x.w, l: f(x.l), n: f(x.n ?? ''), t: f(x.t), yi: (x.yi.length || !x.p.q ? x.yi : [x.p.s]) /* 第十一轮：没有大事可办的，宜那行写书里当天宜的小事 */.map(f), ji: x.ji.map(f), h: x.h ?? '' })),
    picks: comingDates(today).slice(0, 5).map((p) => ({ d: p.date, name: f(p.name) })),
    say: { yi: '宜', ji: '忌', hour: f('平常办事') /* 第十轮复测 p30-N3：搬家、开业另有钟点，不能让人照它约搬家 */, left: '' /* 事在前：「搬家还有 12 天」，同 domain/countdown.ts（D-0039） */, more: f('还有'), day: '天', today: '今天', tomorrow: '明天', none: f('没有特别宜办的'), rest: f('上班出门照常'), stale: f('打开问卦•黄历，更新往后的日子') },
  });
}

/** 已允许、没允许、还没问过。 */
export async function permission(ask = false): Promise<'granted' | 'denied' | 'prompt'> {
  const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
  let p = (await LN.checkPermissions()).display;
  if (ask && p.startsWith('prompt')) p = (await LN.requestPermissions()).display;
  return p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'prompt';
}

let running: Promise<void> = Promise.resolve();
/** 重排全部提醒、刷新小组件。一次一趟，后来的排在后面。 */
export function syncRemind(): Promise<void> {
  if (!hasNativeBridge()) return Promise.resolve();
  return (running = running.then(run, run));
}
async function run() {
  const r = readRemind();
  let days: DigestDay[] = [];
  try { days = await myDigest(); } catch { /* 断网：每天一句这次不动，定好的日子照排 */ }
  if (days.length) await WidgetData.set({ json: widgetJson(days, nowClock().day) }).catch(() => {});
  const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
  if (!days.length && r.daily) return; // 断网时别把已排好的每天一句清掉
  const old = (await LN.getPending()).notifications;
  if (old.length) await LN.cancel({ notifications: old.map(({ id }) => ({ id })) });
  if (!Object.keys(r).length || (await permission()) !== 'granted') return;
  const list = await planned(r, days);
  if (list.length) await LN.schedule({ notifications: list.map((n, i) => ({ id: i + 1, title: follow(n.title), body: follow(n.body), schedule: { at: new Date(n.at), allowWhileIdle: true }, extra: { hash: n.hash } })) });
}

/** App 启动时挂一次：回到前台、改了提醒、定了日子、改了我家，都重排。 */
export function startRemind() {
  if (!hasNativeBridge()) return;
  let t = 0;
  const soon = () => { window.clearTimeout(t); t = window.setTimeout(() => void syncRemind().catch(() => {}), 1200); };
  for (const e of [EVT, 'huangli:picked', 'huangli:jia', 'huangli:lang', 'huangli:family', 'huangli:after']) window.addEventListener(e, soon);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });
  void import('@capacitor/local-notifications').then(({ LocalNotifications: LN }) => LN.addListener('localNotificationActionPerformed', (a) => {
    const hash: unknown = a.notification.extra?.hash;
    if (typeof hash === 'string' && hash.startsWith('#/')) location.hash = hash;
  }));
  soon();
}
