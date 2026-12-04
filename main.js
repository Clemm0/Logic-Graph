var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.js
var main_exports = {};
__export(main_exports, {
  default: () => LogicGraphPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian7 = require("obsidian");

// src/core/gates.js
var GATES = {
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
      while ((1 << k) + k < n)
        k++;
      const data = v.slice(0, n - k);
      let idx = 0;
      for (let i = 0; i < k; i++)
        idx = idx << 1 | (v[n - k + i] ? 1 : 0);
      return !!data[idx];
    }
  }
};
var CUSTOM_GATES = {};
function resetCustomMuxes() {
  Object.keys(CUSTOM_GATES).forEach((k) => {
    delete GATES[k];
    delete CUSTOM_GATES[k];
  });
}
function defineCustomMux(name, ops) {
  const numOps = ops.length;
  if (numOps < 2 || (numOps & numOps - 1) !== 0) {
    throw new Error(`Custom MUX "${name}" needs a power of 2 operations (2, 4, 8). Got ${numOps}.`);
  }
  const selBits = Math.log2(numOps);
  for (const op of ops) {
    if (!GATES[op])
      throw new Error(`Custom MUX "${name}" has an unknown gate operation: "${op}"`);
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
      for (let i = 0; i < selBits; i++)
        sel = sel << 1 | (v[2 + i] ? 1 : 0);
      return GATES[ops[sel]].fn(data);
    }
  };
  GATES[name] = CUSTOM_GATES[name];
}
var INVERSE = { AND: "NAND", NAND: "AND", OR: "NOR", NOR: "OR", XOR: "XNOR", XNOR: "XOR" };
var BASE = { AND: "AND", NAND: "AND", OR: "OR", NOR: "OR", XOR: "XOR", XNOR: "XOR" };
var INVERTING = { NAND: 1, NOR: 1, XNOR: 1, NOT: 1 };

// src/core/constants.js
var HARD_MAX_INPUTS = 32;
var HARD_MAX_GATES = 256;
var ANALYSIS_MAX_INPUTS = 12;
var MAX_GATE_FANIN = 6;
var HARD_MAX_MUX_INPUTS = 16;
var DEFAULT_MAX_MUX_INPUTS = 8;
var ID_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
var clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
var DEFAULT_MAX_INPUTS = 12;
var DEFAULT_MAX_GATES = 64;
var REDUCE_METHODS = ["structural", "best", "sop", "pos", "nand", "nor"];
var TIMING_VIEWS = ["graph", "animation", "both"];

// src/core/parser.js
var PARTS = ["table", "expr", "diagram", "kmap", "timing"];
var DIRECTIVE_LIST = "@help, @hide, @show, @simplify (@reduce), @bubbles, @compact, @delay, @timing-graph, @timing-animation, @timing-both";
function applyDirective(line, n, o) {
  const m = line.match(/^@([\w-]+)\s*(.*)$/);
  if (!m)
    throw new Error(`Line ${n}: malformed directive`);
  let name = m[1].toLowerCase();
  const args = m[2].toLowerCase().split(/[,\s]+/).filter(Boolean);
  if (name === "reduce")
    name = "simplify";
  if (name.startsWith("timing-")) {
    args.unshift(name.slice(7));
    name = "timing";
  }
  switch (name) {
    case "help":
      o.help = true;
      break;
    case "timing": {
      const a = args[0] || "graph";
      if (!TIMING_VIEWS.includes(a))
        throw new Error(`Line ${n}: use @timing-graph, @timing-animation or @timing-both`);
      o.timing = a;
      break;
    }
    case "hide":
    case "show":
      if (!args.length)
        throw new Error(`Line ${n}: "@${name}" needs: ${PARTS.join(", ")}`);
      args.forEach((a) => {
        if (!PARTS.includes(a))
          throw new Error(`Line ${n}: cannot ${name} "${a}" (${PARTS.join(", ")})`);
        (name === "hide" ? o.hide : o.show).add(a);
        (name === "hide" ? o.show : o.hide).delete(a);
      });
      break;
    case "simplify": {
      const a = args[0] || "structural";
      if (a === "off")
        o.simplify = "off";
      else if (REDUCE_METHODS.includes(a))
        o.simplify = a;
      else
        throw new Error(`Line ${n}: "@simplify" takes ${REDUCE_METHODS.join(", ")} or off`);
      break;
    }
    case "bubbles":
      o.bubbles = args[0] !== "off";
      break;
    case "compact":
      o.compact = args[0] !== "off";
      break;
    case "delay": {
      const a = args[0];
      if (a === "off")
        o.delay = 0;
      else if (a === "random")
        o.delay = -1;
      else {
        const x = Number(a);
        if (!a || !Number.isFinite(x) || x < -1 || x > 30)
          throw new Error(`Line ${n}: "@delay" takes seconds (0-30), random or off`);
        o.delay = x < 0 ? -1 : x;
      }
      break;
    }
    default:
      throw new Error(`Line ${n}: unknown directive "@${name}". Available: ${DIRECTIVE_LIST}`);
  }
}
function assemble(gates, inputs) {
  const driver = {};
  gates.forEach((g) => {
    driver[g.out] = g;
  });
  const used = /* @__PURE__ */ new Set();
  gates.forEach((g) => g.ins.forEach((x) => used.add(x)));
  if (!inputs) {
    inputs = [];
    gates.forEach((g) => g.ins.forEach((x) => {
      if (!driver[x] && !inputs.includes(x))
        inputs.push(x);
    }));
  }
  const known = new Set(inputs);
  const order = [];
  let pending = gates.slice();
  while (pending.length) {
    const ready = pending.filter((g) => g.ins.every((x) => known.has(x)));
    if (!ready.length) {
      throw new Error("Loop detected (combinational feedback) involving: " + pending.map((g) => g.out).join(", "));
    }
    ready.forEach((g) => {
      known.add(g.out);
      order.push(g);
    });
    pending = pending.filter((g) => !ready.includes(g));
  }
  const outputs = gates.map((g) => g.out).filter((x) => !used.has(x));
  const middles = gates.map((g) => g.out).filter((x) => used.has(x));
  return { gates, order, inputs, outputs, middles, driver, used };
}
function parse(src, limits) {
  resetCustomMuxes();
  limits = Object.assign({
    maxInputs: DEFAULT_MAX_INPUTS,
    maxGates: DEFAULT_MAX_GATES,
    maxMuxInputs: DEFAULT_MAX_MUX_INPUTS
  }, limits);
  const gates = [];
  const driver = {};
  const opts = { hide: /* @__PURE__ */ new Set(), show: /* @__PURE__ */ new Set(), simplify: null, bubbles: null, delay: null, compact: null, timing: null, help: false };
  src.split("\n").forEach((raw, i) => {
    const line = raw.replace(/(#|\/\/).*$/, "").trim();
    if (!line)
      return;
    const n = i + 1;
    if (line[0] === "@") {
      applyDirective(line, n, opts);
      return;
    }
    const muxDef = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*MUX\s*\(([^)]+)\)$/i);
    if (muxDef) {
      const name = muxDef[1];
      const ops = muxDef[2].split(",").map((s2) => s2.trim().toUpperCase());
      try {
        defineCustomMux(name, ops);
      } catch (e) {
        throw new Error(`Line ${n}: ${e.message}`);
      }
      return;
    }
    const m = line.match(/^\(([^)]*)\)\s*([A-Za-z&|^!~]+)\s*\(([^)]*)\)$/);
    if (!m)
      throw new Error(`Line ${n}: expected "(inputs) GATE (output)"`);
    const ins = m[1].split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    const outs = m[3].split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    let rawType = m[2].trim();
    let upperType = rawType.toUpperCase();
    const ALIASES = {
      "&": "AND",
      "&&": "AND",
      "|": "OR",
      "||": "OR",
      "^": "XOR",
      "!": "NOT",
      "~": "NOT",
      "MULTIPLEXER": "MUX",
      "MUX": "MUX"
    };
    let type = ALIASES[upperType] || upperType;
    let spec = GATES[type];
    if (!spec && GATES[rawType]) {
      type = rawType;
      spec = GATES[rawType];
    }
    if (!spec)
      throw new Error(`Line ${n}: unknown gate "${m[2]}". Available: ${Object.keys(GATES).join(", ")}`);
    if (outs.length !== 1)
      throw new Error(`Line ${n}: a gate needs exactly one output signal`);
    if (ins.length < spec.min)
      throw new Error(`Line ${n}: ${type} needs at least ${spec.min} input(s)`);
    if (spec.max && ins.length > spec.max)
      throw new Error(`Line ${n}: ${type} takes at most ${spec.max} inputs`);
    if (type === "MUX" || GATES[type].shape === "MUX") {
      if (ins.length > limits.maxMuxInputs && !GATES[type].isCustom) {
        throw new Error(`Line ${n}: MUX takes at most ${limits.maxMuxInputs} inputs. (Raise "Max MUX inputs" in settings)`);
      }
    } else if (ins.length > MAX_GATE_FANIN) {
      throw new Error(`Line ${n}: at most ${MAX_GATE_FANIN} inputs per gate`);
    }
    for (const x of [...ins, ...outs]) {
      if (!ID_RE.test(x))
        throw new Error(`Line ${n}: invalid signal name "${x}"`);
    }
    const out = outs[0];
    if (ins.includes(out))
      throw new Error(`Line ${n}: "${out}" feeds back into its own gate`);
    if (driver[out])
      throw new Error(`Line ${n}: signal "${out}" is already driven by another gate`);
    if (gates.length >= limits.maxGates) {
      throw new Error(`Line ${n}: more than ${limits.maxGates} gates (raise "Max gates" in the plugin settings, up to ${HARD_MAX_GATES})`);
    }
    const gate = { type, ins, out, line: n };
    driver[out] = gate;
    gates.push(gate);
  });
  if (!gates.length) {
    if (opts.help)
      return { gates: [], order: [], inputs: [], outputs: [], middles: [], driver: {}, used: /* @__PURE__ */ new Set(), opts, empty: true };
    throw new Error("Empty circuit. Example: (a,b) AND (y)   (or add @help for a reference)");
  }
  const c = assemble(gates);
  if (c.inputs.length > limits.maxInputs) {
    throw new Error(`Too many inputs (${c.inputs.length}, max ${limits.maxInputs}). Raise "Max inputs" in the plugin settings (up to ${HARD_MAX_INPUTS}).`);
  }
  c.opts = opts;
  return c;
}

// src/settings/tab.js
var import_obsidian = require("obsidian");

// src/settings/settings.js
var DEFAULTS = {
  maxInputs: DEFAULT_MAX_INPUTS,
  maxGates: DEFAULT_MAX_GATES,
  maxMuxInputs: DEFAULT_MAX_MUX_INPUTS,
  showTable: true,
  showExpr: true,
  showKmap: false,
  collapseDontCare: false,
  delayEnabled: false,
  delaySeconds: 1,
  timingView: "graph",
  bubblePushing: false,
  expSimplify: false,
  simplifyMethod: "structural",
  hSpacing: "90",
  vSpacing: 16,
  importProvider: "local",
  keys: { claude: "", gemini: "", grok: "", deepseek: "", openrouter: "" },
  models: { claude: "claude-sonnet-4-5", gemini: "", grok: "", deepseek: "", openrouter: "" }
};
function sanitizeSettings(raw) {
  const s2 = Object.assign({}, DEFAULTS, raw || {});
  s2.maxInputs = clamp(Math.round(Number(s2.maxInputs)) || DEFAULTS.maxInputs, 1, HARD_MAX_INPUTS);
  s2.maxGates = clamp(Math.round(Number(s2.maxGates)) || DEFAULTS.maxGates, 1, HARD_MAX_GATES);
  s2.maxMuxInputs = clamp(Math.round(Number(s2.maxMuxInputs)) || DEFAULTS.maxMuxInputs, 2, HARD_MAX_MUX_INPUTS);
  const d = Number(s2.delaySeconds);
  s2.delaySeconds = Number.isFinite(d) ? d < 0 ? -1 : clamp(d, 0, 30) : DEFAULTS.delaySeconds;
  const v = Number(s2.vSpacing);
  s2.vSpacing = Number.isFinite(v) ? clamp(Math.round(v), 0, 200) : DEFAULTS.vSpacing;
  if (!parseSpacing(s2.hSpacing))
    s2.hSpacing = DEFAULTS.hSpacing;
  if (!REDUCE_METHODS.includes(s2.simplifyMethod))
    s2.simplifyMethod = "structural";
  if (!TIMING_VIEWS.includes(s2.timingView))
    s2.timingView = "graph";
  s2.keys = Object.assign({}, DEFAULTS.keys, raw && raw.keys || {});
  s2.models = Object.assign({}, DEFAULTS.models, raw && raw.models || {});
  if (raw && raw.apiKey && !s2.keys.claude)
    s2.keys.claude = raw.apiKey;
  if (raw && raw.model && !(raw.models && raw.models.claude))
    s2.models.claude = raw.model;
  delete s2.apiKey;
  delete s2.model;
  if (!["local", "claude", "gemini", "grok", "deepseek", "openrouter"].includes(s2.importProvider))
    s2.importProvider = "local";
  return s2;
}
function parseSpacing(str) {
  const m = String(str).trim().match(/^(\d+(?:\.\d+)?)\s*(%|px)?$/i);
  if (!m)
    return null;
  const v = parseFloat(m[1]);
  return m[2] === "%" ? { pct: clamp(v, 10, 400) } : { px: clamp(Math.round(v), 40, 1e3) };
}

// src/core/latex.js
var nm = (n) => /^[A-Za-z]$/.test(n) ? n : `\\mathrm{${n.replace(/_/g, "\\_")}}`;
function rawLatex(c, sig) {
  const memo = /* @__PURE__ */ new Map();
  const go = (x) => {
    if (memo.has(x))
      return memo.get(x);
    const g = c.driver[x];
    let r;
    if (!g)
      r = { s: nm(x), p: 5 };
    else {
      const kids = g.ins.map(go);
      const join = (op, p) => kids.map((k) => k.p < p ? `\\left(${k.s}\\right)` : k.s).join(op);
      const AND = () => join(" \\cdot ", 3), OR = () => join(" + ", 1), XOR = () => join(" \\oplus ", 2);
      switch (g.type) {
        case "AND":
          r = { s: AND(), p: 3 };
          break;
        case "OR":
          r = { s: OR(), p: 1 };
          break;
        case "XOR":
          r = { s: XOR(), p: 2 };
          break;
        case "NAND":
          r = { s: `\\overline{${AND()}}`, p: 5 };
          break;
        case "NOR":
          r = { s: `\\overline{${OR()}}`, p: 5 };
          break;
        case "XNOR":
          r = { s: `\\overline{${XOR()}}`, p: 5 };
          break;
        case "NOT":
          r = { s: `\\overline{${kids[0].s}}`, p: 5 };
          break;
        default:
          r = kids[0];
      }
    }
    if (r.s.length > 2e3)
      throw new Error("too long");
    memo.set(x, r);
    return r;
  };
  return go(sig).s;
}

// src/core/minimize.js
var popcount = (x) => {
  let k = 0;
  while (x) {
    k += x & 1;
    x >>>= 1;
  }
  return k;
};
function primeImplicants(ones) {
  let cur = new Map(ones.map((m) => [m + ":0", { v: m, mask: 0 }]));
  const primes = [];
  while (cur.size) {
    const groups = /* @__PURE__ */ new Map();
    for (const t of cur.values()) {
      const k = t.mask + "|" + popcount(t.v);
      if (!groups.has(k))
        groups.set(k, []);
      groups.get(k).push(t);
    }
    const used = /* @__PURE__ */ new Set(), next = /* @__PURE__ */ new Map();
    for (const [k, list] of groups) {
      const [mask, p] = k.split("|").map(Number);
      const other = groups.get(mask + "|" + (p + 1));
      if (!other)
        continue;
      for (const a of list)
        for (const b of other) {
          const d = a.v ^ b.v;
          if (d && !(d & d - 1)) {
            const t = { v: a.v & b.v, mask: a.mask | d };
            next.set(t.v + ":" + t.mask, t);
            used.add(a);
            used.add(b);
          }
        }
    }
    for (const t of cur.values())
      if (!used.has(t))
        primes.push(t);
    cur = next;
  }
  return primes;
}
function chooseCover(primes, ones, nvars) {
  const NODE_LIMIT = 6e4;
  const covers = (p, m) => (m & ~p.mask) === p.v;
  const lits = (p) => nvars - popcount(p.mask);
  const cost = (list) => [list.length, list.reduce((a, p) => a + lits(p), 0)];
  const better = (a, b) => a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1];
  const byOrder = (a, b) => a.v - b.v || a.mask - b.mask;
  const chosen = [], left = new Set(ones);
  ones.forEach((m) => {
    const ps = primes.filter((p) => covers(p, m));
    if (ps.length === 1 && !chosen.includes(ps[0]))
      chosen.push(ps[0]);
  });
  chosen.forEach((p) => ones.forEach((m) => {
    if (covers(p, m))
      left.delete(m);
  }));
  const rest = [...left];
  if (!rest.length)
    return { cover: chosen.sort(byOrder), exact: true };
  const cand = primes.filter((p) => !chosen.includes(p) && rest.some((m) => covers(p, m)));
  const coverers = new Map(rest.map((m) => [m, cand.filter((p) => covers(p, m))]));
  let bestSel = [];
  {
    const unc = new Set(rest);
    while (unc.size) {
      let bp = null, bc = -1;
      cand.forEach((p) => {
        let k = 0;
        unc.forEach((m) => {
          if (covers(p, m))
            k++;
        });
        if (k > bc) {
          bc = k;
          bp = p;
        }
      });
      bestSel.push(bp);
      [...unc].forEach((m) => {
        if (covers(bp, m))
          unc.delete(m);
      });
    }
  }
  let bestCost = cost(chosen.concat(bestSel));
  let nodes = 0, exact = true;
  const rec = (unc, sel) => {
    if (++nodes > NODE_LIMIT) {
      exact = false;
      return;
    }
    if (!unc.length) {
      const c2 = cost(chosen.concat(sel));
      if (better(c2, bestCost)) {
        bestCost = c2;
        bestSel = sel.slice();
      }
      return;
    }
    if (chosen.length + sel.length + 1 > bestCost[0])
      return;
    let pick = unc[0], pc = coverers.get(pick).length;
    for (const m of unc) {
      const k = coverers.get(m).length;
      if (k < pc) {
        pick = m;
        pc = k;
      }
    }
    const opts = coverers.get(pick).slice().sort((a, b) => unc.filter((m) => covers(b, m)).length - unc.filter((m) => covers(a, m)).length);
    for (const p of opts) {
      sel.push(p);
      rec(unc.filter((m) => !covers(p, m)), sel);
      sel.pop();
      if (nodes > NODE_LIMIT)
        return;
    }
  };
  rec(rest, []);
  return { cover: chosen.concat(bestSel).sort(byOrder), exact };
}
function coverOf(all, out, target, dc = /* @__PURE__ */ new Set()) {
  const idx = [];
  let count1 = 0;
  all.forEach((r, i) => {
    if (r[out])
      count1++;
    if (r[out] === (target === 0 ? 0 : 1))
      idx.push(i);
  });
  if (count1 === 0)
    return { const: 0, exact: true };
  if (count1 === all.length)
    return { const: 1, exact: true };
  const nvars = Math.round(Math.log2(all.length));
  const allOnes = [...idx, ...dc];
  const { cover, exact } = chooseCover(primeImplicants(allOnes), idx, nvars);
  return { ones: idx, cover, exact };
}
function cubeLiterals(c, cube) {
  const n = c.inputs.length, out = [];
  c.inputs.forEach((name, k) => {
    const bit = 1 << n - 1 - k;
    if (!(cube.mask & bit))
      out.push({ name, neg: !(cube.v & bit) });
  });
  return out;
}
var litLatex = (l) => l.neg ? `\\overline{${nm(l.name)}}` : nm(l.name);
var cubeLatex = (c, cube) => cubeLiterals(c, cube).map(litLatex).join(" \\cdot ");
var sopLatex = (c, cov) => cov.const !== void 0 ? String(cov.const) : cov.cover.map((cb) => cubeLatex(c, cb)).join(" + ");
function buildExpressions(c, all) {
  return c.outputs.map((o) => {
    let raw;
    try {
      raw = rawLatex(c, o);
    } catch (e) {
      raw = null;
    }
    if (raw && raw.length > 800)
      raw = null;
    let cov = null, min = null;
    if (all) {
      const dc = /* @__PURE__ */ new Set();
      all.forEach((r, i) => {
        if (r[o] === -1)
          dc.add(i);
      });
      cov = coverOf(all, o, 1, dc);
      min = sopLatex(c, cov);
    }
    return { name: o, raw, min, cov };
  });
}

// src/core/synthesize.js
var METHOD_LABEL = {
  structural: "Structural (rewrites your actual circuit)",
  best: "Best of all methods",
  sop: "AND-OR (sum of products)",
  pos: "OR-AND (product of sums)",
  nand: "NAND-NAND",
  nor: "NOR-NOR"
};
function synthesize(c, all, method) {
  const names = /* @__PURE__ */ new Set([...c.inputs, ...c.gates.map((g) => g.out)]);
  const gensym = (base, numbered) => {
    if (!numbered && !names.has(base)) {
      names.add(base);
      return base;
    }
    let k = numbered ? 1 : 2, nme;
    do {
      nme = base + k++;
    } while (names.has(nme));
    names.add(nme);
    return nme;
  };
  const gates = [], cache = /* @__PURE__ */ new Map(), nots = /* @__PURE__ */ new Map(), consts = {};
  const addGate = (type, ins, out) => {
    gates.push({ type, ins, out, line: 0 });
    return out;
  };
  const shared = (type, ins, prefix) => {
    const key = type + "|" + ins.join(",");
    if (!cache.has(key))
      cache.set(key, addGate(type, ins, gensym(prefix, true)));
    return cache.get(key);
  };
  const notOf = (name) => {
    if (!nots.has(name))
      nots.set(name, addGate("NOT", [name], gensym(name + "_n")));
    return nots.get(name);
  };
  const lit = (l) => l.neg ? notOf(l.name) : l.name;
  const comp = (l) => ({ name: l.name, neg: !l.neg });
  const build = (type, ins, prefix, out) => {
    const base = BASE[type];
    let cur = ins;
    while (cur.length > MAX_GATE_FANIN) {
      const next = [];
      for (let i = 0; i < cur.length; i += MAX_GATE_FANIN) {
        const chunk = cur.slice(i, i + MAX_GATE_FANIN);
        next.push(chunk.length === 1 ? chunk[0] : shared(base, chunk, "t"));
      }
      cur = next;
    }
    return out ? addGate(type, cur, out) : shared(type, cur, prefix);
  };
  const single = (type, L, out) => {
    if (L.length === 1)
      addGate(L[0].neg ? "NOT" : "BUF", [L[0].name], out);
    else
      build(type, L.map(lit), "", out);
  };
  const dual = method === "pos" || method === "nor";
  c.outputs.forEach((o) => {
    const cov = coverOf(all, o, dual ? 0 : 1);
    if (cov.const !== void 0) {
      consts[o] = cov.const;
      return;
    }
    const cubes = cov.cover;
    const lits = (cb) => dual ? cubeLiterals(c, cb).map(comp) : cubeLiterals(c, cb);
    if (cubes.length === 1) {
      single(dual ? "OR" : "AND", lits(cubes[0]), o);
      return;
    }
    if (method === "sop") {
      build("OR", cubes.map((cb) => {
        const L = lits(cb);
        return L.length === 1 ? lit(L[0]) : build("AND", L.map(lit), "p");
      }), "", o);
    } else if (method === "nand") {
      build("NAND", cubes.map((cb) => {
        const L = lits(cb);
        return L.length === 1 ? L[0].neg ? L[0].name : notOf(L[0].name) : build("NAND", L.map(lit), "p");
      }), "", o);
    } else if (method === "pos") {
      build("AND", cubes.map((cb) => {
        const L = lits(cb);
        return L.length === 1 ? lit(L[0]) : build("OR", L.map(lit), "s");
      }), "", o);
    } else {
      build("NOR", cubes.map((cb) => {
        const L = lits(cb);
        return L.length === 1 ? L[0].neg ? L[0].name : notOf(L[0].name) : build("NOR", L.map(lit), "s");
      }), "", o);
    }
  });
  return { circuit: gates.length ? assemble(gates, c.inputs) : null, consts };
}

// src/settings/providers.js
var PROVIDERS = {
  local: { name: "Local recognizer (offline, Image Import extension)" },
  claude: { name: "Claude (Anthropic)", keyHint: "sk-ant-\u2026", modelHint: "model name" },
  gemini: { name: "Gemini (Google)", keyHint: "AIza\u2026", modelHint: "model name" },
  grok: { name: "Grok (xAI)", keyHint: "xai-\u2026", modelHint: "model name" },
  deepseek: { name: "DeepSeek", keyHint: "sk-\u2026", modelHint: "model name" },
  openrouter: { name: "OpenRouter", keyHint: "sk-or-\u2026", modelHint: "provider/model" }
};
var IMPORT_EXTENSION_ID = "logic-graph-import";

// src/settings/tab.js
var LogicGraphSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    const P = this.plugin, S = P.settings;
    containerEl.empty();
    const save = async () => {
      await P.saveSettings();
      P.refreshAll();
    };
    const heading = (name) => new import_obsidian.Setting(containerEl).setName(name).setHeading();
    const num = (setting, key, lo, hi, isInt) => setting.addText((t) => t.setValue(String(S[key])).onChange(async (v) => {
      const x = Number(v);
      if (v.trim() === "" || !Number.isFinite(x) || x < lo || x > hi)
        return;
      S[key] = isInt ? Math.round(x) : x;
      await save();
    }));
    containerEl.createEl("p", { text: `Logic Graph v${P.manifest.version}. Changes apply immediately to open notes. Add @help to a logic block for a full reference.` });
    heading("Limits");
    num(
      new import_obsidian.Setting(containerEl).setName("Max inputs at a time").setDesc(`Circuits with more inputs show an error. 1 to ${HARD_MAX_INPUTS}. Truth tables, Karnaugh maps and simplification are only available up to ${ANALYSIS_MAX_INPUTS} inputs (2^n rows).`),
      "maxInputs",
      1,
      HARD_MAX_INPUTS,
      true
    );
    num(new import_obsidian.Setting(containerEl).setName("Max gates at a time").setDesc(`1 to ${HARD_MAX_GATES}.`), "maxGates", 1, HARD_MAX_GATES, true);
    num(
      new import_obsidian.Setting(containerEl).setName("Max MUX inputs").setDesc(`The maximum number of inputs a single MUX gate can take. 2 to ${HARD_MAX_MUX_INPUTS}.`),
      "maxMuxInputs",
      2,
      HARD_MAX_MUX_INPUTS,
      true
    );
    heading("Display");
    new import_obsidian.Setting(containerEl).setName("Show truth table automatically").setDesc('Per block you can override with "@hide table" or "@show table".').addToggle((t) => t.setValue(S.showTable).onChange(async (v) => {
      S.showTable = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Show boolean expressions").addToggle((t) => t.setValue(S.showExpr).onChange(async (v) => {
      S.showExpr = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Show Karnaugh maps").setDesc("2 to 6 inputs. Groups come from the Quine\u2013McCluskey result (an exact minimum when the search is small enough).").addToggle((t) => t.setValue(S.showKmap).onChange(async (v) => {
      S.showKmap = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName(`Collapse "don't care" rows in the truth table`).setDesc("Rows whose outputs do not depend on some inputs are merged and shown with X (the middle signals are hidden in this mode).").addToggle((t) => t.setValue(S.collapseDontCare).onChange(async (v) => {
      S.collapseDontCare = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Bubble pushing view").setDesc("Draws each gate with the De Morgan symbol that makes its bubbles match the next gate (e.g. NAND-NAND shows as AND-OR with matching bubbles). No gate is added or removed; click a gate to flip it by hand.").addToggle((t) => t.setValue(S.bubblePushing).onChange(async (v) => {
      S.bubblePushing = v;
      await save();
    }));
    heading("Timing");
    new import_obsidian.Setting(containerEl).setName("Simulate gate delays").setDesc("Signals propagate through the gates one step at a time.").addToggle((t) => t.setValue(S.delayEnabled).onChange(async (v) => {
      S.delayEnabled = v;
      await save();
    }));
    num(new import_obsidian.Setting(containerEl).setName("Delay per gate (seconds)").setDesc("0 to 30. Use -1 for a random delay between 0 and 5 seconds for every gate change."), "delaySeconds", -1, 30, false);
    new import_obsidian.Setting(containerEl).setName("Timing view").setDesc("Graph = waveforms. Animation = bits travelling along the wires, gates light up green (output 1) or red/orange (output 0). Per block: @timing-graph, @timing-animation, @timing-both.").addDropdown((d) => {
      d.addOption("graph", "Graph");
      d.addOption("animation", "Animation");
      d.addOption("both", "Both");
      d.setValue(S.timingView).onChange(async (v) => {
        S.timingView = v;
        await save();
      });
    });
    heading("Graphic values");
    new import_obsidian.Setting(containerEl).setName("Horizontal spacing").setDesc("Distance between gate columns. A whole number of pixels (e.g. 90), or a percentage (e.g. 100%) to spread the circuit across that share of the page width.").addText((t) => t.setValue(String(S.hSpacing)).onChange(async (v) => {
      if (parseSpacing(v)) {
        S.hSpacing = v.trim();
        await save();
      }
    }));
    num(new import_obsidian.Setting(containerEl).setName("Vertical spacing (px)").setDesc("Distance between gates in the same column. 0 to 200."), "vSpacing", 0, 200, true);
    heading("Experimental: circuit reduction");
    new import_obsidian.Setting(containerEl).setName("Always draw a reduced circuit").setDesc('Off by default. Every reduced circuit is checked against the original before it is shown. Per block: "@simplify structural" (or @reduce).').addToggle((t) => t.setValue(S.expSimplify).onChange(async (v) => {
      S.expSimplify = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Reduction method").setDesc("Structural rewrites your actual circuit and never adds gates. The two-level methods rebuild the function from the Quine\u2013McCluskey cover and can be larger than the original. Best picks the smallest.").addDropdown((d) => {
      Object.keys(METHOD_LABEL).forEach((k) => d.addOption(k, METHOD_LABEL[k]));
      d.setValue(S.simplifyMethod).onChange(async (v) => {
        S.simplifyMethod = v;
        await save();
      });
    });
    this.displayImport(containerEl, save);
  }
  displayImport(containerEl, save) {
    const P = this.plugin, S = P.settings;
    new import_obsidian.Setting(containerEl).setName("Import from image").setHeading();
    const installed = !!(this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins[IMPORT_EXTENSION_ID]);
    containerEl.createEl("p", {
      cls: "lg-note",
      text: installed ? 'The "Logic Graph - Image Import" extension is installed. Use the command "Import circuit from image" (Ctrl/Cmd + P) \u2014 everything stays on your device.' : 'Image import is provided by the separate "Logic Graph - Image Import" extension. Copy its folder into .obsidian/plugins/ and enable it, then use the command "Import circuit from image".'
    });
  }
};

// src/templates.js
var import_obsidian2 = __toESM(require("obsidian"));
var TEMPLATES = [
  { name: "Blank (two-input AND)", code: "(a,b) AND (y)" },
  { name: "Half adder", code: "(a,b) XOR (sum)\n(a,b) AND (carry)" },
  { name: "Full adder", code: "(a,b) XOR (t)\n(t,cin) XOR (sum)\n(a,b) AND (x)\n(t,cin) AND (z)\n(x,z) OR (cout)" },
  { name: "2-to-1 multiplexer", code: "(s) NOT (ns)\n(a,ns) AND (x)\n(b,s) AND (z)\n(x,z) OR (y)" },
  { name: "2-to-4 decoder", code: "(a) NOT (na)\n(b) NOT (nb)\n(na,nb) AND (y0)\n(na,b) AND (y1)\n(a,nb) AND (y2)\n(a,b) AND (y3)" },
  { name: "3-input majority", code: "(a,b) AND (x)\n(b,c) AND (y)\n(a,c) AND (z)\n(x,y,z) OR (maj)" },
  { name: "4-bit parity (XOR tree)", code: "(a,b) XOR (p1)\n(c,d) XOR (p2)\n(p1,p2) XOR (parity)" },
  { name: "XOR from NAND gates", code: "(a,b) NAND (n1)\n(a,n1) NAND (n2)\n(b,n1) NAND (n3)\n(n2,n3) NAND (y)" }
];
var fence = (code) => "```logic\n" + code + "\n```\n";
var TemplateModal = class extends import_obsidian2.FuzzySuggestModal {
  constructor(app, onPick) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder("Choose a circuit template\u2026");
  }
  getItems() {
    return TEMPLATES;
  }
  getItemText(t) {
    return t.name;
  }
  onChooseItem(t) {
    this.onPick(t);
  }
};

// src/ui/block.js
var import_obsidian6 = require("obsidian");

// src/core/sim.js
function evaluate(c, inputVals) {
  const v = Object.assign({}, inputVals);
  c.order.forEach((g) => {
    v[g.out] = +GATES[g.type].fn(g.ins.map((x) => !!v[x]));
  });
  return v;
}
function truthTable(c, exerciseMode = false) {
  const n = c.inputs.length;
  const rows = [];
  for (let i = 0; i < 1 << n; i++) {
    const ins = {};
    c.inputs.forEach((x, k) => {
      ins[x] = i >> n - 1 - k & 1;
    });
    const row = evaluate(c, ins);
    if (exerciseMode) {
      c.outputs.forEach((o) => {
        if (Math.random() < 0.15)
          row[o] = -1;
      });
    }
    rows.push(row);
  }
  return rows;
}
function createSim(c, getDelay, onChange, onWork) {
  const zero = {};
  c.inputs.forEach((n) => {
    zero[n] = 0;
  });
  const vals = evaluate(c, zero);
  const timers = /* @__PURE__ */ new Map();
  const consumers = {};
  let disposed = false;
  c.gates.forEach((g) => g.ins.forEach((n) => {
    (consumers[n] = consumers[n] || []).push(g);
  }));
  const work = (g) => {
    if (!disposed && onWork)
      onWork(g);
  };
  function set(sig, v) {
    if (disposed || vals[sig] === v)
      return;
    vals[sig] = v;
    onChange(sig, v);
    (consumers[sig] || []).forEach(reeval);
  }
  function reeval(g) {
    if (disposed)
      return;
    const target = +GATES[g.type].fn(g.ins.map((x) => !!vals[x]));
    const pend = timers.get(g);
    if (pend) {
      clearTimeout(pend.h);
      timers.delete(g);
    }
    if (target === vals[g.out]) {
      if (pend)
        work(g);
      return;
    }
    const d = getDelay();
    if (!(d > 0)) {
      set(g.out, target);
      if (pend)
        work(g);
      return;
    }
    const h2 = setTimeout(() => {
      timers.delete(g);
      if (disposed)
        return;
      set(g.out, target);
      work(g);
    }, d * 1e3);
    timers.set(g, { h: h2, target });
    work(g);
  }
  return {
    vals,
    setInputs(patch) {
      Object.keys(patch).forEach((n) => set(n, patch[n]));
    },
    pending() {
      return timers.size;
    },
    working(g) {
      const p = timers.get(g);
      return p ? p.target : null;
    },
    dispose() {
      disposed = true;
      timers.forEach((p) => clearTimeout(p.h));
      timers.clear();
    }
  };
}

// src/core/reduce.js
var circuitCost = (c) => ({ gates: c.gates.length, pins: c.gates.reduce((a, g) => a + g.ins.length, 0) });
function reduceStructural(c) {
  let gates = c.gates.map((g) => ({ type: g.type, ins: g.ins.slice(), out: g.out, line: 0 }));
  const isOut = new Set(c.outputs);
  const drv = () => {
    const d = {};
    gates.forEach((g) => {
      d[g.out] = g;
    });
    return d;
  };
  const fanout = () => {
    const f = {};
    gates.forEach((g) => g.ins.forEach((x) => {
      f[x] = (f[x] || 0) + 1;
    }));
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
          g.ins = u;
          changed = true;
        }
        if (g.ins.length === 1) {
          g.type = INVERTING[g.type] ? "NOT" : "BUF";
          changed = true;
        }
      } else if (base === "XOR") {
        const cnt = {};
        g.ins.forEach((x) => {
          cnt[x] = (cnt[x] || 0) + 1;
        });
        const odd = Object.keys(cnt).filter((x) => cnt[x] % 2 === 1);
        if (odd.length > 0 && odd.length !== g.ins.length) {
          g.ins = odd;
          changed = true;
        }
        if (g.ins.length === 1) {
          g.type = g.type === "XNOR" ? "NOT" : "BUF";
          changed = true;
        }
      }
    });
    for (const g of gates.slice()) {
      if (g.type === "BUF" && !isOut.has(g.out)) {
        rename(g.out, g.ins[0]);
        gates = gates.filter((x) => x !== g);
        changed = true;
      }
    }
    {
      const d = drv(), f = fanout();
      for (const g of gates.slice()) {
        if (g.type !== "NOT" || !live(g))
          continue;
        const inner = d[g.ins[0]];
        if (!inner || !live(inner))
          continue;
        if (inner.type === "NOT") {
          g.type = "BUF";
          g.ins = [inner.ins[0]];
          changed = true;
          continue;
        }
        if (INVERSE[inner.type] && !isOut.has(inner.out) && f[inner.out] === 1) {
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
        if (!base || !live(g))
          continue;
        let again = true;
        while (again) {
          again = false;
          for (let i = 0; i < g.ins.length; i++) {
            const x = g.ins[i], inner = d[x];
            if (!inner || !live(inner) || inner === g || inner.type !== base)
              continue;
            if (isOut.has(x) || f[x] !== 1)
              continue;
            const merged = g.ins.slice(0, i).concat(inner.ins, g.ins.slice(i + 1));
            if (merged.length > MAX_GATE_FANIN)
              continue;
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
        if (base !== "AND" && base !== "OR" || !live(g))
          continue;
        const dual = base === "AND" ? "OR" : "AND";
        for (let i = 0; i < g.ins.length; i++) {
          const x = g.ins[i], inner = d[x];
          if (!inner || !live(inner) || inner.type !== dual || isOut.has(x) || f[x] !== 1)
            continue;
          const others = g.ins.filter((_, k) => k !== i);
          if (inner.ins.some((y) => others.includes(y))) {
            g.ins = others;
            gates = gates.filter((y) => y !== inner);
            changed = true;
            break;
          }
        }
      }
    }
    {
      const seen = /* @__PURE__ */ new Map();
      for (const g of gates.slice()) {
        if (!live(g))
          continue;
        const key = g.type + "|" + [...g.ins].sort().join(",");
        const prev = seen.get(key);
        if (!prev) {
          seen.set(key, g);
          continue;
        }
        let keep = prev, drop = g;
        if (isOut.has(drop.out)) {
          if (isOut.has(keep.out))
            continue;
          keep = g;
          drop = prev;
          seen.set(key, keep);
        }
        rename(drop.out, keep.out);
        gates = gates.filter((y) => y !== drop);
        changed = true;
      }
    }
    {
      const f = fanout(), n0 = gates.length;
      gates = gates.filter((g) => isOut.has(g.out) || f[g.out]);
      if (gates.length !== n0)
        changed = true;
    }
    if (!changed)
      break;
  }
  return assemble(gates, c.inputs);
}
function verifyEquivalent(c, circuit, consts, all) {
  consts = consts || {};
  const check = (ins, ref) => {
    const v = circuit ? evaluate(circuit, ins) : {};
    return c.outputs.every((o) => (o in consts ? consts[o] : v[o]) === ref[o]);
  };
  if (all) {
    return all.every((row) => {
      const ins = {};
      c.inputs.forEach((x) => {
        ins[x] = row[x];
      });
      return check(ins, row);
    }) ? "exact" : "FAILED";
  }
  let seed = 1234567;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (let k = 0; k < 4096; k++) {
    const ins = {};
    c.inputs.forEach((x) => {
      ins[x] = rnd() < 0.5 ? 0 : 1;
    });
    if (!check(ins, evaluate(c, ins)))
      return "FAILED";
  }
  return "sampled";
}
function reduceCircuit(c, all, method) {
  const cands = [];
  const add = (m) => {
    const r = m === "structural" ? { circuit: reduceStructural(c), consts: {} } : synthesize(c, all, m);
    r.method = m;
    r.after = r.circuit ? circuitCost(r.circuit) : { gates: 0, pins: 0 };
    cands.push(r);
  };
  if (method === "best") {
    add("structural");
    if (all)
      ["sop", "pos", "nand", "nor"].forEach(add);
  } else
    add(method);
  cands.sort((a, b) => a.after.gates - b.after.gates || a.after.pins - b.after.pins);
  const best = cands[0];
  best.before = circuitCost(c);
  best.verified = verifyEquivalent(c, best.circuit, best.consts, all);
  return best;
}

// src/ui/dom.js
var import_obsidian4 = __toESM(require("obsidian"));
var SVGNS = "http://www.w3.org/2000/svg";
function h(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls)
    e.className = cls;
  if (text !== void 0)
    e.textContent = text;
  if (parent)
    parent.appendChild(e);
  return e;
}
function s(tag, attrs, parent, text) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs)
    e.setAttribute(k, attrs[k]);
  if (text !== void 0)
    e.textContent = text;
  if (parent)
    parent.appendChild(e);
  return e;
}
function clickable(el, onActivate) {
  el.setAttribute("tabindex", "0");
  el.setAttribute("role", "button");
  el.addEventListener("click", onActivate);
  el.addEventListener("keydown", (evt) => {
    if (evt.key === "Enter" || evt.key === " ") {
      evt.preventDefault();
      onActivate(evt);
    }
  });
  return el;
}
var later = (fn) => typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 0);
function math(latex, parent) {
  if (typeof import_obsidian4.renderMath === "function")
    parent.appendChild((0, import_obsidian4.renderMath)(latex, false));
  else
    parent.appendChild(document.createTextNode(latex));
}

// src/ui/copy.js
var import_obsidian3 = require("obsidian");
var import_obsidian32 = __toESM(require("obsidian"));
function toLatexSource(exprs) {
  return exprs.map((e) => {
    const lines = [];
    if (e.raw && e.raw !== e.min)
      lines.push(`$$${nm(e.name)} = ${e.raw}$$`);
    if (e.min !== null)
      lines.push(`$$${nm(e.name)} = ${e.min}$$`);
    return lines.join("\n");
  }).join("\n");
}
function toMermaid(c) {
  const id = {};
  c.inputs.forEach((n) => {
    id[n] = "in_" + n;
  });
  c.order.forEach((g, i) => {
    id[g.out] = "g" + (i + 1);
  });
  const out = ["flowchart LR"];
  c.inputs.forEach((n) => out.push(`  ${id[n]}([${n}])`));
  c.order.forEach((g) => out.push(`  ${id[g.out]}[${g.type}]`));
  c.outputs.forEach((n) => out.push(`  out_${n}([${n}])`));
  c.order.forEach((g) => g.ins.forEach((n) => out.push(c.driver[n] ? `  ${id[n]} -->|${n}| ${id[g.out]}` : `  ${id[n]} --> ${id[g.out]}`)));
  c.outputs.forEach((n) => out.push(`  ${id[n]} --> out_${n}`));
  return "```mermaid\n" + out.join("\n") + "\n```";
}
function copy(text) {
  const done = () => new import_obsidian32.Notice("Copied to clipboard");
  if (typeof navigator !== "undefined" && navigator.clipboard)
    navigator.clipboard.writeText(text).then(done);
  else
    done();
}

// src/ui/help.js
var HALF_ADDER = "(a,b) XOR (sum)\n(a,b) AND (carry)";
var HELP = [
  { title: "Gates", note: "One gate per line: (inputs) GATE (output). Up to 6 inputs per gate.", items: [
    ["AND", "Output is 1 only when every input is 1.", "(a,b) AND (y)"],
    ["OR", "Output is 1 when at least one input is 1.", "(a,b) OR (y)"],
    ["NAND", "AND followed by NOT.", "(a,b) NAND (y)"],
    ["NOR", "OR followed by NOT.", "(a,b) NOR (y)"],
    ["XOR", "Output is 1 when an odd number of inputs are 1.", "(a,b) XOR (y)"],
    ["XNOR", "Output is 1 when an even number of inputs are 1.", "(a,b) XNOR (y)"],
    ["NOT", "Inverts its single input.", "(a) NOT (y)"],
    ["BUF", "Copies its single input (a buffer).", "(a) BUF (y)"],
    ["MUX", "Multiplexer. Selects one of the data inputs based on the selector bits. (Data inputs, then Selector bits).", "(a, b, sel) MUX (y)"]
  ] },
  { title: "Writing circuits", items: [
    ["Several gates", "Signals no gate drives are the inputs. Signals nothing uses are the outputs. Names may contain letters, digits and _.", HALF_ADDER],
    ["Wide gates", "Gates can take 2 to 6 inputs.", "(a,b,c,d) AND (y)"],
    ["Programmable MUX", "You can define a custom MUX using a power of 2 operations (2, 4, 8). The selector bits choose which operation to apply to the data inputs (a, b).", "AluMux = MUX(and, or, xor, nand)\n(a, b, s0, s1) AluMux (y)"],
    ["Comments", "Everything after # or // is ignored.", "(a,b) AND (y)  # a comment\n// another comment"]
  ] },
  { title: "Directives (first lines of a block)", items: [
    ["@help", "Shows this reference above the circuit.", "@hide table\n(a,b) AND (y)"],
    ["@hide / @show", "Hide or show: table, expr, diagram, kmap, timing.", "@hide table\n@show kmap\n(a,b,c) OR (y)"],
    ["@simplify / @reduce", "Draws a reduced circuit and checks it is equivalent. Methods: structural, best, sop, pos, nand, nor, off.", "@simplify structural\n(a) NOT (n1)\n(n1) NOT (n2)\n(n2,b) AND (y)"],
    ["@simplify nand", "Rebuilds the function as NAND-NAND from the minimal cover (can be larger than the original).", "@simplify nand\n(a,b) AND (x)\n(b,c) AND (y1)\n(x,y1) OR (y)"],
    ["@bubbles", "Bubble pushing: gates are drawn with their De Morgan symbol so bubbles match. Click a gate to flip it by hand.", "@bubbles\n(a,b) NAND (p)\n(c,d) NAND (q)\n(p,q) NAND (y)"],
    ["@compact", "Merges truth-table rows that do not depend on some inputs (shown as X).", "@compact\n(a,b) AND (x)\n(x,c) OR (y)"],
    ["@delay", 'Seconds of delay per gate (0 to 30), "random" (0 to 5 s), or off.', "@delay 0.5\n(a,b) AND (c)\n(c) NOT (y)"],
    ["@timing-graph", "Delays on, with the timing graph (waveforms).", "@timing-graph\n@delay 0.5\n(a,b) AND (c)\n(c,b) XOR (y)"],
    ["@timing-animation", "Delays on, with bits travelling along the wires and gate lamps (green = 1, red/orange = 0).", "@timing-animation\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"],
    ["@timing-both", "Graph and animation together.", "@timing-both\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"]
  ] },
  { title: "Things you can click", items: [
    ["Input boxes", "Click a box on the left of the diagram to flip that input between 0 and 1.", null],
    ["Truth-table rows", "Click a row to set the inputs to that row. The active row is highlighted.", null],
    ["Karnaugh cells", "Click a cell to set the inputs to that cell. Coloured outlines are the groups; outlines that stop at an edge wrap around.", null],
    ["Gates in @bubbles view", 'Click a gate to flip it between its two De Morgan symbols. "reset" restores the automatic layout.', null],
    ["export", "On every figure: save as PNG or SVG in your vault, or copy the PNG.", null],
    ["Copy buttons", "Copy the truth table (Markdown), the expressions (LaTeX) or the circuit (Mermaid).", null]
  ] },
  { title: "Commands (Ctrl/Cmd + P)", items: [
    ["Logic Graph: Insert logic block", "Inserts an example block.", null],
    ["Logic Graph: Insert logic block from template\u2026", "Half adder, full adder, multiplexer, decoder, majority, parity, XOR from NAND.", null],
    ["Logic Graph: Wrap selection in logic block", "Turns the selected text into a block.", null],
    ["Logic Graph: Insert gate line / directive", "One command for each gate type and the common directives.", null],
    ["Image Import extension", 'Optional extension: "Import circuit from image".', null]
  ] },
  { title: "Settings", items: [
    ["Limits", "Max inputs (up to 32), max gates (up to 256), and max MUX inputs (up to 16). Truth tables, Karnaugh maps and simplification work up to 12 inputs.", null],
    ["Display", "Show table / expressions / Karnaugh maps by default, compact table, bubble pushing.", null],
    ["Timing", "Gate delay and the default timing view (graph, animation or both).", null],
    ["Graphic values", "Horizontal spacing in px or % of the page width, vertical spacing in px.", null],
    ["Experimental", "Always draw a reduced circuit, and choose the method.", null]
  ] }
];
function renderHelp(parent, plugin) {
  const zone = h("div", "lg-help", parent);
  h("div", "lg-help-title", zone, "Logic Graph reference");
  HELP.forEach((sec) => {
    const box = h("div", "lg-help-sec", zone);
    h("div", "lg-title", box, sec.title);
    if (sec.note)
      h("div", "lg-note", box, sec.note);
    sec.items.forEach(([name, desc, example]) => {
      if (!example) {
        const row = h("div", "lg-help-row", box);
        h("b", "", row, name);
        h("span", "", row, " - " + desc);
        return;
      }
      const det = h("details", "lg-help-item", box);
      const sum = h("summary", "", det);
      h("b", "", sum, name);
      h("span", "", sum, " - " + desc);
      let done = false;
      det.addEventListener("toggle", () => {
        if (!det.open || done)
          return;
        done = true;
        h("pre", "lg-help-code", det, example);
        h("button", "lg-small", det, "copy example").addEventListener("click", () => copy("```logic\n" + example + "\n```"));
        renderBlock(example, h("div", "lg-help-live", det), plugin);
      });
    });
  });
}

// src/core/bubbles.js
var DUAL_SHAPE = { AND: "OR", OR: "AND", BUF: "BUF", XOR: "XOR" };
var baseRep = (g) => {
  const sp = GATES[g.type];
  return { shape: sp.shape, out: +sp.inv, ins: g.ins.map(() => 0), fixed: sp.shape === "XOR" };
};
var flipRep = (r) => {
  r.shape = DUAL_SHAPE[r.shape];
  r.out ^= 1;
  r.ins = r.ins.map((b) => b ^ 1);
};
function bubbleForms(c, flips) {
  const reps = /* @__PURE__ */ new Map();
  c.gates.forEach((g) => reps.set(g, baseRep(g)));
  const cons = {};
  c.gates.forEach((g) => g.ins.forEach((n, i) => {
    (cons[n] = cons[n] || []).push([g, i]);
  }));
  for (let k = c.order.length - 1; k >= 0; k--) {
    const g = c.order[k], r = reps.get(g);
    if (r.fixed)
      continue;
    const list = cons[g.out] || [];
    let ones = 0;
    list.forEach(([cg, i]) => {
      ones += reps.get(cg).ins[i];
    });
    const want = list.length && ones * 2 > list.length ? 1 : 0;
    if (r.out !== want)
      flipRep(r);
  }
  if (flips)
    flips.forEach((g) => {
      const r = reps.get(g);
      if (r && !r.fixed)
        flipRep(r);
    });
  return reps;
}
function matchedBubbleNets(c, reps) {
  const matched = /* @__PURE__ */ new Set();
  c.gates.forEach((d) => {
    if (!reps.get(d).out)
      return;
    let n = 0, ok = true;
    c.gates.forEach((g) => g.ins.forEach((x, i) => {
      if (x !== d.out)
        return;
      n++;
      if (!reps.get(g).ins[i])
        ok = false;
    }));
    if (n && ok)
      matched.add(d.out);
  });
  return matched;
}

// src/ui/layout.js
var LEFT = 90;
var GATE_W = 64;
var TOP = 34;
var BUBBLE_R = 5.5;
var ANIM_MS = 450;
function gatePath(shape, H) {
  const r = H / 2;
  switch (shape) {
    case "AND":
      return `M0,0 H${52 - r} A${r},${r} 0 0 1 ${52 - r},${H} H0 Z`;
    case "OR":
    case "XOR":
      return `M0,0 Q32,0 52,${r} Q32,${H} 0,${H} Q14,${r} 0,0 Z`;
    case "MUX":
      return `M0,0 L52,${H * 0.2} L52,${H * 0.8} L0,${H} Z`;
    default:
      return `M0,0 L52,${r} L0,${H} Z`;
  }
}
var CH_FIRST = 18;
var CH_STEP = 6;
var CH_MARGIN = 14;
var laneY = (lane) => 6 + 6 * lane;
var channelNeed = (tracks) => CH_FIRST + CH_STEP * Math.max(0, tracks - 1) + CH_MARGIN;
function layout(c, geo) {
  const SP = 40 + geo.vgap, GAP = geo.vgap, T0 = TOP + (geo.topPad || 0);
  const level = {}, cy = {};
  c.inputs.forEach((n, i) => {
    level[n] = 0;
    cy[n] = T0 + i * SP;
  });
  c.order.forEach((g) => {
    g.level = 1 + Math.max(...g.ins.map((x) => level[x]));
    level[g.out] = g.level;
    g.H = Math.max(44, 14 * (g.ins.length + 1));
  });
  const maxL = c.order.length ? Math.max(...c.order.map((g) => g.level)) : 0;
  const colX = {};
  for (let L = 1; L <= maxL; L++) {
    const need = geo.gapBefore && geo.gapBefore[L] || 0;
    colX[L] = L === 1 ? LEFT + Math.max(70, need) : colX[L - 1] + GATE_W + Math.max(geo.hgap, need);
  }
  c.order.forEach((g) => {
    g.x0 = colX[g.level];
  });
  let bottom = T0 + Math.max(0, c.inputs.length - 1) * SP + 12;
  for (let L = 1; L <= maxL; L++) {
    const gs = c.order.filter((g) => g.level === L);
    gs.forEach((g) => {
      g.want = g.ins.reduce((a, x) => a + cy[x], 0) / g.ins.length;
    });
    gs.sort((a, b) => a.want - b.want);
    let prevBottom = -Infinity;
    gs.forEach((g) => {
      const top = Math.max(g.want - g.H / 2, prevBottom + GAP + 14);
      g.cy = top + g.H / 2;
      prevBottom = top + g.H;
      cy[g.out] = g.cy;
      bottom = Math.max(bottom, prevBottom);
    });
  }
  let right = LEFT + 40;
  c.order.forEach((g) => {
    right = Math.max(right, g.x0 + GATE_W + 16);
  });
  c.outputs.forEach((n) => {
    right = Math.max(right, c.driver[n].x0 + GATE_W + 52 + n.length * 8 + 12);
  });
  return { cy, maxL, width: right, height: bottom + TOP };
}
function wireChannel(g, i, hgap) {
  const n = g.ins.length, avail = Math.max(10, hgap - 6), first = Math.min(20, avail / 2);
  const step = n > 1 ? Math.min(7, (avail - first) / (n - 1)) : 0;
  return g.x0 - first - step * i;
}
function planRoutes(c, L, hgap) {
  const boxes = c.order.map((g) => ({ g, x0: g.x0 - 2, x1: g.x0 + GATE_W + 2, y0: g.cy - g.H / 2 - 14, y1: g.cy + g.H / 2 + 16 }));
  const routes = /* @__PURE__ */ new Map();
  let lanes = 0;
  c.order.forEach((g) => g.ins.forEach((sig, i) => {
    const d = c.driver[sig];
    const ax = d ? d.x0 + GATE_W : LEFT, ay = d ? d.cy : L.cy[sig], mx = wireChannel(g, i, hgap);
    if (boxes.some((b) => b.g !== g && b.g !== d && b.x1 > ax + 2 && b.x0 < mx && ay > b.y0 && ay < b.y1)) {
      routes.set(g.out + ":" + i, { lane: lanes % 5 });
      lanes++;
    }
  }));
  return { routes, lanes: Math.min(lanes, 5) };
}
function planChannels(c, L, plan) {
  const byLevel = /* @__PURE__ */ new Map();
  c.order.forEach((g) => {
    if (!byLevel.has(g.level))
      byLevel.set(g.level, []);
    byLevel.get(g.level).push(g);
  });
  const trackOf = /* @__PURE__ */ new Map(), tracks = {}, nets = {};
  for (const [lvl, gates] of byLevel) {
    const perNet = /* @__PURE__ */ new Map();
    gates.forEach((g) => g.ins.forEach((sig, i) => {
      const key = g.out + ":" + i, d = c.driver[sig], route = plan.routes.get(key);
      const ay = route ? laneY(route.lane) : d ? d.cy : L.cy[sig];
      const py = g.cy - g.H / 2 + g.H * (i + 1) / (g.ins.length + 1);
      if (!perNet.has(sig))
        perNet.set(sig, { sig, lo: Infinity, hi: -Infinity, keys: [], track: 0 });
      const n = perNet.get(sig);
      n.lo = Math.min(n.lo, ay, py);
      n.hi = Math.max(n.hi, ay, py);
      n.keys.push(key);
    }));
    const list = [...perNet.values()].sort((a, b) => a.lo - b.lo || a.hi - b.hi);
    const ends = [];
    list.forEach((n) => {
      if (n.hi - n.lo >= 1) {
        let t = ends.findIndex((end) => end < n.lo - 5);
        if (t < 0) {
          t = ends.length;
          ends.push(-Infinity);
        }
        ends[t] = n.hi;
        n.track = t;
      }
      n.keys.forEach((k) => trackOf.set(k, n.track));
    });
    tracks[lvl] = Math.max(1, ends.length);
    nets[lvl] = list;
  }
  return { trackOf, tracks, nets };
}
function solveGap(c, vgap, targetW) {
  const L0 = layout(c, { hgap: 90, vgap });
  if (L0.maxL < 2)
    return 90;
  return clamp(90 + (targetW - L0.width) / (L0.maxL - 1), 40, 1e3);
}

// src/ui/export-image.js
var import_obsidian5 = require("obsidian");
var import_obsidian52 = __toESM(require("obsidian"));
var STYLE_PROPS = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linejoin",
  "stroke-linecap",
  "stroke-dasharray",
  "opacity",
  "font-size",
  "font-family",
  "font-weight",
  "text-anchor"
];
function svgSnapshot(svg) {
  const clone = svg.cloneNode(true);
  const src = [svg, ...svg.querySelectorAll("*")], dst = [clone, ...clone.querySelectorAll("*")];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    STYLE_PROPS.forEach((p) => {
      const v = cs.getPropertyValue(p);
      if (v)
        dst[i].style.setProperty(p, v);
    });
    dst[i].removeAttribute("class");
  });
  clone.style.removeProperty("max-width");
  const vb = clone.getAttribute("viewBox").split(/\s+/).map(Number);
  const bg = (getComputedStyle(document.body).getPropertyValue("--background-primary") || "").trim() || "#ffffff";
  const rect = document.createElementNS(SVGNS, "rect");
  rect.setAttribute("x", 0);
  rect.setAttribute("y", 0);
  rect.setAttribute("width", vb[2]);
  rect.setAttribute("height", vb[3]);
  rect.setAttribute("fill", bg);
  clone.insertBefore(rect, clone.firstChild);
  clone.setAttribute("xmlns", SVGNS);
  clone.setAttribute("width", vb[2]);
  clone.setAttribute("height", vb[3]);
  return { text: new XMLSerializer().serializeToString(clone), width: vb[2], height: vb[3] };
}
async function svgToPng(snap, scale) {
  const url = URL.createObjectURL(new Blob([snap.text], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error("could not render the image"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(snap.width * scale);
    canvas.height = Math.round(snap.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob(res, "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function saveToVault(app, baseName, ext, buffer) {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const filename = `${baseName}-${stamp}.${ext}`;
  let path = filename;
  try {
    if (app.fileManager && app.fileManager.getAvailablePathForAttachment)
      path = await app.fileManager.getAvailablePathForAttachment(filename);
  } catch (e) {
    path = filename;
  }
  await app.vault.createBinary(path, buffer);
  new import_obsidian52.Notice(`Saved ${path}`);
}
function addExportButton(head, app, getSvg, baseName) {
  if (!app || typeof import_obsidian52.Menu === "undefined")
    return;
  const btn = h("button", "lg-small", head, "export");
  btn.addEventListener("click", (evt) => {
    const svg = getSvg();
    if (!svg)
      return;
    const run = (fn) => async () => {
      try {
        await fn(svgSnapshot(svg));
      } catch (e) {
        new import_obsidian52.Notice("Export failed: " + e.message);
      }
    };
    const menu = new import_obsidian52.Menu();
    menu.addItem((i) => i.setTitle("Save as PNG").setIcon("image").onClick(run(async (snap) => {
      const blob = await svgToPng(snap, 2);
      await saveToVault(app, baseName, "png", await blob.arrayBuffer());
    })));
    menu.addItem((i) => i.setTitle("Save as SVG").setIcon("file-code").onClick(run(async (snap) => {
      await saveToVault(app, baseName, "svg", new TextEncoder().encode(snap.text).buffer);
    })));
    menu.addItem((i) => i.setTitle("Copy PNG to clipboard").setIcon("copy").onClick(run(async (snap) => {
      const blob = await svgToPng(snap, 2);
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard || !navigator.clipboard.write) {
        new import_obsidian52.Notice("Copying images to the clipboard is not supported on this device.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      new import_obsidian52.Notice("Image copied");
    })));
    menu.showAtMouseEvent(evt);
  });
}

// src/ui/diagram.js
function createDiagram(c, parent, ctx) {
  const flips = /* @__PURE__ */ new Set();
  let reps = null, matched = /* @__PURE__ */ new Set();
  const computeReps = () => {
    if (ctx.bubbles) {
      reps = bubbleForms(c, flips);
      matched = matchedBubbleNets(c, reps);
    }
  };
  computeReps();
  const repOf = (g) => reps ? reps.get(g) : baseRep(g);
  const fan = {};
  c.gates.forEach((g) => g.ins.forEach((n) => {
    fan[n] = (fan[n] || 0) + 1;
  }));
  const sim = createSim(
    c,
    ctx.getDelay,
    (sig, v) => {
      paint();
      spawn(sig, v);
      if (ctx.onChange)
        ctx.onChange(sig, v);
    },
    () => paint()
  );
  const box = h("div", "lg-diagram", parent);
  const head = h("div", "lg-title", box);
  h("span", "", head, ctx.title || "Circuit");
  let svgEl = null;
  if (ctx.bubbles) {
    h("span", "lg-muted-text", head, "  click a gate to flip its symbol ");
    h("button", "lg-small", head, "reset").addEventListener("click", () => {
      flips.clear();
      computeReps();
      draw();
      paint();
    });
  }
  addExportButton(head, ctx.app, () => svgEl, ctx.exportName || "circuit");
  const scroll = h("div", "lg-scroll", box);
  let hgap = ctx.hspacing.px || 90;
  let wires = [], dots = [], inBoxes = {}, outBoxes = {}, lamps = [], sprites = [], spriteLayer = null, raf = 0;
  let disposed = false;
  function draw() {
    scroll.textContent = "";
    wires = [];
    dots = [];
    inBoxes = {};
    outBoxes = {};
    lamps = [];
    sprites = [];
    let L = layout(c, { hgap, vgap: ctx.vgap });
    const plan = planRoutes(c, L, hgap);
    const topPad = plan.lanes ? 8 + 6 * plan.lanes : 0;
    L = layout(c, { hgap, vgap: ctx.vgap, topPad });
    const chan = planChannels(c, L, plan);
    const gapBefore = {};
    Object.keys(chan.tracks).forEach((l) => {
      gapBefore[l] = channelNeed(chan.tracks[l]);
    });
    L = layout(c, { hgap, vgap: ctx.vgap, topPad, gapBefore });
    const svg = s("svg", { class: "lg-svg", viewBox: `0 0 ${L.width} ${L.height}`, width: L.width, height: L.height }, scroll);
    svgEl = svg;
    if (ctx.hspacing.pct > 100)
      svg.style.maxWidth = "none";
    const wireLayer = s("g", {}, svg);
    const gateLayer = s("g", {}, svg);
    spriteLayer = s("g", {}, svg);
    const srcPoint = (n) => c.driver[n] ? { x: c.driver[n].x0 + GATE_W, y: c.driver[n].cy } : { x: LEFT, y: L.cy[n] };
    const addWire = (sig, d) => wires.push({ sig, el: s("path", { class: "lg-wire", d }, wireLayer) });
    c.order.forEach((g) => {
      const r = repOf(g), n = g.ins.length;
      g.ins.forEach((sig, i) => {
        const a = srcPoint(sig);
        const py = g.cy - g.H / 2 + g.H * (i + 1) / (n + 1);
        const mx = g.x0 - CH_FIRST - CH_STEP * (chan.trackOf.get(g.out + ":" + i) || 0);
        const endx = r.ins[i] ? g.x0 - 2 * BUBBLE_R : g.x0;
        const route = plan.routes.get(g.out + ":" + i);
        if (route) {
          const ly = Math.min(a.y, py) - 10 - route.lane * 6;
          const c1 = a.x + 20 + 4 * (route.lane % 3);
          addWire(sig, `M${a.x},${a.y} H${c1} V${ly} H${mx} V${py} H${endx}`);
        } else {
          addWire(sig, `M${a.x},${a.y} H${mx} V${py} H${endx}`);
        }
        if (r.ins[i]) {
          s("circle", { class: "lg-bubble" + (matched.has(sig) ? " match" : ""), cx: g.x0 - BUBBLE_R, cy: py, r: BUBBLE_R }, gateLayer);
        }
      });
    });
    Object.keys(fan).forEach((n) => {
      if (fan[n] > 1) {
        const a = srcPoint(n);
        dots.push({ sig: n, el: s("circle", { class: "lg-dot", cx: a.x + 10, cy: a.y, r: 3.5 }, wireLayer) });
      }
    });
    c.inputs.forEach((n) => {
      const y = L.cy[n];
      s("text", { class: "lg-label", x: LEFT - 30, y: y + 4, "text-anchor": "end" }, gateLayer, n);
      const rect = s("rect", { class: "lg-box in", x: LEFT - 24, y: y - 10, width: 24, height: 20, rx: 4 }, gateLayer);
      const text = s("text", { class: "lg-boxtext", x: LEFT - 12, y: y + 4, "text-anchor": "middle" }, gateLayer, "0");
      clickable(rect, () => ctx.onToggle(n));
      inBoxes[n] = { rect, text };
    });
    c.order.forEach((g) => {
      const r = repOf(g);
      const grp = s("g", { transform: `translate(${g.x0},${g.cy - g.H / 2})` }, gateLayer);
      const flippable = ctx.bubbles && !r.fixed;
      const body = s("path", { class: "lg-gate" + (flippable ? " flip" : ""), d: gatePath(r.shape, g.H) }, grp);
      if (flippable)
        clickable(body, () => {
          if (flips.has(g))
            flips.delete(g);
          else
            flips.add(g);
          computeReps();
          draw();
          paint();
        });
      if (r.shape === "XOR")
        s("path", { class: "lg-gate-extra", d: `M-7,0 Q7,${g.H / 2} -7,${g.H}` }, grp);
      if (r.out) {
        s("circle", { class: "lg-bubble" + (matched.has(g.out) ? " match" : ""), cx: 52 + BUBBLE_R, cy: g.H / 2, r: BUBBLE_R }, grp);
        addWire(g.out, `M${g.x0 + 52 + 2 * BUBBLE_R},${g.cy} H${g.x0 + GATE_W}`);
      } else {
        addWire(g.out, `M${g.x0 + 52},${g.cy} H${g.x0 + GATE_W}`);
      }
      s("text", { class: "lg-muted", x: 26, y: g.H + 12, "text-anchor": "middle" }, grp, g.type);
      if (c.used.has(g.out))
        s("text", { class: "lg-muted", x: GATE_W + 4, y: g.H / 2 - 7 }, grp, g.out);
      if (ctx.anim)
        lamps.push({ g, body, el: s("circle", { class: "lg-lamp v0", cx: 26, cy: -9, r: 4.5 }, grp) });
    });
    c.outputs.forEach((n) => {
      const g = c.driver[n], x = g.x0 + GATE_W;
      addWire(n, `M${x},${g.cy} H${x + 20}`);
      const rect = s("rect", { class: "lg-box", x: x + 20, y: g.cy - 10, width: 24, height: 20, rx: 4 }, gateLayer);
      const text = s("text", { class: "lg-boxtext", x: x + 32, y: g.cy + 4, "text-anchor": "middle" }, gateLayer, "0");
      s("text", { class: "lg-label", x: x + 52, y: g.cy + 4 }, gateLayer, n);
      outBoxes[n] = { rect, text };
    });
  }
  function paint() {
    if (disposed)
      return;
    const v = sim.vals;
    wires.forEach((w) => w.el.classList.toggle("on", !!v[w.sig]));
    dots.forEach((d) => d.el.classList.toggle("on", !!v[d.sig]));
    const setBox = (b, val) => {
      b.rect.classList.toggle("on", !!val);
      b.text.classList.toggle("on", !!val);
      b.text.textContent = String(val);
    };
    c.inputs.forEach((n) => {
      if (inBoxes[n])
        setBox(inBoxes[n], v[n]);
    });
    c.outputs.forEach((n) => {
      if (outBoxes[n])
        setBox(outBoxes[n], v[n]);
    });
    lamps.forEach((l) => {
      const w = sim.working(l.g);
      const val = w !== null ? w : v[l.g.out];
      l.el.setAttribute("class", `lg-lamp ${val ? "v1" : "v0"}${w !== null ? " work" : ""}`);
      const flippable = ctx.bubbles && !repOf(l.g).fixed;
      l.body.setAttribute("class", "lg-gate" + (flippable ? " flip" : "") + (w !== null ? w ? " w1" : " w0" : ""));
    });
  }
  function spawn(sig, v) {
    if (!ctx.anim || !spriteLayer || typeof requestAnimationFrame !== "function" || disposed)
      return;
    if (sprites.some((sp) => sp.sig === sig))
      return;
    wires.forEach((w) => {
      if (w.sig !== sig || sprites.length > 240)
        return;
      let len;
      try {
        len = w.el.getTotalLength();
      } catch (e) {
        return;
      }
      if (!(len > 0))
        return;
      const g = s("g", { class: "lg-sprite v" + v }, spriteLayer);
      s("circle", { r: 6.5 }, g);
      s("text", { y: 3.5, "text-anchor": "middle" }, g, String(v));
      sprites.push({ sig, el: g, path: w.el, len, t0: performance.now() });
    });
    if (!raf && sprites.length)
      raf = requestAnimationFrame(step);
  }
  function step(now) {
    raf = 0;
    if (disposed)
      return;
    for (let i = sprites.length - 1; i >= 0; i--) {
      const sp = sprites[i];
      const k = Math.min(1, Math.max(0, (now - sp.t0) / ANIM_MS));
      const pt = sp.path.getPointAtLength(k * sp.len);
      sp.el.setAttribute("transform", `translate(${pt.x},${pt.y})`);
      if (k >= 1) {
        sp.el.remove();
        sprites.splice(i, 1);
      }
    }
    if (sprites.length)
      raf = requestAnimationFrame(step);
  }
  draw();
  paint();
  if (ctx.hspacing.pct) {
    const target = scroll.clientWidth * ctx.hspacing.pct / 100;
    if (target > 0) {
      hgap = solveGap(c, ctx.vgap, target);
      draw();
      paint();
    }
  }
  let ro = null;
  if (ctx.hspacing.pct && typeof ResizeObserver !== "undefined") {
    let lastW = 0, pending = false;
    ro = new ResizeObserver((entries) => {
      if (disposed)
        return;
      const w = entries[0].contentRect.width;
      if (!w || Math.abs(w - lastW) < 2 || pending)
        return;
      lastW = w;
      pending = true;
      later(() => {
        pending = false;
        if (disposed)
          return;
        hgap = solveGap(c, ctx.vgap, w * ctx.hspacing.pct / 100);
        draw();
        paint();
      });
    });
    ro.observe(scroll);
  }
  return {
    sim,
    paint,
    getSvg: () => svgEl,
    dispose() {
      disposed = true;
      sim.dispose();
      if (raf)
        cancelAnimationFrame(raf);
      if (ro)
        ro.disconnect();
    }
  };
}

// src/ui/timing.js
function createTiming(parent, signals, kinds, app) {
  const box = h("div", "lg-timing", parent);
  const head = h("div", "lg-title", box);
  h("span", "", head, "Timing graph");
  const clearBtn = h("button", "lg-small", head, "clear");
  const host = h("div", "lg-scroll", box);
  let t0 = performance.now(), last = 0, hist = {}, queued = false, svgEl = null, disposed = false;
  let lastVals = () => ({});
  addExportButton(head, app, () => svgEl, "timing-graph");
  const schedule = () => {
    if (!queued) {
      queued = true;
      later(() => {
        queued = false;
        if (!disposed)
          draw();
      });
    }
  };
  function begin(vals) {
    if (disposed)
      return;
    t0 = performance.now();
    last = 0;
    hist = {};
    signals.forEach((n) => {
      hist[n] = [[0, vals[n]]];
    });
    schedule();
  }
  function record(sig, v) {
    if (disposed || !hist[sig])
      return;
    const h2 = hist[sig];
    if (h2.length && h2[h2.length - 1][1] === v)
      return;
    const t = (performance.now() - t0) / 1e3;
    h2.push([t, v]);
    last = Math.max(last, t);
    schedule();
  }
  function draw() {
    if (disposed)
      return;
    host.textContent = "";
    const W = 640, LBL = 84, RH = 22, PAD = 10;
    const T = Math.max(1, last * 1.1 + 0.2);
    const H = signals.length * RH + 28;
    const x = (t) => LBL + t / T * (W - LBL - PAD);
    const svg = s("svg", { class: "lg-svg", viewBox: `0 0 ${W} ${H}`, width: W, height: H }, host);
    svgEl = svg;
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((st) => T / st <= 10) || 20;
    for (let t = 0; t <= T + 1e-9; t += step) {
      s("line", { class: "lg-grid", x1: x(t), x2: x(t), y1: 4, y2: H - 18 }, svg);
      s("text", { class: "lg-muted", x: x(t), y: H - 6, "text-anchor": "middle" }, svg, Math.round(t * 100) / 100 + "s");
    }
    signals.forEach((n, i) => {
      const top = 6 + i * RH + 3, bot = 6 + i * RH + RH - 5;
      const y = (v) => v ? top : bot;
      s("text", { class: "lg-label", x: LBL - 8, y: bot, "text-anchor": "end" }, svg, n);
      const pts = [];
      for (const [t, v] of hist[n] || []) {
        const prev = pts[pts.length - 1];
        if (prev && prev[0] === t && prev[1] === v)
          continue;
        if (prev && prev[0] === t)
          prev[1] = v;
        else
          pts.push([t, v]);
      }
      if (!pts.length)
        return;
      let d = `M${x(pts[0][0])},${y(pts[0][1])}`;
      for (let k = 1; k < pts.length; k++)
        d += ` H${x(pts[k][0])} V${y(pts[k][1])}`;
      d += ` H${x(T)}`;
      s("path", { class: "lg-wave " + (kinds[n] || ""), d }, svg);
    });
  }
  clearBtn.addEventListener("click", () => begin(lastVals()));
  return {
    begin,
    record,
    setLastVals(fn) {
      lastVals = fn;
    },
    dispose() {
      disposed = true;
    }
  };
}

// src/core/compact.js
function compactRows(c, all) {
  const n = c.inputs.length;
  let cur = all.map((r, i) => ({ v: i, mask: 0, key: c.outputs.map((o) => r[o]).join("") }));
  let changed = true;
  while (changed) {
    changed = false;
    const groups = /* @__PURE__ */ new Map();
    cur.forEach((t) => {
      const k = t.mask + "|" + t.key;
      if (!groups.has(k))
        groups.set(k, /* @__PURE__ */ new Map());
      groups.get(k).set(t.v, t);
    });
    const next = [], used = /* @__PURE__ */ new Set();
    for (const grp of groups.values()) {
      for (const t of grp.values()) {
        if (used.has(t))
          continue;
        let merged = false;
        for (let b = 0; b < n && !merged; b++) {
          const bit = 1 << b;
          if (t.mask & bit)
            continue;
          const p = grp.get(t.v ^ bit);
          if (p && !used.has(p)) {
            used.add(t);
            used.add(p);
            next.push({ v: t.v & ~bit, mask: t.mask | bit, key: t.key });
            merged = changed = true;
          }
        }
        if (!merged) {
          used.add(t);
          next.push(t);
        }
      }
    }
    cur = next;
  }
  return cur.sort((a, b) => a.v - b.v || a.mask - b.mask);
}

// src/ui/table.js
function renderTable(parent, c, all, compact) {
  const n = c.inputs.length;
  const table = h("table", "lg-table", parent);
  const head = h("tr", "", h("thead", "", table));
  let cols, rows;
  if (compact) {
    cols = [...c.inputs.map((x) => ({ n: x, cls: "" })), ...c.outputs.map((x, i) => ({ n: x, cls: i === 0 ? "lg-sep" : "" }))];
    rows = compactRows(c, all).map((t) => {
      const pattern = {};
      c.inputs.forEach((x, k) => {
        const bit = 1 << n - 1 - k;
        pattern[x] = t.mask & bit ? "X" : t.v & bit ? 1 : 0;
      });
      const r = all[t.v];
      return { v: t.v, mask: t.mask, pattern, cells: [...c.inputs.map((x) => String(pattern[x])), ...c.outputs.map((o) => String(r[o]))] };
    });
  } else {
    cols = [
      ...c.inputs.map((x) => ({ n: x, cls: "" })),
      ...c.middles.map((x, i) => ({ n: x, cls: "lg-mid" + (i === 0 ? " lg-sep" : "") })),
      ...c.outputs.map((x, i) => ({ n: x, cls: i === 0 ? "lg-sep" : "" }))
    ];
    rows = all.map((r, i) => {
      const pattern = {};
      c.inputs.forEach((x) => {
        pattern[x] = r[x];
      });
      return { v: i, mask: 0, pattern, cells: cols.map((col) => String(r[col.n])) };
    });
  }
  cols.forEach((col) => h("th", col.cls, head, col.n));
  const tbody = h("tbody", "", table);
  const trs = rows.map((row) => {
    const tr = h("tr", "", tbody);
    row.cells.forEach((txt, k) => h("td", cols[k].cls, tr, txt));
    return tr;
  });
  return {
    table,
    rows,
    trs,
    colNames: cols.map((x) => x.n),
    markActive(idx) {
      rows.forEach((r, i) => trs[i].classList.toggle("lg-active", (idx & ~r.mask) === r.v));
    }
  };
}
function tableToMarkdown(colNames, cellRows) {
  const esc = (s2) => String(s2).replace(/\|/g, "\\|");
  const row = (cells) => "| " + cells.map(esc).join(" | ") + " |";
  const sep = "| " + colNames.map(() => ":-:").join(" | ") + " |";
  return [row(colNames), sep, ...cellRows.map(row)].join("\n");
}

// src/ui/kmap.js
var KGRAY = (k) => k === 0 ? [0] : k === 1 ? [0, 1] : [0, 1, 3, 2];
var KCOLORS = ["#e5484d", "#3b82f6", "#30a46c", "#f5a524", "#8e4ec6", "#12a594"];
function kmapArcs(cube, n, startVar, count) {
  const size = 1 << count, g = KGRAY(count), pos = [];
  for (let p = 0; p < size; p++) {
    let ok = true;
    for (let j = 0; j < count && ok; j++) {
      const bit = 1 << n - 1 - (startVar + j);
      if (cube.mask & bit)
        continue;
      if ((cube.v & bit ? 1 : 0) !== (g[p] >> count - 1 - j & 1))
        ok = false;
    }
    if (ok)
      pos.push(p);
  }
  if (!pos.length)
    return [];
  if (pos.length === size)
    return [{ a: 0, b: size - 1, openA: false, openB: false }];
  const runs = [];
  let st = pos[0], prev = pos[0];
  for (let i = 1; i < pos.length; i++) {
    if (pos[i] === prev + 1)
      prev = pos[i];
    else {
      runs.push([st, prev]);
      st = pos[i];
      prev = pos[i];
    }
  }
  runs.push([st, prev]);
  if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === size - 1) {
    return runs.map((r, i) => ({ a: r[0], b: r[1], openA: i === 0, openB: i === runs.length - 1 }));
  }
  return runs.map((r) => ({ a: r[0], b: r[1], openA: false, openB: false }));
}
function outlinePath(x, y, w, hh, r, oL, oR, oT, oB) {
  const rTL = !oT && !oL ? r : 0, rTR = !oT && !oR ? r : 0, rBR = !oB && !oR ? r : 0, rBL = !oB && !oL ? r : 0;
  const d = [];
  if (!oT)
    d.push(`M${x + rTL},${y} L${x + w - rTR},${y}`);
  if (rTR)
    d.push(`M${x + w - rTR},${y} A${rTR},${rTR} 0 0 1 ${x + w},${y + rTR}`);
  if (!oR)
    d.push(`M${x + w},${y + rTR} L${x + w},${y + hh - rBR}`);
  if (rBR)
    d.push(`M${x + w},${y + hh - rBR} A${rBR},${rBR} 0 0 1 ${x + w - rBR},${y + hh}`);
  if (!oB)
    d.push(`M${x + w - rBR},${y + hh} L${x + rBL},${y + hh}`);
  if (rBL)
    d.push(`M${x + rBL},${y + hh} A${rBL},${rBL} 0 0 1 ${x},${y + hh - rBL}`);
  if (!oL)
    d.push(`M${x},${y + hh - rBL} L${x},${y + rTL}`);
  if (rTL)
    d.push(`M${x},${y + rTL} A${rTL},${rTL} 0 0 1 ${x + rTL},${y}`);
  return d.join(" ");
}
function kmapPieces(cube, n, gridVars, rowVars, colVars, extra, slice) {
  for (let j = 0; j < extra; j++) {
    const bit = 1 << n - 1 - (gridVars + j);
    if (cube.mask & bit)
      continue;
    if ((cube.v & bit ? 1 : 0) !== (slice >> extra - 1 - j & 1))
      return [];
  }
  const rows = kmapArcs(cube, n, 0, rowVars), cols = kmapArcs(cube, n, rowVars, colVars);
  const out = [];
  rows.forEach((ra) => cols.forEach((ca) => out.push({
    r0: ra.a,
    r1: ra.b,
    c0: ca.a,
    c1: ca.b,
    oT: ra.openA,
    oB: ra.openB,
    oL: ca.openA,
    oR: ca.openB
  })));
  return out;
}
function renderKmaps(parent, c, all, exprs, ctx) {
  const n = c.inputs.length;
  if (n < 2 || n > 6) {
    h("div", "lg-note", parent, "Karnaugh maps are drawn for 2 to 6 inputs.");
    return null;
  }
  const gridVars = Math.min(n, 4), rowVars = Math.floor(gridVars / 2), colVars = gridVars - rowVars, extra = n - gridVars;
  const nR = 1 << rowVars, nC = 1 << colVars;
  const CW = 46, CH = 38, LBLW = 64, HDRH = 44;
  const bits = (v, k) => k ? v.toString(2).padStart(k, "0") : "";
  const cellIndex = (rg, cg, slice) => {
    let m = 0;
    const put = (val, startK, count) => {
      for (let j = 0; j < count; j++)
        m |= (val >> count - 1 - j & 1) << n - 1 - (startK + j);
    };
    put(rg, 0, rowVars);
    put(cg, rowVars, colVars);
    put(slice, gridVars, extra);
    return m;
  };
  const actives = [];
  exprs.forEach((e) => {
    const blk = h("div", "lg-kmap-block", parent);
    const head = h("div", "lg-title", blk);
    h("span", "", head, `Karnaugh map: ${e.name}`);
    if (e.cov.const !== void 0) {
      h("div", "lg-note", blk, `${e.name} is constant ${e.cov.const}`);
      return;
    }
    h("span", "lg-muted-text", head, e.cov.exact ? "  minimal cover " : "  near-minimal cover ");
    const svgs = [];
    addExportButton(head, ctx.app, () => svgs[0], "karnaugh-" + e.name);
    const maps = h("div", "lg-kmaps", blk);
    for (let slice = 0; slice < 1 << extra; slice++) {
      const holder = h("div", "lg-kmap-holder", maps);
      const W = LBLW + nC * CW + 8, H = HDRH + nR * CH + 8;
      const svg = s("svg", { class: "lg-svg lg-kmap", viewBox: `0 0 ${W} ${H}`, width: W, height: H }, holder);
      svgs.push(svg);
      s("line", { class: "lg-kline", x1: 0, y1: 0, x2: LBLW, y2: HDRH }, svg);
      s("text", { class: "lg-klabel", x: LBLW - 6, y: 15, "text-anchor": "end" }, svg, c.inputs.slice(rowVars, gridVars).join(""));
      s("text", { class: "lg-klabel", x: 6, y: HDRH - 7 }, svg, c.inputs.slice(0, rowVars).join(""));
      KGRAY(colVars).forEach((cg, j) => s("text", { class: "lg-kcode", x: LBLW + (j + 0.5) * CW, y: HDRH - 8, "text-anchor": "middle" }, svg, bits(cg, colVars)));
      KGRAY(rowVars).forEach((rg, i) => s("text", { class: "lg-kcode", x: LBLW - 8, y: HDRH + (i + 0.5) * CH + 4, "text-anchor": "end" }, svg, bits(rg, rowVars)));
      KGRAY(rowVars).forEach((rg, i) => KGRAY(colVars).forEach((cg, j) => {
        const m = cellIndex(rg, cg, slice), val = all[m][e.name];
        const rect = s("rect", { class: "lg-kcell", x: LBLW + j * CW, y: HDRH + i * CH, width: CW, height: CH }, svg);
        const isDontCare = val === -1;
        const textClass = "lg-kval" + (val === 1 ? " one" : "") + (isDontCare ? " lg-kval-x" : "");
        s("text", { class: textClass, x: LBLW + (j + 0.5) * CW, y: HDRH + (i + 0.5) * CH + 5, "text-anchor": "middle" }, svg, isDontCare ? "X" : String(val));
        s("text", { class: "lg-knum", x: LBLW + (j + 1) * CW - 4, y: HDRH + (i + 1) * CH - 4, "text-anchor": "end" }, svg, String(m));
        clickable(rect, () => ctx.onPick(m));
        actives.push({ rect, m });
      }));
      e.cov.cover.forEach((cb, gi) => {
        const color = KCOLORS[gi % KCOLORS.length], inset = 3 + gi % 3 * 3;
        kmapPieces(cb, n, gridVars, rowVars, colVars, extra, slice).forEach((p) => {
          const x0 = LBLW + p.c0 * CW + (p.oL ? 0 : inset), x1 = LBLW + (p.c1 + 1) * CW - (p.oR ? 0 : inset);
          const y0 = HDRH + p.r0 * CH + (p.oT ? 0 : inset), y1 = HDRH + (p.r1 + 1) * CH - (p.oB ? 0 : inset);
          s("rect", { class: "lg-kfill", x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 8, fill: color }, svg);
          s("path", { class: "lg-kgroup", d: outlinePath(x0, y0, x1 - x0, y1 - y0, 8, p.oL, p.oR, p.oT, p.oB), stroke: color }, svg);
        });
      });
      if (extra)
        s("text", { class: "lg-kcode", x: W - 6, y: 14, "text-anchor": "end" }, svg, c.inputs.slice(gridVars).join("") + "=" + bits(slice, extra));
    }
    const legend = h("div", "lg-legend", blk);
    e.cov.cover.forEach((cb, gi) => {
      const item = h("span", "lg-legend-item", legend);
      h("span", "lg-swatch", item).style.background = KCOLORS[gi % KCOLORS.length];
      math(cubeLatex(c, cb), item);
    });
  });
  return { markActive(idx) {
    actives.forEach((a) => a.rect.classList.toggle("lg-kactive", a.m === idx));
  } };
}

// src/ui/block.js
function renderBlock(src, el, plugin) {
  const S = plugin.settings, app = plugin.app;
  const wrap = h("div", "lg-wrap", el);
  let c;
  try {
    c = parse(src, { maxInputs: S.maxInputs, maxGates: S.maxGates, maxMuxInputs: S.maxMuxInputs });
  } catch (e) {
    h("div", "lg-error", wrap, e.message);
    return { dispose() {
    } };
  }
  const O = c.opts;
  if (O.help)
    renderHelp(wrap, plugin);
  if (c.empty)
    return { dispose() {
    } };
  const part = (name, def) => O.hide.has(name) ? false : O.show.has(name) ? true : def;
  const analyzable = c.inputs.length <= ANALYSIS_MAX_INPUTS;
  const all = analyzable ? truthTable(c) : null;
  const exprs = buildExpressions(c, all);
  const bubbles = O.bubbles !== null ? O.bubbles : S.bubblePushing;
  const method = O.simplify !== null ? O.simplify === "off" ? null : O.simplify : S.expSimplify ? S.simplifyMethod : null;
  const compact = O.compact !== null ? O.compact : S.collapseDontCare;
  const view = O.timing || S.timingView;
  let delaySec = O.delay !== null ? O.delay : S.delayEnabled ? S.delaySeconds : 0;
  if (O.timing && delaySec === 0)
    delaySec = 1;
  const getDelay = () => delaySec < 0 ? Math.random() * 5 : delaySec;
  const showGraph = delaySec !== 0 && (view === "graph" || view === "both") && part("timing", true);
  const anim = delaySec !== 0 && (view === "animation" || view === "both");
  const hspacing = parseSpacing(S.hSpacing) || { px: 90 };
  const inputState = {};
  c.inputs.forEach((n) => {
    inputState[n] = 0;
  });
  const diagrams = [];
  let mainDiagram = null, timing = null, table = null, kmaps = null;
  function highlight() {
    const idx = c.inputs.reduce((a, n) => a * 2 + (inputState[n] ? 1 : 0), 0);
    if (table)
      table.markActive(idx);
    if (kmaps)
      kmaps.markActive(idx);
  }
  function setInputs(patch) {
    if (timing && mainDiagram && mainDiagram.sim.pending() === 0)
      timing.begin(mainDiagram.sim.vals);
    Object.assign(inputState, patch);
    diagrams.forEach((d) => d.sim.setInputs(patch));
    highlight();
  }
  const toggle = (n) => {
    const currentVal = mainDiagram ? mainDiagram.sim.vals[n] : inputState[n];
    setInputs({ [n]: currentVal ? 0 : 1 });
  };
  const pickIndex = (m) => {
    const patch = {};
    c.inputs.forEach((n, k) => {
      patch[n] = m >> c.inputs.length - 1 - k & 1;
    });
    setInputs(patch);
  };
  const base = { app, hspacing, vgap: S.vSpacing, bubbles, anim, getDelay, onToggle: toggle };
  if (part("diagram", true)) {
    const holder = h("div", "", wrap);
    mainDiagram = createDiagram(c, holder, Object.assign({}, base, {
      title: "Circuit",
      exportName: "circuit",
      onChange: (sig, v) => {
        if (timing)
          timing.record(sig, v);
      }
    }));
    if (showGraph) {
      const kinds = {};
      c.inputs.forEach((n) => {
        kinds[n] = "in";
      });
      c.outputs.forEach((n) => {
        kinds[n] = "out";
      });
      timing = createTiming(holder, [...c.inputs, ...c.middles, ...c.outputs], kinds, app);
      timing.setLastVals(() => mainDiagram.sim.vals);
      timing.begin(mainDiagram.sim.vals);
    }
    diagrams.push(mainDiagram);
  }
  if (method && part("diagram", true)) {
    if (!analyzable && method !== "structural") {
      h("div", "lg-note", wrap, `"${method}" needs at most ${ANALYSIS_MAX_INPUTS} inputs. "structural" works at any size.`);
    } else {
      let r = null;
      try {
        r = reduceCircuit(c, all, method);
      } catch (e) {
        h("div", "lg-note", wrap, "Reduction failed: " + e.message);
      }
      if (r) {
        const chosen = method === "best" ? ` (${r.method})` : "";
        Object.keys(r.consts).forEach((o) => h("div", "lg-note", wrap, `${o} reduces to the constant ${r.consts[o]}`));
        if (r.verified === "FAILED") {
          h("div", "lg-error", wrap, "The reduced circuit did not match the original, so it is not shown. Please report this circuit.");
        } else if (r.circuit && !(r.method === "structural" && r.after.gates >= r.before.gates)) {
          const check = r.verified === "exact" ? "checked on all inputs" : "checked on 4096 random inputs";
          diagrams.push(createDiagram(r.circuit, wrap, Object.assign({}, base, {
            title: `Reduced, ${METHOD_LABEL[r.method]}${chosen}: ${r.before.gates} to ${r.after.gates} gates (${check})`,
            exportName: "circuit-reduced"
          })));
          if (r.after.gates > r.before.gates)
            h("div", "lg-note", wrap, 'This form has more gates than your circuit: two-level logic can be larger (parity/XOR circuits are the classic case). Try "structural" or "best".');
        } else if (r.method === "structural") {
          h("div", "lg-note", wrap, `No structural reduction found: ${r.before.gates} gates is already minimal for these rewrite rules.`);
        }
      }
    }
  }
  if (part("expr", S.showExpr)) {
    const box = h("div", "lg-expr", wrap);
    exprs.forEach((e) => {
      const same = e.raw === e.min;
      if (e.raw && !same)
        math(`${nm(e.name)} = ${e.raw}`, h("div", "lg-expr-row", box));
      if (e.min !== null) {
        const r2 = h("div", "lg-expr-row", box);
        math(`${nm(e.name)} = ${e.min}`, r2);
        if (e.raw && !same)
          h("span", "lg-expr-tag", r2, e.cov.exact === false ? " simplified (near-minimal)" : " simplified");
      } else if (!e.raw) {
        h("div", "lg-note", box, `${e.name}: expression too long to display`);
      }
    });
    if (!analyzable)
      h("div", "lg-note", box, `More than ${ANALYSIS_MAX_INPUTS} inputs: only the structural expression is shown.`);
    if (typeof import_obsidian6.finishRenderMath === "function")
      (0, import_obsidian6.finishRenderMath)();
  }
  if (analyzable && part("kmap", S.showKmap)) {
    const kb = h("div", "lg-kmap-wrap", wrap);
    kmaps = renderKmaps(kb, c, all, exprs, { app, onPick: pickIndex });
    if (typeof import_obsidian6.finishRenderMath === "function")
      (0, import_obsidian6.finishRenderMath)();
  }
  const showTable = part("table", S.showTable);
  if (analyzable && showTable) {
    table = renderTable(wrap, c, all, compact);
    table.trs.forEach((tr, i) => tr.addEventListener("click", () => {
      const patch = {};
      c.inputs.forEach((n) => {
        const p = table.rows[i].pattern[n];
        patch[n] = p === "X" ? inputState[n] : p;
      });
      setInputs(patch);
    }));
  } else if (!analyzable && showTable) {
    h("div", "lg-note", wrap, `Truth table hidden: more than ${ANALYSIS_MAX_INPUTS} inputs (2^${c.inputs.length} rows). The diagram is still interactive.`);
  }
  highlight();
  const actions = h("div", "lg-actions", wrap);
  const btn = (label, fn) => h("button", "", actions, label).addEventListener("click", () => copy(fn()));
  if (table)
    btn("Copy table (Markdown)", () => tableToMarkdown(table.colNames, table.rows.map((r) => r.cells)));
  if (analyzable)
    btn("Copy expressions (LaTeX)", () => toLatexSource(exprs));
  btn("Copy diagram (Mermaid)", () => toMermaid(c));
  return {
    dispose() {
      diagrams.forEach((d) => d.dispose());
      if (timing)
        timing.dispose();
    }
  };
}

// src/main.js
var LogicGraphPlugin = class extends import_obsidian7.Plugin {
  constructor() {
    super(...arguments);
    this.liveBlocks = /* @__PURE__ */ new Set();
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new LogicGraphSettingTab(this.app, this));
    this.api = {
      version: this.manifest.version,
      parse: (src, limits) => parse(src, limits),
      getSettings: () => this.settings,
      providers: PROVIDERS,
      fence
    };
    ["logic", "Logic", "logic-graph"].forEach((lang) => {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el) => {
        const handle = renderBlock(source, el, this);
        if (handle && handle.dispose)
          this.liveBlocks.add(handle);
      });
    });
    this.addCommand({
      id: "insert-block",
      name: "Insert logic block",
      editorCallback: (ed) => ed.replaceSelection(fence("(a,b) AND (c)\n(c,b) XOR (d)\n(d) NOT (y)"))
    });
    this.addCommand({
      id: "insert-help",
      name: "Insert help block (@help)",
      editorCallback: (ed) => ed.replaceSelection(fence("@help"))
    });
    this.addCommand({
      id: "insert-template",
      name: "Insert logic block from template\u2026",
      editorCallback: (ed) => new TemplateModal(this.app, (t) => ed.replaceSelection(fence(t.code))).open()
    });
    this.addCommand({
      id: "wrap-selection",
      name: "Wrap selection in logic block",
      editorCallback: (ed) => {
        const sel = ed.getSelection();
        ed.replaceSelection(fence(sel || "(a,b) AND (y)"));
      }
    });
    Object.keys(GATES).forEach((type) => {
      this.addCommand({
        id: "gate-" + type.toLowerCase(),
        name: `Insert gate line: ${type}`,
        editorCallback: (ed) => ed.replaceSelection(GATES[type].min === 1 ? `(a) ${type} (y)
` : `(a,b) ${type} (y)
`)
      });
    });
    ["@simplify structural", "@bubbles", "@timing-both", "@timing-graph", "@timing-animation", "@hide table", "@show kmap"].forEach((d) => {
      this.addCommand({
        id: "directive-" + d.slice(1).replace(/\s+/g, "-"),
        name: `Insert directive: ${d}`,
        editorCallback: (ed) => ed.replaceSelection(d + "\n")
      });
    });
  }
  onunload() {
    this.liveBlocks.forEach((b) => {
      if (b.dispose)
        b.dispose();
    });
    this.liveBlocks.clear();
  }
  refreshAll() {
    this.app.workspace.getLeavesOfType("markdown").forEach((leaf) => {
      const view = leaf.view;
      if (!view)
        return;
      if (view.previewMode && typeof view.previewMode.rerender === "function") {
        view.previewMode.rerender(true);
      }
    });
  }
  async loadSettings() {
    this.settings = sanitizeSettings(await this.loadData());
  }
  async saveSettings() {
    this.settings = Object.assign(this.settings, sanitizeSettings(this.settings));
    await this.saveData(this.settings);
  }
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsic3JjL21haW4uanMiLCAic3JjL2NvcmUvZ2F0ZXMuanMiLCAic3JjL2NvcmUvY29uc3RhbnRzLmpzIiwgInNyYy9jb3JlL3BhcnNlci5qcyIsICJzcmMvc2V0dGluZ3MvdGFiLmpzIiwgInNyYy9zZXR0aW5ncy9zZXR0aW5ncy5qcyIsICJzcmMvY29yZS9sYXRleC5qcyIsICJzcmMvY29yZS9taW5pbWl6ZS5qcyIsICJzcmMvY29yZS9zeW50aGVzaXplLmpzIiwgInNyYy9zZXR0aW5ncy9wcm92aWRlcnMuanMiLCAic3JjL3RlbXBsYXRlcy5qcyIsICJzcmMvdWkvYmxvY2suanMiLCAic3JjL2NvcmUvc2ltLmpzIiwgInNyYy9jb3JlL3JlZHVjZS5qcyIsICJzcmMvdWkvZG9tLmpzIiwgInNyYy91aS9jb3B5LmpzIiwgInNyYy91aS9oZWxwLmpzIiwgInNyYy9jb3JlL2J1YmJsZXMuanMiLCAic3JjL3VpL2xheW91dC5qcyIsICJzcmMvdWkvZXhwb3J0LWltYWdlLmpzIiwgInNyYy91aS9kaWFncmFtLmpzIiwgInNyYy91aS90aW1pbmcuanMiLCAic3JjL2NvcmUvY29tcGFjdC5qcyIsICJzcmMvdWkvdGFibGUuanMiLCAic3JjL3VpL2ttYXAuanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9tYWluLmpzXG5pbXBvcnQgeyBQbHVnaW4gfSBmcm9tIFwib2JzaWRpYW5cIjtcbmltcG9ydCB7IEdBVEVTIH0gZnJvbSBcIi4vY29yZS9nYXRlcy5qc1wiO1xuaW1wb3J0IHsgcGFyc2UgfSBmcm9tIFwiLi9jb3JlL3BhcnNlci5qc1wiO1xuaW1wb3J0IHsgTG9naWNHcmFwaFNldHRpbmdUYWIgfSBmcm9tIFwiLi9zZXR0aW5ncy90YWIuanNcIjtcbmltcG9ydCB7IHNhbml0aXplU2V0dGluZ3MgfSBmcm9tIFwiLi9zZXR0aW5ncy9zZXR0aW5ncy5qc1wiO1xuaW1wb3J0IHsgUFJPVklERVJTIH0gZnJvbSBcIi4vc2V0dGluZ3MvcHJvdmlkZXJzLmpzXCI7XG5pbXBvcnQgeyBmZW5jZSwgVGVtcGxhdGVNb2RhbCB9IGZyb20gXCIuL3RlbXBsYXRlcy5qc1wiO1xuaW1wb3J0IHsgcmVuZGVyQmxvY2sgfSBmcm9tIFwiLi91aS9ibG9jay5qc1wiO1xuXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBMb2dpY0dyYXBoUGx1Z2luIGV4dGVuZHMgUGx1Z2luIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoLi4uYXJndW1lbnRzKTtcbiAgICB0aGlzLmxpdmVCbG9ja3MgPSBuZXcgU2V0KCk7XG4gIH1cblxuICBhc3luYyBvbmxvYWQoKSB7XG4gICAgYXdhaXQgdGhpcy5sb2FkU2V0dGluZ3MoKTtcbiAgICB0aGlzLmFkZFNldHRpbmdUYWIobmV3IExvZ2ljR3JhcGhTZXR0aW5nVGFiKHRoaXMuYXBwLCB0aGlzKSk7XG4gICAgXG4gICAgdGhpcy5hcGkgPSB7XG4gICAgICB2ZXJzaW9uOiB0aGlzLm1hbmlmZXN0LnZlcnNpb24sXG4gICAgICBwYXJzZTogKHNyYywgbGltaXRzKSA9PiBwYXJzZShzcmMsIGxpbWl0cyksXG4gICAgICBnZXRTZXR0aW5nczogKCkgPT4gdGhpcy5zZXR0aW5ncyxcbiAgICAgIHByb3ZpZGVyczogUFJPVklERVJTLFxuICAgICAgZmVuY2VcbiAgICB9O1xuXG4gICAgW1wibG9naWNcIiwgXCJMb2dpY1wiLCBcImxvZ2ljLWdyYXBoXCJdLmZvckVhY2goKGxhbmcpID0+IHtcbiAgICAgIHRoaXMucmVnaXN0ZXJNYXJrZG93bkNvZGVCbG9ja1Byb2Nlc3NvcihsYW5nLCAoc291cmNlLCBlbCkgPT4ge1xuICAgICAgICBjb25zdCBoYW5kbGUgPSByZW5kZXJCbG9jayhzb3VyY2UsIGVsLCB0aGlzKTtcbiAgICAgICAgaWYgKGhhbmRsZSAmJiBoYW5kbGUuZGlzcG9zZSkgdGhpcy5saXZlQmxvY2tzLmFkZChoYW5kbGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwiaW5zZXJ0LWJsb2NrXCIsXG4gICAgICBuYW1lOiBcIkluc2VydCBsb2dpYyBibG9ja1wiLFxuICAgICAgZWRpdG9yQ2FsbGJhY2s6IChlZCkgPT4gZWQucmVwbGFjZVNlbGVjdGlvbihmZW5jZShcIihhLGIpIEFORCAoYylcXG4oYyxiKSBYT1IgKGQpXFxuKGQpIE5PVCAoeSlcIikpXG4gICAgfSk7XG4gICAgXG4gICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgIGlkOiBcImluc2VydC1oZWxwXCIsXG4gICAgICBuYW1lOiBcIkluc2VydCBoZWxwIGJsb2NrIChAaGVscClcIixcbiAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IGVkLnJlcGxhY2VTZWxlY3Rpb24oZmVuY2UoXCJAaGVscFwiKSlcbiAgICB9KTtcbiAgICBcbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwiaW5zZXJ0LXRlbXBsYXRlXCIsXG4gICAgICBuYW1lOiBcIkluc2VydCBsb2dpYyBibG9jayBmcm9tIHRlbXBsYXRlXHUyMDI2XCIsXG4gICAgICBlZGl0b3JDYWxsYmFjazogKGVkKSA9PiBuZXcgVGVtcGxhdGVNb2RhbCh0aGlzLmFwcCwgKHQpID0+IGVkLnJlcGxhY2VTZWxlY3Rpb24oZmVuY2UodC5jb2RlKSkpLm9wZW4oKVxuICAgIH0pO1xuICAgIFxuICAgIHRoaXMuYWRkQ29tbWFuZCh7XG4gICAgICBpZDogXCJ3cmFwLXNlbGVjdGlvblwiLFxuICAgICAgbmFtZTogXCJXcmFwIHNlbGVjdGlvbiBpbiBsb2dpYyBibG9ja1wiLFxuICAgICAgZWRpdG9yQ2FsbGJhY2s6IChlZCkgPT4ge1xuICAgICAgICBjb25zdCBzZWwgPSBlZC5nZXRTZWxlY3Rpb24oKTtcbiAgICAgICAgZWQucmVwbGFjZVNlbGVjdGlvbihmZW5jZShzZWwgfHwgXCIoYSxiKSBBTkQgKHkpXCIpKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIE9iamVjdC5rZXlzKEdBVEVTKS5mb3JFYWNoKCh0eXBlKSA9PiB7XG4gICAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgICBpZDogXCJnYXRlLVwiICsgdHlwZS50b0xvd2VyQ2FzZSgpLFxuICAgICAgICBuYW1lOiBgSW5zZXJ0IGdhdGUgbGluZTogJHt0eXBlfWAsXG4gICAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IGVkLnJlcGxhY2VTZWxlY3Rpb24oR0FURVNbdHlwZV0ubWluID09PSAxID8gYChhKSAke3R5cGV9ICh5KVxcbmAgOiBgKGEsYikgJHt0eXBlfSAoeSlcXG5gKVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBbXCJAc2ltcGxpZnkgc3RydWN0dXJhbFwiLCBcIkBidWJibGVzXCIsIFwiQHRpbWluZy1ib3RoXCIsIFwiQHRpbWluZy1ncmFwaFwiLCBcIkB0aW1pbmctYW5pbWF0aW9uXCIsIFwiQGhpZGUgdGFibGVcIiwgXCJAc2hvdyBrbWFwXCJdLmZvckVhY2goKGQpID0+IHtcbiAgICAgIHRoaXMuYWRkQ29tbWFuZCh7XG4gICAgICAgIGlkOiBcImRpcmVjdGl2ZS1cIiArIGQuc2xpY2UoMSkucmVwbGFjZSgvXFxzKy9nLCBcIi1cIiksXG4gICAgICAgIG5hbWU6IGBJbnNlcnQgZGlyZWN0aXZlOiAke2R9YCxcbiAgICAgICAgZWRpdG9yQ2FsbGJhY2s6IChlZCkgPT4gZWQucmVwbGFjZVNlbGVjdGlvbihkICsgXCJcXG5cIilcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgb251bmxvYWQoKSB7XG4gICAgdGhpcy5saXZlQmxvY2tzLmZvckVhY2goKGIpID0+IHtcbiAgICAgIGlmIChiLmRpc3Bvc2UpIGIuZGlzcG9zZSgpO1xuICAgIH0pO1xuICAgIHRoaXMubGl2ZUJsb2Nrcy5jbGVhcigpO1xuICB9XG5cbiAgcmVmcmVzaEFsbCgpIHtcbiAgICB0aGlzLmFwcC53b3Jrc3BhY2UuZ2V0TGVhdmVzT2ZUeXBlKFwibWFya2Rvd25cIikuZm9yRWFjaCgobGVhZikgPT4ge1xuICAgICAgY29uc3QgdmlldyA9IGxlYWYudmlldztcbiAgICAgIGlmICghdmlldykgcmV0dXJuO1xuICAgICAgaWYgKHZpZXcucHJldmlld01vZGUgJiYgdHlwZW9mIHZpZXcucHJldmlld01vZGUucmVyZW5kZXIgPT09IFwiZnVuY3Rpb25cIikge1xuICAgICAgICB2aWV3LnByZXZpZXdNb2RlLnJlcmVuZGVyKHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgbG9hZFNldHRpbmdzKCkge1xuICAgIHRoaXMuc2V0dGluZ3MgPSBzYW5pdGl6ZVNldHRpbmdzKGF3YWl0IHRoaXMubG9hZERhdGEoKSk7XG4gIH1cblxuICBhc3luYyBzYXZlU2V0dGluZ3MoKSB7XG4gICAgdGhpcy5zZXR0aW5ncyA9IE9iamVjdC5hc3NpZ24odGhpcy5zZXR0aW5ncywgc2FuaXRpemVTZXR0aW5ncyh0aGlzLnNldHRpbmdzKSk7XG4gICAgYXdhaXQgdGhpcy5zYXZlRGF0YSh0aGlzLnNldHRpbmdzKTtcbiAgfVxufSIsICIvL1xuZXhwb3J0IGNvbnN0IEdBVEVTID0ge1xuICBBTkQ6IHsgbWluOiAyLCBzaGFwZTogXCJBTkRcIiwgaW52OiBmYWxzZSwgZm46ICh2KSA9PiB2LmV2ZXJ5KCh4KSA9PiB4KSB9LFxuICBOQU5EOiB7IG1pbjogMiwgc2hhcGU6IFwiQU5EXCIsIGludjogdHJ1ZSwgZm46ICh2KSA9PiAhdi5ldmVyeSgoeCkgPT4geCkgfSxcbiAgT1I6IHsgbWluOiAyLCBzaGFwZTogXCJPUlwiLCBpbnY6IGZhbHNlLCBmbjogKHYpID0+IHYuc29tZSgoeCkgPT4geCkgfSxcbiAgTk9SOiB7IG1pbjogMiwgc2hhcGU6IFwiT1JcIiwgaW52OiB0cnVlLCBmbjogKHYpID0+ICF2LnNvbWUoKHgpID0+IHgpIH0sXG4gIFhPUjogeyBtaW46IDIsIHNoYXBlOiBcIlhPUlwiLCBpbnY6IGZhbHNlLCBmbjogKHYpID0+IHYuZmlsdGVyKCh4KSA9PiB4KS5sZW5ndGggJSAyID09PSAxIH0sXG4gIFhOT1I6IHsgbWluOiAyLCBzaGFwZTogXCJYT1JcIiwgaW52OiB0cnVlLCBmbjogKHYpID0+IHYuZmlsdGVyKCh4KSA9PiB4KS5sZW5ndGggJSAyID09PSAwIH0sXG4gIE5PVDogeyBtaW46IDEsIG1heDogMSwgc2hhcGU6IFwiQlVGXCIsIGludjogdHJ1ZSwgZm46ICh2KSA9PiAhdlswXSB9LFxuICBCVUY6IHsgbWluOiAxLCBtYXg6IDEsIHNoYXBlOiBcIkJVRlwiLCBpbnY6IGZhbHNlLCBmbjogKHYpID0+ICEhdlswXSB9LFxuICBNVVg6IHsgXG4gICAgbWluOiAzLCBcbiAgICBzaGFwZTogXCJNVVhcIiwgXG4gICAgaW52OiBmYWxzZSwgXG4gICAgZm46ICh2KSA9PiB7XG4gICAgICBjb25zdCBuID0gdi5sZW5ndGg7XG4gICAgICBsZXQgayA9IDE7XG4gICAgICB3aGlsZSAoKDEgPDwgaykgKyBrIDwgbikgaysrO1xuICAgICAgY29uc3QgZGF0YSA9IHYuc2xpY2UoMCwgbiAtIGspO1xuICAgICAgbGV0IGlkeCA9IDA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGs7IGkrKykgaWR4ID0gKGlkeCA8PCAxKSB8ICh2W24gLSBrICsgaV0gPyAxIDogMCk7XG4gICAgICByZXR1cm4gISFkYXRhW2lkeF07XG4gICAgfSBcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IENVU1RPTV9HQVRFUyA9IHt9O1xuXG5leHBvcnQgZnVuY3Rpb24gcmVzZXRDdXN0b21NdXhlcygpIHtcbiAgT2JqZWN0LmtleXMoQ1VTVE9NX0dBVEVTKS5mb3JFYWNoKGsgPT4ge1xuICAgIGRlbGV0ZSBHQVRFU1trXTtcbiAgICBkZWxldGUgQ1VTVE9NX0dBVEVTW2tdO1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRlZmluZUN1c3RvbU11eChuYW1lLCBvcHMpIHtcbiAgY29uc3QgbnVtT3BzID0gb3BzLmxlbmd0aDtcbiAgaWYgKG51bU9wcyA8IDIgfHwgKG51bU9wcyAmIChudW1PcHMgLSAxKSkgIT09IDApIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoYEN1c3RvbSBNVVggXCIke25hbWV9XCIgbmVlZHMgYSBwb3dlciBvZiAyIG9wZXJhdGlvbnMgKDIsIDQsIDgpLiBHb3QgJHtudW1PcHN9LmApO1xuICB9XG4gIGNvbnN0IHNlbEJpdHMgPSBNYXRoLmxvZzIobnVtT3BzKTtcbiAgZm9yIChjb25zdCBvcCBvZiBvcHMpIHtcbiAgICBpZiAoIUdBVEVTW29wXSkgdGhyb3cgbmV3IEVycm9yKGBDdXN0b20gTVVYIFwiJHtuYW1lfVwiIGhhcyBhbiB1bmtub3duIGdhdGUgb3BlcmF0aW9uOiBcIiR7b3B9XCJgKTtcbiAgfVxuICBcbiAgQ1VTVE9NX0dBVEVTW25hbWVdID0ge1xuICAgIG1pbjogMiArIHNlbEJpdHMsXG4gICAgbWF4OiAyICsgc2VsQml0cyxcbiAgICBzaGFwZTogXCJNVVhcIixcbiAgICBpbnY6IGZhbHNlLFxuICAgIGlzQ3VzdG9tOiB0cnVlLFxuICAgIGZuOiAodikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IHYuc2xpY2UoMCwgMik7XG4gICAgICBsZXQgc2VsID0gMDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VsQml0czsgaSsrKSBzZWwgPSAoc2VsIDw8IDEpIHwgKHZbMiArIGldID8gMSA6IDApO1xuICAgICAgcmV0dXJuIEdBVEVTW29wc1tzZWxdXS5mbihkYXRhKTtcbiAgICB9XG4gIH07XG4gIEdBVEVTW25hbWVdID0gQ1VTVE9NX0dBVEVTW25hbWVdO1xufVxuXG5leHBvcnQgY29uc3QgSU5WRVJTRSA9IHsgQU5EOiBcIk5BTkRcIiwgTkFORDogXCJBTkRcIiwgT1I6IFwiTk9SXCIsIE5PUjogXCJPUlwiLCBYT1I6IFwiWE5PUlwiLCBYTk9SOiBcIlhPUlwiIH07XG5leHBvcnQgY29uc3QgQkFTRSA9IHsgQU5EOiBcIkFORFwiLCBOQU5EOiBcIkFORFwiLCBPUjogXCJPUlwiLCBOT1I6IFwiT1JcIiwgWE9SOiBcIlhPUlwiLCBYTk9SOiBcIlhPUlwiIH07XG5leHBvcnQgY29uc3QgSU5WRVJUSU5HID0geyBOQU5EOiAxLCBOT1I6IDEsIFhOT1I6IDEsIE5PVDogMSB9OyIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9jb25zdGFudHMuanNcbmV4cG9ydCBjb25zdCBIQVJEX01BWF9JTlBVVFMgPSAzMjtcbmV4cG9ydCBjb25zdCBIQVJEX01BWF9HQVRFUyA9IDI1NjtcbmV4cG9ydCBjb25zdCBBTkFMWVNJU19NQVhfSU5QVVRTID0gMTI7XG5leHBvcnQgY29uc3QgTUFYX0dBVEVfRkFOSU4gPSA2O1xuXG5leHBvcnQgY29uc3QgSEFSRF9NQVhfTVVYX0lOUFVUUyA9IDE2O1xuZXhwb3J0IGNvbnN0IERFRkFVTFRfTUFYX01VWF9JTlBVVFMgPSA4O1xuXG5leHBvcnQgY29uc3QgSURfUkUgPSAvXltBLVphLXpfXVtBLVphLXowLTlfXSokLztcbmV4cG9ydCBjb25zdCBjbGFtcCA9ICh4LCBsbywgaGkpID0+IE1hdGgubWluKGhpLCBNYXRoLm1heChsbywgeCkpO1xuZXhwb3J0IGNvbnN0IERFRkFVTFRfTUFYX0lOUFVUUyA9IDEyO1xuZXhwb3J0IGNvbnN0IERFRkFVTFRfTUFYX0dBVEVTID0gNjQ7XG5leHBvcnQgY29uc3QgUkVEVUNFX01FVEhPRFMgPSBbXCJzdHJ1Y3R1cmFsXCIsIFwiYmVzdFwiLCBcInNvcFwiLCBcInBvc1wiLCBcIm5hbmRcIiwgXCJub3JcIl07XG5leHBvcnQgY29uc3QgVElNSU5HX1ZJRVdTID0gW1wiZ3JhcGhcIiwgXCJhbmltYXRpb25cIiwgXCJib3RoXCJdOyIsICJpbXBvcnQgeyBcbiAgVElNSU5HX1ZJRVdTLCBSRURVQ0VfTUVUSE9EUywgREVGQVVMVF9NQVhfR0FURVMsIERFRkFVTFRfTUFYX0lOUFVUUywgXG4gIElEX1JFLCBNQVhfR0FURV9GQU5JTiwgSEFSRF9NQVhfR0FURVMsIEhBUkRfTUFYX0lOUFVUUywgXG4gIERFRkFVTFRfTUFYX01VWF9JTlBVVFMsIEhBUkRfTUFYX01VWF9JTlBVVFMgXG59IGZyb20gXCIuL2NvbnN0YW50cy5qc1wiO1xuaW1wb3J0IHsgR0FURVMsIHJlc2V0Q3VzdG9tTXV4ZXMsIGRlZmluZUN1c3RvbU11eCB9IGZyb20gXCIuL2dhdGVzLmpzXCI7XG5cbnZhciBQQVJUUyA9IFtcInRhYmxlXCIsIFwiZXhwclwiLCBcImRpYWdyYW1cIiwgXCJrbWFwXCIsIFwidGltaW5nXCJdO1xudmFyIERJUkVDVElWRV9MSVNUID0gXCJAaGVscCwgQGhpZGUsIEBzaG93LCBAc2ltcGxpZnkgKEByZWR1Y2UpLCBAYnViYmxlcywgQGNvbXBhY3QsIEBkZWxheSwgQHRpbWluZy1ncmFwaCwgQHRpbWluZy1hbmltYXRpb24sIEB0aW1pbmctYm90aFwiO1xuXG5mdW5jdGlvbiBhcHBseURpcmVjdGl2ZShsaW5lLCBuLCBvKSB7XG4gIGNvbnN0IG0gPSBsaW5lLm1hdGNoKC9eQChbXFx3LV0rKVxccyooLiopJC8pO1xuICBpZiAoIW0pIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBtYWxmb3JtZWQgZGlyZWN0aXZlYCk7XG4gIGxldCBuYW1lID0gbVsxXS50b0xvd2VyQ2FzZSgpO1xuICBjb25zdCBhcmdzID0gbVsyXS50b0xvd2VyQ2FzZSgpLnNwbGl0KC9bLFxcc10rLykuZmlsdGVyKEJvb2xlYW4pO1xuICBpZiAobmFtZSA9PT0gXCJyZWR1Y2VcIikgbmFtZSA9IFwic2ltcGxpZnlcIjtcbiAgaWYgKG5hbWUuc3RhcnRzV2l0aChcInRpbWluZy1cIikpIHtcbiAgICBhcmdzLnVuc2hpZnQobmFtZS5zbGljZSg3KSk7XG4gICAgbmFtZSA9IFwidGltaW5nXCI7XG4gIH1cbiAgc3dpdGNoIChuYW1lKSB7XG4gICAgY2FzZSBcImhlbHBcIjogby5oZWxwID0gdHJ1ZTsgYnJlYWs7XG4gICAgY2FzZSBcInRpbWluZ1wiOiB7XG4gICAgICBjb25zdCBhID0gYXJnc1swXSB8fCBcImdyYXBoXCI7XG4gICAgICBpZiAoIVRJTUlOR19WSUVXUy5pbmNsdWRlcyhhKSkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IHVzZSBAdGltaW5nLWdyYXBoLCBAdGltaW5nLWFuaW1hdGlvbiBvciBAdGltaW5nLWJvdGhgKTtcbiAgICAgIG8udGltaW5nID0gYTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBjYXNlIFwiaGlkZVwiOlxuICAgIGNhc2UgXCJzaG93XCI6XG4gICAgICBpZiAoIWFyZ3MubGVuZ3RoKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogXCJAJHtuYW1lfVwiIG5lZWRzOiAke1BBUlRTLmpvaW4oXCIsIFwiKX1gKTtcbiAgICAgIGFyZ3MuZm9yRWFjaCgoYSkgPT4ge1xuICAgICAgICBpZiAoIVBBUlRTLmluY2x1ZGVzKGEpKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogY2Fubm90ICR7bmFtZX0gXCIke2F9XCIgKCR7UEFSVFMuam9pbihcIiwgXCIpfSlgKTtcbiAgICAgICAgKG5hbWUgPT09IFwiaGlkZVwiID8gby5oaWRlIDogby5zaG93KS5hZGQoYSk7XG4gICAgICAgIChuYW1lID09PSBcImhpZGVcIiA/IG8uc2hvdyA6IG8uaGlkZSkuZGVsZXRlKGEpO1xuICAgICAgfSk7XG4gICAgICBicmVhaztcbiAgICBjYXNlIFwic2ltcGxpZnlcIjoge1xuICAgICAgY29uc3QgYSA9IGFyZ3NbMF0gfHwgXCJzdHJ1Y3R1cmFsXCI7XG4gICAgICBpZiAoYSA9PT0gXCJvZmZcIikgby5zaW1wbGlmeSA9IFwib2ZmXCI7XG4gICAgICBlbHNlIGlmIChSRURVQ0VfTUVUSE9EUy5pbmNsdWRlcyhhKSkgby5zaW1wbGlmeSA9IGE7XG4gICAgICBlbHNlIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBcIkBzaW1wbGlmeVwiIHRha2VzICR7UkVEVUNFX01FVEhPRFMuam9pbihcIiwgXCIpfSBvciBvZmZgKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBjYXNlIFwiYnViYmxlc1wiOiBvLmJ1YmJsZXMgPSBhcmdzWzBdICE9PSBcIm9mZlwiOyBicmVhaztcbiAgICBjYXNlIFwiY29tcGFjdFwiOiBvLmNvbXBhY3QgPSBhcmdzWzBdICE9PSBcIm9mZlwiOyBicmVhaztcbiAgICBjYXNlIFwiZGVsYXlcIjoge1xuICAgICAgY29uc3QgYSA9IGFyZ3NbMF07XG4gICAgICBpZiAoYSA9PT0gXCJvZmZcIikgby5kZWxheSA9IDA7XG4gICAgICBlbHNlIGlmIChhID09PSBcInJhbmRvbVwiKSBvLmRlbGF5ID0gLTE7XG4gICAgICBlbHNlIHtcbiAgICAgICAgY29uc3QgeCA9IE51bWJlcihhKTtcbiAgICAgICAgaWYgKCFhIHx8ICFOdW1iZXIuaXNGaW5pdGUoeCkgfHwgeCA8IC0xIHx8IHggPiAzMCkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IFwiQGRlbGF5XCIgdGFrZXMgc2Vjb25kcyAoMC0zMCksIHJhbmRvbSBvciBvZmZgKTtcbiAgICAgICAgby5kZWxheSA9IHggPCAwID8gLTEgOiB4O1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuICAgIGRlZmF1bHQ6XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogdW5rbm93biBkaXJlY3RpdmUgXCJAJHtuYW1lfVwiLiBBdmFpbGFibGU6ICR7RElSRUNUSVZFX0xJU1R9YCk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFzc2VtYmxlKGdhdGVzLCBpbnB1dHMpIHtcbiAgY29uc3QgZHJpdmVyID0ge307XG4gIGdhdGVzLmZvckVhY2goKGcpID0+IHsgZHJpdmVyW2cub3V0XSA9IGc7IH0pO1xuICBjb25zdCB1c2VkID0gbmV3IFNldCgpO1xuICBnYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKCh4KSA9PiB1c2VkLmFkZCh4KSkpO1xuICBpZiAoIWlucHV0cykge1xuICAgIGlucHV0cyA9IFtdO1xuICAgIGdhdGVzLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKHgpID0+IHtcbiAgICAgIGlmICghZHJpdmVyW3hdICYmICFpbnB1dHMuaW5jbHVkZXMoeCkpIGlucHV0cy5wdXNoKHgpO1xuICAgIH0pKTtcbiAgfVxuICBjb25zdCBrbm93biA9IG5ldyBTZXQoaW5wdXRzKTtcbiAgY29uc3Qgb3JkZXIgPSBbXTtcbiAgbGV0IHBlbmRpbmcgPSBnYXRlcy5zbGljZSgpO1xuICB3aGlsZSAocGVuZGluZy5sZW5ndGgpIHtcbiAgICBjb25zdCByZWFkeSA9IHBlbmRpbmcuZmlsdGVyKChnKSA9PiBnLmlucy5ldmVyeSgoeCkgPT4ga25vd24uaGFzKHgpKSk7XG4gICAgaWYgKCFyZWFkeS5sZW5ndGgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihcIkxvb3AgZGV0ZWN0ZWQgKGNvbWJpbmF0aW9uYWwgZmVlZGJhY2spIGludm9sdmluZzogXCIgKyBwZW5kaW5nLm1hcCgoZykgPT4gZy5vdXQpLmpvaW4oXCIsIFwiKSk7XG4gICAgfVxuICAgIHJlYWR5LmZvckVhY2goKGcpID0+IHtcbiAgICAgIGtub3duLmFkZChnLm91dCk7XG4gICAgICBvcmRlci5wdXNoKGcpO1xuICAgIH0pO1xuICAgIHBlbmRpbmcgPSBwZW5kaW5nLmZpbHRlcigoZykgPT4gIXJlYWR5LmluY2x1ZGVzKGcpKTtcbiAgfVxuICBjb25zdCBvdXRwdXRzID0gZ2F0ZXMubWFwKChnKSA9PiBnLm91dCkuZmlsdGVyKCh4KSA9PiAhdXNlZC5oYXMoeCkpO1xuICBjb25zdCBtaWRkbGVzID0gZ2F0ZXMubWFwKChnKSA9PiBnLm91dCkuZmlsdGVyKCh4KSA9PiB1c2VkLmhhcyh4KSk7XG4gIHJldHVybiB7IGdhdGVzLCBvcmRlciwgaW5wdXRzLCBvdXRwdXRzLCBtaWRkbGVzLCBkcml2ZXIsIHVzZWQgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlKHNyYywgbGltaXRzKSB7XG4gIHJlc2V0Q3VzdG9tTXV4ZXMoKTsgXG4gIFxuICBsaW1pdHMgPSBPYmplY3QuYXNzaWduKHsgXG4gICAgbWF4SW5wdXRzOiBERUZBVUxUX01BWF9JTlBVVFMsIFxuICAgIG1heEdhdGVzOiBERUZBVUxUX01BWF9HQVRFUyxcbiAgICBtYXhNdXhJbnB1dHM6IERFRkFVTFRfTUFYX01VWF9JTlBVVFMgXG4gIH0sIGxpbWl0cyk7XG4gIFxuICBjb25zdCBnYXRlcyA9IFtdO1xuICBjb25zdCBkcml2ZXIgPSB7fTtcbiAgY29uc3Qgb3B0cyA9IHsgaGlkZTogbmV3IFNldCgpLCBzaG93OiBuZXcgU2V0KCksIHNpbXBsaWZ5OiBudWxsLCBidWJibGVzOiBudWxsLCBkZWxheTogbnVsbCwgY29tcGFjdDogbnVsbCwgdGltaW5nOiBudWxsLCBoZWxwOiBmYWxzZSB9O1xuICBcbiAgc3JjLnNwbGl0KFwiXFxuXCIpLmZvckVhY2goKHJhdywgaSkgPT4ge1xuICAgIGNvbnN0IGxpbmUgPSByYXcucmVwbGFjZSgvKCN8XFwvXFwvKS4qJC8sIFwiXCIpLnRyaW0oKTtcbiAgICBpZiAoIWxpbmUpIHJldHVybjtcbiAgICBjb25zdCBuID0gaSArIDE7XG4gICAgaWYgKGxpbmVbMF0gPT09IFwiQFwiKSB7XG4gICAgICBhcHBseURpcmVjdGl2ZShsaW5lLCBuLCBvcHRzKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBtdXhEZWYgPSBsaW5lLm1hdGNoKC9eKFtBLVphLXpfXVtBLVphLXowLTlfXSopXFxzKj1cXHMqTVVYXFxzKlxcKChbXildKylcXCkkL2kpO1xuICAgIGlmIChtdXhEZWYpIHtcbiAgICAgIGNvbnN0IG5hbWUgPSBtdXhEZWZbMV07XG4gICAgICBjb25zdCBvcHMgPSBtdXhEZWZbMl0uc3BsaXQoXCIsXCIpLm1hcChzID0+IHMudHJpbSgpLnRvVXBwZXJDYXNlKCkpO1xuICAgICAgdHJ5IHtcbiAgICAgICAgZGVmaW5lQ3VzdG9tTXV4KG5hbWUsIG9wcyk7XG4gICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiAke2UubWVzc2FnZX1gKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjsgXG4gICAgfVxuICAgIFxuICAgIGNvbnN0IG0gPSBsaW5lLm1hdGNoKC9eXFwoKFteKV0qKVxcKVxccyooW0EtWmEteiZ8XiF+XSspXFxzKlxcKChbXildKilcXCkkLyk7XG4gICAgaWYgKCFtKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogZXhwZWN0ZWQgXCIoaW5wdXRzKSBHQVRFIChvdXRwdXQpXCJgKTtcbiAgICBcbiAgICBjb25zdCBpbnMgPSBtWzFdLnNwbGl0KC9bLFxcc10rLykubWFwKCh4KSA9PiB4LnRyaW0oKSkuZmlsdGVyKEJvb2xlYW4pO1xuICAgIGNvbnN0IG91dHMgPSBtWzNdLnNwbGl0KC9bLFxcc10rLykubWFwKCh4KSA9PiB4LnRyaW0oKSkuZmlsdGVyKEJvb2xlYW4pO1xuICAgIFxuICAgIGxldCByYXdUeXBlID0gbVsyXS50cmltKCk7XG4gICAgbGV0IHVwcGVyVHlwZSA9IHJhd1R5cGUudG9VcHBlckNhc2UoKTtcbiAgICBcbiAgICBjb25zdCBBTElBU0VTID0geyBcbiAgICAgIFwiJlwiOiBcIkFORFwiLCBcIiYmXCI6IFwiQU5EXCIsIFxuICAgICAgXCJ8XCI6IFwiT1JcIiwgXCJ8fFwiOiBcIk9SXCIsIFxuICAgICAgXCJeXCI6IFwiWE9SXCIsIFxuICAgICAgXCIhXCI6IFwiTk9UXCIsIFwiflwiOiBcIk5PVFwiLCBcbiAgICAgIFwiTVVMVElQTEVYRVJcIjogXCJNVVhcIiwgXCJNVVhcIjogXCJNVVhcIiBcbiAgICB9O1xuICAgIFxuICAgIGxldCB0eXBlID0gQUxJQVNFU1t1cHBlclR5cGVdIHx8IHVwcGVyVHlwZTtcbiAgICBsZXQgc3BlYyA9IEdBVEVTW3R5cGVdO1xuICAgIFxuICAgIGlmICghc3BlYyAmJiBHQVRFU1tyYXdUeXBlXSkge1xuICAgICAgdHlwZSA9IHJhd1R5cGU7XG4gICAgICBzcGVjID0gR0FURVNbcmF3VHlwZV07XG4gICAgfVxuXG4gICAgaWYgKCFzcGVjKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogdW5rbm93biBnYXRlIFwiJHttWzJdfVwiLiBBdmFpbGFibGU6ICR7T2JqZWN0LmtleXMoR0FURVMpLmpvaW4oXCIsIFwiKX1gKTtcbiAgICBpZiAob3V0cy5sZW5ndGggIT09IDEpIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBhIGdhdGUgbmVlZHMgZXhhY3RseSBvbmUgb3V0cHV0IHNpZ25hbGApO1xuICAgIGlmIChpbnMubGVuZ3RoIDwgc3BlYy5taW4pIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiAke3R5cGV9IG5lZWRzIGF0IGxlYXN0ICR7c3BlYy5taW59IGlucHV0KHMpYCk7XG4gICAgaWYgKHNwZWMubWF4ICYmIGlucy5sZW5ndGggPiBzcGVjLm1heCkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06ICR7dHlwZX0gdGFrZXMgYXQgbW9zdCAke3NwZWMubWF4fSBpbnB1dHNgKTtcbiAgICBcbiAgICBpZiAodHlwZSA9PT0gXCJNVVhcIiB8fCBHQVRFU1t0eXBlXS5zaGFwZSA9PT0gXCJNVVhcIikge1xuICAgICAgaWYgKGlucy5sZW5ndGggPiBsaW1pdHMubWF4TXV4SW5wdXRzICYmICFHQVRFU1t0eXBlXS5pc0N1c3RvbSkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogTVVYIHRha2VzIGF0IG1vc3QgJHtsaW1pdHMubWF4TXV4SW5wdXRzfSBpbnB1dHMuIChSYWlzZSBcIk1heCBNVVggaW5wdXRzXCIgaW4gc2V0dGluZ3MpYCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChpbnMubGVuZ3RoID4gTUFYX0dBVEVfRkFOSU4pIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBhdCBtb3N0ICR7TUFYX0dBVEVfRkFOSU59IGlucHV0cyBwZXIgZ2F0ZWApO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgeCBvZiBbLi4uaW5zLCAuLi5vdXRzXSkge1xuICAgICAgaWYgKCFJRF9SRS50ZXN0KHgpKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogaW52YWxpZCBzaWduYWwgbmFtZSBcIiR7eH1cImApO1xuICAgIH1cbiAgICBcbiAgICBjb25zdCBvdXQgPSBvdXRzWzBdO1xuICAgIGlmIChpbnMuaW5jbHVkZXMob3V0KSkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IFwiJHtvdXR9XCIgZmVlZHMgYmFjayBpbnRvIGl0cyBvd24gZ2F0ZWApO1xuICAgIGlmIChkcml2ZXJbb3V0XSkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IHNpZ25hbCBcIiR7b3V0fVwiIGlzIGFscmVhZHkgZHJpdmVuIGJ5IGFub3RoZXIgZ2F0ZWApO1xuICAgIGlmIChnYXRlcy5sZW5ndGggPj0gbGltaXRzLm1heEdhdGVzKSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogbW9yZSB0aGFuICR7bGltaXRzLm1heEdhdGVzfSBnYXRlcyAocmFpc2UgXCJNYXggZ2F0ZXNcIiBpbiB0aGUgcGx1Z2luIHNldHRpbmdzLCB1cCB0byAke0hBUkRfTUFYX0dBVEVTfSlgKTtcbiAgICB9XG4gICAgXG4gICAgY29uc3QgZ2F0ZSA9IHsgdHlwZSwgaW5zLCBvdXQsIGxpbmU6IG4gfTtcbiAgICBkcml2ZXJbb3V0XSA9IGdhdGU7XG4gICAgZ2F0ZXMucHVzaChnYXRlKTtcbiAgfSk7XG4gIFxuICBpZiAoIWdhdGVzLmxlbmd0aCkge1xuICAgIGlmIChvcHRzLmhlbHApIHJldHVybiB7IGdhdGVzOiBbXSwgb3JkZXI6IFtdLCBpbnB1dHM6IFtdLCBvdXRwdXRzOiBbXSwgbWlkZGxlczogW10sIGRyaXZlcjoge30sIHVzZWQ6IG5ldyBTZXQoKSwgb3B0cywgZW1wdHk6IHRydWUgfTtcbiAgICB0aHJvdyBuZXcgRXJyb3IoXCJFbXB0eSBjaXJjdWl0LiBFeGFtcGxlOiAoYSxiKSBBTkQgKHkpICAgKG9yIGFkZCBAaGVscCBmb3IgYSByZWZlcmVuY2UpXCIpO1xuICB9XG4gIFxuICBjb25zdCBjID0gYXNzZW1ibGUoZ2F0ZXMpO1xuICBpZiAoYy5pbnB1dHMubGVuZ3RoID4gbGltaXRzLm1heElucHV0cykge1xuICAgIHRocm93IG5ldyBFcnJvcihgVG9vIG1hbnkgaW5wdXRzICgke2MuaW5wdXRzLmxlbmd0aH0sIG1heCAke2xpbWl0cy5tYXhJbnB1dHN9KS4gUmFpc2UgXCJNYXggaW5wdXRzXCIgaW4gdGhlIHBsdWdpbiBzZXR0aW5ncyAodXAgdG8gJHtIQVJEX01BWF9JTlBVVFN9KS5gKTtcbiAgfVxuICBjLm9wdHMgPSBvcHRzO1xuICByZXR1cm4gYztcbn0iLCAiaW1wb3J0IHsgUGx1Z2luU2V0dGluZ1RhYiwgU2V0dGluZyB9IGZyb20gXCJvYnNpZGlhblwiO1xuaW1wb3J0IHsgXG4gIEhBUkRfTUFYX0lOUFVUUywgSEFSRF9NQVhfR0FURVMsIEFOQUxZU0lTX01BWF9JTlBVVFMsIFxuICBSRURVQ0VfTUVUSE9EUywgVElNSU5HX1ZJRVdTLCBIQVJEX01BWF9NVVhfSU5QVVRTIFxufSBmcm9tIFwiLi4vY29yZS9jb25zdGFudHMuanNcIjtcbmltcG9ydCB7IHBhcnNlU3BhY2luZyB9IGZyb20gXCIuL3NldHRpbmdzLmpzXCI7XG5pbXBvcnQgeyBNRVRIT0RfTEFCRUwgfSBmcm9tIFwiLi4vY29yZS9zeW50aGVzaXplLmpzXCI7XG5pbXBvcnQgeyBJTVBPUlRfRVhURU5TSU9OX0lEIH0gZnJvbSBcIi4vcHJvdmlkZXJzLmpzXCI7XG5cbmV4cG9ydCBjbGFzcyBMb2dpY0dyYXBoU2V0dGluZ1RhYiBleHRlbmRzIFBsdWdpblNldHRpbmdUYWIge1xuICBjb25zdHJ1Y3RvcihhcHAsIHBsdWdpbikge1xuICAgIHN1cGVyKGFwcCwgcGx1Z2luKTtcbiAgICB0aGlzLnBsdWdpbiA9IHBsdWdpbjtcbiAgfVxuICBcbiAgZGlzcGxheSgpIHtcbiAgICBjb25zdCB7IGNvbnRhaW5lckVsIH0gPSB0aGlzO1xuICAgIGNvbnN0IFAgPSB0aGlzLnBsdWdpbiwgUyA9IFAuc2V0dGluZ3M7XG4gICAgY29udGFpbmVyRWwuZW1wdHkoKTtcbiAgICBcbiAgICBjb25zdCBzYXZlID0gYXN5bmMgKCkgPT4ge1xuICAgICAgYXdhaXQgUC5zYXZlU2V0dGluZ3MoKTtcbiAgICAgIFAucmVmcmVzaEFsbCgpO1xuICAgIH07XG4gICAgXG4gICAgY29uc3QgaGVhZGluZyA9IChuYW1lKSA9PiBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShuYW1lKS5zZXRIZWFkaW5nKCk7XG4gICAgY29uc3QgbnVtID0gKHNldHRpbmcsIGtleSwgbG8sIGhpLCBpc0ludCkgPT4gc2V0dGluZy5hZGRUZXh0KCh0KSA9PiB0LnNldFZhbHVlKFN0cmluZyhTW2tleV0pKS5vbkNoYW5nZShhc3luYyAodikgPT4ge1xuICAgICAgY29uc3QgeCA9IE51bWJlcih2KTtcbiAgICAgIGlmICh2LnRyaW0oKSA9PT0gXCJcIiB8fCAhTnVtYmVyLmlzRmluaXRlKHgpIHx8IHggPCBsbyB8fCB4ID4gaGkpIHJldHVybjtcbiAgICAgIFNba2V5XSA9IGlzSW50ID8gTWF0aC5yb3VuZCh4KSA6IHg7XG4gICAgICBhd2FpdCBzYXZlKCk7XG4gICAgfSkpO1xuICAgIFxuICAgIGNvbnRhaW5lckVsLmNyZWF0ZUVsKFwicFwiLCB7IHRleHQ6IGBMb2dpYyBHcmFwaCB2JHtQLm1hbmlmZXN0LnZlcnNpb259LiBDaGFuZ2VzIGFwcGx5IGltbWVkaWF0ZWx5IHRvIG9wZW4gbm90ZXMuIEFkZCBAaGVscCB0byBhIGxvZ2ljIGJsb2NrIGZvciBhIGZ1bGwgcmVmZXJlbmNlLmAgfSk7XG4gICAgXG4gICAgaGVhZGluZyhcIkxpbWl0c1wiKTtcbiAgICBudW0oXG4gICAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShcIk1heCBpbnB1dHMgYXQgYSB0aW1lXCIpLnNldERlc2MoYENpcmN1aXRzIHdpdGggbW9yZSBpbnB1dHMgc2hvdyBhbiBlcnJvci4gMSB0byAke0hBUkRfTUFYX0lOUFVUU30uIFRydXRoIHRhYmxlcywgS2FybmF1Z2ggbWFwcyBhbmQgc2ltcGxpZmljYXRpb24gYXJlIG9ubHkgYXZhaWxhYmxlIHVwIHRvICR7QU5BTFlTSVNfTUFYX0lOUFVUU30gaW5wdXRzICgyXm4gcm93cykuYCksXG4gICAgICBcIm1heElucHV0c1wiLCAxLCBIQVJEX01BWF9JTlBVVFMsIHRydWVcbiAgICApO1xuICAgIFxuICAgIG51bShuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShcIk1heCBnYXRlcyBhdCBhIHRpbWVcIikuc2V0RGVzYyhgMSB0byAke0hBUkRfTUFYX0dBVEVTfS5gKSwgXCJtYXhHYXRlc1wiLCAxLCBIQVJEX01BWF9HQVRFUywgdHJ1ZSk7XG5cbiAgICBudW0oXG4gICAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbClcbiAgICAgICAgLnNldE5hbWUoXCJNYXggTVVYIGlucHV0c1wiKVxuICAgICAgICAuc2V0RGVzYyhgVGhlIG1heGltdW0gbnVtYmVyIG9mIGlucHV0cyBhIHNpbmdsZSBNVVggZ2F0ZSBjYW4gdGFrZS4gMiB0byAke0hBUkRfTUFYX01VWF9JTlBVVFN9LmApLCBcbiAgICAgIFwibWF4TXV4SW5wdXRzXCIsIDIsIEhBUkRfTUFYX01VWF9JTlBVVFMsIHRydWVcbiAgICApO1xuXG4gICAgaGVhZGluZyhcIkRpc3BsYXlcIik7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoXCJTaG93IHRydXRoIHRhYmxlIGF1dG9tYXRpY2FsbHlcIikuc2V0RGVzYygnUGVyIGJsb2NrIHlvdSBjYW4gb3ZlcnJpZGUgd2l0aCBcIkBoaWRlIHRhYmxlXCIgb3IgXCJAc2hvdyB0YWJsZVwiLicpLmFkZFRvZ2dsZSgodCkgPT4gdC5zZXRWYWx1ZShTLnNob3dUYWJsZSkub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5zaG93VGFibGUgPSB2OyBhd2FpdCBzYXZlKCk7IH0pKTtcbiAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShcIlNob3cgYm9vbGVhbiBleHByZXNzaW9uc1wiKS5hZGRUb2dnbGUoKHQpID0+IHQuc2V0VmFsdWUoUy5zaG93RXhwcikub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5zaG93RXhwciA9IHY7IGF3YWl0IHNhdmUoKTsgfSkpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiU2hvdyBLYXJuYXVnaCBtYXBzXCIpLnNldERlc2MoXCIyIHRvIDYgaW5wdXRzLiBHcm91cHMgY29tZSBmcm9tIHRoZSBRdWluZVx1MjAxM01jQ2x1c2tleSByZXN1bHQgKGFuIGV4YWN0IG1pbmltdW0gd2hlbiB0aGUgc2VhcmNoIGlzIHNtYWxsIGVub3VnaCkuXCIpLmFkZFRvZ2dsZSgodCkgPT4gdC5zZXRWYWx1ZShTLnNob3dLbWFwKS5vbkNoYW5nZShhc3luYyAodikgPT4geyBTLnNob3dLbWFwID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoYENvbGxhcHNlIFwiZG9uJ3QgY2FyZVwiIHJvd3MgaW4gdGhlIHRydXRoIHRhYmxlYCkuc2V0RGVzYyhcIlJvd3Mgd2hvc2Ugb3V0cHV0cyBkbyBub3QgZGVwZW5kIG9uIHNvbWUgaW5wdXRzIGFyZSBtZXJnZWQgYW5kIHNob3duIHdpdGggWCAodGhlIG1pZGRsZSBzaWduYWxzIGFyZSBoaWRkZW4gaW4gdGhpcyBtb2RlKS5cIikuYWRkVG9nZ2xlKCh0KSA9PiB0LnNldFZhbHVlKFMuY29sbGFwc2VEb250Q2FyZSkub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5jb2xsYXBzZURvbnRDYXJlID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoXCJCdWJibGUgcHVzaGluZyB2aWV3XCIpLnNldERlc2MoXCJEcmF3cyBlYWNoIGdhdGUgd2l0aCB0aGUgRGUgTW9yZ2FuIHN5bWJvbCB0aGF0IG1ha2VzIGl0cyBidWJibGVzIG1hdGNoIHRoZSBuZXh0IGdhdGUgKGUuZy4gTkFORC1OQU5EIHNob3dzIGFzIEFORC1PUiB3aXRoIG1hdGNoaW5nIGJ1YmJsZXMpLiBObyBnYXRlIGlzIGFkZGVkIG9yIHJlbW92ZWQ7IGNsaWNrIGEgZ2F0ZSB0byBmbGlwIGl0IGJ5IGhhbmQuXCIpLmFkZFRvZ2dsZSgodCkgPT4gdC5zZXRWYWx1ZShTLmJ1YmJsZVB1c2hpbmcpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuYnViYmxlUHVzaGluZyA9IHY7IGF3YWl0IHNhdmUoKTsgfSkpO1xuICAgIFxuICAgIGhlYWRpbmcoXCJUaW1pbmdcIik7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoXCJTaW11bGF0ZSBnYXRlIGRlbGF5c1wiKS5zZXREZXNjKFwiU2lnbmFscyBwcm9wYWdhdGUgdGhyb3VnaCB0aGUgZ2F0ZXMgb25lIHN0ZXAgYXQgYSB0aW1lLlwiKS5hZGRUb2dnbGUoKHQpID0+IHQuc2V0VmFsdWUoUy5kZWxheUVuYWJsZWQpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuZGVsYXlFbmFibGVkID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbnVtKG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiRGVsYXkgcGVyIGdhdGUgKHNlY29uZHMpXCIpLnNldERlc2MoXCIwIHRvIDMwLiBVc2UgLTEgZm9yIGEgcmFuZG9tIGRlbGF5IGJldHdlZW4gMCBhbmQgNSBzZWNvbmRzIGZvciBldmVyeSBnYXRlIGNoYW5nZS5cIiksIFwiZGVsYXlTZWNvbmRzXCIsIC0xLCAzMCwgZmFsc2UpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiVGltaW5nIHZpZXdcIikuc2V0RGVzYyhcIkdyYXBoID0gd2F2ZWZvcm1zLiBBbmltYXRpb24gPSBiaXRzIHRyYXZlbGxpbmcgYWxvbmcgdGhlIHdpcmVzLCBnYXRlcyBsaWdodCB1cCBncmVlbiAob3V0cHV0IDEpIG9yIHJlZC9vcmFuZ2UgKG91dHB1dCAwKS4gUGVyIGJsb2NrOiBAdGltaW5nLWdyYXBoLCBAdGltaW5nLWFuaW1hdGlvbiwgQHRpbWluZy1ib3RoLlwiKS5hZGREcm9wZG93bigoZCkgPT4ge1xuICAgICAgZC5hZGRPcHRpb24oXCJncmFwaFwiLCBcIkdyYXBoXCIpO1xuICAgICAgZC5hZGRPcHRpb24oXCJhbmltYXRpb25cIiwgXCJBbmltYXRpb25cIik7XG4gICAgICBkLmFkZE9wdGlvbihcImJvdGhcIiwgXCJCb3RoXCIpO1xuICAgICAgZC5zZXRWYWx1ZShTLnRpbWluZ1ZpZXcpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMudGltaW5nVmlldyA9IHY7IGF3YWl0IHNhdmUoKTsgfSk7XG4gICAgfSk7XG4gICAgXG4gICAgaGVhZGluZyhcIkdyYXBoaWMgdmFsdWVzXCIpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiSG9yaXpvbnRhbCBzcGFjaW5nXCIpLnNldERlc2MoXCJEaXN0YW5jZSBiZXR3ZWVuIGdhdGUgY29sdW1ucy4gQSB3aG9sZSBudW1iZXIgb2YgcGl4ZWxzIChlLmcuIDkwKSwgb3IgYSBwZXJjZW50YWdlIChlLmcuIDEwMCUpIHRvIHNwcmVhZCB0aGUgY2lyY3VpdCBhY3Jvc3MgdGhhdCBzaGFyZSBvZiB0aGUgcGFnZSB3aWR0aC5cIikuYWRkVGV4dCgodCkgPT4gdC5zZXRWYWx1ZShTdHJpbmcoUy5oU3BhY2luZykpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7XG4gICAgICBpZiAocGFyc2VTcGFjaW5nKHYpKSB7IFMuaFNwYWNpbmcgPSB2LnRyaW0oKTsgYXdhaXQgc2F2ZSgpOyB9XG4gICAgfSkpO1xuICAgIG51bShuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShcIlZlcnRpY2FsIHNwYWNpbmcgKHB4KVwiKS5zZXREZXNjKFwiRGlzdGFuY2UgYmV0d2VlbiBnYXRlcyBpbiB0aGUgc2FtZSBjb2x1bW4uIDAgdG8gMjAwLlwiKSwgXCJ2U3BhY2luZ1wiLCAwLCAyMDAsIHRydWUpO1xuICAgIFxuICAgIGhlYWRpbmcoXCJFeHBlcmltZW50YWw6IGNpcmN1aXQgcmVkdWN0aW9uXCIpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiQWx3YXlzIGRyYXcgYSByZWR1Y2VkIGNpcmN1aXRcIikuc2V0RGVzYygnT2ZmIGJ5IGRlZmF1bHQuIEV2ZXJ5IHJlZHVjZWQgY2lyY3VpdCBpcyBjaGVja2VkIGFnYWluc3QgdGhlIG9yaWdpbmFsIGJlZm9yZSBpdCBpcyBzaG93bi4gUGVyIGJsb2NrOiBcIkBzaW1wbGlmeSBzdHJ1Y3R1cmFsXCIgKG9yIEByZWR1Y2UpLicpLmFkZFRvZ2dsZSgodCkgPT4gdC5zZXRWYWx1ZShTLmV4cFNpbXBsaWZ5KS5vbkNoYW5nZShhc3luYyAodikgPT4geyBTLmV4cFNpbXBsaWZ5ID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoXCJSZWR1Y3Rpb24gbWV0aG9kXCIpLnNldERlc2MoXCJTdHJ1Y3R1cmFsIHJld3JpdGVzIHlvdXIgYWN0dWFsIGNpcmN1aXQgYW5kIG5ldmVyIGFkZHMgZ2F0ZXMuIFRoZSB0d28tbGV2ZWwgbWV0aG9kcyByZWJ1aWxkIHRoZSBmdW5jdGlvbiBmcm9tIHRoZSBRdWluZVx1MjAxM01jQ2x1c2tleSBjb3ZlciBhbmQgY2FuIGJlIGxhcmdlciB0aGFuIHRoZSBvcmlnaW5hbC4gQmVzdCBwaWNrcyB0aGUgc21hbGxlc3QuXCIpLmFkZERyb3Bkb3duKChkKSA9PiB7XG4gICAgICBPYmplY3Qua2V5cyhNRVRIT0RfTEFCRUwpLmZvckVhY2goKGspID0+IGQuYWRkT3B0aW9uKGssIE1FVEhPRF9MQUJFTFtrXSkpO1xuICAgICAgZC5zZXRWYWx1ZShTLnNpbXBsaWZ5TWV0aG9kKS5vbkNoYW5nZShhc3luYyAodikgPT4geyBTLnNpbXBsaWZ5TWV0aG9kID0gdjsgYXdhaXQgc2F2ZSgpOyB9KTtcbiAgICB9KTtcbiAgICBcbiAgICB0aGlzLmRpc3BsYXlJbXBvcnQoY29udGFpbmVyRWwsIHNhdmUpO1xuICB9XG4gIFxuICBkaXNwbGF5SW1wb3J0KGNvbnRhaW5lckVsLCBzYXZlKSB7XG4gICAgY29uc3QgUCA9IHRoaXMucGx1Z2luLCBTID0gUC5zZXR0aW5ncztcbiAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZShcIkltcG9ydCBmcm9tIGltYWdlXCIpLnNldEhlYWRpbmcoKTtcbiAgICBjb25zdCBpbnN0YWxsZWQgPSAhISh0aGlzLmFwcC5wbHVnaW5zICYmIHRoaXMuYXBwLnBsdWdpbnMucGx1Z2lucyAmJiB0aGlzLmFwcC5wbHVnaW5zLnBsdWdpbnNbSU1QT1JUX0VYVEVOU0lPTl9JRF0pO1xuICAgIGNvbnRhaW5lckVsLmNyZWF0ZUVsKFwicFwiLCB7XG4gICAgICBjbHM6IFwibGctbm90ZVwiLFxuICAgICAgdGV4dDogaW5zdGFsbGVkID8gJ1RoZSBcIkxvZ2ljIEdyYXBoIC0gSW1hZ2UgSW1wb3J0XCIgZXh0ZW5zaW9uIGlzIGluc3RhbGxlZC4gVXNlIHRoZSBjb21tYW5kIFwiSW1wb3J0IGNpcmN1aXQgZnJvbSBpbWFnZVwiIChDdHJsL0NtZCArIFApIFx1MjAxNCBldmVyeXRoaW5nIHN0YXlzIG9uIHlvdXIgZGV2aWNlLicgOiAnSW1hZ2UgaW1wb3J0IGlzIHByb3ZpZGVkIGJ5IHRoZSBzZXBhcmF0ZSBcIkxvZ2ljIEdyYXBoIC0gSW1hZ2UgSW1wb3J0XCIgZXh0ZW5zaW9uLiBDb3B5IGl0cyBmb2xkZXIgaW50byAub2JzaWRpYW4vcGx1Z2lucy8gYW5kIGVuYWJsZSBpdCwgdGhlbiB1c2UgdGhlIGNvbW1hbmQgXCJJbXBvcnQgY2lyY3VpdCBmcm9tIGltYWdlXCIuJ1xuICAgIH0pO1xuICB9XG59IiwgImltcG9ydCB7IFxuICBjbGFtcCwgREVGQVVMVF9NQVhfSU5QVVRTLCBERUZBVUxUX01BWF9HQVRFUywgXG4gIEhBUkRfTUFYX0lOUFVUUywgSEFSRF9NQVhfR0FURVMsIFJFRFVDRV9NRVRIT0RTLCBUSU1JTkdfVklFV1MsXG4gIEhBUkRfTUFYX01VWF9JTlBVVFMsIERFRkFVTFRfTUFYX01VWF9JTlBVVFMgXG59IGZyb20gXCIuLi9jb3JlL2NvbnN0YW50cy5qc1wiO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVFMgPSB7XG4gIG1heElucHV0czogREVGQVVMVF9NQVhfSU5QVVRTLFxuICBtYXhHYXRlczogREVGQVVMVF9NQVhfR0FURVMsXG4gIG1heE11eElucHV0czogREVGQVVMVF9NQVhfTVVYX0lOUFVUUyxcbiAgc2hvd1RhYmxlOiB0cnVlLFxuICBzaG93RXhwcjogdHJ1ZSxcbiAgc2hvd0ttYXA6IGZhbHNlLFxuICBjb2xsYXBzZURvbnRDYXJlOiBmYWxzZSxcbiAgZGVsYXlFbmFibGVkOiBmYWxzZSxcbiAgZGVsYXlTZWNvbmRzOiAxLFxuICB0aW1pbmdWaWV3OiBcImdyYXBoXCIsXG4gIGJ1YmJsZVB1c2hpbmc6IGZhbHNlLFxuICBleHBTaW1wbGlmeTogZmFsc2UsXG4gIHNpbXBsaWZ5TWV0aG9kOiBcInN0cnVjdHVyYWxcIixcbiAgaFNwYWNpbmc6IFwiOTBcIixcbiAgdlNwYWNpbmc6IDE2LFxuICBpbXBvcnRQcm92aWRlcjogXCJsb2NhbFwiLFxuICBrZXlzOiB7IGNsYXVkZTogXCJcIiwgZ2VtaW5pOiBcIlwiLCBncm9rOiBcIlwiLCBkZWVwc2VlazogXCJcIiwgb3BlbnJvdXRlcjogXCJcIiB9LFxuICBtb2RlbHM6IHsgY2xhdWRlOiBcImNsYXVkZS1zb25uZXQtNC01XCIsIGdlbWluaTogXCJcIiwgZ3JvazogXCJcIiwgZGVlcHNlZWs6IFwiXCIsIG9wZW5yb3V0ZXI6IFwiXCIgfVxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIHNhbml0aXplU2V0dGluZ3MocmF3KSB7XG4gIGNvbnN0IHMgPSBPYmplY3QuYXNzaWduKHt9LCBERUZBVUxUUywgcmF3IHx8IHt9KTtcbiAgcy5tYXhJbnB1dHMgPSBjbGFtcChNYXRoLnJvdW5kKE51bWJlcihzLm1heElucHV0cykpIHx8IERFRkFVTFRTLm1heElucHV0cywgMSwgSEFSRF9NQVhfSU5QVVRTKTtcbiAgcy5tYXhHYXRlcyA9IGNsYW1wKE1hdGgucm91bmQoTnVtYmVyKHMubWF4R2F0ZXMpKSB8fCBERUZBVUxUUy5tYXhHYXRlcywgMSwgSEFSRF9NQVhfR0FURVMpO1xuICBzLm1heE11eElucHV0cyA9IGNsYW1wKE1hdGgucm91bmQoTnVtYmVyKHMubWF4TXV4SW5wdXRzKSkgfHwgREVGQVVMVFMubWF4TXV4SW5wdXRzLCAyLCBIQVJEX01BWF9NVVhfSU5QVVRTKTtcbiAgXG4gIGNvbnN0IGQgPSBOdW1iZXIocy5kZWxheVNlY29uZHMpO1xuICBzLmRlbGF5U2Vjb25kcyA9IE51bWJlci5pc0Zpbml0ZShkKSA/IGQgPCAwID8gLTEgOiBjbGFtcChkLCAwLCAzMCkgOiBERUZBVUxUUy5kZWxheVNlY29uZHM7XG4gIGNvbnN0IHYgPSBOdW1iZXIocy52U3BhY2luZyk7XG4gIHMudlNwYWNpbmcgPSBOdW1iZXIuaXNGaW5pdGUodikgPyBjbGFtcChNYXRoLnJvdW5kKHYpLCAwLCAyMDApIDogREVGQVVMVFMudlNwYWNpbmc7XG4gIFxuICBpZiAoIXBhcnNlU3BhY2luZyhzLmhTcGFjaW5nKSkgcy5oU3BhY2luZyA9IERFRkFVTFRTLmhTcGFjaW5nO1xuICBpZiAoIVJFRFVDRV9NRVRIT0RTLmluY2x1ZGVzKHMuc2ltcGxpZnlNZXRob2QpKSBzLnNpbXBsaWZ5TWV0aG9kID0gXCJzdHJ1Y3R1cmFsXCI7XG4gIGlmICghVElNSU5HX1ZJRVdTLmluY2x1ZGVzKHMudGltaW5nVmlldykpIHMudGltaW5nVmlldyA9IFwiZ3JhcGhcIjtcbiAgXG4gIHMua2V5cyA9IE9iamVjdC5hc3NpZ24oe30sIERFRkFVTFRTLmtleXMsIHJhdyAmJiByYXcua2V5cyB8fCB7fSk7XG4gIHMubW9kZWxzID0gT2JqZWN0LmFzc2lnbih7fSwgREVGQVVMVFMubW9kZWxzLCByYXcgJiYgcmF3Lm1vZGVscyB8fCB7fSk7XG4gIGlmIChyYXcgJiYgcmF3LmFwaUtleSAmJiAhcy5rZXlzLmNsYXVkZSkgcy5rZXlzLmNsYXVkZSA9IHJhdy5hcGlLZXk7XG4gIGlmIChyYXcgJiYgcmF3Lm1vZGVsICYmICEocmF3Lm1vZGVscyAmJiByYXcubW9kZWxzLmNsYXVkZSkpIHMubW9kZWxzLmNsYXVkZSA9IHJhdy5tb2RlbDtcbiAgXG4gIGRlbGV0ZSBzLmFwaUtleTtcbiAgZGVsZXRlIHMubW9kZWw7XG4gIGlmICghW1wibG9jYWxcIiwgXCJjbGF1ZGVcIiwgXCJnZW1pbmlcIiwgXCJncm9rXCIsIFwiZGVlcHNlZWtcIiwgXCJvcGVucm91dGVyXCJdLmluY2x1ZGVzKHMuaW1wb3J0UHJvdmlkZXIpKSBzLmltcG9ydFByb3ZpZGVyID0gXCJsb2NhbFwiO1xuICBcbiAgcmV0dXJuIHM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZVNwYWNpbmcoc3RyKSB7XG4gIGNvbnN0IG0gPSBTdHJpbmcoc3RyKS50cmltKCkubWF0Y2goL14oXFxkKyg/OlxcLlxcZCspPylcXHMqKCV8cHgpPyQvaSk7XG4gIGlmICghbSkgcmV0dXJuIG51bGw7XG4gIGNvbnN0IHYgPSBwYXJzZUZsb2F0KG1bMV0pO1xuICByZXR1cm4gbVsyXSA9PT0gXCIlXCIgPyB7IHBjdDogY2xhbXAodiwgMTAsIDQwMCkgfSA6IHsgcHg6IGNsYW1wKE1hdGgucm91bmQodiksIDQwLCAxZTMpIH07XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL2xhdGV4LmpzXG5leHBvcnQgY29uc3Qgbm0gPSAobikgPT4gL15bQS1aYS16XSQvLnRlc3QobikgPyBuIDogYFxcXFxtYXRocm17JHtuLnJlcGxhY2UoL18vZywgXCJcXFxcX1wiKX19YDtcbmV4cG9ydCBmdW5jdGlvbiByYXdMYXRleChjLCBzaWcpIHtcbiAgY29uc3QgbWVtbyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWFwKCk7XG4gIGNvbnN0IGdvID0gKHgpID0+IHtcbiAgICBpZiAobWVtby5oYXMoeCkpIHJldHVybiBtZW1vLmdldCh4KTtcbiAgICBjb25zdCBnID0gYy5kcml2ZXJbeF07XG4gICAgbGV0IHI7XG4gICAgaWYgKCFnKSByID0geyBzOiBubSh4KSwgcDogNSB9O1xuICAgIGVsc2Uge1xuICAgICAgY29uc3Qga2lkcyA9IGcuaW5zLm1hcChnbyk7XG4gICAgICBjb25zdCBqb2luID0gKG9wLCBwKSA9PiBraWRzLm1hcCgoaykgPT4gay5wIDwgcCA/IGBcXFxcbGVmdCgke2suc31cXFxccmlnaHQpYCA6IGsucykuam9pbihvcCk7XG4gICAgICBjb25zdCBBTkQgPSAoKSA9PiBqb2luKFwiIFxcXFxjZG90IFwiLCAzKSwgT1IgPSAoKSA9PiBqb2luKFwiICsgXCIsIDEpLCBYT1IgPSAoKSA9PiBqb2luKFwiIFxcXFxvcGx1cyBcIiwgMik7XG4gICAgICBzd2l0Y2ggKGcudHlwZSkge1xuICAgICAgICBjYXNlIFwiQU5EXCI6XG4gICAgICAgICAgciA9IHsgczogQU5EKCksIHA6IDMgfTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSBcIk9SXCI6XG4gICAgICAgICAgciA9IHsgczogT1IoKSwgcDogMSB9O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFwiWE9SXCI6XG4gICAgICAgICAgciA9IHsgczogWE9SKCksIHA6IDIgfTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSBcIk5BTkRcIjpcbiAgICAgICAgICByID0geyBzOiBgXFxcXG92ZXJsaW5leyR7QU5EKCl9fWAsIHA6IDUgfTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSBcIk5PUlwiOlxuICAgICAgICAgIHIgPSB7IHM6IGBcXFxcb3ZlcmxpbmV7JHtPUigpfX1gLCBwOiA1IH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgXCJYTk9SXCI6XG4gICAgICAgICAgciA9IHsgczogYFxcXFxvdmVybGluZXske1hPUigpfX1gLCBwOiA1IH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgXCJOT1RcIjpcbiAgICAgICAgICByID0geyBzOiBgXFxcXG92ZXJsaW5leyR7a2lkc1swXS5zfX1gLCBwOiA1IH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgciA9IGtpZHNbMF07XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChyLnMubGVuZ3RoID4gMmUzKSB0aHJvdyBuZXcgRXJyb3IoXCJ0b28gbG9uZ1wiKTtcbiAgICBtZW1vLnNldCh4LCByKTtcbiAgICByZXR1cm4gcjtcbiAgfTtcbiAgcmV0dXJuIGdvKHNpZykucztcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL21pbmltaXplLmpzXG5pbXBvcnQgeyBubSwgcmF3TGF0ZXggfSBmcm9tIFwiLi9sYXRleC5qc1wiO1xuXG5leHBvcnQgY29uc3QgcG9wY291bnQgPSAoeCkgPT4ge1xuICBsZXQgayA9IDA7XG4gIHdoaWxlICh4KSB7XG4gICAgayArPSB4ICYgMTtcbiAgICB4ID4+Pj0gMTtcbiAgfVxuICByZXR1cm4gaztcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBwcmltZUltcGxpY2FudHMob25lcykge1xuICBsZXQgY3VyID0gbmV3IE1hcChvbmVzLm1hcCgobSkgPT4gW20gKyBcIjowXCIsIHsgdjogbSwgbWFzazogMCB9XSkpO1xuICBjb25zdCBwcmltZXMgPSBbXTtcbiAgd2hpbGUgKGN1ci5zaXplKSB7XG4gICAgY29uc3QgZ3JvdXBzID0gbmV3IE1hcCgpO1xuICAgIGZvciAoY29uc3QgdCBvZiBjdXIudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGsgPSB0Lm1hc2sgKyBcInxcIiArIHBvcGNvdW50KHQudik7XG4gICAgICBpZiAoIWdyb3Vwcy5oYXMoaykpIGdyb3Vwcy5zZXQoaywgW10pO1xuICAgICAgZ3JvdXBzLmdldChrKS5wdXNoKHQpO1xuICAgIH1cbiAgICBjb25zdCB1c2VkID0gbmV3IFNldCgpLCBuZXh0ID0gbmV3IE1hcCgpO1xuICAgIGZvciAoY29uc3QgW2ssIGxpc3RdIG9mIGdyb3Vwcykge1xuICAgICAgY29uc3QgW21hc2ssIHBdID0gay5zcGxpdChcInxcIikubWFwKE51bWJlcik7XG4gICAgICBjb25zdCBvdGhlciA9IGdyb3Vwcy5nZXQobWFzayArIFwifFwiICsgKHAgKyAxKSk7XG4gICAgICBpZiAoIW90aGVyKSBjb250aW51ZTtcbiAgICAgIGZvciAoY29uc3QgYSBvZiBsaXN0KSBmb3IgKGNvbnN0IGIgb2Ygb3RoZXIpIHtcbiAgICAgICAgY29uc3QgZCA9IGEudiBeIGIudjtcbiAgICAgICAgaWYgKGQgJiYgIShkICYgZCAtIDEpKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHsgdjogYS52ICYgYi52LCBtYXNrOiBhLm1hc2sgfCBkIH07XG4gICAgICAgICAgbmV4dC5zZXQodC52ICsgXCI6XCIgKyB0Lm1hc2ssIHQpO1xuICAgICAgICAgIHVzZWQuYWRkKGEpO1xuICAgICAgICAgIHVzZWQuYWRkKGIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgdCBvZiBjdXIudmFsdWVzKCkpIGlmICghdXNlZC5oYXModCkpIHByaW1lcy5wdXNoKHQpO1xuICAgIGN1ciA9IG5leHQ7XG4gIH1cbiAgcmV0dXJuIHByaW1lcztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNob29zZUNvdmVyKHByaW1lcywgb25lcywgbnZhcnMpIHtcbiAgY29uc3QgTk9ERV9MSU1JVCA9IDZlNDtcbiAgY29uc3QgY292ZXJzID0gKHAsIG0pID0+IChtICYgfnAubWFzaykgPT09IHAudjtcbiAgY29uc3QgbGl0cyA9IChwKSA9PiBudmFycyAtIHBvcGNvdW50KHAubWFzayk7XG4gIGNvbnN0IGNvc3QgPSAobGlzdCkgPT4gW2xpc3QubGVuZ3RoLCBsaXN0LnJlZHVjZSgoYSwgcCkgPT4gYSArIGxpdHMocCksIDApXTtcbiAgY29uc3QgYmV0dGVyID0gKGEsIGIpID0+IGFbMF0gIT09IGJbMF0gPyBhWzBdIDwgYlswXSA6IGFbMV0gPCBiWzFdO1xuICBjb25zdCBieU9yZGVyID0gKGEsIGIpID0+IGEudiAtIGIudiB8fCBhLm1hc2sgLSBiLm1hc2s7XG4gIGNvbnN0IGNob3NlbiA9IFtdLCBsZWZ0ID0gbmV3IFNldChvbmVzKTtcbiAgb25lcy5mb3JFYWNoKChtKSA9PiB7XG4gICAgY29uc3QgcHMgPSBwcmltZXMuZmlsdGVyKChwKSA9PiBjb3ZlcnMocCwgbSkpO1xuICAgIGlmIChwcy5sZW5ndGggPT09IDEgJiYgIWNob3Nlbi5pbmNsdWRlcyhwc1swXSkpIGNob3Nlbi5wdXNoKHBzWzBdKTtcbiAgfSk7XG4gIGNob3Nlbi5mb3JFYWNoKChwKSA9PiBvbmVzLmZvckVhY2goKG0pID0+IHtcbiAgICBpZiAoY292ZXJzKHAsIG0pKSBsZWZ0LmRlbGV0ZShtKTtcbiAgfSkpO1xuICBjb25zdCByZXN0ID0gWy4uLmxlZnRdO1xuICBpZiAoIXJlc3QubGVuZ3RoKSByZXR1cm4geyBjb3ZlcjogY2hvc2VuLnNvcnQoYnlPcmRlciksIGV4YWN0OiB0cnVlIH07XG4gIGNvbnN0IGNhbmQgPSBwcmltZXMuZmlsdGVyKChwKSA9PiAhY2hvc2VuLmluY2x1ZGVzKHApICYmIHJlc3Quc29tZSgobSkgPT4gY292ZXJzKHAsIG0pKSk7XG4gIGNvbnN0IGNvdmVyZXJzID0gbmV3IE1hcChyZXN0Lm1hcCgobSkgPT4gW20sIGNhbmQuZmlsdGVyKChwKSA9PiBjb3ZlcnMocCwgbSkpXSkpO1xuICBsZXQgYmVzdFNlbCA9IFtdO1xuICB7XG4gICAgY29uc3QgdW5jID0gbmV3IFNldChyZXN0KTtcbiAgICB3aGlsZSAodW5jLnNpemUpIHtcbiAgICAgIGxldCBicCA9IG51bGwsIGJjID0gLTE7XG4gICAgICBjYW5kLmZvckVhY2goKHApID0+IHtcbiAgICAgICAgbGV0IGsgPSAwO1xuICAgICAgICB1bmMuZm9yRWFjaCgobSkgPT4ge1xuICAgICAgICAgIGlmIChjb3ZlcnMocCwgbSkpIGsrKztcbiAgICAgICAgfSk7XG4gICAgICAgIGlmIChrID4gYmMpIHtcbiAgICAgICAgICBiYyA9IGs7XG4gICAgICAgICAgYnAgPSBwO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIGJlc3RTZWwucHVzaChicCk7XG4gICAgICBbLi4udW5jXS5mb3JFYWNoKChtKSA9PiB7XG4gICAgICAgIGlmIChjb3ZlcnMoYnAsIG0pKSB1bmMuZGVsZXRlKG0pO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG4gIGxldCBiZXN0Q29zdCA9IGNvc3QoY2hvc2VuLmNvbmNhdChiZXN0U2VsKSk7XG4gIGxldCBub2RlcyA9IDAsIGV4YWN0ID0gdHJ1ZTtcbiAgY29uc3QgcmVjID0gKHVuYywgc2VsKSA9PiB7XG4gICAgaWYgKCsrbm9kZXMgPiBOT0RFX0xJTUlUKSB7XG4gICAgICBleGFjdCA9IGZhbHNlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoIXVuYy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IGMyID0gY29zdChjaG9zZW4uY29uY2F0KHNlbCkpO1xuICAgICAgaWYgKGJldHRlcihjMiwgYmVzdENvc3QpKSB7XG4gICAgICAgIGJlc3RDb3N0ID0gYzI7XG4gICAgICAgIGJlc3RTZWwgPSBzZWwuc2xpY2UoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKGNob3Nlbi5sZW5ndGggKyBzZWwubGVuZ3RoICsgMSA+IGJlc3RDb3N0WzBdKSByZXR1cm47XG4gICAgbGV0IHBpY2sgPSB1bmNbMF0sIHBjID0gY292ZXJlcnMuZ2V0KHBpY2spLmxlbmd0aDtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdW5jKSB7XG4gICAgICBjb25zdCBrID0gY292ZXJlcnMuZ2V0KG0pLmxlbmd0aDtcbiAgICAgIGlmIChrIDwgcGMpIHtcbiAgICAgICAgcGljayA9IG07XG4gICAgICAgIHBjID0gaztcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgb3B0cyA9IGNvdmVyZXJzLmdldChwaWNrKS5zbGljZSgpLnNvcnQoKGEsIGIpID0+IHVuYy5maWx0ZXIoKG0pID0+IGNvdmVycyhiLCBtKSkubGVuZ3RoIC0gdW5jLmZpbHRlcigobSkgPT4gY292ZXJzKGEsIG0pKS5sZW5ndGgpO1xuICAgIGZvciAoY29uc3QgcCBvZiBvcHRzKSB7XG4gICAgICBzZWwucHVzaChwKTtcbiAgICAgIHJlYyh1bmMuZmlsdGVyKChtKSA9PiAhY292ZXJzKHAsIG0pKSwgc2VsKTtcbiAgICAgIHNlbC5wb3AoKTtcbiAgICAgIGlmIChub2RlcyA+IE5PREVfTElNSVQpIHJldHVybjtcbiAgICB9XG4gIH07XG4gIHJlYyhyZXN0LCBbXSk7XG4gIHJldHVybiB7IGNvdmVyOiBjaG9zZW4uY29uY2F0KGJlc3RTZWwpLnNvcnQoYnlPcmRlciksIGV4YWN0IH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb3Zlck9mKGFsbCwgb3V0LCB0YXJnZXQsIGRjID0gbmV3IFNldCgpKSB7XG4gIGNvbnN0IGlkeCA9IFtdO1xuICBsZXQgY291bnQxID0gMDtcbiAgYWxsLmZvckVhY2goKHIsIGkpID0+IHtcbiAgICBpZiAocltvdXRdKSBjb3VudDErKztcbiAgICBpZiAocltvdXRdID09PSAodGFyZ2V0ID09PSAwID8gMCA6IDEpKSBpZHgucHVzaChpKTtcbiAgfSk7XG4gIGlmIChjb3VudDEgPT09IDApIHJldHVybiB7IGNvbnN0OiAwLCBleGFjdDogdHJ1ZSB9O1xuICBpZiAoY291bnQxID09PSBhbGwubGVuZ3RoKSByZXR1cm4geyBjb25zdDogMSwgZXhhY3Q6IHRydWUgfTtcbiAgXG4gIGNvbnN0IG52YXJzID0gTWF0aC5yb3VuZChNYXRoLmxvZzIoYWxsLmxlbmd0aCkpO1xuICAvLyBBZGQgZG9uJ3QgY2FyZXMgdG8gdGhlIGxpc3Qgb2Ygb25lcyB1c2VkIGZvciBwcmltZSBpbXBsaWNhbnRzXG4gIGNvbnN0IGFsbE9uZXMgPSBbLi4uaWR4LCAuLi5kY107IFxuICBjb25zdCB7IGNvdmVyLCBleGFjdCB9ID0gY2hvb3NlQ292ZXIocHJpbWVJbXBsaWNhbnRzKGFsbE9uZXMpLCBpZHgsIG52YXJzKTtcbiAgcmV0dXJuIHsgb25lczogaWR4LCBjb3ZlciwgZXhhY3QgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGN1YmVMaXRlcmFscyhjLCBjdWJlKSB7XG4gIGNvbnN0IG4gPSBjLmlucHV0cy5sZW5ndGgsIG91dCA9IFtdO1xuICBjLmlucHV0cy5mb3JFYWNoKChuYW1lLCBrKSA9PiB7XG4gICAgY29uc3QgYml0ID0gMSA8PCBuIC0gMSAtIGs7XG4gICAgaWYgKCEoY3ViZS5tYXNrICYgYml0KSkgb3V0LnB1c2goeyBuYW1lLCBuZWc6ICEoY3ViZS52ICYgYml0KSB9KTtcbiAgfSk7XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBjb25zdCBsaXRMYXRleCA9IChsKSA9PiBsLm5lZyA/IGBcXFxcb3ZlcmxpbmV7JHtubShsLm5hbWUpfX1gIDogbm0obC5uYW1lKTtcbmV4cG9ydCBjb25zdCBjdWJlTGF0ZXggPSAoYywgY3ViZSkgPT4gY3ViZUxpdGVyYWxzKGMsIGN1YmUpLm1hcChsaXRMYXRleCkuam9pbihcIiBcXFxcY2RvdCBcIik7XG5leHBvcnQgY29uc3Qgc29wTGF0ZXggPSAoYywgY292KSA9PiBjb3YuY29uc3QgIT09IHZvaWQgMCA/IFN0cmluZyhjb3YuY29uc3QpIDogY292LmNvdmVyLm1hcCgoY2IpID0+IGN1YmVMYXRleChjLCBjYikpLmpvaW4oXCIgKyBcIik7XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEV4cHJlc3Npb25zKGMsIGFsbCkge1xuICByZXR1cm4gYy5vdXRwdXRzLm1hcCgobykgPT4ge1xuICAgIGxldCByYXc7XG4gICAgdHJ5IHtcbiAgICAgIHJhdyA9IHJhd0xhdGV4KGMsIG8pO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHJhdyA9IG51bGw7XG4gICAgfVxuICAgIGlmIChyYXcgJiYgcmF3Lmxlbmd0aCA+IDgwMCkgcmF3ID0gbnVsbDtcbiAgICBcbiAgICBsZXQgY292ID0gbnVsbCwgbWluID0gbnVsbDtcbiAgICBpZiAoYWxsKSB7XG4gICAgICBjb25zdCBkYyA9IG5ldyBTZXQoKTtcbiAgICAgIGFsbC5mb3JFYWNoKChyLCBpKSA9PiB7IGlmIChyW29dID09PSAtMSkgZGMuYWRkKGkpOyB9KTtcbiAgICAgIFxuICAgICAgY292ID0gY292ZXJPZihhbGwsIG8sIDEsIGRjKTtcbiAgICAgIG1pbiA9IHNvcExhdGV4KGMsIGNvdik7XG4gICAgfVxuICAgIHJldHVybiB7IG5hbWU6IG8sIHJhdywgbWluLCBjb3YgfTtcbiAgfSk7XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL3N5bnRoZXNpemUuanNcbmltcG9ydCB7IE1BWF9HQVRFX0ZBTklOIH0gZnJvbSBcIi4vY29uc3RhbnRzLmpzXCI7XG5pbXBvcnQgeyBCQVNFIH0gZnJvbSBcIi4vZ2F0ZXMuanNcIjtcbmltcG9ydCB7IGNvdmVyT2YsIGN1YmVMaXRlcmFscyB9IGZyb20gXCIuL21pbmltaXplLmpzXCI7XG5pbXBvcnQgeyBhc3NlbWJsZSB9IGZyb20gXCIuL3BhcnNlci5qc1wiO1xuZXhwb3J0IGNvbnN0IE1FVEhPRF9MQUJFTCA9IHtcbiAgc3RydWN0dXJhbDogXCJTdHJ1Y3R1cmFsIChyZXdyaXRlcyB5b3VyIGFjdHVhbCBjaXJjdWl0KVwiLFxuICBiZXN0OiBcIkJlc3Qgb2YgYWxsIG1ldGhvZHNcIixcbiAgc29wOiBcIkFORC1PUiAoc3VtIG9mIHByb2R1Y3RzKVwiLFxuICBwb3M6IFwiT1ItQU5EIChwcm9kdWN0IG9mIHN1bXMpXCIsXG4gIG5hbmQ6IFwiTkFORC1OQU5EXCIsXG4gIG5vcjogXCJOT1ItTk9SXCJcbn07XG5leHBvcnQgZnVuY3Rpb24gc3ludGhlc2l6ZShjLCBhbGwsIG1ldGhvZCkge1xuICBjb25zdCBuYW1lcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2V0KFsuLi5jLmlucHV0cywgLi4uYy5nYXRlcy5tYXAoKGcpID0+IGcub3V0KV0pO1xuICBjb25zdCBnZW5zeW0gPSAoYmFzZSwgbnVtYmVyZWQpID0+IHtcbiAgICBpZiAoIW51bWJlcmVkICYmICFuYW1lcy5oYXMoYmFzZSkpIHtcbiAgICAgIG5hbWVzLmFkZChiYXNlKTtcbiAgICAgIHJldHVybiBiYXNlO1xuICAgIH1cbiAgICBsZXQgayA9IG51bWJlcmVkID8gMSA6IDIsIG5tZTtcbiAgICBkbyB7XG4gICAgICBubWUgPSBiYXNlICsgaysrO1xuICAgIH0gd2hpbGUgKG5hbWVzLmhhcyhubWUpKTtcbiAgICBuYW1lcy5hZGQobm1lKTtcbiAgICByZXR1cm4gbm1lO1xuICB9O1xuICBjb25zdCBnYXRlcyA9IFtdLCBjYWNoZSA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWFwKCksIG5vdHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpLCBjb25zdHMgPSB7fTtcbiAgY29uc3QgYWRkR2F0ZSA9ICh0eXBlLCBpbnMsIG91dCkgPT4ge1xuICAgIGdhdGVzLnB1c2goeyB0eXBlLCBpbnMsIG91dCwgbGluZTogMCB9KTtcbiAgICByZXR1cm4gb3V0O1xuICB9O1xuICBjb25zdCBzaGFyZWQgPSAodHlwZSwgaW5zLCBwcmVmaXgpID0+IHtcbiAgICBjb25zdCBrZXkgPSB0eXBlICsgXCJ8XCIgKyBpbnMuam9pbihcIixcIik7XG4gICAgaWYgKCFjYWNoZS5oYXMoa2V5KSkgY2FjaGUuc2V0KGtleSwgYWRkR2F0ZSh0eXBlLCBpbnMsIGdlbnN5bShwcmVmaXgsIHRydWUpKSk7XG4gICAgcmV0dXJuIGNhY2hlLmdldChrZXkpO1xuICB9O1xuICBjb25zdCBub3RPZiA9IChuYW1lKSA9PiB7XG4gICAgaWYgKCFub3RzLmhhcyhuYW1lKSkgbm90cy5zZXQobmFtZSwgYWRkR2F0ZShcIk5PVFwiLCBbbmFtZV0sIGdlbnN5bShuYW1lICsgXCJfblwiKSkpO1xuICAgIHJldHVybiBub3RzLmdldChuYW1lKTtcbiAgfTtcbiAgY29uc3QgbGl0ID0gKGwpID0+IGwubmVnID8gbm90T2YobC5uYW1lKSA6IGwubmFtZTtcbiAgY29uc3QgY29tcCA9IChsKSA9PiAoeyBuYW1lOiBsLm5hbWUsIG5lZzogIWwubmVnIH0pO1xuICBjb25zdCBidWlsZCA9ICh0eXBlLCBpbnMsIHByZWZpeCwgb3V0KSA9PiB7XG4gICAgY29uc3QgYmFzZSA9IEJBU0VbdHlwZV07XG4gICAgbGV0IGN1ciA9IGlucztcbiAgICB3aGlsZSAoY3VyLmxlbmd0aCA+IE1BWF9HQVRFX0ZBTklOKSB7XG4gICAgICBjb25zdCBuZXh0ID0gW107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGN1ci5sZW5ndGg7IGkgKz0gTUFYX0dBVEVfRkFOSU4pIHtcbiAgICAgICAgY29uc3QgY2h1bmsgPSBjdXIuc2xpY2UoaSwgaSArIE1BWF9HQVRFX0ZBTklOKTtcbiAgICAgICAgbmV4dC5wdXNoKGNodW5rLmxlbmd0aCA9PT0gMSA/IGNodW5rWzBdIDogc2hhcmVkKGJhc2UsIGNodW5rLCBcInRcIikpO1xuICAgICAgfVxuICAgICAgY3VyID0gbmV4dDtcbiAgICB9XG4gICAgcmV0dXJuIG91dCA/IGFkZEdhdGUodHlwZSwgY3VyLCBvdXQpIDogc2hhcmVkKHR5cGUsIGN1ciwgcHJlZml4KTtcbiAgfTtcbiAgY29uc3Qgc2luZ2xlID0gKHR5cGUsIEwsIG91dCkgPT4ge1xuICAgIGlmIChMLmxlbmd0aCA9PT0gMSkgYWRkR2F0ZShMWzBdLm5lZyA/IFwiTk9UXCIgOiBcIkJVRlwiLCBbTFswXS5uYW1lXSwgb3V0KTtcbiAgICBlbHNlIGJ1aWxkKHR5cGUsIEwubWFwKGxpdCksIFwiXCIsIG91dCk7XG4gIH07XG4gIGNvbnN0IGR1YWwgPSBtZXRob2QgPT09IFwicG9zXCIgfHwgbWV0aG9kID09PSBcIm5vclwiO1xuICBjLm91dHB1dHMuZm9yRWFjaCgobykgPT4ge1xuICAgIGNvbnN0IGNvdiA9IGNvdmVyT2YoYWxsLCBvLCBkdWFsID8gMCA6IDEpO1xuICAgIGlmIChjb3YuY29uc3QgIT09IHZvaWQgMCkge1xuICAgICAgY29uc3RzW29dID0gY292LmNvbnN0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBjdWJlcyA9IGNvdi5jb3ZlcjtcbiAgICBjb25zdCBsaXRzID0gKGNiKSA9PiBkdWFsID8gY3ViZUxpdGVyYWxzKGMsIGNiKS5tYXAoY29tcCkgOiBjdWJlTGl0ZXJhbHMoYywgY2IpO1xuICAgIGlmIChjdWJlcy5sZW5ndGggPT09IDEpIHtcbiAgICAgIHNpbmdsZShkdWFsID8gXCJPUlwiIDogXCJBTkRcIiwgbGl0cyhjdWJlc1swXSksIG8pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobWV0aG9kID09PSBcInNvcFwiKSB7XG4gICAgICBidWlsZChcIk9SXCIsIGN1YmVzLm1hcCgoY2IpID0+IHtcbiAgICAgICAgY29uc3QgTCA9IGxpdHMoY2IpO1xuICAgICAgICByZXR1cm4gTC5sZW5ndGggPT09IDEgPyBsaXQoTFswXSkgOiBidWlsZChcIkFORFwiLCBMLm1hcChsaXQpLCBcInBcIik7XG4gICAgICB9KSwgXCJcIiwgbyk7XG4gICAgfSBlbHNlIGlmIChtZXRob2QgPT09IFwibmFuZFwiKSB7XG4gICAgICBidWlsZChcIk5BTkRcIiwgY3ViZXMubWFwKChjYikgPT4ge1xuICAgICAgICBjb25zdCBMID0gbGl0cyhjYik7XG4gICAgICAgIHJldHVybiBMLmxlbmd0aCA9PT0gMSA/IExbMF0ubmVnID8gTFswXS5uYW1lIDogbm90T2YoTFswXS5uYW1lKSA6IGJ1aWxkKFwiTkFORFwiLCBMLm1hcChsaXQpLCBcInBcIik7XG4gICAgICB9KSwgXCJcIiwgbyk7XG4gICAgfSBlbHNlIGlmIChtZXRob2QgPT09IFwicG9zXCIpIHtcbiAgICAgIGJ1aWxkKFwiQU5EXCIsIGN1YmVzLm1hcCgoY2IpID0+IHtcbiAgICAgICAgY29uc3QgTCA9IGxpdHMoY2IpO1xuICAgICAgICByZXR1cm4gTC5sZW5ndGggPT09IDEgPyBsaXQoTFswXSkgOiBidWlsZChcIk9SXCIsIEwubWFwKGxpdCksIFwic1wiKTtcbiAgICAgIH0pLCBcIlwiLCBvKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYnVpbGQoXCJOT1JcIiwgY3ViZXMubWFwKChjYikgPT4ge1xuICAgICAgICBjb25zdCBMID0gbGl0cyhjYik7XG4gICAgICAgIHJldHVybiBMLmxlbmd0aCA9PT0gMSA/IExbMF0ubmVnID8gTFswXS5uYW1lIDogbm90T2YoTFswXS5uYW1lKSA6IGJ1aWxkKFwiTk9SXCIsIEwubWFwKGxpdCksIFwic1wiKTtcbiAgICAgIH0pLCBcIlwiLCBvKTtcbiAgICB9XG4gIH0pO1xuICByZXR1cm4geyBjaXJjdWl0OiBnYXRlcy5sZW5ndGggPyBhc3NlbWJsZShnYXRlcywgYy5pbnB1dHMpIDogbnVsbCwgY29uc3RzIH07XG59XG5cbiIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvc2V0dGluZ3MvcHJvdmlkZXJzLmpzXG5leHBvcnQgY29uc3QgUFJPVklERVJTID0ge1xuICBsb2NhbDogeyBuYW1lOiBcIkxvY2FsIHJlY29nbml6ZXIgKG9mZmxpbmUsIEltYWdlIEltcG9ydCBleHRlbnNpb24pXCIgfSxcbiAgY2xhdWRlOiB7IG5hbWU6IFwiQ2xhdWRlIChBbnRocm9waWMpXCIsIGtleUhpbnQ6IFwic2stYW50LVxcdTIwMjZcIiwgbW9kZWxIaW50OiBcIm1vZGVsIG5hbWVcIiB9LFxuICBnZW1pbmk6IHsgbmFtZTogXCJHZW1pbmkgKEdvb2dsZSlcIiwga2V5SGludDogXCJBSXphXFx1MjAyNlwiLCBtb2RlbEhpbnQ6IFwibW9kZWwgbmFtZVwiIH0sXG4gIGdyb2s6IHsgbmFtZTogXCJHcm9rICh4QUkpXCIsIGtleUhpbnQ6IFwieGFpLVxcdTIwMjZcIiwgbW9kZWxIaW50OiBcIm1vZGVsIG5hbWVcIiB9LFxuICBkZWVwc2VlazogeyBuYW1lOiBcIkRlZXBTZWVrXCIsIGtleUhpbnQ6IFwic2stXFx1MjAyNlwiLCBtb2RlbEhpbnQ6IFwibW9kZWwgbmFtZVwiIH0sXG4gIG9wZW5yb3V0ZXI6IHsgbmFtZTogXCJPcGVuUm91dGVyXCIsIGtleUhpbnQ6IFwic2stb3ItXFx1MjAyNlwiLCBtb2RlbEhpbnQ6IFwicHJvdmlkZXIvbW9kZWxcIiB9XG59O1xuZXhwb3J0IGNvbnN0IElNUE9SVF9FWFRFTlNJT05fSUQgPSBcImxvZ2ljLWdyYXBoLWltcG9ydFwiO1xuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3RlbXBsYXRlcy5qc1xuaW1wb3J0ICogYXMgaW1wb3J0X29ic2lkaWFuMiBmcm9tIFwib2JzaWRpYW5cIjtcbmV4cG9ydCBjb25zdCBURU1QTEFURVMgPSBbXG4gIHsgbmFtZTogXCJCbGFuayAodHdvLWlucHV0IEFORClcIiwgY29kZTogXCIoYSxiKSBBTkQgKHkpXCIgfSxcbiAgeyBuYW1lOiBcIkhhbGYgYWRkZXJcIiwgY29kZTogXCIoYSxiKSBYT1IgKHN1bSlcXG4oYSxiKSBBTkQgKGNhcnJ5KVwiIH0sXG4gIHsgbmFtZTogXCJGdWxsIGFkZGVyXCIsIGNvZGU6IFwiKGEsYikgWE9SICh0KVxcbih0LGNpbikgWE9SIChzdW0pXFxuKGEsYikgQU5EICh4KVxcbih0LGNpbikgQU5EICh6KVxcbih4LHopIE9SIChjb3V0KVwiIH0sXG4gIHsgbmFtZTogXCIyLXRvLTEgbXVsdGlwbGV4ZXJcIiwgY29kZTogXCIocykgTk9UIChucylcXG4oYSxucykgQU5EICh4KVxcbihiLHMpIEFORCAoeilcXG4oeCx6KSBPUiAoeSlcIiB9LFxuICB7IG5hbWU6IFwiMi10by00IGRlY29kZXJcIiwgY29kZTogXCIoYSkgTk9UIChuYSlcXG4oYikgTk9UIChuYilcXG4obmEsbmIpIEFORCAoeTApXFxuKG5hLGIpIEFORCAoeTEpXFxuKGEsbmIpIEFORCAoeTIpXFxuKGEsYikgQU5EICh5MylcIiB9LFxuICB7IG5hbWU6IFwiMy1pbnB1dCBtYWpvcml0eVwiLCBjb2RlOiBcIihhLGIpIEFORCAoeClcXG4oYixjKSBBTkQgKHkpXFxuKGEsYykgQU5EICh6KVxcbih4LHkseikgT1IgKG1hailcIiB9LFxuICB7IG5hbWU6IFwiNC1iaXQgcGFyaXR5IChYT1IgdHJlZSlcIiwgY29kZTogXCIoYSxiKSBYT1IgKHAxKVxcbihjLGQpIFhPUiAocDIpXFxuKHAxLHAyKSBYT1IgKHBhcml0eSlcIiB9LFxuICB7IG5hbWU6IFwiWE9SIGZyb20gTkFORCBnYXRlc1wiLCBjb2RlOiBcIihhLGIpIE5BTkQgKG4xKVxcbihhLG4xKSBOQU5EIChuMilcXG4oYixuMSkgTkFORCAobjMpXFxuKG4yLG4zKSBOQU5EICh5KVwiIH1cbl07XG5leHBvcnQgY29uc3QgZmVuY2UgPSAoY29kZSkgPT4gXCJgYGBsb2dpY1xcblwiICsgY29kZSArIFwiXFxuYGBgXFxuXCI7XG5leHBvcnQgY29uc3QgVGVtcGxhdGVNb2RhbCA9IGNsYXNzIGV4dGVuZHMgaW1wb3J0X29ic2lkaWFuMi5GdXp6eVN1Z2dlc3RNb2RhbCB7XG4gIGNvbnN0cnVjdG9yKGFwcCwgb25QaWNrKSB7XG4gICAgc3VwZXIoYXBwKTtcbiAgICB0aGlzLm9uUGljayA9IG9uUGljaztcbiAgICB0aGlzLnNldFBsYWNlaG9sZGVyKFwiQ2hvb3NlIGEgY2lyY3VpdCB0ZW1wbGF0ZVxcdTIwMjZcIik7XG4gIH1cbiAgZ2V0SXRlbXMoKSB7XG4gICAgcmV0dXJuIFRFTVBMQVRFUztcbiAgfVxuICBnZXRJdGVtVGV4dCh0KSB7XG4gICAgcmV0dXJuIHQubmFtZTtcbiAgfVxuICBvbkNob29zZUl0ZW0odCkge1xuICAgIHRoaXMub25QaWNrKHQpO1xuICB9XG59O1xuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2Jsb2NrLmpzXG5pbXBvcnQgeyBmaW5pc2hSZW5kZXJNYXRoIH0gZnJvbSBcIm9ic2lkaWFuXCI7XG5pbXBvcnQgeyBBTkFMWVNJU19NQVhfSU5QVVRTIH0gZnJvbSBcIi4uL2NvcmUvY29uc3RhbnRzLmpzXCI7XG5pbXBvcnQgeyBwYXJzZSB9IGZyb20gXCIuLi9jb3JlL3BhcnNlci5qc1wiO1xuaW1wb3J0IHsgdHJ1dGhUYWJsZSB9IGZyb20gXCIuLi9jb3JlL3NpbS5qc1wiO1xuaW1wb3J0IHsgYnVpbGRFeHByZXNzaW9ucyB9IGZyb20gXCIuLi9jb3JlL21pbmltaXplLmpzXCI7XG5pbXBvcnQgeyBubSB9IGZyb20gXCIuLi9jb3JlL2xhdGV4LmpzXCI7XG5pbXBvcnQgeyBwYXJzZVNwYWNpbmcgfSBmcm9tIFwiLi4vc2V0dGluZ3Mvc2V0dGluZ3MuanNcIjtcbmltcG9ydCB7IHJlZHVjZUNpcmN1aXQgfSBmcm9tIFwiLi4vY29yZS9yZWR1Y2UuanNcIjtcbmltcG9ydCB7IE1FVEhPRF9MQUJFTCB9IGZyb20gXCIuLi9jb3JlL3N5bnRoZXNpemUuanNcIjtcbmltcG9ydCB7IGgsIG1hdGggfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IHJlbmRlckhlbHAgfSBmcm9tIFwiLi9oZWxwLmpzXCI7XG5pbXBvcnQgeyBjcmVhdGVEaWFncmFtIH0gZnJvbSBcIi4vZGlhZ3JhbS5qc1wiO1xuaW1wb3J0IHsgY3JlYXRlVGltaW5nIH0gZnJvbSBcIi4vdGltaW5nLmpzXCI7XG5pbXBvcnQgeyByZW5kZXJUYWJsZSwgdGFibGVUb01hcmtkb3duIH0gZnJvbSBcIi4vdGFibGUuanNcIjtcbmltcG9ydCB7IHJlbmRlckttYXBzIH0gZnJvbSBcIi4va21hcC5qc1wiO1xuaW1wb3J0IHsgY29weSwgdG9MYXRleFNvdXJjZSwgdG9NZXJtYWlkIH0gZnJvbSBcIi4vY29weS5qc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyQmxvY2soc3JjLCBlbCwgcGx1Z2luKSB7XG4gIGNvbnN0IFMgPSBwbHVnaW4uc2V0dGluZ3MsIGFwcCA9IHBsdWdpbi5hcHA7XG4gIGNvbnN0IHdyYXAgPSBoKFwiZGl2XCIsIFwibGctd3JhcFwiLCBlbCk7XG4gIGxldCBjO1xuICB0cnkge1xuICAgIGMgPSBwYXJzZShzcmMsIHsgbWF4SW5wdXRzOiBTLm1heElucHV0cywgbWF4R2F0ZXM6IFMubWF4R2F0ZXMsIG1heE11eElucHV0czogUy5tYXhNdXhJbnB1dHMgfSk7XG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBoKFwiZGl2XCIsIFwibGctZXJyb3JcIiwgd3JhcCwgZS5tZXNzYWdlKTtcbiAgICByZXR1cm4geyBkaXNwb3NlKCkge30gfTtcbiAgfVxuICBcbiAgY29uc3QgTyA9IGMub3B0cztcbiAgaWYgKE8uaGVscCkgcmVuZGVySGVscCh3cmFwLCBwbHVnaW4pO1xuICBpZiAoYy5lbXB0eSkgcmV0dXJuIHsgZGlzcG9zZSgpIHt9IH07XG4gIFxuICBjb25zdCBwYXJ0ID0gKG5hbWUsIGRlZikgPT4gTy5oaWRlLmhhcyhuYW1lKSA/IGZhbHNlIDogTy5zaG93LmhhcyhuYW1lKSA/IHRydWUgOiBkZWY7XG4gIGNvbnN0IGFuYWx5emFibGUgPSBjLmlucHV0cy5sZW5ndGggPD0gQU5BTFlTSVNfTUFYX0lOUFVUUztcbiAgY29uc3QgYWxsID0gYW5hbHl6YWJsZSA/IHRydXRoVGFibGUoYykgOiBudWxsO1xuICBjb25zdCBleHBycyA9IGJ1aWxkRXhwcmVzc2lvbnMoYywgYWxsKTtcbiAgY29uc3QgYnViYmxlcyA9IE8uYnViYmxlcyAhPT0gbnVsbCA/IE8uYnViYmxlcyA6IFMuYnViYmxlUHVzaGluZztcbiAgY29uc3QgbWV0aG9kID0gTy5zaW1wbGlmeSAhPT0gbnVsbCA/IE8uc2ltcGxpZnkgPT09IFwib2ZmXCIgPyBudWxsIDogTy5zaW1wbGlmeSA6IFMuZXhwU2ltcGxpZnkgPyBTLnNpbXBsaWZ5TWV0aG9kIDogbnVsbDtcbiAgY29uc3QgY29tcGFjdCA9IE8uY29tcGFjdCAhPT0gbnVsbCA/IE8uY29tcGFjdCA6IFMuY29sbGFwc2VEb250Q2FyZTtcbiAgY29uc3QgdmlldyA9IE8udGltaW5nIHx8IFMudGltaW5nVmlldztcbiAgbGV0IGRlbGF5U2VjID0gTy5kZWxheSAhPT0gbnVsbCA/IE8uZGVsYXkgOiBTLmRlbGF5RW5hYmxlZCA/IFMuZGVsYXlTZWNvbmRzIDogMDtcbiAgaWYgKE8udGltaW5nICYmIGRlbGF5U2VjID09PSAwKSBkZWxheVNlYyA9IDE7XG4gIGNvbnN0IGdldERlbGF5ID0gKCkgPT4gZGVsYXlTZWMgPCAwID8gTWF0aC5yYW5kb20oKSAqIDUgOiBkZWxheVNlYztcbiAgY29uc3Qgc2hvd0dyYXBoID0gZGVsYXlTZWMgIT09IDAgJiYgKHZpZXcgPT09IFwiZ3JhcGhcIiB8fCB2aWV3ID09PSBcImJvdGhcIikgJiYgcGFydChcInRpbWluZ1wiLCB0cnVlKTtcbiAgY29uc3QgYW5pbSA9IGRlbGF5U2VjICE9PSAwICYmICh2aWV3ID09PSBcImFuaW1hdGlvblwiIHx8IHZpZXcgPT09IFwiYm90aFwiKTtcbiAgY29uc3QgaHNwYWNpbmcgPSBwYXJzZVNwYWNpbmcoUy5oU3BhY2luZykgfHwgeyBweDogOTAgfTtcbiAgXG4gIGNvbnN0IGlucHV0U3RhdGUgPSB7fTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4geyBpbnB1dFN0YXRlW25dID0gMDsgfSk7XG4gIFxuICBjb25zdCBkaWFncmFtcyA9IFtdO1xuICBsZXQgbWFpbkRpYWdyYW0gPSBudWxsLCB0aW1pbmcgPSBudWxsLCB0YWJsZSA9IG51bGwsIGttYXBzID0gbnVsbDtcbiAgXG4gIGZ1bmN0aW9uIGhpZ2hsaWdodCgpIHtcbiAgICBjb25zdCBpZHggPSBjLmlucHV0cy5yZWR1Y2UoKGEsIG4pID0+IGEgKiAyICsgKGlucHV0U3RhdGVbbl0gPyAxIDogMCksIDApO1xuICAgIGlmICh0YWJsZSkgdGFibGUubWFya0FjdGl2ZShpZHgpO1xuICAgIGlmIChrbWFwcykga21hcHMubWFya0FjdGl2ZShpZHgpO1xuICB9XG4gIFxuICBmdW5jdGlvbiBzZXRJbnB1dHMocGF0Y2gpIHtcbiAgICBpZiAodGltaW5nICYmIG1haW5EaWFncmFtICYmIG1haW5EaWFncmFtLnNpbS5wZW5kaW5nKCkgPT09IDApIHRpbWluZy5iZWdpbihtYWluRGlhZ3JhbS5zaW0udmFscyk7XG4gICAgT2JqZWN0LmFzc2lnbihpbnB1dFN0YXRlLCBwYXRjaCk7XG4gICAgZGlhZ3JhbXMuZm9yRWFjaCgoZCkgPT4gZC5zaW0uc2V0SW5wdXRzKHBhdGNoKSk7XG4gICAgaGlnaGxpZ2h0KCk7XG4gIH1cbiAgXG4gIGNvbnN0IHRvZ2dsZSA9IChuKSA9PiB7XG4gICAgY29uc3QgY3VycmVudFZhbCA9IG1haW5EaWFncmFtID8gbWFpbkRpYWdyYW0uc2ltLnZhbHNbbl0gOiBpbnB1dFN0YXRlW25dO1xuICAgIHNldElucHV0cyh7IFtuXTogY3VycmVudFZhbCA/IDAgOiAxIH0pO1xuICB9O1xuICBcbiAgY29uc3QgcGlja0luZGV4ID0gKG0pID0+IHtcbiAgICBjb25zdCBwYXRjaCA9IHt9O1xuICAgIGMuaW5wdXRzLmZvckVhY2goKG4sIGspID0+IHsgcGF0Y2hbbl0gPSBtID4+IGMuaW5wdXRzLmxlbmd0aCAtIDEgLSBrICYgMTsgfSk7XG4gICAgc2V0SW5wdXRzKHBhdGNoKTtcbiAgfTtcbiAgXG4gIGNvbnN0IGJhc2UgPSB7IGFwcCwgaHNwYWNpbmcsIHZnYXA6IFMudlNwYWNpbmcsIGJ1YmJsZXMsIGFuaW0sIGdldERlbGF5LCBvblRvZ2dsZTogdG9nZ2xlIH07XG4gIFxuICBpZiAocGFydChcImRpYWdyYW1cIiwgdHJ1ZSkpIHtcbiAgICBjb25zdCBob2xkZXIgPSBoKFwiZGl2XCIsIFwiXCIsIHdyYXApO1xuICAgIG1haW5EaWFncmFtID0gY3JlYXRlRGlhZ3JhbShjLCBob2xkZXIsIE9iamVjdC5hc3NpZ24oe30sIGJhc2UsIHtcbiAgICAgIHRpdGxlOiBcIkNpcmN1aXRcIixcbiAgICAgIGV4cG9ydE5hbWU6IFwiY2lyY3VpdFwiLFxuICAgICAgb25DaGFuZ2U6IChzaWcsIHYpID0+IHsgaWYgKHRpbWluZykgdGltaW5nLnJlY29yZChzaWcsIHYpOyB9XG4gICAgfSkpO1xuICAgIGlmIChzaG93R3JhcGgpIHtcbiAgICAgIGNvbnN0IGtpbmRzID0ge307XG4gICAgICBjLmlucHV0cy5mb3JFYWNoKChuKSA9PiB7IGtpbmRzW25dID0gXCJpblwiOyB9KTtcbiAgICAgIGMub3V0cHV0cy5mb3JFYWNoKChuKSA9PiB7IGtpbmRzW25dID0gXCJvdXRcIjsgfSk7XG4gICAgICB0aW1pbmcgPSBjcmVhdGVUaW1pbmcoaG9sZGVyLCBbLi4uYy5pbnB1dHMsIC4uLmMubWlkZGxlcywgLi4uYy5vdXRwdXRzXSwga2luZHMsIGFwcCk7XG4gICAgICB0aW1pbmcuc2V0TGFzdFZhbHMoKCkgPT4gbWFpbkRpYWdyYW0uc2ltLnZhbHMpO1xuICAgICAgdGltaW5nLmJlZ2luKG1haW5EaWFncmFtLnNpbS52YWxzKTtcbiAgICB9XG4gICAgZGlhZ3JhbXMucHVzaChtYWluRGlhZ3JhbSk7XG4gIH1cbiAgXG4gIGlmIChtZXRob2QgJiYgcGFydChcImRpYWdyYW1cIiwgdHJ1ZSkpIHtcbiAgICBpZiAoIWFuYWx5emFibGUgJiYgbWV0aG9kICE9PSBcInN0cnVjdHVyYWxcIikge1xuICAgICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgYFwiJHttZXRob2R9XCIgbmVlZHMgYXQgbW9zdCAke0FOQUxZU0lTX01BWF9JTlBVVFN9IGlucHV0cy4gXCJzdHJ1Y3R1cmFsXCIgd29ya3MgYXQgYW55IHNpemUuYCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxldCByID0gbnVsbDtcbiAgICAgIHRyeSB7XG4gICAgICAgIHIgPSByZWR1Y2VDaXJjdWl0KGMsIGFsbCwgbWV0aG9kKTtcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgXCJSZWR1Y3Rpb24gZmFpbGVkOiBcIiArIGUubWVzc2FnZSk7XG4gICAgICB9XG4gICAgICBpZiAocikge1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBtZXRob2QgPT09IFwiYmVzdFwiID8gYCAoJHtyLm1ldGhvZH0pYCA6IFwiXCI7XG4gICAgICAgIE9iamVjdC5rZXlzKHIuY29uc3RzKS5mb3JFYWNoKChvKSA9PiBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCB3cmFwLCBgJHtvfSByZWR1Y2VzIHRvIHRoZSBjb25zdGFudCAke3IuY29uc3RzW29dfWApKTtcbiAgICAgICAgaWYgKHIudmVyaWZpZWQgPT09IFwiRkFJTEVEXCIpIHtcbiAgICAgICAgICBoKFwiZGl2XCIsIFwibGctZXJyb3JcIiwgd3JhcCwgXCJUaGUgcmVkdWNlZCBjaXJjdWl0IGRpZCBub3QgbWF0Y2ggdGhlIG9yaWdpbmFsLCBzbyBpdCBpcyBub3Qgc2hvd24uIFBsZWFzZSByZXBvcnQgdGhpcyBjaXJjdWl0LlwiKTtcbiAgICAgICAgfSBlbHNlIGlmIChyLmNpcmN1aXQgJiYgIShyLm1ldGhvZCA9PT0gXCJzdHJ1Y3R1cmFsXCIgJiYgci5hZnRlci5nYXRlcyA+PSByLmJlZm9yZS5nYXRlcykpIHtcbiAgICAgICAgICBjb25zdCBjaGVjayA9IHIudmVyaWZpZWQgPT09IFwiZXhhY3RcIiA/IFwiY2hlY2tlZCBvbiBhbGwgaW5wdXRzXCIgOiBcImNoZWNrZWQgb24gNDA5NiByYW5kb20gaW5wdXRzXCI7XG4gICAgICAgICAgZGlhZ3JhbXMucHVzaChjcmVhdGVEaWFncmFtKHIuY2lyY3VpdCwgd3JhcCwgT2JqZWN0LmFzc2lnbih7fSwgYmFzZSwge1xuICAgICAgICAgICAgdGl0bGU6IGBSZWR1Y2VkLCAke01FVEhPRF9MQUJFTFtyLm1ldGhvZF19JHtjaG9zZW59OiAke3IuYmVmb3JlLmdhdGVzfSB0byAke3IuYWZ0ZXIuZ2F0ZXN9IGdhdGVzICgke2NoZWNrfSlgLFxuICAgICAgICAgICAgZXhwb3J0TmFtZTogXCJjaXJjdWl0LXJlZHVjZWRcIlxuICAgICAgICAgIH0pKSk7XG4gICAgICAgICAgaWYgKHIuYWZ0ZXIuZ2F0ZXMgPiByLmJlZm9yZS5nYXRlcykgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgJ1RoaXMgZm9ybSBoYXMgbW9yZSBnYXRlcyB0aGFuIHlvdXIgY2lyY3VpdDogdHdvLWxldmVsIGxvZ2ljIGNhbiBiZSBsYXJnZXIgKHBhcml0eS9YT1IgY2lyY3VpdHMgYXJlIHRoZSBjbGFzc2ljIGNhc2UpLiBUcnkgXCJzdHJ1Y3R1cmFsXCIgb3IgXCJiZXN0XCIuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAoci5tZXRob2QgPT09IFwic3RydWN0dXJhbFwiKSB7XG4gICAgICAgICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgYE5vIHN0cnVjdHVyYWwgcmVkdWN0aW9uIGZvdW5kOiAke3IuYmVmb3JlLmdhdGVzfSBnYXRlcyBpcyBhbHJlYWR5IG1pbmltYWwgZm9yIHRoZXNlIHJld3JpdGUgcnVsZXMuYCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgXG4gIGlmIChwYXJ0KFwiZXhwclwiLCBTLnNob3dFeHByKSkge1xuICAgIGNvbnN0IGJveCA9IGgoXCJkaXZcIiwgXCJsZy1leHByXCIsIHdyYXApO1xuICAgIGV4cHJzLmZvckVhY2goKGUpID0+IHtcbiAgICAgIGNvbnN0IHNhbWUgPSBlLnJhdyA9PT0gZS5taW47XG4gICAgICBpZiAoZS5yYXcgJiYgIXNhbWUpIG1hdGgoYCR7bm0oZS5uYW1lKX0gPSAke2UucmF3fWAsIGgoXCJkaXZcIiwgXCJsZy1leHByLXJvd1wiLCBib3gpKTtcbiAgICAgIGlmIChlLm1pbiAhPT0gbnVsbCkge1xuICAgICAgICBjb25zdCByMiA9IGgoXCJkaXZcIiwgXCJsZy1leHByLXJvd1wiLCBib3gpO1xuICAgICAgICBtYXRoKGAke25tKGUubmFtZSl9ID0gJHtlLm1pbn1gLCByMik7XG4gICAgICAgIGlmIChlLnJhdyAmJiAhc2FtZSkgaChcInNwYW5cIiwgXCJsZy1leHByLXRhZ1wiLCByMiwgZS5jb3YuZXhhY3QgPT09IGZhbHNlID8gXCIgc2ltcGxpZmllZCAobmVhci1taW5pbWFsKVwiIDogXCIgc2ltcGxpZmllZFwiKTtcbiAgICAgIH0gZWxzZSBpZiAoIWUucmF3KSB7XG4gICAgICAgIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIGJveCwgYCR7ZS5uYW1lfTogZXhwcmVzc2lvbiB0b28gbG9uZyB0byBkaXNwbGF5YCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgaWYgKCFhbmFseXphYmxlKSBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCBib3gsIGBNb3JlIHRoYW4gJHtBTkFMWVNJU19NQVhfSU5QVVRTfSBpbnB1dHM6IG9ubHkgdGhlIHN0cnVjdHVyYWwgZXhwcmVzc2lvbiBpcyBzaG93bi5gKTtcbiAgICBpZiAodHlwZW9mIGZpbmlzaFJlbmRlck1hdGggPT09IFwiZnVuY3Rpb25cIikgZmluaXNoUmVuZGVyTWF0aCgpO1xuICB9XG4gIFxuICBpZiAoYW5hbHl6YWJsZSAmJiBwYXJ0KFwia21hcFwiLCBTLnNob3dLbWFwKSkge1xuICAgIGNvbnN0IGtiID0gaChcImRpdlwiLCBcImxnLWttYXAtd3JhcFwiLCB3cmFwKTtcbiAgICBrbWFwcyA9IHJlbmRlckttYXBzKGtiLCBjLCBhbGwsIGV4cHJzLCB7IGFwcCwgb25QaWNrOiBwaWNrSW5kZXggfSk7XG4gICAgaWYgKHR5cGVvZiBmaW5pc2hSZW5kZXJNYXRoID09PSBcImZ1bmN0aW9uXCIpIGZpbmlzaFJlbmRlck1hdGgoKTtcbiAgfVxuICBcbiAgY29uc3Qgc2hvd1RhYmxlID0gcGFydChcInRhYmxlXCIsIFMuc2hvd1RhYmxlKTtcbiAgaWYgKGFuYWx5emFibGUgJiYgc2hvd1RhYmxlKSB7XG4gICAgdGFibGUgPSByZW5kZXJUYWJsZSh3cmFwLCBjLCBhbGwsIGNvbXBhY3QpO1xuICAgIHRhYmxlLnRycy5mb3JFYWNoKCh0ciwgaSkgPT4gdHIuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICAgIGNvbnN0IHBhdGNoID0ge307XG4gICAgICBjLmlucHV0cy5mb3JFYWNoKChuKSA9PiB7XG4gICAgICAgIGNvbnN0IHAgPSB0YWJsZS5yb3dzW2ldLnBhdHRlcm5bbl07XG4gICAgICAgIHBhdGNoW25dID0gcCA9PT0gXCJYXCIgPyBpbnB1dFN0YXRlW25dIDogcDtcbiAgICAgIH0pO1xuICAgICAgc2V0SW5wdXRzKHBhdGNoKTtcbiAgICB9KSk7XG4gIH0gZWxzZSBpZiAoIWFuYWx5emFibGUgJiYgc2hvd1RhYmxlKSB7XG4gICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgYFRydXRoIHRhYmxlIGhpZGRlbjogbW9yZSB0aGFuICR7QU5BTFlTSVNfTUFYX0lOUFVUU30gaW5wdXRzICgyXiR7Yy5pbnB1dHMubGVuZ3RofSByb3dzKS4gVGhlIGRpYWdyYW0gaXMgc3RpbGwgaW50ZXJhY3RpdmUuYCk7XG4gIH1cbiAgXG4gIGhpZ2hsaWdodCgpO1xuICBjb25zdCBhY3Rpb25zID0gaChcImRpdlwiLCBcImxnLWFjdGlvbnNcIiwgd3JhcCk7XG4gIGNvbnN0IGJ0biA9IChsYWJlbCwgZm4pID0+IGgoXCJidXR0b25cIiwgXCJcIiwgYWN0aW9ucywgbGFiZWwpLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiBjb3B5KGZuKCkpKTtcbiAgaWYgKHRhYmxlKSBidG4oXCJDb3B5IHRhYmxlIChNYXJrZG93bilcIiwgKCkgPT4gdGFibGVUb01hcmtkb3duKHRhYmxlLmNvbE5hbWVzLCB0YWJsZS5yb3dzLm1hcCgocikgPT4gci5jZWxscykpKTtcbiAgaWYgKGFuYWx5emFibGUpIGJ0bihcIkNvcHkgZXhwcmVzc2lvbnMgKExhVGVYKVwiLCAoKSA9PiB0b0xhdGV4U291cmNlKGV4cHJzKSk7XG4gIGJ0bihcIkNvcHkgZGlhZ3JhbSAoTWVybWFpZClcIiwgKCkgPT4gdG9NZXJtYWlkKGMpKTtcbiAgXG4gIHJldHVybiB7XG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpYWdyYW1zLmZvckVhY2goKGQpID0+IGQuZGlzcG9zZSgpKTtcbiAgICAgIGlmICh0aW1pbmcpIHRpbWluZy5kaXNwb3NlKCk7XG4gICAgfVxuICB9O1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9zaW0uanNcbmltcG9ydCB7IEdBVEVTIH0gZnJvbSBcIi4vZ2F0ZXMuanNcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlKGMsIGlucHV0VmFscykge1xuICBjb25zdCB2ID0gT2JqZWN0LmFzc2lnbih7fSwgaW5wdXRWYWxzKTtcbiAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiB7XG4gICAgdltnLm91dF0gPSArR0FURVNbZy50eXBlXS5mbihnLmlucy5tYXAoKHgpID0+ICEhdlt4XSkpO1xuICB9KTtcbiAgcmV0dXJuIHY7XG59XG5cbi8vIGV4ZXJjaXNlTW9kZTogaWYgdHJ1ZSwgaXQgd2lsbCByYW5kb21seSBzZXQgc29tZSBvdXRwdXRzIHRvIC0xIChEb24ndCBDYXJlKVxuLy8gc28gdGhlIHVzZXIgY2FuIHByYWN0aWNlIGZpbGxpbmcgdGhlbSBpbi5cbmV4cG9ydCBmdW5jdGlvbiB0cnV0aFRhYmxlKGMsIGV4ZXJjaXNlTW9kZSA9IGZhbHNlKSB7XG4gIGNvbnN0IG4gPSBjLmlucHV0cy5sZW5ndGg7XG4gIGNvbnN0IHJvd3MgPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCAxIDw8IG47IGkrKykge1xuICAgIGNvbnN0IGlucyA9IHt9O1xuICAgIGMuaW5wdXRzLmZvckVhY2goKHgsIGspID0+IHtcbiAgICAgIGluc1t4XSA9IGkgPj4gbiAtIDEgLSBrICYgMTtcbiAgICB9KTtcbiAgICBjb25zdCByb3cgPSBldmFsdWF0ZShjLCBpbnMpO1xuICAgIFxuICAgIGlmIChleGVyY2lzZU1vZGUpIHtcbiAgICAgIGMub3V0cHV0cy5mb3JFYWNoKG8gPT4ge1xuICAgICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuMTUpIHJvd1tvXSA9IC0xOyAvLyAxNSUgY2hhbmNlIHRvIGhpZGUgYSBjZWxsXG4gICAgICB9KTtcbiAgICB9XG4gICAgXG4gICAgcm93cy5wdXNoKHJvdyk7XG4gIH1cbiAgcmV0dXJuIHJvd3M7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVTaW0oYywgZ2V0RGVsYXksIG9uQ2hhbmdlLCBvbldvcmspIHtcbiAgY29uc3QgemVybyA9IHt9O1xuICBjLmlucHV0cy5mb3JFYWNoKChuKSA9PiB7XG4gICAgemVyb1tuXSA9IDA7XG4gIH0pO1xuICBjb25zdCB2YWxzID0gZXZhbHVhdGUoYywgemVybyk7XG4gIGNvbnN0IHRpbWVycyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWFwKCk7XG4gIGNvbnN0IGNvbnN1bWVycyA9IHt9O1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgYy5nYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKChuKSA9PiB7XG4gICAgKGNvbnN1bWVyc1tuXSA9IGNvbnN1bWVyc1tuXSB8fCBbXSkucHVzaChnKTtcbiAgfSkpO1xuICBjb25zdCB3b3JrID0gKGcpID0+IHtcbiAgICBpZiAoIWRpc3Bvc2VkICYmIG9uV29yaykgb25Xb3JrKGcpO1xuICB9O1xuICBmdW5jdGlvbiBzZXQoc2lnLCB2KSB7XG4gICAgaWYgKGRpc3Bvc2VkIHx8IHZhbHNbc2lnXSA9PT0gdikgcmV0dXJuO1xuICAgIHZhbHNbc2lnXSA9IHY7XG4gICAgb25DaGFuZ2Uoc2lnLCB2KTtcbiAgICAoY29uc3VtZXJzW3NpZ10gfHwgW10pLmZvckVhY2gocmVldmFsKTtcbiAgfVxuICBmdW5jdGlvbiByZWV2YWwoZykge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9ICtHQVRFU1tnLnR5cGVdLmZuKGcuaW5zLm1hcCgoeCkgPT4gISF2YWxzW3hdKSk7XG4gICAgY29uc3QgcGVuZCA9IHRpbWVycy5nZXQoZyk7XG4gICAgaWYgKHBlbmQpIHtcbiAgICAgIGNsZWFyVGltZW91dChwZW5kLmgpO1xuICAgICAgdGltZXJzLmRlbGV0ZShnKTtcbiAgICB9XG4gICAgaWYgKHRhcmdldCA9PT0gdmFsc1tnLm91dF0pIHtcbiAgICAgIGlmIChwZW5kKSB3b3JrKGcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBkID0gZ2V0RGVsYXkoKTtcbiAgICBpZiAoIShkID4gMCkpIHtcbiAgICAgIHNldChnLm91dCwgdGFyZ2V0KTtcbiAgICAgIGlmIChwZW5kKSB3b3JrKGcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBoMiA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGltZXJzLmRlbGV0ZShnKTtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgICAgc2V0KGcub3V0LCB0YXJnZXQpO1xuICAgICAgd29yayhnKTtcbiAgICB9LCBkICogMWUzKTtcbiAgICB0aW1lcnMuc2V0KGcsIHsgaDogaDIsIHRhcmdldCB9KTtcbiAgICB3b3JrKGcpO1xuICB9XG4gIHJldHVybiB7XG4gICAgdmFscyxcbiAgICBzZXRJbnB1dHMocGF0Y2gpIHtcbiAgICAgIE9iamVjdC5rZXlzKHBhdGNoKS5mb3JFYWNoKChuKSA9PiBzZXQobiwgcGF0Y2hbbl0pKTtcbiAgICB9LFxuICAgIHBlbmRpbmcoKSB7XG4gICAgICByZXR1cm4gdGltZXJzLnNpemU7XG4gICAgfSxcbiAgICB3b3JraW5nKGcpIHtcbiAgICAgIGNvbnN0IHAgPSB0aW1lcnMuZ2V0KGcpO1xuICAgICAgcmV0dXJuIHAgPyBwLnRhcmdldCA6IG51bGw7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgdGltZXJzLmZvckVhY2goKHApID0+IGNsZWFyVGltZW91dChwLmgpKTtcbiAgICAgIHRpbWVycy5jbGVhcigpO1xuICAgIH1cbiAgfTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL2NvcmUvcmVkdWNlLmpzXG5pbXBvcnQgeyBNQVhfR0FURV9GQU5JTiB9IGZyb20gXCIuL2NvbnN0YW50cy5qc1wiO1xuaW1wb3J0IHsgSU5WRVJUSU5HLCBCQVNFLCBJTlZFUlNFIH0gZnJvbSBcIi4vZ2F0ZXMuanNcIjtcbmltcG9ydCB7IGV2YWx1YXRlIH0gZnJvbSBcIi4vc2ltLmpzXCI7XG5pbXBvcnQgeyBzeW50aGVzaXplIH0gZnJvbSBcIi4vc3ludGhlc2l6ZS5qc1wiO1xuaW1wb3J0IHsgYXNzZW1ibGUgfSBmcm9tIFwiLi9wYXJzZXIuanNcIjtcbmV4cG9ydCBjb25zdCBjaXJjdWl0Q29zdCA9IChjKSA9PiAoeyBnYXRlczogYy5nYXRlcy5sZW5ndGgsIHBpbnM6IGMuZ2F0ZXMucmVkdWNlKChhLCBnKSA9PiBhICsgZy5pbnMubGVuZ3RoLCAwKSB9KTtcbmV4cG9ydCBmdW5jdGlvbiByZWR1Y2VTdHJ1Y3R1cmFsKGMpIHtcbiAgbGV0IGdhdGVzID0gYy5nYXRlcy5tYXAoKGcpID0+ICh7IHR5cGU6IGcudHlwZSwgaW5zOiBnLmlucy5zbGljZSgpLCBvdXQ6IGcub3V0LCBsaW5lOiAwIH0pKTtcbiAgY29uc3QgaXNPdXQgPSBuZXcgU2V0KGMub3V0cHV0cyk7XG4gIGNvbnN0IGRydiA9ICgpID0+IHtcbiAgICBjb25zdCBkID0ge307XG4gICAgZ2F0ZXMuZm9yRWFjaCgoZykgPT4ge1xuICAgICAgZFtnLm91dF0gPSBnO1xuICAgIH0pO1xuICAgIHJldHVybiBkO1xuICB9O1xuICBjb25zdCBmYW5vdXQgPSAoKSA9PiB7XG4gICAgY29uc3QgZiA9IHt9O1xuICAgIGdhdGVzLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKHgpID0+IHtcbiAgICAgIGZbeF0gPSAoZlt4XSB8fCAwKSArIDE7XG4gICAgfSkpO1xuICAgIHJldHVybiBmO1xuICB9O1xuICBjb25zdCByZW5hbWUgPSAoZnJvbSwgdG8pID0+IGdhdGVzLmZvckVhY2goKGcpID0+IHtcbiAgICBnLmlucyA9IGcuaW5zLm1hcCgoeCkgPT4geCA9PT0gZnJvbSA/IHRvIDogeCk7XG4gIH0pO1xuICBjb25zdCBsaXZlID0gKGcpID0+IGdhdGVzLmluY2x1ZGVzKGcpO1xuICBmb3IgKGxldCBpdGVyID0gMDsgaXRlciA8IDMwMDsgaXRlcisrKSB7XG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcbiAgICBnYXRlcy5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBjb25zdCBiYXNlID0gQkFTRVtnLnR5cGVdO1xuICAgICAgaWYgKGJhc2UgPT09IFwiQU5EXCIgfHwgYmFzZSA9PT0gXCJPUlwiKSB7XG4gICAgICAgIGNvbnN0IHUgPSBbLi4ubmV3IFNldChnLmlucyldO1xuICAgICAgICBpZiAodS5sZW5ndGggIT09IGcuaW5zLmxlbmd0aCkge1xuICAgICAgICAgIGcuaW5zID0gdTtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZy5pbnMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgZy50eXBlID0gSU5WRVJUSU5HW2cudHlwZV0gPyBcIk5PVFwiIDogXCJCVUZcIjtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChiYXNlID09PSBcIlhPUlwiKSB7XG4gICAgICAgIGNvbnN0IGNudCA9IHt9O1xuICAgICAgICBnLmlucy5mb3JFYWNoKCh4KSA9PiB7XG4gICAgICAgICAgY250W3hdID0gKGNudFt4XSB8fCAwKSArIDE7XG4gICAgICAgIH0pO1xuICAgICAgICBjb25zdCBvZGQgPSBPYmplY3Qua2V5cyhjbnQpLmZpbHRlcigoeCkgPT4gY250W3hdICUgMiA9PT0gMSk7XG4gICAgICAgIGlmIChvZGQubGVuZ3RoID4gMCAmJiBvZGQubGVuZ3RoICE9PSBnLmlucy5sZW5ndGgpIHtcbiAgICAgICAgICBnLmlucyA9IG9kZDtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZy5pbnMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgZy50eXBlID0gZy50eXBlID09PSBcIlhOT1JcIiA/IFwiTk9UXCIgOiBcIkJVRlwiO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gICAgZm9yIChjb25zdCBnIG9mIGdhdGVzLnNsaWNlKCkpIHtcbiAgICAgIGlmIChnLnR5cGUgPT09IFwiQlVGXCIgJiYgIWlzT3V0LmhhcyhnLm91dCkpIHtcbiAgICAgICAgcmVuYW1lKGcub3V0LCBnLmluc1swXSk7XG4gICAgICAgIGdhdGVzID0gZ2F0ZXMuZmlsdGVyKCh4KSA9PiB4ICE9PSBnKTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIHtcbiAgICAgIGNvbnN0IGQgPSBkcnYoKSwgZiA9IGZhbm91dCgpO1xuICAgICAgZm9yIChjb25zdCBnIG9mIGdhdGVzLnNsaWNlKCkpIHtcbiAgICAgICAgaWYgKGcudHlwZSAhPT0gXCJOT1RcIiB8fCAhbGl2ZShnKSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGlubmVyID0gZFtnLmluc1swXV07XG4gICAgICAgIGlmICghaW5uZXIgfHwgIWxpdmUoaW5uZXIpKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGlubmVyLnR5cGUgPT09IFwiTk9UXCIpIHtcbiAgICAgICAgICBnLnR5cGUgPSBcIkJVRlwiO1xuICAgICAgICAgIGcuaW5zID0gW2lubmVyLmluc1swXV07XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKElOVkVSU0VbaW5uZXIudHlwZV0gJiYgIWlzT3V0Lmhhcyhpbm5lci5vdXQpICYmIGZbaW5uZXIub3V0XSA9PT0gMSkge1xuICAgICAgICAgIGcudHlwZSA9IElOVkVSU0VbaW5uZXIudHlwZV07XG4gICAgICAgICAgZy5pbnMgPSBpbm5lci5pbnMuc2xpY2UoKTtcbiAgICAgICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoeCkgPT4geCAhPT0gaW5uZXIpO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHtcbiAgICAgIGNvbnN0IGQgPSBkcnYoKSwgZiA9IGZhbm91dCgpO1xuICAgICAgZm9yIChjb25zdCBnIG9mIGdhdGVzLnNsaWNlKCkpIHtcbiAgICAgICAgY29uc3QgYmFzZSA9IEJBU0VbZy50eXBlXTtcbiAgICAgICAgaWYgKCFiYXNlIHx8ICFsaXZlKGcpKSBjb250aW51ZTtcbiAgICAgICAgbGV0IGFnYWluID0gdHJ1ZTtcbiAgICAgICAgd2hpbGUgKGFnYWluKSB7XG4gICAgICAgICAgYWdhaW4gPSBmYWxzZTtcbiAgICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGcuaW5zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBjb25zdCB4ID0gZy5pbnNbaV0sIGlubmVyID0gZFt4XTtcbiAgICAgICAgICAgIGlmICghaW5uZXIgfHwgIWxpdmUoaW5uZXIpIHx8IGlubmVyID09PSBnIHx8IGlubmVyLnR5cGUgIT09IGJhc2UpIGNvbnRpbnVlO1xuICAgICAgICAgICAgaWYgKGlzT3V0Lmhhcyh4KSB8fCBmW3hdICE9PSAxKSBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IG1lcmdlZCA9IGcuaW5zLnNsaWNlKDAsIGkpLmNvbmNhdChpbm5lci5pbnMsIGcuaW5zLnNsaWNlKGkgKyAxKSk7XG4gICAgICAgICAgICBpZiAobWVyZ2VkLmxlbmd0aCA+IE1BWF9HQVRFX0ZBTklOKSBjb250aW51ZTtcbiAgICAgICAgICAgIGcuaW5zID0gbWVyZ2VkO1xuICAgICAgICAgICAgZ2F0ZXMgPSBnYXRlcy5maWx0ZXIoKHkpID0+IHkgIT09IGlubmVyKTtcbiAgICAgICAgICAgIGZbeF0gPSAwO1xuICAgICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgICBhZ2FpbiA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAge1xuICAgICAgY29uc3QgZCA9IGRydigpLCBmID0gZmFub3V0KCk7XG4gICAgICBmb3IgKGNvbnN0IGcgb2YgZ2F0ZXMuc2xpY2UoKSkge1xuICAgICAgICBjb25zdCBiYXNlID0gQkFTRVtnLnR5cGVdO1xuICAgICAgICBpZiAoYmFzZSAhPT0gXCJBTkRcIiAmJiBiYXNlICE9PSBcIk9SXCIgfHwgIWxpdmUoZykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBkdWFsID0gYmFzZSA9PT0gXCJBTkRcIiA/IFwiT1JcIiA6IFwiQU5EXCI7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZy5pbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBjb25zdCB4ID0gZy5pbnNbaV0sIGlubmVyID0gZFt4XTtcbiAgICAgICAgICBpZiAoIWlubmVyIHx8ICFsaXZlKGlubmVyKSB8fCBpbm5lci50eXBlICE9PSBkdWFsIHx8IGlzT3V0Lmhhcyh4KSB8fCBmW3hdICE9PSAxKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBvdGhlcnMgPSBnLmlucy5maWx0ZXIoKF8sIGspID0+IGsgIT09IGkpO1xuICAgICAgICAgIGlmIChpbm5lci5pbnMuc29tZSgoeSkgPT4gb3RoZXJzLmluY2x1ZGVzKHkpKSkge1xuICAgICAgICAgICAgZy5pbnMgPSBvdGhlcnM7XG4gICAgICAgICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoeSkgPT4geSAhPT0gaW5uZXIpO1xuICAgICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAge1xuICAgICAgY29uc3Qgc2VlbiA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWFwKCk7XG4gICAgICBmb3IgKGNvbnN0IGcgb2YgZ2F0ZXMuc2xpY2UoKSkge1xuICAgICAgICBpZiAoIWxpdmUoZykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBrZXkgPSBnLnR5cGUgKyBcInxcIiArIFsuLi5nLmluc10uc29ydCgpLmpvaW4oXCIsXCIpO1xuICAgICAgICBjb25zdCBwcmV2ID0gc2Vlbi5nZXQoa2V5KTtcbiAgICAgICAgaWYgKCFwcmV2KSB7XG4gICAgICAgICAgc2Vlbi5zZXQoa2V5LCBnKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBsZXQga2VlcCA9IHByZXYsIGRyb3AgPSBnO1xuICAgICAgICBpZiAoaXNPdXQuaGFzKGRyb3Aub3V0KSkge1xuICAgICAgICAgIGlmIChpc091dC5oYXMoa2VlcC5vdXQpKSBjb250aW51ZTtcbiAgICAgICAgICBrZWVwID0gZztcbiAgICAgICAgICBkcm9wID0gcHJldjtcbiAgICAgICAgICBzZWVuLnNldChrZXksIGtlZXApO1xuICAgICAgICB9XG4gICAgICAgIHJlbmFtZShkcm9wLm91dCwga2VlcC5vdXQpO1xuICAgICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoeSkgPT4geSAhPT0gZHJvcCk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICB7XG4gICAgICBjb25zdCBmID0gZmFub3V0KCksIG4wID0gZ2F0ZXMubGVuZ3RoO1xuICAgICAgZ2F0ZXMgPSBnYXRlcy5maWx0ZXIoKGcpID0+IGlzT3V0LmhhcyhnLm91dCkgfHwgZltnLm91dF0pO1xuICAgICAgaWYgKGdhdGVzLmxlbmd0aCAhPT0gbjApIGNoYW5nZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoIWNoYW5nZWQpIGJyZWFrO1xuICB9XG4gIHJldHVybiBhc3NlbWJsZShnYXRlcywgYy5pbnB1dHMpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHZlcmlmeUVxdWl2YWxlbnQoYywgY2lyY3VpdCwgY29uc3RzLCBhbGwpIHtcbiAgY29uc3RzID0gY29uc3RzIHx8IHt9O1xuICBjb25zdCBjaGVjayA9IChpbnMsIHJlZikgPT4ge1xuICAgIGNvbnN0IHYgPSBjaXJjdWl0ID8gZXZhbHVhdGUoY2lyY3VpdCwgaW5zKSA6IHt9O1xuICAgIHJldHVybiBjLm91dHB1dHMuZXZlcnkoKG8pID0+IChvIGluIGNvbnN0cyA/IGNvbnN0c1tvXSA6IHZbb10pID09PSByZWZbb10pO1xuICB9O1xuICBpZiAoYWxsKSB7XG4gICAgcmV0dXJuIGFsbC5ldmVyeSgocm93KSA9PiB7XG4gICAgICBjb25zdCBpbnMgPSB7fTtcbiAgICAgIGMuaW5wdXRzLmZvckVhY2goKHgpID0+IHtcbiAgICAgICAgaW5zW3hdID0gcm93W3hdO1xuICAgICAgfSk7XG4gICAgICByZXR1cm4gY2hlY2soaW5zLCByb3cpO1xuICAgIH0pID8gXCJleGFjdFwiIDogXCJGQUlMRURcIjtcbiAgfVxuICBsZXQgc2VlZCA9IDEyMzQ1Njc7XG4gIGNvbnN0IHJuZCA9ICgpID0+IChzZWVkID0gTWF0aC5pbXVsKHNlZWQsIDE2NjQ1MjUpICsgMTAxMzkwNDIyMyA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICBmb3IgKGxldCBrID0gMDsgayA8IDQwOTY7IGsrKykge1xuICAgIGNvbnN0IGlucyA9IHt9O1xuICAgIGMuaW5wdXRzLmZvckVhY2goKHgpID0+IHtcbiAgICAgIGluc1t4XSA9IHJuZCgpIDwgMC41ID8gMCA6IDE7XG4gICAgfSk7XG4gICAgaWYgKCFjaGVjayhpbnMsIGV2YWx1YXRlKGMsIGlucykpKSByZXR1cm4gXCJGQUlMRURcIjtcbiAgfVxuICByZXR1cm4gXCJzYW1wbGVkXCI7XG59XG5leHBvcnQgZnVuY3Rpb24gcmVkdWNlQ2lyY3VpdChjLCBhbGwsIG1ldGhvZCkge1xuICBjb25zdCBjYW5kcyA9IFtdO1xuICBjb25zdCBhZGQgPSAobSkgPT4ge1xuICAgIGNvbnN0IHIgPSBtID09PSBcInN0cnVjdHVyYWxcIiA/IHsgY2lyY3VpdDogcmVkdWNlU3RydWN0dXJhbChjKSwgY29uc3RzOiB7fSB9IDogc3ludGhlc2l6ZShjLCBhbGwsIG0pO1xuICAgIHIubWV0aG9kID0gbTtcbiAgICByLmFmdGVyID0gci5jaXJjdWl0ID8gY2lyY3VpdENvc3Qoci5jaXJjdWl0KSA6IHsgZ2F0ZXM6IDAsIHBpbnM6IDAgfTtcbiAgICBjYW5kcy5wdXNoKHIpO1xuICB9O1xuICBpZiAobWV0aG9kID09PSBcImJlc3RcIikge1xuICAgIGFkZChcInN0cnVjdHVyYWxcIik7XG4gICAgaWYgKGFsbCkgW1wic29wXCIsIFwicG9zXCIsIFwibmFuZFwiLCBcIm5vclwiXS5mb3JFYWNoKGFkZCk7XG4gIH0gZWxzZSBhZGQobWV0aG9kKTtcbiAgY2FuZHMuc29ydCgoYSwgYikgPT4gYS5hZnRlci5nYXRlcyAtIGIuYWZ0ZXIuZ2F0ZXMgfHwgYS5hZnRlci5waW5zIC0gYi5hZnRlci5waW5zKTtcbiAgY29uc3QgYmVzdCA9IGNhbmRzWzBdO1xuICBiZXN0LmJlZm9yZSA9IGNpcmN1aXRDb3N0KGMpO1xuICBiZXN0LnZlcmlmaWVkID0gdmVyaWZ5RXF1aXZhbGVudChjLCBiZXN0LmNpcmN1aXQsIGJlc3QuY29uc3RzLCBhbGwpO1xuICByZXR1cm4gYmVzdDtcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9kb20uanNcbmltcG9ydCAqIGFzIGltcG9ydF9vYnNpZGlhbjQgZnJvbSBcIm9ic2lkaWFuXCI7XG5leHBvcnQgY29uc3QgU1ZHTlMgPSBcImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI7XG5leHBvcnQgZnVuY3Rpb24gaCh0YWcsIGNscywgcGFyZW50LCB0ZXh0KSB7XG4gIGNvbnN0IGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KHRhZyk7XG4gIGlmIChjbHMpIGUuY2xhc3NOYW1lID0gY2xzO1xuICBpZiAodGV4dCAhPT0gdm9pZCAwKSBlLnRleHRDb250ZW50ID0gdGV4dDtcbiAgaWYgKHBhcmVudCkgcGFyZW50LmFwcGVuZENoaWxkKGUpO1xuICByZXR1cm4gZTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzKHRhZywgYXR0cnMsIHBhcmVudCwgdGV4dCkge1xuICBjb25zdCBlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKFNWR05TLCB0YWcpO1xuICBmb3IgKGNvbnN0IGsgaW4gYXR0cnMpIGUuc2V0QXR0cmlidXRlKGssIGF0dHJzW2tdKTtcbiAgaWYgKHRleHQgIT09IHZvaWQgMCkgZS50ZXh0Q29udGVudCA9IHRleHQ7XG4gIGlmIChwYXJlbnQpIHBhcmVudC5hcHBlbmRDaGlsZChlKTtcbiAgcmV0dXJuIGU7XG59XG5leHBvcnQgZnVuY3Rpb24gY2xpY2thYmxlKGVsLCBvbkFjdGl2YXRlKSB7XG4gIGVsLnNldEF0dHJpYnV0ZShcInRhYmluZGV4XCIsIFwiMFwiKTtcbiAgZWwuc2V0QXR0cmlidXRlKFwicm9sZVwiLCBcImJ1dHRvblwiKTtcbiAgZWwuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIG9uQWN0aXZhdGUpO1xuICBlbC5hZGRFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCAoZXZ0KSA9PiB7XG4gICAgaWYgKGV2dC5rZXkgPT09IFwiRW50ZXJcIiB8fCBldnQua2V5ID09PSBcIiBcIikge1xuICAgICAgZXZ0LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBvbkFjdGl2YXRlKGV2dCk7XG4gICAgfVxuICB9KTtcbiAgcmV0dXJuIGVsO1xufVxuZXhwb3J0IGNvbnN0IGxhdGVyID0gKGZuKSA9PiB0eXBlb2YgcmVxdWVzdEFuaW1hdGlvbkZyYW1lID09PSBcImZ1bmN0aW9uXCIgPyByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoZm4pIDogc2V0VGltZW91dChmbiwgMCk7XG5leHBvcnQgZnVuY3Rpb24gbWF0aChsYXRleCwgcGFyZW50KSB7XG4gIGlmICh0eXBlb2YgaW1wb3J0X29ic2lkaWFuNC5yZW5kZXJNYXRoID09PSBcImZ1bmN0aW9uXCIpIHBhcmVudC5hcHBlbmRDaGlsZCgoMCwgaW1wb3J0X29ic2lkaWFuNC5yZW5kZXJNYXRoKShsYXRleCwgZmFsc2UpKTtcbiAgZWxzZSBwYXJlbnQuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUobGF0ZXgpKTtcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9jb3B5LmpzXG5pbXBvcnQgeyBOb3RpY2UgfSBmcm9tIFwib2JzaWRpYW5cIjtcbmltcG9ydCB7IG5tIH0gZnJvbSBcIi4uL2NvcmUvbGF0ZXguanNcIjtcbmltcG9ydCAqIGFzIGltcG9ydF9vYnNpZGlhbjMgZnJvbSBcIm9ic2lkaWFuXCI7XG5leHBvcnQgZnVuY3Rpb24gdG9MYXRleFNvdXJjZShleHBycykge1xuICByZXR1cm4gZXhwcnMubWFwKChlKSA9PiB7XG4gICAgY29uc3QgbGluZXMgPSBbXTtcbiAgICBpZiAoZS5yYXcgJiYgZS5yYXcgIT09IGUubWluKSBsaW5lcy5wdXNoKGAkJCR7bm0oZS5uYW1lKX0gPSAke2UucmF3fSQkYCk7XG4gICAgaWYgKGUubWluICE9PSBudWxsKSBsaW5lcy5wdXNoKGAkJCR7bm0oZS5uYW1lKX0gPSAke2UubWlufSQkYCk7XG4gICAgcmV0dXJuIGxpbmVzLmpvaW4oXCJcXG5cIik7XG4gIH0pLmpvaW4oXCJcXG5cIik7XG59XG5leHBvcnQgZnVuY3Rpb24gdG9NZXJtYWlkKGMpIHtcbiAgY29uc3QgaWQgPSB7fTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4ge1xuICAgIGlkW25dID0gXCJpbl9cIiArIG47XG4gIH0pO1xuICBjLm9yZGVyLmZvckVhY2goKGcsIGkpID0+IHtcbiAgICBpZFtnLm91dF0gPSBcImdcIiArIChpICsgMSk7XG4gIH0pO1xuICBjb25zdCBvdXQgPSBbXCJmbG93Y2hhcnQgTFJcIl07XG4gIGMuaW5wdXRzLmZvckVhY2goKG4pID0+IG91dC5wdXNoKGAgICR7aWRbbl19KFske259XSlgKSk7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4gb3V0LnB1c2goYCAgJHtpZFtnLm91dF19WyR7Zy50eXBlfV1gKSk7XG4gIGMub3V0cHV0cy5mb3JFYWNoKChuKSA9PiBvdXQucHVzaChgICBvdXRfJHtufShbJHtufV0pYCkpO1xuICBjLm9yZGVyLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKG4pID0+IG91dC5wdXNoKGMuZHJpdmVyW25dID8gYCAgJHtpZFtuXX0gLS0+fCR7bn18ICR7aWRbZy5vdXRdfWAgOiBgICAke2lkW25dfSAtLT4gJHtpZFtnLm91dF19YCkpKTtcbiAgYy5vdXRwdXRzLmZvckVhY2goKG4pID0+IG91dC5wdXNoKGAgICR7aWRbbl19IC0tPiBvdXRfJHtufWApKTtcbiAgcmV0dXJuIFwiYGBgbWVybWFpZFxcblwiICsgb3V0LmpvaW4oXCJcXG5cIikgKyBcIlxcbmBgYFwiO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGNvcHkodGV4dCkge1xuICBjb25zdCBkb25lID0gKCkgPT4gbmV3IGltcG9ydF9vYnNpZGlhbjMuTm90aWNlKFwiQ29waWVkIHRvIGNsaXBib2FyZFwiKTtcbiAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09IFwidW5kZWZpbmVkXCIgJiYgbmF2aWdhdG9yLmNsaXBib2FyZCkgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQodGV4dCkudGhlbihkb25lKTtcbiAgZWxzZSBkb25lKCk7XG59XG5cbiIsICJpbXBvcnQgeyBoIH0gZnJvbSBcIi4vZG9tLmpzXCI7XG5pbXBvcnQgeyBjb3B5IH0gZnJvbSBcIi4vY29weS5qc1wiO1xuaW1wb3J0IHsgcmVuZGVyQmxvY2sgfSBmcm9tIFwiLi9ibG9jay5qc1wiO1xuXG52YXIgSEFMRl9BRERFUiA9IFwiKGEsYikgWE9SIChzdW0pXFxuKGEsYikgQU5EIChjYXJyeSlcIjtcbnZhciBIRUxQID0gW1xuICB7IHRpdGxlOiBcIkdhdGVzXCIsIG5vdGU6IFwiT25lIGdhdGUgcGVyIGxpbmU6IChpbnB1dHMpIEdBVEUgKG91dHB1dCkuIFVwIHRvIDYgaW5wdXRzIHBlciBnYXRlLlwiLCBpdGVtczogW1xuICAgIFtcIkFORFwiLCBcIk91dHB1dCBpcyAxIG9ubHkgd2hlbiBldmVyeSBpbnB1dCBpcyAxLlwiLCBcIihhLGIpIEFORCAoeSlcIl0sXG4gICAgW1wiT1JcIiwgXCJPdXRwdXQgaXMgMSB3aGVuIGF0IGxlYXN0IG9uZSBpbnB1dCBpcyAxLlwiLCBcIihhLGIpIE9SICh5KVwiXSxcbiAgICBbXCJOQU5EXCIsIFwiQU5EIGZvbGxvd2VkIGJ5IE5PVC5cIiwgXCIoYSxiKSBOQU5EICh5KVwiXSxcbiAgICBbXCJOT1JcIiwgXCJPUiBmb2xsb3dlZCBieSBOT1QuXCIsIFwiKGEsYikgTk9SICh5KVwiXSxcbiAgICBbXCJYT1JcIiwgXCJPdXRwdXQgaXMgMSB3aGVuIGFuIG9kZCBudW1iZXIgb2YgaW5wdXRzIGFyZSAxLlwiLCBcIihhLGIpIFhPUiAoeSlcIl0sXG4gICAgW1wiWE5PUlwiLCBcIk91dHB1dCBpcyAxIHdoZW4gYW4gZXZlbiBudW1iZXIgb2YgaW5wdXRzIGFyZSAxLlwiLCBcIihhLGIpIFhOT1IgKHkpXCJdLFxuICAgIFtcIk5PVFwiLCBcIkludmVydHMgaXRzIHNpbmdsZSBpbnB1dC5cIiwgXCIoYSkgTk9UICh5KVwiXSxcbiAgICBbXCJCVUZcIiwgXCJDb3BpZXMgaXRzIHNpbmdsZSBpbnB1dCAoYSBidWZmZXIpLlwiLCBcIihhKSBCVUYgKHkpXCJdLFxuICAgIFtcIk1VWFwiLCBcIk11bHRpcGxleGVyLiBTZWxlY3RzIG9uZSBvZiB0aGUgZGF0YSBpbnB1dHMgYmFzZWQgb24gdGhlIHNlbGVjdG9yIGJpdHMuIChEYXRhIGlucHV0cywgdGhlbiBTZWxlY3RvciBiaXRzKS5cIiwgXCIoYSwgYiwgc2VsKSBNVVggKHkpXCJdXG4gIF0gfSxcbiAgeyB0aXRsZTogXCJXcml0aW5nIGNpcmN1aXRzXCIsIGl0ZW1zOiBbXG4gICAgW1wiU2V2ZXJhbCBnYXRlc1wiLCBcIlNpZ25hbHMgbm8gZ2F0ZSBkcml2ZXMgYXJlIHRoZSBpbnB1dHMuIFNpZ25hbHMgbm90aGluZyB1c2VzIGFyZSB0aGUgb3V0cHV0cy4gTmFtZXMgbWF5IGNvbnRhaW4gbGV0dGVycywgZGlnaXRzIGFuZCBfLlwiLCBIQUxGX0FEREVSXSxcbiAgICBbXCJXaWRlIGdhdGVzXCIsIFwiR2F0ZXMgY2FuIHRha2UgMiB0byA2IGlucHV0cy5cIiwgXCIoYSxiLGMsZCkgQU5EICh5KVwiXSxcbiAgICBbXCJQcm9ncmFtbWFibGUgTVVYXCIsIFwiWW91IGNhbiBkZWZpbmUgYSBjdXN0b20gTVVYIHVzaW5nIGEgcG93ZXIgb2YgMiBvcGVyYXRpb25zICgyLCA0LCA4KS4gVGhlIHNlbGVjdG9yIGJpdHMgY2hvb3NlIHdoaWNoIG9wZXJhdGlvbiB0byBhcHBseSB0byB0aGUgZGF0YSBpbnB1dHMgKGEsIGIpLlwiLCBcIkFsdU11eCA9IE1VWChhbmQsIG9yLCB4b3IsIG5hbmQpXFxuKGEsIGIsIHMwLCBzMSkgQWx1TXV4ICh5KVwiXSxcbiAgICBbXCJDb21tZW50c1wiLCBcIkV2ZXJ5dGhpbmcgYWZ0ZXIgIyBvciAvLyBpcyBpZ25vcmVkLlwiLCBcIihhLGIpIEFORCAoeSkgICMgYSBjb21tZW50XFxuLy8gYW5vdGhlciBjb21tZW50XCJdXG4gIF0gfSxcbiAgeyB0aXRsZTogXCJEaXJlY3RpdmVzIChmaXJzdCBsaW5lcyBvZiBhIGJsb2NrKVwiLCBpdGVtczogW1xuICAgIFtcIkBoZWxwXCIsIFwiU2hvd3MgdGhpcyByZWZlcmVuY2UgYWJvdmUgdGhlIGNpcmN1aXQuXCIsIFwiQGhpZGUgdGFibGVcXG4oYSxiKSBBTkQgKHkpXCJdLFxuICAgIFtcIkBoaWRlIC8gQHNob3dcIiwgXCJIaWRlIG9yIHNob3c6IHRhYmxlLCBleHByLCBkaWFncmFtLCBrbWFwLCB0aW1pbmcuXCIsIFwiQGhpZGUgdGFibGVcXG5Ac2hvdyBrbWFwXFxuKGEsYixjKSBPUiAoeSlcIl0sXG4gICAgW1wiQHNpbXBsaWZ5IC8gQHJlZHVjZVwiLCBcIkRyYXdzIGEgcmVkdWNlZCBjaXJjdWl0IGFuZCBjaGVja3MgaXQgaXMgZXF1aXZhbGVudC4gTWV0aG9kczogc3RydWN0dXJhbCwgYmVzdCwgc29wLCBwb3MsIG5hbmQsIG5vciwgb2ZmLlwiLCBcIkBzaW1wbGlmeSBzdHJ1Y3R1cmFsXFxuKGEpIE5PVCAobjEpXFxuKG4xKSBOT1QgKG4yKVxcbihuMixiKSBBTkQgKHkpXCJdLFxuICAgIFtcIkBzaW1wbGlmeSBuYW5kXCIsIFwiUmVidWlsZHMgdGhlIGZ1bmN0aW9uIGFzIE5BTkQtTkFORCBmcm9tIHRoZSBtaW5pbWFsIGNvdmVyIChjYW4gYmUgbGFyZ2VyIHRoYW4gdGhlIG9yaWdpbmFsKS5cIiwgXCJAc2ltcGxpZnkgbmFuZFxcbihhLGIpIEFORCAoeClcXG4oYixjKSBBTkQgKHkxKVxcbih4LHkxKSBPUiAoeSlcIl0sXG4gICAgW1wiQGJ1YmJsZXNcIiwgXCJCdWJibGUgcHVzaGluZzogZ2F0ZXMgYXJlIGRyYXduIHdpdGggdGhlaXIgRGUgTW9yZ2FuIHN5bWJvbCBzbyBidWJibGVzIG1hdGNoLiBDbGljayBhIGdhdGUgdG8gZmxpcCBpdCBieSBoYW5kLlwiLCBcIkBidWJibGVzXFxuKGEsYikgTkFORCAocClcXG4oYyxkKSBOQU5EIChxKVxcbihwLHEpIE5BTkQgKHkpXCJdLFxuICAgIFtcIkBjb21wYWN0XCIsIFwiTWVyZ2VzIHRydXRoLXRhYmxlIHJvd3MgdGhhdCBkbyBub3QgZGVwZW5kIG9uIHNvbWUgaW5wdXRzIChzaG93biBhcyBYKS5cIiwgXCJAY29tcGFjdFxcbihhLGIpIEFORCAoeClcXG4oeCxjKSBPUiAoeSlcIl0sXG4gICAgW1wiQGRlbGF5XCIsICdTZWNvbmRzIG9mIGRlbGF5IHBlciBnYXRlICgwIHRvIDMwKSwgXCJyYW5kb21cIiAoMCB0byA1IHMpLCBvciBvZmYuJywgXCJAZGVsYXkgMC41XFxuKGEsYikgQU5EIChjKVxcbihjKSBOT1QgKHkpXCJdLFxuICAgIFtcIkB0aW1pbmctZ3JhcGhcIiwgXCJEZWxheXMgb24sIHdpdGggdGhlIHRpbWluZyBncmFwaCAod2F2ZWZvcm1zKS5cIiwgXCJAdGltaW5nLWdyYXBoXFxuQGRlbGF5IDAuNVxcbihhLGIpIEFORCAoYylcXG4oYyxiKSBYT1IgKHkpXCJdLFxuICAgIFtcIkB0aW1pbmctYW5pbWF0aW9uXCIsIFwiRGVsYXlzIG9uLCB3aXRoIGJpdHMgdHJhdmVsbGluZyBhbG9uZyB0aGUgd2lyZXMgYW5kIGdhdGUgbGFtcHMgKGdyZWVuID0gMSwgcmVkL29yYW5nZSA9IDApLlwiLCBcIkB0aW1pbmctYW5pbWF0aW9uXFxuQGRlbGF5IDFcXG4oYSxiKSBBTkQgKGMpXFxuKGMsYikgWE9SICh5KVwiXSxcbiAgICBbXCJAdGltaW5nLWJvdGhcIiwgXCJHcmFwaCBhbmQgYW5pbWF0aW9uIHRvZ2V0aGVyLlwiLCBcIkB0aW1pbmctYm90aFxcbkBkZWxheSAxXFxuKGEsYikgQU5EIChjKVxcbihjLGIpIFhPUiAoeSlcIl1cbiAgXSB9LFxuICB7IHRpdGxlOiBcIlRoaW5ncyB5b3UgY2FuIGNsaWNrXCIsIGl0ZW1zOiBbXG4gICAgW1wiSW5wdXQgYm94ZXNcIiwgXCJDbGljayBhIGJveCBvbiB0aGUgbGVmdCBvZiB0aGUgZGlhZ3JhbSB0byBmbGlwIHRoYXQgaW5wdXQgYmV0d2VlbiAwIGFuZCAxLlwiLCBudWxsXSxcbiAgICBbXCJUcnV0aC10YWJsZSByb3dzXCIsIFwiQ2xpY2sgYSByb3cgdG8gc2V0IHRoZSBpbnB1dHMgdG8gdGhhdCByb3cuIFRoZSBhY3RpdmUgcm93IGlzIGhpZ2hsaWdodGVkLlwiLCBudWxsXSxcbiAgICBbXCJLYXJuYXVnaCBjZWxsc1wiLCBcIkNsaWNrIGEgY2VsbCB0byBzZXQgdGhlIGlucHV0cyB0byB0aGF0IGNlbGwuIENvbG91cmVkIG91dGxpbmVzIGFyZSB0aGUgZ3JvdXBzOyBvdXRsaW5lcyB0aGF0IHN0b3AgYXQgYW4gZWRnZSB3cmFwIGFyb3VuZC5cIiwgbnVsbF0sXG4gICAgW1wiR2F0ZXMgaW4gQGJ1YmJsZXMgdmlld1wiLCAnQ2xpY2sgYSBnYXRlIHRvIGZsaXAgaXQgYmV0d2VlbiBpdHMgdHdvIERlIE1vcmdhbiBzeW1ib2xzLiBcInJlc2V0XCIgcmVzdG9yZXMgdGhlIGF1dG9tYXRpYyBsYXlvdXQuJywgbnVsbF0sXG4gICAgW1wiZXhwb3J0XCIsIFwiT24gZXZlcnkgZmlndXJlOiBzYXZlIGFzIFBORyBvciBTVkcgaW4geW91ciB2YXVsdCwgb3IgY29weSB0aGUgUE5HLlwiLCBudWxsXSxcbiAgICBbXCJDb3B5IGJ1dHRvbnNcIiwgXCJDb3B5IHRoZSB0cnV0aCB0YWJsZSAoTWFya2Rvd24pLCB0aGUgZXhwcmVzc2lvbnMgKExhVGVYKSBvciB0aGUgY2lyY3VpdCAoTWVybWFpZCkuXCIsIG51bGxdXG4gIF0gfSxcbiAgeyB0aXRsZTogXCJDb21tYW5kcyAoQ3RybC9DbWQgKyBQKVwiLCBpdGVtczogW1xuICAgIFtcIkxvZ2ljIEdyYXBoOiBJbnNlcnQgbG9naWMgYmxvY2tcIiwgXCJJbnNlcnRzIGFuIGV4YW1wbGUgYmxvY2suXCIsIG51bGxdLFxuICAgIFtcIkxvZ2ljIEdyYXBoOiBJbnNlcnQgbG9naWMgYmxvY2sgZnJvbSB0ZW1wbGF0ZVx1MjAyNlwiLCBcIkhhbGYgYWRkZXIsIGZ1bGwgYWRkZXIsIG11bHRpcGxleGVyLCBkZWNvZGVyLCBtYWpvcml0eSwgcGFyaXR5LCBYT1IgZnJvbSBOQU5ELlwiLCBudWxsXSxcbiAgICBbXCJMb2dpYyBHcmFwaDogV3JhcCBzZWxlY3Rpb24gaW4gbG9naWMgYmxvY2tcIiwgXCJUdXJucyB0aGUgc2VsZWN0ZWQgdGV4dCBpbnRvIGEgYmxvY2suXCIsIG51bGxdLFxuICAgIFtcIkxvZ2ljIEdyYXBoOiBJbnNlcnQgZ2F0ZSBsaW5lIC8gZGlyZWN0aXZlXCIsIFwiT25lIGNvbW1hbmQgZm9yIGVhY2ggZ2F0ZSB0eXBlIGFuZCB0aGUgY29tbW9uIGRpcmVjdGl2ZXMuXCIsIG51bGxdLFxuICAgIFtcIkltYWdlIEltcG9ydCBleHRlbnNpb25cIiwgJ09wdGlvbmFsIGV4dGVuc2lvbjogXCJJbXBvcnQgY2lyY3VpdCBmcm9tIGltYWdlXCIuJywgbnVsbF1cbiAgXSB9LFxuICB7IHRpdGxlOiBcIlNldHRpbmdzXCIsIGl0ZW1zOiBbXG4gICAgW1wiTGltaXRzXCIsIFwiTWF4IGlucHV0cyAodXAgdG8gMzIpLCBtYXggZ2F0ZXMgKHVwIHRvIDI1NiksIGFuZCBtYXggTVVYIGlucHV0cyAodXAgdG8gMTYpLiBUcnV0aCB0YWJsZXMsIEthcm5hdWdoIG1hcHMgYW5kIHNpbXBsaWZpY2F0aW9uIHdvcmsgdXAgdG8gMTIgaW5wdXRzLlwiLCBudWxsXSxcbiAgICBbXCJEaXNwbGF5XCIsIFwiU2hvdyB0YWJsZSAvIGV4cHJlc3Npb25zIC8gS2FybmF1Z2ggbWFwcyBieSBkZWZhdWx0LCBjb21wYWN0IHRhYmxlLCBidWJibGUgcHVzaGluZy5cIiwgbnVsbF0sXG4gICAgW1wiVGltaW5nXCIsIFwiR2F0ZSBkZWxheSBhbmQgdGhlIGRlZmF1bHQgdGltaW5nIHZpZXcgKGdyYXBoLCBhbmltYXRpb24gb3IgYm90aCkuXCIsIG51bGxdLFxuICAgIFtcIkdyYXBoaWMgdmFsdWVzXCIsIFwiSG9yaXpvbnRhbCBzcGFjaW5nIGluIHB4IG9yICUgb2YgdGhlIHBhZ2Ugd2lkdGgsIHZlcnRpY2FsIHNwYWNpbmcgaW4gcHguXCIsIG51bGxdLFxuICAgIFtcIkV4cGVyaW1lbnRhbFwiLCBcIkFsd2F5cyBkcmF3IGEgcmVkdWNlZCBjaXJjdWl0LCBhbmQgY2hvb3NlIHRoZSBtZXRob2QuXCIsIG51bGxdXG4gIF0gfVxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlckhlbHAocGFyZW50LCBwbHVnaW4pIHtcbiAgY29uc3Qgem9uZSA9IGgoXCJkaXZcIiwgXCJsZy1oZWxwXCIsIHBhcmVudCk7XG4gIGgoXCJkaXZcIiwgXCJsZy1oZWxwLXRpdGxlXCIsIHpvbmUsIFwiTG9naWMgR3JhcGggcmVmZXJlbmNlXCIpO1xuICBIRUxQLmZvckVhY2goKHNlYykgPT4ge1xuICAgIGNvbnN0IGJveCA9IGgoXCJkaXZcIiwgXCJsZy1oZWxwLXNlY1wiLCB6b25lKTtcbiAgICBoKFwiZGl2XCIsIFwibGctdGl0bGVcIiwgYm94LCBzZWMudGl0bGUpO1xuICAgIGlmIChzZWMubm90ZSkgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgYm94LCBzZWMubm90ZSk7XG4gICAgc2VjLml0ZW1zLmZvckVhY2goKFtuYW1lLCBkZXNjLCBleGFtcGxlXSkgPT4ge1xuICAgICAgaWYgKCFleGFtcGxlKSB7XG4gICAgICAgIGNvbnN0IHJvdyA9IGgoXCJkaXZcIiwgXCJsZy1oZWxwLXJvd1wiLCBib3gpO1xuICAgICAgICBoKFwiYlwiLCBcIlwiLCByb3csIG5hbWUpO1xuICAgICAgICBoKFwic3BhblwiLCBcIlwiLCByb3csIFwiIC0gXCIgKyBkZXNjKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgZGV0ID0gaChcImRldGFpbHNcIiwgXCJsZy1oZWxwLWl0ZW1cIiwgYm94KTtcbiAgICAgIGNvbnN0IHN1bSA9IGgoXCJzdW1tYXJ5XCIsIFwiXCIsIGRldCk7XG4gICAgICBoKFwiYlwiLCBcIlwiLCBzdW0sIG5hbWUpO1xuICAgICAgaChcInNwYW5cIiwgXCJcIiwgc3VtLCBcIiAtIFwiICsgZGVzYyk7XG4gICAgICBsZXQgZG9uZSA9IGZhbHNlO1xuICAgICAgZGV0LmFkZEV2ZW50TGlzdGVuZXIoXCJ0b2dnbGVcIiwgKCkgPT4ge1xuICAgICAgICBpZiAoIWRldC5vcGVuIHx8IGRvbmUpIHJldHVybjtcbiAgICAgICAgZG9uZSA9IHRydWU7XG4gICAgICAgIGgoXCJwcmVcIiwgXCJsZy1oZWxwLWNvZGVcIiwgZGV0LCBleGFtcGxlKTtcbiAgICAgICAgaChcImJ1dHRvblwiLCBcImxnLXNtYWxsXCIsIGRldCwgXCJjb3B5IGV4YW1wbGVcIikuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IGNvcHkoXCJgYGBsb2dpY1xcblwiICsgZXhhbXBsZSArIFwiXFxuYGBgXCIpKTtcbiAgICAgICAgcmVuZGVyQmxvY2soZXhhbXBsZSwgaChcImRpdlwiLCBcImxnLWhlbHAtbGl2ZVwiLCBkZXQpLCBwbHVnaW4pO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH0pO1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9idWJibGVzLmpzXG5pbXBvcnQgeyBHQVRFUyB9IGZyb20gXCIuL2dhdGVzLmpzXCI7XG5leHBvcnQgY29uc3QgRFVBTF9TSEFQRSA9IHsgQU5EOiBcIk9SXCIsIE9SOiBcIkFORFwiLCBCVUY6IFwiQlVGXCIsIFhPUjogXCJYT1JcIiB9O1xuZXhwb3J0IGNvbnN0IGJhc2VSZXAgPSAoZykgPT4ge1xuICBjb25zdCBzcCA9IEdBVEVTW2cudHlwZV07XG4gIHJldHVybiB7IHNoYXBlOiBzcC5zaGFwZSwgb3V0OiArc3AuaW52LCBpbnM6IGcuaW5zLm1hcCgoKSA9PiAwKSwgZml4ZWQ6IHNwLnNoYXBlID09PSBcIlhPUlwiIH07XG59O1xuZXhwb3J0IGNvbnN0IGZsaXBSZXAgPSAocikgPT4ge1xuICByLnNoYXBlID0gRFVBTF9TSEFQRVtyLnNoYXBlXTtcbiAgci5vdXQgXj0gMTtcbiAgci5pbnMgPSByLmlucy5tYXAoKGIpID0+IGIgXiAxKTtcbn07XG5leHBvcnQgZnVuY3Rpb24gYnViYmxlRm9ybXMoYywgZmxpcHMpIHtcbiAgY29uc3QgcmVwcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgTWFwKCk7XG4gIGMuZ2F0ZXMuZm9yRWFjaCgoZykgPT4gcmVwcy5zZXQoZywgYmFzZVJlcChnKSkpO1xuICBjb25zdCBjb25zID0ge307XG4gIGMuZ2F0ZXMuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgobiwgaSkgPT4ge1xuICAgIChjb25zW25dID0gY29uc1tuXSB8fCBbXSkucHVzaChbZywgaV0pO1xuICB9KSk7XG4gIGZvciAobGV0IGsgPSBjLm9yZGVyLmxlbmd0aCAtIDE7IGsgPj0gMDsgay0tKSB7XG4gICAgY29uc3QgZyA9IGMub3JkZXJba10sIHIgPSByZXBzLmdldChnKTtcbiAgICBpZiAoci5maXhlZCkgY29udGludWU7XG4gICAgY29uc3QgbGlzdCA9IGNvbnNbZy5vdXRdIHx8IFtdO1xuICAgIGxldCBvbmVzID0gMDtcbiAgICBsaXN0LmZvckVhY2goKFtjZywgaV0pID0+IHtcbiAgICAgIG9uZXMgKz0gcmVwcy5nZXQoY2cpLmluc1tpXTtcbiAgICB9KTtcbiAgICBjb25zdCB3YW50ID0gbGlzdC5sZW5ndGggJiYgb25lcyAqIDIgPiBsaXN0Lmxlbmd0aCA/IDEgOiAwO1xuICAgIGlmIChyLm91dCAhPT0gd2FudCkgZmxpcFJlcChyKTtcbiAgfVxuICBpZiAoZmxpcHMpIGZsaXBzLmZvckVhY2goKGcpID0+IHtcbiAgICBjb25zdCByID0gcmVwcy5nZXQoZyk7XG4gICAgaWYgKHIgJiYgIXIuZml4ZWQpIGZsaXBSZXAocik7XG4gIH0pO1xuICByZXR1cm4gcmVwcztcbn1cbmV4cG9ydCBmdW5jdGlvbiBtYXRjaGVkQnViYmxlTmV0cyhjLCByZXBzKSB7XG4gIGNvbnN0IG1hdGNoZWQgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNldCgpO1xuICBjLmdhdGVzLmZvckVhY2goKGQpID0+IHtcbiAgICBpZiAoIXJlcHMuZ2V0KGQpLm91dCkgcmV0dXJuO1xuICAgIGxldCBuID0gMCwgb2sgPSB0cnVlO1xuICAgIGMuZ2F0ZXMuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgoeCwgaSkgPT4ge1xuICAgICAgaWYgKHggIT09IGQub3V0KSByZXR1cm47XG4gICAgICBuKys7XG4gICAgICBpZiAoIXJlcHMuZ2V0KGcpLmluc1tpXSkgb2sgPSBmYWxzZTtcbiAgICB9KSk7XG4gICAgaWYgKG4gJiYgb2spIG1hdGNoZWQuYWRkKGQub3V0KTtcbiAgfSk7XG4gIHJldHVybiBtYXRjaGVkO1xufVxuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2xheW91dC5qc1xuaW1wb3J0IHsgY2xhbXAgfSBmcm9tIFwiLi4vY29yZS9jb25zdGFudHMuanNcIjtcblxuZXhwb3J0IGNvbnN0IExFRlQgPSA5MDtcbmV4cG9ydCBjb25zdCBHQVRFX1cgPSA2NDtcbmV4cG9ydCBjb25zdCBUT1AgPSAzNDtcbmV4cG9ydCBjb25zdCBCVUJCTEVfUiA9IDUuNTtcbmV4cG9ydCBjb25zdCBBTklNX01TID0gNDUwO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2F0ZVBhdGgoc2hhcGUsIEgpIHtcbiAgY29uc3QgciA9IEggLyAyO1xuICBzd2l0Y2ggKHNoYXBlKSB7XG4gICAgY2FzZSBcIkFORFwiOiByZXR1cm4gYE0wLDAgSCR7NTIgLSByfSBBJHtyfSwke3J9IDAgMCAxICR7NTIgLSByfSwke0h9IEgwIFpgO1xuICAgIGNhc2UgXCJPUlwiOlxuICAgIGNhc2UgXCJYT1JcIjogcmV0dXJuIGBNMCwwIFEzMiwwIDUyLCR7cn0gUTMyLCR7SH0gMCwke0h9IFExNCwke3J9IDAsMCBaYDtcbiAgICBjYXNlIFwiTVVYXCI6IHJldHVybiBgTTAsMCBMNTIsJHtIICogMC4yfSBMNTIsJHtIICogMC44fSBMMCwke0h9IFpgO1xuICAgIGRlZmF1bHQ6IHJldHVybiBgTTAsMCBMNTIsJHtyfSBMMCwke0h9IFpgO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBDSF9GSVJTVCA9IDE4O1xuZXhwb3J0IGNvbnN0IENIX1NURVAgPSA2O1xuZXhwb3J0IGNvbnN0IENIX01BUkdJTiA9IDE0O1xuZXhwb3J0IGNvbnN0IGxhbmVZID0gKGxhbmUpID0+IDYgKyA2ICogbGFuZTtcbmV4cG9ydCBjb25zdCBjaGFubmVsTmVlZCA9ICh0cmFja3MpID0+IENIX0ZJUlNUICsgQ0hfU1RFUCAqIE1hdGgubWF4KDAsIHRyYWNrcyAtIDEpICsgQ0hfTUFSR0lOO1xuXG5leHBvcnQgZnVuY3Rpb24gbGF5b3V0KGMsIGdlbykge1xuICBjb25zdCBTUCA9IDQwICsgZ2VvLnZnYXAsIEdBUCA9IGdlby52Z2FwLCBUMCA9IFRPUCArIChnZW8udG9wUGFkIHx8IDApO1xuICBjb25zdCBsZXZlbCA9IHt9LCBjeSA9IHt9O1xuICBjLmlucHV0cy5mb3JFYWNoKChuLCBpKSA9PiB7XG4gICAgbGV2ZWxbbl0gPSAwO1xuICAgIGN5W25dID0gVDAgKyBpICogU1A7XG4gIH0pO1xuICBjLm9yZGVyLmZvckVhY2goKGcpID0+IHtcbiAgICBnLmxldmVsID0gMSArIE1hdGgubWF4KC4uLmcuaW5zLm1hcCgoeCkgPT4gbGV2ZWxbeF0pKTtcbiAgICBsZXZlbFtnLm91dF0gPSBnLmxldmVsO1xuICAgIGcuSCA9IE1hdGgubWF4KDQ0LCAxNCAqIChnLmlucy5sZW5ndGggKyAxKSk7XG4gIH0pO1xuICBjb25zdCBtYXhMID0gYy5vcmRlci5sZW5ndGggPyBNYXRoLm1heCguLi5jLm9yZGVyLm1hcCgoZykgPT4gZy5sZXZlbCkpIDogMDtcbiAgY29uc3QgY29sWCA9IHt9O1xuICBmb3IgKGxldCBMID0gMTsgTCA8PSBtYXhMOyBMKyspIHtcbiAgICBjb25zdCBuZWVkID0gZ2VvLmdhcEJlZm9yZSAmJiBnZW8uZ2FwQmVmb3JlW0xdIHx8IDA7XG4gICAgY29sWFtMXSA9IEwgPT09IDEgPyBMRUZUICsgTWF0aC5tYXgoNzAsIG5lZWQpIDogY29sWFtMIC0gMV0gKyBHQVRFX1cgKyBNYXRoLm1heChnZW8uaGdhcCwgbmVlZCk7XG4gIH1cbiAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiB7IGcueDAgPSBjb2xYW2cubGV2ZWxdOyB9KTtcbiAgbGV0IGJvdHRvbSA9IFQwICsgTWF0aC5tYXgoMCwgYy5pbnB1dHMubGVuZ3RoIC0gMSkgKiBTUCArIDEyO1xuICBmb3IgKGxldCBMID0gMTsgTCA8PSBtYXhMOyBMKyspIHtcbiAgICBjb25zdCBncyA9IGMub3JkZXIuZmlsdGVyKChnKSA9PiBnLmxldmVsID09PSBMKTtcbiAgICBncy5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBnLndhbnQgPSBnLmlucy5yZWR1Y2UoKGEsIHgpID0+IGEgKyBjeVt4XSwgMCkgLyBnLmlucy5sZW5ndGg7XG4gICAgfSk7XG4gICAgZ3Muc29ydCgoYSwgYikgPT4gYS53YW50IC0gYi53YW50KTtcbiAgICBsZXQgcHJldkJvdHRvbSA9IC1JbmZpbml0eTtcbiAgICBncy5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBjb25zdCB0b3AgPSBNYXRoLm1heChnLndhbnQgLSBnLkggLyAyLCBwcmV2Qm90dG9tICsgR0FQICsgMTQpO1xuICAgICAgZy5jeSA9IHRvcCArIGcuSCAvIDI7XG4gICAgICBwcmV2Qm90dG9tID0gdG9wICsgZy5IO1xuICAgICAgY3lbZy5vdXRdID0gZy5jeTtcbiAgICAgIGJvdHRvbSA9IE1hdGgubWF4KGJvdHRvbSwgcHJldkJvdHRvbSk7XG4gICAgfSk7XG4gIH1cbiAgbGV0IHJpZ2h0ID0gTEVGVCArIDQwO1xuICBjLm9yZGVyLmZvckVhY2goKGcpID0+IHsgcmlnaHQgPSBNYXRoLm1heChyaWdodCwgZy54MCArIEdBVEVfVyArIDE2KTsgfSk7XG4gIGMub3V0cHV0cy5mb3JFYWNoKChuKSA9PiB7XG4gICAgcmlnaHQgPSBNYXRoLm1heChyaWdodCwgYy5kcml2ZXJbbl0ueDAgKyBHQVRFX1cgKyA1MiArIG4ubGVuZ3RoICogOCArIDEyKTtcbiAgfSk7XG4gIHJldHVybiB7IGN5LCBtYXhMLCB3aWR0aDogcmlnaHQsIGhlaWdodDogYm90dG9tICsgVE9QIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB3aXJlQ2hhbm5lbChnLCBpLCBoZ2FwKSB7XG4gIGNvbnN0IG4gPSBnLmlucy5sZW5ndGgsIGF2YWlsID0gTWF0aC5tYXgoMTAsIGhnYXAgLSA2KSwgZmlyc3QgPSBNYXRoLm1pbigyMCwgYXZhaWwgLyAyKTtcbiAgY29uc3Qgc3RlcCA9IG4gPiAxID8gTWF0aC5taW4oNywgKGF2YWlsIC0gZmlyc3QpIC8gKG4gLSAxKSkgOiAwO1xuICByZXR1cm4gZy54MCAtIGZpcnN0IC0gc3RlcCAqIGk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwbGFuUm91dGVzKGMsIEwsIGhnYXApIHtcbiAgY29uc3QgYm94ZXMgPSBjLm9yZGVyLm1hcCgoZykgPT4gKHsgZywgeDA6IGcueDAgLSAyLCB4MTogZy54MCArIEdBVEVfVyArIDIsIHkwOiBnLmN5IC0gZy5IIC8gMiAtIDE0LCB5MTogZy5jeSArIGcuSCAvIDIgKyAxNiB9KSk7XG4gIGNvbnN0IHJvdXRlcyA9IG5ldyBNYXAoKTtcbiAgbGV0IGxhbmVzID0gMDtcbiAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKChzaWcsIGkpID0+IHtcbiAgICBjb25zdCBkID0gYy5kcml2ZXJbc2lnXTtcbiAgICBjb25zdCBheCA9IGQgPyBkLngwICsgR0FURV9XIDogTEVGVCwgYXkgPSBkID8gZC5jeSA6IEwuY3lbc2lnXSwgbXggPSB3aXJlQ2hhbm5lbChnLCBpLCBoZ2FwKTtcbiAgICBpZiAoYm94ZXMuc29tZSgoYikgPT4gYi5nICE9PSBnICYmIGIuZyAhPT0gZCAmJiBiLngxID4gYXggKyAyICYmIGIueDAgPCBteCAmJiBheSA+IGIueTAgJiYgYXkgPCBiLnkxKSkge1xuICAgICAgcm91dGVzLnNldChnLm91dCArIFwiOlwiICsgaSwgeyBsYW5lOiBsYW5lcyAlIDUgfSk7XG4gICAgICBsYW5lcysrO1xuICAgIH1cbiAgfSkpO1xuICByZXR1cm4geyByb3V0ZXMsIGxhbmVzOiBNYXRoLm1pbihsYW5lcywgNSkgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYW5DaGFubmVscyhjLCBMLCBwbGFuKSB7XG4gIGNvbnN0IGJ5TGV2ZWwgPSBuZXcgTWFwKCk7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4ge1xuICAgIGlmICghYnlMZXZlbC5oYXMoZy5sZXZlbCkpIGJ5TGV2ZWwuc2V0KGcubGV2ZWwsIFtdKTtcbiAgICBieUxldmVsLmdldChnLmxldmVsKS5wdXNoKGcpO1xuICB9KTtcbiAgY29uc3QgdHJhY2tPZiA9IG5ldyBNYXAoKSwgdHJhY2tzID0ge30sIG5ldHMgPSB7fTtcbiAgZm9yIChjb25zdCBbbHZsLCBnYXRlc10gb2YgYnlMZXZlbCkge1xuICAgIGNvbnN0IHBlck5ldCA9IG5ldyBNYXAoKTtcbiAgICBnYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKChzaWcsIGkpID0+IHtcbiAgICAgIGNvbnN0IGtleSA9IGcub3V0ICsgXCI6XCIgKyBpLCBkID0gYy5kcml2ZXJbc2lnXSwgcm91dGUgPSBwbGFuLnJvdXRlcy5nZXQoa2V5KTtcbiAgICAgIGNvbnN0IGF5ID0gcm91dGUgPyBsYW5lWShyb3V0ZS5sYW5lKSA6IGQgPyBkLmN5IDogTC5jeVtzaWddO1xuICAgICAgY29uc3QgcHkgPSBnLmN5IC0gZy5IIC8gMiArIGcuSCAqIChpICsgMSkgLyAoZy5pbnMubGVuZ3RoICsgMSk7XG4gICAgICBpZiAoIXBlck5ldC5oYXMoc2lnKSkgcGVyTmV0LnNldChzaWcsIHsgc2lnLCBsbzogSW5maW5pdHksIGhpOiAtSW5maW5pdHksIGtleXM6IFtdLCB0cmFjazogMCB9KTtcbiAgICAgIGNvbnN0IG4gPSBwZXJOZXQuZ2V0KHNpZyk7XG4gICAgICBuLmxvID0gTWF0aC5taW4obi5sbywgYXksIHB5KTtcbiAgICAgIG4uaGkgPSBNYXRoLm1heChuLmhpLCBheSwgcHkpO1xuICAgICAgbi5rZXlzLnB1c2goa2V5KTtcbiAgICB9KSk7XG4gICAgY29uc3QgbGlzdCA9IFsuLi5wZXJOZXQudmFsdWVzKCldLnNvcnQoKGEsIGIpID0+IGEubG8gLSBiLmxvIHx8IGEuaGkgLSBiLmhpKTtcbiAgICBjb25zdCBlbmRzID0gW107XG4gICAgbGlzdC5mb3JFYWNoKChuKSA9PiB7XG4gICAgICBpZiAobi5oaSAtIG4ubG8gPj0gMSkge1xuICAgICAgICBsZXQgdCA9IGVuZHMuZmluZEluZGV4KChlbmQpID0+IGVuZCA8IG4ubG8gLSA1KTtcbiAgICAgICAgaWYgKHQgPCAwKSB7XG4gICAgICAgICAgdCA9IGVuZHMubGVuZ3RoO1xuICAgICAgICAgIGVuZHMucHVzaCgtSW5maW5pdHkpO1xuICAgICAgICB9XG4gICAgICAgIGVuZHNbdF0gPSBuLmhpO1xuICAgICAgICBuLnRyYWNrID0gdDtcbiAgICAgIH1cbiAgICAgIG4ua2V5cy5mb3JFYWNoKChrKSA9PiB0cmFja09mLnNldChrLCBuLnRyYWNrKSk7XG4gICAgfSk7XG4gICAgdHJhY2tzW2x2bF0gPSBNYXRoLm1heCgxLCBlbmRzLmxlbmd0aCk7XG4gICAgbmV0c1tsdmxdID0gbGlzdDtcbiAgfVxuICByZXR1cm4geyB0cmFja09mLCB0cmFja3MsIG5ldHMgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNvbHZlR2FwKGMsIHZnYXAsIHRhcmdldFcpIHtcbiAgY29uc3QgTDAgPSBsYXlvdXQoYywgeyBoZ2FwOiA5MCwgdmdhcCB9KTtcbiAgaWYgKEwwLm1heEwgPCAyKSByZXR1cm4gOTA7XG4gIHJldHVybiBjbGFtcCg5MCArICh0YXJnZXRXIC0gTDAud2lkdGgpIC8gKEwwLm1heEwgLSAxKSwgNDAsIDFlMyk7XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9leHBvcnQtaW1hZ2UuanNcbmltcG9ydCB7IE1lbnUsIE5vdGljZSB9IGZyb20gXCJvYnNpZGlhblwiO1xuaW1wb3J0IHsgaCwgU1ZHTlMgfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCAqIGFzIGltcG9ydF9vYnNpZGlhbjUgZnJvbSBcIm9ic2lkaWFuXCI7XG52YXIgU1RZTEVfUFJPUFMgPSBbXG4gIFwiZmlsbFwiLFxuICBcImZpbGwtb3BhY2l0eVwiLFxuICBcInN0cm9rZVwiLFxuICBcInN0cm9rZS13aWR0aFwiLFxuICBcInN0cm9rZS1vcGFjaXR5XCIsXG4gIFwic3Ryb2tlLWxpbmVqb2luXCIsXG4gIFwic3Ryb2tlLWxpbmVjYXBcIixcbiAgXCJzdHJva2UtZGFzaGFycmF5XCIsXG4gIFwib3BhY2l0eVwiLFxuICBcImZvbnQtc2l6ZVwiLFxuICBcImZvbnQtZmFtaWx5XCIsXG4gIFwiZm9udC13ZWlnaHRcIixcbiAgXCJ0ZXh0LWFuY2hvclwiXG5dO1xuZXhwb3J0IGZ1bmN0aW9uIHN2Z1NuYXBzaG90KHN2Zykge1xuICBjb25zdCBjbG9uZSA9IHN2Zy5jbG9uZU5vZGUodHJ1ZSk7XG4gIGNvbnN0IHNyYyA9IFtzdmcsIC4uLnN2Zy5xdWVyeVNlbGVjdG9yQWxsKFwiKlwiKV0sIGRzdCA9IFtjbG9uZSwgLi4uY2xvbmUucXVlcnlTZWxlY3RvckFsbChcIipcIildO1xuICBzcmMuZm9yRWFjaCgoZWwsIGkpID0+IHtcbiAgICBjb25zdCBjcyA9IGdldENvbXB1dGVkU3R5bGUoZWwpO1xuICAgIFNUWUxFX1BST1BTLmZvckVhY2goKHApID0+IHtcbiAgICAgIGNvbnN0IHYgPSBjcy5nZXRQcm9wZXJ0eVZhbHVlKHApO1xuICAgICAgaWYgKHYpIGRzdFtpXS5zdHlsZS5zZXRQcm9wZXJ0eShwLCB2KTtcbiAgICB9KTtcbiAgICBkc3RbaV0ucmVtb3ZlQXR0cmlidXRlKFwiY2xhc3NcIik7XG4gIH0pO1xuICBjbG9uZS5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm1heC13aWR0aFwiKTtcbiAgY29uc3QgdmIgPSBjbG9uZS5nZXRBdHRyaWJ1dGUoXCJ2aWV3Qm94XCIpLnNwbGl0KC9cXHMrLykubWFwKE51bWJlcik7XG4gIGNvbnN0IGJnID0gKGdldENvbXB1dGVkU3R5bGUoZG9jdW1lbnQuYm9keSkuZ2V0UHJvcGVydHlWYWx1ZShcIi0tYmFja2dyb3VuZC1wcmltYXJ5XCIpIHx8IFwiXCIpLnRyaW0oKSB8fCBcIiNmZmZmZmZcIjtcbiAgY29uc3QgcmVjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhTVkdOUywgXCJyZWN0XCIpO1xuICByZWN0LnNldEF0dHJpYnV0ZShcInhcIiwgMCk7XG4gIHJlY3Quc2V0QXR0cmlidXRlKFwieVwiLCAwKTtcbiAgcmVjdC5zZXRBdHRyaWJ1dGUoXCJ3aWR0aFwiLCB2YlsyXSk7XG4gIHJlY3Quc2V0QXR0cmlidXRlKFwiaGVpZ2h0XCIsIHZiWzNdKTtcbiAgcmVjdC5zZXRBdHRyaWJ1dGUoXCJmaWxsXCIsIGJnKTtcbiAgY2xvbmUuaW5zZXJ0QmVmb3JlKHJlY3QsIGNsb25lLmZpcnN0Q2hpbGQpO1xuICBjbG9uZS5zZXRBdHRyaWJ1dGUoXCJ4bWxuc1wiLCBTVkdOUyk7XG4gIGNsb25lLnNldEF0dHJpYnV0ZShcIndpZHRoXCIsIHZiWzJdKTtcbiAgY2xvbmUuc2V0QXR0cmlidXRlKFwiaGVpZ2h0XCIsIHZiWzNdKTtcbiAgcmV0dXJuIHsgdGV4dDogbmV3IFhNTFNlcmlhbGl6ZXIoKS5zZXJpYWxpemVUb1N0cmluZyhjbG9uZSksIHdpZHRoOiB2YlsyXSwgaGVpZ2h0OiB2YlszXSB9O1xufVxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHN2Z1RvUG5nKHNuYXAsIHNjYWxlKSB7XG4gIGNvbnN0IHVybCA9IFVSTC5jcmVhdGVPYmplY3RVUkwobmV3IEJsb2IoW3NuYXAudGV4dF0sIHsgdHlwZTogXCJpbWFnZS9zdmcreG1sO2NoYXJzZXQ9dXRmLThcIiB9KSk7XG4gIHRyeSB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgYXdhaXQgbmV3IFByb21pc2UoKHJlcywgcmVqKSA9PiB7XG4gICAgICBpbWcub25sb2FkID0gcmVzO1xuICAgICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZWoobmV3IEVycm9yKFwiY291bGQgbm90IHJlbmRlciB0aGUgaW1hZ2VcIikpO1xuICAgICAgaW1nLnNyYyA9IHVybDtcbiAgICB9KTtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KFwiY2FudmFzXCIpO1xuICAgIGNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQoc25hcC53aWR0aCAqIHNjYWxlKTtcbiAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChzbmFwLmhlaWdodCAqIHNjYWxlKTtcbiAgICBjYW52YXMuZ2V0Q29udGV4dChcIjJkXCIpLmRyYXdJbWFnZShpbWcsIDAsIDAsIGNhbnZhcy53aWR0aCwgY2FudmFzLmhlaWdodCk7XG4gICAgcmV0dXJuIGF3YWl0IG5ldyBQcm9taXNlKChyZXMpID0+IGNhbnZhcy50b0Jsb2IocmVzLCBcImltYWdlL3BuZ1wiKSk7XG4gIH0gZmluYWxseSB7XG4gICAgVVJMLnJldm9rZU9iamVjdFVSTCh1cmwpO1xuICB9XG59XG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVRvVmF1bHQoYXBwLCBiYXNlTmFtZSwgZXh0LCBidWZmZXIpIHtcbiAgY29uc3Qgc3RhbXAgPSAoLyogQF9fUFVSRV9fICovIG5ldyBEYXRlKCkpLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTkpLnJlcGxhY2UoL1s6VF0vZywgXCItXCIpO1xuICBjb25zdCBmaWxlbmFtZSA9IGAke2Jhc2VOYW1lfS0ke3N0YW1wfS4ke2V4dH1gO1xuICBsZXQgcGF0aCA9IGZpbGVuYW1lO1xuICB0cnkge1xuICAgIGlmIChhcHAuZmlsZU1hbmFnZXIgJiYgYXBwLmZpbGVNYW5hZ2VyLmdldEF2YWlsYWJsZVBhdGhGb3JBdHRhY2htZW50KSBwYXRoID0gYXdhaXQgYXBwLmZpbGVNYW5hZ2VyLmdldEF2YWlsYWJsZVBhdGhGb3JBdHRhY2htZW50KGZpbGVuYW1lKTtcbiAgfSBjYXRjaCAoZSkge1xuICAgIHBhdGggPSBmaWxlbmFtZTtcbiAgfVxuICBhd2FpdCBhcHAudmF1bHQuY3JlYXRlQmluYXJ5KHBhdGgsIGJ1ZmZlcik7XG4gIG5ldyBpbXBvcnRfb2JzaWRpYW41Lk5vdGljZShgU2F2ZWQgJHtwYXRofWApO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGFkZEV4cG9ydEJ1dHRvbihoZWFkLCBhcHAsIGdldFN2ZywgYmFzZU5hbWUpIHtcbiAgaWYgKCFhcHAgfHwgdHlwZW9mIGltcG9ydF9vYnNpZGlhbjUuTWVudSA9PT0gXCJ1bmRlZmluZWRcIikgcmV0dXJuO1xuICBjb25zdCBidG4gPSBoKFwiYnV0dG9uXCIsIFwibGctc21hbGxcIiwgaGVhZCwgXCJleHBvcnRcIik7XG4gIGJ0bi5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKGV2dCkgPT4ge1xuICAgIGNvbnN0IHN2ZyA9IGdldFN2ZygpO1xuICAgIGlmICghc3ZnKSByZXR1cm47XG4gICAgY29uc3QgcnVuID0gKGZuKSA9PiBhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBmbihzdmdTbmFwc2hvdChzdmcpKTtcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgbmV3IGltcG9ydF9vYnNpZGlhbjUuTm90aWNlKFwiRXhwb3J0IGZhaWxlZDogXCIgKyBlLm1lc3NhZ2UpO1xuICAgICAgfVxuICAgIH07XG4gICAgY29uc3QgbWVudSA9IG5ldyBpbXBvcnRfb2JzaWRpYW41Lk1lbnUoKTtcbiAgICBtZW51LmFkZEl0ZW0oKGkpID0+IGkuc2V0VGl0bGUoXCJTYXZlIGFzIFBOR1wiKS5zZXRJY29uKFwiaW1hZ2VcIikub25DbGljayhydW4oYXN5bmMgKHNuYXApID0+IHtcbiAgICAgIGNvbnN0IGJsb2IgPSBhd2FpdCBzdmdUb1BuZyhzbmFwLCAyKTtcbiAgICAgIGF3YWl0IHNhdmVUb1ZhdWx0KGFwcCwgYmFzZU5hbWUsIFwicG5nXCIsIGF3YWl0IGJsb2IuYXJyYXlCdWZmZXIoKSk7XG4gICAgfSkpKTtcbiAgICBtZW51LmFkZEl0ZW0oKGkpID0+IGkuc2V0VGl0bGUoXCJTYXZlIGFzIFNWR1wiKS5zZXRJY29uKFwiZmlsZS1jb2RlXCIpLm9uQ2xpY2socnVuKGFzeW5jIChzbmFwKSA9PiB7XG4gICAgICBhd2FpdCBzYXZlVG9WYXVsdChhcHAsIGJhc2VOYW1lLCBcInN2Z1wiLCBuZXcgVGV4dEVuY29kZXIoKS5lbmNvZGUoc25hcC50ZXh0KS5idWZmZXIpO1xuICAgIH0pKSk7XG4gICAgbWVudS5hZGRJdGVtKChpKSA9PiBpLnNldFRpdGxlKFwiQ29weSBQTkcgdG8gY2xpcGJvYXJkXCIpLnNldEljb24oXCJjb3B5XCIpLm9uQ2xpY2socnVuKGFzeW5jIChzbmFwKSA9PiB7XG4gICAgICBjb25zdCBibG9iID0gYXdhaXQgc3ZnVG9Qbmcoc25hcCwgMik7XG4gICAgICBpZiAodHlwZW9mIENsaXBib2FyZEl0ZW0gPT09IFwidW5kZWZpbmVkXCIgfHwgIW5hdmlnYXRvci5jbGlwYm9hcmQgfHwgIW5hdmlnYXRvci5jbGlwYm9hcmQud3JpdGUpIHtcbiAgICAgICAgbmV3IGltcG9ydF9vYnNpZGlhbjUuTm90aWNlKFwiQ29weWluZyBpbWFnZXMgdG8gdGhlIGNsaXBib2FyZCBpcyBub3Qgc3VwcG9ydGVkIG9uIHRoaXMgZGV2aWNlLlwiKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZShbbmV3IENsaXBib2FyZEl0ZW0oeyBcImltYWdlL3BuZ1wiOiBibG9iIH0pXSk7XG4gICAgICBuZXcgaW1wb3J0X29ic2lkaWFuNS5Ob3RpY2UoXCJJbWFnZSBjb3BpZWRcIik7XG4gICAgfSkpKTtcbiAgICBtZW51LnNob3dBdE1vdXNlRXZlbnQoZXZ0KTtcbiAgfSk7XG59XG5cbiIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvdWkvZGlhZ3JhbS5qc1xuaW1wb3J0IHsgY3JlYXRlU2ltIH0gZnJvbSBcIi4uL2NvcmUvc2ltLmpzXCI7XG5pbXBvcnQgeyBidWJibGVGb3JtcywgbWF0Y2hlZEJ1YmJsZU5ldHMsIGJhc2VSZXAgfSBmcm9tIFwiLi4vY29yZS9idWJibGVzLmpzXCI7XG5pbXBvcnQgeyBsYXlvdXQsIHBsYW5Sb3V0ZXMsIHBsYW5DaGFubmVscywgY2hhbm5lbE5lZWQsIEdBVEVfVywgTEVGVCwgQlVCQkxFX1IsIENIX0ZJUlNULCBDSF9TVEVQLCBnYXRlUGF0aCwgc29sdmVHYXAsIEFOSU1fTVMgfSBmcm9tIFwiLi9sYXlvdXQuanNcIjtcbmltcG9ydCB7IGgsIHMsIGNsaWNrYWJsZSwgbGF0ZXIgfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IGFkZEV4cG9ydEJ1dHRvbiB9IGZyb20gXCIuL2V4cG9ydC1pbWFnZS5qc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGlhZ3JhbShjLCBwYXJlbnQsIGN0eCkge1xuICBjb25zdCBmbGlwcyA9IG5ldyBTZXQoKTtcbiAgbGV0IHJlcHMgPSBudWxsLCBtYXRjaGVkID0gbmV3IFNldCgpO1xuICBjb25zdCBjb21wdXRlUmVwcyA9ICgpID0+IHtcbiAgICBpZiAoY3R4LmJ1YmJsZXMpIHtcbiAgICAgIHJlcHMgPSBidWJibGVGb3JtcyhjLCBmbGlwcyk7XG4gICAgICBtYXRjaGVkID0gbWF0Y2hlZEJ1YmJsZU5ldHMoYywgcmVwcyk7XG4gICAgfVxuICB9O1xuICBjb21wdXRlUmVwcygpO1xuICBjb25zdCByZXBPZiA9IChnKSA9PiByZXBzID8gcmVwcy5nZXQoZykgOiBiYXNlUmVwKGcpO1xuICBjb25zdCBmYW4gPSB7fTtcbiAgYy5nYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKChuKSA9PiB7XG4gICAgZmFuW25dID0gKGZhbltuXSB8fCAwKSArIDE7XG4gIH0pKTtcbiAgXG4gIGNvbnN0IHNpbSA9IGNyZWF0ZVNpbShcbiAgICBjLFxuICAgIGN0eC5nZXREZWxheSxcbiAgICAoc2lnLCB2KSA9PiB7XG4gICAgICBwYWludCgpO1xuICAgICAgc3Bhd24oc2lnLCB2KTtcbiAgICAgIGlmIChjdHgub25DaGFuZ2UpIGN0eC5vbkNoYW5nZShzaWcsIHYpO1xuICAgIH0sXG4gICAgKCkgPT4gcGFpbnQoKVxuICApO1xuICBcbiAgY29uc3QgYm94ID0gaChcImRpdlwiLCBcImxnLWRpYWdyYW1cIiwgcGFyZW50KTtcbiAgY29uc3QgaGVhZCA9IGgoXCJkaXZcIiwgXCJsZy10aXRsZVwiLCBib3gpO1xuICBoKFwic3BhblwiLCBcIlwiLCBoZWFkLCBjdHgudGl0bGUgfHwgXCJDaXJjdWl0XCIpO1xuICBsZXQgc3ZnRWwgPSBudWxsO1xuICBcbiAgaWYgKGN0eC5idWJibGVzKSB7XG4gICAgaChcInNwYW5cIiwgXCJsZy1tdXRlZC10ZXh0XCIsIGhlYWQsIFwiICBjbGljayBhIGdhdGUgdG8gZmxpcCBpdHMgc3ltYm9sIFwiKTtcbiAgICBoKFwiYnV0dG9uXCIsIFwibGctc21hbGxcIiwgaGVhZCwgXCJyZXNldFwiKS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4ge1xuICAgICAgZmxpcHMuY2xlYXIoKTtcbiAgICAgIGNvbXB1dGVSZXBzKCk7XG4gICAgICBkcmF3KCk7XG4gICAgICBwYWludCgpO1xuICAgIH0pO1xuICB9XG4gIFxuICBhZGRFeHBvcnRCdXR0b24oaGVhZCwgY3R4LmFwcCwgKCkgPT4gc3ZnRWwsIGN0eC5leHBvcnROYW1lIHx8IFwiY2lyY3VpdFwiKTtcbiAgY29uc3Qgc2Nyb2xsID0gaChcImRpdlwiLCBcImxnLXNjcm9sbFwiLCBib3gpO1xuICBsZXQgaGdhcCA9IGN0eC5oc3BhY2luZy5weCB8fCA5MDtcbiAgbGV0IHdpcmVzID0gW10sIGRvdHMgPSBbXSwgaW5Cb3hlcyA9IHt9LCBvdXRCb3hlcyA9IHt9LCBsYW1wcyA9IFtdLCBzcHJpdGVzID0gW10sIHNwcml0ZUxheWVyID0gbnVsbCwgcmFmID0gMDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIFxuICBmdW5jdGlvbiBkcmF3KCkge1xuICAgIHNjcm9sbC50ZXh0Q29udGVudCA9IFwiXCI7XG4gICAgd2lyZXMgPSBbXTtcbiAgICBkb3RzID0gW107XG4gICAgaW5Cb3hlcyA9IHt9O1xuICAgIG91dEJveGVzID0ge307XG4gICAgbGFtcHMgPSBbXTtcbiAgICBzcHJpdGVzID0gW107XG4gICAgXG4gICAgbGV0IEwgPSBsYXlvdXQoYywgeyBoZ2FwLCB2Z2FwOiBjdHgudmdhcCB9KTtcbiAgICBjb25zdCBwbGFuID0gcGxhblJvdXRlcyhjLCBMLCBoZ2FwKTtcbiAgICBjb25zdCB0b3BQYWQgPSBwbGFuLmxhbmVzID8gOCArIDYgKiBwbGFuLmxhbmVzIDogMDtcbiAgICBMID0gbGF5b3V0KGMsIHsgaGdhcCwgdmdhcDogY3R4LnZnYXAsIHRvcFBhZCB9KTtcbiAgICBjb25zdCBjaGFuID0gcGxhbkNoYW5uZWxzKGMsIEwsIHBsYW4pO1xuICAgIGNvbnN0IGdhcEJlZm9yZSA9IHt9O1xuICAgIE9iamVjdC5rZXlzKGNoYW4udHJhY2tzKS5mb3JFYWNoKChsKSA9PiB7XG4gICAgICBnYXBCZWZvcmVbbF0gPSBjaGFubmVsTmVlZChjaGFuLnRyYWNrc1tsXSk7XG4gICAgfSk7XG4gICAgTCA9IGxheW91dChjLCB7IGhnYXAsIHZnYXA6IGN0eC52Z2FwLCB0b3BQYWQsIGdhcEJlZm9yZSB9KTtcbiAgICBcbiAgICBjb25zdCBzdmcgPSBzKFwic3ZnXCIsIHsgY2xhc3M6IFwibGctc3ZnXCIsIHZpZXdCb3g6IGAwIDAgJHtMLndpZHRofSAke0wuaGVpZ2h0fWAsIHdpZHRoOiBMLndpZHRoLCBoZWlnaHQ6IEwuaGVpZ2h0IH0sIHNjcm9sbCk7XG4gICAgc3ZnRWwgPSBzdmc7XG4gICAgaWYgKGN0eC5oc3BhY2luZy5wY3QgPiAxMDApIHN2Zy5zdHlsZS5tYXhXaWR0aCA9IFwibm9uZVwiO1xuICAgIGNvbnN0IHdpcmVMYXllciA9IHMoXCJnXCIsIHt9LCBzdmcpO1xuICAgIGNvbnN0IGdhdGVMYXllciA9IHMoXCJnXCIsIHt9LCBzdmcpO1xuICAgIHNwcml0ZUxheWVyID0gcyhcImdcIiwge30sIHN2Zyk7XG4gICAgXG4gICAgY29uc3Qgc3JjUG9pbnQgPSAobikgPT4gYy5kcml2ZXJbbl0gPyB7IHg6IGMuZHJpdmVyW25dLngwICsgR0FURV9XLCB5OiBjLmRyaXZlcltuXS5jeSB9IDogeyB4OiBMRUZULCB5OiBMLmN5W25dIH07XG4gICAgY29uc3QgYWRkV2lyZSA9IChzaWcsIGQpID0+IHdpcmVzLnB1c2goeyBzaWcsIGVsOiBzKFwicGF0aFwiLCB7IGNsYXNzOiBcImxnLXdpcmVcIiwgZCB9LCB3aXJlTGF5ZXIpIH0pO1xuICAgIFxuICAgIGMub3JkZXIuZm9yRWFjaCgoZykgPT4ge1xuICAgICAgY29uc3QgciA9IHJlcE9mKGcpLCBuID0gZy5pbnMubGVuZ3RoO1xuICAgICAgZy5pbnMuZm9yRWFjaCgoc2lnLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IGEgPSBzcmNQb2ludChzaWcpO1xuICAgICAgICBjb25zdCBweSA9IGcuY3kgLSBnLkggLyAyICsgZy5IICogKGkgKyAxKSAvIChuICsgMSk7XG4gICAgICAgIGNvbnN0IG14ID0gZy54MCAtIENIX0ZJUlNUIC0gQ0hfU1RFUCAqIChjaGFuLnRyYWNrT2YuZ2V0KGcub3V0ICsgXCI6XCIgKyBpKSB8fCAwKTtcbiAgICAgICAgY29uc3QgZW5keCA9IHIuaW5zW2ldID8gZy54MCAtIDIgKiBCVUJCTEVfUiA6IGcueDA7XG4gICAgICAgIGNvbnN0IHJvdXRlID0gcGxhbi5yb3V0ZXMuZ2V0KGcub3V0ICsgXCI6XCIgKyBpKTtcbiAgICAgICAgaWYgKHJvdXRlKSB7XG4gICAgICAgICAgY29uc3QgbHkgPSBNYXRoLm1pbihhLnksIHB5KSAtIDEwIC0gcm91dGUubGFuZSAqIDY7IFxuICAgICAgICAgIGNvbnN0IGMxID0gYS54ICsgMjAgKyA0ICogKHJvdXRlLmxhbmUgJSAzKTtcbiAgICAgICAgICBhZGRXaXJlKHNpZywgYE0ke2EueH0sJHthLnl9IEgke2MxfSBWJHtseX0gSCR7bXh9IFYke3B5fSBIJHtlbmR4fWApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGFkZFdpcmUoc2lnLCBgTSR7YS54fSwke2EueX0gSCR7bXh9IFYke3B5fSBIJHtlbmR4fWApO1xuICAgICAgICB9XG4gICAgICAgIGlmIChyLmluc1tpXSkge1xuICAgICAgICAgIHMoXCJjaXJjbGVcIiwgeyBjbGFzczogXCJsZy1idWJibGVcIiArIChtYXRjaGVkLmhhcyhzaWcpID8gXCIgbWF0Y2hcIiA6IFwiXCIpLCBjeDogZy54MCAtIEJVQkJMRV9SLCBjeTogcHksIHI6IEJVQkJMRV9SIH0sIGdhdGVMYXllcik7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICAgIFxuICAgIE9iamVjdC5rZXlzKGZhbikuZm9yRWFjaCgobikgPT4ge1xuICAgICAgaWYgKGZhbltuXSA+IDEpIHtcbiAgICAgICAgY29uc3QgYSA9IHNyY1BvaW50KG4pO1xuICAgICAgICBkb3RzLnB1c2goeyBzaWc6IG4sIGVsOiBzKFwiY2lyY2xlXCIsIHsgY2xhc3M6IFwibGctZG90XCIsIGN4OiBhLnggKyAxMCwgY3k6IGEueSwgcjogMy41IH0sIHdpcmVMYXllcikgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgXG4gICAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4ge1xuICAgICAgY29uc3QgeSA9IEwuY3lbbl07XG4gICAgICBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWxhYmVsXCIsIHg6IExFRlQgLSAzMCwgeTogeSArIDQsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBnYXRlTGF5ZXIsIG4pO1xuICAgICAgY29uc3QgcmVjdCA9IHMoXCJyZWN0XCIsIHsgY2xhc3M6IFwibGctYm94IGluXCIsIHg6IExFRlQgLSAyNCwgeTogeSAtIDEwLCB3aWR0aDogMjQsIGhlaWdodDogMjAsIHJ4OiA0IH0sIGdhdGVMYXllcik7XG4gICAgICBjb25zdCB0ZXh0ID0gcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1ib3h0ZXh0XCIsIHg6IExFRlQgLSAxMiwgeTogeSArIDQsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBnYXRlTGF5ZXIsIFwiMFwiKTtcbiAgICAgIGNsaWNrYWJsZShyZWN0LCAoKSA9PiBjdHgub25Ub2dnbGUobikpO1xuICAgICAgaW5Cb3hlc1tuXSA9IHsgcmVjdCwgdGV4dCB9O1xuICAgIH0pO1xuICAgIFxuICAgIGMub3JkZXIuZm9yRWFjaCgoZykgPT4ge1xuICAgICAgY29uc3QgciA9IHJlcE9mKGcpO1xuICAgICAgY29uc3QgZ3JwID0gcyhcImdcIiwgeyB0cmFuc2Zvcm06IGB0cmFuc2xhdGUoJHtnLngwfSwke2cuY3kgLSBnLkggLyAyfSlgIH0sIGdhdGVMYXllcik7XG4gICAgICBjb25zdCBmbGlwcGFibGUgPSBjdHguYnViYmxlcyAmJiAhci5maXhlZDtcbiAgICAgIGNvbnN0IGJvZHkgPSBzKFwicGF0aFwiLCB7IGNsYXNzOiBcImxnLWdhdGVcIiArIChmbGlwcGFibGUgPyBcIiBmbGlwXCIgOiBcIlwiKSwgZDogZ2F0ZVBhdGgoci5zaGFwZSwgZy5IKSB9LCBncnApO1xuICAgICAgaWYgKGZsaXBwYWJsZSkgY2xpY2thYmxlKGJvZHksICgpID0+IHtcbiAgICAgICAgaWYgKGZsaXBzLmhhcyhnKSkgZmxpcHMuZGVsZXRlKGcpO1xuICAgICAgICBlbHNlIGZsaXBzLmFkZChnKTtcbiAgICAgICAgY29tcHV0ZVJlcHMoKTtcbiAgICAgICAgZHJhdygpO1xuICAgICAgICBwYWludCgpO1xuICAgICAgfSk7XG4gICAgICBpZiAoci5zaGFwZSA9PT0gXCJYT1JcIikgcyhcInBhdGhcIiwgeyBjbGFzczogXCJsZy1nYXRlLWV4dHJhXCIsIGQ6IGBNLTcsMCBRNywke2cuSCAvIDJ9IC03LCR7Zy5IfWAgfSwgZ3JwKTtcbiAgICAgIGlmIChyLm91dCkge1xuICAgICAgICBzKFwiY2lyY2xlXCIsIHsgY2xhc3M6IFwibGctYnViYmxlXCIgKyAobWF0Y2hlZC5oYXMoZy5vdXQpID8gXCIgbWF0Y2hcIiA6IFwiXCIpLCBjeDogNTIgKyBCVUJCTEVfUiwgY3k6IGcuSCAvIDIsIHI6IEJVQkJMRV9SIH0sIGdycCk7XG4gICAgICAgIGFkZFdpcmUoZy5vdXQsIGBNJHtnLngwICsgNTIgKyAyICogQlVCQkxFX1J9LCR7Zy5jeX0gSCR7Zy54MCArIEdBVEVfV31gKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFkZFdpcmUoZy5vdXQsIGBNJHtnLngwICsgNTJ9LCR7Zy5jeX0gSCR7Zy54MCArIEdBVEVfV31gKTtcbiAgICAgIH1cbiAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGctbXV0ZWRcIiwgeDogMjYsIHk6IGcuSCArIDEyLCBcInRleHQtYW5jaG9yXCI6IFwibWlkZGxlXCIgfSwgZ3JwLCBnLnR5cGUpO1xuICAgICAgaWYgKGMudXNlZC5oYXMoZy5vdXQpKSBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLW11dGVkXCIsIHg6IEdBVEVfVyArIDQsIHk6IGcuSCAvIDIgLSA3IH0sIGdycCwgZy5vdXQpO1xuICAgICAgaWYgKGN0eC5hbmltKSBsYW1wcy5wdXNoKHsgZywgYm9keSwgZWw6IHMoXCJjaXJjbGVcIiwgeyBjbGFzczogXCJsZy1sYW1wIHYwXCIsIGN4OiAyNiwgY3k6IC05LCByOiA0LjUgfSwgZ3JwKSB9KTtcbiAgICB9KTtcbiAgICBcbiAgICBjLm91dHB1dHMuZm9yRWFjaCgobikgPT4ge1xuICAgICAgY29uc3QgZyA9IGMuZHJpdmVyW25dLCB4ID0gZy54MCArIEdBVEVfVztcbiAgICAgIGFkZFdpcmUobiwgYE0ke3h9LCR7Zy5jeX0gSCR7eCArIDIwfWApO1xuICAgICAgY29uc3QgcmVjdCA9IHMoXCJyZWN0XCIsIHsgY2xhc3M6IFwibGctYm94XCIsIHg6IHggKyAyMCwgeTogZy5jeSAtIDEwLCB3aWR0aDogMjQsIGhlaWdodDogMjAsIHJ4OiA0IH0sIGdhdGVMYXllcik7XG4gICAgICBjb25zdCB0ZXh0ID0gcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1ib3h0ZXh0XCIsIHg6IHggKyAzMiwgeTogZy5jeSArIDQsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBnYXRlTGF5ZXIsIFwiMFwiKTtcbiAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGctbGFiZWxcIiwgeDogeCArIDUyLCB5OiBnLmN5ICsgNCB9LCBnYXRlTGF5ZXIsIG4pO1xuICAgICAgb3V0Qm94ZXNbbl0gPSB7IHJlY3QsIHRleHQgfTtcbiAgICB9KTtcbiAgfVxuICBcbiAgZnVuY3Rpb24gcGFpbnQoKSB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgdiA9IHNpbS52YWxzO1xuICAgIHdpcmVzLmZvckVhY2goKHcpID0+IHcuZWwuY2xhc3NMaXN0LnRvZ2dsZShcIm9uXCIsICEhdlt3LnNpZ10pKTtcbiAgICBkb3RzLmZvckVhY2goKGQpID0+IGQuZWwuY2xhc3NMaXN0LnRvZ2dsZShcIm9uXCIsICEhdltkLnNpZ10pKTtcbiAgICBjb25zdCBzZXRCb3ggPSAoYiwgdmFsKSA9PiB7XG4gICAgICBiLnJlY3QuY2xhc3NMaXN0LnRvZ2dsZShcIm9uXCIsICEhdmFsKTtcbiAgICAgIGIudGV4dC5jbGFzc0xpc3QudG9nZ2xlKFwib25cIiwgISF2YWwpO1xuICAgICAgYi50ZXh0LnRleHRDb250ZW50ID0gU3RyaW5nKHZhbCk7XG4gICAgfTtcbiAgICBjLmlucHV0cy5mb3JFYWNoKChuKSA9PiB7IGlmIChpbkJveGVzW25dKSBzZXRCb3goaW5Cb3hlc1tuXSwgdltuXSk7IH0pO1xuICAgIGMub3V0cHV0cy5mb3JFYWNoKChuKSA9PiB7IGlmIChvdXRCb3hlc1tuXSkgc2V0Qm94KG91dEJveGVzW25dLCB2W25dKTsgfSk7XG4gICAgbGFtcHMuZm9yRWFjaCgobCkgPT4ge1xuICAgICAgY29uc3QgdyA9IHNpbS53b3JraW5nKGwuZyk7XG4gICAgICBjb25zdCB2YWwgPSB3ICE9PSBudWxsID8gdyA6IHZbbC5nLm91dF07XG4gICAgICBsLmVsLnNldEF0dHJpYnV0ZShcImNsYXNzXCIsIGBsZy1sYW1wICR7dmFsID8gXCJ2MVwiIDogXCJ2MFwifSR7dyAhPT0gbnVsbCA/IFwiIHdvcmtcIiA6IFwiXCJ9YCk7XG4gICAgICBjb25zdCBmbGlwcGFibGUgPSBjdHguYnViYmxlcyAmJiAhcmVwT2YobC5nKS5maXhlZDtcbiAgICAgIGwuYm9keS5zZXRBdHRyaWJ1dGUoXCJjbGFzc1wiLCBcImxnLWdhdGVcIiArIChmbGlwcGFibGUgPyBcIiBmbGlwXCIgOiBcIlwiKSArICh3ICE9PSBudWxsID8gdyA/IFwiIHcxXCIgOiBcIiB3MFwiIDogXCJcIikpO1xuICAgIH0pO1xuICB9XG4gIFxuICBmdW5jdGlvbiBzcGF3bihzaWcsIHYpIHtcbiAgICBpZiAoIWN0eC5hbmltIHx8ICFzcHJpdGVMYXllciB8fCB0eXBlb2YgcmVxdWVzdEFuaW1hdGlvbkZyYW1lICE9PSBcImZ1bmN0aW9uXCIgfHwgZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoc3ByaXRlcy5zb21lKChzcCkgPT4gc3Auc2lnID09PSBzaWcpKSByZXR1cm47XG4gICAgd2lyZXMuZm9yRWFjaCgodykgPT4ge1xuICAgICAgaWYgKHcuc2lnICE9PSBzaWcgfHwgc3ByaXRlcy5sZW5ndGggPiAyNDApIHJldHVybjtcbiAgICAgIGxldCBsZW47XG4gICAgICB0cnkgeyBsZW4gPSB3LmVsLmdldFRvdGFsTGVuZ3RoKCk7IH0gY2F0Y2ggKGUpIHsgcmV0dXJuOyB9XG4gICAgICBpZiAoIShsZW4gPiAwKSkgcmV0dXJuO1xuICAgICAgY29uc3QgZyA9IHMoXCJnXCIsIHsgY2xhc3M6IFwibGctc3ByaXRlIHZcIiArIHYgfSwgc3ByaXRlTGF5ZXIpO1xuICAgICAgcyhcImNpcmNsZVwiLCB7IHI6IDYuNSB9LCBnKTtcbiAgICAgIHMoXCJ0ZXh0XCIsIHsgeTogMy41LCBcInRleHQtYW5jaG9yXCI6IFwibWlkZGxlXCIgfSwgZywgU3RyaW5nKHYpKTtcbiAgICAgIHNwcml0ZXMucHVzaCh7IHNpZywgZWw6IGcsIHBhdGg6IHcuZWwsIGxlbiwgdDA6IHBlcmZvcm1hbmNlLm5vdygpIH0pO1xuICAgIH0pO1xuICAgIGlmICghcmFmICYmIHNwcml0ZXMubGVuZ3RoKSByYWYgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoc3RlcCk7XG4gIH1cbiAgXG4gIGZ1bmN0aW9uIHN0ZXAobm93KSB7XG4gICAgcmFmID0gMDtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBmb3IgKGxldCBpID0gc3ByaXRlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSBzcHJpdGVzW2ldO1xuICAgICAgY29uc3QgayA9IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIChub3cgLSBzcC50MCkgLyBBTklNX01TKSk7XG4gICAgICBjb25zdCBwdCA9IHNwLnBhdGguZ2V0UG9pbnRBdExlbmd0aChrICogc3AubGVuKTtcbiAgICAgIHNwLmVsLnNldEF0dHJpYnV0ZShcInRyYW5zZm9ybVwiLCBgdHJhbnNsYXRlKCR7cHQueH0sJHtwdC55fSlgKTtcbiAgICAgIGlmIChrID49IDEpIHtcbiAgICAgICAgc3AuZWwucmVtb3ZlKCk7XG4gICAgICAgIHNwcml0ZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoc3ByaXRlcy5sZW5ndGgpIHJhZiA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwKTtcbiAgfVxuICBcbiAgZHJhdygpO1xuICBwYWludCgpO1xuICBcbiAgaWYgKGN0eC5oc3BhY2luZy5wY3QpIHtcbiAgICBjb25zdCB0YXJnZXQgPSBzY3JvbGwuY2xpZW50V2lkdGggKiBjdHguaHNwYWNpbmcucGN0IC8gMTAwO1xuICAgIGlmICh0YXJnZXQgPiAwKSB7XG4gICAgICBoZ2FwID0gc29sdmVHYXAoYywgY3R4LnZnYXAsIHRhcmdldCk7XG4gICAgICBkcmF3KCk7XG4gICAgICBwYWludCgpO1xuICAgIH1cbiAgfVxuICBcbiAgbGV0IHJvID0gbnVsbDtcbiAgaWYgKGN0eC5oc3BhY2luZy5wY3QgJiYgdHlwZW9mIFJlc2l6ZU9ic2VydmVyICE9PSBcInVuZGVmaW5lZFwiKSB7XG4gICAgbGV0IGxhc3RXID0gMCwgcGVuZGluZyA9IGZhbHNlO1xuICAgIHJvID0gbmV3IFJlc2l6ZU9ic2VydmVyKChlbnRyaWVzKSA9PiB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IHcgPSBlbnRyaWVzWzBdLmNvbnRlbnRSZWN0LndpZHRoO1xuICAgICAgaWYgKCF3IHx8IE1hdGguYWJzKHcgLSBsYXN0VykgPCAyIHx8IHBlbmRpbmcpIHJldHVybjtcbiAgICAgIGxhc3RXID0gdztcbiAgICAgIHBlbmRpbmcgPSB0cnVlO1xuICAgICAgbGF0ZXIoKCkgPT4ge1xuICAgICAgICBwZW5kaW5nID0gZmFsc2U7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgICAgICBoZ2FwID0gc29sdmVHYXAoYywgY3R4LnZnYXAsIHcgKiBjdHguaHNwYWNpbmcucGN0IC8gMTAwKTtcbiAgICAgICAgZHJhdygpO1xuICAgICAgICBwYWludCgpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gICAgcm8ub2JzZXJ2ZShzY3JvbGwpO1xuICB9XG4gIFxuICByZXR1cm4ge1xuICAgIHNpbSxcbiAgICBwYWludCxcbiAgICBnZXRTdmc6ICgpID0+IHN2Z0VsLFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzaW0uZGlzcG9zZSgpO1xuICAgICAgaWYgKHJhZikgY2FuY2VsQW5pbWF0aW9uRnJhbWUocmFmKTtcbiAgICAgIGlmIChybykgcm8uZGlzY29ubmVjdCgpO1xuICAgIH1cbiAgfTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL3RpbWluZy5qc1xuaW1wb3J0IHsgaCwgcywgbGF0ZXIgfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IGFkZEV4cG9ydEJ1dHRvbiB9IGZyb20gXCIuL2V4cG9ydC1pbWFnZS5qc1wiO1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVRpbWluZyhwYXJlbnQsIHNpZ25hbHMsIGtpbmRzLCBhcHApIHtcbiAgY29uc3QgYm94ID0gaChcImRpdlwiLCBcImxnLXRpbWluZ1wiLCBwYXJlbnQpO1xuICBjb25zdCBoZWFkID0gaChcImRpdlwiLCBcImxnLXRpdGxlXCIsIGJveCk7XG4gIGgoXCJzcGFuXCIsIFwiXCIsIGhlYWQsIFwiVGltaW5nIGdyYXBoXCIpO1xuICBjb25zdCBjbGVhckJ0biA9IGgoXCJidXR0b25cIiwgXCJsZy1zbWFsbFwiLCBoZWFkLCBcImNsZWFyXCIpO1xuICBjb25zdCBob3N0ID0gaChcImRpdlwiLCBcImxnLXNjcm9sbFwiLCBib3gpO1xuICBsZXQgdDAgPSBwZXJmb3JtYW5jZS5ub3coKSwgbGFzdCA9IDAsIGhpc3QgPSB7fSwgcXVldWVkID0gZmFsc2UsIHN2Z0VsID0gbnVsbCwgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IGxhc3RWYWxzID0gKCkgPT4gKHt9KTtcbiAgYWRkRXhwb3J0QnV0dG9uKGhlYWQsIGFwcCwgKCkgPT4gc3ZnRWwsIFwidGltaW5nLWdyYXBoXCIpO1xuICBjb25zdCBzY2hlZHVsZSA9ICgpID0+IHtcbiAgICBpZiAoIXF1ZXVlZCkge1xuICAgICAgcXVldWVkID0gdHJ1ZTtcbiAgICAgIGxhdGVyKCgpID0+IHtcbiAgICAgICAgcXVldWVkID0gZmFsc2U7XG4gICAgICAgIGlmICghZGlzcG9zZWQpIGRyYXcoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfTtcbiAgZnVuY3Rpb24gYmVnaW4odmFscykge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHQwID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgbGFzdCA9IDA7XG4gICAgaGlzdCA9IHt9O1xuICAgIHNpZ25hbHMuZm9yRWFjaCgobikgPT4ge1xuICAgICAgaGlzdFtuXSA9IFtbMCwgdmFsc1tuXV1dO1xuICAgIH0pO1xuICAgIHNjaGVkdWxlKCk7XG4gIH1cbiAgZnVuY3Rpb24gcmVjb3JkKHNpZywgdikge1xuICAgIGlmIChkaXNwb3NlZCB8fCAhaGlzdFtzaWddKSByZXR1cm47XG4gICAgY29uc3QgaDIgPSBoaXN0W3NpZ107XG4gICAgaWYgKGgyLmxlbmd0aCAmJiBoMltoMi5sZW5ndGggLSAxXVsxXSA9PT0gdikgcmV0dXJuO1xuICAgIGNvbnN0IHQgPSAocGVyZm9ybWFuY2Uubm93KCkgLSB0MCkgLyAxZTM7XG4gICAgaDIucHVzaChbdCwgdl0pO1xuICAgIGxhc3QgPSBNYXRoLm1heChsYXN0LCB0KTtcbiAgICBzY2hlZHVsZSgpO1xuICB9XG4gIGZ1bmN0aW9uIGRyYXcoKSB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaG9zdC50ZXh0Q29udGVudCA9IFwiXCI7XG4gICAgY29uc3QgVyA9IDY0MCwgTEJMID0gODQsIFJIID0gMjIsIFBBRCA9IDEwO1xuICAgIGNvbnN0IFQgPSBNYXRoLm1heCgxLCBsYXN0ICogMS4xICsgMC4yKTtcbiAgICBjb25zdCBIID0gc2lnbmFscy5sZW5ndGggKiBSSCArIDI4O1xuICAgIGNvbnN0IHggPSAodCkgPT4gTEJMICsgdCAvIFQgKiAoVyAtIExCTCAtIFBBRCk7XG4gICAgY29uc3Qgc3ZnID0gcyhcInN2Z1wiLCB7IGNsYXNzOiBcImxnLXN2Z1wiLCB2aWV3Qm94OiBgMCAwICR7V30gJHtIfWAsIHdpZHRoOiBXLCBoZWlnaHQ6IEggfSwgaG9zdCk7XG4gICAgc3ZnRWwgPSBzdmc7XG4gICAgY29uc3Qgc3RlcCA9IFswLjEsIDAuMiwgMC41LCAxLCAyLCA1LCAxMCwgMjBdLmZpbmQoKHN0KSA9PiBUIC8gc3QgPD0gMTApIHx8IDIwO1xuICAgIGZvciAobGV0IHQgPSAwOyB0IDw9IFQgKyAxZS05OyB0ICs9IHN0ZXApIHtcbiAgICAgIHMoXCJsaW5lXCIsIHsgY2xhc3M6IFwibGctZ3JpZFwiLCB4MTogeCh0KSwgeDI6IHgodCksIHkxOiA0LCB5MjogSCAtIDE4IH0sIHN2Zyk7XG4gICAgICBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLW11dGVkXCIsIHg6IHgodCksIHk6IEggLSA2LCBcInRleHQtYW5jaG9yXCI6IFwibWlkZGxlXCIgfSwgc3ZnLCBNYXRoLnJvdW5kKHQgKiAxMDApIC8gMTAwICsgXCJzXCIpO1xuICAgIH1cbiAgICBzaWduYWxzLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICAgIGNvbnN0IHRvcCA9IDYgKyBpICogUkggKyAzLCBib3QgPSA2ICsgaSAqIFJIICsgUkggLSA1O1xuICAgICAgY29uc3QgeSA9ICh2KSA9PiB2ID8gdG9wIDogYm90O1xuICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1sYWJlbFwiLCB4OiBMQkwgLSA4LCB5OiBib3QsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBzdmcsIG4pO1xuICAgICAgY29uc3QgcHRzID0gW107XG4gICAgICBmb3IgKGNvbnN0IFt0LCB2XSBvZiBoaXN0W25dIHx8IFtdKSB7XG4gICAgICAgIGNvbnN0IHByZXYgPSBwdHNbcHRzLmxlbmd0aCAtIDFdO1xuICAgICAgICBpZiAocHJldiAmJiBwcmV2WzBdID09PSB0ICYmIHByZXZbMV0gPT09IHYpIGNvbnRpbnVlO1xuICAgICAgICBpZiAocHJldiAmJiBwcmV2WzBdID09PSB0KSBwcmV2WzFdID0gdjtcbiAgICAgICAgZWxzZSBwdHMucHVzaChbdCwgdl0pO1xuICAgICAgfVxuICAgICAgaWYgKCFwdHMubGVuZ3RoKSByZXR1cm47XG4gICAgICBsZXQgZCA9IGBNJHt4KHB0c1swXVswXSl9LCR7eShwdHNbMF1bMV0pfWA7XG4gICAgICBmb3IgKGxldCBrID0gMTsgayA8IHB0cy5sZW5ndGg7IGsrKykgZCArPSBgIEgke3gocHRzW2tdWzBdKX0gViR7eShwdHNba11bMV0pfWA7XG4gICAgICBkICs9IGAgSCR7eChUKX1gO1xuICAgICAgcyhcInBhdGhcIiwgeyBjbGFzczogXCJsZy13YXZlIFwiICsgKGtpbmRzW25dIHx8IFwiXCIpLCBkIH0sIHN2Zyk7XG4gICAgfSk7XG4gIH1cbiAgY2xlYXJCdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IGJlZ2luKGxhc3RWYWxzKCkpKTtcbiAgcmV0dXJuIHtcbiAgICBiZWdpbixcbiAgICByZWNvcmQsXG4gICAgc2V0TGFzdFZhbHMoZm4pIHtcbiAgICAgIGxhc3RWYWxzID0gZm47XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIH1cbiAgfTtcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL2NvbXBhY3QuanNcbmV4cG9ydCBmdW5jdGlvbiBjb21wYWN0Um93cyhjLCBhbGwpIHtcbiAgY29uc3QgbiA9IGMuaW5wdXRzLmxlbmd0aDtcbiAgbGV0IGN1ciA9IGFsbC5tYXAoKHIsIGkpID0+ICh7IHY6IGksIG1hc2s6IDAsIGtleTogYy5vdXRwdXRzLm1hcCgobykgPT4gcltvXSkuam9pbihcIlwiKSB9KSk7XG4gIGxldCBjaGFuZ2VkID0gdHJ1ZTtcbiAgd2hpbGUgKGNoYW5nZWQpIHtcbiAgICBjaGFuZ2VkID0gZmFsc2U7XG4gICAgY29uc3QgZ3JvdXBzID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXAoKTtcbiAgICBjdXIuZm9yRWFjaCgodCkgPT4ge1xuICAgICAgY29uc3QgayA9IHQubWFzayArIFwifFwiICsgdC5rZXk7XG4gICAgICBpZiAoIWdyb3Vwcy5oYXMoaykpIGdyb3Vwcy5zZXQoaywgLyogQF9fUFVSRV9fICovIG5ldyBNYXAoKSk7XG4gICAgICBncm91cHMuZ2V0KGspLnNldCh0LnYsIHQpO1xuICAgIH0pO1xuICAgIGNvbnN0IG5leHQgPSBbXSwgdXNlZCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2V0KCk7XG4gICAgZm9yIChjb25zdCBncnAgb2YgZ3JvdXBzLnZhbHVlcygpKSB7XG4gICAgICBmb3IgKGNvbnN0IHQgb2YgZ3JwLnZhbHVlcygpKSB7XG4gICAgICAgIGlmICh1c2VkLmhhcyh0KSkgY29udGludWU7XG4gICAgICAgIGxldCBtZXJnZWQgPSBmYWxzZTtcbiAgICAgICAgZm9yIChsZXQgYiA9IDA7IGIgPCBuICYmICFtZXJnZWQ7IGIrKykge1xuICAgICAgICAgIGNvbnN0IGJpdCA9IDEgPDwgYjtcbiAgICAgICAgICBpZiAodC5tYXNrICYgYml0KSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBwID0gZ3JwLmdldCh0LnYgXiBiaXQpO1xuICAgICAgICAgIGlmIChwICYmICF1c2VkLmhhcyhwKSkge1xuICAgICAgICAgICAgdXNlZC5hZGQodCk7XG4gICAgICAgICAgICB1c2VkLmFkZChwKTtcbiAgICAgICAgICAgIG5leHQucHVzaCh7IHY6IHQudiAmIH5iaXQsIG1hc2s6IHQubWFzayB8IGJpdCwga2V5OiB0LmtleSB9KTtcbiAgICAgICAgICAgIG1lcmdlZCA9IGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoIW1lcmdlZCkge1xuICAgICAgICAgIHVzZWQuYWRkKHQpO1xuICAgICAgICAgIG5leHQucHVzaCh0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBjdXIgPSBuZXh0O1xuICB9XG4gIHJldHVybiBjdXIuc29ydCgoYSwgYikgPT4gYS52IC0gYi52IHx8IGEubWFzayAtIGIubWFzayk7XG59XG5cbiIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvdWkvdGFibGUuanNcbmltcG9ydCB7IGggfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IGNvbXBhY3RSb3dzIH0gZnJvbSBcIi4uL2NvcmUvY29tcGFjdC5qc1wiO1xuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlclRhYmxlKHBhcmVudCwgYywgYWxsLCBjb21wYWN0KSB7XG4gIGNvbnN0IG4gPSBjLmlucHV0cy5sZW5ndGg7XG4gIGNvbnN0IHRhYmxlID0gaChcInRhYmxlXCIsIFwibGctdGFibGVcIiwgcGFyZW50KTtcbiAgY29uc3QgaGVhZCA9IGgoXCJ0clwiLCBcIlwiLCBoKFwidGhlYWRcIiwgXCJcIiwgdGFibGUpKTtcbiAgbGV0IGNvbHMsIHJvd3M7XG4gIGlmIChjb21wYWN0KSB7XG4gICAgY29scyA9IFsuLi5jLmlucHV0cy5tYXAoKHgpID0+ICh7IG46IHgsIGNsczogXCJcIiB9KSksIC4uLmMub3V0cHV0cy5tYXAoKHgsIGkpID0+ICh7IG46IHgsIGNsczogaSA9PT0gMCA/IFwibGctc2VwXCIgOiBcIlwiIH0pKV07XG4gICAgcm93cyA9IGNvbXBhY3RSb3dzKGMsIGFsbCkubWFwKCh0KSA9PiB7XG4gICAgICBjb25zdCBwYXR0ZXJuID0ge307XG4gICAgICBjLmlucHV0cy5mb3JFYWNoKCh4LCBrKSA9PiB7XG4gICAgICAgIGNvbnN0IGJpdCA9IDEgPDwgbiAtIDEgLSBrO1xuICAgICAgICBwYXR0ZXJuW3hdID0gdC5tYXNrICYgYml0ID8gXCJYXCIgOiB0LnYgJiBiaXQgPyAxIDogMDtcbiAgICAgIH0pO1xuICAgICAgY29uc3QgciA9IGFsbFt0LnZdO1xuICAgICAgcmV0dXJuIHsgdjogdC52LCBtYXNrOiB0Lm1hc2ssIHBhdHRlcm4sIGNlbGxzOiBbLi4uYy5pbnB1dHMubWFwKCh4KSA9PiBTdHJpbmcocGF0dGVyblt4XSkpLCAuLi5jLm91dHB1dHMubWFwKChvKSA9PiBTdHJpbmcocltvXSkpXSB9O1xuICAgIH0pO1xuICB9IGVsc2Uge1xuICAgIGNvbHMgPSBbXG4gICAgICAuLi5jLmlucHV0cy5tYXAoKHgpID0+ICh7IG46IHgsIGNsczogXCJcIiB9KSksXG4gICAgICAuLi5jLm1pZGRsZXMubWFwKCh4LCBpKSA9PiAoeyBuOiB4LCBjbHM6IFwibGctbWlkXCIgKyAoaSA9PT0gMCA/IFwiIGxnLXNlcFwiIDogXCJcIikgfSkpLFxuICAgICAgLi4uYy5vdXRwdXRzLm1hcCgoeCwgaSkgPT4gKHsgbjogeCwgY2xzOiBpID09PSAwID8gXCJsZy1zZXBcIiA6IFwiXCIgfSkpXG4gICAgXTtcbiAgICByb3dzID0gYWxsLm1hcCgociwgaSkgPT4ge1xuICAgICAgY29uc3QgcGF0dGVybiA9IHt9O1xuICAgICAgYy5pbnB1dHMuZm9yRWFjaCgoeCkgPT4ge1xuICAgICAgICBwYXR0ZXJuW3hdID0gclt4XTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHsgdjogaSwgbWFzazogMCwgcGF0dGVybiwgY2VsbHM6IGNvbHMubWFwKChjb2wpID0+IFN0cmluZyhyW2NvbC5uXSkpIH07XG4gICAgfSk7XG4gIH1cbiAgY29scy5mb3JFYWNoKChjb2wpID0+IGgoXCJ0aFwiLCBjb2wuY2xzLCBoZWFkLCBjb2wubikpO1xuICBjb25zdCB0Ym9keSA9IGgoXCJ0Ym9keVwiLCBcIlwiLCB0YWJsZSk7XG4gIGNvbnN0IHRycyA9IHJvd3MubWFwKChyb3cpID0+IHtcbiAgICBjb25zdCB0ciA9IGgoXCJ0clwiLCBcIlwiLCB0Ym9keSk7XG4gICAgcm93LmNlbGxzLmZvckVhY2goKHR4dCwgaykgPT4gaChcInRkXCIsIGNvbHNba10uY2xzLCB0ciwgdHh0KSk7XG4gICAgcmV0dXJuIHRyO1xuICB9KTtcbiAgcmV0dXJuIHtcbiAgICB0YWJsZSxcbiAgICByb3dzLFxuICAgIHRycyxcbiAgICBjb2xOYW1lczogY29scy5tYXAoKHgpID0+IHgubiksXG4gICAgbWFya0FjdGl2ZShpZHgpIHtcbiAgICAgIHJvd3MuZm9yRWFjaCgociwgaSkgPT4gdHJzW2ldLmNsYXNzTGlzdC50b2dnbGUoXCJsZy1hY3RpdmVcIiwgKGlkeCAmIH5yLm1hc2spID09PSByLnYpKTtcbiAgICB9XG4gIH07XG59XG5leHBvcnQgZnVuY3Rpb24gdGFibGVUb01hcmtkb3duKGNvbE5hbWVzLCBjZWxsUm93cykge1xuICBjb25zdCBlc2MgPSAoczIpID0+IFN0cmluZyhzMikucmVwbGFjZSgvXFx8L2csIFwiXFxcXHxcIik7XG4gIGNvbnN0IHJvdyA9IChjZWxscykgPT4gXCJ8IFwiICsgY2VsbHMubWFwKGVzYykuam9pbihcIiB8IFwiKSArIFwiIHxcIjtcbiAgY29uc3Qgc2VwID0gXCJ8IFwiICsgY29sTmFtZXMubWFwKCgpID0+IFwiOi06XCIpLmpvaW4oXCIgfCBcIikgKyBcIiB8XCI7XG4gIHJldHVybiBbcm93KGNvbE5hbWVzKSwgc2VwLCAuLi5jZWxsUm93cy5tYXAocm93KV0uam9pbihcIlxcblwiKTtcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9rbWFwLmpzXG5pbXBvcnQgeyBtYXRoLCBzLCBoLCBjbGlja2FibGUgfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IGFkZEV4cG9ydEJ1dHRvbiB9IGZyb20gXCIuL2V4cG9ydC1pbWFnZS5qc1wiO1xuaW1wb3J0IHsgY3ViZUxpdGVyYWxzLCBjdWJlTGF0ZXggfSBmcm9tIFwiLi4vY29yZS9taW5pbWl6ZS5qc1wiO1xuXG5leHBvcnQgY29uc3QgS0dSQVkgPSAoaykgPT4gayA9PT0gMCA/IFswXSA6IGsgPT09IDEgPyBbMCwgMV0gOiBbMCwgMSwgMywgMl07XG5leHBvcnQgY29uc3QgS0NPTE9SUyA9IFtcIiNlNTQ4NGRcIiwgXCIjM2I4MmY2XCIsIFwiIzMwYTQ2Y1wiLCBcIiNmNWE1MjRcIiwgXCIjOGU0ZWM2XCIsIFwiIzEyYTU5NFwiXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGttYXBBcmNzKGN1YmUsIG4sIHN0YXJ0VmFyLCBjb3VudCkge1xuICBjb25zdCBzaXplID0gMSA8PCBjb3VudCwgZyA9IEtHUkFZKGNvdW50KSwgcG9zID0gW107XG4gIGZvciAobGV0IHAgPSAwOyBwIDwgc2l6ZTsgcCsrKSB7XG4gICAgbGV0IG9rID0gdHJ1ZTtcbiAgICBmb3IgKGxldCBqID0gMDsgaiA8IGNvdW50ICYmIG9rOyBqKyspIHtcbiAgICAgIGNvbnN0IGJpdCA9IDEgPDwgbiAtIDEgLSAoc3RhcnRWYXIgKyBqKTtcbiAgICAgIGlmIChjdWJlLm1hc2sgJiBiaXQpIGNvbnRpbnVlO1xuICAgICAgaWYgKChjdWJlLnYgJiBiaXQgPyAxIDogMCkgIT09IChnW3BdID4+IGNvdW50IC0gMSAtIGogJiAxKSkgb2sgPSBmYWxzZTtcbiAgICB9XG4gICAgaWYgKG9rKSBwb3MucHVzaChwKTtcbiAgfVxuICBpZiAoIXBvcy5sZW5ndGgpIHJldHVybiBbXTtcbiAgaWYgKHBvcy5sZW5ndGggPT09IHNpemUpIHJldHVybiBbeyBhOiAwLCBiOiBzaXplIC0gMSwgb3BlbkE6IGZhbHNlLCBvcGVuQjogZmFsc2UgfV07XG4gIGNvbnN0IHJ1bnMgPSBbXTtcbiAgbGV0IHN0ID0gcG9zWzBdLCBwcmV2ID0gcG9zWzBdO1xuICBmb3IgKGxldCBpID0gMTsgaSA8IHBvcy5sZW5ndGg7IGkrKykge1xuICAgIGlmIChwb3NbaV0gPT09IHByZXYgKyAxKSBwcmV2ID0gcG9zW2ldO1xuICAgIGVsc2Uge1xuICAgICAgcnVucy5wdXNoKFtzdCwgcHJldl0pO1xuICAgICAgc3QgPSBwb3NbaV07XG4gICAgICBwcmV2ID0gcG9zW2ldO1xuICAgIH1cbiAgfVxuICBydW5zLnB1c2goW3N0LCBwcmV2XSk7XG4gIGlmIChydW5zLmxlbmd0aCA+IDEgJiYgcnVuc1swXVswXSA9PT0gMCAmJiBydW5zW3J1bnMubGVuZ3RoIC0gMV1bMV0gPT09IHNpemUgLSAxKSB7XG4gICAgcmV0dXJuIHJ1bnMubWFwKChyLCBpKSA9PiAoeyBhOiByWzBdLCBiOiByWzFdLCBvcGVuQTogaSA9PT0gMCwgb3BlbkI6IGkgPT09IHJ1bnMubGVuZ3RoIC0gMSB9KSk7XG4gIH1cbiAgcmV0dXJuIHJ1bnMubWFwKChyKSA9PiAoeyBhOiByWzBdLCBiOiByWzFdLCBvcGVuQTogZmFsc2UsIG9wZW5COiBmYWxzZSB9KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBvdXRsaW5lUGF0aCh4LCB5LCB3LCBoaCwgciwgb0wsIG9SLCBvVCwgb0IpIHtcbiAgY29uc3QgclRMID0gIW9UICYmICFvTCA/IHIgOiAwLCByVFIgPSAhb1QgJiYgIW9SID8gciA6IDAsIHJCUiA9ICFvQiAmJiAhb1IgPyByIDogMCwgckJMID0gIW9CICYmICFvTCA/IHIgOiAwO1xuICBjb25zdCBkID0gW107XG4gIGlmICghb1QpIGQucHVzaChgTSR7eCArIHJUTH0sJHt5fSBMJHt4ICsgdyAtIHJUUn0sJHt5fWApO1xuICBpZiAoclRSKSBkLnB1c2goYE0ke3ggKyB3IC0gclRSfSwke3l9IEEke3JUUn0sJHtyVFJ9IDAgMCAxICR7eCArIHd9LCR7eSArIHJUUn1gKTtcbiAgaWYgKCFvUikgZC5wdXNoKGBNJHt4ICsgd30sJHt5ICsgclRSfSBMJHt4ICsgd30sJHt5ICsgaGggLSByQlJ9YCk7XG4gIGlmIChyQlIpIGQucHVzaChgTSR7eCArIHd9LCR7eSArIGhoIC0gckJSfSBBJHtyQlJ9LCR7ckJSfSAwIDAgMSAke3ggKyB3IC0gckJSfSwke3kgKyBoaH1gKTtcbiAgaWYgKCFvQikgZC5wdXNoKGBNJHt4ICsgdyAtIHJCUn0sJHt5ICsgaGh9IEwke3ggKyByQkx9LCR7eSArIGhofWApO1xuICBpZiAockJMKSBkLnB1c2goYE0ke3ggKyByQkx9LCR7eSArIGhofSBBJHtyQkx9LCR7ckJMfSAwIDAgMSAke3h9LCR7eSArIGhoIC0gckJMfWApO1xuICBpZiAoIW9MKSBkLnB1c2goYE0ke3h9LCR7eSArIGhoIC0gckJMfSBMJHt4fSwke3kgKyByVEx9YCk7XG4gIGlmIChyVEwpIGQucHVzaChgTSR7eH0sJHt5ICsgclRMfSBBJHtyVEx9LCR7clRMfSAwIDAgMSAke3ggKyByVEx9LCR7eX1gKTtcbiAgcmV0dXJuIGQuam9pbihcIiBcIik7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBrbWFwUGllY2VzKGN1YmUsIG4sIGdyaWRWYXJzLCByb3dWYXJzLCBjb2xWYXJzLCBleHRyYSwgc2xpY2UpIHtcbiAgZm9yIChsZXQgaiA9IDA7IGogPCBleHRyYTsgaisrKSB7XG4gICAgY29uc3QgYml0ID0gMSA8PCBuIC0gMSAtIChncmlkVmFycyArIGopO1xuICAgIGlmIChjdWJlLm1hc2sgJiBiaXQpIGNvbnRpbnVlO1xuICAgIGlmICgoY3ViZS52ICYgYml0ID8gMSA6IDApICE9PSAoc2xpY2UgPj4gZXh0cmEgLSAxIC0gaiAmIDEpKSByZXR1cm4gW107XG4gIH1cbiAgY29uc3Qgcm93cyA9IGttYXBBcmNzKGN1YmUsIG4sIDAsIHJvd1ZhcnMpLCBjb2xzID0ga21hcEFyY3MoY3ViZSwgbiwgcm93VmFycywgY29sVmFycyk7XG4gIGNvbnN0IG91dCA9IFtdO1xuICByb3dzLmZvckVhY2goKHJhKSA9PiBjb2xzLmZvckVhY2goKGNhKSA9PiBvdXQucHVzaCh7XG4gICAgcjA6IHJhLmEsXG4gICAgcjE6IHJhLmIsXG4gICAgYzA6IGNhLmEsXG4gICAgYzE6IGNhLmIsXG4gICAgb1Q6IHJhLm9wZW5BLFxuICAgIG9COiByYS5vcGVuQixcbiAgICBvTDogY2Eub3BlbkEsXG4gICAgb1I6IGNhLm9wZW5CXG4gIH0pKSk7XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJLbWFwcyhwYXJlbnQsIGMsIGFsbCwgZXhwcnMsIGN0eCkge1xuICBjb25zdCBuID0gYy5pbnB1dHMubGVuZ3RoO1xuICBpZiAobiA8IDIgfHwgbiA+IDYpIHtcbiAgICBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCBwYXJlbnQsIFwiS2FybmF1Z2ggbWFwcyBhcmUgZHJhd24gZm9yIDIgdG8gNiBpbnB1dHMuXCIpO1xuICAgIHJldHVybiBudWxsO1xuICB9XG4gIGNvbnN0IGdyaWRWYXJzID0gTWF0aC5taW4obiwgNCksIHJvd1ZhcnMgPSBNYXRoLmZsb29yKGdyaWRWYXJzIC8gMiksIGNvbFZhcnMgPSBncmlkVmFycyAtIHJvd1ZhcnMsIGV4dHJhID0gbiAtIGdyaWRWYXJzO1xuICBjb25zdCBuUiA9IDEgPDwgcm93VmFycywgbkMgPSAxIDw8IGNvbFZhcnM7XG4gIGNvbnN0IENXID0gNDYsIENIID0gMzgsIExCTFcgPSA2NCwgSERSSCA9IDQ0O1xuICBjb25zdCBiaXRzID0gKHYsIGspID0+IGsgPyB2LnRvU3RyaW5nKDIpLnBhZFN0YXJ0KGssIFwiMFwiKSA6IFwiXCI7XG4gIGNvbnN0IGNlbGxJbmRleCA9IChyZywgY2csIHNsaWNlKSA9PiB7XG4gICAgbGV0IG0gPSAwO1xuICAgIGNvbnN0IHB1dCA9ICh2YWwsIHN0YXJ0SywgY291bnQpID0+IHtcbiAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgY291bnQ7IGorKykgbSB8PSAodmFsID4+IGNvdW50IC0gMSAtIGogJiAxKSA8PCBuIC0gMSAtIChzdGFydEsgKyBqKTtcbiAgICB9O1xuICAgIHB1dChyZywgMCwgcm93VmFycyk7XG4gICAgcHV0KGNnLCByb3dWYXJzLCBjb2xWYXJzKTtcbiAgICBwdXQoc2xpY2UsIGdyaWRWYXJzLCBleHRyYSk7XG4gICAgcmV0dXJuIG07XG4gIH07XG4gIGNvbnN0IGFjdGl2ZXMgPSBbXTtcbiAgZXhwcnMuZm9yRWFjaCgoZSkgPT4ge1xuICAgIGNvbnN0IGJsayA9IGgoXCJkaXZcIiwgXCJsZy1rbWFwLWJsb2NrXCIsIHBhcmVudCk7XG4gICAgY29uc3QgaGVhZCA9IGgoXCJkaXZcIiwgXCJsZy10aXRsZVwiLCBibGspO1xuICAgIGgoXCJzcGFuXCIsIFwiXCIsIGhlYWQsIGBLYXJuYXVnaCBtYXA6ICR7ZS5uYW1lfWApO1xuICAgIGlmIChlLmNvdi5jb25zdCAhPT0gdm9pZCAwKSB7XG4gICAgICBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCBibGssIGAke2UubmFtZX0gaXMgY29uc3RhbnQgJHtlLmNvdi5jb25zdH1gKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaChcInNwYW5cIiwgXCJsZy1tdXRlZC10ZXh0XCIsIGhlYWQsIGUuY292LmV4YWN0ID8gXCIgIG1pbmltYWwgY292ZXIgXCIgOiBcIiAgbmVhci1taW5pbWFsIGNvdmVyIFwiKTtcbiAgICBjb25zdCBzdmdzID0gW107XG4gICAgYWRkRXhwb3J0QnV0dG9uKGhlYWQsIGN0eC5hcHAsICgpID0+IHN2Z3NbMF0sIFwia2FybmF1Z2gtXCIgKyBlLm5hbWUpO1xuICAgIGNvbnN0IG1hcHMgPSBoKFwiZGl2XCIsIFwibGcta21hcHNcIiwgYmxrKTtcbiAgICBmb3IgKGxldCBzbGljZSA9IDA7IHNsaWNlIDwgMSA8PCBleHRyYTsgc2xpY2UrKykge1xuICAgICAgY29uc3QgaG9sZGVyID0gaChcImRpdlwiLCBcImxnLWttYXAtaG9sZGVyXCIsIG1hcHMpO1xuICAgICAgY29uc3QgVyA9IExCTFcgKyBuQyAqIENXICsgOCwgSCA9IEhEUkggKyBuUiAqIENIICsgODtcbiAgICAgIGNvbnN0IHN2ZyA9IHMoXCJzdmdcIiwgeyBjbGFzczogXCJsZy1zdmcgbGcta21hcFwiLCB2aWV3Qm94OiBgMCAwICR7V30gJHtIfWAsIHdpZHRoOiBXLCBoZWlnaHQ6IEggfSwgaG9sZGVyKTtcbiAgICAgIHN2Z3MucHVzaChzdmcpO1xuICAgICAgcyhcImxpbmVcIiwgeyBjbGFzczogXCJsZy1rbGluZVwiLCB4MTogMCwgeTE6IDAsIHgyOiBMQkxXLCB5MjogSERSSCB9LCBzdmcpO1xuICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1rbGFiZWxcIiwgeDogTEJMVyAtIDYsIHk6IDE1LCBcInRleHQtYW5jaG9yXCI6IFwiZW5kXCIgfSwgc3ZnLCBjLmlucHV0cy5zbGljZShyb3dWYXJzLCBncmlkVmFycykuam9pbihcIlwiKSk7XG4gICAgICBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWtsYWJlbFwiLCB4OiA2LCB5OiBIRFJIIC0gNyB9LCBzdmcsIGMuaW5wdXRzLnNsaWNlKDAsIHJvd1ZhcnMpLmpvaW4oXCJcIikpO1xuICAgICAgS0dSQVkoY29sVmFycykuZm9yRWFjaCgoY2csIGopID0+IHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGcta2NvZGVcIiwgeDogTEJMVyArIChqICsgMC41KSAqIENXLCB5OiBIRFJIIC0gOCwgXCJ0ZXh0LWFuY2hvclwiOiBcIm1pZGRsZVwiIH0sIHN2ZywgYml0cyhjZywgY29sVmFycykpKTtcbiAgICAgIEtHUkFZKHJvd1ZhcnMpLmZvckVhY2goKHJnLCBpKSA9PiBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWtjb2RlXCIsIHg6IExCTFcgLSA4LCB5OiBIRFJIICsgKGkgKyAwLjUpICogQ0ggKyA0LCBcInRleHQtYW5jaG9yXCI6IFwiZW5kXCIgfSwgc3ZnLCBiaXRzKHJnLCByb3dWYXJzKSkpO1xuICAgICAgXG4gICAgICBLR1JBWShyb3dWYXJzKS5mb3JFYWNoKChyZywgaSkgPT4gS0dSQVkoY29sVmFycykuZm9yRWFjaCgoY2csIGopID0+IHtcbiAgICAgICAgY29uc3QgbSA9IGNlbGxJbmRleChyZywgY2csIHNsaWNlKSwgdmFsID0gYWxsW21dW2UubmFtZV07XG4gICAgICAgIGNvbnN0IHJlY3QgPSBzKFwicmVjdFwiLCB7IGNsYXNzOiBcImxnLWtjZWxsXCIsIHg6IExCTFcgKyBqICogQ1csIHk6IEhEUkggKyBpICogQ0gsIHdpZHRoOiBDVywgaGVpZ2h0OiBDSCB9LCBzdmcpO1xuICAgICAgICBcbiAgICAgICAgY29uc3QgaXNEb250Q2FyZSA9IHZhbCA9PT0gLTE7XG4gICAgICAgIC8vIFVzZSBTVkctc3BlY2lmaWMgY2xhc3MgZm9yIERvbid0IENhcmUgKFgpXG4gICAgICAgIGNvbnN0IHRleHRDbGFzcyA9IFwibGcta3ZhbFwiICsgKHZhbCA9PT0gMSA/IFwiIG9uZVwiIDogXCJcIikgKyAoaXNEb250Q2FyZSA/IFwiIGxnLWt2YWwteFwiIDogXCJcIik7XG4gICAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IHRleHRDbGFzcywgeDogTEJMVyArIChqICsgMC41KSAqIENXLCB5OiBIRFJIICsgKGkgKyAwLjUpICogQ0ggKyA1LCBcInRleHQtYW5jaG9yXCI6IFwibWlkZGxlXCIgfSwgc3ZnLCBpc0RvbnRDYXJlID8gXCJYXCIgOiBTdHJpbmcodmFsKSk7XG4gICAgICAgIFxuICAgICAgICAvLyBBZGQgY2VsbCBudW1iZXIgaW4gdGhlIGJvdHRvbSByaWdodCBjb3JuZXIgd2l0aCB0aGUgbmV3IGludmVydGVkIGNsYXNzXG4gICAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGcta251bVwiLCB4OiBMQkxXICsgKGogKyAxKSAqIENXIC0gNCwgeTogSERSSCArIChpICsgMSkgKiBDSCAtIDQsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBzdmcsIFN0cmluZyhtKSk7XG5cbiAgICAgICAgY2xpY2thYmxlKHJlY3QsICgpID0+IGN0eC5vblBpY2sobSkpO1xuICAgICAgICBhY3RpdmVzLnB1c2goeyByZWN0LCBtIH0pO1xuICAgICAgfSkpO1xuICAgICAgXG4gICAgICBlLmNvdi5jb3Zlci5mb3JFYWNoKChjYiwgZ2kpID0+IHtcbiAgICAgICAgY29uc3QgY29sb3IgPSBLQ09MT1JTW2dpICUgS0NPTE9SUy5sZW5ndGhdLCBpbnNldCA9IDMgKyBnaSAlIDMgKiAzO1xuICAgICAgICBrbWFwUGllY2VzKGNiLCBuLCBncmlkVmFycywgcm93VmFycywgY29sVmFycywgZXh0cmEsIHNsaWNlKS5mb3JFYWNoKChwKSA9PiB7XG4gICAgICAgICAgY29uc3QgeDAgPSBMQkxXICsgcC5jMCAqIENXICsgKHAub0wgPyAwIDogaW5zZXQpLCB4MSA9IExCTFcgKyAocC5jMSArIDEpICogQ1cgLSAocC5vUiA/IDAgOiBpbnNldCk7XG4gICAgICAgICAgY29uc3QgeTAgPSBIRFJIICsgcC5yMCAqIENIICsgKHAub1QgPyAwIDogaW5zZXQpLCB5MSA9IEhEUkggKyAocC5yMSArIDEpICogQ0ggLSAocC5vQiA/IDAgOiBpbnNldCk7XG4gICAgICAgICAgcyhcInJlY3RcIiwgeyBjbGFzczogXCJsZy1rZmlsbFwiLCB4OiB4MCwgeTogeTAsIHdpZHRoOiB4MSAtIHgwLCBoZWlnaHQ6IHkxIC0geTAsIHJ4OiA4LCBmaWxsOiBjb2xvciB9LCBzdmcpO1xuICAgICAgICAgIHMoXCJwYXRoXCIsIHsgY2xhc3M6IFwibGcta2dyb3VwXCIsIGQ6IG91dGxpbmVQYXRoKHgwLCB5MCwgeDEgLSB4MCwgeTEgLSB5MCwgOCwgcC5vTCwgcC5vUiwgcC5vVCwgcC5vQiksIHN0cm9rZTogY29sb3IgfSwgc3ZnKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIGlmIChleHRyYSkgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1rY29kZVwiLCB4OiBXIC0gNiwgeTogMTQsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBzdmcsIGMuaW5wdXRzLnNsaWNlKGdyaWRWYXJzKS5qb2luKFwiXCIpICsgXCI9XCIgKyBiaXRzKHNsaWNlLCBleHRyYSkpO1xuICAgIH1cbiAgICBjb25zdCBsZWdlbmQgPSBoKFwiZGl2XCIsIFwibGctbGVnZW5kXCIsIGJsayk7XG4gICAgZS5jb3YuY292ZXIuZm9yRWFjaCgoY2IsIGdpKSA9PiB7XG4gICAgICBjb25zdCBpdGVtID0gaChcInNwYW5cIiwgXCJsZy1sZWdlbmQtaXRlbVwiLCBsZWdlbmQpO1xuICAgICAgaChcInNwYW5cIiwgXCJsZy1zd2F0Y2hcIiwgaXRlbSkuc3R5bGUuYmFja2dyb3VuZCA9IEtDT0xPUlNbZ2kgJSBLQ09MT1JTLmxlbmd0aF07XG4gICAgICBtYXRoKGN1YmVMYXRleChjLCBjYiksIGl0ZW0pO1xuICAgIH0pO1xuICB9KTtcbiAgcmV0dXJuIHsgbWFya0FjdGl2ZShpZHgpIHtcbiAgICBhY3RpdmVzLmZvckVhY2goKGEpID0+IGEucmVjdC5jbGFzc0xpc3QudG9nZ2xlKFwibGcta2FjdGl2ZVwiLCBhLm0gPT09IGlkeCkpO1xuICB9IH07XG59Il0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQ0EsSUFBQUEsbUJBQXVCOzs7QUNBaEIsSUFBTSxRQUFRO0FBQUEsRUFDbkIsS0FBSyxFQUFFLEtBQUssR0FBRyxPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUksQ0FBQyxNQUFNLEVBQUUsTUFBTSxDQUFDLE1BQU0sQ0FBQyxFQUFFO0FBQUEsRUFDdEUsTUFBTSxFQUFFLEtBQUssR0FBRyxPQUFPLE9BQU8sS0FBSyxNQUFNLElBQUksQ0FBQyxNQUFNLENBQUMsRUFBRSxNQUFNLENBQUMsTUFBTSxDQUFDLEVBQUU7QUFBQSxFQUN2RSxJQUFJLEVBQUUsS0FBSyxHQUFHLE9BQU8sTUFBTSxLQUFLLE9BQU8sSUFBSSxDQUFDLE1BQU0sRUFBRSxLQUFLLENBQUMsTUFBTSxDQUFDLEVBQUU7QUFBQSxFQUNuRSxLQUFLLEVBQUUsS0FBSyxHQUFHLE9BQU8sTUFBTSxLQUFLLE1BQU0sSUFBSSxDQUFDLE1BQU0sQ0FBQyxFQUFFLEtBQUssQ0FBQyxNQUFNLENBQUMsRUFBRTtBQUFBLEVBQ3BFLEtBQUssRUFBRSxLQUFLLEdBQUcsT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxTQUFTLE1BQU0sRUFBRTtBQUFBLEVBQ3hGLE1BQU0sRUFBRSxLQUFLLEdBQUcsT0FBTyxPQUFPLEtBQUssTUFBTSxJQUFJLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxTQUFTLE1BQU0sRUFBRTtBQUFBLEVBQ3hGLEtBQUssRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE9BQU8sT0FBTyxLQUFLLE1BQU0sSUFBSSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsRUFBRTtBQUFBLEVBQ2pFLEtBQUssRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLE9BQU8sT0FBTyxLQUFLLE9BQU8sSUFBSSxDQUFDLE1BQU0sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxFQUFFO0FBQUEsRUFDbkUsS0FBSztBQUFBLElBQ0gsS0FBSztBQUFBLElBQ0wsT0FBTztBQUFBLElBQ1AsS0FBSztBQUFBLElBQ0wsSUFBSSxDQUFDLE1BQU07QUFDVCxZQUFNLElBQUksRUFBRTtBQUNaLFVBQUksSUFBSTtBQUNSLGNBQVEsS0FBSyxLQUFLLElBQUk7QUFBRztBQUN6QixZQUFNLE9BQU8sRUFBRSxNQUFNLEdBQUcsSUFBSSxDQUFDO0FBQzdCLFVBQUksTUFBTTtBQUNWLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRztBQUFLLGNBQU8sT0FBTyxLQUFNLEVBQUUsSUFBSSxJQUFJLENBQUMsSUFBSSxJQUFJO0FBQ25FLGFBQU8sQ0FBQyxDQUFDLEtBQUssR0FBRztBQUFBLElBQ25CO0FBQUEsRUFDRjtBQUNGO0FBRU8sSUFBTSxlQUFlLENBQUM7QUFFdEIsU0FBUyxtQkFBbUI7QUFDakMsU0FBTyxLQUFLLFlBQVksRUFBRSxRQUFRLE9BQUs7QUFDckMsV0FBTyxNQUFNLENBQUM7QUFDZCxXQUFPLGFBQWEsQ0FBQztBQUFBLEVBQ3ZCLENBQUM7QUFDSDtBQUVPLFNBQVMsZ0JBQWdCLE1BQU0sS0FBSztBQUN6QyxRQUFNLFNBQVMsSUFBSTtBQUNuQixNQUFJLFNBQVMsTUFBTSxTQUFVLFNBQVMsT0FBUSxHQUFHO0FBQy9DLFVBQU0sSUFBSSxNQUFNLGVBQWUsSUFBSSxrREFBa0QsTUFBTSxHQUFHO0FBQUEsRUFDaEc7QUFDQSxRQUFNLFVBQVUsS0FBSyxLQUFLLE1BQU07QUFDaEMsYUFBVyxNQUFNLEtBQUs7QUFDcEIsUUFBSSxDQUFDLE1BQU0sRUFBRTtBQUFHLFlBQU0sSUFBSSxNQUFNLGVBQWUsSUFBSSxxQ0FBcUMsRUFBRSxHQUFHO0FBQUEsRUFDL0Y7QUFFQSxlQUFhLElBQUksSUFBSTtBQUFBLElBQ25CLEtBQUssSUFBSTtBQUFBLElBQ1QsS0FBSyxJQUFJO0FBQUEsSUFDVCxPQUFPO0FBQUEsSUFDUCxLQUFLO0FBQUEsSUFDTCxVQUFVO0FBQUEsSUFDVixJQUFJLENBQUMsTUFBTTtBQUNULFlBQU0sT0FBTyxFQUFFLE1BQU0sR0FBRyxDQUFDO0FBQ3pCLFVBQUksTUFBTTtBQUNWLGVBQVMsSUFBSSxHQUFHLElBQUksU0FBUztBQUFLLGNBQU8sT0FBTyxLQUFNLEVBQUUsSUFBSSxDQUFDLElBQUksSUFBSTtBQUNyRSxhQUFPLE1BQU0sSUFBSSxHQUFHLENBQUMsRUFBRSxHQUFHLElBQUk7QUFBQSxJQUNoQztBQUFBLEVBQ0Y7QUFDQSxRQUFNLElBQUksSUFBSSxhQUFhLElBQUk7QUFDakM7QUFFTyxJQUFNLFVBQVUsRUFBRSxLQUFLLFFBQVEsTUFBTSxPQUFPLElBQUksT0FBTyxLQUFLLE1BQU0sS0FBSyxRQUFRLE1BQU0sTUFBTTtBQUMzRixJQUFNLE9BQU8sRUFBRSxLQUFLLE9BQU8sTUFBTSxPQUFPLElBQUksTUFBTSxLQUFLLE1BQU0sS0FBSyxPQUFPLE1BQU0sTUFBTTtBQUNyRixJQUFNLFlBQVksRUFBRSxNQUFNLEdBQUcsS0FBSyxHQUFHLE1BQU0sR0FBRyxLQUFLLEVBQUU7OztBQzlEckQsSUFBTSxrQkFBa0I7QUFDeEIsSUFBTSxpQkFBaUI7QUFDdkIsSUFBTSxzQkFBc0I7QUFDNUIsSUFBTSxpQkFBaUI7QUFFdkIsSUFBTSxzQkFBc0I7QUFDNUIsSUFBTSx5QkFBeUI7QUFFL0IsSUFBTSxRQUFRO0FBQ2QsSUFBTSxRQUFRLENBQUMsR0FBRyxJQUFJLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksQ0FBQyxDQUFDO0FBQ3pELElBQU0scUJBQXFCO0FBQzNCLElBQU0sb0JBQW9CO0FBQzFCLElBQU0saUJBQWlCLENBQUMsY0FBYyxRQUFRLE9BQU8sT0FBTyxRQUFRLEtBQUs7QUFDekUsSUFBTSxlQUFlLENBQUMsU0FBUyxhQUFhLE1BQU07OztBQ1B6RCxJQUFJLFFBQVEsQ0FBQyxTQUFTLFFBQVEsV0FBVyxRQUFRLFFBQVE7QUFDekQsSUFBSSxpQkFBaUI7QUFFckIsU0FBUyxlQUFlLE1BQU0sR0FBRyxHQUFHO0FBQ2xDLFFBQU0sSUFBSSxLQUFLLE1BQU0sb0JBQW9CO0FBQ3pDLE1BQUksQ0FBQztBQUFHLFVBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyx1QkFBdUI7QUFDeEQsTUFBSSxPQUFPLEVBQUUsQ0FBQyxFQUFFLFlBQVk7QUFDNUIsUUFBTSxPQUFPLEVBQUUsQ0FBQyxFQUFFLFlBQVksRUFBRSxNQUFNLFFBQVEsRUFBRSxPQUFPLE9BQU87QUFDOUQsTUFBSSxTQUFTO0FBQVUsV0FBTztBQUM5QixNQUFJLEtBQUssV0FBVyxTQUFTLEdBQUc7QUFDOUIsU0FBSyxRQUFRLEtBQUssTUFBTSxDQUFDLENBQUM7QUFDMUIsV0FBTztBQUFBLEVBQ1Q7QUFDQSxVQUFRLE1BQU07QUFBQSxJQUNaLEtBQUs7QUFBUSxRQUFFLE9BQU87QUFBTTtBQUFBLElBQzVCLEtBQUssVUFBVTtBQUNiLFlBQU0sSUFBSSxLQUFLLENBQUMsS0FBSztBQUNyQixVQUFJLENBQUMsYUFBYSxTQUFTLENBQUM7QUFBRyxjQUFNLElBQUksTUFBTSxRQUFRLENBQUMsd0RBQXdEO0FBQ2hILFFBQUUsU0FBUztBQUNYO0FBQUEsSUFDRjtBQUFBLElBQ0EsS0FBSztBQUFBLElBQ0wsS0FBSztBQUNILFVBQUksQ0FBQyxLQUFLO0FBQVEsY0FBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLE9BQU8sSUFBSSxZQUFZLE1BQU0sS0FBSyxJQUFJLENBQUMsRUFBRTtBQUNwRixXQUFLLFFBQVEsQ0FBQyxNQUFNO0FBQ2xCLFlBQUksQ0FBQyxNQUFNLFNBQVMsQ0FBQztBQUFHLGdCQUFNLElBQUksTUFBTSxRQUFRLENBQUMsWUFBWSxJQUFJLEtBQUssQ0FBQyxNQUFNLE1BQU0sS0FBSyxJQUFJLENBQUMsR0FBRztBQUNoRyxTQUFDLFNBQVMsU0FBUyxFQUFFLE9BQU8sRUFBRSxNQUFNLElBQUksQ0FBQztBQUN6QyxTQUFDLFNBQVMsU0FBUyxFQUFFLE9BQU8sRUFBRSxNQUFNLE9BQU8sQ0FBQztBQUFBLE1BQzlDLENBQUM7QUFDRDtBQUFBLElBQ0YsS0FBSyxZQUFZO0FBQ2YsWUFBTSxJQUFJLEtBQUssQ0FBQyxLQUFLO0FBQ3JCLFVBQUksTUFBTTtBQUFPLFVBQUUsV0FBVztBQUFBLGVBQ3JCLGVBQWUsU0FBUyxDQUFDO0FBQUcsVUFBRSxXQUFXO0FBQUE7QUFDN0MsY0FBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLHVCQUF1QixlQUFlLEtBQUssSUFBSSxDQUFDLFNBQVM7QUFDdkY7QUFBQSxJQUNGO0FBQUEsSUFDQSxLQUFLO0FBQVcsUUFBRSxVQUFVLEtBQUssQ0FBQyxNQUFNO0FBQU87QUFBQSxJQUMvQyxLQUFLO0FBQVcsUUFBRSxVQUFVLEtBQUssQ0FBQyxNQUFNO0FBQU87QUFBQSxJQUMvQyxLQUFLLFNBQVM7QUFDWixZQUFNLElBQUksS0FBSyxDQUFDO0FBQ2hCLFVBQUksTUFBTTtBQUFPLFVBQUUsUUFBUTtBQUFBLGVBQ2xCLE1BQU07QUFBVSxVQUFFLFFBQVE7QUFBQSxXQUM5QjtBQUNILGNBQU0sSUFBSSxPQUFPLENBQUM7QUFDbEIsWUFBSSxDQUFDLEtBQUssQ0FBQyxPQUFPLFNBQVMsQ0FBQyxLQUFLLElBQUksTUFBTSxJQUFJO0FBQUksZ0JBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxnREFBZ0Q7QUFDNUgsVUFBRSxRQUFRLElBQUksSUFBSSxLQUFLO0FBQUEsTUFDekI7QUFDQTtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQ0UsWUFBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLHlCQUF5QixJQUFJLGlCQUFpQixjQUFjLEVBQUU7QUFBQSxFQUMzRjtBQUNGO0FBRU8sU0FBUyxTQUFTLE9BQU8sUUFBUTtBQUN0QyxRQUFNLFNBQVMsQ0FBQztBQUNoQixRQUFNLFFBQVEsQ0FBQyxNQUFNO0FBQUUsV0FBTyxFQUFFLEdBQUcsSUFBSTtBQUFBLEVBQUcsQ0FBQztBQUMzQyxRQUFNLE9BQU8sb0JBQUksSUFBSTtBQUNyQixRQUFNLFFBQVEsQ0FBQyxNQUFNLEVBQUUsSUFBSSxRQUFRLENBQUMsTUFBTSxLQUFLLElBQUksQ0FBQyxDQUFDLENBQUM7QUFDdEQsTUFBSSxDQUFDLFFBQVE7QUFDWCxhQUFTLENBQUM7QUFDVixVQUFNLFFBQVEsQ0FBQyxNQUFNLEVBQUUsSUFBSSxRQUFRLENBQUMsTUFBTTtBQUN4QyxVQUFJLENBQUMsT0FBTyxDQUFDLEtBQUssQ0FBQyxPQUFPLFNBQVMsQ0FBQztBQUFHLGVBQU8sS0FBSyxDQUFDO0FBQUEsSUFDdEQsQ0FBQyxDQUFDO0FBQUEsRUFDSjtBQUNBLFFBQU0sUUFBUSxJQUFJLElBQUksTUFBTTtBQUM1QixRQUFNLFFBQVEsQ0FBQztBQUNmLE1BQUksVUFBVSxNQUFNLE1BQU07QUFDMUIsU0FBTyxRQUFRLFFBQVE7QUFDckIsVUFBTSxRQUFRLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxJQUFJLE1BQU0sQ0FBQyxNQUFNLE1BQU0sSUFBSSxDQUFDLENBQUMsQ0FBQztBQUNwRSxRQUFJLENBQUMsTUFBTSxRQUFRO0FBQ2pCLFlBQU0sSUFBSSxNQUFNLHVEQUF1RCxRQUFRLElBQUksQ0FBQyxNQUFNLEVBQUUsR0FBRyxFQUFFLEtBQUssSUFBSSxDQUFDO0FBQUEsSUFDN0c7QUFDQSxVQUFNLFFBQVEsQ0FBQyxNQUFNO0FBQ25CLFlBQU0sSUFBSSxFQUFFLEdBQUc7QUFDZixZQUFNLEtBQUssQ0FBQztBQUFBLElBQ2QsQ0FBQztBQUNELGNBQVUsUUFBUSxPQUFPLENBQUMsTUFBTSxDQUFDLE1BQU0sU0FBUyxDQUFDLENBQUM7QUFBQSxFQUNwRDtBQUNBLFFBQU0sVUFBVSxNQUFNLElBQUksQ0FBQyxNQUFNLEVBQUUsR0FBRyxFQUFFLE9BQU8sQ0FBQyxNQUFNLENBQUMsS0FBSyxJQUFJLENBQUMsQ0FBQztBQUNsRSxRQUFNLFVBQVUsTUFBTSxJQUFJLENBQUMsTUFBTSxFQUFFLEdBQUcsRUFBRSxPQUFPLENBQUMsTUFBTSxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQ2pFLFNBQU8sRUFBRSxPQUFPLE9BQU8sUUFBUSxTQUFTLFNBQVMsUUFBUSxLQUFLO0FBQ2hFO0FBRU8sU0FBUyxNQUFNLEtBQUssUUFBUTtBQUNqQyxtQkFBaUI7QUFFakIsV0FBUyxPQUFPLE9BQU87QUFBQSxJQUNyQixXQUFXO0FBQUEsSUFDWCxVQUFVO0FBQUEsSUFDVixjQUFjO0FBQUEsRUFDaEIsR0FBRyxNQUFNO0FBRVQsUUFBTSxRQUFRLENBQUM7QUFDZixRQUFNLFNBQVMsQ0FBQztBQUNoQixRQUFNLE9BQU8sRUFBRSxNQUFNLG9CQUFJLElBQUksR0FBRyxNQUFNLG9CQUFJLElBQUksR0FBRyxVQUFVLE1BQU0sU0FBUyxNQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU0sUUFBUSxNQUFNLE1BQU0sTUFBTTtBQUV0SSxNQUFJLE1BQU0sSUFBSSxFQUFFLFFBQVEsQ0FBQyxLQUFLLE1BQU07QUFDbEMsVUFBTSxPQUFPLElBQUksUUFBUSxlQUFlLEVBQUUsRUFBRSxLQUFLO0FBQ2pELFFBQUksQ0FBQztBQUFNO0FBQ1gsVUFBTSxJQUFJLElBQUk7QUFDZCxRQUFJLEtBQUssQ0FBQyxNQUFNLEtBQUs7QUFDbkIscUJBQWUsTUFBTSxHQUFHLElBQUk7QUFDNUI7QUFBQSxJQUNGO0FBRUEsVUFBTSxTQUFTLEtBQUssTUFBTSxxREFBcUQ7QUFDL0UsUUFBSSxRQUFRO0FBQ1YsWUFBTSxPQUFPLE9BQU8sQ0FBQztBQUNyQixZQUFNLE1BQU0sT0FBTyxDQUFDLEVBQUUsTUFBTSxHQUFHLEVBQUUsSUFBSSxDQUFBQyxPQUFLQSxHQUFFLEtBQUssRUFBRSxZQUFZLENBQUM7QUFDaEUsVUFBSTtBQUNGLHdCQUFnQixNQUFNLEdBQUc7QUFBQSxNQUMzQixTQUFTLEdBQUc7QUFDVixjQUFNLElBQUksTUFBTSxRQUFRLENBQUMsS0FBSyxFQUFFLE9BQU8sRUFBRTtBQUFBLE1BQzNDO0FBQ0E7QUFBQSxJQUNGO0FBRUEsVUFBTSxJQUFJLEtBQUssTUFBTSxnREFBZ0Q7QUFDckUsUUFBSSxDQUFDO0FBQUcsWUFBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLHFDQUFxQztBQUV0RSxVQUFNLE1BQU0sRUFBRSxDQUFDLEVBQUUsTUFBTSxRQUFRLEVBQUUsSUFBSSxDQUFDLE1BQU0sRUFBRSxLQUFLLENBQUMsRUFBRSxPQUFPLE9BQU87QUFDcEUsVUFBTSxPQUFPLEVBQUUsQ0FBQyxFQUFFLE1BQU0sUUFBUSxFQUFFLElBQUksQ0FBQyxNQUFNLEVBQUUsS0FBSyxDQUFDLEVBQUUsT0FBTyxPQUFPO0FBRXJFLFFBQUksVUFBVSxFQUFFLENBQUMsRUFBRSxLQUFLO0FBQ3hCLFFBQUksWUFBWSxRQUFRLFlBQVk7QUFFcEMsVUFBTSxVQUFVO0FBQUEsTUFDZCxLQUFLO0FBQUEsTUFBTyxNQUFNO0FBQUEsTUFDbEIsS0FBSztBQUFBLE1BQU0sTUFBTTtBQUFBLE1BQ2pCLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUFPLEtBQUs7QUFBQSxNQUNqQixlQUFlO0FBQUEsTUFBTyxPQUFPO0FBQUEsSUFDL0I7QUFFQSxRQUFJLE9BQU8sUUFBUSxTQUFTLEtBQUs7QUFDakMsUUFBSSxPQUFPLE1BQU0sSUFBSTtBQUVyQixRQUFJLENBQUMsUUFBUSxNQUFNLE9BQU8sR0FBRztBQUMzQixhQUFPO0FBQ1AsYUFBTyxNQUFNLE9BQU87QUFBQSxJQUN0QjtBQUVBLFFBQUksQ0FBQztBQUFNLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxtQkFBbUIsRUFBRSxDQUFDLENBQUMsaUJBQWlCLE9BQU8sS0FBSyxLQUFLLEVBQUUsS0FBSyxJQUFJLENBQUMsRUFBRTtBQUMzRyxRQUFJLEtBQUssV0FBVztBQUFHLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQywwQ0FBMEM7QUFDMUYsUUFBSSxJQUFJLFNBQVMsS0FBSztBQUFLLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxLQUFLLElBQUksbUJBQW1CLEtBQUssR0FBRyxXQUFXO0FBQ25HLFFBQUksS0FBSyxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUssWUFBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLEtBQUssSUFBSSxrQkFBa0IsS0FBSyxHQUFHLFNBQVM7QUFFNUcsUUFBSSxTQUFTLFNBQVMsTUFBTSxJQUFJLEVBQUUsVUFBVSxPQUFPO0FBQ2pELFVBQUksSUFBSSxTQUFTLE9BQU8sZ0JBQWdCLENBQUMsTUFBTSxJQUFJLEVBQUUsVUFBVTtBQUM3RCxjQUFNLElBQUksTUFBTSxRQUFRLENBQUMsdUJBQXVCLE9BQU8sWUFBWSwrQ0FBK0M7QUFBQSxNQUNwSDtBQUFBLElBQ0YsV0FBVyxJQUFJLFNBQVMsZ0JBQWdCO0FBQ3RDLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxhQUFhLGNBQWMsa0JBQWtCO0FBQUEsSUFDeEU7QUFFQSxlQUFXLEtBQUssQ0FBQyxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUc7QUFDakMsVUFBSSxDQUFDLE1BQU0sS0FBSyxDQUFDO0FBQUcsY0FBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLDBCQUEwQixDQUFDLEdBQUc7QUFBQSxJQUM3RTtBQUVBLFVBQU0sTUFBTSxLQUFLLENBQUM7QUFDbEIsUUFBSSxJQUFJLFNBQVMsR0FBRztBQUFHLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxNQUFNLEdBQUcsZ0NBQWdDO0FBQ3pGLFFBQUksT0FBTyxHQUFHO0FBQUcsWUFBTSxJQUFJLE1BQU0sUUFBUSxDQUFDLGFBQWEsR0FBRyxxQ0FBcUM7QUFDL0YsUUFBSSxNQUFNLFVBQVUsT0FBTyxVQUFVO0FBQ25DLFlBQU0sSUFBSSxNQUFNLFFBQVEsQ0FBQyxlQUFlLE9BQU8sUUFBUSwyREFBMkQsY0FBYyxHQUFHO0FBQUEsSUFDckk7QUFFQSxVQUFNLE9BQU8sRUFBRSxNQUFNLEtBQUssS0FBSyxNQUFNLEVBQUU7QUFDdkMsV0FBTyxHQUFHLElBQUk7QUFDZCxVQUFNLEtBQUssSUFBSTtBQUFBLEVBQ2pCLENBQUM7QUFFRCxNQUFJLENBQUMsTUFBTSxRQUFRO0FBQ2pCLFFBQUksS0FBSztBQUFNLGFBQU8sRUFBRSxPQUFPLENBQUMsR0FBRyxPQUFPLENBQUMsR0FBRyxRQUFRLENBQUMsR0FBRyxTQUFTLENBQUMsR0FBRyxTQUFTLENBQUMsR0FBRyxRQUFRLENBQUMsR0FBRyxNQUFNLG9CQUFJLElBQUksR0FBRyxNQUFNLE9BQU8sS0FBSztBQUNuSSxVQUFNLElBQUksTUFBTSx3RUFBd0U7QUFBQSxFQUMxRjtBQUVBLFFBQU0sSUFBSSxTQUFTLEtBQUs7QUFDeEIsTUFBSSxFQUFFLE9BQU8sU0FBUyxPQUFPLFdBQVc7QUFDdEMsVUFBTSxJQUFJLE1BQU0sb0JBQW9CLEVBQUUsT0FBTyxNQUFNLFNBQVMsT0FBTyxTQUFTLHVEQUF1RCxlQUFlLElBQUk7QUFBQSxFQUN4SjtBQUNBLElBQUUsT0FBTztBQUNULFNBQU87QUFDVDs7O0FDL0xBLHNCQUEwQzs7O0FDTW5DLElBQU0sV0FBVztBQUFBLEVBQ3RCLFdBQVc7QUFBQSxFQUNYLFVBQVU7QUFBQSxFQUNWLGNBQWM7QUFBQSxFQUNkLFdBQVc7QUFBQSxFQUNYLFVBQVU7QUFBQSxFQUNWLFVBQVU7QUFBQSxFQUNWLGtCQUFrQjtBQUFBLEVBQ2xCLGNBQWM7QUFBQSxFQUNkLGNBQWM7QUFBQSxFQUNkLFlBQVk7QUFBQSxFQUNaLGVBQWU7QUFBQSxFQUNmLGFBQWE7QUFBQSxFQUNiLGdCQUFnQjtBQUFBLEVBQ2hCLFVBQVU7QUFBQSxFQUNWLFVBQVU7QUFBQSxFQUNWLGdCQUFnQjtBQUFBLEVBQ2hCLE1BQU0sRUFBRSxRQUFRLElBQUksUUFBUSxJQUFJLE1BQU0sSUFBSSxVQUFVLElBQUksWUFBWSxHQUFHO0FBQUEsRUFDdkUsUUFBUSxFQUFFLFFBQVEscUJBQXFCLFFBQVEsSUFBSSxNQUFNLElBQUksVUFBVSxJQUFJLFlBQVksR0FBRztBQUM1RjtBQUVPLFNBQVMsaUJBQWlCLEtBQUs7QUFDcEMsUUFBTUMsS0FBSSxPQUFPLE9BQU8sQ0FBQyxHQUFHLFVBQVUsT0FBTyxDQUFDLENBQUM7QUFDL0MsRUFBQUEsR0FBRSxZQUFZLE1BQU0sS0FBSyxNQUFNLE9BQU9BLEdBQUUsU0FBUyxDQUFDLEtBQUssU0FBUyxXQUFXLEdBQUcsZUFBZTtBQUM3RixFQUFBQSxHQUFFLFdBQVcsTUFBTSxLQUFLLE1BQU0sT0FBT0EsR0FBRSxRQUFRLENBQUMsS0FBSyxTQUFTLFVBQVUsR0FBRyxjQUFjO0FBQ3pGLEVBQUFBLEdBQUUsZUFBZSxNQUFNLEtBQUssTUFBTSxPQUFPQSxHQUFFLFlBQVksQ0FBQyxLQUFLLFNBQVMsY0FBYyxHQUFHLG1CQUFtQjtBQUUxRyxRQUFNLElBQUksT0FBT0EsR0FBRSxZQUFZO0FBQy9CLEVBQUFBLEdBQUUsZUFBZSxPQUFPLFNBQVMsQ0FBQyxJQUFJLElBQUksSUFBSSxLQUFLLE1BQU0sR0FBRyxHQUFHLEVBQUUsSUFBSSxTQUFTO0FBQzlFLFFBQU0sSUFBSSxPQUFPQSxHQUFFLFFBQVE7QUFDM0IsRUFBQUEsR0FBRSxXQUFXLE9BQU8sU0FBUyxDQUFDLElBQUksTUFBTSxLQUFLLE1BQU0sQ0FBQyxHQUFHLEdBQUcsR0FBRyxJQUFJLFNBQVM7QUFFMUUsTUFBSSxDQUFDLGFBQWFBLEdBQUUsUUFBUTtBQUFHLElBQUFBLEdBQUUsV0FBVyxTQUFTO0FBQ3JELE1BQUksQ0FBQyxlQUFlLFNBQVNBLEdBQUUsY0FBYztBQUFHLElBQUFBLEdBQUUsaUJBQWlCO0FBQ25FLE1BQUksQ0FBQyxhQUFhLFNBQVNBLEdBQUUsVUFBVTtBQUFHLElBQUFBLEdBQUUsYUFBYTtBQUV6RCxFQUFBQSxHQUFFLE9BQU8sT0FBTyxPQUFPLENBQUMsR0FBRyxTQUFTLE1BQU0sT0FBTyxJQUFJLFFBQVEsQ0FBQyxDQUFDO0FBQy9ELEVBQUFBLEdBQUUsU0FBUyxPQUFPLE9BQU8sQ0FBQyxHQUFHLFNBQVMsUUFBUSxPQUFPLElBQUksVUFBVSxDQUFDLENBQUM7QUFDckUsTUFBSSxPQUFPLElBQUksVUFBVSxDQUFDQSxHQUFFLEtBQUs7QUFBUSxJQUFBQSxHQUFFLEtBQUssU0FBUyxJQUFJO0FBQzdELE1BQUksT0FBTyxJQUFJLFNBQVMsRUFBRSxJQUFJLFVBQVUsSUFBSSxPQUFPO0FBQVMsSUFBQUEsR0FBRSxPQUFPLFNBQVMsSUFBSTtBQUVsRixTQUFPQSxHQUFFO0FBQ1QsU0FBT0EsR0FBRTtBQUNULE1BQUksQ0FBQyxDQUFDLFNBQVMsVUFBVSxVQUFVLFFBQVEsWUFBWSxZQUFZLEVBQUUsU0FBU0EsR0FBRSxjQUFjO0FBQUcsSUFBQUEsR0FBRSxpQkFBaUI7QUFFcEgsU0FBT0E7QUFDVDtBQUVPLFNBQVMsYUFBYSxLQUFLO0FBQ2hDLFFBQU0sSUFBSSxPQUFPLEdBQUcsRUFBRSxLQUFLLEVBQUUsTUFBTSw4QkFBOEI7QUFDakUsTUFBSSxDQUFDO0FBQUcsV0FBTztBQUNmLFFBQU0sSUFBSSxXQUFXLEVBQUUsQ0FBQyxDQUFDO0FBQ3pCLFNBQU8sRUFBRSxDQUFDLE1BQU0sTUFBTSxFQUFFLEtBQUssTUFBTSxHQUFHLElBQUksR0FBRyxFQUFFLElBQUksRUFBRSxJQUFJLE1BQU0sS0FBSyxNQUFNLENBQUMsR0FBRyxJQUFJLEdBQUcsRUFBRTtBQUN6Rjs7O0FDMURPLElBQU0sS0FBSyxDQUFDLE1BQU0sYUFBYSxLQUFLLENBQUMsSUFBSSxJQUFJLFlBQVksRUFBRSxRQUFRLE1BQU0sS0FBSyxDQUFDO0FBQy9FLFNBQVMsU0FBUyxHQUFHLEtBQUs7QUFDL0IsUUFBTSxPQUF1QixvQkFBSSxJQUFJO0FBQ3JDLFFBQU0sS0FBSyxDQUFDLE1BQU07QUFDaEIsUUFBSSxLQUFLLElBQUksQ0FBQztBQUFHLGFBQU8sS0FBSyxJQUFJLENBQUM7QUFDbEMsVUFBTSxJQUFJLEVBQUUsT0FBTyxDQUFDO0FBQ3BCLFFBQUk7QUFDSixRQUFJLENBQUM7QUFBRyxVQUFJLEVBQUUsR0FBRyxHQUFHLENBQUMsR0FBRyxHQUFHLEVBQUU7QUFBQSxTQUN4QjtBQUNILFlBQU0sT0FBTyxFQUFFLElBQUksSUFBSSxFQUFFO0FBQ3pCLFlBQU0sT0FBTyxDQUFDLElBQUksTUFBTSxLQUFLLElBQUksQ0FBQyxNQUFNLEVBQUUsSUFBSSxJQUFJLFVBQVUsRUFBRSxDQUFDLGFBQWEsRUFBRSxDQUFDLEVBQUUsS0FBSyxFQUFFO0FBQ3hGLFlBQU0sTUFBTSxNQUFNLEtBQUssWUFBWSxDQUFDLEdBQUcsS0FBSyxNQUFNLEtBQUssT0FBTyxDQUFDLEdBQUcsTUFBTSxNQUFNLEtBQUssYUFBYSxDQUFDO0FBQ2pHLGNBQVEsRUFBRSxNQUFNO0FBQUEsUUFDZCxLQUFLO0FBQ0gsY0FBSSxFQUFFLEdBQUcsSUFBSSxHQUFHLEdBQUcsRUFBRTtBQUNyQjtBQUFBLFFBQ0YsS0FBSztBQUNILGNBQUksRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFDcEI7QUFBQSxRQUNGLEtBQUs7QUFDSCxjQUFJLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRyxFQUFFO0FBQ3JCO0FBQUEsUUFDRixLQUFLO0FBQ0gsY0FBSSxFQUFFLEdBQUcsY0FBYyxJQUFJLENBQUMsS0FBSyxHQUFHLEVBQUU7QUFDdEM7QUFBQSxRQUNGLEtBQUs7QUFDSCxjQUFJLEVBQUUsR0FBRyxjQUFjLEdBQUcsQ0FBQyxLQUFLLEdBQUcsRUFBRTtBQUNyQztBQUFBLFFBQ0YsS0FBSztBQUNILGNBQUksRUFBRSxHQUFHLGNBQWMsSUFBSSxDQUFDLEtBQUssR0FBRyxFQUFFO0FBQ3RDO0FBQUEsUUFDRixLQUFLO0FBQ0gsY0FBSSxFQUFFLEdBQUcsY0FBYyxLQUFLLENBQUMsRUFBRSxDQUFDLEtBQUssR0FBRyxFQUFFO0FBQzFDO0FBQUEsUUFDRjtBQUNFLGNBQUksS0FBSyxDQUFDO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFDQSxRQUFJLEVBQUUsRUFBRSxTQUFTO0FBQUssWUFBTSxJQUFJLE1BQU0sVUFBVTtBQUNoRCxTQUFLLElBQUksR0FBRyxDQUFDO0FBQ2IsV0FBTztBQUFBLEVBQ1Q7QUFDQSxTQUFPLEdBQUcsR0FBRyxFQUFFO0FBQ2pCOzs7QUN6Q08sSUFBTSxXQUFXLENBQUMsTUFBTTtBQUM3QixNQUFJLElBQUk7QUFDUixTQUFPLEdBQUc7QUFDUixTQUFLLElBQUk7QUFDVCxXQUFPO0FBQUEsRUFDVDtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsZ0JBQWdCLE1BQU07QUFDcEMsTUFBSSxNQUFNLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQyxNQUFNLENBQUMsSUFBSSxNQUFNLEVBQUUsR0FBRyxHQUFHLE1BQU0sRUFBRSxDQUFDLENBQUMsQ0FBQztBQUNoRSxRQUFNLFNBQVMsQ0FBQztBQUNoQixTQUFPLElBQUksTUFBTTtBQUNmLFVBQU0sU0FBUyxvQkFBSSxJQUFJO0FBQ3ZCLGVBQVcsS0FBSyxJQUFJLE9BQU8sR0FBRztBQUM1QixZQUFNLElBQUksRUFBRSxPQUFPLE1BQU0sU0FBUyxFQUFFLENBQUM7QUFDckMsVUFBSSxDQUFDLE9BQU8sSUFBSSxDQUFDO0FBQUcsZUFBTyxJQUFJLEdBQUcsQ0FBQyxDQUFDO0FBQ3BDLGFBQU8sSUFBSSxDQUFDLEVBQUUsS0FBSyxDQUFDO0FBQUEsSUFDdEI7QUFDQSxVQUFNLE9BQU8sb0JBQUksSUFBSSxHQUFHLE9BQU8sb0JBQUksSUFBSTtBQUN2QyxlQUFXLENBQUMsR0FBRyxJQUFJLEtBQUssUUFBUTtBQUM5QixZQUFNLENBQUMsTUFBTSxDQUFDLElBQUksRUFBRSxNQUFNLEdBQUcsRUFBRSxJQUFJLE1BQU07QUFDekMsWUFBTSxRQUFRLE9BQU8sSUFBSSxPQUFPLE9BQU8sSUFBSSxFQUFFO0FBQzdDLFVBQUksQ0FBQztBQUFPO0FBQ1osaUJBQVcsS0FBSztBQUFNLG1CQUFXLEtBQUssT0FBTztBQUMzQyxnQkFBTSxJQUFJLEVBQUUsSUFBSSxFQUFFO0FBQ2xCLGNBQUksS0FBSyxFQUFFLElBQUksSUFBSSxJQUFJO0FBQ3JCLGtCQUFNLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFLEdBQUcsTUFBTSxFQUFFLE9BQU8sRUFBRTtBQUMzQyxpQkFBSyxJQUFJLEVBQUUsSUFBSSxNQUFNLEVBQUUsTUFBTSxDQUFDO0FBQzlCLGlCQUFLLElBQUksQ0FBQztBQUNWLGlCQUFLLElBQUksQ0FBQztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsSUFDRjtBQUNBLGVBQVcsS0FBSyxJQUFJLE9BQU87QUFBRyxVQUFJLENBQUMsS0FBSyxJQUFJLENBQUM7QUFBRyxlQUFPLEtBQUssQ0FBQztBQUM3RCxVQUFNO0FBQUEsRUFDUjtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsWUFBWSxRQUFRLE1BQU0sT0FBTztBQUMvQyxRQUFNLGFBQWE7QUFDbkIsUUFBTSxTQUFTLENBQUMsR0FBRyxPQUFPLElBQUksQ0FBQyxFQUFFLFVBQVUsRUFBRTtBQUM3QyxRQUFNLE9BQU8sQ0FBQyxNQUFNLFFBQVEsU0FBUyxFQUFFLElBQUk7QUFDM0MsUUFBTSxPQUFPLENBQUMsU0FBUyxDQUFDLEtBQUssUUFBUSxLQUFLLE9BQU8sQ0FBQyxHQUFHLE1BQU0sSUFBSSxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDMUUsUUFBTSxTQUFTLENBQUMsR0FBRyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQyxJQUFJLEVBQUUsQ0FBQztBQUNqRSxRQUFNLFVBQVUsQ0FBQyxHQUFHLE1BQU0sRUFBRSxJQUFJLEVBQUUsS0FBSyxFQUFFLE9BQU8sRUFBRTtBQUNsRCxRQUFNLFNBQVMsQ0FBQyxHQUFHLE9BQU8sSUFBSSxJQUFJLElBQUk7QUFDdEMsT0FBSyxRQUFRLENBQUMsTUFBTTtBQUNsQixVQUFNLEtBQUssT0FBTyxPQUFPLENBQUMsTUFBTSxPQUFPLEdBQUcsQ0FBQyxDQUFDO0FBQzVDLFFBQUksR0FBRyxXQUFXLEtBQUssQ0FBQyxPQUFPLFNBQVMsR0FBRyxDQUFDLENBQUM7QUFBRyxhQUFPLEtBQUssR0FBRyxDQUFDLENBQUM7QUFBQSxFQUNuRSxDQUFDO0FBQ0QsU0FBTyxRQUFRLENBQUMsTUFBTSxLQUFLLFFBQVEsQ0FBQyxNQUFNO0FBQ3hDLFFBQUksT0FBTyxHQUFHLENBQUM7QUFBRyxXQUFLLE9BQU8sQ0FBQztBQUFBLEVBQ2pDLENBQUMsQ0FBQztBQUNGLFFBQU0sT0FBTyxDQUFDLEdBQUcsSUFBSTtBQUNyQixNQUFJLENBQUMsS0FBSztBQUFRLFdBQU8sRUFBRSxPQUFPLE9BQU8sS0FBSyxPQUFPLEdBQUcsT0FBTyxLQUFLO0FBQ3BFLFFBQU0sT0FBTyxPQUFPLE9BQU8sQ0FBQyxNQUFNLENBQUMsT0FBTyxTQUFTLENBQUMsS0FBSyxLQUFLLEtBQUssQ0FBQyxNQUFNLE9BQU8sR0FBRyxDQUFDLENBQUMsQ0FBQztBQUN2RixRQUFNLFdBQVcsSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDLE1BQU0sQ0FBQyxHQUFHLEtBQUssT0FBTyxDQUFDLE1BQU0sT0FBTyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQztBQUMvRSxNQUFJLFVBQVUsQ0FBQztBQUNmO0FBQ0UsVUFBTSxNQUFNLElBQUksSUFBSSxJQUFJO0FBQ3hCLFdBQU8sSUFBSSxNQUFNO0FBQ2YsVUFBSSxLQUFLLE1BQU0sS0FBSztBQUNwQixXQUFLLFFBQVEsQ0FBQyxNQUFNO0FBQ2xCLFlBQUksSUFBSTtBQUNSLFlBQUksUUFBUSxDQUFDLE1BQU07QUFDakIsY0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFHO0FBQUEsUUFDcEIsQ0FBQztBQUNELFlBQUksSUFBSSxJQUFJO0FBQ1YsZUFBSztBQUNMLGVBQUs7QUFBQSxRQUNQO0FBQUEsTUFDRixDQUFDO0FBQ0QsY0FBUSxLQUFLLEVBQUU7QUFDZixPQUFDLEdBQUcsR0FBRyxFQUFFLFFBQVEsQ0FBQyxNQUFNO0FBQ3RCLFlBQUksT0FBTyxJQUFJLENBQUM7QUFBRyxjQUFJLE9BQU8sQ0FBQztBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUNBLE1BQUksV0FBVyxLQUFLLE9BQU8sT0FBTyxPQUFPLENBQUM7QUFDMUMsTUFBSSxRQUFRLEdBQUcsUUFBUTtBQUN2QixRQUFNLE1BQU0sQ0FBQyxLQUFLLFFBQVE7QUFDeEIsUUFBSSxFQUFFLFFBQVEsWUFBWTtBQUN4QixjQUFRO0FBQ1I7QUFBQSxJQUNGO0FBQ0EsUUFBSSxDQUFDLElBQUksUUFBUTtBQUNmLFlBQU0sS0FBSyxLQUFLLE9BQU8sT0FBTyxHQUFHLENBQUM7QUFDbEMsVUFBSSxPQUFPLElBQUksUUFBUSxHQUFHO0FBQ3hCLG1CQUFXO0FBQ1gsa0JBQVUsSUFBSSxNQUFNO0FBQUEsTUFDdEI7QUFDQTtBQUFBLElBQ0Y7QUFDQSxRQUFJLE9BQU8sU0FBUyxJQUFJLFNBQVMsSUFBSSxTQUFTLENBQUM7QUFBRztBQUNsRCxRQUFJLE9BQU8sSUFBSSxDQUFDLEdBQUcsS0FBSyxTQUFTLElBQUksSUFBSSxFQUFFO0FBQzNDLGVBQVcsS0FBSyxLQUFLO0FBQ25CLFlBQU0sSUFBSSxTQUFTLElBQUksQ0FBQyxFQUFFO0FBQzFCLFVBQUksSUFBSSxJQUFJO0FBQ1YsZUFBTztBQUNQLGFBQUs7QUFBQSxNQUNQO0FBQUEsSUFDRjtBQUNBLFVBQU0sT0FBTyxTQUFTLElBQUksSUFBSSxFQUFFLE1BQU0sRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksT0FBTyxDQUFDLE1BQU0sT0FBTyxHQUFHLENBQUMsQ0FBQyxFQUFFLFNBQVMsSUFBSSxPQUFPLENBQUMsTUFBTSxPQUFPLEdBQUcsQ0FBQyxDQUFDLEVBQUUsTUFBTTtBQUN0SSxlQUFXLEtBQUssTUFBTTtBQUNwQixVQUFJLEtBQUssQ0FBQztBQUNWLFVBQUksSUFBSSxPQUFPLENBQUMsTUFBTSxDQUFDLE9BQU8sR0FBRyxDQUFDLENBQUMsR0FBRyxHQUFHO0FBQ3pDLFVBQUksSUFBSTtBQUNSLFVBQUksUUFBUTtBQUFZO0FBQUEsSUFDMUI7QUFBQSxFQUNGO0FBQ0EsTUFBSSxNQUFNLENBQUMsQ0FBQztBQUNaLFNBQU8sRUFBRSxPQUFPLE9BQU8sT0FBTyxPQUFPLEVBQUUsS0FBSyxPQUFPLEdBQUcsTUFBTTtBQUM5RDtBQUVPLFNBQVMsUUFBUSxLQUFLLEtBQUssUUFBUSxLQUFLLG9CQUFJLElBQUksR0FBRztBQUN4RCxRQUFNLE1BQU0sQ0FBQztBQUNiLE1BQUksU0FBUztBQUNiLE1BQUksUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUNwQixRQUFJLEVBQUUsR0FBRztBQUFHO0FBQ1osUUFBSSxFQUFFLEdBQUcsT0FBTyxXQUFXLElBQUksSUFBSTtBQUFJLFVBQUksS0FBSyxDQUFDO0FBQUEsRUFDbkQsQ0FBQztBQUNELE1BQUksV0FBVztBQUFHLFdBQU8sRUFBRSxPQUFPLEdBQUcsT0FBTyxLQUFLO0FBQ2pELE1BQUksV0FBVyxJQUFJO0FBQVEsV0FBTyxFQUFFLE9BQU8sR0FBRyxPQUFPLEtBQUs7QUFFMUQsUUFBTSxRQUFRLEtBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLENBQUM7QUFFOUMsUUFBTSxVQUFVLENBQUMsR0FBRyxLQUFLLEdBQUcsRUFBRTtBQUM5QixRQUFNLEVBQUUsT0FBTyxNQUFNLElBQUksWUFBWSxnQkFBZ0IsT0FBTyxHQUFHLEtBQUssS0FBSztBQUN6RSxTQUFPLEVBQUUsTUFBTSxLQUFLLE9BQU8sTUFBTTtBQUNuQztBQUVPLFNBQVMsYUFBYSxHQUFHLE1BQU07QUFDcEMsUUFBTSxJQUFJLEVBQUUsT0FBTyxRQUFRLE1BQU0sQ0FBQztBQUNsQyxJQUFFLE9BQU8sUUFBUSxDQUFDLE1BQU0sTUFBTTtBQUM1QixVQUFNLE1BQU0sS0FBSyxJQUFJLElBQUk7QUFDekIsUUFBSSxFQUFFLEtBQUssT0FBTztBQUFNLFVBQUksS0FBSyxFQUFFLE1BQU0sS0FBSyxFQUFFLEtBQUssSUFBSSxLQUFLLENBQUM7QUFBQSxFQUNqRSxDQUFDO0FBQ0QsU0FBTztBQUNUO0FBRU8sSUFBTSxXQUFXLENBQUMsTUFBTSxFQUFFLE1BQU0sY0FBYyxHQUFHLEVBQUUsSUFBSSxDQUFDLE1BQU0sR0FBRyxFQUFFLElBQUk7QUFDdkUsSUFBTSxZQUFZLENBQUMsR0FBRyxTQUFTLGFBQWEsR0FBRyxJQUFJLEVBQUUsSUFBSSxRQUFRLEVBQUUsS0FBSyxVQUFVO0FBQ2xGLElBQU0sV0FBVyxDQUFDLEdBQUcsUUFBUSxJQUFJLFVBQVUsU0FBUyxPQUFPLElBQUksS0FBSyxJQUFJLElBQUksTUFBTSxJQUFJLENBQUMsT0FBTyxVQUFVLEdBQUcsRUFBRSxDQUFDLEVBQUUsS0FBSyxLQUFLO0FBRTFILFNBQVMsaUJBQWlCLEdBQUcsS0FBSztBQUN2QyxTQUFPLEVBQUUsUUFBUSxJQUFJLENBQUMsTUFBTTtBQUMxQixRQUFJO0FBQ0osUUFBSTtBQUNGLFlBQU0sU0FBUyxHQUFHLENBQUM7QUFBQSxJQUNyQixTQUFTLEdBQUc7QUFDVixZQUFNO0FBQUEsSUFDUjtBQUNBLFFBQUksT0FBTyxJQUFJLFNBQVM7QUFBSyxZQUFNO0FBRW5DLFFBQUksTUFBTSxNQUFNLE1BQU07QUFDdEIsUUFBSSxLQUFLO0FBQ1AsWUFBTSxLQUFLLG9CQUFJLElBQUk7QUFDbkIsVUFBSSxRQUFRLENBQUMsR0FBRyxNQUFNO0FBQUUsWUFBSSxFQUFFLENBQUMsTUFBTTtBQUFJLGFBQUcsSUFBSSxDQUFDO0FBQUEsTUFBRyxDQUFDO0FBRXJELFlBQU0sUUFBUSxLQUFLLEdBQUcsR0FBRyxFQUFFO0FBQzNCLFlBQU0sU0FBUyxHQUFHLEdBQUc7QUFBQSxJQUN2QjtBQUNBLFdBQU8sRUFBRSxNQUFNLEdBQUcsS0FBSyxLQUFLLElBQUk7QUFBQSxFQUNsQyxDQUFDO0FBQ0g7OztBQ3BLTyxJQUFNLGVBQWU7QUFBQSxFQUMxQixZQUFZO0FBQUEsRUFDWixNQUFNO0FBQUEsRUFDTixLQUFLO0FBQUEsRUFDTCxLQUFLO0FBQUEsRUFDTCxNQUFNO0FBQUEsRUFDTixLQUFLO0FBQ1A7QUFDTyxTQUFTLFdBQVcsR0FBRyxLQUFLLFFBQVE7QUFDekMsUUFBTSxRQUF3QixvQkFBSSxJQUFJLENBQUMsR0FBRyxFQUFFLFFBQVEsR0FBRyxFQUFFLE1BQU0sSUFBSSxDQUFDLE1BQU0sRUFBRSxHQUFHLENBQUMsQ0FBQztBQUNqRixRQUFNLFNBQVMsQ0FBQyxNQUFNLGFBQWE7QUFDakMsUUFBSSxDQUFDLFlBQVksQ0FBQyxNQUFNLElBQUksSUFBSSxHQUFHO0FBQ2pDLFlBQU0sSUFBSSxJQUFJO0FBQ2QsYUFBTztBQUFBLElBQ1Q7QUFDQSxRQUFJLElBQUksV0FBVyxJQUFJLEdBQUc7QUFDMUIsT0FBRztBQUNELFlBQU0sT0FBTztBQUFBLElBQ2YsU0FBUyxNQUFNLElBQUksR0FBRztBQUN0QixVQUFNLElBQUksR0FBRztBQUNiLFdBQU87QUFBQSxFQUNUO0FBQ0EsUUFBTSxRQUFRLENBQUMsR0FBRyxRQUF3QixvQkFBSSxJQUFJLEdBQUcsT0FBdUIsb0JBQUksSUFBSSxHQUFHLFNBQVMsQ0FBQztBQUNqRyxRQUFNLFVBQVUsQ0FBQyxNQUFNLEtBQUssUUFBUTtBQUNsQyxVQUFNLEtBQUssRUFBRSxNQUFNLEtBQUssS0FBSyxNQUFNLEVBQUUsQ0FBQztBQUN0QyxXQUFPO0FBQUEsRUFDVDtBQUNBLFFBQU0sU0FBUyxDQUFDLE1BQU0sS0FBSyxXQUFXO0FBQ3BDLFVBQU0sTUFBTSxPQUFPLE1BQU0sSUFBSSxLQUFLLEdBQUc7QUFDckMsUUFBSSxDQUFDLE1BQU0sSUFBSSxHQUFHO0FBQUcsWUFBTSxJQUFJLEtBQUssUUFBUSxNQUFNLEtBQUssT0FBTyxRQUFRLElBQUksQ0FBQyxDQUFDO0FBQzVFLFdBQU8sTUFBTSxJQUFJLEdBQUc7QUFBQSxFQUN0QjtBQUNBLFFBQU0sUUFBUSxDQUFDLFNBQVM7QUFDdEIsUUFBSSxDQUFDLEtBQUssSUFBSSxJQUFJO0FBQUcsV0FBSyxJQUFJLE1BQU0sUUFBUSxPQUFPLENBQUMsSUFBSSxHQUFHLE9BQU8sT0FBTyxJQUFJLENBQUMsQ0FBQztBQUMvRSxXQUFPLEtBQUssSUFBSSxJQUFJO0FBQUEsRUFDdEI7QUFDQSxRQUFNLE1BQU0sQ0FBQyxNQUFNLEVBQUUsTUFBTSxNQUFNLEVBQUUsSUFBSSxJQUFJLEVBQUU7QUFDN0MsUUFBTSxPQUFPLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxNQUFNLEtBQUssQ0FBQyxFQUFFLElBQUk7QUFDakQsUUFBTSxRQUFRLENBQUMsTUFBTSxLQUFLLFFBQVEsUUFBUTtBQUN4QyxVQUFNLE9BQU8sS0FBSyxJQUFJO0FBQ3RCLFFBQUksTUFBTTtBQUNWLFdBQU8sSUFBSSxTQUFTLGdCQUFnQjtBQUNsQyxZQUFNLE9BQU8sQ0FBQztBQUNkLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxRQUFRLEtBQUssZ0JBQWdCO0FBQ25ELGNBQU0sUUFBUSxJQUFJLE1BQU0sR0FBRyxJQUFJLGNBQWM7QUFDN0MsYUFBSyxLQUFLLE1BQU0sV0FBVyxJQUFJLE1BQU0sQ0FBQyxJQUFJLE9BQU8sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUFBLE1BQ3BFO0FBQ0EsWUFBTTtBQUFBLElBQ1I7QUFDQSxXQUFPLE1BQU0sUUFBUSxNQUFNLEtBQUssR0FBRyxJQUFJLE9BQU8sTUFBTSxLQUFLLE1BQU07QUFBQSxFQUNqRTtBQUNBLFFBQU0sU0FBUyxDQUFDLE1BQU0sR0FBRyxRQUFRO0FBQy9CLFFBQUksRUFBRSxXQUFXO0FBQUcsY0FBUSxFQUFFLENBQUMsRUFBRSxNQUFNLFFBQVEsT0FBTyxDQUFDLEVBQUUsQ0FBQyxFQUFFLElBQUksR0FBRyxHQUFHO0FBQUE7QUFDakUsWUFBTSxNQUFNLEVBQUUsSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHO0FBQUEsRUFDdEM7QUFDQSxRQUFNLE9BQU8sV0FBVyxTQUFTLFdBQVc7QUFDNUMsSUFBRSxRQUFRLFFBQVEsQ0FBQyxNQUFNO0FBQ3ZCLFVBQU0sTUFBTSxRQUFRLEtBQUssR0FBRyxPQUFPLElBQUksQ0FBQztBQUN4QyxRQUFJLElBQUksVUFBVSxRQUFRO0FBQ3hCLGFBQU8sQ0FBQyxJQUFJLElBQUk7QUFDaEI7QUFBQSxJQUNGO0FBQ0EsVUFBTSxRQUFRLElBQUk7QUFDbEIsVUFBTSxPQUFPLENBQUMsT0FBTyxPQUFPLGFBQWEsR0FBRyxFQUFFLEVBQUUsSUFBSSxJQUFJLElBQUksYUFBYSxHQUFHLEVBQUU7QUFDOUUsUUFBSSxNQUFNLFdBQVcsR0FBRztBQUN0QixhQUFPLE9BQU8sT0FBTyxPQUFPLEtBQUssTUFBTSxDQUFDLENBQUMsR0FBRyxDQUFDO0FBQzdDO0FBQUEsSUFDRjtBQUNBLFFBQUksV0FBVyxPQUFPO0FBQ3BCLFlBQU0sTUFBTSxNQUFNLElBQUksQ0FBQyxPQUFPO0FBQzVCLGNBQU0sSUFBSSxLQUFLLEVBQUU7QUFDakIsZUFBTyxFQUFFLFdBQVcsSUFBSSxJQUFJLEVBQUUsQ0FBQyxDQUFDLElBQUksTUFBTSxPQUFPLEVBQUUsSUFBSSxHQUFHLEdBQUcsR0FBRztBQUFBLE1BQ2xFLENBQUMsR0FBRyxJQUFJLENBQUM7QUFBQSxJQUNYLFdBQVcsV0FBVyxRQUFRO0FBQzVCLFlBQU0sUUFBUSxNQUFNLElBQUksQ0FBQyxPQUFPO0FBQzlCLGNBQU0sSUFBSSxLQUFLLEVBQUU7QUFDakIsZUFBTyxFQUFFLFdBQVcsSUFBSSxFQUFFLENBQUMsRUFBRSxNQUFNLEVBQUUsQ0FBQyxFQUFFLE9BQU8sTUFBTSxFQUFFLENBQUMsRUFBRSxJQUFJLElBQUksTUFBTSxRQUFRLEVBQUUsSUFBSSxHQUFHLEdBQUcsR0FBRztBQUFBLE1BQ2pHLENBQUMsR0FBRyxJQUFJLENBQUM7QUFBQSxJQUNYLFdBQVcsV0FBVyxPQUFPO0FBQzNCLFlBQU0sT0FBTyxNQUFNLElBQUksQ0FBQyxPQUFPO0FBQzdCLGNBQU0sSUFBSSxLQUFLLEVBQUU7QUFDakIsZUFBTyxFQUFFLFdBQVcsSUFBSSxJQUFJLEVBQUUsQ0FBQyxDQUFDLElBQUksTUFBTSxNQUFNLEVBQUUsSUFBSSxHQUFHLEdBQUcsR0FBRztBQUFBLE1BQ2pFLENBQUMsR0FBRyxJQUFJLENBQUM7QUFBQSxJQUNYLE9BQU87QUFDTCxZQUFNLE9BQU8sTUFBTSxJQUFJLENBQUMsT0FBTztBQUM3QixjQUFNLElBQUksS0FBSyxFQUFFO0FBQ2pCLGVBQU8sRUFBRSxXQUFXLElBQUksRUFBRSxDQUFDLEVBQUUsTUFBTSxFQUFFLENBQUMsRUFBRSxPQUFPLE1BQU0sRUFBRSxDQUFDLEVBQUUsSUFBSSxJQUFJLE1BQU0sT0FBTyxFQUFFLElBQUksR0FBRyxHQUFHLEdBQUc7QUFBQSxNQUNoRyxDQUFDLEdBQUcsSUFBSSxDQUFDO0FBQUEsSUFDWDtBQUFBLEVBQ0YsQ0FBQztBQUNELFNBQU8sRUFBRSxTQUFTLE1BQU0sU0FBUyxTQUFTLE9BQU8sRUFBRSxNQUFNLElBQUksTUFBTSxPQUFPO0FBQzVFOzs7QUMvRk8sSUFBTSxZQUFZO0FBQUEsRUFDdkIsT0FBTyxFQUFFLE1BQU0scURBQXFEO0FBQUEsRUFDcEUsUUFBUSxFQUFFLE1BQU0sc0JBQXNCLFNBQVMsaUJBQWlCLFdBQVcsYUFBYTtBQUFBLEVBQ3hGLFFBQVEsRUFBRSxNQUFNLG1CQUFtQixTQUFTLGNBQWMsV0FBVyxhQUFhO0FBQUEsRUFDbEYsTUFBTSxFQUFFLE1BQU0sY0FBYyxTQUFTLGNBQWMsV0FBVyxhQUFhO0FBQUEsRUFDM0UsVUFBVSxFQUFFLE1BQU0sWUFBWSxTQUFTLGFBQWEsV0FBVyxhQUFhO0FBQUEsRUFDNUUsWUFBWSxFQUFFLE1BQU0sY0FBYyxTQUFTLGdCQUFnQixXQUFXLGlCQUFpQjtBQUN6RjtBQUNPLElBQU0sc0JBQXNCOzs7QUxBNUIsSUFBTSx1QkFBTixjQUFtQyxpQ0FBaUI7QUFBQSxFQUN6RCxZQUFZLEtBQUssUUFBUTtBQUN2QixVQUFNLEtBQUssTUFBTTtBQUNqQixTQUFLLFNBQVM7QUFBQSxFQUNoQjtBQUFBLEVBRUEsVUFBVTtBQUNSLFVBQU0sRUFBRSxZQUFZLElBQUk7QUFDeEIsVUFBTSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUU7QUFDN0IsZ0JBQVksTUFBTTtBQUVsQixVQUFNLE9BQU8sWUFBWTtBQUN2QixZQUFNLEVBQUUsYUFBYTtBQUNyQixRQUFFLFdBQVc7QUFBQSxJQUNmO0FBRUEsVUFBTSxVQUFVLENBQUMsU0FBUyxJQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLElBQUksRUFBRSxXQUFXO0FBQzVFLFVBQU0sTUFBTSxDQUFDLFNBQVMsS0FBSyxJQUFJLElBQUksVUFBVSxRQUFRLFFBQVEsQ0FBQyxNQUFNLEVBQUUsU0FBUyxPQUFPLEVBQUUsR0FBRyxDQUFDLENBQUMsRUFBRSxTQUFTLE9BQU8sTUFBTTtBQUNuSCxZQUFNLElBQUksT0FBTyxDQUFDO0FBQ2xCLFVBQUksRUFBRSxLQUFLLE1BQU0sTUFBTSxDQUFDLE9BQU8sU0FBUyxDQUFDLEtBQUssSUFBSSxNQUFNLElBQUk7QUFBSTtBQUNoRSxRQUFFLEdBQUcsSUFBSSxRQUFRLEtBQUssTUFBTSxDQUFDLElBQUk7QUFDakMsWUFBTSxLQUFLO0FBQUEsSUFDYixDQUFDLENBQUM7QUFFRixnQkFBWSxTQUFTLEtBQUssRUFBRSxNQUFNLGdCQUFnQixFQUFFLFNBQVMsT0FBTyw4RkFBOEYsQ0FBQztBQUVuSyxZQUFRLFFBQVE7QUFDaEI7QUFBQSxNQUNFLElBQUksd0JBQVEsV0FBVyxFQUFFLFFBQVEsc0JBQXNCLEVBQUUsUUFBUSxpREFBaUQsZUFBZSw2RUFBNkUsbUJBQW1CLHFCQUFxQjtBQUFBLE1BQ3RQO0FBQUEsTUFBYTtBQUFBLE1BQUc7QUFBQSxNQUFpQjtBQUFBLElBQ25DO0FBRUEsUUFBSSxJQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLHFCQUFxQixFQUFFLFFBQVEsUUFBUSxjQUFjLEdBQUcsR0FBRyxZQUFZLEdBQUcsZ0JBQWdCLElBQUk7QUFFbkk7QUFBQSxNQUNFLElBQUksd0JBQVEsV0FBVyxFQUNwQixRQUFRLGdCQUFnQixFQUN4QixRQUFRLGlFQUFpRSxtQkFBbUIsR0FBRztBQUFBLE1BQ2xHO0FBQUEsTUFBZ0I7QUFBQSxNQUFHO0FBQUEsTUFBcUI7QUFBQSxJQUMxQztBQUVBLFlBQVEsU0FBUztBQUNqQixRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLGdDQUFnQyxFQUFFLFFBQVEsaUVBQWlFLEVBQUUsVUFBVSxDQUFDLE1BQU0sRUFBRSxTQUFTLEVBQUUsU0FBUyxFQUFFLFNBQVMsT0FBTyxNQUFNO0FBQUUsUUFBRSxZQUFZO0FBQUcsWUFBTSxLQUFLO0FBQUEsSUFBRyxDQUFDLENBQUM7QUFDaFAsUUFBSSx3QkFBUSxXQUFXLEVBQUUsUUFBUSwwQkFBMEIsRUFBRSxVQUFVLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRSxRQUFRLEVBQUUsU0FBUyxPQUFPLE1BQU07QUFBRSxRQUFFLFdBQVc7QUFBRyxZQUFNLEtBQUs7QUFBQSxJQUFHLENBQUMsQ0FBQztBQUM3SixRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLG9CQUFvQixFQUFFLFFBQVEscUhBQWdILEVBQUUsVUFBVSxDQUFDLE1BQU0sRUFBRSxTQUFTLEVBQUUsUUFBUSxFQUFFLFNBQVMsT0FBTyxNQUFNO0FBQUUsUUFBRSxXQUFXO0FBQUcsWUFBTSxLQUFLO0FBQUEsSUFBRyxDQUFDLENBQUM7QUFDalIsUUFBSSx3QkFBUSxXQUFXLEVBQUUsUUFBUSwrQ0FBK0MsRUFBRSxRQUFRLDJIQUEySCxFQUFFLFVBQVUsQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFLGdCQUFnQixFQUFFLFNBQVMsT0FBTyxNQUFNO0FBQUUsUUFBRSxtQkFBbUI7QUFBRyxZQUFNLEtBQUs7QUFBQSxJQUFHLENBQUMsQ0FBQztBQUN2VSxRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLHFCQUFxQixFQUFFLFFBQVEsNE1BQTRNLEVBQUUsVUFBVSxDQUFDLE1BQU0sRUFBRSxTQUFTLEVBQUUsYUFBYSxFQUFFLFNBQVMsT0FBTyxNQUFNO0FBQUUsUUFBRSxnQkFBZ0I7QUFBRyxZQUFNLEtBQUs7QUFBQSxJQUFHLENBQUMsQ0FBQztBQUV4WCxZQUFRLFFBQVE7QUFDaEIsUUFBSSx3QkFBUSxXQUFXLEVBQUUsUUFBUSxzQkFBc0IsRUFBRSxRQUFRLHlEQUF5RCxFQUFFLFVBQVUsQ0FBQyxNQUFNLEVBQUUsU0FBUyxFQUFFLFlBQVksRUFBRSxTQUFTLE9BQU8sTUFBTTtBQUFFLFFBQUUsZUFBZTtBQUFHLFlBQU0sS0FBSztBQUFBLElBQUcsQ0FBQyxDQUFDO0FBQ3BPLFFBQUksSUFBSSx3QkFBUSxXQUFXLEVBQUUsUUFBUSwwQkFBMEIsRUFBRSxRQUFRLG1GQUFtRixHQUFHLGdCQUFnQixJQUFJLElBQUksS0FBSztBQUM1TCxRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLGFBQWEsRUFBRSxRQUFRLHNMQUFzTCxFQUFFLFlBQVksQ0FBQyxNQUFNO0FBQ2pRLFFBQUUsVUFBVSxTQUFTLE9BQU87QUFDNUIsUUFBRSxVQUFVLGFBQWEsV0FBVztBQUNwQyxRQUFFLFVBQVUsUUFBUSxNQUFNO0FBQzFCLFFBQUUsU0FBUyxFQUFFLFVBQVUsRUFBRSxTQUFTLE9BQU8sTUFBTTtBQUFFLFVBQUUsYUFBYTtBQUFHLGNBQU0sS0FBSztBQUFBLE1BQUcsQ0FBQztBQUFBLElBQ3BGLENBQUM7QUFFRCxZQUFRLGdCQUFnQjtBQUN4QixRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLG9CQUFvQixFQUFFLFFBQVEsMkpBQTJKLEVBQUUsUUFBUSxDQUFDLE1BQU0sRUFBRSxTQUFTLE9BQU8sRUFBRSxRQUFRLENBQUMsRUFBRSxTQUFTLE9BQU8sTUFBTTtBQUM5UixVQUFJLGFBQWEsQ0FBQyxHQUFHO0FBQUUsVUFBRSxXQUFXLEVBQUUsS0FBSztBQUFHLGNBQU0sS0FBSztBQUFBLE1BQUc7QUFBQSxJQUM5RCxDQUFDLENBQUM7QUFDRixRQUFJLElBQUksd0JBQVEsV0FBVyxFQUFFLFFBQVEsdUJBQXVCLEVBQUUsUUFBUSxzREFBc0QsR0FBRyxZQUFZLEdBQUcsS0FBSyxJQUFJO0FBRXZKLFlBQVEsaUNBQWlDO0FBQ3pDLFFBQUksd0JBQVEsV0FBVyxFQUFFLFFBQVEsK0JBQStCLEVBQUUsUUFBUSwySUFBMkksRUFBRSxVQUFVLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRSxXQUFXLEVBQUUsU0FBUyxPQUFPLE1BQU07QUFBRSxRQUFFLGNBQWM7QUFBRyxZQUFNLEtBQUs7QUFBQSxJQUFHLENBQUMsQ0FBQztBQUM3VCxRQUFJLHdCQUFRLFdBQVcsRUFBRSxRQUFRLGtCQUFrQixFQUFFLFFBQVEsNE1BQXVNLEVBQUUsWUFBWSxDQUFDLE1BQU07QUFDdlIsYUFBTyxLQUFLLFlBQVksRUFBRSxRQUFRLENBQUMsTUFBTSxFQUFFLFVBQVUsR0FBRyxhQUFhLENBQUMsQ0FBQyxDQUFDO0FBQ3hFLFFBQUUsU0FBUyxFQUFFLGNBQWMsRUFBRSxTQUFTLE9BQU8sTUFBTTtBQUFFLFVBQUUsaUJBQWlCO0FBQUcsY0FBTSxLQUFLO0FBQUEsTUFBRyxDQUFDO0FBQUEsSUFDNUYsQ0FBQztBQUVELFNBQUssY0FBYyxhQUFhLElBQUk7QUFBQSxFQUN0QztBQUFBLEVBRUEsY0FBYyxhQUFhLE1BQU07QUFDL0IsVUFBTSxJQUFJLEtBQUssUUFBUSxJQUFJLEVBQUU7QUFDN0IsUUFBSSx3QkFBUSxXQUFXLEVBQUUsUUFBUSxtQkFBbUIsRUFBRSxXQUFXO0FBQ2pFLFVBQU0sWUFBWSxDQUFDLEVBQUUsS0FBSyxJQUFJLFdBQVcsS0FBSyxJQUFJLFFBQVEsV0FBVyxLQUFLLElBQUksUUFBUSxRQUFRLG1CQUFtQjtBQUNqSCxnQkFBWSxTQUFTLEtBQUs7QUFBQSxNQUN4QixLQUFLO0FBQUEsTUFDTCxNQUFNLFlBQVksZ0tBQTJKO0FBQUEsSUFDL0ssQ0FBQztBQUFBLEVBQ0g7QUFDRjs7O0FNM0ZBLHVCQUFrQztBQUMzQixJQUFNLFlBQVk7QUFBQSxFQUN2QixFQUFFLE1BQU0seUJBQXlCLE1BQU0sZ0JBQWdCO0FBQUEsRUFDdkQsRUFBRSxNQUFNLGNBQWMsTUFBTSxxQ0FBcUM7QUFBQSxFQUNqRSxFQUFFLE1BQU0sY0FBYyxNQUFNLG9GQUFvRjtBQUFBLEVBQ2hILEVBQUUsTUFBTSxzQkFBc0IsTUFBTSw0REFBNEQ7QUFBQSxFQUNoRyxFQUFFLE1BQU0sa0JBQWtCLE1BQU0saUdBQWlHO0FBQUEsRUFDakksRUFBRSxNQUFNLG9CQUFvQixNQUFNLGdFQUFnRTtBQUFBLEVBQ2xHLEVBQUUsTUFBTSwyQkFBMkIsTUFBTSx1REFBdUQ7QUFBQSxFQUNoRyxFQUFFLE1BQU0sdUJBQXVCLE1BQU0sd0VBQXdFO0FBQy9HO0FBQ08sSUFBTSxRQUFRLENBQUMsU0FBUyxlQUFlLE9BQU87QUFDOUMsSUFBTSxnQkFBZ0IsY0FBK0IsbUNBQWtCO0FBQUEsRUFDNUUsWUFBWSxLQUFLLFFBQVE7QUFDdkIsVUFBTSxHQUFHO0FBQ1QsU0FBSyxTQUFTO0FBQ2QsU0FBSyxlQUFlLGlDQUFpQztBQUFBLEVBQ3ZEO0FBQUEsRUFDQSxXQUFXO0FBQ1QsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUNBLFlBQVksR0FBRztBQUNiLFdBQU8sRUFBRTtBQUFBLEVBQ1g7QUFBQSxFQUNBLGFBQWEsR0FBRztBQUNkLFNBQUssT0FBTyxDQUFDO0FBQUEsRUFDZjtBQUNGOzs7QUMzQkEsSUFBQUMsbUJBQWlDOzs7QUNFMUIsU0FBUyxTQUFTLEdBQUcsV0FBVztBQUNyQyxRQUFNLElBQUksT0FBTyxPQUFPLENBQUMsR0FBRyxTQUFTO0FBQ3JDLElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTTtBQUNyQixNQUFFLEVBQUUsR0FBRyxJQUFJLENBQUMsTUFBTSxFQUFFLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxJQUFJLENBQUMsTUFBTSxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztBQUFBLEVBQ3ZELENBQUM7QUFDRCxTQUFPO0FBQ1Q7QUFJTyxTQUFTLFdBQVcsR0FBRyxlQUFlLE9BQU87QUFDbEQsUUFBTSxJQUFJLEVBQUUsT0FBTztBQUNuQixRQUFNLE9BQU8sQ0FBQztBQUNkLFdBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxHQUFHLEtBQUs7QUFDL0IsVUFBTSxNQUFNLENBQUM7QUFDYixNQUFFLE9BQU8sUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUN6QixVQUFJLENBQUMsSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJO0FBQUEsSUFDNUIsQ0FBQztBQUNELFVBQU0sTUFBTSxTQUFTLEdBQUcsR0FBRztBQUUzQixRQUFJLGNBQWM7QUFDaEIsUUFBRSxRQUFRLFFBQVEsT0FBSztBQUNyQixZQUFJLEtBQUssT0FBTyxJQUFJO0FBQU0sY0FBSSxDQUFDLElBQUk7QUFBQSxNQUNyQyxDQUFDO0FBQUEsSUFDSDtBQUVBLFNBQUssS0FBSyxHQUFHO0FBQUEsRUFDZjtBQUNBLFNBQU87QUFDVDtBQUVPLFNBQVMsVUFBVSxHQUFHLFVBQVUsVUFBVSxRQUFRO0FBQ3ZELFFBQU0sT0FBTyxDQUFDO0FBQ2QsSUFBRSxPQUFPLFFBQVEsQ0FBQyxNQUFNO0FBQ3RCLFNBQUssQ0FBQyxJQUFJO0FBQUEsRUFDWixDQUFDO0FBQ0QsUUFBTSxPQUFPLFNBQVMsR0FBRyxJQUFJO0FBQzdCLFFBQU0sU0FBeUIsb0JBQUksSUFBSTtBQUN2QyxRQUFNLFlBQVksQ0FBQztBQUNuQixNQUFJLFdBQVc7QUFDZixJQUFFLE1BQU0sUUFBUSxDQUFDLE1BQU0sRUFBRSxJQUFJLFFBQVEsQ0FBQyxNQUFNO0FBQzFDLEtBQUMsVUFBVSxDQUFDLElBQUksVUFBVSxDQUFDLEtBQUssQ0FBQyxHQUFHLEtBQUssQ0FBQztBQUFBLEVBQzVDLENBQUMsQ0FBQztBQUNGLFFBQU0sT0FBTyxDQUFDLE1BQU07QUFDbEIsUUFBSSxDQUFDLFlBQVk7QUFBUSxhQUFPLENBQUM7QUFBQSxFQUNuQztBQUNBLFdBQVMsSUFBSSxLQUFLLEdBQUc7QUFDbkIsUUFBSSxZQUFZLEtBQUssR0FBRyxNQUFNO0FBQUc7QUFDakMsU0FBSyxHQUFHLElBQUk7QUFDWixhQUFTLEtBQUssQ0FBQztBQUNmLEtBQUMsVUFBVSxHQUFHLEtBQUssQ0FBQyxHQUFHLFFBQVEsTUFBTTtBQUFBLEVBQ3ZDO0FBQ0EsV0FBUyxPQUFPLEdBQUc7QUFDakIsUUFBSTtBQUFVO0FBQ2QsVUFBTSxTQUFTLENBQUMsTUFBTSxFQUFFLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxJQUFJLENBQUMsTUFBTSxDQUFDLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQztBQUM1RCxVQUFNLE9BQU8sT0FBTyxJQUFJLENBQUM7QUFDekIsUUFBSSxNQUFNO0FBQ1IsbUJBQWEsS0FBSyxDQUFDO0FBQ25CLGFBQU8sT0FBTyxDQUFDO0FBQUEsSUFDakI7QUFDQSxRQUFJLFdBQVcsS0FBSyxFQUFFLEdBQUcsR0FBRztBQUMxQixVQUFJO0FBQU0sYUFBSyxDQUFDO0FBQ2hCO0FBQUEsSUFDRjtBQUNBLFVBQU0sSUFBSSxTQUFTO0FBQ25CLFFBQUksRUFBRSxJQUFJLElBQUk7QUFDWixVQUFJLEVBQUUsS0FBSyxNQUFNO0FBQ2pCLFVBQUk7QUFBTSxhQUFLLENBQUM7QUFDaEI7QUFBQSxJQUNGO0FBQ0EsVUFBTSxLQUFLLFdBQVcsTUFBTTtBQUMxQixhQUFPLE9BQU8sQ0FBQztBQUNmLFVBQUk7QUFBVTtBQUNkLFVBQUksRUFBRSxLQUFLLE1BQU07QUFDakIsV0FBSyxDQUFDO0FBQUEsSUFDUixHQUFHLElBQUksR0FBRztBQUNWLFdBQU8sSUFBSSxHQUFHLEVBQUUsR0FBRyxJQUFJLE9BQU8sQ0FBQztBQUMvQixTQUFLLENBQUM7QUFBQSxFQUNSO0FBQ0EsU0FBTztBQUFBLElBQ0w7QUFBQSxJQUNBLFVBQVUsT0FBTztBQUNmLGFBQU8sS0FBSyxLQUFLLEVBQUUsUUFBUSxDQUFDLE1BQU0sSUFBSSxHQUFHLE1BQU0sQ0FBQyxDQUFDLENBQUM7QUFBQSxJQUNwRDtBQUFBLElBQ0EsVUFBVTtBQUNSLGFBQU8sT0FBTztBQUFBLElBQ2hCO0FBQUEsSUFDQSxRQUFRLEdBQUc7QUFDVCxZQUFNLElBQUksT0FBTyxJQUFJLENBQUM7QUFDdEIsYUFBTyxJQUFJLEVBQUUsU0FBUztBQUFBLElBQ3hCO0FBQUEsSUFDQSxVQUFVO0FBQ1IsaUJBQVc7QUFDWCxhQUFPLFFBQVEsQ0FBQyxNQUFNLGFBQWEsRUFBRSxDQUFDLENBQUM7QUFDdkMsYUFBTyxNQUFNO0FBQUEsSUFDZjtBQUFBLEVBQ0Y7QUFDRjs7O0FDOUZPLElBQU0sY0FBYyxDQUFDLE9BQU8sRUFBRSxPQUFPLEVBQUUsTUFBTSxRQUFRLE1BQU0sRUFBRSxNQUFNLE9BQU8sQ0FBQyxHQUFHLE1BQU0sSUFBSSxFQUFFLElBQUksUUFBUSxDQUFDLEVBQUU7QUFDekcsU0FBUyxpQkFBaUIsR0FBRztBQUNsQyxNQUFJLFFBQVEsRUFBRSxNQUFNLElBQUksQ0FBQyxPQUFPLEVBQUUsTUFBTSxFQUFFLE1BQU0sS0FBSyxFQUFFLElBQUksTUFBTSxHQUFHLEtBQUssRUFBRSxLQUFLLE1BQU0sRUFBRSxFQUFFO0FBQzFGLFFBQU0sUUFBUSxJQUFJLElBQUksRUFBRSxPQUFPO0FBQy9CLFFBQU0sTUFBTSxNQUFNO0FBQ2hCLFVBQU0sSUFBSSxDQUFDO0FBQ1gsVUFBTSxRQUFRLENBQUMsTUFBTTtBQUNuQixRQUFFLEVBQUUsR0FBRyxJQUFJO0FBQUEsSUFDYixDQUFDO0FBQ0QsV0FBTztBQUFBLEVBQ1Q7QUFDQSxRQUFNLFNBQVMsTUFBTTtBQUNuQixVQUFNLElBQUksQ0FBQztBQUNYLFVBQU0sUUFBUSxDQUFDLE1BQU0sRUFBRSxJQUFJLFFBQVEsQ0FBQyxNQUFNO0FBQ3hDLFFBQUUsQ0FBQyxLQUFLLEVBQUUsQ0FBQyxLQUFLLEtBQUs7QUFBQSxJQUN2QixDQUFDLENBQUM7QUFDRixXQUFPO0FBQUEsRUFDVDtBQUNBLFFBQU0sU0FBUyxDQUFDLE1BQU0sT0FBTyxNQUFNLFFBQVEsQ0FBQyxNQUFNO0FBQ2hELE1BQUUsTUFBTSxFQUFFLElBQUksSUFBSSxDQUFDLE1BQU0sTUFBTSxPQUFPLEtBQUssQ0FBQztBQUFBLEVBQzlDLENBQUM7QUFDRCxRQUFNLE9BQU8sQ0FBQyxNQUFNLE1BQU0sU0FBUyxDQUFDO0FBQ3BDLFdBQVMsT0FBTyxHQUFHLE9BQU8sS0FBSyxRQUFRO0FBQ3JDLFFBQUksVUFBVTtBQUNkLFVBQU0sUUFBUSxDQUFDLE1BQU07QUFDbkIsWUFBTSxPQUFPLEtBQUssRUFBRSxJQUFJO0FBQ3hCLFVBQUksU0FBUyxTQUFTLFNBQVMsTUFBTTtBQUNuQyxjQUFNLElBQUksQ0FBQyxHQUFHLElBQUksSUFBSSxFQUFFLEdBQUcsQ0FBQztBQUM1QixZQUFJLEVBQUUsV0FBVyxFQUFFLElBQUksUUFBUTtBQUM3QixZQUFFLE1BQU07QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFDQSxZQUFJLEVBQUUsSUFBSSxXQUFXLEdBQUc7QUFDdEIsWUFBRSxPQUFPLFVBQVUsRUFBRSxJQUFJLElBQUksUUFBUTtBQUNyQyxvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLFdBQVcsU0FBUyxPQUFPO0FBQ3pCLGNBQU0sTUFBTSxDQUFDO0FBQ2IsVUFBRSxJQUFJLFFBQVEsQ0FBQyxNQUFNO0FBQ25CLGNBQUksQ0FBQyxLQUFLLElBQUksQ0FBQyxLQUFLLEtBQUs7QUFBQSxRQUMzQixDQUFDO0FBQ0QsY0FBTSxNQUFNLE9BQU8sS0FBSyxHQUFHLEVBQUUsT0FBTyxDQUFDLE1BQU0sSUFBSSxDQUFDLElBQUksTUFBTSxDQUFDO0FBQzNELFlBQUksSUFBSSxTQUFTLEtBQUssSUFBSSxXQUFXLEVBQUUsSUFBSSxRQUFRO0FBQ2pELFlBQUUsTUFBTTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUNBLFlBQUksRUFBRSxJQUFJLFdBQVcsR0FBRztBQUN0QixZQUFFLE9BQU8sRUFBRSxTQUFTLFNBQVMsUUFBUTtBQUNyQyxvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGO0FBQUEsSUFDRixDQUFDO0FBQ0QsZUFBVyxLQUFLLE1BQU0sTUFBTSxHQUFHO0FBQzdCLFVBQUksRUFBRSxTQUFTLFNBQVMsQ0FBQyxNQUFNLElBQUksRUFBRSxHQUFHLEdBQUc7QUFDekMsZUFBTyxFQUFFLEtBQUssRUFBRSxJQUFJLENBQUMsQ0FBQztBQUN0QixnQkFBUSxNQUFNLE9BQU8sQ0FBQyxNQUFNLE1BQU0sQ0FBQztBQUNuQyxrQkFBVTtBQUFBLE1BQ1o7QUFBQSxJQUNGO0FBQ0E7QUFDRSxZQUFNLElBQUksSUFBSSxHQUFHLElBQUksT0FBTztBQUM1QixpQkFBVyxLQUFLLE1BQU0sTUFBTSxHQUFHO0FBQzdCLFlBQUksRUFBRSxTQUFTLFNBQVMsQ0FBQyxLQUFLLENBQUM7QUFBRztBQUNsQyxjQUFNLFFBQVEsRUFBRSxFQUFFLElBQUksQ0FBQyxDQUFDO0FBQ3hCLFlBQUksQ0FBQyxTQUFTLENBQUMsS0FBSyxLQUFLO0FBQUc7QUFDNUIsWUFBSSxNQUFNLFNBQVMsT0FBTztBQUN4QixZQUFFLE9BQU87QUFDVCxZQUFFLE1BQU0sQ0FBQyxNQUFNLElBQUksQ0FBQyxDQUFDO0FBQ3JCLG9CQUFVO0FBQ1Y7QUFBQSxRQUNGO0FBQ0EsWUFBSSxRQUFRLE1BQU0sSUFBSSxLQUFLLENBQUMsTUFBTSxJQUFJLE1BQU0sR0FBRyxLQUFLLEVBQUUsTUFBTSxHQUFHLE1BQU0sR0FBRztBQUN0RSxZQUFFLE9BQU8sUUFBUSxNQUFNLElBQUk7QUFDM0IsWUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNO0FBQ3hCLGtCQUFRLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTSxLQUFLO0FBQ3ZDLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQ0E7QUFDRSxZQUFNLElBQUksSUFBSSxHQUFHLElBQUksT0FBTztBQUM1QixpQkFBVyxLQUFLLE1BQU0sTUFBTSxHQUFHO0FBQzdCLGNBQU0sT0FBTyxLQUFLLEVBQUUsSUFBSTtBQUN4QixZQUFJLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQztBQUFHO0FBQ3ZCLFlBQUksUUFBUTtBQUNaLGVBQU8sT0FBTztBQUNaLGtCQUFRO0FBQ1IsbUJBQVMsSUFBSSxHQUFHLElBQUksRUFBRSxJQUFJLFFBQVEsS0FBSztBQUNyQyxrQkFBTSxJQUFJLEVBQUUsSUFBSSxDQUFDLEdBQUcsUUFBUSxFQUFFLENBQUM7QUFDL0IsZ0JBQUksQ0FBQyxTQUFTLENBQUMsS0FBSyxLQUFLLEtBQUssVUFBVSxLQUFLLE1BQU0sU0FBUztBQUFNO0FBQ2xFLGdCQUFJLE1BQU0sSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDLE1BQU07QUFBRztBQUNoQyxrQkFBTSxTQUFTLEVBQUUsSUFBSSxNQUFNLEdBQUcsQ0FBQyxFQUFFLE9BQU8sTUFBTSxLQUFLLEVBQUUsSUFBSSxNQUFNLElBQUksQ0FBQyxDQUFDO0FBQ3JFLGdCQUFJLE9BQU8sU0FBUztBQUFnQjtBQUNwQyxjQUFFLE1BQU07QUFDUixvQkFBUSxNQUFNLE9BQU8sQ0FBQyxNQUFNLE1BQU0sS0FBSztBQUN2QyxjQUFFLENBQUMsSUFBSTtBQUNQLHNCQUFVO0FBQ1Ysb0JBQVE7QUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQTtBQUNFLFlBQU0sSUFBSSxJQUFJLEdBQUcsSUFBSSxPQUFPO0FBQzVCLGlCQUFXLEtBQUssTUFBTSxNQUFNLEdBQUc7QUFDN0IsY0FBTSxPQUFPLEtBQUssRUFBRSxJQUFJO0FBQ3hCLFlBQUksU0FBUyxTQUFTLFNBQVMsUUFBUSxDQUFDLEtBQUssQ0FBQztBQUFHO0FBQ2pELGNBQU0sT0FBTyxTQUFTLFFBQVEsT0FBTztBQUNyQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxFQUFFLElBQUksUUFBUSxLQUFLO0FBQ3JDLGdCQUFNLElBQUksRUFBRSxJQUFJLENBQUMsR0FBRyxRQUFRLEVBQUUsQ0FBQztBQUMvQixjQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssS0FBSyxLQUFLLE1BQU0sU0FBUyxRQUFRLE1BQU0sSUFBSSxDQUFDLEtBQUssRUFBRSxDQUFDLE1BQU07QUFBRztBQUNqRixnQkFBTSxTQUFTLEVBQUUsSUFBSSxPQUFPLENBQUMsR0FBRyxNQUFNLE1BQU0sQ0FBQztBQUM3QyxjQUFJLE1BQU0sSUFBSSxLQUFLLENBQUMsTUFBTSxPQUFPLFNBQVMsQ0FBQyxDQUFDLEdBQUc7QUFDN0MsY0FBRSxNQUFNO0FBQ1Isb0JBQVEsTUFBTSxPQUFPLENBQUMsTUFBTSxNQUFNLEtBQUs7QUFDdkMsc0JBQVU7QUFDVjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQTtBQUNFLFlBQU0sT0FBdUIsb0JBQUksSUFBSTtBQUNyQyxpQkFBVyxLQUFLLE1BQU0sTUFBTSxHQUFHO0FBQzdCLFlBQUksQ0FBQyxLQUFLLENBQUM7QUFBRztBQUNkLGNBQU0sTUFBTSxFQUFFLE9BQU8sTUFBTSxDQUFDLEdBQUcsRUFBRSxHQUFHLEVBQUUsS0FBSyxFQUFFLEtBQUssR0FBRztBQUNyRCxjQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUc7QUFDekIsWUFBSSxDQUFDLE1BQU07QUFDVCxlQUFLLElBQUksS0FBSyxDQUFDO0FBQ2Y7QUFBQSxRQUNGO0FBQ0EsWUFBSSxPQUFPLE1BQU0sT0FBTztBQUN4QixZQUFJLE1BQU0sSUFBSSxLQUFLLEdBQUcsR0FBRztBQUN2QixjQUFJLE1BQU0sSUFBSSxLQUFLLEdBQUc7QUFBRztBQUN6QixpQkFBTztBQUNQLGlCQUFPO0FBQ1AsZUFBSyxJQUFJLEtBQUssSUFBSTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxLQUFLLEtBQUssS0FBSyxHQUFHO0FBQ3pCLGdCQUFRLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTSxJQUFJO0FBQ3RDLGtCQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFDQTtBQUNFLFlBQU0sSUFBSSxPQUFPLEdBQUcsS0FBSyxNQUFNO0FBQy9CLGNBQVEsTUFBTSxPQUFPLENBQUMsTUFBTSxNQUFNLElBQUksRUFBRSxHQUFHLEtBQUssRUFBRSxFQUFFLEdBQUcsQ0FBQztBQUN4RCxVQUFJLE1BQU0sV0FBVztBQUFJLGtCQUFVO0FBQUEsSUFDckM7QUFDQSxRQUFJLENBQUM7QUFBUztBQUFBLEVBQ2hCO0FBQ0EsU0FBTyxTQUFTLE9BQU8sRUFBRSxNQUFNO0FBQ2pDO0FBQ08sU0FBUyxpQkFBaUIsR0FBRyxTQUFTLFFBQVEsS0FBSztBQUN4RCxXQUFTLFVBQVUsQ0FBQztBQUNwQixRQUFNLFFBQVEsQ0FBQyxLQUFLLFFBQVE7QUFDMUIsVUFBTSxJQUFJLFVBQVUsU0FBUyxTQUFTLEdBQUcsSUFBSSxDQUFDO0FBQzlDLFdBQU8sRUFBRSxRQUFRLE1BQU0sQ0FBQyxPQUFPLEtBQUssU0FBUyxPQUFPLENBQUMsSUFBSSxFQUFFLENBQUMsT0FBTyxJQUFJLENBQUMsQ0FBQztBQUFBLEVBQzNFO0FBQ0EsTUFBSSxLQUFLO0FBQ1AsV0FBTyxJQUFJLE1BQU0sQ0FBQyxRQUFRO0FBQ3hCLFlBQU0sTUFBTSxDQUFDO0FBQ2IsUUFBRSxPQUFPLFFBQVEsQ0FBQyxNQUFNO0FBQ3RCLFlBQUksQ0FBQyxJQUFJLElBQUksQ0FBQztBQUFBLE1BQ2hCLENBQUM7QUFDRCxhQUFPLE1BQU0sS0FBSyxHQUFHO0FBQUEsSUFDdkIsQ0FBQyxJQUFJLFVBQVU7QUFBQSxFQUNqQjtBQUNBLE1BQUksT0FBTztBQUNYLFFBQU0sTUFBTSxPQUFPLE9BQU8sS0FBSyxLQUFLLE1BQU0sT0FBTyxJQUFJLGVBQWUsS0FBSztBQUN6RSxXQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sS0FBSztBQUM3QixVQUFNLE1BQU0sQ0FBQztBQUNiLE1BQUUsT0FBTyxRQUFRLENBQUMsTUFBTTtBQUN0QixVQUFJLENBQUMsSUFBSSxJQUFJLElBQUksTUFBTSxJQUFJO0FBQUEsSUFDN0IsQ0FBQztBQUNELFFBQUksQ0FBQyxNQUFNLEtBQUssU0FBUyxHQUFHLEdBQUcsQ0FBQztBQUFHLGFBQU87QUFBQSxFQUM1QztBQUNBLFNBQU87QUFDVDtBQUNPLFNBQVMsY0FBYyxHQUFHLEtBQUssUUFBUTtBQUM1QyxRQUFNLFFBQVEsQ0FBQztBQUNmLFFBQU0sTUFBTSxDQUFDLE1BQU07QUFDakIsVUFBTSxJQUFJLE1BQU0sZUFBZSxFQUFFLFNBQVMsaUJBQWlCLENBQUMsR0FBRyxRQUFRLENBQUMsRUFBRSxJQUFJLFdBQVcsR0FBRyxLQUFLLENBQUM7QUFDbEcsTUFBRSxTQUFTO0FBQ1gsTUFBRSxRQUFRLEVBQUUsVUFBVSxZQUFZLEVBQUUsT0FBTyxJQUFJLEVBQUUsT0FBTyxHQUFHLE1BQU0sRUFBRTtBQUNuRSxVQUFNLEtBQUssQ0FBQztBQUFBLEVBQ2Q7QUFDQSxNQUFJLFdBQVcsUUFBUTtBQUNyQixRQUFJLFlBQVk7QUFDaEIsUUFBSTtBQUFLLE9BQUMsT0FBTyxPQUFPLFFBQVEsS0FBSyxFQUFFLFFBQVEsR0FBRztBQUFBLEVBQ3BEO0FBQU8sUUFBSSxNQUFNO0FBQ2pCLFFBQU0sS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLE1BQU0sUUFBUSxFQUFFLE1BQU0sU0FBUyxFQUFFLE1BQU0sT0FBTyxFQUFFLE1BQU0sSUFBSTtBQUNqRixRQUFNLE9BQU8sTUFBTSxDQUFDO0FBQ3BCLE9BQUssU0FBUyxZQUFZLENBQUM7QUFDM0IsT0FBSyxXQUFXLGlCQUFpQixHQUFHLEtBQUssU0FBUyxLQUFLLFFBQVEsR0FBRztBQUNsRSxTQUFPO0FBQ1Q7OztBQ3pNQSx1QkFBa0M7QUFDM0IsSUFBTSxRQUFRO0FBQ2QsU0FBUyxFQUFFLEtBQUssS0FBSyxRQUFRLE1BQU07QUFDeEMsUUFBTSxJQUFJLFNBQVMsY0FBYyxHQUFHO0FBQ3BDLE1BQUk7QUFBSyxNQUFFLFlBQVk7QUFDdkIsTUFBSSxTQUFTO0FBQVEsTUFBRSxjQUFjO0FBQ3JDLE1BQUk7QUFBUSxXQUFPLFlBQVksQ0FBQztBQUNoQyxTQUFPO0FBQ1Q7QUFDTyxTQUFTLEVBQUUsS0FBSyxPQUFPLFFBQVEsTUFBTTtBQUMxQyxRQUFNLElBQUksU0FBUyxnQkFBZ0IsT0FBTyxHQUFHO0FBQzdDLGFBQVcsS0FBSztBQUFPLE1BQUUsYUFBYSxHQUFHLE1BQU0sQ0FBQyxDQUFDO0FBQ2pELE1BQUksU0FBUztBQUFRLE1BQUUsY0FBYztBQUNyQyxNQUFJO0FBQVEsV0FBTyxZQUFZLENBQUM7QUFDaEMsU0FBTztBQUNUO0FBQ08sU0FBUyxVQUFVLElBQUksWUFBWTtBQUN4QyxLQUFHLGFBQWEsWUFBWSxHQUFHO0FBQy9CLEtBQUcsYUFBYSxRQUFRLFFBQVE7QUFDaEMsS0FBRyxpQkFBaUIsU0FBUyxVQUFVO0FBQ3ZDLEtBQUcsaUJBQWlCLFdBQVcsQ0FBQyxRQUFRO0FBQ3RDLFFBQUksSUFBSSxRQUFRLFdBQVcsSUFBSSxRQUFRLEtBQUs7QUFDMUMsVUFBSSxlQUFlO0FBQ25CLGlCQUFXLEdBQUc7QUFBQSxJQUNoQjtBQUFBLEVBQ0YsQ0FBQztBQUNELFNBQU87QUFDVDtBQUNPLElBQU0sUUFBUSxDQUFDLE9BQU8sT0FBTywwQkFBMEIsYUFBYSxzQkFBc0IsRUFBRSxJQUFJLFdBQVcsSUFBSSxDQUFDO0FBQ2hILFNBQVMsS0FBSyxPQUFPLFFBQVE7QUFDbEMsTUFBSSxPQUF3QixnQ0FBZTtBQUFZLFdBQU8sYUFBYSxHQUFvQiw2QkFBWSxPQUFPLEtBQUssQ0FBQztBQUFBO0FBQ25ILFdBQU8sWUFBWSxTQUFTLGVBQWUsS0FBSyxDQUFDO0FBQ3hEOzs7QUNoQ0EsSUFBQUMsbUJBQXVCO0FBRXZCLElBQUFDLG9CQUFrQztBQUMzQixTQUFTLGNBQWMsT0FBTztBQUNuQyxTQUFPLE1BQU0sSUFBSSxDQUFDLE1BQU07QUFDdEIsVUFBTSxRQUFRLENBQUM7QUFDZixRQUFJLEVBQUUsT0FBTyxFQUFFLFFBQVEsRUFBRTtBQUFLLFlBQU0sS0FBSyxLQUFLLEdBQUcsRUFBRSxJQUFJLENBQUMsTUFBTSxFQUFFLEdBQUcsSUFBSTtBQUN2RSxRQUFJLEVBQUUsUUFBUTtBQUFNLFlBQU0sS0FBSyxLQUFLLEdBQUcsRUFBRSxJQUFJLENBQUMsTUFBTSxFQUFFLEdBQUcsSUFBSTtBQUM3RCxXQUFPLE1BQU0sS0FBSyxJQUFJO0FBQUEsRUFDeEIsQ0FBQyxFQUFFLEtBQUssSUFBSTtBQUNkO0FBQ08sU0FBUyxVQUFVLEdBQUc7QUFDM0IsUUFBTSxLQUFLLENBQUM7QUFDWixJQUFFLE9BQU8sUUFBUSxDQUFDLE1BQU07QUFDdEIsT0FBRyxDQUFDLElBQUksUUFBUTtBQUFBLEVBQ2xCLENBQUM7QUFDRCxJQUFFLE1BQU0sUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUN4QixPQUFHLEVBQUUsR0FBRyxJQUFJLE9BQU8sSUFBSTtBQUFBLEVBQ3pCLENBQUM7QUFDRCxRQUFNLE1BQU0sQ0FBQyxjQUFjO0FBQzNCLElBQUUsT0FBTyxRQUFRLENBQUMsTUFBTSxJQUFJLEtBQUssS0FBSyxHQUFHLENBQUMsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDO0FBQ3RELElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxJQUFJLEtBQUssS0FBSyxHQUFHLEVBQUUsR0FBRyxDQUFDLElBQUksRUFBRSxJQUFJLEdBQUcsQ0FBQztBQUM1RCxJQUFFLFFBQVEsUUFBUSxDQUFDLE1BQU0sSUFBSSxLQUFLLFNBQVMsQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDO0FBQ3ZELElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxFQUFFLElBQUksUUFBUSxDQUFDLE1BQU0sSUFBSSxLQUFLLEVBQUUsT0FBTyxDQUFDLElBQUksS0FBSyxHQUFHLENBQUMsQ0FBQyxRQUFRLENBQUMsS0FBSyxHQUFHLEVBQUUsR0FBRyxDQUFDLEtBQUssS0FBSyxHQUFHLENBQUMsQ0FBQyxRQUFRLEdBQUcsRUFBRSxHQUFHLENBQUMsRUFBRSxDQUFDLENBQUM7QUFDeEksSUFBRSxRQUFRLFFBQVEsQ0FBQyxNQUFNLElBQUksS0FBSyxLQUFLLEdBQUcsQ0FBQyxDQUFDLFlBQVksQ0FBQyxFQUFFLENBQUM7QUFDNUQsU0FBTyxpQkFBaUIsSUFBSSxLQUFLLElBQUksSUFBSTtBQUMzQztBQUNPLFNBQVMsS0FBSyxNQUFNO0FBQ3pCLFFBQU0sT0FBTyxNQUFNLElBQXFCLHlCQUFPLHFCQUFxQjtBQUNwRSxNQUFJLE9BQU8sY0FBYyxlQUFlLFVBQVU7QUFBVyxjQUFVLFVBQVUsVUFBVSxJQUFJLEVBQUUsS0FBSyxJQUFJO0FBQUE7QUFDckcsU0FBSztBQUNaOzs7QUM1QkEsSUFBSSxhQUFhO0FBQ2pCLElBQUksT0FBTztBQUFBLEVBQ1QsRUFBRSxPQUFPLFNBQVMsTUFBTSx1RUFBdUUsT0FBTztBQUFBLElBQ3BHLENBQUMsT0FBTywyQ0FBMkMsZUFBZTtBQUFBLElBQ2xFLENBQUMsTUFBTSw2Q0FBNkMsY0FBYztBQUFBLElBQ2xFLENBQUMsUUFBUSx3QkFBd0IsZ0JBQWdCO0FBQUEsSUFDakQsQ0FBQyxPQUFPLHVCQUF1QixlQUFlO0FBQUEsSUFDOUMsQ0FBQyxPQUFPLG1EQUFtRCxlQUFlO0FBQUEsSUFDMUUsQ0FBQyxRQUFRLG9EQUFvRCxnQkFBZ0I7QUFBQSxJQUM3RSxDQUFDLE9BQU8sNkJBQTZCLGFBQWE7QUFBQSxJQUNsRCxDQUFDLE9BQU8sdUNBQXVDLGFBQWE7QUFBQSxJQUM1RCxDQUFDLE9BQU8sOEdBQThHLHFCQUFxQjtBQUFBLEVBQzdJLEVBQUU7QUFBQSxFQUNGLEVBQUUsT0FBTyxvQkFBb0IsT0FBTztBQUFBLElBQ2xDLENBQUMsaUJBQWlCLHlIQUF5SCxVQUFVO0FBQUEsSUFDckosQ0FBQyxjQUFjLGlDQUFpQyxtQkFBbUI7QUFBQSxJQUNuRSxDQUFDLG9CQUFvQixxSkFBcUosNkRBQTZEO0FBQUEsSUFDdk8sQ0FBQyxZQUFZLHdDQUF3QyxnREFBZ0Q7QUFBQSxFQUN2RyxFQUFFO0FBQUEsRUFDRixFQUFFLE9BQU8sdUNBQXVDLE9BQU87QUFBQSxJQUNyRCxDQUFDLFNBQVMsMkNBQTJDLDRCQUE0QjtBQUFBLElBQ2pGLENBQUMsaUJBQWlCLHFEQUFxRCx5Q0FBeUM7QUFBQSxJQUNoSCxDQUFDLHVCQUF1Qiw2R0FBNkcsbUVBQW1FO0FBQUEsSUFDeE0sQ0FBQyxrQkFBa0IsZ0dBQWdHLDhEQUE4RDtBQUFBLElBQ2pMLENBQUMsWUFBWSxrSEFBa0gsMERBQTBEO0FBQUEsSUFDekwsQ0FBQyxZQUFZLDJFQUEyRSx1Q0FBdUM7QUFBQSxJQUMvSCxDQUFDLFVBQVUscUVBQXFFLHdDQUF3QztBQUFBLElBQ3hILENBQUMsaUJBQWlCLGlEQUFpRCx5REFBeUQ7QUFBQSxJQUM1SCxDQUFDLHFCQUFxQiwrRkFBK0YsMkRBQTJEO0FBQUEsSUFDaEwsQ0FBQyxnQkFBZ0IsaUNBQWlDLHNEQUFzRDtBQUFBLEVBQzFHLEVBQUU7QUFBQSxFQUNGLEVBQUUsT0FBTyx3QkFBd0IsT0FBTztBQUFBLElBQ3RDLENBQUMsZUFBZSw4RUFBOEUsSUFBSTtBQUFBLElBQ2xHLENBQUMsb0JBQW9CLDZFQUE2RSxJQUFJO0FBQUEsSUFDdEcsQ0FBQyxrQkFBa0IsNkhBQTZILElBQUk7QUFBQSxJQUNwSixDQUFDLDBCQUEwQixxR0FBcUcsSUFBSTtBQUFBLElBQ3BJLENBQUMsVUFBVSx1RUFBdUUsSUFBSTtBQUFBLElBQ3RGLENBQUMsZ0JBQWdCLHNGQUFzRixJQUFJO0FBQUEsRUFDN0csRUFBRTtBQUFBLEVBQ0YsRUFBRSxPQUFPLDJCQUEyQixPQUFPO0FBQUEsSUFDekMsQ0FBQyxtQ0FBbUMsNkJBQTZCLElBQUk7QUFBQSxJQUNyRSxDQUFDLHVEQUFrRCxrRkFBa0YsSUFBSTtBQUFBLElBQ3pJLENBQUMsOENBQThDLHlDQUF5QyxJQUFJO0FBQUEsSUFDNUYsQ0FBQyw2Q0FBNkMsNkRBQTZELElBQUk7QUFBQSxJQUMvRyxDQUFDLDBCQUEwQixvREFBb0QsSUFBSTtBQUFBLEVBQ3JGLEVBQUU7QUFBQSxFQUNGLEVBQUUsT0FBTyxZQUFZLE9BQU87QUFBQSxJQUMxQixDQUFDLFVBQVUscUpBQXFKLElBQUk7QUFBQSxJQUNwSyxDQUFDLFdBQVcsdUZBQXVGLElBQUk7QUFBQSxJQUN2RyxDQUFDLFVBQVUsc0VBQXNFLElBQUk7QUFBQSxJQUNyRixDQUFDLGtCQUFrQiw0RUFBNEUsSUFBSTtBQUFBLElBQ25HLENBQUMsZ0JBQWdCLHlEQUF5RCxJQUFJO0FBQUEsRUFDaEYsRUFBRTtBQUNKO0FBRU8sU0FBUyxXQUFXLFFBQVEsUUFBUTtBQUN6QyxRQUFNLE9BQU8sRUFBRSxPQUFPLFdBQVcsTUFBTTtBQUN2QyxJQUFFLE9BQU8saUJBQWlCLE1BQU0sdUJBQXVCO0FBQ3ZELE9BQUssUUFBUSxDQUFDLFFBQVE7QUFDcEIsVUFBTSxNQUFNLEVBQUUsT0FBTyxlQUFlLElBQUk7QUFDeEMsTUFBRSxPQUFPLFlBQVksS0FBSyxJQUFJLEtBQUs7QUFDbkMsUUFBSSxJQUFJO0FBQU0sUUFBRSxPQUFPLFdBQVcsS0FBSyxJQUFJLElBQUk7QUFDL0MsUUFBSSxNQUFNLFFBQVEsQ0FBQyxDQUFDLE1BQU0sTUFBTSxPQUFPLE1BQU07QUFDM0MsVUFBSSxDQUFDLFNBQVM7QUFDWixjQUFNLE1BQU0sRUFBRSxPQUFPLGVBQWUsR0FBRztBQUN2QyxVQUFFLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDcEIsVUFBRSxRQUFRLElBQUksS0FBSyxRQUFRLElBQUk7QUFDL0I7QUFBQSxNQUNGO0FBQ0EsWUFBTSxNQUFNLEVBQUUsV0FBVyxnQkFBZ0IsR0FBRztBQUM1QyxZQUFNLE1BQU0sRUFBRSxXQUFXLElBQUksR0FBRztBQUNoQyxRQUFFLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDcEIsUUFBRSxRQUFRLElBQUksS0FBSyxRQUFRLElBQUk7QUFDL0IsVUFBSSxPQUFPO0FBQ1gsVUFBSSxpQkFBaUIsVUFBVSxNQUFNO0FBQ25DLFlBQUksQ0FBQyxJQUFJLFFBQVE7QUFBTTtBQUN2QixlQUFPO0FBQ1AsVUFBRSxPQUFPLGdCQUFnQixLQUFLLE9BQU87QUFDckMsVUFBRSxVQUFVLFlBQVksS0FBSyxjQUFjLEVBQUUsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLGVBQWUsVUFBVSxPQUFPLENBQUM7QUFDbkgsb0JBQVksU0FBUyxFQUFFLE9BQU8sZ0JBQWdCLEdBQUcsR0FBRyxNQUFNO0FBQUEsTUFDNUQsQ0FBQztBQUFBLElBQ0gsQ0FBQztBQUFBLEVBQ0gsQ0FBQztBQUNIOzs7QUNyRk8sSUFBTSxhQUFhLEVBQUUsS0FBSyxNQUFNLElBQUksT0FBTyxLQUFLLE9BQU8sS0FBSyxNQUFNO0FBQ2xFLElBQU0sVUFBVSxDQUFDLE1BQU07QUFDNUIsUUFBTSxLQUFLLE1BQU0sRUFBRSxJQUFJO0FBQ3ZCLFNBQU8sRUFBRSxPQUFPLEdBQUcsT0FBTyxLQUFLLENBQUMsR0FBRyxLQUFLLEtBQUssRUFBRSxJQUFJLElBQUksTUFBTSxDQUFDLEdBQUcsT0FBTyxHQUFHLFVBQVUsTUFBTTtBQUM3RjtBQUNPLElBQU0sVUFBVSxDQUFDLE1BQU07QUFDNUIsSUFBRSxRQUFRLFdBQVcsRUFBRSxLQUFLO0FBQzVCLElBQUUsT0FBTztBQUNULElBQUUsTUFBTSxFQUFFLElBQUksSUFBSSxDQUFDLE1BQU0sSUFBSSxDQUFDO0FBQ2hDO0FBQ08sU0FBUyxZQUFZLEdBQUcsT0FBTztBQUNwQyxRQUFNLE9BQXVCLG9CQUFJLElBQUk7QUFDckMsSUFBRSxNQUFNLFFBQVEsQ0FBQyxNQUFNLEtBQUssSUFBSSxHQUFHLFFBQVEsQ0FBQyxDQUFDLENBQUM7QUFDOUMsUUFBTSxPQUFPLENBQUM7QUFDZCxJQUFFLE1BQU0sUUFBUSxDQUFDLE1BQU0sRUFBRSxJQUFJLFFBQVEsQ0FBQyxHQUFHLE1BQU07QUFDN0MsS0FBQyxLQUFLLENBQUMsSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLEdBQUcsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQUEsRUFDdkMsQ0FBQyxDQUFDO0FBQ0YsV0FBUyxJQUFJLEVBQUUsTUFBTSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDNUMsVUFBTSxJQUFJLEVBQUUsTUFBTSxDQUFDLEdBQUcsSUFBSSxLQUFLLElBQUksQ0FBQztBQUNwQyxRQUFJLEVBQUU7QUFBTztBQUNiLFVBQU0sT0FBTyxLQUFLLEVBQUUsR0FBRyxLQUFLLENBQUM7QUFDN0IsUUFBSSxPQUFPO0FBQ1gsU0FBSyxRQUFRLENBQUMsQ0FBQyxJQUFJLENBQUMsTUFBTTtBQUN4QixjQUFRLEtBQUssSUFBSSxFQUFFLEVBQUUsSUFBSSxDQUFDO0FBQUEsSUFDNUIsQ0FBQztBQUNELFVBQU0sT0FBTyxLQUFLLFVBQVUsT0FBTyxJQUFJLEtBQUssU0FBUyxJQUFJO0FBQ3pELFFBQUksRUFBRSxRQUFRO0FBQU0sY0FBUSxDQUFDO0FBQUEsRUFDL0I7QUFDQSxNQUFJO0FBQU8sVUFBTSxRQUFRLENBQUMsTUFBTTtBQUM5QixZQUFNLElBQUksS0FBSyxJQUFJLENBQUM7QUFDcEIsVUFBSSxLQUFLLENBQUMsRUFBRTtBQUFPLGdCQUFRLENBQUM7QUFBQSxJQUM5QixDQUFDO0FBQ0QsU0FBTztBQUNUO0FBQ08sU0FBUyxrQkFBa0IsR0FBRyxNQUFNO0FBQ3pDLFFBQU0sVUFBMEIsb0JBQUksSUFBSTtBQUN4QyxJQUFFLE1BQU0sUUFBUSxDQUFDLE1BQU07QUFDckIsUUFBSSxDQUFDLEtBQUssSUFBSSxDQUFDLEVBQUU7QUFBSztBQUN0QixRQUFJLElBQUksR0FBRyxLQUFLO0FBQ2hCLE1BQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxFQUFFLElBQUksUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUM3QyxVQUFJLE1BQU0sRUFBRTtBQUFLO0FBQ2pCO0FBQ0EsVUFBSSxDQUFDLEtBQUssSUFBSSxDQUFDLEVBQUUsSUFBSSxDQUFDO0FBQUcsYUFBSztBQUFBLElBQ2hDLENBQUMsQ0FBQztBQUNGLFFBQUksS0FBSztBQUFJLGNBQVEsSUFBSSxFQUFFLEdBQUc7QUFBQSxFQUNoQyxDQUFDO0FBQ0QsU0FBTztBQUNUOzs7QUM5Q08sSUFBTSxPQUFPO0FBQ2IsSUFBTSxTQUFTO0FBQ2YsSUFBTSxNQUFNO0FBQ1osSUFBTSxXQUFXO0FBQ2pCLElBQU0sVUFBVTtBQUVoQixTQUFTLFNBQVMsT0FBTyxHQUFHO0FBQ2pDLFFBQU0sSUFBSSxJQUFJO0FBQ2QsVUFBUSxPQUFPO0FBQUEsSUFDYixLQUFLO0FBQU8sYUFBTyxTQUFTLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFVBQVUsS0FBSyxDQUFDLElBQUksQ0FBQztBQUFBLElBQ2xFLEtBQUs7QUFBQSxJQUNMLEtBQUs7QUFBTyxhQUFPLGlCQUFpQixDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDO0FBQUEsSUFDOUQsS0FBSztBQUFPLGFBQU8sWUFBWSxJQUFJLEdBQUcsUUFBUSxJQUFJLEdBQUcsT0FBTyxDQUFDO0FBQUEsSUFDN0Q7QUFBUyxhQUFPLFlBQVksQ0FBQyxPQUFPLENBQUM7QUFBQSxFQUN2QztBQUNGO0FBRU8sSUFBTSxXQUFXO0FBQ2pCLElBQU0sVUFBVTtBQUNoQixJQUFNLFlBQVk7QUFDbEIsSUFBTSxRQUFRLENBQUMsU0FBUyxJQUFJLElBQUk7QUFDaEMsSUFBTSxjQUFjLENBQUMsV0FBVyxXQUFXLFVBQVUsS0FBSyxJQUFJLEdBQUcsU0FBUyxDQUFDLElBQUk7QUFFL0UsU0FBUyxPQUFPLEdBQUcsS0FBSztBQUM3QixRQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sTUFBTSxJQUFJLE1BQU0sS0FBSyxPQUFPLElBQUksVUFBVTtBQUNwRSxRQUFNLFFBQVEsQ0FBQyxHQUFHLEtBQUssQ0FBQztBQUN4QixJQUFFLE9BQU8sUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUN6QixVQUFNLENBQUMsSUFBSTtBQUNYLE9BQUcsQ0FBQyxJQUFJLEtBQUssSUFBSTtBQUFBLEVBQ25CLENBQUM7QUFDRCxJQUFFLE1BQU0sUUFBUSxDQUFDLE1BQU07QUFDckIsTUFBRSxRQUFRLElBQUksS0FBSyxJQUFJLEdBQUcsRUFBRSxJQUFJLElBQUksQ0FBQyxNQUFNLE1BQU0sQ0FBQyxDQUFDLENBQUM7QUFDcEQsVUFBTSxFQUFFLEdBQUcsSUFBSSxFQUFFO0FBQ2pCLE1BQUUsSUFBSSxLQUFLLElBQUksSUFBSSxNQUFNLEVBQUUsSUFBSSxTQUFTLEVBQUU7QUFBQSxFQUM1QyxDQUFDO0FBQ0QsUUFBTSxPQUFPLEVBQUUsTUFBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEVBQUUsTUFBTSxJQUFJLENBQUMsTUFBTSxFQUFFLEtBQUssQ0FBQyxJQUFJO0FBQ3pFLFFBQU0sT0FBTyxDQUFDO0FBQ2QsV0FBUyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUs7QUFDOUIsVUFBTSxPQUFPLElBQUksYUFBYSxJQUFJLFVBQVUsQ0FBQyxLQUFLO0FBQ2xELFNBQUssQ0FBQyxJQUFJLE1BQU0sSUFBSSxPQUFPLEtBQUssSUFBSSxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLFNBQVMsS0FBSyxJQUFJLElBQUksTUFBTSxJQUFJO0FBQUEsRUFDaEc7QUFDQSxJQUFFLE1BQU0sUUFBUSxDQUFDLE1BQU07QUFBRSxNQUFFLEtBQUssS0FBSyxFQUFFLEtBQUs7QUFBQSxFQUFHLENBQUM7QUFDaEQsTUFBSSxTQUFTLEtBQUssS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUs7QUFDMUQsV0FBUyxJQUFJLEdBQUcsS0FBSyxNQUFNLEtBQUs7QUFDOUIsVUFBTSxLQUFLLEVBQUUsTUFBTSxPQUFPLENBQUMsTUFBTSxFQUFFLFVBQVUsQ0FBQztBQUM5QyxPQUFHLFFBQVEsQ0FBQyxNQUFNO0FBQ2hCLFFBQUUsT0FBTyxFQUFFLElBQUksT0FBTyxDQUFDLEdBQUcsTUFBTSxJQUFJLEdBQUcsQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFLElBQUk7QUFBQSxJQUN4RCxDQUFDO0FBQ0QsT0FBRyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsT0FBTyxFQUFFLElBQUk7QUFDakMsUUFBSSxhQUFhO0FBQ2pCLE9BQUcsUUFBUSxDQUFDLE1BQU07QUFDaEIsWUFBTSxNQUFNLEtBQUssSUFBSSxFQUFFLE9BQU8sRUFBRSxJQUFJLEdBQUcsYUFBYSxNQUFNLEVBQUU7QUFDNUQsUUFBRSxLQUFLLE1BQU0sRUFBRSxJQUFJO0FBQ25CLG1CQUFhLE1BQU0sRUFBRTtBQUNyQixTQUFHLEVBQUUsR0FBRyxJQUFJLEVBQUU7QUFDZCxlQUFTLEtBQUssSUFBSSxRQUFRLFVBQVU7QUFBQSxJQUN0QyxDQUFDO0FBQUEsRUFDSDtBQUNBLE1BQUksUUFBUSxPQUFPO0FBQ25CLElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTTtBQUFFLFlBQVEsS0FBSyxJQUFJLE9BQU8sRUFBRSxLQUFLLFNBQVMsRUFBRTtBQUFBLEVBQUcsQ0FBQztBQUN2RSxJQUFFLFFBQVEsUUFBUSxDQUFDLE1BQU07QUFDdkIsWUFBUSxLQUFLLElBQUksT0FBTyxFQUFFLE9BQU8sQ0FBQyxFQUFFLEtBQUssU0FBUyxLQUFLLEVBQUUsU0FBUyxJQUFJLEVBQUU7QUFBQSxFQUMxRSxDQUFDO0FBQ0QsU0FBTyxFQUFFLElBQUksTUFBTSxPQUFPLE9BQU8sUUFBUSxTQUFTLElBQUk7QUFDeEQ7QUFFTyxTQUFTLFlBQVksR0FBRyxHQUFHLE1BQU07QUFDdEMsUUFBTSxJQUFJLEVBQUUsSUFBSSxRQUFRLFFBQVEsS0FBSyxJQUFJLElBQUksT0FBTyxDQUFDLEdBQUcsUUFBUSxLQUFLLElBQUksSUFBSSxRQUFRLENBQUM7QUFDdEYsUUFBTSxPQUFPLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxRQUFRLFVBQVUsSUFBSSxFQUFFLElBQUk7QUFDOUQsU0FBTyxFQUFFLEtBQUssUUFBUSxPQUFPO0FBQy9CO0FBRU8sU0FBUyxXQUFXLEdBQUcsR0FBRyxNQUFNO0FBQ3JDLFFBQU0sUUFBUSxFQUFFLE1BQU0sSUFBSSxDQUFDLE9BQU8sRUFBRSxHQUFHLElBQUksRUFBRSxLQUFLLEdBQUcsSUFBSSxFQUFFLEtBQUssU0FBUyxHQUFHLElBQUksRUFBRSxLQUFLLEVBQUUsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEtBQUssRUFBRSxJQUFJLElBQUksR0FBRyxFQUFFO0FBQy9ILFFBQU0sU0FBUyxvQkFBSSxJQUFJO0FBQ3ZCLE1BQUksUUFBUTtBQUNaLElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxFQUFFLElBQUksUUFBUSxDQUFDLEtBQUssTUFBTTtBQUMvQyxVQUFNLElBQUksRUFBRSxPQUFPLEdBQUc7QUFDdEIsVUFBTSxLQUFLLElBQUksRUFBRSxLQUFLLFNBQVMsTUFBTSxLQUFLLElBQUksRUFBRSxLQUFLLEVBQUUsR0FBRyxHQUFHLEdBQUcsS0FBSyxZQUFZLEdBQUcsR0FBRyxJQUFJO0FBQzNGLFFBQUksTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLE1BQU0sS0FBSyxFQUFFLE1BQU0sS0FBSyxFQUFFLEtBQUssS0FBSyxLQUFLLEVBQUUsS0FBSyxNQUFNLEtBQUssRUFBRSxNQUFNLEtBQUssRUFBRSxFQUFFLEdBQUc7QUFDckcsYUFBTyxJQUFJLEVBQUUsTUFBTSxNQUFNLEdBQUcsRUFBRSxNQUFNLFFBQVEsRUFBRSxDQUFDO0FBQy9DO0FBQUEsSUFDRjtBQUFBLEVBQ0YsQ0FBQyxDQUFDO0FBQ0YsU0FBTyxFQUFFLFFBQVEsT0FBTyxLQUFLLElBQUksT0FBTyxDQUFDLEVBQUU7QUFDN0M7QUFFTyxTQUFTLGFBQWEsR0FBRyxHQUFHLE1BQU07QUFDdkMsUUFBTSxVQUFVLG9CQUFJLElBQUk7QUFDeEIsSUFBRSxNQUFNLFFBQVEsQ0FBQyxNQUFNO0FBQ3JCLFFBQUksQ0FBQyxRQUFRLElBQUksRUFBRSxLQUFLO0FBQUcsY0FBUSxJQUFJLEVBQUUsT0FBTyxDQUFDLENBQUM7QUFDbEQsWUFBUSxJQUFJLEVBQUUsS0FBSyxFQUFFLEtBQUssQ0FBQztBQUFBLEVBQzdCLENBQUM7QUFDRCxRQUFNLFVBQVUsb0JBQUksSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLE9BQU8sQ0FBQztBQUNoRCxhQUFXLENBQUMsS0FBSyxLQUFLLEtBQUssU0FBUztBQUNsQyxVQUFNLFNBQVMsb0JBQUksSUFBSTtBQUN2QixVQUFNLFFBQVEsQ0FBQyxNQUFNLEVBQUUsSUFBSSxRQUFRLENBQUMsS0FBSyxNQUFNO0FBQzdDLFlBQU0sTUFBTSxFQUFFLE1BQU0sTUFBTSxHQUFHLElBQUksRUFBRSxPQUFPLEdBQUcsR0FBRyxRQUFRLEtBQUssT0FBTyxJQUFJLEdBQUc7QUFDM0UsWUFBTSxLQUFLLFFBQVEsTUFBTSxNQUFNLElBQUksSUFBSSxJQUFJLEVBQUUsS0FBSyxFQUFFLEdBQUcsR0FBRztBQUMxRCxZQUFNLEtBQUssRUFBRSxLQUFLLEVBQUUsSUFBSSxJQUFJLEVBQUUsS0FBSyxJQUFJLE1BQU0sRUFBRSxJQUFJLFNBQVM7QUFDNUQsVUFBSSxDQUFDLE9BQU8sSUFBSSxHQUFHO0FBQUcsZUFBTyxJQUFJLEtBQUssRUFBRSxLQUFLLElBQUksVUFBVSxJQUFJLFdBQVcsTUFBTSxDQUFDLEdBQUcsT0FBTyxFQUFFLENBQUM7QUFDOUYsWUFBTSxJQUFJLE9BQU8sSUFBSSxHQUFHO0FBQ3hCLFFBQUUsS0FBSyxLQUFLLElBQUksRUFBRSxJQUFJLElBQUksRUFBRTtBQUM1QixRQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsSUFBSSxJQUFJLEVBQUU7QUFDNUIsUUFBRSxLQUFLLEtBQUssR0FBRztBQUFBLElBQ2pCLENBQUMsQ0FBQztBQUNGLFVBQU0sT0FBTyxDQUFDLEdBQUcsT0FBTyxPQUFPLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRTtBQUMzRSxVQUFNLE9BQU8sQ0FBQztBQUNkLFNBQUssUUFBUSxDQUFDLE1BQU07QUFDbEIsVUFBSSxFQUFFLEtBQUssRUFBRSxNQUFNLEdBQUc7QUFDcEIsWUFBSSxJQUFJLEtBQUssVUFBVSxDQUFDLFFBQVEsTUFBTSxFQUFFLEtBQUssQ0FBQztBQUM5QyxZQUFJLElBQUksR0FBRztBQUNULGNBQUksS0FBSztBQUNULGVBQUssS0FBSyxTQUFTO0FBQUEsUUFDckI7QUFDQSxhQUFLLENBQUMsSUFBSSxFQUFFO0FBQ1osVUFBRSxRQUFRO0FBQUEsTUFDWjtBQUNBLFFBQUUsS0FBSyxRQUFRLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRyxFQUFFLEtBQUssQ0FBQztBQUFBLElBQy9DLENBQUM7QUFDRCxXQUFPLEdBQUcsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU07QUFDckMsU0FBSyxHQUFHLElBQUk7QUFBQSxFQUNkO0FBQ0EsU0FBTyxFQUFFLFNBQVMsUUFBUSxLQUFLO0FBQ2pDO0FBRU8sU0FBUyxTQUFTLEdBQUcsTUFBTSxTQUFTO0FBQ3pDLFFBQU0sS0FBSyxPQUFPLEdBQUcsRUFBRSxNQUFNLElBQUksS0FBSyxDQUFDO0FBQ3ZDLE1BQUksR0FBRyxPQUFPO0FBQUcsV0FBTztBQUN4QixTQUFPLE1BQU0sTUFBTSxVQUFVLEdBQUcsVUFBVSxHQUFHLE9BQU8sSUFBSSxJQUFJLEdBQUc7QUFDakU7OztBQ3BJQSxJQUFBQyxtQkFBNkI7QUFFN0IsSUFBQUMsb0JBQWtDO0FBQ2xDLElBQUksY0FBYztBQUFBLEVBQ2hCO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQ0Y7QUFDTyxTQUFTLFlBQVksS0FBSztBQUMvQixRQUFNLFFBQVEsSUFBSSxVQUFVLElBQUk7QUFDaEMsUUFBTSxNQUFNLENBQUMsS0FBSyxHQUFHLElBQUksaUJBQWlCLEdBQUcsQ0FBQyxHQUFHLE1BQU0sQ0FBQyxPQUFPLEdBQUcsTUFBTSxpQkFBaUIsR0FBRyxDQUFDO0FBQzdGLE1BQUksUUFBUSxDQUFDLElBQUksTUFBTTtBQUNyQixVQUFNLEtBQUssaUJBQWlCLEVBQUU7QUFDOUIsZ0JBQVksUUFBUSxDQUFDLE1BQU07QUFDekIsWUFBTSxJQUFJLEdBQUcsaUJBQWlCLENBQUM7QUFDL0IsVUFBSTtBQUFHLFlBQUksQ0FBQyxFQUFFLE1BQU0sWUFBWSxHQUFHLENBQUM7QUFBQSxJQUN0QyxDQUFDO0FBQ0QsUUFBSSxDQUFDLEVBQUUsZ0JBQWdCLE9BQU87QUFBQSxFQUNoQyxDQUFDO0FBQ0QsUUFBTSxNQUFNLGVBQWUsV0FBVztBQUN0QyxRQUFNLEtBQUssTUFBTSxhQUFhLFNBQVMsRUFBRSxNQUFNLEtBQUssRUFBRSxJQUFJLE1BQU07QUFDaEUsUUFBTSxNQUFNLGlCQUFpQixTQUFTLElBQUksRUFBRSxpQkFBaUIsc0JBQXNCLEtBQUssSUFBSSxLQUFLLEtBQUs7QUFDdEcsUUFBTSxPQUFPLFNBQVMsZ0JBQWdCLE9BQU8sTUFBTTtBQUNuRCxPQUFLLGFBQWEsS0FBSyxDQUFDO0FBQ3hCLE9BQUssYUFBYSxLQUFLLENBQUM7QUFDeEIsT0FBSyxhQUFhLFNBQVMsR0FBRyxDQUFDLENBQUM7QUFDaEMsT0FBSyxhQUFhLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFDakMsT0FBSyxhQUFhLFFBQVEsRUFBRTtBQUM1QixRQUFNLGFBQWEsTUFBTSxNQUFNLFVBQVU7QUFDekMsUUFBTSxhQUFhLFNBQVMsS0FBSztBQUNqQyxRQUFNLGFBQWEsU0FBUyxHQUFHLENBQUMsQ0FBQztBQUNqQyxRQUFNLGFBQWEsVUFBVSxHQUFHLENBQUMsQ0FBQztBQUNsQyxTQUFPLEVBQUUsTUFBTSxJQUFJLGNBQWMsRUFBRSxrQkFBa0IsS0FBSyxHQUFHLE9BQU8sR0FBRyxDQUFDLEdBQUcsUUFBUSxHQUFHLENBQUMsRUFBRTtBQUMzRjtBQUNBLGVBQXNCLFNBQVMsTUFBTSxPQUFPO0FBQzFDLFFBQU0sTUFBTSxJQUFJLGdCQUFnQixJQUFJLEtBQUssQ0FBQyxLQUFLLElBQUksR0FBRyxFQUFFLE1BQU0sOEJBQThCLENBQUMsQ0FBQztBQUM5RixNQUFJO0FBQ0YsVUFBTSxNQUFNLElBQUksTUFBTTtBQUN0QixVQUFNLElBQUksUUFBUSxDQUFDLEtBQUssUUFBUTtBQUM5QixVQUFJLFNBQVM7QUFDYixVQUFJLFVBQVUsTUFBTSxJQUFJLElBQUksTUFBTSw0QkFBNEIsQ0FBQztBQUMvRCxVQUFJLE1BQU07QUFBQSxJQUNaLENBQUM7QUFDRCxVQUFNLFNBQVMsU0FBUyxjQUFjLFFBQVE7QUFDOUMsV0FBTyxRQUFRLEtBQUssTUFBTSxLQUFLLFFBQVEsS0FBSztBQUM1QyxXQUFPLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxLQUFLO0FBQzlDLFdBQU8sV0FBVyxJQUFJLEVBQUUsVUFBVSxLQUFLLEdBQUcsR0FBRyxPQUFPLE9BQU8sT0FBTyxNQUFNO0FBQ3hFLFdBQU8sTUFBTSxJQUFJLFFBQVEsQ0FBQyxRQUFRLE9BQU8sT0FBTyxLQUFLLFdBQVcsQ0FBQztBQUFBLEVBQ25FLFVBQUU7QUFDQSxRQUFJLGdCQUFnQixHQUFHO0FBQUEsRUFDekI7QUFDRjtBQUNBLGVBQXNCLFlBQVksS0FBSyxVQUFVLEtBQUssUUFBUTtBQUM1RCxRQUFNLFNBQXlCLG9CQUFJLEtBQUssR0FBRyxZQUFZLEVBQUUsTUFBTSxHQUFHLEVBQUUsRUFBRSxRQUFRLFNBQVMsR0FBRztBQUMxRixRQUFNLFdBQVcsR0FBRyxRQUFRLElBQUksS0FBSyxJQUFJLEdBQUc7QUFDNUMsTUFBSSxPQUFPO0FBQ1gsTUFBSTtBQUNGLFFBQUksSUFBSSxlQUFlLElBQUksWUFBWTtBQUErQixhQUFPLE1BQU0sSUFBSSxZQUFZLDhCQUE4QixRQUFRO0FBQUEsRUFDM0ksU0FBUyxHQUFHO0FBQ1YsV0FBTztBQUFBLEVBQ1Q7QUFDQSxRQUFNLElBQUksTUFBTSxhQUFhLE1BQU0sTUFBTTtBQUN6QyxNQUFxQix5QkFBTyxTQUFTLElBQUksRUFBRTtBQUM3QztBQUNPLFNBQVMsZ0JBQWdCLE1BQU0sS0FBSyxRQUFRLFVBQVU7QUFDM0QsTUFBSSxDQUFDLE9BQU8sT0FBd0IsMkJBQVM7QUFBYTtBQUMxRCxRQUFNLE1BQU0sRUFBRSxVQUFVLFlBQVksTUFBTSxRQUFRO0FBQ2xELE1BQUksaUJBQWlCLFNBQVMsQ0FBQyxRQUFRO0FBQ3JDLFVBQU0sTUFBTSxPQUFPO0FBQ25CLFFBQUksQ0FBQztBQUFLO0FBQ1YsVUFBTSxNQUFNLENBQUMsT0FBTyxZQUFZO0FBQzlCLFVBQUk7QUFDRixjQUFNLEdBQUcsWUFBWSxHQUFHLENBQUM7QUFBQSxNQUMzQixTQUFTLEdBQUc7QUFDVixZQUFxQix5QkFBTyxvQkFBb0IsRUFBRSxPQUFPO0FBQUEsTUFDM0Q7QUFBQSxJQUNGO0FBQ0EsVUFBTSxPQUFPLElBQXFCLHVCQUFLO0FBQ3ZDLFNBQUssUUFBUSxDQUFDLE1BQU0sRUFBRSxTQUFTLGFBQWEsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLElBQUksT0FBTyxTQUFTO0FBQ3pGLFlBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTSxDQUFDO0FBQ25DLFlBQU0sWUFBWSxLQUFLLFVBQVUsT0FBTyxNQUFNLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDbEUsQ0FBQyxDQUFDLENBQUM7QUFDSCxTQUFLLFFBQVEsQ0FBQyxNQUFNLEVBQUUsU0FBUyxhQUFhLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxJQUFJLE9BQU8sU0FBUztBQUM3RixZQUFNLFlBQVksS0FBSyxVQUFVLE9BQU8sSUFBSSxZQUFZLEVBQUUsT0FBTyxLQUFLLElBQUksRUFBRSxNQUFNO0FBQUEsSUFDcEYsQ0FBQyxDQUFDLENBQUM7QUFDSCxTQUFLLFFBQVEsQ0FBQyxNQUFNLEVBQUUsU0FBUyx1QkFBdUIsRUFBRSxRQUFRLE1BQU0sRUFBRSxRQUFRLElBQUksT0FBTyxTQUFTO0FBQ2xHLFlBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTSxDQUFDO0FBQ25DLFVBQUksT0FBTyxrQkFBa0IsZUFBZSxDQUFDLFVBQVUsYUFBYSxDQUFDLFVBQVUsVUFBVSxPQUFPO0FBQzlGLFlBQXFCLHlCQUFPLGtFQUFrRTtBQUM5RjtBQUFBLE1BQ0Y7QUFDQSxZQUFNLFVBQVUsVUFBVSxNQUFNLENBQUMsSUFBSSxjQUFjLEVBQUUsYUFBYSxLQUFLLENBQUMsQ0FBQyxDQUFDO0FBQzFFLFVBQXFCLHlCQUFPLGNBQWM7QUFBQSxJQUM1QyxDQUFDLENBQUMsQ0FBQztBQUNILFNBQUssaUJBQWlCLEdBQUc7QUFBQSxFQUMzQixDQUFDO0FBQ0g7OztBQ3BHTyxTQUFTLGNBQWMsR0FBRyxRQUFRLEtBQUs7QUFDNUMsUUFBTSxRQUFRLG9CQUFJLElBQUk7QUFDdEIsTUFBSSxPQUFPLE1BQU0sVUFBVSxvQkFBSSxJQUFJO0FBQ25DLFFBQU0sY0FBYyxNQUFNO0FBQ3hCLFFBQUksSUFBSSxTQUFTO0FBQ2YsYUFBTyxZQUFZLEdBQUcsS0FBSztBQUMzQixnQkFBVSxrQkFBa0IsR0FBRyxJQUFJO0FBQUEsSUFDckM7QUFBQSxFQUNGO0FBQ0EsY0FBWTtBQUNaLFFBQU0sUUFBUSxDQUFDLE1BQU0sT0FBTyxLQUFLLElBQUksQ0FBQyxJQUFJLFFBQVEsQ0FBQztBQUNuRCxRQUFNLE1BQU0sQ0FBQztBQUNiLElBQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxFQUFFLElBQUksUUFBUSxDQUFDLE1BQU07QUFDMUMsUUFBSSxDQUFDLEtBQUssSUFBSSxDQUFDLEtBQUssS0FBSztBQUFBLEVBQzNCLENBQUMsQ0FBQztBQUVGLFFBQU0sTUFBTTtBQUFBLElBQ1Y7QUFBQSxJQUNBLElBQUk7QUFBQSxJQUNKLENBQUMsS0FBSyxNQUFNO0FBQ1YsWUFBTTtBQUNOLFlBQU0sS0FBSyxDQUFDO0FBQ1osVUFBSSxJQUFJO0FBQVUsWUFBSSxTQUFTLEtBQUssQ0FBQztBQUFBLElBQ3ZDO0FBQUEsSUFDQSxNQUFNLE1BQU07QUFBQSxFQUNkO0FBRUEsUUFBTSxNQUFNLEVBQUUsT0FBTyxjQUFjLE1BQU07QUFDekMsUUFBTSxPQUFPLEVBQUUsT0FBTyxZQUFZLEdBQUc7QUFDckMsSUFBRSxRQUFRLElBQUksTUFBTSxJQUFJLFNBQVMsU0FBUztBQUMxQyxNQUFJLFFBQVE7QUFFWixNQUFJLElBQUksU0FBUztBQUNmLE1BQUUsUUFBUSxpQkFBaUIsTUFBTSxvQ0FBb0M7QUFDckUsTUFBRSxVQUFVLFlBQVksTUFBTSxPQUFPLEVBQUUsaUJBQWlCLFNBQVMsTUFBTTtBQUNyRSxZQUFNLE1BQU07QUFDWixrQkFBWTtBQUNaLFdBQUs7QUFDTCxZQUFNO0FBQUEsSUFDUixDQUFDO0FBQUEsRUFDSDtBQUVBLGtCQUFnQixNQUFNLElBQUksS0FBSyxNQUFNLE9BQU8sSUFBSSxjQUFjLFNBQVM7QUFDdkUsUUFBTSxTQUFTLEVBQUUsT0FBTyxhQUFhLEdBQUc7QUFDeEMsTUFBSSxPQUFPLElBQUksU0FBUyxNQUFNO0FBQzlCLE1BQUksUUFBUSxDQUFDLEdBQUcsT0FBTyxDQUFDLEdBQUcsVUFBVSxDQUFDLEdBQUcsV0FBVyxDQUFDLEdBQUcsUUFBUSxDQUFDLEdBQUcsVUFBVSxDQUFDLEdBQUcsY0FBYyxNQUFNLE1BQU07QUFDNUcsTUFBSSxXQUFXO0FBRWYsV0FBUyxPQUFPO0FBQ2QsV0FBTyxjQUFjO0FBQ3JCLFlBQVEsQ0FBQztBQUNULFdBQU8sQ0FBQztBQUNSLGNBQVUsQ0FBQztBQUNYLGVBQVcsQ0FBQztBQUNaLFlBQVEsQ0FBQztBQUNULGNBQVUsQ0FBQztBQUVYLFFBQUksSUFBSSxPQUFPLEdBQUcsRUFBRSxNQUFNLE1BQU0sSUFBSSxLQUFLLENBQUM7QUFDMUMsVUFBTSxPQUFPLFdBQVcsR0FBRyxHQUFHLElBQUk7QUFDbEMsVUFBTSxTQUFTLEtBQUssUUFBUSxJQUFJLElBQUksS0FBSyxRQUFRO0FBQ2pELFFBQUksT0FBTyxHQUFHLEVBQUUsTUFBTSxNQUFNLElBQUksTUFBTSxPQUFPLENBQUM7QUFDOUMsVUFBTSxPQUFPLGFBQWEsR0FBRyxHQUFHLElBQUk7QUFDcEMsVUFBTSxZQUFZLENBQUM7QUFDbkIsV0FBTyxLQUFLLEtBQUssTUFBTSxFQUFFLFFBQVEsQ0FBQyxNQUFNO0FBQ3RDLGdCQUFVLENBQUMsSUFBSSxZQUFZLEtBQUssT0FBTyxDQUFDLENBQUM7QUFBQSxJQUMzQyxDQUFDO0FBQ0QsUUFBSSxPQUFPLEdBQUcsRUFBRSxNQUFNLE1BQU0sSUFBSSxNQUFNLFFBQVEsVUFBVSxDQUFDO0FBRXpELFVBQU0sTUFBTSxFQUFFLE9BQU8sRUFBRSxPQUFPLFVBQVUsU0FBUyxPQUFPLEVBQUUsS0FBSyxJQUFJLEVBQUUsTUFBTSxJQUFJLE9BQU8sRUFBRSxPQUFPLFFBQVEsRUFBRSxPQUFPLEdBQUcsTUFBTTtBQUN6SCxZQUFRO0FBQ1IsUUFBSSxJQUFJLFNBQVMsTUFBTTtBQUFLLFVBQUksTUFBTSxXQUFXO0FBQ2pELFVBQU0sWUFBWSxFQUFFLEtBQUssQ0FBQyxHQUFHLEdBQUc7QUFDaEMsVUFBTSxZQUFZLEVBQUUsS0FBSyxDQUFDLEdBQUcsR0FBRztBQUNoQyxrQkFBYyxFQUFFLEtBQUssQ0FBQyxHQUFHLEdBQUc7QUFFNUIsVUFBTSxXQUFXLENBQUMsTUFBTSxFQUFFLE9BQU8sQ0FBQyxJQUFJLEVBQUUsR0FBRyxFQUFFLE9BQU8sQ0FBQyxFQUFFLEtBQUssUUFBUSxHQUFHLEVBQUUsT0FBTyxDQUFDLEVBQUUsR0FBRyxJQUFJLEVBQUUsR0FBRyxNQUFNLEdBQUcsRUFBRSxHQUFHLENBQUMsRUFBRTtBQUNoSCxVQUFNLFVBQVUsQ0FBQyxLQUFLLE1BQU0sTUFBTSxLQUFLLEVBQUUsS0FBSyxJQUFJLEVBQUUsUUFBUSxFQUFFLE9BQU8sV0FBVyxFQUFFLEdBQUcsU0FBUyxFQUFFLENBQUM7QUFFakcsTUFBRSxNQUFNLFFBQVEsQ0FBQyxNQUFNO0FBQ3JCLFlBQU0sSUFBSSxNQUFNLENBQUMsR0FBRyxJQUFJLEVBQUUsSUFBSTtBQUM5QixRQUFFLElBQUksUUFBUSxDQUFDLEtBQUssTUFBTTtBQUN4QixjQUFNLElBQUksU0FBUyxHQUFHO0FBQ3RCLGNBQU0sS0FBSyxFQUFFLEtBQUssRUFBRSxJQUFJLElBQUksRUFBRSxLQUFLLElBQUksTUFBTSxJQUFJO0FBQ2pELGNBQU0sS0FBSyxFQUFFLEtBQUssV0FBVyxXQUFXLEtBQUssUUFBUSxJQUFJLEVBQUUsTUFBTSxNQUFNLENBQUMsS0FBSztBQUM3RSxjQUFNLE9BQU8sRUFBRSxJQUFJLENBQUMsSUFBSSxFQUFFLEtBQUssSUFBSSxXQUFXLEVBQUU7QUFDaEQsY0FBTSxRQUFRLEtBQUssT0FBTyxJQUFJLEVBQUUsTUFBTSxNQUFNLENBQUM7QUFDN0MsWUFBSSxPQUFPO0FBQ1QsZ0JBQU0sS0FBSyxLQUFLLElBQUksRUFBRSxHQUFHLEVBQUUsSUFBSSxLQUFLLE1BQU0sT0FBTztBQUNqRCxnQkFBTSxLQUFLLEVBQUUsSUFBSSxLQUFLLEtBQUssTUFBTSxPQUFPO0FBQ3hDLGtCQUFRLEtBQUssSUFBSSxFQUFFLENBQUMsSUFBSSxFQUFFLENBQUMsS0FBSyxFQUFFLEtBQUssRUFBRSxLQUFLLEVBQUUsS0FBSyxFQUFFLEtBQUssSUFBSSxFQUFFO0FBQUEsUUFDcEUsT0FBTztBQUNMLGtCQUFRLEtBQUssSUFBSSxFQUFFLENBQUMsSUFBSSxFQUFFLENBQUMsS0FBSyxFQUFFLEtBQUssRUFBRSxLQUFLLElBQUksRUFBRTtBQUFBLFFBQ3REO0FBQ0EsWUFBSSxFQUFFLElBQUksQ0FBQyxHQUFHO0FBQ1osWUFBRSxVQUFVLEVBQUUsT0FBTyxlQUFlLFFBQVEsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLLElBQUksRUFBRSxLQUFLLFVBQVUsSUFBSSxJQUFJLEdBQUcsU0FBUyxHQUFHLFNBQVM7QUFBQSxRQUM5SDtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0gsQ0FBQztBQUVELFdBQU8sS0FBSyxHQUFHLEVBQUUsUUFBUSxDQUFDLE1BQU07QUFDOUIsVUFBSSxJQUFJLENBQUMsSUFBSSxHQUFHO0FBQ2QsY0FBTSxJQUFJLFNBQVMsQ0FBQztBQUNwQixhQUFLLEtBQUssRUFBRSxLQUFLLEdBQUcsSUFBSSxFQUFFLFVBQVUsRUFBRSxPQUFPLFVBQVUsSUFBSSxFQUFFLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRyxHQUFHLElBQUksR0FBRyxTQUFTLEVBQUUsQ0FBQztBQUFBLE1BQ3RHO0FBQUEsSUFDRixDQUFDO0FBRUQsTUFBRSxPQUFPLFFBQVEsQ0FBQyxNQUFNO0FBQ3RCLFlBQU0sSUFBSSxFQUFFLEdBQUcsQ0FBQztBQUNoQixRQUFFLFFBQVEsRUFBRSxPQUFPLFlBQVksR0FBRyxPQUFPLElBQUksR0FBRyxJQUFJLEdBQUcsZUFBZSxNQUFNLEdBQUcsV0FBVyxDQUFDO0FBQzNGLFlBQU0sT0FBTyxFQUFFLFFBQVEsRUFBRSxPQUFPLGFBQWEsR0FBRyxPQUFPLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxJQUFJLFFBQVEsSUFBSSxJQUFJLEVBQUUsR0FBRyxTQUFTO0FBQy9HLFlBQU0sT0FBTyxFQUFFLFFBQVEsRUFBRSxPQUFPLGNBQWMsR0FBRyxPQUFPLElBQUksR0FBRyxJQUFJLEdBQUcsZUFBZSxTQUFTLEdBQUcsV0FBVyxHQUFHO0FBQy9HLGdCQUFVLE1BQU0sTUFBTSxJQUFJLFNBQVMsQ0FBQyxDQUFDO0FBQ3JDLGNBQVEsQ0FBQyxJQUFJLEVBQUUsTUFBTSxLQUFLO0FBQUEsSUFDNUIsQ0FBQztBQUVELE1BQUUsTUFBTSxRQUFRLENBQUMsTUFBTTtBQUNyQixZQUFNLElBQUksTUFBTSxDQUFDO0FBQ2pCLFlBQU0sTUFBTSxFQUFFLEtBQUssRUFBRSxXQUFXLGFBQWEsRUFBRSxFQUFFLElBQUksRUFBRSxLQUFLLEVBQUUsSUFBSSxDQUFDLElBQUksR0FBRyxTQUFTO0FBQ25GLFlBQU0sWUFBWSxJQUFJLFdBQVcsQ0FBQyxFQUFFO0FBQ3BDLFlBQU0sT0FBTyxFQUFFLFFBQVEsRUFBRSxPQUFPLGFBQWEsWUFBWSxVQUFVLEtBQUssR0FBRyxTQUFTLEVBQUUsT0FBTyxFQUFFLENBQUMsRUFBRSxHQUFHLEdBQUc7QUFDeEcsVUFBSTtBQUFXLGtCQUFVLE1BQU0sTUFBTTtBQUNuQyxjQUFJLE1BQU0sSUFBSSxDQUFDO0FBQUcsa0JBQU0sT0FBTyxDQUFDO0FBQUE7QUFDM0Isa0JBQU0sSUFBSSxDQUFDO0FBQ2hCLHNCQUFZO0FBQ1osZUFBSztBQUNMLGdCQUFNO0FBQUEsUUFDUixDQUFDO0FBQ0QsVUFBSSxFQUFFLFVBQVU7QUFBTyxVQUFFLFFBQVEsRUFBRSxPQUFPLGlCQUFpQixHQUFHLFlBQVksRUFBRSxJQUFJLENBQUMsT0FBTyxFQUFFLENBQUMsR0FBRyxHQUFHLEdBQUc7QUFDcEcsVUFBSSxFQUFFLEtBQUs7QUFDVCxVQUFFLFVBQVUsRUFBRSxPQUFPLGVBQWUsUUFBUSxJQUFJLEVBQUUsR0FBRyxJQUFJLFdBQVcsS0FBSyxJQUFJLEtBQUssVUFBVSxJQUFJLEVBQUUsSUFBSSxHQUFHLEdBQUcsU0FBUyxHQUFHLEdBQUc7QUFDM0gsZ0JBQVEsRUFBRSxLQUFLLElBQUksRUFBRSxLQUFLLEtBQUssSUFBSSxRQUFRLElBQUksRUFBRSxFQUFFLEtBQUssRUFBRSxLQUFLLE1BQU0sRUFBRTtBQUFBLE1BQ3pFLE9BQU87QUFDTCxnQkFBUSxFQUFFLEtBQUssSUFBSSxFQUFFLEtBQUssRUFBRSxJQUFJLEVBQUUsRUFBRSxLQUFLLEVBQUUsS0FBSyxNQUFNLEVBQUU7QUFBQSxNQUMxRDtBQUNBLFFBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLElBQUksR0FBRyxFQUFFLElBQUksSUFBSSxlQUFlLFNBQVMsR0FBRyxLQUFLLEVBQUUsSUFBSTtBQUN6RixVQUFJLEVBQUUsS0FBSyxJQUFJLEVBQUUsR0FBRztBQUFHLFVBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLFNBQVMsR0FBRyxHQUFHLEVBQUUsSUFBSSxJQUFJLEVBQUUsR0FBRyxLQUFLLEVBQUUsR0FBRztBQUNqRyxVQUFJLElBQUk7QUFBTSxjQUFNLEtBQUssRUFBRSxHQUFHLE1BQU0sSUFBSSxFQUFFLFVBQVUsRUFBRSxPQUFPLGNBQWMsSUFBSSxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksR0FBRyxHQUFHLEVBQUUsQ0FBQztBQUFBLElBQzdHLENBQUM7QUFFRCxNQUFFLFFBQVEsUUFBUSxDQUFDLE1BQU07QUFDdkIsWUFBTSxJQUFJLEVBQUUsT0FBTyxDQUFDLEdBQUcsSUFBSSxFQUFFLEtBQUs7QUFDbEMsY0FBUSxHQUFHLElBQUksQ0FBQyxJQUFJLEVBQUUsRUFBRSxLQUFLLElBQUksRUFBRSxFQUFFO0FBQ3JDLFlBQU0sT0FBTyxFQUFFLFFBQVEsRUFBRSxPQUFPLFVBQVUsR0FBRyxJQUFJLElBQUksR0FBRyxFQUFFLEtBQUssSUFBSSxPQUFPLElBQUksUUFBUSxJQUFJLElBQUksRUFBRSxHQUFHLFNBQVM7QUFDNUcsWUFBTSxPQUFPLEVBQUUsUUFBUSxFQUFFLE9BQU8sY0FBYyxHQUFHLElBQUksSUFBSSxHQUFHLEVBQUUsS0FBSyxHQUFHLGVBQWUsU0FBUyxHQUFHLFdBQVcsR0FBRztBQUMvRyxRQUFFLFFBQVEsRUFBRSxPQUFPLFlBQVksR0FBRyxJQUFJLElBQUksR0FBRyxFQUFFLEtBQUssRUFBRSxHQUFHLFdBQVcsQ0FBQztBQUNyRSxlQUFTLENBQUMsSUFBSSxFQUFFLE1BQU0sS0FBSztBQUFBLElBQzdCLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxRQUFRO0FBQ2YsUUFBSTtBQUFVO0FBQ2QsVUFBTSxJQUFJLElBQUk7QUFDZCxVQUFNLFFBQVEsQ0FBQyxNQUFNLEVBQUUsR0FBRyxVQUFVLE9BQU8sTUFBTSxDQUFDLENBQUMsRUFBRSxFQUFFLEdBQUcsQ0FBQyxDQUFDO0FBQzVELFNBQUssUUFBUSxDQUFDLE1BQU0sRUFBRSxHQUFHLFVBQVUsT0FBTyxNQUFNLENBQUMsQ0FBQyxFQUFFLEVBQUUsR0FBRyxDQUFDLENBQUM7QUFDM0QsVUFBTSxTQUFTLENBQUMsR0FBRyxRQUFRO0FBQ3pCLFFBQUUsS0FBSyxVQUFVLE9BQU8sTUFBTSxDQUFDLENBQUMsR0FBRztBQUNuQyxRQUFFLEtBQUssVUFBVSxPQUFPLE1BQU0sQ0FBQyxDQUFDLEdBQUc7QUFDbkMsUUFBRSxLQUFLLGNBQWMsT0FBTyxHQUFHO0FBQUEsSUFDakM7QUFDQSxNQUFFLE9BQU8sUUFBUSxDQUFDLE1BQU07QUFBRSxVQUFJLFFBQVEsQ0FBQztBQUFHLGVBQU8sUUFBUSxDQUFDLEdBQUcsRUFBRSxDQUFDLENBQUM7QUFBQSxJQUFHLENBQUM7QUFDckUsTUFBRSxRQUFRLFFBQVEsQ0FBQyxNQUFNO0FBQUUsVUFBSSxTQUFTLENBQUM7QUFBRyxlQUFPLFNBQVMsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxDQUFDO0FBQUEsSUFBRyxDQUFDO0FBQ3hFLFVBQU0sUUFBUSxDQUFDLE1BQU07QUFDbkIsWUFBTSxJQUFJLElBQUksUUFBUSxFQUFFLENBQUM7QUFDekIsWUFBTSxNQUFNLE1BQU0sT0FBTyxJQUFJLEVBQUUsRUFBRSxFQUFFLEdBQUc7QUFDdEMsUUFBRSxHQUFHLGFBQWEsU0FBUyxXQUFXLE1BQU0sT0FBTyxJQUFJLEdBQUcsTUFBTSxPQUFPLFVBQVUsRUFBRSxFQUFFO0FBQ3JGLFlBQU0sWUFBWSxJQUFJLFdBQVcsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxFQUFFO0FBQzdDLFFBQUUsS0FBSyxhQUFhLFNBQVMsYUFBYSxZQUFZLFVBQVUsT0FBTyxNQUFNLE9BQU8sSUFBSSxRQUFRLFFBQVEsR0FBRztBQUFBLElBQzdHLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxNQUFNLEtBQUssR0FBRztBQUNyQixRQUFJLENBQUMsSUFBSSxRQUFRLENBQUMsZUFBZSxPQUFPLDBCQUEwQixjQUFjO0FBQVU7QUFDMUYsUUFBSSxRQUFRLEtBQUssQ0FBQyxPQUFPLEdBQUcsUUFBUSxHQUFHO0FBQUc7QUFDMUMsVUFBTSxRQUFRLENBQUMsTUFBTTtBQUNuQixVQUFJLEVBQUUsUUFBUSxPQUFPLFFBQVEsU0FBUztBQUFLO0FBQzNDLFVBQUk7QUFDSixVQUFJO0FBQUUsY0FBTSxFQUFFLEdBQUcsZUFBZTtBQUFBLE1BQUcsU0FBUyxHQUFHO0FBQUU7QUFBQSxNQUFRO0FBQ3pELFVBQUksRUFBRSxNQUFNO0FBQUk7QUFDaEIsWUFBTSxJQUFJLEVBQUUsS0FBSyxFQUFFLE9BQU8sZ0JBQWdCLEVBQUUsR0FBRyxXQUFXO0FBQzFELFFBQUUsVUFBVSxFQUFFLEdBQUcsSUFBSSxHQUFHLENBQUM7QUFDekIsUUFBRSxRQUFRLEVBQUUsR0FBRyxLQUFLLGVBQWUsU0FBUyxHQUFHLEdBQUcsT0FBTyxDQUFDLENBQUM7QUFDM0QsY0FBUSxLQUFLLEVBQUUsS0FBSyxJQUFJLEdBQUcsTUFBTSxFQUFFLElBQUksS0FBSyxJQUFJLFlBQVksSUFBSSxFQUFFLENBQUM7QUFBQSxJQUNyRSxDQUFDO0FBQ0QsUUFBSSxDQUFDLE9BQU8sUUFBUTtBQUFRLFlBQU0sc0JBQXNCLElBQUk7QUFBQSxFQUM5RDtBQUVBLFdBQVMsS0FBSyxLQUFLO0FBQ2pCLFVBQU07QUFDTixRQUFJO0FBQVU7QUFDZCxhQUFTLElBQUksUUFBUSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDNUMsWUFBTSxLQUFLLFFBQVEsQ0FBQztBQUNwQixZQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLElBQUksTUFBTSxHQUFHLE1BQU0sT0FBTyxDQUFDO0FBQzFELFlBQU0sS0FBSyxHQUFHLEtBQUssaUJBQWlCLElBQUksR0FBRyxHQUFHO0FBQzlDLFNBQUcsR0FBRyxhQUFhLGFBQWEsYUFBYSxHQUFHLENBQUMsSUFBSSxHQUFHLENBQUMsR0FBRztBQUM1RCxVQUFJLEtBQUssR0FBRztBQUNWLFdBQUcsR0FBRyxPQUFPO0FBQ2IsZ0JBQVEsT0FBTyxHQUFHLENBQUM7QUFBQSxNQUNyQjtBQUFBLElBQ0Y7QUFDQSxRQUFJLFFBQVE7QUFBUSxZQUFNLHNCQUFzQixJQUFJO0FBQUEsRUFDdEQ7QUFFQSxPQUFLO0FBQ0wsUUFBTTtBQUVOLE1BQUksSUFBSSxTQUFTLEtBQUs7QUFDcEIsVUFBTSxTQUFTLE9BQU8sY0FBYyxJQUFJLFNBQVMsTUFBTTtBQUN2RCxRQUFJLFNBQVMsR0FBRztBQUNkLGFBQU8sU0FBUyxHQUFHLElBQUksTUFBTSxNQUFNO0FBQ25DLFdBQUs7QUFDTCxZQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFFQSxNQUFJLEtBQUs7QUFDVCxNQUFJLElBQUksU0FBUyxPQUFPLE9BQU8sbUJBQW1CLGFBQWE7QUFDN0QsUUFBSSxRQUFRLEdBQUcsVUFBVTtBQUN6QixTQUFLLElBQUksZUFBZSxDQUFDLFlBQVk7QUFDbkMsVUFBSTtBQUFVO0FBQ2QsWUFBTSxJQUFJLFFBQVEsQ0FBQyxFQUFFLFlBQVk7QUFDakMsVUFBSSxDQUFDLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUs7QUFBUztBQUM5QyxjQUFRO0FBQ1IsZ0JBQVU7QUFDVixZQUFNLE1BQU07QUFDVixrQkFBVTtBQUNWLFlBQUk7QUFBVTtBQUNkLGVBQU8sU0FBUyxHQUFHLElBQUksTUFBTSxJQUFJLElBQUksU0FBUyxNQUFNLEdBQUc7QUFDdkQsYUFBSztBQUNMLGNBQU07QUFBQSxNQUNSLENBQUM7QUFBQSxJQUNILENBQUM7QUFDRCxPQUFHLFFBQVEsTUFBTTtBQUFBLEVBQ25CO0FBRUEsU0FBTztBQUFBLElBQ0w7QUFBQSxJQUNBO0FBQUEsSUFDQSxRQUFRLE1BQU07QUFBQSxJQUNkLFVBQVU7QUFDUixpQkFBVztBQUNYLFVBQUksUUFBUTtBQUNaLFVBQUk7QUFBSyw2QkFBcUIsR0FBRztBQUNqQyxVQUFJO0FBQUksV0FBRyxXQUFXO0FBQUEsSUFDeEI7QUFBQSxFQUNGO0FBQ0Y7OztBQ3pQTyxTQUFTLGFBQWEsUUFBUSxTQUFTLE9BQU8sS0FBSztBQUN4RCxRQUFNLE1BQU0sRUFBRSxPQUFPLGFBQWEsTUFBTTtBQUN4QyxRQUFNLE9BQU8sRUFBRSxPQUFPLFlBQVksR0FBRztBQUNyQyxJQUFFLFFBQVEsSUFBSSxNQUFNLGNBQWM7QUFDbEMsUUFBTSxXQUFXLEVBQUUsVUFBVSxZQUFZLE1BQU0sT0FBTztBQUN0RCxRQUFNLE9BQU8sRUFBRSxPQUFPLGFBQWEsR0FBRztBQUN0QyxNQUFJLEtBQUssWUFBWSxJQUFJLEdBQUcsT0FBTyxHQUFHLE9BQU8sQ0FBQyxHQUFHLFNBQVMsT0FBTyxRQUFRLE1BQU0sV0FBVztBQUMxRixNQUFJLFdBQVcsT0FBTyxDQUFDO0FBQ3ZCLGtCQUFnQixNQUFNLEtBQUssTUFBTSxPQUFPLGNBQWM7QUFDdEQsUUFBTSxXQUFXLE1BQU07QUFDckIsUUFBSSxDQUFDLFFBQVE7QUFDWCxlQUFTO0FBQ1QsWUFBTSxNQUFNO0FBQ1YsaUJBQVM7QUFDVCxZQUFJLENBQUM7QUFBVSxlQUFLO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0EsV0FBUyxNQUFNLE1BQU07QUFDbkIsUUFBSTtBQUFVO0FBQ2QsU0FBSyxZQUFZLElBQUk7QUFDckIsV0FBTztBQUNQLFdBQU8sQ0FBQztBQUNSLFlBQVEsUUFBUSxDQUFDLE1BQU07QUFDckIsV0FBSyxDQUFDLElBQUksQ0FBQyxDQUFDLEdBQUcsS0FBSyxDQUFDLENBQUMsQ0FBQztBQUFBLElBQ3pCLENBQUM7QUFDRCxhQUFTO0FBQUEsRUFDWDtBQUNBLFdBQVMsT0FBTyxLQUFLLEdBQUc7QUFDdEIsUUFBSSxZQUFZLENBQUMsS0FBSyxHQUFHO0FBQUc7QUFDNUIsVUFBTSxLQUFLLEtBQUssR0FBRztBQUNuQixRQUFJLEdBQUcsVUFBVSxHQUFHLEdBQUcsU0FBUyxDQUFDLEVBQUUsQ0FBQyxNQUFNO0FBQUc7QUFDN0MsVUFBTSxLQUFLLFlBQVksSUFBSSxJQUFJLE1BQU07QUFDckMsT0FBRyxLQUFLLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDZCxXQUFPLEtBQUssSUFBSSxNQUFNLENBQUM7QUFDdkIsYUFBUztBQUFBLEVBQ1g7QUFDQSxXQUFTLE9BQU87QUFDZCxRQUFJO0FBQVU7QUFDZCxTQUFLLGNBQWM7QUFDbkIsVUFBTSxJQUFJLEtBQUssTUFBTSxJQUFJLEtBQUssSUFBSSxNQUFNO0FBQ3hDLFVBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxPQUFPLE1BQU0sR0FBRztBQUN0QyxVQUFNLElBQUksUUFBUSxTQUFTLEtBQUs7QUFDaEMsVUFBTSxJQUFJLENBQUMsTUFBTSxNQUFNLElBQUksS0FBSyxJQUFJLE1BQU07QUFDMUMsVUFBTSxNQUFNLEVBQUUsT0FBTyxFQUFFLE9BQU8sVUFBVSxTQUFTLE9BQU8sQ0FBQyxJQUFJLENBQUMsSUFBSSxPQUFPLEdBQUcsUUFBUSxFQUFFLEdBQUcsSUFBSTtBQUM3RixZQUFRO0FBQ1IsVUFBTSxPQUFPLENBQUMsS0FBSyxLQUFLLEtBQUssR0FBRyxHQUFHLEdBQUcsSUFBSSxFQUFFLEVBQUUsS0FBSyxDQUFDLE9BQU8sSUFBSSxNQUFNLEVBQUUsS0FBSztBQUM1RSxhQUFTLElBQUksR0FBRyxLQUFLLElBQUksTUFBTSxLQUFLLE1BQU07QUFDeEMsUUFBRSxRQUFRLEVBQUUsT0FBTyxXQUFXLElBQUksRUFBRSxDQUFDLEdBQUcsSUFBSSxFQUFFLENBQUMsR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHO0FBQzFFLFFBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLEVBQUUsQ0FBQyxHQUFHLEdBQUcsSUFBSSxHQUFHLGVBQWUsU0FBUyxHQUFHLEtBQUssS0FBSyxNQUFNLElBQUksR0FBRyxJQUFJLE1BQU0sR0FBRztBQUFBLElBQ25IO0FBQ0EsWUFBUSxRQUFRLENBQUMsR0FBRyxNQUFNO0FBQ3hCLFlBQU0sTUFBTSxJQUFJLElBQUksS0FBSyxHQUFHLE1BQU0sSUFBSSxJQUFJLEtBQUssS0FBSztBQUNwRCxZQUFNLElBQUksQ0FBQyxNQUFNLElBQUksTUFBTTtBQUMzQixRQUFFLFFBQVEsRUFBRSxPQUFPLFlBQVksR0FBRyxNQUFNLEdBQUcsR0FBRyxLQUFLLGVBQWUsTUFBTSxHQUFHLEtBQUssQ0FBQztBQUNqRixZQUFNLE1BQU0sQ0FBQztBQUNiLGlCQUFXLENBQUMsR0FBRyxDQUFDLEtBQUssS0FBSyxDQUFDLEtBQUssQ0FBQyxHQUFHO0FBQ2xDLGNBQU0sT0FBTyxJQUFJLElBQUksU0FBUyxDQUFDO0FBQy9CLFlBQUksUUFBUSxLQUFLLENBQUMsTUFBTSxLQUFLLEtBQUssQ0FBQyxNQUFNO0FBQUc7QUFDNUMsWUFBSSxRQUFRLEtBQUssQ0FBQyxNQUFNO0FBQUcsZUFBSyxDQUFDLElBQUk7QUFBQTtBQUNoQyxjQUFJLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUFBLE1BQ3RCO0FBQ0EsVUFBSSxDQUFDLElBQUk7QUFBUTtBQUNqQixVQUFJLElBQUksSUFBSSxFQUFFLElBQUksQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztBQUN4QyxlQUFTLElBQUksR0FBRyxJQUFJLElBQUksUUFBUTtBQUFLLGFBQUssS0FBSyxFQUFFLElBQUksQ0FBQyxFQUFFLENBQUMsQ0FBQyxDQUFDLEtBQUssRUFBRSxJQUFJLENBQUMsRUFBRSxDQUFDLENBQUMsQ0FBQztBQUM1RSxXQUFLLEtBQUssRUFBRSxDQUFDLENBQUM7QUFDZCxRQUFFLFFBQVEsRUFBRSxPQUFPLGNBQWMsTUFBTSxDQUFDLEtBQUssS0FBSyxFQUFFLEdBQUcsR0FBRztBQUFBLElBQzVELENBQUM7QUFBQSxFQUNIO0FBQ0EsV0FBUyxpQkFBaUIsU0FBUyxNQUFNLE1BQU0sU0FBUyxDQUFDLENBQUM7QUFDMUQsU0FBTztBQUFBLElBQ0w7QUFBQSxJQUNBO0FBQUEsSUFDQSxZQUFZLElBQUk7QUFDZCxpQkFBVztBQUFBLElBQ2I7QUFBQSxJQUNBLFVBQVU7QUFDUixpQkFBVztBQUFBLElBQ2I7QUFBQSxFQUNGO0FBQ0Y7OztBQ2xGTyxTQUFTLFlBQVksR0FBRyxLQUFLO0FBQ2xDLFFBQU0sSUFBSSxFQUFFLE9BQU87QUFDbkIsTUFBSSxNQUFNLElBQUksSUFBSSxDQUFDLEdBQUcsT0FBTyxFQUFFLEdBQUcsR0FBRyxNQUFNLEdBQUcsS0FBSyxFQUFFLFFBQVEsSUFBSSxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsRUFBRSxLQUFLLEVBQUUsRUFBRSxFQUFFO0FBQ3pGLE1BQUksVUFBVTtBQUNkLFNBQU8sU0FBUztBQUNkLGNBQVU7QUFDVixVQUFNLFNBQXlCLG9CQUFJLElBQUk7QUFDdkMsUUFBSSxRQUFRLENBQUMsTUFBTTtBQUNqQixZQUFNLElBQUksRUFBRSxPQUFPLE1BQU0sRUFBRTtBQUMzQixVQUFJLENBQUMsT0FBTyxJQUFJLENBQUM7QUFBRyxlQUFPLElBQUksR0FBbUIsb0JBQUksSUFBSSxDQUFDO0FBQzNELGFBQU8sSUFBSSxDQUFDLEVBQUUsSUFBSSxFQUFFLEdBQUcsQ0FBQztBQUFBLElBQzFCLENBQUM7QUFDRCxVQUFNLE9BQU8sQ0FBQyxHQUFHLE9BQXVCLG9CQUFJLElBQUk7QUFDaEQsZUFBVyxPQUFPLE9BQU8sT0FBTyxHQUFHO0FBQ2pDLGlCQUFXLEtBQUssSUFBSSxPQUFPLEdBQUc7QUFDNUIsWUFBSSxLQUFLLElBQUksQ0FBQztBQUFHO0FBQ2pCLFlBQUksU0FBUztBQUNiLGlCQUFTLElBQUksR0FBRyxJQUFJLEtBQUssQ0FBQyxRQUFRLEtBQUs7QUFDckMsZ0JBQU0sTUFBTSxLQUFLO0FBQ2pCLGNBQUksRUFBRSxPQUFPO0FBQUs7QUFDbEIsZ0JBQU0sSUFBSSxJQUFJLElBQUksRUFBRSxJQUFJLEdBQUc7QUFDM0IsY0FBSSxLQUFLLENBQUMsS0FBSyxJQUFJLENBQUMsR0FBRztBQUNyQixpQkFBSyxJQUFJLENBQUM7QUFDVixpQkFBSyxJQUFJLENBQUM7QUFDVixpQkFBSyxLQUFLLEVBQUUsR0FBRyxFQUFFLElBQUksQ0FBQyxLQUFLLE1BQU0sRUFBRSxPQUFPLEtBQUssS0FBSyxFQUFFLElBQUksQ0FBQztBQUMzRCxxQkFBUyxVQUFVO0FBQUEsVUFDckI7QUFBQSxRQUNGO0FBQ0EsWUFBSSxDQUFDLFFBQVE7QUFDWCxlQUFLLElBQUksQ0FBQztBQUNWLGVBQUssS0FBSyxDQUFDO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQ0EsVUFBTTtBQUFBLEVBQ1I7QUFDQSxTQUFPLElBQUksS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLElBQUksRUFBRSxLQUFLLEVBQUUsT0FBTyxFQUFFLElBQUk7QUFDeEQ7OztBQ25DTyxTQUFTLFlBQVksUUFBUSxHQUFHLEtBQUssU0FBUztBQUNuRCxRQUFNLElBQUksRUFBRSxPQUFPO0FBQ25CLFFBQU0sUUFBUSxFQUFFLFNBQVMsWUFBWSxNQUFNO0FBQzNDLFFBQU0sT0FBTyxFQUFFLE1BQU0sSUFBSSxFQUFFLFNBQVMsSUFBSSxLQUFLLENBQUM7QUFDOUMsTUFBSSxNQUFNO0FBQ1YsTUFBSSxTQUFTO0FBQ1gsV0FBTyxDQUFDLEdBQUcsRUFBRSxPQUFPLElBQUksQ0FBQyxPQUFPLEVBQUUsR0FBRyxHQUFHLEtBQUssR0FBRyxFQUFFLEdBQUcsR0FBRyxFQUFFLFFBQVEsSUFBSSxDQUFDLEdBQUcsT0FBTyxFQUFFLEdBQUcsR0FBRyxLQUFLLE1BQU0sSUFBSSxXQUFXLEdBQUcsRUFBRSxDQUFDO0FBQ3pILFdBQU8sWUFBWSxHQUFHLEdBQUcsRUFBRSxJQUFJLENBQUMsTUFBTTtBQUNwQyxZQUFNLFVBQVUsQ0FBQztBQUNqQixRQUFFLE9BQU8sUUFBUSxDQUFDLEdBQUcsTUFBTTtBQUN6QixjQUFNLE1BQU0sS0FBSyxJQUFJLElBQUk7QUFDekIsZ0JBQVEsQ0FBQyxJQUFJLEVBQUUsT0FBTyxNQUFNLE1BQU0sRUFBRSxJQUFJLE1BQU0sSUFBSTtBQUFBLE1BQ3BELENBQUM7QUFDRCxZQUFNLElBQUksSUFBSSxFQUFFLENBQUM7QUFDakIsYUFBTyxFQUFFLEdBQUcsRUFBRSxHQUFHLE1BQU0sRUFBRSxNQUFNLFNBQVMsT0FBTyxDQUFDLEdBQUcsRUFBRSxPQUFPLElBQUksQ0FBQyxNQUFNLE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQyxHQUFHLEdBQUcsRUFBRSxRQUFRLElBQUksQ0FBQyxNQUFNLE9BQU8sRUFBRSxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUU7QUFBQSxJQUNySSxDQUFDO0FBQUEsRUFDSCxPQUFPO0FBQ0wsV0FBTztBQUFBLE1BQ0wsR0FBRyxFQUFFLE9BQU8sSUFBSSxDQUFDLE9BQU8sRUFBRSxHQUFHLEdBQUcsS0FBSyxHQUFHLEVBQUU7QUFBQSxNQUMxQyxHQUFHLEVBQUUsUUFBUSxJQUFJLENBQUMsR0FBRyxPQUFPLEVBQUUsR0FBRyxHQUFHLEtBQUssWUFBWSxNQUFNLElBQUksWUFBWSxJQUFJLEVBQUU7QUFBQSxNQUNqRixHQUFHLEVBQUUsUUFBUSxJQUFJLENBQUMsR0FBRyxPQUFPLEVBQUUsR0FBRyxHQUFHLEtBQUssTUFBTSxJQUFJLFdBQVcsR0FBRyxFQUFFO0FBQUEsSUFDckU7QUFDQSxXQUFPLElBQUksSUFBSSxDQUFDLEdBQUcsTUFBTTtBQUN2QixZQUFNLFVBQVUsQ0FBQztBQUNqQixRQUFFLE9BQU8sUUFBUSxDQUFDLE1BQU07QUFDdEIsZ0JBQVEsQ0FBQyxJQUFJLEVBQUUsQ0FBQztBQUFBLE1BQ2xCLENBQUM7QUFDRCxhQUFPLEVBQUUsR0FBRyxHQUFHLE1BQU0sR0FBRyxTQUFTLE9BQU8sS0FBSyxJQUFJLENBQUMsUUFBUSxPQUFPLEVBQUUsSUFBSSxDQUFDLENBQUMsQ0FBQyxFQUFFO0FBQUEsSUFDOUUsQ0FBQztBQUFBLEVBQ0g7QUFDQSxPQUFLLFFBQVEsQ0FBQyxRQUFRLEVBQUUsTUFBTSxJQUFJLEtBQUssTUFBTSxJQUFJLENBQUMsQ0FBQztBQUNuRCxRQUFNLFFBQVEsRUFBRSxTQUFTLElBQUksS0FBSztBQUNsQyxRQUFNLE1BQU0sS0FBSyxJQUFJLENBQUMsUUFBUTtBQUM1QixVQUFNLEtBQUssRUFBRSxNQUFNLElBQUksS0FBSztBQUM1QixRQUFJLE1BQU0sUUFBUSxDQUFDLEtBQUssTUFBTSxFQUFFLE1BQU0sS0FBSyxDQUFDLEVBQUUsS0FBSyxJQUFJLEdBQUcsQ0FBQztBQUMzRCxXQUFPO0FBQUEsRUFDVCxDQUFDO0FBQ0QsU0FBTztBQUFBLElBQ0w7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0EsVUFBVSxLQUFLLElBQUksQ0FBQyxNQUFNLEVBQUUsQ0FBQztBQUFBLElBQzdCLFdBQVcsS0FBSztBQUNkLFdBQUssUUFBUSxDQUFDLEdBQUcsTUFBTSxJQUFJLENBQUMsRUFBRSxVQUFVLE9BQU8sY0FBYyxNQUFNLENBQUMsRUFBRSxVQUFVLEVBQUUsQ0FBQyxDQUFDO0FBQUEsSUFDdEY7QUFBQSxFQUNGO0FBQ0Y7QUFDTyxTQUFTLGdCQUFnQixVQUFVLFVBQVU7QUFDbEQsUUFBTSxNQUFNLENBQUMsT0FBTyxPQUFPLEVBQUUsRUFBRSxRQUFRLE9BQU8sS0FBSztBQUNuRCxRQUFNLE1BQU0sQ0FBQyxVQUFVLE9BQU8sTUFBTSxJQUFJLEdBQUcsRUFBRSxLQUFLLEtBQUssSUFBSTtBQUMzRCxRQUFNLE1BQU0sT0FBTyxTQUFTLElBQUksTUFBTSxLQUFLLEVBQUUsS0FBSyxLQUFLLElBQUk7QUFDM0QsU0FBTyxDQUFDLElBQUksUUFBUSxHQUFHLEtBQUssR0FBRyxTQUFTLElBQUksR0FBRyxDQUFDLEVBQUUsS0FBSyxJQUFJO0FBQzdEOzs7QUNsRE8sSUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNLElBQUksQ0FBQyxDQUFDLElBQUksTUFBTSxJQUFJLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQ25FLElBQU0sVUFBVSxDQUFDLFdBQVcsV0FBVyxXQUFXLFdBQVcsV0FBVyxTQUFTO0FBRWpGLFNBQVMsU0FBUyxNQUFNLEdBQUcsVUFBVSxPQUFPO0FBQ2pELFFBQU0sT0FBTyxLQUFLLE9BQU8sSUFBSSxNQUFNLEtBQUssR0FBRyxNQUFNLENBQUM7QUFDbEQsV0FBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsUUFBSSxLQUFLO0FBQ1QsYUFBUyxJQUFJLEdBQUcsSUFBSSxTQUFTLElBQUksS0FBSztBQUNwQyxZQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssV0FBVztBQUNyQyxVQUFJLEtBQUssT0FBTztBQUFLO0FBQ3JCLFdBQUssS0FBSyxJQUFJLE1BQU0sSUFBSSxRQUFRLEVBQUUsQ0FBQyxLQUFLLFFBQVEsSUFBSSxJQUFJO0FBQUksYUFBSztBQUFBLElBQ25FO0FBQ0EsUUFBSTtBQUFJLFVBQUksS0FBSyxDQUFDO0FBQUEsRUFDcEI7QUFDQSxNQUFJLENBQUMsSUFBSTtBQUFRLFdBQU8sQ0FBQztBQUN6QixNQUFJLElBQUksV0FBVztBQUFNLFdBQU8sQ0FBQyxFQUFFLEdBQUcsR0FBRyxHQUFHLE9BQU8sR0FBRyxPQUFPLE9BQU8sT0FBTyxNQUFNLENBQUM7QUFDbEYsUUFBTSxPQUFPLENBQUM7QUFDZCxNQUFJLEtBQUssSUFBSSxDQUFDLEdBQUcsT0FBTyxJQUFJLENBQUM7QUFDN0IsV0FBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLFFBQVEsS0FBSztBQUNuQyxRQUFJLElBQUksQ0FBQyxNQUFNLE9BQU87QUFBRyxhQUFPLElBQUksQ0FBQztBQUFBLFNBQ2hDO0FBQ0gsV0FBSyxLQUFLLENBQUMsSUFBSSxJQUFJLENBQUM7QUFDcEIsV0FBSyxJQUFJLENBQUM7QUFDVixhQUFPLElBQUksQ0FBQztBQUFBLElBQ2Q7QUFBQSxFQUNGO0FBQ0EsT0FBSyxLQUFLLENBQUMsSUFBSSxJQUFJLENBQUM7QUFDcEIsTUFBSSxLQUFLLFNBQVMsS0FBSyxLQUFLLENBQUMsRUFBRSxDQUFDLE1BQU0sS0FBSyxLQUFLLEtBQUssU0FBUyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE9BQU8sR0FBRztBQUNoRixXQUFPLEtBQUssSUFBSSxDQUFDLEdBQUcsT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDLEdBQUcsR0FBRyxFQUFFLENBQUMsR0FBRyxPQUFPLE1BQU0sR0FBRyxPQUFPLE1BQU0sS0FBSyxTQUFTLEVBQUUsRUFBRTtBQUFBLEVBQ2hHO0FBQ0EsU0FBTyxLQUFLLElBQUksQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFLENBQUMsR0FBRyxHQUFHLEVBQUUsQ0FBQyxHQUFHLE9BQU8sT0FBTyxPQUFPLE1BQU0sRUFBRTtBQUMzRTtBQUVPLFNBQVMsWUFBWSxHQUFHLEdBQUcsR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSTtBQUMxRCxRQUFNLE1BQU0sQ0FBQyxNQUFNLENBQUMsS0FBSyxJQUFJLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQyxLQUFLLElBQUksR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsS0FBSyxJQUFJO0FBQzNHLFFBQU0sSUFBSSxDQUFDO0FBQ1gsTUFBSSxDQUFDO0FBQUksTUFBRSxLQUFLLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQyxLQUFLLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQyxFQUFFO0FBQ3ZELE1BQUk7QUFBSyxNQUFFLEtBQUssSUFBSSxJQUFJLElBQUksR0FBRyxJQUFJLENBQUMsS0FBSyxHQUFHLElBQUksR0FBRyxVQUFVLElBQUksQ0FBQyxJQUFJLElBQUksR0FBRyxFQUFFO0FBQy9FLE1BQUksQ0FBQztBQUFJLE1BQUUsS0FBSyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUksR0FBRyxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEVBQUU7QUFDaEUsTUFBSTtBQUFLLE1BQUUsS0FBSyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUcsVUFBVSxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksRUFBRSxFQUFFO0FBQ3pGLE1BQUksQ0FBQztBQUFJLE1BQUUsS0FBSyxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLEtBQUssSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLEVBQUU7QUFDakUsTUFBSTtBQUFLLE1BQUUsS0FBSyxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksRUFBRSxLQUFLLEdBQUcsSUFBSSxHQUFHLFVBQVUsQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEVBQUU7QUFDakYsTUFBSSxDQUFDO0FBQUksTUFBRSxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssQ0FBQyxJQUFJLElBQUksR0FBRyxFQUFFO0FBQ3hELE1BQUk7QUFBSyxNQUFFLEtBQUssSUFBSSxDQUFDLElBQUksSUFBSSxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUcsVUFBVSxJQUFJLEdBQUcsSUFBSSxDQUFDLEVBQUU7QUFDdkUsU0FBTyxFQUFFLEtBQUssR0FBRztBQUNuQjtBQUVPLFNBQVMsV0FBVyxNQUFNLEdBQUcsVUFBVSxTQUFTLFNBQVMsT0FBTyxPQUFPO0FBQzVFLFdBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLFVBQU0sTUFBTSxLQUFLLElBQUksS0FBSyxXQUFXO0FBQ3JDLFFBQUksS0FBSyxPQUFPO0FBQUs7QUFDckIsU0FBSyxLQUFLLElBQUksTUFBTSxJQUFJLFFBQVEsU0FBUyxRQUFRLElBQUksSUFBSTtBQUFJLGFBQU8sQ0FBQztBQUFBLEVBQ3ZFO0FBQ0EsUUFBTSxPQUFPLFNBQVMsTUFBTSxHQUFHLEdBQUcsT0FBTyxHQUFHLE9BQU8sU0FBUyxNQUFNLEdBQUcsU0FBUyxPQUFPO0FBQ3JGLFFBQU0sTUFBTSxDQUFDO0FBQ2IsT0FBSyxRQUFRLENBQUMsT0FBTyxLQUFLLFFBQVEsQ0FBQyxPQUFPLElBQUksS0FBSztBQUFBLElBQ2pELElBQUksR0FBRztBQUFBLElBQ1AsSUFBSSxHQUFHO0FBQUEsSUFDUCxJQUFJLEdBQUc7QUFBQSxJQUNQLElBQUksR0FBRztBQUFBLElBQ1AsSUFBSSxHQUFHO0FBQUEsSUFDUCxJQUFJLEdBQUc7QUFBQSxJQUNQLElBQUksR0FBRztBQUFBLElBQ1AsSUFBSSxHQUFHO0FBQUEsRUFDVCxDQUFDLENBQUMsQ0FBQztBQUNILFNBQU87QUFDVDtBQUVPLFNBQVMsWUFBWSxRQUFRLEdBQUcsS0FBSyxPQUFPLEtBQUs7QUFDdEQsUUFBTSxJQUFJLEVBQUUsT0FBTztBQUNuQixNQUFJLElBQUksS0FBSyxJQUFJLEdBQUc7QUFDbEIsTUFBRSxPQUFPLFdBQVcsUUFBUSw0Q0FBNEM7QUFDeEUsV0FBTztBQUFBLEVBQ1Q7QUFDQSxRQUFNLFdBQVcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxHQUFHLFVBQVUsS0FBSyxNQUFNLFdBQVcsQ0FBQyxHQUFHLFVBQVUsV0FBVyxTQUFTLFFBQVEsSUFBSTtBQUMvRyxRQUFNLEtBQUssS0FBSyxTQUFTLEtBQUssS0FBSztBQUNuQyxRQUFNLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxJQUFJLE9BQU87QUFDMUMsUUFBTSxPQUFPLENBQUMsR0FBRyxNQUFNLElBQUksRUFBRSxTQUFTLENBQUMsRUFBRSxTQUFTLEdBQUcsR0FBRyxJQUFJO0FBQzVELFFBQU0sWUFBWSxDQUFDLElBQUksSUFBSSxVQUFVO0FBQ25DLFFBQUksSUFBSTtBQUNSLFVBQU0sTUFBTSxDQUFDLEtBQUssUUFBUSxVQUFVO0FBQ2xDLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTztBQUFLLGNBQU0sT0FBTyxRQUFRLElBQUksSUFBSSxNQUFNLElBQUksS0FBSyxTQUFTO0FBQUEsSUFDdkY7QUFDQSxRQUFJLElBQUksR0FBRyxPQUFPO0FBQ2xCLFFBQUksSUFBSSxTQUFTLE9BQU87QUFDeEIsUUFBSSxPQUFPLFVBQVUsS0FBSztBQUMxQixXQUFPO0FBQUEsRUFDVDtBQUNBLFFBQU0sVUFBVSxDQUFDO0FBQ2pCLFFBQU0sUUFBUSxDQUFDLE1BQU07QUFDbkIsVUFBTSxNQUFNLEVBQUUsT0FBTyxpQkFBaUIsTUFBTTtBQUM1QyxVQUFNLE9BQU8sRUFBRSxPQUFPLFlBQVksR0FBRztBQUNyQyxNQUFFLFFBQVEsSUFBSSxNQUFNLGlCQUFpQixFQUFFLElBQUksRUFBRTtBQUM3QyxRQUFJLEVBQUUsSUFBSSxVQUFVLFFBQVE7QUFDMUIsUUFBRSxPQUFPLFdBQVcsS0FBSyxHQUFHLEVBQUUsSUFBSSxnQkFBZ0IsRUFBRSxJQUFJLEtBQUssRUFBRTtBQUMvRDtBQUFBLElBQ0Y7QUFDQSxNQUFFLFFBQVEsaUJBQWlCLE1BQU0sRUFBRSxJQUFJLFFBQVEscUJBQXFCLHVCQUF1QjtBQUMzRixVQUFNLE9BQU8sQ0FBQztBQUNkLG9CQUFnQixNQUFNLElBQUksS0FBSyxNQUFNLEtBQUssQ0FBQyxHQUFHLGNBQWMsRUFBRSxJQUFJO0FBQ2xFLFVBQU0sT0FBTyxFQUFFLE9BQU8sWUFBWSxHQUFHO0FBQ3JDLGFBQVMsUUFBUSxHQUFHLFFBQVEsS0FBSyxPQUFPLFNBQVM7QUFDL0MsWUFBTSxTQUFTLEVBQUUsT0FBTyxrQkFBa0IsSUFBSTtBQUM5QyxZQUFNLElBQUksT0FBTyxLQUFLLEtBQUssR0FBRyxJQUFJLE9BQU8sS0FBSyxLQUFLO0FBQ25ELFlBQU0sTUFBTSxFQUFFLE9BQU8sRUFBRSxPQUFPLGtCQUFrQixTQUFTLE9BQU8sQ0FBQyxJQUFJLENBQUMsSUFBSSxPQUFPLEdBQUcsUUFBUSxFQUFFLEdBQUcsTUFBTTtBQUN2RyxXQUFLLEtBQUssR0FBRztBQUNiLFFBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxJQUFJLEdBQUcsSUFBSSxHQUFHLElBQUksTUFBTSxJQUFJLEtBQUssR0FBRyxHQUFHO0FBQ3RFLFFBQUUsUUFBUSxFQUFFLE9BQU8sYUFBYSxHQUFHLE9BQU8sR0FBRyxHQUFHLElBQUksZUFBZSxNQUFNLEdBQUcsS0FBSyxFQUFFLE9BQU8sTUFBTSxTQUFTLFFBQVEsRUFBRSxLQUFLLEVBQUUsQ0FBQztBQUMzSCxRQUFFLFFBQVEsRUFBRSxPQUFPLGFBQWEsR0FBRyxHQUFHLEdBQUcsT0FBTyxFQUFFLEdBQUcsS0FBSyxFQUFFLE9BQU8sTUFBTSxHQUFHLE9BQU8sRUFBRSxLQUFLLEVBQUUsQ0FBQztBQUM3RixZQUFNLE9BQU8sRUFBRSxRQUFRLENBQUMsSUFBSSxNQUFNLEVBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLFFBQVEsSUFBSSxPQUFPLElBQUksR0FBRyxPQUFPLEdBQUcsZUFBZSxTQUFTLEdBQUcsS0FBSyxLQUFLLElBQUksT0FBTyxDQUFDLENBQUM7QUFDMUosWUFBTSxPQUFPLEVBQUUsUUFBUSxDQUFDLElBQUksTUFBTSxFQUFFLFFBQVEsRUFBRSxPQUFPLFlBQVksR0FBRyxPQUFPLEdBQUcsR0FBRyxRQUFRLElBQUksT0FBTyxLQUFLLEdBQUcsZUFBZSxNQUFNLEdBQUcsS0FBSyxLQUFLLElBQUksT0FBTyxDQUFDLENBQUM7QUFFM0osWUFBTSxPQUFPLEVBQUUsUUFBUSxDQUFDLElBQUksTUFBTSxNQUFNLE9BQU8sRUFBRSxRQUFRLENBQUMsSUFBSSxNQUFNO0FBQ2xFLGNBQU0sSUFBSSxVQUFVLElBQUksSUFBSSxLQUFLLEdBQUcsTUFBTSxJQUFJLENBQUMsRUFBRSxFQUFFLElBQUk7QUFDdkQsY0FBTSxPQUFPLEVBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLE9BQU8sSUFBSSxJQUFJLEdBQUcsT0FBTyxJQUFJLElBQUksT0FBTyxJQUFJLFFBQVEsR0FBRyxHQUFHLEdBQUc7QUFFNUcsY0FBTSxhQUFhLFFBQVE7QUFFM0IsY0FBTSxZQUFZLGFBQWEsUUFBUSxJQUFJLFNBQVMsT0FBTyxhQUFhLGVBQWU7QUFDdkYsVUFBRSxRQUFRLEVBQUUsT0FBTyxXQUFXLEdBQUcsUUFBUSxJQUFJLE9BQU8sSUFBSSxHQUFHLFFBQVEsSUFBSSxPQUFPLEtBQUssR0FBRyxlQUFlLFNBQVMsR0FBRyxLQUFLLGFBQWEsTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUdwSixVQUFFLFFBQVEsRUFBRSxPQUFPLFdBQVcsR0FBRyxRQUFRLElBQUksS0FBSyxLQUFLLEdBQUcsR0FBRyxRQUFRLElBQUksS0FBSyxLQUFLLEdBQUcsZUFBZSxNQUFNLEdBQUcsS0FBSyxPQUFPLENBQUMsQ0FBQztBQUU1SCxrQkFBVSxNQUFNLE1BQU0sSUFBSSxPQUFPLENBQUMsQ0FBQztBQUNuQyxnQkFBUSxLQUFLLEVBQUUsTUFBTSxFQUFFLENBQUM7QUFBQSxNQUMxQixDQUFDLENBQUM7QUFFRixRQUFFLElBQUksTUFBTSxRQUFRLENBQUMsSUFBSSxPQUFPO0FBQzlCLGNBQU0sUUFBUSxRQUFRLEtBQUssUUFBUSxNQUFNLEdBQUcsUUFBUSxJQUFJLEtBQUssSUFBSTtBQUNqRSxtQkFBVyxJQUFJLEdBQUcsVUFBVSxTQUFTLFNBQVMsT0FBTyxLQUFLLEVBQUUsUUFBUSxDQUFDLE1BQU07QUFDekUsZ0JBQU0sS0FBSyxPQUFPLEVBQUUsS0FBSyxNQUFNLEVBQUUsS0FBSyxJQUFJLFFBQVEsS0FBSyxRQUFRLEVBQUUsS0FBSyxLQUFLLE1BQU0sRUFBRSxLQUFLLElBQUk7QUFDNUYsZ0JBQU0sS0FBSyxPQUFPLEVBQUUsS0FBSyxNQUFNLEVBQUUsS0FBSyxJQUFJLFFBQVEsS0FBSyxRQUFRLEVBQUUsS0FBSyxLQUFLLE1BQU0sRUFBRSxLQUFLLElBQUk7QUFDNUYsWUFBRSxRQUFRLEVBQUUsT0FBTyxZQUFZLEdBQUcsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLLElBQUksUUFBUSxLQUFLLElBQUksSUFBSSxHQUFHLE1BQU0sTUFBTSxHQUFHLEdBQUc7QUFDdkcsWUFBRSxRQUFRLEVBQUUsT0FBTyxhQUFhLEdBQUcsWUFBWSxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsRUFBRSxHQUFHLFFBQVEsTUFBTSxHQUFHLEdBQUc7QUFBQSxRQUMzSCxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQ0QsVUFBSTtBQUFPLFVBQUUsUUFBUSxFQUFFLE9BQU8sWUFBWSxHQUFHLElBQUksR0FBRyxHQUFHLElBQUksZUFBZSxNQUFNLEdBQUcsS0FBSyxFQUFFLE9BQU8sTUFBTSxRQUFRLEVBQUUsS0FBSyxFQUFFLElBQUksTUFBTSxLQUFLLE9BQU8sS0FBSyxDQUFDO0FBQUEsSUFDdEo7QUFDQSxVQUFNLFNBQVMsRUFBRSxPQUFPLGFBQWEsR0FBRztBQUN4QyxNQUFFLElBQUksTUFBTSxRQUFRLENBQUMsSUFBSSxPQUFPO0FBQzlCLFlBQU0sT0FBTyxFQUFFLFFBQVEsa0JBQWtCLE1BQU07QUFDL0MsUUFBRSxRQUFRLGFBQWEsSUFBSSxFQUFFLE1BQU0sYUFBYSxRQUFRLEtBQUssUUFBUSxNQUFNO0FBQzNFLFdBQUssVUFBVSxHQUFHLEVBQUUsR0FBRyxJQUFJO0FBQUEsSUFDN0IsQ0FBQztBQUFBLEVBQ0gsQ0FBQztBQUNELFNBQU8sRUFBRSxXQUFXLEtBQUs7QUFDdkIsWUFBUSxRQUFRLENBQUMsTUFBTSxFQUFFLEtBQUssVUFBVSxPQUFPLGNBQWMsRUFBRSxNQUFNLEdBQUcsQ0FBQztBQUFBLEVBQzNFLEVBQUU7QUFDSjs7O0FieElPLFNBQVMsWUFBWSxLQUFLLElBQUksUUFBUTtBQUMzQyxRQUFNLElBQUksT0FBTyxVQUFVLE1BQU0sT0FBTztBQUN4QyxRQUFNLE9BQU8sRUFBRSxPQUFPLFdBQVcsRUFBRTtBQUNuQyxNQUFJO0FBQ0osTUFBSTtBQUNGLFFBQUksTUFBTSxLQUFLLEVBQUUsV0FBVyxFQUFFLFdBQVcsVUFBVSxFQUFFLFVBQVUsY0FBYyxFQUFFLGFBQWEsQ0FBQztBQUFBLEVBQy9GLFNBQVMsR0FBRztBQUNWLE1BQUUsT0FBTyxZQUFZLE1BQU0sRUFBRSxPQUFPO0FBQ3BDLFdBQU8sRUFBRSxVQUFVO0FBQUEsSUFBQyxFQUFFO0FBQUEsRUFDeEI7QUFFQSxRQUFNLElBQUksRUFBRTtBQUNaLE1BQUksRUFBRTtBQUFNLGVBQVcsTUFBTSxNQUFNO0FBQ25DLE1BQUksRUFBRTtBQUFPLFdBQU8sRUFBRSxVQUFVO0FBQUEsSUFBQyxFQUFFO0FBRW5DLFFBQU0sT0FBTyxDQUFDLE1BQU0sUUFBUSxFQUFFLEtBQUssSUFBSSxJQUFJLElBQUksUUFBUSxFQUFFLEtBQUssSUFBSSxJQUFJLElBQUksT0FBTztBQUNqRixRQUFNLGFBQWEsRUFBRSxPQUFPLFVBQVU7QUFDdEMsUUFBTSxNQUFNLGFBQWEsV0FBVyxDQUFDLElBQUk7QUFDekMsUUFBTSxRQUFRLGlCQUFpQixHQUFHLEdBQUc7QUFDckMsUUFBTSxVQUFVLEVBQUUsWUFBWSxPQUFPLEVBQUUsVUFBVSxFQUFFO0FBQ25ELFFBQU0sU0FBUyxFQUFFLGFBQWEsT0FBTyxFQUFFLGFBQWEsUUFBUSxPQUFPLEVBQUUsV0FBVyxFQUFFLGNBQWMsRUFBRSxpQkFBaUI7QUFDbkgsUUFBTSxVQUFVLEVBQUUsWUFBWSxPQUFPLEVBQUUsVUFBVSxFQUFFO0FBQ25ELFFBQU0sT0FBTyxFQUFFLFVBQVUsRUFBRTtBQUMzQixNQUFJLFdBQVcsRUFBRSxVQUFVLE9BQU8sRUFBRSxRQUFRLEVBQUUsZUFBZSxFQUFFLGVBQWU7QUFDOUUsTUFBSSxFQUFFLFVBQVUsYUFBYTtBQUFHLGVBQVc7QUFDM0MsUUFBTSxXQUFXLE1BQU0sV0FBVyxJQUFJLEtBQUssT0FBTyxJQUFJLElBQUk7QUFDMUQsUUFBTSxZQUFZLGFBQWEsTUFBTSxTQUFTLFdBQVcsU0FBUyxXQUFXLEtBQUssVUFBVSxJQUFJO0FBQ2hHLFFBQU0sT0FBTyxhQUFhLE1BQU0sU0FBUyxlQUFlLFNBQVM7QUFDakUsUUFBTSxXQUFXLGFBQWEsRUFBRSxRQUFRLEtBQUssRUFBRSxJQUFJLEdBQUc7QUFFdEQsUUFBTSxhQUFhLENBQUM7QUFDcEIsSUFBRSxPQUFPLFFBQVEsQ0FBQyxNQUFNO0FBQUUsZUFBVyxDQUFDLElBQUk7QUFBQSxFQUFHLENBQUM7QUFFOUMsUUFBTSxXQUFXLENBQUM7QUFDbEIsTUFBSSxjQUFjLE1BQU0sU0FBUyxNQUFNLFFBQVEsTUFBTSxRQUFRO0FBRTdELFdBQVMsWUFBWTtBQUNuQixVQUFNLE1BQU0sRUFBRSxPQUFPLE9BQU8sQ0FBQyxHQUFHLE1BQU0sSUFBSSxLQUFLLFdBQVcsQ0FBQyxJQUFJLElBQUksSUFBSSxDQUFDO0FBQ3hFLFFBQUk7QUFBTyxZQUFNLFdBQVcsR0FBRztBQUMvQixRQUFJO0FBQU8sWUFBTSxXQUFXLEdBQUc7QUFBQSxFQUNqQztBQUVBLFdBQVMsVUFBVSxPQUFPO0FBQ3hCLFFBQUksVUFBVSxlQUFlLFlBQVksSUFBSSxRQUFRLE1BQU07QUFBRyxhQUFPLE1BQU0sWUFBWSxJQUFJLElBQUk7QUFDL0YsV0FBTyxPQUFPLFlBQVksS0FBSztBQUMvQixhQUFTLFFBQVEsQ0FBQyxNQUFNLEVBQUUsSUFBSSxVQUFVLEtBQUssQ0FBQztBQUM5QyxjQUFVO0FBQUEsRUFDWjtBQUVBLFFBQU0sU0FBUyxDQUFDLE1BQU07QUFDcEIsVUFBTSxhQUFhLGNBQWMsWUFBWSxJQUFJLEtBQUssQ0FBQyxJQUFJLFdBQVcsQ0FBQztBQUN2RSxjQUFVLEVBQUUsQ0FBQyxDQUFDLEdBQUcsYUFBYSxJQUFJLEVBQUUsQ0FBQztBQUFBLEVBQ3ZDO0FBRUEsUUFBTSxZQUFZLENBQUMsTUFBTTtBQUN2QixVQUFNLFFBQVEsQ0FBQztBQUNmLE1BQUUsT0FBTyxRQUFRLENBQUMsR0FBRyxNQUFNO0FBQUUsWUFBTSxDQUFDLElBQUksS0FBSyxFQUFFLE9BQU8sU0FBUyxJQUFJLElBQUk7QUFBQSxJQUFHLENBQUM7QUFDM0UsY0FBVSxLQUFLO0FBQUEsRUFDakI7QUFFQSxRQUFNLE9BQU8sRUFBRSxLQUFLLFVBQVUsTUFBTSxFQUFFLFVBQVUsU0FBUyxNQUFNLFVBQVUsVUFBVSxPQUFPO0FBRTFGLE1BQUksS0FBSyxXQUFXLElBQUksR0FBRztBQUN6QixVQUFNLFNBQVMsRUFBRSxPQUFPLElBQUksSUFBSTtBQUNoQyxrQkFBYyxjQUFjLEdBQUcsUUFBUSxPQUFPLE9BQU8sQ0FBQyxHQUFHLE1BQU07QUFBQSxNQUM3RCxPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixVQUFVLENBQUMsS0FBSyxNQUFNO0FBQUUsWUFBSTtBQUFRLGlCQUFPLE9BQU8sS0FBSyxDQUFDO0FBQUEsTUFBRztBQUFBLElBQzdELENBQUMsQ0FBQztBQUNGLFFBQUksV0FBVztBQUNiLFlBQU0sUUFBUSxDQUFDO0FBQ2YsUUFBRSxPQUFPLFFBQVEsQ0FBQyxNQUFNO0FBQUUsY0FBTSxDQUFDLElBQUk7QUFBQSxNQUFNLENBQUM7QUFDNUMsUUFBRSxRQUFRLFFBQVEsQ0FBQyxNQUFNO0FBQUUsY0FBTSxDQUFDLElBQUk7QUFBQSxNQUFPLENBQUM7QUFDOUMsZUFBUyxhQUFhLFFBQVEsQ0FBQyxHQUFHLEVBQUUsUUFBUSxHQUFHLEVBQUUsU0FBUyxHQUFHLEVBQUUsT0FBTyxHQUFHLE9BQU8sR0FBRztBQUNuRixhQUFPLFlBQVksTUFBTSxZQUFZLElBQUksSUFBSTtBQUM3QyxhQUFPLE1BQU0sWUFBWSxJQUFJLElBQUk7QUFBQSxJQUNuQztBQUNBLGFBQVMsS0FBSyxXQUFXO0FBQUEsRUFDM0I7QUFFQSxNQUFJLFVBQVUsS0FBSyxXQUFXLElBQUksR0FBRztBQUNuQyxRQUFJLENBQUMsY0FBYyxXQUFXLGNBQWM7QUFDMUMsUUFBRSxPQUFPLFdBQVcsTUFBTSxJQUFJLE1BQU0sbUJBQW1CLG1CQUFtQiwwQ0FBMEM7QUFBQSxJQUN0SCxPQUFPO0FBQ0wsVUFBSSxJQUFJO0FBQ1IsVUFBSTtBQUNGLFlBQUksY0FBYyxHQUFHLEtBQUssTUFBTTtBQUFBLE1BQ2xDLFNBQVMsR0FBRztBQUNWLFVBQUUsT0FBTyxXQUFXLE1BQU0sdUJBQXVCLEVBQUUsT0FBTztBQUFBLE1BQzVEO0FBQ0EsVUFBSSxHQUFHO0FBQ0wsY0FBTSxTQUFTLFdBQVcsU0FBUyxLQUFLLEVBQUUsTUFBTSxNQUFNO0FBQ3RELGVBQU8sS0FBSyxFQUFFLE1BQU0sRUFBRSxRQUFRLENBQUMsTUFBTSxFQUFFLE9BQU8sV0FBVyxNQUFNLEdBQUcsQ0FBQyw0QkFBNEIsRUFBRSxPQUFPLENBQUMsQ0FBQyxFQUFFLENBQUM7QUFDN0csWUFBSSxFQUFFLGFBQWEsVUFBVTtBQUMzQixZQUFFLE9BQU8sWUFBWSxNQUFNLGlHQUFpRztBQUFBLFFBQzlILFdBQVcsRUFBRSxXQUFXLEVBQUUsRUFBRSxXQUFXLGdCQUFnQixFQUFFLE1BQU0sU0FBUyxFQUFFLE9BQU8sUUFBUTtBQUN2RixnQkFBTSxRQUFRLEVBQUUsYUFBYSxVQUFVLDBCQUEwQjtBQUNqRSxtQkFBUyxLQUFLLGNBQWMsRUFBRSxTQUFTLE1BQU0sT0FBTyxPQUFPLENBQUMsR0FBRyxNQUFNO0FBQUEsWUFDbkUsT0FBTyxZQUFZLGFBQWEsRUFBRSxNQUFNLENBQUMsR0FBRyxNQUFNLEtBQUssRUFBRSxPQUFPLEtBQUssT0FBTyxFQUFFLE1BQU0sS0FBSyxXQUFXLEtBQUs7QUFBQSxZQUN6RyxZQUFZO0FBQUEsVUFDZCxDQUFDLENBQUMsQ0FBQztBQUNILGNBQUksRUFBRSxNQUFNLFFBQVEsRUFBRSxPQUFPO0FBQU8sY0FBRSxPQUFPLFdBQVcsTUFBTSxtSkFBbUo7QUFBQSxRQUNuTixXQUFXLEVBQUUsV0FBVyxjQUFjO0FBQ3BDLFlBQUUsT0FBTyxXQUFXLE1BQU0sa0NBQWtDLEVBQUUsT0FBTyxLQUFLLG9EQUFvRDtBQUFBLFFBQ2hJO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBSSxLQUFLLFFBQVEsRUFBRSxRQUFRLEdBQUc7QUFDNUIsVUFBTSxNQUFNLEVBQUUsT0FBTyxXQUFXLElBQUk7QUFDcEMsVUFBTSxRQUFRLENBQUMsTUFBTTtBQUNuQixZQUFNLE9BQU8sRUFBRSxRQUFRLEVBQUU7QUFDekIsVUFBSSxFQUFFLE9BQU8sQ0FBQztBQUFNLGFBQUssR0FBRyxHQUFHLEVBQUUsSUFBSSxDQUFDLE1BQU0sRUFBRSxHQUFHLElBQUksRUFBRSxPQUFPLGVBQWUsR0FBRyxDQUFDO0FBQ2pGLFVBQUksRUFBRSxRQUFRLE1BQU07QUFDbEIsY0FBTSxLQUFLLEVBQUUsT0FBTyxlQUFlLEdBQUc7QUFDdEMsYUFBSyxHQUFHLEdBQUcsRUFBRSxJQUFJLENBQUMsTUFBTSxFQUFFLEdBQUcsSUFBSSxFQUFFO0FBQ25DLFlBQUksRUFBRSxPQUFPLENBQUM7QUFBTSxZQUFFLFFBQVEsZUFBZSxJQUFJLEVBQUUsSUFBSSxVQUFVLFFBQVEsK0JBQStCLGFBQWE7QUFBQSxNQUN2SCxXQUFXLENBQUMsRUFBRSxLQUFLO0FBQ2pCLFVBQUUsT0FBTyxXQUFXLEtBQUssR0FBRyxFQUFFLElBQUksa0NBQWtDO0FBQUEsTUFDdEU7QUFBQSxJQUNGLENBQUM7QUFDRCxRQUFJLENBQUM7QUFBWSxRQUFFLE9BQU8sV0FBVyxLQUFLLGFBQWEsbUJBQW1CLG1EQUFtRDtBQUM3SCxRQUFJLE9BQU8sc0NBQXFCO0FBQVksNkNBQWlCO0FBQUEsRUFDL0Q7QUFFQSxNQUFJLGNBQWMsS0FBSyxRQUFRLEVBQUUsUUFBUSxHQUFHO0FBQzFDLFVBQU0sS0FBSyxFQUFFLE9BQU8sZ0JBQWdCLElBQUk7QUFDeEMsWUFBUSxZQUFZLElBQUksR0FBRyxLQUFLLE9BQU8sRUFBRSxLQUFLLFFBQVEsVUFBVSxDQUFDO0FBQ2pFLFFBQUksT0FBTyxzQ0FBcUI7QUFBWSw2Q0FBaUI7QUFBQSxFQUMvRDtBQUVBLFFBQU0sWUFBWSxLQUFLLFNBQVMsRUFBRSxTQUFTO0FBQzNDLE1BQUksY0FBYyxXQUFXO0FBQzNCLFlBQVEsWUFBWSxNQUFNLEdBQUcsS0FBSyxPQUFPO0FBQ3pDLFVBQU0sSUFBSSxRQUFRLENBQUMsSUFBSSxNQUFNLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5RCxZQUFNLFFBQVEsQ0FBQztBQUNmLFFBQUUsT0FBTyxRQUFRLENBQUMsTUFBTTtBQUN0QixjQUFNLElBQUksTUFBTSxLQUFLLENBQUMsRUFBRSxRQUFRLENBQUM7QUFDakMsY0FBTSxDQUFDLElBQUksTUFBTSxNQUFNLFdBQVcsQ0FBQyxJQUFJO0FBQUEsTUFDekMsQ0FBQztBQUNELGdCQUFVLEtBQUs7QUFBQSxJQUNqQixDQUFDLENBQUM7QUFBQSxFQUNKLFdBQVcsQ0FBQyxjQUFjLFdBQVc7QUFDbkMsTUFBRSxPQUFPLFdBQVcsTUFBTSxpQ0FBaUMsbUJBQW1CLGNBQWMsRUFBRSxPQUFPLE1BQU0sMkNBQTJDO0FBQUEsRUFDeEo7QUFFQSxZQUFVO0FBQ1YsUUFBTSxVQUFVLEVBQUUsT0FBTyxjQUFjLElBQUk7QUFDM0MsUUFBTSxNQUFNLENBQUMsT0FBTyxPQUFPLEVBQUUsVUFBVSxJQUFJLFNBQVMsS0FBSyxFQUFFLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxHQUFHLENBQUMsQ0FBQztBQUNyRyxNQUFJO0FBQU8sUUFBSSx5QkFBeUIsTUFBTSxnQkFBZ0IsTUFBTSxVQUFVLE1BQU0sS0FBSyxJQUFJLENBQUMsTUFBTSxFQUFFLEtBQUssQ0FBQyxDQUFDO0FBQzdHLE1BQUk7QUFBWSxRQUFJLDRCQUE0QixNQUFNLGNBQWMsS0FBSyxDQUFDO0FBQzFFLE1BQUksMEJBQTBCLE1BQU0sVUFBVSxDQUFDLENBQUM7QUFFaEQsU0FBTztBQUFBLElBQ0wsVUFBVTtBQUNSLGVBQVMsUUFBUSxDQUFDLE1BQU0sRUFBRSxRQUFRLENBQUM7QUFDbkMsVUFBSTtBQUFRLGVBQU8sUUFBUTtBQUFBLElBQzdCO0FBQUEsRUFDRjtBQUNGOzs7QVh4S0EsSUFBcUIsbUJBQXJCLGNBQThDLHdCQUFPO0FBQUEsRUFDbkQsY0FBYztBQUNaLFVBQU0sR0FBRyxTQUFTO0FBQ2xCLFNBQUssYUFBYSxvQkFBSSxJQUFJO0FBQUEsRUFDNUI7QUFBQSxFQUVBLE1BQU0sU0FBUztBQUNiLFVBQU0sS0FBSyxhQUFhO0FBQ3hCLFNBQUssY0FBYyxJQUFJLHFCQUFxQixLQUFLLEtBQUssSUFBSSxDQUFDO0FBRTNELFNBQUssTUFBTTtBQUFBLE1BQ1QsU0FBUyxLQUFLLFNBQVM7QUFBQSxNQUN2QixPQUFPLENBQUMsS0FBSyxXQUFXLE1BQU0sS0FBSyxNQUFNO0FBQUEsTUFDekMsYUFBYSxNQUFNLEtBQUs7QUFBQSxNQUN4QixXQUFXO0FBQUEsTUFDWDtBQUFBLElBQ0Y7QUFFQSxLQUFDLFNBQVMsU0FBUyxhQUFhLEVBQUUsUUFBUSxDQUFDLFNBQVM7QUFDbEQsV0FBSyxtQ0FBbUMsTUFBTSxDQUFDLFFBQVEsT0FBTztBQUM1RCxjQUFNLFNBQVMsWUFBWSxRQUFRLElBQUksSUFBSTtBQUMzQyxZQUFJLFVBQVUsT0FBTztBQUFTLGVBQUssV0FBVyxJQUFJLE1BQU07QUFBQSxNQUMxRCxDQUFDO0FBQUEsSUFDSCxDQUFDO0FBRUQsU0FBSyxXQUFXO0FBQUEsTUFDZCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixnQkFBZ0IsQ0FBQyxPQUFPLEdBQUcsaUJBQWlCLE1BQU0sMkNBQTJDLENBQUM7QUFBQSxJQUNoRyxDQUFDO0FBRUQsU0FBSyxXQUFXO0FBQUEsTUFDZCxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixnQkFBZ0IsQ0FBQyxPQUFPLEdBQUcsaUJBQWlCLE1BQU0sT0FBTyxDQUFDO0FBQUEsSUFDNUQsQ0FBQztBQUVELFNBQUssV0FBVztBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sZ0JBQWdCLENBQUMsT0FBTyxJQUFJLGNBQWMsS0FBSyxLQUFLLENBQUMsTUFBTSxHQUFHLGlCQUFpQixNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsRUFBRSxLQUFLO0FBQUEsSUFDdEcsQ0FBQztBQUVELFNBQUssV0FBVztBQUFBLE1BQ2QsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sZ0JBQWdCLENBQUMsT0FBTztBQUN0QixjQUFNLE1BQU0sR0FBRyxhQUFhO0FBQzVCLFdBQUcsaUJBQWlCLE1BQU0sT0FBTyxlQUFlLENBQUM7QUFBQSxNQUNuRDtBQUFBLElBQ0YsQ0FBQztBQUVELFdBQU8sS0FBSyxLQUFLLEVBQUUsUUFBUSxDQUFDLFNBQVM7QUFDbkMsV0FBSyxXQUFXO0FBQUEsUUFDZCxJQUFJLFVBQVUsS0FBSyxZQUFZO0FBQUEsUUFDL0IsTUFBTSxxQkFBcUIsSUFBSTtBQUFBLFFBQy9CLGdCQUFnQixDQUFDLE9BQU8sR0FBRyxpQkFBaUIsTUFBTSxJQUFJLEVBQUUsUUFBUSxJQUFJLE9BQU8sSUFBSTtBQUFBLElBQVcsU0FBUyxJQUFJO0FBQUEsQ0FBUTtBQUFBLE1BQ2pILENBQUM7QUFBQSxJQUNILENBQUM7QUFFRCxLQUFDLHdCQUF3QixZQUFZLGdCQUFnQixpQkFBaUIscUJBQXFCLGVBQWUsWUFBWSxFQUFFLFFBQVEsQ0FBQyxNQUFNO0FBQ3JJLFdBQUssV0FBVztBQUFBLFFBQ2QsSUFBSSxlQUFlLEVBQUUsTUFBTSxDQUFDLEVBQUUsUUFBUSxRQUFRLEdBQUc7QUFBQSxRQUNqRCxNQUFNLHFCQUFxQixDQUFDO0FBQUEsUUFDNUIsZ0JBQWdCLENBQUMsT0FBTyxHQUFHLGlCQUFpQixJQUFJLElBQUk7QUFBQSxNQUN0RCxDQUFDO0FBQUEsSUFDSCxDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRUEsV0FBVztBQUNULFNBQUssV0FBVyxRQUFRLENBQUMsTUFBTTtBQUM3QixVQUFJLEVBQUU7QUFBUyxVQUFFLFFBQVE7QUFBQSxJQUMzQixDQUFDO0FBQ0QsU0FBSyxXQUFXLE1BQU07QUFBQSxFQUN4QjtBQUFBLEVBRUEsYUFBYTtBQUNYLFNBQUssSUFBSSxVQUFVLGdCQUFnQixVQUFVLEVBQUUsUUFBUSxDQUFDLFNBQVM7QUFDL0QsWUFBTSxPQUFPLEtBQUs7QUFDbEIsVUFBSSxDQUFDO0FBQU07QUFDWCxVQUFJLEtBQUssZUFBZSxPQUFPLEtBQUssWUFBWSxhQUFhLFlBQVk7QUFDdkUsYUFBSyxZQUFZLFNBQVMsSUFBSTtBQUFBLE1BQ2hDO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUFBLEVBRUEsTUFBTSxlQUFlO0FBQ25CLFNBQUssV0FBVyxpQkFBaUIsTUFBTSxLQUFLLFNBQVMsQ0FBQztBQUFBLEVBQ3hEO0FBQUEsRUFFQSxNQUFNLGVBQWU7QUFDbkIsU0FBSyxXQUFXLE9BQU8sT0FBTyxLQUFLLFVBQVUsaUJBQWlCLEtBQUssUUFBUSxDQUFDO0FBQzVFLFVBQU0sS0FBSyxTQUFTLEtBQUssUUFBUTtBQUFBLEVBQ25DO0FBQ0Y7IiwKICAibmFtZXMiOiBbImltcG9ydF9vYnNpZGlhbiIsICJzIiwgInMiLCAiaW1wb3J0X29ic2lkaWFuIiwgImltcG9ydF9vYnNpZGlhbiIsICJpbXBvcnRfb2JzaWRpYW4zIiwgImltcG9ydF9vYnNpZGlhbiIsICJpbXBvcnRfb2JzaWRpYW41Il0KfQo=
