// 同一次渲染会为地区假日、日签、时辰、常看事项分别读取设备时区。只复用本次同步调用，
// 下次操作、切到前台或系统改时区后重新读取。办事地和各日期的夏令时仍逐次计算。
let deviceZone: string | undefined;
// 假日默认地区在页面初始化时主动读取，随后同一轮使用这次结果。
/** 南半球：冬至正是大夏天，不写数九、三伏（N33f-4）。 */
export const southern = () => /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Noumea)|^America\/(Sao_Paulo|Argentina|Buenos_Aires|Santiago|Montevideo|Asuncion|La_Paz)|^Africa\/(Johannesburg|Harare|Maputo|Gaborone|Windhoek)|^Indian\/(Mauritius|Reunion)/.test(deviceTimeZone() ?? '');
/** 用信纸（Letter）不用 A4 的地方：美国、加拿大、墨西哥一带；南美多用 A4，照信纸排也还是一张。 */
export const letterPaper = () => /^America\/|^Pacific\/Honolulu/.test(deviceTimeZone() ?? '');
/** 电脑上不说「手机」（r26h-D4）。 */
export const onDesk = () => !!window.matchMedia?.('(min-width: 1000px) and (pointer: fine)').matches;
export function deviceTimeZone(refresh = false): string | null {
  try {
    if (refresh || deviceZone === undefined) {
      deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      queueMicrotask(() => { deviceZone = undefined; });
    }
    return deviceZone || null;
  } catch {
    return null;
  }
}
