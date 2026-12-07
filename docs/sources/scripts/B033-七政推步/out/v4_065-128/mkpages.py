from collections import OrderedDict
st = OrderedDict()
for l in open('stars.tsv', encoding='utf8'):
    c = l.rstrip('\n').split('\t'); st.setdefault(int(c[0]), []).append(c)
P = {}
for p, rows in st.items():
    f, z = rows[0], rows[-1]
    P[p] = (f"卷六 star catalog (continued), {len(rows)} stars (one printed column per star, right→left). "
            f"Fields: 像名星次 | 黃道經度 宮度分 | 南/北緯度 | 第N等大/中/小星 | 中國星名 (宿 identification). "
            f"From {f[2]} {f[3]} ({f[1]}, {f[5]}) to {z[2]} {z[3]} ({z[1]}, {z[5]}). All cells in tables.jsonl.")
P[66] += " NB: two columns both read 巨蟹像內第一星 (井宿東無名星 3宮25°24′ and 積尸氣 3宮28°56′, the latter with no 等) — confirmed in hi-res."
P[69] += " NB: two 新譯星無像 entries (次將星, 明堂上星) with no 等; 獅子像內第二十五星 printed 5宮9度59分, out of longitude order (after 5宮12度) — possibly an error."
P[75] += " NB: two columns both read 人蛇像內第二十四星 (東咸西第二星 7宮28°44′, 東咸東第一星 8宮2°0′). 心宿大星 lat 南四度三十六分 confirmed hi-res."
P[77] += " Last star: 中國星名 printed in two small lines 「南斗魁第三星 / 又杓第四星」."
P[86] = "卷六 end page: ruled but empty table grid (8 empty columns); at far left the end title 「七政推步卷六」. No data."
P[87] = ("卷七 start. Right margin: 欽定四庫全書 / 七政推步卷七 / 明 貝琳 編. Title 「太陰凌犯時刻立成」. Table printed transposed: header column = "
         "午前 / 午後 / 十一度三十分, 十二度○分, 十二度三十分, 十三度○分, 十三度三十分, 十四度○分, 十四度三十分, 十五度○分 (Moon's daily motion). "
         "4 data columns: 辰初刻○分/初刻○分 (=5h from noon) … 卯二刻五十二分/酉一刻五十二分 (5h22.5m). Cell = Moon's motion in that interval = speed × hours/24 (verified for every cell of the table; steps of 7.5 min = 五十二分 of a 刻). Folio 一.")
P[88] = "太陰凌犯時刻立成 cont., 9 columns 5.5h–6.5h (二刻○分/二刻○分 … 二刻○分/二刻○分); 正/初 and 卯/酉 printed on some columns. All values agree with speed×h/24."
P[89] = "cont., 7 columns 6.625h–7.375h, then a repeated header column (午前/午後/11度30分…15度0分), then 寅二刻○分/戌二刻○分 (7.5h). Labels 初/正, 寅/戌. All values agree."
P[90] = "cont., 9 columns 7.625h–8.625h. One anomaly: column 寅三刻○分/戌一刻○分 (8.25h), 15度 row printed 五度○分 (formula 5度9分) — confirmed in hi-res."
P[91] = "cont., 9 columns 8.75h–9.75h; labels 丑/亥, 正/初. All values agree."
P[92] = "cont., 2 columns (9.875h, 10h), repeated header column, then 6 columns (10.125h–10.75h); labels 丑/亥. All values agree."
P[93] = ("cont., 9 columns 10.875h–11.875h; labels 初/正, 子/子, 正/初. Values agree. Label anomalies (hi-res confirmed): 11.375h column prints 二刻五十二分/二刻五十二分 "
         "(pattern expects 午後 一刻五十二分); 11.625h column prints 二刻五十二分/二刻五十二分 (pattern expects 午前 一刻五十二分).")
P[94] = "cont., last column 初刻○分/初刻○分 (12h): 5度45分, 6度0分 … 7度30分. Rest of page empty ruled columns. End of 太陰凌犯時刻立成 (57 data columns, 5h→12h in 7.5-min steps)."
P[95] = ("凌犯入宿圖 chart 「畢宿」 (folio 五). Grid, 1° per column; top labels right→left: 一宮十七度, 十八度, 十九度, 二十度, 二十一度 … 二十九度, 二宮初度, 一度, 二度, 三度, 四度. "
         "Right axis: 北 十度 九 八 … 一度, 黃道 初度 (heavy line), 一度 … 十度 南. Points (positions read off the grid, approx. ±1°): chain A (≈2宮0°,S3.7)—(≈1宮29°,S4.9)—(≈1宮28°,S5.9)—(≈1宮27°,S7.2); "
         "chain B (≈2宮1°,S6.7)—(≈2宮1°,S6.1)—(≈1宮29.5°,S6.8)—(≈1宮28.5°,S7.1)—(≈1宮27°,S7.2), then a long line to a filled dot (≈1宮23°,S8.5). No star names written. First label = 一宮十七度.")
P[96] = ("Chart 「井宿」. Top labels 二宮二十三度, 二十四度 … 二十九度, 三宮初度, 一度 … 十度. Lat 北十度…初(黃道)…南十度. 10 points (approx.): chain (3宮0.5°,N1.7)—(3宮3.3°,S1.0)—(3宮6.3°,S2.5)—(3宮8.9°,S6.3); "
         "chain (2宮27.8°,S3.6)—(3宮0.2°,S7.4)—(3宮2.2°,S10.5); pair (2宮26.2°,S1.4)—(2宮24.4°,S1.4) joined to (2宮27.8°,S3.6); dashed lines (3宮3.3°,S1.0)–(2宮27.8°,S3.6) and (3宮6.3°,S2.5)–(3宮0.2°,S7.4). No names.")
P[97] = ("Chart 「鬼宿」. Top labels 三宮二十一度, 二十二度 … 二十九度, 四宮初度, 一度 … 八度. Lat 北十度…南十度. 5 points (approx.): (4宮0.5°,N2.9), (3宮28°,N1.8), isolated (3宮29.8°,N1.5)=積尸氣, (4宮0.9°,S0.8), (3宮28°,S1.1); "
         "lines (4宮0.5°,N2.9)—(3宮28°,N1.8)—(3宮28°,S1.1) and (4宮0.5°,N2.9)—(4宮0.9°,S0.8). Matches catalog p066.")
P[98] = ("Chart 「軒轅星」. Top labels 四宮十一度, 十二度 … 二十八度. Lat 北十度…南十度. 7 points (approx.): (4宮22°,N12.7, above top label), (4宮23.3°,N8.6), (4宮19.6°,N4.4), (4宮20.8°,0)=軒轅大星, (4宮20.8°,S1.8)=御女, (4宮27.2°,≈0)=左角 (double line along ecliptic), (4宮15.8°,S5.2)=右角. "
         "Chain N12.7→N8.6→N4.4→大星→右角; spur 大星→御女. Matches catalog p067–068.")
P[99] = ("Chart 「太微垣」 (west part, folio 七). Top labels 五宮四度, 五度 … 二十三度. Right axis 北 十二度, 十一度, 十度, 九 … 一, 初 (黃道 line near bottom), 一, 二, 三, 四度 南. "
         "Named points along the west wall (≈5宮9–12°), top→bottom: 上相, label 西太陰門, 次相, label 西華門, 次將, label 西太陽門, 上將, label 右掖門, then line to 右執法 (filled dot on the ecliptic ≈5宮19°). "
         "Also 「五帝座」 = 5 points in a cross (centre + 4) ≈5宮19°, and 「內屏」 = 4 points as an open box ≈5宮16–21°. Positions approximate. Catalog: 上將 5宮9°59′N1°35′, 次將 5宮10°30′N6°30′, 右執法 5宮17°4′N0°0′.")
P[100] = ("Chart 太微垣 continued (east wall; no title, no lat labels). Top labels 五宮二十二度, 二十三度 … 二十九度, 六宮初度, 一度 … 十四度. Named points top→bottom: 上將 (≈6宮4°), label 東太陰門, 次將 (≈6宮3°), label 東中華門, 次相 (≈6宮2°), "
          "label 東太陽門, 上相 (≈5宮29.5°), label 左掖門 (dashed segment), 左執法 (≈5宮25°, at the ecliptic). Catalog: 上相 6宮0°19′N2°35′, 左執法 5宮23°24′N0°48′.")
P[101] = ("TEXT (folio 八). Matches docx_juan1.txt from «凌犯入宿图 推月与五星入宿法 法曰置各宿初界宫度分» to «…与五星午正经度相近者取之是也» — no differences. "
          "Scan: 凌犯入宿圖 / 推月與五星入宿法 / 法曰置各宿初界宮度分其月入宿緯度并時刻並依太陰凌犯求緯度時刻法推之其五星入宿者視各宿初界宮度與五星午正經度相近者取之是也. "
          "Note: this heading page sits between the charts (p095–p100 before it, p102–p111 after). No 初界 宮度分 values are printed in the charts or text; each chart has only 1°-step longitude labels (first label recorded per chart).")
P[102] = "Chart 「角宿」. Top labels 六宮六度, 七度 … 二十三度. Lat 北十度…南十度. 2 points joined: (≈6宮16°,N8.3)=角宿北星 [catalog 6宮17°0′N8°50′] and (≈6宮14°,S2.9)=角宿南星 [6宮14°40′S2°19′]."
P[103] = "Chart 「亢宿」. Top labels 六宮二十度, 二十一度 … 二十九度, 七宮初度, 一度 … 七度. Lat axis from 北十二度 (十二, 十一, 十 …) to 南十度. 4-point chain: (≈7宮0.5°,N12.4)—(≈6宮28°,N7.8)—(≈6宮27.6°,N4.4)—(≈6宮29°,S0.8)."
P[104] = "Chart 「氐宿」. Top labels 七宮三度, 四度 … 二十度. 4 points: (≈7宮10.5°,N8.6)—(≈7宮15.7°,N4.5)—(≈7宮12°,S2.6)—(≈7宮6.4°,N0.4). Matches catalog p073."
P[105] = ("Chart 「房宿心宿」. Top labels 七宮二十度 … 二十九度, 八宮初度, 一度 … 七度. 房: 4-point near-vertical chain (≈7宮24.3°,N1.3)—(≈23.4°,S2.2)—(≈23°,S6)—(≈22.6°,S9.2); "
          "心: 3 points (≈7宮28.5°,S4.7)—(≈8宮0.8°,S5.0)—(≈8宮2.4°,S6.5). Matches catalog p074–076. A small stray arrow mark near 八宮二度 N1°.")
P[106] = "Chart 「斗宿」. Top labels 八宮二十一度 … 二十九度, 九宮初度, 一度 … 八度. 6-point chain: (≈8宮24.3°,N2.5)—(≈8宮27.3°,S2.3)—(≈9宮0.9°,S4.5)—(≈9宮3.2°,S4.0)—(≈9宮5.3°,S5.6)—(≈9宮4.1°,S8.1). Matches 南斗 stars p077–078."
P[107] = "Chart 「建星」. Top labels 九宮初度, 一度 … 十七度. 6-point chain north of ecliptic: (≈9宮10.3°,N5.4)—(≈10°,N4.3)—(≈8.9°,N3.2)—(≈7.6°,N1.8)—(≈6.2°,N1.3)—(≈3.8°,N1.9) (dotted segments). Catalog 建星 9宮4°4′–10°7′."
P[108] = "Chart 「牛宿」. Top labels 九宮十七度, 十八度 … 二十九度, 十宮初度, 一度 … 四度. 6 small points clustered ≈9宮25.8°–27.3°, N0.1°–N7.8° (two near N7.5–7.8, one ≈N4.4, three ≈N0–1). Catalog 牛宿 p080."
P[109] = ("Chart 「壘壁陣星」 (part 1). Top labels 十宮十一度, 十二度 … 二十九度. Quadrilateral (≈10宮15.4°,S2.7)—(≈13.9°,S2.8)—(≈12.2°,S5.3)—(≈13.9°,S5.0) plus a line running eastward through (≈10宮19.7°,S1.8), (≈10宮26.6°,S1.5) off the left edge.")
P[110] = "Chart 壘壁陣 continued (no title, no lat labels). Top labels 十一宮初度, 一度 … 二十二度. Line from right through (≈11宮2.8°,S0.4), (≈11宮7.8°,S0.6) to (≈11宮19°,S2.8); box (≈11宮19°,S2.8)—(≈20.4°,S2.8)—(≈20.4°,S5.6)—(≈18.3°,S5.7). Matches catalog p084–085."
P[111] = "Chart grid strip continued: top labels 二十三度, 二十四度 … 二十九度, 三十度; no points. Rest of page empty ruled columns. Folio 十三."
P[112] = "Blank ruled page."
P[113] = ("Title 「晝夜加減差立成」 〈推算交食用〉. Header row 初度 … 六度; row labels 初宮 … 十一宮. Cells: N分 + small two-line part, right line first: 七分/(一秒,五十) = 7分51秒 "
          "(confirmed by smooth +20″/° in 初宮 row). Folio 十四.")
P[114] = "晝夜加減差立成 cont., columns 七度 … 十五度."
P[115] = "cont., columns 十六度 … 十九度, then a repeated 宮 label column, then 二十度 … 二十三度. Folio 十五."
P[116] = "cont., columns 二十四度 … 二十九度, then empty columns. Table complete (12 × 30)."
P[117] = ("Title 「太陽太陰晝夜時行影徑分立成」 〈推算交食用〉. Transposed; header column (right), 12 rows: 太陽自行宮度 / 太陰自行宮度 / 太陽晝夜行分 / 太陽逐時行分 / 太陰影徑減差 / 太陽徑分 / 太陽比數分 / "
          "太陰晝夜行度 / 太陰逐時行分 / 太陰影徑分 / 太陰比數分 / 太陰徑分. 6 data columns 太陽 初宮初度…一宮初度 (太陰 初宮初度, then 24,18,12,6, 十一宮初度). Folio 十六.")
P[118] = "cont., 9 columns 太陽 一宮6度…二宮24度 / 太陰 十一宮24度…十宮6度."
P[119] = "cont., 9 columns 三宮初度…四宮18度 / 九宮初度…八宮12度. Folio 十七. 太陰影徑減差 for 三宮初度 printed 「分九秒五十」 (○ missing)."
P[120] = "cont., 7 columns 四宮24度…六宮初度 / 八宮6度…六宮初度; rest empty. Table complete (31 columns, 0°–180° in 6° steps)."
P[121] = ("Title 「經緯時加減差立成」 〈推算交食用〉. Right header column: 各宮初 | 磨羯九宮 人馬八宮 天蝎七宮 天秤六宮 雙女五宮 獅子四宮 巨蟹三宮 | sub-labels 經緯時 then 時緯經 ×6 | 右. "
          "Columns: top labels 四, 五, 六, 七, 八, 九; bottom labels 二十, 十九, 十八, 十七, 十六, 十五. Triangular (四 only 獅子/巨蟹; 五 from 天秤, 天秤 cell positions 2–3 only). "
          "Each sign cell = 3 vertical positions, each = right line + left line (一百/十六分 = 116分; 二十分/○秒 = 20分0秒). Folio 十八.")
P[122] = "cont., 9 columns top 十 … 十八, bottom 十四 … 六. Two cells print only 分/秒 without numerals (十二 磨羯 pos 3; 十八 人馬 pos 3)."
P[123] = ("cont., 2 columns: 十九 (bottom 五) and 二十 (bottom 四). Then the LEFT header column: 時緯經 ×7 / 磨羯九宮 寶瓶十宮 雙魚十一宮 白羊初宮 金牛一宮 陰陽二宮 巨蟹三宮 / 左. Rest empty. Folio 十九.")
P[124] = "Blank ruled page."
P[125] = ("Title 「西域晝夜時立成」. Header row 一度 … 七度; row labels 初宮 … 十一宮. Cells N度 + small 分 (right line tens, left line units+分). Cumulative degrees: 初宮1° = 0度40分 … 十一宮1° = 340度9分. "
          "First column prints full hundreds (一百一十度, 一百四十五度, 一百八十一度, 二百…, 三百…); later columns omit hundreds (transcribed as printed). Folio 二十.")
P[126] = "cont., columns 八度 … 十六度. 九宮14度 prints 三百度二十六分 (hundreds rollover)."
P[127] = "cont., repeated 宮 label column, then 十七度 … 二十四度 (17度 column prints full hundreds). Folio 二十一."
P[128] = "cont., columns 二十五度 … 三十度, then empty columns. Columns 28–30度: header and 初宮/一宮 cells enclosed in dotted outline boxes (artefact or pasted correction). Table complete (12 × 30)."
out = ["# PDF 4, pages 065–128 (卷六 end – 卷七)\n",
       "Notes: hi-res scans (img_hi) used for doubtful cells. Small two-line (雙行) numerals are read right line first, so 「七分」 over 「一秒│五十」 = 7分51秒. All table cells are in tables.jsonl.\n"]
for p in range(65, 129):
    out.append(f"## v4 p{p:03d}\n{P[p]}\n")
out.append(open('tail.md', encoding='utf8').read())
open('pages.md', 'w', encoding='utf8').write('\n'.join(out))
print(sum(1 for p in range(65, 129) if p in P))
