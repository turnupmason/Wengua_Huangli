import json,sys
d=json.load(open('D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-yuebiao.json',encoding='utf8'))['months']['5']['日']
for g in sys.argv[1:]:
    v=d.get(g)
    if not v: print(g,'MISSING');continue
    print(g,v['纳音'],v['日体'],v['建除'],v.get('来源'),'诸事不宜' if v.get('诸事不宜') else '')
    print(' 吉:','、'.join(v['吉神']));print(' 凶:','、'.join(v['凶神']));print(' 宜:','、'.join(v['宜']));print(' 忌:','、'.join(v['忌'] or []))
    for k in v:
        if k not in('纳音','日体','建除','来源','吉神','凶神','宜','忌','诸事不宜'):print(' ',k,v[k])
