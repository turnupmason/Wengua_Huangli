import json,re
N=r"C:/Users/wtmas/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_7ec3f18c-fe18-42b1-922c-90de8b7b7005/bulu-zashu/B013/"
OUT=r"D:/Wengua_Huangli/.claude/worktrees/book-bulu-zashu-571670/docs/sources/data/"
L=open(N+'part5-misc-raw.txt',encoding='utf-8').read().strip().split('\n')
peng=[];jianchuGe=[];xiuXiwei={};diXing=None;xiuShi=[];jianchuTable={};notes=[];zhisha={};ht={};jinfu=None
sec=None
for l in L:
    l=l.strip()
    if not l: continue
    if l.startswith('#'):
        sec=l; notes.append(l.lstrip('# ')); continue
    if '彭祖' in (sec or '') and '=' in l and not l.startswith(('T','S','HT')) and sec.startswith('# 彭祖'):
        k,v=l.split('=',1); peng.append({'key':k,'text':v}); continue
    if sec and sec.startswith('# 建除十二神'):
        k,v=l.split('=',1); jianchuGe.append({'jianchu':k,'text':v}); continue
    if sec and sec.startswith('# ○二十八宿喜畏'):
        k,v=l.split('=',1)
        if k=='鍾按': notes.append('二十八宿喜畏論 鍾按:'+v); continue
        xiuXiwei[k]=v; continue
    if l.startswith('T'):
        k,v=l[1:].split('=',1); yi,ji=v.split('|'); jianchuTable[k]={'yi':yi.split(','),'ji':ji.split(',')}; continue
    if l.startswith('S'):
        a,b,c=l[1:].split('|'); xiuShi.append({'xiu':a,'firstLine':b,'judgement':{kv.split('=',1)[0]:kv.split('=',1)[1] for kv in c.split(';') if '=' in kv},'raw':c}); continue
    if l.startswith('HT'):
        k,v=l[2:].split('=',1); ht[k]=v; continue
    if '=' in l:
        k,v=l.split('=',1)
        if k in ('要點','結語'): notes.append(k+':'+v)
        elif k=='金符經': jinfu=v
        elif k=='鍾按': notes.append('鍾按:'+v)
        else: zhisha[k]=v
doc={
 'source':'《鰲頭通書大全》(熊宗立著,鍾義明校,武陵出版社);卷六後段書頁 494–532','ledger':'B013','compiler':'Claude(AI)','date':'2026-12-06',
 'review':'AI 錄入整理;創始人 2026-12-06 授權默認審定',
 'pengzuBaiji':{'page':'494–495','items':peng,'note':'本書酉、亥各列兩條;己條印「券比並亡」'},
 'jianchuGe':{'page':'495–496','items':jianchuGe,'note':'彭祖百忌後接的建除宜忌歌(每星兩句,除、平、破列附句)'},
 'ershibaXiuXiWei':{'page':'496–499','items':xiuXiwei,'note':'二十八宿喜畏論:喜合/順/交/食/怕(畏)諸宿;鍾按:本篇經鍾氏參考他書增刪考訂,與卷十〈諸禽斷訣〉不一致'},
 'dixingRuZhonggong':{'page':'499–500','summary':'帝星入中宮星論:本書不取「帝星值月值日入中宮為吉」之說(以為褻瀆天帝);※八字生旺勿全者不拘此'},
 'zhiXiongShen':{'page':'500–501,530–532','items':zhisha,'note':'制凶神法(金神、白虎、赤口、木匠魘魅)與制諸凶神煞法(剋山家、陰府太歲、總法、泊宮生旺休囚、三煞、炙退、官符、火星);咒語只記起結句'},
 'jianchuShierXing':{'page':'525–526','table':jianchuTable},
 'ershibaXiuShiDuan':{'page':'526–529','items':xiuShi,'note':'每宿七言八句,只錄首句與各事吉凶要點','anyu':'原書按語(529):凶宿值日按四時旺衰——受剋、泄氣之時可用,生旺則凶;不可拘泥詩斷'},
 'jinfuJing':{'page':'529','aliases':jinfu},
 'jiaziHengTui':{'page':'530','rows':ht},
 'otherNotes':notes,
}
json.dump(doc,open(OUT+'B013-v6-misc.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(peng),len(jianchuGe),len(xiuXiwei),len(jianchuTable),len(xiuShi),len(zhisha),len(ht))
