/** 推算「房子坐向配日子」（与选日子同一套，取服务器结果）。 */
import { useContext,  useState, type ReactNode } from 'react';
import { tidy,  tidyUser, sayPage,  tidyWords } from '../../tidy';
import { stays } from '../../../services/stays';
import { dayGz, ZHI } from '../../../domain/ganzhi';
import { MAX_DAY, MIN_DAY,  TIERS, type ZongTier, compareZonghe, isGood, menXiang, noHourDay, nowClock, tierOf, zhuPlain, type AlmanacBasisAnswer, type AlmanacEventAnswer,   type EventId, type Zhu } from '../../../domain/almanacShared';
import { defaultPlace, expecting, jiaNames, leadBirth, oneSide, useJia,  usePlace, wifeLead, zhuFor, type Jia } from '../../../services/jia';
import { taishenWarn, youshenPreg } from '../../../domain/taishen';
import { AlmanacLocked, fetchBasis, fetchEvent,  fetchTeaser, fetchZuoxiangTrial } from '../../../services/api';
import { yearEnd, type Near } from '../../../domain/nearBest';
import { bannedHours, bestHours, dayOthers, hourLabel, mindOf, hourTag, hourWindow, PERIOD, jieTag, orderHours, windowText } from '../../../domain/hourSay';
import { eventLabel } from '../../../domain/eventSay';
import { ZhDate } from '../../JiaParts';
import { Answer,  More, OpenMore, Tag, TagTable, Todo } from '../answer';
import { NearNote, bornOf, nowParts, okTime, BadTime, split, ZHI_HOUR, ANIMALS,  TrialCtx, Spend, useSaved, useDraft, useReplay,   Form, Fetching, useReveal,  useBad, Bad, RANGE_SAY, ALMANAC_SAY,  ShanPick, lastShan, lastBirth, noteBirth,   TimeZh, ShareBar, SaveBirth, soloOf, typedBirth, zxJia, zxOtherSet, useRun } from '../toolKit';
import { PickLink } from '../../PickLink';
import { BirthInput } from '../../BirthInput';
import { SetPick, cnDate, dayCn, inRange, late, lichunSay, loadLunar, otherYear, shuExtra } from '../toolBase';
import { DateBox } from '../../DateBox';
import { nwList } from './nwList';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/bookDay'), loadLunar()]).then(([a, b]) => ({ ...a, ...b })));

const words = late(() => import('./zuoxiangWords'));

// ================= 房子坐向配日子 =================
// D-0019 第 8 条「改用选日子同一套」：不在前端另算，直接取选日子的「和你家的配合」（server/xiangzhu.ts xiangzhuOf，
// 经会员接口 basis／event），时辰取同一张时辰盘里按你家算的项。原来只看天干五行的《铅弹子》吊宫法（relOf）不再用。
/** 和房子朝向相关的几件事（都会看「我家」朝向与生年）。开业：店门朝向排推荐时辰（AI 用户 n1、n5、u5）。 */
// 第四轮 I-37：加安床、安灶、泥壁粉刷；第五轮 I-10：加室内装修（只看日子，不按朝向开山，下面另说一句）
// 第十一轮 r22-4、r34-7：好坏不看朝向的两件放最后，选之前就写明
const ZX_EVENTS: EventId[] = ['banjia', 'anchuang', 'anmen', 'anzao', 'dongtu', 'nibi', 'xiuzao', 'shangliang', 'kaiye', 'zhuangxiu'];
const ZX_NOFACE: Partial<Record<EventId, string>> = { kaiye: '（朝向只用来挑时辰）', zhuangxiu: '（不看朝向）' };
/** 白天的时辰（卯到酉）排在夜里前面（第四轮 I-15，与选日子一样先列白天）。 */
const DAY_ZHI = '卯辰巳午未申酉';
const dayFirst = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => Number(!DAY_ZHI.includes(a.zhi)) - Number(!DAY_ZHI.includes(b.zhi)));
/** 坐向工具发给服务器的「我家」：和选日子同一个 zhuFor（妻子的出生年也带上，AI 用户 u1、u4、n3、y3；以妻子为主时换位，B-12），只换朝向与（改过的）主事人生日。 */
export const zxZhu = (jia: Jia, shan: string, birth: string, event?: string): Zhu => zhuFor(zxJia(jia, shan, birth), event) ?? { shan };
/** 免费试用那次是按别的一套「我家」算的（第六轮 I-30；早先存的没记哪一套，当同一套）。 */
/** 年、月、日、时各指哪一段（古书的年从立春起，月按节气分）。 */
export function spanOf(date: string, time: string) {
  const p = split(date, time || '12:00');
  const l = calc.now!.Solar.fromYmd(p.y, p.m, p.d).getLunar();
  const a = l.getPrevJie(true).getSolar();
  const b = l.getNextJie(true).getSolar().next(-1);
  const yr = l.getYearInGanZhiByLiChun() === calc.now!.yearGanzhi(p.y) ? p.y : p.y - 1;
  const zhi = okTime(time) ? calc.now!.Solar.fromYmdHms(p.y, p.m, p.d, p.hh, p.mm, 0).getLunar().getTimeZhi() : '';
  return {
    // fix16 E-17b：立春前的日子说清还算上一年
    年: yr === p.y ? `那一年（${yr}年）` : `那一年（还没到立春，算${yr}年）`,
    月: `那个月（${a.getMonth()}月${a.getDay()}日–${b.getMonth()}月${b.getDay()}日）`,
    日: `当天（${p.m}月${p.d}日）`,
    时: zhi ? `那个时辰（${zhi}时，${ZHI_HOUR[zhi] ?? ''}，${hourTag(zhi)}）` : '时辰',
    zhi,
  } as Record<string, string>;
}
const WEEKDAY = '日一二三四五六';
const rowTag = (l: { mark: string }[]) => (l.some((x) => x.mark === '✕') ? ['不好', 'is-xiong'] : l.some((x) => x.mark === '△') ? ['差一些', 'is-xiong'] : l.some((x) => x.mark === '✓') ? ['好', 'is-ji'] : ['一般', '']);
const xiongH = (v: string) => v === '凶' || v === '大凶';
/** 页面上不带卷数、书页（「《协纪辨方书》卷三十三」→「《协纪辨方书》」）。 */
/** 一串时辰、日期用顿号连起来，每一项不从中间断行（「07–09|点」）。 */
// 分隔号跟在前一项里（放在两项之间会在窄屏单独掉成一行）
// end：句尾标点跟最后一项一起不拆（审图 2026-12-21：「避开东北、西北｜。」）
const noJuan = (t: string) => t.replace(/(《[^》]+》)(?:[上下]册)?(?:卷[一二三四五六七八九十百零〇\d]+|书页 ?[\d–-]+)/g, '$1');
// 第六轮 I-29：室内装修本来就不因生肖相合升等（和选日子同一说法），不说「已经是上吉，不再往上升」
export const zxSteps = (steps: string[], event: EventId) => steps.map((x) => (event === 'zhuangxiu' ? x.replace(/但已经是「上吉」，不再往上升/, '但室内装修按老规矩不因生肖相合升等') : x));
/** 第六轮 I-33：相合的时辰没进推荐的，说清为什么（旬空、勿取、不在时段里……）。rec：推荐的几个时辰。 */
export function notRecWhy(x: { zhi: string; bad?: string[] }, rec: Set<string>, ban: Set<string>, win: string): string {
  if (rec.has(x.zhi)) return '';
  const fl = (x.bad ?? []).find((b) => /本事所忌|婚嫁忌/.test(b));
  return ban.has(x.zhi) ? '（这天古书说这个时辰勿取）' : fl ? `（逢${fl.split(/[：（]/)[0]}，这件事忌）` : !win.includes(x.zhi) ? `（不在 ${windowText(win)}里）` : '（时段里有更好的）'; // 2026-12-17：不说「不进推荐」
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

/** 分享那一条里，时辰括号中的「早上」「下午」这类字：图上一条最多两行，钟点留着，这几个字省掉。 */
const NOON_TAG = new RegExp(`，(?:${[...new Set([...ZHI].map(hourTag))].join('|')})(?=[，）])`, 'g');
/** 能推的日子：除夕到初三让开，和选日子、首页同一条（盲审三 t28m-3：推了正月初一搬家）。 */
const canPick = (d: AlmanacEventAnswer['days'][number], e: string) => isGood(d) && later(d.date) && !noHourDay(d) && !yearEnd(e, d.date);
/** 还能挑的日子：往后的，或今天下午五点以前；晚上不叫人换成今天（r17-N2）。 */
const later = (d: string) => ((c) => d > c.day || (d === c.day && c.h < 17))(nowClock());
export function ZuoxiangTool() {
  const now = nowParts();
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  // 默认用「选日子」里现在选的那一处（AI 用户 y1、y4：默认朝北，第一次其实按北算了）；都没填就让人先选
  // 只有一处填了朝向时直接带入那一处（第四轮 I-67：列出了「奶茶店」，朝向却是「请选择」）
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  // 第六轮 I-13：要办的事不默认（原来默认破土动工，没注意就把免费的 1 次用掉了）；选的是店铺就默认开业开张
  // 第六轮 I-30：记下按哪一套算的，换了一套回来能说清那次的结果在哪一套
  const shopEv = (name?: string) => ((jia.places ?? []).find((p) => p.name === name)?.shop ? 'kaiye' : '') as EventId | '';
  const blank = { shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', birth: leadBirth(jia) ?? lastBirth('me')?.birth ?? '', event: shopEv(start?.name), date: now.date, time: '', set: jia.name ?? '' };
  const saved = useSaved<typeof blank>();
  const otherSet = zxOtherSet(saved, jia);
  const [form, setForm] = useDraft('zuoxiang', saved && !otherSet ? saved : blank, JSON.stringify([jia.name, start, leadBirth(jia)]), undefined, { date: now.date });
  // D-0022 第 30 点（D-16、I-03）：免费也能试 1 次，走免费的试用接口（那一天的依据和那个月最前的五天）
  const trial = useContext(TrialCtx);
  const [ran, setRan] = useState<typeof form | null>(null);
  const [res, setRes] = useState<{ basis: AlmanacBasisAnswer; month: AlmanacEventAnswer; near: Near | null } | 'net' | 'bad' | 'locked' | null>(null);
  const { fail, ok, at } = useBad();
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof form>) => setForm({ ...form, ...p });
  const box = useReveal(res);
  // 主事人（以妻子为主时是妻子）与另一方的称呼与生年（B-12、B-19）
  const solo = soloOf(jia);
  const [ln] = solo ? jiaNames({ ...jia, single: true }) : wifeLead(jia) ? jiaNames(jia).reverse() : jiaNames(jia);
  const fz = zxZhu(jia, form.shan, form.birth, form.event || undefined);
  // 第五轮 B-01：安床、安灶本来就看女主人、不换位，以妻子为主时 gz 仍是丈夫；按 who 对上名字，生肖不再标反
  const leadFirst = solo || typedBirth(jia, form.birth) || fz.who?.[0] === ln;
  const run = useRun([calc, words], async () => {
    // 按表单从上到下查，错话写在那一栏下面；校验不过不发请求、不记免费次数
    // 选日子的资料从 MIN_DAY（1901 年 2 月 19 日）起，原来 1901 年 1 月 1 日到 2 月 18 日也能提交
    // 第八轮 P3（k7-T2）：室内装修不看朝向，不要求选
    const lack = ([!form.shan && form.event !== 'zhuangxiu' && ['shan', '先选房子大门朝向。'], !form.event && ['event', '先选要办的事。'], !form.date && ['date', '先选要办事的日期。']] as (false | [string, string])[]).filter((x) => !!x); // 空着的几栏一次都标出来
    const why: [string, string] | null = lack[0]?.[0] === 'shan' ? lack[0]
      : form.birth && !inRange(form.birth) ? ['birth', `${ln}的生日请填 ${RANGE_SAY}。`]
      : form.birth && form.birth > now.date ? ['birth', `${ln}的生日不能晚于今天，请再看一下填的日子（要办事的日子填在下面「日期」里）。`] // 第五轮 I-26
      : lack[0] ? lack[0]
      : form.date < MIN_DAY || form.date > MAX_DAY ? ['date', `日期请选 ${ALMANAC_SAY}之间的日子。`]
      : null;
    if (why) {
      setRes(null);
      return fail(...why, ...lack.filter((x) => x[0] !== why[0]));
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(form);
    noteBirth({ birth: form.birth });
    const zhu = zxZhu(jia, form.shan, form.birth, form.event);
    try {
      const { aheadDay } = await words.get();
      const [basis, month] = trial ? await fetchZuoxiangTrial(form.date, form.event as EventId, zhu).then((r) => [r.basis, r.month] as const) : await Promise.all([fetchBasis(form.date, form.event as EventId, undefined, zhu), fetchEvent(form.date.slice(0, 7), form.event as EventId, undefined, zhu)]);
      // 这个月没有能挑的、最好也只是「平」的，当场给往后最近的一天、更好的一天（v10-N4、r17h-4）：和选日子、首页同一处算（aheadDay），朝向和生日照这里填的
      const from = nowParts().date, m0 = form.date.slice(0, 7);
      const near = m0 < from.slice(0, 7) || month.days.some((d) => canPick(d, form.event) && tierOf(d) !== '平') ? null
        : await aheadDay(from, form.event as EventId, jia, [from, `${m0}-01`].sort()[1], (m, e, _f, _c, _z, ...rest) => fetchTeaser(m, e, from /* 接口只收从今天算起的：看以后哪个月，月份照给、起算日还是今天，不然整个答不出来 */, undefined, zhu, ...rest)).catch(() => null);
      setRes({ basis, month, near });
    } catch (e) {
      setRes(e instanceof AlmanacLocked ? 'locked' : / 400\b/.test(String((e as Error)?.message)) ? 'bad' : 'net');
    } finally {
      setBusy(false);
    }
  });
  useReplay(() => { if (!otherSet) void run(); });
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const md = (d: string) => `${dayCn(d)}（周${WEEKDAY[new Date(`${d}T12:00:00`).getDay()]}）`;
  const gz = leadFirst ? fz.gz : fz.nv;
  const j = res && typeof res === 'object' ? res.basis.judged : null;
  const today = nowParts().date;
  // 第六轮 I-37：免费试用给前三名（D-0023 第 31 点「维持给前三名」），会员给前五名
  // fix16 E-17a：和选日子同一口径，时段里没有能用时辰的日子不列（noHourDay），下面另说一句
  const ahead = res && typeof res === 'object' ? res.month.days.filter((d) => isGood(d) && later(d.date)) : [];
  const best = ahead.filter((d) => canPick(d, ran?.event ?? '')).sort(compareZonghe).slice(0, trial ? 3 : 5);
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
        sum={!!res && typeof res === 'object' && ran && [ran.event !== 'zhuangxiu' && ran.shan && dir(ran.shan), eventLabel(ran.event as EventId), `${cnDate(ran.date)}${okTime(ran.time) ? ` ${ran.time.replace(/^0/, '')}` : ''}`].filter(Boolean).join('，')}
        note={`${stays('home', '生日')}；推算时只把日期、事项、朝向和出生年的干支（海外出生的还有时差）发给服务器。`}
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => (
              <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, ...(!form.event && shopEv(p.name) ? { event: shopEv(p.name) } : {}) })}>{p.name}</button>
            ))}
          </p>
        )}
        <ShanPick at={at('shan')} value={form.shan} hint={form.event === 'zhuangxiu' ? '室内装修不看朝向，可以不选。' : form.event === 'kaiye' ? '开业的好坏不看朝向，店门朝向只用来挑时辰。' : ''} onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '' })} />
        <Bad at={at('birth')}><BirthInput label={`${ln}的生日（选填）`} value={form.birth} onChange={(v) => set({ birth: v })} extra={shuExtra(form.birth, gz)} /></Bad>
        <NearNote jia={jia} birth={form.birth} />
        <Bad at={at('event')}><label>要办的事
          {/* 第五轮 B-34：换成搬家入宅时，还按「家」的就换到名字带「新」的那一处（和选日子一样） */}
          {/* 第八轮 P2（k7-B2）：动土、修造等也和选日子一样，还按「家」的换到勾了「要搬进的新家」的那一处 */}
          <select value={form.event} onChange={(e) => { const ev = e.target.value as EventId; const dp = form.place === '家' ? defaultPlace(jia, ev) : ''; const nw = dp ? places.find((p) => p.name === dp) : undefined; set({ event: ev, ...(nw ? { shan: nw.shan, place: nw.name } : {}) }); }}>
            {!form.event && <option value="" data-ask>请选择</option>}
            {ZX_EVENTS.map((id) => <option key={id} value={id}>{eventLabel(id)}{ZX_NOFACE[id]}</option>)}
          </select>
        </label></Bad>
        <Bad at={at('date')}><label><span>{tidy('日期（公历）')}</span><DateBox type="date" value={form.date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label><span>{tidy('时刻（选填）')}</span><DateBox type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /><TimeZh t={form.time} /></label>
        <BadTime t={form.time} />
      </Form>
      {otherSet && trial?.spent && <p className="alm-state">{tidy(["免费试用那一次是按「", saved!.set || '我家', "」算的，结果在那一套下面；在上面「哪一套」点回「", saved!.set || '我家', "」就能再看。"])}</p>}
      <div ref={box} tabIndex={-1} className="dj-result">
      <Fetching what="这一天的资料" busy={busy} net={res === 'net'} retry={run} />
      {res === 'net' ? null : res === 'bad' ? <p className="alm-state is-error" role="alert">{tidy(`这个日期推算不了，请换一个 ${ALMANAC_SAY}之间的日期。`)}</p> : res === 'locked' ? <p className="alm-state is-error" role="alert">{tidy("这个工具要会员才能用。")}</p> : res && ran && j && (() => {
        const { dayTags, hoursLine, leadReason, levelText, mineOf, plainXz, tierTrace, verdictOf, xingPoHai, xphLine, xzOwners, xzShort, zxRows } = words.now!; // 结果是等它到了才有的
        const span = spanOf(ran.date, ran.time);
        const solo = soloOf(jia) || typedBirth(jia, ran.birth); // 第九轮回归（v14-B2）：手填别人的生日按「你」一个人说
        const rz = zxZhu(jia, ran.shan, ran.birth, ran.event);
        const hasBirth = !!(rz.gz || rz.nv);
        const ow = xzOwners(rz, solo);
        const lack = !solo && oneSide(jia) ? jiaNames(jia)[jia.birth ? 1 : 0] : ''; // 只填了一方的：说填了的那位，没填的不替他说「不相冲」（盲审七，E 转）
        const jw = lack ? jiaNames(jia)[jia.birth ? 0 : 1] : jia.single && !typedBirth(jia, ran.birth) ? jiaNames(jia)[0] : solo ? '你' : '我家'; // 第九轮 DB（w7-R2）：一个人时写称呼（没填写「你」），不说「你家」
        // 看的是明年、后年的日子，「今年」写成那一年（年从立春算起）
        const yearOf = (d: string) => /(\d{4})年/.exec(spanOf(d, '').年)![1], yy = (t: string, d = ran.date) => (yearOf(d) === today.slice(0, 4) ? t : t.replace(/今年/g, `${yearOf(d)}年`));
        const zxOf = (xz: Parameters<typeof zxRows>[0], d: string) => { const r = zxRows(xz, solo, ow); for (const k of ['年', '月', '日'] as const) r[k] = r[k].map((x) => ({ ...x, text: yy(x.text, d) })); return r; };
        const rows = zxOf(j.zonghe?.xz, ran.date);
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
        // 第四轮 I-27：结论偏凶而分项看不出时，说清是哪一条拉低的
        const xz = j.zonghe?.xz;
        // 第五轮 I-61：年份栏也提一句太岁冲家里人（只提醒，等级不变），和安床、出日课的说法一致
        const yz = calc.now!.Solar.fromYmd(...(ran.date.split('-').map(Number) as [number, number, number])).getLunar().getYearZhiByLiChun();
        const taisui = [[rz.gz, rz.who?.[0]], ...(solo ? [] : [[rz.nv, rz.who?.[1]]])].filter(([g, n]) => g && n && ZHI[(ZHI.indexOf(g[1]) + 6) % 12] === yz).map(([g, n]) => `${n}属${ANIMALS[ZHI.indexOf(g![1])]}，这一年太岁相冲，整年留意就好（不影响这天的好坏）`);
        /** 推荐的那天冲着谁，当场就说（iPhone 实拍 App-14）；只提醒，等级不变 */
        const chong = (d: string) => { const who = [[rz.gz, solo ? '你' : rz.who?.[0]], ...(solo ? [] : [[rz.nv, rz.who?.[1]]])].filter(([g, n]) => g && n && (ZHI.indexOf(g[1]) + 6) % 12 === ZHI.indexOf(dayGz(d)[1])).map(([, n]) => n); return who.length ? `（冲${who.join('、')}，当天留意即可）` : ''; };
        if (!rows.年.some((x) => x.text.includes('太岁'))) rows.年.push(...taisui.map((text) => ({ mark: '·', text })));
        // 和人相刑、相破、相害的，和选日子同一句（盲审三 t28m-4：那边写着「这天和你（属马）相破」，这里说「没有冲克」）
        const xp = xphLine(xingPoHai(dayGz(ran.date)[1], [rz.gz, rz.nv].filter((g): g is string => !!g).map((g): [string, string] => [ow[g[1]] ?? '家里人', g[1]]), [], xz?.good ?? []));
        if (xp) rows.日.push({ mark: '·', text: isGood(j) ? xp : xp.replace(/，影响不大$/, '') });
        // 第六轮 I-34：岁破、三煞各写一遍「只搬进去、不动工就不受影响」的，合成一句（和出日课核对单一样）
        rows.年 = mergeNoWork(rows.年);
        // 第五轮 I-17：说清本来是几等、降成几等，「差一些」有几行
        const lowRows = (['年', '月', '日'] as const).filter((k) => rowTag(rows[k])[0] === '差一些').length;
        // 第十轮复测 p24-7：标题已说「凶，换一天办」，正文、逐项不再说「差一些」「有一点不合」
        const isXiong = xiongH(levelText(j));
        const lowTag = isXiong ? '不合' : '差一些';
        const lowWhy = () => {
          const tr = tierTrace(j, { single: solo, owners: ow });
          const where = `（下表标「${lowTag}」的${lowRows > 1 ? '几行' : '一行'}）`;
          // 第六轮 I-29：室内装修本来就不因生肖相合升等（和选日子同一说法），不说「已经是上吉，不再往上升」
          // 2026-12-16 小白通读：已经是凶、没再降的，不念「已经是凶，不再往下降」，直接说「本来就是凶，另外……」
          const steps = zxSteps(tr.steps, ran.event as EventId).map((s) => s.replace(/（已经是[^）]*，不再往下降）$/, ''));
          if (!tr.exact || !tr.base) return `几部古书合看之后，又因为和${jw}有稍不合的地方${where}，${isXiong ? '这天就不宜办了' : '所以再差一些'}。`;
          // 2026-12-17：为什么不合，上面结论和下表那一行都写了，这里只说降了几等
          const short = lowRows ? steps.map((x) => x.replace(/^和(.+?)的配合：.+?，降一等成(「[^」]+」)$/, '和$1有稍不合的地方，所以只算$2').replace(/^和(.+?)的配合：.+?，升一等成(「[^」]+」)$/, '和$1很合，所以算$2')) : steps;
          return `${short.join('；')}${where}。`; // 第八轮 T1.5（x9）：不再「几部古书合看本来是「平」；……」逐级报等级
        };
        // 2026-12-17：上面结论已说「最多算凶」「本身偏凶」的，展开里不再说一遍；只有降了等的才在这里说怎么降的
        const whyLow = !xz?.veto.length && xz?.minor.length ? lowWhy() : '';
        const ban = bannedHours(j.cautions);
        const win = hourWindow(ran.event as EventId, !!pl?.shop);
        const recH = bestHours(hours, ban, win).hours;
        // 和选日子同一句「某时也很好」（推荐只列白天最好的，傍晚的大吉原来整页不出现）
        const moreH = dayOthers(hours, ban, win).more;
        // 当天冲家里人、冲朝向的提醒，选日子摆在明面上，这里也不只藏在展开里
        // 立春和正月初一之间生的：为什么写属这个（表单收起来就看不见那句了）
        const g0 = leadFirst ? rz.gz : rz.nv, oy = hasBirth ? otherYear(ran.birth, g0) : undefined, luck = oy ? lichunSay(ran.birth, g0!, oy) : '';
        const hourPpl: [string, string][] = [rz.gz, rz.nv].filter((g): g is string => !!g).map((g) => [ow[g[1]] ?? '家里人', g[1]]);
        const recMind = [...recH, ...moreH].flatMap((x) => mindOf(x, hourPpl, shopN).filter((m) => !m.startsWith('和这天')).map((m) => `${x.zhi}时${m}，不碍事`)); // 选日子逐时写着「和房子朝向相害」，这里也说一声
        const mind = rows.日.filter((x) => x.mark === '·' && /冲|相[刑破害]/.test(x.text)).map((x) => noJuan(x.text).replace(/。$/, ''));
        // 2026-12-16 创始人：「避开」不只列冲你家的，这件事常办的时段里本身是凶、大凶的时辰也列（例：2027-01-20 搬家巳时大凶）；按一天的先后排
        const DAY_ORDER = '寅卯辰巳午未申酉戌亥子丑';
        const badSelf = hours.filter((x) => xiongH(x.verdict) && win.includes(x.zhi) && !badH.includes(x));
        const avoidH = [...badH, ...badSelf].sort((a, b) => DAY_ORDER.indexOf(a.zhi) - DAY_ORDER.indexOf(b.zhi));
        const rec = new Set(recH.map((x) => x.zhi));
        const notRec = (x: (typeof hours)[number]) => notRecWhy(x, rec, ban, win);
        const cell = (l: { mark: string; text: string }[]) => (l.length ? l.map((x) => <p key={x.text}>{tidy([x.mark, " ", noJuan(x.text)])}</p>) : hasBirth ? `${lack && `和${jw}`}没有冲克，也没有特别相合` : '和大门朝向没有冲克');
        // 2026-12-16 第二轮：一句话是这天几等、几点最好；为什么、年月日逐项收进「展开」
        const lv = levelText(j);
        const good = isGood(j);
        const hl = hoursLine(hours, ban, win)?.replace(/^好时辰：/, '');
        // 推算 C9：几条不合都写出来，条数和逐项对得上（原来只写第一条「有一点不合」，展开里却有两条）
        const fams = xz?.veto.length ? xz.veto : xz?.minor.length ? xz.minor : (xz?.good ?? []).slice(0, 1);
        const fam = fams[0];
        // 第九轮 T6（k13-T4）：说清是年、月还是当天这一层（「今年有一点不合」和月表「这天相合」不打架）
        const layer = (x: string) => (/今年|太岁|五黄|年克|阴府/.test(x) ? yy('今年') : /月建/.test(x) ? '这个月' : '这天');
        /** 年里的说「整年」：和「这天相合」是两回事，大字、逐项、下面的日子单子同一个说法 */
        const span1 = (x: string) => layer(x).replace(/^(?:今年|\d+年)$/, '$&整年');
        const dayFine = !!xz?.minor.length && !isXiong /* D-0040：凶日不接「这天本身相合」 */ && layer(xz.minor[0]) !== '这天' && xz.good.some((x) => layer(x) === '这天');
        const nTxt = (n: number, unit: string) => isXiong && n === 1 ? '不合' : `有${n > 1 ? `${['', '一', '两', '三', '四', '五'][n] ?? n}` : '一'}${unit}不合`;
        // 提醒里写着相冲的，上一行不说「没有冲克」（盲审三 t24m-9：「没有冲克」下一行「这天和房子朝向相冲」）
        const hits = mind.filter((x) => /冲/.test(x)), calm = hits.length ? (hits.every((x) => /房子|坐向|朝向|大门/.test(x)) ? `和${lack ? jw : '人'}不冲，和房子朝向相冲` : '有一处相冲') : xp ? '没有大的冲克' : '没有冲克';
        const famSay = xz?.veto.length ? `${layer(xz.veto[0])}${nTxt(xz.veto.length, '条')}` : xz?.minor.length ? `${span1(xz.minor[0])}${nTxt(xz.minor.length, isXiong ? '处' : '点')}${dayFine ? '，这天本身相合' : ''}` : xz?.good.length ? (hits.length ? '有合有冲，不碍事' : '相合') : hasBirth ? calm : xz && !ZX_NOFACE[ran.event as EventId] ? `${hits.length ? '和房子朝向相冲' : '和房子没有不合'}；和人：没填生日` /* 朝向填了，房子这半句先答（盲审六 x37m-M2） */ : '没填生日';
        // 只有和你家小有不合时才要「本来是几等」（tierTrace 要完整的 zonghe）
        const tr0 = xz?.minor.length ? tierTrace(j, { single: solo, owners: ow }) : undefined;
        const base = tr0?.exact ? tr0.base : undefined;
        // 第九轮 T6（z11-T2、v10-B3）：说是哪一条不合（和选日子同一短句）；本身已是大凶的不说「最多算凶」
        const with0 = hasBirth ? jw : '房子朝向'; // 第十轮回归 N4：没填生日，不说「和你」
        const vetoShort = xz?.veto.length ? xzShort(xz.veto[0]) || `有一条和${with0}不合` : '';
        // 2026-12-21 新用户试用：「另外相冲。」没头没尾——说全谁和谁相冲
        const vetoSay = xz?.veto.length && /^相/.test(vetoShort) ? noJuan(plainXz(xz.veto[0], solo, false, ow)).split(/[，；。]/)[0] : vetoShort;
        const oldSay = tr0?.steps.some((x) => /^另有 \d+ 条旧书讲究/.test(x)) ? '，又有几条旧讲究说这天不太好' : '';
        // 定成凶的那一条可能不在「和我家合不合」里（讲义的本命三杀）：照选日子同一句（r17-N2）
        const why = yy((isXiong && leadReason(j, { single: solo, owners: ow }).replace(/。$/, '')) || (xz?.veto.length ? (lv === '大凶' ? `几部古书合看，这一天本身就是大凶；另外${vetoSay.replace(/^有一条/, '还有一条')}` : `${vetoSay}，所以只算凶`) : xz?.minor.length && base && base !== lv && isXiong ? `因为和${with0}不合${oldSay}` : xz?.minor.length && base && base !== lv ? `${layer(xz.minor[0]) === '这天' ? '' : span1(xz.minor[0])}和${with0}有${xz.minor.length > 1 ? '几' : '一'}点不合${dayFine ? '（这天本身相合）' : ''}${oldSay}，所以${TIERS.indexOf(lv as ZongTier) > TIERS.indexOf(base as ZongTier) ? '差一些' : '更好'}` /* 第八轮二 pro#2（P3-2，k13）：不写「所以算「平」」（say.ts 把它当升等改成「所以更好」，说反了）；第八轮 T1.5：不说「本来是平……降成凶」；P3（k13）：旧书讲究那一步分开说，不全算到「和你家」 */ : xiongH(base || lv) ? `几部古书合看，这一天本身就不好${xz?.minor.length ? `，和${with0}也不合` : ''}` : ''));
        // 动土这类事：只填房子的，和房子相合就抬一等；填了生日，要人也相合才抬（server/zonghe.ts 山重）。同一天「平」变「凶」是因为少抬了这一等，照实说（盲审四 v28m 中3）
        const tr1 = isXiong && hasBirth && xz?.cls === '山重' && !xz.veto.length && !xz.minor.length && xz.good.some((x) => /房子|坐向/.test(x)) ? tierTrace(j, { single: solo, owners: ow }) : undefined;
        const houseUp = !!tr1?.exact && lv === '凶' && tr1.base === '平' && tr1.steps.length === 1 && /^另有 \d+ 条旧书讲究/.test(tr1.steps[0]);
        const evNote = ran.event === 'kaiye' ? '开业的好坏不看朝向，店门朝向只用来挑时辰。' : ran.event === 'zhuangxiu' ? '要破土、打地基的选「破土动工」。' : '';
        const monOf = dayCn(ran.date).replace(/月.*/, '月');
        const nearA = (d: string, bare = false) => <PickLink id="zuoxiang" from="房子朝向配日子" told={zxJia(jia, ran.shan, ran.birth)} className="dj-inline" href={`#/pick?e=${ran.event}&m=${d.slice(0, 7)}&d=${d}`}>{(bare ? md(d).replace(/^\d+年/, '') : md(d)).replace(/[（）]/g, (x) => (x === '（' ? ' ' : '')) /* 链接里不带括号：下划线不拖到括号外的空和后面的标点底下 */}</PickLink>;
        /** 句子里的日子：后面的逗号、句号跟着链接，不单掉到下一行（盲审五 w37m-6）。 */
        const nearEnd = (d: string, end: string) => ((c) => (c ? <>{nearA(d)}{tidy(c + end)}</> : <span className="alm-nw">{nearA(d)}{end}</span>))(chong(d));
        // 人和房子一起问的：不合的全在人身上，房子没事也说一声（r17h-4）
        const houseOk = !ZX_NOFACE[ran.event as EventId] && (xz?.veto.length || xz?.minor.length) && ![...(xz?.veto ?? []), ...(xz?.minor ?? []), ...mind].some((x) => /房子|坐向|朝向|大门|五黄/.test(x)) ? '，都在人身上，和房子没有不合' : '';
        const shareDay = dayCn, nr = res.near;
        const swapSay = best.length && !nr ? [`这几天可以：${best.slice(0, 3).map((b) => [b.date, levelText(b)]).sort().map(([d, t]) => `${shareDay(d)}（${t}）`).join('、')}`] : nr ? [`最近${nr.t === '平' ? '能办的一天' : '的好日子'}：${shareDay(nr.d)}（${nr.t}）`, ...(nr.best ? [`更好的一天：${shareDay(nr.best.d)}（${nr.best.t}）`] : [])] : [];
        // 填了钟点、那个时辰是凶的：大字先答他问的这个钟点
        const hBad = !!h && good && xiongH(h.verdict), clock = ran.time.replace(/^0/, '');
        const lvTone = lv === '上吉' || lv === '次吉' ? 'ji' : xiongH(lv) ? 'xiong' : 'ping';
        return (
          <>
            <Spend input={ran} />
            <Answer
              tone={lvTone}
              // 第十轮 p22-4 p24-7 v10-N7：凶日只说换一天，不再列好时辰、「挑某时办最稳妥」
              head={`${md(ran.date).replace(/（.*$/, '')}：${lv}${!good ? '，换一天办' : hBad ? `，但 ${clock} ${h!.verdict}${recH[0] ? `，改${recH[0].zhi}时（${ZHI_HOUR[recH[0].zhi]}）` : ''}` /* 不知道申时是几点（231） */ : recH[0] ? `，${recH[0].zhi}时最好` : ''}`}
              // 按谁的出生年算写在下面「看的是」那一行，这里不再报一遍
              say={isXiong && why ? `这天不合适办「${eventLabel(ran.event as EventId)}」：${why}。${evNote}` /* 大字已说「换一天办」，不再接一句「另挑日子」 */ : `这天办「${eventLabel(ran.event as EventId)}」：${verdictOf(j).replace(/^但/, '')}。${why ? `${/差一点/.test(verdictOf(j)) ? why.replace(/，所以差一些$/, '') /* 前一句刚说「比上吉差一点」 */ : why}。` : ''}${evNote}`}
              rows={[
                ['看的是', <>{nwList([ran.event === 'zhuangxiu' ? '室内装修不看朝向' : ran.place && ran.place !== '家' ? `${ran.place}${dir(ran.shan)}` : dir(ran.shan), ...zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia)).split(/[，、]/)].filter(Boolean), '，')}{lack && <small>{tidyUser(`${lack}没填生日，没算`)}</small>}{hasBirth && ran.birth && ran.birth === (leadBirth(jia) ?? '') && same ? <small>{tidyUser(`生日取自「我家」${jia.name && jia.name !== '我家' ? `的「${jia.name}」` : ''}`)}</small> : !same && !(hasBirth && !places.length) && <small>{tidy(places.length ? `生日或朝向改过，按这里填的算，不按「我家」` : ran.event === 'zhuangxiu' ? '没填生日，只看这一天本身' : '没填生日，只看大门朝向')}</small>}{luck && <small>{tidyUser(`${typedBirth(jia, ran.birth) ? '你' : ln}${luck}`)}</small>}</>],
                // 第十一轮 r17-8、r22-4：日子本身不好时直说，不只写「相合」；没用到房子的不说「人和房子」
                [ZX_NOFACE[ran.event as EventId] ? '和人合不合' : '和人、和房子合不合', <>{isXiong && hasBirth && !xz?.veto.length && !xz?.minor.length ? `${houseUp ? `和房子朝向相合，和${jw}没有相合${xz!.notes.some((x) => /^月建.冲本命/.test(x)) ? '，这个月还相冲' : ''}。光看房子是「平」，把${jw}也算上就是「凶」` : hits.length ? `${xz?.good.length ? '有合有冲' : calm}，这天本身也不好` : `${xz?.good.length ? '合得来' : calm}，是这天本身不好`}` : tidyWords(famSay + houseOk)}{fam || mind.length ? [...fams.map((x) => yy(noJuan(plainXz(x, solo, false, ow)).replace(/。$/, ''))).filter((x) => !why.includes(x)) /* 上面那句刚说过的不再说一遍（App-13） */, ...mind].map((x) => <small key={x}>{tidy(x)}</small>) : !hasBirth ? <small>{tidy("填了生日，再看和家里人的生年合不合")}</small> : null}</>],
                ...(h && good ? [['你填的时辰', <>{hBad ? <>{tidy(`${PERIOD[span.zhi] ?? ''} `)}<Tag tone="xiong">{h.verdict}</Tag></> : tidy(`${PERIOD[span.zhi] ?? ''}：${h.verdict}`)}<small>{tidy(`${xiongH(h.verdict) && !mineOf(h.bad, solo, ow, shopN).length ? '这个时辰本身不宜办这件事；' : ''}${[...mineOf(h.bad, solo, ow, shopN), ...mineOf(h.good, solo, ow, shopN)].join('；') || `和${jw}不冲不合`}`)}</small></>] as [string, ReactNode]] : []),
                ...(hl && good ? [['好时辰', <>{nwList(hl.split('、'))}{(recH.length > 1 || moreH.length > 0) && <small>{tidy([recH.length > 1 ? `按钟点先后列；最好的是${recH[0].zhi}时` : '' /* v13-B5：标题「戌时最好」下面辰时在前 */, moreH.length ? `${moreH.map(hourLabel).join('、')}也很好` : ''].filter(Boolean).join('；'))}</small>}{recMind.map((x) => <small key={x}>{tidy(x)}</small>)}</>] as [string, ReactNode]] : []),
              ]}
            />
            {solo && <SaveBirth me={{ birth: ran.birth, ...bornOf(jia, ran.birth) }} />}
            <Todo
              items={[
                ...(best.length && (isGood(j) || !res.near) ? (isGood(j) ? [] : [`换成${md(best[0].date)}（${levelText(best[0])}）${best.length > 1 ? '，或下面列的别的日子' : ''}。`])
                  : ran.date.slice(0, 7) < today.slice(0, 7) ? ['这个月已过，请选本月或之后的月份。']
                  : [<>{tidy(best.length ? `${monOf}剩下的日子最好也只是「平」。` : `${monOf}剩下的日子里没有合适的${res.near ? '。' : '，可以换下个月再看。'}`)}{res.near && <>{res.near.best ? <span className="alm-nw">最近 </span> : `最近${res.near.t === '平' ? '能办的一天' : '的好日子'}是`}{nearEnd(res.near.d, res.near.best ? '，' : '。')}{res.near.best && <>更好的{nearEnd(res.near.best.d, '。')}</>}</>}</>]),
                // 第四轮 I-34：避开的时辰写出钟点（如开业的店避开午时 11–13 点）
                // 设计复审 g4-50：要避开的比好时辰多时，不列一长串避开的，直说挑哪几个好时辰
                ...(!good ? [] : avoidH.length && recH.length && recH.length < avoidH.length ? [<>{tidy(`${ran.event === 'kaiye' ? '开门、剪彩这一刻' : ''}挑上面的好时辰最稳妥；另有 ${avoidH.length} 个时辰要避开（${badH.length ? `和${hasBirth ? jw : '房子朝向'}不合的${badSelf.length ? '，加上 ' : ''}` : ''}${badSelf.length ? `${windowText(win)}里本身不好的` : ''}），`)}<OpenMore title="这一天">看是哪几个、为什么</OpenMore>。</>]
                  : avoidH.length ? [<>避开{ran.event === 'kaiye' ? <>{nwList(avoidH.map(hourLabel), '、', '：')}开门、剪彩这一刻避开就行，营业<span className="alm-nw">照常。</span></> : nwList(avoidH.map(hourLabel), '、', '。')}</>] : []),
                // 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶时提醒（不改等级）
                ...(expecting(jia, ran.date) && taishenWarn(j.lunarLabel, dayGz(ran.date), ran.event as EventId) ? [`${taishenWarn(j.lunarLabel, dayGz(ran.date), ran.event as EventId)}。`] : []),
                ...(expecting(jia, ran.date) && youshenPreg(dayGz(ran.date), ran.event) ? [`${youshenPreg(dayGz(ran.date), ran.event)}。`] : []), // 第八轮 R4-1：安床日游神只给家有孕妇的
                <>到<PickLink id="zuoxiang" from="房子朝向配日子" told={zxJia(jia, ran.shan, ran.birth)} className="dj-inline" href={`#/pick?e=${ran.event}&m=${ran.date.slice(0, 7)}`}>选日子</PickLink>看{eventLabel(ran.event as EventId)}整个月的日子。</>,
              ]}
            />
            <ShareBar key={JSON.stringify(ran)} tool="房子朝向配日子" path="zuoxiang" big={`${shareDay(ran.date)}${eventLabel(ran.event as EventId)}：${isXiong ? '不宜' : lv}` /* 发到家里群的，先说哪天办什么事；凶、大凶只说不宜 */} lines={[...(good ? [] : swapSay), `${ran.event === 'zhuangxiu' ? '室内装修不看朝向' : dir(ran.shan)}${hasBirth ? `；和${jw === '你' ? '我' : jw}：${famSay}` : ''}`, ...(hBad ? [`${clock} 是${h!.verdict}${recH[0] ? `，改${recH[0].zhi}时（${ZHI_HOUR[recH[0].zhi]}）` : ''}`] : []), ...mind.map(sayPage) /* 和页面同一句（页面过 tidy，这里是纯文字） */, ...(hl && good ? [`好时辰：${hl}${moreH.length && recH.length + moreH.length <= 3 ? `；${moreH.map(hourLabel).join('、')}也很好` : ''}`.replace(NOON_TAG, '')] : []) /* 图上一条最多两行（D-0047 第 53 条）：钟点留着，「早上」「下午」省掉；连「也很好」的超过三个时辰，只列好时辰 */]} />
            {best.some((b) => b.date !== ran.date) && (() => {
              // 年里的几条（年克山家这类）整个月都一样：列表上面说一次，每行只写那天自己的
              const list = [...best].sort((a, b) => a.date.localeCompare(b.date)); // 按日子先后列，好坏看每行的标签（App-79）
              const lines = list.map((b) => zxOf(b.zonghe?.xz, b.date));
              const allYear = lines[0].年.filter((x) => x.mark !== '·' && lines.every((l) => l.年.some((y) => y.text === x.text)));
              return <section>
              <h3 className="dj-h">{tidy(`${monOf}可选的日子`)}</h3>
              {allYear.map((x) => <p key={x.text} className="dj-scope">{tidy(fams.some((f) => yy(noJuan(plainXz(f, solo, false, ow))).replace(/。$/, '') === noJuan(x.text).replace(/。$/, '')) ? `上面说的${yy('今年')}那一条，下面几天都一样。` /* 整句在上面卡里说过 */ : `下面几天都一样：${noJuan(x.text).replace(/。$/, '')}。`)}</p>)}
              {!hasBirth && <p className="dj-scope">{tidy('填了家人生日，可再看合不合。')}</p>}
              {onlyFlat && <p className="dj-scope">{tidy("这个月都只是「平」。想挑吉日，可以看看别的月份。")}</p>}
                <div className="dj-zx-days">
                  <TagTable
                    caption={`${monOf}可选的日子`}
                    rows={list.map((b, i) => {
                      const l = lines[i];
                      const first = [...l.日, ...l.月, ...l.年.filter((x) => !allYear.includes(x) && !allYear.some((y) => y.text === x.text))].find((x) => x.mark !== '·');
                      const b5 = levelText(b);
                      return {
                        tone: b5 === '上吉' || b5 === '次吉' ? 'ji' : 'ping',
                        tag: b5,
                        main: <>{nearA(b.date, true /* 年份写在小标题里 */)}{b.date === ran.date && <span className="alm-nw">（正在看）</span>}</>,
                        on: b.date === ran.date,
                        // 第四轮 I-47：不利的一条不当理由写，改作「留意」
                        // 第八轮 P3（z14-T3）：月忌日、俗忌也标出来（同级排后的原因）
                        sub: tidy(`${!first ? (hasBirth ? `和${jw}不相冲` : '' /* 没填生日的，每行都是「可以办」「不相冲」，不写（App-79） */) : first.mark === '✓' ? noJuan(first.text) : `留意：${noJuan(first.text)}`}${b.zonghe?.why?.some((w) => w.startsWith('交节当天没有能用的时辰')) || b.cautions?.some((c) => c.startsWith('这天没有能用的时辰')) ? '；交节当天没有能用的时辰' : ''}${/(初五|十四|廿三)$/.test(b.lunarLabel ?? '') ? '；逢月忌日（初五、十四、廿三）' : ''}${dayTags(b).map((t) => `；${t}`).join('')}`.replace(/^；/, '')),
                      };
                    })}
                  />
                </div>
              {/* fix16 E-19：不足三名时不说「列前三名」 */}
              {trial && best.length >= 3 && <p className="dj-scope">{tidy("免费列最好的三天，会员最多列五天，都按日期先后排。")}</p>}
            </section>; })()}
            <More title={`${((who) => (whyLow || !who ? `这一天为什么是「${lv}」` : `这一天和${who}合不合`))([hasBirth && '人', !ZX_NOFACE[ran.event as EventId] && '房子'].filter(Boolean).join('、')) /* 没填生日、又不看朝向的，不问「和人、房子合不合」 */}（年、月、日、时辰逐项）` /* 2026-12-22：没有要解释的原因时，下面逐项常是「一般」「好」，标题不再问「为什么是大凶」 */}>
              {whyLow && <p>{tidy(yy(noJuan(whyLow)))}</p>}
              <table className="dj-zx">
                <tbody>
                  {(['年', '月', '日'] as const).map((k) => (
                    <tr key={k} className={rowTag(rows[k])[1]}>
                      <th scope="row">{tidy(span[k])}</th>
                      <td><em>{rowTag(rows[k])[0].replace('差一些', lowTag)}</em></td>
                      <td>{tidy(cell(rows[k]))}</td>
                    </tr>
                  ))}
                    <tr>
                      <th scope="row">时辰</th>
                      <td />
                      <td>
                        {/* 第六轮 I-33：相合的时辰没进推荐的，说清为什么（旬空、不在时段里……），不和推荐打架 */}
                        <p>{tidy(goodH.length ? `和我家生肖${ran.event === 'zhuangxiu' ? '' : '、朝向'}相合的时辰：${orderHours(goodH).map((x) => `${hourLabel(x)}${x.verdict}${/夜间|清早/.test(hourLabel(x)) && /^（不在 /.test(notRec(x)) ? '' /* 已写「夜间」，不再说不在白天时段里 */ : notRec(x)}`).join('、')}` : hasBirth ? '这天没有特别合我家的时辰' : '没填生日，时辰没按家里人的生肖挑')}</p>
                        {avoidH.length > 0 && <p>{tidy(["避开：", avoidH.map((x) => `${x.zhi}时（${x.range}，${hourTag(x.zhi)}），${badH.includes(x) ? [...new Set(mineOf(x.bad, solo, ow, shopN).map((r) => r.replace(/^\S时：/, '')))].join('；又') : `本身${x.verdict}`}`).join('；')])}</p> /* 推算 C9：钟点一个括号，原因跟在后面，不括号套括号 */}
                      </td>
                    </tr>
                </tbody>
              </table>
              <p>{tidy('年从立春算起，月按节气分。')}</p>
              {noHourOut.length > 0 && <p>{tidy(`${noHourOut.map((d) => md(d.date)).join('、')}：这件事的时段里没有能用的时辰，最多算「平」。`)}</p>}
            </More>
          </>
        );
      })()}
      </div>
    </div>
  );
}
