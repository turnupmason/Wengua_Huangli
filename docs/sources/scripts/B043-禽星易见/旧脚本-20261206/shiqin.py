import re,json
segs={}
for line in open('b043.txt',encoding='utf8'):
    m=re.match(r'【(\d+)】(.*)',line.rstrip('\n'))
    if m: segs[int(m.group(1))]=m.group(2)
X='角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
alias={'翌':'翼','𭥦':'昴','胄':'胃'}
YAO='日月火水木金土'  # column order
QY={x:'木金土日月火水'[i%7] for i,x in enumerate(X)}
BR='子丑寅卯辰巳午未申酉戌亥'
ranges={1:(24,34),2:(38,48),3:(52,60),4:(64,72),5:(76,82),6:(86,95),7:(99,102)}
out={}; bad=[]
for yuan,(a,b) in ranges.items():
    t=''.join(segs[i] for i in range(a,b+1))
    t=re.sub(r'^.*?时禽','',t,count=1)
    for k,v in alias.items(): t=t.replace(k,v)
    toks=re.findall(r'([子丑寅卯辰巳午未申酉戌亥])|(['+X+r'])\s*(?:〈([^〉]*)〉)?',t.replace('　',''))
    grid={}; cur=None
    for br,xiu,note in toks:
        if br: cur=br; grid[cur]=[]; continue
        grid[cur].append([xiu,note])
    shou='虚奎毕鬼翼氐箕'[yuan-1]
    # formula: day d (0..6 within week from 甲子), hour h: 元首+12d+h ; column by 七曜 of 日禽 = 元首+d
    rows={}
    for h,br in enumerate(BR):
        cells=grid.get(br,[])
        if len(cells)!=7: bad.append((yuan,br,len(cells),cells))
        for d in range(7):
            rijin=X[(X.index(shou)+d)%28]; col=YAO.index(QY[rijin])
            exp=X[(X.index(shou)+12*d+h)%28]
            got=cells[col][0] if col<len(cells) else None
            if got!=exp: bad.append((yuan,br,QY[rijin],'exp',exp,'got',got))
    out[yuan]=grid
json.dump(out,open('shiqin_raw.json','w',encoding='utf8'),ensure_ascii=False)
print(len(bad)); [print(b) for b in bad]
