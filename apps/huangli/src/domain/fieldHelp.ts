/**
 * 随手填的一格（称呼、店名、备注、时辰、要找的字）像不像在求助。认词仍是 qiuzhu.ts 那一套，这里只管两件事：
 * 称呼格里平常的人名、馆号、公司名不当求助；格子限字数，判的是他打的整句，不是剩下的半句（ui/Say.tsx）。
 */
import { helpKind, isSentence, nameHelp, noteKind, once, type HelpKind } from './qiuzhu';
import { helpScore } from './qiuzhuScore';
import { toJian } from './fanti';

/** 在说一件事、在说自己的，不像个名字。 */
const TELLS = /我|俺|咱|[他她它佢]|想|没|不(?!二|凡|易|夜|老|亦)|了(?!然|凡|尘|空)|吗|被|逼|别|快|要|让|救(?:命|救)|再见|最后|对不起|好[累难苦痛疼怕]|哪|几[号点天时]|边日|怎么|什么|在(?!线)|困|锁|绑|跳楼|烧炭|割|吞|喝|从|去|[\s，。,.!！?？~、](?=.*[\u4e00-\u9fff])/;
/** 店名、单位名：后一组尾字明摆着是单位的，前面带「最后」「不」也还是名字。 */
const PLACE = /(?:中心|馆|店|堂|社|工作室|所|铺|阁|轩|斋|诊所|酒[吧楼]|超市|网|小组|传媒|俱乐部|道场|坊|殿|庙|寺|观|科|室|部|队|吧|热线)$/, FIRM = /(?:公司|集团|厂|乐队|事务所|协会|公益|基金会|医院|中心|婚介所|书店)$/;
/** 说到自己、说到他、分两截的，再像店名也照认。 */
const ABOUT = /我|俺|咱|[他她它佢]|想(?!象)|被|在(?!线)|困|哪|几[号点天]|边日|[\s，。,.!！?？](?=.*[\u4e00-\u9fff])/;
/** 「催债的小吴」「急诊科刘主任」「救命恩人」「讨债鬼」「最疼我的外婆」；姓加一两个字的真名（「苏醒」）。 */
const CALLED = /(?:[小老阿](?![公婆孩三人家师妈爸])[\u4e00-\u9fff]|[\u4e00-\u9fff](?:主任|医生|大夫|护士|老师|律师|警官|队长|经理)|恩人|鬼)$/, DEAR = /^最?[疼爱]我的[\u4e00-\u9fff]{1,3}$/;
const REAL = /^[王李张刘陈杨黄赵吴周徐孙马朱胡郭何林罗高梁宋郑谢韩唐冯董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶余潘杜戴夏钟汪田任姜范方石姚谭邹熊陆郝孔白崔康毛邱秦江史顾侯邵孟龙段雷汤尹黎易武乔贺赖龚][\u4e00-\u9fff]{1,2}$/;
/** 明摆着是单位、铺子的名字：备注、店名格里写了也不当求助（「杀猪盘反诈中心」）。 */
const isPlace = (t: string, s = t.replace(/(?:开业|开张)$/, '')) => !ABOUT.test(s) && (FIRM.test(s) || (PLACE.test(s) && !TELLS.test(s)));
/** 名字、称呼：说得出是哪一样求助的，或者四个字以上、带重字眼、又像在说一件事的才算；认不出的照常收。 */
const person = (t: string): HelpKind | 'ask' | null => {
  const s = toJian(t.trim()), k = nameHelp(t), called = s.length < 9 && CALLED.test(s);
  if (!k || DEAR.test(s) || (REAL.test(s) && k !== 'life') || isPlace(s) || (!ABOUT.test(s) && called && k !== 'life')) return null;
  return noteKind(t) ?? (TELLS.test(s) ? k : null);
};
/** 一句话：平常说看病的照记（「医生说半年后再来」），喘不上气的不算平常（「喘唔到气 心口好痛 边日睇医生」）。 */
const note = (t: string): HelpKind | 'ask' | null => isPlace(toJian(t.trim())) || (noteKind(t) === 'ask' && /《.+》/.test(t)) /* 师傅引书的意见 */ ? null : noteKind(t) ?? (helpKind(t) === 'doctor' && /[喘透抖]\s?[唔不][到上过]/.test(toJian(t)) ? 'ask' : null);
/** 贴进来就被截短的半句（「想挑个安静的日子 把自己」）：认不出词，整句的口气像。 */
const half = (t: string): 'ask' | null => (t.length <= 24 && /我|想|自己|最后|走/.test(t) && isSentence(t) && helpScore(t) >= 1.5 ? 'ask' : null);
const asPerson = once((t) => person(t) ?? half(t)), asNote = once((t) => note(t) ?? half(t));
export const fieldHelp = (text: string | undefined, name?: boolean): HelpKind | 'ask' | null => (text?.trim() ? (name ? asPerson : asNote)(text) : null);
/** 存下来的一句：平常的照格子的字数，求助的整句留着——截成半句，下回就认不出、又翻出来了。 */
export const cutSaid = (text: string, max: number): string => text.slice(0, fieldHelp(text) ? 300 : max);
