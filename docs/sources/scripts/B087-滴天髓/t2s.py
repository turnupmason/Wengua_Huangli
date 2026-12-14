import ctypes
_f=ctypes.windll.kernel32.LCMapStringEx
def t2s(s):
    if not s: return s
    buf=ctypes.create_unicode_buffer(len(s)*2+8)
    n=_f('zh-CN',0x02000000,s,len(s),buf,len(buf),None,None,0)
    return buf.value[:n]
if __name__=='__main__': print(t2s('滴天髓闡微 任氏曰 為 劍 這 乾隆'))
