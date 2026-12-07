import json
G='甲乙丙丁戊己庚辛壬癸'; Z='子丑寅卯辰巳午未申酉戌亥'
JZ=[G[i%10]+Z[i%12] for i in range(60)]
MN=['正','二','三','四','五','六','七','八','九','十','十一','十二']
def L(s): return s.split()
def months(*rows):
    d={}
    for m,r in zip(MN,rows):
        if isinstance(r,tuple): d[m]={'主':L(r[0]),'外':L(r[1])}
        else: d[m]={'主':L(r),'外':[]}
    return d
def row12(s, keys=MN):
    v=L(s); assert len(v)==12,(s,len(v)); return dict(zip(keys,v))
NOTE='AI 录入整理；创始人 2026-12-06 授权默认审定。逐格照印刷字形录入（繁体），「照印」「存疑」见各条 note；规则生成的表已逐页抽核。'
SRC='B013《鳌头通书大全》熊宗立著、钟义明校，武陵出版社（繁体竖排扫描，无文字层）；台账 B013'
def dump(path,obj):
    with open(path,'w',encoding='utf-8') as f: json.dump(obj,f,ensure_ascii=False,indent=1)
    print(path, len(json.dumps(obj,ensure_ascii=False)))
