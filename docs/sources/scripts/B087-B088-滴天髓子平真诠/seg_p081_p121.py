"""B087《滴天髓》PDF p081–p121 命造自查（整理 03 段时用的辅助脚本，只读，不改任何文件）。

用途：文字层把每页命造的四柱、大运集中排在页末。本脚本把 p081 起每页抽到的干支串，按
「4 柱 + 自月柱起逐步相连（顺或逆）的大运」切成一造一行，并核对五虎遁（年干定月干）、
五鼠遁（日干定时干）与大运步数，供人工逐例配回正文（docs/knowledge/bazi/B087/03-p081-p121.md）。
用法（标准库即可）：
  python -X utf8 -I docs/sources/scripts/B087-B088-滴天髓子平真诠/seg_p081_p121.py <S/txt/B087-pdf.txt> > <输出.txt>
  - 参数：extract.py 抽出的文字层 B087-pdf.txt（每页以「=== p001 ===」分隔；含原书全文，不进 Git）。
  - 输出：打到标准输出，每行「p页 #序 四柱 / 大运 !标记」；标记有「年月不合」「日时不合」「不足四柱」「运N」（大运不是 6 步）。
    输出含原书干支，放草稿区，不进 Git。
注意：这是粗切分。大运里有排印讹字（乙／己等）时会断开，后面的干支被误当作下一造的四柱，
所以带「!」的行不全是原书问题；原书真有疑问的几造已人工核定，写在 03 段「疑点」。
整理：Claude，2026-12-07；AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import re,sys
sys.stdout.reconfigure(encoding='utf-8')
G='甲乙丙丁戊己庚辛壬癸';Z='子丑寅卯辰巳午未申酉戌亥'
JZ=[G[i%10]+Z[i%12] for i in range(60)]
t=open(sys.argv[1],encoding='utf-8').read()
pp=re.split(r'=== p(\d{3}) ===\n',t)
def ok_ym(y,m):  # 五虎遁
    s=[2,4,6,8,0][G.index(y[0])%5]  # 甲己丙寅
    k=(Z.index(m[1])-2)%12
    return G[(s+k)%10]==m[0]
def ok_dt(d,h):
    s=[0,2,4,6,8][G.index(d[0])%5]
    return G[(s+Z.index(h[1]))%10]==h[0]
n=0
for i in range(1,len(pp),2):
    p=int(pp[i])
    if p<81: continue
    gz=[s.strip() for s in pp[i+1].split('\n') if len(s.strip())==2 and s.strip()[0] in G and s.strip()[1] in Z]
    j=0
    while j<len(gz):
        four=gz[j:j+4]; j+=4
        dy=[]
        while j<len(gz):
            prev=dy[-1] if dy else four[1]
            if gz[j] not in JZ or prev not in JZ: break
            d=(JZ.index(gz[j])-JZ.index(prev))%60
            if d in (1,59) and (not dy or d==dstep): dstep=d; dy.append(gz[j]); j+=1
            else: break
        n+=1
        flags=[]
        if len(four)==4:
            if not ok_ym(four[0],four[1]): flags.append('年月不合')
            if not ok_dt(four[2],four[3]): flags.append('日时不合')
        else: flags.append('不足四柱')
        if len(dy)!=6: flags.append(f'运{len(dy)}')
        print(f'p{p:03d} #{n} {" ".join(four)} / {" ".join(dy)} {"!"+",".join(flags) if flags else ""}')
