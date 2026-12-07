import json
D=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8"
J=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data\B013-v9-60nian-24shan.json"
d=json.load(open(J,encoding='utf-8'))
yidx=[]
for y,v in d["years"].items():
    taisui=next((t[2:] for t in v["top"] if t.startswith("太歲")),"")
    yidx.append(f"| {y} | {v['pages']['top']} | {v['pages']['shan']} | {taisui} | `years.{y}.top` / `years.{y}.shan.<山>` |")
rd=lambda f:open(D+"\\"+f,encoding='utf-8').read()
tpl=open(D+"\\doc_tpl.md",encoding='utf-8').read()
doc=(tpl.replace("{{COV}}",rd('cov.md').rstrip("\n"))
        .replace("{{PATX}}",rd('pat_x.md').rstrip("\n"))
        .replace("{{PATJ}}",rd('pat_j.md').rstrip("\n"))
        .replace("{{YIDX}}","\n".join(yidx))
        .replace("{{UNC}}",rd('unc.md').rstrip("\n")))
P=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\knowledge\zeri\B013\part8-六十年二十四山立成.md"
open(P,"w",encoding="utf-8").write(doc+"\n")
print(len(doc.splitlines()))
