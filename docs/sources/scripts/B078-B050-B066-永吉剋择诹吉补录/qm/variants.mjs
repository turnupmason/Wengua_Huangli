import { parse } from './diff.mjs';
const G='甲乙丙丁戊己庚辛壬癸',Z='子丑寅卯辰巳午未申酉戌亥';
const ring=[1,8,3,4,9,2,7,6], door0={1:'休',8:'生',3:'伤',4:'杜',9:'景',2:'死',7:'惊',6:'开'};
const gn={坎:1,坤:2,震:3,巽:4,乾:6,兑:7,艮:8,离:9};
const step=(p,k,y)=>((((p-1+(y?k:-k))%9)+9)%9)+1;
function exp(pal,y,ju,hj,zj){const out={};for(let x=0;x<6;x++){const fp=step(ju,x,y);for(let k=0;k<10;k++){const n=x*10+k,gz=G[n%10]+Z[n%12];const hp=step(fp,k,y);const zp=fp===5?zj:fp,h=hp===5?hj:hp;const sh=ring.indexOf(h)-ring.indexOf(zp);let d;ring.forEach((p,i)=>{if(ring[((i+sh)%8+8)%8]===pal)d=door0[p]});if('休生开'.includes(d))out[gz]=d;}}return out;}
const secs=parse();
for(const yy of ['阳','阴'])for(const hj of [2,8])for(const zj of [2,8]){let ok=0,bad=0;
 for(const s of secs){if(s.y!==yy)continue;const e=exp(gn[s.p],s.y==='阳',s.j,hj,zj);const got={};for(const b of Object.values(s.blocks))for(const h of b.hrs)got[h.gz]=h.door;
  const keys=new Set([...Object.keys(e),...Object.keys(got)]);for(const k of keys){if(e[k]===got[k])ok++;else bad++;}}
 console.log(yy,'时寄',hj,'值使寄',zj,'一致',ok,'不一致',bad);}
