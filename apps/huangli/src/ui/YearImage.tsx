/** 全年一览（r33-30-3）：每个月最好的一天，怎么问由本页给（PickView askMonth），新人、我家、让开的几天都和翻到那个月时一样，按谁算的写在图上；存成一张长图。点了才取。 */
import { useEffect, useRef, useState } from 'react';
import type { EventId } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { mdOf, weekOf } from '../domain/familyDays';
import { publishedHoliday } from '../domain/holidayTables';
import type { Teaser } from '../services/api';
import { holidayDefault } from '../services/holidayRegion';
import { shareCard } from './dianji/toolShare';
import { land } from './stay';
import { tidy } from './tidy';

/** 十月起看明年，同按事页。 */
export const yearOfTable = (today: string) => Number(today.slice(0, 4)) + (today.slice(5, 7) >= '10' ? 1 : 0);
export async function yearRows(today: string, ask: (month: string) => Promise<Teaser>, /** 从哪天起能办：装修完、预产期这类，早的月份不列 */ from = today): Promise<{ line: string; good: boolean }[]> {
  const y = yearOfTable(today), now = from.slice(0, 7);
  const ms = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).filter((m) => m >= now);
  const got = await Promise.all(ms.map(ask));
  return got.map((t, i) => {
    const off = (d: string) => ((h) => (h && !h.work ? h.name.replace(/(假期)?$/, '放假') : ''))(publishedHoliday(d, holidayDefault() || 'cn')); // 发到群里要被问：国庆、劳动节那天放假（盲审七 y57f-14）
    const b = t.lead ?? t.best /* 同样好的取最早，和按事页那张表、头一行同一天 */, tag = b && [b.late?.replace(/^只有 ?(.+?) ?能用$/, '只宜 $1') /* 「能用」不单掉一行（盲审五 w35m-19） */, b.sj?.replace(/（.*?）/g, '').replace(/^农历七月$/, '农历七月，有人忌').replace(/^元宵$/, ''), off(b.date)].filter(Boolean).join('，');
    return { good: t.top > 0, line: b ? `${mdOf(b.date)}（${weekOf(b.date)}）${b.tier}${tag ? `，${tag}` : ''}` : `${Number(ms[i].slice(5))}月没有` };
  });
}

export function YearImage({ event, name, today, from, ask, whose, q = '', auto = false }: { from?: string; /** 二维码里带的新人生肖，扫开和图上同一个算法 */ q?: string; ask: (month: string) => Promise<Teaser>; /** 按谁算的：「已按新郎属猴、新娘属虎算」 */ whose: string; event: EventId; name: string; today: string; /** 从按事页「存成长图」点进来的，停在这里 */ auto?: boolean }) {
  const [say, setSay] = useState(''), box = useRef<HTMLElement>(null), y = yearOfTable(today);
  useEffect(() => { if (auto) land(() => box.current?.scrollIntoView({ block: 'center' })); }, [auto]);
  const go = async () => {
    setSay('正在排全年的日子…');
    try {
      const rows = await yearRows(today, ask, from), none = rows.every((r) => /没有$/.test(r.line));
      await shareCard({ tool: '全年一览', list: true, big: `${y}年${name}`, sub: `每个月最好的一天，${whose.replace(/。$/, '')}${rows.some((r) => /）平/.test(r.line)) ? '。写「平」的月份没有上吉、次吉，也能照常办。' : ''}`, lines: [...(event === 'kaiye' ? ['老店年后开门：初四到初八照习俗开，不用另挑'] : []) /* r33d-2 */, ...(none ? [`${y}年剩下的几个月都没有合适的日子`] /* 不排一串「2月没有」「3月没有」（盲审六 x05m-12） */ : rows.map((r) => r.line))], file: `${y}年${name}全年一览`, qr: { url: `${shareBase()}#/pick?e=${event}${q}`, caption: '扫码看哪天、几点' } });
      setSay('');
    } catch { setSay(navigator.onLine === false ? '网络断了，连上再点一次。' : '没能排出来，过一会儿再点一次。'); }
  };
  return <section className="pick-mine" ref={box} aria-label="全年一览"><button type="button" className="pick-mine-go" onClick={() => void go()}>{tidy(`${y}年全年一览，存成图片`)}</button><small role="status">{tidy(say || `每个月最好的一天排成一张图（${whose}）。`)}</small></section>;
}
