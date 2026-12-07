import json,sys
sys.path.insert(0,'.')
import minghuo as M
T=str.maketrans({'兌':'兑','離':'离','綠':'绿','黃':'黄','後':'后','驚':'惊','蟄':'蛰','穀':'谷','滿':'满','種':'种','處':'处','印':'印','與':'与','為':'为','歲':'岁','祿':'禄','馬':'马','貴':'贵'})
s=lambda x:x.translate(T)
D='data/'
recs=[json.loads(l) for l in open('notes/Y-tables.jsonl',encoding='utf-8')]
# 1 大利山方向
with open(D+'B012-dali-shanxiang.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('年\t山头(作山看山)\t方位(修方看方)\t朝向(作向看向)\tPDF页\n')
    for r in recs:
        if r['table']=='daliyuan_60nian':
            f.write('\t'.join([s(r['year']),s(r['shan']),s(r['fang']),s(r['xiang']),str(r['pdf'])])+'\n')
# 2 三奇到山
with open(D+'B012-sanqi-daoshan.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('同局年份\t节\t乙奇\t丙奇\t丁奇\tPDF页\n')
    for r in recs:
        if r['table']=='sanqi_daoshan':
            f.write('\t'.join([s(r['years']),r['jie'],s(r['yi']),s(r['bing']),s(r['ding']),str(r['pdf'])])+'\n')
# 九宫 flight helpers
SEQ='中乾兑艮离坎坤震巽'
NAME={1:'一白',2:'二黑',3:'三碧',4:'四绿',5:'五黄',6:'六白',7:'七赤',8:'八白',9:'九紫'}
pal=lambda c,st:SEQ[(st-c)%9]
# 3 年家九宫
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥';jz=[G[i%10]+Z[i%12] for i in range(60)]
with open(D+'B012-nianbai-jiugong.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('入中星\t上元年份\t中元年份\t下元年份\t'+'\t'.join(NAME[k]+'所到宫' for k in range(1,10))+'\t来源\n')
    for c in [1,9,8,7,6,5,4,3,2]:
        yrs=[]
        for st in (1,4,7):
            yrs.append('、'.join(jz[i] for i in range(60) if (st-1-i)%9+1==c))
        src='p43 逐字核对' if c in (1,9) else ('p44 逐字核对' if c in (8,5,2) else 'p44 按通法推算（与原图字形一致，未逐字比对）')
        f.write('\t'.join([NAME[c]]+yrs+[pal(c,k) for k in range(1,10)]+[src])+'\n')
# 4 月家
with open(D+'B012-yuebai.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('行\t寅申巳亥年之月\t子午卯酉年之月\t辰戌丑未年之月\t入中星\t'+'\t'.join(NAME[k] for k in range(1,10))+'\n')
    yin=['四','五','六','七','八','九','十(=正)','十一(=二)','十二(=三)']
    zi=['十(=正)','十一(=二)','十二(=三)','四','五','六','七','八','九']
    chen=['七','八','九','十(=正)','十一(=二)','十二(=三)','四','五','六']
    for r in range(9):
        c=(8-r-1)%9+1
        f.write('\t'.join([str(r+1),yin[r],zi[r],chen[r],NAME[c]]+[pal(c,k) for k in range(1,10)])+'\n')
# 5 时家
pairs=[(1,9),(2,8),(3,7),(4,6),(5,5),(6,4),(7,3),(8,2),(9,1)]
hy=['午','未','申','子、酉','丑、戌','寅、亥','卯','辰','巳']
hz=['子、酉','丑、戌','寅、亥','卯','辰','巳','午','未','申']
hc=['卯','辰','巳','午','未','申','子、酉','丑、戌','寅、亥']
with open(D+'B012-shibai.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('行\t寅申巳亥日之时\t子午卯酉日之时\t辰戌丑未日之时\t冬至后入中\t夏至后入中\t'+'\t'.join(f'{NAME[a]}(冬至后)/{NAME[b]}(夏至后)' for a,b in pairs)+'\n')
    for r in range(9):
        c=r+1
        f.write('\t'.join([str(r+1),hy[r],hz[r],hc[r],NAME[c],NAME[10-c]]+[pal(c,a) for a,b in pairs])+'\n')
# 6 日家
segs=[('冬至、小寒、大寒、立春',1,'顺'),('雨水、惊蛰、春分、清明',7,'顺'),('谷雨、立夏、小满、芒种',4,'顺'),('夏至、小暑、大暑、立秋',9,'逆'),('处暑、白露、秋分、寒露',3,'逆'),('霜降、立冬、小雪、大雪',6,'逆')]
with open(D+'B012-ribai.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('节气段\t甲子日入中星\t逐日\t原表九栏星序(栏1-9)\n')
    for name,st,d in segs:
        seq=[(st+k-1)%9+1 if d=='顺' else (st-k-1)%9+1 for k in range(9)]
        f.write('\t'.join([name,NAME[st],d+'行','、'.join(NAME[x] for x in seq)])+'\n')
# 7 山家白星
rows=[('子',1),('丑寅',8),('卯',3),('辰巳',4),('午',9),('未申',2),('酉',7),('戌亥',6)]
with open(D+'B012-shanjia-baixing.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('山(年月日时支)\t入中数\t'+'\t'.join(NAME[k] for k in range(1,10))+'\n')
    for z,c in rows:
        f.write('\t'.join([z,str(c)]+[pal(c,k) for k in range(1,10)])+'\n')
# 8 八门
bm=[('甲子、乙丑、丙寅、戊子、庚寅、癸丑、壬子、甲寅','坎艮震巽兑坤离乾'),
('丁卯、戊辰、己巳、辛卯、壬辰、癸巳、乙卯、丙辰、丁巳','坤兑乾坎巽震艮离'),
('庚午、辛未、壬申、甲午、乙未、庚申、乙未(重出)、丙申、癸卯、戊午','震巽离坤坎乾兑艮'),
('癸酉、甲戌、乙亥、丁酉、戊午、己亥、辛酉、壬戌、癸亥','巽离坤兑艮坎乾震'),
('丙子、丁丑、戊寅、己丑、庚子、辛丑、壬寅','乾坎艮震坤离巽兑'),
('己卯、庚辰、辛巳、甲辰、乙巳','兑乾坎艮离巽震坤'),
('壬午、癸未、甲申、丙午、丁未、戊申','艮震巽离乾兑坤坎'),
('乙酉、丙戌、丁亥、己酉、庚戌、辛亥','离坤兑乾震艮坎巽')]
with open(D+'B012-bamen.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('日(照录)\t休门(吉)\t生门(吉)\t伤门(凶)\t杜门(凶)\t惊门(凶)\t死门(凶)\t景门(吉)\t开门(吉)\tPDF页\n')
    for i,(d,p) in enumerate(bm):
        f.write('\t'.join([d]+list(p)+['46' if i<3 else '47'])+'\n')
# 9 命活禄马贵人 (computed)
K=['贵人甲','贵人乙','马右','马左','禄']
with open(D+'B012-minghuo-lumaguiren.tsv','w',encoding='utf-8',newline='\n') as f:
    f.write('作事之年\t命干\t贵人1\t贵人2\t马(右栏)\t马(左栏)\t禄\t来源\n')
    ver={'甲子','丁卯','辛未','壬午','丁酉','壬戌','癸亥','辛巳'}
    for y in jz:
        for g in G:
            v=[s(x) for x in M.row(y,g)]
            src='推算；本年逐格核对原图相符' if y in ver and y!='辛巳' else ('推算；仅甲行核对' if y=='辛巳' else '推算（规则见正文），未逐格核对')
            if y=='癸亥' and g=='己': src='推算；原印贵人2为「坎」，按规则当作「中」'
            f.write('\t'.join([y,g]+v+[src])+'\n')
print('done')
