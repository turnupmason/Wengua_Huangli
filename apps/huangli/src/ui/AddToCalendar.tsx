import { useState } from 'react';
import { icsCalendar, icsText, type IcsDay } from '../domain/ics';
import { follow } from '../domain/fanti';
import { tidy } from './tidy';
import './AddToCalendar.css';

/** iPhone、iPad 上只有 Safari 点日历文件会直接弹出系统「添加到日历」（2026-12-22 模拟器 iPhone 17 实测）；App、桌面图标打开的、别的浏览器和微信里不行，走系统分享。 */
const opensDirect = () => {
  const ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return !ios || (/Version\/[\d.]+.*Safari\//.test(ua) && !(navigator as { standalone?: boolean }).standalone);
};
/** 黄历 App：系统自带的新建日程框（ios/App/App/AppleSignIn.swift 的 CalendarPlugin），标题、日期、提醒都填好，点「添加」就行。iOS 17 以前没有，回 null 改走分享。 */
async function addNative(d: IcsDay): Promise<string | null> {
  if (!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) return null;
  try {
    const { registerPlugin } = await import('@capacitor/core');
    const { saved } = await registerPlugin<{ add(o: { title: string; date: string; notes: string }): Promise<{ saved: boolean }> }>('CalendarAdd').add({ title: d.title, date: d.date, notes: icsText(d) });
    return saved ? '已加到日历，前一天晚上 8 点会提醒。' : '';
  } catch { return null; }
}

/**
 * 把日历文件交给手机（第十轮 F2-1）。返回要告诉用户的一句话；取消不提示。
 */
export async function deliverIcs(days: IcsDay[], name: string): Promise<string> {
  try {
    const list = days.map((d) => ({ ...d, title: follow(d.title), hours: d.hours && follow(d.hours), note: d.note && follow(d.note) }));
    const native = list.length === 1 ? await addNative(list[0]) : null;
    if (native !== null) return native;
    const file = new File([icsCalendar(list)], `${follow(name)}.ics`, { type: 'text/calendar' });
    const direct = opensDirect();
    if (!direct && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '在弹出的单子里选「日历」；没有的话先「存储到文件」，再到「文件」里点开它、点「添加」。会在前一天晚上 8 点提醒你。';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) return '在弹出的页面点「添加到日历」就好，前一天晚上 8 点会提醒。';
    return `已下载「${name}.ics」：点开它就能加进日历，前一天晚上 8 点会提醒。`;
  } catch (e) {
    return e instanceof Error && e.name === 'AbortError' ? '' : '没能生成日历文件，请先复制文字记下来。';
  }
}

/** 一次加几天的按钮；days 可以现算（点了才算）。 */
export function CalendarButton({ label = '加到日历，前一晚提醒', name, days }: { label?: string; name: string; days: () => IcsDay[] | Promise<IcsDay[]> }) {
  const [msg, setMsg] = useState('');
  return (
    <span className="add-cal">
      <button type="button" onClick={async () => setMsg(await deliverIcs(await days(), name))}>{tidy(label)}</button>
      {msg && <small role="status">{tidy(msg)}</small>}
    </span>
  );
}

/** 加到日历：标题如「搬家入宅（上吉）」，好时辰、说明、链接写进日程。 */
export const AddToCalendar = ({ label, ...d }: IcsDay & { label?: string }) => <CalendarButton label={label} name={d.title.replace(/（.*$/, '')} days={() => [d]} />;
