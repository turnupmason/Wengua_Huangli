// B078 疑误核定用：在已收他书机读数据里找同名逐月神煞（AI 编写；创始人 2026-12-06 授权默认审定）
// 用法：node ref.mjs 神煞名 [神煞名…]   查 docs/sources/data 下 B007 B008 B013 B015 B050 B066 B079 B084 各 JSON
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../../data');
const T2S = { 賊: '贼', 龍: '龙', 會: '会', 廢: '废', 馬: '马', 殺: '杀', 煞: '杀', 紅: '红', 嘴: '嘴', 離: '离', 虛: '虚', 敗: '败', 風: '风', 歲: '岁', 財: '财', 臥: '卧', 長: '长', 閉: '闭', 波: '波', 贏: '赢', 嬴: '赢', 魁: '魁', 罡: '罡', 錯: '错', 陰: '阴', 陽: '阳', 喪: '丧', 復: '复', 曜: '曜', 禄: '禄', 祿: '禄', 劍: '剑', 鋒: '锋', 觸: '触', 轉: '转', 絕: '绝', 煙: '烟', 號: '号', 厭: '厌', 對: '对', 時: '时', 隔: '隔', 痕: '痕', 傷: '伤', 滅: '灭', 沒: '没', 瘟: '瘟', 鬼: '鬼', 窮: '穷', 耗: '耗', 嗣: '嗣', 惡: '恶', 頭: '头', 刃: '刃', 喜: '喜', 開: '开', 門: '门', 關: '关', 遊: '游', 蠶: '蚕', 囊: '囊', 圓: '圆', 帶: '带', 墓: '墓', 黃: '黄', 黑: '黑', 劫: '劫', 災: '灾', 勾: '勾', 絞: '绞', 獨: '独', 擒: '擒', 寡: '寡', 雄: '雄', 荒: '荒', 蕪: '芜', 歸: '归', 亡: '亡', 刀: '刀', 砧: '砧', 斧: '斧', 魯: '鲁', 班: '班', 鬥: '斗', 樑: '梁', 橋: '桥', 鳳: '凤' };
const s = (x) => [...String(x)].map((c) => T2S[c] ?? c).join('').replace(/煞/g, '杀');
const M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const seq = (v) => {
  if (Array.isArray(v) && v.length === 12 && v.every((x) => typeof x !== 'object' || Array.isArray(x))) return v.map((x) => (Array.isArray(x) ? x.join('/') : x)).join(' ');
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const ks = Object.keys(v);
    for (const set of [M, M.map((m) => m + '月'), Array.from({ length: 12 }, (_, i) => String(i + 1))]) if (set.every((k) => ks.includes(k))) return set.map((k) => (Array.isArray(v[k]) ? v[k].join('/') : typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k])).join(' ');
    if (['春', '夏', '秋', '冬'].every((k) => ks.includes(k))) return ['春', '夏', '秋', '冬'].map((k) => `${k}:${[].concat(v[k]).join('/')}`).join(' ');
  }
  return null;
};
const targets = process.argv.slice(2).map(s);
const files = readdirSync(dir).filter((f) => /^B(007|008|013|015|050|066|079|084|081|083)-.*\.json$/.test(f));
for (const f of files) {
  let j; try { j = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
  const walk = (o, path, label) => {
    if (!o || typeof o !== 'object') return;
    const name = s(o.name ?? o['名'] ?? o.title ?? '');
    for (const t of targets) {
      if (name && name.includes(t)) for (const k of ['months', 'values', 'rows', '正至十二', 'monthly', 'm', '逐月']) { const q = seq(o[k]); if (q) console.log(`${t}\t${f}\t${path}\t${name}\t${q}`); }
    }
    for (const [k, v] of Object.entries(o)) {
      const kk = s(k);
      for (const t of targets) if (kk.includes(t)) { const q = seq(v) ?? (typeof v === 'string' && v.length < 120 ? v : null); if (q) console.log(`${t}\t${f}\t${path}/${k}\t${label}\t${q}`); }
      walk(v, `${path}/${k}`.slice(-80), label);
    }
  };
  walk(j, '', '');
}
