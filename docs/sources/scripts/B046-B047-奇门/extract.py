# B046/B047 docx 逐段抽取：解 zip 读 word/document.xml（本机无 python-docx）。
# 用法：python -X utf8 -P -E extract.py <docx> <out.jsonl>
# 段号 = 正文 <w:p> 的出现次序（1 起），空段也计；同时报告表格、图片、嵌入对象个数。
# AI 编写；创始人 2026-12-06 授权默认审定。
import sys, zipfile, re, json, hashlib, os


def read_docx(src):
    raw = open(src, 'rb').read()
    z = zipfile.ZipFile(src)
    xml = z.read('word/document.xml').decode('utf-8')
    media = [n for n in z.namelist() if n.startswith('word/media/') or n.startswith('word/embeddings/')]
    paras = re.findall(r'<w:p(?: [^>]*)?/>|<w:p(?: [^>]*)?>.*?</w:p>', xml, re.S)
    texts = []
    for p in paras:
        t = ''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>', p))
        texts.append(t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&apos;', "'"))
    meta = {'file': os.path.basename(src), 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
            'paras': len(texts), 'nonempty': sum(1 for t in texts if t), 'chars': sum(len(t) for t in texts),
            'tables': xml.count('<w:tbl>'), 'drawings': len(re.findall(r'<w:drawing|<w:pict|<w:object', xml)), 'media': media}
    return texts, meta


if __name__ == '__main__':
    texts, meta = read_docx(sys.argv[1])
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        for i, t in enumerate(texts, 1):
            f.write(json.dumps({'p': i, 'len': len(t), 'text': t}, ensure_ascii=False) + '\n')
    print(json.dumps(meta, ensure_ascii=False))
