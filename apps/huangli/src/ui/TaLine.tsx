/**
 * 今天和 TA（D-0043 第七节）：每天一句两人今天合不合适见面，往后哪天约合适。
 * 存了人的紧挨着「今天对你」四格（on 是那块卡说的哪一天，ForMe 里画，N17-5）；没存的在往下一点问一句「加一个人」（TodayView 里画）。两处同一个组件，只画一处。
 */
import { cutText } from '../domain/cutText';
import { useEffect, useState } from 'react';
import { useAsk } from './TodayExtras';
import { nowClock, ymd } from '../domain/almanacShared';
import { aloneSay, askOut, atHome, doOf, duoAhead, duoDays, duoSay, duoWeekends } from '../domain/duo';
import { parseCal } from '../domain/calLink';
import { gap, mdOf, plus, weekOf } from '../domain/familyDays';
import { Say } from './Say';
import { dayGood } from '../domain/goodHours';
import { sendWords } from '../domain/shareDelivery';
import { shareBase } from '../domain/calendarShare';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { Together } from './Nexts';
import { CallNote } from './CallNote';
import { CallWeek } from './CallWeek';
import { ShareButtons } from './ShareButtons';
import { sayOn, weekday, type ForMe } from '../domain/forMe';
import { forMeDays } from '../services/forMe';
import { digest } from '../services/digest';
import { meBirth, meSide, useJia } from '../services/jia';
import { onDesk } from '../services/deviceZone';
import { stays } from '../services/stays';
import { bigDay, bigSince, callElder, farElder, notCallDay, outOn, ownOn, sangOn, together } from '../services/meet';
import { exName, people, putTa, readTa, useTa } from '../services/ta';
import { taOn } from '../services/remind';
import { TA_RING } from '../domain/remind';
import { useRemote } from './common';
import { BirthInput } from './PickJiaCard';
import { openDates, putAsk, readAsk } from '../services/homeLine';
import { tidy, tidyUser, withGo } from './tidy';
import './next.css'; // 表单按钮和别处一样大（N08-10）
import { land } from './stay';
import './shun.css';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const daysAhead = (d: string, today: string) => (d === plus(today, 1) ? '明天' : weekday(d, today));
export function TaLine({ on }: { on?: string }) {
  const today = nowClock().day;
  const [jia] = useJia();
  const ta = useTa();
  const me = meBirth(jia), day = on ?? today;
  const [ask, setAsk] = useState(false);
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [err, setErr] = useState('');
  const [quiet, setQuiet] = useState<boolean>(); // 没点过的，写「前任」的默认只记着
  const [look, setLook] = useState(false);
  const [why, setWhy] = useState(false);
  const [again, setAgain] = useState(() => { const t = readTa(); return !(t && readAsk()[`周末|${t.name}`] > plus(nowClock().day, -35)); }); // 一次放六个周末，五周后再提；刚放好的，按钮和它说的话留着
  const [open, setOpen] = useState(() => /[?&]ta=1/.test(location.hash) || !!bigDay(nowClock().day)); // 平常只占一行，好时辰和宜才留在首屏；从提醒点进来的、纪念日当天直接摊开
  const [told, setTold] = useState(''), [cal] = useState(() => parseCal(location.hash)); // 从日历「周五约学长看电影」点回来的
  const [here, setHere] = useState(false); // 刚点了「妈妈也在这边」，能撤回
  const [just, setJust] = useState(false); // 刚在这里加好的，就在原处先答今天（r35-B：点了「看今天」没有动静）
  // 周日晚上问一句今天出去了没有，点一下记一笔（r15i）；和别的问话排队，一回只问一句
  const [went, setWent] = useState(false), [no, setNo] = useState(false);
  const may = useAsk('ta', !!on && !!ta && !ta.quiet && atHome(ta.name) && !no && nowClock().h >= 17 && new Date(`${today}T00:00:00Z`).getUTCDay() === 0 && !ta.out?.includes(today) && readAsk()['出去'] !== today, ['back', 'daily', 'shun']);
  const from = day > plus(today, 6) ? day : today; // 日历点进来看远一点的那天，从那天取起
  const key = me && ISO.test(me) && ta && (on || just) ? `ta:${me}:${ta.birth}:${from}` : null;
  const r = useRemote(key, () => Promise.all([forMeDays(me!, from, 8, jia), forMeDays(ta!.birth, from, 8, {}) /* TA 不套我家的生肖、坐向 */, digest().catch(() => [])]).then(([a, b, ds]) => ({ a, b, ds, key })));
  // 从「周日约小林正合适」那条提醒点进来，停在和小林那一块（16g-A）；日历里点回来、没存着的，先看上面那句
  useEffect(() => { if (/[?&]ta=1/.test(location.hash) && (r.data || (!ta && !/from=cal/.test(location.hash)))) land(() => document.querySelector('.ta-line, .ta-add')?.scrollIntoView?.({ block: 'center' })); }, [!!r.data]); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时
  // 从日历「周末约学长」点回来，存的人被清掉了：页面最上面那张卡说（CalTa.tsx）；别处来的说一声，能重新记（05d-2）
  if (!ta && !ask && cal?.ta) return null;
  if (!ta && !on && !ask && /[?&]ta=1/.test(location.hash)) return <button type="button" className="ta-add" onClick={() => { if (me) setAsk(true); else location.hash = '#/today?jia=1'; }}>{withGo(`日历里约的那位，这台${onDesk() ? '电脑' : '手机'}上没存着了。再记一下，接着看你们俩`)}</button>;
  if (!me || !ISO.test(me) || (!!ta !== !!on && !(just && ta))) return null; // 自己的生日还没填，先填自己的
  const away = outOn(day), mine = ownOn(day);
  if (on && away && !mine && !just) return null; // 人在路上，不叫今天见面（r35c-3）；刚加好的说回来再约（r35d-5）
  const x = r.data?.key === key ? r.data : null;
  const ok = !!name.trim() && ISO.test(birth) && birth >= '1901-01-01' && birth <= today;
  const i = x ? x.a.findIndex((f) => f.date === day) : -1, when = day === today ? '今天' : day === plus(today, 1) ? '明天' : weekday(day, today);
  // 人在国外、写的是国内的长辈：约不出来，说打电话（r08h-3）。这边几点看手机的钟，选了「按北京时间」的也是
  const ren = (f: ForMe) => f.items.find((v) => v.kind === 'ren')!, clock = new Date(), local = ymd(clock);
  const hour = local === day ? clock.getHours() : local < day ? -1 : 24;
  const call = ta && farElder(ta) && (x || r.error) ? callElder(ta.name, day, when, !!x && [x.a[i], x.b[i]].some((f) => f && ren(f).word === '缓一缓'), hour) : undefined;
  // 只记着的只说这天，不出主意（N31-13）
  const flat = x?.b[i] && ta?.quiet ? aloneSay(x.b[i], ta.name, when) : '';
  // 在一起满 100 天、周年当天，不说「照平常来往」、不劝改天约（r04e-2、r04f-3）；晚上改说明天了，图也还留着（r04f-5）
  const big = bigDay(day), fest = bigDay(today);
  const now = x?.a[i] && x.b[i] ? duoDays([x.a[i]], [x.b[i]], atHome(ta!.name))[0] : undefined; // 这天本身合不合适，不从字面上猜
  const act = !call && cal?.ta && cal.d === day && now && !atHome(ta!.name) ? doOf(cal.t) : ''; // 日历里说的是看电影，这里不改口说吃饭
  const say = flat || (big && x ? `${when}${big}，好好过` : '') || (mine && x ? `${when}先忙${mine}，${call ? `忙完给${ta!.name}打个电话` : !atHome(ta!.name) ? '忙完再约' : mine.startsWith('你记下的') ? '别的不急' /* 手术、看病那天不叫人「吃顿好的」（g29） */ : `忙完和${ta!.name}吃顿好的`}` /* 自己有大事那天不叫去看电影（N17g-2） */ : '') || (away && x && !call && sangOn(day) ? `${when}家里有要记的日子，过两天再约` : '') || (away && x && !sangOn(day) ? `你${when}在外面，${call || atHome(ta!.name) ? `给${ta!.name}打个电话` : '回来再约'}` : '') || call?.say || (act && `${when}约${ta!.name}${act}，${now!.best ? '合适' : '可以'}`) || (x?.a[i] && x.b[i] ? duoSay(x.a[i], x.b[i], ta!.name, when) : '');
  // 这天就合适的不再列别的日子，只有更好的才提一句
  const xs = x ? duoDays(x.a, x.b, atHome(ta!.name)).filter((v) => v.d > day && !outOn(v.d) && !bigDay(v.d) /* 订婚、纪念日本来就在一起（N25f-4） */) : [], better = xs.find((v) => v.best);
  const soon = [1, 2, 3].map((n) => plus(day, n)).find((d) => bigDay(d)); // 前几天就说到它，不跳过去叫人改天约（r04f-6）
  const pick = big ? '' : call ? (mine || (away && !sangOn(day)) || notCallDay(ta!, day) ? '' : call.more) : soon ? `${daysAhead(soon, today)}${bigDay(soon)}，到时好好过` : !now || mine ? duoAhead(xs, (d) => weekday(d, today), ta?.name) : !now.best && better && !openDates(today).some((x) => x.date === day) /* 都定了，不再比哪天更好（p05-新6） */ ? `不急的，${weekday(better.d, today)}更好` : '';
  // 为什么叫我缓着约（N17-11）：两人各自「和人」那一格，各说一句
  const half = (n: string, f: ForMe) => `${n}${when}见面「${ren(f).word}」：${sayOn(ren(f).why, when).replace(/你(?=的|算)/g, n)}`;
  const reason = x?.a[i] && x.b[i] && !call && !flat && !big && !mine && !away ? (ren(x.a[i]).word === ren(x.b[i]).word && ren(x.a[i]).why === ren(x.b[i]).why ? half('你们俩', x.a[i]) /* 两人一样的只说一遍（r26h） */ : half('你', x.a[i]) + half(ta!.name, x.b[i])) : '';
  // 写好一句发给 TA（N17）：上面说哪天合适就约哪天，几点和提醒同一处取
  const to = big || ta?.quiet ? '' : now && !away ? day : (better ?? xs[0])?.d ?? '', hs = r.data?.ds.find((v) => v.d === to);
  const words = call ? (big || ta?.quiet ? '' : call.words) : to && ta ? askOut(to, to === today ? '今天' : to === plus(today, 1) ? weekOf(to) /* TA 也许明天早上才看 */ : weekday(to, today), hs ? dayGood(hs, to === today ? nowClock().h : undefined).good.map((v) => v.zhi) : [], ta.name, to === day ? act : '', ((k) => (x && k >= 0 && x.b[k] ? duoSay(x.a[k], x.b[k], ta.name) : ''))(x?.a.findIndex((f) => f.date === to) ?? -1)) : '';
  // 满 100 天、周年那天，一张能发给 TA 的图（r04）：写谁和谁、从哪天起（N17g-14），不写生日
  const cn = (d: string) => `${Number(d.slice(0, 4))}年${mdOf(d)}`;
  const bigCard = async () => { const { toolCardFile } = await import('./dianji/toolShare'), since = bigSince(today); return toolCardFile({ tool: cn(today), big: fest.replace(/^(?!在一起).*(?=在一起)/, '').replace('满 100', ' 100'), sub: /的/.test(fest) ? undefined /* 自己写的「爸妈的周年」，不是我们俩 */ : `${(meSide(jia) ? jia.nvName : jia.nanName)?.trim() || '我'}和${ta!.name}${since && `，从${cn(since)}起`}`, lines: ['往后也好好过。'], file: '好日子', qr: { url: `${shareBase()}#/today`, caption: '扫码看今天的日子' } }); };
  const known = ask && !ta ? people(jia, today) : [];
  if (ask) return (<>
    <form className="shun-card ta-form" onSubmit={(e) => { e.preventDefault(); if (ok && putTa({ ...(ta?.birth === birth ? { ...(ta.out ? { out: ta.out } : {}), ...(ta.wd === undefined ? {} : { wd: ta.wd }) } : {}), name: name.trim(), birth, ...(quiet ?? exName(name) ? { quiet: true as const } : {}) })) { setAsk(false); setErr(''); setJust(true); setLook(true); setOpen(true); requestAnimationFrame(() => document.querySelector('.ta-line')?.scrollIntoView?.({ block: 'center' })) /* 填完看得到答案（N11f-7） */; /* 点了「看今天」就把今天说出来（r35d-2） */ } else setErr(ok ? NO_SAVE : '写上怎么称呼和生日。'); }}>
      {known.length > 0 && <div className="home-acts" role="group" aria-label="存过的人">{known.map(([n, b]) => <button key={b} type="button" onClick={() => { if (putTa({ name: cutText(n, 8), birth: b })) { setAsk(false); setJust(true); setOpen(true); } }}>{n}</button>)}</div>}
      <Say max={8} value={name} onValue={setName}>{(box, help) => <><label><span>怎么称呼</span><input {...box} placeholder="如：对象、妈妈、小林" /></label>{help}</>}</Say>
      <BirthInput label="TA 的生日" value={birth || undefined} onChange={setBirth} example="1998-03-15" />
      <label className="ta-quiet"><input type="checkbox" checked={quiet ?? exName(name)} onChange={(e) => setQuiet(e.target.checked)} /><span>{tidy('只记下生日，不提醒我约 TA')}</span></label>
      {!(quiet ?? exName(name)) && !farElder({ name, birth }) && hasNativeBridge() && taOn() && <p><small>{tidy(`不勾的话，${TA_RING}`)}</small></p>}
      {err && <p role="alert">{tidy(err)}</p>}
      <div className="home-acts"><button type="submit" className="is-main">看{when}</button><button type="button" onClick={() => { setAsk(false); setErr(''); }}>取消</button></div>
      {ta && <p><button type="button" className="dj-inline" aria-label={`去掉${ta.name}`} /* 带这个名字的，点了底下能撤回（Feel.tsx） */ onClick={() => { putTa(null); putAsk('ta-off', today); setAsk(false); }}>去掉{ta.name}</button></p>}
      <p><small>{tidy(`${stays('home', '生日')}，这里不发给服务器。`)}</small></p>
    </form>
    {ta && !ta.quiet && <Together name={ta.name} today={today} pick />}
  </>);
  // 网页发不了提醒：往后六个周末各放一条，周四晚上 8 点响（r04）
  const weekends = async () => { const since = together(ta!.name), [a, b] = await Promise.all([forMeDays(me, today, 46, jia), forMeDays(ta!.birth, today, 46, {})]); return duoWeekends(a.map((x) => (outOn(x.date) ? { ...x, date: '' } : x)), b, ta!.name, undefined, bigDay).slice(0, 6).map((x) => ({ title: x.title, date: x.date, note: `${since && !/在一起/.test(x.title) ? `那天是在一起第 ${gap(x.date, since) + 1} 天。` : ''}${x.body}`, url: `${shareBase()}#/today?d=${x.date}&ta=1&n=${encodeURIComponent(ta!.name)}&from=cal` /* 清掉以后照着说（CalTa.tsx） */, quiet: true, eve: true as const, ahead: (Date.parse(x.date) - Date.parse(x.d)) / 864e5 })); };
  if (!ta && readAsk()['ta-off'] > plus(today, -30)) return null; // 刚去掉的，一个月内不再问（N31e-3）；「我的」里随时能加
  if (!ta) return <button type="button" className="ta-add" onClick={() => setAsk(true)}><b>加一个人</b>{withGo('看今天合不合适见 TA')}</button>;
  // 只记着的收成一行，不占一整块（r21-30-4）
  if (ta.quiet && !look) return <button type="button" className="ta-add" onClick={() => setLook(true)}><b>{tidyUser(ta.name)}</b>只记着<span className="go" aria-hidden="true"> ›</span></button>;
  const off = call && !big && notCallDay(ta, day) && <><b>{tidyUser(ta.name)}</b>{withGo(`每周${'日一二三四五六'[ta.wd!]}打电话`)}</>;
  if (off && !open) return <button type="button" className="ta-add" onClick={() => setOpen(true)}>{off}</button>;
  const pair = `${when}和${ta.name}`, month = (ta.out ?? []).filter((d) => d.startsWith(today.slice(0, 7))).length, outs = month ? `这个月一起出去 ${month} 回。` : '';
  const change = <button type="button" className={x && !ta.quiet && (fest || words) ? 'is-quiet' : 'dj-inline'} onClick={() => { setName(ta.name); setBirth(ta.birth); setQuiet(!!ta.quiet); setAsk(true); }}>{withGo('换人')}</button>, acts = !!x && !ta.quiet && !!(fest || words);
  return (
    <section className="shun-card ta-line" aria-label={`${when}和${ta.name}`}>
      <button type="button" className="ta-add" aria-expanded={open} aria-busy={!say} onClick={() => setOpen(!open)}>{off || <>{!mine /* 「明天和老公」接「先忙你记下的那件事」会读成两个人一起忙 */ && !say.includes(ta.name) ? <b>{tidyUser(`${when}和${ta.name}`)}</b> : say.startsWith(when) && <b>{tidyUser(say.startsWith(pair) ? pair : when)}</b>}{say ? tidyUser(say.startsWith(pair) ? say.slice(pair.length) : say.replace(new RegExp(`^${when}`), '')) /* 行头说过的不说两遍 */ : tidy(r.error ? '网络断了，连上再看' : '正在算')}<span className="go" aria-hidden="true"> ›</span></>}</button>
      {open && <>
      {call && !ta.quiet && <CallNote />}
      {(ta.quiet || pick || reason || call) && <p>{tidyUser(ta.quiet ? '只记着，不提醒。' : pick ? `${pick}。` : '')}{reason && <> <button type="button" className="dj-inline" aria-expanded={why} onClick={() => setWhy(!why)}>{why ? '收起' : withGo('为什么')}</button></>}{call && !ta.quiet && <> <button type="button" className="dj-inline" onClick={() => { if (putTa({ ...ta, near: true })) setHere(true); }}>{tidyUser(`${ta.name}也在这边`)}</button></>}</p>}
      {here && ta.near && <p role="status"><small>{tidy('好，以后照约出来见面说。')}</small><button type="button" className="dj-inline" onClick={() => { putTa({ ...ta, near: undefined }); setHere(false); }}>撤回</button></p>}
      {why && reason && <p><small>{tidyUser(reason)}</small></p>}
      {acts && <div className="home-acts">{fest && <ShareButtons quick="发一张图" image={bigCard} text={() => ''} />}{words && <button type="button" onClick={() => void sendWords(words).then(setTold)}>{tidyUser(`跟${ta.name}说一声`)}</button>}{change}</div>}
      {told && <p role="status"><small>{tidyUser(told)}</small></p>}
      {call && !ta.quiet && <CallWeek ta={ta} today={today} hour={day === today ? hour : undefined} />}
      {!ta.quiet && day === today && <>
        {!hasNativeBridge() && !call && (!again ? <p><small>{tidy('往后几个周末已加到日历。')}</small><button type="button" className="dj-inline" onClick={() => setAgain(true)}>再加一次</button></p> /* 放过了不天天占一颗大按钮，快用完再提（r04-32-4） */ : <CalendarButton label="周末哪天见，加到日历" name={`周末和${ta.name}`} days={weekends} done={() => putAsk(`周末|${ta.name}`, today)} />)}
      </>}
      {!ta.quiet && !big && (day === today || day === plus(today, 1)) /* 晚上来的看的是明天，也要问得到（05h-2） */ && <Together name={ta.name} today={today} once />}
      {outs && !went && <p><small>{tidy(outs)}</small></p>}
      {!acts && <p>{change}</p>}
      </>}
      {(may || went) && (went ? <p role="status"><small>{tidy(`记下了。${outs}`)}</small></p> : <div className="shun-ask"><b>{tidyUser(`今天和${ta.name}出去了吗？`)}</b><div className="shun-btns"><button type="button" onClick={() => { if (putTa({ ...ta, out: [...(ta.out ?? []), today] })) setWent(true); }}>去了</button><button type="button" onClick={() => { putAsk('出去', today); setNo(true); }}>没有</button></div></div>)}
    </section>
  );
}
