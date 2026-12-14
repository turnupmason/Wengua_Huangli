# B011《象吉通书》三册 docx → 逐段文本（只在本机草稿区，不进 Git：现代注释白话本受版权保护）。
# 段号口径（与 books/B011.md 一致）：word/document.xml 全文顺序数所有 <w:p>（含表格、文本框内段落），从 1 起。
# 每行：段号<TAB>标记<TAB>文字。标记：T=在表格内，X=在文本框内，I=段内有图（图片 rId 列于行尾 [img:rIdN]），空=普通段。
# 运行：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/extract.py <docx 目录> <输出目录>
#   默认 docx 目录 C:/Users/wtmas/Downloads。输出 B011-上.tsv／中／下，并核 sha256、段数（与 books/B011.md 第一节一致才继续）。
import hashlib, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
V = '{urn:schemas-microsoft-com:vml}'
BOOK = {
    '上': ('《象吉通书》上 最新注释 白话全译 (清)魏明远著 陈明注 中医古籍出版社2010.docx',
          'ad263a6a5c57b3e7985f8394c965b92928b48513ae871f84163edf9a4d17f3ec', 30090),
    '中': ('《象吉通书》中 最新注释 白话全译 (清)魏明远著 陈明注 中医古籍出版社2010.docx',
          '1f9b1ea8040f6a329aab5a47da286868c14206a5f15b22c106d306f18911cab4', 82330),
    '下': ('《象吉通书》下 最新注释 白话全译 (清)魏明远著 陈明注 中医古籍出版社2010.docx',
          'dc38c6856707aeaaca13b0a0016d47b38cbb8511c6677149803aba69132c5fbb', 41915),
}


def paras(xml):
    root = ET.fromstring(xml)
    parent = {c: p for p in root.iter() for c in p}
    for p in root.iter(W + 'p'):
        tags, a = set(), p
        while a in parent:
            a = parent[a]
            if a.tag == W + 'tbl':
                tags.add('T')
            if a.tag in (W + 'txbxContent',):
                tags.add('X')
        text = ''.join(t.text or '' for t in p.iter(W + 't'))
        imgs = [b.get(R + 'embed') for b in p.iter(A + 'blip')] + [b.get(R + 'id') for b in p.iter(V + 'imagedata')]
        imgs = [i for i in imgs if i]
        if imgs:
            tags.add('I')
        yield ''.join(sorted(tags)), text, imgs


def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else 'C:/Users/wtmas/Downloads')
    out = Path(sys.argv[2] if len(sys.argv) > 2 else '.')
    out.mkdir(parents=True, exist_ok=True)
    for vol, (fn, sha, n) in BOOK.items():
        f = src / fn
        b = f.read_bytes()
        assert hashlib.sha256(b).hexdigest() == sha, (vol, 'sha256 不符')
        with zipfile.ZipFile(f) as z:
            rows = list(paras(z.read('word/document.xml')))
        assert len(rows) == n, (vol, len(rows), n)
        with open(out / f'B011-{vol}.tsv', 'w', encoding='utf-8') as o:
            for i, (tag, text, imgs) in enumerate(rows, 1):
                o.write(f'{i}\t{tag}\t{text.replace(chr(9), " ")}' + (f' [img:{",".join(imgs)}]' if imgs else '') + '\n')
        print(vol, len(b), sha[:8], len(rows), '段', sum(len(t) for _, t, _ in rows), '字', sum(1 for _, _, im in rows if im), '段含图')


if __name__ == '__main__':
    main()
