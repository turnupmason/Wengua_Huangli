/** 推算「八字合婚」：两人生日看几种合婚法，并按女方生肖排宜婚的月份。全部在手机上算（domain/hehun.ts）。 */
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { ZHI } from '../../../domain/ganzhi';
import { HEHUN_WHOLE, hehun, type HehunResult, type HehunTables } from '../../../domain/hehun';
import { fetchDianjiData } from '../../../services/knowledge';
import { shareCard, copyWords } from '../toolShare';
import { coupleKey, zhuKey, isGood, noHourDay, tierOf, type Couple, type Zhu } from '../../../domain/almanacShared';
import { normTime, toBeijing, useJia, useJiaStore, zhuFor, LICHUN_NOTE, isLichunDay } from '../../../services/jia';
import { fetchEvent, fetchYear } from '../../../services/api';
import { WX5 } from '../../../domain/qiming';
import { BirthInput, BirthPlace } from '../../JiaCard';
import { nowParts, okTime, BadTime, split, ANIMALS, TrialCtx, Spend, useSaved, useDraft, useReplay, Form, useReveal, Live, useBad, Bad, RANGE_SAY } from '../toolKit';
import { Answer, Basis, More, TagTable, Todo, type Tone } from '../answer';
import { SetPick, cnDate, inRange } from '../Tools';

// ================= 合婚 =================
const TABLES = ['sources/data/B080-hehun.json', 'sources/data/B080-peihun.json', 'sources/data/B050-60nv.json', 'sources/data/B013-v3-jiaqu.json'];
let tablesP: Promise<HehunTables> | null = null;
const loadTables = () => {
  tablesP ??= Promise.all(TABLES.map((p) => fetchDianjiData(p))).then(([a, b, c, d]) => ({ hehun: JSON.parse(a.text), peihun: JSON.parse(b.text), nv60: JSON.parse(c.text), aotou: JSON.parse(d.text)['三元合婚'] }));
  tablesP.catch(() => (tablesP = null));
  return tablesP;
};


/** 合婚逐项结论的叫法：书里「中」的一项（不好不坏）说平常（第三轮 I-02）。 */
// 第六轮 I-17：凶的一项写「要留意」、灰色，不让红「凶」比结论还显眼；2026-12-16 改白话：相合／平常／要留意
const ROW_SAY: Record<HehunResult['items'][number]['verdict'], string> = { 吉: '相合', 中: '平常', 凶: '要留意', 参考: '参考' };

/** 「每种合婚法怎么说」里每一项的结论：只看本人生日的几项说带没带。 */
const itemSay = (it: HehunResult['items'][number]) => (it.method === '生日里的婚姻忌讳' ? (it.verdict === '吉' ? '没有' : '要留意') : it.personal ? `个人提示，${it.verdict === '凶' ? '要留意' : '没有带'}` : ROW_SAY[it.verdict]);

/** 窄屏下 .dj-share 两列：单个长按钮占满一行，不断成「生日」两行。 */
const WIDE = { gridColumn: '1 / -1' } as const;

/** 合婚的两人当新人：生肖、长辈已不在（与选日子婚嫁同一组参数）。 */
// 第十轮 I-23：用「我家」准备结婚那两人的生日合婚时带上两人的生年（选日子打开同一对生肖时也带，六十女、贵人按生年算），天数才对得上
const hunCouple = (r: HehunResult, o: { noWengGu: boolean; noFumu: boolean }, withGz = false): Couple => ({ bride: r.female.year[1], groom: r.male.year[1], ...(withGz ? { brideGz: r.female.year, groomGz: r.male.year } : {}), ...(o.noWengGu ? { noWengGu: true } : {}), ...(o.noFumu ? { noFumu: true } : {}) });
const hunQuery = (r: HehunResult, o: { noWengGu: boolean; noFumu: boolean }) => `&b=${encodeURIComponent(r.female.year[1])}&g=${encodeURIComponent(r.male.year[1])}${o.noWengGu ? '&wg=1' : ''}${o.noFumu ? '&fm=1' : ''}`;
/** 这一段在选日子婚嫁里有几天能办（第五轮 I-09：合婚说最理想的月份，选日子里却 0 天）；取不到（没开会员、断网）就不写。 */
// 第六轮 M-02、I-12：免费试用时不去取（会员接口，免费照发只会一片 403）；I-23：用「我家」生日合婚时带上「我家」，和点过去的选日子同一口径
/** 按区间回报核对结果；未返回和查不到都不能算成有好日子。 */
function JiaquCount({ span: [from, to], couple, zhu, onCount, lead }: { span: [string, string]; couple: Couple; zhu?: Zhu; onCount?: (good: number | null) => void; lead?: boolean }) {
  const [n, setN] = useState<[number, number] | null>(null);
  const free = !!useContext(TrialCtx);
  useEffect(() => {
    if (free) return;
    let on = true;
    Promise.all([...new Set([from.slice(0, 7), to.slice(0, 7)])].map((m) => fetchEvent(m, 'jiaqu', couple, zhu))).then(
      (rs) => {
        const ds = rs.flatMap((r) => r.days).filter((d) => d.date >= from && d.date <= to && isGood(d));
        const good = ds.filter((d) => tierOf(d) !== '平').length;
        if (on) setN([good, ds.filter((d) => tierOf(d) === '平').length]);
        if (on) onCount?.(good);
      },
      () => { if (on) onCount?.(null); },
    );
    return () => void (on = false);
  }, [from, to, coupleKey(couple), zhuKey(zhu), free]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!n) return null;
  return <span className="dj-hun-count">{lead ? '；' : ''}{n[0] ? `选日子里这段好日子 ${n[0]} 天` : '按生肖这段合适，但一天天细看，没有上吉、次吉的日子'}{n[1] ? `，另 ${n[1]} 天「平」可考虑` : ''}</span>;
}

/** 选日子婚嫁里最近的一天次吉以上（fix16 E-26）。 */
export interface HunNear { date: string; tier: string }
/** 合婚「最合的月份」的叫法：页面与分享同一说（第七轮 k11：旧叫法写「2032 年」读不懂，像要等到 2032 年）。 */
export const HUN_BEST = '按《八字合婚》最合的月份';
/**
 * 分享里的婚期一句（第五轮 I-09（k6）：不写「这一年降一等」，免得和选日子当月的等级对不上）。
 * 第七轮 k11：有「最近能办的」就只给这一句，最合的月份排到几年后的不放进分享（页面上照列、可点开）；没有才给最合的月份，并写明是哪本书。
 */
export function hehunWhen(plan: HehunResult['plan'], zero: string[] = [], good?: HunNear): string[] {
  const near = plan.soon.find((_, i) => !zero.includes(plan.soonSpan?.[i]?.join('~') ?? ''));
  if (near) return [`最近能办的：${near.replace(/；这一年降一等/, '')}`];
  // fix16 E-26：书里的大利月最近几段选日子里都没有好日子时，给选日子婚嫁里最近的好日子，不跳到几年后的「最合的月份」
  if (good) return [`选日子 › 婚嫁里最近的好日子：${cnDate(good.date)}，${good.tier}`];
  return plan.best.length ? [`${HUN_BEST}（女方生肖的大利月，避开婚凶年和太岁冲两人的年份）：${plan.best.slice(0, 2).join('；')}`] : [];
}

function incompleteBirth(r: HehunResult) {
  if (r.male.time && r.female.time) return '';
  const who = r.male.time ? '女方' : r.female.time ? '男方' : '双方';
  return `${who}没有出生时刻，只按出生年、月、日看；补上时刻，五行互补的说法可能会变。`;
}

export default function HehunTool() {
  const [jia] = useJia();
  const [store] = useJiaStore();
  // 不填示例生日：直接点「测算」会得出一份像真的结果（AI 用户 u3）
  // 出生地没选过是 undefined（第四轮 O-14：海外不默认北京时间）
  const blank = { md: '', mt: '', mz: undefined as string | undefined, fd: '', ft: '', fz: undefined as string | undefined, noWengGu: false, noFumu: false, wed: false };
  // 「我家」里的生日一键带入（第三轮试用 u3 m3 y3）：夫妻的丈夫、妻子；单身的按性别填一方。
  // 第五轮 I-25：带原来的生日、时刻和出生地（和出日课一样），排八字时才换成北京时间，不再把换算后的日期填进框里
  const man = { md: jia.birth ?? '', mt: jia.time ?? '', mz: jia.tz ?? '' };
  const fromJia: Partial<typeof blank> = jia.single ? (jia.sex === '女' ? { fd: jia.birth ?? '', ft: jia.time ?? '', fz: jia.tz ?? '' } : jia.sex === '男' ? man : {}) : { ...man, fd: jia.nvBirth ?? '', ft: jia.nvTime ?? '', fz: jia.nvTz ?? '' };
  const hasJia = !!(fromJia.md || fromJia.fd);
  // 第五轮 I-37：「我家」两人的生日都填了，进来就带上（替别人看，改掉就行）
  const saved = useSaved<typeof blank>();
  const [form, setForm] = useDraft('hehun', saved ?? (!jia.single && jia.birth && jia.nvBirth ? { ...blank, ...fromJia } : blank), JSON.stringify([jia.name, fromJia]));
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<HehunResult | 'bad' | 'net' | null>(null);
  const { fail, ok, at } = useBad();
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState('');
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const zero = Object.keys(counts).filter((span) => counts[span] === 0);
  // undefined 等待查询，null 已核对且没有候选，false 查询失败。
  const [nearGood, setNearGood] = useState<HunNear | null | false>();
  const [attempt, setAttempt] = useState(0);
  const free = !!useContext(TrialCtx);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const jiaFill = fromJia;
  // 第十轮（回归新发现）：切「哪一套」后生日框跟着换成那一套的（免费试用锁住时不换）
  const lastSet = useRef(jia.name);
  useEffect(() => {
    if (lastSet.current === jia.name) return;
    lastSet.current = jia.name;
    if (!saved && hasJia) setForm({ ...blank, ...fromJia });
  }, [jia.name]); // eslint-disable-line react-hooks/exhaustive-deps
  // 「我家」选了准备结婚、生日正是带入的那两个：凶项里「晚婚」一说可以不看（I-03 u3）；已婚夫妻不写等级字眼、婚期只作参考（第五轮 I-05、I-36）
  const mine = !!jiaFill.md && !!jiaFill.fd && form.md === jiaFill.md && form.fd === jiaFill.fd;
  const engaged = !!jia.engaged && mine;
  // 第六轮 I-24：手填两人生日的也能说「已经结婚」，同样不写「中下」这类等级字眼
  const married = (!jia.single && !jia.engaged && mine) || !!form.wed;
  const box = useReveal(res);
  // 只在进页面时按填过的展开；勾掉最后一项时不收起（收起会让下面整块跳动）
  const [eldersOpen] = useState(form.noWengGu || form.noFumu);
  const animal = (gz: string) => ANIMALS[ZHI.indexOf(gz[1])];
  const forShare = (t: string) => t.replace(/，(细节)?见下面/g, '').replace(/[^。；]*少算了一柱[^。；]*[。；]?/g, '').trim();
  // 分享先说好的，凶项写成「老说法」；不带只对自己有用的话（少算一柱）（第四轮 I-03、E-22）
  const goodBad = (r: HehunResult) => {
    const g = r.items.filter((i) => i.verdict === '吉' && !i.personal).map((i) => i.short);
    const b = r.items.filter((i) => i.verdict === '凶' && !i.personal).map((i) => i.short);
    return [g.length ? `好的地方：${g.join('；')}` : '', b.length ? `老说法里要留意的：${b.join('；')}` : ''].filter(Boolean);
  };
  const hubuShare = (r: HehunResult) => `两人五行${incompleteBirth(r) ? '（按已知生辰初看）' : ''}：${forShare(r.hubu.text)}`;
  const failed = !free && (nearGood === false || Object.values(counts).includes(null));
  const when = (r: HehunResult) => married ? [] : failed
    ? ['婚期未核对，请到「选日子」查询。']
    : hehunWhen(r.plan, zero, nearGood || undefined).map((line) => free ? line.replace(/^最近能办的：/, '按书推算的月份（未核对具体吉日）：') : line);
  const shareLines = (r: HehunResult) => [...goodBad(r), hubuShare(r), ...when(r)];
  /** 复制文字。文字自成一体、带链接（AI 用户 u3）。 */
  const shareHehun = async (r: HehunResult) =>
    setShared(
      await copyWords([
        '八字合婚（问卦•黄历）',
        `男方生于「${r.male.year}」年，女方生于「${r.female.year}」年`,
        ...goodBad(r),
        hubuShare(r),
        ...when(r),
        '具体哪一天，以「选日子 › 婚嫁」为准',
        '（传统合婚方法，仅作文化参考）',
        `${location.origin}${location.pathname}#/tuisuan/hehun`,
      ].join('\n')),
    );
  const run = async () => {
    setShared('');
    setRes(null);
    setAttempt((n) => n + 1);
    setCounts({});
    setNearGood(undefined);
    if (!form.md && !form.fd) return fail('md', '男方、女方的出生日期都要填。');
    if (!form.md) return fail('md', '请填男方的出生日期。');
    if (!form.fd) return fail('fd', '请填女方的出生日期。');
    for (const [k, who] of [['md', '男方'], ['fd', '女方']] as const) {
      if (!inRange(form[k])) return fail(k, `${who}出生日期请填 ${RANGE_SAY}。`); // 2100 年也照算的问题（第三轮试用 u5）
      if (form[k] > nowParts().date) return fail(k, `${who}出生日期不能晚于今天，请再看一下填的日子。`); // 第四轮 I-46：直接输入能填到未来
    }
    ok();
    setBusy(true);
    setRan(form);
    try {
      const t = await loadTables();
      // 填了出生地的，先换成北京时间再推（O-04②）
      const P = (d0: string, t0: string, tz?: string) => {
        const [d, tm] = toBeijing(d0, normTime(t0) ?? '', tz) as [string, string];
        return { ...split(d, tm || '12:00'), hh: okTime(tm) ? Number(tm.split(':')[0]) : null };
      };
      try {
        setRes(hehun(P(form.md, form.mt, form.mz), P(form.fd, form.ft, form.fz), t, undefined, undefined, { engaged, married, noWengGu: form.noWengGu, noFumu: form.noFumu }));
      } catch {
        setRes('bad');
      }
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(run);
  // 用「我家」两人的生日合婚的，选日子里按「我家」算（第六轮 I-23）
  const czOf = (r: typeof form) => (jiaFill.md && jiaFill.fd && r.md === jiaFill.md && r.fd === jiaFill.fd ? zhuFor(jia, 'jiaqu') : undefined);
  // fix16 E-26：最近能办的几段都没有好日子时（会员才取得到），找选日子婚嫁里从这个月起最近的一天次吉以上
  const allZero = !!res && typeof res === 'object' && res.plan.soon.length > 0 && res.plan.soon.every((_, i) => zero.includes(res.plan.soonSpan?.[i]?.join('~') ?? '-'));
  useEffect(() => {
    if (!allZero || free || !ran || !res || typeof res !== 'object') return;
    let on = true;
    const cz = czOf(ran);
    fetchYear(nowParts().date.slice(0, 7), 'jiaqu', hunCouple(res, ran, !!jia.engaged && !!cz), cz).then(
      (y) => {
        const d = y.days.filter((x) => x.date >= nowParts().date && isGood(x) && tierOf(x) !== '平' && !noHourDay(x)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        if (on) setNearGood(d ? { date: d.date, tier: tierOf(d) } : null);
      },
      () => { if (on) setNearGood(false); },
    );
    return () => void (on = false);
  }, [allZero, res]); // eslint-disable-line react-hooks/exhaustive-deps
  // 收起的细节打印时也要印出来（第五轮 I-22）
  useEffect(() => {
    const on = () => document.querySelectorAll<HTMLDetailsElement>('details.dj-print-open').forEach((d) => (d.open = true));
    window.addEventListener('beforeprint', on);
    return () => window.removeEventListener('beforeprint', on);
  }, []);
  return (
    <div className="dj-tool">
      <div className="no-print"><Form title="双方生辰" lead="两人的出生日期都要填；出生时刻不清楚可以留空。" onRun={run} busy={busy} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} note="生日只在这台设备上计算；查婚期的好日子时，把两人的生肖发给服务器，点了「用我家的生日」的，另带你家两人的出生年干支和房子朝向。只知道一方生肖的，可以到「选日子 › 婚嫁」先挑日子。">
        {/* 第五轮 I-38：存了几套「我家」时可以切（替女儿合婚） */}
        <SetPick />
        {/* 2026-12-16：哪一套填了生日就一直留这一行，切到没填的那套时按钮变灰，下面不跳 */}
        {store.sets.some((x) => x.birth || x.nvBirth) && <p className="dj-share pro-wide"><button type="button" style={WIDE} disabled={!hasJia} onClick={() => set(jiaFill)}>{hasJia ? '用我家的生日' : '这一套没有填生日'}</button></p>}
        <Bad at={at('md')}><BirthInput label="男方出生日期" value={form.md} onChange={(v) => set({ md: v })} /></Bad>
        <label>男方出生时刻（可空）<input type="time" value={form.mt} onChange={(e) => set({ mt: e.target.value })} /></label>
        <BadTime t={form.mt} />
        <BirthPlace who="男方" date={form.md} time={form.mt} tz={form.mz} onTz={(v) => set({ mz: v })} />
        <Bad at={at('fd')}><BirthInput label="女方出生日期" value={form.fd} onChange={(v) => set({ fd: v })} /></Bad>
        <label>女方出生时刻（可空）<input type="time" value={form.ft} onChange={(e) => set({ ft: e.target.value })} /></label>
        <BadTime t={form.ft} />
        <BirthPlace who="女方" date={form.fd} time={form.ft} tz={form.fz} onTz={(v) => set({ fz: v })} />
        {/* 与选日子同一说法（第四轮 I-32）：长辈已不在，对公婆、对女方父母不利的月份不再降一等 */}
        <details className="alm-elders pro-wide" open={eldersOpen}>
          <summary>家里长辈的情况（选填）</summary>
          <p className="alm-src">{tidy('长辈已不在的，古书说对公婆、对女方父母不利的月份就不再降一等。')}</p>
          <label><input type="checkbox" checked={form.noWengGu} onChange={(e) => set({ noWengGu: e.target.checked })} />男方父母（公婆）已不在</label>
          <label><input type="checkbox" checked={form.noFumu} onChange={(e) => set({ noFumu: e.target.checked })} />女方父母已不在</label>
        </details>
        <label className="pro-wide"><input type="checkbox" checked={!!form.wed} onChange={(e) => set({ wed: e.target.checked })} />两人已经结婚了</label>



      </Form></div>
      <Live say={res && typeof res === 'object' ? '合婚结果已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
      {res === 'net' ? (
        <p className="alm-state is-error" role="alert">合婚用的资料暂时取不到，稍后再试。</p>
      ) : res === 'bad' ? (
        <p className="alm-state is-error" role="alert">这个日期推算不了，请换一个 1901–2099 年间的日期。</p>
      ) : (
        res && ran && (() => {
          // 第六轮 I-23：用「我家」两人的生日合婚的，数选日子里的好日子时也按「我家」算（和点过去的选日子同一口径）
          const cz = czOf(ran);
          const gz = !!jia.engaged && !!cz;
          const checking = !free && (res.plan.soonSpan?.some((span) => counts[span.join('~')] === undefined) || (allZero && nearGood === undefined));
          const soonIdx = res.plan.soon.map((_, i) => i).filter((i) => !zero.includes(res.plan.soonSpan?.[i]?.join('~') ?? ''));
          // 小白通读：大字下面那句只数表格里列出来的几项，「1 项相合」在表里找得到（原来连「生日里的忌讳：没有」也算一项相合）
          const LISTED = ['属相合婚', '纳音合婚', '吕才九宫合婚', '八字对看', '配婚年表'];
          const graded = res.items.filter((i) => LISTED.includes(i.method));
          const n = (v: string) => graded.filter((i) => i.verdict === v).length;
          const good = res.level === '上等' || res.level === '中上';
          const item = (m: string) => res.items.find((i) => i.method === m);
          // 2026-12-16：大字只说结论，语气平和；不合的不说「不合」，说以两人相处为重
          const head = good ? `${res.level === '上等' ? '两人八字相合' : '两人大体相合'}${married ? '' : '，宜婚'}` : '几种合婚法说法不一，以两人相处为重';
          const row = (label: string, m: string, say?: (s: string) => string): [ReactNode, ReactNode] | null => {
            const it = item(m);
            if (!it) return null;
            const short = (say ? say(it.short) : it.short).replace(/，平常$/, '');
            return [label, <>{ROW_SAY[it.verdict]}<small>{short}</small></>];
          };
          const hubuShort = res.hubu.text.replace(/[^。]*少算了一柱[^。]*。/, '');
          const rows = [
            row('生肖', '属相合婚'),
            row('出生年五行', '纳音合婚'),
            row('命宫配对', '吕才九宫合婚', (s) => s.replace(/是下等婚$/, '书里排在下等；书中也说，只要不相妨克，也可以成亲')),
            row('两人生日', '八字对看'),
            row('配婚年表', '配婚年表'),
            item('生日里的婚姻忌讳')?.verdict === '凶' ? ['生日里的忌讳', <>要留意<small>{item('生日里的婚姻忌讳')!.short}</small></>] as [ReactNode, ReactNode] : null,
            ['五行互补', <>{res.hubu.ok === false ? '没有完全补上' : res.hubu.ok ? '能互补' : '都不缺'}<small>{hubuShort}</small></>] as [ReactNode, ReactNode],
          ].filter((x): x is [ReactNode, ReactNode] => !!x);
          const notes = [
            // fix16 E-21：两人生日一样多半是填错了，先问一句，照常算
            ran.md === ran.fd && `男方、女方填的出生日期一样（${ran.md}），请看看是不是填错了；确实同一天生的，结果照常。`,
            // 第七轮 C6：立春当天出生的提醒，和「我家」同一句
            ...([['男方', ran.md, ran.mt], ['女方', ran.fd, ran.ft]] as const).map(([w, d, t]) => isLichunDay(d) && !t && LICHUN_NOTE(w)),
            (ran.mt >= '23:00' || ran.ft >= '23:00') && '23 点以后出生的（夜里的子时），日子按当天、时辰按子时看；也有老先生算作第二天。',
          ].filter(Boolean) as string[];
          // 婚期一段：一行一个月份段，左边标签，右边起止日和选日子里有几天好日子
          const spanRow = (tone: Tone, tag: string, x: string, span?: [string, string], at?: string, onCount?: (n: number | null) => void, k?: number) => {
            const [main, rest = ''] = x.split(/（(.*)）$/);
            const sub = rest.replace(/^节气[^，]+月，.月；?/, '').replace('这一年降一等，原本上吉、次吉的日子仍可办', '这一年老书说稍差，挑上吉、次吉的日子仍可办');
            return {
              tone, tag,
              main: <>{main.split('至').map((d, i) => <Fragment key={i}>{i ? '至' : ''}<span className="alm-nw">{d}</span></Fragment>)}</>,
              sub: <>{sub}{span && <JiaquCount key={k} span={span} couple={hunCouple(res, ran, gz)} zhu={cz} onCount={onCount} lead={!!sub} />}{at && <> <a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${at}${hunQuery(res, ran)}`}>看这个月的日子</a></>}</>,
            };
          };
          const p = res.plan;
          const soonRows = soonIdx.map((i) => spanRow(p.soon[i].includes('降一等') ? 'ping' : 'ji', '最近', p.soon[i], p.soonSpan?.[i], p.soonAt?.[i], (c) => setCounts((o) => ({ ...o, [p.soonSpan![i].join('~')]: c })), attempt));
          const bestRows = p.best.map((x, i) => spanRow('ji', '最合', x, p.bestSpan?.[i], p.bestAt[i]));
          const okRows = p.ok.map((x, i) => spanRow('ping', '也可以', x, p.okSpan?.[i], p.okAt?.[i]));
          const nearRow = !checking && p.soon.length > 0 && !soonIdx.length && nearGood ? [{
            tone: 'ji' as Tone, tag: '好日子',
            main: <a className="dj-inline" href={`#/pick?e=jiaqu&m=${nearGood.date.slice(0, 7)}&d=${nearGood.date}${hunQuery(res, ran)}`}>{cnDate(nearGood.date)}</a>,
            sub: `${nearGood.tier}；最近几段宜婚的月份里没有上吉、次吉的日子，这是「选日子 › 婚嫁」里最近的一天`,
          }] : [];
          const shown = [...nearRow, ...soonRows, ...bestRows.slice(0, 2), ...okRows.slice(0, 2)];
          const moreSpans = [...bestRows.slice(2), ...okRows.slice(2)];
          const planHead = checking ? '正在核对选日子里的好日子…' : free || failed ? '按女方生肖推的月份，具体吉日请到「选日子」看' : '';
          const plan = (
            <section>
              <h3 className="dj-h">{married ? '按老法推的婚期' : '宜婚的月份'}</h3>
              {planHead && <p className="dj-lead" role="status">{planHead}</p>}
              {/* 核对完再露出表格：核对中先显示的月份，查出没有好日子会被拿掉，页面就跳一下（行里的计数要挂着才会去查，所以只藏不拆） */}
              {shown.length ? <div hidden={checking}><TagTable caption="宜婚的月份" rows={shown} /></div> : !checking && <p className="dj-lead">{tidy('最近几段宜婚的月份里，「选日子」都没有上吉、次吉的日子；请到「选日子 › 婚嫁」看全年的日子。')}</p>}
              {failed && <p className="dj-lead" role="alert">婚期未能核对，分享时不列婚期。<button type="button" onClick={() => { setNearGood(undefined); setCounts({}); setAttempt((k) => k + 1); setShared(''); }}>重新核对</button></p>}
            </section>
          );
          const whole = HEHUN_WHOLE.replace('单凭这一项', '单凭哪一项都');
          return (
          <>
            <Spend input={ran} />
            <div className="dj-print-head">
              <h1>八字合婚</h1>
              <p>男方 {ran.md}{ran.mt ? ` ${ran.mt}` : ''} · 女方 {ran.fd}{ran.ft ? ` ${ran.ft}` : ''} · 问卦•黄历</p>
            </div>
            <Answer
              tone={good ? 'ji' : 'ping'}
              head={head}
              say={tidy(`男方属${animal(res.male.year)}，女方属${animal(res.female.year)}。几种老合婚法里，${[n('吉') && `${n('吉')} 项相合`, n('中') && `${n('中')} 项平常`, n('凶') && `${n('凶')} 项要留意`].filter(Boolean).join('、')}。${good ? '' : '老书也说单凭哪一项都不能下结论，两人相处融洽最要紧。'}`)}
              rows={rows}
            />
            {notes.map((x) => <p key={x} className="dj-scope">{tidy(x)}</p>)}
            <Todo
              items={[
                ...(married ? [] : [<>{tidy('先看下面宜婚的月份，再到')}<a className="dj-inline" href={`#/pick?e=jiaqu${p.soonAt?.[soonIdx[0]] ? `&m=${p.soonAt[soonIdx[0]]}` : p.bestAt[0] ? `&m=${p.bestAt[0]}` : ''}${hunQuery(res, ran)}`}>选日子 › 婚嫁</a>{tidy('挑具体哪一天。')}</>]),
                ...(incompleteBirth(res) ? [tidy(incompleteBirth(res))] : []),
                tidy('想看得更细，请懂行的先生看两人完整的八字，看各自最需要哪种五行。'),
              ]}
            />
            {!married && plan}
            {checking && <p className="dj-lead" role="status">正在核对婚期，核对后可分享或打印。</p>}
            <div className="dj-share no-print">
              <button type="button" disabled={checking} onClick={() => shareCard({ tool: '八字合婚', big: `男方属${animal(res.male.year)} · 女方属${animal(res.female.year)}`, sub: '老辈合婚方法', /* 第七轮 k1（fix14 K9）：分享图也不写等级字眼 */ lines: shareLines(res), file: '八字合婚', qr: { url: `${location.origin}${location.pathname}#/tuisuan/hehun`, caption: '扫码自己合一合' } })}>分享图片</button>
              <button type="button" disabled={checking} onClick={() => shareHehun(res)}>复制文字</button>
              <button type="button" disabled={checking} onClick={() => window.print()}>保存为 PDF / 打印</button>
              {shared && <span role="status">{shared}</span>}
            </div>
            <More title="各种合婚法怎么说">
              <p>{tidy(whole)}</p>
              {res.items.filter((i) => i.verdict !== '参考').map((it) => {
                const jie = it.jie?.replace(HEHUN_WHOLE, '');
                return (
                  <div key={it.method} className="dj-plan-item">
                    <h4 className="dj-h4">{it.method}：{itemSay(it)}</h4>
                    <p>{it.text}</p>
                    {jie && <p>{tidy(jie)}</p>}
                    {it.more && <p>{it.more}</p>}
                    <p className="dj-by">{tidy(`这是什么方法：${it.about}`)}</p>
                    <small className="dj-src">出处：{it.src}</small>
                  </div>
                );
              })}
            </More>
            <More title="两人五行各有几个">
              <p>{tidy(`每个字各算一次：填了时刻的合计 8 个字，没填的合计 6 个字。一方没有、另一方有的五行，旧书叫「互补」。`)}</p>
              <p className="qm-wx is-who"><b>男方</b>{WX5.map((x) => <span key={x} className={res.hubu.male[x] ? '' : 'is-que'}>{x} {res.hubu.male[x]}</span>)}</p>
              <p className="qm-wx is-who"><b>女方</b>{WX5.map((x) => <span key={x} className={res.hubu.female[x] ? '' : 'is-que'}>{x} {res.hubu.female[x]}</span>)}</p>
              <p>{res.hubu.text}</p>
            </More>
            <More title={married ? '按老法推的婚期（已经结婚的看看就好）' : '更多月份，和每年要避开的'}>
              {married && plan}
              {moreSpans.length > 0 && <TagTable caption="更多宜婚的月份" rows={moreSpans} />}
              {p.down.length > 0 && <><h4 className="dj-h4">整年降一等的年份</h4><ul className="dj-list">{p.down.map((x) => <li key={x}>{x}</li>)}</ul></>}
              {p.avoidMonths && <><h4 className="dj-h4">每年降一等的月份</h4><p>{p.avoidMonths}（古书说对{[!ran.noWengGu && '公婆', !ran.noFumu && '女方父母', '丈夫或新娘自己'].filter(Boolean).join('、')}不利；按节气算，立春起是正月）</p></>}
              <p>{tidy(`月份按女方生肖的大利月挑，「最合」「也可以」只取不降一等的年份；年份按立春分，立春前的日子还算上一年。降一等的年份、月份，原本上吉、次吉的日子仍可办，原本「平」的就成了「凶」。月里不一定天天都好，具体哪一天以「选日子 › 婚嫁」为准。`)}</p>
              {res.items.filter((i) => i.verdict === '参考').map((it) => (
                <div key={it.method} className="dj-plan-item">
                  <h4 className="dj-h4">{it.method}</h4>
                  <p>{it.text}</p>
                  <small className="dj-src">出处：{it.src}</small>
                </div>
              ))}
            </More>
            <Basis>{tidy('出处：《八字合婚》《剋择讲义》《臞仙肘后神枢》《鳌头通书》。老辈的合婚方法，仅作文化参考。')}</Basis>
            <p className="dj-related no-print">
              <a href="#/dianji/book?b=B080">读《八字合婚》</a>
              {!married && <a href="#/pick?e=jiaqu">挑结婚的日子（选日子 › 婚嫁）</a>}
            </p>
          </>
          );
        })()
      )}
      </div>
    </div>
  );
}
