# 分享图二维码解码自检（第六轮 E-17、E-05）：PYTHONIOENCODING=utf-8 python e2e/qrcheck.py 图1.png 图2.png …
# 解原图，并模拟微信压缩（缩到 540 宽、JPEG 质量 50）再解；要 opencv-python。
import sys, cv2, urllib.parse
for f in sys.argv[1:]:
    img = cv2.imread(f)
    d = cv2.QRCodeDetector()
    v, pts, _ = d.detectAndDecode(img)
    # 模拟微信压缩：缩到 540 宽、JPEG 质量 50 再解
    small = cv2.resize(img, (540, int(img.shape[0] * 540 / img.shape[1])))
    ok, enc = cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 50])
    v2, _, _ = d.detectAndDecode(cv2.imdecode(enc, 1))
    print(f, '| 原图:', urllib.parse.unquote(v) or '(解不出)', '| 压缩到540宽JPEG50:', '同' if v2 == v and v else (urllib.parse.unquote(v2) or '(解不出)'))
