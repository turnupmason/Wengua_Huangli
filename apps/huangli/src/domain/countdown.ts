/** 倒数怎么说：事在前（D-0039：「离婚嫁还有 54 天」第一眼读成离婚）。今日页、提醒、宝宝那行、小组件都从这里取。 */
import type { EventId } from './almanacShared';
import { byCourt } from './errand';

/** 倒数、提醒里这件事叫什么；没列的用显示名。 */
const DAY_NAME: Partial<Record<EventId, string>> = {
  jiaqu: '婚礼', dinghun: '订婚', chuxing: '出远门', banjia: '搬家', kaiye: '开业', qiyue: '签约', maifang: '买房', zhuangxiu: '装修', dongtu: '动工', kaoshi: '考试', shangren: '入职', ruxue: '入学', yanke: '请客', shoucai: '收账', muyu: '洗头', manyue: '满月酒', saomu: '扫墓',
};
export const dayName = (id: EventId, label: string) => DAY_NAME[id] ?? label;
/** 考试、面试写了是哪门、哪家的（L01h-1：期末五六门全叫「考试」，手机响「明天：考试」分不出是哪门）：高数 → 高数考试，某某公司 → 某某公司面试。名字存下来就是全称，别处照读；没写给空，照旧叫考试、面试。 */
export const examName = (what: string, mian = false): string => { const w = what.trim(); return !w || (mian ? /面试$/ : /试$/).test(w) ? w : mian ? `${w.replace(/面[谈签]$/, '')}面试` /* 不写成「美签面谈面试」（盲审七 y06m-8） */ : `${w}${/考$/.test(w) ? '试' : '考试'}`; };
/** 那一格里放回他写的几个字。 */
export const examWhat = (name: string): string => name.replace(/(考试|面试)$/, '');
/** 考过研接着的面试叫这个（r06j）：名字里留着「面试」，别处照认；「复试」两个字跟着名字进手机日历，网页清掉了，点回来还认得该备哪几样。 */
export const FU = '复试面试';
/** 定日子时写的几个字（店名、考哪门、带谁去）配上这件事，存下来就是全称（p34h-1：两家店各定一天，都叫「开业」分不出）。base：没写时叫什么。求子去庙里的，照他写的叫，别人看见也不知道是什么事（N23）。 */
export const nameWith = (event: EventId, base: string, what: string): string => {
  const w = what.trim();
  if (event === 'kaoshi' && base === FU) { const s = w.replace(/(复试)?(面试)?$/, ''); return /(公司|集团|银行|工作室|[局厂店])$/.test(s) ? `${s}面试` : `${s}${FU}`; }
  if (event === 'kaoshi') return examName(w, base === '面试');
  if (!w || event === 'qiusi' || w.includes(base)) return w;
  if (byCourt(event, base)) return `${w}${base}`; // 名字里留着「开庭」，才认得出日子是定的
  if (event === 'yanke' && /([宴席酒饭会]|聚餐|聚会|活动|演出|典礼|联欢)$/.test(w)) return w; // 不写成「爸爸寿宴请客」（盲审五 w18m-7）「运动会请客」（盲审六 x26m-5）
  if (event === 'ruxue' && /^(春季|秋季|新学期|学校|幼儿园)?(开学|报到)$/.test(w)) return w; // 带孩子名字的照旧接「入学」：同一天两个孩子要并成一条（homeLine.fixDay）
  if (event === 'ruxue' && /(开学|报到)$/.test(w)) return w.replace(/(开学|报到)$/, '入学'); // 不写成「老大开学入学」（盲审七 y26f）
  if (event === 'qiyue' && /签(合同|租约)$/.test(w)) return w; // 不写成「签合同签约」
  if (event === 'kaiye') return /开[业张店工]|店庆/.test(w) ? w : `${w}开业`;
  if (event === 'chuxing') return /[去到回飞游玩差行接送]/.test(w) ? w : `去${w}`;
  return `${w}${base}`;
};
/** 改名字时，那一格里放回他写的几个字。 */
export const whatIn = (name: string, base: string): string => (name === base || (base === FU && name === '面试') ? '' : base === FU ? name.replace(/(复试)?面试$/, '') : name.endsWith(base) ? name.slice(0, -base.length) : name);
/**
 * 名字里写的是哪家店：旺角店签约、旺角店装修、旺角店开业 → 旺角店；没写的、认不出是店的（爸妈家装修、和平酒店签约）给空。
 * shortcut: 签约、装修只认带「店、铺、馆」的店名，别的叫法（「旺角」）要等有了旺角开业才收成一块（shopRows）；常有人这样写时把店名另存一格。
 */
export const shopOf = (name: string): string => { const [, w = '', what = ''] = /^(.+?)(签约|签合同|签租约|装修|开业|开张|开店)$/.exec(name) ?? []; return /^(重新|再次?|二次|正式|试|新)$/.test(w) || !(/^开/.test(what) || (/店|铺|馆/.test(w) && !/酒店|宾馆|婚|殡|4s/i.test(w))) ? '' : w; };
/** 两件都写了店名、又不是同一家的，不拿这一件顶那一件。 */
export const sameShop = (a: string, b: string): boolean => { const x = shopOf(a), y = shopOf(b); return !x || !y || x === y; };
/** 替这家店去挑：店名写在网址里，选日子那页先填好（ui/PickView.tsx）。 */
export const forShop = (hash: string, shop: string): string => (shop ? `${hash}&dian=${encodeURIComponent(shop)}` : hash);
/** 这几样的名字别处要认（换下一步、问一声），不给改。 */
export const FIXED_NAME = /^(领证|婚礼|返程|出车|辞职|放假收工|年后开工|过大礼|下聘|送聘礼|彩礼|纳采|回门)$|^(过户|上牌)/;
/** 要早办的几件（nextThing.ts Prep.far）提前多少天说一次（30 天验收 r19-2：碑要先定石料、碑文，提前一天才说就晚了）。 */
export const FAR_DAYS = 45;
/** 是个日子（生日、头七、除夕），不是一件要去做的事：前面能带「是」。「明天是交物业费」「周二是出差」不像话（5.11）。 */
export const isDay = (name: string): boolean => !/烧七$/.test(name) && /(日|周年|[头一二三四五六七]七|\d ?天|[满弥]月|周岁|诞|寿|节|除夕|小年|送灶|初[一二三四五六七八九十]|十五|十六|腊八|年廿八|[尾头]牙|元宵|端午|中秋|重阳|冬至|清明|中元|七夕|龙抬头|拜天公|预产期)$/.test(name);
/** 「搬家还有 12 天」「明天搬家」「今天是头七」；过了的不说明天、今天（06j-1）。 */
/** 当天要办的（立碑、出殡）和做七、忌日撞在一天：「立碑，也是父亲五七」，不写成「是立碑、父亲五七」（盲审三 t11m-14）。 */
const mixed = (name: string) => { const xs = name.split('、'), act = xs.filter((x) => !isDay(x)), ds = xs.filter(isDay); return act.length && ds.length ? `${act.join('、')}，也是${ds.join('、')}` : ''; };
export const leftSay = (name: string, n: number, sang = false) => (n >= 0 && n <= 1 && sang && mixed(name) ? `${n ? '明天' : '今天'}${mixed(name)}` : n < 0 ? `${name}已经过了` : n <= 1 && sang && /^.{1,3}的.{2}/.test(name) && !isDay(name) ? `${name}，${n ? '明天' : '今天'}到日子` /* 「明天存的茅台」像明天才存（盲审四 v26m-L6） */ : n <= 1 ? `${n ? '明天' : '今天'}${sang && isDay(name) ? '是' : ''}${name}` : `${name}还有 ${n} 天`);
