// S7 影响天数（2026–2035 十年）：NODE_PATH=apps/huangli/node_modules node docs/sources/scripts/B066-诹吉便览/impact-days.cjs 8甲辰 …（参数：节气月＋日干支）
const {Solar}=require('lunar-javascript');
const Z='子丑寅卯辰巳午未申酉戌亥';
const y=require(require('path').join(__dirname,'../../data/B007-yuebiao.json'));
const want=process.argv.slice(2); // "8甲辰" etc
let c={},bj=0,n=0,ckt=0,ckm=0;const G='甲乙丙丁戊己庚辛壬癸';
const KE={甲:'戊',乙:'己',丙:'庚',丁:'辛',戊:'壬',己:'癸',庚:'甲',辛:'乙',壬:'丙',癸:'丁'};// 干克
for(let t=Date.UTC(2026,0,1);t<Date.UTC(2036,0,1);t+=864e5){const d=new Date(t);const l=Solar.fromYmd(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()).getLunar();
 const m=(Z.indexOf(l.getMonthZhiExact())-2+12)%12+1;const gz=l.getDayInGanZhi();n++;
 const k=m+gz;if(want.includes(k))c[k]=(c[k]||0)+1;
 if((y.months[m].日[gz].吉神||[]).includes('不将'))bj++;
 const yg=l.getYearGanExact(),yz=l.getYearZhiExact(),dg=gz[0],dz=gz[1];
 const chong=(a,b)=>(Z.indexOf(a)+6)%12==Z.indexOf(b);
 if(chong(yz,dz)&&(KE[dg]==yg||KE[yg]==dg))ckt++;
 const mg=l.getMonthGanExact(),mz=l.getMonthZhiExact();if(chong(mz,dz)&&(KE[dg]==mg||KE[mg]==dg))ckm++;
}
console.log('days',n,'不将',bj,'冲魁太岁(含受魁)',ckt,'冲魁月令(含受魁)',ckm,JSON.stringify(c));
