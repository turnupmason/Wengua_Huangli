# usage: python ins.py < lines ; first stdin line "YEAR [PAGE]"; appends rest at end of YEAR block (creates header at EOF if absent)
import sys,os,shutil
D=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8\v9raw.txt"
raw=sys.stdin.buffer.read().decode('utf-8').strip("\n").split("\n")
hdr=raw[0].split(); y=hdr[0]; new="\n".join(raw[1:])+"\n"
L=open(D,encoding='utf-8').read().splitlines(keepends=True)
assert len(L)>100
idx=[i for i,l in enumerate(L) if l.startswith("# "+y+" ")]
if not idx:
    L.append(f"# {y} {hdr[1]}\n"); L.append(new)
else:
    j=idx[0]+1
    while j<len(L) and not L[j].startswith("# "): j+=1
    L.insert(j,new)
shutil.copy(D,D+".bak")
open(D+".tmp",'w',encoding='utf-8').write("".join(L)); os.replace(D+".tmp",D)
print("ok",y,len(raw)-1)
