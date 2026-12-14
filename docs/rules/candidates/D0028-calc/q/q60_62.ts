// Q60 重丧三、九月己/戊；Q62 复日第二干（B072-C21）。改 app-F5 里的重丧表（专项各篇「重丧日」同表），综合随之重算。
import { diff, show, IDS, veto, down } from '../lib-F5';
const Z0 = '甲乙戊丙丁己庚辛戊壬癸己'.split('');
const set = (t: string[] | null) => ((globalThis as any).__F5ZS = t);
const m39 = (f: any) => (f.monthNo === 3 || f.monthNo === 9) && '戊己'.includes(f.gan);
set(Z0.map((g, i) => (i === 2 || i === 8 ? '己' : g)));
show('Q60-B 改己', diff({}, IDS, m39));
set(Z0.map((g, i) => (i === 2 || i === 8 ? '戊己' : g)));
show('Q60-C 戊己都忌', diff({}, IDS, m39));
// 复日两干：正七甲庚、二八乙辛、四十丙壬、五十一丁癸、季月戊己
const FU = ['甲庚', '乙辛', '戊己', '丙壬', '丁癸', '戊己', '甲庚', '乙辛', '戊己', '丙壬', '丁癸', '戊己'];
const second = (f: any) => FU[f.monthNo - 1].includes(f.gan) && f.gan !== Z0[f.monthNo - 1];
const EV3 = ['anzang', 'chubin', 'rulian'] as any;
set(FU.map((x) => x));
show('Q62 若作忌（专项重丧加第二干，三事）', diff({}, EV3, second));
show('Q62 同上（所有用重丧表的事）', diff({}, IDS, second));
set(null);
show('Q62 若综合降一等（三事）', diff({ post: (x) => (second(x.f) ? down(x.tier) : undefined) }, EV3, second));
show('Q62 若不能用（三事）', diff({ post: (x) => (second(x.f) ? veto(x.tier) : undefined) }, EV3, second));
