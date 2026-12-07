import json
tabs=[json.loads(l) for l in open("A4.jsonl",encoding="utf8")]
W="「五X」（五子、五卯、五寅日等）：原印清楚作「五」，不是天干。两种读法：(a) 该支全部五日（五个X日）；(b) 戊／己（阳支前戊、阴支前己）。书页 352「五辰日吉」与同表「卯日吉」句式平行、十二月「无吉，外五申日」，支持 (a)；但书页 325 十一月「五辰」后又列甲辰、壬辰，书页 326 三月「五子」与丙子并列，书页 350 正月「丁卯……外五卯」重出，又似 (b)。照录，未擅改"
for t in tabs:
    if t["id"]=="j09-yinyang-jiang-tu":
        for r in t["rows"]: r[1]=" ".join(r[1])
    if t["id"]=="j09-zuolan-jiri":
        t["doubt"]=["九月「庚午 甲午 外 辛卯 癸卯」：「外」字为「另外」之意（书页 350、352、363 多处有「外五卯」「外乙亥」等用法），并非脱字；其后辛卯、癸卯为附加吉日"]
    s=json.dumps(t,ensure_ascii=False)
    if "五" in s and any(("五"+z) in s for z in "子丑寅卯辰巳午未申酉戌亥"):
        t.setdefault("doubt",[])
        t["doubt"]=[d for d in t["doubt"] if not d.startswith("「五X」")]+[W]
out={"source":"B078《崇正辟谬永吉通书》卷九全、卷十前段（书页 325–380；逐页看图照录；AI 录入，未经人工审定）",
 "note":"AI 整理，未经人工审定。逐月表格每格照原印录入，原书错字照录并在 doubt 注明；「逐日展开」类表（周堂、门光星）系整理者按原书起例展开，已在 notes 标明。",
 "coverage":[
  {"juan":"九","book":"325–352","pdf":"163L–177R","status":"每页已录：表格逐格录入完；文字概括完（书页 334 疑为错页，已照录并注）"},
  {"juan":"十","book":"353–380","pdf":"177L–191R","status":"每页已录：表格逐格录入完；文字概括完；入宅归火只录到书页 380（凶日前八项），书页 381 起属下一段"}],
 "tables":tabs}
p=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-tongshu-c7caff\docs\sources\data\B078-j09-10a.json"
json.dump(out,open(p,"w",encoding="utf8"),ensure_ascii=False,indent=1)
print(len(tabs))
