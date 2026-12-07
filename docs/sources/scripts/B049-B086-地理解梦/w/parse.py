import re
L=open('b086-down.md',encoding='utf-8').read().split('\n')
P=[r'^- \*\*([^*]+)\*\*｜p?([\d–\-/ ,p]+(?:（[^）]*）)?)[：:]',r'^- ([^｜：*]+)｜p?([\d–\-/ ,p]+(?:（[^）]*）)?)[：:]']
ents=[];head=None
for i,l in enumerate(L,1):
    if l.startswith('#'):
        m=re.search(r'（(p[\d–]+)',l); head=m.group(1) if m else None
        if l.startswith('### A'): head='p171'
        continue
    if not l.startswith('- ') or i in (513,514,515,516,747) or l.startswith('- 封底'): continue
    for p in P:
        m=re.match(p,l)
        if m: n,pg=m.group(1).strip(),m.group(2).strip().lstrip('p'); break
    else:
        m=re.match(r'^- (?:梦见)?([^：]+)：',l); n,pg=m.group(1),(head or "?").lstrip("p")
    ents.append((len(ents),i,n,pg,l))
