p=r"C:\Users\wtmas\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\side-session-notes\local_7ec3f18c-fe18-42b1-922c-90de8b7b7005\bulu-zashu\B013\part9.md"
s=open(p,encoding="utf-8").read()
cov=open("cov.md",encoding="utf-8").read()
s=s.replace("## 〇、逐页笔记（工作底稿，按书页）",cov+"\n## 〇、逐页笔记（工作底稿，按书页）",1)
open(p,"w",encoding="utf-8").write(s)
