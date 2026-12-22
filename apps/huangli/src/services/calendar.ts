/** 把日子加进手机日历：App 写系统日历，iPhone 的 Safari 直接打开日历内容（有「全部添加」），其余分享或下载 .ics 文件。 */
import { registerPlugin } from '@capacitor/core';
import { follow } from '../domain/fanti';
import { icsText, type IcsDay } from '../domain/ics';
import { isNative } from './native';

/** 工程自带的原生插件（ios/App/App/AppleSignIn.swift 的 DayCalendarPlugin）。 */
const DayCalendar = registerPlugin<{ add(o: { days: Omit<IcsDay, 'uid'>[] }): Promise<void> }>('DayCalendar');

/** 苹果的分享面板里没有「日历」，分享文件只能「存储到文件」。微信等 App 里的网页和 iPhone 上的 Chrome 打不开这种内容，不走这条。 */
const isAppleSafari = () => /Version\/[\d.]+ .*Safari\//.test(navigator.userAgent)
  && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

/** 返回给用户看的一句。 */
export async function addToCalendar(list: IcsDay[], name: string, failSay = '没能导出，请稍后再试。'): Promise<string> {
  const days = list.map((d) => ({ ...d, title: follow(d.title) }));
  try {
    if (isNative()) {
      await DayCalendar.add({ days });
      return '已加进手机日历。';
    }
    const file = new File([icsText(days)], follow(name), { type: 'text/calendar' });
    const safari = isAppleSafari();
    if (!safari && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return '已分享日历文件，请在日历中确认导入。';
    }
    const url = URL.createObjectURL(file);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (safari) {
      location.href = url;
      return '请在弹出的日历里点「添加」。';
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return `请打开「${file.name}」，在日历中确认导入。`;
  } catch (e) {
    if ((e as { code?: string } | null)?.code === 'denied') return '没有日历权限。到手机「设置」里找到「问卦•黄历」，打开「日历」后再点一次。';
    return e instanceof Error && e.name === 'AbortError' ? '已取消导出。' : failSay;
  }
}
