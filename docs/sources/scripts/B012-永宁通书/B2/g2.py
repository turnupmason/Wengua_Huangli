import re
fs=["B007-p335-349.txt","B050-q7-jili.txt","B050-q46-liuqi.txt"]
ks="月财 生气 天喜 敬心 普护 福生 益后 续世 要安 天官 转官 天医 解神 谷将 天仓 人仓 地仓 母仓 武曲 财星 天富 五富 满德 活曜 天道 喝散 催官 天贵 月恩 月空 天德合 月德合 青龙 明堂 玉堂 金匮 司命 地贼 受死 天罡 河魁 血忌 卧尸 狭败 土忌 跌蹼 争雄 离别 灭门 重丧 神隔 鬼隔 火隔 天地转 天转 地转 归忌 往亡 月厌".split()
for k in ks:
  out=[]
  for f in fs:
    for ln in open(f,encoding='utf8'):
      s=ln.strip()
      if re.match(r"^\S{0,4}"+k+r"\S{0,6}[：:]",s) or re.search(r"[｜|]\s*神煞："+k,s):
        out.append(f[:4]+": "+s[:150])
  print("==",k, *out[:2], sep="\n")
