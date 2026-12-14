// 读 r14 的 B012《永宁通书》数据（照 docs/sources/scripts/B012-永宁通书/s7_zonghe.ts 的读法）
import { readFileSync } from 'node:fs';
const DATA = '/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data';
type Row = { name: string; cells: string[] };
const J = (f: string): { title: string; rows: Row[] }[] => JSON.parse(readFileSync(`${DATA}/${f}`, 'utf8')).tables;
const row = (f: string, name: string) => { for (const t of J(f)) { const r = t.rows.find((x) => x.name === name); if (r) return r; } throw new Error(name); };
const LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const days = (c: string) => c.split('、').map((s) => LD.indexOf(s)).filter((n) => n > 0);
const RJX = 'B012-dj1b-rijia-xiong.json';
export const CHIKOU = row(RJX, '赤口日').cells.map(days);
export const chikou = (f: any) => CHIKOU[Math.abs(f.lunarMonth) - 1].includes(f.lunarDay);
