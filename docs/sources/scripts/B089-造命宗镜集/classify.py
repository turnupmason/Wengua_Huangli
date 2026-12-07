"""把 paras.tsv 每段分为 原文（繁）/ 译文（简）/ 混合 / 其他，并按卷统计。
用法: python -I classify.py <paras.tsv> [输出 classes.tsv]
判别：数繁体专用字与简体专用字（常见对照 200 余对）。两类都有且各≥3 记为混合（docx 有原文、译文粘连成一段的情况）。
"""
import sys
PAIRS = ("們们 這这 說说 説说 爲为 為为 與与 時时 國国 來来 對对 會会 過过 發发 經经 還还 種种 書书 門门 見见 長长 東东 車车 馬马 鳥鸟 龍龙 風风 貴贵 祿禄 殺杀 煞煞 陽阳 陰阴 歲岁 歳岁 運运 氣气 從从 將将 則则 無无 開开 關关 變变 進进 遠远 動动 寶宝 聖圣 學学 實实 後后 當当 應应 應应 數数 歷历 曆历 曉晓 驗验 騐验 驛驿 興兴 舉举 葬葬 墳坟 墓墓 壬壬 頭头 個个 嗎吗 麼么 盡尽 處处 號号 傳传 傷伤 偽伪 億亿 劍剑 勞劳 區区 華华 單单 衛卫 厲厉 參参 雙双 變变 嘆叹 圖图 圓圆 場场 壞坏 夢梦 奪夺 婦妇 媽妈 嬰婴 寧宁 寫写 導导 層层 嶺岭 帥帅 師师 帶带 幾几 廣广 廟庙 張张 彈弹 復复 徵征 憂忧 戰战 戲戏 擇择 擊击 攝摄 數数 斷断 曆历 條条 極极 樓楼 樂乐 標标 機机 權权 歡欢 歸归 殘残 氣气 決决 沒没 測测 滿满 漢汉 澤泽 濟济 為为 烏乌 無无 爐炉 犧牺 獄狱 環环 甦苏 畫画 異异 當当 療疗 盤盘 盧卢 眾众 確确 禍祸 禮礼 離离 種种 穀谷 窮穷 竈灶 竊窃 筆笔 節节 範范 簡简 糧粮 紀纪 約约 紅红 純纯 紙纸 細细 終终 結结 絕绝 統统 絲丝 經经 綱纲 緒绪 線线 編编 練练 縣县 總总 績绩 繼继 續续 罰罚 義义 習习 職职 聽听 肅肃 腦脑 臨临 興兴 艱艰 莊庄 蒼苍 蓋盖 薦荐 藥药 蘇苏 處处 號号 蟲虫 術术 補补 裝装 複复 見见 規规 視视 親亲 覺觉 觀观 計计 訂订 記记 許许 論论 設设 診诊 詞词 試试 詳详 認认 語语 誤误 調调 談谈 請请 謂谓 講讲 謝谢 證证 識识 議议 護护 讀读 變变 讓让 豐丰 負负 財财 責责 貧贫 費费 資资 賊贼 賓宾 質质 賴赖 趕赶 趙赵 跡迹 踐践 軍军 軟软 載载 輔辅 輕轻 輪轮 辦办 農农 這这 適适 選选 遺遗 邊边 鄉乡 醫医 釋释 針针 鈴铃 鋒锋 錄录 錢钱 錯错 鍾钟 鎮镇 鐵铁 鑒鉴 閉闭 開开 閏闰 閑闲 間间 關关 陣阵 陳陈 陸陆 隊队 階阶 際际 隨随 險险 隱隐 雖虽 雜杂 難难 雲云 電电 靈灵 靜静 響响 頁页 順顺 須须 領领 頻频 題题 額额 顏颜 類类 顯显 飛飞 飯饭 飲饮 養养 餘余 館馆 驗验 體体 髮发 鬥斗 魚鱼 鹽盐 麥麦 黃黄 點点 齊齐 齒齿 龜龟 剋克 尅克 刃刃 墻墙 牆墙 鬼鬼 竪竖 豎竖 宮宫 宫宫").split()
TRAD = {p[0] for p in PAIRS if p[0] != p[1]}
SIMP = {p[1] for p in PAIRS if p[0] != p[1]}

def classify(t):
    tr = sum(c in TRAD for c in t); si = sum(c in SIMP for c in t)
    if not t.strip(): return 'E', tr, si
    if tr >= 3 and si >= 3: return 'M', tr, si
    if tr > si: return 'T', tr, si
    if si > tr: return 'S', tr, si
    return '?', tr, si

if __name__ == '__main__':
    rows = [l.rstrip('\n').split('\t') for l in open(sys.argv[1], encoding='utf-8')]
    out = open(sys.argv[2], 'w', encoding='utf-8') if len(sys.argv) > 2 else None
    from collections import Counter
    c = Counter()
    for n, _, t in rows:
        k, tr, si = classify(t); c[k] += 1
        if out: out.write(f'{n}\t{k}\t{tr}\t{si}\n')
    print(dict(c))
