/** 「办完一件，接下一件」里首页也要用的几句：认是哪一串、办完第二天怎么问。不碰历法；每一步是哪天在 nextThing.ts。 */
import { BUILD, errandOf, shown } from './errand';

export type Chain = 'cert' | 'engage' | 'bed' | 'wed' | 'baby' | 'move' | 'open' | 'car' | 'deal' | 'house' | 'reno' | 'quit' | 'sang';
/** 按倒数里的叫法认（domain/countdown.ts dayName、日课单的叫法、用户看到的「领证」）。 */
/**
 * 「记一下」的日子：出成绩、发工资、付款、交房、合同到期，只是记着哪天，不是要去办的那件事（L01-S、N01-23）。只在这里认；提醒、首句、四格、清单都问它。
 * at：提前几天说（0 当天早上，1 前一晚）；say：到时说的一句，不带句号。选日子定下的（带 event）、丧事不算。
 */
/** 考研 → 考研成绩，面试 → 面试结果；自己记的「高数出成绩」→ 高数成绩。 */
export const scoreOf = (of: string) => (/成绩|结果/.test(of) ? of.replace(/出(成绩|结果)$/, '$1') : `${of}${/面试|见工/.test(of) ? '结果' : '成绩'}`);
/** 学校里的考试：没有准考证，也没有「过了吗」「下一场面试」（N22f-1）。 */
export const SCHOOL = /期末|期中|月考/;
export interface Memo { at: number[]; say: string; /** 前一晚、当天另有一句：两三天里不一字不差说三遍 */ eve?: string; day?: string }
const MEMO: [RegExp, number[], string, string?, string?][] = [
  [/(期末|期中|月考).*成绩$/, [1, 0], '考得怎样都先歇一歇，再看错题', , '看完先歇一歇，错题过两天再翻'],
  [/成绩$/, [1, 0], '查分要用的账号先找出来', , '一时刷不出来别急，过一会儿再看'], [/结果$/, [1, 0], '手机别静音，邮箱也看一眼', , '到下午还没消息的，问一声也不失礼'],
  [/^试用期到期$/, [7, 0], '转正的事，问一声主管', , '转正的单子收好；还没说定的，今天问清楚'], [/到期$/, [30, 7, 0], '续还是退，和对方说定', , '续的把字签好，退的把东西点清'],
  [/^开学$/, [7, 1, 0], '车票、要交的东西先看一眼', '书包、要交的东西今晚装好', '路上慢一点，到了说一声'], // L01-Y
  [/^约复查$/, [0], '打个电话，问清哪天能去'], // 「还没约，过三天再说」记下的那天
  [/^对方还钱$/, [1, 0], '翻出借条、转账记录，好好问一声', , '到账了点开勾一下，没到的好好问一声'],
  [/工资/, [0], '到账看一眼，给自己加个菜'], [/付款|还款|房租|房贷|车贷|月供|信用卡|花呗/, [3, 0], '看一眼账号、金额和转账限额', , '交好了，点开勾一下'],
  [/^交车$/, [7, 1, 0], '约好几点，看里程和划痕，随车的证件点清', '证件、尾款的卡今晚放包里', '里程、划痕当面看清，随车的证件点齐'], [/(交厂|交铺)$|^交房$/ /* 开店的带着店名：旺角店交铺（34j-3） */, [7, 1, 0], '约好几点、谁在场，水电表拍下来，钥匙点清', '合同、证件今晚理好，几点到再说一声', '水电表拍下来，钥匙当面点清'], [/^交接$/, [7, 1, 0], '约好几点、谁在场，东西当面点清', '要交的东西今晚理好', '当面点清，签了字的留一份'],
];
export function memoOf(x: { name: string; event?: string; sang?: boolean; every?: boolean }): Memo | undefined {
  if (x.event || x.sang) return undefined;
  const m = MEMO.find(([re]) => re.test(x.name));
  return m ? { at: m[1], say: m[2], ...(m[3] ? { eve: m[3] } : {}), ...(m[4] ? { day: m[4] } : {}) } : x.every ? { at: [1, 0], say: '' } : undefined;
}
/**
 * 每天那句都按当天写，前一晚拿去说明天时：当天才用得上的半句（「交好了，点开勾一下」「一时刷不出来别急」）换成前一晚的；「后天出成绩」不带前一天才说的那句，免得连说三天（L01-X）。
 * bare：白天首句已经说过，「明天」那行只说是什么。
 */
export const memoEve = (s: string, bare = false): string => {
  // 「回国的日子，路上慢一点」：照那件事自己的前一晚说。先认这个，不然当天那句和「开学」一样的，会换成「书包、要交的东西」（08i-1）
  const it = /(?:^|是)([^，。]*)的日子，/.exec(s)?.[1], e = it ? errandOf(it) : undefined;
  if (e && s.includes(`，${e.day}`)) return s.replace(`，${e.day}`, bare ? '' : `，${e.eve}`);
  return MEMO.reduce((t, [re, , say, eve = say, day]) => (day && new RegExp(re.source.replace(/[\^$]/g, '')).test(t) /* 「回家」和「开学」当天那句一样，不拿开学前一晚的顶上（L01i-4） */ ? t.replace(new RegExp(`(后天[^，。]*)，${eve.replace('今晚', '[今明]晚')}`), '$1').replace(`，${day}`, bare ? '' : `，${eve}`) : t), s);
};
/** 提前几天点开那天看的：还没到，不叫他「交好了勾一下」，写先备什么（34i-6）。 */
export const memoAhead = (s: string): string => MEMO.reduce((t, [, , say, , day]) => (day ? t.replace(`，${day}`, `，${say}`) : t), s);
/** 「记一下」的那天办完了，按钮怎么写（N38f-2）；出成绩、开学另有下文，不给。 */
export const memoDone = (name: string): string => (/验收/.test(name) ? '验过了' : /成绩$|结果$|开学|对方还钱/.test(name) ? '' : /付款|还款|尾款|首付|房租|房贷|车贷|月供|信用卡|花呗|水电|学费|物业/.test(name) ? '交了' : /工资/.test(name) ? '到账了' : memoOf({ name }) ? '办好了' : '');
/** 搬的是厂、店、公司，不是住家（盲审六 x07m-9）。 */
export const WORK_MOVE = /搬(?!家公司).{0,6}(?:厂|公司|办公室|铺|店|仓|工作室)|(?:厂|公司|办公室|铺|店|仓|工作室).{0,3}(?:搬|迁|入伙|入宅)|厂房|迁址|[换新]办公室/;
/** 冲到合伙人照哪件事提：搬厂搬店的同动工（x07m-8）。 */
export const palEv = (e: string | undefined, name = '') => (e === 'banjia' && WORK_MOVE.test(name) ? 'dongtu' : e);
const CHAIN: [RegExp, Chain][] = [[/领证/, 'cert'], [/^(订婚|定亲|文定|提亲|过大礼|下聘|送聘礼|彩礼|纳采)/, 'engage'], [/^(安床|挪床|换床)$/, 'bed'], [/^(婚礼|结婚|嫁娶)/, 'wed'], [/搬家|入宅|^(?!.*拜神入伙).*入伙/, 'move'] /* 店里拜神入伙不是搬家：不问身份证地址、不算搬家周年（盲审三 t07m-12） */, [/^(开业|开张|开市)|开业$/, 'open'], [/(提|买).*车$|新车$|^二手车$|^上牌/, 'car'], [/^买房/, 'house'], [/^签(约|合同)|(签约|合同)$/, 'deal'], [/^装修/, 'reno'], [/^辞职$/, 'quit'], [/安葬|出殡|附葬/, 'sang']];
/** 自己起了名字的（旺角店开业、爸妈家搬家），叫法认不出就照事项的平常叫法认；event 不给就只认叫法。 */
const PLAIN: Partial<Record<string, string>> = { jiaqu: '婚礼', dinghun: '订婚', banjia: '搬家', kaiye: '开业', zhuangxiu: '装修', maifang: '买房', manyue: '满月酒', bairi: '百日宴', titai: '剃胎头' };
const known = <T,>(name: string, event: string | undefined, f: (n: string) => T | undefined): T | undefined => f(name) ?? (event && PLAIN[event] ? f(PLAIN[event]!) : undefined);
export const chainOf = (name: string, event?: string): Chain | undefined => /宿舍|寝室/.test(name) ? undefined /* 临时住处，没有安床、过户、暖房（盲审四 v01f-2） */ : known(name, event, (n) => CHAIN.find(([re]) => re.test(n))?.[1]);
/** 书上没有、也不拿别的事来评等级的：各有自己的一页（ui/OwnDays.tsx），定下来不带事项（N20-1、N21-1）。值是从哪件事点进来的。 */
export const OWN: Record<string, 'shangren' | 'kaiye'> = { 辞职: 'shangren', 年后开工: 'kaiye', 放假收工: 'kaiye' };
/** 打针不是病：不叫人养着，自己一套话（N22-2、N22-3）。 */
export const VAX = /疫苗|打针|接种|预防针/;
/** 办完要问一句的：成串的几件，加摆酒、出门、收账、约会、打疫苗、请师傅动工的。看病、考试、理发不问。 */
export const asks = (name: string, event?: string) => !!chainOf(name, event) || VAX.test(name) || event === 'dongtu' || BUILD.includes(event ?? '') || /^(manyue|bairi|diaoyu|chuxing|shoucai|anzao|anmen)$/.test(event ?? '') || /^过户|^安灶$|^安门$|^装门$|^暖房$|^年后开工$|约会|相亲|见家长|表白|告白|求婚|^(满月酒|百日宴|头一次出远门|出远门|出差|返程|收账纳财|钓鱼|钓鱼捕鱼|露营|爬山|旅游|自驾)$/.test(name);
/** 请了客、收了礼的，人情账里算哪一类；不是摆酒的给空：过生日不算，寿宴、生日酒才算；外婆百日是做七（32h-2：给妈妈过完生日问「谁随了多少」）。首页那张卡、第二天那条提醒都问它（N19g-1）。 */
export const giftOf = (name: string, sang = false): string => (sang ? '' : /^结婚$|婚礼|婚宴|回门宴/.test(name) ? '结婚' : /满月|百日(?!$)|^(宝宝)?百日$|周岁|抓周/.test(name) ? '满月、周岁' : /寿[宴酒]|[做大祝过]寿$|生日[宴酒会]/.test(name) ? '生日' : /乔迁|暖房|搬家酒/.test(name) ? '搬家' : /订婚/.test(name) ? '订婚' : /升学宴|谢师宴|酒席|宴客|请客|上梁/.test(name) ? '请客' : '');
const NOUN = /礼$|酒$|宴$/;
/** 问几天以内的；过了就不再问。 */
export const ASK_DAYS = 7;
/** 丧事不问顺不顺利，只轻轻说一句。when：「昨天」或「1月8日」。 */
export const askSay = (name: string, when: string, sang = false, event?: string) => (sang ? errandOf(name, event, true).fin! : `${when}${NOUN.test(name) ? '的' : ''}${/^装修/.test(name) ? '装修开工' : shown(name)}，${errandOf(name, event).ask}？`);
/** 看病、手术这类：办完只说一句体面的，不问顺不顺利，不接同类（D-0042 第二条）。 */
const CARE = /看病|手术|复查|体检|拔牙|住院|产检|近视/;
/** 真要养着、半个月先别理发洗头的：动过手术、拔牙、住院；体检、复查、产检、洗牙、疫苗不算（N22-3）。 */
export const HEAL = /术$|手术|拔.*牙|智齿|住院|开刀|飞秒|激光/;
export const isCare = (name: string, event?: string) => event === 'qiuyi' || CARE.test(name);
/** 做完要回去复查的（10g-B）。 */
export const isOp = (x: { name: string; event?: string }) => /手术|近视|激光/.test(x.name) && isCare(x.name, x.event);
/** 去庙里求、还愿的：办完说去过了，接着问下回哪天（N23 要什么）。 */
export const TEMPLE = new Set<string | undefined>(['qiusi', 'qifu']);
/** 一回接一回的：办完给「下回哪天，就定」，最早隔几天（r39h-1、p04h-3：答完「顺利」就没了下文，只接约人、理发）。理发按剪完三周另算（goodDays.ts nextCut），出门另有下一趟（nextTrip.ts）；领证、手术这类一回的没有。 */
export const AGAIN: Record<string, number> = { diaoyu: 5, yanke: 12, qiusi: 14, qifu: 14, jisi: 14, zaihua: 14, shoucai: 25 };
/** 提前办完、又不成串的，点了「已经办完了」说一句（r16-1）。 */
export const doneSay = (name: string, sang = false, event?: string) => errandOf(name, event, sang).fin ?? `${shown(name)}办好了，辛苦了`;
/** 点开就选好「什么事」和日子。 */
export const giftHash = (name: string, date: string) => `#/renqing?w=${encodeURIComponent(giftOf(name))}&d=${date}`;
/** 办过了怎么说，照他自己的叫法：面试不叫「考过了」，提新车不叫「签过了」（N01-3、N02-8）。 */
export function doneWord(name: string, event?: string): string {
  if (/面试|见工/.test(name)) return '面过了';
  if (VAX.test(name)) return '打完了';
  if (/提.*车$|^新车$/.test(name)) return '提过了';
  if (/买/.test(name)) return '买好了';
  if (TEMPLE.has(event)) return '去过了';
  if (event === 'qiyue' && /签/.test(name)) return '签过了';
  if (event === 'kaoshi') return /考|试|科目/.test(name) ? '考完了' /* 「考过了」也听成通过了（r29-新7） */ : '办过了';
  if (event === 'qiuyi') return /术$|拔牙/.test(name) ? '做完了' : '看过了';
  if (event === 'titou') return /理发|剪|剃/.test(name) ? '刚剪过' : /染/.test(name) ? '刚染过' : /烫/.test(name) ? '刚烫过' : '刚做过';
  if (event === 'chuxing') return '刚去过';
  if (event === 'yanke') return '刚约过';
  if (event === 'shangren') return '入职了';
  if (event === 'zhuangxiu') return '开工了';
  return /^搬/.test(name) ? '搬过了' : '办过了';
}
/** 「办完了」那颗按钮：装修选的是开工那天，砸第一锤不叫办完（N24-1）。 */
/** 同一个事项里另算一件的：过大礼不是订婚，过户不是买车（r11-B2、r09-A4）。word 是这会儿在挑的叫法，没说叫法的不分。 */
/** 提车、买车，「提新车」「买辆二手车」都算（N02f-1：漏了「提新车」，过户挑到提车前头去）。 */
export const CAR = /[提买](?!前).{0,4}车(?!位|库|票|站)|^新车$/;
const OWN_ONE = /^(过大礼|下聘|送聘礼|彩礼|纳采)$|^(过户|上牌)/;
export const isOwnOne = (word: string) => OWN_ONE.test(word);
/** 发给别人的链接能带上的叫法（网址 n=，在 # 后面，服务器收不到）：都是平常词，对方点开看到的和图上一个名（38i-1：图上写染发，点开是理发）。店名、谁家这类自己起的不带。 */
export const linkName = (...xs: (string | undefined)[]) => xs.find((w) => !!w && (isOwnOne(w) || /^(染发|烫发|做头发|剪头发|钓鱼|露营|爬山|徒步|旅游|自驾|滑雪|出差|回家|回老家|约饭|聚餐|请客|提新车|提车|买车|拍婚纱照)$/.test(w)));
/** 「接下来」里带着自己的叫法去挑的（网址 n=）：页面、倒数、日历都照它叫（16g-D：点的是暖房，出来叫约饭摆酒）。 */
export const STEP_NAME: Record<string, string> = { 挪床: 'anchuang', 换床: 'anchuang' /* 自己家里挪一挪，不叫「安床」，像是结婚铺新床（r17j-3） */, 头一次出远门: 'chuxing', 暖房: 'yanke', 装门: 'anmen' /* 装修那条线上叫装门，定下来也叫装门 */ };
/** 都归签约那一类、却是几件事的：退租、提车、租房。两边认得出又不是一样的，各记各的（盲审四 v06f-1：定退租把签租约冲掉了）。 */
const kindOf = (n: string) => (/退租|退房|解约/.test(n) ? '退' : CAR.test(n) ? '车' : /租/.test(n) ? '租' : /面试|见工/.test(n) && !/考试/.test(n) ? '面' : '');
export const sameErrand = (word: string, name: string) => !word || word === name || (!isOwnOne(word) && !isOwnOne(name) && ['退', '面' /* 面试和考试各记各的（盲审五 w55f-1） */].every((k) => (kindOf(word) === k) === (kindOf(name) === k)) && (!kindOf(word) || !kindOf(name) || kindOf(word) === kindOf(name)));
export const finWord = (name: string) => (/^(求子|求嗣|祈福|还愿)|[去到].*[庙寺观宫]|上香/.test(name) ? '去过了' : /装修$/.test(name) ? '开工了' : /理发|剪/.test(name) ? '剪完了' : /染发|烫发|做头发/.test(name) ? '做完了' : CAR.test(name) ? '提到了' : '办完了');
/** done:日期：那天点了「已经办完了」，还没说顺不顺利，接着问三天（16-G）。 */
export type Answer = 'ok' | 'bumpy' | 'moved' | 'seen' | `done:${string}`;
/** 一辈子没几次的事，办完了不再推下一天（16-H）：[办完怎么说, 还要再办的怎么叫]。 */
const ONCE: [RegExp, string, string][] = [[/领证/, '领完证了', '还要再挑的'], [/^(婚礼|结婚|嫁娶)/, '婚礼办完了', '还要再挑的'], [/^订婚|^定亲/, '订完婚了', '还要再挑的'], [/^(过大礼|下聘|送聘礼|彩礼|纳采)/, '过完大礼了', '还要再挑的'], [/搬家|入宅|入伙/, '搬完了', '还要再搬的'], [/^(开业|开张|开市)|开业$/, '开张了', '还要再开一家的'], [/^买房/, '买好了', '还要再买的'], [/满月酒|百日宴|剃胎头/, '办完了', '还要再挑的']];
export const doneOnce = (name: string, sang = false, event?: string) => known(name, event, (n) => ONCE.find(([re]) => re.test(n))) ?? (sang ? [/./, '办完了', '还要再挑的'] as const : undefined);
/** 顺利的能记成每年的纪念日。 */
export const ANNIV: Partial<Record<Chain, 'cert' | 'wed' | 'move' | 'open'>> = { cert: 'cert', wed: 'wed', move: 'move', open: 'open' };
/** 上回是剪的、染的还是烫的（r01f-3：染了头发，提醒说「上次是 12月27日剪的」）。 */
export const cutDid = (name = '') => (/染/.test(name) ? '染的' : /烫/.test(name) ? '烫的' : '剪的');
