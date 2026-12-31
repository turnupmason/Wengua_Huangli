/**
 * 今天对你（D-0040 第二节第 1 条、第六节；D-0042 第二节第 4、5 条）：首屏一块四件（ForMe），宜忌下面往前看的几句与往后一览（ForMeAhead）。
 * 每件点开看出自《宿曜经》哪一卷哪一句。免费：今天、明天四件，往后 7 天每天四个词；别的日子一句。会员：往后 30 天、家里每个人。
 */
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MAX_DAY, nowClock } from '../domain/almanacShared';
import { duoDays } from '../domain/duo';
import { KINDS, KIND_NAME, allSlow, bestDay, bestSay, cellSay, sayOn, shortSay, slowTo, weekday, weekLine, weekPicks, type ForMe as Day, type Item, type Kind } from '../domain/forMe';
import { mdOf } from '../domain/familyDays';
import { busyOn, homeNow, noLittle } from '../services/digest';
import { meetOf } from '../services/meet';
import { useTa } from '../services/ta';
import { doneDates, eventState } from '../services/homeLine';
import { askSide, bornKids, byLunar, jiaNames, meSide, realNames, useJia, type Bd, type Jia } from '../services/jia';
import { iosSafari, stays } from '../services/stays';
import { Books } from './AlmanacLeaf';
import { AskDaily } from './TodayExtras';
import { openAccount } from './AccountFrame';
import { FoldEnd, lazyRetry, useRemote } from './common';
import { useDays } from './LeadSay';
import { hasNativeBridge } from '../services/platform';
import { BirthInput } from './PickJiaCard';
import { Nw, tidy, tidyUser, withGo } from './tidy';
import { land } from './stay';
import './ForMe.css';

const TaChunk = lazyRetry(() => import('./TaLine').then((m) => m.TaLine), '今天和 TA');
/** 填生日那张表最后一行「拿回来」：换了手机的 App、7 天没来被 Safari 清掉的都是空的，点「填生日」就看得到；什么都没存着才有。首页「填生日」底下另有一行小字（AlmanacLeaf.tsx BackLine）。下载不到就不说。 */
function LostSay() {
  const [m, setM] = useState<typeof import('./KeepLine') | null>(null);
  useEffect(() => { if (iosSafari() || hasNativeBridge()) void import('./KeepLine').then(setM, () => {}); }, []);
  return m && <m.LostLine />;
}

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
type Who = { name: string; birth: string; nv?: boolean };
/** 填了生日的大人，拿手机的那位在前。 */
function adults(jia: Jia): Who[] {
  const [a, b] = jiaNames(jia).map((n) => (n === '我' ? '你' : n));
  const xs: Who[] = [{ name: a, birth: jia.birth ?? '' }, ...(jia.single ? [] : [{ name: b, birth: jia.nvBirth ?? '', nv: true }])].filter((x) => ISO.test(x.birth));
  return xs.length > 1 && meSide(jia) ? [xs[1], xs[0]] : xs;
}
// 换人看：首屏那块和下面往前看的几句跟着一起换
let swapped = false;
// 刚填完生日：夜里那块从今天的卡挪到明天的卡，换了位置也记得（L02-I）
let fresh = false;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const setSwap = (v: boolean) => { swapped = v; tell(); };
const smooth = (f: Day) => f.items.filter((x) => x.word === '顺').length;
/** 今天全缓、刚填完生日的，说往后最顺的一天；自己这天就一样顺的不说。「往后几天」照着它，不另说一天（r14-K）。 */
const bestOf = (f: Day, all: Day[], days = all.filter((x) => !busyOn(nowClock().day, x.date)) /* 那天自己有大事的不推（r10h-4） */) => { const b = allSlow(f) ? slowTo(f, days) : fresh ? bestDay(days.filter((x) => x.date > f.date)) : undefined; return b && smooth(b) > smooth(f) ? b : undefined; };
function useWho(): { me?: Who; other?: Who; jia: Jia } {
  const [jia] = useJia();
  const s = useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, () => swapped);
  const [a, b] = adults(jia);
  return s && b ? { me: b, other: a, jia } : { me: a, other: b, jia };
}
const Cell = ({ name, word, say }: { name: string; word: string; say: string }) => <><span>{name}<span className="fm-w" data-w={word}>{word}</span></span><span data-w={word}>{tidy(say)}</span></>;
/** 点开的整句：两种说法的先给照做的那句，再说各家怎么说。 */
const full = (x: Item, day: string) => sayOn(x.say.startsWith('两种说法') ? `${shortSay(x.say)}。${x.say.split('；')[0]}` : x.say, day);

/** many：四件一起列，外面没写「缓一缓」，这里也不引；before：上面那件的出处，「今天落在你的「坏」位」说过就不再说（盲审七 y31m-18）。 */
const Why = ({ item, day, who, many, before = '' }: { item: Item; day: string; who: string; many?: boolean; before?: string }) => <p><Books t={`${many ? '出处' : `「${item.word}」的出处`}：${sayOn(((head) => (head && before.startsWith(head) ? item.why.slice(head.length) : item.why))(/^今天落在你的「.」位，/.exec(item.why)?.[0]), day).replace('你的', `${who}的`)}`} /></p>;

/**
 * 首屏那块。没填生日的平常不占地方，点了「填生日」（ask）就地只问生日，填完当场换成自己的（L01-4、r02-3）。
 * flip：晚上 9 点以后先给明天的，头上一个按钮换回今天的。said：同一屏上那句首句（晚上是顶上「明天…」那行），它引了哪一格，那一格换一句（N03f-3）。
 */
export function ForMe({ date, member = false, ask = false, lost, onClose, onDay, flip, said }: { date: string; member?: boolean; ask?: boolean; /** 多半是存的被清掉了：表里先说「拿回来」 */ lost?: boolean; onClose?: () => void; onDay?: (d: string) => void; flip?: { say: string; go: () => void }; said?: string }) {
  const { me, other, jia } = useWho();
  const today = nowClock().day;
  const tm = plus(today, 1);
  const [open, setOpen] = useState<Kind | 'all' | null>(null);
  // 今天起七天内的一起取 8 天，下面往前看的几句用同一份
  const near = date === today || date === tm, week = date >= today && date <= plus(today, 7);
  const { days, failed } = useDays(me?.birth, week ? today : date, week ? 8 : 1, jia);
  const taCal = /[?&]ta=1/.test(location.hash); // 从日历「周末约小林」点进来的，那天页上要有小林（N06f-1）
  const ta = !!useTa(), Ta = TaChunk.useChunk(ta && (near || taCal)).Component;
  const had = useRef(''); // 这天摆过四格的：改了资料重算时，下面的照旧摆着
  if (askSide(jia)) return <AskSide />;
  const day = date === today ? '今天' : date === tm ? '明天' : '这天';
  if (!me) return ask ? <AskBirth day={day} onDone={() => { fresh = true; tell(); onClose?.(); }} onClose={onClose} lost={lost} /> : doneDates(today).length > 0 ? <div className="leaf-extra leaf-foryou"><AskDaily plain /></div> /* 样式都挂在这一层上，少了它按钮和字散开（盲审 s17、s22） */ : null;
  if (me.birth > date) return null;
  const f = days?.find((x) => x.date === date);
  if (f) had.current = date;
  // 四件全缓的、刚填完生日的，说最近哪天顺（L04-4、L05-12、L06-5、L02-2）
  const best = near && f && days ? bestOf(f, days) : undefined;
  const only = !week && !member; // 七天以外免费仍是一句；七天以内和「往后 7 天」那张表一样给四件（r32h-1、N23h-3）
  const items = f && only ? [f.items.find((x) => x.word === '顺') ?? f.items.find((x) => x.word === '照常') ?? f.items[0]] : f?.items.map((x) => ({ ...x, say: cellSay(x, said) }));
  const calm = !!homeNow(today).yue?.(date); // 坐月子的只说那句话，不标顺不顺（r40-新4：标「顺」，又叫客人先不来）
  const slow = !!f && !only && allSlow(f);
  const on = items?.filter((x) => x.kind === open || (slow && open === 'all'));
  return (
    <section className={`leaf-extra leaf-foryou${only ? ' is-one' : ''}`} aria-label={`${day}对${me.name}`}>
      <div className="fm-head"><b>{day}对{me.name}</b><small>平常小事看这里{day === '今天' && !flip && <span>，大事看宜忌</span>}</small>{other && <button type="button" onClick={() => { setSwap(!swapped); setOpen(null); }}>看{/^新[郎娘]$/.test(other.name) && doneDates(today).some((x) => x.name === '领证') ? '另一半' /* 领完证了，不再叫新郎新娘（r15-N4） */ : other.name}的<span className="go" aria-hidden="true"> ›</span></button>}{flip && <button type="button" onClick={() => { flip.go(); setOpen(null); }}>{flip.say}</button>}</div>
      {best && !slow && <BestDay pre="往后看，" f={best} today={today} said={said} onDay={onDay} />}
      {failed && !f ? <p className="fm-why">{tidy('网络断了，连上再看。')}</p> : slow ? (
        <p className="fm-slow">{tidy(f?.fest ? `${f.fest}。` /* 过节那天不写「缓」（D-0047 第 173 条） */ : best ? ['四件都缓一缓。', '四件都不急。', '四件都慢慢来。'][Number(date.slice(8)) % 3] /* 连着几天别一个字不变（p16c-3） */ : `${day}不用赶，照平常过。`) /* 上面那句刚说过不用赶、小事放哪天（r31-30-6） */}{best && <BestDay pre="看" f={best} today={today} said={said} onDay={onDay} />}<button type="button" aria-expanded={open === 'all'} onClick={() => setOpen(open === 'all' ? null : 'all')}>{open === 'all' ? '收起' : withGo('一件件看')}</button></p>
      ) : (
        <div className={`fm-four${!f && !fresh && had.current !== date ? ' is-first' : ''}`} aria-busy={!f}>
          {items ? items.map((x) => (
            <button key={x.kind} type="button" aria-expanded={open === x.kind} aria-label={`${x.name}：${calm ? '' : `${x.word}。`}${full(x, day)}。点开看出自哪一句`} onClick={() => setOpen(open === x.kind ? null : x.kind)}>
              <Cell name={x.name} word={calm ? '›' : x.word} say={sayOn(only && !x.say.startsWith('两种说法') /* 单格一行也放不下，切掉的正是能照做的那半句（r01h-P8） */ ? x.say : shortSay(x.say), day)} />
            </button>
          )) : (only ? KINDS.slice(0, 2) : KINDS).map((k) => <div key={k} aria-hidden="true"><span>{KIND_NAME[k]}</span><span>正在算</span></div>)}
          {only && items && <button type="button" onClick={() => openAccount('join')}><span>另外三件</span><span data-w="缓一缓" /* 大字号只留「缓一缓」的小字，这句也留着 */>会员能看 ›</span></button> /* 只剩一格、右边空着，没说为什么（r24h-7） */}
        </div>
      )}
      {!!on?.length && f && (
        <div className="fm-why" role="status">
          {on.map((x, i) => <div key={x.kind}><p><b>{tidy(`${on.length > 1 ? `${x.name}：` : ''}${full(x, day)}。`)}</b></p>{x.word === '缓一缓' && (x.kind === 'qian' || x.kind === 'men') && <p>{tidy(x.kind === 'qian' ? '看病、交医药费照常，不用等。' : '看病照常，不用等。') /* 要去医院交押金的人看到「大额的先不付」会犹豫（盲审六 x10f-7） */}</p>}<Why item={x} day={day} who={me.name} many={on.length > 1} before={on[i - 1]?.why} /></div>)}
          <a href={`#/tuisuan/suyao?d=${date}${me.nv ? '&p=nv' : ''}`}>{me.name}是{f.xiu}宿，看怎么推的 ›</a>
        </div>
      )}
      {ta && (near || (taCal && date > today)) && (Ta ? <Ta on={date} /> : <div style={{ minHeight: 96 }} />) /* 存了 TA 的，不用往下翻（N17-5） */}
      {(day === '今天' || flip) /* 夜里先给明天的，也要问（L02-F） */ && !swapped /* 临时换过来看另一位的，每天那句说的不是他 */ && <AskDaily who={me.name} />}
    </section>
  );
}

/** 「往后看，周五（12月25日），见面、办事顺 ›」：点了看那天。 */
const BestDay = ({ pre, f, today, said, onDay }: { pre: string; f: Day; today: string; /** 上面那句首句 */ said?: string; onDay?: (d: string) => void }) => <button type="button" className="fm-best" onClick={() => onDay?.(f.date)}>{withGo(said?.includes(mdOf(f.date)) ? `看${weekday(f.date, today)}` /* 哪天、什么顺，首句刚说过（r31h-3） */ : pre + bestSay(f, today))}</button>;

/** 两个人的生日都填了、没说自己是哪一位的，先问一句，不拿其中一位当本人（N25-4）。 */
function AskSide() {
  const [jia, save] = useJia(), names = realNames(jia);
  const put = (self: '男' | '女') => { setSwap(false); save({ ...jia, self }); };
  return (
    <section className="leaf-extra leaf-foryou" aria-label="你是哪一位">
      <div className="fm-head"><b>{tidyUser(`你是${names[0]}还是${names[1]}？`)}</b></div>
      <div className="fm-ask"><div className="fm-side" role="group" aria-label="你是哪一位">{names.map((n, i) => <button key={i} type="button" onClick={() => put(i ? '女' : '男')}>我是{n}</button>)}<button type="button" onClick={() => save({ ...jia, none: true })}>都不是</button></div></div>
    </section>
  );
}
export function AskBirth({ day = '今天', onDone, onClose, lost }: { /** 看的是哪天：翻到明天就问明天（32i-8） */ day?: string; onDone: () => void; onClose?: () => void; lost?: boolean }) {
  const [jia, save] = useJia();
  const [birth, setBirth] = useState(''), [bd, setBd] = useState<{ bd?: Bd }>({});
  const single = jia.single ?? !(jia.kids?.length || jia.engaged);
  const [miss, setMiss] = useState(''); // 空着点的，说还差什么（盲审七 y43m-3）
  const [self, setSelf] = useState(jia.self); // 一家人的先问清是哪一位，不记到对方名下
  const ok = ISO.test(birth) && birth >= '1901-01-01' && birth <= nowClock().day && (single || !!self);
  const put = () => { save(single ? { ...jia, single, birth, ...bd } : { ...jia, self, ...(self === '女' ? { nvBirth: birth, ...(bd.bd ? { nvBd: bd.bd } : {}) } : { birth, ...bd }) }); onDone(); };
  return (
    <section ref={(el) => { if (el && onClose && !el.dataset.f) { el.dataset.f = '1'; el.focus({ preventScroll: true }); land(() => el.querySelector('form')?.scrollIntoView?.({ block: 'center' })) /* 小屏上输入框不藏在底栏后面（盲审六 x43f-L4） */; } } /* 点「填生日」打开的，读屏停到这里（r29-新3） */} tabIndex={-1} className="leaf-extra leaf-foryou" aria-label={`${day}对你`}>
      <div className="fm-head"><b>{day}对你怎样</b>{onClose && <button type="button" onClick={onClose}>收起</button>}</div>
        <form className="fm-ask" onSubmit={(e) => { e.preventDefault(); if (ok) put(); else setMiss(!single && !self ? '先点你是哪一位。' : ISO.test(birth) ? '' : '先填你的生日。'); }}>
          {lost && <LostSay />}
          {!single && !jia.self && <div className="fm-side" role="group" aria-label="你是哪一位">{realNames(jia).map((n, i) => { const x = i ? '女' : '男'; return <button key={x} type="button" aria-pressed={self === x} onClick={() => { setSelf(x); setMiss(''); }}>我是{n}</button>; })}</div>}
          <BirthInput label="你的生日" value={birth || undefined} bd={bd.bd} onChange={(v, l) => { setBirth(v); setMiss(''); setBd(byLunar(v, l)); }} example="1998-03-15" />
          {miss && <p role="alert">{tidy(miss)}</p>}
          {(birth > nowClock().day || (ISO.test(birth) && birth < '1901-01-01')) && <p role="alert">{tidy(birth < '1901-01-01' ? '生日最早填到1901年。' : '生日不能在今天以后。') /* 钮灰着，不说为什么（盲审六 x31m-15） */}</p>}
          <button type="submit">看{day}对你怎样</button>
          <p>{tidy(`${stays('home', '生日')}，这里不发给服务器。`)}</p>
          {!lost && <LostSay />}
        </form>
    </section>
  );
}

/** 「往后几天」一行：约人、买东西这些事挑哪天；点开是往后 7 天那张表（会员 30 天、家里每个人），「这一周怎么安排」也从这里进。只在看今天的时候出。up：晚上，明天那几件已经提到最上面。 */
export function ForMeAhead({ member = false, onDay, up = false }: { member?: boolean; onDay: (d: string) => void; up?: boolean }) {
  const { me, jia } = useWho();
  const today = nowClock().day, tm = plus(today, 1);
  const { days, failed } = useDays(me?.birth, today, 8, jia);
  const [open, setOpen] = useState(() => /[?&]two=1/.test(location.hash)); // 周四那条提醒点进来的，表直接摊开
  const ta = useTa(), key = days ? `meet8:${me?.birth}:${today}:${JSON.stringify([jia, ta])}` : null;
  const met = useRemote(key, () => meetOf(days!));
  if (!me || askSide(jia) || me.birth > today || tm > MAX_DAY) return null;
  // 从明天挑起：跳过明天的话，明天就能剪头发却写「理发挑下周三」，和「这一周」打架
  // 刚剪过、定了哪天剪的，不再叫理发（r02-1、L03-4）；坐月子的不说约人出门（L05-6）
  const cut = eventState('titou', today);
  const best = up || !days ? undefined : bestOf(days[0], days);
  const said = new Set(best?.items.filter((x) => x.word === '顺').map((x) => ({ ren: '约人', shi: '', qian: '买东西', men: '' })[x.kind]));
  // 头一个合适的，后面有更好的一起说；和「今天和 TA」、提醒同一处（services/meet.ts）
  const meet = met.dataKey === key && !(homeNow(today).qi?.(today) && met.data?.name === '约人') /* 过世一百天以内，不劝约人（D-0047 第 155 条） */ ? met.data?.days.find((d) => d > today) : undefined, better = met.data?.best.find((d) => d > today); // 自己有事的那天 meetOf 已经去掉，和「今天和 TA」「这一周」同一份（05h-4）
  const week = !days || homeNow(today).yue?.(today) || (!met.data && !met.error) ? '' : weekLine([...(meet ? [{ name: met.data!.name === '约人' && days.find((x) => x.date === meet)?.items.find((x) => x.kind === 'ren')?.word !== '顺' ? '请客' /* 那天「和人」写着照常、是黄历宜请客才挑它的：照说请客（31i-4） */ : met.data!.name, date: meet, ...(better && better > meet && !met.data!.best.includes(meet) ? { best: better } : {}) }] : []), ...weekPicks(days.slice(1).filter((x) => !busyOn(today, x.date))).filter((x) => x.name !== '理发'), ...weekPicks(days.slice(1).filter((x) => !noLittle(today, x.date, 'titou'))).filter((x) => x.name === '理发') /* 理发和上面小格、理发页同一天（31d-1） */].filter((x) => !said.has(x.name) && (x.name !== '理发' || !(cut.rest || cut.next || homeNow(today).qi?.(today) /* 做七没完不推理发（N26-2） */))), today);
  return (
    <div className="fm-ahead go-rows">
      {/* 「明天对你」「往后几天」「往后 30 天」「这一周」四行都是往后看，并成这一行（r31h-2、1.33）；没算好先只写行头 */}
      <button type="button" className="fm-more" aria-expanded={open} onClick={() => setOpen(!open)}><b>往后几天</b><span>{week || failed || met.data || met.error ? withGo((week || '哪天顺').replace(/(最近|更好的|上班日) (?=\d)/g, '$1\u00a0')) /* 「最近 23日」不从中间折（排版-c） */ : <span className="go" aria-hidden="true"> ›</span>}</span></button>
      {open && <Month jia={jia} me={me} member={member} today={today} onDay={onDay} onClose={() => setOpen(false)} /> /* 表紧跟着点开它的那一行（N32i-P2） */}
      {open && <a href="#/zhou">{withGo(new Date(`${today}T00:00:00Z`).getUTCDay() ? '这一周怎么安排' : '下周怎么安排')}</a>}
    </div>
  );
}

const WEEK = '日一二三四五六', PAIR_K: Kind[] = ['ren', 'men'];
/** 窄屏大字放不下一行的，在括号前折。 */
const DayOf = ({ d }: { d: string }) => <><span className="alm-nw">{`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`}</span><Nw>{`（周${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}）`}</Nw></>;
function Month({ jia, me, member, today, onDay, onClose }: { jia: Jia; me: Who; member: boolean; today: string; onDay: (d: string) => void; onClose: () => void }) {
  const old = `${Number(today.slice(0, 4)) - 16}${today.slice(4)}`; // 不到 16 岁的孩子只看和人、出门，句子是对大人说的，只给词和原文
  const all: Who[] = !member ? [me] : [...adults(jia), ...bornKids(jia, today).filter((k) => ISO.test(k.birth) && k.birth <= today).map((k) => ({ name: k.name?.trim() || '宝宝', birth: k.birth }))];
  const mate = adults(jia).find((x) => x.birth !== me.birth && ISO.test(x.birth)); // 两口子并排看（r15h 要什么）：哪天两个人都顺，不用来回点
  const seen = useRef(!/[?&]two=1/.test(location.hash)); // 从周四那条提醒点进来的，直接滚到这张表
  const [two, setTwo] = useState(() => !!mate && /[?&]two=1/.test(location.hash));
  const b2 = useDays(two ? mate?.birth : undefined, today, 8, jia).days, a2 = useDays(two ? me.birth : undefined, today, 8, jia).days;
  const [i, setI] = useState(0);
  const [at, setAt] = useState('');
  const who = all[i] ?? all[0];
  const young = who.birth > old;
  const kinds = young ? KINDS.filter((k) => k === 'ren' || k === 'men') : KINDS;
  const { days: got, failed } = useDays(who.birth, today, member ? 30 : 8, jia);
  const days = member ? got : got?.slice(1); // 免费：明天起 7 天
  const word = (d: Day, k: Kind) => d.items.find((x) => x.kind === k)!.word;
  return (
    <div className="fm-30" ref={(e) => { if (e && two && !seen.current) { seen.current = true; land(() => e.scrollIntoView?.({ block: 'center' })); } }}>
      {(all.length > 1 || mate) && <p>{all.map((w, n) => <button key={w.name + w.birth} type="button" aria-pressed={!two && n === i} onClick={() => { setI(n); setAt(''); setTwo(false); }}>{w.name}</button>)}{mate && <button type="button" aria-pressed={two} onClick={() => setTwo(true)}>{all.length > 2 ? `${me.name}和${mate.name}` /* 有孩子的，「两个人」猜不出是谁（盲审六 x12m-10） */ : '两个人'}</button>}</p>}
      {two && mate && !failed ? (
        <table aria-busy={!a2 || !b2}>
          <caption>{tidy('往后 7 天，点日期看那天')}</caption>
          <thead><tr><th scope="col" rowSpan={2} style={{ textAlign: 'left' }}>日期</th>{[me, mate].map((w) => <th key={w.birth} scope="colgroup" colSpan={2}>{w.name}</th>)}</tr>
            <tr>{[me, mate].flatMap((w) => PAIR_K.map((k) => <th key={w.birth + k} scope="col">{KIND_NAME[k]}</th>))}</tr></thead>
          <tbody>{a2 && b2 && a2.slice(1).map((d) => { const o = b2.find((x) => x.date === d.date); return o && (
            <tr key={d.date}>
              <th scope="row"><button type="button" onClick={() => onDay(d.date)}><DayOf d={d.date} /></button>{duoDays([d], [o], true)[0]?.best && <small className="fm-chong">两个人都顺</small>}</th>
              {[d, o].flatMap((x, n) => PAIR_K.map((k) => <td key={k + n}><span className="fm-w" data-w={word(x, k)}>{word(x, k) === '缓一缓' ? '缓' : word(x, k)}</span></td>))}
            </tr>); })}</tbody>
        </table>
      ) : failed ? <p>{tidy('网络断了，连上再看。')}</p> : (
        <table aria-busy={!days}>
          <caption>{tidy('点日期看那天怎么说、出自哪句')}</caption>
          <thead><tr><th scope="col" style={{ textAlign: 'left' }}>日期</th>{kinds.map((k) => <th key={k} scope="col">{KIND_NAME[k]}</th>)}</tr></thead>
          <tbody>{days?.map((d) => (
            <Fragment key={d.date}>
              <tr>
                <th scope="row"><button type="button" aria-expanded={at === d.date} onClick={() => setAt(at === d.date ? '' : d.date)}><DayOf d={d.date} /></button>{d.chong && <small className="fm-chong">冲{who.name}</small>}</th>
                {kinds.map((k) => <td key={k}><span className="fm-w" data-w={word(d, k)}>{word(d, k) === '缓一缓' ? '缓' : word(d, k)}</span></td>)}
              </tr>
              {at === d.date && (
                <tr><td colSpan={kinds.length + 1}><div className="fm-why">
                  {d.items.filter((x) => kinds.includes(x.kind)).map((x) => <div key={x.kind}><p><b>{tidy(`${x.name}${x.word}${young ? '' : `：${sayOn(x.say, '这天')}`}`)}</b></p><Why item={x} day="这天" who={who.name} /></div>)}
                  <button type="button" className="fm-go" onClick={() => onDay(d.date)}>看这天的黄历 ›</button>
                </div></td></tr>
              )}
            </Fragment>
          ))}</tbody>
        </table>
      )}
      {/* 点之前就写明要会员（r10-7、r14-4、L04-8） */}
      {!member && days && <button type="button" className="fm-more" onClick={() => openAccount('join')}>{withGo('第 8–30 天、家里每个人（会员）')}</button>}
      <FoldEnd onClose={onClose} />
    </div>
  );
}
