/**
 * 书上没有、也不拿别的事来评等级的三件：辞职（N20-1）、老店老厂年后开工（N21-1）、年前放假收工（34h-2）。
 * 只给一张短单子，不进月历、不评上吉大凶；定下来存成自己的一条（不带事项），后面的提醒、倒数、办完都照自己的叫法说。
 */
import { useEffect, useState } from 'react';
import { doneOnce, OWN } from '../domain/after';
import { nowClock } from '../domain/almanacShared';
import { inSpan, type Off, type Span } from '../domain/spanBits';
import { bigAvoid, careOf, dayOf, lunarMd, mdOf, occurrences, plus, swapSay, weekOf } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import { isOfficeDay, publishedHoliday } from '../domain/holidayTables';
import { guonian } from '../domain/guonian';
import { nextSpring } from '../domain/nearBest';
import { seasons } from '../domain/season';
import { zuoqi } from '../domain/zuoqi';
import { fetchMonth, fetchOften } from '../services/api';
import { FAMILY_HASH, addFamily, cleanName, useFamily } from '../services/family';
import { answerOf, oldDay, putAsk, useOpen } from '../services/homeLine';
import { calIn } from '../services/nextAsk';
import { chongSay, deathDay } from '../services/homePlan';
import { holidayDefault } from '../services/holidayRegion';
import { gzFor, jiaNames, leadBirth, meBirth, useJia } from '../services/jia';
import { pickDefaults } from '../services/pickArgs';
import { comingDates, daysTo, graveless, keepDates, type Coming } from '../services/picked';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { turnOn } from '../services/remindStore';
import { useRemote } from './common';
import { DateBox } from './DateBox';
import { Dropped, type Gone } from './Dropped';
import { DoneAsk, DoneEarly, NextThing, PrepList, RemindMe } from './NextThing';
import { cutNw, tidy, tidyUser } from './tidy';
import './next.css';

interface Row { d: string; name: string; more: string }
const RANK = ['上吉', '次吉', '平', '凶', '大凶'];
/** 这几天开市有没有平以上的；没有就照老习俗排，页面照实说（N35-2）。 */
export const anyOpen = (days: { tier: string }[]) => days.some((x) => !x.tier /* 还没取到 */ || /吉|平/.test(x.tier));
/** 老店老厂年后开工，初四到初八（和月历、过年安排同一段，D-0037 Q7）排先后：冲主事人的去掉，再按黄历开市的等级，同一等级初六、初八在前（老习俗），再看早晚。几天开市都不好的，照老习俗：初六、初八在前。 */
export function kaigongRows(days: { date: string; tier: string }[], spring: string, chong: (d: string) => boolean): Row[] {
  const n = (d: string) => daysTo(d, spring) + 1, rank = (t: string) => (RANK.indexOf(t) + 1 || 6), fav = (d: string) => (n(d) === 6 || n(d) === 8 ? 0 : 1);
  const ok = anyOpen(days);
  return days.filter((x) => !chong(x.date)).sort((a, b) => (ok ? rank(a.tier) - rank(b.tier) : 0) || fav(a.date) - fav(b.date) || a.date.localeCompare(b.date))
    .map((x) => ({ d: x.date, name: `正月初${'四五六七八'[n(x.date) - 4]}`, more: [fav(x.date) ? '' : '老习俗多在这天', /吉/.test(x.tier) ? `黄历开市：${x.tier}` : ''].filter(Boolean).join('，') }));
}
/** 年前放假收工：尾牙到小年前后的几天（多在什么时候放是习惯，不是吉凶），冲主事人的去掉；离除夕几天，路远的好打算。 */
export const shouRows = (today: string, eve: string, chong: (d: string) => boolean): Row[] => Array.from({ length: 15 }, (_, i) => plus(eve, i - 14)).map((d) => ({ d, l: lunarMd(d).d }))
  .filter(({ d, l }) => [16, 20, 23, 24, 26, 28].includes(l) && d >= today && d < eve && !chong(d))
  .map(({ d, l }) => ({ d, name: { 16: '尾牙', 23: '北方小年', 24: '南方小年' }[l] ?? `腊月${l === 20 ? '二十' : `廿${'六七八'[l - 26]}`}`, more: [l === 16 ? '收工饭多在这天请' : '', `离除夕 ${daysTo(eve, d)} 天`].filter(Boolean).join('，') }));
/** 两周里（他说了哪几天的，就那几天里）的上班日，去掉冲家里人的，和当天首页会说「大事避开」的（N20-C）。 */
export const quitRows = (today: string, chong: (d: string) => boolean, days = Array.from({ length: 14 }, (_, i) => plus(today, i + 1))): Row[] => days
  .filter((d) => isOfficeDay(d, publishedHoliday(d, holidayDefault() || 'cn')) && !chong(d) && !bigAvoid(d)).map((d) => ({ d, name: '', more: '' }));

/** 排完一下就记进「家里的日子」（N26-6：排好了首页还是「今天宜买房」，要去「我的」再填一遍）；记过的一直写在这儿，提醒没开的随时能开。 */
export function KeepJi({ death, who }: { death: string; who: string }) {
  const had = useFamily().find((x) => x.kind === 'ji' && x.from === death);
  const [err, setErr] = useState(''), [asked, setAsked] = useState(0);
  if (had) return <div className="next-thing is-sang"><p role="status">{tidyUser(`${had.name}的${plus(death, 100) > nowClock().day ? '头七到七七、百日、每年的忌日都' : '忌日'}记下了，快到时今日页会提醒。`)}<a className="dj-inline" href="#/wode">去看<span className="go" aria-hidden="true"> ›</span></a></p><RemindMe key={asked /* 刚记下时手机还在问，答完再看一次开没开（N26f-4） */} kind="birth" /></div>;
  const what = plus(death, 100) > nowClock().day ? '记下这些日子' : '记下每年忌日'; // 做七、百日都过了的，往后只剩每年忌日
  const save = () => { if (addFamily([{ kind: 'ji', name: cleanName(who) || '亲人', ...lunarMd(death), from: death }])) { if (hasNativeBridge()) void turnOn({ birth: true }).then(() => setAsked((n) => n + 1)); } else setErr(NO_SAVE); };
  return <div className="next-thing is-sang"><div className="home-acts"><button type="button" className="is-main" onClick={save}><span>{cutNw(`${what}，${hasNativeBridge() ? '到时说一声' : '快到时提醒'}`)}</span></button></div>{err && <p role="alert">{tidy(err)}</p>}</div>;
}

/** 做七排期点进来的那天：日子是定的，不推别的天、不推会员；几点好、备什么、放日历还是那一套（N26-8）。 */
export function QiDay({ label, date, today }: { label: string; date: string; today: string }) {
  // 这天到时说不说，跟着「家里的日子」：没记下的先记，光开「定好的日子」那个开关不会响
  const fam = useFamily();
  const from = [...fam.flatMap((x) => (x.kind === 'ji' && x.from ? [x.from] : [])), deathDay() ?? ''].find((d) => d && zuoqi(d).some((z) => z.label === label && z.date === date));
  const ji = /忌日$/.test(label); // 家里记的每年的忌日，也走这一页
  // 农历几月初几、第几周年、第几天：和「家里的日子」「做七排期」同一处算
  const occ = fam.flatMap((x) => (ji && x.kind === 'ji' ? occurrences(x, date) : [])).find((o) => o.date === date), qi = from ? zuoqi(from).find((z) => z.date === date) : undefined, left = daysTo(date, today);
  const year = label === '周年' ? '满一年' : label === '三周年' ? '满三年' : ''; // 周年按农历算，不报第几天（盲审五 w51m-2）
  const sub = [occ?.lunar ? `农历${occ.lunar}` : year && `农历${occurrences({ id: '', kind: 'ji', name: '', ...lunarMd(date) }, date)[0].lunar}`, occ?.note ?? '', year, year ? qi?.note?.split('；')[1] ?? '' : !ji && qi ? `过世当天算第一天，这是第 ${qi.day} 天` : '', left > 0 ? `还有 ${left} 天` : left ? '' : '就是今天'].filter(Boolean).join('，');
  // 碰上清明、中元、冬至这些祭祖的节，也说一声；上坟的节把上坟要带的一起列（盲审五 w54m-8）
  const fest = seasons(date, true).find((s) => s.date === date && /祭祖|祖先|扫墓/.test(s.what));
  const care = left < 0 ? [] : careOf({ sang: true, title: label, note: occ?.note }, undefined, !left).map(graveless(date)); // 几点上香下面那句说
  return (
    <section className="next-thing own-days is-card is-sang" aria-label={label}>
      <h3>{tidy(`${dayOf(date, today)}（${weekOf(date)}）`)}{sub && <small>{tidy(sub)}</small>}</h3>
      <p>{tidy(ji ? '忌日的日子是定的，照常办，不用另挑。' : year ? '日子按农历过世那天算，是定的，照常办，不用另挑。' : '日子按过世那天数，是定的，照常办，不用另挑。')}{fest && tidy(`这天也是${fest.name}，${fest.what.split('。')[0]}，照习俗当天办就好。`)}</p>
      {care.length > 0 && <p>{tidyUser(`${care.join('。')}。`)}</p>}
      {date >= today && <NextThing name={label} date={date} today={today} event="jisi" sang hash="#/tuisuan/zuoqi" remind={from ? <KeepJi death={from} who="" /> : null} noCal={ji} />}
      {fest && /扫墓/.test(fest.what) && (left > 0 || (!left && nowClock().h < 18)) && <><h3>{tidy('去上坟的')}</h3><PrepList name="扫墓" event="saomu" date={date} today={today} /></>}
      <div className="go-rows">
        {ji ? <a href={FAMILY_HASH}>家里的日子<span className="go" aria-hidden="true"> ›</span></a> : <a href="#/tuisuan/zuoqi">回做七排期<span className="go" aria-hidden="true"> ›</span></a>}
        {/* 这天另有别的事要看的，不走进死胡同（D-0047 第 89 条） */}
        <a href={`#/today?d=${date}`}>{tidy('这天另外拜神、祈福的，看这天的宜忌')}<span className="go" aria-hidden="true"> ›</span></a>
      </div>
    </section>
  );
}

export function OwnDays({ name, today, calDay = '', span = null, off = null, miss = '' }: { name: string; today: string; /** 他说的那几天、要避开的、按不上的（「2027年3月辞职」） */ span?: Span | null; off?: Off | null; miss?: string; /** 从手机日历点回来的那天：地址在这块载入前就换掉了，由选日子页给（r18c-5） */ calDay?: string }) {
  const [jia] = useJia();
  const quit = name === '辞职', shut = name === '放假收工', eve = shut ? ((e) => (e > today ? e : guonian(plus(today, 16)).eve /* 过着年的，看下一个年 */))(guonian(today).eve) : '', my = meBirth(jia) ?? leadBirth(jia) /* 拿手机的是妻子的，看她的，不拿丈夫的说「不冲你」（盲审七） */, born = !!my, you = meBirth(jia) || !my ? '你' : jiaNames(jia)[my === jia.birth ? 0 : 1];
  const spring = quit || shut ? '' : nextSpring(today);
  const mine = useOpen(today).filter((x) => x.name === name && !x.event);
  const past = comingDates('').filter((x) => x.name === name && !x.event && x.date >= plus(today, -60) && (x.date < today || answerOf(x)) && answerOf(x) !== 'moved').pop();
  const [sel, setSel] = useState('');
  // 从手机日历里那条点回来，这台设备上没有了的：照定好的样子说，能再定一次（r34-A）
  const cal = calDay >= today ? calDay : '';
  const [swap, setSwap] = useState(() => /[?&]huan=/.test(location.hash) /* 「我的」里点「换一天」来的 */);
  // 点了「换一天」，定好的那张卡换成短单子：单子的开头要是跑到屏幕上面去了，带回来（同选日子顶上那张卡）
  useEffect(() => { const h = swap ? document.querySelector('.alm-picked') : null; if (h && h.getBoundingClientRect().top < 64) h.scrollIntoView?.({ block: 'start' }); }, [swap]);
  const [more, setMore] = useState(false);
  const [fin, setFin] = useState<Coming | null>(null);
  const [err, setErr] = useState('');
  const [gone, setGone] = useState<Gone | null>(null);
  const [sealed, setSealed] = useState(''); // 刚定的那一下盖个「定」字，和别的事一样
  // 只有冲自己的才去掉；冲家里别人的照列，写明谁避一避（r18c-1：填了妈的生日，初八就悄悄不见了）
  const myZhi = gzFor(jia, my)?.[1], chong = (d: string) => !!myZhi && CHONG(dayGz(d)[1]) === myZhi;
  const four = spring && plus(spring, 3);
  const tiers = useRemote(four ? `kaigong:${four}|${JSON.stringify(jia)}` : null, async () => {
    const { couple, zhu } = pickDefaults('kaiye', jia, today);
    return (await fetchOften(four, 5, [{ e: 'kaiye', couple, zhu }])).days.map((x) => ({ date: x.date, tier: x.tiers[0]?.tier ?? '' }));
  }).data;
  // 他说了哪几天的，在那几天里挑；一段太长的看头两个月
  const asked = quit && span && span.to > today ? Array.from({ length: 62 }, (_, i) => plus(span.from > today ? span.from : plus(today, 1), i)).filter((d) => inSpan(span, d) && (!off || off.ok(d))) : [];
  // 首页写「大事都不宜」的那几天和这里同一份月历（r24h-1：这里说都去掉了，头一个推的就是）
  const month = useRemote(quit ? `quit:${today}:${asked[0] ?? ''}:${asked.at(-1) ?? ''}` : null, async () => (await Promise.all([...new Set([today, plus(today, 14), ...asked].map((d) => d.slice(0, 7)))].map((m) => fetchMonth(m)))).flat().filter((c) => c.baishi).map((c) => c.date)), bad = month.data;
  const skip = (d: string) => chong(d) || !!bad?.includes(d), inAsk = quit && (bad || month.error) ? quitRows(today, skip, asked) : [];
  const rows = quit ? (!bad && !month.error ? [] /* 还没取到，先不列：列了又抽走一行 */ : inAsk.length ? inAsk : quitRows(today, skip)).slice(0, 6) : shut ? shouRows(today, eve, chong) : four ? kaigongRows((tiers ?? Array.from({ length: 5 }, (_, i) => ({ date: plus(four, i), tier: '' }))).filter((x) => x.date >= today), spring, chong) : [];
  const good = anyOpen(tiers ?? []) || !tiers;
  const hit = !!four && Array.from({ length: 5 }, (_, i) => plus(four, i)).some((d) => d >= today && chong(d)); // 一天都没去掉的，不说「去掉了」（N21f-7）
  // 每天几点开门，和过年安排同一处取（N21f-3、N02f-5）
  const at = shut ? shouRows(today, eve, () => false).map((x) => x.d) : four ? Array.from({ length: 5 }, (_, i) => plus(four, i)) : [];
  const hrs = useRemote<Record<string, string | undefined>>(at.length ? `kaiat:${at[0]}|${JSON.stringify(jia)}` : null, async () => { const { hourSay } = await import('../services/homePlan'); return Object.fromEntries(await Promise.all(at.map(async (d) => [d, await hourSay({ name, date: d }).catch(() => undefined /* 没取到，不当成没有好钟点 */)] as const))); }).data;
  // 自己填的日子也当场给钟点、写明调休（盲审七 y57f-11）；没有好钟点的照实写（y57f-10）
  const own = sel && !quit && !at.includes(sel) ? sel : '', noHr = '这天没有特别好的钟点，照平常的时间就行';
  const ownHr = useRemote<{ h: string }>(own ? `kaiat:${own}|${JSON.stringify(jia)}` : null, async () => ({ h: await (await import('../services/homePlan')).hourSay({ name, date: own }) })).data;
  const save = (d: string) => {
    if (!keepDates(name, [{ name, date: d, hash: `#/pick?e=${OWN[name]}&n=${encodeURIComponent(name)}&d=${d}` }])) return setErr(NO_SAVE);
    // 换一天：别处记着的旧那份一起去掉；旧的放进过手机日历的，记着叫他删（34h-1）
    const was = mine.filter((x) => x.date !== d), left = was.find(calIn)?.date ?? was.map(oldDay).find(Boolean);
    was.forEach((x) => x.drop());
    if (left && left !== d) putAsk(`旧|${name}|${d}`, left);
    setErr(''); setSel(''); setSwap(false); setSealed(d);
  };
  if (fin) return <DoneEarly item={fin} today={today} close={() => setFin(null)} />;
  const it = mine[0], left = it ? daysTo(it.date, today) : 0;
  if (gone && !mine.length) return <section className="pick-fixed" aria-label="取消了的日子"><Dropped x={gone} today={today} again={() => setGone(null)} /></section>;
  if (it && !swap) return (
    <section className="pick-fixed" aria-label="已定的日子">
      <h3>{tidyUser(`${name}已定 ${dayOf(it.date, today)}（${weekOf(it.date)}）`)}</h3>
      <i className={`pick-stamp${sealed === it.date ? ' is-new' : ''}`} aria-hidden="true">定</i>
      <p>{left > 1 ? <span className="pick-left">{'还有 '}<b>{left}</b>{' 天。'}</span> : left ? '就是明天。' : '就是今天。'}</p>
      <NextThing name={name} date={it.date} today={today} hash={it.hash} />
      <p className="pick-small"><button type="button" className="dj-inline" onClick={() => setFin(it)}>{`${name}：已经办完了`}</button><button type="button" className="dj-inline" onClick={() => setSwap(true)}>换一天</button><button type="button" className="dj-inline" onClick={() => { setGone({ ...it, cal: calIn(it) && !hasNativeBridge() }); it.drop(); }}>取消定日</button></p>
    </section>
  );
  if (!it && past && !more) return <><DoneAsk item={past} today={today} /><p className="alm-state">{tidy(`${doneOnce(name, false, past.event)?.[2] ?? '还要再挑的'}，点`)}<button type="button" className="dj-inline" onClick={() => setMore(true)}>再挑一天</button></p></>;
  const pick = sel && <div className="next-thing">
    <p role="status">{tidyUser(`${rows.some((r) => r.d === sel) ? '' /* 就在那一行底下，日子不再说一遍 */ : `${dayOf(sel, today)}（${weekOf(sel)}）${chongSay(sel, today) ? `，${chongSay(sel, today)}` : ''}。`}${quit ? `${isOfficeDay(sel, publishedHoliday(sel, holidayDefault() || 'cn')) ? '' : `这天${/[六日]/.test(weekOf(sel)) ? weekOf(sel) : '放假'}，不上班，要当面说的挑上班日。`}${bad?.includes(sel) ? '老黄历上这天大事不宜，在意的换一天。' : ''}${isOfficeDay(sel, publishedHoliday(sel, holidayDefault() || 'cn')) ? '哪天提都行，挑领导不忙的时候当面说。' : ''}` : shut ? '定了就早点告诉大家，好买票。' : rows.some((r) => r.d === sel) ? '' /* 顶上说过照习俗开就好，不每天再说一遍（盲审七 y34f-23） */ : '老厂老店复工，书上说的是新开张，不算你这种，这天照开。'}${sel && !quit && publishedHoliday(sel, holidayDefault() || 'cn')?.work ? '这天调休上班。' : ''}${own && ownHr ? `${ownHr.h || noHr}。` : ''}`)}</p>
    <div className="home-acts"><button type="button" className="is-main" onClick={() => save(sel)}>{it ? swapSay(sel, today) : '就定这天'}</button></div>
  </div>;
  return (
    <section className="next-thing own-days is-card" aria-label={`${name}挑哪天`}>
      {it && <p className="alm-state" role="status">{tidyUser(`${name}还定在${dayOf(it.date, today)}（${weekOf(it.date)}）。在下面另挑一天，点了「换成」才换。`)}<button type="button" className="dj-inline" onClick={() => { setSel(''); setSwap(false); }}>不换了</button></p> /* 和别的事换日子同一句（34h-1） */}
      {cal && !it && !past && <><p role="status">{tidyUser(`手机日历里定的是${dayOf(cal, today)}（${weekOf(cal)}），这台设备上没有存着。`)}</p><div className="home-acts"><button type="button" className="is-main" onClick={() => save(cal)}>再定一次</button></div></>}
      <p>{tidy(quit ? `书上没有辞职这一条，哪天提都行。想图个顺，挑个领导不忙的上班日。${[born && `冲${you}的`, bad && '不太合适的' /* 老黄历写大事不宜的几天也在里头，别处推过（盲审六 x55f-D2） */].filter(Boolean).join('、').replace(/.$/, '$&去掉了，')}${miss ? `「${miss}」按不上，没管这一条。` : ''}${rows.length ? (inAsk.length ? `${span!.say}有：` : asked.length ? `${span!.say}没有合适的上班日，这两周有：` : '这两周有：') : '正在看这两周…' /* 还没取到时不留一句「有：」下面空着 */}` : shut ? `书上没有放假收工这一条，不分吉凶，看大家哪天走得了。厂里、店里多排在尾牙到小年前后${born ? `，冲${you}的那天去掉了` : ''}；除夕是${mdOf(eve)}（${weekOf(eve)}）。${rows.length ? '' : '离除夕没几天了，哪天放都行。'}` : good ? `年后开工多在初四到初八，照老习俗开就好。${born ? (hit ? `冲${you}的那天去掉了，` : `这几天都不冲${you}，`) : ''}先后是这样排的：黄历开市好的在前，同样好的初六、初八在前。` : `年后开工多在初四到初八。黄历上这几天开市都不算好，老店老厂照习俗开就好，初六、初八开的人最多。${born ? (hit ? `冲${you}的那天去掉了。` : `这几天都不冲${you}。`) : ''}`)}</p>
      <ul className="home-rows">{rows.map((r, i) => <li key={r.d}>
        <button type="button" className="home-open" aria-pressed={sel === r.d} onClick={() => setSel(r.d)}><span><b>{tidy([r.name, `${dayOf(r.d, today)}（${weekOf(r.d)}）`].filter(Boolean).join('，'))}</b>{(r.more || hrs || (!quit && !shut && !i) || chongSay(r.d, today)) && <small>{tidy([!quit && !shut && !i && good && '头一个看这天', r.more, hrs?.[r.d] === '' ? '没有特别好的钟点' : hrs?.[r.d], chongSay(r.d, today)].filter(Boolean).join('，'))}</small>}</span><small>看这天</small></button> {/* 整行都点得开（r24i-7） */}
        {sel === r.d && pick}
      </li>)}</ul>
      <div className="home-form"><label><span>{tidy('别的日子，自己填')}</span><DateBox type="date" min={today} value={rows.some((r) => r.d === sel) ? '' : sel} onChange={(e) => setSel(e.target.value >= today ? e.target.value : '')} /></label>{!rows.some((r) => r.d === sel) && pick}</div>
      {err && <p role="alert">{tidy(err)}</p>}
      <div className="go-rows">
        {!born && <a href={`#/today?jia=1&back=${encodeURIComponent(location.hash)}`}>{tidy('填上生日，冲你的那天替你去掉')}<span className="go" aria-hidden="true"> ›</span></a>}
        {quit ? <a href="#/pick?e=shangren">新工作哪天入职<span className="go" aria-hidden="true"> ›</span></a> : shut ? <a href={`#/pick?e=kaiye&n=${encodeURIComponent('年后开工')}`}>{tidy('年后哪天开工，也先看好')}<span className="go" aria-hidden="true"> ›</span></a> : <a href={`#/pick?e=kaiye&m=${(spring || today).slice(0, 7)}`}>{tidy('新店头一次开张，另外挑')}<span className="go" aria-hidden="true"> ›</span></a>}
      </div>
    </section>
  );
}
