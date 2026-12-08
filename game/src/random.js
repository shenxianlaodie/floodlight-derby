// A tiny seeded random source, so a screenshot scene with the same seed
// always plays out to the same frame.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return {
    next() {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
  };
}
