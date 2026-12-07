"""第七批（B087–B091）覆盖自检：分段知识稿「## 覆盖清单」里的页号／段号是否一页（段）不漏、不越界。

用法：python -I 第七批-覆盖自检.py [仓库根]    （默认按本文件位置推仓库根）
每条清单行形如 `- p012｜…`、`- p012–p015｜…` 或 `- ¶163–190｜…`。
"""
import re, sys, pathlib

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[3]
K = ROOT / 'docs/knowledge'
# 台账: (文件通配, 记号, 总数)
BOOKS = {
    'B087-pdf': ('bazi/B087/0[1-9]-p*.md', 'p', 121),
    'B087-docx': ('bazi/B087/00-*.md', '¶', 383),
    'B088': ('bazi/B088-子平真诠.md', 'p', 27),
    'B089': ('zeri/B089/0*.md', '¶', 11908),
    'B090': ('fengshui/B090/0*.md', 'p', 240),
    'B091': ('fengshui/B091/0*.md', 'p', 232),
}
ITEM = {'p': re.compile(r'^\s*-\s*`?p(\d{1,3})(?:\s*[–—~-]\s*p?(\d{1,3}))?'),
        '¶': re.compile(r'^\s*-\s*`?¶\s*(\d{1,5})(?:\s*[–—~-]\s*¶?(\d{1,5}))?')}


def covered(files, mark):
    got = set()
    for f in files:
        sec = False
        for ln in f.read_text(encoding='utf-8').splitlines():
            if ln.startswith('## '):
                sec = '覆盖' in ln
                continue
            m = ITEM[mark].match(ln) if sec else None
            if m:
                a = int(m.group(1)); b = int(m.group(2) or a)
                assert a <= b, f'{f.name}: 区间倒置 {ln[:40]}'
                got.update(range(a, b + 1))
    return got


def main():
    bad = 0
    for book, (pat, mark, n) in BOOKS.items():
        files = sorted(K.glob(pat))
        if not files:
            print(f'{book}: 未找到 {pat}'); bad += 1; continue
        got = covered(files, mark)
        miss = sorted(set(range(1, n + 1)) - got)
        extra = sorted(x for x in got if x > n)
        ok = not miss and not extra
        bad += not ok
        print(f'{book}: {len(files)} 个文件，覆盖 {len(got & set(range(1, n + 1)))}/{n}'
              + ('' if ok else f'；缺 {miss[:30]}{"…" if len(miss) > 30 else ""}；越界 {extra[:10]}'))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
