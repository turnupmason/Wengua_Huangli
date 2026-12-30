/**
 * 典籍检索的小件：繁简字表展开、白话→古书用词提示、分段笔记取篇名。
 */
import { search, termPattern, variantTable } from '../server/knowledge';
import { searchHints, searchNotes } from '../src/domain/dianji';
import { cleanDoc, cleanText, h1Title, noteTitle } from '../src/domain/dianjiClean';
import { parseMarkdown } from '../src/ui/dianji/Markdown';

describe('繁简通查', () => {
  const v = variantTable(
    JSON.stringify({
      chars: {
        0: { z: '发', fan: '發', fan_all: [{ z: '發' }, { z: '髮' }] },
        1: { z: '开', fan: '開' },
        2: { z: '人', fan: '人' },
      },
    }),
  );
  it('一简多繁：简体查得到各个繁体，繁体也查得到简体', () => {
    expect(termPattern('发', v).test('理髮')).toBe(true);
    expect(termPattern('发', v).test('發財')).toBe(true);
    expect(termPattern('髮', v).test('发')).toBe(true);
    expect(termPattern('開人', v).test('开人')).toBe(true);
    expect(termPattern('开', v).test('关')).toBe(false);
  });
  it('没有异写的字不进表；正则符号照字面查', () => {
    expect(v.has('人')).toBe(false);
    expect(termPattern('a.b', v).test('axb')).toBe(false);
    expect(termPattern('[发]', v).test('[發]')).toBe(true);
  });
});

describe('白话提示', () => {
  it('开业→开市、开张；搬家→移徙、入宅；没有就空', () => {
    expect(searchHints('开业 吉日')).toEqual([{ word: '开业', alts: ['开市', '开张'] }]);
    expect(searchHints('搬家').map((h) => h.alts)).toEqual([['移徙', '入宅']]);
    expect(searchHints('结婚')[0].alts).toContain('嫁娶');
    expect(searchHints('装修')[0].alts).toEqual(['修造', '动土']);
    expect(searchHints('签约')[0].alts).toEqual(['立券交易']);
    expect(searchHints('涉害')).toEqual([]);
  });
  it('赤狗日：书里没有，说清是民间习俗（第五轮 J-19）', () => {
    expect(searchNotes('赤狗日')[0]).toMatch(/民间习俗.*古书里没有/);
    expect(searchNotes('涉害')).toEqual([]);
  });
});

describe('分段笔记的篇名', () => {
  it('跳过「正文」「目录」与接上篇的小标题，去编号、括注', () => {
    expect(noteTitle('## 正文\n### 〇、目录\n### 一、天道\n### 二、地道')).toBe('天道');
    expect(noteTitle('## 正文\n### 一、二十一 官杀（续）\n### 二、二十二 伤官')).toBe('二十二 伤官');
    expect(noteTitle('## 版本信息（据图照实）\n## 全书篇目表\n## 罗经层次总表（据目次）')).toBe('罗经层次总表');
    expect(noteTitle('### 二、§3「姓名要遵循五格数理规则」')).toBe('姓名要遵循五格数理规则');
    expect(noteTitle('## 正文\n只有正文')).toBe('');
  });
});

describe('「通胜」联想到通书', () => {
  it('简繁都提示通书、象吉通书', () => {
    expect(searchHints('通胜')[0].alts).toEqual(['通书', '象吉通书']);
    expect(searchHints('通勝 开市')[0].alts).toContain('象吉通书');
  });
});

describe('显示前清理（第二轮试用：草稿外露）', () => {
  const k = (s: string) => cleanDoc(s, {}, 'knowledge/x/B999-x.md');
  it('分段笔记取不到篇名时用一级标题括注里的章节名', () => {
    expect(h1Title('# B094《宝宝起名实用宝典》PDF p148–p167（第 6 章 起名最新汉字库）\n## 覆盖清单')).toBe('第 6 章 起名最新汉字库');
    expect(h1Title('# B092《五行起名详解》PDF p041–p080（第二章 五格数理；附表）')).toBe('第二章 五格数理');
    expect(h1Title('# 没有括注')).toBe('');
  });
  it('知识稿：编辑记号、扫描说明整句去掉，书的内容保留；含内部字样的括注只去括注', () => {
    expect(k('蚕室（原作蚕宝[?]）、蚕命。')).toBe('蚕室（原作蚕宝）、蚕命。');
    expect(k('天乙贵人在丑。末有图，文本层不可见。')).toBe('天乙贵人在丑。');
    expect(k('### 2. 各笔画组字数（本段）\n甲 5 字')).toBe('### 各笔画组字数\n甲 5 字');
    expect(k('## 更正表\n| 旧 | 新 |\n|---|---|\n| 甲 | 乙 |\n## 正文\n丙')).toBe('\n\n\n\n## 正文\n丙');
    expect(k('## 旧录遗漏的知识点\n- 归忌只忌搬家')).toBe('## 还有几条\n- 归忌只忌搬家');
    expect(k('象辞要点：天地得位。')).toBe('象辞大意：天地得位。');
  });
  it('白话书页不套用知识稿的从严过滤（「本页」是正文用语）', () => {
    expect(cleanDoc('本页按原书卷次讲解。', {}, 'dianji/B007.md')).toBe('本页按原书卷次讲解。');
  });
  it('表格：页码、分段稿等位置列去掉；带「实现」列的开发表整张去掉；空表头的表保留（《八字合婚》纳音表）', () => {
    expect(k('| 篇目 | 书页 | 分段稿 |\n|---|---|---|\n| 序 | 1–3 | 01 |')).toBe('| 篇目 |\n|---|\n| 序 |');
    expect(k('| # | 检查 | 实现 |\n|---|---|---|\n| 1 | 单名 | 甲 |')).toBe('\n\n');
    const t = cleanDoc('| | |\n|---|---|\n| 甲子乙丑 海中金 | 丙寅丁卯 炉中火 |', {}, 'dianji/B080.md');
    expect(parseMarkdown(t)[0]).toMatchObject({ t: 'table', rows: [['甲子乙丑 海中金', '丙寅丁卯 炉中火']] });
  });
  it('整句去掉后不留半个「**」；粗体里的句号挪到粗体外', () => {
    expect(cleanText('**读音。** 工具按本书逐项检查：')).toBe('**读音**。');
    expect(cleanText('**选定丁亥日。**')).toBe('**选定丁亥日**。');
  });
});

describe('检索：同一小节只列一条', () => {
  const doc = ['# 表', '', '## 入宅吉日', '', '**这是什么**：入宅就是搬进新家。', '', '比如甲子日入宅。', '', '| 日 | 说 |', '| --- | --- |', '| 甲子 | 入宅 |', '', '## 论归火', '', '**入宅总论**：', '', '- 大杀白虎入中宫之日不宜入宅。', '', '## 逐条', '', ...Array.from({ length: 14 }, (_, i) => `- 第${i}条：入宅第${i}日。`)].join('\n');
  const built = { index: { docCount: 1, fields: [{ id: 'zeri', books: [{ id: 'B001', title: '《试书》', field: 'zeri', docs: [{ path: 'x.md', title: '白话讲解' }] }] }] } } as never;
  it('小节名和下面的话并成一条；起个头的带上下一句，不再单列；长的单子照旧一条条', async () => {
    const r = await search(async () => doc, built, '入宅');
    expect(r.hits.filter((h) => h.heading === '入宅吉日').map((h) => [h.text, !!h.table])).toEqual([['这是什么：入宅就是搬进新家。', false], ['甲子 入宅', true]]);
    expect(r.hits.filter((h) => h.heading === '论归火').map((h) => h.text)).toEqual(['入宅总论：大杀白虎入中宫之日不宜入宅。']);
    expect(r.hits.filter((h) => h.heading === '逐条')).toHaveLength(14);
    expect([r.total, r.books[0].n]).toEqual([17, 17]);
  });
  it('只命中小节名的也列；会员的篇目按同样的数法说有几处', async () => {
    expect((await search(async () => '## 入宅\n\n看下表。', built, '入宅')).hits.map((h) => [h.heading, h.text])).toEqual([['入宅', '看下表。']]);
    const two = { index: { docCount: 2, fields: [{ id: 'zeri', books: [{ id: 'B001', title: '《试书》', field: 'zeri', docs: [{ path: 'a.md', title: '白话讲解' }, { path: 'x.md', title: '全部表格' }] }] }] } } as never;
    expect((await search(async (p) => (p === 'a.md' ? '## 别的' : doc), two, '入宅', { free: true })).locked).toBe(17);
  });
});
