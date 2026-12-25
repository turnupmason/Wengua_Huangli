/**
 * 推算「神诞与斋日」：某一天是哪位神佛的诞辰、是不是斋日、这天大家做什么，并列出接下来的几个日子；也可看一个农历月，或按神名查诞辰。
 * 书上细节（北斗下降两说、闰月、设醮）收起。逻辑在 domain/shendan.ts。
 */
import { useState, type ReactNode } from 'react';
import { readFamily } from '../../../services/family';
import { tidy, tidyUser } from '../../tidy';
import { ZhDate } from '../../JiaParts';
import { follow } from '../../../domain/fanti';
import type { findShen, DayInfo, LunarDay } from '../../../domain/shendan';
import { Answer, More, TagTable, Todo } from '../answer';
import { Bad, Form, Hint, Live, ShareBar, Spend, linkDay, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, useRun } from '../toolKit';
import './Shendan.css';
import { DateBox } from '../../DateBox';
import { NO_NOTIFY, hasNativeBridge } from '../../../services/platform';
import { SettingsLink } from '../../NoNotify';
import { firstEve, readRemind, saveRemind, turnOn, useRemind } from '../../../services/remindStore';
import { lazyRetry } from '../../shell';
import { late } from '../toolBase';

const CalendarButton = lazyRetry(() => import('../../AddToCalendar').then((m) => m.CalendarButton), undefined, <></>);
late(() => CalendarButton.preload());

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/xiaoliuren'), import('../../../domain/shendan'), import('../../../domain/lunarNext')]).then(([a, b, c]) => ({ ...a, ...b, ...c })));

type Mode = 'day' | 'month' | 'name';
type F = { mode: Mode; date: string; name: string };
type Res =
  | { mode: 'day'; x: DayInfo; next: DayInfo[] }
  | { mode: 'month'; lunar: LunarDay; days: DayInfo[]; missed: string[] }
  | { mode: 'name'; y: number; q: string; hits: (ReturnType<typeof findShen>[number] & { next?: true; none?: true })[] };

const MODES: [Mode, string][] = [['day', '这一天'], ['month', '农历月'], ['name', '找神佛']];
const COMMON = ['观音', '关圣', '财神', '土地', '灶君', '文昌', '玉皇', '孔子'];
const WEEK = '日一二三四五六';
const cn = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}月${d}日 周${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`;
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
const godsOf = (hits: { m: number; d: number; text: string }[]) => calc.now!.SHEN.filter(([n, ds]) => ds.some(([m, d]) => hits.some((h) => h.m === m && h.d === d && h.text.includes(n.replace(/娘娘.*|菩萨|帝君$/, '').slice(0, 2))))).map(([n]) => n);
/** 名目：书上不是「圣诞」的那天叫「成道日」「降神日」，和提醒、首页、日历订阅同一个叫法（D-0047 第 55 条，lunarNext.ts 的 SHEN）；「这一天」「农历月」里照录书上原句的那一行不动。 */
const dayName = (s: string) => (/(成道|降神|得道|出家|成佛|飞升|降世|下降)$/.test(s) ? `${s}日` : s);
/** 找神佛放进日历的标题：一天记了好几位的，只写查的那一位（原来整段截 24 个字，查的那位排在后面会被截掉）。 */
export const titleOf = (text: string, q: string) => { const s = text.replace(/。$/, '').split('。'), hit = s.filter((x) => x.includes(calc.now!.shenKey(q))); return (hit.length ? hit : s).map((x) => dayName(x.replace(/，宜.*/, '')) /* 「宜诵《救劫章》一遍」留在原话里，标题只写名目 */).join('、').slice(0, 24); };
/** 找神佛：为什么给的是下一年的日子（已过；或这一年那个月没有三十）。 */
const nextWhy = (hits: { m: number; next?: true; none?: true }[]) => [...new Set(hits.filter((h) => h.next).map((h) => (h.none ? `${monCn(h.m)}没有三十的` : '已过的')))].join('、');
/** 公历日子带星期；中间用不断行空格：tidy 句尾防孤字的小块（.alm-nw）在结果区是 inline-block（toolResults.css），小块以普通空格开头时空格被吃掉，成「17日周四」。公共件那头由主线改，改好以前这里留着。 */
/**
 * 分享、复制里的日子：今年的不写年份，跨年的带上。大字写成「名目：日子」——分享图的大字只有两行、一行九个字上下，
 * 「观音菩萨圣诞在2027年3月26日（周五）」会被截成「…2027年3月…」，日子正好没了；有冒号的图上在冒号后折行，星期挪到下面第一条。
 */
export const dayShare = (date: string, today: string) => `${date.slice(0, 4) === today.slice(0, 4) ? '' : `${Number(date.slice(0, 4))}年`}${cn(date).replace(/ .*/, '')}`;
const weekSay = (date: string) => cn(date).replace(/.* /, '');
/** 离今天还有几天；已经过去的不说。 */
export const awaySay = (date: string, today: string) => { const n = Math.round((Date.parse(date) - Date.parse(today)) / 864e5); return n === 0 ? '就是今天' : n > 0 ? `还有 ${n} 天` : ''; };
const ymdCn = (date: string) => `${Number(date.slice(0, 4))}年${cn(date).replace(' ', '\u00a0')}`;
const beidouSay = () => `北斗下降（北斗星君下凡的日子）：每月${daysSay(calc.now!.BEIDOU_MONTHLY)}；八月另加${daysSay(calc.now!.BEIDOU_BAYUE)}。`;

/** 一条神诞原文里的神名（「某某圣诞」「某某成道」这几段）；没有就取第一段。 */
const namesOf = (t: string) => {
  const segs = t.split(/[。，]/).filter(Boolean);
  const hit = segs.filter((s) => /(圣诞|成道|降神|得道|出家|成佛|飞升|降世|下降)$/.test(s));
  return hit.length ? hit.map(dayName) : segs.slice(0, 1);
};
/** 小标签：这天书上有哪位「圣诞」才标「神诞」；成道、降神、斋戒这类不是生日的标「神佛」（D-0047 第 55 条：不都叫神诞）。 */
const tagOf = (shen: { text: string }[]) => (shen.some((s) => /诞/.test(s.text)) ? '神诞' : '神佛');
const shortNames = (x: DayInfo) => {
  const all = x.shen.flatMap((s) => namesOf(s.text));
  return all.slice(0, 2).join('、') + (all.length > 2 ? '等' : '');
};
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
const ZHAI_SAY = '只吃初一、十五的，吃这两天就好；吃十斋的，每月有十天。都对，看自己的习惯。';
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
  return <><button type="button" onClick={() => void go()}>{has ? `${label}（已勾上）` : label}</button>{say && <p role="status">{tidy(say)}{say === NO_NOTIFY && <SettingsLink />}<a href={`#/tixing?to=${gods.length ? 'gods' : 'moon'}`}>改<span className="go" aria-hidden="true"> ›</span></a></p>}</>;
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
      return fail('date', f.date ? `日期请选 ${RANGE_SAY}。` : '先选一个日期。');
    }
    if (f.mode === 'name' && !f.name.trim()) {
      setRes(null);
      return fail('name', '先填神佛的名字，如「观音」「关圣」「土地」，或点上面常查的名字。');
    }
    ok();
    setRan(f);
    if (f.mode === 'day') setRes({ mode: 'day', x: calc.now!.shendanDay(f.date), next: calc.now!.nextDays(f.date, 6) });
    else if (f.mode === 'month') setRes({ mode: 'month', ...calc.now!.shendanMonth(f.date) });
    else {
      const y = calc.now!.shendanDay(f.date).lunar.y;
      // 第八轮 P7（k23 m2 z2 z4 z6）：这一年已过（早于选的日子）的，给下一年的日子
      const next = calc.now!.findShen(f.name, y + 1);
      // 第三十批：这一年那个月没有三十的（none）另说一句，不混在「已过」里；换成下一年的日子后按先后重排，前五个才是「最近的」
      const hits = calc.now!.findShen(f.name, y).map((h, i) => (h.date && h.date >= f.date) || !next[i]?.date ? h : { ...next[i], next: true as const, ...(h.date ? {} : { none: true as const }) })
        .sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
      setRes({ mode: 'name', y, q: f.name.trim(), hits });
    }
  });
  useReplay(() => run(), !!linked);
  const stale = !!ran && JSON.stringify(ran) !== JSON.stringify(form);
  const found = res && (res.mode === 'day' || (res.mode === 'month' ? res.days.length > 0 : res.hits.length > 0));
  const when = (date: string) => (date === now.date ? '今天' : cn(date).replace(/ .*/, ''));
  return (
    <div className="dj-tool">
      <Form
        title="查神诞、斋日"
        runLabel="查一查"
        onRun={() => run()}
        stale={stale}
      >
        <div className="alm-place-pick sd-pick is-3 pro-wide" role="group" aria-labelledby="sd-mode">
          <span id="sd-mode">查什么</span>
          {MODES.map(([m, label]) => <button key={m} type="button" aria-pressed={form.mode === m} onClick={() => set({ mode: m })}>{label}</button>)}
        </div>
        {/* 设计复审 g5-28：「常查的神」和「查什么」原是两组一模一样的方框——做成小号胶囊；仍常显，点一下就切到按神名查（第八轮 P7 一点即查） */}
        <div className="dj-chips pro-wide" role="group" aria-labelledby="sd-common">
          <span id="sd-common">常查的神</span>
          {COMMON.map((n) => <button key={n} type="button" aria-pressed={form.name === n} onClick={() => { const f: F = { ...form, mode: 'name', name: n }; setForm(f); run(f); }} /* 第十轮 p25-4 p20-7：点神名直接出结果，不用再找「查一查」 */>{n}</button>)}
        </div>
        {/* 设计复审 g5：用不上的不摆出来——名字框只在「找神佛」时出现；日期说明只说当前这一种 */}
        <Bad at={at('date')}><label>日期（公历）{form.mode !== 'day' && <Hint>{form.mode === 'month' ? '选那个月里的任一天。' : '选那一年里的任一天。'}</Hint>}<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        {form.mode === 'name' && <Bad at={at('name')}><label>神佛的名字<input type="search" value={form.name} maxLength={20} placeholder="如：观音、关公、土地" onChange={(e) => set({ name: e.target.value })} /></label></Bad>}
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
              if (calc.now!.jieCaishen(x.date) === x.date) ex.push('民间这天迎财神、店铺开市（习俗，《玉匣记》没记）');
              const ten = x.shen.some((s) => s.ten);
              // 第三十批：「念经一卷」「南斗下降」这类不是谁的生日，名目不叫「神佛生日」，也不解释「圣诞」
              const dan = x.shen.some((s) => /诞/.test(s.text));
              // 小月的月底：书上记在三十的那几条这个月没处放，说一声（农历月那一页原来就有）
              const missed = x.hui && x.lunar.days === 29 ? calc.now!.shendanMonth(x.date).missed : [];
              // 设计复审 g5-29：没有神诞、也不是斋日时，大字已说，这两行「没有」「不是」不再写
              const rows: [ReactNode, ReactNode][] = [
                ['农历', lunarSay(x.lunar).replace('农历', '')],
                ...(x.shen.length || x.zhai ? [
                  [dan || !x.shen.length ? '神佛生日' : '书上记的', x.shen.length ? <>{x.shen.map((s) => <span key={s.text} style={{ display: 'block' }}>{tidy(`${s.range ? `${range(...s.range)}：` : ''}${s.ten ? '十殿阎君，' : ''}${s.text.replace(/。$/, '')}`)}</span>)}</> : '没有'],
                  ['斋日', x.zhai ? <>是<small>{tidy(isBig(x.lunar.d) ? '初一、十五，吃素上香的人最多' : '十斋日里的一天；只吃初一、十五的，这天不用吃')}</small></> : x.shen.some((s) => /斋/.test(s.text)) ? <>不在十斋日里<small>{tidy('上面那条说这几天吃斋功德大，信的人照着吃素')}</small></> : '不是'],
                  ...(missed.length ? [['记在三十的', <>{missed.join(' ')}<small>{tidy('这个月只有二十九天，没有三十；哪天办以当地庙里为准')}</small></>] as [ReactNode, ReactNode]] : []),
                ] as [ReactNode, ReactNode][] : []),
              ];
              if (ex.length) rows.push(['另外', tidy(ex.join('；'))]);
              const named = x.shen.length > 0 && !(isBig(x.lunar.d) && !/诞|成道/.test(shortNames(x))); /* 「念经一卷」不是哪位神的生日（N15f-3） */
              const on = dayShare(x.date, now.date);
              return (
                <>
                  <Answer
                    head={named ? `${w}：${isBig(x.lunar.d) ? `${calc.now!.dayCn(x.lunar.d)}，` : ''}${shortNames(x)}${x.zhai ? '，也是斋日' : ''}` : x.zhai ? (isBig(x.lunar.d) ? `${w}是${calc.now!.dayCn(x.lunar.d)}，也是斋日，宜吃素` : `${w}是十斋日，吃十斋的吃素`) : `${w}没有神诞，也不是斋日`}
                    say={x.shen.length
                      ? `${dan ? '「圣诞」就是神佛的生日。' : ''}这天信众多到庙里上香、供花果，也可以在家敬香。${ten ? '逢十殿阎君的生日，旧时讲究虔诚设斋供奉。' : ''}`
                      : x.zhai ? ZHAI_SAY : '这天照常过就好。'}
                    rows={rows}
                  />
                  <Todo
                    items={[
                      x.shen.length ? '想去庙里上香的，就这天去；各地庙会的日子不全一样，以当地庙里为准。' : '想上香、吃素，最常见的是每月初一、十五。',
                    ]}
                  />
                  <div className="dj-share no-print">
                    <RemindMe label="初一、十五前一晚提醒我" />
                    {res.next.some((d) => d.shen.length) && <CalendarButton label="接下来的神诞加到日历" name="神诞" days={() => [...(x.shen.length && x.date >= now.date ? [x] : []), ...res.next].filter((d) => d.shen.length).map((d) => ({ title: shortNames(d), date: d.date, note: lunarSay(d.lunar) }))} />}
                  </div>
                  {/* D-0047 第 45 条：每样结果都能复制、存图。大字和页面大字同一个结论，日子写全（收的人不一定当天看，不写「今天」）；农历月那一页只是列表，不出 */}
                  <ShareBar tool="神诞与斋日" path="shendan" big={named ? `${shortNames(x)}：${on}` : x.zhai ? `${isBig(x.lunar.d) ? `${calc.now!.dayCn(x.lunar.d)}，也是斋日` : '十斋日'}：${on}` : `${on}：没有神诞，也不是斋日`} lines={[`${weekSay(x.date)}，${lunarSay(x.lunar)}`, ...(named && x.zhai ? ['这天也是斋日'] : []), x.shen.length || x.zhai ? '出自《玉匣记》' : '查的是《玉匣记》记的神佛生日和十斋日', awaySay(x.date, now.date)].filter(Boolean)} />
                  {res.next.length > 0 && (
                    <section>
                      <h3 className="dj-h">接下来的日子</h3>
                      <TagTable caption="接下来的神佛生日和斋日" rows={res.next.map((d, i) => {
                        // 第九轮 T7（z13-A3）：连着几天的同一条（「初八到十五」）后面几天注明「连着几天」；不写「同上」（上一行另有别的神时会读成那位神也连着）
                        const prev = res.next[i - 1];
                        const cont = !!prev && d.shen.length > 0 && d.shen.every((s) => s.range && prev.shen.some((t) => t.text === s.text));
                        return {
                          tone: (isBig(d.lunar.d) ? /诞|成道/.test(shortNames(d)) : d.shen.length) ? 'ji' : 'ping', // 初一、十五只有「念经一卷」这类的不上绿底，和下一行说不说神名同一个条件
                          tag: isBig(d.lunar.d) ? calc.now!.dayCn(d.lunar.d) : d.shen.length ? tagOf(d.shen) : '十斋',
                          main: `${cn(d.date)}，${lunarSay(d.lunar)}`,
                          sub: tidy(isBig(d.lunar.d) ? `上香、吃素的人最多${/诞|成道/.test(shortNames(d)) ? `；${shortNames(d)}` : ''}` : d.shen.length ? `${shortNames(d)}${cont ? '，连着几天' : ''}${d.zhai ? '；也是斋日' : ''}` : '吃十斋的吃素'),
                        };
                      })} />
                    </section>
                  )}
                  <More title={`${x.yansheng ? '设醮、' : ''}北斗下降等老说法`}>
                    <p>{tidy(`这天的干支是${x.gz}（旧历给每天编的号，六十天一轮）。`)}</p>
                    {x.yansheng && <p>{tidy(`想请道士做法事祈求长寿（旧时叫「建延生醮」）：${x.gz}日${YS_GOOD.includes(x.yansheng) ? '宜做' : '不宜，可另选一天'}。`)}</p>}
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
              const gs = res.days.filter((d) => d.gengshen).map((d) => calc.now!.dayCn(d.lunar.d));
              const solar = (d: number) => cn(shiftDay(ran.date, d - calc.now!.shendanDay(ran.date).lunar.d));
              const big = zd.filter(isBig);
              const month = `农历${l.leap ? '闰' : ''}${monCn(l.m)}`;
              return (
                <>
                  <Answer
                    head={`${month}：${((n) => (n ? `${n} 个神佛生日、` : ''))(rows.filter((r) => r.own.some((s) => /诞/.test(s.text))).length) /* 初一、十五的「书上记的」不是谁的生日，和单看那天同一条（r05f-3） */}${zd.length} 个斋日`}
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
                      ...(rows.length ? ['想去庙里上香的，挑下面神佛生日那天；各地日子不全一样，以当地庙里为准。'] : []),
                    ]}
                  />
                  <div className="dj-share no-print">
                    <RemindMe label="初一、十五前一晚提醒我" />
                    {rows.length > 0 && <CalendarButton label="这个月的神诞加到日历" name={`${month}神诞`} days={() => rows.filter(({ d }) => d.date >= now.date).map(({ d }) => ({ title: shortNames(d), date: d.date, note: lunarSay(d.lunar) }))} />}
                  </div>
                  {rows.length > 0 && (
                    <section>
                      <h3 className="dj-h">这个月的神佛生日</h3>
                      <TagTable caption="这个月的神佛生日" rows={rows.map(({ d, own }) => ({
                        tone: 'ji',
                        tag: tagOf(own),
                        main: `${own.some((s) => s.range) ? range(...own.find((s) => s.range)!.range!) : calc.now!.dayCn(d.lunar.d)}，${cn(d.date)}`,
                        sub: tidy(own.map((s) => `${s.ten ? '十殿阎君，' : ''}${s.text.replace(/。$/, '')}`).join(' ')),
                      }))} />
                    </section>
                  )}
                  <section>
                    <h3 className="dj-h">这个月的十斋日</h3>
                    <ul className="dj-list">{zd.map((d) => <li key={d}>{tidy(`${calc.now!.dayCn(d)}：${solar(d)}`)}</li>)}</ul>
                  </section>
                  {res.missed.length > 0 && (
                    <More title="记在三十的神佛生日">
                      <p>{tidy(`这个月只有二十九天，没有三十。记在三十的有：${res.missed.join(' ')}`)}</p>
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
            {res.mode === 'name' && (
              res.hits.length ? (
                <>
                  <Answer
                    head={/财神/.test(res.q) ? `${res.q}：正月初五迎财神` /* 第十轮 p20-6：大家问的多是这一天 */ : res.hits.length === 1 ? `${res.q}：农历${monCn(res.hits[0].m)}${res.hits[0].to ? range(res.hits[0].d, res.hits[0].to) : calc.now!.dayCn(res.hits[0].d)}` : `${res.q}：一年有 ${res.hits.length} 个日子`}
                    say={`神佛的日子按农历算，每年对应的公历日子不同；下面是从${ran.date === now.date ? '今天' : cn(ran.date).replace(/ .*/, '')}起最近的${nextWhy(res.hits) ? `（农历 ${res.y} 年${nextWhy(res.hits)}，给的是下一年的日子）` : ''}。`}
                    rows={(/财神/.test(res.q) ? [['民间迎财神', <>{ymdCn(calc.now!.jieCaishen(ran.date))}<small>{tidy('正月初五，迎财神、放鞭炮、店铺开市，各地最常见的习俗')}</small></>]] as [ReactNode, ReactNode][] : []).concat(res.hits.slice(0, 5).map((h) => [
                      `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.d)}`,
                      <>{h.date ? ymdCn(h.date) : '这一年这个月没有三十'}<small>{`${h.ten ? '十殿阎君，' : ''}${h.text}`.replace(/。$/, '').split('。').map((s, i, a) => <span key={i} className="alm-nw">{tidy(i < a.length - 1 ? `${dayName(s)}。` : dayName(s))}</span>) /* 一天几位的，一位一块：放不下整位换行，不把「郝真人」拆在两行 */}</small></>,
                    ] as [ReactNode, ReactNode]))}
                  />
                  <Todo items={[...(/观音/.test(res.q) ? ['民间一年拜三次观音，多的一次是农历九月十九（出家日）；《玉匣记》只记了上面这两次，所以没列。'] : []), '到时去庙里上香或在家敬香；各地日子不全一样，以当地庙里为准。']} />
                  <div className="dj-share no-print">
                    {godsOf(res.hits).length > 0 && <RemindMe gods={godsOf(res.hits)} label="前一晚提醒我" />}
                    <CalendarButton label="加到日历" name={`${res.q}的日子`} days={() => [...(/财神/.test(res.q) ? [{ title: '迎财神', date: calc.now!.jieCaishen(ran.date), note: '农历正月初五' }] : []), ...res.hits.filter((h) => h.date && h.date >= now.date).map((h) => ({ title: titleOf(h.text, res.q), date: h.date!, note: `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.d)}` }))]} />
                  </div>
                  {(() => {
                    // 分享、复制：说最近的那一个日子（页面头一行）；财神头一行是民间的正月初五
                    const cai = /财神/.test(res.q), h = res.hits.find((x) => x.date);
                    const first = cai ? { title: '迎财神', date: calc.now!.jieCaishen(ran.date), lunar: '农历正月初五', src: `民间迎财神的习俗；《玉匣记》另记了 ${res.hits.length} 个财神的日子` } : h && { title: titleOf(h.text, res.q), date: h.date!, lunar: `农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.d)}`, src: '出自《玉匣记》' };
                    return first && <ShareBar tool="神诞与斋日" path="shendan" big={`${first.title}：${dayShare(first.date, now.date)}`} lines={[`${weekSay(first.date)}，${first.lunar}`, first.src, awaySay(first.date, now.date), !cai && res.hits.length > 1 ? `一年有 ${res.hits.length} 个日子，这是最近的一个` : ''].filter(Boolean)} />;
                  })()}
                  {res.hits.length > 5 && (
                    <More title={`其余 ${res.hits.length - 5} 个日子`}>
                      <ul className="dj-list">
                        {res.hits.slice(5).map((h) => <li key={`${h.m}-${h.d}-${h.text}`}>{tidy(`农历${monCn(h.m)}${h.to ? range(h.d, h.to) : calc.now!.dayCn(h.d)}，${h.date ? `${Number(h.date.slice(0, 4))}年${cn(h.date)}` : '这一年这个月没有三十'}：${h.ten ? '十殿阎君，' : ''}${h.text.replace(/。$/, '').split('。').map(dayName).join('。')}`)}</li>)}
                      </ul>
                    </More>
                  )}
                </>
              ) : (
                <Answer
                  tone="ping"
                  head={`这几部书里没有记「${res.q}」`} // 第十一轮 r18-8：说清是书里没收，不是查错了
                  say={/^老爷/.test(res.q) ? '「老爷」各村拜的不是同一位，写上是哪位再查一次，比如「三山国王」「玄天上帝」。书里没有的，照当地庙里的日子自己记一个，前一晚提醒你备香烛。' : '这一页的日子出自《玉匣记》，只收了一部分神佛，各地自己拜的神多半没有。知道是农历几月几日的，自己记一个，前一晚提醒你备香烛；不知道的，问问当地庙里。'}
                  rows={[...readFamily().filter((d) => d.kind === 'god' && (d.name.includes(res.q) || res.q.includes(d.name))).map((d): [ReactNode, ReactNode] => ['你记过', <a className="dj-inline" href="#/wode">{tidyUser(`${d.name}：每年农历${monCn(d.m)}${calc.now!.dayCn(d.d)}`)}<span className="go" aria-hidden="true"> ›</span></a>]) /* 自己记过的也找得到（N15f-6） */, ['自己记', <a className="dj-inline" href={`#/wode?shen=${encodeURIComponent(res.q)}`}>{tidyUser(`记下「${res.q}」是哪天`)}<span className="go" aria-hidden="true"> ›</span></a>]]}
                />
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
