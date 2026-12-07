import re, sys
S, R = sys.argv[1], sys.argv[2]
files = [
 ('v03-gefu.md','03-歌赋.md','卷三 歌赋','1165–1501'),
 ('v04.md','04-括囊赋与军帐赋.md','卷四 括囊赋、云霄赋、三才赋、兵吉百炼金、六壬军帐赋、金凤歌','1502–1788'),
 ('v05-bingzhan.md','05-兵占.md','卷五 兵占','1789–2231'),
 ('v06-fenye.md','06-宿度分野.md','卷六 宿度分野','2232–2653'),
 ('v07a-kejing.md','07-课经集一-元首至繁昌.md','课经集（卷七起）：元首至繁昌','2654–3649'),
 ('v07b-kejing.md','08-课经集二-繁昌至天祸.md','课经集（中）：繁昌至天祸','3650–4599'),
 ('v07c-kejing.md','09-课经集三-天祸至始终.md','课经集（后）：天祸至始终','4600–5565'),
 ('v11-bifa.md','11-毕法赋.md','卷十一、十二 毕法赋（一百法）','5566–6129'),
]
total_trim=0
for src,dst,title,rng in files:
    t=open(f'{S}/notes/{src}',encoding='utf-8').read()
    def trim(m):
        global total_trim
        s=m.group(1)
        if len(s)<=15: return m.group(0)
        total_trim+=1
        return '「'+s[:13]+'……」'
    t=re.sub(r'「([^」\n]*)」',trim,t)
    t=t.replace('notes/v06-fenye.json','docs/sources/data/B045-fenye.json').replace('`mk_v06_fenye.py`','整理脚本')
    lines=t.split('\n')
    head=[f'# B045《六壬大全》{title}（段 {rng}）','',
      f'> 来源：创始人交付「六壬大全.docx」（四库本简体转录，sha256 `35e5ae72…d0f1`），台账 B045。段号＝docx 段落序号（0 起）。',
      '> 2026-12-06 Claude 分段逐段精读整理（子会话初稿、主会话抽查汇总）；**AI 整理，未经人工审定**。原文只引短句，其余为整理者概括。',
      '> 总纲与跨卷汇总见 [../B045-六壬大全.md](../B045-六壬大全.md)。','']
    body=lines[1:] if lines[0].startswith('# ') else lines
    open(f'{R}/docs/knowledge/liuren/B045/{dst}','w',encoding='utf-8').write('\n'.join(head+body))
print('trimmed quotes',total_trim)
