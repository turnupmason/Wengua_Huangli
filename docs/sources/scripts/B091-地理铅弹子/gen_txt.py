"""B091 机读表人读版：把 docs/sources/data/B091-*.json 逐份转成同名 .txt（逐格照 JSON，不增删内容）。

用法：python -X utf8 -P -E gen_txt.py [仓库根]
- 顶层每个键一节（## 键）；字典逐键一行「键：值」，嵌套缩进；字符串列表用「、」连；字典列表每项一行「键=值｜键=值」。
- 内容全取自 JSON（JSON 由同目录 build_*.py 生成并逐格对图），本脚本只换排版，重跑逐字节相同。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, sys, pathlib

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
SCRIPT = 'docs/sources/scripts/B091-地理铅弹子/gen_txt.py'


def scalar(v):
    return '—' if v is None else str(v)


def flat(v):
    """一行能写下的值。"""
    if isinstance(v, (str, int, float)) or v is None:
        return scalar(v)
    if isinstance(v, list) and all(not isinstance(x, (dict, list)) for x in v):
        return '、'.join(scalar(x) for x in v)
    if isinstance(v, dict) and all(not isinstance(x, (dict, list)) or (isinstance(x, list) and all(not isinstance(y, (dict, list)) for y in x)) for x in v.values()):
        return '｜'.join(f'{k}={flat(x)}' for k, x in v.items())
    return None


def render(v, ind, out):
    pad = '  ' * ind
    f = flat(v)
    if f is not None:
        out.append(pad + f)
        return
    if isinstance(v, dict):
        for k, x in v.items():
            fx = flat(x)
            if fx is not None and len(fx) <= 160:
                out.append(f'{pad}{k}：{fx}')
            else:
                out.append(f'{pad}{k}：')
                render(x, ind + 1, out)
    else:  # list
        for i, x in enumerate(v, 1):
            fx = flat(x)
            if fx is not None:
                out.append(f'{pad}[{i}] {fx}')
            else:
                out.append(f'{pad}[{i}]')
                render(x, ind + 1, out)


def main():
    n = 0
    for js in sorted(DATA.glob('B091-*.json')):
        d = json.loads(js.read_text(encoding='utf-8'))
        src = d.get('source', {})
        title = src.get('书名') or src.get('title') or '地理正义铅弹子砂水要诀'
        out = [f'# {js.stem}　《{title}》（台账 B091）　{d.get("pages", "")}',
               f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {js.name}；人读版生成脚本 {SCRIPT}', '']
        for k, v in d.items():
            if k in ('source', 'pages'):
                continue
            out.append(f'## {k}')
            render(v, 1, out)
            out.append('')
        js.with_suffix('.txt').write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
        n += 1
        print(js.with_suffix('.txt').name, len(out), '行')
    assert n >= 8, n
    print('ok', n, '份')


if __name__ == '__main__':
    main()
