/**
 * 典籍搜索框的总目录（盲测十四乙以后）：先认问的是哪一样（开面、社日、头七），再认问的是哪一面
 * （是什么、怎么来的、什么时候、几个、谁、带什么、朝哪边、忌什么、能不能、怎么办），照那一面答；那一面没写的给空，不拿别的话充数。
 * 答话在 muluTable.ts。日子一律用 searchDays 现算。
 */
import type { EventId } from './almanacShared';
import { EVENT_LIST } from './almanacShared';
import { CALENDAR_ONLY } from './flags';
import { ZHI, dayGz, zhiAt, zi } from './ganzhi';
import { kinAsk } from './kin';
import { lichunYear } from './lichun';
import { MULU, OWN } from './muluTable';
import { addDays, eveSay, iso, lunarMD, lunarSay, nextDays, nextLunarDay, nextTerm, TERMS, ymdSay } from './searchDays';
import { doc, type Go } from './searchTerms';

export interface Mulu { say: string; go: Go[]; w: string; rest: number; bare?: boolean; /** 算出来的，不用再核 */ sure?: boolean }
type Topic = { ways: { parts: (RegExp & { may?: boolean })[]; not?: RegExp }[]; w: string; head: string; go: Go[]; face: Record<string, string> };
/** 问能不能、哪天的，不是问这个词是什么 */
const MAY = /能|可以|适合|哪天|几号|今天|明天|后天|怎么办|吗|同时|都/;

/** 同一样东西的几种叫法，表里用一个大写字母代替 */
const SAME: Record<string, string> = {
  B: '搬(?:进|去|到|入)?新?(?:家|房子?|屋|居)|乔迁(?:新居)?|入宅|入伙|新家|新房子?|新居|搬',
  H: '结婚|婚礼|婚宴|办?喜事|成亲|大婚|娶亲|娶媳妇|出嫁|嫁人|嫁女儿?|迎亲|接亲|婚',
  X: '新娘子?|新媳妇|出嫁|嫁人|嫁女儿?|接亲|迎亲|结婚|婚礼',
  S: '葬礼|白事|丧事|办丧|丧礼|去世|过世|离世|人没了|死人|死者|死后|死去|人死|死了|逝者|往生|走了?(?:的人|以?后)|老人走了?|亲人走了?|人走了?|丧',
  Y: '孕妇|怀孕|怀着?(?:孩子|宝宝|娃)?|有喜|有了?身孕|大肚子|孕期|孕妈|孕',
  W: '宝宝|宝贝|孩子|小孩子?|婴儿|新生儿|娃娃?|小朋友|儿子|女儿|小儿',
  F: '上坟|扫墓|扫坟|祭扫|拜山|坟地|墓地|坟墓|坟头?|墓',
  N: '晚上|夜里|夜晚|半夜|深夜|大晚上|天黑(?:了|以?后|之后)?|太阳下山|过夜|隔夜|晚',
  G: '过年|春节|年三十|除夕|大年.{1,2}|正月|新年|年夜饭|初一',
  P: '拜佛|拜神|拜菩萨|礼佛|上香|烧香|进庙|逛庙|去庙里?|寺庙|寺院|寺里|庙里|进香|庙|寺',
  M: '碰[到上见]?|遇[到上见]?|撞[到上见]?|看[到见]|见到?',
  K: '开业|开张|开店|开市|新店|店铺?',
  V: '送给?|送人',
  Z: '祖先|祖宗|先人|老祖宗|祖',
};
/** 末尾带「?」的一格可有可无，有就算进题名里 */
const re = (x: string) => /^\(\?:[^()]*\)\?$/.test(x) ? Object.assign(re0(x.slice(0, -1)), { may: true }) : re0(x);
const re0 = (x: string) => new RegExp(x.replace(/\//g, '|').replace(/[A-Z]/g, (c) => `(?:${SAME[c]})`));
const tool = (id: string, label: string): Go => ({ href: `#/tuisuan/${id}`, label });
const GO: Record<string, Go> = {
  今: { href: '#/today', label: '看今日宜忌' }, 方: { href: '#/today?to=fang', label: '看今天的方位' }, 时: { href: '#/today', label: '看今天的好时辰' }, 选: { href: '#/pick', label: '说一件事，看哪天好' },
  家: { href: '#/today?jia=1', label: '到「我家」填生日' }, 孕: { href: '#/today?jia=1&yun=1', label: '到「我家」勾上「家有孕妇」，每天看胎神在哪' }, 年: { href: '#/guonian', label: '过年安排：哪天做什么' },
  情: { href: '#/renqing', label: '记人情账' }, 月: { href: '#/tixing?to=moon', label: '初一、十五前一晚提醒' }, 书: { href: '#/dianji', label: '看看有哪些书' },
  神: tool('shendan', '神诞与斋日：神佛生日在哪天'), 合: tool('hehun', '八字合婚：看两人合不合'), 命: tool('benming', '填出生年，看哪一年犯不犯太岁'), 七: tool('zuoqi', '做七排期：头七、百日是哪天'),
  宫: tool('wojia', '我家九宫格：书桌、床头、动工各在哪一边'), 行: tool('chuxing', '出行看日子：哪天走、朝哪边走'), 名: tool('qiming', '起名'), 论: tool('riqi', '古书论日：几部老书怎么说某一天'), 属: tool('nianjing', '古书论年：属相、年景、年俗'),
  昌: tool('wenchang', '文昌位与考试'), 修: tool('xiufang', '今年房子哪一方能动工'), 灶: tool('anzao', '安灶方位'), 门: tool('menshui', '大门与水路方位'),
  兆: CALENDAR_ONLY ? { href: '#/today', label: '看今日宜忌' } : tool('zhanyan', '眼跳耳鸣：老话怎么说'),
};
/** 「>jiaqu」去挑日子；「>B081:择日杂论」翻到书里那一段；「>月」是上面那几个 */
export const goOf = (t: string): Go => GO[t] ?? (/^B\d/.test(t) ? ((d) => (t[4] === '-' ? { ...d, href: d.href.replace('.md', encodeURIComponent('-表') + '.md') } : d))(doc(t.slice(0, 4), t.slice(t.indexOf(':') + 1), '翻到书里讲它的那一段')) : { href: `#/pick?e=${t}`, label: `看哪几天适合${EVENT_LIST.find((e) => e.id === (t as EventId))!.label}` });

let topics: Topic[] | undefined;
/** 一行一样东西：「叫法 叫法 >去处｜面 答话｜面 答话」；叫法里「+」是两样都要有（先后不拘），「/」是有一样就行，「!」后面的字出现了就不是它（单写一格的管整行） */
const load = (): Topic[] => {
  if (topics) return topics;
  let base = '今'; topics = [];
  for (const l of MULU.split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '@') { base = l.slice(1).trim(); continue; }
    // 「#亲 甲的乙|甲的丙 | 答话」：亲戚怎么叫；「# 嫁娶|别名 解释 >去处」：黄历上宜忌栏里的词
    const kin = /^#亲 (\S+) \| (.+)$/.exec(l), yi = /^# (\S+) (.+?)(?: >(\S+))?$/.exec(l);
    if (kin) { topics.push({ ways: [{ parts: [new RegExp(kin[1])] }], w: '称呼', head: kin[1], go: [], face: { '*': kin[2] } }); continue; }
    if (yi) { const w = yi[1].split('|')[0]; topics.push({ ways: [{ parts: [/[宜忌]|[黄皇]历|通书|通胜/, new RegExp(yi[1])], not: MAY }], w, head: yi[1], go: [goOf(yi[3] ?? '今')], face: { '*': `黄历上的「${w}」${yi[2][0] === '是' ? '' : '说的是'}${yi[2]}。写在「宜」里，这天合适办；写在「忌」里，换一天。` } }); continue; }
    const [head, ...cells] = l.split(' | '), ks = head.trim().split(/ +/), go = ks.filter((k) => k[0] === '>').map((k) => k.slice(1)), ways = ks.filter((k) => !'>=!'.includes(k[0])), no = ks.find((k) => k[0] === '!')?.slice(1);
    const face: Record<string, string> = {};
    for (const c of cells) { const i = c.trim().indexOf(' '), t = c.trim(); for (const f of t.slice(0, i)) face[f] = t.slice(i + 1); }
    topics.push({ ways: ways.map((w) => { const [a, own] = w.split('!'), not = [own, no].filter(Boolean).join('/'); return { parts: a.split('+').map(re), not: not ? re(not) : undefined }; }), w: ks.find((k) => k[0] === '=')?.slice(1) ?? ways[0].replace(/[+!/].*$|[A-Z?:.*(){}\d,^$]/g, ''), go: (go.length ? go : [base]).map(goOf), face, head });
  }
  return topics;
};

/** 问的是哪一面，靠前的先看 */
const FACES: [string, RegExp][] = [
  ['吃', /吃|喝/], ['色', /(?:什么|啥|哪[种个]|几种)颜?色|颜色|穿(?:什么|啥|哪|成)/], ['带', /(?:送|带|买|拿|备|准备|提|备着|要|放|装|摆|供|写|说|念)(?:点|些|个|几样|上)?(?:什么|啥|哪些|哪几)|(?:什么|啥|哪些)(?:东西|礼物?|话|字)/],
  ['谁', /谁|的人(?:有|$)|(?:哪个|什么|啥)人|哪[几两]?位|男方还是女方|女方还是男方|男方.{0,3}还是/], ['哪', /哪(?:里|儿|边|个?方|只|个?手|个?位置|头|面|块|一[边头面侧])|(?:什么|啥)(?:地方|位置|方[向位])|左|右|朝[向哪]|方位|位置|朝里|朝外/],
  ['时', /(?:婚|提)?前(?:几天|多久|多少天)|几天前|提前|推后|什么时[候间]|啥时|何时|哪[一几]?[天日年月]|几[月号点]|多会|什么日子|时间|第几天|哪一?个月|早上还是|上午还是|开始|结束/], ['几', /几(?!月|号|点)|多少|多久|多长|多大|单数|双数|单双|成双/],
  ['化', /怎么办|咋办|咋整|怎么整|怎么弄好|化解|破解|补救|怎么处理|咋处理|解决|怎么破/], ['来', /为什么|为啥|为何|干嘛要|凭什么|来历|来源|来由|由来|起源|出处|怎么来|哪来的|从哪来|怎么起的|怎么形成|道理|图(?:个)?(?:什么|啥)|依据/],
  ['忌', /忌|(?:不能|不可以?|不要|别|不该|不许|不让)(?:做|干|碰|办)?(?:什么|啥|哪些)|避开?什么|注意|不能[^吗么?？]{0,4}$/],
  ['能', /能不能|能|可以|可不可以|行不行|行吗|好不好|好吗|好么|要不要|要.{0,6}吗|用不用|需不需要|需要|必须|一定|非得|该不该|会.{0,8}吗|会不会|是不是|是.{0,8}吗|真的|假的|准不准|准吗|灵|有用|信|吉利|要紧|没事|有事|影响|关系|不好|管用|有没有|还.{0,6}吗/],
  ['俗', /习俗|风俗|规矩|讲究|仪式|流程|步骤|活动|怎么|咋|如何|怎样|(?:做|干|办|弄|搞|过)点?(?:什么|啥)|干嘛|顺序|说法|说道|传统/],
  ['是', /什么|啥|意思|含义|寓意|代表|象征|兆头|预兆|征兆|指|区别|分别|差别|不一样|解释|介绍|谁|哪/],
];
/** 这句问的是哪几面，具体的（哪天、送什么、怎么办）在，就只算具体的 */
export const facesOf = (s: string): string[] => { const all = FACES.filter(([, r]) => r.test(s)).map(([k]) => k), sharp = all.filter((k) => SHARP.includes(k)); return sharp.length ? sharp : all; };
/** 这几面问得具体：没单写的就不答，不拿「是什么」充数 */
const SHARP = '吃色带谁哪几时化来';
/** 问讲究的，没单写就说忌什么、是怎么回事 */
const ALSO: Record<string, string[]> = { 俗: ['俗', '忌', '是'], 是: ['是', '俗'], 忌: ['忌'] };
/** 问法和虚字：拿掉题名和这些以后，剩下的字越少越算问的就是它 */
const STOP = new RegExp('男方|女方|重要|参加|颜色|包括|依据|手上|一共|总共|是否|什么情况|多大岁数|干嘛|起来|直接|为什么|为啥|为何|什么时[候间]|啥时候?|什么样|什么|啥子?|怎么样|怎么着?|咋样?|如何|怎样|多少钱?|多久|多长时间|多长|多大|多会儿?|几[天个号月点样年岁次支根条只颗道杯瓶位件层种句把盘桌]?|哪[天里儿个些边种位年月只一几头面方]*|谁家?|干嘛|是不是|有没有|能不能|可不可以|要不要|会不会|该不该|好不好|行不行|用不用|需不需要|吉不吉利|准不准|灵不灵|真的假的|到底|究竟|其实|其他|一般|通常|平时|平常|具体|讲究|说法|说道|忌讳|禁忌|避讳|习俗|风俗|规矩|传统|仪式|流程|步骤|顺序|活动|意思|含义|寓意|意义|代表|象征|预示|来历|由来|起源|来源|出处|道理|兆头|预兆|征兆|老话|老人[家们]?|老辈人?|长辈|我[妈爸奶婆]|婆婆|家里人?|听说|据说|民间|古代|古时候?|以前|从前|旧时|现在|如今|我们|咱们?|你们|大家|别人|人家|自己|今年|明年|今天|明天|那天|这天|当天|当日|时候|时间|日子|期间|开始|结束|区别|分别|差别|不同|一样|关系|影响|需要|必须|一定|应该|可以|适合|合适|注意|准备|避免|化解|破解|处理|怎么办|知道|请问|想问|问一?下|解释|介绍|东西|事情?|地方|位置|方向|方位|朝向|老?[黄皇]历|农历|阴历|阳历|公历|吉利|不吉|真的|假的|有用|灵验|科学|迷信|好|坏|坏事|好事|是|有|没|不|能|会|要|得|该|让|给|把|被|在|到|去|来|从|往|朝|对|向|和|跟|与|同|还是|还|或者?|都|也|就|才|又|再|很|太|最|更|只|的|了|吗|呢|吧|啊|呀|嘛|么|啦|哦|哈|着|过|完|做|干|办|弄|搞|用|算|叫|说|讲|看|想|怕|忌|宜|行|选|挑|放|摆|挂|买|送|带|拿|吃|喝|穿|戴|写|念|画|包|烧|住|睡|第|这|那|之?[前后]|前|后|以|里|外|内|上|下|边|一|两|个|只|条|件|些|点|次|回|天|日|年|月|家|人|我|你|咱|问|求|见|请|时|节|老|小|大|新|旧|信|真|准|咯|噢|诶|哎|嘞|捏|滴|惹|吉|凶|女|男|之|于|何|便|随|□', 'g');
/** 问的是买卖、店家、机器这些，不是规矩 */
/** 「月建能不能搬家」：没说到能不能的那句不算答 */
const CAN = /(?:能|可以).{0,3}(?:结婚|领证|搬家|出门|开业|动土|装修|剪头|签约)/;
/** 说的是谁，不算多出来的字；话里像有难处的不这样放 */
const KID = /宝宝|宝贝|小孩子?|孩子|娃娃?|婴儿|老人|父母|爸爸?|妈妈?|爷爷|奶奶|老公|老婆|女婿|岳父|一百|房子|睡觉|晚上|半夜|年轻/g;
const OFF = /放哪儿?了|丢哪|不见了|找不到|哪儿?去了|公司|哪家|电话|软件|[a-z]{3}|股票|彩票|多少钱一|便宜|贵吗|快递|价格|值不值|培训|工资|报销|外卖/i;
const BAD = /想死|不想活|自杀|难受|绝望|崩溃|救命|疼|痛|流血|出血|发烧|高烧|中毒|昏|晕倒|喘不|撑不住|活着没|对不起|再也/;

/** 今年、明年、后年、2028年：照那一年算，别的照今天往后找下一个 */
const yearOf = (s: string, now: Date): string | null => { const m = /(20\d\d)年?|后年|明年/.exec(s); return m ? `${m[1] ?? now.getFullYear() + (m[0] === '后年' ? 2 : 1)}-01-01` : null; };
const nth = (from: string, n: number, c: string, i: 0 | 1) => nextDays(from, n, (gz) => gz[i] === c)[n - 1];
/** shortcut: 立春、立秋当天正逢戊、又是午后交节的，当天不算（同 dayMore.sheDays）；到 2050 年只有这几回，逐年核在 dianji-mulu.test.ts，过了 2050 再补 */
const she = (d: string) => (/^(?:2024-03|2025-09|2045-03|2046-09)/.test(d) ? addDays(d, 10) : d);
/** 答话里的日子：T节气、L农历月.日、戊春戊秋（社日）、伏1 伏2 伏3 伏尽、梅入梅出、九（三九）、夏九 */
function dayAt(k: string, from: string): string {
  if (TERMS.includes(k)) return nextTerm(from, k);
  const l = /^(\d+)\.(\d+)$/.exec(k); if (l) return nextLunarDay(new Date(`${from}T12:00:00`), Number(l[1]), Number(l[2]));
  const y0 = Number(from.slice(0, 4)), T = (y: number, n: string) => nextTerm(`${y}-01-01`, n);
  const f: Record<string, (y: number) => string> = {
    春社: (y) => she(nth(T(y, '立春'), 5, '戊', 0)), 秋社: (y) => she(nth(T(y, '立秋'), 5, '戊', 0)),
    初伏: (y) => nth(T(y, '夏至'), 3, '庚', 0), 中伏: (y) => nth(T(y, '夏至'), 4, '庚', 0), 末伏: (y) => nth(T(y, '立秋'), 1, '庚', 0), 出伏: (y) => addDays(nth(T(y, '立秋'), 1, '庚', 0), 10),
    入梅: (y) => nth(T(y, '芒种'), 1, '丙', 0), 出梅: (y) => nth(T(y, '小暑'), 1, '未', 1), 三九: (y) => addDays(T(y - 1, '冬至'), 18), 夏三九: (y) => addDays(T(y, '夏至'), 18), 寒食: (y) => addDays(T(y, '清明'), -1),
  };
  return [y0, y0 + 1].map(f[k]).find((d) => d >= from)!;
}
let own: Map<string, string> | undefined;
/** 这一句单有答话的，照那句答；没有给 null */
export const ownSay = (q: string, now: Date): string | null => { own ??= new Map(OWN.trim().split(/\r?\n/).map((l) => l.split(' | ') as [string, string])); const s = own.get(q.replace(/[？?。！!\s]+$/, '')); return s ? fillDay(s, now) : null; };
/** 「{立春}」换成「下一次是2027年2月4日（周四）」；正好今天的说今天就是；「{=立春}」只写日子 */
export function fillDay(say: string, now: Date, s = ''): string {
  const today = iso(now), from = yearOf(s, now);
  return say.replace(/\{(=?)([^}]+)\}/g, (_, eq: string, k: string) => {
    if (k === '除夕') return `${eq ? '' : '下一次是'}${eveSay(now).say}`;
    if (k === '太岁' || k === '三煞') { const z = (lichunYear(iso(now)) + 8) % 12, y = `今年（${SHU[z]}年）`; return k === '太岁' ? `${y}太岁在${['正北', '东北', '东北', '正东', '东南', '东南', '正南', '西南', '西南', '正西', '西北', '西北'][z]}` : `${y}三煞在${'南东北西'[z % 4]}边`; }
    if (k === '腊月小') return eveSay(now).short ? '这个腊月没有三十，廿九就是除夕。' : '';
    const d = dayAt(k, from ?? today);
    return eq ? ymdSay(d) : d === today ? '今天就是' : `${from ? `${from.slice(0, 4)}年的${/^\d/.test(k) ? '那天' : k}是${ymdSay(d).replace(/^\d+年/, '')}` : `下一次是${ymdSay(d)}`}`;
  });
}

const SHU = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
/** 属鼠的找什么属相、属虎的贵人是谁 */
function mate(s: string): Mulu | null {
  const m = new RegExp(`属(?:相是)?([${SHU}])`).exec(s); if (!m || !/配|合|找|贵人|旺/.test(s) || new RegExp(`属?[${SHU}]`).test(s.replace(m[0], '')) || !/什么|啥|哪|谁/.test(s) || /今年|明年|年份|名字|起名|哪天|日子|颜色|数字|佛/.test(s)) return null;
  const i = SHU.indexOf(m[1]), z = ZHI[i], b = (n: number) => `属${SHU[(n + 24) % 12]}`;
  return { say: `属${m[1]}的，老说法合得来的是${b(i + 4)}、${b(i + 8)}、${b(zi(zhiAt(13 - zi(z))))}（前两个是三合，后一个是六合）；相冲的是${b(i + 6)}。属相只看是哪一年生的，合不合，还要看两个人处不处得来。`, go: [GO.合], w: '六合', rest: 0 };
}
/** 现在是什么节气、下一个节气 */
function nowTerm(s: string, now: Date): Mulu | null {
  if (!/^(?:现在|今天|目前|眼下|这会儿?|最近|当前)?(?:是|到|过)?(?:了)?(?:什么|哪个|啥)节气(?:了|啊|呀|呢)?$|下一?个节气/.test(s)) return null;
  const d = iso(now), all = TERMS.map((t) => [nextTerm(d, t), t] as const).sort((a, b) => a[0].localeCompare(b[0])), [nd, nt] = all[0][0] === d ? all[1] : all[0], cur = all[0][0] === d ? all[0][1] : all[all.length - 1][1];
  return { say: `眼下在「${cur}」里，下一个节气是${nt}，${ymdSay(nd)}。一年二十四个，差不多半个月换一个。`, go: [GO.今], w: '节气', rest: 0 };
}
/** 干支、农历的现算 */
function today1(s: string, now: Date): Mulu | null {
  const m = /^(?:请问)?(今天|明天|后天|今日)(?:是)?(?:农历|阴历|旧历)?(?:的)?(?:几月)?(?:初?几|什么日子|几号)$/.exec(s); if (!m || !/农历|阴历|旧历|初几/.test(s)) return null;
  const d = addDays(iso(now), m[1] === '明天' ? 1 : m[1] === '后天' ? 2 : 0), l = lunarMD(d);
  return l && { say: `${m[1]}是农历${lunarSay(...l)}，${dayGz(d)}日，公历${ymdSay(d)}。`, go: [GO.今], w: '农历', rest: 0 };
}

/** s：归一过、去了标点的整句。strict：话里像有难处的，每个字都认得才答 */
export function muluAsk(s: string, now: Date, strict = false): Mulu | null {
  if (s.length < 2 || s.length > 34 || BAD.test(s) || (/梦/.test(s) && !/胎梦|周公|[男女]孩|儿子|去世|过世|走了|爷爷|奶奶/.test(s))) return null;
  if (/会(?:不会)?(?:下雨|下雪|刮风)/.test(s)) return null;
  const kin = strict ? null : kinAsk(s); if (kin) return { ...kin, go: [], rest: 0, sure: true };
  const own = mate(s) ?? (strict ? null : nowTerm(s, now) ?? today1(s, now)); if (own) return own;
  const found: { t: Topic; left: string; rem: string; n: number; two: boolean }[] = [];
  for (const t of load()) {
    if (/梦/.test(s) && !/梦/.test(t.head.replace(/!\S+/g, ''))) continue;
    let top: (typeof found)[number] | undefined;
    for (const { parts, not } of t.ways) {
      if (not?.test(s)) continue;
      let left = s, rem = '', n = 0, ok = true;
      for (const p of parts) { const m = p.exec(left); if (!m || !m[0]) { if (p.may) continue; ok = false; break; } n += m[0].length; left = `${left.slice(0, m.index)}□${left.slice(m.index + m[0].length)}`; rem ||= left; }
      if (ok && (!top || n + (parts.length > 1 ? 1 : 0) > top.n)) top = { t, left, rem, n: n + (parts.length > 1 ? 1 : 0), two: parts.length > 1 };
    }
    if (top) found.push(top);
  }
  // 认得最多的先看；剩下的字，答话里说到的不算多出来的（「落枕是鬼摸头吗」）
  const seen = found.map((x) => { const over = strict ? x.left.replace(STOP, '') : x.left.replace(KID, '').replace(STOP, ''), text = `${x.t.head}${Object.values(x.t.face).join('')}`; return { ...x, over, out: [...over].filter((c) => !text.includes(c)).length }; }).sort((a, b) => b.n - b.out * 2 - b.over.length / 4 - (a.n - a.out * 2 - a.over.length / 4));
  for (const { t, left, rem, n, two, over, out } of seen) {
    if (OFF.test(left) || (strict ? out > 0 || over.length > 2 : out > (n > 5 ? 3 : n > 2 ? 2 : 1) || over.length > (two || n > 3 ? 7 : 6))) continue;
    const bare = left === '□', say = pick1(t, rem, bare, two || out < 2);
    if (say && !(CAN.test(rem) && !/能|不合适|换一天|避开|照常|不宜|不办|不忌/.test(say))) return { say: fillDay(say, now, s), go: t.go, w: t.w, rest: (!out && (two || Object.keys(t.face).join('') === '*')) || (two && over.length < 3 && out < 2) ? Math.min(1, over.length) : over.length, bare };
  }
  return null;
}
/** left：去掉题名的那半句。问的是哪一面，就给哪一面；问得具体又没写到的给空 */
function pick1(t: Topic, left: string, bare: boolean, near: boolean): string | undefined {
  const seen = bare || /怎么回事|咋回事|是(?:干|做)(?:什么|嘛|啥)的?$/.test(left) ? ['是'] : FACES.filter(([, r]) => r.test(left)).map(([k]) => k), sharp = seen.filter((k) => SHARP.includes(k));
  const f = (sharp.length ? sharp : seen.flatMap((k) => ALSO[k] ?? [k])).find((k) => t.face[k]);
  return f ? t.face[f] : bare || seen.length || near ? t.face['*'] : undefined;
}
