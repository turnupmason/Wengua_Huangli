# B008 全书疑误扫描：找出转录本里「巳／己／已」混用、不成干支的字对、三合写错等，供 books/B008/yiwu.md 逐条核定。
# 用法：python -X utf8 -P -E scan_yiwu.py <segs.txt>
# 只列候选，不下结论；结论逐条写在 yiwu.md（看上下文、推法、刻本第 3 册、他书）。
import re, sys

G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
segs = {}
for line in open(sys.argv[1], encoding='utf8'):
    m = re.match(r'\[(\d+)\] (.*)', line.rstrip('\n'))
    if m:
        segs[int(m.group(1))] = m.group(2)
hits = []
for n, t in segs.items():
    for m in re.finditer(r'己酉丑|己午未|申子辰己|寅刑己|己刑申|己中|己土长生|戊巳|巳为六|己亥二日|己为阳极|丑未即巳|戊巳日|建己|自已|以己用|禄在己|己亥属四', t):
        hits.append((n, 'A', m.group(0), t[max(0, m.start() - 12):m.end() + 12]))
    # 干后接「己」（己不是地支）：如 癸己、丁己
    for m in re.finditer(r'(?<=[甲乙丙丁戊庚辛壬癸])己(?![子丑寅卯辰巳午未申酉戌亥])', t):
        hits.append((n, 'B', t[m.start() - 1:m.end()], t[max(0, m.start() - 12):m.end() + 12]))
    # 「巳」后接地支、前面又是干表语境：如 巳丑、巳卯、巳巳（应为己丑、己卯、己巳）
    for m in re.finditer(r'(?<![子丑寅卯辰午未申酉戌亥月年日在])巳(?=[丑卯巳未酉亥])', t):
        ctx = t[max(0, m.start() - 6):m.end() + 6]
        if re.search(r'[甲乙丙丁戊庚辛壬癸][子丑寅卯辰巳午未申酉戌亥].{0,2}巳[丑卯巳未酉亥]|巳[丑卯巳未酉亥][甲乙丙丁戊庚辛壬癸]', ctx):
            hits.append((n, 'C', t[m.start():m.end() + 1], ctx))
    # 阴阳不配的干支（如 甲丑）：只在前后都是干支的列举里报
    for m in re.finditer(r'([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])', t):
        g, z = G.index(m.group(1)), Z.index(m.group(2))
        if g % 2 != z % 2:
            ctx = t[max(0, m.start() - 4):m.end() + 4]
            if re.fullmatch(r'[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥、]{8,}', ctx):
                hits.append((n, 'D', m.group(0), ctx))
for h in hits:
    print(*h, sep='\t')
print('候选', len(hits))
