import re,json,sys
sys.stdout.reconfigure(encoding='utf-8')
md=open('notes/E-p161-211.md',encoding='utf-8').read().splitlines()
cat=None;pdf=None;out=[]
for ln in md:
    m=re.match(r'## p(\d+)',ln)
    if m: pdf=int(m.group(1)); continue
    if ln.startswith('## 机读'): break
    if pdf is None or pdf<182: continue
    m=re.match(r'\*\*(.+?类)\*\*',ln.strip())
    if m: cat=m.group(1); continue
    if ln.strip().startswith('**择时断例**'): cat='择时断例'
    m=re.match(r'- \*\*(.+?)\*\*(.*?)：(.*)$',ln)
    if m and cat:
        out.append(dict(category=cat,yongshi=m.group(1)+m.group(2),raw=m.group(3),pdf=pdf))
    elif ln.startswith('  - ') and out:
        out[-1]['raw']+=' ｜'+ln.strip()[2:]
    elif out and ln.startswith('  ') and ln.strip():
        out[-1]['raw']+=' ｜'+ln.strip()
for o in out: print(o['pdf'],o['category'],'|',o['yongshi'],'|',o['raw'][:90])
json.dump(out,open('tools/zeri_raw.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(out))
