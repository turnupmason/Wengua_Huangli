import { useState } from 'react';
import { icsCalendar, type IcsDay } from '../domain/ics';
import { follow } from '../domain/fanti';
import { tidy } from './tidy';
import './AddToCalendar.css';

/**
 * 把日历文件交给手机（第十轮 F2-1）：iPhone（含 App，内核不认 a.download）走系统分享，别的下载后点开。
 * 返回要告诉用户的一句话；取消不提示。
 */
export async function deliverIcs(days: IcsDay[], name: string): Promise<string> {
  try {
    const file = new File([icsCalendar(days.map((d) => ({ ...d, title: follow(d.title), hours: d.hours && follow(d.hours), note: d.note && follow(d.note) })))], `${follow(name)}.ics`, { type: 'text/calendar' });
    if (navigator.canShare?.({ files: [file] })) {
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
