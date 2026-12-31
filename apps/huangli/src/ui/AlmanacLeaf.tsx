// 今日和已选日期共用日签。未选日期的专题月历无需先下载或执行日签。
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { nowClock, chosenZone, workOffset, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, showLabel, type AlmanacJudgedData, type AlmanacLeafData, type EventId, type Zhu } from '../domain/almanacShared';
import { Nw, Zw, sayPage, tidy, tailUser, tidyUser, tidyUserWords, tidyWords, withGo } from './tidy';
import dateWidths from '../fonts/date-widths.json';
import { deviceTimeZone, southern } from '../services/deviceZone';
import { errText, fetchLeafZhu, fetchWhy, keptNear, peekLeafZhu, peekTerms, whereCn } from '../services/api';
import { COUPLE_EVENTS, FOR_WHO, readCouple, readFen, saidOf } from '../services/pickArgs';
import { comingDates, lastEvent } from '../services/picked';
import { daysTo } from '../services/picked';
import { eventState, MORE, putAsk, readAsk } from '../services/homeLine';
import { anyKept, standalone, wasWiped } from '../services/stays';
import { hasNativeBridge } from '../services/platform';
import { isSecret } from '../domain/secret';
import { bornKids, chongFamily, partnersHit, expecting, familyGz, newborns, fanTaisui, jiaNames, jiaReady, meBirth, needsHouse, defaultPlace, newHomeOf, kidTooEarly, noBabyYet, setWho, taisuiLight, zhuFor, type Jia } from '../services/jia';
import { useSeenJia } from './toldJia';
import { pregOff, taishenOff, taishenWarn, youshenPreg } from '../domain/taishen';
import { noShousi, noZang } from '../domain/booksSay';
import { BIZ_EV, ELSE_FOLD, elseSay, folkElse, folkGo, goAnyway, minorWay, NIANG, noFlat } from '../domain/calendarShare';
import { bigAvoid, occurrences } from '../domain/familyDays';
import { readFamily, zhiOf } from '../services/family';
import { westOf } from '../domain/todayShare';
import { roadHour } from '../domain/eventSay';
import { tierWord, sanniangSay, zhuKey, zhuPlain } from '../domain/almanacShared';
import { explainChongSha, explainPengzu, explainWangxiang, explainZibai, gzYearOf, pengzuZhi } from '../domain/leafExplain';
import { say } from '../domain/say';
import { GLOSS, isSang, isQuiet, coldOnly, bigBad, tagSay, smallOwn, bigOkLabels, goodYi, upOff, BIG_IDS, wgFreeLine, LEAF_EVENT, jiLead, PLAIN_DAY, smallMissing, yiNone, festLead, festNoTravelDup, folkLead, OLD_NAME, downWhy, exampleOf, laoJi, leafSummary, leafTags, meLead, plainXz, starPlain, xzOwners, yiOrder, YEAR_TAIL_RE, jiGoSay, jiHush, jiShown, smallOff } from '../domain/plain';
import { noHourDay, overseas, ruleOf, ymd } from '../domain/almanacShared';
import { noInlaw, softMonth } from '../domain/decisive';
import { lichunDay } from '../domain/lichun';
import { bigLine, leadLine } from '../domain/todayLead';
import type { Talk } from '../domain/talk';
import { dayTip } from '../domain/dayTip';
import { cutAfter } from '../domain/cutAfter';
import { homeNow } from '../services/digest';
import { finWord, palEv } from '../domain/after';
import { festQuiet } from '../domain/digest';
import { dueOn, folkLow, GROWN_UP, mournNear, isJot, isMemo, jotBig, LITTLE, homeTip, homeYi, noJob, notMyZao, shopDay, type Home } from '../domain/homeSay';
import { laoSay, whyDay } from '../domain/whyDay';
import { whyAsk } from '../domain/whyAsk';
import { noHourSay, folkYear, yinFolk, late, lazyRetry, oftenItems, useNarrow, ldayOf, jieDayTail, useJiaojie, useRemote, useLeaf, SMALL_IDS, TIER_LABELS, WEEK, weekday, eventLabel, levelText, jieDay, ZANG_LEAF, goodSay, verdictOf, jielingOf, qingNear, animalOf, isOffline, useNetOnce, LIVING_LABELS, KID_LABELS, XI_SHI, mineDiff, SHOP_LABELS, mineWhys, mineWhysFor, yearSay, FARM, CHONG_LIGHT, chongSay, chongSayEv, minorOf, coupleWay, oneSay, leadOfJia, jjShort, localJie, partnerSay, noChongWho, noKao } from './common';
// 填过「我家」的才有：画完再取
const MineLine = late(() => import('./mineChunk').then((m) => m.MineBody));

/** 第一句出来多半是两行：等的时候也占两行，出来了下面不往下跳。 */
const WAIT2 = <><br />&nbsp;</>;
const PARA = { marginTop: 8 }; // 小问题和答案一段一段分开（35h-8）
/** 在日本的人这一行多写六曜（N36），窄屏只放得下一样：数九第几天就不跟在后面；几点交节照写（N36i-1）。 */
const inJapan = () => deviceTimeZone() === 'Asia/Tokyo';
const Liuyao = lazyRetry(() => import('./Liuyao').then((m) => m.Liuyao), '六曜', <></>);
const LeadChunk = lazyRetry(() => import('./LeadSay').then((m) => m.LeadSay), '今天怎么样');
/** 宜或忌一栏：先列前 8 项，其余点「展开」再看（一天常有二三十项，全列太乱）。用列表，读屏能听出几项（第三轮 L-10）。 */
const YIJI_FIRST = 8;
/** note：列表前的一句（忌栏里的神煞名「月破（破日）」「诸事不宜」不是一件事，放这里说，第四轮 H-25）。 */
/** allBad：诸事不宜、月忌、杨公忌的日子，忌栏不先摊开（第五轮 H-06）：只有几项的写明「书上另单列」，多的全收起。mark：宜里按你家不太合适的几项，就地标出（H-21）。 */
/** tip：某一项后面跟的一句提醒（第五轮 B-12：家有孕妇，这个月胎神在床时「安床」后提醒）。 */
/** markWord：标出来的那几项写「对谁不太合适」（第六轮 B-17：人的事说人、房子的事说房子）；标的项多（4 项以上）时不逐项标红，栏下合成一句（markAll）。 */
/** tagWhy：宜栏旁的等级和上面这件事的结论按的人不同时说一句（fix16 D-20：满月酒按宝宝、宴客开席按大人）。 */
// 这句不能从「勿」和「延误」之间断开，避免扫读时看反。
/** 考试、入职的日子是别人定的：这天几等收在一颗按钮里，要看的点开（N01-2、L01-A）。 */
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥';
/** 能挑的话，往后最近哪天（上班日）：点开才去查（r30-新3、r22-B）。 */
function ElseNear({ event, go }: { event: EventId; go?: (d: string) => void }) {
  const [jia] = useSeenJia(), today = ymd(new Date());
  const r = useRemote(`else:${event}:${today}:${JSON.stringify(jia)}`, async () => { const m = await import('../services/ahead'), x = await m.aheadDay(today, event, jia, undefined, undefined, true), far = x ? (x.best && !x.best.after ? x.best : x) : null, wk = event === 'kaoshi' ? await m.soonGood(today, event, jia).catch(() => '') : ''; const one = wk && far && wk < far.d && await m.workDay(wk) /* 最近那天自己就是上班日：只说一天，不再说「周一到周五里最近的」是后面那天（盲审七 y55m-1） */; if (one) return { ...far, d: wk, t: '次吉' /* 只看是不是「平」 */, wk: '', soon: Date.parse(wk) - Date.parse(today) > 14 * 864e5 ? await m.soonFlat(today, event, jia).catch(() => '') : '' };
    return far && { ...far, wk: wk < far.d ? wk : '', soon: Date.parse(far.d) - Date.parse(today) > 14 * 864e5 ? await m.soonFlat(today, event, jia).catch(() => '') : '' }; });
  const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[weekday(d)]}）`;
  // 说的那天点得动：点了就填进上面那格，下一步就是「就定这天」（32d-1）
  return r.data ? <>{tidy(`能挑的话，${r.data.soon ? `这两周里挑${md(r.data.soon)}，不好不坏，比别的强些；` : Date.parse(r.data.wk || r.data.d) - Date.parse(today) > 14 * 864e5 ? '近两周都一般，哪天有空约哪天；' : ''}${r.data.wk ? `周末也能约的，最近的好日子是${md(r.data.wk)}；` : ''}周一到周五里最近${r.data.t === '平' ? '能去的' : '的好日子'}是${md(r.data.d)}；太远不用等，哪天都照常去。`)}{go && <span className="else-go">{[r.data.soon, r.data.wk, r.data.d].filter(Boolean).map((d) => <button key={d} type="button" className="dj-inline" onClick={() => go(d)}>{withGo(`就挑${md(d).slice(0, -4)}`)}</button>)}</span>}</> : tidy(r.data === null && r.dataKey ? '往后一年没有更合适的，哪天都照常去。' : r.error ? '没查到，哪天都照常去。' : '正在看往后哪天合适…');
}
export function ElseFold({ say, event, go, label = '还能挑日子的点这里', onToggle }: { say: string; event?: EventId; go?: (d: string) => void; label?: string; onToggle?: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  return <small><button type="button" className="dj-inline" aria-expanded={on} onClick={() => { setOn(!on); onToggle?.(!on); }}>{withGo(label)}</button>{on && <><br />{tidy(say.replace(/^还能挑日子的看这里：/, ''))}</>}{on && event && !/吉/.test(say) && <ElseNear event={event} go={go} />}</small>;
}
function keepCareReminder(text: string) {
  // 第八轮 U2（k13、k18、k19、k23、z6）：「真有病」一起不拆，「真」不挂在上一行行尾
  const reminder = text.includes('真有病照常看医生') ? '真有病照常看医生' : '有病照常看医生';
  const at = text.indexOf(reminder);
  if (at < 0) return tidy(text);
  return tidy([text.slice(0, at), <span className="alm-nw">{reminder}</span>, text.slice(at + reminder.length)]);
}

/** 宜忌两栏没列的事这天各是什么等级（2026-12-16 创始人「没动的都必须处理好」）：宜栏只列吉、忌栏只列大凶和两部以上书说忌的，其余一并交代，每件事都有着落。 */
const MARK_GLOSS: Record<string, string> = { 月忌: '每月初五、十四、廿三，老说法大事不宜', 杨公忌: '老说法里一年十三天的凶日，大事不宜', 破日: '和这个月相冲' };
const REST_ORDER = ['上吉', '次吉', '平', '凶', '大凶'];
const LABEL_TO_ID = new Map(EVENT_LIST.map((e) => [e.label, e.id]));
const REST_GROUPS = ([['丧葬、修坟', ['丧葬', '修坟寿材']], ['农事', ['农事']], ['畜牧', ['畜牧']]] as const).map(([name, gs]) => [name, new Set<EventId>(EVENT_GROUPS.filter((g) => (gs as readonly string[]).includes(g.label)).flatMap((g) => g.ids))] as const);
/** 日子不是自己挑的，不列进凶，写照常去（N07-1）。 */
const GO_EV: [EventId, string][] = [['kaoshi', '考试'], ['qiuyi', '看病']];
/** kid：家里有孩子（第八轮 D9 z7：宝宝的事按孩子生日算，常看「满月 次吉」，这里按通用是「平」，同页两个等级）：宝宝的事不在这里列，另说一句。 */
export function RestTiers({ f, tiers, skip, kid, note, wed }: { /** 说一句结婚去哪看（家里有白事的不说） */ wed?: boolean; f: AlmanacLeafData; tiers?: Partial<Record<EventId, string>>; skip: string[]; kid?: boolean; /** 书上写着宜、合看不算吉的那几件，说一句 */ note?: string }) {
  // 折叠时只需件数，展开后才创建百余个链接。原生 details 仍负责键盘和读屏交互。
  const [opened, setOpened] = useState(false);
  if (!tiers) return null;
  const { date } = f, go = GO_EV.filter(([id]) => /凶/.test(tiers[id] ?? '')).map(([, l]) => l).join('、');
  const rest = EVENT_LIST.filter((e) => tiers[e.id] && shownItem(e.label) && !skip.includes(e.label) && !(/凶/.test(tiers[e.id]!) && jiHush(e.label, f)) && !(kid && KID_LABELS.has(e.label)));
  if (!rest.length) return null;
  // 2026-12-17：诸事不宜那天全是「凶」，上面已说过，不再列一百多件
  if (new Set(rest.map((e) => tiers[e.id])).size === 1 && /凶/.test(tiers[rest[0].id] ?? '')) return null;
  const m = date.slice(0, 7), bad = rest.filter((e) => /凶/.test(tiers[e.id]!)).length;
  // 第十轮复测 p03-6：丧葬、农事、养殖各收成一组，不和搬家、签约混在一长串里
  const groups = REST_GROUPS.map(([name, ids]) => [name, rest.filter((e) => ids.has(e.id))] as const).filter(([, xs]) => xs.length);
  const plain = rest.filter((e) => !groups.some(([, xs]) => xs.includes(e)));
  const byTier = (es: typeof rest) => (
    <dl>
      {REST_ORDER.map((t) => [t, yiOrder(es.filter((e) => tiers[e.id] === t).map((e) => e.label))] as const).filter(([, xs]) => xs.length).map(([t, xs]) => (
        <div key={t} data-level={t}>
          <dt>{t}<small>{tidy([xs.length, '\u00a0', "件"])}</small></dt>
          <dd>{xs.map((x) => <a key={x} href={`#/pick?e=${LABEL_TO_ID.get(x)}&m=${m}&d=${date}`}>{showLabel(x)}</a>) /* 两栏对齐，四十来件不连成一片（盲审六 x23f-8） */}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <details className="leaf-foot-more leaf-rest" onToggle={e => setOpened(e.currentTarget.open)}>
      <summary><span>{tidy(`其余 ${rest.length} 件事，${bad ? `${bad} 件不宜${rest.length > bad ? `，${rest.length - bad} 件可以办` : ''}` /* 忌栏只列书上点名的，别的不宜的也说有几件（r27-8） */ : '这天怎么样'}`)}</span></summary>
      {/* 第十轮 p28-10：凶、大凶是什么意思，说一句 */}
      {opened && <p className="leaf-xiang">{tidy('「凶」「大凶」是说几部古书合起来看，不建议挑这天办，不是会出事；洗头、剪发这类小事点进去写「不宜」，是一个意思。')}</p>}
      {opened && go && <p className="leaf-xiang">{tidy(`${go}没数在这几个数里，照常去。`)}</p>}
      {opened && note && <p className="leaf-xiang">{tidy(note)}</p>}
      {opened && wed && tiers.dinghun && ((c) => (c.groom || c.bride) && <p className="leaf-xiang">{tidy(`订婚照你在选日子里选过的新人算：${[c.groom && `新郎属${animalOf(c.groom)}`, c.bride && `新娘属${animalOf(c.bride)}`].filter(Boolean).join('、')}。`)}</p> /* 选过生肖，件数就变了，说清为什么（盲审四 v23m-L1） */)(readCouple())}
      {opened && wed && !skip.includes('婚嫁') && <p className="leaf-xiang"><a href={`#/pick?e=jiaqu&m=${m}&d=${date}`}>{tidy('结婚')}</a>{tidy('要看两个人的生肖，没列在这里，点进去看。') /* F-91：今日页不按生肖列婚嫁；原来那句等级里没有婚嫁就不出来（盲审三 t01f-5） */}</p>}
      {opened && plain.length > 0 && byTier(plain)}
      {opened && groups.map(([name, xs]) => <details key={name} className="leaf-rest-grp"><summary>{tidy([name, ' ', xs.length, '\u00a0', '件'])}</summary>{byTier(xs)}</details>)}
      {kid && <p className="leaf-xiang">{tidy('满月酒、百日宴这些宝宝的事，按宝宝的生日另算，去「选日子」看那件事。')}</p>}
    </details>
  );
}

/** 两截的话，折行折在标点后，末一截整块（「……这些照常」不拆成「收拾屋子｜这些照常」）。 */
const EndWhole = ({ s, at }: { s: string; at: string }) => { const xs = cutAfter(s, at), end = xs.pop() ?? ''; return <>{tidyWords(xs.join('')) /* 事名不拆：「结｜婚」「动｜土」（r26h） */}<span style={{ display: 'inline-block' }}>{tidyWords(end, xs.length ? 6 : 3) /* 只有一整句的，中间那行不空半截（r08j-P3） */}</span></>; };
/** lead：列表前一句（第八轮 D7：诸事不宜的日子宜栏列的是照常的几件；第十轮 p31-7：忌栏先说大事都不宜）。href：点一项去看那件事（第十轮 p03-9：下面「其余 N 件」能点，这里点了没反应）。 */
function YiJi({ kind, items, none, allBad, mark, markWord, markAll, tip, lead, href, quiet = isQuiet, sangOpen }: { /** 在看丧事的，丧事那几件不收 */ sangOpen?: boolean; /** 先收着、点展开才列的（默认丧事、农事、老事）。 */ quiet?: (x: string) => boolean; href?: (x: string) => string | undefined; kind: 'yi' | 'ji'; items: string[]; none: string; allBad?: boolean; mark?: string[]; markWord?: (x: string) => string; markAll?: (xs: string[]) => string; tip?: (x: string) => ReactNode; lead?: string }) {
  const [all, setAll] = useState(false);
  const [sang, setSang] = useState(!!sangOpen);
  // 第十轮 p39-5、p09-12：先列城市日常，丧事、农事、养殖收进「展开」；忌栏展开后仍是书上原序（D-0021 第 30 条）
  const head0 = allBad && items.length > 3 ? [] : items.filter((x) => !quiet(x)).slice(0, YIJI_FIRST), head = items.length - head0.length === 1 && head0.length ? items : head0; // 只多一件的直接列，不为一件设「展开」（r26h）
  const rest = items.filter((x) => !head.includes(x));
  const fold = rest.length > 0;
  // 展开后丧事只留一行，点了才一件件列（L01-G）；全是丧事的照列
  const grief = kind === 'yi' && !sang ? items.filter(isSang) : [];
  const full = all || !fold ? (kind === 'yi' ? [...head, ...rest.filter((x) => !isSang(x)), ...rest.filter(isSang)] /* 丧事放最后：「丧事：」底下不跟着栽种、宴客（盲审 s11） */ : items) : head;
  const shown = grief.length && grief.length < items.length ? full.filter((x) => !grief.includes(x)) : full;
  const word = kind === 'yi' ? '宜' : '忌';
  const marked = items.filter((x) => mark?.includes(x));
  const many = marked.length >= 4 && !!markAll;
  // 点开后多出来的接在钮下面，钮留在手指点的地方；次序照旧（忌栏是书上原序），前几件换了、高低差一点的，这里补上
  const cut = all && fold ? head.length : shown.length;
  const btn = useRef<HTMLButtonElement>(null), was = useRef(NaN);
  const toggle = () => {
    was.current = btn.current!.getBoundingClientRect().top;
    const both = [...btn.current!.closest('.leaf-yiji')?.querySelectorAll<HTMLElement>('.leaf-more[aria-expanded]') ?? []], open = !all || both.some((b) => b !== btn.current && b.ariaExpanded === 'true');
    const gaps = both.map((b) => (open ? getComputedStyle(b).marginTop : '')); // 平时两个钮沉到栏底对齐；一栏拉长了，另一栏的钮不跟着沉下去
    both.forEach((b, i) => { b.style.marginTop = gaps[i]; });
    setAll(!all);
  };
  useLayoutEffect(() => {
    const b = btn.current, d = b ? b.getBoundingClientRect().top - was.current : 0;
    if (d < 0 && all) b!.style.marginTop = `${parseFloat(getComputedStyle(b!).marginTop) - d}px`; else if (d) window.scrollBy({ top: d, behavior: 'instant' });
  }, [all]);
  const list = (xs: string[], from: number) => <ul aria-label={from ? `${word}（接着）` : `${word}（共 ${items.length} 项${xs.length < items.length ? `，先列 ${xs.length} 项` : ''}）`} style={allBad && !from && head.length ? { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 10px' } : undefined}>{allBad && !from && head.length > 0 && <li className="leaf-ji-lead" style={{ margin: 0 }}>{tidy('书上另外点名忌：')}</li> /* 和那一两件排在一行 */}{xs.map((x, k) => {
            const i = from + k, prayer = x === '祈福还愿', t = tip?.(x);
            const own = typeof t === 'string' && t.startsWith('（'); // 「（按你算）」跟在事项名后面同一行，行距不忽大忽小（N36h-P3）
            // 第八轮 D8（x1、x3；F22 按 B）：宜栏里喜事、丧事不挨着——丧事排在后面，前面先标一个「丧事」
            const sangHead = kind === 'yi' && isSang(x) && i > 0 && !isSang(shown[i - 1]);
            return (
              <Fragment key={x}>
              {sangHead && <li className="leaf-yi-grp" aria-hidden="true">{tidy('丧事：')}</li>}
              <li>
                {href?.(x) ? <a className="leaf-yi-a" href={href(x)}>{showLabel(x)}</a> : showLabel(x)}
                {!prayer && !own && OLD_NAME[x] && !(!many && mark?.includes(x)) /* 后面还要标「按你算」的，不再跟老叫法，免得折成两行 */ && <small>{/* fix16 F-13：只在「、」后折行，不拆成「移／徙」，括号不单独落行 */}{OLD_NAME[x].split('、').map((w, i, a) => <Nw key={w}>{`${i ? '' : '（'}${w}${i < a.length - 1 ? '、' : '）'}`}</Nw>) /* 字号大了括号落到下一行行首时顶到左边线（Nw 给开括号留半格在上一行行尾） */}</small>}
                {/* fix16 F-06：标签、等级之间给读屏和复制加停顿，不连成「安门对我们家不太合适按这件事合看」 */}{!many && mark?.includes(x) && <><span className="sr">：</span><em className="leaf-yi-mark">{markWord?.(x)}</em></>}
                {/* 别名紧跟事项名，提醒放在后面，不夹在中间 */}
                {own ? <small><Nw>{t}</Nw></small> : t && <small className="leaf-yi-tip">{typeof t === 'string' ? tidy(t) : t}</small>}
              </li>
              </Fragment>
            );
          })}{from + xs.length === shown.length && full.length > shown.length && <li><button type="button" className="leaf-more" onClick={() => setSang(true)}>{withGo(`丧事 ${full.length - shown.length} 件`)}</button></li>}</ul>;
  return (
    <div className={kind === 'yi' ? `is-yi${head.length > 0 && head.length < 5 ? ' is-few' : ''}` : `is-ji${head.length > 5 ? ' is-many' : ''}`} /* 一头三件、一头八件的，上下排，不空半栏（排版-d） */>
            <i role="heading" aria-level={2} /* 读屏按标题跳得到（盲审六 x20m-5） */>{word}</i>
      <div>
        {/* 第六轮 H-08：说清单列的是忌 */}
        {lead && (kind === 'ji' || shown.length > 0) && <p className={`leaf-ji-lead${kind === 'ji' ? ' is-big' : lead.length < 8 ? ' is-by' /* 和「宜」字块并排，半栏只放得下七个字 */ : ''}`}><EndWhole s={lead} at="，" /></p>}
        {/* 老黄历、通胜的叫法小字跟在后面（第四轮 H-14） */}
        {shown.length > 0 || (items.length > 0 && allBad) ? (
          cut > 0 && list(shown.slice(0, cut), 0)
        ) : (
          // 不再写「宜：诸事平平」（第四轮 H-01、L-31：像宜一件叫「诸事平平」的事）
          none && <p className="none"><EndWhole s={none} at="；" /></p>
        )}
        {many && <p className="leaf-ji-note">{tidy(markAll!(marked))}</p>}
        {fold && (
          <button ref={btn} type="button" className="leaf-more" onClick={toggle} aria-expanded={all}>
            {/* fix16 F-19：「看全部」「33 项」都不拆开（数字和「项」之间用不断行空格），只在两段之间折行 */}{all ? '收起' : kind === 'ji' && allBad && !head.length ? <>看书上<span className="alm-nw">列了哪些<span className="go" aria-hidden="true"> ›</span></span></> /* 箭头跟着字走：字大栏窄时不单独落到下一行 */ : kind === 'ji' && items.length > 20 ? <><span className="alm-nw">别的大事</span><span className="alm-nw">也多半不宜 ›</span></> /* 第十一轮 r05-12、r16-12：「看全部 74 项」吓人又没用 */ : <><span className="alm-nw">{head.length ? '看全部' : '看不常办的'}</span> {items.length}{'\u00a0'}项<span className="go" aria-hidden="true"> ›</span></>}
          </button>
        )}
        {cut < shown.length && list(shown.slice(cut), cut)}
      </div>
    </div>
  );
}

/** 西方节日（D-0022 第 36 点，H-22）：只标名。 */
/** 已并入别的事、选事里不单列的四件（教牛等）不在宜忌里列，件数和开通卡、官网写的件数（PICK_COUNT）对得上（第四轮 A-20）。 */
const HIDDEN_LABELS = new Set(EVENT_LIST.filter((e) => HIDDEN_EVENTS.includes(e.id)).map((e) => e.label));
/** 第十轮 p18-5：查开业、签约、婚嫁这类事时，宜栏不列丧事。 */
const HAPPY = new Set<string>(['kaiye', 'qiyue', 'jiaqu', 'dinghun', 'banjia', 'anchuang', 'manyue', 'bairi', 'yanke', 'titai']);
/** 冲主事的人那天要另挑的大事（理发、请客、拜神这些照办）。 */
const CHONG_BIG = /出行|搬家|婚嫁|订婚|开业|签约|买房|安床|动土|装修|修|拆|安门|安灶|造床|上梁|盖|砌|平基/;
/** 怀着孩子的，宜栏不列除虫喷药、动土装修这类，收进「其余」（L05-I）。 */
const PREG_OFF = /灭鼠|动土|装修|修|拆|墙|井|安门|造床|安装机器|上梁|盖|平基|砌/;
const shownItem = (x: string) => !HIDDEN_LABELS.has(x);

// 打开时才计算解释和分词。保留原生 details 的键盘、无障碍和展开状态。
function LeafExplanation({ title, children, more = false }: {
  title: ReactNode; children: () => ReactNode; more?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return <details className={more ? 'leaf-foot-more' : 'leaf-foot-why'} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{title}</summary>
    {open && children()}
  </details>;
}

/** 交节、日月食、海外换算那几句：今日页在「今天的老讲究」的「节候」里，选日子页跟着结论。short：写短的那种。 */
export function JieLines({ f, short = false, road = false }: { f: AlmanacLeafData; short?: boolean; /** 出远门的页：上面说了几点上路都行，不接「不推荐」（盲审六 x52f-Z7） */ road?: boolean }) {
  const { date } = f, [, m, d] = date.split('-').map(Number);
  const jiaojieOf = useJiaojie((!!f.jieqi || overseas()) && !peekTerms(date));
  return (
    <>
      {jiaojieOf(date, true) && <p className="leaf-jj">{tidy(`${(short ? jjShort(jiaojieOf(date, true)).replace(/^(?=\d+:)/, overseas() && whereCn() ? '北京时间 ' : '') : jieDay(jiaojieOf(date, true))).replace(/，不推荐(?=。?$)/, road ? '' : short ? '，不推荐' : '，不推荐；平常事照原来的时间').replace(/。?$/, '。') /* 第九轮 iOS 终版：句末补句号 */}`)}</p>}
      {/* 第六轮 D-0023 第 2 点：交节在傍晚以后的，直说「白天仍按上个月」（jieDay；今日页首屏用 jjShort 写短）；O-01：海外当地今天已过了北京明天的交节时刻，写「当地今天几点已交节」（日子仍按北京日期） */}
      {localJie(date) && <p className="leaf-jj">{tidy(localJie(date))}</p>}
      {/* 第九轮 D4（k22-R5）：海外当地一早就交节的，白天的时辰都在交节后，和北京那边「白天没有能用的时辰」不同，说一句为什么 */}
      {((lj) => lj && Number(lj[1]) === m && Number(lj[2]) === d && Number(lj[3]) < 7 && !whereCn() ? <p className="leaf-jj">{tidy(`当地 ${lj[3]} 点多就交了节，白天的时辰都在交节以后，照常能用（北京那边这天白天还在交节前）。`)}</p> : null)(/当地 ?(\d+)月(\d+)日 ?(\d+):/.exec(jiaojieOf(date, true) || ''))}
      {/* 1.30.0（D-0026 第 4 条）：日食、月食当天说一句（北京能不能看见；按办事地另判的在选日子详情） */}
      {/* 第二十轮 L6：看不见的日月食不说（不忌）；看得见的说清对办事的影响 */}
      {f.eclipse && !/看不见）$/.test(f.eclipse) && <p className="leaf-jj">{tidy(`${f.eclipse}：老通书说${/能看见）$/.test(f.eclipse) ? '能看见日月食的当天' : '当地能看见日月食的话，当天'}不宜办大事`)}。</p>}
      {/* D-0022 第 39 点（O-12）；第六轮 O-04：海外写明节日按北京日期，就是这一天，不用再换算 */}
      {(f.festival || f.jieqi) && !whereCn() && workOffset(date) !== 480 && <p className="leaf-jj">{tidy(["北京历书日期：", Number(date.slice(5, 7)), "月", Number(date.slice(8)), "日，", f.festival || f.jieqi, f.jieqi === '冬至' ? '，做冬按这一天' : '', "。", ((bj) => date === nowClock().day && bj !== date && `北京现在${bj > date ? '已经' : '还'}是${Number(bj.slice(5, 7))}月${Number(bj.slice(8))}日${bj > date && f.festival === '除夕' ? '，初一' : ''}。`)(new Date(Date.now() + 288e5).toISOString().slice(0, 10)) /* 最想知道的是国内这会儿哪天（盲审 s18） */, "干支和宜忌按历书日期，时辰按办事地钟点。"].filter(Boolean))}</p>}
    </>
  );
}

/** 撕页：大日子、农历干支、宜忌、冲煞。数据从服务器取（免费）。 */
/** zhu：按哪一处房子调宜忌（选日子选了店铺等，AI 用户 n2、n5、u5）；不传用「我家」的家；null 不按家调（婚嫁看新人）。 */
/** owners：降等原因里「谁」的称呼（选日子为孩子办时按孩子），不传按「我家」。 */
/** after：总评下面再放一行（今日页放「好时辰」，第四轮 H-04：首屏就看到几点好）。free：确定是免费版（不是还在查会员）。 */
/** freeTier：免费版预告里已给出的这一天等级（第五轮 A-02）。only：只提醒冲到这几位（为谁办选了某个人时，第五轮 F-46）；foldYiji：通用宜忌折起来（丧葬，第五轮 F-94）。 */
/** brief：今日页（冲不冲家里人放到总评下面，第五轮 H-04）；hol：公众假期一句，放在日子上面（H-31）；onJia：没填「我家」时点「填生日」（H-14）。 */
/** yiTier：今日宜栏里能在选日子查的事，这天按这件事合看的等级（第六轮 D-0023 第 19 点）。 */
/** jiaWord：按谁看（选日子传；安葬只填过世的人时是「过世的人」，第二次回归 F-54）。 */
/** 首句最显眼：词不从中间折。「为什么 ›」放不下就自己到下一行，不拖着前面的字（r03h-P1「大事别专｜门挑。」）；前面空的一格掉到行首时自己收掉，不缩进。 */
const LeadText = ({ text, children }: { text: string; children: ReactNode }) => <>{tidyWords(text)}<span className="sp"> </span>{children}</>;
/** 「理发改天」后面跟哪天可以（r02-Q）。那天问到了整句一起出，不先出半句再改口（r32h-5）。 */
function HairNext({ lead, from, children }: { lead: string; from: string; children: ReactNode }) {
  const [jia] = useSeenJia(), d = useRemote(`hair:${from}:${JSON.stringify(jia)}`, () => import('../services/goodDays').then((m) => m.hairNext(from)));
  return d.loading ? <>{tidy('正在看今天怎么样…')}{WAIT2}</> : <LeadText text={d.data ? `${lead}，${d.data}。` : `${lead}。`}>{children}</LeadText>;
}
/** 说明里的书名点得进去，落到书里讲这条的那一节（domain/dianji.ts sayHref）；典籍没收的照写（r26h）。 */
export function Books({ t }: { t: string }) {
  const m = useRemote('dianji', () => import('../domain/dianji')).data;
  return <>{tidy(m ? cutAfter(t, '。；').flatMap((s, j) => s.split(/(《[^《》]+》)/).map((x, i) => { const h = i % 2 ? m.sayHref(x, s) : null; return h ? <a key={`${j}-${i}`} className="alm-shu" href={h}>《<u>{x.slice(1, -1)}</u>》</a> : x; })) : t)}</>;
}
export function AlmanacLeaf({ shut, onTalk, needCouple, date, eventLookup, judged, event = 'all', chongEv, evName, evSay = '', goName, grief, own, member = false, free = false, freeTier, freeNone, freeOnly, pickAt, goHour, road, freeWhy, goWhy, freeWg, slow, zhu: zhuIn, brief, placeName, owners, after, below, wayOut, rest, kidFirst, only, foldYiji, hol, onJia, yiTier, jiaWord, leads = [], underDate, home, onAsk, askDay }: { /** 产检：只说照约好的去，等级、原因不当面摆（盲审七 y56f-9） */ shut?: boolean; /** 晚上首页「填生日」问的是明天（06j-4） */ askDay?: string; /** 首句挑好了（今日页接着挑「明天」那行） */ onTalk?: (t: Talk) => void; /** 没填自己生日的，点「填生日」就地只问生日（今日页传） */ onAsk?: () => void; /** 家里的情况（今日页传）：首句、宜的事照它改写 */ home?: Home; /** 婚嫁在婚凶年里：灰字一行（plain.ts yearSlow） */ slow?: string; /** 这件事在这一页叫什么（只是去领证的叫「领证」，第十轮复测 p13-2） */ evName?: string; /** 自己的叫法：提新车、入职，只换「对「…」来说」那几个字 */ evSay?: string; /** 考试还是面试：照常去那句照他选的叫 */ /** 日子能自己挑的考试：不说「日子是定的」 */ own?: boolean; /** 成服照礼办、按「不论办什么事」画的那页：不说「新年好」 */ grief?: boolean; goName?: string; /** 这天不宜办选的那件事时，总评下面接一行最近的好日子（第十轮 p08-1）。 */ wayOut?: ReactNode; /** 术后还在养着的那天：「近视手术刚过，这天还在养着」，大字先说养着（10i-1） */ rest?: string; /** 宝宝的事还没填生日：先不说能不能办 */ kidFirst?: boolean; /** 日期行下面放什么（今日页） */ underDate?: ReactNode; /** 婚嫁没选新人生肖时传：点「去选生肖」带到上面那两个框 */ needCouple?: false | (() => void); eventLookup?: 'pending' | (() => void); chongEv?: EventId; leads?: string[]; jiaWord?: string; date: string; judged?: AlmanacJudgedData | null; event?: EventId | 'all'; member?: boolean; free?: boolean; freeNone?: boolean; /** 免费：好日子只有一两个时辰能用的那句（rank.ts onlyHours） */ freeOnly?: string; /** 卡上「挑 9–11 点」的钟点：详情大字同一句（盲审六 x34m-18） */ pickAt?: string; /** 日子改不了的事：「，出门挑 9–11 点」 */ goHour?: string; /** 出远门避开几点（homePlan roadAt），没取到不给 */ road?: string; /** 免费：差在哪的一句（D-0039） */ freeWhy?: string; /** 「定了的照常走」后面先说一句为什么：这天是归忌（r03g-2：搜的时候说了点到那天会告诉你，点进来这张卡上没有） */ goWhy?: string; freeTier?: string; freeWg?: string[]; zhu?: Zhu | null; brief?: boolean; placeName?: string; owners?: Record<string, string>; after?: ReactNode; /** 「其余几件事」下面放什么（今日页） */ below?: ReactNode; only?: string[]; foldYiji?: boolean; hol?: string; onJia?: () => void; yiTier?: ((label: string) => { tier: string; go: () => void; none?: true } | undefined) & { ready?: boolean; gone?: EventId[]; cut?: string; all?: (label: string) => { tier: string; none?: true } | undefined } }) {
  const goGo: typeof goAnyway = (...a) => (own ? '' : goAnyway(...a));
  const narrow = useNarrow();
  const { data: raw, error, retry } = useLeaf(date);
  const netShow = useNetOnce(error, 3), local = useRemote(error ? 'offlineMonth' : null, () => import('../domain/offlineMonth')).data;
  let nextPut = false; // 「就定这天」那段已放在头一句底下
  const [gzWhy, setGzWhy] = useState(false); // 干支、黄道、建日是什么（2026-12-16 小白通读）
  const [tagWhy, setTagWhy] = useState(false);
  const [sumWhy, setSumWhy] = useState(() => /[?&]why=1/.test(location.hash) /* 锁屏上那一问点进来的 */ || (brief && history.state?.why === date) /* 点进书里再回来，照样摊开（盲审七 y36f-19） */); // 今日页首屏那一句的「为什么」
  const [pregWhy, setPregWhy] = useState(false);
  const [jia] = useSeenJia();
  // 慢网时不把前一天的内容当这一天显示（AI 用户 u5）
  // 第九轮回归（k21-B1、z10-B2）：家里到这天还没有孩子，宜栏、总评不列宝宝的事（分享同一份，TodayView leafFor）
  const f = raw?.date === date ? ((kid) => ({ ...raw, yi: raw.yi.filter((x) => !(kid && KID_LABELS.has(x)) && !kidTooEarly(jia, date, x)) }))(event === 'all' && noBabyYet(jia, date)) : null;
  const near = error && brief ? keptNear(date) : undefined;
  const lun = f?.lunarLabel ?? local?.localLunar(date);
  // 会员填了「我家」资料：宜忌按事主生年与住宅坐山重算（1.15.0，D-0011 Y9）；取到之前先显示通用宜忌。
  const zhu = member ? (zhuIn === undefined ? zhuFor(jia) : zhuIn ?? undefined) : undefined;
  const zk = zhu ? `leafz:${date}:${zhuKey(zhu)}` : null;
  const z = useRemote<AlmanacLeafData>(zk, () => fetchLeafZhu(date, zhu!), () => peekLeafZhu(date, zhu!));
  const mine = z.dataKey === zk && z.data?.date === date ? z.data : null;
  const [y, m, d] = date.split('-').map(Number);
  // 字体到达前也给右边的星期和干支留出固定起点。字距同 almanac.css 的 .leaf-day。
  const dayWidth = String(d).split('').reduce((w, digit) => w + dateWidths[Number(digit)] - 0.02, 0);
  const wd = weekday(date);
  const loading = !f && !error;
  // 交节、中气当天（撕页有节气名）才要算时刻
  const jiaojieOf = useJiaojie((!!f?.jieqi || overseas()) && !peekTerms(date));
  const day = date === nowClock().day ? '今天' : '这天';
  // 忌栏里不是「事」的神煞名（月破、杨公忌日、诸事不宜……）另说一句（第四轮 H-25）
  // 第六轮 O-01：「明日立春」这类日期级的说法按北京日期，海外写明
  // 第十轮 p25-10：标签写「破日」，这里写「月破（破日）」，说明又写「月破」，一件事三个叫法，只叫破日
  // 第五轮 H-16：冬至、清明等节令当天诸事不宜，做冬、拜祖先照节俗办
  const jieling = f && (['冬至', '清明'].includes(f.jieqi) ? f.jieqi : ['除夕', '中元'].includes(f.festival) ? f.festival : '');
  // 第六轮 H-03、A-06：书上这天另把理发、求医、考试这类小事也逐项列为忌的（如 12/13 月忌列 101 项），不再一口说「日常小事照常」
  // 第六轮回归 A-03：有逐事等级（leaf.tiers）时按等级说哪件照常、哪件不宜（月忌日洗浴等按卷十已不算忌），书上列不列只作没有等级时的退路
  const smallJi = f && !f.tiers ? ['理发剃头', '洗头沐浴', '求医就诊', '考试面试'].filter((x) => f.ji.includes(x)) : [];
  // 第二次回归新发现 3、5、6：总评举例、「日常照常」、忌栏小事那半句，和宜栏旁的等级、常看的等级同一份（按选日子默认按的人合看，useYiTier）；取到之前用通用的
  const tiers0 = f && yiTier ? { ...f.tiers, ...Object.fromEntries([...f.yi, ...TIER_LABELS].flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = yiTier(l)?.tier; return id && t ? [[id, t]] : []; })) } : f?.tiers;
  // 选日子页正在看的那件事，按页面上这件事的结论（不按通用等级说「宜安床」，上面又说安床凶）
  const jtNow = event === 'all' ? null : judged?.date === date ? levelText(judged) : free && freeTier ? freeTier : null;
  const tiers = jtNow && event !== 'all' ? { ...tiers0, [event]: jtNow } : tiers0;
  const okAny = !!f && [...SMALL_IDS, ...BIG_IDS].some((id) => /吉|平/.test(tiers?.[id] ?? '')); // 有一件常看的不凶，就不写「诸事不宜」，写「大事多半不宜」（N16-3、N18-3）
  const jiMarks = f ? f.ji.filter((x) => !LEAF_EVENT.has(x) && !(okAny && x === '诸事不宜')).map((x) => (x.startsWith('月破') ? '破日' : overseas() ? x.replace('（明日', date === nowClock().day ? '（北京时间明天' : '（北京时间次日') : x)) : [];
  // 第七轮 J9：按选日子这件事合看（按我家）是上吉、次吉的，「按我家另算」不再说它不太合适，总评也不因此不举它（免费、会员同一句）
  const fineYi = (x: string) => /吉/.test(yiTier?.(x)?.tier ?? '');
  // 第十轮 v5-N2：按我家只降到「平」的，选日子说「可考虑」，这里不说「不太合适」
  const isFlat = (x: string) => (yiTier?.(x)?.tier ?? mine?.tiers?.[LABEL_TO_ID.get(x)!]) === '平';
  // 2026-12-16 创始人：宜栏只列合看上吉、次吉的（总评、分享同一份 goodYi；填了我家按我家）；拿掉的在「按你家另算」那一行或宜忌下面交代
  // 第八轮 D7（z8）：诸事不宜的日子总评说「不过签约这天还能办」的，宜栏也列出签约
  const plainOnly = free && jiaReady(jia, false) ? '（没按你家的情况算）' : ''; // 第十轮复测 p16-N1：填了「我家」的免费用户，分清这句不是按家里算的
  const yiList = f ? [...goodYi(f.yi, tiers), ...(f.ji.includes('诸事不宜') || laoJi(f.ji) ? bigOkLabels(tiers).filter((l) => !f.yi.includes(l)) : [])] : [];
  const yiDropped = f ? f.yi.filter((x) => !yiList.includes(x)) : [];
  // 冲到家里谁（第四轮 H-02）：会员按你家另算的那一行里点名；免费只说冲不冲（D-0021 第 24 点）。只在本机比生年，不发生日
  // 补做2（u5-B2）：签约、开业这类不用孩子出面的事，撕页、冲煞栏也不提孩子（同详情 famHit、分享 kidOff、日课单 famFor）
  const famAll = (f ? chongFamily(jia, f.chongGanzhi, ymd(new Date()), f.ganzhi) : []).filter((h) => !(BIZ_EV.has(event) && (jia.kids ?? []).some((k) => (k.name || '孩子') === h.name)));
  const fam = famAll.filter((h) => !only || only.includes(h.name));
  // 通用没列、按我家算是吉的几件，直接列进宜栏，后面写「按你算」（第十四轮 N06-2：宜栏写「没有特别宜办的大事」，再往下又说「按你另算，今天另外适合买房置产」）
  const tierOf = (l: string) => yiTier?.(l)?.tier;
  const yiMine = f && event === 'all' && zhuFor(jia) && yiTier?.ready !== false
    ? homeYi(home, date, [...new Set([...(mine ? mineDiff(f, mine).more.filter((l) => /吉/.test(tierOf(l) ?? f.tiers?.[LABEL_TO_ID.get(l)!] ?? '吉')) : []), ...TIER_LABELS.filter((l) => /吉/.test(tierOf(l) ?? ''))])])
      .filter((l) => !yiList.includes(l) && !(fam.length && member && XI_SHI.has(l)) && !(noBabyYet(jia, date) && KID_LABELS.has(l)) && !kidTooEarly(jia, date, l) && !(home?.rest?.(l, date))) : [];
  // 第七轮 J3：理发、洗澡、看病、考试这天时段里没有能用时辰的（交节当天，常看的同一份），总评、宜栏空那句、忌栏都不说「照常」
  const jdNow = judged?.date === date ? judged : null;
  const night = SMALL_IDS.filter((id) => (id === event ? !!jdNow && noHourDay(jdNow) : !!yiTier?.(EVENT_LIST.find((e) => e.id === id)!.label)?.none));
  // 第二次回归新发现 7：只逢「诸事不宜」时说「这天诸事不宜：」，不说「这天逢诸事不宜」
  const gl = (m: string) => { const at = /^(四[离绝])日（(.+)）$/.exec(m); if (at) return `${at[1]}日（${at[2]}；老说法大事都避开这天）`; /* 2026-12-21：海外写了「北京时间明天冬至」的，原来没说四离是什么 */ const b = m.replace(/日$/, ''); const g = MARK_GLOSS[m] ?? MARK_GLOSS[b] ?? GLOSS[b]; return g && !/（/.test(m) ? `${m}（${g}）` : m; };
  // 第九轮 D3（ios17-3）：月忌、杨公忌只管大事，不再接「，诸事不宜」（和总评「大事逢月忌别办；理发照常」一致）
  const jiHeadGloss = jiMarks.every((x) => x === '诸事不宜') ? `${day}诸事不宜` : `${day}逢${jiMarks.filter((x) => x !== '诸事不宜').map(gl).join('、')}${jiMarks.includes('诸事不宜') && !(f && laoJi(f.ji)) ? '，诸事不宜' : ''}`;
  // 2026-12-17：宜忌说明原来几乎逐字重复总评（大事不宜、小事哪件照常、看医生）；改成只说这天逢的是什么，总评没说的才说
  const jiNote = jiMarks.length ? `${jiHeadGloss /* 第十轮 p31-7：「哪件还能办」忌栏第一句、总评已说，这里只说逢的是什么 */}${smallJi.length ? `；书上这天另把${smallJi.map(showLabel).join('、')}列为忌，仅供民俗参考${smallJi.includes('求医就诊') ? '。就医请按医生安排，不要因择日推迟' : ''}` : ''}${jieling && !festLead([f!.festival ?? '', f!.jieqi ?? ''], f!.ji) /* 总评第一句已说节俗的不再说 */ ? `；${jieling}${jieling === '冬至' ? '做冬、' : ''}拜祖先照节俗办，不用另挑日子` : ''}。` : '';
  // 诸事不宜、月忌、杨公忌的日子：忌栏不先摊开一长串（第五轮 H-06：月忌「看全部 101 项」吓人；破日只列「祈福还愿」像只忌祈福）
  const jiSmall0 = f ? smallMissing(f.ji, tiers) : [];
  const allBad = !!f && bigBad(f.ji); // 第十轮复测 p27-3：破日也是大事都不宜，同一种写法
  // 第十轮复测 p14-1、p14-N1：家有孕妇、胎神在床的日子，安床不写进大字的「宜」；宜栏里只提一句，长的点开在两栏下面说
  const cut0 = yiOrder(yiDropped.filter(shownItem));
  const fenOnly = yiDropped.filter(shownItem).every((x) => isSang(x) || x === '扫墓祭墓') && !!readFen(); // 只填了坟向的，不说「我家」（19-D）
  // 2026-12-16：通用宜里合看不到吉、拿掉了的，在「其余」里，点开那儿说一句；填了我家、会员的由下面 MineLine 说
  const off = mine || !cut0.length ? '' : `书上的宜里还有${cut0.slice(0, 4).map(showLabel).join('、')}${cut0.length > 4 ? `等 ${cut0.length} 项` : ''}，${owners?.事主 || fenOnly || zhuFor(jia) ? `按${owners?.事主 ?? (fenOnly ? '坟的朝向' : `${setWho(jia)}的情况`)}` : '几部书合起来看，'}不算吉日。`;
  const cutDone = !!home?.rest?.('理发', date);
  // 今天能不能剪头发，忌栏一眼看得到（A3）：排在后面收起来的，照书上原序不挪，下面说一声；等级不凶、只是白天没钟点的不进「忌」（理发页写的是「平」，L01-CC）
  const noHair = !!f && brief && !cutDone && !home?.noHair && smallOff(tiers, { night }).includes('理发');
  const cutBad = noHair || (!!f && !cutDone && (f.ji.includes('理发剃头') || jiSmall0.includes('理发剃头'))); // 忌里有理发的，讲月忌、杨公忌时不说「理发不在内」
  // 点开「为什么」才去取理发页那条原因（N03-23：两页两个理由）
  const hairIt = sumWhy && noHair ? oftenItems(jia, ymd(new Date()), ['titou'])[0] : undefined;
  // 「理发改天」后面那天和首句一起问，不等首句挑好了再多跑一趟
  const hairSoon = !!brief && !!f && day === '今天' && bigLine(f, yiList, tiers, '', { night: [], home }).includes('理发改天');
  useEffect(() => { if (hairSoon) void import('../services/goodDays').then((m) => m.hairNext(date)).catch(() => {}); }, [hairSoon, date]);
  const hairR = useRemote(hairIt ? `hairwhy:${date}:${JSON.stringify(hairIt)}` : null, () => fetchWhy(date, hairIt!).then(async (j) => (j ? sayPage((await import('./todayLate')).dayReason(j, { single: jia.single, owners: xzOwners(hairIt!.zhu, jia.single) })) : '')));
  const jiSmall = jiSmall0, hairNight = noHair && !jiSmall0.includes('理发剃头') && !f.ji.includes('理发剃头');
  const expect = !!f && expecting(jia, f.date);
  // 今天胎神正在那儿的、刚剪过头发或刚做完手术的理发洗头，宜里不举（L05-A、r10-A）
  const born = bornKids(jia).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= date).map((k) => (Date.parse(date) - Date.parse(k.birth)) / 864e5).sort((a, b) => a - b)[0];
  const tsOff = [...(event === 'all' && home?.minor?.(date) ? yiList.filter((x) => GROWN_UP.test(x)) : []), ...(born !== undefined && born < 90 && brief && event === 'all' ? yiList.filter((x) => (/^满月/.test(x) && born < 20) || /^百日/.test(x) && born < 80) : []) /* 刚生的，宜里不列满月酒、百日宴（r13-B8） */, ...(expect ? taishenOff(f!.ganzhi, yiList) : []), ...(event === 'all' /* 选日子那页也是（10i-1） */ ? yiList.filter((x) => /^(理发剃头|洗头沐浴|剃胎头|满月酒|百日宴|冠笄成人礼)$/.test(x) && home?.rest?.(x, date)) : []), ...(brief && expect ? yiList.filter((x) => PREG_OFF.test(x)) : [])];
  const preg = expect ? pregOff(f!).filter((x) => !tsOff.includes(x)) : [];
  const pregSay = (x: string) => [taishenWarn(f!.lunarLabel, f!.ganzhi, x) /* 第七轮 C12：日胎神正在床也说；第八轮 R4-2：过了预产期不说 */, youshenPreg(f!.ganzhi, x) /* 第八轮 R4-1：安床日游神只给家有孕妇的（服务器 1.40.0 不再人人都给） */].filter(Boolean).join('；');
  // 第五轮 H-15：祭祀、祈福在忌里时说一句日常上香照常
  // 第六轮 H-06、H-08：这一句不再放在「忌」字下面第一行（读着像忌上香），挪到宜忌下面单独一行小字，并说清书上忌的是专门择日祈福
  // 第八轮 D9（z12）：清明、冬至、除夕、中元忌栏的「祭祀拜神」，先说节令祭扫照常（和选日子扫墓页一致）
  const xiang = f && ['祭祀拜神', '祈福还愿'].some((x) => jiShown(f).includes(x)) ? `日常上香、初一十五拜神照常，不用挑日子；书上忌的${f.ji.includes('祈福还愿') ? '「祈福还愿」指专门挑日子去许愿、还愿' : '「祭祀拜神」指专门挑日子办的大祭'}。${home?.days.some((x) => x.date === f.date && x.name.endsWith('拜神入伙')) ? '定好的拜神入伙是照搬家入宅挑的，不算在内。' : ''}` : '';
  // 第六轮 H-16：正月初三赤狗日，宜栏里的喜事旁点一句
  const chigou = f?.lunarLabel === '正月初三';
  const hit = mine && !placeName ? fam : [];
  // 第八轮 D8（z10、z11；F22 按 C）：冲到主事的人（今日页按「以谁为主」）——会员、免费、分享同一个判断
  const meHit = fam.find((h) => !minorOf(jia, [h], leadOfJia(jia)).length)?.name;
  // 第六轮 F-67：好日子冲到不主事的家人，结论那一句就带上（只提醒，不改等级）
  const famOther = fam.filter((h) => h.name !== owners?.事主 && h.name !== '你' && !leads.includes(h.name));
  const small = f ? newborns(jia, f.date) : new Set<string>();
  const freeFam = (FOR_WHO.has(event) ? fam.filter((h) => !famOther.includes(h)) : fam).filter((h) => !small.has(h.name));
  const babyHit = fam.filter((h) => small.has(h.name)).map((h) => h.name).join('、');
  // 免费版那一句：没填生日的那位核不了，不说「不冲」（盲审七 y02f-1）；only 是空的（替别的新人看）不夹「我家」，什么都不说
  const jiaNo = BIZ_EV.has(event) ? { ...jia, kids: undefined } : jia /* 签约这类上面不提孩子，冲到孩子时也不能说「不冲」 */, ppl = familyGz(jiaNo, ymd(new Date())), seen = only?.filter((n) => ppl.some(([p]) => p === n)), others = famAll.filter((h) => !small.has(h.name));
  const freeSay = !f || !ppl.length || only?.length === 0 ? '' : freeFam.length ? `${day}${freeFam.map((h) => (h.zheng ? `正冲${h.name}（${h.gz}年生，属${f.chong}）` : `冲${h.name}（属${f.chong}）`)).join('、')}。` /* 第八轮 R5-4 */ : babyHit ? `${day}冲属${f.chong}的，${babyHit}照常带，不用管。` : fam.length ? ''
    : seen && !seen.length ? `${day}${others.length ? `${others.some((h) => h.zheng) ? '正' : ''}冲${others.map((h) => h.name).join('、')}（属${f.chong}）` : `冲属${f.chong}的人`}；${only!.join('、')}的生日没填，填上才知道冲不冲。`
      : `${day}不冲${seen ? seen.join('、') : noChongWho(jiaNo)}${seen && famAll.length ? `，${famAll.some((h) => h.zheng) ? '正' : ''}冲${famAll.map((h) => h.name).join('、')}（属${f.chong}）` /* 只问了一位，家里别人冲到的照说（盲审六 x52f-G2） */ : ''}。`;
  // fix15 T2：婚嫁、订婚看的是「我家」这一对时，冲新郎、新娘已算进上面的等级（不是不主事的家人），称呼写「新郎」「新娘」
  const leadOf = (n: string) => (leads[0] === n && leads[1] !== n ? '新郎' : leads[1] === n && leads[0] !== n ? '新娘' : leads.includes(n) ? '新人' : '');
  // 今日页把冲不冲放到总评下面（第五轮 H-04），下面按你家那一行不再重复点名（noChong）
  // 这件事这一天的等级：会员取逐日结论，免费取预告（只有等级，没有理由）
  const jd = judged && judged.date === date ? judged : null;
  const jt = event === 'all' ? null : jd ? levelText(jd) : free && freeTier ? freeTier : null;
  const awaitingEvent = event !== 'all' && !jt && eventLookup;
  const jGood = !!jt && ['上吉', '次吉', '平'].includes(jt);
  // 回归新发现 6：结论那句已点名冲谁（好日子、会员）的，下面不再说一遍
  const saidOther = jGood && member && !jielingOf(event, jd, f ?? undefined) && !FOR_WHO.has(event) ? famOther.map((h) => h.name) : [];
  // 会员没有「按你家另算」那一行时另提醒冲到谁（见下面 sideOn 那段）；这里先算好，冲煞一栏点到的同一个人写「见上」（fix16 D-22：安葬同一天冲你说四遍）
  const sideOn = member && !brief && (zhuIn === null || !zhu || !!placeName) && fam.length > 0;
  // 第六轮回归 A-16：丧事不是为主祭的人办的，冲到主祭的人只提醒，不说「为你办的事最多只算凶」
  // fix15 T12（k21）：安床、安灶以女主人为主（server/xiangzhu.ts NV_MING），「事主」那一格是另一位，冲到他只提醒
  const sideMain = event === 'anchuang' || event === 'anzao' ? owners?.女主人 : owners?.事主;
  const sideHost = sideOn && sideMain && !foldYiji ? fam.filter((h) => h.name === sideMain) : [];
  // fix15 T19（n1）：考试、理发这类只看去办的人，冲到家里别人只在冲煞一栏列
  // 第十轮回归 g6（D-22）：丧事没填过世的人时，「和主祭的人的配合」已说冲主祭的人，这里不再说一遍
  const jiDup = foldYiji && (jd?.zonghe?.xz?.notes ?? []).some((n) => n.includes('冲祭主本命')) ? owners?.事主 : undefined;
  // 第八轮 X5-2：这天冲主事的人，等级上是封顶（veto）、降一等（minor），还是只提醒
  const hostCap = [...(jd?.zonghe?.xz?.veto ?? [])].some((v) => /冲|天克地冲/.test(v)) ? 'veto' : [...(jd?.zonghe?.xz?.minor ?? [])].some((v) => /冲/.test(v)) ? 'minor' : jd ? 'note' : 'veto';
  const sideRest = sideOn && !FOR_WHO.has(event) ? fam.filter((h) => !sideHost.includes(h) && !saidOther.includes(h.name) && !leadOf(h.name) && h.name !== jiDup) : [];
  const fest = f ? (grief || ZANG_LEAF.has(event) /* 办丧事的页上不说「新年好」 */ || home?.year?.(f.date) ? festQuiet : String)(festLead([f.festival, f.jieqi], f.ji)) || (notMyZao(home, f.lunarLabel) || folkLow(home, f.lunarLabel) ? '' : folkLead(f.lunarLabel)) : '';
  // D-0022 第 26 点（B-30）：开业、签约冲到店铺的合伙人，只提醒，不改等级
  const partners = f ? partnersHit(jia, palEv(event, evSay), placeName, f.chongGanzhi, f.ganzhi) : []; // fix16 B1-08
  // 第六轮 B-17：按某一套另算不合适的宜事，看房子的事说那一处（「新房」），只看人的事说主事的人（「爸爸（属虎）」）
  const houseWho = placeName ? `「${placeName}」` : setWho(jia);
  // fix16 B1-23（k11）：理发这类「为谁办」选了另一位时，宜栏标的仍是按我家主事的人算的，写明是按我家（以谁为主）算，不让给小雨看却只说「对阿哲不太合适」
  const forOther = FOR_WHO.has(event) && !!owners?.事主 && !!zhu?.who?.[0] && owners.事主 !== zhu.who[0] && !jia.single;
  const person = zhu?.gz ? (forOther ? `${setWho(jia)}（以${zhu.who![0]}为主，属${animalOf(zhu.gz)}）` : `${zhu.who?.[0] ?? (jia.single ? '你' : '丈夫')}（属${animalOf(zhu.gz)}）`) : houseWho;
  // 第二次回归 rA 新 1：「按我家另算」是按这张撕页自己的 zhu 算的，原因里的称呼也按它取；原来借用选日子那件事的 owners（为谁办还没选时是空的），
  // 落到默认「事主＝丈夫」，以妻子为主时把冲妻子写成「丈夫的生肖（属鸡）」
  const mineOwners = xzOwners(zhu, jia.single);
  // fix16 A23（x8、x1、k11）：没填房子朝向（勾了不看房子）时，安门、修厨房这些也是按人的出生年算的，不说「对『我们家』（房子）不太合适」
  const houseItem = (x: string) => { const id = EVENT_LIST.find((e) => e.label === x)?.id; return !!id && needsHouse(id) && (!!zhu?.shan || !!placeName); };
  // 首句说了这天冲他、大事另挑的，剩下的大事不再列在宜栏，底下一句说清（r24i-2、r24j-3：上面叫他别动工，下面「宜」还列着修造起房）
  const yiAll = [...yiList, ...yiMine].filter((x) => shownItem(x) && !tsOff.includes(x));
  const chongOff = brief && event === 'all' && meHit ? yiAll.filter((x) => CHONG_BIG.test(x)) : [], yiShow = yiAll.filter((x) => !chongOff.includes(x));
  /** 收进「看不常办的」那几件。 */
  const quiet = (x: string) => (isQuiet(x) || (x === '扫墓祭墓' && f?.jieqi !== '清明' && !home?.days.some((v) => v.date === date && v.sang) /* 定了理发、请客的不算（盲审 s22） */)) && !(x === '祭灶' && /^腊月廿[三四]$/.test(f?.lunarLabel ?? ''));
  /** 按他挑过以后宜栏写着「没有特别宜办的大事」（只剩收着的几件）：标签不说「宜的几件照办」，底下不说「宜的几件已按你挑过」（盲审五 w31m-2）。 */
  const yiBare = event === 'all' && (!!meHit || !!mine) && yiShow.every(quiet);
  // 定在这天的那件是吉的，放宜的头一个，不收进「其余几件事」（盲审 s05）
  const setOn = brief && event === 'all' ? EVENT_LIST.find((e) => e.id === home?.days.find((x) => x.date === date && x.event)?.event)?.label : undefined;
  const setTop = setOn && shownItem(setOn) && /吉/.test(tierOf(setOn) ?? f?.tiers?.[LABEL_TO_ID.get(setOn)!] ?? '') ? [setOn] : [];
  const topFirst = (xs: string[]) => [...setTop, ...xs.filter((x) => !setTop.includes(x))];
  const markWord = (x: string) => `对${houseItem(x) ? houseWho : person}不太合适`;
  // 第二次回归 H-34：举例只举常见的，全站同一个规则（plain.ts exampleOf）
  const ex = (l: string[]) => { const e = exampleOf(l); return `${e.join('、')}${l.length > e.length ? `等 ${l.length} 项` : ''}`; };
  // 第六轮回归 H-32：原因（「古书说最要避开」）下面「按你家另算」一行已说，这里不再说一遍，也不再用「按 X 另算」开头（一页两遍）；
  // H-34：举例先挑常见的事；新发现 4：一个人时不分「对小周（属狗）」「对你」两种叫法
  const markAll = (xs: string[]) => {
    const one = jia.single && !placeName;
    const ppl = one ? xs : xs.filter((x) => !houseItem(x));
    const hs = one ? [] : xs.filter(houseItem);
    const less = [ppl.length && `${ex(ppl)}对${person}不太合适`, hs.length && `${ex(hs)}对${houseWho}不太合适`].filter(Boolean).join('；');
    return `上面宜栏里，${less}（为什么见下面）。`;
  };
  // 第六轮 B-20：按店铺、新房另算时，「房子坐的那一方」写成那一处（店铺写店门）
  const placeShop = !!placeName && !!jia.places?.some((p) => p.name === placeName && p.shop);
  const placeWord = (t: string) => (placeName ? t.replace(/房子坐的那一方（大门背后）/g, `「${placeName}」坐的那一方（${placeShop ? '店门' : '大门'}背后）`) : t);
  // 第十轮复测 p28-10：「危日」「破日」点得开，说小心什么
  const tagBtn = (key: string, text: string, cls: string) => <button key={key} type="button" aria-expanded={tagWhy} onClick={() => setTagWhy(!tagWhy)}><span className={cls}>{text}</span></button>;
  const jjLines = f ? <JieLines f={f} short={event !== 'all'} road={event === 'chuxing'} /> : null;
  // 今日页、选日子没选事的大日历：首句由 LeadSay 挑，等级按我家合看好了才挑
  const talks = !!f && event === 'all' && !chongEv && (!!brief || !!home);
  const Ls = LeadChunk.useChunk(talks), LsC = Ls.Component;
  const [talk, setTalk] = useState<Talk>();
  const said = talks && talk?.d === date ? talk : undefined;
  const nian = f?.festival === '除夕' || /^正月初[一二三]$/.test(f?.lunarLabel ?? '');
  const counting = !!brief && event === 'all' && !!zhuFor(jia) && ((!!zk && !mine && !z.error) || yiTier?.ready === false);
  // 绿牌和首句一个口气：冲主事的人（r39-5、L02-2），或那句里说大事另挑、放一放的，只写黄道日、哪一日（N19-5）
  // 这天头一回摆出来、按你排的还没到：宜忌先不摆（最多等 1.2 秒，feel.css），省得先列通用的又换掉。摆过了再改资料的，照旧先留着
  const whole = useRef(''), hold = counting && whole.current !== date;
  if (f && !counting) whole.current = date;
  // 定好的那件、忌日做七就在这天：整页跟着它，不劝改日子（C1）
  const due = talks ? dueOn(home, date) : undefined;
  /** 今天定好的理发、约饭这类小事。 */ const little = talks ? home?.days.find((x) => x.date === date && !!x.event && LITTLE.has(x.event)) : undefined, dueEv = due?.event ?? little?.event;
  const badDue = useRemote(dueEv ? `badnext:${dueEv}|${date}|${JSON.stringify(jia)}` : null, () => import('../services/pickedCheck').then((m) => m.badLines())).data?.get(`${dueEv}|${date}`); // 定在凶日的不说「照办」
  // 当天点了「办完了」，签条、忌栏还照定着的时候写，不改口说「大事都不宜」（N30f-1：章刚盖完，它说今天不宜签约）
  const dueBad = !!badDue && !due && !!little;
  const set = due ?? (talks ? home?.fin?.(date) : undefined);
  const tomb = !!due?.event && /^(saomu|jisi|gaizang|libei)$/.test(due.event); // 上坟、立碑照习俗去，冲到家里谁当面说，不收进「怎样」里（盲审七 y11m）
  const dueHit = due && f ? fam.filter((h) => !newborns(jia, f.date).has(h.name)) : [];
  const tags = ((xs) => (brief && xs.length === 2 && /^逢[^：]+$/.test(xs[0].text) && !xs[1].text.includes('：') ? [{ text: `${xs[0].text}：大事另挑`, good: null }] : xs))(f && set ? [{ text: `${/道$/.test(f.huangHei) ? `${f.huangHei}日、` : ''}${f.jianchu}日`, good: null }] : f ? leafTags({ ...f, yi: yiBare ? [] : f.yi.filter((x) => !tsOff.includes(x)), tiers }, !!brief && event === 'all' && (!!meHit || !!bigLine(f, yiList, tiers, '', { night, home }) || /大事|要紧的/.test(said?.say ?? '')), !!brief && event === 'all' && !!meBirth(jia)) : []); // 「逢月忌」「建除平日」两个词并排，没说这天怎么办（盲审六 x31m-7）
  // 2026-12-16 创始人「和纸本黄历会对不上」：一处说清，不逐项说
  const tail = event === 'all' ? ['宜忌对照了几部择日古书，和纸本黄历偶有不同。', <a className="dj-inline" href="#/fankui?t=0">{withGo('觉得不对，告诉我们')}</a>] : [];
  return (
    <article className={`leaf ${loading ? 'is-loading' : ''}${!f ? ' is-empty' : ''}`} aria-busy={loading}>
      {talks && LsC && !counting && yiTier?.ready !== false /* 今天的好钟点过没过要等等级到了才知道：早说了，半秒后又改口（r32h-5） */ && <LsC leaf={f} tiers={tiers} gone={yiTier?.gone} home={home} onSay={(t) => { setTalk(t); onTalk?.(t); }} />}
      <div className="leaf-ring" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
      </div>
      <header className="leaf-top">
        <span>{y}年{m}月</span>
        <span>{f ? `${f.yearGanzhi}${f.yearAnimal}年${folkYear(f) ? '，按立春换年' : ''}` : ''}</span>
      </header>
      <div className="leaf-body">
        {/* 初一、十五也标出来（第四轮 H-17：初一上香拜神） */}
        {(() => {
          const lday = f && !f.festival && !f.jieqi ? ldayOf(date, f.lunarLabel) : '';
          // 公众假期放在日子上面（第五轮 H-31：原来在冲煞、彭祖之后，第一屏看不到）
          // D-0022 第 36 点（H-22）：情人节、圣诞节只标名，不说节俗、不进判定
          const name = [f?.festival || f?.jieqi || lday, !ZANG_LEAF.has(event) /* 丧事不提圣诞节（N26-8） */ && westOf(date)].filter(Boolean).join('、');
          // 第六轮 H-01：今日页手机首屏紧，节日、节气写进星期那一行（leaf-week），不另占一行
          if (brief) return null;
          return <p className={`leaf-fest ${f?.festival || (!name && hol) ? '' : name ? 'is-jq' : 'is-blank'}`}>{tidy([name, hol && (name && hol.startsWith(name) ? hol.slice(name.length).replace(/^节/, '').replace(/^[，、 ·]+/, '') /* 第八轮 X8-3（k23）：「清明 · 节，放假」 */ : hol)].filter(Boolean).join('，'))}</p>;
        })()}
        <p key={date} {...(brief ? {} : { role: 'heading', 'aria-level': 2, 'aria-label': `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日` }) /* 读屏按标题跳得到这一天（盲审六 x20m-5） */} style={{ '--day-width': dayWidth.toFixed(3) + 'em' } as CSSProperties} className={`leaf-day ${wd === 0 || wd === 6 ? 'is-weekend' : ''}`}>{tidy(d)}</p>
        {/* 第五轮 L-09：「农历十月三十」不拆成「三／十」 */}
        {/* 第六轮 H-01：今日页写短（周几，农历日子，节日），手机首屏少占一行 */}
        <p className="leaf-week"><span className="alm-nw leaf-wk">周{WEEK[wd] /* 复审 g1-10：全站一律「周几」 */}{lun && '，'}</span>{lun && <span className="alm-nw">农历{lun}{inJapan() && <Liuyao date={date} />}</span>}{brief && f && (() => {
          // 第十轮 p01-10、p20-9、p39-9：前面已写「农历冬月十五」，后面不再跟一个「十五」；是望日的只补「望日」
          const lday = !f.festival && !f.jieqi ? ldayOf(date, f.lunarLabel).replace(/^初一$|^十五$/, '').replace('十五（望日）', '望日').replace('望日（月圆）', '月圆') /* 短一点，不单把「周四，」挤成一行 */ : '';
          // 交节当天写明几点交（N36-B）；换算到当地是次日、前一天的写明（N36i-1：悉尼 1 月 5 日原来只写「小寒」）
          const jj = f.jieqi ? ((x) => (x[3] ? `${!x[1] || Number(x[2]) === Number(date.slice(8)) ? '' : Number(x[2]) === new Date(Date.parse(date) + 864e5).getUTCDate() ? '次日 ' : '前一天 '}${x[3]}交${f.jieqi}` : ''))(/当地 ?(\d+)月(\d+)日 ?(\d+:\d\d)/.exec(jiaojieOf(date, true)) ?? ['', '', '', /北京时间 ?(\d+:\d\d)/.exec(jiaojieOf(date, true))?.[1] ?? '']) : '';
          const name = [jj && f.festival?.includes(f.jieqi!) ? '' : f.festival, jj || (!f.festival && (f.jieqi || lday)) /* 七夕碰上立秋，两样都写 */, westOf(date)].filter(Boolean).join('、');
          const n = f.festival || f.jieqi || name; // 「8:18交清明」后面不再跟一个「清明节」
          const t = [name, hol && (n && hol.startsWith(n) ? hol.slice(n.length).replace(/^节/, '').replace(/^[，、 ·]+/, '') : hol)].filter(Boolean).join('，') || (/天$/.test(f.wu?.n ?? '') && !southern() && !inJapan() ? f.wu!.n : '');
          return t ? <>{'，' /* 走查 2026-12-20：不用「·」拼，改逗号；逗号随 tidy 跟着前一段；放不下时 b 是 inline-block，整块到下一行 */}<b className="leaf-week-fest">{jj && t.startsWith(jj) ? <><span className="alm-nw">{jj}</span>{tidy(t.slice(jj.length))}</> /* 「22:10交小寒」窄屏不拆 */ : tidy(t)}</b></> : null;
        })()}</p>
        {f && (
          <>
            {/* 每个干支不拆行（第四轮 L-14：超大字号「丁巳日」拆成两行） */}
            <p className="leaf-gz">
              <span>{f.yearGanzhi}年</span>　<span>{f.monthGanzhi}月</span>　<span className="alm-nw"><b>{tidy([f.ganzhi, "日"])}</b>
              {/* 2026-12-16 小白通读：没用过黄历的人不认识干支、黄道、建日，点「?」就地说一句（首屏不多占一行）；第八轮 U2（n4、z5、z6）：「?」和日干支同一行 */}
              <button type="button" className="leaf-gz-q" aria-expanded={gzWhy} aria-label="干支、黄道、建日是什么意思" onClick={() => setGzWhy(!gzWhy)}>?</button></span>
            </p>
            {brief && underDate}
            {/* 第三次回归 U-1：今日页（brief）这几行交节说明挪到宜忌下面，首屏先露出宜第一行；其他页照旧 */}
            {!brief && event === 'all' && jjLines /* 第十轮复测 p09-4：选了事的，先说这件事行不行，交节那句放后面、只写一处完整的 */}
            {/* 第五轮 H-37：立春到春节之间（或春节到立春之间）页头的年和民间说的不一样 */}
            {/* 第二次回归 U-1（2026-12-11）：今日页这句「立春到春节之间的年份」挪到宜忌下面，首屏四样先露出来 */}
            {!awaitingEvent && <p className="leaf-tags">
              {/* 第七轮 J4：标签和总评按同一份等级（填了我家按我家），宜栏按这件事合看都不吉的不挂「吉利」 */}
              {tags.map((t) => {
                // 事项判凶时只留黄道、建除的历法名称，避免在凶的结论前挂绿色「吉利」。
                if (jt && !jGood && t.good !== false) {
                  return tagBtn(t.text, t.good ? f.huangHei + '日' : t.text.split('：')[0], '');
                }
                // 从某件事进来、这件事可以办：凶的标签注明不碍这件事（第四轮 A-03：上吉与「危日 · 凡事小心」同屏）
                // 2026-12-18：这件事正用这种日子的（筑墙用闭日），不说「不碍事」
                const fits = !!jd?.reasons.some((r) => r.startsWith(`${t.text.split('：')[0]}，`));
                // 《玉匣记》受封篇原文写明忌黑道，不能说「不碍事」
                const ok = jGood && !fits && !(event === 'shoufeng' && /^黑道日/.test(t.text)) && (t.good === false || /^黑道日/.test(t.text));
                if (ok) return null; // 第十一轮 r09-7：不碍事的黑道、危日不挂在最显眼处（买车看见「危」就怕），下面「其他依据」照列
                return tagBtn(t.text, t.text, t.good === true ? 'is-yi' : t.good === false ? 'is-ji' : '');
              })}
              {brief && event === 'all' && <a className="leaf-cal" /* 天天一个样：标签长的标签自己折行（r26h） */ href={`#/pick?m=${date.slice(0, 7)}&d=${date}&to=cal`} aria-label="月历，看整月">{/* 第十一轮 r36-3：用惯日历的人第一眼找整月 */}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></svg><span>月历</span></a>}
            </p>}
            {tagWhy && !awaitingEvent && <p className="leaf-xiang leaf-gz-say" role="note">{tidy(`${laoSay(f.ji, f.lunarLabel, day, cutBad).map((x) => `${x}。`).join('')}${cutBad && /月忌/.test(laoSay(f.ji, f.lunarLabel, day).join('')) ? '理发另说：这天不宜，不急的改天。' : ''}${tagSay(f.huangHei, f.jianchu)}`)}<button type="button" className="dj-inline" onClick={() => setTagWhy(false)}>收起</button></p>}
            {gzWhy && <p className="leaf-xiang leaf-gz-say" role="note">
              {tidy(`「${f.yearGanzhi}年 ${f.monthGanzhi}月 ${f.ganzhi}日」是老历法给年、月、日起的名字，叫干支，六十个一轮；年从立春起换，月从立春、惊蛰这类节气起换，不按农历初一。黄历的宜忌、冲煞都由它推出来，不认识也不影响看结论。`)}<i className="gap" />{tidy(`${f.huangHei === '黄道' || f.huangHei === '黑道' ? '黄道日、黑道日：老说法里每天有一位神当值，吉神当值叫黄道日，凶神当值叫黑道日。' : ''}`)}{/道$/.test(f.huangHei) && <i className="gap" />}{tidy(`「${f.jianchu}日」：「建、除、满、平」这样的十二个字，每天轮一个，后面写的是这天大致怎么办。`)}
              <button type="button" className="dj-inline" onClick={() => setGzWhy(false)}>收起</button>
            </p>}
            {(() => {
              if (awaitingEvent) {
                return awaitingEvent === 'pending' ? (
                  <p key="waiting" className="alm-state leaf-event-wait" role="status">{tidy(["正在查询", eventLabel(event), "的当日结果…"])}</p>
                ) : (
                  <p className="alm-state is-error" role="alert">暂时查不到{eventLabel(event)}的当日结果。下面仅列通用宜忌。<button type="button" onClick={awaitingEvent}>重试</button></p>
                );
              }
              // fix15 T9（k18）：填了「我家」的，按我家的结果（会员的另算、常看同一份等级）没到之前，不先摆通用的总评，几秒后再变
              if (counting) return <p className="leaf-sum is-mid">{tidy(isOffline() ? ['网络断了，连上网再按', setWho(jia), '排这一天。'] : ["正在按", setWho(jia), "排这一天…"]) /* 第九轮 D6（x2-B5） */}{!isOffline() && WAIT2}</p>;
              // fix16 B1-22：选了某件事时，「不论办什么事」那一句用今日页同一份等级（不拿这页按为谁办算的结论替换），同一天各页同一句
              const tg = jt && yiTier?.all ? { ...f.tiers, ...Object.fromEntries([...f.yi, ...TIER_LABELS].flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = yiTier.all!(l)?.tier; return id && t ? [[id, t]] : []; })) } : tiers && { ...tiers };
              // 刚剪过、刚做完手术的，总评、首句都不提理发洗头（N14-7、r10-A）
              if (tg && event === 'all') for (const [l, id] of [['理发', 'titou'], ['洗头沐浴', 'muyu'], ['考试', 'kaoshi']] as const) if (l === '考试' ? home?.days.some((x) => x.event === 'kaoshi' && x.date !== date) /* 考试另有日子，不说今天「考试照常去」（N01-7） */ : home?.done?.(l, date)) delete (tg as Record<string, unknown>)[id];
              if (tg && event === 'all' && home?.minor?.(date)) for (const e of EVENT_LIST) if (GROWN_UP.test(e.label)) delete (tg as Record<string, unknown>)[e.id]; // 不满十八的，「为什么」也不拿签约、订婚举例
              const ng = jt && yiTier?.all ? SMALL_IDS.filter((id) => !!yiTier.all!(EVENT_LIST.find((e) => e.id === id)!.label)?.none) : night;
              const s0 = leafSummary(f.huangHei, f.yi, f.ji, day, tg, [...(mine ? mineLess(f, mine, jia, !!(f.festival || festLead([f.festival, f.jieqi], [])), jt && yiTier?.all ? (x) => /吉/.test(yiTier.all!(x)?.tier ?? '') : fineYi) : []), ...(chigou ? f.yi.filter((x) => XI_SHI.has(x)) : []) /* 第八轮二 share#5：赤狗日总评不举喜事 */, ...(event === 'all' ? [...preg, ...tsOff, ...f.yi.filter((x) => !homeYi(home, date, [showLabel(x)]).length)] : ZANG_LEAF.has(event) ? f.yi.filter((x) => XI_SHI.has(x) || /理发|剃|宴客|满月|百日|成人/.test(x)) /* 戴孝的页上不叫人理发、摆酒（盲审二 s10m-5） */ : [])], { night: ng, smallWhy: f.smallWhy /* 第八轮三 today#6 */, jieTail: ng.length && f.jieqi ? jieDayTail(jiaojieOf(date), date) : '', okTail: f.jieqi && overseas() && !chosenZone() && /^当地/.test(jiaojieOf(date)) ? '（按当地钟点，交节以后的时辰能用）' /* 第九轮回归 k22-R5：北京同一天是「白天没有能用的时辰」，说为什么照常 */ : '', me: meHit /* 第九轮 D8（F22 C）：选日子「不论办什么事」那一句和今日页总评同一句（冲到主事的人那天都先说冲他） */, own: zhuFor(jia) ? smallOwn(f.tiers, tg, jia.single ? jiaNames(jia)[0] : leadOfJia(jia) ?? jiaNames(jia)[0] /* 第九轮 D2：多人点名以谁为主的那一位，不说「家里人」 */) : undefined /* 第八轮二 today#6（x2 阿凯）：按我家才不宜的小事说是按谁的出生年 */ });
              // 回归 rg2 N2：考试页第一句已说「照常去考」，通用那句不再列「考试这天不宜」（另拷一份，不改共用的结果）
              // 第十一轮 r18-6：初四到初八节俗已说「照习俗开门的照常开」，总评不再叫开业另挑
              const s = event === 'kaoshi' && !jGood ? { ...s0, text: noKao(s0.text) } : /^正月初[四五六七八]$/.test(f.lunarLabel) ? { ...s0, text: s0.text.replace('结婚、开业这类', '结婚这类') } : s0;
              // 选了事：总评先针对这件事说，通用的一句退到后面（第三轮 A-13：本月最好的一天却写「不算吉日」）
              if (jt) {
                const tier = jt;
                const tierLabel = <b className="leaf-tier alm-nw">{tidy(tierWord(tier, event))}</b>; // U-15：等级字在第一句里上色，整词不拆
                const ev = evName ?? (evSay || eventLabel(event));
                const good = jGood;
                // 第二次回归 F-54：只填过世的人的安葬不叫「你家」；没按人算（没填我家）的不说「和你家」
                const by = `按这件事${member && jd?.zonghe?.xz ? `和${jiaWord ?? '我家'}` : ''}单独看`;
                // 不宜时把头一条原因放在结论后面（第四轮 A-16：原因在很下面）
                const why = !good && jd?.zonghe ? ((t: string) => softMonth(t))((evName ? noInlaw : String)(say(downWhy(jd.zonghe, { single: jia.single, owners: owners ?? xzOwners(zhu, jia.single), ji: jd.ji })))) /* 第十轮复测 p12-4、p12-8：不说「节气月三月」「妨夫月」，带一句老讲究 */ : ''; // 第八轮 T3.1：撕页这句也过 say（「几部书合看本是「平」，因此降了一等」「几条叠在一起」）
                // 通用说法不好（黑道日、危日、不算吉日）而这件事可以办：说清以哪个为准（第四轮 A-03）
                const clash = good && (!s.good || f.huangHei === '黑道' || ['危', '破', '闭'].includes(f.jianchu));
                const go = (!good || (jt === '平' && (shut || ELSE_FOLD.has(event)))) && !!goGo(event, '', goName); // D-0039：照常去的，不再接「小事也都不宜」这类通用说法（r32-10）
                const showGeneral = !go && event !== 'qiuyi' /* 看病的人不看「受死」这类字眼（r10-1） */ && !(foldYiji && ZANG_LEAF.has(event));
                const jl = jielingOf(event, jd, f) || (good ? '' : qingNear(event, date));
                if (kidFirst) return <p className="leaf-sum is-mid"><b className="leaf-jieling">{tidy('先填宝宝的生日，才知道从哪天起能办。')}</b><small>{tidy(`这天「${ev}」是「${tier}」，没按宝宝生日算。`)}</small></p>;
                if (rest) return <p className="leaf-sum is-mid"><b className="leaf-jieling">{tidy('先养着，问过医院再说。')}</b><small>{tidyUser(`${rest}；按黄历，这天「${ev}」是「${tier}」，养好再挑。`)}</small></p>;
                const gen = showGeneral && (!good && s.text.startsWith('总的来说：吉利的一天，')
                    ? <>{tidyUser(`别的事：${s.text.slice('总的来说：吉利的一天，'.length)}`)}</>
                    : good && meLead.test(s.text)
                    /* 补做2（k19-B5）：这件事可以办、冲主事的人那句是按家里人说的——不再冠「通用说法」「没有特别宜××办的事」，和上面的「上吉」打架 */
                    ? <>{tidyUser(`别的事：${s.text.replace(meLead, '$1冲$2，别的大事另挑日子；')}`)}</>
                    : <>{tidyUser(`${clash && !jl ? `通用说法（不论办什么事，「${ev}」看上面那句）：` /* 补做2（v9-T3）：先说是不论办什么事的，免费用户不当成第二个结论 */ : '通用说法：'}${(ZANG_LEAF.has(event) ? noShousi : (t: string) => noZang(noShousi(t)))(s.text).replace(good ? /，别的大事(另挑日子|看宜忌)/ : '', '') /* 没按各件事的等级算，和今日页「宜签约」打架（盲审 s18） */.replace(/^总的来说：/, '').replace(hol && /放假/.test(hol) ? /上班、(?=平常出门)/ : /$^/, '') /* 劳动节那天不说上班（盲审六 x26m-6） */.replace(ev === '领证' ? /；大事小事都另挑日子.*$/ : /$^/, '。') /* 去登记的，不扯理发、看病（盲审五 w52f-12） */.replace(/，不过[^；。]*这天还能办/, BIG_IDS.includes(event as EventId) ? '$&' : '')}`) /* 第八轮第二轮 z8：选了理发这类事，通用说法不扯「签约这天还能办」；走查 2026-12-20：句尾不剩两字 */}</>);
                // 好日子：先说行不行，紧跟着「就定这天」，通用那句放钮的下面（12i-P2：说明把钮挤出屏）
                const under = good && !jl && !!gen && !!wayOut;
                if (under) nextPut = true;
                return (<>
                  <p className={`leaf-sum ${jt === '平' ? 'is-flat' : good ? 'is-yi' : jl || goGo(event, '', goName) ? '' : 'is-ji'}`}>{/* fix14 K12 补（k23）：节令、做七当天第一句照常办，不配红色凶 */}
                    {/* 第五轮 F-02、D-0022 第 8 点：清明、冬至、初一十五按节令办的，第一句就是「按节令办，不必另择」，等级照存、不说「另挑日子」 */}
                    {jl ? (
                      // 第六轮回归 H-46：只说一次——fix14 K12（x9 冬至、头七）：放在撕页第一句（会员也是），下面详情不再说
                      <><b className="leaf-jieling">{tidy(`${event === 'kaiye' ? '老店年后开门，' : `这天是${jl}，`}${folkGo(event, jl)}${goHour ?? ''}。`)}</b><small>{tidyUser(`${folkElse(event, tier ?? '')}。${why ? `${sayPage(why)}。` : ''}`)}</small></>
                    ) : go ? (
                      // D-0037 Q7 B、D-0039：考试、看病、已买票的出行，第一句只说照常去（会员接钟点），等级第二行灰字
                      <><b className="leaf-jieling">{tidy(`${noFlat(goGo(event, tier, goName), bigAvoid(date))}${goHour ?? (freeNone && event === 'chuxing' && tier === '平' ? (road === undefined ? '' : `，${roadHour(road)}`) /* N18-K、32j-1 */ : '')}。`)}</b>{((t) => t && !shut && (ELSE_FOLD.has(event) ? <ElseFold say={t} event={event as EventId} /> : <small>{tidy(t)}</small>))([goWhy, elseSay(tier, event, goName), !jd && !NIANG.test(goName ?? '') && freeWhy].flatMap((x) => (x ? [`${x}。`] : [])).join(''))}</>
                    ) : (
                      <>对「{ev}」<Nw>来说：</Nw>{tierLabel}{tailUser(([/* 走查 2026-12-20：句尾不剩「好。」两个字 */ '，', event === 'rulian' && !good ? '等不得的照办，挑好时辰就行' /* 上面刚说不用等日子（盲审四 v09m-5） */ : evName === '领证' && !good ? '这是老书按办婚礼看的' /* 上面说图好记照常去，这里不说「很不宜，另挑日子」（盲审三 t04f-6） */ : jd ? verdictOf(evName === '领证' ? { ...jd, few: undefined } /* 去窗口登记，不看接亲钟点合不合（盲审六 x34m-4） */ : jd, evName ? undefined : event, road) /* 领证去登记处，不说接亲的钟点 */ : freeNone && tier === '平' ? noHourSay(evName ? '' : event, road) : goodSay(tier, evName ? '' : freeOnly ?? '', event), good && pickAt ? `，挑 ${pickAt}` : '', !good && !jd && freeWhy ? `。${freeWhy}` : '', why ? `。${sayPage(why)}` /* 第九轮 K1：称呼同页；2026-12-21：理由另成一句，不用「——」接 */ : '', good && member && famOther.length && !FOR_WHO.has(event) /* fix15 T19（n1）：考试、理发这类只看去办的人，不提冲到家里谁（冲煞一栏照列） */ ? `；${chongSayEv(famOther, f.chong, day, famOther.map((h) => h.name), event, zhuFor(jia)?.who)}` : '', '。'] as string[]).join(''))}</>
                    )}
                    {good && !jl && !go && !jd && freeWhy && <small>{tidyUser(`${freeWhy}。`)}</small> /* 可以办的，大字只说行不行、几点（12i-P2） */}
                    {slow && <small>{tidy(`${slow}。`)}</small>}
                    <small>
                      {/* fix16 B3-11（x4）：免费版也说逢归忌、往亡降了一等，出行说回程另挑（和免费预告同一句） */}
                      {!jd && !go && !freeWhy && !!freeWg?.length && `${/凶/.test(tier) ? wgFreeLine(freeWg, event).replace('，所以差一些', '，也是原因之一') /* 第九轮二遍回归 N-E：已说「凶，不宜」的不再说「差一些」，轻重一致 */ : wgFreeLine(freeWg, event)}。`}
                      {/* D-0025 第 22 点：三娘煞那句免费版也显示（同归忌、往亡） */}
                      {!jd && sanniangSay(f.lunarLabel, event)}
                      {!jd && event === 'all' && '各书怎么说、哪个时辰好，会员可看。' /* 选日子页下面「这一天的依据」已说 */}
                      {/* 2026-12-17 第七批：只说一次——通用说法照列，和这件事的等级不同时补半句；不再「以上面的…为准」「下表只列…」「没有单列」绕三遍 */}
                      {!under && gen}
                      {/* 第四轮 A-16：宜栏里有这件事却不宜，要说以上面为准 */}
                      {!good && !go && yiList.includes(ev) ? `下面通用的宜栏里列了「${ev}」，但${by}不宜，照这一句。` : ''}
                      {/* 第五轮 A-35：装修的好日子，忌栏里的「彩画装饰」「泥壁粉刷」是单做那一道工序的另一件事 */}
                      {good && event === 'zhuangxiu' && f.ji.some((x) => x === '彩画装饰' || x === '泥壁粉刷') ? `忌栏里的${f.ji.filter((x) => x === '彩画装饰' || x === '泥壁粉刷').map((x) => `「${x}」`).join('')}是单做那一道工序的另一件事，不改室内装修的结论。` : ''}
                    </small>
                  </p>
                  {under && <>{wayOut}<p className="leaf-wayout leaf-gen">{gen}</p></>}
                </>);
              }
              // 第十一轮 r01-9、r39-1：今日页先说能做的小事，否定只说一次；整句收进「为什么」
              // home：忌日、定好的日子、月子先说（homeSay.ts，和提醒、小组件同一句）；这时点开看的是「今天日子怎样」，不叫「为什么」
              // 那句由 LeadSay 挑好（D-0044）；过年四天那句就是节俗，不再另说
              // 定在凶日的理发这类小事：一句说清冲不冲、去不去，不写「照约的点去」又列在忌里（盲审 s01）
              const lead = said && dueBad ? `${meHit ? `${day}冲${meHit}的出生年` : badDue!.replace('这天', `${day}${little!.name}`)}，想避开就改天；已经约好的照去。` : said ? noJob(home, leadLine(brief && underDate && said.rest ? { ...said, say: said.rest } : underDate && day === '今天' ? { ...said, say: said.say.replace(/^今天有件你记下的事，/, '') } /* 顶上那行刚说过（10i-2） */ : said, f, yiList.filter((x) => !tsOff.includes(x)), tg, day, { night: ng, home: home && day === '这天' ? { ...home, born: homeNow(nowClock().day).born } /* 一个多月以后的生日，这时才算好 */ : home, fest: fest || undefined, h: date === nowClock().day ? nowClock().h : undefined, gone: yiTier?.gone, cut: yiTier?.cut, told: tags.some((t) => /^逢|破日/.test(t.text)) })) : '';
              if (talks && !said && !Ls.error) return <p className="leaf-sum is-mid is-wait" role="status">{tidy(`正在看${day}怎么样…`)}{WAIT2}</p>;
              const hair = !!brief && day === '今天' && lead.endsWith('理发改天。'), ask = day === '今天' && /吗？$/.test(lead) ? home?.days.find((x) => x.date === date && !x.sang) : undefined;
              const mineSay = !!said && (!!said.own || !!home?.yue?.(date) || nian), own = mineSay /* 头一句说的是自己定的事才写「今天日子怎样」，别的都叫「为什么」（001-1） */, asked = sumWhy ? whyAsk(f.lunarLabel, f.jieqi, /明日(.+?)）/.exec(f.ji.join('|'))?.[1], f.jianchu, { y: f.yearGanzhi, m: f.monthGanzhi }) : undefined;
              const nc = event === 'jiaqu' && needCouple; // 没选新人生肖：头一句说要选，通用说法降成小字
              // 「不算吉日，但宜……」不用绿色（第四轮 H-28：颜色像在说好）
              return (
                <p className={`leaf-sum ${lead || nc /* 还没定论，不用好坏的颜色 */ || PLAIN_DAY.test(s.text) ? 'is-mid' : s.good ? 'is-yi' : 'is-ji'}`}>
                  {/* D-0022 第 35 点（H-01）：节日当天先说节俗，再说宜忌 */}
                  {/* 回归 rg2 ios17-15：婚嫁没选生肖时撕页第一句先说婚嫁（会员、免费同；原来只在会员详情里，还因 ev 为空不出） */}
                  {/* 第十轮复测 p35-N1、p06-N3：免费版没有这天的等级时，也先回答「照常去考」 */}{goGo(event, '', goName) && <b className="leaf-jieling">{tidyWords(`${goGo(event, '', goName)}。`)}</b>}
                  {nc && <><b className="leaf-jieling">{tidyWords('选上两位新人的生肖，才知道这天好不好；只知道一方也行。')}</b><button type="button" className="dj-inline" onClick={nc}>{withGo('去选生肖')}</button></>}
                  {event === 'all' && fest && !(lead && (nian || due || said?.own)) && <b className="leaf-jieling">{tidyWords(fest)}</b>}
                  {event === 'all' && chigou && <b className="leaf-jieling">{tidyWords('正月初三俗称「赤狗日」：台湾、闽南习俗不访客、不办喜事。')}</b>}
                  {/* 第六轮 H-09：节日先说了节俗，后半句不再接「宜认亲结拜、学手艺等」冷门事 */}
                  {/* 第七轮 J4：后半句「理发、考试这天不宜」留着 */}
                  {/* fix16 A28：宜少忌多的节日（2027 春节）同样不接「只宜认亲结拜、学手艺」 */}
                  {lead && ((why) => (hair ? <HairNext lead={lead.slice(0, -1)} from={date}>{why}</HairNext> : ask ? <>{tidyWords(lead)}<button type="button" className="dj-inline" onClick={() => window.dispatchEvent(new CustomEvent('huangli:fin', { detail: `${ask.name}|${date}` }))}>{finWord(ask.name)}</button><span className="sp"> </span>{why}</> : <LeadText text={lead}>{why}</LeadText>))(<>{(due || said?.own) && fest && !nian && <>{tidyWords(fest)}<span className="sp"> </span></> /* 自己定的理发、付款也排在腊八、尾牙前面（N30f-4、N03f-4）；链接放最后，不夹在两句中间（r17i-9） */}<button type="button" className="dj-inline" aria-expanded={sumWhy} onClick={(e) => { if (!sumWhy) Object.assign(e.currentTarget.style, { minWidth: `${e.currentTarget.offsetWidth}px`, textAlign: 'left' }) /* 「收起」字少，不占原来那么宽就会跳到上一行去，手指底下没了钮 */; setSumWhy(!sumWhy); if (brief) try { history.replaceState({ ...(history.state ?? {}), why: sumWhy ? undefined : date }, ''); } catch { /* 频率超限：这次不记 */ } }}>{sumWhy ? '收起' : <>{own ? `${day}日子怎样` : '为什么'}<span className="go" aria-hidden="true"> ›</span></>}</button></>)}
                  {((b) => b && tg?.[b[1]] && <small>{tidy(`${b[2]}这天是「${tierWord(tg[b[1]]!, b[1])}」${/凶/.test(tg[b[1]]!) ? '，还能改的，换一天更好。' : '。'}`)}{/凶/.test(tg[b[1]]!) && <a className="dj-inline" href={`#/pick?e=${b[1]}&m=${date.slice(0, 7)}`}>{withGo('去挑')}</a>}</small> /* 自己记的签约、搬家也给结论（盲审四 v26m-M2） */)(brief && lead ? jotBig(due) : undefined)}
                  {lead && !(due || nian) /* 填了生日的一样有理由（N36-4）；有宝宝、自己记了小事的也说这一份，不另说「日子不太吉利」和下面的「宜」打架（盲审 s02） */ && sumWhy && (hairIt && hairR.loading ? <small role="status">{tidy('正在翻书…')}</small> /* 理发那句等齐了一起出，不一秒后换字（盲审五 w46m-L7） */ : <>{((q, w) => (asked && meHit && /冲/.test(lead) /* 问的是为什么冲他，先答这个，交节、月忌放后面（盲审七 y31m-4） */ ? <>{w}{q}</> : <>{q}{w}</>))(asked && [asked.q.replace(/今天/g, day) /* 看的是明天，不写「今天逢月忌」（N10g-1） */, `${asked.a}。`, asked.more && `${asked.more}。`].map((s, i) => s && <small key={i} style={i === 1 ? undefined : PARA}>{i ? <Books t={s} /> : <b>{tidy(s)}</b>}</small>), <small style={asked && !(meHit && /冲/.test(lead)) ? PARA : undefined}><Books t={noJob(home, whyDay(f, day, tg, { lead, q: asked?.q, me: meHit, hair: hairR.data ? noShousi(hairR.data) : undefined, ask: ((e) => { const n = e && tg?.[e] ? saidOf(e) || showLabel(EVENT_LIST.find((x) => x.id === e)!.label) : '', s = n ? eventState(e!, ymd(new Date())) : undefined; return s && !s.next && !s.rest /* 定了的、办过的不再说今天行不行（N19g-3） */ && !isSecret(n, e) ? { name: n, tier: tg![e!]! } : undefined; })(brief ? lastEvent() : undefined), ...((x) => (shopDay(home, date) || !said?.tip ? {} : x.t === said.tip.t ? { tip: x } : { small: said.tip.t.replace('适合', '') }))(homeTip(home, date, f.jianchu, dayTip(f))), off: !(dueBad && little!.event === 'titou') && (lead.includes('理发改天') || cutBad) }))} /></small>)}{asked && <small style={PARA}><button type="button" className="dj-inline" onClick={() => { location.hash = `#/tuisuan/riqi?d=${date}`; }}>{withGo('几本老书各自怎么说这天')}</button></small> /* 看完答案想看原书的（N36h-6） */}</>)}
                  {(!lead || (sumWhy && (due || nian))) /* 四格打头的，上面那段已经把这天说全了 */ && ((t) => (lead ? <small>{due && tidy(`${isMemo(due) || isJot(due) ? '' : badDue ? `${badDue}。` : '定好的照办，不用改。'}${dueHit.length && !tomb ? `${dueHit.map((h) => h.name).join('、')}属${f.chong}，${day}冲到，当天稳着来就好。` : ''}`)}{t}</small> : nc ? <small>不论办什么事：{t}</small> : t))(tidy(keepCareReminder(((x: string) => (due ? x.replace('大事最好另挑日子', '别的大事最好另挑日子') : lead ? x.replace(/大事小事都另挑日子（[^）]*）/, '大事另挑日子') /* 上面刚说哪件小事顺；凶神名看下面「吉神、凶神」（N10g-2） */ : x))(noJob(home, festNoTravelDup(event === 'all' ? fest : '', event === 'all' && fest && s.good && s.text.startsWith('总的来说：吉利的一天') ? s.text.replace(/，宜[^；。]*/, '') : event === 'all' && fest ? s.text.replace(/，只宜[^；。]*/, '') : s.text).replace(/^总的来说：/, '') /* 2026-12-17：这一段本身就是总评，开头不再挂「总的来说：」 */)))))}
                  {/* 选了事但没有逐日结论（免费）：说清下面是通用宜忌（第四轮 A-16） */}
                  {/* 第五轮 H-24：通用宜忌里有这件事的，直接说这天宜还是忌 */}
                  {event !== 'all' && <small>{tidy([yiList.includes(eventLabel(event)) ? `通用的宜忌里${plainOnly}，${day}宜${eventLabel(event)}。` : f.ji.includes(eventLabel(event)) ? `通用的宜忌里${plainOnly}，${day}忌${eventLabel(event)}。` : '', nc ? '宜忌栏没列的事不等于不宜。' /* 上面已说「不论办什么事」 */ : "下面是这一天通用的宜忌，没列的事不等于不宜。"])}</small>}
                </p>
              );
            })()}
            {!nextPut && wayOut}
            {!brief && event !== 'all' && !(judged && noHourDay(judged) && judged.cautions.some((c) => /能用.*才交/.test(c))) /* 下面结论里已写完整的，不说第二遍 */ && jjLines}
            {brief && tomb && dueHit.length > 0 && <p className="leaf-chong-top">{tidyUser(`${day}冲属${f.chong}的${dueHit.map((h) => h.name).join('、')}，${dueHit.every((h) => h.name === '你') ? '不用赶，稳着来' : (due!.event === 'gaizang' && minorWay('gaizang')) || '当天留意就行'}。`)}</p>}
            {brief && !(due && !isJot(due) && dueHit.length) && !(fam.length > 1 && day === '今天' && nowClock().h >= 17 && dueOn(homeNow(date), new Date(Date.parse(`${date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10))) /* 明天有定好的事，前一晚不拿「冲」吓人（r08-N3）；只冲一位的，中午那句「今天冲你，平常过日子没影响」晚上也在（r24j-5） */ && <ChongTop dup={(dueBad && !!meHit) || /今天冲你/.test(said?.say ?? '') || (fam.length === 1 && (said?.say ?? '').includes(`今天冲${fam[0].name}`)) /* r15-N9 */} f={f} day={day} fam={fam} me={tiers ? meHit : undefined} onJia={onJia} onAsk={onAsk} askDay={askDay} />}
            {after}
          </>
        )}
        {/* U-15：「理发剃头 上吉」小章和紧挨着的第一句说同一件事，去掉；等级颜色改在第一句里的等级字上 */}
      </div>
      {f ? (
        <>
          {/* U-15（w9）：冲到新郎、宅主这些主事人的那一句紧跟结论，不压到宜忌整栏下面 */}
          {sideOn && (() => {
            const [host, rest] = [sideHost, sideRest];
            return (
              <>
                {host.length > 0 && !(hostCap === 'note' && /凶/.test(jt ?? '')) /* 上面刚说另挑日子，又冲你；这里不再说「留意即可」（盲审二 s03m-9） */ && <p className="leaf-mine is-warn">{tidy(`${day}冲${host[0].name}（属${f.chong}）：${event === 'anchuang' || event === 'anzao' ? `${eventLabel(event)}照老规矩看女主人（${host[0].name}）的出生年` : `这件事按${host[0].name}的出生年看`}，${hostCap === 'veto' ? (/大凶/.test(jt ?? '') ? `冲到${host[0].name}，单这一条就不宜` /* 第九轮 DB（修6 留：v8-B2 同一问题）：已是大凶的不说「最多只算凶」 */ : `冲到${host[0].name}最多只算凶`) : hostCap === 'minor' ? `冲到${host[0].name}，这天差一些` : '当天留意即可'}。` /* 第八轮 X5-2（x16）：破土动工这类看房子的事冲人只降一等，不说「最多只算凶」 */)}</p>/* fix16 B1-20：安床不是「为王太太办的事」 */}
                {/* fix15 T20：和今日页、结论那一句同一说法（正冲照写，不主事只作提醒） */}
                {rest.length > 0 && <p className="leaf-mine is-warn">{tidy(`${chongSayEv(rest, f.chong, day, rest.map((h) => h.name), chongEv ?? event /* 第十轮回归 g2：满月前的日子按通用看，冲到爸妈仍按满月酒说要到场 */, zhuFor(jia)?.who)}${foldYiji ? '（丧事按过世的人看）' : ''}。`)}</p>/* 第八轮 T3.2：不接「不影响等级」 */}
              </>
            );
          })()}
          {partners.length > 0 && <p className="leaf-mine is-warn">{tidy(partnerSay(partners, f.chong, day))}</p>}
          {(() => {
            // 第十轮 p03-9：宜忌里的词和「其余 N 件」一样能点（选某件事时这栏是通用的，不再引去别的事）
            const yjHref = event === 'all' ? (x: string) => (LABEL_TO_ID.has(x) ? `#/pick?e=${LABEL_TO_ID.get(x)}&m=${date.slice(0, 7)}&d=${date}` : undefined) : undefined;
            // 腊月廿三、廿四就是祭灶的日子，不收
            // 上坟只在清明、自家忌日前后先列（D-0042 第三条，r03-1）
            const yj = (
              <div className={`leaf-yiji${hold ? ' is-first' : ''}`} tabIndex={brief ? -1 : undefined}>
                {event === 'pochou' && <p className="leaf-xiang">{tidy(["「破土动工」指建房打地基。墓地开挖属于", <Nw key="z">「斩草破土（葬）」</Nw>, "，两件事的宜忌分开看。"])}</p>}
                {/* 诸事不宜时宜栏不只画一道「—」（第二轮试用 n4、u1、u4：像没加载完） */}
                {/* 2026-12-16：填了我家、按你家的等级还没取到时宜栏先不列，免得通用宜事先出来又被拿掉 */}
                {/* 第九轮 D6（z13-B2、k23-B4、x2-B5）：按你家的等级没到之前不空着，先列通用的宜，说一句正在排（断网说连上网再排） */}
                <YiJi kind="yi" sangOpen={ZANG_LEAF.has(event)} lead={zhu && yiTier?.ready === false ? (isOffline() ? `网络断了，先列通用的；连上网再按${setWho(jia)}排：` : '先列通用的：' /* 「正在按你排」上面那句说了 */) : allBad && event === 'all' && !set ? (yiShow.length === 1 ? '这件可以办：' : '这几件可以办：') /* 「大事都不宜」旁边忌栏、上面那行标签都写着；这里收成一行，宜的头一件才不掉到首屏外（g29：1/4、1/9、1/12、1/21） */ : brief && event === 'all' && coldOnly(yiShow) ? '黄历列了这些：' /* 原来两行，同上；和「宜」字块并排，七个字以内才不折（D-0047 第 71 条） */ : undefined} items={zhu && yiTier?.ready === false ? yiOrder(f.yi.filter(shownItem), brief || event === 'all') : topFirst(yiOrder(yiShow.filter((x) => !(HAPPY.has(event) && isSang(x))), brief || event === 'all' /* 选日子没选事时，和今日页同一个次序 */).sort((a, b) => (home?.mourn?.(date) ? Number(/^宴客/.test(a)) - Number(/^宴客/.test(b)) : 0))) /* 忌日前后不拿请客打头（19-H） */} quiet={quiet} none={zhu && yiTier?.ready === false ? `正在按${setWho(jia)}排…` : yiNone(f.ji, tiers, { night })} mark={mine ? mineLess(f, mine, jia, !!(f.festival || festLead([f.festival, f.jieqi], [])), fineYi).filter((x) => !jt || x !== eventLabel(event)) : []} markWord={markWord} markAll={markAll} href={yjHref} tip={(x) => (yiMine.includes(x) ? `（按${setWho(jia)}算）` : preg.includes(x) ? <>家有孕妇，先别动{x.slice(1)}<button type="button" className="dj-inline" aria-expanded={pregWhy} onClick={() => setPregWhy(!pregWhy)}>为什么</button></> : [/* 盲审五 w19m-3：宜外出经商又忌出远门，跑长途的不知听哪个 */ x === '外出经商' && (f.ji.includes('出行远行') || /凶/.test(tiers?.chuxing ?? '')) ? '这天不宜出远门，跑远路的另挑日子' : '', /* 第十轮 p03-1、p32-4、p37-7：宜坐船又忌出远门，同一处说清 */ x === '乘船出行' && (f.ji.includes('出行远行') || /凶/.test(tiers?.chuxing ?? '')) ? '过江、游船这类短途可以，出远门另挑日子' : '', x === '修厨房' && (f.ji.includes('室内装修') || /凶/.test(tiers?.zhuangxiu ?? '')) ? '只说修灶间，全屋装修另挑日子' /* 盲审七 y49m-4 */ : '', /* p20-8 */ x === '安灵（安牌位）' ? '亡者的灵位，不是家里供的神位' : '', chigou && x === yiOrder(yiList.filter(shownItem)).find((y) => XI_SHI.has(y)) /* 第八轮二 share#5（S4-1）：按我家调过的宜栏也挂在显示出来的第一件喜事后 */ ? '赤狗日闽台俗忌办喜事，这几件喜事都算' /* fix16 A17（w7）：只在第一件喜事后说一次，不每件都挂 */ : '', /* fix16 E-23：同日忌签约时，宜买房说清是两回事 */ x === '买房置产' && f.ji.includes('签约交易') ? '指置办房产田地；签合同看忌栏「签约交易」' : '', /* 第八轮二 today#7（F23 A）：和选日子修厨房同一句提醒（server/yuxiaji.ts 1.40.0） */ x === '修厨房' && f.ganzhi[0] === '丙' ? '丙日：老说法「丙不修灶」，要动到灶台的，介意的另挑一天' : ''].filter(Boolean).join('；'))} />
                {/* 忌照书上原序（D-0021 第 30 条、第四轮 H-21：第四轮按常用排后，黑道日头三项就是出行、开业、签约，吓人，改回去） */}
                <YiJi kind="ji" items={((xs) => (cutDone ? [...xs.filter((x) => x !== '理发剃头'), ...xs.filter((x) => x === '理发剃头')] : xs))([...(allBad ? [] : jiSmall), ...jiShown(f).filter((x) => shownItem(x) && LEAF_EVENT.has(x) && !(set?.event && LABEL_TO_ID.get(x) === set.event)).map((x) => (x === '嫁娶' ? '婚嫁' : x) /* 亥日彭祖那条：和别的事一样能点，后面注「（嫁娶）」 */)].filter((x) => !dueBad || LABEL_TO_ID.get(x) !== little!.event))} none={allBad ? '' : jiNote ? '看下面小字' : '无特别所忌'} quiet={(x) => quiet(x) || x === '洗头沐浴' /* 洗澡是每天的事，不当忌（L02-6） */} allBad={allBad} lead={allBad && set ? `别的大事不赶${day}。` : allBad ? `${jiLead(tiers)}${cutBad ? '，理发也改天' : ''}。` : undefined} href={yjHref} tip={(x) => (x === '婚嫁' ? '老讲究：亥日不嫁娶' : x === '安灵（安牌位）' ? '亡者的灵位，不是家里供的神位' : x === '乘船出行' && yiList.includes('出行远行') ? '不坐船的出门照宜栏' : '')} />
                {/* 忌栏下面那几句占整行，不挤在半栏里排成五行（2026-12-23） */}
                {pregWhy && preg.length > 0 && <p className="leaf-xiang leaf-preg-why">{tidy(`${preg.map((x) => pregSay(x)).filter(Boolean).join('；')}。`)}</p>}
                {event === 'all' && <RestTiers wed={!home?.sad?.(date)} f={f} tiers={tiers} skip={[...setTop, ...yiList.filter((x) => !tsOff.includes(x)), ...yiMine, ...f.ji, ...jiSmall]} kid={!!jia.kids?.length} note={[off, ((xs) => (xs.length ? `家有孕妇，这天胎神正在那儿，${xs.map(showLabel).join('、')}先不列进「宜」。` : ''))(expect ? taishenOff(f.ganzhi, yiList) : []) /* 等级没变，说清为什么挪到这里（盲审六 x60f-7） */, ((xs) => xs.length ? `${xs.map(showLabel).join('、')}已经定过日子或刚办过，这天就不列进「宜」了。` : '')(event === 'all' ? yiList.filter((x) => tsOff.includes(x) && home?.rest?.(x, date) && !home?.sad?.(date)) : [])].filter(Boolean).join('')} />}
                {below}
                {((foots) => foots.length > 0 && <p className="leaf-ji-note is-foot">{tidy(foots.join(''))}</p>)([event === 'all' && yiList.some((x) => /^宴客/.test(x)) && mournNear(home, date) && `${mournNear(home, date)}，请客没往前排。` /* 盲审七 y30m-1 */, chongOff.length > 0 && `${ex(chongOff)}，书上写着宜，${day}冲${meHit}，另挑日子。`, ...((n) => (n ? [`另有丧事 ${n} 件，这里不列。`] : []))(HAPPY.has(event) ? yiList.filter((x) => shownItem(x) && isSang(x)).length : 0) /* 第十轮复测 p09-N3：今日页「全部 9 项」、这里 6 项，说清差在哪 */, [home?.away?.(date) ? '已经在路上的照常走，不宜说的是挑这天出发' /* r07d-1 */ : jiGoSay(f, tiers, expect), hairNight && !allBad ? '理发白天没有好时辰' : noHair && !allBad && jiShown(f).filter((x) => shownItem(x) && LEAF_EVENT.has(x)).indexOf('理发剃头') + jiSmall.length >= YIJI_FIRST && '理发改天'].filter(Boolean).join('；').replace(/$/, '。').replace(/^。$/, '')].filter((x): x is string => !!x))}
                {/* 第八轮 F38（创始人选 a）：免费版（或按我家的另算还没到）填了「我家」，按你家不合适的说一句只列名；合适的已在宜栏 */}
                {!member && event === 'all' && !!zhuFor(jia) && (() => {
                  // 第九轮 D8（z1-T2，F38 a）：免费也说按你家算不太合适的（通用算吉、按你家不吉，宜栏外的几件；宜栏里拿掉的上面那句已说）
                  const less = yiOrder(TIER_LABELS.filter((l) => !f.yi.includes(l) && /吉/.test(f.tiers?.[EVENT_LIST.find((e) => e.label === l)?.id as EventId] ?? '') && !!yiTier?.(l) && !/吉/.test(yiTier(l)!.tier)));
                  return less.length ? <p className="leaf-ji-note leaf-free-more">{tidy(`按${setWho(jia)}另算，${less.map(showLabel).join('、')}${day}不太合适。`)}</p> : null;
                })()}
                {jiNote && <p className="leaf-xiang">{tidy(keepCareReminder(jiNote))}</p>}
                {xiang && <p className="leaf-xiang">{tidy(xiang)}</p>}
              </div>
            );
            if (foldYiji) return <details className="leaf-foot-more"><summary>{tidy("这一天通用的宜忌（不论办什么事）")}</summary>{yj}</details>;
            // 手机上选了某件事：上面已有这件事的结论和「不论办什么事」一句，整栏通用宜忌（约半屏）默认收起；电脑照旧摊开（U-15）
            if (narrow && event !== 'all' && !brief) return <details className="leaf-foot-more leaf-yiji-fold"><summary>{tidy("通用宜忌（不论办什么事）")}</summary>{yj}{mine && <MineLine dropped={yiDropped.filter(shownItem)} poor={(x) => { const t = (jt && showLabel(x) === eventLabel(event) ? jt : undefined) ?? yiTier?.(x)?.tier ?? f.tiers?.[EVENT_LIST.find((e) => e.label === x)?.id as EventId]; return !!t && !/吉/.test(t); }} flat={isFlat} fine={fineYi} fest={!!(f.festival || festLead([f.festival, f.jieqi], []))} f={f} mine={mine} who={placeName ? `「${placeName}」` : setWho(jia)} detail={`${zhuPlain(zhu!, jia.single || zhu!.who?.[0] === zhu!.who?.[1])}${!placeName && zhu!.shan && newHomeOf(jia) ? `；房子按现住的算，搬家、动土这些按「${newHomeOf(jia)!.name}」算` : ''}`} hit={hit.filter((h) => !saidOther.includes(h.name) && !(jt && leadOf(h.name)) && !(FOR_WHO.has(event) && minorOf(jia, [h]).length) /* fix15 T19 */ && !(jt && zhu?.who?.includes(h.name) && !!jd?.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲(事主|女主人)本命/.test(n))) /* 第八轮第二轮 pick#7：这件事冲他只提醒（安床冲夫妻一方），详情已说「当天留意即可」，这里不再说「最要避开」 */)} day={day} lead={!COUPLE_EVENTS.has(event) && zhu?.who?.[0] !== zhu?.who?.[1] ? zhu?.who?.[0] : undefined /* fix16 A04：这件事按以谁为主的那一位算，另一位冲到只提醒（server/xiangzhu.ts） */} skip={jt ? eventLabel(event) : undefined} noChong={brief} whys={mineWhys(mine, event).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi))) /* 第八轮 R14、X2-7 */} whyOf={mine.xzWhyBy && ((ls: string[]) => mineWhysFor(mine, ls).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi)))) /* 第八轮 R14：按「不太合适」的那几件事各自的原因说 */} shop={!!placeName && !!jia.places?.find((p) => p.name === placeName)?.shop} house={placeName ? `「${placeName}」` : jia.single ? '我家' : setWho(jia)} /> /* 复审 g2-39：手机上通用宜忌收起时，讲宜栏按你家的那段跟着收进去，不挂在折叠行外 */}</details>;
            return yj;
          })()}
          {/* 第五轮 A-31、A-32：今日页的宜忌是通用的，婚嫁上吉、考试最好的那天这里可能没列，说一句 */}
          {/* 宜忌保持通用，转给亲戚看到的一样；按你家多出、少了的另起一行（第三轮 H-04②，D-0020） */}
          {/* 第四轮 B-02：一个人没起名时说「按你」，不说「按『我们家』」 */}
          {!mine && tail.length > 0 && <p className="leaf-general">{tidy(tail)}</p>}
          {!(narrow && event !== 'all' && !brief && !foldYiji) && mine && <MineLine bare={yiBare} tail={tail} dropped={yiDropped.filter(shownItem)} poor={(x) => { const t = (jt && showLabel(x) === eventLabel(event) ? jt : undefined) ?? yiTier?.(x)?.tier ?? f.tiers?.[EVENT_LIST.find((e) => e.label === x)?.id as EventId]; return !!t && !/吉/.test(t); }} flat={isFlat} fine={fineYi} fest={!!(f.festival || festLead([f.festival, f.jieqi], []))} f={f} mine={mine} who={placeName ? `「${placeName}」` : setWho(jia)} detail={`${zhuPlain(zhu!, jia.single || zhu!.who?.[0] === zhu!.who?.[1])}${!placeName && zhu!.shan && newHomeOf(jia) ? `；房子按现住的算，搬家、动土这些按「${newHomeOf(jia)!.name}」算` : ''}`} hit={hit.filter((h) => !saidOther.includes(h.name) && !(jt && leadOf(h.name)) && !(jt && !!h.gz && !!jd?.zonghe?.xz?.veto.some((v) => v.includes(`${h.gz}命与日柱`))) /* 补做2（x18-B4）：这件事的结论第一句已说正面相冲、最要避开，冲煞这行不再说一遍 */ && !(FOR_WHO.has(event) && minorOf(jia, [h]).length) /* fix15 T19 */ && !(jt && zhu?.who?.includes(h.name) && !!jd?.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲(事主|女主人)本命/.test(n))) /* 第八轮第二轮 pick#7：这件事冲他只提醒（安床冲夫妻一方），详情已说「当天留意即可」，这里不再说「最要避开」 */)} day={day} lead={!COUPLE_EVENTS.has(event) && zhu?.who?.[0] !== zhu?.who?.[1] ? zhu?.who?.[0] : undefined /* fix16 A04：这件事按以谁为主的那一位算，另一位冲到只提醒（server/xiangzhu.ts） */} skip={jt ? eventLabel(event) : undefined} noChong={brief} whys={mineWhys(mine, event).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi))) /* 第八轮 R14、X2-7 */} whyOf={mine.xzWhyBy && ((ls: string[]) => mineWhysFor(mine, ls).map((w) => placeWord(yearSay(plainXz(w, jia.single, false, mineOwners), date, f.yearGanzhi)))) /* 第八轮 R14：按「不太合适」的那几件事各自的原因说 */} shop={!!placeName && !!jia.places?.find((p) => p.name === placeName)?.shop} house={placeName ? `「${placeName}」` : jia.single ? '我家' : setWho(jia)} />}
          {/* 会员没有「按你家另算」那一行时（婚嫁看新人、只填了长辈），冲到家里谁也提醒一句（D-0021 第 23 点，F-35：婚期冲不冲主婚的父母；不降等） */}
          {/* 第五轮 B-04、B-13：按新房、为孩子办时那一行不点名，冲到家里谁（长辈、办酒的大人）也另提醒一句 */}
          {/* 第六轮 A-05（D-0023 第 5 点）：这件事就是为他办的（如为孩子办满月酒），冲他最多只算凶；冲到别人只提醒，不降等 */}
          {/* 免费版填了「我家」：只给一句「这天冲不冲你家」，不给理由（D-0021 第 24 点，B-33、H-13、H-16） */}
          {/* fix16 B2-08d（r6·y4）：考试、理发这类只看去办的人，和会员同一口径（fix15 T19）：冲到家里别人只在冲煞一栏列，这里不单独一行 */}
          {free && !brief && (freeSay || (event === 'all' && ppl.length > 0)) && (
            <p className={`leaf-mine${freeFam.length ? ' is-warn' : ''}`}>
              {tidyUser(freeSay)}
              {event === 'all' && <small>{tidy(["为什么、按", setWho(jia), "另算的宜忌和时辰，会员可看。"])}</small> /* 2026-12-18：选日子页上面已说「各书怎么说、哪个时辰好，会员可看」 */}
            </p>
          )}
          {/* 第五轮 B-35：没填「我家」的，在今日页也告诉他去哪里填，才会写这天冲不冲自己 */}
          {/* 今日页总评下面已有「这天冲属X的人。填生日，看冲不冲你 ›」，点了就地展开我家卡（第五轮 H-14），这一句不再重复 */}
          {event === 'all' && !judged && !brief && familyGz(jia, ymd(new Date())).length === 0 && <p className="leaf-mine"><small>{tidy(["想知道", day, "冲不冲你？在「我家」里", onJia ? <button type="button" className="leaf-mine-go" onClick={onJia}>填上生日</button> : <a href="#/pick">填上生日</a>, "，这里就会写。"])}</small></p>}
          {!brief /* 今日页在「今天的老讲究」 */ && <dl className="leaf-foot">
            {/* 第六轮 H-17：长解释默认折起，先只露一句；A-21（D-0023 第 13 点）：正冲只指天克地冲，同属相写「当天留意即可」，和上面冲不冲一行同一口径 */}
            {/* 第七轮 J5：「同属相」看不懂，说成「属相相冲，不是正冲」；和上面冲不冲一行同一句 */}
            <div><dt>冲煞</dt><dd>{tidy(`冲${f.chong}，煞${f.sha}${fam.length ? `；${familyGz(jia, ymd(new Date())).length > 1 ? '家里' : '' /* fix16 D-15：只有一个人不说「家里」 */}属${f.chong}的：${fam.map((h) => small.has(h.name) ? `${h.name}（照常带，不用管）` : leadOf(h.name) && jt ? `${leadOf(h.name)}（${h.zheng ? '正冲，' : ''}已算进上面「${eventLabel(event)}」的等级）` : `${h.name}${saidOther.includes(h.name) || sideHost.includes(h) || sideRest.includes(h) ? '' /* 2026-12-17：上面已说，不挂「（见上）」 */ : `（${h.zheng ? `${h.gz}年生，天干相克、地支相冲，正冲` : h.name === meHit ? '属相相冲，不是正冲' /* 主事的人，上面已说大事另挑、不太合适，不再说留意即可（F21、r20c-1） */ : CHONG_LIGHT}）`}`).join('、')}` : ''}`, 4)}<LeafExplanation title={<span className="alm-nw">什么意思</span>}>{() => <small>{((t) => (meHit && event !== 'all' ? t.replace(/；其他属.的影响小，照常就好/, '') /* 上面刚说他这天不合适（盲审二 s01f-4） */ : t))(explainChongSha(f.chong, f.chongGanzhi, f.sha, gzYearOf(date, f.yearGanzhi), f.ganzhi)).split(/(?=为什么：|不吉的方位)/).map((x, i) => <Fragment key={i}>{i > 0 && <br />}{tidy(x)}</Fragment>) /* 说谁、为什么、哪个方向，各起一行（盲审六 x34m-23） */}</small>}</LeafExplanation></dd></div>
            {/* 第六轮 H-35：先说白话，吓人的原句收进「什么意思」 */}
            <div><dt>彭祖百忌</dt><dd>{tidy(`${pengzuShort(f.ganzhi)}${yinFolk(f) || (event === 'saomu' && f.ganzhi[1] === '寅' ? '（这是老口诀，介意的另挑一天扫墓）' /* 盲审六 x49f-2 */ : '' /* 盲审三 t11m-12 */)}`)}<LeafExplanation title={<span className="alm-nw">原话</span>}>{() => <small>{tidy(`${f.pengzu}${pengzuZhi(f.ganzhi) ? `；${pengzuZhi(f.ganzhi)}` : ''}。${explainPengzu(f.ganzhi).split('。').slice(1).join('。')}`)}</small>}</LeafExplanation></dd></div>
          </dl>}
          {/* 九星、紫白、旺相是各书的老说法，折起来（第三轮 L-14：选日子页太长）；今日页另收在「其他老说法」 */}
          {!brief && (f.star || f.zibai || f.wangxiang) && (
            <LeafExplanation more title={<span>{tidy('金符九星、紫白九星、星宿、旺相（老说法）') /* 第二十轮 L8：右括号不单独占一行；包一层 span，summary 是 flex，不然各段成了并排的列 */}</span>}>{() => (
              <dl className="leaf-foot">
                {f.star && (() => {
                  const st0 = starPlain(f.star);
                  // 第六轮 F-46：婚嫁、宝宝等不对题的事不说「三年内升官或添田宅」（选日子各处同一条，出日课另见 ProView unBuild）
                  const st = { ...st0, text: upOff(st0.text, event) };
                  // 「金符九星」与「紫白九星」同叫九星，是两样东西（第三轮 A-04）
                  return <div><dt>金符九星</dt><dd className={st.good === true ? 'is-yi' : st.good === false ? 'is-ji' : ''}>{st.name}<small>{tidy(`${st.text}${st.text ? '。' : ''}${f.zibai ? '出自《玉匣记》金符经，和下面的「紫白九星」是两套说法。' : ''}`)}</small></dd></div>;
                })()}
                {f.zibai && <div><dt>紫白九星</dt><dd>{f.zibai}<small>{tidy(explainZibai(f.zibai))}</small></dd></div>}
                {f.xiu && <div><dt>值日星宿</dt><dd>{f.xiu}<small>{tidy('二十八宿一天轮一宿。')}</small></dd></div>}
                {f.wangxiang && <div><dt>旺相</dt><dd>{tidy(f.wangxiang)}<small>{tidy(explainWangxiang(f.wangxiang))}</small></dd></div>}
              </dl>
            )}</LeafExplanation>
          )}
        </>
      ) : (
        <><p className={error ? (netShow ? 'leaf-wait alm-state is-error' /* 打不开的提示全页一个样（盲审五 w23f-3） */ : 'leaf-wait') : 'leaf-wait is-load'} role={error && netShow ? 'alert' : undefined}>{tidy(error ? (netShow ? <>{errText(error, '黄历')}{!/超出/.test(errText(error, '')) && <button type="button" className="leaf-retry" onClick={retry}>重试</button>}</> : '连上网后自动显示。') : '正在排这一天的宜忌…')}</p>
          {near && <a className="leaf-kept" href={`#/today?d=${near}`}>{withGo(`${Number(near.slice(5, 7))}月${Number(near.slice(8))}日（周${WEEK[weekday(near)]}）的存过，还能看`)}</a>}</>
      )}
    </article>
  );
}

/** 点名「对我家不太合适」时不提的：在世的人的后事；已婚的家里不提订婚、婚嫁（第十轮复测 v5-N9：六十多岁的老两口，顶上写着订婚不合适）。 */
const offTopicOf = (jia: Jia, x: string) => LIVING_LABELS.has(x) || (!jia.single && !jia.engaged && !!zhuFor(jia)?.gz && !!zhuFor(jia)?.nv && (x === '订婚定亲' || x === '婚嫁'));
export function MineBody({ bare, tail = [], f, mine, who, detail, hit, day, skip, noChong, whys: whys0 = [], whyOf, fest, poor, fine, flat, lead, dropped = [], house, shop = false }: { /** 宜栏一件没有：不说「宜的几件已按你挑过」（盲审五 w31m-2） */ bare?: boolean; /** 牌底那句，接在「已按……挑过」后面，合成一段 */ tail?: ReactNode[]; flat: (label: string) => boolean; whyOf?: false | ((labels: string[]) => string[]); shop?: boolean; dropped?: string[]; lead?: string; poor?: (label: string) => boolean; fine?: (label: string) => boolean; f: AlmanacLeafData; mine: AlmanacLeafData; who: string; detail: string; hit: { name: string; zheng: boolean; gz?: string }[]; day: string; skip?: string; noChong?: boolean; whys?: string[]; fest?: boolean; house: string }) {
  const [jia] = useSeenJia();
  const many = familyGz(jia, ymd(new Date())).length > 1;
  const d0 = mineDiff(f, mine);
  // 第五轮 A-40：冲到家里人的日子，「另外适合」不列喜事
  // 第六轮回归新发现 1：按这件事合看不吉的（宜栏旁标了「按这件事合看：凶」），不再说「也合适」「另外适合」
  // 2026-12-18：从某件事进来（skip 有值）时不再推荐别的事（「考试面试」页说「另外适合洗头沐浴」不相干）；做寿材、合寿木是同一件事
  const isSkip = (x: string) => !!skip && showLabel(x) === showLabel(skip);
  const noKid = (x: string) => (noBabyYet(jia, f.date) && KID_LABELS.has(x)) || kidTooEarly(jia, f.date, x); // 第十轮 p05-7：没有孩子的不提满月酒、百日宴
  // fix16 B1-20（k21）：这页的事按这件事合看也不吉的，照样列进「不太适合」，搬家页、安床页同一天同一张名单（以前各自略去本页的事）
  // 第八轮 T7.7（z13）：从别的事进来（考试页）不提做寿材、修生基这类给在世的人办的后事（「寿命建破魁罡年」「灭魂」）
  // 第九轮 D5（z13-A4）：今日页（没选事）也不拿做寿材、修生基点名说「对小蔡不太合适」（21 岁的人读着刺眼）
  const offTopic = (x: string) => offTopicOf(jia, x) && !isSkip(x) && !(skip && LIVING_LABELS.has(skip));
  const less0 = d0.less.filter((x) => (!isSkip(x) || !!poor?.(x)) && !fine?.(x) && !offTopic(x) && !noKid(x));
  // 第六轮 H-30：节日聚餐、拜神照常，不说「不太合适」；H-31、A-17：理发、看病、考试这类一个人的事不按全家算
  const softFest = fest ? less0.filter((x) => FEST_SOFT.has(x)) : [];
  const personal = many ? less0.filter((x) => PERSONAL_LABELS.has(x)) : [];
  const less = yiOrder(less0.filter((x) => !softFest.includes(x) && !personal.includes(x)));
  // 2026-12-16：宜栏按你家只列吉的，通用宜里拿掉的都在这里点名（不再说「上面宜栏里标出的」，宜栏已不标）
  const clash0 = yiOrder([...new Set([...less.filter((x) => f.yi.includes(x)), ...dropped.filter((x) => !isSkip(x) && !offTopic(x) && !softFest.includes(x) && !personal.includes(x))])]).filter((x) => !shop || SHOP_LABELS.has(x));
  const lessX0 = less.filter((x) => !clash0.includes(x) && (!shop || SHOP_LABELS.has(x)));
  // 第十轮 v5-N2：只降到「平」的另说「可考虑」，和选日子同一口气
  const clash = clash0.filter((x) => !flat(x));
  const lessX = lessX0.filter((x) => !flat(x));
  const flats = [...clash0, ...lessX0].filter(flat);
  const [all, setAll] = useState(false);
  const long = clash.length > 4 || lessX.length > 4 || flats.length > 4;
  // 第五轮 H-19：农事、畜牧放在最后，点开才列（城里人看着像凑数）
  const list = (xs: string[]) => {
    // 第六轮 H-34：举例先挑常见的事，不挑「定磉立柱础」这类
    // 第二次回归 H-34：同一个次序（plain.ts yiOrder），「定磉立柱础」这类工序术语不打头
    // 第八轮二 today#8（N2）：和顶上「通用宜里的做寿材」同一个叫法（showLabel），不一处「做寿材」一处「合寿木」
    if (!all && xs.length > 4) return `${exampleOf(xs).map(showLabel).join('、')}等 ${xs.length} 项`;
    return [...xs.filter((x) => !FARM.has(x)), ...xs.filter((x) => FARM.has(x))].map(showLabel).join('、');
  };
  // 第八轮 D5（k9）：句中举例不夹「农事、畜牧：」分组名
  const plainList = (xs: string[]) => (xs.length > 4 ? /* 展开以后前一句已列全，说原因时不再列第二遍 */ `${exampleOf(xs).map(showLabel).join('、')}等 ${xs.length} 项` : xs.map(showLabel).join('、'));
  // 全面检查 2026-12-15：列举的最后一项整块不断行，段尾不只剩「亲。」两个字
  const listNw = (xs: string[]) => { const t = list(xs); const k = Math.max(t.lastIndexOf('、'), t.lastIndexOf('：')); return <>{tidyWords(t.slice(0, k + 1))}<Zw /><span className="alm-nw">{t.slice(k + 1)}</span></>; };
  // 第七轮 C3（core4，k13）＋J5（jt4）：正冲写这个人自己的生年干支（chongFamily 的 gz），口气同今日页顶上、冲煞栏——一律走 chongSay
  // 第六轮回归 rB 新发现：被冲的家里人（如正冲的外婆）在原因里没提到的，一并说
  // 第五轮 H-15：祭祀、祈福按你家不太合适时，说日常上香不受影响（台湾家里天天拜拜）
  const xiang = less.some((x) => x === '祭祀拜神' || x === '祈福还愿');
  // 第七轮 N14：坐山整年的讲究（年克、阴府等）只降动工这一类（server/xiangzhu.ts 山重；搬家、安床、安灶不在内）
  // 第八轮 D5（z9、z14、n1）：原来只取服务器给的头一条原因套到所有事上（冲人的事被说成房子朝向）；现在房子朝向的原因只配动工的事，人的原因配别的事，几条都说
  // 第八轮三 A4（finA pick#7，z5 安床）：这一行说的是上面列的那几件事；正冲「古书说最要避开」写明是这些事，不和同页安床（两个人的床只排后、当天留意）的结论打架
  // 补做2（k19-B3）：几件事同一个原因（订婚、婚嫁都因相刑），只说一次
  // 有新房的，动土、装修这些按新房算；这里的原因是照现在住的房子排的，不拿来解释它们（盲审 s05）
  const moved = (x: string) => { const n = newHomeOf(jia)?.name, id = EVENT_LIST.find((e) => e.label === x)?.id; return !!n && !!id && !who.startsWith('「') && defaultPlace(jia, id) === n; };
  const told = [...clash, ...lessX, ...flats].filter((x) => !moved(x));
  const whys = [...new Set((!whyOf ? whys0 : told.length ? whyOf(told) : []).map((w) => w.replace(/，古书说最要避开$/, '，这些事古书说最要避开')))];
  const isHouseWhy = (w: string) => /(?:今年|\d{4}年)(逢|犯|被|的年运)/.test(w); // 1.38.0 第 16 条：白话改成「今年被这一年的年份五行所克」后没认出
  const houseWhys = whys.filter(isHouseWhy);
  // 今日页冲谁上面已说过（noChong），人的原因里「相冲」那条不再说；朝向的原因照说
  const personWhys = whys.filter((w) => !isHouseWhy(w) && !(noChong && hit.length && /相冲/.test(w)));
  const why = personWhys.join('；') || houseWhys[0] || '';
  const yearWhy = houseWhys.length > 0;
  const tuck = long || yearWhy; // 说得长的（一串事、房子朝向那套）先只留一句，原因和全部几件点「为什么」再看
  const alsoHit = why ? hit.filter((h) => !why.includes(h.name)).map((h) => h.name).join('、') : '';
  const work = (x: string) => { const id = EVENT_LIST.find((e) => e.label === x)?.id; return !!id && needsHouse(id) && !['banjia', 'anchuang', 'anzao'].includes(ruleOf(id)); };
  const lessWork = yearWhy ? less.filter(work) : [];
  const lessOther = yearWhy ? less.filter((x) => !work(x)) : [];
  // 2026-12-17（今日页审查第 8 条）：按你家看和通用的一样、冲谁上面已说过的，整行不显示（不再「宜忌和上面一样」「已按……核过」）
  // 第九轮 D5（k9-B1、w4-B1、z6-T1、v14-B5）：「不太合适」的都被店铺过滤掉、宜栏里的已数过时，less 非空而句子里没有可列的，只剩「对X来说，。」——按实际要列的判断
  const any = clash.length > 0 || lessX.length > 0 || flats.length > 0;
  if (!any && !personal.length && !softFest.length && (!hit.length || noChong)) return <><span className="leaf-mine-same" hidden />{tail.length > 0 && <p className="leaf-general">{tidy(tail)}</p>}</>; // 留个空标记：页面不显示，测试据此知道已按你家算完
  // 第九轮 D5（z12-T1、z14-T2）：原因全是按人的（冲王姐、对张工小有不利），不冠「对『新房』来说」，说对人
  const whoSay = who.startsWith('「') && !yearWhy && personWhys.length ? (jia.single ? jiaNames(jia)[0] : setWho(jia)) : who;
  // 第九轮 D5（k6-T2）：按店铺、新房算时人和房子分开说：「按你属兔和「出租屋」（大门朝南）挑过」
  const dParts = (detail.startsWith(who) ? detail.slice(who.length) : detail).split('，');
  const doorP = dParts.filter((x) => x.startsWith('大门朝'));
  const byWho = who.startsWith('「') && doorP.length && dParts.length > doorP.length ? `${dParts.filter((x) => !doorP.includes(x)).join('、')}和${who}（${doorP.join('、')}）` : `${who}（${dParts.join('，')}）`;
  return (
    <div className={`leaf-mine${clash.length || hit.length ? ' is-warn' : ''}`}>
      {hit.length > 0 && !noChong && (
        <p className="leaf-mine-chong">
          {tidyUser(`${chongSay(hit, f.chong, day, minorOf(jia, hit, lead))}。`)}
        </p>
      )}
      <p>
        {/* D-0022 第 35 点（H-42）：冲到家里人时，这一行先说冲谁，再说宜什么（今日页上面已点名，这里也先说一句） */}
        {noChong && hit.length > 0 && <>{day}冲{hit.map((h) => h.name).join('、')}；</>}
        {any ? (
          <>
            对{whoSay}来说，
            {/* fix16 A05：宜栏里的那几项上面已标出、已数过，这里不再列一遍、数一遍；只列宜栏以外另外不合的 */}
            {/* 分两句各起头：原来「不太适合甲；农事、畜牧：乙；丙等 5 项只算平」，分不清谁不宜、谁算平（003-2） */}
            {clash.length + lessX.length > 0 && <>不太适合：{listNw([...clash, ...lessX])}。</>}{flats.length > 0 && <>{tidy('只算「平」：')}{listNw(flats)}。</>}
            {/* 第五轮 H-17：先说为什么（和谁的出生年、房子朝向不合） */}
            {/* 第六轮 F-10：整年朝向的讲究先说对这件事有没有影响，再说术语 */}
            {/* 第六轮回归 H-32：今日页冲不冲那一行已说正冲、最要避开的，这里不再说第三遍 */}
            {/* 第七轮 N14（y3）：朝向整年的讲究只管动工的事；不太适合里不看朝向的（开业、出行等）另说是按出生年算的，不再一句里「主要因为朝向」又「开门营业不受影响」 */}
            {why && less.length > 0 && <span hidden={tuck && !all}>{yearWhy ? <>{lessWork.length > 0 && <>{lessOther.length > 0 && `其中${plainList(lessWork)}`}主要因为{house}的朝向{yearSay('今年', f.date, f.yearGanzhi)}有讲究，只影响在这处动土、立柱、盖房这类动工的事，开门营业、搬进去住不受影响{tidy(`（${houseWhys[0].replace(/^(房子|「[^」]+」)坐的那一方（[^）]*背后）/, '').replace(YEAR_TAIL_RE, '').replace(/（([^（）]*)）/g, '，$1') /* fix16 A11：括号里不再套括号；第八轮 D5（k7、n2）：不再夹「坐乾、亥、酉、丁的年克按冬至前后分开算」 */}）。`)}</>}{lessOther.length > 0 && (personWhys.length ? <>{plainList(lessOther)}主要因为{tidy(`${personWhys.join('；')}。`, 6)}</> : <>{plainList(lessOther)}不看朝向，是按{jia.single ? jiaNames(jia)[0] /* 第八轮 D5（k6）：不说「按『出租屋』的出生年」 */ : '家里人'}的出生年另算的，{tidy('为什么在「选日子」里点这件事看。') /* 走查 2026-12-20：768 宽繁体段尾剩「看。」 */}</>)}</> : <>主要因为{alsoHit ? <>{why}；这天也<span className="alm-nw">冲{alsoHit}。</span></> : tidy(`${why}。`, 6)}</>}</span>}
            {/* 第六轮 H-32：上面宜栏已逐项标「不太合适」，这里不再说第三遍 */}
            {xiang && <>日常上香不受影响。</>}
          </>
        ) : personal.length || softFest.length ? null : (
          // fix16 B1-21：不再「按你看，宜忌和上面一样」又「这一行另算」；只有一个人的事、节日聚餐不同时，不说「一样」
          null
        )}
        {personal.length > 0 && <>{personal.map(showLabel).join('、')}是一个人的事：只对和这天不合的那一位不太合适，家里其他人照常。</>}
        {softFest.length > 0 && <>节日一家人聚餐、拜神照常。</>}
        {tuck && any ? <button type="button" className="dj-inline leaf-mine-more" onClick={() => setAll(!all)} aria-expanded={all}>{all ? '收起' : <>{why && less.length ? '为什么' : '看全部'}<span className="go" aria-hidden="true"> ›</span></>}</button> : null /* 按钮放在段尾，不夹在两句中间 */}
      </p>
      {/* 第五轮 B-45：冲到的孩子、长辈不在括号里，说清冲不冲是逐个人看的 */}
      {/* 第八轮 D6（k12、n1、z10）：一个人时 detail 也以名字开头，不说「按小美（小美属蛇）」 */}
      <small>{tidy([bare ? '' : `宜的几件已按${byWho}挑过。`, ...tail])}{/* 复审 g1-31：末尾不只剩「人人一样。」 */}</small>
    </div>
  );
}
/**
 * 今日页总评下面一句：这天冲不冲家里人（第五轮 H-04：原来在宜忌两栏下面，第一屏只见「黄道日 · 吉利」，以为对自己也好）。
 * 填了「我家」：冲到谁点名，不冲也说一句（H-11、H-29：会员、免费、冲到孩子都说；H-20：一个人用他的称呼）；
 * 没填：说冲哪个属相，给「填生日」入口（H-14、H-34）。免费版只这一句，不给理由（D-0021 第 24 点）。
 */
/** 网页里什么都没存着的：头一回来，还是 7 天没来被清掉、换了标签页，这里分不出，就都给一行小字：先说这个软件帮人做什么，再指去拿回来（r12c-2、r12k，前后四回走查都说首页当 TA 没来过；新来的看不懂「拿回来」，2026-12-26）；存了东西、点过「收起这句」就没有。被清掉认得出的，上面那条已经说了。 */
const BACK = '拿回来';
function BackLine() {
  const [on, setOn] = useState(() => !hasNativeBridge() && !standalone() && !anyKept() && !wasWiped() && !['kept.v1', 'hold.v1', 'ta.v1'].some((k) => localStorage.getItem(`huangli.${k}`)) && !readAsk()[BACK]);
  const [more, setMore] = useState(() => ((d) => !!d && daysTo(d, ymd(new Date())) > -7)(readAsk()[MORE]) && !readAsk()[BACK]); // 拿回来一件了，别的还没回来（r12l-3）
  if (more) return <p className="leaf-back is-more"><span>还有别的定过的，点日历里那条就回来</span><button type="button" onClick={() => { putAsk(MORE, ''); setMore(false); }}>收起这句</button></p>;
  return on ? <p className="leaf-back"><span>办事<span className="alm-nw">挑日子</span><span className="is-wide">，八部古书合着看</span></span><a href="#/cunfen" aria-label="以前定过的日子，在这里找回来">以前定过的<span className="go" aria-hidden="true"> ›</span></a><button type="button" onClick={() => { putAsk(BACK, 'x'); setOn(false); }}>收起这句</button></p> : null;
}
/** 还没满月的孩子叫什么：冲不冲都照常带，今日页、选日子同一句（L05-10、L05-H）。 */
function ChongTop({ f, day, fam: fam0, onJia, onAsk, askDay = day, me, dup }: { askDay?: string; dup?: boolean; onAsk?: () => void; f: AlmanacLeafData; day: string; fam: { name: string; zheng: boolean; gz: string }[]; onJia?: () => void; /** 上面那句已说「今天冲你，大事另挑日子」 */ me?: string }) {
  const [jia] = useSeenJia();
  // 第十一轮首屏版面（真 Safari 屏高 714）：这一段最多两行。整年一样的（太岁、本命年）和要解释的收进一个小按钮，点开再看；当天的（冲谁、本命日、胎神）照列
  const [more, setMore] = useState(false);
  const today = ymd(new Date());
  const ppl = familyGz(jia, today);
  const festOk = f.jieqi === '冬至' ? '做冬、拜祖先' : f.festival || westOf(f.date) || f.date.slice(5) === '01-01' ? '过节吃饭、拜祖先' : '';
  // 没满月的宝宝冲不冲都照常带（L05-10：首屏一句「正冲宝宝」吓人）
  const small = newborns(jia, f.date);
  const fam = fam0.filter((h) => !small.has(h.name));
  const baby = fam0.filter((h) => small.has(h.name)).map((h) => h.name).join('、');
  // 这天过生日、又正好冲到的（盲审六 x13m-7）
  const star = readFamily().filter((x) => x.kind === 'birth' && x.name && animalOf(zhiOf(x)) === f.chong && occurrences(x, f.date)[0]?.date === f.date).map((x) => x.name).join('、');
  if (!ppl.length) return <><p className="leaf-chong-top is-fill">{tidy([<span>{tidyUserWords(`${day}冲属${f.chong}的人，${star && `寿星${star}也属${f.chong}，`}平常过日子没影响。`)}</span>, (onAsk ?? onJia) && <button type="button" onClick={onAsk ?? onJia}>填生日，<span className="alm-nw">看{askDay}对你怎样</span><span className="go" aria-hidden="true"> ›</span></button>])}</p>{onAsk && f.date === today && <BackLine />}</>;
  const yr = day === '今天' ? '今年' : '这一年';
  // D-0022 第 36 点：犯太岁（值太岁＝本命年、冲太岁）；今年出生的孩子不提；民间另说的刑、害、破太岁轻提醒一句
  const ts = fanTaisui(jia, f.yearGanzhi[1], today);
  const sy = Number(f.date.slice(0, 4)) - (f.date < lichunDay(Number(f.date.slice(0, 4))) ? 1 : 0); // 这个太岁年从立春算起（N08-8）
  const mdYear = (y: number) => ((d) => `${y}年2月${Number(d.slice(8))}日`)(lichunDay(y));
  const names = (xs: { name: string }[]) => xs.map((x) => x.name).join('、');
  const val = ts.filter((x) => x.kind === '值');
  const cho = ts.filter((x) => x.kind === '冲');
  const light = taisuiLight(jia, f.yearGanzhi[1], today);
  const lightBy = light.length ? `${names(light)}和太岁轻微不合` : ''; // 第十一轮 r15-5、r36-7：不写「你害太岁」（读着像你害了别人），和「本命与流年」同一叫法
  // fix16 A24（x1）：「这一年你本命年」不通顺，写成「这一年是你的本命年」
  const heavy = [val.length && `是${names(val)}的本命年`, cho.length && `${names(cho)}冲太岁`].filter(Boolean);
  // 立春换了年，还有没有、换成什么，一次说清（r24-A：「到2月4日就过去了」，可他过了年是冲太岁）
  const lc = lichunDay(sy + 1), z2 = ZHI12[(ZHI12.indexOf(f.yearGanzhi[1]) + 1) % 12], ts2 = fanTaisui(jia, z2, lc);
  const heavy2 = [ts2.some((x) => x.kind === '值') && `是${names(ts2.filter((x) => x.kind === '值'))}的本命年`, ts2.some((x) => x.kind === '冲') && `${names(ts2.filter((x) => x.kind === '冲'))}冲太岁`].filter(Boolean).join('，'), light2 = taisuiLight(jia, z2, lc);
  const then = [heavy2, light2.length && `${names(light2)}和太岁轻微不合`].filter(Boolean).join('；'); // 轻的几位也说，和「我们家的一年」一样多人（盲审五 w13m-D3）
  const sui = heavy.length || lightBy ? `${yr}${heavy.join('，')}${heavy.length && lightBy ? '；' : ''}${lightBy}，到${mdYear(sy + 1)}立春${then ? `为止；立春以后${then}` : '就过去了'}，平常多留意就好。` : '';
  // 第八轮第二轮 pick#6（R5-4，x19）：主事的人正冲时，孩子的满月酒、百日这些按孩子算，照办，到场留意即可（同选日子）
  const zm = fam.find((h) => h.zheng && !minorOf(jia, [h], leadOfJia(jia)).length)?.name;
  const kid = zm && (jia.kids ?? []).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= f.date && k.birth > `${Number(f.date.slice(0, 4)) - 1}${f.date.slice(4)}`) ? `为孩子办的满月酒、百日这些按孩子算，照办，${zm}到场留意即可。` : '';
  const tots = new Set((jia.kids ?? []).filter((k) => k.birth.length === 10 && Date.parse(f.date) - Date.parse(k.birth) < 366 * 864e5).map((k) => k.name || '孩子')), kidOnly = fam.length > 0 && fam.every((h) => tots.has(h.name)); // 周岁以内的
  // 第十一轮 r09-4、r39-3（D-0039）：为什么冲，免费也说
  const why = fam.length ? ((z) => (z ? `${z.gz}年生的，跟${f.ganzhi}日正好顶着` /* 不说「干支都相冲」（N32-7） */ : `碰上${f.ganzhi[1]}日，${f.chongGanzhi[1]}${f.ganzhi[1]}相冲`))(fam.find((h) => h.zheng)) : '';
  const mine = !!me && fam.length === 1; // 上面那句已说「大事另挑」，这里只补一句宽心话；干支怎么冲收在「为什么」里（r08-N3）
  // 第九轮 D8（v8-T7）：这天的干支和家里谁的出生年一样（本命日），今日页也提一句（日课单、选日子已写；1.28.0 只提醒）
  const bm = ppl.filter(([, gz]) => gz === f.ganzhi).map(([n]) => n);
  // 第六轮 B-06、H-39：填过以后今日页也能改「我家」（勾孕妇、改生日），不用跑去选日子页
  const gap = <span className="sp"> </span>; // 空一格；掉到下一行时自己收掉，不缩进
  const moreBtn = (sui || kid || bm.length > 0 || (mine && !dup /* 上面那句旁边已有「为什么」（r39-5） */)) && <button type="button" className="leaf-chong-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? '收起' : <>{mine && !kid && !bm.length && !sui ? (dup ? '为什么冲你' : '为什么') : kid || bm.length || mine ? '还有提醒' : <span className="sr">{yr}</span>}{kid || bm.length || mine ? '' : heavy.length === 1 && val.length && !lightBy.length ? `${names(val)}的本命年` : '太岁'}<span className="go" aria-hidden="true"> ›</span></>}</button>;
  const acts = <>
    {onAsk && gap}{onAsk && <button type="button" className="leaf-chong-more" onClick={onAsk}>{jia.sx ? `按属${animalOf(`?${jia.sx.z}`)}看的，填了生日更准` : <>填生日，<span className="alm-nw">{`看${askDay}对你怎样`}</span></>}<span className="go" aria-hidden="true"> ›</span></button>}
    {/* 空格放在钮的外面：放不下时从空格那里换行（夹在不折行的小段里头，Safari 不断，右边被切掉）；两颗一起换行，不剩「改我家 ›」一个占一行（12h-8） */}{(moreBtn || onJia) && <>{gap}<span className="alm-nw">{moreBtn}{moreBtn && onJia && <span className="sp"> </span>}{onJia && <button type="button" className="leaf-chong-edit" onClick={onJia}>改我家<span className="go" aria-hidden="true"> ›</span></button>}</span></>}
  </>;
  // 第六轮 D-0023 第 13 点（A-21）：正冲只指天克地冲，才说大事另挑；只是同属相写「当天留意即可」。干支放进原因那半句，不说两遍
  const back = day === '今天' && f.date === today && <BackLine />;
  if (mine && dup && !onAsk && !sui && !kid && !bm.length) return back || null; // 上面那句都说了，不剩孤零零一个「改我家」（r04-32-8）；「我的」里能改
  // 首句刚说了「今天冲你」、你又不是正冲的（没有「为什么顶着」可补）：这里只说另外几位，不写两遍（r04-31-6 的同类；三个孩子那屏少一行，D-0047 第 71 条）
  const rest = dup && fam.length > 1 && fam.some((h) => h.name === '你' && !h.zheng) ? fam.filter((h) => h.name !== '你') : fam;
  const said = oneSay(coupleWay(chongSay(rest.map(({ gz: _gz, ...h }) => h), f.chong, day, minorOf(jia, rest, leadOfJia(jia)), true), jia), jia);
  return <>
    <p className={`leaf-chong-top${fam.length && !kidOnly && !mine ? ' is-warn' : ''}${mine && dup && !kidOnly ? ' is-bare' : ''}`}>
      {kidOnly ? tidyUserWords(`${day}冲${names(fam)}（属${f.chong}）：照常喂、照常睡，大事换一天办。`) /* 新手妈妈看的，说清当天怎么做（N27-7） */ : fam.length ? ((t: string) => ((k) => (mine || !k ? tidyUserWords(t) : <><b>{tidyUserWords(t.slice(0, k))}</b>{tidyUserWords(t.slice(k))}</>))(t.indexOf('：') + 1))(mine ? dup ? '' /* 首句刚说过（r04-31-6） */ : `${day}冲${fam[0].name}（属${f.chong}），平常过日子没影响。` : `${said.replace(`（属${f.chong}）`, `（属${f.chong}，${why}）`)}${zm && festOk ? `；${festOk}照常` : ''}。`) : baby ? tidyUserWords(`${day}冲属${f.chong}的，${baby}照常带，不用管。`) : <span className="alm-nw">{tidyUserWords(`${day}不冲${noChongWho(jia)}。`)}</span> /* 「（属鼠）。」两个标点也要收半格 */}
      {acts}
      {/* 本命日收进来（r16-4：签约前一晚，首屏挂着「大事避开」） */}
      {more && <small className="leaf-taisui">{tidyUser(mine ? `为什么冲：属${f.chong}，${why}${fam[0].zheng ? '，叫正冲' : ''}。` : '')}{tidy(`${kid}${bm.length ? `${day}是${bm.join('、')}的本命日，${f.date >= today && comingDates(f.date).some((x) => x.date === f.date) ? `有的通书另有说法，定好的事照办` /* 日子早定了，当天才说「避开」只剩吓人（盲审三 t03m-1） */ : '有的通书说大事避开'}。` : ''}${sui}`)}</small>}
    </p>{back}
  </>;
}
/** 彭祖百忌先说白话（第六轮 H-35：「未不服药，毒气入肠」先入眼吓人；第十轮 p10-9：两句白话直接写出来，原话再点一层）。 */
const pengzuShort = (gz: string) => explainPengzu(gz).split('。')[0];
/** 宜栏里按你家标「不太合适」的几项（第六轮 H-30：节日聚餐、拜神不标；H-31：理发、看病这类一个人的事，家里不止一个人时不按全家标）。 */
const PERSONAL_LABELS = new Set(['理发剃头', '洗头沐浴', '求医就诊', '考试面试', '入学拜师']);
const FEST_SOFT = new Set(['宴客开席', '祭祀拜神']);
function mineLess(f: AlmanacLeafData, mine: AlmanacLeafData, jia: Jia, fest: boolean, fine?: (label: string) => boolean): string[] {
  const many = familyGz(jia, ymd(new Date())).length > 1;
  return mineDiff(f, mine).less.filter((x) => !(fest && FEST_SOFT.has(x)) && !(many && PERSONAL_LABELS.has(x)) && !fine?.(x));
}
