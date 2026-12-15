"""B095《易经与起名》机读表 → 同名 .txt 人读版（S4）。

用法（仓库根）：python -X utf8 -I docs/sources/scripts/B095-易经与起名/json2txt.py [--check]
- 对 docs/sources/data/B095-*.json 每一份（含两份中文文件名的「六十四卦起名用字」）生成同名 .txt。
- 只做排版、不改内容：顶层说明逐项列出；对象列表排成「列名 | 列名 …」表，一行一条；
  列表值用「、」连，嵌套对象写成「键=值；键=值」。json 改了重跑本脚本即可。
- --check：不写文件，只核对磁盘上的 .txt 与重新生成的一致（selfcheck_all.py 调用）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
ME = 'docs/sources/scripts/B095-易经与起名/json2txt.py'


def flat(v):
    if v is None:
        return '—'
    if isinstance(v, bool):
        return '是' if v else '否'
    if isinstance(v, list):
        return '、'.join(flat(x) for x in v) if v else '（无）'
    if isinstance(v, dict):
        return '；'.join(f'{k}={flat(x)}' for k, x in v.items()) if v else '（无）'
    return str(v).replace('\n', ' ')


def nested(v):
    return isinstance(v, (list, dict)) and any(isinstance(x, (list, dict)) for x in (v if isinstance(v, list) else v.values()))


def table(name, rows, out, depth):
    if any(nested(x) for r in rows for x in r.values()):
        # 条目内还有表（如生肖的分组、年份段）：逐条成块，块内小表照排
        out.append(f'{"#" * depth} {name}（{len(rows)} 条，逐条列）')
        out.append('')
        for i, r in enumerate(rows, 1):
            out.append(f'{"#" * (depth + 1)} 第 {i} 条：{flat(next(iter(r.values())))}')
            for k, x in r.items():
                block(k, x, out, depth + 2)
            out.append('')
        return
    cols = []
    for r in rows:
        for k in r:
            if k not in cols:
                cols.append(k)
    out.append(f'{"#" * depth} {name}（{len(rows)} 条）')
    out.append(' | '.join(cols))
    for r in rows:
        out.append(' | '.join(flat(r.get(c)) for c in cols))
    out.append('')


def block(name, v, out, depth):
    if isinstance(v, list) and v and all(isinstance(x, dict) for x in v):
        table(name, v, out, depth)
    elif isinstance(v, dict) and any(isinstance(x, (list, dict)) and x and not all(not isinstance(y, (list, dict)) for y in (x if isinstance(x, list) else x.values())) for x in v.values()):
        out.append(f'{"#" * depth} {name}')
        for k, x in v.items():
            block(k, x, out, depth + 1)
    elif isinstance(v, dict) and len(v) > 6:
        out.append(f'{"#" * depth} {name}（{len(v)} 项）')
        out.extend(f'{k}：{flat(x)}' for k, x in v.items())
        out.append('')
    else:
        out.append(f'{name}：{flat(v)}')


def render(path):
    d = json.loads(path.read_text(encoding='utf-8'))
    out = [f'# {path.stem}（台账 B095《易经与起名》，齐斌编著，中国商业出版社）',
           f'# 人读版：由 {path.name} 经 {ME} 生成，内容与 json 逐项相同；AI 录入整理；创始人 2026-12-06 授权默认审定。',
           '']
    simple = {k: v for k, v in d.items() if not (isinstance(v, (list, dict)) and v and any(isinstance(x, (list, dict)) for x in (v if isinstance(v, list) else v.values())))}
    for k, v in simple.items():
        out.append(f'{k}：{flat(v)}')
    out.append('')
    for k, v in d.items():
        if k not in simple:
            block(k, v, out, 2)
    return '\n'.join(out).rstrip() + '\n'


def main():
    check = '--check' in sys.argv
    bad = []
    files = sorted(DATA.glob('B095-*.json'))
    for p in files:
        txt = render(p)
        t = p.with_suffix('.txt')
        if check:
            if not t.exists() or t.read_text(encoding='utf-8') != txt:
                bad.append(t.name)
        else:
            t.write_text(txt, encoding='utf-8', newline='\n')
    print(f'json2txt：{len(files)} 份 json，' + (f'txt 不一致 {bad}' if bad else ('txt 与 json 一致' if check else '已写 txt')))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
