/**
 * 第三轮试用 B 区：坐向工具与选日子同一套「我家」（带上妻子），店铺按名称记，我家摘要写出各处与孩子，只填生日也算填好。
 */
import { basisOf, eventMonth } from '../server/almanac';
import { tierOf } from '../src/domain/almanacShared';
import { placeOf, yearGz, zhuFor, type Jia } from '../src/services/jia';
import { jiaReady, jiaSummary } from '../src/ui/JiaCard';
import { zxZhu } from '../src/ui/dianji/Tools';

// 虚构：丈夫 1990-06-15，妻子 1980-09-10（属猴），大门朝南（子山）；另有奶茶店大门朝东（酉山）
const jia: Jia = { birth: '1990-06-15', nvBirth: '1980-09-10', shan: '子', places: [{ name: '奶茶店', shan: '酉' }, { name: '二店', shan: '卯' }], kids: [{ name: '宝宝', birth: '2026-11-20' }] };

describe('坐向工具与选日子同一个结论（AI 用户 u1、u4、n3、y3）', () => {
  it('不改生日、朝向时，工具发出的「我家」和选日子一样，含妻子', () => {
    expect(zxZhu(jia, '子', jia.birth!)).toEqual(zhuFor(jia));
    expect(zxZhu(jia, '酉', jia.birth!)).toEqual({ ...zhuFor(jia), shan: '酉' }); // 选日子按奶茶店
    expect(zxZhu(jia, '子', jia.birth!).nv).toBe(yearGz(jia.nvBirth));
    // 单身女性：自己的出生年同时当女命，改了生日也跟着改
    const her: Jia = { birth: '1995-03-01', single: true, sex: '女' };
    expect(zxZhu(her, '午', '1996-05-01')).toEqual({ gz: yearGz('1996-05-01'), nv: yearGz('1996-05-01'), shan: '午', who: ['你', '你'], her: '你', one: '1' }); // D-0036 第 3 条：一个人那一套带 one；第六轮 B-15：her＝女命那一格是谁（只给页面用）
  });
  it('2027 年 4 月搬家：工具逐日等级与选日子相同；1.27.0（D-0023 第 5 点）冲妻子（不主事）只提醒：4/17、4/29 与不算妻子时同一等级', () => {
    const zhu = zxZhu(jia, '子', jia.birth!);
    const month = eventMonth('2027-04', 'banjia', undefined, zhu).days;
    for (const d of month) expect(tierOf(basisOf(d.date, 'banjia', undefined, zhu).judged!)).toBe(tierOf(d));
    const day = (date: string) => month.find((d) => d.date === date)!;
    const old = eventMonth('2027-04', 'banjia', undefined, { shan: '子', gz: yearGz(jia.birth) }).days;
    for (const d of ['2027-04-17', '2027-04-29']) expect(tierOf(day(d)), d).toBe(tierOf(old.find((x) => x.date === d)!));
    expect(day('2027-04-17').zonghe!.xz!.notes.some((x) => x.startsWith('只提醒：日支寅冲女主人'))).toBe(true);
  });
});

describe('店铺按名称记（AI 用户 u5）', () => {
  it('按名称找；删去或改名后回到家，不换成另一处；旧版序号照认', () => {
    expect(placeOf(jia, '二店')).toBe('二店');
    expect(placeOf({ ...jia, places: [jia.places![0]] }, '二店')).toBe('');
    expect(placeOf(jia, 2)).toBe('二店');
    expect(placeOf(jia, 0)).toBe('');
    expect(placeOf(jia, null)).toBe('');
  });
});

describe('我家摘要与必填', () => {
  it('写出各处与孩子；选了店铺写那一处的店名', () => {
    const home = jiaSummary(jia);
    expect(home).toContain('丈夫属马，妻子属猴');
    expect(home).toContain('按家挑：大门朝南');
    expect(home).toContain('奶茶店大门朝东');
    expect(home).toContain('孩子：宝宝属马');
    expect(jiaSummary(jia, '奶茶店')).toContain('按奶茶店挑：大门朝东（坐酉山）；另有住家大门朝南（坐子山）'); // 第五轮 B-07、B-50：另一处也写坐山；「住家」
    expect(jiaSummary({ birth: '1990-06-15', single: true, shan: '子' })).toBe('你属马；大门朝南（坐子山）');
  });
  it('只看人的事只要生日', () => {
    expect(jiaReady({ birth: '1990-06-15' }, false)).toBe(true);
    expect(jiaReady({ birth: '1990-06-15' })).toBe(false);
    expect(jiaReady({ birth: '1990-06-15', noHouse: true })).toBe(true);
    expect(jiaReady({}, false)).toBe(false);
  });
});

describe('出生时刻分年（立春当天）', () => {
  it('2024 立春 16:27 前后出生按时刻分年', () => {
    expect(yearGz('2024-02-04', '10:00')).toBe('癸卯');
    expect(yearGz('2024-02-04', '20:00')).toBe('甲辰');
  });
});
