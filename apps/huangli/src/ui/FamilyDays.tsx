/**
 * 家里的日子（D-0040 第六节，排第一）：农历生日、忌日、纪念日记一次，每年替你换成公历；一次放进手机日历五年；发给家人。
 * 只存在这台设备，记多少个都免费。带历法库，按需加载。
 */
import { useEffect, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { gap, isLunar, lunarMd, lunarToSolar, mdOf, weekOf, type DayKind, type FamilyDay } from '../domain/familyDays';
import { NAME_MAX, FAMILY_HASH, addFamily, cleanName, dropFamily, familyLink, sharedDays, useFamily } from '../services/family';
import { familyAll, familyIcs, homeDays, type HomeEntry } from '../services/homePlan';
import { follow } from '../domain/fanti';
import { useJia } from '../services/jia';
import { stays } from '../services/stays';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { AskRemind, BabyDays } from './NextThing';
import { copyWords } from './dianji/toolShare';
import { tidy, tidyUser } from './tidy';
import './next.css';

const KINDS: [DayKind, string][] = [['birth', '农历生日'], ['ji', '忌日'], ['wed', '结婚'], ['cert', '领证'], ['move', '搬家'], ['open', '开业'], ['other', '别的']];
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].map((x) => `${x}月`);
const DAYS = Array.from({ length: 30 }, (_, i) => (i < 10 ? `初${'一二三四五六七八九十'[i]}` : i === 19 ? '二十' : i === 29 ? '三十' : `${i < 20 ? '十' : '廿'}${'一二三四五六七八九'[(i - 10) % 10]}`));
const NO_SAVE = '没能存下来，请检查浏览器是否开了无痕模式。';
const left = (d: string, today: string) => { const n = gap(d, today); return n <= 0 ? '就是今天' : n === 1 ? '明天' : `还有 ${n} 天`; };

/** 一行一个日子：下一次是公历哪天、农历几号、第几周年、周末提前过。 */
function Row({ x, today, act }: { x: Omit<FamilyDay, 'id'> & { id?: string }; today: string; act?: React.ReactNode }) {
  const [o] = homeDays([{ id: '', ...x }], today);
  return (
    <li>
      <span><b>{tidyUser(o.title)}</b><span>{tidy(`${mdOf(o.date)}（${weekOf(o.date)}），${left(o.date, today)}`)}</span>
        {(o.lunar || o.note) && <small>{tidy([o.lunar && `农历${o.lunar}`, o.note].filter(Boolean).join('，'))}</small>}
        {o.early && <small>{tidy(o.early)}</small>}</span>
      {act}
    </li>
  );
}

function AddForm({ today, done }: { today: string; done: (said: string) => void }) {
  const [kind, setKind] = useState<DayKind>('birth');
  const [name, setName] = useState('');
  const [solar, setSolar] = useState(false);
  const [m, setM] = useState('');
  const [d, setD] = useState('');
  const [y, setY] = useState('');
  const [date, setDate] = useState('');
  const [err, setErr] = useState('');
  const lunar = isLunar(kind) && !solar;
  const save = () => {
    const n = cleanName(name);
    if (!n && (isLunar(kind) || kind === 'other')) return setErr(kind === 'other' ? '给这个日子起个名字。' : '写一下是谁。');
    let x: Omit<FamilyDay, 'id'>;
    if (lunar) {
      if (!m || !d) return setErr('选一下农历几月初几。');
      const from = /^\d{4}$/.test(y) ? lunarToSolar(Number(y), Number(m), Number(d)) : '';
      if (y && (!from || Number(y) < 1900 || from > today)) return setErr('年份看不懂，写四位数，比如 1950；不记得就空着。');
      x = { kind, name: n, m: Number(m), d: Number(d), ...(from ? { from } : {}) };
    } else {
      if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date) || date > today) return setErr('选一下公历是哪天。');
      x = { kind, name: n, ...(isLunar(kind) ? lunarMd(date) : { m: Number(date.slice(5, 7)), d: Number(date.slice(8)) }), from: date };
    }
    if (!addFamily([x])) return setErr(NO_SAVE);
    const [o] = homeDays([{ id: '', ...x }], today);
    done(`记好了。${o.title}：${mdOf(o.date)}（${weekOf(o.date)}）。`);
  };
  return (
    <div className="home-form">
      <div className="home-acts" role="group" aria-label="什么日子">{KINDS.map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setErr(''); }}>{t}</button>)}</div>
      <label><span>{isLunar(kind) ? '谁的' : kind === 'other' ? '什么日子' : '谁的（自己的不用写）'}</span><input value={name} maxLength={NAME_MAX} placeholder={isLunar(kind) ? '如：奶奶' : kind === 'other' ? '如：认识的那天' : '如：爸妈'} onChange={(e) => setName(e.target.value)} /></label>
      {isLunar(kind) && <div className="home-acts" role="group" aria-label="记得哪种日期"><button type="button" aria-pressed={!solar} onClick={() => setSolar(false)}>记得农历</button><button type="button" aria-pressed={solar} onClick={() => setSolar(true)}>只知道公历</button></div>}
      {lunar ? <>
        <div className="home-md">
          <select aria-label="农历几月" value={m} onChange={(e) => setM(e.target.value)}><option value="">几月</option>{MON.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
          <select aria-label="农历初几" value={d} onChange={(e) => setD(e.target.value)}><option value="">初几</option>{DAYS.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
        </div>
        <label><span>{tidy(kind === 'ji' ? '哪一年过世（选填，算第几周年）' : '哪一年出生（选填，看哪天冲寿星）')}</span><input inputMode="numeric" maxLength={4} placeholder="如：1950" value={y} onChange={(e) => setY(e.target.value.trim())} /></label>
        <small>{tidy('闰月的按平月记。')}</small>
      </> : <label><span>{isLunar(kind) ? tidy(`公历哪天${kind === 'ji' ? '过世' : '出生'}，替你换成农历`) : '公历哪天'}</span><DateBox type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>}
      {err && <p role="alert">{tidy(err)}</p>}
      <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button><button type="button" onClick={() => done('')}>取消</button></div>
    </div>
  );
}

/** 发给家人：选哪几个、家里人怎么叫（「我家」里的「你」「妻子」别人看不懂），做成一条链接。 */
function Share({ list }: { list: HomeEntry[] }) {
  const [off, setOff] = useState<string[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const nameOf = (x: HomeEntry) => names[x.id] ?? (x.mine && /^(你|丈夫|妻子|新郎|新娘)$/.test(x.name) ? '' : x.name);
  const on = list.filter((x) => !off.includes(x.id));
  const lack = on.some((x) => x.mine && !cleanName(nameOf(x)));
  const link = () => familyLink(on.map((x) => ({ ...x, name: nameOf(x) })));
  const send = async () => {
    const text = follow('家里的日子，点开看今年是哪天，能一次放进手机日历：');
    if (!navigator.share) return setMsg(await copyWords(`${text}\n${link()}`));
    try { await navigator.share({ text, url: link() }); } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setMsg(await copyWords(`${text}\n${link()}`)); }
  };
  return (
    <div className="home-form home-names">
      <h3>发哪几个</h3>
      {list.map((x) => (
        <label key={x.id}><input type="checkbox" checked={!off.includes(x.id)} onChange={(e) => setOff(e.target.checked ? off.filter((v) => v !== x.id) : [...off, x.id])} />
          <span>{tidyUser(`${x.name}${isLunar(x.kind) ? '的' : ''}${KINDS.find(([k]) => k === x.kind)![1].replace(/^别的$/, '')}`)}</span>
          {x.mine && <input aria-label={`${x.name}，家里人怎么叫`} maxLength={NAME_MAX} placeholder="家里人怎么叫" value={nameOf(x)} onChange={(e) => setNames({ ...names, [x.id]: e.target.value })} />}</label>
      ))}
      <p><small>{tidy('链接里有称呼和日期，谁拿到都能看。没有出生年份。')}</small></p>
      {lack && <p><small>{tidy('先写上家里人怎么叫，不然对方看不出是谁。')}</small></p>}
      <div className="home-acts"><button type="button" className="is-main" disabled={!on.length || lack} onClick={() => void send()}>发给家人</button><button type="button" disabled={!on.length || lack} onClick={() => void copyWords(link()).then(setMsg)}>复制链接</button></div>
      {msg && <p role="status">{tidy(msg)}</p>}
    </div>
  );
}

/** 家人发来的：不用登录就能看，一次放进手机日历，也能存进自己的。 */
function Received({ xs, today, close }: { xs: Omit<FamilyDay, 'id'>[]; today: string; close: () => void }) {
  const [msg, setMsg] = useState('');
  if (!xs.length) return <section className="home-days is-card"><h2>家里的日子</h2><p>{tidy('这条链接认不出来，请家里人重新发一次。')}</p></section>;
  return (
    <section className="home-days is-card is-got">
      <h2>{tidy(`家里人发来 ${xs.length} 个日子`)}</h2>
      <ul className="home-rows">{xs.map((x, i) => <Row key={i} x={x} today={today} />)}</ul>
      <CalendarButton label="一次放进手机日历，往后 5 年" name="家里的日子" days={() => familyIcs(xs.map((x) => ({ id: '', ...x })), today)} />
      <div className="home-acts"><button type="button" onClick={() => { if (addFamily(xs)) close(); else setMsg(NO_SAVE); }}>存进我的「家里的日子」</button></div>
      <p><small>{tidy('存在你自己的这台设备上，每年替你换成公历。不用登录，不花钱。')}</small></p>
      {msg && <p role="alert">{tidy(msg)}</p>}
    </section>
  );
}

export function FamilyDays() {
  const today = nowClock().day;
  useFamily();
  const [jia] = useJia();
  const [got, setGot] = useState(() => sharedDays());
  // 页面开着时又点了一条家人发来的
  useEffect(() => { const on = () => setGot(sharedDays()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const [open, setOpen] = useState<'' | 'add' | 'share'>('');
  const [said, setSaid] = useState('');
  const list = familyAll(today, jia).map((x) => ({ x, at: homeDays([x], today)[0].date })).sort((a, b) => a.at.localeCompare(b.at)).map(({ x }) => x);
  return (
    <>
      {got && <Received xs={got} today={today} close={() => { history.replaceState(history.state, '', FAMILY_HASH); setGot(null); setSaid('存好了，每年替你换成公历。'); }} />}
      <section className="home-days is-card">
        <h2>家里的日子</h2>
        <p><small>{tidy(`老人的农历生日、忌日、结婚纪念日，记一次，每年告诉你是公历哪天。${stays('home')}，记多少个都行。`)}</small></p>
        {list.length > 0 && <ul className="home-rows">{list.map((x) => <Row key={x.id} x={x} today={today} act={x.mine ? <a href="#/today?jia=1" aria-label={`改${x.name}的生日`}>去改</a> : <button type="button" aria-label={`去掉${x.name}`} onClick={() => dropFamily(x.id)}>去掉</button>} />)}</ul>}
        {open === 'add' ? <AddForm today={today} done={(s) => { setOpen(''); setSaid(s); }} /> : <div className="home-acts"><button type="button" className={list.length ? undefined : 'is-main'} onClick={() => { setOpen('add'); setSaid(''); }}>＋ 记一个日子</button>{list.length > 0 && <button type="button" aria-expanded={open === 'share'} onClick={() => setOpen(open === 'share' ? '' : 'share')}>发给家人</button>}</div>}
        {said && <p role="status">{tidyUser(said)}</p>}
        {said && list.length > 0 && <AskRemind />}
        {open === 'share' && <Share list={list} />}
        {list.length > 0 && <CalendarButton label="一次放进手机日历，往后 5 年" name="家里的日子" days={() => familyIcs(familyAll(today, jia), today)} />}
      </section>
      <BabyDays today={today} />
    </>
  );
}
