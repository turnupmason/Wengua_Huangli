/**
 * 推算「我家九宫格」：点了大门朝哪边，就是一张家里的平面图，八个方向和正中各一句住着就用得上的话，一个节气月换一张。
 * 话和出处在 domain/wojia.ts；从「我家」取什么、每月那一声在 services/wojia.ts；分享图在 wojiaCard.ts。
 * 免费：这个月、下个月、每格的依据天天看；再往后的月份给会员。
 */
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { tidy, tidyUser, withGo, Zw, toldAs } from '../../tidy';
import { openAccount } from '../../AccountFrame';
import { Direction } from '../../JiaParts';
import { BirthInput } from '../../BirthInput';
import { SettingsLink } from '../../NoNotify';
import { scrollBehavior } from '../../motion';
import { menXiang } from '../../../domain/almanacShared';
import { joinLabel } from '../../../domain/products';
import type { Cell, Home, JieMonth, Key, Say, Wojia } from '../../../domain/wojia';
import { addDays as plus } from '../../../domain/searchDays';
import { expecting, homesOf, putBirth, useJia, type Jia } from '../../../services/jia';
import { NO_NOTIFY, hasNativeBridge } from '../../../services/platform';
import { turnOn, useRemind } from '../../../services/remindStore';
import { comingDates } from '../../../services/picked';
import { stays } from '../../../services/stays';
import { GONG8, More } from '../answer';
import { Fetching, Live, NearNote, bornGz, bornOf, SaveBirth, Spend, TrialCtx, keepShan, lastBirth, lastShan, noteBirth, nowParts } from '../toolKit';
import { PickLink } from '../../PickLink';
import { copyWords } from '../toolShareLazy';
import { late } from '../toolBase';
import { lazyRetry } from '../../shell';
import './Wojia.css';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([import('../../../domain/wojia'), import('../../../services/wojia'), import('./XiufangTool').then((m) => m.xiufangReady().then(() => m))]).then(([a, b, c]) => ({ ...a, ...b, ...c })));

const CalendarButton = lazyRetry(() => import('../../AddToCalendar').then((m) => m.CalendarButton), undefined, <></>);
late(() => CalendarButton.preload());

const card = late(() => import('./wojiaCard'));
const noNet = () => '没弄好：网断了或太慢，连上网再点一次。';

/** 今年的只写月日，别的年份写上（D-0047 第 36 条）。 */
const day = (d: string, year: string) => `${d.slice(0, 4) === year ? '' : `${d.slice(0, 4)}年`}${calc.now!.md(d)}`;
/** 「1月5日–2月3日」：跨到明年的（12月7日–1月4日）看得出来，只有整个落在别的年份才写年份。 */
const span = (j: JieMonth, year: string) => `${day(j.a, year)}–${calc.now!.md(j.b)}`;
/** 挪床：叫法跟着网址走，定下来、到时提醒都叫挪床（r17j-3）。 */
const NUO = `#/pick?e=anchuang&n=${encodeURIComponent('挪床')}`;
/** 一句话往哪儿接着做。 */
const GO: Partial<Record<Key, [string, string]>> = {
  desk: ['#/tuisuan/wenchang?desk=1', '屋里哪一边，拿罗盘对准'],
  hun: ['#/tuisuan/yingqin', '婚床怎么摆，看迎亲方位'],
  bed: [NUO, '挪床挑个日子'],
  altar: ['#/pick?e=jisi', '上香、祭祖挑个日子'],
};
const STAR = { 真禄: '（管福禄）', 真马: '（管奔走）', 真贵人: '（管贵人帮忙）' };
const doorOf = (shan: string) => menXiang(shan).dir;

const MOVES = new Set<Key>(['bed', 'sit', 'altar']);
/** 平面图：外墙一圈粗线，大门开在朝的那一边。每格都能点。 */
function Plan({ w, old, shan, open, onOpen }: { w: Wojia; /** 刚换月：上个月的，挪走的画虚线、新的画实线（r17j） */ old?: Wojia; shan: string; open: string; onOpen: (gong: string) => void }) {
  const door = doorOf(shan);
  return (
    <div className="wj-plan" data-door={GONG8.find(([n]) => n === w.cells.find((c) => c.gong === w.door)!.dir)![2]}>
      <div className="wj-grid" role="group" aria-label={`家里的平面图，上北下南，左西右东。大门朝${door}`}>
        {GONG8.map(([name, , k]) => {
          const c = w.cells.find((x) => x.dir === (name || '正中'))!, good = c.says.some((s) => !s.no);
          const had = old?.cells.find((x) => x.gong === c.gong)!.says, left = (had ?? []).filter((s) => MOVES.has(s.key) && !c.says.some((x) => x.key === s.key)), fresh = (s: Say) => !!had && MOVES.has(s.key) && !had.some((x) => x.key === s.key);
          return (
            <button key={k} type="button" className={`${name ? '' : 'is-mid'}${good ? ' is-good' : ''}`} aria-expanded={open === c.gong} aria-controls="wj-more" onClick={() => onOpen(open === c.gong ? '' : c.gong)}>
              <b>{name || <>房子<Zw />正中</>}</b>
              {c.says.map((s) => <span key={s.key} className={`${s.no ? 'is-no' : 'is-ji'}${fresh(s) ? ' wj-new' : ''}`}>{tidyUser(s.short)}</span>)}
              {left.map((s) => <span key={`-${s.key}`} className="wj-old">{tidy(`原来${s.short}`)}</span>)}
              {c.mark && <span className={c.mark.no && 'is-no'}>{c.mark.short}</span>}
              {!c.says.length && !left.length && !c.mark && <span>照常住</span>}
            </button>
          );
        })}
      </div>
      <i className="wj-door" aria-hidden="true">大门</i>
    </div>
  );
}

const WJ = { id: 'wojia', from: '我家九宫格' };
/** 一句话展开：怎么用、怎么来的、接着去哪。 */
const One = ({ s, bad, told }: { told: Jia; s: Pick<Say, 'short' | 'say' | 'why'> & { go?: [string, string][] }; bad?: boolean }) => (
  <div className="wj-one">
    <h4 className={bad ? 'is-no' : undefined}>{tidyUser(s.short)}</h4>
    <p>{tidyUser(s.say)}</p>
    {s.why && <p className="wj-why">{tidyUser(s.why)}</p>}
    {!!s.go?.length && <p className="wj-go">{s.go.map(([href, label]) => (href.startsWith('#/pick') ? <PickLink key={href} {...WJ} told={told} className="dj-inline" href={href}>{withGo(label)}</PickLink> : <a key={href} className="dj-inline" href={href}>{withGo(label)}</a>))}</p>}
  </div>
);

/** 点开的一格。 */
function CellMore({ c, w, home, year, told, onClose }: { told: Jia; c: Cell; w: Wojia; home: Home; year: string; onClose: () => void }) {
  const mid = c.gong === '中', here = mid ? '房子正中' : `${c.dir}边`;
  const stop = c.dig === 'no' || c.ming.length > 0, free = useMemo(() => (stop ? calc.now!.nextFree(home, w, c.gong) : undefined), [c, w, home]);
  const later = useMemo(() => (stop && !free && !mid ? calc.now!.laterOf(w.y, w.m, c.parts.map((p) => p.shan!), { shan: '', where: '' }, `${year}-01-01`, (y) => calc.now!.mingOf(home.people ?? [], y, c.gong).length > 0) : ''), [c, w, home, free]);
  const wait = free ? `急着动的，最早${span(free, year)}这边能动。` : later ? `急着动的，${later}` : '往后一年每个月都有忌，不急的先放一放。';
  const items = c.parts.flatMap((p) => p.items), has = (g: string) => c.parts.some((p) => p.grade === g);
  const dig = c.says.find((s) => s.key === 'no' || s.key === 'ok');
  const fine: [string, string] = ['#/tuisuan/xiufang', '修房动土方位里看得更细'];
  const pick = (d: string): [string, string][] => [[`#/pick?e=zhuangxiu&m=${d.slice(0, 7)}`, '屋里砸墙、装修：去挑室内装修的日子'], [`#/pick?e=dongtu&m=${d.slice(0, 7)}`, '挖土、打地基：去挑破土动工的日子']]; // 两件事两个去处（盲审五 w57m-1）
  const src = [...new Map(c.says.flatMap((s) => s.src).map((x) => [x.text, x])).values()];
  return (
    <>
      <header><h3>{here}</h3><button type="button" className="dj-inline" onClick={onClose}>收起</button></header>
      {!c.says.length && <p className="wj-one">{tidy('书桌、床头、坐向，书上都没说到这边，照常住。')}</p>}
      {c.says.filter((s) => s !== dig).map((s) => <One told={told} key={s.key} bad={s.no} s={{ ...s, go: GO[s.key] && [GO[s.key]!] }} />)}
      {dig?.key === 'no' && <One told={told} bad s={{ ...dig, why: `${c.parts[0].say || calc.now!.why(items, has('bu') ? 'bu' : 'zhi').replace(/，名字在下面.*$/, '') /* 这一页没有那一栏 */}。${wait}`, go: free ? [...pick(free.a), fine] : [fine] }} />}
      {dig?.key === 'ok' && <One told={told} s={{ ...dig, why: `${c.parts[0].say || calc.now!.why(items, has('ji') ? 'ji' : 'kong')}。`, go: pick(w.a) }} />}
      {!w.rent && c.dig === 'part' && !c.ming.length && <One told={told} s={{ short: '动工要分着看', say: `${calc.now!.partSay(c)}。`, why: '罗盘上一边分三段，这个月三段不一样。平常住着没事，打孔、挂画、装柜子照常做。', go: [fine] }} />}
      {!w.rent && c.dig !== 'no' && c.ming.length > 0 && <One told={told} bad s={{ short: '动工避开', say: `只看年月，${c.dig === 'ok' ? '这边' : c.parts.filter((p) => calc.now!.canDig(p.grade)).map((p) => p.name).join('、')}没有忌；可是${c.ming.join('、')}的出生年这一年落在这边（书上叫「年的」），到${day(w.yearEnd, year)}别在这边大修、动土。大门朝着这边没关系，打孔、挂画、装柜子照常做。`, why: `出自《造命宗镜集》《永吉通书》。${wait}`, go: [['#/tuisuan/benming', '看本命与流年']] }} />}
      {src.length > 0 && (
        <More title={`书上原话（${src.length} 条）`}>
          <ul className="dj-list">{src.map((x) => <li key={x.text}>{tidy(`${x.book}${x.juan}：${x.text}`)}</li>)}</ul>
        </More>
      )}
    </>
  );
}

/** 每个月换的那天说一声：App 排进手机，网页加到日历。 */
function EachMonth({ home, today, full, next }: { home: Home; today: string; full: boolean; next: JieMonth }) {
  const r = useRemind();
  const [say, setSay] = useState('');
  if (!hasNativeBridge()) return <CalendarButton label="每月换的那天说一声" name="我家九宫格" says={`加到日历：往后一年 12 条，换的那天上午 10 点响，头一条是${calc.now!.md(next.a)}。`} days={() => calc.now!.wojiaDays(home, today, full)} />;
  return (
    <span className="add-cal">
      {!r.fang && <button type="button" onClick={async () => setSay(await turnOn({ fang: true }) ? `好，${calc.now!.md(next.a)}上午 10 点告诉你换到哪边。` : NO_NOTIFY)}>每月换的那天说一声</button>}
      {(say || r.fang) && <small role="status">{tidy(say || `已经开了：${calc.now!.md(next.a)}上午 10 点说换到哪边。`)}{say === NO_NOTIFY ? <SettingsLink /> : <a href="#/tixing?to=fang">{withGo('改')}</a>}</small>}
    </span>
  );
}

/** 说了「不用」的那个朝向，存着不再问；换了朝向再问一次（盲审六 x37m-M3：原来只管这次打开，下回又问）。 */
const NO_KEEP = 'huangli.wojia.no';
const declined = (shan: string) => { try { return localStorage.getItem(NO_KEEP) === shan; } catch { return false; } };
export default function WojiaTool() {
  const [{ date: today }] = useState(nowParts);
  const [jia, save] = useJia();
  const full = useContext(TrialCtx) === null, year = today.slice(0, 4);
  const homes = homesOf(jia);
  const [place, setPlace] = useState(homes[0]?.name ?? '');
  const [pick, setPick] = useState('');
  const [ask, setAsk] = useState(false);
  const [birth, setBirth] = useState(lastBirth('me')?.birth ?? '');
  const [kept, setKept] = useState<'' | 'saved' | 'no'>('');
  const [k, setK] = useState(0);
  const [open, setOpen] = useState('');
  const [copied, setCopied] = useState('');
  const askBox = useRef<HTMLElement>(null), top = useRef<HTMLDivElement>(null), more = useRef<HTMLElement>(null);
  const shan = pick || homes.find((h) => h.name === place)?.shan || lastShan();

  // 这一项没有「测算」按钮：点了朝向就画图，算法没到的在这里等
  const ready = !!calc.now, [net, setNet] = useState(false), [, again] = useState(0);
  const load = () => { setNet(false); void calc.get().then(() => again((n) => n + 1), () => setNet(true)); };
  useEffect(() => { if (shan && !ready) load(); }, [!shan]); // eslint-disable-line react-hooks/exhaustive-deps

  // 租的不动工：说了是自己的，图上才标哪边先别动工（r17i-1）；看过这张图的，首页留一行「这个月家里」
  const [house, setHouse] = useState<Record<string, string>>(() => calc.now?.readWojia() ?? {}), spot = place || '家', mine = house[spot];
  useEffect(() => { if (shan && ready) { calc.now!.putWojia(); setHouse(calc.now!.readWojia() ?? {}); } }, [!shan, ready]);
  const own = useMemo(() => (shan && ready ? calc.now!.homeOf(jia, shan, today, spot) : undefined), [jia, shan, today, ready, spot, mine]);
  const home = useMemo<Home | undefined>(() => (own && !own.people!.length && birth && birth <= today ? { ...own, people: [{ name: '你', gz: bornGz(jia, birth)! }] } : own), [own, birth, today, jia]);
  const told: Jia = { ...(own && !own.people!.length && birth && birth <= today ? putBirth(jia, { birth, ...bornOf(jia, birth) }) : jia), ...(shan ? { shan, noHouse: undefined, places: undefined } : {}) };
  const m0 = home && calc.now!.jieMonthOf(today);
  const [last, now, w, next] = useMemo(() => (home && m0 ? [k - 1, 0, k, 1].map((i) => calc.now!.wojia(home, calc.now!.stepMonth(m0, i))) : []), [home, m0?.a, k]); // eslint-disable-line react-hooks/exhaustive-deps
  const cell = w?.cells.find((c) => c.gong === open), justMoved = !!w && !k && today <= plus(w.a, 6); // 换月头一个星期
  // 只滚到头一句看得见：图还留在上面，接着点别的格子不用滚回去
  useEffect(() => { if (open) more.current?.querySelector('header + *')?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() }); }, [open]);

  const choose = (s: string) => {
    if (!s) return;
    keepShan(s);
    chose.current = true;
    setPick(s);
    // 正在「更细」里填度数、挑二十四向的，不把那块收走
    setAsk(!!askBox.current?.querySelector('details[open]'));
  };
  const show = (n: number) => {
    setK(n);
    setOpen('');
    top.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
  };
  const asking = !shan || ask, chose = useRef(false);
  // 问朝向那块收走以后，「这个月」那排别压在顶栏底下（盲审六 x37m-L10）
  useEffect(() => { if (asking || !w || !chose.current) return; chose.current = false; if ((top.current?.getBoundingClientRect().top ?? 99) < 76) top.current!.scrollIntoView?.({ block: 'start', behavior: 'instant' }); }, [asking, !w]);
  // 看的是哪一处就存回哪一处：家，或者另外的地方
  const other = homes.length && place !== '家' ? place : '', old = homes.find((h) => h.name === place)?.shan;
  const keep = () => {
    save(other ? { ...jia, places: jia.places!.map((p) => (p.name === other ? { ...p, shan } : p)) } : { ...jia, shan, noHouse: undefined });
    if (!other) setPlace('家');
    setPick('');
    setKept('saved');
  };
  /** 搬家定在后头的：「我家」填的多半是新房（盲审七 y52m-3）。 */
  const move = place === '家' || !place ? comingDates(today).find((x) => x.event === 'banjia')?.date : undefined;
  const wantKeep = shan !== old && !kept && !declined(shan);
  return (
    <div className="dj-tool wj">
      <Live say={w ? `图上是${span(w, year)}，大门朝${doorOf(shan)}` : ''} />
      {asking && (
        <section className="wj-ask" ref={askBox}>
          <h2 className="dj-h">你家大门朝哪边？</h2>
          <p>{tidy('站在大门口往外看，门对着哪边就点哪边。住公寓的看自家入户门，不是楼门，也不是窗。')}</p>
          <Direction value={shan} onChange={choose} />
          {shan && <button type="button" className="wj-ok" onClick={() => setAsk(false)}>{tidy(`就按大门朝${doorOf(shan)}看`)}</button>}
        </section>
      )}
      {shan && !ready && (net ? <Fetching what="你家的图" busy={false} net retry={load} /> : <p className="alm-state dj-wait" role="status">正在画你家的图…</p>)}
      {w && home && m0 && (
        <div className="dj-result" ref={top}>
          <Spend input={{ shan }} />
          {homes.length > 1 && <p className="alm-place-pick">哪一处：{homes.map((h) => <button key={h.name} type="button" aria-pressed={!pick && place === h.name} onClick={() => { setPlace(h.name); setPick(''); setOpen(''); }}>{h.name}</button>)}</p>}
          <div className="wj-when" role="group" aria-label="看哪个月">
            {([['这个月', now, 0], ['下个月', next, 1]] as const).map(([t, j, n]) => <button key={t} type="button" aria-pressed={k === n} onClick={() => { setK(n); setOpen(''); }}><b>{t}</b><span>{calc.now!.md(j.a)}–<Zw />{calc.now!.md(j.b)}</span></button>)}
          </div>
          {k > 1 && <p className="wj-far" role="status">{tidy(`正在看${span(w, year)}。`)}<button type="button" className="dj-inline" onClick={() => show(0)}>回到这个月</button></p>}
          {/* 第 15 组的罗盘「拿罗盘对一下」放在这一行 */}
          <Plan w={w} old={justMoved ? last : undefined} shan={shan} open={open} onOpen={setOpen} />
          {move && <p className="wj-note">{tidy(`你定了${calc.now!.md(move)}搬家：大门朝${doorOf(shan)}要是新家的，搬进去以后再照着摆。`)}</p>}
          <p className="wj-note">{tidy(`大门朝${doorOf(shan)}。图是上北下南，人站在房子正中看；点一格看怎么用。${justMoved ? '实线框是这个月新换的，虚线框是原来的。' : ''}${home.people!.length ? '' : `在下面填了生日，图上会标出书桌放哪边。`}`)}{!asking && <button type="button" className="dj-inline" onClick={() => { setAsk(true); requestAnimationFrame(() => askBox.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })); }}>改大门朝向</button>}</p>
          <div className="alm-place-pick wj-own" role="group" aria-label="这房子是租的还是自己的">这房子是：{([['zu', '租的'], ['own', '自己的']] as const).map(([v, t]) => <button key={v} type="button" aria-pressed={mine === v} onClick={() => { calc.now!.putWojia(spot, v); setHouse({ ...house, [spot]: v }); }}>{t}</button>)}{!mine && <small>{tidy('自己的房子，图上还会标出哪边先别动工。')}</small>}</div>
          <section id="wj-more" className="wj-more" ref={more} hidden={!cell} aria-label={cell ? `${calc.now!.full(cell.dir)}，怎么用` : undefined}>
            {cell && <CellMore told={told} c={cell} w={w} home={home} year={year} onClose={() => setOpen('')} />}
          </section>

          {wantKeep && (
            <section className="dj-save no-print" aria-label="把朝向存进「我家」">
              <p>{tidyUser(old ? `${other ? `「${other}」` : '「我家」里'}填的是大门朝${doorOf(old)}，改成朝${doorOf(shan)}？` : `把「大门朝${doorOf(shan)}」存进「我家」？挑搬家、安床的日子也会看它。`)}</p>
              <div className="dj-share">
                <button type="button" onClick={keep}>保存</button>
                <button type="button" onClick={() => { try { localStorage.setItem(NO_KEEP, shan); } catch { /* 存不下：下回再问 */ } setKept('no'); }}>不用</button>
              </div>
            </section>
          )}
          {kept === 'saved' && <p className="dj-save no-print" role="status">{tidy(`已存进「我家」，${stays('home')}。`)}</p>}

          {!own!.people!.length && (
            <section className="wj-birth">
              <h3 className="dj-h">{tidy('书桌放哪边，看出生那年')}</h3>
              <div className="pro-form"><BirthInput label="你的生日" name="wojia-birth" value={birth} onChange={(v) => { setBirth(v); noteBirth({ birth: v }); }} example="1991-06-15" /><NearNote jia={jia} birth={birth} /></div>
              {!!home.people!.length && <p role="status">{tidy(`书桌标上了，在${w.cells.find((c) => c.says.some((s) => s.key === 'desk'))!.dir}边。`)}</p>}
            </section>
          )}
          {birth && <SaveBirth me={{ birth, ...bornOf(jia, birth) }} />}

          <section>
            <h3 className="dj-h">{tidy(k === 0 ? '这个月变了什么' : k === 1 ? '下个月变什么' : `${calc.now!.md(w.a)}起变什么`)}</h3>
            <ul className="dj-list">{calc.now!.changes(last, w).map((s) => <li key={s}>{tidyUser(s)}</li>)}</ul>
          </section>
          {k === 0 && (
            <section>
              <h3 className="dj-h">{tidy(`下个月 ${calc.now!.md(next.a)}起变什么`)}</h3>
              <ul className="dj-list">{calc.now!.changes(now, next).map((s) => <li key={s}>{tidyUser(s)}</li>)}</ul>
              <p className="wj-go"><button type="button" className="dj-inline" onClick={() => show(1)}>{withGo('看下个月的图')}</button></p>
            </section>
          )}
          <EachMonth home={home} today={today} full={full} next={next} />

          {w.move && !expecting(jia, today) && (
            <section>
              <h3 className="dj-h">挪床的好年份</h3>
              <p className="wj-p">{tidy([`到${day(w.yearEnd, year)}为止，`, tidyUser(w.move.who), `的「${w.move.star}」${STAR[w.move.star]}在${w.move.dir}${{ back: '，正是房子背靠的那边', door: '，正是大门朝的那边', mid: '' }[w.move.at]}。《协纪辨方书》说这样的年份安床大吉。这里只说挪床，搬家哪天好在「选日子」里看。` /* 刚定了四月搬，又读到「二月前搬家大吉」（盲审七 y52m-4） */])}</p>
              <p className="wj-go"><PickLink {...WJ} told={told} className="dj-inline" href={w.bed ? NUO : '#/pick?e=anchuang' /* 办婚事的是铺新床 */}>{withGo(`去挑${w.bed ? '挪' : '安'}床的日子`)}</PickLink></p>
            </section>
          )}
          {expecting(jia, today) && <p className="wj-p">{tidy('家里有孕妇：打孔、钉钉子避开当天胎神那一处就行，在哪边看「今日」页的「胎神」；是老讲究，没有医学依据。')}</p>}

          <More title="往后一年，每个月哪边好">
            {full ? (
              <ul className="wj-year">
                {Array.from({ length: 12 }, (_, i) => calc.now!.wojia(home, calc.now!.stepMonth(m0, i))).map((x, i) => (
                  <li key={x.a}><button type="button" aria-pressed={k === i} onClick={() => show(i)}><b>{span(x, year)}</b><span>{tidyUser(calc.now!.monthSay(x))}</span></button></li>
                ))}
              </ul>
            ) : (
              <>
                <p>{tidy('这个月、下个月的图天天免费看。想早早排好哪个月动工、哪个月换坐向的，会员能一次看完一年。')}</p>
                <p className="dj-run"><button type="button" onClick={() => openAccount('join')}>{tidy(`${joinLabel('我家九宫格')}，看往后一年`)}</button></p>
              </>
            )}
          </More>
          <div className="dj-share no-print">
            <button type="button" onClick={() => void (card.now ? card.now.shareWojia(w, shan, year) : card.get().then((c) => c.shareWojia(w, shan, year)).catch(() => setCopied(noNet())))}>分享图片</button>
            <button type="button" onClick={async () => setCopied(await (card.now ? copyWords(card.now.wojiaText(w, shan, span(w, year))) : card.get().then((c) => copyWords(c.wojiaText(w, shan, span(w, year)))).catch(noNet)))}>复制文字</button>
            {copied && <span role={toldAs(copied)}>{copied}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
