import json, os
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '..', '..')) + '/docs/sources/data/'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
MONTHS = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
def src(a, b=None):
    p = f'{a}' if b is None or b == a else f'{a}–{b}'
    return f'〔清〕王维德《永宁通书》团结出版社李非白话注评本（docx 扫描图；台账 B012），书页 {p}'
def row(name, cells, an=None, printed=None):
    r = {'name': name, 'cells': cells}
    if an: r['an'] = an
    if printed: r['printed'] = printed
    return r
def table(title, pages, images, axis, columns, rows):
    for r in rows:
        assert len(r['cells']) == len(columns), (title, r['name'], len(r['cells']), len(columns))
        for k in list(r.get('an', {})) + list(r.get('printed', {})):
            assert k in columns, (title, r['name'], k)
    return {'title': title, 'pages': pages, 'images': images, 'axis': axis, 'columns': columns, 'rows': rows}
def write(fname, a, b, note, tables):
    d = {'_source': src(a, b), '_review': REVIEW, '_note': note, 'tables': tables}
    with open(OUT + fname, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(fname, sum(len(t['rows']) for t in tables), 'rows')
