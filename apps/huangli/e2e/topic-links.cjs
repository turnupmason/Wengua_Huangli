// 本地已构建的专题站。用目录发现全部事项，逐一检查简繁切换、年月、点按区域与跳转目标。
// node e2e/topic-links.cjs http://127.0.0.1:端口/huangli/zeri/ [可选截图目录]
const { webkit } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = new URL(process.argv[2]);
if (!['127.0.0.1','localhost'].includes(base.hostname)) throw Error('仅供本地测试');
(async()=>{
 const b=await webkit.launch();
 try {
 const errors=[];
 for(const hant of [false,true]){
  const q=hant?'?lang=zh-Hant':'';
  const p=await b.newPage({locale:hant?'zh-TW':'zh-CN',timezoneId:'Asia/Shanghai',isMobile:true,hasTouch:true,
    viewport:hant?{width:390,height:844}:{width:320,height:690},colorScheme:hant?'dark':'light',serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+q);
  const hrefs=await p.locator('.grp .events a').evaluateAll(a=>a.map(x=>x.href));
  assert.equal(hrefs.length,117);
  assert.equal(new Set(hrefs).size,117);
  const targets=new Set(hrefs), extra=new Set(); // extra：按月页、应季页（第十轮起和同类事项放在一起），最后逐个打开一遍
  const jump=p.locator('.jump a');
  for(const link of await jump.all()){
   await link.click();
   const header=await p.evaluate(()=>document.querySelector('.sn').getBoundingClientRect().bottom);
   const y=await p.evaluate(()=>document.querySelector(location.hash).getBoundingClientRect().top);
   assert(y+1>=header,'目录标题被顶栏遮住 '+y+'/'+header);
  }
  for(const link of hrefs){
    const u=new URL(link), id=u.pathname.split('/').pop();
    assert.equal(u.search,q);
    assert.equal(u.origin,base.origin);
    const r=await p.goto(link,{waitUntil:'load'});
    assert.equal(r.status(),200);
    const d=await p.evaluate(()=>{
      const a=sel=>[...document.querySelectorAll(sel)];
      const href=sel=>document.querySelector(sel)?.getAttribute('href');
      return {
        lang:document.documentElement.lang,wide:document.documentElement.scrollWidth>innerWidth,
        h1:a('h1').length,rows:a('.rows a').map(x=>x.getAttribute('href')),siblings:a('.chips a').map(x=>x.href),
        og:document.querySelector('meta[property="og:url"]').content,canon:href('link[rel=canonical]'),
        cta:href('.cta a.btn'),go:href('.go'),toggle:href('a.lang'),
        small:a('.go,.lang,.crumb a,.btn,.ml,.chips a,.rows a,footer a').filter(x=>x.getBoundingClientRect().height<43.9).map(x=>x.className),
      };
    });
    const clean=u.pathname+u.search;
    assert.equal(d.lang,hant?'zh-Hant':'zh-CN',link);
    assert.equal(d.wide,false,link);
    assert.equal(d.h1,1,link);
    assert.equal(d.canon,'https://wengualabs.com'+clean);
    assert.equal(d.og,d.canon);
    assert.equal(d.toggle,u.pathname+(hant?'':'?lang=zh-Hant'));
    assert.equal(d.go,'/huangli/app/#/pick?e='+id);
    assert.equal(d.cta,d.go);
    // 一行一个日子：都落到选日子里这件事，或这件事的按月页；婚嫁先选生肖，没有这张表
    assert(d.rows.length>=(id==='jiaqu'?0:1),link);
    for(const item of d.rows) assert(item.startsWith('/huangli/app/#/pick?e='+id+'&m=')||item.startsWith('/huangli/zeri/'+id+'/20'),item);
    for(const sibling of d.siblings) if(!targets.has(sibling)) extra.add(sibling);
    assert.deepEqual(d.small,[],link+' 点击高度 '+d.small.join('/'));
    if(process.argv[3] && ['banjia','jiaqu','anzang'].includes(id)) await p.screenshot({path:path.join(process.argv[3],'qa7-'+id+(hant?'-tw':'')+'.png')});
  }
  for(const link of extra){
    const u=new URL(link);
    assert.equal(u.search,q,link);
    assert.match(u.pathname,/^\/huangli\/zeri\/[\w-]+(\/\d{4}-\d{2})?$/,link);
    assert.equal((await p.request.get(link)).status(),200,link);
  }
  console.log(hant?'繁体':'简体',hrefs.length,'页，另',extra.size,'个按月、应季页',await p.locator('.sn').count(),'个页头，目录锚点、简繁互链、月份、同类链接、触控高度、主链接均通过');
  await p.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1})
