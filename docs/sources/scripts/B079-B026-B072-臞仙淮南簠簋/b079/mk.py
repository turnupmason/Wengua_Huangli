import json
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
GZ=[G[i%10]+Z[i%12] for i in range(60)]
rows={}
for l in open('cells.txt',encoding='utf8'):
    p=l.split(); rows[p[0]]=[c.rstrip('?') for c in p[1:]]
out={"_meta":{
 "source":"《臞仙肘后神枢》下卷「夺造化」神机鬼藏章「逐月吉凶日」，明成化壬辰（1472）余庆书堂刊本影像；交付文件 臞仙肘後神樞3.pdf 第 2–4 页（每页两叶）",
 "ledger":"B079","transcribed":"2026-12-06 Claude 逐格看图录入（3× 渲染、存疑格 4–6× 放大）",
 "status":"AI 整理，未经人工审定",
 "months":"正月至十二月，按月建（寅月为正月）；书中未说明节月或朔月",
 "levels":"天和 地和 人和＝上吉；天宁 地宁 人宁＝中吉；建 破 天罡 河魁 受死 四废 墓＝凶（书序：若直建破魁罡等，虽有三星，固当回避）",
 "pages":{"3.pdf p2":"甲子—壬午（19 列）","3.pdf p3":"癸未—乙巳（23 列）","3.pdf p4":"丙午—癸亥（18 列）"},
 "check":"docs/sources/data/B079-zhuyue-check.py"},
 "_doubtful":[
  {"day":"癸巳","month":12,"read":"天宁","note":"版面残损，只见「天」字，下字残笔似「寧」；按月×支规律应为宁"},
  {"day":"壬子","month":6,"read":"人和","note":"4× 放大确认刻作「人和」；按正四废（夏壬子癸亥）应为四废，癸亥六月即作四废——疑刻本漏标"},
  {"day":"丁亥","month":12,"read":"地和","note":"5× 放大确认刻作「地和」；十二月亥日其余四日皆为「宁」，此格与规律不合"}],
 "days":{gz:rows[gz] for gz in GZ}}
json.dump(out,open('B079-zhuyue.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
