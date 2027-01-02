import { describe, expect, it } from 'vitest';
import { zeriPage } from '../server/zeri';
import { wedMonth } from '../server/zeriMonth';
import { eventMonth } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { ruleOf } from '../src/domain/almanacShared';
import { bookOnly, bookRows } from '../src/domain/booksSay';

const text = (p: string) => zeriPage(`/zeri/${p}`, false, new Date('2027-01-02T04:00:00Z'))!.html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '').replace(/\u2060/g, '');
const yxj = (ev: 'jisi' | 'shezhai', d: string) => { const j = eventMonth(d.slice(0, 7), ev).days.find((x) => x.date === d)!; return bookRows(duizhaoOf(d, ruleOf(ev)), bookOnly(j), ev, '').find((r) => r.name === '《玉匣记》')!; };

describe('第三十轮盲审 m12、m07、m16', () => {
  it('《玉匣记》讲到祭祀、设斋：不写「没有」，说不宜的那天照写，不记票', () => {
    for (const ev of ['jisi', 'shezhai', 'zaochuang', 'yangzi', 'chuchong']) { const t = text(ev); expect(t, ev).toContain('玉匣记另有讲法'); expect(t, ev).not.toContain('《玉匣记》没给这件事列吉日'); }
    expect(yxj('jisi', '2027-04-17')).toMatchObject({ says: 'mute', also: '不宜祭祀求福' }); // 丙寅
    expect(yxj('jisi', '2027-02-14')).toMatchObject({ says: 'mute', day: '另有讲法' }); // 甲子
    expect(yxj('shezhai', '2027-01-08').also).toBe('不宜设斋'); // 丁亥
  });
  it('搬家：好日子要等三周的，先给一个近的；接亲那句没有多出来的「的」', () => {
    expect(text('banjia')).toContain('早一点1月14日（周四）');
    expect(text('jiaqu')).not.toMatch(/的，的/);
  });
  it('m28：动土逢岁破、没有书说忌却是「平」的，写明原因；安葬不再说岁破不影响等级', () => {
    expect(text('dongtu')).toMatch(/6月3日（周四）.{0,40}逢岁破.{0,80}没有书说忌，是岁破和几条旧讲究叠在一起，降到了「平」/);
    expect(text('anzang')).toContain('岁破降一等；别的单逢一样不影响等级');
    expect(text('chubin')).toContain('这些都不影响等级');
  });
  it('m30：结婚、领证全年表，算「平」的生肖不说「另挑」', () => {
    const w = wedMonth('2027-02', true); expect(w.f).toContain('酉'); expect(w.g).not.toContain('酉');
  });
  it('m25：安床、安灶表里标胎神在床、在灶', () => { expect(text('anchuang')).toMatch(/1月14日（[^）]*胎神在床/); expect(text('anzao')).toContain('胎神在灶'); });
});
