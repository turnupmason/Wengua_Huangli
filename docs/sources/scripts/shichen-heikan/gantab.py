from books import *
X=json.load(open(D+'B007-p269-305.json',encoding='utf-8'))
print('协纪天官',X['天官贵人']['rows'] if 'rows' in X['天官贵人'] else X['天官贵人'])
print('协纪福星',X['福星贵人'].get('rows',X['福星贵人']))
q=json.load(open(D+'B079-fangshen.json',encoding='utf-8'))['按日干']
print('臞仙B079', {k:''.join(v) if all(len(x)==1 for x in v) else v for k,v in q.items()})
import csv
rows=[r for r in csv.reader(open(D+'B085-dingshi.tsv',encoding='utf-8'),delimiter='\t')][1:]
dd=collections.defaultdict(dict)
for r in rows:
    if r[3]=='日干': dd[r[1]][r[4]]=r[5]
for k,v in dd.items(): print('选择卷二定时',k,[v.get(g,'') for g in GAN])
a=json.load(open(D+'B013-v7-shijia.json',encoding='utf-8'))['shijia_jishen_by_daygan']
for k,v in a.items():
    if isinstance(v,dict): print('鳌头',t2s(k),[t2s(v.get(g,'')) for g in GAN] if '甲' in v else v)
