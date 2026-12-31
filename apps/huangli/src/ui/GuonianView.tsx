/** 过年安排（#/guonian，D-0042 第六节）：腊八到元宵每天做什么、年前哪几天宜办事；加到日历、发给家人。免费，按需加载。 */
import { useState } from 'react';
import { nianLocal, nowClock } from '../domain/almanacShared';
import { eveHome } from '../domain/callHome';
import { leftSay } from '../domain/countdown';
import { leftOf } from '../domain/drive';
import { shareBase, whoseClock } from '../domain/calendarShare';
import { gap, mdOf, weekOf } from '../domain/familyDays';
import { follow } from '../domain/lang';
import { HOW, guonian, guonianText, rowSay } from '../domain/guonian';
import { jieHash, jieKey, jieNote } from '../domain/jieQuotes';
import { eveFar, inMourning } from '../domain/season';
import { eventState } from '../services/homeLine';
import { beforeDays, beforeOf, beforeSay, beforeTop, guonianIcs, justCut, nianPut } from '../services/guonian';
import { abroad, abroadCalOf, abroadHair, abroadPut } from '../services/abroad';
import { mournYear } from '../services/family';
import { dayHours, hourTaken, homeAll } from '../services/homePlan';
import { hoursFor } from '../services/hours';
import { useJia } from '../services/jia';
import { useRemind } from '../services/remind';
import { putAsk } from '../services/homeLine';
import { AbroadYear, Fold, HEAD } from './AbroadYear';
import { CalendarButton } from './AddToCalendar';
import { useRemote } from './common';
import { copyWords, shareCard } from './dianji/toolShare';
import { JieYuan } from './JieMore';
import { endR, tidy, tidyUser, withGo, toldAs } from './tidy';
import { ZaoPick } from './ZaoPick';
import './next.css';

/** 「7–11」不从中间折行。 */
const whole = (s: string) => s.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2').replace(/只有/g, '只\u2060有'); // 繁体 320 宽会断成「只｜有」
const LINK = () => `${shareBase()}#/guonian`;
/** 国内才用得上的几天：请员工、回娘家、开市、拜天公。人在国外的收成一行（r08h-6：「整张是尾牙、回娘家、开市」）。 */
const HOME = new Set(['weiya', 'nian28', 'chuer', 'chusan', 'chuwu', 'chuqi', 'kaigong', 'chujiu']);

export function GuonianView() {
  const today = nowClock().day;
  const [jia] = useJia();
  const g = guonian(today, useRemind().zao);
  // 家里这一年有白事的，贴红、拜年各地讲究不同（N26f-2、N26g-2）
  const mourn = mournYear(g.spring), rows = g.rows.filter((s) => s.date >= today).map((s) => (mournYear(s.date) ? inMourning(s) : s)).map((s, i, xs) => (s.key === 'xiaonian2' && xs[i - 1]?.key === 'xiaonian' && !/[?&]k=xiaonian2/.test(location.hash) ? { ...s, what: '南方多在这天（廿四）送灶，做法和前一天一样；北方多在这天扫房子。' } : s)); // 上一条刚说过送灶、谢灶，这条不重说；单独放最上面的写全 // 逐天问，和提醒、今日页同一个算法（services/homePlan.ts myFests）
  const got = useRemote<Record<string, string | undefined>>(`guonian:${today}:${JSON.stringify(jia)}`, () => dayHours(rows.map((s) => s.date))); // 远近的日子同一处算，冲自己的钟点一样扣掉（N21f-1）
  // 自己那天定了事、已经说了钟点的，这里不说另一个（N22-4）
  const taken = hourTaken(today), hoursOf = (all: Record<string, string | undefined> = {}) => Object.fromEntries(Object.entries(all).filter(([d]) => !taken.has(d)).map(([d, h]) => [d, d === today && h ? leftOf(h, nowClock().h) /* 今天的，过了的钟点不写，和首页一样（32h-4） */ : h])), hours = hoursOf(got.data ?? undefined);
  // 从日历哪条点进来的，那件放最上面（34h-3：响的是尾牙，点开先看到理发、搬家）；日历里当然有，手机里存的被清掉了也不再请他放一遍
  const q = new URLSearchParams(location.hash.split('?')[1] ?? ''), cal = q.get('from') === 'cal', top = rows.find((s) => s.key === q.get('k'));
  // 一周做一件那张：在国外的都有；国内的搜「一个人过年」（?solo=1）进来就记住
  const y = g.spring.slice(0, 4), [solo] = useState(() => /[?&]solo=1/.test(location.hash) && nianLocal() && (abroadPut(y, 'solo', 'x'), true)), [, tick] = useState(0), hair = useRemote<{ d?: string }>(`nianhair:${today}:${JSON.stringify(jia)}`, async () => ({ d: abroad(today, solo) && await abroadHair(today) })).data?.d, sheet = abroad(today, solo, hair), away = !nianLocal(), redo = () => tick((n) => n + 1);
  const [msg, setMsg] = useState(''), [had, setHad] = useState(() => { if (cal) putAsk('历年', g.spring.slice(0, 4)); return nianPut(g); }); // 放过的不再放第二份（37f-3）
  const clock = rows.some((s) => hours[s.date]) ? whoseClock(g.spring, '') : '';
  const send = async () => {
    const text = follow([guonianText(rows, hours, clock), mineH && `（${mineH}）`].filter(Boolean).join('\n'));
    if (navigator.share) try { return await navigator.share({ text, url: LINK() }); } catch (e) { if (e instanceof Error && e.name === 'AbortError') return; }
    setMsg(await copyWords(`${text}\n${LINK()}`));
  };
  const mineH = hoursFor([...'子丑寅卯辰巳午未申酉戌亥'].map((zhi) => ({ zhi })), jia).off.length ? '钟点按我家调过，别人家不一样' : ''; // 盲审七 y48f-13
  // 一屏截不下的，给一张长图（r33-30-5）
  const image = () => shareCard({ tool: '过年安排', list: true, big: `${g.spring.slice(0, 4)}年春节`, sub: `大年初一${mdOf(g.spring)}（${weekOf(g.spring)}）${clock && `，${clock}`}${mineH && `，${mineH}`}`, lines: rows.map((s) => `${mdOf(s.date)}（${weekOf(s.date)}），${s.name}：${rowSay(s, hours[s.date])}`), file: '过年安排', qr: { url: LINK(), caption: '扫码看过年安排' } });
  // 碰上忌日、做七的，那天先说这件（N26-1）
  const sang = new Map(homeAll(today, jia).filter((h) => h.sang).map((h) => [h.date, h.title]));
  const left = gap(g.spring, today);
  const rest = rows.filter((s) => s !== top), main = away ? rest.filter((s) => !HOME.has(s.key)) : rest, zao = main.map((s) => s.key.startsWith('xiaonian')).lastIndexOf(true); // 「家里哪天送灶」紧跟着小年那两行问
  const how = (s: (typeof rows)[number]) => (s === top ? s.key.replace('2', '') : s.key); // 南方小年单独放最上面时，摆什么跟着它
  // 书里那一句（r26、r28：过年前写稿，要的是出处）；小年南北两天只写头一天，家里头一年有白事的除夕、初一不写
  const book = (s: (typeof rows)[number]) => (s.mourn || (s.key === 'xiaonian2' && s !== top && rows.some((x) => x.key === 'xiaonian')) ? undefined : jieKey(s.name));
  const list = (xs: typeof rows, on?: boolean) => (
    <ul className={`home-rows${on ? ' is-on' : ''}`}>{xs.map((s) => (
      <li key={s.key}><span>{s === top ? <span>{tidy(`${mdOf(s.date)}（${weekOf(s.date)}）`)}</span> : <span className="guonian-day"><b>{tidy(s.name.replace(/^正月(?=初.，)/, '') /* 「初九，拜天公」：和日期留在一行（App 超大 039-5） */)}{/* 节日名都不当链接：有的能点有的不能，长得不一样（111）；整页古书的在下面点开以后 */}</b><span>{endR(`${mdOf(s.date)}（${weekOf(s.date)}）`)}</span></span>}{sang.has(s.date) && <small>{tidyUser(`这天也是${sang.get(s.date)}，先上香，再过节。`)}</small>}<small>{tidy(whole(rowSay(s, hours[s.date])))}</small>{s.key === 'chuxi' && eveHome(s.date) && <small>{tidy(`${eveHome(s.date)}。`)}</small>}{((say) => (say || book(s)) && <details className="nian-more"><summary>{withGo([say && (/摆什么/.test(say) ? '摆什么' : '老做法'), book(s) && '古书里怎么写'].filter(Boolean).join('、'))}</summary>{say && <small>{tidy(say)}</small>}{book(s) && <small className="jie-yuan"><JieYuan k={book(s)!} /></small>}{book(s) && <small><a href={jieHash(book(s)!)}>{withGo(`古书里的${book(s)}`)}</a></small>}</details>)(!(mourn && s.key === 'chuwu') /* 家里有白事的不提放鞭炮 */ && HOW[how(s)]) /* 习俗、几点先看见；摆什么、古文点开再看（a039、a111） */}</span></li>
    ))}</ul>
  );
  return (
    <div className="home-days guonian">
      <h1>过年安排</h1>
      <p>{tidy(left > 0 ? `${g.spring.slice(0, 4)}年大年初一是${mdOf(g.spring)}（${weekOf(g.spring)}），还有 ${left} 天。` : `过年好。${rows.length > 1 ? '元宵以前还有这些日子。' : ''}`)}</p>
      {sheet && !sheet.off && <AbroadYear x={sheet} today={today} redo={redo} />}
      {q.get('k') === 'far' && today < g.eve && <p>{tidy(eveFar(away))}</p>}
      {top && <section className="home-days is-card"><h2>{tidy(leftSay(top.name, gap(top.date, today), true))}</h2>{list([top])}{top.key.startsWith('xiaonian') && <ZaoPick />}</section>}
      {today < g.eve /* 除夕当天从日历点进来，先看除夕那段（r08h-4） */ && gap(g.eve, today) < 40 && <Before today={today} eve={g.eve} jia={jia} />}
      <section className="home-days is-card">
        <h2>哪天做什么</h2>
        {mourn && <p>{tidy('家里有白事的头一年，有的地方不贴红春联、不出门拜年，先问家里长辈。')}</p>}
        {zao < 0 ? list(main) : <>{list(main.slice(0, zao + 1))}<ZaoPick />{list(main.slice(zao + 1), true)}</>}
        {main.length < rest.length && <Fold label="国内才用得上的几天">{list(rest.filter((s) => HOME.has(s.key)))}</Fold>}
        <p><small>{tidy('做什么照各地老习俗；摆什么、先拜谁，收进来的古书大多没写。和你家不一样的，照你家的老规矩来。')}</small></p>
        {(({ off }) => off.length > 0 && <p><small>{tidyUser(`这张表的钟点避开了${off.map((o) => `冲${o.who}的${o.zhi}时`).join('、')}${today < g.eve && gap(g.eve, today) < 40 ? '；最上面年前办事的钟点另算，没照这个避' /* 盲审四 v13m-2 */ : ''}${off.some((o) => o.zhi === '子') && rows.some((s) => s.key === 'chujiu') ? '；拜天公在前一晚 11 点以后，是照习俗的，不用避' /* 盲审七 y16f-4 */ : ''}。`)}</small></p>)(hoursFor([...'子丑寅卯辰巳午未申酉戌亥'].map((zhi) => ({ zhi })), jia)) /* 和没填这位的手机上写的不一样，说清为什么（App 实拍 19） */}
        <p><a href="#/renqing">{withGo(`${mourn ? '人情' : '红包'}记一笔：谁送了、我回了多少`)}</a></p>
        <div className="home-two">
        <div className="home-acts"><button type="button" className="is-main" onClick={() => void send()}>发给家人</button><button type="button" onClick={() => void image()}>存成图片</button></div>
        {!had && !(sheet && !sheet.off) && !mourn && gap(g.eve, today) > 35 && <p><small>{tidy('加到日历的比上面多一条：除夕前一个多月，提醒你开始准备。')}</small></p> /* 盲审四 v30f-低4 */}
        {had ? <p><small>{tidy('都加到日历了。')}</small><button type="button" className="dj-inline" onClick={() => setHad(false)}>再加一次</button></p> : <CalendarButton label="一次加到日历" name="过年安排" done={() => { putAsk('历年', g.spring.slice(0, 4)); }} days={async () => {
          // 点得快、钟点还没取到的，等一等再出文件，不然「拜土地公挑 7–9 点」就漏了。shortcut: 最多等 2.5 秒，再慢就不带钟点；文件漏钟点还有人提再改成先问
          const all = got.data ?? await Promise.race([dayHours(rows.map((s) => s.date)).catch(() => ({})), new Promise<Record<string, string | undefined>>((ok) => setTimeout(() => ok({}), 2500))]);
          return guonianIcs(g, rows, hoursOf(all), today, sheet && !sheet.off ? abroadCalOf(today, solo, hair) : undefined, (s) => book(s) && jieNote(book(s)!, shareBase()));
        }} />}
        </div>
        {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
      </section>
      {(!sheet || sheet.off) && <p><button type="button" className="dj-inline" onClick={() => { if (abroadPut(y, sheet ? 'off' : 'solo', sheet ? undefined : 'x')) { redo(); document.querySelector('.guonian > h1')?.scrollIntoView?.({ block: 'end' }); } }}>{withGo(sheet ? `${HEAD(sheet.solo)}，一周做一件` : '今年不回家过年，另有一张单子')}</button></p>}
    </div>
  );
}

/** 年前办事：理发列全（和选日子同一份），别的最多 4 天，近的在前，点了去选日子看那一天。 */
function Before({ today, eve, jia }: { today: string; eve: string; jia: Parameters<typeof beforeDays>[2] }) {
  const go = (e: string, d: string, nian = '') => <a className="alm-nw" href={`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`}>{withGo(`${mdOf(d)}（${weekOf(d)}${nian}）`)}</a>;
  const r = useRemote<Awaited<ReturnType<typeof beforeDays>>>(`guonian-before:${today}:${nowClock().h}:${JSON.stringify(jia)}`, () => beforeDays(today, eve, jia));
  return (
    <section className="home-days is-card">
      <h2>年前哪几天宜办事</h2>
      {r.data ? <ul className="home-rows">{beforeOf(today).map(([e, name]) => {
        const ds = r.data![e] ?? [], cut = e === 'titou' && justCut(today), { next, nurse } = eventState(e, today);
        if (next && next <= eve) return <li key={e}><span><b>{name}</b><span><a href={`#/pick?e=${e}&m=${next.slice(0, 7)}&d=${next}`}>{endR(`已定 ${mdOf(next)}（${weekOf(next)}）`)}</a></span></span></li>; // 定了的写已定，不再给最近的（N19f-7）
        return <li key={e}><span><b>{name}</b>{nurse && <span>{tidy(`先养着，能洗头了再理${ds.length ? '，到那时候可以：' : '。'}`)}</span>}{cut && <span>{tidy(`${mdOf(cut)}刚剪过${ds.length ? '，年前要再剪的：' : '，年前不用再剪。'}`)}</span>}{ds.length ? beforeTop(e, ds).map((d) => <span key={d.date}><a href={`#/pick?e=${e}&m=${d.date.slice(0, 7)}&d=${d.date}`}>{endR(`${mdOf(d.date)}（${weekOf(d.date)}）`)}</a><small>{tidy(whole(d.date === today && r.data!.now?.[e] /* 今天的写还剩哪几点，和首页一样（N34h-4） */ || beforeSay(d)))}</small></span>)
          : !cut && !nurse && <span>{tidy(e === 'titou' ? '除夕以前没有特别合适的，平常日子照常理。' : `除夕以前没有好日子，已定好的照常${e === 'banjia' ? '搬' : '去'}。`)}{e === 'chuxing' && r.data!.eveGo && <><br />{tidy(`除夕当天${r.data!.eveGo}；票买好了的照常走。看`)}{go(e, eve)}</>}{((d) => d && <><br />{tidy('年后最近的是')}{go(e, d, gap(d, eve) < 6 ? `，大年初${'一二三四五'[gap(d, eve) - 1]}` : '')}{r.data!.later?.[e] && <><br />{tidy('初五以后是')}{go(e, r.data!.later[e]!)}</>}</>)(r.data!.after?.[e])}</span>}</span></li>;
      })}</ul> : r.error ? <p className="alm-state is-error" role="alert">{tidy('没取到，可能是网络不好。')}<button type="button" onClick={r.retry}>重试</button></p> : <p role="status" className="leaf-wait is-load" style={{ minHeight: '36em', padding: 0, textAlign: 'left' }}>正在查…</p>}
    </section>
  );
}
