# Recompute 太阳到方时刻表 (协纪 卷34) : 京师北极出地 39°55', 黄赤大距 23°29'30"; apparent solar time.
import math, sys
PHI = math.radians(39 + 55/60)
EPS = math.radians(23 + 29/60 + 30/3600)
DIRS = "子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬"
BR = "子丑寅卯辰巳午未申酉戌亥"
KE = "初一二三"
def az(H, d):  # azimuth from north, clockwise, degrees
    s = math.sin(H); c = math.sin(PHI)*math.cos(H) - math.cos(PHI)*math.tan(d)
    return (math.degrees(math.atan2(s, c)) + 180) % 360
def entry_time(k, d):
    target = (15*k - 7.5) % 360
    # azimuth increases monotonically with H from -180 to 180 (north->east->south->west->north)
    lo, hi = -math.pi, math.pi
    f = lambda H: ((az(H, d) - 0.0) % 360)
    # unwrap: az(-pi)=0 (north) ... az(pi)=360
    g = lambda H: az(H, d) if H > -math.pi + 1e-9 else 0.0
    for _ in range(80):
        mid = (lo+hi)/2
        a = az(mid, d)
        if mid > 0 and a < 1e-6: a = 360
        if a < target: lo = mid
        else: hi = mid
    return 12*60 + math.degrees(lo)*4  # minutes of apparent time
def fmt(m):
    m = round(m) % 1440
    h, mi = divmod(m, 60)
    if h % 2: name = BR[((h+1)//2) % 12] + "初"
    else: name = BR[(h//2) % 12] + "正"
    return name, KE[mi//15], "%02d" % (mi % 15)
TERMS = [("冬至",270),("小寒/大雪",285),("大寒/小雪",300),("立春/立冬",315),("雨水/霜降",330),("惊蛰/寒露",345),
         ("春分/秋分",0),("清明/白露",15),("谷雨/处暑",30),("立夏/立秋",45),("小满/大暑",60),("芒种/小暑",75),("夏至",90)]
def table():
    out = {}
    for t, lam in TERMS:
        d = math.asin(math.sin(EPS)*math.sin(math.radians(lam)))
        out[t] = {DIRS[k]: fmt(entry_time(k, d)) for k in range(24)}
    return out
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    T = table()
    for t in T:
        print(t, " ".join(k+":"+"".join(v) for k, v in T[t].items()))
