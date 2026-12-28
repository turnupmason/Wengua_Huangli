// 构建后直接在可控时钟上执行入口提示，验证 React 命中、丢失 load、慢网换栏等路径。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const html = readFileSync('dist/index.html','utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes('/PickView-'))[1];
assert(!script.includes('__LEAF_MODULES__'));
for (const mode of ['slow','save','late','partial','low','fast','unknown','dated','topic','deadline','offline','miss','leave','locked','today','phone']) {
  const files = [], listeners = new Set(), tasks = new Map();
  const react = {
    addEventListener(type,cb) { if (type === 'load') listeners.add(cb); },
    removeEventListener(type,cb) { if (type === 'load') listeners.delete(cb); },
  };
  const connection = mode === 'unknown' ? undefined : mode === 'fast' ? {downlink:10} :
    mode === 'low' ? {downlink:2, effectiveType:'4g'} : ['save','late','partial'].includes(mode) ? {saveData:true} : {effectiveType:'3g'};
  const location = {hash:mode === 'today' ? '#/today' : '#/pick' + (mode === 'dated' ? '?d=2027-01-12' : mode === 'topic' ? '?e=banjia' : '')};
  const env = { URLSearchParams, location, innerWidth: mode === 'phone' ? 390 : 1280 /* 手机上没选事、没点日子，用不到当天那一页，不排 */, navigator:{connection,onLine:true}, window:{},
    document:{ head:{appendChild(el){files.push(el.href)}},querySelector(){return react},createElement(){return {dataset:{}}} },
    localStorage:{getItem(){if(mode==='locked')throw Error('storage disabled');return null}},
    setTimeout(fn,ms){tasks.set(ms,fn);return ms},clearTimeout(id){tasks.delete(id)} };
  if (mode === 'late' || mode === 'partial') env.performance = { now: () => mode === 'late' ? 2600 : 900 };
  runInNewContext(script,env);
  const count = name => files.filter(f=>f.includes('/'+name+'-')&&f.endsWith('.js')).length;
  assert.equal(count('PickView'),mode==='today'?0:1,mode);
  if (mode==='today') assert.equal(count('TodayView'),1);
  if (mode === 'phone') { assert.equal(count('AlmanacLeaf'), 0); assert.equal(tasks.size, 0); continue; }
  const immediate = ['fast','unknown','dated','today','late'].includes(mode);
  assert.equal(count('AlmanacLeaf'),immediate?1:0,mode);
  assert.equal(count('DayDetail'),mode==='dated'?1:0);
  const staged = !immediate && !['topic','today'].includes(mode);
  assert.equal(tasks.has(mode === 'partial' ? 250 : 1150),staged,mode);
  if (mode==='offline') env.navigator.onLine=false;
  if (mode==='miss') env.window.__bootMiss=1;
  if (mode==='leave') location.hash='#/today';
  if(mode==='deadline')tasks.get(1150)();
  for (const cb of listeners) cb();
  assert.equal(count('AlmanacLeaf'),['topic','offline','miss','leave'].includes(mode)?0:1,mode);
  assert.equal(listeners.size,0);
  assert.equal(tasks.size,0);
  console.log(mode, files.map(x=>x.split('/').pop().split('-')[0]).join(' '));
}
// 在资源未齐的情况下，仅用入口内的月历先展示日期。快网保留原来的等待，避免控件闪现。
const waiting = readFileSync('scripts/pick-wait.js', 'utf8');
for (const [connection, expected] of [
  [undefined, 550], [{ effectiveType: '4g', downlink: 9 }, 550],
  [{ saveData: true }, 220], [{ effectiveType: '3g' }, 220], [{ rtt: 600 }, 220], [{ downlink: 2 }, 220],
]) {
  const timers = [];
  runInNewContext(waiting, {
    location: { hash: '#/pick', search: '' }, navigator: { connection },
    setTimeout(_fn, ms) { timers.push(ms); },
  });
  assert.deepEqual(timers, [expected]);
}
for (const [connection, elapsed, expected] of [
  [{ saveData: true }, 80, 140], [{ saveData: true }, 3000, 0],
  [{ effectiveType: '2g' }, 220, 0], [{ downlink: 1.5 }, 760, 0],
  [{ effectiveType: '4g', downlink: 10 }, 100, 550], [undefined, 5000, 0],
]) {
  const timers = [];
  let shown = 0;
  runInNewContext(waiting, {
    location: { hash: '#/pick', search: '' }, navigator: { connection },
    performance: { now: () => elapsed },
    document: { querySelector(selector) { assert.equal(selector, '#root .boot-lines'); shown++; return null; } },
    setTimeout(_fn, ms) { timers.push(ms); },
  });
  assert.equal(shown, Number(expected === 0));
  assert.deepEqual(timers, expected === 0 ? [] : [expected]);
}
console.log('普通、限速、省流量、高延迟与入口迟到时快速月历等待时间通过');
