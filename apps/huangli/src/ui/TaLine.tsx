/** 今天和 TA（D-0043 第七节）：放在「今天对你」下面。加一个人，每天一句两人今天合不合适见面，往后哪天约合适。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { duoPick, duoSay } from '../domain/duo';
import { weekday } from '../domain/forMe';
import { forMeDays } from '../services/forMe';
import { leadBirth, useJia } from '../services/jia';
import { stays } from '../services/stays';
import { putTa, useTa } from '../services/ta';
import { useRemote } from './common';
import { BirthInput } from './PickJiaCard';
import { tidy, tidyUser } from './tidy';
import './next.css'; // 表单按钮和别处一样大（N08-10）
import './shun.css';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export function TaLine() {
  const today = nowClock().day;
  const [jia] = useJia();
  const ta = useTa();
  const me = leadBirth(jia);
  const [ask, setAsk] = useState(false);
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [err, setErr] = useState('');
  const key = me && ISO.test(me) && ta ? `ta:${me}:${ta.birth}:${today}` : null;
  const r = useRemote(key, () => Promise.all([forMeDays(me!, today, 8, jia), forMeDays(ta!.birth, today, 8, {}) /* TA 不套我家的生肖、坐向 */]).then(([a, b]) => ({ a, b, key })));
  if (!me || !ISO.test(me)) return null; // 自己的生日还没填，先填自己的
  const x = r.data?.key === key ? r.data : null;
  const ok = !!name.trim() && ISO.test(birth) && birth >= '1901-01-01' && birth <= today;
  const say = x?.a[0] && x.b[0] ? duoSay(x.a[0], x.b[0], ta!.name) : '';
  // 今天就合适的不再挑别的日子
  const pick = x && !/合适/.test(say) ? duoPick(x.a.slice(1), x.b.slice(1)) : '';
  if (ask) return (
    <form className="shun-card ta-form" onSubmit={(e) => { e.preventDefault(); if (ok && putTa({ name: name.trim(), birth })) { setAsk(false); setErr(''); } else setErr(ok ? '没能存下来，请检查浏览器是否开了无痕模式。' : '写上怎么称呼和生日。'); }}>
      <label><span>怎么称呼</span><input value={name} maxLength={8} placeholder="如：对象、妈妈、小林" onChange={(e) => setName(e.target.value)} /></label>
      <BirthInput label="TA 的生日" value={birth || undefined} onChange={setBirth} example="1998-03-15" />
      {err && <p role="alert">{tidy(err)}</p>}
      <div className="home-acts"><button type="submit" className="is-main">看今天</button><button type="button" onClick={() => { setAsk(false); setErr(''); }}>取消</button>{ta && <button type="button" onClick={() => { putTa(null); setAsk(false); }}>去掉{ta.name}</button>}</div>
      <p><small>{tidy(`${stays('home', '生日')}，这里不发给服务器。`)}</small></p>
    </form>
  );
  if (!ta) return <button type="button" className="ta-add" onClick={() => setAsk(true)}>{tidy('加一个人，看今天合不合适见 TA')}<span aria-hidden="true"> ›</span></button>;
  return (
    <section className="shun-card ta-line" aria-label={`今天和${ta.name}`}>
      <div className="shun-ask"><b>{tidyUser(`今天和${ta.name}`)}</b><button type="button" onClick={() => { setName(ta.name); setBirth(ta.birth); setAsk(true); }}>换人</button></div>
      <p aria-busy={!say}>{say ? tidyUser(`${say}。${pick ? `往后几天约，挑${weekday(pick, today)}。` : ''}`) : tidy(r.error ? '网络断了，连上再看。' : '正在算')}</p>
    </section>
  );
}
