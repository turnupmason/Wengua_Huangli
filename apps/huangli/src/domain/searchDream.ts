/**
 * 搜索里说到梦的，先答梦，不去对要办的事（r21h-2：搜「梦见前男友结婚」给了「看婚嫁的日子」）。
 * 梦见认识的人，答书里的「想梦」；梦见东西的，带到推算里的解梦。
 */
import { heldQ } from './held';
import { CALENDAR_ONLY } from './flags';

export interface DreamAnswer { none: string; link: { href: string; label: string }; more?: { href: string; label: string }[] }

/** 说的不是做梦 */
const NOT = /梦想|梦幻|圆梦|追梦|筑梦|红楼梦/;
/** 只写「解梦」「做梦」，没说梦见什么 */
const BARE = /^(?:我|昨晚|昨天|昨夜|晚上|今早|刚才|又|总是?|老是?|经常|天天)*(?:(?:周公)?解梦(?:大全)?|做了?个?梦|发了?个?梦|梦[见到里]?|梦境|梦书|做的?梦)(?:了|什么|怎么解|是什么意思|准不准|准吗)*[?？]*$/;
/** 睡不好、老做噩梦：身体的事，不拿老书吓人 */
const BAD = /噩梦|恶梦|多梦|鬼压床|(?:老是?|总是?|天天|经常|一直)做?梦(?![见到里])/;
/** 认识的人。「其他」「吉他」的「他」不算 */
const WHO = /(?:^|[^其吉])[他她]|(?:^|[^a-z])ta(?![a-z])|前任|前[夫妻]|[前男女]友|男朋友|女朋友|对象|老公|老婆|丈夫|妻子|喜欢的人|暗恋|初恋|旧情人|旧爱|爸|妈(?!祖)|父亲|母亲|爷爷|奶奶|外公|外婆|姥|公公|婆婆|哥|姐|弟|妹|叔|姑|舅|姨|亲人|家人|亲戚|同事|同学|朋友|闺蜜|老板|领导|老师|邻居|儿子|女儿|去世|过世|死去的|已故|托梦|(?:同一|那|某|熟|认识的?)个?人/;
const SELF_GONE = /自己(?:去世|过世|死)/;
const TODAY = { href: '#/today', label: '看今天的黄历' }, TOOL = { href: '#/tuisuan/jiemeng', label: '推算 › 解梦' };
/** App 首版没有解梦，也不列梦书（HIDDEN_BOOKS），只指到今天的黄历；网页版把整句带过去，不用再写一遍（p21-7）。 */
const lookUp = (q: string, bare: boolean) => (CALENDAR_ONLY ? TODAY : bare ? TOOL : { ...TOOL, href: `${TOOL.href}?${heldQ(q)}` });
/** q：转成简体、小写的；raw：他打的原字。不是说梦的给空。 */
export function dreamAnswer(q: string, raw: string): DreamAnswer | null {
  if (!q.includes('梦') || (NOT.test(q) && !/梦[见到里]/.test(q))) return null;
  const bare = BARE.test(q);
  if (!bare && WHO.test(q) && !SELF_GONE.test(q)) return {
    none: `「${raw}」：白天惦着谁，夜里就梦见谁，书里叫「想梦」，好坏都不用当真。`,
    ...(CALENDAR_ONLY ? { link: TODAY } : { link: { href: `#/dianji/search?q=${encodeURIComponent('想梦')}&f=minsu`, label: '看书里怎么说「想梦」' }, more: [lookUp(q, false)] }),
  };
  if (BAD.test(q)) return { none: `「${raw}」多半是累着了、心里压着事，不是什么兆头。连着好几天睡不好，去看看医生。`, link: lookUp(q, true) };
  return { none: `「${raw}」不用挑日子${CALENDAR_ONLY ? '。梦多半是白天惦着的事，好坏都不用当真' : '，可以到推算里看'}。`, link: lookUp(q, bare) };
}
