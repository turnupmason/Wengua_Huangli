"""B018 另本（汇刊本刻本）逐页录文 → 仓库机读文件，并核页码对应。

用法：python -X utf8 -P -E huikan-import.py <录文目录 pNNN.txt> <仓库根>
录文：AI 逐页看图录入（每页一个 pNNN.txt：# PDF / 版心 / 类型 / 篇题 / --- / 正文逐列一行；
      双行小注〔〕，表格「【表】」行后逐行以「｜」分格；看不清 □ 或 字[?]）。
输出：docs/sources/data/B018-huikan-wen.json（逐页结构）与 .txt（人读）；
      并按版心叶数核「上卷第 n 叶 a 面 = PDF 16+2n、b 面 = PDF 17+2n；目录第 n 叶 a 面 = PDF 2+2n」。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json
src, root = sys.argv[1], sys.argv[2]
NUM = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}

def cn2int(s):
    s = s.replace('廿', '二十').replace('卅', '三十')
    if s == '十': return 10
    m = re.fullmatch(r'([一二三四五六七八九])?十([一二三四五六七八九])?', s)
    if m: return (NUM[m[1]] if m[1] else 1) * 10 + (NUM[m[2]] if m[2] else 0)
    if len(s) == 2 and all(c in NUM for c in s): return NUM[s[0]] * 10 + NUM[s[1]]  # 四八 式
    if len(s) == 1 and s in NUM: return NUM[s]
    return None

def expected(n):
    """PDF 页 → (卷, 叶, 面)。"""
    if n == 1: return ('扉页', None, None)
    if n in (2, 3): return ('序', 1, 'ab'[n - 2])
    if 4 <= n <= 17: return ('目錄', (n - 2) // 2, 'ab'[n % 2])
    if 18 <= n <= 147: return ('上卷', (n - 16) // 2, 'ab'[n % 2])
    return ('书目信息页', None, None)

pages, problems = [], []
for n in range(1, 149):
    raw = open(os.path.join(src, f'p{n:03d}.txt'), encoding='utf-8').read().splitlines()
    head, body = raw[:raw.index('---')], raw[raw.index('---') + 1:]
    meta = {k: v for k, v in (re.match(r'(版心|类型|篇题)：(.*)', h).groups() for h in head if re.match(r'(版心|类型|篇题)：', h))}
    assert head[0].strip() == f'# PDF {n:03d}', (n, head[0])
    juan, ye, mian = expected(n)
    bx = meta.get('版心', '')
    m = re.search(r'(目錄|上卷)\s*([一二三四五六七八九十廿卅]+)', bx)
    seen = cn2int(m[2]) if m else None
    if seen is not None and seen != ye: problems.append(f'PDF {n}: 版心叶 {m[2]}={seen}，推算 {ye}')
    pages.append({'pdf': n, 'juan': juan, 'ye': ye, 'mian': mian, 'banxin': bx, 'banxin_ye_seen': seen,
                  'type': meta.get('类型', ''), 'titles': meta.get('篇题', ''), 'lines': [l for l in body if l.strip()]})

out = os.path.join(root, 'docs/sources/data/B018-huikan-wen')
json.dump({'book': 'B018 另本：增补选择通书玉匣记（文和堂藏版，上卷 65 叶；九州出版社 2014《增补四库未收方术汇刊》第一辑影印）',
           'note': 'AI 逐页看图录入；照原字形录繁体，不改字；〔〕双行小注；[?] 存疑；□ 不可辨。AI 录入整理；创始人 2026-12-06 授权默认审定。',
           'pages': pages}, open(out + '.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(out + '.txt', 'w', encoding='utf-8') as f:
    f.write('B018 另本《增补选择通书玉匣记》逐页录文（PDF 页 1–148；书页＝卷・叶・面）\n')
    for p in pages:
        f.write(f"\n==== PDF {p['pdf']:03d} ｜ {p['juan']} {p['ye'] or ''}{p['mian'] or ''} ｜ {p['type']} ｜ {p['titles']}\n")
        f.write('\n'.join(p['lines']) + '\n')
seen_ok = sum(1 for p in pages if p['banxin_ye_seen'] is not None)
print(f'页数 {len(pages)}；版心叶数看得见 {seen_ok} 页，与推算不合 {len(problems)} 页')
for x in problems: print(' ', x)
