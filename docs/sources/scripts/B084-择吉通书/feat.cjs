// per-date features for 1984-02 .. 2044-02
const {Solar}=require('D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript');
const fs=require('fs');
const Z='子丑寅卯辰巳午未申酉戌亥';
const CHONG=b=>Z[(Z.indexOf(b)+6)%12];
const YUEYAN={寅:'戌',卯:'酉',辰:'申',巳:'未',午:'午',未:'巳',申:'辰',酉:'卯',戌:'寅',亥:'丑',子:'子',丑:'亥'};
const XING={子:'卯',丑:'戌',寅:'巳',卯:'子',辰:'辰',巳:'申',午:'午',未:'丑',申:'寅',酉:'酉',戌:'未',亥:'亥'};
const HAI={子:'未',丑:'午',寅:'巳',卯:'辰',辰:'卯',巳:'寅',午:'丑',未:'子',申:'亥',酉:'戌',戌:'酉',亥:'申'};
const SHA3={申:['巳','午','未'],子:['巳','午','未'],辰:['巳','午','未'],寅:['亥','子','丑'],午:['亥','子','丑'],戌:['亥','子','丑'],亥:['申','酉','戌'],卯:['申','酉','戌'],未:['申','酉','戌'],巳:['寅','卯','辰'],酉:['寅','卯','辰'],丑:['寅','卯','辰']};
const TIANDE={寅:'丁',卯:'申',辰:'壬',巳:'辛',午:'亥',未:'甲',申:'癸',酉:'寅',戌:'丙',亥:'乙',子:'巳',丑:'庚'};
const YUEDE={寅:'丙',午:'丙',戌:'丙',亥:'甲',卯:'甲',未:'甲',申:'壬',子:'壬',辰:'壬',巳:'庚',酉:'庚',丑:'庚'};
const out={};
let s=Solar.fromYmd(1984,1,25);
while(s.toYmd()<'2044-02-15'){
  const l=s.getLunar(); const n=s.next(1).getLunar();
  const mz=l.getMonthZhiExact(), dz=l.getDayZhiExact(), dg=l.getDayGanExact();
  const nj=n.getJieQi();
  const sha=SHA3[mz];
  const f={zx:l.getZhiXing(),xiu:l.getXiu(),mz,dz,dg,gz:l.getDayInGanZhiExact(),
    po:CHONG(mz)===dz, yan:YUEYAN[mz]===dz, xing:XING[mz]===dz, hai:HAI[mz]===dz,
    jie:sha[0]===dz, zai:sha[1]===dz, ysha:sha[2]===dz,
    lijue:['春分','秋分','夏至','冬至','立春','立夏','立秋','立冬'].includes(nj)?nj:'',
    tiande:TIANDE[mz]===dg||TIANDE[mz]===dz, yuede:YUEDE[mz]===dg,
    lm:l.getMonth(), ld:l.getDay(), yz:l.getYearZhiExact()};
  out[s.toYmd()]=f; s=s.next(1);
}
fs.writeFileSync('feat.json',JSON.stringify(out));
console.log(Object.keys(out).length);
