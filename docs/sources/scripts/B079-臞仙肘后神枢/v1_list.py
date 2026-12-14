"""V1（1.pdf 上卷）疑点清单抽取：列出上卷.md 与 suizhan/yueling/fenye 三份 JSON 中所有「存疑／照录／待核／残／□／(?)／？」处，供 yiwu-v1.md 逐条核定。
python -X utf8 v1_list.py"""
import json, re, pathlib
R = pathlib.Path(__file__).resolve().parents[4]
PAT = re.compile(r'存疑|照录|待核|字残|下残|残|□|\(\?\)|（\?）|？|\?')
md = R / 'docs/knowledge/zeri/B079-上卷.md'
for i, line in enumerate(md.read_text(encoding='utf-8').splitlines(), 1):
    if PAT.search(line): print(f'MD:{i}: {line.strip()[:160]}')
def walk(x, path, f):
    if isinstance(x, dict):
        for k, v in x.items(): walk(v, f'{path}.{k}', f)
    elif isinstance(x, list):
        for i, v in enumerate(x): walk(v, f'{path}[{i}]', f)
    elif isinstance(x, str) and PAT.search(x) and '_meta' not in path:
        print(f'{f}:{path}: {x[:160]}')
for n in ('suizhan', 'yueling', 'fenye'):
    walk(json.loads((R / f'docs/sources/data/B079-{n}.json').read_text(encoding='utf-8')), '', n)
