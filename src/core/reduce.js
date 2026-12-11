// packages/logic-graph/src/core/reduce.js
import { MAX_GATE_FANIN } from "./constants.js";
import { INVERTING, BASE, INVERSE } from "./gates.js";
import { evaluate } from "./sim.js";
import { synthesize } from "./synthesize.js";
import { assemble } from "./parser.js";

export var circuitCost = (c) => ({ gates: c.gates.length, pins: c.gates.reduce((a, g) => a + g.ins.length, 0) });

export function reduceStructural(c) {
  let gates = c.gates.map((g) => ({ type: g.type, ins: g.ins.slice(), out: g.out, line: 0 }));
  const isOut = new Set(c.outputs);
  const log = [];
  
  const drv = () => {
    const d = {};
    gates.forEach((g) => { d[g.out] = g; });
    return d;
  };
  const fanout = () => {
    const f = {};
    gates.forEach((g) => g.ins.forEach((x) => { f[x] = (f[x] || 0) + 1; }));
    return f;
  };
  const rename = (from, to) => gates.forEach((g) => {
    g.ins = g.ins.map((x) => x === from ? to : x);
  });
  const live = (g) => gates.includes(g);
  
  for (let iter = 0; iter < 300; iter++) {
    let changed = false;
    
    gates.forEach((g) => {
      const base = BASE[g.type];
      if (base === "AND" || base === "OR") {
        const u = [...new Set(g.ins)];
        if (u.length !== g.ins.length) {
          log.push(`**Idempotent Law:** Removed duplicate input(s) on \`${g.out}\` (${g.type}).`);
          g.ins = u;
          changed = true;
        }
        if (g.ins.length === 1) {
          log.push(`**Single Input:** Simplified \`${g.out}\` from ${g.type} to ${INVERTING[g.type] ? "NOT" : "BUF"}.`);
          g.type = INVERTING[g.type] ? "NOT" : "BUF";
          changed = true;
        }
      } else if (base === "XOR") {
        const cnt = {};
        g.ins.forEach((x) => { cnt[x] = (cnt[x] || 0) + 1; });
        const odd = Object.keys(cnt).filter((x) => cnt[x] % 2 === 1);
        if (odd.length > 0 && odd.length !== g.ins.length) {
          log.push(`**XOR Identity:** Simplified XOR parity on \`${g.out}\`.`);
          g.ins = odd;
          changed = true;
        }
        if (g.ins.length === 1) {
          log.push(`**Single Input:** Simplified \`${g.out}\` from ${g.type} to ${g.type === "XNOR" ? "NOT" : "BUF"}.`);
          g.type = g.type === "XNOR" ? "NOT" : "BUF";
          changed = true;
        }
      }
    });

    for (const g of gates.slice()) {
      if (g.type === "BUF" && !isOut.has(g.out)) {
        log.push(`**Buffer Elimination:** Removed \`${g.out}\` and routed the signal directly.`);
        rename(g.out, g.ins[0]);
        gates = gates.filter((x) => x !== g);
        changed = true;
      }
    }
    
    {
      const d = drv(), f = fanout();
      for (const g of gates.slice()) {
        if (g.type !== "NOT" || !live(g)) continue;
        const inner = d[g.ins[0]];
        if (!inner || !live(inner)) continue;
        
        if (inner.type === "NOT") {
          log.push(`**Double Negation:** \`${inner.out}\` was inverted twice. Replaced with a direct connection.`);
          g.type = "BUF";
          g.ins = [inner.ins[0]];
          changed = true;
          continue;
        }
        if (INVERSE[inner.type] && !isOut.has(inner.out) && f[inner.out] === 1) {
          log.push(`**De Morgan's Law:** Merged NOT gate into \`${inner.out}\`, converting ${inner.type} to ${INVERSE[inner.type]}.`);
          g.type = INVERSE[inner.type];
          g.ins = inner.ins.slice();
          gates = gates.filter((x) => x !== inner);
          changed = true;
        }
      }
    }
    
    {
      const d = drv(), f = fanout();
      for (const g of gates.slice()) {
        const base = BASE[g.type];
        if (!base || !live(g)) continue;
        let again = true;
        while (again) {
          again = false;
          for (let i = 0; i < g.ins.length; i++) {
            const x = g.ins[i], inner = d[x];
            if (!inner || !live(inner) || inner === g || inner.type !== base) continue;
            if (isOut.has(x) || f[x] !== 1) continue;
            const merged = g.ins.slice(0, i).concat(inner.ins, g.ins.slice(i + 1));
            if (merged.length > MAX_GATE_FANIN) continue;
            
            log.push(`**Cascade Merge:** Combined cascading ${base} gates into a single ${base} gate.`);
            g.ins = merged;
            gates = gates.filter((y) => y !== inner);
            f[x] = 0;
            changed = true;
            again = true;
            break;
          }
        }
      }
    }
    
    {
      const d = drv(), f = fanout();
      for (const g of gates.slice()) {
        const base = BASE[g.type];
        if (base !== "AND" && base !== "OR" || !live(g)) continue;
        const dual = base === "AND" ? "OR" : "AND";
        for (let i = 0; i < g.ins.length; i++) {
          const x = g.ins[i], inner = d[x];
          if (!inner || !live(inner) || inner.type !== dual || isOut.has(x) || f[x] !== 1) continue;
          const others = g.ins.filter((_, k) => k !== i);
          if (inner.ins.some((y) => others.includes(y))) {
            log.push(`**Absorption Law:** Removed redundant sub-expression in \`${g.out}\`.`);
            g.ins = others;
            gates = gates.filter((y) => y !== inner);
            changed = true;
            break;
          }
        }
      }
    }
    
    {
      const seen = new Map();
      for (const g of gates.slice()) {
        if (!live(g)) continue;
        const key = g.type + "|" + [...g.ins].sort().join(",");
        const prev = seen.get(key);
        if (!prev) {
          seen.set(key, g);
          continue;
        }
        let keep = prev, drop = g;
        if (isOut.has(drop.out)) {
          if (isOut.has(keep.out)) continue;
          keep = g;
          drop = prev;
          seen.set(key, keep);
        }
        
        log.push(`**Gate Sharing:** Found duplicate ${g.type} gates. Merged \`${drop.out}\` into \`${keep.out}\`.`);
        rename(drop.out, keep.out);
        gates = gates.filter((y) => y !== drop);
        changed = true;
      }
    }
    
    {
      const f = fanout(), n0 = gates.length;
      gates = gates.filter((g) => isOut.has(g.out) || f[g.out]);
      if (gates.length !== n0) {
        log.push(`**Dead Code:** Removed unused logic gates.`);
        changed = true;
      }
    }
    
    if (!changed) break;
  }
  
  const finalCircuit = assemble(gates, c.inputs);
  finalCircuit.log = log;
  return finalCircuit;
}

export function verifyEquivalent(c, circuit, consts, all) {
  consts = consts || {};
  const check = (ins, ref) => {
    const v = circuit ? evaluate(circuit, ins) : {};
    return c.outputs.every((o) => (o in consts ? consts[o] : v[o]) === ref[o]);
  };
  if (all) {
    return all.every((row) => {
      const ins = {};
      c.inputs.forEach((x) => { ins[x] = row[x]; });
      return check(ins, row);
    }) ? "exact" : "FAILED";
  }
  let seed = 1234567;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (let k = 0; k < 4096; k++) {
    const ins = {};
    c.inputs.forEach((x) => { ins[x] = rnd() < 0.5 ? 0 : 1; });
    if (!check(ins, evaluate(c, ins))) return "FAILED";
  }
  return "sampled";
}

export function reduceCircuit(c, all, method) {
  const cands = [];
  const add = (m) => {
    const r = m === "structural" ? { circuit: reduceStructural(c), consts: {} } : synthesize(c, all, m);
    r.method = m;
    r.after = r.circuit ? circuitCost(r.circuit) : { gates: 0, pins: 0 };
    cands.push(r);
  };
  if (method === "best") {
    add("structural");
    if (all) ["sop", "pos", "nand", "nor"].forEach(add);
  } else {
    add(method);
  }
  cands.sort((a, b) => a.after.gates - b.after.gates || a.after.pins - b.after.pins);
  const best = cands[0];
  best.before = circuitCost(c);
  best.verified = verifyEquivalent(c, best.circuit, best.consts, all);
  return best;
}