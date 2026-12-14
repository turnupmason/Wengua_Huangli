"""S4 逐格对图：清单、看表、核结果。仓库根目录跑：
  python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/s4_duitu.py show <表号…>        按行列编号列出表（对图用）
  python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/s4_duitu.py render <pdf> <输出目录> <表号…>  渲染该表所在各页（3 倍，上下半页各一张）
  python3 -X utf8 -P -E docs/sources/scripts/B081-中华择吉/s4_duitu.py check               核结果、生成清单
结果文件（人工逐格对图后填写，入库）：
  docs/sources/books/B081/duitu.tsv      每表一行：表号、对图页（PDF）、对了几格、改了几格、说明
  docs/sources/books/B081/duitu-fix.tsv  每改一格一行：表号、行、列（从 1 起，不含表头行）、原值、改为、依据
check 核：131 表每表恰一行；「对了几格」= json 实有格数（整理者推算／归纳表写 0 并说明）；
          duitu-fix 每条已落到 json（该格现值 = 改为）；改格数与 fix 条数相符。输出清单 books/B081/duitu.md。
"""
import csv, glob, json, os, sys

D = 'docs/sources/data/'
B = 'docs/sources/books/B081/'


def tables():
    out = {}
    for f in sorted(glob.glob(D + 'B081-ch*.json')):
        for t in json.load(open(f, encoding='utf-8'))['tables']:
            t['file'] = os.path.basename(f)
            out[t['id']] = t
    return out


def ncell(t):
    return sum(len(r) for r in t['rows'])


def show(ids):
    T = tables()
    for i in ids:
        t = T[i]
        print(f"■ {i}　PDF {t['pdf']}　{t['kind']}　{len(t['rows'])} 行 {ncell(t)} 格\n  {t['title']}")
        print('  表头：' + ' | '.join(t['header']))
        for k, r in enumerate(t['rows'], 1):
            print(f'  {k:>2}: ' + ' | '.join(f'[{j}]{c}' for j, c in enumerate(r, 1)))
        print()


def render(pdf, out, ids):
    import pymupdf
    T = tables()
    d = pymupdf.open(pdf)
    os.makedirs(out, exist_ok=True)
    pages = sorted({p for i in ids if T[i]['pdf'] for p in range(T[i]['pdf'][0], T[i]['pdf'][1] + 1)})
    for p in pages:
        r = d[p - 1].rect
        for tag, clip in (('t', pymupdf.Rect(0, 0, r.width, r.height * .55)), ('b', pymupdf.Rect(0, r.height * .45, r.width, r.height))):
            d[p - 1].get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=clip).save(f'{out}/p{p:03d}{tag}.png')
    print('渲染', pages)


def read_tsv(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding='utf-8') as f:
        return [r for r in csv.reader(f, delimiter='\t') if r and not r[0].startswith('#')][1:]


def check():
    T = tables()
    res = read_tsv(B + 'duitu.tsv')
    fix = read_tsv(B + 'duitu-fix.tsv')
    bad = []
    seen = {}
    for r in res:
        if r[0] in seen:
            bad.append(f'{r[0]} 重复')
        seen[r[0]] = r
    for i in T:
        if i not in seen:
            bad.append(f'{i} 未对图')
    for i, r in seen.items():
        t = T.get(i)
        if not t:
            bad.append(f'{i} 无此表'); continue
        n, done, chg = ncell(t), int(r[2]), int(r[3])
        derived = t['kind'].startswith('整理者')
        if not derived and done != n:
            bad.append(f'{i} 对了 {done} 格 ≠ 实有 {n} 格')
        if derived and not r[4]:
            bad.append(f'{i} 整理者表须说明')
        nf = sum(1 for f in fix if f[0] == i)
        if nf != chg:
            bad.append(f'{i} 改格数 {chg} ≠ duitu-fix {nf} 条')
    for f in fix:
        t = T.get(f[0])
        try:
            cur = t['rows'][int(f[1]) - 1][int(f[2]) - 1]
        except Exception:
            bad.append(f'fix {f[:3]} 行列越界'); continue
        if cur != f[4]:
            bad.append(f'fix {f[:3]} 未落地：现值「{cur}」，应为「{f[4]}」')
    tot = sum(ncell(t) for t in T.values())
    done = sum(int(r[2]) for r in seen.values())
    lines = ['# B081 章表逐格对图清单（由 s4_duitu.py check 生成，勿手改）', '',
             f'表 {len(T)}，格 {tot}；已对 {len(seen)} 表 {done} 格；改 {len(fix)} 格。核对结果：{"全部通过" if not bad else "；".join(bad)}', '',
             '| 表号 | 性质 | PDF | 格数 | 对图格数 | 改格 | 说明 |', '|---|---|---|---|---|---|---|']
    for i, t in T.items():
        r = seen.get(i, [i, '', '0', '0', '未对'])
        lines.append(f"| {i} | {t['kind'].split('（')[0]} | {r[1]} | {ncell(t)} | {r[2]} | {r[3]} | {r[4] if len(r) > 4 else ''} |")
    if fix:
        lines += ['', '## 改格明细', '', '| 表号 | 行 | 列 | 原值 | 改为 | 依据 |', '|---|---|---|---|---|---|']
        lines += ['| ' + ' | '.join(f[:6]) + ' |' for f in fix]
    open(B + 'duitu.md', 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
    print(lines[2])
    assert not bad, bad


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'show':
        show(sys.argv[2:])
    elif cmd == 'render':
        render(sys.argv[2], sys.argv[3], sys.argv[4:])
    else:
        check()
