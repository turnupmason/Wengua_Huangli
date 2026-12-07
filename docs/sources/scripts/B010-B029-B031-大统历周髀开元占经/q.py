import sys,re
sys.stdout.reconfigure(encoding="utf-8")
for f in sys.argv[1:]:
    t=open(f,encoding='utf8').read()
    qs=re.findall(r'「([^」]*)」',t)
    long=[q for q in qs if len(q)>15]
    print(f,len(qs),'long:',len(long))
    for q in long[:15]: print('  ',len(q),q)
