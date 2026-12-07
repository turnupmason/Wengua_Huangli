import sys
f='C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/notes3/m04_raw.txt'
s=open(f,encoding='utf-8').read()
a=sys.argv[1:]
for i in range(0,len(a),2):
    assert s.count(a[i])==1,(a[i],s.count(a[i])); s=s.replace(a[i],a[i+1])
open(f,'w',encoding='utf-8').write(s)
