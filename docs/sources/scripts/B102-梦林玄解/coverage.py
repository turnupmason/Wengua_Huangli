"""《梦林玄解》（B102）逐册覆盖表 → docs/sources/books/B102/覆盖表.md，并核对「一页不落」。

对每个 PDF 文件（册）：扫描页数（render.py 渲染出的 PNG 数，或 sha.txt 记的页数）、录文页数、每页有无「核｜」、
本册卷端题、条目数、白话条数。任何一册录文页数≠扫描页数、或有页缺「核｜」，退出码 1。
用法：python3 coverage.py [sha.txt 路径]（sha.txt 是 render.py 开头写的「sha256 字节数 页数 文件名」清单；不给就只核录文自身连续）。
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
BOOK = os.path.join(ROOT, 'docs/sources/books/B102')
TR, BH = os.path.join(BOOK, 'tr'), os.path.join(BOOK, 'bh')


def main():
    sha = {}
    if len(sys.argv) > 1:
        for line in open(sys.argv[1], encoding='utf-8'):
            h, size, n, name = line.split(maxsplit=3)
            sha[int(name[:2])] = (h, int(size), int(n), name.strip())
    entries = json.load(open(os.path.join(ROOT, 'docs/sources/data/B102-menglin.json'), encoding='utf-8'))['entries']
    rows, bad = [], []
    for v in range(1, 32):
        f = os.path.join(TR, f'v{v:02d}.txt')
        text = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
        pages = [int(x) for x in re.findall(r'^# p(\d{3})\s*$', text, re.M)]
        blocks = re.split(r'^# p\d{3}\s*$', text, flags=re.M)[1:]
        nohe = [p for p, b in zip(pages, blocks) if not re.search(r'^核｜', b, re.M)]
        juan = [re.sub(r'^夢林玄解', '', t) for t in re.findall(r'^卷｜(夢林玄解卷之[^\n終]*?)\s*$', text, re.M)]
        juan = list(dict.fromkeys(j.replace('　', '') for j in juan))
        total = sha.get(v, (None, None, None, None))[2]
        ent = [e for e in entries if e['id'].startswith(f'v{v:02d}')]
        bhf = os.path.join(BH, f'v{v:02d}.jsonl')
        nbh = sum(1 for l in open(bhf, encoding='utf-8') if l.strip()) if os.path.exists(bhf) else 0
        ok = pages == list(range(1, len(pages) + 1)) and not nohe and (total is None or len(pages) == total)
        if not ok:
            bad.append(v)
        rows.append((v, total, len(pages), len(nohe), '、'.join(juan) or '—', len(ent), nbh, '✓' if ok else '未完'))
    out = ['# B102《梦林玄解》逐册覆盖表', '',
           '> 由 `docs/sources/scripts/B102-梦林玄解/coverage.py` 从录文生成，不要手改。「核」＝该页末有「核｜」核对行。', '',
           '| 册 | 扫描页 | 已录页 | 缺核页 | 卷 | 条目 | 白话 | 状态 |', '|---|---|---|---|---|---|---|---|']
    for r in rows:
        out.append('| ' + ' | '.join('—' if x is None else str(x) for x in r) + ' |')
    tot = [sum(r[i] or 0 for r in rows) for i in (1, 2, 5, 6)]
    out += ['', f'合计：扫描 {tot[0]} 页，已录 {tot[1]} 页，条目 {tot[2]}，白话 {tot[3]} 条；未完 {len(bad)} 册。', '']
    open(os.path.join(BOOK, '覆盖表.md'), 'w', encoding='utf-8').write('\n'.join(out))
    print(out[-2])
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
