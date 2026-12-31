/**
 * 提醒与小组件（D-0038 第四节，第十轮 p36-6、p20-3）。App 里：四种提醒各自开关、小组件怎么放；网页版：订一份日历，或把定好的日子、家人生日加到日历。
 * 全部默认关；打开第一个开关时才向系统要通知权限。
 */
import { Fragment, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { nowClock, ymd } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { currentLang } from '../domain/lang';
import { anyOn, eveningAt, TA_RING, type LunarDay, type RemindSet } from '../domain/remind';
import { apiBase, tzName } from '../services/api';
import { gzFor, jiaDue, meBirth, useJia, type Jia } from '../services/jia';
import { hasNativeBridge } from '../services/platform';
import { SettingsLink } from './NoNotify';
import { useTa } from '../services/ta';
import { dailyLeft, doneDates, isSmall, putAsk, putDailyCal, readDailyCal, useOpen, type DailyCal } from '../services/homeLine';
import { calIn, calSays } from '../services/nextAsk';
import { useBadPicks } from '../services/pickedCheck';
import type { Coming } from '../services/picked';
import { CalBirth, DriveAsk, PickChanges } from './PickedDays';
import { putDrive, trips, useDrive } from '../services/drive';
import { myDigest } from '../services/digest';
import { dueSay } from '../services/homeYear';
import { nextUp, NO_NOTIFY, permission, readRemind, saveRemind, asked, setAsked, taOn, turnOn, useRemind } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { MonthlyCal } from './MonthlyCal';
import { DateBox } from './DateBox';
import { dateLabel } from '../domain/calendarShare';
import { dropLabel, yearsIn } from '../domain/familyDays';
import { copyWords } from './dianji/toolShare';
import { guonian } from '../domain/guonian';
import { mournYear, readFamily } from '../services/family';
import { endR, tidy, tidyUser, toldAs } from './tidy';
import { Tear } from './Tear';
import { ZaoPick } from './ZaoPick';
import './next.css';
import './review-jia.css'; // PickChanges 那张卡的样式在里面（38h-排1）
import './remind.css';

const shortIn = (xs: { date: string }[]) => { const yr = yearsIn(xs.map((x) => x.date), nowClock().day); return (d: string) => dateLabel(d).replace(/^\d{4}年/, yr(d)); };
/** 家里的日子只在「我的」记和看（D-0040 第六节），这里只管到时说一声。 */
const TO_MINE = <a className="alm-nw" href="#/wode">去「我的」记和看<span className="go" aria-hidden="true"> ›</span></a>;

/** 从哪儿点进来的就把那一格放最上面（N08-4、N09-4、N11-5：要「每天说一句」，得滚过十四位神）：day、birth、picked、week、cut、desk。 */
const useTo = () => {
  const read = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('to') ?? '';
  const [to, set] = useState(read);
  useEffect(() => { const on = () => set(read()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return to;
};
/** 冲着哪一格点进来的，那格最前；别的次序固定，开没开着、定没定日子都一样（原来开着的排前，「我拜的神」「每天说一句」忽上忽下）。 */
const inOrder = (cards: [string, ReactNode][], to: string) => { const at = (k: string) => (k === to ? 0 : 1); return [...cards].sort((a, b) => at(a[0]) - at(b[0])).map(([k, x]) => <Fragment key={k}>{x}</Fragment>); };

export function RemindView() {
  const today = nowClock().day;
  const picks = useOpen(today);
  const [jia] = useJia();
  const [shen, setShen] = useState<string[]>([]);
  const [when, setWhen] = useState<When>(() => () => []);
  useEffect(() => {
    let live = true;
    import('../domain/lunarNext').then((m) => { if (live) { setShen(m.SHEN.map(([n]) => n)); setWhen(() => (gods: string[]) => m.shenDays(gods, nowClock().day).sort((a, b) => a.date.localeCompare(b.date))); } }, () => {});
    return () => { live = false; };
  }, []);
  return (
    <div className="remind-page">
      <h1>{hasNativeBridge() ? '提醒与小组件' : '提醒'}</h1>
      <PickChanges />
      {hasNativeBridge()
        ? <AppRemind picks={picks} shen={shen} when={when} />
        : <WebRemind jia={jia} picks={picks} shen={shen} when={when} />}
    </div>
  );
}

/** 定好的日子：每一天后面能去掉（p37-N2：加到日历自动记下的也能删）。 */
const Picks = ({ xs }: { xs: Coming[] }) => { const bad = useBadPicks(), short = shortIn(xs); return xs.length ? <ul className="home-rows">{xs.map((x) => <li key={x.key} className={x.sang ? 'is-sang' : undefined}><a href={x.hash}><b>{tidyUser(x.name)}</b><small>{tidy(`${short(x.date)}，${dueSay(x, nowClock().day)}`)}</small>{bad.has(`${x.event}|${x.date}`) && <small className="is-heed">{tidy(bad.get(`${x.event}|${x.date}`)!)}</small>}</a><span className="mine-acts">{x.event && x.date > nowClock().day /* 和「我的」同一排：换一天是按钮，去掉淡一点 */ && <button type="button" aria-label={`换一天，${x.name}`} onClick={() => { location.hash = `#/pick?e=${x.event}&m=${x.date.slice(0, 7)}&huan=${x.date}`; }}>换一天</button>}<button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, nowClock().day)} onClick={x.drop}>去掉</button></span></li>)}</ul> : <p className="remind-note">{NO_PICK}</p>; };
/** 我拜的神（p20-3）：App 排提醒、网页写进订阅，记在同一处。 */
/** 格子里只写常叫的那个：「天妃娘娘（妈祖）」折成两行、把那颗撑高；存的、订阅地址里还是全名。 */
const godWord = (n: string) => /（(.+)）/.exec(n)?.[1] ?? n;
type When = (gods: string[]) => LunarDay[];
function Gods({ shen, on, when, set }: { shen: string[]; on: string[]; /** 勾了当场写是哪天（N15-4） */ when: When; set: (v: string[], added: boolean) => void }) {
  const days = when(on), short = shortIn(days);
  return <><div className="remind-chips is-3" role="group" aria-label="我拜的神">
    {shen.map((n) => { const has = on.includes(n); return <button key={n} type="button" aria-pressed={has} onClick={() => set(has ? on.filter((x) => x !== n) : [...on, n], !has)}>{godWord(n)}</button>; })}
  </div>
  {on.includes('财神') && <p className="remind-note" role="status">{tidy('以后首页和每天那句都写今天财神在哪边。')}</p> /* p04h-4 */}
  {days.length > 0 && <ul className="remind-lines" role="status">{days.map((x) => <li key={x.name + x.date}><span className="alm-nw"><a href={`#/today?d=${x.date}`}>{endR(short(x.date)) /* 只有日期是链接：整句连着折行时，下划线拖到行尾空白处（211-6） */}</a>：</span>{tidy(`${x.what?.includes(x.name) ? x.what : x.what ? `${x.name}，${x.what}` : x.name}，农历${x.lunar}`)}</li>)}</ul>}
  <p className="remind-note"><a href="#/wode?shen=">{tidy('这里没有的神，')}<span className="alm-nw">自己记一个<span className="go" aria-hidden="true"> ›</span></span></a></p></>;
}
/** 十四位神收着，点开再挑；选过的、冲着它来的先摊开。 */
const GodsFold = ({ cls, say, to, on, children }: { cls: string; say: string; to: string; on: string[]; children: ReactNode }) => { const [open] = useState(on.length > 0 || to === 'gods'); return <details className={`${cls} remind-fold`} open={open || to === 'gods'}><summary><span><b role="heading" aria-level={2}>我拜的神</b><small>{tidy(on.length ? `${on.slice(0, 3).map(godWord).join('、')}${on.length > 3 ? ` 等 ${on.length} 位` : ''}，${say}` : `观音、关公、财神、妈祖这些，${say}`)}</small></span></summary>{children}</details>; };
const NO_PICK = <>{tidy('还没有定下的日子。')}<a className="alm-nw" href="#/pick">去选日子<span className="go" aria-hidden="true"> ›</span></a></>;

/** 题目、一句话、开关在一行；细的、能改的，开了才摊开（新来的原来先看见十张卡的长说明，不知道开哪样）。 */
function Row({ on, set, title, say, children }: { on: boolean; set: (v: boolean) => void; title: string; say: string; children?: React.ReactNode }) {
  const id = useId();
  return (
    <section className="remind-card">
      <label className="remind-switch is-head"><span><b role="heading" aria-level={2}>{tidy(title)}</b><small id={id}>{tidy(say)}</small></span><input type="checkbox" role="switch" aria-label={title} aria-describedby={id} checked={on} onChange={(e) => set(e.target.checked)} /></label>
      {children}
    </section>
  );
}

/** 家里人还不知道怀孕的：打开这颗，锁屏、桌面、手机日历一个字不写（盲审七 y56f-5）；默认照旧先说胎神（D-0042、D-0044）。 */
function YunRow() {
  const r = useRemind(), [jia] = useJia(), app = hasNativeBridge();
  const [told] = useState(() => !!asked().yun), on = !!jia.pregnant || !!jiaDue(jia, nowClock().day), first = on && !told && !r.yun && anyOn(r);
  useEffect(() => { if (first) setAsked('yun', 'x'); }, [first]); // 头一次开提醒时提一句，以后不再提
  if (!on) return null;
  return (
    <section className="remind-card">
      <label className="remind-switch"><span>{tidy(app ? '锁屏上不写怀孕的事' : '手机日历里不写怀孕的事')}</span><input type="checkbox" role="switch" checked={!!r.yun} onChange={(e) => saveRemind({ ...readRemind(), yun: e.target.checked ? true : undefined })} /></label>
      <p className="remind-note">{tidy(r.yun ? '胎神、预产期、产检都不写，旁人看不出来；点开 App 照旧看得到。' : app ? '每天那句、小组件先说胎神在哪，快到时也写预产期。打开这颗就都不写。' : '日历里每天那句先说胎神在哪。打开这颗再放，就不写。')}</p>
      {first && <p role="status">{tidy('提醒开了。不想让旁人看出怀孕的，打开这颗。')}</p>}
    </section>
  );
}
const WEEK = '一二三四五六日';
function AppRemind({ picks, shen, when }: { picks: Coming[]; shen: string[]; when: When }) {
  const r = useRemind();
  const ta = useTa();
  const drive = useDrive(), car = drive.on;
  const [perm, setPerm] = useState<'granted' | 'denied' | 'prompt'>();
  const [days, setDays] = useState<DigestDay[]>([]);
  const [next, setNext] = useState<Awaited<ReturnType<typeof nextUp>> | null>(null); // null：还没取到
  const [miss, setMiss] = useState(false);
  const [no, setNo] = useState(0); // 点了不允许几回
  const [turn, setTurn] = useState(''); // 改的钟点跨过了晚上 6 点：先问一句，不自己跳成「晚上说明天」（N13-6）
  const to = useTo();
  useEffect(() => {
    const see = () => { if (!document.hidden) void permission().then(setPerm, () => {}); };
    see();
    document.addEventListener('visibilitychange', see); // 去系统设置里打开回来，提示自己消失
    void myDigest().then(setDays, () => setMiss(true));
    return () => document.removeEventListener('visibilitychange', see);
  }, []);
  // 给看一眼真排出来的头一条，不另写示例（D-0047：和排进手机的同一个结果）
  const rKey = JSON.stringify(r);
  useEffect(() => { let live = true; void nextUp(r).then((v) => { if (live) setNext(v); }, () => { if (live) setNext(undefined); }); return () => { live = false; }; }, [days, rKey, drive.far, drive.on /* 开了「好不好走」，那句当场跟着变（N18-W） */]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = async (p: Partial<RemindSet>, on: boolean) => {
    if (p.picked === false) setAsked('picked', 'off');
    if (p.birth === false) setAsked('birth', 'off'); // 自己关掉的，以后记了新的生日也不再替他开
    if (!on) return saveRemind({ ...readRemind(), ...p });
    if (!p.birth && !readRemind().birth && !asked().birth && (readFamily().length || ta)) setAsked('birth', 'x'); // 正在这儿自己挑：没点的「家里的日子」不替他开（birthOn）
    await turnOn(p);
    const p1 = await permission();
    setPerm(p1);
    if (p1 === 'denied') setNo((n) => n + 1);
  };
  // 在页面下面点开的：那句「没允许通知」在页顶，屏上看不见，等于没回话（模拟器 2026-12-25）。等那句换上去了再直接跳过去：慢慢滑的，换字时页面高度一变就断在原处
  useEffect(() => { if (no) document.querySelector('.remind-warn')?.scrollIntoView({ block: 'center' }); }, [no]);
  const any = anyOn(r), [fang] = useState(!!r.fang); // 进来时开着的，关掉以后那一格不马上收走
  const mine = <Row on={!!r.picked} set={(v) => void change({ picked: v }, v)} title="定好的日子" say="提前 7 天、前一晚 8 点、当天早上各说一次。">
    {r.picked && <details className="remind-other"><summary>哪些会多说几次</summary><p className="remind-note">{tidy('婚礼、搬家、开业、装修、立碑要早准备，提前 45 天多说一次，定得更早的，单子上没勾的每三周问一回；出远门提前两周多说一次；理发、约饭只说前一晚和当天；每月都记的说前一晚和当天，还款的早几天说。搬完家、做完手术的，过一阵再问一声。提前 7 天正赶上过年的，挪到年前说。')}</p></details>}
    {r.picked && <label className="remind-switch"><span>{tidy('辞职、看病这类，锁屏上不写是什么事')}</span><input type="checkbox" role="switch" checked={!r.full} onChange={(e) => void change({ full: e.target.checked ? undefined : true }, !e.target.checked)} /></label> /* 近视手术不怕人看见的，关掉就写全（10g-A）；和定日卡上那个勾同一个方向，不一正一反（31i-5） */}
    {r.picked && <p className="remind-note">{tidy(r.full ? '辞职、看病、手术这类也写全，要备什么一起说。桌面和首页上照旧不写；自己勾了「不写是什么事」的，锁屏上也不写。' : '只写「明天有件你记下的事」，点开才看得到是什么。别的事照写名字；有哪件不想写出来的，在那件的卡片上勾「不写是什么事」。')}</p>}
    <Picks xs={picks} />
  </Row>;
  return (
    <>
      <p className="remind-note">{tidy('要哪样开哪样，随时能关。一个早上最多一条。')}</p>
      {any && perm === 'denied' && <p className="remind-warn" role="alert">{tidy(NO_NOTIFY)}<span className="remind-chips"><SettingsLink chip />{/* 系统设置里本 App 那一页；回来时上面 see() 会重查 */}</span></p>}
      {any && perm === 'prompt' && <p className="remind-warn" role="alert">{tidy('还没允许通知，开了也收不到。')}<span className="remind-chips"><button type="button" className="is-main" onClick={() => void change({}, true)}>去允许</button></span></p>}
      {inOrder([
      ['day', <Row on={!!r.daily} set={(v) => void change({ daily: v ? '08:00' : undefined }, v)} title="每天说一句" say="这天宜什么、你哪样顺、几点好；不好的日子说能照常做什么。">
        {(r.daily || to === 'day') && <div className="remind-chips" role="group" aria-label="什么时候说">{([['08:00', '早上说今天'], ['21:00', '晚上说明天']] as const).map(([t, s]) => <button key={t} type="button" aria-pressed={!!r.daily && eveningAt(r.daily) === eveningAt(t)} onClick={() => void change({ daily: t }, !r.daily)}>{s}</button>)}</div>}
        {r.daily && <>
          <label className="remind-time">{tidy('几点提醒')}<DateBox type="time" value={turn || r.daily} onChange={(e) => { const v = e.target.value; if (!v) return; const over = eveningAt(v) !== eveningAt(r.daily!); setTurn(over ? v : ''); if (!over) void change({ daily: v }, false); }} /></label>
          {turn && <div className="remind-turn" role="group" aria-label="改成这个钟点"><p role="status">{tidy(`${turn} 响的，说的是${eveningAt(turn) ? '明天' : '今天'}。`)}</p><div className="remind-chips"><button type="button" onClick={() => { void change({ daily: turn }, false); setTurn(''); }}>{tidy(`就 ${turn}，说${eveningAt(turn) ? '明天' : '今天'}`)}</button><button type="button" onClick={() => setTurn('')}>不改了</button></div></div>}
          <div className="remind-chips is-week" role="group" aria-label="周几响">{[...WEEK].map((w, i) => { const all = r.wd ?? '1234567', k = String(i + 1), on = all.includes(k); return <button key={k} type="button" aria-label={`周${w}`} aria-pressed={on} disabled={on && all.length === 1} onClick={() => { const v = [...'1234567'].filter((x) => (x === k ? !on : all.includes(x))).join(''); void change({ wd: v.length < 7 ? v : undefined }, false); }}>{w}</button>; })}</div>
          <p className="remind-note">{tidy('点掉的那几天不响。')}</p>
          {!drive.on && (drive.far || trips().length > 0) && <label className="remind-switch"><span>{tidy('带上跑长途避开几点')}</span><input type="checkbox" role="switch" checked={!!drive.far} onChange={(e) => { putDrive({ far: e.target.checked ? true : undefined }); if (!e.target.checked) putAsk('far', 'x'); /* 关过的不再问（r03g-3） */ }} /></label>}
          {!drive.on && drive.far && <label className="remind-time">{tidy('平常几点出家门（选填）')}<DateBox type="time" value={drive.t ?? ''} onChange={(e) => putDrive({ t: e.target.value || undefined })} /></label> /* r03 最想要的：避开几点后面接「你 6 点 40 分走，9–11 点找地方歇一歇」 */}
        </>}
        {miss && !days.length && <p className="remind-note" role="status">{tidy('没取到往后的日子，过一会儿自动再试。')}</p>}
        {next === null && <blockquote className="remind-peek is-wait" aria-hidden="true" />}{/* 先占好位置：晚半秒才出，会把下面的开关推走（盲审七 y46f-19） */}
        {next && <blockquote className="remind-peek"><small>{tidy(r.daily ? (next.daily ? '下一条会是这样' : '先响的是别的提醒，会是这样' /* 每天那句点掉了周三，周三响的是家里的日子：不写明像星期没设成（盲审六 x38m-3）；给的照旧是真排的头一条（D-0047 第 26 条） */) : '开了以后是这样') /* 没开的时候不说「下一条」 */}</small>{next.say /* 锁屏上也是排满再折，不按词收短（盲审六 x43f-L6） */}</blockquote>}
      </Row>],
      ['yun', <YunRow />],
      ['picked', mine],
      ['drive', car && <section className="remind-card"><h2>出车</h2><DriveAsk /></section>],
      ['cut', (r.cut || doneDates(nowClock().day).some((x) => x.event === 'titou')) /* 剪过一回的，那一问没点也能在这里开（r25d-2） */ && <Row on={!!r.cut} set={(v) => void change({ cut: v }, v)} title="该理发了" say="剪完满三周起，头一个合适的日子提前三天说，好先约。">
        {r.cut && <p className="remind-note">{tidy('过年前会早点说；到四周还没有合适的，就那天说。')}</p>}
      </Row>],
      ['fang', (r.fang || to === 'fang' || fang) && <Row on={!!r.fang} set={(v) => void change({ fang: v }, v)} title="我家九宫格" say="每个月换的那天上午 10 点说一声：坐着办事换成朝哪边，动工哪边能动、哪边要避。">
        <p className="remind-note"><a href="#/tuisuan/wojia">看这个月的图<span className="go" aria-hidden="true"> ›</span></a></p>
      </Row>],
      ['birth', <Row on={!!r.birth} set={(v) => void change({ birth: v }, v)} title="家里的日子" say="生日、忌日、纪念日、宝宝满月这些：提前几天、前一晚、当天各说一次。">
        <p className="remind-note">{TO_MINE}</p>
      </Row>],
      ['fest', <Row on={!!r.fest} set={(v) => void change({ fest: v }, v)} title="过节" say="小年、除夕、清明、端午、中秋、冬至这些，提前 3 天说一声照老规矩做什么。">
        {r.fest && <><p className="remind-note">{tidy('腊八、小年、除夕前一晚再说一次；正月初九拜天公，前一晚说。除夕前一个多月、腊八过后、腊月十九各说一次过年安排。')}</p><ZaoPick /></>}
        {!r.fest && !!r.call && r.call >= nowClock().day && <label className="remind-switch"><span>{tidy(`${shortIn([{ date: r.call }])(r.call)}给家里打电话，到点说一声`)}</span><input type="checkbox" role="switch" checked onChange={() => void change({ call: undefined }, false)} /></label> /* 在过年安排里开的，这里要看得见、关得掉（盲审四 v19m-9） */}
      </Row>],
      ['week', <Row on={!!r.week} set={(v) => void change({ week: v }, v)} title="下周怎么安排" say="周日晚上 7 点说一声：下周家里有什么日子、哪几天吉利。都没有就不响。">
        <p className="remind-note"><a href="#/zhou">先看这一周<span className="go" aria-hidden="true"> ›</span></a></p>
      </Row>],
      ['moon', <Row on={!!r.moon} set={(v) => void change({ moon: v }, v)} title="初一、十五" say={`前一晚${r.moonAt ? ` ${r.moonAt} ` : ' 8 点'}说一声，要拜神、上香、吃斋的好准备。`}>
        {r.moon && <label className="remind-time"><span className="is-lab">{tidy('前一晚几点')}</span><DateBox type="time" value={r.moonAt ?? '20:00'} onChange={(e) => { const v = e.target.value; if (v) void change({ moonAt: v === '20:00' ? undefined : v }, false); }} /></label> /* 要改成晚上 11 点半的（r05h） */}
        {r.moon && <label className="remind-switch"><span>{tidy('当天早上也说一声')}</span><input type="checkbox" role="switch" checked={!!r.moonAm} onChange={(e) => void change({ moonAm: e.target.checked || undefined }, e.target.checked)} /></label>}
        {r.moon && r.moonAm && <label className="remind-time"><span className="is-lab">{tidy('当天几点')}</span><DateBox type="time" value={r.moonAmAt ?? (r.daily && !eveningAt(r.daily) ? r.daily : '08:00')} onChange={(e) => { const v = e.target.value; if (v) void change({ moonAmAt: v }, false); }} /></label>}
      </Row>],
      ['ya', <Row on={!!r.ya} set={(v) => void change({ ya: v }, v)} title="初二、十六做牙" say="做生意拜土地公的，前一晚 8 点说一声。">{r.ya && <p className="remind-note">{tidy('正月不做，二月初二头牙起。')}</p>}</Row>],
      ['gods', shen.length > 0 && (
        <GodsFold cls="remind-card" say="神诞前一晚提醒" to={to} on={r.gods ?? []}><Gods shen={shen} when={when} on={r.gods ?? []} set={(gods, added) => void change({ gods }, added)} /></GodsFold>
      )],
      ['ta', ta && <Row on={taOn(r)} set={(v) => void change({ ta: v ? true : 'off' }, v)} title={`和${ta.name}合适见的日子`} say={TA_RING} />],
      ['desk', <section className="remind-card">
        <h2>放到桌面和锁屏</h2>
        <p className="remind-note">{tidy('不用打开 App 就看得到今天怎么样；定了日子的，倒数还有几天。')}</p>
        <ol className="remind-steps">
          <li>{tidy('桌面：长按空白处，点左上角「编辑」（新系统是一把小刷子），再点「添加小组件」，搜「黄历」，左右滑着挑一款。')}</li>
          <li>{tidy('锁屏：长按锁屏，点「自定」，选「锁定屏幕」，点时间下面那一栏，找「黄历」。')}</li>
        </ol>
        <div className="tear-go"><Tear /><p className="remind-note">{tidy('桌面有两款：「撕历」是这样，像日历上撕下来的一页，每天早上自己换；「今日黄历」说今天怎么样、几点好。')}</p></div>
      </section>],
      ], to)}
      <details className="remind-other"><summary>家里人一起看：订到各自的日历</summary><CalFeed shen={shen} when={when} /></details>
    </>
  );
}

const FEEDS: [string, string, string][] = [['moon', '初一、十五', '前一晚提醒'], ['nian', '过年要备的几天', '尾牙、小年送灶、除夕、初五、初八开工、拜天公，前一晚提醒'], ['ya', '初二、十六做牙', '做生意拜土地公的，前一晚提醒'], ['jie', '节气和节日', '只标在日历上，不响'], ['day', '每天宜什么', '大家通用的，不带生日；几点好也写']];
/** 订一份日历：网页和 App 同一份（r37-3：家里日程在 Google 上共用的，App 里也要能订）。 */
function CalFeed({ shen, when }: { shen: string[]; when: When }) {
  const [jia] = useJia(), me = !!meBirth(jia);
  const r = useRemind();
  const gods = r.gods ?? [];
  const ask = useTo(), to = /^(moon|ya|gods|fest)$/.test(ask) ? 'day' : ask; // 网页都在订日历那一格
  const [ks, setKs] = useState(ask === 'ya' ? ['ya', 'nian'] : ask === 'moon' ? ['moon'] : ask === 'gods' ? [] : to === 'day' ? ['day'] : ['moon', 'nian', 'jie']); // 冲着初一十五、拜的神来的，勾的就是那一样，不是「每天一句」（第三十批第 3 组）
  const [ring, setRing] = useState(false); // 节气和节日也要前一晚响（r26i-3）
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const base = new URL(`${apiBase()}/api/almanac/cal.ics`, location.href);
  base.searchParams.set('k', [...FEEDS.map(([k]) => k).filter((k) => ks.includes(k)), ...(gods.length ? ['god'] : [])].join(','));
  if (gods.length) base.searchParams.set('g', gods.join(','));
  if (r.zao) base.searchParams.set('zao', r.zao); // 选过廿三还是廿四的，只响那一天（r18c-4）
  const tzn = ks.some((k) => /^(day|nian|jie)$/.test(k)) ? tzName(ymd(new Date())) : null; // 除夕那条要写国内几点跨年（N34f-2）
  if (tzn) base.searchParams.set('tzn', tzn);
  if (currentLang() === 'fan') base.searchParams.set('lang', 'zh-Hant');
  if (ks.includes('moon') && r.moonAt) base.searchParams.set('mt', r.moonAt);
  if (ks.includes('jie') && ring) base.searchParams.set('jr', '1');
  // 几点响，照勾了的几样说
  const eve = ks.some((k) => k === 'ya' || k === 'nian' || (k === 'moon' && !r.moonAt) || (k === 'jie' && ring)) || gods.length > 0;
  const rings = [ks.includes('day') && '「每天宜什么」早上 8 点响', ks.includes('moon') && r.moonAt && `初一、十五前一晚 ${r.moonAt} 响`, eve && `${ks.includes('day') || (ks.includes('moon') && r.moonAt) ? '别的' : ''}前一晚 8 点响`].filter(Boolean).join('，');
  const jieSay = ks.includes('jie') && !ring && '节气和节日只标在日历上，不响。';
  const url = base.href.replace(/%2C/g, ',');
  const webcal = base.href.replace(/^https?:/, 'webcal:');
  const copy = async () => { const s = await copyWords(url, false); setMsg(/^已复制/.test(s) ? '地址复制好了，贴到日历的「添加订阅」里。' : '没能复制。上面的地址已经选好，长按它，点「拷贝」。'); if (!/^已复制/.test(s)) { box.current?.focus(); box.current?.setSelectionRange(0, url.length); /* iPhone 上只读的框 select() 选不中 */ } };
  const [went, setWent] = useState(false);
  const subbed = () => { if (ks.includes('day')) setAsked('daily', 'x'); }; // 订了每天一句的，首页不再天天问（r04f-10）
  const only = ask === 'day';
  const feeds = <>
        <div className="remind-feeds" role="group" aria-label="要订哪几样">
          {FEEDS.map(([k, t, s]) => <Fragment key={k}><label><input type="checkbox" checked={ks.includes(k)} onChange={(e) => setKs(e.target.checked ? [...ks, k] : ks.filter((x) => x !== k))} /><span>{t}{s && <small>{tidy(k === 'jie' && ring ? '前一晚提醒' : s)}</small>}</span></label>{k === 'jie' && ks.includes(k) && <label><input type="checkbox" checked={ring} onChange={(e) => setRing(e.target.checked)} /><span>节气和节日，前一晚也响</span></label>}</Fragment>)}

        </div>
        {ks.includes('moon') && <label className="remind-time">{tidy('初一、十五，前一晚几点说')}<DateBox type="time" value={r.moonAt ?? '20:00'} onChange={(e) => { const v = e.target.value; if (v) saveRemind({ ...r, moonAt: v === '20:00' ? undefined : v }); }} /></label>}
        <p className="remind-note">{tidy('家里人的生日、忌日不在这里，也不上传：到「我的」里一次加到日历。')}</p>
        {/* 订的这份在服务器上出、不带家里的事，改不成从简的说法：先说明白（D-0047 第 92 条） */}
        {ks.some((k) => /^(day|nian|jie)$/.test(k)) && mournYear(guonian(ymd(new Date())).eve) /* 订了带过年那几天的，下一个年还在头一年里 */ && <p className="remind-note">{tidy('这份是大家通用的，过年那几天照通常的老习俗写；你家今年从简，照家里长辈说的办。')}</p>}
        {shen.length > 0 && <>
          <GodsFold cls="" say="神诞前一晚提醒" to={ask} on={gods}><Gods shen={shen} when={when} on={gods} set={(v) => saveRemind({ ...r, gods: v.length ? v : undefined })} /></GodsFold>
        </>}
  </>;
  return (
      <section className="remind-card">
        <h2>{tidy('订到手机日历里')}</h2>
        {!only && <p className="remind-note">{tidy('订一次就行，以后自己更新，不想要了在日历里删掉。下面勾的几样改了，才要重订。')}</p>}
        {/* 点「想每天看一眼」来的，只给每天一句，别的收起来（r04-30-3：一整屏神名，以为点错了）；按生日的那份在上面单独一块 */}
        {only && <p>{tidy(`${me ? '也可以订' : ''}大家通用的一份，不带${me ? '你的' : ''}生日：每天写今天宜什么、几点好，早上 8 点响。订一次就行，以后自己更新，不想要了在日历里删掉。勾的几样改了，才要重订。`)}</p>}
        {only ? <details className="remind-other"><summary>初一十五、节气、拜的神也要</summary>{feeds}</details> : feeds}
        {ks.length || gods.length ? (
          <>
            <div className="remind-acts is-two">
              <a href={webcal} onClick={() => { subbed(); setWent(true); }}>订到苹果日历</a>
              <a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer" onClick={subbed}>订到 Google 日历</a>
            </div>
            {went && <p role="status">{tidy('跳出来的窗口里点「订阅」就好。没跳出来的，点下面「别的日历」复制地址。')}</p>}
            <details className="remind-other">
              <summary>别的日历：复制地址</summary>
              <input ref={box} type="text" readOnly aria-label="订阅地址" value={url} />{/* 神名在地址里是一长串 %E8…：只露一行，选中、复制的仍是全的 */}
              <button type="button" onClick={() => void copy()}>复制</button>
              <p role={toldAs(msg)}>{tidy(msg)}</p>
            </details>
            <p className="remind-note">{tidy(`${rings && `苹果手机订阅时会问「移除提醒」，要响的把它关掉：${rings}。`}${jieSay || ''}`)}</p>
            <details className="remind-other"><summary>用 Google 日历，怎么让它响</summary><p>{tidy('在电脑上打开 Google 日历，进「设置」，左边点这份日历，在「全天活动通知」里点「添加通知」。')}</p></details>
          </>
        ) : <p className="remind-note">{tidy('先勾一样。')}</p>}
      </section>
  );
}
/**
 * 每天一句按他的生日：网页发不了通知，一次放 30 天进手机日历。填了生日就一直在，两颗按钮叫法不变，写着放到哪天；快放完接着往后放，不重放（N34g-1、L06g-1、L06g-3、N11g-4）。
 * 后来又定了大事的，日历里那几句不知道，说一声重放更准（L06g-5）。
 */
function DailyCard({ picks, me }: { picks: Coming[]; me: boolean }) {
  const today = nowClock().day;
  const [was, setWas] = useState(readDailyCal);
  const put = useRef<DailyCal | undefined>(undefined), [jia] = useJia(), z = gzFor(jia, meBirth(jia))?.[1];
  if (!me) return ( // 最后那条「点开再放 30 天」点进来，这个网页里没存着的
    <section className="remind-card">
      <h2><span className="alm-nw">每天一句，</span><span className="alm-nw">按你的生日</span></h2>
      <p>{tidy('这个网页里没存着你的生日。加过主屏幕的，从图标打开，到「我的」里点「日历提醒」再放。')}</p>
      <Suspense fallback={null}><CalBirth /></Suspense>
    </section>
  );
  const left = was ? dailyLeft(was, today) : -1, late = was && left >= 0 ? picks.filter((x) => x.date <= was.to && !isSmall(x) && !was.picks.includes(x.key)) : [];
  const from = (eve: boolean) => (was && was.eve === eve && !late.length && left <= 5 ? was.to : '');
  return (
    <section className="remind-card">
      <h2><span className="alm-nw">每天一句，</span><span className="alm-nw">按你的生日</span></h2>
      <p role="status">{tidyUser(!was ? '往后 30 天，每天一句对你怎样，一次加到日历。早上响的说当天，前一晚响的说第二天。'
        : left < 0 ? '加到日历的那 30 天说完了，挑一颗，再放 30 天。'
        : `已放到${dateLabel(was.to).slice(5)}，${was.eve ? '每天前一晚' : '每天早上'} 8 点响。${late.length ? `后来又定了${late.slice(0, 3).map((x) => x.name).join('、')}${late.length > 3 ? `等 ${late.length} 件` : ''}，重放一次更准。` : left <= 5 ? `快说完了，点「${was.eve ? '前一晚' : '早上'} 8 点响」，接着往后放 30 天。` : `想换成${was.eve ? '早上' : '前一晚'}响，点另一颗。`}`)}</p>
      <div className="remind-acts">{([[false, '早上 8 点响'], [true, '前一晚 8 点响']] as const).map(([eve, label]) => <CalendarButton key={label} label={label} name="每天一句" warn={was && left >= 0 && !from(eve) ? '放完看一眼日历，一天有两条的，删掉旧的。' : ''}
        days={async () => {
          const xs = await import('../services/pickedIcs').then((m) => m.dailyIcs(eve, from(eve)));
          if (!xs.length) throw new Error('没取到');
          put.current = { eve, to: xs.at(eve ? -1 : -2)!.date /* 最后一条是「说完了」：前一晚响的，它就在说到的那天 */, picks: picks.map((x) => x.key) };
          return xs;
        }} done={() => { putDailyCal(put.current!); setWas(put.current); setAsked('daily', 'x'); }} />)}</div>
      {/* 一年挑不了几回日子、不想天天响的（r24） */}
      {z && <><p className="remind-note">{tidy('嫌天天响太多的，每月 1 号晚上 8 点响一条：这个月哪天冲你，想办事挑哪天。')}</p><div className="remind-acts"><MonthlyCal z={z} /></div></>}
    </section>
  );
}
function WebRemind({ jia, picks, shen, when }: { jia: Jia; picks: Coming[]; shen: string[]; when: When }) {
  const ask = useTo(), to = /^(moon|ya|gods|fest)$/.test(ask) ? 'day' : ask; // 网页都在订日历那一格
  const me = !!meBirth(jia), [cal] = useState(() => /[?&]from=cal/.test(location.hash));
  const [had] = useState(() => picks.filter(calIn).map((x) => x.key)), rest = picks.filter((x) => !had.includes(x.key)); // 放过的写「已放进」，不再劝他放第二份（L06g-6、N01g-2）
  const feed: [string, ReactNode] = ['day', <>{(me || cal) && <DailyCard picks={picks} me={me} />}{me && <YunRow />}<CalFeed shen={shen} when={when} /></>];
  const all = picks.length > 0 && !rest.length, put = all ? picks : rest;
  const mine = <section className={`remind-card${rest.length ? ' is-got' : ''}`}>
    <h2>定好的日子</h2>
    <Picks xs={picks} />
    {all && <p className="remind-note" role="status">{tidy('都已加到日历。')}</p>}
    {picks.length > 0 && <CalendarButton label={all ? '再加一次' : had.length ? `还没放的 ${rest.length} 个，加到日历` : '加到日历，到时提醒'} name="定好的日子" says={all ? '' : calSays(put, !had.length)} days={() => import('../services/pickedIcs').then((m) => m.pickedIcs(put, jia))} />}
  </section>;
  const kept = !!readFamily().length;
  return (
    <>
      <p className="remind-note">{tidy('网页自己不会响：加到日历，到点由日历说一声。')}</p>
      {inOrder([
      ['picked', picks.length > 0 && mine],
      ...(kept || picks.length ? [] : [feed]),
      ['birth', <section className="remind-card">
        <h2>家里的日子</h2>
        <p className="remind-note">{tidy('生日、忌日、纪念日，能一次加到日历，往后 5 年。')}{TO_MINE}</p>
      </section>],
      ['picked0', !picks.length && mine],
      ...(kept || picks.length ? [feed] : []),
      ], to)}
    </>
  );
}
