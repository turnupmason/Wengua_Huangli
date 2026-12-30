/** 常跑车记下的那几样：存取和清掉（drive.ts、picked.ts 都要，单放一处，免得两个文件互相引用、测试一起取时互等）。 */
export const DRIVE_KEY = 'huangli.drive.v1';
export const DRIVE_EVT = 'huangli:drive';
/** on：是不是常跑车，没答过没有；wd：每周几跑（'1'＝周一……'7'＝周日）；go：哪天几点走；t：平常几点走（N12-C），自己填的，不拿哪一趟的顶（r03h-2：回老家那趟 5 点半，成了一周六天早上 4 点半响）。 */
export interface Drive { on?: boolean; /** 不是常跑车的，也要每天那句带上跑长途避开几点（N18-N、r03g-1） */ far?: true; wd?: string; t?: string; go?: Record<string, string>; /** 每周那几天从哪天数起：换了周几、停了又开，都从那天重数（N12-J） */ from?: string; /** 那以前已经跑了几趟 */ ran?: number; /** 那以前最后一趟是哪天 */ last?: string }
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export function cleanDrive(x: unknown): Drive | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const day = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const v = x as Drive, go = v.go && typeof v.go === 'object' ? Object.entries(v.go).filter(([d, t]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof t === 'string' && TIME.test(t)).slice(-60) : [];
  return { ...(typeof v.on === 'boolean' ? { on: v.on } : {}), ...(v.far === true ? { far: true as const } : {}), ...(typeof v.wd === 'string' && /^1?2?3?4?5?6?7?$/.test(v.wd) && v.wd ? { wd: v.wd } : {}), ...(typeof v.t === 'string' && TIME.test(v.t) ? { t: v.t } : {}), ...(go.length ? { go: Object.fromEntries(go) } : {}), ...(day(v.from) ? { from: v.from } : {}), ...(Number.isInteger(v.ran) && v.ran! > 0 ? { ran: v.ran } : {}), ...(day(v.last) ? { last: v.last } : {}) };
}
export function readDrive(): Drive { try { return cleanDrive(JSON.parse(localStorage.getItem(DRIVE_KEY) ?? 'null')) ?? {}; } catch { return {}; } }
/** 每周都跑的那几天。 */
export const driveDay = (d: string, x: Drive = readDrive()) => !!x.on && !!x.wd?.includes(String(new Date(`${d}T00:00:00Z`).getUTCDay() || 7));
/** 那趟不去了：几点走一起清掉，再定同一天不冒出旧钟点（盲审五 w30f-7）。每周照跑的那天留着。 */
export function clearGo(ds: string[]): void {
  const x = readDrive(), go = Object.fromEntries(Object.entries(x.go ?? {}).filter(([d]) => !ds.includes(d) || driveDay(d, x)));
  if (Object.keys(go).length === Object.keys(x.go ?? {}).length) return;
  try { localStorage.setItem(DRIVE_KEY, JSON.stringify(cleanDrive({ ...x, go }) ?? {})); } catch { return; }
  window.dispatchEvent(new Event(DRIVE_EVT));
}
