from common import *
d = json.load(open(OUT + '/B013-v3-jiri.json', encoding='utf-8'))
b = json.load(open(OUT + '/B011-jiri.json', encoding='utf-8'))
def find_b(name):
    for t in b['表']:
        if t['篇名'].startswith(name) or name in t['篇名']:
            return {k: t['months'].get(k, []) + t.get('extra', {}).get(k, []) for k in set(t['months']) | set(t.get('extra', {}))}
pairs = [('出行', '逐月吉日出行', '逐月出行吉日'), ('行船', '逐月行船吉日', '逐月行船'), ('雕刻印板', '逐月雕刻吉日', None),
         ('男冠女笄', '逐月冠笄吉日', None), ('上官赴任', '逐月上官赴任吉日', None), ('出兵收捕', '逐月出兵征伐吉日', None)]
for key, bname, pian in pairs:
    u = [x for x in d['用事'] if x['用事'].startswith(key) and isinstance(x.get('逐月'), dict) and (pian is None or pian in x.get('篇名', ''))][0]
    bm = find_b(bname)
    print('==', key, bname)
    for k in MN:
        a = u['逐月'].get(k, {})
        if isinstance(a, list): a = {'主': a}
        A = set(a.get('主', []) + a.get('外', []))
        B = set(bm.get(k, [])) if bm else set()
        if A ^ B:
            print(' ', k, '僅鰲頭', sorted(A - B), '僅象吉', sorted(B - A))
