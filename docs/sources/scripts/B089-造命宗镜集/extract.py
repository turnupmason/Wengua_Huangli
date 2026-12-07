"""B089《造命宗镜集》docx 逐段抽取（只用标准库）。
用法: python -I extract.py <造命宗镜集.docx> <输出目录>
输出: paras.tsv（段号\t样式\t文本，段号从 1 起，含空段），stats.txt
书文件与输出都不进 Git（输出含原文与译文全文）。
"""
import sys, zipfile, hashlib, re, os
import xml.etree.ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
SHA = '3850fa8b9512b6d1b805f8bd54cc29b72ca1fb5c8f47d2e359d4c7c869c61658'

def para_text(p):
    out = []
    for el in p.iter():
        if el.tag == W + 't':
            out.append(el.text or '')
        elif el.tag == W + 'tab':
            out.append('\t')
        elif el.tag in (W + 'br', W + 'cr'):
            out.append('\n')
    return ''.join(out)

def main(src, outdir):
    data = open(src, 'rb').read()
    h = hashlib.sha256(data).hexdigest()
    assert h == SHA, f'sha256 不符: {h}'
    z = zipfile.ZipFile(src)
    root = ET.fromstring(z.read('word/document.xml'))
    body = root.find(W + 'body')
    rows = []
    # 只取 body 下的段落与表格（表格内段落逐格展开，标记 T）
    for child in body:
        if child.tag == W + 'p':
            sty = child.find(f'{W}pPr/{W}pStyle')
            rows.append((sty.get(W + 'val') if sty is not None else '', para_text(child)))
        elif child.tag == W + 'tbl':
            for p in child.iter(W + 'p'):
                rows.append(('TABLE', para_text(p)))
    os.makedirs(outdir, exist_ok=True)
    with open(os.path.join(outdir, 'paras.tsv'), 'w', encoding='utf-8') as f:
        for i, (s, t) in enumerate(rows, 1):
            f.write(f"{i}\t{s}\t{t.replace(chr(9), ' ').replace(chr(10), ' / ')}\n")
    nonempty = sum(1 for _, t in rows if t.strip())
    chars = sum(len(re.sub(r'\s', '', t)) for _, t in rows)
    with open(os.path.join(outdir, 'stats.txt'), 'w', encoding='utf-8') as f:
        f.write(f'sha256 {h}\nparas {len(rows)}\nnonempty {nonempty}\nchars {chars}\n')
    print(len(rows), nonempty, chars)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
