/**
 * 推算工具共用的部件（2026-12-15 从 Tools.tsx 拆出，新工具各自一个文件时共用）：试用记账、输入框、结果区、错话、解释一节。
 */
import { shareBase } from '../../domain/shareBase';
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { openAccount } from '../AccountFrame';
import { tidy, tidyUser, toldAs } from '../tidy';
import { onDesk } from '../../services/deviceZone';
import { stays } from '../../services/stays';
import { lazyRetry, retryAll, useNetOnce } from '../shell';
import { land } from '../stay';
import { MAX_DAY, MIN_DAY, SHAN_RING, chosenZone, cityName, isDay } from '../../domain/almanacShared';
import { hourTag } from '../../domain/hourLabels';
import { Direction, useLabelNote } from '../JiaParts';
import { LICHUN_NOTE, MAX_ELDERS, NEAR_NOTE, cnFast, elderBorn, isLichunDay, leadBirth, nearLichun, normTime, putBirth, toBeijing, useJia, wifeLead, yearGz, type Jia, type Someone } from '../../services/jia';
import { BirthPlace, birthTz } from '../BirthInput';
import { DateBox } from '../DateBox';
import { readFamily } from '../../services/family';
import { readTa } from '../../services/ta';
import { lunarOf } from '../../domain/lunarLite';
import { shareCard, copyWords } from './toolShareLazy';
import { CARD_NOTE } from '../../domain/shareLimit';
import { cardLine } from './cardLine';
import type { Late } from './toolBase';
import { noteRecent, toolSaved } from '../../domain/dianji';
import { joinLabel, trialTail } from '../../domain/products';
import { hasNativeBridge } from '../../services/platform';
import { cutAfter } from '../../domain/cutAfter';

export const pad = (n: number) => String(n).padStart(2, '0');
/** 「今天」几号几点：和今日页同一个钟（第九轮 T7，w8-B2）——这一套「我家」选了按北京（或别的办事地）时间的，按那里；没选按手机所在地。 */
export function nowParts() {
  const d = new Date();
  const timeZone = chosenZone();
  if (timeZone) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
  }
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
/** 手机上现在几号几点，不跟「办事地」走（第十一轮 r12-3：只给婚礼换成北京时间，小六壬的「现在」也跟着变成北京夜里，占出另一课）。 */
export function phoneNow() {
  const d = new Date();
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
/** 「手机时间（芝加哥）」；没有中文名的时区只说手机时间。 */
export const phoneZone = () => { const c = cityName(Intl.DateTimeFormat().resolvedOptions().timeZone); const w = onDesk() ? '电脑时间' : '手机时间'; return c === '当地' ? w : `${w}（${c}）`; };
/** 朋友从分享链接打开的（#/tuisuan/xiaoliuren?from=1&d=…）：先给看朋友的结果，不扣次数（第十一轮 r38-2）。不是就给 null。 */
export const friendLink = () => { const p = new URLSearchParams(location.hash.split('?')[1] ?? ''); return p.get('from') === '1' ? p : null; };
/** 时刻框的值能不能用（第七轮 K19，k8：不认 time 控件的浏览器里能填「9点」，排时辰时报错整页变空）；不能用的按没填算。 */
export const okTime = (t: string | undefined) => !!normTime(t); // 与「我家」同一个认法
/** 时刻框填了看不懂的字时，在框下提示一句。 */
export const BadTime = ({ t }: { t?: string }) => (t && !okTime(t) ? <p className="dj-lead pro-wide is-error" role="alert">{tidy(["时刻「", t, "」看不懂，按没填时刻算；请按 24 小时制填，如 09:30。"])}</p> : null);
/** 那几年夏天的钟快一小时：时辰、日柱会跟着错一格，填的时候说一声；不替人减，不知道他填的是哪一种（盲审六 x28m-1）。 */
/** 减完是哪天几点写出来，点一下就改：半夜 0 点多的要退到前一天（盲审七 y28f-3）。减过的记着，不再叫人减第二次。 */
const slowed = new Set<string>();
export function FastNote({ d, t, tz, onFix }: { d?: string; t?: string; tz?: string; onFix: (d: string, t: string) => void }) {
  const n = normTime(t);
  if (tz || !d || !n || !cnFast(d, n)) return null;
  if (slowed.has(`${d} ${n}`)) return <p className="dj-lead pro-wide" role="status">{tidy('已经减掉那几年夏天拨快的一小时。')}</p>;
  const [nd, nt] = new Date(Date.parse(`${d}T${n}:00Z`) - 36e5).toISOString().split(/[T.]/), hm = nt.slice(0, 5);
  const to = `${Number(nd.slice(5, 7))}月${Number(nd.slice(8))}日 ${hm}`;
  return (
    <div className="pro-wide">
      <p className="dj-lead">{tidy(`1986 到 1991年夏天，国内的钟拨快了一小时。填的要是当时钟上的时间，要减一小时，就是${nd === d ? '' : '前一天，'}${to}。`)}</p>
      <p className="dj-share"><button type="button" onClick={() => { slowed.add(`${nd} ${hm}`); onFix(nd, hm); }}>改成{to}</button></p>
    </div>
  );
}
/** 第九轮 iOS 终版：时刻框跟着手机地区显示（英文系统是「8:11 PM」），框下补一行中文，同日期框下的「即 2026年12月20日」。 */
export function TimeZh({ t }: { t?: string }) {
  const n = normTime(t), note = useLabelNote(!!n);
  return n ? <small {...note} className="alm-jia-small alm-zhdate">{tidy(`即 ${Number(n.slice(0, 2))}:${n.slice(3)}（${'子丑寅卯辰巳午未申酉戌亥'[Math.floor((Number(n.slice(0, 2)) + 1) / 2) % 12]}时）`)}</small> : null;
}
export const split = (date: string, time: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (normTime(time) ?? '12:00').split(':').map(Number);
  return { y, m, d, hh, mm };
};
/** 夜里 23 点后出生的归哪天：合婚、起名、小儿关煞同一句（f30-1）。 */
export const LATE_ZI = '23 点以后出生的（夜里的子时），日子按当天、时辰按子时看；也有老先生算作第二天。';
export const ZHI_HOUR: Record<string, string> = { 子: '23–1 点', 丑: '1–3 点', 寅: '3–5 点', 卯: '5–7 点', 辰: '7–9 点', 巳: '9–11 点', 午: '11–13 点', 未: '13–15 点', 申: '15–17 点', 酉: '17–19 点', 戌: '19–21 点', 亥: '21–23 点' };
/** 「子时（23–1 点，半夜）」：不说哪一天的，用这个；domain/hourSay.ts PERIOD 的「前一天 23 点」说的是挑好的某一天，写在生时上会看成早一天（盲审四 v12m-5）。 */
export const shiSay = (z: string) => `${z}时（${ZHI_HOUR[z]}，${hourTag(z)}）`;
export const ANIMALS = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

/**
 * 免费试用（D-0021 第 26 点）。第五轮 D-06、D-11、I-04：出了结果才记下用过（<Spend>）；用完（D-0038：每天 1 次的当场，其余第二天起）「测算」换成开通的一句；
 * saved 是上次试用的输入：回来时按它重算一次，只给看。
 */
export type Trial = { spent: boolean; spend: (input: unknown) => void; saved?: unknown; note: string; /** 结果后面的空位：结果在屏上时，开通按钮放到那里（r06-31-6） */ tail?: HTMLElement | null };
export const TrialCtx = createContext<Trial | null>(null);
/** 会员的：上回算的那次记下来（domain/dianji.ts KEEP_LAST 那几项才有）。 */
export const KeepCtx = createContext<((input: unknown) => void) | null>(null);
/** 这回结果没用到的书，页底「出处」里不列（眼跳耳鸣：另一部没有这一占）。没出结果时照旧列全。 */
export const UsedBooks = createContext<(xs: string[] | undefined) => void>(() => {});
export const useUsedBooks = (...xs: string[]) => { const set = useContext(UsedBooks), key = xs.join(); useEffect(() => { set(key ? key.split(',') : undefined); return () => set(undefined); }, [key, set]); };
/**
 * 从结果里点出去（去挑日子、看原文）再返回，结果和翻到的位置都还在（原来填的还在、结果没了，要再点一次「测算」）：
 * 历史记录上只记「这一条出过结果」，填的内容只留在内存里；改过没重算的不算。
 */
const routeId = () => /^#\/(?:tuisuan|dianji\/tool)\/(\w+)/.exec(location.hash)?.[1] ?? '';
const seen = new Map<string, unknown>();
const cameBack = () => !!routeId() && history.state?.ran === routeId() && seen.has(routeId());
/** 放在有结果的地方：一出结果就记下这一项用过（校验不过、零结果不放）；当天改了重算，留最后一次的输入。free：不算次数、不进「最近用过」，只管返回时还在（求助的话）。 */
export function Spend({ input, free }: { input: unknown; free?: boolean }) {
  const t = useContext(TrialCtx), keep = useContext(KeepCtx);
  useEffect(() => {
    if (!free) keep?.(input);
    if (t && !free && (!t.spent || (input as { want?: string } | null)?.want /* 用完了再点「你盼的是？」，回来看还是点的那样；不另算一次 */)) t.spend(input);
    const id = routeId();
    if (!id) return;
    if (!free) noteRecent(id);
    seen.set(id, input);
    try { history.replaceState({ ...(history.state ?? {}), ran: id }, '', location.href); } catch { /* 记不了：返回时再点一次 */ }
  }, [JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
/** 会员上回算的那次：这次打开里又改过、还没算的，留着改的，不拿上回的盖掉；从朋友链接进来的不摆。 */
const lastRun = <T,>(ok: (x: T) => boolean) => {
  const x = toolSaved(routeId()) as T | undefined, d = drafts.get(routeId());
  return x !== undefined && ok(x) && !friendLink() && (!d || JSON.stringify(d.value) === JSON.stringify(x)) ? x : undefined;
};
/** 上次试用的输入（用作输入框的初值）。ok：会员上回那次和「我家」现在填的对不对得上，对不上的不摆；不给就不管会员那次。 */
export const useSaved = <T,>(ok?: (x: T) => boolean) => {
  const keep = useContext(KeepCtx);
  const [back] = useState(() => (cameBack() ? seen.get(routeId()) : ok && keep ? lastRun(ok) : undefined));
  return (useContext(TrialCtx)?.saved ?? back) as T | undefined;
};
// 草稿只留在当前标签页的内存中，切换账号时清除。试用回看始终用当时的输入，不自动提交草稿。
export const drafts = new Map<string, { value: unknown; scope: string }>();
/** 换了账号就清。登记写在声明里头，这个文件打包时才拆得开（scripts/splitDecls.ts），每样推算只带用到的；ToolRun 总引着它。 */
export const forgetTyped = (() => {
  const clear = () => { drafts.clear(); seen.clear(); slowed.clear(); typed.me = typed.kid = undefined; };
  if (typeof window !== 'undefined') window.addEventListener('huangli:auth-changed', clear);
  return clear;
})();
/** 「我家」没填时，在一项推算里填过的生日，打开别的推算先带上（第十轮复测 p17-10）。满十八岁算大人的，没满算孩子的。只记在内存里，关了页面、换了账号就没有。 */
type Typed = { birth: string; time?: string; tz?: string; sex?: '男' | '女' | '' };
const typed: { me?: Typed; kid?: Typed } = {};
export const lastBirth = (who: 'me' | 'kid'): Typed | undefined => typed[who];
export function noteBirth(p: Typed) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.birth)) return;
  const today = nowParts().date;
  const who = p.birth <= `${Number(today.slice(0, 4)) - 18}${today.slice(4)}` ? 'me' : 'kid';
  typed[who] = { ...(typed[who]?.birth === p.birth ? typed[who] : {}), ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v || (k === 'tz' && v === '') /* 改选了中国大陆 */)) } as Typed;
}
/** 这个生日的时刻、出生地：「我家」里谁的就照他填的，不是的照这次打开时在别的推算里填过的。同一个人手填和点「看谁」带进来，算出来一样（盲审七 y28f-1）。 */
export const bornOf = (jia: Jia, b?: string): { time: string; tz?: string } => {
  const x = !b ? undefined : b === jia.birth ? jia : b === jia.nvBirth ? { time: jia.nvTime, tz: jia.nvTz } : jia.kids?.find((k) => k.birth === b) ?? [typed.me, typed.kid].find((p) => p?.birth === b);
  return { time: x?.time ?? '', tz: (x as { tz?: string } | undefined)?.tz };
};
/** 只问生日的几样推算：生年干支照上面的时刻、出生地换成北京时间再算。 */
export const bornGz = (jia: Jia, b?: string) => { const o = bornOf(jia, b); return yearGz(...toBeijing(b, o.time, o.tz)); };
/** 生日挨着立春的，才多问几点、在哪里出生；本命、文昌共用。 */
export function BornAt({ who, birth, time, tz, set }: { who: string; birth: string; time: string; tz?: string; set: (p: { time?: string; tz?: string }) => void }) {
  if (!nearLichun(birth)) return null;
  const on = isLichunDay(birth);
  return (
    <>
      <label>出生时刻（选填）{!on && <Hint>{NEAR_NOTE}</Hint>}<DateBox type="time" value={time} onChange={(e) => set({ time: e.target.value, tz: birthTz(tz, time) })} /><TimeZh t={time} /></label>
      {on && !time && <p className="dj-lead pro-wide">{tidyUser(LICHUN_NOTE(who))}</p>}
      <BirthPlace who={who} date={birth} time={time} tz={tz} onTz={(v) => set({ tz: v })} />
    </>
  );
}
/** 不问时刻的几样：生日挨着立春、又没在别处填过几点的，说去哪里填。 */
export const NearNote = ({ jia, birth }: { jia: Jia; birth?: string }) => (nearLichun(birth) && !bornOf(jia, birth).time ? <p className="dj-lead pro-wide">{tidy(['生日挨着立春，属相要看几点、在哪里出生：先到', <a key="a" className="dj-inline" href="#/today?jia=1">我家</a>, '填好，这里照着算。'])}</p> : null);
/**
 * link：从今日页带日子过来的（linkDay），盖过草稿和上次的；用完锁住的不带。
 * here：默认填今天、此刻的那几格。没自己改过的不存，画的时候填当时的：开着过了零点、问到一半走开、隔天再回来，算的都是现在。
 */
export function useDraft<T>(id: string, initial: T, scope = '', link?: T extends string ? string : Partial<T>, here?: T extends string ? string : Partial<T>) {
  const trial = useContext(TrialCtx);
  const [back] = useState(cameBack);
  // 进页面时定下来：免费的一出结果就记下输入，那一刻再变，没改过的日子会空掉，刚出的结果也跟着收起来
  const [keep] = useState(() => trial?.saved === undefined && !trial?.spent && !back);
  const live = keep ? here : undefined;
  const rest = (v: T): T => {
    if (live === undefined || typeof live !== 'object') return v === live ? undefined as T : v;
    return Object.entries(live).every(([k, x]) => v[k as keyof T] === x) ? Object.fromEntries(Object.entries(v as object).filter(([k]) => !(k in live))) as T : v;
  };
  const [value, setValue] = useState<T>(() => {
    const draft = drafts.get(id);
    const base = trial?.saved !== undefined || trial?.spent || back || draft?.scope !== scope ? initial : draft.value as T;
    return !link || trial?.spent || back ? rest(base) : typeof link === 'string' ? link as T : { ...base, ...(link as Partial<T>) };
  });
  const update = (v: T) => {
    if (!trial?.spent) drafts.set(id, { value: rest(v), scope });
    seen.delete(id);
    setValue(rest(v));
  };
  return [typeof live === 'object' ? { ...live, ...value } : value ?? live as T, update] as const;
}
/** 今日页点过来带着的那一天（#/tuisuan/suyao?d=2026-12-28）；没有就是空。 */
export const linkDay = () => {
  const d = new URLSearchParams(location.hash.split('?')[1] ?? '').get('d') ?? '';
  return isDay(d) && d >= '1901-01-01' && d <= '2099-12-31' ? d : '';
};
/** 有上次试用的输入：进页面就按它算一次（run 用第一次渲染时的输入，也就是 saved）。linked：今日页带日子过来的，也直接出结果（第十轮复测 p01-N3、p08-N1、p22-N3）。 */
export function useReplay(run: () => void, linked = false) {
  const saved = useSaved();
  const spent = useContext(TrialCtx)?.spent;
  useEffect(() => {
    if (saved !== undefined || (linked && !spent)) run();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/** 点了、算法还没下到：表单上的按钮跟着说「正在取…」，下不到给「重试」。一页只有一样推算，放一处就够。 */
let wait: { s: '' | 'busy' | 'lost'; again: () => void } = { s: '', again: () => {} };
const waitSubs = new Set<() => void>();
const setWait = (s: typeof wait.s, again = wait.again) => { wait = { s, again }; waitSubs.forEach((f) => f()); };
const useWait = () => useSyncExternalStore((f) => { waitSubs.add(f); return () => void waitSubs.delete(f); }, () => wait);
/**
 * 推算的「算」都套这一层：need 里的没下完就先等，到了照最新填的算一次（等的时候连点几下也只算最后那次）；离开这一页就不算了。
 * free 说「这一下用不着算法」的（求助的话）马上走。
 */
export function useRun<A extends unknown[]>(need: Late[], run: (...a: A) => unknown, free?: () => boolean): (...a: A) => void {
  const last = useRef(run), turn = useRef(0), [, up] = useState(0);
  last.current = run;
  useEffect(() => () => { turn.current = -1; setWait(''); }, []);
  const go = (...a: A) => {
    if (free?.() || need.every((x) => x.now)) { turn.current++; if (wait.s) setWait(''); return void run(...a); }
    const mine = ++turn.current;
    setWait('busy', () => again(...a));
    Promise.all(need.map((x) => x.get())).then(() => {
      if (turn.current !== mine) return;
      setWait('');
      up((n) => n + 1);
      last.current(...a);
    }, () => { if (turn.current === mine) setWait('lost'); });
  };
  const again = go;
  return go;
}

/**
 * 输入区 + 「看结果」按钮（runLabel 可改名，如解梦叫「解梦」）；输入变了而未重新测算时提示。
 * sum：出了结果后填的收成这一行（「大门朝南，2026年安灶　改」），结论提到第一屏；点「改」展开。没结果、不想收的不给。
 */
export function Form({ title, showTitle, lead, note, write, children, onRun, stale, busy: busy0, runLabel = '看结果', busyLabel = '正在查…', sum }: { sum?: string | false | null; title: string; showTitle?: boolean; lead?: ReactNode; note?: ReactNode; /** 随手写字的那一格：免费次数用完也照样能打，打到求助的话才接得住（r28j-4） */ write?: ReactNode; children: ReactNode; onRun: () => void; stale: boolean; busy?: boolean; runLabel?: string; busyLabel?: string }) {
  const trial = useContext(TrialCtx);
  const used = !!trial?.spent;
  const { s: w, again } = useWait(), busy = busy0 || w === 'busy';
  /** 已经为它拦过一次的那句「没认出来」：不改、再点一次，就当这一格没填。 */
  const toldBad = useRef<Element | null>(null);
  const [open, setOpen] = useState(false), head = useRef<HTMLHeadingElement>(null);
  // 只藏不拆：农历公历的选择、展开的「更细」都还在；用掉的开通按钮不在页尾时（trial.tail）留着表单
  const shut = !!sum && !stale && !busy && !w && !open && (!used || !!trial?.tail);
  useEffect(() => {
    if (!open) return;
    head.current?.focus({ preventScroll: true }); // 焦点给标题，不给整张表单：Safari 点按钮不聚焦，焦点会落到能聚焦的外层，页面一滚这一下就点空了
    land(() => head.current?.parentElement?.scrollIntoView?.({ block: 'start', behavior: 'instant' })); // 展开的表单从头看起；走 land：表单撑开时 useStay 会盯住下面的结果，把页面又拉回去（盲审二 s14f-4）
  }, [open]);
  return (
    <section className={shut ? 'pro-card is-shut' : 'pro-card'}>
      {shut && <p className="dj-sum"><span>{sum && cutAfter(sum.replace(/\d+月\d+日生/g, (x) => [...x].join('\u2060')) /* 「生」不单独折到下一行 */, '，').map((x, i) => <span key={i} className="dj-ph">{tidyUser(x)}</span>) /* 折行只在逗号后，「女」不和后面的日期拆开 */}</span>{(!used || write) /* 次数用完了，写字的那格仍打得开 */ && <button type="button" className="dj-inline" aria-label={`改${title}`} onClick={() => setOpen(true)}>改</button>}{used && !write && <><small className="alm-nw">次数用完了</small><button type="button" className="dj-inline" onClick={() => openAccount('join')}>{joinLabel(title)}</button></>}</p>}
      {/* 第五轮 L-41：页面 h1 下面直接是这一层，用 h2，读屏不跳级 */}
      {/* 第十轮复测 p32-5：页顶已有一句说明和「怎么用」，这层标题只给读屏，按钮进得了首屏；标题就是问题本身的（解梦、做七）照样露出来 */}
      <h2 ref={head} tabIndex={-1} className={showTitle ? 'dj-h' : 'sr'}>{title}</h2>
      {/* fix16 E-15：免费用过、输入已锁，不再教「改一下日期再点测算」 */}
      {lead && !used && <div className="dj-howto">{tidy(lead)}</div>}
      <form
        className="pro-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          // D-0047：日期、时刻框里刚打了认不出的字（如 25:99，框下已说怎么写、框里回到原样）：这一下不出结果，回到那一格；不改再点一次，时刻按没填算、已改回原来那天的照那天算。日期没认出、框里空着的，改好以前一直不出（090）
          const hint = e.currentTarget.querySelector('.zh-in-bad:not(.is-back):not(.is-soft)') ?? e.currentTarget.querySelector('.zh-in-bad');
          if (hint && (hint !== toldBad.current || !hint.matches('.is-back, .is-soft'))) { toldBad.current = hint; const box = hint.previousElementSibling?.querySelector('input'); box?.focus({ preventScroll: true }); box?.scrollIntoView?.({ block: 'center', behavior: 'instant' }); return; }
          toldBad.current = hint;
          if (!used && !busy) { setOpen(false); onRun(); }
        }}
      >
        {/* 第六轮 I-02：用过免费试用后输入框锁住（留着那次填的），免得改了日子、下面还是上次的结果 */}
        {write}
        <fieldset className="dj-lockset" disabled={used || busy}>{children}</fieldset>
        {trial && !used && <p className="dj-lead pro-wide" role="note">{tidy(trial.note)}</p>}
        {/* 第六轮 I-05：「已经用过了」只在页顶说一次，这里只留开通按钮 */}
        {used ? ((btn) => (trial?.tail ? createPortal(btn, trial.tail) : btn))(
          <p className="dj-run pro-wide"><button type="button" onClick={() => openAccount('join')}>{joinLabel(title)}，继续{runLabel}</button>{((x) => x && <small>{tidy(x)}</small>)(trialTail(title, hasNativeBridge()))}</p>
        ) : (
          <div className="dj-run pro-wide">
            <button type="submit" disabled={busy}>{w === 'busy' ? '正在取…' : busy ? busyLabel : runLabel}</button>
            {stale && <span>输入已改动，点「{runLabel}」看新结果</span>}
            <BusySay busy={!!busy} />
          </div>
        )}
      </form>
      <Fetching what="这一项的算法" busy={w === 'busy'} net={w === 'lost'} retry={again} />
      {note && <p className="pro-why">{tidy(typeof note === 'string' ? tidy(note) : note)}</p>}
    </section>
  );
}

/** 第五轮 M-08：iPhone 上第一次要两三秒，说一声免得以为坏了。一直挂着（读屏才念得出后来的字），不忙时看不见；久了照实说慢。 */
function BusySay({ busy }: { busy: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 10000);
    return () => { clearTimeout(t); setSlow(false); };
  }, [busy]);
  return <span role="status" className={busy ? undefined : 'sr'}>{!busy ? '' : slow ? '网络有点慢，还在查，可以接着等' : '正在查，几秒就好'}</span>;
}
/** 要先取资料的推算，放在结果区里一直挂着：没取到就说是网络，就地重试；重试时也有话（第十一轮 D 组复走退回）。 */
export function Fetching({ what, busy, net, retry }: { what: string; busy: boolean; net: boolean; retry: () => void }) {
  const [again, setAgain] = useState(false);
  useNetOnce(net && !busy && Error(), 0);
  if (net && !busy) return <p className="alm-state is-error" role="alert">{tidy(`${what}没取到，网络可能断了或太慢。`)}<button type="button" onClick={() => { setAgain(true); retry(); retryAll(); }}>重试</button></p>;
  return busy && again ? <p className="alm-state">正在查…</p> : null;
}

/**
 * 出结果后滚到结果、把焦点移过去（读屏从结果开头念），另用一句隐藏的 aria-live 播报（第三轮试用 n1 m4 y4：点了没反应）。
 * key 变了（新结果）才动；返回给结果外框用的 ref。
 */
export function useReveal(key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  // 第一次免费提交后表单会收起试用说明，布局稳定后按新位置定位。
  const spent = useContext(TrialCtx)?.spent;
  const [back] = useState(cameBack), first = useRef<unknown>(null);
  useEffect(() => {
    const el = ref.current;
    if (!key || !el) return;
    if (back && (first.current ??= key) === key) return; // 返回来的停在原来翻到的地方（App 管），不跳到结果开头
    // 测算后表单说明也会改变高度，等布局更新再定位，给折行和安全区留出空间。
    const frame = requestAnimationFrame(() => {
      // 设计复审 g4-7：第一次打开时展开的「怎么用、能得到什么」，出结果后收起，结果不被挤到首屏外（点开还能看）
      document.querySelector<HTMLDetailsElement>('.dj-tintro-more[open]')?.removeAttribute('open');
      const top = document.querySelector('.app-head')?.getBoundingClientRect().bottom ?? 0;
      el.style.scrollMarginTop = `${Math.max(72, Math.ceil(top) + 8)}px`;
      el.focus({ preventScroll: true });
      // 表单收起、软键盘退出时，避免 WebKit 的平滑滚动停在旧位置。
      // 填的收成了一行的，连那一行一起放在顶上；结果里晚到的几行把页面撑长时照这儿再停一次（land），手一碰就放开
      land(() => {
        const sum = el.closest('.dj-tool')?.querySelector<HTMLElement>(el.querySelector('.dj-nohit') /* 没看懂、要他改字的：停在输入框 */ ? '.pro-card' : '.is-shut') ?? el;
        sum.style.scrollMarginTop = el.style.scrollMarginTop;
        sum.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, spent]);
  return ref;
}
/** 读屏播报的一句（看不见）。 */
export const Live = ({ say }: { say: string }) => <p className="sr" aria-live="polite">{tidy(say)}</p>;

/**
 * 哪一栏填得不对（2026-12-14 交互自查：错话原来写在下面的结果区，页面滚走，也不说是男方还是女方）：
 * fail(栏, 话) 记下，一起缺的别的栏跟在后面（各栏各说一句、都标红，焦点到头一栏）；他一动那一栏，那一栏的红字就撤（盲审六 x42m-4、x37m-M4）；<Bad at={at(栏)}> 包住那一栏，话写在栏下、点名是哪一栏，标 aria-invalid，焦点移到这一栏。
 */
export type BadAt = { k: string; msg: string; n: number; /** 不是头一栏：只标红，不移过去 */ rest?: boolean; off?: () => void } | null;
export function useBad() {
  const [bads, setBads] = useState<NonNullable<BadAt>[]>([]), n = useRef(0);
  return {
    bad: bads[0] ?? null,
    fail: (k: string, msg: string, ...more: (readonly [string, string] | false | undefined | '')[]) => { n.current += 1; setBads([[k, msg] as const, ...more.filter((x) => !!x)].map(([k, msg], i) => ({ k, msg, n: n.current, rest: i > 0, off: () => setBads((b) => b.filter((x) => x.k !== k)) }))); },
    ok: () => setBads([]),
    at: (k: string) => bads.find((b) => b.k === k),
  };
}
/** children 给函数的，错话由它摆（八个方位那组：摆在按钮上面，不隔着「更细」掉到底栏后面）。 */
export function Bad({ at, children }: { at?: BadAt; children: ReactNode | ((err: ReactNode) => ReactNode) }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // BirthInput 等现成的栏不收 aria 属性，直接标在里面的输入框上
    const box = ref.current?.querySelector<HTMLElement>('input:not([type=checkbox]), select, textarea');
    // 第十轮 p17-10：大门朝向是八个按钮，标在整组上才滚得过去；不标头一颗（「北」单独加粗，像已经选中，盲审五 w43f-W3）
    const eight = ref.current?.querySelector<HTMLElement>('.alm-jia-eight'), el = eight ?? box;
    if (!el) return;
    if (eight) eight.tabIndex = -1;
    const ids = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== id);
    if (at) {
      el.setAttribute('aria-invalid', 'true');
      ids.push(id);
    } else el.removeAttribute('aria-invalid');
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
    if (at && !at.rest) {
      // iPhone 上程序聚焦下拉框、日期时间框会直接弹出选择轮，盖住下面这句错话（2026-12-14 模拟器核对）：触屏上这几种只翻过去、标红，不聚焦
      const pops = el instanceof HTMLSelectElement || /^(date|time|datetime-local|month)$/.test((el as HTMLInputElement).type ?? '');
      if (!(pops && window.matchMedia?.('(pointer: coarse)').matches)) el.focus({ preventScroll: true });
      else { const g = document.getElementById(id)!; g.tabIndex = -1; g.style.outline = 'none'; g.focus({ preventScroll: true }); } // 读屏跟到这一格下的红字，选择轮不弹；外面那层是 display: contents，聚焦不上（盲审五 w20m-9）
      el.scrollIntoView?.({ block: 'center', behavior: 'instant' });
    }
  }, [at?.msg, at?.n, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const err = at && <p id={id} className="dj-lead pro-wide is-error dj-field-err" role="alert">{tidy(at.msg)}</p>;
  return (
    <div ref={ref} className="dj-field" onChange={at?.off} onClick={at?.off && ((e) => { if ((e.target as Element).closest('.alm-jia-eight button, [aria-pressed]')) at.off!(); })}>
      {typeof children === 'function' ? children(err) : <>{children}{err}</>}
    </div>
  );
}
/** 1901-01-01 起：生日、过世的日子、古书论日在本机算，lunar-javascript 从这天起都算得了；选日子的资料从 MIN_DAY 起。 */
export const RANGE_SAY = '1901 到 2099年间的日子';
export const ALMANAC_SAY = `${Number(MIN_DAY.slice(0, 4))}年${Number(MIN_DAY.slice(5, 7))}月${Number(MIN_DAY.slice(8))}日到${Number(MAX_DAY.slice(0, 4))}年${Number(MAX_DAY.slice(5, 7))}月${Number(MAX_DAY.slice(8))}日`;

/** 解释一节；fold 为真时默认收起（推算过程想看再点开，页面不至于满屏是字）。 */
export function Explain({ title, children, fold }: { title: string; children: ReactNode; fold?: boolean }) {
  if (fold)
    return (
      <details className="pro-card dj-explain dj-fold">
        <summary>{tidy(title)}</summary>
        {children}
      </details>
    );
  return (
    <section className="pro-card dj-explain">
      <h2 className="dj-h">{title}</h2>
      {children}
    </section>
  );
}


/** 「不用」记在本机，以后哪一项都不再问。 */
export const NO_SAVE = 'huangli.noSaveBirth';
export { putBirth, type Someone };
/** 还没满 18 岁；两个人的推算同一个判断、同一句话（合婚第四轮 v14f-1，宿曜盲审五 w14f-5）。 */
export const minor = (b: string) => `${Number(b.slice(0, 4)) + 18}${b.slice(4)}` > nowParts().date;
export const minorSay = (who: string, what: string) => `${who}还没满 18 岁，${what}等成年以后再看。要是有大人想和孩子谈恋爱、还叫孩子瞒着，告诉家里人或老师。`;
/** 这个生日家里已经有人用了：孩子、长辈（只填了年的比年）、「家里的日子」、TA、过世的人（盲审五 w12m-1：宝宝的生日被存成了妈妈自己的）。 */
export const known = (jia: Jia, b: string) => [...(jia.kids ?? []).map((k) => k.birth), ...readFamily().map((x) => x.from), readTa()?.birth].includes(b)
  || (jia.elders ?? []).some((e) => (elderBorn(e) || String(e.year)) === (elderBorn(e) ? b : b.slice(0, 4)))
  || (() => { try { return localStorage.getItem('huangli.wang') === JSON.stringify(b); } catch { return false; } })();
/** 手填的一个生日存成谁：先问清是谁的。小孩子的不问是不是自己，中年往上的不问是不是孩子。 */
const whose = (jia: Jia, me: Someone): [string, () => Jia][] => {
  const age = Number(nowParts().date.slice(0, 4)) - Number(me.birth.slice(0, 4)), time = me.time || undefined;
  const two = !me.sex && !(jia.single ?? !(jia.kids?.length || jia.engaged)); // 填了孩子、准备结婚的有两个位子，不知道男女就会放错
  return [
    ...(age < 12 ? [] : two ? (['男', '女'] as const).map((sex): [string, () => Jia] => [`我自己的（${sex}）`, () => putBirth(jia, { ...me, sex })]) : [['我自己的', () => putBirth(jia, me)] as [string, () => Jia]]),
    ...(age < 40 && (jia.kids ?? []).length < 6 ? [['孩子的', () => ({ ...jia, kids: [...(jia.kids ?? []), { name: '', birth: me.birth, time, sex: me.sex || undefined }] })] as [string, () => Jia]] : []),
    ...(age >= 40 && (jia.elders ?? []).length < MAX_ELDERS ? [['长辈的', () => { const l = lunarOf(me.birth); return { ...jia, elders: [...(jia.elders ?? []), { name: '长辈', year: l.y, lunar: `${Math.abs(l.m)}-${l.d}`, ...(l.m < 0 ? { run: true } : {}) }] }; }] as [string, () => Jia]] : []),
  ];
};
/**
 * 第十轮 p36-7：手填了自己的生日、「我家」还没填的，结论下问一句要不要存；点了才存，点「不用」以后不再问。
 * me：一个人；pair：合婚的男女两人（couple：准备结婚、已婚的一起存；恋爱中的问哪位是自己）。
 */
export function SaveBirth({ me, pair, couple }: { me?: Someone; pair?: [Someone, Someone]; couple?: '准备结婚' | '已婚' }) {
  const [jia, save] = useJia();
  const [state, setState] = useState<'ask' | 'saved' | 'no'>(() => {
    try { return localStorage.getItem(NO_SAVE) ? 'no' : 'ask'; } catch { return 'ask'; }
  });
  const put = (j: Jia) => { save(j); setState('saved'); };
  if (state === 'saved') return <p className="dj-save no-print" role="status">{tidy([`已存进「我家」，${stays('home')}。去`, <a key="a" className="dj-inline" href="#/today">今日</a>, '看冲不冲。'])}</p>;
  if (state === 'no' || jia.birth || jia.nvBirth || !(me?.birth || pair) || (pair ?? [me!]).some((p) => p.birth < '1901-01-01' || p.birth > nowParts().date || known(jia, p.birth))) return null;
  const opts: [string, () => Jia][] = me ? whose(jia, me)
    : couple ? [['存两人的', () => ({ ...jia, single: undefined, engaged: couple === '准备结婚' || undefined, birth: pair![0].birth, time: pair![0].time || undefined, tz: pair![0].tz || undefined, nvBirth: pair![1].birth, nvTime: pair![1].time || undefined, nvTz: pair![1].tz || undefined })]]
    : [['我是男方', () => putBirth(jia, { ...pair![0], sex: '男' })], ['我是女方', () => putBirth(jia, { ...pair![1], sex: '女' })]];
  return (
    <section className="dj-save no-print" aria-label="存进「我家」">
      <p>{tidy(couple ? '这是你们俩自己的生日吗？是就存进「我家」，每天说冲不冲。' : pair ? '把自己的生日存进「我家」？每天说冲不冲。' : '这是谁的生日？点一下就存进「我家」，每天说冲不冲。')}</p>
      <div className="dj-share">
        {opts.map(([t, j]) => <button key={t} type="button" onClick={() => put(j())}>{t}</button>)}
        <button type="button" onClick={() => { try { localStorage.setItem(NO_SAVE, '1'); } catch { /* 存不了：只是这次不问 */ } setState('no'); }}>不用</button>
      </div>
    </section>
  );
}

/** 称呼里有英文字母的（TA、Amy）：和挨着的汉字之间留一个空格（「把 TA 存下」「今天和 TA」；f30-5）。 */
export const gapName = (s: string) => s.replace(/([\u4e00-\u9fff])(?=[A-Za-z])|([A-Za-z])(?=[\u4e00-\u9fff])/g, '$1$2 ');
/**
 * 把对方也存下（N17-4）：恋爱中合婚、宿曜看两人的，结论下问一次；一点就存进「今天和 TA」，自己的生日没存过的一起存。
 * me、ta：自己和对方；合婚说不出哪位是自己的给 pair，点「我是男方」「我是女方」就知道另一位是 TA。已经存过 TA、替别人算的不问。
 */
/** 存在本机的那张单子末尾说一次「Safari 会清掉，加到主屏幕就不会」；小六壬、解梦、起名收藏共用。 */
export const KeepNote = lazyRetry(() => import('../KeepLine').then((m) => m.KeepNote), undefined, <></>);
export const SaveTa = lazyRetry(() => import('./SaveTa').then((m) => m.SaveTa), undefined, <></>);

/** 设计复审 g4-6：古书论日、论年、坐向配日子、门水方位能做成图、复制文字；第十轮 p25-3、p38-5：小六壬、眼跳、宿曜、本命、出行也要，挪到共用。 */
/** note：图底和复制文字末尾那一句，不给就是各处同一句的 CARD_NOTE（D-0047 第 59–63 条后：小儿关煞另写一句）。 */
export function ShareBar({ tool, big, sub, lines, path, note }: { tool: string; big: string; /** 大字下一行小字，如说的是哪几天 */ sub?: string; lines: string[]; path: string; note?: string }) {
  const [shared, setShared] = useState(''), now = [big, sub, ...lines].join('\n');
  useEffect(() => setShared(''), [now]); // 换了内容，「已复制」说的是上一份（盲审六 x30f-13）
  // App 里 location 不是网址，发出去的一律写官网；参数里直接写了汉字、空格的转成 %XX（f30-5：聊天软件认链接认到汉字就断），已经转过的不动
  const url = `${shareBase()}#/tuisuan/${path.replace(/[^\x21-\x7e]+/g, encodeURIComponent)}`;
  return (
    <div className="dj-share no-print">
      {/* 第十一轮 r38-2：地址里带着结果的，图上的二维码也带，扫了先看到这个结果 */}
      <button type="button" onClick={() => shareCard({ tool, big, sub, lines, file: tool, note, qr: path.includes('?') ? { url, caption: '扫码看看，自己也算' } : undefined })}>分享图片</button>
      <button type="button" onClick={async () => setShared(await copyWords([`${tool}（问卦•黄历）`, big, sub, ...lines.map(cardLine), note ? `（${note}）` : `（${CARD_NOTE}）`, url].filter(Boolean).join('\n')))}>复制文字</button>
      {shared && <span role={toldAs(shared)}>{shared}</span>}
    </div>
  );
}

/**
 * 表单里不好懂的词：标签下面一行白话（创始人 2026-12-16「人不知道这都啥意思」）。
 * 写在 label 里的：读屏原来把整段提示当这一栏的名字念。提示不算进名字（aria-hidden），改挂成这一栏的说明（aria-describedby 引用的照样读得到）；做法同 Bad。
 */
export function Hint({ children, tail }: { children: string; tail?: ReactNode }) {
  return <small {...useLabelNote()} className="alm-jia-small">{tidy(children)}{tail}</small>;
}
export const JIAN_HINT = '一圈分二十四个朝向，每个占 15 度。大门没有正对这个朝向、往旁边一个朝向偏出去 3 度以上，古书叫「兼」。这要用罗盘细量，手机常差几度，定不了；没细量过的选第一项。';
const SHAN_KEY = 'huangli.lastShan';
export const keepShan = (s: string) => { try { if (s) localStorage.setItem(SHAN_KEY, s); } catch { /* 无痕窗口：只在本页记着 */ } };
/** 上次在推算里选的大门朝向：「我家」没填房子时，别的几项先带上（第十轮 p17-10：每个工具都要重选）。 */
export function lastShan(): string {
  try {
    const s = localStorage.getItem(SHAN_KEY) ?? '';
    return SHAN_RING.includes(s) ? s : '';
  } catch {
    return '';
  }
}
/** 选大门朝向：和「我家」同一套八个方向按钮，24 个细方向和指南针度数收在「更细」里（第十轮 p17-10）。optional：可以不选。 */
export function ShanPick({ at, value, onChange, hint = '', optional }: { at?: BadAt; value: string; onChange: (s: string) => void; hint?: string; optional?: boolean }) {
  const pick = (s: string) => {
    keepShan(s);
    onChange(s);
  };
  return (
    <Bad at={at}>{(err) => (
      <div className="dj-face pro-wide">
        <b>房子大门朝向{optional && '（选填）'}</b>
        <Hint>{`${hint}站在大门口往外看，门对着哪边就点哪边；住公寓的看自家入户门，不是楼门，也不是窗。`}</Hint>
        {err}
        <Direction value={value} onChange={pick} allowNone={optional} none={optional && !value} />
        {/* 与选好后出现的「已选」行等高，避免下面几格突然下移；没填报错时换成红字那一行，选填的「不知道朝向」那颗已经亮着，不另说 */}
        {!value && !at && !optional && <p className="alm-jia-small">还没选大门朝向</p>}
      </div>
    )}</Bad>
  );
}
/** 兼向选项（推算 C11）：「门朝南、略偏东」，不写「门往南偏东偏一点」。 */
export const jianSay = (main: string, p: string) => (main.includes('偏') ? `门朝${main}、略偏向${p.length === 1 ? `正${p}` : p.replace(/偏.*$/, '')}` : `门朝${main}、略偏${p.split('偏')[1] ?? p}`);
/** 坐向那次是按别的一套算的。 */
export const zxOtherSet = (saved: unknown, jia: Jia) => { const s = (saved as { set?: string } | undefined)?.set; return s !== undefined && s !== (jia.name ?? ''); };

/** 坐向工具里手填了和「我家」这一套主事人不同的生日。 */
export const typedBirth = (jia: Jia, birth: string) => !!birth && birth !== (leadBirth(jia) ?? '');
/** 坐向工具按一个人称呼：「我家」选了一个人，或还没填大人的生日（第六轮 I-03）。 */
export const soloOf = (jia: Jia) => !!jia.single || (!jia.birth && !jia.nvBirth);
/** 坐向、哪年哪月动工按谁、哪处房子算的那一套；去选日子也带这一套。 */
export const zxJia = (jia: Jia, shan: string, birth: string): Jia => {
  const k = wifeLead(jia) ? (['nvBirth', 'nvTime'] as const) : (['birth', 'time'] as const);
  // 第六轮 I-03：「我家」没填大人的生日（新用户直接在这里填自己的生日），就是「你」一个人，不假设有丈夫、妻子
  const solo = soloOf(jia);
  // 第九轮回归（v14-B2）：手填的生日和这一套主事人的不同，是另一个人（多半是自己）——按「你」一个人算，不套这一套的称呼、不带配偶
  if (typedBirth(jia, birth)) return { single: true, birth, time: bornOf(jia, birth).time || undefined, tz: bornOf(jia, birth).tz, shan, ...(jia.single ? { sex: jia.sex } : {}) }; // 一个人那一套改生日：性别照这一套（单身女性的出生年同时当女命）
  return { ...jia, [k[0]]: birth || undefined, [k[1]]: birth === jia[k[0]] ? jia[k[1]] : undefined, shan, noHouse: undefined, places: undefined, ...(solo ? { single: true } : {}) };
};
