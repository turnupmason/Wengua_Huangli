"""B013 S2：逐页覆盖表。读知识库 part1–part9 的覆盖表（书页或书页段），展开到每一书页，加上前言目录 001–019，
写 books/B013/fugai.md（一页一行：书页、PDF 页（0 起）与左右半、分篇、内容、状态），并核：书页 0–987 漏页数、PDF 页 0–493 漏页数。
用法（仓库根）：python -X utf8 -P -E docs/sources/scripts/B013-鳌头通书/s2_fugai.py"""
import re, os, glob
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')
KB = os.path.join(ROOT, 'docs', 'knowledge', 'zeri', 'B013')
OUT = os.path.join(ROOT, 'docs', 'sources', 'books', 'B013', 'fugai.md')
pages = {}
pages[0] = ('—', '封面背面（空白）', '已看（空白；S1 页脚核对）')
for n in range(1, 20):
    pages[n] = ('盘点', '封面、钟义明序、目录（目录与版心卷界差异见 knowledge B013-鳌头通书.md 二节）', '已读（2026-12-06 盘点；2026-12-14 页脚复核）')
for f in sorted(glob.glob(os.path.join(KB, 'part*.md'))):
    part = os.path.basename(f)[:5]
    for line in open(f, encoding='utf-8'):
        m = re.match(r'^\|\s*(\d{3})(?:\s*[–-]\s*(\d{3}))?\s*\|(.*)\|\s*$', line)
        if not m: continue
        a = int(m.group(1)); b = int(m.group(2) or a)
        cells = [c.strip() for c in m.group(3).split('|')]
        cells = [c for c in cells if not re.match(r'^(PDF\s*)?\d+[LR]?(–\d+[LR]?)?(/半)?$', c) and c not in ('卷之四', '卷之五')]
        content, status = (cells[0], cells[-1]) if len(cells) > 1 else (cells[0] if cells else '', '已录')
        for n in range(a, b + 1):
            if n not in pages or pages[n][0] in ('盘点',) or '范围外' in pages[n][2] or '边界' in pages[n][2]:
                pages[n] = (part, content, status)
pages.setdefault(987, ('补', '现代附页：武陵出版书目广告（part9 覆盖表止于 986）', '已看（2026-12-14 看图），现代附页不录'))
miss = [n for n in range(0, 988) if n not in pages]
pdf_miss = [i for i in range(494) if not any(n // 2 == i for n in pages)]
with open(OUT, 'w', encoding='utf-8', newline='\n') as w:
    w.write('# B013《鳌头通书大全》逐页覆盖表（S2）\n\n')
    w.write('> 由 [s2_fugai.py](../../scripts/B013-鳌头通书/s2_fugai.py) 从知识库 part1–part9 覆盖表展开生成（相邻分篇重叠页取版心所属一篇）；勿手改。AI 录入整理；创始人 2026-12-06 授权默认审定。\n')
    w.write(f'> 书页 N 在 0 起 PDF 页 N//2（奇数左半、偶数右半；S1 已逐页对页脚）。**书页 0–987 共 {988} 页，漏页 {len(miss)}；PDF 页 0–493 共 494 页，漏页 {len(pdf_miss)}。**\n\n')
    w.write('| 书页 | PDF(0起) | 分篇 | 内容 | 状态 |\n|---|---|---|---|---|\n')
    for n in range(0, 988):
        p = pages.get(n, ('？', '漏', '漏'))
        w.write(f'| {n:03d} | {n // 2}{"L" if n % 2 else "R"} | {p[0]} | {p[1]} | {p[2]} |\n')
print('书页', len(pages), '漏', miss, 'PDF 漏', pdf_miss)
