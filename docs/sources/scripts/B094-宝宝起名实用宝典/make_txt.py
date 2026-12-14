"""B094 S4：每份 docs/sources/data/B094-*.json 生成同名 .txt 人读版（一行一条，键名照 json）。

用法：python -X utf8 -I make_txt.py          生成或覆盖全部 .txt
      python -X utf8 -I make_txt.py --check  只核对 .txt 与 json 同步（不同步则退出码 1）
AI 录入整理；创始人 2026-12-06 授权默认审定。.txt 由本脚本从 json 生成，不手改。
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SCRIPT = 'docs/sources/scripts/B094-宝宝起名实用宝典/make_txt.py'


def flat(v):
    if v is None:
        return '—'
    if isinstance(v, bool):
        return '是' if v else '否'
    if isinstance(v, (int, float, str)):
        return str(v)
    if isinstance(v, list):
        if all(not isinstance(x, (list, dict)) for x in v):
            return '、'.join(flat(x) for x in v) if v else '（无）'
        return '［' + '］［'.join(flat(x) for x in v) + '］'
    return '；'.join(f'{k}={flat(x)}' for k, x in v.items())


def is_rows(v):
    return isinstance(v, list) and v and all(isinstance(x, dict) for x in v)


def emit(key, v, out, depth):
    pad = '  ' * depth
    if is_rows(v):
        out.append(f'{pad}{key}（{len(v)} 条）：')
        for i, x in enumerate(v, 1):
            out.append(f'{pad}  {i}. ' + '；'.join(f'{k}：{flat(y)}' for k, y in x.items()))
    elif isinstance(v, dict) and any(isinstance(y, (dict, list)) for y in v.values()) and depth < 2:
        out.append(f'{pad}{key}：')
        for k, y in v.items():
            emit(k, y, out, depth + 1)
    else:
        out.append(f'{pad}{key}：{flat(v)}')


def render(p):
    d = json.loads(p.read_text(encoding='utf-8'))
    out = [f'# {p.stem}（B094《宝宝起名实用宝典》，毛上文、温芳编著，气象出版社）人读版',
           f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {p.name}；生成脚本 {SCRIPT}（不手改）', '']
    for k, v in d.items():
        if is_rows(v) or (isinstance(v, dict) and len(v) > 3):
            out.append('')
            out.append(f'## {k}')
            emit(k, v, out, 0) if not is_rows(v) else emit('条目', v, out, 0)
        else:
            emit(k, v, out, 0)
    return '\n'.join(out).replace('\n\n\n', '\n\n') + '\n'


bad = []
# B094-lifa-rixing 的 .txt 按书式逐页排，由 build_lifa_rixing.cjs 生成并 --check
files = sorted(f for f in DATA.glob('B094-*.json') if f.stem != 'B094-lifa-rixing')
for p in files:
    t = p.with_suffix('.txt')
    s = render(p)
    if '--check' in sys.argv:
        if not t.exists() or t.read_text(encoding='utf-8') != s:
            bad.append(t.name)
    else:
        t.write_text(s, encoding='utf-8', newline='\n')
        print('写', t.name, s.count('\n'), '行')
assert files, '无 B094 json'
if bad:
    print('不同步：', bad)
    sys.exit(1)
print('OK：', len(files), '份 json 各有同名 .txt')
