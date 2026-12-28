/**
 * 解梦拿不准的时候：不替人下结论，先问一句醒来的感觉，再照「感觉 × 梦里出的事 × 后来怎样」答。
 * 只撞上一样东西、后半段没解到、前后打架的都算拿不准（dreamSure）。都是平常心理话，不是书里原文。
 */
import { flat, thingOnly, type Theme } from './dreamPlain';
import { FALL, ODD, SAFE, turnOf } from './dreamSits';
import { cutAfter } from './cutAfter';
import type { FeelId } from './myDreams';
export * from './dreamPlain';

/** 转弯的字：后头那段才是要紧的。 */
const TWIST = /^可(?!能|以|爱|乐|怜|惜)|结果|可是|但是|但(?!愿)|不过|反倒|反而|倒是|却|居然|竟然|才发现|发现|原来|其实|后来|最后|还好|幸好|偏偏|谁知|没想到|突然|忽然|一看|醒/;
/** 不是梦里的事：问话、来历、醒来那一下、口头话。 */
const ASIDE = /什么意思|有没有(?:人|谁)|听说|笑(?:死|得不行|不活)|牛马|啥意思|意思|是不是|要不要紧|怎么回事|咋回事|好不好|预兆|征兆|说明|代表|正常|反梦|怎么解|(?:毕业|工作|离职|离婚|结婚|分手|搬走|上班)[^，]{0,3}(?:年|个?月)|[一二三四五六七八九十\d]+(?:多)?岁|(?:太)?(?:离谱|搞笑|无语|奇怪|真实)|哈哈|救命|烦死|恶心|累(?:死)?(?:了)?$|^[^，]{0,3}[烦气急累吓][死得坏](?:不行|了|我了|要死|慌)?$|^[^，]{0,3}(?:昨晚|昨天|今天|早上|半夜|最近)[^，]{0,4}$|^可?我(?:都|才|现在|今年)[^，]{0,6}[一二三四五六七八九十\d]+[^，]{0,3}$|[一二三四五六七八九十几\d]+(?:个)?[年月]了$|去年|前年|过世|去世|走了[^，]{0,3}年/;
const WOKE = (x: string) => /醒/.test(x) && !/忘|记得/.test(x) && (x.replace(/(?:吓|惊|哭|笑|气|急|痒|疼|冻|热|憋|累|尿|闹钟|吵)*[得到着]?醒(?:来|了|过来)*(?:之?后|的时候|时)?/g, '').replace(/吓|哭|笑|气|慌|怕|累|酸|疼|难过|难受|失落|怅然若失|高兴|开心|心跳|砰砰|出?(?:一身|满头)?(?:冷)?汗|湿|枕头|眼睛|嗓子|胳膊|腿|手|心|全身|浑身|身上|整个人|旁边|床上|老公|老婆|打呼噜|还在|看看|一看|都是|然后|直接|突然|正好|最后|一下子?|半夜|[我他她就又都还是的了被把给得很好有点也在早上]/g, '').match(/[\u4e00-\u9fff]/g) ?? []).length <= 2;
/** 说了半句就停的（「到了公司才发现」）：接着下一小句算。 */
const HALF = /^[^，]{0,8}(?:发现|一看|一问|结果|说)$/;
const SAID: [FeelId, RegExp][] = [
  ['ease', /松了?(?:一)?口气|放心了|踏实了|(?:还好|幸好)是(?:个)?梦|庆幸/], ['mad', /气(?:死|醒|坏|炸|得|的)|生气|委屈|憋屈|窝火|想(?:打|揍|骂)/], ['sad', /难过|哭醒|哭了|(?:枕头|眼睛)[^，]{0,4}湿|伤心|失落|怅然|空落落|舍不得|心酸/],
  ['fear', /吓(?:醒|死|坏|得|的|了|哭)|害怕|好怕|心慌|(?:心|人)[^，]{0,3}慌|一身(?:冷)?汗|瘆/], ['glad', /高兴|开心|笑醒|美滋滋|乐(?:死|醒|呵|坏)|爽/],
];
/** 他自己已经说了醒来、当时的感觉：替他先选上，还能改。 */
export const feelSaid = (q: string): FeelId | '' => { const t = q.replace(/,/g, '，').replace(/(?:不|没|没有|别)(?:觉得)?(?:害怕|怕|高兴|开心|难过|生气)/g, ''); let at = -1, got: FeelId | '' = ''; for (const [f, re] of SAID) for (const m of t.matchAll(new RegExp(re, 'g'))) if (m.index > at) { at = m.index; got = f; } return got; };

/** 换一段情节的地方：比 CUT 多认「但是、一看、发现」；「最后一块」「接着上班」不断开。 */
const CUTS = /[，。,；;！!？?]|后来|然后|结果|最后(?!一(?![看数开摸问])|[两三几])|突然|忽然|接着(?=[又就我他她])|但是|可是|不过(?!来|去)|却|反倒|反而|没想到|谁知|才发现|一看|一摸|其实|居然|竟然/g;
/** 只是添一笔样子的（「红色的」「特别大」），没说到又出了什么事。 */
const DETAIL = /^(?:还|都|全|也|又)?[^，]{1,4}的$|^[^，]{0,2}[^，了]$|^(?:特别|很|好|超|老|真)[^，]{1,3}$/;
type Bit = { from: number; to: number; text: string; twist: boolean };
/** 梦里一段一段的事（问话、来历、「吓醒了」不算）。 */
function bitsOf(full: string): Bit[] {
  const out: Bit[] = [];
  let from = 0, mark = false;
  const put = (to: number) => { const text = full.slice(from, to); if (/[\u4e00-\u9fff]{2}/.test(text) && !ASIDE.test(text) && !WOKE(text) && !HALF.test(text) && (!DETAIL.test(text) || !out.length || feelSaid(text))) out.push({ from, to, text, twist: out.length > 0 && (mark || TWIST.test(text)) }); };
  for (const m of full.matchAll(CUTS)) { if (m.index > from) { put(m.index); } mark = (mark && m.index === from) || TWIST.test(m[0]) || (HALF.test(full.slice(from, m.index)) && TWIST.test(full.slice(from, m.index))); from = m.index + m[0].length; }
  put(full.length);
  return out;
}
const TURNS = [FALL, SAFE, ODD];
/** 说得宽、多添一两笔也还对得上的。 */
const WIDE_HEAD = /工作还没放下|想起了从前|手头的事|往后的日子|想要热闹/;
/** 后头那段明明是好的、明明是坏的。 */
const NICE = /帮我|[捞救扶抱]我(?!不)|我还给|给[它他她](?:盖|披|倒|喂|让|剥)|又长(?:牢|好|回)|没(?:有)?(?:要)?(?:咬|伤)|[给送]我(?!打|发)|夸|舒服|好看|好吃|甜|香|笑(?!我|话)|不慌|不怕|不冷|平静|挺好|点(?:了)?个?赞|鼓掌|暖|开心|高兴/, UGLY = /没人|就走了|[就只]剩|假的|哭|骂|空的|坏了|断了|死了|不见了|没了|冷冰冰/;
const GLAD_HEAD = /高兴|很好的梦|盼头|甜的|轻快|柔和|收成|喜欢/, LOW_HEAD = /怕|担心|放不下|没放下|舍不得|没底|压力|委屈|着急|不踏实|没说完|误事|累|使不上|没准备|白忙|空欢喜/;
/** 醒来那半句、说真事的那半句，对书时去掉了；里头要是有转折（「醒了号码全忘了」），也算没解到。 */
function lostOf(ran: string, whole: string): string {
  const had = whole.replace(/[^\u4e00-\u9fff]/g, ''), xs = ran.split(/[，。,；;！!？?…\s]+/).filter(Boolean);
  return xs.filter((x, i) => i > 0 && TWIST.test(x) && !ASIDE.test(x) && !WOKE(x) && !HALF.test(x) && ((two) => two.length > 2 && two.filter((t) => had.includes(t)).length * 2 < two.length)([...x].slice(1).map((c, j) => x[j] + c))).at(-1) ?? '';
}
/** 这一次解得准不准；tail：没解到的那段转折，照他写的。l：摆出来的那一两样。 */
export function dreamSure(ran: string, whole: string, l: Theme[]): { sure: boolean; tail: string } {
  const full = flat(whole).replace(/梦[见到]/g, '，'), bits = bitsOf(full), gone = !!l[0]?.word.startsWith('过世的');
  if (!l.length) return { sure: false, tail: tailOf(ran, bits.filter((b) => b.twist).at(-1)) };
  const turn = l.find((x) => TURNS.includes(x.t)), lead = /^，*/.exec(full)![0].length, how = turn && turnOf(full.slice(lead));
  const spans = l.map((x) => { const i = full.indexOf(x.hit, Math.min(x.at, Math.max(0, full.length - 1))); return x === turn && how ? [lead + how.from, lead + how.end] : [i < 0 ? x.at : i, (i < 0 ? x.at : i) + x.hit.length]; });
  const hit = (b: Bit) => spans.some(([a, z], i) => a < b.to && z > b.from && !(b.twist && thingOnly(l[i]))), miss = bits.filter((b) => !hit(b)), twist = miss.filter((b) => b.twist).at(-1);
  const tail = tailOf(ran, bits.length > 1 ? bits.at(-1) : undefined);
  const lost = lostOf(ran, whole);
  if (lost && !gone) return { sure: false, tail: tailCut(lost) };
  if (twist) return { sure: false, tail };
  if (gone) return { sure: true, tail };
  if (turn?.t === ODD) return { sure: false, tail };
  const felt = feelSaid(ran), head = l[0].t.head;
  if (!turn && bits.some((b) => b.twist && feelSaid(b.text))) return { sure: false, tail }; // 「反倒挺开心」：梦和感觉不一样，先问
  if (((felt === 'ease' || felt === 'glad') && LOW_HEAD.test(head) && !turn) || (/fear|sad|mad/.test(felt) && GLAD_HEAD.test(head))) return { sure: false, tail };
  // 只认出一样东西、一个人，那句话里却还说了别的
  const one = bits.find((b) => spans[0][0] < b.to && spans[0][1] > b.from), rest = one ? one.text.length - (Math.min(one.to, spans[0][1]) - Math.max(one.from, spans[0][0])) : 0;
  if (!turn && miss.some((b) => (LOW_HEAD.test(head) && NICE.test(b.text)) || (GLAD_HEAD.test(head) && UGLY.test(b.text)))) return { sure: false, tail };
  if (((thingOnly(l[0]) || /想要热闹/.test(head)) && miss.some((b) => b.text.length > 4) && (!WIDE_HEAD.test(head) || bits.some((b) => NICE.test(b.text) || UGLY.test(b.text)))) || (l.every(thingOnly) && rest > 9)) return { sure: false, tail };
  return { sure: miss.length < 3 || miss.length * 2 <= bits.length, tail };
}
/** 那一段在他原话里的样子：对字最多的那小句。太长、对不上的不引。 */
function tailOf(ran: string, b?: Bit): string {
  if (!b) return '';
  const want = new Set(b.text), xs = ran.split(/[，。,；;！!？?…\s]+/).filter(Boolean);
  const all = xs.find((x) => x.length <= 24 && x.includes(b.text));
  if (all) return tailCut(all);
  const best = xs.map((x) => [[...x].filter((c) => want.has(c)).length / Math.max(x.length, b.text.length), x] as const).sort((a, c) => c[0] - a[0])[0];
  return tailCut(best && best[0] >= 0.6 ? best[1] : b.text);
}
function tailCut(x: string): string {
  const t = x.replace(/^(?:然后|后来|结果|最后|可是|但是|但|不过|而且|还有|就是)+/, '').replace(/[「」『』"“”]/g, '');
  return t.length >= 2 && t.length <= 24 ? t : '';
}

/** 解得准的那样东西，说的是哪方面的事：不说「你是怕、你是想」。 */
const ABOUT: [RegExp, string][] = [
  [/钱的进出/, '钱和手头的事'],
  [/怎么过日子/, '你怎么过日子'],
  [/家常/, '家里过日子的事'],
  [/小心翼翼/, '让人心里绷着的事'],
  [/过得快/, '日子里的变化'],
  [/工作|误事|准备|差错|岔子|饭碗|没做好|责任|催|忙|活|顾不过来|担子|白费|没完没了|动静|使劲|使不上|推不动|一步|法子/, '手上要紧的事'],
  [/断了联系|消息|说话|没人懂|没人听|说错话|说出来|说不出来|憋|堵着|直说|咽|准话|一句话|没说完/, '和人说话、来往的事'],
  [/怕失去|舍不得|留不住|放不下|没放下|丢下|落下|失去|守/, '在意的人和东西'],
  [/惦记|牵挂|想念|亲近|有人陪|热闹|孤单|照顾|想家|来往|生分|依靠|喜欢/, '身边的人'],
  [/吃亏|钱|手头|得失|收成/, '钱和手头的事'],
  [/短处|别人|样子|出丑|看见|眼光|体面|合不合适|比下去|底气/, '在人前的样子'],
  [/身体|累|歇|睡|放松/, '身体和歇没歇好'],
  [/躲|压力|威胁|困|绑|打扰|提防|害怕|烦|小事|厉害|又怕又在意|没底|不踏实|扎|惊/, '让人心里绷着的事'],
  [/方向|往哪|犹豫|走|选择|路|落脚/, '接下来往哪走'],
  [/从前|旧事|过得快|小时候|那段日子|回头/, '从前的日子'],
  [/新|生长|开头|变|下一段|翻篇|了结|收尾|适应/, '日子里的变化'],
  [/盼|心愿|高兴|往后/, '心里盼着的事'],
  [/安稳|踏实|家|过日子/, '家里过日子的事'],
];
export const aboutOf = (x: Theme) => ABOUT.find(([re]) => re.test(x.t.head))?.[1] ?? '最近心里放着的事';

type Kind = 'gone' | 'part' | 'fight' | 'chase' | 'danger' | 'sick' | 'shame' | 'gain' | 'lose' | 'stuck' | 'animal' | 'meet' | 'odd';
const EVENT: [Kind, RegExp][] = [
  ['part', /分手|离婚|出轨|劈腿|绝交|不要我|小三|外面有人|甩了我/], ['fight', /吵|打架|骂|翻脸|冤枉|顶嘴|动手/], ['chase', /追|跟踪|跟着我|尾随|躲|抓我|逃/],
  ['danger', /掉(?:进|下|到)|坠|摔|踩空|淹|洪水|大水|海啸|着火|起火|火灾|地震|撞|翻车|塌|困|刹|鬼|棺|僵尸|黑影|悬崖|雷|龙卷风|炸|枪|刀/],
  ['sick', /病|医院|医生|手术|流血|出血|牙|掉头发|秃|疼|痛|瞎|体检|吐/], ['shame', /迟到|考试|高考|交卷|面试|忘词|没穿|光(?:着)?(?:脚|屁股|身)|出丑|上台|笑话我|没带|赶不上|错过|误了|念错|开会|答不/],
  ['gain', /中奖|中了|彩票|捡|升|涨|奖|考上|录取|怀孕|生(?:了|孩|宝|娃|双胞)|买(?:了|到)|红包|礼物|结满|摘|挖到|领证|结婚|金|赢/],
  ['lose', /丢|不见|没了|偷|抢|碎|坏|断|漏|烧|空的|空了|忘|裁员|开除|没收|扔|散/],
  ['stuck', /怎么(?:也|都)|一直|永远|总是|不停|打不开|按不|拨不|找不|上不去|写不|睁不|越[^，]{1,3}越|没完|送不到|催|排队|堵/],
];
const ANIMAL = /蛇|狗|猫|鱼|鸟|虫|老鼠|耗子|老虎|狮|狼|马(?!上|路|桶|甲)|牛(?!肉|奶|仔|皮)|羊|猪|鸡(?!蛋|翅|精)|鸭|鹅|兔|猴|龟|蟑螂|蜘蛛|蚂蚁|蜜蜂|蝴蝶|熊|狐|龙|螃蟹|虾|青蛙|鸽|企鹅|鳄/;
const PERSON = /爸|妈|爷|奶(?!茶|粉|瓶)|外公|外婆|姥|哥|姐|弟|妹|舅|叔|姑|姨|伯|老公|老婆|对象|男友|女友|男朋友|女朋友|前任|初恋|同学|同桌|同事|老板|领导|朋友|闺蜜|室友|老师|邻居|孩子|儿子|女儿|娃|明星|亲戚|有个?人|客人|师傅|房东/;
const eventIn = (t: string) => EVENT.map(([k, re]) => [k, t.search(re)] as const).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0]?.[0];
/** 梦里出的是哪类事：先看后来那段，再看先出的那件；没出事的看见着谁。 */
export function eventOf(whole: string, l: Theme[] = [], tail = ''): Kind {
  if (l[0]?.word.startsWith('过世的')) return 'gone';
  if (/流产|小产|胎停|孩子没了/.test(whole)) return 'sick';
  whole = whole.replace(/铁皮青蛙/g, '');
  const got = eventIn(tail) ?? eventIn(whole);
  if (/前(?:任|男友|女友|夫|妻|男朋友|女朋友)|初恋/.test(whole) && got !== 'part' && got !== 'fight') return 'meet';
  return got ?? (ANIMAL.test(whole) ? 'animal' : PERSON.test(whole) ? 'meet' : 'odd');
}

/** 感觉 × 出的事：头一句短的当标题，后面是怎么回事。 */
const SAY: Record<Kind, Record<FeelId, string>> = {
  gone: {
    ease: '多半是放心了一点。TA 在梦里好好的，你也跟着松下来，想念还在，只是没那么沉了。',
    glad: '多半是真的想见 TA。能在梦里见上一面，高兴就好，不用多想。',
    fear: '多半是太久没见，一下子没缓过来。怕不说明 TA 有什么不对，也不是来找谁的。',
    sad: '多半是想念。人不在了还会这样难过，是因为 TA 在你心里一直有位置。',
    mad: '多半是有句话没来得及说。舍不得里带一点怨，很平常，不是你做得不够。',
    none: '多半是白天的什么，让你想起了 TA。一道菜、一句话都能带出来，不一定有什么事要交代。',
  },
  part: {
    ease: '多半是这段关系里，你有点累了。分开反倒松一口气，常是平时让着、撑着太多，想喘一喘；不说明真要分开。',
    glad: '多半是想多一点自己的日子。梦里放手还高兴，常和想自在一点有关，不说明感情不好。',
    fear: '多半是怕被丢下。越在乎，越容易梦见分开，不是说对方真有什么事。',
    sad: '多半是还在乎。难过的那一下，说的是这个人、这段日子在你心里还有分量。',
    mad: '多半是有句话一直没说。平时受了冷落、自己忍下来的，梦里替你发了出来；不说明对方真做了什么。',
    none: '多半是这段关系，你还没想明白。好的坏的都有一点，说不上来很正常。',
  },
  fight: {
    ease: '多半是憋着的话，梦里说出来了。说完心里一松，说明那口气平时压得不轻。',
    glad: '多半是想硬气一回。平时让惯了的人，常在梦里把话说得痛快。',
    fear: '多半是怕伤了和气。你在意的常不是谁对谁错，是说完以后还能不能好好处。',
    sad: '多半是在意对方怎么看你。吵完难过，常是心里想和好，又不知道怎么开口。',
    mad: '多半是心里那口气还没消。常和最近受了误会、自己多让了一步有关，梦里又过了一遍。',
    none: '多半是有句话，还没想好怎么说。吵的那件事常不是要紧的，要紧的是那句没说出口的。',
  },
  chase: {
    ease: '多半是躲着的那件事，快过去了。跑完了松下来，常和刚扛过一阵子有关。',
    glad: '多半是你比自己想的能扛。被追还不当回事，说明心里有劲。',
    fear: '多半是有件事、有个人，让你一直绷着。怕的常不是梦里那个，是白天还没去碰的那件。',
    sad: '多半是一个人扛得久了。跑着跑着难过起来，常是想有个人站在你这边。',
    mad: '多半是不想再躲了。醒来憋着火，常和被催得紧、被管得多有关。',
    none: '多半是最近事赶着事，没停下来过。梦里一直跑，醒来木木的，常是真的累了。',
  },
  danger: {
    ease: '多半是担心的事，没你想的那么糟。吓了一场又松下来，常是心里把最坏的先走了一遍，走完就踏实些。',
    glad: '多半是心里其实有底。梦里那么险，你醒来还高兴，常是最近有件原先怕的事，你发现自己应付得来。',
    fear: '多半是最近有件事没把握。脚下一空、一下子冒出来的吓人事，都是没处使劲的感觉。梦不是预告，醒来就过去了。',
    sad: '多半是怕护不住在意的人和东西。常和最近替家里、替别人担着心有关，不是预告。',
    mad: '多半是有件事由不得你，心里不服。常和事情来得突然、没人问过你的意思有关。',
    none: '多半是最近变动多，心还没跟上。梦里场面大，不说明事情大，过两天常就淡了。',
  },
  sick: {
    ease: '多半是一直担心的，放下了一点。梦里先怕过了，醒来发现好好的，心里就松了。',
    glad: '多半是盼着一切都好。醒来身上好好的，这份高兴就是答案。',
    fear: '多半是最近在担心身体，自己的或家里人的。梦说不准身体；真有不舒服就去看医生，看过心就定了。',
    sad: '多半是累了，想有人照顾一下。平时都是你顾着别人，梦里才轮到自己。',
    mad: '多半是一直撑着，没人替你。身上的不痛快，常是心里的不痛快借了个样子。',
    none: '多半是身子累了，在提醒你歇。这类梦很常见，和睡姿、没睡够也有关。',
  },
  shame: {
    ease: '多半是怕的那件事，其实过得去。慌了一场又松下来，常是心里提前演了一遍，演完就没那么怕。',
    glad: '多半是没那么在意别人怎么看了。梦里出了岔子还高兴，说明你心里比从前松快。',
    fear: '多半是眼下有件事，怕做不好。常和要交的活、要见的人、等着人来评有关；越上心的人越常这样梦。',
    sad: '多半是对自己要求高了点。常是最近哪件事没做到自己想的样子，旁人多半没那么在意。',
    mad: '多半是觉得没给你公道。常和被挑刺、规矩忽然变了、功夫没人看见有关。',
    none: '多半是有件事还没准备完。心里挂着，夜里就排演一遍，不说明会出岔子。',
  },
  gain: {
    ease: '多半是盼的事想有个着落。到了手心里一松，常和最近一直等着、悬着的那件事有关。',
    glad: '多半是有样东西，你真心想要。高兴是真的；它说的是你盼着什么，不说明会不会来。',
    fear: '多半是来得太快，心里没底。到了手反而怕，常是怕担不起，或怕又没了。',
    sad: '多半是想要的，还差一点。眼前明明有了还难过，常是想起为它费过的劲，或醒来发现是梦，空了一下。',
    mad: '多半是觉得该得的没得着。常和最近出力多、别人没看见，或到手的又被人打了折有关。',
    none: '多半是心里惦记着一样想要的。说不上高兴，常是还没想好值不值、要不要。',
  },
  lose: {
    ease: '多半是有样东西背得久了，想放下。没了反倒轻松，常和一份早就嫌重的事有关，不是你不珍惜。',
    glad: '多半是想腾出地方，换点新的。没了还高兴，常是心里已经准备好往下走。',
    fear: '多半是有样看重的，怕守不住。越上心越容易梦见它没了，不是说真会这样。',
    sad: '多半是舍不得。没了的那样，常连着一段日子、一份用过的心；难过说明它对你要紧。',
    mad: '多半是觉得自己的心血没人当回事。常和最近东西被人动了、功夫白费了有关。',
    none: '多半是心里空了一块，还没认出是什么。常和最近少了的一个人、停下来的一件事有关。',
  },
  stuck: {
    ease: '多半是想明白了，这事不必死撑。弄不成也松了口气，常是心里早想停一停。',
    glad: '多半是难归难，你乐意。费了半天劲还高兴，常是手上有件事虽然磨人，你心里是愿意的。',
    fear: '多半是怕赶不上、做不完。常和最近日子排得太满有关，不说明你办不到。',
    sad: '多半是使了劲，没见着动静。难过的常不是那件事，是没人知道你费了多少力。',
    mad: '多半是事情不顺，又不全怪你。常和别人那头拖着、规矩卡着、活干不完有关。',
    none: '多半是有件事在脑子里转，还没转完。人躺下了，心还在忙。',
  },
  animal: {
    ease: '多半是有件怕着的事，发现没那么吓人。常和最近试着碰了碰一直躲着的事有关。',
    glad: '多半是想有个伴，或想松快一点。它们在梦里常替你做你想做的：跑一跑、撒个欢、黏着谁。',
    fear: '多半是有个人、有件事，你不敢直接碰。梦里换成了它们的样子，不是真有什么要来。',
    sad: '多半是心里有块软的地方被碰着了。常和没照顾好谁、想起养过的它有关。',
    mad: '多半是有件小事一直在烦你。赶不走、缠着人的，常是白天那件说大不大的事。',
    none: '多半是白天见过、想过，带进了梦里。没有特别的感觉，就不用往心里去。',
  },
  meet: {
    ease: '多半是跟这个人之间，有件事放下了。心里一松，常是一直惦着的那点事，在梦里有了个交代。',
    glad: '多半是想有这样的时候。高兴的常是有人在身边、说得上话，不一定非是梦里那个人。',
    fear: '多半是跟人打交道的哪件事，你有点拿不准。怕的常是说错话、被看低，不是这个人要怎样。',
    sad: '多半是有点想念，或有句话没说到。人在梦里近了，醒来又远了，难过是这一下。',
    mad: '多半是有件事当时没说开。常和被误会、被冷落、自己多让了一步有关。',
    none: '多半是白天的什么，让你想起了这个人。一句话、一个背影都能带出来，不一定有什么事。',
  },
  odd: {
    ease: '多半是有件悬着的事，心里先落了地。梦里怪归怪，松下来的那一下是真的。',
    glad: '多半是心里存着一点盼头。梦里的样子不用当真，高兴的那个劲留着就好。',
    fear: '多半是有件事没把握，梦里换了个怪样子。越说不清的，越容易变成怪梦；不是预告。',
    sad: '多半是有点心事，一直没空理。白天忙过去了，夜里才轮到它。',
    mad: '多半是有点委屈，白天咽下去了。梦里的事不要紧，那口气才是真的。',
    none: '多半是白天的零碎，夜里拼到了一块。这种梦很常见，不用非找出个意思。',
  },
};
const DO: Record<'part' | 'folk' | 'self', Record<Exclude<FeelId, 'none'>, string>> = {
  part: { ease: '累在哪一处，写下来，挑一件小的先改。', glad: '给自己留一个晚上，做点只为自己的事。', fear: '心里不踏实，就好好问一句，别一个人猜。', sad: '难过就让自己难过一会儿，找个朋友说说也好。', mad: '等气消一点，挑一件具体的事说，别翻旧账。' },
  folk: { ease: '想说的那句，挑个轻松的时候说出来。', glad: '想到谁，今天发句话问问近况。', fear: '怕说错的那句，先写下来，再决定说不说。', sad: '想联系就联系一下；不方便的，写两句留给自己。', mad: '等气消一点，挑一件具体的事说，别翻旧账。' },
  self: { ease: '让你松口气的是哪件，想想能不能真的放下一点。', glad: '盼着的那件，今天挑一小步先做。', fear: '最没把握的那件写下来，先做能做的头一步。', sad: '今天找个信得过的人说几句，别一个人闷着。', mad: '让你憋气的是哪件，写成一句话，能说的去说一声。' },
};
const GOOD_END = /没事|找到|回来|赶上|救|活了|好好的|没(?:烧|撞|受伤|坏)|指了路|着了|亮了|不疼|醒来(?:他|她)?还在/, BAD_END = /假的|没了|不见了|断了|错了|丢了|跑了|输了|碎了|没人|骗|过期|作废|分手/;
/** 选了感觉以后那段话：先接住后来那段，再说这种感觉常和什么有关，再给一件能做的事。 */
export function feelSay(f: FeelId, whole: string, l: Theme[], tail: string): { head: string; say: string; todo: string } {
  const kind = eventOf(whole, l, tail), [head, ...more] = cutAfter(SAY[kind][f], '。'), up = f === 'ease' || f === 'glad', low = f === 'fear' || f === 'sad' || f === 'mad', felt = !!tail && feelSaid(tail) === f;
  const turn = !tail || f === 'none' ? (tail ? `「${tail}」这一段先放着，不急着找意思。` : '')
    : felt ? '梦里、醒来都是这个感觉，那多半就是心里的实话。'
      : up && BAD_END.test(tail) ? `「${tail}」这一段，按说不痛快，你醒来却${f === 'ease' ? '松了口气' : '挺高兴'}，这一点最要紧。`
        : low && GOOD_END.test(tail) ? `「${tail}」这一段，按说是好了，你醒来还是${{ fear: '怕', sad: '难过', mad: '有气' }[f as 'fear']}，这一点最要紧。`
          : `「${tail}」这一段，你醒来${{ ease: '松了口气', glad: '是高兴的', fear: '还在怕', sad: '有点难过', mad: '有气、有委屈' }[f as 'fear']}，要紧的是这份感觉。`;
  const todo = f === 'none' ? '要是同一个梦老来，把那几天在忙什么记下来，对着看就明白了。' : kind === 'gone' ? '想 TA 了，找个安静的时候说几句心里话。' : DO[kind === 'part' ? 'part' : kind === 'meet' || kind === 'fight' ? 'folk' : 'self'][f];
  return { head: head.replace(/。$/, ''), say: turn + more.join(''), todo };
}
/** 拿不准时的大字和底下那句：只说解得准的那样东西说的是哪方面的事。 */
export function askSay(l: Theme[]): { head: string; say: string } {
  const x = l.find((t) => !TURNS.includes(t.t));
  /** 用他写的字；太长、太碎的用那样东西的名字。 */
  const own = x && flat(x.hit).replace(/[^\u4e00-\u9fff]/g, '').replace(/^我(?:的|家)?/, ''), name = x && own && own.length >= 2 && own.length <= 5 && !x.hit.includes(x.word) && !/[我他她它]|^[不没在也就把]|[不没一的了在也给就个忘吐送]$/.test(own) ? own : x?.word;
  const head = x ? (x.word.startsWith('过世的') ? `梦见${x.word}：${x.t.head}` : `梦里的「${name}」，多半说的是${aboutOf(x)}`) : '这个梦，要看你醒来是什么感觉';
  return { head, say: '同样一个梦，高兴着醒和害怕着醒，说的不是一回事。' };
}
