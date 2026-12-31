// 矮屏（手机横屏、放大 400%）逐页点开菜单：要在页头下面、没被盖住、页面不自己滚。用法：NODE_PATH=…/node_modules node docs/site/menu-landscape.cjs http://127.0.0.1:端口 [截图目录]
const {webkit}=require('playwright');(async()=>{const b=await webkit.launch(),B=process.argv[2];
for(const [w,h] of [[844,390],[667,375],[640,360],[320,256]])for(const u of ['/','/meihua','/huangli/','/huangli/zeri/','/huangli/zeri/ruxue','/support','/privacy','/nope']){
const p=await b.newPage({viewport:{width:w,height:h}});await p.goto(B+u);await p.waitForTimeout(250);
const btn=p.locator('.sn-menu>summary, button.sn-menu, .sn .mn, .sn button[aria-label*="菜单"]').first();await btn.click();await p.waitForTimeout(250);
const r=await p.evaluate(()=>{const n=[...document.querySelectorAll('.sn nav,header nav,.sn-links,.ln')].find(x=>x.getBoundingClientRect().height>60);if(!n)return 'none';const c=n.getBoundingClientRect(),a=n.querySelector('a').getBoundingClientRect(),e=document.elementFromPoint(a.left+20,a.top+20);return [Math.round(scrollY),Math.round(c.top),Math.round(c.bottom),n.contains(e)?'ok':'COVERED',n.scrollHeight>n.clientHeight+1?'scroll':''].join(' ')});
console.log(w+'x'+h,u,r);if(process.argv[3]&&w===844&&/support|huangli\/$|zeri\/$/.test(u))await p.screenshot({path:process.argv[3]+'/land'+u.replace(/\//g,'_')+'.png'});await p.close()}await b.close()})()
