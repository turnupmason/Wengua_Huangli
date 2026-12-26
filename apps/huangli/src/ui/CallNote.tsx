/** 打完电话记一行，下次从日历点回来先看得到上回说了什么（r08j）。只存这台设备，日历里只有链接，不写内容。 */
import { useState } from 'react';
import { NO_SAVE } from '../services/platform';
import { tidy, tidyUser } from './tidy';

const CALL_NOTE = 'huangli.callnote.v1';
export function CallNote() {
  const [last, setLast] = useState(() => { try { return localStorage.getItem(CALL_NOTE) ?? ''; } catch { return ''; } }), [v, setV] = useState(''), [err, setErr] = useState(false);
  const keep = (x: string) => { setV(x); const to = x.trim() ? x : last; try { if (to) localStorage.setItem(CALL_NOTE, to); else localStorage.removeItem(CALL_NOTE); setErr(false); } catch { setErr(true); } };
  return (
    <div className="home-form is-bare">
      {last && <p><b>{tidyUser(`上回你记的：${last}`)}</b> <button type="button" className="dj-inline" aria-label="删掉上回记的" onClick={() => { try { if (!v.trim()) localStorage.removeItem(CALL_NOTE); setLast(''); } catch { setErr(true); } }}>删掉</button></p>}
      <label><span>{tidy(last ? '这回说了什么，记一行' : '说了什么，记一行，下次打之前看得到')}</span><input value={v} maxLength={60} placeholder="如：想吃什么、哪天体检" onChange={(e) => keep(e.target.value)} /></label>
      <small role={err ? 'alert' : undefined}>{tidy(err ? NO_SAVE : '只存在这台设备，不写进日历。')}</small>
    </div>
  );
}
