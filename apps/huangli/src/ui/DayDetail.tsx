// 选中具体日期后才需要的时辰、依据、对照和分享。与月历共用同一套判定和说明。
import { endR, sayPage, tidy } from './tidy';
import './day-detail.css';
import './review-jia.css'; // 复审 g2：「我家」卡与当天详情的复审样式单放一个文件，不动别的会话正在改的样式表
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { byCourt } from '../domain/errand';
import { bookHref } from '../domain/dianji';
import { scrollBehavior } from './motion';
import { createPortal } from 'react-dom';
import { EVENT_LIST, tipKind, nianOff, URGENT_SANG, NO_YXJ, tipSay, yearWide, workOffset, nowClock, LATE_RE, NO_SHAN, noHourDay, sanniangSay, bjLocal, isGood, tierWord, tierOf, type AlmanacBasisAnswer, type AlmanacDuizhao, tzDiffSay, RULESET, type AlmanacZiliao, type Couple, type EventId, type Zhu, coupleKey, zhuKey } from '../domain/almanacShared';
import { shareHref } from '../domain/shareLink';
import { thereOnly } from '../domain/placeClock';
import type { Told } from '../domain/told';
import { currentLang } from '../domain/lang';
import { fixedDay, dateLabel, babyDayHours, shareBase, workClock, HOURS_LINE, hourBanSay, hunSaid, isOldTip, lateSay, minnanPlain, goAnyway, elseSay, BIZ_EV, banquetLine, byClock, chongZhi, dayShareLines, detailCautions, goShare, MOVED, hoursLine, jieLingOf, shareText } from '../domain/share';
import { afterLabel, bannedHours, halfMorning, pmOut, jieTag, bestHours, dayOthers, noRec, mindOf, recMind, hourBads, hourLabel, hourWhy, hourWindow, jieSay, nightGood, recLabel, usableWhenNone, windowText, xphFallback, xphSay, type HourPeople } from '../domain/hourSay';
import { folkGo, shareTail, whoseClock } from '../domain/calendarShare';
import { noteEg, NOTE_MAX } from '../domain/shareLimit';
import { fieldHelp } from '../domain/fieldHelp';
import { Say, usePlain } from './Say';
import { asName } from '../domain/helpGate';
import { ownDaySay } from '../domain/hunSay';
import { MONTH_OFF, offSlot, upOff, xphLine, withShu, aotouTitou, bookVote, dayScope, downWhy, stackedNotes, hunPlain, noDownFix, titaiJi, isDaliyue, minnanJi, plainBooks, plainLead, plainXz, plainYxj, plainZonghe, taishenOnly, tierTrace, tierWhy, titaiNoteShown, xzFixWhat } from '../domain/plain';
import { bookNos, bookOffs, bookRows, bookShare, bookTally, type BestBooks, type BookRow } from '../domain/booksSay';
import { oneBook, onlyBest, onlyHours, roadFlat, roadLate } from '../domain/rank';
import { nhSay } from '../domain/pickCard';
import { amLocal, endedHours, hourPlan, leadHour, leadReason, monthWho, NO_HOUR, noInlaw, onlyNow, softMonth } from '../domain/decisive';
import { calDay } from '../domain/calTimes';
import { taishenHeed } from '../domain/taishen';
import { AlmanacLocked, errText, fetchBasis, fetchHour, fetchZiliao, signLink } from '../services/api';
import { chongFamily, partnersHit, partnerLabel, familyGz, gzOfYear, jiaNames, needsHouse, tkdc, zhuFor, zhuOf } from '../services/jia';
import { useSeenJia } from './toldJia';
import { FoldEnd, LockLine, chongSayEv, TzDiffNote, eventLabel, levelText, useLeaf, useRemote, useYiTier, verdictOf, weekday, yearSay } from './common';
import { HourClock, HourList } from './HourViews';
import { deadKnownSay, heXing, isSang, plainLine, suDup } from '../domain/plain';
import { FamilyNotice, LeafNotice, PublicBasis } from './CalendarBasis';
import { ShareButtons } from './ShareButtons';
import { AddToCalendar } from './AddToCalendar';
import { hasNativeBridge } from '../services/platform';
import { comingDates, inCal, markSent, sentOld } from '../services/picked';
import { dayName } from '../domain/countdown';
import { linkName, palEv } from '../domain/after';
import { livingSrc } from '../domain/livingYears';
import { COUPLE_EVENTS, FEN_NO_EV, FOR_WHO, KID_EVENTS, LIVING_EV, ZANG_EVENTS } from '../services/pickArgs';
import { say, type WhoWords } from '../domain/say';
import { type Judged, animalOf, yxjNoWhy, HOUR_BAN_RE, doLabel, wgFirst, ZHI12, Shut, md, isChong, TAISUI, SIGNED, type WhyLine, splitWhy, suOnce, seenNorm, origLine, listBook, listSummary, noteNoJuan, nightUse } from './PickView';

/** 《剋择讲义》按新人出生年、生肖说这一天的（夫妻失和、三杀），不带时辰的那几条。 */
const kzOnly = (t: string) => (/《剋择讲义》看(?:女方|男方|新娘|新郎)的出生年/.test(t) && !/时辰不要选/.test(t)) || /「三杀」日：《剋择讲义》/.test(t);
/** win：这件事的推荐时段（hourWindow）；door：开业、签约的时辰按哪家店的大门排（D-0021 第 20 点）。 */
/** share：分享用分享人的口吻（第五轮 E-03）；small：考试、理发这类小事，冲煞句不叫人请择日师（E-09）。 */
/** chongSaid：落地页顶上已说了这天冲属×（snapChongLine），详情「留意」不再说第二遍（第三次回归 t2，fx3 照实记录②）。 */
export function DayDetail({ shut = false, knew, booksUp, own, unset, goName, hourAlt, topSaid, shangma, date, event, previewTier, couple, zhu, member, judged, checking, entError, owners, whoLine, who, jiaWord = '我家', share, win: win0, door, shop, xph, chongSaid, whoNote, leads = [], landingHs, calSlot, pinned, cert, word, books, noAdd, outSay, regOff, shareAlt = '', shareNote = [], asIs, relay, noAsk }: { /** 产检：老书怎么说收着，点开才看 */ shut?: boolean; /** 定过、先放着的那天：规则改了才说「这天和以前不一样」，头一回看的人没有「以前」（盲审七 y34f-15） */ knew?: boolean; /** 刚取消定日的那一页：不求开会员（N32） */ noAsk?: boolean; /** 对方发来、签过名的那天：再转出去照他那边的说（r12h-1） */ relay?: Told; /** 只有几点能用、清明、老店开门：免费的图和文字也写上（r33-30-1） */ shareNote?: string[]; /** 照习俗办的，不写等级（正月初四到初八开市，r33-30-2） */ asIs?: boolean; /** 已定的那天：放日历的在顶上那张卡里 */ pinned?: boolean; /** 考试还没说哪天：先不给放日历 */ unset?: boolean; /** 考试的日子自己挑（点了「能自己挑哪天的」）：分享照平常的说 */ own?: boolean; /** 婚嫁：分享图上另写一天备选（N04-8） */ shareAlt?: string; /** 正月初二、初三回娘家（calendarShare.ts NIANG） */ goName?: string; /** 好时辰都和新人不合时，「介意的另挑一天」换成具体哪天（第十轮复测 p24-N2） */ hourAlt?: string; /** 坏日子最近的出路：结论下面一行、分享文字一句（第十一轮，D-0038 第五节） */ /** 凶日大按钮不催加日历，改成去看好日子（r02-8） */ /** 坏日子：上面日签里已给换到哪天，这里不放「加到日历」 */ noAdd?: boolean; outSay?: string; /** 领证那天登记处不上班：图上头一句就说，不盖「好日子」 */ regOff?: string; /** 免费预告最好那一天的各书说法（D-0038 第 2 条），只有这一天有 */ books?: BestBooks; /** 这天几部宜、几部忌，上面那张卡说过了 */ booksUp?: boolean; word?: string; cert?: boolean; calSlot?: HTMLElement | null; topSaid?: Set<string>; shangma?: string; previewTier?: string; landingHs?: string[]; leads?: string[]; whoNote?: string; chongSaid?: boolean; xph?: (d: Judged) => string[]; date: string; event: EventId | 'all'; couple?: Couple; zhu?: Zhu; member: boolean; judged: Judged | null; checking: boolean; entError?: boolean; placeName?: string; owners: Record<string, string>; whoLine?: string; who?: string; jiaWord?: string; share?: { jiaWord: string; owners: Record<string, string>; who?: WhoWords; small: boolean; xph?: string[]; taishen?: boolean; grave?: boolean; kid?: boolean; fam?: string }; win?: string; door?: string; shop?: string }) {
  const ev = event === 'all' || (event === 'jiaqu' && !couple) ? undefined : event;
  const evL = cert ? '领证' : ev ? word || eventLabel(ev) : ''; // 第十轮复测 p13-2：只是去领证的，名字、日历、分享都写领证，不带接亲的时辰
  const key = member ? `${date}:${ev ?? ''}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const remote = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, ev, couple, zhu));
  const { error, loading } = remote;
  // 不显示上一天的依据：换日期时，取到之前只显示「正在查」。
  const data = loading ? null : remote.data;
  const [jia] = useSeenJia();
  // 第四轮 F-13：大人理发借的是小孩剃头的名单，理由里说明；F-65：「求嗣」说成「求子」
  const borrow = (t: string) => (ev === 'titou' && /小儿剃头/.test(t) ? `${t}（古书只有小孩剃头的名单，大人理发借来看）` : ev === 'qiusi' ? t.replace(/求嗣/g, '求子') : t);
  const j = judged ?? data?.judged ?? null;
  // 不推荐的时辰、挑时辰的时段（domain/decisive.ts hourPlan，和选日子「我只有这几天能办」同一处算）
  const { ban, pair: coupleBan, xph: xphBan, win } = hourPlan(ev, j?.cautions, data?.hours, couple, win0);
  // 2026-12-21 新用户试用：下面文字说不推荐的（和新人相破等），盘上一律标；盘上标了、下面文字不会点名的（时段外、平），补一句去哪看原因
  const offs = (data?.hours ?? []).filter((h) => !/凶/.test(h.verdict) && (noRec(h) || ban.has(h.zhi)));
  const offQuiet = offs.filter((h) => jieTag(h) !== '交节前，按上月' /* 交节前后盘上标的是「不算（交节前）」，不是「不推荐」（盲审三 t28m-9） */ && !(/吉/.test(h.verdict) && (coupleBan.has(h.zhi) || xphBan.has(h.zhi) || (win ?? hourWindow()).includes(h.zhi))));
  // 开席不择时（D-0021 第 17 点）：宴客、满月酒不推荐时辰，只说一行
  const banquet = ev === 'yanke' || ev === 'manyue' || ev === 'bairi';
  const plain = j?.zonghe ? plainZonghe(j.zonghe) : null;
  // 通读 C48：《玉匣记》✕／✓ 那几句（plainYxj）也算已说过，「其他依据」里同一条忌不再列
  const said = j && ev ? seenNorm([plain?.summary ?? '', ...(plain?.good ?? []), ...(plain?.bad ?? []), ...j.ji.map(plainYxj), ...(j.level === '忌' && !j.zonghe?.yes.includes('玉匣记') ? [] : j.reasons.map(plainYxj)), ...detailCautions(j, ev, zhu?.shan, zhu?.who?.[0] === '过世的人').map((c) => c.text)]) : () => false;
  // 这件事的专门名单不是《玉匣记》的（《鳌头》），说法里的书名跟着换（第四轮 A-01）
  // 第六轮 J-07（k18 改坏）：满月酒、宴客的名单「铺筵设席」出自《鳌头》，判语里不带「之列」也要认出来，不挂在《玉匣记》名下
  const sb = (data?.listQuote && /（(《[^》]+》)）$/.exec(data.listQuote.section)?.[1]) || (j ? listBook(j) : '《玉匣记》');
  const bk = (x: string) => (sb === '《玉匣记》' ? x : x.replace(/《玉匣记》/g, sb));
  // 第四轮 B-29：勾了长辈已不在的，分享出去也写明；B-51：男方在前
  const elders = couple ? [couple.noWengGu && '男方父母已不在', couple.noFumu && '女方父母已不在'].filter(Boolean).join('、') : '';
  const coupleLine = couple ? `${[couple.groom && `男方属${animalOf(couple.groom)}`, couple.bride && `女方属${animalOf(couple.bride)}`].filter(Boolean).join('，')}${couple.bride && couple.groom ? '' : `（不知道${couple.groom ? '女方' : '男方'}的生肖，只按一方算）`}${elders ? `（${elders}，不按对长辈不利的月份降等）` : ''}` : undefined;
  // 分享链接带上这一刻的结论，家里人打开先看到它（第三轮 E-01）；好时辰与分享文字、图片同一挑法（第四轮 E-17）；
  // 不看家里情况时的等级不同的，另带 v0（第四轮 E-01：收件人知道是按分享人家里升降的）
  // D-0022 第 33 点（E-11）：链接交服务器签名，收件人打开时核对；签不了（断网、服务器没配密钥）就给不带签名的，对方那边只引导自己查
  // 第 34 点（E-12、E-19）：「要留意」一句也进链接（签在里面），落地页照着显示
  const shareUrl = async (): Promise<string> => {
    const j = shown;
    if (typeof location === 'undefined') return '';
    const base = shareBase(), called = linkName(set?.name, word);
    const q = new URLSearchParams();
    if (event !== 'all') q.set('e', event);
    q.set('m', date.slice(0, 7));
    q.set('d', date);
    // 卡片标题由服务器按日期、事项出（shareLink.ts，第十轮 p33-8）；签名仍签原来那一串
    const at = (p: URLSearchParams) => shareHref(base, event, date, p, currentLang() === 'fan');
    if (relay) return at(new URLSearchParams(relay.q)); // 别人发来的这天，原样转出去：不拿自己这边的粗看换掉他那边的结论（r12h-1）
    const born = !!(couple ? couple.brideGz && couple.groomGz : jia.single && zhu?.gz);
    if (!j || !ev || (sent && !sent.good)) { // 日子别人定的，不是好日子：链接不带等级和「要留意」，免得对方点开又看到「另挑日子」
      // 免费发的（r12-N2：她点开只看到「大事另挑日子」）：说清给哪两位、是不是已经定了；等级、好时辰照旧各看各的
      if (ev && couple?.bride) q.set('b', couple.bride);
      if (ev && couple?.groom) q.set('g', couple.groom);
      if (cert) q.set('lz', '1'); else if (called) q.set('n', called);
      if (goWord) q.set('go', goWord);
      if (ev && set) q.set('fx', '1'); else if (ev) q.set('sh', opts().previewMine ? '2' : '1');
      // r12h-1（两台手机两个说法）：自己这边算出来的等级、那一段钟点也带上，交服务器签名；签不了（断网）的照旧只带日子。定了的凶日不带（D-0044）
      if (ev && !asIs && previewTier && !(set && /凶/.test(previewTier)) && !(sent && !sent.good)) {
        const t = new URLSearchParams(q), z = !cert && /挑(\S)时/.exec(await hourAsk())?.[1];
        t.delete('sh');
        for (const [k, v] of Object.entries({ wg: couple?.noWengGu && '1', fm: couple?.noFumu && '1', off: String(workOffset(date)), v: previewTier, hs: z, bd: born && '1', j: zhu && (zhu.gz || zhu.nv) && !share?.kid && !share?.grave && !COUPLE_EVENTS.has(ev) && (zhu.shan && needsHouse(ev) ? '2' : '1'), r: RULESET.version, f: '1' })) if (v) t.set(k, v);
        const s = await signLink(t.toString(), couple, zhu, true).catch(() => '');
        if (s) return t.set('s', s), at(t);
      }
      return at(q);
    }
    // 和分享文字、图、「按你家挑时辰」同一挑法（第四轮 C-01、E-17）
    const best = bestHours(banquet || cert ? [] : data?.hours ?? [], ban, win);
    // 定了的只带「已定」那张卡上的那一段，两边一字不差
    const hs = (set && /挑(\S)时/.exec(await hourAsk())?.[1]) || byClock(best.hours).map((h) => h.zhi).join('');
    // 第六轮 E-09：v0 是不看家里情况（去掉和家里人、房子朝向的配合）时的等级；归忌、杨公忌这类日子本身的降等算在里面，不说成家里的原因
    const v0 = j.zonghe?.xz && tierTrace(j).exact ? tierTrace({ ...j, zonghe: { ...j.zonghe, xz: undefined } }).final : '';
    // 第六轮 E-05：链接只带「要留意」的短码，不带整句（也就不会把分享人的生肖带出去，E-27、P-09）
    // 第十一轮 r38-1：说到的书都说可以的，几部也带上（Y6），落地页第一屏就看得到
    const yes = isGood(j) && bRows && !bRows.some((r) => r.says === 'no') ? bRows.filter((r) => r.says === 'yes').length : 0;
    const heed = sent ? '' : [dayShareLines({ ...opts(), judged: j }).heedCodes, yes > 1 && `Y${yes}`].filter(Boolean).join('.');
    // 第五轮 P-03（k2）：自己起的处所名（店名、「陈太新屋」之类）不进分享出去的网址；D-0022 第 32 点：孩子只带生肖（「丙午2」→「午2」），不带出生年
    if (couple?.bride) q.set('b', couple.bride);
    if (couple?.groom) q.set('g', couple.groom);
    if (couple?.noWengGu) q.set('wg', '1');
    if (couple?.noFumu) q.set('fm', '1');
    q.set('off', String(workOffset(date)));
    q.set('v', tierOf(j));
    if (v0 && v0 !== tierOf(j)) q.set('v0', v0);
    if (j.zonghe?.xz?.veto.some((x) => x.startsWith('上马杀日'))) q.set('sm', '1'); // 第二十轮 H1：服务器签名时认这一天按生日封顶凶
    if (hs && isGood(j) && ev !== 'qiuyi' && !sent) { q.set('hs', hs); if (best.fallback) q.set('hf', '1'); } // fix16 B2-09：看病不推时辰，链接也不带；第十一轮 r27-5：只有次吉的也带，写明「都一般」
    if (who) q.set('w', /^[甲乙丙丁戊己庚辛壬癸]/.test(who) ? who.slice(1) : who);
    if (heed) q.set('h', heed);
    // fix16 B2-06c：丧事选了坟的坐山才带（落地页据此说「和坟背靠的方向」）；不签名，只影响那一句说法
    if (share?.grave && zhu?.fen && !FEN_NO_EV.has(ev)) q.set('fz', '1');
    // 第八轮 S1（10 人）：按「我家」算了（家里人的出生年，带房子的事还有朝向）就带个标记，等级没变也带——落地页照着说，不再「链接没有注明是否使用了家庭资料」
    // 不签名（canonical 只认 SIGNED_KEYS 与 off）：只影响落地页那一句说法；组 A 若要签，照 off 那样「有才拼接」，旧链接照样核对得上
    if (zhu && (zhu.gz || zhu.nv) && !share?.kid && !share?.grave && !COUPLE_EVENTS.has(ev)) q.set('j', zhu.shan && needsHouse(ev) ? '2' : '1');
    // D-0035 F04 D：带上分享时的规则集版本 r（服务器签进 canonical「有才拼接」），落地页对不上时如实说规则更新过（不在页面上显示版本号）
    q.set('r', RULESET.version);
    if (born) q.set('bd', '1');
    if (goWord) q.set('go', goWord);
    if (set) q.set('fx', '1');
    if (cert) q.set('lz', '1'); else if (called) q.set('n', called); // 免费的一直带着；会员发的领证，对方点开成了「婚嫁」
    const link = q.toString();
    // 同一条链接只签一次；一进这一天就先签好（下面 useEffect），点按钮时不用等网络（iPhone 上复制、系统分享要在点按后马上调）
    const ck = `${link}|${coupleKey(couple)}|${zhuKey(zhu)}`;
    let p = SIGNED.get(ck);
    if (!p) SIGNED.set(ck, (p = signLink(link, couple, zhu).catch(() => (SIGNED.delete(ck), ''))));
    const s = await p;
    return at(new URLSearchParams(`${link}${s ? `&s=${s}` : ''}`));
  };
  useEffect(() => {
    if (member && j && ev && data) void shareUrl();
  }, [member, j, ev, data]); // eslint-disable-line react-hooks/exhaustive-deps
  // 图上加一行字（店名、队名电话等，第四轮 E-07）：记在本机
  // 第九轮 X11（z2-B1）：按事项分开记（换到别的事不带过去），只印在图上，复制文字不带
  const noteKey = `huangli.shareNote.${event}`;
  const readNote = () => { try { return localStorage.getItem(noteKey) ?? ''; } catch { return ''; } };
  const [note, setNote] = useState(readNote);
  const plainNote = usePlain(note), notePlain = plainNote || asName(note, ''); // 「某某小馆开业」这类店名、贺词，底下不摆求助那行（盲审五 w07m-2）
  useEffect(() => setNote(readNote()), [noteKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // 复审 g2-25：时辰「为什么」不再单独一条折叠行，改成时辰盘标题旁一个开关，内容展开在盘下面
  const [hWhy, setHWhy] = useState(false);
  const hourExplanationId = useId();
  const hourToggle = useRef<HTMLButtonElement>(null);
  const closeHours = () => {
    setHWhy(false);
    // 逐时说明在小屏上可长达数屏，收起后回到原按钮，避免焦点落到页面底部。
    hourToggle.current?.focus({ preventScroll: true });
    hourToggle.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  const keepNote = (v: string) => { setNote(v); try { if (v) localStorage.setItem(noteKey, v); else localStorage.removeItem(noteKey); } catch { /* 存不了就算了 */ } };
  // 第五轮 E-38：出行、婚嫁、开业的分享带喜神财神方位
  const zl = useRemote<AlmanacZiliao>(ev && (['chuxing', 'jiaqu', 'kaiye'].includes(ev) || share?.taishen) ? `zl:${date}` : null, () => fetchZiliao(date)).data;
  const fang = zl?.date === date && ['chuxing', 'jiaqu', 'kaiye'].includes(ev ?? '') ? zl.sections.find((s) => s.id === 'fangwei')?.now : undefined;
  // 第六轮 E-28：详情上方提醒了胎神的（家有孕妇、动房子的事），分享也带同一句
  // 第七轮 C12：安床、安灶、搬家碰上胎神在床的，分享也带最吉卡那一句
  const tsHeed = share?.taishen && j && ev ? taishenHeed(j.lunarLabel, j.ganzhi, ev) : '';
  const taishen = share?.taishen && zl?.date === date ? `${taishenOnly(zl.sections.find((s) => s.id === 'taishen')?.now ?? '').replace(/[。；，\s]+$/, '')}${tsHeed ? `；${tsHeed}` : ''}` : undefined;
  // 第五轮 B-04、E-09：这天冲到「我家」里谁（长辈、孩子也算）就点名；家里人都核过没冲到的，不再叫人「家里有属×的再看」
  const today = nowClock().day;
  // D-0022 第 32 点：孩子不写名字，写「孩子」
  const kidNames = new Set((jia.kids ?? []).map((k) => k.name || '孩子'));
  // 第八轮 D15-7（u5）：签约、开业这类店里的事不用家里人出面，分享里不提孩子（冲煞一句、相刑相破都不列）
  // 第九轮 DB（k8-R1）：替别人看婚嫁、订婚（选的新人不是「我家」那两位），不点名我家的人（婆婆等）
  const famOff = !!couple && !!ev && COUPLE_EVENTS.has(ev) && !leads.length;
  const kidOff = (n: string) => famOff || (!!ev && BIZ_EV.has(ev) && kidNames.has(n));
  // 第八轮 F37（D-0035 选 a，k18）：为孩子办的事，孩子不点名，大人也写身份（「孩子妈妈（属狗）」），不再一个不点名一个点名
  const [dadN, momN] = jia.single ? ['', ''] : jiaNames(jia);
  const kidRole = (n: string) => (share?.kid && jia.yet && (n === dadN || n === momN) ? '家里大人' /* 没选自己是哪一方：不猜（盲审五 w24m-2） */ : share?.kid && n && n === dadN ? '孩子爸爸' : share?.kid && n && n === momN ? '孩子妈妈' : n);
  // 第六轮 E-32：为孩子办时，冲到的另一个孩子写「家里另一个孩子」，免得和「为孩子（属马）办」读成同一个
  // 第六轮 B-14：开业、签约冲到店铺合伙人也写进分享
  // fix15 T2：婚嫁冲新娘（新郎）已算进等级、升降一句已说，冲煞一句不再把他们列进「只作提醒」，也不带名字
  const hit = j ? [...new Set([...chongFamily(jia, `?${chongZhi(j.ganzhi)}`, today).filter((h) => !leads.includes(h.name) && !kidOff(h.name)).map((h) => (h.name === '你' ? '我' : kidNames.has(h.name) ? (share?.kid ? '家里另一个孩子' : '孩子') : kidRole(h.name))), ...partnersHit(jia, palEv(ev, evL), shop, `?${chongZhi(j.ganzhi)}`).map((p) => partnerLabel(p.name))])] : [];
  // fix15 T20：正冲的几位（分享和页面同一句「正冲……古书说最要避开；不主事，留意即可」）
  const zhengHit = j ? chongFamily(jia, `?${chongZhi(j.ganzhi)}`, today, j.ganzhi).filter((h) => h.zheng && !leads.includes(h.name) && !kidOff(h.name)).map((h) => (h.name === '你' ? '我' : kidNames.has(h.name) ? (share?.kid ? '家里另一个孩子' : '孩子') : kidRole(h.name))).concat(/* 第七轮 N15：正冲合伙人，分享和页面同一句 */ partnersHit(jia, palEv(ev, evL), shop, `?${chongZhi(j.ganzhi)}`, j.ganzhi).filter((p) => p.zheng).map((p) => partnerLabel(p.name))) : [];
  const chong = { names: hit, zheng: zhengHit, known: familyGz(jia, today).length > 0, small: share?.small, parents: ev && KID_EVENTS.has(ev) ? (zhuFor(jia)?.who ?? []).map((n: string) => (n === '你' ? '我' : kidRole(n))) : [] };
  // fix15 T13（n4）：婚嫁没选新人生肖、只看黄历时，复制文字带这一天通用的宜忌，不只有日期
  // 和上方日签同步读取已看过的日期，避免回看时复制按钮再禁用 300ms。
  const day = useLeaf(date);
  const leafDay = day.data?.date === date ? day.data : null;
  // 第九轮 S5（x3-B2、x8-B1、x10-B1）：免费分享的宜忌和免费页面同一份——并进按我家合看的等级（常看同一份）
  const yiT = useYiTier(date, () => undefined, event);
  const evRaw = EVENT_LIST.find((e) => e.id === event)?.label ?? '';
  const leafMine = leafDay && { ...leafDay, tiers: { ...leafDay.tiers, ...Object.fromEntries(leafDay.yi.flatMap((l) => { const id = EVENT_LIST.find((e) => e.id !== event && e.label === l)?.id; const t = yiT(l)?.tier; return id && t ? [[id, t]] : []; })), ...(evRaw && yiT.all(evRaw)?.tier ? { [event]: yiT.all(evRaw)!.tier } : {}) } };
  const needsLeaf = !j && !leafDay;
  const previewMine = !!(zhu?.gz || zhu?.nv || zhu?.shan);
  const needsFamily = !j && previewMine && !yiT.matched;
  const bRows = j && ev && data?.duizhao ? bookRows(data.duizhao, j, ev, doLabel(ev)) : null;
  const famGz = famOff ? [] : familyGz(jia, today);
  const opts = () => ({ cert: !!cert, previewTier, previewMine, famGz, leaf: leafMine, needCouple: event === 'jiaqu' && !couple, ban: new Set([...coupleBan, ...xphBan]), date, eventLabel: event !== 'all' ? evL : undefined, judged: j, coupleLine, hours: cert ? undefined : data?.hours, win, placeLine: whoLine, owners: share?.owners ?? owners, jiaWord: share?.jiaWord, single: jia.single, note: (!fieldHelp(note) && note.trim()) || undefined /* 像求助的不印到带吉凶的图上 */, chong, fang, ev, shan: zhu?.shan, grave: share?.grave, couple, xph: share?.xph, taishen, fam: share?.fam, own, shop: !!shop, topSaid, who: share?.who, out: outSay || undefined, books: bRows ? bookShare(bRows) || undefined : undefined, asIs });
  // 已经定下的：图和文字写事名、已定、几点，不再问「行不行」（r07-N2）
  const set = ev ? comingDates('').find((x) => x.event === ev && x.date === date) : undefined;
  const saidL = set?.name ?? evL; // 定的是「周岁」，这里不写「宴客开席」
  // 定都定了的，发出去不写「不宜」（D-0044）：会员那天算出来是凶的，图、文字、链接照免费的写
  const shown = set && j && /凶/.test(tierOf(j)) ? undefined : j;
  const sent = goShare({ ...opts(), judged: shown, fixed: set?.name });
  // 链接卡片（server/sharePage.ts）收不到叫法，只带一个代号
  const goWord = sent ? (/面试|见工/.test(saidL) ? 'm' : ev === 'susong' ? (/仲裁/.test(saidL) ? 'z' : /调解/.test(saidL) ? 'j' : 't') : '') : ev === 'kaoshi' ? '0' : '';
  /** 几点好：定了的照「已定」那张卡，没定的只有接亲说；图、文字、链接同一处取。 */
  const hourAsk = (): Promise<string> => (relay ? Promise.resolve(relay.hour) : set ? import('../services/homePlan').then((m) => m.hourSay(set)).then(thereOnly) : ev === 'jiaqu' && !cert ? fetchHour(date, { e: ev, couple, zhu }) : Promise.resolve('')).catch(() => '');
  /** 婚嫁只选了生肖的，发出去也说一声（盲审五 w48m-2：填上生日，同一天次吉变上吉）。 */
  const rough = ev === 'jiaqu' && !set /* 定了的只在自己屏上提醒（盲审七 y58m-3） */ && !cert && couple?.bride && couple.groom && !(couple.brideGz && couple.groomGz) ? '还没按两人生日细算，填上再定' : '';
  /** 几点、上午接亲的、备选：图和文字、定没定都是这几句（N04-13）。取不到钟点就不写；会员的钟点在「好时辰」那行。moved：已经写了换到哪天，备选不再写一遍。 */
  const says = async (moved = false): Promise<string[]> => {
    if (asIs) return shareNote;
    const was = set && ev && sentOld(ev, date);
    if (set && ev) markSent(ev, date);
    return [...(was ? [`改期了：原来说${md(was)}，改到这天`] : []), ...(await says0(moved)).map((x) => (set ? x.replace('，介意的另挑一天', '') : x))];
  };
  const says0 = async (moved: boolean): Promise<string[]> => {
    const named = (at: string) => amLocal(cert ? undefined : ev ?? undefined, set?.name ?? evL, at), alt = moved ? '' : shareAlt;
    if (shown) return [named(dayShareLines({ ...opts(), judged: shown }).hours || (cert ? '' : onlyHours(shown, ev ?? undefined))), rough, ...shareNote, alt].filter(Boolean);
    const h = await hourAsk();
    const bad = !set && /凶/.test(previewTier ?? '') ? '不得不这天办的，' : ''; // 会员那份也这么写（share.ts p12-6）：凶的日子不直接教几点接亲
    const at = h.replace(/^钟点挑/, `${bad}${ev === 'jiaqu' ? '接亲挑' : '挑'}`).replace(/^你 (\S+?)走，.*/, '$1 走').replace(/^白天的好钟点都和新人.*退一步用\S时（(\S+ 点).*$/, (_, t: string) => nhSay(t)) /* 和页面那句一样（盲审五 w58f-11） */;
    // 只有这一个钟点能用的，和「只有 15–17 点能用」合成一句：「接亲只有申时（15–17 点，下午）能用」
    const [, zhi, span] = /挑(\S时（(?:\S+时间 )?(\d+–\d+ 点)，[^）]*）)(?:进新家门)?$/.exec(at) ?? [], only = `只有 ${span}能用`, one = shareNote.some((x) => x.includes(only)), am = named(at);
    // 「只有傍晚能用」和「上午接亲的照当地」分两句说，看着像前后不一（r12j-5）：并成一句
    const say = (x: string) => (one && am && x.includes(only) ? `书上挑的接亲钟点是${zhi}；${am}就行` : x.replace(only, `只有${zhi}能用`));
    return [...shareNote.filter((x) => !(set && at && !one && x.includes('点能用'))) /* 定了的几点去，只照「已定」那张卡说一遍 */.map(say), one ? '' : at, one ? '' : am, alt].filter(Boolean);
  };
  const shareImage = shown && ev && !asIs ? async () => {
    const [{ dayImageFile, shareImageContent }, qr] = await Promise.all([import('../domain/shareImage'), shareUrl()]);
    const c = shareImageContent({ ...opts(), eventLabel: set ? `${set.name}（已定）` : evL, own: own && !set, fixed: set?.name, judged: shown, notes: await says() });
    return dayImageFile({ ...c, clock: whoseClock(date, ev), ...(regOff ? { reg: true, lines: [regOff, ...c.lines] } : {}), qr });
  } : ev && (previewTier || asIs || shown !== j || sent) && (!URGENT_SANG.has(ev) || shown !== j) ? async () => {
    // 免费预告那一天也能做成图（只有等级和这天的农历，不带会员才有的理由、时辰），和会员那张同一个样子
    const [{ dayImageFile }, qr] = await Promise.all([import('../domain/shareImage'), shareUrl()]);
    const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(date))!, lf = leafDay ?? j!;
    const card = (what: string, tier: string, lines: string[], fixed?: string) => dayImageFile({ event: what, tier, lines: regOff && !set ? [regOff, ...lines.filter((x) => x !== regOff)] : lines, reg: !!regOff, fixed, date: day, week, lunar: `农历${lf.lunarLabel} · ${lf.ganzhi}日`, clock: whoseClock(date, ev), url: '', qr, sang: ZANG_EVENTS.has(ev) || ev === 'caishouyi', soft: tierWord(tier, ev) !== tier, noHour: lines.find((x) => x.endsWith('没有能用的时辰')) });
    if (sent) return card(set?.name ?? evL, set ? '已定' : sent.tier, [...(await says()).filter((x) => MOVED.test(x)), ...sent.lines]);
    if (set) return card(set.name, '已定', [...(regOff ? [regOff] : []), ...(await says())]);
    if (asIs) return card(evL, '照习俗', shareNote);
    // 婚期发给对象拍板：接亲几点、备选哪天一起写上（N04-8）；取不到钟点就不写
    const tail = shareTail({ date, tier: previewTier, couple, mine: previewMine, fam: famGz, out: outSay }), swap = /^换到/.test(tail.end);
    // 图头用人家选的名字（r38h：定的是染发，第一条却写「理发：很好」）；考试、面试这类定了的日子上面 sent 已经出了；出门盖「照常办」，同会员那张
    return card(cert ? evL : word || doLabel(ev), previewTier!, [...(await says(swap)), tail.why, swap ? tail.end : previewTier === '平' && !shareAlt && outSay /* 不宜的，换到哪天写在前头；平的，更好的那天和复制的文字一样带上 */, tail.by || '还没按家里人的生肖算，定之前先核对一遍', books && bookTally(bookRows(books.duizhao, books.judged, ev, doLabel(ev))) /* 第十一轮 r33-5：几部书怎么说，最好那天免费也有 */, !swap && tail.end].filter((x): x is string => !!x), (!own && !/吉/.test(previewTier!) && goAnyway(ev, '', word).split('，')[0]) || undefined);
  } : undefined;
  const shareWords = async () => shareText({ ...opts(), judged: shown, note: undefined, fixed: set?.name, notes: [...(regOff && set && !shown ? [regOff] : []), ...(await says(!!outSay && !set))], url: (await shareUrl()) || undefined });
  // 两处分享按钮同一套样式与提示（第三轮 E-07；第四轮 E-25、E-27）
  const shareBtns = (
    <>
      {j && ev && (
        <Say line={!notePlain} value={note} onValue={keepNote} note="这句不印在图上，也不发出去。平常的话，换个说法就能写。">{(box, help) => <><label className="alm-share-note">
          <span>{tidy('图上加一行字（选填）') /* 复审 g2-28：举例挪进输入框，标签不再拖一串 */}</span>
          {/* 第六轮 E-34：粘贴超长不再悄悄截掉——照收，超出时说清图上只印得下前 24 个字 */}
          <input {...box} placeholder={ev && URGENT_SANG.has(ev) ? '如：某府治丧' : ev && ZANG_EVENTS.has(ev) ? '' /* 第十轮 p19-N2、v10-N6 */ : noteEg(ev)} /* 复审 g2-28：「不填就不加」是废话，换成举例（第四轮 E-07 店名、电话照举） */ aria-label="图上加一行字（选填）" aria-invalid={note.length > NOTE_MAX} />
          {note && <small role={note.length > NOTE_MAX ? 'alert' : undefined} className={note.length > NOTE_MAX ? 'is-over' : undefined}>{tidy(note.length > NOTE_MAX ? `最多 ${NOTE_MAX} 个字，现在多了 ${note.length - NOTE_MAX} 个` : `还能写 ${NOTE_MAX - note.length} 个字`)}</small>}
        </label>{help}</>}</Say>
      )}
      {j && ev && <p className="alm-src">{tidy(`${date.slice(0, 4)}年${md(date)}「${evL}」${fixedDay(j.cautions) && !isGood(j) ? `：${folkGo(ev, fixedDay(j.cautions))}；${ev === 'gaizang' ? '要迁坟的' : '另外择日的'}算「${tierWord(levelText(j), ev)}」` /* 和图上那枚「照常办」、页头那句对得上（盲审三 t11m-8） */ : goAnyway(ev, '', saidL) && ev !== 'chuxing' && !isGood(j) ? '' : `：${tierWord(levelText(j), ev)}`}。`)}{workClock(date) && `${workClock(date)}。`}
        {/* 复审 g2-29：隐私说明缩成一句（原四行比按钮还显眼）；称呼、生肖会发出去这一点照说；第九轮 X11：加的那行字只印在图上，复制文字不带 */}
        {(coupleLine || whoLine || famGz.length > 0 || note.trim()) && tidy(`发出去的图文会带称呼、生肖${note.trim() ? '，图上还有你加的那行字' : ''}；不带生日和朝向。`, 6)}</p>}
      {/* D-0022 第 34 点（E-10）：分享图带二维码，扫了到这一天 */}
      {needsLeaf && <LeafNotice day={day} />}
      {!needsLeaf && needsFamily && <FamilyNotice tiers={yiT} />}
      <ShareButtons key={date + ':' + event} disabled={needsLeaf || needsFamily} image={shareImage} text={shareWords} link={j && ev ? shareUrl : undefined} />
    </>
  );
  // 复审 g1-45、g1-51：分享（复制文字等）单独一张卡，不再挂在讲「细节」「依据」的卡底下（免费时那张卡原来只有一个「复制文字」）
  const shareCard = (
    <>
      <section className="alm-share-card" aria-label="分享这一天">{shareBtns}</section>
    </>
  );
  // 第十轮 p37-1、p07-12：选好日子先给「加到日历」（带好时辰、链接，前一晚提醒）；链接不带生肖，点开按自己这台设备上的资料算
  // 标题、好时辰、凶日提醒都在 calDay（选日子「我只有这几天能办」、提醒页同一处）
  const cal = calDay({ ev: event, name: set?.name ?? (ev === 'kaoshi' && !word ? dayName(ev, evL) : evL === '上任入职' ? '入职' : evL), /* 定好的那天和上面那张卡同一个叫法，不一处「考试」一处「考试面试」 */ date, tier: j ? tierOf(j) : previewTier, zang: !!ev && ZANG_EVENTS.has(ev), set: !!j && !!fixedDay(j.cautions), hours: banquet || cert ? undefined : data?.hours, ban, win });
  // 分享按钮在长页最底下，上面这颗直接出图（D-0042 r02-8）；还出不了图的（丧事免费）带到下面去复制
  const shareGo = shareImage ? <ShareButtons key={'q' + date + event} quick="分享这天" disabled={needsLeaf || needsFamily} image={shareImage} text={shareWords} /> : <button type="button" className="dj-inline pick-share-go" onClick={() => document.querySelector('.alm-share-card')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })}>分享这天</button>;
  // 放日历的只留一颗：月历下面有位置就放那里，日签里不再放；已定的那天顶上那张卡里有（L01-T），App 的卡里没有，照留
  const noCal = unset || (pinned && !hasNativeBridge()), out = noAdd && /凶/.test((j ? tierOf(j) : previewTier) ?? '');
  const calAgain = ev && inCal(ev, date) ? { label: '再加到日历' /* 上面那张卡已经说放进去了；长了在两颗一排里折行（盲审七 y01f-18） */ } : {}; // 看不出加没加过，怕加成两条（盲审六 x58f-8）
  const calBtn = ev && date >= today && <>
    {!calSlot && <div className="alm-add-cal">{!out && !noCal && <AddToCalendar {...cal} {...calAgain} />}{shareGo}</div>}
    {calSlot && createPortal(<>{!noCal && <AddToCalendar {...cal} label="加到日历" {...calAgain} />}{shareGo}</>, calSlot)}
  </>;
  const sang = !!ev && isSang(eventLabel(ev)); // 和选日子页尾「开通会员」那行小字同一批事
  if (!member || error instanceof AlmanacLocked)
    return (
      <>
      {calBtn}
      {shutFold(shut, books && ev ? <FreeBooks books={books} ev={ev} noAsk={sang || noAsk} up={booksUp} /> :
      <PublicBasis checking={checking} entError={entError} what={evL || undefined} sang={sang} fixed={ev === 'kaoshi' || ev === 'shangren'}>{null /* 复审 g1-45、g1-51：分享另成一张卡（shareCard），不放在依据卡里 */}</PublicBasis>)}
      {shareCard}
      </>
    );
  const split = !!bRows && bRows.some((r) => r.says === 'yes') && bRows.some((r) => r.says === 'no');
  const dao = data?.rows.find((r) => r.k === '黄黑道');
  const general = data?.rows.find((r) => r.k === '建除');
  const warns = data?.rows.filter((r) => r.k === '百事忌') ?? [];
  const ygj = !!j?.zonghe?.why.some((w) => w.startsWith('杨公忌日，降一等'));
  // 伏断日（子虚、丑斗、寅室、卯女、辰箕、巳房、午角、未张、申鬼、酉觜、戌胃、亥壁）
  const xiu = data?.rows.find((r) => r.k === '二十八宿')?.v ?? '';
  const fuduan = j && xiu && '虚斗室女箕房角张鬼觜胃壁'['子丑寅卯辰巳午未申酉戌亥'.indexOf(j.ganzhi[1])] === xiu[0] && !j.reasons.some((r) => r.includes('伏断')) /* 1.38.0 第 13 条：伏断本是这件事所宜 */ ? `${j.ganzhi[1]}日逢${xiu[0]}宿` : '';
  const jieLing = j ? jieLingOf(j.cautions) : undefined;
  // 第六轮 C-02：时辰和「属X的家人」相刑害，写成人名（一个人写「你」或称呼）
  // 回归 C-18：过世的人的生年（wang）也写名，不叫「属猴的家人」
  const hourPpl: HourPeople = [...[zhu?.gz, zhu?.nv].filter((g): g is string => !!g).map((g): [string, string] => [owners[g[1]] ?? '家里人', g[1]]), ...(zhu?.wang ? [['过世的人', zhu.wang[1]] as [string, string]] : [])];
  // fix16 B3-15（k6）：上面撕页已写交节钟点（海外还注当地），这里「只有某几个时辰能用」的不再把钟点说一遍
  const lateCau = j && !roadFlat(j, ev) ? bjLocal((j.cautions.find((c) => LATE_RE.test(c)) ?? '').replace(/^(只有[^：]*?能用)：(前一天)?北京时间 ?\d+:\d{2} ?交(\S+?)，/, (x, h: string, _p, q: string) => (/北京时间/.test(h) ? x : `${h}：这天交${q}，`))
    // 第八轮 X2-3（w7）：不是交节日、白天一个能用的都没有的，只说白天没有、哪一段才有，钟点见下面时辰（原来页顶、这里、时辰区三处都列钟点）
    .replace(/^只有([^：]+)能用：这件事一般在 (.+?)办，这段时间里没有能用的时辰$/, (_x, ps: string, span: string) => ((zs) => `${span}没有${zs.length ? `好时辰，${zs.join('、')}才有（钟点见下面的时辰）` : '能用的时辰'}`)([...new Set(ps.split('、').map((s) => s.split(/[ （]/)[0]))].filter((z) => !(data?.hours ?? []).some((h) => `${h.zhi}时` === z && (noRec(h) || ban.has(h.zhi))) /* 下面标「不推荐」的，这里不说才有（盲审二 s24m-6） */))), date) : '';
  // 第十一轮 r20-6：只剩一两个时辰能用的，和等级写在同一行；下面那句只留交节是怎么回事，不把钟点说第二遍
  const only = j && ev && isGood(j) && !cert ? onlyBest(onlyNow(ev, j, onlyHours(j, ev)), j.best, j.date) /* 整段里最好的一段连着说，和页顶、卡、首句同一个（N09f-5） */ : '';
  const lateWhy = only ? lateCau.replace(/^只有(.*?北京时间.*?) ?以后能用：那时才交/, '这天$1 才交').replace(/；交节以后[^；]*能用的只有[^；]*$/, '').replace(/^只有.*$/, '') : lateCau;
  const go = !own /* 日子能自己挑的考试 */ && !!j && !!goAnyway(ev, '', saidL) && !isGood(j) && !jieLing; // D-0039：照常去、挑几点，上面撕页第一句已说；这里只给还能挑日子的人看
  // 第五轮 A-14、A-49：靠「我家」升了一等的，第一行就说，免得「有两部书不太赞成」推不出次吉
  const trace = j?.zonghe ? tierTrace(j, { single: jia.single, owners, jiaWord }) : null;
  const steps = trace?.steps ?? [];
  const upped = steps.some((x) => /，升一等成/.test(x));
  // 第六轮 A-08：降了几等照逐条数（u3：列了两条降一等，页头却说「一处不合」）
  const downs = steps.filter((x) => /，降一等成/.test(x)).length;
  // 第六轮回归 A-08：往亡、归忌那一等由下一句（wgFirst）说，这里不再数进去
  // 第七轮（x10 Bug 4）：归忌那一步写成「逢忌回家的日子（归忌日……）」，也要认出来，不然「又有一处不利降了一等」和后面「已降一等」说两遍
  const downs2 = downs - (j && wgFirst(j) ? steps.filter((x) => /^逢/.test(x) && /往亡|归忌/.test(x) && /，降一等成/.test(x)).length : 0);
  // fix15 T23（w7）：说实际是什么升的（「冠宇出生年的「禄」日」），不笼统说「很合」——同一块下面还有「相破」，读着打架
  const upWhat = j?.zonghe?.xz?.good.length ? plainXz(j.zonghe.xz.good[0], jia.single, j.zonghe.xz.cls === '葬事' /* 葬事说坟，不说房子（盲审五 w09m-5） */, owners).replace(/^这天(是|有)?/, '').replace(/（[^）]*）/g, '').replace(/，(古书说吉|最好|好|很合)$/, '') : '';
  const upBy = upWhat ? `${upWhat}，` : `和${jiaWord ?? '我家'}很合，`;
  // 2026-12-18 第八遍细读：「又有一处不利」写明是哪一处，不说「两相抵消」这类算账的话
  const downWhat = downs2 === 1 ? (steps.find((x) => /，降一等成/.test(x) && !(/^逢/.test(x) && /往亡|归忌/.test(x))) ?? '').replace(/^和[^：]{1,12}的配合：/, '').replace(/，降一等成「[^」]+」$/, '').replace(/^这天/, '').replace(/^这个月（节气月\S+?月）/, '这个月').replace(/（按[^（）]*行嫁月表[^（）]*）/, '') /* 第九轮二遍回归 N-C：放进括号里说时不再套「（节气月×月）」 */ : '';
  // 第九轮 D5（z7-B2，修3 改）：降的那一等在不看家里时就已算进（不看家里是「平」、结果「次吉」），不说「好坏相抵」；真回到原来那一等才说相抵（同 share.ts）
  const v0 = trace?.exact && j?.zonghe?.xz ? tierTrace({ ...j, zonghe: { ...j.zonghe, xz: undefined } }).final : '';
  const evened = !v0 || v0 === trace?.final;
  const upNote = upped ? `${downs2 && downWhat ? upBy.replace(/，$/, '') : upBy}${downs2 ? (downWhat ? `是好处；${/^这个月/.test(downWhat) ? '' : '这天'}${downWhat}，是老讲究${evened ? '，好坏相抵' : ''}` /* 第十轮回归 p24：原「本来更好，但……还是更好一些」读不懂 */ : `是好处；另有${downs2 > 1 ? '几' : '一'}处不利，都算进等级了`) : '所以更好'}` : undefined;
  // 第六轮 A-08（k4）：不宜的日子不止一条原因（往亡又冲家里人）时，第一行把升降都说出来，推得出最后的等级
  const whyAll = steps.length > 1 && steps.every((x) => /(升|降)一等成「|最多只算「/.test(x)) ? steps.map((x) => x.replace(/，所以最多只算「(.+?)」$/, '，最多只算「$1」')).join('；') : '';
  // 结论那一句（下面「为什么」和它说的一样时就不再折叠一遍）
  // 第十轮 p07-1、p02-4、p12-5：几部书说可以、却是凶或平的，第一句直接说压低它的那一条
  const lead = j && ev ? leadReason(j, { single: jia.single, owners, jiaWord, grave: ZANG_EVENTS.has(ev), cert }) : '';
  // 第十轮回归 p12-7：这件事不推荐的时辰一份名单，格子和「每个时辰为什么」同用（含冲、刑、破、害新人的）
  const hourBack = j && isGood(j) && xphBan.size ? xphFallback(data?.hours ?? [], ban, win ?? hourWindow(), new Set([...bannedHours(j.cautions), ...coupleBan]))?.h.zhi : undefined;
  const hourOff = new Set((data?.hours ?? []).filter((h) => !/凶/.test(h.verdict) && (noRec(h) || ban.has(h.zhi))).map((h) => h.zhi));
  const offSay = jieLing ? '另外择日的请避开这天' : ev === 'rulian' ? '等不得的照办，挑好时辰就行' /* 遗体等不得，不叫人改天（盲审四 v09m-5） */ : '这天请避开';
  const sumText0 = lead && ev === 'rulian' && !isGood(j!) ? bk(`${lead}。${offSay}。`) : lead ? bk(`${isGood(j!) ? '可考虑' : ZANG_EVENTS.has(ev!) ? offSay : '不宜办'}：${lead}。`) : j && ev ? `${j.zonghe ? oneBook(j.zonghe, ZANG_EVENTS.has(ev) && !isGood(j) ? `${bk(plainBooks(j.zonghe, levelText(j), offSlot(j)))}，${offSay}` : bk(plainLead(j.zonghe, tierWord(levelText(j), ev) !== levelText(j) ? '凶' /* 小事不说「很不宜办」（r02-5） */ : levelText(j), { off: offSlot(j), why: whyAll || downWhy(j.zonghe, { single: jia.single, owners, ji: j.ji }), bad: isGood(j) ? (plain?.bad ?? []).filter((r) => !r.startsWith('排序参考') && !/^这天是黑道日/.test(r)).length : 0 /* fix16 B3-03（k22）：只数下面「✕ 不利」里真列出来的（排序参考、不碍事的黑道日在「留意」里） */, up: upNote, pros: isGood(j) ? 0 : (plain?.good.length ?? 0) + (j.zonghe.xz?.good.length ?? 0), first: wgFirst(j) })), cert ? undefined : j) /* 第八轮 X5-3（z5） */ : verdictOf(j)}。` : '';
  const sumText = ((t) => (cert && t ? (noInlaw(t) || verdictOf(j!)).replace(/^很?不宜办/, '按办婚礼看不好' /* 登记照常去，不说「不宜办」（盲审三 t04f-6） */).replace(/[^。]$/, '$&。') : t))(softMonth(sumText0)); // 领证不说公婆（r14-B），收在下面「按办婚礼算的讲究」里
  // 领证的不提大利月（r14h-1）：只说按办婚礼的老讲究低了一等
  const whyTier = j ? softMonth(tierWhy(j, { single: jia.single, owners, jiaWord })).replace(cert ? /这个月不是新娘的大利月(，降一等成「[^」]+」)?/ : /$^/, '办婚礼才讲究的一条也算进来了$1；领证不用管' /* 盲审六 x34m-5 */) : '';
  // 《剋择讲义》按新人出生年、生肖说的那几条：头一眼不列，收在「每部书怎么说」它那一格（r14h-1、r12h-3）
  const kzCau = j && ev && COUPLE_EVENTS.has(ev) ? detailCautions(j, ev).map((c) => say(c.text)).filter((t) => kzOnly(t) || /时辰不要选\S时，否则/.test(t)) : [];
  const kzMore = cert ? '' : [hourBanSay(kzCau), ...kzCau.filter((t) => !/时辰不要选/.test(t)).map((t) => t.replace(/^按《剋择讲义》看(\S+?)：/, '看$1，').replace(/：《剋择讲义》说/, '，它说'))].filter(Boolean).join('；');
  return (
    <>
    {calBtn}
    {shutFold(shut, <section className={`alm-basis ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      {/* 第九轮 X11（ios17-15）：婚嫁没选生肖那句挪到撕页第一句（common.tsx），会员、免费同一处 */}
      {j && ev && (
        <div className={`alm-verdict ${tierOf(j) === '平' || (ZANG_EVENTS.has(ev) && isGood(j)) ? 'is-flat' /* 第十轮 p16-11、p27-6、z9-N2：「平」和丧事用灰底，不用绿 */ : isGood(j) ? 'is-yi' : jieLing || go ? '' : 'is-ji'}`}>{/* fix14 K12 补：节令、做七当天不用红底凶色 */}
          {/* 第六轮 F-39：清明、冬至按节令上坟的，第一句先说照习俗当天办，等级放后面 */}
          {/* fix14 K12（x9）：节令、做七「照常办」一句放在上面撕页的第一句，这里不再说第二遍 */}
          <p className="alm-verdict-head" role="heading" aria-level={3}>
            {go ? elseSay(levelText(j), ev, goName) || tidy(ev === 'qiuyi' ? '下面是几部书的说法，急病不看日子' : '下面是几部书的说法，老习俗照走') /* D-0042：看病不出「凶」字 */ : <>{jieLing ? '另外择日办' : '这一天对'}「{cert ? '' /* 拆开了繁体版换不成「登記結婚」（盲审三 t16m-14） */ : saidL.slice(0, -1)}<span className="alm-nw">{/* 等级不单独掉到下一行；事项名只连最后一个字，超大字号下长事项名（如斩草破土）照样能折行 */}{cert ? saidL : saidL.slice(-1)}」{jieLing ? '的' : ''}：{tierWord(levelText(j), ev)}</span></>}
            {only && <span className="sr">，{only}</span> /* 上面撕页那句刚说过，这里只留给读屏 */}
            {isGood(j) && minnanJi(j.cautions) && <><span className="sr">，</span><small className="alm-minnan">闽台通书另有忌</small></> /* 第八轮 X8-4 */}
          </p>
          {/* 第一行说人话，几部书、哪几部、为什么是这一等收进第二层（第三轮 F-18，y1、u2） */}
          {/* 第四轮 A-08、A-17：好日子下面还列着不利的，说一声；降等的写出头一条原因。F-50：丧葬不说「很不宜办」，说「请避开」 */}
          {/* 第五轮 F-02：清明、冬至、初一十五按节令办的，放在结论第一行，不折叠 */}
          {/* 第五轮 F-01、O-01：交节以后才能用、或没有能用的时辰，紧跟结论说 */}
          {/* 第七轮 J13：凶日不说「只有 X 以后能用」（紧接着又判凶），说成交节前的不算、交节后也只是相对好一点 */}
          {/* 第十轮 p14-1、p14-9：家有孕妇的，等级下面第一句就说胎神和改哪天 */}
          {cert && <p className="alm-why-note">{tidy('领证是登记手续，下面是参考婚嫁的说法；定好的日子照常去办。')}</p>}
          {(ev === 'jiaqu' || ev === 'dinghun') && !cert && isGood(j) && ((t) => t && <p className="alm-why-note">{tidy(`这天${t}。`)}</p>)(ownDaySay(j.ganzhi, couple, owners ?? {}, ev === 'dinghun'))}
          {lateWhy && !cert && <p className={only ? 'alm-why-note' : 'alm-state is-error'}>{tidy(lateSay(lateWhy, levelText(j!)) /* 2026-12-17：凶日下面结论第一句就是「不宜办」，这里不再说「只有 X 以后能用」；第八轮 S3② 分享同一句 */)}</p>}
          {/* 第七轮 C1（x18、x16）：海外按当地钟点的等级和北京不同的，结论下面直说，就近给「改按北京时间」 */}
          {date >= nowClock().day /* 过了那天，在哪儿办都办完了（32h-6） */ && <TzDiffNote text={tzDiffSay(tierOf(j), j.tzDiff)} />}
          {/* 1.30.0（D-0026 第 6 条）：做寿材逢上马杀日（手机上按生日算），标不能用 */}
          {shangma && <p className="alm-why-note">{tidy(shangma)}</p>}
          {/* 第五轮 F-05：考试、看病日子定了的，不劝人另挑 */}
          {/* 第七轮 J14：夫妻家没选「为谁办」（通用结论），这天冲到夫妻一位的 */}
          {whoNote && <p className="alm-why-note">{tidy(whoNote)}</p>}
          {/* fix16 D-24：春节假期里的丧事（除夕、大年初一另有民间习俗一句），只提醒，不改等级 */}
          {ZANG_EVENTS.has(ev) && /^正月初[二三四五六七]$/.test(j.lunarLabel) && <p className="alm-why-note">{tidy(["这天是", j.lunarLabel, nianOff() ? `，还在春节假期：不少人家过年期间${LIVING_EV.has(ev) ? '不动这类事，师傅' : '避开办丧事，殡葬、工人'}也多半放假，请和家里人、师傅商量（只作提醒，不影响等级）。` : `，还在过年：不少人家这几天${LIVING_EV.has(ev) ? '不动这类事' : '避开办丧事'}，请和家里人商量（只作提醒，不影响等级）。`])}</p>}
          {/* D-0024 第 17 点：纳采、嫁娶逢三娘煞只提醒一句（民间俗忌，不改等级、先后） */}
          {sanniangSay(j.lunarLabel, ev) && <p className="alm-why-note alm-sanniang">{tidy(sanniangSay(j.lunarLabel, ev))}</p>}
          {/* 第七轮 J2：凶、大凶日（含正冲本人）不说「日子定了就照常去」；时段里没有能用时辰的不叫人「挑下面的好时辰」 */}
          {/* 第十轮复测 p07-1：归忌书上管的是远行回家、搬家（《协纪》卷六、卷十），出差的人说清 */}{ev === 'chuxing' && /^逢归忌日（/.test(wgFirst(j!) ?? '') && !/往亡/.test(wgFirst(j!) ?? '') && !/回|返/.test(word ?? '') /* 就是要回家的，不说「照常走」（盲审六 x18m-1） */ && <p className="alm-why-note">{tidy('这天逢归忌，说的是远行回家。只是出差、出门办事，不是回家的，关系不大，照常走，挑几点出门就好。')}</p>}
          {ev === 'qiyue' && !isGood(j) && (noHourDay(j!) || !/凶/.test(levelText(j!))) /* 凶日那句，日签头一句刚说过 */ && <p className="alm-why-note">{tidy(noHourDay(j!) ? '这天不算好日子，白天也没有能用的时辰，能改就改一天。' : '这天不算好日子；这天签的，挑下面的好时辰。')}</p>}{/* 考试、看病、出行：照常去、挑几点，撕页第一句已说（D-0039） */}
          {/* 第五轮 F-43：面试按「考试面试」看 */}
          {ev === 'shangren' && <p className="alm-why-note">{tidy(["去面试的，按", <a className="dj-inline" href={`#/pick?e=kaoshi&m=${date.slice(0, 7)}&d=${date}`}>「考试面试」</a>, "看这一天；", tidy('这里看的是上任、入职报到。')])}</p>}
            {/* 第八轮 X4-8（z1）：上面撕页「——说可以和说不宜的书一样多……」已说的原因，这里不再说一遍 */}
            {!(ev === 'qiuyi' && !isGood(j)) /* 看病不出「凶」字，几部书怎么说在下面（D-0042 r10-4） */ && ((t) => t && <p className="alm-verdict-sum">{tidy(`${jieLing && !t.includes('另外择日') ? ev === 'kaiye' ? '新店头一次开张：' : '另外择日办的：' /* 照习俗办的日子，这句是给另外择日的人看的 */ : ''}${t}`)}</p>)(!isGood(j) && j.zonghe && /^不宜办，/.test(sumText) && ((w) => !!w && seenNorm([w])(sumText.replace(/^不宜办，|。$/g, '')))(downWhy(j.zonghe, { single: jia.single, owners, ji: j.ji })) ? '' /* 等级那行刚说过不宜 */ : go ? sumText.replace(/^(很)?不宜办[：，]/, '这天的不利：') : sumText.replace(/^(可考虑[：，]|可以办(，很好)?[：，])/, '') /* 上面日签刚说过「次吉，可以办」「平，可考虑」，这里只写理由 */)}
            {banquet && j && tierOf(j) === '平' && weekday(date) % 6 === 0 && <p className="alm-why-note">{tidy('亲友只有周末能来的，照办不妨。')}</p> /* 第十轮复测 p40-6 */}
            {/* D-0038 第五节：书上说法不一的，几部说宜、几部说忌、忌的那部说了什么，照实写（和免费预告同一句） */}
            {split && !(booksUp && ev !== 'qiuyi') /* 几部宜几部忌上面那张卡说了，是哪几部、为什么在下面「不利」里 */ && <p className="alm-why-note pick-books-say">{tidy(`${booksUp ? '' /* 看病的照留合起来那句 */ : `${bookTally(bRows!)}。`}${(ygj ? bookNos(bRows!).replace(/杨公忌（[^（）]*）/g, '杨公忌') /* 是什么在下面「不利」里写 */ : bookNos(bRows!))}。${isGood(j) ? `合起来${tierOf(j) === '平' ? '可以考虑' : '可以办'}${ev === 'qiuyi' ? '；急病不看日子' : ''}。` : ''}` /* r40-7、r10-2：写了说忌的，接一句合起来怎样 */)}</p>}
            {/* 第十轮 p11-2：填了出生年的，说清这天比只按生肖多看了哪一条 */}
            {ev === 'jiaqu' && (couple?.groomGz || couple?.brideGz) && <p className="alm-why-note">{tidy(((xs) => (xs.length ? `按${couple.groomGz && couple.brideGz ? '两人' : couple.groomGz ? '新郎' : '新娘'}出生年算，这天比只按生肖多看到：${xs.join('；')}。等级以这里的为准。` : `已按${couple.groomGz && couple.brideGz ? '两人' : couple.groomGz ? '新郎' : '新娘'}出生年算，等级和只按生肖看的一样。` /* 下面还列着要避的时辰，不说「没有别的讲究」（盲审六 x03m-4） */))([...(j.zonghe?.xz?.good ?? []), ...(j.zonghe?.xz?.minor ?? [])].filter((x) => !/冲|刑|害|三合|六合/.test(x) /* 只看生肖就知道的，不算「多看到」（盲审二 s16m-8） */).map((x) => plainXz(x, jia.single, false, { [couple.groom ?? '']: '新郎', [couple.bride ?? '']: '新娘', ...owners }).replace(/^这天(是|有)?/, ''))))}</p>}
            {/* D-0035 F04：规则更新后这天的等级变了（服务器 change.say，不出版本号） */}
            {/* 第九轮 X2（z2、z9、v10 等）：新用户当噪音、办丧事的看了慌——收进折叠，结论下面不再直接说 */}
            {knew && j.change?.say && <details className="alm-why-all"><summary><Shut t="这天和以前不一样？" /></summary><p className="alm-why-note">{tidy(`${j.change.say}。`)}</p></details>}
          {/* D-0021 第 23 点（F-44）：只知道一方生肖，结论下面就写明只按一方算 */}
          {couple && (ev === 'jiaqu' || ev === 'dinghun') && !(couple.bride && couple.groom) && <p className="alm-why-note">{tidy([j.cautions.find((c) => c.startsWith('只按新')) ?? `只按${couple.groom ? '男方' : '女方'}一方算：不知道${couple.groom ? '女方' : '男方'}的生肖，冲、刑${couple.groom ? '女方' : '男方'}生肖的日子没有查；知道了请再核一次`, "。"])}</p>}
          {/* 等级怎么来的：几部书、降了几等（第三轮 A-05、B-04） */}
          {j.zonghe && plain && !(ev === 'qiuyi' && !isGood(j)) && !((w) => { const cs = say(w.replace(/^为什么是「.+?」：|。$/g, '')).split('；').slice(1) /* 屏上写什么就照什么比：点开只剩「不在名单里」那句、下面又列着的，不再折一层（盲审七 y34f-11） */; const sd = seenNorm([sumText]); return cs.every(sd); })(whyTier) /* 2026-12-17：「为什么」除了几部书那句都在结论里说过了，就不再折一遍（几部书怎么说在「各书怎么说」里） */ && (
            <details className="alm-why-all alm-tierwhy">
              <summary>{tidy(tierWord(levelText(j), ev) !== levelText(j) ? '为什么不宜' : ["为什么是「", levelText(j), "」"]) /* 复审 g2-43：「几部书怎么说」下面「每部书怎么说」那一处才是逐部列，这里只讲为什么是这一等，两个入口不再同名 */}</summary>
              {/* 2026-12-17：标题已问「为什么是X」，下面不再挂「为什么是「X」：」；「为什么」开头就是几部书那句的，那句不再单说一遍 */}
              {((w) => <>
                {!w.startsWith(plain.summary) && <p className="alm-why-note">{tidy(`${bk(plain.summary)}。`)}</p>}
                {w && w !== plain.summary && <p className="alm-why-note">{tidy(`${bk(w)}。`)}</p>}
              </>)(whyTier.replace(/^为什么是「.+?」：|。$/g, ''))}
            </details>
          )}
          {j.zonghe?.xz && <XzBlock xz={j.zonghe.xz} owners={owners} zhu={zhu} j={j} jiaWord={jiaWord} ev={ev} shop={shop} xph={xph ? xph(j) : []} foreign={!!couple && COUPLE_EVENTS.has(ev) && !leads.length} />}
          {/* 第六轮 A-12：列表标了相刑、相破、相害的，详情也写（只提醒）；有配合栏的在配合栏末尾写（XzBlock） */}
          {!j.zonghe?.xz && xph && xph(j).length > 0 && <p className="alm-why-note">{tidy(`· ${xphLine(xph(j))}` /* 第八轮 X4-6（x3）：不再「· 留意：」开头 */)}</p>}
          {(() => {
            // 《玉匣记》说不宜时，它的「名单里」不再当有利理由，和不宜的原因写在一起（第三轮 A-07：同一部书两边都有）
            // 1.25.0（F-38）：婚嫁《玉匣记》只因冲害新人、妨夫主月说不宜的，已按新人各算一次，这一票不再算说不宜
            const yxjNo = j.level === '忌' && !j.zonghe?.yes.includes('玉匣记');
            const bigDe = (plain?.good ?? []).filter((g) => g.startsWith('这天逢')).join('');
            // 第六轮 F-58：农历十五已有「两说」一句，「✓ 农历十五剃头：大吉」不再另列
            const yxjPros = yxjNo ? [] : j.reasons.filter((r) => !(j.cautions.some((c) => c.startsWith('农历十五两说')) && /农历十五/.test(plainYxj(r)))).filter((r) => !isDaliyue(r)).map(plainYxj).map((r) => upOff(r, ev)) /* 第四轮 F-80、fix16 B1-10：不对题的事（婴儿、婚嫁、出行、丧葬……）不说升官发财 */.filter((r) => { const mm = /^这天有([^，；（]+)/.exec(r); return !(mm && mm[1].split('、').every((x) => bigDe.includes(x))); }); // 第三轮 F-19：天德说两遍
            // 第四轮 A-01：书名对上；「不在名单里」不再接「本在它的名单里」；在名单里而犯了忌的，紧接着写犯的那一条
            const inList = j.reasons.some((r) => /日在《.+》之列/.test(r));
            // 第五轮 A-41：初五、三十那一条已在《玉匣记》不宜里说过，「专讲胎头」不再说第二遍
            const taiJi = j.ji.some((r) => /^(初五|三十)日剃胎头/.test(r));
            const noDown = noDownFix(j);
            const hunDup = (r: string) => (/冲(女方|男方)本命/.test(r) && (j.zonghe?.why ?? []).some((w) => /冲新(郎|娘)/.test(w))) || (/月妨(父母|翁姑|夫主|本身)/.test(r) && (j.zonghe?.why ?? []).some((w) => /不利，降一等$/.test(w)));
            // 第六轮回归 A-03：月忌（卷十所宜）、杨公忌（小事）不算忌的，不进「✕ 不利」（只在下面提醒）
            const softJi = (r: string) => (r === '月忌日' || r === '杨公忌日') && !!j.zonghe?.why.some((w) => w.startsWith(`${r}：`));
            const yxjCons = yxjNo ? j.ji.filter((r) => !(r === '杨公忌日' && ygj) && !softJi(r) && !hunDup(r)).map((r, i) => ({ mark: '✕', text: borrow(i === 0 && r.includes('不在《') ? `${plainYxj(r)}，按不宜算` : i === 0 ? `${sb}说不宜：${plainYxj(r)}${inList && !r.includes('不在《') ? `。这天本在${sb}的名单里，碰上这一条就不算了` : ''}` : plainYxj(r)) })) : [];
              // 第六轮根因④：和分享文字、分享图同一份（share.ts detailCautions）；F-53：往亡、归忌降等已写在结论第一句的，这里不再列
              const famNamed = ZANG_EVENTS.has(ev) && chongFamily(jia, `?${chongZhi(j.ganzhi)}`, nowClock().day, j.ganzhi).length > 0;
              const zhuji = !zhu?.wang && !!j.zonghe?.xz?.notes.some((n) => /^只提醒：日支\S冲\S+本命/.test(n)) && j.zonghe?.xz?.cls === '葬事';
              const cautions = detailCautions(j, ev, zhu?.shan, zhu?.who?.[0] === '过世的人').filter((c) => !(chongSaid && /^日冲属.：/.test(c.raw)) && !(zhuji && /^日冲属.：过世的人/.test(c.raw)) /* 第八轮 X4-5、R10-2：一页只说一次 */ && !(/^今年（(.)年）太岁冲(新郎|新娘)的生肖（属(.)/.test(c.raw) && (j.zonghe?.xz?.notes ?? []).some((n) => n.startsWith('太岁') && n.includes(`冲本命${'子丑寅卯辰巳午未申酉戌亥'['鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(/属(.)/.exec(c.raw)![1])]}`))) /* 第九轮回归（k14-RT3）：「我家」那一栏已说太岁冲这一位，留意里不再说第二遍 */ && !hunSaid(c.raw, j.zonghe?.why ?? [])) /* 第三次回归 t2 附带：妨翁姑／父母、刑新人已在 ✕、为什么里说了降等 */.filter((c) => !(wgFirst(j) && /^(往亡|气往亡|归忌)日：/.test(c.raw) && !/《剋择讲义》列为嫁娶忌/.test(c.raw))).filter((c) => !topSaid?.has(c.raw)).map((c) => bjLocal(c.text, date))
                .map((t) => (ev !== 'anzang' && ev !== 'chuling' ? t.replace('下葬、除灵当天一般都要祭拜', `${eventLabel(ev).replace(/（.*$/, '')}当天一般也要祭拜`) : t)) /* 第八轮 R11-7（z9） */
                .map((t) => (famNamed ? t.replace(/^(这天冲属.的人：过世的人属.的，[^；]*)；属.的子女当天留意即可$/, '$1') : t)) /* 第八轮 R10-2（n1）：上面已点名冲到家里谁 */
                .map((t) => (!famNamed && !zhuji && !zhu?.wang ? deadKnownSay(t) : t)); /* 第九轮回归（n3-RT3）：没填过世的人，不出「过世的人属猴的，安葬差一些」这种假设句 */ // O-02：「X 时交节」换成当地钟点
            // 「时辰不要选 X 时」合成一句（第三轮 F-35）；第六轮回归 C-04：同一个时辰只写一次，名目合在括号里
            const hourBan = cautions.map((c) => /时辰不要选(\S)时，否则(?:凑成|犯)「(.+?)」/.exec(c)).filter((x): x is RegExpExecArray => !!x);
            // D-0029：只提醒、不改等级的收进「还有 N 条旧俗讲究 ›」（和 D-0027 第 6 条婚嫁旧俗是同一个折叠）；送亲避属相整年一样，在婚嫁页顶上说一次
            const restCau = cautions.filter((c) => !/时辰不要选\S时，否则/.test(c) && !yearWide(c));
            const tipCau = restCau.filter((c) => isOldTip(c) && !(cert && /公公|婆婆|公婆|翁姑/.test(c)) /* 领证不说公婆（D-0035 F01） */); // 第八轮 S6、S3⑤：和分享「另有 N 条旧俗讲究」同一认法（闽台通书的说法也收进来）
            // 看的是明年的日子，「今年未年」照字面看就错了（盲审二 s28m-12）
            const ly = Number(date.slice(0, 4)) - (date.slice(5) < '02-04' ? 1 : 0), thatYear = (t: string) => yearSay(t, date, gzOfYear(ly)).replace(/(\d{4}年)([子丑寅卯辰巳午未申酉戌亥]年)/, '$1是$2');
            const cauLines: WhyLine[] = [
              ...(hourBan.length ? [{ mark: '·', text: `留意：${hourBanSay(cautions, '新娘', true)}`, note: true }] : []), // 老书怎么说（夫妻失和这类）在「每部书怎么说」里
              ...restCau.filter((c) => !isOldTip(c) && !kzOnly(c)).map((r) => ({ mark: '·', text: `留意：${thatYear(r)}`, note: true })),
            ];
            const bare1 = (t: string) => t.replace(/，已?降一等$/, '');
            const why = splitWhy(
              [...yxjPros, ...(plain?.good ?? [])].filter((r) => !(/三合|本命合/.test(r) && (j.zonghe?.xz?.good ?? []).some((g) => /三合/.test(g)) && /本命合/.test(r))) /* 第八轮 X4-7（z5）：《宗镜》「婚娶宜取本命合」和新人生肖三合说的是一回事 */,
              // 第四轮 F-79：剃胎头初五、三十，《玉匣记》那一条已说过，「专讲胎头」不再说一遍
              // 第五轮 F-08：不改等级的轻凶神不进「✕ 不利」，标「·」排在后面
              // 第二次回归新发现：剃胎头初五、三十《玉匣记》这一票仍说可以时，「专讲胎头」那一条要在「✕ 不利」里说出来（写明初五还是三十）；F 新 2：没降下去的不说「降一等」
              [...(wgFirst(j) ? [{ mark: '✕', text: `${wgFirst(j)!.split('；')[0].replace(/，已?降一等$/, '').replace(/（[^）]*$/, '$&）') /* 括号里带分号的，切开后补上右括号（盲审五 w03m-9） */}，${j.zonghe!.no.length && !/凶/.test(j.zonghe!.base ?? '') ? '再降一等' : '降一等'}` }] : []) /* 第十轮复测 p07-1：真正压低它的那一条也列出来 */, ...yxjCons, ...(bRows ?? []).filter((r) => r.says === 'no' && r.name !== sb && !(/^这天对[^，。]+不太顺（按出生年/.test(r.what) && (plain?.bad ?? []).some((x) => /命[正偏]冲|出生年的「/.test(x))) /* 下面那条写的是同一件（盲审六 x03m-9） */ && !yxjCons.concat(plain?.bad.map((text) => ({ mark: '✕', text })) ?? []).some((w) => w.text.includes(r.name))).map((r) => ({ mark: '✕', text: `${r.name}${r.what.startsWith('和') ? '说这天' : ''}${r.what || '说不宜'}` })), ...(ev === 'qiuyi' ? [] : bookOffs(bRows ?? [])).map((text) => ({ mark: '✕', text })), ...(plain?.bad ?? []).filter((r) => !suDup(r, j) && !(wgFirst(j) && /^(?:逢)?(?:往亡|气往亡|归忌|忌回家的日子)/.test(r)) /* 第八轮第二轮 share#6（T3.5）：往亡、归忌结论第一句已说 */ && !(isGood(j) && /^这天是黑道日/.test(r)) /* 2026-12-18：日期下面已说「黑道日，对这件事不碍事」 */ && !(yxjNo && taiJi && r.startsWith('《玉匣记》专讲胎头')) && !r.startsWith('排序参考')).sort((a, b) => Number(!a.startsWith('《玉匣记》专讲胎头')) - Number(!b.startsWith('《玉匣记》专讲胎头'))).map((r): WhyLine => (isGood(j) && /^这天是黑道日/.test(r) ? { mark: '·', text: `按通用说法是黑道日（对${eventLabel(ev)}不碍事）`, note: true } : { mark: '✕', text: r.startsWith('《玉匣记》专讲胎头') ? titaiJi(j.ji) || r : noDown(r).replace(/^(这天逢杨公忌（[^）]*）)，按老规矩(差一些|降一等)$/, '$1；老说法忌出远门、搬家、嫁娶这类大事，所以$2') /* 第八轮 X4-11（k19） */ })), ...cauLines, ...(plain?.bad ?? []).filter((r) => r.startsWith('排序参考')).map((r) => ({ mark: '·', text: r, note: true }))],
              isGood(j),
              2,
              ev === 'titai' ? undefined : seenNorm([sumText]), // 2026-12-17：结论那句已原样说过的「✕ 不利」不再列一遍（剃胎头初五、三十照 F 新 2 两处都说）
              (ls) => suOnce(ls, tipCau).map((w) => ({ ...w, text: softMonth(w.text) })).filter((w, i, a) => a.findIndex((x) => bare1(x.text) === bare1(w.text)) === i && !(cert && w.text.startsWith(MONTH_OFF))), // 是哪一方在「每部书怎么说」里（r14h-1）； 第八轮 X4-4：「还有 N 条旧俗讲究」折叠里已单列的宿也算说过
            );
            const tail = ''; // 2026-12-17：「《玉匣记》对这件事没有别的忌讳」是空话，不说
            // 设计复审 g2：只给 ✓ ✕ 上色，正文用正文色（整段红字太刺眼）；组标题不再重复 ✓ ✕ 记号（读屏、复制照旧）
            const inlaw = (w: WhyLine) => !!cert && !!w.text && !noInlaw(w.text);
            const line = (w: WhyLine, i: number) => <p key={i} className={w.note ? `alm-why-note${w.mark === '·' ? ' has-mk' : ''}` : w.mark === '✕' ? 'is-bad' : 'is-good'}>{w.mark && !w.note ? <><i className="alm-why-mk">{w.mark}</i>{" "}{tidy(say(w.text))}</> : tidy([w.mark, " ", tidy(say(w.text))])}</p>;
            const head = (h: string) => { const m = /^([✓✕·]) (.*)$/.exec(h); return m ? <><i className="alm-why-sym">{m[1]}</i>{" "}{tidy(m[2])}</> : tidy(h); };
            return (
              <>
                {why.shown.map((g) => ({ ...g, items: g.items.filter((w) => !inlaw(w)) })).filter((g) => g.items.length).map((g) => (
                  <div key={g.head}>
                    <p className="alm-why-head" role="heading" aria-level={3}>{head(g.head)}</p>
                    {/* 2026-12-21 新用户试用：「上吉」下面列着「婚凶年」「对婚姻不利」，不知道信哪个 */}
                    {g.head === '· 留意' && isGood(j) && <p className="alm-why-note">{tidy(`${g.items.length > 1 ? '这几条' : '这条'}已经算进去了，这天仍是「${tierOf(j)}」。`)}</p>}
                    {g.items.map(line)}
                  </div>
                ))}
                {why.shown.some((g) => g.items.some(inlaw)) && <details className="alm-why-all"><summary><Shut t="按办婚礼算的讲究" /></summary>{why.shown.flatMap((g) => g.items.filter(inlaw)).map(line)}</details>}
                {why.rest.length > 0 ? (
                  <details className="alm-why-all">
                    <summary><Shut t={`另外 ${why.rest.length} 条${why.restGroups.every((g) => g.head.startsWith('✓')) ? '好的' : ''}`} />{/* 审图 2026-12-21：开着、合着都说得通（原「展开全部」点开后整句换成「收起」） */}</summary>
                    {why.restGroups.length > 1 || why.restGroups[0]?.head !== why.shown.at(-1)?.head /* 「✓ 黄道日」不挂在「留意」底下（盲审二 s24m-23） */ ? why.restGroups.map((g) => <div key={g.head}><p className="alm-why-head" role="heading" aria-level={3}>{head(g.head)}</p>{g.items.map(line)}</div>) : why.rest.map(line)}
                    {tail && <p className="alm-why-note">{tidy(tail)}</p>}
                    {why.rest.length > 3 && <FoldEnd />}
                  </details>
                ) : (
                  tail && <p className="alm-why-note">{tidy(tail)}</p>
                )}
                {tipCau.length > 0 && (
                  <details className="alm-why-all alm-tips">
                    <summary><Shut t={((n) => `${tipCau.length} 条老讲究${!n ? '，没有说不宜的' : n < tipCau.length ? `，${n} 条说这天有不宜的地方` : /吉/.test(tierOf(j)) ? '说这天也有不宜的地方' : '说这天不宜'}`)(tipCau.filter((t) => tipKind(t) === 'J' /* 算进等级的那几条，和「几条旧讲究」同一个数（盲审七 y34f-2） */ || /不宜|不利|忌|不吉|避|凶|不要|拦路虎|相[冲刑害破]/.test(`${t}${tipSay(t)}`) /* 照展开后屏上那句数（盲审六 x03m-5） */).length)} /></summary>{/* 第十轮 p16-7：折着也看得出是说好还是说不好 */}
                    {tipCau.map((r, i) => <p key={i} className="alm-why-note has-mk">{tidy(["· ", tidy(thatYear(tipSay(r)).replace(/^这天日游神在屋里.*搬家$/, '$&；没算进等级，照办就行') /* 盲审六 x34m-7 */)])}</p>)}
                    {tipCau.length > 3 && <FoldEnd />}
                  </details>
                )}
              </>
            );
          })()}
          {/* 第六轮回归 F-58：农历十五已有「两说」一句，一览里不再另列「十五剃头大吉」「剃头篇忌十五」 */}
          {/* 2026-12-20 创始人报：上面已说过的都滤掉以后可能一条不剩，折叠照样画出来，点开是空的。先算出要列的，一条没有就不画 */}
          {((rows: string[]) => rows.length > 0 && (
            <details className="alm-orig">
            <summary><Shut t="其他依据（原话、神煞）" /></summary>
            {/* 2026-12-17：上面结论、✓✕、留意已说过的，这里不再说第二遍 */}
            {/* 第五轮 A-11：这一票用的是《鳌头》的专门名单时，一览里也写《鳌头》，不写玉匣记 */}
              {rows.map((r) => <p key={r}>{tidy(r)}</p>)}
            </details>
          ))([...(j.zonghe?.why.filter((r) => !r.startsWith('说宜：') && !(wgFirst(j) && /^(往亡|气往亡|归忌)/.test(r)) /* 第八轮第二轮 share#6（T3.5）：往亡、归忌结论第一句已说 */ && !/^协纪吉神 \d+、凶神 \d+$/.test(r) && !/^协纪宜忌等第：\S+（(?!诸事不宜).+）$/.test(r) /* 2026-12-18：凶神上面「留意」已列 */ && !/^(黄道|黑道)，/.test(r) /* 黄黑道、值日星宿上面已说 */ && !/^杨公忌日/.test(r) && !/^逢往亡、归忌：和我家相合也不升等/.test(r) /* 第八轮 T3.5：讲升降的原话不列 */ /* 吉神凶神只报个数没意思，名字在「每部书怎么说」里； 2026-12-17：几部说可以、几部说不宜，「每部书怎么说」里已列 */).filter((r) => !(r.startsWith('《玉匣记》专讲胎头') && j.ji.some((x) => /^(初五|三十)日剃胎头/.test(x)))).filter((r) => !said(origLine(r)) && !said(plainYxj(r))).map((r) => noDownFix(j)(origLine(sb === '《玉匣记》' || !r.startsWith('说宜：') ? r : r.replace(/玉匣记|鳌头通书/g, (m) => (m === '玉匣记' ? `${sb.slice(1, -1)}（专门名单）` : sb === '《鳌头通书》' ? '鳌头通书（逐日表）' : m))))) ?? []),
            /* 第四轮 F-16：剃胎头的两说只在相关那天列 */
            /* 第五轮 F-108：行嫁月表两说已在页顶说过，这里一句带过 ；A-43：《鳌头》剃头篇只在犯了那天列 */
            ...[...j.reasons.filter((r) => !(j.cautions.some((c) => c.startsWith('农历十五两说')) && /农历十五/.test(plainYxj(r)))), ...j.ji, ...j.cautions.filter((c) => !c.startsWith('只按新') /* 回归 F-61：结论下面已说 */ && !(c === '黑道日' && !!j.zonghe?.why.some((w) => /^黑道，/.test(w))) /* 第二十轮 L5：两套算法都是黑道时只说一次 */ && !(/^(往亡|气往亡|归忌)日：/.test(c) && !!j.zonghe?.why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w))) /* 回归 F-01：上面一条已说降一等 */ && (ev === 'titai' ? titaiNoteShown(c, j) : true) && (c !== '《鳌头通书》卷三剃头篇忌丙丁、建破、十五' || (!j.cautions.some((x) => x.startsWith('农历十五两说')) && aotouTitou(c, j) !== c && aotouTitou(c, j) !== '')))].filter((r) => !r.startsWith('女命行嫁大利月出《玉匣记》') && r !== '杨公忌日' /* 2026-12-18：日期下面通用说法已说 */ && !(zhu?.who?.[0] === '过世的人' && /^这天冲属.的人：过世的人属.的/.test(r)) && !(!zhu?.wang && /^这天冲属.的人：过世的人属.的/.test(origLine(r))) /* 第九轮回归（n3-RT3）：没填过世的人，假设句这里也不列（留意里已去掉） */ /* 第八轮第二轮 pick#13（R10-1）：填了过世的人的生日，「过世的人属×的……（填了生日会自动算进去）」假设句不再列；孝子那半句上面「留意」已说 */ && !yearWide(r) && !LATE_RE.test(r) /* 页顶、结论上面已说 */ && !said(origLine(r)) && !said(plainYxj(r))).map((r) => zhu?.wang ? origLine(r) : origLine(r).replace(/^日冲属(.)：过世的人属\1的(?:差一些|降一等)，/, '日冲属$1：') /* 第九轮二遍回归 n3-RT3：没填过世的人，「其他依据」里也不出假设句 */), ...(LIVING_EV.has(ev) ? livingSrc(j.zonghe?.xz?.veto ?? []) : [])].filter((r) => r.trim() !== '' && !/月妨(?:父母|翁姑|夫主|本身)|^这个月（节气月\S+?月）对/.test(r) /* 行嫁月说的是哪一方，在「每部书怎么说」《玉匣记》那一格（r14h-1） */))}
        </div>
      )}
      {ev && general && (
        <div className="alm-scope">
          {/* 黄黑道只用青龙起例这一套，与撕页同（第三轮 A-01）；百事忌写「逢某某」（A-08 病句） */}
          {warns.some((w) => !(ygj && w.v.includes('杨公忌'))) /* 2026-12-17：只说黄道、建除的，上面撕页已有，不重复 */ && <p>{tidy([<b>{tidy("这一天本身怎么样")}</b>, "（不论办什么事）：", tidy(`${dayScope(dao?.tag?.[0] ?? '', general.v.replace(/日$/, ''), warns.map((w) => w.v).filter((w) => !(ygj && w.includes('杨公忌'))) /* 「不利」里已写全，不说第二遍 */, dao?.v.replace(/[黄黑]道$/, '') ?? '', !j || ygj)}。`)])}</p>}
          {/* 只有一部书说凶、结论仍可办、又不是杨公忌这类老说法的凶日时才宽慰（AI 用户 u1、n5；第三轮 A-08） */}
          {/* 第四轮 A-12：只在次吉以上说，免得「1 比 1 判凶」的日子也读成不用担心 */}
          {/* 第五轮 A-49：只有一部说不宜本来只到「平」，到次吉以上都是靠「我家」升的，不再说「不必太担心」（和「这一条很严」打架） */}
          {j && ['上吉', '次吉'].includes(tierOf(j)) && j.zonghe?.no.length === 1 && !warns.length && !ygj && !upped /* 2026-12-17：靠你家升上来的，上面「为什么」已说 */ && <p>{tidy('说可以的书占多数，不必太担心。')}</p>}
          {/* fix16 B3-19（u5）：「我家」已填、只是这件事没按它算（夫妻没选为谁办、婚嫁按选的生肖）的，不说「填了我家」 */}
          {/* 走查 2026-12-20：还没填我家的，页头「我家」一行已请人填，这里不说第二遍 */}
          {!zhu && zhuOf(jia) && FOR_WHO.has(ev) ? <p>{tidy('还没选「为谁办」：在上面选了人，才按那位的出生年看。')}</p> : null}
          {/* 第五轮 A-31：今日页、日历上的宜忌是通用的，不一定列这件事 */}
          {/* 2026-12-17：「今日页的宜忌不一定列出……以这里为准」撕页日评下已说，不再说第二遍 */}
        </div>
      )}
      {/* 第六轮 C-11（D-0023 第 24 点）：看病听医院安排，时辰盘默认收起 */}
      {/* 2026-12-18：页顶已说「看病、手术、体检以医生安排为准」，日历上又有「看病听医院安排」，时辰这里不说第三遍（分享文字仍带 QIUYI_HOURS） */}
      {/* 复审 g2-41：「按你家挑时辰」挪进下面时辰区，和时辰盘同一个标题，不再一块衬线大标题、一块小标题 */}
      {/* 第四轮 F-47：出行、婚嫁、开业当天的喜神、财神方位，不用回今日页找 */}
      {ev && !cert && ['chuxing', 'jiaqu', 'kaiye'].includes(ev) && <FangLine date={date} />}
      {data?.duizhao && ev && <Duizhao said={split || booksUp} month={j && !cert ? monthWho(j) : ''} more={kzMore} d={data.duizhao} rows={bRows} list={data.listQuote} ev={ev} yxjNo={j?.level === '忌' && !j.zonghe?.yes.includes('玉匣记')} sb={sb} why={j && !(ev === 'titai' && (j.ji.some((x) => /^(初五|三十)日剃胎头/.test(x)) || j.cautions.some((c) => c.startsWith('农历十五两说')))) ? (j.level === '忌' && j.zonghe?.yes.includes('玉匣记') && j.ji.every((x) => x === '月忌日' || x === '杨公忌日') ? `这天逢${j.ji.map((x) => x.replace(/日$/, '')).join('、')}，这件事不算忌（只提醒）` /* 第六轮回归 A-03：月忌、杨公忌对小事不算忌 */ : upOff(plainYxj((j.level === '忌' ? yxjNoWhy({ ...j, ji: j.ji.filter((x) => !/月妨(?:父母|翁姑|夫主|本身)/.test(x)) }) ?? yxjNoWhy(j) /* 那个月对谁不利另有一句 */ : j.reasons[0]) ?? ''), ev)) : ''} />}
      {/* 第五轮 F-19：丑日斗宿这类伏断日，说清为什么没算进出行的等级 */}
      {/* 第六轮 F-20（D-0023 第 9 点）：各件事都说，不只出行 */}{ev && fuduan && <p className="alm-why-note">{tidy(["这天是伏断日（", fuduan, `），老说法是这天办事难成${ev === 'libei' && j && isGood(j) ? `，几部论日的老书也叫人大事换一天；《协纪辨方书》不认这一说，立碑仍以上面的「${tierOf(j)}」为准。` /* 第十一轮 r19-3：和「古书论日」对得上 */ : '；《协纪辨方书》不认这一说，在意的可以另挑一天。'}`])}</p>}
      {/* 第十一轮 r12-1：只有生肖的，时辰前面就说是粗看（原来写在最底下，照「大吉」的卯时发出去，填了生年又变「凶」） */}
      {ev === 'jiaqu' && !cert && data?.hours && couple && !couple.brideGz && !couple.groomGz && <p className="alm-why-note">{tidy('时辰也只按生肖粗看：填上两人的出生年，有的「大吉」会变成不能用，定钟点前先填。')}</p>}
      {ev && !cert && data?.hours && qiuyiFold(ev === 'qiuyi' || byCourt(ev, saidL),
        <div className="alm-hours" onKeyDown={e => {
          if (hWhy && e.key === 'Escape' && !e.defaultPrevented && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            closeHours();
          }
        }}>
          {banquet && <p className="alm-why-note">{tidy(`${noonSay(data.hours)}${ev === 'manyue' || ev === 'bairi' ? babyDayHours(data.hours, ban, win) : ''}。`)}</p>}
          <MaybeFold on={banquet || (!!j && roadFlat(j, ev)) /* 大字刚说几点上路都行，不摆一盘「不算」 */} say={j && !banquet ? bjLocal(roadLate(j.cautions), date) : ''}><HourClock hours={data.hours} off={hourOff} back={hourBack} caption={<><span role="heading" aria-level={3}>{`办「${evL}」挑哪个时辰` /* 和标题同一个叫法（盲审六 x11m-L2） */}</span><button type="button" className="alm-hwhy" ref={hourToggle} aria-controls={hourExplanationId} aria-expanded={hWhy} onClick={() => { setHWhy(!hWhy); if (!hWhy) setTimeout(() => { const b = document.getElementById(hourExplanationId); if (b && b.getBoundingClientRect().top > innerHeight - 180) b.scrollIntoView?.({ block: 'start', behavior: scrollBehavior() }); }, 60); /* 展开在盘下面，屏上看不见的带过去（盲审三 t02m-5） */ }}>每个时辰为什么<span className="go" aria-hidden="true">›</span></button>{/* 复审 g2-25：原「时辰 点开看每个时辰为什么吉、为什么凶」一整条折叠行，收成标题右边的开关 */}<small>{tidy(`一个时辰两小时。${['吉', '次吉'].every((v) => data.hours!.some((h) => h.verdict === v)) ? '好的依次是大吉、吉、次吉。' : ''}`)}</small></>} /></MaybeFold>
          {/* 收起时用 hidden 而不是不渲染：和原来折叠里一样，逐时说明一直在页面上（查找、读屏展开即得） */}
          {(
            <div className="zl-body alm-hwhy-body" id={hourExplanationId} hidden={!hWhy}>
              <HourList hours={data.hours} name={(w) => shopWord(plainXz(w, jia.single, !!ev && ZANG_EVENTS.has(ev), owners), shop)} ppl={hourPpl} shop={shop} off={hourOff} back={hourBack} rec={new Set(banquet ? [] : [...bestHours(data.hours, ban, win).hours, ...dayOthers(data.hours, ban, win).second].map((h) => h.zhi))} />
              {data.hoursNote && (
                <details className="zl-hmore">
                  <summary>{tidy("看依据")}</summary>
                  <p className="zl-explain">{/* 第六轮回归 C-09、C-18：说明里的「房子朝向」按店铺写店、安葬写坟的坐山；一个人不写「你家」 */}{tidy((ev && ZANG_EVENTS.has(ev) ? data.hoursNote.replace(/房子朝向/g, '坟的坐山').replace(/家里人生肖/g, wangGzOf(zhu) ? '过世的人的生肖' : '家里人生肖') : shopWord(data.hoursNote, shop)).replace(/我家/g, jia.single ? '你' : '我家'))}</p>
                </details>
              )}
              {hWhy && <button type="button" className="fold-end" onClick={closeHours}>收起时辰说明</button>}
            </div>
          )}
          {/* 推荐时辰全站一套（第四轮 C-01）：填了「我家」的，上面「按你家挑时辰」就是这几个（婚嫁写明迎亲、拜堂），这里不再列第二遍；没填的婚嫁也总有迎亲一行（C-19） */}
          {door && <p className="alm-why-note">{tidy(`${door}。`)}</p>}
          {offQuiet.some((h) => h.zhi !== hourBack) && <p className="alm-why-note">{tidy(`${offQuiet.filter((h) => h.zhi !== hourBack) /* 盘上写「退一步」的，下面单说（盲审七 y04m-2） */.map((h) => `${h.zhi}时`).join('、')}标「不推荐」：办这件事另有忌，原因点上面「每个时辰为什么」。`)}</p>}
          <HourNotes hours={data.hours} ban={ban} win={win} ev={ev} date={date} />
          {!banquet && !(j && roadFlat(j, ev)) && (data.xzHours ? <XzHours other={zhu?.nv && !zhu.one ? zhu.nv[1] : undefined} alt={hourAlt} fine={!!j && isGood(j) && tierOf(j) !== '平'} date={date} hours={data.hours} owners={owners} ban={ban} hard={bannedHours(j?.cautions)} win={win} badDay={!!j && !isGood(j) && !jieLing /* 第九轮 X11（x20-RT1）：做七、节令照常办的不说「不得不这天办」 */} ev={ev} grave={ZANG_EVENTS.has(ev)} jiaWord={jiaWord} shop={shop} ppl={hourPpl} landingHs={landingHs} /> : <BestLine hours={data.hours} ban={ban} hard={bannedHours(j?.cautions)} win={win} ev={ev} landingHs={landingHs} />)}
          {/* 第六轮 C-10：下拉选的新人生肖冲到的时辰，说清不推荐 */}
          {couple && data.hours.some((h) => coupleBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)) && <p className="alm-why-note">{tidy(["不推荐：", data.hours.filter((h) => coupleBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)).map((h) => `${hourLabel(h)}（和${[couple.bride && isChong(h.zhi, couple.bride) && `${ev === 'dinghun' ? '女方' : '新娘'}（属${animalOf(couple.bride)}）`, couple.groom && isChong(h.zhi, couple.groom) && `${ev === 'dinghun' ? '男方' : '新郎'}（属${animalOf(couple.groom)}）`].filter(Boolean).join('、')}的生肖相冲）`).join('；'), "。"])}</p>}
          {xphBan.size > 0 && data.hours.some((h) => xphBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)) && ((xf, hs) => (hs.length || xf) && <p className="alm-why-note">{tidy([hs.length ? `${couple && data.hours.some((h) => coupleBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict)) ? '也' : ''}不推荐：${hs.map((h) => `${hourLabel(h)}（和新人的生肖${[...new Set((h.bad ?? []).map((x) => /的生肖(相刑|相破|相害)/.exec(x)?.[1]).filter(Boolean))].join('、') || '相刑、相破或相害'}）`).join('；')}` : '', xf ? `${hs.length ? '；' : ''}这天的好时辰都和新人${xf.all || xf.kinds || '不合'}，实在要用这天，可退一步用${xf.h.zhi}时（盘上标「${xf.h.zhi === hourBack ? '退一步' /* 和格子里同一个字（盲审七 y58m-1） */ : '不推荐'}」，白天没有比它更合适的）` : '', "。"])}</p>)(...((xf) => [xf, data.hours.filter((h) => xphBan.has(h.zhi) && ['大吉', '吉', '次吉'].includes(h.verdict) && h.zhi !== xf?.h.zhi)] as const)(xphFallback(data.hours, ban, win, bannedHours(j?.cautions)))) /* 第九轮 X5：退一步给的那个时辰不同时列在「不推荐」里 */ /* D-0035 F19；第八轮三 A7（finA N2）：和上面「退一步可用」同一说法，不再挂「婚嫁不…用」那半句 */}
          {ev === 'jiaqu' && couple && (couple.brideGz || couple.groomGz ? <p className="alm-why-note">{tidy(["已按", [couple.groomGz && `新郎出生年（${couple.groomGz}）`, couple.brideGz && `新娘出生年（${couple.brideGz}）`].filter(Boolean).join('、'), couple.groomGz && couple.brideGz ? "再细筛过时辰。" : `再细筛过时辰；${couple.groomGz ? '新娘' : '新郎'}还只按生肖，填上出生年更准。` /* 三句对不上（盲审五 w28m-7） */])}</p> : null)}
          {/* D-0021 第 17 点（C-08）：开席不择时，婚嫁、满月酒、宴客只说一行 */}
          {ev === 'jiaqu' && <p className="alm-why-note">{tidy(`${banquetLine(data.hours)}。`)}</p>}
        </div>
      )}
      <details className="alm-more">
        <summary><Shut t="黄黑道、建除、二十八宿等细节" />{/* 复审 g2-27：折叠行不以「点开看」开头，箭头已说明能点 */}</summary>
        {data ? (
          <dl className="alm-rows">
            {data.rows.filter((r) => r.k !== '九星值日' && r.k !== '彭祖百忌' /* 走查 2026-12-20：上面撕页已有金符九星、彭祖百忌，同一页不再说第二遍 */ && !(r.k === '《玉匣记》祈福篇' && ev && !/^(qifu|jisi|jizao|qiusi)$/.test(ev)) /* 动土、提车不看祈福篇（盲审七 y34f-21） */).map((r) => (
              <div key={r.k + r.v} className={r.k === '百事忌' ? 'is-warn' : ''}>
                <dt>{tidy(r.k)}</dt>
                <dd>
                  <p className="alm-row-head">
                    {r.v && <b>{tidy(r.v)}</b>}
                    {/* 《玉匣记》建除口诀的黄黑不上红绿色，免得和上面的黄道黑道打架 */}
                    {r.tag && <span className={`alm-tag ${r.tag[0].startsWith('《') ? '' : r.tag[1] ? 'is-yi' : 'is-ji'}`}>{tidy(r.tag[0])}</span>}
                  </p>
                  {r.q && !data.rows.some((x, k) => k < data.rows.indexOf(r) && (x.q === r.q || !!x.src?.includes(r.q!))) /* 2026-12-17：百事忌又引一遍建除口诀的不再列 */ && <><p className="alm-quote">{tidy(r.q.replace(/此三日大凶/, '此三日（丙子、丁丑、戊寅）大凶') /* 同页面别处（盲审七 y49m-3） */)}</p>{/[亡死殃祸灾]|浪子|祈福篇/.test(r.q + r.k) && <p className="alm-src">{tidy(`${/[亡死殃祸灾]|浪子/.test(r.q) ? '老歌诀说得重，不必当真' : '这是一部书的说法'}，这天好不好看上面的结论。${/服药/.test(r.q) ? '看病吃药照医生说的。' : ''}`) /* 盲审六 x34m-8 */}</p>}</>}
                  {r.src && <p className="alm-src">{tidy(r.src)}</p>}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="alm-wait">{tidy(error ? errText(error, '依据') : '正在查这一天的依据…')}</p>
        )}
        {data && <FoldEnd />}
      </details>
    </section>)}
    {shareCard}
    </>
  );
}

function FangLine({ date }: { date: string }) {
  const z = useRemote(`zl:${date}`, () => fetchZiliao(date)).data;
  const f = z?.date === date && z.sections.find((s) => s.id === 'fangwei');
  // 朝哪边用服务器给的 step（和今日页「讨个吉利」同一处）；喜神、财神两边这天都不宜往的不给，就不教人朝哪边
  return f ? <p className="alm-why-note alm-fang">{tidy(`这天的方位：${f.now}${f.step ? `出门、迎亲、开张，头几步朝${f.step.to}走（${f.step.by}的方向）。` : ''}`)}</p> : null;
}

const hitOf = (b: AlmanacDuizhao['books'][number]) => (b.note || !b.hits.length ? '' : `（这天${b.verdict === '忌' ? '忌' : '宜'}「${b.hits.join('、')}」）`);
/** 诸书对照（ZHENGLI 11.4）：每部书对这一天怎么说；每一行标明算不算一票，和上面「几部说可以」数得上（第三轮 A-06）。 */
/** list：这件事专门吉日名单的篇名与原文（第五轮 J-01：全 App 找不到《玉匣记》原句）。 */
/** 一部书当天还说了什么（宜、忌、神煞），一行一句。 */
const origLines = (b: { yi: string[]; ji: string[]; jishen: string[]; xiongshen: string[] }) => [
  b.yi.length ? `宜做的事：${b.yi.join('、')}` : '',
  b.ji.length ? `忌做的事：${b.ji.join('、')}` : '',
  b.jishen.length || b.xiongshen.length ? `当天的吉神：${b.jishen.join('、') || '无'}；凶神：${b.xiongshen.join('、') || '无'}` : '',
].filter(Boolean);
/**
 * 免费预告最好的那一天：每部书怎么说整份打开（D-0038 第 2 条，第十一轮）。等级在上面撕页已说，这里先一句几部说宜、几部说忌，再逐部；几点办仍是会员。
 */
function FreeBooks({ books: { judged: j, duizhao, listQuote }, ev, noAsk, up }: { books: BestBooks; ev: EventId; noAsk?: boolean; /** 几部宜几部忌上面那张卡说过了 */ up?: boolean }) {
  const rows = bookRows(duizhao, j, ev, doLabel(ev));
  const no = j.level === '忌' && !j.zonghe?.yes.includes('玉匣记');
  const sb = `《${j.zonghe?.slot ?? '玉匣记'}》`;
  const why = no ? yxjNoWhy(j) : j.level === '忌' ? '' : j.reasons[0];
  return (
    <section className="alm-basis pick-free-books">
      <h3 aria-level={2} className="alm-basis-title">这一天的依据</h3>
      {(!up || bookNos(rows)) && <p className="alm-why-note pick-books-say">{tidy(`${up ? '' : `${bookTally(rows)}。`}${bookNos(rows) ? `${bookNos(rows)}。` : ''}`)}</p>}
      <Duizhao said={up} open={ev !== 'qiuyi' /* 看病的不把「受死」摊开（r10-11） */} d={duizhao} rows={rows} list={listQuote} ev={ev} yxjNo={no} sb={sb} why={why ? upOff(plainYxj(why), ev) : ''} />
      {!noAsk && <LockLine about={doLabel(ev)} say={`这一天各部书怎么说免费；${ev === 'kaoshi' || ev === 'shangren' ? '' : '这件事十二个时辰哪个好、'}按家里每个人细算、别的日子的依据，要会员。`} />}{/* 丧事页只在页尾一行小字给（D-0039 第 7 条） */}
    </section>
  );
}
/** month、more：行嫁月表说的是哪一方、《剋择讲义》按新人出生年说的几条；头一眼不写，这里照实说。 */
function Duizhao({ d, ev, yxjNo, sb, why = '', month = '', more = '', list, rows, open, said }: { /** 上面刚报过几部说宜、几部说忌 */ said?: boolean; month?: string; more?: string; rows?: BookRow[] | null; open?: boolean; d: AlmanacDuizhao; ev: EventId; yxjNo: boolean; sb: string; why?: string; list?: AlmanacBasisAnswer['listQuote'] }) {
  const lbl = doLabel(ev);
  const mz = '寅卯辰巳午未申酉戌亥子丑'[d.monthNo - 1]; // 月按节气算，和下面「这天是几月」同一个数
  const votes = d.books.map((b) => bookVote(b, d.books));
  // 第七轮 C4（x19）：专门名单也出自《鳌头通书》、它的逐日表又另算一票时，两行分开叫，部数按书算（票数、等级不变）
  const dup = sb !== '《玉匣记》' && d.books.some((b, i) => `《${b.short}》` === sb && (votes[i] === 'yes' || votes[i] === 'no'));
  const nm = (b: AlmanacDuizhao['books'][number]) => ((dup || b.one) && `《${b.short}》` === sb ? `${sb}逐日表` : `《${b.short}》`);
  const sbName = dup ? `${sb}专门名单` : sb;
  const noY = NO_YXJ.has(ev); // 第九轮 X1（D-0035 F03 D）：室内装修不借《玉匣记》动土篇，那一格不列、不计部数
  const yes = [sbName, ...d.books.filter((_, i) => votes[i] === 'yes').map(nm)].filter((_x, i) => i > 0 || (!yxjNo && !noY));
  const no = [...(yxjNo && !noY ? [sbName] : []), ...d.books.filter((_, i) => votes[i] === 'no').map(nm)];
  const u = dup ? '票' : '部';
  const xj = d.books.find((b) => b.id === 'xieji');
  const xjDay = rows?.find((r) => r.name === '《协纪辨方书》' && r.says === 'mute')?.day;
  const saysOf = (b?: { verdict: string | null }) => `说${b?.verdict === '忌' ? '不宜' : '可以'}${lbl}`;
  const tag = (b: AlmanacDuizhao['books'][number], v: string) =>
    v === 'merged' ? (b.one ? '和上面的专门名单是同一部书' : b.verdict !== xj?.verdict ? `照《协纪辨方书》编，这天却${saysOf(b)}（《协纪》${saysOf(xj)}）` : '和《协纪辨方书》同源') : v === 'yes' ? (b.id === 'quxian' ? `说这天好，没点名${lbl || '这件事'}` : `说可以${lbl}${hitOf(b)}`) : v === 'no' ? (b.id === 'quxian' ? '说这天不好' : `说不宜${lbl}${hitOf(b)}`) /* 走查 2026-12-20：《臞仙》只论日子好坏不点名事，原写「说可以」像漏了事名 */ : b.id === 'quxian' ? '算中吉' : b.zd && !b.xi ? `说这天「${b.zd}」，没点名${lbl || '这件事'}` : b.xi ? `细判笼统说${b.xi === '忌' ? '不宜' : '可以'}，没点名${lbl || '这件事'}` : ((day) => (b.id === 'xieji' && day ? `说这天「${day}」，没点名${lbl || '这件事'}` : `这天没说到${lbl}`))(xjDay); // 第四轮 A-29；fix14 K1 董公细判：有专篇、只是没说到这天的，不写「没有提到」
  const quiet = d.books.filter((b, i) => votes[i] !== 'yes' && votes[i] !== 'no' && votes[i] !== 'merged' && !b.grade && !b.note && !b.xi && !b.zd && sb !== `《${b.short}》` && !(b.id === 'xieji' && xjDay) /* 卡上写着「忌立券交易」的，不归进「这天没说到」（盲审七 y52m-2） */);
  const kzQuiet = !!rows?.some((r) => r.name === '《剋择讲义》' && r.says !== 'no' && !r.what) && !more;
  return (
    <section className="alm-duizhao">
      {/* 整块折起，只露部数（第三轮 L-14：搬家页太长） */}
      <details open={open}>
      <summary className="alm-basis-title">每部书怎么说<small>{open || said ? '' : rows ? tidy(bookTally(rows)) /* 第十一轮：和上面那一句同一个数，没提的也算进来 */ : /* 2026-12-17：不报「0 部」，不讲怎么归票 */ [yes.length ? `${yes.length} ${u}说可以` : '', no.length ? `${no.length} ${u}说不宜` : ''].filter(Boolean).join('、') /* 复审：不写「，点开看」，行尾 › 已示意 */}</small></summary>
      {/* 2026-12-17：「数下来：说可以的 N 部……」和标题、逐行标签重复，删 */}
      {!d.mapped && <p className="alm-why-note">{tidy([noY ? "" : `除${sbName}外，`, "各书逐日的宜忌没有专门提到「", lbl, "」，下面是它们这天说的宜忌。"])}</p>}
      <ul className="alm-books">
        {noY ? <li><p className="alm-src">{tidy(`《玉匣记》没有专讲${lbl.replace(/^办/, '') || '这件事'}的篇章，这里不借它破土动工的吉日名单，这部书不算一票。`)}</p></li> : <li>
          <p className="alm-row-head">
            <b><BookName t={sb} ev={ev} m={mz} /></b>
            <span className={`alm-tag ${yxjNo ? 'is-ji' : 'is-yi'}`}>{tidy(yxjNo ? why.includes('不在《') ? '名单里没有，按不宜算' : `说不宜${lbl}` : `说可以${lbl}`)}</span>
          </p>
          {/* 第五轮 J-01（k18、m4）：判定一览里是按名单逐条怎么判，不是原句；F-53：理由直接写在这一栏 */}
          <p className="alm-src">{tidy((why && !(month && softMonth(why).startsWith(MONTH_OFF)) ? `${why}。` : '') + month + (sb === '《玉匣记》' ? '' /* 审图 2026-12-21：原「按名单逐条怎么说，在上面「每部书怎么说」里」——这里就在「每部书怎么说」里，自己指自己；名单原文就在下面 */ : why?.includes('《玉匣记》') ? `《玉匣记》没有专讲这件事的篇章，这句出自它的建除口诀。` /* 2026-12-17：结拜等按《玉匣记》建除口诀判，不再说「看《鳌头》名单」两头打架 */ : `《玉匣记》没有这件事的专篇，这一票用${sb}${sb === '《永吉通书》' ? '专讲这件事的忌日（书里只列忌、不列宜）' : '的专门吉日名单'}。`))}</p>
          {list && (
            <details className="alm-src alm-listquote">
              <summary><span>{tidy(((t) => { const i = t.lastIndexOf('（'); return i >= 0 && t.slice(i).includes('点开看') ? <>{t.slice(0, i)}<Shut hint t={t.slice(i)} /></> /* 第九轮 U2：左括号不挂行尾 */ : t; })(listSummary(sb, list.section, lbl)))}</span></summary>{/* 包一层：summary 是 flex，几段文字会各成一列竖排（走查 2026-12-20） */}
              <p>{tidy(list.quote)}</p>
            </details>
          )}
        </li>}
        {!noY && sb !== '《玉匣记》' && <li>{/* 第十轮 v10-N3：上面的部数把《玉匣记》也数进去了，这里照列一行 */}
          <p className="alm-row-head"><b><BookName t="《玉匣记》" ev={ev} m={mz} /></b><span className="alm-tag">{tidy(`没有专讲${lbl.replace(/^办/, '') || '这件事'}的篇章`)}</span></p>
        </li>}
        {d.books.map((b, i) => (quiet.includes(b) || (sb === `《${b.short}》` && votes[i] !== 'yes' && votes[i] !== 'no' && votes[i] !== 'merged') ? null /* 第八轮 X5-4（x13）：一书一行，逐日表没说到这件事的不另列 */ : (
          <li key={b.id}>
            <p className="alm-row-head">
              <b><BookName t={nm(b)} ev={ev} m={mz} /></b>
              <span className={`alm-tag ${votes[i] === 'no' ? 'is-ji' : votes[i] === 'yes' ? 'is-yi' : ''}`}>{((s) => { const k = s.length - /[）」]*$/.exec(s)![0].length; return <>{tidy(s.slice(0, k))}{k < s.length && endR(s.slice(k))}</>; })(`${b.grade && ev !== 'qiuyi' /* 「天和」这些分档名看病的不看（r10-11） */ && !/死/.test(b.grade) ? `列为「${b.grade.replace(/（.*）$/, '')}」，` : ''}${tag(b, votes[i])}` /* 名和好坏一格说完，不拆两行（盲审六 x34m-16）；末尾的括号只占半格，牌子左右一样宽（盲审七 y42f-8） */)}</span>
            </p>
            {b.note && <p className="alm-src">{tidy(noteNoJuan(b.note).replace(/[^。！？]$/, '$&。'))}</p>}
            {b.both && votes[i] === 'no' && !b.note && <p className="alm-src">{tidy(`这部书里宜做的事也写了「${b.both.join('、')}」，两处说法不一，从严按不宜算。`)}</p>}
            {origLines(b).length > 0 && (
              <details className="alm-orig">
                <summary><Shut t="这部书当天还说了什么" /></summary>
                {/* 2026-12-17：《诹吉便览》与《协纪》同源，当天宜忌、神煞常一字不差，上面那部说过的不再列 */}
                {((ls) => (ls.length ? ls.map((l) => <p key={l}>{tidy(l)}</p>) : <p>{tidy(`和上面${nm(d.books.find((x, k) => k < i && origLines(x).length)!)}说的一样。`)}</p>))(origLines(b).filter((l) => !d.books.slice(0, i).some((x) => origLines(x).includes(l))))}
              </details>
            )}
          </li>
        )))}
        {/* 第十一轮：《剋择讲义》也算进等级，原来不在这一栏里，数不到八部 */}
        {((k) => k && !(k.says !== 'no' && !k.what && !more) && <li>
          <p className="alm-row-head"><b><BookName t={k.name} ev={ev} m={mz} /></b><span className={`alm-tag ${k.says === 'no' ? 'is-ji' : ''}`}>{tidy(k.says === 'no' ? `说不宜${lbl}` : k.what.startsWith('列为') ? '说有忌，只算提醒' : k.day ? k.day /* 和最上面那句同一个叫法「有小忌」（盲审七 y47f-6） */ : k.what ? '只有小提醒' : '这天没说忌')}</span></p>
          {k.what && <p className="alm-src">{tidy(k.says === 'no' ? `这天${k.what}。` : k.what.startsWith('列为') ? `这天${k.what.replace('，只算提醒', '')}。` : more ? '这部书只列忌；这天只提醒下面这几句，不影响等级。' : k.day ? `这部书只列忌；这天${k.what.replace('没说忌，', '')}。` /* 说清是哪几条（盲审六 x34m-16、七 y34f-3：免费版上面没有「留意」） */ : '这部书只列忌；这天只有小提醒，不影响等级。')}</p>}
          {more && <p className="alm-src">{tidy(`${more}。不讲究的照常办。`)}</p>}
        </li>)(rows?.find((r) => r.name === '《剋择讲义》'))}
        {/* 第十一轮（r32-8、r35-7）：没说到这件事的几部合成一行，原话收进折叠 */}
        {quiet.length + (kzQuiet ? 1 : 0) > 0 && <li>
          <p className="alm-row-head"><b>{[...quiet.map((b) => <BookName key={b.id} t={nm(b)} ev={ev} m={mz} />), ...(kzQuiet ? [<BookName key="kz" t="《剋择讲义》" ev={ev} m={mz} />] : [])]}</b><span className="alm-tag">{tidy(`这天没说到${lbl}`)}</span></p>
          {quiet.some((b) => origLines(b).length) && <details className="alm-orig">
            <summary><Shut t={quiet.length > 1 ? '这几部书当天还说了什么' : '这部书当天还说了什么'} /></summary>
            {quiet.filter((b) => origLines(b).length).map((b) => <p key={b.id}>{tidy(`${nm(b)}：${origLines(b).join('；')}。`)}</p>)}
          </details>}
        </li>}
      </ul>
      <p className="alm-src">{tidy(["按节气算，这天是", ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][d.monthNo], "月、", d.ganzhi, "日。"])}</p>{/* 2026-12-17：《臞仙》分档、《诹吉》合算一部等计票说明不再给用户看 */}
      <FoldEnd />
      </details>
    </section>
  );
}

/** 相主扶山（1.15.0，D-0011）：这一天与事主生年、住宅坐向的配合。写明是谁、降没降等（第三轮 B-03、B-04）。 */
export function XzBlock({ xz, owners, zhu, j, jiaWord = '我家', ev, shop, xph = [], foreign = false }: { xz: NonNullable<NonNullable<Judged['zonghe']>['xz']>; owners: Record<string, string>; zhu?: Zhu; j?: Judged; jiaWord?: string; ev?: EventId; shop?: string; xph?: string[]; foreign?: boolean }) {
  const xphN = xph.length;
  const living = !!ev && LIVING_EV.has(ev);
  const [jia] = useSeenJia();
  // 第四轮 F-83：「只避开相冲」与下面列的合、空亡、禄、贵人对不上；第五轮 A-03、F-11：室内装修不看房子朝向
  const head = ev && NO_SHAN.has(ev) ? '' /* 通读 C110：页头已说「不看房子朝向」 */ : xz.cls === '山重' ? '这件事主要看房子朝向，也看家里人的出生年' : xz.cls === '命重' ? '这件事主要看人的出生年' : xz.cls === '葬事' ? `丧葬只看这天和${owners.事主 === '过世的人' ? '过世的人' : '主祭的人'}是否正面相冲` : `这件事主要避开和${zhu?.gz && (!zhu.nv || zhu.one) ? owners.事主 ?? (jia.single ? '你' : '家里人') : '家里人'}相冲的日子，也看相合、空亡、禄、贵人`; // fix16 B3-03（k22）：只按一个人算的，不说「家里人」
  // 第八轮 R5（z5）：「X不主事，留意即可」读着像说他不算数，和冲煞一句同一说法
  const p = (r: string) => shopWord(plainXz(r.replace(/^只提醒：日支(\S)冲亡命本命(\S)（(.+)）$/, (_x, _d: string, m: string, t: string) => `这天冲过世的人的生肖（属${animalOf(m)}）：${t}`) /* 第八轮 R11-1（z9）：原文没翻成白话就露出来 */, jia.single, xz.cls === '葬事', owners), shop).replace(/：[^：；（]{1,10}?不主事，留意即可/g, '：当天留意即可');
  const all = [...xz.veto, ...xz.minor, ...xz.good, ...xz.notes];
  const STAY = (r: string) => /^不动工只提醒：/.test(r);
  const NV60 = (r: string) => /^《剋择讲义》六十女：/.test(r);
  const LIANG = (r: string) => r.startsWith('两说：');
  const liang = xz.notes.filter(LIANG);
  const nv60 = xz.notes.filter(NV60).filter((r) => !(jia.single && !jia.engaged && /夫星|反目|河上翁|天嗣|夫妻/.test(plainLine(r))));
  const nv60Ban = hourBanSay(nv60.map(plainLine), ev && COUPLE_EVENTS.has(ev) ? '新娘' : '女方');
  const nv60Rest = nv60.filter((r) => !(nv60Ban && HOUR_BAN_RE.test(plainLine(r))));
  // 第九轮 X11（z7-T6、z2-A1）：兼向三煞只对动工要紧——安床、安灶不展开；搬家的说白话，不出「坐乾山若兼亥，亥一侧落在今年三煞亥子丑」
  const stay = xz.notes.filter(STAY).filter((r) => !(/兼向三煞/.test(r) && (ev === 'anchuang' || ev === 'anzao'))).map((r) => r.replace(/坐\S山若兼\S+?，(\S)一侧落在今年三煞\S+?，要动工的请师傅定兼向/, '大门背后若偏向「$1」那一侧，那一侧今年逢三煞，要动工的请懂行的人定偏哪一侧'));
  const heedNotes = xz.notes.filter((r) => !STAY(r) && !TAISUI(r) && !NV60(r) && !LIANG(r));
  // 第五轮 F-106：冲配偶为什么也降等；F-107：地支相冲和天克地冲差在哪
  const lead = zhu?.who?.[0] ?? '主事的人';
  // 1.27.0（D-0023 第 5 点）：冲另一位只提醒、不降等（服务器已不把它算进降等项），这里不再说「冲另一位降一等」
  const spouse = '';
  void lead;
  // 第九轮 X6（v8-B2、v9-B1、z8-T1）：这天已是大凶的不说「最多只算凶」；括号里不再塞「降一等」（显示时变成「所以差一些」）
  const dx = !!j && tierOf(j) === '大凶';
  const capSay = dx ? '单这一条就不宜' : '最多只算凶';
  const chongKind = [...xz.veto, ...xz.minor].some((r) => /天克地冲/.test(r)) && [...xz.veto, ...xz.minor].some((r) => /^日支\S冲/.test(r)) ? `只冲生肖的差一些；天干相克、地支又相冲的叫「天克地冲」，${capSay}` : [...xz.veto, ...xz.minor].some((r) => /天克地冲/.test(r)) ? `「天克地冲」是天干相克、地支又相冲，比只冲生肖重，${capSay}` : '';
  // 第四轮 F-19（k10）：这件事按主事人看，另一位被冲也写出来（只提醒，不改等级）
  const dz = j?.ganzhi?.[1];
  // 第六轮：一个人（女）gz、nv 是同一个人，不算「另一位」
  const nz = zhu?.nv && !zhu.one ? zhu.nv[1] : undefined; // D-0036 第 3 条
  const otherChong = dz && nz && '子丑寅卯辰巳午未申酉戌亥'.indexOf(dz) === ('子丑寅卯辰巳午未申酉戌亥'.indexOf(nz) + 6) % 12 && !all.some((r) => r.includes(`冲`) && r.includes(nz)) ? `这天${j && zhu?.nv && tkdc(j.ganzhi, zhu.nv) ? `正冲${owners[nz] ?? '另一位'}（${zhu.nv}年生，属${animalOf(nz)}）` /* 第十轮回归 g1：和结论同一说法（正冲照写） */ : `和${withShu(owners[nz] ?? '另一位', animalOf(nz))}的生肖相冲`}；这件事按${zhu?.who?.[0] ?? '主事的人'}看，不因此降等，在意的可以另挑` : '';
  // fix16 D-18（x19）：宝宝的事，这天的天干克孩子出生年的天干，日子这段也说一句（时辰里「能调和这天克孩子的不利」不再是第一次提到）；只提醒，不改等级
  const WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  const kg = zhu?.gz?.[0], dg = j?.ganzhi?.[0];
  const kidKe = ev && KID_EVENTS.has(ev) && kg && dg && KE[WX[dg]] === WX[kg] && !all.some((r) => /天克地冲/.test(r)) ? `这天的天干${dg}（${WX[dg]}）克${owners.事主 ?? jiaWord}出生年的天干${kg}（${WX[kg]}），是轻的不合，留意即可` : '';
  // 第二次回归 F 新 2：已经是凶、降不下去的，不写「△ 降一等」（和「为什么」里「不再往下降」同一说法）
  const hunDown = (j?.zonghe?.why.slice(1) ?? []).filter((w) => /，降一等$/.test(w) && !/^(杨公忌|往亡|归忌|另有 \d+ 条旧书讲究)/.test(w) && !/^这天(的地支冲今年太岁|是赤口日|是天贼日|\S宿值日|是咸池日|是六不成日|是田痕日)/.test(w) /* 补做2（z9-A2）：当天的神煞（server/zonghe.ts d28Down）在下面「✕ 不利」里列，配合栏不再说一遍 */) /* 旧讲究那条不是和你家合不合，下面「✕ 不利」里说 */.filter(() => !(xz.cls === '葬事' && zhu?.wang)) /* 开日这类是这天的事，下面「✕ 不利」里列 */.map((w) => hunPlain(w.replace(/，降一等$/, '')));
  // fix14 K24（k14）：冲到家里人（长辈等，只提醒）、下面另列相刑相破、冲另一位的，第一句不说「没有冲、合」
  // fix15 T19（n1）：考试、理发这类只看去办的人，冲到家里别人不在这里说（冲煞一栏照列）
  const famAll = j && !(ev && FOR_WHO.has(ev)) && !foreign ? chongFamily(jia, `?${chongZhi(j.ganzhi)}`, nowClock().day, j.ganzhi).filter((h) => !(zhu?.who ?? ([] as string[])).includes(h.name) && h.name !== '你' && !(ev && BIZ_EV.has(ev) && (jia.kids ?? []).some((k) => (k.name || '孩子') === h.name)) /* 第九轮 X8（u5-B2）：签约、开业这类不用孩子出面，同分享 kidOff */) : [];
  // 填了过世的人的，这一栏只说过世的人；冲到家里谁另起一行（盲审七 y11m-8）
  const dead = xz.cls === '葬事' && !!zhu?.wang, famHit = dead ? [] : famAll, famLine = dead && famAll.length ? chongSayEv(famAll, animalOf(famAll[0].gz[1]), '这天', famAll.map((h) => h.name), ev, zhuFor(jia)?.who) : '';
  const below = xphN + (otherChong ? 1 : 0) + xz.notes.filter((r) => !TAISUI(r)).length;
  // 写着「只提醒」、可几条叠在一起把等级压下来的，照实说（盲审七 y11m-2：刚说「没有相冲」下面就写冲过世的人）
  const stack = stackedNotes(j?.zonghe), stackAll = Number(/^另有 (\d+) 条/.exec(j?.zonghe?.why.find((w) => /^另有 \d+ 条旧书讲究/.test(w)) ?? '')?.[1] ?? 0);
  const stackSay = stack.length ? `下面有 ${stack.length} 条不合，${stackAll > stack.length ? '和这天别的老讲究' : ''}叠在一起，所以差一些` : '', chongBelow = !!otherChong || heedNotes.some((r) => /冲/.test(r));
  // 大人（过世的人）的生日没填，冲不冲不知道，不能说「没有相冲」
  const born = !!(zhu?.gz || zhu?.nv || zhu?.wang) || (!!ev && COUPLE_EVENTS.has(ev)), noBorn = born ? '' : `${xz.cls === '葬事' ? '过世的人' : ev && KID_EVENTS.has(ev) ? '孩子' : '大人'}的生日没填，冲不冲不知道`;
  const noneLine = famHit.length || below
    ? [hunDown.length ? `${hunDown.join('；')}，${hunDown.length > 1 ? '各' : '已'}降一等（见下）` : famHit.length ? noBorn || '主事的人没有相冲、相克' /* 紧接着写冲孩子，不说「没有相冲」（盲审六 x04f-3） */ : stackSay || noBorn || (chongBelow ? '' : '没有要降等的不利'), famHit.length ? `${chongSayEv(famHit, animalOf(famHit[0].gz[1]), '这天', famHit.map((h) => h.name), ev, zhuFor(jia)?.who)}，不降等` /* fix16 B1-01：和结论同一句（正冲照写）；第十轮回归 g2：为孩子办的事爸妈不说「不主事」 */ : ''].filter(Boolean).join('；')
    : hunDown.length ? `${hunDown.some((w) => /冲/.test(w)) ? '' : `当天和${jiaWord}的生肖、出生年没有冲、合；另有`}${hunDown.join('；')}，${hunDown.length > 1 ? '各' : '已'}降一等（见下）` /* 第八轮 R13-2（k14） */ : noBorn ? `${noBorn}；${xz.cls === '葬事' ? '坟的方向' : '房子朝向'}没有要降等的不利` : '没有要降等的不利，也没有特别相合';
  // fix15 T23（w7）：同一块里又「△ 降一等」又「✓ 很合／最好」时说清为什么没抵消（或一升一降相抵）
  const tr = j ? tierTrace(j, { single: jia.single, owners }).steps : [];
  // 第八轮 X5-1（w7、n1）：称呼按这件事的人、不利写出是哪几条（在上面），条数照实
  const minorWhat = [...new Set(xz.minor.map((r) => p(r).replace(/^这天(是|逢|有)?/, '').replace(/（[^）]*）/g, '').replace(/，.*$/, '')))].join('、');
  const goodWhat = p(xz.good[0] ?? '').replace(/^这天(是|有|和)?/, '').replace(/（[^）]*）/g, '').replace(/，.*$/, '');
  const hx = heXing(xz.good.map(p), xph);
  // 补做2（k12-R4）：升了一等又降回来的，结论第一句已说「本来更好，但……好坏相抵」，这里不再说第二遍
  const mix = xz.good.length > 0 && xz.minor.length > 0 && !xz.veto.length && !tr.some((x) => /，升一等成/.test(x))
    ? `有${goodWhat || `和${jiaWord}相合`}，但这天逢${minorWhat}（见上）${tr.some((x) => /很合.*不再往上升/.test(x)) ? '，所以差一些' : tr.some((x) => /很合.*升一等成/.test(x)) ? '，好坏相抵' : '，所以没有更好'}`
    : '';
  return (
    <div className="alm-xz">
      {/* 第六轮 F-54（D-0023 第 6 点）：丧葬写过世的人（哪年生）或主祭的人，不写「我家」的称呼 */}
      <p className="alm-why-note">{tidy([<b>{tidy(living ? `和${jiaWord}的配合` : xz.cls === '葬事' ? (zhu?.wang ? `和过世的人（${zhu.wang}年生）的配合` : '和主祭的人的配合') : `和${jiaWord}的配合`)}</b>, tidy(!living && xz.cls !== '葬事' && !head ? '' : `（${living ? `做寿材、修生基是给在世的人办的，按${jiaWord}本人的生年看` /* 第二十轮 M2 */ : xz.cls === '葬事' ? (zhu?.wang ? `按过世的人看：正面相冲的日子不选，只冲生肖的${ev === 'anzang' || ev === 'chubin' ? `${eventLabel(ev).replace(/（.*$/, '')}降一等` : '当天留意即可' /* 第九轮 X11（z9-A1、z9-T1） */}` /* 第二十轮 M4：烧灵屋等不说「安葬」；第八轮 R11-1（z9）：只有安葬、出殡降等（server/xiangzhu.ts WANG_DOWN） */ : '主祭的人、孝子被冲的当天留意即可；填了过世的人的生日，就按过世的人看') : head}）`, 4)])}</p>
      {/* 第六轮 F-51：婚嫁冲新娘、新郎，「几部书怎么说」里已说，这里不再说第二遍 */}
      {/* 一个人既当主事人又当女主人时同一句只列一次（第六轮 A-11） */}
      {[...new Set(xz.veto.filter((r) => !(ev === 'jiaqu' && /^日支\S冲女命本命/.test(r) && j?.zonghe?.why.some((w) => /冲新(娘|郎)/.test(w)))).map(p))].map((x) => <p key={x} className="is-bad">{tidy([dx ? "✕ 不宜：" : "✕ 不宜（最多只算凶）：", x.replace(/，古书说最要避开$/, '') /* 补做2（x18-B4）：结论已说「最要避开」，依据只说犯了什么 */])}</p>)}
      {xz.minor.length > 0 && !xz.veto.length && <p className="is-minor">{tidy(["△ 稍有不利：", xz.minor.map(p).join('；'), spouse])}</p>}
      {xz.minor.length > 0 && xz.veto.length > 0 && <p className="is-minor">{tidy(["△ 另有：", xz.minor.map(p).join('；')])}</p>}
      {/* 补做2（k12-R4）：既六合又相刑的，并进「✓ 六合」那一行（同日课单 heXing），不再另起一行 */}
      {hx.good.map((r) => <p key={r} className="is-good">{tidy(["✓ ", tidy(r)])}</p>)}
      {/* 第五轮 F-74：「只搬进去、不动工就不受影响」几条并成一句；F-86：太岁冲生肖已在页顶说过 */}
      {/* 第六轮 A-08（w1）：婚嫁的婚凶年、不利月这类降等不在这里列，但要说一句，不说「没有要降等的不利」 */}
      {/* 复审 g2-40：这一句是这一块的总评，放在「留意」小标题上面，不再夹在几条留意中间 */}
      {!xz.veto.length && !xz.minor.length && !xz.good.length && !(hx.xph.length > 0 && !famHit.length && !hunDown.length) && !!noneLine /* r20-8：只有相刑一条时，不先说「没有不利」再说「相刑」 */ && <p className="alm-why-note">{tidy(`· ${noneLine}`)}</p>}
      {/* 复审 g2-40：几条「留意」放在一个「留意」小标题下，每条不再以「· 留意：」开头 */}
      {(stay.length > 0 || heedNotes.length > 0 || !!otherChong || !!kidKe || hx.xph.length > 0) && <p className="alm-why-head" role="heading" aria-level={3}>另外留意</p>}
      {stay.length > 0 && <p className="alm-why-note">{tidy(`· 房子坐的那一方（大门背后）${stay.map((r) => p(r).replace(/^只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐的那一方（大门背后）/, '').replace(/^只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：/, '').replace(/^今年「五黄」到了房子坐的那一方（大门背后）$/, '今年「五黄」到了这里')).join('，又')}：${ev === 'anchuang' ? '只安床、不动工就不受影响' : ev === 'anzao' ? '只安灶、不动工就不受影响' : '只搬进去、不拆墙动土就不受影响；屋里装修按「室内装修」挑，不看朝向'}`) /* fix16 B3-14（x17）：安床、安灶页不说「只搬进去」（同日课单 noWorkTail） */}</p>}
      {heedNotes.map((r) => <p key={r} className="alm-why-note">{tidy(`· ${p(stack.includes(r) ? tipSay(r) : r)}`)}</p>)}
      {otherChong && <p className="alm-why-note">{tidy(`· ${otherChong}`)}</p>}
      {kidKe && <p className="alm-why-note">{tidy(`· ${kidKe}`)}</p>}
      {/* 第八轮 R13-3（z10）：六十女那几条是只提醒的旧俗讲究，收进折叠（D-0029）；一个人不看夫星、反目、公公、子嗣这几条 */}
      {nv60.length > 0 && (
        <details className="alm-why-all alm-tips">
          <summary><Shut t={sayPage(`还有 ${nv60Rest.length + (nv60Ban ? 1 : 0)} 条旧俗讲究（按女方出生年）`) /* 第九轮 X10：折叠标题也过这一页的叫法 */} /></summary>
          {nv60Ban && <p className="alm-why-note">{tidy(`· ${nv60Ban}`)}</p>/* 第八轮 T6.2（安床 2/26）：几条「时辰不要选」合成一句 */}
          {nv60Rest.map((r) => <p key={r} className="alm-why-note">{tidy(`· ${minnanPlain(plainLine(r)).replace(/（只提醒[^）]*）$/, '')}`)}</p>)}
        </details>
      )}
      {/* 补做2（z8-T2）：书上两说（如庚年贵人丑未、寅午）只提醒、不改等级，对一般人太细，收进折叠 */}
      {liang.length > 0 && (
        <details className="alm-why-all alm-tips">
          <summary><Shut t={`书上另有一说（${liang.length} 条，不影响等级）`} /></summary>
          {liang.map((r) => <p key={r} className="alm-why-note">{tidy(`· ${p(r)}`)}</p>)}
        </details>
      )}
      {chongKind && <p className="alm-why-note">{tidy(`· ${chongKind}`)}</p>}
      {/* 第八轮 T3.4（k12、z2、z6）：配合栏不讲「相合没有因此升一等」（原 noRaise 一行删去）；X5-1（w7、n1）那句写明好在哪、逢了什么，照留 */}
      {mix && <p className="alm-why-note">{tidy(`· ${mix}`)}</p>}
      {hx.xph.length > 0 && <p className="alm-why-note">{tidy(`· ${j && !isGood(j) ? xphLine(hx.xph).replace(/，影响不大$/, '') /* r17-4：这天本来就不宜，不说「影响不大」 */ : xphLine(hx.xph)}`)}</p>}
      {famLine && <p className="alm-why-note">{tidy([<b key="b">家里人</b>, `：${famLine}。`])}</p>}
    </div>
  );
}

/** 「最好的时辰」一行（没填「我家」时；婚嫁写「迎亲、拜堂」）：和分享、出日课同一挑法，夜里的另说一句（第四轮 C-01、C-02、C-04、C-28）。 */
/** landingHs：从分享链接打开、正看分享的那一天时，链接里的好时辰（fix16 B2-05c：不说「分享出去写的也是这个」，说和分享时的同不同）。 */
const landTail = (best: { zhi: string }[], landingHs: string[], paren = false) => { const t = !landingHs.length ? '' : byClock(best).map((h) => h.zhi).join('') === landingHs.join('') ? '和分享时写的一样' : '这是按你这里算的；分享时写的见上面「好时辰」'; return t && (paren ? `（${t}）` : `${t}。`); };
/** 第九轮 X5（x18-T5）：时段里的好时辰都在交节以前（时辰盘标「大吉（交节前，按上月）」）时，「X–Y 点没有好时辰」改说清楚。 */
const preJieGood = <L extends string | undefined>(line: L, hours: { zhi: string; verdict: string; notes?: string[] }[], win: string | undefined, n: number) =>
  !n && hours.some((h) => (win ?? hourWindow()).includes(h.zhi) && jieTag(h) === '交节前，按上月' && ['大吉', '吉', '次吉'].includes(h.verdict)) ? line?.replace(/^(\d+–\d+ 点)没有好时辰/, '$1的好时辰都在交节以前，不推荐；交节以后也没有好时辰') as L : line;
function BestLine({ hours, ban, hard, win, ev, landingHs }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; hard?: Set<string>; win?: string; ev: EventId; landingHs?: string[] }) {
  const best = bestHours(hours, ban, win).hours, n = best.length, da = best.filter((h) => h.verdict === '大吉');
  const line0 = preJieGood(hoursLine(hours, ban, win, ev, hard), hours, win, n), says = (xs: typeof best) => byClock(xs).map((h) => recLabel(h, ev)).join('、');
  // 有大吉又有吉的分开说，下面表里才对得上「最好」（盲审四 v11m-9）
  const line = da.length && da.length < n && line0?.startsWith('好时辰：') ? line0.replace(says(best), `${says(da)}；${says(best.filter((h) => h.verdict !== '大吉'))}也好`) : line0;
  if (!line || !HOURS_LINE.test(line)) return null;
  const first = da.length > 1 && line0?.startsWith('好时辰：') ? `；先挑${best[0].zhi}时` : ''; // 卡上只写了最好的一段，这里列几段的说清先挑哪段（盲审七 y34f-7）
  const night = nightGood(hours, ban, win);
  // fix16 B3-09（w7）：「能用的只在时段外：……」已列出时段外的时辰，不再折一个「时段外还有」说第二遍
  const outSaid = n === 0 && /能用的只在时段外：/.test(line);
  return (
    <>
      <p className="alm-why-note alm-best-line">{/* 第五轮 C-14：出行直说几点出门 */}{tidy((ev === 'jiaqu' ? '迎亲、拜堂（按嫁娶挑时辰）：' : ev === 'chuxing' ? '几点出门：' : '') + (outSaid ? line.replace(/(能用的只在时段外：[^；]*)/, `$1（${nightUse(ev, night.some((h) => h.zhi === '卯' || h.zhi === '寅'), night.some((h) => h.zhi === '辰'), EVE(night))}）`) : line).replace(/^好时辰：/, ev === 'jiaqu' || ev === 'chuxing' ? '' : '最好的时辰：') + first + ((t) => t && `；${t}`)(outSaid || ev === 'jiaqu' || ev === 'chuxing' ? '' : halfMorning(hours, ban, win)) + (landingHs ? landTail(bestHours(hours, ban, win).hours, landingHs, true) : ''))}</p>
      <OtherHours hours={hours} ban={ban} win={win} why={(h) => hourBads(h)} skip={n ? undefined : xphFallback(hours, ban, win ?? hourWindow(), hard)?.h.zhi} />
      {/* 第十轮 p29-6、p09-4：先说能用的钟点，交节是怎么回事收起来 */ jieSay(hours) && <details className="alm-why-all"><summary><Shut t="为什么早些的时辰不能用" /></summary><p className="alm-why-note">{tidy(`${jieSay(hours)}。`)}</p></details>}
      {((xs) => xs.length > 0 && !outSaid && <NightGood hours={xs} win={win} ev={ev} />)(/；中午以后能用的有/.test(line) ? night.filter((h) => !'午未申酉'.includes(h.zhi)) : night)}
    </>
  );
}

/**
 * 推荐时辰的两句补充：祈福推荐到酉时时说寺庙多已关门（第五轮 C-24）；看的是今天、推荐的时辰都已过去时直说（C-27）。
 */
/** 请客吃席不挑时辰：时辰盘收起来，不在眼前摆一格格红「凶」（第十轮 p15-3）。 */
const MaybeFold = ({ on, say, children }: { on: boolean; say?: string; children: ReactNode }) => (on ? <details className="alm-why-all"><summary><Shut t={say || '讲究时辰的，看十二时辰'} /></summary>{children}</details> : <>{children}</>);
/** 第十轮 p15-3：请客吃席直接说中午照常开席；讲究的往后挪到哪一段。 */
function noonSay(hours: NonNullable<AlmanacBasisAnswer['hours']>): string {
  const v = (z: string) => hours.find((h) => h.zhi === z)?.verdict ?? '';
  const zs = ['未', '申', '酉', '戌'], a = zs.findIndex((z) => !/凶/.test(v(z)));
  if (!/凶/.test(v('午'))) return '中午、晚上按习惯的时间开席就行，不用挑时辰';
  // 只说连着能用的那一段：15 点后入席、17 点起又是大凶，照着订晚饭正好落在里头（盲审五 w18m-3）
  let b = a; while (b >= 0 && b < 4 && !/凶/.test(v(zs[b]))) b++;
  return `中午 12 点开席照常，古书没有给开席另定忌时${a < 0 ? '' : b < 4 ? `；讲究的挑 ${13 + a * 2}–${13 + b * 2} 点入席，再往后又标凶，要办晚宴又介意的，另挑一天` : `；讲究的放到 ${13 + a * 2} 点后入席`}`;
}
/** 第十轮 p26-6：依据里的书名点得进典籍；典籍里没有的照旧是字。 */
/** 给了事项和月支的，点进去落到讲这件事（《董公》讲这个月）的那一节（第十轮复测 p26-6）。 */
const BookName = ({ t, ev, m }: { t: string; ev?: string; m?: string }) => { const h = bookHref(t, ev, m); return h ? <a className={`alm-book-go${t.endsWith('》') ? ' is-shu' : ''}`} href={h}>{tidy(t)}</a> : <>{tidy(t)}</>; };
function HourNotes({ hours, ban, win, ev, date }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; win?: string; ev: EventId; date: string }) {
  const best = bestHours(hours, ban, win).hours;
  const ended = endedHours(date, best);
  const over = best.length > 0 && best.every(h => ended.has(h.zhi));
  const all = endedHours(date, hours);
  const left = hours.filter((h) => !all.has(h.zhi) && !ban.has(h.zhi) && !/凶/.test(h.verdict)); // r40-12：夜里只剩凶的，不叫人去盘里挑
  return (
    <>
      {ev === 'qifu' && best.some((h) => h.zhi === '酉') && <p className="alm-why-note">{tidy('去寺庙的留意：多数寺庙傍晚就关门，酉时（17–19 点）适合在家上香、还愿。')}</p>}
      {!over && ended.size > 0 && <p className="alm-why-note">{tidy(["今天的", [...ended].join('、'), "时已过。还可看", best.filter(h => !ended.has(h.zhi)).map(h => h.zhi).join('、'), "时。"])}</p>}
      {over && !NO_HOUR.has(ev) /* 开席按订好的钟点，不说「剩下的都不好」（盲审三 t16m-7） */ && <p className="alm-why-note">{tidy(`推荐的时辰今天都已经过了；${left.length ? `今天还要办的，${left.map((h) => hourLabel(h)).join('、')}不凶，可以用` : '剩下的都不好，不急的另挑一天' /* 明天可能是凶（r27d-1） */}。`)}</p>}
    </>
  );
}

/** 时段里没进推荐的（第五轮 C-06、C-05）：次吉的也能用；犯这件事专门忌讳的不推荐，说清为什么。say：按你家挑时给原因。 */
function OtherHours({ hours, ban, win, why, say, skip }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; ban: Set<string>; win?: string; why: (h: NonNullable<AlmanacBasisAnswer['hours']>[number]) => string; say?: (h: NonNullable<AlmanacBasisAnswer['hours']>[number]) => string; skip?: string }) {
  const { more, second, flawed: flawed0 } = dayOthers(hours, ban, win);
  const flawed = flawed0.filter((h) => h.zhi !== skip); // 第九轮 X5：上面已退一步给了的时辰，这里不再「不推荐」
  return (
    <>
      {more.length > 0 && <p className="alm-why-note">{tidy(`${more.map((h) => hourLabel(h)).join('、')}也很好。`)}</p>}
      {/* 1.26.0（D-0022 第 20 点）：时段内的次吉当可选，写「也可以」 */}
      {/* 第三次回归 t2（pk3 照实记录）：备选也是给人用的，相刑相破相害和推荐行同一说法「只作提醒，不影响推荐」 */}
      {second.length > 0 && <p className="alm-why-note">{tidy(`也可以（次吉，比上面差一点）：${second.map((h) => `${hourLabel(h)}${say ? `，${recMind(say(h))}` : ''}`).join('；')}`)}</p>}
      {flawed.length > 0 && <p className="alm-why-note">{tidy(`不推荐：${flawed.map((h) => `${hourLabel(h)}，${why(h) || '这件事忌这个时辰'}`).join('；')}`)}</p>}
    </>
  );
}

const wangGzOf = (z?: Zhu) => z?.wang;
/** 看病的时辰收起来（第六轮 C-11，D-0023 第 24 点）。 */
const shutFold = (on: boolean, node: ReactNode) => (on ? <section className="alm-basis"><details className="alm-more"><summary><Shut t="老书怎么说这天" /></summary>{node}</details></section> : node);
const qiuyiFold = (on: boolean, node: ReactNode) => (on ? <details className="alm-why-note"><summary><Shut t="想讲究的，看时辰" /></summary>{node}</details> : node);
/** 按店铺排时辰时，「房子朝向」说成店门（第五轮 C-01）。 */
// 第六轮 B-20：「房子坐的那一方（大门背后）」也换成店
const shopWord = (s: string, shop?: string) => (shop ? s.replace(/房子(这个)?朝向/g, `「${shop}」大门朝向`).replace(/房子坐的那一方（大门背后）/g, `「${shop}」坐的那一方（店门背后）`).replace(/房子坐向/g, `「${shop}」的坐向`) : s);

const EVE = (hs: { zhi: string }[]) => hs.some((h) => '酉戌'.includes(h.zhi));
/** 推荐时段外的吉时（D-0021 第 16 点）：折起来另列，不叫首选。 */
function NightGood({ hours, win, ev }: { hours: { zhi: string; range: string; verdict: string; notes?: string[] }[]; win?: string; ev?: EventId }) {
  // 1.26.0（D-0022 第 12 点）：出殡下葬先挑上午，午后能用的另列
  const am = win === hourWindow('anzang');
  return (
    <details className="alm-why-note is-night">
      {/* 第五轮 C-04：不说「一般用不上」——赶早班车、清早出发的正用得上 */}
      {/* 第六轮 C-01：按事说，「出发」只给出行 */}
      {/* 第五轮 C-16（回归）：凌晨、夜里的不叫「午后」 */}
      <summary>{tidy(am ? `${[hours.some((h) => '午未申酉'.includes(h.zhi)) && '午后', hours.some((h) => !'午未申酉'.includes(h.zhi)) && '夜里、凌晨'].filter(Boolean).join('和')}能用的还有 ${hours.length} 个吉时（出殡下葬一般不过午，按当地习惯）` : ((u) => `另有 ${hours.length} 个吉时在清早或夜里${/^(清早、)?夜里办的可用$/.test(u) ? '' : `（${u}）`}`)(nightUse(ev, hours.some((h) => h.zhi === '卯' || h.zhi === '寅'), hours.some((h) => h.zhi === '辰'), EVE(hours))) /* 复审 g2-42：括注只是把「清早、夜里」再说一遍的不加；出行、理发等按事说的照留（第六轮 C-01） */)}</summary>
      {/* 通读 C31：出殡下葬先列午后的，再列夜里、凌晨的，各按钟点 */}
      {tidy((am ? [...hours].sort((a, b) => ((ZHI12.indexOf(a.zhi) + 6) % 12) - ((ZHI12.indexOf(b.zhi) + 6) % 12)) : byClock(hours)).map((h) => `${hourLabel(h)}${h.verdict}`).join('、')) /* 全角括号后不再加空格 */}
    </details>
  );
}

/**
 * 按你家挑时辰：直接取自下面的时辰盘（已合入你家的冲合与化解），不另算。
 * 第四轮 C-01、C-02：和「最好的时辰」、分享、出日课同一张清单（7–21 点的大吉、吉），每个写合你家的理由；夜里的另起一行「夜里还有」；
 * 写明是谁（C-09）；凶日先说一句（C-20）。时辰吉凶不改。
 */
/** shop：按店铺的大门排时辰时的店名（第五轮 C-01：理由不说「房子朝向」，标题不说「按你家」）。 */
function XzHours({ other, alt, fine, date, hours, owners, ban, hard, win, badDay, ev, grave = false, jiaWord = '我家', shop, ppl, landingHs }: { /** 家里另一位的生肖（地支） */ other?: string; alt?: string; fine?: boolean; date: string; landingHs?: string[]; hours: NonNullable<AlmanacBasisAnswer['hours']>; owners: Record<string, string>; ban: Set<string>; hard?: Set<string>; win?: string; badDay: boolean; ev: EventId; grave?: boolean; jiaWord?: string; shop?: string; ppl?: HourPeople }) {
  const [jia] = useSeenJia();
  // 第四轮 F-14（n3）：丧葬说坟的坐山，不说房子
  const name = (w: string) => shopWord(plainXz(w, jia.single, grave, owners), shop);
  const mine = (l: string[]) => l.filter((w) => w.startsWith('你家：')).map((w) => name(w.slice(3)));
  const say = (h: (typeof hours)[number], rec = false) => {
    const raw = h.good.filter((w) => w.startsWith('你家：')).map((w) => w.slice(3));
    const fix = [...new Set(raw.map(xzFixWhat).filter(Boolean))];
    const rest = raw.filter((w) => !xzFixWhat(w)).map(name);
    const who0 = grave ? (ppl?.some(([n]) => n === '过世的人') ? '冲过世的人的生肖' : '冲主祭的人的生肖') : jia.single ? '冲你的生肖' : '冲家里人生肖';
    const xz = fix.length ? [...rest, `能化解这天${fix.join('、').replace(/冲家里人生肖/g, who0) /* 第八轮 X6-3（z10）、R11-1（z9） */}的不利`] : rest;
    // 没有合你家的，就用时辰盘那一句（等级怎么来的、降了什么都在里面）
    const flaw = hourBads(h, name);
    // 第五轮 A-46：大吉不说「打了折扣」，说吉多于凶
    // 第六轮回归 C-09、C 新发现：「能化解这天五行耗泄房子朝向」按店铺写店、安葬写坟的坐山
    // 第六轮回归 C-15：合你家的理由后面也带上相刑相破害提醒（原来漏了，推荐第二名的提醒看不到）；推荐里只说「只作提醒」，不叫人避开推荐的时辰
    if ([...xz, ...h.good, ...h.bad].some((t) => /时辰化解不了/.test(t))) return '这天冲得太重，时辰化解不了，只在不得不这天办时参考'; // 第八轮 X7-5（k23）
    const mind = xz.length ? mindOf(h, ppl, shop, flaw) : []; // 第九轮 X5（v13-T2）：前面已说「和这天有些不和」的，不再接「只是和这天稍有相犯」
    const out0 = xz.length ? `${xz.join('；')}${flaw ? (h.verdict === '大吉' ? `；虽${flaw}，吉多于凶` : `；但${flaw}，所以差一点`) : ''}${mind.length ? `；只是${mind.join('、')}，介意的可避开` : ''}` : hourWhy(h, name, ppl, shop).replace(/。$/, '');
    const out = rec ? recMind(out0) : out0;
    return grave ? out.replace(/房子(这个)?朝向/g, '坟的坐山') : shopWord(out, shop);
  };
  const xiong = (h: (typeof hours)[number]) => h.verdict === '凶' || h.verdict === '大凶';
  const { hours: best, fallback } = bestHours(hours, ban, win);
  const ended = endedHours(date, best);
  const lead = leadHour(ev, best.filter((h) => !ended.has(h.zhi))), rank = (h: (typeof best)[number]) => (h === lead ? 0 : ended.has(h.zhi) ? 2 : 1); // 卡上推荐的那个排头一个
  const displayHours = [...best].sort((a, b) => rank(a) - rank(b));
  const night = nightGood(hours, ban, win);
  const span = windowText(win ?? hourWindow());
  const u = usableWhenNone(hours, ban, win ?? hourWindow());
  const xf = xphFallback(hours, ban, win ?? hourWindow(), hard);
  // fix15 T3：盘上不凶、只因这件事另有忌不推荐的（和时辰盘上标「不推荐」同一份）
  const offs = byClock(hours.filter((h) => !xiong(h) && (noRec(h) || ban.has(h.zhi))));
  const lab = (h: (typeof hours)[number]) => `${hourLabel(h).slice(0, -1)}，${h.verdict}）`;
  // 第八轮 X7-1（x2）：签约不列半夜、凌晨的时辰（像凑数），只留上班前的辰时、下班后的戌时
  const outU = ev === 'qiyue' ? u.out.filter((h) => '辰戌'.includes(h.zhi)) : u.out;
  const pmU = u.calm.length || u.after.length ? [] : pmOut(u.out, win ?? hourWindow());
  const noneWay = pmU.length ? `；中午以后能用的有${pmU.map(lab).join('、')}` : u.calm.length ? `，不凶的有${byClock(u.calm).slice(0, 2).map(lab).join('、')}` : u.after.length ? `；交节以后能用的只有${[...u.after.map(afterLabel), ...(win === '卯辰巳' ? u.out.filter((h) => '午未申'.includes(h.zhi)).map(lab) : []) /* 午后也算（盲审五 w51m-1） */].join('、')}` : outU.length ? `，能用的只在时段外：${byClock(outU).map(lab).join('、')}（${nightUse(ev, outU.some((h) => h.zhi === '卯' || h.zhi === '寅'), outU.some((h) => h.zhi === '辰'), EVE(outU))}）；白天办的，建议另挑一天` : offs.length ? `；时辰盘上不凶的只有${offs.map(lab).join('、')}，这件事另有忌（见下面「不推荐」），也不能用；建议另挑一天` : '，时辰盘上也没有不凶的；建议另挑一天';
  // 第五轮 C-25：白天办的事不列夜里冲你家的时辰（时段外的本来就不推荐）
  const bad = hours.filter((h) => xiong(h) && mine(h.bad).length && (win ?? hourWindow()).includes(h.zhi));
  return (
    <div className="alm-xz-hours">
      {/* 复审 g2-41：已在时辰区标题下，这里只是一个小标题 */}
      <p className="alm-xz-head">按{shop ?? jiaWord}挑时辰{ev === 'jiaqu' ? '（迎亲、拜堂）' : ev === 'chuxing' ? '（几点出门）' : ev === 'kaoshi' ? '（几点出门去考试、面试）' : ''}</p>
      {badDay && <p className="alm-why-note">{tidy('下面的时辰只在不得不这天办时参考。') /* 第九轮 X6（z9-A3、z10-A2）：顶上已说这天不宜，这里不再说第二遍 */}</p>}
      {best.length ? (
        <>
          {fallback && <p className="alm-why-note">{tidy([span, "里最好的是次吉："]) /* 第九轮 X5（z2-T2）：只有一个不说「这几个」 */ /* 第八轮第二轮 z2：不说「没有大吉、吉的时辰，也可以」 */}</p>}
          {displayHours.filter((h) => !ended.has(h.zhi)) /* 第十轮 y3-T1：已过的时辰不再列，上面一句已说哪几个过了 */.map((h) => <p key={h.zhi}>{tidy([<b>{tidy([recLabel(h, ev), h.verdict])}</b>, "：", tidy(say(h, true))])}</p>)}
          {!badDay && landingHs && landingHs.length > 0 && <p className="alm-why-note">{tidy(landTail(best, landingHs))}</p>}
          {/* fix16 B3-26（k9）：推荐只在下午等，考试、面试定在别的时辰的怎么办 */}
        </>
      ) : <p className="alm-why-note">{/* 第六轮 C-08、回归 C-06：和分享、卡上同一份（usableWhenNone），交节后段能用的直说；R-YXJ-2D0-009：婚嫁只剩刑破害新人的，退一步列一个 */}{tidy(xf ? `${fine ? '日子好，只是' : ''}${xphSay(xf, win ?? hourWindow()).replace('介意的另挑一天', alt || '介意的另挑一天')}。` : [preJieGood(`${span}没有好时辰`, hours, win, 0), noneWay, "。"])}</p>}
      <OtherHours hours={hours} ban={ban} win={win} why={(h) => hourBads(h, name)} say={say} skip={best.length ? undefined : xf?.h.zhi} />
      {!badDay && ((hs) => hs.length > 0 && <p className="alm-why-note">{tidy(`${hs.map((h) => `${h.zhi}时`).join('、')}冲${owners[other!]}（属${animalOf(other!)}）。这件事先看主事的人，介意的挑别的时辰。`)}</p>)([...displayHours, ...dayOthers(hours, ban, win).more].filter((h) => other && owners[other] && !ended.has(h.zhi) && chongZhi(`甲${h.zhi}`) === other)) /* 今日页同一个时辰写着「冲你，避开」，这里不能一字不提（盲审二 s12m-3） */}
      {/* 第十轮 p29-6、p09-4：先说能用的钟点，交节是怎么回事收起来 */ jieSay(hours) && <details className="alm-why-all"><summary><Shut t="为什么早些的时辰不能用" /></summary><p className="alm-why-note">{tidy(`${jieSay(hours)}。`)}</p></details>}
      {/* fix16 B3-09（w7）：上面「能用的只在时段外」已列过这几个时辰，不再折一个「时段外还有」说第二遍 */}
      {((xs) => xs.length > 0 && (pmU.length > 0 || !(!best.length && !u.calm.length && !u.after.length && u.out.length)) && <NightGood hours={xs} win={win} ev={ev} />)(best.length ? night : night.filter((h) => !pmU.includes(h)))}
      {/* 第八轮第二轮 z8（夜班护士）：理发、洗澡、看病这类个人小事，夜里办的知道去哪看 */}
      {(ev === 'titou' || ev === 'muyu' || ev === 'qiuyi') && <p className="alm-why-note">{tidy('上夜班、夜里办的，夜里的时辰在上面的时辰盘里看。')}</p>}
      {/* 第六轮 C-03、C-04：每个时辰一行，理由去掉重复的「X时：」前缀、同一句不说两遍，两条之间写「又」 */}
      {/* 复审 g3-44：「和你（属牛）的生肖相冲」说成「和你（属牛）相冲」——属牛已说是生肖，手机上不再剩「生肖相冲」四个字单折一行 */}
      {bad.map((h) => <p key={h.zhi} className="alm-why-note">{tidy(`避开${hourLabel(h)}：${[...new Set(mine(h.bad).map((r) => r.replace(/^\S时：/, '').replace(/（属(.)）的生肖相(冲|害|刑|破)/g, '（属$1）相$2')))].join('；又')}`)}</p>)}
      <details className="alm-src">
        <summary><span>出处（5 部）</span>{/* 复审 g2-41：箭头见 review-jia.css，看得出能点 */}</summary>
        {['《协纪辨方书》', '《造命宗镜集》', '《地理正义铅弹子砂水要诀》', '《滴天髓》'].map((b) => <BookName key={b} t={b} />)}<span className="alm-nw"><BookName t="《剋择讲义》" />。</span>
        {tidy(`《滴天髓》是讲八字的书，这里只借它「通关」的道理：这天的五行克${jia.single ? '你' : '家里人'}的出生年时，挑能从中调和的时辰。`)}
      </details>
    </div>
  );
}
