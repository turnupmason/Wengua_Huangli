/** 倒数怎么说：事在前（D-0039：「离婚嫁还有 54 天」第一眼读成离婚）。今日页、提醒、宝宝那行、小组件都从这里取。 */
import type { EventId } from './almanacShared';

/** 倒数、提醒里这件事叫什么；没列的用显示名。 */
const DAY_NAME: Partial<Record<EventId, string>> = {
  jiaqu: '婚礼', dinghun: '订婚', chuxing: '出远门', banjia: '搬家', kaiye: '开业', qiyue: '签约', maifang: '买房', zhuangxiu: '装修', dongtu: '动工', kaoshi: '考试', shangren: '入职', ruxue: '入学', yanke: '请客', muyu: '洗头', manyue: '满月酒', saomu: '扫墓',
};
export const dayName = (id: EventId, label: string) => DAY_NAME[id] ?? label;
/** 要早办的几件（nextThing.ts Prep.far）提前多少天说一次（30 天验收 r19-2：碑要先定石料、碑文，提前一天才说就晚了）。 */
export const FAR_DAYS = 45;
/** 「搬家还有 12 天」「明天搬家」「今天是头七」。 */
export const leftSay = (name: string, n: number, sang = false) => (n <= 1 ? `${n ? '明天' : '今天'}${sang ? '是' : ''}${name}` : `${name}还有 ${n} 天`);
