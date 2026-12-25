"""入口样式里删了不变样的声明：同一个选择器、同一种条件（@media 等）、同一属性，后面又写了一遍，前面那条永远用不上。
用法：python scripts/dead-css.py <构建目录/assets> [--write 删好的.css]
  不带 --write 只列清单（按源文件归好）；带了把删好的样式写成一份，给 e2e/css-same.cjs 比「删前删后每个元素的样子」。
后一条用了旧浏览器不认的写法（dvh、color-mix 等）的，前一条是给旧浏览器的退路，不算。
"""
import re, sys, glob, os, collections
sys.stdout.reconfigure(encoding='utf-8')
NEW = re.compile(r'dvh|svh|lvh|dvw|color-mix|oklch|lab\(|env\(|clamp\(|min\(|max\(|-webkit-|-moz-|fit-content|anywhere|break-word|balance|pretty|clip|subgrid|round\(|linear\(|safe |image-set|light-dark')
src = glob.glob(sys.argv[1] + '/index*.css')[0]
css = open(src, encoding='utf-8').read()

def skip(s, i):
    """i 在引号上，返回引号后一位。"""
    q = s[i]; i += 1
    while s[i] != q: i += 2 if s[i] == '\\' else 1
    return i + 1
def rules(s, a, b, ctx):
    i = a
    while i < b:
        j = i
        while j < b and s[j] not in '{;': j = skip(s, j) if s[j] in '"\'' else j + 1
        if j >= b: return
        if s[j] == ';': i = j + 1; continue
        sel, d, e = s[i:j].strip(), 1, j + 1
        while d:
            if s[e] in '"\'': e = skip(s, e); continue
            d += (s[e] == '{') - (s[e] == '}'); e += 1
        if re.match(r'@(media|supports|container|layer)', sel): yield from rules(s, j + 1, e - 1, ctx + (sel,))
        elif not sel.startswith('@'): yield ctx, sel, j + 1, e - 1
        i = e
def decls(s, a, b):
    i = st = a; d = 0
    while i <= b:
        if i == b or (s[i] == ';' and not d):
            t = s[st:i]
            if ':' in t: yield st, min(i + 1, b), *[x.strip() for x in t.split(':', 1)]
            st = i + 1
        elif s[i] in '"\'': i = skip(s, i); continue
        else: d += (s[i] == '(') - (s[i] == ')')
        i += 1

last, dead = {}, []
for ctx, sel, a, b in reversed(list(rules(css, 0, len(css), ()))):
    for st, en, p, v in reversed(list(decls(css, a, b))):
        k = (ctx, sel, p); w = last.get(k)
        if w is None: last[k] = v
        elif '!important' in v and '!important' not in w: last[k] = v  # 前面这条反而赢，都留着
        elif not NEW.search(w) and not NEW.search(v): dead.append((st, en, ctx, sel, p, v, w))

if '--write' in sys.argv:
    out = css
    for st, en, *_ in sorted(dead, reverse=True): out = out[:st] + out[en:]
    out = re.sub(r'(?<=[}{])[^{}@]+\{\}', '', out)  # 删空了的整条拿掉
    open(sys.argv[sys.argv.index('--write') + 1], 'w', encoding='utf-8', newline='').write(out)
    print('删前', len(css.encode()), '删后', len(out.encode()))
else:
    srcs = {f.replace('\\', '/'): open(f, encoding='utf-8').read() for f in glob.glob('src/**/*.css', recursive=True)}
    tight = {f: re.sub(r'\s+', '', re.sub(r'/\*.*?\*/', '', t, flags=re.S)) for f, t in srcs.items()}
    by = collections.defaultdict(list)
    for st, en, ctx, sel, p, v, w in dead:
        first = re.sub(r'\s+', '', sel.split(',')[0])
        by['、'.join(f for f, t in tight.items() if first + '{' in t or first + ',' in t) or '（源里写法不同，按选择器搜）'].append((en - st, ' '.join(ctx), sel, p, v, w))
    print(f'共 {len(dead)} 条，{sum(len(css[d[0]:d[1]].encode()) for d in dead)} 字节')
    for f, xs in sorted(by.items(), key=lambda x: -sum(y[0] for y in x[1])):
        print(f'\n## {f}（{len(xs)} 条，{sum(y[0] for y in xs)} 字节）')
        for n, ctx, sel, p, v, w in sorted(xs, reverse=True): print(f'  {n:4} {ctx + " " if ctx else ""}{sel[:90]} {{ {p}: {v[:60]} }} → 后面是 {w[:60]}')
