import json,sys
E={r['d']:r for r in json.load(open('expected.json',encoding='utf-8'))}
C={'星期':'w','农历':'lds','干支':'gz','五行':'ny','建除':'zx','天星':'xiu','时辰':'zi'}
XIU={'翼','觜'}
for y in sys.argv[1:]:
    J=json.load(open(f'out/{y}.json',encoding='utf-8'))
    for m in J['months']:
        a,b=m['first_row'],m['last_row']
        ds=[d for d in E if a<=d<=b]
        assert E[a]['ld']==1, (m['title'],a)
        nxt=sorted(d for d in E if d>b)[0]; assert E[nxt]['ld']==1,(m['title'],b)
        for k in m['marks']: assert a<=k['d']<=b,(k)
        for d in m['diffs']:
            assert a<=d['d']<=b,d
            if d['col'] in C and d['expected'] and not d['expected'].endswith('1'):
                assert E[d['d']][C[d['col']]]==d['expected'],(d,E[d['d']][C[d['col']]])
        # every expected 翼/觜 day should have a variant diff (book uses 翌/咀 everywhere) - report missing
        vd={d['d'] for d in m['diffs'] if d['col']=='天星'}
        miss=[d for d in ds if E[d]['xiu'] in XIU and d not in vd]
        if miss: print(y,m['title'],'xiu 翼/觜 days without diff:',miss)
        # expected jieqi present?
        ejq={d:E[d]['jq'] for d in ds if E[d]['jq']}
        bj={j['d'] for j in m['jieqi']}
        for d,q in ejq.items():
            if d not in bj and not any(x['d']==d and x['col']=='节气' for x in m['diffs']): print(y,'jieqi missing',d,q)
    print(y,'ok')
