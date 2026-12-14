# B051 机读表 JSON 按仓库原排版写回（顶层一键一行，rows/notes 每项一行）。用法：python3 -X utf8 -P -E k1_dump.py <json>...
import json, sys
def dump(d):
    out = []
    for k, v in d.items():
        if k in ('rows', 'notes') and isinstance(v, list):
            body = ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in v)
            out.append(f' {json.dumps(k)}: [\n{body}\n ]')
        else: out.append(f' {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}')
    return '{\n' + ',\n'.join(out) + '\n}\n'
for p in sys.argv[1:]:
    d = json.load(open(p, encoding='utf8'))
    s = dump(d); assert json.loads(s) == d  # 自检：排版不改内容
    open(p, 'w', encoding='utf8').write(s)
