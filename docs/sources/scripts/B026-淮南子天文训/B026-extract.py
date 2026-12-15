"""B026《淮南子·天文训》docx 逐段抽取：打印 sha256、字节数、段数（含空段），并把每段写到 out 目录的 paras.txt（¶n<TAB>正文）。
用法：python -X utf8 -P -E B026-extract.py <docx 路径> <输出目录>
文件不进 Git；输出只放草稿区。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import hashlib, os, re, sys, zipfile

def paras(path):
    xml = zipfile.ZipFile(path).read('word/document.xml').decode('utf-8')
    body = xml.split('<w:body>', 1)[1]
    out = []
    # 自闭合空段（<w:p .../>）也算一段：本文件末尾有一个，Word 共 95 段
    for p in re.findall(r'<w:p(?:\s[^>]*?)?/>|<w:p(?:\s[^>]*)?>.*?</w:p>', body, flags=re.S):
        out.append(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
    return out

if __name__ == '__main__':
    src, outdir = sys.argv[1], sys.argv[2]
    data = open(src, 'rb').read()
    ps = paras(src)
    print('bytes', len(data))
    print('sha256', hashlib.sha256(data).hexdigest())
    print('paragraphs(all)', len(ps), 'nonempty', sum(1 for p in ps if p.strip()), 'empty', [i for i, p in enumerate(ps, 1) if not p.strip()])
    xml = zipfile.ZipFile(src).read('word/document.xml').decode('utf-8')
    assert len(ps) == xml.count('<w:p ') + xml.count('<w:p>') + xml.count('<w:p/>'), 'paragraph count mismatch'
    print('chars(nonspace)', sum(len(re.sub(r'\s', '', p)) for p in ps))
    os.makedirs(outdir, exist_ok=True)
    with open(os.path.join(outdir, 'paras.txt'), 'w', encoding='utf-8') as f:
        for i, p in enumerate(ps, 1):
            f.write(f'¶{i}\t{p}\n')
