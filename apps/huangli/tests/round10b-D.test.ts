// @vitest-environment node
/**
 * 第十轮复测 D 组：典籍里不许有整理时写给自己的话（p26-2、p26-3）；检索书名排第一（p26-N2）；「每部书怎么说」落到对应的篇（p26-6）。
 * 全库扫描走接口（与 App 看到的同一份文字），扫到就红，报书、行、原句。
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { docsFiles } from '../scripts/docsFiles';
import { handleKnowledgeRequest, resetKnowledgeIndex } from '../server/knowledge';
import { BOOK, cleanDoc } from '../src/domain/dianjiClean';
import { dropErrata } from '../src/domain/dianjiDraft';
import { bookHref, type DianjiIndex, type DianjiSearch } from '../src/domain/dianji';
import { EVENT_LIST } from '../src/domain/almanacShared';

const call = async (p: string) =>
  (await handleKnowledgeRequest(
    { method: 'GET', path: p.split('?')[0], params: new URLSearchParams(p.split('?')[1] ?? ''), authorization: 'Bearer x' },
    { files: docsFiles, supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
  )).body;

/** 每一类草稿话一条。放行的写在正则里（紧挨着的字），都是书里自己的话。 */
const DRAFT: [string, RegExp][] = [
  ['旧稿、分稿', /旧稿|舊稿|分稿|初稿|稿次|第一轮|非第[一二三]轮/],
  ['页面接续', /[续转接][下上][页頁叶葉段]|跨页|跨頁|续前页|前接上一|承上[页頁葉叶条]|[（(]承上/],
  ['左右叶、版心', /^#+ [LR]\b|[左右][叶葉](?!门)|[（(][左右][–-][左右]?[）)]|接下叶|版心|每页书口/],
  ['自检、核对', /(?<![宜而])自检(?!束|，防灾)|互核|已核|未核|核定|核数|复算|覆核|逐格核|看图核|倍放大|已全格/],
  ['事实点', /事实点|事实要点|无原书事实|无吉凶裁决|无新原文|无改表|只补断句|只改标点|不改字/],
  ['文件与扫描', /PDF|文字层|docx|JSON|扫描|补扫|重扫|图像不清|SS\s*号|DX\s*号|数字图书馆|数字化|条码|CIP/i],
  ['页码行号', /[（(](?:前言|目录|序|书)\s*\d+[）)]|(?:[一-鿿]{2} \d{2,3}；){4}|\/\s*书\s*\d|§|¶|\\#\d|(?<![A-Za-z])p\.?\s?\d|[（，、]行\s\d{2,}(?!\d|\s*(?:又|度|日|格|年|周))/],
  ['悬空的「见」「据」', /[，；、。（(]\s*(?:详|又|另|参)?(?:见|据)\s*[）)】〕；。，]/],
  ['校字指引', /疑作疑|疑作即|疑字|疑误表|列疑误|见[^，。；|「」]{0,10}疑误|缺字图|误字括注|→\s*改作|正文已按|已逐条/],
  ['整理交代', /存疑|待核|待考|待查|本文件|未逐字录|不转录|逐字录(?!，)|只录四库|整理者|录入|照印录|照记，未改/],
  ['孤零零的标记', /^(?!#).*[（(](?:续完?|完|见|略|同条|续[，,；].{0,6})[）)](?=\s*(?:[：:|，。；]|$))|^\s*(?:[-*]\s*)?[）)。；，、：]+\s*$/],
  ['断句', /，，|。。|；；|：：|（）|「」|『』|（[，；、。]|[，；、：]）|，。|[，；：]\s+[，；。]|[＝=]\s*[；。、]|(?:^|[；。])\s*起为/],
  ['内部说法', /旧录|首轮|首輪|不入软件|知识库|数据文件|入库时|篇已记|\*\*新增\*\*|封底标记|扉页印|：复述|装订错入/],
  ['做产品的打算', /(?:^|流派[^。]*。)\s*可用：|只能提示|不进规则|不作规则|规则库|命中清单|黄历可用|资料可用|可做[「成规查提]|可直接[作编]|若上线|用户|对比卡|知识卡片|需方位功能|可能去向|择时功能|「问卦」/],
  ['残留的编号、出处', /an\.整行|·[〕】]|【白话】\s*起：|》-(?:\*\*|）)|末–）|[（(]下 \d{3}|目录：[^，。]{2,20} \d+；|本片(?!刻)|不重录|（[前上下后]一[段节]）|`[A-Za-z0-9_*-]{4,}`|《[^》]+》-[a-z0-9]|idx|==|&&|无新事实|复述。|（下接）|今人\s*$/],
  ['整理时的编号、套话', /^#{1,6}\s+\d{1,3}[.、．]\s*(?!\d)|\*\*白话说明|「白话说明」|(?:^|[。\s])查法：|原文如此|疑漏[「字排]|此处不展开|删存说明|按语末尾/], // 2026-12-25 视觉总监 20
  ['日期', /2026-\d\d-\d\d(?!（| [甲乙丙丁戊己庚辛壬癸]| 黄历)/],
];
/** 书里原话或给读者的说明，逐条列；新增要写明出处。 */
const OK: RegExp[] = [
  /元辰有隐、见，/, // 康熙本卷二：元辰有隐有见
  /\| 龙（见） \|/, // 二十八宿吞啖表：龙现
  /前一甲子日 2026-10-17/, // 《禽星易见》推算例的日期
];

describe('全库没有草稿话', () => {
  beforeAll(() => resetKnowledgeIndex());
  it('58 部逐篇逐行扫', async () => {
    const idx = (await call('/api/knowledge/index')) as DianjiIndex;
    const books = idx.fields.flatMap((f) => f.books);
    expect(books.length).toBeGreaterThanOrEqual(58);
    const bad: string[] = [];
    // iPhone 没有扩展 B 区以后的字形，显示成方框：都要在 scripts/build-zaozi.py 拼的那份字体里（2026-12-25 视觉总监 深色高 8）
    const made = new Set([.../'WG Zaozi';[^}]*unicode-range: ([^;}]*)/.exec(readFileSync('src/ui/dianji/dianjiPages.css', 'utf8'))![1].matchAll(/U\+([0-9a-f]+)/g)].map((m) => String.fromCodePoint(parseInt(m[1], 16))));
    const rare = new Set<string>();
    for (const b of books)
      for (const d of b.docs) {
        const { text } = (await call(`/api/knowledge/doc?p=${encodeURIComponent(d.path)}`)) as { text: string };
        for (const c of text.match(/[\u{20000}-\u{3ffff}]/gu) ?? []) if (!made.has(c)) rare.add(c);
        text.split('\n').forEach((l, i) => {
          const line = l.replace(/\]\([^)]*\)/g, ']').replace(BOOK, '书'); // 书里自己的话先遮掉，和清理时用同一份
          for (const [kind, re] of DRAFT) {
            const m = re.exec(line);
            if (m && !OK.some((x) => x.test(line))) bad.push(`${kind}｜${d.path}:${i + 1}｜…${line.slice(Math.max(0, m.index - 30), m.index + 40)}…`);
          }
        });
      }
    if (process.env.SCAN_OUT) (await import('node:fs')).writeFileSync(process.env.SCAN_OUT, bad.join('\n'));
    expect(bad.slice(0, 30)).toEqual([]);
    expect([...rare].join('')).toBe('');
  });
});

const book = async (id: string) => (await call(`/api/knowledge/doc?p=${encodeURIComponent(`dianji/${id}.md`)}`)) as { text: string };

describe('p26-6 每部书落到讲这件事的那一节', () => {
  it('逐事逐书：落点的标题书里都有', async () => {
    const NAMES = ['《玉匣记》', '《协纪辨方书》', '《诹吉便览》', '《鳌头通书》', '《臞仙肘后神枢》', '《董公选择日要览》', '《历学会通》', '《剋择讲义》'];
    const heads = new Map<string, Set<string>>();
    for (const n of NAMES)
      for (const { id: ev } of EVENT_LIST)
        for (const m of '子丑寅卯辰巳午未申酉戌亥') {
          const q = new URLSearchParams(bookHref(n, ev, m)!.split('?')[1]);
          const id = q.get('b')!;
          if (!heads.has(id)) heads.set(id, new Set((await book(id)).text.split('\n').filter((l) => /^##/.test(l)).map((l) => l.replace(/^#+\s*/, '').trim())));
          const s = q.get('s');
          if (s === null) expect(id, `${n} ${ev}`).toBe('B050'); // 只有《剋择讲义》没讲的事才到封面
          else expect([...heads.get(id)!], `${n} ${ev} ${m}`).toContain(s);
        }
  });
  it('几处抽看；不给事项仍到封面', () => {
    const s = (n: string, ev?: string, m?: string) => new URLSearchParams(bookHref(n, ev, m)!.split('?')[1]).get('s');
    expect(s('《玉匣记》', 'jiaqu')).toBe('十五、婚嫁');
    expect(s('《鳌头通书》', 'chuxing')).toBe('出行与行船');
    expect(s('《董公选择日要览》', 'jiaqu', '寅')).toBe('正月（寅月：立春、雨水）');
    expect(bookHref('《玉匣记》')).toBe('#/dianji/book?b=B018');
  });
});

it('p26-N1 「每本书的白话讲解都免费」：每部第一篇都是白话讲解', async () => {
  const idx = (await call('/api/knowledge/index')) as DianjiIndex;
  for (const b of idx.fields.flatMap((f) => f.books)) expect(b.docs[0].title, b.title).toBe('白话讲解');
});

describe('p26-N2 搜书名，同名书排第一', () => {
  it.each([['枕中记', '《枕中记》'], ['《枕中记》', '《枕中记》'], ['玉匣记', '《玉匣记》'], ['選擇', '《选择》']])('%s', async (q, title) => {
    const r = (await call(`/api/knowledge/search?q=${encodeURIComponent(q)}`)) as DianjiSearch;
    expect(r.hits[0].book).toBe(title);
  });
  it('两个字的常用词不当书名：搜「择吉」照旧按书目次序', async () => {
    const r = (await call(`/api/knowledge/search?q=${encodeURIComponent('择吉')}`)) as DianjiSearch;
    expect(r.hits[0].book).not.toBe('《择吉术》');
  });
});

describe('出口清理：去的是记号，书里的话不动（p26-2、p26-3）', () => {
  const clean = (l: string) => cleanDoc(l, {}, 'knowledge/zeri/B007/02.md');
  it.each([
    ['- 某日大吉（旧稿第九节第 5 条）。', '- 某日大吉。'],
    ['- 甲子日宜出行（癸，转下页）', '- 甲子日宜出行癸'],
    ['- 月德在丙（见行 123）。', '- 月德在丙。'],
    ['- 分级只能提示。', '- 分级仅供参考。'],
  ])('%s', (a, b) => expect(clean(a)).toBe(b));
  it.each([
    '- 凡不录者，皆无大碍；见龙在田，利见大人。', // 古书自己的「不录」「见」
    '- 伏见此日有风，主岁稔。',
    '- 《协纪》天火按月推，两说都有。',
    '- 明嘉靖三十五年（1556）刊。', // 年份不是页码
    '- 宝应元年（762）岁在壬寅；郭璞（276–324）字景纯。',
    '- 无翁姑者亦可用；日辰全吉，无不将亦可用：嫁娶吉日本宽。',
  ])('不动：%s', (l) => expect(clean(l)).toBe(l));
  it('疑误表整段去，宋人新校正留下', () => {
    const t = ['**本篇疑误**：', '', '| 段 | 原文 | 处理 | 说明 |', '|---|---|---|---|', '| 1 | 『甲』 | 改 | 印误 |', '| 2 | 『其令』 | 存 | 新校正云：别本作「其政」 |', '', '正文'];
    dropErrata(t);
    expect(t).toHaveLength(8);
    expect(t.join('\n')).not.toMatch(/印误|疑误/);
    expect(t.join('\n')).toContain('『其令』：新校正云');
    expect(t[7]).toBe('正文');
  });
});
