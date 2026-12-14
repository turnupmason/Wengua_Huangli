const {Solar}=require('D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript');
const X='角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const S='虚奎毕鬼翼氐箕';
function info(y,m,d){const s=Solar.fromYmd(y,m,d),l=s.getLunar();
 const gz=l.getDayInGanZhi(); const xiu=l.getXiu();
 // back to 甲子
 let k=0,t=s; while(t.getLunar().getDayInGanZhi()!=='甲子'){t=t.next(-1);k++;}
 const head=t.getLunar().getXiu(); const yuan=S.indexOf(head)+1;
 const zi=X[(X.indexOf(head)+12*k)%28];
 return {date:`${y}-${m}-${d}`,gz,xiu,lunar:`${l.getMonth()}月${l.getDay()}`,week:s.getWeek(),jiazi:t.toYmd(),k,head,yuan,ziShiQin:zi,yearXiu:X[((6+(y-1504))%28+28)%28]};}
for (const a of [[2026,12,6],[2024,2,10],[2000,1,1]]) console.log(JSON.stringify(info(...a)));
