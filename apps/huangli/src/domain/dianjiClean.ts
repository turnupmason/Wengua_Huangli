/**
 * 「典籍」显示前的清理（创始人 2026-12-06：给读者看的只能是书本身的内容）。
 * 去掉：整理过程、覆盖范围、页码段号、核对说明、与本 App 的对照、文件名、分篇代号、英文工作记号；
 * 台账编号换成书名；整篇的覆盖清单、存疑、复现、交接等内部小节整节去掉。
 * 知识稿原文不动，只在显示与检索时过滤。行数保持不变（删掉的行留空），检索结果的行号与显示一致。
 * 这是兜底；书目、书名、介绍另在 dianjiBooks.ts 人工撰写，tests/knowledge.test.ts 逐篇扫描禁用词。
 */

import { dropDraft, dropErrata, dropTocPages, sourceCell } from './dianjiDraft';
import { dianjiPlain } from './dianjiPlain';
import { toJian } from './jianti';

/** 含这些字样的句子整句不显示。 */
export const INTERNAL =
  /己语|己語|引语|引語|【提示】|≤\s*15\s*字|无新增事实|無新增事實|產品|AI|Claude|字小|存疑|程序|产品|测试|JSON|App|现行|审定|录入|整理|盘点|覆盖|逐页|逐条|逐段|逐格|分篇|候选|现行入口|(?:各|祭祀|类)入口|本表为准|页码|书页|核对|校核|待核|待考|主会话|sha256|Desktop|docs\/|sources\/|knowledge\/|\.(json|jsonl|tsv|md|py|js|mjs|pdf|PDF|docx|txt)\b|Git|台账|创始人|交付|OCR|转录|看图|渲染|PDF|已录|规则集|底本|沿用旧版|代码|编程|脚本|校勘|校对|卷界|区间|笔记者|会话|录文|图版|草稿|检查|照录|照印|待对照|待补|体例约定|名目增删|印本|排印|格全符|全合|逐小节|版心|补白|空白頁|空白页|书志|下栏|上栏|(?:例式|订讹|续至)\s*\d{3,4}|[A-Za-z]{4,}/;
/**
 * 知识稿（docs/knowledge/ 的整理笔记）另加的整句过滤：更正与录入记录、扫描与实现说明、稿次代号、删页码后的残句
 * （第二轮 AI 用户试用：「更正表」「缺扫」「文本层不可见」「演变图在 顶」「符合率…可以直接写成算法」等外露）。
 * 白话书页（docs/dianji/）不套用：那里的「本页」「空白」是正文用语。
 */
export const DRAFT =
  /抽核|更正|重拍|dpi|数据去向|UTF-8|\btsv\b|\braw\b|NCL 本|另觅他本|注译者|知识点|遗漏的|未载的|分段稿|分叉稿|稿次|\d{2}\s*稿|图核|图确认|缺扫|扫描|影像|文本层|未实现|外部数据|外部表|需外部|译注本|推算校验|机读|疑点|KX|建议改|本仓库|仓库(?:根|未收|已收|已注|可用)|不进仓库|符合率|写成算法|下半页|半页|卷[〇一二三四五六七八九十]+完|空白|本页|本段|他段|各段|演变图|\d+\s*幅|输[入出][：:]|回验|校记|放大|刘本|孙本|本稿|主稿|据图|可删|读不清|待查|自拟|整理者|任务书|叶序|校验|人工复核|需定阈值|阈值\s*T\d|pdf|首行表头|问卦可用|对问卦|不改软件|无从核定|已看过|编者注|本条未给|此条未给出|可直接形成对照|误字[/／]点断|软件可能用的是|名人表另备|\{"|(?<![人代家宋唐明清])笔记|[在跨见]\s+(?:[顶底；;，。、]|$)/;
/**
 * 书里本来就有的话：碰巧含上面那些字样，却是书的正文（「壬辰 路空白虎」「须再三审定而后行」「事未交付，行人消息不实」）。
 * 判之前先遮掉，免得整句不见（D-0047 第 104 条）；扫禁用词的测试用同一份。往里加之前，先看清那一整句是书里的话、不是整理时的记录。
 */
export const BOOK = new RegExp(
  [
    /路空(?:旬空)?白虎|旺相空白|交叉及空白|空白[鶴鹤]|空白＝未言|不妨空白|填补空白|巽位空白|图中空白|（空白，吉）/, // 空白
    /审定分之|再三审定/, // 审定
    /茅草覆盖|伪装覆盖|覆盖在器皿|瓦器覆盖|覆盖遮隔|食神覆盖|黄云覆盖|覆盖屋宇|无覆盖|覆盖之盖|鹯鸟覆盖|全部覆盖|覆盖率达/, // 覆盖
    /事未交付|没有交付|无交付|有交付|相交付|交付坤书/, // 交付
    /避伏吟检查|用来检查立向|检查日数|检查阴阳宅|解救检查法|检查关|[仔细]细检查|须检查|检查报告|反复检查|可以检查的两条|依次检查|不读检查|五格检查|字根检查|语音学检查/, // 检查
    /性格代码|代码基因|产品质量|产品商标|产品帮助|扫描眼部|心理测试|性格测试/, // 代码、产品、测试
    /祝词、程序|结婚程序|婚礼程序|固定程序|标准程序|下手程序|祔葬程序|坐宮取用程序|三日四夜程序|程序：预先|程序上以山|软件程序|家俱的程序/, // 程序
    /现行历书|现行规定|现行做法|未定的草稿|槩不录入|右八尺更正/, // 现行、草稿、录入、更正
    /老学庵笔记|宋元笔记|史书和笔记|正史、笔记|笔记本/, // 笔记
    /整理[儀仪]容|整理成[表型形]|整理成专门|整理归纳|异体字整理|整理表规定|整理表的联合|年整理表|古籍整理组|研究者整理|前脑整理|整理成有意义|整理不了|整理事情|整理姓名学|日本人[^。]{0,12}整理|熊崎氏整理|表格整理出来|整理和主张|意见整理完/, // 整理
    /校对无讹|校对官|藏本校勘|校勘经过|校勘数字|校勘辨正|秦慎安校勘|「校勘者/, // 校勘、校对
    /喉嚨放大|喉忽放大|放大镜|影像、感觉|杂乱影像|影像创作/, // 放大、影像
    /候选宰相|候选的官人|候选神|涉害候选|候选人|候选「|三对候选|候选[：（](?=[程关贺肖章白董舒郑熊陆金许谢单每A])|候选名|候选区域/, // 候选
    /前半页图内|图内后半页|篇后半页|四个半页|各段末云|各段甲子日|各段积差 ÷|各段实测日|但看图来|再看图注|[據据][圖图]端/, // 半页、各段、看图、据图
    /齐全合|不能全合|甲乙全合|宋书志|汉书志|克一条可删|无灾可删|士民可删|「待考」|阙疑待考|有待考证|作者名，待考|引语(?=[「（：]|大意)|阴阳叶序|四时叶序/, // 全合、书志、可删、待考、引语、叶序
    /建议改名|但未实现/, // 建议改、未实现
    /上栏是年家总论|下栏是二十四山的条目|上栏：年家总论|下栏：二十四山|上栏一年的总论|下栏逐山|即上栏|即下栏的|与上栏「通天窍」|上栏每日列九星|下栏每日列吉神|每月上栏按|上栏多为|下栏多为|另列上栏|上栏连载|下栏配定局|上栏横题|上栏图题按|上栏一图|下栏为七言|下栏 28 篇|下栏引《书经》|下栏作「二百|上栏，十一条|下栏依次为|下栏的逐山表/, // 书分上下两栏
    /逐条析理|下逐条详具|宪书（时宪书）核对|文明书局的石印本|程序时点|认为程序判断|局限被放大|常用字小字典|无印本无权/, // 别的
    /(?<![A-Za-z_-])(?:[zcs]h(?:en|un|ai|ei|ao|ou|ua|uo|ui)|(?:[bpmfdtnlgkhjqxrzcsyw]|[zcs]h)?(?:iang|iong|uang|ueng|ang|eng|ing|ong|iao|ian|uai|uan|üan))(?![A-Za-z0-9_-])/, // 读音「陈 chen」「央 yang」，不是文件名
  ].map((r) => r.source).join('|'),
  'g',
);
/** 知识稿里这些标题下的整节不显示（编辑过程，不是书的内容）。 */
const DRAFT_SECTION =
  /取用神算法|回归测试|可编程程度|更正|疑点|机读|校记|不确定|回验|问题的回答|本段未见|逐题|(?:^|、)Q\d|检查规则|页码换算|对勘|分段稿|图核|【?j\d|建议改|脚本|争议点|扫描|影像|差异|书目事实|版本信息|页面|疑误|疑字|订正表|改正表|校字|书末附页|版权页|^\(?[a-d]\)|^[a-d]\d\s|两个底本|^Flag|逐格比较|录入|缺口的结论|现行规则|对 docs|创始人|元数据页|整理者核对|PDF 页|写成代码/;
/** 知识稿里这些小标题改名：书的内容保留，只换掉编辑口吻的标题。 */
const DRAFT_HEADING: [RegExp, string][] = [
  [/^.*(?:(?:遗漏|漏记|漏掉|未收|未记|缺|未载|没有)的知识点|补充知识点).*$/, '还有几条'],
  [/^注译者知识点.*$/, '今人注'],
  [/本段要点/, '要点'],
  [/^复算记录/, '例课推算'],
  [/可(?:推算|编程)的?(?:算法|方法清单)/, '推法'],
  // 第三十二批（D-0047 第 104 条）：「二、逐页录文（简体；〔〕为补字……）」「四、全文录文（逐页）」「一、录文（按半叶）」下面全是原文，标题改名，不当录入稿整节去掉
  [/^([一二三四五六七八九十]、)(?:逐页录文|全文录文|录文)(?:（.*）)?$/, '$1全文'],
  // 标题后面拖着的文件名、「——逐个照录」「——可程序化的合婚判据」是录入时的话：只去这一截，不然整节不见
  [/\s*→\s*(?:机读表|同上|`|\[).*$/, ''],
  [/\s*——(?=[^—（(]*(?:JSON|照录|可编程|程序化|全覆盖|现行产品)).*$/, ''],
  // 第三十批第二轮：这三条标题是机读表（B083-qinxing.json）的键，原稿不改，只在显示时收拾
  [/算法[（(]可编程[）)]/, '推法'],
  [/[，,]\s*按原书[^，。；（）]{0,8}排印顺序$/, ''],
  // 括注里除了页码、页上位置再没别的（「（p.341 首段，书 p.318）」「（p1 左 – p6 左）」）：整个不要。原先只去掉页码，剩下「（首段，书）」「（左 – 左）」。带着别的话的（「（p180，14 层）」）不归这条
  [/[（(]\s*p\.?\s*\d[\s\dpPDFLR.–\-—~～、，,/／→←书页第左右上下首末中段行至起止＝=；;栏半叶面]*[）)]/g, ''],
];

/**
 * 第三十批第三轮（D-0047 第 74 条）：《解梦灵书》卷二逐叶录的一栏原文。
 * 录入时记的接续（「（下接 p38R）」「（竈卜法续）」）、原书换行（｜）、行号（c9）、位置话（「标题」「（小字）」）去掉；
 * 一条（○）一行，逐时、逐日、逐符的一项一行；确定接到下一叶的，叶末留一句「（接下一叶）」。字是原书的字，不改、不加标点。
 */
export function registerText(t: string): string {
  return t
    .replace(/[（(]下接\s*p\d+[LR](?:；([^（）()]*))?[）)]/g, (_, n?: string) => `${n ? `（${n}）` : ''}\u0003`)
    .replace(/[（(](?:下接|上接|承)[^（）()]*[）)]/g, '') // 拿不准接哪儿的（「（下接 p47L？见备注）」）不说
    .replace(/[（(][^（）()「」]*续(?:\s*p\d+[LR])?(?:「[^」]*」)?[^（）()「」]*[）)]/g, '')
    .replace(/[（(][^（）()]*(?:完|日条)[）)]/g, '')
    .replace(/([右左]段)\s*[（(][^（）()]*[）)]/g, '$1')
    .replace(/[（(](?:小字|四角大字)[）)]/g, '')
    .replace(/–?\bc\d+\s*/g, '')
    .replace(/(^|　)标题\s*/g, '$1')
    .replace(/｜(?=[子丑寅卯辰巳午未申酉戌亥]　|泊[乾坎艮震巽離坤兌])/g, '<br>')
    .replace(/｜/g, '')
    .replace(/　(左段|图[（(：:]|文[：:])/g, '<br>$1')
    .replace(/[ 　]*符 (?=\S)/g, '<br>') // 「符 鎮床帳怪符［符］書一道佩吉」：打头那个「符」是录入时的栏目名
    .replace(/[ 　]*(图 (?=\S))/g, '<br>$1')
    .replace(/([右左]段)\s*/g, '$1　')
    .replace(/([^○>])○/g, '$1<br>○')
    .replace(/([^>])((?:初[一二三四五六七八九十]|十[一二三四五六七八九]|二十|廿[一二三四五六七八九]|三十)日［符］)/g, '$1<br>$2')
    .replace(/([^>])(符[一二三四五六七八九十]+[ （(])/g, '$1<br>$2')
    .replace(/\u0003/g, '（接下一叶）')
    .replace(/[ 　]*(?:<br>[ 　]*)+/g, '<br>')
    .replace(/^<br>|<br>$/g, '')
    .trim();
}

/** 《象吉通书》康熙本括注里录入时的话：看图的分辨率、数据名、盘点；「标题」「图题」这类位置话。 */
const KX_NOTE = /dpi|数据|机读|脚本|盘点|复算|看过|对过|互核|如实录|整理者所[加标]|不录|注「存疑」|^左栏外|^据上叶.*接$|^(?:图题?|标题|小题|图起|无标题|表)$/;
/**
 * 《象吉通书》康熙本卷二、三、四、七逐叶录的原文（D-0047 第 104 条），page 是这一面的页号。
 * 录入时记的接续（「（接 PDF 76 上栏）」「上栏续 118「定六气论」：」「……（接下叶）」）、分辨率、数据名、存疑编号去掉；指别页的页号换成「上一面」「前面的」；
 * 「字（？）」「字（存疑）」写成〔字?〕，和《解梦灵书》同一种记号；分格的「｜」换成空格。字是原书的字，不改、不加标点。
 */
export function kangxiText(src: string, page: number): string {
  const at = (n: number) => (n === page ? '本面' : n === page - 1 ? '上一面' : n === page + 1 ? '下一面' : n < page ? '前面的' : '后面的');
  const where = (t: string) => t
    .replace(/(卷[一二三四五六七])\s*PDF\s*\d+(?:–\d+)?\s*/g, '$1')
    .replace(/\s*(?:本卷\s*)?PDF\s*(\d+)(?:–(\d+))?\s*/g, (_, a: string, b?: string) => (b && +a === page ? '本面和下一面' : at(+a)))
    .replace(/(^|[^＝\d.\s])\s*(1[1-4]\d)(?:–1[1-4]\d)?(、1[1-4]\d)?(?![\d.])\s*/g, (m, x: string, a: string, b?: string) => (page < 112 || page > 149 ? m : `${x}${b ? '前面两处' : at(+a)}`));
  const part = (t: string) => t.match(/(?:「[^」]*」|[^，；。「])+[，；。]?/g) ?? [];
  let t = src
    .replace(/〔docs[^〕]*〕|已收\s*B\d{3}(?=《)|\s*及\s*j\d\d-\d\d|逐格机读见[^；]*；人读版(?=：)/g, '').replace(/B050\s*/g, '《剋择讲义》')
    .replace(/与逐格复算定/g, '定').replace(/复算(?=（|：|$)/g, '推算').replace(/版心折缝/g, '折缝')
    .replace(/，\d{3} dpi 辨认|(?<=，)\d{3} dpi (?=不能定)|，无他本可核|，见盘点存疑(?=。$)/g, '').replace(/＝1\d\d 表/g, '＝前面的表')
    .replace(/，续 (\d+) ([上下]栏)：/g, (_, n: string, l: string) => `，接${at(+n)}${l}：`)
    .replace(/整理者(?:按|理解)[：:]/g, '按：').replace(/〔按〕\s*/g, '按：').replace(/〔字注〕\s*/g, '字注：')
    .replace(/([\u4e00-\u9fff])(?:（(?:？|存疑(?:，见盘点)?)）|〔存疑〕)/g, '〔$1?〕')
    .replace(/(.)（「(.)」字存疑）/g, (m, c: string, x: string) => (c === x ? `〔${c}?〕` : m))
    .replace(/（(?:？|存疑)）/g, '')
    // 栏名打头：「上栏续 118「定六气论」：」「下栏右（续 135「造葬流年」表）：」「**上栏**（接上课例一）」只留「上栏」，另起一行接着原文
    .replace(/^(?:\*\*)?([上下]栏)(?:（([左右])）|([左右]))?(〔[^〕]*〕)?(?:正文)?(?:\*\*)?((?:（(?:[^（）]|（[^（）]*）)*）)?)\s*(续[^：〔\n]*)?[：:]?\s*/, (_, a: string, x = '', y = '', title = '', n: string, go = '') => {
      const [, name] = /^（续 \d+\s*(.+)）$/.exec(n) ?? []; // 「（续 135「造葬流年」表）」：表名留着，不然只见格子
      const own = /^（([^（）\d，；]+)）$/.exec(n)?.[1]; // 「下栏左（月华金精到穴定局）：」
      const rest = /^（接上[^（）]*[，；]/.test(n) ? n : ''; // 「（接上课例十八…，下有脱接；本叶起新课）」：后半截有用，留给下面
      return `**${a}${x || y ? `（${x || y}半）` : ''}**<br>${title}${name ? `${name.replace(/[「」]|，四字一格.*$/g, '').replace(/表$/, '')}：` : own && !go && !/^(?:接上|仅)/.test(own) ? `${own}：` : rest}`;
    });
  t = t.replace(/[（(]((?:[^（）()]|[（(][^（）()]*[）)])*)[）)]/g, (m: string, x: string, off: number, all: string) => {
    let go = false;
    const kept = part(x).filter((c) => {
      const y = c.replace(/[，；。]$/, '').trim();
      const next = /^(?:玄天)?(?:续|接(?:\s*PDF)?)\s*(\d+)|^接下叶/.exec(y);
      if (next && !(+next[1] <= page)) go = true;
      return !(next || /^(?:续|接)$|^接上|见(?:盘点)?存疑|^存疑$/.test(y) || KX_NOTE.test(y));
    }).join('').replace(/[，；]$/, '');
    const end = /^[。；]?(?:（按：.*）)?\s*$/.test(all.slice(off + m.length));
    const y = where(kept).replace(/存疑/g, '可疑').replace(/照刻/g, '照原刻').replace(/照印/g, '照原刻').replace(/本页/g, '本面').replace(/自上而下录文/g, '自上而下读');
    return `${y && y !== '按：' ? `（${y}）` : ''}${go && end ? '\u0003' : ''}`;
  });
  if (/^按：/.test(t)) t = where(part(t).filter((c) => !/整理者所加|见(?:盘点)?存疑|数据/.test(c)).join('')).replace(/[，；]$/, '。');
  return t
    .replace(/〔(?:框题|框|标题|尾题)〕/g, '')
    .replace(/^(右下文|左文)[：\s]*/, '')
    .replace(/<br>\s*……/, '<br>').replace(/^([歌注])：……/, '$1：').replace(/〔……/g, '〔')
    .replace(/([^（：〔〕\s]{2,12})续(?=[（：〕])/g, '$1').replace(/〕表起/g, '〕表')
    .replace(/\s*｜\s*/g, '　')
    .replace(/(接上|下)叶/g, '$1一面').replace(/：(?=）)/g, '')
    .replace(/(?:……)?\u0003[。；]?/, '（接下一面）').replace(/<br>$/, '')
    .trim();
}

/**
 * 第三十批：按页分节的知识稿（《择吉术》《中华择吉》《解梦大全》），标题只留小节名——
 * 「PDF p.130（书 107）——吉日选择术源流」「PDF 30（书 19）四、奇特的择吉心理；(一)婚姻的择吉需要」「论梦｜PDF 页 18–24」。
 * 原先整句带「PDF」的被按句去掉，只剩分号后面那半句（「四、奇特的择吉心理」就丢了），一句的整条标题都没了。
 * 跨页拆开的：接上一页的那几项（「岁刑（下）」「狩猎禁忌（续）」）不再报一遍，「（上）」「（起）」的记号去掉；页上有什么图（「+ 太极图」）、原书的章节记号 □○● 不带。
 * 光有页码的（「PDF 171 / 书 148」「PDF 74＝卷二 1a」）、只说「见上表」的不动，照旧不显示。
 */
export function pageHead(h: string): string {
  // 康熙本卷二、三、四、七按面录：「PDF 74＝卷二 1a」「PDF 130（卷三 10a；版面有斜向撕裂，左上角一块缺损）」→「第一叶 正面」「第十叶 正面（……）」
  const ye = /^PDF \d+[＝（]卷[二三四七] (\d+)([ab])[）；]?\s*（?([^）]*)）?/.exec(h);
  if (ye) return `第${cn(Number(ye[1]))}叶 ${ye[2] === 'a' ? '正' : '背'}面${ye[3].length > 2 ? `（${ye[3]}）` : ''}`;
  const m = /^PDF\s*(?:p\.?\s*)?\d+(?!\d)(?:\s*[–-]\s*\d+(?!\d))?\s*(?:[（(]书[^）)]*[）)])?\s*(?:—+\s*)?((?!见上)[^\s/／＝=—–-].*)$/.exec(h) ?? /^(.+?)\s*｜\s*PDF\s*页.*$/.exec(h);
  if (!m) return h;
  const even = (x: string) => x.split('（').length === x.split('）').length;
  const t = m[1]
    .replace(/\s*\+\s*(?:[^；+]{0,12}图|图\s*\d+)\s*$/, '')
    .split('；')
    .map((c) => (even(c) ? c.split('、').filter((x) => !even(x) || !/（(?:中|下|收尾|续[^（）]*)）$/.test(x.trim())).join('、') : c))
    .filter((c) => c.trim())
    .join('；')
    .replace(/(^|[；、+]\s*)[□○●]\s*/g, '$1')
    .replace(/（(?:上|中|下|起|开头|收尾)）/g, '');
  return t || h;
}

/** 这些标题下的整节不显示。「对照」只指和别的书、和规则比的；「斗柄与节气对照」「日与辰的对照」是书里的表（盲审六 x15m） */
const INTERNAL_SECTION = /复现|覆盖|推算比对|规则比对|检查结果|OCR\s*校正|逐页|盘点|存疑|待补|进度|交付|台账|自检|校验|^分工|整理分工|数据文件|分篇|与已收资料对照|(?:规则|现行|已收|库内|同类书|他书|逐处|版|B\d{3}|《[^》]*》[^》]{0,8})[^。]*对照|与现行|合并|交接|讹字|误印|待核|候选|产品|黄历的关系|与黄历|书志|版本判定|有无$|交付范围|在哪里用到这本书/;

const ENG_WORD: Record<string, string> = { 步骤: '推法', 流程: '推法', 算法: '推法', 规则: '规则', 要点: '要点', 表: '表', 判据: '判据', 含义: '含义', 线索: '线索', 条目: '条目' };
/**
 * 知识稿里整理时的工程腔改成读书的说法（第四轮 J-02 u4：「可推算步骤」「输入……→ 输出……」「阈值」「软件输出示例」「不可复现」）；
 * J-10 n1：「（原印「颈」?）」这类校字记录不给读者看（括注整个去掉，正文已按校正后的字写）。只改显示，知识稿原文不动。
 */
export function deEng(t: string): string {
  return t
    // 2026-12-16 创始人「不要用英文」：书里的西文术语、算式记号换成中文
    .replace(/非\s*REM/g, '非快速眼动').replace(/\bREM\b\s*(?=睡眠)/g, '快速眼动').replace(/\bREM\b/g, '快速眼动睡眠')
    .replace(/\bUFO\b/g, '不明飞行物')
    .replace(/\bNIS\s*(?=命名)/g, '')
    .replace(/\s*\bmod\s*(\d+)/g, ' 除以 $1 取余数')
    .replace(/\s*\bmod\s+([\u4e00-\u9fff]{1,4})/g, ' 除以$1取余数')
    .replace(/\s+vs\.?\s+/g, '与')
    .replace(/[（(][^（）()]*原印[^（）()]*[）)]/g, '')
    // 第三十批：裁决编号（「，D-0026 第 3 条已据此定」）、「；供核」「；笔记者注」是我们自己的记录；「程序化解读」「像素灰度比对」是工程腔
    .replace(/按像素灰度比对判定/g, '按图判定')
    .replace(/[；;，,]\s*(?:供核|笔记者注)(?=[）)])/g, '')
    .replace(/的程序化解读/g, '的解读').replace(/程序化（一种读法）/g, '一种读法')
    // 按页录入时留的「（见下页）」「（下页续）」「（续见下页）」：读者这里不分页
    .replace(/[（(]\s*(?:续?见|文字见|续|接)?\s*[上下]页(?:续|表)?\s*。?[）)]/g, '')
    .replace(/见([上下])页/g, '见$1文')
    .replace(/(》)\s*q\d{1,4}\s*/g, '$1') // 「《剋择讲义》 q89 翻禽例」的 q89 是原稿段号
    .replace(/[，,]\s*D-\d{4}[^。；;]*/g, '')
    .replace(/^〔上节[^〕]*〕\s*·\s*/, '')
    .replace(/[（(]\s*软件输出示例\s*[）)]/g, '（书中电脑排盘的示例）')
    // 第五轮 J-16（u4）：整理者写给自己的话——「入软件前须与……对校」「供软件『节日』字段」「不宜直接作软件规则」「判定表」
    .replace(/入软件前须与(.+?)对校/g, '用时以$1为准')
    .replace(/[，,]\s*供软件[^）)]*/g, '')
    .replace(/[，,]\s*不宜直接作软件规则/g, '')
    .replace(/(^|[\s（(：:；;。*\-])判定表/g, '$1怎么判')
    .replace(/判定表/g, '判法')
    .replace(/流月卦\s*1\s*例不可复现/g, '流月卦有 1 例按书中数字推不出同样结果')
    .replace(/不可复现/g, '按书中数字推不出同样结果')
    .replace(/复现/g, '推出')
    .replace(/——\s*软件[^）)。；]*/g, '')
    .replace(/用户要?输入/g, '填')
    .replace(/非算法输入/g, '不用于推算')
    .replace(/输入与输出/g, '要用到的资料与结果')
    .replace(/原印(?=[「“"])/g, '原书印作')
    .replace(/原印/g, '原书印')
    .replace(/阈值/g, '界限')
    .replace(/无可推算(?:的)?内容/g, '没有具体推法')
    .replace(/按可推算程度/g, '按能不能照着推')
    .replace(/可执行步骤/g, '步骤')
    .replace(/——\s*\*{0,2}可推算(?:为[^。；：:|（）()]*)?\*{0,2}/g, '')
    // 括注末尾的「，可推算」「，可推算为规则表」
    .replace(/[，,、]\s*\*{0,2}(?:部分)?可推算(?:为[^（）()]*?)?\*{0,2}\s*(?=[）)])/g, '')
    .replace(/[（(]\s*\*{0,2}(?:部分)?可推算(?:为[^（）()]*?)?\*{0,2}\s*[）)]/g, '')
    .replace(/(?:写成)?\*{0,2}(?:部分)?可推算(?:的)?(步骤|流程|算法|规则|要点|表|判据|含义|线索|条目)?\*{0,2}/g, (_, w?: string) => (w ? ENG_WORD[w] : '推法'))
    // 「输入 A → 输出 B」「输入 A，输出 B」→「由 A 推出 B」
    .replace(/输入\s*[=＝：:]?\s*([^→。；|，,]+?)\s*(?:→|[，,])\s*输出\s*[=＝：:]?\s*/g, '由$1推出')
    .replace(/\*\*输入\*\*/g, '**要用到的资料**')
    .replace(/\*\*输出\*\*/g, '**得出的结果**')
    .replace(/^(\s*[\d.]*\s*)输入(\s*)$/, '$1要用到的资料$2')
    .replace(/^(\s*[\d.]*\s*)输出(\s*)$/, '$1得出的结果$2')
    .replace(/^(\s*)输出与/, '$1结果与')
    .replace(/(?<=^|[：:，,；;。（(\s→])输入\s*[=＝]?\s*/g, '先看')
    .replace(/(?<=^|[：:，,；;。（(\s→])输出\s*[=＝]?\s*/g, '得出');
}

/**
 * 按句（。；;）切开。反引号里的不切：拦腰切开再去掉半句，正文会露出半个反引号（「若 ∈ {…} → 交伤流血`」）。
 * 括号里的照旧切：整句连括号前的名目一起去掉，丢的字更多。拉丁字母打头的括注除外（见下）。
 */
function sentences(t: string): string[] {
  const out: string[] = [];
  let [tick, lat, from] = [false, false, 0];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '`') tick = !tick;
    // 拉丁字母打头的括注（算式、读音：「（除以 28 取余数；d = 第 d 日）」）整个算一句里的，不从中间切
    else if ('（('.includes(t[i]) && /^\s*[A-Za-z]/.test(t.slice(i + 1, i + 4))) lat = true;
    else if ('）)'.includes(t[i])) lat = false;
    else if (!tick && !lat && '。；;'.includes(t[i])) { out.push(t.slice(from, i + 1)); from = i + 1; }
  }
  if (from < t.length) out.push(t.slice(from));
  return out;
}

/** 留下的前半句要是也像整理时的话（说图、说版面、说自己怎么录的），或离了后半句读不通，就照旧整句不要。 */
const NOTE_HEAD =
  /^\s|^[」』）)]|\s{2}|，\s|^(?:合计|正文止于|首字|缺页|附图|目录卷|其下文及|\d{3,4}\s*[–-]\s*\d{3,4})|文字层|拍平|压平|打散|归一繁简|目录体例|以下起|之前$|重复出现|如何处置$|格可读|不重复推算|无可判定之据|互核|20\d\d-\d\d|每月 \d+–\d+ 日$|格不一致|先前未收|格不合|合并格|标签与|原录|资料线索|插图|字倒置|格式如下|印清楚|列图|合并第四品|数据|未交|份稿|段号|录法|检索|上页|页面|下一页|页表|上一组|只记位置|在何处$|所列值年|问卦|标出处|联系方式|反面文字|推算 \d+ 格|为图$|影印|不录|本册|部分辨认|起页|逐行列出|形似|重编订正|翻印|核算|推断的|未列的不补|另[兩两]字[記记]|择日交叉】但|总体同|收图问题|同格录作|长远仍应|重算全表|低于 90%|今日页|在以后$|^乾、兑两组|^大于 10 的格数是否/;
/**
 * 一句里只有末尾几截（括号、引号外的逗号后面）是整理时的话、前面是书里内容的，只去末尾：
 * 「天贼：本书正辰、二酉、三寅……，与现行规则相同；」留到「三寅……；」（D-0047 第 104 条）。不合适的原样交回，照旧整句去掉。
 */
function keepHead(c: string, bad: (s: string) => boolean): string {
  const parts: string[] = [];
  let [depth, from] = [0, 0];
  for (let i = 0; i < c.length; i++) {
    if ('（(「『【[〔《'.includes(c[i])) depth++;
    else if ('）)」』】]〕》'.includes(c[i])) depth--;
    else if (c[i] === '，' && depth <= 0) { parts.push(c.slice(from, i)); from = i; }
  }
  parts.push(c.slice(from));
  let n = parts.length;
  while (n > 0 && bad(parts[n - 1])) n--;
  const [head, tail] = [parts.slice(0, n).join(''), parts.slice(n).join('')];
  const count = (s: string, set: string) => [...s].filter((x) => set.includes(x)).length;
  const close = count(tail, '）)') - count(tail, '（('); // 末尾里要是有前一句的右括号，留着
  if (n === parts.length || depth > 0 || close < 0 || (head.match(/[\u3400-\u9fff]/g) ?? []).length < 8 || bad(head) || NOTE_HEAD.test(head)) return c;
  return head + '）'.repeat(close) + (/[。；：]\s*$/.exec(tail)?.[0] ?? '');
}

/** 一段文字：台账编号换书名，去页码、段号、版本号、英文括注，含内部字样的句子整句去掉。strict：知识稿，另套 DRAFT。 */
/** 拉丁字母打头的括注里，哪些是整理时的记号：页码、文件名、脚本名、条目代号、书的台账号 */
const LATIN_NOTE =
  /^[（(]\s*(?:pp?\.?\s*\d|PDF|OCR|JSON|json|docx|txt|yiwu|zaoming|check\b|ok\b|B\d{3}|[A-Z]{1,3}\d|R-|[A-Z]-|[A-Z]{2,}\b|[a-z]+\d|[a-z]{2,}[-_][a-z0-9]|[a-z_]+「|[a-z]{2,}\s*[=＝]|[LR][–-]?\s*[，,）)]|[A-Z]\s*表|[a-z]、[a-z][^）)]*分列)|\.(?:py|json|txt|md|docx)\b|`|docs\//;

export function cleanText(s: string, titles: Record<string, string> = {}, strict = false): string {
  let t = s
    .replace(/<!--[\s\S]*?-->/g, '')
    // 知识稿里指向别的整理稿的链接，页面上点不动：只留字，不留方括号
    .replace(/\[(?:\d\d )?([^[\]]+)\]\([^()]*\)/g, strict ? '$1' : '$&')
    .replace(/，只作参考(?=$|[；。|])/g, '') // 整理者的口头话
    // 编辑记号：[?]、(?)；粗体里的句号挪到粗体外，免得按句切开后留下半个「**」
    .replace(/\s*(?:\[\?\]|[（(]\?[）)])/g, '')
    // 「敬堂[?敬安]」：疑当作某字；「四[鳊?]」：原印字迹不清（第三轮 u4）
    .replace(/\[\?\s*([^\]\s]+)\]/g, '（多半是「$1」）')
    .replace(/\[([^\]\s?]+)\?\]/g, '$1（字迹不清）')
    .replace(/\*\*(.+?)\*\*/g, (m, x: string) => (/[。；;]$/.test(x) ? `**${x.slice(0, -1)}**${x.slice(-1)}` : m))
    .replace(/([。；：，]\*\*|\*\*[。；：，]) +(?=[\u4e00-\u9fff「『《（])/g, '$1') // 「**宜与忌。** 某一天」：全角标点后面不再空一格
    .replace(/B\d{3}(?=\s*《)/g, '')
    .replace(/([\u4e00-\u9fff]) (?=B\d{3}(?!\d))/g, '$1') // 换成书名后，书名号前不留空格
    .replace(/B(\d{3})(?!\d)/g, (_, n) => titles[`B${n}`] ?? '')
    .replace(/[a-z]+(?:-[a-z]+)*@\d+\.\d+\.\d+/g, '')
    .replace(/片段\s*[A-Z]\d+[：:]?/g, '')
    .replace(/[（(]可编程[^）)]*[）)]/g, '')
    .replace(/可编程/g, '可推算')
    // 「尾题在 p142左（葉17a）」「p456右–457左」：影印本的左右页位置，连同叶号一起去掉
    .replace(/\s*(?:在\s*)?\**p\d{2,4}[左右](?:\s*[–\-~～]\s*p?\d{2,4}[左右])?\**(?:\s*[（(][^（）()]*[）)])?/g, '')
    .replace(/[（(][^（）()]*?\bp\d{2,3}[^（）()]*?[）)]/g, '')
    .replace(/\bp\.?\d{1,4}(?:\s*[–\-~]\s*p?\d{1,4})?/g, '')
    .replace(/[（(]\s*段[\s\d–\-、，,]*[）)]/g, '')
    .replace(/(?<![每阶片])段\s*\d+(?!\d|\s*项)(?:\s*[–\-]\s*\d+)?/g, '') // 「每段 14.82 日」「第三阶段 20%–50%」「一段 10 项」是书里的数，不是段号
    // 影印本的叶面记号：「149R」「129L–130R」（右、左半叶）只去记号，括注里的书名、歌名留着；表格里只写「13c」「254＝1a」的格是叶次
    .replace(/\*\*\d{1,3}[RL]\*\*[\s　]*/g, '')
    .replace(/\s*\d{1,3}[RL](?:\s*[–\-、]\s*\d{1,3}[RL])*\b\s*/g, '')
    .replace(/^\s*(?:\d{1,4}＝)?\d{1,3}[a-p]\s*$/, '')
    .replace(/[（(][^（）()]*(?:书页|PDF|[叶葉]\s*\d)[^（）()]*[）)]/g, '')
    .replace(/[（(]?\s*书页\s*[\d–\-~、，,\s]+[）)]?/g, '')
    // 段号、¶号引注：成对括号连同列表一起去（「（¶6408、¶6464）」）；单个不带括号的只去记号，不吃掉后面正文的右括号（「（亥将，[4027]）：」）
    .replace(/[（(]\s*(?:\[\d{2,5}\]|¶\d+)(?:\s*[–\-、，,]\s*(?:\[\d{2,5}\]|¶?\d+))*\s*[）)]/g, '')
    .replace(/\[\d{2,5}\](?:\s*[–\-]\s*\[\d{2,5}\])?|¶\d+(?:\s*[–\-]\s*¶?\d+)?/g, '')
    // 第三十批：拉丁字母打头的括注只去页码、文件、代号这些；算式「时支 ＋（X − 月将）」、读音「（jí）」、外文原词留着（原先一律去掉，算式少半截）
    // 单个小写字母的「(c)」前面空着的是整理稿的分条号，去掉；紧贴着字的「矢(b)」「t(k)」「ü（w）」是正文
    .replace(/[（(]\s*[A-Za-z][^（）()]*[）)]/g, (m, off: number, str: string) =>
      LATIN_NOTE.test(m) || (/^[（(]\s*[a-z]\s*[）)]$/.test(m) && /^\s?$/.test(str[off - 1] ?? '')) ? '' : m,
    );
  // 《玉管照神局》「上框／下框：卷上 叶2」是版面位置，整条不显示（第三轮 u4）
  if (strict && /^(?:上框|下框)/.test(t)) return '';
  if (strict) t = deEng(t);
  if (strict)
    t = t
      // 编辑旗标 ⚑ 改成正式校记「按：原印某，当作某」（第三轮 n3、u4）
      .replace(/[，,]?\s*⚑字误[^）)]*/g, '')
      .replace(/[（(]\s*⚑\s*[=＝]\s*/g, '（当作')
      .replace(/\s*⚑\s*[=＝]\s*/g, '，当作')
      .replace(/(^|[—–\-；;。：:]\s*)⚑\s*/g, '$1按：')
      .replace(/\s*[（(]⚑[）)]|\s*⚑/g, '')
      .replace(/看来是照抄([^）)]+)/g, '疑涉$1而误')
      // 「可编程规则 R-形-1」：整理时的规则代号
      .replace(/R-形-(\d)/g, (_, n: string) => `第${CN[Number(n)]}条`)
      // 知识稿里以数字起头的括注是页段位置，如「（126，卷二末，边界）」；「（属某书详录）」「（见 02 稿）」是篇间指引
      .replace(/[（(]\s*\d+[，,、][^（）()]*[）)]/g, '')
      .replace(/[（(][^（）()]*(?:详录|\d\s*稿)[^（）()]*[）)]/g, '')
      .replace(/注译者知识点[：:]\s*/g, '今人注：')
      // 「知识点：」「图逐格：」「逐条：」「核验：」「yiji:」是录入时的题头，后面是书里的内容
      .replace(/(^|[。；|>\s])知识点(?:\s*\d+)?[：:]\s*/g, '$1')
      .replace(/^核验[：:]\s*/, '')
      .replace(/\b(?:yiji|rule):/g, '')
      .replace(/图逐格(?=[：:（])/g, '图上').replace(/，?逐格读?(?=(?:（[^（）]*）)?[：:])/g, '依次是').replace(/逐格(?=相同|同宫|递加|都)/g, '每格')
      .replace(/，?\s*逐条(?=[：:（])/g, '').replace(/逐条(?=断语|要点|举例|概括|转述如下|如下|注[：:]|评[：:]|列「|列出[：:]|释义|匹配|摘要|引「|列出成立)/g, '')
      .replace(/象辞要点/g, '象辞大意');
  // 含内部字样的括注只去括注，不连累整句（如标题「各笔画组字数（本段）」）
  // 第二十轮 M7：表格栏名「上栏」「下栏」本身是书的版式（B101 卷一分上中下三栏），不当内部字样
  // 第八轮二 pick#23（U13-1，k1）：繁体写的整理稿（「無從核定」「看圖核定」）也认得出，先转简体再比
  const bad = (s: string) => {
    const c = s.replace(BOOK, '');
    return (INTERNAL.test(c) && !/^\s*[上中下]栏\s*$/.test(c)) || (strict && (DRAFT.test(c) || DRAFT.test(toJian(c))));
  };
  t = t.replace(/[（(][^（）()]*[）)]/g, (m) => (bad(m) ? '' : m));
  // 按句（。；;）切开，含内部字样的整句去掉
  // 去掉的那一句里括号没关上，下一句正好是括号的后半截（「原文为『从甲至己越五日』）。」）：跟着去掉，不留半个括号
  let cut = false;
  t = sentences(t)
    .map((c) => {
      const d = c.split(/[（(]/).length - c.split(/[）)]/).length;
      const rest = cut && d < 0 && (bad(c) || (!/[（(]/.test(c) && /[）)][。；;：:]?\s*$/.test(c)));
      const kept = rest ? '' : bad(c) ? keepHead(c, bad) : c;
      const drop = rest || bad(kept);
      cut = d > 0 && drop;
      return drop ? '' : kept;
    })
    .join('');
  // 整句去掉后落单的「**」去掉（不然页面上露出两个星号）
  if ((t.match(/\*\*/g) ?? []).length % 2) t = t.replace(/\*\*(?!.*\*\*)/, '');
  if (strict) t = dropCodes(t);
  return t
    // 引注去掉后留下的标点残渣：「、、」「，）」「，：」「（，」「、。」
    .replace(/(?:[、，,]\s*){2,}/g, '、')
    .replace(/。{2,}/g, '。')
    .replace(/[（(]\s*[，、；;]\s*/g, '（')
    .replace(/\s*[，、；;]\s*(?=[）)：:。；;]|$)/g, '')
    .replace(/[（(〔【]\s*[，、；;·]?\s*[）)〕】]/g, '')
    .replace(/([^\s·（(])·\s+/g, '$1 · ') // 「p251（书页 229）· 阳德」去掉页码后，点只剩后面有空
    .replace(/\s{2,}/g, ' ')
    .replace(/([，。；：、（]) +(?=[\p{Script=Han}「『《（])/gu, '$1') // 段号去掉后标点后面剩的空当，像掉了字（盲审六 x15m）
    .replace(/^[\s，、；;：:·]+/, '')
    .trim();
}

/**
 * 知识稿整理时给条目编的代号（不是书里的字），如「核定 V3b-2」「〔方位互核 FW-12〕」「见 T02–T05」「**K1 十二长生**」「| Q01 |」：去掉。
 * 《滴天髓》的例造编号「E004」改成「例 4」（正文互相引用：「此造不及 E132」）。「PDF28」不算（整句另按内部字样去掉）。
 */
const CODE = String.raw`(?<![A-Za-z0-9])(?!PDF)(?:\d{2}-)?(?:[A-Z]\d+[A-Z]\d+|[A-Z]{1,3}\d{0,2}-{0,2}\d{1,3}[a-z]?(?:-\d{1,3}[a-z]?)?)(?:\s*[–～~]\s*[A-Z]{0,3}\d{1,3}[a-z]?)?(?![A-Za-z0-9])`;
const CODES = String.raw`${CODE}(?:\s*[、／/，,和与]\s*${CODE})*`;
const CODE_IN = new RegExp(String.raw`(?:[，,、；;]\s*)?(?:(?<!无从)核定|天集对勘|方位互核|对勘|疑误|已决|同)?\s*${CODES}(?:\s*读清)?`, 'g');
export function dropCodes(t: string): string {
  if (/^\s*\**Q\d/.test(t)) return ''; // 「Q1 用户要填什么」：整理时自问自答的条目
  const ex = /^\s*\**E0*(\d{1,3})[a-z]?\**\s*$/.exec(t);
  if (ex) return ex[1]; // 表格里的例造编号格
  return t
    .replace(/\d{2}-E\d{3}[a-z]?/g, '')
    .replace(/(?<![A-Za-z0-9])E0*(\d{1,3})[a-z]?(?![A-Za-z0-9])/g, (_, n: string, off: number, str: string) => (/例\s*$/.test(str.slice(0, off)) ? n : `例 ${n}`))
    .replace(/例\s+(\d)/g, '例 $1')
    .replace(new RegExp(String.raw`\*\*${CODE}(?:\*\*(?:\s*[（(][\d–\-、，, ]+[）)])?[\s　：:]*|[\s　：:]+)`, 'g'), (m) => (m.includes('**', 2) ? '' : '**'))
    .replace(new RegExp(String.raw`^${CODE}(?:\s*[（(][\d–\-、，, ]+[）)])?[\s　：:]+`), '')
    .replace(new RegExp(String.raw`(?:例见|参见|见)((?:第[一二三四五六七八九十]+[节章部分]+)?)\s*${CODES}\s*`, 'g'), (_, w: string, off: number, str: string) =>
      w ? `见${w}` : /^[一-鿿「《]/.test(str.slice(off + _.length)) ? '见' : '')
    .replace(/([（(〔【])([^（）()〔〕【】]*)([）)〕】])/g, (m, a: string, x: string, b: string) => {
      const y = x.replace(CODE_IN, '').replace(/^[\s，,、；;：:]+|[\s，,、；;：:]+$/g, '');
      return y === x ? m : y ? a + y + b : '';
    })
    .replace(CODE_IN, (m) => (/^[，,、；;]/.test(m) ? '' : m.replace(new RegExp(CODES), '')).replace(/\s+$/, ''))
    .replace(/[：:]\s*([。；])/g, '$1')
    .replace(/\s+([，。；：、）])/g, '$1');
}

/** 整篇 Markdown：去掉一级标题（页面已有书名）、开头的出处引用块与内部小节（行留空，行号不变）。strict：知识稿。 */
export function cleanMarkdown(src: string, strict = false): string {
  const lines = src.replace(/\r/g, '').split('\n');
  let skipLevel = 0;
  return lines
    .map((l, i) => {
      const h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const level = h[1].length;
        if (level === 1) return '';
        if (skipLevel && level <= skipLevel) skipLevel = 0;
        const head = strict ? DRAFT_HEADING.reduce((t, [re, to]) => t.replace(re, to), pageHead(h[2])) : h[2];
        if (!skipLevel && (INTERNAL_SECTION.test(head) || (strict && DRAFT_SECTION.test(head.replace(/[（(][^）)]*[）)]?/g, ''))))) skipLevel = level;
        if (!skipLevel && head !== h[2]) return `${h[1]} ${head}`;
      }
      if (skipLevel) return '';
      if (i < 30 && l.startsWith('>')) return ''; // 篇首引用块全是出处与整理说明
      return l;
    })
    .join('\n');
}

/** 表格里只记出处位置的列（页码、段号、分段稿等）；知识稿另加叶、段、机读表等。「行」「依据」「数据」在书里是正文列，不算。 */
const LOC_COL = /^(?:页|页码|页次|书页|PDF\s*页?|段号|分段稿)$/;
const LOC_COL_DRAFT = /^(?:叶|页行|段|分段原号|原号|出处页|行号|脚本|文件|数据文件|机读表?|起始段|标题起段|起页|目录叶数|页段|叶[/／]半|出处行)$/;
/** 知识稿表里的「行」列：格里全是数字、又不是 1、2、3 挨着数的，是原稿行号（《开元占经》各卷「226」「227–228」），不给读者看；「逆」「顺」和表里第几行的照留。 */
const lineRefCol = (h: string, body: string[]) => h === '行' && body.length > 0 && body.every((c) => /^\d{1,5}(?:\s*[–\-、]\s*\d{1,5})*$/.test(c)) && !body.every((c, i) => Number(c) === i + 1);
const SEP = /^\|[\s|:-]*-[\s|:-]*\|$/;
/**
 * 逐张表处理（行号不变）：dropCol 为真的列去掉，dropTable 为真整张去掉；
 * 只剩空格的行挪到表尾留空，不把表格截成两段（截断后下半截会露出竖线）。
 */
function eachTable(
  out: string[],
  dropCol: (head: string, body: string[]) => boolean,
  dropTable: (head: string[]) => boolean = () => false,
  cell: (head: string, c: string) => string = (_, c) => c,
  /** 整张表的列都该去掉时（如「段｜知识点」，表头都是内部字样），只去这些位置列，正文列留着 */
  must: (head: string) => boolean = () => false,
) {
  for (let i = 0; i < out.length; i++) {
    if (!out[i].startsWith('|') || !SEP.test(out[i + 1] ?? '')) continue;
    let j = i + 2;
    while (j < out.length && out[j].startsWith('|')) j++;
    const rows = out.slice(i, j).map((l) => l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/));
    const head = rows[0];
    for (const r of rows.slice(2)) r.forEach((c, n) => (r[n] = cell(head[n]?.trim() ?? '', c)));
    if (dropTable(head.map((c) => c.trim()))) {
      for (let k = i; k < j; k++) out[k] = '';
    } else {
      let drop = head.map((h, c) => dropCol(h.trim(), rows.slice(2).map((r) => r[c]?.trim() ?? '')));
      if (drop.every(Boolean)) drop = head.map((h) => must(h.trim()));
      const keep = drop.every(Boolean) ? rows : rows.map((r) => r.filter((_, c) => !drop[c]));
      const lines = keep.map((r) => `|${r.join('|')}|`);
      const body = lines.slice(2).filter((l) => !/^\|[\s|]*\|$/.test(l));
      const kept = body.length || j - i === 2 ? [lines[0], lines[1], ...body] : [];
      // 没有改动的表原样留着
      if (drop.some(Boolean) || kept.length !== j - i || lines.some((l, k) => l.replace(/\|$/, '') !== out[i + k].replace(/\|$/, '')))
        for (let k = i; k < j; k++) out[k] = kept[k - i] ?? '';
    }
    i = j - 1;
  }
}

/**
 * 第十轮 p26-2～4：读者眼里的工作记号——底本行号「（行 278）」、页码「（1740–1747）」、验算打勾「验：寅+4=午 ✓」、
 * 「不录」「无图」「未扫」——不显示。只用于知识稿，逐行做；书名写法、算式和「日行 13 度」一类正文不动。
 */
const PAGE_REF = /^knowledge\/(?:[^/]+\/B0(?:1[1-4]|18|45|50|78|91)|zeri\/B00[78]-)/;
const LINE_REF = /^knowledge\/[^/]+\/B0(?:10|31|45|51|52)/;
export function dropWorkNotes(l: string, path: string): string {
  if (LINE_REF.test(path)) {
    if (/^>?\s*全文行\s*\d/.test(l) || /(?:疑|笔误)[：:]\s*行\s*\d/.test(l)) return ''; // 整行是校字记录
    const own = /B05[12]/.test(path) ? '' : '(?<![日岁顺逆迟疾昼夜平东西南北每自约小月度，] ?)';
    l = l.replace(new RegExp(String.raw`${own}(?:原文|全文|文件|旧稿|已入旧稿)?行\s*\d+(?:\s*[–\-—、，,]\s*(?:行\s*)?\d+)*(?!\d|\s*(?:[\d./]|度|宿|步|舍|又|日|里|分))`, 'g'), '');
  }
  if (PAGE_REF.test(path)) l = l.replace(/[（(]\s*\d{1,4}\s*[–\-—]\s*\d{1,4}(?:\s*[、，,]\s*\d{1,4}(?:\s*[–\-—]\s*\d{1,4})?)*\s*[）)](?!\s*字)/g, '');
  if (/B051\/12a|B018-|B045-/.test(path)) l = l.replace(/(?<=[一-鿿」])[（(]\d{3,4}[）)]/g, (m) => (/1[67]\d\d/.test(m) ? m : ''));
  if (/[✓✔]/.test(l))
    l = l
      .replace(/[（(][^（）()|]*[✓✔][^（）()|]*[）)]/g, '')
      .replace(/(?:核算|复算|验)[：:][^。|]*[✓✔][^。|]*(?:。|(?=\||$))/g, '')
      .replace(/\s*[✓✔]/g, '');
  if (/不录|未录|未扫|无图/.test(l))
    l = l
      .replace(/([（(])([^（）()|]*)([）)])/g, (m, a: string, x: string, b: string) => {
        if (!/不录|未录|未扫|无图/.test(x)) return m;
        const y = x.split(/(?<=[；;。])|(?<=[，,])/).filter((c) => !/不录|未录|未扫|无图/.test(c)).join('').replace(/[；;，,]$/, '');
        return y ? a + y + b : '';
      })
      .replace(/(?:〔提示〕|刘注)[^。；|]*不录[。；]?/g, '')
      .replace(/，(?:(?:此处|均)不录|不录(?:细节|细目|原话|按语原文))(?=[。；])/g, '')
      .replace(/，不录(?=[。；])/g, path.includes('/B051') ? '' : '$&') // 别的书里「不录」是原作者自己删的话，留着
      .replace(/[^。；|：:]*未录(?=[。|]|\s*\|)/g, '');
  if (path.includes('/B051')) l = l.replace(/，[^。，；|]*不录(?=。)/g, '').replace(/(^|。|> )[^。，；|>]*不录。/g, '$1'); // 素问只有整理者说「病候不录」
  return l;
}

/** 标题括号里只说「这一块录的是图是文、第几页的后半」的词。 */
const HEAD_WORD = /^(?:末?[一二三四五六七八九十两]*(?:圆|符)?图(?:与文|、文)?|文|原?[书書]?正文|[篇卷]题|无节题|首节|标题与圆图|(?:按语|引文)?(?:[前后]半|末尾|尾)|按语|引文|(?:现代)?注释|白话尾?|评注|提示|说|今人(?:注|释意)?|末|页 ?\d+(?:[–-]\d+)?|末[–-]\d+|\d{3,}|\d{3,}[–-]\d{3,}|\+ 上两例|\/\d{4}\/.*|[^\d]{1,3} \d{4})$/;
/**
 * 录入时给标题加的话，不上页面（第四轮补件 5）：「經脈別論篇第二十一（卷七，篇题，正文）」只留篇名；
 * 正文里把标题又抄一遍的条目（「篇题『…』」「卷题『卷第七』：…」）、说抄本卷端尾题怎么写的句子也去掉。只管知识稿；书里自己的括号（「（第七）」「（三合起例）」）不动。
 */
export function dropTitleNotes(l: string, path = ''): string {
  // 「章节：」「摘要：」「小节「…」：」是逐页录时的栏目名；没有内容的配图（书影、装饰、照片）整条不说，有内容的说「书里配图」
  if (/^\s*[-*]\s+(?:插图|图)[：:].*(?:无数据|无文字内容|书影|（装饰）)/.test(l)) return '';
  l = l.replace(/^(\s*[-*]\s+)插图[：:]/, '$1书里配图：')
    .replace(/^(\s*(?:[-*]\s+)?(?:\*\*)?)(?:章节|摘要)[：:]\s*/, '$1')
    .replace(/^(\s*[-*]\s+)小?节(?=「)/, '$1').replace(/」(?:摘要[：:]|（摘要，自述）[：:]|[：:]摘要[：:]|开头[：:])/, '」：').replace(/^(\s*[-*]\s+「[^」]*」)开头。$/, '$1。')
    .replace(/(^|\|\s*)标题[：:]\s*(?=[^\s|])/g, '$1');
  const h = /^(#{1,6}\s+)(.*)$/.exec(l);
  if (h) {
    const t = h[2]
      .replace(/〔标题下小字夹注[：:]([^〕]*)〕/g, '（$1）')
      .replace(/〔[^〕]*(?:白话|提示|注释)[^〕]*〕(?:\s*·\s*〔[^〕]*(?:白话|提示)[^〕]*〕)*/, '今人注')
      .replace(/([（〔])([^（）〔〕]*)([）〕])/g, (m, a: string, x: string, b: string) => {
        if (/^(?:小|正文)?标题|^由、\d{4}/.test(x)) return '';
        const xs = x.split(/(?<=[；，、])/), title = /[篇卷]题/.test(x);
        const left = xs.filter((w) => { const y = w.replace(/[；，、]$/, ''); return !HEAD_WORD.test(y) && !/^标题(?:作|序号|无序号|为图名)/.test(y) && !(title && /^卷[一二三四五六七八九十]+$/.test(y)); });
        return left.length === xs.length ? m : left.length ? a + left.join('').replace(/[；，、]$/, '') + b : '';
      })
      .replace(/(；.*)标题$/, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return h[1] + t;
  }
  if (/^\s*[-*]\s+[篇卷]题(?:原文)?[：:]?\s*『|^\s*[-*]\s+卷第[一二三四五六七八九十]+，收.*音释。$/.test(l) || /^(?:标题「[^」]*」，是卷|全文检索：卷标题|小节题(?:前有朱点|依抄本|末行|六名并列))/.test(l)) return '';
  if (/\/B086-/.test(path)) return l.replace(/【[^】]*】\s*$/, ''); // 《解梦大全》每条末尾【流派：…】【书未点名】是整理时的归类
  if (/^为卷题「/.test(l)) return l.replace(/^[^。]*。/, '');
  if (/\/B031-/.test(path) && /^(?:卷端|尾题|卷末：正文止于)/.test(l)) return l.split(/(?<=。)/).filter((x) => !/^(?:[；，]?\s*)?卷端|尾题|正文止于|衔名|不缺葉|藏印|^第一[百]?[^。]{0,12}行/.test(x)).join('');
  return l;
}

/** 整篇清理后再逐行清理文字：表格逐格、标题与列表保留记号；代码块整块判断；行号不变。path 在 knowledge/ 下的按知识稿从严。 */
export function cleanDoc(src: string, titles: Record<string, string> = {}, path = ''): string {
  const strict = path.startsWith('knowledge/');
  const lines = cleanMarkdown(src, strict).split('\n');
  // 《解梦灵书》卷二只有逐叶录的原文，没有标点，一行就是一「句」，原先整行被当录入稿去掉（99 行只显示 5 行）。
  // 这些行单独收拾（registerText），用一个私用区的字占位，躲开下面按句去内部话的几道，最后放回
  const kept: string[] = [];
  if (/\/B101-解梦灵书-卷二/.test(path))
    for (let i = 0; i < lines.length; i++) {
      const m = /^\*\*([上中下]栏)(?:[（(][^（）()]*[）)])?\*\*[：:]\s*(.+)$/.exec(lines[i]);
      if (m) lines[i] = String.fromCharCode(0xe000 + kept.push(`**${m[1]}**<br>${registerText(m[2])}`));
      // 标题下面先交代怎么读、几种记号是什么（原稿写在篇首的整理说明里，页面上不显示那一段）
      else if (/^## .*逐叶全文/.test(lines[i]) && lines[i + 1] === '') lines[i + 1] = String.fromCharCode(0xe000 + kept.push('原书每半叶分上下两栏，两栏各是各的文章，一栏的话接到下一叶的同一栏；上栏有时再分右段、左段，也是各接各的。〔字?〕是模糊、照字形推出来的字，〔?〕是认不出的字，［符］是原书画着符的地方。'));
    }
  // 《宝宝起名实用宝典》有一章讲怎么起英文名，例子就是英文名：先占位，不当文件名整句去掉
  if (/\/B094\/03-/.test(path)) for (let i = 0; i < lines.length; i++) lines[i] = lines[i].replace(/(?<![\w`.-])(?:[A-Z][a-z]{3,}|[A-Z]\d(?:＋[A-Z]\d)+)(?![\w`-]|\.[a-z])/g, (m) => String.fromCharCode(0xe000 + kept.push(m)));
  // 《武经总要》残卷按半叶录，行里的「／」是原书另起一行的地方
  if (/\/B099-武经总要-出军/.test(path)) for (let i = 0; i < lines.length; i++) if (/^\*\*\d\d[RL]\*\*/.test(lines[i])) lines[i] = lines[i].replace(/／/g, '<br>');
  // 《象吉通书》康熙本卷二、三、四、七：逐叶录的原文同样单独收拾（kangxiText）
  if (/\/B011-康熙本卷[二三四七]-/.test(path)) {
    const hold = (t: string) => t && String.fromCharCode(0xe000 + kept.push(t));
    const raw = src.replace(/\r/g, '').split('\n');
    const from = raw.findIndex((l) => /^#{2,3} PDF \d/.test(l));
    for (let i = from, page = 0; i < lines.length; i++) {
      page = Number(/^#{2,3} PDF (\d+)/.exec(raw[i])?.[1] ?? (/^#/.test(raw[i]) ? 0 : page));
      if (/无本叶刻字/.test(raw[i])) { lines[i] = lines[i - 1] = ''; continue; } // 整面空白，只说空白页的样子
      if (/^#/.test(raw[i])) lines[i] = lines[i].replace(/^## (?=第.*叶 )/, '### ');
      else if (page && lines[i].startsWith('|')) lines[i] = lines[i].replace(/（[^（）|]*）/g, (m) => hold(kangxiText(m, page)));
      else if (page && lines[i].trim()) lines[i] = hold(kangxiText(lines[i], page));
    }
    // 标题下面先交代怎么读。卷二没有「全文」这一级标题，借第一面前后的空行补上
    const how = hold(`原书一叶两面，${path.includes('卷七') ? '一面的话接到下一面' : '每面分上下两栏，两栏各是各的文章，一栏的话接到下一面的同一栏'}。〔〕里是刻本缺了、按文义补的字，〔字?〕是模糊、照字形认的字，□ 是认不出的字；（印「某」）是刻本上原来的字，（似「某」）是字形像哪个字。`);
    if (path.includes('卷二')) [lines[from - 1], lines[from], lines[from + 1]] = ['## 一、全文', how, lines[from]];
    else [lines[from - 2], lines[from - 1]] = [lines[from - 2].startsWith('>') ? '' : lines[from - 2], how];
  }
  if (strict) {
    dropErrata(lines);
    dropTocPages(lines);
    for (let i = 0; i < lines.length; i++) lines[i] = dropWorkNotes(dropDraft(lines[i], path), path); // 先连「见」一起去掉行号，再清剩下的行号
  }
  // 第三十批：《择吉术》原书的章节记号 □○●（「**□民间禁忌**」「「○ 说"命"」」）不带——页面上的图例说「□ 是认不出的字」，带着会读错
  if (/\/B083-择吉术-/.test(path)) for (let i = 0; i < lines.length; i++) lines[i] = lines[i].replace(/(\*\*|「)[□○●]\s*/g, '$1');
  // 整行是整理时自己验算的话（「（验：时禽每 4 时辰前进 48 ≡ 20 ≡ −8 宿…）」）：不是书里的话，也读不通，和上面「校验」那行一样不显示
  if (strict) for (let i = 0; i < lines.length; i++) if (/^\s*[（(]验[：:]/.test(lines[i])) lines[i] = '';
  // 《协纪》月表附录按月分段，段头「【m06】」是录入时的编号，去掉以后十几个「还有几条」分不出是哪个月：标上月份
  if (/\/B007\/20-31-/.test(path)) {
    const raw = src.replace(/\r/g, '').split('\n');
    for (let i = 0, m = ''; i < lines.length; i++) {
      m = /^#{1,6}\s*【m(\d\d)】/.exec(raw[i] ?? '')?.[1] ?? m;
      if (m && /^#{1,6}\s/.test(lines[i])) lines[i] = lines[i].replace(/^(#{1,6}\s+)(?:[一二三四五〇]、)?(还有几条|与推算(?:[（(].*[）)])?不合者)\s*$/, (_, h: string, t: string) => `${h}${['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][+m - 1]}月${t === '还有几条' ? '还有几条' : '与推算不合的几处'}`);
    }
  }
  // 《六壬大全》逐段稿的表头「段｜知识点」：两格都会被去掉，表就没了表头；后一格显示成「内容」
  if (strict) for (let i = 0; i < lines.length; i++) if (/^\|\s*段\s*\|\s*知识点\s*\|$/.test(lines[i])) lines[i] = '| 段 | 内容 |';
  // 先按原表头去掉位置列、表头清理后为空的列（原是内部字样）；知识稿里带「实现」列的开发检查表整张去掉
  // 表头注「（…页）」的列：条目后的页码去掉（如《解梦大全》主题索引「论梦 18–24」）
  const loc = (h: string) => LOC_COL.test(h) || (strict && LOC_COL_DRAFT.test(h));
  eachTable(
    lines,
    // 「#」栏整栏只有一条的（「1a」「1b」拆成两行：显示出来是「1」和一个空格）没有可看的，去掉
    (h, body) => loc(h) || (strict && lineRefCol(h, body)) || (!!h && !cleanText(h, titles, strict)) || (h === '#' && new Set(body.map((c) => c.replace(/[a-z]$/, ''))).size === 1),
    (head) => strict && head.includes('实现'),
    // 「#」栏里的「4a」「4b」是同一条拆成的两行：头一行显示「4」，接着的照旧空着（像合并的格）。原先两行都被当成叶次（「13c」）去掉，序号从 3 跳到 5（《开元占经》九百多格）
    (h, c) => (h === '#' ? c.replace(/^(\s*\d{1,4})a(\s*)$/, '$1$2') : strict && h === '出处' ? sourceCell(c) : /页[）)]/.test(h) ? c.replace(/\s*\d{1,3}(?:\s*[–-]\s*\d{1,3})?(?=\s*(?:[；;]|$))/g, '') : c),
    loc,
  );
  // 《六壬大全》分篇里「元首婚谐（2657）」的括注是原稿段号（第三轮 u1）
  if (/^knowledge\/liuren\/B045\//.test(path))
    for (let i = 0; i < lines.length; i++) lines[i] = lines[i].replace(/\s*[（(]\d{3,4}(?:\s*[、，,–-]\s*\d{3,4})*[）)]/g, '');
  // 代码块整块判断：含内部字样（脚本命令、哈希、路径）的整块不显示，其余原样
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('```')) continue;
    let j = i + 1;
    while (j < lines.length && !lines[j].startsWith('```')) j++;
    const block = lines.slice(i, j + 1).join('\n');
    if (INTERNAL.test(block) || (strict && DRAFT.test(block))) for (let k = i; k <= j && k < lines.length; k++) lines[k] = '';
    i = j;
  }
  let code = false;
  const out = lines.map((l) => {
    if (l.startsWith('```')) code = !code;
    if (code || l.startsWith('```') || !l.trim()) return l;
    // 格里写的「\|」是字，不是分栏（《协纪》卷十二祀典表「祭历代帝王庙」那一格原先被切成两格，字也丢了）；
    // 格先去掉两头空格再清：不然「丁所在 」「详见 」这种以「在」「见」收尾的格被当成删页码后的残句，整格没了
    if (l.trim().startsWith('|')) return l.replace(/\\\|/g, '\u0001').split('|').map((c) => (/^\s*:?-{2,}:?\s*$/.test(c) ? c : ` ${cleanText(c.trim().replace(/\u0001/g, '\\|'), titles, strict)} `)).join('|').trim();
    const m = l.match(/^(\s*(?:#{1,6}|[-*+]|\d+[.)])\s+)(.*)$/);
    if (m) {
      // 第九轮 T8（v14-T1）：知识稿里的校字记录「误字/点断：『开布』→开市；……」整行不给读者看（按句去会留下后半句）
      if (strict && /^(?:误字|点断|误字[/／]点断)[：:]/.test(m[2].trim())) return '';
      const rest = cleanText(m[2], titles, strict);
      return rest ? m[1] + rest : '';
    }
    return cleanText(l, titles, strict);
  });
  // 页码和编校编号在 cleanText 中剔除后，可能留下空的加粗标记。
  // 只整理知识稿里的残句，表内空格留给下一步清理，原稿、引用行号不变。
  if (strict) {
    let fenced = false;
    for (let i = 0; i < out.length; i++) {
      if (out[i].startsWith('```')) fenced = !fenced;
      if (fenced || !out[i].includes('****')) continue;
      out[i] = out[i]
        .replace(/正文止于\s*\*{4}\s*[；;。]?/g, '')
        .replace('附录从 **** 起，先讲', '附录先讲')
        .replace('下册封面在 ****（题「下冊」）', '下册封面题「下冊」')
        .replace(/^\*{4} 从 开头推断，/, '据篇首推断，')
        .replace(/\*{4}：/g, '');
    }
  }
  if (strict) {
    let last = '';
    for (let i = 0; i < out.length; i++) {
      const was = out[i], now = dropTitleNotes(was, path);
      // 逐页录的，同一条分在两页就有两个小标题：括号里的「图」「文后半」去掉后名字一样，留头一个
      out[i] = now !== was && /^#/.test(now) && now === last ? '' : now;
      if (/^#/.test(now)) last = now;
    }
  }
  // 括注、整句去掉后只剩一个标点的行
  if (strict) for (let i = 0; i < out.length; i++) if (/^\s*(?:[-*+]\s*)?[）)。；，、：]+\s*$/.test(out[i])) out[i] = '';
  // 清理后整列空白的列、整行空白的行去掉（表头可以空，如《八字合婚》纳音表）
  eachTable(out, (_h, body) => body.length > 0 && body.every((c) => !c));
  // 标题下面一直到下一个同级标题都空了，标题也去掉
  for (let i = 0; i < out.length; i++) {
    const h = out[i].match(/^(#{1,6})\s/);
    if (!h) continue;
    let j = i + 1;
    while (j < out.length && !out[j].trim()) j++;
    const next = out[j]?.match(/^(#{1,6})\s/);
    if (j >= out.length || (next && next[1].length <= h[1].length)) out[i] = '';
  }
  // 第三十批：标题不跳级。二级下面直接四级的（《剋择讲义》第一期、《玉管照神局》三处、《臞仙》下卷接上页的小节）显示成三级，同一层的兄弟标题一起降
  {
    const stack: [number, number][] = []; // [原稿级数, 显示级数]
    let fenced = false;
    for (let i = 0; i < out.length; i++) {
      if (out[i].startsWith('```')) fenced = !fenced;
      const h = fenced ? null : out[i].match(/^(#{1,6})(\s.*)$/);
      if (!h) continue;
      while (stack.length && stack[stack.length - 1][0] >= h[1].length) stack.pop();
      const shown = stack.length ? Math.min(h[1].length, stack[stack.length - 1][1] + 1) : h[1].length;
      stack.push([h[1].length, shown]);
      if (shown !== h[1].length) out[i] = '#'.repeat(shown) + h[2];
    }
  }
  // 段落、列表的最后一句以「；」收尾（后句被去掉或原稿如此）像没写完，改成句号（第三轮 u1、n1）
  code = false;
  for (let i = 0; i < out.length; i++) {
    if (out[i].startsWith('```')) code = !code;
    else if (!code && /；$/.test(out[i]) && !out[i].trim().startsWith('|') && !out[i + 1]?.trim()) out[i] = `${out[i].slice(0, -1)}。`;
  }
  // 《鳌头》表格上面那几句是今人的说明，跟着界面用简体（盲审六 x24m）；讲「辶」旁那条说的是繁体字形，五音的「徵」没有简体，都照留
  if (path === 'dianji/B013-表.md') for (let i = 0; i < out.length; i++) if (out[i].startsWith('>') && !out[i].includes('辶')) out[i] = out[i].split('徵').map((x) => toJian(x)).join('徵');
  dianjiPlain(out); // 速记、编号、套话换成给读者看的话
  // 「**动物**｜p187：…」去掉页码以后剩一个「｜」顶在冒号前（《解梦大全》下篇四百多条）
  return out.join('\n').replace(/｜(?=\s*[：:])/g, '').replace(/[\ue001-\uefff]/g, (c) => kept[c.charCodeAt(0) - 0xe001] ?? '');
}

const CN = '〇一二三四五六七八九十';
const cn2 = (n: number) => (n <= 10 ? CN[n] : n < 20 ? `十${CN[n - 10]}` : `${CN[Math.floor(n / 10)]}十${n % 10 ? CN[n % 10] : ''}`);
// 一百以上（开元占经一百二十卷）：103 一百零三、113 一百一十三、120 一百二十
const cn = (n: number): string => (n < 100 ? cn2(n) : `${CN[Math.floor(n / 100)]}百${n % 100 === 0 ? '' : n % 100 < 10 ? `零${CN[n % 100]}` : n % 100 < 20 ? `一${cn2(n % 100)}` : cn2(n % 100)}`);
/** 分篇标题：只取文件名，去编号页码，代号换成读者看得懂的名字。 */
export function cleanTitle(s: string, titles: Record<string, string> = {}): string {
  const last = s.split('/').pop()!.replace(/\.[a-z]+$/, '');
  const dirLast = s.split('/').slice(-2).join('/').replace(/\.[a-z]+$/, '');
  if (FILE_TITLE[dirLast]) return FILE_TITLE[dirLast];
  if (FILE_TITLE[last]) return FILE_TITLE[last];
  const detail = last.match(/^逐页-([A-E])/) ?? last.match(/^(\d{2})-段/);
  if (detail) return `详注（${cn(/[A-E]/.test(detail[1]) ? detail[1].charCodeAt(0) - 64 : Number(detail[1]))}）`;
  const juan = last.match(/^卷(\d+)-(\d+)$/);
  if (juan) return `卷${cn(Number(juan[1]))}至卷${cn(Number(juan[2]))}`;
  const t = cleanText(
    last
      .replace(/^B\d{3}-?/, '')
      .replace(/^\d{2}-¶\d+-\d+-/, '')
      .replace(/^[^-\s]+-\d+-/, '')
      .replace(/^\d{2}[a-z]?(-\d{2})?-/, '') // 「04a-卷七」的 a、b 是拆分序号，不给读者看
      .replace(/^part\d+-/, '')
      .replace(/[-_]/g, ' '),
    titles,
  );
  return TITLE_FIX[t] ?? t;
}
/** 文件名带整理用代号（j1j5 卷号、q7 期号、s1 段、04a 拆分序号）的几篇：按各篇一级标题写成读者看得懂的篇名（2026-12-16 创始人「典籍里怎么有这些数字字母」）。 */
const FILE_TITLE: Record<string, string> = {
  // 2026-12-16 创始人「一篇一篇人工起名」：按页码切开的分篇，篇名照该篇实际讲的章节逐篇写
  'B011-康熙本卷首-序凡例目录': '康熙本卷首 序、凡例、目录',
  'B012-永宁通书-地集一上': '地集卷一（上） 年家吉神、凶神注',
  'B012-永宁通书-地集一下': '地集卷一（下） 太岁吉凶神所临之方',
  'B012-永宁通书-地集二': '地集卷二 丛珠续论、罗经与分金',
  'B012-永宁通书-地集三': '地集卷三 阴宅、寿棺与生坟',
  'part1-天文历法与斗首禽星': '卷一至二 天文历法、斗首、禽星',
  'part2-用事吉日与嫁娶': '卷二末至卷三 用事吉日、嫁娶与岁时',
  'part3-营造居家': '卷三末至卷四 营造与居家诸事',
  'part4-丧葬与山向': '卷四末至卷五 祈福、丧葬与山向造命',
  'part5-十二月逐日宜忌': '卷六 十二月逐日宜忌',
  'part6-时家与年月日神煞': '卷七 择时、年月日神煞',
  'part7-造命制煞雷霆金精': '卷八 造命、制煞、雷霆、金精',
  'part8-六十年二十四山立成': '卷九 六十年二十四山立成',
  'part9-奇门与禽遁': '卷十 奇门与禽遁',
  'B050-剋择讲义-s1补录': '补录（一） 上册',
  'B050-剋择讲义-s2补录': '补录（二） 上册后半与下册前半',
  'B066-宝镜图八门九星': '宝镜图与八门九星',
  'B089-透地分金': '专题 透地六十龙与一百二十分金',
  'B089-六壬兵占': '专题 大六壬与兵占',
  'B089-奇门类': '专题 奇门',
  'B089-运气类': '专题 元本与运气',
  'B079-上卷': '上卷 握天枢',
  'B079-下卷-候气神符鳌极': '下卷（上） 候气、神符、天皇鳌极',
  'B079-下卷-合婚通天和天倪': '下卷（下） 合婚、通天策、和天倪',
  'B083-择吉术-2-吉日与协纪': '分册二 吉日选择与民间禁忌',
  'B083-择吉术-3-禽星易见': '分册三 禽星易见',
  'B099-武经总要-出军择日占候': '出军择日、择时与六壬军占（残卷）',
  'B043-演禽术逐条': '演禽术',
  'B101-解梦灵书-卷二杂占': '卷二 杂占',
  'B045/12-刻本自序目录与图': '卷首 刻本自序、目录与图',
  'B045/03-歌赋': '卷三 歌赋',
  'B045/04-括囊赋与军帐赋': '卷四 括囊赋、军帐赋等',
  'B045/05-兵占': '卷五 兵占',
  'B045/06-宿度分野': '卷六 宿度分野',
  'B045/07-课经集一-元首至繁昌': '卷七至十 课经集（一） 元首至繁昌',
  'B045/08-课经集二-繁昌至天祸': '卷七至十 课经集（二） 繁昌至天祸',
  'B045/09-课经集三-天祸至始终': '卷七至十 课经集（三） 天祸至始终',
  'B045/11-毕法赋': '卷十一至十二 毕法赋',
  '逐段/01-段0000-0879': '详注（一） 起例、神煞、课目',
  '逐段/02-段0880-1501': '详注（二） 十二天将与歌赋',
  '逐段/03-段1502-1788': '详注（三） 括囊赋等',
  '逐段/04-段1789-2653': '详注（四） 兵占与宿度分野',
  '逐段/05-段2654-3299': '详注（五） 课经：元首至三阳',
  '逐段/06-段3300-3999': '详注（六） 课经：三阳至三交',
  '逐段/07-段4000-4699': '详注（七） 课经：三交至天网',
  '逐段/08-段4700-5565': '详注（八） 课经：天网至始终',
  '逐段/09-段5566-5892': '详注（九） 毕法赋（上）',
  '逐段/10-段5892-6129': '详注（十） 毕法赋（下）',
  'B080/逐页-A-p001-p056': '详注（一） 导言与流行的合婚方法',
  'B080/逐页-B-p057-p122': '详注（二） 干支、四柱、胎元与命宫',
  'B080/逐页-C-p123-p180': '详注（三） 格局与吉神',
  'B080/逐页-D-p181-p230': '详注（四） 恶煞、夫妻星宫与婚例',
  'B080/逐页-E-p231-p280': '详注（五） 性情、桃花与和合',
  'B087/01-p001-p040': '通神论（上） 天道至官杀',
  'B087/02-p041-p080': '通神论（下）、六亲论（上）',
  'B087/03-p081-p121': '六亲论（下） 假从至贞元',
  'B087/04-阐微本补收': '阐微本补收',
  'B090/01-p001-p040': '卷一 括言、天池针法、第一至六层',
  'B090/02-p041-p080': '卷一至二 第六至第九层',
  'B090/03-p081-p120': '卷二 第九至第十九层',
  'B090/04-p121-p160': '卷二末至卷三 六十龙甲子之辨、浑天星度',
  'B090/05-p161-p200': '卷三末至卷四 分野分金、罗经定式与验龙歌诀',
  'B090/06-p201-p240': '卷四末与附录 三十八将、黄泉、罗经问答',
  'B091/01-p001-p039': '叙、目录、卷一',
  'B091/05-p157-p195': '卷五末至卷六 葬地图记、克择之事、吊宫喜忌图',
  'B091/06-p196-p232': '卷六末至卷七 二十四山喜忌、贵人禄马',
  'B091/02-p040-p078': '卷二至三 天地定位、砂法要诀（上）',
  'B091/03-p079-p117': '卷三至四 砂法要诀（下）、二十八宿度数',
  'B091/04-p118-p156': '卷四末至卷五 宿度过宫歌、穿山透地',
  'B092/01-p001-p040': '前言、第一至二章 阴阳五行与天干地支',
  'B092/02-p041-p080': '第三至五章 起名要领、全息起名法与实例',
  'B092/03-p081-p120': '第六至七章 姓名与命运、姓氏奥秘',
  'B092/04-p121-p160': '第八章 名著人物的姓名字号',
  'B092/05-p161-p200': '第八至九章 绰号赏析与张姓源流',
  'B092/06-p201-p228': '第九章 黄帝二十五子得姓与先秦姓氏',
  'B093/01-p001-p045': '前言、第一章 中国传统姓名概论',
  'B093/02-p046-p090': '第一至二章 命名之道、神秘的姓名',
  'B093/03-p091-p135': '第二至三章 姓名巫术与判断源流',
  'B093/04-p136-p180': '第三至五章 判断的观念、方法与五格',
  'B093/05-p181-p225': '第五至八章 五格批判、干支、音韵与卦象',
  'B093/06-p226-p272': '第八章 卦象判断与附录',
  'B094/01-p001-p040': '第一章 吉祥起名实例',
  'B094/02-p041-p080': '第二至三章 五行归类与全息起名法',
  'B094/03-p081-p115': '第三至四章 诗词取名与名人改名',
  'B094/04-p116-p147': '第五章 当代姓氏及其杰出人物',
  'B094/05-p148-p167': '第六章 起名最新汉字库',
  'B094/06-p168-p223': '附录 出生年月日时干支速查表',
  'B095/01-p001-p042': '前言、第一至二章 易经入门与好名的作用',
  'B095/02-p043-p084': '第三至四章 八字五行与五格数理',
  'B095/03-p085-p126': '第四至五章 数理一至八十一、十二生肖',
  'B095/04-p127-p168': '第五至七章 工商起名与六十四卦（乾至讼）',
  'B095/05-p169-p210': '第七章 六十四卦用字（讼至坎）',
  'B095/06-p211-p252': '第七章 六十四卦用字（离至艮）',
  'B095/07-p253-p294': '第七章 六十四卦用字（渐至未济）',
  'B095/08-p295-p313': '附录 起名常用字（十至十四画）',
  'B095/09-p314-p332': '附录 起名常用字（十四至二十七画）',
  'B096/01-p001-p055': '序与第一至七章 名字的格式与避重名',
  'B096/02-p056-p119': '第七至十七章 用字、男女起名与改名',
  'B096/03-p120-p138': '附录一至二 新百家姓、简化字总表',
  'B096/04-p139-p159': '附录三 第一批异体字表',
  'B014-选择求真-j1j5': '卷一、卷五 辨正与嫁娶、安床、作灶',
  'B014-选择求真-j1j5-床灶命课': '卷五 床灶命课',
  'B014-选择求真-j1j5-造命龙山天星': '卷一 造命、龙山、天星',
  'B014-选择求真-j2j3-补龙扶山造命': '卷二 补龙、扶山与造命',
  'B014-选择求真-j2j3-七政四余': '卷三 七政四余',
  'B014-选择求真-j2j3-用时': '卷二 用时',
  'B014-选择求真-j4-修方修应': '卷四 各种修应',
  'B014-选择求真-j4-造葬事类': '卷四 造葬事类',
  'B014-选择求真-j67-五行飞宫': '卷六、卷七 五行与飞宫',
  'B014-选择求真-j67-神煞义例': '卷六、卷七 神煞义例',
  'B014-选择求真-j8-辨伪诸神煞': '卷八 辨伪诸神煞',
  'B014-选择求真-j910-年月神煞': '卷九、卷十 年月神煞',
  'B050-q7-方位演卦斗首': '第七期 方位、演卦、斗首',
  'B050-q89-大六壬起例与占课': '第九期 大六壬起例与占课',
  'B050-q89-演禽法': '第九期 演禽法',
  'B050-q1011-造葬二十四山总局读法': '第十、十一期 造葬二十四山总局读法',
  'B050-q46-竖造山向凶神': '第六期 竖造山向凶神',
  '04a-卷七': '卷七',
  '04b-卷八': '卷八',
  '06a-卷十一至十二': '卷十一至十二',
  '06b-卷十三': '卷十三',
  '07a-卷十四': '卷十四',
  '07b-卷十五至十六': '卷十五至十六',
  '10a-卷二十': '卷二十（上） 气交变大论',
  '10b-卷二十': '卷二十（下） 五常政大论',
  '11a-卷二十一-六元正纪': '卷二十一（一） 六元正纪大论',
  '11b-卷二十一-六元正纪': '卷二十一（二） 六元正纪大论',
  '11c-卷二十一-六元正纪': '卷二十一（三） 六元正纪大论',
  '11d-卷二十一-六元正纪': '卷二十一（四） 六元正纪大论',
  '12a-卷二十一-刺法本病': '卷二十一（五） 刺法论',
  '12b-卷二十一-刺法本病': '卷二十一（六） 本病论',
  '13-卷二十二-至真要': '卷二十二 至真要大论',
  '01-¶1-1730-序目卷一卷二': '序、目录、卷一至二',
  '02-¶1731-4233-卷三卷四卷五上': '卷三至卷五上 透地六十龙、分金',
  '03-¶4234-5310-卷五卷六': '卷五下至卷六 禄马贵人、四柱法、用日法',
  '04-¶5311-6386-卷六末用时法三歌赋-卷七奇门类': '卷六末 用时法三歌赋、卷七 奇门类',
  '05-¶6387-8425-卷八奇门卷九六壬': '卷八 奇门、卷九 六壬',
  '06-¶8426-9890-卷十': '卷十 兵占',
  '07-¶9891-10767-卷十一杂用类': '卷十一 杂用类',
  '08-¶10768-11908-卷十二神煞类': '卷十二 神煞类',
  'B050-剋择讲义-下册补录': '补录（三） 下册',
  '14-卷二十三至二十四-后序': '卷二十三至二十四、后序',
  '01-卷首-卷一至二': '卷首、卷一至二',
};
/** 篇名里的「第 1 章」「第 31 节」写成「第一章」「第三十一节」。 */
export const cnOrdinal = (t: string) => t
  .replace(/第 ?(\d{1,3}) ?([章节期部卷])/g, (_, n: string, u: string) => `第${cn(Number(n))}${u}`)
  .replace(/第 ?(\d{1,3})[–～-](\d{1,3}) ?局/g, (_, a: string, b: string) => `第${cn(Number(a))}至${cn(Number(b))}局`)
  .replace(/(^|\s)\d{1,2}\.\s*/g, '$1') // 「11. 五格数理」的小节编号不要
  .replace(/(\d{1,3})[～~–](\d{1,3})/g, (_, a: string, b: string) => `${cn(Number(a))}至${cn(Number(b))}`)
  .replace(/^(\d{1,2}) ?画$/, (_, n: string) => `${cn(Number(n))}画`);
/** 《协纪》分篇按文件名取名时重复、跨卷的几篇，改成读得懂的篇名（第三轮 n1）。 */
const TITLE_FIX: Record<string, string> = {
  // 第四轮 J-12（n1）：卷十四只在一个篇名里出现；跨卷的写成「卷某至卷某」
  '前言目录 卷一上': '卷首与卷一（上） 本原一',
  '卷一下 本原一': '卷一（下） 本原一',
  '卷七 义例五 卷八上': '卷七至卷八（上） 义例五',
  '卷八 义例六': '卷八（下） 义例六',
  '卷十四 年表一': '年表详注（甲子至癸酉）',
  '卷十四至十九 年表': '卷十四至十九 年表（六十年）',
};

/** 泛称或接上篇的小标题，不拿来当篇名。 */
const GENERIC_HEAD = /^(正文|目录|全书|版本|书名页|.*体例|章首说明|附录标题|表的结构|机读表|逐字表|未见)|（续）|\(续\)|末[：:例]|之末|^衔接|疑点|页眉|后半$|说明」?$/;
/** 没有篇名的分段笔记：取清理后正文里第一个像样的二、三级标题（去编号、页码、括注），取不到返回空串。 */
export function noteTitle(cleaned: string): string {
  for (const l of cleaned.split('\n')) {
    const m = l.match(/^#{2,3}\s+(.+)/);
    if (!m || GENERIC_HEAD.test(m[1])) continue;
    const t = m[1]
      .replace(/[*`_]/g, '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/^[〇一二三四五六七八九十百]+、\s*/, '')
      .replace(/^\d+\s*[.、．]\s*/, '')
      .replace(/§\s*\d+/g, '')
      .replace(/\bp\.?\s*\d+(\s*[–—-]\s*p?\d+)?/gi, '')
      .replace(/第\s*\d+\s*页/g, '')
      .trim()
      .replace(/^[「『](.+)[」』]$/, '$1');
    if (t.length < 2 || GENERIC_HEAD.test(t) || INTERNAL.test(t)) continue;
    return t.length > 24 ? `${t.slice(0, 24)}…` : t;
  }
  return '';
}

/** 分段笔记的篇名取不到时，用一级标题括注里的章节名，如「（第 6 章 起名最新汉字库）」。 */
export function h1Title(raw: string): string {
  const m = raw.split('\n', 1)[0].match(/^#\s.*[（(](.+)[）)]\s*$/);
  const t = m ? cleanText(m[1].split(/[；;]/)[0].replace(/[（(][^）)]*[）)]/g, ''), {}, true).replace(/^[\s·]+|[\s·，,]+$/g, '') : '';
  return t.length > 24 ? `${t.slice(0, 24)}…` : t;
}

/** 不在 App 上列出的文件：扫描书签、交接稿、对照录文，以及只有总目与覆盖说明的总览页；
 *  B052 逐段原文与方剂表只作底本，频道用 B052-要点/ 精简稿（D-0028 Q113）。 */
export const HIDDEN_DOC = /扫描|书签|交接|handover|覆盖清单|对照-|对勘|B013-鳌头通书\.md$|B083-择吉术\.md$|\/B052\/\d\d/i;
