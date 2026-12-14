"""B013 S4：每份 docs/sources/data/B013-*.json 生成同名 .txt 人读版（缩进层级；标量列表用「、」连成一行）。
用法：python -X utf8 -P -E s4_txt.py [数据目录]   重跑即覆盖，json 改了就重跑。"""
import json, sys, glob, os
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'data')

def scalar(v):
    return v is None or isinstance(v, (str, int, float, bool))

def fmt(v):
    return '' if v is None else str(v)

def walk(v, ind, out):
    pad = '  ' * ind
    if isinstance(v, dict):
        for k, x in v.items():
            if scalar(x):
                out.append(f'{pad}{k}：{fmt(x)}')
            elif isinstance(x, list) and all(scalar(y) for y in x):
                out.append(f'{pad}{k}：{"、".join(fmt(y) for y in x)}')
            else:
                out.append(f'{pad}{k}：')
                walk(x, ind + 1, out)
    elif isinstance(v, list):
        if all(scalar(y) for y in v):
            out.append(pad + '、'.join(fmt(y) for y in v))
        else:
            for i, x in enumerate(v, 1):
                if scalar(x):
                    out.append(f'{pad}[{i}] {fmt(x)}')
                elif isinstance(x, list) and all(scalar(y) for y in x):
                    out.append(f'{pad}[{i}] {"、".join(fmt(y) for y in x)}')
                else:
                    out.append(f'{pad}[{i}]')
                    walk(x, ind + 1, out)
    else:
        out.append(pad + fmt(v))

n = 0
for f in sorted(glob.glob(os.path.join(D, 'B013-*.json'))):
    d = json.load(open(f, encoding='utf-8'))
    out = [f'# {os.path.basename(f)} 人读版（由 scripts/B013-鳌头通书/s4_txt.py 从 json 生成，勿手改；AI 录入整理；创始人 2026-12-06 授权默认审定）', '']
    walk(d, 0, out)
    open(f[:-5] + '.txt', 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')
    n += 1
print('txt', n)
