// 用法：node 通知.cjs <编号> <第几天> [几点]——打开之前跑。列出上次打开以后手机响过的提醒，和这天桌面小组件显示的字。
const fs = require('fs'), path = require('path'); const [who, day, at = '08:10'] = process.argv.slice(2);
const dir = path.join(__dirname, '..', who), last = JSON.parse(fs.readFileSync(path.join(dir, 'days.json'), 'utf8')).at(-1);
const ls = Object.fromEntries((JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8')).origins[0]?.localStorage ?? []).map((x) => [x.name, x.value]));
const now = Date.parse(`2026-12-22T${at}:00+08:00`) + day * 864e5, from = Date.parse('2026-12-22T00:00:00+08:00') + last * 864e5;
const say = (t) => new Date(t).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
const rang = JSON.parse(ls['_app.notices'] || '[]').map((n) => ({ ...n, t: Date.parse(n.schedule.at) })).filter((n) => n.t > from && n.t <= now).sort((a, b) => a.t - b.t);
console.log(ls['_app.allow'] === 'granted' ? `上次第 ${last} 天以后响过 ${rang.length} 次` : '没开过提醒，手机没响过');
for (const n of rang) console.log(`  ${say(n.t)}  ${n.title}｜${n.body}`);
const w = ls['_app.widget'] && JSON.parse(ls['_app.widget']), d = new Date(now + 8 * 36e5).toISOString().slice(0, 10), x = w?.days.find((y) => y.d === d);
console.log('桌面小组件：', x ? `${x.d} ${x.w} ${x.l} ${x.n}｜${x.t}｜宜 ${x.yi.join('、')}｜忌 ${x.ji.join('、')}｜${w.picks.filter((k) => k.d >= d).slice(0, 2).map((k) => `${k.name} ${k.d}`).join('；')}` : w ? '（数据过期，显示「打开看看」）' : '没有');
