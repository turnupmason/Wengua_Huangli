OUT=r"D:\Wengua_Huangli\.claude\worktrees\book-bulu-zashu-571670\docs\sources\data"
SRC="B013《鳌头通书大全》（熊宗立著，钟义明校，武陵出版社），创始人交付 PDF"
NOTE="AI 整理，未经人工审定。原书繁体字形照录；「存疑」「□」「(?)」处见 doubt / note。"
def w(name,pages,note,**kw):
    d={"source":SRC,"pages":pages,"note":NOTE+" "+note}; d.update(kw)
    p=os.path.join(OUT,name); json.dump(d,open(p,"w",encoding="utf-8"),ensure_ascii=False,indent=1); print(name)
