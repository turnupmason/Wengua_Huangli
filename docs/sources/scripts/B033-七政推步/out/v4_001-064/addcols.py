import sys,json
# addcols.py spec.json : {"page":..,"title":..,"part":..,"notes":..,"cols":[header...],"labels":[...],"data":[[col values str]...]}
s=json.load(open(sys.argv[1],encoding='utf8'))
c=[x.split() for x in s['data']]
for x,h in zip(c,s['cols'][1:]):
    assert len(x)==len(s['labels']),(h,len(x))
with open('data.txt','a',encoding='utf8') as f:
    f.write(f"#T page={s['page']} ; title={s['title']} ; part={s['part']} ; notes={s['notes']}\n")
    f.write("#C "+"|".join(s['cols'])+"\n")
    for i,l in enumerate(s['labels']): f.write(l+"| "+" ".join(x[i] for x in c)+"\n")
