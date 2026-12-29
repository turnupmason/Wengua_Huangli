/** 同一个问题只算一次（结果别改动）；记满 max 条清空重来。 */
export const memo = <K, V>(fn: (k: K) => V, max = 5000) => {
  const m = new Map<K, V>();
  return (k: K): V => { let v = m.get(k); if (v === undefined) { if (m.size >= max) m.clear(); m.set(k, (v = fn(k))); } return v; };
};
