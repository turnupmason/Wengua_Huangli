import json,sys,collections
sys.path.insert(0,'D:/Wengua_Huangli/.claude/worktrees/dreamy-poincare-8dc8e5/docs/sources/data')
D="D:/Wengua_Huangli/.claude/worktrees/dreamy-poincare-8dc8e5/docs/sources/data/"
exec(open(D+'t2s_terms.py',encoding='utf-8').read().split('if __name__')[0])
GAN='甲乙丙丁戊己庚辛壬癸'; ZHI='子丑寅卯辰巳午未申酉戌亥'
JZ=[GAN[i%10]+ZHI[i%12] for i in range(60)]
HUANG={'青龙','明堂','金匮','天德','玉堂','司命'}
DAO={'青龙','明堂','金匮','天德','玉堂','司命','天刑','朱雀','白虎','天牢','玄武','勾陈'}
CANON={'日建':'建','时建':'建','時建':'建','日合':'合','六合':'合','月合':'合','日破':'破','时破':'破','時破':'破','日刑':'刑','时刑':'刑','時刑':'刑','日害':'害','时害':'害','時害':'害','六害':'害',
 '天乙贵人':'天乙','贵人':'天乙','阳贵人':'天乙','阴贵人':'天乙','天乙貴人':'天乙','天官贵人':'天官','福星贵人':'福星','天官贵人·福星贵人':'天官+福星',
 '日禄':'禄','八禄':'禄','八祿':'禄','日马':'马','驿马':'马','驛馬':'马','喜神':'喜神','五不遇':'五不遇','五不过':'五不遇',
 '路空':'截路','截路空':'截路','截路空亡':'截路','旬空':'旬空','旬中空':'旬空','旬中空亡':'旬空','三合':'三合','孤辰':'孤辰','寡宿':'寡宿','天罡':'天罡','河魁':'河魁','元武':'玄武'}
def canon(n):
    n=t2s(n).replace('「','').replace('」','')
    n=n.replace('黄道','').replace('黑道','') if n.replace('黄道','').replace('黑道','') in DAO|{'元武'} else n
    if n=='元武': n='玄武'
    if n=='宝光': return 'DAO:天德'
    if n in DAO: return 'DAO:'+n
    c=CANON.get(n,n)
    return c
def load():
    B={}
    xj=json.load(open(D+'B007-j32.json',encoding='utf-8'))['shichen']
    B['协纪']={(d,h['shi'][0]):{'ji':[canon(x) for x in h['ji']],'xiong':[canon(x) for x in h['xiong']]} for d,hs in xj.items() for h in hs}
    # vocab for classifying
    jiV=set(); xiV=set()
    for v in B['协纪'].values(): jiV|=set(v['ji']); xiV|=set(v['xiong'])
    zj=json.load(open(D+'B066-zhuji.json',encoding='utf-8'))['days']
    B['诹吉']={}
    for d in zj:
        for h in d['hours']:
            cs=[canon(x) for x in h['shen']]
            B['诹吉'][(d['day'],h['gz'][1])]={'ji':[c for c in cs if c in jiV or c.startswith('DAO:') and c[4:] in HUANG or c=='三合'],'xiong':[c for c in cs if c in xiV or c.startswith('DAO:') and c[4:] not in HUANG],'other':[c for c in cs if c not in jiV|xiV and not c.startswith('DAO:')]}
    ed=json.load(open(D+'B066-erdun.json',encoding='utf-8'))['charts']
    for dun in '阳阴':
        k='二遁'+dun; B[k]={}
        for c in ed:
            if c['dun']!=dun: continue
            for h in c['hours']:
                cs=[canon(x) for x in h['shen']]
                B[k][(c['day'],h['gz'][1])]={'ji':[x for x in cs if x in jiV|{'合','马','天乙'} or x.startswith('DAO:') and x[4:] in HUANG],'xiong':[x for x in cs if x in xiV|{'害'} or x.startswith('DAO:') and x[4:] not in HUANG]}
    at=json.load(open(D+'B013-v7-shijia.json',encoding='utf-8'))['sixty_day_hour_table']['days']
    B['鳌头']={}
    for d in at:
        for gz,v in d['hours'].items():
            B['鳌头'][(d['day'],gz[1])]={'ji':[canon(x) for x in v['吉']],'xiong':[canon(x) for x in v['凶']]}
    B['选择(臞仙)']={}
    for l in open(D+'B085-zhishi-720.jsonl',encoding='utf-8'):
        r=json.loads(l); cs=[canon(x) for x in r['items']]; dao=canon(r['dao'])
        cs=[dao]+[c for c in cs if not c.endswith('星')]   # 天运星=黄黑道别名
        QJ={'天乙','天官','福星','天官+福星','禄','马','合'}; QX={'破','害','截路','旬空','五不遇','孤辰','寡宿','天罡','河魁','十恶大败'}
        B['选择(臞仙)'][(r['day'],r['hour'])]={'ji':[c for c in cs if c in QJ or c.startswith('DAO:') and c[4:] in HUANG],'xiong':[c for c in cs if c in QX or c.startswith('DAO:') and c[4:] not in HUANG],'other':[c for c in cs if c=='建']}
    return B
def dao_of(cell):
    for c in cell['ji']+cell['xiong']+cell.get('other',[]):
        if c.startswith('DAO:'): return c[4:]
    return None
