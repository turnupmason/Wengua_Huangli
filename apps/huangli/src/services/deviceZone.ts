// 同一次渲染会为地区假日、日签、时辰、常看事项分别读取设备时区。只复用本次同步调用，
// 下次操作、切到前台或系统改时区后重新读取。办事地和各日期的夏令时仍逐次计算。
let deviceZone: string | undefined;
// 假日默认地区在页面初始化时主动读取，随后同一轮使用这次结果。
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
