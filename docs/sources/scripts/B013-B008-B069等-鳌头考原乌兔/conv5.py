import re,sys
sys.path.insert(0,r"C:/Users/wtmas/AppData/Local/Temp/claude/ba59a6a6212301d9/ab01102c-f3a8-41f7-a1ae-89ef7e4b2260/scratchpad")
from t2s import t2s
def convparen(cell):
    return re.sub(r'(\([^)]*\)|（[^）]*）)',lambda m:t2s(m.group(0)),cell)
def run(p, keep_secs, partial=None, out_conv=None):
    L=open(p,encoding='utf-8').read().split('\n'); sec=''; conv=[]
    for i,l in enumerate(L):
        if l.startswith('## ') or l.startswith('### '): sec=l.split()[1] if l.startswith('### ') else l[3:5]; L[i]=t2s(l); conv.append(L[i]); continue
        if l.startswith('|') and not re.match(r'^\|[-| ]+\|$',l):
            cells=l.split('|')
            if sec in keep_secs:
                if i>0 and re.match(r'^\|[-| ]+\|$',L[i+1] if i+1<len(L) else ''): L[i]=t2s(l); conv.append(L[i]); continue  # header
                cols=keep_secs[sec]  # indices of cells to keep (1-based cell idx); others convert
                cells=[ (convparen(c) if j in cols else t2s(c)) for j,c in enumerate(cells)]
                L[i]='|'.join(cells); conv.append('|'.join(c for j,c in enumerate(cells) if j not in cols)); continue
        L[i]=t2s(l); conv.append(L[i])
    open(p,'w',encoding='utf-8').write('\n'.join(L))
    return conv
