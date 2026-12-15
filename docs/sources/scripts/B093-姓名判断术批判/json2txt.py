"""B093 机读表人读版：把 docs/sources/data/B093-*.json 逐份转成同名 .txt（以 json 为准，txt 只供人看、对图）。

用法：python -X utf8 -I json2txt.py [仓库根]
规则：标量「键：值」；标量字典逐行；字典列表每条一行（字段以「｜」分隔）；列表的列表逐行空格分隔；嵌套字典缩进。
自检：每份 txt 的条目行数 ≥ json 中各列表长度之和（不丢条），并回读断言每个 json 都有 txt。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'


def fmt(v):
    if v is None:
        return '—'
    if v is True:
        return '是'
    if v is False:
        return '否'
    if isinstance(v, list):
        if all(not isinstance(x, (list, dict)) for x in v):
            return '、'.join(fmt(x) for x in v)
        return '；'.join(fmt(x) for x in v)
    if isinstance(v, dict):
        return '，'.join(f'{k} {fmt(x)}' for k, x in v.items())
    return str(v)


def render(key, v, ind, out, stat):
    pad = '  ' * ind
    if isinstance(v, dict):
        if all(not isinstance(x, (dict, list)) or (isinstance(x, list) and all(not isinstance(y, (dict, list)) for y in x)) for x in v.values()):
            out.append(f'{pad}【{key}】' if key else '')
            for k, x in v.items():
                out.append(f'{pad}  {k}：{fmt(x)}')
            return
        out.append(f'{pad}【{key}】')
        for k, x in v.items():
            render(k, x, ind + 1, out, stat)
    elif isinstance(v, list) and v and all(isinstance(x, dict) for x in v):
        out.append(f'{pad}【{key}】（{len(v)} 条）')
        stat[0] += len(v)
        for x in v:
            out.append(f'{pad}  ' + '｜'.join(f'{k} {fmt(y)}' for k, y in x.items()))
    elif isinstance(v, list) and v and all(isinstance(x, list) for x in v):
        out.append(f'{pad}【{key}】（{len(v)} 行）')
        stat[0] += len(v)
        for x in v:
            out.append(f'{pad}  ' + ' '.join(fmt(y) for y in x))
    else:
        out.append(f'{pad}{key}：{fmt(v)}')


def main():
    files = sorted(DATA.glob('B093-*.json'))
    for f in files:
        d = json.loads(f.read_text(encoding='utf-8'))
        src = d.get('source', {})
        title = src.get('书名') or src.get('title') or '姓名判断术批判'
        out = [f'# B093《{title}》{f.stem[5:]} 人读版（由同名 .json 生成，以 json 为准）', f'# 页：{d.get("pages", "—")}', '']
        stat = [0]
        for k, v in d.items():
            if k in ('source', 'pages'):
                continue
            render(k, v, 0, out, stat)
        txt = f.with_suffix('.txt')
        txt.write_text('\n'.join(out) + '\n', encoding='utf-8', newline='\n')
        lines = sum(1 for ln in out if ln.startswith('  '))
        assert lines >= stat[0], (f.name, lines, stat[0])
        print(f'{txt.name}: {len(out)} 行（列表条目 {stat[0]}）')
    assert all(f.with_suffix('.txt').exists() for f in files)
    print(f'B093 人读版 {len(files)} 份全部生成')


if __name__ == '__main__':
    main()
