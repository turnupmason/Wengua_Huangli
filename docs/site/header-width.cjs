// 每个宽度量页头高度，应当一直是一行。用法：NODE_PATH=…/node_modules node docs/site/header-width.cjs http://127.0.0.1:端口 /huangli/ /huangli/zeri/ …
const {webkit}=require('playwright');(async()=>{const b=await webkit.launch();const B=process.argv[2],P=process.argv.slice(3);
for(const u of P){const p=await b.newPage({viewport:{width:300,height:700}});await p.goto(B+u);await p.waitForTimeout(900);const out=[];
for(let w=280;w<=460;w+=1){await p.setViewportSize({width:w,height:700});const h=await p.evaluate(()=>{const s=document.querySelector('.sn')||document.querySelector('header');return [Math.round(s.getBoundingClientRect().height),document.documentElement.scrollWidth>innerWidth?1:0].join('/')});if(!out.length||out[out.length-1][1]!==h)out.push([w,h])}
console.log(u,out.map(x=>x.join(':')).join('  '));await p.close()}
await b.close()})()
