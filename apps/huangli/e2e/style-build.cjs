// 构建不能把单个文件缺失的右括号留到拼接后再修补，否则后面的全局样式会一起落入媒体查询。
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { readFileSync } = require('node:fs');
(async () => {
  const { resolveConfig } = await import('vite');
  const config = await resolveConfig({ mode: 'site' }, 'build');
  const check = config.plugins.find(p => p.name === 'huangli-check-styles');
  assert(check);
  const id = resolve('src/ui/pick.css').replaceAll('\\', '/');
  await check.transform(readFileSync(id, 'utf8'), id);
  await assert.rejects(check.transform('@media (min-width:1000px) { .pick-join { margin:0 }', id), /Expected "}"|css-syntax-error/);
  console.log('月历样式通过，缺失右括号的媒体查询被构建拦截');
})().catch(err => { console.error(err); process.exitCode = 1; });
