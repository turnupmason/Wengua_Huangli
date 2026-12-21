// 第九轮 iOS 真 Safari 终版截图审查（iPhone 17 / 17 Pro / 17 Pro Max）各条的锁定测试
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { tidy } from '../src/ui/tidy';
import { festNoTravelDup } from '../src/domain/plain';
import { bjLocal } from '../src/domain/almanacShared';
import { todayHoursShort } from '../src/domain/share';
import { chongLine } from '../src/domain/pro';
import { TimeZh } from '../src/ui/dianji/toolKit';
import { pickSource } from './pickSource';

const src = (f: string) => readFileSync(resolve(f), 'utf8');
const html = (n: ReturnType<typeof tidy>) => renderToStaticMarkup(<>{n}</>);

describe('断行：词不拆', () => {
  it('「时辰」「日子」「14 点多」「某某出版社」整块不拆', () => {
    expect(html(tidy('考试面试的日子是定的，照常去考，点它挑时辰。这一句再长一点'))).toMatch(/<span class="alm-nw">时辰<\/span>|<span class="alm-nw">[^<]*时辰[^<]*<\/span>/);
    expect(html(tidy('这天正冲你（戊寅年生，属虎）：大事另挑日子。'))).toMatch(/<span class="alm-nw">[^<]*日子。<\/span>/);
    expect(html(tidy('理发白天没有能用的时辰（14 点多交节，交节以后的时辰对它也不合适）。'))).toContain('<span class="alm-nw">（14 点多</span>');
    expect(html(tidy('清刻本影印，中医古籍出版社，二〇〇五年'))).toMatch(/<span class="alm-nw">[^<]*中医古籍出版社[^<]*<\/span>/);
  });
  it('选日子「点这里填」整块；动土「可考虑的最近一天」另起一行、括号里用逗号', () => {
    expect(src('src/ui/EmptyJiaHint.tsx')).toContain('<span className="alm-jia-go alm-nw">{t}</span>'); // 合复审 g2-8：「点这里填」整块不拆，另标链接色
    expect(src('src/ui/EmptyJiaHint.tsx')).toContain("go('点这里填')");
    const pick = pickSource;
    expect(pick).toContain('const flatBtn = flatAlso ? <><br /><span className="alm-nw">可考虑的最近一天是</span>');
    expect(pick).not.toContain("'；平）'");
    expect(pick).not.toContain('<span className="alm-nw">可以考虑</span>');
  });
});

describe('说法', () => {
  it('春节节俗已说出远门改天，总评忌的那串不再列「出行远行」', () => {
    const fest = '春节：拜年、走亲戚照常；出远门（出差、旅行）最好改天。';
    expect(festNoTravelDup(fest, '总的来说：这天虽是黄道日，但宜的事少，只宜祭祀；开业开张、出行远行、理发剃头这些都忌。')).toBe('总的来说：这天虽是黄道日，但宜的事少，只宜祭祀；开业开张、理发剃头这些都忌。');
    expect(festNoTravelDup(fest, '出行远行、开业开张这些都忌')).toBe('开业开张这些都忌');
    expect(festNoTravelDup('元宵：赏花灯、吃元宵。', '开业开张、出行远行这些都忌')).toBe('开业开张、出行远行这些都忌');
  });
  it('海外交节：北京已是另一天的写日期（冬至「北京时间 12月22日 4:50」）', () => {
    expect(bjLocal('北京时间 4:50 交冬至', '2026-12-22', 'America/Los_Angeles')).toBe('当地 12月21日 12:50（北京时间 12月22日 4:50）交冬至');
    expect(bjLocal('北京时间 22:10 交小寒', '2027-01-05', 'America/Los_Angeles')).toBe('当地 1月5日 6:10（北京时间 22:10）交小寒');
  });
  it('首屏好时辰：大吉也标等级（不再有的带有的不带）', () => {
    const h = (zhi: string, verdict: string) => ({ zhi, verdict, notes: [], range: '', yiBy: [], jiBy: [] }) as never;
    expect(todayHoursShort([h('申', '大吉')])).toBe('好时辰：申时（15–17 点，大吉）');
    expect(todayHoursShort([h('辰', '次吉')])).toBe('好时辰：辰时（7–9 点，次吉）');
  });
  it('首屏好时辰：填了我家改叫「你家好时辰」「你的好时辰」，白天没有的也用同一个开头', () => {
    const t = src('src/ui/TodayView.tsx');
    expect(t).toContain("const famHours = zj?.gz || zj?.nv ? `${((w) => (w === '你家' ? w : `${w}的`))(setWho(jia))}好时辰` : '通用好时辰';");
    expect(t).toContain('`${famHours}：白天没有$1，$2`');
  });
  it('日课单冲煞一句括号后补逗号', () => {
    expect(chongLine('2027-02-04')).toMatch(/^冲猴（\S\S、\S\S正冲），煞北，属猴 /);
  });
  it('常看提示：考试一句收成一行；交节没时辰的只补总评没说的几件', () => {
    const t = src('src/ui/TodayView.tsx');
    expect(t).toContain("'考试面试的日子是定的，照常去考，点它挑时辰'");
    expect(t).toContain("xs.filter((id) => !SMALL_IDS.includes(id))");
    expect(t).toContain("'白天也没有能用的时辰。'");
  });
  it('推算时刻框下补中文「即 20:11（戌时）」', () => {
    expect(renderToStaticMarkup(<TimeZh t="20:11" />).replace(/<[^>]+>/g, '')).toBe('即 20:11（戌时）');
    expect(renderToStaticMarkup(<TimeZh t="23:30" />)).toContain('（子时）');
    expect(renderToStaticMarkup(<TimeZh t="" />)).toBe('');
  });
  it('修房动土方位：月份下拉只写「冬月（12月7日到1月4日）」，带年份的起止挪到下面一行', () => {
    const x = src('src/ui/dianji/tools/XiufangTool.tsx');
    expect(x).toContain('`${monSay(i)}（${cn(s.a)}到${cn(s.b)}）`');
    expect(x).not.toContain('（老书叫${monSay(i)}）` : monSay(i)}</option>');
  });
});

describe('版面', () => {
  const css = src('src/redesign.css');
  it('今日首屏：改我家跟在段末、宜忌只有一句时并排、默认四格提示靠左', () => {
    expect(css).toMatch(/\.leaf-chong-top button\.leaf-chong-edit \{ float: none;[^}]*display: inline;[^}]*line-height: 1;/);
    expect(css).toContain('.app .leaf-yiji.leaf-yiji:not(:has(ul)):has(> .is-yi .none):has(> .is-ji > div > .leaf-more:only-child) { grid-template-columns: repeat(2, minmax(0, 1fr)); }');
    expect(css).toContain("html[data-fs='0'] .app .today-hero.is-default-set > .today-often-tip { text-align: left; text-wrap: wrap; }");
  });
  it('推算各项、典籍标题 600（落在首屏字库），不再 700 挑到 900 那份', () => {
    const css = src('src/dianji.css');
    expect(css).toMatch(/\.app \.dj-tools b \{ font-weight: 600;/);
    expect(css).toMatch(/\.app \.dj-head h1 \{[^}]*font-weight: 600;/);
  });
});

describe('普通月历与指定日期复制同一份（pick-copy-parity 我家组）', () => {
  it('按我家合看的等级取齐前两边都不让复制', () => {
    // 主线第二十八轮另做了同一件事（needsFamily：我家等级没取齐时提示并禁用复制），合并后以它为准
    expect(src('src/ui/CalendarBasis.tsx')).toContain('const needsFamily = !!mine && !yiT.matched;');
    expect(src('src/ui/CalendarBasis.tsx')).toContain('disabled={!leaf || needsFamily}');
    expect(src('src/ui/DayDetail.tsx')).toContain('const needsFamily = !j && previewMine && !yiT.matched;');
    expect(src('src/ui/DayDetail.tsx')).toContain('disabled={needsLeaf || needsFamily}');
  });
});
