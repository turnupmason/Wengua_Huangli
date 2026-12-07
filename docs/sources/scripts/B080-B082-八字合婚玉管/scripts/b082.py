import re, json, sys
t = open(sys.argv[1], encoding='utf-8').read()
lines = t.splitlines()
i = next(k for k,l in enumerate(lines) if l.startswith('| # | 纹名 |'))
zw = []
for l in lines[i+2:]:
    if not l.startswith('|'):
        if l.startswith('### ') or l.startswith('#### ') or l.strip()=='' or l.startswith('- '):
            continue
    m = re.match(r'^\| (\d+) \| (.*)\|\s*$', l)
    if m and m.group(2).count('|') == 4:
        n = int(m.group(1))
        if n == len(zw) + 1:
            c = [x.strip() for x in m.group(2).split('|')]
            zw.append({"no": n, "name": c[0], "ye": c[1], "duan": c[2], "shi": c[3], "tu": c[4]})
    if len(zw) == 72: break
assert len(zw) == 72, len(zw)
j = next(k for k,l in enumerate(lines) if l.startswith('| 五行 | 贵 | 富 | 寿 |'))
H = ['贵','富','寿','贱','贫','夭','刑']
qj = {}
for l in lines[j+2:j+7]:
    c = [x.strip() for x in l.strip('|').split('|')]
    qj[c[0]] = dict(zip(H, c[1:]))
assert list(qj) == list('金木水火土')
json.dump({"source": "B082《玉管照神局》（四库全书本，旧题南唐宋齐丘撰）卷中「掌法贵贱七十二格」（叶16–33，PDF p023–p031）、卷下「七局形色」（叶2，p034）。AI 录入整理；创始人 2026-12-06 授权默认审定。公版；断语、诗意为整理稿，存疑字见知识库。",
           "qiju_xingse": {"desc": "五行形 × 七局（贵富寿贱贫夭刑）；每格前为部位特征，后为声／色／气／神／骨／肉之状。", "table": qj},
           "zhangwen_72": zw}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', zw[0]['name'], zw[-1]['name'])
