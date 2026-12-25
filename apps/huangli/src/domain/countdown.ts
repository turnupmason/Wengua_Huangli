/** 倒数怎么说：事在前（D-0039：「离婚嫁还有 54 天」第一眼读成离婚）。今日页、提醒、宝宝那行、小组件都从这里取。 */
import type { EventId } from './almanacShared';

/** 倒数、提醒里这件事叫什么；没列的用显示名。 */
const DAY_NAME: Partial<Record<EventId, string>> = {
  jiaqu: '婚礼', dinghun: '订婚', chuxing: '出远门', banjia: '搬家', kaiye: '开业', qiyue: '签约', maifang: '买房', zhuangxiu: '装修', dongtu: '动工', kaoshi: '考试', shangren: '入职', ruxue: '入学', yanke: '请客', shoucai: '收账', muyu: '洗头', manyue: '满月酒', saomu: '扫墓',
};
export const dayName = (id: EventId, label: string) => DAY_NAME[id] ?? label;
/** 考试、面试写了是哪门、哪家的（L01h-1：期末五六门全叫「考试」，手机响「明天：考试」分不出是哪门）：高数 → 高数考试，某某公司 → 某某公司面试。名字存下来就是全称，别处照读；没写给空，照旧叫考试、面试。 */
export const examName = (what: string, mian = false): string => { const w = what.trim(); return !w || (mian ? /面试$/ : /试$/).test(w) ? w : mian ? `${w}面试` : `${w}${/考$/.test(w) ? '试' : '考试'}`; };
/** 那一格里放回他写的几个字。 */
export const examWhat = (name: string): string => name.replace(/(考试|面试)$/, '');
/** 要早办的几件（nextThing.ts Prep.far）提前多少天说一次（30 天验收 r19-2：碑要先定石料、碑文，提前一天才说就晚了）。 */
export const FAR_DAYS = 45;
/** 是个日子（生日、头七、除夕），不是一件要去做的事：前面能带「是」。「明天是交物业费」「周二是出差」不像话（5.11）。 */
export const isDay = (name: string): boolean => !/烧七$/.test(name) && /(日|周年|[头一二三四五六七]七|\d ?天|[满弥]月|周岁|诞|寿|节|除夕|小年|送灶|初[一二三四五六七八九十]|十五|十六|腊八|[尾头]牙|元宵|端午|中秋|重阳|冬至|清明|中元|七夕|龙抬头|拜天公|预产期)$/.test(name);
/** 「搬家还有 12 天」「明天搬家」「今天是头七」。 */
export const leftSay = (name: string, n: number, sang = false) => (n <= 1 ? `${n ? '明天' : '今天'}${sang && isDay(name) ? '是' : ''}${name}` : `${name}还有 ${n} 天`);
