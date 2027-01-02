/**
 * 更新记录（官网 /huangli/app/gengxin，第十轮 p34-7；底下是媒体素材，p33-4、p38-11）。写给用户看：
 * 每天几条、每条一句人话，不写规则集、版本号、分支、文件名。以后加一天，就在 GENGXIN 最前面加一项。
 */
import { BOOKS_N, PICK_COUNT } from '../src/domain/almanacShared';
import { hero, page } from './zeri';

export const GENGXIN: { date: string; items: string[] }[] = [
  { date: '2027-01-02', items: [
    '日课单的核对单：每部书怎么说，写明哪一卷、哪一章，翻得到原书。',
    '《臞仙肘后神枢》有两组日子的等次原先录反了，已经改对，约一成日子的等级跟着变；定了稿的日课单不变。',
  ] },
  { date: '2026-12-31', items: [
    '下葬挑时辰：填了过世的人是哪年生的，还会避开那一年生的人忌的时辰（《剋择讲义》说的「真三杀」）。',
  ] },
  { date: '2026-12-29', items: [
    '新增「存到账号」：登录后自己打开，换手机也能接着用；默认关着，日课单不存。',
  ] },
  { date: '2026-12-24', items: [
    '「按事看吉日」重做：每件事先写最近哪天好，再看八部古书各说什么。',
    '官网介绍页拿一个日子从头推一遍，几部书怎么说都摊开给你看。',
    '典籍、选日子翻到一半去看别的，再返回还在原来的位置。',
    '字排得更齐：词不从中间断开，手机调了大字也不挤。',
  ] },
  { date: '2026-12-23', items: [
    '填过生日的，每天写「今天对你」：见面、办事、花钱、出门各怎样。',
    '往后 30 天对你怎样，可以一次加到日历。',
    '定好的日子提前告诉你备什么，办完了接着说下一件。',
    '装修开工以后，按工期接着提醒水电验收、量橱柜、约保洁。',
  ] },
  { date: '2026-12-22', items: [
    '右上角新增「我的」：定好的日子、家里的日子、提醒都在这一页。',
    '新增「我们家的一年」：家里的生日、忌日、过节和定好的事排在一张表上。',
    '新增「提醒」：初一十五、节气节日、每天一句，订一次就进手机日历。',
    '新增「按月看吉日」：结婚、搬家、开业、领证等，每个月哪天好打开就能看。',
    '只有那几天能办？选「我只有这几天能办」，比一比哪天最合适。',
    '写下做的梦，先用大白话告诉你多半是什么意思，老书的重话收在后面。',
    '分享链接写明哪天、办什么事、好不好，对方不用点开也看得到。',
  ] },
  { date: '2026-12-21', items: [
    '定下日子以后，「今日」里会写着还有几天。',
    '推算结果、最好的那一天都能存成图片，发给家人看。',
  ] },
  { date: '2026-12-20', items: [
    '电脑和手机的版面重新排过，日期、月份、时刻的填写框都改成中文。',
    '修房、动土先说清楚：哪一段日子不能动，哪一段可以。',
  ] },
  { date: '2026-12-19', items: [
    '解梦收进《梦林玄解》，能查到的梦更多了。',
    '家里办白事，可以把入殓、出殡、安葬和戴孝一次排好。',
    '在纽约、洛杉矶、伦敦等海外城市，打开「今日」更快，时辰按当地的钟点。',
  ] },
  { date: '2026-12-17', items: ['分享图重新设计：日子和结论用大字写，一眼看得清。'] },
  { date: '2026-12-16', items: ['推算每一项都先给一句结论，再说怎么用，细节收在后面。'] },
  { date: '2026-12-15', items: ['推算新增 12 项，古书怎么说这一天、这一年也写得更全。'] },
  { date: '2026-12-14', items: ['新增「按事看吉日」网页：不打开黄历，也能先看每件事最近哪天好。'] },
  { date: '2026-12-13', items: ['择日书由七部增加到八部，加入《剋择讲义》，专门再核一遍哪些日子要避开。'] }, // 第十轮 p33-N3；日期照 CHANGELOG
  { date: '2026-12-12', items: [
    '办事的地方可以选城市，日子和时辰按那里的时间算。',
    '挑日子新增「入殓」「出殡」两件事。',
  ] },
  { date: '2026-12-08', items: [
    '推算新增「做七排期」，头七到百日各是哪天一次列好。',
    '日历可以标出中国台湾的放假日。',
  ] },
  { date: '2026-12-07', items: [
    '网页版上线：看每天的宜忌，按要办的事挑日子。',
    '择日书由五部增加到七部，说可以的、说不宜的都写出来。',
    '一天十二个时辰，写明哪几个好、哪几个要避开。',
    '填上家人的生日和房子朝向，挑日子会避开和家里相冲的日子。',
    '新增起名、满月酒、剃胎头，页面可以换成繁体字。',
  ] },
];

const INTRO = `问卦•黄历是一款中文黄历，按要办的事挑日子。搬家、结婚、开业、出行等 ${PICK_COUNT} 件事，对照${BOOKS_N}择日书，告诉你哪天好、哪天别用、为什么；几部书说法不一，也照实写出来。没有广告，不用登录就能查每天的宜忌。由 Wengua Labs 出品，网页版在 wengualabs.com/huangli。`;
const SHOTS = [['hero', '今日'], ['app-month', '选日子'], ['app-dream', '解梦']] as const;
const day = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

export function gengxinPage(hant: boolean): string {
  const fan = hant ? '-fan' : '';
  const body = `${hero('更新记录', '最近改了什么，一条一句。', [['产品介绍', '/huangli/'], ['更新记录']], '', false /* 这页没有日子，不说时区 */)}<div class="in">
<div class="card"><h2>还没上线的</h2><p>iPhone 版还没上架 App Store，现在请用网页版。问卦•梅花易数还没开放起卦。哪天上线，会写在下面。</p></div>
<div class="card log">${GENGXIN.map((g) => `<section><h2><time datetime="${g.date}">${day(g.date)}</time></h2><ul>${g.items.map((x) => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>
<p><a class="btn" href="/huangli/app/">打开黄历 ›</a></p>
<section class="plain" id="media"><h2>媒体素材</h2>
<p>写文章、做介绍，文字和图片都可以直接用，请不要改动标志。采访、转载，写信到 <a href="mailto:support@wengualabs.com">support@wengualabs.com</a>。</p>
<blockquote>${INTRO}</blockquote>
<h3>标志</h3>
<div class="logos"><img src="/huangli/app/icon-192.png" width="72" height="72" alt="问卦•黄历的标志"><a class="ml" href="/huangli/app/icon-512.png" download>下载大图</a><a class="ml" href="/huangli/img/icon.svg" download>下载矢量图</a></div>
<h3>软件画面，点图下载</h3>
<ul class="shots">${SHOTS.map(([f, t]) => `<li><a href="/huangli/img/${f}${fan}.webp" download><img src="/huangli/img/${f}${fan}.webp" width="390" height="800" loading="lazy" alt="「${t}」的画面">${t}</a></li>`).join('')}</ul></section></div>`;
  return page(body, { title: '更新记录与媒体素材｜问卦•黄历', desc: '问卦•黄历最近改了什么，一条一句说清；底下有标志、软件画面和一段可以直接引用的介绍。', canon: '/huangli/app/gengxin' }, '', hant);
}
