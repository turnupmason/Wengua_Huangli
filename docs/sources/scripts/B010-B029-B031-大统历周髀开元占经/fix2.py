import sys,re
sys.stdout.reconfigure(encoding="utf-8")
p='b031_head.md'
t=open(p,encoding='utf8').read()
t=t.replace('| 583–665 | 29 |','| 583–662 | 29 |')
old=t[t.index('| 宿／次／辰 | 国 | 卷 |'):t.index('完整的十二次')]
new='''「见于」按分段：甲＝卷一—十，乙＝卷十一—二十，丙＝卷二十一—三十（具体行见各卷整理）。

| 宿／次／辰 | 国 | 见于 |
|---|---|---|
| 角、亢 | 郑 | 丙 |
| 房、心 | 宋（小注：今为楚地）；心又作豫州 | 乙、丙 |
| 尾、箕 | 燕；箕又作燕赵 | 乙、丙 |
| 南斗 | 吴 | 甲（宋书日食例）、丙 |
| 牵牛、须女 | 越；又作扬州 | 乙、丙 |
| 虚 | 齐 | 丙 |
| 奎（娄） | 鲁 | 甲、乙 |
| 胃、昴、毕 | 赵；昴又主匈奴，毕主边兵 | 甲、乙、丙 |
| 参 | 赵（另注益州） | 乙 |
| 东井、舆鬼 | 秦 | 甲、乙、丙 |
| 柳、张 | 三河 | 乙 |
| 鹑火、鹑尾 | 周、楚 | 丙 |
| 豕韦／降娄 | 卫／鲁 | 甲 |
| 十二辰分国 | 子燕、丑赵、寅齐、卯鲁、辰楚、巳宋、午梁、未沛、申陈、酉郑、戌韩卫、亥秦魏 | 甲（卷十） |
| 十二月分国（陈卓） | 正月齐、二月鲁……十二月赵——与十二辰分国按月建一一对应 | 甲（卷十） |
| 十干分域（天官书） | 甲乙四海之外，丙丁淮海岱，戊己中州河济，庚辛华山以南，壬癸恒山以北 | 乙（卷十七） |
| 月蚀月份分国 | 正月燕、十二月吴 | 乙（卷十七） |
| 星之本国 | 岁星：吴、齐；荧惑：荆楚，又主吴越以南 | 丙（卷二十三、三十） |

'''
t=t.replace(old,new)
open(p,'w',encoding='utf8').write(t)

def body(f,drop_prefix):
    s=open(f,encoding='utf8').read().split('\n')
    s=[l for l in s if not l.startswith('# ')]
    s=[re.sub(r'`?scratchpad/out/kyzj_[0-9-]+\.txt`?','分段文件',l) for l in s]
    return '\n'.join(s)
b1=body('kyzj_sec_1-10.md',0)
b2=body('kyzj_sec_11-20.md',0).replace('（岁星本占在本段之后，卷次未核）','（岁星本占在卷二十三至二十九）').replace('这些应在本段之外的其他卷（具体卷次未在本文件核实）','岁星纪年见卷二十三；完整分野表、月行九道、五星留逆周期应在未交付各卷')
b3=body('kyzj_sec_21-30.md',0)
# demote "## " headings inside drafts to "#### " under section 五
def demote(b): return re.sub(r'^## ',r'#### ',b,flags=re.M)
out=t+'\n### 甲、卷一至卷十\n'+demote(b1)+'\n\n### 乙、卷十一至卷二十\n'+demote(b2)+'\n\n### 丙、卷二十一至卷三十\n'+demote(b3)+'\n'
out=out.replace('\n### 卷','\n#### 卷')
dst=r'D:/Wengua_Huangli/.claude/worktrees/book-lisuan-0c6dd3/docs/knowledge/tianwen/B031-开元占经.md'
open(dst,'w',encoding='utf8').write(out)
print(len(out))
