# B033 覆盖核对（S2）：data/B033-pages.md 逐页表 ↔ 四册 PDF 页数；查漏页、重页、状态空白；有原书文件时顺带核 sha256 与字节数（S1）。
# 用法：python3 -X utf8 -P -E coverage.py [书文件目录，默认 /Users/masonliu/Desktop/Mac数据/Huangli/Recorded]
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import hashlib, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b033lib import DATA

SRC = sys.argv[1] if len(sys.argv) > 1 else '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded'
PAGES = {1: 165, 2: 122, 3: 73, 4: 128}
SHA = {'七政推步1.pdf': '324cbfd6c251a2ba3c59ac5b92739dec3b6a3041e976a998daf2029325504e1f',
       '七政推步2.pdf': '7d9116d7d6100f4122a763cd60cde447bad7eb4038ac423341dc7b2f2542784c',
       '七政推步3.pdf': '32ef54abad03353eb7e72a281f7dfba43fe56e3c37b177e25469a31ebb869a81',
       '七政推步4.pdf': 'e8564752b27e03d7563079755194f3ddac024d60b7bf9d3ffd152c8036334846',
       '七政推步.docx': '5799a943efd1a3d72feecbba86fd0af1ce33259e34dfdd4db5c07329a2e77728'}
VOL = {'第一册': 1, '第二册': 2, '第三册': 3, '第四册': 4}
seen, vol, bad = {v: [] for v in PAGES}, 0, []
for line in open(os.path.join(DATA, 'B033-pages.md'), encoding='utf8'):
    if line.startswith('## '):
        vol = next((v for k, v in VOL.items() if k in line), 0)
    m = re.match(r'\| (\d+) \|', line)
    if vol and m:
        c = [x.strip() for x in line.strip().strip('|').split('|')]
        seen[vol].append(int(c[0]))
        if not c[3]:
            bad.append('册%d 页%s 状态空' % (vol, c[0]))
ok = True
for v, n in PAGES.items():
    miss = sorted(set(range(1, n + 1)) - set(seen[v])); dup = sorted(p for p in set(seen[v]) if seen[v].count(p) > 1)
    print('册%d：PDF %d 页｜表 %d 行｜漏 %s｜重 %s' % (v, n, len(seen[v]), miss or 0, dup or 0))
    ok &= not miss and not dup and len(seen[v]) == n
print('合计 %d 页，表 %d 行；状态空 %d' % (sum(PAGES.values()), sum(len(x) for x in seen.values()), len(bad)), *bad, sep='\n')
if os.path.isdir(SRC):
    try:
        import pymupdf as fitz
    except ImportError:
        fitz = None
    for f, h in SHA.items():
        p = os.path.join(SRC, f)
        if not os.path.exists(p):
            print(f, '不在', SRC); continue
        got = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        pc = len(fitz.open(p)) if fitz and f.endswith('.pdf') else '—'
        print('%s｜%d 字节｜页 %s｜sha256 %s' % (f, os.path.getsize(p), pc, '合' if got == h else '不合 ' + got))
        ok &= got == h and (pc == '—' or pc == PAGES[int(f[4])])
print('通过' if ok and not bad else '未通过')
