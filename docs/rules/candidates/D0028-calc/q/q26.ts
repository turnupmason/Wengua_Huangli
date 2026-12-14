// Q26 戊己日动土：A 动土、平基戊己日降一等（综合末尾降一等，同 zonghe.ts 杨公忌写法）
import { diff, show, down } from '../lib';
const wuji = (f: any) => f.gan === '戊' || f.gan === '己';
show('Q26-A', diff({ post: (x) => (wuji(x.f) ? down(x.tier) : undefined) }, ['dongtu', 'pingji'], wuji));
show('Q26-B参考(只戊日)', diff({ post: (x) => (x.f.gan === '戊' ? down(x.tier) : undefined) }, ['dongtu', 'pingji'], (f) => f.gan === '戊'));
