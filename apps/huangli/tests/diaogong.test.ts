/** 《铅弹子》九宫吊替（server/xiangzhu.ts 用）。 */
import { daoShan, flight } from '../src/domain/diaogong';

it('九宫全图：戊申入中（书页 375 第 43 局）', () => {
  expect(flight('戊申')).toEqual({ 中: '戊申', 乾: '己酉', 兑: '庚戌', 艮: '辛亥', 离: '壬子', 坎: '癸丑', 坤: '甲寅', 震: '乙卯', 巽: '丙辰' });
});

it('吊到坐山：戊申入中，坤宫得甲寅', () => {
  expect(daoShan('戊申', '坤')).toBe('甲寅');
});
