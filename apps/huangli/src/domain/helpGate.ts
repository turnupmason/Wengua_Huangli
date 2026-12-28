/**
 * 求助的认词（qiuzhu.ts、fieldHelp.ts，压缩后一百多 KB）不挡第一眼：页面画完就在后台取，手指一碰到打字框马上取（App.tsx）；
 * 本机存过东西的，先取好再画（存下的叫法要照它收）。第一眼用到的几处从这里拿：没到之前一律当还没认出来，号码由那一处自己先摆着（useHelp）。
 */
import { useSyncExternalStore } from 'react';
import type * as F from './fieldHelp';
import type * as Q from './qiuzhu';

export let fieldHelp: typeof F.fieldHelp = () => null;
export let asName: typeof F.asName = () => false;
export let helpKind: typeof Q.helpKind = () => null;
export let helpInBook: typeof Q.helpInBook = () => null;
export let isUnsure: typeof Q.isUnsure = () => false;
export let isDream: typeof Q.isDream = () => false;
export let aboutWork: typeof Q.aboutWork = () => false;
export let apartFrom: typeof Q.apartFrom = () => '';

type Parts = Pick<typeof F, 'fieldHelp' | 'asName'> & Pick<typeof Q, 'helpKind' | 'helpInBook' | 'isUnsure' | 'isDream' | 'aboutWork' | 'apartFrom'>;
let on = false;
const tell = new Set<() => void>();
/** fieldHelp.ts 一到就接上。 */
export function plugHelp(x: Parts) {
  ({ fieldHelp, asName, helpKind, helpInBook, isUnsure, isDream, aboutWork, apartFrom } = x);
  on = true;
  tell.forEach((f) => f());
}
/** 取不到的不记着，下回再取。 */
export const loadHelp = (): Promise<unknown> => (on ? Promise.resolve() : import('./fieldHelp'));
export const helpOn = () => on;
/** 到了没有；到了这一处自己重画。 */
export const useHelp = (): boolean => useSyncExternalStore((f) => { tell.add(f); return () => tell.delete(f); }, helpOn, helpOn);
