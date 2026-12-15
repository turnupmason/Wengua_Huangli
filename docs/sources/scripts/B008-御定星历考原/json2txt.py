# B008 机读数据 → 同名 .txt 人读版（S4）。逐层展开：短值同行，列表横排，字典列表逐条一行。
# 用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/json2txt.py   （处理 docs/sources/data/B008-*.json，kanben 由 build_kanben.py 自出 .txt）
import glob, json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))


def short(v):
    if isinstance(v, list) and all(not isinstance(x, (dict, list)) for x in v):
        return ' '.join('—' if x is None else str(x) for x in v)
    if isinstance(v, list) and all(isinstance(x, list) and all(not isinstance(y, (dict, list)) for y in x) for x in v):
        return '｜'.join('、'.join(map(str, x)) for x in v)
    if isinstance(v, dict) and all(not isinstance(x, (dict, list)) for x in v.values()) and len(json.dumps(v, ensure_ascii=False)) < 400:
        return '；'.join(f'{k}：{x}' for k, x in v.items())
    if not isinstance(v, (dict, list)):
        return '—' if v is None else str(v)
    return None


def emit(v, ind, out):
    pad = '  ' * ind
    if isinstance(v, dict):
        for k, x in v.items():
            s = short(x)
            if s is not None:
                out.append(f'{pad}{k}：{s}')
            else:
                out.append(f'{pad}{k}')
                emit(x, ind + 1, out)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            if isinstance(x, dict):
                head = x.get('name') or x.get('month') or x.get('jieqi') or i + 1
                rest = {k: y for k, y in x.items() if k != 'name'}
                s = short(rest)
                if s is not None:
                    out.append(f'{pad}- {head}｜{s}')
                else:
                    out.append(f'{pad}- {head}')
                    emit(rest, ind + 1, out)
            else:
                out.append(f'{pad}- {short(x) if short(x) is not None else json.dumps(x, ensure_ascii=False)}')


n = 0
for p in sorted(glob.glob(os.path.join(ROOT, 'docs/sources/data/B008-*.json'))):
    if p.endswith('kanben-juan4.json'): continue
    d = json.load(open(p, encoding='utf8'))
    out = [f'# {d.get("book", os.path.basename(p))}', f'# {d.get("mark", "AI 录入整理；创始人 2026-12-06 授权默认审定")}；机读版 {os.path.basename(p)}；生成脚本 docs/sources/scripts/B008-御定星历考原/json2txt.py', '']
    emit({k: v for k, v in d.items() if k not in ('book', 'mark')}, 0, out)
    open(p[:-5] + '.txt', 'w', encoding='utf8').write('\n'.join(out) + '\n')
    n += 1
    print(os.path.basename(p)[:-5] + '.txt', len(out), '行')
print('共', n, '份')
