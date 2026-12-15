# B051 机读表 JSON → 同名 .txt 人读版。
# 约定：{可选 "_meta"（有则写在 .txt 首行），"_source","_review","_note","title","columns":[...],"rows":[{列: 值, "段": N 或 [N..], "原文": 串 或 [串..]}], 可选 "notes":[...]}
# 用法：python -X utf8 -P -E table_txt.py <B051-xxx.json> [...更多]
import json, sys, os
def cell(v):
    if isinstance(v, list): return '、'.join(cell(x) for x in v)
    if isinstance(v, dict): return '；'.join(f'{k}:{cell(x)}' for k, x in v.items())
    return '' if v is None else str(v)
for path in sys.argv[1:]:
    d = json.load(open(path, encoding='utf8'))
    if 'rows' not in d: continue  # 非通用格式（如 yunqi-60）另有专用渲染
    cols = d['columns']
    out = ([f"# {d['_meta']}"] if d.get('_meta') else []) + [f"# {d['title']}", f"# 来源：{d.get('_source','')}", f"# {d.get('_review','')}", f"# {d.get('_note','')}",
           f"# 机读版 {os.path.basename(path)}；生成脚本 docs/sources/scripts/B051-黄帝内经素问/table_txt.py", '']
    out.append('｜'.join(cols + ['段', '原文']))
    for r in d['rows']:
        out.append('｜'.join([cell(r.get(c)) for c in cols] + [cell(r.get('段')), cell(r.get('原文'))]))
    for n in d.get('notes', []): out.append('注：' + n)
    open(path[:-5] + '.txt', 'w', encoding='utf8', newline='\n').write('\n'.join(out) + '\n')
    print('txt', path[:-5] + '.txt', len(d['rows']), 'rows')
