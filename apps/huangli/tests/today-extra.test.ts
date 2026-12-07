/**
 * 「今日」古籍资料（ZHENGLI 11.5 T1，只作资料、不判吉凶）。每项至少一条核对；数据副本与 docs/sources/data 逐字节一致。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { nianZibai, qiYuan, todayZiliao, yueZibai } from '../server/today-extra';
import { dayFacts } from '../server/yuxiaji';
import { answerFree } from '../server/almanac';
import QIN from '../server/data/B043-qinxing.json';
import QX from '../server/data/B079-fangshen.json';

const docs = (f: string) => readFileSync(resolve('../../docs/sources/data', f), 'utf8');
const sec = (date: string, id: string) => todayZiliao(date).sections.find((s) => s.id === id)!;
const row = (date: string, id: string, k: string) => sec(date, id).rows.find((r) => r[0].startsWith(k))![1];
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);

describe('服务器数据副本与 docs/sources/data 一致', () => {
  for (const f of ['B007-p269-305.json', 'B043-qinxing.json', 'B051-yunqi-60.json', 'B064-dimujing.json', 'B079-fangshen.json', 'B079-zhuyue.json', 'B085-zhishi-720.jsonl'])
    it(f, () => expect(readFileSync(resolve('server/data', f), 'utf8')).toBe(docs(f)));
});

describe('1 年家、月家紫白', () => {
  it('年家与《永宁通书》年白九宫表逐年一致（三元各六十年）', () => {
    const rows = docs('B012-nianbai-jiugong.tsv').trim().split('\n').slice(1).map((l) => l.split('\t'));
    let n = 0;
    for (const r of rows)
      for (const [yuan, col] of [[0, 1], [1, 2], [2, 3]])
        for (const gz of r[col].split('、')) {
          expect(nianZibai(1864 + yuan * 60 + JIAZI.indexOf(gz)).star).toBe(r[0]);
          n++;
        }
    expect(n).toBe(180);
  });
  it('月家与同书月白表一致', () => {
    const rows = docs('B012-yuebai.tsv').trim().split('\n').slice(1).map((l) => l.split('\t'));
    const MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    for (const r of rows)
      for (const [col, zhis] of [[1, '寅申巳亥'], [2, '子午卯酉'], [3, '辰戌丑未']] as const)
        for (const m of r[col].replace(/\(=(.+)\)/, '、$1').split('、'))
          for (const z of zhis) expect(yueZibai(z, MONTH.indexOf(m) + 1)).toBe(r[4]);
  });
  it('立春换年：2027-02-03 仍是丙午一白，2027-02-04 丁未九紫、寅月五黄', () => {
    expect(row('2027-02-03', 'zibai', '年家')).toContain('一白');
    expect(row('2027-02-04', 'zibai', '年家')).toBe('九紫入中（下元丁未年）');
    expect(row('2027-02-04', 'zibai', '月家')).toBe('五黄入中（寅月）');
  });
});

describe('2 七元禽星', () => {
  it('2026-10-17 甲子为六元值氐；此后七个甲子依次轮元，每元甲子的值日宿与《禽星易见》七元相合', () => {
    expect(qiYuan('2026-10-17')).toBe(6);
    expect(qiYuan('2026-10-16')).toBe(5);
    for (let k = -7; k < 7; k++) {
      const d = addDays('2026-10-17', 60 * k);
      expect(dayFacts(d).ganzhi).toBe('甲子');
      expect(dayFacts(d).xiu).toBe(QIN.qiyuan[qiYuan(d) - 1].jiazi_xiu);
    }
  });
  it('今日显示值元与禽名', () => {
    expect(row('2026-12-06', 'qinxing', '值元')).toContain('第六元');
    expect(row('2026-12-06', 'qinxing', '本日禽星')).toBe('星日马（日禽）');
  });
});

describe('3 黄道吉时、贵人登天门、逐时神煞', () => {
  it('黄黑道（协纪推法）与《臞仙肘后神枢》日家黄黑道时表逐格一致', () => {
    const t = QX['日家黄黑道时_按日支'] as Record<string, string[]>;
    for (let i = 0; i < 12; i++) {
      const date = addDays('2026-12-06', i);
      const z = ZHI.indexOf(dayFacts(date).zhi);
      for (const h of todayZiliao(date).hours) {
        const name = Object.keys(t).find((k) => t[k][z] === h.zhi)!.replace('玄', '元');
        expect(h.dao.startsWith(name)).toBe(true);
      }
    }
  });
  it('十二时辰都带《选择》直时傍图神煞', () => {
    const hours = todayZiliao('2026-12-06').hours;
    expect(hours.map((h) => h.zhi).join('')).toBe(ZHI);
    expect(hours.every((h) => h.shen.length > 0)).toBe(true);
    expect(hours[0]).toMatchObject({ dao: '青龙黄道', huang: true, range: '23–01' });
  });
  it('贵登天门：雨水亥将甲日昼卯夜酉（协纪表与推法同）；两格表与推法不合者照录并注明', () => {
    const d = '2027-02-24'; // 甲戌日，雨水后
    expect(dayFacts(d).gan).toBe('甲');
    expect(row(d, 'tianmen', '协纪表')).toBe('昼：卯　夜：酉');
    expect(row(d, 'tianmen', '推法')).toBe('阳贵：卯时　阴贵：酉时');
    expect(sec('2026-12-06', 'tianmen').note).toContain('存疑 p287');
    expect(todayZiliao('2026-12-06').hours[0].tags).toContain('阴贵临亥（推法；协纪表不取）');
  });
});

describe('4 五不遇、截路空亡（两说并列）', () => {
  it('甲日五不遇午时（时干克日干），庚日子、戌', () => {
    expect(row('2026-12-06', 'wubuyu', '时干克日干')).toBe('午时');
    const geng = '2026-11-22';
    expect(dayFacts(geng).gan).toBe('庚');
    expect(row(geng, 'wubuyu', '时干克日干')).toBe('子、戌时');
    expect(row(geng, 'wubuyu', '时支克日支')).toBe('辰、戌、丑、未时');
  });
  it('戊日截路空亡：协纪子丑戌亥，臞仙子丑', () => {
    const wu = Array.from({ length: 10 }, (_, i) => addDays('2026-12-06', i)).find((d) => dayFacts(d).gan === '戊')!;
    expect(row(wu, 'jielu', '协纪')).toBe('子、丑、戌、亥时');
    expect(row(wu, 'jielu', '臞仙')).toBe('子、丑时');
    expect(todayZiliao(wu).hours[10].tags).toContain('截路空亡（协纪；臞仙不列）');
  });
});

describe('5–9', () => {
  it('5 地母经按年干支（立春换年）', () => {
    expect(row('2026-12-06', 'dimu', '诗').startsWith('太歲丙午年')).toBe(true);
    expect(row('2027-02-04', 'dimu', '诗').startsWith('太歲丁未年')).toBe(true);
  });
  it('6 五运六气：丙午水运太过、少阴司天；注明不作医疗建议', () => {
    expect(row('2026-12-06', 'yunqi', '大运')).toContain('水运太過');
    expect(row('2026-12-06', 'yunqi', '司天')).toBe('少陰君火');
    expect(sec('2026-12-06', 'yunqi').note).toContain('古籍养生记载，不作医疗建议');
  });
  it('7 岁阳岁阴：2026 柔兆敦牂，2027 强圉协洽', () => {
    expect(row('2026-12-06', 'suiming', '古年名')).toBe('柔兆敦牂（丙午年）');
    expect(row('2027-06-01', 'suiming', '古年名')).toBe('强圉协洽（丁未年）');
  });
  it('8 喜神、财神、贵神：甲日喜神东北寅时，董公财神东南，协纪阳贵未、曹说相反', () => {
    expect(row('2026-12-06', 'fangwei', '喜神')).toContain('东北（艮方），寅时');
    expect(row('2026-12-06', 'fangwei', '财神·董公')).toBe('东南');
    expect(row('2026-12-06', 'fangwei', '贵神·协纪')).toBe('阳贵（昼）未，西南；阴贵（夜）丑，东北');
    expect(row('2026-12-06', 'fangwei', '贵神·曹震圭说')).toContain('阳贵（昼）丑');
  });
  it('9 臞仙逐月吉凶日：十月甲寅河魁；存疑格附注', () => {
    expect(row('2026-12-06', 'zhuyue', '十月甲寅日')).toBe('河魁（凶，书序云当回避）');
    const d = Array.from({ length: 60 }, (_, i) => addDays('2027-01-10', i)).find((x) => dayFacts(x).ganzhi === '癸巳' && dayFacts(x).monthNo === 12);
    if (d) expect(sec(d, 'zhuyue').note).toContain('本格存疑');
  });
});

describe('接口与出处', () => {
  it('GET /api/almanac/ziliao 免费可缓存；坏日期 400', () => {
    const a = answerFree('/api/almanac/ziliao', new URLSearchParams('d=2026-12-06'));
    expect(a.status).toBe(200);
    expect(a.cache).toBe(true);
    expect(answerFree('/api/almanac/ziliao', new URLSearchParams('d=2026-13-01')).status).toBe(400);
  });
  it('一年内每天都排得出，九项俱全，每项都有出处', () => {
    for (let i = 0; i < 366; i++) {
      const z = todayZiliao(addDays('2027-01-01', i));
      expect(z.sections.map((s) => s.id).sort()).toEqual(['dimu', 'fangwei', 'huangdao', 'jielu', 'qinxing', 'suiming', 'tianmen', 'wubuyu', 'yunqi', 'zhuyue', 'zibai']);
      expect(z.sections.every((s) => /《.+》/.test(s.src))).toBe(true);
      expect(z.hours).toHaveLength(12);
    }
  });
});
