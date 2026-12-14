r"""B083 人读版：为 docs/sources/data/B083-*.json 逐份生成同名 .txt（表名、出处页、表格按显示宽度对齐）。由 tables.py 末尾调用，也可单独跑。"""
import json, unicodedata
from pathlib import Path
D = Path(__file__).resolve().parents[4] / 'docs/sources/data'
HEAD = '# AI 录入整理；创始人 2026-12-06 授权默认审定；生成脚本 docs/sources/scripts/B083-择吉术/txt.py（勿手改，改 json 后重跑）'

def w(s): return sum(2 if unicodedata.east_asian_width(c) in 'WF' else 1 for c in s)
def grid(rows):
    rows = [[str(c) for c in r] for r in rows]; n = max(len(r) for r in rows)
    rows = [r + [''] * (n - len(r)) for r in rows]
    ws = [max(w(r[k]) for r in rows) for k in range(n)]
    return ['  ' + ' │ '.join(c + ' ' * (ws[k] - w(c)) for k, c in enumerate(r)).rstrip() for r in rows]

def val(v, ind='  '):
    if isinstance(v, str): return [ind + v]
    if isinstance(v, list):
        if v and all(isinstance(x, list) for x in v): return grid(v)
        if v and all(isinstance(x, dict) for x in v) and len({tuple(x) for x in v}) <= 3:
            ks = list(dict.fromkeys(k for x in v for k in x))
            return grid([ks] + [[json.dumps(x.get(k, ''), ensure_ascii=False).strip('"') if not isinstance(x.get(k, ''), str) else x.get(k, '') for k in ks] for x in v])
        out = []
        for x in v: out += val(x, ind) if not isinstance(x, (str, int, float)) else [ind + str(x)]
        return out
    if isinstance(v, dict):
        out = []
        for k, x in v.items():
            if isinstance(x, (str, int, float, bool)) or x is None: out.append(f'{ind}{k}：{x}')
            else: out.append(f'{ind}【{k}】'); out += val(x, ind + '  ')
        return out
    return [ind + str(v)]

def render(name, obj):
    L = [f'# {name[:-5]}（《择吉术（白话解）》，台账 B083）　机读版 {name}', HEAD, '']
    for k in ('source', 'pages', 'note', 'count'):
        if k in obj: L.append(f'{k}：{obj[k]}')
    L.append('')
    if 'tables' in obj:  # tables.py 产出的表集
        for t in obj['tables']:
            pg = f"PDF {t['pdf'][0]}" + (f"–{t['pdf'][1]}" if t['pdf'] and t['pdf'][1] != t['pdf'][0] else '') if t['pdf'] else '页未详'
            bk = f"（书 {t['book'][0]}" + (f"–{t['book'][1]}" if t['book'][1] != t['book'][0] else '') + '）' if t['book'] else ''
            L.append(f"## {t['id']}　{t['leaf']}　{pg}{bk}" + ('　〔整理者推出，非原书印出〕' if t['derived'] else ''))
            for c in t['context']: L.append('  ' + c)
            L += grid([t['header']] + t['rows'])
            if t['note']: L.append('  ' + t['note'])
            L.append('')
    else:
        for k, v in obj.items():
            if k in ('source', 'pages', 'note', 'count'): continue
            if isinstance(v, dict) and all(isinstance(x, dict) and ('tables' in x or 'text' in x) for x in v.values()):
                for sk, sv in v.items():
                    L.append(f'## {sk}')
                    for t in sv.get('tables', []): L += grid(t); L.append('')
                    for x in sv.get('text', []): L.append('  ' + x)
                    L.append('')
            else:
                L.append(f'## {k}'); L += val(v); L.append('')
    return '\n'.join(L).rstrip() + '\n'

def main():
    for p in sorted(D.glob('B083-*.json')):
        p.with_suffix('.txt').write_text(render(p.name, json.loads(p.read_text(encoding='utf-8'))), encoding='utf-8', newline='\n')
        print('txt', p.with_suffix('.txt').name)

if __name__ == '__main__': main()
