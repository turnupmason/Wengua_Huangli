/**
 * 今日页日期卡里的几行小字（第十轮）：神诞（p20-2）、宝宝第几天（p40-7）、昨天问的准不准（r39-2）；宿曜页的一句 daySay 也在这里。
 * 都是有才显示；要算历法的按需加载，不进首屏主包。
 */
import { guonian } from '../domain/guonian';
import { daySay } from '../domain/suyaoDay';
export { daySay };
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { tidy, tidyUser, withGo, Zw } from './tidy';
import { scrollBehavior } from './motion';
import { land } from './stay';
import { lazyRetry, useRemote } from './common';
import { digest, homeNow } from '../services/digest';
import { leftSay } from '../domain/countdown';
import type { Ask, askToReview } from '../domain/asks';
import { dailyLeft, openDates, readDailyCal } from '../services/homeLine';
import type { RemindSet } from '../domain/remind';
import { bornKids, jiaDue, kidMarks, overdue, twinsOne, useJia } from '../services/jia';
import { nowClock } from '../domain/almanacShared';
import { isYa, lunarMD } from '../domain/ya';
import { hasNativeBridge, NO_NOTIFY } from '../services/platform';
import { ownStuff } from '../services/startup';
import { SettingsLink } from './NoNotify';
import { examDays, lastEvent, resultDays } from '../services/picked';

const DAY = 86400000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export { lunarMD };
/** 大家常拜的排前面。 */
const KNOWN = /观音|关圣|玉皇|天妃|文昌|财神|土地|灶君|药王|孔子|释迦|阿弥陀|弥勒|王母|地藏|药师|月/;
type Row = [number, number, number, 0 | 1, string];
/** 某农历日的神诞名（只取「圣诞」「成道」「成佛」，不带「十千万功德」这类话；十殿阎君不在首屏列，神诞页有）。 */
export function shenNames(rows: Row[], m: number, d: number): string[] {
  return rows.filter(([sm, sd, to, ten]) => !ten && !to && sm === m && sd === d)
    .flatMap(([, , , , t]) => t.split(/[。，]/)).map((x) => x.replace(/（.*?）/g, '')).filter((x) => /(圣诞|成道|成佛)$/.test(x))
    .map((x) => x.replace('释迦文佛圣诞', '佛诞（释迦牟尼佛圣诞）').replace(/成佛$/, '成佛日') /* 腊八、四月十五只写张英济王、钟离祖师，漏了佛（盲审七 y54f-7、12） */.replace(/圣诞$/, '诞').replace('天妃娘娘', '天妃娘娘（妈祖）') /* 写全「阿弥陀佛诞」，不只写名字（L04-I） */).sort((a, b) => Number(KNOWN.test(b)) - Number(KNOWN.test(a)));
}
let shendan: Row[] | null = null;
/** 这个农历日子是谁的神诞（没取到、没有的给空）。 */
export function useShen(lunarLabel: string): string[] {
  const [rows, setRows] = useState(shendan);
  useEffect(() => { if (!rows) import('../domain/shendanData').then((x) => setRows((shendan = x.SHENDAN)), () => {}); }, [rows]);
  return useMemo(() => { const md = lunarMD(lunarLabel); return md && rows ? shenNames(rows, ...md) : []; }, [lunarLabel, rows]);
}
export function ShenLine({ date, lunarLabel, eve = false }: { date: string; lunarLabel: string; /** 看的是今天：明天初一、十五的，先说一声要备（L04-G） */ eve?: boolean }) {
  const md = lunarMD(lunarLabel.replace(/^闰/, '')); // 闰月的初一、十五也拜；神诞仍不算闰月
  const tm = new Date(Date.parse(`${date}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
  const near = eve && !!md && [14, 29, 30].includes(md[1]);
  const next = useRemote(near ? `moon:${date}` : null, digest).data?.find((x) => x.d === tm)?.l;
  const soon = near ? /(初一|十五)$/.exec(next ?? '')?.[1] : undefined;
  const [jia] = useJia();
  const kept = `${localStorage.getItem('huangli.remind.v1') ?? ''}${localStorage.getItem('huangli.family.v1') ?? ''}`;
  const mineNow = useRemote(/"gods":\[|"god"/.test(kept) ? `baiday:${date}:${kept}` : null, () => import('../services/bai').then((m) => m.baiToday(date))).data;
  const names0 = useShen(lunarLabel), names = mineNow?.length ? [...mineNow, ...names0.filter((x) => !mineNow.some((g) => g.includes(KNOWN.exec(x)?.[0] ?? x.replace(/诞$/, ''))) /* 「土地公」和「土地正神」是同一位 */)] : names0;
  const bai = md?.[1] === 1 ? '初一' : md?.[1] === 15 ? '十五' : '';
  // 勾过初一十五、拜的神的，说下一次还有几天（N15-3）；没勾的不取历法库
  const mine = eve ? `${localStorage.getItem('huangli.remind.v1') ?? ''}${localStorage.getItem('huangli.family.v1') ?? ''}` : '';
  const bai1 = useRemote(/"(?:moon|ya)":true|"gods":\[|"god"/.test(mine) ? `bai:${date}:${mine}` : null, () => import('../services/bai').then((m) => m.baiNext(date))).data;
  const ahead = bai1 && <p className="leaf-extra"><a href={/^(明天是)?[^，]{1,3}月(初一|十五)/.test(bai1.say) ? `#/tuisuan/shendan?d=${bai1.date}` /* 初一十五先说拜神（N15-8） */ : bai1.say.startsWith('明天') ? `#/today?d=${bai1.date}` : bai1.say.includes('迎财神') ? '#/guonian?k=chuwu' /* 几点迎写在过年安排里，初五那件排最上（p04d-1） */ : `#/wode?d=${bai1.date}`}>{withGo(bai1.say)}</a></p>;
  if (soon) return ahead ? ahead : <p className="leaf-extra"><a href={`#/today?d=${tm}`}>{withGo(`明天${soon}，拜神的先备好`)}</a></p>;
  const ya = eve && !!md && isYa(...md) /* 正月不做（盲审 s19） */ && (/"ya":true|土地公/.test(mine) || lastEvent() === 'jisi' || !!jia.places?.some((p) => p.shop));
  if (ya) return <p className="leaf-extra"><a href={/"ya":true/.test(mine) ? '#/today?to=hours' : '#/tixing?to=ya'} onClick={(e) => { const h = /"ya":true/.test(mine) && document.getElementById('today-hours-h'); if (h) { e.preventDefault(); h.scrollIntoView({ behavior: scrollBehavior() }); } /* 已经在这一页，换地址不会动（N21f-2） */ }}>{withGo(`今天${md![1] === 2 ? '初二' : '十六'}，${md![0] === 12 && md![1] === 16 ? '尾牙' : md![0] === 2 && md![1] === 2 ? '头牙' : '做牙'}拜土地公${/"ya":true/.test(mine) ? '，看几点好' : '；每月前一晚提醒你？'}`)}</a></p>;
  // 从「明天初二做牙」点过来看那天：写明是做牙，几点好在下面（N21f-5）
  const yaOn = !eve && !!md && isYa(...md) && /"ya":true/.test(localStorage.getItem('huangli.remind.v1') ?? '');
  if (yaOn && !names.length) return <p className="leaf-extra"><button type="button" className="dj-inline" onClick={() => document.getElementById('today-hours-h')?.scrollIntoView({ behavior: scrollBehavior() })}>{withGo(`这天${md![1] === 2 ? '初二' : '十六'}，${md![0] === 12 && md![1] === 16 ? '尾牙' : md![0] === 2 && md![1] === 2 ? '头牙' : '做牙'}拜土地公，看几点好`)}</button></p>;
  if (!names.length && !bai) return ahead || null; // 当天就是初一十五、神诞的，只再说明天的；「十五还有 14 天」不多占一行
  // 初二、十六：拜土地公的、开店的才说（r18-30-4）；没订提醒的问一声
  const text = [names.length && `${names.slice(0, 2).join('、')}${names.length > 2 ? '等' : ''}`, bai && `${bai}，拜神、吃斋的日子`].filter(Boolean).join('；');
  return <><p className="leaf-extra"><a href={`#/tuisuan/shendan?d=${date}`}>{withGo(text)}</a></p>{bai1?.say.startsWith('明天') && ahead}</>;
}

/** 一岁以内的宝宝：第几天、离下一个日子还有几天。 */
export function kidSay(name: string, birth: string, date: string, day: string, party = false): string {
  if (!ISO.test(birth) || birth > date) return '';
  const next = kidMarks(birth).find(([, d]) => d >= date);
  if (!next) return '';
  if (next[1] === date) return next[0] === '百日' ? `${day}是${name}的百日（出生第 100 天）。` : next[0] === '满月' ? `${day}${name}满月。` : `${day}是${name}的周岁生日。`;
  return `${name}第 ${Math.round((Date.parse(date) - Date.parse(birth)) / DAY) + 1} 天${party ? '' : `，${leftSay(next[0], Math.round((Date.parse(next[1]) - Date.parse(date)) / DAY))}`}。`;
}
export function KidLine({ date, day }: { date: string; day: string }) {
  const [jia] = useJia();
  // 当天请的，上面倒数那行已经说了还有几天（N19-4）；另挑一天请的，满月那天照说（r13-B2）
  const fed = openDates(date).filter((x) => /满月|百日|周岁/.test(x.name)).map((x) => x.date);
  const says = twinsOne(bornKids(jia, date).filter((k) => ISO.test(k.birth ?? ''))).map((k) => kidSay(k.name, k.birth, date, day, day === '这天' /* 翻到别的日子，不和上面从今天起的倒数打架（盲审四 v12m-2） */ || kidMarks(k.birth).some(([, d]) => d >= date && fed.includes(d)))).filter(Boolean);
  return says.length ? <>{says.map((t) => <p key={t} className="leaf-extra">{tidy(t)}</p>)}</> : null;
}

/** 胎神那一行旁边：一下就勾「家有孕妇」，不用进「我家」一项项填（30 天验收 L05-8）。勾好就在原处说预产期去哪填。 */
export function PregCheck({ onJia }: { onJia: () => void }) {
  const [jia, save] = useJia();
  const [just, setJust] = useState(false);
  if (jia.pregnant) return <>{just && <span role="status">{tidy('记下了，每天先说胎神在哪。')}</span>}<DueAsk onJia={onJia} /></>;
  return <button type="button" className="dj-inline" onClick={() => { save({ ...jia, pregnant: true }); setJust(true); }}>家里有孕妇，每天看</button>;
}
/** 没填预产期的一直留着「填预产期」，点「先不填」才收（L05-K）。 */
export function DueAsk({ onJia }: { onJia: () => void }) {
  const [jia] = useJia();
  const [no, setNo] = useState(() => !!stored('huangli.askremind.v1').due);
  if (no || !jia.pregnant || jiaDue(jia, nowClock().day) || overdue(jia, nowClock().day)) return null;
  return <span className="due-ask"><button type="button" className="dj-inline" onClick={onJia}>{withGo('填预产期')}</button><button type="button" className="dj-inline" onClick={() => { void remind().then((m) => m.setAsked('due', 'x')); setNo(true); }}>先不填</button></span>;
}
/** 今日页一次只问一件：before 里那几件正问着，这件先让着；答完了才轮到。on 是这件自己想不想问，给的是能不能问。 */
const asks = new Set<string>(), askSubs = new Set<() => void>();
export function useAsk(id: string, on: boolean, before: string[] = []): boolean {
  const wait = useSyncExternalStore((f) => { askSubs.add(f); return () => void askSubs.delete(f); }, () => before.some((x) => asks.has(x)));
  const may = on && !wait;
  useEffect(() => {
    if (!may) return;
    const tell = () => askSubs.forEach((f) => f());
    asks.add(id); tell();
    return () => { asks.delete(id); tell(); };
  }, [id, may]);
  return may;
}
const stored = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? '{}') ?? {}; } catch { return {}; } };
const remind = () => import('../services/remind');
/** 「今天对你」下面那一行出问话、出链接，还是不出。 */
const askWhich = (today: string): '' | 'ask' | 'link' => {
  if (stored('huangli.remind.v1').daily) return '';
  const { daily: was } = stored('huangli.askremind.v1'); // 点进去看了没选就退回来的，这一行留着（r26h；原来藏一个月，回来找不着）
  if (was === 'x') return ''; // 点过「不用」的，原处什么都不留；「我的」里还能开（10-K）
  if (hasNativeBridge() && homeNow(today).sad?.(today)) return ''; // 忌日、做七这几天先不问（盲审七 y51m-11）
  return hasNativeBridge() && (!was || was === today) ? 'ask' : 'link';
};
/** 「今天对你」还没到时先占多高：四格 126，加底下那一行（盲审六 x42m-6：原来占 104，到了把宜忌往下推 70）。 */
export const forMeRoom = (today: string, line: boolean) => 126 + (line ? { ask: 48, link: 30, '': 0 }[askWhich(today)] : 0);
/**
 * 「今天对你」下面（L02-A）：App 里头一回看到自己那几格，就地问一次要不要每晚说一声明天，点一下就开；只在头一天问，答没答都不再问，留一行小字。网页发不了，给去订日历的小字。开了每天一句的不出。
 * 从每天那条提醒点进来的（#/today?me=1），先停在「今天对你」（N14-3）。
 * 说「不用」的只是不要每天这句：记着对象、家人的，接着问一声那两样要不要（N17g-5）。网页加到日历的快说完、说完了，在这里提一句（N34g-1）。
 */
export function AskDaily({ plain = false, who = '你' }: { /** 上面那块说的是谁 */ who?: string; /** 没填生日、刚办完一件的：问的是大家通用那句（N03f-1） */ plain?: boolean } = {}) {
  const today = nowClock().day;
  const [other, setOther] = useState<{ say: string; set: Partial<RemindSet>; done?: true }>();
  const [jia] = useJia(), yun = !!jia.pregnant || !!jiaDue(jia, today);
  const [st, setSt] = useState<'' | 'ask' | 'link' | '21:00' | '08:00' | 'no'>(() => askWhich(today));
  const may = useAsk('daily', st === 'ask', ['picked', 'back']);
  useEffect(() => { if (may) void remind().then((m) => m.setAsked('daily', today), () => {}); }, [may]); // eslint-disable-line react-hooks/exhaustive-deps -- 真问出来那天才记
  useEffect(() => {
    const at = () => {
      if (!/^#\/today\?(.*&)?me=1/.test(location.hash)) return;
      land(() => document.querySelector('.leaf-foryou')?.scrollIntoView?.({ block: 'center' }));
      const d = /[?&](d=\d{4}-\d\d-\d\d)/.exec(location.hash)?.[1]; // 日历里点进来看的是那天，重开还在那天
      history.replaceState(history.state, '', `#/today${d ? `?${d}` : ''}`);
    };
    at();
    window.addEventListener('hashchange', at);
    return () => window.removeEventListener('hashchange', at);
  }, []);
  const cal = !plain && !hasNativeBridge() ? readDailyCal() : undefined, left = cal ? dailyLeft(cal, today) : 99;
  if (cal && left < 4 && left > -15) return <a className="fm-daily" href="#/tixing?to=day">{tidy(left < 0 ? '日历里每天那句说完了，再放 30 天' : `日历里每天那句放到${Number(cal.to.slice(5, 7))}月${Number(cal.to.slice(8))}日，再放 30 天`)}<span className="go" aria-hidden="true"> ›</span></a>;
  if (other) return (
    <div className="fm-remind" role={other.done ? 'status' : 'group'} aria-label={other.done ? undefined : '另外说一声'}>
      <p>{tidyUser(other.done ? other.say : `好，每天那句不说。${other.say}，到时说一声？`)}{other.done && other.say === NO_NOTIFY && <SettingsLink />}</p>
      {other.done ? <a href={`#/tixing?to=${other.set.ta ? 'ta' : 'birth'}`}>{withGo('看看、改改')}</a> : <><button type="button" className="is-main" onClick={() => void remind().then(async (m) => setOther({ ...other, done: true, say: (await m.turnOn(other.set)) ? '好，到时说一声。' : m.NO_NOTIFY }), () => {})}>好</button><button type="button" className="is-quiet" onClick={() => setOther(undefined)}>不用</button></>}
    </div>
  );
  if (!st) return null;
  if ((st === 'link' || (st === 'ask' && !may)) && (plain || guonian(today).spring === today /* 大年初一不请人开提醒，让出一行给「宜」 */)) return null;
  if (st === 'link' || (st === 'ask' && !may)) return <a className="fm-daily" href="#/tixing?to=day">{tidy('每天早上或晚上，提醒我看一句')}<span className="go" aria-hidden="true"> ›</span></a>;
  const on = (daily: '21:00' | '08:00') => void remind().then(async (m) => { m.setAsked('daily', 'on'); setSt((await m.turnOn({ daily })) ? daily : 'no'); }, () => {});
  // D-0047 第 78 条：头一天这一块原来高 93（一句话、三颗按钮两行），iPhone 17 上把首屏四样里的「宜」挤到底栏下面（创始人第七轮定过首屏四样优先）。
  // 收成一行：照他来的钟点给默认——早上 5 点到 11 点来的问早上那句，别的钟点（半夜还没睡的也算）问晚上那句；另一个钟点点了「好」以后在「改钟点」里换
  const h = nowClock().h, am = h >= 5 && h < 11;
  if (st === 'ask') return (
    <div className="fm-remind is-ask" role="group" aria-label="每天说一声">
      <p><span className="alm-nw">{am ? '每早 8 点说一声' : '每晚 9 点说一声'}</span><Zw /><span className="alm-nw">{`${am ? '今天' : '明天'}${plain ? '宜什么' : `对${who}怎样`}？`}</span></p>
      <span className="fm-yn"><button type="button" className="is-main" onClick={() => on(am ? '08:00' : '21:00')}>好</button><button type="button" className="is-quiet" onClick={() => { void remind().then((m) => { m.setAsked('daily', 'x'); setOther(m.otherAsk()); }, () => {}); setSt(''); }}>不用</button></span>
    </div>
  );
  // 点了「好」以后（2026-12-24）：和问话同一种一行、高 36，下面的好时辰、宜不再往下跳 52（原来一句话＋下一行两个链接，高 88）。
  // 两个链接包成一组：一行放不下（375 宽）整组折到第二行，不让一个单独掉下去。没允许通知那句长，照旧多行（.is-said 不加）
  return (
    <div className={st === 'no' ? 'fm-remind' : 'fm-remind is-said'} role="status">
      <p>{tidy(st === 'no' ? NO_NOTIFY : st === '21:00' ? '好，每晚 9 点说明天。' : '好，每早 8 点说今天。')}{st === 'no' && <SettingsLink />}</p>
      <span className="fm-links"><a href="#/tixing?to=day"><span>{withGo('改钟点')}</span></a>{yun ? <a href="#/tixing?to=yun"><span>{withGo('锁屏上不写怀孕的事')}</span></a> /* 头一次开就告诉她能关（盲审七 y56f-5） */ : <a href="#/tixing?to=desk"><span>{withGo('放到桌面上')}</span></a>}</span>
    </div>
  );
}

const NextOn = lazyRetry(() => import('./NextThing').then((m) => m.NextOn), '下一件');
/** 昨天问的那一课准不准（第十一轮 r39-2，domain/asks.ts）：一行，点了就记下；看病、轻生这类不会被记。只读这台设备，不联网。 */
export function AskBack({ today }: { today: string }) {
  const [x, setX] = useState<{ back: ReturnType<typeof askToReview>; name: string; mark: (a: Ask, hit: boolean | null) => unknown; later: (a: Ask) => unknown } | null>(null);
  const [done, setDone] = useState<'' | '记下了。' | '好，不再问。' | '好，过几天再问你。'>('');
  useEffect(() => { if (!ownStuff()) return; /* 没占过的不用下那一百多 KB */ let on = true; import('../domain/asks').then(async (m) => { const back = m.askToReview(today, undefined, examDays(), resultDays()); if (back) m.seenAsk(back.ask, today); const name = back ? await import('../domain/xiaoliuren').then((k) => m.askNameOf(back.ask.q, k.askKindOf(back.ask.q)), () => m.ASK_NAME) : ''; if (on) setX({ back, name, mark: m.markAsk, later: (a) => m.askLater(a, new Date(Date.parse(today) + m.LATER_DAYS * DAY).toISOString().slice(0, 10)) }); }).catch(() => { /* 断网：下次再问 */ }); return () => { on = false; }; }, [today]);
  useAsk('back', !!x?.back && !done);
  if (!x?.back) return null;
  const { ask, when } = x.back;
  const put = (hit: boolean | null) => { x.mark(ask, hit); setDone(hit === null ? '好，不再问。' : '记下了。'); };
  return (
    <div className="today-ask-back" role="status">
      {done ? <><p>{done}<a href="#/tuisuan/xiaoliuren">去看我的占问<span className="go" aria-hidden="true"> ›</span></a></p>{done === '记下了。' && !resultDays().includes(today) /* 倒数那一行已经摊开问了 */ && /考(?!虑)|成绩|及格|挂科/.test(ask.q) && <Suspense fallback={null}><NextOn /></Suspense>}</> : <>
        <p>{tidyUser(`${when}问的${x.name}，掐到${ask.gong}。准不准？`) /* 那一宫顺不顺，点「看是哪件」再看，不隔几天又念一遍（r06h-4） */}<a href="#/tuisuan/xiaoliuren?my=1">{withGo('看是哪件')}</a></p>
        <div className="shun-btns" role="group" aria-label="准不准"><button type="button" onClick={() => put(true)}>准</button><button type="button" onClick={() => put(false)}>不准</button><button type="button" onClick={() => { x.later(ask); setDone('好，过几天再问你。'); }}>还不知道</button></div>
        <button type="button" className="today-ask-x" aria-label="这一课不用再问" onClick={() => put(null)}>×</button>
      </>}
    </div>
  );
}
