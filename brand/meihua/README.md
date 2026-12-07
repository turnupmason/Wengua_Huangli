# 问卦 · 梅花易数 App 图标「月洞观梅」（交付给原仓库）

2026-12-07 创始人选定。**这里只是起草与交付**：梅花易数 App 在原仓库 `turnupmason/Wengua_Meihua`，本仓库会话不往那里推送；由原仓库会话按下文接入。

## 含义与规矩

- 圆形月洞门：与 Wengua Labs 母标志「门」同样的笔宽、同样在左上角留口，一看就是一家；方门换成中式园林的圆门。
- 门中一朵梅：透过月洞门看梅——《梅花易数》开篇「观梅占」。
- 颜色只用母品牌标准色：玄墨绿 `#202724` 底（中心微亮 `#28312d`，同原图标）、香槟金 `#c6b18b`。
- **母标志「问」（门＋兑）只给 Wengua Labs 公司与官网用，不再作梅花易数产品图标**（创始人 2026-12-07：主品牌 logo 不能是梅花易数产品的 logo）。

## 文件

| 文件 | 说明 |
|---|---|
| `build-app-icon.py` | 原仓库 `apps/mobile/scripts/build-app-icon.py` 的**替换稿**（同样的输出位置与做法，只换图形） |
| `preview/meihua-app-icon-{1024,512,180,120,60,32,16}.png` | 预览与商店用图（1024 不透明直角，供 App Store） |
| `preview/meihua-app-icon.svg`、`meihua-mark-{gold,ink}.svg` | 矢量原件 |
| `preview/meihua-mark-gold-1024.png` | 透明底单独标志 |

## 原仓库怎么接（给原仓库会话的步骤）

1. 把 `build-app-icon.py` 复制到原仓库 `apps/mobile/scripts/build-app-icon.py`（覆盖），运行 `python apps/mobile/scripts/build-app-icon.py`。它会写：
   - iOS：`ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`（1024）与三张启动图；
   - Android：各 `mipmap-*` 的 `ic_launcher`、`ic_launcher_round`、自适应前景，`values/ic_launcher_background.xml`；
   - 网页：`public/icon-meihua.png`、`public/icon-meihua.svg`（新文件）。
2. **它不再写 `site/public/icon.png`**：官网 wengualabs.com 的公司图标保持「问」母标志。
3. 待创始人定：网页版的标签页图标。原 `apps/mobile/public/icon.png`／`icon.svg` 同时是官网首页（公司介绍）与问卦网页版的图标——
   - 方案甲（建议）：首页 `/`、`/about` 保持「问」；进入问卦网页版 `/app` 后把 `<link rel="icon">` 换成 `icon-meihua.svg`；
   - 方案乙：全站都用「问」，只有手机 App 图标换梅花。
4. `brand/README.md` 第「待办」末条（「问卦 App 现在的图标是乾卦双环……」）已过时，接入时改为「问卦 · 梅花易数 App 图标为月洞观梅（见 apps/mobile/scripts/build-app-icon.py）」。
5. App Store 上已提交的版本图标随下次送审更新；Bundle ID 等不变。

## 验证（本仓库已做）

- 在原仓库 `apps/mobile` 目录结构的副本上运行替换稿：所有输出路径都存在并写成功，`site/public/icon.png` 未被改动。
- SVG 与 PNG 并排渲染核对一致；16、32、60 px 小图可辨认梅花与圆门。

## 重新生成预览

```bash
pip install Pillow
python3 -I brand/meihua/build-app-icon.py --preview brand/meihua/preview
```
