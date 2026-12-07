import json, re, sys
N=r"C:/Users/wtmas/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_7ec3f18c-fe18-42b1-922c-90de8b7b7005/bulu-zashu/B013/"
OUT=r"D:/Wengua_Huangli/.claude/worktrees/book-bulu-zashu-571670/docs/sources/data/"
def psplit(s, sep):
    out=[];d=0;cur=''
    i=0
    while i<len(s):
        c=s[i]
        if c in '(（「': d+=1
        if c in ')）」': d-=1
        if d==0 and s.startswith(sep,i):
            out.append(cur); cur=''; i+=len(sep); continue
        cur+=c; i+=1
    out.append(cur)
    return [x.strip() for x in out if x.strip()]
def item(x):
    m=re.match(r'^(.*?)\((.*)\)$',x)
    if m and m.group(1): return m.group(1).strip(), m.group(2)
    return x, None
def items(field):
    names=[];notes={}
    for x in psplit(field,','):
        n,no=item(x); names.append(n)
        if no: notes.setdefault(n,[]).append(no)
    return names,notes
L=open(N+'part5-raw.txt',encoding='utf-8').read().strip().split('\n')
months=[];cur=None
DAYNORM={'卅':'三十'}
for l in L:
    if l.startswith('#') or not l.strip(): continue
    t,rest=l[0],l[2:]
    if t=='M':
        m,j,pg=rest.split(); cur={'month':m,'jian':j,'startPage':int(pg),'general':{},'zaJi':{},'byLunarDay':{},'byGanzhi':{}}; months.append(cur)
    elif t in 'GZ':
        tgt=cur['general'] if t=='G' else cur['zaJi']
        for kv in psplit(rest,'; '):
            k,v=kv.split('=',1); tgt[k.strip()]=v.strip()
    elif t=='D':
        k,v=rest.split('=',1); k=DAYNORM.get(k,k)
        cur['byLunarDay'][k]=[x for x in v.split(' ') if x]
    elif t=='X':
        f=rest.split('|')
        gz=f[0]
        while len(f)<10: f.append('')
        jx={}
        for p in psplit(f[1],','):
            if ':' in p:
                a,b=p.split(':',1); jx[a]=b
            else: jx['note']=p
        jc,jcn=item(f[3]); wx,wxn=item(f[4])
        yishi=f[5]
        ji,n1=items(f[6]); xi,n2=items(f[7]); yi,n3=items(f[8]); jj,n4=items(f[9])
        d={'jiuXing':jx,'nayin':f[2],'jianchu':jc,'wuxingRi':wx,'yiShi':yishi,'ji':ji,'xiong':xi,'yi':yi,'ji_':jj}
        notes={}
        for nm,src in (('ji',n1),('xiong',n2),('yi',n3),('ji_',n4)):
            for k,v in src.items(): notes[nm+':'+k]='; '.join(v)
        if jcn: notes['jianchu']=jcn
        if wxn: notes['wuxingRi']=wxn
        if notes: d['note']=notes
        cur['byGanzhi'][gz]=d
order=['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十']
for m in months:
    assert sorted(m['byLunarDay'])==sorted(order),(m['month'],set(order)^set(m['byLunarDay']))
    m['byLunarDay']={k:m['byLunarDay'][k] for k in order}
    assert len(m['byGanzhi'])==60
doc={
 'source':'《鰲頭通書大全》(熊宗立著,鍾義明校,武陵出版社,繁體豎排);交付文件 sha256 ed828b34…bb113;卷六後段「日用集宜」十二月六十日吉凶宜忌,書頁 431–524',
 'ledger':'B013','compiler':'Claude(AI)','date':'2026-12-06','review':'AI 錄入整理;創始人 2026-12-06 授權默認審定',
 'monthNote':'月=節氣月(以月建論):逐日干支表(byGanzhi)按節氣月建;逐日神煞(byLunarDay)按農曆日。',
 'fields':{
  'general':'月總:天德、月德、地月將、天道、天月將、躔次宜用時;鍾按只記「有按語、講什麼」',
  'zaJi':'日凶雜忌(爭雄、伏龍、財離、蛟龍、離別、咸池、氣往亡、胎神、三不返、反激、四虛敗、滅門、五不遇、四窮、九良星、宅龍、絕煙火、八風、觸水龍、亡嬴失本、四順、四逆)',
  'byLunarDay':'初一至三十逐日神煞(橫天朱雀、大小空亡、六壬空、赤口、龍禁、月忌、楊公忌、長短星、天地凶敗、四不祥、天休廢、瘟星出入、攔路虎、赤松子忌、土忌、天乙絕氣、四方耗等)',
  'byGanzhi':'六十甲子:jiuXing=日家紫白(按節氣分順逆);nayin=納音五行;jianchu=建除;wuxingRi=義/制/伐/寶/專日;yiShi=宜用時;ji=吉神;xiong=凶神;yi=宜;ji_=忌;note=存疑或印誤註',
 },
 'caveats':['逐日表經鍾義明訂正並增補缺漏吉凶神煞與宜忌(書頁 525 鍾按),非全為熊氏原書。','五月卯日天火、未日地火為鍾氏增入(書頁 461 鍾按)。','五月黑星除申日外不另註(與黑道同位,書頁 468 鍾按)。','(?)為字形存疑;「重出」為同格重印;「印如此」為疑誤照錄。'],
 'months':months,
}
json.dump(doc,open(OUT+'B013-v6-months.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
# cell count
cells=0
for m in months:
    cells+=len(m['general'])+len(m['zaJi'])+sum(len(v) for v in m['byLunarDay'].values())
    for g,d in m['byGanzhi'].items():
        cells+=4+len(d['jiuXing'])+len(d['ji'])+len(d['xiong'])+len(d['yi'])+len(d['ji_'])
print('cells',cells)
