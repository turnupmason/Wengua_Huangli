/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EVENT_LIST, MAX_DAY, MIN_DAY, TIME_BASIS, ruleOf, ymd, type AlmanacLeafData, type AlmanacZiliao, type EventId } from '../domain/almanacShared';
import { RANGE_TEXT as RANGE, errText, fetchLeaf, fetchOften, fetchZiliao, prefetchDays, type OftenAnswer, type OftenItem } from '../services/api';
import { pickDefaults } from '../services/pickArgs';
import { isDayHour, isNightHour, jieTag } from '../domain/hourSay';
import { todayShareText } from '../domain/share';
import { todayImageContent, todayImageFile } from '../domain/shareImage';
import { explainWangxiang } from '../domain/leafExplain';
import { laoJi, noTravel, starPlain, yiOrder } from '../domain/plain';
import { AlmanacLeaf, EventPicker, HourClock, HourList, WEEK, useNetOnce, useRemote } from './common';
import { ShareButtons } from './ShareButtons';
import { holidayDefault } from './PickView';
import { todayHoursShort } from '../domain/share';
import { shenGloss, taishenOnly } from '../domain/plain';
import { expecting, useJia } from '../services/jia';
import { JiaCard, SetSwitch } from './JiaCard';

const cnDay = (date: string, noYear = false) => {
  const [y, m, d] = date.split('-').map(Number);
  return [`${noYear ? '' : `${y}年`}${m}月${d}日`, `星期${WEEK[new Date(y, m - 1, d).getDay()]}`] as const;
};
/** 今天、明天、昨天（第四轮 H-23）。 */
export const relDay = (date: string, today: string) => ({ [today]: '今天', [addDays(today, 1)]: '明天', [addDays(today, -1)]: '昨天' })[date] ?? '';
const cnDate = (date: string) => cnDay(date).join(' ');
/**
 * 快捷事项（第五轮 Q-15、H-07：年轻人常看的出行、理发、考试排前头；H-13：面试当天看「应试赴考」，入职另一颗；H-25：加白事直达）。
 */
const QUICK: [EventId, string][] = [['chuxing', '出行'], ['titou', '理发'], ['kaoshi', '考试面试'], ['jiaqu', '结婚'], ['banjia', '搬家'], ['kaiye', '开业'], ['zhuangxiu', '装修'], ['shangren', '入职'], ['manyue', '宝宝满月'], ['anzang', '出殡安葬'], ['saomu', '上坟'], ['zaizhong', '种地']];
/** 常看的几件（D-0022 第 35 点，H-41）：默认出行、理发、签约、搬家，可换（最多 5 件），存本机。 */
const OFTEN_KEY = 'huangli.often';
const OFTEN_DEFAULT: EventId[] = ['chuxing', 'titou', 'qiyue', 'banjia'];
const OFTEN_MAX = 5;
const IDS = new Set(EVENT_LIST.map((e) => e.id));
function readOften(): EventId[] {
  try {
    const v = JSON.parse(localStorage.getItem(OFTEN_KEY) ?? 'null');
    if (Array.isArray(v)) return v.filter((x): x is EventId => IDS.has(x)).slice(0, OFTEN_MAX);
  } catch {
    /* 读不到用默认 */
  }
  return OFTEN_DEFAULT;
}
const labelOf = (id: EventId) => EVENT_LIST.find((e) => e.id === id)?.label ?? id;
/** 规则组 1.27.0 的 oftenMark：按 leaf.tiers（通用、不按我家）标宜平忌；今日首行用下面 useOften（按我家、为谁办，和选日子同一个判定），两者在一致性测试里互相对照。 */
/** 日常小事：诸事不宜、月忌、杨公忌只管大事（总评「小事、日常出门可以」），书上没单独列忌就不标忌（创始人 2026-12-09）。 */
const DAILY = new Set<EventId>(['titou', 'muyu', 'kaoshi', 'qiuyi', 'caiyi', 'xiezhen', 'jisi', 'saomu', 'qifu', 'chuaner', 'diaoyu', 'zaihua', 'duanru', 'zuolan', 'titai']);
/** 这件事这天在通用宜忌里是宜、忌还是平（书上没列）；诸事不宜、月忌、杨公忌的日子，日常小事以外没列的也算忌。同一判定的新名字（宝宝满月→宴客）看原来那一件。 */
export function oftenMark(id: EventId, f: Pick<AlmanacLeafData, 'yi' | 'ji' | 'tiers'>): '宜' | '忌' | '平' {
  // 1.27.0（D-0023 第 1 点）：和选日子同一个等级（服务器 leaf.tiers）：上吉、次吉标宜，凶、大凶标忌，平标平
  const t = f.tiers?.[id];
  if (t) return t === '上吉' || t === '次吉' ? '宜' : t === '平' ? '平' : '忌';
  const r = ruleOf(id);
  const l = labelOf(r);
  return f.yi.includes(l) ? '宜' : f.ji.includes(l) || (!DAILY.has(r) && (f.ji.includes('诸事不宜') || !!laoJi(f.ji))) ? '忌' : '平';
}
const short = (id: EventId) => QUICK.find(([e]) => e === id)?.[1] ?? labelOf(id);
const GOOD = new Set(['上吉', '次吉']);
/** 「换」面板先摆出年轻人常加的几件（第六轮 H-25：考试、看病要切分组才找得到）。 */
const OFTEN_ADD: EventId[] = [...QUICK.map(([e]) => e), 'qiuyi', 'muyu', 'qiyue', 'dinghun'].filter((e, i, a): e is EventId => IDS.has(e as EventId) && a.indexOf(e) === i) as EventId[];
/**
 * 常看的几件这几天的等级（第六轮 D-0023 第 1 点，A-02、A-03、A-04）：和「选日子」同一个结论——同一天同一件事，
 * 按选日子默认按的人（我家、为谁办、新人、店铺）由服务器同一个判定函数算，今日页不再按通用宜忌自己判。
 * 婚嫁没选新人生肖时没有结论（选日子那边也要先选），不标。days：从 date 起 8 天（「最近的好日子」也用）。
 */
export function useOften(date: string, ids: EventId[], n = 8) {
  const [jia] = useJia();
  const today = ymd(new Date());
  const items: OftenItem[] = ids.flatMap((e) => {
    const a = pickDefaults(e, jia, today);
    return e === 'jiaqu' && !a.couple ? [] : [{ e, couple: a.couple, zhu: a.zhu }];
  });
  const key = items.length ? `often:${date}:${n}:${JSON.stringify(items)}` : null;
  const r = useRemote<OftenAnswer>(key, () => fetchOften(date, n, items));
  const ok = r.dataKey === key && r.data?.days[0]?.date === date ? r.data : null;
  const tierOn = (id: EventId, k = 0) => {
    const i = items.findIndex((x) => x.e === id);
    return ok && i >= 0 ? ok.days[k]?.tiers[i] : undefined;
  };
  return { ok, tierOn };
}
/** 宝宝满百日前（第六轮 H-26）：快捷条把「宝宝满月」提到前面。 */
const quickFor = (kidNew: boolean) => (kidNew ? [...QUICK.filter(([e]) => e === 'manyue'), ...QUICK.filter(([e]) => e !== 'manyue')] : QUICK);
/**
 * 第一行（第六轮 D-0023 第 18 点，H-01、H-11、H-12、H-15）：「常看的几件」和「挑日子」快捷条合成一排横滑；
 * 常看的标「选日子」里那件事这天的等级，灰底小字（不用大红「忌」）；其余快捷事项跟在后面。
 */
function TopRow({ date, onPick, onMore }: { date: string; onPick: (e: EventId, date?: string) => void; onMore: () => void }) {
  const [ids, setIds] = useState(readOften);
  const [edit, setEdit] = useState(false);
  const [full, setFull] = useState(false);
  const { tierOn } = useOften(date, ids);
  const [jia] = useJia();
  const today = ymd(new Date());
  const kidNew = (jia.kids ?? []).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today && addDays(k.birth, 100) >= today);
  const save = (v: EventId[]) => {
    setIds(v);
    setFull(false);
    try {
      localStorage.setItem(OFTEN_KEY, JSON.stringify(v));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
  };
  // 第六轮 H-46：满 5 件再加，说一声
  const add = (e: EventId) => (ids.includes(e) ? undefined : ids.length >= OFTEN_MAX ? setFull(true) : save([...ids, e]));
  const day = date === today ? '今天' : '这天';
  // 第六轮 H-27：考试、看病这天不好，紧跟一句「日子定了照常去」
  // 第六轮 L-02（第五轮 L-05）：手机上不留切了一半、渐隐的按钮；放不下的其它快捷事项收起来（在「更多 ›」里）
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el || typeof matchMedia === 'undefined' || !matchMedia('(max-width: 680px)').matches) return;
    const fit = () => {
      const kids = [...el.children] as HTMLElement[];
      kids.forEach((k) => (k.hidden = false));
      // 第二次回归 U-2（2026-12-11）：常看的几件、宝宝满月和「换」一件都不收（放不下就折到第二行，CSS 允许折行）；
      // 只收后面的其它快捷事项里另起一行的（在「更多 ›」里）。原来一排只露 1 件常看，免费用户点不到理发
      const ed = kids.find((k) => k.classList.contains('today-often-edit'));
      const last = ed ? ed.offsetTop : (kids[0]?.offsetTop ?? 0);
      const extra = kids.slice(ed ? kids.indexOf(ed) + 1 : 0);
      extra.forEach((k) => (k.hidden = k.offsetTop > last + 4));
      // 「更多 ›」接在最后，也要留在「换」那一行：挤不下就从后往前再收其它快捷事项
      const more = el.parentElement?.querySelector<HTMLElement>(':scope > .more');
      for (let i = extra.length - 1; more && i >= 0 && more.offsetTop > last + 4; i--) extra[i].hidden = true;
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => requestAnimationFrame(fit));
    ro.observe(el);
    return () => ro.disconnect();
  });
  const fixedBad = ids.filter((id) => (id === 'kaoshi' || id === 'qiuyi') && /凶/.test(tierOn(id)?.tier ?? ''));
  return (
    <section className="today-hero" aria-label={`${day}常看的几件与按事挑日子`}>
      <p><b><span>{day}</span>常看的</b><span>：后面是{day}办这件事的等级，点一件看为什么、这个月哪天合适。</span></p>
      <div className="today-quick">
        <div ref={row}>
          {/* 第六轮回归 H-26：家里有满月前后的宝宝，「宝宝满月」放在这一排最前（常看的前面），不用横滑 */}
          {kidNew && !ids.includes('manyue') && <button type="button" onClick={() => onPick('manyue', date)}>宝宝满月</button>}
          {ids.map((id) => {
            const t = tierOn(id);
            return (
              <button key={id} type="button" className="is-often" onClick={() => onPick(id, date)} aria-label={`${labelOf(id)}${t ? `：${day}按这件事合看是${t.tier}${t.none ? '，没有能用的时辰' : ''}` : ''}，点开看为什么、这个月哪天合适`}>
                {short(id)}{t && <b className={GOOD.has(t.tier) ? 'is-yi' : ''}>{t.tier}</b>}
              </button>
            );
          })}
          <button type="button" className="today-often-edit" aria-expanded={edit} onClick={() => setEdit(!edit)}>{edit ? '好了' : '换'}</button>
          {/* 其余快捷事项（宝宝的事也放在第一屏，第三轮 B-34；第四轮 H-05：理发、出行、考试、种地、上坟，不只喜事） */}
          {quickFor(kidNew).filter(([e]) => !ids.includes(e) && !(kidNew && e === 'manyue')).map(([e, t]) => (
            <button key={e} type="button" onClick={() => onPick(e, date)}>{t}</button>
          ))}
        </div>
        {/* 「更多」在一排外面，不盖住按钮（第五轮 L-05） */}
        <button type="button" className="more" onClick={onMore}>更多 ›</button>
      </div>
      {/* 第六轮回归 C-11：看病听医院安排，不说挑时辰 */}
      {fixedBad.length > 0 && <p className="today-often-tip">{[fixedBad.filter((e) => e !== 'qiuyi').length > 0 && `${fixedBad.filter((e) => e !== 'qiuyi').map(short).join('、')}的日子定了就照常去，挑个好时辰就行`, fixedBad.includes('qiuyi') && '看病听医院安排，不必择时'].filter(Boolean).join('；')}。</p>}
      {edit && (
        <div className="today-often-pick">
          <small>常看的最多 {OFTEN_MAX} 件：点「×」去掉，点下面的事加进来。填了「我家」，等级按你家算；月忌日的理发、洗澡、看病等，古书说宜，不算忌。</small>
          <p>{ids.map((id) => <button key={id} type="button" onClick={() => save(ids.filter((x) => x !== id))} aria-label={`去掉${labelOf(id)}`}>{short(id)} ×</button>)}</p>
          {full && <p className="today-note" role="status">最多 {OFTEN_MAX} 件，先点上面的「×」去掉一件再加。</p>}
          <p>{OFTEN_ADD.filter((e) => !ids.includes(e)).map((e) => <button key={e} type="button" onClick={() => add(e)}>+ {short(e)}</button>)}</p>
          <EventPicker value={null} onPick={add} search />
        </div>
      )}
    </section>
  );
}
/** 下一个周末：看的是周六就到周日，其余到下一个周六（第五轮 H-09：看周末要连点几下）。 */
export const weekendOf = (date: string) => {
  const wd = new Date(`${date}T12:00:00`).getDay();
  return addDays(date, wd === 6 ? 1 : (6 - wd + 7) % 7 || 7);
};
/** 此刻是哪个时辰（23 点起算子时），给时辰盘标「现在」。 */
export const zhiAt = (hour: number) => '子丑寅卯辰巳午未申酉戌亥'[Math.floor((hour + 1) / 2) % 12];
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

/**
 * 首屏好时辰一行（第四轮 H-04；第六轮 H-01、H-41：一行写完，和分享同一组时辰；H-23：没有大吉退到吉、次吉；
 * H-19：交节当天白天的时辰都在交节前，写明按上个月、不推荐，不让整行消失）。点了到十二时辰。
 */
function TopHours({ z }: { z: AlmanacZiliao }) {
  const line = todayHoursShort(z.hours);
  const pre = z.hours.filter((h) => jieTag(h)).length;
  const text = line ?? (pre ? '好时辰：交节前的按上个月算，不推荐' : '好时辰：这天没有吉的时辰');
  return <p className="leaf-hours"><button type="button" onClick={() => document.getElementById('today-hours-h')?.scrollIntoView({ behavior: 'smooth' })}>{text} ›</button></p>;
}

/** onDate：翻日记进浏览器历史，按返回键能退回前一天（AI 用户 u5）。bad：地址里不能查的日期。 */
/** onPick 带上正在看的那天（第五轮 H-26：翻到明天再点「理发」，跳去的是今天）。 */
export function TodayView({ date: initial, onDate, onPick, member = false, free = false, bad }: { date: string; onDate: (d: string) => void; onPick: (e: EventId, date?: string) => void; member?: boolean; free?: boolean; bad?: string }) {
  const today = ymd(new Date());
  const [date, setDate] = useState(initial);
  const [region] = useState(holidayDefault);
  const holMod = useRemote(region ? 'holidays' : null, () => import('../domain/holidays')).data;
  const hol = holMod && region ? holMod.holidayOf(date, region) : null;
  const [note, setNote] = useState(bad ? `「${bad}」查不到，已回到今天。${RANGE}` : '');
  const go = (d: string) => {
    // 手输的日期超出范围：不跳过去（AI 用户 u5：跳过去显示「连不上」，像服务器坏了）
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < MIN_DAY || d > MAX_DAY) return setNote(`「${d}」查不到。${RANGE}`);
    // 第五轮 M-14（w9）：WebKit 的日期框是文本框，能输 2 月 30 日；没有这一天就不跳
    const [y, m, dd] = d.split('-').map(Number);
    if (new Date(y, m - 1, dd).getDate() !== dd) return setNote('没有这一天，请重选。');
    setNote('');
    setDate(d);
    onDate(d);
  };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '本机时区';
  const [askOpen, setAskOpen] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 681px)').matches);
  // 没填「我家」时，总评下面「填生日」点了在这里展开（第五轮 H-14：今日页没有填生日的入口）
  const [jiaOpen, setJiaOpen] = useState(false);
  const openJia = () => {
    setJiaOpen(true);
    requestAnimationFrame(() => {
      const d = document.querySelector<HTMLDetailsElement>('.today-jia details.alm-jia');
      if (d) d.open = true;
      (d ?? document.querySelector('.today-jia'))?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  };
  const zr = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date));
  const z = zr.data?.date === date ? zr.data : null;
  const [jia] = useJia();
  // 第六轮 H-28：勾了「家有孕妇」，胎神放到首屏冲不冲那一行
  const ts = z?.sections.find((s) => s.id === 'taishen');
  const taishenTop = expecting(jia) && ts ? taishenOnly(ts.now) : undefined;
  // 第六轮 D-0023 第 19 点（A-23）：宜栏里选日子能查的事，这天按这件事合看的等级（和选日子同一个结论）
  const leafNow = useRemote<AlmanacLeafData>(`day:${date}`, () => fetchLeaf(date)).data;
  const yiIds = leafNow?.date === date ? yiOrder(leafNow.yi).map((l) => EVENT_LIST.find((e) => e.label === l)?.id).filter((x): x is EventId => !!x && IDS.has(x)).slice(0, 12) : [];
  const yiOften = useOften(date, yiIds, 1);
  const yiTier = (label: string) => {
    const id = EVENT_LIST.find((e) => e.label === label)?.id;
    const t = id && yiOften.tierOn(id);
    return id && t ? { tier: t.tier, go: () => onPick(id, date) } : undefined;
  };
  // 联网时先存下往后六天，断网几天打开也有当天的宜忌（第三轮 M-02；第四轮 M-09：宿舍常断两三天）
  useEffect(() => prefetchDays([1, 2, 3, 4, 5, 6].map((n) => addDays(today, n))), [today]);
  // 桌面（≥1000px）分两栏：撕页与分享在左，时辰、方位胎神、资料折叠在右（第三轮 L-12：左栏长、右栏空一大块）；手机上照原次序上下排
  return (
    <div className="today-page">
      <h1 className="sr">{cnDate(date)} 黄历</h1>
      {/* 第一屏讲清用途（AI 用户 u3）；第六轮 D-0023 第 18 点：常看的几件和挑日子合成一排 */}
      <TopRow date={date} onPick={onPick} onMore={() => { setAskOpen(true); requestAnimationFrame(() => document.querySelector('.today-ask')?.scrollIntoView({ behavior: 'smooth' })); }} />
      <div className="today-main">
        <div className="today-nav">
          <button type="button" className="today-step" onClick={() => go(addDays(date, -1))} disabled={date <= MIN_DAY} aria-label="前一天">‹</button>
          {/* 日期用中文显示；点开是系统日期选择（各浏览器的日期框格式不一，不直接露出） */}
          {/* 字放大时日期、星期折成两行，不截字（第三轮 L-01） */}
          <label className="today-date" onClick={(e) => (e.currentTarget.querySelector('input') as (HTMLInputElement & { showPicker?: () => void }) | null)?.showPicker?.()}>
            {/* 翻到明天写「明天」（第四轮 H-23）；今年的日子不写年份，「今天」按钮不把一行挤成两行（L-21） */}
            <span aria-hidden="true">{[relDay(date, today), ...cnDay(date, date.slice(0, 4) === today.slice(0, 4))].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</span>
            {/* 第六轮 H-37：手输 2100-01-01 这类越界日期，浏览器把值判为无效（不触发或给空），也要提示 */}
            <input type="date" aria-label="选择日期" value={date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => (e.target.value ? go(e.target.value) : e.target.validity.badInput || e.target.validity.rangeOverflow || e.target.validity.rangeUnderflow ? setNote(RANGE) : undefined)} onBlur={(e) => { if (e.target.validity.rangeOverflow || e.target.validity.rangeUnderflow || e.target.validity.badInput) setNote(RANGE); }} />
          </label>
          <button type="button" className="today-step" onClick={() => go(addDays(date, 1))} disabled={date >= MAX_DAY} aria-label="后一天">›</button>
          {/* 第五轮 H-09：一下翻到周末；窄屏大字时和「今天」一起放到下一行，「›」不掉行（L-14） */}
          <span className="today-jump">
            {/* 第六轮 H-02：只写「周六」看着像在说今天星期几，写成动作 */}
            {weekendOf(date) <= MAX_DAY && <button type="button" onClick={() => go(weekendOf(date))} aria-label={`跳到${new Date(`${date}T12:00:00`).getDay() === 6 ? '周日' : '周六'}`}>看{new Date(`${date}T12:00:00`).getDay() === 6 ? '周日' : '周六'} ›</button>}
            {date !== today && <button type="button" className="today-back" onClick={() => go(today)} aria-label="回到今天">今天</button>}
          </span>
        </div>
        {note && <p className="today-note" role="status">{note}</p>}
        {/* 第四轮 O-17：过了半夜 0 点日子已换，下夜班的人容易看错「明天」 */}
        {/* 第六轮 H-05、H-07：缩成一行小字，不说「你说的明天」 */}
        {date === today && new Date().getHours() < 5 && <p className="today-night">已过半夜 0 点，这页已是 {cnDay(date)[0].slice(5)}（今天）。</p>}
        {/* 总评下面就是好时辰，睡前看一眼就够（第四轮 H-04） */}
        <AlmanacLeaf date={date} member={member} free={free} brief taishen={taishenTop} yiTier={yiTier} hol={hol && holMod && region ? holMod.holidayLine(hol, region) : undefined} onJia={openJia} after={z ? <TopHours z={z} /> : null} />
        <NextGood date={date} onPick={onPick} />
        {/* 第四轮 B-38：今日页也能切按哪一套「我家」看；D-0022 第 28 点（H-18）：免费版也能切（今日本来免费） */}
        <SetSwitch />
        {/* 公众假期（第四轮 H-09）放到撕页日子上面（第五轮 H-31）；地区和选日子「日历标假日」同一设置 */}
        {jiaOpen && <div className="today-jia"><JiaCard lite /></div>}
        {/* 节俗一句：节日、节气当天才有，只写民俗（第三轮 H-05） */}
        {z?.sections.filter((s) => s.id === 'jiesu').map((s) => <p key={s.id} className="today-jiesu"><b>节俗</b>{s.now}{leafNow?.date === date && /开市|开张|迎财神/.test(s.now) && (leafNow.ji.includes('诸事不宜') || laoJi(leafNow.ji)) ? `今年这天逢${laoJi(leafNow.ji) || '诸事不宜'}，开市讲究的另挑日子（看「选日子」里的开业开张）。` : ''}</p>)}
        <TodayShare date={date} z={z} />
      </div>
      <div className="today-side">
        <TodayHours date={date} z={z} error={zr.error} />
        {z && <TodayPlaces date={date} z={z} />}
        {z && <TodayFolds date={date} z={z} />}
        {/* 手机上先折起（第三轮 H-07：整页太长）；桌面照旧展开；上面「更多」点了会打开 */}
        <details className="today-ask" open={askOpen} onToggle={(e) => setAskOpen(e.currentTarget.open)}>
          <summary><h2>要办什么事？</h2><small>{askOpen ? '收起' : '点开选'}</small></summary>
          {/* 白事也能看（第四轮 H-03 k23、H-05）；「更多」里也有搜索框（H-05：搜索只在选日子页） */}
          <p>选一件事，看这个月哪几天合适、为什么。家里有白事，出殡安葬、除灵、修坟扫墓在「丧葬」「祭祀」两组。</p>
          <EventPicker value={null} onPick={(e) => onPick(e, date)} search />
        </details>
        <details className="today-basis">
          <summary>点开看时间基准与出处</summary>
          <ul>
            <li>{TIME_BASIS.civilDate}（你的设备：{tz}）</li>
            <li>{TIME_BASIS.lunar}</li>
            <li>{TIME_BASIS.monthBuild}</li>
            <li>{TIME_BASIS.lunarDayRules}</li>
            <li>{TIME_BASIS.supported}</li>
            <li>干支、农历、节气是历法；宜忌、冲煞是传统择日的说法。</li>
          </ul>
        </details>
      </div>
    </div>
  );
}

/** 每一项先用白话说明是什么、怎么看（创始人 2026-12-06：「要解释，人都看不懂」）。 */
const EXPLAIN: Record<string, string> = {
  zibai: '一白、二黑……九紫九颗星，按年、月、日轮流当值。一白、六白、八白、九紫是吉星，二黑、五黄最凶。修房、动方位时参考。',
  qinxing: '二十八宿各配一种动物，如「星日马」「虚日鼠」，每天轮一个值日，各有宜忌。',
  huangdao: '一天十二个时辰，每个两小时，各有一位神当值：青龙、明堂、金匮、天德、玉堂、司命为「黄道」吉时，其余为「黑道」。办事挑「大吉」「吉」的时辰。',
  tianmen: '古书说「贵人登天门」的时辰凶神都会躲开，是选时辰的头一件事；但同时又犯五不遇等大忌的，合看只算次吉。白天、夜里各看一位贵人，所以可能有两个时辰。',
  wubuyu: '「五不遇」是不顺的时辰，办事、出门尽量避开。',
  jielu: '「截路空亡」只忌走陆路出门，办事易受阻；坐船、修造、安葬不忌。',
  fangwei: '喜神、财神、贵神每天在不同方向。喜神管喜事，迎亲、出门时常先朝喜神的方向走第一步、车头朝这边；财神管钱财，开张、开铺、求财时朝财神的方向出发、拜财神、坐收银台；贵神主贵人相助，求人办事、见上司时可朝这边。都是旧俗讨个好意头。',
  zhuyue: '明代朱权的逐日吉凶表：「天和、地和、人和」最好，「天宁、地宁、人宁」次之，遇「建、破、天罡、河魁、受死」宜避开。',
  taishen: '胎神是旧说护着胎儿的神，每天、每月待在家里不同的地方。家有孕妇，这些地方、这个方位不宜动土、钉钉子、搬重物、修整。',
  jinfu: '《玉匣记》金符经的九颗星（妖星、惑星、禾刀、煞贡、直星、卜木、角己、人专、立早）按日轮值，三颗吉星、六颗凶星，主要管修造、嫁娶、开店、上任。和上面的紫白九星不是一回事。',
  wangxiang: '按五行看这天的日干在这个月是旺、相、休、囚还是死：旺、相是得时，休、囚、死是失时。择日时作参考。',
  suiming: '古人给年份起的雅称，天干、地支各配一名，旧时题字落款常用。',
  dimu: '旧时通书都附的一首诗，每年一首，说这一年庄稼、蚕桑、雨水、牲畜的好坏。诗里的鲁、楚、吴、燕是古地名（今山东、两湖、江浙、河北一带）；「天虫」就是蚕。',
  nayin: '六十甲子两两一组，各配一个五行名，如甲子、乙丑叫「海中金」。旧时用来看年、月、日各属什么五行，和人的生年纳音对照，看相生还是相克。',
  shensha: '通胜上每天那一排「吉神宜趋」「凶神宜忌」：当天值日的吉神、凶神的名字。上面的宜忌就是按它们定的。',
  yunqi: '出自《黄帝内经》，按年份干支推这一年的气候：大运看全年偏哪种气，「司天」管上半年，「在泉」管下半年；全年再分六段。不作医疗建议。',
};
const SHORT: Record<string, string> = { nayin: '纳音', shensha: '吉神宜趋、凶神宜忌', jinfu: '金符九星', wangxiang: '旺相', zibai: '紫白九星', qinxing: '值日星宿', huangdao: '吉时', tianmen: '贵人时辰', wubuyu: '不顺的时辰', jielu: '出门忌的时辰', fangwei: '方位', zhuyue: '臞仙吉凶日', taishen: '胎神占方', suiming: '古年名', dimu: '年景诗（地母经）', yunqi: '气候（五运六气）' };
const HOUR_HELP = [
  '每个时辰看四家古书各说宜还是忌：三家以上说宜、没人说忌的是大吉；有说宜、没人说忌的是吉；说宜多于说忌的是次吉；都不表态的是平；三家以上说忌、没人说宜的是大凶；其余是凶。',
  '贵人登天门的时辰定为大吉，黑道也一样；但又犯五不遇、时破或和这个月相冲的，只算次吉。其余和这个月相冲的时辰最多算凶。',
  '「出门注意」只管走陆路出门；「嫁娶、上任、修造注意」只管这几件事，办别的事可以不管。',
];

/**
 * 一个资料项：标题、一句白话（第一层）；点开看说明，术语表、出处再收进「看依据」（第二轮试用 n1、u1：五运六气术语看不懂）。
 * flat：已在别的「看依据」里，不再套一层。地母经的诗是正文，不收。
 */
function ZlItem({ s, flat, bare }: { s: AlmanacZiliao['sections'][number]; flat?: boolean; bare?: boolean }) {
  const basis = (
    <>
      <dl>
        {s.rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{s.id === 'dimu' ? v.split(/(?<=。)/).map((line) => <span key={line} className="zl-line">{line}</span>) : v}</dd>
          </div>
        ))}
      </dl>
      {s.note && <p className="zl-note">{s.note}</p>}
      <p className="zl-src">出处：{s.src}</p>
    </>
  );
  return (
    <details className="zl-item">
      <summary>{!bare && <b>{SHORT[s.id]}</b>}{s.now}</summary>
      <div className="zl-body">
        <p className="zl-explain">{EXPLAIN[s.id]}</p>
        {flat || s.id === 'dimu' ? basis : (
          <details className="zl-hmore">
            <summary>看依据</summary>
            {basis}
          </details>
        )}
      </div>
    </details>
  );
}

/**
 * 古籍里的今天（ZHENGLI 11.5 T1，免费）：时辰小表与一句话结论（哪个时辰最好、可以、避开）。
 * 「最好」只列白天 7–21 点，夜里的另起一行（第二轮试用 n2、n4）。方位、胎神、分享另放（第三轮 n4：放在时辰卡里归类不对）。
 */
function TodayHours({ date, z, error }: { date: string; z: AlmanacZiliao | null; error: unknown }) {
  const netShow = useNetOnce(error, 4); // 第六轮 M-07：断网时黄历那一行已说过
  const isToday = date === ymd(new Date());
  // 看今天时标出现在的时辰（第三轮 H-08）
  const [now, setNow] = useState(() => zhiAt(new Date().getHours()));
  useEffect(() => {
    if (!isToday) return;
    const t = setInterval(() => setNow(zhiAt(new Date().getHours())), 60_000);
    return () => clearInterval(t);
  }, [isToday]);
  const by = (id: string) => z?.sections.find((s) => s.id === id);
  // 上面的时辰盘已标钟点，这里只列时辰名
  // 交节前的时辰不进「最好」「也可以」，另列一行（D-0021 第 6 点，C-12）
  const hrs = (vs: string[], noPre = false) => z?.hours.filter((h) => vs.includes(h.verdict) && !(noPre && jieTag(h))).map((h) => h.zhi) ?? [];
  const preJie = z?.hours.filter((h) => jieTag(h) && !['凶', '大凶'].includes(h.verdict)).map((h) => h.zhi) ?? [];
  const best = hrs(['大吉'], true);
  const bestDay = best.filter(isDayHour);
  const bestNight = best.filter((x) => !isDayHour(x));
  // 第五轮 C-02：「最好」里有出远门要避开的，紧跟着说，不让只看第一屏的人正好挑这个时辰出门
  const farBad = (z?.hours ?? []).filter((h) => bestDay.includes(h.zhi) && h.notes.some((n) => n.startsWith('出门注意'))).map((h) => h.zhi);
  const ok = hrs(['吉', '次吉'], true);
  const bad = hrs(['凶', '大凶']);
  const jielu = by('jielu');
  // 第四轮 A-25：这天忌出行时，「出远门」那行先说不宜
  const leaf = useRemote<AlmanacLeafData>(`day:${date}`, () => fetchLeaf(date)).data;
  // 第五轮 H-28：诸事不宜（月破、月忌、杨公忌）的日子也说不宜出远门，不比普通忌出行的日子还松
  // 第六轮回归 A-04：和常看的「出行」同一个来源（选日子的结论）：出行合看是凶的也说不宜出远门；逢往亡、归忌点出来
  const far = useOften(date, ['chuxing'], 1).tierOn('chuxing');
  const noFar = leaf?.date === date && (noTravel(leaf.ji) || /凶/.test(far?.tier ?? ''));
  const wgSay = far?.wg ? `；这天逢${far.wg}${far.wg.includes('归忌') ? '，回家、回程的另挑' : ''}` : '';
  return (
    <section className="today-ziliao today-hours" aria-labelledby="today-hours-h">
      <h2 id="today-hours-h">{isToday ? '今天' : '这天'}哪个时辰好</h2>
      {!z && <p className="zl-lead">{error ? (netShow ? errText(error, '时辰') : '连上网后自动显示。') : '正在排这一天的时辰…'}</p>}
      {z && (
        <>
          {/* 「凶」只是说办事别挑这个时辰（第四轮 H-22：字眼吓人）；第五轮 C-15、C-28：说清是通用时辰 */}
          <HourClock hours={z.hours} now={isToday ? now : undefined} caption={<small>办事挑标「吉」的时辰，避开标「凶」的（不是说会出事）。这是通用时辰；要按某件事、按你家看，去「选日子」选那件事。</small>} />
          <dl className="zl-sum">
            {bestDay.length > 0 && <div className="is-ji"><dt>最好</dt><dd>{bestDay.join('、')}时{farBad.length > 0 && `（坐车、开车出远门的避开${farBad.join('、')}时）`}</dd></div>}
            {bestNight.length > 0 && <div className="is-ji is-night"><dt>{bestNight.every(isNightHour) ? '夜里还有' : '清早、夜里还有'}</dt><dd>{bestNight.join('、')}时</dd></div>}
            {ok.length > 0 && <div><dt>也可以</dt><dd>{ok.join('、')}时</dd></div>}
            {bad.length > 0 && <div className="is-xiong"><dt>避开</dt><dd>{bad.join('、')}时</dd></div>}
            {preJie.length > 0 && <div><dt>交节前，按上月</dt><dd>{preJie.join('、')}时</dd></div>}
            {/* 「走陆路」看不懂（第四轮 H-24）：坐车、开车、坐高铁都算 */}
            {/* 第五轮 H-44：出远门指出差、旅行、回老家，和平常出门分开说（H-45「最好」里有要避开的，见总评下好时辰一行，C-02） */}
            {jielu && <div><dt>出远门</dt><dd>{/* 第六轮回归新发现 3：「出远门另算」只说一次 */}{noFar ? `${isToday ? '今天' : '这天'}不宜出远门（出差、旅行、回老家${wgSay}）；平常出门照常。非走不可的，${jielu.now.replace(/^走陆路出门/, '坐车、开车、坐高铁的')}` : `${wgSay ? `${wgSay.slice(1)}。` : ''}${jielu.now.replace(/^走陆路出门/, '坐车、开车、坐高铁出远门的，再')}`}（只管出远门，办别的事照常）</dd></div>}
          </dl>
        </>
      )}
    </section>
  );
}

/**
 * 最近的好日子（第五轮 H-27；第六轮 D-0023 第 1 点）：常看的几件里这天不到「次吉」的，往后七天里最近一天到「次吉」以上的，
 * 和选日子同一个结论（填了我家就按我家）；点了去选日子看那一天。
 */
function NextGood({ date, onPick }: { date: string; onPick: (e: EventId, date?: string) => void }) {
  const [ids] = useState(readOften);
  const { ok, tierOn } = useOften(date, ids);
  if (!ok) return null;
  const next = ids.flatMap((id) => {
    const t0 = tierOn(id);
    if (!t0 || GOOD.has(t0.tier)) return [];
    const k = [1, 2, 3, 4, 5, 6, 7].find((n) => { const t = tierOn(id, n); return !!t && GOOD.has(t.tier) && !t.none; });
    return k ? [{ id, d: ok.days[k].date }] : [];
  });
  if (!next.length) return null;
  return (
    <p className="today-next">
      最近的好日子：{next.map(({ id, d }) => {
        const [, m, dd] = d.split('-').map(Number);
        return <button key={id} type="button" onClick={() => onPick(id, d)}>{short(id)} {m}月{dd}日（周{WEEK[new Date(`${d}T12:00:00`).getDay()]}）›</button>;
      })}
      <small>点开看那一天。</small>
    </p>
  );
}

/** 方位与胎神（第三轮 H-06：胎神只出现这一次，月胎神也在主行；n4：不放在时辰卡里）。 */
function TodayPlaces({ date, z }: { date: string; z: AlmanacZiliao }) {
  const by = (id: string) => z.sections.find((s) => s.id === id);
  const fang = by('fangwei');
  const nayin = by('nayin');
  const [jia] = useJia();
  // 第六轮 D-0023 第 10 点（H-10）：不勾「家有孕妇」也在方位栏写胎神一行（和介绍页说法一致）；勾了另放到首屏
  const taishen = by('taishen');
  const preg = expecting(jia);
  if (!fang && !taishen) return null;
  return (
    <section className="today-ziliao today-places" aria-labelledby="today-places-h">
      <h2 id="today-places-h">{date === ymd(new Date()) ? '今天' : '这天'}的方位{taishen ? '、胎神' : ''}与纳音</h2>
      <dl className="zl-sum">
        {/* 方位一句白话怎么用（第四轮 H-11），详细的点下面「方位」 */}
        {fang && <div><dt>方位</dt><dd>{fang.now}出门可先朝喜神方向走；求财朝财神方向。</dd></div>}
        {/* 胎神占方（D-0019 第 13 条）：只作提醒，不影响宜忌；H-30 不和说明重复 */}
        {taishen && <div><dt>胎神</dt><dd>{taishenOnly(taishen.now)}{preg ? '你家有孕妇：这些地方、这个方位别动土、钉钉子、搬重物。' : '家有孕妇才要留意（在「我家」里勾「家有孕妇」）。'}</dd></div>}
        {/* 纳音一行（第三轮 H-05） */}
        {nayin && <div><dt>纳音</dt><dd>{nayin.now}</dd></div>}
      </dl>
      {/* 上面已有「方位」「纳音」两行答案，说明行不再重复标题 */}
      {fang && <ZlItem bare s={{ ...fang, now: '点开看喜神、财神、贵神是什么、怎么用' }} />}
      {taishen && <ZlItem bare s={{ ...taishen, now: '点开看胎神是什么、原书怎么写' }} />}
      {nayin && <ZlItem bare s={{ ...nayin, now: '点开看纳音是什么，年、月、日各是什么纳音' }} flat />}
    </section>
  );
}

/** 「为什么」（每个时辰一句，依据再折一层）、其他老说法、这一年。 */
function TodayFolds({ date, z }: { date: string; z: AlmanacZiliao }) {
  const isToday = date === ymd(new Date());
  const by = (id: string) => z.sections.find((s) => s.id === id);
  const items = (ids: string[], flat?: boolean) => ids.map(by).filter(Boolean).map((s) => <ZlItem key={s!.id} s={s!} flat={flat} />);
  // 撕页下的金符九星、旺相收到这里（第三轮 H-01、A-04），数据取撕页（已在本机缓存）
  const leaf = useRemote<AlmanacLeafData>(`day:${date}`, () => fetchLeaf(date)).data;
  const f = leaf?.date === date ? leaf : null;
  const st = f?.star ? starPlain(f.star) : null;
  // 第五轮 H-02：凶星先说白话「办这几件大事不吉，只作参考」，「一年内家人有灾」这类原话收进「看依据」
  const soft = st && st.good === false ? st.text.match(/^古书说(.+?)碰上它/)?.[1] : '';
  const jinfu = st && { id: 'jinfu', title: '金符九星', now: soft ? `${st.name}值日：古书说这天${soft}不吉。` : `${st.name}值日${st.text ? `：${st.text}` : ''}。`, rows: [['这天', f!.star], ...(soft ? [['古书原话（白话）', `${st.text}。`]] : [])] as [string, string][], src: '《玉匣记》金符经九星值日' };
  const wang = f?.wangxiang && { id: 'wangxiang', title: '旺相', now: explainWangxiang(f.wangxiang) || f.wangxiang, rows: [['这天', f.wangxiang]] as [string, string][], src: '五行旺相休囚' };
  return (
    <section className="today-ziliao today-folds" aria-label="为什么、吉神凶神、其他老说法、这一年">
      <details className="zl-item">
        <summary><b>为什么</b>点开看每个时辰为什么好、为什么不好</summary>
        <div className="zl-body">
          <HourList hours={z.hours} />
          <details className="zl-hmore zl-why-basis">
            <summary>看依据：怎么合看、贵人时辰、不顺的时辰、方位、出处</summary>
            <ul className="zl-explain">{HOUR_HELP.map((t) => <li key={t}>{t}</li>)}</ul>
            {/* 协纪表、月将、阳贵阴贵这些推法再折一层，先只露白话（第三轮 C-15，n1） */}
            {items(['tianmen', 'wubuyu', 'jielu', 'fangwei'])}
            <p className="zl-src">出处：黄黑道据《协纪辨方书》卷七；各时宜忌据《选择》卷四「择时断例」；逐时神煞据《选择》卷三「天运星煞直时傍图」；时建、时破、八禄等吉凶据《协纪辨方书》卷七。</p>
          </details>
        </div>
      </details>
      {/* 吉神宜趋、凶神宜忌默认折叠（第三轮 H-05） */}
      {/* 第五轮 H-43：名单里劫煞、月德合这类有白话的，在说明里逐个说一句 */}
      {by('shensha') && (() => {
        const s = by('shensha')!;
        const gl = s.rows.flatMap(([, v]) => v.split('、')).map((n) => [n, shenGloss(n)]).filter(([, g]) => g).map(([n, g]) => `${n}：${g}`);
        return <ZlItem s={gl.length ? { ...s, note: `${s.note ?? ''}其中${gl.join('；')}。` } : s} flat />;
      })()}
      <details className="zl-item zl-group">
        <summary><b>{isToday ? '今天' : '这天'}的其他老说法</b>紫白九星、金符九星、值日星宿、旺相、臞仙吉凶日</summary>
        <div className="zl-body">
          {/* 各书各说，和上面的宜忌、黄黑道常不一致（第三轮 A-03） */}
          {/* 原话吓人的先打招呼（第四轮 H-07：「一年内家人离散」「只宜安葬」） */}
          <p className="zl-explain">几部古书各自的说法，好坏常不一致；办事看上面的宜忌和时辰。原话常说得很重，是旧时的口气，不是说这天会出事。</p>
          {items(['zibai'])}
          {jinfu && <ZlItem s={jinfu} />}
          {items(['qinxing'])}
          {wang && <ZlItem s={wang} />}
          {/* 第六轮 H-42：「凶，宜回避」先说是老说法 */}
          {by('zhuyue') && <ZlItem s={{ ...by('zhuyue')!, now: by('zhuyue')!.now.replace(/，?凶，宜回避/, '，老说法算凶、宜回避') }} />}
        </div>
      </details>
      <details className="zl-item zl-group">
        <summary><b>{isToday ? '今年' : '这一年'}</b>年景诗、气候、古年名</summary>
        <div className="zl-body">{items(['dimu', 'yunqi', 'suiming'])}</div>
      </details>
    </section>
  );
}

/**
 * 分享这一天（第二轮试用 n1、n2：今日卡最适合发给家人）：竖图（日期、农历、总评、宜、忌、好时辰、品牌网址），或复制文字。
 * 宜忌用通用的（第三轮 H-04②：转给亲戚看到的一样；按你家另算的那一行不进分享）。好时辰与页面「最好」同一挑法（share.ts todayHoursLine）。
 * 按钮叫「分享图片」「复制文字」（第三轮 E-07）；放在撕页下面，不放时辰卡里（n4）。
 */
function TodayShare({ date, z }: { date: string; z: AlmanacZiliao | null }) {
  // 分享的宜忌用通用的，和页面上一样，转给亲戚看到的一样（第三轮 H-04②）；胎神只在勾了「家有孕妇」时带（D-0021 第 23 点）
  const [jia] = useJia();
  const sec = (id: string) => (id === 'taishen' && !expecting(jia) ? undefined : z?.sections.find((s) => s.id === id)?.now);
  // 方位（喜神、财神）也带上（第四轮 E-33）；按钮与选日子同一套（第四轮 E-25、E-27）
  // 第五轮 E-39：节俗、交节时刻；E-22：复制文字带这一天的链接（图上仍印品牌网址）
  const args = async () => [await fetchLeaf(date), z?.hours, sec('taishen'), false, sec('fangwei'), { jiesu: sec('jiesu'), jiaojie: (await import('../domain/jiaojie').catch(() => null))?.jiaojieOf(date, true), url: typeof location === 'undefined' ? undefined : `${location.origin}${location.pathname}#/today?d=${date}` }] as const;
  const leaf = useRemote(`day:${date}`, () => fetchLeaf(date)).data;
  return <ShareButtons disabled={leaf?.date !== date} image={async () => todayImageFile(todayImageContent(...(await args())))} text={async () => todayShareText(...(await args()))} />;
}
