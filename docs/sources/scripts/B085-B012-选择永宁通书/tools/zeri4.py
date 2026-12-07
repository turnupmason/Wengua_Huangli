import json,sys,re
sys.stdout.reconfigure(encoding='utf-8')
rows=[json.loads(l) for l in open('data/B085-zeri-duanli.jsonl',encoding='utf-8')]
out=[];seen=set()
ZJ=['朱雀黑道','天瘟','土瘟','天贼','受死','天火','独火','十恶','四部','转杀','九土鬼','正四废','建','破','丙日','丁日','午日','每月初七、十五、二十七（灶不可移动）','每月初八、十六、十七及六甲胎神占月（忌拆灶修理）']
for r in rows:
    k=(r['category'],r['yongshi'])
    if k in seen and r['yongshi']=='合长生寿器': continue
    seen.add(k)
    r['yi']=[x for x in r['yi'] if x not in ('吉神','桑门传衣钵同')]
    r['yi']=[x.replace('——「此皆神在之日」','') for x in r['yi']]
    if r['yongshi'] in ('造厨','砌灶'): r['ji']=ZJ
    if r['yongshi']=='栽竹': r['yi']=['甲辰','五月十三','依月数为日（正月初一、二月初二……）']+[x for x in r['yi'] if '不食日' in x or x in ('黄道','生炁','禄库','母仓','旺日','天仓','丰旺','成','开','满','收')]
    if r['yongshi']=='合长生寿器': r['pdf']=201; r['note']=(r['note']+'；续见p202').strip('；')
    r['note']=re.sub(r'^另','忌项含',r['note'])
    r['note']=r['note'].replace('；另','；忌项含')
    out.append(r)
with open('data/B085-zeri-duanli.jsonl','w',encoding='utf-8') as f:
    for r in out: f.write(json.dumps(r,ensure_ascii=False)+'\n')
print(len(out))
