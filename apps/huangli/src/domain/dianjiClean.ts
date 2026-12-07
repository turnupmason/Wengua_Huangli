/**
 * 「典籍」显示前的清理（创始人 2026-12-06：内部语句一律不上 App）。
 * 去掉：审定标记与 AI／整理过程的说法、台账编号（换成书名）、PDF 页码与段号、文件路径与文件名、规则集版本、「底本待核」，
 * 以及整篇的覆盖清单、存疑、交接等内部小节。知识稿原文不动，只在显示与检索时过滤。
 * 行数保持不变（删掉的行留空），检索结果的行号与显示一致。
 */

/** 含这些字样的句子整句不显示。 */
const INTERNAL = /AI|Claude|字小|存疑|程序|产品|测试|JSON|App|现行规则|黄历现行|审定|录入|整理者|整理人|整理稿|盘点|sha256|Desktop|docs\/|sources\/|knowledge\/|\.(json|jsonl|tsv|md|py|js|mjs|pdf|PDF|docx|txt)\b|Git|台账|创始人|交付|OCR|转录|看图|渲染|PDF|逐格|已录|规则集|底本待核|沿用旧版|candidates|ZHENGLI|AUDIT|HANDOFF/;
/** 这些标题下的整节不显示。 */
const INTERNAL_SECTION = /复现|覆盖|逐页|逐段|盘点|存疑|待补|进度|交付|台账|自检|校验|分工|整理说明|数据文件|分篇|与已收资料对照|合并|交接|讹字|误印|待核/;

/** 一段文字：台账编号换书名，去页码、段号、版本号，含内部字样的句子整句去掉。 */
export function cleanText(s: string, titles: Record<string, string> = {}): string {
  let t = s
    .replace(/B\d{3}(?=\s*《)/g, '')
    .replace(/B(\d{3})(?!\d)/g, (_, n) => titles[`B${n}`] ?? '')
    .replace(/[a-z]+(?:-[a-z]+)*@\d+\.\d+\.\d+/g, '')
    .replace(/[（(]可编程[^）)]*[）)]/g, '')
    .replace(/可编程/g, '可推算')
    .replace(/[（(][^（）()]*?\bp\d{2,3}[^（）()]*?[）)]/g, '')
    .replace(/\bp\d{2,3}(?:\s*[–\-~]\s*p?\d{2,3})?/g, '')
    .replace(/[（(]\s*段[\s\d–\-、，,]*[）)]/g, '')
    .replace(/段\s*\d+(?:\s*[–\-]\s*\d+)?/g, '');
  // 按句（。；;）切开，含内部字样的整句去掉
  t = t
    .split(/(?<=[。；;])/)
    .filter((c) => !INTERNAL.test(c))
    .join('');
  return t
    .replace(/[（(]\s*[，、；;]?\s*[）)]/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s，、；;：:]+/, '')
    .trim();
}

/** 整篇 Markdown：去掉开头的出处引用块与内部小节（行留空，行号不变）。 */
export function cleanMarkdown(src: string): string {
  const lines = src.replace(/\r/g, '').split('\n');
  let skipLevel = 0;
  return lines
    .map((l, i) => {
      const h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const level = h[1].length;
        if (skipLevel && level <= skipLevel) skipLevel = 0;
        if (!skipLevel && level > 1 && INTERNAL_SECTION.test(h[2])) skipLevel = level;
      }
      if (skipLevel) return '';
      if (i < 30 && l.startsWith('>')) return ''; // 篇首引用块全是出处与整理说明
      return l;
    })
    .join('\n');
}

/** 整篇清理后再逐行清理文字：表格逐格、标题与列表保留记号；代码块原样；行号不变。 */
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
  return lines
    .map((l) => {
      if (l.startsWith('```')) code = !code;
      if (code || l.startsWith('```') || !l.trim()) return l;
      if (l.trim().startsWith('|')) return l.split('|').map((c) => (/^\s*:?-{2,}:?\s*$/.test(c) ? c : ` ${cleanText(c, titles)} `)).join('|').trim();
      const m = l.match(/^(\s*(?:#{1,6}|[-*+]|\d+[.)])\s+)(.*)$/);
      if (m) {
        const rest = cleanText(m[2], titles);
        return rest ? m[1] + rest : '';
      }
      return cleanText(l, titles);
    })
    .join('\n');
}

/** 文件标题：去掉编号、页码段号与内部字样，如「逐页-A-p001-p056」→「逐页 A」。 */
export function cleanTitle(s: string, titles: Record<string, string> = {}): string {
  return cleanText(
    s
      .replace(/\.[a-z]+$/, '')
      .replace(/^\d{2}(-\d{2})?-/, '')
      .replace(/^part\d+-/, '')
      .replace(/(^|[-/ ])[pP]\d{3}(?=-|$)/g, '')
      .replace(/段\d{4}(-\d{4})?/g, '')
      .replace(/[-_]/g, ' '),
    titles,
  ).replace(/\s*\/\s*$/, '');
}

/** 不在 App 上列出的文件（扫描书签、交接稿等）。 */
export const HIDDEN_DOC = /扫描|书签|交接|handover|覆盖清单/i;
