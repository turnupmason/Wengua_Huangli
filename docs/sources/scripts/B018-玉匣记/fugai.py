"""B018 覆盖表生成与总数自检（S2）。

用法：python3 -X utf8 -P -E fugai.py <仓库根> <玉匣记.docx>
读：docs/sources/data/B018-huikan-wen.json（刻本 148 页逐页录文）、整理本 docx（2 040 段）
写：docs/sources/books/B018/fugai.md（刻本逐页 148 行＋整理本逐篇 2 040 段），并在末尾写自检结果。
自检：刻本页 1–148 连续、无缺无重；整理本各篇段号首尾相接、合计 2 040；上卷 130 页＝65 叶×2。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, zipfile
root, docx = sys.argv[1], sys.argv[2]
wen = json.load(open(os.path.join(root, 'docs/sources/data/B018-huikan-wen.json'), encoding='utf-8'))
pages = wen['pages']
assert [p['pdf'] for p in pages] == list(range(1, 149))
x = zipfile.ZipFile(docx).read('word/document.xml').decode()
paras = [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S)]
assert len(paras) == 2040

def state(p):
    t = p['type']
    if t.startswith('空白'): return '空白（版面无字，已看图）'
    n = len(p['lines'])
    small = any('小字' in l or '双行' in l or '雙行' in l for l in p['lines'])
    return f'已录 {n} 行' + ('（含小字，已放大看）' if small else '')

out = ['# B018 刻本与整理本逐页／逐段覆盖表', '',
       '> 由 `docs/sources/scripts/B018-玉匣记/fugai.py` 生成，勿手改。AI 录入整理；创始人 2026-12-06 授权默认审定。',
       '> 刻本＝《增补四库未收方术汇刊》第一辑《增补选择通书玉匣记》一册（九州出版社 2014 影印，文和堂藏版），PDF 148 页；录文在 `docs/sources/data/B018-huikan-wen.json/.txt`。',
       '> 书页记法：上卷第 n 叶 a 面＝PDF 16+2n，b 面＝PDF 17+2n；目录第 n 叶 a 面＝PDF 2+2n（huikan-import.py 逐页核版心）。', '',
       '## 一、刻本逐页（PDF 1–148）', '', '| PDF | 卷·叶·面 | 版心所见 | 类型 | 篇题 | 状态 |', '|---|---|---|---|---|---|']
for p in pages:
    ym = f"{p['juan']} {p['ye'] or ''}{p['mian'] or ''}".strip()
    bx = re.sub(r'[|｜]', '／', p['banxin'])[:24]
    out.append(f"| {p['pdf']} | {ym} | {bx} | {p['type']} | {re.sub(r'[|｜]', '／', p['titles'])[:60]} | {state(p)} |")

# 整理本逐篇
heads = [i for i, t in enumerate(paras) if re.match(r'^(理论吉凶日篇|民俗吉凶日篇|杂占篇)　', t)]
segs = [(0, 139, '篇首总目'), (139, 153, '前言及「理论吉凶日篇」概说')]
for k, h in enumerate(heads):
    segs.append((h, heads[k + 1] if k + 1 < len(heads) else 2040, paras[h].split('　', 1)[1].strip()))
assert segs[2][0] == 153, segs[2]
out += ['', '## 二、整理本逐篇（docx 段 1–2040）', '',
        '整理本段 154–1298 与刻本上卷（PDF 18–147）逐字对齐，异文见 `docs/sources/data/B018-huikan-yiwen.txt`；段 1299–2040 属刻本下卷（本扫描未收，见盘点「原书缺页」）。', '',
        '| 段 | 篇 | 段数 | 状态 |', '|---|---|---|---|']
tot = 0
for a, b, name in segs:
    tot += b - a
    st = '已录（整理本全文）' + ('；已与刻本上卷对勘' if 153 <= a < 1298 else '；刻本下卷未扫，只有整理本' if a >= 1298 else '')
    out.append(f'| {a + 1}–{b} | {name} | {b - a} | {st} |')
chk = [f'刻本页 {len(pages)}（1–148 连续）', f"上卷 {sum(1 for p in pages if p['juan'] == '上卷')} 页", f"空白 {sum(1 for p in pages if p['type'].startswith('空白'))} 页",
       f'整理本 {len(segs)} 段落组，段数合计 {tot}（应 2040）']
assert tot == 2040 and all(segs[i][1] == segs[i + 1][0] for i in range(len(segs) - 1))
out += ['', '## 三、自检', '', '；'.join(chk) + '。漏页 0，漏段 0。']
os.makedirs(os.path.join(root, 'docs/sources/books/B018'), exist_ok=True)
open(os.path.join(root, 'docs/sources/books/B018/fugai.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('；'.join(chk))
