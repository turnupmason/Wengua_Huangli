/**
 * 推算「神诞与斋日」：某一天是哪位神佛的诞辰、是不是斋日、这天大家做什么，并列出接下来的几个日子；也可看一个农历月，或按神名查诞辰。
 * 书上细节（北斗下降两说、闰月、设醮）收起。逻辑在 domain/shendan.ts。
 */
import { useState, type ReactNode } from 'react';
import { readFamily } from '../../../services/family';
import { Say } from '../../Say';
import { tidy, tidyUser } from '../../tidy';
import { ZhDate } from '../../JiaParts';
import { follow } from '../../../domain/lang';
import { MON_CN, lunarOf, lunarToSolar, monthDays } from '../../../domain/lunarLite';
import type { findShen, DayInfo, LunarDay } from '../../../domain/shendan';
import { Answer, More, TagTable, Todo } from '../answer';
import { Bad, Form, Hint, Live, ShareBar, Spend, linkDay, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, useRun } from '../toolKit';
import './Shendan.css';
import { DateBox } from '../../DateBox';
import { NO_NOTIFY, hasNativeBridge } from '../../../services/platform';
import { SettingsLink } from '../../NoNotify';
import { firstEve, readRemind, saveRemind, turnOn, useRemind } from '../../../services/remindStore';
import { lazyRetry } from '../../shell';
import { cnDate, dayCn, late } from '../toolBase';

const CalendarButton = lazyRetry(() => import('../../AddToCalendar').then((m) => m.CalendarButton), undefined, <></>);
late(() => CalendarButton.preload());

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/shendan'), import('../../../domain/lunarNext')]).then(([a, b]) => ({ ...a, ...b })));

type Mode = 'day' | 'month' | 'name';
type F = { mode: Mode; date: string; name: string };
type Res =
  | { mode: 'day'; x: DayInfo; next: DayInfo[] }
  | { mode: 'month'; lunar: LunarDay; days: DayInfo[]; missed: string[] }
  | { mode: 'name'; y: number; q: string; hits: (ReturnType<typeof findShen>[number] & { next?: true; none?: true; /** 那个月还没过去 */ soon?: boolean; /** 没有三十，给的是月底廿九 */ eve?: true })[] };

const MODES: [Mode, string][] = [['day', '这一天'], ['month', '农历月'], ['name', '找神佛']];
/** 图和字里：书上记了哪几个日子（盲审七 y48f-7：只说「最近的一个」，离了今天看不懂）。 */
export const yearDays = (hits: { m: number; d: number }[], q: string, dayCn: (d: number) => string) => {
  const xs = [...hits].sort((a, b) => a.m - b.m || a.d - b.d).map((h) => `${monCn(h.m)}${dayCn(h.d)}`), all = [...new Set(xs)];
  return `《玉匣记》一年记了 ${all.length} 个日子${all.length < 5 ? `：农历${all.join('、')}` : ''}${/观音/.test(q) ? '；民间九月十九也拜' : /^关[公圣帝老]/.test(q) ? '；民间也有六月廿四拜的' : ''}`;
};
const COMMON = ['观音', '关公', '财神', '土地', '灶君', '文昌', '玉皇', '妈祖', '孔子'];
const WEEK = '日一二三四五六';
const cn = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}月${d}日（周${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}）`;
};
/** 第九轮 T7（k1-B5）：农历月名整段过繁体字表（简体冬月、腊月，繁体十一月、十二月），同页一种叫法。 */
const monCn = (m: number) => follow(`${calc.now!.MON_CN[m - 1]}月`);
const lunarSay = (l: LunarDay) => `农历${l.leap ? '闰' : ''}${monCn(l.m)}${calc.now!.dayCn(l.d)}`;
const range = (a: number, b: number) => `${calc.now!.dayCn(a)}到${calc.now!.dayCn(b)}`;
const daysSay = (ds: number[]) => ds.map(calc.now!.dayCn).join('、');
const YS_GOOD = ['存亡受福', '吉'];
const LEAP_NOTE = '闰月里没有神佛生日；斋日、北斗下降照常。';
const shiftDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 查到的日子对上「提醒」里常拜的哪几位。 */
const godsOf = (hits: { m: number; d: number; text: string }[]) => calc.now!.SHEN.filter(([n, ds]) => ds.some(([m, d]) => hits.some((h) => h.m === m && h.d === d && calc.now!.shenHas(h.text, n.replace(/娘娘.*|菩萨|帝君$/, '').slice(0, 2))))).map(([n]) => n);
/** 名目：书上不是「圣诞」的那天叫「成道日」「降神日」，和提醒、首页、日历订阅同一个叫法（D-0047 第 55 条，lunarNext.ts 的 SHEN）；「这一天」「农历月」里照录书上原句的那一行不动。 */
const dayName = (s: string) => (s.startsWith('司命灶君上天') ? '灶君上天，报一家的好坏' /* 原句四十个字，标题截断在「天下人」（盲审六 x30f-3） */ : /(成道|降神|得道|出家|成佛|飞升|降世|下降)$/.test(s) ? `${s}日` : s).replace('天妃娘娘', '天妃娘娘（妈祖）').replace('玄坛赵元帅', '玄坛赵元帅（武财神赵公明）').replace('释迦文佛圣诞', '佛诞（释迦牟尼佛圣诞）') /* 同今日页、提醒（lunarNext.ts） */; // 书里的名号如今多不认得（盲审三 t17m-L6）
/** 一天的原文拆成一句一位；「斗母元君圣诞，玄天上帝飞升」也拆开（盲审六 x54m-6）。 */
const partsOf = (text: string) => text.replace(/(圣诞)，(?=[^，。]+(?:圣诞|飞升)。)/g, '$1。').replace(/。$/, '').split('。');
/** 「此日诵经一卷，比常日有十千万功德」是劝人念经，不是一位神（盲审六 x54m-11）。 */
const URGE = /^此日/;
/** 找神佛放进日历的标题：一天记了好几位的，只写查的那一位（原来整段截 24 个字，查的那位排在后面会被截掉）。 */
export const titleOf = (text: string, q: string) => { const s = partsOf(text), hit = s.filter((x) => calc.now!.shenHas(x, q)); return (hit.length ? hit : s).map((x) => dayName(x.replace(/，宜.*/, '')) /* 「宜诵《救劫章》一遍」留在原话里，标题只写名目 */).join('、').slice(0, 24); };
/** 找神佛：查的那位放前头，同一天的别位跟在「同日还有」后面。 */
const own = (h: { text: string; ten: boolean }, q: string) => { const s = partsOf(h.text).filter((x) => !URGE.test(x)), mine = s.filter((x) => calc.now!.shenHas(x, q)), rest = s.filter((x) => !calc.now!.shenHas(x, q)); const out = [...mine, ...rest].map(dayName); if (h.ten) out[0] = `十殿阎君，${out[0]}`; if (mine.length && rest.length) out[mine.length] = `同日还有${out[mine.length]}`; return out; };
/** 找神佛：为什么给的是下一年的日子（已过；或这一年那个月没有三十）。 */
const nextWhy = (hits: { m: number; next?: true; none?: true }[]) => [...new Set(hits.filter((h) => h.next).map((h) => (h.none ? `${monCn(h.m)}没有三十的` : '已过的')))].join('、');
/** 公历日子带星期；中间用不断行空格：tidy 句尾防孤字的小块（.alm-nw）在结果区是 inline-block（toolResults.css），小块以普通空格开头时空格被吃掉，成「17日周四」。公共件那头由主线改，改好以前这里留着。 */
/**
 * 分享的大字写成「名目：日子」（日子用 dayCn）——分享图的大字只有两行、一行九个字上下，
 * 「观音菩萨圣诞在2027年3月26日（周五）」会被截成「…2027年3月…」，日子正好没了；有冒号的图上在冒号后折行，星期挪到下面第一条。
 */
const weekSay = (date: string) => cn(date).slice(-3, -1);
const ymdCn = (date: string) => `${Number(date.slice(0, 4))}年${cn(date)}`;
const beidouSay = () => `北斗下降（北斗星君下凡的日子）：每月${daysSay(calc.now!.BEIDOU_MONTHLY)}；八月另加${daysSay(calc.now!.BEIDOU_BAYUE)}。`;

/** 一条神诞原文里的神名（「某某圣诞」「某某成道」这几段）；没有就取第一段。 */
const namesOf = (t: string) => {
  const segs = t.split(/[。，]/).filter(Boolean);
  const hit = segs.filter((s) => /(圣诞|成道|降神|得道|出家|成佛|飞升|降世|下降)$/.test(s));
  return hit.length ? hit.map(dayName) : segs.slice(0, 1);
};
/** 小标签：这天书上有哪位「圣诞」才标「神诞」；成道、降神、斋戒这类不是生日的标「神佛」（D-0047 第 55 条：不都叫神诞）。 */
const tagOf = (shen: { text: string }[]) => (shen.some((s) => /诞/.test(s.text)) ? '神诞' : '神佛');
/** 一天好几位的用「、」隔开；整句的话（不是名目）还是一句一句。 */
/** 「宜诵《救劫章》一遍，消罪一劫」这类：下面补一句白话（大屏 18）。 */
const songSay = (t: string) => (/腊之辰/.test(t) ? LA_SAY : /太阳升殿/.test(t) ? '「太阳升殿」说的是太阳神的日子，信的人早上敬香。' : ((m) => (m ? `${m[0]}是一篇经文：信的人这天念一遍，求个消灾积福，不念也没关系。` : ''))(/《[^》]+》/.exec(t.split('诵')[1] ?? '')));
/** 盲审六 x54m-13：「天腊之辰」「王侯腊之辰」看不懂。 */
const LA_SAY = '「某某腊之辰」：道家一年里有五个祭祖、拜神的日子，合起来叫「五腊」，这天是其中一个。';
const listOf = (t: string) => { const s = t.replace(/。$/, '').split('。'); return s.join(s.every((x) => /^[^，]+(圣诞|成道|降神|得道|出家|飞升|下降|（.*）)$/.test(x)) ? '、' : '。'); };
/** 正月初八到十五那句，书上没写是哪一位显神通：照引原话，不替它补名字。 */
const spanSay = (t: string) => (t.startsWith('显大神通') ? '书上记「显大神通降魔」，没写是哪位神佛；这几天吃斋功德大' : t.replace(/。$/, ''));
const shortNames = (x: DayInfo) => {
  const one = x.shen.filter((s) => !s.range), bright = one.filter((s) => !s.ten); // 佛诞那天的大标题不和十殿阎君并排，阎君只列在下面（盲审七 y54f-13）
  const all = (bright.length ? bright : one.length ? one : x.shen).flatMap((s) => namesOf(s.text)); // 连着几天的那句（「显大神通降魔」）没有神名，这天另有圣诞的只列在下面
  return all.slice(0, 2).join('、') + (all.length > 2 ? '等' : '');
};
/** 名字里都有查的那几个字、其实是好几位的（「真人」「菩萨」）：按「圣诞」数有几位；一两个日子同是一位（观音圣诞、成道）的是 1。 */
export const gods = (hits: { text: string }[], q: string) => new Set(hits.flatMap((h) => partsOf(h.text).filter((s) => calc.now!.shenHas(s, q) && /圣诞/.test(s)).map((s) => s.replace(/圣诞.*/, '')))).size;
/** 神诞以外的几样，白话一句一项。 */
function extras(x: DayInfo): string[] {
  const out: string[] = [];
  if (x.beidou.length) out.push('北斗星君下凡的日子，宜吃素诵经');
  if (x.gengshen) out.push('庚申日（六十天一轮），道家讲究这天言行谨慎');
  if (x.hui) out.push('月底灶君上天奏事，道家讲究这天多行善');
  for (const t of x.yisuan) out.push(`添寿的日子，宜聚会祝寿（${t}）`);
  return out;
}

/** 第十一轮 r05-5：只吃初一、十五的和吃十斋的分开说。 */
const isBig = (d: number) => d === 1 || d === 15;
const ZHAI_SAY = '只吃初一、十五的，吃这两天就好；吃十斋的，每月有十天。两样都行。';
/** 只解释单子里有的牌。 */
const nextSay = (tags: string[]) => ['「神诞」是神佛的生日', '「神佛」是成道、降神这类日子', '「十斋」只有吃十斋的人才吃素'].filter((s) => tags.includes(s.slice(1, 3))).join('；');
const moonOf = (d: DayInfo) => `${d.lunar.leap ? '闰' : ''}${monCn(d.lunar.m)}`;
/** 接下来的日子：连着几天的同一条（「初八到十五」）只列一次，连着的十斋日也并成一行；从看的那天就开始的不再列。 */
function nextRows(next: DayInfo[], x0: DayInfo) {
  const seen = new Set(x0.shen.filter((s) => s.range).map((s) => s.text));
  const out: { tone: 'ping'; tag: string; main: string; sub: ReactNode; run?: DayInfo[] }[] = [];
  const md = (d: DayInfo) => cn(d.date).replace(/（.*/, '');
  for (const d of next) {
    for (const s of d.shen) if (s.range && !seen.has(s.text)) {
      seen.add(s.text);
      const n = Math.max(0, s.range[1] - d.lunar.d);
      out.push({ tone: 'ping', tag: '神佛', main: n ? `${md(d)}到${cn(shiftDay(d.date, n)).replace(/（.*/, '')}，农历${moonOf(d)}${range(d.lunar.d, s.range[1])}` : `${cn(d.date)}，${lunarSay(d.lunar)}`, sub: tidy(spanSay(s.text)) });
    }
    const own = { ...d, shen: d.shen.filter((s) => !s.range) }, big = isBig(d.lunar.d), names = own.shen.length ? shortNames(own) : '', born = /诞|成道/.test(names);
    const last = out[out.length - 1];
    if (big || d.fest) out.push({ tone: 'ping', tag: d.fest && d.fest.length < 4 ? d.fest : calc.now!.dayCn(d.lunar.d), main: `${cn(d.date)}，${lunarSay(d.lunar)}`, sub: tidy([big && '上香、吃素的人最多', (big ? born : names) && names].filter(Boolean).join('；')) });
    else if (own.shen.length) out.push({ tone: 'ping', tag: tagOf(own.shen), main: `${cn(d.date)}，${lunarSay(d.lunar)}`, sub: tidy(`${names}${d.zhai ? '；也是斋日' : ''}`) });
    else if (d.zhai && last?.run && shiftDay(last.run[last.run.length - 1].date, 1) === d.date) { last.run.push(d); last.main = `${md(last.run[0])}到${md(d)}，农历${moonOf(d)}${last.run.map((r) => calc.now!.dayCn(r.lunar.d)).join('、')}`; }
    else if (d.zhai) out.push({ tone: 'ping', tag: '十斋', main: `${cn(d.date)}，${lunarSay(d.lunar)}`, sub: '', run: [d] });
  }
  return out;
}
/** 头一颗按钮：App 通知、网页订阅、放进日历三条路，给人看的是一句话；走哪条按下去再说。 */
const EVE = '前一晚提醒我';
/** 第十一轮 r05-6、r37-10：App 里按一下就问允许、排好，当场说哪天晚上响（N05-1）；网页去订日历那一格，已替他勾上。 */
function RemindMe({ gods = [], label }: { gods?: string[]; label: string }) {
  const on = useRemind();
  const [say, setSay] = useState('');
  const has = gods.length ? gods.every((g) => on.gods?.includes(g)) : !!on.moon;
  const go = async () => {
    const p = gods.length ? { gods: [...new Set([...(on.gods ?? []), ...gods])] } : { moon: true };
    // 第三十批二轮：原来去 ?to=day——那是「每天一句」那一格，初一十五没勾、拜的神收在折叠里，订到的不是刚才要的；改去对应的那一样（和 App 里「改」同一个去处）
    if (!hasNativeBridge()) { saveRemind({ ...readRemind(), ...p }); location.hash = `#/tixing?to=${gods.length ? 'gods' : 'moon'}`; return; }
    setSay(await turnOn(p) ? `好，${await firstEve(gods.length ? { gods } : p)}提醒你。` : NO_NOTIFY);
  };
  return <><button type="button" className="sd-remind" onClick={() => void go()}>{has ? `${label}（已勾上）` : label}</button>{say && <p role="status">{tidy(say)}{say === NO_NOTIFY && <SettingsLink />}<a href={`#/tixing?to=${gods.length ? 'gods' : 'moon'}`}>改<span className="go" aria-hidden="true"> ›</span></a></p>}</>;
}

/** 灶君廿四上天，祭送在头一天夜里；「过年安排」里选过哪天送的照他家的（盲审六 x30f-3）。 */
const zaoSay = (d24: string) => ((z, d23) => (z ? `你家选的是腊月廿${z === 23 ? '三' : '四'}送灶，就是${cn(z === 23 ? d23 : d24)}晚上` : `书上说头一天夜里祭送：北方多在腊月廿三，${cn(d23)}晚上；南方多在廿四晚上`))(Number(readRemind().zao ?? 0), shiftDay(d24, -1));
/** 九皇爷诞书里没有，选日子里搜得到九月初九：两处说的一样（盲审六 x17m-7） */
const next99 = (today: string) => { const y = lunarOf(today).y, d = lunarToSolar(y, 9, 9); return d >= today ? d : lunarToSolar(y + 1, 9, 9); };

/** 哪一年、几月，直接点农历的（盲审六 x37m-M6：原来叫人先换成公历）；存的还是那个月初一的公历日子。 */
function MonthPick({ date, onPick }: { date: string; onPick: (date: string) => void }) {
  const { y, m } = lunarOf(date), months = MON_CN.flatMap((_, i) => (monthDays(y, -i - 1) ? [i + 1, -i - 1] : [i + 1]));
  const go = (y: number, m: number) => onPick(lunarToSolar(y, monthDays(y, m) ? m : Math.abs(m), 1));
  return (
    <>
      <label>哪一年（农历）<select value={y} onChange={(e) => go(Number(e.target.value), m)}>{Array.from({ length: 199 }, (_, i) => 1901 + i).map((x) => <option key={x} value={x}>{x}年</option>)}</select></label>
      <label>几月（农历）<select value={m} onChange={(e) => go(y, Number(e.target.value))}>{months.map((x) => <option key={x} value={x}>{follow(`${x < 0 ? '闰' : ''}${MON_CN[Math.abs(x) - 1]}月`) /* 表单先画，不用后到的那份 */}</option>)}</select></label>
    </>
  );
}

export default function ShendanTool() {
  const now = nowParts();
  // 第十轮 p20-2：今日页点「神诞」带来那一天（?d=），直接出那天的结果
  const [linked] = useState(linkDay);
  const [form, setForm] = useDraft<F>('shendan', useSaved<F>() ?? { mode: 'day', date: now.date, name: '' }, '', linked ? { mode: 'day', date: linked } : undefined, { date: now.date });
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = useRun([calc], (f: F = form) => {
    if (!f.date || !calc.now!.inRange(f.date)) {
      setRes(null);
      return fail('date', f.date ? `日期请选 ${RANGE_SAY}。` : '先选一个日期。', f.mode === 'name' && !f.name.trim() && ['name', '先填神佛的名字，如「观音」「关公」「土地」，或点上面常查的名字。']);
    }
    if (f.mode === 'name' && !f.name.trim()) {
      setRes(null);
      return fail('name', '先填神佛的名字，如「观音」「关公」「土地」，或点上面常查的名字。');
    }
    ok();
    setRan(f);
    if (f.mode === 'day') setRes({ mode: 'day', x: calc.now!.shendanDay(f.date), next: calc.now!.nextDays(f.date, 6) });
    else if (f.mode === 'month') setRes({ mode: 'month', ...calc.now!.shendanMonth(f.date) });
    else {
      const { y } = calc.now!.shendanDay(f.date).lunar, at = calc.now!.shendanDay(f.date > now.date ? f.date : now.date).lunar;
      // 第八轮 P7（k23 m2 z2 z4 z6）：这一年已过（早于选的日子）的，给下一年的日子
      const next = calc.now!.findShen(f.name, y + 1);
      // 第三十批：这一年那个月没有三十的（none）另说一句，不混在「已过」里；换成下一年的日子后按先后重排，前五个才是「最近的」
      const hits = calc.now!.findShen(f.name, y).map((h, i) => (h.date && h.date >= f.date) || !next[i]?.date ? h : { ...next[i], next: true as const, ...(h.date ? {} : { none: true as const, soon: at.y <= y && h.m >= at.m /* 那个月过去了的，头一句不再说「今年七月没有三十」 */ }) })
        // 往后两年那个月都没有三十的（药师佛九月三十）：给月底廿九，和家里的农历日子一个办法；原来只说没有就停了（盲审七 y54f-5）
        .map((h) => (h.d !== 30 || (h.date && h.date >= f.date) ? h : { ...h, eve: true as const, date: [y, y + 1].map((x) => lunarToSolar(x, h.m, 30)).find((d) => d >= f.date) ?? null }))
        .sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
      setRes({ mode: 'name', y, q: f.name.trim(), hits });
    }
  });
  useReplay(() => run(), !!linked);
  const stale = !!ran && JSON.stringify(ran) !== JSON.stringify(form);
  const found = res && (res.mode === 'day' || (res.mode === 'month' ? res.days.length > 0 : res.hits.length > 0));
  const when = (date: string) => (date === now.date ? '今天' : dayCn(date));
  return (
    <div className="dj-tool">
      <Form
        title="查神诞、斋日"
        runLabel="查一查"
        onRun={() => run()}
        stale={stale}
        sum={res && ran && (ran.mode === 'name' ? `找「${ran.name.trim()}」` : ran.mode === 'month' && res.mode === 'month' ? `农历${res.lunar.y}年${res.lunar.leap ? '闰' : ''}${monCn(res.lunar.m)}` : cnDate(ran.date))}
      >
        <div className="alm-place-pick sd-pick is-3 pro-wide" role="group" aria-labelledby="sd-mode">
          <span id="sd-mode">查什么</span>
          {MODES.map(([m, label]) => <button key={m} type="button" aria-pressed={form.mode === m} onClick={() => set({ mode: m })}>{label}</button>)}
        </div>
        {/* 设计复审 g5-28：「常查的神」和「查什么」原是两组一模一样的方框——做成小号胶囊；仍常显，点一下就切到按神名查（第八轮 P7 一点即查） */}
        <div className="dj-chips pro-wide" role="group" aria-labelledby="sd-common">
          <span id="sd-common">常查的神</span>
          {COMMON.map((n) => <button key={n} type="button" aria-pressed={form.mode === 'name' && (form.name === n || (!!form.name && !!calc.now && calc.now.shenKey(form.name) === calc.now.shenKey(n)))} onClick={() => { const f: F = { ...form, mode: 'name', name: n }; setForm(f); run(f); }} /* 第十轮 p25-4 p20-7：点神名直接出结果，不用再找「查一查」 */>{n}</button>)}
        </div>
        {/* 设计复审 g5：用不上的不摆出来——名字框只在「找神佛」时出现；日期说明只说当前这一种 */}
        {form.mode === 'month' ? <MonthPick date={form.date || now.date} onPick={(date) => set({ date })} />
          : <Bad at={at('date')}><label>日期（公历）{form.mode !== 'day' && <Hint>从这天起，往后找最近的一次。</Hint>}<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>}
        {form.mode === 'name' && <Say max={20} value={form.name} onValue={(name) => set({ name })} note="这句不拿去查。平常的神名，换个写法就能查。">{(box, help) => <><Bad at={at('name')}><label>神佛的名字<input {...box} type="search" placeholder="如：观音、关公、土地" /></label></Bad>{help}</>}</Say>}
      </Form>
      <Live say={!stale && res ? (found ? '已列出' : '没有找到') : ''} />
      <div ref={box} tabIndex={-1} className="dj-result" hidden={stale}>
        {res && ran && (
          <>
            {found && <Spend key={JSON.stringify(ran)} input={ran} />}
            {res.mode === 'day' && (() => {
              const x = res.x;
              const w = when(x.date);
              const ex = extras(x);
              // 正月初五：找财神那一页说这天民间迎财神，这一天的页面原来只说「没有神诞，也不是斋日」，两处对不上
              const cai = calc.now!.jieCaishen(x.date) === x.date;
              if (cai) ex.push('迎财神是民间习俗，《玉匣记》没记。店铺多在这天开市');
              const ten = x.shen.some((s) => s.ten);
              // 第三十批：「念经一卷」「南斗下降」这类不是谁的生日，名目不叫「神佛生日」，也不解释「圣诞」
              const dan = x.shen.some((s) => /诞/.test(s.text));
              // 小月的月底：书上记在三十的那几条这个月没处放，说一声（农历月那一页原来就有）
              const missed = x.hui && x.lunar.days === 29 ? calc.now!.shendanMonth(x.date).missed : [];
              const named = x.shen.length > 0 && !(isBig(x.lunar.d) && !/诞|成道/.test(shortNames(x))); /* 「念经一卷」不是哪位神的生日（N15f-3） */
              // 设计复审 g5-29：没有神诞、也不是斋日时，大字已说，这两行「没有」「不是」不再写
              const rows: [ReactNode, ReactNode][] = [
                ['农历', lunarSay(x.lunar).replace('农历', '')],
                ...(x.shen.length || x.zhai ? [
                  ...(named && x.shen.map((s) => listOf(s.text)).join('、') === shortNames(x) && !x.shen.some((s) => s.range || s.ten || songSay(s.text)) ? [] /* 大字已写全的，不再列一遍 */ : [[!x.shen.length || x.shen.every((s) => s.text.split('。').filter(Boolean).every((t) => /诞/.test(t))) ? '神佛生日' : dan ? '神佛的日子' /* 「南斗下降」不是生日（盲审三 t24m-18） */ : '书上记的', x.shen.length ? <>{x.shen.map((s, i) => <span key={s.text} style={{ display: 'block', marginTop: i ? 8 : 0 }}>{tidy(s.range ? `${range(...s.range)}：${spanSay(s.text)}` : `${s.ten ? '十殿阎君，' : ''}${listOf(s.text)}`)}{songSay(s.text) && <small>{tidy(songSay(s.text))}</small>}</span>)}</> : '没有']]),
                  ['斋日', x.zhai ? <>是<small>{tidy(isBig(x.lunar.d) ? '初一、十五，吃素上香的人最多' : /诞|成佛|成道/.test(shortNames(x)) ? '十斋日里的一天；平常只吃初一、十五的，逢神佛圣诞、成道，这天也可以吃素' /* 佛诞不说「不用吃素」（盲审七 y54f-2） */ : '十斋日里的一天；只在初一、十五吃素的，这天不用吃素')}</small></> : x.shen.some((s) => /斋/.test(s.text)) ? <>不在十斋日里<small>{tidy('上面那条说这几天吃斋功德大，信的人照着吃素')}</small></> : '不是'],
                  ...(missed.length ? [['三十那天的', <>{missed.join(' ')}<small>{tidy('这个月只有二十九天，没有三十；哪天办，照当地庙里的来')}</small></>] as [ReactNode, ReactNode]] : []),
                ] as [ReactNode, ReactNode][] : []),
              ];
              if (ex.length) rows.push(['另外', tidy(ex.join('；'))]);
              const mine = godsOf(x.shen.map((s) => ({ m: x.lunar.m, d: x.lunar.d, text: s.text })));
              const on = dayCn(x.date);
              // 节日排在前头：八月十五先是中秋节
              const lead = x.fest || (isBig(x.lunar.d) ? calc.now!.dayCn(x.lunar.d) : '');
              return (
                <>
                  <Answer
                    head={cai ? `${w}是正月初五，民间迎财神` : named ? `${w}：${lead ? `${lead}，` : ''}${shortNames(x)}${x.zhai ? '，也是斋日' : ''}` : x.zhai ? (lead ? `${w}是${lead}，也是斋日，宜吃素` : `${w}是十斋日`) : lead ? `${w}是${lead}，不是斋日` : `${w}没有神诞，也不是斋日`}
                    say={x.shen.length
                      ? `${dan ? '「圣诞」就是神佛的生日。' : ''}这天信众多到庙里上香、供花果，也可以在家敬香。${ten ? '逢十殿阎君的生日，旧时讲究虔诚设斋供奉。' : ''}`
                      : x.zhai ? ZHAI_SAY : cai ? '想迎财神的，早上开门敬香，或去财神庙；当地让放鞭炮的，也可以放。' : '这天照常过就好。'}
                    rows={rows}
                  />
                  <Todo
                    items={[
                      x.date < now.date ? '这一天已经过了，往后的日子在下面。' : x.shen.length ? '想去庙里上香的，就这天去；各地不全一样，照当地庙里的来。' : cai ? '' : '想上香、吃素，最常见的是每月初一、十五。',
                    ]}
                  />
                  <div className="dj-share no-print">
                    {/* 头一颗跟着这一天：常拜的那几位照提醒，别的神诞、迎财神放这一天进日历；初一、十五和没有神诞的日子才是「初一、十五」 */}
                    {mine.length > 0 ? <RemindMe gods={mine} label={EVE} /> : (named || cai) && !isBig(x.lunar.d) && x.date >= now.date ? <CalendarButton label={EVE} name={cai ? '迎财神' : shortNames(x)} days={() => [{ title: cai ? '迎财神' : shortNames(x), date: x.date, note: lunarSay(x.lunar) }]} /> : <RemindMe label="初一、十五前一晚提醒我" />}
                    {res.next.some((d) => d.shen.length && d.date >= now.date) /* 都过了的不给加 */ && <CalendarButton label="接下来的神诞加到日历" name="神诞" days={() => [...(x.shen.length && x.date >= now.date ? [x] : []), ...res.next].filter((d) => d.shen.length && d.date >= now.date).map((d) => ({ title: shortNames(d), date: d.date, note: lunarSay(d.lunar) }))} />}
                  </div>
                  {/* D-0047 第 45 条：每样结果都能复制、存图。大字和页面大字同一个结论，日子写全（收的人不一定当天看，不写「今天」）；农历月那一页只是列表，不出 */}
                  <ShareBar tool="神诞与斋日" path="shendan" big={cai ? `正月初五迎财神：${on}` : named ? `${shortNames(x)}：${on}` : x.zhai ? `${lead ? `${lead}，也是斋日` : '十斋日'}：${on}` : lead ? `${lead}：${on}` : `${on}：没有神诞，也不是斋日`} lines={[`${weekSay(x.date)}，${lunarSay(x.lunar)}`, ...(named && x.zhai ? ['这天也是斋日'] : []), cai ? '民间习俗，《玉匣记》没记' : x.shen.length || x.zhai ? '出自《玉匣记》' : '查的是《玉匣记》记的神佛生日和十斋日'].filter(Boolean)} />
                  {res.next.length > 0 && ((rows, say = nextSay(rows.map((r) => r.tag))) => (
                    <section>
                      <h3 className="dj-h">{x.date < now.date ? '那天以后的日子' : '接下来的日子'}</h3>
                      {say && <p className="alm-src">{tidy(`${say}。`)}</p>}
                      <TagTable caption="接下来的神佛生日和斋日" rows={rows} />
                    </section>
                  ))(nextRows(res.next, x))}
                  <More title={`${x.yansheng ? '设醮、' : ''}北斗下降等老说法`}>
                    <p>{tidy(`这天的干支是${x.gz}（旧历给每天编的号，六十天一轮）。`)}</p>
                    {x.yansheng && <p>{tidy([`想请道士做法事祈求长寿（旧时叫「建延生醮」）：${x.gz}日${YS_GOOD.includes(x.yansheng) ? '宜做' : '不宜，可另选一天'}。这只是《臞仙肘后神枢》一部书按日子干支的说法；几部书合起来怎么说，看`, <a key="go" className="dj-inline" href={`#/pick?e=shezhai&m=${x.date.slice(0, 7)}&d=${x.date}`}>「设斋建醮」</a>, '。庙里定了日子的照庙里的办。'])}</p>}
                    {ten && <p>{tidy('十殿阎君是佛道传说里管阴间的十位阎王。')}</p>}
                    <p>{tidy(beidouSay())}</p>
                    {x.lunar.leap && <p>{tidy(LEAP_NOTE)}</p>}
                    <p>{tidy(`神佛生日、斋日按《玉匣记》，庚申日、月底按《道门定制》${x.yansheng ? '，设醮按《臞仙肘后神枢》' : ''}。`)}</p>
                  </More>
                </>
              );
            })()}
            {res.mode === 'month' && (() => {
              const l = res.lunar;
              const zd = calc.now!.zhaiDays(l.days);
              const sd = res.days.filter((d) => d.shen.length);
              const seen = new Set<string>();
              // 「初八到十五」这样一段的只列一次
              const rows = sd.map((d) => {
                const own = d.shen.filter((s) => !s.range || !seen.has(s.text));
                own.forEach((s) => s.range && seen.add(s.text));
                return { d, own };
              }).filter((r) => r.own.length);
              // 初八江东神圣诞只一天，「初八到十五」是另一条，分两行写（盲审六 x54m-12）
              const lines = rows.flatMap(({ d, own }) => [own.filter((s) => !s.range), own.filter((s) => s.range)].filter((l) => l.length).map((own) => ({ d, own, to: own[0].range })));
              const gs = res.days.filter((d) => d.gengshen).map((d) => calc.now!.dayCn(d.lunar.d));
              const solar = (d: number) => cn(shiftDay(ran.date, d - calc.now!.shendanDay(ran.date).lunar.d));
              const big = zd.filter(isBig);
              const month = `农历${l.y}年${l.leap ? '闰' : ''}${monCn(l.m)}`;
              return (
                <>
                  <Answer
                    head={`${month}：${((n) => (n ? `${n} 天有神佛生日、` : ''))(rows.filter((r) => r.own.some((s) => /诞/.test(s.text))).length) /* 初一、十五的「书上记的」不是谁的生日，和单看那天同一条（r05f-3） */}${zd.length} 个斋日`}
                    say={`这个月${l.days === 30 ? '是大月，有三十天' : '是小月，只有二十九天'}。${l.leap ? '闰月里没有神佛生日，斋日照常。' : '初一、十五最常上香。'}`}
                    rows={[
                      ['只吃初一、十五的', <>{big.map((d) => <span key={d} className="cx-nw" style={{ display: 'block' }}>{`${calc.now!.dayCn(d)}：${solar(d)}`}</span>)}</>],
                      ['吃十斋的', <>{`${zd.length} 天`}<small>{tidy('每天是几月几号，列在下面')}</small></>],
                      ['北斗下降', <>{daysSay(calc.now!.BEIDOU_MONTHLY.filter((d) => d <= l.days).concat(!l.leap && l.m === 8 ? calc.now!.BEIDOU_BAYUE : []).sort((a, b) => a - b))}<small>{tidy("北斗星君下凡，宜吃素诵经")}</small></>],
                      ...(gs.length ? [['庚申日', <>{gs.join('、')}<small>{tidy("道家说这天言行要谨慎")}</small></>] as [ReactNode, ReactNode]] : []),
                    ]}
                  />
                  <Todo
                    items={[
                      ...(rows.length ? ['想去庙里上香的，挑下面的神佛生日；各地不全一样，照当地庙里的来。'] : []),
                    ]}
                  />
                  <div className="dj-share no-print">
                    <RemindMe label="初一、十五前一晚提醒我" />
                    {rows.some(({ d }) => d.date >= now.date) /* 都过了的不给加 */ && <CalendarButton label="这个月的神诞加到日历" name={`${month}神诞`} days={() => rows.filter(({ d }) => d.date >= now.date).map(({ d }) => ({ title: shortNames(d), date: d.date, note: lunarSay(d.lunar) }))} />}
                  </div>
                  {rows.length > 0 && (
                    <section>
                      <h3 className="dj-h">这个月的神佛生日</h3>
                      {rows.some(({ own }) => tagOf(own) !== '神诞') && <p className="alm-src">{tidy('「神诞」是神佛的生日；「神佛」是成道、降神这类日子。')}</p>}
                      {rows.some(({ own }) => own.some((s) => /腊之辰/.test(s.text))) && <p className="alm-src">{tidy(LA_SAY)}</p>}
                      <TagTable caption="这个月的神佛生日" rows={lines.map(({ d, own, to }) => ({
                        tone: 'ping',
                        tag: tagOf(own),
                        main: to ? `${range(...to)}，${cn(d.date).replace(/（.*/, '')}到${cn(shiftDay(d.date, to[1] - to[0])).replace(/（.*/, '')}` : `${calc.now!.dayCn(d.lunar.d)}，${cn(d.date)}`,
                        sub: own.map((s, i) => <span key={s.text} style={{ display: 'block', marginTop: i ? 8 : 0 }}>{tidy(s.range ? spanSay(s.text) : `${s.ten ? '十殿阎君，' : ''}${listOf(s.text)}`)}</span>),
                      }))} />
                    </section>
                  )}
                  <section>
                    <h3 className="dj-h">这个月的十斋日</h3>
                    <ul className="dj-list is-2">{zd.map((d) => <li key={d}>{tidy(`${calc.now!.dayCn(d)}：${solar(d)}`)}</li>)}</ul>
                  </section>
                  {res.missed.length > 0 && (
                    <More title="三十那天的神佛生日">
                      <p>{tidy(`这个月只有二十九天，没有三十。书上写在三十那天的有：${res.missed.join(' ')}`)}</p>
                    </More>
                  )}
                  <More title="北斗下降、庚申日、月底是什么">
                    <p>{tidy(beidouSay())}</p>
                    <p>{tidy('庚申日六十天轮一次。《道门定制》说人身里的「三尸神」每逢庚申日上天，向天上报告人的过错；月底灶君也上天报告。旧时讲究这两天言行谨慎、多行善。')}</p>
                    {l.days === 29 && <p>{tidy('这个月是小月，没有三十，月底的斋日改用廿七、廿八、廿九。')}</p>}
                  </More>
                </>
              );
            })()}
            {res.mode === 'name' && ((who, near = ran.date === now.date ? '' : `从${cnDate(ran.date)}往后，` /* 先查过别的日子的，写明从哪天找起（盲审 s29） */, one = res.hits.length === 1 && !!res.hits[0].date && !/财神/.test(res.q) /* 只有一个日子的，大字写过日期、名目，下面只留农历（盲审七 y28f-7） */) =>
              res.hits.length ? (
                <>
                  <Answer
                    head={/财神/.test(res.q) ? `正月初五，民间迎财神：${ymdCn(calc.now!.jieCaishen(ran.date))}` /* 第十轮 p20-6：大家问的多是这一天；和「正月初五」那天的页面同一个说法 */ : res.hits[0].date ? `${who > 1 ? titleOf(res.hits[0].text, res.q) : res.q}：${ymdCn(res.hits[0].date)}` : `${res.q}：农历${monCn(res.hits[0].m)}${calc.now!.dayCn(res.hits[0].d)}`}
                    say={/财神/.test(res.q) ? '《玉匣记》另记了两位财神的生日：武财神赵公明、增福财神，日子在下面。' : who > 1 ? `${/^三[官元界]/.test(res.q) ? '三官就是天官、地官、水官，' : `名字里有「${res.q}」的有 ${who} 位，`}${near}最近的排在前面。` : `${titleOf(res.hits[0].text, res.q)}${res.hits.length > 1 ? `；一年有 ${res.hits.length} 个日子，${near}最近的排在前面。` : ''}${res.hits[0].soon ? `${res.hits.length > 1 ? '' : '。'}${((now0) => `${now0 ? '今年' : `农历${res.y}年`}${monCn(res.hits[0].m)}没有三十，哪天办，问当地庙里；上面是${now0 ? '明年' : '下一年'}的。`)(res.y === calc.now!.shendanDay(now.date).lunar.y)}` : ''}`}
                    rows={(/财神/.test(res.q) ? [['民间迎财神', <>{ymdCn(calc.now!.jieCaishen(ran.date))}<small>{tidy('正月初五，迎财神、店铺开市，各地最常见的习俗')}</small></>]] as [ReactNode, ReactNode][] : []).concat(res.hits.slice(0, 5).map((h) => [
                      one ? '农历' : `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.eve ? 29 : h.d)}`,
                      <>{one ? `${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.eve ? 29 : h.d)}` : h.date ? ymdCn(h.date) : '这一年这个月没有三十'}<small>{own(h, res.q).filter((s, i) => !(one && !i && s === titleOf(h.text, res.q))).map((s, i, a) => <span key={i} className="alm-nw">{tidy(i < a.length - 1 ? `${s}${a[i + 1].startsWith('同日还有') ? '；' : '、'}` : s)}</span>) /* 一天几位的，一位一块：放不下整位换行，不把「郝真人」拆在两行 */}</small>{h.eve && <small>{tidy(`书上记在三十，这年${monCn(h.m)}没有三十：在家拜可以按月底廿九，庙里哪天办照庙里的来`)}</small>}{partsOf(h.text).filter((s) => URGE.test(s)).map((s) => <small key={s}>{tidy(`书上说：${s}`)}</small>)}{songSay(own(h, res.q).join('')) && <small>{tidy(songSay(own(h, res.q).join('')))}</small>}{h.m === 12 && h.d === 24 && h.date && /灶/.test(res.q) && <small>{tidy(zaoSay(h.date))}</small>}</>,
                    ] as [ReactNode, ReactNode]))}
                  />
                  <Todo items={[...(res.hits.filter((h) => /释迦如来成佛/.test(h.text)).length > 1 ? ['释迦如来成佛日，书上四月十五、腊月初八两处都记，寺里多按腊八。'] : []) /* 盲审七 y54f-14 */, ...(/观音/.test(res.q) ? [`民间一年拜三次观音，多的一次是农历九月十九（出家日），就是${ymdCn(calc.now!.nextLunar(9, 19, ran.date).date)}；《玉匣记》只记了上面这两次。`] : []), ...(calc.now!.shenKey(res.q) === '关圣' ? [`民间也有在农历六月廿四拜关公的，就是${ymdCn(calc.now!.nextLunar(6, 24, ran.date).date)}；书上没记这一天。`] : calc.now!.shenKey(res.q) === '孔子' ? ['民间也有在公历 9 月 28 日祭孔的；书上没记这一天。'] : []) /* 盲审六 x54m-5 */, '到时去庙里上香或在家敬香；各地不全一样，照当地庙里的来。']} />
                  <div className="dj-share no-print">
                    {godsOf(res.hits).length > 0 && <RemindMe gods={godsOf(res.hits)} label={EVE} />}
                    {((ds) => ds.length > 0 && <CalendarButton label={godsOf(res.hits).length ? '加到日历' : EVE} name={`${res.q}的日子`} days={() => ds} />)([...(/财神/.test(res.q) ? [{ title: '迎财神', date: calc.now!.jieCaishen(ran.date), note: '农历正月初五' }] : /观音/.test(res.q) ? [{ title: '观音菩萨出家日', date: calc.now!.nextLunar(9, 19, ran.date).date, note: '农历九月十九，民间习俗' }] : []), ...res.hits.filter((h) => h.date).map((h) => ({ title: titleOf(h.text, res.q), date: h.date!, note: `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.eve ? 29 : h.d)}` }))].filter((d) => d.date >= now.date))}
                  </div>
                  {(() => {
                    // 分享、复制：说最近的那一个日子（页面头一行）；财神头一行是民间的正月初五
                    const cai = /财神/.test(res.q), h = res.hits.find((x) => x.date);
                    const first = cai ? { title: '迎财神', date: calc.now!.jieCaishen(ran.date), lunar: '农历正月初五', src: `民间迎财神的习俗；《玉匣记》另记了 ${res.hits.length} 个财神的日子` } : h && { title: titleOf(h.text, res.q), date: h.date!, lunar: `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.eve ? 29 : h.d)}`, src: '出自《玉匣记》' };
                    return first && <ShareBar key={res.q} tool="神诞与斋日" path="shendan" big={`${first.title}：${dayCn(first.date)}`} lines={[`${weekSay(first.date)}，${first.lunar}`, first.src, !cai && who < 2 && res.hits.length > 1 ? yearDays(res.hits, res.q, calc.now!.dayCn) : ''].filter(Boolean)} />;
                  })()}
                  <More title="公历日子怎么来的">
                    <p>{tidy(`神佛的日子按农历算，每年对应的公历日子不同。上面是从${ran.date === now.date ? '今天' : cn(ran.date).replace(/（.*/, '')}起最近的${nextWhy(res.hits) ? `（农历${res.y}年${nextWhy(res.hits)}，给的是下一年的日子）` : ''}。日子出自《玉匣记》。`)}</p>
                  </More>
                  {res.hits.length > 5 && (
                    <More title={`其余 ${res.hits.length - 5} 个日子`}>
                      <ul className="dj-list">
                        {res.hits.slice(5).map((h) => <li key={`${h.m}-${h.d}-${h.text}`}>{tidy(`农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.eve ? 29 : h.d)}，${h.date ? `${Number(h.date.slice(0, 4))}年${cn(h.date)}` : '这一年这个月没有三十'}：${own(h, res.q).join('、').replace('、同日还有', '；同日还有')}`)}</li>)}
                      </ul>
                    </More>
                  )}
                </>
              ) : (
                <Answer
                  tone="ping"
                  head={`书里没有「${res.q}」`} // 第十一轮 r18-8：说清是书里没收，不是查错了
                  say={/九皇/.test(res.q) ? `九皇爷诞是农历九月初九，${cnDate(next99(now.date))}。庙里多从九月初一办到初九，照庙方排的日子去。要前一晚提醒你备香烛的，自己记一个。` : /^老爷/.test(res.q) ? '「老爷」各村拜的不是同一位，写上是哪位再查一次，比如「三山国王」「玄天上帝」。书里没有的，照当地庙里的日子自己记一个，前一晚提醒你备香烛。' : '这里的神佛生日出自《玉匣记》，只收了一部分，各地自己拜的神多半没有。知道是农历几月几日的，自己记一个，前一晚提醒你备香烛；不知道的，问问当地庙里。'}
                  rows={[...readFamily().filter((d) => d.kind === 'god' && (d.name.includes(res.q) || res.q.includes(d.name))).map((d): [ReactNode, ReactNode] => ['你记过', <a className="dj-inline" href="#/wode">{tidyUser(`${d.name}：每年农历${monCn(d.m)}${calc.now!.dayCn(d.d)}`)}<span className="go" aria-hidden="true"> ›</span></a>]) /* 自己记过的也找得到（N15f-6） */, ['自己记', <a className="dj-inline" href={`#/wode?shen=${encodeURIComponent(res.q)}`}>{tidyUser(`记下「${res.q}」是哪天`)}<span className="go" aria-hidden="true"> ›</span></a>]]}
                />
              ))(gods(res.hits, res.q))}
          </>
        )}
      </div>
    </div>
  );
}
