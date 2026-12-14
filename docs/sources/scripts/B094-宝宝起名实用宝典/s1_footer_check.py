"""B094 S1：逐页页脚读数（2026-12-14 看 s1_footer_sheets.py 出的 12 张核对图逐页读出）→ 断言书页↔PDF 页对应、找缺页。

用法：python -X utf8 -I s1_footer_check.py
读法：前言、目录各自从 1 起；正文页码偶数在左下、奇数在右下，格式「· n ·」。None ＝ 该页无页脚。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
FOOT = {1: None, 2: ('前言', 1), 3: ('前言', 2), 4: ('目录', 1), 5: ('目录', 2), 6: ('目录', 3)}
# 看图读数：p007–p170 依次印 1–164；p171–p218 依次印 166–213；p219–p223 无页脚
FOOT.update({p: ('正文', p - 6) for p in range(7, 171)})
FOOT.update({p: ('正文', p - 5) for p in range(171, 219)})
FOOT.update({p: None for p in range(219, 224)})
assert sorted(FOOT) == list(range(1, 224)), '必须 223 页各一条'

body = [(p, v[1]) for p, v in FOOT.items() if v and v[0] == '正文']
nums = [n for _, n in body]
missing = sorted(set(range(1, max(nums) + 1)) - set(nums))
dup = sorted({n for n in nums if nums.count(n) > 1})
jumps = [(a, b) for (a, x), (b, y) in zip(body, body[1:]) if y != x + 1]
print('PDF 页 223；有正文页码', len(body), '页；书页范围', min(nums), '–', max(nums))
print('缺书页：', missing, '；重复：', dup, '；跳号处（PDF 页）：', jumps)
assert missing == [165] and not dup and jumps == [(170, 171)]
# p219 读者调查卷无页码，按书末顺序推为书页 214；与 p220 数字图书馆信息页「页数 214」相合
print('OK：p007–p170＝书页 1–164（书页＝PDF−6），p171–p218＝书页 166–213（书页＝PDF−5），只缺书页 165')
