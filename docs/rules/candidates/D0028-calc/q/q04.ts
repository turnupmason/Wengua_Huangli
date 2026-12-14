// Q04 日干休囚（B068-12）：日干于月令囚、死（现行 wangXiang），A 山重＋葬事各事降一等；B 只修造起房、安葬降一等。
import { diffT, showT, down, IDS } from './f3';
import { wangXiang } from '../app-F3/server/yuxiaji';
import { classOf } from '../app-F3/server/xiangzhu';
const qs = (f: any) => /日[囚死]于/.test(wangXiang(f));
const post = { post: (x: any) => (qs(x.f) ? down(x.tier) : undefined) };
const A = IDS.filter((e) => ['山重', '葬事'].includes(classOf(e)));
console.log('A 事数', A.length);
showT('Q04-A', diffT(post, null, A, qs));
showT('Q04-B', diffT(post, null, ['xiuzao', 'anzang'], qs));
