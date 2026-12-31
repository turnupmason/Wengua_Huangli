/** 推算「解梦」。 */
import { cutAfter } from '../../../domain/cutAfter';
import { useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { CALENDAR_ONLY } from '../../../domain/flags';
import { Say } from '../../Say';
import { useIme } from '../../ime';
import { tidy,  tidyUser, tidyUserWords,  withGo, toldAs } from '../../tidy';
import { stays } from '../../../services/stays';
import { ZHI } from '../../../domain/ganzhi';
import { fetchDreams } from '../../../services/knowledge';
import { LEFT, LOOSE, STOP, ZG_JIAO, ZHOUGONG_BAIHUA, ZHOUGONG_DATA, approxOf, dreamHeadline, dreamLead, dreamText, fromPinyin, TONGYI, isTaiDream, matchDream, matchZhougong, notChinese, readable, westWord, zgHeavy, zgPlain, type DreamSymbol, type ZhougongEntry } from '../../../domain/dream';
import { shareCard, copyWords } from '../toolShareLazy';
import { CARD_NOTE } from '../../../domain/shareLimit';
import { FEELS, addDream, feelName, readDreams, writeDreams, type FeelId } from '../../../domain/myDreams';
import type { BookItem } from '../../../domain/dreamBook';
import type { DreamDay, MenglinCheck } from '../../../domain/menglin';
import { menglin, useMenglin, type Ml } from './useMenglin';
import { toJian as quickJian } from '../../../domain/jianti';
import { expecting,    useJia } from '../../../services/jia';
import { shareBase } from '../../../domain/shareBase';
import { daysTo } from '../../../services/picked';
import type { ZiLib } from '../../../domain/qiming';
import { lazyRetry } from '../../shell';
import { ZhDate } from '../../JiaParts';
import { Answer,  More,  Tag,  Todo } from '../answer';
import { nowParts,    TrialCtx, Spend, useSaved, useDraft, useReplay,  friendLink, Form, Fetching, useReveal, Live, useBad, Bad, KeepNote } from '../toolKit';
import { cnDate, loadBookTables, qmTables, late, loadLunar } from '../toolBase';
import { backTo } from '../FoldEnd';
import { DateBox } from '../../DateBox';
import { CrisisHelp, HelpLine, PhoneLine, REAL, Spent } from '../../CrisisHelp';
import { qOf } from '../../../domain/held';
import { land } from '../../stay';
import { aboutWork, darkDream, dreamAtOnce, dreamRisk, holding, isCrisis, isDream as saysDream, isSentence } from '../../../domain/qiuzhu';

// 对梦的白话表也是出结果才用：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const hrs = late(() => import('../../../domain/dreamFeel'));
// 认是不是真在出事的分数表也随后下；没到以前写下的先不当梦解，只摆号码（下面的 ran）
const judge = late(() => import('../../../domain/dreamJudge'));

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => loadLunar());
const shuns = late(() => import('../../../services/shun'));
const qm = late(() => import('../../../domain/qiming'));
const part = <P extends object,>(pick: (m: typeof import('./MenglinPart')) => (p: P) => ReactNode) => { const One = lazyRetry(() => import('./MenglinPart').then((m) => pick(m) as ComponentType<P>), undefined, <></>); late(() => One.preload()); return One; };
const MlGande = part((m) => m.MlGande), MlItem = part((m) => m.MlItem), MlRang = part((m) => m.MlRang), MlTop = part((m) => m.MlTop), MlZheng = part((m) => m.MlZheng), MlZhun = part((m) => m.MlZhun), MlZhunAsk = part((m) => m.MlZhunAsk);

// ================= 解梦 =================
/** 《解梦大全》一条拆成页面显示的部分与折起的部分（第五轮 I-12、I-16）；复制文字用同一份（第十轮 I-28）。 */
const westParts = (d: DreamSymbol) => {
  if (CALENDAR_ONLY) return { parts: [], fold: [], keep: [] }; // App 首版包不带解梦：导出的 westKeep、westLine 连同 readable 那串替换一起摇掉（D-0047 交主线 B6）
  // 第十一轮 r40-2、r21-10：丧子、死胎、不孕这几句，孕妇和女生看了难受，梦里也用不上，整句不出
  const parts = cutAfter(readable(d.text), '；。').filter((x) => x && !/失去孩子|死胎|不孕/.test(x));
  const odd = (x: string) => /难产|畸形|圣经|性行为|死亡|衰落|大凶|弗洛伊德|荣格|基督|耶稣|生殖器|性交|性征|性方面|阿尼[玛姆]/.test(x);
  const fold = parts.filter(odd);
  return { parts, fold, keep: fold.length < parts.length ? parts.filter((x) => !odd(x)) : parts };
};
export const westKeep = (d: DreamSymbol) => westParts(d).keep.join('').replace(/[；，]$/, '。');
/** 《解梦大全》那段白话：先露三行，点「看全」展开（第十轮 p21-4、p08-7）。 */
function WestSay({ title, lead, more, children }: { title: string; lead: string; more: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="dj-west">
      <h3 className="dj-h">{tidy(title)}</h3>
      {open ? children : <p className={more ? 'dj-clamp3' : undefined}>{tidy(lead)}</p>}
      {more && <button type="button" className="pro-back" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '收起' : '看全'}</button>}
    </section>
  );
}
/** 只是一串词，不成句（「激情、愤怒、精神」）：前面要说「代表」。 */
const WORDS = /^[^，：]{1,8}(?:、[^，：、]{1,8}){1,}$/;
/** 露出来的那几行：成句的放前面，零碎的词合成「代表……」（《解梦大全》原是一串提要）。 */
export function westLine(d: DreamSymbol, word: string): string {
  const xs = westKeep(d).split(/[；。]/).map((x) => x.trim()).filter(Boolean);
  const long = xs.filter((x) => x.length > 6 && !WORDS.test(x));
  const short = xs.filter((x) => !long.includes(x));
  return `${word}${long.length ? '：' : ''}${[...long, ...(short.length ? [`${long.length ? '也' : ''}代表${short.join('、')}`] : [])].join('；')}。`;
}
/** 吓人的、反复做的梦，才说找人聊、看医生（p21-L2：十一个梦个个都有同一句）。 */
const BAD_DREAM = /噩梦|恶梦|吓|怕|追|杀|死|鬼|血|哭|坠|掉下|摔|淹|困住|逃|老是|总是|天天|连着|睡不[好着]/;
/** 没对上的梦，给几样相近的让人点（都是解得出的）。 */
const NEAR: [RegExp, string[]][] = [[/学|课|教室|班级|高中|初中|作业/, ['上学', '考试', '同学', '老师']], [/公司|办公|开会|加班|客户/, ['上班', '老板', '迟到']], [/屋|房|墙|门|窗|厨房|床|家/, ['房子', '搬家', '过世的亲人']], [/人|朋友|脸/, ['朋友', '吵架', '被人追', '过世的亲人']]];

/** 眼下像是哪一类求助：没写「梦」字的看整句，写了的还要看说现实的那半（六甲盲测）。 */
/** 说好说坏的字眼：像真事的那一屏不出现。 */
const LUCKY = /吉|凶|兆|彩头|[好喜]事|喜气|发财|[财好]运|福气|灾|祸|不祥|老书|顺[利当]/;
const SICK = <PhoneLine lead="不舒服先看医生；忽然加重了别等" only={/急救/} />;
const helpAt = (t: string) => judge.now?.dreamSos(t) ?? null;

/** 梦里被追、躲起来，没有打人、抓人、绑人的：常见的梦，照解。 */
const CHASED = (q: string): boolean => /追|跟踪|尾随|撵|跟着我/.test(q) && !/[打掐踹扇揍绑砍杀摸抓他她骂死]|强|[前老][男女公婆]|爸|妈|我家|关[在着起]/.test(q);
export function DreamTool() {
  // 第十轮 p21-7：从选日子搜「梦见蛇」过来的（#/tuisuan/jiemeng?q=…），把搜的字带进框里
  const [jia] = useJia();
  const saved = useSaved<string>();
  const [draft, setText] = useDraft('jiemeng', saved ?? '');
  const trial = useContext(TrialCtx), locked = !!trial?.spent;
  const fromLink = () => qOf(new URLSearchParams(location.hash.split('?')[1] ?? '')).slice(0, 200) || undefined;
  const friend = !!friendLink() && !!fromLink();
  const [linked, setLinked] = useState(() => (friend || locked ? undefined : fromLink()));
  /** 只看不算次数的：朋友分享来的梦（r38-2）、「我的梦」里的（r21-7）。 */
  const [look, setLook] = useState<'friend' | 'mine' | null>(null);
  const [mine, setMine] = useState(readDreams);
  useEffect(() => { const on = () => setMine(readDreams()); window.addEventListener('storage', on); return () => window.removeEventListener('storage', on); }, []); // 撤回以后重读（Feel.tsx）
  // 从「我的」点「我的梦」来的，停在清单上（p21c-3）
  const myRef = useRef<HTMLElement>(null);
  useEffect(() => { if (/[?&]my=1/.test(location.hash)) land(() => myRef.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [allMine, setAllMine] = useState(false);
  const text = linked ?? draft;
  const [sent, setRan] = useState<string | null>(null), [judged, setJudged] = useState<true | 'net' | null>(null);
  const ran = judge.now ? sent : null, waiting = !!sent && !ran;
  const [all, setAll] = useState<DreamSymbol[] | 'net' | null>(null);
  const [theme, setTheme] = useState('');
  const [find, setFind] = useState(''), ime = useIme(find), seek = ime.q.trim();
  const [attempt, setAttempt] = useState(0);
  const { fail, ok, at } = useBad();
  const [lib, setLib] = useState<ZiLib | 'net' | null>(null);
  const [zg, setZg] = useState<ZhougongEntry[] | 'net' | null>(null);
  const [baihua, setBaihua] = useState<Record<string, string>>({});
  const [dreamOn, setDreamDate] = useState<string>(), dreamDate = dreamOn ?? nowParts().date; // 没改过的一直是今天：昨晚开着没关，早上记的不会落在昨天
  const [shared, setShared] = useState('');
  const [zhun, setZhun] = useState<number[]>([]);
  /** 拿不准的梦，他点的醒来是什么感觉。 */
  const [felt, setFelt] = useState<{ q: string; f: FeelId } | null>(null);
  const [pick, setPick] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  const othersIn = Array.isArray(all) && Array.isArray(zg);
  const { ml, want, fill, late } = useMenglin(loadVersion, othersIn);
  useEffect(() => {
    // 三本书分别返回（《梦林玄解》见 useMenglin）。退出或重试时，旧请求不能更新新一轮结果。
    let live = true;
    setAll(null);
    setZg(null);
    fetchDreams().then(
      data => { if (live) setAll(data); },
      () => { if (live) setAll('net'); },
    );
    Promise.all([loadBookTables([ZHOUGONG_DATA, ZHOUGONG_BAIHUA]), hrs.get()]).then(
      ([t]) => {
        if (!live) return;
        setZg((t['B097-zhougong.json'] as { entries: ZhougongEntry[] }).entries);
        setBaihua((t['B097-zhougong-baihua.json'] as { baihua: Record<string, string> }).baihua);
      },
      () => { if (live) setZg('net'); },
    );
    return () => { live = false; };
  }, [loadVersion]);
  useEffect(() => { if (waiting) judge.get().then(() => setJudged(true), () => setJudged('net')); }, [waiting, attempt]);
  const list = Array.isArray(all) ? all : [];
  const themes = [...new Set(list.map((d) => d.theme).filter(Boolean))];
  // 繁体描述先转简体再匹配；字库第一次点「解梦」时才取，取不到就按原文匹配。
  // 看得出是繁体的先取字库、等它到了再说；其余的等老书那几句到了再取，不和它们抢（第十一轮：慢网上多等半秒）
  const fan = !!ran && quickJian(ran) !== ran;
  const booksIn = othersIn && !!ml && ml !== 'net';
  const softIn = booksIn && ((ml as Ml).soft || late.net);
  useEffect(() => {
    if (!ran || (lib && lib !== 'net') || !(fan || softIn)) return;
    let live = true;
    Promise.all([qmTables(), qm.get()]).then(([x, m]) => { if (live) setLib(m.ziLib(x['qiming-zi.json'])); }, () => { if (live) setLib('net'); });
    return () => { live = false; };
  }, [ran, attempt, fan, softIn]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第八轮 P4（z7-T4）：「怀孕时梦见……」的「怀孕时」是做梦时的处境，不当梦的内容
  const whole = ran && hrs.now ? ((t) => hrs.now!.dreamWhole(t, judge.now!.dreamHalf(t), mine.filter((x) => x.q !== ran).map((x) => x.q)))(lib && lib !== 'net' ? qm.now!.toJian(lib, ran) : ran) : '';
  // 第十一轮 r28-1：写的不是梦、是眼下看病或不想活的事，不解梦，只给求助的话（不扣次数、没有分享）

  // 人就在解梦页，写什么都照梦解（D-0047 第 267 条起，以前先问一声「是梦里的事吗」）；像真事的（near）号码在最上头、只说中性的，点「只是梦」再看老书
  const [isDream, setIsDream] = useState('');
  /** 点了「是工作、写稿的事」：这里答不了，指到别处。 */
  const [work, setWork] = useState('');
  /** 出了求助卡、又说是梦里的：只说中性的，不翻老书、不记。 */
  const [soft, setSoft] = useState('');
  /** 点过「只是梦」才看的：上面留着电话，不自动存、不算次数（mang5a）。 */
  const [asked, setAsked] = useState('');
  /** 短短几个字的梦，第一下就解；说的是险情的，上面照样留着电话（mang5c）。 */
  const once = !!ran && dreamAtOnce(ran), first = !!ran && isDream !== ran && work !== ran;
  const sos0 = ran && !once && first ? helpAt(ran) : null, /** 小手术、牙疼、普通发烧：照常答，底下一行小字 */ sick = sos0 === 'doctor', sos = sick ? null : sos0;
  /** 「不喘气了」几个字的：先给急救卡，下面照样解 */
  const brief = sos === 'cpr' && !!ran && ran.trim().length < 8 && !saysDream(ran);
  /** 写的是在问一件事（「明天能不能搬家」），不是梦。 */
  const frame = (first && !once && !sos && look !== 'mine' && !saysDream(ran) && (holding(ran) /* 「我撑得过这个冬天吗」不解成梦见冬天 */ || /[？?吗呢嘛]|哪|几[点号]|什么时候|怎么|多少|([\u4e00-\u9fff])[不没]\1/.test(ran) && judge.now!.askFrame(ran))) || (!!ran && work === ran);
  const near0 = first && !once && !sos0 && !frame && look !== 'mine' && judge.now!.nearDream(ran), /* 拿不准、可说得像梦里的情节：照解，不说吉凶，求助那行在解的底下 */ mid = near0 && judge.now!.likelyDream(ran), near = near0 && !mid, risky = near0 || asked === ran || (once && dreamRisk(ran!)) || brief;
  const english = !!ran && (notChinese(ran) || (!!sos && !brief) || frame || soft === ran /* 不用取书，网断了也马上有话 */);
  // 第十轮 p08-6：一个梦里有几样（照镜子、剪头发），列成小按钮，点哪个只看哪个
  const themesAll = ran && hrs.now ? hrs.now!.dreamThemes(whole, 5) : [], themes0 = english ? [] : themesAll;
  const parts = [...themes0]
    .sort((a, b) => a.at - b.at)
    .map((t) => ({ label: t.word, q: `梦见${t.hit}`, seen: [t] }))
    .concat(ran && !english ? [...new Set(matchDream(list, whole).map((d) => westWord(d.name, whole)).filter((w) => w.length > 1 && !themes0.some((t) => t.hit.includes(w) || t.word.includes(w) || w.includes(t.hit) || ((i, j) => i >= 0 && j >= 0 && j < i + t.hit.length && i < j + w.length)(whole.indexOf(t.hit), whole.indexOf(w)) /* f30-5：字重着的（手机丢了的「丢了」）不再单列 */ || (/掉|坠|摔/.test(t.word) && /^(掉下|坠落|跌落|摔下|往下掉)$/.test(w)))))].map((w) => ({ label: w, q: `梦见${w}`, seen: hrs.now!.dreamThemes(`梦见${w}`) })) : [])
    .slice(0, 5);
  const one = parts.length > 1 ? parts.find((x) => x.label === pick) : undefined;
  const q = one?.q ?? whole;
  const hits = ran && !english ? matchDream(list, q) : [];
  // 2026-12-18 创始人：《梦林玄解》是主要依据，先列它的原文和白话
  const mlData = ml && ml !== 'net' ? ml : null;
  // 第九轮回归（v13-B1 及 T1 七句）：标题说的情形对得上的才上大字、排前面；都对不上时大字照周公书的规则（多半说「没有对得上的」）
  const seen = one?.seen ?? themes0.slice(0, 2);
  const tai = !!ran && isTaiDream(q);
  /** 三样一起出：对上的条目、好坏、那两行；多几个字的（很大的鱼）照单写那样东西的（oldOf）。oldQ：拿去对书的字。 */
  const { ml: { hits: mlHits, head: top }, zg: zgHits, old, q: oldQ } = ran && !english && hrs.now ? hrs.now!.oldOf(q, seen, mlData?.entries ?? [], Array.isArray(zg) ? zg : [], baihua, tai) : { ml: { hits: [], head: undefined }, zg: [], old: { tone: '' as const, good: '', say: '', bare: undefined }, q };
  const zhHits = ran && !english && mlData?.more ? menglin.now!.matchMenglin(mlData.more.zheng, q, 6).filter((z) => menglin.now!.mlFit(z, q) && !hrs.now?.against(q, { ...z, jx: '看情形' })) : [];
  const wantIds = [...mlHits, ...zhHits].map((e) => e.id).join();
  useEffect(() => { if (wantIds && mlData?.soft) want(wantIds.split(',')); }, [wantIds, mlData?.soft]); // eslint-disable-line react-hooks/exhaustive-deps
  // 甘德图按做梦那天的季节（按节气）、二分二至、日干支断
  const day = ((): (DreamDay & { when: string }) | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dreamDate);
    if (!calc.now || !m || +m[1] < 1901 || +m[1] > 2099) return null;
    const l = calc.now.Solar.fromYmd(+m[1], +m[2], +m[3]).getLunar();
    const season = (['春', '夏', '秋', '冬'] as const)[Math.floor(((ZHI.indexOf(l.getMonthZhiExact()) + 10) % 12) / 3)];
    const term = l.getJieQi();
    return { season, term, gan: l.getDayGan(), zhi: l.getDayZhi(), when: `${season}季${term ? `、${term}` : ''}、${l.getDayInGanZhi()}日` };
  })();
  const gdHits = ran && !english && mlData?.more && day ? menglin.now!.matchGande(mlData.more.gande, q, day) : [];
  const zhunStopped = !!mlData && menglin.now!.zhunStop(zhun.map((i) => mlData.check?.[i]).filter((c): c is MenglinCheck => !!c));
  const ready = !!ran && !english && booksIn && !(fan && !lib);
  // 第十轮 I-07：只沾到一个字的句子不算「最贴近」，另折起来、不进总评
  const zgClose = zgHits.filter((e) => !LOOSE.has(e));
  // 第十轮 I-28：借来的「情人」条，总评里写用户说的「前任」，不写「情人」
  // 编辑梦境或后台预取失败时不抢焦点，提交后才定位到提示或结果。
  const failed = all === 'net' || zg === 'net' || ml === 'net';
  const loading = !failed && (!booksIn || (fan && !lib));
  const box = useReveal(attempt && (ready || english || failed) ? attempt : null);
  // 第五轮 I-12、I-16：吓人的旧说（婚礼「大凶……死亡」）和学派、宗教的说法（弗洛伊德、基督徒）折起来，点开才看
  const card = (d: DreamSymbol, noTheme?: boolean) => {
    const { parts, fold } = westParts(d);
    return (
      <li key={d.name}>
        <b>{tidy(["梦见", d.name])}</b>
        {d.theme && !noTheme && <small className="dj-by">{tidy([" ", d.theme])}</small>}
        <p>{tidy(westKeep(d))}</p>
        {fold.length > 0 && fold.length < parts.length && ( // 2026-12-17：没有要折起的也挂了一个点开是空的折叠
          <details className="dj-about">
            <summary>{tidy("另一些说法（旧传说、学派或宗教的看法）")}</summary>
            {((t: string) => t.length <= 6 ? `旧说还认为它预示${t}，不必当真。` /* 只剩「死亡」两个字时说成一句话 */ : <>{t}。{/死亡|衰落|大凶/.test(t) && <small className="dj-by">{tidy("（一种旧说，不必当真）")}</small>}</>)(fold.join('').replace(/^书中又说，/, '').replace(/[；，、。\s]+$/, ''))}
          </details>
        )}
      </li>
    );
  };
  const approx = ran ? approxOf(q) : [];
  const borrowed = new Set(approx.map(([, v]) => v));
  // 第八轮 P4：梦见过世的亲人，凶句一律收起（zgHeavy）
  const heavy = (e: ZhougongEntry) => zgHeavy(e, whole);
  // 2026-12-16 第二轮：原书错字直接按改正的字显示，不在页面上说校读（校读记录在 dream.ts ZG_JIAO）
  const juOf = (e: ZhougongEntry) => (ZG_JIAO[e.ju] ? e.ju.replace(ZG_JIAO[e.ju][0], ZG_JIAO[e.ju][1]) : e.ju);
  // 第十轮 p21-3、p01-1：解梦里不出红标，凶句说「老书说凶」
  const zgLi = (e: ZhougongEntry) => (
    <li key={`${e.line}${e.ju}`}>
      <b>{tidy(juOf(e))}</b> <Tag tone={e.jx === '吉' ? 'ji' : 'ping'}>{`老书说${e.jx}`}</Tag>
      <p>{tidy(zgPlain(e, baihua))}</p>
    </li>
  );
  const zgShort = (e: ZhougongEntry) => {
    const t = zgPlain(e, baihua);
    const m = /^梦见[^，]+，/.exec(t);
    return (m && !t.slice(m[0].length).includes('梦见') ? t.slice(m[0].length) : t).replace(/。$/, '');
  };
  const westHits = hits.filter((d) => !borrowed.has(d.name));
  const westNames = [...westHits.map((d) => d.name), ...(borrowed.has('情人') ? ['旧情人'] : [])];
  // 第八轮 P4：意思也对得上（盖掉对上的字后剩字不超过一个）的才算说到了这个梦
  const bald = /发/.test(q) && /掉|脱|秃|落/.test(q); // 「头秃发落」说的就是掉头发，不算沾到几个字（r21-30-6）
  const zgFit = zgClose.filter((e) => (LEFT.get(e) ?? 9) <= 1 || (bald && /头秃|发落/.test(e.ju)));
  /** 头两句白话还没到，「老书怎么说」要用到它：先说正在翻，到了再写，免得说了又改。 */
  const oldWait = !mlData?.soft && mlHits.some((e) => menglin.now!.mlFit(e, oldQ) && (e.jx === '吉' || e.jx === '平'));
  /** 大字：先说常见的梦多半和什么有关（dreamPlain.ts），用用户自己的词；不在那张表里的，才看老书和《解梦大全》。 */
  const head0 = seen.length ? `${hrs.now!.dreamHead(q, seen, ran!)}：${seen[0].t.head}`
    : top && hrs.now?.mlWord(top, q) ? `梦见${hrs.now!.mlWord(top, q)}：${top.jx === '吉' ? '老书说是好兆头' : top.jx === '平' ? '平常的梦' : '不用怕，平常心看'}`
      : dreamHeadline({ lead: tai ? null : dreamLead(zgHits, q), tai, close: zgClose.length, west: westHits, qingren: borrowed.has('情人'), q, short: zgShort });
  /** 记进「我的梦」、朋友打开时说的那一句（合起来看的）。 */
  const west1 = westHits.find((d) => westWord(d.name, q)) ?? westHits[0];
  /** 沾得上边的才给例子；一点不沾的不摆「蛇、水、掉牙」（第十二次外人盲测乙）。 */
  const near1 = ran && NEAR.find(([re]) => re.test(ran));
  const example = q.includes('做饭') ? '我在学校里考试' : '我妈在厨房做饭';
  const say = seen.length ? hrs.now!.themeSay(seen)
    : west1 ? `《解梦大全》里说到「${westWord(west1.name, q) || west1.name}」${((x) => (WORDS.test(x) ? `，说它代表${x}` : `：${x}`))(westKeep(west1).split(/[；。]/)[0])}。多半反映你最近的心事，不是预告。`
      : top || zgFit.length ? '梦多和白天的经历、心情有关，不是预告。'
        : `没对上你写的梦。写一句「谁、在哪儿、在做什么」，比如「${example}」；也可以在下面按类别浏览。`;
  /** 对上了（常见的梦、老书、《解梦大全》任一样）：没对上的不算用掉免费次数，也不出分享（第五轮 D-11、第十轮 p13-9）。 */
  const found = seen.length > 0 || !!top || zgFit.length > 0 || westNames.length > 0;
  /** f30-5：下面说「没对上」时，大字也说没对上，不一句「多和心事有关」一句「没对上」。 */
  const head = found ? head0 : '这个梦：换个写法再看';
  /** 只认出一个泛泛的词、只有《解梦大全》一句的，不算用掉一个（r21-6）。 */
  const worth = seen.length > 0 || !!top || zgFit.length > 0;
  /** 记进「我的梦」、朋友打开时说的那一句（合起来看的）。 */
  const headAll0 = one ? `梦见${hrs.now!.dreamTitle(whole, themes0.slice(0, 2), ran!) || ran}：${themes0[0]?.t.head ?? '多和心事有关'}` : head;
  /** 写了、没单独说法的几样：说一声，免得以为没看完。 */
  const seenWords = ran && ready ? [...themes0.map((t) => t.hit), ...matchDream(list, whole).map((d) => westWord(d.name, whole)), ...Object.keys(TONGYI).filter((k) => whole.includes(k)), ...STOP.filter((k) => whole.includes(k)) /* f30-5：马上、结果这类整词跳过的，不报「书里没有」 */, ...menglin.now!.matchMenglin(mlData!.entries, whole, 30).flatMap((e) => menglin.now!.mlHitKeys(e, whole))] : [];
  const missed = found && ready ? hrs.now!.dreamMissed(whole, seenWords) : [];
  /** 每样都认得、没说眼下的事、也不是先问过才来的：底下不摆求助那行。别的都摆，带着号码（盲测九甲：点了「只是梦」以后一个号码都没有）。 */
  const known = found && !hrs.now!.moodOnly(themes0) && isDream !== ran && judge.now!.wholeDream(ran!, (w) => seenWords.includes(w));
  const gone = !!themes0[0]?.word.startsWith('过世的');
  /** 「老是、总是」对书时已去掉（dreamText），这里从原话里看。 */
  const scary = BAD_DREAM.test(whole) || /老是|总是|天天|连着/.test(ran ?? '');
  /** 梦见不想活、跳楼一类：只说安慰的话和求助电话，不列老书、不出分享（r28-1）。 */
  const quiet = !!themes0[0] && isCrisis(themes0[0].hit);
  /** 梦里挨打、被关、有声音叫人去死：只给中性的一句和求助那行，不算好坏、不分享、不记（r28j-3）；书里的原文照列。 */
  const dark0 = ran && !english && !quiet ? darkDream(ran) : null, chased = !!ran && CHASED(ran), dark = (dark0 === 'life' && gone) || (dark0 === 'harm' && chased) ? null /* 过世的亲人叫跟着走，另有一段说法；被追、躲起来是常见的梦，照解 */ : dark0;
  /** 吓人、受伤的梦（弹过求助卡点「接着解」的也是）照书列那几样（mayList）；寻死、被侵犯的不列，列不出的也只叫人缓一缓。 */
  const hardSay = '梦多和白天的经历、心情有关，不是预告，也不是你做错了什么。', soothed = !!ran && soft === ran, mayList = !!ran && darkDream(ran) !== 'life' && !themesAll.some((x) => isCrisis(x.hit)) && !/奸|强[暴上]|侵|猥|非礼|性/.test(ran);
  /** 像险情的，电话在标题上面。 */
  const phoneUp = !!ran && !sos0 && !quiet && asked !== ran && !near && look !== 'friend' && !mid && (!!dark || risky || judge.now!.halfAwake(ran) || (!known && !judge.now!.softDream(ran) && !judge.now!.onlyDream(ran)));
  /** 整句每一段都认得、不像真事的，才替他说整句；其余照书一样一样说（dreamBook.ts），再问一句醒来是什么感觉。只打了「嗯嗯啊」的不算梦。 */
  const book = ((b0) => { const b = b0 && dark ? { all: b0.all.filter((x) => x.row.kind !== 'P'), list: b0.list.filter((x) => x.row.kind !== 'P') } /* 梦里挨了他打，不说「梦见我爸：依靠」 */ : b0; return b && !b.list.length && (dark || soothed) ? null : b; })((ready || (soothed && hrs.now)) && !quiet && (dark || soothed ? mayList : near || !hrs.now!.dreamSure(ran!, whole, themes0.slice(0, 2))) && (found || /[\u4e00-\u9fff]{2}/.test(whole.replace(/梦[见到]|[嗯啊哦呃额哈呀嘛吧哎唉]/g, ''))) ? hrs.now!.bookSay(whole, themesAll, ran!) : null), ask = !!book && look !== 'friend';
  const feel = ask ? (felt?.q === ran ? felt.f : (mine.find((x) => x.q === ran && x.feel)?.feel as FeelId | undefined) || hrs.now!.feelSaid(ran!)) : '';
  const ans = ask && feel ? hrs.now!.feelSay(feel, whole) : null;
  /** 点开一样看原文：《解梦大全》那一条，《周公解梦》正好说它的几句（像真事的、过世的亲人不摆）。 */
  const bookOpen = ({ row, label }: BookItem) => {
    const d = list.find((x) => x.name === row.key), it = label.replace(/^没有/, '');
    const zs = near0 || dark || soothed || !Array.isArray(zg) ? [] : [...new Set([...(row.key[0] === '@' ? zg.filter((e) => e.ju.includes(row.key.slice(1))) : []), ...matchZhougong(zg, `梦见${it}`).filter((e) => !LOOSE.has(e) && (LEFT.get(e) ?? 9) <= 1)])].filter((e) => !heavy(e) && !(gone && e.jx === '凶')).slice(0, 3);
    return d || zs.length ? <ul className="dj-cards">{d && card(d)}{zs.map(zgLi)}</ul> : null;
  };
  const bookRows = (l: BookItem[]) => l.map((x) => ((body) => { const line = <span><b>{tidyUserWords(`梦见${x.label}：`)}</b>{tidyUserWords(x.say)}</span>; return body ? <details key={x.label} className="dj-more2 dj-print-open"><summary>{line}</summary><div className="dj-more2-body">{body}</div></details> : <p key={x.label}>{line}</p>; })(bookOpen(x)));
  const bookRest = book ? book.all.filter((x, i, a) => !book.list.some((y) => y.label === x.label || y.row.key === x.row.key) && a.findIndex((y) => y.label === x.label) === i) : [];
  const bookLines = book?.list.map((x) => `梦见${x.label}：${x.say}。`) ?? [];
  /** 头一屏：照书列的几样，再问醒来的感觉；求助卡后面「接着解」也用它。 */
  const bookView = book && <>
    <section className={`dj-ans dj-dream-book${book.list.length ? '' : ' dj-nohit'}`}>
      <p className="dj-ans-head">{tidy(hrs.now!.bookHead(book.list.length))}</p>
      {book.list.length ? bookRows(book.list) : <p className="dj-basis">{tidy('上面那句还在，直接改就行；也可以在下面按类别找。')}</p>}
    </section>
    {ask && <section className="dj-feel">
      <h3 id="dj-feel-h">醒来是什么感觉？</h3>
      <div role="group" aria-labelledby="dj-feel-h">{FEELS.map(([k, w]) => <button key={k} type="button" aria-pressed={feel === k} onClick={() => setFeel(k)}>{w}</button>)}</div>
      <div role="status">{ans && <><p><b>{tidyUserWords(`${ans.head}。`)}</b>{tidyUserWords(ans.say)}</p><p>{tidyUserWords(`可以这样做：${ans.todo}`)}</p></>}</div>
    </section>}
    {!!book.list.length && <p className="dj-basis">{tidy(`意思取自《解梦大全》《周公解梦》${book.list.some(bookOpen) ? '，点开一样就看原文' : ''}。`)}</p>}
  </>;
  const headAll = book ? (book.list.length ? `梦里有${book.list.map((x) => x.label).join('、')}` : hrs.now!.bookHead(0)) : headAll0;
  // 第十轮 p21-10：图上最大的字是结论，梦本身放小字；说得重的旧说不带
  /** 复制文字里的链接：带上「掉牙」这样几个字，朋友打开先看到这一条，再写自己的（r38-2）；不带原话。 */
  const shareUrl = () => { const w = seen.length ? hrs.now!.themeTitle(seen) : ''; return `${shareBase()}#/tuisuan/jiemeng${w && hrs.now!.dreamThemes(`梦见${w}`)[0]?.t === seen[0].t ? `?from=1&q=${encodeURIComponent(w)}` : ''}`; };
  const shareLines = (s = say) => [s, ...(oldWait || old.tone === '' ? [] /* 第十一轮 r21-3：老书没说到的，不把自己的话安到老书头上 */ : [`老书：${old.good.replace(/^老书/, '')}${/往下点开|没有说到/.test(old.say) ? '' : `。${old.say}`}`])];
  // 《梦林玄解》：说得温和、对得上的摆出来；说得重的和只沾到字的各收一折（第十轮 p01-1、p03-12、p39-3、p19-5）
  const mlOpen = hrs.now?.mlShow(oldQ, seen, mlHits) ?? [];
  const mlFold = mlHits.filter((e) => menglin.now!.mlFit(e, oldQ) && !mlOpen.includes(e));
  const zgFold = zgFit.filter((e) => e.jx === '凶' || heavy(e));
  const zgOpen = zgFit.filter((e) => !zgFold.includes(e));
  const saysIt = (e: Parameters<typeof import('../../../domain/dreamPlain').saysOf>[0]) => !old.bare || hrs.now!.saysOf(e, old.bare, oldQ);
  const mlFar = mlHits.filter((e) => !menglin.now!.mlFit(e, oldQ) && saysIt(e));
  const zgFar = zgHits.filter((e) => !zgFit.includes(e) && saysIt(e));
  const foldMore = ready && mlData?.soft && mlFold.length + zgFold.length > 0 && (
    <More title={`老书的原话（旧时说得重，${mlFold.length + zgFold.length} 条）`}>
      <p>{tidy('几百年前的人常拿梦说生死、官司，写的是那时候的担心，不是说你家要出事。当老话看就好。')}</p>
      <ul className="dj-cards">{mlFold.map((e) => <MlItem key={e.id} e={fill(e)} />)}{zgFold.map(zgLi)}</ul>
    </More>
  );
  const farMore = ready && mlData?.soft && old.bare /* 只沾到几个字、说的是别的梦的，不列 */ && mlFar.length + zgFar.length > 0 && (
    <More title={`老书里说「${old.bare}」的${mlOpen.length + mlFold.length + zgFit.length ? '另外 ' : ' '}${mlFar.length + zgFar.length} 条`}>
      <ul className="dj-cards">{mlFar.map((e) => <MlItem key={e.id} e={fill(e)} />)}{zgFar.map(zgLi)}</ul>
    </More>
  );
  const zgMore = ready && zgOpen.length > 0 && (
    <More title={`《周公解梦》对上的 ${zgOpen.length} 句`}>
      <p>{tidy('旧时民间梦书，一句七个字：前半是梦里的景象，后半是它预示的事。')}</p>
      {tai && !zgHits.some((e) => e.ju.includes('妻有孕')) && <p>{tidy('自己梦见怀孕、生孩子，这本书只有「妻有孕」一句，说的是丈夫梦见妻子怀孕。孕期、备孕时做这类梦很常见。')}</p>}
      <ul className="dj-cards">{zgOpen.map(zgLi)}</ul>
    </More>
  );
  const qingrenSay = '你最近的感情状态、心里放不下的事有关';
  const westLead = [...westHits].sort((a, b) => Number(!westWord(a.name, q)) - Number(!westWord(b.name, q))).map((d, i, a) => { const w = westWord(d.name, q); return westLine(d, w && a.findIndex((x) => westWord(x.name, q) === w) === i ? w : d.name); }).join('');
  const westTitle = `《解梦大全》怎么看${westNames.slice(0, 3).join('、')}${westNames.length > 3 ? '等' : ''}`;
  const westBody = ready && (westHits.length > 0 || borrowed.size > 0) && (
    <>
      <p>{tidy('美国人编的当代解梦书，不讲吉凶，讲梦里的东西代表你心里的什么。看的时候想想三样：梦里的东西、做梦时的心情、你最近的处境。')}</p>
      {/* 第五轮 I-15：「前任」「复合」借的是同一条，合成一句；第六轮 I-28：借来的原条说的是别的事，不列 */}
      {[...borrowed].map((v) => <p key={v}>{tidy(`${approx.filter(([, x]) => x === v).map(([k]) => `「${k}」`).join('')}按相近的「${v}」看${v === '情人' ? `：梦见旧情人，多半和${qingrenSay}` : ''}。`)}</p>)}
      {westHits.length > 0 && <ul className="dj-cards">{westHits.map((d) => card(d))}</ul>}
    </>
  );
  // 上面已经有白话的，这本书的零碎词条收起来，点开才看（第十一轮 r21-4、r40-2：孕妇梦见生孩子，摆出来的是「失去孩子的父母」）
  const westMore = westBody && (seen.length ? <More title={westTitle}>{westBody}</More> : (
    <WestSay
      key={q}
      title={westTitle}
      lead={west1 ? westLead : `多半和${qingrenSay}。`}
      more={!west1 || westHits.length > 1 || westLead.length > 56 || westParts(west1).fold.length > 0}
    >
      {westBody}
    </WestSay>
  ));
  const go = () => {
    setShared('');
    setPick('');
    // 自查勾了书里说不必占的：不解梦（也不算用掉免费次数），把结论亮给他看
    if (zhunStopped) {
      setRan(null);
      ok();
      return requestAnimationFrame(() => {
        const a = document.getElementById('dj-zhun-a');
        a?.closest('details')?.setAttribute('open', ''); // 收在「选填」里，先打开
        a?.focus();
      });
    }
    const t = fromPinyin(text.trim());
    // 校验不过：旧结果收掉，错话写在输入框下面（不滚到结果区）
    if (!t || (notChinese(t) && !isSentence(t) /* 一整句英文的先问是不是梦，不只回一句「请用中文」 */)) {
      setRan(null);
      return fail('text', t ? '目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。' : '先写下梦里有什么。');
    }
    ok();
    show(t, null);
  };
  /** 点了哪种感觉：先前记下过的（回来再看的、手动记的），一起改过来。 */
  const setFeel = (f: FeelId) => { setShared(''); setFelt({ q: ran!, f }); const l = readDreams(); if (l.some((x) => x.q === ran && x.head)) setMine(writeDreams(l.map((x) => (x.q === ran && x.head ? { ...x, head: headAll, feel: f } : x)))); };
  const show = (t: string, by: typeof look) => {
    setLook(by);
    setAttempt((n) => n + 1);
    setRan(t);
    if (failed) setLoadVersion((v) => v + 1); // 先前没取到，再点「解梦」就是重试
  };
  /** 说了是梦：补上「梦见」再解，记下来、回来看都不再问一遍。 */
  const asDream = () => { const t = saysDream(ran!) ? ran! : `梦见${ran}`, k = helpAt(ran!); if (k || near) setAsked(t); if (k && !/^(?:trap|water|fire|gas|ill|bleed|poison|lost|vet|doctor|money)$/.test(k) && !judge.now!.soft(ran!, k) /* 凭口气弹的，照常解 */) setSoft(t); setIsDream(t); setLinked(undefined); setText(t); show(t, look); };
  /** 不是梦的，指到别处；原话不带过去。 */
  const elsewhere = <><a href="#/pick">想问哪天办，去选日子<span className="go" aria-hidden="true"> ›</span></a><a href="#/tuisuan/xiaoliuren">想问顺不顺，去小六壬<span className="go" aria-hidden="true"> ›</span></a></>;
  /** 只记着，不解（r21）：不算次数。空的、不是中文的、求助的话照「解梦」那条路说。 */
  const [kept, setKept] = useState('');
  /** sure：像求助的那屏上点的，照记，不配话。 */
  const keepOnly = (sure?: true): void => {
    const t = text.trim();
    if (!hrs.now || !judge.now) return void Promise.all([hrs.get(), judge.get()]).then(() => keepOnly(sure), () => setKept('还没记上：网断了或太慢，连上网再点一次。'));
    if (!t || notChinese(t) || (!sure && (helpAt(t) || (!dreamAtOnce(t) && judge.now.nearDream(t)) || hrs.now!.dreamThemes(dreamText(t)).some((x) => isCrisis(x.hit))))) return void go();
    ok();
    const l = readDreams(), was = hrs.now!.lastSame(l, t, dreamDate);
    if (!l.some((x) => x.q === t && x.date === dreamDate)) setMine(writeDreams(addDream(l, { q: t, date: dreamDate, head: '' })));
    if (sure) return setKept('记下了，在下面「我的梦」里。'); // 电话那屏留着
    setRan(null);
    setLinked(undefined);
    setText('');
    setKept(`记下了，在下面「我的梦」里。${was ? hrs.now!.lastSay(was, dreamDate, shuns.now?.readShuns()[was.date]?.v) : ''}`);
  };
  const keepBtn = !locked && look !== 'mine' && !mine.some((x) => x.q === ran && x.date === dreamDate) && <p className="no-print" style={{ margin: 0 }}><button type="button" className="dj-inline" style={{ minHeight: 44 }} onClick={() => keepOnly(true)}>{withGo('先不解，只记着')}</button></p>;
  /** 「算好还是不好」「老书怎么说」两行；照书一样一样说的不评好坏。 */
  const oldRows: [string, string][] = !found || quiet || dark || near || book ? [] : oldWait ? [...(mid ? [] : [['算好还是不好', late.net ? '没取到' : '正在翻老书…'] as [string, string]]), ['老书怎么说', late.net ? '没取到，点下面的「重试」。' : '马上就好…']] : [...(old.good && !mid ? [['算好还是不好', old.good] as [string, string]] : []), ...(/^老书里没有正好说到/.test(old.say) || (mid && LUCKY.test(old.say.replace(/老书/g, ''))) ? [] /* 书里没有的不用告诉他（p21c-4） */ : [['老书怎么说', old.say] as [string, string]])];
  // 从典籍搜过来带着字的：会员直接给结果；免费的等他自己点「解梦」（不替他用掉一个）
  useEffect(() => { if (linked && !trial) go(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useReplay(() => { if (linked === undefined && !friend) go(); });
  useEffect(() => { if (friend) show(fromLink()!, 'friend'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 记进「我的梦」：对上了才记
  useEffect(() => { if (ready && (found || book?.list.length || feel) && !quiet && !dark && !look && ran && !risky) setMine(writeDreams(addDream(readDreams(), { q: ran, date: dreamDate, head: headAll, ...(feel && { feel }) }))); }, [ready, ran, look, feel]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const staleDream = !!ran && !look && ran !== text.trim() && ran !== fromPinyin(text.trim()) /* 打拼音的，框里还是拼音 */;
  const inTheme = theme ? list.filter((d) => d.theme === theme) : [];
  /** 按类别浏览里找一样东西（r21-11：一类七八十条，没处搜）。 */
  const found1 = seek ? ((q, as) => [...list.filter((d) => as.includes(d.name)), ...list.filter((d) => !as.includes(d.name) && (d.name.includes(q) || q.includes(d.name)))])(seek, (TONGYI[seek] ?? '').split(' ') /* 「掉牙」书里叫「牙齿脱落」（r22-G） */).slice(0, 20) : [];
  return (
    <div className="dj-tool">
      {/* 第十轮 p01-6 p08-8 p21-5 p38-10 p14-12：先写梦，按「解梦」就能看；情形、日子收成一行选填 */}
      <Form title="你梦见了什么" sum={ready && ran && !(book && !book.list.length) /* 没看懂的，输入框开着好直接改 */ && `${look === 'friend' ? '朋友分享给你的梦：' : ''}${ran.length > 40 ? `${ran.slice(0, 39)}…` : ran}`} showTitle runLabel="解梦" onRun={() => (setKept(''), go())} busy={(loading && !!ran && !english) || (waiting && judged !== 'net')} stale={staleDream} write={<><Bad at={at('text')}><label className="pro-wide"><span className="sr">梦的内容</span><textarea rows={3} value={text} maxLength={200} onChange={(e) => (setLinked(undefined), setText(e.target.value))} placeholder="梦见……" /><span className="dj-charcount">{text.length} / 200</span></label></Bad>{locked && text.trim() !== ran && (helpAt(text) && !dreamAtOnce(text) ? <CrisisHelp kind={helpAt(text)!} /> : text.trim().length > 3 && (!judge.now || judge.now.nearDream(text)) && <Spent />) /* 次数用完了照样接得住；认不出的也摆电话（r28j-4、mang3） */}</>} note={!locked && <><button type="button" className="dj-inline" onClick={() => keepOnly()}>{withGo('先不解，只记着')}</button><span role="status">{kept && tidyUser(kept)}</span></>}>
        <details className="dj-about pro-wide dj-dream-more">
          <summary>选填：哪天做的梦、当时的情形</summary>
          <label>做梦那天（公历）<DateBox type="date" value={dreamDate} min="1901-01-01" max="2099-12-31" onChange={(e) => setDreamDate(e.target.value)} /><ZhDate value={dreamDate} /></label>
          {mlData?.check && <MlZhunAsk check={mlData.check} on={zhun} setOn={setZhun} stop={zhunStopped} />}
        </details>
      </Form>
      {/* 总评只在结果里出现一次；读屏只报一声「结果已列出」，不把总评念两遍（第四轮 I-02、L-37） */}
      {staleDream && <p className="dj-lead" role="status">已收起上一次的解梦结果。重新解梦后可分享新结果。</p>}
      <Live say={staleDream || zhunStopped ? '' : sos || frame || soft === ran ? '' : english ? '目前只支持中文' : ready ? (ask && !feel ? '结果已列出，再说说醒来是什么感觉' : '解梦结果已列出') : ''} />
      <div ref={box} tabIndex={-1} className="dj-result" hidden={staleDream || zhunStopped}>
        {look === 'friend' && ready && (found || !!book?.list.length) && <p className="alm-state" role="note">{/* 放在结果框里：自动滚到结果时这句在最上面，不被顶栏盖住（r38h-3） */ tidy('原话写得更细，这里只按这几个字看，说法会差一点。想解自己的梦，点上面的「改」。')}</p>}
        {waiting && <><Fetching what="解梦资料" busy={judged !== 'net'} net={judged === 'net'} retry={() => { setJudged(null); setAttempt((n) => n + 1); }} /><HelpLine loud /></>}
        {!english && !waiting && <Fetching what="解梦资料" busy={loading} net={failed} retry={() => setLoadVersion((v) => v + 1)} />}
        {sos && <><CrisisHelp kind={sos} onGo={sos === 'life' && aboutWork(ran!) && (() => setWork(ran!))} />{!brief && (sos !== 'life' || judge.now!.soft(ran!, sos)) && <p><button type="button" className="dj-inline" onClick={asDream}>{withGo('说的是梦里的事，接着解')}</button></p>}{saysDream(ran!) && keepBtn}<Spend free input={ran} /></>}
        {frame && <>{judge.now!.uneasy(ran!) && <PhoneLine lead={REAL} only={/./} />}<Spend free input={ran} /><div className="go-rows"><p>{tidy('这里只解梦。')}</p>{work !== ran && <button type="button" onClick={asDream}>是梦里的，接着解<span className="go" aria-hidden="true"> ›</span></button>}{elsewhere}</div>{sick && SICK}</>}
        {near && <PhoneLine lead={REAL} only={/./} /> /* 不等取书 */}
        {english && !sos && !frame && soft !== ran && <p className="alm-state is-error" role="alert">{tidy("目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。")}</p>}
        {/* 两本书都没对上的不算用过（第五轮 D-11） */}
        {ran && asked === ran && <PhoneLine lead={soft === ran ? '难受、有危险，现在就打' : REAL} only={soft === ran ? undefined : /./ /* 缓一缓那屏要有心理热线 */} />}
        {soft === ran && ran && <>
          {bookView ?? <Answer head="这样的梦不好受，先缓一缓" say={hardSay} rows={[]} />}
          <Todo items={['要是白天也有这样的事，找一个信得过的人说，也可以打心理热线；有人伤害你，报警。', '常做这样的梦、睡不好，去问问医生。']} />
        </>}
        {ready && worth && !quiet && !dark && !look && !risky && <Spend input={ran} />}
        {ready && (
          <>
            {/* 第十轮 F3：先白话、再说老书算好算不好；凶的不标红，过世的亲人不说「彩头」 */}
            {phoneUp && <PhoneLine only={risky ? /./ : undefined} /> /* 拿不准的，电话在标题上面；每样都认得的只有卡片底下那行小字 */}
            {bookView ?? <Answer tone={old.tone === '吉' && !gone && !oldWait && !dark && !near0 ? 'ji' : undefined} head={dark ? '这样的梦不好受，先缓一缓' : near0 && LUCKY.test(head) ? '这个梦：多和心里的事有关' : head} say={dark ? hardSay : near0 ? cutAfter(say, '。').filter((x) => !LUCKY.test(x)).join('') : say} rows={oldRows} />}
            {sick && SICK}
            {!quiet && !near && !sick && !sos && asked !== ran && look !== 'friend' && !phoneUp && <div style={{ margin: '-16px 0' }}><HelpLine loud={mid || !known && !judge.now!.softDream(ran!) /* 有没认全的字、可是平常梦：只留那行小字 */} /></div> /* 自己打的字，这一屏一定有一行（D-0047） */}
            {near1 && !found && !book?.list.length && !quiet && !dark && <div className="dj-chips no-print" style={{ marginTop: 0 }} role="group" aria-label="点一个最像的，先看它"><span>{tidy('点一个最像的，先看它')}</span>{near1[1].map((w) => <button key={w} type="button" onClick={() => { setText(`梦见${w}`); setPick(''); setShared(''); show(`梦见${w}`, null); }}>{w}</button>)}</div>}
            {quiet && <CrisisHelp />}
            {dark && <Todo items={[dark === 'harm' ? '要是白天也有这样的事，找一个信得过的人说，或者报警。' : '醒来心里还难受，找一个信得过的人说说，也可以打心理热线。', '常做这样的梦、睡不好，去问问医生。']} />}
            {/* 又做了同一类的梦，翻得出上回（r08） */}
            {found && !quiet && !dark && look !== 'friend' && ((x) => x && <p className="dj-basis">{tidyUser(hrs.now!.lastSay(x, dreamDate, shuns.now?.readShuns()[x.date]?.v))}</p>)(hrs.now!.lastSame(mine, ran, dreamDate, book ? '' /* 照书列的大字不拿来找上回 */ : headAll))}
            {risky && (found || !!book?.list.length || feel) && !quiet && !dark && !mine.some((x) => x.q === ran && x.date === dreamDate) && <p className="no-print"><button type="button" className="dj-inline" onClick={() => setMine(writeDreams(addDream(readDreams(), { q: ran!, date: dreamDate, head: headAll, ...(feel && { feel }) })))}>记进「我的梦」</button></p>}
            {missed.length > 0 && !one && !book && !quiet && <p className="dj-basis">{tidy(`梦里的${missed.map((w) => `「${w}」`).join('')}，书里没有单独的说法。`)}</p>}
            {parts.length > 1 && !quiet && !book && (
              <div className="dj-chips dj-dream-parts no-print" role="group" aria-label="梦里的几样，点一样只看它">
                <span>梦里的几样</span>
                {['', ...parts.map((x) => x.label)].map((l) => <button key={l} type="button" aria-pressed={(one?.label ?? '') === l} onClick={() => (setPick(l), setShared(''))}>{l || '合起来看'}</button>)}
              </div>
            )}
            {found && !dark && !book && (
              <Todo
                items={[
                  ...seen.map((x, i) => (/验孕/.test(x.t.todo ?? '') && expecting(jia, nowParts().date) || (i > 0 && x.t.head === '多半是心里惦记着' && seen[0].t.todo) /* f30-5：前一样已有该做的事（出轨→和对方聊聊），不再添「打个电话问候」 */ ? undefined : x.t.todo)),
                  ...(seen.length || !westNames.length ? [] : [`想想梦里的${westNames.slice(0, 3).join('、')}，在你现在的生活里对应什么。`]),
                  // 没有该做的事就不写（mang7c）；f30-5：这回的梦不吓人、只是近来噩梦多的，不说「心里还不安」
                  ...(gone || old.tone === '吉' || (seen.some((x) => x.t.todo) && !scary) ? [] : scary ? ['心里还不安，就找人说说；睡前少看手机。常做噩梦、睡不好，去问问医生。'] : mine.filter((x) => x.date <= dreamDate && daysTo(dreamDate, x.date) <= 14 && BAD_DREAM.test(x.q)).length > 2 ? ['这阵子噩梦有点多：睡前少看手机；老是睡不好，去问问医生。'] : []),
                ]}
              />
            )}
            {(book ? book.list.length > 0 || !!feel : found) && !quiet && !dark && !near0 && look !== 'friend' && <>
              <div className="dj-share no-print">
                <button type="button" onClick={() => shareCard({ tool: '解梦', big: ans ? ans.head : book ? headAll : head, sub: !book && head.startsWith(ran!) ? undefined /* 大字就是这句话 */ : `我的梦：${ran}`, lines: book ? [...bookLines, ...(ans ? [`醒来：${feelName(feel)}。${ans.say}`] : [])] : shareLines(seen.length ? hrs.now!.themeSay(seen.slice(0, 1)) /* 图上只讲头一样，留得出地方给老书 */ : say), file: '解梦', qr: { url: shareUrl(), caption: '扫码自己解一解' } /* z13-U2 */ })}>分享图片</button>
                <button type="button" onClick={async () => setShared(await copyWords(['解梦（问卦•黄历）', `梦：${ran}`, ...(book ? [...bookLines, ...(ans ? [`醒来：${feelName(feel)}`, `${ans.head}。${ans.say}`, ans.todo] : [])] : [head, ...shareLines()]), `（${CARD_NOTE}）`, shareUrl()].join('\n')))}>复制文字</button>
                {shared && <span role={toldAs(shared)}>{shared}</span>}
              </div>
              <p className="dj-basis no-print">{tidy("分享会带上你写的梦，转发前看一眼。")}</p>
            </>}
            {!quiet && !near && <>
            {book ? bookRest.length > 0 && <More title={`梦里还有：${bookRest.map((x) => x.label).join('、')}`}>{bookRows(bookRest)}</More> : westMore}
            {mid || book ? mlOpen.length > 0 && <More title="老书的原话"><MlTop hits={mlOpen.map(fill)} q={q} /></More> : <MlTop hits={mlOpen.map(fill)} q={q} said={dark || oldWait ? '' : old.say} />}
            {zgMore}
            {foldMore}
            {farMore}
            {day && <MlGande hits={gdHits} when={day.when} />}
            <MlZheng hits={zhHits.map(fill)} />
            {mlData!.more && <>{!gone && <MlRang list={mlData!.more.rang} />}<MlZhun list={mlData!.more.zhun} /></>}
            {late.busy && <p className="alm-state">正在取书里的原话…</p>}
            <Fetching what="书里的原话" busy={false} net={late.net} retry={late.retry} />
            </>}
            {/* 设计复审 g4-14：「只作民俗参考」页脚已说；g4-44：书名就是读书的链接，底下不再另摆三个「读《…》」 */}
          </>
        )}
      </div>
      {!!text.trim() && (!ready || quiet || staleDream || zhunStopped) && <HelpLine loud={mid} /> /* 有结果时在结论上面（r28j）；等的时候不摆电话 */}
      {mine.length > 0 && (
        <section className="xl-asks no-print" ref={myRef}>
          <h3 className="dj-h">我的梦</h3>
          <p className="dj-basis">{tidy(`${stays('own')}。回来看这些结果，不算次数。`)}</p>
          <ul>
            {(allMine ? mine : mine.slice(0, 5)).map((x) => (
              <li key={`${x.date}${x.q}`}>
                <p><b>{tidyUser(x.q)}</b><small>{tidy(`${cnDate(x.date)}，${x.head || '只记着，没解'}${feelName(x.feel) && `。醒来：${feelName(x.feel)}`}`)}</small></p>
                <span>
                  {x.head ? <button type="button" aria-label={`再看「${x.q}」`} onClick={() => { setPick(''); setShared(''); show(x.q, 'mine'); }}>再看</button>
                    : !locked && <button type="button" aria-label={`解「${x.q}」`} onClick={() => { setKept(''); setPick(''); setShared(''); setLinked(undefined); setText(x.q); setDreamDate(x.date); show(x.q, null); }}>解梦</button>}
                  <button type="button" aria-label={`删掉「${x.q}」`} onClick={() => setMine(writeDreams(readDreams().filter((y) => y.q !== x.q || y.date !== x.date)))}>删掉</button>
                </span>
              </li>
            ))}
          </ul>
          {mine.length > 5 && <button type="button" className="pro-back" onClick={() => setAllMine(!allMine)}>{allMine ? '收起' : `看全部 ${mine.length} 个`}</button>}
          <KeepNote line />
        </section>
      )}
      {all === null && <p className="dj-wait" aria-hidden="true" /> /* 给「按类别浏览」留着地方，页脚不先露出来又被顶下去 */}
      {Array.isArray(all) && (
        <section className="pro-card">
          <h3 ref={browse} tabIndex={-1}>按类别浏览<small>{tidy(["《解梦大全》", list.length, " 个梦中象征"])}</small></h3>
          <Say max={10} value={find} onValue={setFind} skip={(t) => list.some((d) => d.name === t.trim())} note="这里只找梦里的东西，这句不拿去找。">{(box, help) => <><div className="pro-form"><label className="pro-wide">找一样东西<input {...box} {...ime.on} type="search" placeholder="如：桥、楼梯" /></label></div>{help}</>}</Say>
          {seek && (found1.length ? <ul className="dj-cards dj-found">{found1.map((d) => card(d))}</ul> : <p className="dj-basis">{tidy(`没有「${seek}」这一条，换个近的说法，或把整个梦写在上面解。`)}</p>)}
          {!seek && <div className="alm-groups">{themes.map((t) => <button key={t} type="button" aria-pressed={t === theme} onClick={() => setTheme(t === theme ? '' : t)}>{t}</button>)}</div>}
          {theme && !seek && (
            <>
              <div className="dj-reading dj-theme-bar" role="group" aria-label="正在看的类别">
                <span>{theme}（{inTheme.length} 个）</span>
                <button type="button" onClick={toGroups}>换类别</button>
                <button type="button" onClick={closeTheme}>收起</button>
              </div>
              <ul className="dj-cards">{inTheme.map((d) => card(d, true))}</ul>
              <p className="dj-fold-end"><button type="button" className="pro-back" onClick={closeTheme}>收起「{theme}」</button></p>
            </>
          )}
        </section>
      )}
    </div>
  );
}

// ================= 古籍看这一天／这一年 =================
