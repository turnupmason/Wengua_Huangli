/** 第七轮试用中途修（fix15 pr6）：日课单、宝宝、丧事、竖排单。资料一律虚构。 */
import { pickSource } from './pickSource';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CHONG_DOWN_RE, chongHead, coupleText } from '../src/domain/pro';

describe('R2（k22 m5）：冲宅主（主事人）一张卡一种说法', () => {
  it('服务器已降一等（山重类主事人被冲）时卡头说「已降一等」，不说「只作提醒，不降等」', () => {
    expect(CHONG_DOWN_RE.test('日支未冲事主本命丑')).toBe(true);
    expect(CHONG_DOWN_RE.test('日支戌冲亡命本命辰')).toBe(true);
    expect(CHONG_DOWN_RE.test('只提醒：日支未冲祭主本命丑')).toBe(false);
    expect(CHONG_DOWN_RE.test('本命羊刃日（甲命刃在卯）')).toBe(false);
    expect(chongHead(['宅主（属牛）'], 'zaozang', true, true, true)).toBe('这天冲宅主（属牛），已降一等');
    expect(chongHead(['女主人（属龙）'], 'zhuangxiu', false, true, true)).toBe('这天冲女主人（属龙），留意即可'); // 第八轮 K13-2
  });
});

describe('R3（k21）：婚嫁日课新人栏位、单子与选日子同一顺序（男方在前）', () => {
  it('单子上男方在前；只知一方照写', () => {
    expect(coupleText({ bride: '卯', groom: '辰' })).toBe('新郎属龙，新娘属兔');
    expect(coupleText({ bride: '卯', groom: '辰', brideGz: '己卯', groomGz: '庚辰' })).toBe('新郎属龙（庚辰年生），新娘属兔（己卯年生）');
    expect(coupleText({ bride: '', groom: '辰' })).toBe('新郎属龙（只按新郎算）');
  });
  it('委托资料栏位男方在前（选日子是「男方生肖、女方生肖」）；定稿前摆出新人生肖供核对', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    const pick = pickSource;
    expect(pro).toContain("(['groom', 'bride'] as const).map((k) => {");
    expect(pick.indexOf('aria-label="男方生肖"')).toBeLessThan(pick.indexOf('aria-label="女方生肖"'));
    expect(pro).toContain('新郎、新娘请别填反');
  });
});

describe('R5（n1）：满月前的日子不说满月酒、剃胎头「可以办」', () => {
  it('日历「未满月」与详情同一认法；详情只给通用宜忌、不出这件事的等级与依据，先说从哪天起挑', () => {
    const pick = pickSource;
    expect(pick).toContain('const early = !!kidShow && c.date >= todayStr && c.date < kidShow;');
    expect(pick).toContain('const selEarly = !!kidShow && !!selected && selected >= todayStr && selected < kidShow;');
    expect(pick).toContain("judged={selEarly ? null : selJudged}");
    expect(pick).toContain("event={selEarly || li ? 'all' : event}");
    // 普通访客入口和完整详情两个分支都不能显示未满月的专项依据。
    expect(pick).toContain("{!selEarly && plainEntry && event === 'all' && !member && !selJudged ? (");
    expect(pick).toContain(': !selEarly && <Suspense fallback={<Opening name="当日详情" />}><DayDetail');
    expect(pick).toContain('还没满月（满月是');
  });
});

describe('R6（n3）：宝宝日课剃胎头满月逢丁，前移的前一天也列（同选日子）', () => {
  it('满月 12月19日（丁丑）逢丁：剃胎头从 12月18日起；满月酒仍从满月起；不逢丁照旧', async () => {
    const { babyDays, candBound, newCommission } = await import('../src/domain/pro');
    const { dayGz } = await import('../src/domain/ganzhi');
    const at = () => () => undefined;
    const c = { ...newCommission('baobao', '2026-12'), zhuBirth: '2026-11-20' };
    expect(babyDays(c)!.manyue).toBe('2026-12-19');
    expect(dayGz('2026-12-19')[0]).toBe('丁');
    expect(candBound(c, 'titai', at())).toEqual({ date: '2026-12-18', strict: false, label: '满月（12月19日）是丁日，老说法丁日不剃头，提前一天（12月18日）' }); // 第九轮 J5：不说「逢丁前移」
    expect(candBound(c, 'manyue', at())!.date).toBe('2026-12-19');
    const c2 = { ...c, zhuBirth: '2026-11-21' };
    expect(candBound(c2, 'titai', at())!.date).toBe('2026-12-20');
  });
});

describe('R6（m3）：理发剃头为还没满月的孩子办，从满月起排、引到剃胎头', () => {
  it('理发剃头选了孩子（kid）时，满月日当下限（同剃胎头）；页上说满月第一次剃头看「剃胎头」', () => {
    const pick = pickSource;
    expect(pick).toContain("const manyueFrom = (event === 'titai' || event === 'manyue' || event === 'titou') && kid &&");
    expect(pick).toContain("满月第一次剃头看\", <a className=\"dj-inline\" href={`#/pick?e=titai&m=${manyueFrom.slice(0, 7)}`}>「剃胎头」</a>");
  });
});

describe('R7（m2 k23 u3）：丧事说法按过世的人', () => {
  it('已填过世的人：不说「过世的人属×的，安葬降一等」的假设句，只留孝子半句', async () => {
    const { deadKnownSay } = await import('../src/domain/pro');
    const { plainCaution } = await import('../src/domain/plain');
    const s = plainCaution('日冲属鼠：亡人或孝子属鼠者不用');
    expect(s).toContain('过世的人属鼠的，安葬降一等');
    expect(deadKnownSay(s)).toBe('这天冲属鼠的人：属鼠的孝子当天留意即可');
    expect(deadKnownSay('这天冲属鼠的人；属鼠的家人当天留意即可')).toBe('这天冲属鼠的人；属鼠的家人当天留意即可');
  });
  it('日课单卡、两日比较、核对单都按「已填亡者」去掉假设句；免费安葬预告不说按我家大人算；凶的不说「仍可以」', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    const pick = pickSource;
    // 第八轮收尾接线组 R10：丧事日课的出殡（zhu.wang 只给葬事）也去假设句，核对单没选亡者／主祭的旧委托按亡者算（原断言「grave && !!zhu?.wang」「event === 'anzang' && !!zhu?.wang」「grave && v.wangRole === '亡者' && !!v.wangGz」）
    expect(pro).toContain("raw.filter((x) => !isOld(x)), !!zhu?.wang /* 第八轮 R10"); // 第八轮 F12：另带女方在这份委托里的称呼（六十女那句白话）
    expect(pro).toContain("tsCauDup(x, d)), !!zhu?.wang, "); // 第八轮 F12：另带女方称呼
    expect(pro).toContain("tsCauDup(x, j)), (grave || c.type === 'sangshi') && v.wangRole !== '主祭' && !!v.wangGz, "); // 第八轮 F12
    expect(pick).toContain('还没按过世的人的生日${fen || FEN_NO_EV.has(event) ? \'\' : \'、坟的坐山\'}算：填了，结果可能会变。');
    expect(pick).toContain('只能算退一步的选择');
  });
});

describe('R11（k23）：安葬选坟的坐山后，原来选的仍能用就留着', () => {
  it('坐山改了同填过世的人一样按「event」重挑（留在仍能用的那天），丧事另点出最近能用的一天', () => {
    const pick = pickSource;
    expect(pick).toContain("jumpWhy.current = '已按坟背靠的方向重新挑好'; setAutoPick('event');");
    expect(pick).toContain('；可优先考虑${md(rank.best[0].date)}，见下面');
  });
});

describe('R12（pk5 K19 遗留）：日课单委托资料的出生时刻同「我家」一套校验', () => {
  it('本机旧数据、导入的「9点」「25:00」读出按没填算，正常的规范成 HH:MM', async () => {
    const { loadCommissions, newCommission, importText } = await import('../src/domain/pro');
    localStorage.clear();
    const c = { ...newCommission('ruzhai', '2027-01'), id: 'K20261211-T12A', zhuBirth: '1990-02-04', zhuTime: '9点', nvBirth: '1992-05-05', nvTime: '25:00', wangTime: '7:05' };
    localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
    const [r] = loadCommissions();
    expect([r.zhuTime, r.nvTime, r.wangTime]).toEqual([undefined, undefined, '07:05']);
    localStorage.clear();
    importText(JSON.stringify([{ ...c, id: 'K20261211-T12B' }]));
    const im = loadCommissions().find((x) => x.id === 'K20261211-T12B');
    expect(im).toBeTruthy();
    expect(im!.zhuTime).toBeUndefined();
  });
  it('委托资料的时刻框看不懂的按没填存，框下说一句（同我家）', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    expect(pro).toContain('<TimeField value={t} disabled={!b} onChange={(v) => set({ [`${k}Time`]: v })} />');
    expect(pro).toContain('按没填算；请按 24 小时制填，如 09:30。');
  });
});

describe('R13（u5）：俗忌日（赤狗日）在候选卡头露出来', () => {
  it('折起的候选卡，「民间习俗：」那条从「看理由和留意」移到卡头（不重复）', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    expect(pro).toContain('const folk = fold ? heed0.filter((x) => /^民间习俗：|^这天是寅日[：（]/.test(x)) : [];'); // 第九轮 J5：寅日那句改成同卡头的说法（yinDay）
    expect(pro).toContain('const heed = heed0.filter((x) => !folk.includes(x));');
    expect(pro).toMatch(/\{!top && folk\.filter\(.+\.map\(\(x\) => <small key=\{x\} className="c">\{tidy\(x\)\}<\/small>\)\}/); // 第三十三批：推荐那张上面已说过的不再列一遍
  });
});

describe('R14（u2）：自定「平」（时段里没有能用的时辰）与「凶」日默认一样', () => {
  it('理由默认留空、「此日另有不宜」默认勾，选了交节后的时辰也一样；吉日自定照旧给理由', async () => {
    const { defaultReasons, buyiOn, newCommission } = await import('../src/domain/pro');
    const c = { ...newCommission('kaidian', '2027-01'), items: ['qiyue'] };
    const { eventMonth } = await import('../server/almanac');
    const ping = eventMonth('2027-01', 'qiyue', undefined, { gz: '庚申', shan: '子' }).days.find((x) => x.date === '2027-01-05')!;
    expect(ping.zonghe?.tier).toBe('平');
    for (const hour of [undefined, '亥时 22:30']) {
      const ch = { date: '2027-01-05', custom: true as const, hour };
      expect(defaultReasons(c, 'qiyue', ch, ping)).toEqual([]);
      expect(buyiOn(c, ch, ping)).toBe(false); // 第八轮 K8-3（z6-T5）：专业版默认不勾
      expect(buyiOn({ ...c, home: true }, ch, ping)).toBe(true);
    }
    expect(buyiOn(c, { date: '2027-01-05', custom: true, buyi: false }, ping)).toBe(false);
  });
});

describe('R15（w6）：日课单坐子山的说法同选日子', () => {
  it('坟说「下葬、修坟都受影响」；这一年本身犯岁破、三煞的，不说「只降一等，不像岁破、三煞那样整年不宜」', async () => {
    const { yearXzLine, softYearNote } = await import('../src/domain/pro');
    const raw = ['房子坐向（子山）今年逢岁破（日支冲太岁）', '房子坐向（子山）今年逢坐三煞（三煞在北）', '房子坐向（子山）今年逢阴府太岁（丙午年）'];
    expect(yearXzLine(raw, '坟')).toContain('这一年下葬、修坟都受影响');
    expect(yearXzLine(raw, '房子')).toContain('这一年动工都受影响');
    const note = '「阴府太岁」各书说法不一，也能化解，不像岁破、三煞那么重；但它管一整年';
    expect(softYearNote(note, raw)).toBe('');
    expect(softYearNote(note, [raw[2]])).not.toBe('');
  });
  it('候选 0 天、最早的日子在换年后：点名下一年又犯什么；不急的事也给最早日期（不说「换年后再看」）', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    const dom = readFileSync(resolve('src/domain/pro.ts'), 'utf8');
    expect(dom).toContain("又犯${nx.join('、')}${o.grave ? '' : '（差一些）'}，最早能办的日子见下面"); // 第八轮 T4.2：不说「只降一等」
    expect(pro).toContain('nextDown: all.map((a) => a.nextYearDown).find(Boolean) ?? null');
    expect(pro).toContain("{good.length === 0 && !cut && !cutHigh && next && next > (months[months.length - 1] ?? '') && <button");
  });
});

describe('R16（w4）：不能同一天的两件，同一天那天说清', () => {
  it('签约与开张（G-34 不同一天）：说「和「签约交易」同一天和更早的 N 天不列（这两件不在同一天办）」，不只说「早于」', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    expect(pro).toContain("const sameLow = !!bound?.strict && good0.some((d) => d.date === bound.date && d.date !== choice.date);");
    expect(pro).toContain("（这两件不在同一天办）");
  });
});

describe('R17（w2）：自定凶、大凶日进「定稿前请再核对」，坐山整年逢岁破三煞的点明', () => {
  it('核对一句带上整年的讲究（yearXzLine），坟说下葬', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    // 第八轮 K7-7：当天的不利先说，整年的讲究（yearXzLine，veto、minor 合看）放后面
    expect(pro).toMatch(/是自己定的日子，几部古书合看是「\$\{tierOf\(j\)\}」\$\{dayBad\.length/);
    expect(pro).toContain("(yearXzLine(xzAll(j), it.id === 'anzang' ? '坟'");
  });
});

describe('R5 补（w5）：宝宝日课定在满月以前，卡上说还没满月、定稿前要核对', () => {
  it('babyEarly 只认满月（逢丁前移）那条下限，卡头与「定稿前请再核对」同一句', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    // fix16 C1-13：百日早于第 100 天同样提醒（同一个 babyEarly）
    expect(pro).toContain("return b && /^(满月|百日)/.test(b.label) && date < b.date ? `${b.label.startsWith('百日') ? '还没到百日' : '还没满月'}：${/是丁日/.test(b.label) ? `${md(b.date)}（满月是丁日，提前一天）` : b.label}以前不办");
    expect(pro).toContain('{babyEarly(c, it.id, d.date, dateOf) && <small className="c">{tidy(babyEarly(c, it.id, d.date, dateOf))}</small>}');
    expect(pro).toContain('...(babyEarly(c, it.id, d!, dateOf) ? [`${at}：${babyEarly(c, it.id, d!, dateOf)}；确定要用这一天`] : []),');
  });
});
