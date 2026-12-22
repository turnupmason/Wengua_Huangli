/**
 * 第八轮修复组 D（today）：今日页、「我家」、海外、繁体、U 批（D1–D15、U1–U11 本组各条，D-0035 F20、F21、F22、F24、F38、F39、F49）。
 * 每条照报告的复现写成断言；页面上的（看不看得见、改前改后截图）见 scratchpad round8/today/r.cjs。
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leafOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { cityName, cityZones, type ZiliaoHour } from '../src/domain/almanacShared';
import { farPickSay, todayHoursPick, todayShareText } from '../src/domain/share';
import { leafSummary, leafTags, smallSay } from '../src/domain/plain';
import { holidayLine, holidayOf, holidayShort } from '../src/domain/holidays';
import { ownNamesIn, toFan } from '../src/domain/fanti';
import { MON_CN } from '../src/domain/xiaoliuren';
import { sayLite } from '../src/domain/say';
import { yongziHints } from '../src/domain/qiming';
import { kidsFor } from '../src/services/pickArgs';
import { aliasOf } from '../src/services/jia';
import { chongSay, noChongWho, spouseChong } from '../src/ui/common';
import { clockSay, jieHoursSay, pastRecommendations } from '../src/ui/TodayView';

const h = (zhi: string, verdict: ZiliaoHour['verdict'], notes: string[] = []) => ({ zhi, range: '', dao: '', huang: true, verdict, yiBy: [], jiBy: [], yi: '', good: [], bad: [], notes, ref: [], other: [] }) as ZiliaoHour;
const css = (f: string) => readFileSync(`src/${f}`, 'utf8'); // vitest 在 apps/huangli 下跑

describe('D1 常看下面的提示句手机上看不见', () => {
  it('手机上只藏第一行「今天常看」，不再藏 .today-hero 里所有 p 的 span（tidy 包的提示句）', () => {
    expect(css('app.css')).not.toMatch(/\.today-hero p span \{ display: none/);
    expect(css('app.css')).toMatch(/\.today-hero > p:first-child span \{ display: none/);
    expect(css('redesign.css')).not.toMatch(/\.app \.today-hero > p \{ display: none/);
  });
  it('冲到夫妻一位：「冲李建国（属猴）；他去办的」', () => {
    const jia = { birth: '1980-08-08', nvBirth: '1982-10-10', nanName: '李建国', nvName: '王丽', lead: '丈夫' as const };
    expect(spouseChong(jia, leafOf('2026-12-18'), '2026-12-18')).toBe('冲李建国（属猴）；他去办的');
  });
});

describe('D2 首屏好时辰挑法', () => {
  it('白天先按等级挑（白天没有大吉，推白天的次吉，不推夜里的大吉）', () => {
    const hs = [h('子', '大吉'), h('丑', '大吉'), h('辰', '次吉'), h('酉', '次吉'), h('午', '凶')];
    expect(todayHoursPick(hs).pick.map((x) => x.zhi)).toEqual(['辰', '酉']);
    expect(todayHoursPick([h('子', '大吉'), h('午', '凶')]).pick.map((x) => x.zhi)).toEqual(['子']);
  });
  it('子时是前一天 23–1 点：过了 1 点就算已过', () => {
    expect(pastRecommendations([{ zhi: '子' }, { zhi: '辰' }], 0)).toEqual([]);
    expect(pastRecommendations([{ zhi: '子' }, { zhi: '辰' }], 8)).toEqual([{ zhi: '子' }]);
  });
  it('避开栏连着的时辰带「冲丈夫」也并成一段', () => {
    expect(clockSay(['申', '酉', '戌', '亥'], new Set(), (z) => (z === '戌' ? '冲丈夫' : ''))).toEqual(['申时、酉时、戌时、亥时（15–23 点，下午到夜里；戌时冲丈夫）']); // 第十轮复测 p37-N1：时辰不连写 // 第九轮 RF5（D-0037 追加）：时辰一律带时段词、时辰在前
    expect(clockSay(['戌'], new Set(), () => '冲丈夫')).toEqual(['戌时（19–21 点，晚上，冲丈夫）']);
  });
  it('首屏不说「出远门另看下面」', () => {
    expect(farPickSay([{ zhi: '未' }], ['未'], true)).toBe('，出远门的时辰见下');
  });
});

describe('D3、F20 交节当天', () => {
  it('首屏先说结论「今天白天没有推荐的时辰（22:10 才交小寒）」', () => {
    const hours = todayZiliao('2027-01-05').hours;
    expect(jieHoursSay(hours)).toBe('今天白天没有推荐的时辰（22:10 才交小寒）');
  });
  it('「交节以前按上个月算这天犯月破」加停顿', () => {
    expect(sayLite('交节以前按上个月算这天犯月破（破日）')).toBe('交节以前按上个月算，这天犯月破（破日）');
  });
});

describe('D6、F21 冲不冲一句', () => {
  it('主事的人属相相冲（不是正冲）：不说「留意即可」，说主事的事这天不太合适；不主事的照旧', () => {
    expect(chongSay([{ name: '妈妈', zheng: false }], '羊', '这天', [], true)).toBe('这天冲妈妈（属羊）：妈妈主事的事这天不太合适');
    expect(chongSay([{ name: '你', zheng: false }], '羊', '这天')).toBe('这天冲你（属羊）：你办的大事这天不太合适');
    expect(chongSay([{ name: '爸爸', zheng: false }], '羊', '这天', ['爸爸'])).toBe('这天冲爸爸（属羊）：不是正冲，当天留意即可');
  });
  it('几个人的套不说「『我们家』的人」', () => {
    expect(noChongWho({ name: '我们家', birth: '1990-01-10', nvBirth: '1992-02-20', lead: '丈夫' })).toBe('家里人');
  });
});

describe('D7 总评小事说法', () => {
  it('月忌日小事全不宜：说逢的是什么（月破），不说「另有原因」', () => {
    const all = { titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' } as const;
    expect(smallSay(all, { yueji: true, why: '月破' })).toBe('小事因为月破也不宜；真有病照常看医生'); // 第九轮 D3（z12-T4）：前半句已说「大事逢月忌别办」
    expect(smallSay(all, { yueji: true })).not.toMatch(/另有原因/);
  });
  it('杨公忌小事不宜：说是别的古书另说的', () => {
    expect(smallSay({ titou: '凶', muyu: '平', qiuyi: '平', kaoshi: '平' }, { yang: true })).toMatch(/理发另有老书说这天不宜/); // 第八轮三 today#6：不再「别的古书另说」
  });
});

describe('D8、F22 冲本人那天宜栏只剩宝宝、丧事', () => {
  it('总评说「今天冲Kelly，没有特别宜Kelly办的事」，不说「但宜满月酒」', () => {
    const tiers = { manyue: '次吉', bairi: '次吉', zuolan: '次吉', rulian: '次吉', chubin: '次吉', titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' } as const;
    const s = leafSummary('黑道', ['满月酒', '百日宴', '小儿学坐', '入殓', '出殡（移柩）'], ['搬家入宅'], '今天', tiers, [], { me: 'Kelly' });
    expect(s.text).toMatch(/^总的来说：今天冲Kelly，没有特别宜Kelly办的事/);
    expect(s.text).not.toMatch(/宜满月酒/);
  });
});

describe('D9 今日页标签', () => {
  it('黄道日宜少忌多统一「能办的事不多」；黑道日宜的几件照办和建除合成一枚', () => {
    const many = Array.from({ length: 20 }, (_, i) => `忌${i}`);
    expect(leafTags({ huangHei: '黄道', jianchu: '满', yi: ['认亲结拜'], ji: ['开业开张', '出行远行', ...many] }).map((t) => t.text).join('|')).not.toMatch(/宜少忌多/);
    expect(leafTags({ huangHei: '黑道', jianchu: '满', yi: ['开业开张'], ji: ['搬家入宅'] })).toEqual([{ text: '黑道日、满日：宜的几件照办', good: null }]);
  });
  it('分享逢归忌：「出远门：逢归忌，这天出门可以，回家、回程的另挑一天」（第九轮 S4：单独一行，非今天不说「今天」）', () => {
    const leaf = leafOf('2026-12-18');
    const t = todayShareText({ ...leaf, yi: [...leaf.yi, '出行远行'] }, undefined, undefined, false, undefined, { wg: '归忌' });
    expect(t).toContain('出远门：逢归忌，这天出门可以，回家、回程的另挑一天');
    expect(todayShareText({ ...leaf, yi: [...leaf.yi, '出行远行'] }, undefined, undefined, false, undefined, { wg: '归忌', clock: { day: '2026-12-18', h: 9 } })).toContain('今天出门可以');
  });
});

describe('D11 办事地时区下拉', () => {
  it('只列中文常用城市，没有英文；没收录的时区不露英文', () => {
    expect(cityZones().length).toBeLessThan(60);
    expect(cityZones().map(cityName).filter((x) => /[A-Za-z]/.test(x))).toEqual([]);
    expect(cityName('Africa/Abidjan')).toBe('当地');
  });
});

describe('D13 台湾假日', () => {
  it('和平纪念日当天写名字；补假写「补假」；连假里的周末写「连假」', () => {
    expect(holidayOf('2027-02-28', 'tw')?.name).toBe('和平纪念日');
    expect(holidayOf('2027-02-27', 'tw')?.name).toBe('和平纪念日连假');
    expect(holidayOf('2027-03-01', 'tw')?.name).toBe('和平纪念日补假');
    expect(holidayShort(holidayOf('2027-02-27', 'tw')!)).toBe('连假');
    expect(holidayShort(holidayOf('2027-03-01', 'tw')!)).toBe('补假');
    expect(holidayShort(holidayOf('2027-02-28', 'tw')!)).toBe('和平');
    expect(holidayLine(holidayOf('2027-03-01', 'tw')!, 'tw')).toBe('和平纪念日补假，放假');
    expect(holidayOf('2026-12-26', 'tw')?.name).toBe('行宪纪念日连假');
  });
});

describe('D14 繁体', () => {
  it('孩子没填称呼存的「宝宝」照常转繁体；「庙里」转「廟裡」', () => {
    const raw = JSON.stringify({ sets: [{ name: '我们家', kids: [{ name: '宝宝', birth: '2027-06-20' }, { name: '乐乐', birth: '2024-01-01' }] }] });
    expect(ownNamesIn(raw, null)).toEqual(['乐乐']);
    expect(toFan('专门挑日子去庙里许愿')).toContain('廟裡');
  });
});

describe('D15 我家资料', () => {
  it('满月酒、百日宴、剃胎头「为谁办」不列成年的孩子', () => {
    const jia = { kids: [{ name: '阿哲', birth: '1998-05-05' }, { name: '二宝', birth: '2027-04-10' }] };
    expect(kidsFor(jia, 'manyue', '2026-12-18').map((k) => k.name)).toEqual(['二宝']);
  });
  it('预设「客户」「朋友」「子女」没填称呼时叫「这位客户」「这位朋友」「孩子」', () => {
    expect(aliasOf('客户')).toBe('这位客户');
    expect(aliasOf('朋友')).toBe('这位朋友');
    expect(aliasOf('子女')).toBe('孩子');
    expect(aliasOf('姐姐家')).toBe('姐姐');
  });
});

describe('F39 简体农历月名', () => {
  it('小六壬、神诞的月名表简体写冬月、腊月，和今日页同一叫法', () => {
    expect(`${MON_CN[10]}月`).toBe('冬月');
    expect(`${MON_CN[11]}月`).toBe('腊月');
    expect(toFan('农历冬月初八')).toBe('農曆十一月初八');
  });
});

describe('U10 起名用字提示不重复', () => {
  it('同一个繁体字在姓名里出现两次，只说一次', () => {
    const lib = { get: (c: string) => ({ z: c === '蘇' ? '苏' : c }), isFan: (c: string) => c === '蘇' } as never;
    const out = yongziHints('蘇', '蘇蘇', '男', lib, new Set(), { male_frequency: { top50_double: [], top50_single: [] }, chars: [] });
    expect(out.filter((x) => x.includes('「蘇」是繁体字'))).toHaveLength(1);
  });
});

describe('U11 官网不插隐形字符', () => {
  it('介绍页段尾不断行改用 span，不再插 U+2060', () => {
    const site = readFileSync('../../site/huangli/index.html', 'utf8');
    expect(site).not.toMatch(/\$1\\u2060/);
    expect(site).toContain('keepTailUndo');
  });
});
