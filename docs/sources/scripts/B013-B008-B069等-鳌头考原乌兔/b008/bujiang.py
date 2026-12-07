import re,json
ring24="子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬"
gpos={g:ring24.index(c) for g,c in zip("甲乙丙丁戊己庚辛壬癸","甲乙丙丁艮坤庚辛壬癸")}
Z="子丑寅卯辰巳午未申酉戌亥"; G="甲乙丙丁戊己庚辛壬癸"
yan="戌酉申未午巳辰卯寅丑子亥"
src="""正月辛亥辛丑辛卯庚子庚寅己亥己丑己卯丁亥丁丑丁卯丙子丙寅二月庚子庚寅庚戌己亥己丑丁亥丁丑丙子丙戌丙寅乙亥乙丑三月己酉己亥己丑丁酉丁亥丁丑丙戌丙子乙酉乙亥乙丑甲戌甲子四月丁酉丁亥丙申丙戌丙子戊戌戊申戊子乙酉乙亥甲申甲戌甲子五月丙申丙戌戊申戊戌癸未乙酉乙亥甲申甲戌癸未癸酉癸亥六月乙未乙酉戊戌戊申戊午甲午甲申甲戌癸未癸酉壬午壬申壬戌七月乙巳乙未乙酉戊午戊申甲午甲申癸未癸酉癸巳壬申壬午八月甲辰甲午甲申戊辰戊午戊申癸巳癸未壬辰壬午壬申辛巳辛未九月戊辰戊午癸卯癸巳癸未壬辰壬午辛卯辛巳辛未庚辰庚午十月癸卯癸巳己卯己巳壬寅壬辰壬午辛卯辛巳庚寅庚辰庚午十一月壬寅壬辰巳丑己卯己巳辛丑辛卯辛巳庚寅庚辰丁丑丁卯丁巳十二月己丑己卯辛丑辛卯庚子庚寅丁丑丁卯丙子丙寅丙辰庚辰"""
parts=re.split(r'(正月|二月|三月|四月|五月|六月|七月|八月|九月|十月|十一月|十二月)',src)[1:]
out=[]
for m in range(12):
    lst=[parts[2*m+1][i:i+2] for i in range(0,len(parts[2*m+1]),2)]
    p=ring24.index(yan[m])
    gs=sorted(G,key=lambda g:(p-gpos[g])%24)[:5]
    zs=[Z[(Z.index(yan[m])+k)%12] for k in range(1,6)]
    calc=[g+z for g in gs for z in zs if G.index(g)%2==Z.index(z)%2]
    s=set(lst); c=set(calc)
    print(parts[2*m],len(lst),len(calc),'src-only',sorted(s-c),'calc-only',sorted(c-s),'dups',[x for x in lst if lst.count(x)>1])
    out.append({"month":m+1,"yueyan":yan[m],"source":lst,"computed":calc})
json.dump(out,open(r"C:/Users/wtmas/AppData/Local/Temp/claude/ba59a6a6212301d9/ab01102c-f3a8-41f7-a1ae-89ef7e4b2260/scratchpad/b008/bujiang.json","w",encoding="utf8"),ensure_ascii=False)
