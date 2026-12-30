/**
 * 交代那天怎么安排的话（「迎亲车队从男方家出发，走大路不走回头路」「灵车九点到殡仪馆，家属坐大巴跟着」）：择日师写意见、家里人写备注大多是这样。
 * 口气那张表多是从求助和闲聊学来的，这类短句一多就看走眼。安排的话有它的样子：不说「我」、不问、不说已经怎样了、不说心情，也没有危险的字；
 * 几样都没有才算，有一样就照旧看口气。
 */
import { toJian } from './jianti';
import { doubt, helpKind, isUnsure, maybeMeet } from './qiuzhu';
import { MOOD, RISK } from './askKind';
import { RITE, TOLD } from './fieldHelp';
import { HINT, TURN } from './frame';

export const arranged = (q: string): boolean => {
  const t = toJian(q).trim().replace(RITE, '·');
  return /[\u4e00-\u9fff]/.test(t) && !/[a-z]{3}/i.test(t) && ![TOLD, MOOD, TURN, HINT, RISK].some((r) => r.test(t)) && !helpKind(t) && !isUnsure(t) && !maybeMeet(t) && !doubt(t);
};
