const {Solar,Lunar,LunarYear}=require('D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript');
const fs=require('fs');
const NUM='〇一二三四五六七八九十';
function lday(d){ if(d<=10) return d==10?'初十':'初'+NUM[d]; if(d<20) return '十'+NUM[d-10]; if(d==20) return '二十'; if(d<30) return '廿'+NUM[d-20]; return '三十';}
const MN=['','正','二','三','四','五','六','七','八','九','十','十一','十二'];
const ZHI='子丑寅卯辰巳午未申酉戌亥';
const W='日一二三四五六';
fs.mkdirSync('expected',{recursive:true});
for(let y=1984;y<=2043;y++){
  const ly=LunarYear.fromYear(y);
  let txt=`# 农历${y}年 ${ly.getGanZhi()}  (lunar-javascript 1.7.7 推算；北京时间)\n`;
  for(const m of ly.getMonths()){
    if(m.getYear()!==y) continue;
    const mi=m.getMonth(); const leap=mi<0; const am=Math.abs(mi);
    const first=Lunar.fromYm?null:null;
    const f=Lunar.fromYmd(y,mi,1);
    txt+=`\n## ${leap?'闰':''}${MN[am]}月${m.getDayCount()==30?'大':'小'} ${Lunar.fromYmd(y,mi,15).getMonthInGanZhiExact()}\n`;
    txt+='公历|星期|农历|干支|五行|建除|天星|子时|节气(时辰)\n';
    for(let d=1;d<=m.getDayCount();d++){
      const l=Lunar.fromYmd(y,mi,d); const s=l.getSolar();
      let jq=l.getJieQi();
      if(jq){ const t=l.getJieQiTable()[jq]; const h=t.getHour(); jq+=ZHI[Math.floor((h+1)/2)%12]+`(${String(h).padStart(2,'0')}:${String(t.getMinute()).padStart(2,'0')})`; }
      txt+=[s.toYmd(),W[s.getWeek()],lday(d),l.getDayInGanZhiExact(),l.getDayNaYin().slice(-1),l.getZhiXing(),l.getXiu(),l.getTimes()[0].getGanZhi(),jq].join('|')+'\n';
    }
  }
  fs.writeFileSync(`expected/${y}.txt`,txt);
}
