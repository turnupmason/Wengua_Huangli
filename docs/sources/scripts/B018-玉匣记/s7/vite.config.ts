/** B018 S7：在内存里给 server/yuxiaji.ts 打 patches.ts 的假设改法（B018_PATCH=编号）；不设则原样。不改仓库文件。 */
import { PATCHES } from './patches';

export default {
  plugins: [{
    name: 'b018-patch',
    enforce: 'pre',
    transform(code, id) {
      const key = process.env.B018_PATCH;
      if (!key || !id.endsWith('/server/yuxiaji.ts')) return null;
      let out = code;
      for (const e of PATCHES[key].edits) {
        const from = e.after ? out.indexOf(e.after) : 0;
        if (from < 0) throw new Error(`${key}: 找不到 ${e.after}`);
        const i = out.indexOf(e.find, from);
        if (i < 0) throw new Error(`${key}: 找不到 ${e.find}`);
        out = out.slice(0, i) + e.replace + out.slice(i + e.find.length);
      }
      return out;
    },
  }],
};
