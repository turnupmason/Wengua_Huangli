/** 全天日历条目（.ics）：做七排期、选好的日子共用。不带时区；remind：提前一天早上九点提醒。 */
export interface IcsDay { uid: string; date: string; title: string; note?: string; remind?: boolean }
/** 去掉 iCalendar 的分隔符，免得内容串成别的字段。 */
const plain = (s: string) => s.replace(/[\\,;]/g, '，').replace(/[\r\n]+/g, ' ');
// 一行最多 75 个字节，长的折行（汉字 3 字节，24 个字以内）
const fold = (s: string) => s.replace(/(.{24})(?=.)/gu, '$1\r\n ');
export function icsText(days: IcsDay[], now = new Date()): string {
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const compact = (d: string) => d.replace(/-/g, '');
  const rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wengua Labs//Huangli//ZH', 'CALSCALE:GREGORIAN'];
  for (const { uid, date, title, note, remind } of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('日期格式错误');
    const end = new Date(Date.parse(date + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    rows.push(
      'BEGIN:VEVENT', `UID:${uid}@wengualabs.com`, 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + compact(date), 'DTEND;VALUE=DATE:' + compact(end),
      fold('SUMMARY:' + plain(title)), ...(note ? [fold('DESCRIPTION:' + plain(note))] : []), 'CLASS:PRIVATE', 'TRANSP:TRANSPARENT',
      ...(remind ? ['BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + plain(title)), 'TRIGGER:-PT15H', 'END:VALARM'] : []),
      'END:VEVENT',
    );
  }
  return [...rows, 'END:VCALENDAR', ''].join('\r\n');
}

/** 交给手机日历：能分享文件就走系统分享，否则下载。返回给用户看的一句。 */
export async function deliverIcs(text: string, name: string, failSay = '没能导出，请稍后再试。'): Promise<string> {
  try {
    const file = new File([text], name, { type: 'text/calendar' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '已分享日历文件，请在日历中确认导入。';
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return `请打开「${file.name}」，在日历中确认导入。`;
  } catch (e) {
    return e instanceof Error && e.name === 'AbortError' ? '已取消导出。' : failSay;
  }
}
