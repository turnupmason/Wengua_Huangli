# B052 结构切分：卷 → 篇 → 段（行号 1 起）。输入 extract.py 的 paras.tsv，输出 structure.json。
# 用法：python -X utf8 -P -E structure.py <paras.tsv> <structure.json>
import re, json, sys
CN = '一二三四五六七八九十'
def cn2i(s):
    if s == '十': return 10
    if s.startswith('十'): return 10 + CN.index(s[1]) + 1
    if '十' in s:
        a, b = s.split('十'); return (CN.index(a) + 1) * 10 + (CN.index(b) + 1 if b else 0)
    return CN.index(s) + 1

def load(p):
    T = {}
    for l in open(p, encoding='utf8'):
        n, _, t = l.rstrip('\n').split('\t', 2); T[int(n)] = t
    return T

# 卷题所在行（卷六下卷题交付本缺，以「喉病第七」行 3639 为起点）
JUAN = [('卷首', 1, '書題與孫思邈自序'), ('卷一', 3, None), ('卷二', 343, None), ('卷三', 954, None), ('卷四', 1655, None),
        ('卷五上', 2106, None), ('卷五下', 2481, None), ('卷六上', 3030, None), ('卷六下', 3639, '七竅病下（卷題交付本缺）'),
        ('卷七', 4038, None), ('卷八', 4326, None), ('卷九', 4786, None), ('卷十', 5162, None), ('卷十一', 5639, None),
        ('卷十二', 5907, None), ('卷十三', 6223, None), ('卷十四', 6715, None), ('卷十五', 7035, None), ('卷十六', 7668, None),
        ('卷十七', 8061, None), ('卷十八', 8595, None), ('卷十九', 9108, None), ('卷二十', 9573, None), ('卷二十一', 9917, None),
        ('卷二十二', 10341, None), ('卷二十三', 11016, None), ('卷二十四', 11467, None), ('卷二十五', 11954, None),
        ('卷二十六', 12603, None), ('卷二十七', 12778, None), ('卷二十八', 12877, None), ('卷二十九', 12932, None), ('卷三十', 13155, None)]
# 卷二十九篇题有子目（明堂三人图下又分「第一……」），篇题行号直接指定
J29 = [12934, 13001, 13010, 13017, 13025, 13084, 13089, 13091]
# 篇号接续上卷的：卷三从第十、卷四从第十八、卷五下从第六、卷六下从第七、卷十从第十起
START = {'卷三': 10, '卷四': 18, '卷五下': 6, '卷六下': 7, '卷十': 10}
PIAN_RE = re.compile(r'^(.{1,30}?)第([一二三四五六七八九十]+)(（[上下]）|論)?$')

def build(T):
    N = max(T)
    juans = []
    for k, (name, s, note) in enumerate(JUAN):
        e = (JUAN[k + 1][1] - 1) if k + 1 < len(JUAN) else N
        title = note or T[s].split('　', 1)[1]
        if name not in ('卷首', '卷六下'): assert T[s].startswith(name + '　'), (name, T[s])
        juans.append({'juan': name, 'title': title, 'start': s, 'end': e, 'pian': []})
    for j in juans:
        s, e = j['start'], j['end']
        if j['juan'] == '卷首':
            heads = [(1, '書題'), (2, '孫思邈自序（「夫清濁剖判」）')]
        elif j['juan'] == '卷二十九':
            heads = [(n, T[n]) for n in J29]
        else:
            heads, want = [], START.get(j['juan'], 1)
            scan = s
            if j['juan'] == '卷三十':  # 孔穴主对法第八为总题，其下「头面第一……小儿病第九」作篇
                heads, scan = [(13157, T[13157])], 13158
            for n in range(scan, e + 1):
                m = PIAN_RE.match(T[n])
                if m and cn2i(m.group(2)) == want:
                    heads.append((n, T[n])); want += 1
        # 卷题行至第一篇之前为「卷首题记」
        first = heads[0][0] if heads else e + 1
        if first > s and j['juan'] != '卷首':
            j['pian'].append({'title': '（卷題與類數）', 'start': s, 'end': first - 1})
        for k, (n, t) in enumerate(heads):
            pe = heads[k + 1][0] - 1 if k + 1 < len(heads) else e
            j['pian'].append({'title': t, 'start': n, 'end': pe})
    return juans

if __name__ == '__main__':
    T = load(sys.argv[1])
    J = build(T)
    # 自检：篇区间首尾相接、覆盖 1..N
    cur = 1
    for j in J:
        for p in j['pian']:
            assert p['start'] == cur, (j['juan'], p, cur); cur = p['end'] + 1
    assert cur == max(T) + 1
    json.dump(J, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for j in J:
        print(j['juan'], j['title'], j['start'], j['end'], len(j['pian']), '|', ' '.join(p['title'] for p in j['pian']))
