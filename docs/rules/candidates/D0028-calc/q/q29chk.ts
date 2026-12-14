import { ALIASES, duizhaoOf } from '../app/server/duizhao';
import { dayFacts } from '../app/server/yuxiaji';
const d = '2025-01-17', f = dayFacts(d);
const v = () => duizhaoOf(d, 'diaoyu', f).books.map((b: any) => `${b.id}:${b.verdict ?? b.grade}`).join(' ');
console.log(v()); ALIASES.diaoyu = ['取鱼', '捕鱼', '结网']; console.log(v());
