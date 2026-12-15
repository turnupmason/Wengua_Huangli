// Q14 冲岁日（日支冲太岁，B089-R340、R12-20）降一等；Q50 月柱冲太岁（B089-R329）降一等；Q51 狐狸煞（B089-R11-22，大月定日、小月危日）建鸡鸭舍降一等。
import { diffT, showT, down, IDS, BRIDES, chong } from './f3';
import { classOf } from '../app-F3/server/xiangzhu';
const D = { post: (x: any) => down(x.tier) };
const MAIN = ['banjia', 'xiuzao', 'anzang', 'dongtu', 'kaiye', 'chuxing', 'shangren', 'anmen', 'anchuang'] as any[];
const sui = (f: any) => chong(f.zhi, f.yearZhi);
showT('Q14-A 九件', diffT(D, null, MAIN, sui));
showT('Q14-A 全部 120 件', diffT(D, null, IDS, sui));
showT('Q14-A 婚嫁', diffT(D, null, ['jiaqu'], sui, { couples: BRIDES }), '新娘生肖×日');
const yue = (f: any) => chong(f.monthZhi, f.yearZhi);
const ZZ = IDS.filter((e) => ['山重', '葬事'].includes(classOf(e)));
showT('Q50-A 修造安葬', diffT(D, null, ['xiuzao', 'anzang'], yue));
showT('Q50-A 参考 山重葬事 32 件', diffT(D, null, ZZ, yue));
showT('Q50-B 加搬家开业', diffT(D, null, ['banjia', 'kaiye'], yue));
showT('Q50-B 婚嫁', diffT(D, null, ['jiaqu'], yue, { couples: BRIDES }), '新娘生肖×日');
const hu = (f: any) => (f.lunarMonthDays === 30 ? f.jianchu === '定' : f.jianchu === '危');
showT('Q51-A 鸡鸭舍', diffT(D, null, ['qinshe'], hu));
