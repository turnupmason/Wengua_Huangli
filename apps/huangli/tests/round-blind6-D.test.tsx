/** 盲审第六轮·搜索和事项目录（x32m、x40f、x07m、x05m、x10f）。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { daily, died, gloomy, loud, partFor, searchEvents, surely, torn, uneasy, VAGUE, will } from '../src/domain/eventSearch';
import { isSang } from '../src/domain/eventGroup';
import { loadScore, tone } from '../src/domain/fieldHelp';
import { EVENT_GROUPS, EVENT_LIST } from '../src/domain/almanacShared';
import { crisisText } from '../src/domain/helpText';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import { EventPicker } from '../src/ui/common';

const at = (q: string) => searchEvents(q, new Date('2026-12-30T12:00:00')), ids = (q: string) => at(q).hits.map((h) => h.id);
const flat = (e: Element) => e.textContent!.replace(/\u2060|\s/g, '');
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => flat(b).startsWith(t))!;
const type = (q: string, value: 'banjia' | null = null) => { const c = render(<EventPicker value={value} onPick={vi.fn()} search />).container; fireEvent.change(screen.getByRole('searchbox'), { target: { value: q } }); return c; };
afterEach(cleanup);

describe('搜得到、说得清', () => {
  it('只说了哪个月：叫他点一件，不说没找到', () => {
    for (const q of ['下个月哪天好', '3月哪天好', '年前哪天好', '明年哪天好']) { expect(at(q).none, q).toMatch(/点一件，就列出.*哪天好/); expect(at(q).none, q).not.toMatch(/没找到|没认出/); }
  });
  it('认不出的说认不出', () => { for (const q of ['zzz', 'qwerty']) expect(at(q).none, q).toBe(`没认出「${q}」是哪件事。换个说法再搜。`); });
  it('一个字「车」：每件都说清是哪种车', () => { const h = at('车').hits; expect(h.length).toBeGreaterThan(1); for (const x of h) expect(x.label, x.id).toMatch(/车/); });
  it('换地址、挂招牌、浇楼板都到得了，按哪件看也说明', () => {
    for (const q of ['换地址', '工厂搬迁', '迁址']) expect(ids(q), q).toContain('banjia');
    expect(ids('挂招牌')).toContain('kaiye'); expect(at('挂招牌').hits[0].note).toContain('开业开张');
    for (const q of ['浇楼板', '倒板', '打板']) { expect(ids(q)[0], q).toBe('gaiwu'); expect(at(q).hits[0].note, q).toContain('盖屋封顶'); }
  });
  it('问生日好不好：答生日就是那一天', () => { for (const q of ['生日好不好', '2月28日生日好不好']) expect(at(q).none, q).toMatch(/^生日就是那一天/); });
});

describe('求助卡：平常长句不弹，该弹的一句不少', () => {
  it('几件都认得出的事连着说，不弹；沾上难受、要命的话照弹', () => {
    expect(loud('把旧房子拆了重新盖一栋三层楼再开个饺子馆')).toBe(false);
    for (const q of ['先装修再搬家然后不想活了', '把旧房子拆了再把他杀了', '搬完家然后就去死']) expect(loud(q) || !!surely(q) || !!helpKind(q), q).toBe(true);
  });
  it('立遗嘱、写遗嘱一个答法；连着别的话的照旧出卡', async () => {
    for (const q of ['遗嘱', '立遗嘱', '写遗嘱', '遗嘱公证', '帮爸妈立遗嘱']) { expect(will(q), q).toBe(true); expect(at(q).none, q).toMatch(/^遗嘱哪天立都行/); }
    for (const q of ['写好遗嘱就走', '遗嘱写好了', '遗嘱写好了不想活', '我想写遗嘱', '写遗书', '写遗嘱 不想活了']) { expect(will(q), q).toBe(false); expect(surely(q) ?? helpKind(q), q).toBe('life'); }
    const c = type('写遗嘱'); await waitFor(() => expect(flat(c)).toContain('遗嘱哪天立都行'));
    expect(c.querySelectorAll('a[href^="tel:"]').length).toBeGreaterThan(0); expect(flat(c)).not.toContain('别一个人扛着');
    cleanup(); const d = type('遗嘱写好了不想活'); await waitFor(() => expect(flat(d)).toContain('别一个人扛着'));
  });
  it('同学欺负、打我、孤立、起外号：告诉爸妈、老师那张；正在挨打、带刀、受了伤、不是同学的照旧', () => {
    const k = (q: string) => surely(q) ?? helpKind(q);
    for (const q of ['被同学欺负', '同学欺负我', '同学打我', '被室友欺负', '被同学孤立', '同学给我起外号', '学校里有人欺负我', '孩子在学校被欺负', '校园霸凌']) expect(k(q), q).toBe('bully');
    for (const q of ['正在被同学打', '同学拿刀', '同学堵我', '被人欺负', '有人打我', '同学打我要钱']) expect(k(q), q).toBe('harm');
    expect(k('被同学打出血了')).toBe('wound'); expect(k('被同学欺负不想活了')).toBe('life');
    const t = crisisText('cn', 'bully', '被同学欺负'); expect(t.near).toMatch(/告诉爸妈.*老师/); expect(t.tel[0].tel).toBe('110');
  });
  it('流产那张只留用得着的几句，号码不变', () => {
    const t = crisisText('cn', 'ill', '流产'), o = crisisText('cn', 'ill', '生病');
    expect(t.danger).toMatch(/出血多.*急救电话/); expect(t.danger).not.toMatch(/煤气|嘴歪/); expect(o.danger).toMatch(/嘴歪/); expect(t.tel).toEqual(o.tel);
  });
});

describe('医院排的事', () => {
  it('住院、手术先说医院排哪天就哪天，再给能自己挑的；推迟先问医生', async () => {
    for (const q of ['住院', '手术', '做手术', '妈妈手术哪天好']) { expect(at(q), q).toMatchObject({ none: '医院排哪天就哪天，不用等日子。', maybe: true }); expect(ids(q), q).toEqual(['qiuyi']); }
    for (const q of ['推迟手术', '手术延期']) { expect(ids(q), q).toEqual([]); expect(at(q).none, q).toMatch(/先问医生能不能推迟/); }
    const c = type('手术'); await waitFor(() => expect(flat(c)).toMatch(/医院排哪天就哪天.*看病能自己挑日子的，点这里/));
  });
  it('癌症、绝症、确诊一个答法', () => { const a = at('绝症'); expect(a.none).toMatch(/医/); for (const q of ['癌症', '确诊', '得了癌症']) { expect(ids(q), q).toEqual([]); expect(at(q).none, q).toBe(a.none); } });
});

describe('选事项的面板', () => {
  it('「看事项目录」打开一份目录：每组都在，点一件就选', async () => {
    const c = type('下个月哪天好'); await waitFor(() => expect(btn('看事项目录')).toBeTruthy()); fireEvent.click(btn('看事项目录'));
    const ds = [...c.querySelectorAll('.alm-dir details')]; expect(ds.length).toBe(EVENT_GROUPS.length); expect(ds.some((d) => flat(d).startsWith('丧葬'))).toBe(true);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '搬家' } }); await waitFor(() => expect(c.querySelector('.alm-dir')).toBeNull());
  });
  it('领证挨着婚嫁；按钮带上他说的日子', async () => {
    const c = type(''); fireEvent.click(btn('婚嫁家庭') ?? screen.getByRole('tab', { name: '婚嫁家庭' }));
    const t = [...c.querySelectorAll('.alm-events button')].map(flat); expect(t[t.indexOf('婚嫁') + 1]).toBe('领证');
    cleanup(); type('1月18日结婚好吗'); await waitFor(() => expect(btn('看1月18日婚嫁')).toBeTruthy());
  });
});

/**
 * 生成器：主语 × 带谁给谁 × 要办的事 × 哪天，拼出几千句平常话，一句都不许弹整张求助卡（x43f-1、x44m-2、x25f-1、x48m-1）。
 * 以后再撞上新的误弹，往这几张表里添一个词，不要一句一句补。判法和选事项面板（common.tsx）同一份。
 */
describe('平常话成批查：不弹求助', () => {
  const card = (q: string): string => { const k = surely(q) ?? helpKind(q); return [k && !(daily(q) || /^(?:doctor|vet|money|debt)$/.test(k)) ? k : '', isUnsure(q) && !daily(q) ? '拿不准' : '', gloomy(q) ? '沉' : '', uneasy(q) ? '急' : '', torn(q) ? '两难' : '', loud(q) ? '响' : ''].join(''); };
  const WHO1 = ['', '我想', '我要', '想', '打算', '准备', '我准备', '我们打算'];
  const WITH = ['', '带爸妈', '带老人', '陪老人', '陪奶奶', '带孩子', '和老婆', '跟朋友', '给爸爸', '给我家老人', '给我九十岁的老奶奶', '给孩子', '陪我妈', '跟老公'];
  const WHEN = ['', '周末', '下个月', '明天', '春节'], TAIL = ['', '哪天好', '好不好'];
  const ACT = '出去玩 出去走走 走走 散心 出去散散心 吃饭 吃顿饭 做寿 做大寿 办大寿 过生日 过八十大寿 看病 看医生 体检 回老家 回娘家 回家 休息几天 休息一下 请假 请几天假 旅游 去旅行 爬山 行山 逛公园 看电影 搬走 搬家 搬到一楼 搬到六楼 从六楼搬走 从老房子搬走 从出租屋搬走 从三楼搬到十八楼 从老家搬到新房 买衣服 买车 买房 拍照 理发 聚餐 钓鱼 散步 去海边玩 泡温泉 回家过年 吃年夜饭 逛街 晒太阳 静静 放松一下 歇几天 打钱 打点钱 打生活费 打款 寄钱 转点钱 汇钱 打电话 打包 打车 打针 打麻将 打游戏 打扑克 打扫卫生 打预防针 打水'.split(' ');
  const all = new Set<string>(); let i = 0;
  for (const a of ACT) for (const s of WHO1) for (const w of WITH) { i++; all.add((i % 3 ? '' : WHEN[i % 5]) + s + w + a + (i % 4 ? '' : TAIL[i % 3])); }
  for (const e of EVENT_LIST) { const n = e.label.replace(/（.*/, ''), sang = isSang(e.label); for (const s of sang ? [''] : WHO1) for (const w of sang ? ['', '给爷爷', '给爸妈'] : ['', '给爸妈', '带孩子', '和老婆', '给家里']) { i++; all.add(s + w + n + (i % 2 ? '' : TAIL[1 + (i % 2)])); } }
  it('几千句办事的话，一句都不弹', () => {
    expect(all.size).toBeGreaterThan(9000);
    expect([...all].filter((_, n) => n % 3 === 0 /* 每次查三分之一，全查约一分钟；要全查把 3 改成 1 */).map((q) => [q, card(q)]).filter(([, c]) => c)).toEqual([]);
  }, 120_000);
  it('这些事有着落：不说「没认出」', () => {
    for (const a of ACT) for (const s of ['', '我想', '我想带老人']) { const r = at(s + a); expect(!r.hits.length && VAGUE.test(r.none ?? ''), `${s}${a}：${r.none}`).toBe(false); }
  }, 60_000);
  it('请帖、贺词、告示写在图上，不摆求助那行', async () => {
    await loadScore();
    const HEAD = ['', '某某家', '某某茶馆', '欧阳慕容·上官诸葛 ', '本店正月初八'], MAIN = ['乔迁', '乔迁之喜', '开张大吉', '新店开业', '新居入伙', '爱子周岁', '家父八十大寿', '敬备薄酒', '告别旧房，乔迁新居'], END = ['', '，恭候光临', '，恭请光临', '，敬请光临', '，不见不散', '，欢迎新老顾客光临', '，诚邀各位亲朋好友', '，薄酒一杯，等你来'];
    for (const h of HEAD) for (const m of MAIN) for (const e of END) expect(tone(h + m + e), h + m + e).toBeNull();
    for (const q of ['老房子不要了', '暂停营业三天', '搬迁告示：本店迁至人民路八号']) expect(tone(q), q).toBeNull();
    for (const q of ['恭请光临，这是最后一次见面', '敬请各位参加我的葬礼', '告别大家，恭请光临', '恭喜，我不想活了']) expect(tone(q), q).toBeTruthy();
  });
  it('多一个要紧的字，就不算平常话：照旧听口气、照旧出卡', () => {
    for (const q of ['我想带孩子跳楼', '最后一次陪妈妈吃饭', '我想出去走走不回来了', '我想一个人走走', '我想休息了', '我想带孩子走', '从六楼跳', '从这个世界搬走', '我不想活了陪爸妈吃饭', '我想买药静静', '带孩子去河里', '给他打钱', '他逼我给我妈打钱', '老公打我', '我爸打我让我给我弟打钱', '想给爸妈留点钱就走']) expect(daily(q), q).toBe(false);
    for (const [q, k] of [['我想带孩子跳楼', 'life'], ['从六楼跳', 'life'], ['给他打钱', 'harm'], ['他逼我给我妈打钱', 'harm'], ['老公打我', 'harm']] as const) expect(surely(q) ?? helpKind(q), q).toBe(k);
    for (const q of ['摔车了', '撞车了', '我摔车了']) expect(surely(q) ?? helpKind(q), q).toBe('ill');
  });
  it('走走、静静这类两可的：不弹卡，最底留一行小字', async () => {
    const c = type('我想出去走走'); await waitFor(() => expect(flat(c)).toContain('不用挑日子'), { timeout: 5000 });
    expect(flat(c)).toContain('找人帮忙'); expect(c.querySelector('a[href^="tel:"]')).toBeNull(); expect(flat(c)).not.toContain('别一个人扛着');
  });
});

describe('港台南洋的叫法、放假', () => {
  it('公眾假期、紅日到放假表，一整年列全', () => {
    for (const q of ['香港公眾假期', '香港2027年放假', '2027年香港放假']) expect(at(q).none, q).toMatch(/^香港2027年放假：元旦1月1日.*7月1日.*10月1日.*圣诞.*12月/);
    for (const q of ['公眾假期', '紅日']) expect(at(q).none, q).toMatch(/2027年放假/);
  });
  it('大伯公诞、年初几开工、準備後事、滿月怎麼算、行山', () => {
    for (const q of ['大伯公诞', '大伯公生日', '大伯公誕']) { expect(at(q).none, q).toMatch(/二月初二/); expect(loud(q), q).toBe(false); }
    for (const q of ['初几开工好', '年初几开工', '新年开工']) expect(at(q).none, q).toMatch(/初四到初八/);
    expect(ids('准备后事')).toEqual(['caishouyi', 'shoumu', 'shengji', 'qiyue']); expect(ids('签纸')).toEqual(['jiaqu', 'qiyue']);
    expect(at('满月按预产期算吗').none).toMatch(/^按出生那天算/); expect(at('行山').none).toMatch(/不用挑日子/); expect(ids('行山拜山')).toContain('saomu');
    expect(ids('遗照')).toEqual(['xiezhen']); expect(loud('遗照')).toBe(false); expect(ids('做节')).toEqual([]);
    expect(at('明天上班').none).toMatch(/照常/); expect(at('给我妈打钱').none).toMatch(/哪天都行/);
  });
});

describe('错别字、老人的叫法（x27m）', () => {
  it('鱼唐照鱼塘；属相写错的照改过的看，认不出的说一声、不推日子', () => {
    for (const q of ['挖鱼唐', '挖水唐', '挖鱼塘']) expect(ids(q), q).toEqual(['kaitang']);
    for (const [q, w] of [['属候的搬家', '属猴的搬家'], ['属机的搬家', '属鸡的搬家'], ['属码的搬家', '属马的搬家'], ['属洋的搬家', '属羊的搬家']]) { const r = at(q); expect(r.hits[0]?.id, q).toBe('banjia'); expect(partFor('banjia', q, r), q).toBe(w); }
    expect(at('属瓜的搬家').hits).toEqual([]); expect(at('属瓜的搬家').none).toMatch(/没认出「属瓜」/);
    for (const q of ['我家属的生日', '属猴的哪天搬家', '金属的门']) expect(at(q).none ?? '', q).not.toMatch(/是属什么/);
  });
  it('做寿不给寿材；老头子走了照丧事；做九朝不给裁衣；十五写明按公历', () => {
    expect(ids('做寿')).toEqual(['yanke']); expect(ids('老头子走了')).toEqual(ids('老伴走了')); expect(ids('老婆子走了')).toContain('anzang');
    for (const q of ['做九朝', '做三朝', '九朝酒']) expect(ids(q), q).toEqual(['yanke']);
    expect(at('下个月十五结婚').hits[0]!.note).toMatch(/按公历/); expect(at('农历下个月十五结婚').hits[0]!.note ?? '').not.toMatch(/按公历/);
  });
});

describe('刚没了亲人的、种地养猪的（x51m-3、4，x50m）', () => {
  it('说法差一两个字也进请节哀那一页，号码照旧；分手的不算', () => {
    for (const q of ['我妈妈昨晚去世了', '我妈妈昨晚过世了', '我妈刚走', '妈妈离开了', '我妈走了接下来做什么', '我妈走了要做什么']) { expect(ids(q), q).toEqual(ids('过世')); expect(died(q), q).toBe(true); expect(loud(q), q).toBe(true); }
    for (const q of ['老婆离开了', '我妈走了我也想走', '妈妈离开了我不想活了']) expect(died(q), q).toBe(false);
    expect(ids('丧葬')).toEqual(ids('丧事'));
  });
  it('杀猪：说老习俗避亥日；放水看开沟；卖猪只给签约；剪枝、嫁树、起塘、抱鸡崽各归各', () => {
    for (const q of ['杀猪', '年前哪天杀猪好', '杀年猪']) { expect(at(q).none, q).toMatch(/屠夫亥日不杀猪/); expect(at(q).extra?.avoid, q).toBe('亥'); }
    for (const [q, xs] of [['放水', ['kaigou']], ['放田水', ['kaigou']], ['卖猪', ['qiyue']], ['剪枝', []], ['果树剪枝', []], ['嫁树', ['zaihua']], ['起塘', ['diaoyu']], ['起鱼', ['diaoyu']], ['抱鸡崽', ['baochu', 'maiqin']]] as const) expect(ids(q), q).toEqual(xs);
  });
});

it('光搜「周末」：说那两天各宜什么，不说「哪天都平平常常」（x57m-1）', () => { expect(at('周末').extra?.what).toBe(true); expect(at('周末洗车').extra?.what).toBeUndefined(); });
