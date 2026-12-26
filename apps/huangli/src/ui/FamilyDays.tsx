/**
 * 家里的日子（D-0040 第六节，排第一）：农历生日、忌日、纪念日记一次，每年替你换成公历；一次放进手机日历五年；发给家人。
 * 只存在这台设备，记多少个都免费。带历法库，按需加载。
 */
import { useEffect, useRef, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { careOf, dayOf, gap, isLunar, mdOf, yearsIn, LEADS, leadOf, lunarMd, lunarToSolar, occurrences, weekOf, type DayKind, type FamilyDay } from '../domain/familyDays';
import { NAME_MAX, FAMILY_HASH, addFamily, cleanName, dropFamily, elderly, familyLink, hushed, putFamily, quietFamily, readFamily, sharedDays, useFamily, zhiOf } from '../services/family';
import { callIcs, callNext, callSay, callWhen, chongSay, familyAll, familyIcs, homeDays, loadYan, sangHours, type HomeEntry } from '../services/homePlan';
import { follow } from '../domain/fanti';
import { jiaKept, useJia } from '../services/jia';
import { putTa, useTa } from '../services/ta';
import { stays } from '../services/stays';
import { CalendarButton } from './AddToCalendar';
import { CallAgain, CallCal } from './CallCal';
import { useRemote } from './common';
import { keepDates, EVT, monthly, QUIET, readKept, useTick } from '../services/picked';
import { putAsk, readAsk, sangReady } from '../services/homeLine';
import { readRemind } from '../services/remind';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { cool } from '../domain/askKind';
import { AskFirst, Other } from './CrisisHelp';
import { fieldHelp } from '../domain/fieldHelp';
import { Hushed, Say } from './Say';
import { askFrame } from '../domain/frame';
import { goodName } from '../domain/ownName';
import { DateBox } from './DateBox';
import { KeepAgain, KeepNote } from './KeepLine';
import { scrollBehavior } from './motion';
import { land } from './stay';
import { dropHund, keepHund } from './Nexts';
import { BabyDays, LunarMd, RemindMe } from './NextThing';
import { copyWords } from './dianji/toolShare';
import { tidy, tidyUser, withGo, toldAs } from './tidy';
import { CallNote } from './CallNote';
import './next.css';

const KINDS: [DayKind | 'love', string][] = [['birth', '生日'], ['ji', '忌日'], ['wed', '结婚'], ['cert', '领证'], ['move', '搬家'], ['open', '开业'], ['god', '拜的神'], ['love', '在一起'], ['other', '别的']];
/** 发给家人先勾几个。 */
const SHARE_FIRST = 5;
const TOGETHER = /^(我们)?(在一起|恋爱)/; // 同 services/meet.ts bigDay
const left = (d: string, today: string) => { const n = gap(d, today); return n < 0 ? '已经过了' : !n ? '就是今天' : n === 1 ? '明天' : `还有 ${n} 天`; };

/** 一行一个日子：下一次是公历哪天、农历几号、第几周年、周末提前过。点开：备什么、几点好、冲谁，能改过公历还是农历（30 天验收 r19-3、L04-2、r14-3）。 */
function Row({ x, today, yr, act, at = '', said }: { yr: (d: string) => string; x: Omit<FamilyDay, 'id'> & { id?: string }; today: string; act?: React.ReactNode; at?: string; /** 刚记下、刚改过的，话写在这一行底下 */ said?: React.ReactNode }) {
  const [, seen] = useState(0);
  // 周末提前过，先问那两天宜不宜请客（N05-2）
  useEffect(() => { let live = true; void loadYan([{ id: '', ...x }], today).then((n) => { if (live && n) seen((v) => v + 1); }); return () => { live = false; }; }, [x.kind, x.name, x.m, x.d, x.solar, today]); // eslint-disable-line react-hooks/exhaustive-deps -- 换了日子才重问
  const [o] = homeDays([{ id: '', ...x }], today);
  const [tap, setTap] = useState<boolean>();
  const open = tap ?? at === o.date;
  const hour = useRemote<string>(open && o.sang ? `home:${o.date}` : null, () => sangHours([o.date]).then((h) => { if (h[o.date] === undefined) throw new Error('net'); return h[o.date]!; }));
  const says = open ? [...careOf(o, hour.data ?? undefined, o.date === today, nowClock().h), chongSay(o.date, today, false, true)].filter(Boolean) : [];
  return (
    <li className={o.sang ? 'is-sang' : undefined} data-at={o.date}>
      <button type="button" className="home-open" aria-expanded={open} onClick={() => setTap(!open)}>
        <span><b>{tidyUser(o.title)}</b><span>{tidy(`${yr(o.date)}${mdOf(o.date)}（${weekOf(o.date)}），${left(o.date, today)}`)}</span>
          {(o.lunar || o.note) && <small>{tidy([o.lunar && `农历${o.lunar}`, o.note].filter(Boolean).join('，'))}</small>}
          {o.early && <small>{tidy(o.early)}</small>}</span><span className="home-turn" aria-hidden="true">›</span>
      </button>
      {said}
      {open && <div className="home-more">{says.map((s) => <p key={s}>{tidyUser(`${s}。`)}</p>)}<div className="home-acts"><a href={`#/today?d=${o.date}`}>看那天的黄历<span className="go" aria-hidden="true"> ›</span></a>{act}</div></div>}
    </li>
  );
}

/** 人在国外的（32h）：下次给家里打电话是这边哪天几点，点开是国内那时几点、说什么，一点放进手机日历。 */
function CallRow({ today }: { today: string }) {
  const want = /[?&]call=1/.test(location.hash), [open, setOpen] = useState(want), [off, setOff] = useState(false);
  const x = callNext(today), box = useRef<HTMLUListElement>(null);
  useEffect(() => { if (want) land(() => box.current?.scrollIntoView?.({ block: 'center' })); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 从日历、首页点进来那一下
  if (off || !x) return off ? <p role="status">{tidy('好，不列了。')}<button type="button" className="dj-inline" onClick={() => { putAsk('call', ''); setOff(false); }}>撤回</button></p> : null;
  return (
    <ul ref={box} className="home-rows"><li>
      <button type="button" className="home-open" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span><b>{tidyUser(`下次给${x.who}打电话`)}</b><span>{tidy(`${callWhen(x)}，${x.birth ? '生日' : x.why}`)}</span></span><span className="home-turn" aria-hidden="true">›</span>
      </button>
      {open && <div className="home-more"><p>{tidyUser(callSay(x))}</p><div className="home-acts">{hasNativeBridge() ? <RemindMe kind={x.birth ? 'birth' : 'call'} day={x.birth ? undefined : x.on} how="到点说一声" /> : <CallCal key={x.on} x={x} />}<button type="button" className="is-quiet" onClick={() => { putAsk('call', 'x'); setOff(true); }}>不用列</button></div><CallNote put={!!readAsk()[callIcs(x).mark!]} /><div className="home-acts"><CallAgain x={x} today={today} /></div></div>}
    </li></ul>
  );
}

function AddForm({ today, done }: { today: string; done: (said: string, picked?: boolean, x?: Omit<FamilyDay, 'id'>) => void }) {
  const [kind, setKind] = useState<DayKind>(wantShen() !== null ? 'god' : wantJi() ? 'ji' : 'birth');
  const [name, setName] = useState(cleanName(wantShen() ?? ''));
  // 生日过哪种：没点过的照称呼定，长辈农历，别人公历（D-0042 r14-3）；忌日是「记得哪种日期」，都按农历过
  const [way, setWay] = useState<'农历' | '公历'>();
  const [m, setM] = useState('');
  const [d, setD] = useState('');
  const [y, setY] = useState('');
  const [date, setDate] = useState('');
  const [err, setErr] = useState('');
  const [often, setOften] = useState<'每年' | '每月' | '只这一回'>('每年'); // 别的：每月一回的（交房租、还款）、只一回的，记进「定好的日子」
  const [lead, setLead] = useState(0); // 没选过按名字猜
  const month = kind === 'other' && often !== '每年';
  const sos = hushed(kind, name), self = sos && kind === 'ji' && !fieldHelp(name, true); // 给自己记忌日，也先问（mang5b）
  const [quiet, setQuiet] = useState(false), [usual, setUsual] = useState('');
  // 「别的」里写了一长句、套不上平常句式的，也先问一声，说了是平常的日子再照记（mang5b）
  const long = kind === 'other' && !sos && usual !== name && name.trim().length > 5 && !askFrame(name) && !goodName(name.trim(), '');
  const lunar = isLunar(kind) && ((kind === 'god' ? '农历' : way) ?? (kind === 'ji' || !name.trim() || elderly(cleanName(name)) ? '农历' : '公历')) === '农历';
  const save = () => {
    const n = cleanName(name);
    if (!n && (isLunar(kind) || kind === 'other')) return setErr(kind === 'other' ? '给这个日子起个名字。' : kind === 'god' ? '写一下拜哪位。' : '写一下是谁。');
    // 求助的话照记在这台设备上，不倒数、不提醒，也不收起上面的电话（mang5b）
    const hush = (on: string) => { setErr(''); if (keepDates(QUIET, [...(readKept()[QUIET] ?? []).filter((k) => k.name !== n), { name: n, date: on }])) setQuiet(true); else setErr(NO_SAVE); };
    if (month) {
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(date)) return setErr('选一下哪天。');
      if (often === '只这一回' && date < today) return setErr('这天已经过了。每年都要记的，上面选「每年」。');
      if (sos) return hush(date);
      if (!keepDates('next', [...(readKept().next ?? []).filter((k) => k.name !== n), { name: n, date, ...(often === '每月' ? { every: true as const } : {}) }])) return setErr(NO_SAVE);
      const at = often === '每月' ? monthly(date, today) : date;
      return done(`记好了。${n}，${often === '每月' ? `每月 ${Number(date.slice(8))} 号，下一回` : ''}${dayOf(at, today)}（${weekOf(at)}），在「定好的日子」里。`, true);
    }
    let x: Omit<FamilyDay, 'id'>;
    if (lunar) {
      if (!m || !d) return setErr('选一下农历几月初几。');
      if (y && !/^\d{4}$/.test(y)) return setErr('年份写四位数，比如 1950；不记得就空着。');
      if (y && Number(y) < 1900) return setErr('1900年以前的换算不了。年份空着就行，日子照样每年提醒。');
      const from = y ? lunarToSolar(Number(y), Number(m), Number(d)) : ''; // 年份先核过再换算：「0046」这样的不拿去算
      if (y && from > today) return setErr(kind === 'ji' ? '这一天还没到。年份再看一下，不记得就空着。' : '这一天还没到。出生年份再看一下，不记得就空着。');
      x = { kind, name: n, m: Number(m), d: Number(d), ...(from ? { from } : {}) };
    } else {
      if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date)) return setErr('选一下公历是哪天。');
      if (date > today && kind !== 'other') return setErr('这天还没到。这里记的是已经有的日子，每年到了提醒你；要办的事去「选日子」，点「就定这天」。');
      x = { kind, name: n, ...(kind === 'ji' ? lunarMd(date) : { m: Number(date.slice(5, 7)), d: Number(date.slice(8)), ...(kind === 'birth' ? { solar: true as const } : {}) }), from: date, ...(kind === 'other' ? { lead: lead || leadOf(n) } : {}) };
    }
    if (sos) return hush(homeDays([{ id: '', ...x }], today)[0].date);
    if (!addFamily([x])) return setErr(NO_SAVE);
    const [o] = homeDays([{ id: '', ...x }], today);
    const h = TOGETHER.test(n) && kind === 'other' ? keepHund(date, today) : '';
    done(`记好了，${h ? `满 100 天是${dayOf(h, today)}（${weekOf(h)}），每年这天快到了也说一声` : `${dayOf(o.date, today)}（${weekOf(o.date)}）`}。`, false, x);
  };
  return (
    <div className="home-form">
      <div className="home-acts is-five is-three" role="group" aria-label="记哪一种">{KINDS.map(([k, t]) => <button key={k} type="button" aria-pressed={k === (kind === 'other' && name === '在一起' ? 'love' : kind) /* 只亮一个（N17g-12） */} onClick={() => { setKind(k === 'love' ? 'other' : k); if (k === 'love') { setName('在一起'); setOften('每年'); } else if (name === '在一起') setName(''); setErr(''); }}>{t}</button>)}</div>
      <Say keep line={kind === 'other'} person={kind !== 'other'} max={NAME_MAX} value={name} onValue={(v) => { setName(v); setQuiet(false); }} note="这句只记在这台设备上：不倒数、不提醒，名单里只写「一个日子」。">{(box, help) => <><label><span>{kind === 'god' ? '拜哪位' : isLunar(kind) ? '谁的' : kind === 'other' ? '什么日子' : '谁的（自己的不用写）'}</span><input {...box} placeholder={kind === 'god' ? '如：三山国王' : isLunar(kind) ? '如：奶奶' : month ? (often === '每月' ? '如：交房租、还款' : '如：交论文') : kind === 'other' ? '如：车险到期' : '如：爸妈'} /></label>
      {self ? <AskFirst /> : long ? <AskFirst key={name} q={cool(name) ? name.trim() : undefined} said="你写的是" ask="是哪一样？"><Other onClick={() => setUsual(name)}>就是个平常的日子</Other></AskFirst> : help}</>}</Say>
      {isLunar(kind) && kind !== 'god' && <div className="home-acts" role="group" aria-label={kind === 'ji' ? '记得哪种日期' : '过哪种生日'}>{(['农历', '公历'] as const).map((w) => <button key={w} type="button" aria-pressed={lunar === (w === '农历')} onClick={() => setWay(w)}>{kind === 'birth' ? `过${w}` : w === '农历' ? '记得农历' : '只知道公历'}</button>)}</div>}
      {kind === 'other' && <div className="home-acts" role="group" aria-label="多久一回">{(['每年', '每月', '只这一回'] as const).map((w) => <button key={w} type="button" aria-pressed={often === w} onClick={() => { setOften(w); setErr(''); }}>{w}</button>)}</div>}
      {kind === 'other' && !month && <div className="home-acts is-five" role="group" aria-label="提前几天说"><small>{tidy('提前几天说')}</small>{LEADS.map((v) => <button key={v} type="button" aria-pressed={(lead || leadOf(name)) === v} onClick={() => setLead(v)}>{v} 天</button>)}</div>}
      {lunar ? <>
        <LunarMd m={m} d={d} set={(a, b) => { setM(a); setD(b); }} />
        {kind !== 'god' && <label><span>{tidy(kind === 'ji' ? '哪一年过世（选填，算第几周年）' : '哪一年出生（选填，看哪天冲寿星）')}</span><input inputMode="numeric" maxLength={4} placeholder="如：1950" value={y} onChange={(e) => setY(e.target.value.trim())} /></label>}
        <small>{tidy(kind === 'god' ? '照当地庙里说的日子记。前一晚 8 点提醒你备香烛果品。' : '闰月的按平月记。')}</small>
      </> : <label><span>{kind === 'ji' ? tidy('公历哪天过世，替你换成农历') : kind === 'birth' ? '公历哪天出生' : month ? (often === '每月' ? '头一回哪天' : '哪天') : '公历哪天'}</span><DateBox type="date" max={kind === 'other' ? undefined : today} value={date} onChange={(e) => setDate(e.target.value)} /></label>}
      {kind === 'birth' && !lunar && <small>{tidy('过农历、只知道公历哪天生的，先这样记下，再点开那一行，点「改过农历」。')}</small>}
      {err && <p role="alert">{tidy(err)}</p>}
      {quiet && <p role="status">{tidy('记在这台设备上了，不倒数，也不提醒。')}</p>}
      {!quiet && long ? <p><button type="button" className="dj-inline" onClick={() => done('')}>取消</button></p> : <div className="home-acts">{!quiet && <button type="button" className="is-main" onClick={save}>记下</button>}<button type="button" onClick={() => done('')}>{quiet ? '收起' : '取消'}</button></div>}
    </div>
  );
}

/** 发给家人：选哪几个、家里人怎么叫（「我家」里的「你」「妻子」别人看不懂），做成一条链接。 */
function Share({ list: all, today, close }: { list: HomeEntry[]; today: string; close: () => void }) {
  // 忌日和自己写的（车险、在一起）是私事，默认不勾，要发的自己勾上（227-5）；别的只勾最近的几个，一多就要一个个去掉（App 实拍 38）
  const [near] = useState(() => all.filter((x) => x.kind !== 'ji' && x.kind !== 'other').map((x) => [homeDays([x], today)[0].date, x.id]).sort().slice(0, SHARE_FIRST).map(([, id]) => id));
  const list = [...near.flatMap((id) => all.filter((x) => x.id === id)), ...all.filter((x) => !near.includes(x.id))]; // 勾上的排前面
  const [off, setOff] = useState(() => all.filter((x) => !near.includes(x.id)).map((x) => x.id));
  const [tried, setTried] = useState(false), box0 = useRef<HTMLDivElement>(null); // 点过「发给家人」还缺称呼的，才标红
  const [names, setNames] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const nameOf = (x: HomeEntry) => names[x.id] ?? (x.mine && /^(你|丈夫|妻子|新郎|新娘)$/.test(x.name) ? '' : x.name);
  const on = list.filter((x) => !off.includes(x.id));
  const lack = on.some((x) => x.mine && !cleanName(nameOf(x)));
  // 属相先按原来的称呼认，改了称呼就认不出了：两边都按它避开冲寿星的周末，说的是同一天（L04-1）
  const miss = () => { setTried(true); const id = on.find((x) => x.mine && !cleanName(nameOf(x)))?.id; box0.current?.querySelector<HTMLInputElement>(`[data-who="${id}"] input:not([type=checkbox])`)?.focus(); };
  const link = () => familyLink(on.map((x) => ({ ...x, zhi: zhiOf(x), name: nameOf(x) })));
  const send = async () => {
    // 不点开也看得懂：谁的什么日子、今年哪天（N05-7）
    const days = on.map((x) => homeDays([{ ...x, name: nameOf(x) }], today)[0]);
    const text = follow([...days.slice(0, 5).map((o) => `${o.title}，${o.lunar ? `${o.lunar}，` : ''}${dayOf(o.date, today)} ${weekOf(o.date)}`), ...(days.length > 5 ? [`另外还有 ${days.length - 5} 个。`] : []), '点开能一次放进手机日历：'].join('\n'));
    if (!navigator.share) return setMsg(await copyWords(`${text}\n${link()}`));
    try { await navigator.share({ text, url: link() }); } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setMsg(await copyWords(`${text}\n${link()}`)); }
  };
  return (
    <div ref={box0} className="home-form home-names">
      <h3>发哪几个</h3>
      {(lack || !on.length) && <p role={tried ? 'alert' : undefined}><small>{tidy(lack ? '空着的先写上家里人怎么叫，不然对方看不出是谁。' : '先勾上要发的。')}</small></p>}
      <p><button type="button" className="dj-inline" onClick={() => setOff(off.length ? [] : list.map((x) => x.id))}>{off.length ? '全选' : '全不选'}</button></p>
      {list.map((x) => (
        <Say key={x.id} person max={NAME_MAX} value={nameOf(x)} onValue={(v) => setNames({ ...names, [x.id]: v })}>{(box, help) => <><label data-who={x.id}><input type="checkbox" checked={!off.includes(x.id)} onChange={(e) => setOff(e.target.checked ? off.filter((v) => v !== x.id) : [...off, x.id])} />
          <span>{tidyUser(occurrences({ ...x, from: undefined }, today)[0].title.replace(/^在一起$/, '在一起的纪念日') /* 和上面那一行同一个叫法，不带第几周年（原来「结婚」记成「结婚结婚」） */)}</span>
          {x.mine && <input {...box} aria-label={`${x.name}，家里人怎么叫`} placeholder="家里人怎么叫" aria-invalid={(tried && !off.includes(x.id) && !cleanName(nameOf(x))) || undefined} />}</label>{x.mine && help}</>}</Say>
      ))}
      <p><small>{tidy('链接里有称呼、日期和属相，谁拿到都能看。没有出生年份。')}</small></p>
      <div className="home-acts"><button type="button" className="is-main" disabled={!on.length} onClick={() => (lack ? miss() : void send())}>发给家人</button><button type="button" disabled={!on.length} onClick={() => (lack ? miss() : void copyWords(link()).then(setMsg))}>复制链接</button><button type="button" onClick={close}>收起</button></div>
      {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
    </div>
  );
}

/** 家人发来的：不用登录就能看，一次放进手机日历，也能存进自己的。 */
function Received({ xs, today, close }: { xs: Omit<FamilyDay, 'id'>[]; today: string; close: () => void }) {
  const [msg, setMsg] = useState(''), yr = yearsIn(xs.map((x) => homeDays([{ id: '', ...x }], today)[0].date), today);
  if (!xs.length) return <section className="home-days is-card"><h2>家里的日子</h2><p>{tidy('这条链接认不出来，请家里人重新发一次。')}</p></section>;
  return (
    <section className="home-days is-card is-got">
      <h2>{tidy(`家里人发来 ${xs.length} 个日子`)}</h2>
      <ul className="home-rows">{xs.map((x, i) => <Row key={i} x={x} today={today} yr={yr} />)}</ul>
      <CalendarButton label="一次放进手机日历，往后 5 年" name="家里的日子" days={() => familyIcs(xs.map((x) => ({ id: '', ...x })), today)} />
      <div className="home-acts"><button type="button" onClick={() => { if (addFamily(xs)) close(); else setMsg(NO_SAVE); }}>存进我的「家里的日子」</button></div>
      <p><small>{tidy('存在你自己的这台设备上，每年替你换成公历。不用登录，不花钱。')}</small></p>
      {msg && <p role="alert">{tidy(msg)}</p>}
    </section>
  );
}

/** 立碑卡「老人的忌日也能记」点过来的，直接打开忌日那张表（19-F）。 */
const wantJi = () => /[?&]ji=1/.test(location.hash);
/** 查神诞没查到，点「自己记一个」过来的，带着名字（N15-2）。 */
const wantShen = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('shen');
const askedDay = () => /[?&]d=(\d{4}-\d{2}-\d{2})/.exec(location.hash)?.[1] ?? '';
export function FamilyDays() {
  const today = nowClock().day;
  useFamily();
  useTa();
  const [jia, setJia] = useJia();
  useTick(EVT);
  const drop = (k: { name: string }) => keepDates(QUIET, (readKept()[QUIET] ?? []).filter((v) => v.name !== k.name));
  const quiets = [...(readKept()[QUIET] ?? []).map((k) => ({ key: k.name, name: k.name, on: `${k.date.slice(0, 4)}年${Number(k.date.slice(5, 7))}月${Number(k.date.slice(8))}日`, drop: () => { drop(k); } })),
    ...quietFamily().map((x) => ({ key: x.id, name: x.name, on: x.from ? `${x.from.slice(0, 4)}年${Number(x.from.slice(5, 7))}月${Number(x.from.slice(8))}日` : `${x.m}月${x.d}日`, drop: () => { dropFamily(x.id); } }))];
  const [got, setGot] = useState(() => sharedDays());
  // 从提醒、首页点进来的，翻到那一天、摊开（#/wode?d=日期）
  const [at, setAt] = useState(askedDay);
  useEffect(() => { if (at) land(() => document.querySelector(`[data-at~="${at}"]`)?.scrollIntoView?.({ block: 'center' })); }, [at]);
  // 页面开着时又点了一条家人发来的
  useEffect(() => { const on = () => { setGot(sharedDays()); setAt(askedDay()); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const [open, setOpen] = useState<'' | 'add' | 'share'>(wantJi() || wantShen() !== null ? 'add' : '');
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (wantJi() || wantShen() !== null) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [said, setSaid] = useState('');
  const [on, setOn] = useState(''); // 说的是哪一行；空的写在按钮底下
  const say = (s: string, id = '') => { setSaid(s); setOn(id); };
  const sayAt = useRef<HTMLDivElement>(null);
  // 表收起来，画面会停到下面别的卡上：回到刚记的那一行（N37g-2、N17g-12）
  useEffect(() => { if (said) sayAt.current?.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' }); }, [said, on]);
  const [picked, setPicked] = useState(false);
  useEffect(() => { void sangReady(today); }, [today, readFamily().length]); // 记完直接去选日子的，那边已经知道了
  const dated = familyAll(today, jia).map((x) => ({ x, at: homeDays([x], today)[0].date })).sort((a, b) => a.at.localeCompare(b.at)), list = dated.map(({ x }) => x), yr = yearsIn(dated.map((x) => x.at), today);
  // 放过的不再放第二份（37c-4）；网页也一样，新记的说清还没放进去（r36f-2）
  const [had, setHad] = useState(() => (readAsk()['历家'] ?? '').split('|'));
  const keyOf = (x: HomeEntry) => `${x.name}${x.m}-${x.d}`, all = familyAll(today, jia), fresh = all.filter((x) => !had.includes(keyOf(x)));
  const cal = { label: fresh.length && fresh.length < all.length ? `新记的 ${fresh.length} 个放进手机日历，往后 5 年` : hasNativeBridge() && !readRemind().birth ? '放进手机日历' /* 和「到日子提醒我」并排，放不下长的 */ : '一次放进手机日历，往后 5 年', name: '家里的日子', days: () => familyIcs(fresh.length ? fresh : all, today), done: () => { const xs = all.map(keyOf); putAsk('历家', xs.join('|')); setHad(xs); } };
  const swap = (x: HomeEntry) => {
    const solar = !x.solar;
    const done = (ok: boolean) => say(ok ? `好，${x.name}的生日按${solar ? '公历' : '农历'}提醒。` : NO_SAVE, x.id);
    if (!x.mine) { const md = solar ? { m: Number(x.from!.slice(5, 7)), d: Number(x.from!.slice(8)), solar: true as const } : { ...lunarMd(x.from!), solar: undefined }; return done(putFamily({ ...x, ...md })); }
    const bd = solar ? '公历' as const : '农历' as const;
    if (typeof x.who === 'number') setJia({ ...jia, kids: jia.kids?.map((k, i) => (i === x.who ? { ...k, bd } : k)) });
    else setJia({ ...jia, [x.who!]: bd });
    done(jiaKept());
  };
  const acts = (x: HomeEntry) => <>
    {x.kind === 'birth' && x.from && !x.ta && (!x.mine || x.who !== undefined) && <button type="button" aria-label={`${x.name}的生日改过${x.solar ? '农历' : '公历'}`} onClick={() => swap(x)}>{x.solar ? '改过农历' : '改过公历'}</button>}
    {x.ta ? <button type="button" aria-label={`去掉${x.name}`} onClick={() => putTa(null)}>去掉</button> : x.mine ? <a href="#/today?jia=1&back=%23%2Fwode" aria-label={`改${x.name}的生日`}>去改</a> : <button type="button" aria-label={`去掉${x.name}`} onClick={() => { dropFamily(x.id); if (x.kind === 'other' && TOGETHER.test(x.name)) dropHund(); setPicked(false); say(''); }}>去掉</button>}
  </>;
  // 记了很多的先看最近三个（十五个占满两屏半，后面的卡没人翻得到）；从别处点到哪一行、刚记的，都在，就全摊开
  const [more, setMore] = useState(false), full = more || list.length < 5 || !!at || !!on, near = full ? list : list.slice(0, 3);
  return (
    <>
      {got && <Received xs={got} today={today} close={() => { history.replaceState(history.state, '', FAMILY_HASH); setGot(null); say('存好了，每年替你换成公历。'); }} />}
      <section ref={box} className="home-days is-card">
        <h2>家里的日子</h2>
        <p><small>{tidy(`${list.length ? '' : '老人的农历生日、忌日、结婚纪念日、拜的神，记一次，每年告诉你是公历哪天，记多少个都行。'}${stays('home')}。`)}</small></p>
        <CallRow today={today} />
        {list.length > 0 && <ul className="home-rows">{near.map((x) => <Row key={x.id} x={x} today={today} yr={yr} at={at} act={acts(x)} said={said && on === x.id && <div ref={sayAt} className="home-said"><p role="status">{tidyUser(said)}</p><KeepAgain what={homeDays([x], today)[0].title} /></div>} />)}</ul>}
        {quiets.length > 0 && <ul className="home-rows">{quiets.map((k) => <li key={k.key}><span><b>{tidy(k.on)}</b><Hushed label="一个日子" text={k.name} /></span><span className="mine-acts"><button type="button" className="is-drop" aria-label={`去掉${k.on}那个日子`} onClick={k.drop}>去掉</button></span></li>)}</ul> /* 只写记的是哪天，不写还有几天（mang5b） */}
        {!full && <p><button type="button" className="dj-inline" onClick={() => setMore(true)}>{withGo(`看全部 ${list.length} 个`)}</button></p>}
        <div className="home-two">
        {open === 'share' ? <Share list={list} today={today} close={() => setOpen('')} /> /* 只摆这一块，不插在几颗按钮中间（a210） */ : open === 'add' ? <AddForm today={today} done={(s, p, x) => { setOpen(''); setPicked(!!p); say(s, x && readFamily().find((v) => v.kind === x.kind && v.name === x.name && v.m === x.m && v.d === x.d && !v.solar === !x.solar)?.id); }} /> : <div className="home-acts"><button type="button" className={list.length ? undefined : 'is-main'} onClick={() => { setOpen('add'); say(''); }}>＋ 记一个日子</button>{list.length > 0 && <button type="button" onClick={() => { setOpen('share'); say(''); }}>发给家人</button>}</div>}
        {said && !on && <div ref={sayAt}><p role="status">{tidyUser(said)}</p></div>}
        {open !== 'share' && <>{picked && <RemindMe kind="picked" how="到日子说一声" />}
        {/* 没开的一直能开（N26-7），开着的一直写在这儿，能一下关掉（N14-1：默认替他开的，要看得见） */}
        {list.length > 0 && (hasNativeBridge() ? !picked && <RemindMe kind="birth" how={list.every((x) => x.kind === 'god') ? '前一晚 8 点说一声' : undefined /* 只记了拜的神（N15f-4） */} /> : said && <KeepNote cal={cal} />)}
        {list.length > 0 && (!said || hasNativeBridge()) && (fresh.length ? <CalendarButton key={cal.label} {...cal} /> : <p><small>{tidy('都放进手机日历了。')}</small><button type="button" className="dj-inline" onClick={() => setHad([])}>再放一次</button></p>)}</>}
        </div>
      </section>
      <BabyDays today={today} />
    </>
  );
}
