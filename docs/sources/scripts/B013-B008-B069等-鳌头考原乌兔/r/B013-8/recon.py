import json,re
D=r"C:\Users\wtmas\AppData\Local\Temp\claude\ba59a6a6212301d9\ab01102c-f3a8-41f7-a1ae-89ef7e4b2260\scratchpad\r\B013-8"
d=json.load(open(r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data\B013-v9-60nian-24shan.json",encoding='utf-8'))
out=[]
AUTO="此組凶神原書無●號（小字），按位置歸凶"
for y,v in d["years"].items():
    pg=re.search(r"(\d+)",v["pages"]).group(1)
    out.append(f"# {y} {pg}")
    for t in v["top"]:
        m=re.match(r"(.*)（注：(.*)）$",t)
        out.append(f"@上 {m.group(1)} {{{m.group(2)}}}" if m else f"@上 {t}")
    for s,e in v["shan"].items():
        notes=[n for n in e.get("note","").split("；") if n and n!=AUTO]
        out.append(f"@{s} {e['text']}"+(" {"+"；".join(notes)+"}" if notes else ""))
open(D+r"\v9raw.txt","w",encoding="utf-8").write("\n".join(out)+"\n")
print(len(out))
