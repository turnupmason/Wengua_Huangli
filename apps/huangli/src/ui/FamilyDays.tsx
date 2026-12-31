/**
 * 家里的日子（D-0040 第六节，排第一）：农历生日、忌日、纪念日记一次，每年替你换成公历；一次加到日历五年；发给家人。
 * 只存在这台设备，记多少个都免费。带历法库，按需加载。
 */
import { useEffect, useRef, useState } from 'react';
import { nowClock, ymd } from '../domain/almanacShared';
import { bornSay, byLunar, careOf, dayOf, gap, isLunar, mdOf, yearsIn, LEADS, leadOf, lunarMd, lunarToSolar, occurrences, weekOf, type DayKind, type FamilyDay } from '../domain/familyDays';
import { cutText } from '../domain/cutText';
import { NAME_MAX, FAMILY_HASH, addFamily, cleanName, dropFamily, elderly, familyLink, hushed, putFamily, quietFamily, readFamily, sharedDays, useFamily, zhiOf } from '../services/family';
import { callIcs, callNext, callSay, callWhen, chongSay, familyAll, familyIcs, homeDays, inJia, jiaBirths, loadYan, sangHours, type HomeEntry } from '../services/homePlan';
import { dayCn, lunarOf, MON_CN } from '../domain/lunarLite';
import { follow } from '../domain/lang';
import { jiaKept, manyueDay, useJia } from '../services/jia';
import { putTa, useTa } from '../services/ta';
import { stays } from '../services/stays';
import { CalendarButton } from './AddToCalendar';
import { CallAgain, CallCal } from './CallCal';
import { useRemote } from './common';
import { graveless, keepDates, EVT, monthly, QUIET, readKept, useTick, type KeptDate } from '../services/picked';
import { moveAnswers, putAsk, readAsk, sangReady, skipLast } from '../services/homeLine';
import { calIn } from '../services/nextAsk';
import { readRemind } from '../services/remindStore';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { CrisisHelp } from './CrisisHelp';
import { fieldHelp } from '../domain/fieldHelp';
import { Heard, Hushed, Say, usePlain } from './Say';
import { DateBox } from './DateBox';
import { KeepAgain, KeepNote } from './KeepLine';
import { scrollBehavior } from './motion';
import { land } from './stay';
import { dropHund, keepHund } from './Nexts';
import { BabyDays, LunarMd, RemindMe } from './NextThing';
import { copyWords } from './dianji/toolShare';
import { Bad, drafts, useBad, useDraft } from './dianji/toolKit';
import { tidy, tidyUser, withGo, toldAs } from './tidy';
import { CallNote } from './CallNote';
import './next.css';

const KINDS: [DayKind | 'love', string][] = [['birth', '生日'], ['ji', '忌日'], ['wed', '结婚'], ['cert', '领证'], ['move', '搬家'], ['open', '开业'], ['god', '拜的神'], ['love', '在一起'], ['other', '别的']];
/** 发给家人先勾几个。 */
const SHARE_FIRST = 5;
const SELF = /^(?:我|我自己|自己|本人)$/;
const TOGETHER = /^(我们)?(在一起|恋爱)/; // 同 services/meet.ts bigDay
/** 办事地选了别处、两边不是同一天的，写明是照你这边算：同一页的除夕照办事地算，不写像差了一天（盲审六 x38m-2）。 */
const left = (d: string, today: string) => { const n = gap(d, today); return n < 0 ? '已经过了' : `${today === nowClock().day ? '' : '你这边'}${!n ? '就是今天' : n === 1 ? '明天' : `还有 ${n} 天`}`; };

/** 一行一个日子：下一次是公历哪天、农历几号、第几周年、周末提前过。点开：备什么、几点好、冲谁，能改过公历还是农历（30 天验收 r19-3、L04-2、r14-3）。 */
function Row({ x, today, yr, act, at = '', said }: { yr: (d: string) => string; x: Omit<FamilyDay, 'id'> & { id?: string }; today: string; act?: React.ReactNode; at?: string; /** 刚记下、刚改过的，话写在这一行底下 */ said?: React.ReactNode }) {
  const [, seen] = useState(0);
  // 周末提前过，先问那两天宜不宜请客（N05-2）
  useEffect(() => { let live = true; void loadYan([{ id: '', ...x }], today).then((n) => { if (live && n) seen((v) => v + 1); }); return () => { live = false; }; }, [x.kind, x.name, x.m, x.d, x.solar, today]); // eslint-disable-line react-hooks/exhaustive-deps -- 换了日子才重问
  const [o] = homeDays([{ id: '', ...x }], today);
  const [tap, setTap] = useState<boolean>();
  const open = tap ?? at === o.date;
  const hour = useRemote<string>(open && o.sang ? `home:${o.date}` : null, () => sangHours([o.date]).then((h) => { if (h[o.date] === undefined) throw new Error('net'); return h[o.date]!; }));
  // 才出生的宝宝，先到的是满月，不是一年后的生日（盲审四 v02m-4）
  const moon = x.kind === 'birth' && x.from && x.from.length === 10 && x.from <= today && today <= manyueDay(x.from) ? `${mdOf(manyueDay(x.from))}（${weekOf(manyueDay(x.from))}）满月，出生当天算第 1 天` : '';
  const says = open ? [...careOf(o, hour.data ?? undefined, o.date === today, new Date().getHours()).map(graveless(o.date)), chongSay(o.date, today, false, true)].filter(Boolean) : [];
  return (
    <li className={o.sang ? 'is-sang' : undefined} data-at={o.date}>
      <button type="button" className="home-open" aria-expanded={open} onClick={() => setTap(!open)}>
        <span><b>{tidyUser(o.title)}</b><span>{tidy(`${yr(o.date)}${mdOf(o.date)}（${weekOf(o.date)}），${left(o.date, today)}`)}</span>
          {(o.lunar || o.note) && <small>{tidy([o.lunar && `农历${o.lunar}`, o.note].filter(Boolean).join('，'))}</small>}
          {moon && <small>{tidy(moon)}</small>}{o.early && <small>{tidy(o.early)}</small>}</span><span className="home-turn" aria-hidden="true">›</span>
      </button>
      {said}
      {open && <div className="home-more">{says.map((s) => <p key={s}>{tidyUser(`${s}。`)}</p>)}<div className="home-acts"><a href={`#/today?d=${o.date}`}>看那天的黄历<span className="go" aria-hidden="true"> ›</span></a>{act && <span className="mine-acts">{act}</span>}</div></div>}
    </li>
  );
}

/** 人在国外的（32h）：下次给家里打电话是这边哪天几点，点开是国内那时几点、说什么，一点加到日历。 */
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
      {open && <div className="home-more"><p>{tidyUser(callSay(x))}</p><div className="call-go">{hasNativeBridge() ? <RemindMe kind={x.birth ? 'birth' : 'call'} day={x.birth ? undefined : x.on} one={/^大年/.test(x.why)} how="到点说一声" /> : <CallCal key={x.on} x={x} />}</div><div className="home-acts"><button type="button" className="is-quiet" onClick={() => { putAsk('call', 'x'); setOff(true); }}>不要这一行</button></div><CallNote put={!!readAsk()[callIcs(x).mark!]} /><div className="home-acts"><CallAgain x={x} today={today} /></div></div>}
    </li></ul>
  );
}

/** 填到一半切走，回来接着填（同合婚、起名）；存好、取消了才清。scope 记的是在改哪一个。 */
const DRAFT = 'jiaride';
export const KEPT_DRAFT = 'jiaride-gai';
/** 平常的叫法，不带第几周年：「婆婆的农历生日」「结婚纪念日」。 */
const callOf = (x: FamilyDay, today: string) => occurrences({ ...x, from: undefined }, today)[0].title;

/** was：点「改」进来的，原来记的先填好。kept：改的是「定好的日子」里自己记的那件（每月、只这一回）。 */
export function AddForm({ today, was, kept, done }: { today: string; was?: HomeEntry; kept?: KeptDate; done: (said: string, picked?: boolean, x?: Omit<FamilyDay, 'id'>, /** 改好以后叫什么 */ name?: string) => void }) {
  const [old] = useState(() => { // 原来那天，农历、公历两种写法都备着：改成过另一种的不用重填
    const md = was && (byLunar(was) ? was : was.from ? lunarMd(was.from) : undefined);
    return { m: md ? String(md.m) : '', d: md ? String(md.d) : '', y: was?.from ? String(lunarOf(was.from).y) : '', date: was?.from ?? '' };
  });
  const [f, setF] = useDraft(kept ? KEPT_DRAFT : DRAFT, {
    kind: (kept ? 'other' : was?.kind ?? (wantShen() !== null ? 'god' : wantJi() ? 'ji' : 'birth')) as DayKind,
    name: kept?.name ?? was?.name ?? cleanName(wantShen() ?? ''),
    // 生日过哪种：没点过的照称呼定，长辈农历，别人公历（D-0042 r14-3）；忌日是「记得哪种日期」，都按农历过
    way: (was && isLunar(was.kind) ? (was.solar ? '公历' : '农历') : undefined) as '农历' | '公历' | undefined,
    ...old, ...(kept ? { date: kept.date } : {}),
    often: (kept ? (kept.every ? '每月' : '只这一回') : '每年') as '每年' | '每月' | '只这一回', // 别的：每月一回的（交房租、还款）、只一回的，记进「定好的日子」
    love: (kept?.name ?? was?.name) === '在一起', // 点的是「在一起」：改名字时不跳去「别的」（盲审七 y13m-13）
    lead: was?.kind === 'other' ? was.lead ?? 3 : 0, // 没选过按名字猜
  }, kept ? `${kept.name}|${kept.date}` : was?.id);
  const { kind, name, way, m, d, y, date, often, lead } = f, { bad, fail, ok, at } = useBad();
  const put = (p: Partial<typeof f>) => { setF({ ...f, ...(!f.way && (p.m || p.d || p.y) ? { way: '农历' as const } : !f.way && p.date ? { way: '公历' as const } : {}), ...p }); ok(); }; // 先填了日子再写名字的，不跳去另一种（盲审三 t02m-9、盲审五 w02m-4）
  const plain = usePlain(name), month = kind === 'other' && often !== '每年';
  const sos = hushed(kind, name), self = sos && kind === 'ji' && !fieldHelp(name); // 给自己记忌日（mang5b）
  const lunar = isLunar(kind) && ((kind === 'god' ? '农历' : way) ?? (kind === 'ji' || !name.trim() || elderly(cleanName(name)) || /老伴/.test(name) /* 只管这张表先选哪种：「我家」里存着的不改 */ ? '农历' : '公历')) === '农历';
  const born = lunar && kind !== 'god' && m && d && /^(19|20)\d{2}$/.test(y) && Number(y) <= Number(today.slice(0, 4)) ? lunarToSolar(Number(y), Number(m), Number(d)) : '';
  const bareMd = !!was && !was.from && !byLunar(was);
  const save = () => {
    const n = cleanName(name);
    if (!n && (isLunar(kind) || kind === 'other')) return fail('name', kind === 'other' ? '给这个日子起个名字。' : kind === 'god' ? '写一下拜哪位。' : '写一下是谁。', lunar ? (!m || !d) && ['md', '选一下农历几月初几。'] : !bareMd && !date && ['date', month ? '选一下哪天。' : '选一下公历是哪天。'] /* 两栏都空，一次标出来 */);
    if (sos) return fail('name', '这句不存。是平常的日子，点上面那颗「照样写」。'); // 电话还在上面（盲测七乙：以前照存在本机，备份里带得出去）
    if (month) {
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(date)) return fail('date', '选一下哪天。');
      if (often === '只这一回' && date < today && date !== kept?.date) return fail('date', kept ? '这天已经过了，换一天。' : '这天已经过了。每年都要记的，上面选「每年」。');
      const had = readKept().next ?? [];
      if (kept && n !== kept.name && had.some((k) => k.name === n)) return fail('name', '已经记了一个同名的，换个叫法。');
      const cal = kept && (n !== kept.name || date !== kept.date || (often === '每月') !== !!kept.every) && calIn({ ...kept, date: kept.every ? monthly(kept.date, today) : kept.date });
      if (!keepDates('next', [...had.filter((k) => (kept ? k.name !== kept.name || k.date !== kept.date : k.name !== n)), { name: n, date, ...(often === '每月' ? { every: true as const } : {}) }])) return fail('save', NO_SAVE);
      if (kept && n !== kept.name) moveAnswers(kept.name, n);
      if (often === '每月' && !(kept?.every && date === kept.date)) skipLast(n, date, today);
      const on = often === '每月' ? monthly(date, today) : date;
      if (kept) return done(`改好了。${often === '每月' ? `每月 ${Number(date.slice(8))} 号，下一回` : ''}${dayOf(on, today)}（${weekOf(on)}）。${cal ? '手机日历里原来那条记得删掉，再加一次。' : ''}`, true, undefined, n);
      return done(`记好了。${n}，${often === '每月' ? `每月 ${Number(date.slice(8))} 号，下一回` : ''}${dayOf(on, today)}（${weekOf(on)}）。`, true);
    }
    let x: Omit<FamilyDay, 'id'>;
    if (lunar) {
      if (!m || !d) return fail('md', '选一下农历几月初几。');
      const same = !!was?.from && was.from <= today && m === old.m && d === old.d && y === old.y; // 只改了名字的，那天照旧（闰月生的不换算成平月）
      if (!same && y && !/^\d{4}$/.test(y)) return fail('y', '年份写四位数，比如 1950；不记得就空着。');
      if (!same && y && Number(y) < 1900) return fail('y', '1900年以前的换算不了。年份空着就行，日子照样能记。');
      const from = same ? was.from! : y ? lunarToSolar(Number(y), Number(m), Number(d)) : ''; // 年份先核过再换算：「0046」这样的不拿去算
      if (y && from > today) return fail('y', kind === 'ji' ? '这一天还没到。年份再看一下，不记得就空着。' : '这一天还没到。出生年份再看一下，不记得就空着。');
      x = { kind, name: n, m: Number(m), d: Number(d), ...(from ? { from } : {}) };
    } else if (bareMd && !date && kind !== 'ji') { // 没记过是哪一年的，不选就照原来几月几日
      x = { kind, name: n, m: was!.m, d: was!.d, ...(kind === 'birth' ? { solar: true as const } : {}), ...(kind === 'other' ? { lead: lead || leadOf(n) } : {}) };
    } else {
      if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date)) return fail('date', '选一下公历是哪天。');
      if (date > today && kind !== 'other') return fail('date', '这天还没到。这里记的是已经有的日子；要办的事去「选日子」，点「就定这天」。');
      x = { kind, name: n, ...(kind === 'ji' ? lunarMd(date) : { m: Number(date.slice(5, 7)), d: Number(date.slice(8)), ...(kind === 'birth' ? { solar: true as const } : {}) }), from: date, ...(kind === 'other' ? { lead: lead || leadOf(n) } : {}) };
    }
    if (was?.zhi && kind === 'birth' && !x.from) x.zhi = was.zhi; // 家人发来的带着属相
    if (!(was ? putFamily({ ...x, id: was.id }) : addFamily([x]))) return fail('save', NO_SAVE);
    if (was?.kind === 'other' && TOGETHER.test(was.name)) dropHund();
    const [o] = homeDays([{ id: '', ...x }], today);
    const h = TOGETHER.test(n) && kind === 'other' ? keepHund(date, today) : '';
    done(`${was ? '改好了' : '记好了'}，${h ? `满 100 天是${dayOf(h, today)}（${weekOf(h)}），每年这天快到了也说一声` : `${dayOf(o.date, today)}（${weekOf(o.date)}）`}。${isLunar(x.kind) ? `每年按${byLunar(x) ? `农历${MON_CN[x.m - 1]}月${dayCn(x.d)}` : `公历${x.m}月${x.d}日`}${x.kind === 'birth' ? '过生日' : '算'}。${hasNativeBridge() && !readRemind().birth ? '想到时响一声的，点下面「到时提醒我」。' : ''}` /* 提醒没开的，不说「提醒」（盲审七 y38f-4） */ /* 说清按哪种历记的（盲审五 w02m-5） */ : ''}`, false, x);
  };
  return (
    <div className="home-form">
      {!kept && <div className="home-acts is-five is-three" role="group" aria-label="记哪一种">{KINDS.map(([k, t]) => <button key={k} type="button" aria-pressed={k === (kind === 'other' && (f.love || name === '在一起') ? 'love' : kind) /* 只亮一个（N17g-12） */} onClick={() => put({ kind: k === 'love' ? 'other' : k, love: k === 'love', ...(k === 'love' ? { name: '在一起', often: '每年' as const } : f.love || name === '在一起' ? { name: '' } : {}) })}>{t}</button>)}</div>}
      <Bad at={at('name')}><Say who={kind !== 'other'} line={kind === 'other' && !plain} max={NAME_MAX} value={name} onValue={(v) => put({ name: v })} note="这句不存。平常的日子，换个叫法就能记。">{(box, help) => <><label><span>{kind === 'god' ? '拜哪位' : isLunar(kind) ? '谁的' : kind === 'other' ? '什么日子' : '谁的（自己的不用写）'}</span><input {...box} placeholder={kind === 'god' ? '如：三山国王' : isLunar(kind) ? '如：奶奶' : month ? (often === '每月' ? '如：交房租、还款' : '如：交论文') : kind === 'other' ? '如：车险到期' : '如：爸妈'} /></label>
      {self ? <CrisisHelp kind="life" /> : help}</>}</Say></Bad>
      {isLunar(kind) && kind !== 'god' && <div className="home-acts" role="group" aria-label={kind === 'ji' ? '记得哪种日期' : '过哪种生日'}>{(['农历', '公历'] as const).map((w) => <button key={w} type="button" aria-pressed={lunar === (w === '农历')} onClick={() => put({ way: w })}>{kind === 'birth' ? `过${w}` : w === '农历' ? '记得农历' : '只知道公历'}</button>)}</div>}
      {kind === 'birth' && !way && !lunar && <small role="status">{tidy(`先按公历记。过农历的，点上面「过农历」。`)}</small> /* 照称呼换成公历的，换了要看得见（盲审五 w02m-4） */}
      {kind === 'other' && !was && <div className="home-acts" role="group" aria-label="多久一回">{(['每年', '每月', '只这一回'] as const).filter((w) => !kept || w !== '每年').map((w) => <button key={w} type="button" aria-pressed={often === w} onClick={() => put({ often: w })}>{w}</button>)}</div>}
      {kind === 'other' && !month && <div className="home-acts is-five" role="group" aria-label="提前几天说"><small>{tidy('提前几天说')}</small>{LEADS.map((v) => <button key={v} type="button" aria-pressed={(lead || leadOf(name)) === v} onClick={() => put({ lead: v })}>{v} 天</button>)}</div>}
      {lunar ? <>
        <Bad at={at('md')}><LunarMd m={m} d={d} bad={!!at('md')} set={(a, b) => put({ m: a, d: b })} /></Bad>
        <Bad at={at('y')}>{kind !== 'god' && <label><span>{tidy(kind === 'ji' ? '农历哪一年过世（选填，算第几周年）' : '农历哪一年出生（选填，看哪天冲寿星）')}</span><input inputMode="numeric" maxLength={4} placeholder="如：1950" value={y} onChange={(e) => put({ y: e.target.value.trim() })} /></label>}<Heard text={y} /></Bad>
        {kind !== 'god' && <small role="status">{tidy(born ? bornSay(Number(y), Number(m), Number(d), kind === 'ji' ? '过世' : '出生') : kind === 'ji' ? '腊月过世的，农历年多半比公历早一年。' : '腊月生的，农历年多半比身份证上早一年。')}</small> /* 盲审四 v22f：填农历年还是证上的年，差一个属相 */}
        <small>{tidy(kind === 'god' ? `照当地庙里说的日子记。${readRemind().birth ? '前一晚 8 点提醒你备香烛果品。' : ''}` : '闰月的按平月记。')}</small>
      </> : <Bad at={at('date')}><label><span>{kind === 'ji' ? tidy('公历哪天过世，替你换成农历') : kind === 'birth' ? '公历哪天出生' : month ? (often === '每月' ? '头一回哪天' : '哪天') : '公历哪天'}</span><DateBox type="date" max={kind === 'other' ? undefined : today} value={date} onChange={(e) => put({ date: e.target.value })} /></label></Bad>}
      {bareMd && !lunar && !date && kind !== 'ji' && <small>{tidy(`现在记的是${was!.m}月${was!.d}日，没写哪一年。日子不改就空着。`)}</small>}
      {kind === 'birth' && !lunar && <small>{tidy('过农历、只知道公历哪天生的，先这样记下，再点开那一行，点「改成过农历」。')}</small>}
      {bad?.k === 'save' && <p role="alert">{tidy(bad.msg)}</p>}
      <div className="home-acts"><button type="button" className="is-main" onClick={save}>{was || kept ? '保存' : '记下'}</button><button type="button" onClick={() => done('')}>{was || kept ? '不改了' : '取消'}</button></div>
    </div>
  );
}

/** 发给家人：选哪几个、家里人怎么叫（「我家」里的「你」「妻子」别人看不懂），做成一条链接。 */
let called: Record<string, string> = {}; // 这次打开里写过的称呼，发下一位不用重填（盲审七 y13m-5）
function Share({ list: all, today, close }: { list: HomeEntry[]; today: string; close: () => void }) {
  // 忌日、自己写的（车险、在一起）、「今天和 TA」存的那位是私事，默认不勾，要发的自己勾上（227-5、盲审四 v14f-8）；别的只勾最近的几个，一多就要一个个去掉（App 实拍 38）
  const [near] = useState(() => all.filter((x) => x.kind !== 'ji' && x.kind !== 'other' && !x.ta).map((x) => [homeDays([x], today)[0].date, x.id]).sort().slice(0, SHARE_FIRST).map(([, id]) => id));
  const list = [...near.flatMap((id) => all.filter((x) => x.id === id)), ...all.filter((x) => !near.includes(x.id))]; // 勾上的排前面
  const [off, setOff] = useState(() => all.filter((x) => !near.includes(x.id)).map((x) => x.id));
  const [tried, setTried] = useState(false), box0 = useRef<HTMLDivElement>(null); // 点过「发给家人」还缺称呼的，才标红
  const [names, setNames] = useState(called);
  const [msg, setMsg] = useState('');
  const noWho = (x: HomeEntry) => (!x.name || (x.kind === 'other' && TOGETHER.test(x.name))); // 没写谁的「结婚纪念日」：发出去看不出是谁（盲审七 y13m-4）
  const own = (x: HomeEntry) => x.mine || noWho(x) || SELF.test(x.name); // 「我自己的生日」发过去成了收的人自己（盲审六 x30f-1）
  const nameOf = (x: HomeEntry) => names[x.id] ?? ((x.mine && /^(你|丈夫|妻子|新郎|新娘)$/.test(x.name)) || noWho(x) || SELF.test(x.name) ? '' : x.name);
  const sent = (x: HomeEntry) => (x.name && noWho(x) && nameOf(x) ? `${cutText(nameOf(x), NAME_MAX - x.name.length)}${x.name}` : nameOf(x)); // 「大嫂在一起」
  const on = list.filter((x) => !off.includes(x.id));
  const lack = on.some((x) => own(x) && !cleanName(nameOf(x)));
  // 属相先按原来的称呼认，改了称呼就认不出了：两边都按它避开冲寿星的周末，说的是同一天（L04-1）
  const miss = () => { setTried(true); const id = on.find((x) => own(x) && !cleanName(nameOf(x)))?.id; box0.current?.querySelector<HTMLInputElement>(`[data-who="${id}"] input:not([type=checkbox])`)?.focus(); };
  const link = () => familyLink(on.map((x) => ({ ...x, zhi: zhiOf(x), name: sent(x) })));
  const send = async () => {
    // 不点开也看得懂：谁的什么日子、今年哪天（N05-7）
    const days = on.map((x) => homeDays([{ ...x, name: sent(x) }], today)[0]), yr = yearsIn(days.map((o) => o.date), today); // 有一条跨年，就条条带年份（盲审七 y13m-7）
    const text = follow([...days.slice(0, 5).map((o) => `${o.title}，${o.lunar ? `${o.lunar}，` : ''}${yr(o.date)}${mdOf(o.date)}（${weekOf(o.date)}）`), ...(days.length > 5 ? [`另外还有 ${days.length - 5} 个。`] : []), '点开能一次加到日历：'].join('\n'));
    if (!navigator.share) return setMsg(await copyWords(`${text}\n${link()}`));
    try { await navigator.share({ text, url: link() }); } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setMsg(await copyWords(`${text}\n${link()}`)); }
  };
  return (
    <div ref={box0} className="home-form home-names">
      <h3>发哪几个</h3>
      {(lack || !on.length) && <p role={tried ? 'alert' : undefined}><small>{tidy(lack ? '空着的先写上家里人怎么叫，不然对方看不出是谁。' : '先勾上要发的。')}</small></p>}
      <p><button type="button" className="dj-inline" onClick={() => setOff(off.length ? [] : list.map((x) => x.id))}>{off.length ? '全选' : '全不选'}</button>{off.length > 0 && on.length > 0 && <small>{tidy(`　勾了 ${on.length} 个，还有 ${off.length} 个没勾。`)}</small> /* 盲审六 x30f-2 */}</p>
      {list.map((x) => (
        <Say who key={x.id} max={NAME_MAX} value={nameOf(x)} onValue={(v) => setNames((called = { ...called, [x.id]: v }))}>{(box, help) => <><label data-who={x.id}><input type="checkbox" checked={!off.includes(x.id)} onChange={(e) => setOff(e.target.checked ? off.filter((v) => v !== x.id) : [...off, x.id])} />
          <span>{((o) => tidyUser(`${o.title}，${mdOf(o.date)}` /* 一长串名字，带上日期好核对（盲审六 x13m-9） */))(occurrences({ ...x, from: undefined }, today)[0]) /* 和上面那一行同一个叫法，不带第几周年（原来「结婚」记成「结婚结婚」） */}</span>
          {own(x) && <input {...box} aria-label={`${x.name || callOf(x, today)}，家里人怎么叫`} placeholder="家里人怎么叫" aria-invalid={(tried && !off.includes(x.id) && !cleanName(nameOf(x))) || undefined} />}</label>{own(x) && help}</>}</Say>
      ))}
      <p><small>{tidy('链接里有称呼、日期和属相，谁拿到都能看。没有出生年份。')}</small></p>
      {tried && lack && <p role="status"><small>{tidy(`先填${((x) => (x ? `「${x.name || callOf(x, today)}」的` : ''))(on.find((x) => own(x) && !cleanName(nameOf(x))))}称呼，再点一次。`)}</small></p> /* 提醒在上头，滚出去了看不见（盲审七 y48f-16） */}
      <div className="home-acts"><button type="button" className="is-main" disabled={!on.length} onClick={() => (lack ? miss() : void send())}>发给家人</button><button type="button" disabled={!on.length} onClick={() => (lack ? miss() : void copyWords(link()).then(setMsg))}>复制链接</button><button type="button" onClick={close}>收起</button></div>
      {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
    </div>
  );
}

/** 家人发来的：不用登录就能看，一次加到日历，也能存进自己的。 */
function Received({ xs: got, today, close }: { xs: Omit<FamilyDay, 'id'>[]; today: string; close: (say: string) => void }) {
  const xs = got.map((x) => ({ x, at: homeDays([{ id: '', ...x }], today)[0].date })).sort((a, b) => a.at.localeCompare(b.at)).map(({ x }) => x); // 按日子先后（盲审七 y13m-6）
  // 「我家」里已经有生日的人不另存：存成两条，以后在「我家」改了，这条还是旧日子（盲审七 y13m-1）
  const keep = () => {
    const jia = jiaBirths(today), at = (n: 1 | 2) => xs.filter((x) => inJia(x, jia) === n).map((x) => x.name), other = at(2), fresh = xs.filter((x) => !inJia(x, jia));
    if (fresh.length && !addFamily(fresh)) return setMsg(NO_SAVE);
    close([fresh.length ? '存好了，每年替你换成公历。' : '「我家」里都有了，不用再存。', fresh.length && at(1).length ? `${at(1).join('、')}的生日「我家」里已经有，跟着「我家」走。` : '', other.length ? `${other.join('、')}的生日和「我家」里填的不是同一天，照「我家」的，没有存。要是另一位，自己记一个，换个称呼。` : ''].join(''));
  };
  const [msg, setMsg] = useState(''), yr = yearsIn(xs.map((x) => homeDays([{ id: '', ...x }], today)[0].date), today);
  if (!xs.length) return <section className="home-days is-card"><h2>家里的日子</h2><p>{tidy('这条链接认不出来，请家里人重新发一次。')}</p></section>;
  return (
    <section className="home-days is-card is-got">
      <h2>{tidy(`家里人发来 ${xs.length} 个日子`)}</h2>
      <ul className="home-rows">{xs.map((x, i) => <Row key={i} x={x} today={today} yr={yr} />)}</ul>
      <CalendarButton label="一次加到日历，往后 5 年" name="家里的日子" days={() => familyIcs(xs.map((x) => ({ id: '', ...x })), today)} />
      <div className="home-acts"><button type="button" onClick={keep}>存进我的「家里的日子」</button></div>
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
  const today = ymd(new Date()); // 家里人的日子照手机上的今天，不跟着办事地走（盲审四 v19m-3）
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
  useEffect(() => { const on = () => { setGot(sharedDays()); setAt(askedDay()); setMore(undefined); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // 填到一半切走的，回来还开着；点「自己记一个」过来的从新的记起。正在改的那一个没了，草稿也不要
  const [edit, setEdit] = useState<HomeEntry | undefined>(() => { if (wantJi() || wantShen() !== null) drafts.delete(DRAFT); const id = drafts.get(DRAFT)?.scope, x = id ? readFamily().find((v) => v.id === id) : undefined; if (id && !x) drafts.delete(DRAFT); return x; });
  const [open, setOpen] = useState<'' | 'add' | 'share'>(wantJi() || wantShen() !== null || drafts.has(DRAFT) ? 'add' : '');
  const start = (x?: HomeEntry) => { drafts.delete(DRAFT); setEdit(x); setOpen('add'); say(''); requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('.home-form button, .home-form input')?.focus({ preventScroll: true })) /* 按钮换成了表，焦点别掉空（盲审四 v20m） */; };
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (wantJi() || wantShen() !== null || /[?&]home=1/.test(location.hash) /* 今日页「家里的日子」点来的 */) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [said, setSaid] = useState('');
  const [on, setOn] = useState(''); // 说的是哪一行；空的写在按钮底下
  const [more, setMore] = useState<boolean>(); // 没点过的：少的、点到哪一行来的全摊开
  const say = (s: string, id = '') => { setSaid(s); setOn(id); if (id) setMore(undefined); /* 刚记的那行要看得见 */ };
  const sayAt = useRef<HTMLDivElement>(null);
  // 表收起来，画面会停到下面别的卡上：回到刚记的那一行（N37g-2、N17g-12）
  useEffect(() => { if (said) land(() => sayAt.current?.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' })); /* 走 land：表一收，useStay 补位会把它顶走（盲审六 x13m-2） */ }, [said, on]);
  const [picked, setPicked] = useState(false);
  useEffect(() => { void sangReady(nowClock().day); }, [today, readFamily().length]); // 记完直接去选日子的，那边已经知道了
  const dated = familyAll(today, jia).map((x) => ({ x, at: homeDays([x], today)[0].date })).sort((a, b) => a.at.localeCompare(b.at)), list = dated.map(({ x }) => x), yr = yearsIn(dated.map((x) => x.at), today);
  // 放过的不再放第二份（37c-4）；网页也一样，新记的说清还没放进去（r36f-2）
  const [had, setHad] = useState(() => (readAsk()['历家'] ?? '').split('|'));
  const keyOf = (x: HomeEntry) => `${x.name}${x.m}-${x.d}`, all = familyAll(today, jia), fresh = all.filter((x) => !had.includes(keyOf(x)));
  const cal = { label: fresh.length && fresh.length < all.length ? `新记的 ${fresh.length} 个加到日历，往后 5 年` : hasNativeBridge() && !readRemind().birth ? '加到日历' /* 和「到时提醒我」并排，放不下长的 */ : '一次加到日历，往后 5 年', name: '家里的日子', days: () => familyIcs(fresh.length ? fresh : all, today), done: () => { const xs = all.map(keyOf); putAsk('历家', xs.join('|')); setHad(xs); } };
  const swap = (x: HomeEntry) => {
    const solar = !x.solar;
    const done = (ok: boolean) => say(ok ? `好，${x.name}的生日按${solar ? '公历' : '农历'}提醒。${had.includes(keyOf(x)) ? '手机日历里原来那条记得删掉，再加一次。' : ''}` : NO_SAVE, x.id);
    if (!x.mine) { const md = solar ? { m: Number(x.from!.slice(5, 7)), d: Number(x.from!.slice(8)), solar: true as const } : { ...lunarMd(x.from!), solar: undefined }; return done(putFamily({ ...x, ...md })); }
    const bd = solar ? '公历' as const : '农历' as const;
    if (typeof x.who === 'number') setJia({ ...jia, kids: jia.kids?.map((k, i) => (i === x.who ? { ...k, bd } : k)) });
    else setJia({ ...jia, [x.who!]: bd });
    done(jiaKept());
  };
  const acts = (x: HomeEntry) => <>
    {x.kind === 'birth' && x.from && !x.ta && (!x.mine || x.who !== undefined) && <button type="button" aria-label={`改成过${x.solar ? '农历' : '公历'}，${x.name}的生日`} onClick={() => swap(x)}>{x.solar ? '改成过农历' : '改成过公历'}</button>}
    {x.ta ? <button type="button" className="is-drop" aria-label={`去掉：${callOf(x, today)}`} onClick={() => putTa(null)}>去掉</button> : x.mine ? <a href="#/today?jia=1&back=%23%2Fwode" aria-label={`去改，${x.name}的生日`}>改生日<span className="go" aria-hidden="true"> ›</span></a> : <><button type="button" aria-label={`改${callOf(x, today)}`} onClick={() => { start(x); land(() => box.current?.querySelector('.home-form')?.scrollIntoView?.({ block: 'center' })); }}>改</button>
      <button type="button" className="is-drop" aria-label={`去掉：${callOf(x, today)}`} onClick={() => { dropFamily(x.id); if (x.kind === 'other' && TOGETHER.test(x.name)) dropHund(); if (edit?.id === x.id) { drafts.delete(DRAFT); setOpen(''); } setPicked(false); say(had.includes(keyOf(x)) ? '手机日历里那条还会响，记得删掉。' : ''); }}>去掉</button></>}
  </>;
  // 以前存成了两条、日子又对不上的：说明白，点一下照「我家」的（盲审七 y13m-1）
  const born = jiaBirths(today, jia);
  const differ = (x: HomeEntry) => { const y = !x.mine && inJia(x, born) === 2 ? born.find((v) => v.name === x.name) : undefined, o = y && homeDays([y], today)[0]; return o && <div className="home-said"><p>{tidyUser(`「我家」里${x.name}的生日是${o.lunar ? `农历${o.lunar}` : mdOf(o.date)}，和这条不一样，现在照这条提醒。`)}</p><div className="home-acts"><button type="button" onClick={() => { dropFamily(x.id); say(`好，${x.name}的生日照「我家」的提醒。`, y!.id); }}>照「我家」的</button></div></div>; };
  // 记了很多的先看最近三个（十五个占满两屏半，后面的卡没人翻得到）；从别处点到哪一行、刚记的，都在，就全摊开
  const full = more ?? (list.length < 5 || !!at || !!on), near = full ? list : list.slice(0, 3);
  return (
    <>
      {got && <Received xs={got} today={today} close={(s) => { history.replaceState(history.state, '', FAMILY_HASH); setGot(null); say(s); }} />}
      <section ref={box} className="home-days is-card">
        <h2>家里的日子</h2>
        <p><small>{tidy(`${list.length ? '' : '老人的农历生日、忌日、结婚纪念日、拜的神，记一次，每年告诉你是公历哪天，记多少个都行。'}${stays('home')}。`)}</small></p>
        <CallRow today={today} />
        {list.length > 0 && <ul className="home-rows">{near.map((x) => <Row key={x.id} x={x} today={today} yr={yr} at={at} act={acts(x)} said={said && on === x.id ? <div ref={sayAt} className="home-said"><p role="status">{tidyUser(said)}</p><KeepAgain what={homeDays([x], today)[0].title} /></div> : differ(x)} />)}</ul>}
        {quiets.length > 0 && <ul className="home-rows">{quiets.map((k) => <li key={k.key}><span><b>{tidy(k.on)}</b><Hushed label="一个日子" text={k.name} /></span><span className="mine-acts"><button type="button" className="is-drop" aria-label={`去掉：${k.on}那个日子`} onClick={k.drop}>去掉</button></span></li>)}</ul> /* 只写记的是哪天，不写还有几天（mang5b） */}
        {list.length > 4 && <div className="home-acts"><button type="button" className="is-more" aria-expanded={full} onClick={() => setMore(!full)}>{full ? '收起' : withGo(`看全部 ${list.length} 个`)}</button></div>}
        <div className="home-two">
        {open === 'share' ? <Share list={list} today={today} close={() => setOpen('')} /> /* 只摆这一块，不插在几颗按钮中间（a210） */ : open === 'add' ? <AddForm key={edit?.id ?? ''} today={today} was={edit} done={(s, p, x) => { drafts.delete(DRAFT); setOpen('');
          if (edit && x && had.includes(keyOf(edit)) && ((a, b) => a.date !== b.date || a.title !== b.title)(occurrences(edit, today)[0], occurrences({ id: '', ...x }, today)[0])) { const xs = had.filter((k) => k !== keyOf(edit)); putAsk('历家', xs.join('|')); setHad(xs); s += '手机日历里原来那条记得删掉，再加一次。'; }
          setPicked(!!p); say(s, x && readFamily().find((v) => v.kind === x.kind && v.name === x.name && v.m === x.m && v.d === x.d && !v.solar === !x.solar)?.id); }} /> : <div className="home-acts"><button type="button" className={list.length ? undefined : 'is-main'} onClick={() => start()}>＋ 记一个日子</button>{list.length > 0 && <button type="button" onClick={() => { setOpen('share'); say(''); }}>发给家人</button>}</div>}
        {said && !on && <div ref={sayAt} className="home-said"><p role="status">{tidyUser(said)}{picked && '在上面「定好的日子」。'}</p></div>}
        {!open /* 表开着时只留表上那颗「记下」（盲审六 x38m-6） */ && <>{picked && <RemindMe kind="picked" how="到日子说一声" />}
        {/* 没开的一直能开（N26-7），开着的一直写在这儿，能一下关掉（N14-1：默认替他开的，要看得见） */}
        {list.length > 0 && (hasNativeBridge() ? !picked && <RemindMe kind="birth" how={list.every((x) => x.kind === 'god') ? '前一晚 8 点说一声' : undefined /* 只记了拜的神（N15f-4） */} /> : said && <KeepNote cal={cal} />)}
        {list.length > 0 && (!said || hasNativeBridge()) && (fresh.length ? <CalendarButton key={cal.label} {...cal} /> : <p><small>{tidy('都加到日历了。')}</small><button type="button" className="dj-inline" onClick={() => setHad([])}>再加一次</button></p>)}</>}
        </div>
      </section>
      <BabyDays today={today} />
    </>
  );
}
