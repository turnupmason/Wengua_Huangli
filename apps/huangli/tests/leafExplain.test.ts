/** 撕页底部四项的白话解释。 */
import { explainChongSha, explainPengzu, explainWangxiang, explainZibai } from '../src/domain/leafExplain';

describe('撕页底部白话解释', () => {
  it('冲煞', () => expect(explainChongSha('猴', '戊申', '北')).toContain('今天和属猴的人相冲，生于「戊申」年的人尤其如此'));
  it('彭祖百忌按干支各一句', () => expect(explainPengzu('甲寅')).toContain('甲日不宜开仓取用钱粮，寅日不宜祭祀'));
  it('日家紫白分吉凶', () => {
    expect(explainZibai('一白（阴遁下元）')).toContain('今天值吉星');
    expect(explainZibai('五黄（阳遁上元）')).toContain('值凶星');
  });
  it('旺相', () => expect(explainWangxiang('甲日相于亥月')).toContain('「甲」属木，在亥月得到当月之气的生扶'));
});
