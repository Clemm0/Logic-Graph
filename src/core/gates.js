//
export const GATES = {
  AND: { min: 2, shape: "AND", inv: false, fn: (v) => v.every((x) => x) },
  NAND: { min: 2, shape: "AND", inv: true, fn: (v) => !v.every((x) => x) },
  OR: { min: 2, shape: "OR", inv: false, fn: (v) => v.some((x) => x) },
  NOR: { min: 2, shape: "OR", inv: true, fn: (v) => !v.some((x) => x) },
  XOR: { min: 2, shape: "XOR", inv: false, fn: (v) => v.filter((x) => x).length % 2 === 1 },
  XNOR: { min: 2, shape: "XOR", inv: true, fn: (v) => v.filter((x) => x).length % 2 === 0 },
  NOT: { min: 1, max: 1, shape: "BUF", inv: true, fn: (v) => !v[0] },
  BUF: { min: 1, max: 1, shape: "BUF", inv: false, fn: (v) => !!v[0] },
  MUX: { 
    min: 3, 
    shape: "MUX", 
    inv: false, 
    fn: (v) => {
      const n = v.length;
      let k = 1;
      while ((1 << k) + k < n) k++;
      const data = v.slice(0, n - k);
      let idx = 0;
      for (let i = 0; i < k; i++) idx = (idx << 1) | (v[n - k + i] ? 1 : 0);
      return !!data[idx];
    } 
  }
};

export const CUSTOM_GATES = {};

export function resetCustomMuxes() {
  Object.keys(CUSTOM_GATES).forEach(k => {
    delete GATES[k];
    delete CUSTOM_GATES[k];
  });
}

export function defineCustomMux(name, ops) {
  const numOps = ops.length;
  if (numOps < 2 || (numOps & (numOps - 1)) !== 0) {
    throw new Error(`Custom MUX "${name}" needs a power of 2 operations (2, 4, 8). Got ${numOps}.`);
  }
  const selBits = Math.log2(numOps);
  for (const op of ops) {
    if (!GATES[op]) throw new Error(`Custom MUX "${name}" has an unknown gate operation: "${op}"`);
  }
  
  CUSTOM_GATES[name] = {
    min: 2 + selBits,
    max: 2 + selBits,
    shape: "MUX",
    inv: false,
    isCustom: true,
    fn: (v) => {
      const data = v.slice(0, 2);
      let sel = 0;
      for (let i = 0; i < selBits; i++) sel = (sel << 1) | (v[2 + i] ? 1 : 0);
      return GATES[ops[sel]].fn(data);
    }
  };
  GATES[name] = CUSTOM_GATES[name];
}

export const INVERSE = { AND: "NAND", NAND: "AND", OR: "NOR", NOR: "OR", XOR: "XNOR", XNOR: "XOR" };
export const BASE = { AND: "AND", NAND: "AND", OR: "OR", NOR: "OR", XOR: "XOR", XNOR: "XOR" };
export const INVERTING = { NAND: 1, NOR: 1, XNOR: 1, NOT: 1 };