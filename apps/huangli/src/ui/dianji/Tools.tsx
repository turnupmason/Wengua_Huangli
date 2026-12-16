/**
 * 「典籍」工具：八字合婚、解梦、古书论日、古书论年、房子坐向配日子（与选日子同一套，取服务器结果）、起名（domain/qiming.ts）。六壬起课、奇门起局已移出黄历（创始人 2026-12-07：留到以后的软件），算法仍在 src/domain/liuren.ts、qimen.ts。算法在 src/domain/（hehun.ts、dream.ts、bookDay.ts、diaogong.ts），这里只管输入与显示。
 * 输入后点「测算」才出结果，改了输入不会马上变（创始人 2026-12-06）；结果一步一步用白话讲清楚，不照搬古籍原文。
 * 单独成块按需加载（含 lunar-javascript）。
 */
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DAILY_TOOLS, RETRY_TOOLS, markToolTried, toolRetry, toolSaved, toolTried } from '../../domain/dianji';
import { openAccount } from '../AccountSheet';
import { tidy } from '../tidy';
import { ZHI } from '../../domain/ganzhi';
import { LOOK, hehun, type HehunResult, type HehunTables } from '../../domain/hehun';
import { fetchDianjiData, fetchDreams } from '../../services/knowledge';
import { LOOSE, ZG_HEAVY, ZG_JIAO, ZHOUGONG_BAIHUA, ZHOUGONG_DATA, approxOf, zgRead, dreamSummary, isTaiDream, matchDream, matchZhougong, notChinese, readable, zgPlain, type DreamSymbol, type ZhougongEntry } from '../../domain/dream';
import { shareCard, copyWords } from './toolShare';
import { jiaojieOf } from '../../domain/jiaojie';
import { BOOK_DAY_TABLES, BOOK_YEAR_TABLES, bookDay, bookYear, yearGanzhi, type BookEntry, type BookTables } from '../../domain/bookDay';
import { MAX_DAY, MIN_DAY, SHAN_RING, compareZonghe, coupleKey, zhuKey, isGood, menXiang, noHourDay, tierOf, zhuPlain, type Couple, type AlmanacBasisAnswer, type AlmanacEventAnswer, type AlmanacJudgedData, type EventId, type Zhu } from '../../domain/almanacShared';
import { expecting, newHomeOf, normTime, toBeijing, jiaNames, leadBirth, pickSet, useJia, useJiaStore, usePlace, wifeLead, zhuFor, LICHUN_NOTE, isLichunDay, type Jia } from '../../services/jia';
import { taishenWarn } from '../../domain/taishen';
import { AlmanacLocked, fetchBasis, fetchEvent, fetchYear, fetchZuoxiangTrial } from '../../services/api';
import { plainXz, tierTrace, xzOwners } from '../../domain/plain';
import { bannedHours, bestHours, hourLabel, hourWindow, jieTag, orderHours, windowText } from '../../domain/hourSay';
import { hoursLine } from '../../domain/share';
import { eventLabel, levelText, verdictOf } from '../common';
import { SANCAI_RANK, WX5, baziCount, famousOf, buHow, buSay, buWx, goodCombos, gradeOf, nameVerdict, norm81, parsePinyin, peizi, relWord, sancaiOf, shapeWx, shengxiaoParts, hkSpell, twPassport, zhuyin, shu81, soundWx, strokesOf, toJian, unpackQiming, wuge, wugeB094, wxOfNum, yinyunHints, yongziHints, ziLib, type NannvData, type Peizi, type PoolZi, type SancaiTables, type Shu81, type YinyunData, type ZiLib } from '../../domain/qiming';
import { Solar } from 'lunar-javascript';
import { localRegion } from '../../domain/products';
import { BirthInput, BirthPlace, ZhDate, useWhereSwitchNote } from '../JiaCard';
import { zuoqi, zuoqiCalendar, type ZuoqiDay } from '../../domain/zuoqi';
import { menshui, menMain, jianOptions, xiangOf, type Menshui } from '../../domain/menshui';
import { Answer, Basis, GONG8, More, PlanGrid, Todo } from './answer';
import { nowParts, okTime, BadTime, split, ZHI_HOUR, ANIMALS, type Trial, TrialCtx, Spend, useSaved, useDraft, useReplay, Form, useReveal, Live, useBad, Bad, RANGE_SAY, ALMANAC_SAY, Explain, Hint, CHAO_HINT, JIAN_HINT } from './toolKit';
export { okTime, BadTime } from './toolKit';
import XiaoliurenTool from './tools/XiaoliurenTool';
import ZhanyanTool from './tools/ZhanyanTool';
import ShendanTool from './tools/ShendanTool';
import ChuxingTool from './tools/ChuxingTool';
import YingqinTool from './tools/YingqinTool';
import WenchangTool from './tools/WenchangTool';
import SuyaoTool from './tools/SuyaoTool';
import GuanshaTool from './tools/GuanshaTool';
import AnzaoTool from './tools/AnzaoTool';
import XiufangTool from './tools/XiufangTool';
import DonggongTool from './tools/DonggongTool';
import BenmingTool from './tools/BenmingTool';
import './toolResults.css';
import { FoldEnd, backTo } from './FoldEnd';
import { DAY_MORE_TABLES, dayMore } from '../../domain/dayMore';
import { YEAR_MORE_TABLES, chunNiu, yearMore, yearSpans } from '../../domain/yearMore';

// ================= 合婚 =================
const TABLES = ['sources/data/B080-hehun.json', 'sources/data/B080-peihun.json', 'sources/data/B050-60nv.json', 'sources/data/B013-v3-jiaqu.json'];
let tablesP: Promise<HehunTables> | null = null;
const loadTables = () => {
  tablesP ??= Promise.all(TABLES.map((p) => fetchDianjiData(p))).then(([a, b, c, d]) => ({ hehun: JSON.parse(a.text), peihun: JSON.parse(b.text), nv60: JSON.parse(c.text), aotou: JSON.parse(d.text)['三元合婚'] }));
  tablesP.catch(() => (tablesP = null));
  return tablesP;
};

/** 1901–2099 年之间（lunar-javascript 与各表都只到这个范围）。 */
const inRange = (d: string) => d >= '1901-01-01' && d <= '2099-12-31';

/** 合婚逐项结论的叫法：书里「中」的一项（不好不坏）叫半吉（第三轮 I-02）。 */
// 第六轮 I-17：凶的一项写「留意」、灰色，不让两个红「凶」比总评还显眼（女友妈妈第一眼只看到凶）
const V_SAY: Record<HehunResult['items'][number]['verdict'], string> = { 吉: '吉', 中: '半吉', 凶: '留意', 参考: '参考' };

/** 几项吉、几项半吉、几项凶的小条图（第三轮 I-02：书里逐项论吉凶，没有总分，不给百分比）。 */
function HehunBar({ items }: { items: HehunResult['items'] }) {
  const n = (v: string) => items.filter((i) => i.verdict === v).length;
  const parts = (['吉', '中', '凶'] as const).map((v) => [v, n(v)] as const).filter(([, k]) => k > 0);
  const say = parts.map(([v, k]) => `${k} 项${V_SAY[v]}`).join('、');
  return (
    <div className="dj-bar" role="img" aria-label={say}>
      <div aria-hidden="true">{parts.map(([v, k]) => <i key={v} className={`v-${v}`} style={{ flexGrow: k }} />)}</div>
      <p aria-hidden="true">{parts.map(([v, k]) => <span key={v} className={`v-${v}`}><em>{V_SAY[v]}</em>{k} 项</span>)}</p>
    </div>
  );
}

/** 合婚的两人当新人：生肖、长辈已不在（与选日子婚嫁同一组参数）。 */
// 第十轮 I-23：用「我家」准备结婚那两人的生日合婚时带上两人的生年（选日子打开同一对生肖时也带，六十女、贵人按生年算），天数才对得上
const hunCouple = (r: HehunResult, o: { noWengGu: boolean; noFumu: boolean }, withGz = false): Couple => ({ bride: r.female.year[1], groom: r.male.year[1], ...(withGz ? { brideGz: r.female.year, groomGz: r.male.year } : {}), ...(o.noWengGu ? { noWengGu: true } : {}), ...(o.noFumu ? { noFumu: true } : {}) });
const hunQuery = (r: HehunResult, o: { noWengGu: boolean; noFumu: boolean }) => `&b=${encodeURIComponent(r.female.year[1])}&g=${encodeURIComponent(r.male.year[1])}${o.noWengGu ? '&wg=1' : ''}${o.noFumu ? '&fm=1' : ''}`;
/** 这一段在选日子婚嫁里有几天能办（第五轮 I-09：合婚说最理想的月份，选日子里却 0 天）；取不到（没开会员、断网）就不写。 */
// 第六轮 M-02、I-12：免费试用时不去取（会员接口，免费照发只会一片 403）；I-23：用「我家」生日合婚时带上「我家」，和点过去的选日子同一口径
/** 按区间回报核对结果；未返回和查不到都不能算成有好日子。 */
function JiaquCount({ span: [from, to], couple, zhu, onCount }: { span: [string, string]; couple: Couple; zhu?: Zhu; onCount?: (good: number | null) => void }) {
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
  return <span className="dj-hun-count">（选日子里这段{n[0] ? `好日子 ${n[0]} 天` : '没有次吉以上的好日子'}{n[1] ? `，另 ${n[1]} 天「平」可考虑` : ''}）</span>;
}

/** 选日子婚嫁里最近的一天次吉以上（fix16 E-26）。 */
export interface HunNear { date: string; tier: string }
const cnDate = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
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
  return `${who}没有出生时刻，只按年、月、日六个字看。补上时辰后，五行和互补的说法可能会变。`;
}

function HehunTool() {
  const [jia] = useJia();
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
      <div className="no-print"><Form title="双方生辰" lead="两人的出生日期都要填。时刻不清楚可以留空，这一方只按年、月、日六个字看。" onRun={run} busy={busy} stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)} note="生日只在这台设备上计算；查婚期的好日子时，把两人的生肖发给服务器，点了「用我家的生日」的，另带你家两人的出生年干支和房子朝向。只知道一方生肖、想先挑婚期的，到「选日子 › 婚嫁」只选这一方。">
        {/* 第五轮 I-38：存了几套「我家」时可以切（替女儿合婚） */}
        <SetPick />
        {hasJia && <p className="dj-share pro-wide"><button type="button" onClick={() => set(jiaFill)}>用我家的生日</button></p>}
        <Bad at={at('md')}><BirthInput label="男方出生日期" value={form.md} onChange={(v) => set({ md: v })} /></Bad>
        <label>男方出生时刻（可空）<input type="time" value={form.mt} onChange={(e) => set({ mt: e.target.value })} /></label>
        <BadTime t={form.mt} />
        <BirthPlace who="男方" date={form.md} time={form.mt} tz={form.mz} onTz={(v) => set({ mz: v })} />
        <Bad at={at('fd')}><BirthInput label="女方出生日期" value={form.fd} onChange={(v) => set({ fd: v })} /></Bad>
        <label>女方出生时刻（可空）<input type="time" value={form.ft} onChange={(e) => set({ ft: e.target.value })} /></label>
        <BadTime t={form.ft} />
        <BirthPlace who="女方" date={form.fd} time={form.ft} tz={form.fz} onTz={(v) => set({ fz: v })} />
        {/* 与选日子同一说法（第四轮 I-32）：长辈已不在，对公婆、对女方父母不利的月份不再降一等 */}
        <details className="alm-elders pro-wide" open={form.noWengGu || form.noFumu}>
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
          return (
          <>
            <Spend input={ran} />
            <div className="dj-print-head">
              <h1>八字合婚</h1>
              <p>男方 {ran.md}{ran.mt ? ` ${ran.mt}` : ''} · 女方 {ran.fd}{ran.ft ? ` ${ran.ft}` : ''} · 问卦•黄历</p>
            </div>
            <section className="pro-card">
              <h3>
                总的来看
                <small>男方生于「{res.male.year}」年（属{animal(res.male.year)}） · 女方生于「{res.female.year}」年（属{animal(res.female.year)}）</small>
              </h3>
              {/* fix16 E-21：两人生日一样多半是填错了，先问一句，照常算 */}
              {ran.md === ran.fd && <p className="alm-state">男方、女方填的出生日期一样（{ran.md}），请看看是不是填错了；确实同一天生的，下面照常算。</p>}
              {/* 第七轮 C6：立春当天出生的提醒，和「我家」同一句；2026-12-16 从表单挪到结果上面（表单里一填就冒出来，下面整块跳） */}
              {([['男方', ran.md, ran.mt], ['女方', ran.fd, ran.ft]] as const).map(([w, d, t]) => isLichunDay(d) && !t && <p key={w} className="dj-scope">{LICHUN_NOTE(w)}</p>)}
              {(ran.mt >= '23:00' || ran.ft >= '23:00') && <p className="dj-scope">23 点以后出生的（夜里的子时），各家算法不同：有的算作第二天，有的仍算当天。这里日柱按当天、时辰按子时算。</p>}
              {incompleteBirth(res) && <p className="dj-scope">{incompleteBirth(res)}</p>}
              <p className="dj-lead">{res.summary}</p>
              <p className="dj-lead">这些都是老辈的合婚方法，只作参考；已经结婚或决定要结婚的，看看就好，不必因此改主意。</p>
              <h4 className="dj-h4">两人五行能不能互补</h4>
              <p className="dj-lead">每个字各算一次。填了时刻的合计 8 个字，没填的合计 6 个字。旧书把一方没出现、另一方却有的五行叫作「互补」。</p>
              <p className="qm-wx is-who"><b>男方</b>{WX5.map((x) => <span key={x} className={res.hubu.male[x] ? '' : 'is-que'}>{x} {res.hubu.male[x]}</span>)}</p>
              <p className="qm-wx is-who"><b>女方</b>{WX5.map((x) => <span key={x} className={res.hubu.female[x] ? '' : 'is-que'}>{x} {res.hubu.female[x]}</span>)}</p>
              <p className="dj-lead">{res.hubu.text}书中说，更细的看法是各自最需要哪一种五行（叫「用神」），要请懂行的师傅看完整八字。</p>
              <h4 className="dj-h4">各种老方法的结果（好的在前，要留意的在后）</h4>
              {/* 第六轮 I-06：等级只数两人合看的几项，个人提示不算，免得两次看到的等级不同不知为什么 */}
              <p className="dj-lead">孤辰寡宿、阴差阳错只看一个人自己的生日，另作个人提示，不算在下面的条数里。</p>
              {/* 孤辰寡宿只看一方生日，不算进两人的条数（D-0021 第 30 条，第四轮 I-33） */}
              <HehunBar items={res.items.filter((i) => !i.personal)} />
              <ul className="dj-tally">
                {res.items.filter((i) => i.verdict !== '参考' && !i.personal).map((i) => (
                  <li key={i.method} className={`v-${i.verdict}`}>
                    <em>{V_SAY[i.verdict]}</em>
                    <span><b>{i.method}</b><small>{LOOK[i.method]}</small>{i.short}</span>
                  </li>
                ))}
              </ul>
              {checking && <p className="dj-lead" role="status">正在核对婚期，核对后可分享或打印。</p>}
              {failed && <p className="dj-lead" role="alert">婚期未能核对，分享时不列婚期。<button type="button" onClick={() => { setNearGood(undefined); setCounts({}); setAttempt((n) => n + 1); setShared(''); }}>重新核对</button></p>}
              <div className="dj-share no-print">
                <button type="button" disabled={checking} onClick={() => shareCard({ tool: '八字合婚', big: `男方属${animal(res.male.year)} · 女方属${animal(res.female.year)}`, sub: '老辈合婚方法', /* 第七轮 k1（fix14 K9）：分享图也不写等级字眼 */ lines: shareLines(res), file: '八字合婚', qr: { url: `${location.origin}${location.pathname}#/tuisuan/hehun`, caption: '扫码自己合一合' } })}>分享图片</button>
                <button type="button" disabled={checking} onClick={() => shareHehun(res)}>复制文字</button>
                <button type="button" disabled={checking} onClick={() => window.print()}>保存为 PDF / 打印</button>
                {shared && <span role="status">{shared}</span>}
              </div>
            </section>
            {/* 第五轮 I-22：逐项细节默认收起，页面短一些；打印时全部展开 */}
            <details className="dj-fold dj-print-open">
              <summary>每种老方法的细节（{res.items.filter((i) => i.verdict !== '参考').length} 项）</summary>
            {res.items.filter((i) => i.verdict !== '参考').map((it) => (
              <section key={it.method} className={`pro-card dj-hehun-item v-${it.personal ? '参考' : it.verdict}`}>
                <h3>
                  {it.method}
                  <em>{it.personal ? '个人提示' : V_SAY[it.verdict]}</em>
                </h3>
                {/* 第五轮 I-36：凶的一项先写书里的另一种说法，再写原来的说法 */}
                {it.jie && it.verdict === '凶' && <p className="dj-lead"><b>书里另有说法</b>：{it.jie}</p>}
                <p className="dj-res">{it.text}</p>
                {it.jie && it.verdict !== '凶' && <p className="dj-lead"><b>书里另有说法</b>：{it.jie}</p>}
                {it.more && <details className="dj-about"><summary>{it.more.includes('鳌头') ? '两本书的说法对照' : '细节'}</summary>{it.more}</details>}
                <details className="dj-about"><summary>这是什么方法</summary>{it.about}</details>
                <small className="dj-src">出处：{it.src}</small>
              </section>
            ))}
            <FoldEnd label="收起细节" />
            </details>
            {/* 第五轮 I-36：已婚的，婚期这段收起来，只作参考 */}
            <details className="pro-card dj-plan dj-fold dj-print-open" open={!married}>
              <summary>{married ? '传统婚期推算（仅供参考）' : '什么时候结婚好'}</summary>
              <p className="dj-lead">{married ? '你们已经结婚，这一段只作参考。' : `「${HUN_BEST}」「也可以」只从不降等的年份里挑；年份按立春分，立春前的日子还算上一年。`}</p>
              <ul className="dj-cards">
                {/* 最好的排到几年后时，先给最近能办的（第四轮 I-08）；第五轮 I-09：也能点去看那个月的日子 */}
                {/* 第五轮 I-09：直接写那段在选日子里能办几天；链接带上两人的生肖，和选日子对得上 */}
                {/* 第十轮（回归新发现）：选日子里一天次吉以上都没有的那段不当「最近能办的」 */}
                {res.plan.soon.length > 0 && <li><b>{checking ? '正在核对的月份' : free || failed ? '按书推算的月份（未核对具体吉日）' : '最近能办的'}</b>{!checking && !soonIdx.length && <p>按书（女方生肖的大利月）能办的最近几段，选日子里都没有次吉以上的好日子；{nearGood ? <>不在这几段里的，选日子 › 婚嫁里最近的好日子是 <a className="dj-inline" href={`#/pick?e=jiaqu&m=${nearGood.date.slice(0, 7)}&d=${nearGood.date}${hunQuery(res, ran)}`}>{cnDate(nearGood.date)}</a>，{nearGood.tier}。</> : `看下面「也可以」或「${HUN_BEST}」。`}</p>}{res.plan.soon.map((x, i) => soonIdx.includes(i) && <p key={x}>{x}{res.plan.soonSpan?.[i] && <JiaquCount span={res.plan.soonSpan[i]} couple={hunCouple(res, ran, gz)} zhu={cz} key={attempt} onCount={(n) => setCounts((c) => ({ ...c, [res.plan.soonSpan![i].join('~')]: n }))} />} {res.plan.soonAt?.[i] && <a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${res.plan.soonAt[i]}${hunQuery(res, ran)}`}>看这个月的日子</a>}</p>)}</li>}
                {/* 第六轮 I-16：先给最近能办的；按书最理想排到几年后、中间每年都「降一等」时，收起来，点开再看 */}
                {(() => {
                  const bestLi = res.plan.best.map((x, i) => <p key={x}>{x}{res.plan.bestSpan?.[i] && <JiaquCount span={res.plan.bestSpan[i]} couple={hunCouple(res, ran, gz)} zhu={cz} />} <a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${res.plan.bestAt[i]}${hunQuery(res, ran)}`}>看这个月的日子</a></p>);
                  const downLi = res.plan.down.map((x) => <p key={x}>{x}</p>);
                  // 最近能办的都不降等时，最理想也不远，照常列出
                  if (!res.plan.soon.some((x) => x.includes('降一等'))) return <><li className="is-ji"><b>{HUN_BEST}</b>{bestLi}</li>{downLi.length > 0 && <li><b>整年降一等的年份</b>{downLi}</li>}</>;
                  return (
                    <li className="is-ji">
                      <details className="dj-print-open">
                        <summary><b>{HUN_BEST}</b>{res.plan.bestAt[0] ? `（不降等的年份最早在 ${res.plan.bestAt[0].slice(0, 4)} 年；上面最近能办的照样能办；点开看）` : '（点开看）'}</summary>
                        {bestLi}
                        {downLi.length > 0 && <><b>整年降一等的年份</b>{downLi}</>}
                      </details>
                    </li>
                  );
                })()}
                {/* 第六轮 I-22：「也可以」也写选日子里这段有几天、能点过去 */}
                {res.plan.ok.length > 0 && <li><b>也可以</b>{res.plan.ok.map((x, i) => <p key={x}>{x}{res.plan.okSpan?.[i] && <JiaquCount span={res.plan.okSpan[i]} couple={hunCouple(res, ran, gz)} zhu={cz} />} {res.plan.okAt?.[i] && <a className="dj-inline no-print" href={`#/pick?e=jiaqu&m=${res.plan.okAt[i]}${hunQuery(res, ran)}`}>看这个月的日子</a>}</p>)}</li>}
                {res.plan.avoidMonths && <li className="is-xiong"><b>每年降一等的月份</b><p>{res.plan.avoidMonths}（古书说对{[!ran.noWengGu && '公婆', !ran.noFumu && '女方父母', '丈夫或新娘自己'].filter(Boolean).join('、')}不利；按节气算，立春起是正月）</p></li>}
              </ul>
              {/* 第四轮 I-24：合婚只按女方生年挑月份，月里不一定有好日子 */}
              <p className="dj-lead">这些月份只按两人的生年挑，月里不一定天天都好。逢降一等的年份、月份，原本上吉、次吉的仍可办，原本「平」的就成了「凶」。具体哪一天能办，以「选日子 › 婚嫁」为准。</p>
              {res.items.filter((i) => i.verdict === '参考').map((it) => (
                <div key={it.method} className="dj-plan-item">
                  <b>{it.method}</b>
                  <p className="dj-res">{it.text}</p>
                  <small className="dj-src">出处：{it.src}</small>
                </div>
              ))}
            </details>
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

// ================= 解梦 =================
/** 《解梦大全》一条拆成页面显示的部分与折起的部分（第五轮 I-12、I-16）；复制文字用同一份（第十轮 I-28）。 */
const westParts = (d: DreamSymbol) => {
  const parts = readable(d.text).split(/(?<=[；。])/).filter(Boolean);
  const odd = (x: string) => /死亡|衰落|大凶|弗洛伊德|荣格|基督|耶稣|生殖器|性交|阿尼[玛姆]/.test(x);
  const fold = parts.filter(odd);
  return { parts, fold, keep: fold.length < parts.length ? parts.filter((x) => !odd(x)) : parts };
};
export const westKeep = (d: DreamSymbol) => westParts(d).keep.join('').replace(/[；，]$/, '。');
function DreamTool() {
  const [text, setText] = useDraft('jiemeng', useSaved<string>() ?? '');
  const [ran, setRan] = useState<string | null>(null);
  const [all, setAll] = useState<DreamSymbol[] | 'net' | null>(null);
  const [theme, setTheme] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { fail, ok, at } = useBad();
  const [lib, setLib] = useState<ZiLib | null>(null);
  const [zg, setZg] = useState<ZhougongEntry[] | 'net' | null>(null);
  const [baihua, setBaihua] = useState<Record<string, string>>({});
  const [shared, setShared] = useState('');
  const loadDreams = () => {
    setAll(null);
    setZg(null);
    fetchDreams().then(setAll, () => setAll('net'));
    loadBookTables([ZHOUGONG_DATA, ZHOUGONG_BAIHUA]).then(
      (t) => {
        setZg((t['B097-zhougong.json'] as { entries: ZhougongEntry[] }).entries);
        setBaihua((t['B097-zhougong-baihua.json'] as { baihua: Record<string, string> }).baihua);
      },
      () => setZg('net'),
    );
  };
  useEffect(loadDreams, []);
  const list = Array.isArray(all) ? all : [];
  const DREAM_EXAMPLES = ['蛇', '鱼', '牙齿', '下雨', '棺材', '大水'];
  const themes = [...new Set(list.map((d) => d.theme).filter(Boolean))];
  // 繁体描述先转简体再匹配；字库第一次点「解梦」时才取，取不到就按原文匹配
  const q = ran ? (lib ? toJian(lib, ran) : ran) : '';
  const english = !!ran && notChinese(ran);
  const hits = ran && !english ? matchDream(list, q) : [];
  const zgHits = ran && !english && Array.isArray(zg) ? matchZhougong(zg, q) : [];
  const ready = !!ran && !english && Array.isArray(zg) && Array.isArray(all);
  // 第十轮 I-07：只沾到一个字的句子不算「最贴近」，另折起来、不进总评
  const zgClose = zgHits.filter((e) => !LOOSE.has(e));
  const zgLoose = zgHits.filter((e) => LOOSE.has(e));
  // 第十轮 I-28：借来的「情人」条，总评里写用户说的「前任」，不写「情人」
  // 原总评只列吉、凶，有平句时补齐三项。页面、复制、分享图沿用同一句。
  const neutral = zgClose.filter((e) => e.jx === '平').length;
  const summary = ready ? dreamSummary(zgHits, hits.map((d) => approxOf(q).find(([, v]) => v === d.name)?.[0] ?? d.name), q)
    .replace(/(对上 \d+ 句：吉 \d+、凶 \d+)）/, neutral ? `$1、平 ${neutral}）` : '$1）') : '';
  // 编辑梦境或后台预取失败时不抢焦点，提交后才定位到提示或结果。
  const failed = all === 'net' || zg === 'net';
  const box = useReveal(attempt && (ready || english || failed) ? attempt : null);
  // 第五轮 I-12、I-16：吓人的旧说（婚礼「大凶……死亡」）和学派、宗教的说法（弗洛伊德、基督徒）折起来，点开才看
  const card = (d: DreamSymbol) => {
    const { parts, fold, keep } = westParts(d);
    return (
      <li key={d.name}>
        <b>梦见{d.name}</b>
        {d.theme && <small className="dj-by"> {d.theme}</small>}
        <p>{westKeep(d)}</p>
        {keep !== parts && (
          <details className="dj-about">
            <summary>书里另列的说法（旧传说、学派或宗教的看法）</summary>
            {fold.join('').replace(/^书中又说，/, '')}{/死亡|衰落|大凶/.test(fold.join('')) && <small className="dj-by">（书中列的一种旧说，不必当真）</small>}
          </details>
        )}
      </li>
    );
  };
  const tai = !!ran && isTaiDream(q);
  const approx = ran ? approxOf(q) : [];
  const borrowed = new Set(approx.map(([, v]) => v));
  // 第四轮 E-23：分享只放一句总意、一条不吓人的周公原句、一条西方解释，并说明是旧说；凶句、「妻妾」句不进分享
  const SCARY = /死|丧|葬|凶|病|灾|祸|妻|妾|二心|阴间|官司|口舌|失|盗|哭|血/;
  const shareLines = () => {
    // 第五轮 I-45：分享也带页面上的校注
    const zg = zgClose.map((e) => `「${e.ju}」${ZG_JIAO[e.ju] ? `（「${ZG_JIAO[e.ju][0]}」疑为「${ZG_JIAO[e.ju][1]}」）` : ''}${zgPlain(e, baihua)}`).find((x) => !SCARY.test(x));
    // 第十轮 I-28、第五轮 I-16：西方一句取页面上显示的那段（折起来的学派、性象征说法不带；借来的「情人」条不带，只带页面那句白话）
    const w = hits.find((d) => !borrowed.has(d.name));
    const west = w ? `西方解梦：梦见${w.name}，${westKeep(w).replace(/[。；].*$/, '')}` : borrowed.has('情人') ? '西方解梦：梦见旧情人，多半和你最近的感情状态、心里放不下的事有关' : '';
    // 免责只留一句：图片底部、复制文字末尾各自带
    return [summary.replace(/，见下面/, ''), zg, west].filter((x): x is string => !!x);
  };

  const heavy = (e: ZhougongEntry) => e.jx === '凶' && ZG_HEAVY.test(zgRead(e).duan);
  // 第六轮 I-21：校读注（「代」疑为「伐」）不夹在句子里，收进「原句校读」
  const zgLi = (e: ZhougongEntry) => (
    <li key={`${e.line}${e.ju}`}>
      <b>{e.ju}</b> <span className={`alm-tag${e.jx === '吉' ? ' is-yi' : e.jx === '凶' ? ' is-ji' : ''}`} style={e.jx === '平' ? { border: '1px solid var(--rule-2)' } : undefined}>{e.jx}</span>
      <p>{zgPlain(e, baihua)}</p>
      {ZG_JIAO[e.ju] && <details className="dj-about"><summary>原句校读：「{ZG_JIAO[e.ju][0]}」疑为「{ZG_JIAO[e.ju][1]}」{/* fix15 T18（m2）：「蛇蛟人」不点开也看得到是哪个字 */}</summary>原书作「{ZG_JIAO[e.ju][0]}」，疑为「{ZG_JIAO[e.ju][1]}」，白话按「{ZG_JIAO[e.ju][1]}」讲。</details>}
    </li>
  );
  const zgCard = ready && (
    <section className="pro-card">
      <h3>周公解梦（中国传统）<small>{zgClose.length ? `最贴近的 ${zgClose.length} 句；出自《周公解梦》` : '出自《周公解梦》'}</small></h3>
      <p className="dj-lead">旧时民间流传的梦书，一句七个字：前半是梦里的景象，后半是它预示的事。最贴近你这个梦的排在前面，每句标吉、凶、平，附一句白话。书是旧时写给男人看的，说到「妻妾」的，可以当作说伴侣、家人。</p>
      {tai && !zgHits.some((e) => e.ju.includes('妻有孕')) && <p className="dj-lead">《周公解梦》里说到怀孕的只有「妻有孕」一句，说的是丈夫梦见妻子怀孕；自己梦见怀孕、生孩子，旧书没有对应的句子。孕期、备孕时做这类梦很常见，见《解梦大全》的说法。</p>}
      {zgHits.length ? (
        <>
          {zgClose.length ? <ul className="dj-cards">{zgClose.filter((e) => !heavy(e)).map(zgLi)}</ul> : <p className="dj-lead">书里没有贴近你这个梦的句子。</p>}
          {/* 第六轮 I-09：「人死亡」「妻有孕主外私情」这类说得很重的凶句收起来，点开才看，不排在第一眼 */}
          {zgClose.some(heavy) && (
            <details className="dj-about">
              <summary>书里另有 {zgClose.filter(heavy).length} 句说得很重的旧说，点开看</summary>
              <ul className="dj-cards">{zgClose.filter(heavy).map(zgLi)}</ul>
            </details>
          )}
          {zgLoose.length > 0 && (
            <details className="dj-about">
              <summary>只沾到梦里一个字的 {zgLoose.length} 句（说的是别的情景），点开看</summary>
              <ul className="dj-cards">{zgLoose.map(zgLi)}</ul>
            </details>
          )}
        </>
      ) : tai ? null : (
        <p className="dj-lead">书里没有对上的句子。很多常见的梦（比如被人追）和手机、高铁这类今天才有的东西，书里都没有。写出梦里具体见到的东西试试，比如{/* fix16 E-10：刚搜过没对上的不再拿来举例 */}{DREAM_EXAMPLES.filter((w) => !q.includes(w) && !q.includes(w.replace(/^下/, ''))).slice(0, 4).join('、')}。</p>
      )}
    </section>
  );
  const westCard = ready && (
    <section className="pro-card">
      <h3>《解梦大全》（当代西方）<small>共找到 {hits.length} 个象征</small></h3>
      <p className="dj-lead">《解梦大全》是美国人编的当代解梦书，讲梦里东西的象征和做梦人的心理，和《周公解梦》按梦象断吉凶是两套看法。</p>
      {/* 第五轮 I-15：「前任」「复合」借的是同一条，合成一句，并说一句这类梦多半在说什么 */}
      {[...new Set(approx.map(([, v]) => v))].map((v) => <p key={v} className="dj-lead">书里没有{approx.filter(([, x]) => x === v).map(([k]) => `「${k}」`).join('')}这一条，相近的是「{v}」条{v === '情人' ? '：梦见旧情人，多半和你最近的感情状态、心里放不下的事有关' : ''}。</p>)}
      {/* 第六轮 I-28：借来的相近条目（「前任」借「情人」）原条说的是别的事，不列，只留上面一句 */}
      {hits.some((d) => !borrowed.has(d.name)) ? <ul className="dj-cards">{hits.filter((d) => !borrowed.has(d.name)).map(card)}</ul> : borrowed.size ? null : <p className="dj-lead">没有找到对应的象征。换个说法试试，比如写出梦里出现的具体东西（蛇、水、房子、考试……），或在下面按类别浏览。</p>}
      <p className="dj-lead">
        怎么看这些解释：书的作者认为，梦主要反映做梦人自己的心理和处境，不是固定的吉凶预言。同一个象征，要结合三样东西来看——梦里出现的「符号」、做梦时的「情绪」、以及你现在生活中的「处境」。先想想梦里的东西在你现实里意味着什么，再参看上面的解释。
      </p>
    </section>
  );
  const go = () => {
    setShared('');
    const t = text.trim();
    // 校验不过：旧结果收掉，错话写在输入框下面（不滚到结果区）
    if (!t || notChinese(t)) {
      setRan(null);
      return fail('text', t ? '目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。' : '先写下梦里有什么，再点「解梦」。');
    }
    ok();
    setAttempt((n) => n + 1);
    setRan(t);
    if (!lib) qmTables().then((x) => setLib(ziLib(x['qiming-zi.json'])), () => {});
  };
  useReplay(go);
  // 一个类别能有几百条、手机上两万多像素高：类别名和「换类别」「收起」吸在顶栏下，列表底部也能收起（2026-12-14 交互自查）
  const browse = useRef<HTMLHeadingElement>(null);
  const toGroups = () => {
    browse.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    browse.current?.parentElement?.querySelector<HTMLElement>('.alm-groups [aria-pressed=true]')?.focus({ preventScroll: true });
  };
  const closeTheme = () => {
    setTheme('');
    requestAnimationFrame(() => backTo(browse.current));
    browse.current?.focus({ preventScroll: true });
  };
  const inTheme = theme ? list.filter((d) => d.theme === theme) : [];
  return (
    <div className="dj-tool">
      <Form title="你梦见了什么" runLabel="解梦" onRun={go} stale={!!ran && ran !== text.trim()} lead="用中文写下梦里的人、物和感受。比如「梦见一条蛇在水里，我坐船过河」。">
        <Bad at={at('text')}><label className="pro-wide">梦的内容<textarea rows={4} value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="梦见……" /><span className="dj-charcount">{text.length} / 200</span></label></Bad>
      </Form>
      {/* 总评只在结果里出现一次；读屏只报一声「结果已列出」，不把总评念两遍（第四轮 I-02、L-37） */}
      <Live say={english ? '目前只支持中文' : ready ? '解梦结果已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {failed && <p className="alm-state is-error" role="alert">解梦资料暂时取不到。<button type="button" onClick={loadDreams}>重试</button></p>}
        {english && <p className="alm-state is-error" role="alert">目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。</p>}
        {/* 两本书都没对上的不算用过（第五轮 D-11） */}
        {ready && (zgHits.length > 0 || hits.length > 0) && <Spend input={ran} />}
        {ready && (
          <section className="pro-card">
            <h3>总的来看</h3>
            <p className="dj-lead">{summary}</p>
            <p className="dj-lead">{zgClose.length > 0 && <>吉、凶、平数的是书里贴近梦境的句子{zgClose.some(heavy) && `，含下方收起的 ${zgClose.filter(heavy).length} 句旧说`}{zgLoose.length > 0 && `，不含只沾到一个字的 ${zgLoose.length} 句`}。这些数字不能预测事情发生的概率。</>}梦书只作民俗参考。</p>
            <p className="dj-lead no-print">复制文字会带上完整梦境，图片会显示梦境开头。转发前请核对。</p>
            <div className="dj-share no-print">
              <button type="button" onClick={() => shareCard({ tool: '解梦', big: ran.length > 16 ? `${ran.slice(0, 15)}…` : ran, lines: shareLines(), file: '解梦' })}>分享图片</button>
              <button type="button" onClick={async () => setShared(await copyWords(['解梦（问卦•黄历）', `梦：${ran}`, ...shareLines(), '（传统说法，只作民俗文化参考）', `${location.origin}${location.pathname}#/tuisuan/jiemeng`].join('\n')))}>复制文字</button>
              {shared && <span role="status">{shared}</span>}
            </div>
          </section>
        )}
        {tai ? <>{westCard}{zgCard}</> : <>{zgCard}{westCard}</>}
      </div>
      {Array.isArray(all) && (
        <section className="pro-card">
          <h3 ref={browse} tabIndex={-1}>按类别浏览<small>《解梦大全》{list.length} 个梦中象征</small></h3>
          <div className="alm-groups">{themes.map((t) => <button key={t} type="button" aria-pressed={t === theme} onClick={() => setTheme(t === theme ? '' : t)}>{t}</button>)}</div>
          {theme && (
            <>
              <div className="dj-reading dj-theme-bar" role="group" aria-label="正在看的类别">
                <span>{theme} · {inTheme.length} 个</span>
                <button type="button" onClick={toGroups}>换类别</button>
                <button type="button" onClick={closeTheme}>收起</button>
              </div>
              <ul className="dj-cards">{inTheme.map(card)}</ul>
              <p className="dj-fold-end"><button type="button" className="pro-back" onClick={closeTheme}>收起「{theme}」</button></p>
            </>
          )}
        </section>
      )}
      <p className="dj-related">
        <a href="#/dianji/book?b=B097">读《周公解梦》</a> <a href="#/dianji/book?b=B086">读《解梦大全》</a>
      </p>
    </div>
  );
}

// ================= 古籍看这一天／这一年 =================
const tableCache = new Map<string, Promise<BookTables>>();
/** 取几张表，按文件名作键（与 bookDay／bookYear 约定一致）。 */
function loadBookTables(paths: string[]): Promise<BookTables> {
  const key = paths.join(',');
  let p = tableCache.get(key);
  if (!p) {
    p = Promise.all(paths.map((x) => fetchDianjiData(x))).then((fs) => Object.fromEntries(fs.map((f) => [f.path.split('/').pop()!, JSON.parse(f.text)])));
    p.catch(() => tableCache.delete(key));
    tableCache.set(key, p);
  }
  return p;
}

function BookEntries({ entries }: { entries: BookEntry[] }) {
  return (
    <>
      {entries.map((e) => (
        <section key={e.book} className="pro-card">
          <h3>{e.book}<small>{e.title}</small></h3>
          {e.plain && <p className="dj-lead"><b>白话</b>：{e.plain}</p>}
          <details className="dj-about dj-book-lines" open={!e.plain}>
            <summary>看{e.book}的{e.lines.some((l) => l.label === '诗') ? '诗和卜辞' : '推算依据'}</summary>
            <dl className="dj-intro">
              {e.lines.map((l, i) => (
                <Fragment key={i}>
                  <dt>{l.label}</dt>
                  {/* 地母经的诗、卜是韵文：宋体，一句一行（字不改） */}
                  {l.label === '诗' || l.label === '卜'
                    ? <dd className="dj-verse">{l.text.split('。').filter(Boolean).map((t, k) => <span key={k}>{t}。</span>)}</dd>
                    : l.fold ? <dd><details className="dj-about"><summary>{l.text.slice(0, l.text.indexOf('：'))}，点开看</summary>{l.text.slice(l.text.indexOf('：') + 1)}</details></dd>
                    : <dd>{l.text}</dd>}
                </Fragment>
              ))}
            </dl>
          </details>
        </section>
      ))}
    </>
  );
}

function DayTool() {
  const [now] = useState(nowParts);
  const [date, setDate] = useDraft('riqi', useSaved<string>() ?? now.date);
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | 'bad' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = async () => {
    // 清空日期、或填到 2100 年也照算的问题（第三轮试用 u5）
    if (!date || !inRange(date)) {
      setRes(null);
      return fail('date', date ? `日期请选 ${RANGE_SAY}。` : '请先选一个日期。');
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(date);
    try {
      const t = await loadBookTables([...BOOK_DAY_TABLES, ...DAY_MORE_TABLES]);
      const p = split(date, '12:00');
      try {
        setMore(dayMore(p.y, p.m, p.d, t));
        setRes(bookDay(p.y, p.m, p.d, t));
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
  return (
    <div className="dj-tool">
      <Form title="各部古书怎么看这一天" lead="可查 1901 至 2099 年。先说这天在老书里算好算坏、适合做什么；五部书各自的说法和这天的时令收在下面。要为某件事挑日子，请用「选日子」。" onRun={run} busy={busy} stale={!!ran && ran !== date}>
        <Bad at={at('date')}><label>日期（公历）<input type="date" value={date} min="1901-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} /><ZhDate value={date} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${res.length} 本古书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res === 'net' ? <p className="alm-state is-error" role="alert">古书的资料暂时取不到，稍后再试。</p> : res === 'bad' ? <p className="alm-state is-error" role="alert">这个日期推算不了，请换一个 1901–2099 年间的日期。</p> : Array.isArray(res) && ran && (() => {
          const dong = res.find((e) => e.book === '《董公选择日要览》');
          const zj = res.find((e) => e.book === '《诹吉便览》');
          const qin = res.find((e) => e.book === '《禽星易见》');
          const yi = zj?.lines.find((l) => l.label === '宜')?.text.split('、') ?? [];
          const bigBad = !!qin && /逢「暗金」|为「伏断」/.test(qin.plain);
          // 2026-12-16 改版：几部书合起来说这天偏好偏坏——董公吉凶为主，诹吉「诸事不宜」、禽星大忌各减一分
          const score = (dong ? (/不好|谨慎/.test(dong.plain) ? -1 : /很好|还可以/.test(dong.plain) ? 1 : 0) : 0) - (zj && !yi.length ? 1 : 0) - (bigBad ? 1 : 0);
          const tone = score < 0 ? 'xiong' : score > 0 ? 'ji' : 'ping';
          const kind = tone === 'xiong' ? '偏凶的日子' : tone === 'ji' ? '不错的日子' : '平常日子';
          const dongSay = dong ? (dong.plain.startsWith('董公') ? `《董公选择日要览》${dong.plain.slice(2)}` : `《董公选择日要览》：${dong.plain}`).replace(/。$/, '') : '';
          const zjSay = zj ? (yi.length ? `《诹吉便览》说这天适合${yi.slice(0, 4).join('、')}${yi.length > 4 ? '等' : ''}` : '《诹吉便览》说这天诸事不宜') : '';
          const hou = more.find((e) => e.book === '七十二候');
          const jie = more.filter((e) => e.book === '节令与月相').map((e) => e.title);
          const jj = jiaojieOf(ran);
          return (
            <>
              {res.length > 0 && <Spend input={ran} />}
              <Answer
                tone={tone}
                head={`${Number(ran.slice(5, 7))}月${Number(ran.slice(8))}日：${kind}${yi.length ? `，宜${yi.slice(0, 2).join('、')}` : zj ? '，诸事不宜' : ''}`}
                say={tidy(`${[dongSay, zjSay].filter(Boolean).join('；')}。要办具体的事，到「选日子」按事看几部书的综合结论。`)}
                rows={[
                  ...(dong ? [['好不好', <>{dong.title.slice(dong.title.indexOf('：') + 1)}<small>{tidy(`《董公选择日要览》；${dong.title.slice(0, dong.title.indexOf('：'))}`)}</small></>] as [string, ReactNode]] : []),
                  ...(zj ? [['适合做', <>{yi.length ? yi.slice(0, 6).join('、') + (yi.length > 6 ? '等' : '') : '诸事不宜'}<small>《诹吉便览》</small></>] as [string, ReactNode]] : []),
                  ...(qin ? [['大忌', <>{bigBad ? qin.plain.replace(/^这天值日的是「[^」]+」。/, '') : '没有'}<small>《禽星易见》说的两种大忌日（暗金、伏断）</small></>] as [string, ReactNode]] : []),
                  ...(hou ? [['时令', <>{hou.title}<small>{jie.length ? `今天还是${jie.join('、')}` : '五天一候，古人用鸟兽草木的变化记时令'}</small></>] as [string, ReactNode]] : []),
                  // 第六轮 I-35：交节当天说清交节以前的时辰仍属上个月（和选日子、出日课同一说法）
                  ...(jj ? [['交节', <>{jj}<small>下面各书按交节以后的月份说</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  <>要搬家、开业、结婚这类事，到<a className="dj-inline" href={`#/pick?m=${ran.slice(0, 7)}&d=${ran}`}>「选日子」</a>按事看综合结论。</>,
                  yi.length ? tidy(`${yi.slice(0, 3).join('、')}这类事，老书说这天合适。`) : '能改期的大事，换一天办。',
                ]}
              />
              <More title={`${res.length} 本古书各自怎么说`}>
                <BookEntries entries={res} />
              </More>
              {/* 七十二候、节令与月相、《四民月令》：各卡先一句白话，依据收起 */}
              {more.length > 0 && (
                <More title="这天的时令（七十二候、节令、古人这个月的家事）">
                  <BookEntries entries={more} />
                </More>
              )}
              <Basis>{tidy('出处：《董公选择日要览》《诹吉便览》《宿曜经》《禽星易见》《备急千金要方》《协纪辨方书》《四民月令》等。各书看的东西不同，说法也会不同；仅作文化参考，人神一说不作医疗建议。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}

/** 做七排期（D-0021 第 29 条，第四轮 F-36）：填过世的日子，排出头七到七七、百日、周年、三周年（D-0022 第 39 点）；只排日期，不择日、不判吉凶。 */
async function exportDates(days: ZuoqiDay[]) {
  try {
    const file = new File([zuoqiCalendar(days)], 'huangli.ics', { type: 'text/calendar' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '已分享日历文件，请在日历中确认导入。';
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return '请打开 huangli.ics，在日历中确认导入。';
  } catch (e) {
    return e instanceof Error && e.name === 'AbortError' ? '已取消导出。' : '导出失败，请改用复制文字。';
  }
}

function ZuoqiTool() {
  const [date, setDate] = useDraft('zuoqi', useSaved<string>() ?? '');
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<ZuoqiDay[] | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    // 第七轮 C5（x12）：过世的日子不能晚于今天（原来 2030-01-01 也照排，还用掉免费 1 次；校验不过不出结果、不记次数）
    const why = !date ? '请先选过世的日子。' : !inRange(date) ? `请选 ${RANGE_SAY}。` : date > nowParts().date ? '过世的日子不能晚于今天，请再看一下填的日子。' : '';
    if (why) {
      setRes(null);
      return fail('date', why);
    }
    ok();
    setRan(date);
    setShared('');
    setRes(zuoqi(date));
  };
  useReplay(run);
  const lunar = (d: string) => {
    if (!inRange(d)) return '';
    const l = Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar();
    return `农历${l.getMonthInChinese()}月${l.getDayInChinese()}`;
  };
  const [shared, setShared] = useState('');
  const week = (d: string) => `星期${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
  // 第六轮 I-18（D-0023 第 17 点）：排好的日期能复制、做成图发家族群；带农历
  const lines = (r: ZuoqiDay[]) => r.map((x) => `${x.label}：${cnDate(x.date)} ${week(x.date)}（${lunar(x.date)}）${x.note ? `，${x.note}` : ''}`);
  return (
    <div className="dj-tool">
      <Form title="过世的日子" runLabel="排日期" onRun={run} stale={!!ran && ran !== date} lead="当天算第一天，往后数 6 天是头七。周年按农历算，请核对公历年份。">
        <Bad at={at('date')}><label>公历日期<input type="date" required value={date} min="1901-01-01" max={nowParts().date} onChange={(e) => { setDate(e.target.value); setShared(''); }} /><ZhDate value={date} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? '头七到七七、百日、周年和三周年的日期已排出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {Array.isArray(res) && ran && (
          <>
            {/* fix16 E-22：换了日子重排的，再记一次（填错改一次后才锁） */}
            <Spend key={ran} input={ran} />
            {/* 第六轮 I-02：表上写明按哪天排的 */}
            <p className="dj-lead">按过世的日子 {cnDate(ran)}（{lunar(ran)}）排。过世当天算第一天，第 7 天是头七，第 49 天是七七（满七），第 100 天是百日。</p>
            <p className="dj-scope">周年和三周年按农历同月同日算，遇闰月按同名平月算。公历日期和相隔天数每年可能不同。点公历日期，去「选日子」看当天祭祀拜神的宜忌。</p>
            <div className="dj-table is-short1 dj-zuoqi">
              <table>
                <thead><tr><th>哪一次</th><th>第几天</th><th>公历日期与农历</th></tr></thead>
                <tbody>
                  {res.map((x) => (
                    <tr key={x.label} className={x.date < nowParts().date ? 'is-past' : undefined}>
                      <td>{x.label}</td>
                      {/* 第六轮 L-19：WebKit 窄屏「第 14」「天」、「（农」「历冬月初七）」不拆开 */}
                      <td><span className="alm-nw">第 {x.day} 天</span></td>
                      <td>{/* 第六轮 I-38：每一次都能点到选日子看那天祭祀拜神；I-14：周年、三周年写明按农历、取月底 */}<a className="dj-inline" href={`#/pick?e=jisi&m=${x.date.slice(0, 7)}&d=${x.date}&zq=${encodeURIComponent(x.label)}`}>{cnDate(x.date)} {week(x.date)}</a>{lunar(x.date) && <span className="alm-nw">（{lunar(x.date)}）</span>}{x.date < nowParts().date && '，已过'}{x.note && <small className="dj-by">（{x.note}）</small>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <fieldset className="dj-share dj-exports no-print" disabled={ran !== date} aria-label="分享排期">
              <button type="button" onClick={() => shareCard({ tool: '做七排期', big: `过世 ${cnDate(ran)}`, sub: `${lunar(ran)} · 过世当天算第一天`, lines: lines(res), file: '做七排期', sang: true })}>分享图片</button>
              <button type="button" onClick={async () => setShared(await copyWords(['做七排期（问卦•黄历）', `过世的日子：${cnDate(ran)}（${lunar(ran)}）`, ...lines(res), '过世当天算第一天，各地算法不同，请按家乡习惯', `${location.origin}${location.pathname}#/tuisuan/zuoqi`].join('\n')))}>复制文字</button>
              <button type="button" onClick={async () => setShared(await exportDates(res))}>导出日历</button>
              {shared && <span role="status">{shared}</span>}
            </fieldset>
            <p className="dj-scope">日历文件包含表中全部 {res.length} 个日期，包括已过的日期。请导入私人日历，避免重复导入。</p>
            <p className="pro-why">有的地方从次日起算，也有的把做七叫「做旬」、把五七叫「大七」。请按家乡习惯。做七无需另挑日子。</p>
          </>
        )}
      </div>
    </div>
  );
}

function YearTool() {
  const [year, setYear] = useDraft('nianjing', useSaved<string>() ?? String(new Date().getFullYear()));
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = async () => {
    // 第七轮 C5（x12）：先校验再取资料、再记次数——只收四位整数年份（原来「2027.5」「2.027e3」照收，结果空、还用掉免费 1 次）
    const y = Number(year.trim());
    if (!/^\d{4}$/.test(year.trim()) || y < 1901 || y > 2099) {
      setRes(null);
      return fail('year', /^\s*\d+\s*$/.test(year) ? '请输入 1901 到 2099 之间的年份。' : '请输入整数年份（四位数字，如 2027）。');
    }
    ok();
    setRan(year);
    setBusy(true);
    setRes(null);
    try {
      const t = await loadBookTables([...BOOK_YEAR_TABLES, ...YEAR_MORE_TABLES]);
      setMore(yearMore(y, t));
      setRes(bookYear(y, t));
    } catch {
      setRes('net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(run);
  const y = Number(ran ?? year);
  const niu = Array.isArray(res) ? chunNiu(y) : null;
  return (
    <div className="dj-tool">
      <Form title="选一个年份" onRun={run} busy={busy} stale={!!ran && ran !== year} lead="输入 1901 至 2099 年间的四位公历年份，如 2027。">
        <Bad at={at('year')}><label>公历年份<input type="number" inputMode="numeric" min={1901} max={2099} value={year} onChange={(e) => setYear(e.target.value)} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${y} 年各书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res === 'net' ? <p className="alm-state is-error" role="alert">古书的资料暂时取不到，稍后再试。</p> : Array.isArray(res) && (() => {
          const gz = yearGanzhi(y);
          const shu = ANIMALS[ZHI.indexOf(gz[1])];
          const dm = res.find((e) => e.book === '《太岁地母经》');
          const yq = res.find((e) => e.book === '《素问》');
          const sp = yearSpans(y);
          const long = more.find((e) => e.book.startsWith('几龙治水'))?.plain.match(/是(.+?)。/)?.[1];
          return (
            <>
              <Spend input={ran} />
              <Answer
                head={`${y}年 ${gz}${shu}年${dm?.plain ? `：${dm.plain.split('；')[0].replace(/。$/, '')}` : ''}`}
                say={tidy(`${dm?.plain ? `《地母经》说这一年${dm.plain.replace(/。$/, '')}。` : ''}这些是古人的年景说法，不是天气预报，也不用来判断健康。`)}
                rows={[
                  ['属相', <>{`${gz}年，属${shu}`}<small>{tidy(`从立春（${cnDate(sp.lichun)}）算新的一年`)}</small></>],
                  ...(yq ? [['气候', <>{yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}<small>{tidy(`《素问》五运六气，从大寒算起：${cnDate(sp.daHan)}到${cnDate(sp.nextDaHan)}`)}</small></>] as [string, ReactNode]] : []),
                  ...(long ? [['几龙治水', <>{long}<small>旧时年页上的说法，俗话说龙多反而少雨</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  <>想挑这一年办事的日子，到<a className="dj-inline" href="#/pick">「选日子」</a>按事看。</>,
                  '过年时可以把「几龙治水」、春牛图这些老风俗讲给家里人听，看个热闹。',
                  '种地、出门请看天气预报；年景、气候只是旧说。',
                ]}
              />
              <More title="两部古书的原话（《地母经》的诗、五运六气）">
                <BookEntries entries={res} />
              </More>
              {/* 春牛芒神：默认按《协纪辨方书》，三本书不同的几项并列 */}
              {niu && (
                <More title="春牛图：立春的泥牛和芒神">
                  <p>{tidy(`旧时立春前造泥牛和赶牛的芒神，按年份和立春的日子定颜色、模样，看一眼就知道这年农事早晚。立春 ${cnDate(niu.lichun)}，${niu.dayGz}日。${niu.plain}`)}</p>
                  <details className="dj-about dj-book-lines">
                    <summary>看春牛芒神的推算依据</summary>
                    <dl className="dj-intro">
                      {niu.same.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
                    </dl>
                    <p className="pro-why">下面几项各书说法不同，并列给出：《协纪辨方书》（清代官修，默认按它）、《臞仙肘后神枢》（明代）、《玉匣记》。《鳌头通书》与《协纪》相同。</p>
                    <div className="dj-table">
                      <table>
                        <thead><tr><th>部位</th><th>《协纪》</th><th>《臞仙》</th><th>《玉匣记》</th></tr></thead>
                        <tbody>{niu.diff.map((r) => <tr key={r.part}><td>{r.part}</td><td>{r.xieji}</td><td>{r.quxian}</td><td>{r.yuxia}</td></tr>)}</tbody>
                      </table>
                    </div>
                  </details>
                </More>
              )}
              {more.length > 0 && (
                <More title="另外几部书说这一年（几龙治水、岁占等）">
                  <BookEntries entries={more} />
                </More>
              )}
              <Basis>{tidy('出处：《太岁地母经》《素问》《协纪辨方书》《臞仙肘后神枢》《淮南子》《开元占经》等。古人的年景说法，不能用来预报天气或判断健康；仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}

// ================= 房子坐向配日子 =================
// D-0019 第 8 条「改用选日子同一套」：不在前端另算，直接取选日子的「和你家的配合」（server/xiangzhu.ts xiangzhuOf，
// 经会员接口 basis／event），时辰取同一张时辰盘里按你家算的项。原来只看天干五行的《铅弹子》吊宫法（relOf）不再用。
const ZX_OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
/** 和房子朝向相关的几件事（都会看「我家」朝向与生年）。开业：店门朝向排推荐时辰（AI 用户 n1、n5、u5）。 */
// 第四轮 I-37：加安床、安灶、泥壁粉刷；第五轮 I-10：加室内装修（只看日子，不按朝向开山，下面另说一句）
const ZX_EVENTS: EventId[] = ['zhuangxiu', 'dongtu', 'nibi', 'xiuzao', 'shangliang', 'anmen', 'banjia', 'anchuang', 'anzao', 'kaiye'];
/** 白天的时辰（卯到酉）排在夜里前面（第四轮 I-15，与选日子一样先列白天）。 */
const DAY_ZHI = '卯辰巳午未申酉';
const dayFirst = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => Number(!DAY_ZHI.includes(a.zhi)) - Number(!DAY_ZHI.includes(b.zhi)));
/** 坐向工具发给服务器的「我家」：和选日子同一个 zhuFor（妻子的出生年也带上，AI 用户 u1、u4、n3、y3；以妻子为主时换位，B-12），只换朝向与（改过的）主事人生日。 */
export const zxZhu = (jia: Jia, shan: string, birth: string, event?: string): Zhu => {
  const k = wifeLead(jia) ? (['nvBirth', 'nvTime'] as const) : (['birth', 'time'] as const);
  // 第六轮 I-03：「我家」没填大人的生日（新用户直接在这里填自己的生日），就是「你」一个人，不假设有丈夫、妻子
  const solo = soloOf(jia);
  return zhuFor({ ...jia, [k[0]]: birth || undefined, [k[1]]: birth === jia[k[0]] ? jia[k[1]] : undefined, shan, noHouse: undefined, ...(solo ? { single: true } : {}) }, event) ?? { shan };
};
/** 免费试用那次是按别的一套「我家」算的（第六轮 I-30；早先存的没记哪一套，当同一套）。 */
const zxOtherSet = (saved: unknown, jia: Jia) => { const s = (saved as { set?: string } | undefined)?.set; return s !== undefined && s !== (jia.name ?? ''); };
/** 坐向工具按一个人称呼：「我家」选了一个人，或还没填大人的生日（第六轮 I-03）。 */
const soloOf = (jia: Jia) => !!jia.single || (!jia.birth && !jia.nvBirth);
/** 年、月、日、时各指哪一段（古书的年从立春起，月按节气分）。 */
export function spanOf(date: string, time: string) {
  const p = split(date, time || '12:00');
  const l = Solar.fromYmd(p.y, p.m, p.d).getLunar();
  const a = l.getPrevJie(true).getSolar();
  const b = l.getNextJie(true).getSolar().next(-1);
  const yr = l.getYearInGanZhiByLiChun() === yearGanzhi(p.y) ? p.y : p.y - 1;
  const zhi = okTime(time) ? Solar.fromYmdHms(p.y, p.m, p.d, p.hh, p.mm, 0).getLunar().getTimeZhi() : '';
  return {
    // fix16 E-17b：立春前的日子说清还算上一年
    年: yr === p.y ? `那一年（${yr} 年）` : `那一年（还没到立春，算 ${yr} 年）`,
    月: `那个月（${a.getMonth()}月${a.getDay()}日–${b.getMonth()}月${b.getDay()}日）`,
    日: `当天（${p.m}月${p.d}日）`,
    时: zhi ? `那个时辰（${zhi}时，${ZHI_HOUR[zhi] ?? ''}）` : '时辰',
    zhi,
  } as Record<string, string>;
}
const WEEKDAY = '日一二三四五六';
type Xz = NonNullable<NonNullable<AlmanacJudgedData['zonghe']>['xz']>;
/** 「和你家的配合」各条按年、月、当天分行（年：今年、太岁、五黄、年克、阴府；月：月建；其余是当天）。 */
export function zxRows(xz: Xz | undefined, single?: boolean, owners?: Record<string, string>): Record<'年' | '月' | '日', { mark: string; text: string }[]> {
  const out: Record<'年' | '月' | '日', { mark: string; text: string }[]> = { 年: [], 月: [], 日: [] };
  const put = (list: string[] | undefined, mark: string) => {
    for (const x of list ?? []) out[/今年|太岁|五黄|年克|阴府/.test(x) ? '年' : /月建/.test(x) ? '月' : '日'].push({ mark, text: plainXz(x, single, false, owners) });
  };
  put(xz?.veto, '✕');
  put(xz?.minor, '△');
  put(xz?.good, '✓');
  put(xz?.notes, '·');
  return out;
}
const rowTag = (l: { mark: string }[]) => (l.some((x) => x.mark === '✕') ? ['不好', 'is-xiong'] : l.some((x) => x.mark === '△') ? ['差一些', 'is-xiong'] : l.some((x) => x.mark === '✓') ? ['好', 'is-ji'] : ['一般', '']);
// 第五轮 I-60：已婚夫妻安床看到「主孤单」不舒服，只说《剋择讲义》说不宜、避开即可
// 第五轮 C-01：按店铺测时，「房子朝向」说成店门
const mineOf = (l: string[], single?: boolean, owners?: Record<string, string>, shop?: string) => l.filter((w) => w.startsWith('你家：')).map((w) => plainXz(w.slice(3), single, false, owners).replace(/（老书说主孤单；(《剋择讲义》六十女「孤辰寡宿」)）/, '（$1），避开即可')).map((x) => (shop ? x.replace(/房子(这个)?朝向/g, `「${shop}」大门朝向`) : x));
const xiongH = (v: string) => v === '凶' || v === '大凶';
// 第六轮 I-29：室内装修本来就不因生肖相合升等（和选日子同一说法），不说「已经是上吉，不再往上升」
export const zxSteps = (steps: string[], event: EventId) => steps.map((x) => (event === 'zhuangxiu' ? x.replace(/但已经是「上吉」，不再往上升/, '但室内装修按老规矩不因生肖相合升等') : x));
/** 第六轮 I-33：相合的时辰没进推荐的，说清为什么（旬空、勿取、不在时段里……）。rec：推荐的几个时辰。 */
export function notRecWhy(x: { zhi: string; bad?: string[] }, rec: Set<string>, ban: Set<string>, win: string): string {
  if (rec.has(x.zhi)) return '';
  const fl = (x.bad ?? []).find((b) => /本事所忌|婚嫁忌/.test(b));
  return ban.has(x.zhi) ? '（这天古书说这个时辰勿取，不进推荐）' : fl ? `（逢${fl.split(/[：（]/)[0]}，这件事忌，不进推荐）` : !win.includes(x.zhi) ? `（不在 ${windowText(win)}里，不进推荐）` : '（时段里有更好的，没进推荐）';
}
/** 「只搬进去、不动工就不受影响：房子坐的那一方今年逢岁破」「……今年犯三煞」合成「……今年逢岁破、犯三煞」（第六轮 I-34）。 */
export function mergeNoWork(l: { mark: string; text: string }[]): { mark: string; text: string }[] {
  const out: { mark: string; text: string }[] = [];
  const at = new Map<string, { mark: string; text: string }>();
  for (const x of l) {
    const m = /^(只\S+?、不动工就不受影响[^：]*：.+?今年)(.+)$/.exec(x.text);
    const k = m ? `${x.mark}${m[1]}` : '';
    if (m && at.has(k)) at.get(k)!.text += `、${m[2]}`;
    else {
      const y = { ...x };
      if (m) at.set(k, y);
      out.push(y);
    }
  }
  return out;
}

function ZuoxiangTool() {
  const [now] = useState(nowParts);
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  // 默认用「选日子」里现在选的那一处（AI 用户 y1、y4：默认朝北，第一次其实按北算了）；都没填就让人先选
  // 只有一处填了朝向时直接带入那一处（第四轮 I-67：列出了「奶茶店」，朝向却是「请选择」）
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  // 第六轮 I-13：要办的事不默认（原来默认破土动工，没注意就把免费的 1 次用掉了）；选的是店铺就默认开业开张
  // 第六轮 I-30：记下按哪一套算的，换了一套回来能说清那次的结果在哪一套
  const shopEv = (name?: string) => ((jia.places ?? []).find((p) => p.name === name)?.shop ? 'kaiye' : '') as EventId | '';
  const blank = { shan: start?.shan ?? '', place: start?.name ?? '', birth: leadBirth(jia) ?? '', event: shopEv(start?.name), date: now.date, time: '', set: jia.name ?? '' };
  const saved = useSaved<typeof blank>();
  const otherSet = zxOtherSet(saved, jia);
  const [form, setForm] = useDraft('zuoxiang', saved && !otherSet ? saved : blank, JSON.stringify([jia.name, start, blank.birth]));
  // D-0022 第 30 点（D-16、I-03）：免费也能试 1 次，走免费的试用接口（那一天的依据和那个月最前的五天）
  const trial = useContext(TrialCtx);
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<{ basis: AlmanacBasisAnswer; month: AlmanacEventAnswer } | 'net' | 'bad' | 'locked' | null>(null);
  const { fail, ok, at } = useBad();
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const box = useReveal(res);
  // 主事人（以妻子为主时是妻子）与另一方的称呼与生年（B-12、B-19）
  const solo = soloOf(jia);
  const [ln, on] = solo ? jiaNames({ ...jia, single: true }) : wifeLead(jia) ? jiaNames(jia).reverse() : jiaNames(jia);
  const fz = zxZhu(jia, form.shan, form.birth, form.event || undefined);
  // 第五轮 B-01：安床、安灶本来就看女主人、不换位，以妻子为主时 gz 仍是丈夫；按 who 对上名字，生肖不再标反
  const leadFirst = solo || fz.who?.[0] === ln;
  const nv = solo ? undefined : leadFirst ? fz.nv : fz.gz;
  const run = async () => {
    if (otherSet && trial?.spent) return;
    // 按表单从上到下查，错话写在那一栏下面；校验不过不发请求、不记免费次数
    // 选日子的资料从 MIN_DAY（1901 年 2 月 19 日）起，原来 1901 年 1 月 1 日到 2 月 18 日也能提交
    const why: [string, string] | null = !form.shan ? ['shan', '先选房子大门朝向，再点「测算」。']
      : form.birth && !inRange(form.birth) ? ['birth', `${ln}的生日请填 ${RANGE_SAY}。`]
      : form.birth && form.birth > now.date ? ['birth', `${ln}的生日不能晚于今天，请再看一下填的日子（要办事的日子填在下面「日期」里）。`] // 第五轮 I-26
      : !form.event ? ['event', '先选要办的事，再点「测算」。']
      : !form.date ? ['date', '请先选要办事的日期。']
      : form.date < MIN_DAY || form.date > MAX_DAY ? ['date', `日期请选 ${ALMANAC_SAY}之间的日子。`]
      : null;
    if (why) {
      setRes(null);
      return fail(...why);
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(form);
    const zhu = zxZhu(jia, form.shan, form.birth, form.event);
    try {
      const [basis, month] = trial ? await fetchZuoxiangTrial(form.date, form.event as EventId, zhu).then((r) => [r.basis, r.month] as const) : await Promise.all([fetchBasis(form.date, form.event as EventId, undefined, zhu), fetchEvent(form.date.slice(0, 7), form.event as EventId, undefined, zhu)]);
      setRes({ basis, month });
    } catch (e) {
      setRes(e instanceof AlmanacLocked ? 'locked' : / 400\b/.test(String((e as Error)?.message)) ? 'bad' : 'net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(run);
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEKDAY[new Date(`${d}T12:00:00`).getDay()]}）`;
  const gz = leadFirst ? fz.gz : fz.nv;
  const j = res && typeof res === 'object' ? res.basis.judged : null;
  const today = nowParts().date;
  // 第六轮 I-37：免费试用给前三名（D-0023 第 31 点「维持给前三名」），会员给前五名
  // fix16 E-17a：和选日子同一口径，时段里没有能用时辰的日子不列（noHourDay），下面另说一句
  const ahead = res && typeof res === 'object' ? res.month.days.filter((d) => isGood(d) && d.date >= today) : [];
  const best = ahead.filter((d) => !noHourDay(d)).sort(compareZonghe).slice(0, trial ? 3 : 5);
  const onlyFlat = best.length > 0 && best.every((d) => tierOf(d) === '平');
  const noHourOut = ahead.filter((d) => noHourDay(d));
  return (
    <div className="dj-tool">
      {/* 第六轮 I-30：换一套不受免费试用锁住的输入框影响，放在外面 */}
      <SetPick />
      <Form
        title="房子朝向与日子"
        onRun={run}
        busy={busy}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead={
          <details className="alm-more">
            <summary>怎么确认大门朝向和生日</summary>
            <ol>
              <li>选是哪一处房子（「我家」里填过的会列出来），或直接选大门朝向。不确定的话，站在大门里、面朝门外，用手机指南针看。</li>
              <li>生日默认用「我家」填的，用来推出生年；也可以改。{jia.single ? '' : solo ? '「我家」里填了配偶的，也一起看配偶的出生年。' : `「我家」里填了${on}的，也一起看${on}的出生年。`}</li>
              <li>选要办的事和日子，点「测算」。</li>
            </ol>
          </details>
        }
        note="完整生日留在本机。查询时会提交日期或月份、事项和朝向，并按需提交生年干支、时区或时差。"
      >
        {places.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => (
              <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, ...(!form.event && shopEv(p.name) ? { event: shopEv(p.name) } : {}) })}>{p.name}</button>
            ))}
          </p>
        )}
        <Bad at={at('shan')}><label>房子大门朝向<Hint>{CHAO_HINT}</Hint>
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '' })}>
            {!form.shan && <option value="">请选择</option>}
            {ZX_OPTIONS.map((s) => <option key={s} value={s}>{dir(s)}（坐{s}山）</option>)}
          </select>
        </label></Bad>
        <Bad at={at('birth')}><label>{ln}的生日（公历，可空）<input type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value })} /><ZhDate value={form.birth} extra={gz ? `，属${ANIMALS[ZHI.indexOf(gz[1])]}` : ''} /></label></Bad>
        {nv && <p className="dj-lead pro-wide">{on}属{ANIMALS[ZHI.indexOf(nv[1])]}：用「我家」里填的生日，一起看。</p>}
        <Bad at={at('event')}><label>要办的事
          {/* 第五轮 B-34：换成搬家入宅时，还按「家」的就换到名字带「新」的那一处（和选日子一样） */}
          <select value={form.event} onChange={(e) => { const ev = e.target.value as EventId; const nw = ev === 'banjia' && form.place === '家' ? newHomeOf(jia) : undefined; set({ event: ev, ...(nw ? { shan: nw.shan, place: nw.name } : {}) }); }}>
            {!form.event && <option value="">请选择</option>}
            {ZX_EVENTS.map((id) => <option key={id} value={id}>{eventLabel(id)}</option>)}
          </select>
        </label></Bad>
        <Bad at={at('date')}><label>日期（公历）<input type="date" value={form.date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label>时刻（可空）<input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <BadTime t={form.time} />
      </Form>
      {otherSet && trial?.spent && <p className="alm-state">免费试用那一次是按「{saved!.set || '我家'}」算的，结果在那一套下面；在上面「哪一套」点回「{saved!.set || '我家'}」就能再看。</p>}
      <div ref={box} tabIndex={-1} className="dj-result">
      {/* 2026-12-16：按事的说明不放在表单里（一选就跳），放到结果上面 */}
      {res && typeof res === 'object' && ran?.event === 'kaiye' && <p className="dj-scope">开业的日子好坏不看朝向，店门朝向只用来挑时辰。</p>}
      {res && typeof res === 'object' && ran?.event === 'zhuangxiu' && <p className="dj-scope">楼房、旧房里面装修只看日子本身和家里人的出生年，不按房子朝向的开山年月算；要破土、打地基的选「破土动工」。</p>}
      {res === 'net' ? <p className="alm-state is-error" role="alert">暂时连不上，稍后再试。</p> : res === 'bad' ? <p className="alm-state is-error" role="alert">{`这个日期推算不了，请换一个 ${ALMANAC_SAY}之间的日期。`}</p> : res === 'locked' ? <p className="alm-state is-error" role="alert">这个工具要会员才能用。</p> : res && ran && j && (() => {
        const span = spanOf(ran.date, ran.time);
        const rz = zxZhu(jia, ran.shan, ran.birth, ran.event);
        const hasBirth = !!(rz.gz || rz.nv);
        const ow = xzOwners(rz, solo);
        const rows = zxRows(j.zonghe?.xz, solo, ow);
        const hours = res.basis.hours ?? [];
        const h = okTime(ran.time) ? hours.find((x) => x.zhi === span.zhi) : undefined;
        // 第五轮 C-08：交节前的时辰不算「合你家」
        const shopN = places.find((p) => p.name === ran.place)?.shop ? ran.place : undefined;
        const goodH = dayFirst(hours.filter((x) => !xiongH(x.verdict) && !jieTag(x) && mineOf(x.good, solo, ow, shopN).length));
        const badH = dayFirst(hours.filter((x) => xiongH(x.verdict) && mineOf(x.bad, solo, ow, shopN).length));
        // 第四轮 I-04：按「我家」里哪一处测的，就说和选日子按那一处挑的一样；只有改了生日或朝向才提醒
        // 第五轮 I-59：在下拉框里重选同一个朝向，也认得出是哪一处
        const pl = places.find((p) => p.name === ran.place) ?? places.find((p) => p.shan === ran.shan);
        const same = !!pl && pl.shan === ran.shan && ran.birth === (leadBirth(jia) ?? '');
        const plName = pl?.name === '家' ? '我家' : pl?.name;
        // 第四轮 I-27：结论偏凶而分项看不出时，说清是哪一条拉低的
        const xz = j.zonghe?.xz;
        // 第五轮 I-61：年份栏也提一句太岁冲家里人（只提醒，等级不变），和安床、出日课的说法一致
        const yz = Solar.fromYmd(...(ran.date.split('-').map(Number) as [number, number, number])).getLunar().getYearZhiByLiChun();
        const taisui = [[rz.gz, rz.who?.[0]], ...(solo ? [] : [[rz.nv, rz.who?.[1]]])].filter(([g, n]) => g && n && ZHI[(ZHI.indexOf(g[1]) + 6) % 12] === yz).map(([g, n]) => `${n}属${ANIMALS[ZHI.indexOf(g![1])]}，这一年太岁相冲，整年留意（只提醒，不改等级）`);
        if (!rows.年.some((x) => x.text.includes('太岁'))) rows.年.push(...taisui.map((text) => ({ mark: '·', text })));
        // 第六轮 I-34：岁破、三煞各写一遍「只搬进去、不动工就不受影响」的，合成一句（和出日课核对单一样）
        rows.年 = mergeNoWork(rows.年);
        // 第五轮 I-17：说清本来是几等、降成几等，「差一些」有几行
        const lowRows = (['年', '月', '日'] as const).filter((k) => rowTag(rows[k])[0] === '差一些').length;
        const lowWhy = () => {
          const tr = tierTrace(j, { single: solo, owners: ow });
          const where = `（下表标「差一些」的${lowRows > 1 ? '几行' : '一行'}）`;
          // 第六轮 I-29：室内装修本来就不因生肖相合升等（和选日子同一说法），不说「已经是上吉，不再往上升」
          const steps = zxSteps(tr.steps, ran.event as EventId);
          return tr.exact && tr.base ? `几部古书合看本来是「${tr.base}」；${steps.join('；')}${where}。` : `几部古书合看之后，又因为和你家有稍不合的地方${where}，再降了一等。`;
        };
        const whyLow = xz?.veto.length ? '有一条和你家不合（下表标「不好」的一行），所以这一天最多算凶。' : xz?.minor.length ? lowWhy() : xiongH(j.zonghe?.tier ?? '') ? '几部古书合看本身就偏凶。' : '';
        const ban = bannedHours(j.cautions);
        const win = hourWindow(ran.event as EventId, !!pl?.shop);
        const rec = new Set(bestHours(hours, ban, win).hours.map((x) => x.zhi));
        const notRec = (x: (typeof hours)[number]) => notRecWhy(x, rec, ban, win);
        const cell = (l: { mark: string; text: string }[]) => (l.length ? l.map((x) => <p key={x.text}>{x.mark} {x.text}</p>) : hasBirth ? '没有冲克，也没有特别相合' : '按所填资料未见冲合');
        return (
          <>
            <Spend input={ran} />
            <section className="pro-card">
              <h3>{ran.date.slice(0, 4)}年{md(ran.date)}办「{eventLabel(ran.event as EventId)}」<small>{[ran.place && ran.place !== '家' ? `${ran.place}${dir(ran.shan)}` : dir(ran.shan), zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia))].filter(Boolean).join(' · ')}</small></h3>
              <p className="dj-lead">这一天：<b className={`seal-inline${levelText(j) === '上吉' ? ' is-top' : ''}`} data-lv={levelText(j)}>{levelText(j)}</b>，{verdictOf(j)}。{same ? `生日和朝向与「${plName}」的资料一致。` : places.length ? '你改了生日或朝向，和「选日子」里按「我家」挑的不一定一样。' : ''}{whyLow && ` ${whyLow}`}</p>
              {/* 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶时提醒（不改等级） */}
              {expecting(jia) && taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId) && <p className="dj-lead">{taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId)}。</p>}
              <p className="dj-lead">{ran.event === 'kaiye' ? '店门朝向只用于挑开业时辰，不影响日期等级。' : ran.event === 'zhuangxiu' ? '室内装修不按朝向看开山年月。' : '按所选的大门朝向和日子合看。'}{hasBirth ? '已计入上面列出的出生年。' : '没填生日，未核对家人出生年与这天的冲合。'}下表按立春分年、节气分月。</p>
              <table className="dj-zx">
                <tbody>
                  {(['年', '月', '日'] as const).map((k) => (
                    <tr key={k} className={rowTag(rows[k])[1]}>
                      <th scope="row">{span[k]}</th>
                      <td><em>{rowTag(rows[k])[0]}</em></td>
                      <td>{cell(rows[k])}</td>
                    </tr>
                  ))}
                  <tr className={h ? (xiongH(h.verdict) ? 'is-xiong' : 'is-ji') : ''}>
                    <th scope="row">{span.时}</th>
                    <td><em>{h ? h.verdict : '没填时刻'}</em></td>
                    <td>
                      {h ? (
                        <p>{[...mineOf(h.bad, solo, ow, shopN).map((x) => `✕ ${x}`), ...mineOf(h.good, solo, ow, shopN).map((x) => `✓ ${x}`)].join('；') || '和你家没有特别的冲合'}</p>
                      ) : (
                        <>
                          {/* 第五轮 C-09：先给和选日子、分享同一挑法的推荐时辰，「合你家」只是其中和生肖、朝向相合的 */}
                          {hoursLine(hours, bannedHours(j.cautions), hourWindow(ran.event as EventId, !!pl?.shop)) && <>{/* fix16 E-18：不宜的日子同选日子一句 */}{!isGood(j) && <p>这天不宜办这件事，下面的时辰只在不得不这天办时参考。</p>}<p>推荐时辰：{hoursLine(hours, bannedHours(j.cautions), hourWindow(ran.event as EventId, !!pl?.shop))!.replace(/^好时辰：/, '')}</p></>}
                          {/* 第六轮 I-33：相合的时辰没进推荐的，说清为什么（旬空、不在时段里……），不和上一行打架 */}
                          <p>{goodH.length ? `和你家生肖、朝向相合的时辰：${orderHours(goodH).map((x) => `${hourLabel(x)} ${x.verdict}${notRec(x)}`).join('、')}` : hasBirth ? '这天没有特别合你家的时辰' : '没填生日，未按家人出生年筛选时辰'}</p>
                          {/* 第四轮 I-34：避开的时辰写出钟点（如开业的店避开午时 11–13 点） */}
                          {badH.length > 0 && <p>避开：{badH.map((x) => `${x.zhi}时（${x.range}，${[...new Set(mineOf(x.bad, solo, ow, shopN).map((r) => r.replace(/^\S时：/, '')))].join('；又')}）`).join('；')}{ran.event === 'kaiye' ? '。开门、剪彩这一刻避开就行，营业照常。' : ''}</p>}
                        </>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
            <section className="pro-card">
              <h3>{ran.date.slice(0, 4)}年{Number(ran.date.slice(5, 7))}月 · {eventLabel(ran.event as EventId)}候选日</h3>
              {onlyFlat && <p className="dj-scope">候选日都只是「平」，没有达到「次吉」或「上吉」。若想挑吉日，可以再看别的月份。</p>}
              <p className="dj-lead">{best.length > 0 && '按综合结果排序。'}已过的日子不列{noHourOut.length ? `；${noHourOut.map((d) => md(d.date)).join('、')}这件事的时段里没有能用的时辰，最多算「平」，不列进来` : ''}。{/* fix16 E-19：不足三名时不说「列前三名」 */}{trial && best.length >= 3 ? '免费试用列前三名，会员最多可看五名。' : ''}</p>
              {best.length ? (
                <ol className="dj-zx-best">
                  {best.map((b, i) => {
                    const l = zxRows(b.zonghe?.xz, solo, ow);
                    const first = [...l.日, ...l.月, ...l.年].find((x) => x.mark !== '·');
                    return (
                      <li key={b.date} className={levelText(b) === '平' ? 'dj-neutral' : undefined}>
                        <span className="dj-zx-rank">第 {i + 1}</span>
                        <b>{md(b.date)}</b>
                        {/* 第四轮 I-47：不利的一条不当理由写，改作「留意」 */}
                        <span>{levelText(b)}{!first ? (hasBirth ? '：按所填资料未见冲克' : '：未核对家人出生年') : first.mark === '✓' ? `：${first.text}` : `（留意：${first.text}）`}{b.zonghe?.why?.some((w) => w.startsWith('交节当天没有能用的时辰')) || b.cautions?.some((c) => c.startsWith('这天没有能用的时辰')) ? '；交节当天没有能用的时辰' : ''}</span>
                      </li>
                    );
                  })}
                </ol>
              ) : <p className="dj-lead">{ran.date.slice(0, 7) < today.slice(0, 7) ? '这个月已过，请选本月或之后的月份。' : '这个月剩下的日子里没有合适的，可以换下个月再看。'}</p>}
            </section>
            <p className="dj-related no-print">
              <a href={`#/pick?e=${ran.event}&m=${ran.date.slice(0, 7)}`}>到「选日子」看{eventLabel(ran.event as EventId)}的日历</a>
            </p>
          </>
        );
      })()}
      </div>
    </div>
  );
}

// ================= 起名 =================
/** 起名（与解梦的繁转简）用的字库、五格、读音等表：只取一个紧凑包，解开后与原表同形（第三轮试用 M-08：原来 11 个原始表约 1.7MB）。 */
const qmTables = () => loadBookTables(['sources/data/qiming-app.json']).then((r) => unpackQiming(r['qiming-app.json']) as BookTables);
interface B095Zi { 字: string; 五行: string | null }
interface PeiziZi { z: string; wx: string; wxs: string; sex: string | null; lei: string | null }
/** 字五行的依据，给用户看（qiming-peizi.json 的 wxs → 书名）。 */
const WXS: Record<string, string> = { 易经与起名: '《易经与起名》', 五行起名详解: '《五行起名详解》', '五行起名详解·偏旁': '《五行起名详解》看偏旁', '五行起名详解·读音': '《五行起名详解》看读音' };
interface QmData { lib: ZiLib; t81: Shu81; yy: YinyunData; nannv: NannvData; yitizi: Set<string>; wx: Map<string, readonly [string, string]>; baihua: Record<string, string>; peizi: PeiziZi[]; sancai: SancaiTables; ziyi: Record<string, string>; sx: { b095: Parameters<typeof shengxiaoParts>[1]; b094: Parameters<typeof shengxiaoParts>[2] }; yue: Record<string, string> }
let qmP: Promise<QmData> | null = null;
const loadQm = () => {
  qmP ??= qmTables().then((t) => {
    const b095 = (t['B095-zidian.json'] as unknown as { entries: B095Zi[] }).entries;
    const peizi = (t['qiming-peizi.json'] as unknown as { zi: PeiziZi[] }).zi;
    return {
      lib: ziLib(t['qiming-zi.json'] as never),
      t81: shu81(t['qiming-wuge.json'] as never),
      yy: t['B096-yinyun.json'] as never,
      nannv: t['B096-nannv.json'] as never,
      yitizi: new Set((t['B096-yitizi.json'] as unknown as { groups: { 异体: string[] }[] }).groups.flatMap((g) => g.异体)),
      // 字五行 [五行, 依据]：B095 字库优先，字库没收的取 qiming-peizi.json 合编时定的（六十四卦起名用字所注、《五行起名详解》补）
      wx: new Map([...peizi.map((e) => [e.z, [e.wx, WXS[e.wxs] ?? '']] as const), ...b095.filter((e) => e.五行).map((e) => [e.字, [e.五行!, WXS.易经与起名]] as const)]),
      peizi,
      sancai: { b095: t['B095-sancai.json'] as never, b093: t['B093-sancai.json'] as never },
      baihua: (t['qiming-81-baihua.json'] as unknown as { 白话: Record<string, string> }).白话,
      ziyi: (t['qiming-ziyi.json'] as unknown as { ziyi: Record<string, string> }).ziyi,
      sx: { b095: (t['B095-shengxiao-full.json'] as unknown as { items: QmData['sx']['b095'] }).items, b094: (t['B094-shengxiao.json'] as unknown as { items: QmData['sx']['b094'] }).items },
      yue: (t['qiming-yue.json'] as unknown as { chars: Record<string, string> }).chars,
    };
  });
  qmP.catch(() => (qmP = null));
  return qmP;
};
const GRADE_CLASS: Record<string, string> = { 吉: 'is-ji', 半吉: '', 凶: 'is-xiong' };
const GE: { k: 'tian' | 'ren' | 'di' | 'wai' | 'zong'; name: string; say: string }[] = [
  { k: 'ren', name: '人格', say: '代表本人：性格和一生的基本运势，叫「主运」，最要紧。由姓的末字加名的首字算出。' },
  { k: 'di', name: '地格', say: '代表中年以前（约三十六岁前）的运势，也看出身和家庭，叫「前运」。由名字各字相加。' },
  { k: 'zong', name: '总格', say: '代表中年以后到晚年的运势，叫「后运」。全名笔画之和。' },
  { k: 'wai', name: '外格', say: '代表和外人的关系：朋友、同事、社交，叫「副运」。' },
  { k: 'tian', name: '天格', say: '代表祖上和父母，只由姓算出，自己改不了，书中说影响不大。' },
];
/** 这个字要不要让人选繁体：填的是简体，且确有两种以上不同的繁体写法（字库把简体本字也列作一种，不算）。 */
const multiFan = (c: string, e?: NonNullable<ReturnType<ZiLib['get']>>) => !!e?.fan_all && c === e.z && e.fan !== e.z && e.fan_all.filter((x) => x.z !== e.z).length >= 2;
const isHan = (s: string) => /^\p{Script=Han}+$/u.test(s); // 含扩展区（如「𠀀」）：字库里没有的字另说「字库里还没有」
/** 字的声母（姓、名比较开头的音用；没有声母的返回空串）。 */
const iniOf = (py: string) => parsePinyin(py)[0];
type Pinyin = (s: string, o: Record<string, unknown>) => string | string[];
interface QmForm { xing: string; ming: string; gender: string; len: string; date: string; time: string }
/** fromList：从名单点「看这个名字」来的（名单照旧展开）；自己填的名字，名单收起（第三轮试用 y1）。 */
interface QmRun { form: QmForm; py: { num: string[]; mark: string[] }; pz: (Peizi & { mark: string; show: string })[]; pool: PoolZi[]; que: string[]; bazi: { pillars: string[]; count: Record<string, number>; withTime: boolean } | null; fromList: boolean }
/** 「一诺」不读成 yí nuò：名字按字的本调注音（第三轮试用 m3）。 */
const PY_OPT = { toneSandhi: false } as const;
/** 几个字：一个说「这个字」，两个说「这两个字」（第三轮试用 u5：「龘、靐」这个字）。 */
const theseZi = (n: number) => (n === 1 ? '这个字' : n === 2 ? '这两个字' : '这几个字');

/** 八字四柱（没填时刻只排三柱）。 */
/** 没填时刻按中午；立春当天出生的按当天就算新的一年（与「我家」、合婚同一口径，第七轮 C6）。 */
const noonOr = (date: string, time: string) => (okTime(time) ? time : isLichunDay(date) ? '23:59' : '12:00'); // 看不懂的时刻按没填（pk5 BadTime）
function baziOf(date: string, time: string) {
  if (!date) return null;
  const p = split(date, noonOr(date, time));
  try {
    const ec = Solar.fromYmdHms(p.y, p.m, p.d, p.hh, p.mm, 0).getLunar().getEightChar();
    const pillars = [ec.getYear(), ec.getMonth(), ec.getDay(), ...(okTime(time) ? [ec.getTime()] : [])];
    return { pillars, count: baziCount(pillars), withTime: okTime(time) };
  } catch {
    return null;
  }
}
/** 生肖按立春分（第三轮试用：2026 年生的宝宝属马还是属羊）。 */
/** 预产期前后 15 天内交节：早几天、晚几天出生，月柱就不同（第六轮 I-10）。 */
function jieNear(date: string): string {
  const p = split(date, '12:00');
  const l = Solar.fromYmd(p.y, p.m, p.d).getLunar();
  const t0 = Date.parse(`${date}T12:00:00Z`);
  const near = [l.getPrevJie(true), l.getNextJie(true)].find((j) => Math.abs(Date.parse(`${j.getSolar().toYmd()}T12:00:00Z`) - t0) <= 15 * 86400000);
  if (!near) return '';
  const s = near.getSolar();
  return `${s.getMonth()}月${s.getDay()}日交${near.getName()}，在这天以前、以后出生，月柱不一样。`;
}
function shengxiaoOf(date: string, time: string): string {
  if (!date || !inRange(date)) return '';
  const p = split(date, noonOr(date, time));
  try {
    return Solar.fromYmdHms(p.y, p.m, p.d, p.hh, p.mm, 0).getLunar().getYearShengXiaoByLiChun() as string;
  } catch {
    return '';
  }
}

/** 配字的候选字：书中「起名用字」合编表（qiming-peizi.json），按性别取（男孩不取阴柔的字、女孩不取阳刚的字），去掉姓里的字。 */
function poolOf(d: QmData, gender: string, skip: string, pinyin: Pinyin): PoolZi[] {
  return d.peizi.flatMap((e) => {
    const z = d.lib.get(e.z);
    if (!z || skip.includes(e.z) || (gender && e.sex && e.sex !== gender) || (gender === '男' && e.lei === '柔') || (gender === '女' && e.lei === '刚')) return [];
    return [{ z: e.z, n: strokesOf(z, z.fan), wx: e.wx ?? '', py: pinyin(e.z, { toneType: 'num' }) as string, sex: e.sex, lei: e.lei }];
  });
}

/** 字五行 [五行, 依据]：书中所注 → 偏旁 → 读音的声母（《五行起名详解》）；都定不了返回 null。py 带数字声调。 */
function ziWxOf(d: QmData, ch: string, py: string): readonly [string, string] | null {
  const e = d.lib.get(ch);
  const hit = d.wx.get(ch) ?? d.wx.get(e?.z ?? '');
  if (hit) return hit;
  const s = shapeWx(e);
  if (s) return [s, WXS['五行起名详解·偏旁']];
  const v = soundWx(py);
  return v ? [v, WXS['五行起名详解·读音']] : null;
}

/** 收藏的名字：存下当时算出的结果，比较时不再重算（只存本机）。 */
interface QmFav { name: string; mark: string; zis: { z: string; wx: string; yi: string; n: number }[]; ren: number; di: number; zong: number; sancai: string; bu: string }
const FAV_KEY = 'huangli.qiming.fav.v1';
const loadFav = (): QmFav[] => {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') as QmFav[];
  } catch {
    return [];
  }
};
/** 一个名字的收藏卡：姓、名的笔画按默认繁体算（一简多繁的按字库首选）。 */
// 候选、详情、收藏、分享都用同一口径。没有时辰时，不能把六个字当作完整八字。
const birthWording = (text: string, partial: boolean) => partial ? text.replace(/八字缺的/g, '年月日六字中未见的') : text;
function favOf(d: QmData, xing: string, ming: string, num: string[], mark: string[], que: string[], partial: boolean): QmFav | null {
  const chars = [...xing, ...ming];
  const ents = chars.map((c) => d.lib.get(c));
  if (ents.some((e) => !e)) return null;
  const n = ents.map((e) => strokesOf(e!, e!.fan));
  const fu = [...xing].length;
  const w = wuge(n.slice(0, fu), n.slice(fu));
  if (!w) return null;
  const zis = chars.map((c, i) => ({ z: c, wx: ziWxOf(d, c, num[i] ?? '')?.[0] ?? '', yi: i >= fu ? d.ziyi[ents[i]!.z] ?? '' : '', n: n[i] }));
  const bu = buWx(que, zis.slice(fu).map((z) => z.wx), w);
  return { name: xing + ming, mark: mark.join(' '), zis, ren: w.ren, di: w.di, zong: w.zong, sancai: sancaiOf(w, d.sancai).grade, bu: que.length ? birthWording(buSay(que, bu), partial) : '' };
}

/** 某山在哪个方向（「午（南）」）；一串山名逐个标。白虎黄泉表里有两格写卦名（离、坎），照方向说。 */
const fangOf = (s: string) => `${s}（${menXiang(xiangOf(s)).dir}）`;
const GUA_FANG: Record<string, string> = { 离: '离（南）', 坎: '坎（北）' };
const fangs = (t: string | null | undefined) => (t ? [...t].map((c) => (SHAN_RING.includes(c) ? fangOf(c) : GUA_FANG[c])).filter(Boolean).join('、') : '');
/** 只说方向（「东南、西南」），不出山名。 */
const posOf = (s: string) => menXiang(xiangOf(s)).dir;
const poss = (cs: string[] | string) => [...cs].filter((c) => SHAN_RING.includes(c)).map(posOf).join('、');

/** 2026-12-15「选风水」：按房子坐向列各书说的开门、放水忌方，八方来水吉凶，八煞，兼向，五鬼运财；全在本机算，只列书上的说法。 */
function MenshuiTool() {
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank = { shan: start?.shan ?? '', place: start?.name ?? '', jian: '', long: '' };
  const [form, setForm] = useDraft('menshui', useSaved<typeof blank>() ?? blank, JSON.stringify([jia.name, start]));
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<Menshui | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.shan) {
      setRes(null);
      return fail('shan', '先选房子大门朝向，再点「看方位」。');
    }
    ok();
    setRan(form);
    setRes(menshui(form.shan, form.jian || undefined, form.long || undefined));
  };
  useReplay(run);
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const hq = res?.huangquan;
  return (
    <div className="dj-tool">
      <Form
        title="房子朝向"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选大门朝向，看老书说哪几方不宜开门、不宜放水，水从哪几方流来好。知道屋后山势从哪边来的，再看「五鬼运财」。"
        note="只列古书上的说法；山形、水形、远近高低要到现场看，请以当地先生实地看的为准。"
      >
        {places.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, jian: '' })}>{p.name}</button>)}
          </p>
        )}
        <Bad at={at('shan')}><label>房子大门朝向<Hint>{CHAO_HINT}</Hint>
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '', jian: '' })}>
            {!form.shan && <option value="">请选择</option>}
            {ZX_OPTIONS.map((s) => <option key={s} value={s}>{dir(s)}（坐{s}山）</option>)}
          </select>
        </label></Bad>
        {/* 2026-12-16：一直在，没选朝向时灰掉（原来选了朝向才冒出来，下面整块往下跳） */}
        <label>门有没有偏一点（兼向，可空）<Hint>{JIAN_HINT}</Hint>
          <select value={form.jian} disabled={!form.shan} onChange={(e) => set({ jian: e.target.value })}>
            <option value="">{form.shan ? '不兼，或不知道' : '先选上面的大门朝向'}</option>
            {form.shan && jianOptions(form.shan).map((j) => <option key={j} value={j}>坐{form.shan}兼{j}：门往{fangOf(xiangOf(j))}偏一点</option>)}
          </select>
        </label>
        <label>屋后山势从哪边来（来龙，可空）<Hint>风水说的「龙」是山脉、高地：房子背后的山或地势是从哪个方向一路延伸过来的。城里楼房一般不论，不知道就不选。</Hint>
          <select value={form.long} onChange={(e) => set({ long: e.target.value })}>
            <option value="">不知道</option>
            {SHAN_RING.map((s) => <option key={s} value={s}>从{fangOf(s)}来</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? '方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && hq && ran && (() => {
          const main = menMain(res);
          const where = ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子';
          const goodG = GONG8.filter(([n, t]) => n && [...t].filter((c) => main.good.includes(c)).length >= 2).map(([n]) => n);
          const w = res.wugui;
          const j8 = hq.j8?.filter((x) => x && !/黄泉宜/.test(x)) ?? [];
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone="xiong"
                head={`门朝${menXiang(res.shan).dir}：${poss(main.hq)}不开门、不放水`}
                say={tidy(`老书说，${where}大门朝${menXiang(res.shan).dir}（古书叫坐${res.shan}山、向${res.xiang}），${poss(main.hq)}是「黄泉」凶口：这一方不开门，水也不从这里流出去。方位都是站在房子正中看。`)}
                rows={[
                  ['不开门放水', <>{poss(main.hq)}<small>古书叫「黄泉」，几部书多数这样说</small></>],
                  ['不宜来水', <>{poss(main.sha)}<small>古书叫「八煞」：这一方不宜有路、河冲着来，也不宜有高楼压着</small></>],
                  ['水从哪来好', <>{goodG.length ? goodG.join('、') : '见下面图里标「来水吉」的格子'}<small>河、沟、路从这几方流过来、走过来，书上说好</small></>],
                  ...(res.jian ? [['兼向', <>{res.jian.ok ? `坐${res.shan}兼${res.jian.with}：可以` : `坐${res.shan}兼${res.jian.with}：书说不宜`}<small>{res.jian.ok ? '偏这一点没关系' : res.jian.sha ? '偏过去就落进「八煞」方' : '兼几分要用罗盘实地定'}</small></>] as [string, ReactNode]] : []),
                  ['五鬼运财', <>{!w.long ? '要知道屋后山势才看得了' : w.linmen ? `成：门开在${poss(w.men)}` : '这所房子配不上'}<small>老书里的招财开门法，见下面</small></>],
                ]}
              />
              <Todo
                items={[
                  tidy(`装修改门、开侧门、开院门时，避开${poss(main.hq)}。`),
                  tidy(`阳台、院子的排水口和下水，别朝${poss(main.hq)}排出去。`),
                  tidy(`买房、看房时，留意${poss(main.sha)}有没有路、河直冲过来；有的话，老书说不好。`),
                ]}
              />
              <section>
                <h3 className="dj-h">屋里各个方位</h3>
                <PlanGrid
                  caption={`大门朝${menXiang(res.shan).dir}时各方位的讲究`}
                  center={`大门朝${menXiang(res.shan).dir}`}
                  spot={(c) => (main.hq.includes(c) ? { tone: 'xiong', tag: '门水都忌' } : main.sha.includes(c) ? { tone: 'xiong', tag: '忌来水' } : main.good.includes(c) ? { tone: 'ji', tag: '来水吉' } : undefined)}
                />
                <p className="pro-why">{tidy('「门水都忌」：不开门、不放水；「忌来水」：不宜有水、路冲来；「来水吉」：水从这里流来好。没标的没有特别讲究。')}</p>
              </section>
              <More title="五鬼运财：老书里的招财开门法" open={!!ran.long}>
                <h4>这是什么</h4>
                <p>{tidy('《地理铅弹子》（全名《地理正义铅弹子砂水要诀》）里的一种招财法：看屋后山势（古书叫「来龙」）从哪个方向来，再配大门朝向。书里把来龙、大门朝向各归进八卦里的一卦，从来龙那一卦数，大门正对「廉贞」那一卦（廉贞又叫五鬼），叫「五鬼临门」；再把大门或进出的路开在「巨门」那一卦的方位，书上说能把财带进门。')}</p>
                <h4>要知道什么</h4>
                <p>{tidy('屋后山脉、高地从哪个方向一路延伸过来（来龙）。上面「屋后山势从哪边来」那一栏就是问这个。')}</p>
                <h4>{tidy(`${where}的结果`)}</h4>
                <p>{tidy(!w.long
                  ? `没选来龙，看不出成不成。大门朝${menXiang(res.shan).dir}要成「五鬼临门」，屋后山势得从${poss(w.needLong)}（${fangs(w.needLong)}）来；那样大门或进出的路开在${poss(w.men)}（${fangs(w.men)}），书上说带财。`
                  : w.linmen
                    ? `成。来龙从${fangOf(w.long)}来，大门朝${menXiang(res.shan).dir}，正好配成「五鬼临门」。书上说：大门或进出的路开在${poss(w.men)}（${fangs(w.men)}），带财。`
                    : `不成。来龙从${fangOf(w.long)}来，大门要朝${poss(w.xiangOk)}才配得上；${where}大门朝${menXiang(res.shan).dir}，不是。`)}</p>
                <h4>怎么用</h4>
                <p>{tidy(w.long && w.linmen
                  ? `装修改门、开侧门、修院子的路时，可以往${poss(w.men)}开。这几方有河、水沟流过来也好；书上说水只宜流进来，不宜从这几方流出去。坟地不论门，看这几方有没有水流来。`
                  : '不必为它改门、改朝向；照上面的开门、放水讲究就好。')}</p>
                <h4>什么时候不用看</h4>
                <p>{tidy('城里的楼房、小区公寓，背后没有山脉、高地，就没有「来龙」，这一条不用看。《永吉通书》说这类房子「脱龙就局」：不靠山脉，只看房子本身的格局。别的书都没有这个方法，仅作参考。')}</p>
              </More>
              <More title="各部古书怎么说开门、放水（黄泉）">
                <p>{tidy('「黄泉」是风水书说的几个凶口方向：不宜开门，不宜有水流出去（放水）或冲进来。上面取几部书里点名最多的方位；各书的原话如下。')}</p>
                <ul className="dj-list">
                  {hq.silu && <li>{tidy(`四路黄泉（《罗经解定》《地理铅弹子》）：朝向${res.xiang}，忌${fangs(hq.silu)}方来水、开门。`)}</li>}
                  {hq.dizhi && <li>{tidy(`地支黄泉（《罗经解定》，按朝向）：${fangs(hq.dizhi.join(''))}。`)}</li>}
                  {hq.baihu && <li>{tidy(`白虎黄泉（《罗经解定》）：坐${res.shan}山，${fangs(hq.baihu)}方不宜开门${res.baihuXiang ? `；向${res.xiang}，${fangs(res.baihuXiang)}方不宜放水` : ''}。`)}</li>}
                  {hq.j10 && <li>{tidy(`《永吉通书》放水表：黄泉在${fangs(hq.j10[0])}，宜放水到${fangs(hq.j10[1])}。`)}</li>}
                  {/* 卷八壬山、乙山印「黄泉宜某方」疑「忌」字之误，不照印字列（docs/sources/books/B091/xuanfengshui.md） */}
                  {j8.length > 0 && <li>{tidy(`《永吉通书》另一处说坐${res.shan}山：${j8.join('；')}。`)}</li>}
                </ul>
                <p>{tidy('各书不全一样：同一方去水，《地理铅弹子》说吉、《罗经解定》说不宜；《永吉通书》同一山前后两处有时也不同。《地理正宗》认为黄泉之说不可全信。')}</p>
              </More>
              <More title="八个方向来水的吉凶（辅星卦）">
                <p>{tidy(`《地理铅弹子》的「辅星卦」：从大门朝向起算，给八个方向各配一颗星，贪狼、巨门、武曲、辅弼四颗为吉，水宜从这里流来；其余四颗为凶，水宜从这里流走。只论水和路，不论开门。几种说法相冲的地方，上面的图按「忌」标。`)}</p>
                <div className="dj-table">
                  <table>
                    <thead><tr><th>方位</th><th>星</th><th>来水</th></tr></thead>
                    <tbody>
                      {res.fuxing.map((x) => <tr key={x.gua}><td>{fangs(x.fang)}</td><td>{x.star}</td><td>{x.good ? '吉' : '凶'}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="八煞的几种说法">
                <p>{tidy('「八煞」是按房子所在的卦推出的最忌的方向：不宜有水、路冲来，不宜山口进风，也不宜有高的建筑压着。各书把二十四个朝向归卦的办法不同：')}</p>
                <ul className="dj-list">
                  <li>{tidy(res.basha.yongji ? `《永吉通书》：${fangs(res.basha.yongji)}。` : `《永吉通书》只论子午卯酉乾坤艮巽八个正向，坐${res.shan}山不论八煞。`)}</li>
                  {res.basha.najia && <li>{tidy(`《地理铅弹子》（按纳甲，上面用的这一说）：${fangs(res.basha.najia)}。`)}</li>}
                  {res.basha.houtian && <li>{tidy(`按后天八卦三个方位归一卦：${fangs(res.basha.houtian)}。`)}</li>}
                  {res.basha.xiangSha && <li>{tidy(`另按朝向，${fangs(res.basha.xiangSha)}方忌水流走（《罗经解定》「向忌去、山忌来」）。`)}</li>}
                </ul>
                {res.jian && <p>{tidy(res.jian.ok ? `兼向：坐${res.shan}兼${res.jian.with}可以兼（《地理铅弹子》）。` : `兼向：坐${res.shan}兼${res.jian.with}书说不可兼${res.jian.sha ? '，兼过去就落进本卦八煞' : ''}（《地理铅弹子》）。兼几分要用罗盘实地定。`)}</p>}
              </More>
              <Basis>{tidy('出处：《地理铅弹子》《罗经解定》《永吉通书》。山形水势、远近高低要到现场看，以当地先生实地看的为准；仅作文化参考。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}

function QimingTool() {
  const [jia] = useJia();
  const [form, setForm] = useDraft<QmForm>('qiming', useSaved<QmForm>() ?? { xing: '', ming: '', gender: '', len: '2', date: '', time: '' }, jia.name);
  const [ran, setRan] = useState<QmRun | null>(null);
  const [fan, setFan] = useState<Record<number, string>>({});
  const [data, setData] = useState<QmData | 'net' | null>(null);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const trial = useContext(TrialCtx);
  const [fav, setFav] = useState<QmFav[]>(loadFav);
  const [favCopied, setFavCopied] = useState('');
  const [shared, setShared] = useState('');
  // 起名长结果在移动 WebKit 平滑滚动时偶尔停在表单中间。
  const resRef = useReveal(busy ? null : data === 'net' ? 'net' : ran);
  const set = (p: Partial<QmForm>) => setForm({ ...form, ...p });
  // 有收藏时先取字表，进页面就能看到收藏的名字（第四轮 I-50）
  useEffect(() => {
    if (fav.length) loadQm().then((d) => setData((x) => x ?? d), () => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const saveFav = (l: QmFav[]) => {
    setFavCopied('');
    setFav(l);
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(l));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
  };
  /** 收藏或取消；最多留 6 个（并排比较放得下）。 */
  const toggleFav = (name: string, make: () => QmFav | null) => {
    if (fav.some((x) => x.name === name)) return saveFav(fav.filter((x) => x.name !== name));
    const f = make();
    if (f) saveFav([...fav, f].slice(-6));
  };
  /** keepPage：从名单点「看这个名字」时名单不换批（第二轮试用 n2）。 */
  const run = async (over?: Partial<QmForm>, keepPage = false) => {
    const f = { ...form, ...over, xing: (over?.xing ?? form.xing).replace(/\s/g, ''), ming: (over?.ming ?? form.ming).replace(/\s/g, '') };
    const fu = [...f.xing].length;
    const mn = [...f.ming].length;
    // 校验不过：上一个名字的结果收掉（2026-12-14：填错姓后下面还留着上一个名字的结果），错话写在那一栏下面
    const why: [string, string] | null = !isHan(f.xing) || fu > 2 ? ['xing', '姓请填一个或两个汉字（复姓填两个字，如「欧阳」）。']
      : f.ming && (!isHan(f.ming) || mn > 3) ? ['ming', '名请填一到三个汉字；不填名，就只帮你配名字。']
      : fu === 2 && mn === 3 ? ['ming', '复姓配三个字的名字，起名书里没有算法，算不了。']
      : f.date && !inRange(f.date) ? ['date', `出生日期请填 ${RANGE_SAY}。`]
      : null;
    if (why) {
      setRan(null);
      return fail(...why);
    }
    ok();
    setShared('');
    setBusy(true);
    try {
      const d = await loadQm();
      const { pinyin } = (await import('pinyin-pro')) as unknown as { pinyin: Pinyin };
      const name = f.xing + f.ming;
      const py = { num: pinyin(name, { toneType: 'num', type: 'array', surname: 'head', ...PY_OPT }) as string[], mark: pinyin(name, { type: 'array', surname: 'head', ...PY_OPT }) as string[] };
      const bazi = baziOf(f.date, f.time);
      const que = bazi ? WX5.filter((x) => bazi.count[x] === 0) : [];
      const xe = [...f.xing].map((c) => d.lib.get(c));
      // 姓写的是繁体（如「黃」），配出的名字也用繁体（字库默认繁体字形，笔画也按它算）
      const fanXing = [...f.xing].some((c) => d.lib.isFan(c));
      const pool = poolOf(d, f.gender, f.xing, pinyin);
      const pz = xe.every(Boolean)
        ? peizi(f.xing, xe.map((e) => strokesOf(e!, e!.fan)), py.num.slice(0, fu), pool, f.len === '1' ? 1 : 2, d.t81, que, d.yy, d.sancai, 120, true).map((p) => ({
            ...p,
            show: fanXing ? [...p.ming].map((c) => d.lib.get(c)?.fan ?? c).join('') : p.ming,
            mark: (pinyin(f.xing + p.ming, { type: 'array', surname: 'head', ...PY_OPT }) as string[]).join(' '),
          }))
        : [];
      setData(d);
      setFan({});
      if (!keepPage) setPage(0);
      setForm(f);
      setRan({ form: f, py, pz, pool, que, bazi, fromList: keepPage });
    } catch {
      setData('net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(() => run());
  const f2 = { ...form, xing: form.xing.trim(), ming: form.ming.trim() };
  const stale = !!ran && JSON.stringify(ran.form) !== JSON.stringify(f2);
  let res: ReactNode = null;
  let live = '';
  if (data === 'net') res = <p className="alm-state is-error" role="alert">起名用的字表没取到：网络可能断了或太慢。连上网后再点一次「测算」。</p>;
  else if (data && ran) {
    const { form: rf, py, pz, que, bazi } = ran;
    const fu = [...rf.xing].length;
    const chars = [...rf.xing, ...rf.ming];
    const ents = chars.map((c) => data.lib.get(c));
    const missing = chars.filter((_, i) => !ents[i]);
    const missingXing = [...rf.xing].filter((c) => !data.lib.get(c));
    const strokes = ents.map((e, i) => (e ? strokesOf(e, fan[i] ?? e.fan) : 0));
    const hasMing = !!rf.ming;
    const w = hasMing && !missing.length ? wuge(strokes.slice(0, fu), strokes.slice(fu)) : null;
    const w94 = hasMing && !missing.length ? wugeB094(strokes.slice(0, fu), strokes.slice(fu)) : null;
    /** [五行, 依据] 或 null。 */
    const ziWxS = (i: number) => ziWxOf(data, chars[i], py.num[i] ?? '');
    const ziWx = (i: number) => ziWxS(i)?.[0] ?? null;
    const mingIdx = chars.map((_, i) => i).filter((i) => i >= fu);
    const bu = buWx(que, mingIdx.map(ziWx).filter(Boolean) as string[], w);
    // 补上的依据：哪个字属什么（按哪本书），哪一格属什么（第二轮试用 u3：「恒」标水像算错）
    const buWhy = [
      ...mingIdx.flatMap((i) => {
        const s = ziWxS(i);
        const sh = shapeWx(ents[i]);
        return s && bu.includes(s[0]) ? [`「${chars[i]}」属${s[0]}（按${s[1]}${sh && sh !== s[0] ? `；只看偏旁会算作${sh}，书中不这样算` : ''}）`] : [];
      }),
      ...(w ? (['ren', 'di', 'zong'] as const).filter((k) => bu.includes(wxOfNum(w[k]))).map((k) => `${GE.find((g) => g.k === k)!.name} ${w[k]} 属${wxOfNum(w[k])}`) : []),
    ];
    const yin = hasMing ? yinyunHints(rf.xing + rf.ming, py.num, fu, data.yy) : [];
    // 和知名人物同名、同音的，算作用字要留意的一条（第四轮 I-23：自填「李易峰」说「用字没问题」）
    const fame = hasMing ? famousOf(toJian(data.lib, rf.xing + rf.ming), py.num) : {};
    const yong = hasMing
      ? [...yongziHints(rf.xing, rf.ming, rf.gender, data.lib, data.yitizi, data.nannv), ...(fame.same ? [`和知名人物「${fame.same}」同名，叫起来容易被联想到，起名时最好避开`] : fame.sound ? [`读音和知名人物「${fame.sound}」相同或相近，叫起来容易被联想到`] : [])]
      : [];
    // 读音规则按普通话；繁体（多是港澳台）用户不因普通话读音扣分（第四轮 I-25）
    const putonghua = typeof document === 'undefined' || document.documentElement.lang !== 'zh-Hant';
    const combos = missingXing.length ? [] : goodCombos(strokes.slice(0, fu), rf.len === '1' ? 1 : 2, data.t81);
    // 名单不设上限，一批批往下翻，翻完为止（第三轮 I-16）；门槛不降
    const PER = 12;
    const shown = pz.slice(0, (page + 1) * PER);
    const left = pz.length - shown.length;
    const grade = (n: number) => gradeOf(n, data.t81);
    const sc = w ? sancaiOf(w, data.sancai) : null;
    const partial = !!bazi && !bazi.withTime;
    const describe = (text: string) => birthWording(text, partial);
    const verdict = w ? describe(nameVerdict({ grades: [w.ren, w.di, w.zong].map(grade), sancai: sc?.grade, yin: putonghua ? yin.length : 0, yong: yong.length, que, bu })) : '';
    const mineFav = hasMing && w ? favOf(data, rf.xing, rf.ming, py.num, py.mark, que, partial) : null;
    live = hasMing ? `${rf.xing}${rf.ming}：${verdict}` : `已配出 ${pz.length} 个名字`;
    const isFav = (name: string) => fav.some((x) => x.name === name);
    /** 粤拼与香港证件拼法（字库没有粤语读音的字就不给）；台湾的给注音与台湾护照拼法（第七轮 K10，x20）。 */
    const tw = localRegion() === 'TW';
    const twLine = (marks: string[]) => `注音 ${marks.map(zhuyin).join(' ')}；台湾护照拼法参考（威妥玛）${twPassport(marks.slice(0, fu), marks.slice(fu))}`;
    const yueLine = (cs: string[], marks: string[]) => {
      if (tw) return marks.length === cs.length ? twLine(marks) : '';
      const all = cs.map((c) => data.yue[data.lib.get(c)?.z ?? c]);
      if (all.some((x) => !x)) return '';
      const yue = all.map((x) => x.split(' ')[0]);
      return `粤语拼音 ${yue.join(' ')}；香港证件拼法参考 ${yue.map(hkSpell).join(' ')}`;
    };
    const pzList = pz.length ? (
      <>
        <p className="dj-lead">共 {pz.length} 个，已列出 {shown.length} 个。{stale ? '输入已改动，重新测算后再看名字。' : '喜欢的可以收藏，最多留 6 个并排比较。'}</p>
        <ul className="qm-pz">
          {shown.map((p, i) => {
            const zs = [...p.show];
            const how = buHow(p.fill, zs.map((z, k) => ({ z, wx: p.wx[k] })), p.w);
            const name = rf.xing + p.show;
            return (
              <li key={p.ming}>
                <p className="qm-pz-name"><span className="qm-rank">第 {i + 1}</span><b>{name}</b><span>{p.mark}</span></p>
                {/* 第四轮 I-12：粤拼与证件拼法只在繁体（多是港澳）显示，简体不显示 */}
                {yueLine([...rf.xing, ...p.ming], p.mark.split(' ')) && <p className="qm-yue">{yueLine([...rf.xing, ...p.ming], p.mark.split(' '))}</p>}
                {p.jin && <p className="dj-lead">读音和知名人物「{p.jin}」相同或相近，叫起来容易被联想到。</p>}
                <p className="qm-yi">{[...p.ming].map((c, k) => `${zs[k]}（${p.wx[k]}）：${data.ziyi[c] ?? ''}`).join('；')}</p>
                <p>人格 {p.w.ren}、地格 {p.w.di}、总格 {p.w.zong} 是吉数，三才{sancaiOf(p.w, data.sancai).grade}{que.length ? `；${describe(buSay(que, p.fill))}${how.length ? `（${how.join('，')}）` : ''}` : ''}</p>
                <p className="dj-share">
                  {/* 2026-12-14：免费的 1 次用过后，名单里的「看这个名字」也和上面的按钮一样换成开通（原来能绕过次数看任意名字） */}
                  {trial?.spent ? <button type="button" onClick={() => openAccount('join')}>开通会员看这个名字</button> : <button type="button" disabled={busy || stale} onClick={() => run({ ming: p.show }, true)}>看这个名字</button>}
                  <button type="button" aria-pressed={isFav(name)} onClick={() => toggleFav(name, () => favOf(data, rf.xing, p.show, [...py.num.slice(0, fu), ...[...p.ming].map(() => '')], p.mark.split(' '), que, partial))}>{isFav(name) ? '已收藏' : '收藏'}</button>
                </p>
              </li>
            );
          })}
        </ul>
        {left > 0 ? (
          <p className="dj-share"><button type="button" onClick={() => setPage(page + 1)}>再看 {Math.min(PER, left)} 个（还有 {left} 个）</button></p>
        ) : (
          <p className="dj-lead">条件都合得上的名字一共 {pz.length} 个，都列在这里了。{rf.len === '1' ? '想多看几个，可以改成两个字的名字。' : '也可以看下面的笔画建议自己挑字。'}</p>
        )}
        <p className="dj-lead">用字取自《易经与起名》《起名指南》的起名用字和现在常用的起名字，去掉生僻、老气、字义不宜作名和不合性别的字；笔画按康熙字典算，人格、地格、总格都是吉数，三才不凶，名字的字不和姓同一个声母，读音没有《起名指南》说的毛病{que.length ? '；能补上已知生辰中未见五行的排在前面，括号里写靠哪个字、哪一格补上' : ''}{rf.gender ? '' : '；没选男孩女孩，男名、女名和中性名轮流排'}。每个字后附五行和常用字义；五行大体按读音定，和按偏旁定的常不一样（如「峰」这里属水，按山字旁是土）。</p>
      </>
    ) : missingXing.length ? (
      <p className="dj-lead">字库里还没有「{missingXing.join('、')}」{theseZi(missingXing.length)}，配不了名字。</p>
    ) : (
      <p className="dj-lead">这个姓配{rf.len === '1' ? '单名' : '两个字的名字'}，找不到三才不凶、读音又顺的{rf.len === '1' ? '，可以改成两个字的名字再试' : ''}。</p>
    );
    const pzHead = <>帮你配名字<small>{rf.xing}姓 · {rf.gender ? `${rf.gender}孩` : '不分男女'} · 名取{rf.len === '1' ? '一' : '两'}个字</small></>;
    const candidates = hasMing && !ran.fromList ? (
      <details className="pro-card dj-fold">
        <summary>想换个名字看看？{rf.xing}姓的配名（{pz.length} 个）</summary>
        {pzList}
        <FoldEnd label="收起配名" />
      </details>
    ) : (
      <section className="pro-card">
        <h3>{pzHead}</h3>
        {/* fix16 E-14：「我家」有孩子的生日、这次没带入的，提醒一句 */}
        {!rf.date && jia.kids?.some((k) => k.birth) && <p className="dj-lead">还没用{jia.kids.filter((k) => k.birth).map((k) => k.name).join('、')}的生日：点上面「用{jia.kids.find((k) => k.birth)!.name}的生日」，会按出生日期{jia.kids.some((k) => k.birth && k.sex) ? '、按男孩女孩' : ''}配名字。</p>}
        {pzList}
      </section>
    );
    res = (
      <>
        <Spend input={rf} />
        {/* 2026-12-16 从表单挪来（表单里一填时刻就冒出来，下面整块跳） */}
        {rf.time && !rf.date && <p className="dj-scope">只填了出生时刻、没填出生日期，五行没法推算；要看五行，请补上出生日期再点「测算」。</p>}
        {bazi && (partial || rf.date > nowParts().date) && (
          <p className="dj-scope">{rf.date > nowParts().date && '按预产期试算，出生后请用实际生日核对。'}{partial && '没填出生时刻，只看年、月、日六个字。这里没出现的五行，时柱里可能有。'}</p>
        )}
        {!hasMing && candidates}
        {hasMing && (
          <section className="pro-card">
            <h3>{rf.xing}{rf.ming}<small>每个字的读音、繁体、笔画、五行和字义</small></h3>
            {verdict && <p className="dj-lead"><b>总的来看</b>：{verdict}</p>}
            {missing.length > 0 && <p className="alm-state is-error" role="alert">字库里还没有「{missing.join('、')}」{theseZi(missing.length)}，算不了笔画。这类生僻字，起名书都建议不用。</p>}
            <ul className="qm-zis">
              {chars.map((c, i) => {
                const e = ents[i];
                const wx = ziWx(i);
                const yi = i >= fu ? data.ziyi[e?.z ?? c] : undefined; // 字义表按简体收字
                return (
                  <li key={i}>
                    <b>{c}</b>
                    <span className="qm-py">{py.mark[i] ?? ''}{i < fu ? '（姓）' : ''}</span>
                    {e && (
                      <span>
                        {'繁体 '}
                        {/* 第四轮 I-16：只在简体字真有两种以上繁体写法时给选；填的就是繁体（黃、詠）或只有一种的，直接写 */}
                        {multiFan(c, e) && !(i < fu && c === '苏') ? (
                          <select value={fan[i] ?? e.fan} onChange={(ev) => setFan({ ...fan, [i]: ev.target.value })} aria-label={`「${c}」的繁体`}>
                            {/* 字库（Unihan）把简体本字也列作一种繁体写法（如「刘」「劉」），标明「不变」 */}
                            {/* 第五轮 I-27（w3）：姓先列常用的繁体（苏→蘇），不列「囌」这种只作别义的写法 */}
                            {e.fan_all!.filter((x) => x.z !== e.z && !(i < fu && x.z === '囌')).sort((a, b) => (i < fu ? Number(b.z === e.fan) - Number(a.z === e.fan) : 0)).map((x) => <option key={x.z} value={x.z}>{x.z}</option>)}
                          </select>
                        ) : c === e.z ? e.fan : c}
                      </span>
                    )}
                    {e && <span>{strokes[i]} 画</span>}
                    {wx && <span>五行属{wx}</span>}
                    {i >= fu && <span className="qm-yi">{yi ?? '字义请查字典'}</span>}
                  </li>
                );
              })}
            </ul>
            {chars.some((c, i) => multiFan(c, ents[i])) && <p className="dj-lead">有的简体字对应几个繁体字，笔画不同，请按名字里的意思选对繁体。</p>}
            {(() => {
              // 粤语拼音与香港证件拼法参考（第三轮 I-20②）：字库没有粤语读音的字就不显示
              // 台湾（时区或浏览器语言）给注音与台湾护照拼法，不给粤拼、香港证件拼法（第七轮 K10，x20）
              if (tw) return py.mark.length === chars.length ? <p className="dj-lead qm-yue">{twLine(py.mark)}（台湾护照外文姓名也可用汉语拼音、通用拼音等，以外交部领事事务局登记为准）。</p> : null;
              const all = chars.map((c, i) => data.yue[ents[i]?.z ?? c]);
              if (all.some((x) => !x)) return null;
              const yue = all.map((x) => x.split(' ')[0]);
              const multi = all.some((x) => x.includes(' '));
              return <p className="dj-lead qm-yue"><b>粤语拼音</b>：{yue.join(' ')}；<b>香港证件拼法参考</b>：{yue.map(hkSpell).join(' ')}（港府拼法没有统一规则，以入境处登记为准{multi ? '；有多音字，请自己确认读法' : ''}）。</p>;
            })()}
            <p className="dj-lead">笔画按起名书的规矩：用繁体字，偏旁按本字算（如「氵」按「水」算 4 画、「艹」按「艸」算 6 画），一到十按数目算。字的五行按《易经与起名》；这本书里没有的字，按《五行起名详解》，先看偏旁，偏旁定不了再看读音。《易经与起名》的字库大体按读音（声母）定五行，和常见网站按偏旁、字义定的常不一样：比如「李」常说属木（木子李），这本书按读音算作火。</p>
            {mineFav && (
              <div className="dj-share no-print">
                <button type="button" aria-pressed={isFav(mineFav.name)} onClick={() => toggleFav(mineFav.name, () => mineFav)}>{isFav(mineFav.name) ? '已收藏' : '收藏这个名字'}</button>
                <button type="button" onClick={() => shareCard({ tool: '起名', big: mineFav.name, sub: mineFav.mark, lines: [verdict, mineFav.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('；')].filter(Boolean), file: `起名-${mineFav.name}` })}>分享图片</button>
                <button type="button" onClick={async () => setShared(await copyWords([`起名：${mineFav.name}（${mineFav.mark}）`, verdict, `人格 ${mineFav.ren}、地格 ${mineFav.di}、总格 ${mineFav.zong}，三才${mineFav.sancai}`, `${location.origin}${location.pathname}#/tuisuan/qiming`].join('\n')))}>复制文字</button>
                {shared && <span role="status">{shared}</span>}
              </div>
            )}
          </section>
        )}
        {w && (
          <section className="pro-card">
            <h3>五格<small>吉凶和断语按《五行起名详解》</small></h3>
            <p className="dj-lead">五格是近代从日本传来的算法，古书里没有；《姓名判断术批判》认为凭笔画断吉凶没有根据，下面的断语看看就好。</p>
            <p className="dj-lead">把名字的笔画按固定方法加成五个数，每个数各有吉凶和五行（看个位：1、2 木，3、4 火，5、6 土，7、8 金，9、0 水）。前三个最要紧。</p>
            {chars.length === 4 && fu === 1 && <p className="dj-lead">四个字的名字，按《五行起名详解》的做法：前两个字当姓、后两个字当名来算。</p>}
            <ul className="qm-ge">
              {GE.map((g) => {
                const n = w[g.k];
                const gr = grade(n);
                return (
                  <li key={g.k} className={GRADE_CLASS[gr]}>
                    <p className="qm-ge-head"><b>{g.name}</b><span className="qm-num">{n}</span><span>属{wxOfNum(n)}</span><em>{gr}</em></p>
                    <p className="qm-ge-say">{g.say}</p>
                    <p>书中说这个数：{data.baihua[String(norm81(n))]}</p>
                  </li>
                );
              })}
            </ul>
            {w94 && (w94.ren !== w.ren || w94.di !== w.di) && (
              <p className="dj-lead">《宝宝起名实用宝典》对四字名另有算法：人格 {w94.ren}（{grade(w94.ren)}）、地格 {w94.di}（{grade(w94.di)}）、外格 {w94.wai}（{grade(w94.wai)}），两书不同，并列参看。</p>
            )}
          </section>
        )}
        {sc && w && (
          <section className="pro-card">
            <h3>三才<small>天格、人格、地格三者的五行配合；按{sc.src}</small></h3>
            <p className="qm-ge-head qm-sc"><b>{sc.wx.split('').join('、')}</b><span>{relWord(wxOfNum(w.tian), wxOfNum(w.ren))}；{relWord(wxOfNum(w.ren), wxOfNum(w.di))}</span><em className={GRADE_CLASS[sc.grade] ?? (sc.grade.includes('凶') ? 'is-xiong' : '')}>{sc.grade}</em></p>
            {/* 第四轮 I-31：半吉的断语也有「终流亡失败」这类话，同样加安抚；I-66：两书等级不同的并列 */}
            {sc.say && <p className="dj-lead">书中说：{sc.say}。</p>}
            {sc.alt && <p className="dj-lead">{sc.alt}，两书不同，并列参看。</p>}
            <p className="dj-lead">三才是把祖上（天格）、本人（人格）、前运（地格）连起来看，相生的顺、相克的不顺。《五行起名详解》《宝宝起名实用宝典》认为它不如人格、地格、总格要紧。</p>
          </section>
        )}
        {bazi && (
          <section className="pro-card">
            <h3>按出生时间看五行</h3>
            {/* 第六轮 I-10：填的是还没到的日子（预产期），说清只作参考、生了以后按真实生日再算；靠近交节的，月柱会变 */}
            {rf.date > nowParts().date && <p className="dj-lead"><b>这是预产期</b>：按预产期排的八字只作参考，预产期不等于生日，生了以后请按真实的出生日期、时刻再算一次。{jieNear(rf.date)}</p>}
            <p className="dj-lead">出生时间排出「{bazi.pillars.join(' ')}」{bazi.withTime ? '' : '（没填时刻，只看年、月、日，少算了一柱）'}，数每个字的五行：</p>
            <p className="qm-wx">{WX5.map((x) => <span key={x} className={bazi.count[x] === 0 ? 'is-que' : ''}>{x} {bazi.count[x]}</span>)}</p>
            {que.length ? (
              <p className="dj-lead">
                {partial ? '年月日六字中未见' : '缺'}{que.join('、')}。起名书的做法是用名字补上：用五行属{que.join('、')}的字（靠字补），或让人格、地格、总格属{que.join('、')}（靠格补）。
                {hasMing && w && `「${rf.ming}」${describe(buSay(que, bu))}${buWhy.length ? `：${buWhy.join('，')}` : ''}。`}
                配名字时，优先列出能补上的名字。
              </p>
            ) : (
              <p className="dj-lead">五行都有，不缺。《五行起名详解》《宝宝起名实用宝典》的例子说，五行齐全又平衡的不必专门补，笔画数吉利就好；两书还要看日主（出生那天的天干）强弱，偏强偏弱的另有补法，这一步要请懂行的人看完整八字。</p>
            )}
          </section>
        )}
        {(() => {
          // 生肖宜用部件（第三轮 I-17）：只列书中说的「宜用」作参考，不列忌、不筛名字
          const sxr = shengxiaoOf(rf.date, rf.time);
          const parts = sxr ? shengxiaoParts(sxr, data.sx.b095, data.sx.b094) : [];
          return parts.length > 0 && (
            <section className="pro-card">
              <h3>按生肖用字<small>属{sxr}</small></h3>
              <p className="dj-lead">起名书里说属{sxr}的，宜用含下面这些部件的字：</p>
              <ul className="dj-steps">{parts.map((p) => <li key={p.book}>{p.book}：{p.parts}</li>)}</ul>
              <p className="dj-lead">配名字时不按这个筛。《宝宝起名实用宝典》的作者自己也说，生肖法只看出生年，牵强附会，应以八字五行为主。</p>
            </section>
          );
        })()}
        {hasMing && (
          <section className="pro-card">
            <h3>读音<small>按普通话</small></h3>
            {!putonghua && yin.length > 0 && <p className="dj-lead">下面几条是按普通话说的；用粤语、闽南语叫名字的，不必因此改名，上面的总评也不算这几条。</p>}
            {yin.length ? <ul className="dj-steps">{yin.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="dj-lead">读起来顺口，没有发现《起名指南》提到的毛病。</p>}
            <p className="dj-lead">多音字、姓的特殊读法（如「单」作姓读 shàn）请自己确认。粤语读起来顺不顺，书里没有讲。</p>
          </section>
        )}
        {hasMing && (
          <section className="pro-card">
            <h3>用字</h3>
            {yong.length ? <ul className="dj-steps">{yong.map((x) => { const [a, b] = x.split(/(?<=规范简化字)(?=「)/); return <li key={x} className={b ? 'qm-dalu' : undefined}>{a}{b && <span data-nofan>{b}</span>}</li>; })}</ul> : <p className="dj-lead">没有发现《起名指南》提到的用字问题。</p>}
          </section>
        )}
        {hasMing && candidates}
        {combos.length > 0 && (() => {
          // 自己挑字的建议（创始人 2026-12-07：建议笔画、偏旁、五行，多方考虑）：笔画组合按三才、天格外格排，每组举出可用的字
          const xs = strokes.slice(0, fu);
          // 和姓同一个声母的字不举（第二轮试用「陈婵」「刘柳」）
          const xingIni = new Set(py.num.slice(0, fu).map(iniOf).filter(Boolean));
          const eg = (n: number) => ran.pool.filter((p) => p.n === n && !xingIni.has(iniOf(p.py))).sort((a, b) => Number(que.includes(b.wx)) - Number(que.includes(a.wx))).slice(0, 6);
          const rankC = combos
            .map((c) => {
              const w2 = wuge(xs, c)!;
              const sc = sancaiOf(w2, data.sancai);
              // 每个位置都有可选的字的排前，再看三才、天格外格
              return { c, sc, r: SANCAI_RANK[sc.grade] ?? 0, k: (c.every((n) => eg(n).length) ? 100 : 0) + (SANCAI_RANK[sc.grade] ?? 0) * 10 + [w2.tian, w2.wai].filter((n) => gradeOf(n, data.t81) === '吉').length };
            })
            .filter((x) => x.r > SANCAI_RANK.半凶) // 三才凶、半凶的笔画不建议
            .sort((a, b) => b.k - a.k)
            .slice(0, 6);
          if (!rankC.length) return null;
          const RAD: Record<string, string> = { 木: '木、艹（草字头）', 火: '火、日', 土: '土、山', 金: '金（钅）、刀', 水: '氵（三点水）、雨' };
          return (
            <section className="pro-card">
              <h3>自己挑字的建议<small>笔画、五行、偏旁、读音</small></h3>
              <p className="dj-lead"><b>一、笔画</b>：名的{rf.len === '1' ? '这个字' : '两个字'}按下面的笔画挑（按繁体、偏旁还原数），人格、地格、总格都是吉数，越靠前三才越好。</p>
              <ul className="qm-advice">
                {rankC.map(({ c, sc }) => (
                  <li key={c.join('-')}>
                    <p><b>{c.map((n, i) => `${rf.len === '1' ? '' : i === 0 ? '第一字 ' : '第二字 '}${n} 画`).join('，')}</b><span className="qm-sc-g">三才{sc.grade}</span></p>
                    {c.map((n, i) => {
                      const zs = eg(n);
                      return zs.length ? <p key={i} className="qm-eg">{rf.len === '1' ? '' : i === 0 ? '第一字' : '第二字'}可选：{zs.map((z) => <Fragment key={z.z}><span className={que.includes(z.wx) ? 'is-bu' : ''}>{z.z}<small>·{z.wx}</small></span>{' '}</Fragment>)}</p> : null;
                    })}
                  </li>
                ))}
              </ul>
              <p className="dj-lead"><b>二、五行与偏旁</b>：{que.length ? `${partial ? '年月日六字中未见' : '八字缺'}${que.join('、')}，名字里最好有五行属${que.join('、')}的字；常见偏旁是${que.map((q) => RAD[q]).join('；')}。上面标了颜色的字就是能补上的。` : bazi ? '已知的生辰里五行都有，可以按喜欢的字义挑。' : '填上出生日期，还能按五行挑字。'}</p>
              <p className="dj-lead"><b>三、读音</b>：名的声调最好和姓不同，三个字不要同一个声调；最后一个字最好响亮（如 ang、ong、an、ing 这类韵），不用第三声；避开和姓声母相同的字。（《起名指南》）</p>
              <p className="dj-lead"><b>四、字义</b>：挑意思好、好认好写、不生僻的字；男孩女孩用字各有习惯，太硬或太柔的字不要配在一起。</p>
            </section>
          );
        })()}
        <Explain title="这是什么方法" fold>
          <p>五格（天格、人格、地格、外格、总格）和 81 数是近代起名书的通行做法，书中考证源出日本，后来在台湾流行，不是古书里的方法。这里的算法取《五行起名详解》《姓名判断术批判》《宝宝起名实用宝典》三本书一致的部分；81 数的吉凶和断语用《五行起名详解》的表。读音和用字的提醒出自《起名指南》（从语言、规范字角度讲起名）；配名字用的字出自《易经与起名》的六十四卦起名用字和《起名指南》的男女用字，字的五行按《易经与起名》。</p>
        </Explain>
      </>
    );
  }
  // 收藏的名字不必先点「测算」才看得到（第四轮 I-50）：字表取到了就列
  const favGrade = (n: number) => (data && data !== 'net' ? gradeOf(n, data.t81) : '');
  const favSec = fav.length > 0 && data && data !== 'net' && (
          <section className="pro-card">
            <h3>收藏的名字<small>并排比较；只存在这台设备上，最多 6 个</small></h3>
            <div className="qm-cmp" style={{ overflowX: 'auto' }}>
              <table className="dj-zx">
                <tbody>
                  <tr><th scope="row">名字</th>{fav.map((f) => <td key={f.name}><b>{f.name}</b></td>)}</tr>
                  <tr><th scope="row">读音</th>{fav.map((f) => <td key={f.name}>{f.mark}</td>)}</tr>
                  <tr><th scope="row">笔画</th>{fav.map((f) => <td key={f.name}>{f.zis.map((z) => z.n).join('、')}</td>)}</tr>
                  <tr><th scope="row">五行</th>{fav.map((f) => <td key={f.name}>{f.zis.map((z) => `${z.z}${z.wx}`).join(' ')}</td>)}</tr>
                  <tr><th scope="row">字义</th>{fav.map((f) => <td key={f.name}>{f.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('；')}</td>)}</tr>
                  <tr><th scope="row">人格 地格 总格</th>{fav.map((f) => <td key={f.name}>{[f.ren, f.di, f.zong].map((n) => `${n}${favGrade(n)}`).join('、')}</td>)}</tr>
                  <tr><th scope="row">三才</th>{fav.map((f) => <td key={f.name}>{f.sancai}</td>)}</tr>
                  {fav.some((f) => f.bu) && <tr><th scope="row">补五行</th>{fav.map((f) => <td key={f.name}>{f.bu}</td>)}</tr>}
                  <tr className="no-print"><th scope="row"></th>{fav.map((f) => <td key={f.name}><button type="button" className="qm-cmp-del" style={{ minHeight: 44, padding: "0 14px" }} onClick={() => saveFav(fav.filter((x) => x.name !== f.name))}>移除</button></td>)}</tr>
                </tbody>
              </table>
            </div>
            <div className="dj-share no-print">
              <button type="button" onClick={() => shareCard({ tool: '起名 · 收藏的名字', big: fav.map((f) => f.name).join('  '), lines: fav.map((f) => `${f.name}（${f.mark}）：人格 ${f.ren}、地格 ${f.di}、总格 ${f.zong}，三才${f.sancai}${f.zis.some((z) => z.yi) ? `；${f.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('，')}` : ''}`), file: '起名-收藏' })}>分享图片</button>
              <button type="button" onClick={async () => setFavCopied(await copyWords(['起名 · 收藏的名字', ...fav.map((f) => `${f.name}（${f.mark}）：人格 ${f.ren}、地格 ${f.di}、总格 ${f.zong}，三才${f.sancai}`), `${location.origin}${location.pathname}#/tuisuan/qiming`].join('\n')))}>复制文字</button>
              {favCopied && <span role="status">{favCopied}</span>}
            </div>
          </section>
        
  );
  const sx = shengxiaoOf(form.date, form.time);
  return (
    <div className="dj-tool">
      <Form
        title="名字"
        onRun={() => run()}
        busy={busy}
        stale={stale}
        lead={<><b>帮我起名</b>只填姓，复姓填两个字。<b>看已有名字</b>，姓和名分开填。</>}
        note="只在这台设备上计算，姓名和生日都不上传。"
      >
        <Bad at={at('xing')}><label>姓<input value={form.xing} onChange={(e) => set({ xing: e.target.value })} placeholder="如：张、欧阳" maxLength={6} /></label></Bad>
        <Bad at={at('ming')}><label>名（可空）<input value={form.ming} onChange={(e) => set({ ming: e.target.value })} placeholder="如：浩然" maxLength={6} /></label></Bad>
        <label>男孩还是女孩
          <select value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
            <option value="">不分</option>
            <option value="男">男孩</option>
            <option value="女">女孩</option>
          </select>
        </label>
        <label>配名的字数（不含姓）
          <select value={form.len} onChange={(e) => set({ len: e.target.value })}>
            <option value="2">两个字</option>
            <option value="1">一个字</option>
          </select>
        </label>
        <Bad at={at('date')}><label>出生日期（公历，可空）<Hint>生肖按立春分，立春前出生的算上一年的生肖。</Hint><input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} extra={sx ? `，属${sx}` : ''} /></label></Bad>
        {/* 存了几套「我家」：可以切到有孩子的那一套（第四轮 I-51） */}
        <SetPick />
        {/* 「我家」填了孩子生日：一键带入（D-0019 第 13 条） */}
        {jia.kids?.some((k) => k.birth) && <p className="dj-share pro-wide">{jia.kids.filter((k) => k.birth).map((k) => <button key={k.name + k.birth} type="button" onClick={() => set({ date: k.birth, gender: k.sex ?? '', time: k.time ?? '' })}>用{k.name}的生日{k.sex || k.time ? `（含${[k.sex && '性别', k.time && '时刻'].filter(Boolean).join('、')}）` : ''}</button>)}</p>}
        <label>出生时刻（可空）<Hint>时刻不清楚可以留空，五行只数年、月、日六个字。</Hint><input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <BadTime t={form.time} />
      </Form>
      <Live say={live} />
      <div ref={resRef} tabIndex={-1} className="dj-result">
        {res}
      </div>
      {favSec}
    </div>
  );
}

/** 存了几套「我家」时，在工具里也能切（第四轮 I-28：坐向只列这一套的「家」；I-51：起名切到没有孩子的那套就换不回来）。 */
function SetPick() {
  const [store, update] = useJiaStore();
  const whereNote = useWhereSwitchNote(store); // D-0024 第 25 点
  if (store.sets.length < 2) return null;
  return (
    <p className="alm-place-pick pro-wide" role="group" aria-label="按哪一套资料看">
      哪一套：
      {store.sets.map((x, i) => <button key={i} type="button" aria-pressed={i === store.cur} onClick={() => update((s) => pickSet(s, i))}>{x.name}</button>)}
      {whereNote && <small className="alm-jia-small" role="status">{whereNote}</small>}
    </p>
  );
}

/**
 * 免费试用的一句说明（第六轮 I-05：原来页顶写「可以免费用 1 次」、按钮旁又写「已经用过了」，两句同时在）：
 * 只在这里说一次，随用没用过换掉；用过后输入框锁住、留着那次填的（I-02）。
 */
export function trialNote(id: string, used: boolean, saved: boolean, runLabel: string): string {
  if (DAILY_TOOLS.has(id)) return used ? `今天的免费解梦已经用过了${saved ? '，下面是那次的结果' : ''}，明天可以再解一次；会员有效期内可重复使用。` : `解梦每天可以免费用 1 次，点「${runLabel}」解出结果才算用过；会员有效期内可重复使用。`;
  if (!used && toolRetry(id)) return `免费的 1 次已经排过了；日子填错的，可以改好再点「${runLabel}」重排一次，之后就要开通会员。`;
  return used ? `这一项的免费 1 次已经用过了${saved ? '，下面是那次填的和算出的结果' : ''}；会员有效期内可重复使用。` : `这一项可以免费用 1 次，点「${runLabel}」算出结果才算用过，结果会留在这台设备上${RETRY_TOOLS.has(id) ? '；日子填错了还能改一次' : ''}；会员有效期内可重复使用。`;
}

/** trial：免费用户用可试的一项（D-0021 第 26 点）；spent：进页面时已经试过。 */
export default function Tools({ id, trial, spent, runLabel = '测算' }: { id: string; trial?: boolean; spent?: boolean; runLabel?: string }) {
  const [used, setUsed] = useState(!!spent);
  const [saved, setSaved] = useState(() => (spent || toolRetry(id) ? toolSaved(id) : undefined));
  // 第十轮 I-30：同页刚用掉的那次也记下（按哪一套算的），同页切到别的一套时才说得出结果在哪一套
  // fix16 E-22：做七排期第一次算出后还能改一次，第二次算出才锁
  const [store] = useJiaStore();
  if (!trial) return <ToolOf id={id} />;
  // 第六轮 I-30：坐向那次是按别的一套算的，结果不在下面，页顶不说「下面是你那次算的结果」
  const below = used && (saved !== undefined || !spent) && !(id === 'zuoxiang' && zxOtherSet(saved, store.sets[store.cur] ?? {}));
  const ctx: Trial = { spent: used, saved, note: trialNote(id, used, below, runLabel), spend: (input) => (markToolTried(id, input), setUsed(toolTried(id)), setSaved(input)) };
  return (
    <TrialCtx.Provider value={ctx}>
      {used && <p className="alm-state" role="note">{ctx.note}</p>}
      <ToolOf id={id} />
    </TrialCtx.Provider>
  );
}
function ToolOf({ id }: { id: string }) {
  const [store] = useJiaStore();
  // 坐向工具换一套「我家」就重新带入（朝向、生日都按新的一套）；起名只用孩子生日按钮，不必重来
  if (id === 'qiming') return <QimingTool />;
  if (id === 'zuoxiang') return <ZuoxiangTool key={store.cur} />;
  if (id === 'jiemeng') return <DreamTool />;
  if (id === 'riqi') return <DayTool />;
  if (id === 'nianjing') return <YearTool />;
  if (id === 'zuoqi') return <ZuoqiTool />;
  if (id === 'menshui') return <MenshuiTool />;
  if (id === 'xiaoliuren') return <XiaoliurenTool />;
  if (id === 'zhanyan') return <ZhanyanTool />;
  if (id === 'shendan') return <ShendanTool />;
  if (id === 'chuxing') return <ChuxingTool />;
  if (id === 'yingqin') return <YingqinTool />;
  if (id === 'wenchang') return <WenchangTool />;
  if (id === 'suyao') return <SuyaoTool />;
  if (id === 'guansha') return <GuanshaTool />;
  if (id === 'anzao') return <AnzaoTool />;
  if (id === 'xiufang') return <XiufangTool />;
  if (id === 'donggong') return <DonggongTool />;
  if (id === 'benming') return <BenmingTool />;
  return <HehunTool />;
}
