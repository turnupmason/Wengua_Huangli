import re,sys
fs=["B007-p335-349.txt","B050-q7-jili.txt","B050-q46-liuqi.txt","B013-v3-shensha.txt","B018-huikan-biao.txt"]
ks="四耗 四穷 四败 五虚 九空 灭门 地贼 天狗 贪狼 宅龙 罪至 绝烟火 天火 地火 重丧 神隔 鬼隔 火隔 瘟星 披麻 土皇 天翻 四方耗 伏断 九良 胎神 飞廉 人道 大小耗 冰消 地隔 水隔 卧尸 狭败 殃败 离别 争雄 咸池 地贼 荒芜 流财 天牢 破败 木马 鲁班 斧头 土禁 天寡 地寡 伏罪 刑狱 死别 正四废 反激 三不返 六不成 五不遇".split()
for k in ks:
  out=[]
  for f in fs:
    for ln in open(f,encoding='utf8'):
      if k in ln and re.search(k+r"[^\s]{0,8}[：:（(]",ln):
        out.append(f[:4]+": "+ln.strip()[:170])
  print("==",k); print("\n".join(out[:3]))
