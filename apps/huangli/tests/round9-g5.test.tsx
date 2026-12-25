/**
 * 第九轮修复组 5（推算、典籍、搜索）：T1 解梦配句、T2 古书论日、T3 哪年哪月动工、T4 免费说明、T5 合婚、T6 坐向／文昌、T7 推算其他、T8 典籍、T9 选日子搜索。
 */
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { markToolTried, trialNote } from '../src/domain/dianji';
import { dongScore } from '../src/ui/dianji/Tools';
import { guiyueOf } from '../src/ui/dianji/tools/HehunTool';
import { wrapRows } from '../src/ui/dianji/toolShare';
import { donggongOf } from '../server/donggong';
import { searchEvents } from '../src/domain/eventSearch';
import { LEFT, LOOSE, dreamHeadline, dreamLead, matchDream, matchZhougong, zgPlain, type ZhougongEntry } from '../src/domain/dream';
import { dreamThemes, themeTitle } from '../src/domain/dreamPlain';
import { oldSay } from './oldSay';
import { dreamIndex } from '../server/knowledge';
import { cleanDoc } from '../src/domain/dianjiClean';
import { hehun, type HehunTables } from '../src/domain/hehun';
import type { BookEntry } from '../src/domain/bookDay';
import { toolsSrc } from './toolsSrc';

const DOCS = path.resolve('../../docs');
const json = (f: string) => JSON.parse(readFileSync(path.join(DOCS, 'sources/data', f), 'utf8'));

describe('T4 免费推算刚算完', () => {
  it('刚算完：说「今天随便改」，不说已经用完；过了那天才说用完、下面是最后那次（D-0038 第 3 条改了说法）', () => {
    for (const id of ['xiufang', 'menshui', 'hehun', 'anzao', 'zuoxiang']) {
      markToolTried(id);
      expect(trialNote(id, false)).toMatch(/^今天随便改/);
      expect(trialNote(id, true, true)).toMatch(/已用完，下面是最后那次的结果/);
    }
    markToolTried('zuoqi');
    expect(trialNote('zuoqi', false)).toBe('每天免费，当天随便改。');
  });
});

describe('T2 古书论日', () => {
  const dong = (title: string, plain: string) => ({ book: '《董公选择日要览》', title, plain, lines: [] }) as BookEntry;
  it('董公好坏按标的等级算；「次吉」而书里又说要谨慎的算平常（z12-B1：不再「偏凶」与「次吉」并排）', () => {
    expect(dongScore(dong('二月「成」日：次吉', '董公说这天还可以，不过书里又说「终属不利，宜慎」，要谨慎。'))).toBe(0);
    expect(dongScore(dong('二月「成」日：次吉', '董公说这天还可以。'))).toBe(1);
    expect(dongScore(dong('二月「破」日：凶', '董公说这天不好。'))).toBe(-1);
    expect(dongScore(dong('二月「平」日：平', '董公说这天平常。'))).toBe(0);
  });
  it('页面一部书一行：行名是书名，不再「单书判断」标董公、注写《诹吉便览》', () => {
    const src = toolsSrc();
    expect(src).not.toContain("['单书判断'");
    expect(src).toContain("['《董公选择日要览》'");
    expect(src).toContain("['《诹吉便览》'");
  });
});

describe('T3 哪年哪月动工', () => {
  it('v12-B1：坐乾山没选兼向，2027 年不判兼向三煞，只提醒请师傅定兼向；选了兼戌辰才整年不宜', () => {
    const a = donggongOf('乾', '', undefined, 2027, 1);
    expect(a.years[0].bad.join()).not.toContain('兼向三煞');
    expect(a.years[0].notes.join()).toMatch(/坐向没定兼向.*请师傅定兼向/);
    const b = donggongOf('乾', '兼戌辰', undefined, 2027, 1);
    expect(b.years[0].bad.join()).toContain('兼向三煞');
  });
  it('年份行按逐月标记说：没过去的月份全是不宜就不说「能动」', () => {
    const src = readFileSync(path.resolve('src/ui/dianji/tools/DonggongTool.tsx'), 'utf8');
    // 第三十批：这一句收进 yearSay（页面年份行和分享、复制的文字同一句）；行为在 tests/round37-2.test.tsx 走页面核
    expect(src).toMatch(/lvs\.every\(\(l\) => l === '不宜'\) \? '剩下的月份都不宜动工'/);
    expect(src).toContain("'每个月都不宜动工，原因见下面各年'");
  });
});

describe('T9 选日子搜索（18 个词）', () => {
  const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);
  it.each([
    ['出车', ['chuxing']], ['车库', ['dongtu', 'xiuzao', 'cangku']], ['盖车库', ['dongtu', 'xiuzao', 'cangku']],
    ['剪刘海', ['titou']], ['看牙', ['qiuyi']], ['孕检', ['qiuyi']], ['暂厝', ['anzang']], ['装电脑', ['anji']],
    ['搬家公司', ['banjia']], ['饮茶', ['yanke']], ['送山', ['chubin', 'anzang']], ['刷墙', ['nibi', 'zhuangxiu']], ['换燃气灶', ['anzao']],
  ] as [string, string[]][])('%s → %j', (q, want) => expect(ids(q)).toEqual(want));
  it('日常小事、办证件、古书没有的直说', () => {
    for (const q of ['办卡', '发朋友圈', '修车', '保养车']) expect(searchEvents(q).none, q).toMatch(/日常小事，不用挑日子/);
    expect(searchEvents('新生儿上户口').none).toMatch(/办证件、跑手续，不用挑日子/);
    expect(searchEvents('新生儿上户口').hits).toEqual([]);
    for (const q of ['新生儿黄疸', '学生女装', '医生女儿']) expect(ids(q), q).not.toContain('qiusi'); // 「生儿」「生女」跨在两个词中间的，不当求子
    for (const q of ['生儿子', '想生女儿', '生男生女']) expect(ids(q), q).toEqual(['qiusi']);
    expect(searchEvents('买股票').none).toMatch(/老黄历里没有写/);
    expect(searchEvents('买股票').hits).toEqual([]);
    expect(searchEvents('做美甲').hits[0].note).toMatch(/^「美甲」一般不用挑日子/);
    expect(searchEvents('暂厝').hits[0].note).toMatch(/殡仪馆排/);
    expect(searchEvents('换燃气灶').hits[0].note).toMatch(/不必另挑日子/);
  });
  it('注册：两件给同一句说明，不出两张打架的说明', () => {
    const r = searchEvents('註冊');
    expect(r.hits.map((h) => h.id)).toEqual(['jiaqu', 'kaiye']);
    expect(new Set(r.hits.map((h) => h.note)).size).toBe(1);
  });
  it('拼音和汉字同结果（tiche＝提车）', () => {
    expect(ids('tiche')).toEqual(ids('提车'));
    expect(ids('tiche')).toEqual(['qiyue', 'chuxing']);
  });
  it('搜不到时不教「清空搜索框」', () => {
    expect(searchEvents('打游戏').none ?? '').not.toContain('清空搜索框');
    expect(searchEvents('发版').none ?? '').not.toContain('清空搜索框');
  });
});

describe('T1 解梦配句', () => {
  const ZG: ZhougongEntry[] = json('B097-zhougong.json').entries;
  const BH: Record<string, string> = json('B097-zhougong-baihua.json').baihua;
  const files = { list: async () => [], read: (p: string) => readFile(path.join(DOCS, p), 'utf8') };
  const head = async (q: string) => {
    const all = await dreamIndex(files, {});
    const zg = matchZhougong(ZG, q);
    const lead = dreamLead(zg, q);
    const west = matchDream(all, q);
    return {
      head: dreamHeadline({ lead, tai: false, close: zg.filter((e) => !LOOSE.has(e)).length, west, qingren: false, q, short: (e) => zgPlain(e, BH).replace(/^梦见[^，]+，/, '').replace(/。$/, '') }),
      lead, zg, west: west.map((d) => d.name), sum: oldSay(q),
      rows: (lead?.kind === 'mixed' ? lead.pair : zg.filter((e) => !LOOSE.has(e) && (LEFT.get(e) ?? 9) <= 1)).filter((e) => lead?.kind !== 'one' || e !== lead.e).map((e) => e.ju),
    };
  };
  // 第十轮复测 p21-N3：最大的字不说「没有对得上的整句」（软件没查到），照梦里先说到的东西说人话
  // 改前改后表：第九轮修复组 5 的验收记录 dream-table.tsv（本机 scratchpad）
  it.each([
    ['梦见自己掉牙，还流了好多血', '梦见掉牙：旧说要留意，不必当真'],
    ['梦见一条白蛇缠着我的腿', '梦见蛇绕身：会生有出息的儿子'],
    ['梦见新房漏水，拿盆接也接不住', '梦见新房：多和心事有关'],
    ['梦见工地塌方，我在下面喊人', '这个梦：多和心事有关'],
    ['梦见在健身房举铁砸到脚，然后笑了', '梦见脚：多和心事有关'],
    ['梦见天花板漏水', '梦见漏水：多和心事有关'],
    ['跌咗牙，仲流血', '梦见跌咗牙：旧说要留意，不必当真'],
    ['梦见客户送我一支笔，还请我喝茶', '梦见他人送笔：才学会有长进'],
    ['梦见下雨', '梦见下雨：多和心事有关'],
    ['梦见考试迟到，找不到考场，急得满头大汗', '梦见考试：多和心事有关'],
    ['梦见开车上高速，车灯突然坏了', '梦见开车：多和心事有关'],
    ['梦见店里来了好多客人，锅里的面全煮糊了', '梦见客人：多和心事有关'],
    ['梦见在医院值夜班，病人一直按铃，我怎么也找不到药', '梦见找不到：多和心事有关'],
    ['梦见开车掉进沟里，车灯一直亮着', '梦见开车：多和心事有关'],
    ['梦见过世的奶奶回来给我煮面线', '梦见过世的奶奶：很吉利'],
  ])('%s → %s', async (q, want) => expect((await head(q)).head).toBe(want), 60000);
  it('掉牙流血：头条不拿「齿落更生」（梦里没长出来）；白蛇：不列「蛇咬人」「蛇多」', async () => {
    expect((await head('梦见自己掉牙，还流了好多血')).rows).not.toContain('齿落更生子孙兴');
    expect((await head('梦见自己掉牙，还流了好多血')).lead?.kind).toBe('one');
    const w3 = await head('梦见自己在奶茶店里，杯子全碎了，外面下大雨，还有一条白蛇');
    expect(w3.rows.join()).not.toMatch(/蛇蛟人|蛇多/);
  }, 60000);
  it('量词、动作、成语、吃食不当梦里的东西（一半、喝、吃、线、头）', async () => {
    expect((await head('梦见装修到一半，天花板漏水')).west).not.toContain('一半');
    expect((await head('梦见客户送我一支笔，还请我喝茶')).west).not.toContain('喝');
    expect((await head('梦见下雨天去新加坡吃汤圆')).west).not.toContain('吃');
    expect((await head('梦见过世的奶奶回来给我煮面线')).west).not.toContain('线');
    expect((await head('梦见考试迟到，找不到考场，急得满头大汗')).zg).toEqual([]);
  }, 60000);
  it('病人：对不上的凶句不排第一（z8-T3）；下雨：只沾到也列出来（x18-T2）', async () => {
    const z8 = await head('梦见在医院值夜班，病人一直按铃，我怎么也找不到药');
    expect(z8.lead?.kind).toBe('some');
    const rain = await head('梦见下雨');
    expect(rain.zg.length).toBeGreaterThan(0);
    expect(rain.zg.every((e) => LOOSE.has(e))).toBe(true);
  }, 60000);
  it('v9-T4：考试和掉牙一起梦见，两样都说到（原总评的「没说到」一句已并进答案卡）', async () => {
    expect(themeTitle(dreamThemes('梦见考试找不到考场，又梦见牙掉了'))).toMatch(/考试.*掉牙/);
  }, 60000);
});

describe('T5 合婚', () => {
  const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
  it('k11-B2：婚凶年只提醒后，大利月不跳过 2027–2031', () => {
    const b = hehun({ y: 1998, m: 5, d: 20, hh: 7 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-19');
    expect(b.plan.best[0]).toMatch(/^2027年/);
  });
  it('z7-T5、z11-A4：不再「只作提醒」；v4-T5：生月相冲说清哪两个月', () => {
    const b = hehun({ y: 1998, m: 5, d: 20, hh: 7 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-19');
    const all = b.items.map((i) => `${i.text}${i.short}`).join();
    expect(all).not.toContain('只作提醒');
    expect(all).not.toContain('也有相合之处');
  });
  it('x11-B2：农历七月（鬼月）的日子认得出', () => {
    expect(guiyueOf('2027-08-25')).toBe(true);
    expect(guiyueOf('2027-02-26')).toBe(false);
  });
});

describe('T7 推算其他', () => {
  it('分享图截断不落在英文单词中间（z13-A11）', () => {
    const rows = wrapRows((s) => s.length * 10, '梦见一只橘猫在B站直播间里打call打了一整晚还不停', 120, 1);
    expect(rows[0]).not.toMatch(/[A-Za-z]…$/);
    expect(rows[0].endsWith('…')).toBe(true);
  });
  it('推算介绍卡默认收起（ios17-8）', () => {
    const src = ['DianjiView', 'ToolPage'].map((f) => readFileSync(path.resolve(`src/ui/dianji/${f}.tsx`), 'utf8')).join('');
    expect(src).toContain('<details className="dj-tintro-more">');
    expect(src).not.toContain('open={first}');
  });
});

describe('T8 典籍不露整理笔记', () => {
  it('「误字/点断」整行去掉；「本条未给」「此条未给出」整句去掉', () => {
    const t = cleanDoc('- **天德**\n  - 宜：开市\n  - 误字/点断：『开布』→开市；『立券、交易』→立券交易\n- 牙齿（p297）：牙齿：本条未给「掉牙＝亲人亡」类中国民间说法（编者注，可对照周公解梦）。\n- 牙齿｜297：牙齿脱落=失去某种能力。（注意：本书此条未给出「掉牙=亲人亡」之类中国民间说法，与周公解梦可直接形成对照）', {}, 'knowledge/minsu/x.md');
    expect(t).not.toMatch(/误字|点断|开布|立券交易|本条未给|此条未给出|形成对照/);
    expect(t).toContain('宜：开市');
  });
});
