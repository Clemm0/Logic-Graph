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
var import_obsidian8 = require("obsidian");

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

// src/i18n.js
var import_obsidian = require("obsidian");

// src/locales.js
var NLP_GATES = {
  en: { and: "AND", or: "OR", not: "NOT", xor: "XOR", nand: "NAND", nor: "NOR", xnor: "XNOR" },
  it: { e: "AND", o: "OR", non: "NOT", "o esclusivo": "XOR", "non e": "NAND", "non o": "NOR" },
  es: { y: "AND", o: "OR", no: "NOT", "o exclusivo": "XOR" },
  fr: { et: "AND", ou: "OR", non: "NOT", "ou exclusif": "XOR" },
  de: { und: "AND", oder: "OR", nicht: "NOT", "exklusiv oder": "XOR" },
  ru: { \u0438: "AND", \u0438\u043B\u0438: "OR", \u043D\u0435: "NOT" },
  zh: { \u4E0E: "AND", \u6216: "OR", \u975E: "NOT", \u5F02\u6216: "XOR", \u548C: "AND" }
};
var LOCALES = {
  en: {
    set_desc: "Changes apply immediately to open notes. Add @help to a logic block for a full reference.",
    set_language: "Language",
    set_language_desc: "Choose the language for the plugin interface. (Logic syntax remains in English).",
    set_lang_auto: "Auto (Follow Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "Insert logic block",
    cmd_help: "Insert help block (@help)",
    cmd_template: "Insert logic block from template\u2026",
    cmd_wrap: "Wrap selection in logic block",
    cmd_natural: "Write circuit in plain language",
    cmd_gate: "Insert gate line: {0}",
    cmd_directive: "Insert directive: {0}",
    nlp_title: "Write circuit in plain language",
    nlp_desc: "Describe your circuit (e.g., 'an AND gate with inputs a and b, send it to an OR gate with c'):",
    nlp_btn: "Generate Circuit",
    nlp_err: "Could not parse: {0}",
    set_limits: "Limits",
    set_max_inputs: "Max inputs at a time",
    set_max_inputs_desc: "Circuits with more inputs show an error. 1 to {0}. Truth tables, Karnaugh maps and simplification are only available up to {1} inputs (2^n rows).",
    set_max_gates: "Max gates at a time",
    set_max_gates_desc: "1 to {0}.",
    set_max_mux: "Max MUX inputs",
    set_max_mux_desc: "The maximum number of inputs a single MUX gate can take. 2 to {0}.",
    set_display: "Display",
    set_show_table: "Show truth table automatically",
    set_show_table_desc: 'Per block you can override with "@hide table" or "@show table".',
    set_show_expr: "Show boolean expressions",
    set_show_kmap: "Show Karnaugh maps",
    set_show_kmap_desc: "2 to 6 inputs. Groups come from the Quine\u2013McCluskey result.",
    set_compact: `Collapse "don't care" rows in the truth table`,
    set_compact_desc: "Rows whose outputs do not depend on some inputs are merged and shown with X.",
    set_bubbles: "Bubble pushing view",
    set_bubbles_desc: "Draws each gate with the De Morgan symbol that makes its bubbles match the next gate.",
    set_timing: "Timing",
    set_delay: "Simulate gate delays",
    set_delay_desc: "Signals propagate through the gates one step at a time.",
    set_delay_sec: "Delay per gate (seconds)",
    set_delay_sec_desc: "0 to 30. Use -1 for a random delay between 0 and 5 seconds.",
    set_timing_view: "Timing view",
    set_timing_view_desc: "Graph = waveforms. Animation = bits travelling along the wires.",
    set_graphic: "Graphic values",
    set_hspacing: "Horizontal spacing",
    set_hspacing_desc: "Distance between gate columns (pixels or % of page width).",
    set_vspacing: "Vertical spacing (px)",
    set_vspacing_desc: "Distance between gates in the same column. 0 to 200.",
    set_exp: "Experimental: circuit reduction",
    set_exp_simplify: "Always draw a reduced circuit",
    set_exp_simplify_desc: "Off by default. Every reduced circuit is checked against the original before it is shown.",
    set_reduce_method: "Reduction method",
    set_reduce_method_desc: "Structural rewrites your actual circuit. Two-level methods rebuild from the Quine\u2013McCluskey cover.",
    set_import: "Import from image",
    set_import_installed: 'The "Logic Graph - Image Import" extension is installed. Use the command "Import circuit from image" \u2014 everything stays on your device.',
    set_import_not_installed: 'Image import is provided by the separate "Logic Graph - Image Import" extension.',
    notice_copied: "Copied to clipboard",
    notice_copy_failed: "Copy failed",
    export_save_png: "Save as PNG",
    export_save_svg: "Save as SVG",
    export_copy_png: "Copy PNG to clipboard",
    export_saved: "Saved {0}",
    export_failed: "Export failed: {0}",
    export_not_supported: "Copying images to the clipboard is not supported on this device.",
    export_image_copied: "Image copied",
    ui_copy_table: "Copy table (Markdown)",
    ui_copy_expr: "Copy expressions (LaTeX)",
    ui_copy_mermaid: "Copy diagram (Mermaid)",
    ui_steps: "Show step-by-step reduction",
    ui_circuit: "Circuit",
    ui_reduced: "Reduced",
    help_title: "Logic Graph reference",
    help_sec_gates: "Gates",
    help_sec_gates_desc: "One gate per line: (inputs) GATE (output). Up to 6 inputs per gate.",
    help_sec_syntax: "Writing circuits",
    help_sec_directives: "Directives (first lines of a block)",
    help_sec_click: "Things you can click",
    help_sec_cmd: "Commands (Ctrl/Cmd + P)",
    help_sec_set: "Settings",
    help_desc_and: "Output is 1 only when every input is 1.",
    help_desc_or: "Output is 1 when at least one input is 1.",
    help_desc_nand: "AND followed by NOT.",
    help_desc_nor: "OR followed by NOT.",
    help_desc_xor: "Output is 1 when an odd number of inputs are 1.",
    help_desc_xnor: "Output is 1 when an even number of inputs are 1.",
    help_desc_not: "Inverts its single input.",
    help_desc_buf: "Copies its single input (a buffer).",
    help_desc_mux: "Multiplexer. Selects one of the data inputs based on the selector bits.",
    help_name_several: "Several gates",
    help_desc_several: "Signals no gate drives are the inputs. Signals nothing uses are the outputs.",
    help_name_wide: "Wide gates",
    help_desc_wide: "Gates can take 2 to 6 inputs.",
    help_name_prog: "Programmable MUX",
    help_desc_prog: "Define a custom MUX using a power of 2 operations (2, 4, 8).",
    help_name_comm: "Comments",
    help_desc_comm: "Everything after # or // is ignored.",
    help_desc_help: "Shows this reference above the circuit.",
    help_desc_hide: "Hide or show: table, expr, diagram, kmap, timing.",
    help_desc_simplify: "Draws a reduced circuit and checks it is equivalent.",
    help_desc_simplify_nand: "Rebuilds the function as NAND-NAND from the minimal cover.",
    help_desc_bubbles: "Bubble pushing: gates are drawn with their De Morgan symbol.",
    help_desc_compact: "Merges truth-table rows that do not depend on some inputs.",
    help_desc_delay: "Seconds of delay per gate (0 to 30), random, or off.",
    help_desc_timing_graph: "Delays on, with the timing graph.",
    help_desc_timing_anim: "Delays on, with bits travelling along the wires.",
    help_desc_timing_both: "Graph and animation together.",
    help_name_inputs: "Input boxes",
    help_desc_inputs: "Click a box on the left to flip that input between 0 and 1.",
    help_name_rows: "Truth-table rows",
    help_desc_rows: "Click a row to set the inputs to that row.",
    help_name_kmap: "Karnaugh cells",
    help_desc_kmap: "Click a cell to set the inputs to that cell.",
    help_name_gates: "Gates in @bubbles view",
    help_desc_gates: "Click a gate to flip it between its two De Morgan symbols.",
    help_desc_export: "Save as PNG or SVG in your vault, or copy the PNG.",
    help_name_copy: "Copy buttons",
    help_desc_copy: "Copy the truth table, the expressions or the circuit.",
    help_name_cmd_insert: "Logic Graph: Insert logic block",
    help_desc_cmd_insert: "Inserts an example block.",
    help_name_cmd_template: "Logic Graph: Insert logic block from template\u2026",
    help_desc_cmd_template: "Half adder, full adder, multiplexer, etc.",
    help_name_cmd_wrap: "Logic Graph: Wrap selection in logic block",
    help_desc_cmd_wrap: "Turns the selected text into a block.",
    help_name_cmd_gate: "Logic Graph: Insert gate line / directive",
    help_desc_cmd_gate: "One command for each gate type and directive.",
    help_name_set_lim: "Limits",
    help_desc_set_lim: "Max inputs, max gates, max MUX inputs.",
    help_name_set_disp: "Display",
    help_desc_set_disp: "Show table / expressions / maps, compact table, bubble pushing.",
    help_name_set_time: "Timing",
    help_desc_set_time: "Gate delay and default timing view.",
    help_name_set_graph: "Graphic values",
    help_desc_set_graph: "Horizontal and vertical spacing.",
    help_name_set_exp: "Experimental",
    help_desc_set_exp: "Always draw a reduced circuit."
  },
  it: {
    set_desc: "Le modifiche vengono applicate immediatamente. Aggiungi @help a un blocco per il riferimento completo.",
    set_language: "Lingua",
    set_language_desc: "Scegli la lingua per l'interfaccia del plugin. (La sintassi logica rimane in inglese).",
    set_lang_auto: "Auto (Segui Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "Inserisci blocco logico",
    cmd_help: "Inserisci blocco di aiuto (@help)",
    cmd_template: "Inserisci blocco da template\u2026",
    cmd_wrap: "Avvolgi la selezione in un blocco logico",
    cmd_natural: "Scrivi circuito in linguaggio naturale",
    cmd_gate: "Inserisci riga gate: {0}",
    cmd_directive: "Inserisci direttiva: {0}",
    nlp_title: "Scrivi circuito in linguaggio naturale",
    nlp_desc: "Descrivi il tuo circuito (es. 'una porta e con input a e b, inviala a una porta o con c'):",
    nlp_btn: "Genera Circuito",
    nlp_err: "Impossibile analizzare: {0}",
    set_limits: "Limiti",
    set_max_inputs: "Max input contemporanei",
    set_max_inputs_desc: "I circuiti con pi\xF9 input mostrano un errore. Da 1 a {0}. Tabelle di verit\xE0 e mappe di Karnaugh fino a {1} input.",
    set_max_gates: "Max gate contemporanei",
    set_max_gates_desc: "Da 1 a {0}.",
    set_max_mux: "Max input MUX",
    set_max_mux_desc: "Il numero massimo di input per un gate MUX. Da 2 a {0}.",
    set_display: "Visualizzazione",
    set_show_table: "Mostra tabella di verit\xE0 automaticamente",
    set_show_table_desc: 'Per blocco puoi sovrascrivere con "@hide table" o "@show table".',
    set_show_expr: "Mostra espressioni booleane",
    set_show_kmap: "Mostra mappe di Karnaugh",
    set_show_kmap_desc: "Da 2 a 6 input. I gruppi derivano dal risultato di Quine-McCluskey.",
    set_compact: `Comprimi righe "don't care" nella tabella`,
    set_compact_desc: "Le righe i cui output non dipendono da alcuni input vengono unite e mostrate con X.",
    set_bubbles: "Vista Bubble pushing",
    set_bubbles_desc: "Disegna ogni gate con il simbolo di De Morgan per far combaciare le bolle.",
    set_timing: "Timing",
    set_delay: "Simula ritardi dei gate",
    set_delay_desc: "I segnali si propagano attraverso i gate un passo alla volta.",
    set_delay_sec: "Ritardo per gate (secondi)",
    set_delay_sec_desc: "Da 0 a 30. Usa -1 per un ritardo casuale tra 0 e 5 secondi.",
    set_timing_view: "Vista timing",
    set_timing_view_desc: "Grafico = forme d'onda. Animazione = bit che viaggiano lungo i fili.",
    set_graphic: "Valori grafici",
    set_hspacing: "Spaziatura orizzontale",
    set_hspacing_desc: "Distanza tra le colonne dei gate (pixel o % della larghezza).",
    set_vspacing: "Spaziatura verticale (px)",
    set_vspacing_desc: "Distanza tra i gate nella stessa colonna. Da 0 a 200.",
    set_exp: "Sperimentale: riduzione circuito",
    set_exp_simplify: "Disegna sempre un circuito ridotto",
    set_exp_simplify_desc: "Disattivato di default. Ogni circuito ridotto viene verificato prima di essere mostrato.",
    set_reduce_method: "Metodo di riduzione",
    set_reduce_method_desc: "Structural riscrive il circuito attuale. I metodi a due livelli ricostruiscono da Quine-McCluskey.",
    set_import: "Importa da immagine",
    set_import_installed: `L'estensione "Logic Graph - Image Import" \xE8 installata. Usa il comando "Import circuit from image".`,
    set_import_not_installed: `L'importazione da immagine \xE8 fornita dall'estensione separata "Logic Graph - Image Import".`,
    notice_copied: "Copiato negli appunti",
    notice_copy_failed: "Copia fallita",
    export_save_png: "Salva come PNG",
    export_save_svg: "Salva come SVG",
    export_copy_png: "Copia PNG negli appunti",
    export_saved: "Salvato {0}",
    export_failed: "Esportazione fallita: {0}",
    export_not_supported: "La copia delle immagini non \xE8 supportata su questo dispositivo.",
    export_image_copied: "Immagine copiata",
    ui_copy_table: "Copia tabella (Markdown)",
    ui_copy_expr: "Copia espressioni (LaTeX)",
    ui_copy_mermaid: "Copia diagramma (Mermaid)",
    ui_steps: "Mostra riduzione passo-passo",
    ui_circuit: "Circuito",
    ui_reduced: "Ridotto",
    help_title: "Riferimento Logic Graph",
    help_sec_gates: "Gate Logici",
    help_sec_gates_desc: "Un gate per riga: (input) GATE (output). Fino a 6 input per gate.",
    help_sec_syntax: "Scrivere circuiti",
    help_sec_directives: "Direttive (prime righe del blocco)",
    help_sec_click: "Cose su cui puoi cliccare",
    help_sec_cmd: "Comandi (Ctrl/Cmd + P)",
    help_sec_set: "Impostazioni",
    help_desc_and: "L'output \xE8 1 solo quando tutti gli input sono 1.",
    help_desc_or: "L'output \xE8 1 quando almeno un input \xE8 1.",
    help_desc_nand: "AND seguito da NOT.",
    help_desc_nor: "OR seguito da NOT.",
    help_desc_xor: "L'output \xE8 1 quando un numero dispari di input \xE8 1.",
    help_desc_xnor: "L'output \xE8 1 quando un numero pari di input \xE8 1.",
    help_desc_not: "Inverte il suo unico input.",
    help_desc_buf: "Copia il suo unico input (un buffer).",
    help_desc_mux: "Multiplexer. Seleziona uno degli input in base ai bit selettori.",
    help_name_several: "Diversi gate",
    help_desc_several: "I segnali non pilotati da gate sono gli input. I segnali inutilizzati sono gli output.",
    help_name_wide: "Gate larghi",
    help_desc_wide: "I gate possono avere da 2 a 6 input.",
    help_name_prog: "MUX Programmabile",
    help_desc_prog: "Definisci un MUX personalizzato usando una potenza di 2 operazioni (2, 4, 8).",
    help_name_comm: "Commenti",
    help_desc_comm: "Tutto ci\xF2 che segue # o // viene ignorato.",
    help_desc_help: "Mostra questo riferimento sopra il circuito.",
    help_desc_hide: "Nascondi o mostra: table, expr, diagram, kmap, timing.",
    help_desc_simplify: "Disegna un circuito ridotto e verifica che sia equivalente.",
    help_desc_simplify_nand: "Ricostruisce la funzione come NAND-NAND dalla copertura minima.",
    help_desc_bubbles: "Bubble pushing: i gate sono disegnati con il loro simbolo di De Morgan.",
    help_desc_compact: "Unisce le righe della tabella di verit\xE0 che non dipendono da alcuni input.",
    help_desc_delay: "Secondi di ritardo per gate (0 a 30), random, o spento.",
    help_desc_timing_graph: "Ritardi attivi, con il grafico temporale.",
    help_desc_timing_anim: "Ritardi attivi, con bit che viaggiano lungo i fili.",
    help_desc_timing_both: "Grafico e animazione insieme.",
    help_name_inputs: "Box di input",
    help_desc_inputs: "Clicca un box a sinistra per invertire quell'input tra 0 e 1.",
    help_name_rows: "Righe tabella di verit\xE0",
    help_desc_rows: "Clicca una riga per impostare gli input su quella riga.",
    help_name_kmap: "Celle Karnaugh",
    help_desc_kmap: "Clicca una cella per impostare gli input su quella cella.",
    help_name_gates: "Gate in vista @bubbles",
    help_desc_gates: "Clicca un gate per invertirlo tra i suoi due simboli di De Morgan.",
    help_desc_export: "Salva come PNG o SVG nel tuo vault, o copia il PNG.",
    help_name_copy: "Pulsanti copia",
    help_desc_copy: "Copia la tabella, le espressioni o il circuito.",
    help_name_cmd_insert: "Logic Graph: Inserisci blocco logico",
    help_desc_cmd_insert: "Inserisce un blocco di esempio.",
    help_name_cmd_template: "Logic Graph: Inserisci blocco da template\u2026",
    help_desc_cmd_template: "Half adder, full adder, multiplexer, ecc.",
    help_name_cmd_wrap: "Logic Graph: Avvolgi selezione in blocco logico",
    help_desc_cmd_wrap: "Trasforma il testo selezionato in un blocco.",
    help_name_cmd_gate: "Logic Graph: Inserisci riga gate / direttiva",
    help_desc_cmd_gate: "Un comando per ogni tipo di gate e direttiva.",
    help_name_set_lim: "Limiti",
    help_desc_set_lim: "Max input, max gate, max input MUX.",
    help_name_set_disp: "Visualizzazione",
    help_desc_set_disp: "Mostra tabella / espressioni / mappe, tabella compatta, bubble pushing.",
    help_name_set_time: "Timing",
    help_desc_set_time: "Ritardo gate e vista timing predefinita.",
    help_name_set_graph: "Valori grafici",
    help_desc_set_graph: "Spaziatura orizzontale e verticale.",
    help_name_set_exp: "Sperimentale",
    help_desc_set_exp: "Disegna sempre un circuito ridotto."
  },
  es: {
    set_desc: "Los cambios se aplican de inmediato. A\xF1ade @help a un bloque para la referencia completa.",
    set_language: "Idioma",
    set_language_desc: "Elige el idioma de la interfaz. (La sintaxis l\xF3gica permanece en ingl\xE9s).",
    set_lang_auto: "Auto (Seguir Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "Insertar bloque l\xF3gico",
    cmd_help: "Insertar bloque de ayuda (@help)",
    cmd_template: "Insertar bloque desde plantilla\u2026",
    cmd_wrap: "Envolver selecci\xF3n en bloque l\xF3gico",
    cmd_natural: "Escribir circuito en lenguaje natural",
    cmd_gate: "Insertar l\xEDnea de puerta: {0}",
    cmd_directive: "Insertar directiva: {0}",
    nlp_title: "Escribir circuito en lenguaje natural",
    nlp_desc: "Describe tu circuito (ej. 'una puerta y con entradas a y b, env\xEDala a una puerta o con c'):",
    nlp_btn: "Generar Circuito",
    nlp_err: "No se pudo analizar: {0}",
    set_limits: "L\xEDmites",
    set_max_inputs: "M\xE1ximo de entradas a la vez",
    set_max_inputs_desc: "Los circuitos con m\xE1s entradas muestran un error. 1 a {0}. Tablas de verdad y mapas de Karnaugh hasta {1} entradas.",
    set_max_gates: "M\xE1ximo de puertas a la vez",
    set_max_gates_desc: "1 a {0}.",
    set_max_mux: "M\xE1ximo de entradas MUX",
    set_max_mux_desc: "El n\xFAmero m\xE1ximo de entradas para una puerta MUX. 2 a {0}.",
    set_display: "Visualizaci\xF3n",
    set_show_table: "Mostrar tabla de verdad autom\xE1ticamente",
    set_show_table_desc: 'Por bloque puedes anular con "@hide table" o "@show table".',
    set_show_expr: "Mostrar expresiones booleanas",
    set_show_kmap: "Mostrar mapas de Karnaugh",
    set_show_kmap_desc: "2 a 6 entradas. Los grupos provienen del resultado de Quine-McCluskey.",
    set_compact: `Colapsar filas "don't care"`,
    set_compact_desc: "Las filas cuyas salidas no dependen de algunas entradas se fusionan y se muestran con X.",
    set_bubbles: "Vista Bubble pushing",
    set_bubbles_desc: "Dibuja cada puerta con el s\xEDmbolo de De Morgan para que las burbujas coincidan.",
    set_timing: "Tiempos",
    set_delay: "Simular retrasos de puertas",
    set_delay_desc: "Las se\xF1ales se propagan a trav\xE9s de las puertas paso a paso.",
    set_delay_sec: "Retraso por puerta (segundos)",
    set_delay_sec_desc: "0 a 30. Usa -1 para un retraso aleatorio entre 0 y 5 segundos.",
    set_timing_view: "Vista de tiempos",
    set_timing_view_desc: "Gr\xE1fico = formas de onda. Animaci\xF3n = bits viajando por los cables.",
    set_graphic: "Valores gr\xE1ficos",
    set_hspacing: "Espaciado horizontal",
    set_hspacing_desc: "Distancia entre columnas de puertas (p\xEDxeles o % del ancho).",
    set_vspacing: "Espaciado vertical (px)",
    set_vspacing_desc: "Distancia entre puertas en la misma columna. 0 a 200.",
    set_exp: "Experimental: reducci\xF3n de circuitos",
    set_exp_simplify: "Dibujar siempre un circuito reducido",
    set_exp_simplify_desc: "Desactivado por defecto. Cada circuito reducido se verifica antes de mostrarse.",
    set_reduce_method: "M\xE9todo de reducci\xF3n",
    set_reduce_method_desc: "Structural reescribe tu circuito actual. Los m\xE9todos de dos niveles reconstruyen desde Quine-McCluskey.",
    set_import: "Importar desde imagen",
    set_import_installed: 'La extensi\xF3n "Logic Graph - Image Import" est\xE1 instalada.',
    set_import_not_installed: "La importaci\xF3n de im\xE1genes es proporcionada por la extensi\xF3n separada.",
    notice_copied: "Copiado al portapapeles",
    notice_copy_failed: "Error al copiar",
    export_save_png: "Guardar como PNG",
    export_save_svg: "Guardar como SVG",
    export_copy_png: "Copiar PNG al portapapeles",
    export_saved: "Guardado {0}",
    export_failed: "Error de exportaci\xF3n: {0}",
    export_not_supported: "Copiar im\xE1genes no es compatible con este dispositivo.",
    export_image_copied: "Imagen copiada",
    ui_copy_table: "Copiar tabla (Markdown)",
    ui_copy_expr: "Copiar expresiones (LaTeX)",
    ui_copy_mermaid: "Copiar diagrama (Mermaid)",
    ui_steps: "Mostrar reducci\xF3n paso a paso",
    ui_circuit: "Circuito",
    ui_reduced: "Reducido",
    help_title: "Referencia de Logic Graph",
    help_sec_gates: "Puertas L\xF3gicas",
    help_sec_gates_desc: "Una puerta por l\xEDnea: (entradas) PUERTA (salida). Hasta 6 entradas.",
    help_sec_syntax: "Escribir circuitos",
    help_sec_directives: "Directivas (primeras l\xEDneas)",
    help_sec_click: "Cosas en las que puedes hacer clic",
    help_sec_cmd: "Comandos (Ctrl/Cmd + P)",
    help_sec_set: "Ajustes",
    help_desc_and: "La salida es 1 solo cuando todas las entradas son 1.",
    help_desc_or: "La salida es 1 cuando al menos una entrada es 1.",
    help_desc_nand: "AND seguido de NOT.",
    help_desc_nor: "OR seguido de NOT.",
    help_desc_xor: "La salida es 1 cuando un n\xFAmero impar de entradas es 1.",
    help_desc_xnor: "La salida es 1 cuando un n\xFAmero par de entradas es 1.",
    help_desc_not: "Invierte su \xFAnica entrada.",
    help_desc_buf: "Copia su \xFAnica entrada (un b\xFAfer).",
    help_desc_mux: "Multiplexor. Selecciona una de las entradas de datos seg\xFAn los bits selectores.",
    help_name_several: "Varias puertas",
    help_desc_several: "Las se\xF1ales que ninguna puerta controla son las entradas. Las que nadie usa son las salidas.",
    help_name_wide: "Puertas anchas",
    help_desc_wide: "Las puertas pueden tener de 2 a 6 entradas.",
    help_name_prog: "MUX Programable",
    help_desc_prog: "Define un MUX personalizado usando una potencia de 2 operaciones (2, 4, 8).",
    help_name_comm: "Comentarios",
    help_desc_comm: "Todo despu\xE9s de # o // se ignora.",
    help_desc_help: "Muestra esta referencia sobre el circuito.",
    help_desc_hide: "Ocultar o mostrar: table, expr, diagram, kmap, timing.",
    help_desc_simplify: "Dibuja un circuito reducido y verifica que sea equivalente.",
    help_desc_simplify_nand: "Reconstruye la funci\xF3n como NAND-NAND desde la cobertura m\xEDnima.",
    help_desc_bubbles: "Bubble pushing: las puertas se dibujan con su s\xEDmbolo de De Morgan.",
    help_desc_compact: "Fusiona filas de la tabla de verdad que no dependen de algunas entradas.",
    help_desc_delay: "Segundos de retraso por puerta (0 a 30), aleatorio o apagado.",
    help_desc_timing_graph: "Retrasos activados, con el gr\xE1fico de tiempos.",
    help_desc_timing_anim: "Retrasos activados, con bits viajando por los cables.",
    help_desc_timing_both: "Gr\xE1fico y animaci\xF3n juntos.",
    help_name_inputs: "Cajas de entrada",
    help_desc_inputs: "Haz clic en una caja a la izquierda para alternar esa entrada entre 0 y 1.",
    help_name_rows: "Filas de la tabla",
    help_desc_rows: "Haz clic en una fila para establecer las entradas a esa fila.",
    help_name_kmap: "Celdas de Karnaugh",
    help_desc_kmap: "Haz clic en una celda para establecer las entradas a esa celda.",
    help_name_gates: "Puertas en vista @bubbles",
    help_desc_gates: "Haz clic en una puerta para alternar entre sus dos s\xEDmbolos de De Morgan.",
    help_desc_export: "Guardar como PNG o SVG en tu b\xF3veda, o copiar el PNG.",
    help_name_copy: "Botones de copiar",
    help_desc_copy: "Copiar la tabla de verdad, las expresiones o el circuito.",
    help_name_cmd_insert: "Logic Graph: Insertar bloque l\xF3gico",
    help_desc_cmd_insert: "Inserta un bloque de ejemplo.",
    help_name_cmd_template: "Logic Graph: Insertar bloque desde plantilla\u2026",
    help_desc_cmd_template: "Semisumador, sumador completo, multiplexor, etc.",
    help_name_cmd_wrap: "Logic Graph: Envolver selecci\xF3n en bloque l\xF3gico",
    help_desc_cmd_wrap: "Convierte el texto seleccionado en un bloque.",
    help_name_cmd_gate: "Logic Graph: Insertar l\xEDnea de puerta / directiva",
    help_desc_cmd_gate: "Un comando para cada tipo de puerta y directiva.",
    help_name_set_lim: "L\xEDmites",
    help_desc_set_lim: "M\xE1x entradas, m\xE1x puertas, m\xE1x entradas MUX.",
    help_name_set_disp: "Visualizaci\xF3n",
    help_desc_set_disp: "Mostrar tabla / expresiones / mapas, tabla compacta, bubble pushing.",
    help_name_set_time: "Tiempos",
    help_desc_set_time: "Retraso de puerta y vista de tiempos predeterminada.",
    help_name_set_graph: "Valores gr\xE1ficos",
    help_desc_set_graph: "Espaciado horizontal y vertical.",
    help_name_set_exp: "Experimental",
    help_desc_set_exp: "Dibujar siempre un circuito reducido."
  },
  fr: {
    set_desc: "Les modifications s'appliquent imm\xE9diatement. Ajoutez @help \xE0 un bloc pour la r\xE9f\xE9rence compl\xE8te.",
    set_language: "Langue",
    set_language_desc: "Choisissez la langue de l'interface. (La syntaxe logique reste en anglais).",
    set_lang_auto: "Auto (Suivre Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "Ins\xE9rer un bloc logique",
    cmd_help: "Ins\xE9rer un bloc d'aide (@help)",
    cmd_template: "Ins\xE9rer un bloc depuis un mod\xE8le\u2026",
    cmd_wrap: "Envelopper la s\xE9lection dans un bloc logique",
    cmd_natural: "\xC9crire un circuit en langage naturel",
    cmd_gate: "Ins\xE9rer une ligne de porte : {0}",
    cmd_directive: "Ins\xE9rer une directive : {0}",
    nlp_title: "\xC9crire un circuit en langage naturel",
    nlp_desc: "D\xE9crivez votre circuit (ex: 'une porte et avec les entr\xE9es a et b, envoyez-la \xE0 une porte ou avec c') :",
    nlp_btn: "G\xE9n\xE9rer le circuit",
    nlp_err: "Impossible d'analyser : {0}",
    set_limits: "Limites",
    set_max_inputs: "Max d'entr\xE9es \xE0 la fois",
    set_max_inputs_desc: "Les circuits avec plus d'entr\xE9es affichent une erreur. 1 \xE0 {0}. Tableaux de v\xE9rit\xE9 jusqu'\xE0 {1} entr\xE9es.",
    set_max_gates: "Max de portes \xE0 la fois",
    set_max_gates_desc: "1 \xE0 {0}.",
    set_max_mux: "Max d'entr\xE9es MUX",
    set_max_mux_desc: "Le nombre maximum d'entr\xE9es pour une porte MUX. 2 \xE0 {0}.",
    set_display: "Affichage",
    set_show_table: "Afficher automatiquement la table de v\xE9rit\xE9",
    set_show_table_desc: 'Par bloc, vous pouvez remplacer avec "@hide table" ou "@show table".',
    set_show_expr: "Afficher les expressions bool\xE9ennes",
    set_show_kmap: "Afficher les cartes de Karnaugh",
    set_show_kmap_desc: "2 \xE0 6 entr\xE9es. Les groupes proviennent du r\xE9sultat de Quine-McCluskey.",
    set_compact: `Fusionner les lignes "don't care"`,
    set_compact_desc: "Les lignes dont les sorties ne d\xE9pendent pas de certaines entr\xE9es sont fusionn\xE9es avec X.",
    set_bubbles: "Vue Bubble pushing",
    set_bubbles_desc: "Dessine chaque porte avec le symbole de De Morgan pour que les bulles correspondent.",
    set_timing: "Timing",
    set_delay: "Simuler les d\xE9lais de porte",
    set_delay_desc: "Les signaux se propagent \xE0 travers les portes \xE9tape par \xE9tape.",
    set_delay_sec: "D\xE9lai par porte (secondes)",
    set_delay_sec_desc: "0 \xE0 30. Utilisez -1 pour un d\xE9lai al\xE9atoire entre 0 et 5 secondes.",
    set_timing_view: "Vue Timing",
    set_timing_view_desc: "Graphique = formes d'onde. Animation = bits voyageant le long des fils.",
    set_graphic: "Valeurs graphiques",
    set_hspacing: "Espacement horizontal",
    set_hspacing_desc: "Distance entre les colonnes de portes (pixels ou % de la largeur).",
    set_vspacing: "Espacement vertical (px)",
    set_vspacing_desc: "Distance entre les portes dans la m\xEAme colonne. 0 \xE0 200.",
    set_exp: "Exp\xE9rimental : r\xE9duction de circuit",
    set_exp_simplify: "Toujours dessiner un circuit r\xE9duit",
    set_exp_simplify_desc: "D\xE9sactiv\xE9 par d\xE9faut. Chaque circuit r\xE9duit est v\xE9rifi\xE9 avant d'\xEAtre affich\xE9.",
    set_reduce_method: "M\xE9thode de r\xE9duction",
    set_reduce_method_desc: "Structural r\xE9\xE9crit votre circuit actuel. Les m\xE9thodes \xE0 deux niveaux reconstruisent \xE0 partir de Quine-McCluskey.",
    set_import: "Importer depuis une image",
    set_import_installed: `L'extension "Logic Graph - Image Import" est install\xE9e.`,
    set_import_not_installed: "L'importation d'images est fournie par l'extension s\xE9par\xE9e.",
    notice_copied: "Copi\xE9 dans le presse-papiers",
    notice_copy_failed: "\xC9chec de la copie",
    export_save_png: "Enregistrer en PNG",
    export_save_svg: "Enregistrer en SVG",
    export_copy_png: "Copier le PNG",
    export_saved: "Enregistr\xE9 {0}",
    export_failed: "\xC9chec de l'exportation : {0}",
    export_not_supported: "La copie d'images n'est pas prise en charge sur cet appareil.",
    export_image_copied: "Image copi\xE9e",
    ui_copy_table: "Copier le tableau (Markdown)",
    ui_copy_expr: "Copier les expressions (LaTeX)",
    ui_copy_mermaid: "Copier le diagramme (Mermaid)",
    ui_steps: "Afficher la r\xE9duction \xE9tape par \xE9tape",
    ui_circuit: "Circuit",
    ui_reduced: "R\xE9duit",
    help_title: "R\xE9f\xE9rence Logic Graph",
    help_sec_gates: "Portes Logiques",
    help_sec_gates_desc: "Une porte par ligne : (entr\xE9es) PORTE (sortie). Jusqu'\xE0 6 entr\xE9es.",
    help_sec_syntax: "\xC9crire des circuits",
    help_sec_directives: "Directives (premi\xE8res lignes)",
    help_sec_click: "\xC9l\xE9ments cliquables",
    help_sec_cmd: "Commandes (Ctrl/Cmd + P)",
    help_sec_set: "Param\xE8tres",
    help_desc_and: "La sortie est 1 uniquement lorsque toutes les entr\xE9es sont 1.",
    help_desc_or: "La sortie est 1 lorsqu'au moins une entr\xE9e est 1.",
    help_desc_nand: "AND suivi de NOT.",
    help_desc_nor: "OR suivi de NOT.",
    help_desc_xor: "La sortie est 1 lorsqu'un nombre impair d'entr\xE9es est 1.",
    help_desc_xnor: "La sortie est 1 lorsqu'un nombre pair d'entr\xE9es est 1.",
    help_desc_not: "Inverse son unique entr\xE9e.",
    help_desc_buf: "Copie son unique entr\xE9e (un tampon).",
    help_desc_mux: "Multiplexeur. S\xE9lectionne l'une des entr\xE9es de donn\xE9es en fonction des bits de s\xE9lection.",
    help_name_several: "Plusieurs portes",
    help_desc_several: "Les signaux qu'aucune porte ne pilote sont les entr\xE9es. Les signaux que personne n'utilise sont les sorties.",
    help_name_wide: "Portes larges",
    help_desc_wide: "Les portes peuvent prendre de 2 \xE0 6 entr\xE9es.",
    help_name_prog: "MUX Programmable",
    help_desc_prog: "D\xE9finissez un MUX personnalis\xE9 en utilisant une puissance de 2 op\xE9rations (2, 4, 8).",
    help_name_comm: "Commentaires",
    help_desc_comm: "Tout ce qui suit # ou // est ignor\xE9.",
    help_desc_help: "Affiche cette r\xE9f\xE9rence au-dessus du circuit.",
    help_desc_hide: "Masquer ou afficher : table, expr, diagram, kmap, timing.",
    help_desc_simplify: "Dessine un circuit r\xE9duit et v\xE9rifie qu'il est \xE9quivalent.",
    help_desc_simplify_nand: "Reconstruit la fonction en NAND-NAND \xE0 partir de la couverture minimale.",
    help_desc_bubbles: "Bubble pushing : les portes sont dessin\xE9es avec leur symbole de De Morgan.",
    help_desc_compact: "Fusionne les lignes de la table de v\xE9rit\xE9 qui ne d\xE9pendent pas de certaines entr\xE9es.",
    help_desc_delay: "Secondes de d\xE9lai par porte (0 \xE0 30), al\xE9atoire, ou d\xE9sactiv\xE9.",
    help_desc_timing_graph: "D\xE9lais activ\xE9s, avec le graphique de synchronisation.",
    help_desc_timing_anim: "D\xE9lais activ\xE9s, avec des bits voyageant le long des fils.",
    help_desc_timing_both: "Graphique et animation ensemble.",
    help_name_inputs: "Cases d'entr\xE9e",
    help_desc_inputs: "Cliquez sur une case \xE0 gauche pour basculer cette entr\xE9e entre 0 et 1.",
    help_name_rows: "Lignes de la table de v\xE9rit\xE9",
    help_desc_rows: "Cliquez sur une ligne pour d\xE9finir les entr\xE9es sur cette ligne.",
    help_name_kmap: "Cellules de Karnaugh",
    help_desc_kmap: "Cliquez sur une cellule pour d\xE9finir les entr\xE9es sur cette cellule.",
    help_name_gates: "Portes en vue @bubbles",
    help_desc_gates: "Cliquez sur une porte pour la basculer entre ses deux symboles de De Morgan.",
    help_desc_export: "Enregistrez au format PNG ou SVG dans votre coffre, ou copiez le PNG.",
    help_name_copy: "Boutons de copie",
    help_desc_copy: "Copiez la table de v\xE9rit\xE9, les expressions ou le circuit.",
    help_name_cmd_insert: "Logic Graph : Ins\xE9rer un bloc logique",
    help_desc_cmd_insert: "Ins\xE8re un bloc d'exemple.",
    help_name_cmd_template: "Logic Graph : Ins\xE9rer un bloc depuis un mod\xE8le\u2026",
    help_desc_cmd_template: "Demi-additionneur, additionneur complet, multiplexeur, etc.",
    help_name_cmd_wrap: "Logic Graph : Envelopper la s\xE9lection dans un bloc logique",
    help_desc_cmd_wrap: "Transforme le texte s\xE9lectionn\xE9 en bloc.",
    help_name_cmd_gate: "Logic Graph : Ins\xE9rer une ligne de porte / directive",
    help_desc_cmd_gate: "Une commande pour chaque type de porte et directive.",
    help_name_set_lim: "Limites",
    help_desc_set_lim: "Max entr\xE9es, max portes, max entr\xE9es MUX.",
    help_name_set_disp: "Affichage",
    help_desc_set_disp: "Afficher table / expressions / cartes, table compacte, bubble pushing.",
    help_name_set_time: "Timing",
    help_desc_set_time: "D\xE9lai de porte et vue Timing par d\xE9faut.",
    help_name_set_graph: "Valeurs graphiques",
    help_desc_set_graph: "Espacement horizontal et vertical.",
    help_name_set_exp: "Exp\xE9rimental",
    help_desc_set_exp: "Toujours dessiner un circuit r\xE9duit."
  },
  de: {
    set_desc: "\xC4nderungen werden sofort \xFCbernommen. F\xFCgen Sie @help zu einem Block hinzu f\xFCr die vollst\xE4ndige Referenz.",
    set_language: "Sprache",
    set_language_desc: "W\xE4hlen Sie die Sprache f\xFCr die Benutzeroberfl\xE4che. (Die Logiksyntax bleibt auf Englisch).",
    set_lang_auto: "Auto (Obsidian folgen)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "Logikblock einf\xFCgen",
    cmd_help: "Hilfeblock einf\xFCgen (@help)",
    cmd_template: "Logikblock aus Vorlage einf\xFCgen\u2026",
    cmd_wrap: "Auswahl in Logikblock einbetten",
    cmd_natural: "Schaltkreis in nat\xFCrlicher Sprache schreiben",
    cmd_gate: "Gatterzeile einf\xFCgen: {0}",
    cmd_directive: "Direktive einf\xFCgen: {0}",
    nlp_title: "Schaltkreis in nat\xFCrlicher Sprache schreiben",
    nlp_desc: "Beschreiben Sie Ihren Schaltkreis (z.B. 'ein und-Gatter mit Eing\xE4ngen a und b, senden Sie es an ein oder-Gatter mit c'):",
    nlp_btn: "Schaltkreis generieren",
    nlp_err: "Konnte nicht analysiert werden: {0}",
    set_limits: "Grenzen",
    set_max_inputs: "Max. Eing\xE4nge gleichzeitig",
    set_max_inputs_desc: "Schaltkreise mit mehr Eing\xE4ngen zeigen einen Fehler. 1 bis {0}. Wahrheitstabellen bis {1} Eing\xE4nge.",
    set_max_gates: "Max. Gatter gleichzeitig",
    set_max_gates_desc: "1 bis {0}.",
    set_max_mux: "Max. MUX-Eing\xE4nge",
    set_max_mux_desc: "Die maximale Anzahl von Eing\xE4ngen f\xFCr ein MUX-Gatter. 2 bis {0}.",
    set_display: "Anzeige",
    set_show_table: "Wahrheitstabelle automatisch anzeigen",
    set_show_table_desc: 'Pro Block mit "@hide table" oder "@show table" \xFCberschreibbar.',
    set_show_expr: "Boolesche Ausdr\xFCcke anzeigen",
    set_show_kmap: "Karnaugh-Diagramme anzeigen",
    set_show_kmap_desc: "2 bis 6 Eing\xE4nge. Gruppen stammen aus dem Quine-McCluskey-Ergebnis.",
    set_compact: `"Don't care"-Zeilen zusammenklappen`,
    set_compact_desc: "Zeilen, deren Ausg\xE4nge nicht von einigen Eing\xE4ngen abh\xE4ngen, werden zusammengefasst und mit X angezeigt.",
    set_bubbles: "Bubble-Pushing-Ansicht",
    set_bubbles_desc: "Zeichnet jedes Gatter mit dem De-Morgan-Symbol.",
    set_timing: "Timing",
    set_delay: "Gatterverz\xF6gerungen simulieren",
    set_delay_desc: "Signale breiten sich schrittweise durch die Gatter aus.",
    set_delay_sec: "Verz\xF6gerung pro Gatter (Sekunden)",
    set_delay_sec_desc: "0 bis 30. Verwenden Sie -1 f\xFCr eine zuf\xE4llige Verz\xF6gerung zwischen 0 und 5 Sekunden.",
    set_timing_view: "Timing-Ansicht",
    set_timing_view_desc: "Diagramm = Wellenformen. Animation = Bits, die entlang der Dr\xE4hte reisen.",
    set_graphic: "Grafische Werte",
    set_hspacing: "Horizontaler Abstand",
    set_hspacing_desc: "Abstand zwischen Gatterspalten (Pixel oder % der Breite).",
    set_vspacing: "Vertikaler Abstand (px)",
    set_vspacing_desc: "Abstand zwischen Gattern in derselben Spalte. 0 bis 200.",
    set_exp: "Experimentell: Schaltkreisreduzierung",
    set_exp_simplify: "Immer einen reduzierten Schaltkreis zeichnen",
    set_exp_simplify_desc: "Standardm\xE4\xDFig aus. Jeder reduzierte Schaltkreis wird vor der Anzeige \xFCberpr\xFCft.",
    set_reduce_method: "Reduzierungsmethode",
    set_reduce_method_desc: "Structural schreibt Ihren aktuellen Schaltkreis um. Zweistufige Methoden bauen auf Quine-McCluskey auf.",
    set_import: "Aus Bild importieren",
    set_import_installed: 'Die Erweiterung "Logic Graph - Image Import" ist installiert.',
    set_import_not_installed: "Der Bildimport wird von der separaten Erweiterung bereitgestellt.",
    notice_copied: "In die Zwischenablage kopiert",
    notice_copy_failed: "Kopieren fehlgeschlagen",
    export_save_png: "Als PNG speichern",
    export_save_svg: "Als SVG speichern",
    export_copy_png: "PNG in die Zwischenablage kopieren",
    export_saved: "Gespeichert {0}",
    export_failed: "Export fehlgeschlagen: {0}",
    export_not_supported: "Das Kopieren von Bildern wird auf diesem Ger\xE4t nicht unterst\xFCtzt.",
    export_image_copied: "Bild kopiert",
    ui_copy_table: "Tabelle kopieren (Markdown)",
    ui_copy_expr: "Ausdr\xFCcke kopieren (LaTeX)",
    ui_copy_mermaid: "Diagramm kopieren (Mermaid)",
    ui_steps: "Schritt-f\xFCr-Schritt-Reduzierung anzeigen",
    ui_circuit: "Schaltkreis",
    ui_reduced: "Reduziert",
    help_title: "Logic Graph Referenz",
    help_sec_gates: "Gatter",
    help_sec_gates_desc: "Ein Gatter pro Zeile: (Eing\xE4nge) GATTER (Ausgang). Bis zu 6 Eing\xE4nge.",
    help_sec_syntax: "Schaltkreise schreiben",
    help_sec_directives: "Direktiven (erste Zeilen)",
    help_sec_click: "Klickbare Elemente",
    help_sec_cmd: "Befehle (Strg/Cmd + P)",
    help_sec_set: "Einstellungen",
    help_desc_and: "Die Ausgabe ist nur dann 1, wenn alle Eing\xE4nge 1 sind.",
    help_desc_or: "Die Ausgabe ist 1, wenn mindestens ein Eingang 1 ist.",
    help_desc_nand: "AND gefolgt von NOT.",
    help_desc_nor: "OR gefolgt von NOT.",
    help_desc_xor: "Die Ausgabe ist 1, wenn eine ungerade Anzahl von Eing\xE4ngen 1 ist.",
    help_desc_xnor: "Die Ausgabe ist 1, wenn eine gerade Anzahl von Eing\xE4ngen 1 ist.",
    help_desc_not: "Invertiert seinen einzigen Eingang.",
    help_desc_buf: "Kopiert seinen einzigen Eingang (ein Puffer).",
    help_desc_mux: "Multiplexer. W\xE4hlt einen der Dateneing\xE4nge basierend auf den Selektor-Bits aus.",
    help_name_several: "Mehrere Gatter",
    help_desc_several: "Signale, die von keinem Gatter gesteuert werden, sind die Eing\xE4nge. Signale, die niemand nutzt, sind die Ausg\xE4nge.",
    help_name_wide: "Breite Gatter",
    help_desc_wide: "Gatter k\xF6nnen 2 bis 6 Eing\xE4nge haben.",
    help_name_prog: "Programmierbarer MUX",
    help_desc_prog: "Definieren Sie einen benutzerdefinierten MUX mit einer Zweierpotenz von Operationen (2, 4, 8).",
    help_name_comm: "Kommentare",
    help_desc_comm: "Alles nach # oder // wird ignoriert.",
    help_desc_help: "Zeigt diese Referenz \xFCber der Schaltung an.",
    help_desc_hide: "Ausblenden oder anzeigen: table, expr, diagram, kmap, timing.",
    help_desc_simplify: "Zeichnet eine reduzierte Schaltung und pr\xFCft, ob sie \xE4quivalent ist.",
    help_desc_simplify_nand: "Rekonstruiert die Funktion als NAND-NAND aus der minimalen \xDCberdeckung.",
    help_desc_bubbles: "Bubble-Pushing: Gatter werden mit ihrem De-Morgan-Symbol gezeichnet.",
    help_desc_compact: "Fasst Zeilen der Wahrheitstabelle zusammen, die nicht von einigen Eing\xE4ngen abh\xE4ngen.",
    help_desc_delay: "Verz\xF6gerung in Sekunden pro Gatter (0 bis 30), zuf\xE4llig oder aus.",
    help_desc_timing_graph: "Verz\xF6gerungen an, mit dem Timing-Diagramm.",
    help_desc_timing_anim: "Verz\xF6gerungen an, mit Bits, die entlang der Dr\xE4hte reisen.",
    help_desc_timing_both: "Diagramm und Animation zusammen.",
    help_name_inputs: "Eingabefelder",
    help_desc_inputs: "Klicken Sie auf ein Feld links, um diesen Eingang zwischen 0 und 1 umzuschalten.",
    help_name_rows: "Wahrheitstabellen-Zeilen",
    help_desc_rows: "Klicken Sie auf eine Zeile, um die Eing\xE4nge auf diese Zeile zu setzen.",
    help_name_kmap: "Karnaugh-Zellen",
    help_desc_kmap: "Klicken Sie auf eine Zelle, um die Eing\xE4nge auf diese Zelle zu setzen.",
    help_name_gates: "Gatter in @bubbles-Ansicht",
    help_desc_gates: "Klicken Sie auf ein Gatter, um es zwischen seinen beiden De-Morgan-Symbolen umzuschalten.",
    help_desc_export: "Als PNG oder SVG im Vault speichern oder das PNG kopieren.",
    help_name_copy: "Kopier-Schaltfl\xE4chen",
    help_desc_copy: "Kopieren Sie die Wahrheitstabelle, die Ausdr\xFCcke oder die Schaltung.",
    help_name_cmd_insert: "Logic Graph: Logikblock einf\xFCgen",
    help_desc_cmd_insert: "F\xFCgt einen Beispielblock ein.",
    help_name_cmd_template: "Logic Graph: Logikblock aus Vorlage einf\xFCgen\u2026",
    help_desc_cmd_template: "Halbaddierer, Volladdierer, Multiplexer, etc.",
    help_name_cmd_wrap: "Logic Graph: Auswahl in Logikblock einbetten",
    help_desc_cmd_wrap: "Wandelt den ausgew\xE4hlten Text in einen Block um.",
    help_name_cmd_gate: "Logic Graph: Gatterzeile / Direktive einf\xFCgen",
    help_desc_cmd_gate: "Ein Befehl f\xFCr jeden Gattertyp und jede Direktive.",
    help_name_set_lim: "Grenzen",
    help_desc_set_lim: "Max. Eing\xE4nge, max. Gatter, max. MUX-Eing\xE4nge.",
    help_name_set_disp: "Anzeige",
    help_desc_set_disp: "Tabelle / Ausdr\xFCcke / Diagramme anzeigen, kompakte Tabelle, Bubble-Pushing.",
    help_name_set_time: "Timing",
    help_desc_set_time: "Gatterverz\xF6gerung und Standard-Timing-Ansicht.",
    help_name_set_graph: "Grafische Werte",
    help_desc_set_graph: "Horizontaler und vertikaler Abstand.",
    help_name_set_exp: "Experimentell",
    help_desc_set_exp: "Immer eine reduzierte Schaltung zeichnen."
  },
  ru: {
    set_desc: "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043F\u0440\u0438\u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F \u0441\u0440\u0430\u0437\u0443. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 @help \u0432 \u0431\u043B\u043E\u043A \u0434\u043B\u044F \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u044F \u043F\u043E\u043B\u043D\u043E\u0439 \u0441\u043F\u0440\u0430\u0432\u043A\u0438.",
    set_language: "\u042F\u0437\u044B\u043A",
    set_language_desc: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u044F\u0437\u044B\u043A \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430. (\u041B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0441\u0438\u043D\u0442\u0430\u043A\u0441\u0438\u0441 \u043E\u0441\u0442\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u043E\u043C).",
    set_lang_auto: "\u0410\u0432\u0442\u043E (\u043A\u0430\u043A \u0432 Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u043B\u043E\u043A",
    cmd_help: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A \u0441\u043F\u0440\u0430\u0432\u043A\u0438 (@help)",
    cmd_template: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A \u0438\u0437 \u0448\u0430\u0431\u043B\u043E\u043D\u0430\u2026",
    cmd_wrap: "\u041E\u0431\u0435\u0440\u043D\u0443\u0442\u044C \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435 \u0432 \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u043B\u043E\u043A",
    cmd_natural: "\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0441\u0445\u0435\u043C\u0443 \u043D\u0430 \u0435\u0441\u0442\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u043C \u044F\u0437\u044B\u043A\u0435",
    cmd_gate: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443 \u0432\u0435\u043D\u0442\u0438\u043B\u044F: {0}",
    cmd_directive: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0434\u0438\u0440\u0435\u043A\u0442\u0438\u0432\u0443: {0}",
    nlp_title: "\u041D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0441\u0445\u0435\u043C\u0443 \u043D\u0430 \u0435\u0441\u0442\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u043C \u044F\u0437\u044B\u043A\u0435",
    nlp_desc: "\u041E\u043F\u0438\u0448\u0438\u0442\u0435 \u0432\u0430\u0448\u0443 \u0441\u0445\u0435\u043C\u0443 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, '\u0432\u0435\u043D\u0442\u0438\u043B\u044C \u0438 \u0441 \u0432\u0445\u043E\u0434\u0430\u043C\u0438 a \u0438 b, \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0435\u0433\u043E \u043D\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044C \u0438\u043B\u0438 \u0441 c'):",
    nlp_btn: "\u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0445\u0435\u043C\u0443",
    nlp_err: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0440\u0430\u0437\u043E\u0431\u0440\u0430\u0442\u044C: {0}",
    set_limits: "\u041B\u0438\u043C\u0438\u0442\u044B",
    set_max_inputs: "\u041C\u0430\u043A\u0441. \u0432\u0445\u043E\u0434\u043E\u0432 \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E",
    set_max_inputs_desc: "\u0421\u0445\u0435\u043C\u044B \u0441 \u0431\u043E\u043B\u044C\u0448\u0438\u043C \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u043C \u0432\u0445\u043E\u0434\u043E\u0432 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u043E\u0448\u0438\u0431\u043A\u0443. \u041E\u0442 1 \u0434\u043E {0}. \u0422\u0430\u0431\u043B\u0438\u0446\u044B \u0438\u0441\u0442\u0438\u043D\u043D\u043E\u0441\u0442\u0438 \u0434\u043E {1} \u0432\u0445\u043E\u0434\u043E\u0432.",
    set_max_gates: "\u041C\u0430\u043A\u0441. \u0432\u0435\u043D\u0442\u0438\u043B\u0435\u0439 \u043E\u0434\u043D\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E",
    set_max_gates_desc: "\u041E\u0442 1 \u0434\u043E {0}.",
    set_max_mux: "\u041C\u0430\u043A\u0441. \u0432\u0445\u043E\u0434\u043E\u0432 MUX",
    set_max_mux_desc: "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0445\u043E\u0434\u043E\u0432 \u0434\u043B\u044F \u0432\u0435\u043D\u0442\u0438\u043B\u044F MUX. \u041E\u0442 2 \u0434\u043E {0}.",
    set_display: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435",
    set_show_table: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u0443 \u0438\u0441\u0442\u0438\u043D\u043D\u043E\u0441\u0442\u0438",
    set_show_table_desc: '\u0414\u043B\u044F \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0431\u043B\u043E\u043A\u0430 \u043C\u043E\u0436\u043D\u043E \u043F\u0435\u0440\u0435\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u044C \u0441 \u043F\u043E\u043C\u043E\u0449\u044C\u044E "@hide table" \u0438\u043B\u0438 "@show table".',
    set_show_expr: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F",
    set_show_kmap: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u044B \u041A\u0430\u0440\u043D\u043E",
    set_show_kmap_desc: "\u041E\u0442 2 \u0434\u043E 6 \u0432\u0445\u043E\u0434\u043E\u0432. \u0413\u0440\u0443\u043F\u043F\u044B \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u044B \u0438\u0437 \u043C\u0435\u0442\u043E\u0434\u0430 \u041A\u0443\u0430\u0439\u043D\u0430-\u041C\u0430\u043A\u041A\u043B\u0430\u0441\u043A\u0438.",
    set_compact: '\u0421\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0438 "\u0431\u0435\u0437\u0440\u0430\u0437\u043B\u0438\u0447\u043D\u043E\u0433\u043E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F"',
    set_compact_desc: "\u0421\u0442\u0440\u043E\u043A\u0438, \u0432\u044B\u0445\u043E\u0434\u044B \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u043D\u0435 \u0437\u0430\u0432\u0438\u0441\u044F\u0442 \u043E\u0442 \u043D\u0435\u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u0432\u0445\u043E\u0434\u043E\u0432, \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u044E\u0442\u0441\u044F \u0438 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u044E\u0442\u0441\u044F \u0441 X.",
    set_bubbles: "\u0420\u0435\u0436\u0438\u043C \u043F\u0440\u043E\u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u043F\u0443\u0437\u044B\u0440\u044C\u043A\u043E\u0432",
    set_bubbles_desc: "\u0420\u0438\u0441\u0443\u0435\u0442 \u043A\u0430\u0436\u0434\u044B\u0439 \u0432\u0435\u043D\u0442\u0438\u043B\u044C \u0441 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u043C \u0414\u0435 \u041C\u043E\u0440\u0433\u0430\u043D\u0430.",
    set_timing: "\u0422\u0430\u0439\u043C\u0438\u043D\u0433",
    set_delay: "\u0418\u043C\u0438\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0437\u0430\u0434\u0435\u0440\u0436\u043A\u0438 \u0432\u0435\u043D\u0442\u0438\u043B\u0435\u0439",
    set_delay_desc: "\u0421\u0438\u0433\u043D\u0430\u043B\u044B \u0440\u0430\u0441\u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \u0432\u0435\u043D\u0442\u0438\u043B\u0438 \u0448\u0430\u0433 \u0437\u0430 \u0448\u0430\u0433\u043E\u043C.",
    set_delay_sec: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u043D\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044C (\u0441\u0435\u043A\u0443\u043D\u0434\u044B)",
    set_delay_sec_desc: "\u041E\u0442 0 \u0434\u043E 30. \u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 -1 \u0434\u043B\u044F \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0439 \u0437\u0430\u0434\u0435\u0440\u0436\u043A\u0438 \u043E\u0442 0 \u0434\u043E 5 \u0441\u0435\u043A\u0443\u043D\u0434.",
    set_timing_view: "\u0412\u0438\u0434 \u0442\u0430\u0439\u043C\u0438\u043D\u0433\u0430",
    set_timing_view_desc: "\u0413\u0440\u0430\u0444\u0438\u043A = \u043E\u0441\u0446\u0438\u043B\u043B\u043E\u0433\u0440\u0430\u043C\u043C\u044B. \u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F = \u0431\u0438\u0442\u044B, \u0434\u0432\u0438\u0436\u0443\u0449\u0438\u0435\u0441\u044F \u043F\u043E \u043F\u0440\u043E\u0432\u043E\u0434\u0430\u043C.",
    set_graphic: "\u0413\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    set_hspacing: "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B",
    set_hspacing_desc: "\u0420\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043C\u0435\u0436\u0434\u0443 \u0441\u0442\u043E\u043B\u0431\u0446\u0430\u043C\u0438 \u0432\u0435\u043D\u0442\u0438\u043B\u0435\u0439 (\u043F\u0438\u043A\u0441\u0435\u043B\u0438 \u0438\u043B\u0438 % \u0448\u0438\u0440\u0438\u043D\u044B).",
    set_vspacing: "\u0412\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B (px)",
    set_vspacing_desc: "\u0420\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043C\u0435\u0436\u0434\u0443 \u0432\u0435\u043D\u0442\u0438\u043B\u044F\u043C\u0438 \u0432 \u043E\u0434\u043D\u043E\u043C \u0441\u0442\u043E\u043B\u0431\u0446\u0435. \u041E\u0442 0 \u0434\u043E 200.",
    set_exp: "\u042D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442\u0430\u043B\u044C\u043D\u043E: \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0441\u0445\u0435\u043C\u044B",
    set_exp_simplify: "\u0412\u0441\u0435\u0433\u0434\u0430 \u0440\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u043D\u0443\u044E \u0441\u0445\u0435\u043C\u0443",
    set_exp_simplify_desc: "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E. \u041A\u0430\u0436\u0434\u0430\u044F \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u043D\u0430\u044F \u0441\u0445\u0435\u043C\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442\u0441\u044F \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435\u043C.",
    set_reduce_method: "\u041C\u0435\u0442\u043E\u0434 \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u0438\u044F",
    set_reduce_method_desc: "Structural \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442 \u0432\u0430\u0448\u0443 \u0442\u0435\u043A\u0443\u0449\u0443\u044E \u0441\u0445\u0435\u043C\u0443. \u0414\u0432\u0443\u0445\u0443\u0440\u043E\u0432\u043D\u0435\u0432\u044B\u0435 \u043C\u0435\u0442\u043E\u0434\u044B \u043F\u0435\u0440\u0435\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u044E\u0442 \u043D\u0430 \u043E\u0441\u043D\u043E\u0432\u0435 \u041A\u0443\u0430\u0439\u043D\u0430-\u041C\u0430\u043A\u041A\u043B\u0430\u0441\u043A\u0438.",
    set_import: "\u0418\u043C\u043F\u043E\u0440\u0442 \u0438\u0437 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F",
    set_import_installed: '\u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435 "Logic Graph - Image Import" \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E.',
    set_import_not_installed: "\u0418\u043C\u043F\u043E\u0440\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u043C \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435\u043C.",
    notice_copied: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430",
    notice_copy_failed: "\u041E\u0448\u0438\u0431\u043A\u0430 \u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F",
    export_save_png: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u0430\u043A PNG",
    export_save_svg: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u0430\u043A SVG",
    export_copy_png: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C PNG \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430",
    export_saved: "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E {0}",
    export_failed: "\u041E\u0448\u0438\u0431\u043A\u0430 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0430: {0}",
    export_not_supported: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0439 \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u044D\u0442\u043E\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435.",
    export_image_copied: "\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E",
    ui_copy_table: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u0443 (Markdown)",
    ui_copy_expr: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F (LaTeX)",
    ui_copy_mermaid: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0434\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0443 (Mermaid)",
    ui_steps: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u043E\u0448\u0430\u0433\u043E\u0432\u043E\u0435 \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u0438\u0435",
    ui_circuit: "\u0421\u0445\u0435\u043C\u0430",
    ui_reduced: "\u0421\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u043E",
    help_title: "\u0421\u043F\u0440\u0430\u0432\u043A\u0430 Logic Graph",
    help_sec_gates: "\u0412\u0435\u043D\u0442\u0438\u043B\u0438",
    help_sec_gates_desc: "\u041E\u0434\u0438\u043D \u0432\u0435\u043D\u0442\u0438\u043B\u044C \u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0443: (\u0432\u0445\u043E\u0434\u044B) \u0412\u0415\u041D\u0422\u0418\u041B\u042C (\u0432\u044B\u0445\u043E\u0434). \u0414\u043E 6 \u0432\u0445\u043E\u0434\u043E\u0432.",
    help_sec_syntax: "\u041D\u0430\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0441\u0445\u0435\u043C",
    help_sec_directives: "\u0414\u0438\u0440\u0435\u043A\u0442\u0438\u0432\u044B (\u043F\u0435\u0440\u0432\u044B\u0435 \u0441\u0442\u0440\u043E\u043A\u0438)",
    help_sec_click: "\u0418\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u044B",
    help_sec_cmd: "\u041A\u043E\u043C\u0430\u043D\u0434\u044B (Ctrl/Cmd + P)",
    help_sec_set: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438",
    help_desc_and: "\u0412\u044B\u0445\u043E\u0434 \u0440\u0430\u0432\u0435\u043D 1, \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0441\u043B\u0438 \u0432\u0441\u0435 \u0432\u0445\u043E\u0434\u044B \u0440\u0430\u0432\u043D\u044B 1.",
    help_desc_or: "\u0412\u044B\u0445\u043E\u0434 \u0440\u0430\u0432\u0435\u043D 1, \u0435\u0441\u043B\u0438 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u0438\u043D \u0432\u0445\u043E\u0434 \u0440\u0430\u0432\u0435\u043D 1.",
    help_desc_nand: "AND, \u0437\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u043C \u0441\u043B\u0435\u0434\u0443\u0435\u0442 NOT.",
    help_desc_nor: "OR, \u0437\u0430 \u043A\u043E\u0442\u043E\u0440\u044B\u043C \u0441\u043B\u0435\u0434\u0443\u0435\u0442 NOT.",
    help_desc_xor: "\u0412\u044B\u0445\u043E\u0434 \u0440\u0430\u0432\u0435\u043D 1, \u0435\u0441\u043B\u0438 \u043D\u0435\u0447\u0435\u0442\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0445\u043E\u0434\u043E\u0432 \u0440\u0430\u0432\u043D\u043E 1.",
    help_desc_xnor: "\u0412\u044B\u0445\u043E\u0434 \u0440\u0430\u0432\u0435\u043D 1, \u0435\u0441\u043B\u0438 \u0447\u0435\u0442\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0445\u043E\u0434\u043E\u0432 \u0440\u0430\u0432\u043D\u043E 1.",
    help_desc_not: "\u0418\u043D\u0432\u0435\u0440\u0442\u0438\u0440\u0443\u0435\u0442 \u0441\u0432\u043E\u0439 \u0435\u0434\u0438\u043D\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0432\u0445\u043E\u0434.",
    help_desc_buf: "\u041A\u043E\u043F\u0438\u0440\u0443\u0435\u0442 \u0441\u0432\u043E\u0439 \u0435\u0434\u0438\u043D\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0432\u0445\u043E\u0434 (\u0431\u0443\u0444\u0435\u0440).",
    help_desc_mux: "\u041C\u0443\u043B\u044C\u0442\u0438\u043F\u043B\u0435\u043A\u0441\u043E\u0440. \u0412\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u043E\u0434\u0438\u043D \u0438\u0437 \u0432\u0445\u043E\u0434\u043E\u0432 \u0434\u0430\u043D\u043D\u044B\u0445 \u043D\u0430 \u043E\u0441\u043D\u043E\u0432\u0435 \u0441\u0435\u043B\u0435\u043A\u0442\u043E\u0440\u043D\u044B\u0445 \u0431\u0438\u0442\u043E\u0432.",
    help_name_several: "\u041D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0432\u0435\u043D\u0442\u0438\u043B\u0435\u0439",
    help_desc_several: "\u0421\u0438\u0433\u043D\u0430\u043B\u044B, \u043A\u043E\u0442\u043E\u0440\u044B\u043C\u0438 \u043D\u0435 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u0432\u0435\u043D\u0442\u0438\u043B\u044C, \u044F\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u0432\u0445\u043E\u0434\u0430\u043C\u0438. \u041D\u0435\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u043C\u044B\u0435 \u0441\u0438\u0433\u043D\u0430\u043B\u044B \u2014 \u0432\u044B\u0445\u043E\u0434\u044B.",
    help_name_wide: "\u0428\u0438\u0440\u043E\u043A\u0438\u0435 \u0432\u0435\u043D\u0442\u0438\u043B\u0438",
    help_desc_wide: "\u0412\u0435\u043D\u0442\u0438\u043B\u0438 \u043C\u043E\u0433\u0443\u0442 \u0438\u043C\u0435\u0442\u044C \u043E\u0442 2 \u0434\u043E 6 \u0432\u0445\u043E\u0434\u043E\u0432.",
    help_name_prog: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0438\u0440\u0443\u0435\u043C\u044B\u0439 MUX",
    help_desc_prog: "\u041E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 MUX, \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044F \u0441\u0442\u0435\u043F\u0435\u043D\u044C \u0434\u0432\u043E\u0439\u043A\u0438 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u0439 (2, 4, 8).",
    help_name_comm: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438",
    help_desc_comm: "\u0412\u0441\u0435, \u0447\u0442\u043E \u043F\u043E\u0441\u043B\u0435 # \u0438\u043B\u0438 //, \u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0435\u0442\u0441\u044F.",
    help_desc_help: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u044D\u0442\u0443 \u0441\u043F\u0440\u0430\u0432\u043A\u0443 \u043D\u0430\u0434 \u0441\u0445\u0435\u043C\u043E\u0439.",
    help_desc_hide: "\u0421\u043A\u0440\u044B\u0442\u044C \u0438\u043B\u0438 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u044C: table, expr, diagram, kmap, timing.",
    help_desc_simplify: "\u0420\u0438\u0441\u0443\u0435\u0442 \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u043D\u0443\u044E \u0441\u0445\u0435\u043C\u0443 \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442 \u0435\u0435 \u044D\u043A\u0432\u0438\u0432\u0430\u043B\u0435\u043D\u0442\u043D\u043E\u0441\u0442\u044C.",
    help_desc_simplify_nand: "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u0430\u0432\u043B\u0438\u0432\u0430\u0435\u0442 \u0444\u0443\u043D\u043A\u0446\u0438\u044E \u043A\u0430\u043A NAND-NAND \u0438\u0437 \u043C\u0438\u043D\u0438\u043C\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043F\u043E\u043A\u0440\u044B\u0442\u0438\u044F.",
    help_desc_bubbles: "\u041F\u0440\u043E\u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u043F\u0443\u0437\u044B\u0440\u044C\u043A\u043E\u0432: \u0432\u0435\u043D\u0442\u0438\u043B\u0438 \u0440\u0438\u0441\u0443\u044E\u0442\u0441\u044F \u0441 \u0438\u0445 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u043C \u0414\u0435 \u041C\u043E\u0440\u0433\u0430\u043D\u0430.",
    help_desc_compact: "\u041E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u0435\u0442 \u0441\u0442\u0440\u043E\u043A\u0438 \u0442\u0430\u0431\u043B\u0438\u0446\u044B \u0438\u0441\u0442\u0438\u043D\u043D\u043E\u0441\u0442\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043D\u0435 \u0437\u0430\u0432\u0438\u0441\u044F\u0442 \u043E\u0442 \u043D\u0435\u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u0432\u0445\u043E\u0434\u043E\u0432.",
    help_desc_delay: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u0432 \u0441\u0435\u043A\u0443\u043D\u0434\u0430\u0445 \u043D\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044C (\u043E\u0442 0 \u0434\u043E 30), \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u0430\u044F \u0438\u043B\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430.",
    help_desc_timing_graph: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u044B, \u0441 \u0433\u0440\u0430\u0444\u0438\u043A\u043E\u043C \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u0438.",
    help_desc_timing_anim: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0438 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u044B, \u0441 \u0431\u0438\u0442\u0430\u043C\u0438, \u0434\u0432\u0438\u0436\u0443\u0449\u0438\u043C\u0438\u0441\u044F \u043F\u043E \u043F\u0440\u043E\u0432\u043E\u0434\u0430\u043C.",
    help_desc_timing_both: "\u0413\u0440\u0430\u0444\u0438\u043A \u0438 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u044F \u0432\u043C\u0435\u0441\u0442\u0435.",
    help_name_inputs: "\u041F\u043E\u043B\u044F \u0432\u0432\u043E\u0434\u0430",
    help_desc_inputs: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043D\u0430 \u043F\u043E\u043B\u0435 \u0441\u043B\u0435\u0432\u0430, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u0442\u043E\u0442 \u0432\u0445\u043E\u0434 \u043C\u0435\u0436\u0434\u0443 0 \u0438 1.",
    help_name_rows: "\u0421\u0442\u0440\u043E\u043A\u0438 \u0442\u0430\u0431\u043B\u0438\u0446\u044B \u0438\u0441\u0442\u0438\u043D\u043D\u043E\u0441\u0442\u0438",
    help_desc_rows: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0443, \u0447\u0442\u043E\u0431\u044B \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0445\u043E\u0434\u044B \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438.",
    help_name_kmap: "\u042F\u0447\u0435\u0439\u043A\u0438 \u043A\u0430\u0440\u0442\u044B \u041A\u0430\u0440\u043D\u043E",
    help_desc_kmap: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043D\u0430 \u044F\u0447\u0435\u0439\u043A\u0443, \u0447\u0442\u043E\u0431\u044B \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0445\u043E\u0434\u044B \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u044F\u0447\u0435\u0439\u043A\u0438.",
    help_name_gates: "\u0412\u0435\u043D\u0442\u0438\u043B\u0438 \u0432 \u0440\u0435\u0436\u0438\u043C\u0435 @bubbles",
    help_desc_gates: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043D\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044C, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0435\u0433\u043E \u043C\u0435\u0436\u0434\u0443 \u0434\u0432\u0443\u043C\u044F \u0441\u0438\u043C\u0432\u043E\u043B\u0430\u043C\u0438 \u0414\u0435 \u041C\u043E\u0440\u0433\u0430\u043D\u0430.",
    help_desc_export: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u0430\u043A PNG \u0438\u043B\u0438 SVG \u0432 \u0432\u0430\u0448\u0435 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435, \u0438\u043B\u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C PNG.",
    help_name_copy: "\u041A\u043D\u043E\u043F\u043A\u0438 \u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F",
    help_desc_copy: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u0443 \u0438\u0441\u0442\u0438\u043D\u043D\u043E\u0441\u0442\u0438, \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0438\u043B\u0438 \u0441\u0445\u0435\u043C\u0443.",
    help_name_cmd_insert: "Logic Graph: \u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u043B\u043E\u043A",
    help_desc_cmd_insert: "\u0412\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u043F\u0440\u0438\u043C\u0435\u0440 \u0431\u043B\u043E\u043A\u0430.",
    help_name_cmd_template: "Logic Graph: \u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A \u0438\u0437 \u0448\u0430\u0431\u043B\u043E\u043D\u0430\u2026",
    help_desc_cmd_template: "\u041F\u043E\u043B\u0443\u0441\u0443\u043C\u043C\u0430\u0442\u043E\u0440, \u043F\u043E\u043B\u043D\u044B\u0439 \u0441\u0443\u043C\u043C\u0430\u0442\u043E\u0440, \u043C\u0443\u043B\u044C\u0442\u0438\u043F\u043B\u0435\u043A\u0441\u043E\u0440 \u0438 \u0442.\u0434.",
    help_name_cmd_wrap: "Logic Graph: \u041E\u0431\u0435\u0440\u043D\u0443\u0442\u044C \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435 \u0432 \u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u043B\u043E\u043A",
    help_desc_cmd_wrap: "\u041F\u0440\u0435\u0432\u0440\u0430\u0449\u0430\u0435\u0442 \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439 \u0442\u0435\u043A\u0441\u0442 \u0432 \u0431\u043B\u043E\u043A.",
    help_name_cmd_gate: "Logic Graph: \u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0440\u043E\u043A\u0443 \u0432\u0435\u043D\u0442\u0438\u043B\u044F / \u0434\u0438\u0440\u0435\u043A\u0442\u0438\u0432\u0443",
    help_desc_cmd_gate: "\u041E\u0434\u043D\u0430 \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u0434\u043B\u044F \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0442\u0438\u043F\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044F \u0438 \u0434\u0438\u0440\u0435\u043A\u0442\u0438\u0432\u044B.",
    help_name_set_lim: "\u041B\u0438\u043C\u0438\u0442\u044B",
    help_desc_set_lim: "\u041C\u0430\u043A\u0441. \u0432\u0445\u043E\u0434\u043E\u0432, \u043C\u0430\u043A\u0441. \u0432\u0435\u043D\u0442\u0438\u043B\u0435\u0439, \u043C\u0430\u043A\u0441. \u0432\u0445\u043E\u0434\u043E\u0432 MUX.",
    help_name_set_disp: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435",
    help_desc_set_disp: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u0443 / \u0432\u044B\u0440\u0430\u0436\u0435\u043D\u0438\u044F / \u043A\u0430\u0440\u0442\u044B, \u043A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u0443\u044E \u0442\u0430\u0431\u043B\u0438\u0446\u0443, \u043F\u0440\u043E\u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u043F\u0443\u0437\u044B\u0440\u044C\u043A\u043E\u0432.",
    help_name_set_time: "\u0422\u0430\u0439\u043C\u0438\u043D\u0433",
    help_desc_set_time: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u0432\u0435\u043D\u0442\u0438\u043B\u044F \u0438 \u0432\u0438\u0434 \u0442\u0430\u0439\u043C\u0438\u043D\u0433\u0430 \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E.",
    help_name_set_graph: "\u0413\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F",
    help_desc_set_graph: "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0438 \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B.",
    help_name_set_exp: "\u042D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442\u0430\u043B\u044C\u043D\u043E",
    help_desc_set_exp: "\u0412\u0441\u0435\u0433\u0434\u0430 \u0440\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u0441\u043E\u043A\u0440\u0430\u0449\u0435\u043D\u043D\u0443\u044E \u0441\u0445\u0435\u043C\u0443."
  },
  zh: {
    set_desc: "\u66F4\u6539\u7ACB\u5373\u5E94\u7528\u4E8E\u6253\u5F00\u7684\u7B14\u8BB0\u3002\u5411\u903B\u8F91\u5757\u6DFB\u52A0 @help \u4EE5\u83B7\u53D6\u5B8C\u6574\u53C2\u8003\u3002",
    set_language: "\u8BED\u8A00",
    set_language_desc: "\u9009\u62E9\u63D2\u4EF6\u754C\u9762\u7684\u8BED\u8A00\u3002\uFF08\u903B\u8F91\u8BED\u6CD5\u4FDD\u6301\u82F1\u6587\uFF09\u3002",
    set_lang_auto: "\u81EA\u52A8 (\u8DDF\u968F Obsidian)",
    set_lang_en: "English",
    set_lang_it: "Italiano",
    set_lang_es: "Espa\xF1ol",
    set_lang_fr: "Fran\xE7ais",
    set_lang_de: "Deutsch",
    set_lang_ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    set_lang_zh: "\u4E2D\u6587",
    cmd_insert: "\u63D2\u5165\u903B\u8F91\u5757",
    cmd_help: "\u63D2\u5165\u5E2E\u52A9\u5757 (@help)",
    cmd_template: "\u4ECE\u6A21\u677F\u63D2\u5165\u903B\u8F91\u5757\u2026",
    cmd_wrap: "\u5C06\u9009\u4E2D\u6587\u672C\u5305\u88F9\u5728\u903B\u8F91\u5757\u4E2D",
    cmd_natural: "\u7528\u81EA\u7136\u8BED\u8A00\u7F16\u5199\u7535\u8DEF",
    cmd_gate: "\u63D2\u5165\u95E8\u7535\u8DEF\u884C: {0}",
    cmd_directive: "\u63D2\u5165\u6307\u4EE4: {0}",
    nlp_title: "\u7528\u81EA\u7136\u8BED\u8A00\u7F16\u5199\u7535\u8DEF",
    nlp_desc: "\u63CF\u8FF0\u60A8\u7684\u7535\u8DEF (\u4F8B\u5982 '\u4E00\u4E2A\u5177\u6709\u8F93\u5165a\u548Cb\u7684\u4E0E\u95E8\uFF0C\u5C06\u5176\u53D1\u9001\u5230\u5177\u6709c\u7684\u6216\u95E8'):",
    nlp_btn: "\u751F\u6210\u7535\u8DEF",
    nlp_err: "\u65E0\u6CD5\u89E3\u6790: {0}",
    set_limits: "\u9650\u5236",
    set_max_inputs: "\u540C\u65F6\u6700\u5927\u8F93\u5165\u6570",
    set_max_inputs_desc: "\u8F93\u5165\u66F4\u591A\u7684\u7535\u8DEF\u4F1A\u663E\u793A\u9519\u8BEF\u30021 \u5230 {0}\u3002\u771F\u503C\u8868\u6700\u591A\u652F\u6301 {1} \u4E2A\u8F93\u5165\u3002",
    set_max_gates: "\u540C\u65F6\u6700\u5927\u95E8\u7535\u8DEF\u6570",
    set_max_gates_desc: "1 \u5230 {0}\u3002",
    set_max_mux: "\u6700\u5927MUX\u8F93\u5165\u6570",
    set_max_mux_desc: "\u5355\u4E2AMUX\u95E8\u7535\u8DEF\u53EF\u4EE5\u63A5\u53D7\u7684\u6700\u5927\u8F93\u5165\u6570\u30022 \u5230 {0}\u3002",
    set_display: "\u663E\u793A",
    set_show_table: "\u81EA\u52A8\u663E\u793A\u771F\u503C\u8868",
    set_show_table_desc: '\u6BCF\u4E2A\u5757\u53EF\u4EE5\u4F7F\u7528 "@hide table" \u6216 "@show table" \u8986\u76D6\u3002',
    set_show_expr: "\u663E\u793A\u5E03\u5C14\u8868\u8FBE\u5F0F",
    set_show_kmap: "\u663E\u793A\u5361\u8BFA\u56FE",
    set_show_kmap_desc: "2 \u5230 6 \u4E2A\u8F93\u5165\u3002\u5206\u7EC4\u6765\u81EA Quine-McCluskey \u7ED3\u679C\u3002",
    set_compact: "\u6298\u53E0\u771F\u503C\u8868\u4E2D\u7684\u201C\u65E0\u5173\u9879\u201D\u884C",
    set_compact_desc: "\u8F93\u51FA\u4E0D\u4F9D\u8D56\u4E8E\u67D0\u4E9B\u8F93\u5165\u7684\u884C\u88AB\u5408\u5E76\u5E76\u663E\u793A\u4E3A X\u3002",
    set_bubbles: "\u6C14\u6CE1\u63A8\u6324\u89C6\u56FE",
    set_bubbles_desc: "\u4F7F\u7528\u5FB7\u6469\u6839\u7B26\u53F7\u7ED8\u5236\u6BCF\u4E2A\u95E8\uFF0C\u4F7F\u5176\u6C14\u6CE1\u4E0E\u4E0B\u4E00\u4E2A\u95E8\u5339\u914D\u3002",
    set_timing: "\u65F6\u5E8F",
    set_delay: "\u6A21\u62DF\u95E8\u5EF6\u8FDF",
    set_delay_desc: "\u4FE1\u53F7\u9010\u6B65\u901A\u8FC7\u95E8\u7535\u8DEF\u4F20\u64AD\u3002",
    set_delay_sec: "\u6BCF\u4E2A\u95E8\u7684\u5EF6\u8FDF\uFF08\u79D2\uFF09",
    set_delay_sec_desc: "0 \u5230 30\u3002\u4F7F\u7528 -1 \u8868\u793A 0 \u5230 5 \u79D2\u4E4B\u95F4\u7684\u968F\u673A\u5EF6\u8FDF\u3002",
    set_timing_view: "\u65F6\u5E8F\u89C6\u56FE",
    set_timing_view_desc: "\u56FE\u8868 = \u6CE2\u5F62\u3002\u52A8\u753B = \u4F4D\u6CBF\u7740\u5BFC\u7EBF\u4F20\u64AD\u3002",
    set_graphic: "\u56FE\u5F62\u6570\u503C",
    set_hspacing: "\u6C34\u5E73\u95F4\u8DDD",
    set_hspacing_desc: "\u95E8\u5217\u4E4B\u95F4\u7684\u8DDD\u79BB\uFF08\u50CF\u7D20\u6216\u9875\u9762\u5BBD\u5EA6\u7684\u767E\u5206\u6BD4\uFF09\u3002",
    set_vspacing: "\u5782\u76F4\u95F4\u8DDD (px)",
    set_vspacing_desc: "\u540C\u4E00\u5217\u4E2D\u95E8\u4E4B\u95F4\u7684\u8DDD\u79BB\u30020 \u5230 200\u3002",
    set_exp: "\u5B9E\u9A8C\u6027\uFF1A\u7535\u8DEF\u7CBE\u7B80",
    set_exp_simplify: "\u59CB\u7EC8\u7ED8\u5236\u7CBE\u7B80\u540E\u7684\u7535\u8DEF",
    set_exp_simplify_desc: "\u9ED8\u8BA4\u5173\u95ED\u3002\u6BCF\u4E2A\u7CBE\u7B80\u540E\u7684\u7535\u8DEF\u5728\u663E\u793A\u524D\u90FD\u4F1A\u8FDB\u884C\u9A8C\u8BC1\u3002",
    set_reduce_method: "\u7CBE\u7B80\u65B9\u6CD5",
    set_reduce_method_desc: "Structural \u4F1A\u91CD\u5199\u60A8\u5F53\u524D\u7684\u7535\u8DEF\u3002\u4E24\u7EA7\u65B9\u6CD5\u57FA\u4E8E Quine-McCluskey \u91CD\u65B0\u6784\u5EFA\u3002",
    set_import: "\u4ECE\u56FE\u50CF\u5BFC\u5165",
    set_import_installed: "\u5DF2\u5B89\u88C5\u201CLogic Graph - Image Import\u201D\u6269\u5C55\u3002",
    set_import_not_installed: "\u56FE\u50CF\u5BFC\u5165\u7531\u5355\u72EC\u7684\u6269\u5C55\u63D0\u4F9B\u3002",
    notice_copied: "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F",
    notice_copy_failed: "\u590D\u5236\u5931\u8D25",
    export_save_png: "\u4FDD\u5B58\u4E3A PNG",
    export_save_svg: "\u4FDD\u5B58\u4E3A SVG",
    export_copy_png: "\u590D\u5236 PNG \u5230\u526A\u8D34\u677F",
    export_saved: "\u5DF2\u4FDD\u5B58 {0}",
    export_failed: "\u5BFC\u51FA\u5931\u8D25: {0}",
    export_not_supported: "\u6B64\u8BBE\u5907\u4E0D\u652F\u6301\u590D\u5236\u56FE\u50CF\u3002",
    export_image_copied: "\u56FE\u50CF\u5DF2\u590D\u5236",
    ui_copy_table: "\u590D\u5236\u8868\u683C (Markdown)",
    ui_copy_expr: "\u590D\u5236\u8868\u8FBE\u5F0F (LaTeX)",
    ui_copy_mermaid: "\u590D\u5236\u56FE\u8868 (Mermaid)",
    ui_steps: "\u663E\u793A\u5206\u6B65\u7CBE\u7B80\u8FC7\u7A0B",
    ui_circuit: "\u7535\u8DEF",
    ui_reduced: "\u5DF2\u7CBE\u7B80",
    help_title: "Logic Graph \u53C2\u8003",
    help_sec_gates: "\u903B\u8F91\u95E8",
    help_sec_gates_desc: "\u6BCF\u884C\u4E00\u4E2A\u95E8\uFF1A(\u8F93\u5165) \u95E8 (\u8F93\u51FA)\u3002\u6BCF\u4E2A\u95E8\u6700\u591A6\u4E2A\u8F93\u5165\u3002",
    help_sec_syntax: "\u7F16\u5199\u7535\u8DEF",
    help_sec_directives: "\u6307\u4EE4 (\u5757\u7684\u524D\u51E0\u884C)",
    help_sec_click: "\u53EF\u70B9\u51FB\u7684\u5185\u5BB9",
    help_sec_cmd: "\u547D\u4EE4 (Ctrl/Cmd + P)",
    help_sec_set: "\u8BBE\u7F6E",
    help_desc_and: "\u4EC5\u5F53\u6240\u6709\u8F93\u5165\u4E3A1\u65F6\uFF0C\u8F93\u51FA\u624D\u4E3A1\u3002",
    help_desc_or: "\u5F53\u81F3\u5C11\u4E00\u4E2A\u8F93\u5165\u4E3A1\u65F6\uFF0C\u8F93\u51FA\u4E3A1\u3002",
    help_desc_nand: "AND \u540E\u63A5 NOT\u3002",
    help_desc_nor: "OR \u540E\u63A5 NOT\u3002",
    help_desc_xor: "\u5F53\u8F93\u5165\u4E2D1\u7684\u4E2A\u6570\u4E3A\u5947\u6570\u65F6\uFF0C\u8F93\u51FA\u4E3A1\u3002",
    help_desc_xnor: "\u5F53\u8F93\u5165\u4E2D1\u7684\u4E2A\u6570\u4E3A\u5076\u6570\u65F6\uFF0C\u8F93\u51FA\u4E3A1\u3002",
    help_desc_not: "\u53CD\u8F6C\u5176\u5355\u4E2A\u8F93\u5165\u3002",
    help_desc_buf: "\u590D\u5236\u5176\u5355\u4E2A\u8F93\u5165\uFF08\u7F13\u51B2\u5668\uFF09\u3002",
    help_desc_mux: "\u591A\u8DEF\u590D\u7528\u5668\u3002\u6839\u636E\u9009\u62E9\u4F4D\u9009\u62E9\u5176\u4E2D\u4E00\u4E2A\u6570\u636E\u8F93\u5165\u3002",
    help_name_several: "\u591A\u4E2A\u95E8",
    help_desc_several: "\u6CA1\u6709\u4EFB\u4F55\u95E8\u9A71\u52A8\u7684\u4FE1\u53F7\u662F\u8F93\u5165\u3002\u6CA1\u6709\u4EFB\u4F55\u5730\u65B9\u4F7F\u7528\u7684\u4FE1\u53F7\u662F\u8F93\u51FA\u3002",
    help_name_wide: "\u5BBD\u95E8",
    help_desc_wide: "\u95E8\u53EF\u4EE5\u63A5\u53D72\u52306\u4E2A\u8F93\u5165\u3002",
    help_name_prog: "\u53EF\u7F16\u7A0B MUX",
    help_desc_prog: "\u4F7F\u75282\u7684\u5E42\u6B21\u4E2A\u64CD\u4F5C\uFF082\u30014\u30018\uFF09\u5B9A\u4E49\u81EA\u5B9A\u4E49 MUX\u3002",
    help_name_comm: "\u6CE8\u91CA",
    help_desc_comm: "# \u6216 // \u4E4B\u540E\u7684\u6240\u6709\u5185\u5BB9\u90FD\u5C06\u88AB\u5FFD\u7565\u3002",
    help_desc_help: "\u5728\u7535\u8DEF\u4E0A\u65B9\u663E\u793A\u6B64\u53C2\u8003\u3002",
    help_desc_hide: "\u9690\u85CF\u6216\u663E\u793A\uFF1Atable, expr, diagram, kmap, timing\u3002",
    help_desc_simplify: "\u7ED8\u5236\u7CBE\u7B80\u540E\u7684\u7535\u8DEF\u5E76\u68C0\u67E5\u5176\u662F\u5426\u7B49\u6548\u3002",
    help_desc_simplify_nand: "\u4ECE\u6700\u5C0F\u8986\u76D6\u91CD\u5EFA\u4E3A NAND-NAND \u51FD\u6570\u3002",
    help_desc_bubbles: "\u6C14\u6CE1\u63A8\u6324\uFF1A\u4F7F\u7528\u5FB7\u6469\u6839\u7B26\u53F7\u7ED8\u5236\u6BCF\u4E2A\u95E8\u3002",
    help_desc_compact: "\u5408\u5E76\u4E0D\u4F9D\u8D56\u4E8E\u67D0\u4E9B\u8F93\u5165\u7684\u771F\u503C\u8868\u884C\u3002",
    help_desc_delay: "\u6BCF\u4E2A\u95E8\u7684\u5EF6\u8FDF\u79D2\u6570\uFF080 \u5230 30\uFF09\uFF0C\u968F\u673A\uFF0C\u6216\u5173\u95ED\u3002",
    help_desc_timing_graph: "\u5F00\u542F\u5EF6\u8FDF\uFF0C\u663E\u793A\u65F6\u5E8F\u56FE\u3002",
    help_desc_timing_anim: "\u5F00\u542F\u5EF6\u8FDF\uFF0C\u663E\u793A\u4F4D\u6CBF\u5BFC\u7EBF\u4F20\u64AD\u3002",
    help_desc_timing_both: "\u540C\u65F6\u663E\u793A\u56FE\u8868\u548C\u52A8\u753B\u3002",
    help_name_inputs: "\u8F93\u5165\u6846",
    help_desc_inputs: "\u70B9\u51FB\u5DE6\u4FA7\u7684\u6846\u4EE5\u57280\u548C1\u4E4B\u95F4\u5207\u6362\u8BE5\u8F93\u5165\u3002",
    help_name_rows: "\u771F\u503C\u8868\u884C",
    help_desc_rows: "\u70B9\u51FB\u4E00\u884C\u4EE5\u5C06\u8F93\u5165\u8BBE\u7F6E\u4E3A\u8BE5\u884C\u3002",
    help_name_kmap: "\u5361\u8BFA\u56FE\u5355\u5143\u683C",
    help_desc_kmap: "\u70B9\u51FB\u5355\u5143\u683C\u4EE5\u5C06\u8F93\u5165\u8BBE\u7F6E\u4E3A\u8BE5\u5355\u5143\u683C\u3002",
    help_name_gates: "@bubbles \u89C6\u56FE\u4E2D\u7684\u95E8",
    help_desc_gates: "\u70B9\u51FB\u95E8\u4EE5\u5728\u5176\u4E24\u4E2A\u5FB7\u6469\u6839\u7B26\u53F7\u4E4B\u95F4\u5207\u6362\u3002",
    help_desc_export: "\u5C06 PNG \u6216 SVG \u4FDD\u5B58\u5230\u60A8\u7684\u5E93\u4E2D\uFF0C\u6216\u590D\u5236 PNG\u3002",
    help_name_copy: "\u590D\u5236\u6309\u94AE",
    help_desc_copy: "\u590D\u5236\u771F\u503C\u8868\u3001\u8868\u8FBE\u5F0F\u6216\u7535\u8DEF\u3002",
    help_name_cmd_insert: "Logic Graph: \u63D2\u5165\u903B\u8F91\u5757",
    help_desc_cmd_insert: "\u63D2\u5165\u4E00\u4E2A\u793A\u4F8B\u5757\u3002",
    help_name_cmd_template: "Logic Graph: \u4ECE\u6A21\u677F\u63D2\u5165\u903B\u8F91\u5757\u2026",
    help_desc_cmd_template: "\u534A\u52A0\u5668\u3001\u5168\u52A0\u5668\u3001\u591A\u8DEF\u590D\u7528\u5668\u7B49\u3002",
    help_name_cmd_wrap: "Logic Graph: \u5C06\u9009\u4E2D\u6587\u672C\u5305\u88F9\u5728\u903B\u8F91\u5757\u4E2D",
    help_desc_cmd_wrap: "\u5C06\u9009\u4E2D\u7684\u6587\u672C\u8F6C\u6362\u4E3A\u5757\u3002",
    help_name_cmd_gate: "Logic Graph: \u63D2\u5165\u95E8\u7535\u8DEF\u884C / \u6307\u4EE4",
    help_desc_cmd_gate: "\u4E3A\u6BCF\u79CD\u95E8\u7C7B\u578B\u548C\u6307\u4EE4\u63D0\u4F9B\u4E00\u4E2A\u547D\u4EE4\u3002",
    help_name_set_lim: "\u9650\u5236",
    help_desc_set_lim: "\u6700\u5927\u8F93\u5165\u6570\u3001\u6700\u5927\u95E8\u6570\u3001\u6700\u5927 MUX \u8F93\u5165\u6570\u3002",
    help_name_set_disp: "\u663E\u793A",
    help_desc_set_disp: "\u663E\u793A\u8868\u683C / \u8868\u8FBE\u5F0F / \u56FE\u8868\uFF0C\u7D27\u51D1\u8868\u683C\uFF0C\u6C14\u6CE1\u63A8\u6324\u3002",
    help_name_set_time: "\u65F6\u5E8F",
    help_desc_set_time: "\u95E8\u5EF6\u8FDF\u548C\u9ED8\u8BA4\u65F6\u5E8F\u89C6\u56FE\u3002",
    help_name_set_graph: "\u56FE\u5F62\u6570\u503C",
    help_desc_set_graph: "\u6C34\u5E73\u548C\u5782\u76F4\u95F4\u8DDD\u3002",
    help_name_set_exp: "\u5B9E\u9A8C\u6027",
    help_desc_set_exp: "\u59CB\u7EC8\u7ED8\u5236\u7CBE\u7B80\u540E\u7684\u7535\u8DEF\u3002"
  }
};

// src/i18n.js
var overrideLang = "auto";
function setLanguage(lang) {
  overrideLang = lang || "auto";
}
function getLanguage() {
  if (overrideLang !== "auto")
    return overrideLang;
  return import_obsidian.moment.locale().slice(0, 2);
}
function t(key, ...args) {
  const lang = getLanguage();
  const dict = LOCALES[lang] || LOCALES["en"];
  let text = dict[key] || LOCALES["en"][key] || key;
  args.forEach((arg, i) => {
    text = text.replace(`{${i}}`, arg);
  });
  return text;
}

// src/core/natural.js
function parseNaturalText(text) {
  let t2 = text.toLowerCase().replace(/[^a-z0-9\s,\u0400-\u04FF\u4E00-\u9FFF]/g, " ");
  const lang = getLanguage();
  const gateDict = NLP_GATES[lang] || NLP_GATES["en"];
  const sortedEntries = Object.entries(gateDict).sort((a, b) => b[0].length - a[0].length);
  for (const [local, eng] of sortedEntries) {
    if (lang === "en" && (local === "and" || local === "or"))
      continue;
    const regex = new RegExp(`${local}`, "gi");
    t2 = t2.replace(regex, (match2, offset, string) => {
      const before = string[offset - 1];
      const after = string[offset + match2.length];
      if (local.match(/[a-zA-Z\u0400-\u04FF]/)) {
        const isLetter = (c) => c && c.match(/[a-zA-Z\u0400-\u04FF]/);
        if (isLetter(before) || isLetter(after)) {
          return match2;
        }
      }
      return ` ${eng} `;
    });
  }
  t2 = t2.replace(/\b([a-z])\s+(AND|OR)\s+([a-z])\b/gi, "$1, $3");
  const gateRegex = /\b(and|or|xor|nand|nor|xnor|not|buf)(?:\s+gate)?\b/gi;
  const gates = [];
  let match;
  while ((match = gateRegex.exec(t2)) !== null) {
    gates.push({
      type: match[1].toUpperCase(),
      index: gates.length + 1,
      inputs: [],
      output: `t${gates.length + 1}`
    });
  }
  if (gates.length === 0) {
    throw new Error("No logic gates found in the text.");
  }
  const vars = [...new Set(t2.match(/\b[a-z]\b/g) || [])].filter(
    (v) => !["i", "o", "e", "u", "y"].includes(v) || t2.includes(`input ${v}`) || t2.includes(`${v} and`) || t2.includes(`${v} or`)
  );
  const availableVars = vars.length > 0 ? vars : ["a", "b", "c", "d"];
  let varIndex = 0;
  const lines = [];
  gates.forEach((gate, i) => {
    let ins = [];
    const numInputs = gate.type === "NOT" || gate.type === "BUF" ? 1 : 2;
    if (i > 0) {
      ins.push(gates[i - 1].output);
    }
    while (ins.length < numInputs) {
      if (varIndex >= availableVars.length)
        varIndex = 0;
      ins.push(availableVars[varIndex++]);
    }
    gate.inputs = ins;
    const isLast = i === gates.length - 1;
    const outName = isLast ? "y" : gate.output;
    lines.push(`(${gate.inputs.join(",")}) ${gate.type} (${outName})`);
  });
  return lines.join("\n");
}

// src/settings/tab.js
var import_obsidian2 = require("obsidian");

// src/settings/settings.js
var DEFAULTS = {
  language: "auto",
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
    for (const t2 of cur.values()) {
      const k = t2.mask + "|" + popcount(t2.v);
      if (!groups.has(k))
        groups.set(k, []);
      groups.get(k).push(t2);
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
            const t2 = { v: a.v & b.v, mask: a.mask | d };
            next.set(t2.v + ":" + t2.mask, t2);
            used.add(a);
            used.add(b);
          }
        }
    }
    for (const t2 of cur.values())
      if (!used.has(t2))
        primes.push(t2);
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
var LogicGraphSettingTab = class extends import_obsidian2.PluginSettingTab {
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
    const heading = (name) => new import_obsidian2.Setting(containerEl).setName(name).setHeading();
    const num = (setting, key, lo, hi, isInt) => setting.addText((text) => text.setValue(String(S[key])).onChange(async (v) => {
      const x = Number(v);
      if (v.trim() === "" || !Number.isFinite(x) || x < lo || x > hi)
        return;
      S[key] = isInt ? Math.round(x) : x;
      await save();
    }));
    containerEl.createEl("p", { text: `Logic Graph v${P.manifest.version}. ${t("set_desc")}` });
    new import_obsidian2.Setting(containerEl).setName(t("set_language")).setDesc(t("set_language_desc")).addDropdown((d) => {
      d.addOption("auto", t("set_lang_auto"));
      d.addOption("en", t("set_lang_en"));
      d.addOption("it", t("set_lang_it"));
      d.addOption("es", t("set_lang_es"));
      d.addOption("fr", t("set_lang_fr"));
      d.addOption("de", t("set_lang_de"));
      d.addOption("ru", t("set_lang_ru"));
      d.addOption("zh", t("set_lang_zh"));
      d.setValue(S.language);
      d.onChange(async (v) => {
        S.language = v;
        await save();
        this.display();
      });
    });
    heading(t("set_limits"));
    num(
      new import_obsidian2.Setting(containerEl).setName(t("set_max_inputs")).setDesc(t("set_max_inputs_desc", HARD_MAX_INPUTS, ANALYSIS_MAX_INPUTS)),
      "maxInputs",
      1,
      HARD_MAX_INPUTS,
      true
    );
    num(new import_obsidian2.Setting(containerEl).setName(t("set_max_gates")).setDesc(t("set_max_gates_desc", HARD_MAX_GATES)), "maxGates", 1, HARD_MAX_GATES, true);
    num(
      new import_obsidian2.Setting(containerEl).setName(t("set_max_mux")).setDesc(t("set_max_mux_desc", HARD_MAX_MUX_INPUTS)),
      "maxMuxInputs",
      2,
      HARD_MAX_MUX_INPUTS,
      true
    );
    heading(t("set_display"));
    new import_obsidian2.Setting(containerEl).setName(t("set_show_table")).setDesc(t("set_show_table_desc")).addToggle((tog) => tog.setValue(S.showTable).onChange(async (v) => {
      S.showTable = v;
      await save();
    }));
    new import_obsidian2.Setting(containerEl).setName(t("set_show_expr")).addToggle((tog) => tog.setValue(S.showExpr).onChange(async (v) => {
      S.showExpr = v;
      await save();
    }));
    new import_obsidian2.Setting(containerEl).setName(t("set_show_kmap")).setDesc(t("set_show_kmap_desc")).addToggle((tog) => tog.setValue(S.showKmap).onChange(async (v) => {
      S.showKmap = v;
      await save();
    }));
    new import_obsidian2.Setting(containerEl).setName(t("set_compact")).setDesc(t("set_compact_desc")).addToggle((tog) => tog.setValue(S.collapseDontCare).onChange(async (v) => {
      S.collapseDontCare = v;
      await save();
    }));
    new import_obsidian2.Setting(containerEl).setName(t("set_bubbles")).setDesc(t("set_bubbles_desc")).addToggle((tog) => tog.setValue(S.bubblePushing).onChange(async (v) => {
      S.bubblePushing = v;
      await save();
    }));
    heading(t("set_timing"));
    new import_obsidian2.Setting(containerEl).setName(t("set_delay")).setDesc(t("set_delay_desc")).addToggle((tog) => tog.setValue(S.delayEnabled).onChange(async (v) => {
      S.delayEnabled = v;
      await save();
    }));
    num(new import_obsidian2.Setting(containerEl).setName(t("set_delay_sec")).setDesc(t("set_delay_sec_desc")), "delaySeconds", -1, 30, false);
    new import_obsidian2.Setting(containerEl).setName(t("set_timing_view")).setDesc(t("set_timing_view_desc")).addDropdown((d) => {
      d.addOption("graph", "Graph");
      d.addOption("animation", "Animation");
      d.addOption("both", "Both");
      d.setValue(S.timingView).onChange(async (v) => {
        S.timingView = v;
        await save();
      });
    });
    heading(t("set_graphic"));
    new import_obsidian2.Setting(containerEl).setName(t("set_hspacing")).setDesc(t("set_hspacing_desc")).addText((txt) => txt.setValue(String(S.hSpacing)).onChange(async (v) => {
      if (parseSpacing(v)) {
        S.hSpacing = v.trim();
        await save();
      }
    }));
    num(new import_obsidian2.Setting(containerEl).setName(t("set_vspacing")).setDesc(t("set_vspacing_desc")), "vSpacing", 0, 200, true);
    heading(t("set_exp"));
    new import_obsidian2.Setting(containerEl).setName(t("set_exp_simplify")).setDesc(t("set_exp_simplify_desc")).addToggle((tog) => tog.setValue(S.expSimplify).onChange(async (v) => {
      S.expSimplify = v;
      await save();
    }));
    new import_obsidian2.Setting(containerEl).setName(t("set_reduce_method")).setDesc(t("set_reduce_method_desc")).addDropdown((d) => {
      Object.keys(METHOD_LABEL).forEach((k) => d.addOption(k, METHOD_LABEL[k]));
      d.setValue(S.simplifyMethod).onChange(async (v) => {
        S.simplifyMethod = v;
        await save();
      });
    });
    this.displayImport(containerEl, save);
  }
  displayImport(containerEl, save) {
    const P = this.plugin;
    new import_obsidian2.Setting(containerEl).setName(t("set_import")).setHeading();
    const installed = !!(this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins[IMPORT_EXTENSION_ID]);
    containerEl.createEl("p", {
      cls: "lg-note",
      text: installed ? t("set_import_installed") : t("set_import_not_installed")
    });
  }
};

// src/templates.js
var import_obsidian22 = __toESM(require("obsidian"));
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
var TemplateModal = class extends import_obsidian22.FuzzySuggestModal {
  constructor(app, onPick) {
    super(app);
    this.onPick = onPick;
    this.setPlaceholder("Choose a circuit template\u2026");
  }
  getItems() {
    return TEMPLATES;
  }
  getItemText(t2) {
    return t2.name;
  }
  onChooseItem(t2) {
    this.onPick(t2);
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
  const log = [];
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
        g.ins.forEach((x) => {
          cnt[x] = (cnt[x] || 0) + 1;
        });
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
        if (g.type !== "NOT" || !live(g))
          continue;
        const inner = d[g.ins[0]];
        if (!inner || !live(inner))
          continue;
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
        if (base !== "AND" && base !== "OR" || !live(g))
          continue;
        const dual = base === "AND" ? "OR" : "AND";
        for (let i = 0; i < g.ins.length; i++) {
          const x = g.ins[i], inner = d[x];
          if (!inner || !live(inner) || inner.type !== dual || isOut.has(x) || f[x] !== 1)
            continue;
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
    if (!changed)
      break;
  }
  const finalCircuit = assemble(gates, c.inputs);
  finalCircuit.log = log;
  return finalCircuit;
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
  } else {
    add(method);
  }
  cands.sort((a, b) => a.after.gates - b.after.gates || a.after.pins - b.after.pins);
  const best = cands[0];
  best.before = circuitCost(c);
  best.verified = verifyEquivalent(c, best.circuit, best.consts, all);
  return best;
}

// src/ui/dom.js
var import_obsidian3 = require("obsidian");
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
  var _a;
  try {
    if (typeof import_obsidian3.renderMath === "function" && ((_a = window.MathJax) == null ? void 0 : _a.tex2chtml)) {
      parent.appendChild((0, import_obsidian3.renderMath)(latex, false));
      return;
    }
  } catch (e) {
  }
  parent.appendChild(document.createTextNode(latex));
}

// src/ui/copy.js
var import_obsidian4 = require("obsidian");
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
  const done = () => new import_obsidian4.Notice(t("notice_copied"));
  const fail = () => new import_obsidian4.Notice(t("notice_copy_failed"));
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard.writeText(text).then(done).catch(fail);
  } else {
    done();
  }
}

// src/ui/help.js
function renderHelp(parent, plugin) {
  var HALF_ADDER = "(a,b) XOR (sum)\n(a,b) AND (carry)";
  var HELP = [
    { title: t("help_sec_gates"), note: t("help_sec_gates_desc"), items: [
      ["AND", t("help_desc_and"), "(a,b) AND (y)"],
      ["OR", t("help_desc_or"), "(a,b) OR (y)"],
      ["NAND", t("help_desc_nand"), "(a,b) NAND (y)"],
      ["NOR", t("help_desc_nor"), "(a,b) NOR (y)"],
      ["XOR", t("help_desc_xor"), "(a,b) XOR (y)"],
      ["XNOR", t("help_desc_xnor"), "(a,b) XNOR (y)"],
      ["NOT", t("help_desc_not"), "(a) NOT (y)"],
      ["BUF", t("help_desc_buf"), "(a) BUF (y)"],
      ["MUX", t("help_desc_mux"), "(a, b, sel) MUX (y)"]
    ] },
    { title: t("help_sec_syntax"), items: [
      [t("help_name_several"), t("help_desc_several"), HALF_ADDER],
      [t("help_name_wide"), t("help_desc_wide"), "(a,b,c,d) AND (y)"],
      [t("help_name_prog"), t("help_desc_prog"), "AluMux = MUX(and, or, xor, nand)\n(a, b, s0, s1) AluMux (y)"],
      [t("help_name_comm"), t("help_desc_comm"), "(a,b) AND (y)  # a comment\n// another comment"]
    ] },
    { title: t("help_sec_directives"), items: [
      ["@help", t("help_desc_help"), "@hide table\n(a,b) AND (y)"],
      ["@hide / @show", t("help_desc_hide"), "@hide table\n@show kmap\n(a,b,c) OR (y)"],
      ["@simplify / @reduce", t("help_desc_simplify"), "@simplify structural\n(a) NOT (n1)\n(n1) NOT (n2)\n(n2,b) AND (y)"],
      ["@simplify nand", t("help_desc_simplify_nand"), "@simplify nand\n(a,b) AND (x)\n(b,c) AND (y1)\n(x,y1) OR (y)"],
      ["@bubbles", t("help_desc_bubbles"), "@bubbles\n(a,b) NAND (p)\n(c,d) NAND (q)\n(p,q) NAND (y)"],
      ["@compact", t("help_desc_compact"), "@compact\n(a,b) AND (x)\n(x,c) OR (y)"],
      ["@delay", t("help_desc_delay"), "@delay 0.5\n(a,b) AND (c)\n(c) NOT (y)"],
      ["@timing-graph", t("help_desc_timing_graph"), "@timing-graph\n@delay 0.5\n(a,b) AND (c)\n(c,b) XOR (y)"],
      ["@timing-animation", t("help_desc_timing_anim"), "@timing-animation\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"],
      ["@timing-both", t("help_desc_timing_both"), "@timing-both\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"]
    ] },
    { title: t("help_sec_click"), items: [
      [t("help_name_inputs"), t("help_desc_inputs"), null],
      [t("help_name_rows"), t("help_desc_rows"), null],
      [t("help_name_kmap"), t("help_desc_kmap"), null],
      [t("help_name_gates"), t("help_desc_gates"), null],
      ["export", t("help_desc_export"), null],
      [t("help_name_copy"), t("help_desc_copy"), null]
    ] },
    { title: t("help_sec_cmd"), items: [
      [t("help_name_cmd_insert"), t("help_desc_cmd_insert"), null],
      [t("help_name_cmd_template"), t("help_desc_cmd_template"), null],
      [t("help_name_cmd_wrap"), t("help_desc_cmd_wrap"), null],
      [t("help_name_cmd_gate"), t("help_desc_cmd_gate"), null]
    ] },
    { title: t("help_sec_set"), items: [
      [t("help_name_set_lim"), t("help_desc_set_lim"), null],
      [t("help_name_set_disp"), t("help_desc_set_disp"), null],
      [t("help_name_set_time"), t("help_desc_set_time"), null],
      [t("help_name_set_graph"), t("help_desc_set_graph"), null],
      [t("help_name_set_exp"), t("help_desc_set_exp"), null]
    ] }
  ];
  const zone = h("div", "lg-help", parent);
  h("div", "lg-help-title", zone, t("help_title"));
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
        let t2 = ends.findIndex((end) => end < n.lo - 5);
        if (t2 < 0) {
          t2 = ends.length;
          ends.push(-Infinity);
        }
        ends[t2] = n.hi;
        n.track = t2;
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
    if (app.fileManager && app.fileManager.getAvailablePathForAttachment) {
      path = await app.fileManager.getAvailablePathForAttachment(filename);
    }
  } catch (e) {
    path = filename;
  }
  await app.vault.createBinary(path, buffer);
  new import_obsidian5.Notice(t("export_saved", path));
}
function addExportButton(head, app, getSvg, baseName) {
  if (!app || typeof import_obsidian5.Menu === "undefined")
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
        new import_obsidian5.Notice(t("export_failed", e.message));
      }
    };
    const menu = new import_obsidian5.Menu();
    menu.addItem((i) => i.setTitle(t("export_save_png")).setIcon("image").onClick(run(async (snap) => {
      const blob = await svgToPng(snap, 2);
      await saveToVault(app, baseName, "png", await blob.arrayBuffer());
    })));
    menu.addItem((i) => i.setTitle(t("export_save_svg")).setIcon("file-code").onClick(run(async (snap) => {
      await saveToVault(app, baseName, "svg", new TextEncoder().encode(snap.text).buffer);
    })));
    menu.addItem((i) => i.setTitle(t("export_copy_png")).setIcon("copy").onClick(run(async (snap) => {
      const blob = await svgToPng(snap, 2);
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard || !navigator.clipboard.write) {
        new import_obsidian5.Notice(t("export_not_supported"));
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      new import_obsidian5.Notice(t("export_image_copied"));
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
    const t2 = (performance.now() - t0) / 1e3;
    h2.push([t2, v]);
    last = Math.max(last, t2);
    schedule();
  }
  function draw() {
    if (disposed)
      return;
    host.textContent = "";
    const W = 640, LBL = 84, RH = 22, PAD = 10;
    const T = Math.max(1, last * 1.1 + 0.2);
    const H = signals.length * RH + 28;
    const x = (t2) => LBL + t2 / T * (W - LBL - PAD);
    const svg = s("svg", { class: "lg-svg", viewBox: `0 0 ${W} ${H}`, width: W, height: H }, host);
    svgEl = svg;
    const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((st) => T / st <= 10) || 20;
    for (let t2 = 0; t2 <= T + 1e-9; t2 += step) {
      s("line", { class: "lg-grid", x1: x(t2), x2: x(t2), y1: 4, y2: H - 18 }, svg);
      s("text", { class: "lg-muted", x: x(t2), y: H - 6, "text-anchor": "middle" }, svg, Math.round(t2 * 100) / 100 + "s");
    }
    signals.forEach((n, i) => {
      const top = 6 + i * RH + 3, bot = 6 + i * RH + RH - 5;
      const y = (v) => v ? top : bot;
      s("text", { class: "lg-label", x: LBL - 8, y: bot, "text-anchor": "end" }, svg, n);
      const pts = [];
      for (const [t2, v] of hist[n] || []) {
        const prev = pts[pts.length - 1];
        if (prev && prev[0] === t2 && prev[1] === v)
          continue;
        if (prev && prev[0] === t2)
          prev[1] = v;
        else
          pts.push([t2, v]);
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
    cur.forEach((t2) => {
      const k = t2.mask + "|" + t2.key;
      if (!groups.has(k))
        groups.set(k, /* @__PURE__ */ new Map());
      groups.get(k).set(t2.v, t2);
    });
    const next = [], used = /* @__PURE__ */ new Set();
    for (const grp of groups.values()) {
      for (const t2 of grp.values()) {
        if (used.has(t2))
          continue;
        let merged = false;
        for (let b = 0; b < n && !merged; b++) {
          const bit = 1 << b;
          if (t2.mask & bit)
            continue;
          const p = grp.get(t2.v ^ bit);
          if (p && !used.has(p)) {
            used.add(t2);
            used.add(p);
            next.push({ v: t2.v & ~bit, mask: t2.mask | bit, key: t2.key });
            merged = changed = true;
          }
        }
        if (!merged) {
          used.add(t2);
          next.push(t2);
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
    rows = compactRows(c, all).map((t2) => {
      const pattern = {};
      c.inputs.forEach((x, k) => {
        const bit = 1 << n - 1 - k;
        pattern[x] = t2.mask & bit ? "X" : t2.v & bit ? 1 : 0;
      });
      const r = all[t2.v];
      return { v: t2.v, mask: t2.mask, pattern, cells: [...c.inputs.map((x) => String(pattern[x])), ...c.outputs.map((o) => String(r[o]))] };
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
      title: t("ui_circuit"),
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
      h("div", "lg-note", wrap, `"${method}" needs at most ${ANALYSIS_MAX_INPUTS} inputs.`);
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
          if (r.circuit.log && r.circuit.log.length > 0) {
            const logBox = h("details", "", wrap);
            logBox.style.margin = "1em 0";
            logBox.style.padding = "8px 12px";
            logBox.style.backgroundColor = "var(--background-secondary)";
            logBox.style.borderRadius = "6px";
            const summary = h("summary", "", logBox, t("ui_steps"));
            summary.style.cursor = "pointer";
            summary.style.fontWeight = "600";
            summary.style.color = "var(--text-accent)";
            const logList = h("ul", "", logBox);
            logList.style.marginTop = "8px";
            logList.style.paddingLeft = "20px";
            r.circuit.log.forEach((step) => {
              const li = h("li", "", logList);
              li.innerHTML = step;
              li.style.marginBottom = "4px";
              li.style.fontSize = "0.9em";
            });
          }
          diagrams.push(createDiagram(r.circuit, wrap, Object.assign({}, base, {
            title: `${t("ui_reduced")}, ${METHOD_LABEL[r.method]}${chosen}: ${r.before.gates} to ${r.after.gates} gates (${check})`,
            exportName: "circuit-reduced"
          })));
          if (r.after.gates > r.before.gates)
            h("div", "lg-note", wrap, 'This form has more gates than your circuit. Try "structural" or "best".');
        } else if (r.method === "structural") {
          h("div", "lg-note", wrap, `No structural reduction found: ${r.before.gates} gates is already minimal.`);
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
    h("div", "lg-note", wrap, `Truth table hidden: more than ${ANALYSIS_MAX_INPUTS} inputs (2^${c.inputs.length} rows).`);
  }
  highlight();
  const actions = h("div", "lg-actions", wrap);
  const btn = (label, fn) => h("button", "", actions, label).addEventListener("click", () => copy(fn()));
  if (table)
    btn(t("ui_copy_table"), () => tableToMarkdown(table.colNames, table.rows.map((r) => r.cells)));
  if (analyzable)
    btn(t("ui_copy_expr"), () => toLatexSource(exprs));
  btn(t("ui_copy_mermaid"), () => toMermaid(c));
  return {
    dispose() {
      diagrams.forEach((d) => d.dispose());
      if (timing)
        timing.dispose();
    }
  };
}

// src/ui/natural-modal.js
var import_obsidian7 = require("obsidian");
var NaturalLanguageModal = class extends import_obsidian7.Modal {
  constructor(app, onSubmit) {
    super(app);
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: t("nlp_title") });
    contentEl.createEl("p", { text: t("nlp_desc") });
    const textArea = contentEl.createEl("textarea");
    textArea.style.width = "100%";
    textArea.style.height = "100px";
    textArea.style.marginBottom = "1em";
    textArea.style.resize = "vertical";
    const submitBtn = contentEl.createEl("button", { text: t("nlp_btn") });
    submitBtn.addClass("mod-cta");
    const handleSubmit = () => {
      const text = textArea.value.trim();
      if (text) {
        this.close();
        this.onSubmit(text);
      }
    };
    submitBtn.addEventListener("click", handleSubmit);
    textArea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    });
    textArea.focus();
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/main.js
var LogicGraphPlugin = class extends import_obsidian8.Plugin {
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
      this.registerMarkdownCodeBlockProcessor(lang, async (source, el) => {
        try {
          await (0, import_obsidian8.loadMathJax)();
        } catch (e) {
        }
        const handle = renderBlock(source, el, this);
        if (handle && handle.dispose)
          this.liveBlocks.add(handle);
      });
    });
    this.addCommand({
      id: "insert-block",
      name: t("cmd_insert"),
      editorCallback: (ed) => ed.replaceSelection(fence("(a,b) AND (c)\n(c,b) XOR (d)\n(d) NOT (y)"))
    });
    this.addCommand({
      id: "insert-help",
      name: t("cmd_help"),
      editorCallback: (ed) => ed.replaceSelection(fence("@help"))
    });
    this.addCommand({
      id: "insert-template",
      name: t("cmd_template"),
      editorCallback: (ed) => new TemplateModal(this.app, (tpl) => ed.replaceSelection(fence(tpl.code))).open()
    });
    this.addCommand({
      id: "wrap-selection",
      name: t("cmd_wrap"),
      editorCallback: (ed) => {
        const sel = ed.getSelection();
        ed.replaceSelection(fence(sel || "(a,b) AND (y)"));
      }
    });
    this.addCommand({
      id: "insert-natural-language",
      name: t("cmd_natural"),
      editorCallback: (ed) => {
        const selection = ed.getSelection();
        const processText = (text) => {
          if (!text)
            return;
          try {
            const logicCode = parseNaturalText(text);
            ed.replaceSelection(fence(logicCode));
          } catch (e) {
            new import_obsidian8.Notice(t("nlp_err", e.message));
          }
        };
        if (selection) {
          processText(selection);
        } else {
          new NaturalLanguageModal(this.app, (text) => processText(text)).open();
        }
      }
    });
    Object.keys(GATES).forEach((type) => {
      this.addCommand({
        id: "gate-" + type.toLowerCase(),
        name: t("cmd_gate", type),
        editorCallback: (ed) => ed.replaceSelection(GATES[type].min === 1 ? `(a) ${type} (y)
` : `(a,b) ${type} (y)
`)
      });
    });
    ["@simplify structural", "@bubbles", "@timing-both", "@timing-graph", "@timing-animation", "@hide table", "@show kmap"].forEach((d) => {
      this.addCommand({
        id: "directive-" + d.slice(1).replace(/\s+/g, "-"),
        name: t("cmd_directive", d),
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
    setLanguage(this.settings.language);
  }
  async saveSettings() {
    this.settings = Object.assign(this.settings, sanitizeSettings(this.settings));
    setLanguage(this.settings.language);
    await this.saveData(this.settings);
  }
};
