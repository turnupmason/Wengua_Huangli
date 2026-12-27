import { toJian } from './fanti';
/** 整句就是这么一问的，也算平常事：还款要多久、被告了会怎样（mang7c） */
const PAYOFF = /^(?:我|我的|这个?|这笔)*(?:网贷|花呗|借呗|白条|信用卡|贷款|房贷|车贷)(?:什么时候|几时|多久|哪天|今年|明年)*(?:能不能|才?能|可以)*还(?:完|清|得?完|得?清)(?:吗|呢|呀|啊)?$/;
const SUED = /^我?被(?:人|公司|单位|邻居|房东|客户|前同事|同事)?(?:告|起诉)(?:了|上法院)+(?:会不会|会|要不要|该|能)*(?:有事|输|赔钱|怎么办|怎么样|严重|赢|打赢)?(?:吗|呢|呀|啊)?$/;
const say = (q: string) => toJian(q).replace(/[\s？?！!。]/g, '');
export const payoff = (q: string): boolean => PAYOFF.test(say(q));
export const plainOne = (q: string): boolean => payoff(q) || SUED.test(say(q));
/** 问的是小六壬自己（准不准、怎么算）：说方法，不起课。 */
const HOW = /准不准|准[吗么嘛]|准不$|灵不灵|灵[吗么]|可信|能信|靠谱|怎么[算掐数用]|几成|几分准|按什么|算出来|来历|原理|是什么|什么意思/;
export const howAsk = (q: string): boolean => { const t = say(q); return t.length < 21 && /小?六壬|掐指|掐算|掐一课|^(?:这个?|你说的?)?(?:大安|留连|速喜|赤口|小吉|空亡)/.test(t) && HOW.test(t); };
