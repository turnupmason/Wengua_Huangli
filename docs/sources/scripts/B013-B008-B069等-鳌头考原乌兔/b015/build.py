import json,sys
sp=lambda s:[] if s in('—','') else s.split('、')
months=[];cur=None;e=None
for ln in open('yueri.dsl',encoding='utf8'):
    ln=ln.rstrip('\n')
    if not ln: continue
    t=ln.split('|')
    if t[0]=='M':
        cur={'month':int(t[1]),'yuejian':t[2],'jieqi':t[3],'sansha':t[4],'silijue':t[5],'para':t[6],'days':[]};months.append(cur)
    elif t[0]=='E':
        assert int(t[1])==cur['month']
        e={'jianchu':t[2],'zhi':t[3],'shensha':sp(t[4]),'verdict':t[5],'yi':sp(t[6]),'ji':sp(t[7]),'ying':t[8] if t[8]!='—' else '', 'ganzhi':{}}
        if len(t)>9 and t[9]: e['note']=t[9]
        cur['days'].append(e)
    elif t[0]=='G':
        e['ganzhi'][t[1]]={'level':t[2],'why':t[3]}
JC='建除满平定执破危成收开闭';ZH='子丑寅卯辰巳午未申酉戌亥'
assert len(months)==12
for m in months:
    assert [d['jianchu'] for d in m['days']]==list(JC),m['month']
    s=ZH.index(m['yuejian'])
    assert [d['zhi'] for d in m['days']]==[ZH[(s+i)%12] for i in range(12)],m['month']
    for d in m['days']:
        for g in d['ganzhi']:
            assert g.startswith('余') or g[1]==d['zhi'],(m['month'],d['zhi'],g)
tables=json.load(open('tables.json',encoding='utf8'))
out={'source':'B015《董公选择日要览》（创始人交付 docx，嘉庆二十二年蒋奇峰序本的电子转录）',
 'audit':'AI 录入整理；创始人 2026-12-06 授权默认审定',
 'by':'Claude（AI），2026-12-06',
 'readme':'months：十二月（节气月）× 建除十二日逐日判词。每日：shensha=日下所标神煞与吉星；verdict=该日总断（「分干支」表示只按干支分判）；yi/ji=原书点名的宜忌用事；ying=应验断语概括；ganzhi=按干支细判（level 等级用原书词：上吉、大吉、吉、次吉、小用、平、不利、凶、大凶、不可用等；「余X」指其余同支日）。para=docx 段号。原文断语为概括，非照抄。tables：书末神煞歌诀逐格表，照原书字（含原书误字，误处见 note）。',
 'months':months,'tables':tables}
json.dump(out,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('ok',sum(len(m['days']) for m in months),sum(len(d['ganzhi']) for m in months for d in m['days']))
