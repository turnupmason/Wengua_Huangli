/**
 * 推算工具共用的部件（2026-12-15 从 Tools.tsx 拆出，新工具各自一个文件时共用）：试用记账、输入框、结果区、错话、解释一节。
 */
import { shareBase } from '../../domain/calendarShare';
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { openAccount } from '../AccountFrame';
import { tidy, tidyUser } from '../tidy';
import { onDesk } from '../../services/deviceZone';
import { stays } from '../../services/stays';
import { retryAll, useNetOnce } from '../common';
import { MAX_DAY, MIN_DAY, SHAN_RING, chosenZone, cityName } from '../../domain/almanacShared';
import { Direction, useLabelNote } from '../JiaCard';
import { askSide, meBirth, normTime, useJia, type Jia } from '../../services/jia';
import { exName, putTa, useTa } from '../../services/ta';
import { hasNativeBridge } from '../../services/platform';
import { SettingsLink } from '../NoNotify';
import { NO_NOTIFY, readRemind, taOn, turnOn } from '../../services/remind';
import { CARD_NOTE, cardLine, shareCard, copyWords } from './toolShare';
import { noteRecent } from '../../domain/dianji';
import { joinLabel } from '../../domain/products';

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
export const ANIMALS = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

/**
 * 免费试用（D-0021 第 26 点）。第五轮 D-06、D-11、I-04：出了结果才记下用过（<Spend>）；用完（D-0038：每天 1 次的当场，其余第二天起）「测算」换成开通的一句；
 * saved 是上次试用的输入：回来时按它重算一次，只给看。
 */
export type Trial = { spent: boolean; spend: (input: unknown) => void; saved?: unknown; note: string; /** 结果后面的空位：结果在屏上时，开通按钮放到那里（r06-31-6） */ tail?: HTMLElement | null };
export const TrialCtx = createContext<Trial | null>(null);
/**
 * 从结果里点出去（去挑日子、看原文）再返回，结果和翻到的位置都还在（原来填的还在、结果没了，要再点一次「测算」）：
 * 历史记录上只记「这一条出过结果」，填的内容只留在内存里；改过没重算的不算。
 */
const routeId = () => /^#\/(?:tuisuan|dianji\/tool)\/(\w+)/.exec(location.hash)?.[1] ?? '';
const seen = new Map<string, unknown>();
const cameBack = () => !!routeId() && history.state?.ran === routeId() && seen.has(routeId());
/** 放在有结果的地方：一出结果就记下这一项用过（校验不过、零结果不放）；当天改了重算，留最后一次的输入。free：不算次数、不进「最近用过」，只管返回时还在（求助的话）。 */
export function Spend({ input, free }: { input: unknown; free?: boolean }) {
  const t = useContext(TrialCtx);
  useEffect(() => {
    if (t && !t.spent && !free) t.spend(input);
    const id = routeId();
    if (!id) return;
    if (!free) noteRecent(id);
    seen.set(id, input);
    try { history.replaceState({ ...(history.state ?? {}), ran: id }, '', location.href); } catch { /* 记不了：返回时再点一次 */ }
  }, [JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
/** 上次试用的输入（用作输入框的初值）。 */
export const useSaved = <T,>() => {
  const [back] = useState(() => (cameBack() ? seen.get(routeId()) : undefined));
  return (useContext(TrialCtx)?.saved ?? back) as T | undefined;
};
// 草稿只留在当前标签页的内存中，切换账号时清除。试用回看始终用当时的输入，不自动提交草稿。
export const drafts = new Map<string, { value: unknown; scope: string }>();
if (typeof window !== 'undefined') window.addEventListener('huangli:auth-changed', () => { drafts.clear(); seen.clear(); typed.me = typed.kid = undefined; });
/** 「我家」没填时，在一项推算里填过的生日，打开别的推算先带上（第十轮复测 p17-10）。满十八岁算大人的，没满算孩子的。只记在内存里，关了页面、换了账号就没有。 */
type Typed = { birth: string; time?: string; sex?: '男' | '女' | '' };
const typed: { me?: Typed; kid?: Typed } = {};
export const lastBirth = (who: 'me' | 'kid'): Typed | undefined => typed[who];
export function noteBirth(p: Typed) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.birth)) return;
  const today = nowParts().date;
  const who = p.birth <= `${Number(today.slice(0, 4)) - 18}${today.slice(4)}` ? 'me' : 'kid';
  typed[who] = { ...(typed[who]?.birth === p.birth ? typed[who] : {}), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) } as Typed;
}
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
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31' ? d : '';
};
/** 有上次试用的输入：进页面就按它算一次（run 用第一次渲染时的输入，也就是 saved）。linked：今日页带日子过来的，也直接出结果（第十轮复测 p01-N3、p08-N1、p22-N3）。 */
export function useReplay(run: () => void, linked = false) {
  const saved = useSaved();
  const spent = useContext(TrialCtx)?.spent;
  useEffect(() => {
    if (saved !== undefined || (linked && !spent)) run();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/** 输入区 + 「测算」按钮（runLabel 可改名，如解梦叫「解梦」）；输入变了而未重新测算时提示。 */
export function Form({ title, showTitle, lead, note, children, onRun, stale, busy, runLabel = '测算' }: { title: string; showTitle?: boolean; lead?: ReactNode; note?: ReactNode; children: ReactNode; onRun: () => void; stale: boolean; busy?: boolean; runLabel?: string }) {
  const trial = useContext(TrialCtx);
  const used = !!trial?.spent;
  /** 已经为它拦过一次的那句「没认出来」：不改、再点一次，就当这一格没填。 */
  const toldBad = useRef<Element | null>(null);
  return (
    <section className="pro-card">
      {/* 第五轮 L-41：页面 h1 下面直接是这一层，用 h2，读屏不跳级 */}
      {/* 第十轮复测 p32-5：页顶已有一句说明和「怎么用」，这层标题只给读屏，按钮进得了首屏；标题就是问题本身的（解梦、做七）照样露出来 */}
      <h2 className={showTitle ? 'dj-h' : 'sr'}>{title}</h2>
      {/* fix16 E-15：免费用过、输入已锁，不再教「改一下日期再点测算」 */}
      {lead && !used && <div className="dj-howto">{tidy(lead)}</div>}
      <form
        className="pro-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          // D-0047：日期、时刻框里刚打了认不出的字（如 25:99，框下已说怎么写、框里回到原样）：这一下不出结果，回到那一格；不改再点一次才按没填算
          const hint = e.currentTarget.querySelector('.zh-in-bad');
          if (hint && hint !== toldBad.current) { toldBad.current = hint; const box = hint.previousElementSibling?.querySelector('input'); box?.focus({ preventScroll: true }); box?.scrollIntoView?.({ block: 'center', behavior: 'instant' }); return; }
          toldBad.current = hint;
          if (!used && !busy) onRun();
        }}
      >
        {/* 第六轮 I-02：用过免费试用后输入框锁住（留着那次填的），免得改了日子、下面还是上次的结果 */}
        <fieldset className="dj-lockset" disabled={used || busy}>{children}</fieldset>
        {trial && !used && <p className="dj-lead pro-wide" role="note">{tidy(trial.note)}</p>}
        {/* 第六轮 I-05：「已经用过了」只在页顶说一次，这里只留开通按钮 */}
        {used ? ((btn) => (trial?.tail ? createPortal(btn, trial.tail) : btn))(
          <p className="dj-run pro-wide"><button type="button" onClick={() => openAccount('join')}>{joinLabel(title)}，继续{runLabel}</button></p>
        ) : (
          <div className="dj-run pro-wide">
            <button type="submit" disabled={busy}>{busy ? '正在查…' : runLabel}</button>
            {stale && <span>输入已改动，点「{runLabel}」看新结果</span>}
            <BusySay busy={!!busy} />
          </div>
        )}
      </form>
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
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, spent]);
  return ref;
}
/** 读屏播报的一句（看不见）。 */
export const Live = ({ say }: { say: string }) => <p className="sr" aria-live="polite">{tidy(say)}</p>;

/**
 * 哪一栏填得不对（2026-12-14 交互自查：错话原来写在下面的结果区，页面滚走，也不说是男方还是女方）：
 * fail(栏, 话) 记下；<Bad at={at(栏)}> 包住那一栏，话写在栏下、点名是哪一栏，标 aria-invalid，焦点移到这一栏。
 */
export type BadAt = { k: string; msg: string; n: number } | null;
export function useBad() {
  const [bad, setBad] = useState<BadAt>(null);
  return {
    bad,
    fail: (k: string, msg: string) => setBad((b) => ({ k, msg, n: (b?.n ?? 0) + 1 })),
    ok: () => setBad(null),
    at: (k: string) => (bad?.k === k ? bad : undefined),
  };
}
export function Bad({ at, children }: { at?: BadAt; children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // BirthInput 等现成的栏不收 aria 属性，直接标在里面的输入框上
    const box = ref.current?.querySelector<HTMLElement>('input:not([type=checkbox]), select, textarea');
    // 第十轮 p17-10：大门朝向改成八个按钮，输入框收在没展开的「更细」里，标在第一颗按钮上才滚得过去
    const el = box?.closest('details:not([open])') ? ref.current?.querySelector<HTMLElement>('button') : box;
    if (!el) return;
    const ids = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== id);
    if (at) {
      el.setAttribute('aria-invalid', 'true');
      ids.push(id);
    } else el.removeAttribute('aria-invalid');
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
    if (at) {
      // iPhone 上程序聚焦下拉框、日期时间框会直接弹出选择轮，盖住下面这句错话（2026-12-14 模拟器核对）：触屏上这几种只翻过去、标红，不聚焦
      const pops = el instanceof HTMLSelectElement || /^(date|time|datetime-local|month)$/.test((el as HTMLInputElement).type ?? '');
      if (!(pops && window.matchMedia?.('(pointer: coarse)').matches)) el.focus({ preventScroll: true });
      el.scrollIntoView?.({ block: 'center', behavior: 'instant' });
    }
  }, [at?.msg, at?.n, id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="dj-field">
      {children}
      {at && <p id={id} className="dj-lead pro-wide is-error dj-field-err" role="alert">{tidy(at.msg)}</p>}
    </div>
  );
}
/** 1901-01-01 起：生日、过世的日子、古书论日在本机算，lunar-javascript 从这天起都算得了；选日子的资料从 MIN_DAY 起。 */
export const RANGE_SAY = '1901 到 2099 年间的日子';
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
const NO_SAVE = 'huangli.noSaveBirth';
type Someone = { birth: string; time?: string; tz?: string; sex?: '男' | '女' | '' };
const putBirth = (jia: Jia, p: Someone): Jia => {
  const single = jia.single ?? !(jia.kids?.length || jia.engaged);
  const got = { time: p.time || undefined, tz: p.tz || undefined };
  return !single && p.sex === '女' ? { ...jia, nvBirth: p.birth, nvTime: got.time, nvTz: got.tz } : { ...jia, single, birth: p.birth, ...got, ...(single && p.sex ? { sex: p.sex } : {}) };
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
  if (state === 'no' || jia.birth || jia.nvBirth || !(me?.birth || pair)) return null;
  const opts: [string, () => Jia][] = me ? [['存', () => putBirth(jia, me)]]
    : couple ? [['存两人的', () => ({ ...jia, single: undefined, engaged: couple === '准备结婚' || undefined, birth: pair![0].birth, time: pair![0].time || undefined, tz: pair![0].tz || undefined, nvBirth: pair![1].birth, nvTime: pair![1].time || undefined, nvTz: pair![1].tz || undefined })]]
    : [['我是男方', () => putBirth(jia, { ...pair![0], sex: '男' })], ['我是女方', () => putBirth(jia, { ...pair![1], sex: '女' })]];
  return (
    <section className="dj-save no-print" aria-label="存进「我家」">
      <p>{tidy(`把${couple ? '两人的生日' : pair ? '自己的生日' : '这个生日'}存进「我家」？以后今日页会告诉你冲不冲。`)}</p>
      <div className="dj-share">
        {opts.map(([t, j]) => <button key={t} type="button" onClick={() => put(j())}>{t}</button>)}
        <button type="button" onClick={() => { try { localStorage.setItem(NO_SAVE, '1'); } catch { /* 存不了：只是这次不问 */ } setState('no'); }}>不用</button>
      </div>
    </section>
  );
}

/**
 * 把对方也存下（N17-4）：恋爱中合婚、宿曜看两人的，结论下问一次；一点就存进「今天和 TA」，自己的生日没存过的一起存。
 * me、ta：自己和对方；合婚说不出哪位是自己的给 pair，点「我是男方」「我是女方」就知道另一位是 TA。已经存过 TA、替别人算的不问。
 */
/** 称呼里有英文字母的（TA、Amy）：和挨着的汉字之间留一个空格（「把 TA 存下」「今天和 TA」；f30-5）。 */
export const gapName = (s: string) => s.replace(/([\u4e00-\u9fff])(?=[A-Za-z])|([A-Za-z])(?=[\u4e00-\u9fff])/g, '$1$2 ');
export function SaveTa({ me, ta, pair, call }: { me?: Someone; ta?: Someone; pair?: [Someone, Someone]; call: string }) {
  const [jia, save] = useJia();
  const had = useTa();
  const [name, setName] = useState('');
  const [state, setState] = useState<'ask' | 'saved' | 'no'>('ask');
  const [ok, setOk] = useState<boolean>();
  const ring = hasNativeBridge() && !!readRemind().birth && taOn(); // 真开着才写「会提醒」（N17g-5）
  const mine = meBirth(jia);
  const no = () => { try { return localStorage.getItem(NO_SAVE); } catch { return null; } };
  const i = pair && mine ? pair.findIndex((p) => p.birth === mine) : -1;
  const [self, other] = i >= 0 ? [pair![i], pair![1 - i]] : [me, ta];
  const put = (a: Someone, b: Someone, quiet = exName(name)) => {
    if (!putTa({ name: name.trim() || call, birth: b.birth, ...(quiet ? { quiet: true as const } : call === '对象' && !exName(name) ? { mate: true as const } : {}) })) return setState('no');
    // 两人生日都存过、只是没说自己是哪一位的：对得上就记下是哪一位，已存的生日不覆盖
    if (askSide(jia)) { const self = a.birth === jia.birth ? '男' : a.birth === jia.nvBirth ? '女' : undefined; if (self) save({ ...jia, self }); } else if (!mine) save(putBirth(jia, a));
    setState('saved');
  };
  if (state === 'saved' && had) return <p className="dj-save no-print" role="status">{tidyUser(gapName(had.quiet ? `好，${had.name}只记着，不提醒。想看哪天，今日页「今天和${had.name}」里点一下。` : `存好了。每天打开今日页，最上面那块就有「今天和${had.name}」：合不合适见，往后哪天约。`))}<a className="dj-inline" href="#/today">去看看</a>{hasNativeBridge() && !had.quiet && (ok === undefined ? !ring && <button type="button" className="dj-inline" onClick={() => void turnOn({ ta: true, birth: true }).then(setOk)}>{tidyUser(gapName(`${had.name}的生日、合适见的日子，到时说一声`))}</button> : <><br />{tidy(ok ? '好，到时说一声。' : NO_NOTIFY)}{!ok && <SettingsLink />}</>)}</p>;
  if (had || state === 'no' || no() === 'ta' || (no() && !mine) || (other ? !other.birth || (!!mine && self?.birth !== mine) || self?.birth === other.birth : !pair || !!mine)) return null;
  return (
    <section className="dj-save no-print" aria-label="把对方存下">
      <p>{tidyUser(gapName(`把${name.trim() || call}存下，以后天天看你俩哪天合适见。`))}</p>
      {/* f30-1：这一格原来是没样式的小框（高 30、圆 5），套上表单的类，和别的输入框一个样 */}
      <div className="pro-form"><label>怎么称呼（选填）<input value={name} maxLength={8} placeholder="如：小林" onChange={(e) => setName(e.target.value)} /></label></div>
      <div className="dj-share">
        {other ? <><button type="button" onClick={() => put(self!, other)}>存下</button><button type="button" onClick={() => put(self!, other, true)}>只记着，不提醒</button></> : (['男', '女'] as const).map((s, k) => <button key={s} type="button" onClick={() => put({ ...pair![k], sex: s }, pair![1 - k])}>存下，我是{s}方</button>)}
        <button type="button" onClick={() => { try { localStorage.setItem(NO_SAVE, 'ta'); } catch { /* 存不了：只是这次不问 */ } setState('no'); }}>不用</button>
      </div>
      <p><small>{tidy(gapName(`存下以后，${name.trim() || 'TA'}的生日也记进「家里的日子」${ring ? '，到日子、合适见面的前一晚会提醒' : ''}。${stays('home', '生日和称呼')}。`))}</small></p>
    </section>
  );
}

/** 设计复审 g4-6：古书论日、论年、坐向配日子、门水方位能做成图、复制文字；第十轮 p25-3、p38-5：小六壬、眼跳、宿曜、本命、出行也要，挪到共用。 */
/** note：图底和复制文字末尾那一句，不给就是各处同一句的 CARD_NOTE（D-0047 第 59–63 条后：小儿关煞另写一句）。 */
export function ShareBar({ tool, big, lines, path, note }: { tool: string; big: string; lines: string[]; path: string; note?: string }) {
  const [shared, setShared] = useState('');
  // App 里 location 不是网址，发出去的一律写官网；参数里直接写了汉字、空格的转成 %XX（f30-5：聊天软件认链接认到汉字就断），已经转过的不动
  const url = `${shareBase()}#/tuisuan/${path.replace(/[^\x21-\x7e]+/g, encodeURIComponent)}`;
  return (
    <div className="dj-share no-print">
      {/* 第十一轮 r38-2：地址里带着结果的，图上的二维码也带，扫了先看到这个结果 */}
      <button type="button" onClick={() => shareCard({ tool, big, lines, file: tool, note, qr: path.includes('?') ? { url, caption: '扫码看看，自己也算' } : undefined })}>分享图片</button>
      <button type="button" onClick={async () => setShared(await copyWords([`${tool}（问卦•黄历）`, big, ...lines.map(cardLine), note ? `（${note}）` : `（${CARD_NOTE}）`, url].filter(Boolean).join('\n')))}>复制文字</button>
      {shared && <span role="status">{shared}</span>}
    </div>
  );
}

/**
 * 表单里不好懂的词：标签下面一行白话（创始人 2026-12-16「人不知道这都啥意思」）。
 * 写在 label 里的：读屏原来把整段提示当这一栏的名字念。提示不算进名字（aria-hidden），改挂成这一栏的说明（aria-describedby 引用的照样读得到）；做法同 Bad。
 */
export function Hint({ children }: { children: string }) {
  return <small {...useLabelNote()} className="alm-jia-small">{tidy(children)}</small>;
}
export const JIAN_HINT = '一圈分二十四个朝向，每个占 15 度。大门没有正对这个朝向、往旁边一个朝向偏出去 3 度以上，古书叫「兼」。这要用罗盘细量，手机常差几度，定不了；没有细量过，就选第一项。';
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
    <Bad at={at}>
      <div className="dj-face pro-wide">
        <b>房子大门朝向{optional && '（选填）'}</b>
        <Hint>{`${hint}站在大门口往外看，门对着哪边就点哪边；住公寓的看自家入户门，不是楼门，也不是窗。`}</Hint>
        <Direction value={value} onChange={pick} allowNone={optional} none={optional && !value} />
        {/* 与选好后出现的「已选」行等高，避免下面几格突然下移；没填报错时换成红字那一行，选填的「不知道朝向」那颗已经亮着，不另说 */}
        {!value && !at && !optional && <p className="alm-jia-small">还没选大门朝向</p>}
      </div>
    </Bad>
  );
}
/** 兼向选项（推算 C11）：「门朝南、略偏东」，不写「门往南偏东偏一点」。 */
export const jianSay = (main: string, p: string) => (main.includes('偏') ? `门朝${main}、略偏向${p.length === 1 ? `正${p}` : p.replace(/偏.*$/, '')}` : `门朝${main}、略偏${p.split('偏')[1] ?? p}`);
