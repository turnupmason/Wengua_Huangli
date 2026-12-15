import sys,re
def recon(path,colw=40):
    items=[]
    for line in open(path,encoding='utf-8-sig'):
        for tok in line.split():
            m=re.match(r'(.+)@(-?\d+),(-?\d+)$',tok)
            if m: items.append((int(m[2]),int(m[3]),m[1]))
    items.sort()
    cols=[]
    for x,y,t in items:
        if cols and x-cols[-1][0]<=colw: cols[-1][1].append((y,t)); 
        else: cols.append([x,[(y,t)]])
    out=[]
    for x,cs in reversed(cols):
        out.append(''.join(t for y,t in sorted(cs)))
    return out
if __name__=='__main__':
    for l in recon(sys.argv[1]): print(l)
