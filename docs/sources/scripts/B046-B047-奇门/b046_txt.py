# B046 机读 JSON → 同名 .txt 人读版（逐键缩进展开；短列表一行，字典一行一项；1 080 盘按局、时排成九宫格）。
# 用法：python3 -X utf8 -P -E b046_txt.py <B046-xxx.json> ...   （b046_build.py 也会调用）
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, json

GRID = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]   # 洛书九宫，上南下北
GUA = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离'}


def scalar(v):
    return v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)


def flat(v):
    """能放一行的值：标量、标量列表、标量字典。"""
    if not isinstance(v, (list, dict)):
        return scalar(v)
    if isinstance(v, list) and all(not isinstance(x, (list, dict)) for x in v):
        return ' '.join(scalar(x) for x in v)
    if isinstance(v, dict) and all(not isinstance(x, (list, dict)) for x in v.values()):
        return '；'.join(f'{k}={scalar(x)}' for k, x in v.items())
    return None


def walk(v, ind, out):
    pad = '  ' * ind
    if isinstance(v, dict):
        for k, x in v.items():
            f = flat(x)
            if f is not None and len(f) <= 400:
                out.append(f'{pad}{k}：{f}')
            else:
                out.append(f'{pad}{k}：')
                walk(x, ind + 1, out)
    elif isinstance(v, list):
        for i, x in enumerate(v, 1):
            f = flat(x)
            if f is not None and len(f) <= 400:
                out.append(f'{pad}[{i}] {f}')
            else:
                out.append(f'{pad}[{i}]')
                walk(x, ind + 1, out)
    else:
        out.append(pad + scalar(v))


def pan_txt(d, out):
    """1080ju：每局地盘一行，每时一张九宫格（宫：星/天干 门 神 地干）。"""
    for k in ('说明', '自检'):
        if k in d:
            out.append(f'{k}：')
            walk(d[k], 1, out)
    for ju, J in d['局'].items():
        out.append('')
        out.append(f'## {ju}　地盘：' + ' '.join(f'{GUA[int(g)]}{g}{J["地盘"][g]}' for g in sorted(J['地盘'], key=int)))
        for sh, P in J['时'].items():
            head = '；'.join(f'{k}={scalar(v)}' for k, v in P.items() if not isinstance(v, dict))
            out.append(f'### {ju} {sh}　{head}')
            cells = {k: v for k, v in P.items() if isinstance(v, dict)}
            for row in GRID:
                parts = []
                for g in row:
                    s = str(g)
                    parts.append(GUA[g] + s + ':' + '/'.join(scalar(c.get(s, c.get(g, ''))) for c in cells.values()))
                out.append('  ' + ' | '.join(parts))


def write_txt(path):
    d = json.load(open(path, encoding='utf-8'))
    base = os.path.basename(path)
    out = [f'# {base[:-5]}（人读版；机读版 {base}）', '# AI 录入整理；创始人 2026-12-06 授权默认审定；生成脚本 docs/sources/scripts/B046-B047-奇门/b046_txt.py', '']
    if '局' in d and isinstance(d['局'], dict) and '阳1' in d['局']:
        pan_txt(d, out)
    else:
        walk(d, 0, out)
    with open(path[:-5] + '.txt', 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')
    print('wrote', os.path.basename(path)[:-5] + '.txt', len(out), '行')


if __name__ == '__main__':
    for p in sys.argv[1:]:
        write_txt(p)
