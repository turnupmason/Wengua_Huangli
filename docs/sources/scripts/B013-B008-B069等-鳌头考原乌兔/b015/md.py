import json
d=json.load(open('D:/Wengua_Huangli/.claude/worktrees/book-bulu-zashu-571670/docs/sources/data/B015-dong-yueri.json',encoding='utf8'))
CN=['','正','二','三','四','五','六','七','八','九','十','十一','十二']
o=[]
for m in d['months']:
    o.append(f"\n### {CN[m['month']]}月（{m['yuejian']}月；{m['jieqi']}）\n")
    o.append(f"月头：三煞在{m['sansha']}方，忌修造动土；{m['silijue'] if m['silijue']!='—' else '（未注四离四绝）'}。docx 段 {m['para']}。\n")
    o.append('| 日 | 日下所标 | 总断 | 宜 | 忌 | 干支细判 | 应验／备注 |\n|---|---|---|---|---|---|---|')
    for e in m['days']:
        gz='；'.join(f"**{g}** {v['level']}"+(f"（{v['why']}）" if v['why'] else '') for g,v in e['ganzhi'].items()) or '—'
        tail='；'.join(x for x in [e['ying'],e.get('note','')] if x) or '—'
        o.append(f"| {e['jianchu']}{e['zhi']} | {'、'.join(e['shensha']) or '—'} | {e['verdict']} | {'、'.join(e['yi']) or '—'} | {'、'.join(e['ji']) or '—'} | {gz} | {tail} |")
open('months.md','w',encoding='utf8').write('\n'.join(o))
print(len(o))
