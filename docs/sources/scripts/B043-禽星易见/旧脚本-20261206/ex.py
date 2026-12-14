# 2026-12-06 旧切段脚本；2026-12-14 起改用上级目录 _paths.py（python3 -X utf8 -P -E ../_paths.py 写 b043.txt）。本文件保留同样功能，路径改为 Mac 默认、可用 B043_DOCX 覆盖。
import zipfile, re, os
x = zipfile.ZipFile(os.environ.get('B043_DOCX', '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/禽星易见.docx')).read('word/document.xml').decode('utf8')
paras = re.findall(r'<w:p[ >].*?</w:p>', x, re.S)
txt = '\n'.join(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in paras)
segs = re.split(r'[\u3000]{2,}', txt)
with open('b043.txt', 'w', encoding='utf8') as f:
    for i, s in enumerate(segs): f.write(f'【{i}】{s.strip()}\n')
print(len(txt), len(segs))
