/**
 * 日历订阅（D-0038 第四节第 4 条）：网页版没法可靠地定时提醒，订一次由手机日历负责。
 * GET /api/almanac/cal.ics?k=moon,jie,day,god&g=观音菩萨,财神&tzn=…&lang=zh-Hant（g：订哪几位神的神诞，p20-3）。不带任何个人资料；定好的日子、家人生日走「加到日历」存成文件。
 */
import { festOf, tzFnOf, validDay } from './almanac';
import { dayFacts } from './yuxiaji';
import { leafAnswer, oftenOf } from './almanac';
import { digestOf, hoursOn, type LeafFor } from './digest';
import { mineDays } from '../src/domain/digest';
import { noBig, talkOf } from '../src/domain/talk';
import { cutEarly } from '../src/domain/decisive';
import { leafDay } from '../src/domain/leafDay';
import { icsCalendar, type IcsDay } from '../src/domain/ics';
import { toFanFor } from '../src/domain/fanti';
import { festLead } from '../src/domain/plain';
import { seasonHour, seasons } from '../src/domain/season';
import { bigDays, bigSay, yaName } from '../src/domain/remind';
import { isYa } from '../src/domain/ya';
import { eveHome } from '../src/domain/callHome';
import { SHEN, shenDays } from '../src/domain/lunarNext';
import { jieNote, jiesOf } from '../src/domain/jieQuotes';

const SITE = 'https://wengualabs.com/huangli/app/';
const KINDS = ['moon', 'ya', 'nian', 'jie', 'day', 'god'] as const;
/** 过年要备东西的几天，前一晚响（r18-30-2）；廿四的南方小年不接着响第二次，廿三那条里写了。 */
const NIAN = /^(weiya|xiaonian2?|chuxi|chuwu|kaigong|chujiu)$/;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * 同一天只留一条（第十一轮 r37-9：「八月十五」「中秋」占两行，手机一天只显示两三条）：「中秋（八月十五）」「观音菩萨神诞（二月十九）」。
 * 说明逐条接着写；有一条要提醒的就提醒。每天一句自己带着节日名，并进来时放在后面。
 */
export function oneADay(days: IcsDay[]): IcsDay[] {
  const kind = (d: IcsDay) => d.uid!.split('-')[0];
  const by = new Map<string, IcsDay[]>();
  for (const d of days) by.set(d.date, [...(by.get(d.date) ?? []), d]);
  return [...by.values()].map((xs) => {
    if (xs.length < 2) return xs[0];
    const of = (k: string) => xs.filter((x) => kind(x) === k).map((x) => x.title);
    const main = [...new Set([...of('nian'), ...of('jie'), ...of('god')])].join('、');
    const moon = of('moon')[0] ?? of('ya')[0];
    const head = main ? `${main}${moon ? `（${moon}）` : ''}` : moon;
    const day = of('day')[0];
    return {
      ...xs[0], title: [head, day && !head.includes(day) ? day : ''].filter(Boolean).join('，'), note: xs.flatMap((x) => x.note?.split('\n') ?? []).filter((n, i, all) => n && !all.some((m, j) => j !== i && m.includes(n) && (m !== n || j < i))).join('\n'),
      hours: xs.find((x) => x.hours)?.hours, url: xs.find((x) => x.url)?.url, quiet: xs.every((x) => x.quiet), eveAt: xs.find((x) => x.eveAt)?.eveAt, ...(xs.some((x) => x.late) && xs.every((x) => x.late || x.quiet) ? { late: true as const } : {}),
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
}
const CN_ONLY = /^(weiya|xiaonian2?|nian28|chuer|chusan|chuwu|chuqi|kaigong|chujiu)$/;
/** 参数不对返回 null（400）。 */
export function calendarOf(params: URLSearchParams, now = new Date(), leafFor?: LeafFor): string | null {
  const ks = (params.get('k') ?? '').split(',');
  const tz = tzFnOf(params.get('tzn'));
  if (tz === null || !ks.length || ks.some((k) => !(KINDS as readonly string[]).includes(k))) return null;
  const z = params.get('zao'), zao = z === '23' || z === '24' ? z : undefined;
  const gods = (params.get('g') ?? '').split(',').filter(Boolean);
  if (ks.includes('god') && (!gods.length || gods.some((g) => !SHEN.some(([n]) => n === g)))) return null;
  const mt = params.get('mt') ?? ''; // 初一十五前一晚几点说
  if (mt && !/^([01]\d|2[0-3]):[0-5]\d$/.test(mt)) return null;
  const ring = params.get('jr') === '1'; // 节气和节日也要前一晚响
  const out: IcsDay[] = [];
  // 古书里的一句、书名、网址；一年一回的节日节气都带
  // 两件撞在一天的都写（r26i-2：2028年1月20日标题是大寒，里面却是小年的话）
  const book = (d: string) => jiesOf(d).map((k) => jieNote(k, SITE, params.get('lang') === 'zh-Hant')).join('\n');
  // 人在国外的，除夕那条写上国内几点开饭、几点跨年，和一次放进去的那份一样（N34f-2）
  const home = (d: string) => { const s = eveHome(d, params.get('tzn') ?? 'UTC'); return s && `${s}。`; };
  // 从昨天起：各地日子差不到一天
  const t0 = Date.parse(iso(now.getTime() - 864e5));
  // seasons 每样只给最近一次；开头一个半月里的，四百天内还有第二次（r26i-2：第二年 1 月没有小年）
  const jies = [...new Map([t0, t0 + 46 * 864e5].flatMap((t) => seasons(iso(t), true, zao)).map((s) => [s.key + s.date, s])).values()].filter((s) => s.date < iso(t0 + 400 * 864e5));
  for (let i = 0; i < 400; i++) {
    const date = iso(t0 + i * 864e5);
    const f = dayFacts(date);
    if (ks.includes('moon') && (f.lunarDay === 1 || f.lunarDay === 15)) out.push({ title: f.lunarLabel, date, note: '拜神、上香、吃斋的，这天是正日子。', uid: `moon-${date}`, ...(mt ? { eveAt: mt } : {}) });
    if (ks.includes('ya') && isYa(f.lunarMonth, f.lunarDay)) out.push({ title: `${f.lunarLabel}${f.lunarLabel.startsWith('腊') && ks.includes('nian') ? '' : `，${yaName(f.lunarLabel)}`}`, date, note: '拜土地公的，香烛供品前一晚备好。', uid: `ya-${date}` });
    const jie = [festOf(f), f.jieqi].filter(Boolean);
    if (ks.includes('jie') && jie.length) out.push({ title: jie.join('、').replace('龙头', '龙抬头'), date, note: [festLead(jie, []), jie.includes('除夕') && !ks.includes('nian') && home(date), book(date)].filter(Boolean).join('\n') || undefined, quiet: !ring, uid: `jie-${date}` });
  }
  // 过年安排里有、日历库没有的：尾牙、小年、初二到初九（N34-5）
  if (ks.includes('jie')) for (const s of jies) if (CN_ONLY.test(s.key) && !(ks.includes('nian') && NIAN.test(s.key))) out.push({ title: s.name, date: s.date, note: [`老习俗：${s.what}`, book(s.date)].filter(Boolean).join('\n'), quiet: !ring, uid: `jie-${s.key}-${s.date.slice(0, 4)}` });
  if (ks.includes('nian')) for (const s of jies) if (NIAN.test(s.key)) { const at = seasonHour(s, hoursOn(s.date, tz).h || undefined); out.push({ title: s.name, date: s.date, note: `老习俗：${s.what}${at && `${at}。`}${s.key === 'chuxi' ? home(s.date) : ''}${book(s.date) ? `\n${book(s.date)}` : ''}`, ...(s.key === 'xiaonian2' ? { quiet: true as const } : {}), uid: `nian-${s.key}-${s.date.slice(0, 4)}` }); }
  if (ks.includes('god')) for (const x of shenDays(gods, iso(t0))) out.push({ title: x.what ?? `${x.name}神诞` /* 正月初五是迎财神、六月十九是观音成道，不都叫神诞 */, date: x.date, note: `农历${x.lunar}。`, uid: `god-${SHEN.findIndex(([n]) => n === x.name)}-${x.date}` });
  // 每天一句和首页、提醒同一处挑（domain/talk.ts）：没填生日的人打开首页看到哪句，订阅里就写哪句；尾牙、开市那几句订了「初二十六」的才放头一句
  if (ks.includes('day')) {
    // 大事那半句任七天最多两回，和通知同一处数（remind.ts bigDays）：往前多算六天，明天再取也不变
    const days = mineDays(digestOf(iso(t0 - 6 * 864e5), DIGEST_DAYS + 6, tz, leafFor), (d, l) => (/^理发/.test(l) && cutEarly('titou', oftenOf(d, 1, [{ e: 'titou' }], tz).days[0].tiers[0]) ? '平' /* 只有清早能剪的，和首页一样不说 */ : undefined), { days: [], trade: ks.includes('ya') }), ts = days.map((x) => talkOf(x, undefined)), heavy = bigDays(ts);
    days.forEach((x, i) => { const t = ts[i], big = heavy.has(x.d); if (i > 5) out.push({ title: t.t, date: x.d, hours: t.mute ? undefined : x.h, note: big ? `${t.say}${t.mute ? '' : bigSay(x, t.say)}` : noBig(t.say), url: `${SITE}#/today?d=${x.d}`, late: true /* 当天早上 8 点响（r04-31-2）；订阅时手机默认会去掉提醒，要响的自己留着 */, uid: `day-${x.d}` }); });
  }
  const text = icsCalendar(oneADay(out), now, '问卦•黄历');
  return params.get('lang') === 'zh-Hant' ? toFanFor('')(text) : text;
}

/** 小组件、提醒用的往后 35 天（JSON）与日历订阅（text/calendar）。Worker 与开发服务器同走这里；不是这两个网址回 null。 */
export const DIGEST_DAYS = 35;
export function feedAnswer(path: string, params: URLSearchParams, now = new Date(), leafFor?: LeafFor): { status: number; type: string; body: string } | null {
  const bad = { status: 400, type: 'application/json; charset=utf-8', body: '{"error":"bad-request"}' };
  if (path === '/api/almanac/cal.ics') {
    const body = calendarOf(params, now, leafFor);
    return body === null ? bad : { status: 200, type: 'text/calendar; charset=utf-8', body };
  }
  if (path !== '/api/almanac/digest') return null;
  const d = params.get('d');
  const tz = tzFnOf(params.get('tzn'));
  // 「我们家的一年」：一次问几个日子的好时辰，最多 16 天、往后 400 天以内
  const on = params.get('on')?.split(',');
  if (on) {
    if (tz === null || on.length > 16 || on.some((x) => !validDay(x) || Date.parse(x) < now.getTime() - 9 * 864e5 || Date.parse(x) > now.getTime() + 400 * 864e5)) return bad;
    const at = on.map((x) => [x, hoursOn(x, tz)] as const);
    // 「吉利的一天」连那天的料一起给：要推给人办事的，按首页那句再筛一遍（services/yue.ts）。宜的全是穿耳洞这类少见的事，首页说「大事另挑日子」，不算（r24i-1）
    const good = on.map((x) => leafDay((leafFor ?? leafAnswer)(x))).filter((x) => x.j);
    return { status: 200, type: bad.type, body: JSON.stringify({ hours: Object.fromEntries(at.map(([x, y]) => [x, y.h || undefined])), days: Object.fromEntries(at), ji: good.map((x) => x.d), good }) };
  }
  // 只答今天前后各两天起的：这是给小组件的，不是批量导出
  if (!validDay(d) || tz === null || Math.abs(Date.parse(d) - now.getTime()) > 3 * 864e5) return bad;
  // App 里的小组件要存三个月（r31j-1）；只有 35、90 两种，别的数不认，免得同一天存出几十份
  return { status: 200, type: bad.type, body: JSON.stringify({ days: digestOf(d, params.get('n') === '90' ? 90 : DIGEST_DAYS, tz, leafFor) }) };
}
