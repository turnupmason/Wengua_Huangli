/** 打完电话记一行，下次从日历点回来先看得到上回说了什么（r08j）。只存这台设备；开了开关的才写进自己手机日历的备注（32j-3：两回电话隔得久，网页里存的早清掉了）。 */
import { useState } from 'react';
import { callBack, CALL_IN, CALL_NOTE } from '../services/homePlan';
import { putAsk, readAsk } from '../services/homeLine';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { Say, usePlain } from './Say';
import { fieldHelp } from '../domain/fieldHelp';
import { tidy, tidyUser } from './tidy';

/** put：旁边就有「加到日历」的才给，true 是这回那条已经放进去了；没给的只在开着时露出开关，好关掉 */
export function CallNote({ put }: { put?: boolean }) {
  const [last, setLast] = useState(() => { callBack(location.hash); try { return localStorage.getItem(CALL_NOTE) ?? ''; } catch { return ''; } }), [v, setV] = useState(''), [err, setErr] = useState(false);
  const plain = usePlain(v);
  const [cal, setCal] = useState(() => !hasNativeBridge() && readAsk()[CALL_IN] === '1');
  const keep = (x: string) => { setV(x); const to = x.trim() ? x : last; try { if (to) localStorage.setItem(CALL_NOTE, to); else localStorage.removeItem(CALL_NOTE); setErr(false); } catch { setErr(true); } };
  return (
    <div className="home-form is-bare">
      {last && !fieldHelp(last) && <p><b>{tidyUser(`上回你记的：${last}`)}</b> <button type="button" className="dj-inline" aria-label="删掉上回记的" onClick={() => { try { if (!v.trim()) localStorage.removeItem(CALL_NOTE); setLast(''); } catch { setErr(true); } }}>删掉</button></p>}
      <Say line={!plain} max={60} value={v} onValue={keep}>{(box, help) => <><label><span>{tidy(last ? '这回说了什么，记一行' : '说了什么，记一行，下次打之前看得到')}</span><input {...box} placeholder="如：想吃什么、哪天体检" /></label>{help}</>}</Say>
      <small role={err ? 'alert' : undefined}>{tidy(err ? NO_SAVE : cal ? `写进你自己手机的日历，翻你日历的人看得到。${put ? '已经放进去的那条，点「再加一次」才带上。' : ''}` : `只存在这台设备，不写进日历。${hasNativeBridge() || put === undefined ? '' : '网页隔久了没开会清掉，怕忘的打开下面这个。'}`)}</small>
      {!hasNativeBridge() && (put !== undefined || cal) && <label className="next-hush remind-switch"><span>{tidy('下回加到日历时，把这一行写进备注')}</span><input type="checkbox" role="switch" checked={cal} onChange={() => { putAsk(CALL_IN, cal ? '' : '1'); setCal(!cal); }} /></label>}
    </div>
  );
}
