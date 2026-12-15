"""生成阐微扫描本视读包。用法：python3 mkvis.py <草稿目录S（含 align.json、emap.json、tokens.json、txt/B087-pdf.txt）> <仓库根R> [输出目录 名:起:止 ...]
不给分段时按原 A–E 五段；图路径写 h200/pNNN_R.png、_L.png（render.py 输出）。"""
import json,os,re,sys
S=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__))
R=(sys.argv[2] if len(sys.argv)>2 else '.').rstrip('/')+'/'
OUT=sys.argv[3] if len(sys.argv)>3 else S+'/vis'
A=json.load(open(S+'/align.json',encoding='utf8'))['pages']
raw=open(S+'/txt/B087-pdf.txt',encoding='utf8').read()
em=json.load(open(S+'/emap.json')); ER=em['ER']; EP=em['EP']
toks=json.load(open(S+'/tokens.json',encoding='utf8'))
bz=json.load(open(R+'docs/sources/data/B087-mingli-biaozhu.json',encoding='utf8'))['items']
CH=[(x.split(':')[0],int(x.split(':')[1]),int(x.split(':')[2])) for x in sys.argv[4:]] or [('A',51,142),('B',143,234),('C',235,320),('D',321,410),('E',411,516)]
starts=[(r['page'],r['e_start']) for r in A if 'e_start' in r]
def scan_for(pos):
    best=None
    for p,s in starts:
        if s<=pos: best=p
    return best or 51
for t in toks:
    if t['scan'] is None: t['scan']=scan_for(t['pos'])
for name,a,b in CH:
    L=[f'# 视读包 {name}：阐微扫描页 {a}–{b}\n']
    epages=set()
    for r in A:
        n=r['page']
        if not a<=n<=b: continue
        L.append(f'\n## 扫描页 {n:03d}　图：h200/p{n:03d}_R.png、h200/p{n:03d}_L.png（裁切放大用 r300/p{n:03d}.png）')
        if 'e_start' in r:
            ex=raw[ER[r['e_start']]:ER[r['e_end']-1]+1]
            epages.update(r['e_pages'])
            L.append(f'对应电子本页：{",".join(r["e_pages"])}；自动对齐率 {r["ratio"]}（OCR 识别率约七成，低不代表有异文）')
            L.append('电子本对应文字（自动截取，首尾可能差几句；竖排命例的四柱大运在电子本里挤在页末，可能不在此段）：\n```\n'+ex+'\n```')
        else:
            L.append('（OCR 未对上电子本：可能是空白页、序跋、或电子本缺的内容——务必看图说明）')
        tk=[t for t in toks if t['scan']==n]
        if tk:
            L.append('待核字（电子本该处的字，看扫描本这里印的是什么）：')
            for t in tk: L.append(f"- T{t['pos']} 〔{t['kind']}〕 {t['e_page']} {t['ctx']}")
    L.append('\n# 本段涉及的命例（电子本 JSON；按电子本页列，逐造到扫描本里找到并核四柱、大运）\n')
    for it in bz:
        if it['page'] in epages:
            L.append(f"- {it['id']} | {it['page']} | {it['section']} | 四柱 {' '.join(x or '缺' for x in (it['pillars'] or ['缺']))} | 大运 {' '.join(it['luck'])}")
    os.makedirs(OUT,exist_ok=True); open(f'{OUT}/pack_{name}.md','w',encoding='utf8').write('\n'.join(L))
    print(name,len(L),sorted(epages)[:1],sorted(epages)[-1:], sum(1 for t in toks if a<=t['scan']<=b), sum(1 for it in bz if it['page'] in epages))
