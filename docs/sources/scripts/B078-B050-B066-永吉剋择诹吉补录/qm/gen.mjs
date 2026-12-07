// Expected 得奇得门 hours per B078 卷十四 method (地盘奇 fixed; 值使 door follows hour palace; 中五寄坤).
// usage: node gen.mjs 宫 阳|阴 局   -> prints expected lines in transcription format
const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
const ring = [1, 8, 3, 4, 9, 2, 7, 6]; // 后天 clockwise: 坎艮震巽离坤兑乾
const door0 = { 1: '休', 8: '生', 3: '伤', 4: '杜', 9: '景', 2: '死', 7: '惊', 6: '开' };
const gname = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
const step = (p, k, yang) => ((((p - 1 + (yang ? k : -k)) % 9) + 9) % 9) + 1;
export function stems(ju, yang) { // palace -> stem (地盘)
  const order = '戊己庚辛壬癸丁丙乙', m = {};
  for (let i = 0; i < 9; i++) m[step(ju, i, yang)] = order[i];
  return m;
}
export function doorsAt(zhishiPal, hourPal) { // palace -> door
  const zp = zhishiPal === 5 ? 2 : zhishiPal, hp = hourPal === 5 ? 2 : hourPal;
  const sh = ring.indexOf(hp) - ring.indexOf(zp), m = {};
  ring.forEach((p, i) => { m[ring[((i + sh) % 8 + 8) % 8]] = door0[p]; });
  return m;
}
export function expected(pal, yang, ju) {
  const st = stems(ju, yang), qi = st[pal];
  const out = [];
  for (let x = 0; x < 6; x++) { // 旬 甲子 甲戌 甲申 甲午 甲辰 甲寅
    const fp = step(ju, x, yang); // 符头 palace
    const hrs = [];
    for (let k = 0; k < 10; k++) {
      const n = x * 10 + k, gz = G[n % 10] + Z[n % 12];
      const hp = step(fp, k, yang), d = doorsAt(fp, hp)[pal];
      if ('休生开'.includes(d)) hrs.push(gz + d);
    }
    out.push({ fu: G[0] + Z[(x * 10) % 12], fp, hrs });
  }
  return { qi, out };
}
if (process.argv[1].endsWith('gen.mjs') && process.argv[2]) {
  const pal = +Object.keys(gname).find(k => gname[k] === process.argv[2]);
  const e = expected(pal, process.argv[3] === '阳', +process.argv[4]);
  console.log(e.qi);
  for (const b of e.out) console.log(`${b.fu}${b.fp}: ${b.hrs.join(' ')}`);
}
