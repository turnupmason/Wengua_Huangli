/** 资料现在存在哪（D-0041）。页面上「只存在这台设备上」这类话都从这里出：没打开「存到账号」的照旧，打开了的说清账号里也有一份。 */
import type { Part } from '../domain/keepList';

export const KEEP_KEY = 'huangli.keep.v1';
/** 这台设备上打开了「存到账号」的是哪几样。总开关没开时谁也打不开，所以不用另问服务器。 */
export function keptParts(): Part[] {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP_KEY) ?? 'null') as { parts?: Partial<Record<Part, unknown>> } | null;
    return (['home', 'own'] as const).filter((p) => x?.parts?.[p]);
  } catch { return []; }
}
/** what 接在前面（「生日」「生日和称呼」），句子不带句号。 */
export const stays = (part: Part, what = '') => `${what}${keptParts().includes(part) ? '存在这台设备上，你的账号里也有一份' : '只存在这台设备上'}`;
