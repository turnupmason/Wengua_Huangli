import sys, runpy
# usage: rep.py <file> <edits.py>  ; edits.py defines E = [(old,new),...]
f, ep = sys.argv[1], sys.argv[2]
E = runpy.run_path(ep)['E']
s = open(f, encoding='utf-8').read()
for i,(o,n) in enumerate(E):
    c = s.count(o)
    if c != 1:
        sys.exit(f'edit {i}: count={c}: {o[:80]}')
    s = s.replace(o, n)
open(f, 'w', encoding='utf-8').write(s)
print('ok', len(E))
