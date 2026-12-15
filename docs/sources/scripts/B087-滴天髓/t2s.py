"""繁转简：Mac 用 Foundation 的 Hant-Hans 变换，Windows 用 LCMapStringEx（原写法）。"""
import sys
if sys.platform == 'win32':
    import ctypes
    _f = ctypes.windll.kernel32.LCMapStringEx

    def t2s(s):
        if not s: return s
        buf = ctypes.create_unicode_buffer(len(s) * 2 + 8)
        n = _f('zh-CN', 0x02000000, s, len(s), buf, len(buf), None, None, 0)
        return buf.value[:n]
else:
    from Foundation import NSString

    def t2s(s):
        if not s: return s
        return str(NSString.stringWithString_(s).stringByApplyingTransform_reverse_('Hant-Hans', False))
if __name__ == '__main__': print(t2s('滴天髓闡微 任氏曰 為 劍 這 乾隆'))
