/**
 * 更新记录（官网 /huangli/app/gengxin，第十轮 p34-7；底下是媒体素材，p33-4、p38-11）。写给用户看：
 * 每天几条、每条一句人话，不写规则集、版本号、分支、文件名。以后加一天，就在 GENGXIN 最前面加一项。
 */
import { BOOKS_N, PICK_COUNT } from '../src/domain/almanacShared';
import { page } from './zeri';

export const GENGXIN: { date: string; items: string[] }[] = [
  { date: '2026-12-22', items: [
    '右上角新增「我的」：定好的日子、家里的日子、提醒都在这一页。',
    '新增「我们家的一年」：家里的生日、忌日、过节和定好的事排在一张上。',
    '新增「提醒」：初一十五、节气节日、每天一句，订一次就进手机日历，自己更新。',
    '今日页多了一行「明天怎么样」，上次看的那件事也能接着看。',
    '推算里解梦每天免费三个，小六壬每天一次，宿曜、神诞、古书论日、眼跳天天免费。',
    '按月看吉日加了「领证」，只列工作日；开业、搬家等能一次看完全年。',
    '年后初四到初八开工、小年祭灶，网页上直接写明几点好。',
    '「按事看吉日」可以搜了，写「提车」「乔迁」都找得到。',
    '会员快到期时，可以把那天加到手机日历，前一天提醒你。',
    '选好的日子可以加到手机日历，前一天晚上会提醒你。',
    '只有那几天能办？选「我只有这几天能办」，比一比哪天最合适。',
    '月历上，好日子碰上放假，角上的「休」「班」看得更清楚。',
    '写下做的梦，先用大白话告诉你多半是什么意思，老书的重话收在后面。',
    '今日页先说这天怎么样，再说几点好；填过生日的，还有一句按《宿曜经》写给你的话。',
    '新增「按月看吉日」：结婚、搬家、开业、出行、提车、签约，每个月哪天好，打开网页就能看。',
    '分享链接会写明是哪天、办什么事、好不好，对方不用点开也看得到。',
  ] },
  { date: '2026-12-21', items: [
    '定下日子以后，今日页会写着还有几天。',
    '推算结果、最好的那一天都能存成图片，发给家人看。',
  ] },
  { date: '2026-12-20', items: [
    '电脑和手机的版面重新排过，日期、月份、时刻的填写框都改成中文。',
    '修房、动土先说清楚：哪一段日子不能动，哪一段可以。',
  ] },
  { date: '2026-12-19', items: [
    '解梦收进《梦林玄解》，能查到的梦更多了。',
    '家里办白事，可以把入殓、出殡、安葬和戴孝一次排好。',
    '在纽约、洛杉矶、伦敦等海外城市，打开今日页更快，时辰按当地的钟点。',
  ] },
  { date: '2026-12-17', items: ['分享图重新设计：日子和结论用大字写，一眼看得清。'] },
  { date: '2026-12-16', items: ['推算每一项都先给一句结论，再说怎么用，细节收在后面。'] },
  { date: '2026-12-15', items: ['推算新增 12 项，古书怎么说这一天、这一年也写得更全。'] },
  { date: '2026-12-14', items: ['新增「按事看吉日」网页：不打开黄历，也能先看每件事最近哪天好。'] },
  { date: '2026-12-13', items: ['择日古书由七部增加到八部，加入《剋择讲义》，专门再核一遍忌日。'] }, // 第十轮 p33-N3；日期照 CHANGELOG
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
    '择日古书由五部增加到七部，说可以的、说不宜的都写出来。',
    '一天十二个时辰，写明哪几个好、哪几个要避开。',
    '填上家人的生日和房子朝向，挑日子会避开和家里相冲的日子。',
    '新增起名、满月酒、剃胎头，页面可以换成繁体字。',
  ] },
];

const INTRO = `问卦•黄历是一款中文黄历，按要办的事挑日子。搬家、结婚、开业、出行等 ${PICK_COUNT} 件事，对照${BOOKS_N}择日古书，告诉你哪天好、哪天别用、为什么；几部书说法不一，也照实写出来。没有广告，不用登录就能查每天的宜忌。由 Wengua Labs 出品，网页版在 wengualabs.com/huangli。`;
const SHOTS = [['hero', '「今日」：这天怎么样、几点好、宜什么忌什么'], ['app-month', '「选日子」：一个月里哪天能搬家'], ['app-dream', '「解梦」：先说白话，再看老书怎么说']] as const;
const day = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

export function gengxinPage(hant: boolean): string {
  const body = `<nav class="crumb" aria-label="位置"><a href="/huangli/">问卦•黄历</a> › <span>更新记录</span></nav>
<h1>更新记录<span class="sub">最近改了什么</span></h1>
${GENGXIN.map((g) => `<section class="card"><h2><time datetime="${g.date}">${day(g.date)}</time></h2><ul>${g.items.map((x) => `<li>${x}</li>`).join('')}</ul></section>`).join('\n')}
<section class="plain" id="media"><h2>媒体素材</h2>
<p>写文章、做介绍可以直接用下面的文字和图片，请不要改动标志。</p>
<h3>一段介绍</h3>
<blockquote>${INTRO}</blockquote>
<h3>标志</h3>
<p class="logos"><img src="/huangli/app/icon-192.png" width="96" height="96" alt="问卦•黄历的标志"><span><a href="/huangli/app/icon-512.png" download>下载大图</a><br><a href="/huangli/img/icon.svg" download>下载矢量图</a></span></p>
<h3>软件画面</h3>
<ul class="shots">${SHOTS.map(([f, t]) => `<li><a href="/huangli/img/${f}${hant ? '-fan' : ''}.webp" download><img src="/huangli/img/${f}${hant ? '-fan' : ''}.webp" width="${f === 'hero' ? 390 : 440}" height="${f === 'hero' ? 800 : 956}" loading="lazy" alt="${t}"></a><p>${t}</p></li>`).join('')}</ul>
<h3>联系我们</h3>
<p>采访、转载，或者有问题想告诉我们，写信到 <a href="mailto:support@wengualabs.com">support@wengualabs.com</a>。</p></section>
<p><a class="btn" href="/huangli/app/">打开黄历 ›</a></p>`;
  return page(body, { title: '更新记录与媒体素材 · 问卦•黄历', desc: '问卦•黄历最近改了什么，一条一句说清；底下有标志、软件画面和一段可以直接引用的介绍。', canon: '/huangli/app/gengxin' }, '', hant);
}
