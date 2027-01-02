/**
 * 典籍显示的最后一道：整理时的速记、编号、套话换成给读者看的话（2026-12-25 视觉总监 20）。
 * 书稿不动；一行还是一行（检索命中、上次读到的位置都认行号），只改行里的字。cleanDoc 收尾时调用。
 */
import { toJian } from './fanti';
const HAN = '\\u3400-\\u9fff';
/** 书稿有的照繁体刻本录，有的录成简体，同一张表里混着：显示统一成简体（选了繁体的照旧整页转繁）；五音的「徵」不是「征」 */
const ODD: Record<string, string> = Object.fromEntries('髮发 鬪斗 鍊炼 汎泛 昇升 陞升 迴回 遶绕 併并 傢家 甯宁 畨番 逺远 髙高 徳德 鳯凤 恵惠 濵滨 闗关 戸户 寜宁 増增 逰游 懐怀 縁缘 邉边 菓果 羣群 牀床 呪咒 脩修 眞真 洩泄 註注 刼劫 刦劫 燄焰 鈎钩 墻墙 塚冢 湧涌 誌志 纔才 旛幡 锺钟 臟脏 朮术 麵面 硃朱 谿溪 崑昆 崙仑 慾欲 汙污 嚥咽 慄栗 脇胁 犂犁 毬球 牓榜 尅克 倣仿 兇凶 絶绝 鬭斗 啣衔 姦奸 婬淫 廐厩 繫系 氷冰 牋笺 荳豆 麹曲 麯曲 麞獐'.split(' ').map((x) => [x[0], x[1]]));
/** 港台用词的对照（登出→退出登录、按此→点击）是给界面用的，古书里「相登出人」「按此推」照字面，隔开不认 */
const APART = /登(?=[出入])|列(?=印)|按(?=此)|貼(?=上)|裝(?=置)|連(?=結)|匯(?=[出入])|預(?=設)|伺(?=服)|睡(?=房)|西(?=曆)|帳(?=[號戶])|想(?=像)|十(?=[一二]月)/g;
/** 异体字换成通行写法；单拎出来讲字形、注音的（「炤」字、（鍼，…）、音释那几行）照原样 */
const YITI = new Map('亙亘 亱夜 亾亡 佈布 係系 俛俯 倐倏 倖幸 偪逼 傚效 儘尽 冐冒 冑胄 冺泯 凴凭 刧劫 剏创 剷铲 劄札 劒剑 効效 勅敕 勑敕 卭邛 卹恤 卽即 叅参 呌叫 呑吞 咲笑 唸念 啗啖 喫吃 噉啖 噐器 圅函 坵丘 垜垛 埜野 堦阶 塟葬 塡填 塲场 塼砖 墪墩 姙妊 姪侄 婣姻 媿愧 孼孽 寃冤 寠窭 屛屏 岅坂 峩峨 崐昆 崕崖 嵗岁 嶮险 嶽岳 巖岩 帋纸 帬裙 幷并 廕荫 廸迪 廻回 彊强 徃往 徧遍 怱匆 怳恍 恠怪 恡吝 悞误 悽凄 惷蠢 愼慎 慙惭 慴慑 憇憩 懽欢 挱挲 挿插 捲卷 揔总 揹背 搆构 搥捶 搧扇 擡抬 攪搅 攷考 攺改 敺驱 斉齐 斲斫 旙幡 旣既 昬昏 暦历 朞期 朶朵 枴拐 栁柳 栢柏 栰筏 棃梨 棊棋 椀碗 楪碟 楳梅 槀槁 槨椁 槩概 檝楫 櫈凳 櫬榇 欵款 歎叹 歛敛 歩步 殭僵 毎每 毘毗 氊毡 汚污 沍冱 涖莅 淒凄 淛浙 淩凌 渕渊 湻淳 湼涅 溼湿 濬浚 濶阔 炤照 烱炯 煑煮 煖暖 煙烟 熖焰 燻熏 爕燮 爲为 牐闸 牕窗 牴抵 犇奔 猨猿 獎奖 獘弊 獸兽 琱雕 甎砖 産产 甦苏 畧略 畵画 疉叠 疎疏 疿痱 痠酸 癎痫 癡痴 皃貌 皐皋 皷鼓 盃杯 盋钵 盌碗 盪荡 眎视 睠眷 矁瞅 矦侯 砲炮 硏研 碁棋 礮炮 礶罐 祕秘 禦御 秔粳 稉粳 稾稿 穅糠 窓窗 窻窗 竝并 竢俟 竪竖 筭算 筯箸 筴策 箇个 箒帚 篛箬 簷檐 籐藤 粧妆 糉粽 紬绸 絃弦 絍纴 綉绣 綑捆 綫线 綳绷 綵彩 緐繁 緜绵 緥褓 縚绦 纍累 缾瓶 罇樽 罎坛 羇羁 羗羌 羨羡 羮羹 翫玩 耡锄 胷胸 脗吻 脣唇 臙胭 臯皋 舘馆 舩船 艷艳 艸草 苽瓜 茘荔 荅答 莾莽 菴庵 菸烟 葢盖 蔆菱 蔕蒂 蔴麻 藴蕴 蘂蕊 虀齑 虵蛇 蝨虱 蝱虻 蟁蚊 蟇蟆 蠍蝎 蠏蟹 衖弄 衞卫 袴裤 裏里 裵裴 襍杂 覈核 覔觅 覩睹 觔斤 託托 誖悖 諮咨 譁哗 讌宴 讚赞 豓艳 豘豚 貍狸 賸剩 踰逾 躰体 輓挽 輙辄 逈迥 遡溯 醖酝 銕铁 銲焊 鍼针 鎗枪 鎚锤 鎻锁 鏁锁 鐡铁 鑪炉 閙闹 閧哄 闇暗 鞵鞋 韈袜 顖囟 餅饼 餬糊 餻糕 餽馈 饑饥 駡骂 鬚须 鬨哄 鬬斗 鰕虾 鴈雁 鵰雕 鵶鸦 鷄鸡 鹵卤 麄粗 麪面 黙默 鼇鳌 鼈鳖 齎赍 齧啮 齩咬'.split(' ').map((x) => [x[0]!, x[1]!] as const));
const yiti = (l: string) => (/（音[^）]{1,4}）|[^）]切）/.test(l) ? l : l.replace(/[\u3400-\u9fff]/g, (c, i: number) => (!YITI.has(c) || (/[（「『〔]/.test(l[i - 1] ?? '') && /[」』）〕，]/.test(l[i + 1] ?? '')) ? c : YITI.get(c)!)));
/** 占位用 U+F000 以上的私用字：U+E000–U+EFFF 是 cleanDoc 的占位，撞上了每篇头一处占着的字就没了 */
const jianAll = (l: string) => yiti(toJian(l.replace(/徵/g, '\uF8FE').replace(APART, '$&\uF8FF')).replace(/\uF8FF/g, '').replace(/\uF8FE/g, '徵').replace(/[髮鬪鍊汎昇陞迴遶併傢甯畨逺髙徳鳯恵濵闗戸寜増逰懐縁邉菓羣牀呪脩眞洩註刼刦燄鈎墻塚湧誌纔旛锺臟朮麵硃谿崑崙慾汙嚥慄脇犂毬牓尅倣兇絶鬭啣姦婬廐繫氷牋荳麹麯麞]/g, (c) => ODD[c]).replace(/(曝|却还)乾|阴乾(?=为|、曝)|乾(?=鱼|肉|洁|地黄)/g, (m) => m.replace('乾', '干')).replace(/([接对随向依照看跟挨靠朝沿顺])著(?![作书者名录述])/g, '$1着'));
/** 起名书里的简繁对照（国（國）、龔→龚、繁体龔）：两边写法不同才有意思，这两个字照原样 */
const PAIR = /([\u3400-\u9fff])((?:[（(〔→＝]|→ |写成|按「)[\u3400-\u9fff](?:[〕、]?[〔、]?[\u3400-\u9fff](?! ?→))*)|((?:繁[体體]字?(?:[是作为為]|写作)?|（似)「?)([\u3400-\u9fff])/g;
export function jian(l: string): string {
  const keep: string[] = [];
  const put = (c: string) => String.fromCharCode(0xF000 + keep.push(c) - 1);
  const s = l.replace(PAIR, (all: string, a: string, rest: string, h: string, c: string) => (h ? h + put(c) : [...rest].some((b) => b !== a && jianAll(a) === jianAll(b)) ? [a, ...rest].map((b) => (jianAll(b) === jianAll(a) ? put(b) : b)).join('') : all));
  return keep.length ? jianAll(s).replace(/[\uF000-\uF7FF]/g, (c) => keep[c.charCodeAt(0) - 0xF000]) : jianAll(l);
}
/** 干支、方位、五行、数字一类的对应（子→亥、申子辰→巽、初一→乾），照表看更清楚，留着箭头 */
const SHORT = /^[\s\d一二三四五六七八九十初正廿卅甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥乾坤震巽坎離离艮兌兑中宫宮东東西南北春夏秋冬金木水火土年月日时時、＋+*]*$/;
const GZ = /[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/;
/** 整理时替每张表套的查法，和同一节里的「怎么查」说的是一件事 */
const STOCK = /^查法：(?:每行一条|一行一|上行是|先在左栏找|先找左栏的)[^。]*。/;

/** 一小段（两头是标点）里只有一个箭头、一个等号的：「子月→福寿延」→「子月：福寿延」，「父亲＝年干」→「父亲是年干」 */
function clause(s: string, colon: boolean, after = '', pairs = false): string {
  const ar = s.split('→');
  if (ar.length === 2) {
    const [a, b] = [ar[0].trimEnd(), ar[1].trimStart()];
    if (!/[\u3400-\u9fff]/.test(b)) return s;
    if (!a.replace(/[\s*\-+>|]/g, '')) // 前面没有话：「（→父早亡）」去掉箭头；接在括号、引号后面的，后面是一句话才换成冒号，是干支、方位的留着
      return !/[）」』》〕]/.test(after) ? ar[0] + b : SHORT.test(b.slice(0, 2)) ? s : `${ar[0].trimEnd()}${colon ? '，' : '：'}${b}`;
    if (GZ.test(a.slice(-1)) && GZ.test(b[0])) return s; // 「寅→丑十二位」前后都是干支：是从哪到哪
    if (/[=＝≡]/.test(s) || !new RegExp(`[${HAN}*]$`).test(a) || (SHORT.test(b) && b.replace(/[\s*]/g, '').length < 4) || (SHORT.test(a.replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')) && SHORT.test(b))) return s;
    // pairs（冒号后面一连几对）留着箭头：「对照：笋尖→贪，方峰→巨」换成逗号就分不清谁对谁；「斗十五度→十三少度」是从哪到哪
    return pairs || /[度日时時里步]$/.test(a) && a.slice(-1) === b.replace(/[（(].*/, '').trim().slice(-1) ? s : `${a}${colon ? '，' : '：'}${b}`;
  }
  const eq = s.split(/[=＝]/);
  if (eq.length === 2 && !/[\d×÷+＋−－%≡≈→k]/.test(s)) {
    const [a, b] = [eq[0].trimEnd(), eq[1].trimStart()];
    if (new RegExp(`[${HAN}」』*]$`).test(a) && new RegExp(`^[${HAN}「『《*]`).test(b)) return `${a.replace(/([天地]盘) (?=[年月日时]干)/, '$1的')}${/^(?:是|为|即)/.test(b) ? '，' : '是'}${b}`;
  }
  return s;
}
/** 行里的代码、公式不动；按标点分成小段，前面（同一句里）已有冒号的改用逗号 */
function plainLine(l: string): string {
  if (!/[→=＝]/.test(l)) return l;
  let colon = false;
  return l.split(/(`[^`]*`|[。；;，、：:（）()〔〕「」『』《》|]|<br>)/).map((x, i, all) => {
    if (i % 2) { colon = /[：:]/.test(x) || (colon && !/[。；;|]|<br>/.test(x)); return x; }
    if (/^[：:]$/.test(all[i - 1] ?? '') && x.startsWith('→')) return x.slice(1).trimStart();
    const stop = (y: string) => /^(?:[。；;|]|<br>)$/.test(y), end = all.findIndex((y, j) => j > i && stop(y)), from = all.reduce((k, y, j) => (j < i && stop(y) ? j : k), -1);
    if (/[=＝]/.test(x) && /[×÷＋]|[\s）]−\s/.test(all.slice(from + 1, end < 0 ? undefined : end).join(''))) return x; // 整句是算式（「行定度（缩历再加半岁周）＋ 冬至时……」），等号留着
    return clause(x, colon, all[i - 1], colon && all.slice(from + 1, end < 0 ? undefined : end).filter((y) => y.includes('→')).length > 1);
  }).join('');
}

/** 上面已有「怎么查」的表，录表时再套一遍的「按「月」查行。例如月「正月」，……」 */
const LOOK = /按「[^」]*」查行(?:，再看各栏)?。(?:例如[^。]*。)?/g;
/** 一页里每张表后面都跟着说的几句，头一回说过就不再说：平常人用不上、以「选日子」为准、不动工不用管 */
const AGAIN = [
  /^(?:(?:这张表是古人的说法，)?(?:当作传统文化|当作老说法)?(?:只作(?:个)?(?:文化|民俗)?了解|只作参考|参考即可|当参考|看懂意思即可|看懂即可|了解即可)(?:即可)?(?:，(?:不必|不用)(?:自己推|照着办事|照着做))?|(?:普通|一般|平常)人(?:一般)?用不(?:上|到|着)|只作推算底子|(?:这)?只是旧说)[。]$/,
  /^$/, // 以「选日子」为准的，见 PICK
  /^(?:只在要动工的那一边才有关系(?:，不动工不用理会)?|不动工不用理会|不动工就不用理会)。$/,
];
/** 「……；这只是这一本书的说法，挑日子请以「选日子」页的结论为准」：头一回留着，再说就去掉这半句 */
const PICK = /[；，。]?\s*(?:(?:但|不过)?这(?:些)?(?:都)?(?:只|也只)?是[^；，。]{0,14}(?:说法|讲法|推法|参考|步)[；，。])?(?:各书(?:讲法|说法)?不尽相同[；，。])?(?:只作(?:了解|参考)[；，。])?(?:[^；，。「」：:]{0,16}[，]?请以|[^；，。「」：:]{0,5}(?:挑|选)[^；，。]{0,10}日子[，]?以)「选日子」[^；。]{0,18}为准/g;
function once(l: string, said: Set<number>): string {
  if (l.startsWith('|')) return l;
  const was = l;
  l = l.replace(PICK, (x) => { if (said.has(9)) return ''; said.add(9); return x; }).replace(/(查到(?:以|之)?后(?:\*\*)?[：:](?:\*\*)?\s*)[。；，]\s*/, '$1').replace(/^(\s*(?:[-*+>]\s+)?)[。；，]\s*/, '$1');
  if (l !== was) l = l.replace(/\s*(?:[-*+>]\s+)?(?:\*\*)?(?:查到(?:以|之)?后|要注意)(?:\*\*)?[：:](?:\*\*)?\s*[。；，]?\s*$/, ''); // 只剩「要注意：。」的，标签一起去掉
  if (/^\s*[-*+>]?\s*(?:\*\*)?查到(?:以|之)?后(?:\*\*)?[：:](?:\*\*)?\s*$/.test(l)) return '';
  const m = /^(.*?查到(?:以|之)?后(?:\*\*)?[：:](?:\*\*)?\s*)?(.*)$/.exec(l)!;
  const rest = (m[2].match(/[^。]*。|[^。]+$/g) ?? []).filter((x) => { const k = x.length > 3 ? AGAIN.findIndex((r) => r.test(x.trim())) : -1; if (k < 0) return true; if (said.has(k)) return false; said.add(k); return true; }).join('');
  if (rest === m[2]) return l;
  if (rest.trim()) return (m[1] ?? '') + rest;
  return m[1] ? m[1].replace(/\s*(?:[-*+>]\s+)?(?:\*\*)?查到(?:以|之)?后(?:\*\*)?[：:](?:\*\*)?\s*$/, '') : '';
}

/** 去掉页码后剩的空格、残页码、整理用的记号和速记。改句表的「原句」也先过这一道再去找（server/knowledge.ts），所以同一句过两遍要一样。 */
export const gap = (l: string) => l
    .replace(/(^|.)([据与见依在和同从由及按于；，、。：（]) (?=[\u4e00-\u9fff「『《])/g, (all: string, x: string, y: string) => (x === ' ' && /[\u4e00-\u9fff]/.test(y) ? all : x + y)) // 「 从 翁」前后都空着的是一个个列的字
    .replace(/》 (?=[\u4e00-\u9fff])/g, '》')
    .replace(/([\u4e00-\u9fff]) (?=《)/g, '$1')
    .replace(/ ?(快速眼动(?:睡眠)?) ?/g, '$1')
    .replace(/(》?卷[一二三四五六七八九十]+) \d{2,3}(?:[–-]\d{2,3})?(?= |$|[；，。])/g, '$1')
    .replace(/（(?:接上页?|接上文|开始|续|续完|摘要|记要旨)）/g, '')
    .replace(/^(\s*(?:[-*]\s+)?)要点：(?=.)/, '$1').replace(/图注：/g, '').replace(/段末赋句(?=「)/g, '赋里说').replace(/（□）/g, '').replace(/口径/g, '取法').replace(/(也写作)?灸退/g, (m, a) => (a ? m : '炙退')).replace(/文如此/g, '书里就这样写')
    .replace(/全书未见/g, '全书没有').replace(/(读|阴阳)?本?书未(?=[\u4e00-\u9fff])/g, (m, a) => (a ? m : '书里没')).replace(/([与同见]) 例 ?(?=\d)/g, '$1例 ').replace(/\*{0,2}【?择日交叉】?\*{0,2}(?:（[^（）]*）)?[，。]?/g, '')
    .replace(/》\s?[一二三四五六七八九十]+\.\d+(?:\.\d+)?/g, '》').replace(/》释义 ?\d+(?:[–-]\d+)?/g, '》').replace(/》(?:、\d{3,}(?:[–-]\d+)?)+/g, '》')
    .replace(/[（(]页\d+[^（）()]*[)）]/g, '').replace(/[，；]?页\d{3}(?=\s|$)/g, '').replace(/页\d{3}/g, '').replace(/钟按：/g, '钟氏按：').replace(/\(按推算为([^()]*)\)/g, '（应作$1）').replace(/(^|[^「]) ?※ ?/g, '$1').replace(/（推定）/g, '（推算）')
    .replace(/^(#+ .*?)——(?:主体)?同《六壬大全》.*$/, '$1').replace(/（同《六壬大全》[^（）]*）/g, '').replace(/《六壬大全》未见/g, '《六壬大全》里没有')
    .replace(/^(#+ )[一二三四五六七八九十〇]+、(?=第\s?[一二三四五六七八九十\d]+\s?[章节篇层])/, '$1').replace(/^(#+ )([一二三四五六七八九十〇]+)、([一二三四五六七八九十]+)[ 、](?=\S)/, (_: string, h: string, x: string, y: string) => (x.length > 1 && y.length > 1 ? `${h}${x}和${y}、` : `${h}${y}、`)).replace(/^#+ 正文$/, '').replace(/^(\s*(?:[-*]\s+)?)本卷 ?\d+ ?条.*$/, '').replace(/本卷归类：/g, '这一卷讲的是：')
    .replace(/^(?:\s*[-*]\s+)?篇目注[：「][^，；：（）]*[」。]$/, '').replace(/^(\s*[-*]\s+)?篇目注[：「][^，；：（）」]*」?[；，]/, '$1').replace(/（篇目注「[^」]*」）/g, '').replace(/篇目注合计(?:方约|约方)/g, '全卷约有').replace(/^(\s*(?:[-*]\s+)?)卷旨：/, '$1').replace(/^\s*- 补：$/, '').replace(/^(\s*- )补：/, '$1').replace(/^- \*\*(逐月[^*]{0,8}吉日)\*\*。?$/, '- 书里另有「$1」的表。').replace(/罗喉/g, '罗睺').replace(/诗例层/g, '诗诀').replace(/吉日(\*\*)?：12 个月表[。；，，]?\s*(?:表尾)?(?=已避)/g, '吉日$1：所列日子').replace(/吉日(\*\*)?：12 个月表/g, '吉日$1：书里按月列了表').replace(/〔简释〕简释(?=[：以])/g, '〔简释〕').replace(/^(\s*[-*] )简释所指：/, '$1方位查：').replace(/[，；]两说并存(?=[。；）)])/g, '').replace(/【(?:婚|气色|五行|部位)[^】]{0,12}】/g, '');

/** 起名书的《简化字总表》《异体字整理表》：稿子本来就是简体写的，里头的繁体字都是有意写的，只把〔〕前面的正体换成简体 */
const heads = (l: string) => l.replace(/[\u3400-\u9fff](?=〔)/g, jianAll);
export function dianjiPlain(out: string[], fan = false, pairs = false): void {
  let fenced = false, asked = false;
  const said = new Set<number>();
  const names = new Map<string, string>(); // 去掉的编号 → 那一节的名字：正文里「见 2.4」「见第 3 节」改说名字
  for (let i = 0; i < out.length; i++) {
    if (out[i].startsWith('```')) fenced = !fenced;
    if (!out[i].trim()) continue;
    if (!fan) out[i] = pairs ? heads(out[i]) : jian(out[i]);
    if (fenced) continue;
    let l = out[i];
    if (/^#/.test(l)) {
      asked = false;
      for (let j = i + 1; j < out.length && !/^#/.test(out[j]); j++) if (out[j].includes('怎么查')) { asked = true; break; }
      const no = /^#{1,6}\s+(\d{1,3}(?:\.\d{1,3})*)[.、．]?\s*(?!\d)([^（(：:]{2,})/.exec(l);
      if (no && !names.has(no[1])) names.set(no[1], no[2].trim());
      out[i] = gap(l).replace(/^(#{1,6}\s+)(?:\d{1,3}(?:\.\d{1,3})+[.、．]?\s+|\d{1,3}[.、．]\s*(?!\d))/, '$1')
        .replace(/（(?:始|续|[^（）]*后半|后半及按语|依《[^》]*》订补)）/g, '').replace(/按语末尾/g, '按语').replace(/结尾——(.*)删存说明/, '：$1哪些删、哪些留');
      continue;
    }
    l = l.replace(/^(>\s*)?\*\*白话说明\*\*[\s　：:]*/, '$1').replace('一段「白话说明」', '一段说明');
    // 每张表都套一遍的「表中每行以……例：查……」：上面已有一条怎么查，不再说第二遍；没有的换成人话
    l = asked ? l.replace(/表中每行以「[^」]*」起首，[^。]*各?栏列其所值。(?:例：查[^。]*。)?/, '').replace(/^(\s*(?:[-*+>]\s+)?)表中每行以「[^」]*」起首，.*$/, '').replace(STOCK, '').replace(/^例：[^。]*。$/, STOCK.test(l) ? '' : '$&')
      : /^查法：先(?:在|找)左栏/.test(l) ? '' /* 左右两栏一看就懂 */ : l.replace('上行是', '上面一行是').replace(/下行是(?:所值|各自所值)/, '下面一行是对应的内容');
    l = l.replace(/（(?:【?注：)?\s*(?:原文|书原文|按语原文)如此[^（）\u3400-\u9fff]*）|〔原文如此〕/g, '').replace(/[，；、]\s*原文如此(?:〔\?〕)?(?=[）。])/g, '').replace(/^(\s*-\s+)原文如此[，；、。]\s*/, '$1').replace(/原文如此(?:不改)?/g, '书上这样印').replace(/^\s*- 为白话，\s*为.*说明。$/, '').replace(/ 为落款残行重出。?/, '').replace('按语末尾：', '按语：').replace('评述和删存说明', '评述，说了哪些删、哪些留').replace(/(^|[。；\s])查法：/g, '$1怎么查：')
      .replace(/（[^（）]*(?:疑漏「|疑漏字|疑漏排|疑脱|后缺句断|此处不展开|见 汇总表|此处只列关系|表据)[^（）]*）/g, '');
    // 逐表目录里的「年→方」「月→日支」：按年查方位、按月查日支
    l = l.replace(/(^|\| |「)(年|月|日|季) ?→ ?(方|日支|日干|日|山向|坐山|山|向|九[宮宫]|建除|生[時时])(?= \||」|$)/g, (_, h: string, a: string, b: string) => `${h}按${a}查${b === '方' ? '方位' : b}`)
      .replace(/[“「]查法[”」]怎么对/, '「怎么查」').replace(/[“「]查法[”」]/, '「怎么查」');
    l = gap(l);
    if (asked) l = l.replace(LOOK, '');
    out[i] = plainLine(once(l, said));
  }
  if (!names.size) return;
  for (let i = 0; i < out.length; i++)
    if (/[见見参同详詳]\s*(?:第\s*)?\d/.test(out[i]))
      out[i] = out[i].replace(/([见見参同详詳]\s*)(第\s*)?(\d{1,3}(?:\.\d{1,3})*(?:[、，和]\s*\d{1,3}\.\d{1,3})*)(\s*节)?(?![\d%°度])(?: (?=[\u4e00-\u9fff]))?/g, (all: string, see: string, di: string | undefined, nos: string, jie: string | undefined) => {
        const to = nos.split(/[、，和]\s*/).map((n) => names.get(n));
        return to.every(Boolean) && (nos.includes('.') || (di && jie)) ? `${see.trimEnd()}${to.map((t) => `「${t}」`).join('')}` : all;
      });
}
