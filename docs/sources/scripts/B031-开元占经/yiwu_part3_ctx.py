"""B031 存疑核定（第三段）辅助：按「行号:关键词」打印交付本全文行上下文；或 grep 全书。
用法：python3 -X utf8 -P -E yiwu_part3_ctx.py lines.txt 838:依垣 899:入牛 ...
      python3 -X utf8 -P -E yiwu_part3_ctx.py lines.txt /关键词   （全书检索，列行号与上下文）"""
import sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n')
W = 70
for a in sys.argv[2:]:
    if a.startswith('/'):
        k = a[1:]
        for i, s in enumerate(L, 1):
            p = s.find(k)
            while p >= 0:
                print(f'{i}\t…{s[max(0,p-40):p+len(k)+40]}…')
                p = s.find(k, p + 1)
        continue
    n, _, k = a.partition(':')
    s = L[int(n) - 1]
    if not k:
        print(f'== {n}: {s}')
        continue
    p = s.find(k)
    print(f'== {n}:{k}: ' + (f'…{s[max(0,p-W):p+len(k)+W]}…' if p >= 0 else f'(未见) {s[:200]}'))
