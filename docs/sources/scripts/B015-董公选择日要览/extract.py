# B015《董公选择日要览》docx → 段落文本（自检、覆盖表用）。
# 运行：python -X utf8 extract.py <董公选择日要览.docx> <输出.txt>
# 输出每行「非空段号<TAB>原始段号<TAB>文字」；JSON 与知识库用的「段 N」= 非空段号（共 208）；原始段共 210（含 2 个空段）。
# 文件不进 Git；输出放草稿区。AI 录入整理；创始人 2026-12-06 授权默认审定。
import hashlib
import re
import sys
import zipfile


def paras(path):
    x = zipfile.ZipFile(path).read('word/document.xml').decode('utf8')
    raw = re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S)
    out = []
    for i, p in enumerate(raw, 1):
        t = ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p))
        out.append((i, t))
    return out


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    b = open(src, 'rb').read()
    ps = paras(src)
    ne = [(r, t) for r, t in ps if t.strip()]
    with open(dst, 'w', encoding='utf8') as f:
        for n, (r, t) in enumerate(ne, 1):
            f.write(f'{n}\t{r}\t{t}\n')
    print('bytes', len(b), 'sha256', hashlib.sha256(b).hexdigest())
    print('raw paras', len(ps), 'non-empty', len(ne), 'empty raw idx', [r for r, t in ps if not t.strip()], 'chars', sum(len(t) for _, t in ne))
