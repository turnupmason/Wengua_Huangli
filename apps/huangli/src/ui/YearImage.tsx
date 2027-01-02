/** 全年一览（r33-30-3）：每个月等级最高里最早的一天，和本页同一份预告：填了「我家」的按我家算（图上写明，不和本页打架），没填的和按事页那张表一样；存成一张长图。点了才取。 */
import { useEffect, useRef, useState } from 'react';
import type { EventId, Zhu } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { mdOf, weekOf } from '../domain/familyDays';
import { fetchTeaser } from '../services/api';
import { shareCard } from './dianji/toolShare';
import { land } from './stay';
import { tidy } from './tidy';

/** 十月起看明年，同按事页。 */
export const yearOfTable = (today: string) => Number(today.slice(0, 4)) + (today.slice(5, 7) >= '10' ? 1 : 0);
export async function yearRows(event: EventId, today: string, zhu?: Zhu): Promise<{ line: string; good: boolean }[]> {
  const y = yearOfTable(today), now = today.slice(0, 7);
  const ms = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).filter((m) => m >= now);
  const got = await Promise.all(ms.map((m) => fetchTeaser(m, event, today /* 和按事页翻月一样从今天问起；从那个月一号问，太远的不答（r33d-1） */, undefined, zhu, false, undefined, 'month')));
  return got.map((t, i) => {
    const b = t.lead ?? t.best /* 同样好的取最早，和按事页那张表、头一行同一天 */, tag = b && [b.late, b.sj?.replace(/（.*?）/g, '')].filter(Boolean).join('，');
    return { good: t.top > 0, line: b ? `${mdOf(b.date)}（${weekOf(b.date)}）${b.tier}${tag ? `，${tag}` : ''}` : `${Number(ms[i].slice(5))}月没有` };
  });
}

export function YearImage({ event, name, today, zhu, auto = false }: { event: EventId; name: string; today: string; zhu?: Zhu; /** 从按事页「存成长图」点进来的，停在这里 */ auto?: boolean }) {
  const [say, setSay] = useState(''), box = useRef<HTMLElement>(null), y = yearOfTable(today);
  const go = async () => {
    setSay('正在排全年的日子…');
    try {
      const rows = await yearRows(event, today, zhu);
      await shareCard({ tool: '全年一览', list: true, big: `${y}年${name}`, sub: `每个月挑一天，等级高的优先${zhu ? `，按我家算` : ''}`, lines: [...(event === 'kaiye' ? ['老店年后开门：初四到初八照习俗开，不用另挑'] : []) /* r33d-2 */, ...rows.map((r) => r.line), ...(rows.some((r) => !r.good) ? ['写「平」的月份没有上吉、次吉，也能照常办'] : [])], file: `${y}年${name}全年一览`, qr: { url: `${shareBase()}#/pick?e=${event}`, caption: '扫码看哪天、几点' } });
      setSay('');
    } catch { setSay(navigator.onLine === false ? '网络断了，连上再点一次。' : '没能排出来，过一会儿再点一次。'); }
  };
  // 从官网「存成一张长图」来的：图直接出来，不叫人再找一颗按钮（2026-12-30 第十七轮盲审 y09）
  const went = useRef(false);
  useEffect(() => { if (!auto || went.current) return; went.current = true; land(() => box.current?.scrollIntoView({ block: 'center' })); void go(); }, [auto]);
  return <section className="pick-mine" ref={box} aria-label="全年一览"><button type="button" className="pick-mine-go" onClick={() => void go()}>{tidy(`${y}年全年一览，存成图片`)}</button><small role="status">{tidy(say || `每个月挑一天，等级高的优先${zhu ? `，按我家算` : ''}，排在一张图上。`)}</small></section>;
}
