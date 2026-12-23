/**
 * 今天对你（D-0040 第二节第 1 条、第六节）：填了生日的，每天四件小事——和人、办事、花钱、出门，各一个词（顺／照常／缓一缓）加半句话。
 * 只出自《宿曜经》卷上、卷下（docs/knowledge/tianwen/B056-宿曜经.md 五节三九秘宿、四节二十七宿、六节七曜、八节禁闭；
 * 数据 docs/sources/data/B056-tables.json、B056-27xiu.json、B056-qilei.json）。每一条的 q 是原文（简体），tests/round11-forme.test.ts 逐条对回数据。
 * 先看这天落在本人三九的哪一位（只管自己的，27 天一轮）；这一位没说到的事，再看当天值日的宿和星期（七曜）；都没说到老实写「照常」。
 * 再用当天黄历过一遍：黄历说忌的不说顺；黄历说吉、书里说不宜的，照实写「两种说法」。不打分、不排名，不写财运桃花，不用「运」字。
 */
import type { EventId } from './almanacShared';
import { CHONG, dayGz } from './ganzhi';
import { GAY } from './homeSay';
import { birthGz } from './lichun';
import { nearBest, nearSay, shortDay, yearEnd } from './nearBest';
import { dayFor, lunarOf, personOf, yaoOf } from './suyao';

export type Kind = 'ren' | 'shi' | 'qian' | 'men';
export type Word = '顺' | '照常' | '缓一缓';
export type Tiers = Partial<Record<EventId, string>>;
export const KINDS: Kind[] = ['ren', 'shi', 'qian', 'men'];
export const KIND_NAME: Record<Kind, string> = { ren: '和人', shi: '办事', qian: '花钱', men: '出门' };
/** 黄历这天忌摆酒、签约开业的，这里只指平常的事，名字就这么写。 */
const SMALL_NAME: Record<Kind, string> = { ren: '平常见面', shi: '日常办事', qian: '日常花钱', men: '出门' };
/** 要向黄历要等级的几件事（services/forMe.ts 一次取齐，不超过接口的 16 件）。 */
export const FOR_ME_EVENTS: EventId[] = ['yanke', 'qiyue', 'kaiye', 'banjia', 'chuxing', 'titou', 'ruxue', 'shangshu', 'shoucai', 'maifang', 'caiyi', 'dinghun'];

/** 一句；带事项的，黄历这天忌那件事就不用这句。大：大事另挑的日子不说「长久」「开头」。出门只说近处，出远门看黄历的等级，这里一句不提（N06-1、N12-4）；不说「隔天」「改天」，要挪到哪天首句另说（N23-6）。 */
type S = string | [string, EventId | '大'];
type Vol = '卷上' | '卷下';
/** but：同一天卷下另有一句限制的原文（女、娄、鬼、轸不往某方走）。 */
export interface Say { w: 1 | -1 | 0; vol: Vol; q: string; s: S[]; but?: string }
const yi = (vol: Vol, q: string, ...s: S[]): Say => ({ w: 1, vol, q, s });
const ji = (vol: Vol, q: string, ...s: S[]): Say => ({ w: -1, vol, q, s });
const both = (vol: Vol, q: string, ...s: S[]): Say => ({ w: 0, vol, q, s });
type Row = Partial<Record<Kind, Say>>;

const BUYI = '不宜远行、出入迁移、买卖';
/** 三九各位。荣衰安危成坏友亲 27 天里各来三回（一九、二九、三九），三句轮着说。 */
export const POS_SAY: Record<string, Row> = {
  命: { shi: ji('卷上', '不宜举动百事', '大事不赶今天，手头的照做', '大事往后放，小事照办', '不急着拿主意，先想想'), qian: ji('卷上', '不宜举动百事', '大件先放进购物车', '大件先看看，不急下单', '只买今天要用的'), men: ji('卷下', '不得进路', '少跑一趟也行', '近处走走就好', '不赶时间，慢慢走') },
  胎: { shi: ji('卷上', '不宜举动百事', '不开新摊子，收收尾就好', '新的先别起头，收收尾', '没做完的，先做完'), qian: ji('卷上', '不宜举动百事', '只买日常要用的', '要紧的买，别的等等', '零花照旧，大件先看看'), men: ji('卷下', '不得进路', '就近办，不绕路', '附近走走就好', '能顺路的一起办') },
  业: { shi: both('卷上', '所作皆吉祥', '两种说法：上卷说样样顺，下卷说难办成') },
  荣: {
    ren: yi('卷下', '见大人', '见长辈、见领导都合适', '平时难约的人，今天去见', '想请教谁，今天开口'),
    shi: yi('卷下', '上书进献', ['该交的材料，今天交', 'shangshu'], '找领导谈事，今天开口', '该汇报的，今天汇报'),
    qian: yi('卷下', '兴营买卖、裁著新衣', '想买的，今天买合适', ['添件新衣服正好', 'caiyi'], ['谈价钱的事，今天谈', 'qiyue']),
  },
  衰: {
    shi: ji('卷下', '唯宜解除诸恶、疗病', '慢半拍，先把手头的做好', '要紧的事先放一放', '不抢进度，稳着点来'),
    qian: ji('卷上', BUYI, '大件再想想', '先比比价，不急着付钱', '只买要用的'),
    men: ji('卷上', BUYI, '不急着往外跑', '周边转转就好', '路上慢一点，不赶'),
  },
  安: {
    shi: yi('卷上', '修园宅卧具', '收拾屋子、换换床单正好', '家里拖着的小活，今天做', '把住的地方弄舒服点'),
    men: yi('卷上', '移动远行', '想去哪，今天去', '跑腿办事，今天正好', '出去转转，今天合适'),
  },
  危: {
    ren: yi('卷上', '结交婚姻、欢会宴聚吉', ['约人吃顿饭正好', 'yanke'], ['凑个局，聚一聚', 'yanke'], '新认识的人，多聊两句', '见个面、喝杯茶正好'),
    qian: ji('卷上', BUYI, '看中的先收藏', '大额的先不付', '今天只看不买'),
    men: ji('卷上', BUYI, '约在家附近见', '不奔波，近处走走', '少绕一圈也行'),
  },
  成: { shi: yi('卷上', '修学问道', '看书、听课，今天正好', ['想学的，今天开个头', 'ruxue'], '想学的小本事，今天练练', '想弄懂的事，今天去问') },
  坏: {
    ren: ji('卷下', '余并不堪', '要紧的话，想好再说', '先听着，别急着表态', '少聚一场，清静一天'),
    shi: ji('卷下', '余并不堪', '只做手头的', '急事也慢慢来', '先不拍板，再想想'),
    qian: ji('卷上', BUYI, '付钱之前多看一遍', '大单子先放着', '不急用的先不买'),
    men: ji('卷上', BUYI, '没急事不多跑', '早去早回就好', '路上留点时间，不赶'),
  },
  友: { ren: yi('卷上', '结交朋友大吉', '约老朋友，今天正好', '约朋友出来坐坐', '有阵子没聊的，发个消息') },
  亲: { ren: yi('卷下', '定婚姻、欢宴聚会吉', ['约会、见家长都合适', 'dinghun'], '想见的人，今天去见', ['叫上朋友热闹一下', 'yanke'], '和家里人好好说说话') },
};
/** 值日宿（27 天一轮，人人一样）。安重四宿（毕翼斗壁）忌远行见 B056-qilei.json；女、娄、鬼、轸不往某方走见 tables.json 禁闭。 */
export const XIU_SAY: Record<string, Row> = {
  角: { shi: yi('卷下', '歌舞咏唱伎艺', '手上的本事，今天练一练'), qian: yi('卷下', '取杂色衣', ['挑件花衣服正好', 'caiyi']), men: yi('卷下', '进路', '出去转转正好') },
  亢: { ren: yi('卷上', '结交', '新认识的人，聊一聊'), shi: yi('卷上', '教击鼓', '学过的本事，今天练练手'), men: ji('卷下', '自行动', '少跑一趟，近处就好', '没事少跑腿，近处走', '顺路的一次办完') },
  氐: { shi: ji('卷下', '诸有大为作事', '大动作先放放，小事照做', '只做小的，大的再等等'), men: ji('卷上', '起动房舍车马之事', '车少动，近处走走', '少开车，多走几步路') },
  房: { ren: yi('卷下', '结朋友', '约朋友、说喜事都合适'), shi: yi('卷下', '学艺', '想学的手艺，今天试试') },
  心: { shi: both('卷上', '严服升位', '两种说法：上卷宜见领导，下卷说先别忙'), qian: ji('卷上', '出财', '往外掏的钱，缓一缓', '先攒着，不急着花') },
  尾: { shi: yi('卷上', '种树', '给家里添盆绿植') },
  箕: { shi: yi('卷上', '修园圃', '打理花草、收拾阳台') },
  斗: { shi: yi('卷上', '安久之事', ['长久打算的事，今天开头', '大'], '往后的打算，先写下来'), qian: yi('卷上', '著新衣', ['换身新衣服正好', 'caiyi']), men: ji('卷上', '远行', '近处逛逛就好', '附近照走，不赶') },
  女: { ren: yi('卷下', '供养尊者诸天父母贵胜', '给爸妈发个消息'), shi: yi('卷上', '学伎能', '学样新本事，今天开头'), men: both('卷下', '不得向东行', '往东的缓缓，别处照走', '别往东走，别处照常') },
  虚: { shi: yi('卷上', '学问', '查资料、看书正好'), qian: yi('卷下', '作商业', ['做买卖、谈价钱正好', 'qiyue']) },
  危: { qian: ji('卷下', '出财', ['收钱可以，往外花缓一缓', 'shoucai'], '今天多进少出', '要花大钱的，先想想'), men: yi('卷上', '商人出行', '外头的事，今天去跑', '跑腿、见人，今天正好') },
  室: { shi: ji('卷下', '诸事并不宜作', '只做手头的，别开新头', '新的先不碰，收收尾') },
  壁: { ren: yi('卷下', '嫁娶婚姻喜善事', '家里的喜事，今天说'), qian: yi('卷下', '取衣取财', ['看中的衣服，今天买', 'caiyi']), men: ji('卷上', '南行', '往南的缓缓，别处照走', '别往南走，别处照常') },
  奎: { shi: yi('卷上', '造仓库', '收纳、理储物间正好'), qian: yi('卷下', '取珍宝', '想买件好的，今天去挑'), men: yi('卷上', '出行', '想逛哪，今天去', '出去转转，今天正好') },
  娄: { shi: yi('卷上', '急速之事', '赶着要的事，今天办'), qian: yi('卷下', '出卖', ['闲置的东西，今天挂出去', 'shoucai']), men: both('卷下', '不得向南行', '往南的缓缓，别处照走', '别往南走，别处照常') },
  胃: { shi: yi('卷上', '公事', '跑窗口办证，今天去') },
  昴: { shi: yi('卷上', '火作煎煮', '下厨做顿热乎的'), qian: yi('卷下', '卖物', ['旧东西，今天拿去卖', 'shoucai']), men: ji('卷下', '远行道路', '家附近转转就好', '楼下走走就好') },
  毕: { shi: yi('卷上', '诸安久之事', ['要长久做的事，今天起头', '大'], '想长久做的，先列个单子'), qian: ji('卷上', '放债', '别往外借钱，大件也缓缓', '借钱的事先推一推'), men: ji('卷上', '远行', '近处照走，不赶', '近的随意，不绕路') },
  觜: { ren: yi('卷下', '作喜乐', '找朋友乐一乐'), shi: yi('卷上', '床帐家具', '布置房间、装家具正好') },
  井: { ren: yi('卷上', '惠施贫穷', '能帮谁，今天帮一把'), shi: yi('卷上', '凡有所作必得成就', '老想做的事，今天动手'), qian: yi('卷上', '纳财', ['该收的钱，今天去要', 'shoucai']) },
  鬼: { shi: yi('卷上', '作百事', '攒着的小事，今天一起办'), men: { ...yi('卷下', '远行进路', '出门合适，只是别往西', '出门正好，别往西就行'), but: '不得向西行' } },
  柳: { shi: yi('卷上', '刚猛断决', ['拖着没定的，今天拍板', '大'], '拖着的小事，今天定下来') },
  星: { shi: yi('卷上', '修宅舍', '家里坏了的，今天修一修') },
  张: { ren: yi('卷上', '喜庆事', '有喜事，今天告诉大家'), qian: yi('卷上', '作新衣', ['做件新衣服正好', 'caiyi']) },
  翼: { shi: yi('卷上', '所作皆吉', '想做的小事，今天开个头'), qian: yi('卷下', '商业', ['做买卖、谈价钱正好', 'qiyue']), men: ji('卷上', '远行', '附近走走就好', '短的照跑，不赶') },
  轸: { shi: yi('卷上', '学艺业', '练手艺、学东西正好'), men: { ...yi('卷上', '远行外国', '出门合适，只是别往北', '出门正好，别往北就行'), but: '不得向北行' } },
};
/** 七曜，就是星期（0＝星期日，日曜）。每周一回，三句隔周换着说。 */
export const YAO_SAY: Row[] = [
  { ren: yi('卷下', '见大人', '约老师、前辈见一面', '请教前辈，今天正好', '给老师、长辈打个电话'), shi: yi('卷上', '入学', '看看书、学点东西', '想学的，先翻一翻', '找个视频，学点新的'), men: yi('卷上', '远行', '出去走走正好', '去公园、商场逛逛', '想去的店，今天去') },
  { ren: ji('卷上', '结交', '新朋友不急着深交', '少应酬，一个人也好', '认识新人的局，先不去'), shi: yi('卷上', '造家具', '收拾房间、装家具', '修修桌椅柜子', '家里的小活，今天做'), qian: yi('卷上', '买卖财物', '家里缺的，今天补齐', '要买的，今天买', '换季的东西，今天添') },
  { ren: ji('卷下', '结交', '生人不急着熟', '新朋友，慢慢来', '不凑热闹，熟人照常'), shi: yi('卷上', '种莳', '浇浇花、种点东西', '给绿植换个盆', '种点花草'), qian: ji('卷上', '出财', '大额的钱别急着付', '先不往外掏钱', '账单看清再付') },
  { shi: yi('卷上', '学工巧伎能', '练练手、学门手艺', '不会的，今天搞明白', ['上课、培训正好', 'ruxue']), qian: yi('卷下', '收债', ['该报销的，今天报', 'shoucai'], ['该要的钱，今天开口', 'shoucai'], ['和人把账算清', 'shoucai']), men: yi('卷上', '出行', '出趟门正好', '外出跑腿，今天去', '想去的地方，今天去') },
  { ren: yi('卷上', '结交', '约人见面正好', '认识新朋友，今天合适', '想熟起来的人，多走动'), shi: yi('卷上', '求善知识', '拿不准的，问问懂行的', '不懂的事，今天问明白', '看书、听课正好'), qian: yi('卷上', '著新衣', ['添件新衣服', 'caiyi'], ['换身新衣服', 'caiyi'], ['新衣服，今天去试', 'caiyi']) },
  { ren: yi('卷下', '结交友会朋流', '约个朋友见一面', ['约朋友聚一聚', 'yanke'], '老同学、老同事约一约'), shi: yi('卷上', '见大人官长', '找领导谈事正好', '要人点头的，今天去找', '见客户、见上级'), qian: yi('卷下', '著新衣冠带', ['买身新衣服', 'caiyi'], ['挑顶帽子、配条腰带', 'caiyi'], ['添件新外套', 'caiyi']) },
  { ren: ji('卷下', '作喜乐', '不凑热闹，安静待着', '小聚就好，不闹太晚', '一个人也自在'), shi: yi('卷上', '修园圃', '打理花草、收拾院子', '阳台、院子理一理', '花花草草，今天收拾'), qian: yi('卷上', '买卖田地弓马', ['看房、看车正好', 'maifang'], ['大件先去看看', 'qiyue'], ['车和房，今天去问问', 'maifang']), men: ji('卷上', '出行', '市里玩照常，不赶', '附近逛逛就好', '周边走走就好') },
];

/**
 * 平常的话：书里没说到、两种说法、黄历这天忌那件事、只说照常的，都从这里取。每样十五句，照日子轮：两周内不见同一句（N04-9），隔 28 天也不是同一句（十四句正好轮回来，N06-4）；
 * 顺、照常都说得通，不带修搬、玩乐、上下班的字眼（怀着的、有忌日的、开店的也用它）。
 */
const PLAIN: Record<Kind, string[]> = {
  ren: ['想见谁就见谁', '打个电话，聊几句', '约不约都自在', '有约就去，没约就算', '平常来往照旧', '没看的消息回一回', '问问老朋友近况', '和身边人吃顿饭', '有话好好说', '谢谢帮过你的人', '听听别人怎么说', '答应人的事记着办', '看到有意思的，转给朋友', '给家里发个消息', '见面准时一点就好'],
  shi: ['手头的小事照做', '理理桌面，收收尾', '照计划一件件来', '拖着的小事做一件', '先做最要紧的那件', '列个单子，做完划掉', '按自己的步子来', '把待办的记一记', '手机相册清一清', '平常的事照常办', '做完一件再做下一件', '证件、单据归归类', '家里的小事顺手做', '不急的往后排一排', '不懂的，搜一搜再做'],
  qian: ['日常要用的照买', '吃的用的照常买', '该用的照用', '平常开销照旧', '小东西照买', '花钱按平时的来', '缺什么补什么', '记一记这周花销', '不用的会员退一退', '付钱前看一眼单子', '快用完的先补上', '水电话费顺手交了', '比一比价再买', '零碎的一次买齐', '外卖、奶茶照常点'],
  men: ['想出门就出门', '平常怎么走就怎么走', '出去走走透透气', '近处走动照旧', '平常出门照常', '附近走一走', '出门办事照常', '饭后下楼走走', '下楼走两圈', '出门前看看天气', '换条路走走', '不赶点，慢慢走', '该跑的腿照跑', '走路、坐车都照常', '带上耳机走一走'],
};
/** 书里那几句不够三句的（隔 27 天又是它）、黄历这天忌它说的那件事的，从这里补：顺的配顺的话，不配「先看家里有没有」（N17-8）。也是每样十五句，照日子轮。 */
const SHUN: Record<Kind, string[]> = {
  ren: ['想见的人，今天约', '有话今天当面说', '要人帮忙的，今天开口', '久没联系的，问声好', '见面聊，比打字好', '谈得来的，多聊几句', '想道谢的，今天说', '发个消息，约个时间', '想认识的人，先打招呼', '一起吃个饭正好', '好消息，今天告诉大家', '误会的事，今天说开', '想请教的，今天问', '朋友叫你，去一趟', '合得来的，今天多聊'],
  shi: ['拖着的小事，今天办', '该定的小事，今天定', '排在后面的，今天做', '卡住的事，今天再试', '要问的，今天问清楚', '该回的，今天都回了', '想试的，今天试一试', '小目标，今天做完一个', '约时间的事，今天约', '要填的表，今天填好', '想学的，今天看一节', '积着的消息，今天回完', '要交的，今天交上去', '想了很久的，动手做', '一口气做完，正好'],
  qian: ['看中的可以下单', '购物车里的，可以付', '想买的，今天买', '缺的东西，今天补齐', '价钱合适就买', '该交的钱，今天交了', '比好价的，今天下单', '想吃的，今天去吃', '该充的，今天充上', '要送人的，今天挑好', '要续的会员，今天续', '看好的那件，可以买', '该退的，今天去退', '账单，今天一次结清', '想换的小东西，今天换'],
  men: ['出去转转正好', '该跑的，今天跑一趟', '约在外面见，正好', '没去过的店，去看看', '饭后出去走一圈', '想去的地方，今天去', '外头的事，今天去办', '出去吃一顿正好', '要取的，今天去取', '出去晒晒太阳', '换条新路走走', '想看的展，今天去', '顺路办两件，正好', '去公园走走正好', '出去坐坐，换个心情'],
};
const HUAN: Record<Kind, string[]> = {
  ren: ['不急着答应别人', '话到嘴边，先想想', '人多的局，能推就推', '先听着，不争对错', '群里的话，慢点接', '不熟的，客气点就好', '今天多听少说', '想吵的，先放一放', '答应之前，先看日程', '不想去的，直说就好', '别人的事，少出主意', '气头上的话，先不发', '误会的事，先别急着辩', '借钱的话，先不接', '一个人待着也挺好'],
  shi: ['新的先不开头', '不急的往后排', '拿主意的事，再想想', '先把手头的做完', '要签的，多看一遍', '一次只做一件', '赶不完的，先做一半', '先列单子，不急着做', '做好的，再检查一遍', '别一下答应太多', '拿不准的，先问问', '急的先做，别的放放', '照老办法来就好', '小事照做，不加新的', '发出去之前，再看看'],
  qian: ['大额的先不付', '先放着，不急着付', '看中的先记着，不急', '先看家里有没有', '优惠券不急着用掉', '贵的，多看两家', '分期的，先算清楚', '下单之前，数到十', '收藏就好，不急着买', '零花照旧，大的先放', '想换新的，再用用', '冲动的，先关掉页面', '付定金的，先问清退法', '囤货的，先看还剩多少', '请客的，量力就好'],
  men: ['近处走走，不赶路', '早点出发，慢慢走', '能顺路的一起办', '不急的，不用专门跑', '楼下走走也好', '路上慢点，看着车', '出门前，查一下路况', '人多的地方先不去', '快递、外卖送上门', '出门带把伞，稳当点', '约的时间，留点余地', '办完就回，不多绕', '坐地铁，比开车省心', '约近一点的地方', '能线上办的，先线上'],
};
/** 书里说不宜，黄历说吉。 */
const SPLIT: Partial<Record<Kind, string>> = { ren: '黄历宜请客，《宿曜经》说少应酬', shi: '黄历宜办事，《宿曜经》说缓一天', qian: '黄历宜成交，《宿曜经》说缓一天' };
/** 每件事拿黄历哪一件来对。 */
const EV: Record<Kind, EventId> = { ren: 'yanke', shi: 'qiyue', qian: 'qiyue', men: 'chuxing' };
const EV_SAY: Record<Kind, string> = { ren: '摆酒请客', shi: '签约', qian: '签约成交', men: '出远门' };
/** 黄历这天大事不宜（有一件不宜就算）：办事只指平常的事。 */
const BIG: [EventId, string][] = [['qiyue', '签约'], ['kaiye', '开业'], ['banjia', '搬家']];

const bad = (t: Tiers, e: EventId) => /凶/.test(t[e] ?? '');
/** 黄历这天是不是诸事不宜：这 12 件里 10 件以上大凶（2026-12 起 900 天，写「诸事不宜」的 119 天全在内）。和今日页「大事小事都别专门挑」不打架。 */
const shut = (t: Tiers) => FOR_ME_EVENTS.filter((e) => t[e] === '大凶').length >= 10;
const good = (t: Tiers, e: EventId) => /吉/.test(t[e] ?? '');
const at = <T,>(xs: T[], i: number) => xs[((i % xs.length) + xs.length) % xs.length];
/**
 * 轮到的第 i 句（-1 直接用补的）：书里那几句占前面的位子，不够三句、黄历这天忌它说的那件事、另一位今天已经说了的（not，N04-9），用补的那句。
 * 两卷说法不同、只说方向的没有补的，就用平常的话。no：第几天。
 */
function choose(z: Say, k: Kind, i: number, no: number, t: Tiers, plain: string, not: string[] = []): string {
  const can = (x: S) => typeof x === 'string' || (x[1] === '大' ? BIG.some(([e]) => good(t, e)) && !BIG.some(([e]) => bad(t, e)) : !bad(t, x[1]));
  const more = z.w > 0 ? SHUN[k] : z.w < 0 ? HUAN[k] : undefined;
  const x = more && i < 0 ? undefined : at<S | undefined>(more ? Array.from({ length: Math.max(4, z.s.length) }, (_, n) => z.s[n]) : z.s, i);
  const s = x && can(x) ? (typeof x === 'string' ? x : x[0]) : '';
  return s && !not.includes(shortSay(s)) ? s : more ? at(more, no) : plain;
}

export interface Item {
  kind: Kind; name: string; word: Word; say: string;
  /** 点开看：哪部书、哪一卷、哪句原文；黄历压下来的也写明。 */
  why: string;
  /** 往后几天里可以挑它：这天写「顺」，或黄历说宜、书里不反对。 */
  open: boolean;
}
export interface ForMe { date: string; birth: string; xiu: string; pos: string; items: Item[]; tiers: Tiers; /** 这天冲本人属相：不叫人挑这天（r14-E） */ chong: boolean }
const WEEK = '日一二三四五六';

/** 家里的情况：只换那半句，词和出处不动（D-0042 第二节第 3 条；domain/homeSay.ts 同一套口径）。 */
export interface Now { /** 每天那句带上好不好走的：黄历不忌出行，出门那格不说缓 */ go?: true; /** 周末：不叫人找领导、去汇报（r31-30-7） */ rest?: boolean; /** 预产期前四周 */ late?: boolean; /** 怀着孩子 */ preg?: boolean; /** 孩子没满月 */ yue?: boolean; /** 定了开业还没到 */ open?: boolean; /** 开了业的 */ shop?: boolean; /** 定了年后开工、复工的 */ again?: boolean; /** 成了家 */ wed?: boolean;
  /** 这天定好的那件事（入职、考试、手术、搬家、领证、丧事、忌日） */ fix?: { name: string; event?: EventId; sang?: boolean; /** 考完了 */ over?: true; /** 第二天才考（r06-32-3、N29d-4） */ eve?: true }; /** 忌日前后七天 */ mourn?: boolean;
  /** 这天记着要付款、还款 */ pay?: boolean;
  /** 两位里的另一位：先说的那位今天那几句，另一位同一天不重（N04-9） */ not?: string[] }
/** 坐月子（42 天）：在家带孩子、坐月子能照做的，顺不顺都说得通。 */
const YUE_SAY: Record<Kind, string[]> = {
  ren: ['想聊聊的，打个电话', '和家里人说说话', '来看宝宝的，坐坐就好', '家里人搭把手就好', '客人先不请，清静几天', '想来看的，约出月子后', '宝宝的照片发给家人', '有人问，回句都好', '累了就让人替一会儿', '带过孩子的，问问经验', '和另一半说说心里话', '给爸妈报声平安', '群里的消息慢慢回', '让家里人抱一会儿', '想清静的，手机调静音'],
  shi: ['宝宝的证件，问问要啥', '要办的列单子，交家里人', '手边的小事，慢慢来', '能交给家里人的就交', '事情先放放，歇着要紧', '不赶事，多睡一会儿', '记一记宝宝几点吃', '宝宝用的放手边', '打疫苗的日子记下来', '宝宝的小衣服叠一叠', '只做一件，做完就歇', '复查的日子记一下', '给宝宝起名慢慢想', '家务让别人先做', '宝宝的照片存一存'],
  qian: ['尿布奶粉，缺了就补', '宝宝缺的记下来买', '宝宝要用的照买', '日常开销照旧', '大件先收藏，出月子再看', '不急用的先不买', '小衣服够穿就好', '奶粉看清段数再买', '亲友给的礼记一笔', '要买的让家里人带', '宝宝长得快，别囤多', '买东西的事交给家里人', '住院的单子收一收', '先用着现成的', '湿巾、棉柔巾照买'],
  men: ['要跑的，让家里人去', '要取的，让人捎回来', '没事在家陪宝宝', '在家待着就好', '不急着出门，陪陪宝宝', '在家歇着，不往外跑', '窗边坐坐，晒晒太阳', '开窗透透气', '屋里慢慢走两步', '快递让人拿上来', '要复查的，叫人陪着', '出门的事，出月子再说', '楼下的事交给家里人', '宝宝睡了就跟着歇', '想透气的，阳台站站'],
};
/** 快生的四周（r40-新5：叫她换条路走走、约老朋友）。 */
const LATE_SAY: Record<Kind, string[]> = {
  ren: ['有人陪着就好', '和家里人对好谁送医院', '生过的朋友，问两句', '想静静的，不用见客', '给爸妈报声平安', '群里的消息慢慢回', '和另一半说说话'],
  shi: ['证件、病历放一个袋子', '待产包再看一遍', '医院的电话存一存', '夜里去医院，路线走一遍', '手上的活先交出去', '宝宝的小衣服洗一洗', '产检的日子对一遍'],
  qian: ['待产要用的，缺了就补', '宝宝缺的记下来买', '大件先放一放', '日常开销照旧', '尿布先买小包', '住院要带的钱、卡备好', '不急用的先不买'],
  men: ['附近走走，叫人陪着', '不往远处去', '累了就坐下歇歇', '出门带上手机、证件', '产检照约好的去', '在家歇着就好', '慢慢走，别赶'],
};
/** 要开店的、开了业的：逢单日办事、花钱轮着往店里说（逢双日首句说店里的，homeSay.ts shopDay）；五句轮一圈二十天（L06-H）。 */
type ShopSay = Record<'shi' | 'qian', string[]>;
const OPEN_SAY: ShopSay = {
  shi: ['开店要办的，今天去跑', '开店的单子，照着做', '店里摆什么，画张草图', '开店要问的，今天问清', '人手排一排，谁管哪样'],
  qian: ['店里要添的，今天买', '开店花的钱，记一笔', '几家的价，今天比一比', '开店预算，再对一遍', '店里日用的，照买'],
};
const SHOP_SAY: ShopSay = {
  shi: ['店里拖着的事，今天办', '想上的新品，今天试试', '店里照常，一件件来', '货架摆法，换换看', '老客提的，今天改一样'],
  qian: ['店里要补的，今天进', '店里的账，今天对一对', '进货的价，再问一家', '卖得快的，多备一点', '店里日用的，照买'],
};
const SHOP_SLOW: ShopSay = {
  shi: ['店里的新主意，先记下', '店里拍板的事，再想想', '店里不添花样，照常做', '店里大改动，先放放', '店里的事，先想想'],
  qian: ['店里大件，比比再买', '定金先不急着付', '进货先少进点', '店里的大单，先比比', '店里花大钱，先算算'],
};
/** 年后开工、复工前（N21-3）：顺、缓都说得通。 */
const GONG_SAY: ShopSay = {
  shi: ['开工要备的，列个单子', '工人哪天到，问一声', '机器先看一遍', '头一周的活，先排好', '要检修的，约人来看'],
  qian: ['开工红包，先算个数', '料还差多少，点一点', '开工饭，先问问价', '年前的账，收一收', '要换的零件，先问价'],
};
/** 开店的不说「找领导」「见上级」。 */
const JOB = /领导|上级|汇报|报销/;
/**
 * 定好的那件事当天：四格跟着它说，不说「不凑热闹」「出门缓一缓」这类反话（N01-9、N01-15）。
 * 次序照 KINDS：和人、办事、花钱、出门；没列的事用「别的」。
 */
const FIX_SAY: Partial<Record<EventId | '面试' | '面试完' | '考完' | '考前' | '丧' | '别的', [string, string, string, string]>> = {
  shangren: ['新同事，先打个招呼', '头一天，先听先记', '日常开销照旧', '早点出门，不用赶'],
  kaoshi: ['有话考完再聊', '照复习的来，沉住气', '日常开销照旧', '早点出门，证件带好'],
  考前: ['约人的事，考完再说', '再过一遍，早点睡', '只买明天要用的', '怎么去再查一眼'],
  // 考试、面试那天傍晚以后（r06-31-3）
  考完: ['找人说说话，松口气', '考完先放下，不对答案', '吃顿好的', '回去路上慢一点'],
  面试完: ['找人说说话，松口气', '面完先放下，等消息就好', '吃顿好的', '回去路上慢一点'],
  面试: ['进门先打声招呼', '照准备好的说', '日常开销照旧', '早点出门，证件带好'],
  qiuyi: ['叫家里人陪着去', '别的事先放放', '该花的照花', '照约的点去，不用赶'],
  banjia: ['叫上人搭把手', '一件件搬，不着急', '搬家要用的照买', '照定好的钟点走'],
  kaiye: ['来的客人，招呼好', '照备好的单子来', '进出的账，记一笔', '早点到店里'],
  jiaqu: ['和家里人说说喜事', '证件、东西再看一眼', '该花的照花', '照约的点去，不用赶'],
  chuxing: ['到了报声平安', '票、证件再看一眼', '路上要用的照买', '照定好的走'],
  丧: ['家里人互相照应', '照定好的来', '该花的照花', '照定好的去'],
  别的: ['该见谁见谁', '定好的事照常办', '该花的照花', '该出门就出门'],
};
/** 随手的小事当天，只有和它相干的那一格不说反话：约了饭的「和人」、剪头发的「出门」。 */
const FIX_LITTLE: Partial<Record<EventId, Kind>> = { titou: 'men', muyu: 'men', yanke: 'ren', caiyi: 'qian', xiezhen: 'ren' };
/** 怀着孩子不说的：修搬、打鼓跳舞、往远处跑（撕页写着胎神在哪、别搬别钉）。 */
const HEAVY = /修|装家具|搬|柜|储物|仓|床铺|跳舞|鼓|换个盆/;
function byHome(k: Kind, w: number, say: string, no: number, h: Now, plain: string): string {
  if (h.yue) return at(YUE_SAY[k], no);
  if (h.late) return at(LATE_SAY[k], no);
  if (say.startsWith('两')) return say;
  const shop = h.open || h.shop || h.again;
  if (shop && ((k === 'shi' && no % 4 === 1) || (k === 'qian' && no % 4 === 3))) return at((h.again ? GONG_SAY : w < 0 ? SHOP_SLOW : h.open ? OPEN_SAY : SHOP_SAY)[k], Math.floor(no / 4));
  if ((shop || h.rest) && JOB.test(say)) return plain;
  if ((h.mourn && GAY.test(say)) || (h.preg && HEAVY.test(say))) return plain;
  if (h.wed && /约会|见家长/.test(say)) return '和另一半吃顿饭';
  return say;
}

/** birth 公历生日，date 看哪天，t 这天黄历几件事的等级（和选日子同一个判定），h 家里的情况。生日在这天之后给 null。 */
export function forMe(birth: string, date: string, t: Tiers, h: Now = {}): ForMe | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth > date) return null;
  const chong = CHONG(dayGz(date)[1]) === birthGz(birth)?.[1];
  const little = h.fix?.event && FIX_LITTLE[h.fix.event];
  const fix = h.fix && !little && ((h.fix.sang ? FIX_SAY.丧 : h.fix.eve ? FIX_SAY.考前 : h.fix.over ? (/面试|见工/.test(h.fix.name) ? FIX_SAY.面试完 : FIX_SAY.考完) : /面试/.test(h.fix.name) ? FIX_SAY.面试 : h.fix.event && FIX_SAY[h.fix.event]) || FIX_SAY.别的);
  const me = personOf(birth);
  const d = dayFor(me.xiu, date);
  const no = Math.round(Date.parse(date) / 864e5);
  const moon = lunarOf(date), turn = moon.d > 27 ? -1 : Math.floor(no / 9) /* 同一位九天来一回，来一回换一句（r04-32-5）；月底和月初是同一宿，用补的 */, wk = Math.floor((no + 4) / 7);
  const ye = d.pos.name === '业'; // 两卷对「所有的事」说法相反：别的事也不说顺、不说缓
  const items = KINDS.map((k): Item => {
    const i = no + (h.not ? 7 : 0), plain = at(PLAIN[k], i);
    const own = POS_SAY[d.pos.name][k];
    const x = own ? undefined : XIU_SAY[d.xiu]?.[k], y = own ? undefined : YAO_SAY[d.week][k];
    const src: [Say, string][] = own ? [[own, `今天落在你的「${d.pos.name}」位`]] : [...(x ? [[x, `今天是${d.xiu}宿当值`] as [Say, string]] : []), ...(y ? [[y, `星期${WEEK[d.week]}是${yaoOf(d.week)}`] as [Say, string]] : [])];
    const clash = !!x && !!y && x.w * y.w < 0;
    const lead = clash ? undefined : (src.find(([z]) => z.w) ?? src[0])?.[0];
    let w: number = lead && !ye ? lead.w : 0;
    let say = clash ? `两种说法：看星宿${x!.w > 0 ? '合适' : '缓一天'}，看星期${y!.w > 0 ? '合适' : '缓一天'}` : lead && (!ye || own) ? choose(lead, k, own || lead === x ? turn : wk, i, t, plain, h.not) : `书里没说到，${plain}`;
    let why = src.map(([z, where]) => `${where}，《宿曜经》${z.vol}${own ? '说' : z.w > 0 ? '说宜' : z.w < 0 ? '说忌' : '说'}「${z.q}」${z.but ? `，卷下又说「${z.but}」` : ''}`).join('；') || '《宿曜经》卷上、卷下今天都没说到这件事';
    if (ye) {
      if (!own) say = `两卷说法相反，${plain}`;
      why = '今天落在你的「业」位，《宿曜经》卷上说「所作皆吉祥」，卷下说「所作善恶亦不成就」，两卷相反，不偏哪一边';
    } else if (d.xiu === '心' && k === 'shi' && !own) why = `今天是心宿当值，《宿曜经》卷上说宜「严服升位」，卷下说忌「营功德以外诸事」`;
    const off = bad(t, EV[k]), ok = good(t, EV[k]);
    const leafYes = ok && !clash && !ye && w >= 0 && !shut(t);
    if (!src.length && ok && !ye && k !== 'men') { say = `黄历说今天宜${EV_SAY[k]}，${plain}`; why += `；黄历这天${EV_SAY[k]}是${t[EV[k]]}`; }
    if (k === 'men' && off && w >= 0 && !clash) {
      if (lead?.w !== 0) say = plain; // 「别往南走」这类留着，话里已说清
      w = 0;
      why += '；黄历这天忌出远门';
    } else if (w < 0 && ok) {
      w = 0;
      say = SPLIT[k] ? `两种说法：${SPLIT[k]}` : plain;
      why += `；黄历这天${EV_SAY[k]}是${t[EV[k]]}`;
    }
    if (w > 0 && shut(t)) {
      w = 0;
      say = plain;
      why += '；黄历这天诸事不宜，只说照常';
    }
    if (h.go && k === 'men' && w < 0 && !bad(t, 'chuxing')) {
      w = 0;
      say = plain;
      why += '；黄历这天不忌出远门，照常走';
    }
    // 冲本人的日子只有一个说法（N03-13、L02-H）：首句说「冲你，大事另挑」，四格就不写顺，往后几天、规律页也跟着
    if (w > 0 && chong) {
      w = 0;
      say = plain;
      why += '；这天冲你的属相，只说照常';
    }
    if (h.pay && k === 'qian' && w <= 0) {
      say = '定好的付款照付，别的大件先放一放';
      if (w < 0) why += '；这天有定好要付的钱，照付';
      w = 0;
    }
    if (say.startsWith('两种说法')) say += `；${plain}`;
    // 这天有定好的事：跟着它说，不说缓
    const go = fix ? fix[KINDS.indexOf(k)] : little === k && w <= 0 ? '约好的照去' : '';
    if (go) {
      if (w < 0) why += h.fix!.eve ? `；第二天${h.fix!.name}，先顾那件` : `；这天${h.fix!.name}是定好的，照常`;
      w = h.fix!.sang ? 0 : Math.max(w, 0);
      say = go;
    }
    const big = BIG.filter(([e]) => bad(t, e)).map(([, n]) => n).join('、');
    const small = k === 'shi' ? !!big : k !== 'men' && w > 0 && off;
    if (small) why += `；按你算，这天不宜${k === 'ren' ? '摆酒请客' : k === 'qian' ? '签约成交' : big}，这里只说平常的事`;
    return { kind: k, name: small ? SMALL_NAME[k] : KIND_NAME[k], word: w > 0 ? '顺' : w < 0 ? '缓一缓' : '照常', say: go || byHome(k, w, say, no, h, w > 0 ? at(SHUN[k], i) : plain), why: `${why}。`, open: !chong && (w > 0 || leafYes) };
  });
  return { date, birth, xiu: me.xiu, pos: d.pos.name, items, tiers: t, chong };
}
/** 首屏小格里的短句，最多 11 个字；整句和原文点开看。 */
export function shortSay(s: string): string {
  if (s.startsWith('两种说法')) return s.split('；')[1]; // D-0042（L02-10、r14-7、L03-9）：先给能照做的一句，两种说法点开看
  const t = s.replace(/^(书里没说到|两卷说法相反|黄历说今天宜[^，]+)，/, '');
  return t.length <= 11 ? t : t.split('，')[0];
}
/** 今天的句子换到别的日子上说：明天、这天。 */
export const sayOn = (s: string, day: string) => (day === '今天' ? s : s.replace(/今天/g, day));
const SHORT: Record<Kind, string> = { ren: '见面', shi: '办事', qian: '花钱', men: '出门' };
/** 四件里三件以上缓一缓：黄历说吉利，首句也说自己慢半拍（N08-2）。 */
export const mostSlow = (f: ForMe) => f.items.filter((x) => x.word === '缓一缓').length >= 3;
/** 哪几件是这个词：「和人、办事」；只指平常事的写「平常见面、办事」。 */
const namesOf = (f: ForMe, w: Word) => {
  const xs = f.items.filter((x) => x.word === w);
  const small = w === '顺' && xs.some((x) => x.name !== KIND_NAME[x.kind]);
  return (small ? '平常' : '') + xs.map((x) => (small ? SHORT : KIND_NAME)[x.kind]).join('、');
};
export const allSlow = (f: ForMe) => f.items.every((x) => x.word === '缓一缓');
export const slowSay = (f: ForMe) => at(['只做手头的事，平常的照常做', '日子照平常过，不赶进度'], Number(f.date.slice(8)));
/** 只说词：「平常见面、办事顺，出门缓一缓」；照常的不说，都照常写「照平常过」。 */
export function wordsLine(f: ForMe): string {
  if (allSlow(f)) return slowSay(f);
  const a = namesOf(f, '顺'), b = namesOf(f, '缓一缓');
  return [a && `${a}顺`, b && `${b}缓一缓`].filter(Boolean).join('，') || '照平常过';
}
/**
 * 一句话：首页、分享图、小组件引用的都是这一句（day：今天、明天、12月24日）。
 * 四件全是「缓一缓」的，写上班、买菜照常，不光说缓。
 */
export function forMeLine(f: ForMe, day = '今天'): string {
  if (allSlow(f)) return `${day}${slowSay(f)}。`;
  const a = namesOf(f, '顺'), b = namesOf(f, '缓一缓');
  const top = f.items.find((x) => x.word === (a ? '顺' : b ? '缓一缓' : '照常') && !x.say.startsWith('两')) ?? f.items[0];
  const say = sayOn(top.say, day);
  return a ? `${day}${a}顺：${say}${b ? `；${b}缓一缓` : ''}。` : b ? `${day}${b}缓一缓：${say}。` : `${day}照平常过：${say}。`;
}

/** 发出去的「今天对我」那张图上的字（N11-6）：只带属相，不带生日。 */
/** k：首句拿来打头的那一格，图上大字也是它（A5）；首句没拿四格说的，三样都缓就慢慢来，不然写顺的那几样，一样都没有就照平常过。 */
const cardBig = (f: ForMe, day: string, k?: Kind) => { const x = f.items.find((i) => i.kind === k && i.word !== '照常'), a = f.items.filter((i) => i.word === '顺').map((i) => SHORT[i.kind]).join('、'); return x ? `${day}${SHORT[x.kind]}${x.word}` : mostSlow(f) ? `${day}慢慢来` /* 不写「不行」，写怎么过（N11-新2） */ : a ? `${a}顺` : `${day}照平常过`; };
export const forMeCard = (f: ForMe, day = '今天', k?: Kind) => ({ tool: `${day}对我`, big: cardBig(f, day, k), sub: `${Number(f.date.slice(0, 4))}年${Number(f.date.slice(5, 7))}月${Number(f.date.slice(8))}日，我属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(birthGz(f.birth)![1])]}`, lines: f.items.map((x) => `${x.name}${mostSlow(f) && x.word === '缓一缓' ? '' : x.word}：${sayOn(shortSay(x.say), day)}`), file: `${f.date}-${day}对我` });
/** 往后几天里最顺的一天：顺的件数最多，一样多的看缓的少，再看早。一件顺都没有给 undefined（L02-2、L04-4）。 */
export function bestDay(days: ForMe[]): ForMe | undefined {
  const n = (f: ForMe, w: Word) => f.items.filter((x) => x.word === w).length;
  return days.filter((f) => n(f, '顺') && !f.chong).sort((a, b) => n(b, '顺') - n(a, '顺') || n(a, '缓一缓') - n(b, '缓一缓') || (a.date < b.date ? -1 : 1))[0];
}
/** 四件全缓的那天，小事放哪天更顺：往后六天里最顺的（今晚看、明早响都在这六天里，不会说出两天，N23-6）。没有更顺的不说。 */
export const slowTo = (f: ForMe, days: ForMe[]): ForMe | undefined => (allSlow(f) ? bestDay(days.filter((x) => { const n = (Date.parse(x.date) - Date.parse(f.date)) / 864e5; return n > 0 && n < 7; })) : undefined);
/** 「周五（12月25日）见面、办事顺」。 */
export const bestSay = (f: ForMe, today: string) => `${weekday(f.date, today)}（${Number(f.date.slice(5, 7))}月${Number(f.date.slice(8))}日），${namesOf(f, '顺').replace(/^(平常|日常)/, '')}顺`;

export interface Pick { name: string; date: string; /** 还有更好的一天（nearBest.ts） */ best?: string }
/** 「往后几天」和「这一周」同一处挑（D-0043）：哪几天合适，近的在前。 */
export const openDays = (days: ForMe[], k: Kind) => days.filter((x) => !x.chong && x.items.find((i) => i.kind === k)!.open).map((x) => x.date);
export const hairDays = (days: ForMe[]) => days.filter((x) => !yearEnd('titou', x.date) && good(x.tiers, 'titou')).map((x) => x.date);
/** 往后几天里，买东西找最近合适的一天（约人另取 services/meet.ts），和那天四件的词一致；出门不挑（四格只管近处，出远门看常看那格）；理发最近一天、更好的一天和常看同一处算（nearBest.ts，L02-D）。没有就不说。 */
export function weekPicks(days: ForMe[]): Pick[] {
  const near = (name: string, k: Kind) => openDays(days, k).slice(0, 1).map((date) => ({ name, date }));
  const hair = nearBest(days.filter((x) => !yearEnd('titou', x.date) /* 等级已按我家算过，冲你的那天不另去掉，和常看同一天（r31-30-2） */).map((x) => ({ d: x.date, tier: x.tiers.titou })));
  return [...near('买东西', 'qian'), ...(hair ? [{ name: '理发', date: hair.d, ...(hair.best ? { best: hair.best.d } : {}) }] : [])];
}
/** 「周五」「下周二」；明天写「明天」。一周从星期一起。 */
export function weekday(date: string, today: string): string {
  const n = Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
  const mon = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return n === 1 ? '明天' : `${mon + n > 6 ? '下' : ''}周${WEEK[new Date(`${date}T00:00:00Z`).getUTCDay()]}`;
}
/** 「约人挑周五，理发挑下周一」；一样都没有给空。同一天的并着说；有更好的一天的单说，日子写法和常看一样。 */
export function weekLine(picks: Pick[], today: string): string {
  const by = new Map<string, string[]>();
  for (const p of picks) if (!p.best) by.set(p.date, [...(by.get(p.date) ?? []), p.name]);
  return [...[...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, n]) => `${n.join('、')}挑${weekday(d, today)}`), ...picks.filter((p) => p.best).map((p) => `${p.name}${nearSay({ d: p.date, t: '', best: { d: p.best!, t: '' } }, (x) => shortDay(x, today))}`)].join('，');
}
