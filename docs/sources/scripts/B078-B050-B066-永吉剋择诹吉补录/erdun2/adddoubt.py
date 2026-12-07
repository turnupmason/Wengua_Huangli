import sys
day, text = sys.argv[1], sys.argv[2]
L = open('src.txt', encoding='utf8').read().split('\n')
i = next(k for k, l in enumerate(L) if l.startswith('C ' + day + ' '))
j = i + 1
while j < len(L) and not L[j].startswith('C '): j += 1
while j > i and not L[j-1].strip(): j -= 1
L.insert(j, 'D ' + text)
open('src.txt', 'w', encoding='utf8').write('\n'.join(L))
