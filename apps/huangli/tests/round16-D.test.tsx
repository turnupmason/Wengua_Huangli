/**
 * fix16 D 组（第七轮修复后回归）：我家称呼与表单、宝宝、丧事资料。只改说法、表单与筛选，不改等级、不改规则集。
 * 资料全部虚构。
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { deadKnownSay, zangChongSay } from '../src/domain/plain';
import { dueNear } from '../src/domain/taishen';
import { dueNear as proDueNear } from '../src/domain/pro';
import { cleanJia, elderName, exportJia, famWho, familyGz, importJia, jiaNames, loadStore, sanitizeJia, setWho, withAlias, zhuFor, type Jia, type JiaStore } from '../src/services/jia';
import { noChongWho } from '../src/ui/common';
import { JiaCard, jiaSummary } from '../src/ui/JiaCard';
import { byText } from './textMatch';

const putSets = (sets: Jia[], cur = 0) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets }));
const ME: Jia = { name: '我', single: true, sex: '女', birth: '1999-06-18', shan: '子' };
const store = (sets: Jia[], cur = 0): JiaStore => ({ cur, sets });
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
});
afterEach(() => vi.unstubAllGlobals());

describe('D-01 替亲友开的一套不叫「你」「你家」', () => {
  it('一个人、不填称呼的另一套按套名叫（阿媽、闺蜜；「姐姐家」叫「姐姐」）；自己那套仍叫「你」', () => {
    const s = store([ME, { name: '阿媽', single: true, birth: '1970-02-10' }, { name: '闺蜜', single: true, birth: '1989-05-05' }, { name: '姐姐家', single: true, birth: '1990-01-01' }, { name: '第5套', single: true, birth: '1991-01-01' }]);
    expect(jiaNames(withAlias(s, 1)!)).toEqual(['阿媽', '阿媽']);
    expect(jiaNames(withAlias(s, 2)!)[0]).toBe('闺蜜');
    expect(jiaNames(withAlias(s, 3)!)[0]).toBe('姐姐');
    expect(jiaNames(withAlias(s, 4)!)[0]).toBe('你');
    expect(jiaNames(withAlias(s, 0)!)[0]).toBe('你');
    // 今日「今天不冲阿媽（属狗）」、选日子摘要「阿媽属狗」同一个叫法
    expect(familyGz(withAlias(s, 1)!, '2026-12-11')[0][0]).toBe('阿媽');
    expect(jiaSummary(withAlias(s, 1)!)).toMatch(/^阿媽属狗/);
    expect(zhuFor(withAlias(s, 1)!)?.who).toEqual(['阿媽', '阿媽']);
  });
  it('填了称呼的照称呼；替自己另开的一个人那套（生日和本人一样）不按套名叫', () => {
    const s = store([ME, { name: '阿媽', single: true, nanName: '妈妈', birth: '1970-02-10' }, { name: '出差', single: true, birth: ME.birth }]);
    expect(jiaNames(withAlias(s, 1)!)[0]).toBe('妈妈');
    expect(jiaNames(withAlias(s, 2)!)[0]).toBe('你');
  });
  it('alias 不存：存的时候去掉', () => {
    expect(cleanJia({ name: '阿媽', single: true, alias: '阿媽' })).toEqual({ name: '阿媽', single: true });
  });
  it('famWho：「已按你家的情况算」「你家大门朝北」在亲友那套写套名，自己那套仍「你家」', () => {
    expect(famWho({ name: '姐姐家', birth: '1992-01-01', nvBirth: '1994-07-07' })).toBe('「姐姐家」');
    expect(famWho({ name: '我们家', birth: '1992-01-01' })).toBe('我家');
    expect(famWho({ name: '第3套', birth: '1992-01-01' })).toBe('我家');
    expect(famWho({ birth: '1992-01-01' })).toBe('我家');
  });
});

describe('D-02 快捷身份不当称呼', () => {
  it('旧版存下的「客户」「朋友」「孩子」预填读出时去掉；自己起的称呼照留', () => {
    expect(cleanJia({ nanName: '客户', name: '客户', nvBirth: '1985-10-01' }).nanName).toBeUndefined();
    expect(cleanJia({ nanName: '朋友', name: '朋友', engaged: true, birth: '1995-03-03' }).nanName).toBeUndefined();
    expect(cleanJia({ nanName: '孩子', name: '子女家', single: true, birth: '1998-08-08' }).nanName).toBeUndefined();
    expect(cleanJia({ nanName: '阿伟', name: '客户', birth: '1985-10-01' }).nanName).toBe('阿伟');
    expect(cleanJia({ nanName: '客户', name: '客户', nvName: '客户太太' }).nanName).toBe('客户');
  });
  it('准备结婚的朋友那套：叫新郎、新娘，不叫「朋友」', () => {
    const j = cleanJia({ nanName: '朋友', name: '朋友', birth: '1995-03-03', nvBirth: '1996-04-04', engaged: true });
    expect(jiaNames(j)).toEqual(['新郎', '新娘']);
    expect(jiaSummary(j)).toMatch(/^新郎属猪，新娘属鼠$/ /* 2026-12-17：准备结婚两人一起看，不出「还没选以谁为主」 */);
  });
  it('一个人带孩子（或长辈）的另一套：「今天不冲 X 和家里人」，不写「X 的人」', () => {
    const s = store([ME, { name: '子女', single: true, birth: '1998-08-08', kids: [{ name: '小宝', birth: '2024-01-01' }] }], 1);
    expect(noChongWho(withAlias(s, 1)!)).toBe('孩子和家里人'); // 第八轮 D15（m5）：「子女」套叫「孩子」
    expect(noChongWho({ single: true, birth: '1998-08-08', kids: [{ name: '小宝', birth: '2024-01-01' }] })).toBe('你和家里人');
    expect(noChongWho({ name: '爸妈家', birth: '1966-05-01', nvBirth: '1968-03-15' })).toBe('家里人'); // 第八轮 D6（x13）：套名不当人名
  });
});

describe('D-03 两位长辈都没起称呼', () => {
  it('按出生年分开叫，摘要、冲太岁一句不再两个「长辈」', () => {
    const els = [{ name: '长辈', year: 1966 }, { name: '长辈', year: 1960 }];
    expect(elderName(els[0], els)).toBe('1966年生的长辈');
    expect(elderName({ name: '奶奶', year: 1950 }, [{ name: '奶奶', year: 1950 }, ...els])).toBe('奶奶');
    expect(elderName({ name: '长辈', year: 1950 }, [{ name: '长辈', year: 1950 }])).toBe('长辈');
    const j: Jia = { name: '我们家', birth: '1990-03-03', nvBirth: '1992-06-20', lead: '丈夫', elders: els };
    expect(familyGz(j, '2026-12-11').map((x) => x[0])).toEqual(['丈夫', '妻子', '1966年生的长辈', '1960年生的长辈']);
    expect(jiaSummary(j)).toContain('长辈：1966年生的长辈属马、1960年生的长辈属鼠');
  });
});

describe('D-26 第一套没名字', () => {
  it('读出时补上「我」「我们家」「第 N 套」，切换按钮不是空框', () => {
    putSets([{ single: true, sex: '男', birth: '2000-08-15', noHouse: true }, { birth: '1966-05-01' }, { name: '爸妈家', birth: '1966-05-01' }]);
    expect(loadStore().sets.map((x) => x.name)).toEqual(['我', '第2套', '爸妈家']);
    putSets([{ birth: '1990-01-01', nvBirth: '1991-01-01' }]);
    expect(loadStore().sets[0].name).toBe('我家');
  });
});

describe('D-13 我家导出、导入', () => {
  it('导出再导入：一样的不重复加；同名的改名；认不出的文件不收', () => {
    const s = store([ME, { name: '爸妈家', birth: '1966-05-01', nvBirth: '1968-03-15', lead: '丈夫', shan: '午', elders: [{ name: '奶奶', year: 1940 }] }]);
    const text = exportJia(s);
    expect(importJia(text, s)).toMatchObject({ added: 0, same: 2 });
    const r = importJia(text, store([{ name: '爸妈家', single: true, birth: '1950-01-01' }]))!;
    expect(r.added).toBe(2);
    expect(r.store.sets.map((x) => x.name)).toEqual(['爸妈家', '我', '爸妈家·3']);
    expect(importJia('{"kind":"weituo"}', s)).toBeNull();
    expect(importJia('不是 JSON', s)).toBeNull();
  });
  it('导入时逐项按类型收：坏日期、乱时区、不认识的坐山、多余字段都丢掉', () => {
    const j = sanitizeJia({ name: '王家', birth: '1990-13', nvBirth: '1992-06-20', tz: 'Mars/Base', shan: '东', places: [{ name: '店', shan: '子', shop: true, partner: { name: '老刘', year: 3000 } }, { name: '', shan: '午' }], kids: [{ name: 1, birth: '2020-01-01' }], elders: [{ year: '1950' }], hack: '<script>' } as unknown);
    expect(j).toEqual({ name: '王家', nvBirth: '1992-06-20', places: [{ name: '店', shan: '子', shop: true }], kids: [{ name: '宝宝', birth: '2020-01-01' }] });
    expect(sanitizeJia({ name: '空的' })).toBeNull();
    expect(sanitizeJia([1, 2])).toBeNull();
  });
  it('满 5 套不再加，说出几套没加', () => {
    const five = store([1, 2, 3, 4, 5].map((i) => ({ name: `第${i}套`, birth: `199${i}-01-01` })));
    const r = importJia(exportJia(store([{ name: '新的', birth: '1980-01-01' }])), five)!;
    expect(r).toMatchObject({ added: 0, over: 1 });
  });
});

describe('D-22 安葬假设句', () => {
  const h = '这天冲属虎的人：过世的人属虎的，安葬降一等（填了过世的人的生日会自动算进去）；属虎的孝子当天留意即可';
  it('填了过世的人：不再说「过世的人属虎的」；没填但已说冲主祭的人：不再说孝子那半句', () => {
    expect(zangChongSay(h, true, false)).toBe('这天冲属虎的人：属虎的孝子当天留意即可');
    expect(zangChongSay(h, false, true)).toBe('这天冲属虎的人：过世的人属虎的，安葬降一等（填了过世的人的生日会自动算进去）');
    expect(zangChongSay(h, false, false)).toBe(h);
    expect(deadKnownSay(h)).toBe(zangChongSay(h, true, true));
  });
});

describe('D-21b 预产期前后', () => {
  it('选日子装修也提醒；和日课单同一句', () => {
    expect(dueNear({ due: '2027-03-01' }, 'zhuangxiu', '2027-02-20')).toBe('这天在预产期（3月1日）前 9 天，请家人按实际情况商量如何减少装修的噪声、气味（只作提醒）');
    expect(dueNear({ due: '2027-03-01' }, 'banjia', '2027-03-11')).toBe('这天在预产期（3月1日）后 10 天，请家人按实际情况商量搬家安排（只作提醒）');
    expect(dueNear({ due: '2027-03-01' }, 'chuxing', '2027-03-01')).toBe('');
    expect(proDueNear).toBe(dueNear);
  });
});

describe('我家表单（D-04 至 D-12、D-27）', () => {
  const open = (c: HTMLElement) => c.querySelectorAll('details').forEach((d) => ((d as HTMLDetailsElement).open = true));
  it('D-05、D-06：以谁为主按钮写「以爸爸为主」；摘要与「还差」都说「暂按爸爸算」', () => {
    putSets([{ name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1966-05-01', nvBirth: '1968-03-15', shan: '午' }]);
    const r = render(<JiaCard event="chuxing" />);
    open(r.container);
    expect(screen.getByRole('button', { name: '以爸爸为主' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '以妈妈为主' })).toBeTruthy();
    // D-0042（L04-10、L05-8）改了第八轮 F24：没选也能存，旁边写明先按谁看
    expect(r.container.querySelector('summary')!.textContent).toContain('还没选以谁为主');
    expect(r.container.textContent).not.toContain('暂按爸爸算');
    expect(r.container.textContent).not.toContain('还差：以谁为主');
    expect(r.container.textContent!.replace(/\s/g, '')).toContain('不选先按爸爸看');
    expect(r.container.textContent).not.toContain('不默认丈夫，要选一位');
  });
  it('D-04：一个人、称呼是名字的，性别说明不写「李建国是女性的就按李建国的」', () => {
    putSets([{ name: '我', single: true, nanName: '李建国', birth: '1990-01-01' }]);
    const r = render(<JiaCard event="chuxing" />);
    open(r.container);
    expect(r.container.textContent).toContain('性别选填，挑安床、安灶的日子才用'); // 第十轮 p01-11：不再说按谁算
    expect(r.container.textContent).not.toContain('李建国是女性的');
    expect(r.container.textContent).not.toContain('李建国是女性的');
    putSets([{ name: '我', single: true, birth: '1990-01-01' }]);
  });
  it('D-02：新加一套点「子女」「朋友」：不把快捷身份填进称呼；一个人按套名叫，准备结婚按新郎新娘', () => {
    putSets([ME]);
    const r = render(<JiaCard event="chuxing" />);
    open(r.container);
    fireEvent.click(screen.getAllByRole('button', { name: '＋ 再加一套' }).at(-1)!);
    fireEvent.click(screen.getByRole('button', { name: '子女' }));
    expect((screen.getByLabelText('称呼') as HTMLInputElement).value).toBe('');
    expect(screen.getByLabelText('孩子的生日（建议填）')).toBeTruthy(); // 第八轮 D15：「子女」套叫「孩子」
    fireEvent.click(screen.getByRole('button', { name: '准备结婚' }));
    expect((screen.getByLabelText('新郎的称呼') as HTMLInputElement).value).toBe('');
    expect(screen.getByLabelText('新郎的生日（建议填）')).toBeTruthy();
  });
  it('D-09：宝宝的事还没填孩子，我家卡只指路，不再和「宝宝哪天出生？」说同一段', () => {
    putSets([ME]);
    const r = render(<JiaCard need="kid" event="manyue" />);
    expect(r.container.querySelector('summary')!.textContent).toContain('点这里加孩子的生日（还没出生的填预产期）');
    expect(r.container.querySelector('summary')!.textContent).not.toContain('下面先按通用结论挑');
  });
  it('D-07、D-08、D-12、D-11：年份不对说不对；另一处点名缺什么；再加一套写朋友；展开后不写「点开」', () => {
    putSets([{ name: '我', single: true, birth: '1990-01-01', elders: [{ name: '奶奶', year: 1950 }] }]);
    const r = render(<JiaCard event="kaiye" />);
    open(r.container);
    fireEvent.click(screen.getByRole('button', { name: '＋ 加一处' }));
    fireEvent.change(screen.getByLabelText('地方名称'), { target: { value: '表姐奶茶店' } });
    expect(r.container.textContent).toContain('还差：「表姐奶茶店」的大门朝向');
    // 「还差」先说；补齐另一处后，年份不对的放在「请核对」里说
    fireEvent.click(screen.getByRole('button', { name: '删去这一处' }));
    fireEvent.change(screen.getByLabelText('长辈的出生年（四位数字）'), { target: { value: '2099' } });
    expect(r.container.textContent).toMatch(/长辈的出生年要在 1901 到 \d{4} 年之间/);
    expect(r.container.textContent).not.toContain('（不填就点「删去这一位」）');
    expect(screen.getAllByRole('button', { name: '＋ 再加一套' }).length).toBeGreaterThan(0);
    expect(screen.getByText(byText(/^(?:可以帮爸妈、子女、朋友、客户各存一套|先保存这一套，才能再加一套)。$/))).toBeTruthy(); // 没保存时说先保存，保存了说能帮谁存 // 复审 g2-61（创始人 2026-12-21）：说明挪到按钮下小字
    // 第十一轮 r40-6：家有孕妇、孩子放第一层；折叠标题不写「点开」
    expect(screen.getByRole('checkbox', { name: /^家有孕妇/ }).closest('details')).toBe(r.container.querySelector('details.alm-jia'));
  });
  it('D-10、D-27：卡片展开时只有下面一个「再加一套」；新加一套时不留上一套的「已保存」', () => {
    putSets([ME, { name: '爸妈家', birth: '1966-05-01' }]);
    const r = render(<JiaCard event="chuxing" />);
    const card = r.container.querySelector('details.alm-jia') as HTMLDetailsElement;
    expect(screen.getAllByRole('button', { name: /再加一套/ }).length).toBe(2); // 收起时切换行一个（下面那个在折叠里）
    card.open = true;
    fireEvent(card, new Event('toggle'));
    expect(screen.getAllByRole('button', { name: /再加一套/ }).length).toBe(1);
    // 先存一次（「已保存」亮 4 秒），马上点「再加一套」
    fireEvent.change(screen.getByLabelText('称呼'), { target: { value: '小周' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(r.container.querySelector('summary [role=status]')!.textContent).toBe('已保存');
    fireEvent.click(screen.getAllByRole('button', { name: '＋ 再加一套' }).at(-1)!);
    expect(r.container.querySelector('summary')!.textContent).toContain('填好点「保存」才会加上这一套');
    expect(r.container.querySelector('summary [role=status]')!.textContent).toBe('');
  });
});

describe('D-01 setWho 不变（今日「按「爸妈家」另算」照旧）', () => {
  it('家庭套写套名，一个人写称呼或你', () => {
    expect(setWho({ name: '爸妈家' })).toBe('爸妈家'); // 第九轮 D5（x13-R2、v14-T2）：套名不带引号进句子；自己那套叫「我家」
    expect(setWho({ name: '我家' })).toBe('我家');
    expect(setWho({ single: true })).toBe('你');
  });
});
