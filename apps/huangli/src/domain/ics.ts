/**
 * 日历文件（.ics）：选好的日子、做七排期共用（第十轮 F2-1：p37-1、p07-12、p36-6 定了日子没法进日历、没有提醒）。
 * 日子以黄历那天为准，不带时区、不跟着手机时区跑：有推荐时辰的放在那个钟点，没有的全天；默认前一天晚上 8 点提醒。
 */
/** quiet：不带提醒（订阅里的每天一句、节气）。 */
export interface IcsDay { /** 照样前一晚 8 点响，但要紧的那天不是这一天（到期放在扣款的前一天）：写响的说法，提醒里不加「明天：」 */ ring?: string; /** 每周同一天再来 */ weekly?: true; /** 每周的那条里，哪几天不来（r08j-2：那两周人就在家） */ skip?: string[]; /** 前一晚几点响「HH:MM」，不写是 8 点（r05h：要晚上 11 点半的） */ eveAt?: string; /** 每天一句：早上的当天 8 点响，晚上的就放在前一晚 8 点那一格（写的是「明天」） */ every?: '早上' | '晚上'; /** 放进去以后记一笔（nextAsk.ts calIn），别处不再放第二份 */ mark?: string; /** 前一晚以外，当天上午 10 点再响一次 */ dawn?: true; /** 前一天晚上 8 点已经过了：改成当天提前 2 小时，没有钟点的早上 8 点（r02-V） */ late?: true; title: string; date: string; hours?: string; note?: string; url?: string; uid?: string; quiet?: boolean; /** 提前几天那几次晚上 8 点响（考试的在上课，N07-I） */ eve?: true; /** 当天上午 10 点才响，不提前（办完第二天要记的那条） */ morning?: boolean; /** 每月这一号都有（发工资、还款）；那个月没有这一号的落在月底 */ monthly?: number; /** 跟着一起放的下一条（services/nextAsk.ts） */ then?: IcsDay; /** 推荐时辰的起止钟点（第十轮复测 p37-N3）：有就放在那个钟点（不带时区，照手机当地时间），没有才全天 */ at?: [number, number]; /** 除了前一晚，再提前几天的上午 10 点响一次（家里的日子：来得及约人、备东西）；要早备的给几个（45 天、7 天） */ ahead?: number | number[] }

const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** 规范要求一行不超过 75 字节，超过的折到下一行、行首空一格；按字折，不切断汉字。 */
const enc = new TextEncoder();
function fold(line: string): string {
  let out = '', n = 0;
  for (const ch of line) {
    const w = enc.encode(ch).length;
    if (n + w > 75) (out += '\r\n '), (n = 1);
    out += ch;
    n += w;
  }
  return out;
}
const compact = (d: string) => d.replace(/-/g, '');
/** 同一天同一件事再导一次是更新、不是又多一条。 */
export const uidOf = (d: IcsDay) => `${compact(d.date)}-${[...d.title.replace(/（.*$/, '')].map((c) => c.codePointAt(0)!.toString(36)).join('')}`;

/** 日程里的说明：好时辰、一句理由、链接。 */
export const icsText = (d: IcsDay) => [d.hours && `时辰：${d.hours}`, d.note, d.url].filter(Boolean).join('\n');

/** name：订阅日历的名字（server/ical.ts）；给了就写明两天更新一次。 */
export function icsCalendar(days: IcsDay[], now = new Date(), name = ''): string {
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wengua Labs//Huangli//ZH', 'CALSCALE:GREGORIAN', ...(name ? [`X-WR-CALNAME:${esc(name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:P2D', 'X-PUBLISHED-TTL:P2D'] : [])];
  for (const d of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error('日期格式错误');
    const end = new Date(Date.parse(`${d.date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
    const text = icsText(d);
    rows.push(
      'BEGIN:VEVENT', `UID:${(d.uid ?? uidOf(d)).replace(/\s/g, '')}@wengualabs.com`, `DTSTAMP:${stamp}`,
      ...(d.at ? d.at.map((h, i) => `${i ? 'DTEND' : 'DTSTART'}:${compact(d.date)}T${String(h).padStart(2, '0')}0000`) : [`DTSTART;VALUE=DATE:${compact(d.date)}`, `DTEND;VALUE=DATE:${compact(end)}`]),
      ...(d.weekly ? ['RRULE:FREQ=WEEKLY', ...(d.skip ?? []).filter((x) => x > d.date).map((x) => (d.at ? `EXDATE:${compact(x)}T${String(d.at[0]).padStart(2, '0')}0000` : `EXDATE;VALUE=DATE:${compact(x)}`))] : []),
      ...(d.monthly ? [`RRULE:FREQ=MONTHLY;BYMONTHDAY=${d.monthly > 28 ? [28, 29, 30, 31].filter((n) => n <= d.monthly!).join(',') + ';BYSETPOS=-1' : d.monthly}`] : []),
      `SUMMARY:${esc(d.title)}`, ...(text ? [`DESCRIPTION:${esc(text)}`] : []), ...(d.url ? [`URL:${d.url.replace(/\s/g, '')}`] /* 链接、编号不转义，只去掉空白：换行进来就多出一行字段 */ : []),
      'CLASS:PRIVATE', 'TRANSP:TRANSPARENT',
      ...(d.quiet ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${d.morning || d.late || d.every || d.ring ? '' : '明天：'}${d.title}`)}`, d.every ? `TRIGGER:PT${d.every === '早上' ? '8H' : '0S'}` : d.morning ? 'TRIGGER:PT10H' : d.late ? (d.at ? 'TRIGGER:-PT2H' : 'TRIGGER:PT8H') : d.eveAt && !d.at ? `TRIGGER:-PT${1440 - Number(d.eveAt.slice(0, 2)) * 60 - Number(d.eveAt.slice(3))}M` : `TRIGGER:-PT${4 + (d.at?.[0] ?? 0)}H`, 'END:VALARM']),
      ...(d.dawn && !d.morning ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`今天：${d.title}`)}`, 'TRIGGER:PT10H', 'END:VALARM'] : []),
      ...[d.ahead || []].flat().flatMap((n) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`还有 ${n} 天：${d.title}`)}`, `TRIGGER:-PT${n * 24 - (d.eve ? 20 : 10) + (d.at?.[0] ?? 0)}H`, 'END:VALARM']),
      'END:VEVENT',
    );
  }
  return [...rows, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
