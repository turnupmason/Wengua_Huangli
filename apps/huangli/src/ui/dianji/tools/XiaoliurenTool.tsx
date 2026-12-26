/**
 * 推算「小六壬」：填公历日期、时刻（默认此刻），换成农历月日与时辰，掐指数六宫；先答问的那件事，再说这一宫，别的几样和两部书原话收起。逻辑在 domain/xiaoliuren.ts。
 */
import { useContext, useEffect, useState, type ReactNode } from 'react';
import { tidy } from '../../tidy';
import { keptParts } from '../../../services/stays';
import { ZhDate } from '../../JiaParts';
import type { AskKind, Xlr } from '../../../domain/xiaoliuren';
import { Answer, More, TagTable, Todo, type Tone } from '../answer';
import { hourTag } from '../../../domain/hourSay';
import { Bad, Form, Hint, Live, ShareBar, Spend, ZHI_HOUR, friendLink, okTime, phoneNow, phoneZone, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, TimeZh, TrialCtx, useRun } from '../toolKit';
import { DateBox } from '../../DateBox';
import { AskFirst, AskKind as WhichKind, CrisisHelp, HelpLine } from '../../CrisisHelp';
import { addAsk, askLater, askPrivate, askScore, markAsk, readAsks, sameAsk, waitsResult, writeAsks } from '../../../domain/asks';
import { aboutWork, helpKind, maybeMeet, pulled, isDream, isUnsure, type HelpKind } from '../../../domain/qiuzhu';
import { lazyRetry } from '../../shell';
import { late } from '../toolBase';

const KeepNote = lazyRetry(() => import('../../KeepLine').then((m) => m.KeepNote), undefined, <></>);
late(() => KeepNote.preload());

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/xiaoliuren'));

type F = { date: string; time: string; q?: string; /** 自己点的是哪一类；any：说过「是事情」，不再问 */ as?: AskKind | 'any' };
/** 没认出来时给的几类（身体、看病和「人很难受」在 AskKind 里，不起课）。 */
const KINDS: [AskKind, string][] = [['money', '钱'], ['work', '工作'], ['exam', '考试、面试'], ['love', '感情'], ['find', '找东西'], ['trip', '出门'], ['wait', '约人、等消息'], ['do', '做不做一件事'], ['other', '别的事']];

/** 六宫的白话：一句结论、书上的比喻怎么理解，和常问的四件事（据《玉匣记》《鳌头通书》断语逐句归纳，不加书外的话）。 */
const READ: Record<string, { tone: Tone; tag: string; head: string; say: string; ban: string; zhao: string; deng: string; cai: string; todo: string }> = {
  大安: { tone: 'ji', tag: '吉', head: '平稳，照常就好', say: '书上比作「身不动」：一切安稳，按部就班就好。', ban: '能成，稳着来', zhao: '没丢远，就在家里或附近', deng: '还没出门，得再等等', cai: '有，往西南方向求', todo: '想办的事，照计划去办。' },
  留连: { tone: 'ping', tag: '平', head: '事情会拖，慢慢来', say: '书上比作「出门的人还没回来」：事情没着落，要多等些时候。', ban: '一时办不成，别催', zhao: '往南边、东南边找，抓紧去找', deng: '人还没往回走，要多等些时候' /* f30-5：原文「去者未回程」，不是已经在路上 */, cai: '来得慢，要多催', todo: '不急的事放一放，等准备好了再办。' },
  速喜: { tone: 'ji', tag: '吉', head: '喜事来得快', say: '书上比作「人就要到」：好消息近在眼前。', ban: '快，很快有好消息', zhao: '往南、西南找，路上问问人', deng: '快到了，很快有消息', cai: '往南边去求，有收获', todo: '想办的事、想联系的人，可以主动一点。' },
  赤口: { tone: 'xiong', tag: '凶', head: '留心口舌是非', say: '书上说这一宫口舌多：说话做事，多留一分心。', ban: '容易起争执，少说多听', zhao: '赶紧去找，晚了难找回', deng: '路上可能有点惊扰，打个电话问问', cai: '防为钱起口角，借钱签字先缓缓', todo: '说话缓一缓，别急着拍板。' },
  小吉: { tone: 'ji', tag: '吉', head: '和和气气，好商量', say: '书上比作「有人来报喜」：诸事和顺，还会有女性亲友带来好消息。', ban: '好商量，谈得成', zhao: '往西南边找', deng: '马上就到', cai: '买卖、交易很顺', todo: '要谈的事，和和气气地谈。' },
  空亡: { tone: 'xiong', tag: '凶', head: '时机未到，先缓一缓', say: '书上比作「音信稀」：事情还没落到实处，不必急在这一时。', ban: '眼下还不成，先等等', zhao: '一时找不着，先别急', deng: '音信少，可以主动联系', cai: '这会儿难有收获', todo: '先把材料、话都备齐，晚点再推。' },
};

const MILD: Record<string, string> = { 大安: '平稳，照常就好', 留连: '会拖一拖，不用催', 速喜: '动得快，有事早点说', 赤口: '容易起口角，慢点开口', 小吉: '好商量，慢慢谈', 空亡: '还没到时候，先缓一缓' };

/** 问东西丢在哪的，接着的一句也说东西：书上写了方向的说从那边找起，没写的直说没写（不接「说话做事多留一分心」）。 */
const FOUND: Record<string, string> = { 大安: '书上说丢的东西没走远，没写往哪边。', 赤口: '书上只说要赶紧去找，没写往哪边。', 空亡: '书上说一时找不到，也没写往哪边。' };

/** 问「今天运气怎么样」的是随手看看。 */
const LUCK = /运[气势程]|顺不顺|[今这]一?[天会].{0,4}(?:怎么样|怎样|如何|好不好|顺利)/;

/** 大字和接着的一句：写了问什么的先答那件事，没写的说这一宫。 */
function answerOf(gong: string, q: string, as?: F['as']): { head: string; say: string; kind: AskKind } {
  const r = READ[gong], kind = !q ? 'other' : as && as !== 'any' ? as : calc.now!.everyday(q) ?? calc.now!.askKindOf(q);
  // 归不到哪一类的用这一宫的总断语，不硬套（第十一轮复走）。写了字却没认出来的，只说快慢顺逆，不说「有人来报喜」「好消息近在眼前」：认不出的话里可能有人在说难受（r28h-1）
  if (kind === 'other') return q && !LUCK.test(q) ? { head: MILD[gong], say: '没认出问的是哪类事，只说这一课本身。换成「要不要……」「能不能……」再问，答得更具体。', kind } : { head: r.head, say: r.say, kind };
  if (kind === 'day' || kind === 'which') return { head: MILD[gong], say: `${kind === 'day' ? '挑哪天，' : '选哪个、为什么，'}一课答不了，只说眼下顺不顺。`, kind };
  return { head: calc.now!.ASK_SAY[gong][kind][0], say: kind === 'find' ? FOUND[gong] ?? '方向是书上写的，先从那边找起。' : r.say, kind };
}
/** 两回填的是同一课（同一天同一个时辰）；没填好的不算。 */
const sameHour = (x: { date: string; time: string }, y: typeof x) => x.date === y.date && x.time === y.time || [x, y].every((v) => okTime(v.time) && v.date >= '1901-01-01' && v.date <= '2099-12-31') && ((a, b) => a.zhi === b.zhi && a.day === b.day && a.month === b.month)(calc.now!.lunarOf(x.date, x.time), calc.now!.lunarOf(y.date, y.time));
const when = (r: Xlr) => `农历${r.leap ? '闰' : ''}${calc.now!.MON_CN[r.month - 1]}月${calc.now!.dayCn(r.day)}，${r.zhi}时`;
/** 分享图、复制文字上「哪天起的」：一律带公历，不是今年的再带年份（f30-5：跨年的只写农历月日，分不清是哪一年）。 */
export const whenLine = (r: Xlr, date: string, today: string) => `${date.slice(0, 4) === today.slice(0, 4) ? mdOf(date).replace(/^\d+年/, '') : mdOf(date)}（${when(r).split('，')[0]}），${r.zhi}时起`;
const mdOf = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** 问的是要等结果的（考试、面试、体检报告）：选填哪天出结果，过了那天再问准不准（30 天验收 L01-1）。 */
function ResultDay({ q, today, onSet }: { q: string; today: string; onSet: (next: string) => void }) {
  const [d, setD] = useState('');
  if (!waitsResult(q)) return null;
  const next = d >= today ? new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10) : '';
  return <label className="xl-when"><span>{tidy('哪天出结果？（选填，过了那天再问你准不准）')}</span><DateBox type="date" min={today} value={d} onChange={(e) => { const v = e.target.value; setD(v); if (v >= today) onSet(new Date(Date.parse(`${v}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)); }} />{next && <small role="status">{tidy(`好，${mdOf(next)}再问你。`)}</small>}</label>;
}

export default function XiaoliurenTool() {
  const now = phoneNow();
  // 第十一轮 r38-2：朋友点分享来的链接，先看到朋友那一课，再自己起
  const [friend, setFriend] = useState(() => { const p = friendLink(), d = p?.get('d') ?? '', t = p?.get('t') ?? ''; return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31' && okTime(t) ? { date: d, time: t, q: '' } : null; });
  const [form, setForm] = useDraft<F>('xiaoliuren', useSaved<F>() ?? { ...now, q: '' }, '', undefined, now);
  const [asks, setAsks] = useState(readAsks);
  useEffect(() => { const on = () => setAsks(readAsks()); window.addEventListener('storage', on); return () => window.removeEventListener('storage', on); }, []); // 撤回以后重读（Feel.tsx）
  // 首页「看是哪件」点来的，停在问过的那张单子上
  useEffect(() => { if (/[?&]my=1/.test(location.hash)) requestAnimationFrame(() => document.querySelector('.xl-asks')?.scrollIntoView?.({ block: 'start' })); }, []);
  const [ran, setRan] = useState<F | null>(friend);
  const cast = (f: F) => { const l = calc.now!.lunarOf(f.date, f.time); return calc.now!.xiaoliuren(l.month, l.day, l.zhi, l.leap); };
  const [res, setRes] = useState<Xlr | null>(() => (friend && calc.now ? cast(friend) : null));
  const seeFriend = useRun([calc], () => { if (friend) setRes(cast(friend)); });
  useEffect(() => { if (friend && !res) seeFriend(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [help, setHelp] = useState<HelpKind | null>(null);
  /** 「撑不住了」：先问是事情上的，还是人很难受（r28-新1） */
  const [unsure, setUnsure] = useState('');
  /** 没认出是哪类平常事：先不给吉凶，问一句是哪一类（r28j-2） */
  const [which, setWhich] = useState('');
  const locked = !!useContext(TrialCtx)?.spent;
  /** 写的是梦：这里答不了，指去解梦 */
  const [dream, setDream] = useState('');
  const { fail, ok, at } = useBad();
  const box = useReveal(help ?? (unsure || which || dream || (friend ? null : res)));
  const run = useRun([calc], (pick?: F['as']) => {
    setFriend(null);
    // 第十一轮 r28-1：看病、受伤、不想活、被打这类事不起课；不记次数、不记进「我的占问」、没有分享
    const sos = pick === 'any' && aboutWork(form.q ?? '') ? null : helpKind(form.q) ?? (pick && pulled(form.q ?? '') ? 'meet' : null);
    setHelp(sos);
    if (sos) {
      setUnsure('');
      setWhich('');
      setDream('');
      ok();
      setRan(form);
      return setRes(null);
    }
    const as = pick ?? form.as, q = form.q?.trim() ?? '', now1 = { ...form, as };
    if (as !== form.as) setForm(now1);
    const wait = !as && isUnsure(q), inDream = !as && !wait && isDream(q), ask = !as && !wait && !inDream && !!q && (!calc.now!.everyday(q) || maybeMeet(q));
    setUnsure(wait ? q : '');
    setDream(inDream ? q : '');
    setWhich(ask ? q : '');
    if (wait || inDream || ask) {
      ok();
      setRan(form);
      return setRes(null);
    }
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '先选一个日期。');
    }
    if (!okTime(form.time)) {
      setRes(null);
      return fail('time', '先选时刻；小六壬按时辰起课，没有时刻算不了。');
    }
    ok();
    setRan(now1);
    const r = cast(form);
    setRes(r);
    if (q && !calc.now!.hushed(q) /* 说得很重的，起了课也不记，隔天不再提（r28i-2） */) setAsks(writeAsks(addAsk(readAsks(), { q, date: form.date, time: form.time, gong: r.gong.name, at: phoneNow().date, head: answerOf(r.gong.name, q, as).head })));
  }, () => !!helpKind(form.q) || isUnsure(form.q) /* 求助的话不等，马上给电话 */);
  const replay = !friend;
  useReplay(() => { if (replay) run(); });
  const g = res?.gong;
  /** 按题目归到一起，新的在前（r25-6：同一句问了五遍，列成五条）。 */
  const groups = [...new Set(asks.map((x) => x.q))].map((q) => asks.filter((x) => x.q === q));
  const score = askScore(asks);
  /** 这个时辰已经起过一课（r25-2：换个问题答案一字不差，以为没在听）。 */
  const again = !!res && !friend && asks.some((x) => x.q !== ran?.q?.trim() && sameHour(x, ran!));
  return (
    <div className="dj-tool">
      {friend && res && (
        <p className="alm-state" role="note">{tidy(`朋友起的一课：${res.gong.name}，${READ[res.gong.name].head}。细的在下面；写上你想问的，也起一课。`)}</p>
      )}
      <Form
        title="掐指一算"
        runLabel="起一课"
        onRun={() => run()}
        stale={!!ran && !friend && (ran.q !== form.q || !sameHour(ran, form))}
        write={<><label className="pro-wide">想问什么（选填）<Hint>{`写下来会记在这台设备上${keptParts().includes('own') ? '和你的账号里' : ''}，过后回来点一下准不准。`}</Hint><input type="text" maxLength={40} placeholder="如：面试能不能过、钥匙丢哪了" value={form.q ?? ''} onChange={(e) => setForm({ ...form, q: e.target.value, as: undefined })} /></label>{locked && form.q !== ran?.q && (helpKind(form.q) || isUnsure(form.q)) && <CrisisHelp kind={helpKind(form.q) ?? 'life'} head={helpKind(form.q) ? undefined : '别一个人扛着。'} /> /* 次数用完了照样接得住（r28j-4） */}</>}
      >
        <div className="dj-2col pro-wide">
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => setForm({ ...form, date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <Bad at={at('time')}><label>时刻<DateBox type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /><TimeZh t={form.time} /></label></Bad>
        </div>
        <p className="dj-lead pro-wide">{tidy(`按${phoneZone()}。${form.time >= '23' ? '这一课按《鳌头通书》，23 点到 0 点仍算当天；今日页的时辰盘从 23 点起算明天的子时，是另一种算法。0 点以前问什么都是同一课，过了 0 点再问才会变。' : '同一个时辰里，问什么都是同一课；换个时辰再问才会变。'}`)}</p>
      </Form>
      <Live say={g ? `落在${g.name}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {help && <CrisisHelp kind={help} lead={help === 'ill' || help === 'harm' ? '这种事别等一课。' : ''} onGo={aboutWork(ran?.q ?? '') && (() => run('any'))} />}
        {(help || unsure || which || dream) && <Spend free key={JSON.stringify(ran)} input={ran} />}
        {unsure && <>
          <AskFirst key={unsure} said={unsure} other="说的是事情，起一课" onOther={() => run('any')} />
        </>}
        {which && <WhichKind key={which} said="点一样，就按那一类看这一课。" kinds={KINDS} onPick={(k) => run(k as AskKind)} />}
        {dream && <div className="go-rows">
          <p>{tidy('写的是做的梦，到解梦里查，老书一样一样有说法。')}</p>
          <a href={`#/tuisuan/jiemeng?q=${encodeURIComponent(dream)}`}>去解梦查<span className="go" aria-hidden="true"> ›</span></a>
          <button type="button" onClick={() => run('any')}>还是起一课<span className="go" aria-hidden="true"> ›</span></button>
        </div>}
        {res && g && ran && (() => {
          const r = READ[g.name], q = ran.q?.trim() ?? '', a = answerOf(g.name, q, ran.as), hush = calc.now!.hushed(q); // hush：话说得重，不照念、不放分享、不问准不准
          const rest: [string, string, string][] = [['ok', '办事', r.ban], ['find', '找东西', r.zhao], ['wait', '等人', r.deng], ['money', '求财', r.cai]];
          const share = `${g.name}：${a.head}`;
          return (
            <>
              {!friend && <Spend key={JSON.stringify(ran)} input={isUnsure(q) ? { ...ran, q: '', as: undefined } : ran} />}
              <div style={{ margin: '-12px 0 -16px' }}><HelpLine /></div>{/* 摆在结论上面：窄屏、超大字也在屏内，和解梦一样 */}
              <Answer
                tone={r.tone}
                head={share}
                say={`${friend ? '朋友的结果。' : q && !hush ? `你问「${q}」。` : ''}${a.say}${again ? `这个时辰你已经起过一课，也是${g.name}，所以是同一课。` : ''}`}
                rows={[
                  ...(q ? [] : rest.map(([, l, t]) => [l, t] as [string, ReactNode])),
                  ['起课时辰', <>{when(res)}<small>{tidy(`${ZHI_HOUR[res.zhi]}，${hourTag(res.zhi)}${ran.time >= '23' ? '；23 点到 0 点仍算当天' : ''}`)}</small></>],
                ]}
              />
              <Todo items={[a.kind === 'other' ? r.todo : a.kind === 'day' ? <>想挑哪一天，<a className="dj-inline" href="#/pick">去选日子</a></> : '', ...calc.now!.askTodo(g.name, q, a.kind), q && a.kind === 'money' && /往/.test(r.cai) ? <small>{tidy(['说的是往哪边去找；坐哪边、朝哪边，看', <a key="c" className="dj-inline" href="#/today">今日的财神方位</a>])}</small> : '']} />
              {!friend && q && !hush && <ResultDay key={`${q}${ran.date}${ran.time}`} q={q} today={phoneNow().date} onSet={(d) => { const x = readAsks().find((y) => y.q === q && y.date === ran.date && y.time === ran.time); if (x) setAsks(askLater(x, d)); }} />}
              {!friend && !hush && <ShareBar tool="小六壬" path={`xiaoliuren?from=1&d=${ran.date}&t=${ran.time}`} big={share} lines={[...(q && !askPrivate(q) /* 私话不印在发出去的图上（r28i-2） */ ? [`问：${q}`] : []), ...(q && ['other', 'day', 'which'].includes(a.kind) && a.head === MILD[g.name] ? [] /* 「没认出」「一课答不了」「换个问法」是对问的人说的，不发出去 */ : [a.say]), whenLine(res, ran.date, phoneNow().date)]} />}
              {q && (
                <More title={`${g.name}这一宫看别的事`}>
                  <dl className="dj-ans-rows">{rest.filter(([k]) => k !== a.kind && !(k === 'ok' && a.kind === 'do')).map(([k, l, t]) => <div key={k}><dt>{l}</dt><dd>{tidy(t)}</dd></div>)}</dl>
                </More>
              )}
              <More title="六宫一览">
                <TagTable caption="六宫好坏" rows={calc.now!.GONGS.map((x) => ({ tone: READ[x.name].tone, tag: READ[x.name].tag, main: x.name === g.name ? `${x.name}（这一课）` : x.name, sub: x.name === g.name ? a.head : READ[x.name].head, on: x.name === g.name }))} /* 设计复审 g5：这一课那一宫加底色，不用读完六行才找到 */ />
              </More>
              <More title="两部古书的原话">
                <p>{tidy(`《玉匣记》：${g.yxj}`)}</p>
                <p>{tidy(`《鳌头通书》：${g.aotou}`)}</p>
                {/* 2026-12-18：只解释这一课原话里出现的词 */}
                {((ws) => ws.length > 0 && <p>{tidy(`${ws.join('；')}。`)}</p>)(([['阴人', '「阴人」指女眷'], ['坤方', '「坤方」是西南'], ['巽上', '「巽上」是东南'], ['离方', '「离方」是南'], ['申未午', '「申未午」是西南到南一带']] as const).filter(([w]) => `${g.yxj}${g.aotou}`.includes(w)).map(([, t]) => t))}
              </More>
              <More title="怎么数出来的">
                <p>{tidy('六宫的次序是大安、留连、速喜、赤口、小吉、空亡，数到空亡再回到大安。按农历的月、日、时辰，分三步数：')}</p>
                <ol className="dj-list">
                  {calc.now!.stepsSay(res).map((s) => <li key={s}>{tidy(s)}</li>)}
                </ol>
                <p>{tidy(`书上还给每一宫一句比喻和五行、神名：「${g.name}」是「${g.xiang}」，属${g.shen}。`)}</p>
                <p>{tidy(`这一宫应在${g.shu}这几个数，可看作几天、几个月或几件事。${g.shuAlt ? `书上这样印，和大安、小吉一样；另有一说是${g.shuAlt}。` : '' /* f30-5：照《玉匣记》印的写，另一说也摆出来，不替书改 */}`)}</p>
              </More>
            </>
          );
        })()}
      </div>
      {!res && !which && <HelpLine /> /* 有结果时在结论上面，先问哪一类时在问句下面（r28j） */}
      {groups.length > 0 && (
        <section className="xl-asks no-print">
          <h3 className="dj-h">我的占问{score.marked > 0 && tidy(`（标过 ${score.marked} 次，准 ${score.hit} 次）`)}</h3>
          <ul>
            {groups.map(([x, ...more]) => {
              const mark = (hit: boolean) => setAsks(markAsk(x, x.hit === hit ? undefined : hit));
              const old = more.map((y) => `${Number(y.date.slice(5, 7))}月${Number(y.date.slice(8))}日 ${y.gong}${typeof y.hit === 'boolean' ? (y.hit ? '（准）' : '（不准）') : ''}`);
              return (
                <li key={x.q}>
                  <p><b>{x.q}</b><small>{tidy(`${mdOf(x.date)}${okTime(x.time) && calc.now /* 一打开就画的单子：算法没到先不写时辰 */ ? ` ${calc.now.lunarOf(x.date, x.time).zhi}时（${x.time}）` : ''}，${x.gong}：${x.head ?? READ[x.gong].head}`)}</small>{old.length > 0 && <small>{tidy(`之前还问过 ${old.length} 次：${old.slice(0, 5).join('、')}${old.length > 5 ? '等' : ''}`)}</small>}</p>
                  <span role="group" aria-label={`「${x.q}」准不准`}>
                    <button type="button" aria-pressed={x.hit === true} onClick={() => mark(true)}>准</button>
                    <button type="button" aria-pressed={x.hit === false} onClick={() => mark(false)}>不准</button>
                    <button type="button" className="xl-del" aria-label={`删掉「${x.q}」`} onClick={() => setAsks(writeAsks(readAsks().filter((y) => ![x, ...more].some((z) => sameAsk(z, y)))))}>删掉</button>
                  </span>
                </li>
              );
            })}
          </ul>
          <KeepNote line />
        </section>
      )}
    </div>
  );
}
