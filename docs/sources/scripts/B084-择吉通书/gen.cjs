const {Solar}=require('D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript');
const fs=require('fs');
const NUM='〇一二三四五六七八九十';
function lday(d){ if(d<=10) return d==10?'初十':'初'+NUM[d]; if(d<20) return '十'+NUM[d-10]; if(d==20) return '二十'; if(d<30) return '廿'+NUM[d-20]; return '三十';}
const W='日一二三四五六';
const out=[];
let s=Solar.fromYmd(1984,1,1);
while(s.getYear()<2044||s.getMonth()<3){
  const l=s.getLunar();
  const jq=l.getJieQi();
  out.push({d:s.toYmd(),w:W[s.getWeek()],lm:l.getMonth(),ld:l.getDay(),lds:lday(l.getDay()),gz:l.getDayInGanZhiExact(),ny:l.getDayNaYin().slice(-1),zx:l.getZhiXing(),xiu:l.getXiu(),zi:l.getTimes()[0].getGanZhi(),jq});
  s=s.next(1);
}
fs.writeFileSync('expected.json',JSON.stringify(out));
console.log(out.length, out[33], out[40]);
