/** D-0021 第 21–24、26 点与第 15 点前半（「我家」可跳过、夫妻都建议填、长辈与孕妇、免费冲不冲、免费试用、满月日等级）。都不改等级。 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { leafOf, teaserOf } from '../server/almanac';
import { markToolTried, toolTried } from '../src/domain/dianji';
import { chongFamily, expecting, familyGz, gzOfYear, oneSide, zhuFor, type Jia } from '../src/services/jia';
import { JiaCard, jiaSummary } from '../src/ui/JiaCard';
import { fetchLeaf } from '../src/services/api';
import { AlmanacLeaf } from '../src/ui/AlmanacLeaf';
import { whole } from './whole';

vi.mock('../src/services/api', async (orig) => ({
  ...(await orig<typeof import('../src/services/api')>()),
  fetchLeaf: vi.fn(async (d: string) => leafOf(d)),
}));

const putJia = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));

describe('长辈只填出生年，只提醒冲不冲（第 23 点）', () => {
  it('出生年推干支；长辈算进「冲到家里谁」', () => {
    expect(gzOfYear(1956)).toBe('丙申');
    expect(gzOfYear(1984)).toBe('甲子');
    const j: Jia = { single: true, birth: '1990-06-15', elders: [{ name: '妈妈', year: 1956 }] };
    expect(familyGz(j, '2026-12-08')).toEqual([['你', '庚午'], ['妈妈', '丙申']]);
    expect(chongFamily(j, '甲申', '2026-12-08')).toMatchObject([{ name: '妈妈', zheng: false }]);
    expect(chongFamily(j, '丙申', '2026-12-08')).toMatchObject([{ name: '妈妈', zheng: true }]);
    expect(jiaSummary(j)).toContain('长辈：妈妈属猴');
  });
  it('家有孕妇只认勾选', () => {
    expect(expecting({ kids: [{ name: '', birth: '2099-01-01' }] })).toBe(false);
    expect(expecting({ pregnant: true })).toBe(true);
  });
});

describe('夫妻只填一个人的生日：只按一方算（第 22、23 点）', () => {
  it('只填了妻子：按妻子算，摘要写「只按一方算」', () => {
    const j: Jia = { nvBirth: '1992-03-01', nvName: '儿媳' };
    expect(oneSide(j)).toBe(true);
    expect(zhuFor(j, 'kaiye')).toMatchObject({ gz: '壬申', who: ['儿媳', '丈夫'] });
    expect(jiaSummary(j)).toContain('只按一方算');
    expect(oneSide({ birth: '1990-06-15', nvBirth: '1992-03-01' })).toBe(false);
  });
});

describe('「我家」表单（第 21、22 点）', () => {
  beforeEach(() => localStorage.clear());
  it('只填朝向时说明已采用的资料，只提示补生日', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, shan: '乾' }] }));
    const { container } = render(<JiaCard need event="xiuzao" />);
    const summary = container.querySelector('summary')!.textContent!;
    expect(summary).toContain('已按大门朝向算');
    expect(summary).toContain('大门朝东南');
    expect(summary).toContain('还没填生日');
    expect(summary).not.toContain('没按我家算');
  });
  it('要填时不再自动摊开，提示「填了更准」', () => {
    render(<JiaCard need="birth" />);
    expect(document.querySelector('.alm-jia-must')!.textContent).toMatch(/还没按我家算，填上生日更准，点这里填/); // 整句过了 tidy，分成几小块
    expect((document.querySelector('details.alm-jia') as HTMLDetailsElement).open).toBe(false);
  });
  it('两人都是「建议填」；两人都填了要选以谁为主才能保存', () => {
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('button', { name: '已婚' }));
    // 第六轮 B-01（D-0023）：没保存前也按身份叫「丈夫的生日」，不再叫「第 1 位」
    expect(screen.getByText((_, el) => !!el?.classList.contains('alm-jia-label') && el.textContent === '丈夫的生日建议填')).toBeTruthy();
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1990-06-15' } });
    const save = () => screen.getByRole('button', { name: '保存' }) as HTMLButtonElement;
    expect(save().disabled).toBe(false); // 只填一个也能存
    fireEvent.change(document.querySelector('input[name="nvBirth"]')!, { target: { value: '1992-03-01' } });
    expect(save().disabled).toBe(true);
    expect(document.body.textContent).toContain('还差：以谁为主');
    fireEvent.click(screen.getByRole('button', { name: '以妻子为主' }));
    expect(save().disabled).toBe(false);
  });
});

describe('免费用户点某一天：只给一句冲不冲你家（第 24 点）', () => {
  beforeEach(() => localStorage.clear());
  it('取日签出错后退出忙碌态，保留重试并恢复原日', async () => {
    vi.mocked(fetchLeaf).mockRejectedValueOnce(new Error('503'));
    render(<AlmanacLeaf date="2026-12-08" free />);
    const card = screen.getByRole('article');
    expect(card.getAttribute('aria-busy')).toBe('true');
    const retry = await screen.findByRole('button', { name: '重试' });
    expect(card.getAttribute('aria-busy')).toBe('false');
    expect(card.classList.contains('is-loading')).toBe(false);
    fireEvent.click(retry);
    await waitFor(() => expect(card.querySelector('.leaf-yiji')).not.toBeNull());
    expect(card.querySelector('.leaf-day')?.textContent).toBe('8');
  });
  it('冲到长辈就点名；不冲也说一声', async () => {
    const leaf = leafOf('2026-12-08');
    const year = 1900 + [...Array(120).keys()].find((k) => gzOfYear(1900 + k)[1] === leaf.chongGanzhi[1] && 1900 + k > 1930)!;
    putJia({ single: true, birth: '1990-06-15', elders: [{ name: '爸爸', year }] });
    const { unmount } = render(<AlmanacLeaf date="2026-12-08" free />);
    expect(await screen.findByText(whole(new RegExp(`冲爸爸（属${leaf.chong}[，）]`)))).toBeTruthy(); // 第二十七批「冲煞轻重」起括号里带一句「碰上某日，相冲」，免费也写（D-0039）
    expect(screen.getByText(whole(/为什么、按你另算的宜忌和时辰，会员可看/))).toBeTruthy();
    unmount();
    putJia({ single: true, birth: '1990-06-15' });
    render(<AlmanacLeaf date="2026-12-08" free />);
    expect(await screen.findByText(whole(/不冲你。|冲你（属/))).toBeTruthy();
  });
});

describe('免费试用与满月日等级（第 26 点）', () => {
  beforeEach(() => localStorage.clear());
  it('推算每项本机记 1 次，当天不锁、过了当天才算用完（D-0038 第 3 条）', () => {
    expect(toolTried('hehun')).toBe(false);
    markToolTried('hehun');
    expect(toolTried('hehun')).toBe(false);
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ hehun: '2024-01-01' }));
    expect(toolTried('hehun')).toBe(true);
    expect(toolTried('jiemeng')).toBe(false);
  });
  it('满月、剃胎头的免费预告带上满月那天的等级；别的事不带', () => {
    const t = teaserOf('2027-01', 'manyue', undefined, '2027-01-05', { gz: '丙午' });
    expect(t.day?.date).toBe('2027-01-05');
    expect(['上吉', '次吉', '平', '凶', '大凶']).toContain(t.day?.tier);
    expect(teaserOf('2027-01', 'banjia', undefined, '2027-01-05').day).toBeUndefined();
  });
});
