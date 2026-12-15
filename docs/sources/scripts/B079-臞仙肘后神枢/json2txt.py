"""B079 机读表 → 同名 .txt 人读版（S4）。python -X utf8 json2txt.py [docs/sources/data/B079-xxx.json ...]
不给参数则处理 docs/sources/data/B079-*.json 全部。规则：字典逐层作小标题；标量列表一行；
等长短列表组成的列表按表格逐行（制表符分格）；_meta 放最前，_doubtful 放最后。txt 由脚本生成，勿手改。"""
import json, sys, pathlib
DATA = pathlib.Path(__file__).resolve().parents[2] / 'sources' / 'data'
if not DATA.exists(): DATA = pathlib.Path(__file__).resolve().parents[2] / 'data'

def scalar(x): return not isinstance(x, (dict, list))
def fmt(x): return '' if x is None else (json.dumps(x, ensure_ascii=False) if isinstance(x, bool) else str(x))

def render(x, out, depth=0, key=None):
    pad = '  ' * depth
    if scalar(x):
        out.append(f'{pad}{key}：{fmt(x)}' if key is not None else pad + fmt(x)); return
    if key is not None: out.append(f'{pad}{"#" * min(depth + 1, 4)} {key}')
    inner = '  ' * (depth + (key is not None))
    if isinstance(x, list):
        if all(scalar(v) for v in x):
            out.append(inner + '｜'.join(fmt(v) for v in x)); return
        if all(isinstance(v, list) and all(scalar(c) for c in v) for v in x):
            for v in x: out.append(inner + '\t'.join(fmt(c) for c in v))
            return
        if all(isinstance(v, dict) and all(scalar(c) for c in v.values()) for v in x):
            cols = list(dict.fromkeys(k for v in x for k in v))
            out.append(inner + '\t'.join(cols))
            for v in x: out.append(inner + '\t'.join(fmt(v.get(c)) for c in cols))
            return
        for i, v in enumerate(x, 1): render(v, out, depth + (key is not None), f'[{i}]')
        return
    if x and all(scalar(v) or (isinstance(v, list) and all(scalar(c) for c in v)) for v in x.values()):
        for k, v in x.items(): out.append(f'{inner}{k}：' + ('｜'.join(fmt(c) for c in v) if isinstance(v, list) else fmt(v)))
        return
    for k, v in x.items(): render(v, out, depth + (key is not None), k)

def one(p):
    d = json.loads(p.read_text(encoding='utf-8'))
    out = [f'{p.name} 人读版（由 docs/sources/scripts/B079-臞仙肘后神枢/json2txt.py 生成，勿手改；以 JSON 为准）', '']
    if isinstance(d, dict):
        order = ['_meta'] + [k for k in d if k not in ('_meta', '_doubtful')] + ['_doubtful']
        for k in order:
            if k in d: render(d[k], out, 0, k); out.append('')
    else: render(d, out)
    p.with_suffix('.txt').write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
    return len(out)

files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted(DATA.glob('B079-*.json'))
for p in files: print(p.name, one(p), '行')
