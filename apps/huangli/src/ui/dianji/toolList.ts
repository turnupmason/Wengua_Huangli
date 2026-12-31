/** 推算每一项叫什么、分在哪一组、出自哪几部书。首页、工具页、典籍都从这里取。 */
import { CALENDAR_ONLY } from '../../domain/flags';

/** 推算首页最上面的四项（第十轮 p21-6、p22-8：解梦排第 18 个，要滑三屏）；下面分组里不再重复列。 */
// App 首版少三项：文昌提到常用、本命留在「按生日看」，每一组都不止一张卡（读书考试那组在 App 里空了，不画）
export const TOOL_TOP = CALENDAR_ONLY ? ['hehun', 'qiming', 'chuxing', 'wenchang'] : ['jiemeng', 'xiaoliuren', 'hehun', 'qiming'];
/** 说了自己「一个人」的，合婚、起名不排头两格（盲审七 y52m）。 */
export const toolTop = (single: boolean): string[] => (single ? [...new Set(['chuxing', 'wojia', ...TOOL_TOP])].slice(0, 4) : [...TOOL_TOP]);
/** 推算首页分组：自己用得多的（按生日、日子）在前，婚嫁、房子在后（第十轮 p03-7）。 */
export const TOOL_GROUPS = [
  { id: 'ming', label: '按生日看' },
  { id: 'ri', label: CALENDAR_ONLY ? '日子' : '日子与兆头' }, // App 首版没有兆头那几项
  { id: 'xue', label: '读书考试' }, // 第十一轮 r06-8：考生不会去婚嫁里找文昌
  { id: 'jia', label: '婚嫁与孩子' },
  { id: 'fang', label: '房子与方位' },
] as const;
// 第十轮 p22-8、p32-5：说明一行说完，首页两列排得下，工具页顶上也只用这一行；细节在「怎么用」里
export const TOOLS = [
  { id: 'qiming', group: 'jia', label: '起名', text: '给孩子起个好名字', books: ['《五行起名详解》', '《姓名判断术批判》', '《宝宝起名实用宝典》', '《易经与起名》', '《起名指南》'] },
  { id: 'hehun', group: 'jia', label: '八字合婚', text: '看两人合不合得来', books: ['《八字合婚》', '《剋择讲义》', '《臞仙肘后神枢》', '《鳌头通书》'] },
  ...(CALENDAR_ONLY ? [] : [{ id: 'jiemeng', group: 'ri', label: '解梦', text: '梦见什么，是什么意思', books: ['《梦林玄解》', '《周公解梦》', '《解梦大全》'] }] as const), // 见 domain/flags.ts
  { id: 'riqi', group: 'ri', label: '古书论日', text: '几部老书怎么说某一天', books: ['《董公选择日要览》', '《诹吉便览》', '《宿曜经》', '《禽星易见》', '《备急千金要方》', '《协纪辨方书》', '《开元占经》', '《臞仙肘后神枢》', '《鳌头通书》', '《四民月令》', '《玉匣记》'] },
  { id: 'wojia', group: 'fang', label: '我家九宫格', text: '书桌、床头放哪边', books: ['《协纪辨方书》', '《备急千金要方》', ...(CALENDAR_ONLY ? [] : ['《梦林玄解》']) /* App 首版不收梦书，点不开的不列 */, '《鳌头通书》', '《永宁通书》', '《选择求真》', '《诹吉便览》', '《造命宗镜集》', '《永吉通书》'] },
  { id: 'zuoxiang', group: 'fang', label: '房子朝向配日子', text: '某天和我家朝向合不合', books: ['《协纪辨方书》', '《造命宗镜集》', '《剋择讲义》'] },
  { id: 'nianjing', group: 'ri', label: '古书论年', text: '属相、年景、年俗', books: ['《地母经》', '《黄帝内经·素问》', '《协纪辨方书》', '《臞仙肘后神枢》', '《玉匣记》', '《鳌头通书》', '《择吉通书》', '《淮南子·天文训》', '《开元占经》'] },
  { id: 'menshui', group: 'fang', label: '大门与水路方位', text: '大门开哪边、水从哪来', books: ['《铅弹子》', '《永吉通书》', '《罗经解定》', '《地理正宗》'] },
  { id: 'zuoqi', group: 'ri', label: '做七排期', text: '做七、百日、周年日期', books: ['《中华择吉》'] },
  ...(CALENDAR_ONLY ? [] : [
    { id: 'xiaoliuren', group: 'ri', label: '小六壬', text: '拿不定主意，掐指一算', books: ['《玉匣记》', '《鳌头通书》'] },
    { id: 'zhanyan', group: 'ri', label: '眼跳耳鸣占', text: '眼跳、耳热的老说法', books: ['《玉匣记》', '《臞仙肘后神枢》'] },
  ] as const),
  { id: 'shendan', group: 'ri', label: '神诞与斋日', text: '神佛生日、斋日在哪天', books: ['《玉匣记》', '《道门定制》', '《臞仙肘后神枢》'] },
  { id: 'chuxing', group: 'ri', label: '出行看日子', text: '哪天走、朝哪边走', books: ['《玉匣记》', '《协纪辨方书》', '《鳌头通书》', '《诹吉便览》', '《宿曜经》', '《星历考原》', '《永宁通书》', '《董公选择日要览》', '《造命宗镜集》', '《永吉通书》', '《碧玉经》（《玉匣记》出行篇所引）'] },
  { id: 'yingqin', group: 'jia', label: '迎亲方位', text: '接亲方向、婚床摆法', books: ['《诹吉便览》', '《协纪辨方书》', '《星历考原》'] },
  { id: 'wenchang', group: 'xue', label: '文昌位与考试', text: '书桌方位、考试日子', books: ['《永宁通书》', '《协纪辨方书》', '《鳌头通书》', '《永吉通书》', '《选择求真》'] },
  { id: 'suyao', group: 'ming', label: '宿曜本命宿', text: '按生日看星宿、合不合', books: ['《宿曜经》', '《选择》（清代《古今图书集成》所收）'] }, // 和结果页的出处同一个写法
  { id: 'guansha', group: 'jia', label: '小儿关煞', text: '孩子有没有「犯关」', books: ['《鳌头通书》', '《臞仙肘后神枢》'] },
  { id: 'anzao', group: 'fang', label: '安灶方位', text: '灶口朝哪、灶放哪边', books: ['《剋择讲义》', '《造命宗镜集》'] },
  { id: 'xiufang', group: 'fang', label: '修房动土方位', text: '今年房子哪一方能动工', books: ['《协纪辨方书》', '《选择求真》', '《永宁通书》', '《鳌头通书》', '《永吉通书》', '《选择宗镜》（《协纪辨方书》所录）'] },
  { id: 'donggong', group: 'fang', label: '哪年哪月动工', text: '三年里哪个月适合动工', books: ['《协纪辨方书》', '《永吉通书》', '《造命宗镜集》', '《剋择讲义》', '《地理正义铅弹子砂水要诀》'] },
  { id: 'benming', group: 'ming', label: '本命与流年', text: '这一年犯不犯太岁', books: ['《玉匣记》', '《造命宗镜集》', '《永吉通书》', '《协纪辨方书》', '《永宁通书》'] },
] as const;
