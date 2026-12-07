import json,sys,re
from collections import Counter,OrderedDict
sys.stdout.reconfigure(encoding='utf-8')
rows=[json.loads(l) for l in open('data/B085-zeri-duanli.jsonl',encoding='utf-8')]
ZY=['黄道','生炁','禄库','母仓','旺日','天仓','丰旺','鼠雀不食日（甲午、癸亥）','百虫不食日（乙丑、乙亥、乙未、己亥、壬寅、癸卯、壬子）','飞虫不食日（初一、三、四、五、七、九、十、十八、廿一、廿九）','成','开','满','收']
def fmt(l): return '、'.join(l) if l else '—'
res={}
cats=OrderedDict()
for r in rows:
    if r['kind']!='用事': continue
    cats.setdefault(r['category'],[]).append(r)
for c,rs in cats.items():
    cnt=Counter(tuple(r['ji']) for r in rs if len(r['ji'])>4)
    groups=[list(k) for k,v in cnt.items() if v>=2]
    lines=[]
    gname={}
    for i,g in enumerate(groups):
        nm='组忌'+'甲乙丙丁戊己庚辛'[i]
        gname[tuple(g)]=nm
        who=[r['yongshi'] for r in rs if r['ji']==g]
        lines.append(f'- **{nm}**（{"、".join(who)}共用）：{fmt(g)}')
    lines.append('')
    lines.append('| 用事 | 宜（日辰／吉神／建除） | 忌 | 备注 | PDF |')
    lines.append('|---|---|---|---|---|')
    for r in rs:
        yi=r['yi']; tag=''
        if yi[-len(ZY):]==ZY: yi=yi[:-len(ZY)]; tag='＋种植总则宜项'
        ji=r['ji']
        ji_s=gname.get(tuple(ji)) or fmt(ji)
        if c=='种植类' and len(ji)>=13:
            own=[x for x in ji if not any(x.startswith(z[:3]) for z in ['地火','田火','虚耗','九空','焦坎','天贼','狼籍','地隔','田痕','地空亡','农事忌','天地不'])]
            ji_s=(fmt(own)+'；' if own else '')+'种植总则忌项'
        note=re.sub(r'忌项含.*?（p\d+）','',r['note']).strip('；')
        y=fmt(yi)+tag
        lines.append(f"| {r['yongshi']} | {y} | {ji_s} | {note or ''} | {r['pdf']} |")
    res[c]='\n'.join(lines)
json.dump(res,open('tools/tables.json','w',encoding='utf-8'),ensure_ascii=False)
for c in res: print(c,len(res[c]))
print(res['莅政类'][:1500])
