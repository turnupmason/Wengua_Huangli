import type { EventId } from '../domain/almanacShared';
import { CHONG } from '../domain/ganzhi';
import { calSx, gzFor, loadStore, meBirth } from './jia';
import { pickDefaults } from './pickArgs';

/** 两口子没说这件事按谁算的（理发、签约、出远门、入职），等级是通用的，冲「你」的那个日支另外躲开（N24f-2：上面写「明天冲你，大事另挑」，下面写「签约 30日平」）；说过按谁算的，等级里已经算过，不另剔（D-0045 第 8 条），给空。 */
export const hitsZhi = (e: EventId, today: string): string => { const s = loadStore(), j = s.sets[s.cur] ?? {}, b = meBirth(j), sx = b ? undefined : calSx() /* 没填生日、从日历带着属相点进来的 */; if (sx?.who === '你') return CHONG(sx.z); return b && b <= today && pickDefaults(e, j, today).unpicked ? CHONG(gzFor(j, b)?.[1] ?? '') : ''; };
