# B010《大统历志》取原文、切行（全书行号「行 N」的唯一来源；b010_build.py、b010_check.py、b010_cover.py 同此切法）
# 用法：python -X utf8 -P -E b010_text.py <大统历.docx 路径> [输出 txt]
#   不给输出路径只打印行数、字数；给了就写「行号<TAB>原文」，供逐行通读、裁段。
# 切法：取 document.xml 各段 <w:t> 文字 → 段间换行 → 两个以上空格（全角或半角）处再断 → 超 400 字的行在 400 字内最后一个句号后断。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import re, sys, zipfile


def lines_of(path):
    x = zipfile.ZipFile(path).read('word/document.xml').decode('utf8')
    paras = [''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, re.S)) for p in re.findall(r'<w:p[ >].*?</w:p>', x, re.S)]
    paras = [p.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&').replace('&quot;', '"') for p in paras if p.strip()]
    t = re.sub(r'[　 ]{2,}', '\n', '\n'.join(paras))
    out = []
    for l in [l.strip() for l in t.split('\n') if l.strip()]:
        while len(l) > 400:
            i = l.rfind('。', 0, 400)
            if i < 50:
                i = 400
            out.append(l[:i + 1]); l = l[i + 1:]
        if l:
            out.append(l)
    return out


if __name__ == '__main__':
    L = lines_of(sys.argv[1])
    assert len(L) == 678, len(L)
    print('行数', len(L), '字数', sum(len(l) for l in L))
    if len(sys.argv) > 2:
        with open(sys.argv[2], 'w', encoding='utf-8') as f:
            for i, l in enumerate(L, 1):
                f.write(f'{i}\t{l}\n')
