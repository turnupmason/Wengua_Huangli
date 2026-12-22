/**
 * 轻生一类的话（第十一轮 r28-3）：搜索、小六壬、解梦共用一份词表和求助文字。
 * 命中时只给 <CrisisHelp />（ui/CrisisHelp.tsx），不推占问、日子、会员，也不扣次数。
 */
import { toJian } from './fanti';
import type { HolidayRegion } from './holidayTables';

const RE = new RegExp([
  '自杀', '自尽', '轻生', '自残', '自伤', '自我了断', '寻死', '求死(?!党)', '寻短见', '割腕', '上吊', '服毒', '遗书',
  '不想活(?![动跃血])', '不想再活', '活不下去', '活够了', '活腻', '不如死', '死了算了', '死掉算了', '去死(?![党皮])',
  '想死(?![你您我他她它咱妈爸]|家里|猫|狗|党)', '活着(?:好累|太累|没意思|没意义|没什么意思|真没意思|干什么|干嘛)', '不想活着',
  '(?:结束|了结|了断)(?:自己|生命|一生|我的命)', '跳楼(?!价|机|甩|大)', '跳河', '跳江', '跳海', '跳桥', '卧轨', '烧炭自',
  '(?:吃|吞)安眠药', 'suicid', 'kill myself', 'want to die', 'end my life',
].join('|'), 'i');
/** 话里有没有轻生、自伤的意思（繁体先转简体）。宁可多认，不漏。 */
export const isCrisis = (text: string): boolean => RE.test(toJian(text).toLowerCase());

export interface CrisisText { head: string; near: string; danger: string; tel: { label: string; tel: string }[] }
/** 求助文字；region 用现有的地区设置（services/holidayRegion 的 holidayDefault）。认不出地区的只写「当地急救电话」，不猜号码。 */
export function crisisText(region: HolidayRegion | ''): CrisisText {
  const tel = region === 'cn' ? [{ label: '心理援助热线', tel: '12356' }, { label: '急救', tel: '120' }, { label: '报警', tel: '110' }]
    : region === 'us' ? [{ label: '心理危机热线', tel: '988' }, { label: '急救、报警', tel: '911' }] : [];
  return {
    head: '你现在可能很难受，别一个人扛着。',
    near: '先找一个信得过的人，家人、朋友、同事都行，打电话或当面告诉他，请他陪着你。要是你在担心别人，先去陪着他，别让他一个人待着。',
    danger: tel.length ? '有立即的危险，马上打急救电话。想找人说说话，也可以打热线。' : '有立即的危险，马上打当地急救电话。当地的心理援助热线也可以打。',
    tel,
  };
}
