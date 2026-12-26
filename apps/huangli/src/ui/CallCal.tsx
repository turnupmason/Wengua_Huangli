/** 给家里打电话那一条放进手机日历：首页、我的、过年安排放的是同一条，哪儿放过，别处都写已放进（32i-4、32i-7）。 */
import { useState } from 'react';
import type { Call } from '../domain/callHome';
import { readAsk } from '../services/homeLine';
import { callIcs } from '../services/homePlan';
import { hasNativeBridge } from '../services/platform';
import { readRemind } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { tidy } from './tidy';

/** 这一通已经设过到点说一声的（App 里开着，网页放进过手机日历），别处不再问（r17j-5）。 */
export const callSet = (x: Call) => (hasNativeBridge() ? ((r) => !!r.fest || r.call === x.on)(readRemind()) : !!readAsk()[callIcs(x).mark!]);
export function CallCal({ x, done, had: old = false }: { x: Call; done?: () => void; /** 从前别处记着放过的 */ had?: boolean }) {
  const day = callIcs(x), [had, setHad] = useState(() => old || !!readAsk()[day.mark!]);
  return had ? <p role="status">{tidy('已放进手机日历。')}<button type="button" className="dj-inline" onClick={() => setHad(false)}>再放一次</button></p>
    : <span className="call-cal"><CalendarButton label="放进手机日历，到点响" name={x.eve ? '除夕给家里打电话' : '给家里打电话'} days={() => [callIcs(x)] /* 刚记的那一行也带上 */} done={done} /></span>;
}
