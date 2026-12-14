# B051 篇目表：从 docx 逐段 TSV 找卷题、篇题、音释段，得出 24 卷 81 篇各自的段号范围。
# 用法：python -X utf8 -P -E build_pianmu.py <paras.tsv> <输出 B051-pianmu.json>
import json, re, sys
P = {}
for l in open(sys.argv[1], encoding='utf8').read().split('\n'):
    if l: n, t = l.split('\t', 1); P[int(n)] = t
CN = '一二三四五六七八九十'
def cn2i(s):
    if s == '十': return 10
    if s.startswith('十'): return 10 + CN.index(s[1]) + 1
    if '十' in s:
        a, b = s.split('十'); return (CN.index(a) + 1) * 10 + (CN.index(b) + 1 if b else 0)
    return CN.index(s) + 1
juan = None; pians = []; yinshi = []
for n in sorted(P):
    t = P[n]
    m = re.fullmatch(r'卷第(.+)', t)
    if m: juan = cn2i(m.group(1)); continue
    m = re.fullmatch(r'(.+?)篇第(.+)', t)
    if m and len(t) <= 12:
        pians.append({'篇序': cn2i(m.group(2)), '篇名': m.group(1), '卷': juan, '篇题段': n}); continue
    # 音释段：「篇名：字（反切／音）…」（卷末，段首为篇名加冒号，含反切、直音或声调注）
    if juan and re.match(r'^[^：，。]{1,8}：', t) and re.search(r'（[^）]*(切|音|反|讀|聲)', t):
        yinshi.append({'段': n, '卷': juan, '文': t})
# 段范围：篇题段 → 下一篇题/卷题/音释前一段
starts = sorted([p['篇题段'] for p in pians])
stops = set(y['段'] for y in yinshi) | {n for n in P if re.fullmatch(r'卷第.+', P[n])} | {551}
for p in pians:
    e = p['篇题段'] + 1
    while e + 1 <= 553 and e + 1 not in stops and e + 1 not in starts: e += 1
    p['正文段'] = [p['篇题段'] + 1, e]
assert [p['篇序'] for p in pians] == list(range(1, 82)), [p['篇序'] for p in pians]
rows = [dict(p, 原文=P[p['篇题段']], 段=p['篇题段']) for p in pians]
d = {'_source': 'B051《黄帝内经素问》创始人交付本 黄帝内经·素问.docx（段号 1 起）', '_review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
     '_note': '只作历史文献整理，不作医疗、用药建议。篇题段为 docx 篇题所在段；正文段为该篇经文段范围（至下一篇题、卷题或音释段之前）。',
     'title': 'B051《素问》二十四卷八十一篇篇目与段号', 'columns': ['卷', '篇序', '篇名', '篇题段', '正文段'], 'rows': rows,
     'yinshi': yinshi,
     'notes': [f'音释段 {len(yinshi)} 段：' + '、'.join(str(y['段']) for y in yinshi),
               '段 1–9 为卷首（书名、林亿等进表、王冰序、校正官衔）；段 551–553 为后序（顾从德识）。']}
json.dump(d, open(sys.argv[2], 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(len(pians), 'pian', len(yinshi), 'yinshi')
for p in pians: print(p['卷'], p['篇序'], p['篇名'], p['篇题段'], p['正文段'])
