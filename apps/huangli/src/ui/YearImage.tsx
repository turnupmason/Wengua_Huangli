/** 全年一览（r33-30-3）：每个月最好的一天，和本页同一份预告：填了「我家」的按我家算（图上写明，不和本页打架），没填的和按事页那张表一样；存成一张长图。点了才取。 */
import { useEffect, useRef, useState } from 'react';
import type { EventId, Zhu } from '../domain/almanacShared';
import { shareBase } from '../domain/calendarShare';
import { mdOf, weekOf } from '../domain/familyDays';
import { fetchTeaser } from '../services/api';
import { shareCard } from './dianji/toolShare';
import { yearEnd } from '../domain/nearBest';
import { land } from './stay';
import { tidy } from './tidy';

/** 十月起看明年，同按事页。 */
export const yearOfTable = (today: string) => Number(today.slice(0, 4)) + (today.slice(5, 7) >= '10' ? 1 : 0);
export async function yearRows(event: EventId, today: string, zhu?: Zhu, /** 冲合伙人的那几天，和按事页一样让开（盲审六 x07m-1） */ pals?: (from: string) => string[] | undefined): Promise<{ line: string; good: boolean }[]> {
  const y = yearOfTable(today), now = today.slice(0, 7);
  const ms = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).filter((m) => m >= now);
  const ask = (m: string, skip?: string[]) => fetchTeaser(m, event, today /* 和按事页翻月一样从今天问起；从那个月一号问，太远的不答（r33d-1） */, undefined, zhu, false, undefined, 'month', undefined, undefined, skip);
  // 只有「平」、又正好落在过年那几天的，让给同是「平」的别的日子：按事页也不推大年初一（盲审五 w35m-6）
  const got = await Promise.all(ms.map(async (m) => { const t = await ask(m, pals?.(`${m}-01`)); return t.best?.tier === '平' && yearEnd(event, t.best.date) ? await ask(m, [...(pals?.(`${m}-01`) ?? []), ...Array.from({ length: 31 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`).filter((d) => !Number.isNaN(Date.parse(d)) && yearEnd(event, d))]) : t; }));
  return got.map((t, i) => {
    const b = t.lead ?? t.best /* 同样好的取最早，和按事页那张表、头一行同一天 */, tag = b && [b.late?.replace(/^只有 ?(.+?) ?能用$/, '只宜 $1') /* 「能用」不单掉一行（盲审五 w35m-19） */, b.sj?.replace(/（.*?）/g, '')].filter(Boolean).join('，');
    return { good: t.top > 0, line: b ? `${mdOf(b.date)}（${weekOf(b.date)}）${b.tier}${tag ? `，${tag}` : ''}` : `${Number(ms[i].slice(5))}月没有` };
  });
}

export function YearImage({ event, name, today, zhu, pals, auto = false }: { pals?: (from: string) => string[] | undefined; event: EventId; name: string; today: string; zhu?: Zhu; /** 从按事页「存成长图」点进来的，停在这里 */ auto?: boolean }) {
  const [say, setSay] = useState(''), box = useRef<HTMLElement>(null), y = yearOfTable(today), whose = zhu ? '按我家算' : '还没按家里人的生肖算'; // 单日图也这么写（盲审五 w58f-10）
  useEffect(() => { if (auto) land(() => box.current?.scrollIntoView({ block: 'center' })); }, [auto]);
  const go = async () => {
    setSay('正在排全年的日子…');
    try {
      const rows = await yearRows(event, today, zhu, pals), none = rows.every((r) => /没有$/.test(r.line));
      await shareCard({ tool: '全年一览', list: true, big: `${y}年${name}`, sub: `每个月最好的一天，${whose}${rows.some((r) => !r.good) ? '。写「平」的月份没有上吉、次吉，也能照常办' : ''}`, lines: [...(event === 'kaiye' ? ['老店年后开门：初四到初八照习俗开，不用另挑'] : []) /* r33d-2 */, ...(none ? [`${y}年剩下的几个月都没有合适的日子`] /* 不排一串「2月没有」「3月没有」（盲审六 x05m-12） */ : rows.map((r) => r.line))], file: `${y}年${name}全年一览`, qr: { url: `${shareBase()}#/pick?e=${event}`, caption: '扫码看哪天、几点' } });
      setSay('');
    } catch { setSay(navigator.onLine === false ? '网络断了，连上再点一次。' : '没能排出来，过一会儿再点一次。'); }
  };
  return <section className="pick-mine" ref={box} aria-label="全年一览"><button type="button" className="pick-mine-go" onClick={() => void go()}>{tidy(`${y}年全年一览，存成图片`)}</button><small role="status">{tidy(say || `每个月最好的一天，${whose}，排在一张图上。`)}</small></section>;
}
