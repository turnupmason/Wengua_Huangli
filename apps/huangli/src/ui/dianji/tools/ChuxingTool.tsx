/**
 * 推算「出行看日子」：选日子（默认今天）、时刻与要去的方向（都可空）。结果先给一句结论（这天宜不宜出门、往哪边走更顺、几点出发），
 * 再一张八方图；《玉匣记》出行图与诸忌、鹤神、太白、日游神、日家八门、十二时都收在「展开」里。逻辑在 domain/chuxing.ts。
 */
import { useEffect, useState, type ReactNode } from 'react';
import { squeeze, tidy, tidyWords } from '../../tidy';
import { CompassGo } from '../../CompassGo';
import { ZhDate } from '../../JiaParts';
import type { Chuxing, Fang } from '../../../domain/chuxing';
import type { GoDay } from '../../../domain/goodHours';
import type { TripWay } from '../../../domain/tripWay';
import { ZHI, dayGz } from '../../../domain/ganzhi';
import { Answer, More, OpenMore, Tag, Todo, type Tone } from '../answer';
import './Chuxing.css';
import { Bad, BadTime, Form, Live, ShareBar, Spend, ZHI_HOUR, nowParts, okTime, split, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, TimeZh, useRun } from '../toolKit';
import { useNetOnce, useRemote } from '../../shell';
import { EVE_LATE, eveLate } from '../../../domain/callHome';
import { noHourSay, roadHour, roadSay, worstOr } from '../../../domain/eventSay';
import { useOften } from '../../useOften';
import { cnDate, late } from '../toolBase';
import { useJia } from '../../../services/jia';
import { fetchLeaf, fetchZiliao } from '../../../services/api';
import { nowClock } from '../../../domain/almanacShared';
import { openDates } from '../../../services/picked';
import { FANG8 } from '../../../domain/compass';
import { goAt, readDrive } from '../../../services/drive';
import { hitsZhi } from '../../../services/hitsZhi';
import { atPlate, clearOf, clockOf, goSay, inHours } from '../../../domain/drive';
import { hoursFor } from '../../../services/hours';
import { DateBox } from '../../DateBox';

// 时辰、过年前后这些说法也是出结果才用：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const hrs = late(() => Promise.all([import('../../../domain/nearBest'), import('../../../domain/goodHours'), import('../../../domain/hourSay'), import('../../../services/ahead') /* 带历法库，出结果再下 */]).then(([a, b, c, { aheadDay, busyDays }]) => ({ ...a, ...b, ...c, aheadDay, busyDays })));

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/chuxing'));

const words = late(() => import('./chuxingWords'));

type F = { date: string; time: string; fang: '' | Fang };
const HH: Record<string, string> = { 黄道: '黄道日，宜出行', 黑道: '黑道日，不宜出行', 可用: '可以出行', 不当: '不宜出行' };
const zhiOfTime = (t: string) => ZHI[Math.floor((split('2000-01-01', t).hh + 1) / 2) % 12];
const inPlace = (x: string) => (x.startsWith('在') ? x : `在${x}`);
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 大字、分享里的日子：不是今年的带年份。 */
const dayOfYear = (d: string) => `${d.slice(0, 4) === nowParts().date.slice(0, 4) ? '' : `${d.slice(0, 4)}年`}${md(d)}`;
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 「不宜」和安灶、修房、动工的「不宜」「别动」同一个红底；只是讲究，图上面那句话说了。 */
const TONE: Record<string, Tone> = { 宜: 'ji', 平: 'ping', 不宜: 'xiong' };
/** 第八轮 D-0035 F32：大字照「选日子 › 出行」这一天的等级（和今日页常看的「出行」同一份），出行专书放下面作另一说。 */
const TIER_V: Record<string, '宜' | '平' | '不宜'> = { 上吉: '宜', 次吉: '宜', 平: '平', 凶: '不宜', 大凶: '不宜' };
/** 专书说法一行：写实数，不把「一样说好、别的没说」说成「都说好」（z13-B5）。 */
export function bookSay(good: string[], bad: string[]): string {
  if (!good.length && !bad.length) return '没有特别的说法';
  if (!bad.length) return good.length === 1 ? '只有一样说好' : '说到的几样都说好';
  if (!good.length) return bad.length === 1 ? '只有一样说不好' : '说到的几样都说不好';
  return '有说好的，也有说不好的';
}
/** 结论里的时辰：每个「辰时 7–9 点」不在中间断行。 */
const hourList = (zs: string[]) => zs.map((z, i) => <span key={z} className="cx-nw">{tidy(`${hrs.now!.PERIOD[z]}${i < zs.length - 1 ? '、' : ''}`)}</span>);
/** 「卯时、戌时」。 */
const shiList = (zs: Iterable<string>) => [...zs].map((z) => `${z}时`).join('、');
/** 方向宜不宜的缘由，白话一句（fangTag 的 why）。 */
const whySay = (w: string) =>
  w === '鹤神在这边' ? '鹤神（每天换一边）在这边，别迎着走'
  : w === '太白在这边' ? '太白（每天换一边）在这边，别迎着走'
  : w === '这天忌往这边' ? '《碧玉经》说这天别往这边去'
  : w === '景门，两说' ? '这天是景门，一说顺，一说要防盗'
  : /^.门$/.test(w) ? `这天是${w}，${calc.now!.MEN_JI.has(w[0]) ? '顺' : '不顺'}`
  : /^.时忌这边$/.test(w) ? `${hrs.now!.PERIOD[w[0]]}出发，不宜往这边`
  : w;

/** 八方九宫格（上北下南、左西右东，从出发的地方看）；样式借房子平面图那一套（PlanGrid 是房子二十四山，这里只要八方）。 */
const GRID: (Fang | '')[] = ['西北', '正北', '东北', '正西', '', '正东', '西南', '正南', '东南'];
function Compass({ res }: { res: Chuxing }) {
  return (
    <figure className="dj-plan9 cx-plan">
      <div className="dj-plan9-grid" role="table" aria-label="这天八个方向宜不宜">
        {GRID.map((f) => {
          if (!f) return <div key="c" className="dj-plan9-c" role="row"><span role="cell">你在这里</span></div>;
          const t = calc.now!.fangTag(res, f);
          // 第十轮 p04-8 p07-7：格子只留宜／平／不宜，门名、神名收进「各方向为什么宜、不宜」（「开门 不宜」「死门」没解释，吓人）
          return (
            <div key={f} role="row">
              <b role="rowheader">{tidy(f)}</b>
              <span role="cell"><Tag tone={TONE[t.v]}>{t.v}</Tag></span>
            </div>
          );
        })}
      </div>
      <figcaption>{tidy(`上北下南、左西右东，从你出发的地方看。`)}{/* 通读 A67：八门是什么，上面「结果里的词」和下面「日家八门」已说 */}</figcaption>
    </figure>
  );
}

export default function ChuxingTool() {
  const now = nowParts();
  // 选日子里定了哪天出门的，自动带入，也不再叫他另挑（r08-31-2）
  const [trips] = useState(() => openDates(now.date).filter((x) => x.event === 'chuxing').map((x) => x.date)), fixedTrip = trips[0];
  const [form, setForm] = useDraft<F>('chuxing', useSaved<F>() ?? { date: fixedTrip ?? now.date /* p04-N6：多半就是问今天，一打开就填好；免费的当天随便改，不怕用掉在今天 */, time: (fixedTrip && goAt(fixedTrip)) || '' /* 定日卡上填过几点走的一起带来（r07e-4） */, fang: '' }, '', undefined, fixedTrip ? undefined : { date: now.date });
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Chuxing | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const [jia] = useJia();
  // 和今日页「出远门」、常看的「出行」同一份等级（免费也能取）
  const often = useOften(ran?.date ?? '', ran ? ['chuxing'] : [], 1);
  const tier = ran ? often.tierOn('chuxing') : undefined;
  // 第三十批：选日子的结论取不到（断网）就说取不到，不拿出行专书的说法顶在大字上
  const off = !tier && often.failed, [again, setAgain] = useState(0);
  useNetOnce(!!ran && off && Error(), 0); // 结果里说了没连上，页头那句就收着
  // 已经过去的日子不再叫人改期，也不推荐日子
  const past = !!ran && ran.date < now.date;
  // 这天逢杨公忌、四离四绝（老说法忌出远门）
  const shyOf = (d: string) => words.now!.shyDay(d).slice(0, 3).replace('（', ''), yang = ran && words.now ? shyOf(ran.date) : '';
  // 第十一轮 r22-1：不是好日子的，顺手给往后半个月里最近的好日子（同一份等级），不用一天天试；逢忌的也给一天不逢的
  const more = !!tier && (!/吉/.test(tier.tier) || !!yang) && !!ran && !past && ran.date < '2099-12-01';
  const next1 = useOften(more ? addDay(ran.date, 1) : '', more ? ['chuxing'] : []);
  const next2 = useOften(more ? addDay(ran.date, 9) : '', more ? ['chuxing'] : []);
  // 除夕到初三、冲「你」的那天不叫人改过去：和选日子、首页推的同一天（D-0047 第 130 条）
  const hit = hitsZhi('chuxing', now.date), busy = more ? hrs.now!.busyDays(now.date) : [] /* 已经定了面试、签约的那天也不叫人改过去（32k-1） */, skip = (d: string) => hrs.now!.yearEnd('', d) || dayGz(d)[1] === hit || busy.includes(d);
  // 往后哪天：和首页小格、选日子那张卡同一处（32k-1）
  const aheadQ = useRemote(more ? `tripahead:${ran.date}:${busy}:${JSON.stringify(jia)}` : null, () => hrs.now!.aheadDay(now.date, 'chuxing', jia, addDay(ran!.date, 1))), aheadR = aheadQ.data;
  // 赶着走的，前面最近的也看（r22-A）；离今天不到 8 天的，从明天找起：叫人改到今天，来不及
  const back0 = ran ? [addDay(ran.date, -8), addDay(now.date, 1)].sort()[1] : '', canBack = more && !!ran && back0 < ran.date, back = useOften(canBack ? back0 : '', canBack ? ['chuxing'] : []);
  const seen = more && (aheadQ.dataKey !== null || !!aheadQ.error) && !aheadQ.loading && (!canBack || !!back.ok || back.failed); // 前后都看过了，才说「近处没有」
  // 能改到哪几天：凶日给能走的，「平」的只给好日子（太远的不提）；这天逢忌的，只给一样好、又不逢忌的近几天。不逢忌的在先，再看好坏，再看近不近
  const lvOf = (t: string) => (/吉/.test(t) ? 2 : /平/.test(t) ? 1 : 0), lv0 = lvOf(tier?.tier ?? '');
  const swap = (d: string, t: string) => ({ d, t, n: (Date.parse(d) - Date.parse(ran!.date)) / 864e5, shy: shyOf(d) });
  type Swap = ReturnType<typeof swap>;
  const fit = (x: Swap) => lvOf(x.t) > 0 && (yang && lv0 ? !x.shy && lvOf(x.t) >= lv0 && x.n <= 7 : lv0 ? !x.shy && lvOf(x.t) > lv0 && x.n <= 16 : true);
  const shyLast = (a: Swap, b: Swap) => Number(b.n <= 16) - Number(a.n <= 16) || Number(!!a.shy) - Number(!!b.shy);
  const fwd = !more ? [] : (aheadR?.best?.after ? [aheadR.best, aheadR] : [aheadR, aheadR?.best]).flatMap((x) => (x ? [swap(x.d, x.t)] : [])).filter(fit).sort(shyLast);
  const bwd = Array.from({ length: canBack ? 8 : 0 }, (_, k) => ({ d: addDay(back0, k), x: back.tierOn('chuxing', k) })).flatMap(({ d, x }) => (x && d < ran!.date && !x.none && !skip(d) ? [swap(d, x.tier)] : [])).filter((x) => fit(x) && !x.shy).sort((a, b) => lvOf(b.t) - lvOf(a.t) || b.n - a.n);
  const [to, other] = [fwd[0], bwd[0]].filter((x) => !!x).sort((a, b) => shyLast(a, b) || lvOf(b.t) - lvOf(a.t) || Math.abs(a.n) - Math.abs(b.n));
  const swapSay = (x: Swap) => `${md(x.d)}（${x.t}）`, better = to && lvOf(to.t) < 2 ? fwd.find((x) => x !== to && !x.shy && lvOf(x.t) > 1 && x.n <= 16) : undefined;
  // 叫人改到的那天自己也逢忌：近处没有别的了，直说；另一头的只在不逢忌、不太远时补一句
  const toSay = !to ? '' : `${to.shy ? `近处只有${md(to.d)}能改，那天也逢${to.shy}，介意的再往后挑。` : ''}${better ? `更好的是${swapSay(better)}。` : ''}${other && !other.shy && other.n <= 16 ? `${swapSay(other)}也可以。` : ''}`;
  // 逢忌的这天：近处有一样好、不逢的就说是哪天，没有的不劝人换
  const yangSay = to ? `没定的可以换到${swapSay(to)}` : seen && !aheadQ.error && !back.failed ? '近处没有更合适的，照常走就好' : ''; // 没查到的不说「没有」
  // 除夕本身能走的，单说一句：赶着回家的走那天，和选日子同一句（r22b-1）
  const eve = (() => { for (let k = 0; more && k < 16; k++) { const d = addDay(ran.date, k + 1), t = (k < 8 ? next1 : next2).tierOn('chuxing', k % 8); if (t && !t.none && /吉/.test(t.tier) && hrs.now!.yearEnd('', d) && !hrs.now!.yearEnd('', addDay(d, -1))) return dayGz(d)[1] === hit ? '' : md(d); /* 除夕正好冲你的不说「也是好日子」 */ } return ''; })();
  // 几点出门：和定好日子那张卡、前一晚的提醒同一句（homePlan bestHour），避开几点和今日页时辰盘「长途避」同一份（goodHours v），这里不另挑（r07-N1、r08-N1）
  // 选了方向的，那个钟点书上说不宜往那边，就在同一张盘里另挑（tripWay）；next：填了 23 点以后走的，子时算第二天的，看第二天那张盘
  const [hl, setHl] = useState<{ ran: F; say?: string; v?: string; w?: string; no?: string; go?: GoDay; next?: GoDay; way?: TripWay } | null>(null);
  // 第十轮 p27-5：这天忌栏另有「出行」的，和今日页说同一句
  const [ji, setJi] = useState<{ date: string; no: boolean } | null>(null);
  useEffect(() => {
    if (!ran) return;
    let live = true;
    fetchLeaf(ran.date).then((l) => { if (live) setJi({ date: ran.date, no: words.now!.noTravel(l.ji) }); }, () => {});
    return () => { live = false; };
  }, [ran?.date]);
  useEffect(() => {
    if (!ran) return;
    let live = true;
    const d = ran.date, now = nowClock();
    const h = d === now.day ? now.h : undefined, plate = (x: string, at?: number) => fetchZiliao(x).then((z) => { const offs = hoursFor(z.hours, jia).off, off = new Set(offs.map((o) => o.zhi)); return { hours: z.hours, off, who: Object.fromEntries(offs.map((o) => [o.zhi, o.who])), go: hrs.now!.goDay(z.hours, offs), ...(({ w, no, out }) => ({ v: out, w, no }))(hrs.now!.goodHours(z.hours, off, at)) }; });
    Promise.all([words.now!.bestHour('chuxing', '出远门', d), plate(d, h), ran.time >= '23:00' ? plate(addDay(d, 1)).then((x) => x.go, () => undefined) : undefined])
      .then(([say, { hours, off, who, v, w, no, go }, next]) => { const way = words.now!.tripWay(h !== undefined && /^钟点挑/.test(say) && Number(/–(\d+) 点/.exec(say)?.[1] ?? 24) <= h ? `今天的好时辰已经过了${v ? '' : `，${roadHour(v)}`}` : say, hours, off, ran.fang, h, who); return { say: way.say, v, w, no, go, next, way }; }, () => ({}))
      .then((x) => { if (live) setHl({ ran, ...x }); });
    return () => { live = false; };
  }, [ran, jia, again]);
  const run = useRun([hrs, calc, words], () => {
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '先选出门的日子。');
    }
    ok();
    setRan(form);
    setRes(calc.now!.chuxing(form.date, okTime(form.time) ? zhiOfTime(form.time) : undefined));
  });
  useReplay(run);
  return (
    <div className="dj-tool">
      <Form
        title="哪天出门"
        runLabel="看出行"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && [cnDate(ran.date), okTime(ran.time) && `${ran.time} 出发`, ran.fang && `往${ran.fang}`].filter(Boolean).join('，')}
        /* 设计复审 g5-20：按钮下的注是写给做页面的人看的（大字和哪里同一等级），结果里已说，删去 */
      >
        <Bad at={at('date')}><label>出门日子（公历）<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <div className="dj-2col pro-wide">
        <label>几点出发（选填）<DateBox type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /><TimeZh t={form.time} /></label>
        <label>往哪边去（选填）
          <select value={form.fang} onChange={(e) => set({ fang: e.target.value as F['fang'] })}>
            <option value="">不选</option>
            {FANG8.map((f) => <option key={f} value={f}>往{f}</option>)}
          </select>
        </label>
        </div>
        <BadTime t={form.time} />
      </Form>
      <Live say={res ? (tier ? `这天出行${tier.tier}` : off ? '这天出行的结论没取到' : '') : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && words.now && (() => {
          const { dayOnly, flatGo, goodSay, noFlat, shaOf } = words.now;
          const { v: bookV, good, bad } = calc.now!.dayVerdict(res);
          // 选日子的等级还没取到（断网、慢网）时，先按专书说，并写明
          const v = tier ? TIER_V[tier.tier] ?? '平' : bookV, gui = !!tier?.wg?.includes('归忌');
          const runZhi = okTime(ran.time) && ran.time ? zhiOfTime(ran.time) : '';
          const hlOk = hl?.ran === ran, way0 = hlOk ? hl.way : undefined, way = way0?.calm && tier?.only ? { ...way0, say: '', zs: [] } : way0, zs = way?.zs ?? [], say = way ? way.say : hlOk ? hl.say : undefined;
          const pickLine = say && !/避开|几点上路/.test(say) /* 白天没有好钟点的只说避开哪几点（32j-1） */ ? say.replace(/^钟点挑/, '') : undefined, only = tier && !past && !/^今天/.test(say ?? '') /* 今天的好时辰过了，另有一句 */ && /^只有 .+点能用$/.test(tier.only ?? '') ? tier.only! : '', onlySay = dayOnly(only) /* 和选日子同一句：夜里那段也「大吉」，光写「只有」就打架了（盲审三 t25f-3） */, free = pickLine ? clearOf(hl?.no, pickLine, hl?.go) : undefined, avoid = free ? free.no : hl?.v /* 挑了好钟点的，凶的、冲他的也一起列（盲审七 y06m-3） */, no = onlySay || (hlOk ? [avoid && `避开 ${avoid}`, free?.hit].filter(Boolean).join('；') : '') /* 白天只有一两段能用的，和选日子同一句，不说「避开」（盲审二 s19m-4） */;
          const plate = hlOk ? atPlate(ran.time, hl.go, hl.next) : undefined, one = !!only && !only.includes('、');
          // 方向照荐的那个钟点（填了几点走的照他填的）看：大字下、方向图、各方向、分享都用这一份
          const r = res.hour || !zs.length ? res : { ...res, hour: zs.join('') }, ready = !!res.hour || past || hlOk;
          const fine = FANG8.filter((f) => calc.now!.fangTag(r, f).v !== '不宜'); // 四个凶门总在，不宜的方向至少四个
          const shiJi = r.hour ? FANG8.filter((f) => ((xs) => xs.includes('吉') && !xs.includes('凶'))([...r.hour!].map((z) => calc.now!.shiFang(z, f)))) : []; // 下面那张表里这个时辰写着吉的（盲审三 t25f-4）
          const sha = shaOf(res.dayGz), clear = fine.filter((f) => f !== `正${sha}`); // 和今日「冲煞」那一条同一个主意（leafExplain.ts）：两边都不犯的最稳（盲审二 s24m-11）
          // 书上最顺的那边正逢煞方：有两边都不犯的，大字、罗盘、分享都改说那一边，不叫人往煞方走又说别处最稳（盲审五 w37m-3、w40f-1）
          const top = r.hour ? calc.now!.bestFang(r) : null, safe = top === `正${sha}` ? ['开', '生', '休', '景'].map((m) => res.bamen.find((x) => x.men === m)!.fang).find((f) => clear.includes(f)) : undefined;
          const best = safe ?? top, bestSay = `${best}最${safe ? '稳' : '顺'}`, bestMen = best && res.bamen.find((x) => x.fang === best)!.men;
          const go = ran.fang || best;
          // 往这一方去《玉匣记》说吉、这天又能用的白天时辰（要避的、凶的不列）；没连上网的只照书列
          const { ok: hours, lost } = go ? words.now.roadHours(go, way) : { ok: [], lost: '' };
          const mine = ran.fang ? calc.now!.fangTag({ ...res, hour: undefined }, ran.fang) : null; // 这天往这边，不看钟点
          const hourBad = !!runZhi && !!ran.fang && calc.now!.shiFang(runZhi, ran.fang) === '凶';
          const far = ji?.date === res.date && ji.no;
          const km = res.kongming;
          const tb = res.taibai;
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={!tier || (v === '不宜' && trips.includes(res.date)) ? 'ping' : TONE[v]}
                head={v === '不宜' && tier && trips.includes(res.date) ? `${dayOfYear(res.date)}：定了的，照常去` : !tier ? `${dayOfYear(res.date)}：${off ? '出行的结论没取到' : '正在看这天出行的等级…'}` : `${dayOfYear(res.date)}：出行${tier.tier}${v === '不宜' ? past ? '' : to ? `，能改就改到${swapSay(to)}` : !seen ? '' : '，还没定的另挑一天' /* 第十一轮 p04-N4、r32-6：「大凶」和「照常去也行」不塞进一句；定了的怎么办放下一行 */ : tier?.none ? `，${noHourSay('chuxing', hlOk ? hl.v === undefined ? undefined : worstOr(hl.w, hl.v) : undefined)}` /* 出行没有吉时也照常走：和选日子这天同一句 */ : v === '宜' ? '，适合出门' : `，${noFlat(goodSay(tier?.tier ?? '平', '', 'chuxing'), yang)}` /* 好时辰少的，钟点写在下一行「几点出发好」，大字不写「只有 9–11 点能用」——和「照常出门就好」打架 */ /* r07-4、D-0040：「平」和选日子、今日同一个词，全站一种说法 */}`}
                say={off ? <>{tidyWords('网络可能断了或太慢，连上网后这里显示「选日子」里「出行」这一天的结论。方向和老书的说法不用联网，下面照列，仅供参考。')}<button type="button" className="dj-inline" onClick={() => { often.retry(); setAgain((n) => n + 1); }}>重试</button></> : !tier ? undefined : [
                  past ? '这一天已经过了，下面是当天的说法。' /* 过去的日子不劝人改期、挑钟点 */ : v === '宜' ? `旅行、出差${gui ? '' : '、探亲'}这类能自己定日子的出门，这天是好日子。${yang ? `只是逢${yang}，老说法大事避开${yangSay && `；${yangSay.replace('没定的', '介意的')}`}。` : ''}` : v === '平' ? (tier?.none ? (yang ? `这天逢${yang}，老说法忌出远门${yangSay && `；${yangSay}`}。` : '') : `${yang ? `不好不坏，定了的照常走；这天逢${yang}，老说法忌出远门${yangSay && `，${yangSay}`}` : flatGo(far)}。${!yang && to ? `还没定日子的，最近的好日子是${eve === md(to.d) ? `${eve}（除夕，${to.t}）${eveLate(ran.date) ? `；${EVE_LATE}` : ''}` /* 同一天不说两遍（盲审六 x59m-12） */ : swapSay(to)}。` : ''}${eve && !(!yang && to && eve === md(to.d)) ? `${eveLate(ran.date) ? '' : '赶着回家的，'}${eve}除夕也是好日子${eveLate(ran.date) ? `；${EVE_LATE}` : ''}。` : ''}`) : `${tier && trips.includes(res.date) ? `这天出行合看是「${tier.tier}」。` : ''}${yang ? `这天逢${yang}，老说法忌出远门。` : ''}日子定了、改不了的照常去${zs.length ? `，挑${zs.join('、')}时走` : ''}，路上多留心就好。在附近走动照常。${toSay}${eve ? `赶着回家的，${eve}除夕是好日子。` : ''}`,
                  gui && !past ? `这天逢归忌，说的是远行回家：回老家、回程的避开这天${v === '宜' ? '' : '；出差、旅行的关系不大'}。` : '', // 和选日子那天同一个说法（盲审七 y55m-4、y59f-4）
                ].join('')}
                rows={[
                  // 填了几点出发的，头一行先答这个钟点（第十轮回归 p04、iPhone 实拍 App-8；车票、机票改不了的照常走）；和今日页、定日卡同一句（drive.ts goSay）
                  ...(runZhi && !past && hlOk && hl.v !== undefined ? [[`你填的 ${clockOf(ran.time)}`, <>{tidy(goSay(ran.time, plate?.v, say, !!readDrive().on, [plate?.xiong, ran.fang && plate && inHours(ran.time, plate.v) && hrs.now!.spanSay([...'丑寅卯辰巳午未申酉戌亥'].filter((z) => calc.now!.shiFang(z, ran.fang as Fang) === '凶'))].filter(Boolean).join('、'), /凶/.test(tier?.tier ?? '') && !!readDrive().on, plate).replace(/^你 .*?走，/, '').replace(/^(照常走就行|正在好钟点里)/, (x) => (hourBad ? `${runZhi}时往${ran.fang}不宜：票定了的照走${zs.length && !zs.includes(runZhi) ? `，能挪的改到 ${hrs.now!.spanSay([zs[0]])}` : ''}` /* 下面那行说这个时辰不宜往那边，这里不说照常（盲审七 y37f-3） */ : x)))}</>] as [string, ReactNode]] : []),
                  // 第八轮 F32：几点出门照「选日子 › 出行」挑的时辰；《玉匣记》按方向的时辰放下面「十二个时辰出门往哪边」
                  ...(past || (tier?.none && v !== '不宜' && say !== undefined && !pickLine) /* 大字已经说了这一句 */ ? [] : [['几点出发好', !hlOk ? <>正在取…</> : say === undefined /* 断网：不说「照方便的时间」，连上网可能是另一句 */ ? <>没取到<small>{tidy('连上网后显示')}</small></> : pickLine ? <>{tidy(!one && tier?.only && !/^最好|今天/.test(pickLine) ? `最好${pickLine}` : pickLine)}{no && <small>{tidy(only && hl.w ? `${onlySay}；最要避开 ${hl.w}` /* 只说了哪几段能用，别的都不用；大凶的那几段点出来（盲审六 x59m-1） */ : no)}</small>}{way?.was && <small>{tidy(`不看方向的话是${way.was}时；${mine?.v === '不宜' ? `往${ran.fang}这天哪个钟点都不太顺，目的地改不了的挑${zs[0]}时` /* 下一行说这天往这边不看好，这里不能说「更合适」（盲审五 w37m-2） */ : `往${ran.fang}去，${zs[0]}时更合适`}`)}</small>}</> : way?.was ? <>{onlySay || (no ? `照常走，${no}` : '照方便的时间走')}<small>{tidy(only ? `书上说${way.was}时不宜往${ran.fang}：不讲究方向的照这个钟点走，讲究的另挑一天` : `这天的好钟点是${way.was}时，书上说${way.was}时不宜往${ran.fang}，白天别的钟点也没有两样都合的`)}</small></> : <>{only || roadSay(worstOr(hl.w, hl.v))}</>]] as [string, ReactNode][]),
                  // 选了方向的，目的地是定的，只说那一边；没选的才说哪边顺，而且照荐的钟点说（2026-12-26 走查：荐巳时、又说东北最顺，表里巳时东北不宜）
                  ...(ran.fang || (past && !res.hour) ? [] : [['往哪边走', !ready ? <>正在取…</> : best ? <>{bestSay}<small>{tidy([`按${shiList(r.hour!)}出发算`, bestMen === '开' && '老书说远行往这边最好', safe ? `${top}也顺，只是这天煞${sha}` : best === `正${sha}` && `这天也煞${sha}，那是另一套说法`, !past && '目的地定了的照常去，不用为方向改行程'].filter(Boolean).join('；')) /* 别的方向看下面那张图，这里不再报一遍 */}</small>{!past && <CompassGo title="罗盘" aims={[{ mark: safe ? '稳' : '顺', name: `最${safe ? '稳' : '顺'}的一边`, at: best, done: '往这边走' }]}>{`打开罗盘找${best}`}</CompassGo>}</> : r.hour && fine.length ? <>{`${fine.join('、')}可以走`}<small>{tidy([`按${shiList(r.hour)}出发算`, !past && '目的地定了的照常去，不用为方向改行程'].filter(Boolean).join('；'))}</small></> : r.hour ? <>没有特别顺的一边<small>{tidy(`按${shiList(r.hour)}出发算，书上哪边都有忌讳。${past ? '' : '目的地定了的照常去；想按方向挑钟点的，点最上面的「改」，填上往哪边去'}`)}</small></> : <>照常去，不用为方向改行程<small>{tidy('想看往哪边走更合适的，点最上面的「改」，填上往哪边去')}</small></>] as [string, ReactNode]]),
                  ...(mine ? [[`你要往${ran.fang}`, <>{mine.v === '不宜' /* 第十轮 p37-3 p04-5 p07-8：出差、探亲的目的地改不了，不再挂红牌 */ ? <>{past ? '不太顺' : '书上不看好这一边'}<small>{tidy(`出行专书另有一说，仅供参考：这天往${ran.fang}不顺${hourBad ? `，${runZhi}时也一样` : ''}。${past ? '' : '目的地改不了的，照常走就好。'}`)}<OpenMore title="各方向为什么宜、不宜">{tidy('看各方向为什么宜、不宜')}</OpenMore></small></> : hourBad ? <>{`${runZhi}时往这边不宜`}<small>{tidy(`这天往${ran.fang}本身${mine.v === '宜' ? '是顺的' : '可以走'}，只是书上说${runZhi}时不宜往这边。${past ? '' : `${zs.length && !zs.includes(runZhi) ? `能挪的用${zs[0]}时，` : ''}定了的照常走`}`)}</small></> : <><Tag tone={TONE[mine.v]}>{mine.v}</Tag><small>{tidy([...mine.why.map(whySay), ...(ran.fang === `正${sha}` ? [`这天也煞${sha}，那是另一套说法${clear.length ? `；两边都不犯的是${clear.join('、')}` : ''}`] : []) /* 「今日」冲煞那条说不宜朝这边（盲审七 y59f-5） */].join('；'))}</small></>}{!past && <CompassGo title="罗盘" aims={[{ mark: '去', name: '要去的一边', at: ran.fang as Fang, done: '往这边走' }]}>{`打开罗盘找${ran.fang}`}</CompassGo>}</>] as [string, ReactNode]] : []),
                  ...(ran.time >= '23:00' && okTime(ran.time) ? [['23 点以后', <>算第二天的子时<small>{tidy(`老算法 23 点起就是第二天（${md(addDay(ran.date, 1))}）的子时，今日页的时辰盘也这么排；日子好不好照你填的${md(ran.date)}看`)}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  ...(!past ? ['票已经买好的，照票上的时间走，早点出门、留足路上的时间。'] : []),
                  // 2026-12-17：方向、钟点上面已说，这里只说怎么做
                  ...(tier && v === '宜' && !past ? ['能自己定的行程，可以排在这天。'] : []),
                  <><a className="dj-inline" href={`#/pick?e=chuxing&m=${res.date.slice(0, 7)}`}>去挑出行的日子</a>{tidy('，看这个月哪几天出门好。')}</>,
                ]}
              />
              {tier && <ShareBar tool="出行看日子" path="chuxing" big={`${cnDate(res.date)}：出行${tier.tier}`} sub={v === '不宜' && !past ? `${to && !trips.includes(res.date) ? `能改就改到${cnDate(to.d)}（${to.t}）；` : ''}日子定了的照常去，路上多留心` : undefined} /* 撕页、大字、文字都带上页面这一句，不能只发一个「凶」（盲审五 w48m-3、w58f-6） */ lines={[...(mine?.v === '不宜' && !past ? [`往${ran.fang}：书上不看好这一边`] : []), ...(pickLine && !/^今天/.test(pickLine) /* 「今天的好时辰已经过了」只对自己说，不发出去 */ ? [`${ran.fang ? `往${ran.fang}去，` : ''}几点出发好：${pickLine}`] : []), ...(best && !ran.fang ? [`${shiList(r.hour!)}出发，往${bestSay}`] : []), ...(no ? [`出远门${no.startsWith('避开') ? '' : '：'}${no}`] : [])]} />}
              {/* 第十轮 p37-3：八个方向全「不宜」时不摆八个牌子，说一句 */}
              {ready && !fine.length && <p className="dj-scope">{tidy(`${shiJi.length ? `按${shiList(r.hour!)}算，${shiJi.join('、')}吉；可这天本身不利${shiJi.length > 1 ? '这几边' : shiJi[0]}，合起来八个方向都有忌讳` : `${r.hour ? `${shiList(r.hour)}出发，` : '这天'}八个方向书上都有忌讳`}。讲究方向的人才看，不讲究的照常走。`)}</p>}
              {ready && fine.length > 0 && <section>
                {/* 钟点不同，顺的方向也不同：标题就写明按几点（App-66） */}
                <h3 className="dj-h">{tidy(r.hour ? `${shiList(r.hour)}出发，八个方向` : '这天八个方向')}</h3>
                <p className="dj-scope">{tidy(`讲究方向的人才看，不讲究的照常走。${r.hour ? '换个钟点出发，顺的方向也会变。' : ''}`)}</p>
                <Compass res={r} />
                <p className="dj-scope">{tidy(`这里说的是走远路往哪边。${r.hour ? '' : '几点走往哪边，看下面「十二个时辰出门往哪边」。'}「今日」里说的出门先朝哪边，只管头几步，${r.hour ? '不看几点走' : '已避开这里标「不宜」的方向'}；这天煞${sha}是另一套说法${clear.length ? '，两边都不犯的方向最稳' : ''}。`)}</p>
              </section>}
              <More title="各部古书怎么说这一天">
                <p>{tidy(`${Number(res.date.slice(0, 4))}年${md(res.date)}，农历${res.lunarText}，${res.dayGz}日。`)}</p>
                <h4>{tidy(`出行专书另有一说，仅供参考：${bookSay(good, bad)}`)}</h4>{/* 第十轮 p04-5：专书说法和大字口气相反时，放在结论卡里不知听哪句，收到这里 */}
                <p>{tidy(`${good.join('，')}${good.length && bad.length ? '；但' : ''}${bad.join('，')}。`)}</p>
                <h4>{tidy(`诸葛出行图：「${km.name}」日`)}</h4>
                <p>{tidy(`《玉匣记》里托名诸葛亮的出行日表，按农历月分三张图，这天看${km.yuan}图，叫「${km.name}」，${km.good ? '吉' : '不宜出门'}：${km.say}。另一部书《永吉通书》认为这张图多不准。`)}</p>
                <h4>其他几样</h4>
                <ul className="dj-list">
                  <li>{tidy(`出行诀（《玉匣记》的歌诀）：按节气这是${MON[res.monthNo - 1]}月，宜在逢${[...res.jue.zhis].join('、')}的日子出门；这天是${res.dayGz[1]}日，${res.jue.hit ? '正在其中' : '不在其中'}。${res.jue.si ? '又说巳日各月都不宜出门。' : ''}`)}</li>
                  <li>{tidy(`出行黄黑道：每天轮一个「建、除、满……」字，这天是「${res.jianchu}」，《玉匣记》出行歌算${HH[res.huanghei]}。`)}</li>
                  {res.shun.map((s) => <li key={s}>{tidy(`四顺日：这天逢「${s}」，书上说出行吉。`)}</li>)}
                  {res.ni.map((s) => <li key={s}>{tidy(`四逆日：这天逢「${s}」，书上说不宜出门。`)}</li>)}
                  {res.huangsha && <li>{tidy('黄沙日：《董公选择日要览》按节气月排的一种忌日，说最忌出行。同一部书逐日另有一张好坏表，有的黄沙日在那张表里算吉，书里两处说法就不一样。选日子的等级没有算黄沙日。')}</li>}
                  {res.biyu && <li>{tidy(`《碧玉经》：农历${res.lunarDay === 1 ? '初一' : res.lunarDay === 8 ? '初八' : res.lunarDay === 15 ? '十五' : '月底'}不宜往${res.biyu}去。`)}</li>}
                </ul>
                <p>{tidy('这几样只作参考，不影响上面的大字。')}</p>
              </More>
              <More title="各方向为什么宜、不宜">
                <ul className="dj-list">
                  {FANG8.map((f) => { const t = calc.now!.fangTag(r, f); return <li key={f}>{tidy(`${f}（${t.v}）：${t.why.map(whySay).join('；')}。`)}</li>; })}
                </ul>
                <ul className="dj-list">
                  <li>{tidy(res.hexian.fang
                    ? `鹤神（民间说的一位游神）在${res.hexian.fang}，出行不宜迎着走。《玉匣记》《协纪辨方书》《鳌头通书》说法一致。`
                    : `鹤神（民间说的一位游神）这天「上天」，《玉匣记》说不忌；《鳌头通书》细分在天上${res.hexian.tian}方。`)}</li>
                  <li>{tidy(tb.a === tb.b
                    ? `太白（按农历日子轮方位的神煞，不是金星）在${tb.a}，出行、迎亲不宜迎着它（《协纪辨方书》《诹吉便览》《宿曜经》）。`
                    : `太白（按农历日子轮方位的神煞，不是金星）这天${inPlace(tb.a)}，不在八个方向上（《协纪辨方书》《诹吉便览》《宿曜经》）；另一部书《星历考原》说${inPlace(tb.b)}。`)}</li>
                </ul>
                <h4>日家八门</h4>
                <p>{tidy('《永宁通书》把八个方向配上休、生、伤、杜、景、死、惊、开八个「门」，三天一换：休、生、景、开四门的方向吉，其余四门的方向凶。《诹吉便览》说远行走开门最好；景门《永宁通书》算吉，《诹吉便览》《鳌头通书》却说走景门，到了远处要防盗。两说不一，这里算「平」。')}</p>
                <div className="dj-table is-even">
                  <table>
                    <caption className="sr">这天八门所在方向</caption>
                    <thead><tr><th>方向</th><th>门</th><th style={{ whiteSpace: 'nowrap' }}>{squeeze('《永宁通书》')}</th></tr></thead>
                    <tbody>
                      {res.bamen.map((x) => <tr key={x.fang} aria-current={x.fang === ran.fang ? 'true' : undefined}><td>{tidy(x.fang === ran.fang ? <b>{tidy(x.fang)}</b> : x.fang)}</td><td>{tidy([x.men, "门"])}</td><td>{tidy(calc.now!.MEN_JI.has(x.men) ? '吉' : '凶')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
                {ran.fang && (
                  <>
                    <h4>往{ran.fang}去</h4>
                    <ul className="dj-list">{((l) => (l.length ? l : [`鹤神、太白这天都不在这一边，《碧玉经》也没说忌；${r.hour ? shiList(r.hour) : '各时辰'}往这边，书上没有另外的说法`]))(calc.now!.facing(r, ran.fang).map((t) => t.replace(`往${ran.fang}去，`, ''))).map((t) => <li key={t}>{tidy(`${t}。`)}</li>) /* 推算 C6：小标题已写「往某方去」 */}</ul>
                  </>
                )}
                {res.riyou && <p>{tidy(`另有日游神这天在屋里${res.riyou}${res.riyou === '中' ? '间' : '边'}：《协纪辨方书》说这一处这天不宜安床、扫屋，和出门无关。`)}</p>}
              </More>
              <More title="十二个时辰出门往哪边">
                <p>{tidy(`《玉匣记》按出门的时辰说哪个方向吉、哪个方向不宜，每天都一样。${way && Object.keys(way.why).length ? '灰字的这天不拿来挑，缘由写在后面。' : ''}`)}</p>
                {go && <p>{hours.length ? <>{tidy(`往${go}去，白天`)}{hourList(hours)}<span className="cx-nw">{mine?.v === '不宜' ? '出发顺些' : '出发顺。'}</span>{mine?.v === '不宜' && tidy('（这天往这边本身不太顺）。')}{lost && tidy(`书上说顺的还有${lost}，这天不拿来挑。`)}</> : tidy(`往${go}去，${lost ? `书上说顺的白天时辰是${lost}，这天都不拿来挑` : '这本书白天没有说顺的时辰'}${zs.length ? '。' : tier?.none ? '。这天没有特别好的钟点，照票走就行。' : '，几点走照上面的。'}`)}{zs.length > 0 && !hours.includes(zs[0]) && tidy(`${shiList(zs)}这本书没说不宜，照上面的走。`)}</p>}
                <div className="dj-table cx-hours">
                  <table>
                    <caption className="sr">十二时辰出行方向</caption>
                    <thead><tr><th>时辰</th><th>方向</th></tr></thead>
                    <tbody>
                      {[...ZHI].map((z) => <tr key={z} className={words.now!.hourRow(z, way).off ? 'cx-off' : undefined} aria-current={r.hour?.includes(z) ? 'true' : undefined}><td>{r.hour?.includes(z) ? <b>{tidy([z, "时"])}</b> : `${z}时`}<br /><small>{tidy(`${ZHI_HOUR[z]}，${hrs.now!.hourTag(z)}`)}</small></td><td>{tidy(words.now!.hourRow(z, way).say)}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
