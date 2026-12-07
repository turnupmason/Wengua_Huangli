import sys; sys.stdout.reconfigure(encoding="utf-8")
import json
rows=[json.loads(l) for l in open('notes/E-shi.jsonl',encoding='utf-8')]
BR='子丑寅卯辰巳午未申酉戌亥';G='甲乙丙丁戊己庚辛壬癸'
star={'青龙':['太乙星','天贵星'],'明堂':['贵人星','明辅星'],'金匮':['福德星','月仙星'],'天德':['宝光星','天德星'],'玉堂':['少微星','天开星'],'司命':['凤辇星','日仙星'],'天刑':['天刑星'],'朱雀':['天讼星'],'白虎':['天杀星','天煞星'],'天牢':['锁神星'],'元武':['天狱星'],'勾陈':['地狱星']}
allstars=set(s for v in star.values() for s in v)|{'明辅星'}
iss=[]
for r in rows:
    d=r['dao'][:2]; its=r['items']
    ss=[i for i in its if i in allstars]
    exp=star[d]
    for s in exp:
        if s=='天煞星':continue
        if d=='白虎':
            if not any(x in its for x in ['天杀星','天煞星']): iss.append((r['day'],r['hour'],'missing 天杀')); break
            continue
        if s not in its: iss.append((r['day'],r['hour'],'missing '+s))
    for s in ss:
        if s not in exp and not (d=='白虎' and s in('天杀星','天煞星')): iss.append((r['day'],r['hour'],'extra '+s))
    di=BR.index(r['day'][1]); hi=r['hour_index']; st=G.index(r['day'][0])
    def has(x): return x in its
    if has('时建') and hi!=di: iss.append((r['day'],r['hour'],'时建 wrong'))
    if has('时破') and hi!=(di+6)%12: iss.append((r['day'],r['hour'],'时破 wrong'))
    jl={0:'申酉',5:'申酉',1:'午未',6:'午未',2:'辰巳',7:'辰巳',3:'寅卯',8:'寅卯',4:'子丑',9:'子丑'}[st]
    if has('截路空亡') and r['hour'] not in jl: iss.append((r['day'],r['hour'],'截路 wrong'))
    xi=(BR.index(r['day'][1])-st)%12  # xun start branch index
    kw=BR[(xi+10)%12]+BR[(xi+11)%12]
    if has('旬中空亡') and r['hour'] not in kw: iss.append((r['day'],r['hour'],'旬空 wrong'))
    wb={0:'申酉',1:'申酉',2:'亥子',3:'亥子',4:'寅卯',5:'寅卯',6:'巳午',7:'巳午',8:'丑辰未戌',9:'丑辰未戌'}[st]
    if has('五不遇') and r['hour'] not in wb: iss.append((r['day'],r['hour'],'五不遇 wrong'))
    if has('孤辰') and hi!=(di+10)%12: iss.append((r['day'],r['hour'],'孤辰 off'))
    if has('寡宿') and hi!=(di+4)%12: iss.append((r['day'],r['hour'],'寡宿 off'))
    if (has('天罡') or has('河魁')) and hi not in ((di+3)%12,(di+9)%12): iss.append((r['day'],r['hour'],'罡魁 off'))
# completeness per day for 时建/截路/旬空
from collections import defaultdict
byday=defaultdict(list)
for r in rows: byday[r['day']].append(r)
for d,rs in byday.items():
    for nm in ['时建','时破','截路空亡','旬中空亡','孤辰','寡宿','天罡','河魁']:
        n=sum(nm in r['items'] for r in rs)
        exp={'截路空亡':2,'旬中空亡':2}.get(nm,1)
        if n!=exp: iss.append((d,'-',f'{nm} count {n}'))
for i in iss: print(i)
