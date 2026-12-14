# B011 卷十至十二（上 17747–30090、中 1–57562）去重读本：段号口径同 extract.py（全文顺序数 <w:p>，从 1 起）。
# 与 extract.py 不同处：每段只取「本段自己的字」（不含段内嵌套文本框的字），并丢掉 mc:Fallback 里的段（同一文本框的备份副本）。
# 这样文本框里的表格、两栏月份只出现一次。输出 <段号>\t<标记>\t<文字>，丢弃项不输出（段号仍按全书计）。
# 运行：python -X utf8 -P -E j10-12-dump.py <docx 目录> <输出目录>  → j10-12-上.tsv、j10-12-中.tsv（只放草稿区，不进 Git）
import sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from extract import BOOK, W  # noqa: E402

MC = '{http://schemas.openxmlformats.org/markup-compatibility/2006}'
RANGE = {'上': (17747, 30090), '中': (1, 57562)}


def run(vol, src, out):
    root = ET.fromstring(zipfile.ZipFile(src / BOOK[vol][0]).read('word/document.xml'))
    parent = {c: p for p in root.iter() for c in p}
    a, b = RANGE[vol]
    with open(out / f'j10-12-{vol}.tsv', 'w', encoding='utf-8') as o:
        for i, p in enumerate(root.iter(W + 'p'), 1):
            if not a <= i <= b:
                continue
            x, fb, tags = p, False, ''
            while x in parent:
                x = parent[x]
                if x.tag == MC + 'Fallback':
                    fb = True
                if x.tag == W + 'tbl' and 'T' not in tags:
                    tags += 'T'
                if x.tag == W + 'txbxContent' and 'X' not in tags:
                    tags += 'X'
            if fb:
                continue
            own = []
            stack = list(p)
            while stack:  # 深度优先、保持次序，遇嵌套文本框不进
                n = stack.pop(0)
                if n.tag == W + 'txbxContent':
                    continue
                if n.tag == W + 't':
                    own.append(n.text or '')
                stack[0:0] = list(n)
            o.write(f'{i}\t{tags}\t{"".join(own).strip()}\n')


src, out = Path(sys.argv[1]), Path(sys.argv[2])
for v in RANGE:
    run(v, src, out)
print('ok')
