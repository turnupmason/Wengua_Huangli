"""fix.py SHAN < pairs ('OLD<TAB>NEW', '\n' in NEW = newline): replace once inside that mountain's section of KZ_24shan.txt"""
import sys, re
p='KZ_24shan.txt'; s=open(p,encoding='utf-8').read(); sh=sys.argv[1]
m=re.search(r'^## '+sh+r'山 .*?(?=^## )', s, flags=re.M|re.S); a0,a1=m.span(); sec=s[a0:a1]
for l in sys.stdin.read().splitlines():
    if not l.strip(): continue
    a,b=l.split('\t'); b=b.replace('\n','\n'); assert sec.count(a)==1,(a,sec.count(a)); sec=sec.replace(a,b)
open(p,'w',encoding='utf-8').write(s[:a0]+sec+s[a1:]); print('fixed',sh)
