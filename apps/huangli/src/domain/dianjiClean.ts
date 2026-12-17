/**
 * 「典籍」显示前的清理（创始人 2026-12-06：给读者看的只能是书本身的内容）。
 * 去掉：整理过程、覆盖范围、页码段号、核对说明、与本 App 的对照、文件名、分篇代号、英文工作记号；
 * 台账编号换成书名；整篇的覆盖清单、存疑、复现、交接等内部小节整节去掉。
 * 知识稿原文不动，只在显示与检索时过滤。行数保持不变（删掉的行留空），检索结果的行号与显示一致。
 * 这是兜底；书目、书名、介绍另在 dianjiBooks.ts 人工撰写，tests/knowledge.test.ts 逐篇扫描禁用词。
 */

/** 含这些字样的句子整句不显示。 */
export const INTERNAL =
  /己语|己語|引语|引語|【提示】|≤\s*15|无新增事实|無新增事實|產品|AI|Claude|字小|存疑|程序|产品|测试|JSON|App|现行|审定|录入|整理|盘点|覆盖|逐页|逐条|逐段|逐格|分篇|候选|入口|本表为准|页码|书页|核对|校核|待核|待考|主会话|sha256|Desktop|docs\/|sources\/|knowledge\/|\.(json|jsonl|tsv|md|py|js|mjs|pdf|PDF|docx|txt)\b|Git|台账|创始人|交付|OCR|转录|看图|渲染|PDF|已录|规则集|底本|沿用旧版|代码|编程|脚本|校勘|校对|卷界|区间|笔记者|会话|录文|图版|草稿|检查|照录|照印|待对照|待补|体例约定|名目增删|印本|排印|格全符|全合|逐小节|版心|补白|空白頁|空白页|书志|下栏|上栏|(?:例式|订讹|续至)\s*\d{3,4}|[A-Za-z]{4,}/;
/**
 * 知识稿（docs/knowledge/ 的整理笔记）另加的整句过滤：更正与录入记录、扫描与实现说明、稿次代号、删页码后的残句
 * （第二轮 AI 用户试用：「更正表」「缺扫」「文本层不可见」「演变图在 顶」「符合率…可以直接写成算法」等外露）。
 * 白话书页（docs/dianji/）不套用：那里的「本页」「空白」是正文用语。
 */
export const DRAFT =
  /更正|重拍|dpi|数据去向|UTF-8|\btsv\b|\braw\b|NCL 本|另觅他本|注译者|知识点|遗漏的|未载的|分段稿|分叉稿|稿次|\d{2}\s*稿|图核|图确认|缺扫|扫描|影像|文本层|未实现|外部数据|外部表|需外部|译注本|推算校验|机读|疑点|KX|建议改|仓库|符合率|写成算法|下半页|半页|卷[〇一二三四五六七八九十]+完|空白|本页|本段|他段|各段|演变图|\d+\s*幅|输[入出][：:]|回验|校记|放大|刘本|孙本|本稿|主稿|据图|可删|读不清|待查|自拟|整理者|任务书|叶序|校验|人工复核|需定阈值|阈值\s*T\d|pdf|首行表头|问卦可用|对问卦|不改软件|软件可能用的是|名人表另备|\{"|(?<![人代家宋唐明清])笔记|[在跨见]\s+(?:[顶底；;，。、]|$)/;
/** 知识稿里这些标题下的整节不显示（编辑过程，不是书的内容）。 */
const DRAFT_SECTION =
  /取用神算法|回归测试|可编程程度|更正|疑点|机读|校记|不确定|回验|问题的回答|本段未见|逐题|(?:^|、)Q\d|检查规则|页码换算|对勘|分段稿|图核|【?j\d|建议改|脚本|争议点|扫描|影像|差异|书目事实|版本信息|页面|^\(?[a-d]\)|^[a-d]\d\s/;
/** 知识稿里这些小标题改名：书的内容保留，只换掉编辑口吻的标题。 */
const DRAFT_HEADING: [RegExp, string][] = [
  [/^.*(?:遗漏|漏记|未收|未记|缺|未载|没有)的知识点.*$/, '补记'],
  [/^注译者知识点.*$/, '今人注'],
  [/本段要点/, '要点'],
  [/可(?:推算|编程)的?(?:算法|方法清单)/, '推法'],
];

/** 这些标题下的整节不显示。 */
const INTERNAL_SECTION = /复现|覆盖|逐页|盘点|存疑|待补|进度|交付|台账|自检|校验|分工|数据文件|分篇|与已收资料对照|对照\s*$|版对照|对照（|与现行|合并|交接|讹字|误印|待核|候选|产品|黄历的关系|与黄历|书志|版本判定|有无$|交付范围|在哪里用到这本书/;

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
    .replace(/\s+vs\.?\s+/g, '与')
    .replace(/[（(][^（）()]*原印[^（）()]*[）)]/g, '')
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

/** 一段文字：台账编号换书名，去页码、段号、版本号、英文括注，含内部字样的句子整句去掉。strict：知识稿，另套 DRAFT。 */
export function cleanText(s: string, titles: Record<string, string> = {}, strict = false): string {
  let t = s
    // 编辑记号：[?]、(?)；粗体里的句号挪到粗体外，免得按句切开后留下半个「**」
    .replace(/\s*(?:\[\?\]|[（(]\?[）)])/g, '')
    // 「敬堂[?敬安]」：疑当作某字；「四[鳊?]」：原印字迹不清（第三轮 u4）
    .replace(/\[\?\s*([^\]\s]+)\]/g, '（疑作$1）')
    .replace(/\[([^\]\s?]+)\?\]/g, '$1（字迹不清）')
    .replace(/\*\*(.+?)\*\*/g, (m, x: string) => (/[。；;]$/.test(x) ? `**${x.slice(0, -1)}**${x.slice(-1)}` : m))
    .replace(/B\d{3}(?=\s*《)/g, '')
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
    .replace(/段\s*\d+(?:\s*[–\-]\s*\d+)?/g, '')
    // 影印本的叶面记号：「149R」「129L–130R」（右、左半叶）只去记号，括注里的书名、歌名留着；表格里只写「13c」「254＝1a」的格是叶次
    .replace(/\*\*\d{1,3}[RL]\*\*[\s　]*/g, '')
    .replace(/\s*\d{1,3}[RL](?:\s*[–\-、]\s*\d{1,3}[RL])*\b\s*/g, '')
    .replace(/^\s*(?:\d{1,4}＝)?\d{1,3}[a-p]\s*$/, '')
    .replace(/[（(][^（）()]*(?:书页|PDF|[叶葉]\s*\d)[^（）()]*[）)]/g, '')
    .replace(/[（(]?\s*书页\s*[\d–\-~、，,\s]+[）)]?/g, '')
    .replace(/[（(]?\[\d{2,5}\](?:\s*[–\-]\s*\[\d{2,5}\])?[）)]?/g, '')
    .replace(/[（(]?¶\d+(?:\s*[–\-]\s*¶?\d+)?[）)]?/g, '')
    .replace(/[（(]\s*[A-Za-z][^（）()]*[）)]/g, '');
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
      .replace(/象辞要点/g, '象辞大意');
  // 含内部字样的括注只去括注，不连累整句（如标题「各笔画组字数（本段）」）
  // 第二十轮 M7：表格栏名「上栏」「下栏」本身是书的版式（B101 卷一分上中下三栏），不当内部字样
  const bad = (c: string) => (INTERNAL.test(c) && !/^\s*[上中下]栏\s*$/.test(c)) || (strict && DRAFT.test(c));
  t = t.replace(/[（(][^（）()]*[）)]/g, (m) => (bad(m) ? '' : m));
  // 按句（。；;）切开，含内部字样的整句去掉
  t = t
    .split(/(?<=[。；;])/)
    .filter((c) => !bad(c))
    .join('');
  // 整句去掉后落单的「**」去掉（不然页面上露出两个星号）
  if ((t.match(/\*\*/g) ?? []).length % 2) t = t.replace(/\*\*(?!.*\*\*)/, '');
  if (strict) t = dropCodes(t);
  return t
    .replace(/[（(〔【]\s*[，、；;·]?\s*[）)〕】]/g, '')
    .replace(/\s{2,}/g, ' ')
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
    .replace(/<!--[\s\S]*?-->/g, '')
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
        const head = strict ? DRAFT_HEADING.reduce((t, [re, to]) => t.replace(re, to), h[2]) : h[2];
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
const LOC_COL_DRAFT = /^(?:叶|页行|段|分段原号|原号|出处页|行号|脚本|文件|机读表?)$/;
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

/** 整篇清理后再逐行清理文字：表格逐格、标题与列表保留记号；代码块整块判断；行号不变。path 在 knowledge/ 下的按知识稿从严。 */
export function cleanDoc(src: string, titles: Record<string, string> = {}, path = ''): string {
  const strict = path.startsWith('knowledge/');
  const lines = cleanMarkdown(src, strict).split('\n');
  // 先按原表头去掉位置列、表头清理后为空的列（原是内部字样）；知识稿里带「实现」列的开发检查表整张去掉
  // 表头注「（…页）」的列：条目后的页码去掉（如《解梦大全》主题索引「论梦 18–24」）
  const loc = (h: string) => LOC_COL.test(h) || (strict && LOC_COL_DRAFT.test(h));
  eachTable(
    lines,
    (h) => loc(h) || (!!h && !cleanText(h, titles, strict)),
    (head) => strict && head.includes('实现'),
    (h, c) => (/页[）)]/.test(h) ? c.replace(/\s*\d{1,3}(?:\s*[–-]\s*\d{1,3})?(?=\s*(?:[；;]|$))/g, '') : c),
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
    if (l.trim().startsWith('|')) return l.split('|').map((c) => (/^\s*:?-{2,}:?\s*$/.test(c) ? c : ` ${cleanText(c, titles, strict)} `)).join('|').trim();
    const m = l.match(/^(\s*(?:#{1,6}|[-*+]|\d+[.)])\s+)(.*)$/);
    if (m) {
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
  // 段落、列表的最后一句以「；」收尾（后句被去掉或原稿如此）像没写完，改成句号（第三轮 u1、n1）
  code = false;
  for (let i = 0; i < out.length; i++) {
    if (out[i].startsWith('```')) code = !code;
    else if (!code && /；$/.test(out[i]) && !out[i].trim().startsWith('|') && !out[i + 1]?.trim()) out[i] = `${out[i].slice(0, -1)}。`;
  }
  return out.join('\n');
}

const CN = '〇一二三四五六七八九十';
const cn2 = (n: number) => (n <= 10 ? CN[n] : n < 20 ? `十${CN[n - 10]}` : `${CN[Math.floor(n / 10)]}十${n % 10 ? CN[n % 10] : ''}`);
// 一百以上（开元占经一百二十卷）：103 一百零三、113 一百一十三、120 一百二十
const cn = (n: number): string => (n < 100 ? cn2(n) : `${CN[Math.floor(n / 100)]}百${n % 100 === 0 ? '' : n % 100 < 10 ? `零${CN[n % 100]}` : n % 100 < 20 ? `一${cn2(n % 100)}` : cn2(n % 100)}`);
/** 分篇标题：只取文件名，去编号页码，代号换成读者看得懂的名字。 */
export function cleanTitle(s: string, titles: Record<string, string> = {}): string {
  const last = s.split('/').pop()!.replace(/\.[a-z]+$/, '');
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
  'B050-剋择讲义-s1补录': '上册要点补录',
  'B050-剋择讲义-s2补录': '上下册要点补录（续）',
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
  '02-¶1731-4233-卷三卷四卷五上': '卷三至卷五上',
  '03-¶4234-5310-卷五卷六': '卷五下至卷六',
  '04-¶5311-6386-卷六末用时法三歌赋-卷七奇门类': '卷六末 用时法三歌赋、卷七 奇门类',
  '05-¶6387-8425-卷八奇门卷九六壬': '卷八 奇门、卷九 六壬',
  '07-¶9891-10767-卷十一杂用类': '卷十一 杂用类',
  '08-¶10768-11908-卷十二神煞类': '卷十二 神煞类',
  'B050-剋择讲义-下册补录': '下册补录',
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
