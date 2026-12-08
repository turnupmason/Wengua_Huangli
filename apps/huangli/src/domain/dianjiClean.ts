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
/** 这些标题下的整节不显示。 */
const INTERNAL_SECTION = /复现|覆盖|逐页|盘点|存疑|待补|进度|交付|台账|自检|校验|分工|数据文件|分篇|与已收资料对照|对照\s*$|版对照|对照（|与现行|合并|交接|讹字|误印|待核|候选|产品|黄历的关系|与黄历|书志|版本判定|有无$|交付范围/;

/** 一段文字：台账编号换书名，去页码、段号、版本号、英文括注，含内部字样的句子整句去掉。 */
export function cleanText(s: string, titles: Record<string, string> = {}): string {
  let t = s
    .replace(/B\d{3}(?=\s*《)/g, '')
    .replace(/B(\d{3})(?!\d)/g, (_, n) => titles[`B${n}`] ?? '')
    .replace(/[a-z]+(?:-[a-z]+)*@\d+\.\d+\.\d+/g, '')
    .replace(/片段\s*[A-Z]\d+[：:]?/g, '')
    .replace(/[（(]可编程[^）)]*[）)]/g, '')
    .replace(/可编程/g, '可推算')
    .replace(/[（(][^（）()]*?\bp\d{2,3}[^（）()]*?[）)]/g, '')
    .replace(/\bp\d{2,3}(?:\s*[–\-~]\s*p?\d{2,3})?/g, '')
    .replace(/[（(]\s*段[\s\d–\-、，,]*[）)]/g, '')
    .replace(/段\s*\d+(?:\s*[–\-]\s*\d+)?/g, '')
    .replace(/[（(][^（）()]*(?:书页|PDF|叶\s*\d|\d[RL])[^（）()]*[）)]/g, '')
    .replace(/[（(]?\s*书页\s*[\d–\-~、，,\s]+[）)]?/g, '')
    .replace(/[（(]?\[\d{2,5}\](?:\s*[–\-]\s*\[\d{2,5}\])?[）)]?/g, '')
    .replace(/[（(]?¶\d+(?:\s*[–\-]\s*¶?\d+)?[）)]?/g, '')
    .replace(/[（(]\s*[A-Za-z][^（）()]*[）)]/g, '');
  // 按句（。；;）切开，含内部字样的整句去掉
  t = t
    .split(/(?<=[。；;])/)
    .filter((c) => !INTERNAL.test(c))
    .join('');
  return t
    .replace(/[（(]\s*[，、；;·]?\s*[）)]/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s，、；;：:·]+/, '')
    .trim();
}

/** 整篇 Markdown：去掉一级标题（页面已有书名）、开头的出处引用块与内部小节（行留空，行号不变）。 */
export function cleanMarkdown(src: string): string {
  const lines = src.replace(/\r/g, '').split('\n');
  let skipLevel = 0;
  return lines
    .map((l, i) => {
      const h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const level = h[1].length;
        if (level === 1) return '';
        if (skipLevel && level <= skipLevel) skipLevel = 0;
        if (!skipLevel && INTERNAL_SECTION.test(h[2])) skipLevel = level;
      }
      if (skipLevel) return '';
      if (i < 30 && l.startsWith('>')) return ''; // 篇首引用块全是出处与整理说明
      return l;
    })
    .join('\n');
}

/** 整篇清理后再逐行清理文字：表格逐格、标题与列表保留记号；代码块整块判断；行号不变。 */
export function cleanDoc(src: string, titles: Record<string, string> = {}): string {
  const lines = cleanMarkdown(src).split('\n');
  // 代码块整块判断：含内部字样（脚本命令、哈希、路径）的整块不显示，其余原样
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('```')) continue;
    let j = i + 1;
    while (j < lines.length && !lines[j].startsWith('```')) j++;
    if (INTERNAL.test(lines.slice(i, j + 1).join('\n'))) for (let k = i; k <= j && k < lines.length; k++) lines[k] = '';
    i = j;
  }
  let code = false;
  const out = lines.map((l) => {
    if (l.startsWith('```')) code = !code;
    if (code || l.startsWith('```') || !l.trim()) return l;
    if (l.trim().startsWith('|')) return l.split('|').map((c) => (/^\s*:?-{2,}:?\s*$/.test(c) ? c : ` ${cleanText(c, titles)} `)).join('|').trim();
    const m = l.match(/^(\s*(?:#{1,6}|[-*+]|\d+[.)])\s+)(.*)$/);
    if (m) {
      const rest = cleanText(m[2], titles);
      return rest ? m[1] + rest : '';
    }
    return cleanText(l, titles);
  });
  // 表格里整行只剩空格的去掉；标题下面一直到下一个同级标题都空了，标题也去掉
  for (let i = 0; i < out.length; i++) if (/^\|[\s|]*\|$/.test(out[i]) && !/^\|[\s|:-]*-[\s|:-]*\|$/.test(out[i])) out[i] = '';
  for (let i = 0; i < out.length; i++) {
    const h = out[i].match(/^(#{1,6})\s/);
    if (!h) continue;
    let j = i + 1;
    while (j < out.length && !out[j].trim()) j++;
    const next = out[j]?.match(/^(#{1,6})\s/);
    if (j >= out.length || (next && next[1].length <= h[1].length)) out[i] = '';
  }
  return out.join('\n');
}

const CN = '〇一二三四五六七八九十';
const cn = (n: number) => (n <= 10 ? CN[n] : n < 20 ? `十${CN[n - 10]}` : `${CN[Math.floor(n / 10)]}十${n % 10 ? CN[n % 10] : ''}`);
/** 分篇标题：只取文件名，去编号页码，代号换成读者看得懂的名字。 */
export function cleanTitle(s: string, titles: Record<string, string> = {}): string {
  const last = s.split('/').pop()!.replace(/\.[a-z]+$/, '');
  const detail = last.match(/^逐页-([A-E])/) ?? last.match(/^(\d{2})-段/);
  if (detail) return `详注（${cn(/[A-E]/.test(detail[1]) ? detail[1].charCodeAt(0) - 64 : Number(detail[1]))}）`;
  const juan = last.match(/^卷(\d+)-(\d+)$/);
  if (juan) return `卷${cn(Number(juan[1]))}至卷${cn(Number(juan[2]))}`;
  return cleanText(
    last
      .replace(/^B\d{3}-?/, '')
      .replace(/^[^-\s]+-\d+-/, '')
      .replace(/^\d{2}(-\d{2})?-/, '')
      .replace(/^part\d+-/, '')
      .replace(/[-_]/g, ' '),
    titles,
  );
}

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

/** 不在 App 上列出的文件：扫描书签、交接稿、对照录文，以及只有总目与覆盖说明的总览页。 */
export const HIDDEN_DOC = /扫描|书签|交接|handover|覆盖清单|对照-|B013-鳌头通书\.md$|B083-择吉术\.md$/i;
