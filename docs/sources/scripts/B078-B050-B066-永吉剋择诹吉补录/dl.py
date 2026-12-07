import json
d=json.load(open(r'D:\Wengua_Huangli\.claude\worktrees\book-bulu-tongshu-c7caff\docs\sources\data\B078-j11-12a.json',encoding='utf-8'))
o=open('doubts.txt','w',encoding='utf-8'); n=0
for t in d['tables']:
    for x in t['doubt']:
        n+=1; o.write(f"- 书页 {t['book']}（`{t['id']}`）：{x}\n")
o.close(); print(n)
