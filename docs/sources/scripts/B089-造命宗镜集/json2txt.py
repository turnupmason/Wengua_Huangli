"""B089《造命宗镜集》机读表 → 同名 .txt 人读版（S4）。

用法：python -X utf8 -P -E json2txt.py [仓库根]
把 docs/sources/data/B089-*.json 每份渲染成同名 .txt（UTF-8）：
  - 标量列表写一行（空格分隔）；
  - 同键字典组成的列表写成表格（首行列名，下面每行一格「｜」分隔）；
  - 值全是标量的字典：短的写一行「键：值；…」，长的每键一行；
  - 嵌套结构用 ##／### 标题按路径展开。段号（¶）照 JSON 原样保留在键名与值里。
只读 JSON，不改它；重跑输出逐字节相同。
"""
import json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SCRIPT = 'docs/sources/scripts/B089-造命宗镜集/json2txt.py'
HEAD_KEYS = ('source', 'pages', 'note')


def scalar(v):
    return v is None or isinstance(v, (str, int, float, bool))


def s(v):
    if v is None:
        return '（空）'
    if isinstance(v, bool):
        return '是' if v else '否'
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, str):
        return v.replace('\n', ' / ')
    if isinstance(v, list) and all(scalar(x) for x in v):
        return '、'.join(s(x) for x in v)
    if isinstance(v, dict) and all(scalar(x) for x in v.values()):
        return '；'.join(f'{k}：{s(x)}' for k, x in v.items())
    return json.dumps(v, ensure_ascii=False)


def flat_ok(v):
    """能在一格里写下的值：标量、标量列表、标量字典。"""
    return scalar(v) or (isinstance(v, list) and all(scalar(x) for x in v)) or (isinstance(v, dict) and all(scalar(x) for x in v.values()))


def table(rows, out, ind):
    keys = []
    for r in rows:
        for k in r:
            if k not in keys:
                keys.append(k)
    out.append(ind + '｜'.join(keys))
    for r in rows:
        out.append(ind + '｜'.join(s(r.get(k, '')) for k in keys))


def render(v, out, depth, ind='  '):
    if scalar(v):
        out.append(ind + s(v))
    elif isinstance(v, list):
        if all(scalar(x) for x in v):
            out.append(ind + ' '.join(s(x) for x in v))
        elif all(isinstance(x, dict) for x in v) and all(all(flat_ok(y) for y in x.values()) for x in v):
            table(v, out, ind)
        else:
            for i, x in enumerate(v, 1):
                if flat_ok(x):
                    out.append(f'{ind}{i}. {s(x)}')
                else:
                    out.append(f'{ind}{i}.')
                    render(x, out, depth + 1, ind + '  ')
    else:  # dict
        if all(scalar(x) for x in v.values()) and sum(len(str(k)) + len(s(x)) for k, x in v.items()) <= 120:
            out.append(ind + s(v))
            return
        # 值全是同键标量字典的字典 → 表格（首列为键）
        vals = list(v.values())
        if len(vals) > 1 and all(isinstance(x, dict) and x and all(flat_ok(y) for y in x.values()) for x in vals):
            table([{'（键）': k, **x} for k, x in v.items()], out, ind)
            return
        for k, x in v.items():
            if flat_ok(x) and len(s(x)) <= 300:
                out.append(f'{ind}{k}：{s(x)}')
            elif depth < 2:
                out.append('')
                out.append('#' * (depth + 3) + f' {k}')
                render(x, out, depth + 1, ind)
            else:
                out.append(f'{ind}{k}：')
                render(x, out, depth + 1, ind + '  ')


def one(path):
    d = json.loads(path.read_text(encoding='utf-8'))
    src = d.get('source', {}) if isinstance(d, dict) else {}
    title = src.get('书名') or src.get('書名') or '造命宗镜集'
    out = [f'# B089《{title}》{path.stem[5:]}（台账 B089；{s(d.get("pages", ""))}）',
           f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {path.name}；人读版生成脚本 {SCRIPT}', '']
    if isinstance(d, dict):
        if src:
            out.append('来源：' + s(src))
        if d.get('note'):
            out.append('说明：' + s(d['note']))
        for k, x in d.items():
            if k in HEAD_KEYS:
                continue
            out.append('')
            out.append(f'## {k}')
            render(x, out, 0)
    else:
        render(d, out, 0)
    txt = '\n'.join(out).rstrip() + '\n'
    path.with_suffix('.txt').write_text(txt, encoding='utf-8', newline='\n')
    return len(out)


if __name__ == '__main__':
    files = sorted(DATA.glob('B089-*.json'))
    for f in files:
        n = one(f)
        print(f'{f.with_suffix(".txt").name}\t{n} 行')
    print(f'共 {len(files)} 份')
