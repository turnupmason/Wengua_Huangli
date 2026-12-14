"""B029《周髀算经》docx 抽段：python -X utf8 -P -E extract.py <周髀算经.docx> <输出.txt>
输出每行「段号<TAB>docx段号<TAB>文字」；段号＝非空段序号（盘点所用「段 N」），docx段号＝含空段的 <w:p> 序号（空段段号记「-」）。
同时打印 sha256、字节数、<w:p> 总数、非空段数、字数。build.py 也 import 本文件的 read()。"""
import sys, zipfile, re, hashlib, html


def read(src):
    """返回 (原文件字节, [每个 <w:p> 的文字])；自闭合空段 <w:p .../> 也算一段。"""
    b = open(src, 'rb').read()
    x = zipfile.ZipFile(src).read('word/document.xml').decode('utf8')
    paras = re.findall(r'<w:p\b[^>]*/>|<w:p\b[^>]*>.*?</w:p>', x, re.S)
    return b, [html.unescape(''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, re.S))) for p in paras]


def nonempty(texts):
    """段号（1 起，只数非空段）→ 文字。"""
    return {i: t for i, t in enumerate([t for t in texts if t.strip()], 1)}


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    b, texts = read(src)
    rows, n = [], 0
    for i, t in enumerate(texts, 1):
        if t.strip():
            n += 1
            rows.append(f'{n}\t{i}\t{t}')
        else:
            rows.append(f'-\t{i}\t')
    open(dst, 'w', encoding='utf8').write('\n'.join(rows) + '\n')
    print('sha256', hashlib.sha256(b).hexdigest(), 'bytes', len(b))
    print('w:p', len(texts), 'nonempty', n, 'chars', sum(len(t) for t in texts))
