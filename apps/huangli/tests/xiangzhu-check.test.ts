/**
 * 相主扶山各表与古籍原数据逐格对照（创始人 2026-12-07「确定计算都对了」）。
 * 数据都是 docs/sources/data/ 的录入稿（AI 录入整理；创始人 2026-12-06 授权默认审定）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LunarUtil } from 'lunar-javascript';
import { REN_TABLE, LU_TABLE, GUI_TABLE, SISHA_TABLE, SHAN_ZHI, XIAOMIE_TABLE, daoShan, wuhuangGong, xunKongOf } from '../server/xiangzhu';
import { SHAN_RING, menXiang } from '../src/domain/almanacShared';
import { shanFromFacing } from '../src/domain/compass';
import { nianZibai } from '../server/today-extra';

const data = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const GONG_SHAN: Record<string, string> = { 乾: '乾', 兑: '酉', 艮: '艮', 离: '午', 坎: '子', 坤: '坤', 震: '卯', 巽: '巽' };

it('九宫吊替：与《铅弹子》卷六吊宫六十局逐宫一致', () => {
  const dg = data('B091-diaogong-60.json').diagrams as { center: string; flight: Record<string, string> }[];
  let n = 0;
  for (const g of dg) for (const [gong, gz] of Object.entries(g.flight)) {
    if (gong === '中' || !GONG_SHAN[gong.replace('兌', '兑').replace('離', '离')]) continue;
    expect(daoShan(g.center, GONG_SHAN[gong.replace('兌', '兑').replace('離', '离')]), `${g.center} ${gong}`).toBe(gz);
    n++;
  }
  expect(n).toBeGreaterThanOrEqual(400);
});

it('禄、羊刃、天乙贵人：与《铅弹子》卷二表一致', () => {
  const j = data('B091-p040-p078-juan2-liqi.json');
  expect(LU_TABLE).toEqual(j.book_lu);
  expect(REN_TABLE).toEqual(j.book_yangren);
  for (const [gs, zs] of Object.entries(j.book_guiren_ge as Record<string, string>)) for (const g of gs) expect(GUI_TABLE[g], g).toBe(zs);
});

it('双山地支：与《铅弹子》天盘双山（三合从干）一致', () => {
  const j = data('B091-p040-p078-juan2-liqi.json').book_tianpan_shuangshan as Record<string, { 從干: string }>;
  for (const [ju, v] of Object.entries(j)) for (const g of v.從干) expect(ju, g).toContain(SHAN_ZHI[g]);
});

it('天罡四煞：与《协纪》卷三十三表一致', () => {
  const rows = data('B007-j33-34.json').tables[3].rows as Record<string, [string, string]>;
  for (const [k, [zhi]] of Object.entries(rows)) for (const z of k.slice(0, 3)) expect(SISHA_TABLE[z], z).toBe(zhi);
});

it('旬空：与 lunar-javascript 一致（六十甲子）', () => {
  for (const gz of JIAZI) expect(xunKongOf(gz), gz).toBe(LunarUtil.getXunKong(gz));
});

it('年家紫白、五黄：与《协纪》年表三元紫白一白所在宫一致（1864–2043 三元 180 年）', () => {
  const years = data('B007-nianbiao.json').years as { year: string; ji_text: { 三元紫白: Record<string, Record<string, string>> } }[];
  const FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽'];
  const STAR = ['一白', '二黑', '三碧', '四绿', '五黄', '六白', '七赤', '八白', '九紫'];
  let n = 0;
  const diff: string[] = [];
  for (let y = 1864; y <= 2043; y++) {
    const gz = JIAZI[(y - 4) % 60];
    const yuan = y < 1924 ? '上元' : y < 1984 ? '中元' : '下元';
    const book = years.find((x) => x.year === gz)!.ji_text.三元紫白[yuan]?.一白;
    if (!book) continue;
    const s = STAR.indexOf(nianZibai(y).star) + 1;
    const mine = FEI[(1 - s + 9) % 9];
    if (mine !== book.replace('兌', '兑').replace('離', '离')) diff.push(`${y}${gz}${yuan} 录「${book}」算「${mine}」`);
    expect(wuhuangGong(y)).toBe(FEI[(5 - s + 9) % 9]);
    n++;
  }
  expect(n).toBeGreaterThan(150);
  // 录入稿不合 4 处（1873 癸酉、1918 戊午、1981 辛酉、2035 乙卯）都录「申」：申非宫名，是「中」的形近误录，推算无误
  expect(diff).toHaveLength(4);
  for (const d of diff) expect(d).toMatch(/录「申」算「中」$/);
});

it('消灭日：与《铅弹子》卷二表一致', () => {
  const rows = data('B091-p040-p078-juan2-liqi.json').book_xiaomie_jiri as { 被消滅卦: string; 忌日干: string; 日段: string }[];
  const T2S: Record<string, string> = { 兌: '兑', 離: '离' };
  expect(rows.map((r) => [T2S[r.被消滅卦] ?? r.被消滅卦, r.忌日干])).toEqual(XIAOMIE_TABLE.map((x) => [x[3], x[2]]));
});

it('大门朝向与坐山：二十四山每山 15°，子居 0°；换算往返一致', () => {
  expect(SHAN_RING).toHaveLength(24);
  for (const s of SHAN_RING) {
    const m = menXiang(s);
    const center = (m.from + 7.5) % 360;
    expect(shanFromFacing(center), s).toBe(s);
    expect(shanFromFacing((m.from + 0.2) % 360), s).toBe(s);
    expect(shanFromFacing((m.to - 0.2) % 360), s).toBe(s);
  }
  expect(menXiang('坤').dir).toBe('东北');
  expect(menXiang('午').dir).toBe('北');
});
