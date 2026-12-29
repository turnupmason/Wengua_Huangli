"""把 docs/knowledge 某次清理删下来的字句按文件汇成一份（校勘存疑、页码、自检记录），不进 App。
用法：python -X utf8 docs/sources/scripts/knowledge-removed.py <清理前提交> <清理后提交> > docs/sources/录入记录-<日期>.md"""
import difflib, re, subprocess, sys
a, b = sys.argv[1:3]
git = lambda *x: subprocess.run(['git', '-c', 'core.quotepath=false', *x], capture_output=True, check=True).stdout.decode('utf8').replace('\r\n', '\n')
sys.stdout.reconfigure(encoding='utf8', newline='\n')
print(f'# 清理时从 docs/knowledge 取下的录入记录\n\n校勘存疑、页码、自检、整理说明，原在 `docs/knowledge/`，因 App 直接显示那里的文字而取下。由 `docs/sources/scripts/knowledge-removed.py {a} {b}` 生成；「…」前是它原来接在哪句后面。整份原样见提交 `{a}`。')
total = 0
for f in git('diff', '--name-only', a, b, '--', 'docs/knowledge').split('\n'):
    if not f: continue
    hunks, rm, ad = [], [], []
    for l in git('diff', '-U0', a, b, '--', f).split('\n') + ['@@']:
        if l.startswith(('--- ', '+++ ')): continue
        if l.startswith('-'): rm.append(l[1:])
        elif l.startswith('+'): ad.append(l[1:])
        elif rm or ad: hunks.append(('\n'.join(rm), '\n'.join(ad))); rm, ad = [], []
    out = []
    for x, y in hunks:
        if len(x) + len(y) > 20000: out.append(('', x)); continue
        for op, i, j, *_ in difflib.SequenceMatcher(None, x, y, autojunk=False).get_opcodes():
            d = x[i:j].strip()
            if op != 'equal' and len(re.findall('[一-鿿]', d)) >= 4: out.append((x[max(0, i - 24):i].split('\n')[-1].strip(), d))
    if out:
        print(f'\n## {f[len("docs/knowledge/"):]}\n'); total += len(out)
        for c, d in out: print(f'- {c}{"…" if c else ""}{d}'.replace('\n', '\n  '))
print(total, '条', file=sys.stderr)
