// 介绍页发布：site/huangli/ 抄到 dist/intro/，网页里的备注（给开发看的）去掉，样式和脚本压紧（2026-12-30 盲审：查看源代码能看到内部备注）
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { transformSync } from 'esbuild';

cpSync('../../site/huangli', 'dist/intro', { recursive: true });
const f = 'dist/intro/index.html';
const small = (code, loader) => transformSync(code, { loader, minifyWhitespace: true, minifySyntax: false, target: loader === 'js' ? 'es2017' : 'safari14', charset: 'utf8', legalComments: 'none' }).code.trim();
const html = readFileSync(f, 'utf8')
  .replace(/(<style[^>]*>)([^]*?)(<\/style>)/g, (_, a, b, c) => a + small(b, 'css') + c)
  .replace(/(<script>)([^]*?)(<\/script>)/g, (_, a, b, c) => a + small(b, 'js') + c)
  .replace(/<!--[^]*?-->\s*/g, '');
if (/<!--|\/\*|第[一二三四五六七八九十]+轮|r\d\d-\d|tests\//.test(html)) throw Error('介绍页里还有备注');
writeFileSync(f, html);
console.log('介绍页', readFileSync('../../site/huangli/index.html').length, '→', Buffer.byteLength(html));
