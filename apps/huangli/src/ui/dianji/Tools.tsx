/**
 * 「典籍」工具：八字合婚、解梦、古书论日、古书论年、房子坐向配日子（与选日子同一套，取服务器结果）、起名（domain/qiming.ts）。六壬起课、奇门起局已移出黄历（创始人 2026-12-07：留到以后的软件），算法仍在 src/domain/liuren.ts、qimen.ts。算法在 src/domain/（hehun.ts、dream.ts、bookDay.ts、diaogong.ts），这里只管输入与显示。
 * 输入后点「测算」才出结果，改了输入不会马上变（创始人 2026-12-06）；结果一步一步用白话讲清楚，不照搬古籍原文。
 * 单独成块按需加载（含 lunar-javascript）。
 */
import { cutAfter } from '../../domain/cutAfter';
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { markToolTried, toolLeft, toolSaved, toolTried, trialNote } from '../../domain/dianji';
import { CALENDAR_ONLY } from '../../domain/flags';
import { Nw, tidy, tidyUser, sayPage, withGo, tidyWords } from '../tidy';
import { iosSafari, stays } from '../../services/stays';
import { ZHI } from '../../domain/ganzhi';
import { fetchDianjiData, fetchDreams } from '../../services/knowledge';
import { LEFT, LOOSE, STOP, ZG_JIAO, ZHOUGONG_BAIHUA, ZHOUGONG_DATA, approxOf, dreamHeadline, dreamLead, dreamText, TONGYI, isTaiDream, matchDream, matchZhougong, notChinese, readable, westWord, zgHeavy, zgPlain, type DreamSymbol, type ZhougongEntry } from '../../domain/dream';
import { dreamMissed, dreamThemes, knownGone, lastSame, lastSay, mlShow, mlWord, oldBooks, themeSay, themeTitle } from '../../domain/dreamPlain';
import { shareCard, copyWords } from './toolShare';
import { addDream, readDreams, writeDreams } from '../../domain/myDreams';
import { mlHitKeys, matchGande, matchMenglin, mlFit, mlOrder, zhunStop, type DreamDay, type MenglinCheck, type MenglinEntry } from '../../domain/menglin';
import { useMenglin, type Ml } from './tools/useMenglin';
import { toJian as quickJian } from '../../domain/fanti';
import { MlGande, MlItem, MlRang, MlTop, MlZheng, MlZhun, MlZhunAsk } from './tools/MenglinPart';
import { jiaojieOf } from '../../domain/jiaojie';
import { BOOK_DAY_TABLES, BOOK_YEAR_TABLES, YI_COMMON, YI_PLAIN, bookDay, bookYear, yearGanzhi, type BookEntry, type BookTables } from '../../domain/bookDay';
import { MAX_DAY, MIN_DAY, SHAN_RING, TIERS, type ZongTier, compareZonghe, isGood, menXiang, noHourDay, nowClock, tierOf, zhuPlain, type AlmanacBasisAnswer, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacLeafData, type EventId, type Zhu } from '../../domain/almanacShared';
import { leadReason } from '../../domain/decisive';
import { defaultPlace, expecting, jiaNames, leadBirth, pickSet, useJia, useJiaStore, usePlace, wifeLead, zhuFor, type Jia } from '../../services/jia';
import { taishenWarn, youshenPreg } from '../../domain/taishen';
import { AlmanacLocked, fetchBasis, fetchEvent, fetchLeaf, fetchTeaser, fetchZuoxiangTrial } from '../../services/api';
import { aheadDay } from '../../services/ahead';
import type { Near } from '../../domain/nearBest';
import { BIG_IDS, bigNo, bigOk, laoJi, leafSummary, plainXz, tierTrace, xzOwners } from '../../domain/plain';
import { dayTags } from '../../domain/rank';
import { bannedHours, bestHours, dayOthers, hourLabel, hourTag, hourWindow, PERIOD, jieTag, orderHours, windowText } from '../../domain/hourSay';
import { hoursLine, shareBase, xzShort } from '../../domain/share';
import { eventLabel, levelText, useOften, verdictOf } from '../common';
import { canCompass } from '../CompassGo';
import { daysTo, readPicked } from '../../services/picked';
import { toJian, unpackQiming, ziLib, type ZiLib } from '../../domain/qiming';
import { Solar } from 'lunar-javascript';
import { ZhDate, useWhereSwitchNote } from '../JiaCard';
import { NO_CALENDAR, deliverIcs } from '../AddToCalendar';
import { SettingsLink } from '../NoNotify';
import { zhuangQi, zuoqi, zuoqiIcs, type ZuoqiDay } from '../../domain/zuoqi';
import { readFamily } from '../../services/family';
import { readShuns } from '../../services/shun';
import { KeepJi } from '../OwnDays';
import { menshui, menMain, jianOptions, xiangOf, type Menshui } from '../../domain/menshui';
import { Answer, AskFang, GONG8, More, PlanGrid, Tag, TagTable, Todo, type Tone } from './answer';
import { nowParts, okTime, BadTime, split, ZHI_HOUR, ANIMALS, type Trial, TrialCtx, Spend, useSaved, useDraft, useReplay, friendLink, Form, Fetching, useReveal, Live, useBad, Bad, RANGE_SAY, ALMANAC_SAY, Hint, ShanPick, lastShan, lastBirth, noteBirth, JIAN_HINT, jianSay, TimeZh, ShareBar, SaveBirth } from './toolKit';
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
import HehunTool from './tools/HehunTool';
import WojiaTool from './tools/WojiaTool';
import QimingTool from './tools/QimingTool';
import './toolResults.css';
import { backTo } from './FoldEnd';
import { DAY_MORE_TABLES, HOU_NTH, dayMore, houOf, jielingOf } from '../../domain/dayMore';
import { YEAR_MORE_TABLES, chunNiu, yearMore, yearSpans } from '../../domain/yearMore';
import { DateBox } from '../DateBox';
import { CrisisHelp } from '../CrisisHelp';
import { helpInDream, isCrisis } from '../../domain/qiuzhu';

/** 1901–2099 年之间（lunar-javascript 与各表都只到这个范围）。 */
export const inRange = (d: string) => d >= '1901-01-01' && d <= '2099-12-31';
export const cnDate = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export { HUN_BEST, hehunWhen, type HunNear, type HunFound } from './tools/HehunTool';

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
/** 露出来的那几行：成句的放前面，零碎的词合成「代表……」（《解梦大全》原是一串提要）。 */
export function westLine(d: DreamSymbol, word: string): string {
  const xs = westKeep(d).split(/[；。]/).map((x) => x.trim()).filter(Boolean);
  const long = xs.filter((x) => x.length > 6);
  const short = xs.filter((x) => x.length <= 6);
  return `${word}${long.length ? '：' : ''}${[...long, ...(short.length ? [`${long.length ? '也' : ''}代表${short.join('、')}`] : [])].join('；')}。`;
}
/** 吓人的、反复做的梦，才说找人聊、看医生（p21-L2：十一个梦个个都有同一句）。 */
const BAD_DREAM = /噩梦|恶梦|吓|怕|追|杀|死|鬼|血|哭|坠|掉下|摔|淹|困住|逃|老是|总是|天天|连着|睡不[好着]/;
function DreamTool() {
  // 第十轮 p21-7：从选日子搜「梦见蛇」过来的（#/tuisuan/jiemeng?q=…），把搜的字带进框里
  const [jia] = useJia();
  const saved = useSaved<string>();
  const [draft, setText] = useDraft('jiemeng', saved ?? '');
  const trial = useContext(TrialCtx), locked = !!trial?.spent;
  const fromLink = () => new URLSearchParams(location.hash.split('?')[1] ?? '').get('q')?.slice(0, 200) || undefined;
  const friend = !!friendLink() && !!fromLink();
  const [linked, setLinked] = useState(() => (friend || locked ? undefined : fromLink()));
  /** 只看不算次数的：朋友分享来的梦（r38-2）、「我的梦」里的（r21-7）。 */
  const [look, setLook] = useState<'friend' | 'mine' | null>(null);
  const [mine, setMine] = useState(readDreams);
  useEffect(() => { const on = () => setMine(readDreams()); window.addEventListener('storage', on); return () => window.removeEventListener('storage', on); }, []); // 撤回以后重读（Feel.tsx）
  // 从「我的」点「我的梦」来的，停在清单上（p21c-3）
  const myRef = useRef<HTMLElement>(null);
  useEffect(() => { if (/[?&]my=1/.test(location.hash)) requestAnimationFrame(() => myRef.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [allMine, setAllMine] = useState(false);
  const text = linked ?? draft;
  const [ran, setRan] = useState<string | null>(null);
  const [all, setAll] = useState<DreamSymbol[] | 'net' | null>(null);
  const [theme, setTheme] = useState('');
  const [find, setFind] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { fail, ok, at } = useBad();
  const [lib, setLib] = useState<ZiLib | 'net' | null>(null);
  const [zg, setZg] = useState<ZhougongEntry[] | 'net' | null>(null);
  const [baihua, setBaihua] = useState<Record<string, string>>({});
  const [dreamOn, setDreamDate] = useState<string>(), dreamDate = dreamOn ?? nowParts().date; // 没改过的一直是今天：昨晚开着没关，早上记的不会落在昨天
  const [shared, setShared] = useState('');
  const [zhun, setZhun] = useState<number[]>([]);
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
    loadBookTables([ZHOUGONG_DATA, ZHOUGONG_BAIHUA]).then(
      (t) => {
        if (!live) return;
        setZg((t['B097-zhougong.json'] as { entries: ZhougongEntry[] }).entries);
        setBaihua((t['B097-zhougong-baihua.json'] as { baihua: Record<string, string> }).baihua);
      },
      () => { if (live) setZg('net'); },
    );
    return () => { live = false; };
  }, [loadVersion]);
  const list = Array.isArray(all) ? all : [];
  const DREAM_EXAMPLES = ['蛇', '鱼', '牙齿', '下雨', '棺材', '大水'];
  const themes = [...new Set(list.map((d) => d.theme).filter(Boolean))];
  // 繁体描述先转简体再匹配；字库第一次点「解梦」时才取，取不到就按原文匹配。
  // 看得出是繁体的先取字库、等它到了再说；其余的等老书那几句到了再取，不和它们抢（第十一轮：慢网上多等半秒）
  const fan = !!ran && quickJian(ran) !== ran;
  const booksIn = othersIn && !!ml && ml !== 'net';
  const softIn = booksIn && ((ml as Ml).soft || late.net);
  useEffect(() => {
    if (!ran || (lib && lib !== 'net') || !(fan || softIn)) return;
    let live = true;
    qmTables().then((x) => { if (live) setLib(ziLib(x['qiming-zi.json'])); }, () => { if (live) setLib('net'); });
    return () => { live = false; };
  }, [ran, attempt, fan, softIn]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第八轮 P4（z7-T4）：「怀孕时梦见……」的「怀孕时」是做梦时的处境，不当梦的内容
  const whole = ran ? knownGone(dreamText(lib && lib !== 'net' ? toJian(lib, ran) : ran), mine.filter((x) => x.q !== ran).map((x) => x.q)) : '';
  // 第十一轮 r28-1：写的不是梦、是眼下看病或不想活的事，不解梦，只给求助的话（不扣次数、没有分享）
  const sos = ran ? helpInDream(ran) : null;
  const english = !!ran && (notChinese(ran) || !!sos);
  // 第十轮 p08-6：一个梦里有几样（照镜子、剪头发），列成小按钮，点哪个只看哪个
  const themes0 = ran && !english ? dreamThemes(whole, 5) : [];
  const parts = [...themes0]
    .sort((a, b) => a.at - b.at)
    .map((t) => ({ label: t.word, q: `梦见${t.hit}`, seen: [t] }))
    .concat(ran && !english ? [...new Set(matchDream(list, whole).map((d) => westWord(d.name, whole)).filter((w) => w.length > 1 && !themes0.some((t) => t.hit.includes(w) || t.word.includes(w) || w.includes(t.hit) || ((i, j) => i >= 0 && j >= 0 && j < i + t.hit.length && i < j + w.length)(whole.indexOf(t.hit), whole.indexOf(w)) /* f30-5：字重着的（手机丢了的「丢了」）不再单列 */ || (/掉|坠|摔/.test(t.word) && /^(掉下|坠落|跌落|摔下|往下掉)$/.test(w)))))].map((w) => ({ label: w, q: `梦见${w}`, seen: dreamThemes(`梦见${w}`) })) : [])
    .slice(0, 5);
  const one = parts.length > 1 ? parts.find((x) => x.label === pick) : undefined;
  const q = one?.q ?? whole;
  const hits = ran && !english ? matchDream(list, q) : [];
  const zgHits = ran && !english && Array.isArray(zg) ? matchZhougong(zg, q) : [];
  // 2026-12-18 创始人：《梦林玄解》是主要依据，先列它的原文和白话
  const mlData = ml && ml !== 'net' ? ml : null;
  // 第九轮回归（v13-B1 及 T1 七句）：标题说的情形对得上的才上大字、排前面；都对不上时大字照周公书的规则（多半说「没有对得上的」）
  const mlOrd = ran && !english && mlData ? mlOrder(matchMenglin(mlData.entries, q, 30), q) : { hits: [], head: undefined };
  const mlHits = mlOrd.hits;
  const zhHits = ran && !english && mlData?.more ? matchMenglin(mlData.more.zheng, q, 6).filter((z) => mlFit(z, q)) : [];
  const wantIds = [...mlHits, ...zhHits].map((e) => e.id).join();
  useEffect(() => { if (wantIds && mlData?.soft) want(wantIds.split(',')); }, [wantIds, mlData?.soft]); // eslint-disable-line react-hooks/exhaustive-deps
  const top: MenglinEntry | undefined = mlOrd.head;
  const seen = one?.seen ?? themes0.slice(0, 2);
  // 甘德图按做梦那天的季节（按节气）、二分二至、日干支断
  const day = ((): (DreamDay & { when: string }) | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dreamDate);
    if (!m || +m[1] < 1901 || +m[1] > 2099) return null;
    const l = Solar.fromYmd(+m[1], +m[2], +m[3]).getLunar();
    const season = (['春', '夏', '秋', '冬'] as const)[Math.floor(((ZHI.indexOf(l.getMonthZhiExact()) + 10) % 12) / 3)];
    const term = l.getJieQi();
    return { season, term, gan: l.getDayGan(), zhi: l.getDayZhi(), when: `${season}季${term ? `、${term}` : ''}、${l.getDayInGanZhi()}日` };
  })();
  const gdHits = ran && !english && mlData?.more && day ? matchGande(mlData.more.gande, q, day) : [];
  const zhunStopped = zhunStop(zhun.map((i) => mlData?.check?.[i]).filter((c): c is MenglinCheck => !!c));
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
  const tai = !!ran && isTaiDream(q);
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
  const old = oldBooks(q, seen, mlHits, tai ? [] : zgHits, baihua);
  /** 头两句白话还没到，「老书怎么说」要用到它：先说正在翻，到了再写，免得说了又改。 */
  const oldWait = !mlData?.soft && mlHits.some((e) => mlFit(e, q) && (e.jx === '吉' || e.jx === '平'));
  /** 大字：先说常见的梦多半和什么有关（dreamPlain.ts），用用户自己的词；不在那张表里的，才看老书和《解梦大全》。 */
  const head0 = seen.length ? `梦见${themeTitle(seen)}：${seen[0].t.head}`
    : top && mlWord(top, q) ? `梦见${mlWord(top, q)}：${top.jx === '吉' ? '老书说是好兆头' : top.jx === '平' ? '平常的梦' : '不用怕，平常心看'}`
      : dreamHeadline({ lead: tai ? null : dreamLead(zgHits, q), tai, close: zgClose.length, west: westHits, qingren: borrowed.has('情人'), q, short: zgShort });
  /** 记进「我的梦」、朋友打开时说的那一句（合起来看的）。 */
  const west1 = westHits.find((d) => westWord(d.name, q)) ?? westHits[0];
  const examples = DREAM_EXAMPLES.filter((w) => !q.includes(w) && !q.includes(w.replace(/^下/, ''))).slice(0, 4).join('、');
  const say = seen.length ? themeSay(seen)
    : west1 ? `现代解梦书把「${westWord(west1.name, q) || west1.name}」看作：${westKeep(west1).split(/[；。]/)[0]}。多半反映你最近的心事，不是预告。`
      : top || zgFit.length ? '梦多和白天的经历、心情有关，不是预告。'
        : `没对上你写的梦。写出梦里具体见到的东西，比如${examples}；也可以在下面按类别浏览。`;
  /** 对上了（常见的梦、老书、《解梦大全》任一样）：没对上的不算用掉免费次数，也不出分享（第五轮 D-11、第十轮 p13-9）。 */
  const found = seen.length > 0 || !!top || zgFit.length > 0 || westNames.length > 0;
  /** f30-5：下面说「没对上」时，大字也说没对上，不一句「多和心事有关」一句「没对上」。 */
  const head = found ? head0 : '这个梦：换个写法再看';
  /** 只认出一个泛泛的词、只有《解梦大全》一句的，不算用掉一个（r21-6）。 */
  const worth = seen.length > 0 || !!top || zgFit.length > 0;
  /** 记进「我的梦」、朋友打开时说的那一句（合起来看的）。 */
  const headAll = one ? `梦见${themeTitle(themes0.slice(0, 2)) || ran}：${themes0[0]?.t.head ?? '多和心事有关'}` : head;
  /** 写了、没单独说法的几样：说一声，免得以为没看完。 */
  const missed = ran && found && ready ? dreamMissed(whole, [...themes0.map((t) => t.hit), ...matchDream(list, whole).map((d) => westWord(d.name, whole)), ...Object.keys(TONGYI).filter((k) => whole.includes(k)), ...STOP.filter((k) => whole.includes(k)) /* f30-5：马上、结果这类整词跳过的，不报「书里没有」 */, ...matchMenglin(mlData!.entries, whole, 30).flatMap((e) => mlHitKeys(e, whole))]) : [];
  const gone = !!themes0[0]?.word.startsWith('过世的');
  /** 「老是、总是」对书时已去掉（dreamText），这里从原话里看。 */
  const scary = BAD_DREAM.test(whole) || /老是|总是|天天|连着/.test(ran ?? '');
  /** 梦见不想活、跳楼一类：只说安慰的话和求助电话，不列老书、不出分享（r28-1）。 */
  const quiet = !!themes0[0] && isCrisis(themes0[0].hit);
  // 第十轮 p21-10：图上最大的字是结论，梦本身放小字；说得重的旧说不带
  /** 复制文字里的链接：带上「掉牙」这样几个字，朋友打开先看到这一条，再写自己的（r38-2）；不带原话。 */
  const shareUrl = () => { const w = themeTitle(seen); return `${shareBase()}#/tuisuan/jiemeng${w && dreamThemes(`梦见${w}`)[0]?.t === seen[0].t ? `?from=1&q=${encodeURIComponent(w)}` : ''}`; };
  const shareLines = (s = say) => [s, ...(oldWait || old.tone === '' ? [] /* 第十一轮 r21-3：老书没说到的，不把自己的话安到老书头上 */ : [`老书：${old.good.replace(/^老书/, '')}${/收在下面|没有说到/.test(old.say) ? '' : `。${old.say}`}`])];
  // 《梦林玄解》：说得温和、对得上的摆出来；说得重的和只沾到字的各收一折（第十轮 p01-1、p03-12、p39-3、p19-5）
  const mlOpen = mlShow(q, seen, mlHits);
  const mlFold = mlHits.filter((e) => mlFit(e, q) && !mlOpen.includes(e));
  const zgFold = zgFit.filter((e) => e.jx === '凶' || heavy(e));
  const zgOpen = zgFit.filter((e) => !zgFold.includes(e));
  const mlFar = mlHits.filter((e) => !mlFit(e, q));
  const zgFar = zgHits.filter((e) => !zgFit.includes(e));
  const foldMore = ready && mlData?.soft && mlFold.length + zgFold.length > 0 && (
    <More title={`老书的原话（旧时说得重，${mlFold.length + zgFold.length} 条）`}>
      <p>{tidy('几百年前的人常拿梦说生死、官司，写的是那时候的担心，不是说你家要出事。当老话看就好。')}</p>
      <ul className="dj-cards">{mlFold.map((e) => <MlItem key={e.id} e={fill(e)} />)}{zgFold.map(zgLi)}</ul>
    </More>
  );
  const farMore = ready && mlData?.soft && mlFar.length + zgFar.length > 0 && (
    <More title={old.bare ? `老书里说「${old.bare}」的另外 ${mlFar.length + zgFar.length} 条` : `只沾到几个字的 ${mlFar.length + zgFar.length} 条，说的是别的梦`}>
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
    const t = text.trim();
    // 校验不过：旧结果收掉，错话写在输入框下面（不滚到结果区）
    if (!t || notChinese(t)) {
      setRan(null);
      return fail('text', t ? '目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。' : '先写下梦里有什么，再点「解梦」。');
    }
    ok();
    show(t, null);
  };
  const show = (t: string, by: typeof look) => {
    setLook(by);
    setAttempt((n) => n + 1);
    setRan(t);
    if (failed) setLoadVersion((v) => v + 1); // 先前没取到，再点「解梦」就是重试
  };
  /** 只记着，不解（r21）：不算次数。空的、不是中文的、求助的话照「解梦」那条路说。 */
  const [kept, setKept] = useState('');
  const keepOnly = () => {
    const t = text.trim();
    if (!t || notChinese(t) || helpInDream(t) || dreamThemes(dreamText(t)).some((x) => isCrisis(x.hit))) return go();
    ok();
    const l = readDreams(), was = lastSame(l, t, dreamDate);
    if (!l.some((x) => x.q === t && x.date === dreamDate)) setMine(writeDreams(addDream(l, { q: t, date: dreamDate, head: '' })));
    setRan(null);
    setLinked(undefined);
    setText('');
    setKept(`记下了，在下面「我的梦」里。${was ? lastSay(was, dreamDate, readShuns()[was.date]?.v) : ''}`);
  };
  // 从典籍搜过来带着字的：会员直接给结果；免费的等他自己点「解梦」（不替他用掉一个）
  useEffect(() => { if (linked && !trial) go(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useReplay(() => { if (linked === undefined && !friend) go(); });
  useEffect(() => { if (friend) show(fromLink()!, 'friend'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 记进「我的梦」：对上了才记
  useEffect(() => { if (ready && found && !quiet && !look && ran) setMine(writeDreams(addDream(readDreams(), { q: ran, date: dreamDate, head: headAll }))); }, [ready, ran, look]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const staleDream = !!ran && !look && ran !== text.trim();
  const inTheme = theme ? list.filter((d) => d.theme === theme) : [];
  /** 按类别浏览里找一样东西（r21-11：一类七八十条，没处搜）。 */
  const found1 = find.trim() ? ((q, as) => [...list.filter((d) => as.includes(d.name)), ...list.filter((d) => !as.includes(d.name) && (d.name.includes(q) || q.includes(d.name)))])(find.trim(), (TONGYI[find.trim()] ?? '').split(' ') /* 「掉牙」书里叫「牙齿脱落」（r22-G） */).slice(0, 20) : [];
  return (
    <div className="dj-tool">
      {/* 第十轮 p01-6 p08-8 p21-5 p38-10 p14-12：先写梦，按「解梦」就能看；情形、日子收成一行选填 */}
      <Form title="你梦见了什么" showTitle runLabel="解梦" onRun={() => (setKept(''), go())} busy={loading && !!ran && !english} stale={staleDream} note={!locked && <><button type="button" className="dj-inline" onClick={keepOnly}>{withGo('先不解，只记着')}</button><span role="status">{kept && tidyUser(kept)}</span></>}>
        <Bad at={at('text')}><label className="pro-wide"><span className="sr">梦的内容</span><textarea rows={3} value={text} maxLength={200} onChange={(e) => (setLinked(undefined), setText(e.target.value))} placeholder="梦见……" /><span className="dj-charcount">{text.length} / 200</span></label></Bad>
        <details className="dj-about pro-wide dj-dream-more">
          <summary>选填：哪天做的梦、当时的情形</summary>
          <label>做梦那天（公历）<DateBox type="date" value={dreamDate} min="1901-01-01" max="2099-12-31" onChange={(e) => setDreamDate(e.target.value)} /><ZhDate value={dreamDate} /></label>
          {mlData?.check && <MlZhunAsk check={mlData.check} on={zhun} setOn={setZhun} stop={zhunStopped} />}
        </details>
      </Form>
      {/* 总评只在结果里出现一次；读屏只报一声「结果已列出」，不把总评念两遍（第四轮 I-02、L-37） */}
      {staleDream && <p className="dj-lead" role="status">已收起上一次的解梦结果。重新解梦后可分享新结果。</p>}
      <Live say={staleDream || zhunStopped ? '' : sos ? '' : english ? '目前只支持中文' : ready ? '解梦结果已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result" hidden={staleDream || zhunStopped}>
        {!english && <Fetching what="解梦资料" busy={loading} net={failed} retry={() => setLoadVersion((v) => v + 1)} />}
        {sos && <CrisisHelp kind={sos} />}
        {english && !sos && <p className="alm-state is-error" role="alert">{tidy("目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。")}</p>}
        {/* 两本书都没对上的不算用过（第五轮 D-11） */}
        {ready && worth && !quiet && !look && <Spend input={ran} />}
        {ready && (
          <>
            {/* 放在结果框里：朋友点开会滚到结果，这句在框外会被顶栏切掉（r38h-3） */}
            {look === 'friend' && found && <p className="alm-state" role="note">{tidy(`朋友${headAll}。朋友原话写得更细，这里只按这几个字看，说法会差一点；写下你的梦，也解一个。`)}</p>}
            {/* 第十轮 F3：先白话、再说老书算好算不好；凶的不标红，过世的亲人不说「彩头」 */}
            <Answer tone={old.tone === '吉' && !gone && !oldWait ? 'ji' : undefined} head={head} say={say} rows={!found || quiet ? [] : oldWait ? [['算好还是不好', late.net ? '没取到' : '正在翻老书…'], ['老书怎么说', late.net ? '没取到，点下面的「重试」。' : '马上就好…']] : [['算好还是不好', old.good], ...(/^老书里没有正好说到/.test(old.say) ? [] /* 书里没有的不用告诉他（p21c-4） */ : [['老书怎么说', old.say] as [string, string]])]} />
            {quiet && <CrisisHelp />}
            {/* 又做了同一类的梦，翻得出上回（r08） */}
            {found && !quiet && look !== 'friend' && ((x) => x && <p className="dj-basis">{tidyUser(lastSay(x, dreamDate, readShuns()[x.date]?.v))}</p>)(lastSame(mine, ran, dreamDate, headAll))}
            {missed.length > 0 && !one && !quiet && <p className="dj-basis">{tidy(`梦里的${missed.map((w) => `「${w}」`).join('')}，书里没有单独的说法。`)}</p>}
            {parts.length > 1 && !quiet && (
              <div className="dj-chips dj-dream-parts no-print" role="group" aria-label="梦里的几样，点一样只看它">
                <span>梦里的几样</span>
                {['', ...parts.map((x) => x.label)].map((l) => <button key={l} type="button" aria-pressed={(one?.label ?? '') === l} onClick={() => (setPick(l), setShared(''))}>{l || '合起来看'}</button>)}
              </div>
            )}
            {found && (
              <Todo
                items={[
                  ...seen.map((x, i) => (/验孕/.test(x.t.todo ?? '') && expecting(jia, nowParts().date) || (i > 0 && x.t.head === '多半是心里惦记着' && seen[0].t.todo) /* f30-5：前一样已有该做的事（出轨→和对方聊聊），不再添「打个电话问候」 */ ? undefined : x.t.todo)),
                  ...(seen.length || !westNames.length ? [] : [`想想梦里的${westNames.slice(0, 3).join('、')}，在你现在的生活里对应什么。`]),
                  // f30-5：老书说好的梦也留一句能做的事；这回的梦不吓人、只是近来噩梦多的，不说「心里还不安」
                  ...(gone || (seen.some((x) => x.t.todo) && (old.tone === '吉' || !scary)) ? [] : old.tone === '吉' ? ['把梦记下来，过几天回头看看。'] : scary ? ['心里还不安，就找人说说；睡前少看手机。常做噩梦、睡不好，去问问医生。'] : mine.filter((x) => x.date <= dreamDate && daysTo(dreamDate, x.date) <= 14 && BAD_DREAM.test(x.q)).length > 2 ? ['这阵子噩梦有点多：睡前少看手机；老是睡不好，去问问医生。'] : ['平常的梦，记下来就好，过几天回头看看。']),
                ]}
              />
            )}
            {found && !quiet && look !== 'friend' && <>
              <div className="dj-share no-print">
                <button type="button" onClick={() => shareCard({ tool: '解梦', big: head, sub: head.startsWith(ran!) ? undefined /* 大字就是这句话 */ : `我的梦：${ran}`, lines: shareLines(seen.length ? themeSay(seen.slice(0, 1)) /* 图上只讲头一样，留得出地方给老书 */ : say), file: '解梦', qr: { url: shareUrl(), caption: '扫码自己解一解' } /* z13-U2 */ })}>分享图片</button>
                <button type="button" onClick={async () => setShared(await copyWords(['解梦（问卦•黄历）', `梦：${ran}`, head, ...shareLines(), '（传统说法，只作民俗文化参考）', shareUrl()].join('\n')))}>复制文字</button>
                {shared && <span role="status">{shared}</span>}
              </div>
              <p className="dj-basis no-print">{tidy("分享会带上你写的梦，转发前看一眼。")}</p>
            </>}
            {!quiet && <>
            {westMore}
            <MlTop hits={mlOpen.map(fill)} q={q} />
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
      {mine.length > 0 && (
        <section className="xl-asks no-print" ref={myRef}>
          <h3 className="dj-h">我的梦</h3>
          <p className="dj-basis">{tidy(`${stays('own')}，回来看不算次数。`)}{iosSafari() && <a className="dj-inline" href="#/cunfen">{withGo('存一份，清掉了也拿得回来')}</a> /* r08-31-3 */}</p>
          <ul>
            {(allMine ? mine : mine.slice(0, 5)).map((x) => (
              <li key={`${x.date}${x.q}`}>
                <p><b>{tidyUser(x.q)}</b><small>{tidy(`${cnDate(x.date)}，${x.head || '只记着，没解'}`)}</small></p>
                <span>
                  {x.head ? <button type="button" aria-label={`再看「${x.q}」`} onClick={() => { setPick(''); setShared(''); show(x.q, 'mine'); }}>再看</button>
                    : !locked && <button type="button" aria-label={`解「${x.q}」`} onClick={() => { setKept(''); setPick(''); setShared(''); setLinked(undefined); setText(x.q); setDreamDate(x.date); show(x.q, null); }}>解梦</button>}
                  <button type="button" aria-label={`删掉「${x.q}」`} onClick={() => setMine(writeDreams(readDreams().filter((y) => y.q !== x.q || y.date !== x.date)))}>删掉</button>
                </span>
              </li>
            ))}
          </ul>
          {mine.length > 5 && <button type="button" className="pro-back" onClick={() => setAllMine(!allMine)}>{allMine ? '收起' : `看全部 ${mine.length} 个`}</button>}
        </section>
      )}
      {all === null && <p className="dj-wait" aria-hidden="true" /> /* 给「按类别浏览」留着地方，页脚不先露出来又被顶下去 */}
      {Array.isArray(all) && (
        <section className="pro-card">
          <h3 ref={browse} tabIndex={-1}>按类别浏览<small>{tidy(["《解梦大全》", list.length, " 个梦中象征"])}</small></h3>
          <div className="pro-form"><label className="pro-wide">找一样东西<input type="search" value={find} maxLength={10} placeholder="如 桥、楼梯" onChange={(e) => setFind(e.target.value)} /></label></div>
          {find.trim() && (found1.length ? <ul className="dj-cards dj-found">{found1.map((d) => card(d))}</ul> : <p className="dj-basis">{tidy(`没有「${find.trim()}」这一条，换个近的说法，或把整个梦写在上面解。`)}</p>)}
          {!find.trim() && <div className="alm-groups">{themes.map((t) => <button key={t} type="button" aria-pressed={t === theme} onClick={() => setTheme(t === theme ? '' : t)}>{t}</button>)}</div>}
          {theme && !find.trim() && (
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

/** 折叠标题照里面的东西叫：诗、原文、占辞是书上的原话，不叫「推算依据」。 */
export const foldName = (e: BookEntry): string => (e.lines.some((l) => l.label === '诗') ? '诗和卜辞' : e.book === '《四民月令》' ? '原文' : e.lines.some((l) => l.label === '占辞') ? '占辞' : e.lines.some((l) => l.label === '原文') ? '原文和说明' : '推算依据');
function BookEntries({ entries }: { entries: BookEntry[] }) {
  return (
    <>
      {entries.map((e) => (
        <section key={e.book} className="pro-card">
          <h3>{tidy(e.book)}<small>{tidy(e.title)}</small></h3>
          {e.plain && <p className="dj-lead">{tidy([<b>白话</b>, "：", e.plain])}</p>}
          {e.lines.length > 0 && <details className="dj-about dj-book-lines" open={!e.plain}>
            <summary>{tidy(["看", e.book, "的", foldName(e)])}</summary>
            <dl className="dj-intro">
              {e.lines.map((l, i) => (
                <Fragment key={i}>
                  <dt>{tidy(l.label)}</dt>
                  {/* 地母经的诗、卜是韵文：宋体，一句一行（字不改） */}
                  {l.label === '诗' || l.label === '卜辞'
                    ? <dd className="dj-verse">{tidy(l.text.replace(/（疑[为作是][^）]*）/g, '').split('。').filter(Boolean).map((t, k) => <span key={k}>{t}。</span>))}</dd>
                    : l.fold ? <dd><details className="dj-about"><summary>{tidy(l.text.slice(0, l.text.indexOf('：')))}</summary>{l.text.slice(l.text.indexOf('：') + 1)}</details></dd>
                    : <dd>{tidy(l.text)}</dd>}
                </Fragment>
              ))}
            </dl>
          </details>}
        </section>
      ))}
    </>
  );
}

/** 《董公选择日要览》这天的好坏：按它标的等级（标题冒号后）算，好等级而书里又说「要谨慎」的算平常（第九轮 T2，z12-B1）。 */
export function dongScore(dong: BookEntry | undefined): -1 | 0 | 1 {
  if (!dong) return 0;
  const lv = dong.title.slice(dong.title.indexOf('：') + 1);
  if (/^(上吉|大吉|吉|次吉|又次吉|小吉|可用|小用)$/.test(lv)) return /要谨慎/.test(dong.plain) ? 0 : 1;
  if (/^(平|未标吉凶|按日干支分别论断)$/.test(lv)) return 0;
  return -1;
}
/** 节令里的月相，白话。 */
const MOON_SAY: Record<string, string> = { 朔日: '初一（新月）', 望日: '满月', 上弦: '上弦月', 下弦: '下弦月' };
/** 《诹吉便览》里的说法对应选日子的哪一件事：选日子这天是凶的，不照抄它说宜（D-0040「一处一个说法」）。结婚要按两人生肖看，对不上单日，不在里面。 */
const YI_EV: Record<string, EventId> = { 入宅: 'banjia', 移徙: 'banjia', 出行: 'chuxing', 开市: 'kaiye', 交易: 'qiyue', 立券交易: 'qiyue', 动土: 'dongtu', 修造: 'xiuzao', 安床: 'anchuang', 祭祀: 'jisi', 祈福: 'qifu', 求医疗病: 'qiuyi', 沐浴: 'muyu', 裁衣: 'caiyi' };
const DAY_EV = [...new Set([...BIG_IDS, ...Object.values(YI_EV)])];
/** 论日第一句：几部书合看，常办的大事哪几件能办、哪几件另挑（和选日子同一份等级）。逐件点名，不笼统说「大事另挑日子」。 */
export function daySum(tiers: Partial<Record<EventId, string>>): string {
  const [ok, no] = [bigOk(tiers as never), bigNo(tiers as never)].map((l) => (l.length ? `${l.slice(0, 4).join('、')}${l.length > 4 ? '这些' : ''}` : ''));
  return ok || no ? [ok && `${ok}能办`, no && `${no}另挑日子`].filter(Boolean).join('；') : Object.keys(tiers).length ? '常办的几件大事都只是「平」，可考虑' : '';
}
/** 时令那行的「这天也是…」：数九、三伏说到第几天（不说「是数九」）；只按一部书的算法落在这天的注「一说」。 */
export const jieSay = (date: string): string[] => jielingOf(date).map((x) => {
  const nm = /^这天是([^。]*?第 \d+ 天)/.exec(x.text)?.[1] ?? MOON_SAY[x.name] ?? (x.name === '入梅出梅' ? [...new Set((x.text.match(/这天[入出]梅/g) ?? []).map((s) => s.slice(2)))].join('、') : x.name);
  return x.text.startsWith('按') ? `${nm}（一说）` : nm;
});
function DayTool() {
  const now = nowParts();
  const [date, setDate] = useDraft('riqi', useSaved<string>() ?? now.date, '', undefined, now.date);
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | 'bad' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  // 第九轮 T2（z15-B3、z12-B1）：同一天今日页的宜忌（杨公忌、月忌、诸事不宜），总评先跟它走；取不到就只按古书说
  const [leaf, setLeaf] = useState<AlmanacLeafData | null>(null);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  // 第十一轮 r19-3：这天已定下要办的事，先说那件事的等级（和选日子同一份），老书的说法只作参考
  const mine = ran ? (Object.entries(readPicked()) as [EventId, string[]][]).filter(([, ds]) => ds.includes(ran)).map(([e]) => e) : [];
  const mineTier = useOften(ran ?? '', mine, 1);
  const sum = useOften(ran ?? '', ran ? DAY_EV : [], 1);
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
      const [t, lf] = await Promise.all([loadBookTables([...BOOK_DAY_TABLES, ...DAY_MORE_TABLES]), fetchLeaf(date).catch(() => null)]);
      setLeaf(lf && lf.date === date ? lf : null);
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
      <Form title="选一天" /* 设计复审 g4-48：表单标题说要填什么，不用问句 */ lead="看几部老书对这一天各自怎么说。这天能不能办事，「今日」和「选日子」已经合看过，不用来这里再查。1901 至 2099 年都能查。" /* 第十轮 p36-9：先说清和今日页同一结论，免得用掉一次才发现 */ onRun={run} busy={busy} stale={!!ran && ran !== date}>
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={date} min="1901-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} /><ZhDate value={date} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${res.length} 本古书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        <Fetching what="古书的资料" busy={busy} net={res === 'net'} retry={run} />
        {res === 'net' ? null : res === 'bad' ? <p className="alm-state is-error" role="alert">{tidy("这个日期推算不了，请换一个 1901–2099 年间的日期。")}</p> : Array.isArray(res) && ran && (() => {
          const dong = res.find((e) => e.book === '《董公选择日要览》');
          const zj = res.find((e) => e.book === '《诹吉便览》');
          const qin = res.find((e) => e.book === '《禽星易见》');
          const yi = (zj?.lines.find((l) => l.label === '宜')?.text.split('、') ?? []).filter((x) => x !== '诸事不宜');
          const bigBad = !!qin && /逢「暗金」|为「伏断」/.test(qin.plain);
          // 2026-12-16 改版：几部书合起来说这天偏好偏坏——董公吉凶为主，诹吉「诸事不宜」、禽星大忌各减一分
          // 第九轮 T2（z12-B1）：董公好坏按它标的等级算；「次吉」但书里又说「要谨慎」的算平常（原来按白话里有「谨慎」两字就算「说不好」，和「单书判断：次吉」并排打架）
          const dongV = dongScore(dong);
          // 第九轮 T2（z15-B3）：今日页这天逢杨公忌、月忌或诸事不宜的，总评先说诸事不宜（和今日页同一结论），古书说好的只作一部书的说法
          const lao = leaf ? laoJi(leaf.ji) : '';
          const allBad = !!leaf && (!!lao || leaf.ji.includes('诸事不宜'));
          // 2026-12-21 新用户试用：四离、四绝（季节交替前一天）今日页说大事都避开，这里却说「不错的日子」「大忌日：不是」
          const siLi = /四[离绝]日/.exec(leaf?.ji.join('、') ?? '')?.[0] ?? '';
          const score = allBad ? -1 : siLi ? Math.min(0, dongV) : dongV - (zj && !yi.length ? 1 : 0) - (bigBad ? 1 : 0);
          // 第十轮 p09-3 p22-2：先照抄今日页的总评，再说老书怎么讲；不再自己另起一个「总评」
          const todaySay = leaf ? leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers).text.replace(/^总的来说：/, '') : '';
          // 「没有能用的时辰」的不算能办（和选日子「另挑一天」同一结论）
          const heT = Object.fromEntries(DAY_EV.flatMap((e) => ((t) => (t ? [[e, t.none ? '凶' : t.tier]] : []))(sum.tierOn(e)))) as Partial<Record<EventId, string>>;
          const [heSay, heOk, heNo] = [daySum(heT), bigOk(heT as never), bigNo(heT as never)];
          const todayBad = /^(不算吉日|不太吉利)|大事不宜|大事另挑|最好另挑/.test(todaySay);
          // 第十轮复测 p22-N5：几本书有说好有说不好的，写「说法不一」并点名，不再笼统说「说得平常」（下一行就是《董公》大吉）
          const good = dongV > 0 ? `《董公选择日要览》说${dong!.title.slice(dong!.title.indexOf('：') + 1)}` : '';
          const bads = [dongV < 0 && '《董公选择日要览》说不好', zj && !yi.length && '《诹吉便览》说诸事不宜', bigBad && '《禽星易见》说是大忌日', siLi && !bigBad && `老说法里${siLi}大事都避开`].filter((x): x is string => !!x);
          const booksSay = good && bads.length ? `几本老书说法不一：${good}，${bads.join('，')}。` : good ? `老书里${good}。` : bads.length > 1 ? `${bads.join('，')}。` : bads.length ? `老书里${bads[0].replace(/^老说法里/, '')}。` : '下面几部老书说得平常。';
          const hou = houOf(...(ran.split('-').map(Number) as [number, number, number]));
          const jie = jieSay(ran);
          // 「袭爵受封」这类旧时官事不上要点，只列今天常办的事
          const yiOk = yi.filter((x) => !YI_EV[x] || !/凶/.test(sum.tierOn(YI_EV[x])?.tier ?? ''));
          const yiCommon = yiOk.filter((x) => YI_COMMON.includes(x));
          const yiShow = yiCommon.length ? yiCommon.slice(0, 6).map((x) => YI_PLAIN[x]) : yiOk.slice(0, 3);
          const bigName = qin?.plain.match(/逢「(暗金)」|为「(伏断)」/)?.slice(1).find(Boolean) ?? '';
          const jj = jiaojieOf(ran);
          // 第十一轮 r03-9 r05-13 r22-7 r36-6：不抄今日页的总评；D-0040：大字先说合看的（常办的大事哪几件能办），老书怎么讲放后面
          const clash = dongV >= 0 && (allBad || todayBad);
          const headSay = heOk.length ? `${heOk.slice(0, 3).join('、')}${heOk.length > 3 ? '等' : ''}能办` : heSay ? '没有特别合适办大事的' : sum.loading ? '正在看这天的等级…' : '能不能办，看「选日子」';
          return (
            <>
              {res.length > 0 && <Spend input={ran} />}
              <Answer
                tone={heOk.length ? 'ji' : heNo.length === BIG_IDS.length ? 'xiong' : 'ping'}
                head={`${Number(ran.slice(5, 7))}月${Number(ran.slice(8))}日：${headSay}`}
                // D-0040「一处一个说法」：第一句先说合看的（和选日子同一份等级），老书各自的说法放后面
                say={`${lao ? `这天逢${lao}。` : ''}${heSay ? `几部书合起来看：${heSay}（和「选日子」同一个结论）。` : '要办哪件事，以「选日子」里那件事的结论为准。'}上班、平常出门照常。${booksSay}老书各自的说法仅供参考。`}
                rows={[
                  ...mine.map((e): [string, ReactNode] => { const t = mineTier.tierOn(e)?.tier; return [`你定的${eventLabel(e)}`, <>{t ? `${t}，以这个为准` : '以选日子的结论为准'}<small><a className="dj-inline" href={`#/pick?e=${e}&m=${ran.slice(0, 7)}&d=${ran}`}>看这天的讲究和时辰</a>{tidy('；下面老书的说法只作参考')}</small></>]; }),
                  // 第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名，不再「单书判断」标董公、下一格注诹吉
                  ...(dong ? [['《董公选择日要览》', <>{dong.title.slice(dong.title.indexOf('：') + 1)}<small>{tidy(`另有一说，仅供参考${dongV === 0 && /要谨慎/.test(dong.plain) ? '；书里又说要谨慎' : ''}`)}</small></>] as [string, ReactNode]] : []),
                  // 推算 C12、第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名；v9-B2、v10-B4：总评偏凶的不列宜做的事
                  ...(zj && !sum.loading && (yi.length ? score >= 0 && yiShow.length > 0 : true) ? [['《诹吉便览》', <>{yi.length ? `宜${yiShow.join('、')}${yiOk.length > yiShow.length ? '等' : ''}` : '诸事不宜'}<small>{tidy(`另有一说，仅供参考${yiOk.length < yi.length ? '；和「选日子」说反的没有列' : ''}` /* 第八轮 P11（x4-B5）：今日页同一天可能忌破土 */)}</small></>] as [string, ReactNode]] : []),
                  ...(bigBad || siLi /* 第十一轮 r26-8：没逢上的不列，「不是」扫一眼像说今天不忌 */ ? [['大忌日', siLi && !bigBad ? <>{`是「${siLi.slice(0, 2)}」日`}<small>{tidy('季节交替的前一天，老说法大事都避开；和「今日」说的一样')}</small></> : <>{`是「${bigName}」日`}<small>{tidy("《禽星易见》另有一说，书里说诸事不宜，仅供参考") /* 第八轮 P11（x12 x14）：写明哪部书说的，不和上一行的《诹吉便览》连读 */}</small></>] as [string, ReactNode]] : []),
                  // 2026-12-16 第三轮：七十二候先说白话（「老虎开始求偶」），古名放小字
                  ['时令', <>{hou.plain}<small>{tidy(`${hou.qi}${HOU_NTH[hou.k]}「${hou.xieji}」${jie.length ? `；这天也是${jie.join('、')}` : ''}`)}</small></>],
                  // 第六轮 I-35：交节当天说清交节以前的时辰仍属上个月（和选日子、出日课同一说法）
                  ...(jj ? [['换节气', <>{jj.split('：')[0]}<small>{tidy(jj.split('：').slice(1).join('：') || '各书按交节以后的月份说')}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(["搬家、开业、结婚这类大事，到", <span key="a" className="nobr">「<a className="dj-inline" href={`#/pick?m=${ran.slice(0, 7)}&d=${ran}`}>选日子</a>」</span>, "按事挑。"]), /* 设计复审 g4：引号不进下划线；句尾「按事挑。」不拆行 */
                  // 第十一轮 r09-10：不是好日子的，不说「图个好彩头」
                  score > 0 && heOk.length > 0 && !clash ? '生日、纪念日在这天，图个好彩头。' : '生日、纪念日碰上这天不必在意，老书说的是办大事。',
                ]}
              />
              <ShareBar key={ran} tool="古书论日" path="riqi" big={`${cnDate(ran)}：${headSay}`} lines={[heSay && `几部书合起来看：${heSay}`, booksSay.replace(/。$/, '') /* 图上、复制的字各条都不带句号 */, `时令：${hou.plain}`].filter((x): x is string => !!x)} />
              <More title={`${res.length} 本古书各自怎么说`}>
                <BookEntries entries={res} />
              </More>
              {/* 七十二候、节令与月相、《四民月令》：各卡先一句白话，依据收起 */}
              {more.length > 0 && (
                <More title="这天的时令（七十二候、节令、古人这个月的家事）">
                  <BookEntries entries={more} />
                </More>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}

/** 做七排期（D-0021 第 29 条，第四轮 F-36）：填过世的日子，排出头七到七七、百日、周年、三周年（D-0022 第 39 点）；只排日期，不择日、不判吉凶。 */
function ZuoqiTool() {
  // 第十轮复测 z9-N4 z9-N6：日课单丧事定稿、上次排过的，过世日存在本机（不放进网址），进来直接排好
  const [kept] = useState(() => { try { const d = JSON.parse(localStorage.getItem('huangli.zuoqi') ?? '""'); return typeof d === 'string' && inRange(d) && d <= nowParts().date ? d : ''; } catch { return ''; } });
  const [date, setDate] = useDraft('zuoqi', useSaved<string>() ?? '', '', kept || undefined);
  // 第八轮二 pick#15（x20-W5、x20-RT4）：称呼（奶奶、外公）选填，印在图上、文字和日历里
  // 记下过的、这次开着填过的，回来称呼还在（N26-10）
  const [who0, setWho] = useDraft('zuoqi-who', readFamily().find((x) => x.kind === 'ji' && !!kept && x.from === kept)?.name.replace(/^亲人$/, '') ?? '');
  const who = who0.trim();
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
    try { localStorage.setItem('huangli.zuoqi', JSON.stringify(date)); } catch { /* 存不了就算了 */ } // 第九轮 X11（w6-B2）：选日子祭祀页认出做七那几天（只存本机）
  };
  useReplay(run, !!kept);
  const lunar = (d: string) => {
    if (!inRange(d)) return '';
    const l = Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar();
    return `农历${l.getMonthInChinese()}月${l.getDayInChinese()}`;
  };
  const [shared, setShared] = useState('');
  const week = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
  // 第六轮 I-18（D-0023 第 17 点）：排好的日期能复制、做成图发家族群；带农历
  const lines = (r: ZuoqiDay[]) => r.map((x) => `${x.label}：${cnDate(x.date)} ${week(x.date)}（${lunar(x.date)}）${x.note ? `，${x.note}` : ''}`);
  // 第九轮 T7（x9-RUI1）：图上一行放得下：和过世同一年的不写年份，括号里不写「农历」两字（大字下已写农历）
  // 第三十批：「按农历过世那天算」单列一行说一次，周年、三周年各自一行放得下（原来折成两行，行尾剩一个「按」字）
  const imgLines = (r: ZuoqiDay[]) => [...r.map((x) => `${x.label}：${x.date.slice(0, 4) === ran?.slice(0, 4) ? cnDate(x.date).slice(5) : cnDate(x.date)} ${week(x.date)}（${lunar(x.date).replace(/^农历/, '')}）`), ...(r.some((x) => x.note) ? ['周年、三周年按农历过世那天算'] : []), ...r.filter((x) => x.note?.includes('；')).map((x) => `${x.label}${x.note!.split('；')[1]}`)];
  return (
    <div className="dj-tool">
      <Form title="过世的日子" runLabel="排日期" onRun={run} stale={!!ran && ran !== date} showTitle>
        <Bad at={at('date')}><label>公历日期<DateBox type="date" required value={date} min="1901-01-01" max={nowParts().date} onChange={(e) => { setDate(e.target.value); setShared(''); }} />{ran !== date && <ZhDate value={date} /> /* 第八轮二 pick#15：排好后结果第一句已写「过世当天（2026年12月8日，农历…）」，不再「即 …」一行 */}</label></Bad>
        <label>称呼（选填）<input type="text" maxLength={8} placeholder="如：奶奶、外公" value={who0} onChange={(e) => { setWho(e.target.value); setShared(''); }} /></label>
      </Form>
      <Live say={Array.isArray(res) ? '头七到七七、百日、周年和三周年的日期已排出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {Array.isArray(res) && ran && (
          <>
            {/* fix16 E-22：换了日子重排的，再记一次（填错改一次后才锁） */}
            <Spend key={ran} input={ran} />
            {(() => {
              const today = nowParts().date;
              const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
              const qi = res.slice(0, 7);
              const coming = res.filter((x) => x.date >= today); // 第十一轮 r19-9：过了的不进日历
              const next = coming[0];
              // 设计复审 g5-24：全都过了的，不在每行写「已过」（原来一页 10 处），表上方说一句
              const allPast = res.every((x) => x.date < today);
              // 设计复审 g5-26：过世不在今年、或头七七七跨年的，大字带年份
              const passed = !!next && res[0].date < today; // 第十一轮 r19-6：头七过了的，大字写下一次是哪天
              const withY = [qi[0], qi[6]].some((x) => x.date.slice(0, 4) !== today.slice(0, 4));
              const pick = (x: ZuoqiDay) => `#/pick?e=jisi&m=${x.date.slice(0, 7)}&d=${x.date}&zq=${encodeURIComponent(x.label)}`;
              return (
                <>
                  {/* 2026-12-16 第二轮：一句话是头七、七七哪天；百日、周年在要点里；七次做七一张表 */}
                  <Answer
                    head={passed ? `${next.date === today ? '今天是' : '下一次是'}${next.label}：${(next.date.slice(0, 4) === today.slice(0, 4) ? md : cnDate)(next.date)} ${week(next.date)}` : `头七 ${(withY ? cnDate : md)(qi[0].date)}，七七 ${(withY ? cnDate : md)(qi[6].date)}`}
                    say={`${passed && next.date !== today ? '可以提前约好家人。' : ''}过世当天（${cnDate(ran)}，${lunar(ran)}）算第一天，每七天一次；日子是定的，不必另挑。` /* 设计复审 g5-22：从出处行挪来 */}
                    rows={res.slice(7).map((x, i, l) => [x.label, <><a className="dj-inline" href={pick(x)}>{cnDate(x.date)}</a> <span className="alm-nw">{week(x.date)}</span><small><span className="alm-nw">{lunar(x.date)}</span>{((rest) => (rest ? tidy(`，${rest}`) : null))([x.note !== l[i - 1]?.note && x.note?.replace(/^按农历过世那天算；?/, '') /* 2026-12-17：下面「各地的不同算法」已说按农历，只留取月底那半句 */, !allPast && x.date < today && '已过'].filter(Boolean).join('，'))}</small></>] as [string, ReactNode])}
                  />
                  <Todo
                    title="接下来"
                    items={[
                      ...(next && !passed ? [tidy(next.date === today ? `今天就是${next.label}。` : `下一次是${next.label}：${md(next.date)} ${week(next.date)}，可以提前约好家人。`)] : []),
                    ]}
                  />
                  {!allPast && <KeepJi death={ran} who={who} />}
                  {/* 第六轮 I-38：每一次都能点到选日子看那天祭祀拜神 */}
                  <p className="dj-scope">{tidy(`${allPast ? '这些日子都已过。' : ''}点日期，看那天祭祀拜神的宜忌和时辰。`)}</p>
                  <div className="dj-table is-short1 dj-zuoqi">
                    <table>
                      <thead><tr><th>哪一次</th><th>第几天</th><th>公历日期与农历</th></tr></thead>
                      <tbody>
                        {qi.map((x) => (
                          <tr key={x.label} className={x.date < today ? 'is-past' : undefined}>
                            <td>{tidy(x.label)}</td>
                            {/* 第六轮 L-19：WebKit 窄屏「第 14」「天」、「（农」「历冬月初七）」不拆开 */}
                            <td><span className="alm-nw">第 {x.day} 天</span></td>
                            <td><a className="dj-inline" href={pick(x)}>{cnDate(x.date)} {week(x.date)}</a><small className="alm-nw" style={{ display: 'block' }}>{lunar(x.date) /* 第八轮二 share#3（x20-B7）：农历日期整段一个文字块，繁体字表整段换成「十一月十三」（tidy 拆成「冬｜月十三」时漏换） */}{!allPast && x.date < today && '，已过'}</small></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <fieldset className="dj-share dj-exports no-print" disabled={ran !== date} aria-label="分享排期">
                    <button type="button" onClick={() => shareCard({ tool: '做七排期', list: true, big: `${who ? `${who}：` : ''}过世 ${cnDate(ran)}` /* 第九轮 T7（x9-RUI1）：两行时在「：」后断，不从年份中间断 */, sub: `${lunar(ran)}，过世当天算第一天`, lines: imgLines(res), file: '做七排期', sang: true })}>分享图片</button>
                    <button type="button" onClick={async () => setShared(await copyWords([`${who ? `${who}的` : ''}做七排期（问卦•黄历）`, `过世的日子：${cnDate(ran)}（${lunar(ran)}）`, ...lines(res), '过世当天算第一天，各地算法不同，请按家乡习惯', `${shareBase()}#/tuisuan/zuoqi` /* App 里 location 不是网址，发出去的写官网，和别的推算一样 */].join('\n')))}>复制文字</button>
                    <button type="button" disabled={!coming.length} onClick={async () => setShared(await deliverIcs(zuoqiIcs(coming, who), `${who ? `${who}的` : ''}做七排期`))}>加到日历</button>
                    {shared && <span role="status">{shared}{shared === NO_CALENDAR && <SettingsLink />}</span>}
                  </fieldset>
                  <p className="dj-scope">{tidy(coming.length ? `「加到日历」只加还没到的 ${coming.length} 个日期，加一次就好。` : '这些日子都已过，不用加到日历。')}</p>
                  <More title="各地的不同算法">
                    <p>{tidy("这里按最常见的算法排：过世当天算第一天，头七是第七天，七七是第四十九天，百日是第一百天。有的地方从过世第二天起算，每个日子往后一天。")}</p>
                    <p>{tidy("日子按你填的那一天算。夜里十一点以后过世的，有的地方算第二天；照家里长辈或请的师傅的算法，差一天的把日期改成第二天再排一遍。")}</p>
                    <p>{tidy("七七之后，有的地方每十天再「做旬」一次，做四次，到第一百天做百日；多数地方只做七。现在也有人家把四十九天缩成二十四天：头七、七七各七天，中间五次每两天一次。")}</p>
                    <p>{tidy("周年、三周年按农历过世那天算，满一年、满三年。过世在闰月的，按同名的平月；那个月没有这一天的，取月底。古礼的「大祥」和有的地方的「做三年」是满两年那天，早一年。")}</p>
                    <p>{tidy(`做七那天碰上农历初七、十七、廿七，有的地方叫「撞七」。这是民间的说法，书上没有，各地讲究还相反，照家里长辈的做法。${((z) => (z.length ? `这次${z.map((x) => `${x.label}（${lunar(x.date).replace(/^农历/, '')}）`).join('、')}是这样的日子。` : '这次没有碰上。'))(zhuangQi(res))}`)}</p>
                    <p>{tidy("哪一次最要紧、由谁来办，各地也不同。拿不准的照家乡习惯，问问家里长辈。")}</p>
                  </More>
                </>
              );
            })()}
          </>
        )}
      </div>
    </div>
  );
}

function YearTool() {
  const [year, setYear] = useDraft('nianjing', useSaved<string>() ?? String(new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)) /* 12 月起默认明年，同「本命与流年」 */);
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
      <Form title="选一个年份" onRun={run} busy={busy} stale={!!ran && ran !== year} lead={<>输入 1901 至 2099 年间的四位公历年份，看老书说这一年的年景。想看自己这一年怎样，到<a className="dj-inline" href="#/tuisuan/benming">本命与流年</a>。</>} /* 第十轮 p25-6：先指路，免得用掉一次才发现说的是天时 */>
        <Bad at={at('year')}><label>公历年份<input type="number" inputMode="numeric" min={1901} max={2099} value={year} onChange={(e) => setYear(e.target.value)} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${y} 年各书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        <Fetching what="古书的资料" busy={busy} net={res === 'net'} retry={run} />
        {Array.isArray(res) && (() => {
          const gz = yearGanzhi(y);
          const shu = ANIMALS[ZHI.indexOf(gz[1])];
          const dm = res.find((e) => e.book === '《地母经》');
          const yq = res.find((e) => e.book === '《黄帝内经·素问》');
          const sp = yearSpans(y);
          const lm = more.find((e) => e.book.startsWith('几龙治水'));
          const long = lm?.plain.match(/是(.+?)。/)?.[1];
          const longDay = lm?.lines.find((l) => l.label === '几龙治水')?.text.match(/辰日在(\S+?)，/)?.[1];
          // 大字只放《地母经》第一小句（320 宽不超过两行）；其余几句连同原诗收在「展开」里（地名、牲畜这些不上要点）
          const dmHead = cutAfter((dm?.plain ?? '').replace(/。$/, ''), '，；')[0];
          // 设计复审 g4-52：《素问》一句拆开——「总体某气偏重」作白话 say，上下半年留在「气候」一行，不说两遍
          const yqM = yq?.plain.match(/总体(.+?)；按司天、在泉，(.+?)。/);
          return (
            <>
              <Spend input={ran} />
              <Answer
                head={`${y}年：${gz}${shu}年${dmHead ? `，《地母经》说${dmHead.replace(/[，；]$/, '')}` : ''}`} // 推算 C10：只是一家之说，写明是哪部书
                // 第十轮 p26-5：「总体寒气偏重」和下一行「上半年偏热」摆在一起自相矛盾，只留上下半年那一句（总体的收在原话里）
                say="老书说的是一年的天时、收成，不是天气预报，也不是说哪个人。"
                rows={[
                  ['属相', <>{`${gz}年，属${shu}`}<small>{tidy(["从立春", <Nw key="d">{`（${cnDate(sp.lichun)}）`}</Nw>, "算新的一年"])}</small></>],
                  ...(yq ? [['气候（老说法）', <>{yqM ? yqM[2] : yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}<small>从大寒算起：<span className="alm-nw">{cnDate(sp.daHan)}</span>到<span className="alm-nw">{cnDate(sp.nextDaHan)}</span></small></>] as [string, ReactNode]] : []),
                  ...(long ? [['几龙治水', <>{long.split('、')[0]}<small>{tidy(`${longDay ? `正月${longDay}是第一个龙日（辰日）；` : ''}俗话说龙多反而少雨`)}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy([`想看${y}年对自己怎样，到`, <a key="b" className="dj-inline" href="#/tuisuan/benming">本命与流年</a>, '看你的属相和这一年合不合。']),
                  tidy(["想挑这一年办事的日子，到", <span key="a" className="nobr">「<a className="dj-inline" href="#/pick">选日子</a>」</span>, "按事看。"]) /* 「 不落在行尾，同古书论日 */,
                  '过年时把「几龙治水」、春牛颜色这些老风俗讲给家里人听，图个热闹。',
                  '种地、出远门请看天气预报。',
                ]}
              />
              <ShareBar key={ran} tool="古书论年" path="nianjing" big={`${y}年：${gz}${shu}年`} lines={[dmHead && `《地母经》说${dmHead.replace(/[，；]$/, '')}`, yq && `气候（老说法）：${yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}`, long && `几龙治水：${long.split('、')[0]}`].filter((x): x is string => !!x)} />
              <More title="两部古书的原话（《地母经》的诗、《黄帝内经·素问》五运六气）">
                <BookEntries entries={res} />
              </More>
              {/* 春牛芒神：默认按《协纪辨方书》，三本书不同的几项列表对照 */}
              {niu && (
                <More title="春牛的颜色：立春的泥牛和芒神">
                  <p>{tidy(`旧时立春前造泥牛和赶牛的芒神，按年份和立春的日子定颜色、模样，看一眼就知道这年农事早晚。立春 ${cnDate(niu.lichun)}，${niu.dayGz}日。${niu.plain}`)}</p>
                  {/* 已在「展开」里，不再套一层折叠（套在 grid 的 details 里，320 宽表格把整块撑出屏幕） */}
                  <h4>怎么推的</h4>
                  <dl className="dj-intro">
                    {niu.same.map(([k, v]) => <Fragment key={k}><dt>{tidy(k)}</dt><dd>{tidy(v)}</dd></Fragment>)}
                  </dl>
                  <p className="pro-why">{tidy('下表几项各书不同；上面的春牛按清代官修的《协纪辨方书》，《鳌头通书》与它相同。')}</p>
                  {/* 2026-12-17：手机上第四列被切掉、「牛口、牛尾」挤成三行：部位不折行，「黄（立春日干）」拆成颜色＋小字依据 */}
                  <div className="dj-table is-short1 dj-niu">
                    <table>
                      <thead><tr><th>部位</th><th>协纪</th><th>臞仙</th><th>玉匣记</th></tr></thead>
                      <tbody>{niu.diff.map((r) => <tr key={r.part}><td>{tidy(r.part)}</td>{[r.xieji, r.quxian, r.yuxia].map((v, k) => <td key={k}>{((m) => (m ? <>{m[1]}<small className="dj-cell-src">{m[2]}</small></> : tidy(v)))(/^([^（]+)（(.+)）$/.exec(v))}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                </More>
              )}
              {more.length > 0 && (
                <More title="另外几部书说这一年（几龙治水、岁占等）">
                  <BookEntries entries={more} />
                </More>
              )}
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
/** 和房子朝向相关的几件事（都会看「我家」朝向与生年）。开业：店门朝向排推荐时辰（AI 用户 n1、n5、u5）。 */
// 第四轮 I-37：加安床、安灶、泥壁粉刷；第五轮 I-10：加室内装修（只看日子，不按朝向开山，下面另说一句）
// 第十一轮 r22-4、r34-7：好坏不看朝向的两件放最后，选之前就写明
const ZX_EVENTS: EventId[] = ['banjia', 'anchuang', 'anmen', 'anzao', 'dongtu', 'nibi', 'xiuzao', 'shangliang', 'kaiye', 'zhuangxiu'];
const ZX_NOFACE: Partial<Record<EventId, string>> = { kaiye: '（朝向只用来挑时辰）', zhuangxiu: '（不看朝向）' };
/** 白天的时辰（卯到酉）排在夜里前面（第四轮 I-15，与选日子一样先列白天）。 */
const DAY_ZHI = '卯辰巳午未申酉';
const dayFirst = <T extends { zhi: string }>(l: T[]) => [...l].sort((a, b) => Number(!DAY_ZHI.includes(a.zhi)) - Number(!DAY_ZHI.includes(b.zhi)));
/** 坐向工具发给服务器的「我家」：和选日子同一个 zhuFor（妻子的出生年也带上，AI 用户 u1、u4、n3、y3；以妻子为主时换位，B-12），只换朝向与（改过的）主事人生日。 */
export const zxZhu = (jia: Jia, shan: string, birth: string, event?: string): Zhu => {
  const k = wifeLead(jia) ? (['nvBirth', 'nvTime'] as const) : (['birth', 'time'] as const);
  // 第六轮 I-03：「我家」没填大人的生日（新用户直接在这里填自己的生日），就是「你」一个人，不假设有丈夫、妻子
  const solo = soloOf(jia);
  // 第九轮回归（v14-B2）：手填的生日和这一套主事人的不同，是另一个人（多半是自己）——按「你」一个人算，不套这一套的称呼、不带配偶
  if (typedBirth(jia, birth)) return zhuFor({ single: true, birth, shan, ...(jia.single ? { sex: jia.sex } : {}) }, event) ?? { shan }; // 一个人那一套改生日：性别照这一套（单身女性的出生年同时当女命）
  return zhuFor({ ...jia, [k[0]]: birth || undefined, [k[1]]: birth === jia[k[0]] ? jia[k[1]] : undefined, shan, noHouse: undefined, ...(solo ? { single: true } : {}) }, event) ?? { shan };
};
/** 坐向工具里手填了和「我家」这一套主事人不同的生日。 */
export const typedBirth = (jia: Jia, birth: string) => !!birth && birth !== (leadBirth(jia) ?? '');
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
    年: yr === p.y ? `那一年（${yr}年）` : `那一年（还没到立春，算${yr}年）`,
    月: `那个月（${a.getMonth()}月${a.getDay()}日–${b.getMonth()}月${b.getDay()}日）`,
    日: `当天（${p.m}月${p.d}日）`,
    时: zhi ? `那个时辰（${zhi}时，${ZHI_HOUR[zhi] ?? ''}，${hourTag(zhi)}）` : '时辰',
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
/** 页面上不带卷数、书页（「《协纪辨方书》卷三十三」→「《协纪辨方书》」）。 */
/** 一串时辰、日期用顿号连起来，每一项不从中间断行（「07–09|点」）。 */
// 分隔号跟在前一项里（放在两项之间会在窄屏单独掉成一行）
// end：句尾标点跟最后一项一起不拆（审图 2026-12-21：「避开东北、西北｜。」）
/** 分隔符和前面的「）」一起量：「（7–9 点，早上）、」两个标点之间不空一大格。 */
const nwList = (l: string[], sep = '、', end = '') => l.map((x, i) => <Nw key={i}>{`${x}${i < l.length - 1 ? sep : end}`}</Nw>);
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
/** 还能挑的日子：往后的，或今天下午五点以前；晚上不叫人换成今天（r17-N2）。 */
const later = (d: string) => ((c) => d > c.day || (d === c.day && c.h < 17))(nowClock());
function ZuoxiangTool() {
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
  const [ln, on] = solo ? jiaNames({ ...jia, single: true }) : wifeLead(jia) ? jiaNames(jia).reverse() : jiaNames(jia);
  const fz = zxZhu(jia, form.shan, form.birth, form.event || undefined);
  // 第五轮 B-01：安床、安灶本来就看女主人、不换位，以妻子为主时 gz 仍是丈夫；按 who 对上名字，生肖不再标反
  const leadFirst = solo || typedBirth(jia, form.birth) || fz.who?.[0] === ln;
  const run = async () => {
    // 按表单从上到下查，错话写在那一栏下面；校验不过不发请求、不记免费次数
    // 选日子的资料从 MIN_DAY（1901 年 2 月 19 日）起，原来 1901 年 1 月 1 日到 2 月 18 日也能提交
    // 第八轮 P3（k7-T2）：室内装修不看朝向，不要求选
    const why: [string, string] | null = !form.shan && form.event !== 'zhuangxiu' ? ['shan', '先选房子大门朝向，再点「测算」。']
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
    noteBirth({ birth: form.birth });
    const zhu = zxZhu(jia, form.shan, form.birth, form.event);
    try {
      const [basis, month] = trial ? await fetchZuoxiangTrial(form.date, form.event as EventId, zhu).then((r) => [r.basis, r.month] as const) : await Promise.all([fetchBasis(form.date, form.event as EventId, undefined, zhu), fetchEvent(form.date.slice(0, 7), form.event as EventId, undefined, zhu)]);
      // 这个月没有能挑的，当场给往后最近的一天、更好的一天（v10-N4、r17h-4）：和选日子、首页同一处算（aheadDay），朝向和生日照这里填的
      const from = nowParts().date, m0 = form.date.slice(0, 7);
      const near = m0 < from.slice(0, 7) || month.days.some((d) => isGood(d) && later(d.date) && !noHourDay(d)) ? null
        : await aheadDay(from, form.event as EventId, jia, [from, `${m0}-01`].sort()[1], (m, e, f, _c, _z, ...rest) => fetchTeaser(m, e, f, undefined, zhu, ...rest)).catch(() => null);
      setRes({ basis, month, near });
    } catch (e) {
      setRes(e instanceof AlmanacLocked ? 'locked' : / 400\b/.test(String((e as Error)?.message)) ? 'bad' : 'net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(() => { if (!otherSet) void run(); });
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEKDAY[new Date(`${d}T12:00:00`).getDay()]}）`;
  const gz = leadFirst ? fz.gz : fz.nv;
  const j = res && typeof res === 'object' ? res.basis.judged : null;
  const today = nowParts().date;
  // 第六轮 I-37：免费试用给前三名（D-0023 第 31 点「维持给前三名」），会员给前五名
  // fix16 E-17a：和选日子同一口径，时段里没有能用时辰的日子不列（noHourDay），下面另说一句
  const ahead = res && typeof res === 'object' ? res.month.days.filter((d) => isGood(d) && later(d.date)) : [];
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
            <summary>{tidy("朝向和生日怎么填")}</summary>
            <ol>
              <li>{tidy("选是哪一处房子（「我家」里填过的会列出来），或直接选大门朝向。不确定的话，站在大门里、面朝门外，" + (canCompass() ? '点「用手机量」。' : '用手机指南针看。'))}</li>
              <li>{tidy(["生日默认用「我家」填的，用来推出生年；也可以改。", jia.single ? '' : solo ? '「我家」里填了配偶的，也一起看配偶的出生年。' : `「我家」里填了${on}的，也一起看${on}的出生年。`])}</li>
              <li>{tidy("选要办的事和日子，点「测算」。")}</li>
            </ol>
          </details>
        }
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
        <Bad at={at('birth')}><label><span>{tidy(`${ln}的生日（公历，选填）`)}</span><DateBox type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value })} /><ZhDate value={form.birth} extra={gz ? `，属${ANIMALS[ZHI.indexOf(gz[1])]}` : ''} /></label></Bad>
        <Bad at={at('event')}><label>要办的事
          {/* 第五轮 B-34：换成搬家入宅时，还按「家」的就换到名字带「新」的那一处（和选日子一样） */}
          {/* 第八轮 P2（k7-B2）：动土、修造等也和选日子一样，还按「家」的换到勾了「要搬进的新家」的那一处 */}
          <select value={form.event} onChange={(e) => { const ev = e.target.value as EventId; const dp = form.place === '家' ? defaultPlace(jia, ev) : ''; const nw = dp ? places.find((p) => p.name === dp) : undefined; set({ event: ev, ...(nw ? { shan: nw.shan, place: nw.name } : {}) }); }}>
            {!form.event && <option value="">请选择</option>}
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
        const span = spanOf(ran.date, ran.time);
        const solo = soloOf(jia) || typedBirth(jia, ran.birth); // 第九轮回归（v14-B2）：手填别人的生日按「你」一个人说
        const rz = zxZhu(jia, ran.shan, ran.birth, ran.event);
        const hasBirth = !!(rz.gz || rz.nv);
        const ow = xzOwners(rz, solo);
        const jw = jia.single && !typedBirth(jia, ran.birth) ? jiaNames(jia)[0] : solo ? '你' : '我家'; // 第九轮 DB（w7-R2）：一个人时写称呼（没填写「你」），不说「你家」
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
        const taisui = [[rz.gz, rz.who?.[0]], ...(solo ? [] : [[rz.nv, rz.who?.[1]]])].filter(([g, n]) => g && n && ZHI[(ZHI.indexOf(g[1]) + 6) % 12] === yz).map(([g, n]) => `${n}属${ANIMALS[ZHI.indexOf(g![1])]}，这一年太岁相冲，整年留意就好（不影响这天的好坏）`);
        if (!rows.年.some((x) => x.text.includes('太岁'))) rows.年.push(...taisui.map((text) => ({ mark: '·', text })));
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
        const mind = rows.日.filter((x) => x.mark === '·' && /冲/.test(x.text)).map((x) => noJuan(x.text).replace(/。$/, ''));
        // 2026-12-16 创始人：「避开」不只列冲你家的，这件事常办的时段里本身是凶、大凶的时辰也列（例：2027-01-20 搬家巳时大凶）；按一天的先后排
        const DAY_ORDER = '寅卯辰巳午未申酉戌亥子丑';
        const badSelf = hours.filter((x) => xiongH(x.verdict) && win.includes(x.zhi) && !badH.includes(x));
        const avoidH = [...badH, ...badSelf].sort((a, b) => DAY_ORDER.indexOf(a.zhi) - DAY_ORDER.indexOf(b.zhi));
        const rec = new Set(recH.map((x) => x.zhi));
        const notRec = (x: (typeof hours)[number]) => notRecWhy(x, rec, ban, win);
        const cell = (l: { mark: string; text: string }[]) => (l.length ? l.map((x) => <p key={x.text}>{tidy([x.mark, " ", noJuan(x.text)])}</p>) : hasBirth ? '没有冲克，也没有特别相合' : '和大门朝向没有冲克');
        // 2026-12-16 第二轮：一句话是这天几等、几点最好；为什么、年月日逐项收进「展开」
        const lv = levelText(j);
        const good = isGood(j);
        const hl = hoursLine(hours, ban, win)?.replace(/^好时辰：/, '');
        // 推算 C9：几条不合都写出来，条数和逐项对得上（原来只写第一条「有一点不合」，展开里却有两条）
        const fams = xz?.veto.length ? xz.veto : xz?.minor.length ? xz.minor : (xz?.good ?? []).slice(0, 1);
        const fam = fams[0];
        // 第九轮 T6（k13-T4）：说清是年、月还是当天这一层（「今年有一点不合」和月表「这天相合」不打架）
        const layer = (x: string) => (/今年|太岁|五黄|年克|阴府/.test(x) ? '今年' : /月建/.test(x) ? '这个月' : '这天');
        const nTxt = (n: number, unit: string) => isXiong && n === 1 ? '不合' : `有${n > 1 ? `${['', '一', '两', '三', '四', '五'][n] ?? n}` : '一'}${unit}不合`;
        const famSay = xz?.veto.length ? `${layer(xz.veto[0])}${nTxt(xz.veto.length, '条')}` : xz?.minor.length ? `${layer(xz.minor[0])}${nTxt(xz.minor.length, isXiong ? '处' : '点')}${!isXiong /* D-0040：凶日不接「这天本身相合」 */ && layer(xz.minor[0]) !== '这天' && xz.good.some((x) => layer(x) === '这天') ? '，这天本身相合' : ''}` : xz?.good.length ? '相合' : hasBirth ? '没有冲克' : '没填生日';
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
        const why = (isXiong && leadReason(j, { single: solo, owners: ow }).replace(/。$/, '')) || (xz?.veto.length ? (lv === '大凶' ? `几部古书合看，这一天本身就是大凶；另外${vetoSay.replace(/^有一条/, '还有一条')}` : `${vetoSay}，所以只算凶`) : xz?.minor.length && base && base !== lv && isXiong ? `因为和${with0}不合${oldSay}` : xz?.minor.length && base && base !== lv ? `和${with0}有${xz.minor.length > 1 ? '几' : '一'}点不合${oldSay}，所以${TIERS.indexOf(lv as ZongTier) > TIERS.indexOf(base as ZongTier) ? '差一些' : '更好'}` /* 第八轮二 pro#2（P3-2，k13）：不写「所以算「平」」（say.ts 把它当升等改成「所以更好」，说反了）；第八轮 T1.5：不说「本来是平……降成凶」；P3（k13）：旧书讲究那一步分开说，不全算到「和你家」 */ : xiongH(base || lv) ? `几部古书合看，这一天本身就不好${xz?.minor.length ? `，和${with0}也不合` : ''}` : '');
        const people = zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia));
        const whoSay = !hasBirth ? (ran.event === 'zhuangxiu' ? '没填生日，只看这一天本身。' : '没填生日，只按大门朝向看。') : `按${people.replace(/，/g, '、')}${ran.birth && ran.birth !== (leadBirth(jia) ?? '') ? '（生日是这里填的）' : `（生日取自「我家」${jia.name && jia.name !== '我家' /* 第十轮 y3-N5：默认名不说「我家的我家」 */ ? `的「${jia.name}」` : ''}）`}算。`;
        const evNote = ran.event === 'kaiye' ? '开业的好坏不看朝向，店门朝向只用来挑时辰。' : ran.event === 'zhuangxiu' ? '要破土、打地基的选「破土动工」。' : '';
        const nearA = (d: string) => <a className="dj-inline" href={`#/pick?e=${ran.event}&m=${d.slice(0, 7)}&d=${d}`}>{daysTo(d, today) > 300 ? cnDate(d) : md(d)}</a>;
        // 人和房子一起问的：不合的全在人身上，房子没事也说一声（r17h-4）
        const houseOk = !ZX_NOFACE[ran.event as EventId] && (xz?.veto.length || xz?.minor.length) && ![...(xz?.veto ?? []), ...(xz?.minor ?? []), ...mind].some((x) => /房子|坐向|朝向|大门|五黄/.test(x)) ? `，都在人身上；${dir(ran.shan)}，没有不合` : '';
        const lvTone = lv === '上吉' || lv === '次吉' ? 'ji' : xiongH(lv) ? 'xiong' : 'ping';
        return (
          <>
            <Spend input={ran} />
            <Answer
              tone={lvTone}
              // 第十轮 p22-4 p24-7 v10-N7：凶日只说换一天，不再列好时辰、「挑某时办最稳妥」
              head={`${md(ran.date).replace(/（.*$/, '')}：${lv}${!good ? '，换一天办' : recH[0] ? `，${recH[0].zhi}时最好` : ''}`}
              // 第九轮 T6（v14-B2、v13-B5）：结果头一句写明按谁的出生年算（生日从「我家」当前一套带入，也可能是手填的）
              say={`${whoSay}这天办「${eventLabel(ran.event as EventId)}」：${verdictOf(j).replace(/^但/, '')}。${why ? `${why}。` : ''}${evNote}`}
              rows={[
                ['看的是', <>{nwList([ran.event === 'zhuangxiu' ? '室内装修不看朝向' : ran.place && ran.place !== '家' ? `${ran.place}${dir(ran.shan)}` : dir(ran.shan), ...zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia)).split(/[，、]/)].filter(Boolean), '，')}<small>{tidy(same ? `和「${plName}」的资料一致` : places.length ? '改过生日或朝向，和「选日子」里按「我家」挑的不一定一样' : hasBirth ? '' : ran.event === 'zhuangxiu' ? '没填生日，只看这一天本身' : '没填生日，只看大门朝向')}</small></>],
                // 第十一轮 r17-8、r22-4：日子本身不好时直说，不只写「相合」；没用到房子的不说「人和房子」
                [ZX_NOFACE[ran.event as EventId] ? '和人合不合' : '人和房子合不合', <>{isXiong && hasBirth && !xz?.veto.length && !xz?.minor.length ? `${xz?.good.length ? '合得来' : '没有冲克'}，是这天本身不好` : tidyWords(famSay + houseOk)}{fam || mind.length ? <small>{tidy([...fams.map((x) => noJuan(plainXz(x, solo, false, ow)).replace(/。$/, '')), ...mind].join('；'))}</small> : !hasBirth ? <small>{tidy("填了生日，再看和家里人的生年合不合")}</small> : null}</>],
                ...(h && good ? [['你填的时辰', <>{tidy(`${PERIOD[span.zhi] ?? ''}：${h.verdict}`)}<small>{tidy(`${xiongH(h.verdict) && !mineOf(h.bad, solo, ow, shopN).length ? '这个时辰本身不宜办这件事；' : ''}${[...mineOf(h.bad, solo, ow, shopN), ...mineOf(h.good, solo, ow, shopN)].join('；') || `和${jw}没有特别的冲合`}`)}</small></>] as [string, ReactNode]] : []),
                ...(hl && good ? [['好时辰', <>{nwList(hl.split('、'))}{(recH.length > 1 || moreH.length > 0) && <small>{tidy([recH.length > 1 ? `按钟点先后列；最好的是${recH[0].zhi}时` : '' /* v13-B5：标题「戌时最好」下面辰时在前 */, moreH.length ? `${moreH.map(hourLabel).join('、')}也很好` : ''].filter(Boolean).join('；'))}</small>}</>] as [string, ReactNode]] : []),
              ]}
            />
            {solo && <SaveBirth me={{ birth: ran.birth }} />}
            <Todo
              items={[
                ...(best.length ? (isGood(j) ? [] : [`换成${md(best[0].date)}（${levelText(best[0])}）${best.length > 1 ? '，或下面列的别的日子' : ''}。`])
                  : ran.date.slice(0, 7) < today.slice(0, 7) ? ['这个月已过，请选本月或之后的月份。']
                  : [<>{tidy(`${Number(ran.date.slice(5, 7))}月剩下的日子里没有合适的${res.near ? '。' : '，可以换下个月再看。'}`)}{res.near && <>{res.near.best ? '最近 ' : `最近${res.near.t === '平' ? '能办的一天' : '的好日子'}是 `}{nearA(res.near.d)}{res.near.best && <>，更好的 {nearA(res.near.best.d)}</>}。</>}</>]),
                // 第四轮 I-34：避开的时辰写出钟点（如开业的店避开午时 11–13 点）
                // 设计复审 g4-50：要避开的比好时辰多时，不列一长串避开的，直说挑哪几个好时辰
                ...(!good ? [] : avoidH.length && recH.length && recH.length < avoidH.length ? [<>挑{nwList([...recH].sort((a, b) => DAY_ORDER.indexOf(a.zhi) - DAY_ORDER.indexOf(b.zhi)).map(hourLabel))}办最稳妥{ran.event === 'kaiye' ? '（开门、剪彩这一刻）' : ''}；另有 {avoidH.length} 个时辰要避开，原因见下面逐项。</>]
                  : avoidH.length ? [<>避开{ran.event === 'kaiye' ? <>{nwList(avoidH.map(hourLabel), '、', '：')}开门、剪彩这一刻避开就行，营业<span className="alm-nw">照常。</span></> : nwList(avoidH.map(hourLabel), '、', '。')}</>] : []),
                // 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶时提醒（不改等级）
                ...(expecting(jia, ran.date) && taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId) ? [`${taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId)}。`] : []),
                ...(expecting(jia, ran.date) && youshenPreg(j.ganzhi, ran.event) ? [`${youshenPreg(j.ganzhi, ran.event)}。`] : []), // 第八轮 R4-1：安床日游神只给家有孕妇的
                <>到「<a className="dj-inline" href={`#/pick?e=${ran.event}&m=${ran.date.slice(0, 7)}`}>选日子</a>」看{eventLabel(ran.event as EventId)}整个月的日子。</>,
              ]}
            />
            <ShareBar key={JSON.stringify(ran)} tool="房子朝向配日子" path="zuoxiang" big={`${cnDate(ran.date)}：${lv}`} lines={[`这天办「${eventLabel(ran.event as EventId)}」，${ran.event === 'zhuangxiu' ? '室内装修不看朝向' : dir(ran.shan)}`, `和${jw}：${famSay}`, ...mind.map(sayPage) /* 和页面同一句（页面过 tidy，这里是纯文字） */, ...(hl && good ? [`好时辰：${hl}${moreH.length && recH.length + moreH.length <= 3 ? `；${moreH.map(hourLabel).join('、')}也很好` : ''}`.replace(NOON_TAG, '')] : []) /* 图上一条最多两行（D-0047 第 53 条）：钟点留着，「早上」「下午」省掉；连「也很好」的超过三个时辰，只列好时辰 */]} />
            {best.some((b) => b.date !== ran.date) && <section>
              <h3 className="dj-h">{Number(ran.date.slice(5, 7))}月可选的日子</h3>
              {onlyFlat && <p className="dj-scope">{tidy("这个月都只是「平」。想挑吉日，可以看看别的月份。")}</p>}
              {best.length > 1 && <p className="dj-scope">{tidy("先按好坏排；同一等级的照「选日子」的先后（逢月忌日、俗忌的排后）。")}</p>}
                <div className="dj-zx-days">
                  <TagTable
                    caption={`${Number(ran.date.slice(5, 7))}月可选的日子`}
                    rows={best.map((b) => {
                      const l = zxRows(b.zonghe?.xz, solo, ow);
                      const first = [...l.日, ...l.月, ...l.年].find((x) => x.mark !== '·');
                      const b5 = levelText(b);
                      return {
                        tone: b5 === '上吉' || b5 === '次吉' ? 'ji' : 'ping',
                        tag: b5,
                        main: md(b.date),
                        // 第四轮 I-47：不利的一条不当理由写，改作「留意」
                        // 第八轮 P3（z14-T3）：月忌日、俗忌也标出来（同级排后的原因）
                        sub: tidy(`${!first ? (hasBirth ? '和我家不相冲' : '填了家人生日，可再看合不合') : first.mark === '✓' ? noJuan(first.text) : `留意：${noJuan(first.text)}`}${b.zonghe?.why?.some((w) => w.startsWith('交节当天没有能用的时辰')) || b.cautions?.some((c) => c.startsWith('这天没有能用的时辰')) ? '；交节当天没有能用的时辰' : ''}${/(初五|十四|廿三)$/.test(b.lunarLabel ?? '') ? '；逢月忌日（初五、十四、廿三）' : ''}${dayTags(b).map((t) => `；${t}`).join('')}`),
                      };
                    })}
                  />
                </div>
              {/* fix16 E-19：不足三名时不说「列前三名」 */}
              {trial && best.length >= 3 && <p className="dj-scope">{tidy("免费试用列前三名，会员最多可看五名。")}</p>}
            </section>}
            <More title={whyLow ? `这一天为什么是「${lv}」（年、月、日、时辰逐项）` : '这一天和人、房子合不合（年、月、日、时辰逐项）' /* 2026-12-22：没有要解释的原因时，下面逐项常是「一般」「好」，标题不再问「为什么是大凶」 */}>
              {whyLow && <p>{tidy(noJuan(whyLow))}</p>}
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

// ================= 起名 =================
/** 起名（与解梦的繁转简）用的字库、五格、读音等表：只取一个紧凑包，解开后与原表同形（第三轮试用 M-08：原来 11 个原始表约 1.7MB）。 */
export const qmTables = () => loadBookTables(['sources/data/qiming-app.json']).then((r) => unpackQiming(r['qiming-app.json']) as BookTables);
/** 某山在哪个方向（「午（南）」）；一串山名逐个标。白虎黄泉表里有两格写卦名（离、坎），照方向说。 */
const fangOf = (s: string) => `${s}（${menXiang(xiangOf(s)).dir}）`;
const GUA_FANG: Record<string, string> = { 离: '离（南）', 坎: '坎（北）' };
const fangs = (t: string | null | undefined) => (t ? [...t].map((c) => (SHAN_RING.includes(c) ? fangOf(c) : GUA_FANG[c])).filter(Boolean).join('、') : '');
/** 只说方向（「东南、西南」），不出山名。 */
const posOf = (s: string) => menXiang(xiangOf(s)).dir;
const poss = (cs: string[] | string) => [...cs].filter((c) => SHAN_RING.includes(c)).map(posOf).join('、');
/** 《永吉通书》坐山表原话里的山名逐个标方向；「入宅门震天巽生离延」说成白话；「黄泉煞宜」照「忌」说（和 menMain 一样当忌方算）。 */
const j8Say = (t: string | null) => (t ?? '').replace('入宅门震天巽生离延', '入宅的门宜在东、东南、南').replace('黄泉煞宜', '黄泉煞忌').replace(new RegExp(`[${SHAN_RING.join('')}]+`, 'g'), (m) => fangs(m));

/** 2026-12-15「选风水」：按房子坐向列各书说的开门、放水忌方，八方来水吉凶，八煞，兼向，五鬼运财；全在本机算，只列书上的说法。 */
function MenshuiTool() {
  const [jia] = useJia();
  const [sel] = usePlace(jia, 'anmen'); // 第八轮 P2（k7-B2）：和选日子安门一样，勾了「要搬进的新家」的默认新房
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank = { shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', jian: '', long: '' };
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
  const hq = res?.huangquan;
  return (
    <div className="dj-tool">
      <Form
        title="房子朝向"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, jian: '' })}>{p.name}</button>)}
          </p>
        )}
        <ShanPick at={at('shan')} value={form.shan} onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '', jian: '' })} />
        {/* 2026-12-16：一直在，没选朝向时灰掉（原来选了朝向才冒出来，下面整块往下跳） */}
        <label><span>{tidy('门有没有偏一点（兼向，选填）')}</span><Hint>{JIAN_HINT}</Hint>
          <select value={form.jian} disabled={!form.shan} onChange={(e) => set({ jian: e.target.value })}>
            <option value="">{form.shan ? '不兼，或不知道' : '先选上面的大门朝向'}</option>
            {form.shan && jianOptions(form.shan).map((j) => <option key={j} value={j}>{jianSay(menXiang(form.shan).dir, posOf(xiangOf(j)))}（坐{form.shan}兼{j}）</option>)}
          </select>
        </label>
        <label><span>{tidy('屋后山势从哪边来（来龙，选填）')}</span><Hint>风水说的「龙」是山脉、高地：房子背后的山或地势是从哪个方向一路延伸过来的。城里楼房一般不论，不知道就不选。</Hint>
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
          // 一方里有忌门忌水的就不算「水从哪来好」（原来「不宜来水：南」「水从哪来好：南」两句打架）
          const goodG = GONG8.filter(([n, t]) => n && ![...t].some((c) => main.hq.includes(c) || main.sha.includes(c)) && [...t].filter((c) => main.good.includes(c)).length >= 2).map(([n]) => n);
          const w = res.wugui;
          const doorSpot = (c: string): { tone: Tone; tag: string } | undefined => (main.hq.includes(c) ? { tone: 'xiong', tag: '门水都忌' } : main.sha.includes(c) ? { tone: 'xiong', tag: '忌来水' } : main.good.includes(c) ? { tone: 'ji', tag: '来水吉' } : undefined);
          const j8 = hq.j8?.filter((x) => x && !/黄泉宜/.test(x)) ?? [];
          return (
            <>
              <Spend key={`spend:${JSON.stringify(ran)}`} input={ran} />
              <Answer /* 设计复审 g4：方位讲究不是这天的吉凶，用默认的金色条，红色只留给九宫格里的「门水都忌」 */
                head={`${poss(main.hq)}：别开门，排水口也别朝这边`}
                say={`${where}大门朝${menXiang(res.shan).dir}（古书叫坐${res.shan}山）。`}
                rows={[
                  ['门和排水口', <>{'别朝'}{nwList(poss(main.hq).split('、'))}<small>{tidy('门指大门、院门；排水口指阳台、院子往外排水的口，不是水龙头')}</small></>], // 第十一轮 r17-7：「黄泉」只留在下面「各部古书怎么说」
                  ['怕路和河冲来', <>{nwList(poss(main.sha).split('、'))}<small>{tidy("这一方不宜有路、河冲着来，也不宜有高楼压着")}</small></>],
                  ['路和河来得好', <>{goodG.length ? nwList(goodG) : '见「整张方位图」里标「来水吉」的格子'}<small>{tidy(goodG.length ? '河、沟、路从这几方来，书上说好；一方三格里多数标「来水吉」的才列，单独一格的看「整张方位图」' : '河、沟、路从这些格子的方向来，书上说好')}</small></>],
                  ...(res.jian ? [['门偏一点', <>{res.jian.ok ? '这样偏可以' : '最好别这样偏'}<small>{tidy(res.jian.ok ? `坐${res.shan}兼${res.jian.with}，偏这一点没关系` : res.jian.sha ? `坐${res.shan}兼${res.jian.with}，偏过去就落进「八煞」方` : `坐${res.shan}兼${res.jian.with}，偏几分要用罗盘实地定`)}</small></>] as [string, ReactNode]] : []),
                  ['五鬼运财', !w.long ? <>要看屋后山势<small>{tidy("知道屋后山势从哪边来，在上面选了再看")}</small></> : w.linmen ? <>合这一法：门开在{nwList(poss(w.men).split('、'))}<small>{tidy("老书里的招财开门法，见下面")}</small></> : <>不合这一法<small>{tidy("不必为它改门")}</small></>],
                ]}
              />
              <Todo
                items={[
                  // 方位名不从中间断开（320 宽大字号曾断成「东｜南偏南」）
                  <>装修改门、开侧门、开院门时，避开{nwList(poss(main.hq).split('、'), '、', '。')}{tidy('已经开在那边的，不必为此拆改。')}</>,
                  <>阳台、院子的排水口和下水，别朝{nwList(poss(main.hq).split('、'), '、', '排出去。')}</>,
                  <>买房、看房时，留意{nwList(poss(main.sha).split('、'), '、', poss(main.sha).includes('、') ? '这几方' : '这一方')}有没有路、河直冲过来。{tidy('已经住在那里的，照常住。')}</>,
                  ...(res.jian && !res.jian.ok ? ['门已经这样偏的，照常住，不必为它改门；还没装的，装正就好。'] : []), // 余项 9
                ]}
              />
              <ShareBar key={JSON.stringify(ran)} tool="大门与水路方位" path="menshui" big={`${poss(main.hq)}：别开门` /* 大字是结论（页面头一句的前半），不是题目 */} lines={[`大门朝${menXiang(res.shan).dir}，门和排水口别朝${poss(main.hq)}` /* 两句并一条：填了兼向、来龙时也不超过五条（D-0047 第 53 条） */, `怕路和河冲来：${poss(main.sha)}`, ...(goodG.length ? [`路和河从这几方来好：${goodG.join('、')}`] : []), ...(res.jian ? [`门偏一点（坐${res.shan}兼${res.jian.with}）：${res.jian.ok ? '这样偏可以' : '最好别这样偏'}`] : []), ...(w.long ? [`五鬼运财：${w.linmen ? `合这一法，门开在${poss(w.men)}` : '不合这一法'}`] : [])]} />
              <AskFang ask="门（或排水口）在哪一边？" spot={doorSpot} />
              <More title="整张方位图">
                <PlanGrid
                  caption={`大门朝${menXiang(res.shan).dir}时各方位的讲究`}
                  center={<>房子正中<br />大门朝<span className="alm-nw">{menXiang(res.shan).dir}</span></>}
                  spot={doorSpot}
                />
                {/* .fz-key 在 tools/Fang.css（安灶、修房各工具也用，Tools.tsx 静态引入它们，样式全站有效） */}
                <ul className="fz-key">
                  <li><Tag tone="xiong">门水都忌</Tag><span>{tidy("不开门，也不往这边排水")}</span></li>
                  <li><Tag tone="xiong">忌来水</Tag><span>{tidy("不宜有河、路冲着这边来")}</span></li>
                  <li><Tag tone="ji">来水吉</Tag><span>{tidy("河、沟、路从这边来好")}</span></li>
                  <li><span>—</span><span>{tidy("没有特别讲究")}</span></li>
                </ul>
              </More>
              {/* 设计复审 g4-54：五个小标题的长段，选了来龙也先收起（结论表里已说合不合这一法） */}
              <More title="五鬼运财：老书里的招财开门法">
                <h4>是什么</h4>
                <p>{tidy('《铅弹子》里的招财开门法：屋后山势（古书叫「来龙」）配上大门朝向，配成了叫「五鬼临门」，再把门或进出的路开在指定的方位，说能把财带进门。')}</p>
                <h4>要知道什么</h4>
                <p>{tidy('屋后的山脉、高地从哪边一路延伸过来。在上面「屋后山势从哪边来」里选。')}</p>
                <h4>{tidy(ran.place && ran.place !== '家' ? `「${ran.place}」` : '这所房子')}</h4>
                <p>{tidy(!w.long
                  ? `大门朝${menXiang(res.shan).dir}，屋后山势从${fangs(w.needLong)}来，就合这一法；门或进出的路开在${fangs(w.men)}。`
                  : w.linmen
                    ? `合这一法：屋后山势从${fangOf(w.long)}来，大门朝${menXiang(res.shan).dir}。门或进出的路开在${fangs(w.men)}。`
                    : `不合这一法：屋后山势从${fangOf(w.long)}来的，要大门朝${poss(w.xiangOk)}才合；${where}大门朝${menXiang(res.shan).dir}，不合。`)}</p>
                <h4>怎么用</h4>
                <p>{tidy(w.long && w.linmen
                  ? `装修改门、开侧门、修院子的路时，往${poss(w.men)}开。这几方有河、水沟流进来也好，只是水不宜从这几方流出去。坟地不论门，看这几方有没有水流来。`
                  : '照上面开门、放水的讲究就好，不必为它改门。')}</p>
                <h4>什么时候不用看</h4>
                <p>{tidy('城里的楼房、小区，背后没有山势，不用看这一条；老书说这类房子只看房子本身的格局。')}</p>
              </More>
              <More title="各部古书怎么说开门、放水（黄泉）">
                <p>{tidy('「黄泉」是风水书说的几个不宜开门、不宜放水的方向。上面列的是下面几部书里说到最多的方位（一部书算一次，同一部书说了两处也只算一次；说到次数一样的都列）。')}</p>
                <ul className="dj-list">
                  {hq.silu && <li>{tidy(`四路黄泉（《罗经解定》《铅弹子》）：朝向${fangOf(res.xiang)}，忌${fangs(hq.silu)}方来水、开门。`)}</li>}
                  {hq.dizhi && <li>{tidy(`地支黄泉（《罗经解定》，按朝向）：${fangs(hq.dizhi.join(''))}。`)}</li>}
                  {hq.baihu && <li>{tidy(`白虎黄泉（《罗经解定》）：坐${res.shan}山，${fangs(hq.baihu)}方不宜开门${res.baihuXiang ? `；朝向${fangOf(res.xiang)}，${fangs(res.baihuXiang)}方不宜放水` : ''}。`)}</li>}
                  {hq.j10 && <li>{tidy(`《永吉通书》放水表：黄泉在${fangs(hq.j10[0])}，宜放水到${fangs(hq.j10[1])}。`)}</li>}
                  {/* 卷八壬山、乙山印「黄泉宜某方」疑「忌」字之误，不照印字列（docs/sources/books/B091/xuanfengshui.md） */}
                  {j8.length > 0 && <li>{tidy(`《永吉通书》另一处说坐${res.shan}山：${j8.map(j8Say).join('；')}。`)}</li>}
                </ul>
                <p>{tidy('《铅弹子》另一处说，黄泉之说不可全信。')}</p>
              </More>
              <More title="八个方向来水的吉凶（辅星卦）">
                <p>{tidy(`《铅弹子》的「辅星卦」：从大门朝向起算，给八个方向各配一颗星，贪狼、巨门、武曲、辅弼四颗为吉，水宜从这里流来；其余四颗为凶，水宜从这里流走。只论水和路，不论开门。几种说法相冲的地方，上面的图按「忌」标。`)}</p>
                <div className="dj-table">
                  <table>
                    <thead><tr><th>方位</th><th>星</th><th>来水</th></tr></thead>
                    <tbody>
                      {res.fuxing.map((x) => <tr key={x.gua}><td>{tidy(fangs(x.fang))}</td><td><span className="alm-nw">{x.star}</span></td><td>{tidy(x.good ? '吉' : '凶')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="八煞的几种说法">
                <p>{tidy('「八煞」是按房子所在的卦推出的最忌的方向：不宜有水、路冲来，不宜山口进风，也不宜有高的建筑压着。各书把二十四个朝向归卦的办法不同：')}</p>
                <ul className="dj-list">
                  {/* 2026-12-17：三种归卦办法结果一样时合成一句，不列三遍 */}
                  {res.basha.yongji && res.basha.yongji === res.basha.najia && res.basha.najia === res.basha.houtian
                    ? <li>{tidy(`《永吉通书》、《铅弹子》（按纳甲）、按后天八卦三种办法，这个朝向推出来一样：${fangs(res.basha.najia)}。`)}</li>
                    : <>
                      <li>{tidy(res.basha.yongji ? `《永吉通书》：${fangs(res.basha.yongji)}。` : `《永吉通书》只论子午卯酉乾坤艮巽八个正向，坐${res.shan}山不论八煞。`)}</li>
                      {res.basha.najia && <li>{tidy(`《铅弹子》（按纳甲，上面用的这一说）：${fangs(res.basha.najia)}。`)}</li>}
                      {res.basha.houtian && <li>{tidy(`按后天八卦三个方位归一卦：${fangs(res.basha.houtian)}。`)}</li>}
                    </>}
                  {res.basha.xiangSha && <li>{tidy(`另按朝向，${fangs(res.basha.xiangSha)}方忌水流走（《罗经解定》「向忌去、山忌来」）。`)}</li>}
                </ul>
                {res.jian && <p>{tidy(res.jian.ok ? `兼向：坐${res.shan}兼${res.jian.with}可以兼（《铅弹子》）。` : `兼向：坐${res.shan}兼${res.jian.with}书说不可兼${res.jian.sha ? '，兼过去就落进本卦八煞' : ''}（《铅弹子》）。兼几分要用罗盘实地定。`)}</p>}
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}

/** 存了几套「我家」时，在工具里也能切（第四轮 I-28：坐向只列这一套的「家」；I-51：起名切到没有孩子的那套就换不回来）。 */
export function SetPick() {
  const [store, update] = useJiaStore();
  const whereNote = useWhereSwitchNote(store); // D-0024 第 25 点
  if (store.sets.length < 2) return null;
  return (
    <p className="alm-place-pick pro-wide" role="group" aria-label="按哪一套资料看">
      哪一套：
      {store.sets.map((x, i) => <button key={i} type="button" aria-pressed={i === store.cur} onClick={() => update((s) => pickSet(s, i))}>{x.name}</button>)}
      {whereNote && <small className="alm-jia-small" role="status">{tidy(whereNote)}</small>}
    </p>
  );
}

/** trial：免费用户用可试的一项（D-0021 第 26 点）；spent：进页面时已经试过。 */
export default function Tools({ id, trial, spent }: { id: string; trial?: boolean; spent?: boolean }) {
  const [used, setUsed] = useState(!!spent);
  const [tail, setTail] = useState<HTMLElement | null>(null);
  const [saved, setSaved] = useState(() => (spent || toolLeft(id) !== null ? toolSaved(id) : undefined));
  // 第十轮 I-30：同页刚用掉的那次也记下（按哪一套算的），同页切到别的一套时才说得出结果在哪一套
  const [store] = useJiaStore();
  if (!trial) return <ToolOf id={id} />;
  // 第六轮 I-30：坐向那次是按别的一套算的，结果不在下面，页顶不说「下面是你那次算的结果」
  const below = used && saved !== undefined && !(id === 'zuoxiang' && zxOtherSet(saved, store.sets[store.cur] ?? {}));
  const ctx: Trial = { spent: used, saved, tail: below ? tail : null, note: trialNote(id, used, below), spend: (input) => (markToolTried(id, input), setUsed(toolTried(id)), setSaved(input)) };
  return (
    <TrialCtx.Provider value={ctx}>
      {used && <p className="alm-state" role="note">{tidy(ctx.note)}</p>}
      <ToolOf id={id} />
      <div ref={setTail} />
    </TrialCtx.Provider>
  );
}
function ToolOf({ id }: { id: string }) {
  const [store] = useJiaStore();
  // 坐向工具换一套「我家」就重新带入（朝向、生日都按新的一套）；起名只用孩子生日按钮，不必重来
  if (id === 'qiming') return <QimingTool />;
  if (id === 'zuoxiang') return <ZuoxiangTool key={store.cur} />;
  if (id === 'wojia') return <WojiaTool key={store.cur} />;
  if (!CALENDAR_ONLY && id === 'jiemeng') return <DreamTool />;
  if (id === 'riqi') return <DayTool />;
  if (id === 'nianjing') return <YearTool />;
  if (id === 'zuoqi') return <ZuoqiTool />;
  if (id === 'menshui') return <MenshuiTool />;
  if (!CALENDAR_ONLY && id === 'xiaoliuren') return <XiaoliurenTool />;
  if (!CALENDAR_ONLY && id === 'zhanyan') return <ZhanyanTool />;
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
