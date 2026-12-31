/**
 * 推算「小六壬」：填公历日期、时刻（默认此刻），换成农历月日与时辰，掐指数六宫；先答问的那件事，再说这一宫，别的几样和两部书原话收起。逻辑在 domain/xiaoliuren.ts。
 */
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { tidy, withGo } from '../../tidy';
import { keptParts } from '../../../services/stays';
import { ZhDate } from '../../JiaParts';
import type { AskKind, Want, Xlr } from '../../../domain/xiaoliuren';
import { Answer, More, TagTable, Todo, type Tone } from '../answer';
import { hourTag } from '../../../domain/hourSay';
import { Bad, Form, Hint, KeepNote, Live, ShareBar, Spend, ZHI_HOUR, friendLink, okTime, phoneNow, phoneZone, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, TimeZh, TrialCtx, useRun } from '../toolKit';
import { DateBox } from '../../DateBox';
import { AskKind as WhichKind, CrisisHelp, HelpLine, Missing, PhoneLine, REAL, Spent } from '../../CrisisHelp';
import { addAsk, askLater, askPrivate, askScore, askWant, markAsk, readAsks, sameAsk, waitsResult, writeAsks } from '../../../domain/asks';
import { aboutWork, bodyAsk as bodyAsk0, commonAsk, happened, homeYet, injured, helpKind, isDream, isUnsure, type BodyAsk, type HelpKind } from '../../../domain/qiuzhu';
import { howAsk, payoff, resultWhen } from '../../../domain/askPlain';
import { heldQ, keepShown, keptShown } from '../../../domain/held';
import { late } from '../toolBase';

late(() => KeepNote.preload());
/** 只问报告、结果几时出来的是等消息，照常起课。 */
const bodyAsk = (q: string) => (resultWhen(q) ? null : bodyAsk0(q));

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/xiaoliuren'));

/** want：点的「你盼的是？」哪一样。as：先问那屏上点的是哪一句，照它答，写的仍是自己的原话 */
type F = { date: string; time: string; q?: string; as?: string; want?: Want };
/** 六宫的白话：一句结论、书上的比喻怎么理解，和常问的四件事（据《玉匣记》《鳌头通书》断语逐句归纳，不加书外的话）。 */
const READ: Record<string, { tone: Tone; tag: string; head: string; say: string; ban: string; zhao: string; deng: string; cai: string; todo: string }> = {
  大安: { tone: 'ji', tag: '吉', head: '平稳，照常就好', say: '书上比作「身不动」：一切安稳，按部就班就好。', ban: '能成，稳着来', zhao: '没丢远，就在家里或附近', deng: '还没出门，得再等等', cai: '有，往西南方向求', todo: '照平常的步子过就好。' },
  留连: { tone: 'ping', tag: '平', head: '事情会拖，慢慢来', say: '书上比作「出门的人还没回来」：事情没着落，要多等些时候。', ban: '一时办不成，别催', zhao: '往南边、东南边找，抓紧去找', deng: '人还没往回走，要多等些时候' /* f30-5：原文「去者未回程」，不是已经在路上 */, cai: '来得慢，要多催', todo: '不急的事放一放，等准备好了再办。' },
  速喜: { tone: 'ji', tag: '吉', head: '喜事来得快', say: '书上比作「人就要到」：好消息近在眼前。', ban: '快，很快有好消息', zhao: '往南、西南找，路上问问人', deng: '快到了，很快有消息', cai: '往南边去求，有收获', todo: '有话早点说，留意着消息。' },
  赤口: { tone: 'xiong', tag: '凶', head: '留心口舌是非', say: '书上说这一宫口舌多：说话做事，多留一分心。', ban: '容易起争执，少说多听', zhao: '赶紧去找，晚了难找回', deng: '路上可能有点惊扰，打个电话问问', cai: '防为钱起口角，借钱签字先缓缓', todo: '说话缓一缓，别急着拍板。' },
  小吉: { tone: 'ji', tag: '吉', head: '和和气气，好商量', say: '书上比作「有人来报喜」：诸事和顺，还会有女性亲友带来好消息。', ban: '好商量，谈得成', zhao: '往西南边找', deng: '马上就到', cai: '买卖、交易很顺', todo: '要谈的事，和和气气地谈。' },
  空亡: { tone: 'xiong', tag: '凶', head: '时机未到，先缓一缓', say: '书上比作「音信稀」：事情还没落到实处，不必急在这一时。', ban: '眼下还不成，先等等', zhao: '一时找不着，先别急', deng: '音信少，可以主动联系', cai: '这会儿难有收获', todo: '先把材料、话都备齐，晚点再推。' },
};

/** 没认出问什么的，只说这一宫在书上管哪一样，不劝做什么、不说好坏（盲测十二乙：「先把材料备齐」不对题）。 */
const GIST: Record<string, string> = { 大安: '安稳、不动', 留连: '慢、要等', 速喜: '快、就要到', 赤口: '说话、言语', 小吉: '和气、有人帮', 空亡: '还没有音信' };

/** 问东西丢在哪的，接着的一句也说东西：书上写了方向的说从那边找起，没写的直说没写（不接「说话做事多留一分心」）。 */
const FOUND: Record<string, string> = { 大安: '书上说丢的东西没走远，没写往哪边。', 赤口: '书上只说要赶紧去找，没写往哪边。', 空亡: '书上说一时找不到，也没写往哪边。' };

/** 问「今天运气怎么样」的是随手看看。 */
const LUCK = /运[气势程]|顺不顺|[今这]一?[天会].{0,4}(?:怎么样|怎样|如何|好不好|顺利)|随便[算看问掐]/;

const NOT_SO: Record<string, string> = { 大安: '多半不会', 留连: '说不准，先放一放', 速喜: '多半不会', 赤口: '要当心一点', 小吉: '多半不会', 空亡: '说不准，留点余地' };
/** 大字和接着的一句：写了问什么的先答那件事，没写的说这一宫。 */
export function answerOf(gong: string, q: string, /** 点了「你盼的是？」哪一样 */ want?: Want): { head: string; say: string; kind: AskKind; plain?: boolean; /** 有一样是猜的：先说大意，底下问盼的是什么 */ ask?: true; topic?: string; /** 这一课没答他问的 */ loose?: true; /** 他问的那件事，放在头里 */ thing?: string } {
  const r = READ[gong], kind = !q ? 'other' : calc.now!.everyday(q) ?? calc.now!.askKindOf(q);
  const a = q ? calc.now!.sayOf(gong, q, kind, want) : null;
  if (a?.ask && (want || !(kind === 'other' && (LUCK.test(q) || !calc.now!.askedOf(q))))) return { ...a, kind };
  const thing = a?.topic === 'when' ? calc.now!.whenOf(q) : a && ((!a.topic && /^(?:do|ok|love|work|money|bad)$/.test(kind)) || /^(?:will|can|fear|any)$/.test(a.topic ?? '')) ? calc.now!.thingOf(q, /^(?:will|fear)$/.test(a.topic ?? '')) : '';
  // 怕它来的事：答会不会来，不说「缩水，偏安稳」
  if (a && !a.ask && kind === 'bad') return { ...a, kind, ...(thing && a.topic ? { thing } : thing && /会/.test(q) ? { head: NOT_SO[gong] ?? a.head, thing } : {}) };
  if (a && !a.ask) return { ...a, say: kind === 'find' && !a.topic ? (a.when ? `${r.zhao}。` : '') + (FOUND[gong] ?? '方向是书上写的，先从那边找起。') : a.say, kind, thing };
  // 归不到哪一类的用这一宫的总断语，不硬套（第十一轮复走）。写了字却没认出来的，只说快慢顺逆，不说「有人来报喜」「好消息近在眼前」：认不出的话里可能有人在说难受（r28h-1）
  const gist = `这一课是${gong}，书上拿它说${GIST[gong]}。`;
  if (kind === 'other' && q && !LUCK.test(q)) return { head: '没认出问的是哪类事', say: `下面点一个最像的，就照那件事答。这一课的大意：${gist}`, kind, plain: true, loose: true };
  if (kind === 'day' || kind === 'which') return { head: kind === 'day' ? '挑哪天，一课答不了' : '选哪个、为什么，一课答不了', say: gist, kind, plain: true, loose: true };
  return { head: r.head, say: r.say, kind };
}
/** 猫狗绝育是约好的平常事，没说不舒服的照常起课，不当急病拦（301 句新测：答成「不吃不喝，今天就带去看」）。 */
const SPAY = /^(?:我家?|家里)?的?(?:猫|狗|貓|兔子|宠物|寵物|毛孩子)[咪狗儿兒子]?(?:今天|明天|后天|後天|这周|下周|周末)?(?:去|要|做)*(?:绝育|絕育)(?:手术|手術)?(?:会不会|能不能|会|能|會)?(?:顺不顺利?|顺利|順利|没事|好不好)?[吗么呢嗎？?]*$/;
const sosOf = (q: string) => (SPAY.test(q.replace(/\s+/g, '')) || (payoff(q) && helpKind(q) === 'money') /* 只问几时还清的，照问答回 */ || (resultWhen(q) && helpKind(q) === 'doctor') ? null : helpKind(q));
/** 两回填的是同一课（同一天同一个时辰）；没填好的不算。 */
const sameHour = (x: { date: string; time: string }, y: typeof x) => x.date === y.date && x.time === y.time || [x, y].every((v) => okTime(v.time) && v.date >= '1901-01-01' && v.date <= '2099-12-31') && ((a, b) => a.zhi === b.zhi && a.day === b.day && a.month === b.month)(calc.now!.lunarOf(x.date, x.time), calc.now!.lunarOf(y.date, y.time));
const when = (r: Xlr) => `农历${r.leap ? '闰' : ''}${calc.now!.MON_CN[r.month - 1]}月${calc.now!.dayCn(r.day)}，${r.zhi}时`;
/** 分享图、复制文字上「哪天起的」：一律带公历，不是今年的再带年份（f30-5：跨年的只写农历月日，分不清是哪一年）。 */
export const whenLine = (r: Xlr, date: string, today: string) => `${date.slice(0, 4) === today.slice(0, 4) ? mdOf(date).replace(/^\d+年/, '') : mdOf(date)}（${when(r).split('，')[0]}），${r.zhi}时起的课`; // 只写「巳时起」读成「从巳时开始」（大屏 7）
const mdOf = (d: string) => `${Number(d.slice(0, 4))}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

/** 问的是要等结果的（考试、面试、体检报告）：选填哪天出结果，过了那天再问准不准（30 天验收 L01-1）。 */
function ResultDay({ q, today, onSet }: { q: string; today: string; onSet: (next: string) => void }) {
  const [d, setD] = useState('');
  if (!waitsResult(q)) return null;
  const next = d >= today ? new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10) : '';
  return <label className="xl-when"><span>{tidy('哪天出结果（选填）；过了那天再问你准不准')}</span><DateBox type="date" min={today} value={d} onChange={(e) => { const v = e.target.value; setD(v); if (v >= today) onSet(new Date(Date.parse(`${v}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)); }} />{next && <small role="status">{tidy(`好，${mdOf(next)}再问你。`)}</small>}</label>;
}

/** 身体上的事不起课：先体谅一句，再给做得到的（吉凶说好说坏都只会添心事）。 */
/** 只是在等报告的，不说「身上不舒服」（mang7c） */
const REPORT = /(?:结果|报告|片子|化验单)[^，。]*(?:时候|几天|多久|哪天|出|拿|好|正常|问题|没事)|体检[^，。]*(?:问题|正常|没事|好)/;
/** 发烧几时退：看几度、几天，不看一课。 */
const FEVER = /发(?:高|低)?烧|退烧|烧[^，。]{0,4}退/;
const CARE: Record<BodyAsk | 'report' | 'fever' | 'how', { head: string; say?: string; todo: string[]; links: [string, string][] }> = {
  how: { head: '小六壬是老法子，当个参考', say: '按农历的月、日、时辰，在六个名字里一步步数，数到哪一个，就看书上那一句。没有人证明过它准。', todo: ['正月从「大安」数起，数到这个月；从那里接着数到今天；再接着数到现在的时辰。', '问一件具体的事，答得最清楚，像「钥匙丢哪了」「面试能不能过」。', '过后回来点一下「准」或「不准」，几次下来自己心里有数。'], links: [] },
  self: { head: '身上不舒服，心里也跟着累', todo: ['哪里不舒服、从哪天起、吃着什么药，先记下来，看医生时照着说。', '一直不见好的，早点去看。'], links: [['#/today', '约好了手术、复查的，看那天的黄历']] },
  kin: { head: '家里有人病着，你也辛苦了', todo: ['想问医生的先一条条记下来，查房、复诊时照着问。', '陪着的人轮着来，自己也吃好睡好。'], links: [['#/pick?e=chuxing', '挑哪天去探望'], ['#/today', '手术、复查定了日子，看那天的黄历']] },
  fever: { head: '发烧先看精神，再看几度、几天', todo: ['不满三个月的，一发烧就去医院。', '大一点的，烧到 40 度、烧了三天还不退，当天去看。', '没精神、不肯喝水、喘得快、抽搐、叫不醒，别等，马上去急诊。', '隔几个钟头量一次，记下度数和吃药的钟点，看医生时用得上。'], links: [] },
  report: { head: '等报告的这几天，不好熬', todo: ['报告一般写着取的日子，也可以在医院公众号上查；过了日子没出，打电话问。', '拿到了给医生看，有不明白的当面问。'], links: [['#/today', '约好了复诊的，看那天的黄历']] },
  test: { head: '想确认，就用验孕棒', todo: ['月经晚了几天再测更准，早上起来测。', '测出来有，或者肚子疼、出血，去医院看。'], links: [] },
  hope: { head: '盼孩子的日子不好等，辛苦了', todo: ['试了一年还没怀上，过了 35 岁的试了半年，两个人一起去医院查一查。', '月经哪天来的，记下来，看医生时用得上。'], links: [['#/today', '约好了检查的，看那天的黄历']] },
};
const Care = ({ who: who0, q = '', tel }: { who: BodyAsk | 'how'; q?: string; tel?: boolean }) => ((who: keyof typeof CARE) => <>
  <Answer head={CARE[who].head} say={CARE[who].say ?? (who === 'test' ? '有没有怀上，一课说不准，所以不起课。' : '这一类不起课，结果准不准都只会添心事。')} />
  {who !== 'how' && <PhoneLine lead={who === 'test' || who === 'hope' ? '疼得厉害、出血多，别等' : '忽然加重了别等'} only={tel ? /急救|心理|情绪|安心/ : /急救/} />}
  <Todo title="这几样做得到" items={CARE[who].todo} />
  {CARE[who].links.length > 0 && <div className="go-rows">{CARE[who].links.map(([h, l]) => <a key={l} href={h}>{withGo(l)}</a>)}</div>}
</>)(who0 === 'how' ? who0 : who0 !== 'test' && who0 !== 'hope' && REPORT.test(q) ? 'report' : who0 !== 'test' && who0 !== 'hope' && FEVER.test(q) ? 'fever' : who0);

/** 问能不能见的：先回这一句，电话放最后（盲测九乙）。 */
const CAN_MEET = /能不能去?见|可不可以去?见|要不要去?见|(?:能|可以|要)见(?:面|他|她)?[吗么不]|见不见/;
/** 说的是受伤、出事。 */
const hurtBy = (q: string) => injured(q) || happened(q);

export default function XiaoliurenTool() {
  const now = phoneNow();
  // 第十一轮 r38-2：朋友点分享来的链接，先看到朋友那一课，再自己起
  const [friend, setFriend] = useState(() => { const p = friendLink(), d = p?.get('d') ?? '', t = p?.get('t') ?? ''; return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1901-01-01' && d <= '2099-12-31' && okTime(t) ? { date: d, time: t, q: '' } : null; });
  const [form, setForm] = useDraft<F>('xiaoliuren', useSaved<F>() ?? { ...now, q: '' }, '', undefined, now);
  const [asks, setAsks] = useState(readAsks);
  useEffect(() => { const on = () => setAsks(readAsks()); window.addEventListener('storage', on); return () => window.removeEventListener('storage', on); }, []); // 撤回以后重读（Feel.tsx）
  // 首页「看是哪件」点来的，停在问过的那张单子上
  useEffect(() => { if (/[?&]my=1/.test(location.hash)) requestAnimationFrame(() => document.querySelector('.xl-asks')?.scrollIntoView?.({ block: 'start' })); }, []);
  /** 返回再前进：求助、先问一声那屏还在（mang4） */
  const [kept] = useState(() => (friend ? '' : keptShown()));
  const [ran, setRan] = useState<F | null>(friend ?? (kept ? { ...form, q: kept } : null));
  const cast = (f: F) => { const l = calc.now!.lunarOf(f.date, f.time); return calc.now!.xiaoliuren(l.month, l.day, l.zhi, l.leap); };
  const [res, setRes] = useState<Xlr | null>(() => (friend && calc.now ? cast(friend) : null));
  const seeFriend = useRun([calc], () => { if (friend) setRes(cast(friend)); });
  useEffect(() => { if (friend && !res) seeFriend(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [help, setHelp] = useState<HelpKind | null>(() => (bodyAsk(kept) ? null : helpKind(kept)));
  /** 没认出问的是哪类平常事，或话里人很难受：原话不配吉凶，先问是哪一样（r28j-2、mang3）。 */
  const [care, setCare] = useState<BodyAsk | 'how' | null>(() => (howAsk(kept) ? 'how' : bodyAsk(kept)));
  /** 先问过才起的这一课：写的那句有求助的样子，底下留着号码（盲测九甲：点了「今天运气怎么样」以后一个号码都没有）。 */
  const [asked, setAsked] = useState(false);
  const [which, setWhich] = useState(!!kept && !helpKind(kept) && !bodyAsk(kept));
  const locked = !!useContext(TrialCtx)?.spent;
  /** 次数用完了又写了别的：上一课收起来，不让人看成是在答这一句（mang5a） */
  const other = locked && !!form.q?.trim() && form.q !== ran?.q;
  /** 改了问题、时辰，还没再起：上一次的收起来，新写的一句底下不挂旧断语（六甲盲测）。 */
  const stale = !!ran && !friend && ((ran.q ?? '').trim() !== (form.q ?? '').trim() || !sameHour(ran, form));
  /** 写的是梦：这里答不了，指去解梦 */
  const [dream, setDream] = useState('');
  const { fail, ok, at } = useBad();
  const box0 = useRef<HTMLInputElement>(null);
  const box = useReveal(help ?? care ?? (which || dream || (friend ? null : res)));
  /** pick：点的是现成的哪一句。一点求助的样子都没有的，答案和「我的占问」里仍写自己的原话；别的换成点的那句，原话不留。 */
  const run = useRun([calc], (pick?: string, /** 点了「没有危险」：照平常的答，号码留在上头 */ safe?: boolean) => {
    setFriend(null);
    const f = !pick ? form : calc.now!.plainAsk(form.q ?? '') ? { ...form, as: pick } : { ...form, q: pick, as: undefined }, q = f.q?.trim() ?? '', by = f.as ?? q;
    if (pick) setForm(f);
    setAsked((!!pick && !f.as) || !!safe);
    // 第十一轮 r28-1：看病、受伤、不想活、被打这类事不起课；不记次数、不记进「我的占问」、没有分享
    const cut = SPAY.test(by.replace(/\s+/g, '')) || homeYet(by) || !!calc.now?.waitsPaper(by), about = cut ? null : howAsk(by) ? 'how' : (calc.now?.bodyOf ?? bodyAsk)(by) /* 算法没到，先按字面认，不让求助的等 */, body = about === 'vet' ? null : about, sos = body || safe ? null : (cut ? null : calc.now?.thing(by)) ?? sosOf(by) ?? (about === 'vet' ? 'vet' : null) ?? (cut || payoff(by) ? null : calc.now!.surely(by)), inDream = !body && !sos && !isUnsure(by) && isDream(by), ask = !body && !sos && !cut && !inDream && !!q && (isUnsure(by) || !(calc.now!.knows(by) || (LUCK.test(by) && !calc.now!.uneasy(by)))); // 认得是哪类事的照答，口气像求助的号码在最上头（D-0047 第 267 条起）
    setHelp(sos);
    setCare(body);
    setDream(inDream ? q : '');
    setWhich(ask);
    keepShown(body || sos || ask ? q : '');
    if (body || sos || inDream || ask) {
      ok();
      setRan(f);
      return setRes(null);
    }
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `日期请选 ${RANGE_SAY}。` : '先选一个日期。', !okTime(form.time) && ['time', '先选时刻；小六壬按时辰起课，没有时刻算不了。']);
    }
    if (!okTime(form.time)) {
      setRes(null);
      return fail('time', '先选时刻；小六壬按时辰起课，没有时刻算不了。');
    }
    ok();
    setRan(f);
    const r = cast(f);
    setRes(r);
    if (q && !answerOf(r.gong.name, by).loose /* 没答的不记 */ && !calc.now!.uneasy(q) /* 口气像求助的不留原话 */) setAsks(writeAsks(addAsk(readAsks(), { q, date: form.date, time: form.time, gong: r.gong.name, at: phoneNow().date, ...((a) => ({ head: a.head, ...(a.ask && f.want ? { want: f.want } : {}) }))(answerOf(r.gong.name, f.as ? calc.now!.aim(q, by) : q, f.want)) })));
  }, () => ((q) => !!sosOf(q) || (!SPAY.test(q.replace(/\s+/g, '')) && !homeYet(q) && !!bodyAsk(q)))(form.q ?? '') /* 求助的话不等，马上给电话；用得着词库的（拿不准的）要等它下好，不然按了没反应 */);
  /** 点「你盼的是？」：还是这一宫，只换说法；占问单子上那条跟着换。 */
  const choose = (want: Want, head: string) => { setRan({ ...ran!, want }); setForm({ ...form, want }); setAsks(askWant({ q: ran!.q!.trim(), date: ran!.date, time: ran!.time, gong: g!.name }, want, head)); };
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
        <p className="alm-state" role="note">{tidy(`朋友起的一课：${res.gong.name}，${READ[res.gong.name].head}。点「改」写上你想问的，也起一课。`)}</p>
      )}
      <Form
        title="掐指一算"
        runLabel="起一课"
        onRun={() => run()}
        stale={stale}
        sum={res && ran && `${friend ? '朋友起的一课，' : ran.q?.trim() ? `问「${ran.q.trim()}」，` : ''}${mdOf(ran.date)} ${ran.time}`}
        write={<><label className="pro-wide">想问什么（选填）<Hint>{`写下来会记在这台设备上${keptParts().includes('own') ? '和你的账号里' : ''}，过后回来点一下准不准。`}</Hint><input ref={box0} type="text" maxLength={40} placeholder="如：面试能不能过、钥匙丢哪了" value={form.q ?? ''} onChange={(e) => setForm({ ...form, q: e.target.value, as: undefined, ...(!e.target.value.trim() && { want: undefined }) })} /></label>{other && form.q && (bodyAsk(form.q) ? <Care who={bodyAsk(form.q)!} q={form.q} /> : helpKind(form.q) ? <CrisisHelp kind={helpKind(form.q)!} /> : form.q.trim().length > 3 && (isUnsure(form.q) || !calc.now?.calm(form.q)) && <Spent soft={!!calc.now && !calc.now.uneasy(form.q)} />) /* 次数用完了照样接得住；认不出的也摆电话（r28j-4、mang3） */}</>}
      >
        <div className="dj-2col pro-wide">
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => setForm({ ...form, date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <Bad at={at('time')}><label>时刻<DateBox type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /><TimeZh t={form.time} /></label></Bad>
        </div>
        <p className="dj-lead pro-wide">{tidy(`按${phoneZone()}。${form.time >= '23' ? '这一课按《鳌头通书》，23 点到 0 点仍算当天；今日页的时辰盘从 23 点起算明天的子时，是另一种算法。0 点以前问什么都是同一课，过了 0 点再问才会变。' : '同一个时辰里，问什么都是同一课；换个时辰再问才会变。'}`)}</p>
      </Form>
      {stale && <p className="dj-lead" role="status">{tidy('上一次的结果收起来了，再点「起一课」看新的。')}</p>}
      <Live say={g && !stale ? `落在${g.name}${ran?.want && ran.q ? `：${answerOf(g.name, ran.q.trim(), ran.want).head}` : ''}` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result" hidden={stale}>
        {help && <CrisisHelp kind={help} {...(help === 'meet' && CAN_MEET.test(ran?.q ?? '') && { head: '可以见，挑白天、人多的地方。', last: true })} lead={help === 'ill' || help === 'harm' ? '这种事别等一课。' : ''} onGo={aboutWork(ran?.q ?? '') ? () => { setHelp(null); setWhich(true); } : !!calc.now?.soft(ran?.q ?? '', help) && (() => run(undefined, true))} go={aboutWork(ran?.q ?? '') ? undefined : '没有危险，接着问'} />}
        {care && <Care who={care} q={ran?.q} tel={!calc.now?.plainAsk(ran?.q ?? '') && !commonAsk(ran?.q ?? '') /* 原话有一点求助样子的，从先问那屏点过来，电话跟着 */} />}
        {which && <WhichKind key={ran?.q} q={ran?.q?.trim() ?? ''} near={asked || !calc.now || calc.now.tense(ran?.q ?? '')} ready={calc.now?.readyFor(ran?.q ?? '') ?? []} onPick={(x) => (hurtBy(ran?.q ?? '') ? (setWhich(false), setCare('kin')) /* 问的是人伤着了能不能好：点了平常的也不起课（D-0047 第 241 条） */ : run(x))} onBody={(x) => { setWhich(false); setCare(x); }} onEdit={() => { setWhich(false); box0.current?.focus(); }} />}
        {dream && <div className="go-rows">
          {calc.now?.uneasy(dream) ? <PhoneLine lead={REAL} only={/./} /> : <HelpLine />}
          <p>{tidy('写的是做的梦，到解梦里查，老书一样一样有说法。')}</p>
          <a href={`#/tuisuan/jiemeng?${heldQ(dream)}`}>去解梦查<span className="go" aria-hidden="true"> ›</span></a>
          <button type="button" onClick={() => { setDream(''); setWhich(true); }}>想问别的事<span className="go" aria-hidden="true"> ›</span></button>
        </div>}
        {res && g && ran && (() => {
          const r = READ[g.name], q = ran.q?.trim() ?? '', by = ran.as ? calc.now!.aim(q, ran.as) : q, a = answerOf(g.name, by, ran.want);
          const rest: [string, string, string][] = [['ok', '办事', r.ban], ['find', '找东西', r.zhao], ['wait', '等人', r.deng], ['money', '求财', r.cai]];
          const share = `${g.name}：${a.head}`, unpicked = /^pick/.test(a.topic ?? '') || !!a.loose /* 选哪个、没认出的：这一课没答 */, up = !friend && !!q && a.topic !== 'home' && (asked || !calc.now!.mild(q)) /* 拿不准的号码在答案上面，整句认得的一行小字跟在答案下面：自己打的字一定有一行（D-0047） */;
          return (
            <>
              {!friend && <Spend key={JSON.stringify(ran)} input={ran} free={a.loose && a.kind === 'other'} /* 没认出的不算用过 */ />}
              {up && <PhoneLine lead={asked ? REAL : undefined} only={asked ? /./ : undefined} />}
              <Answer
                tone={a.plain ? 'ping' : r.tone}
                head={a.loose ? a.head : a.thing ? `${g.name}：${a.thing}，${a.head}` : share}
                say={`${friend ? '朋友的结果。' : q ? `你问「${q}」${ran.as && by !== q ? `，按「${ran.as}」看` : ''}。` : ''}${a.say}${again ? `这个时辰你已经起过一课，也是${g.name}，所以是同一课。` : ''}`}
                rows={[
                  ...(q ? [] : rest.map(([, l, t]) => [l, t] as [string, ReactNode])),
                  ['起课时辰', <>{when(res)}<small>{tidy(`${ZHI_HOUR[res.zhi]}，${hourTag(res.zhi)}${ran.time >= '23' ? '；23 点到 0 点仍算当天' : ''}`)}</small></>],
                ]}
              />
              {!friend && a.loose && a.kind !== 'day' && <div className="dj-chips no-print" style={{ marginTop: 0 }} role="group" aria-label="最像哪一样"><span>最像哪一样</span>{calc.now!.readyFor(q).slice(0, 4).map((x) => <button key={x} type="button" onClick={() => run(x)}>{x}</button>)}</div>}
              {!friend && a.ask && <div className="dj-chips xl-want no-print" role="group" aria-label="你盼的是哪一样"><span>你盼的是？</span>{calc.now!.WANTS.map(([w, l]) => <button key={w} type="button" aria-pressed={ran.want === w} onClick={() => choose(w, answerOf(g.name, by, w).head)}>{l.length > 5 ? <><span className="alm-nw">{l.slice(0, 4)}</span><wbr /><span className="alm-nw">{l.slice(4)}</span></> : l}</button>)}</div>}
              {(friend ? form.q?.trim() : q && !up) && <div style={{ margin: '-16px 0' }}><HelpLine loud={a.topic === 'home' || (!friend && !calc.now!.whole(q) && !commonAsk(q) && !calc.now!.waitsPaper(q))} /></div>}{/* 紧跟在答案卡下面，不夹在表单和答案中间 */}
              <Todo items={[a.kind === 'other' && !a.topic && !a.loose ? r.todo : a.kind === 'day' ? <>想挑哪一天，<a className="dj-inline" href="#/pick">去选日子</a></> : '', ...calc.now!.askTodo(g.name, by, a.kind, ran.want), q && a.kind === 'money' && !a.topic && /往/.test(r.cai) ? <small>{tidy(['说的是往哪边去找；坐哪边、朝哪边，看', <a key="c" className="dj-inline" href="#/today">今日的财神方位</a>])}</small> : '']} />
              {(ran.as ?? q) === '有没有回信' && <Missing />}
              {!friend && q && !unpicked /* 没答的不问准不准 */ && <ResultDay key={`${q}${ran.date}${ran.time}`} q={q} today={phoneNow().date} onSet={(d) => { const x = readAsks().find((y) => y.q === q && y.date === ran.date && y.time === ran.time); if (x) setAsks(askLater(x, d)); }} />}
              {!friend && <ShareBar tool="小六壬" path={`xiaoliuren?from=1&d=${ran.date}&t=${ran.time}`} big={unpicked ? `${g.name}：${GIST[g.name]}` : share} lines={[...(q && !askPrivate(q) /* 私话不印在发出去的图上（r28i-2） */ ? [`问：${ran.as ?? q}${a.ask && ran.want ? `（${calc.now!.WANTS.find(([w]) => w === ran.want)![1]}）` : ''}`] : []), ...(q && unpicked ? [] /* 「没认出」「一课答不了」「换个问法」是对问的人说的，不发出去 */ : [a.say]), whenLine(res, ran.date, phoneNow().date)]} />}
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
      {!!form.q?.trim() && (stale || (!res && !which)) && !calc.now?.whole(form.q) && <HelpLine /> /* 有结果时在结论上面，先问哪一类时在问句下面（r28j） */}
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
