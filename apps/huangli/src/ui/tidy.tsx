import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { cutAfter } from '../domain/cutAfter';
import { PAD } from '../domain/products';
import { sayLite, whoSay, type WhoWords } from '../domain/say';

// 中文段落的两处断行讲究（不用 text-wrap: pretty：Safari 会把整段中文排窄，2026-12-13 已去掉）：
// 一、6 字以内的书名、汉字年份整段不拆（不出「《宗｜镜》」「二〇二六｜年」）；二、句尾最后 3 个字连同后面的标点不拆，最后一行不只剩「无」「考。」。
// 「管理订阅」「日课单」「五合」这样六字以内的引号整块不拆（一两个字的也算，不出「「五｜合」」；七字以上的不包，窄格里放不下会出框）；后面跟着「›」的路径箭头留在行尾（2026-12-24）。
// 只加不断行的 span，复制、读屏的文字不变。只处理纯文字；短于 min 字（默认 6；超大字号、320 宽时一行只放得下十来个字，十字上下的短句也会剩一个字）的原样返回。
// 第八轮 U2（x16）：「未时（13–15 点）」这类时辰连括号、「13–15点」钟点段也整块不拆（分享落地页好时辰拆成「未／时」）
// 2026-12-22 版面自动检查：农历日期（「正月｜初一」「八｜月廿六」）、「（周六）」、等级和常用词（「大｜凶」「能｜用」「什｜么」）也不拆
const TOKEN = /练练手艺|定了|剪了吗|\d+–\d+ 点能用|可以考虑|定钟点|不赶|孤辰|扫尘|登录一下|服药|大利月|每个?[月年]|吉日选择|岁支|[日月火水木金土]曜|[东西南北]{1,2}偏[东西南北]|逢月忌|(?:丈夫|妻子|孩子)属[鼠牛虎兔龙蛇马羊猴鸡狗猪]|[子丑寅卯辰巳午未申酉戌亥]日不宜[^，。；、（]{2,5}(?=[，。；]|$)|防?官非口舌|口舌|前一晚|头一条|不知道|丈夫|妻子|(?:这天)?对你家算大?凶|[子丑寅卯辰巳午未申酉戌亥]位|芒神罨耳|护耳|按山分门|(?:哪年)?哪月合适|稳当些|含义|安宁|大波浪|广阔|牛头夜叉|大头金刚|[男女] \d{4}年\d{1,2}月\d{1,2}日|合适|过年安排|（跟新人不算最合）|最急的是|还差 \d+ 样|另挑(?:日子|一天)|去选日子|没有关系|腊八|过世|书上|一边|[休生伤杜景死惊开]门|天医|天仓|复日|纳[财畜]|[换哪]个时辰|不舒服|看病|古人|财运|相助|成道|书里的原话|水清水静|水浑|怎么吃|大安|留连|速喜|赤口|小吉|空亡|[刘孙郝萨]真人|葛孝先|除神|[壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥]{3}三山|取吉避凶|历注|[天地水]官圣诞|移柩|孙辈|[女男]主人|另 \d{1,2} 部|等级最高|元旦|纳音|点一下|挑日子|特别|分别|个别|区别|级别|别的|哪里|最近(?: \d{1,2}日)?|使不上劲|老话|老习俗|省墨|[求图]个心安|习惯|民食|肚腹|平静|砖有没有空响|圣诞|岳元帅|(?:地藏王|观音)菩萨|消罪一劫|罨耳|稳当些|上一次|拿回来|找回来|[冲逢合是和]?月建|文昌[日位时星]|的一天|含义|[东西南北中]岳大帝|哪类事|空响|一格一格|坐山立向|禄马贵人|大门朝[东西南北]|初[一二三四五六七八九十]\d{1,2}月\d{1,2}日(?:（周[一二三四五六日]）)?|[今明后这]天|[今明]晚|晚上(?: \d{1,2} 点)?|连上网|稍后再试|见面|办事|花钱|平常(?:事照常)?|这台设备上?|做完手术的?|登录|服务器|清掉|日课单|动土|看清了|没提|下葬|当天|当值|那句|好坏|贵人|入宅|钉钉子|旺相|结婚|专门|还能办|「[^「」]{1,6}」›|「[^「」]{1,6}」|出远门|照习俗|照用|可以办|一个人|[还還][有剩][ \u00a0]?\d{1,5}[ \u00a0]?天|\d{1,2}月\d{1,2}日 \d{1,2} 点|属[鼠牛虎兔龙蛇马羊猴鸡狗猪]|《[^《》]{1,9}》|〔[^〔〕]{1,6}〕|(?<ab>[合好能宜利冲犯上])不\k<ab>|(?:农历|農曆)?闰?(?:十[一二]|[正二三四五六七八九十冬腊臘])月(?:初[一二三四五六七八九十]|[十廿][一二三四五六七八九]|[二三]十)?|[一二三四五六七八九十]{1,2}[个個]月|[一二三四五六七八九十两兩几幾半整每]{0,3}[个個][多半]?[时時]辰|[一二三四五六七八九十]{1,3}周年|自动续费|精神点|重试|\d{1,2}:\d\d|上吉|次吉|大吉|凌晨|清晨|清早|早上|上午|中午|下午|傍晚|夜里|大凶|小凶|宜忌|除夕|听听就好|看看就好|[这上下]个月|朝[东西南北]|日本|忌讳|忌諱|百忌|吉星|凶星|吉神|凶神|[能可]用|最好|什么|什麼|选填|選填|保存|搬家|入宅|开业|開業|安葬|孩子|惊蛰|驚蟄|[几幾][个個]月|好日子|(?:\d{1,2} ?)?[个個][时時]辰|笔画|筆畫|读音|讀音|用字|[〇一二三四五六七八九]{4}年|[子丑寅卯辰巳午未申酉戌亥]时（[^（）]{1,10}）|(?:挑? ?(?:清晨|早上|上午|中午|下午|傍晚|晚上) |挑 ?)?\d{1,2}–\d{1,2}(?: ?点(?:最好)?|(?=、\d))|(?<yy>\p{Script=Han})一\k<yy>|[这上下]?[周週][一二三四五六日末]|(?:\d{4}年)?\d{1,2}月\d{1,2}日(?:（[周週][一二三四五六日]）| [周週][一二三四五六日]|\d{1,2}[点點])?|（[周週][一二三四五六日]）|\d{1,4}(?:[ \u00a0]?年(?:\d{1,2}月)?|[ \u00a0]?[项項]|[个個]月|[月日点點天部岁歲])|[农農][历曆]|[还還]有|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥][日年月时時山]?|[子丑寅卯辰巳午未申酉戌亥]日|归忌|出行|一般|气?往亡|调休上班|[子丑寅卯辰巳午未申酉戌亥](?:、[子丑寅卯辰巳午未申酉戌亥]){1,3}时|[正东西南北]{1,2}方|[正东西南北][东西南北]|拜天公|出处|[初廿][一二三四五六七八九十]|十[一二三四五六七八九]|[二三]十(?![一二三四五六七八九年])|\d{1,3} ?岁者|[一二三四五六七八九十]{1,2}部古书|过大礼|宜办|[我你]家|日期|\d{1,2} 点多?|\d+\.\d\d 美元|\d{1,4} (?:[个個]月|部古[书書]|[天部])|\p{Script=Han}{2,8}出版社|时辰|日子|[年月日]表|[子丑寅卯辰巳午未申酉戌亥]时(?![辰候间刻])|披麻日|首[饰飾]|安床|[纳納][采採]|爸爸[妈媽]{2}|[爷爺]{2}奶奶|照此印|重印|可考[虑慮]|生活小事|杨公忌|三娘煞|赤狗日|鬼月|四离|四绝|[岁月]破|[黄黑]道日?|[\u{1f1e6}-\u{1f1ff}]{2}|[\s\S](?:[\ufe0f\u20e3\u{1f3fb}-\u{1f3ff}]|\u200d[\s\S])*/gu; // 日期连着「（周六）」一起挪行、「南方」「拜天公」不拆（2026-12-24 过年安排、提醒） // 俗忌、神煞的名字不拆（选日子页顶「披麻｜日」，D-0047 第 100 条） // 单个时辰名「亥时」也不拆（超大字今日页折成「亥｜时」，2026-12-24） // 合主线：第九轮 iOS 终版「时辰」「日子」「几点多」「某出版社」也不拆; // 复审 g3-1、g3-43：农历日「十八」「廿七」、「81 岁者」「八部古书」「过大礼」「宜办」「我家」「你家」「日期」整块不拆 // 设计复审 g1：方位「正北」「西南」、时辰串「申、酉时」整块不拆 // 走查 2026-12-20：公历日期（「8月19｜日」）、两字干支（「丁｜亥」）、「出｜处」也整块不拆；干支后面紧跟年月日时山的不当一块（「丙午年」照旧按字收） // 汉字年份「二〇二六年」也整块不拆（2026-12-16） // 拼起来的表情（一家人、国旗、换肤色的）整个算一个字，不拆成几张脸（f33 8.06）
// 2026-12-23：断行点不用 <wbr>。iPhone 的 WebKit 把 <wbr>、不断行的块、短字排在一起时，折行处的几个字会在行尾、行首各画一遍（「理发改天，／，周一可以」「没提；另／提；另」）；
// 换成 ::before 里的零宽空格就不会，行首落标点也少了（1076 段 × 230–420 宽：重画 25 → 0，行首标点 65 → 4）。不进复制、读屏
export const Zw = () => <span className="zw" />;
const PUNCT = /^[。，、；：！？…—）」』》〉】〕)›\s]$/u;
const OPEN = /^[（「『《〈【〔(]$/u;
const STOP = /^[。，、；：！？]$/;

// 2026-12-21 标点挤压：两个全角标点挨着（「）、」「。」」「，「」），iOS 的 WebKit 不认 chws／halt／text-spacing-trim（模拟器 Safari 27 实测），
// 就给其中一个加负边距收半个字：前一个是字形偏左的（收尾括号、句读）收它的右半，否则后一个是字形偏右的开括号收它的左半。只加 span，复制的文字不变。
const SQ_CLOSE = '）」』》〉】〕，。、；：';
export const SQ_OPEN = '（「『《〈【〔';
const MID = /[，。、；：]/; // 繁体字体（苹方、宋体-繁）把句读画在格子正中，收半个字会和后面的「」」叠上：另记 pq-m，繁体只收四分之一（redesign.css）
/** 文字里哪些位置要收：位置 → r（收右半）／l（收左半）。 */
// 各家浏览器同一套（redesign.css 关掉了 Chrome 自己的挤压）：收尾标点后面跟开括号，收后面那个开括号的左半（l）；其余收前一个的右半（r）
// 2026-12-24 行首的开括号：「（」「「」字形在右半格，折到行首时左边空半格，看着像缩进。
// 就把正文里的开括号一律收左半（h，样式同 l），再在它前面补回半格（.zh，带断点）：在行中间两个抵消、和原来一样；折行时补的半格留在上一行行尾，括号顶到左边线。
// 整句头一个字就是开括号的记 0：是不是一行的开头看它在页面里的位置，样式里只认「块里头一个」的。
type Sq = 'r' | 'l' | 'h' | '0';
/** mid：这段接在同一句别的字后面（数组里不是头一段的）——打头的开括号不是段首，照句中的办（补半格再收），不记成「段首」：记成段首的话样式认不出前面还有字，会把它拉去压住前一个字（选日子安葬「本月办「安葬」」）。
 *  知道前面是哪个字就给那个字：是标点的直接收，不补（「。**「甲」**」）。next：后面隔着加粗、链接的那个字，也是收尾标点时收这段末一个的右半（「**（乙）**。」）。 */
export const nearSq = (c: unknown): boolean => typeof c === 'string' && c !== '' && (SQ_CLOSE + SQ_OPEN).includes(c);
export function sqMarks(text: string, mid: boolean | string = false, next = ''): Map<number, Sq> | null {
  let m: Map<number, Sq> | null = null;
  if (!text) return m;
  for (let i = 0; i + 1 < text.length; i++) {
    const a = text[i], b = text[i + 1];
    if (SQ_OPEN.includes(b) && !SQ_OPEN.includes(a)) { // 开括号前面是收尾标点：收它自己的左半；前面是字：补半格再收
      if (SQ_CLOSE.includes(a)) (m ??= new Map()).set(i + 1, 'l');
      else if (!/\s/.test(a) && !(b === '（' && i > 1 && /[ \u00a0]/.test(text[i - 1]) && /\d/.test(text[i - 2]) && /^（[^）]{1,8}）/.test(text.slice(i + 1)) /* 「3 天（周六）」数字、量词连着短括号是一块，不拆开包（长的会折到行首，照补）；「1 部《诹吉便览》」书名另是一块，照补 */)) (m ??= new Map()).set(i + 1, 'h');
      continue;
    }
    if (!(SQ_CLOSE.includes(a) || SQ_OPEN.includes(a)) || !(SQ_CLOSE.includes(b) || SQ_OPEN.includes(b))) continue;
    if (SQ_CLOSE.includes(a)) (m ??= new Map()).set(i, 'r');
    else if (SQ_OPEN.includes(b)) (m ??= new Map()).set(i + 1, 'l');
  }
  const end = text.length - 1;
  if (next && SQ_CLOSE.includes(next) && SQ_CLOSE.includes(text[end])) (m ??= new Map()).set(end, 'r');
  if (SQ_OPEN.includes(text[0]) && (end > 0 || nearSq(mid))) (m ??= new Map()).set(0, !mid ? '0' : nearSq(mid) ? 'l' : 'h');
  return m;
}
/** 从 text 的第 at 个字起的一段 s，按 marks 把要收的标点包起来。 */
/** 不断行的块以开括号打头时，补的那半格要放在块外面（放里面会跟着括号一起折到下一行）。 */
export const sqPad = (m: Map<number, Sq> | null, at: number): ReactNode => (m?.get(at) === 'h' ? <span key={'h' + at} className="zw zh" /> : null);
const isSpan = (n: ReactNode, cls: string): n is ReactElement<{ className?: string; children?: ReactNode }> => isValidElement<{ className?: string }>(n) && n.type === 'span' && n.props.className === cls;
/** 补的半格前面紧挨着另一个不拆的块时，收进那一块的尾巴。单放的话，前一块差不多占满一行时半格会掉到下一行行首，括号就顶不到左边线
 *（2026-12-24：320 宽超大字「今天还能用：巳时、未时｜（9–11…」、推算结果页不拆的块是 inline-block 时）。收进去以后半格跟着前一块，断点仍在它后面。 */
/** 半格收进 prev 末尾那个不拆的块；prev 是排好的一句（.tw）时找它的末一块。末尾没有不拆的块给 null。 */
const stick = (prev: ReactNode, pad: ReactNode): ReactElement | null => {
  if (isSpan(prev, 'alm-nw')) return cloneElement(prev, undefined, prev.props.children, pad);
  if (!isSpan(prev, 'tw') && !(isValidElement<{ children?: ReactNode }>(prev) && prev.type === Fragment)) return null;
  const xs = Children.toArray(prev.props.children), z = stick(xs.pop(), pad);
  return z && cloneElement(prev, undefined, xs, z);
};
/** 一块打头的那半格，和去掉它以后剩下的（「29日｜（落在…」：后一块是散字，半格包在里头）。 */
const headPad = (n: ReactNode): [ReactNode, ReactNode] => {
  if (isSpan(n, 'zw zh')) return [n, null];
  if (!isValidElement<{ children?: ReactNode }>(n) || n.type !== Fragment) return [null, n];
  const xs = Children.toArray(n.props.children), [pad, rest] = headPad(xs[0]);
  return pad ? [pad, cloneElement(n, undefined, rest, ...xs.slice(1))] : [null, n];
};
export function tuck(nodes: ReactNode[]): ReactNode[] {
  const out: ReactNode[] = [];
  for (const n of nodes) {
    if (n === '' || n == null) continue;
    const [pad, rest] = headPad(n), z = pad && stick(out[out.length - 1], pad);
    if (z) { out[out.length - 1] = z; if (rest) out.push(rest); } else out.push(n);
  }
  return out;
}
/** 不拆的词后面紧跟的标点收进词里：推算结果里这些词是行内块，单放的「、」会掉到下一行行首（「出远门、订婚｜、安床能办」）。 */
const hug = (xs: ReactNode[]) => xs.reduce<ReactNode[]>((a, x) => { const p = a.at(-1), m = typeof x === 'string' && isSpan(p, 'alm-nw') ? /^[，、。；：！？）」』》〕]+/.exec(x)?.[0] : ''; if (m) { a[a.length - 1] = cloneElement(p as ReactElement<{ children?: ReactNode }>, undefined, (p as ReactElement<{ children?: ReactNode }>).props.children, m); x = (x as string).slice(m.length); } if (x !== '') a.push(x); return a; }, []);
/** tidyWords 正在排：普通文字里分词器认得的词各自不拆。 */
let byWord = false;
export function sqPiece(s: string, at: number, m: Map<number, Sq> | null, nw = false): ReactNode { // nw：已在不断行的块里，不再插断点、不再包数字；17 字以内的短标签（「第 1 版」「共 0 部」）一行放得下，也不包
  if (!m && !(byWord && !nw) && (nw ? s.length < 11 || !NUM.test(s) : !BRK.test(s) && !NUM.test(s))) return s; // 不断行的长块（「申时（15–17 点，下午）」）里数字和「点」再包一层：大字号放开整块时也不拆
  const out: ReactNode[] = [];
  let last = 0;
  const text = (t: string, k: number) => { if (t) out.push(...(byWord && !nw ? hug(wordsNw(t, at + k)) : (nw ? s.length < 11 : s.length < 17) ? [t] : numNw(t, k))); };
  for (let k = 0; k < s.length; k++) {
    let side = m?.get(at + k);
    if (side === 'h' && nw && k > 0) side = undefined; // 括号和前面的字在同一个不断行的块里：到不了行首，不用动
    const brk = !nw && BRK_AT.test(s[k]) && k + 1 < s.length && !NO_BRK_BEFORE.test(s[k + 1]);
    if (!side && !brk) continue;
    text(s.slice(last, side ? k : k + 1), last);
    if (side === 'h' && !nw) out.push(<span key={'h' + k} className="zw zh" />);
    if (side) out.push(<span key={k} className={side === 'h' ? 'pq-l' : side === '0' ? 'pq-l pq-0' : side === 'r' && MID.test(s[k]) ? 'pq-r pq-m' : `pq-${side}`}>{s[k]}</span>);
    if (brk) out.push(<Zw key={'w' + k} />);
    last = k + 1;
  }
  text(s.slice(last), last);
  return out.length === 1 && typeof out[0] === 'string' ? out[0] : <>{byWord && !nw ? tuck(out) /* 前面是不拆的词：半格跟着它，不掉到下一行行首 */ : out}</>;
}
// 审图 2026-12-21：WebKit 在 word-break: keep-all 下不在中文标点后折行，整句没有断点，overflow-wrap: anywhere 就在任意处硬拆，
// 出「河冲着来｜，也不宜」这种行首标点、「月｜表」这种拆词。标点后面插 <wbr> 给它一个断点（Chrome 本来就在这里断，结果和 Chrome 一样）；不断行的块里 <wbr> 不起作用，复制、读屏的文字不变。
const BRK_AT = /[，、。；：！？）」』》〕]/u;
const BRK = /[，、。；：！？）」』》〕](?![，、。；：！？）」』》〕…—\s])./u;
const NO_BRK_BEFORE = /[，、。；：！？）」』》〕…—\s\u2060]/u; // 第三十批 7-8：后面跟着不断行连接符的（竖排单 nobr 粘住的「四柱：丙午年」「（壬午、甲午正冲）」）不补断点
// 同一次：数字和后面隔一个空格的量词不拆（「4｜项平常」「13–15｜点」「1｜个吉时」）
const NUM = /\d(?:[\d.:]*)(?:–\d[\d.:]*)? \p{Script=Han}/u;
const NUM_G = /\d(?:[\d.:]*)(?:–\d[\d.:]*)? \p{Script=Han}[，、。；：！？）」』》]*/gu; // 后面紧跟的标点一起带上，不落到下一行行首
function numNw(t: string, at: number): ReactNode[] {
  if (!NUM.test(t)) return [t];
  const out: ReactNode[] = [];
  let last = 0;
  for (const mm of t.matchAll(NUM_G)) {
    let i = mm.index!;
    while (i > 0 && /[\d.:–]/.test(t[i - 1])) i--; // 前面还连着的数字也算进来
    if (i > last) out.push(t.slice(last, i));
    out.push(<span key={'n' + (at + i)} className="alm-nw">{t.slice(i, mm.index! + mm[0].length)}</span>);
    last = mm.index! + mm[0].length;
  }
  if (last < t.length) out.push(t.slice(last));
  return out;
}
/** 句尾带「›」的按钮：箭头和最后三个字不拆开，不单独掉到下一行（N14-新6）。弹性盒里箭头自占一格的（.fm-daily、.keep-line、.go-rows）别用它：一句话会被拆成几格。 */
/** 末尾三个字；正好切在数字中间的（「还有 10 天」），整个数字一起带上（N15f-1）。 */
const goTail = (s: string) => { let n = 3; while (/\d/.test(s.at(-n) ?? '') && /[\d–]/.test(s.at(-n - 1) ?? '')) n++; const cut = s.length - n, hit = [...s.matchAll(TOKEN)].find((m) => m.index < cut && cut < m.index + m[0].length && s.length - m.index <= 10); /* 切在「还有 43 天」「日子」中间的，整个词都跟着箭头走 */ return hit ? hit.index - s.length : -n; };
/** 以「）」收尾的：右半格空的也收掉，下划线、右边线到这个字为止。 */
const endMark = (s: string, m: Map<number, Sq> | null) => (/[）」』》〉】]$/.test(s) ? (m ?? new Map<number, Sq>()).set(s.length - 1, 'r') : m);
/** 点完那句回话：没办成的标成出错（红字、读屏先念），办成的照常。 */
export const toldAs = (s: string) => (/^没能|没存上|存不下|认不出来|没允许/.test(s) ? 'alert' : 'status');
export const withGo = (s0: string): ReactNode => { const s = s0.replace(/\s*›$/, '') /* 自带箭头的不印两个 */, k = goTail(s), sm = endMark(s.slice(k), sqMarks(s.slice(k), s.length > -k)); return <>{tidy(s.slice(0, k).replace(/ $/, '\u00a0'), hasWord(s.slice(0, k)) ? 2 : 6) /* 「还有 3 天」的空格落在两块中间会被收掉（31d-6） */}{sqPad(sm, 0) /* 「（周三） ›」整块不拆的，补的半格放块外面，同 Nw */}<span className="alm-nw">{sqPiece(s.slice(k), 0, sm, true)}<span className="go" aria-hidden="true"> ›</span></span></>; };
/** 只收标点、不管断行（短于 min 的字、不过 tidy 断行的地方用）。 */
/** 不拆的块不以空格打头：块开头的空格留在块外面。推算结果里 `.alm-nw` 是行内块，块首的空格会被吃掉（「还有 12 天」成了「还有12 天」；第三十批第 3 组报）。 */
const lead0 = (s: string) => s.length - s.trimStart().length;
export const squeeze = (s: string, mid: boolean | string = false, next = ''): ReactNode => sqPiece(s, 0, sqMarks(s, mid, next));
/** 靠右排的短字（「2月5日（周五）」）：结尾的「）」右半格是空的，收掉，和正文的右边线齐。别的字照 tidy。 */
export const endR = (s: string): ReactNode => { return /[）」』》〉】]$/.test(s) ? <span className="alm-nw">{sqPiece(s, 0, endMark(s, sqMarks(s)), true)}</span> : tidy(s); };
/** 句子中间一块不拆的引号、括号（「搬家入宅」）：补的半格放在块外面，折到行首时括号顶到左边线，在行中间不压前一个字。 */
export const Nw = ({ children }: { children: string }) => { const sm = sqMarks(children, true); return <>{sqPad(sm, 0)}<span className="alm-nw">{piece(children, 0, sm)}</span></>; };
/**
 * 带括号的一长块（「入宅（搬家入宅）」「戌时（19–21 点，晚上）、」）：平常和 Nw 一样整块不拆；
 * 哪一页要在窄屏大字时放开它（样式里给 .alm-nw-fit 写 inline-block、white-space: normal，如 pro.css），也只在括号前、逗号后折，不从词中间断（原来「晚上）」折成「晚／上」）。
 */
export const NwFit = ({ children }: { children: string }) => {
  const ps = cutAfter(children, '，').flatMap((x) => x.split(/(?=（)/)).filter(Boolean);
  if (ps.length < 2) return <Nw>{children}</Nw>;
  const sm = sqMarks(ps[0], true);
  return <>{sqPad(sm, 0)}<span className="alm-nw alm-nw-fit">{tuck(ps.flatMap((x, k) => { const m = k ? sqMarks(x, true) : sm; return [k ? sqPad(m, 0) /* 半格跟着前一段走（tuck）：折下来括号才顶格 */ : null, k ? <Zw key={`w${k}`} /> : null, <span key={k} className="alm-nw">{k ? piece(x, 0, m) : sqPiece(x, 0, m, true)}</span>]; }))}</span></>;
};

/** 一串短语（「廷：朝廷，正直；宁：安宁、宁静」）：只在标点后折，每个短语自己不拆；「廷：」跟着后面的词走，不单吊在行尾。 */
export const Bits = ({ children }: { children: string }) => <>{tuck(cutAfter(children, '；，、').map((x, k) => <Fragment key={k}>{k ? <Zw /> : null}<span className="alm-nw">{squeeze(x)}</span></Fragment>))}</>;

/** 一长块（「戌时（19–21 点，晚上）」、单子格里的短语）只在逗号后、开括号前折行，各段自己不拆；十个字以上的段照常折。标点按整句算。 */
export const cutNw = (t: string, at = 0, sm = sqMarks(t)): ReactNode[] => tuck(cutAfter(t, '，').flatMap((x) => x.split(/(?=（)/)).flatMap((x, k) => {
  const a = at, nw = x.length <= 10; at += x.length;
  return [nw ? sqPad(sm, a) : null, k && x[0] !== '（' ? <Zw key={`w${a}`} /> : null, <span key={`c${a}`} className={nw ? 'alm-nw' : undefined}>{sqPiece(x, a, sm, nw)}</span>];
}));

/** 句子里一个不拆的词：十个字以上的，准许在逗号、顿号后面断开（报告 34：整块不许拆，前一行右边空一大截），别处照旧不拆。 */
const wordNw = (w: string, at: number, sm: Map<number, Sq> | null, key: string): ReactNode[] => {
  const xs = w.length < 10 || OPEN.test(w[0]) || /（[^）]*[，、]/.test(w) /* 「巳时（9–11 点，上午）」 */ ? [w] : cutAfter(w, '，、');
  return xs.flatMap((x, k) => { const a = at; at += x.length; return [k ? <Zw key={`${key}w${k}`} /> : null, sqPad(sm, a), <span key={key + k} className="alm-nw">{piece(x, a, sm)}</span>]; });
};

/** 不拆的块里头：十二字以上的长块（「申时（15–17 点，下午）」）里面再分段。整块不许折的地方照旧不折；放开了的（推算结果窄屏超大字）只在逗号后、括号前折，不出「下｜午）」。 */
const piece = (t: string, at: number, sm: Map<number, Sq> | null): ReactNode => (t.length > 11 && !OPEN.test(t[0]) ? cutNw(t, at, sm) : sqPiece(t, at, sm, true));

/** 整页的缩写（选日子页顶已讲清「年克山家」时，详情里只说短称呼）：PickView 渲染时设、卸载时清。shortcut: 模块级状态，同时开两个选日子页会串，现在没有这种页面。 */
let pageCut: ((t: string) => string) | null = null;
/** 整页的「今年」正换成别的年份：按行写的要自己写明哪一年（common.dayYear），不然跟着整页写错。 */
export let pageFar = false;
export const setPageCut = (f: ((t: string) => string) | null, far = false) => { pageCut = f; pageFar = far; };
/** 这一页两位的叫法（第九轮 K1：婚嫁按「我家」名字，没填或替别人看叫新郎、新娘；别的事按「我家」称呼）：在 sayLite 之后换，say 写死的「和新娘的出生年」也换得到。同 pageCut，PickView 设、卸载时清。 */
let pageWho: WhoWords | undefined;
// 日期和会员状态先后到达时，固定短句会重复走整套文案规则。
// 先按本页语境处理，再按处理后的文字复用结果。只在当前页面内存中保留少量短句；叫法一换就清（结果里已换过叫法）。
const shortLines = new Map<string, string>();
export const setPageWho = (w: WhoWords | undefined) => {
  // 日期、会员状态更新时可能重建相同称谓的对象。只有语境真的变了才丢弃短句。
  if (pageWho?.男 === w?.男 && pageWho?.女 === w?.女 && pageWho?.named === w?.named) return;
  pageWho = w && { ...w };
  shortLines.clear();
};
/** tidyBook 正在排：书里的字，一个不改。 */
let asIs = false;
/** 在电脑上看的：「加到日历」写「加到日历」，「手机上的时间」写「这台电脑的时间」（34h-5）。 */
const DESK = typeof matchMedia === 'function' && innerWidth > 700 && matchMedia('(hover: hover) and (pointer: fine)')?.matches;
/** 拿着 iPad 的：说到手里这一台，不写「手机」（盲审五 w30f-5）。要另拿手机量方位的那几句不动。 */
const padSay = (t: string) => t.replace(/手机日历/g, '日历').replace(/手机上的(?=时间|钟点)/g, '这台 iPad 的').replace(/换(了)?手机(?!号)/g, '换$1设备').replace(/这台手机/g, '这台设备').replace(/手机(?=没允许)/g, 'iPad ').replace(/到手机「设置」/g, '到「设置」');
function say1(t0: string) {
  if (asIs) return t0;
  const t = PAD ? (t0.includes('手机') ? padSay(t0) : t0) : DESK && t0.includes('手机') ? t0.replace(/手机日历/g, '日历').replace(/手机上的(?=时间|钟点)/g, '这台电脑的') : t0;
  const line = pageCut ? pageCut(t) : t;
  if (line.length > 64) return whoSay(sayLite(line), pageWho);
  const hit = shortLines.get(line);
  if (hit !== undefined) return hit;
  const result = whoSay(sayLite(line), pageWho);
  if (shortLines.size >= 4096) shortLines.clear();
  shortLines.set(line, result);
  return result;
}
/** 不经 tidy 直接放进页面的整句（最吉卡）也过同一道：sayLite＋这一页的缩写和叫法。 */
export const sayPage = say1;

/** 一块里头一个（end：末一个）看得见的字；换行算「\n」，没有字、只给读屏的给 undefined。 */
const edge = (x: ReactNode, end = false): string | undefined => {
  if (typeof x === 'string' || typeof x === 'number') return String(x).at(end ? -1 : 0);
  if (Array.isArray(x)) { for (const y of end ? [...x].reverse() : x) { const c = edge(y, end); if (c) return c; } return undefined; }
  return !isValidElement<{ children?: ReactNode; className?: string }>(x) || x.props.className === 'sr' ? undefined : x.type === 'br' ? '\n' : edge(x.props.children, end);
};
/** 里头有不拆的词（「五月」「搬家」）。 */
const hasWord = (x: string) => !!x.match(TOKEN)?.some((t) => t.length > 1);
/** 书里的字（典籍正文、标题、摘要）：只管断行和标点，不过全站的说话口径。2026-12-24：口径里收「只作参考」、去掉没资料的「□」那几条，会把原书认不出的字连同前后几个字一起去掉（「火合□卦、金□卦、水复」只剩「水复」）。 */
export const tidyBook = (text: ReactNode, mid: boolean | string = false, next = ''): ReactNode => { const one = Array.isArray(text) && text.length === 1 ? text[0] : text; if (typeof one === 'string' && /^\S{1,9}(?:　\S{1,9})+$/.test(one)) return one.split(/(?=　)/).map((x, k) => <Fragment key={k}>{k ? '　' : ''}<span className="alm-nw">{x.trim()}</span></Fragment>); /* 目录里空一格隔开的几个词（「殺鬭　毆詈」）：各自不拆 */ const was = asIs; asIs = true; try { return tidy(text, 6, mid, next); } finally { asIs = was; } };
export function tidy(text: ReactNode, min = 6, mid: boolean | string = false, next = ''): ReactNode {
  if (Array.isArray(text)) { // 文字夹着链接、加粗等：只处理最后一段连着的文字（2026-12-16）
    const xs = text.filter((x) => x !== null && x !== undefined && typeof x !== 'boolean').map((x) => (typeof x === 'string' ? say1(x) : x))
      // 挨着的文字先并成一段再处理：分开包的话，放在 flex 里会成两块（「办「婚嫁　」挑哪个时辰」）
      .reduce<ReactNode[]>((a, x) => { const p = a.at(-1), str = (v: ReactNode) => typeof v === 'string' || typeof v === 'number'; if (a.length && str(p) && str(x)) a[a.length - 1] = `${p}${x}`; else a.push(x); return a; }, [])
      // 链接、按钮的字以「）」收尾，后面紧跟逗号、句号（「1月1日（周五，次吉）」，那天…）：右半格收掉，和写在一句里一样
      .map((x, k, a) => (isValidElement<{ children?: ReactNode }>(x) && (x.type === 'a' || x.type === 'button') && typeof x.props.children === 'string' && /[）」』》]$/.test(x.props.children) && /^[，。、；：]/.test(edge(a[k + 1]) ?? '') ? cloneElement(x, undefined, <>{x.props.children.slice(0, -3)}<span className="alm-nw">{x.props.children.slice(-3, -1)}<span className="pq-r">{x.props.children.slice(-1)}</span></span></>) : x));
    let i = xs.length;
    while (i > 0 && (typeof xs[i - 1] === 'string' || typeof xs[i - 1] === 'number')) i--;
    const tail = xs.slice(i).join('');
    if (i === 0) return tidy(tail, min, mid, next);
    // 每一段文字都告诉它前后挨着哪个字：标点隔着加粗、链接挨在一起的也收。短的里头有不拆的词（「五月、七月」），照样当一段排
    const piece = (x: string, k: number) => { const p = k > 0 ? edge(xs[k - 1], true) ?? true : mid, n = edge(xs[k + 1]) ?? ''; return x.length < min && !hasWord(x) ? squeeze(x, p, n) : tidyStr(x, true, p, n); };
    const last = edge(xs[i - 1], true) ?? true; // 最后一段文字前面的那个字
    // 链接后面只剩一两个字（「…修造起房</a>里挑。」）：前面那一块不长（10 字以内）的，连同它一起不拆；长的不包，免得整句不折行撑出屏幕
    const real = (t: string) => t.replace(/[\p{P}\s›]/gu, '').length;
    if (tail && tail[0] !== '　' /* 「升天立桥上见牌额　大吉」：空一格隔开的，在空格处可以折 */ && real(tail) < 3 && textLen(xs[i - 1]) <= 10) {
      // 前一块也短（检索里标亮的「嫁娶」）：再从更前面的文字借一两个字，凑够 3 个字
      const head = xs.slice(0, i - 1);
      const before = head.at(-1);
      let lead = '';
      if (typeof before === 'string') {
        let k = before.length, n = real(tail) + textLen(xs[i - 1]);
        while (k > 0 && n < 3) n += real(before[--k]);
        lead = before.slice(k); head[head.length - 1] = before.slice(0, k);
      }
      return <>{head.map((x, k) => <Fragment key={k}>{typeof x === 'string' ? piece(x, k) : x}</Fragment>)}{lead.slice(0, lead0(lead))}<span className="alm-nw">{squeeze(lead.slice(lead0(lead)), true, edge(xs[i - 1]))}{xs[i - 1]}{squeeze(tail, last, next)}</span></>;
    }
    const end = tidy(tail, 1, last, next); // 整段只有三个字时 tidy 原样返回：照样包起来（「…</a>按事看。」）
    return <>{xs.slice(0, i).map((x, k) => <Fragment key={k}>{typeof x === 'string' ? piece(x, k) : x}</Fragment>)}{typeof end === 'string' && end ? <>{end.slice(0, lead0(end))}<span className="alm-nw">{squeeze(end.slice(lead0(end)), last, next)}</span></> : end}</>;
  }
  if (typeof text === 'string' && text.length < min && !(asIs && hasWord(text)) /* 书里的窄表格：「五月、七月」五个字也会折 */) return squeeze(text, mid, next);
  if (isValidElement<{ children?: ReactNode }>(text) && text.type === Fragment) return tidy(Children.toArray(text.props.children), min, mid, next); // <>文字{变量}链接</> 同数组
  if (typeof text !== 'string') return text; // 不是纯文字的原样返回
  return tidyStr(say1(text), true, mid, next);
}
/** 一段里文字、数字、按钮混排、写成 JSX 子节点的：同 tidy 数组，管最后一段连着的文字。 */
export const Tidy = ({ children }: { children: ReactNode }) => <>{tidy(Children.toArray(children))}</>;
/** 用户自己写的字（意见、备注、馆号、署名、称呼；第八轮 K4）：只管断行，不过 sayLite 改字。 */
export const tidyUser = (text: string | undefined, min = 6): ReactNode => (!text ? text : text.length < min ? squeeze(text) : tidyStr(text, false));
/** 同上，词也不从中间折（今日页「冲不冲」那句：不出「不｜是正冲」）。 */
export const tidyUserWords = (text: string): ReactNode => { byWord = true; try { return tidyUser(text); } finally { byWord = false; } };
/** 加粗的词后面接的短尾巴（「平」＋「，可考虑。」）：七个字以内整块不拆，长的同 tidyUserWords（超大字不出「可考｜虑」）。 */
export const tailUser = (text: string): ReactNode => (text.length < 8 ? <span className="alm-nw">{squeeze(text)}</span> : tidyUserWords(text));
function tidyStr(text: string, cacheable = true, mid: boolean | string = false, next = ''): ReactNode { // 2026-12-17：「只提醒、等级不变」这类内部话，页面上一律不出
  const toks: string[] = text.match(TOKEN) ?? [];
  // 从句尾往前收，收够 3 个字（书名算一整块）
  let i = toks.length, n = 0;
  const on = asIs && /^[\p{Script=Han}\d「『《（]/u.test(next); // 书里一句话切成几段的，后面还接着字：不是句尾，不收，免得行中间剩半截空（x36m）
  while (!on && i > 0 && n < 3) { const t = toks[--i]; if (t.length > 6 && n > 0) { i++; break; } /* 审图 2026-12-21：句尾已有字时不再把长块（「巳时（9–11 点，上午）」）也拉进不断行的尾巴，超大字号下整块比卡片还宽 */ if (!PUNCT.test(t) && !OPEN.test(t)) n += Math.min(t.replace(/[\s「」〔〕?›]/g, '').length, 3); /* 两个字的词（安葬、日子）按两个字算，再往前带，末行不只剩它（2026-12-24） */ } // 开引号、开括号不算字（「算「平」。」只有两个字）
  for (;;) {
    while (i > 0 && /^(?:[0-9A-Za-z]|\d{1,4}年)$/.test(toks[i - 1])) i--; // 第二十轮 M6：数字、英文词整个带上（不出「（1｜739）」「2027｜年朝南」）
    // 第八轮 P6（x17 w9 z13 w5）：前面隔一个空格的数字、英文词、两个字以内的词也带上（「5 项平常。」「总格 16（吉）」「HO YUEN KA」整块不拆，空格不落在行尾被吞）
    if (i < 2 || toks[i - 1] !== ' ') break;
    if (/^[0-9A-Za-z]$/.test(toks[i - 2])) { i--; continue; }
    // 回归 rg2 N8：空格前没有可带的字（「腊月十六 · 壬寅日」），空格留在外面——放进不断行的块里会被当成块首空白吃掉，成了「·壬寅日」
    let j = i - 1;
    for (let k = 0; k < 2 && j > 0 && /^\p{Script=Han}$/u.test(toks[j - 1]); k++) j--;
    if (j < i - 1 && !(toks[j - 1] === ' ' && /\d/.test(toks[j - 2] ?? ''))) i = j; // 「12 层 1203 室」：「层」是前面数字的，不拉过来
    break;
  }
  i = wordStart(toks, i, cacheable); // 2026-12-17：句尾那一块从整词开头算起，不把「适合」拆成「适｜合开工」
  // 上一个标点后面只剩一两个散字的（「汗｜出于肾。」「甲先生、乙｜女士（虚构）」）一起带上，不吊在上一行行尾；连它超过七个字的不带，窄格放不下
  { let j = i; while (j > 0 && i - j < 3 && /^\p{Script=Han}$/u.test(toks[j - 1])) j--; if (j < i && i - j < 3 && (STOP.test(toks[j - 1] ?? '') || (OPEN.test(toks[j - 1] ?? '') && !toks.slice(j).some((t) => /[《「]/.test(t)))) /* 「（主｜福气、财禄）」 */ && toks.slice(j).join('').length < 8) i = j; }
  while (i > 0 && OPEN.test(toks[i - 1])) i--; // 前面紧挨的开括号也跟着走，不留在上一行行尾
  while (i > 0 && i < toks.length - 1 && toks[i - 1].length > 1 && toks[i].length === 1 && PUNCT.test(toks[i]) && !/\s/.test(toks[i])) { toks[i - 1] += toks.splice(i, 1)[0]; } // 句尾那块不以标点打头（「巳时（…）｜：大凶」），标点归前一块
  const sm = toks.join('') === text ? sqMarks(text, mid, next) : null; // 标点挤压按整句算位置（跨块的「）《」也收）
  // 整句就是一两个不拆的块（「《董公选择日要览》」「头七 2015年5月7日，」）：长块各自包住，块之间仍可换行
  if (i === 0) {
    if (!toks.some((t) => t.length > (asIs && !mid ? 1 : 3))) return asIs && mid ? <>{sqPad(sm, 0)}<span className="alm-nw">{sqPiece(text, 0, sm, true)}</span></> /* 原句后面短短一截「（「咸」）。」：整个不拆，「（」不留在行尾 */ : sqPiece(text, 0, sm);
    let at = 0;
    // 长块后面紧跟的标点归进那一块：单放的话，推算结果里块是行内块，「：大凶」「，」会掉到行首（320 宽超大字）
    for (let k = 1; k < toks.length;) { if (toks[k - 1].length > 1 && toks[k].length === 1 && PUNCT.test(toks[k]) && !/\s/.test(toks[k])) toks[k - 1] += toks.splice(k, 1)[0]; else k++; }
    // 前面单个的开括号归进后一块（「即 23:30（子时）」），不单留在上一行行尾
    for (let k = toks.length - 2; k >= 0; k--) if (OPEN.test(toks[k]) && toks[k].length === 1 && toks[k + 1].length > 1) toks[k] += toks.splice(k + 1, 1)[0];
    // 最后一个长块后面剩两三个散字的合成一块（「12月26日｜装修」不折成「装／修」）
    let end = toks.length; while (end && toks[end - 1].length === 1) end--;
    if (end && toks.length - end > 1) toks.push(toks.splice(end).join(''));
    return <span className="tw">{tuck(toks.flatMap((t, k) => { if (t.length > 11) { at += t.length; return cutNw(t, at - t.length, sm); } const p = t.length > 1 ? sqPad(sm, at) : null, x = sqPiece(t, at, sm, t.length > 1); at += t.length; return [p, t.length > 1 ? <span key={k} className="alm-nw">{x}</span> : <Fragment key={k}>{x}</Fragment>]; }))}</span>;
  }
  const out: ReactNode[] = [];
  let buf = '';
  let pos = 0; // 当前 buf 在整句里的起点
  // 前一块以标点收尾、下一块另起：补一个断点。keep-all 下 WebKit 在「农历九月初十，」这种不拆的块后面接普通字时不折行，前面的「2027年，」就单独占一行
  const gap = () => { if (pos > 0 && BRK_AT.test(text[pos - 1]) && !NO_BRK_BEFORE.test(text[pos])) out.push(<Zw key={'g' + pos} />); };
  const head = toks.slice(0, i);
  for (let k = 0; k < head.length; k++) {
    const t = head[k];
    if (t.length === 1) { buf += t; continue; }
    // 2026-12-17：书名前紧挨的开括号、后面紧跟的标点跟书名一起不拆（不出行尾孤零零一个「（」、行首一个「，」）
    let lead = '';
    while (buf && OPEN.test(buf.slice(-1))) { lead = buf.slice(-1) + lead; buf = buf.slice(0, -1); }
    // tidyWords：不拆的词前面紧挨的虚字（「另挑｜日子」的「另挑」）跟着它走
    if (byWord && !lead) { const g = GLUE_END.exec(buf); if (g) { lead = g[0]; buf = buf.slice(0, g.index); } }
    if (!lead && t.length < 7 && STOP.test(buf.at(-2) ?? '') && /\p{Script=Han}$/u.test(buf)) { lead = buf.slice(-1); buf = buf.slice(0, -1); } // 同句尾：标点后只有一个散字（「，标｜「有原文」的」），跟着后面的词走
    let trail = '';
    while (k + 1 < head.length && head[k + 1].length === 1 && PUNCT.test(head[k + 1]) && !/\s/.test(head[k + 1])) trail += head[++k];
    if (buf) { gap(); out.push(<Fragment key={`b${k}`}>{sqPiece(buf, pos, sm)}</Fragment>); }
    pos += buf.length;
    buf = '';
    const w = lead + t + trail;
    gap();
    { const n = lead0(w); out.push(w.slice(0, n), ...wordNw(w.slice(n), pos + n, sm, `${k}.`)); }
    pos += w.length;
  }
  let pre = ''; // tidyWords：句尾那一块前面紧挨的虚字也跟着走（「也｜适合拍」）
  if (byWord) { const g = GLUE_END.exec(buf); if (g) { pre = g[0]; buf = buf.slice(0, g.index); } }
  if (buf) { gap(); out.push(<Fragment key="b">{sqPiece(buf, pos, sm)}</Fragment>); }
  pos += buf.length;
  gap();
  if (pre || i < toks.length) { const w = pre + toks.slice(i).join(''), n = lead0(w); out.push(w.slice(0, n), sqPad(sm, pos + n), <span key="end" className="alm-nw">{sqPiece(w.slice(n), pos + n, sm, true)}</span>); }
  // 2026-12-17：外面包一层，放在弹性排版（折叠标题、按钮、标签行）里只算一块，不在「换办事｜地时区」中间多出空隙
  return <span className="tw">{tuck(out)}</span>;
}

// 固定说明反复出现在不同专题。预存其词界，让首屏不必为了几句相同的话加载中文词典。
// 键仍是「切点:左四字右两字」，值为切点向左回退的字数。文案变动或未命中走原生分词。
const boundaries = new Map<string, number>([
  // 普通月历及六个常用专题。两种浏览器对这些固定词界的分词结果一致。
  ['4:假日：美国联', 1], ['4:日：加拿大联', 2],
  ['4:假日：中国大', 1], ['4:照常，一家团', 1], ['4:常（逢月忌、', 0],
  ['4:日不宜修盖屋', 0], ['4:婚等大事都不', 0], ['4:稍后再复制链', 1],
  ['4:选一件要办的', 0], ['5:每日宜忌也免费', 0], ['6:在找这个月的候选', 0],
  ['5:宜忌，稍后可复', 0], ['4:告里说的那一', 0], ['4:祖先、一家团', 1],
  ['4:宜）、月破（', 0], ['5:挑日子去许愿、', 1], ['4:本黄历偶有不', 1],
  ['3:，这里就会', 0], ['4:书上另外点名', 0], ['4:白天还在交节', 0],
  ['4:；考试这天不', 0], ['4:不在的可以不', 1], ['5:什么事的通用说', 1],
  ['4:的事不等于不', 1], ['3:，可以办，', 0], ['5:面朝南）就是子', 1],
  ['4:把出生年的干', 0], ['4:背靠的方向（', 1], ['2:发给服务', 0],
  ['4:，结果可能会', 1], ['5:孩子与各日的冲', 0], ['4:有病照常看医', 0],
  // 快速月历、开通说明与日签固定标题（Chromium / WebKit 逐句比对）。
  ['4:春那天起算正', 1], ['3:正在打开日', 1], ['5:时辰按办事地钟', 0],
  ['5:日子，不用重新', 0], ['4:开通会员还能', 0], ['4:等级和古书依', 0],
  ['5:荐时辰和全年候', 1], ['4:的出生年看冲', 0],
  ['4:，也看房子朝', 1], ['4:付款确认页为', 0], ['4:部书，会员可', 1],
  ['4:么宜、为什么', 1], ['4:话，一条条写', 0], ['4:、旺相（老说', 0],
  ['4:」，先看这几', 0], ['4:依据哪几部古', 0], ['4:民俗，只供参', 0],
  ['4:子，不用重新', 0], ['4:这个月的候选', 0], ['4:合适的日子最', 1],
  ['4:能和这里不一', 0], ['4:不算这天的好', 0], ['4:闽台通书另有', 0],
  ['4:些月份就不用', 0], ['4:朝南）就是子', 1], ['4:，当天留意即', 1],
  ['4:日子和过世的', 1], ['4:同房受孕的日', 0], ['4:也可以照常出', 1],
  ['4:排这一天的宜', 0], ['4:在打开当日详', 1], ['4:，再帮你挑时', 0],
  ['4: · 东京时', 1], ['4:买地也看这一', 0], ['4:「破土动工」', 1], ['4:盖看「修造起', 1],
  ['4:择日的祈福、', 1], ['4:选就按「我家', 0], ['4:己定日子的参', 0], ['2:斩草破土', 0],
  ['4:我家」的生日', 0], ['4:，不看坟的朝', 0], ['3:打造首饰妆', 1], ['1:出殡（', 0],
  ['1:拾骨（', 0], ['3:安灵（安牌', 0], ['4:烧灵屋（糊灵', 0], ['4:安灵屋（入灵', 0],
  ['4:不知道可以跳', 1], ['4:出生的填预产', 0], ['2:（选填，', 0],
  // 月历安全提示、每日宜忌和假日选项。在两种内核中分别切在「请｜遵」「天｜怎」「标｜假」。
  ['4:，服药请遵医', 0], ['4:事，这天怎么', 0], ['4:日历标假日：', 1],
  ['4:工」常常不一', 0], ['4:栋拆了重盖也', 0], ['4:神、祭祖不用', 0],
]);
let segmenter: Intl.Segmenter | undefined;
/**
 * 显眼的短句（今日页头一句）：分词器认得的词（两到四个汉字）各自不拆，不出「也适｜合」。
 * 长段落别用：词不拆，行尾就参差；正文照中文排版的常规，哪个字后面都能折。没有分词器的环境同 tidy。
 */
/** 书里的标题：字不改，词也不从中间折。 */
export const tidyBookWords = (text: ReactNode, mid: boolean | string = false, next = ''): ReactNode => { byWord = true; try { return tidyBook(text, mid, next); } finally { byWord = false; } };
/** 长段正文照常折行：词、短书名不拆，引号、短句不整块往下掉（块多了右边一行长一行短）。 */
export const prose = (s: string): ReactNode => { byWord = true; try { return squeeze(s.replace(/正[东西南北]|《[^》]{1,6}》|[子丑寅卯辰巳午未申酉戌亥甲乙丙丁庚辛壬癸乾坤艮巽]{3}三山|「飞宫」|「年的」/gu, (x) => [...x].join('\u2060'))); } finally { byWord = false; } };
export const tidyWords = (text: ReactNode, min = 6): ReactNode => { byWord = true; try { return tidy(text, min); } finally { byWord = false; } };
const HAN_W = /^\p{Script=Han}{2,4}$/u;
const GLUE_END = /[也就还都再才又更很最不没别只先另]\p{Script=Han}?$/u;
// 各家浏览器的词典不一样（本机 WebKit 不认「签约」）：黄历里天天出现的这些词自己认
const OURS = /(签约|交易|婚嫁|嫁娶|订婚|出行|理发|祭祀|祈福|动土|装修|提车|考试|面试|搬家|入宅|安床|求医|拜神|扫墓|上任|开工|大事|小事|照常|另挑|见面|办事|花钱|顶着|正冲|办丧事|[缓歇放比理走记翻聚对避收查清排问静点看想试坐晒聊洗说停擦动练]一[缓歇放比理走记翻聚对避收查清排问静点看想试坐晒聊洗说停擦动练])/u; // 末一段：「晒一晒」「记一记」
const wordsNw = (t: string, at: number): ReactNode[] => { let k = at; return t.split(OURS).flatMap((x, i): ReactNode[] => { const a = k; k += x.length; return !x ? [] : i % 2 ? [<span key={'o' + a} className="alm-nw">{x}</span>] : segNw(x, a); }); };
function segNw(t: string, at: number): ReactNode[] {
  if (t.length < 2 || typeof Intl === 'undefined' || !Intl.Segmenter) return [t];
  segmenter ??= new Intl.Segmenter('zh', { granularity: 'word' });
  const out: ReactNode[] = [];
  let plain = '', glue = ''; // glue：「也」「不」「就」这类单个的虚字跟着后面那个词走，不留在行尾（「…去问。也｜适合伸伸腰」）
  for (const w of segmenter.segment(t)) {
    if (HAN_W.test(w.segment)) {
      if (plain) { out.push(plain); plain = ''; }
      out.push(<span key={'s' + (at + w.index)} className="alm-nw">{glue + w.segment}</span>);
      glue = '';
      continue;
    }
    // 虚字后面再跟一个单字的（「另｜挑日子」「不｜太合适」）一起带上，最多两个字
    if (glue.length === 1 && /^\p{Script=Han}$/u.test(w.segment)) { glue += w.segment; continue; }
    plain += glue;
    glue = '';
    if (w.segment.length === 1 && '也就还都再才又更很最不没别只先另'.includes(w.segment)) glue = w.segment; else plain += w.segment;
  }
  if (plain + glue) out.push(plain + glue);
  return out;
}
/** toks[i] 若落在一个词中间（按浏览器自带的中文分词），往前退到这个词的开头；最多退 3 个字，免得整行不折。 */
function wordStart(toks: string[], i: number, cacheable: boolean): number {
  if (i <= 0 || i >= toks.length || toks[i].length > 1 || toks[i - 1].length > 1) return i;
  // 下一字在全角右括号后，或为「冲鼠，」这类生肖标记时，切点已经是词界。
  // 时辰和生肖每天都变，不必为了同一种格式每次启动中文分词器。
  if (toks[i - 1] === '）' && /^\p{Script=Han}$/u.test(toks[i])) return i;
  if (i === 1 && toks[0] === '冲' && toks[2] === '，' && '鼠牛虎兔龙蛇马羊猴鸡狗猪'.includes(toks[1])) return i;
  const from = Math.max(0, i - 4);
  const text = toks.slice(from, i + 2).join('');
  const at = toks.slice(from, i).join('').length;
  // 日柱（如「午日」）是一个双字词元。十二地支下「修｜盖屋」都是词界。
  if (at === 5 && /^[子丑寅卯辰巳午未申酉戌亥]日不宜修盖屋$/.test(text)) return i;
  const key = at + ':' + text;
  let offset = boundaries.get(key);
  if (offset === undefined) {
    offset = 0;
    if (typeof Intl === 'undefined' || !Intl.Segmenter) return i;
    segmenter ??= new Intl.Segmenter('zh', { granularity: 'word' });
    for (const sg of segmenter.segment(text)) {
      if (sg.index >= at) break;
      if (sg.index + sg.segment.length > at && sg.isWordLike) {
        offset = Math.min(at - sg.index, 3);
        break;
      }
    }
    if (!cacheable) return i - offset;
    if (boundaries.size >= 4096) boundaries.delete(boundaries.keys().next().value!);
    boundaries.set(key, offset);
  }
  return i - offset;
}
/** 一块文字（字符串、数字、元素里的文字）有多长；数不清的算很长 */
function textLen(x: ReactNode): number {
  if (typeof x === 'string' || typeof x === 'number') return String(x).length;
  if (Array.isArray(x)) return x.reduce((n: number, y) => n + textLen(y), 0);
  if (x && typeof x === 'object' && 'props' in x) return textLen((x.props as { children?: ReactNode }).children);
  return x === null || x === undefined || typeof x === 'boolean' ? 0 : Infinity;
}
