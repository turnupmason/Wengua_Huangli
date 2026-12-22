/**
 * 「典籍」工具：八字合婚、解梦、古书论日、古书论年、房子坐向配日子（与选日子同一套，取服务器结果）、起名（domain/qiming.ts）。六壬起课、奇门起局已移出黄历（创始人 2026-12-07：留到以后的软件），算法仍在 src/domain/liuren.ts、qimen.ts。算法在 src/domain/（hehun.ts、dream.ts、bookDay.ts、diaogong.ts），这里只管输入与显示。
 * 输入后点「测算」才出结果，改了输入不会马上变（创始人 2026-12-06）；结果一步一步用白话讲清楚，不照搬古籍原文。
 * 单独成块按需加载（含 lunar-javascript）。
 */
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DAILY_TOOLS, RETRY_TOOLS, markToolTried, toolRetry, toolSaved, toolTried } from '../../domain/dianji';
import { tidy } from '../tidy';
import { ZHI } from '../../domain/ganzhi';
import { fetchDianjiData, fetchDreams } from '../../services/knowledge';
import { LEFT, LOOSE, ZG_JIAO, ZHOUGONG_BAIHUA, ZHOUGONG_DATA, approxOf, dreamHeadline, zgRead, dreamLead, dreamSummary, dreamText, isTaiDream, matchDream, matchZhougong, notChinese, readable, westWord, zgHeavy, zgPlain, type DreamSymbol, type ZhougongEntry } from '../../domain/dream';
import { shareCard, copyWords } from './toolShare';
import { MENGLIN_DATA, matchGande, matchMenglin, mlClean, mlFit, mlHitKeys, mlJian, mlOrder, mlPlainCut, mlTone, zhunStop, type DreamDay, type MenglinCheck, type MenglinData, type MenglinEntry } from '../../domain/menglin';
import { MlGande, MlRang, MlRest, MlTop, MlZheng, MlZhun, MlZhunAsk } from './tools/MenglinPart';
import { jiaojieOf } from '../../domain/jiaojie';
import { BOOK_DAY_TABLES, BOOK_YEAR_TABLES, YI_COMMON, YI_PLAIN, bookDay, bookYear, yearGanzhi, type BookEntry, type BookTables } from '../../domain/bookDay';
import { MAX_DAY, MIN_DAY, SHAN_RING, TIERS, type ZongTier, compareZonghe, isGood, menXiang, noHourDay, tierOf, zhuPlain, type AlmanacBasisAnswer, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacLeafData, type EventId, type Zhu } from '../../domain/almanacShared';
import { defaultPlace, expecting, jiaNames, leadBirth, pickSet, useJia, useJiaStore, usePlace, wifeLead, zhuFor, type Jia } from '../../services/jia';
import { taishenWarn, youshenPreg } from '../../domain/taishen';
import { AlmanacLocked, fetchBasis, fetchEvent, fetchLeaf, fetchZuoxiangTrial } from '../../services/api';
import { laoJi, leafSummary, plainXz, tierTrace, xzOwners } from '../../domain/plain';
import { dayTags } from '../../domain/rank';
import { bannedHours, bestHours, hourLabel, hourTag, hourWindow, PERIOD, jieTag, orderHours, windowText } from '../../domain/hourSay';
import { hoursLine, xzShort } from '../../domain/share';
import { eventLabel, levelText, verdictOf } from '../common';
import { toJian, unpackQiming, ziLib, type ZiLib } from '../../domain/qiming';
import { Solar } from 'lunar-javascript';
import { ZhDate, useWhereSwitchNote } from '../JiaCard';
import { zuoqi, zuoqiCalendar, type ZuoqiDay } from '../../domain/zuoqi';
import { menshui, menMain, jianOptions, xiangOf, type Menshui } from '../../domain/menshui';
import { deliverIcs } from '../../domain/ics';
import { Answer, Basis, GONG8, More, PlanGrid, Tag, TagTable, Todo } from './answer';
import { nowParts, okTime, BadTime, split, ZHI_HOUR, ANIMALS, type Trial, TrialCtx, Spend, useSaved, useDraft, useReplay, Form, useReveal, Live, useBad, Bad, RANGE_SAY, ALMANAC_SAY, Hint, CHAO_HINT, JIAN_HINT, jianSay, TimeZh } from './toolKit';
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
import QimingTool from './tools/QimingTool';
import './toolResults.css';
import { backTo } from './FoldEnd';
import { DAY_MORE_TABLES, HOU_NTH, dayMore, houOf } from '../../domain/dayMore';
import { YEAR_MORE_TABLES, chunNiu, yearMore, yearSpans } from '../../domain/yearMore';
import { DateBox } from '../DateBox';

/** 1901–2099 年之间（lunar-javascript 与各表都只到这个范围）。 */
export const inRange = (d: string) => d >= '1901-01-01' && d <= '2099-12-31';
export const cnDate = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export { HUN_BEST, hehunWhen, type HunNear, type HunFound } from './tools/HehunTool';

/** 西方书的条目用梦里自己的字说（祖母→外婆）；「追我」「牙齿掉」这类半句话不拿来当名字。 */
const ownWord = (name: string, q: string) => { const w = westWord(name, q); return !w || /我$/.test(w) ? name : w.replace(/(牙齿?)掉$/, '$1'); };
/** 设计复审 g4-6：古书论日、论年、坐向配日子、门水方位原来没有分享，和别的推算一样能做成图、复制文字（写法同解梦）。 */
function ShareBar({ tool, big, lines, path }: { tool: string; big: string; lines: string[]; path: string }) {
  const [shared, setShared] = useState('');
  return (
    <div className="dj-share no-print">
      <button type="button" onClick={() => shareCard({ tool, big, lines, file: tool })}>分享图片</button>
      <button type="button" onClick={async () => setShared(await copyWords([`${tool}（问卦•黄历）`, big, ...lines, '（传统说法，仅作参考）', `${location.origin}${location.pathname}#/tuisuan/${path}`].join('\n')))}>复制文字</button>
      {shared && <span role="status">{shared}</span>}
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
  const [ml, setMl] = useState<MenglinData | 'net' | null>(null);
  const [dreamDate, setDreamDate] = useState(() => nowParts().date);
  const [shared, setShared] = useState('');
  const [zhun, setZhun] = useState<number[]>([]);
  const [loadVersion, setLoadVersion] = useState(0);
  useEffect(() => {
    // 三份资料分别返回。退出或重试时，旧请求不能更新新一轮结果。
    let live = true;
    setAll(null);
    setZg(null);
    setMl(null);
    loadBookTables([MENGLIN_DATA]).then(
      t => { if (live) setMl(mlClean(t['B102-menglin-jiemeng.json'] as MenglinData) /* 第九轮回归 N2：白话里的校勘语不给用户看 */); },
      () => { if (live) setMl('net'); },
    );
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
  // 繁体描述先转简体再匹配；字库第一次点「解梦」时才取，取不到就按原文匹配
  // 第八轮 P4（z7-T4）：「怀孕时梦见……」的「怀孕时」是做梦时的处境，不当梦的内容
  const q = ran ? dreamText(lib ? toJian(lib, ran) : ran) : '';
  const english = !!ran && notChinese(ran);
  const hits = ran && !english ? matchDream(list, q) : [];
  const zgHits = ran && !english && Array.isArray(zg) ? matchZhougong(zg, q) : [];
  // 2026-12-18 创始人：《梦林玄解》是主要依据，先列它的原文和白话
  const mlData = ml && ml !== 'net' ? ml : null;
  // 第九轮回归（v13-B1 及 T1 七句）：标题说的情形对得上的才上大字、排前面；都对不上时大字照周公书的规则（多半说「没有对得上的」）
  const mlOrd = ran && !english && mlData ? mlOrder(matchMenglin(mlData.entries, q, 30), q) : { hits: [], head: undefined };
  const mlHits = mlOrd.hits;
  const zhHits = ran && !english && mlData ? matchMenglin(mlData.zheng, q, 6) : [];
  const top: MenglinEntry | undefined = mlOrd.head;
  // 甘德图按做梦那天的季节（按节气）、二分二至、日干支断
  const day = ((): (DreamDay & { when: string }) | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dreamDate);
    if (!m || +m[1] < 1901 || +m[1] > 2099) return null;
    const l = Solar.fromYmd(+m[1], +m[2], +m[3]).getLunar();
    const season = (['春', '夏', '秋', '冬'] as const)[Math.floor(((ZHI.indexOf(l.getMonthZhiExact()) + 10) % 12) / 3)];
    const term = l.getJieQi();
    return { season, term, gan: l.getDayGan(), zhi: l.getDayZhi(), when: `${season}季${term ? `、${term}` : ''}、${l.getDayInGanZhi()}日` };
  })();
  const gdHits = ran && !english && mlData?.gande && day ? matchGande(mlData.gande, q, day) : [];
  const zhunStopped = zhunStop(zhun.map((i) => mlData?.check?.[i]).filter((c): c is MenglinCheck => !!c));
  const ready = !!ran && !english && Array.isArray(zg) && Array.isArray(all) && !!mlData;
  // 第十轮 I-07：只沾到一个字的句子不算「最贴近」，另折起来、不进总评
  const zgClose = zgHits.filter((e) => !LOOSE.has(e));
  const zgLoose = zgHits.filter((e) => LOOSE.has(e));
  // 第十轮 I-28：借来的「情人」条，总评里写用户说的「前任」，不写「情人」
  const summary = ready ? dreamSummary(zgHits, hits.map((d) => approxOf(q).find(([, v]) => v === d.name)?.[0] ?? ownWord(d.name, q)), q)
    // 2026-12-17 创始人：总评不报「相近的 N 句：吉 X」这类统计
    .replace(/（对上 \d+ 句：吉 \d+、凶 \d+）/, '') : '';
  // 编辑梦境或后台预取失败时不抢焦点，提交后才定位到提示或结果。
  const failed = all === 'net' || zg === 'net' || ml === 'net';
  const box = useReveal(attempt && (ready || english || failed) ? attempt : null);
  // 第五轮 I-12、I-16：吓人的旧说（婚礼「大凶……死亡」）和学派、宗教的说法（弗洛伊德、基督徒）折起来，点开才看
  const card = (d: DreamSymbol) => {
    const { parts, fold } = westParts(d);
    return (
      <li key={d.name}>
        <b>{tidy(["梦见", d.name])}</b>
        {d.theme && <small className="dj-by">{tidy([" ", d.theme])}</small>}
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
  // 第四轮 E-23：分享只放一句总意、一条不吓人的周公原句、一条西方解释，并说明是旧说；凶句、「妻妾」句不进分享
  const SCARY = /死|丧|葬|凶|病|灾|祸|妻|妾|二心|阴间|官司|口舌|失|盗|哭|血/;
  const shareLines = () => {
    // 第五轮 I-45：分享也带页面上的校注
    // 第八轮 P4：分享只带大字那句和意思对得上的几句，不带只沾一个字的（蛇咬人、他人送笔）
    // 第九轮 T1（v13-B1、z13-A1）：只带大字那句和意思对得上的几句；凶句不进分享
    const zg = [...(main ? [main] : []), ...rowsZg].filter((e) => e.jx !== '凶').map((e) => `「${juOf(e)}」${zgPlain(e, baihua)}`).find((x) => !SCARY.test(x));
    // 第十轮 I-28、第五轮 I-16：西方一句取页面上显示的那段（折起来的学派、性象征说法不带；借来的「情人」条不带，只带页面那句白话）
    const w = hits.find((d) => !borrowed.has(d.name));
    const west = w ? `西方解梦：梦见${w.name}，${westKeep(w).replace(/[。；].*$/, '')}` : borrowed.has('情人') ? '西方解梦：梦见旧情人，多半和你最近的感情状态、心里放不下的事有关' : '';
    // 免责只留一句：图片底部、复制文字末尾各自带；周公没有贴近的句子时只带「；」后西方那半句，不把「书里没有」带出去
    const mlLine = mlHits.filter((e) => mlFit(e, q)).map((e) => `《梦林玄解》「${mlJian(e.t)}」：${mlPlainCut(e.bh).text.split(/(?<=。)/)[0]}`).find((x) => !SCARY.test(x));
    // 和页面一致：《梦林玄解》在前，再《周公解梦》、西方
    return [mlLine, zgClose.length ? summary.replace(/，见下面/, '') : summary.split('；').slice(1).join('；'), zg, west].filter((x): x is string => !!x);
  };

  // 第八轮 P4：梦见过世的亲人，凶句一律收起（zgHeavy）
  const heavy = (e: ZhougongEntry) => zgHeavy(e, q);
  // 2026-12-16 第二轮：原书错字直接按改正的字显示，不在页面上说校读（校读记录在 dream.ts ZG_JIAO）
  const juOf = (e: ZhougongEntry) => (ZG_JIAO[e.ju] ? e.ju.replace(ZG_JIAO[e.ju][0], ZG_JIAO[e.ju][1]) : e.ju);
  const zgLi = (e: ZhougongEntry) => (
    <li key={`${e.line}${e.ju}`}>
      <b>{tidy(juOf(e))}</b> <Tag tone={e.jx === '吉' ? 'ji' : e.jx === '凶' ? 'xiong' : 'ping'}>{e.jx}</Tag>
      <p>{tidy(zgPlain(e, baihua))}</p>
    </li>
  );
  /** 第八轮 P4（x5-B3）：三行卡片去掉开头的「梦见X，」，只在这句白话只说一件事时去（「梦见太阳入怀会生儿子，梦见月亮入怀……」不去，免得只剩后半）。 */
  const zgShort = (e: ZhougongEntry) => {
    const t = zgPlain(e, baihua);
    const m = /^梦见[^，]+，/.exec(t);
    return (m && !t.slice(m[0].length).includes('梦见') ? t.slice(m[0].length) : t).replace(/。$/, '');
  };
  // 2026-12-16 第二轮：结果按 Answer → Todo → 收起的两本书 → 出处
  const westHits = hits.filter((d) => !borrowed.has(d.name));
  // 2026-12-21 新用户试用：梦里写「外婆」，说法里却成了「祖母」——用梦里自己的字
  const westNames = [...westHits.map((d) => ownWord(d.name, q)), ...(borrowed.has('情人') ? ['旧情人'] : [])];
  // 第八轮 P4：大字只取意思对得上的一句（dreamLead）；同一样东西吉凶两说的直说，都只沾一个字的用中性说法
  const lead = ready && !tai ? dreamLead(zgHits, q) : null;
  const main = lead?.kind === 'one' ? lead.e : undefined;
  const jiN = zgClose.filter((e) => e.jx === '吉').length;
  const xiongN = zgClose.filter((e) => e.jx === '凶').length;
  /** 大字的吉凶（Todo、颜色跟它走，第八轮 P4 n1-B1：大字说凶，下面不说「好彩头」）。 */
  const leadJx = main ? main.jx : lead ? '两说' : jiN > xiongN ? '吉' : xiongN > jiN ? '凶' : '平';
  /** 大字下的三行：意思也对得上的句子；吉凶两说时列那几句。 */
  // 第九轮 T1（k10-B5）：大字说「老书里没有对得上的整句」时，下面不再列句子（只对上次要东西的那句收进展开）
  const rowsZg = (lead?.kind === 'mixed' ? lead.pair : lead?.kind === 'some' ? [] : zgClose.filter((e) => (LEFT.get(e) ?? 9) <= 1)).filter((e) => !heavy(e) && e !== main).slice(0, 3);
  const examples = DREAM_EXAMPLES.filter((w) => !q.includes(w) && !q.includes(w.replace(/^下/, ''))).slice(0, 4).join('、');
  /** 大字：最贴近的一句梦象＋白话，说得温和；凶句不上大字。 */
  // 第九轮 T1：大字的规则在 dream.ts dreamHeadline（只沾到字、只对上次要东西的不拿那个字当主角）
  // 2026-12-18 创始人：《梦林玄解》对上时它上大字；没对上照第九轮 T1 的周公书大字规则
  // 2026-12-22 新用户走查：只写了「掉牙」，大字却说「梦见牙落无血」——书里带的条件（无血、不动……）梦里没说到的，只说是最接近的一条
  const topIf = !!top && [...top.t.matchAll(/[无不没](.)/g)].some((m) => !q.includes(m[1]));
  const dead = /去世|过世|死去|已故|先亡/.test(q); // 梦见过世的亲人，不说「很吉利」「好彩头」
  const dreamHead = () => {
    if (dead && !top && lead?.kind === 'one' && lead.e.jx === '吉') return `${dreamHeadline({ lead, tai, close: zgClose.length, west: westHits, qingren: borrowed.has('情人'), q, short: zgShort }).split('：')[0]}：老书说是好兆头`;
    if (top && topIf) return `书里最接近的一条：${mlJian(top.t)}`;
    if (top) return `${top.t.length <= 10 ? `梦见${mlJian(top.t)}` : '这个梦'}：${top.jx === '吉' ? '古书说是好兆头' : top.jx === '凶' ? '古书说要留意，不必当真' : top.jx === '平' ? '古书说是平常的梦' : '古书说要看情形'}`;
    return dreamHeadline({ lead, tai, close: zgClose.length, west: westHits, qingren: borrowed.has('情人'), q, short: zgShort });
  };
  // 2026-12-21 新用户试用：一个梦说了几样（牙、船、河），大字只说一样，看着像漏了别的
  const others = top && !topIf ? [...new Set(mlHits.filter((e) => e !== top && !mlHitKeys(e, q).some((k) => mlHitKeys(top, q).some((t) => t.includes(k) || k.includes(t)))).flatMap((e) => mlHitKeys(e, q)))].filter((w, i, a) => !a.slice(0, i).some((v) => [...w].some((c) => v.includes(c)))).slice(0, 3) : [];
  const found = mlHits.length > 0 || zhHits.length > 0 || zgHits.length > 0 || hits.length > 0;
  // 第八轮 P4（w1-T2）：周公书没对上时先直说
  const dreamSay = () =>
    zgClose.length ? summary
      : westNames.length ? `${zgHits.length ? '《周公解梦》里没有贴近的句子；' : '《周公解梦》里没有直接对上的句子；'}西方解梦书认为，梦里的${westNames.slice(0, 3).join('、')}多半反映你最近的心事和处境，不是吉凶预言。`
        : `写出梦里具体见到的东西，比如${examples}；也可以在下面按类别浏览。`;
  // 通读 A100：上面大字和三张卡已说的几句，下面不再逐字列一遍
  const topShown = new Set([...(main && !tai ? [main] : []), ...(tai ? [] : rowsZg)]);
  // 第九轮 T1（w3-B2、z11-A2）：意思对不上（盖掉对上的字还剩好几个字）的句子不算「还说了什么」，和只沾一个字的一起收起
  const fitE = (e: ZhougongEntry) => (LEFT.get(e) ?? 9) <= 1;
  const closeRest = zgClose.filter((e) => !heavy(e) && !topShown.has(e) && fitE(e));
  const zgFar = [...zgClose.filter((e) => !heavy(e) && !topShown.has(e) && !fitE(e)), ...zgLoose];
  const heavyN = zgClose.filter(heavy).length;
  // 第八轮 P4（k6-B2 等 7 人）：不出「另外 0 句」；有没列出的才说几句，只剩收起的重句、只沾一个字的句子时照直说
  const zgTitle = !closeRest.length && !heavyN ? `《周公解梦》只沾到梦里字的 ${zgFar.length} 句`
    : !topShown.size ? `《周公解梦》最贴近的 ${closeRest.length} 句`
      : closeRest.length ? `《周公解梦》还说了什么（${closeRest.length} 句）`
        : heavyN || zgFar.length ? `《周公解梦》收起的${heavyN ? '旧说' : ''}${heavyN && zgFar.length ? '和' : ''}${zgFar.length ? '只沾到梦里字的句子' : ''}` : '';
  // 推算 B9：说明里说「再看《周公解梦》」，没对上也说一声（大字没说过时）
  // 设计复审 g4-40：原是夹在折叠行中间的一句裸字，改成和折叠行同高同线的一行
  const zgMore = ready && !zgHits.length && top ? <p className="dj-more2 dj-none">《周公解梦》<small>没有对上的句子</small></p> : ready && zgHits.length > 0 && !!zgTitle && (
    <More title={zgTitle}>
      <p>{tidy('旧时民间梦书，一句七个字：前半是梦里的景象，后半是它预示的事。书是写给男人看的，说到「妻妾」的，可以当作伴侣、家人。')}</p>
      {tai && !zgHits.some((e) => e.ju.includes('妻有孕')) && <p>{tidy('自己梦见怀孕、生孩子，这本书只有「妻有孕」一句，说的是丈夫梦见妻子怀孕。孕期、备孕时做这类梦很常见。')}</p>}
      {closeRest.length > 0 && <ul className="dj-cards">{closeRest.map(zgLi)}</ul>}
      {/* 第六轮 I-09：「人死亡」「妻有孕主外私情」这类说得很重的凶句收起来，点开才看，不排在第一眼 */}
      {zgClose.some(heavy) && (
        <details className="dj-about">
          <summary>{tidy(["另有 ", zgClose.filter(heavy).length, " 句说得很重的旧说"])}</summary>
          <ul className="dj-cards">{zgClose.filter(heavy).map(zgLi)}</ul>
        </details>
      )}
      {zgFar.length > 0 && (
        closeRest.length || heavyN ? (
          <details className="dj-about">
            <summary>{tidy(["只沾到梦里字的 ", zgFar.length, " 句（说的是别的情景）"])}</summary>
            <ul className="dj-cards">{zgFar.map(zgLi)}</ul>
          </details>
        ) : <ul className="dj-cards">{zgFar.map(zgLi)}</ul>
      )}
    </More>
  );
  const westMore = ready && (westHits.length > 0 || borrowed.size > 0) && (
    <More title={`《解梦大全》的解释（${westNames.length} 个象征）`}>
      <p>{tidy('美国人编的当代解梦书，不讲吉凶，讲梦里的东西代表你心里的什么。看的时候想想三样：梦里的东西、做梦时的心情、你最近的处境。')}</p>
      {/* 第五轮 I-15：「前任」「复合」借的是同一条，合成一句；第六轮 I-28：借来的原条说的是别的事，不列 */}
      {[...borrowed].map((v) => <p key={v}>{tidy(`${approx.filter(([, x]) => x === v).map(([k]) => `「${k}」`).join('')}按相近的「${v}」看${v === '情人' ? '：梦见旧情人，多半和你最近的感情状态、心里放不下的事有关' : ''}。`)}</p>)}
      {westHits.length > 0 && <ul className="dj-cards">{westHits.map(card)}</ul>}
    </More>
  );
  const go = () => {
    setShared('');
    // 自查勾了书里说不必占的：不解梦（也不算用掉免费次数），把结论亮给他看
    if (zhunStopped) {
      setRan(null);
      ok();
      return requestAnimationFrame(() => document.getElementById('dj-zhun-a')?.focus());
    }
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
  const staleDream = !!ran && ran !== text.trim();
  const inTheme = theme ? list.filter((d) => d.theme === theme) : [];
  return (
    <div className="dj-tool">
      <Form title="你梦见了什么" runLabel="解梦" onRun={go} stale={staleDream} lead="先看看做梦时有没有下面几种情形，书里说有些梦不必解；再用中文写下梦里的人、物和感受，比如「梦见一条蛇在水里，我坐船过河」。">
        {mlData?.check && <MlZhunAsk check={mlData.check} on={zhun} setOn={setZhun} stop={zhunStopped} />}
        <Bad at={at('text')}><label className="pro-wide">梦的内容<textarea rows={4} value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="梦见……" /><span className="dj-charcount">{text.length} / 200</span></label></Bad>
        <label>做梦那天（公历）<DateBox type="date" value={dreamDate} min="1901-01-01" max="2099-12-31" onChange={(e) => setDreamDate(e.target.value)} /><ZhDate value={dreamDate} /></label>
      </Form>
      {/* 总评只在结果里出现一次；读屏只报一声「结果已列出」，不把总评念两遍（第四轮 I-02、L-37） */}
      {staleDream && <p className="dj-lead" role="status">已收起上一次的解梦结果。重新解梦后可分享新结果。</p>}
      <Live say={staleDream || zhunStopped ? '' : english ? '目前只支持中文' : ready ? '解梦结果已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result" hidden={staleDream || zhunStopped}>
        {failed && <p className="alm-state is-error" role="alert">解梦资料暂时取不到。<button type="button" onClick={() => setLoadVersion(v => v + 1)}>重试</button></p>}
        {english && <p className="alm-state is-error" role="alert">{tidy("目前只支持中文。请用中文写下梦里的人、物和地方，比如「梦见一条蛇」。")}</p>}
        {/* 两本书都没对上的不算用过（第五轮 D-11） */}
        {ready && found && <Spend input={ran} />}
        {ready && (
          <>
            <Answer tone={top ? mlTone(top.jx) : zgClose.length && !tai ? (leadJx === '吉' ? 'ji' : leadJx === '凶' ? 'xiong' : 'ping') : undefined} head={dreamHead()}
              // 「平 2」「8 句」不从字和数字中间断行（不间断空格）
              // 设计复审 g4-41：白话全文就是下面第一条，大字下不再一字不差抄一遍——多句的只取头一句，一句的按吉凶说一句
              say={top ? ((t) => tidy((topIf ? '你的梦没说到这个情形的，看下面别的几条；老书的说法，不必当真。' : t.length > 1 ? t[0] : `《梦林玄解》${top.jx === '吉' ? '说是好兆头' : top.jx === '凶' ? '说要留意，不必当真' : '分人分情形说'}，原文和白话在下面。`) + (others.length ? `梦里的${others.map((x) => `「${x}」`).join('')}书里另有说法，也在下面。` : '')))(mlPlainCut(top.bh).text.split(/(?<=。)/).filter(Boolean)) : zgClose.length ? summary.replace(/(（相近的[^）]+）)/, (x) => x.replace(/ /g, '\u00a0')) : tidy(dreamSay())}
              rows={top ? [] : [
                ...(tai ? [] : rowsZg).map((e) => [zgRead(e).xiang.replace(/者$/, ''), <>{zgShort(e)}<small>{tidy(`老书说${e.jx}`)}</small></>] as [string, ReactNode]),
              ]}
            />
            {found && (
              <Todo
                items={[
                  ...(top ? [top.jx === '吉' ? (dead ? '想他们了，就翻翻照片、跟家里人说说，也可以按家里的规矩上柱香。' : '当作一个好彩头，安心做手头的事。') : top.jx === '凶' ? '书上说要留意，也不必太担心：书里自己说胡思乱想引起的梦不占，身体引起的梦调好身子就不做了。下面可以照书自查这个梦准不准，也有书里的化解法。' : '书里分人分情形说，对照自己的情形看。'] : zgClose.length ? [leadJx === '吉' ? (dead ? '想他们了，就翻翻照片、跟家里人说说，也可以按家里的规矩上柱香。' : '当作一个好彩头，安心做手头的事。') : leadJx === '凶' ? '旧说偏凶也不用担心：梦多和白天的心事、睡眠有关。' : leadJx === '两说' || jiN ? '好坏都有，看个热闹就好。' : '平常的梦，不必放在心上。'] : []),
                  ...(westNames.length ? [tidy(`想想梦里的${westNames.slice(0, 3).join('、')}，在你现在的生活里对应什么。`)] : []),
                  ...((top ? top.jx === '吉' : leadJx === '吉') ? [] : ['常做让人不安的梦、睡不好，多和家人聊聊，必要时看医生。']),
                ].slice(0, 3)}
              />
            )}
            {found && (
              <div className="dj-share no-print">
                <button type="button" onClick={() => shareCard({ tool: '解梦', big: ran /* 第九轮 T7（z13-A11）：折两行、放不下才省略，不在英文单词中间截 */, lines: shareLines(), file: '解梦', qr: { url: `${location.origin}${location.pathname}#/tuisuan/jiemeng`, caption: '扫码自己解一解' } /* z13-U2 */ })}>分享图片</button>
                <button type="button" onClick={async () => setShared(await copyWords(['解梦（问卦•黄历）', `梦：${ran}`, ...shareLines(), '（传统说法，只作民俗文化参考）', `${location.origin}${location.pathname}#/tuisuan/jiemeng`].join('\n')))}>复制文字</button>
                {shared && <span role="status">{shared}</span>}
              </div>
            )}
            {found && <p className="dj-basis no-print">{tidy("分享会带上你写的梦，转发前看一眼。")}</p>}
            <MlTop hits={mlHits.slice(0, 3)} loose={!top} />
            <MlRest hits={mlHits.slice(3)} />
            {day && <MlGande hits={gdHits} when={day.when} />}
            <MlZheng hits={zhHits} />
            <MlRang list={mlData!.rang} open={top?.jx === '凶'} />
            <MlZhun list={mlData!.zhun} />
            {tai ? <>{westMore}{zgMore}</> : <>{zgMore}{westMore}</>}
            {/* 设计复审 g4-14：「只作民俗参考」页脚已说；g4-44：书名就是读书的链接，底下不再另摆三个「读《…》」 */}
            <Basis>{['出处：', <a key="ml" className="dj-inline" href="#/dianji/book?b=B102">《梦林玄解》</a>, <a key="zg" className="dj-inline" href="#/dianji/book?b=B097">《周公解梦》</a>, <a key="dq" className="dj-inline" href="#/dianji/book?b=B086">《解梦大全》</a>, '。梦多和白天的经历、心情有关。']}</Basis>
          </>
        )}
      </div>
      {Array.isArray(all) && (
        <section className="pro-card">
          <h3 ref={browse} tabIndex={-1}>按类别浏览<small>{tidy(["《解梦大全》", list.length, " 个梦中象征"])}</small></h3>
          <div className="alm-groups">{themes.map((t) => <button key={t} type="button" aria-pressed={t === theme} onClick={() => setTheme(t === theme ? '' : t)}>{t}</button>)}</div>
          {theme && (
            <>
              <div className="dj-reading dj-theme-bar" role="group" aria-label="正在看的类别">
                <span>{theme}（{inTheme.length} 个）</span>
                <button type="button" onClick={toGroups}>换类别</button>
                <button type="button" onClick={closeTheme}>收起</button>
              </div>
              <ul className="dj-cards">{inTheme.map(card)}</ul>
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

function BookEntries({ entries }: { entries: BookEntry[] }) {
  return (
    <>
      {entries.map((e) => (
        <section key={e.book} className="pro-card">
          <h3>{e.book}<small>{tidy(e.title)}</small></h3>
          {e.plain && <p className="dj-lead">{tidy([<b>白话</b>, "：", e.plain])}</p>}
          {e.lines.length > 0 && <details className="dj-about dj-book-lines" open={!e.plain}>
            <summary>{tidy(["看", e.book, "的", e.lines.some((l) => l.label === '诗') ? '诗和卜辞' : '推算依据'])}</summary>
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
/** 常办的事：古书叫法 → 今天的说法（要点、大字里用）。 */
function DayTool() {
  const [now] = useState(nowParts);
  const [date, setDate] = useDraft('riqi', useSaved<string>() ?? now.date);
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<BookEntry[] | 'net' | 'bad' | null>(null);
  const [more, setMore] = useState<BookEntry[]>([]);
  // 第九轮 T2（z15-B3、z12-B1）：同一天今日页的宜忌（杨公忌、月忌、诸事不宜），总评先跟它走；取不到就只按古书说
  const [leaf, setLeaf] = useState<AlmanacLeafData | null>(null);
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
      <Form title="选一天" /* 设计复审 g4-48：表单标题说要填什么，不用问句 */ lead="1901 至 2099 年里的任一天都能查。" /* g4-48：标题已是「选一天」，导语不再重复 */ onRun={run} busy={busy} stale={!!ran && ran !== date}>
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={date} min="1901-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} /><ZhDate value={date} /></label></Bad>
      </Form>
      <Live say={Array.isArray(res) ? `${res.length} 本古书的说法已列出` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res === 'net' ? <p className="alm-state is-error" role="alert">{tidy("古书的资料暂时取不到，稍后再试。")}</p> : res === 'bad' ? <p className="alm-state is-error" role="alert">{tidy("这个日期推算不了，请换一个 1901–2099 年间的日期。")}</p> : Array.isArray(res) && ran && (() => {
          const dong = res.find((e) => e.book === '《董公选择日要览》');
          const zj = res.find((e) => e.book === '《诹吉便览》');
          const qin = res.find((e) => e.book === '《禽星易见》');
          const yi = (zj?.lines.find((l) => l.label === '宜')?.text.split('、') ?? []).filter((x) => x !== '诸事不宜');
          // 大字里只挑一件今天常办的事（「上册受封」这类旧时官事不上大字）
          const yi0 = yi.find((x) => YI_COMMON.includes(x));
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
          const tone = score < 0 ? 'xiong' : score > 0 ? 'ji' : 'ping';
          const leafGood = leaf && !allBad ? leafSummary(leaf.huangHei, leaf.yi, leaf.ji).good : null;
          const kind = allBad ? '' : siLi && tone === 'ping' ? `逢${siLi}，大事另挑` : tone === 'xiong' ? '偏凶的日子' : tone === 'ji' ? (leafGood === false ? '古书说好，「今日」合看不算吉日' : '不错的日子') : '平常日子';
          // 2026-12-16 第二轮：say 只说为什么是这个结论；各书说什么在下面几行，不重复
          const why = allBad
            ? [`黄历上这天${lao ? `逢${lao}` : '诸事不宜'}，和「今日」的结论一样`, dongV > 0 && '《董公选择日要览》一部书说好，只作参考'].filter(Boolean).join('；')
            : [dongV > 0 && '《董公选择日要览》说好', dongV < 0 && '《董公选择日要览》说不好', zj && !yi.length && '《诹吉便览》说诸事不宜', bigBad && (dongV > 0 ? '《禽星易见》却说是大忌日' : '又逢《禽星易见》说的大忌日'),
              // 和今日页的结论相反时明说这里只是古书各自的说法
              leafGood === true && tone === 'xiong' && '这是几部古书各自的说法，「今日」按黄历合看说这天不错', leafGood === false && tone === 'ji' && '这是几部古书各自的说法，今日页按黄历合看说这天不算吉日'].filter(Boolean).join('，');
          const hou = houOf(...(ran.split('-').map(Number) as [number, number, number]));
          const jie = more.filter((e) => e.book === '节令与月相').flatMap((e) => e.title.split('、')).map((t) => MOON_SAY[t] ?? t);
          // 「袭爵受封」这类旧时官事不上要点，只列今天常办的事
          const yiCommon = yi.filter((x) => YI_COMMON.includes(x));
          const yiShow = yiCommon.length ? yiCommon.slice(0, 6).map((x) => YI_PLAIN[x]) : yi.slice(0, 3);
          const bigName = qin?.plain.match(/逢「(暗金)」|为「(伏断)」/)?.slice(1).find(Boolean) ?? '';
          const jj = jiaojieOf(ran);
          return (
            <>
              {res.length > 0 && <Spend input={ran} />}
              <Answer
                tone={tone}
                head={`${Number(ran.slice(5, 7))}月${Number(ran.slice(8))}日总评：${allBad ? `${lao ? `逢${lao}，` : ''}诸事不宜` : `${kind}${tone !== 'xiong' && yi0 && !siLi && !(leafGood === false && tone === 'ji') ? `，宜${YI_PLAIN[yi0]}` : zj && !yi.length ? '，诸事不宜' : ''}`}`}
                // 设计复审 g4-46：「《董公…》说好」下面第一行就写了，白话只说怎么办；第九轮 T2 的「诸事不宜和今日页一样」「和今日页相反」两句照说（下面各行没有）
                say={tidy(`${allBad ? `${why}。` : why.includes('这是几部古书') ? `${why.slice(why.indexOf('这是几部古书'))}。` : ''}${tone === 'xiong' ? '能改期的大事换一天办；上班、出门这些平常事照常。' : tone === 'ji' ? '想办的小事可以放在这天。' : '平常的事照常办。'}`)}
                rows={[
                  // 第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名，不再「单书判断」标董公、下一格注诹吉
                  ...(dong ? [['《董公》', <>{dong.title.slice(dong.title.indexOf('：') + 1)}<small>{tidy(`《董公选择日要览》一部书对这天的判断${dongV === 0 && /要谨慎/.test(dong.plain) ? '，书里又说要谨慎' : ''}`)}</small></>] as [string, ReactNode]] : []),
                  // 推算 C12、第九轮 T2（x12-R2、v8-B4 等）：一部书一行，行名就是书名；v9-B2、v10-B4：总评偏凶的不列宜做的事
                  ...(zj && (tone !== 'xiong' || !yi.length) ? [['《诹吉便览》', <>{yi.length ? `宜${yiShow.join('、')}${yi.length > yiShow.length ? '等' : ''}` : '诸事不宜'}{yi.length > 0 && <small>{tidy('《诹吉便览》一部书的说法；动土、搬家这类大事以「选日子」的结论为准' /* 第八轮 P11（x4-B5）：今日页同一天可能忌破土 */)}</small>}</>] as [string, ReactNode]] : []),
                  ...(qin || siLi ? [['大忌日', siLi && !bigBad ? <>{`是「${siLi.slice(0, 2)}」日`}<small>{tidy('季节交替的前一天，老说法大事都避开；和「今日」说的一样')}</small></> : bigBad ? <>{`是「${bigName}」日`}<small>{tidy("《禽星易见》：书里说诸事不宜，大事换一天") /* 第八轮 P11（x12 x14）：写明哪部书说的，不和上一行的《诹吉便览》连读 */}</small></> : <>不是<small>{tidy("《禽星易见》说的两种大忌日（暗金、伏断）都不逢")}</small></>] as [string, ReactNode]] : []),
                  // 2026-12-16 第三轮：七十二候先说白话（「老虎开始求偶」），古名放小字
                  ['时令', <>{hou.plain}<small>{tidy(`${hou.qi}${HOU_NTH[hou.k]}「${hou.xieji}」${jie.length ? `；这天也是${jie.join('、')}` : ''}`)}</small></>],
                  // 第六轮 I-35：交节当天说清交节以前的时辰仍属上个月（和选日子、出日课同一说法）
                  ...(jj ? [['换节气', <>{jj.split('：')[0]}<small>{tidy(jj.split('：').slice(1).join('：') || '各书按交节以后的月份说')}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(["搬家、开业、结婚这类大事，到「", <a key="a" className="dj-inline" href={`#/pick?m=${ran.slice(0, 7)}&d=${ran}`}>选日子</a>, "」按事挑。"]), /* 设计复审 g4：引号不进下划线；句尾「按事挑。」不拆行 */
                  tone === 'xiong' ? '生日、纪念日碰上这天也不必在意，老黄历说的是办大事。' : '生日、纪念日在这天，图个好彩头。',
                ]}
              />
              <ShareBar key={ran} tool="古书论日" path="riqi" big={`${cnDate(ran)}：${allBad ? `${lao ? `逢${lao}，` : ''}诸事不宜` : kind}` /* 合主线：第九轮 T2 诸事不宜时 kind 为空，大字同上面总评 */} lines={[why && `${why}。`, zj && (tone !== 'xiong' || !yi.length) && `《诹吉便览》说宜：${yi.length ? yiShow.join('、') + (yi.length > yiShow.length ? '等' : '') : '诸事不宜'}`, `时令：${hou.plain}`].filter((x): x is string => !!x)} />
              <More title={`${res.length} 本古书各自怎么说`}>
                <BookEntries entries={res} />
              </More>
              {/* 七十二候、节令与月相、《四民月令》：各卡先一句白话，依据收起 */}
              {more.length > 0 && (
                <More title="这天的时令（七十二候、节令、古人这个月的家事）">
                  <BookEntries entries={more} />
                </More>
              )}
              <Basis>{tidy('出处：《董公选择日要览》《诹吉便览》《宿曜经》《禽星易见》《备急千金要方》《协纪辨方书》《四民月令》等。人神一说不作医疗建议。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}

/** 做七排期（D-0021 第 29 条，第四轮 F-36）：填过世的日子，排出头七到七七、百日、周年、三周年（D-0022 第 39 点）；只排日期，不择日、不判吉凶。 */
// 第八轮二 pick#14（R11-8，z9）：文件名说是什么（原「huangli.ics」）；填了称呼的带上
const exportDates = (days: ZuoqiDay[], who = '') => deliverIcs(zuoqiCalendar(days, new Date(), who), `${who ? `${who}的` : ''}做七排期.ics`, '导出失败，请改用复制文字。');

function ZuoqiTool() {
  const [date, setDate] = useDraft('zuoqi', useSaved<string>() ?? '');
  // 第八轮二 pick#15（x20-W5、x20-RT4）：称呼（奶奶、外公）选填，印在图上、文字和日历里
  const [who0, setWho] = useState('');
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
  useReplay(run);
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
  const imgLines = (r: ZuoqiDay[]) => r.map((x) => `${x.label}：${x.date.slice(0, 4) === ran?.slice(0, 4) ? cnDate(x.date).slice(5) : cnDate(x.date)} ${week(x.date)}（${lunar(x.date).replace(/^农历/, '')}）${x.note ? `，${x.note}` : ''}`);
  return (
    <div className="dj-tool">
      <Form title="过世的日子" runLabel="排日期" onRun={run} stale={!!ran && ran !== date} lead="填过世的日子，排出头七到七七、百日和周年。">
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
              const next = res.find((x) => x.date >= today);
              // 设计复审 g5-24：全都过了的，不在每行写「已过」（原来一页 10 处），表上方说一句
              const allPast = res.every((x) => x.date < today);
              // 设计复审 g5-26：过世不在今年、或头七七七跨年的，大字带年份
              const withY = [qi[0], qi[6]].some((x) => x.date.slice(0, 4) !== today.slice(0, 4));
              const pick = (x: ZuoqiDay) => `#/pick?e=jisi&m=${x.date.slice(0, 7)}&d=${x.date}&zq=${encodeURIComponent(x.label)}`;
              return (
                <>
                  {/* 2026-12-16 第二轮：一句话是头七、七七哪天；百日、周年在要点里；七次做七一张表 */}
                  <Answer
                    head={`头七 ${(withY ? cnDate : md)(qi[0].date)}，七七 ${(withY ? cnDate : md)(qi[6].date)}`}
                    say={tidy(`过世当天（${cnDate(ran)}，${lunar(ran)}）算第一天，每七天一次；日子是定的，不必另挑。`) /* 设计复审 g5-22：从出处行挪来 */}
                    rows={res.slice(7).map((x, i, l) => [x.label, <><a className="dj-inline" href={pick(x)}>{cnDate(x.date)}</a> <span className="alm-nw">{week(x.date)}</span><small><span className="alm-nw">{lunar(x.date)}</span>{((rest) => (rest ? tidy(`，${rest}`) : null))([x.note !== l[i - 1]?.note && x.note?.replace(/^按农历过世那天算；?/, '') /* 2026-12-17：下面「各地的不同算法」已说按农历，只留取月底那半句 */, !allPast && x.date < today && '已过'].filter(Boolean).join('，'))}</small></>] as [string, ReactNode])}
                  />
                  <Todo
                    items={[
                      ...(next ? [tidy(next.date === today ? `今天就是${next.label}。` : `下一次是${next.label}：${md(next.date)} ${week(next.date)}，可以提前约好家人。`)] : []),
                    ]}
                  />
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
                    <button type="button" onClick={() => shareCard({ tool: '做七排期', big: `${who ? `${who}：` : ''}过世 ${cnDate(ran)}` /* 第九轮 T7（x9-RUI1）：两行时在「：」后断，不从年份中间断 */, sub: `${lunar(ran)}，过世当天算第一天`, lines: imgLines(res), file: '做七排期', sang: true })}>分享图片</button>
                    <button type="button" onClick={async () => setShared(await copyWords([`${who ? `${who}的` : ''}做七排期（问卦•黄历）`, `过世的日子：${cnDate(ran)}（${lunar(ran)}）`, ...lines(res), '过世当天算第一天，各地算法不同，请按家乡习惯', `${location.origin}${location.pathname}#/tuisuan/zuoqi`].join('\n')))}>复制文字</button>
                    <button type="button" onClick={async () => setShared(await exportDates(res, who))}>导出日历</button>
                    {shared && <span role="status">{shared}</span>}
                  </fieldset>
                  <p className="dj-scope">{tidy(`导出的日历含全部 ${res.length} 个日期（已过的也在内），导入一次就好。`)}</p>
                  <More title="各地的不同算法">
                    <p>{tidy("有的地方从过世第二天起算，也有的把做七叫「做旬」、把五七叫「大七」。请按家乡习惯。")}</p>
                    <p>{tidy("周年和三周年按农历同月同日算，逢闰月按平月。")}</p>
                  </More>
                  <Basis>{tidy('出处：《中华择吉》。') /* 设计复审 g5-22：出处行只写出处 */}</Basis>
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
        {res === 'net' ? <p className="alm-state is-error" role="alert">{tidy("古书的资料暂时取不到，稍后再试。")}</p> : Array.isArray(res) && (() => {
          const gz = yearGanzhi(y);
          const shu = ANIMALS[ZHI.indexOf(gz[1])];
          const dm = res.find((e) => e.book === '《太岁地母经》');
          const yq = res.find((e) => e.book === '《素问》');
          const sp = yearSpans(y);
          const lm = more.find((e) => e.book.startsWith('几龙治水'));
          const long = lm?.plain.match(/是(.+?)。/)?.[1];
          const longDay = lm?.lines.find((l) => l.label === '几龙治水')?.text.match(/辰日在(\S+?)，/)?.[1];
          // 大字只放《地母经》第一小句（320 宽不超过两行）；其余几句连同原诗收在「展开」里（地名、牲畜这些不上要点）
          const dmHead = (dm?.plain ?? '').replace(/。$/, '').split(/(?<=[，；])/)[0];
          // 设计复审 g4-52：《素问》一句拆开——「总体某气偏重」作白话 say，上下半年留在「气候」一行，不说两遍
          const yqM = yq?.plain.match(/总体(.+?)；按司天、在泉，(.+?)。/);
          const yqAll = yqM?.[1];
          return (
            <>
              <Spend input={ran} />
              <Answer
                head={`${y}年：${gz}${shu}年${dmHead ? `，《太岁地母经》说${dmHead.replace(/[，；]$/, '')}` : ''}`} // 推算 C10：只是一家之说，写明是哪部书
                // 设计复审 g4-52：标题下原直接是表格，没有一句白话——按《素问》五运六气说一句这一年的年景
                say={yqAll ? tidy(`按《素问》五运六气，全年来看${yqAll}，上下半年各有不同（见「气候」）。老书的年景说法，不是天气预报。`) : undefined}
                rows={[
                  ['属相', <>{`${gz}年，属${shu}`}<small>{tidy(["从立春", <span className="alm-nw">（{cnDate(sp.lichun)}）</span>, "算新的一年"])}</small></>],
                  ...(yq ? [['气候（老说法）', <>{yqM ? yqM[2] : yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}<small>{tidy('推全年和推上下半年是两种推法，所以说得不一样。')}从大寒算起：<span className="alm-nw">{cnDate(sp.daHan)}</span>到<span className="alm-nw">{cnDate(sp.nextDaHan)}</span></small></>] as [string, ReactNode]] : []),
                  ...(long ? [['几龙治水', <>{long.split('、')[0]}<small>{tidy(`${longDay ? `正月${longDay}是第一个龙日（辰日）；` : ''}俗话说龙多反而少雨`)}</small></>] as [string, ReactNode]] : []),
                ]}
              />
              <Todo
                items={[
                  tidy(["想挑这一年办事的日子，到「", <a className="dj-inline" href="#/pick">选日子</a>, "」按事看。"]),
                  '过年时把「几龙治水」、春牛图这些老风俗讲给家里人听，图个热闹。',
                  '种地、出远门请看天气预报。',
                ]}
              />
              <ShareBar key={ran} tool="古书论年" path="nianjing" big={`${y}年：${gz}${shu}年`} lines={[dmHead && `《太岁地母经》说${dmHead.replace(/[，；]$/, '')}`, yq && `气候（老说法）：${yq.plain.replace(/下面的术语.*$/, '').replace(/。$/, '')}`, long && `几龙治水：${long.split('、')[0]}`].filter((x): x is string => !!x)} />
              <More title="两部古书的原话（《太岁地母经》的诗、《素问》五运六气）">
                <BookEntries entries={res} />
              </More>
              {/* 春牛芒神：默认按《协纪辨方书》，三本书不同的几项列表对照 */}
              {niu && (
                <More title="春牛图：立春的泥牛和芒神">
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
              <Basis>{tidy('出处：《太岁地母经》《素问》《协纪辨方书》《臞仙肘后神枢》《淮南子·天文训》《开元占经》等。')}</Basis>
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
const nwList = (l: string[], sep = '、', end = '') => l.map((x, i) => <Fragment key={i}><span className="alm-nw">{x}{i < l.length - 1 ? sep : end}</span></Fragment>);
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
  const leadFirst = solo || typedBirth(jia, form.birth) || fz.who?.[0] === ln;
  const run = async () => {
    if (otherSet && trial?.spent) return;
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
            <summary>{tidy("朝向和生日怎么填")}</summary>
            <ol>
              <li>{tidy("选是哪一处房子（「我家」里填过的会列出来），或直接选大门朝向。不确定的话，站在大门里、面朝门外，用手机指南针看。")}</li>
              <li>{tidy(["生日默认用「我家」填的，用来推出生年；也可以改。", jia.single ? '' : solo ? '「我家」里填了配偶的，也一起看配偶的出生年。' : `「我家」里填了${on}的，也一起看${on}的出生年。`])}</li>
              <li>{tidy("选要办的事和日子，点「测算」。")}</li>
            </ol>
          </details>
        }
        note="生日只存在这台设备上；推算时只把日期、事项、朝向和出生年的干支（海外出生的还有时差）发给服务器。"
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => (
              <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, ...(!form.event && shopEv(p.name) ? { event: shopEv(p.name) } : {}) })}>{p.name}</button>
            ))}
          </p>
        )}
        <Bad at={at('shan')}><label>房子大门朝向<Hint>{`${form.event === 'zhuangxiu' ? '室内装修不看朝向，可以不选。' : ''}${CHAO_HINT}`}</Hint>{/* 设计复审 g4-51：字段名只写「房子大门朝向」，括号说明并进下面一行 */}
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '' })}>
            {!form.shan && <option value="">请选择</option>}
            {ZX_OPTIONS.map((s) => <option key={s} value={s}>{dir(s)}（坐{s}山）</option>)}
          </select>
        </label></Bad>
        <Bad at={at('birth')}><label>{ln}的生日（公历，选填）<DateBox type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value })} /><ZhDate value={form.birth} extra={gz ? `，属${ANIMALS[ZHI.indexOf(gz[1])]}` : ''} /></label></Bad>
        <Bad at={at('event')}><label>要办的事
          {/* 第五轮 B-34：换成搬家入宅时，还按「家」的就换到名字带「新」的那一处（和选日子一样） */}
          {/* 第八轮 P2（k7-B2）：动土、修造等也和选日子一样，还按「家」的换到勾了「要搬进的新家」的那一处 */}
          <select value={form.event} onChange={(e) => { const ev = e.target.value as EventId; const dp = form.place === '家' ? defaultPlace(jia, ev) : ''; const nw = dp ? places.find((p) => p.name === dp) : undefined; set({ event: ev, ...(nw ? { shan: nw.shan, place: nw.name } : {}) }); }}>
            {!form.event && <option value="">请选择</option>}
            {ZX_EVENTS.map((id) => <option key={id} value={id}>{eventLabel(id)}</option>)}
          </select>
        </label></Bad>
        <Bad at={at('date')}><label>日期（公历）<DateBox type="date" value={form.date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
        <label>时刻（选填）<DateBox type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /><TimeZh t={form.time} /></label>
        <BadTime t={form.time} />
      </Form>
      {otherSet && trial?.spent && <p className="alm-state">{tidy(["免费试用那一次是按「", saved!.set || '我家', "」算的，结果在那一套下面；在上面「哪一套」点回「", saved!.set || '我家', "」就能再看。"])}</p>}
      <div ref={box} tabIndex={-1} className="dj-result">
      {res === 'net' ? <p className="alm-state is-error" role="alert">{tidy("暂时连不上，稍后再试。")}</p> : res === 'bad' ? <p className="alm-state is-error" role="alert">{tidy(`这个日期推算不了，请换一个 ${ALMANAC_SAY}之间的日期。`)}</p> : res === 'locked' ? <p className="alm-state is-error" role="alert">{tidy("这个工具要会员才能用。")}</p> : res && ran && j && (() => {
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
        const lowWhy = () => {
          const tr = tierTrace(j, { single: solo, owners: ow });
          const where = `（下表标「差一些」的${lowRows > 1 ? '几行' : '一行'}）`;
          // 第六轮 I-29：室内装修本来就不因生肖相合升等（和选日子同一说法），不说「已经是上吉，不再往上升」
          // 2026-12-16 小白通读：已经是凶、没再降的，不念「已经是凶，不再往下降」，直接说「本来就是凶，另外……」
          const steps = zxSteps(tr.steps, ran.event as EventId).map((s) => s.replace(/（已经是[^）]*，不再往下降）$/, ''));
          if (!tr.exact || !tr.base) return `几部古书合看之后，又因为和${jw}有稍不合的地方${where}，所以再差一些。`;
          // 2026-12-17：为什么不合，上面结论和下表那一行都写了，这里只说降了几等
          const short = lowRows ? steps.map((x) => x.replace(/^和(.+?)的配合：.+?，降一等成(「[^」]+」)$/, '和$1有稍不合的地方，所以只算$2').replace(/^和(.+?)的配合：.+?，升一等成(「[^」]+」)$/, '和$1很合，所以算$2')) : steps;
          return `${short.join('；')}${where}。`; // 第八轮 T1.5（x9）：不再「几部古书合看本来是「平」；……」逐级报等级
        };
        // 2026-12-17：上面结论已说「最多算凶」「本身偏凶」的，展开里不再说一遍；只有降了等的才在这里说怎么降的
        const whyLow = !xz?.veto.length && xz?.minor.length ? lowWhy() : '';
        const ban = bannedHours(j.cautions);
        const win = hourWindow(ran.event as EventId, !!pl?.shop);
        const recH = bestHours(hours, ban, win).hours;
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
        const nTxt = (n: number, unit: string) => `有${n > 1 ? `${['', '一', '两', '三', '四', '五'][n] ?? n}` : '一'}${unit}不合`;
        const famSay = xz?.veto.length ? `${layer(xz.veto[0])}${nTxt(xz.veto.length, '条')}` : xz?.minor.length ? `${layer(xz.minor[0])}${nTxt(xz.minor.length, '点')}${layer(xz.minor[0]) !== '这天' && xz.good.some((x) => layer(x) === '这天') ? '，这天本身相合' : ''}` : xz?.good.length ? '相合' : hasBirth ? '没有冲克' : '没填生日';
        // 只有和你家小有不合时才要「本来是几等」（tierTrace 要完整的 zonghe）
        const tr0 = xz?.minor.length ? tierTrace(j, { single: solo, owners: ow }) : undefined;
        const base = tr0?.exact ? tr0.base : undefined;
        // 第九轮 T6（z11-T2、v10-B3）：说是哪一条不合（和选日子同一短句）；本身已是大凶的不说「最多算凶」
        const vetoShort = xz?.veto.length ? xzShort(xz.veto[0]) || `有一条和${jw}不合` : '';
        // 2026-12-21 新用户试用：「另外相冲。」没头没尾——说全谁和谁相冲
        const vetoSay = xz?.veto.length && /^相/.test(vetoShort) ? noJuan(plainXz(xz.veto[0], solo, false, ow)).split(/[，；。]/)[0] : vetoShort;
        const why = xz?.veto.length ? (lv === '大凶' ? `几部古书合看，这一天本身就是大凶；另外${vetoSay.replace(/^有一条/, '还有一条')}` : `${vetoSay}，所以只算凶`) : xz?.minor.length && base && base !== lv ? `和${jw}有${xz.minor.length > 1 ? '几' : '一'}点不合${tr0?.steps.some((x) => /^另有 \d+ 条旧书讲究/.test(x)) ? '，又有几条旧讲究说这天不太好' : ''}，所以${TIERS.indexOf(lv as ZongTier) > TIERS.indexOf(base as ZongTier) ? '差一些' : '更好'}` /* 第八轮二 pro#2（P3-2，k13）：不写「所以算「平」」（say.ts 把它当升等改成「所以更好」，说反了）；第八轮 T1.5：不说「本来是平……降成凶」；P3（k13）：旧书讲究那一步分开说，不全算到「和你家」 */ : xiongH(base || lv) ? `几部古书合看，这一天本身就偏凶${xz?.minor.length ? '，和我家也有一点不合' : ''}` : '';
        const people = zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia));
        const whoSay = !hasBirth ? (ran.event === 'zhuangxiu' ? '没填生日，只看这一天本身。' : '没填生日，只按大门朝向看。') : `按${people.replace(/，/g, '、')}${ran.birth && ran.birth !== (leadBirth(jia) ?? '') ? '（生日是这里填的）' : `（生日取自「我家」${jia.name ? `的「${jia.name}」` : ''}）`}算。`;
        const evNote = ran.event === 'kaiye' ? '开业的好坏不看朝向，店门朝向只用来挑时辰。' : ran.event === 'zhuangxiu' ? '要破土、打地基的选「破土动工」。' : '';
        const lvTone = lv === '上吉' || lv === '次吉' ? 'ji' : xiongH(lv) ? 'xiong' : 'ping';
        return (
          <>
            <Spend input={ran} />
            <Answer
              tone={lvTone}
              head={`${md(ran.date).replace(/（.*$/, '')}：${lv}${good && recH[0] ? `，${recH[0].zhi}时最好` : ''}`}
              // 第九轮 T6（v14-B2、v13-B5）：结果头一句写明按谁的出生年算（生日从「我家」当前一套带入，也可能是手填的）
              say={tidy(`${whoSay}这天办「${eventLabel(ran.event as EventId)}」：${verdictOf(j).replace(/^但/, '')}。${why ? `${why}。` : ''}${evNote}`)}
              rows={[
                ['看的是', <>{nwList([ran.event === 'zhuangxiu' ? '室内装修不看朝向' : ran.place && ran.place !== '家' ? `${ran.place}${dir(ran.shan)}` : dir(ran.shan), ...zhuPlain({ ...rz, shan: undefined }, solo || !leadBirth(jia)).split(/[，、]/)].filter(Boolean), '，')}<small>{tidy(same ? `和「${plName}」的资料一致` : places.length ? '改过生日或朝向，和「选日子」里按「我家」挑的不一定一样' : hasBirth ? '' : ran.event === 'zhuangxiu' ? '没填生日，只看这一天本身' : '没填生日，只看大门朝向')}</small></>],
                ['人和房子合不合', <>{famSay}{fam ? <small>{tidy(fams.map((x) => noJuan(plainXz(x, solo, false, ow)).replace(/。$/, '')).join('；'))}</small> : !hasBirth ? <small>{tidy("填了生日，再看和家里人的生年合不合")}</small> : null}</>],
                ...(h ? [['你填的时辰', <>{`${PERIOD[span.zhi] ?? ''}：${h.verdict}`}<small>{tidy(`${xiongH(h.verdict) && !mineOf(h.bad, solo, ow, shopN).length ? '这个时辰本身不宜办这件事；' : ''}${[...mineOf(h.bad, solo, ow, shopN), ...mineOf(h.good, solo, ow, shopN)].join('；') || `和${jw}没有特别的冲合`}`)}</small></>] as [string, ReactNode]] : []),
                ...(hl ? [['好时辰', <>{nwList(hl.split('、'))}{!isGood(j) ? <small>{tidy("这天不宜办这件事，不得不这天办时参考")}</small> : recH.length > 1 && <small>{tidy(`按钟点先后列；最好的是${recH[0].zhi}时`) /* v13-B5：标题「戌时最好」下面辰时在前 */}</small>}</>] as [string, ReactNode]] : []),
              ]}
            />
            <Todo
              items={[
                // 没有更合的日子时，下面那一节自己说「换下个月再看」，这里不重复
                ...(isGood(j) || !best.length ? [] : [`能改的话，换成下面「${Number(ran.date.slice(5, 7))}月可选的日子」里的一天。`]),
                // 第四轮 I-34：避开的时辰写出钟点（如开业的店避开午时 11–13 点）
                // 设计复审 g4-50：要避开的比好时辰多时，不列一长串避开的，直说挑哪几个好时辰
                ...(avoidH.length && recH.length && recH.length < avoidH.length ? [<>{isGood(j) ? '' : '改不了日子的，'}挑{nwList([...recH].sort((a, b) => DAY_ORDER.indexOf(a.zhi) - DAY_ORDER.indexOf(b.zhi)).map(hourLabel))}{isGood(j) ? '办最稳妥' : '办，比别的时辰好些'}{ran.event === 'kaiye' ? '（开门、剪彩这一刻）' : ''}；另有 {avoidH.length} 个时辰要避开{h ? '' : '，原因见下面逐项'}。</>]
                  : avoidH.length ? [<>避开{ran.event === 'kaiye' ? <>{nwList(avoidH.map(hourLabel))}：开门、剪彩这一刻避开就行，营业<span className="alm-nw">照常。</span></> : nwList(avoidH.map(hourLabel), '、', '。')}</>] : []),
                // 第五轮 B-12：家有孕妇，安床、安灶碰上月胎神在床、在灶时提醒（不改等级）
                ...(expecting(jia, ran.date) && taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId) ? [`${taishenWarn(j.lunarLabel, j.ganzhi, ran.event as EventId)}。`] : []),
                ...(expecting(jia, ran.date) && youshenPreg(j.ganzhi, ran.event) ? [`${youshenPreg(j.ganzhi, ran.event)}。`] : []), // 第八轮 R4-1：安床日游神只给家有孕妇的
                <>到「<a className="dj-inline" href={`#/pick?e=${ran.event}&m=${ran.date.slice(0, 7)}`}>选日子</a>」看{eventLabel(ran.event as EventId)}整个月的日子。</>,
              ]}
            />
            <ShareBar key={JSON.stringify(ran)} tool="房子朝向配日子" path="zuoxiang" big={`${cnDate(ran.date)}：${lv}`} lines={[`这天办「${eventLabel(ran.event as EventId)}」，${ran.event === 'zhuangxiu' ? '室内装修不看朝向' : dir(ran.shan)}`, `和${jw}：${famSay}`, ...(hl ? [`好时辰：${hl}`] : [])]} />
            <section>
              <h3 className="dj-h">{Number(ran.date.slice(5, 7))}月可选的日子</h3>
              {onlyFlat && <p className="dj-scope">{tidy("这个月都只是「平」。想挑吉日，可以看看别的月份。")}</p>}
              {best.length > 1 && <p className="dj-scope">{tidy("先按好坏排；同一等级的照「选日子」的先后（逢月忌日、俗忌的排后）。")}</p>}
              {best.length ? (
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
              ) : <p className="dj-lead">{tidy(ran.date.slice(0, 7) < today.slice(0, 7) ? '这个月已过，请选本月或之后的月份。' : '这个月剩下的日子里没有更合的，可以换下个月再看。')}</p>}
              {/* fix16 E-19：不足三名时不说「列前三名」 */}
              {trial && best.length >= 3 && <p className="dj-scope">{tidy("免费试用列前三名，会员最多可看五名。")}</p>}
            </section>
            <More title={whyLow ? `这一天为什么是「${lv}」（年、月、日、时辰逐项）` : '这一天和人、房子合不合（年、月、日、时辰逐项）' /* 2026-12-22：没有要解释的原因时，下面逐项常是「一般」「好」，标题不再问「为什么是大凶」 */}>
              {whyLow && <p>{tidy(noJuan(whyLow))}</p>}
              <table className="dj-zx">
                <tbody>
                  {(['年', '月', '日'] as const).map((k) => (
                    <tr key={k} className={rowTag(rows[k])[1]}>
                      <th scope="row">{tidy(span[k])}</th>
                      <td><em>{rowTag(rows[k])[0]}</em></td>
                      <td>{tidy(cell(rows[k]))}</td>
                    </tr>
                  ))}
                  {!h && (
                    <tr>
                      <th scope="row">时辰</th>
                      <td />
                      <td>
                        {/* 第六轮 I-33：相合的时辰没进推荐的，说清为什么（旬空、不在时段里……），不和推荐打架 */}
                        <p>{tidy(goodH.length ? `和我家生肖${ran.event === 'zhuangxiu' ? '' : '、朝向'}相合的时辰：${orderHours(goodH).map((x) => `${hourLabel(x)}${x.verdict}${/夜间|清早/.test(hourLabel(x)) && /^（不在 /.test(notRec(x)) ? '' /* 已写「夜间」，不再说不在白天时段里 */ : notRec(x)}`).join('、')}` : hasBirth ? '这天没有特别合我家的时辰' : '没填生日，时辰没按家里人的生肖挑')}</p>
                        {avoidH.length > 0 && <p>{tidy(["避开：", avoidH.map((x) => `${x.zhi}时（${x.range}，${hourTag(x.zhi)}），${badH.includes(x) ? [...new Set(mineOf(x.bad, solo, ow, shopN).map((r) => r.replace(/^\S时：/, '')))].join('；又') : `本身${x.verdict}`}`).join('；')])}</p> /* 推算 C9：钟点一个括号，原因跟在后面，不括号套括号 */}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p>{tidy('年从立春算起，月按节气分。')}</p>
              {noHourOut.length > 0 && <p>{tidy(`${noHourOut.map((d) => md(d.date)).join('、')}：这件事的时段里没有能用的时辰，最多算「平」。`)}</p>}
            </More>
            <Basis>{tidy('出处：《协纪辨方书》《造命宗镜集》《剋择讲义》。')}</Basis>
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
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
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
        <label>门有没有偏一点（兼向，选填）<Hint>{JIAN_HINT}</Hint>
          <select value={form.jian} disabled={!form.shan} onChange={(e) => set({ jian: e.target.value })}>
            <option value="">{form.shan ? '不兼，或不知道' : '先选上面的大门朝向'}</option>
            {form.shan && jianOptions(form.shan).map((j) => <option key={j} value={j}>{jianSay(menXiang(form.shan).dir, posOf(xiangOf(j)))}（坐{form.shan}兼{j}）</option>)}
          </select>
        </label>
        <label>屋后山势从哪边来（来龙，选填）<Hint>风水说的「龙」是山脉、高地：房子背后的山或地势是从哪个方向一路延伸过来的。城里楼房一般不论，不知道就不选。</Hint>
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
          const j8 = hq.j8?.filter((x) => x && !/黄泉宜/.test(x)) ?? [];
          return (
            <>
              <Spend key={`spend:${JSON.stringify(ran)}`} input={ran} />
              <Answer /* 设计复审 g4：方位讲究不是这天的吉凶，用默认的金色条，红色只留给九宫格里的「门水都忌」 */
                head={`${poss(main.hq)}：不开门、不放水`}
                say={tidy(`${where}大门朝${menXiang(res.shan).dir}（古书叫坐${res.shan}山）。`)}
                rows={[
                  ['不开门放水', <>{nwList(poss(main.hq).split('、'))}<small>古书叫「黄泉」</small></>],
                  ['不宜来水', <>{nwList(poss(main.sha).split('、'))}<small>{tidy("古书叫「八煞」：这一方不宜有路、河冲着来，也不宜有高楼压着")}</small></>],
                  ['水从哪来好', <>{goodG.length ? nwList(goodG) : '见下面图里标「来水吉」的格子'}<small>{tidy(goodG.length ? '河、沟、路从这几方来，书上说好；一方三格里多数标「来水吉」的才列，单独一格的看下面的图' : '河、沟、路从这些格子的方向来，书上说好')}</small></>],
                  ...(res.jian ? [['门偏一点', <>{res.jian.ok ? '这样偏可以' : '最好别这样偏'}<small>{tidy(res.jian.ok ? `坐${res.shan}兼${res.jian.with}，偏这一点没关系` : res.jian.sha ? `坐${res.shan}兼${res.jian.with}，偏过去就落进「八煞」方` : `坐${res.shan}兼${res.jian.with}，偏几分要用罗盘实地定`)}</small></>] as [string, ReactNode]] : []),
                  ['五鬼运财', !w.long ? <>要看屋后山势<small>{tidy("知道屋后山势从哪边来，在上面选了再看")}</small></> : w.linmen ? <>合这一法：门开在{nwList(poss(w.men).split('、'))}<small>{tidy("老书里的招财开门法，见下面")}</small></> : <>不合这一法<small>{tidy("不必为它改门")}</small></>],
                ]}
              />
              <Todo
                items={[
                  // 方位名不从中间断开（320 宽大字号曾断成「东｜南偏南」）
                  <>装修改门、开侧门、开院门时，避开{nwList(poss(main.hq).split('、'), '、', '。')}{tidy('已经开在那边的，不必为此拆改。')}</>,
                  <>阳台、院子的排水口和下水，别朝{nwList(poss(main.hq).split('、'))}<span className="alm-nw">排出去。</span></>,
                  <>买房、看房时，留意{nwList(poss(main.sha).split('、'))}有没有路、河直冲过来。</>,
                ]}
              />
              <ShareBar key={JSON.stringify(ran)} tool="大门与水路方位" path="menshui" big={`大门朝${menXiang(res.shan).dir}`} lines={[`不开门、不放水：${poss(main.hq)}`, `不宜来水：${poss(main.sha)}`, ...(goodG.length ? [`水从这几方来好：${goodG.join('、')}`] : [])]} />
              <section>
                <h3 className="dj-h">屋里各个方位</h3>
                <PlanGrid
                  caption={`大门朝${menXiang(res.shan).dir}时各方位的讲究`}
                  center={<>房子正中<br />大门朝<span className="alm-nw">{menXiang(res.shan).dir}</span></>}
                  spot={(c) => (main.hq.includes(c) ? { tone: 'xiong', tag: '门水都忌' } : main.sha.includes(c) ? { tone: 'xiong', tag: '忌来水' } : main.good.includes(c) ? { tone: 'ji', tag: '来水吉' } : undefined)}
                />
                {/* .fz-key 在 tools/Fang.css（安灶、修房各工具也用，Tools.tsx 静态引入它们，样式全站有效） */}
                <ul className="fz-key">
                  <li><Tag tone="xiong">门水都忌</Tag>{tidy("不开门，也不往这边排水")}</li>
                  <li><Tag tone="xiong">忌来水</Tag>{tidy("不宜有河、路冲着这边来")}</li>
                  <li><Tag tone="ji">来水吉</Tag>{tidy("河、沟、路从这边来好")}</li>
                  <li><span>—</span>{tidy("没有特别讲究")}</li>
                </ul>
              </section>
              {/* 设计复审 g4-54：五个小标题的长段，选了来龙也先收起（结论表里已说合不合这一法） */}
              <More title="五鬼运财：老书里的招财开门法">
                <h4>是什么</h4>
                <p>{tidy('《地理铅弹子》里的招财开门法：屋后山势（古书叫「来龙」）配上大门朝向，配成了叫「五鬼临门」，再把门或进出的路开在指定的方位，说能把财带进门。')}</p>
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
                  {hq.silu && <li>{tidy(`四路黄泉（《罗经解定》《地理铅弹子》）：朝向${fangOf(res.xiang)}，忌${fangs(hq.silu)}方来水、开门。`)}</li>}
                  {hq.dizhi && <li>{tidy(`地支黄泉（《罗经解定》，按朝向）：${fangs(hq.dizhi.join(''))}。`)}</li>}
                  {hq.baihu && <li>{tidy(`白虎黄泉（《罗经解定》）：坐${res.shan}山，${fangs(hq.baihu)}方不宜开门${res.baihuXiang ? `；朝向${fangOf(res.xiang)}，${fangs(res.baihuXiang)}方不宜放水` : ''}。`)}</li>}
                  {hq.j10 && <li>{tidy(`《永吉通书》放水表：黄泉在${fangs(hq.j10[0])}，宜放水到${fangs(hq.j10[1])}。`)}</li>}
                  {/* 卷八壬山、乙山印「黄泉宜某方」疑「忌」字之误，不照印字列（docs/sources/books/B091/xuanfengshui.md） */}
                  {j8.length > 0 && <li>{tidy(`《永吉通书》另一处说坐${res.shan}山：${j8.map(j8Say).join('；')}。`)}</li>}
                </ul>
                <p>{tidy('另有《地理正宗》说，黄泉之说不可全信。')}</p>
              </More>
              <More title="八个方向来水的吉凶（辅星卦）">
                <p>{tidy(`《地理铅弹子》的「辅星卦」：从大门朝向起算，给八个方向各配一颗星，贪狼、巨门、武曲、辅弼四颗为吉，水宜从这里流来；其余四颗为凶，水宜从这里流走。只论水和路，不论开门。几种说法相冲的地方，上面的图按「忌」标。`)}</p>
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
                    ? <li>{tidy(`《永吉通书》、《地理铅弹子》（按纳甲）、按后天八卦三种办法，这个朝向推出来一样：${fangs(res.basha.najia)}。`)}</li>
                    : <>
                      <li>{tidy(res.basha.yongji ? `《永吉通书》：${fangs(res.basha.yongji)}。` : `《永吉通书》只论子午卯酉乾坤艮巽八个正向，坐${res.shan}山不论八煞。`)}</li>
                      {res.basha.najia && <li>{tidy(`《地理铅弹子》（按纳甲，上面用的这一说）：${fangs(res.basha.najia)}。`)}</li>}
                      {res.basha.houtian && <li>{tidy(`按后天八卦三个方位归一卦：${fangs(res.basha.houtian)}。`)}</li>}
                    </>}
                  {res.basha.xiangSha && <li>{tidy(`另按朝向，${fangs(res.basha.xiangSha)}方忌水流走（《罗经解定》「向忌去、山忌来」）。`)}</li>}
                </ul>
                {res.jian && <p>{tidy(res.jian.ok ? `兼向：坐${res.shan}兼${res.jian.with}可以兼（《地理铅弹子》）。` : `兼向：坐${res.shan}兼${res.jian.with}书说不可兼${res.jian.sha ? '，兼过去就落进本卦八煞' : ''}（《地理铅弹子》）。兼几分要用罗盘实地定。`)}</p>}
              </More>
              <Basis>{tidy('出处：《地理铅弹子》《罗经解定》《永吉通书》。山形水势、远近高低要到现场看，以当地师傅实地看的为准。')}</Basis>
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

/**
 * 免费试用的一句说明（第六轮 I-05：原来页顶写「可以免费用 1 次」、按钮旁又写「已经用过了」，两句同时在）：
 * 只在这里说一次，随用没用过换掉；用过后输入框锁住、留着那次填的（I-02）。
 */
/** fresh：这次打开页面刚用掉的（第八轮 S12：刚解完梦就说「已经用过了，下面是那次的结果」，像在说别人的）。 */
export function trialNote(id: string, used: boolean, saved: boolean, runLabel: string, fresh = false): string {
  if (DAILY_TOOLS.has(id)) return used ? (fresh ? '这是今天免费的 1 次，明天还能再解。开通会员可以随时解。' : `今天的免费解梦已经用过了${saved ? '，下面是那次的结果' : ''}，明天可以再解一次。开通会员可以随时解。`) : '解梦每天可以免费用 1 次，解出结果才算用掉。开通会员可以随时解。';
  if (!used && toolRetry(id)) return `免费的第 1 次已经排过了；日子填错的，可以改好再点「${runLabel}」重排一次，之后就要开通会员。`;
  // 第八轮 S12（k19、x11）：做七排期免费能排 2 次（填错能改一次，fix16 E-22），开头就说 2 次，不说「1 次」
  // 第九轮 T4（z1-B2 等 7 人）：刚算完的不说「已经用过了，下面是那次……」
  if (used && fresh) return RETRY_TOOLS.has(id) ? '这一项免费的 2 次都排过了，结果留在本机，回来还能看。开通会员可以不限次数地算。' : '这是这一项免费的 1 次，结果留在本机，回来还能看。开通会员可以不限次数地算。';
  return used ? `这一项的免费${RETRY_TOOLS.has(id) ? ' 2 次' : ' 1 次'}已经用过了${saved ? '，下面是那次填的和算出的结果' : ''}。开通会员可以不限次数地算。` : RETRY_TOOLS.has(id) ? '这一项免费可以排 2 次（日子填错了能改好再排一次），算出结果才算用掉；结果留在本机，回来还能看。开通会员可以不限次数地算。' : '这一项可以免费用 1 次，算出结果才算用掉；结果留在本机，回来还能看。开通会员可以不限次数地算。';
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
  const ctx: Trial = { spent: used, saved, note: trialNote(id, used, below, runLabel, used && !spent), spend: (input) => (markToolTried(id, input), setUsed(toolTried(id)), setSaved(input)) };
  return (
    <TrialCtx.Provider value={ctx}>
      {used && <p className="alm-state" role="note">{tidy(ctx.note)}</p>}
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
