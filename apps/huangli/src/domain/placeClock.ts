/** 办事地和手机不是一个钟点的（人在纽约，给国内爸妈挑搬家）：那边的钟点换成手机上的。照真正那一刻换，夏令时、跨日、差半小时的都对。 */
import { chosenZone, cityName, eventWhere, offsetMin, overseas } from './almanacShared';

const iso = (t: number) => new Date(t).toISOString().slice(0, 16);
const shift = (d: string, n: number) => iso(Date.parse(d) + n * 864e5).slice(0, 10);
/** 那边钟面上的「2027-03-29T09:00」，手机上是几号几点。 */
export function toHere(at: string, zone: string): string {
  const wall = Date.parse(`${at}:00Z`), utc = wall - offsetMin(wall - offsetMin(wall, zone) * 6e4, zone) * 6e4;
  return iso(utc - new Date(utc).getTimezoneOffset() * 6e4);
}
/** 手机上的几号几点，那边是几号几点。 */
export const toThere = (at: string, zone: string): string => { const utc = new Date(`${at}:00`).getTime(); return iso(utc + offsetMin(utc, zone) * 6e4); };
/** 这件事的办事地那天和手机差着钟点，给那边的时区；一样的给空。 */
export const farZone = (event: string | undefined, date: string): string | undefined => { const z = chosenZone(event ?? ''); return z && toHere(`${date}T12:00`, z) !== `${date}T12:00` ? z : undefined; };
/** 人在国外、多半回国内办的（婚事、丧事），还没说在哪边办：钟点写明是这边的，旁边给「改按北京时间」（盲审三 t18m-2）。 */
const HOME_EV = new Set(['jiaqu', 'dinghun', 'anzang', 'chubin', 'rulian', 'libei', 'saomu', 'gaizang']);
export const askWhere = (event: string | undefined): boolean => !!event && HOME_EV.has(event) && overseas() && !chosenZone('') && !eventWhere(event);
/** 手机所在地怎么叫：「温哥华」，说不出是哪里的给空。 */
export const hereName = (): string => { let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* 取不到时区名 */ } const n = tz && tz !== 'Asia/Shanghai' ? cityName(tz) : ''; return n === '当地' ? '' : n; };
/** 那边怎么叫：「国内今天搬家」。 */
export const placeName = (zone: string): string => (zone === 'Asia/Shanghai' ? '国内' : cityName(zone));
/** 不带括号的几段钟点：「早上 7–9 点、下午 13–15 点」。 */
const BARE = /(?:[^\s\d、；，。（）挑]{2} )?\d+(?::\d\d)?–\d+ 点(?:、(?:[^\s\d、；，。（）]{2} )?\d+(?::\d\d)?–\d+ 点)*/;
/** 句子里的「（9–11 点，上午）」写明是哪里的，再带上这边几点：「（北京时间 9–11 点，上午，这边 3月28日 21–23 点）」。办事地和手机一个钟点的原样给回。 */
export function bothClocks(say: string, event: string | undefined, date: string): string {
  const zone = farZone(event, date);
  const bare = !/（(?:前一天 )?\d+(?:–| 点到 )\d+ 点/.test(say); // 照习俗定的日子写「挑早上 7–9 点、下午 13–15 点」，钟点不在括号里
  if (!zone) return (eventWhere(event ?? '') === 'local' && farZone('', date)) || askWhere(event) ? bare ? say.replace(BARE, `$&（${hereName() || '当地'}时间）`) : say.replace(/（(?=\d+–\d+ 点)/g, '（当地时间 ') : say; // 别的都按北京时间，单这件按手机的
  if (bare) return say.replace(BARE, (all) => {
    const here = [...all.matchAll(/(\d+)(:\d\d)?–(\d+) 点/g)].map(([, a, m = ':00', b]) => [toHere(`${date}T${a.padStart(2, '0')}${m}`, zone), toHere(`${date}T${b.padStart(2, '0')}:00`, zone)]);
    const hm = (t: string) => `${+t.slice(11, 13)}${t.endsWith(':00') ? '' : t.slice(13)}`, d = (t: string) => (t.slice(0, 10) === date ? '' : `${+t.slice(5, 7)}月${+t.slice(8, 10)}日 `);
    return `${all}（${cityName(zone)}时间，这边 ${here.map(([f, t], i) => `${i && d(f) === d(here[i - 1][0]) ? '' : d(f)}${hm(f)}–${hm(t)} 点`).join('、')}）`;
  });
  return say.replace(/（((?:前一天 )?(\d+)(?:–| 点到 )(\d+) 点)([^）]*)）/g, (_, there: string, a: string, b: string, more: string) => {
    const from = toHere(`${+b < +a ? shift(date, -1) : date /* 子时从头一晚 23 点起 */}T${a.padStart(2, '0')}:00`, zone), to = toHere(`${date}T${b.padStart(2, '0')}:00`, zone);
    const hm = (t: string) => `${+t.slice(11, 13)}${t.endsWith(':00') ? '' : t.slice(13)}`, d = from.slice(0, 10);
    return `（${cityName(zone)}时间 ${there}${more}，这边${d === date ? '' : ` ${+d.slice(5, 7)}月${+d.slice(8)}日`} ${hm(from)}–${hm(to)}${from.endsWith(':00') ? ' 点' : ''}）`;
  });
}
/** 发给别人看的：「这边几点」去掉，只留办事地的钟点。 */
export const thereOnly = (say: string): string => say.replace(/，这边[^）]*/g, '');
/** 那边该响的钟点换成手机上的；落在这边夜里（22 点到清早 6 点）的，提前到晚上 8 点，那时那边还没到那一天的，等到清早 6 点。 */
export function ringHere(at: string, zone: string): string {
  const x = toHere(at, zone), h = +x.slice(11, 13), day = x.slice(0, 10);
  if (h >= 6 && h < 22) return x;
  const eve = `${h < 6 ? shift(day, -1) : day}T20:00`;
  return toThere(eve, zone).slice(0, 10) === at.slice(0, 10) ? eve : `${h < 6 ? day : shift(day, 1)}T06:00`;
}
