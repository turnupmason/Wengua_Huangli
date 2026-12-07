import json,re,sys
D=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8"
OUT=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data\B013-v9-60nian-24shan.json"
SHAN="壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"
years={}; cur=None
for ln in open(D+r"\v9raw.txt",encoding="utf-8"):
    ln=ln.rstrip("\n")
    if not ln.strip(): continue
    if ln.startswith("# "):
        y,pg=ln[2:].split()[:2]; cur=years.setdefault(y,{"start_page":int(pg),"top":[],"shan":{}}); continue
    tag,body=ln[1:].split(" ",1)
    notes=re.findall(r"\{([^}]*)\}",body); body=re.sub(r"\s*\{[^}]*\}","",body).strip()
    if tag=="上":
        cur["top"].append(body+("（注："+"；".join(notes)+"）" if notes else "")); continue
    assert tag in SHAN,(tag,ln)
    e={"ji":[],"xiong":[],"grade":[],"text":body}
    seen_x=False
    for seg in re.findall(r"(◎|●\?|●|○)([^◎●○]*)",body):
        m,c=seg; items=[x for x in c.strip().split(".") if x]
        if m=="○" or (m=="◎" and (seen_x or e["ji"]) and any("利" in x for x in items)): e["grade"]+=items
        elif m=="◎": e["ji"]+=items
        else:
            seen_x=True; e["xiong"]+=items
            if m=="●?": notes.append("此組凶神原書無●號（小字），按位置歸凶")
    if notes: e["note"]="；".join(notes)
    assert tag not in cur["shan"],(tag,ln)
    cur["shan"][tag]=e
LOW={'甲子': 733, '乙丑': 735, '丙寅': 737, '丁卯': 739, '戊辰': 741, '己巳': 743, '庚午': 745, '辛未': 747, '壬申': 748, '癸酉': 750, '甲戌': 752, '乙亥': 753, '丙子': 755, '丁丑': 757, '戊寅': 759, '己卯': 761, '庚辰': 763, '辛巳': 764, '壬午': 766, '癸未': 768, '甲申': 770, '乙酉': 772, '丙戌': 774, '丁亥': 776, '戊子': 778, '己丑': 780, '庚寅': 782, '辛卯': 783, '壬辰': 785, '癸巳': 787, '甲午': 789, '乙未': 791, '丙申': 793, '丁酉': 795, '戊戌': 797, '己亥': 799, '庚子': 801, '辛丑': 804, '壬寅': 806, '癸卯': 808, '甲辰': 810, '乙巳': 812, '丙午': 814, '丁未': 816, '戊申': 818, '己酉': 820, '庚戌': 822, '辛亥': 825, '壬子': 827, '癸丑': 829, '甲寅': 831, '乙卯': 833, '丙辰': 836, '丁巳': 838, '戊午': 840, '己未': 842, '庚申': 844, '辛酉': 846, '壬戌': 848, '癸亥': 850}
ys=list(years)
for i,y in enumerate(ys):
    a=years[y]["start_page"]
    b2=LOW[ys[i+1]] if i+1<len(ys) else 852
    nt=years[ys[i+1]]["start_page"] if i+1<len(ys) else 832
    years[y]["pages"]={"top":f"{a}–{nt}","shan":f"{LOW[y]}–{b2}"}
    miss=[s for s in SHAN if s not in years[y]["shan"]]
    if miss: print("MISSING",y,miss); years[y]["missing"]=miss; years[y]["missing_note"]="原書下欄此年無「"+"".join(miss)+"」山條（艮條後直接甲條，書頁 763），照缺"
    years[y]["shan"]={s:years[y]["shan"][s] for s in SHAN if s in years[y]["shan"]}
appx=[l.rstrip() for l in open(D+"/appendix.txt",encoding="utf-8") if l.strip()]
for y in ys: years[y].pop("start_page",None)
doc={
 "source":"B013《鳌头通书大全》（熊宗立著，熊秉懋增补，钟义明校正点注，武陵出版社）卷九「六十年太岁二十四山诸家吉星凶神立成」",
 "pages":"书页 733–857（PDF 0 起算 366–428）",
 "note":"AI 录入整理；创始人 2026-12-06 授权默认审定。逐页看图照印刷字形录入（繁体）。每年分上栏（年家总论：太岁、通天窍坐煞向煞、大利方、罗天大退、九良星、造主、五音、年剋山、阴府、尊帝玉印玉清、三元白星、八节三奇）与下栏（二十四山逐山：◎吉星、●凶神）。shan.<山>.ji=◎后吉星，xiong=●后凶神，grade=原书「○利方／○小利／◎大利方」等等级标记，text=照录原行（以「.」分隔条目，保留原书次序）。原书小字双行夹注按先右后左并入。太岁姓名为钟义明增列。钟氏按语只记大意不抄。note 与 {} 内为录入者注。",
 "structure":{"shan_order":SHAN,"top":"上欄逐行照錄","raw":"text 保留原書條目次序"},
 "qa":[
  "三元白星：按洛书飞宫顺序程序核对 60 年×3 元的一白/八白/六白/九紫互相位置与逐年递退，除以下 3 处外全部自洽：己酉中元八白□（据推算应为离）、己酉下元一白作离（据推算应为艮）、庚戌上元六白作坎（据推算应为坤）——均照印录入未改。",
  "尊帝玉印玉清：程序核对尊/帝、印/清两两对冲，除己巳（上下元帝星、玉清同作艮；中元帝星作艮）与戊戌（上下元玉清作离、中元玉印作乾，疑二字互倒）外全部自洽，照印录入未改。",
  "庚辰年下栏缺寅山条（书页 763，艮条后直接接甲条），照缺。",
  "八节三奇：甲、己年乙奇丙奇同位为通例；癸丑年（书页 815）丁奇两组同作巽离坎艮，立秋组乙丙奇亦与推移规律不合，疑有误植，照印。"],
 "years":years,
 "appendix":{"note":"六十年表後所附：凶神總目（上欄，書頁 832–833）、諸家吉星目錄（下欄，書頁 852–853）、鍾按大意","lines":appx}}
json.dump(doc,open(OUT,"w",encoding="utf-8"),ensure_ascii=False,indent=1)
print("years",len(years),[ (y,len(v["shan"])) for y,v in years.items()])
