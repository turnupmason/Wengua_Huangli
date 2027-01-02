"""B050-表.md 照 server/data/B050-60nv.json、B050-24shan.json 重排表格行（数据后来照原书改过，页面没有跟着改，2026-12-31）。
在 apps/huangli 目录下跑；只动表格行，说明文字不动。会盖掉表格行里另外改过的字，跑完看 git diff。"""
import json,re,sys
P='../../docs/dianji/B050-表.md'; t=open(P,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; L=t.split(nl)
W={w['nv']:w for w in json.load(open('server/data/B050-60nv.json',encoding='utf8'))['women']}
B=json.load(open('server/data/B050-24shan.json',encoding='utf8')); SH={s['shan']:s for s in B['shan']}; Y=B['years']
G={'吉':'吉','凶':'凶','半':'半吉'}; Z='子丑寅卯辰巳午未申酉戌亥'; N='正 二 三 四 五 六 七 八 九 十 十一 十二'.split()
row=lambda c:'| '+' | '.join(x or '—' for x in c)+' |'
def wife(head,w):
    n=w['nv']; g=w['gong']; ms=lambda k:'、'.join(N[i-1] for i in w['months'][k])+'月' if w['months'].get(k) else '—'
    if '大利月' in head: return [n,ms('大利'),ms('吉利'),ms('妨翁姑'),ms('妨父母'),w['chanji'],w['fuxing'],w['fuxing_chong'],w['tiansi'],w['tiansi_chong'],g['命'],g['男女'],g['夫妻'],g['胎元']]
    if '子日' in head: return [n]+[G[w['days'][z]['grade']]+('：'+'、'.join(w['days'][z]['items']) if w['days'][z]['items'] else '') for z in Z]
    if '孤辰寡宿' in head: return [n]+[w['ji'].get(h.strip()) for h in head.strip('| ').split('|')[1:]]
    if '见甲' in head: return [n]+[f"{w['liushen'][x]['shen']}（{G[w['liushen'][x]['grade']]}）" for x in '甲乙丙丁戊己庚辛壬癸']
    if '破碎杀' in head:
        p={a.split('：')[0]:a.split('：',1)[1] for a in w['pei']}
        return [n,p.get('破碎杀配'),p.get('父灭子胎配'),w.get('chanji_jie'),w.get('shi_jie')]
    if '制化' in head and head.count('|')==3: return [n,'；'.join(w['zhihua'])]
    if '地支' in head and '天干' in head: return None
    return [n]+[{'○':'【吉】','●':'【凶】','◐':'【半吉】'}[x[0]]+x[1:] for x in w['shi']]
def sha(s):
    out=[]
    for k,v in s['sha'].items():
        m=re.fullmatch(r'(.*?)（(.*)）',v,re.S); out.append([k,m[1],m[2]] if m else [k,v,None])
    return out
head=None; cur=None; ch={}; unk={}; i=0
while i<len(L):
    l=L[i]
    m=re.match(r'## (.)山吉凶总局',l)
    if l.startswith('## '): cur=m and m[1]; sec=l
    if not l.startswith('|'): head=None; i+=1; continue
    if head is None: head=l; i+=2; continue
    c=[x.strip() for x in l.strip().strip('|').split('|')]; new=None
    if c[0] in W and '女命' in head: new=wife(head,W[c[0]])
    elif c[0] in Y and head.startswith('| 年 '): new=[c[0]]+['、'.join(Y[c[0]][h.strip()[0]]) for h in head.strip('| ').split('|')[1:]]
    elif cur and '神煞' in head:
        j=i
        while j<len(L) and L[j].startswith('|'): j+=1
        nr=[row(r) for r in sha(SH[cur])]
        if L[i:j]!=nr: ch.setdefault(sec,[]).append((L[i:j],nr)); L[i:j]=nr
        i+=len(nr); continue
    elif cur and '山运纳音' in head:
        s=SH[cur]; k=c[0][:2]; no=next((x[3:] for x in s['more']['山运注'] if x.startswith(k)),None)
        if no is None: print('没有山运注',cur,k,s['more']['山运注'][:6]); i+=1; continue
        a,_,b=no.partition('；'); new=[c[0],next(x for x in s['shanyun'] if x.startswith(k))[3:],a,re.sub('^(：|穿山)+','',b)]
    if new and row(new)!=l: ch.setdefault(sec,[]).append(([l],[row(new)])); L[i]=row(new)
    i+=1
if '--write' in sys.argv: open(P,'w',encoding='utf8',newline='').write(nl.join(L))
for s,v in ch.items():
    print(s,len(v))
    for a,b in v[:400]:
        for x in a:
            if x not in b: print('  -',x[:900])
        for x in b:
            if x not in a: print('  +',x[:900])
