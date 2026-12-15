# B008《御定星历考原》docx 抽文字并切段（与 2026-12-06 盘点同一切法，可复现「段 N」）。
# 用法：python -X utf8 -P -E extract.py <御定星历考原.docx> <输出目录>
# 输出：paras.txt（docx 的 w:p 段，序号\t文字）、segs.txt（「[N] 文字」，按两个以上全角空格或换段切开，去空段）。
# 自检：sha256、字节数、w:p 段数、非空段数、切段总数（应为 819）、各卷起止段号。
import hashlib, os, re, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
raw = open(src, 'rb').read()
print('bytes', len(raw), 'sha256', hashlib.sha256(raw).hexdigest())
z = zipfile.ZipFile(src)
x = z.read('word/document.xml').decode('utf8')
ps = re.findall(r'<w:p[ >].*?</w:p>', x, re.S)
paras = [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in ps]
nonempty = [t for t in paras if t.strip()]
print('w:p', len(ps), 'nonempty', len(nonempty), 'chars', sum(len(t) for t in nonempty))
print('media', sorted(n for n in z.namelist() if n.startswith('word/media/')))
open(os.path.join(out, 'paras.txt'), 'w', encoding='utf8').write('\n'.join(f'{i}\t{t}' for i, t in enumerate(nonempty)))
segs = [s for s in re.split(r'　{2,}|\n', '\n'.join(nonempty)) if s.strip()]
open(os.path.join(out, 'segs.txt'), 'w', encoding='utf8').write('\n'.join(f'[{i}] {s}' for i, s in enumerate(segs)))
print('segs', len(segs))
assert len(segs) == 819, len(segs)
heads = [i for i, s in enumerate(segs) if re.match(r'御定星历考原卷.$', s)]
print('卷首段', heads)
