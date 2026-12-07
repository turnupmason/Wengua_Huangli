import re
p=r"C:\Users\wtmas\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_7ec3f18c-fe18-42b1-922c-90de8b7b7005\bulu-zashu\B013\part9.md"
s=open(p,encoding="utf-8").read()
s=s.split("## 〇、逐页笔记",1)[1]
doubt={863,866,867,872,876,878,880,881,882,895,896,897,898,899,900,901,904,924,925,929,932,944,947,948,949,950,951,953,955,959,962,964,967,968,971,972,978}
out=[]
for line in s.splitlines():
    m=re.match(r"^\| ([0-9–]+(?:（[^）]*）)?) \| ([^|]+) \| ([^|]+) \|",line)
    if not m: continue
    pg,pdf,title=m.group(1).strip(),m.group(2).strip(),m.group(3).strip()
    if "补" in pg or "续" in pg: continue
    n=int(re.match(r"\d+",pg).group())
    if n>=980: st="已看，现代附页不录"
    elif n==854: st="已录（空白）"
    elif n in (888,889,890,891,892,893): st="已录（钟氏制表，只录表式与样例）"
    elif n in doubt: st="已录；字小／存疑"
    else: st="已录"
    title=re.sub(r"\*\*","",title)
    out.append(f"| {pg} | {pdf} | {title} | {st} |")
open("covrows.md","w",encoding="utf-8").write("\n".join(out))
print(len(out))
