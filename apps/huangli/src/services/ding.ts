/**
 * 定好的日子合成一份（第十轮 y3-N9、z9-N9、p17-N1、p18-N2、p19-13）：选日子「就定这天」、日课单定稿的几件、做七。
 * 提醒页、今日页倒数、通知、小组件都从这里取。只读本机存的，不联网；不引 pro.ts（它带历法库，今日页首屏不该加载）。
 */
import { EVENT_LIST, showLabel } from '../domain/almanacShared';
import { NAMES } from '../domain/zuoqiLabels';
import { readPicked, upcoming } from './picked';

export interface DingDay {
  /** 事项编号；日课单、做七的是「pro:…」「zuoqi:…」 */ id: string;
  /** 不带「搬家入宅」这类括号的短名 */ name: string;
  date: string;
  /** 点开去哪一页 */ hash: string;
  /** 丧事：说法要素净 */ sang?: true;
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const SANG = new Set(['anzang', 'pochou', 'gaizang', 'chuling', 'chengfu', 'rulian', 'chubin', 'shigu', 'libei', 'anling', 'hulingcuo', 'rulingcuo', 'fuzang']);

type Kept = { id?: string; type?: string; home?: boolean; finals?: { items?: { itemId?: string; label?: string; date?: string }[]; zuoqi?: { label: string; date: string }[] }[] };
/** 今天和往后的，近的在前。同一天同一件事只列一次（日课单和「就定这天」都定了的）；别人委托的日课（专业版）不算自家的。 */
export function dingDays(today: string): DingDay[] {
  const picks: DingDay[] = upcoming(readPicked(), today).map(([id, date]) => ({ id, date, name: showLabel(EVENT_LIST.find((e) => e.id === id)!.label), hash: `#/pick?e=${id}&m=${date.slice(0, 7)}&d=${date}`, ...(SANG.has(id) ? { sang: true as const } : {}) }));
  const all = read('huangli.pro.v1');
  const pro = (Array.isArray(all) ? (all as Kept[]) : []).filter((c) => c?.home && c.finals?.length).flatMap((c) => {
    const f = c.finals![c.finals!.length - 1];
    const hash = `#/pro?c=${encodeURIComponent(c.id ?? '')}`;
    return [
      ...(f.items ?? []).map((i) => ({ id: `pro:${c.id}:${i.itemId}`, name: (i.label ?? '').replace(/（.*?）/g, ''), date: i.date ?? '', hash, ...(c.type === 'sangshi' || i.itemId === 'anzang' ? { sang: true as const } : {}), ev: i.itemId })),
      ...(f.zuoqi ?? []).map((z) => ({ id: `zuoqi:${z.label}`, name: z.label, date: z.date, hash: '#/tuisuan/zuoqi', sang: true as const, ev: '' })),
    ];
  });
  // 做七工具里排过的：头七到百日
  const death = read('huangli.zuoqi');
  const seven = typeof death === 'string' && DAY.test(death)
    ? [...NAMES.map((n, i) => [n, (i + 1) * 7] as const), ['百日', 100] as const].map(([name, n]) => ({ id: `zuoqi:${name}`, name, date: new Date(Date.parse(`${death}T00:00:00Z`) + (n - 1) * 864e5).toISOString().slice(0, 10), hash: '#/tuisuan/zuoqi', sang: true as const, ev: '' }))
    : [];
  const seen = new Set<string>();
  return [...pro, ...seven].filter((x) => DAY.test(x.date) && x.date >= today && x.name)
    .filter((x) => !picks.some((p) => p.date === x.date && (p.id === x.ev || p.name === x.name)))
    .map(({ ev: _ev, ...x }): DingDay => x)
    .concat(picks)
    .filter((x) => { const k = `${x.date}|${x.name}`; return !seen.has(k) && !!seen.add(k); })
    .sort((a, b) => a.date.localeCompare(b.date));
}
/** 倒数那一句：「离搬家还有 12 天」；丧事只写哪天，不倒数。 */
export function dingSay(x: DingDay, today: string): string {
  const n = Math.round((Date.parse(x.date) - Date.parse(today)) / 864e5);
  const is = x.id.startsWith('zuoqi:') ? '是' : '';
  if (n <= 1) return `${n ? '明天' : '今天'}${is}${x.name}`;
  return x.sang ? `${x.name}：${Number(x.date.slice(5, 7))}月${Number(x.date.slice(8))}日` : `离${x.name}还有 ${n} 天`;
}
