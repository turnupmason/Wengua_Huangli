/**
 * fix16 E 组（第七轮修复后回归 regress9）：搜索、解梦、推算、起名、典籍、开通卡、登录框文字。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { searchEvents } from '../src/domain/eventSearch';
import { EventPicker } from '../src/ui/common';
import { markToolTried, searchHints, toolTried, trialNote } from '../src/domain/dianji';
import { termPattern, variantTable, dreamIndex } from '../server/knowledge';
import { LOOSE, matchDream, matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';
import { nameVerdict } from '../src/domain/qiming';
import { BOOK_DAY_TABLES, bookDay } from '../src/domain/bookDay';
import { hehun, type HehunTables } from '../src/domain/hehun';
import Tools, { HUN_BEST, hehunWhen, spanOf } from '../src/ui/dianji/Tools';
import { nextGzDay } from '../src/ui/dianji/Markdown';
import { PAY_NOTE } from '../src/domain/products';
import { toolsSrc } from './toolsSrc';

const DOCS = resolve(__dirname, '../../../docs');
const doc = (p: string) => readFileSync(resolve(DOCS, p), 'utf8');
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);
const note = (q: string) => searchEvents(q).hits.map((h) => h.note).filter(Boolean).join('；');
const NOW = new Date(2026, 11, 11, 10);

describe('E-01～E-04 搜一件事', () => {
  it('E-01：几点出门、几点出发给出行远行，另给今天的好时辰', () => {
    for (const q of ['几点出门', '几点出发', '几点出門']) {
      expect(ids(q), q).toEqual(['chuxing']);
      expect(searchEvents(q).link, q).toEqual({ href: '#/today', label: '看今天的好时辰' });
    }
    expect(searchEvents('什么时辰').link?.label).toBe('看今天的好时辰');
  });
  it('E-02、E-03k：读屏状态把另列的链接算进去；给了相近的几件不说「没有找到」', async () => {
    render(<EventPicker value={null} onPick={() => {}} search />);
    const box = screen.getByRole('searchbox');
    fireEvent.change(box, { target: { value: '约会' } });
    await screen.findByLabelText('搜「约会」找到的事');
    expect(screen.getAllByRole('status')[0].textContent).toMatch(/^可以看「今天宜不宜出门见人/); // 第十一轮 r04-10：「出行远行」按钮改成底下一条链接 // 第十轮复测 p05-5：后面还有一块「几点合适」在取，另有一句「正在打开」
    fireEvent.change(box, { target: { value: '搬家好日子' } });
    expect(screen.getByRole('status').textContent).toMatch(/^找到 1 件/); // 第三十三批：「好日子」是问法，去掉以后就是「搬家」，不算相近
    fireEvent.change(box, { target: { value: '种植园' } });
    await vi.waitFor(() => expect(screen.getAllByRole('status')[0].textContent).toMatch(/^有 [1-3] 件相近的，另有「看今日宜忌」/)); // 第四轮盲审 v27m（主会话定）：认不出的直说没认出，再给两三件最像的点；原先一件不给（第十二次盲测）
    expect(ids('搬家好日子')).toEqual(['banjia']);
    expect(searchEvents('退休').none).not.toMatch(/^没有找到/);
  });
  it('E-03：原来搜不到的词都有去处（繁体同）', () => {
    const want: Record<string, string> = {
      facial: 'titou', 做facial: 'titou', 護膚: 'titou', 美睫: 'titou', 拜老爷: 'qifu', 拜伯公: 'qifu', 去香港: 'chuxing', 见工: 'kaoshi', 去日本: 'chuxing',
      影相: 'xiezhen', 理个发: 'titou', 复试: 'kaoshi', 公务员: 'kaoshi', 搬摊位: 'kaiye', 婚宴: 'jiaqu', 办酒席: 'yanke', 绿卡: 'kaoshi', 搬床: 'anchuang', 挪床: 'anchuang',
      买相机: 'qiyue', 谈客户: 'chuxing', 搬设备: 'anji', 装橱柜: 'zhuangxiu', 进场: 'zhuangxiu', 砸墙: 'zhuangxiu', 开荒保洁: 'banjia', 铺地板: 'zhuangxiu', 安装灯具: 'zhuangxiu',
      櫥櫃: 'zhuangxiu', 砸牆: 'zhuangxiu', 鋪地板: 'zhuangxiu', 安裝燈具: 'zhuangxiu', 開荒保潔: 'banjia',
    };
    for (const [q, id] of Object.entries(want)) {
      expect(ids(q)[0], q).toBe(id);
      expect(searchEvents(q).none, q).toBeUndefined();
    }
    expect(note('美睫')).toMatch(/「美睫」一般不用挑日子；真想挑一天，按「理发」看/); // 第九轮 T9（w3-T1）：美甲一类先说不用挑
    expect(searchEvents('生BB').none).toMatch(/听医生/); // 第十一轮 r13-11：话改短
    expect(searchEvents('去世').hits.map((h) => h.id)).not.toContain('chuxing'); /* 第十轮 p19-1：过世、去世直接给丧事几件 */ // 去世不当出行
  });
  it('E-03c：只说「看日子」的，先说要选一件事，给常用几件', () => {
    for (const q of ['看日子', '挑个好日子', '选日子']) {
      const r = searchEvents(q);
      expect(r.none, q).toMatch(/^挑日子要先选一件事/);
      expect(r.hits.length, q).toBeGreaterThanOrEqual(6);
    }
    expect(ids('搬家好日子')).toContain('banjia');
  });
  it('E-04：去处与说明', () => {
    expect(searchEvents('過年大掃除').none).toMatch(/不用挑日子/);
    expect(ids('過年大掃除')).toEqual([]);
    expect(ids('宝宝剃头')).toEqual(['titai', 'titou']);
    expect(note('宝宝剃头')).toMatch(/第一次剃头（满月头）看「剃胎头」/);
    for (const q of ['上香', '進香']) expect(note(q), q).toMatch(/初一十五上香照常，不用挑日子/);
    expect(note('换锁')).toMatch(/^只换锁、换锁芯不用挑日子/);
    expect(note('换门')).toMatch(/装门、换门按「安门」看/);
    expect(ids('暖房')).toEqual(['banjia', 'yanke']);
  });
  it('E-04g：520、七夕、情人节链到那一天，说明里不说「今天」', () => {
    expect(searchEvents('520', NOW).link?.href).toBe('#/today?d=2027-05-20');
    expect(searchEvents('520', NOW).link?.label).toMatch(/^(?:2027年)?5月20日（周四）宜不宜出门见人/);
    expect(searchEvents('七夕', NOW).link?.href).toBe('#/today?d=2027-08-08');
    expect(searchEvents('情人节', NOW).link?.href).toBe('#/today?d=2027-02-14');
    expect(searchEvents('520', new Date(2027, 4, 20, 9)).link?.href).toBe('#/today?d=2027-05-20'); // 当天就是
    expect(searchEvents('520', NOW).none).not.toMatch(/今天|今日/);
  });
});

describe('E-05 典籍检索', () => {
  it('「安牀」「安床」互查；做旬提示作旬', () => {
    const v = variantTable(JSON.stringify({ chars: { 0: { z: '开', fan: '開' } } }));
    expect(termPattern('安牀', v).test('安床')).toBe(true);
    expect(termPattern('安床', v).test('安牀')).toBe(true);
    expect(termPattern('上梁', v).test('上樑')).toBe(true);
    expect(searchHints('做旬')).toEqual([{ word: '做旬', alts: ['作旬'] }]);
  });
});

describe('E-06～E-11 解梦', () => {
  const zg: ZhougongEntry[] = JSON.parse(doc('sources/data/B097-zhougong.json')).entries;
  const files = { list: async () => [], read: (p: string) => readFile(resolve(DOCS, p), 'utf8') };
  it('E-06：坐高铁赶不上车不配书里的车马', () => {
    expect(matchZhougong(zg, '梦见坐高铁赶不上车').map((e) => e.ju)).toEqual([]);
    expect(oldSay('梦见坐高铁赶不上车').tone).not.toBe('吉');
    expect(matchZhougong(zg, '梦见开车').length).toBeGreaterThan(0); // 只说开车的照旧对车
  });
  it('E-07、E-08：总评同一说法只说一次，说用户自己的词', () => {
    const q = '梦见过世的父亲回家吃饭，还跟我说话';
    expect(oldSay(q).good).toBe('不是坏兆头');
    const q2 = '梦见开车上高速，车子抛锚，掉了一颗牙齿';
    expect(oldSay(q2).say).not.toMatch(/「齿」|梦见齿/);
  });
  it('E-08、E-09：高速、抛锚、奶茶店不拆字；蛇绕身、蛇入怀没梦到的算「只沾到」', async () => {
    const all = await dreamIndex(files, {});
    const n1 = matchDream(all, '梦见开车上高速，车子抛锚，掉了一颗牙齿').map((d) => d.name);
    expect(n1).not.toContain('高');
    expect(n1).not.toContain('锚');
    const q = '梦见自己在奶茶店里，杯子全碎了，外面下大雨，还有一条白蛇';
    const n2 = matchDream(all, q).map((d) => d.name);
    for (const w of ['奶', '杂货店', '市场']) expect(n2, w).not.toContain(w);
    const close = matchZhougong(zg, q).filter((e) => !LOOSE.has(e)).map((e) => e.ju);
    expect(close).not.toContain('蛇绕身者生贵子');
    expect(close).not.toContain('蛇入怀中生贵子');
    expect(matchZhougong(zg, '梦见蛇缠在身上').filter((e) => !LOOSE.has(e)).map((e) => e.ju)).toContain('蛇绕身者生贵子');
  });
  it('E-10：没对上时举的例子不再用刚搜的词', () => {
    expect(toolsSrc()).toMatch(/q\.includes\('做饭'\) \?/);
  });
  it('E-11：祖母一条读得通', async () => {
    const all = await dreamIndex(files, {});
    expect(all.find((d) => d.name === '祖母')!.text).toMatch(/和童年时期的需要有关/);
  });
});

describe('E-12～E-22 推算、起名', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });
  it('E-13：没有凶数、只三才凶，不先说没有凶数再说凶', () => {
    const v = nameVerdict({ grades: ['吉', '半吉', '吉'], sancai: '凶', yin: 0, yong: 0, que: [], bu: [] });
    expect(v).toMatch(/^人格、地格、总格本身都不凶，只是三才配起来书里说凶：/);
    expect(v).not.toMatch(/没有凶数/);
    expect(v).toMatch(/不必为此改名/);
  });
  it('E-14：配名没带孩子生日时提醒一句', () => {
    expect(src('src/ui/dianji/tools/QimingTool.tsx')).toMatch(/还没用\{jia\.kids\.filter/);
  });
  it('E-15：用过之后不再教「改一下日期再点测算」', () => {
    render(<Tools id="riqi" trial spent />);
    expect(document.body.textContent).not.toMatch(/日期已填好今天/);
    localStorage.clear();
  });
  it('E-16：董公吓人的应验之说收起来', () => {
    const t = Object.fromEntries(BOOK_DAY_TABLES.map((p) => [p.split('/').pop()!, JSON.parse(doc(p))]));
    const e = bookDay(2027, 2, 5, t).find((x) => x.book === '《董公选择日要览》')!;
    const l = e.lines.find((x) => x.label === '应验之说')!;
    expect(l.fold).toBe(true);
    expect(l.text).toMatch(/^旧时的应验说法，不必当真：/);
  });
  it('E-17b：立春前的日子，年份一栏说清还算上一年', () => {
    expect(spanOf('2027-01-14', '').年).toBe('那一年（还没到立春，算2026年）');
    expect(spanOf('2027-03-01', '').年).toBe('那一年（2027年）');
  });
  it('E-17a、E-18、E-19：朝向配日子与选日子同口径', () => {
    const t = toolsSrc();
    expect(t).toMatch(/const best = ahead\.filter\(\(d\) => canPick\(d, /); // canPick 里有 !noHourDay
    expect(t).toMatch(/const canPick = .*!noHourDay\(d\)/);
    expect(t).toMatch(/\.\.\.\(hl && good \? \[\['好时辰'/); // 第十轮 p22-4 v10-N7：不宜的日子不再列好时辰，只说换一天
    expect(t).toMatch(/trial && best\.length >= 3 && <p className="dj-scope">\{tidy\("免费列最好的三天，会员最多列五天，都按日期先后排/);
  });
  it('E-20：孤寡后写明只是旧说；在办婚事的不重复', () => {
    const json = (f: string) => JSON.parse(doc(`sources/data/${f}`));
    const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
    let found = '';
    for (let d = 1; d <= 28 && !found; d++) {
      const r = hehun({ y: 1995, m: 3, d }, { y: 1996, m: 4, d }, tables, 2026, '2026-12-11');
      found = r.items.find((i) => i.method === '孤辰寡宿' && i.verdict === '凶')?.short ?? '';
    }
    expect(found).toMatch(/书中说容易晚婚，只是旧说，不必当真/);
  });
  it('E-21：两人生日一样时问一句', () => {
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).toMatch(/ran\.md === ran\.fd && `男方、女方填的出生日期一样/);
  });
  it('E-22：做七排期填错了能改（丧事不限次数，天天免费）', () => {
    render(<Tools id="zuoqi" trial />);
    const input = () => document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(input(), { target: { value: '2026-11-01' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    expect(toolTried('zuoqi')).toBe(false);
    expect(input().closest('fieldset')!.disabled).toBe(false);
    expect(trialNote('zuoqi', false)).toBe('每天免费，随便改。');
    fireEvent.change(input(), { target: { value: '2026-11-02' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    expect(toolTried('zuoqi')).toBe(false);
    expect(input().closest('fieldset')!.disabled).toBe(false);
  });
  it('E-22：早先记过的，过几天再来照样能用', () => {
    const ago = (n: number) => { const d = new Date(Date.now() - n * 864e5); return d.toLocaleDateString('sv-SE'); };
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ zuoqi: ago(2) }));
    markToolTried('zuoqi', '2026-11-04');
    expect(toolTried('zuoqi')).toBe(false);
  });
  it('E-12：论年填得不对，整页只说一次', () => {
    render(<Tools id="nianjing" trial />);
    fireEvent.change(document.querySelector('input[inputmode="numeric"]')!, { target: { value: '2027.5' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    expect(document.body.textContent!.match(/年份请填/g)!.length).toBe(1);
  });
});

describe('E-23～E-27 典籍、开通卡、登录框、合婚分享', () => {
  it('E-23：按月排的吉日表点干支，跳那一行月份里的下一个', () => {
    expect(nextGzDay('甲申', '2026-12-11')).toBe('2027-01-05');
    expect(nextGzDay('甲申', '2026-12-11', '辰')).toBe('2027-05-05'); // 三月（清明到立夏）
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/x === '买房置产' && f\.ji\.includes\('签约交易'\)/);
  });
  it('E-24：一个人不说「你家每个人」；白话讲解不列为会员；付款说明先不写银联（D-0024 第 27 条）', () => {
    expect(pickSource).not.toMatch(/按我家每个人的出生年/); // 免费也按出生年算，不列成会员多给的（盲审五 w39f-2）
    expect(src('src/ui/AccountSheet.tsx')).not.toMatch(/'典籍全文、白话讲解/);
    expect(PAY_NOTE).not.toMatch(/银联/);
    expect(src('../../site/huangli/index.html')).not.toMatch(/银联/);
    expect(src('../../site/huangli/index.html').replace(/<\/?span[^>]*>/g, '')).toContain(PAY_NOTE); // App 开通卡与介绍页同一句（介绍页另有不断行的 span）
  });
  it('E-25：登录窗说日课委托可导出导入', () => {
    // 第八轮 S9：说清在哪导出（原断言「换设备前先各自导出备份」）
    expect(src('src/ui/AccountSheet.tsx')).toContain("stays('home', MINE)"); // D-0040 第三节：全部资料一个文件，都在「存一份资料」；开关打开后说法跟着变（D-0041）
    expect(src('src/ui/AccountSheet.tsx')).toContain('换设备前先存一份：「设置」里点「存一份资料」，日课单在「日课单」页底下存'); // 同一句里「只在这台设备上」说了两遍，合成一遍（2026-12-25）
  });
  it('E-26：书里的几段都没有好日子时，分享给选日子里最近的好日子，不跳到几年后', () => {
    const json = (f: string) => JSON.parse(doc(`sources/data/${f}`));
    const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
    const r = hehun({ y: 1998, m: 5, d: 20 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-11');
    expect(hehunWhen(r.plan, { days: [{ date: '2027-06-16', tier: '次吉' }], flat: [] })).toEqual(['最近宜婚的日子：2027年6月16日（周三，次吉）']);
    expect(hehunWhen(r.plan).some((x) => x.startsWith(HUN_BEST))).toBe(true); // 取不到时给书里的月份
    expect(hehunWhen(r.plan)[0]).toMatch(/^按女方生肖的大利月：2027年/); // 第九轮 T5（k11-B2）：大利月不再跳过婚凶年，2027 年就有
  });
  it('E-27：论日、论年页顶不印「不作医疗建议」', () => {
    expect(src('src/ui/dianji/DianjiView.tsx')).not.toMatch(/t\.id === 'riqi' \|\| t\.id === 'nianjing' \? 'yunqi'/);
  });
});
