const {Solar}=require('D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript');
const Z='子丑寅卯辰巳午未申酉戌亥';const out={};
let s=Solar.fromYmd(1984,1,1);
while(s.toYmd()<'2044-03-01'){const l=s.getLunar();const j=l.getCurrentJieQi();
 if(j&&j.getSolar().toYmd()===s.toYmd()){const t=j.getSolar();out[s.toYmd()]={name:j.getName(),zhi:Z[Math.floor((t.getHour()+1)/2)%12],time:t.toYmdHms()};}
 s=s.next(1);}
require('fs').writeFileSync('jq.json',JSON.stringify(out));console.log(Object.keys(out).length,out['2001-12-22']);
