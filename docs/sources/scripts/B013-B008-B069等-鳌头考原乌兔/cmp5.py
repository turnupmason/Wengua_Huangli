import json
d=json.load(open(r"D:/Wengua_Huangli/.claude/worktrees/book-bulu-zashu-571670/docs/sources/data/B013-v6-months.json",encoding='utf-8'))
M=d['months']; ZHI='子丑寅卯辰巳午未申酉戌亥'
def zhiset(m,name,field='xiong',exact=True):
    r=[]
    for g,x in m['byGanzhi'].items():
        if any((n==name if exact else name in n) for n in x[field]): r.append(g)
    return r
TIANZEI={'寅':'辰','卯':'酉','辰':'寅','巳':'未','午':'子','未':'巳','申':'戌','酉':'卯','戌':'申','亥':'丑','子':'午','丑':'亥'}
def chk(name,rule,field='xiong',exact=True,by='zhi'):
    print('==',name)
    for i,m in enumerate(M):
        got=zhiset(m,name,field,exact)
        exp=rule(i,m)
        if by=='zhi':
            gz=sorted(set(g[1] for g in got))
        else: gz=sorted(got)
        e=sorted(exp) if isinstance(exp,(set,list)) else exp
        ok = (set(gz)==set(e))
        print(m['month'],'OK' if ok else 'DIFF','book:',''.join(gz) if by=='zhi' else gz,'rule:',''.join(e) if by=='zhi' else e, ('' if ok else ' all:'+','.join(got)))
chk('天賊',lambda i,m:{TIANZEI[m['jian']]})
chk('往亡',lambda i,m:{'寅巳申亥卯午酉子辰未戌丑'[i]},exact=False)
chk('歸忌',lambda i,m:{'丑寅子'[i%3]})
chk('受死',lambda i,m:{'戌辰亥巳子午丑未寅申卯酉'[i]})
chk('天罡',lambda i,m:{'巳子未寅酉辰亥午丑申卯戌'[i]})
chk('河魁',lambda i,m:{'亥午丑申卯戌巳子未寅酉辰'[i]})
chk('土瘟',lambda i,m:{ZHI[(i+1+3)%12]})
chk('月厭',lambda i,m:{'戌酉申未午巳辰卯寅丑子亥'[i]})
chk('血忌',lambda i,m:{'丑未寅申卯酉辰戌巳亥午子'[i]})
chk('血支',lambda i,m:{ZHI[(i+1)%12]})
chk('月殺',lambda i,m:{'丑戌未辰'[i%4]},exact=False)
chk('土符',lambda i,m:{'丑巳酉寅午戌卯未亥辰申子'[i]})
chk('天狗',lambda i,m:{ZHI[(ZHI.index(m['jian'])+4)%12]})
