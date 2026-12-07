# usage: python merge_md.py BOOK OUT_KNOWLEDGE OUT_CANDIDATES HEADER_FILE CAND_HEADER_FILE frag1.md frag2.md ...
# Each fragment: H1 title, body with ##/### sections, a "## 规则候选与对照" section (moved to candidates file).
# Knowledge doc = header + each fragment demoted one level (H1 -> ##, ## -> ###, ...), minus its candidates section.
import sys, re
book, out_k, out_c, head_k, head_c, *frags = sys.argv[1:]
K = [open(head_k, encoding='utf8').read().rstrip() + '\n']
C = [open(head_c, encoding='utf8').read().rstrip() + '\n']
for f in frags:
    lines = open(f, encoding='utf8').read().splitlines()
    title = lines[0].lstrip('# ').strip()
    body, cand, in_cand = [], [], False
    for ln in lines[1:]:
        m = re.match(r'^(#{1,6}) ', ln)
        if m and len(m.group(1)) <= 2:
            in_cand = '规则候选' in ln
            if in_cand:
                continue
        (cand if in_cand else body).append(ln)
    K.append(f'\n## {title}\n')
    for ln in body:
        K.append(('#' + ln) if re.match(r'^#{1,5} ', ln) else ln)
    if any(x.strip() for x in cand):
        C.append(f'\n## {title}\n')
        C.extend(('#' + ln) if re.match(r'^#{1,5} ', ln) else ln for ln in cand)
open(out_k, 'w', encoding='utf8', newline='\n').write('\n'.join(K).rstrip() + '\n')
open(out_c, 'w', encoding='utf8', newline='\n').write('\n'.join(C).rstrip() + '\n')
print(out_k, sum(1 for _ in open(out_k, encoding='utf8')), 'lines;', out_c, sum(1 for _ in open(out_c, encoding='utf8')), 'lines')
