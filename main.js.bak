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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsic3JjL21haW4uanMiLCAic3JjL2NvcmUvZ2F0ZXMuanMiLCAic3JjL2NvcmUvY29uc3RhbnRzLmpzIiwgInNyYy9jb3JlL3BhcnNlci5qcyIsICJzcmMvaTE4bi5qcyIsICJzcmMvbG9jYWxlcy5qcyIsICJzcmMvY29yZS9uYXR1cmFsLmpzIiwgInNyYy9zZXR0aW5ncy90YWIuanMiLCAic3JjL3NldHRpbmdzL3NldHRpbmdzLmpzIiwgInNyYy9jb3JlL2xhdGV4LmpzIiwgInNyYy9jb3JlL21pbmltaXplLmpzIiwgInNyYy9jb3JlL3N5bnRoZXNpemUuanMiLCAic3JjL3NldHRpbmdzL3Byb3ZpZGVycy5qcyIsICJzcmMvdGVtcGxhdGVzLmpzIiwgInNyYy91aS9ibG9jay5qcyIsICJzcmMvY29yZS9zaW0uanMiLCAic3JjL2NvcmUvcmVkdWNlLmpzIiwgInNyYy91aS9kb20uanMiLCAic3JjL3VpL2NvcHkuanMiLCAic3JjL3VpL2hlbHAuanMiLCAic3JjL2NvcmUvYnViYmxlcy5qcyIsICJzcmMvdWkvbGF5b3V0LmpzIiwgInNyYy91aS9leHBvcnQtaW1hZ2UuanMiLCAic3JjL3VpL2RpYWdyYW0uanMiLCAic3JjL3VpL3RpbWluZy5qcyIsICJzcmMvY29yZS9jb21wYWN0LmpzIiwgInNyYy91aS90YWJsZS5qcyIsICJzcmMvdWkva21hcC5qcyIsICJzcmMvdWkvbmF0dXJhbC1tb2RhbC5qcyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL21haW4uanNcbmltcG9ydCB7IFBsdWdpbiwgbG9hZE1hdGhKYXgsIE5vdGljZSB9IGZyb20gXCJvYnNpZGlhblwiO1xuaW1wb3J0IHsgR0FURVMgfSBmcm9tIFwiLi9jb3JlL2dhdGVzLmpzXCI7XG5pbXBvcnQgeyBwYXJzZSB9IGZyb20gXCIuL2NvcmUvcGFyc2VyLmpzXCI7XG5pbXBvcnQgeyBwYXJzZU5hdHVyYWxUZXh0IH0gZnJvbSBcIi4vY29yZS9uYXR1cmFsLmpzXCI7XG5pbXBvcnQgeyBMb2dpY0dyYXBoU2V0dGluZ1RhYiB9IGZyb20gXCIuL3NldHRpbmdzL3RhYi5qc1wiO1xuaW1wb3J0IHsgc2FuaXRpemVTZXR0aW5ncyB9IGZyb20gXCIuL3NldHRpbmdzL3NldHRpbmdzLmpzXCI7XG5pbXBvcnQgeyBQUk9WSURFUlMgfSBmcm9tIFwiLi9zZXR0aW5ncy9wcm92aWRlcnMuanNcIjtcbmltcG9ydCB7IGZlbmNlLCBUZW1wbGF0ZU1vZGFsIH0gZnJvbSBcIi4vdGVtcGxhdGVzLmpzXCI7XG5pbXBvcnQgeyByZW5kZXJCbG9jayB9IGZyb20gXCIuL3VpL2Jsb2NrLmpzXCI7XG5pbXBvcnQgeyBOYXR1cmFsTGFuZ3VhZ2VNb2RhbCB9IGZyb20gXCIuL3VpL25hdHVyYWwtbW9kYWwuanNcIjtcbmltcG9ydCB7IHQsIHNldExhbmd1YWdlIH0gZnJvbSBcIi4vaTE4bi5qc1wiO1xuXG5leHBvcnQgZGVmYXVsdCBjbGFzcyBMb2dpY0dyYXBoUGx1Z2luIGV4dGVuZHMgUGx1Z2luIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoLi4uYXJndW1lbnRzKTtcbiAgICB0aGlzLmxpdmVCbG9ja3MgPSBuZXcgU2V0KCk7XG4gIH1cblxuICBhc3luYyBvbmxvYWQoKSB7XG4gICAgYXdhaXQgdGhpcy5sb2FkU2V0dGluZ3MoKTtcbiAgICB0aGlzLmFkZFNldHRpbmdUYWIobmV3IExvZ2ljR3JhcGhTZXR0aW5nVGFiKHRoaXMuYXBwLCB0aGlzKSk7XG4gICAgXG4gICAgdGhpcy5hcGkgPSB7XG4gICAgICB2ZXJzaW9uOiB0aGlzLm1hbmlmZXN0LnZlcnNpb24sXG4gICAgICBwYXJzZTogKHNyYywgbGltaXRzKSA9PiBwYXJzZShzcmMsIGxpbWl0cyksXG4gICAgICBnZXRTZXR0aW5nczogKCkgPT4gdGhpcy5zZXR0aW5ncyxcbiAgICAgIHByb3ZpZGVyczogUFJPVklERVJTLFxuICAgICAgZmVuY2VcbiAgICB9O1xuXG4gICAgW1wibG9naWNcIiwgXCJMb2dpY1wiLCBcImxvZ2ljLWdyYXBoXCJdLmZvckVhY2goKGxhbmcpID0+IHtcbiAgICAgIHRoaXMucmVnaXN0ZXJNYXJrZG93bkNvZGVCbG9ja1Byb2Nlc3NvcihsYW5nLCBhc3luYyAoc291cmNlLCBlbCkgPT4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGF3YWl0IGxvYWRNYXRoSmF4KCk7XG4gICAgICAgIH0gY2F0Y2ggKGUpIHt9XG4gICAgICAgIGNvbnN0IGhhbmRsZSA9IHJlbmRlckJsb2NrKHNvdXJjZSwgZWwsIHRoaXMpO1xuICAgICAgICBpZiAoaGFuZGxlICYmIGhhbmRsZS5kaXNwb3NlKSB0aGlzLmxpdmVCbG9ja3MuYWRkKGhhbmRsZSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYWRkQ29tbWFuZCh7XG4gICAgICBpZDogXCJpbnNlcnQtYmxvY2tcIixcbiAgICAgIG5hbWU6IHQoJ2NtZF9pbnNlcnQnKSxcbiAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IGVkLnJlcGxhY2VTZWxlY3Rpb24oZmVuY2UoXCIoYSxiKSBBTkQgKGMpXFxuKGMsYikgWE9SIChkKVxcbihkKSBOT1QgKHkpXCIpKVxuICAgIH0pO1xuICAgIFxuICAgIHRoaXMuYWRkQ29tbWFuZCh7XG4gICAgICBpZDogXCJpbnNlcnQtaGVscFwiLFxuICAgICAgbmFtZTogdCgnY21kX2hlbHAnKSxcbiAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IGVkLnJlcGxhY2VTZWxlY3Rpb24oZmVuY2UoXCJAaGVscFwiKSlcbiAgICB9KTtcbiAgICBcbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwiaW5zZXJ0LXRlbXBsYXRlXCIsXG4gICAgICBuYW1lOiB0KCdjbWRfdGVtcGxhdGUnKSxcbiAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IG5ldyBUZW1wbGF0ZU1vZGFsKHRoaXMuYXBwLCAodHBsKSA9PiBlZC5yZXBsYWNlU2VsZWN0aW9uKGZlbmNlKHRwbC5jb2RlKSkpLm9wZW4oKVxuICAgIH0pO1xuICAgIFxuICAgIHRoaXMuYWRkQ29tbWFuZCh7XG4gICAgICBpZDogXCJ3cmFwLXNlbGVjdGlvblwiLFxuICAgICAgbmFtZTogdCgnY21kX3dyYXAnKSxcbiAgICAgIGVkaXRvckNhbGxiYWNrOiAoZWQpID0+IHtcbiAgICAgICAgY29uc3Qgc2VsID0gZWQuZ2V0U2VsZWN0aW9uKCk7XG4gICAgICAgIGVkLnJlcGxhY2VTZWxlY3Rpb24oZmVuY2Uoc2VsIHx8IFwiKGEsYikgQU5EICh5KVwiKSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwiaW5zZXJ0LW5hdHVyYWwtbGFuZ3VhZ2VcIixcbiAgICAgIG5hbWU6IHQoJ2NtZF9uYXR1cmFsJyksXG4gICAgICBlZGl0b3JDYWxsYmFjazogKGVkKSA9PiB7XG4gICAgICAgIGNvbnN0IHNlbGVjdGlvbiA9IGVkLmdldFNlbGVjdGlvbigpO1xuICAgICAgICBjb25zdCBwcm9jZXNzVGV4dCA9ICh0ZXh0KSA9PiB7XG4gICAgICAgICAgaWYgKCF0ZXh0KSByZXR1cm47XG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIGNvbnN0IGxvZ2ljQ29kZSA9IHBhcnNlTmF0dXJhbFRleHQodGV4dCk7XG4gICAgICAgICAgICBlZC5yZXBsYWNlU2VsZWN0aW9uKGZlbmNlKGxvZ2ljQ29kZSkpO1xuICAgICAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgICAgIG5ldyBOb3RpY2UodCgnbmxwX2VycicsIGUubWVzc2FnZSkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoc2VsZWN0aW9uKSB7XG4gICAgICAgICAgcHJvY2Vzc1RleHQoc2VsZWN0aW9uKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBuZXcgTmF0dXJhbExhbmd1YWdlTW9kYWwodGhpcy5hcHAsICh0ZXh0KSA9PiBwcm9jZXNzVGV4dCh0ZXh0KSkub3BlbigpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBPYmplY3Qua2V5cyhHQVRFUykuZm9yRWFjaCgodHlwZSkgPT4ge1xuICAgICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgICAgaWQ6IFwiZ2F0ZS1cIiArIHR5cGUudG9Mb3dlckNhc2UoKSxcbiAgICAgICAgbmFtZTogdCgnY21kX2dhdGUnLCB0eXBlKSxcbiAgICAgICAgZWRpdG9yQ2FsbGJhY2s6IChlZCkgPT4gZWQucmVwbGFjZVNlbGVjdGlvbihHQVRFU1t0eXBlXS5taW4gPT09IDEgPyBgKGEpICR7dHlwZX0gKHkpXFxuYCA6IGAoYSxiKSAke3R5cGV9ICh5KVxcbmApXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIFtcIkBzaW1wbGlmeSBzdHJ1Y3R1cmFsXCIsIFwiQGJ1YmJsZXNcIiwgXCJAdGltaW5nLWJvdGhcIiwgXCJAdGltaW5nLWdyYXBoXCIsIFwiQHRpbWluZy1hbmltYXRpb25cIiwgXCJAaGlkZSB0YWJsZVwiLCBcIkBzaG93IGttYXBcIl0uZm9yRWFjaCgoZCkgPT4ge1xuICAgICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgICAgaWQ6IFwiZGlyZWN0aXZlLVwiICsgZC5zbGljZSgxKS5yZXBsYWNlKC9cXHMrL2csIFwiLVwiKSxcbiAgICAgICAgbmFtZTogdCgnY21kX2RpcmVjdGl2ZScsIGQpLFxuICAgICAgICBlZGl0b3JDYWxsYmFjazogKGVkKSA9PiBlZC5yZXBsYWNlU2VsZWN0aW9uKGQgKyBcIlxcblwiKVxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBvbnVubG9hZCgpIHtcbiAgICB0aGlzLmxpdmVCbG9ja3MuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgaWYgKGIuZGlzcG9zZSkgYi5kaXNwb3NlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5saXZlQmxvY2tzLmNsZWFyKCk7XG4gIH1cblxuICByZWZyZXNoQWxsKCkge1xuICAgIHRoaXMuYXBwLndvcmtzcGFjZS5nZXRMZWF2ZXNPZlR5cGUoXCJtYXJrZG93blwiKS5mb3JFYWNoKChsZWFmKSA9PiB7XG4gICAgICBjb25zdCB2aWV3ID0gbGVhZi52aWV3O1xuICAgICAgaWYgKCF2aWV3KSByZXR1cm47XG4gICAgICBpZiAodmlldy5wcmV2aWV3TW9kZSAmJiB0eXBlb2Ygdmlldy5wcmV2aWV3TW9kZS5yZXJlbmRlciA9PT0gXCJmdW5jdGlvblwiKSB7XG4gICAgICAgIHZpZXcucHJldmlld01vZGUucmVyZW5kZXIodHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBsb2FkU2V0dGluZ3MoKSB7XG4gICAgdGhpcy5zZXR0aW5ncyA9IHNhbml0aXplU2V0dGluZ3MoYXdhaXQgdGhpcy5sb2FkRGF0YSgpKTtcbiAgICBzZXRMYW5ndWFnZSh0aGlzLnNldHRpbmdzLmxhbmd1YWdlKTtcbiAgfVxuXG4gIGFzeW5jIHNhdmVTZXR0aW5ncygpIHtcbiAgICB0aGlzLnNldHRpbmdzID0gT2JqZWN0LmFzc2lnbih0aGlzLnNldHRpbmdzLCBzYW5pdGl6ZVNldHRpbmdzKHRoaXMuc2V0dGluZ3MpKTtcbiAgICBzZXRMYW5ndWFnZSh0aGlzLnNldHRpbmdzLmxhbmd1YWdlKTtcbiAgICBhd2FpdCB0aGlzLnNhdmVEYXRhKHRoaXMuc2V0dGluZ3MpO1xuICB9XG59IiwgIi8vXG5leHBvcnQgY29uc3QgR0FURVMgPSB7XG4gIEFORDogeyBtaW46IDIsIHNoYXBlOiBcIkFORFwiLCBpbnY6IGZhbHNlLCBmbjogKHYpID0+IHYuZXZlcnkoKHgpID0+IHgpIH0sXG4gIE5BTkQ6IHsgbWluOiAyLCBzaGFwZTogXCJBTkRcIiwgaW52OiB0cnVlLCBmbjogKHYpID0+ICF2LmV2ZXJ5KCh4KSA9PiB4KSB9LFxuICBPUjogeyBtaW46IDIsIHNoYXBlOiBcIk9SXCIsIGludjogZmFsc2UsIGZuOiAodikgPT4gdi5zb21lKCh4KSA9PiB4KSB9LFxuICBOT1I6IHsgbWluOiAyLCBzaGFwZTogXCJPUlwiLCBpbnY6IHRydWUsIGZuOiAodikgPT4gIXYuc29tZSgoeCkgPT4geCkgfSxcbiAgWE9SOiB7IG1pbjogMiwgc2hhcGU6IFwiWE9SXCIsIGludjogZmFsc2UsIGZuOiAodikgPT4gdi5maWx0ZXIoKHgpID0+IHgpLmxlbmd0aCAlIDIgPT09IDEgfSxcbiAgWE5PUjogeyBtaW46IDIsIHNoYXBlOiBcIlhPUlwiLCBpbnY6IHRydWUsIGZuOiAodikgPT4gdi5maWx0ZXIoKHgpID0+IHgpLmxlbmd0aCAlIDIgPT09IDAgfSxcbiAgTk9UOiB7IG1pbjogMSwgbWF4OiAxLCBzaGFwZTogXCJCVUZcIiwgaW52OiB0cnVlLCBmbjogKHYpID0+ICF2WzBdIH0sXG4gIEJVRjogeyBtaW46IDEsIG1heDogMSwgc2hhcGU6IFwiQlVGXCIsIGludjogZmFsc2UsIGZuOiAodikgPT4gISF2WzBdIH0sXG4gIE1VWDogeyBcbiAgICBtaW46IDMsIFxuICAgIHNoYXBlOiBcIk1VWFwiLCBcbiAgICBpbnY6IGZhbHNlLCBcbiAgICBmbjogKHYpID0+IHtcbiAgICAgIGNvbnN0IG4gPSB2Lmxlbmd0aDtcbiAgICAgIGxldCBrID0gMTtcbiAgICAgIHdoaWxlICgoMSA8PCBrKSArIGsgPCBuKSBrKys7XG4gICAgICBjb25zdCBkYXRhID0gdi5zbGljZSgwLCBuIC0gayk7XG4gICAgICBsZXQgaWR4ID0gMDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgazsgaSsrKSBpZHggPSAoaWR4IDw8IDEpIHwgKHZbbiAtIGsgKyBpXSA/IDEgOiAwKTtcbiAgICAgIHJldHVybiAhIWRhdGFbaWR4XTtcbiAgICB9IFxuICB9XG59O1xuXG5leHBvcnQgY29uc3QgQ1VTVE9NX0dBVEVTID0ge307XG5cbmV4cG9ydCBmdW5jdGlvbiByZXNldEN1c3RvbU11eGVzKCkge1xuICBPYmplY3Qua2V5cyhDVVNUT01fR0FURVMpLmZvckVhY2goayA9PiB7XG4gICAgZGVsZXRlIEdBVEVTW2tdO1xuICAgIGRlbGV0ZSBDVVNUT01fR0FURVNba107XG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZGVmaW5lQ3VzdG9tTXV4KG5hbWUsIG9wcykge1xuICBjb25zdCBudW1PcHMgPSBvcHMubGVuZ3RoO1xuICBpZiAobnVtT3BzIDwgMiB8fCAobnVtT3BzICYgKG51bU9wcyAtIDEpKSAhPT0gMCkge1xuICAgIHRocm93IG5ldyBFcnJvcihgQ3VzdG9tIE1VWCBcIiR7bmFtZX1cIiBuZWVkcyBhIHBvd2VyIG9mIDIgb3BlcmF0aW9ucyAoMiwgNCwgOCkuIEdvdCAke251bU9wc30uYCk7XG4gIH1cbiAgY29uc3Qgc2VsQml0cyA9IE1hdGgubG9nMihudW1PcHMpO1xuICBmb3IgKGNvbnN0IG9wIG9mIG9wcykge1xuICAgIGlmICghR0FURVNbb3BdKSB0aHJvdyBuZXcgRXJyb3IoYEN1c3RvbSBNVVggXCIke25hbWV9XCIgaGFzIGFuIHVua25vd24gZ2F0ZSBvcGVyYXRpb246IFwiJHtvcH1cImApO1xuICB9XG4gIFxuICBDVVNUT01fR0FURVNbbmFtZV0gPSB7XG4gICAgbWluOiAyICsgc2VsQml0cyxcbiAgICBtYXg6IDIgKyBzZWxCaXRzLFxuICAgIHNoYXBlOiBcIk1VWFwiLFxuICAgIGludjogZmFsc2UsXG4gICAgaXNDdXN0b206IHRydWUsXG4gICAgZm46ICh2KSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gdi5zbGljZSgwLCAyKTtcbiAgICAgIGxldCBzZWwgPSAwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWxCaXRzOyBpKyspIHNlbCA9IChzZWwgPDwgMSkgfCAodlsyICsgaV0gPyAxIDogMCk7XG4gICAgICByZXR1cm4gR0FURVNbb3BzW3NlbF1dLmZuKGRhdGEpO1xuICAgIH1cbiAgfTtcbiAgR0FURVNbbmFtZV0gPSBDVVNUT01fR0FURVNbbmFtZV07XG59XG5cbmV4cG9ydCBjb25zdCBJTlZFUlNFID0geyBBTkQ6IFwiTkFORFwiLCBOQU5EOiBcIkFORFwiLCBPUjogXCJOT1JcIiwgTk9SOiBcIk9SXCIsIFhPUjogXCJYTk9SXCIsIFhOT1I6IFwiWE9SXCIgfTtcbmV4cG9ydCBjb25zdCBCQVNFID0geyBBTkQ6IFwiQU5EXCIsIE5BTkQ6IFwiQU5EXCIsIE9SOiBcIk9SXCIsIE5PUjogXCJPUlwiLCBYT1I6IFwiWE9SXCIsIFhOT1I6IFwiWE9SXCIgfTtcbmV4cG9ydCBjb25zdCBJTlZFUlRJTkcgPSB7IE5BTkQ6IDEsIE5PUjogMSwgWE5PUjogMSwgTk9UOiAxIH07IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL2NvbnN0YW50cy5qc1xuZXhwb3J0IGNvbnN0IEhBUkRfTUFYX0lOUFVUUyA9IDMyO1xuZXhwb3J0IGNvbnN0IEhBUkRfTUFYX0dBVEVTID0gMjU2O1xuZXhwb3J0IGNvbnN0IEFOQUxZU0lTX01BWF9JTlBVVFMgPSAxMjtcbmV4cG9ydCBjb25zdCBNQVhfR0FURV9GQU5JTiA9IDY7XG5cbmV4cG9ydCBjb25zdCBIQVJEX01BWF9NVVhfSU5QVVRTID0gMTY7XG5leHBvcnQgY29uc3QgREVGQVVMVF9NQVhfTVVYX0lOUFVUUyA9IDg7XG5cbmV4cG9ydCBjb25zdCBJRF9SRSA9IC9eW0EtWmEtel9dW0EtWmEtejAtOV9dKiQvO1xuZXhwb3J0IGNvbnN0IGNsYW1wID0gKHgsIGxvLCBoaSkgPT4gTWF0aC5taW4oaGksIE1hdGgubWF4KGxvLCB4KSk7XG5leHBvcnQgY29uc3QgREVGQVVMVF9NQVhfSU5QVVRTID0gMTI7XG5leHBvcnQgY29uc3QgREVGQVVMVF9NQVhfR0FURVMgPSA2NDtcbmV4cG9ydCBjb25zdCBSRURVQ0VfTUVUSE9EUyA9IFtcInN0cnVjdHVyYWxcIiwgXCJiZXN0XCIsIFwic29wXCIsIFwicG9zXCIsIFwibmFuZFwiLCBcIm5vclwiXTtcbmV4cG9ydCBjb25zdCBUSU1JTkdfVklFV1MgPSBbXCJncmFwaFwiLCBcImFuaW1hdGlvblwiLCBcImJvdGhcIl07IiwgImltcG9ydCB7IFxuICBUSU1JTkdfVklFV1MsIFJFRFVDRV9NRVRIT0RTLCBERUZBVUxUX01BWF9HQVRFUywgREVGQVVMVF9NQVhfSU5QVVRTLCBcbiAgSURfUkUsIE1BWF9HQVRFX0ZBTklOLCBIQVJEX01BWF9HQVRFUywgSEFSRF9NQVhfSU5QVVRTLCBcbiAgREVGQVVMVF9NQVhfTVVYX0lOUFVUUywgSEFSRF9NQVhfTVVYX0lOUFVUUyBcbn0gZnJvbSBcIi4vY29uc3RhbnRzLmpzXCI7XG5pbXBvcnQgeyBHQVRFUywgcmVzZXRDdXN0b21NdXhlcywgZGVmaW5lQ3VzdG9tTXV4IH0gZnJvbSBcIi4vZ2F0ZXMuanNcIjtcblxudmFyIFBBUlRTID0gW1widGFibGVcIiwgXCJleHByXCIsIFwiZGlhZ3JhbVwiLCBcImttYXBcIiwgXCJ0aW1pbmdcIl07XG52YXIgRElSRUNUSVZFX0xJU1QgPSBcIkBoZWxwLCBAaGlkZSwgQHNob3csIEBzaW1wbGlmeSAoQHJlZHVjZSksIEBidWJibGVzLCBAY29tcGFjdCwgQGRlbGF5LCBAdGltaW5nLWdyYXBoLCBAdGltaW5nLWFuaW1hdGlvbiwgQHRpbWluZy1ib3RoXCI7XG5cbmZ1bmN0aW9uIGFwcGx5RGlyZWN0aXZlKGxpbmUsIG4sIG8pIHtcbiAgY29uc3QgbSA9IGxpbmUubWF0Y2goL15AKFtcXHctXSspXFxzKiguKikkLyk7XG4gIGlmICghbSkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IG1hbGZvcm1lZCBkaXJlY3RpdmVgKTtcbiAgbGV0IG5hbWUgPSBtWzFdLnRvTG93ZXJDYXNlKCk7XG4gIGNvbnN0IGFyZ3MgPSBtWzJdLnRvTG93ZXJDYXNlKCkuc3BsaXQoL1ssXFxzXSsvKS5maWx0ZXIoQm9vbGVhbik7XG4gIGlmIChuYW1lID09PSBcInJlZHVjZVwiKSBuYW1lID0gXCJzaW1wbGlmeVwiO1xuICBpZiAobmFtZS5zdGFydHNXaXRoKFwidGltaW5nLVwiKSkge1xuICAgIGFyZ3MudW5zaGlmdChuYW1lLnNsaWNlKDcpKTtcbiAgICBuYW1lID0gXCJ0aW1pbmdcIjtcbiAgfVxuICBzd2l0Y2ggKG5hbWUpIHtcbiAgICBjYXNlIFwiaGVscFwiOiBvLmhlbHAgPSB0cnVlOyBicmVhaztcbiAgICBjYXNlIFwidGltaW5nXCI6IHtcbiAgICAgIGNvbnN0IGEgPSBhcmdzWzBdIHx8IFwiZ3JhcGhcIjtcbiAgICAgIGlmICghVElNSU5HX1ZJRVdTLmluY2x1ZGVzKGEpKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogdXNlIEB0aW1pbmctZ3JhcGgsIEB0aW1pbmctYW5pbWF0aW9uIG9yIEB0aW1pbmctYm90aGApO1xuICAgICAgby50aW1pbmcgPSBhO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICAgIGNhc2UgXCJoaWRlXCI6XG4gICAgY2FzZSBcInNob3dcIjpcbiAgICAgIGlmICghYXJncy5sZW5ndGgpIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBcIkAke25hbWV9XCIgbmVlZHM6ICR7UEFSVFMuam9pbihcIiwgXCIpfWApO1xuICAgICAgYXJncy5mb3JFYWNoKChhKSA9PiB7XG4gICAgICAgIGlmICghUEFSVFMuaW5jbHVkZXMoYSkpIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBjYW5ub3QgJHtuYW1lfSBcIiR7YX1cIiAoJHtQQVJUUy5qb2luKFwiLCBcIil9KWApO1xuICAgICAgICAobmFtZSA9PT0gXCJoaWRlXCIgPyBvLmhpZGUgOiBvLnNob3cpLmFkZChhKTtcbiAgICAgICAgKG5hbWUgPT09IFwiaGlkZVwiID8gby5zaG93IDogby5oaWRlKS5kZWxldGUoYSk7XG4gICAgICB9KTtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgXCJzaW1wbGlmeVwiOiB7XG4gICAgICBjb25zdCBhID0gYXJnc1swXSB8fCBcInN0cnVjdHVyYWxcIjtcbiAgICAgIGlmIChhID09PSBcIm9mZlwiKSBvLnNpbXBsaWZ5ID0gXCJvZmZcIjtcbiAgICAgIGVsc2UgaWYgKFJFRFVDRV9NRVRIT0RTLmluY2x1ZGVzKGEpKSBvLnNpbXBsaWZ5ID0gYTtcbiAgICAgIGVsc2UgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IFwiQHNpbXBsaWZ5XCIgdGFrZXMgJHtSRURVQ0VfTUVUSE9EUy5qb2luKFwiLCBcIil9IG9yIG9mZmApO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICAgIGNhc2UgXCJidWJibGVzXCI6IG8uYnViYmxlcyA9IGFyZ3NbMF0gIT09IFwib2ZmXCI7IGJyZWFrO1xuICAgIGNhc2UgXCJjb21wYWN0XCI6IG8uY29tcGFjdCA9IGFyZ3NbMF0gIT09IFwib2ZmXCI7IGJyZWFrO1xuICAgIGNhc2UgXCJkZWxheVwiOiB7XG4gICAgICBjb25zdCBhID0gYXJnc1swXTtcbiAgICAgIGlmIChhID09PSBcIm9mZlwiKSBvLmRlbGF5ID0gMDtcbiAgICAgIGVsc2UgaWYgKGEgPT09IFwicmFuZG9tXCIpIG8uZGVsYXkgPSAtMTtcbiAgICAgIGVsc2Uge1xuICAgICAgICBjb25zdCB4ID0gTnVtYmVyKGEpO1xuICAgICAgICBpZiAoIWEgfHwgIU51bWJlci5pc0Zpbml0ZSh4KSB8fCB4IDwgLTEgfHwgeCA+IDMwKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogXCJAZGVsYXlcIiB0YWtlcyBzZWNvbmRzICgwLTMwKSwgcmFuZG9tIG9yIG9mZmApO1xuICAgICAgICBvLmRlbGF5ID0geCA8IDAgPyAtMSA6IHg7XG4gICAgICB9XG4gICAgICBicmVhaztcbiAgICB9XG4gICAgZGVmYXVsdDpcbiAgICAgIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiB1bmtub3duIGRpcmVjdGl2ZSBcIkAke25hbWV9XCIuIEF2YWlsYWJsZTogJHtESVJFQ1RJVkVfTElTVH1gKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gYXNzZW1ibGUoZ2F0ZXMsIGlucHV0cykge1xuICBjb25zdCBkcml2ZXIgPSB7fTtcbiAgZ2F0ZXMuZm9yRWFjaCgoZykgPT4geyBkcml2ZXJbZy5vdXRdID0gZzsgfSk7XG4gIGNvbnN0IHVzZWQgPSBuZXcgU2V0KCk7XG4gIGdhdGVzLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKHgpID0+IHVzZWQuYWRkKHgpKSk7XG4gIGlmICghaW5wdXRzKSB7XG4gICAgaW5wdXRzID0gW107XG4gICAgZ2F0ZXMuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgoeCkgPT4ge1xuICAgICAgaWYgKCFkcml2ZXJbeF0gJiYgIWlucHV0cy5pbmNsdWRlcyh4KSkgaW5wdXRzLnB1c2goeCk7XG4gICAgfSkpO1xuICB9XG4gIGNvbnN0IGtub3duID0gbmV3IFNldChpbnB1dHMpO1xuICBjb25zdCBvcmRlciA9IFtdO1xuICBsZXQgcGVuZGluZyA9IGdhdGVzLnNsaWNlKCk7XG4gIHdoaWxlIChwZW5kaW5nLmxlbmd0aCkge1xuICAgIGNvbnN0IHJlYWR5ID0gcGVuZGluZy5maWx0ZXIoKGcpID0+IGcuaW5zLmV2ZXJ5KCh4KSA9PiBrbm93bi5oYXMoeCkpKTtcbiAgICBpZiAoIXJlYWR5Lmxlbmd0aCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKFwiTG9vcCBkZXRlY3RlZCAoY29tYmluYXRpb25hbCBmZWVkYmFjaykgaW52b2x2aW5nOiBcIiArIHBlbmRpbmcubWFwKChnKSA9PiBnLm91dCkuam9pbihcIiwgXCIpKTtcbiAgICB9XG4gICAgcmVhZHkuZm9yRWFjaCgoZykgPT4ge1xuICAgICAga25vd24uYWRkKGcub3V0KTtcbiAgICAgIG9yZGVyLnB1c2goZyk7XG4gICAgfSk7XG4gICAgcGVuZGluZyA9IHBlbmRpbmcuZmlsdGVyKChnKSA9PiAhcmVhZHkuaW5jbHVkZXMoZykpO1xuICB9XG4gIGNvbnN0IG91dHB1dHMgPSBnYXRlcy5tYXAoKGcpID0+IGcub3V0KS5maWx0ZXIoKHgpID0+ICF1c2VkLmhhcyh4KSk7XG4gIGNvbnN0IG1pZGRsZXMgPSBnYXRlcy5tYXAoKGcpID0+IGcub3V0KS5maWx0ZXIoKHgpID0+IHVzZWQuaGFzKHgpKTtcbiAgcmV0dXJuIHsgZ2F0ZXMsIG9yZGVyLCBpbnB1dHMsIG91dHB1dHMsIG1pZGRsZXMsIGRyaXZlciwgdXNlZCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2Uoc3JjLCBsaW1pdHMpIHtcbiAgcmVzZXRDdXN0b21NdXhlcygpOyBcbiAgXG4gIGxpbWl0cyA9IE9iamVjdC5hc3NpZ24oeyBcbiAgICBtYXhJbnB1dHM6IERFRkFVTFRfTUFYX0lOUFVUUywgXG4gICAgbWF4R2F0ZXM6IERFRkFVTFRfTUFYX0dBVEVTLFxuICAgIG1heE11eElucHV0czogREVGQVVMVF9NQVhfTVVYX0lOUFVUUyBcbiAgfSwgbGltaXRzKTtcbiAgXG4gIGNvbnN0IGdhdGVzID0gW107XG4gIGNvbnN0IGRyaXZlciA9IHt9O1xuICBjb25zdCBvcHRzID0geyBoaWRlOiBuZXcgU2V0KCksIHNob3c6IG5ldyBTZXQoKSwgc2ltcGxpZnk6IG51bGwsIGJ1YmJsZXM6IG51bGwsIGRlbGF5OiBudWxsLCBjb21wYWN0OiBudWxsLCB0aW1pbmc6IG51bGwsIGhlbHA6IGZhbHNlIH07XG4gIFxuICBzcmMuc3BsaXQoXCJcXG5cIikuZm9yRWFjaCgocmF3LCBpKSA9PiB7XG4gICAgY29uc3QgbGluZSA9IHJhdy5yZXBsYWNlKC8oI3xcXC9cXC8pLiokLywgXCJcIikudHJpbSgpO1xuICAgIGlmICghbGluZSkgcmV0dXJuO1xuICAgIGNvbnN0IG4gPSBpICsgMTtcbiAgICBpZiAobGluZVswXSA9PT0gXCJAXCIpIHtcbiAgICAgIGFwcGx5RGlyZWN0aXZlKGxpbmUsIG4sIG9wdHMpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG11eERlZiA9IGxpbmUubWF0Y2goL14oW0EtWmEtel9dW0EtWmEtejAtOV9dKilcXHMqPVxccypNVVhcXHMqXFwoKFteKV0rKVxcKSQvaSk7XG4gICAgaWYgKG11eERlZikge1xuICAgICAgY29uc3QgbmFtZSA9IG11eERlZlsxXTtcbiAgICAgIGNvbnN0IG9wcyA9IG11eERlZlsyXS5zcGxpdChcIixcIikubWFwKHMgPT4gcy50cmltKCkudG9VcHBlckNhc2UoKSk7XG4gICAgICB0cnkge1xuICAgICAgICBkZWZpbmVDdXN0b21NdXgobmFtZSwgb3BzKTtcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06ICR7ZS5tZXNzYWdlfWApO1xuICAgICAgfVxuICAgICAgcmV0dXJuOyBcbiAgICB9XG4gICAgXG4gICAgY29uc3QgbSA9IGxpbmUubWF0Y2goL15cXCgoW14pXSopXFwpXFxzKihbQS1aYS16JnxeIX5dKylcXHMqXFwoKFteKV0qKVxcKSQvKTtcbiAgICBpZiAoIW0pIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBleHBlY3RlZCBcIihpbnB1dHMpIEdBVEUgKG91dHB1dClcImApO1xuICAgIFxuICAgIGNvbnN0IGlucyA9IG1bMV0uc3BsaXQoL1ssXFxzXSsvKS5tYXAoKHgpID0+IHgudHJpbSgpKS5maWx0ZXIoQm9vbGVhbik7XG4gICAgY29uc3Qgb3V0cyA9IG1bM10uc3BsaXQoL1ssXFxzXSsvKS5tYXAoKHgpID0+IHgudHJpbSgpKS5maWx0ZXIoQm9vbGVhbik7XG4gICAgXG4gICAgbGV0IHJhd1R5cGUgPSBtWzJdLnRyaW0oKTtcbiAgICBsZXQgdXBwZXJUeXBlID0gcmF3VHlwZS50b1VwcGVyQ2FzZSgpO1xuICAgIFxuICAgIGNvbnN0IEFMSUFTRVMgPSB7IFxuICAgICAgXCImXCI6IFwiQU5EXCIsIFwiJiZcIjogXCJBTkRcIiwgXG4gICAgICBcInxcIjogXCJPUlwiLCBcInx8XCI6IFwiT1JcIiwgXG4gICAgICBcIl5cIjogXCJYT1JcIiwgXG4gICAgICBcIiFcIjogXCJOT1RcIiwgXCJ+XCI6IFwiTk9UXCIsIFxuICAgICAgXCJNVUxUSVBMRVhFUlwiOiBcIk1VWFwiLCBcIk1VWFwiOiBcIk1VWFwiIFxuICAgIH07XG4gICAgXG4gICAgbGV0IHR5cGUgPSBBTElBU0VTW3VwcGVyVHlwZV0gfHwgdXBwZXJUeXBlO1xuICAgIGxldCBzcGVjID0gR0FURVNbdHlwZV07XG4gICAgXG4gICAgaWYgKCFzcGVjICYmIEdBVEVTW3Jhd1R5cGVdKSB7XG4gICAgICB0eXBlID0gcmF3VHlwZTtcbiAgICAgIHNwZWMgPSBHQVRFU1tyYXdUeXBlXTtcbiAgICB9XG5cbiAgICBpZiAoIXNwZWMpIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiB1bmtub3duIGdhdGUgXCIke21bMl19XCIuIEF2YWlsYWJsZTogJHtPYmplY3Qua2V5cyhHQVRFUykuam9pbihcIiwgXCIpfWApO1xuICAgIGlmIChvdXRzLmxlbmd0aCAhPT0gMSkgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IGEgZ2F0ZSBuZWVkcyBleGFjdGx5IG9uZSBvdXRwdXQgc2lnbmFsYCk7XG4gICAgaWYgKGlucy5sZW5ndGggPCBzcGVjLm1pbikgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06ICR7dHlwZX0gbmVlZHMgYXQgbGVhc3QgJHtzcGVjLm1pbn0gaW5wdXQocylgKTtcbiAgICBpZiAoc3BlYy5tYXggJiYgaW5zLmxlbmd0aCA+IHNwZWMubWF4KSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogJHt0eXBlfSB0YWtlcyBhdCBtb3N0ICR7c3BlYy5tYXh9IGlucHV0c2ApO1xuICAgIFxuICAgIGlmICh0eXBlID09PSBcIk1VWFwiIHx8IEdBVEVTW3R5cGVdLnNoYXBlID09PSBcIk1VWFwiKSB7XG4gICAgICBpZiAoaW5zLmxlbmd0aCA+IGxpbWl0cy5tYXhNdXhJbnB1dHMgJiYgIUdBVEVTW3R5cGVdLmlzQ3VzdG9tKSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBNVVggdGFrZXMgYXQgbW9zdCAke2xpbWl0cy5tYXhNdXhJbnB1dHN9IGlucHV0cy4gKFJhaXNlIFwiTWF4IE1VWCBpbnB1dHNcIiBpbiBzZXR0aW5ncylgKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGlucy5sZW5ndGggPiBNQVhfR0FURV9GQU5JTikge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKGBMaW5lICR7bn06IGF0IG1vc3QgJHtNQVhfR0FURV9GQU5JTn0gaW5wdXRzIHBlciBnYXRlYCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB4IG9mIFsuLi5pbnMsIC4uLm91dHNdKSB7XG4gICAgICBpZiAoIUlEX1JFLnRlc3QoeCkpIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBpbnZhbGlkIHNpZ25hbCBuYW1lIFwiJHt4fVwiYCk7XG4gICAgfVxuICAgIFxuICAgIGNvbnN0IG91dCA9IG91dHNbMF07XG4gICAgaWYgKGlucy5pbmNsdWRlcyhvdXQpKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogXCIke291dH1cIiBmZWVkcyBiYWNrIGludG8gaXRzIG93biBnYXRlYCk7XG4gICAgaWYgKGRyaXZlcltvdXRdKSB0aHJvdyBuZXcgRXJyb3IoYExpbmUgJHtufTogc2lnbmFsIFwiJHtvdXR9XCIgaXMgYWxyZWFkeSBkcml2ZW4gYnkgYW5vdGhlciBnYXRlYCk7XG4gICAgaWYgKGdhdGVzLmxlbmd0aCA+PSBsaW1pdHMubWF4R2F0ZXMpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcihgTGluZSAke259OiBtb3JlIHRoYW4gJHtsaW1pdHMubWF4R2F0ZXN9IGdhdGVzIChyYWlzZSBcIk1heCBnYXRlc1wiIGluIHRoZSBwbHVnaW4gc2V0dGluZ3MsIHVwIHRvICR7SEFSRF9NQVhfR0FURVN9KWApO1xuICAgIH1cbiAgICBcbiAgICBjb25zdCBnYXRlID0geyB0eXBlLCBpbnMsIG91dCwgbGluZTogbiB9O1xuICAgIGRyaXZlcltvdXRdID0gZ2F0ZTtcbiAgICBnYXRlcy5wdXNoKGdhdGUpO1xuICB9KTtcbiAgXG4gIGlmICghZ2F0ZXMubGVuZ3RoKSB7XG4gICAgaWYgKG9wdHMuaGVscCkgcmV0dXJuIHsgZ2F0ZXM6IFtdLCBvcmRlcjogW10sIGlucHV0czogW10sIG91dHB1dHM6IFtdLCBtaWRkbGVzOiBbXSwgZHJpdmVyOiB7fSwgdXNlZDogbmV3IFNldCgpLCBvcHRzLCBlbXB0eTogdHJ1ZSB9O1xuICAgIHRocm93IG5ldyBFcnJvcihcIkVtcHR5IGNpcmN1aXQuIEV4YW1wbGU6IChhLGIpIEFORCAoeSkgICAob3IgYWRkIEBoZWxwIGZvciBhIHJlZmVyZW5jZSlcIik7XG4gIH1cbiAgXG4gIGNvbnN0IGMgPSBhc3NlbWJsZShnYXRlcyk7XG4gIGlmIChjLmlucHV0cy5sZW5ndGggPiBsaW1pdHMubWF4SW5wdXRzKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKGBUb28gbWFueSBpbnB1dHMgKCR7Yy5pbnB1dHMubGVuZ3RofSwgbWF4ICR7bGltaXRzLm1heElucHV0c30pLiBSYWlzZSBcIk1heCBpbnB1dHNcIiBpbiB0aGUgcGx1Z2luIHNldHRpbmdzICh1cCB0byAke0hBUkRfTUFYX0lOUFVUU30pLmApO1xuICB9XG4gIGMub3B0cyA9IG9wdHM7XG4gIHJldHVybiBjO1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvaTE4bi5qc1xuaW1wb3J0IHsgbW9tZW50IH0gZnJvbSBcIm9ic2lkaWFuXCI7XG5pbXBvcnQgeyBMT0NBTEVTIH0gZnJvbSBcIi4vbG9jYWxlcy5qc1wiO1xuXG5sZXQgb3ZlcnJpZGVMYW5nID0gXCJhdXRvXCI7XG5cbmV4cG9ydCBmdW5jdGlvbiBzZXRMYW5ndWFnZShsYW5nKSB7XG4gIG92ZXJyaWRlTGFuZyA9IGxhbmcgfHwgXCJhdXRvXCI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRMYW5ndWFnZSgpIHtcbiAgaWYgKG92ZXJyaWRlTGFuZyAhPT0gXCJhdXRvXCIpIHJldHVybiBvdmVycmlkZUxhbmc7XG4gIHJldHVybiBtb21lbnQubG9jYWxlKCkuc2xpY2UoMCwgMik7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0KGtleSwgLi4uYXJncykge1xuICBjb25zdCBsYW5nID0gZ2V0TGFuZ3VhZ2UoKTtcbiAgY29uc3QgZGljdCA9IExPQ0FMRVNbbGFuZ10gfHwgTE9DQUxFU1snZW4nXTtcbiAgbGV0IHRleHQgPSBkaWN0W2tleV0gfHwgTE9DQUxFU1snZW4nXVtrZXldIHx8IGtleTtcbiAgXG4gIGFyZ3MuZm9yRWFjaCgoYXJnLCBpKSA9PiB7XG4gICAgdGV4dCA9IHRleHQucmVwbGFjZShgeyR7aX19YCwgYXJnKTtcbiAgfSk7XG4gIFxuICByZXR1cm4gdGV4dDtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL2xvY2FsZXMuanNcbmV4cG9ydCBjb25zdCBOTFBfR0FURVMgPSB7XG4gIGVuOiB7IGFuZDogXCJBTkRcIiwgb3I6IFwiT1JcIiwgbm90OiBcIk5PVFwiLCB4b3I6IFwiWE9SXCIsIG5hbmQ6IFwiTkFORFwiLCBub3I6IFwiTk9SXCIsIHhub3I6IFwiWE5PUlwiIH0sXG4gIGl0OiB7IGU6IFwiQU5EXCIsIG86IFwiT1JcIiwgbm9uOiBcIk5PVFwiLCBcIm8gZXNjbHVzaXZvXCI6IFwiWE9SXCIsIFwibm9uIGVcIjogXCJOQU5EXCIsIFwibm9uIG9cIjogXCJOT1JcIiB9LFxuICBlczogeyB5OiBcIkFORFwiLCBvOiBcIk9SXCIsIG5vOiBcIk5PVFwiLCBcIm8gZXhjbHVzaXZvXCI6IFwiWE9SXCIgfSxcbiAgZnI6IHsgZXQ6IFwiQU5EXCIsIG91OiBcIk9SXCIsIG5vbjogXCJOT1RcIiwgXCJvdSBleGNsdXNpZlwiOiBcIlhPUlwiIH0sXG4gIGRlOiB7IHVuZDogXCJBTkRcIiwgb2RlcjogXCJPUlwiLCBuaWNodDogXCJOT1RcIiwgXCJleGtsdXNpdiBvZGVyXCI6IFwiWE9SXCIgfSxcbiAgcnU6IHsgXHUwNDM4OiBcIkFORFwiLCBcdTA0MzhcdTA0M0JcdTA0Mzg6IFwiT1JcIiwgXHUwNDNEXHUwNDM1OiBcIk5PVFwiIH0sXG4gIHpoOiB7IFx1NEUwRTogXCJBTkRcIiwgXHU2MjE2OiBcIk9SXCIsIFx1OTc1RTogXCJOT1RcIiwgXHU1RjAyXHU2MjE2OiBcIlhPUlwiLCBcdTU0OEM6IFwiQU5EXCIgfVxufTtcblxuZXhwb3J0IGNvbnN0IExPQ0FMRVMgPSB7XG4gIGVuOiB7XG4gICAgc2V0X2Rlc2M6IFwiQ2hhbmdlcyBhcHBseSBpbW1lZGlhdGVseSB0byBvcGVuIG5vdGVzLiBBZGQgQGhlbHAgdG8gYSBsb2dpYyBibG9jayBmb3IgYSBmdWxsIHJlZmVyZW5jZS5cIixcbiAgICBzZXRfbGFuZ3VhZ2U6IFwiTGFuZ3VhZ2VcIixcbiAgICBzZXRfbGFuZ3VhZ2VfZGVzYzogXCJDaG9vc2UgdGhlIGxhbmd1YWdlIGZvciB0aGUgcGx1Z2luIGludGVyZmFjZS4gKExvZ2ljIHN5bnRheCByZW1haW5zIGluIEVuZ2xpc2gpLlwiLFxuICAgIHNldF9sYW5nX2F1dG86IFwiQXV0byAoRm9sbG93IE9ic2lkaWFuKVwiLFxuICAgIHNldF9sYW5nX2VuOiBcIkVuZ2xpc2hcIiwgc2V0X2xhbmdfaXQ6IFwiSXRhbGlhbm9cIiwgc2V0X2xhbmdfZXM6IFwiRXNwYVx1MDBGMW9sXCIsIHNldF9sYW5nX2ZyOiBcIkZyYW5cdTAwRTdhaXNcIiwgc2V0X2xhbmdfZGU6IFwiRGV1dHNjaFwiLCBzZXRfbGFuZ19ydTogXCJcdTA0MjBcdTA0NDNcdTA0NDFcdTA0NDFcdTA0M0FcdTA0MzhcdTA0MzlcIiwgc2V0X2xhbmdfemg6IFwiXHU0RTJEXHU2NTg3XCIsXG4gICAgY21kX2luc2VydDogXCJJbnNlcnQgbG9naWMgYmxvY2tcIixcbiAgICBjbWRfaGVscDogXCJJbnNlcnQgaGVscCBibG9jayAoQGhlbHApXCIsXG4gICAgY21kX3RlbXBsYXRlOiBcIkluc2VydCBsb2dpYyBibG9jayBmcm9tIHRlbXBsYXRlXHUyMDI2XCIsXG4gICAgY21kX3dyYXA6IFwiV3JhcCBzZWxlY3Rpb24gaW4gbG9naWMgYmxvY2tcIixcbiAgICBjbWRfbmF0dXJhbDogXCJXcml0ZSBjaXJjdWl0IGluIHBsYWluIGxhbmd1YWdlXCIsXG4gICAgY21kX2dhdGU6IFwiSW5zZXJ0IGdhdGUgbGluZTogezB9XCIsXG4gICAgY21kX2RpcmVjdGl2ZTogXCJJbnNlcnQgZGlyZWN0aXZlOiB7MH1cIixcbiAgICBubHBfdGl0bGU6IFwiV3JpdGUgY2lyY3VpdCBpbiBwbGFpbiBsYW5ndWFnZVwiLFxuICAgIG5scF9kZXNjOiBcIkRlc2NyaWJlIHlvdXIgY2lyY3VpdCAoZS5nLiwgJ2FuIEFORCBnYXRlIHdpdGggaW5wdXRzIGEgYW5kIGIsIHNlbmQgaXQgdG8gYW4gT1IgZ2F0ZSB3aXRoIGMnKTpcIixcbiAgICBubHBfYnRuOiBcIkdlbmVyYXRlIENpcmN1aXRcIixcbiAgICBubHBfZXJyOiBcIkNvdWxkIG5vdCBwYXJzZTogezB9XCIsXG4gICAgc2V0X2xpbWl0czogXCJMaW1pdHNcIixcbiAgICBzZXRfbWF4X2lucHV0czogXCJNYXggaW5wdXRzIGF0IGEgdGltZVwiLFxuICAgIHNldF9tYXhfaW5wdXRzX2Rlc2M6IFwiQ2lyY3VpdHMgd2l0aCBtb3JlIGlucHV0cyBzaG93IGFuIGVycm9yLiAxIHRvIHswfS4gVHJ1dGggdGFibGVzLCBLYXJuYXVnaCBtYXBzIGFuZCBzaW1wbGlmaWNhdGlvbiBhcmUgb25seSBhdmFpbGFibGUgdXAgdG8gezF9IGlucHV0cyAoMl5uIHJvd3MpLlwiLFxuICAgIHNldF9tYXhfZ2F0ZXM6IFwiTWF4IGdhdGVzIGF0IGEgdGltZVwiLFxuICAgIHNldF9tYXhfZ2F0ZXNfZGVzYzogXCIxIHRvIHswfS5cIixcbiAgICBzZXRfbWF4X211eDogXCJNYXggTVVYIGlucHV0c1wiLFxuICAgIHNldF9tYXhfbXV4X2Rlc2M6IFwiVGhlIG1heGltdW0gbnVtYmVyIG9mIGlucHV0cyBhIHNpbmdsZSBNVVggZ2F0ZSBjYW4gdGFrZS4gMiB0byB7MH0uXCIsXG4gICAgc2V0X2Rpc3BsYXk6IFwiRGlzcGxheVwiLFxuICAgIHNldF9zaG93X3RhYmxlOiBcIlNob3cgdHJ1dGggdGFibGUgYXV0b21hdGljYWxseVwiLFxuICAgIHNldF9zaG93X3RhYmxlX2Rlc2M6IFwiUGVyIGJsb2NrIHlvdSBjYW4gb3ZlcnJpZGUgd2l0aCBcXFwiQGhpZGUgdGFibGVcXFwiIG9yIFxcXCJAc2hvdyB0YWJsZVxcXCIuXCIsXG4gICAgc2V0X3Nob3dfZXhwcjogXCJTaG93IGJvb2xlYW4gZXhwcmVzc2lvbnNcIixcbiAgICBzZXRfc2hvd19rbWFwOiBcIlNob3cgS2FybmF1Z2ggbWFwc1wiLFxuICAgIHNldF9zaG93X2ttYXBfZGVzYzogXCIyIHRvIDYgaW5wdXRzLiBHcm91cHMgY29tZSBmcm9tIHRoZSBRdWluZVx1MjAxM01jQ2x1c2tleSByZXN1bHQuXCIsXG4gICAgc2V0X2NvbXBhY3Q6IFwiQ29sbGFwc2UgXFxcImRvbid0IGNhcmVcXFwiIHJvd3MgaW4gdGhlIHRydXRoIHRhYmxlXCIsXG4gICAgc2V0X2NvbXBhY3RfZGVzYzogXCJSb3dzIHdob3NlIG91dHB1dHMgZG8gbm90IGRlcGVuZCBvbiBzb21lIGlucHV0cyBhcmUgbWVyZ2VkIGFuZCBzaG93biB3aXRoIFguXCIsXG4gICAgc2V0X2J1YmJsZXM6IFwiQnViYmxlIHB1c2hpbmcgdmlld1wiLFxuICAgIHNldF9idWJibGVzX2Rlc2M6IFwiRHJhd3MgZWFjaCBnYXRlIHdpdGggdGhlIERlIE1vcmdhbiBzeW1ib2wgdGhhdCBtYWtlcyBpdHMgYnViYmxlcyBtYXRjaCB0aGUgbmV4dCBnYXRlLlwiLFxuICAgIHNldF90aW1pbmc6IFwiVGltaW5nXCIsXG4gICAgc2V0X2RlbGF5OiBcIlNpbXVsYXRlIGdhdGUgZGVsYXlzXCIsXG4gICAgc2V0X2RlbGF5X2Rlc2M6IFwiU2lnbmFscyBwcm9wYWdhdGUgdGhyb3VnaCB0aGUgZ2F0ZXMgb25lIHN0ZXAgYXQgYSB0aW1lLlwiLFxuICAgIHNldF9kZWxheV9zZWM6IFwiRGVsYXkgcGVyIGdhdGUgKHNlY29uZHMpXCIsXG4gICAgc2V0X2RlbGF5X3NlY19kZXNjOiBcIjAgdG8gMzAuIFVzZSAtMSBmb3IgYSByYW5kb20gZGVsYXkgYmV0d2VlbiAwIGFuZCA1IHNlY29uZHMuXCIsXG4gICAgc2V0X3RpbWluZ192aWV3OiBcIlRpbWluZyB2aWV3XCIsXG4gICAgc2V0X3RpbWluZ192aWV3X2Rlc2M6IFwiR3JhcGggPSB3YXZlZm9ybXMuIEFuaW1hdGlvbiA9IGJpdHMgdHJhdmVsbGluZyBhbG9uZyB0aGUgd2lyZXMuXCIsXG4gICAgc2V0X2dyYXBoaWM6IFwiR3JhcGhpYyB2YWx1ZXNcIixcbiAgICBzZXRfaHNwYWNpbmc6IFwiSG9yaXpvbnRhbCBzcGFjaW5nXCIsXG4gICAgc2V0X2hzcGFjaW5nX2Rlc2M6IFwiRGlzdGFuY2UgYmV0d2VlbiBnYXRlIGNvbHVtbnMgKHBpeGVscyBvciAlIG9mIHBhZ2Ugd2lkdGgpLlwiLFxuICAgIHNldF92c3BhY2luZzogXCJWZXJ0aWNhbCBzcGFjaW5nIChweClcIixcbiAgICBzZXRfdnNwYWNpbmdfZGVzYzogXCJEaXN0YW5jZSBiZXR3ZWVuIGdhdGVzIGluIHRoZSBzYW1lIGNvbHVtbi4gMCB0byAyMDAuXCIsXG4gICAgc2V0X2V4cDogXCJFeHBlcmltZW50YWw6IGNpcmN1aXQgcmVkdWN0aW9uXCIsXG4gICAgc2V0X2V4cF9zaW1wbGlmeTogXCJBbHdheXMgZHJhdyBhIHJlZHVjZWQgY2lyY3VpdFwiLFxuICAgIHNldF9leHBfc2ltcGxpZnlfZGVzYzogXCJPZmYgYnkgZGVmYXVsdC4gRXZlcnkgcmVkdWNlZCBjaXJjdWl0IGlzIGNoZWNrZWQgYWdhaW5zdCB0aGUgb3JpZ2luYWwgYmVmb3JlIGl0IGlzIHNob3duLlwiLFxuICAgIHNldF9yZWR1Y2VfbWV0aG9kOiBcIlJlZHVjdGlvbiBtZXRob2RcIixcbiAgICBzZXRfcmVkdWNlX21ldGhvZF9kZXNjOiBcIlN0cnVjdHVyYWwgcmV3cml0ZXMgeW91ciBhY3R1YWwgY2lyY3VpdC4gVHdvLWxldmVsIG1ldGhvZHMgcmVidWlsZCBmcm9tIHRoZSBRdWluZVx1MjAxM01jQ2x1c2tleSBjb3Zlci5cIixcbiAgICBzZXRfaW1wb3J0OiBcIkltcG9ydCBmcm9tIGltYWdlXCIsXG4gICAgc2V0X2ltcG9ydF9pbnN0YWxsZWQ6IFwiVGhlIFxcXCJMb2dpYyBHcmFwaCAtIEltYWdlIEltcG9ydFxcXCIgZXh0ZW5zaW9uIGlzIGluc3RhbGxlZC4gVXNlIHRoZSBjb21tYW5kIFxcXCJJbXBvcnQgY2lyY3VpdCBmcm9tIGltYWdlXFxcIiBcdTIwMTQgZXZlcnl0aGluZyBzdGF5cyBvbiB5b3VyIGRldmljZS5cIixcbiAgICBzZXRfaW1wb3J0X25vdF9pbnN0YWxsZWQ6IFwiSW1hZ2UgaW1wb3J0IGlzIHByb3ZpZGVkIGJ5IHRoZSBzZXBhcmF0ZSBcXFwiTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcXFwiIGV4dGVuc2lvbi5cIixcbiAgICBub3RpY2VfY29waWVkOiBcIkNvcGllZCB0byBjbGlwYm9hcmRcIixcbiAgICBub3RpY2VfY29weV9mYWlsZWQ6IFwiQ29weSBmYWlsZWRcIixcbiAgICBleHBvcnRfc2F2ZV9wbmc6IFwiU2F2ZSBhcyBQTkdcIixcbiAgICBleHBvcnRfc2F2ZV9zdmc6IFwiU2F2ZSBhcyBTVkdcIixcbiAgICBleHBvcnRfY29weV9wbmc6IFwiQ29weSBQTkcgdG8gY2xpcGJvYXJkXCIsXG4gICAgZXhwb3J0X3NhdmVkOiBcIlNhdmVkIHswfVwiLFxuICAgIGV4cG9ydF9mYWlsZWQ6IFwiRXhwb3J0IGZhaWxlZDogezB9XCIsXG4gICAgZXhwb3J0X25vdF9zdXBwb3J0ZWQ6IFwiQ29weWluZyBpbWFnZXMgdG8gdGhlIGNsaXBib2FyZCBpcyBub3Qgc3VwcG9ydGVkIG9uIHRoaXMgZGV2aWNlLlwiLFxuICAgIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiSW1hZ2UgY29waWVkXCIsXG4gICAgdWlfY29weV90YWJsZTogXCJDb3B5IHRhYmxlIChNYXJrZG93bilcIixcbiAgICB1aV9jb3B5X2V4cHI6IFwiQ29weSBleHByZXNzaW9ucyAoTGFUZVgpXCIsXG4gICAgdWlfY29weV9tZXJtYWlkOiBcIkNvcHkgZGlhZ3JhbSAoTWVybWFpZClcIixcbiAgICB1aV9zdGVwczogXCJTaG93IHN0ZXAtYnktc3RlcCByZWR1Y3Rpb25cIixcbiAgICB1aV9jaXJjdWl0OiBcIkNpcmN1aXRcIixcbiAgICB1aV9yZWR1Y2VkOiBcIlJlZHVjZWRcIixcbiAgICBoZWxwX3RpdGxlOiBcIkxvZ2ljIEdyYXBoIHJlZmVyZW5jZVwiLFxuICAgIGhlbHBfc2VjX2dhdGVzOiBcIkdhdGVzXCIsIGhlbHBfc2VjX2dhdGVzX2Rlc2M6IFwiT25lIGdhdGUgcGVyIGxpbmU6IChpbnB1dHMpIEdBVEUgKG91dHB1dCkuIFVwIHRvIDYgaW5wdXRzIHBlciBnYXRlLlwiLCBoZWxwX3NlY19zeW50YXg6IFwiV3JpdGluZyBjaXJjdWl0c1wiLCBoZWxwX3NlY19kaXJlY3RpdmVzOiBcIkRpcmVjdGl2ZXMgKGZpcnN0IGxpbmVzIG9mIGEgYmxvY2spXCIsIGhlbHBfc2VjX2NsaWNrOiBcIlRoaW5ncyB5b3UgY2FuIGNsaWNrXCIsIGhlbHBfc2VjX2NtZDogXCJDb21tYW5kcyAoQ3RybC9DbWQgKyBQKVwiLCBoZWxwX3NlY19zZXQ6IFwiU2V0dGluZ3NcIixcbiAgICBoZWxwX2Rlc2NfYW5kOiBcIk91dHB1dCBpcyAxIG9ubHkgd2hlbiBldmVyeSBpbnB1dCBpcyAxLlwiLCBoZWxwX2Rlc2Nfb3I6IFwiT3V0cHV0IGlzIDEgd2hlbiBhdCBsZWFzdCBvbmUgaW5wdXQgaXMgMS5cIiwgaGVscF9kZXNjX25hbmQ6IFwiQU5EIGZvbGxvd2VkIGJ5IE5PVC5cIiwgaGVscF9kZXNjX25vcjogXCJPUiBmb2xsb3dlZCBieSBOT1QuXCIsIGhlbHBfZGVzY194b3I6IFwiT3V0cHV0IGlzIDEgd2hlbiBhbiBvZGQgbnVtYmVyIG9mIGlucHV0cyBhcmUgMS5cIiwgaGVscF9kZXNjX3hub3I6IFwiT3V0cHV0IGlzIDEgd2hlbiBhbiBldmVuIG51bWJlciBvZiBpbnB1dHMgYXJlIDEuXCIsIGhlbHBfZGVzY19ub3Q6IFwiSW52ZXJ0cyBpdHMgc2luZ2xlIGlucHV0LlwiLCBoZWxwX2Rlc2NfYnVmOiBcIkNvcGllcyBpdHMgc2luZ2xlIGlucHV0IChhIGJ1ZmZlcikuXCIsIGhlbHBfZGVzY19tdXg6IFwiTXVsdGlwbGV4ZXIuIFNlbGVjdHMgb25lIG9mIHRoZSBkYXRhIGlucHV0cyBiYXNlZCBvbiB0aGUgc2VsZWN0b3IgYml0cy5cIixcbiAgICBoZWxwX25hbWVfc2V2ZXJhbDogXCJTZXZlcmFsIGdhdGVzXCIsIGhlbHBfZGVzY19zZXZlcmFsOiBcIlNpZ25hbHMgbm8gZ2F0ZSBkcml2ZXMgYXJlIHRoZSBpbnB1dHMuIFNpZ25hbHMgbm90aGluZyB1c2VzIGFyZSB0aGUgb3V0cHV0cy5cIiwgaGVscF9uYW1lX3dpZGU6IFwiV2lkZSBnYXRlc1wiLCBoZWxwX2Rlc2Nfd2lkZTogXCJHYXRlcyBjYW4gdGFrZSAyIHRvIDYgaW5wdXRzLlwiLCBoZWxwX25hbWVfcHJvZzogXCJQcm9ncmFtbWFibGUgTVVYXCIsIGhlbHBfZGVzY19wcm9nOiBcIkRlZmluZSBhIGN1c3RvbSBNVVggdXNpbmcgYSBwb3dlciBvZiAyIG9wZXJhdGlvbnMgKDIsIDQsIDgpLlwiLCBoZWxwX25hbWVfY29tbTogXCJDb21tZW50c1wiLCBoZWxwX2Rlc2NfY29tbTogXCJFdmVyeXRoaW5nIGFmdGVyICMgb3IgLy8gaXMgaWdub3JlZC5cIixcbiAgICBoZWxwX2Rlc2NfaGVscDogXCJTaG93cyB0aGlzIHJlZmVyZW5jZSBhYm92ZSB0aGUgY2lyY3VpdC5cIiwgaGVscF9kZXNjX2hpZGU6IFwiSGlkZSBvciBzaG93OiB0YWJsZSwgZXhwciwgZGlhZ3JhbSwga21hcCwgdGltaW5nLlwiLCBoZWxwX2Rlc2Nfc2ltcGxpZnk6IFwiRHJhd3MgYSByZWR1Y2VkIGNpcmN1aXQgYW5kIGNoZWNrcyBpdCBpcyBlcXVpdmFsZW50LlwiLCBoZWxwX2Rlc2Nfc2ltcGxpZnlfbmFuZDogXCJSZWJ1aWxkcyB0aGUgZnVuY3Rpb24gYXMgTkFORC1OQU5EIGZyb20gdGhlIG1pbmltYWwgY292ZXIuXCIsIGhlbHBfZGVzY19idWJibGVzOiBcIkJ1YmJsZSBwdXNoaW5nOiBnYXRlcyBhcmUgZHJhd24gd2l0aCB0aGVpciBEZSBNb3JnYW4gc3ltYm9sLlwiLCBoZWxwX2Rlc2NfY29tcGFjdDogXCJNZXJnZXMgdHJ1dGgtdGFibGUgcm93cyB0aGF0IGRvIG5vdCBkZXBlbmQgb24gc29tZSBpbnB1dHMuXCIsIGhlbHBfZGVzY19kZWxheTogXCJTZWNvbmRzIG9mIGRlbGF5IHBlciBnYXRlICgwIHRvIDMwKSwgcmFuZG9tLCBvciBvZmYuXCIsIGhlbHBfZGVzY190aW1pbmdfZ3JhcGg6IFwiRGVsYXlzIG9uLCB3aXRoIHRoZSB0aW1pbmcgZ3JhcGguXCIsIGhlbHBfZGVzY190aW1pbmdfYW5pbTogXCJEZWxheXMgb24sIHdpdGggYml0cyB0cmF2ZWxsaW5nIGFsb25nIHRoZSB3aXJlcy5cIiwgaGVscF9kZXNjX3RpbWluZ19ib3RoOiBcIkdyYXBoIGFuZCBhbmltYXRpb24gdG9nZXRoZXIuXCIsXG4gICAgaGVscF9uYW1lX2lucHV0czogXCJJbnB1dCBib3hlc1wiLCBoZWxwX2Rlc2NfaW5wdXRzOiBcIkNsaWNrIGEgYm94IG9uIHRoZSBsZWZ0IHRvIGZsaXAgdGhhdCBpbnB1dCBiZXR3ZWVuIDAgYW5kIDEuXCIsIGhlbHBfbmFtZV9yb3dzOiBcIlRydXRoLXRhYmxlIHJvd3NcIiwgaGVscF9kZXNjX3Jvd3M6IFwiQ2xpY2sgYSByb3cgdG8gc2V0IHRoZSBpbnB1dHMgdG8gdGhhdCByb3cuXCIsIGhlbHBfbmFtZV9rbWFwOiBcIkthcm5hdWdoIGNlbGxzXCIsIGhlbHBfZGVzY19rbWFwOiBcIkNsaWNrIGEgY2VsbCB0byBzZXQgdGhlIGlucHV0cyB0byB0aGF0IGNlbGwuXCIsIGhlbHBfbmFtZV9nYXRlczogXCJHYXRlcyBpbiBAYnViYmxlcyB2aWV3XCIsIGhlbHBfZGVzY19nYXRlczogXCJDbGljayBhIGdhdGUgdG8gZmxpcCBpdCBiZXR3ZWVuIGl0cyB0d28gRGUgTW9yZ2FuIHN5bWJvbHMuXCIsIGhlbHBfZGVzY19leHBvcnQ6IFwiU2F2ZSBhcyBQTkcgb3IgU1ZHIGluIHlvdXIgdmF1bHQsIG9yIGNvcHkgdGhlIFBORy5cIiwgaGVscF9uYW1lX2NvcHk6IFwiQ29weSBidXR0b25zXCIsIGhlbHBfZGVzY19jb3B5OiBcIkNvcHkgdGhlIHRydXRoIHRhYmxlLCB0aGUgZXhwcmVzc2lvbnMgb3IgdGhlIGNpcmN1aXQuXCIsXG4gICAgaGVscF9uYW1lX2NtZF9pbnNlcnQ6IFwiTG9naWMgR3JhcGg6IEluc2VydCBsb2dpYyBibG9ja1wiLCBoZWxwX2Rlc2NfY21kX2luc2VydDogXCJJbnNlcnRzIGFuIGV4YW1wbGUgYmxvY2suXCIsIGhlbHBfbmFtZV9jbWRfdGVtcGxhdGU6IFwiTG9naWMgR3JhcGg6IEluc2VydCBsb2dpYyBibG9jayBmcm9tIHRlbXBsYXRlXHUyMDI2XCIsIGhlbHBfZGVzY19jbWRfdGVtcGxhdGU6IFwiSGFsZiBhZGRlciwgZnVsbCBhZGRlciwgbXVsdGlwbGV4ZXIsIGV0Yy5cIiwgaGVscF9uYW1lX2NtZF93cmFwOiBcIkxvZ2ljIEdyYXBoOiBXcmFwIHNlbGVjdGlvbiBpbiBsb2dpYyBibG9ja1wiLCBoZWxwX2Rlc2NfY21kX3dyYXA6IFwiVHVybnMgdGhlIHNlbGVjdGVkIHRleHQgaW50byBhIGJsb2NrLlwiLCBoZWxwX25hbWVfY21kX2dhdGU6IFwiTG9naWMgR3JhcGg6IEluc2VydCBnYXRlIGxpbmUgLyBkaXJlY3RpdmVcIiwgaGVscF9kZXNjX2NtZF9nYXRlOiBcIk9uZSBjb21tYW5kIGZvciBlYWNoIGdhdGUgdHlwZSBhbmQgZGlyZWN0aXZlLlwiLFxuICAgIGhlbHBfbmFtZV9zZXRfbGltOiBcIkxpbWl0c1wiLCBoZWxwX2Rlc2Nfc2V0X2xpbTogXCJNYXggaW5wdXRzLCBtYXggZ2F0ZXMsIG1heCBNVVggaW5wdXRzLlwiLCBoZWxwX25hbWVfc2V0X2Rpc3A6IFwiRGlzcGxheVwiLCBoZWxwX2Rlc2Nfc2V0X2Rpc3A6IFwiU2hvdyB0YWJsZSAvIGV4cHJlc3Npb25zIC8gbWFwcywgY29tcGFjdCB0YWJsZSwgYnViYmxlIHB1c2hpbmcuXCIsIGhlbHBfbmFtZV9zZXRfdGltZTogXCJUaW1pbmdcIiwgaGVscF9kZXNjX3NldF90aW1lOiBcIkdhdGUgZGVsYXkgYW5kIGRlZmF1bHQgdGltaW5nIHZpZXcuXCIsIGhlbHBfbmFtZV9zZXRfZ3JhcGg6IFwiR3JhcGhpYyB2YWx1ZXNcIiwgaGVscF9kZXNjX3NldF9ncmFwaDogXCJIb3Jpem9udGFsIGFuZCB2ZXJ0aWNhbCBzcGFjaW5nLlwiLCBoZWxwX25hbWVfc2V0X2V4cDogXCJFeHBlcmltZW50YWxcIiwgaGVscF9kZXNjX3NldF9leHA6IFwiQWx3YXlzIGRyYXcgYSByZWR1Y2VkIGNpcmN1aXQuXCJcbiAgfSxcbiAgaXQ6IHtcbiAgICBzZXRfZGVzYzogXCJMZSBtb2RpZmljaGUgdmVuZ29ubyBhcHBsaWNhdGUgaW1tZWRpYXRhbWVudGUuIEFnZ2l1bmdpIEBoZWxwIGEgdW4gYmxvY2NvIHBlciBpbCByaWZlcmltZW50byBjb21wbGV0by5cIixcbiAgICBzZXRfbGFuZ3VhZ2U6IFwiTGluZ3VhXCIsXG4gICAgc2V0X2xhbmd1YWdlX2Rlc2M6IFwiU2NlZ2xpIGxhIGxpbmd1YSBwZXIgbCdpbnRlcmZhY2NpYSBkZWwgcGx1Z2luLiAoTGEgc2ludGFzc2kgbG9naWNhIHJpbWFuZSBpbiBpbmdsZXNlKS5cIixcbiAgICBzZXRfbGFuZ19hdXRvOiBcIkF1dG8gKFNlZ3VpIE9ic2lkaWFuKVwiLCBzZXRfbGFuZ19lbjogXCJFbmdsaXNoXCIsIHNldF9sYW5nX2l0OiBcIkl0YWxpYW5vXCIsIHNldF9sYW5nX2VzOiBcIkVzcGFcdTAwRjFvbFwiLCBzZXRfbGFuZ19mcjogXCJGcmFuXHUwMEU3YWlzXCIsIHNldF9sYW5nX2RlOiBcIkRldXRzY2hcIiwgc2V0X2xhbmdfcnU6IFwiXHUwNDIwXHUwNDQzXHUwNDQxXHUwNDQxXHUwNDNBXHUwNDM4XHUwNDM5XCIsIHNldF9sYW5nX3poOiBcIlx1NEUyRFx1NjU4N1wiLFxuICAgIGNtZF9pbnNlcnQ6IFwiSW5zZXJpc2NpIGJsb2NjbyBsb2dpY29cIiwgY21kX2hlbHA6IFwiSW5zZXJpc2NpIGJsb2NjbyBkaSBhaXV0byAoQGhlbHApXCIsIGNtZF90ZW1wbGF0ZTogXCJJbnNlcmlzY2kgYmxvY2NvIGRhIHRlbXBsYXRlXHUyMDI2XCIsIGNtZF93cmFwOiBcIkF2dm9sZ2kgbGEgc2VsZXppb25lIGluIHVuIGJsb2NjbyBsb2dpY29cIiwgY21kX25hdHVyYWw6IFwiU2NyaXZpIGNpcmN1aXRvIGluIGxpbmd1YWdnaW8gbmF0dXJhbGVcIiwgY21kX2dhdGU6IFwiSW5zZXJpc2NpIHJpZ2EgZ2F0ZTogezB9XCIsIGNtZF9kaXJlY3RpdmU6IFwiSW5zZXJpc2NpIGRpcmV0dGl2YTogezB9XCIsXG4gICAgbmxwX3RpdGxlOiBcIlNjcml2aSBjaXJjdWl0byBpbiBsaW5ndWFnZ2lvIG5hdHVyYWxlXCIsIG5scF9kZXNjOiBcIkRlc2NyaXZpIGlsIHR1byBjaXJjdWl0byAoZXMuICd1bmEgcG9ydGEgZSBjb24gaW5wdXQgYSBlIGIsIGludmlhbGEgYSB1bmEgcG9ydGEgbyBjb24gYycpOlwiLCBubHBfYnRuOiBcIkdlbmVyYSBDaXJjdWl0b1wiLCBubHBfZXJyOiBcIkltcG9zc2liaWxlIGFuYWxpenphcmU6IHswfVwiLFxuICAgIHNldF9saW1pdHM6IFwiTGltaXRpXCIsIHNldF9tYXhfaW5wdXRzOiBcIk1heCBpbnB1dCBjb250ZW1wb3JhbmVpXCIsIHNldF9tYXhfaW5wdXRzX2Rlc2M6IFwiSSBjaXJjdWl0aSBjb24gcGlcdTAwRjkgaW5wdXQgbW9zdHJhbm8gdW4gZXJyb3JlLiBEYSAxIGEgezB9LiBUYWJlbGxlIGRpIHZlcml0XHUwMEUwIGUgbWFwcGUgZGkgS2FybmF1Z2ggZmlubyBhIHsxfSBpbnB1dC5cIiwgc2V0X21heF9nYXRlczogXCJNYXggZ2F0ZSBjb250ZW1wb3JhbmVpXCIsIHNldF9tYXhfZ2F0ZXNfZGVzYzogXCJEYSAxIGEgezB9LlwiLCBzZXRfbWF4X211eDogXCJNYXggaW5wdXQgTVVYXCIsIHNldF9tYXhfbXV4X2Rlc2M6IFwiSWwgbnVtZXJvIG1hc3NpbW8gZGkgaW5wdXQgcGVyIHVuIGdhdGUgTVVYLiBEYSAyIGEgezB9LlwiLFxuICAgIHNldF9kaXNwbGF5OiBcIlZpc3VhbGl6emF6aW9uZVwiLCBzZXRfc2hvd190YWJsZTogXCJNb3N0cmEgdGFiZWxsYSBkaSB2ZXJpdFx1MDBFMCBhdXRvbWF0aWNhbWVudGVcIiwgc2V0X3Nob3dfdGFibGVfZGVzYzogXCJQZXIgYmxvY2NvIHB1b2kgc292cmFzY3JpdmVyZSBjb24gXFxcIkBoaWRlIHRhYmxlXFxcIiBvIFxcXCJAc2hvdyB0YWJsZVxcXCIuXCIsIHNldF9zaG93X2V4cHI6IFwiTW9zdHJhIGVzcHJlc3Npb25pIGJvb2xlYW5lXCIsIHNldF9zaG93X2ttYXA6IFwiTW9zdHJhIG1hcHBlIGRpIEthcm5hdWdoXCIsIHNldF9zaG93X2ttYXBfZGVzYzogXCJEYSAyIGEgNiBpbnB1dC4gSSBncnVwcGkgZGVyaXZhbm8gZGFsIHJpc3VsdGF0byBkaSBRdWluZS1NY0NsdXNrZXkuXCIsIHNldF9jb21wYWN0OiBcIkNvbXByaW1pIHJpZ2hlIFxcXCJkb24ndCBjYXJlXFxcIiBuZWxsYSB0YWJlbGxhXCIsIHNldF9jb21wYWN0X2Rlc2M6IFwiTGUgcmlnaGUgaSBjdWkgb3V0cHV0IG5vbiBkaXBlbmRvbm8gZGEgYWxjdW5pIGlucHV0IHZlbmdvbm8gdW5pdGUgZSBtb3N0cmF0ZSBjb24gWC5cIiwgc2V0X2J1YmJsZXM6IFwiVmlzdGEgQnViYmxlIHB1c2hpbmdcIiwgc2V0X2J1YmJsZXNfZGVzYzogXCJEaXNlZ25hIG9nbmkgZ2F0ZSBjb24gaWwgc2ltYm9sbyBkaSBEZSBNb3JnYW4gcGVyIGZhciBjb21iYWNpYXJlIGxlIGJvbGxlLlwiLFxuICAgIHNldF90aW1pbmc6IFwiVGltaW5nXCIsIHNldF9kZWxheTogXCJTaW11bGEgcml0YXJkaSBkZWkgZ2F0ZVwiLCBzZXRfZGVsYXlfZGVzYzogXCJJIHNlZ25hbGkgc2kgcHJvcGFnYW5vIGF0dHJhdmVyc28gaSBnYXRlIHVuIHBhc3NvIGFsbGEgdm9sdGEuXCIsIHNldF9kZWxheV9zZWM6IFwiUml0YXJkbyBwZXIgZ2F0ZSAoc2Vjb25kaSlcIiwgc2V0X2RlbGF5X3NlY19kZXNjOiBcIkRhIDAgYSAzMC4gVXNhIC0xIHBlciB1biByaXRhcmRvIGNhc3VhbGUgdHJhIDAgZSA1IHNlY29uZGkuXCIsIHNldF90aW1pbmdfdmlldzogXCJWaXN0YSB0aW1pbmdcIiwgc2V0X3RpbWluZ192aWV3X2Rlc2M6IFwiR3JhZmljbyA9IGZvcm1lIGQnb25kYS4gQW5pbWF6aW9uZSA9IGJpdCBjaGUgdmlhZ2dpYW5vIGx1bmdvIGkgZmlsaS5cIixcbiAgICBzZXRfZ3JhcGhpYzogXCJWYWxvcmkgZ3JhZmljaVwiLCBzZXRfaHNwYWNpbmc6IFwiU3BhemlhdHVyYSBvcml6em9udGFsZVwiLCBzZXRfaHNwYWNpbmdfZGVzYzogXCJEaXN0YW56YSB0cmEgbGUgY29sb25uZSBkZWkgZ2F0ZSAocGl4ZWwgbyAlIGRlbGxhIGxhcmdoZXp6YSkuXCIsIHNldF92c3BhY2luZzogXCJTcGF6aWF0dXJhIHZlcnRpY2FsZSAocHgpXCIsIHNldF92c3BhY2luZ19kZXNjOiBcIkRpc3RhbnphIHRyYSBpIGdhdGUgbmVsbGEgc3Rlc3NhIGNvbG9ubmEuIERhIDAgYSAyMDAuXCIsXG4gICAgc2V0X2V4cDogXCJTcGVyaW1lbnRhbGU6IHJpZHV6aW9uZSBjaXJjdWl0b1wiLCBzZXRfZXhwX3NpbXBsaWZ5OiBcIkRpc2VnbmEgc2VtcHJlIHVuIGNpcmN1aXRvIHJpZG90dG9cIiwgc2V0X2V4cF9zaW1wbGlmeV9kZXNjOiBcIkRpc2F0dGl2YXRvIGRpIGRlZmF1bHQuIE9nbmkgY2lyY3VpdG8gcmlkb3R0byB2aWVuZSB2ZXJpZmljYXRvIHByaW1hIGRpIGVzc2VyZSBtb3N0cmF0by5cIiwgc2V0X3JlZHVjZV9tZXRob2Q6IFwiTWV0b2RvIGRpIHJpZHV6aW9uZVwiLCBzZXRfcmVkdWNlX21ldGhvZF9kZXNjOiBcIlN0cnVjdHVyYWwgcmlzY3JpdmUgaWwgY2lyY3VpdG8gYXR0dWFsZS4gSSBtZXRvZGkgYSBkdWUgbGl2ZWxsaSByaWNvc3RydWlzY29ubyBkYSBRdWluZS1NY0NsdXNrZXkuXCIsXG4gICAgc2V0X2ltcG9ydDogXCJJbXBvcnRhIGRhIGltbWFnaW5lXCIsIHNldF9pbXBvcnRfaW5zdGFsbGVkOiBcIkwnZXN0ZW5zaW9uZSBcXFwiTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcXFwiIFx1MDBFOCBpbnN0YWxsYXRhLiBVc2EgaWwgY29tYW5kbyBcXFwiSW1wb3J0IGNpcmN1aXQgZnJvbSBpbWFnZVxcXCIuXCIsIHNldF9pbXBvcnRfbm90X2luc3RhbGxlZDogXCJMJ2ltcG9ydGF6aW9uZSBkYSBpbW1hZ2luZSBcdTAwRTggZm9ybml0YSBkYWxsJ2VzdGVuc2lvbmUgc2VwYXJhdGEgXFxcIkxvZ2ljIEdyYXBoIC0gSW1hZ2UgSW1wb3J0XFxcIi5cIixcbiAgICBub3RpY2VfY29waWVkOiBcIkNvcGlhdG8gbmVnbGkgYXBwdW50aVwiLCBub3RpY2VfY29weV9mYWlsZWQ6IFwiQ29waWEgZmFsbGl0YVwiLCBleHBvcnRfc2F2ZV9wbmc6IFwiU2FsdmEgY29tZSBQTkdcIiwgZXhwb3J0X3NhdmVfc3ZnOiBcIlNhbHZhIGNvbWUgU1ZHXCIsIGV4cG9ydF9jb3B5X3BuZzogXCJDb3BpYSBQTkcgbmVnbGkgYXBwdW50aVwiLCBleHBvcnRfc2F2ZWQ6IFwiU2FsdmF0byB7MH1cIiwgZXhwb3J0X2ZhaWxlZDogXCJFc3BvcnRhemlvbmUgZmFsbGl0YTogezB9XCIsIGV4cG9ydF9ub3Rfc3VwcG9ydGVkOiBcIkxhIGNvcGlhIGRlbGxlIGltbWFnaW5pIG5vbiBcdTAwRTggc3VwcG9ydGF0YSBzdSBxdWVzdG8gZGlzcG9zaXRpdm8uXCIsIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiSW1tYWdpbmUgY29waWF0YVwiLFxuICAgIHVpX2NvcHlfdGFibGU6IFwiQ29waWEgdGFiZWxsYSAoTWFya2Rvd24pXCIsIHVpX2NvcHlfZXhwcjogXCJDb3BpYSBlc3ByZXNzaW9uaSAoTGFUZVgpXCIsIHVpX2NvcHlfbWVybWFpZDogXCJDb3BpYSBkaWFncmFtbWEgKE1lcm1haWQpXCIsIHVpX3N0ZXBzOiBcIk1vc3RyYSByaWR1emlvbmUgcGFzc28tcGFzc29cIiwgdWlfY2lyY3VpdDogXCJDaXJjdWl0b1wiLCB1aV9yZWR1Y2VkOiBcIlJpZG90dG9cIixcbiAgICBoZWxwX3RpdGxlOiBcIlJpZmVyaW1lbnRvIExvZ2ljIEdyYXBoXCIsIGhlbHBfc2VjX2dhdGVzOiBcIkdhdGUgTG9naWNpXCIsIGhlbHBfc2VjX2dhdGVzX2Rlc2M6IFwiVW4gZ2F0ZSBwZXIgcmlnYTogKGlucHV0KSBHQVRFIChvdXRwdXQpLiBGaW5vIGEgNiBpbnB1dCBwZXIgZ2F0ZS5cIiwgaGVscF9zZWNfc3ludGF4OiBcIlNjcml2ZXJlIGNpcmN1aXRpXCIsIGhlbHBfc2VjX2RpcmVjdGl2ZXM6IFwiRGlyZXR0aXZlIChwcmltZSByaWdoZSBkZWwgYmxvY2NvKVwiLCBoZWxwX3NlY19jbGljazogXCJDb3NlIHN1IGN1aSBwdW9pIGNsaWNjYXJlXCIsIGhlbHBfc2VjX2NtZDogXCJDb21hbmRpIChDdHJsL0NtZCArIFApXCIsIGhlbHBfc2VjX3NldDogXCJJbXBvc3RhemlvbmlcIixcbiAgICBoZWxwX2Rlc2NfYW5kOiBcIkwnb3V0cHV0IFx1MDBFOCAxIHNvbG8gcXVhbmRvIHR1dHRpIGdsaSBpbnB1dCBzb25vIDEuXCIsIGhlbHBfZGVzY19vcjogXCJMJ291dHB1dCBcdTAwRTggMSBxdWFuZG8gYWxtZW5vIHVuIGlucHV0IFx1MDBFOCAxLlwiLCBoZWxwX2Rlc2NfbmFuZDogXCJBTkQgc2VndWl0byBkYSBOT1QuXCIsIGhlbHBfZGVzY19ub3I6IFwiT1Igc2VndWl0byBkYSBOT1QuXCIsIGhlbHBfZGVzY194b3I6IFwiTCdvdXRwdXQgXHUwMEU4IDEgcXVhbmRvIHVuIG51bWVybyBkaXNwYXJpIGRpIGlucHV0IFx1MDBFOCAxLlwiLCBoZWxwX2Rlc2NfeG5vcjogXCJMJ291dHB1dCBcdTAwRTggMSBxdWFuZG8gdW4gbnVtZXJvIHBhcmkgZGkgaW5wdXQgXHUwMEU4IDEuXCIsIGhlbHBfZGVzY19ub3Q6IFwiSW52ZXJ0ZSBpbCBzdW8gdW5pY28gaW5wdXQuXCIsIGhlbHBfZGVzY19idWY6IFwiQ29waWEgaWwgc3VvIHVuaWNvIGlucHV0ICh1biBidWZmZXIpLlwiLCBoZWxwX2Rlc2NfbXV4OiBcIk11bHRpcGxleGVyLiBTZWxlemlvbmEgdW5vIGRlZ2xpIGlucHV0IGluIGJhc2UgYWkgYml0IHNlbGV0dG9yaS5cIixcbiAgICBoZWxwX25hbWVfc2V2ZXJhbDogXCJEaXZlcnNpIGdhdGVcIiwgaGVscF9kZXNjX3NldmVyYWw6IFwiSSBzZWduYWxpIG5vbiBwaWxvdGF0aSBkYSBnYXRlIHNvbm8gZ2xpIGlucHV0LiBJIHNlZ25hbGkgaW51dGlsaXp6YXRpIHNvbm8gZ2xpIG91dHB1dC5cIiwgaGVscF9uYW1lX3dpZGU6IFwiR2F0ZSBsYXJnaGlcIiwgaGVscF9kZXNjX3dpZGU6IFwiSSBnYXRlIHBvc3Nvbm8gYXZlcmUgZGEgMiBhIDYgaW5wdXQuXCIsIGhlbHBfbmFtZV9wcm9nOiBcIk1VWCBQcm9ncmFtbWFiaWxlXCIsIGhlbHBfZGVzY19wcm9nOiBcIkRlZmluaXNjaSB1biBNVVggcGVyc29uYWxpenphdG8gdXNhbmRvIHVuYSBwb3RlbnphIGRpIDIgb3BlcmF6aW9uaSAoMiwgNCwgOCkuXCIsIGhlbHBfbmFtZV9jb21tOiBcIkNvbW1lbnRpXCIsIGhlbHBfZGVzY19jb21tOiBcIlR1dHRvIGNpXHUwMEYyIGNoZSBzZWd1ZSAjIG8gLy8gdmllbmUgaWdub3JhdG8uXCIsXG4gICAgaGVscF9kZXNjX2hlbHA6IFwiTW9zdHJhIHF1ZXN0byByaWZlcmltZW50byBzb3ByYSBpbCBjaXJjdWl0by5cIiwgaGVscF9kZXNjX2hpZGU6IFwiTmFzY29uZGkgbyBtb3N0cmE6IHRhYmxlLCBleHByLCBkaWFncmFtLCBrbWFwLCB0aW1pbmcuXCIsIGhlbHBfZGVzY19zaW1wbGlmeTogXCJEaXNlZ25hIHVuIGNpcmN1aXRvIHJpZG90dG8gZSB2ZXJpZmljYSBjaGUgc2lhIGVxdWl2YWxlbnRlLlwiLCBoZWxwX2Rlc2Nfc2ltcGxpZnlfbmFuZDogXCJSaWNvc3RydWlzY2UgbGEgZnVuemlvbmUgY29tZSBOQU5ELU5BTkQgZGFsbGEgY29wZXJ0dXJhIG1pbmltYS5cIiwgaGVscF9kZXNjX2J1YmJsZXM6IFwiQnViYmxlIHB1c2hpbmc6IGkgZ2F0ZSBzb25vIGRpc2VnbmF0aSBjb24gaWwgbG9ybyBzaW1ib2xvIGRpIERlIE1vcmdhbi5cIiwgaGVscF9kZXNjX2NvbXBhY3Q6IFwiVW5pc2NlIGxlIHJpZ2hlIGRlbGxhIHRhYmVsbGEgZGkgdmVyaXRcdTAwRTAgY2hlIG5vbiBkaXBlbmRvbm8gZGEgYWxjdW5pIGlucHV0LlwiLCBoZWxwX2Rlc2NfZGVsYXk6IFwiU2Vjb25kaSBkaSByaXRhcmRvIHBlciBnYXRlICgwIGEgMzApLCByYW5kb20sIG8gc3BlbnRvLlwiLCBoZWxwX2Rlc2NfdGltaW5nX2dyYXBoOiBcIlJpdGFyZGkgYXR0aXZpLCBjb24gaWwgZ3JhZmljbyB0ZW1wb3JhbGUuXCIsIGhlbHBfZGVzY190aW1pbmdfYW5pbTogXCJSaXRhcmRpIGF0dGl2aSwgY29uIGJpdCBjaGUgdmlhZ2dpYW5vIGx1bmdvIGkgZmlsaS5cIiwgaGVscF9kZXNjX3RpbWluZ19ib3RoOiBcIkdyYWZpY28gZSBhbmltYXppb25lIGluc2llbWUuXCIsXG4gICAgaGVscF9uYW1lX2lucHV0czogXCJCb3ggZGkgaW5wdXRcIiwgaGVscF9kZXNjX2lucHV0czogXCJDbGljY2EgdW4gYm94IGEgc2luaXN0cmEgcGVyIGludmVydGlyZSBxdWVsbCdpbnB1dCB0cmEgMCBlIDEuXCIsIGhlbHBfbmFtZV9yb3dzOiBcIlJpZ2hlIHRhYmVsbGEgZGkgdmVyaXRcdTAwRTBcIiwgaGVscF9kZXNjX3Jvd3M6IFwiQ2xpY2NhIHVuYSByaWdhIHBlciBpbXBvc3RhcmUgZ2xpIGlucHV0IHN1IHF1ZWxsYSByaWdhLlwiLCBoZWxwX25hbWVfa21hcDogXCJDZWxsZSBLYXJuYXVnaFwiLCBoZWxwX2Rlc2Nfa21hcDogXCJDbGljY2EgdW5hIGNlbGxhIHBlciBpbXBvc3RhcmUgZ2xpIGlucHV0IHN1IHF1ZWxsYSBjZWxsYS5cIiwgaGVscF9uYW1lX2dhdGVzOiBcIkdhdGUgaW4gdmlzdGEgQGJ1YmJsZXNcIiwgaGVscF9kZXNjX2dhdGVzOiBcIkNsaWNjYSB1biBnYXRlIHBlciBpbnZlcnRpcmxvIHRyYSBpIHN1b2kgZHVlIHNpbWJvbGkgZGkgRGUgTW9yZ2FuLlwiLCBoZWxwX2Rlc2NfZXhwb3J0OiBcIlNhbHZhIGNvbWUgUE5HIG8gU1ZHIG5lbCB0dW8gdmF1bHQsIG8gY29waWEgaWwgUE5HLlwiLCBoZWxwX25hbWVfY29weTogXCJQdWxzYW50aSBjb3BpYVwiLCBoZWxwX2Rlc2NfY29weTogXCJDb3BpYSBsYSB0YWJlbGxhLCBsZSBlc3ByZXNzaW9uaSBvIGlsIGNpcmN1aXRvLlwiLFxuICAgIGhlbHBfbmFtZV9jbWRfaW5zZXJ0OiBcIkxvZ2ljIEdyYXBoOiBJbnNlcmlzY2kgYmxvY2NvIGxvZ2ljb1wiLCBoZWxwX2Rlc2NfY21kX2luc2VydDogXCJJbnNlcmlzY2UgdW4gYmxvY2NvIGRpIGVzZW1waW8uXCIsIGhlbHBfbmFtZV9jbWRfdGVtcGxhdGU6IFwiTG9naWMgR3JhcGg6IEluc2VyaXNjaSBibG9jY28gZGEgdGVtcGxhdGVcdTIwMjZcIiwgaGVscF9kZXNjX2NtZF90ZW1wbGF0ZTogXCJIYWxmIGFkZGVyLCBmdWxsIGFkZGVyLCBtdWx0aXBsZXhlciwgZWNjLlwiLCBoZWxwX25hbWVfY21kX3dyYXA6IFwiTG9naWMgR3JhcGg6IEF2dm9sZ2kgc2VsZXppb25lIGluIGJsb2NjbyBsb2dpY29cIiwgaGVscF9kZXNjX2NtZF93cmFwOiBcIlRyYXNmb3JtYSBpbCB0ZXN0byBzZWxlemlvbmF0byBpbiB1biBibG9jY28uXCIsIGhlbHBfbmFtZV9jbWRfZ2F0ZTogXCJMb2dpYyBHcmFwaDogSW5zZXJpc2NpIHJpZ2EgZ2F0ZSAvIGRpcmV0dGl2YVwiLCBoZWxwX2Rlc2NfY21kX2dhdGU6IFwiVW4gY29tYW5kbyBwZXIgb2duaSB0aXBvIGRpIGdhdGUgZSBkaXJldHRpdmEuXCIsXG4gICAgaGVscF9uYW1lX3NldF9saW06IFwiTGltaXRpXCIsIGhlbHBfZGVzY19zZXRfbGltOiBcIk1heCBpbnB1dCwgbWF4IGdhdGUsIG1heCBpbnB1dCBNVVguXCIsIGhlbHBfbmFtZV9zZXRfZGlzcDogXCJWaXN1YWxpenphemlvbmVcIiwgaGVscF9kZXNjX3NldF9kaXNwOiBcIk1vc3RyYSB0YWJlbGxhIC8gZXNwcmVzc2lvbmkgLyBtYXBwZSwgdGFiZWxsYSBjb21wYXR0YSwgYnViYmxlIHB1c2hpbmcuXCIsIGhlbHBfbmFtZV9zZXRfdGltZTogXCJUaW1pbmdcIiwgaGVscF9kZXNjX3NldF90aW1lOiBcIlJpdGFyZG8gZ2F0ZSBlIHZpc3RhIHRpbWluZyBwcmVkZWZpbml0YS5cIiwgaGVscF9uYW1lX3NldF9ncmFwaDogXCJWYWxvcmkgZ3JhZmljaVwiLCBoZWxwX2Rlc2Nfc2V0X2dyYXBoOiBcIlNwYXppYXR1cmEgb3JpenpvbnRhbGUgZSB2ZXJ0aWNhbGUuXCIsIGhlbHBfbmFtZV9zZXRfZXhwOiBcIlNwZXJpbWVudGFsZVwiLCBoZWxwX2Rlc2Nfc2V0X2V4cDogXCJEaXNlZ25hIHNlbXByZSB1biBjaXJjdWl0byByaWRvdHRvLlwiXG4gIH0sXG4gIGVzOiB7XG4gICAgc2V0X2Rlc2M6IFwiTG9zIGNhbWJpb3Mgc2UgYXBsaWNhbiBkZSBpbm1lZGlhdG8uIEFcdTAwRjFhZGUgQGhlbHAgYSB1biBibG9xdWUgcGFyYSBsYSByZWZlcmVuY2lhIGNvbXBsZXRhLlwiLFxuICAgIHNldF9sYW5ndWFnZTogXCJJZGlvbWFcIiwgc2V0X2xhbmd1YWdlX2Rlc2M6IFwiRWxpZ2UgZWwgaWRpb21hIGRlIGxhIGludGVyZmF6LiAoTGEgc2ludGF4aXMgbFx1MDBGM2dpY2EgcGVybWFuZWNlIGVuIGluZ2xcdTAwRTlzKS5cIixcbiAgICBzZXRfbGFuZ19hdXRvOiBcIkF1dG8gKFNlZ3VpciBPYnNpZGlhbilcIiwgc2V0X2xhbmdfZW46IFwiRW5nbGlzaFwiLCBzZXRfbGFuZ19pdDogXCJJdGFsaWFub1wiLCBzZXRfbGFuZ19lczogXCJFc3BhXHUwMEYxb2xcIiwgc2V0X2xhbmdfZnI6IFwiRnJhblx1MDBFN2Fpc1wiLCBzZXRfbGFuZ19kZTogXCJEZXV0c2NoXCIsIHNldF9sYW5nX3J1OiBcIlx1MDQyMFx1MDQ0M1x1MDQ0MVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOVwiLCBzZXRfbGFuZ196aDogXCJcdTRFMkRcdTY1ODdcIixcbiAgICBjbWRfaW5zZXJ0OiBcIkluc2VydGFyIGJsb3F1ZSBsXHUwMEYzZ2ljb1wiLCBjbWRfaGVscDogXCJJbnNlcnRhciBibG9xdWUgZGUgYXl1ZGEgKEBoZWxwKVwiLCBjbWRfdGVtcGxhdGU6IFwiSW5zZXJ0YXIgYmxvcXVlIGRlc2RlIHBsYW50aWxsYVx1MjAyNlwiLCBjbWRfd3JhcDogXCJFbnZvbHZlciBzZWxlY2NpXHUwMEYzbiBlbiBibG9xdWUgbFx1MDBGM2dpY29cIiwgY21kX25hdHVyYWw6IFwiRXNjcmliaXIgY2lyY3VpdG8gZW4gbGVuZ3VhamUgbmF0dXJhbFwiLCBjbWRfZ2F0ZTogXCJJbnNlcnRhciBsXHUwMEVEbmVhIGRlIHB1ZXJ0YTogezB9XCIsIGNtZF9kaXJlY3RpdmU6IFwiSW5zZXJ0YXIgZGlyZWN0aXZhOiB7MH1cIixcbiAgICBubHBfdGl0bGU6IFwiRXNjcmliaXIgY2lyY3VpdG8gZW4gbGVuZ3VhamUgbmF0dXJhbFwiLCBubHBfZGVzYzogXCJEZXNjcmliZSB0dSBjaXJjdWl0byAoZWouICd1bmEgcHVlcnRhIHkgY29uIGVudHJhZGFzIGEgeSBiLCBlbnZcdTAwRURhbGEgYSB1bmEgcHVlcnRhIG8gY29uIGMnKTpcIiwgbmxwX2J0bjogXCJHZW5lcmFyIENpcmN1aXRvXCIsIG5scF9lcnI6IFwiTm8gc2UgcHVkbyBhbmFsaXphcjogezB9XCIsXG4gICAgc2V0X2xpbWl0czogXCJMXHUwMEVEbWl0ZXNcIiwgc2V0X21heF9pbnB1dHM6IFwiTVx1MDBFMXhpbW8gZGUgZW50cmFkYXMgYSBsYSB2ZXpcIiwgc2V0X21heF9pbnB1dHNfZGVzYzogXCJMb3MgY2lyY3VpdG9zIGNvbiBtXHUwMEUxcyBlbnRyYWRhcyBtdWVzdHJhbiB1biBlcnJvci4gMSBhIHswfS4gVGFibGFzIGRlIHZlcmRhZCB5IG1hcGFzIGRlIEthcm5hdWdoIGhhc3RhIHsxfSBlbnRyYWRhcy5cIiwgc2V0X21heF9nYXRlczogXCJNXHUwMEUxeGltbyBkZSBwdWVydGFzIGEgbGEgdmV6XCIsIHNldF9tYXhfZ2F0ZXNfZGVzYzogXCIxIGEgezB9LlwiLCBzZXRfbWF4X211eDogXCJNXHUwMEUxeGltbyBkZSBlbnRyYWRhcyBNVVhcIiwgc2V0X21heF9tdXhfZGVzYzogXCJFbCBuXHUwMEZBbWVybyBtXHUwMEUxeGltbyBkZSBlbnRyYWRhcyBwYXJhIHVuYSBwdWVydGEgTVVYLiAyIGEgezB9LlwiLFxuICAgIHNldF9kaXNwbGF5OiBcIlZpc3VhbGl6YWNpXHUwMEYzblwiLCBzZXRfc2hvd190YWJsZTogXCJNb3N0cmFyIHRhYmxhIGRlIHZlcmRhZCBhdXRvbVx1MDBFMXRpY2FtZW50ZVwiLCBzZXRfc2hvd190YWJsZV9kZXNjOiBcIlBvciBibG9xdWUgcHVlZGVzIGFudWxhciBjb24gXFxcIkBoaWRlIHRhYmxlXFxcIiBvIFxcXCJAc2hvdyB0YWJsZVxcXCIuXCIsIHNldF9zaG93X2V4cHI6IFwiTW9zdHJhciBleHByZXNpb25lcyBib29sZWFuYXNcIiwgc2V0X3Nob3dfa21hcDogXCJNb3N0cmFyIG1hcGFzIGRlIEthcm5hdWdoXCIsIHNldF9zaG93X2ttYXBfZGVzYzogXCIyIGEgNiBlbnRyYWRhcy4gTG9zIGdydXBvcyBwcm92aWVuZW4gZGVsIHJlc3VsdGFkbyBkZSBRdWluZS1NY0NsdXNrZXkuXCIsIHNldF9jb21wYWN0OiBcIkNvbGFwc2FyIGZpbGFzIFxcXCJkb24ndCBjYXJlXFxcIlwiLCBzZXRfY29tcGFjdF9kZXNjOiBcIkxhcyBmaWxhcyBjdXlhcyBzYWxpZGFzIG5vIGRlcGVuZGVuIGRlIGFsZ3VuYXMgZW50cmFkYXMgc2UgZnVzaW9uYW4geSBzZSBtdWVzdHJhbiBjb24gWC5cIiwgc2V0X2J1YmJsZXM6IFwiVmlzdGEgQnViYmxlIHB1c2hpbmdcIiwgc2V0X2J1YmJsZXNfZGVzYzogXCJEaWJ1amEgY2FkYSBwdWVydGEgY29uIGVsIHNcdTAwRURtYm9sbyBkZSBEZSBNb3JnYW4gcGFyYSBxdWUgbGFzIGJ1cmJ1amFzIGNvaW5jaWRhbi5cIixcbiAgICBzZXRfdGltaW5nOiBcIlRpZW1wb3NcIiwgc2V0X2RlbGF5OiBcIlNpbXVsYXIgcmV0cmFzb3MgZGUgcHVlcnRhc1wiLCBzZXRfZGVsYXlfZGVzYzogXCJMYXMgc2VcdTAwRjFhbGVzIHNlIHByb3BhZ2FuIGEgdHJhdlx1MDBFOXMgZGUgbGFzIHB1ZXJ0YXMgcGFzbyBhIHBhc28uXCIsIHNldF9kZWxheV9zZWM6IFwiUmV0cmFzbyBwb3IgcHVlcnRhIChzZWd1bmRvcylcIiwgc2V0X2RlbGF5X3NlY19kZXNjOiBcIjAgYSAzMC4gVXNhIC0xIHBhcmEgdW4gcmV0cmFzbyBhbGVhdG9yaW8gZW50cmUgMCB5IDUgc2VndW5kb3MuXCIsIHNldF90aW1pbmdfdmlldzogXCJWaXN0YSBkZSB0aWVtcG9zXCIsIHNldF90aW1pbmdfdmlld19kZXNjOiBcIkdyXHUwMEUxZmljbyA9IGZvcm1hcyBkZSBvbmRhLiBBbmltYWNpXHUwMEYzbiA9IGJpdHMgdmlhamFuZG8gcG9yIGxvcyBjYWJsZXMuXCIsXG4gICAgc2V0X2dyYXBoaWM6IFwiVmFsb3JlcyBnclx1MDBFMWZpY29zXCIsIHNldF9oc3BhY2luZzogXCJFc3BhY2lhZG8gaG9yaXpvbnRhbFwiLCBzZXRfaHNwYWNpbmdfZGVzYzogXCJEaXN0YW5jaWEgZW50cmUgY29sdW1uYXMgZGUgcHVlcnRhcyAocFx1MDBFRHhlbGVzIG8gJSBkZWwgYW5jaG8pLlwiLCBzZXRfdnNwYWNpbmc6IFwiRXNwYWNpYWRvIHZlcnRpY2FsIChweClcIiwgc2V0X3ZzcGFjaW5nX2Rlc2M6IFwiRGlzdGFuY2lhIGVudHJlIHB1ZXJ0YXMgZW4gbGEgbWlzbWEgY29sdW1uYS4gMCBhIDIwMC5cIixcbiAgICBzZXRfZXhwOiBcIkV4cGVyaW1lbnRhbDogcmVkdWNjaVx1MDBGM24gZGUgY2lyY3VpdG9zXCIsIHNldF9leHBfc2ltcGxpZnk6IFwiRGlidWphciBzaWVtcHJlIHVuIGNpcmN1aXRvIHJlZHVjaWRvXCIsIHNldF9leHBfc2ltcGxpZnlfZGVzYzogXCJEZXNhY3RpdmFkbyBwb3IgZGVmZWN0by4gQ2FkYSBjaXJjdWl0byByZWR1Y2lkbyBzZSB2ZXJpZmljYSBhbnRlcyBkZSBtb3N0cmFyc2UuXCIsIHNldF9yZWR1Y2VfbWV0aG9kOiBcIk1cdTAwRTl0b2RvIGRlIHJlZHVjY2lcdTAwRjNuXCIsIHNldF9yZWR1Y2VfbWV0aG9kX2Rlc2M6IFwiU3RydWN0dXJhbCByZWVzY3JpYmUgdHUgY2lyY3VpdG8gYWN0dWFsLiBMb3MgbVx1MDBFOXRvZG9zIGRlIGRvcyBuaXZlbGVzIHJlY29uc3RydXllbiBkZXNkZSBRdWluZS1NY0NsdXNrZXkuXCIsXG4gICAgc2V0X2ltcG9ydDogXCJJbXBvcnRhciBkZXNkZSBpbWFnZW5cIiwgc2V0X2ltcG9ydF9pbnN0YWxsZWQ6IFwiTGEgZXh0ZW5zaVx1MDBGM24gXFxcIkxvZ2ljIEdyYXBoIC0gSW1hZ2UgSW1wb3J0XFxcIiBlc3RcdTAwRTEgaW5zdGFsYWRhLlwiLCBzZXRfaW1wb3J0X25vdF9pbnN0YWxsZWQ6IFwiTGEgaW1wb3J0YWNpXHUwMEYzbiBkZSBpbVx1MDBFMWdlbmVzIGVzIHByb3BvcmNpb25hZGEgcG9yIGxhIGV4dGVuc2lcdTAwRjNuIHNlcGFyYWRhLlwiLFxuICAgIG5vdGljZV9jb3BpZWQ6IFwiQ29waWFkbyBhbCBwb3J0YXBhcGVsZXNcIiwgbm90aWNlX2NvcHlfZmFpbGVkOiBcIkVycm9yIGFsIGNvcGlhclwiLCBleHBvcnRfc2F2ZV9wbmc6IFwiR3VhcmRhciBjb21vIFBOR1wiLCBleHBvcnRfc2F2ZV9zdmc6IFwiR3VhcmRhciBjb21vIFNWR1wiLCBleHBvcnRfY29weV9wbmc6IFwiQ29waWFyIFBORyBhbCBwb3J0YXBhcGVsZXNcIiwgZXhwb3J0X3NhdmVkOiBcIkd1YXJkYWRvIHswfVwiLCBleHBvcnRfZmFpbGVkOiBcIkVycm9yIGRlIGV4cG9ydGFjaVx1MDBGM246IHswfVwiLCBleHBvcnRfbm90X3N1cHBvcnRlZDogXCJDb3BpYXIgaW1cdTAwRTFnZW5lcyBubyBlcyBjb21wYXRpYmxlIGNvbiBlc3RlIGRpc3Bvc2l0aXZvLlwiLCBleHBvcnRfaW1hZ2VfY29waWVkOiBcIkltYWdlbiBjb3BpYWRhXCIsXG4gICAgdWlfY29weV90YWJsZTogXCJDb3BpYXIgdGFibGEgKE1hcmtkb3duKVwiLCB1aV9jb3B5X2V4cHI6IFwiQ29waWFyIGV4cHJlc2lvbmVzIChMYVRlWClcIiwgdWlfY29weV9tZXJtYWlkOiBcIkNvcGlhciBkaWFncmFtYSAoTWVybWFpZClcIiwgdWlfc3RlcHM6IFwiTW9zdHJhciByZWR1Y2NpXHUwMEYzbiBwYXNvIGEgcGFzb1wiLCB1aV9jaXJjdWl0OiBcIkNpcmN1aXRvXCIsIHVpX3JlZHVjZWQ6IFwiUmVkdWNpZG9cIixcbiAgICBoZWxwX3RpdGxlOiBcIlJlZmVyZW5jaWEgZGUgTG9naWMgR3JhcGhcIiwgaGVscF9zZWNfZ2F0ZXM6IFwiUHVlcnRhcyBMXHUwMEYzZ2ljYXNcIiwgaGVscF9zZWNfZ2F0ZXNfZGVzYzogXCJVbmEgcHVlcnRhIHBvciBsXHUwMEVEbmVhOiAoZW50cmFkYXMpIFBVRVJUQSAoc2FsaWRhKS4gSGFzdGEgNiBlbnRyYWRhcy5cIiwgaGVscF9zZWNfc3ludGF4OiBcIkVzY3JpYmlyIGNpcmN1aXRvc1wiLCBoZWxwX3NlY19kaXJlY3RpdmVzOiBcIkRpcmVjdGl2YXMgKHByaW1lcmFzIGxcdTAwRURuZWFzKVwiLCBoZWxwX3NlY19jbGljazogXCJDb3NhcyBlbiBsYXMgcXVlIHB1ZWRlcyBoYWNlciBjbGljXCIsIGhlbHBfc2VjX2NtZDogXCJDb21hbmRvcyAoQ3RybC9DbWQgKyBQKVwiLCBoZWxwX3NlY19zZXQ6IFwiQWp1c3Rlc1wiLFxuICAgIGhlbHBfZGVzY19hbmQ6IFwiTGEgc2FsaWRhIGVzIDEgc29sbyBjdWFuZG8gdG9kYXMgbGFzIGVudHJhZGFzIHNvbiAxLlwiLCBoZWxwX2Rlc2Nfb3I6IFwiTGEgc2FsaWRhIGVzIDEgY3VhbmRvIGFsIG1lbm9zIHVuYSBlbnRyYWRhIGVzIDEuXCIsIGhlbHBfZGVzY19uYW5kOiBcIkFORCBzZWd1aWRvIGRlIE5PVC5cIiwgaGVscF9kZXNjX25vcjogXCJPUiBzZWd1aWRvIGRlIE5PVC5cIiwgaGVscF9kZXNjX3hvcjogXCJMYSBzYWxpZGEgZXMgMSBjdWFuZG8gdW4gblx1MDBGQW1lcm8gaW1wYXIgZGUgZW50cmFkYXMgZXMgMS5cIiwgaGVscF9kZXNjX3hub3I6IFwiTGEgc2FsaWRhIGVzIDEgY3VhbmRvIHVuIG5cdTAwRkFtZXJvIHBhciBkZSBlbnRyYWRhcyBlcyAxLlwiLCBoZWxwX2Rlc2Nfbm90OiBcIkludmllcnRlIHN1IFx1MDBGQW5pY2EgZW50cmFkYS5cIiwgaGVscF9kZXNjX2J1ZjogXCJDb3BpYSBzdSBcdTAwRkFuaWNhIGVudHJhZGEgKHVuIGJcdTAwRkFmZXIpLlwiLCBoZWxwX2Rlc2NfbXV4OiBcIk11bHRpcGxleG9yLiBTZWxlY2Npb25hIHVuYSBkZSBsYXMgZW50cmFkYXMgZGUgZGF0b3Mgc2VnXHUwMEZBbiBsb3MgYml0cyBzZWxlY3RvcmVzLlwiLFxuICAgIGhlbHBfbmFtZV9zZXZlcmFsOiBcIlZhcmlhcyBwdWVydGFzXCIsIGhlbHBfZGVzY19zZXZlcmFsOiBcIkxhcyBzZVx1MDBGMWFsZXMgcXVlIG5pbmd1bmEgcHVlcnRhIGNvbnRyb2xhIHNvbiBsYXMgZW50cmFkYXMuIExhcyBxdWUgbmFkaWUgdXNhIHNvbiBsYXMgc2FsaWRhcy5cIiwgaGVscF9uYW1lX3dpZGU6IFwiUHVlcnRhcyBhbmNoYXNcIiwgaGVscF9kZXNjX3dpZGU6IFwiTGFzIHB1ZXJ0YXMgcHVlZGVuIHRlbmVyIGRlIDIgYSA2IGVudHJhZGFzLlwiLCBoZWxwX25hbWVfcHJvZzogXCJNVVggUHJvZ3JhbWFibGVcIiwgaGVscF9kZXNjX3Byb2c6IFwiRGVmaW5lIHVuIE1VWCBwZXJzb25hbGl6YWRvIHVzYW5kbyB1bmEgcG90ZW5jaWEgZGUgMiBvcGVyYWNpb25lcyAoMiwgNCwgOCkuXCIsIGhlbHBfbmFtZV9jb21tOiBcIkNvbWVudGFyaW9zXCIsIGhlbHBfZGVzY19jb21tOiBcIlRvZG8gZGVzcHVcdTAwRTlzIGRlICMgbyAvLyBzZSBpZ25vcmEuXCIsXG4gICAgaGVscF9kZXNjX2hlbHA6IFwiTXVlc3RyYSBlc3RhIHJlZmVyZW5jaWEgc29icmUgZWwgY2lyY3VpdG8uXCIsIGhlbHBfZGVzY19oaWRlOiBcIk9jdWx0YXIgbyBtb3N0cmFyOiB0YWJsZSwgZXhwciwgZGlhZ3JhbSwga21hcCwgdGltaW5nLlwiLCBoZWxwX2Rlc2Nfc2ltcGxpZnk6IFwiRGlidWphIHVuIGNpcmN1aXRvIHJlZHVjaWRvIHkgdmVyaWZpY2EgcXVlIHNlYSBlcXVpdmFsZW50ZS5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQ6IFwiUmVjb25zdHJ1eWUgbGEgZnVuY2lcdTAwRjNuIGNvbW8gTkFORC1OQU5EIGRlc2RlIGxhIGNvYmVydHVyYSBtXHUwMEVEbmltYS5cIiwgaGVscF9kZXNjX2J1YmJsZXM6IFwiQnViYmxlIHB1c2hpbmc6IGxhcyBwdWVydGFzIHNlIGRpYnVqYW4gY29uIHN1IHNcdTAwRURtYm9sbyBkZSBEZSBNb3JnYW4uXCIsIGhlbHBfZGVzY19jb21wYWN0OiBcIkZ1c2lvbmEgZmlsYXMgZGUgbGEgdGFibGEgZGUgdmVyZGFkIHF1ZSBubyBkZXBlbmRlbiBkZSBhbGd1bmFzIGVudHJhZGFzLlwiLCBoZWxwX2Rlc2NfZGVsYXk6IFwiU2VndW5kb3MgZGUgcmV0cmFzbyBwb3IgcHVlcnRhICgwIGEgMzApLCBhbGVhdG9yaW8gbyBhcGFnYWRvLlwiLCBoZWxwX2Rlc2NfdGltaW5nX2dyYXBoOiBcIlJldHJhc29zIGFjdGl2YWRvcywgY29uIGVsIGdyXHUwMEUxZmljbyBkZSB0aWVtcG9zLlwiLCBoZWxwX2Rlc2NfdGltaW5nX2FuaW06IFwiUmV0cmFzb3MgYWN0aXZhZG9zLCBjb24gYml0cyB2aWFqYW5kbyBwb3IgbG9zIGNhYmxlcy5cIiwgaGVscF9kZXNjX3RpbWluZ19ib3RoOiBcIkdyXHUwMEUxZmljbyB5IGFuaW1hY2lcdTAwRjNuIGp1bnRvcy5cIixcbiAgICBoZWxwX25hbWVfaW5wdXRzOiBcIkNhamFzIGRlIGVudHJhZGFcIiwgaGVscF9kZXNjX2lucHV0czogXCJIYXogY2xpYyBlbiB1bmEgY2FqYSBhIGxhIGl6cXVpZXJkYSBwYXJhIGFsdGVybmFyIGVzYSBlbnRyYWRhIGVudHJlIDAgeSAxLlwiLCBoZWxwX25hbWVfcm93czogXCJGaWxhcyBkZSBsYSB0YWJsYVwiLCBoZWxwX2Rlc2Nfcm93czogXCJIYXogY2xpYyBlbiB1bmEgZmlsYSBwYXJhIGVzdGFibGVjZXIgbGFzIGVudHJhZGFzIGEgZXNhIGZpbGEuXCIsIGhlbHBfbmFtZV9rbWFwOiBcIkNlbGRhcyBkZSBLYXJuYXVnaFwiLCBoZWxwX2Rlc2Nfa21hcDogXCJIYXogY2xpYyBlbiB1bmEgY2VsZGEgcGFyYSBlc3RhYmxlY2VyIGxhcyBlbnRyYWRhcyBhIGVzYSBjZWxkYS5cIiwgaGVscF9uYW1lX2dhdGVzOiBcIlB1ZXJ0YXMgZW4gdmlzdGEgQGJ1YmJsZXNcIiwgaGVscF9kZXNjX2dhdGVzOiBcIkhheiBjbGljIGVuIHVuYSBwdWVydGEgcGFyYSBhbHRlcm5hciBlbnRyZSBzdXMgZG9zIHNcdTAwRURtYm9sb3MgZGUgRGUgTW9yZ2FuLlwiLCBoZWxwX2Rlc2NfZXhwb3J0OiBcIkd1YXJkYXIgY29tbyBQTkcgbyBTVkcgZW4gdHUgYlx1MDBGM3ZlZGEsIG8gY29waWFyIGVsIFBORy5cIiwgaGVscF9uYW1lX2NvcHk6IFwiQm90b25lcyBkZSBjb3BpYXJcIiwgaGVscF9kZXNjX2NvcHk6IFwiQ29waWFyIGxhIHRhYmxhIGRlIHZlcmRhZCwgbGFzIGV4cHJlc2lvbmVzIG8gZWwgY2lyY3VpdG8uXCIsXG4gICAgaGVscF9uYW1lX2NtZF9pbnNlcnQ6IFwiTG9naWMgR3JhcGg6IEluc2VydGFyIGJsb3F1ZSBsXHUwMEYzZ2ljb1wiLCBoZWxwX2Rlc2NfY21kX2luc2VydDogXCJJbnNlcnRhIHVuIGJsb3F1ZSBkZSBlamVtcGxvLlwiLCBoZWxwX25hbWVfY21kX3RlbXBsYXRlOiBcIkxvZ2ljIEdyYXBoOiBJbnNlcnRhciBibG9xdWUgZGVzZGUgcGxhbnRpbGxhXHUyMDI2XCIsIGhlbHBfZGVzY19jbWRfdGVtcGxhdGU6IFwiU2VtaXN1bWFkb3IsIHN1bWFkb3IgY29tcGxldG8sIG11bHRpcGxleG9yLCBldGMuXCIsIGhlbHBfbmFtZV9jbWRfd3JhcDogXCJMb2dpYyBHcmFwaDogRW52b2x2ZXIgc2VsZWNjaVx1MDBGM24gZW4gYmxvcXVlIGxcdTAwRjNnaWNvXCIsIGhlbHBfZGVzY19jbWRfd3JhcDogXCJDb252aWVydGUgZWwgdGV4dG8gc2VsZWNjaW9uYWRvIGVuIHVuIGJsb3F1ZS5cIiwgaGVscF9uYW1lX2NtZF9nYXRlOiBcIkxvZ2ljIEdyYXBoOiBJbnNlcnRhciBsXHUwMEVEbmVhIGRlIHB1ZXJ0YSAvIGRpcmVjdGl2YVwiLCBoZWxwX2Rlc2NfY21kX2dhdGU6IFwiVW4gY29tYW5kbyBwYXJhIGNhZGEgdGlwbyBkZSBwdWVydGEgeSBkaXJlY3RpdmEuXCIsXG4gICAgaGVscF9uYW1lX3NldF9saW06IFwiTFx1MDBFRG1pdGVzXCIsIGhlbHBfZGVzY19zZXRfbGltOiBcIk1cdTAwRTF4IGVudHJhZGFzLCBtXHUwMEUxeCBwdWVydGFzLCBtXHUwMEUxeCBlbnRyYWRhcyBNVVguXCIsIGhlbHBfbmFtZV9zZXRfZGlzcDogXCJWaXN1YWxpemFjaVx1MDBGM25cIiwgaGVscF9kZXNjX3NldF9kaXNwOiBcIk1vc3RyYXIgdGFibGEgLyBleHByZXNpb25lcyAvIG1hcGFzLCB0YWJsYSBjb21wYWN0YSwgYnViYmxlIHB1c2hpbmcuXCIsIGhlbHBfbmFtZV9zZXRfdGltZTogXCJUaWVtcG9zXCIsIGhlbHBfZGVzY19zZXRfdGltZTogXCJSZXRyYXNvIGRlIHB1ZXJ0YSB5IHZpc3RhIGRlIHRpZW1wb3MgcHJlZGV0ZXJtaW5hZGEuXCIsIGhlbHBfbmFtZV9zZXRfZ3JhcGg6IFwiVmFsb3JlcyBnclx1MDBFMWZpY29zXCIsIGhlbHBfZGVzY19zZXRfZ3JhcGg6IFwiRXNwYWNpYWRvIGhvcml6b250YWwgeSB2ZXJ0aWNhbC5cIiwgaGVscF9uYW1lX3NldF9leHA6IFwiRXhwZXJpbWVudGFsXCIsIGhlbHBfZGVzY19zZXRfZXhwOiBcIkRpYnVqYXIgc2llbXByZSB1biBjaXJjdWl0byByZWR1Y2lkby5cIlxuICB9LFxuICBmcjoge1xuICAgIHNldF9kZXNjOiBcIkxlcyBtb2RpZmljYXRpb25zIHMnYXBwbGlxdWVudCBpbW1cdTAwRTlkaWF0ZW1lbnQuIEFqb3V0ZXogQGhlbHAgXHUwMEUwIHVuIGJsb2MgcG91ciBsYSByXHUwMEU5Zlx1MDBFOXJlbmNlIGNvbXBsXHUwMEU4dGUuXCIsXG4gICAgc2V0X2xhbmd1YWdlOiBcIkxhbmd1ZVwiLCBzZXRfbGFuZ3VhZ2VfZGVzYzogXCJDaG9pc2lzc2V6IGxhIGxhbmd1ZSBkZSBsJ2ludGVyZmFjZS4gKExhIHN5bnRheGUgbG9naXF1ZSByZXN0ZSBlbiBhbmdsYWlzKS5cIixcbiAgICBzZXRfbGFuZ19hdXRvOiBcIkF1dG8gKFN1aXZyZSBPYnNpZGlhbilcIiwgc2V0X2xhbmdfZW46IFwiRW5nbGlzaFwiLCBzZXRfbGFuZ19pdDogXCJJdGFsaWFub1wiLCBzZXRfbGFuZ19lczogXCJFc3BhXHUwMEYxb2xcIiwgc2V0X2xhbmdfZnI6IFwiRnJhblx1MDBFN2Fpc1wiLCBzZXRfbGFuZ19kZTogXCJEZXV0c2NoXCIsIHNldF9sYW5nX3J1OiBcIlx1MDQyMFx1MDQ0M1x1MDQ0MVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOVwiLCBzZXRfbGFuZ196aDogXCJcdTRFMkRcdTY1ODdcIixcbiAgICBjbWRfaW5zZXJ0OiBcIkluc1x1MDBFOXJlciB1biBibG9jIGxvZ2lxdWVcIiwgY21kX2hlbHA6IFwiSW5zXHUwMEU5cmVyIHVuIGJsb2MgZCdhaWRlIChAaGVscClcIiwgY21kX3RlbXBsYXRlOiBcIkluc1x1MDBFOXJlciB1biBibG9jIGRlcHVpcyB1biBtb2RcdTAwRThsZVx1MjAyNlwiLCBjbWRfd3JhcDogXCJFbnZlbG9wcGVyIGxhIHNcdTAwRTlsZWN0aW9uIGRhbnMgdW4gYmxvYyBsb2dpcXVlXCIsIGNtZF9uYXR1cmFsOiBcIlx1MDBDOWNyaXJlIHVuIGNpcmN1aXQgZW4gbGFuZ2FnZSBuYXR1cmVsXCIsIGNtZF9nYXRlOiBcIkluc1x1MDBFOXJlciB1bmUgbGlnbmUgZGUgcG9ydGUgOiB7MH1cIiwgY21kX2RpcmVjdGl2ZTogXCJJbnNcdTAwRTlyZXIgdW5lIGRpcmVjdGl2ZSA6IHswfVwiLFxuICAgIG5scF90aXRsZTogXCJcdTAwQzljcmlyZSB1biBjaXJjdWl0IGVuIGxhbmdhZ2UgbmF0dXJlbFwiLCBubHBfZGVzYzogXCJEXHUwMEU5Y3JpdmV6IHZvdHJlIGNpcmN1aXQgKGV4OiAndW5lIHBvcnRlIGV0IGF2ZWMgbGVzIGVudHJcdTAwRTllcyBhIGV0IGIsIGVudm95ZXotbGEgXHUwMEUwIHVuZSBwb3J0ZSBvdSBhdmVjIGMnKSA6XCIsIG5scF9idG46IFwiR1x1MDBFOW5cdTAwRTlyZXIgbGUgY2lyY3VpdFwiLCBubHBfZXJyOiBcIkltcG9zc2libGUgZCdhbmFseXNlciA6IHswfVwiLFxuICAgIHNldF9saW1pdHM6IFwiTGltaXRlc1wiLCBzZXRfbWF4X2lucHV0czogXCJNYXggZCdlbnRyXHUwMEU5ZXMgXHUwMEUwIGxhIGZvaXNcIiwgc2V0X21heF9pbnB1dHNfZGVzYzogXCJMZXMgY2lyY3VpdHMgYXZlYyBwbHVzIGQnZW50clx1MDBFOWVzIGFmZmljaGVudCB1bmUgZXJyZXVyLiAxIFx1MDBFMCB7MH0uIFRhYmxlYXV4IGRlIHZcdTAwRTlyaXRcdTAwRTkganVzcXUnXHUwMEUwIHsxfSBlbnRyXHUwMEU5ZXMuXCIsIHNldF9tYXhfZ2F0ZXM6IFwiTWF4IGRlIHBvcnRlcyBcdTAwRTAgbGEgZm9pc1wiLCBzZXRfbWF4X2dhdGVzX2Rlc2M6IFwiMSBcdTAwRTAgezB9LlwiLCBzZXRfbWF4X211eDogXCJNYXggZCdlbnRyXHUwMEU5ZXMgTVVYXCIsIHNldF9tYXhfbXV4X2Rlc2M6IFwiTGUgbm9tYnJlIG1heGltdW0gZCdlbnRyXHUwMEU5ZXMgcG91ciB1bmUgcG9ydGUgTVVYLiAyIFx1MDBFMCB7MH0uXCIsXG4gICAgc2V0X2Rpc3BsYXk6IFwiQWZmaWNoYWdlXCIsIHNldF9zaG93X3RhYmxlOiBcIkFmZmljaGVyIGF1dG9tYXRpcXVlbWVudCBsYSB0YWJsZSBkZSB2XHUwMEU5cml0XHUwMEU5XCIsIHNldF9zaG93X3RhYmxlX2Rlc2M6IFwiUGFyIGJsb2MsIHZvdXMgcG91dmV6IHJlbXBsYWNlciBhdmVjIFxcXCJAaGlkZSB0YWJsZVxcXCIgb3UgXFxcIkBzaG93IHRhYmxlXFxcIi5cIiwgc2V0X3Nob3dfZXhwcjogXCJBZmZpY2hlciBsZXMgZXhwcmVzc2lvbnMgYm9vbFx1MDBFOWVubmVzXCIsIHNldF9zaG93X2ttYXA6IFwiQWZmaWNoZXIgbGVzIGNhcnRlcyBkZSBLYXJuYXVnaFwiLCBzZXRfc2hvd19rbWFwX2Rlc2M6IFwiMiBcdTAwRTAgNiBlbnRyXHUwMEU5ZXMuIExlcyBncm91cGVzIHByb3ZpZW5uZW50IGR1IHJcdTAwRTlzdWx0YXQgZGUgUXVpbmUtTWNDbHVza2V5LlwiLCBzZXRfY29tcGFjdDogXCJGdXNpb25uZXIgbGVzIGxpZ25lcyBcXFwiZG9uJ3QgY2FyZVxcXCJcIiwgc2V0X2NvbXBhY3RfZGVzYzogXCJMZXMgbGlnbmVzIGRvbnQgbGVzIHNvcnRpZXMgbmUgZFx1MDBFOXBlbmRlbnQgcGFzIGRlIGNlcnRhaW5lcyBlbnRyXHUwMEU5ZXMgc29udCBmdXNpb25uXHUwMEU5ZXMgYXZlYyBYLlwiLCBzZXRfYnViYmxlczogXCJWdWUgQnViYmxlIHB1c2hpbmdcIiwgc2V0X2J1YmJsZXNfZGVzYzogXCJEZXNzaW5lIGNoYXF1ZSBwb3J0ZSBhdmVjIGxlIHN5bWJvbGUgZGUgRGUgTW9yZ2FuIHBvdXIgcXVlIGxlcyBidWxsZXMgY29ycmVzcG9uZGVudC5cIixcbiAgICBzZXRfdGltaW5nOiBcIlRpbWluZ1wiLCBzZXRfZGVsYXk6IFwiU2ltdWxlciBsZXMgZFx1MDBFOWxhaXMgZGUgcG9ydGVcIiwgc2V0X2RlbGF5X2Rlc2M6IFwiTGVzIHNpZ25hdXggc2UgcHJvcGFnZW50IFx1MDBFMCB0cmF2ZXJzIGxlcyBwb3J0ZXMgXHUwMEU5dGFwZSBwYXIgXHUwMEU5dGFwZS5cIiwgc2V0X2RlbGF5X3NlYzogXCJEXHUwMEU5bGFpIHBhciBwb3J0ZSAoc2Vjb25kZXMpXCIsIHNldF9kZWxheV9zZWNfZGVzYzogXCIwIFx1MDBFMCAzMC4gVXRpbGlzZXogLTEgcG91ciB1biBkXHUwMEU5bGFpIGFsXHUwMEU5YXRvaXJlIGVudHJlIDAgZXQgNSBzZWNvbmRlcy5cIiwgc2V0X3RpbWluZ192aWV3OiBcIlZ1ZSBUaW1pbmdcIiwgc2V0X3RpbWluZ192aWV3X2Rlc2M6IFwiR3JhcGhpcXVlID0gZm9ybWVzIGQnb25kZS4gQW5pbWF0aW9uID0gYml0cyB2b3lhZ2VhbnQgbGUgbG9uZyBkZXMgZmlscy5cIixcbiAgICBzZXRfZ3JhcGhpYzogXCJWYWxldXJzIGdyYXBoaXF1ZXNcIiwgc2V0X2hzcGFjaW5nOiBcIkVzcGFjZW1lbnQgaG9yaXpvbnRhbFwiLCBzZXRfaHNwYWNpbmdfZGVzYzogXCJEaXN0YW5jZSBlbnRyZSBsZXMgY29sb25uZXMgZGUgcG9ydGVzIChwaXhlbHMgb3UgJSBkZSBsYSBsYXJnZXVyKS5cIiwgc2V0X3ZzcGFjaW5nOiBcIkVzcGFjZW1lbnQgdmVydGljYWwgKHB4KVwiLCBzZXRfdnNwYWNpbmdfZGVzYzogXCJEaXN0YW5jZSBlbnRyZSBsZXMgcG9ydGVzIGRhbnMgbGEgbVx1MDBFQW1lIGNvbG9ubmUuIDAgXHUwMEUwIDIwMC5cIixcbiAgICBzZXRfZXhwOiBcIkV4cFx1MDBFOXJpbWVudGFsIDogclx1MDBFOWR1Y3Rpb24gZGUgY2lyY3VpdFwiLCBzZXRfZXhwX3NpbXBsaWZ5OiBcIlRvdWpvdXJzIGRlc3NpbmVyIHVuIGNpcmN1aXQgclx1MDBFOWR1aXRcIiwgc2V0X2V4cF9zaW1wbGlmeV9kZXNjOiBcIkRcdTAwRTlzYWN0aXZcdTAwRTkgcGFyIGRcdTAwRTlmYXV0LiBDaGFxdWUgY2lyY3VpdCByXHUwMEU5ZHVpdCBlc3Qgdlx1MDBFOXJpZmlcdTAwRTkgYXZhbnQgZCdcdTAwRUF0cmUgYWZmaWNoXHUwMEU5LlwiLCBzZXRfcmVkdWNlX21ldGhvZDogXCJNXHUwMEU5dGhvZGUgZGUgclx1MDBFOWR1Y3Rpb25cIiwgc2V0X3JlZHVjZV9tZXRob2RfZGVzYzogXCJTdHJ1Y3R1cmFsIHJcdTAwRTlcdTAwRTljcml0IHZvdHJlIGNpcmN1aXQgYWN0dWVsLiBMZXMgbVx1MDBFOXRob2RlcyBcdTAwRTAgZGV1eCBuaXZlYXV4IHJlY29uc3RydWlzZW50IFx1MDBFMCBwYXJ0aXIgZGUgUXVpbmUtTWNDbHVza2V5LlwiLFxuICAgIHNldF9pbXBvcnQ6IFwiSW1wb3J0ZXIgZGVwdWlzIHVuZSBpbWFnZVwiLCBzZXRfaW1wb3J0X2luc3RhbGxlZDogXCJMJ2V4dGVuc2lvbiBcXFwiTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcXFwiIGVzdCBpbnN0YWxsXHUwMEU5ZS5cIiwgc2V0X2ltcG9ydF9ub3RfaW5zdGFsbGVkOiBcIkwnaW1wb3J0YXRpb24gZCdpbWFnZXMgZXN0IGZvdXJuaWUgcGFyIGwnZXh0ZW5zaW9uIHNcdTAwRTlwYXJcdTAwRTllLlwiLFxuICAgIG5vdGljZV9jb3BpZWQ6IFwiQ29waVx1MDBFOSBkYW5zIGxlIHByZXNzZS1wYXBpZXJzXCIsIG5vdGljZV9jb3B5X2ZhaWxlZDogXCJcdTAwQzljaGVjIGRlIGxhIGNvcGllXCIsIGV4cG9ydF9zYXZlX3BuZzogXCJFbnJlZ2lzdHJlciBlbiBQTkdcIiwgZXhwb3J0X3NhdmVfc3ZnOiBcIkVucmVnaXN0cmVyIGVuIFNWR1wiLCBleHBvcnRfY29weV9wbmc6IFwiQ29waWVyIGxlIFBOR1wiLCBleHBvcnRfc2F2ZWQ6IFwiRW5yZWdpc3RyXHUwMEU5IHswfVwiLCBleHBvcnRfZmFpbGVkOiBcIlx1MDBDOWNoZWMgZGUgbCdleHBvcnRhdGlvbiA6IHswfVwiLCBleHBvcnRfbm90X3N1cHBvcnRlZDogXCJMYSBjb3BpZSBkJ2ltYWdlcyBuJ2VzdCBwYXMgcHJpc2UgZW4gY2hhcmdlIHN1ciBjZXQgYXBwYXJlaWwuXCIsIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiSW1hZ2UgY29waVx1MDBFOWVcIixcbiAgICB1aV9jb3B5X3RhYmxlOiBcIkNvcGllciBsZSB0YWJsZWF1IChNYXJrZG93bilcIiwgdWlfY29weV9leHByOiBcIkNvcGllciBsZXMgZXhwcmVzc2lvbnMgKExhVGVYKVwiLCB1aV9jb3B5X21lcm1haWQ6IFwiQ29waWVyIGxlIGRpYWdyYW1tZSAoTWVybWFpZClcIiwgdWlfc3RlcHM6IFwiQWZmaWNoZXIgbGEgclx1MDBFOWR1Y3Rpb24gXHUwMEU5dGFwZSBwYXIgXHUwMEU5dGFwZVwiLCB1aV9jaXJjdWl0OiBcIkNpcmN1aXRcIiwgdWlfcmVkdWNlZDogXCJSXHUwMEU5ZHVpdFwiLFxuICAgIGhlbHBfdGl0bGU6IFwiUlx1MDBFOWZcdTAwRTlyZW5jZSBMb2dpYyBHcmFwaFwiLCBoZWxwX3NlY19nYXRlczogXCJQb3J0ZXMgTG9naXF1ZXNcIiwgaGVscF9zZWNfZ2F0ZXNfZGVzYzogXCJVbmUgcG9ydGUgcGFyIGxpZ25lIDogKGVudHJcdTAwRTllcykgUE9SVEUgKHNvcnRpZSkuIEp1c3F1J1x1MDBFMCA2IGVudHJcdTAwRTllcy5cIiwgaGVscF9zZWNfc3ludGF4OiBcIlx1MDBDOWNyaXJlIGRlcyBjaXJjdWl0c1wiLCBoZWxwX3NlY19kaXJlY3RpdmVzOiBcIkRpcmVjdGl2ZXMgKHByZW1pXHUwMEU4cmVzIGxpZ25lcylcIiwgaGVscF9zZWNfY2xpY2s6IFwiXHUwMEM5bFx1MDBFOW1lbnRzIGNsaXF1YWJsZXNcIiwgaGVscF9zZWNfY21kOiBcIkNvbW1hbmRlcyAoQ3RybC9DbWQgKyBQKVwiLCBoZWxwX3NlY19zZXQ6IFwiUGFyYW1cdTAwRTh0cmVzXCIsXG4gICAgaGVscF9kZXNjX2FuZDogXCJMYSBzb3J0aWUgZXN0IDEgdW5pcXVlbWVudCBsb3JzcXVlIHRvdXRlcyBsZXMgZW50clx1MDBFOWVzIHNvbnQgMS5cIiwgaGVscF9kZXNjX29yOiBcIkxhIHNvcnRpZSBlc3QgMSBsb3JzcXUnYXUgbW9pbnMgdW5lIGVudHJcdTAwRTllIGVzdCAxLlwiLCBoZWxwX2Rlc2NfbmFuZDogXCJBTkQgc3VpdmkgZGUgTk9ULlwiLCBoZWxwX2Rlc2Nfbm9yOiBcIk9SIHN1aXZpIGRlIE5PVC5cIiwgaGVscF9kZXNjX3hvcjogXCJMYSBzb3J0aWUgZXN0IDEgbG9yc3F1J3VuIG5vbWJyZSBpbXBhaXIgZCdlbnRyXHUwMEU5ZXMgZXN0IDEuXCIsIGhlbHBfZGVzY194bm9yOiBcIkxhIHNvcnRpZSBlc3QgMSBsb3JzcXUndW4gbm9tYnJlIHBhaXIgZCdlbnRyXHUwMEU5ZXMgZXN0IDEuXCIsIGhlbHBfZGVzY19ub3Q6IFwiSW52ZXJzZSBzb24gdW5pcXVlIGVudHJcdTAwRTllLlwiLCBoZWxwX2Rlc2NfYnVmOiBcIkNvcGllIHNvbiB1bmlxdWUgZW50clx1MDBFOWUgKHVuIHRhbXBvbikuXCIsIGhlbHBfZGVzY19tdXg6IFwiTXVsdGlwbGV4ZXVyLiBTXHUwMEU5bGVjdGlvbm5lIGwndW5lIGRlcyBlbnRyXHUwMEU5ZXMgZGUgZG9ublx1MDBFOWVzIGVuIGZvbmN0aW9uIGRlcyBiaXRzIGRlIHNcdTAwRTlsZWN0aW9uLlwiLFxuICAgIGhlbHBfbmFtZV9zZXZlcmFsOiBcIlBsdXNpZXVycyBwb3J0ZXNcIiwgaGVscF9kZXNjX3NldmVyYWw6IFwiTGVzIHNpZ25hdXggcXUnYXVjdW5lIHBvcnRlIG5lIHBpbG90ZSBzb250IGxlcyBlbnRyXHUwMEU5ZXMuIExlcyBzaWduYXV4IHF1ZSBwZXJzb25uZSBuJ3V0aWxpc2Ugc29udCBsZXMgc29ydGllcy5cIiwgaGVscF9uYW1lX3dpZGU6IFwiUG9ydGVzIGxhcmdlc1wiLCBoZWxwX2Rlc2Nfd2lkZTogXCJMZXMgcG9ydGVzIHBldXZlbnQgcHJlbmRyZSBkZSAyIFx1MDBFMCA2IGVudHJcdTAwRTllcy5cIiwgaGVscF9uYW1lX3Byb2c6IFwiTVVYIFByb2dyYW1tYWJsZVwiLCBoZWxwX2Rlc2NfcHJvZzogXCJEXHUwMEU5ZmluaXNzZXogdW4gTVVYIHBlcnNvbm5hbGlzXHUwMEU5IGVuIHV0aWxpc2FudCB1bmUgcHVpc3NhbmNlIGRlIDIgb3BcdTAwRTlyYXRpb25zICgyLCA0LCA4KS5cIiwgaGVscF9uYW1lX2NvbW06IFwiQ29tbWVudGFpcmVzXCIsIGhlbHBfZGVzY19jb21tOiBcIlRvdXQgY2UgcXVpIHN1aXQgIyBvdSAvLyBlc3QgaWdub3JcdTAwRTkuXCIsXG4gICAgaGVscF9kZXNjX2hlbHA6IFwiQWZmaWNoZSBjZXR0ZSByXHUwMEU5Zlx1MDBFOXJlbmNlIGF1LWRlc3N1cyBkdSBjaXJjdWl0LlwiLCBoZWxwX2Rlc2NfaGlkZTogXCJNYXNxdWVyIG91IGFmZmljaGVyIDogdGFibGUsIGV4cHIsIGRpYWdyYW0sIGttYXAsIHRpbWluZy5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5OiBcIkRlc3NpbmUgdW4gY2lyY3VpdCByXHUwMEU5ZHVpdCBldCB2XHUwMEU5cmlmaWUgcXUnaWwgZXN0IFx1MDBFOXF1aXZhbGVudC5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQ6IFwiUmVjb25zdHJ1aXQgbGEgZm9uY3Rpb24gZW4gTkFORC1OQU5EIFx1MDBFMCBwYXJ0aXIgZGUgbGEgY291dmVydHVyZSBtaW5pbWFsZS5cIiwgaGVscF9kZXNjX2J1YmJsZXM6IFwiQnViYmxlIHB1c2hpbmcgOiBsZXMgcG9ydGVzIHNvbnQgZGVzc2luXHUwMEU5ZXMgYXZlYyBsZXVyIHN5bWJvbGUgZGUgRGUgTW9yZ2FuLlwiLCBoZWxwX2Rlc2NfY29tcGFjdDogXCJGdXNpb25uZSBsZXMgbGlnbmVzIGRlIGxhIHRhYmxlIGRlIHZcdTAwRTlyaXRcdTAwRTkgcXVpIG5lIGRcdTAwRTlwZW5kZW50IHBhcyBkZSBjZXJ0YWluZXMgZW50clx1MDBFOWVzLlwiLCBoZWxwX2Rlc2NfZGVsYXk6IFwiU2Vjb25kZXMgZGUgZFx1MDBFOWxhaSBwYXIgcG9ydGUgKDAgXHUwMEUwIDMwKSwgYWxcdTAwRTlhdG9pcmUsIG91IGRcdTAwRTlzYWN0aXZcdTAwRTkuXCIsIGhlbHBfZGVzY190aW1pbmdfZ3JhcGg6IFwiRFx1MDBFOWxhaXMgYWN0aXZcdTAwRTlzLCBhdmVjIGxlIGdyYXBoaXF1ZSBkZSBzeW5jaHJvbmlzYXRpb24uXCIsIGhlbHBfZGVzY190aW1pbmdfYW5pbTogXCJEXHUwMEU5bGFpcyBhY3Rpdlx1MDBFOXMsIGF2ZWMgZGVzIGJpdHMgdm95YWdlYW50IGxlIGxvbmcgZGVzIGZpbHMuXCIsIGhlbHBfZGVzY190aW1pbmdfYm90aDogXCJHcmFwaGlxdWUgZXQgYW5pbWF0aW9uIGVuc2VtYmxlLlwiLFxuICAgIGhlbHBfbmFtZV9pbnB1dHM6IFwiQ2FzZXMgZCdlbnRyXHUwMEU5ZVwiLCBoZWxwX2Rlc2NfaW5wdXRzOiBcIkNsaXF1ZXogc3VyIHVuZSBjYXNlIFx1MDBFMCBnYXVjaGUgcG91ciBiYXNjdWxlciBjZXR0ZSBlbnRyXHUwMEU5ZSBlbnRyZSAwIGV0IDEuXCIsIGhlbHBfbmFtZV9yb3dzOiBcIkxpZ25lcyBkZSBsYSB0YWJsZSBkZSB2XHUwMEU5cml0XHUwMEU5XCIsIGhlbHBfZGVzY19yb3dzOiBcIkNsaXF1ZXogc3VyIHVuZSBsaWduZSBwb3VyIGRcdTAwRTlmaW5pciBsZXMgZW50clx1MDBFOWVzIHN1ciBjZXR0ZSBsaWduZS5cIiwgaGVscF9uYW1lX2ttYXA6IFwiQ2VsbHVsZXMgZGUgS2FybmF1Z2hcIiwgaGVscF9kZXNjX2ttYXA6IFwiQ2xpcXVleiBzdXIgdW5lIGNlbGx1bGUgcG91ciBkXHUwMEU5ZmluaXIgbGVzIGVudHJcdTAwRTllcyBzdXIgY2V0dGUgY2VsbHVsZS5cIiwgaGVscF9uYW1lX2dhdGVzOiBcIlBvcnRlcyBlbiB2dWUgQGJ1YmJsZXNcIiwgaGVscF9kZXNjX2dhdGVzOiBcIkNsaXF1ZXogc3VyIHVuZSBwb3J0ZSBwb3VyIGxhIGJhc2N1bGVyIGVudHJlIHNlcyBkZXV4IHN5bWJvbGVzIGRlIERlIE1vcmdhbi5cIiwgaGVscF9kZXNjX2V4cG9ydDogXCJFbnJlZ2lzdHJleiBhdSBmb3JtYXQgUE5HIG91IFNWRyBkYW5zIHZvdHJlIGNvZmZyZSwgb3UgY29waWV6IGxlIFBORy5cIiwgaGVscF9uYW1lX2NvcHk6IFwiQm91dG9ucyBkZSBjb3BpZVwiLCBoZWxwX2Rlc2NfY29weTogXCJDb3BpZXogbGEgdGFibGUgZGUgdlx1MDBFOXJpdFx1MDBFOSwgbGVzIGV4cHJlc3Npb25zIG91IGxlIGNpcmN1aXQuXCIsXG4gICAgaGVscF9uYW1lX2NtZF9pbnNlcnQ6IFwiTG9naWMgR3JhcGggOiBJbnNcdTAwRTlyZXIgdW4gYmxvYyBsb2dpcXVlXCIsIGhlbHBfZGVzY19jbWRfaW5zZXJ0OiBcIkluc1x1MDBFOHJlIHVuIGJsb2MgZCdleGVtcGxlLlwiLCBoZWxwX25hbWVfY21kX3RlbXBsYXRlOiBcIkxvZ2ljIEdyYXBoIDogSW5zXHUwMEU5cmVyIHVuIGJsb2MgZGVwdWlzIHVuIG1vZFx1MDBFOGxlXHUyMDI2XCIsIGhlbHBfZGVzY19jbWRfdGVtcGxhdGU6IFwiRGVtaS1hZGRpdGlvbm5ldXIsIGFkZGl0aW9ubmV1ciBjb21wbGV0LCBtdWx0aXBsZXhldXIsIGV0Yy5cIiwgaGVscF9uYW1lX2NtZF93cmFwOiBcIkxvZ2ljIEdyYXBoIDogRW52ZWxvcHBlciBsYSBzXHUwMEU5bGVjdGlvbiBkYW5zIHVuIGJsb2MgbG9naXF1ZVwiLCBoZWxwX2Rlc2NfY21kX3dyYXA6IFwiVHJhbnNmb3JtZSBsZSB0ZXh0ZSBzXHUwMEU5bGVjdGlvbm5cdTAwRTkgZW4gYmxvYy5cIiwgaGVscF9uYW1lX2NtZF9nYXRlOiBcIkxvZ2ljIEdyYXBoIDogSW5zXHUwMEU5cmVyIHVuZSBsaWduZSBkZSBwb3J0ZSAvIGRpcmVjdGl2ZVwiLCBoZWxwX2Rlc2NfY21kX2dhdGU6IFwiVW5lIGNvbW1hbmRlIHBvdXIgY2hhcXVlIHR5cGUgZGUgcG9ydGUgZXQgZGlyZWN0aXZlLlwiLFxuICAgIGhlbHBfbmFtZV9zZXRfbGltOiBcIkxpbWl0ZXNcIiwgaGVscF9kZXNjX3NldF9saW06IFwiTWF4IGVudHJcdTAwRTllcywgbWF4IHBvcnRlcywgbWF4IGVudHJcdTAwRTllcyBNVVguXCIsIGhlbHBfbmFtZV9zZXRfZGlzcDogXCJBZmZpY2hhZ2VcIiwgaGVscF9kZXNjX3NldF9kaXNwOiBcIkFmZmljaGVyIHRhYmxlIC8gZXhwcmVzc2lvbnMgLyBjYXJ0ZXMsIHRhYmxlIGNvbXBhY3RlLCBidWJibGUgcHVzaGluZy5cIiwgaGVscF9uYW1lX3NldF90aW1lOiBcIlRpbWluZ1wiLCBoZWxwX2Rlc2Nfc2V0X3RpbWU6IFwiRFx1MDBFOWxhaSBkZSBwb3J0ZSBldCB2dWUgVGltaW5nIHBhciBkXHUwMEU5ZmF1dC5cIiwgaGVscF9uYW1lX3NldF9ncmFwaDogXCJWYWxldXJzIGdyYXBoaXF1ZXNcIiwgaGVscF9kZXNjX3NldF9ncmFwaDogXCJFc3BhY2VtZW50IGhvcml6b250YWwgZXQgdmVydGljYWwuXCIsIGhlbHBfbmFtZV9zZXRfZXhwOiBcIkV4cFx1MDBFOXJpbWVudGFsXCIsIGhlbHBfZGVzY19zZXRfZXhwOiBcIlRvdWpvdXJzIGRlc3NpbmVyIHVuIGNpcmN1aXQgclx1MDBFOWR1aXQuXCJcbiAgfSxcbiAgZGU6IHtcbiAgICBzZXRfZGVzYzogXCJcdTAwQzRuZGVydW5nZW4gd2VyZGVuIHNvZm9ydCBcdTAwRkNiZXJub21tZW4uIEZcdTAwRkNnZW4gU2llIEBoZWxwIHp1IGVpbmVtIEJsb2NrIGhpbnp1IGZcdTAwRkNyIGRpZSB2b2xsc3RcdTAwRTRuZGlnZSBSZWZlcmVuei5cIixcbiAgICBzZXRfbGFuZ3VhZ2U6IFwiU3ByYWNoZVwiLCBzZXRfbGFuZ3VhZ2VfZGVzYzogXCJXXHUwMEU0aGxlbiBTaWUgZGllIFNwcmFjaGUgZlx1MDBGQ3IgZGllIEJlbnV0emVyb2JlcmZsXHUwMEU0Y2hlLiAoRGllIExvZ2lrc3ludGF4IGJsZWlidCBhdWYgRW5nbGlzY2gpLlwiLFxuICAgIHNldF9sYW5nX2F1dG86IFwiQXV0byAoT2JzaWRpYW4gZm9sZ2VuKVwiLCBzZXRfbGFuZ19lbjogXCJFbmdsaXNoXCIsIHNldF9sYW5nX2l0OiBcIkl0YWxpYW5vXCIsIHNldF9sYW5nX2VzOiBcIkVzcGFcdTAwRjFvbFwiLCBzZXRfbGFuZ19mcjogXCJGcmFuXHUwMEU3YWlzXCIsIHNldF9sYW5nX2RlOiBcIkRldXRzY2hcIiwgc2V0X2xhbmdfcnU6IFwiXHUwNDIwXHUwNDQzXHUwNDQxXHUwNDQxXHUwNDNBXHUwNDM4XHUwNDM5XCIsIHNldF9sYW5nX3poOiBcIlx1NEUyRFx1NjU4N1wiLFxuICAgIGNtZF9pbnNlcnQ6IFwiTG9naWtibG9jayBlaW5mXHUwMEZDZ2VuXCIsIGNtZF9oZWxwOiBcIkhpbGZlYmxvY2sgZWluZlx1MDBGQ2dlbiAoQGhlbHApXCIsIGNtZF90ZW1wbGF0ZTogXCJMb2dpa2Jsb2NrIGF1cyBWb3JsYWdlIGVpbmZcdTAwRkNnZW5cdTIwMjZcIiwgY21kX3dyYXA6IFwiQXVzd2FobCBpbiBMb2dpa2Jsb2NrIGVpbmJldHRlblwiLCBjbWRfbmF0dXJhbDogXCJTY2hhbHRrcmVpcyBpbiBuYXRcdTAwRkNybGljaGVyIFNwcmFjaGUgc2NocmVpYmVuXCIsIGNtZF9nYXRlOiBcIkdhdHRlcnplaWxlIGVpbmZcdTAwRkNnZW46IHswfVwiLCBjbWRfZGlyZWN0aXZlOiBcIkRpcmVrdGl2ZSBlaW5mXHUwMEZDZ2VuOiB7MH1cIixcbiAgICBubHBfdGl0bGU6IFwiU2NoYWx0a3JlaXMgaW4gbmF0XHUwMEZDcmxpY2hlciBTcHJhY2hlIHNjaHJlaWJlblwiLCBubHBfZGVzYzogXCJCZXNjaHJlaWJlbiBTaWUgSWhyZW4gU2NoYWx0a3JlaXMgKHouQi4gJ2VpbiB1bmQtR2F0dGVyIG1pdCBFaW5nXHUwMEU0bmdlbiBhIHVuZCBiLCBzZW5kZW4gU2llIGVzIGFuIGVpbiBvZGVyLUdhdHRlciBtaXQgYycpOlwiLCBubHBfYnRuOiBcIlNjaGFsdGtyZWlzIGdlbmVyaWVyZW5cIiwgbmxwX2VycjogXCJLb25udGUgbmljaHQgYW5hbHlzaWVydCB3ZXJkZW46IHswfVwiLFxuICAgIHNldF9saW1pdHM6IFwiR3JlbnplblwiLCBzZXRfbWF4X2lucHV0czogXCJNYXguIEVpbmdcdTAwRTRuZ2UgZ2xlaWNoemVpdGlnXCIsIHNldF9tYXhfaW5wdXRzX2Rlc2M6IFwiU2NoYWx0a3JlaXNlIG1pdCBtZWhyIEVpbmdcdTAwRTRuZ2VuIHplaWdlbiBlaW5lbiBGZWhsZXIuIDEgYmlzIHswfS4gV2FocmhlaXRzdGFiZWxsZW4gYmlzIHsxfSBFaW5nXHUwMEU0bmdlLlwiLCBzZXRfbWF4X2dhdGVzOiBcIk1heC4gR2F0dGVyIGdsZWljaHplaXRpZ1wiLCBzZXRfbWF4X2dhdGVzX2Rlc2M6IFwiMSBiaXMgezB9LlwiLCBzZXRfbWF4X211eDogXCJNYXguIE1VWC1FaW5nXHUwMEU0bmdlXCIsIHNldF9tYXhfbXV4X2Rlc2M6IFwiRGllIG1heGltYWxlIEFuemFobCB2b24gRWluZ1x1MDBFNG5nZW4gZlx1MDBGQ3IgZWluIE1VWC1HYXR0ZXIuIDIgYmlzIHswfS5cIixcbiAgICBzZXRfZGlzcGxheTogXCJBbnplaWdlXCIsIHNldF9zaG93X3RhYmxlOiBcIldhaHJoZWl0c3RhYmVsbGUgYXV0b21hdGlzY2ggYW56ZWlnZW5cIiwgc2V0X3Nob3dfdGFibGVfZGVzYzogXCJQcm8gQmxvY2sgbWl0IFxcXCJAaGlkZSB0YWJsZVxcXCIgb2RlciBcXFwiQHNob3cgdGFibGVcXFwiIFx1MDBGQ2JlcnNjaHJlaWJiYXIuXCIsIHNldF9zaG93X2V4cHI6IFwiQm9vbGVzY2hlIEF1c2RyXHUwMEZDY2tlIGFuemVpZ2VuXCIsIHNldF9zaG93X2ttYXA6IFwiS2FybmF1Z2gtRGlhZ3JhbW1lIGFuemVpZ2VuXCIsIHNldF9zaG93X2ttYXBfZGVzYzogXCIyIGJpcyA2IEVpbmdcdTAwRTRuZ2UuIEdydXBwZW4gc3RhbW1lbiBhdXMgZGVtIFF1aW5lLU1jQ2x1c2tleS1FcmdlYm5pcy5cIiwgc2V0X2NvbXBhY3Q6IFwiXFxcIkRvbid0IGNhcmVcXFwiLVplaWxlbiB6dXNhbW1lbmtsYXBwZW5cIiwgc2V0X2NvbXBhY3RfZGVzYzogXCJaZWlsZW4sIGRlcmVuIEF1c2dcdTAwRTRuZ2UgbmljaHQgdm9uIGVpbmlnZW4gRWluZ1x1MDBFNG5nZW4gYWJoXHUwMEU0bmdlbiwgd2VyZGVuIHp1c2FtbWVuZ2VmYXNzdCB1bmQgbWl0IFggYW5nZXplaWd0LlwiLCBzZXRfYnViYmxlczogXCJCdWJibGUtUHVzaGluZy1BbnNpY2h0XCIsIHNldF9idWJibGVzX2Rlc2M6IFwiWmVpY2huZXQgamVkZXMgR2F0dGVyIG1pdCBkZW0gRGUtTW9yZ2FuLVN5bWJvbC5cIixcbiAgICBzZXRfdGltaW5nOiBcIlRpbWluZ1wiLCBzZXRfZGVsYXk6IFwiR2F0dGVydmVyelx1MDBGNmdlcnVuZ2VuIHNpbXVsaWVyZW5cIiwgc2V0X2RlbGF5X2Rlc2M6IFwiU2lnbmFsZSBicmVpdGVuIHNpY2ggc2Nocml0dHdlaXNlIGR1cmNoIGRpZSBHYXR0ZXIgYXVzLlwiLCBzZXRfZGVsYXlfc2VjOiBcIlZlcnpcdTAwRjZnZXJ1bmcgcHJvIEdhdHRlciAoU2VrdW5kZW4pXCIsIHNldF9kZWxheV9zZWNfZGVzYzogXCIwIGJpcyAzMC4gVmVyd2VuZGVuIFNpZSAtMSBmXHUwMEZDciBlaW5lIHp1Zlx1MDBFNGxsaWdlIFZlcnpcdTAwRjZnZXJ1bmcgendpc2NoZW4gMCB1bmQgNSBTZWt1bmRlbi5cIiwgc2V0X3RpbWluZ192aWV3OiBcIlRpbWluZy1BbnNpY2h0XCIsIHNldF90aW1pbmdfdmlld19kZXNjOiBcIkRpYWdyYW1tID0gV2VsbGVuZm9ybWVuLiBBbmltYXRpb24gPSBCaXRzLCBkaWUgZW50bGFuZyBkZXIgRHJcdTAwRTRodGUgcmVpc2VuLlwiLFxuICAgIHNldF9ncmFwaGljOiBcIkdyYWZpc2NoZSBXZXJ0ZVwiLCBzZXRfaHNwYWNpbmc6IFwiSG9yaXpvbnRhbGVyIEFic3RhbmRcIiwgc2V0X2hzcGFjaW5nX2Rlc2M6IFwiQWJzdGFuZCB6d2lzY2hlbiBHYXR0ZXJzcGFsdGVuIChQaXhlbCBvZGVyICUgZGVyIEJyZWl0ZSkuXCIsIHNldF92c3BhY2luZzogXCJWZXJ0aWthbGVyIEFic3RhbmQgKHB4KVwiLCBzZXRfdnNwYWNpbmdfZGVzYzogXCJBYnN0YW5kIHp3aXNjaGVuIEdhdHRlcm4gaW4gZGVyc2VsYmVuIFNwYWx0ZS4gMCBiaXMgMjAwLlwiLFxuICAgIHNldF9leHA6IFwiRXhwZXJpbWVudGVsbDogU2NoYWx0a3JlaXNyZWR1emllcnVuZ1wiLCBzZXRfZXhwX3NpbXBsaWZ5OiBcIkltbWVyIGVpbmVuIHJlZHV6aWVydGVuIFNjaGFsdGtyZWlzIHplaWNobmVuXCIsIHNldF9leHBfc2ltcGxpZnlfZGVzYzogXCJTdGFuZGFyZG1cdTAwRTRcdTAwREZpZyBhdXMuIEplZGVyIHJlZHV6aWVydGUgU2NoYWx0a3JlaXMgd2lyZCB2b3IgZGVyIEFuemVpZ2UgXHUwMEZDYmVycHJcdTAwRkNmdC5cIiwgc2V0X3JlZHVjZV9tZXRob2Q6IFwiUmVkdXppZXJ1bmdzbWV0aG9kZVwiLCBzZXRfcmVkdWNlX21ldGhvZF9kZXNjOiBcIlN0cnVjdHVyYWwgc2NocmVpYnQgSWhyZW4gYWt0dWVsbGVuIFNjaGFsdGtyZWlzIHVtLiBad2Vpc3R1ZmlnZSBNZXRob2RlbiBiYXVlbiBhdWYgUXVpbmUtTWNDbHVza2V5IGF1Zi5cIixcbiAgICBzZXRfaW1wb3J0OiBcIkF1cyBCaWxkIGltcG9ydGllcmVuXCIsIHNldF9pbXBvcnRfaW5zdGFsbGVkOiBcIkRpZSBFcndlaXRlcnVuZyBcXFwiTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcXFwiIGlzdCBpbnN0YWxsaWVydC5cIiwgc2V0X2ltcG9ydF9ub3RfaW5zdGFsbGVkOiBcIkRlciBCaWxkaW1wb3J0IHdpcmQgdm9uIGRlciBzZXBhcmF0ZW4gRXJ3ZWl0ZXJ1bmcgYmVyZWl0Z2VzdGVsbHQuXCIsXG4gICAgbm90aWNlX2NvcGllZDogXCJJbiBkaWUgWndpc2NoZW5hYmxhZ2Uga29waWVydFwiLCBub3RpY2VfY29weV9mYWlsZWQ6IFwiS29waWVyZW4gZmVobGdlc2NobGFnZW5cIiwgZXhwb3J0X3NhdmVfcG5nOiBcIkFscyBQTkcgc3BlaWNoZXJuXCIsIGV4cG9ydF9zYXZlX3N2ZzogXCJBbHMgU1ZHIHNwZWljaGVyblwiLCBleHBvcnRfY29weV9wbmc6IFwiUE5HIGluIGRpZSBad2lzY2hlbmFibGFnZSBrb3BpZXJlblwiLCBleHBvcnRfc2F2ZWQ6IFwiR2VzcGVpY2hlcnQgezB9XCIsIGV4cG9ydF9mYWlsZWQ6IFwiRXhwb3J0IGZlaGxnZXNjaGxhZ2VuOiB7MH1cIiwgZXhwb3J0X25vdF9zdXBwb3J0ZWQ6IFwiRGFzIEtvcGllcmVuIHZvbiBCaWxkZXJuIHdpcmQgYXVmIGRpZXNlbSBHZXJcdTAwRTR0IG5pY2h0IHVudGVyc3RcdTAwRkN0enQuXCIsIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiQmlsZCBrb3BpZXJ0XCIsXG4gICAgdWlfY29weV90YWJsZTogXCJUYWJlbGxlIGtvcGllcmVuIChNYXJrZG93bilcIiwgdWlfY29weV9leHByOiBcIkF1c2RyXHUwMEZDY2tlIGtvcGllcmVuIChMYVRlWClcIiwgdWlfY29weV9tZXJtYWlkOiBcIkRpYWdyYW1tIGtvcGllcmVuIChNZXJtYWlkKVwiLCB1aV9zdGVwczogXCJTY2hyaXR0LWZcdTAwRkNyLVNjaHJpdHQtUmVkdXppZXJ1bmcgYW56ZWlnZW5cIiwgdWlfY2lyY3VpdDogXCJTY2hhbHRrcmVpc1wiLCB1aV9yZWR1Y2VkOiBcIlJlZHV6aWVydFwiLFxuICAgIGhlbHBfdGl0bGU6IFwiTG9naWMgR3JhcGggUmVmZXJlbnpcIiwgaGVscF9zZWNfZ2F0ZXM6IFwiR2F0dGVyXCIsIGhlbHBfc2VjX2dhdGVzX2Rlc2M6IFwiRWluIEdhdHRlciBwcm8gWmVpbGU6IChFaW5nXHUwMEU0bmdlKSBHQVRURVIgKEF1c2dhbmcpLiBCaXMgenUgNiBFaW5nXHUwMEU0bmdlLlwiLCBoZWxwX3NlY19zeW50YXg6IFwiU2NoYWx0a3JlaXNlIHNjaHJlaWJlblwiLCBoZWxwX3NlY19kaXJlY3RpdmVzOiBcIkRpcmVrdGl2ZW4gKGVyc3RlIFplaWxlbilcIiwgaGVscF9zZWNfY2xpY2s6IFwiS2xpY2tiYXJlIEVsZW1lbnRlXCIsIGhlbHBfc2VjX2NtZDogXCJCZWZlaGxlIChTdHJnL0NtZCArIFApXCIsIGhlbHBfc2VjX3NldDogXCJFaW5zdGVsbHVuZ2VuXCIsXG4gICAgaGVscF9kZXNjX2FuZDogXCJEaWUgQXVzZ2FiZSBpc3QgbnVyIGRhbm4gMSwgd2VubiBhbGxlIEVpbmdcdTAwRTRuZ2UgMSBzaW5kLlwiLCBoZWxwX2Rlc2Nfb3I6IFwiRGllIEF1c2dhYmUgaXN0IDEsIHdlbm4gbWluZGVzdGVucyBlaW4gRWluZ2FuZyAxIGlzdC5cIiwgaGVscF9kZXNjX25hbmQ6IFwiQU5EIGdlZm9sZ3Qgdm9uIE5PVC5cIiwgaGVscF9kZXNjX25vcjogXCJPUiBnZWZvbGd0IHZvbiBOT1QuXCIsIGhlbHBfZGVzY194b3I6IFwiRGllIEF1c2dhYmUgaXN0IDEsIHdlbm4gZWluZSB1bmdlcmFkZSBBbnphaGwgdm9uIEVpbmdcdTAwRTRuZ2VuIDEgaXN0LlwiLCBoZWxwX2Rlc2NfeG5vcjogXCJEaWUgQXVzZ2FiZSBpc3QgMSwgd2VubiBlaW5lIGdlcmFkZSBBbnphaGwgdm9uIEVpbmdcdTAwRTRuZ2VuIDEgaXN0LlwiLCBoZWxwX2Rlc2Nfbm90OiBcIkludmVydGllcnQgc2VpbmVuIGVpbnppZ2VuIEVpbmdhbmcuXCIsIGhlbHBfZGVzY19idWY6IFwiS29waWVydCBzZWluZW4gZWluemlnZW4gRWluZ2FuZyAoZWluIFB1ZmZlcikuXCIsIGhlbHBfZGVzY19tdXg6IFwiTXVsdGlwbGV4ZXIuIFdcdTAwRTRobHQgZWluZW4gZGVyIERhdGVuZWluZ1x1MDBFNG5nZSBiYXNpZXJlbmQgYXVmIGRlbiBTZWxla3Rvci1CaXRzIGF1cy5cIixcbiAgICBoZWxwX25hbWVfc2V2ZXJhbDogXCJNZWhyZXJlIEdhdHRlclwiLCBoZWxwX2Rlc2Nfc2V2ZXJhbDogXCJTaWduYWxlLCBkaWUgdm9uIGtlaW5lbSBHYXR0ZXIgZ2VzdGV1ZXJ0IHdlcmRlbiwgc2luZCBkaWUgRWluZ1x1MDBFNG5nZS4gU2lnbmFsZSwgZGllIG5pZW1hbmQgbnV0enQsIHNpbmQgZGllIEF1c2dcdTAwRTRuZ2UuXCIsIGhlbHBfbmFtZV93aWRlOiBcIkJyZWl0ZSBHYXR0ZXJcIiwgaGVscF9kZXNjX3dpZGU6IFwiR2F0dGVyIGtcdTAwRjZubmVuIDIgYmlzIDYgRWluZ1x1MDBFNG5nZSBoYWJlbi5cIiwgaGVscF9uYW1lX3Byb2c6IFwiUHJvZ3JhbW1pZXJiYXJlciBNVVhcIiwgaGVscF9kZXNjX3Byb2c6IFwiRGVmaW5pZXJlbiBTaWUgZWluZW4gYmVudXR6ZXJkZWZpbmllcnRlbiBNVVggbWl0IGVpbmVyIFp3ZWllcnBvdGVueiB2b24gT3BlcmF0aW9uZW4gKDIsIDQsIDgpLlwiLCBoZWxwX25hbWVfY29tbTogXCJLb21tZW50YXJlXCIsIGhlbHBfZGVzY19jb21tOiBcIkFsbGVzIG5hY2ggIyBvZGVyIC8vIHdpcmQgaWdub3JpZXJ0LlwiLFxuICAgIGhlbHBfZGVzY19oZWxwOiBcIlplaWd0IGRpZXNlIFJlZmVyZW56IFx1MDBGQ2JlciBkZXIgU2NoYWx0dW5nIGFuLlwiLCBoZWxwX2Rlc2NfaGlkZTogXCJBdXNibGVuZGVuIG9kZXIgYW56ZWlnZW46IHRhYmxlLCBleHByLCBkaWFncmFtLCBrbWFwLCB0aW1pbmcuXCIsIGhlbHBfZGVzY19zaW1wbGlmeTogXCJaZWljaG5ldCBlaW5lIHJlZHV6aWVydGUgU2NoYWx0dW5nIHVuZCBwclx1MDBGQ2Z0LCBvYiBzaWUgXHUwMEU0cXVpdmFsZW50IGlzdC5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQ6IFwiUmVrb25zdHJ1aWVydCBkaWUgRnVua3Rpb24gYWxzIE5BTkQtTkFORCBhdXMgZGVyIG1pbmltYWxlbiBcdTAwRENiZXJkZWNrdW5nLlwiLCBoZWxwX2Rlc2NfYnViYmxlczogXCJCdWJibGUtUHVzaGluZzogR2F0dGVyIHdlcmRlbiBtaXQgaWhyZW0gRGUtTW9yZ2FuLVN5bWJvbCBnZXplaWNobmV0LlwiLCBoZWxwX2Rlc2NfY29tcGFjdDogXCJGYXNzdCBaZWlsZW4gZGVyIFdhaHJoZWl0c3RhYmVsbGUgenVzYW1tZW4sIGRpZSBuaWNodCB2b24gZWluaWdlbiBFaW5nXHUwMEU0bmdlbiBhYmhcdTAwRTRuZ2VuLlwiLCBoZWxwX2Rlc2NfZGVsYXk6IFwiVmVyelx1MDBGNmdlcnVuZyBpbiBTZWt1bmRlbiBwcm8gR2F0dGVyICgwIGJpcyAzMCksIHp1Zlx1MDBFNGxsaWcgb2RlciBhdXMuXCIsIGhlbHBfZGVzY190aW1pbmdfZ3JhcGg6IFwiVmVyelx1MDBGNmdlcnVuZ2VuIGFuLCBtaXQgZGVtIFRpbWluZy1EaWFncmFtbS5cIiwgaGVscF9kZXNjX3RpbWluZ19hbmltOiBcIlZlcnpcdTAwRjZnZXJ1bmdlbiBhbiwgbWl0IEJpdHMsIGRpZSBlbnRsYW5nIGRlciBEclx1MDBFNGh0ZSByZWlzZW4uXCIsIGhlbHBfZGVzY190aW1pbmdfYm90aDogXCJEaWFncmFtbSB1bmQgQW5pbWF0aW9uIHp1c2FtbWVuLlwiLFxuICAgIGhlbHBfbmFtZV9pbnB1dHM6IFwiRWluZ2FiZWZlbGRlclwiLCBoZWxwX2Rlc2NfaW5wdXRzOiBcIktsaWNrZW4gU2llIGF1ZiBlaW4gRmVsZCBsaW5rcywgdW0gZGllc2VuIEVpbmdhbmcgendpc2NoZW4gMCB1bmQgMSB1bXp1c2NoYWx0ZW4uXCIsIGhlbHBfbmFtZV9yb3dzOiBcIldhaHJoZWl0c3RhYmVsbGVuLVplaWxlblwiLCBoZWxwX2Rlc2Nfcm93czogXCJLbGlja2VuIFNpZSBhdWYgZWluZSBaZWlsZSwgdW0gZGllIEVpbmdcdTAwRTRuZ2UgYXVmIGRpZXNlIFplaWxlIHp1IHNldHplbi5cIiwgaGVscF9uYW1lX2ttYXA6IFwiS2FybmF1Z2gtWmVsbGVuXCIsIGhlbHBfZGVzY19rbWFwOiBcIktsaWNrZW4gU2llIGF1ZiBlaW5lIFplbGxlLCB1bSBkaWUgRWluZ1x1MDBFNG5nZSBhdWYgZGllc2UgWmVsbGUgenUgc2V0emVuLlwiLCBoZWxwX25hbWVfZ2F0ZXM6IFwiR2F0dGVyIGluIEBidWJibGVzLUFuc2ljaHRcIiwgaGVscF9kZXNjX2dhdGVzOiBcIktsaWNrZW4gU2llIGF1ZiBlaW4gR2F0dGVyLCB1bSBlcyB6d2lzY2hlbiBzZWluZW4gYmVpZGVuIERlLU1vcmdhbi1TeW1ib2xlbiB1bXp1c2NoYWx0ZW4uXCIsIGhlbHBfZGVzY19leHBvcnQ6IFwiQWxzIFBORyBvZGVyIFNWRyBpbSBWYXVsdCBzcGVpY2hlcm4gb2RlciBkYXMgUE5HIGtvcGllcmVuLlwiLCBoZWxwX25hbWVfY29weTogXCJLb3BpZXItU2NoYWx0ZmxcdTAwRTRjaGVuXCIsIGhlbHBfZGVzY19jb3B5OiBcIktvcGllcmVuIFNpZSBkaWUgV2FocmhlaXRzdGFiZWxsZSwgZGllIEF1c2RyXHUwMEZDY2tlIG9kZXIgZGllIFNjaGFsdHVuZy5cIixcbiAgICBoZWxwX25hbWVfY21kX2luc2VydDogXCJMb2dpYyBHcmFwaDogTG9naWtibG9jayBlaW5mXHUwMEZDZ2VuXCIsIGhlbHBfZGVzY19jbWRfaW5zZXJ0OiBcIkZcdTAwRkNndCBlaW5lbiBCZWlzcGllbGJsb2NrIGVpbi5cIiwgaGVscF9uYW1lX2NtZF90ZW1wbGF0ZTogXCJMb2dpYyBHcmFwaDogTG9naWtibG9jayBhdXMgVm9ybGFnZSBlaW5mXHUwMEZDZ2VuXHUyMDI2XCIsIGhlbHBfZGVzY19jbWRfdGVtcGxhdGU6IFwiSGFsYmFkZGllcmVyLCBWb2xsYWRkaWVyZXIsIE11bHRpcGxleGVyLCBldGMuXCIsIGhlbHBfbmFtZV9jbWRfd3JhcDogXCJMb2dpYyBHcmFwaDogQXVzd2FobCBpbiBMb2dpa2Jsb2NrIGVpbmJldHRlblwiLCBoZWxwX2Rlc2NfY21kX3dyYXA6IFwiV2FuZGVsdCBkZW4gYXVzZ2V3XHUwMEU0aGx0ZW4gVGV4dCBpbiBlaW5lbiBCbG9jayB1bS5cIiwgaGVscF9uYW1lX2NtZF9nYXRlOiBcIkxvZ2ljIEdyYXBoOiBHYXR0ZXJ6ZWlsZSAvIERpcmVrdGl2ZSBlaW5mXHUwMEZDZ2VuXCIsIGhlbHBfZGVzY19jbWRfZ2F0ZTogXCJFaW4gQmVmZWhsIGZcdTAwRkNyIGplZGVuIEdhdHRlcnR5cCB1bmQgamVkZSBEaXJla3RpdmUuXCIsXG4gICAgaGVscF9uYW1lX3NldF9saW06IFwiR3JlbnplblwiLCBoZWxwX2Rlc2Nfc2V0X2xpbTogXCJNYXguIEVpbmdcdTAwRTRuZ2UsIG1heC4gR2F0dGVyLCBtYXguIE1VWC1FaW5nXHUwMEU0bmdlLlwiLCBoZWxwX25hbWVfc2V0X2Rpc3A6IFwiQW56ZWlnZVwiLCBoZWxwX2Rlc2Nfc2V0X2Rpc3A6IFwiVGFiZWxsZSAvIEF1c2RyXHUwMEZDY2tlIC8gRGlhZ3JhbW1lIGFuemVpZ2VuLCBrb21wYWt0ZSBUYWJlbGxlLCBCdWJibGUtUHVzaGluZy5cIiwgaGVscF9uYW1lX3NldF90aW1lOiBcIlRpbWluZ1wiLCBoZWxwX2Rlc2Nfc2V0X3RpbWU6IFwiR2F0dGVydmVyelx1MDBGNmdlcnVuZyB1bmQgU3RhbmRhcmQtVGltaW5nLUFuc2ljaHQuXCIsIGhlbHBfbmFtZV9zZXRfZ3JhcGg6IFwiR3JhZmlzY2hlIFdlcnRlXCIsIGhlbHBfZGVzY19zZXRfZ3JhcGg6IFwiSG9yaXpvbnRhbGVyIHVuZCB2ZXJ0aWthbGVyIEFic3RhbmQuXCIsIGhlbHBfbmFtZV9zZXRfZXhwOiBcIkV4cGVyaW1lbnRlbGxcIiwgaGVscF9kZXNjX3NldF9leHA6IFwiSW1tZXIgZWluZSByZWR1emllcnRlIFNjaGFsdHVuZyB6ZWljaG5lbi5cIlxuICB9LFxuICBydToge1xuICAgIHNldF9kZXNjOiBcIlx1MDQxOFx1MDQzN1x1MDQzQ1x1MDQzNVx1MDQzRFx1MDQzNVx1MDQzRFx1MDQzOFx1MDQ0RiBcdTA0M0ZcdTA0NDBcdTA0MzhcdTA0M0NcdTA0MzVcdTA0M0RcdTA0NEZcdTA0NEVcdTA0NDJcdTA0NDFcdTA0NEYgXHUwNDQxXHUwNDQwXHUwNDMwXHUwNDM3XHUwNDQzLiBcdTA0MTRcdTA0M0VcdTA0MzFcdTA0MzBcdTA0MzJcdTA0NENcdTA0NDJcdTA0MzUgQGhlbHAgXHUwNDMyIFx1MDQzMVx1MDQzQlx1MDQzRVx1MDQzQSBcdTA0MzRcdTA0M0JcdTA0NEYgXHUwNDNGXHUwNDNFXHUwNDNCXHUwNDQzXHUwNDQ3XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDRGIFx1MDQzRlx1MDQzRVx1MDQzQlx1MDQzRFx1MDQzRVx1MDQzOSBcdTA0NDFcdTA0M0ZcdTA0NDBcdTA0MzBcdTA0MzJcdTA0M0FcdTA0MzguXCIsXG4gICAgc2V0X2xhbmd1YWdlOiBcIlx1MDQyRlx1MDQzN1x1MDQ0Qlx1MDQzQVwiLCBzZXRfbGFuZ3VhZ2VfZGVzYzogXCJcdTA0MTJcdTA0NEJcdTA0MzFcdTA0MzVcdTA0NDBcdTA0MzhcdTA0NDJcdTA0MzUgXHUwNDRGXHUwNDM3XHUwNDRCXHUwNDNBIFx1MDQzOFx1MDQzRFx1MDQ0Mlx1MDQzNVx1MDQ0MFx1MDQ0NFx1MDQzNVx1MDQzOVx1MDQ0MVx1MDQzMC4gKFx1MDQxQlx1MDQzRVx1MDQzM1x1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOSBcdTA0NDFcdTA0MzhcdTA0M0RcdTA0NDJcdTA0MzBcdTA0M0FcdTA0NDFcdTA0MzhcdTA0NDEgXHUwNDNFXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDM1XHUwNDQyXHUwNDQxXHUwNDRGIFx1MDQzRFx1MDQzMCBcdTA0MzBcdTA0M0RcdTA0MzNcdTA0M0JcdTA0MzhcdTA0MzlcdTA0NDFcdTA0M0FcdTA0M0VcdTA0M0MpLlwiLFxuICAgIHNldF9sYW5nX2F1dG86IFwiXHUwNDEwXHUwNDMyXHUwNDQyXHUwNDNFIChcdTA0M0FcdTA0MzBcdTA0M0EgXHUwNDMyIE9ic2lkaWFuKVwiLCBzZXRfbGFuZ19lbjogXCJFbmdsaXNoXCIsIHNldF9sYW5nX2l0OiBcIkl0YWxpYW5vXCIsIHNldF9sYW5nX2VzOiBcIkVzcGFcdTAwRjFvbFwiLCBzZXRfbGFuZ19mcjogXCJGcmFuXHUwMEU3YWlzXCIsIHNldF9sYW5nX2RlOiBcIkRldXRzY2hcIiwgc2V0X2xhbmdfcnU6IFwiXHUwNDIwXHUwNDQzXHUwNDQxXHUwNDQxXHUwNDNBXHUwNDM4XHUwNDM5XCIsIHNldF9sYW5nX3poOiBcIlx1NEUyRFx1NjU4N1wiLFxuICAgIGNtZF9pbnNlcnQ6IFwiXHUwNDEyXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDMyXHUwNDM4XHUwNDQyXHUwNDRDIFx1MDQzQlx1MDQzRVx1MDQzM1x1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOSBcdTA0MzFcdTA0M0JcdTA0M0VcdTA0M0FcIiwgY21kX2hlbHA6IFwiXHUwNDEyXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDMyXHUwNDM4XHUwNDQyXHUwNDRDIFx1MDQzMVx1MDQzQlx1MDQzRVx1MDQzQSBcdTA0NDFcdTA0M0ZcdTA0NDBcdTA0MzBcdTA0MzJcdTA0M0FcdTA0MzggKEBoZWxwKVwiLCBjbWRfdGVtcGxhdGU6IFwiXHUwNDEyXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDMyXHUwNDM4XHUwNDQyXHUwNDRDIFx1MDQzMVx1MDQzQlx1MDQzRVx1MDQzQSBcdTA0MzhcdTA0MzcgXHUwNDQ4XHUwNDMwXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNEXHUwNDMwXHUyMDI2XCIsIGNtZF93cmFwOiBcIlx1MDQxRVx1MDQzMVx1MDQzNVx1MDQ0MFx1MDQzRFx1MDQ0M1x1MDQ0Mlx1MDQ0QyBcdTA0MzJcdTA0NEJcdTA0MzRcdTA0MzVcdTA0M0JcdTA0MzVcdTA0M0RcdTA0MzhcdTA0MzUgXHUwNDMyIFx1MDQzQlx1MDQzRVx1MDQzM1x1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOSBcdTA0MzFcdTA0M0JcdTA0M0VcdTA0M0FcIiwgY21kX25hdHVyYWw6IFwiXHUwNDFEXHUwNDMwXHUwNDNGXHUwNDM4XHUwNDQxXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0MVx1MDQ0NVx1MDQzNVx1MDQzQ1x1MDQ0MyBcdTA0M0RcdTA0MzAgXHUwNDM1XHUwNDQxXHUwNDQyXHUwNDM1XHUwNDQxXHUwNDQyXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDNEXHUwNDNFXHUwNDNDIFx1MDQ0Rlx1MDQzN1x1MDQ0Qlx1MDQzQVx1MDQzNVwiLCBjbWRfZ2F0ZTogXCJcdTA0MTJcdTA0NDFcdTA0NDJcdTA0MzBcdTA0MzJcdTA0MzhcdTA0NDJcdTA0NEMgXHUwNDQxXHUwNDQyXHUwNDQwXHUwNDNFXHUwNDNBXHUwNDQzIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0RjogezB9XCIsIGNtZF9kaXJlY3RpdmU6IFwiXHUwNDEyXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDMyXHUwNDM4XHUwNDQyXHUwNDRDIFx1MDQzNFx1MDQzOFx1MDQ0MFx1MDQzNVx1MDQzQVx1MDQ0Mlx1MDQzOFx1MDQzMlx1MDQ0MzogezB9XCIsXG4gICAgbmxwX3RpdGxlOiBcIlx1MDQxRFx1MDQzMFx1MDQzRlx1MDQzOFx1MDQ0MVx1MDQzMFx1MDQ0Mlx1MDQ0QyBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NDMgXHUwNDNEXHUwNDMwIFx1MDQzNVx1MDQ0MVx1MDQ0Mlx1MDQzNVx1MDQ0MVx1MDQ0Mlx1MDQzMlx1MDQzNVx1MDQzRFx1MDQzRFx1MDQzRVx1MDQzQyBcdTA0NEZcdTA0MzdcdTA0NEJcdTA0M0FcdTA0MzVcIiwgbmxwX2Rlc2M6IFwiXHUwNDFFXHUwNDNGXHUwNDM4XHUwNDQ4XHUwNDM4XHUwNDQyXHUwNDM1IFx1MDQzMlx1MDQzMFx1MDQ0OFx1MDQ0MyBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NDMgKFx1MDQzRFx1MDQzMFx1MDQzRlx1MDQ0MFx1MDQzOFx1MDQzQ1x1MDQzNVx1MDQ0MCwgJ1x1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0QyBcdTA0MzggXHUwNDQxIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzMFx1MDQzQ1x1MDQzOCBhIFx1MDQzOCBiLCBcdTA0M0VcdTA0NDJcdTA0M0ZcdTA0NDBcdTA0MzBcdTA0MzJcdTA0MzhcdTA0NDJcdTA0NEMgXHUwNDM1XHUwNDMzXHUwNDNFIFx1MDQzRFx1MDQzMCBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0NEMgXHUwNDM4XHUwNDNCXHUwNDM4IFx1MDQ0MSBjJyk6XCIsIG5scF9idG46IFwiXHUwNDIxXHUwNDMzXHUwNDM1XHUwNDNEXHUwNDM1XHUwNDQwXHUwNDM4XHUwNDQwXHUwNDNFXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0MVx1MDQ0NVx1MDQzNVx1MDQzQ1x1MDQ0M1wiLCBubHBfZXJyOiBcIlx1MDQxRFx1MDQzNSBcdTA0NDNcdTA0MzRcdTA0MzBcdTA0M0JcdTA0M0VcdTA0NDFcdTA0NEMgXHUwNDQwXHUwNDMwXHUwNDM3XHUwNDNFXHUwNDMxXHUwNDQwXHUwNDMwXHUwNDQyXHUwNDRDOiB7MH1cIixcbiAgICBzZXRfbGltaXRzOiBcIlx1MDQxQlx1MDQzOFx1MDQzQ1x1MDQzOFx1MDQ0Mlx1MDQ0QlwiLCBzZXRfbWF4X2lucHV0czogXCJcdTA0MUNcdTA0MzBcdTA0M0FcdTA0NDEuIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiBcdTA0M0VcdTA0MzRcdTA0M0RcdTA0M0VcdTA0MzJcdTA0NDBcdTA0MzVcdTA0M0NcdTA0MzVcdTA0M0RcdTA0M0RcdTA0M0VcIiwgc2V0X21heF9pbnB1dHNfZGVzYzogXCJcdTA0MjFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NEIgXHUwNDQxIFx1MDQzMVx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQ0OFx1MDQzOFx1MDQzQyBcdTA0M0FcdTA0M0VcdTA0M0JcdTA0MzhcdTA0NDdcdTA0MzVcdTA0NDFcdTA0NDJcdTA0MzJcdTA0M0VcdTA0M0MgXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0XHUwNDNFXHUwNDMyIFx1MDQzRlx1MDQzRVx1MDQzQVx1MDQzMFx1MDQzN1x1MDQ0Qlx1MDQzMlx1MDQzMFx1MDQ0RVx1MDQ0MiBcdTA0M0VcdTA0NDhcdTA0MzhcdTA0MzFcdTA0M0FcdTA0NDMuIFx1MDQxRVx1MDQ0MiAxIFx1MDQzNFx1MDQzRSB7MH0uIFx1MDQyMlx1MDQzMFx1MDQzMVx1MDQzQlx1MDQzOFx1MDQ0Nlx1MDQ0QiBcdTA0MzhcdTA0NDFcdTA0NDJcdTA0MzhcdTA0M0RcdTA0M0RcdTA0M0VcdTA0NDFcdTA0NDJcdTA0MzggXHUwNDM0XHUwNDNFIHsxfSBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0M0VcdTA0MzIuXCIsIHNldF9tYXhfZ2F0ZXM6IFwiXHUwNDFDXHUwNDMwXHUwNDNBXHUwNDQxLiBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzVcdTA0MzkgXHUwNDNFXHUwNDM0XHUwNDNEXHUwNDNFXHUwNDMyXHUwNDQwXHUwNDM1XHUwNDNDXHUwNDM1XHUwNDNEXHUwNDNEXHUwNDNFXCIsIHNldF9tYXhfZ2F0ZXNfZGVzYzogXCJcdTA0MUVcdTA0NDIgMSBcdTA0MzRcdTA0M0UgezB9LlwiLCBzZXRfbWF4X211eDogXCJcdTA0MUNcdTA0MzBcdTA0M0FcdTA0NDEuIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiBNVVhcIiwgc2V0X21heF9tdXhfZGVzYzogXCJcdTA0MUNcdTA0MzBcdTA0M0FcdTA0NDFcdTA0MzhcdTA0M0NcdTA0MzBcdTA0M0JcdTA0NENcdTA0M0RcdTA0M0VcdTA0MzUgXHUwNDNBXHUwNDNFXHUwNDNCXHUwNDM4XHUwNDQ3XHUwNDM1XHUwNDQxXHUwNDQyXHUwNDMyXHUwNDNFIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiBcdTA0MzRcdTA0M0JcdTA0NEYgXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDQyXHUwNDM4XHUwNDNCXHUwNDRGIE1VWC4gXHUwNDFFXHUwNDQyIDIgXHUwNDM0XHUwNDNFIHswfS5cIixcbiAgICBzZXRfZGlzcGxheTogXCJcdTA0MUVcdTA0NDJcdTA0M0VcdTA0MzFcdTA0NDBcdTA0MzBcdTA0MzZcdTA0MzVcdTA0M0RcdTA0MzhcdTA0MzVcIiwgc2V0X3Nob3dfdGFibGU6IFwiXHUwNDEwXHUwNDMyXHUwNDQyXHUwNDNFXHUwNDNDXHUwNDMwXHUwNDQyXHUwNDM4XHUwNDQ3XHUwNDM1XHUwNDQxXHUwNDNBXHUwNDM4IFx1MDQzRlx1MDQzRVx1MDQzQVx1MDQzMFx1MDQzN1x1MDQ0Qlx1MDQzMlx1MDQzMFx1MDQ0Mlx1MDQ0QyBcdTA0NDJcdTA0MzBcdTA0MzFcdTA0M0JcdTA0MzhcdTA0NDZcdTA0NDMgXHUwNDM4XHUwNDQxXHUwNDQyXHUwNDM4XHUwNDNEXHUwNDNEXHUwNDNFXHUwNDQxXHUwNDQyXHUwNDM4XCIsIHNldF9zaG93X3RhYmxlX2Rlc2M6IFwiXHUwNDE0XHUwNDNCXHUwNDRGIFx1MDQzQVx1MDQzMFx1MDQzNlx1MDQzNFx1MDQzRVx1MDQzM1x1MDQzRSBcdTA0MzFcdTA0M0JcdTA0M0VcdTA0M0FcdTA0MzAgXHUwNDNDXHUwNDNFXHUwNDM2XHUwNDNEXHUwNDNFIFx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzNVx1MDQzRVx1MDQzRlx1MDQ0MFx1MDQzNVx1MDQzNFx1MDQzNVx1MDQzQlx1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0NDEgXHUwNDNGXHUwNDNFXHUwNDNDXHUwNDNFXHUwNDQ5XHUwNDRDXHUwNDRFIFxcXCJAaGlkZSB0YWJsZVxcXCIgXHUwNDM4XHUwNDNCXHUwNDM4IFxcXCJAc2hvdyB0YWJsZVxcXCIuXCIsIHNldF9zaG93X2V4cHI6IFwiXHUwNDFGXHUwNDNFXHUwNDNBXHUwNDMwXHUwNDM3XHUwNDRCXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQzQlx1MDQzRVx1MDQzM1x1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzNSBcdTA0MzJcdTA0NEJcdTA0NDBcdTA0MzBcdTA0MzZcdTA0MzVcdTA0M0RcdTA0MzhcdTA0NEZcIiwgc2V0X3Nob3dfa21hcDogXCJcdTA0MUZcdTA0M0VcdTA0M0FcdTA0MzBcdTA0MzdcdTA0NEJcdTA0MzJcdTA0MzBcdTA0NDJcdTA0NEMgXHUwNDNBXHUwNDMwXHUwNDQwXHUwNDQyXHUwNDRCIFx1MDQxQVx1MDQzMFx1MDQ0MFx1MDQzRFx1MDQzRVwiLCBzZXRfc2hvd19rbWFwX2Rlc2M6IFwiXHUwNDFFXHUwNDQyIDIgXHUwNDM0XHUwNDNFIDYgXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0XHUwNDNFXHUwNDMyLiBcdTA0MTNcdTA0NDBcdTA0NDNcdTA0M0ZcdTA0M0ZcdTA0NEIgXHUwNDNGXHUwNDNFXHUwNDNCXHUwNDQzXHUwNDQ3XHUwNDM1XHUwNDNEXHUwNDRCIFx1MDQzOFx1MDQzNyBcdTA0M0NcdTA0MzVcdTA0NDJcdTA0M0VcdTA0MzRcdTA0MzAgXHUwNDFBXHUwNDQzXHUwNDMwXHUwNDM5XHUwNDNEXHUwNDMwLVx1MDQxQ1x1MDQzMFx1MDQzQVx1MDQxQVx1MDQzQlx1MDQzMFx1MDQ0MVx1MDQzQVx1MDQzOC5cIiwgc2V0X2NvbXBhY3Q6IFwiXHUwNDIxXHUwNDMyXHUwNDNFXHUwNDQwXHUwNDMwXHUwNDQ3XHUwNDM4XHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0MVx1MDQ0Mlx1MDQ0MFx1MDQzRVx1MDQzQVx1MDQzOCBcXFwiXHUwNDMxXHUwNDM1XHUwNDM3XHUwNDQwXHUwNDMwXHUwNDM3XHUwNDNCXHUwNDM4XHUwNDQ3XHUwNDNEXHUwNDNFXHUwNDMzXHUwNDNFIFx1MDQ0MVx1MDQzRVx1MDQ0MVx1MDQ0Mlx1MDQzRVx1MDQ0Rlx1MDQzRFx1MDQzOFx1MDQ0RlxcXCJcIiwgc2V0X2NvbXBhY3RfZGVzYzogXCJcdTA0MjFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0MzgsIFx1MDQzMlx1MDQ0Qlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQ0QiBcdTA0M0FcdTA0M0VcdTA0NDJcdTA0M0VcdTA0NDBcdTA0NEJcdTA0NDUgXHUwNDNEXHUwNDM1IFx1MDQzN1x1MDQzMFx1MDQzMlx1MDQzOFx1MDQ0MVx1MDQ0Rlx1MDQ0MiBcdTA0M0VcdTA0NDIgXHUwNDNEXHUwNDM1XHUwNDNBXHUwNDNFXHUwNDQyXHUwNDNFXHUwNDQwXHUwNDRCXHUwNDQ1IFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiwgXHUwNDNFXHUwNDMxXHUwNDRBXHUwNDM1XHUwNDM0XHUwNDM4XHUwNDNEXHUwNDRGXHUwNDRFXHUwNDQyXHUwNDQxXHUwNDRGIFx1MDQzOCBcdTA0M0VcdTA0NDJcdTA0M0VcdTA0MzFcdTA0NDBcdTA0MzBcdTA0MzZcdTA0MzBcdTA0NEVcdTA0NDJcdTA0NDFcdTA0NEYgXHUwNDQxIFguXCIsIHNldF9idWJibGVzOiBcIlx1MDQyMFx1MDQzNVx1MDQzNlx1MDQzOFx1MDQzQyBcdTA0M0ZcdTA0NDBcdTA0M0VcdTA0MzRcdTA0MzJcdTA0MzhcdTA0MzZcdTA0MzVcdTA0M0RcdTA0MzhcdTA0NEYgXHUwNDNGXHUwNDQzXHUwNDM3XHUwNDRCXHUwNDQwXHUwNDRDXHUwNDNBXHUwNDNFXHUwNDMyXCIsIHNldF9idWJibGVzX2Rlc2M6IFwiXHUwNDIwXHUwNDM4XHUwNDQxXHUwNDQzXHUwNDM1XHUwNDQyIFx1MDQzQVx1MDQzMFx1MDQzNlx1MDQzNFx1MDQ0Qlx1MDQzOSBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0NEMgXHUwNDQxIFx1MDQ0MVx1MDQzOFx1MDQzQ1x1MDQzMlx1MDQzRVx1MDQzQlx1MDQzRVx1MDQzQyBcdTA0MTRcdTA0MzUgXHUwNDFDXHUwNDNFXHUwNDQwXHUwNDMzXHUwNDMwXHUwNDNEXHUwNDMwLlwiLFxuICAgIHNldF90aW1pbmc6IFwiXHUwNDIyXHUwNDMwXHUwNDM5XHUwNDNDXHUwNDM4XHUwNDNEXHUwNDMzXCIsIHNldF9kZWxheTogXCJcdTA0MThcdTA0M0NcdTA0MzhcdTA0NDJcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0NDJcdTA0NEMgXHUwNDM3XHUwNDMwXHUwNDM0XHUwNDM1XHUwNDQwXHUwNDM2XHUwNDNBXHUwNDM4IFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQzNVx1MDQzOVwiLCBzZXRfZGVsYXlfZGVzYzogXCJcdTA0MjFcdTA0MzhcdTA0MzNcdTA0M0RcdTA0MzBcdTA0M0JcdTA0NEIgXHUwNDQwXHUwNDMwXHUwNDQxXHUwNDNGXHUwNDQwXHUwNDNFXHUwNDQxXHUwNDQyXHUwNDQwXHUwNDMwXHUwNDNEXHUwNDRGXHUwNDRFXHUwNDQyXHUwNDQxXHUwNDRGIFx1MDQ0N1x1MDQzNVx1MDQ0MFx1MDQzNVx1MDQzNyBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzggXHUwNDQ4XHUwNDMwXHUwNDMzIFx1MDQzN1x1MDQzMCBcdTA0NDhcdTA0MzBcdTA0MzNcdTA0M0VcdTA0M0MuXCIsIHNldF9kZWxheV9zZWM6IFwiXHUwNDE3XHUwNDMwXHUwNDM0XHUwNDM1XHUwNDQwXHUwNDM2XHUwNDNBXHUwNDMwIFx1MDQzRFx1MDQzMCBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0NEMgKFx1MDQ0MVx1MDQzNVx1MDQzQVx1MDQ0M1x1MDQzRFx1MDQzNFx1MDQ0QilcIiwgc2V0X2RlbGF5X3NlY19kZXNjOiBcIlx1MDQxRVx1MDQ0MiAwIFx1MDQzNFx1MDQzRSAzMC4gXHUwNDE4XHUwNDQxXHUwNDNGXHUwNDNFXHUwNDNCXHUwNDRDXHUwNDM3XHUwNDQzXHUwNDM5XHUwNDQyXHUwNDM1IC0xIFx1MDQzNFx1MDQzQlx1MDQ0RiBcdTA0NDFcdTA0M0JcdTA0NDNcdTA0NDdcdTA0MzBcdTA0MzlcdTA0M0RcdTA0M0VcdTA0MzkgXHUwNDM3XHUwNDMwXHUwNDM0XHUwNDM1XHUwNDQwXHUwNDM2XHUwNDNBXHUwNDM4IFx1MDQzRVx1MDQ0MiAwIFx1MDQzNFx1MDQzRSA1IFx1MDQ0MVx1MDQzNVx1MDQzQVx1MDQ0M1x1MDQzRFx1MDQzNC5cIiwgc2V0X3RpbWluZ192aWV3OiBcIlx1MDQxMlx1MDQzOFx1MDQzNCBcdTA0NDJcdTA0MzBcdTA0MzlcdTA0M0NcdTA0MzhcdTA0M0RcdTA0MzNcdTA0MzBcIiwgc2V0X3RpbWluZ192aWV3X2Rlc2M6IFwiXHUwNDEzXHUwNDQwXHUwNDMwXHUwNDQ0XHUwNDM4XHUwNDNBID0gXHUwNDNFXHUwNDQxXHUwNDQ2XHUwNDM4XHUwNDNCXHUwNDNCXHUwNDNFXHUwNDMzXHUwNDQwXHUwNDMwXHUwNDNDXHUwNDNDXHUwNDRCLiBcdTA0MTBcdTA0M0RcdTA0MzhcdTA0M0NcdTA0MzBcdTA0NDZcdTA0MzhcdTA0NEYgPSBcdTA0MzFcdTA0MzhcdTA0NDJcdTA0NEIsIFx1MDQzNFx1MDQzMlx1MDQzOFx1MDQzNlx1MDQ0M1x1MDQ0OVx1MDQzOFx1MDQzNVx1MDQ0MVx1MDQ0RiBcdTA0M0ZcdTA0M0UgXHUwNDNGXHUwNDQwXHUwNDNFXHUwNDMyXHUwNDNFXHUwNDM0XHUwNDMwXHUwNDNDLlwiLFxuICAgIHNldF9ncmFwaGljOiBcIlx1MDQxM1x1MDQ0MFx1MDQzMFx1MDQ0NFx1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzNSBcdTA0MzdcdTA0M0RcdTA0MzBcdTA0NDdcdTA0MzVcdTA0M0RcdTA0MzhcdTA0NEZcIiwgc2V0X2hzcGFjaW5nOiBcIlx1MDQxM1x1MDQzRVx1MDQ0MFx1MDQzOFx1MDQzN1x1MDQzRVx1MDQzRFx1MDQ0Mlx1MDQzMFx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQ0Qlx1MDQzOSBcdTA0MzhcdTA0M0RcdTA0NDJcdTA0MzVcdTA0NDBcdTA0MzJcdTA0MzBcdTA0M0JcIiwgc2V0X2hzcGFjaW5nX2Rlc2M6IFwiXHUwNDIwXHUwNDMwXHUwNDQxXHUwNDQxXHUwNDQyXHUwNDNFXHUwNDRGXHUwNDNEXHUwNDM4XHUwNDM1IFx1MDQzQ1x1MDQzNVx1MDQzNlx1MDQzNFx1MDQ0MyBcdTA0NDFcdTA0NDJcdTA0M0VcdTA0M0JcdTA0MzFcdTA0NDZcdTA0MzBcdTA0M0NcdTA0MzggXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDQyXHUwNDM4XHUwNDNCXHUwNDM1XHUwNDM5IChcdTA0M0ZcdTA0MzhcdTA0M0FcdTA0NDFcdTA0MzVcdTA0M0JcdTA0MzggXHUwNDM4XHUwNDNCXHUwNDM4ICUgXHUwNDQ4XHUwNDM4XHUwNDQwXHUwNDM4XHUwNDNEXHUwNDRCKS5cIiwgc2V0X3ZzcGFjaW5nOiBcIlx1MDQxMlx1MDQzNVx1MDQ0MFx1MDQ0Mlx1MDQzOFx1MDQzQVx1MDQzMFx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQ0Qlx1MDQzOSBcdTA0MzhcdTA0M0RcdTA0NDJcdTA0MzVcdTA0NDBcdTA0MzJcdTA0MzBcdTA0M0IgKHB4KVwiLCBzZXRfdnNwYWNpbmdfZGVzYzogXCJcdTA0MjBcdTA0MzBcdTA0NDFcdTA0NDFcdTA0NDJcdTA0M0VcdTA0NEZcdTA0M0RcdTA0MzhcdTA0MzUgXHUwNDNDXHUwNDM1XHUwNDM2XHUwNDM0XHUwNDQzIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0Rlx1MDQzQ1x1MDQzOCBcdTA0MzIgXHUwNDNFXHUwNDM0XHUwNDNEXHUwNDNFXHUwNDNDIFx1MDQ0MVx1MDQ0Mlx1MDQzRVx1MDQzQlx1MDQzMVx1MDQ0Nlx1MDQzNS4gXHUwNDFFXHUwNDQyIDAgXHUwNDM0XHUwNDNFIDIwMC5cIixcbiAgICBzZXRfZXhwOiBcIlx1MDQyRFx1MDQzQVx1MDQ0MVx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzOFx1MDQzQ1x1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzMFx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQzRTogXHUwNDQxXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDMwXHUwNDQ5XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1IFx1MDQ0MVx1MDQ0NVx1MDQzNVx1MDQzQ1x1MDQ0QlwiLCBzZXRfZXhwX3NpbXBsaWZ5OiBcIlx1MDQxMlx1MDQ0MVx1MDQzNVx1MDQzM1x1MDQzNFx1MDQzMCBcdTA0NDBcdTA0MzhcdTA0NDFcdTA0M0VcdTA0MzJcdTA0MzBcdTA0NDJcdTA0NEMgXHUwNDQxXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDMwXHUwNDQ5XHUwNDM1XHUwNDNEXHUwNDNEXHUwNDQzXHUwNDRFIFx1MDQ0MVx1MDQ0NVx1MDQzNVx1MDQzQ1x1MDQ0M1wiLCBzZXRfZXhwX3NpbXBsaWZ5X2Rlc2M6IFwiXHUwNDFGXHUwNDNFIFx1MDQ0M1x1MDQzQ1x1MDQzRVx1MDQzQlx1MDQ0N1x1MDQzMFx1MDQzRFx1MDQzOFx1MDQ0RSBcdTA0MzJcdTA0NEJcdTA0M0FcdTA0M0JcdTA0NEVcdTA0NDdcdTA0MzVcdTA0M0RcdTA0M0UuIFx1MDQxQVx1MDQzMFx1MDQzNlx1MDQzNFx1MDQzMFx1MDQ0RiBcdTA0NDFcdTA0M0VcdTA0M0FcdTA0NDBcdTA0MzBcdTA0NDlcdTA0MzVcdTA0M0RcdTA0M0RcdTA0MzBcdTA0NEYgXHUwNDQxXHUwNDQ1XHUwNDM1XHUwNDNDXHUwNDMwIFx1MDQzRlx1MDQ0MFx1MDQzRVx1MDQzMlx1MDQzNVx1MDQ0MFx1MDQ0Rlx1MDQzNVx1MDQ0Mlx1MDQ0MVx1MDQ0RiBcdTA0M0ZcdTA0MzVcdTA0NDBcdTA0MzVcdTA0MzQgXHUwNDNFXHUwNDQyXHUwNDNFXHUwNDMxXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1XHUwNDNDLlwiLCBzZXRfcmVkdWNlX21ldGhvZDogXCJcdTA0MUNcdTA0MzVcdTA0NDJcdTA0M0VcdTA0MzQgXHUwNDQxXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDMwXHUwNDQ5XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDRGXCIsIHNldF9yZWR1Y2VfbWV0aG9kX2Rlc2M6IFwiU3RydWN0dXJhbCBcdTA0M0ZcdTA0MzVcdTA0NDBcdTA0MzVcdTA0M0ZcdTA0MzhcdTA0NDFcdTA0NEJcdTA0MzJcdTA0MzBcdTA0MzVcdTA0NDIgXHUwNDMyXHUwNDMwXHUwNDQ4XHUwNDQzIFx1MDQ0Mlx1MDQzNVx1MDQzQVx1MDQ0M1x1MDQ0OVx1MDQ0M1x1MDQ0RSBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NDMuIFx1MDQxNFx1MDQzMlx1MDQ0M1x1MDQ0NVx1MDQ0M1x1MDQ0MFx1MDQzRVx1MDQzMlx1MDQzRFx1MDQzNVx1MDQzMlx1MDQ0Qlx1MDQzNSBcdTA0M0NcdTA0MzVcdTA0NDJcdTA0M0VcdTA0MzRcdTA0NEIgXHUwNDNGXHUwNDM1XHUwNDQwXHUwNDM1XHUwNDQxXHUwNDQyXHUwNDQwXHUwNDMwXHUwNDM4XHUwNDMyXHUwNDMwXHUwNDRFXHUwNDQyIFx1MDQzRFx1MDQzMCBcdTA0M0VcdTA0NDFcdTA0M0RcdTA0M0VcdTA0MzJcdTA0MzUgXHUwNDFBXHUwNDQzXHUwNDMwXHUwNDM5XHUwNDNEXHUwNDMwLVx1MDQxQ1x1MDQzMFx1MDQzQVx1MDQxQVx1MDQzQlx1MDQzMFx1MDQ0MVx1MDQzQVx1MDQzOC5cIixcbiAgICBzZXRfaW1wb3J0OiBcIlx1MDQxOFx1MDQzQ1x1MDQzRlx1MDQzRVx1MDQ0MFx1MDQ0MiBcdTA0MzhcdTA0MzcgXHUwNDM4XHUwNDM3XHUwNDNFXHUwNDMxXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDRGXCIsIHNldF9pbXBvcnRfaW5zdGFsbGVkOiBcIlx1MDQyMFx1MDQzMFx1MDQ0MVx1MDQ0OFx1MDQzOFx1MDQ0MFx1MDQzNVx1MDQzRFx1MDQzOFx1MDQzNSBcXFwiTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcXFwiIFx1MDQ0M1x1MDQ0MVx1MDQ0Mlx1MDQzMFx1MDQzRFx1MDQzRVx1MDQzMlx1MDQzQlx1MDQzNVx1MDQzRFx1MDQzRS5cIiwgc2V0X2ltcG9ydF9ub3RfaW5zdGFsbGVkOiBcIlx1MDQxOFx1MDQzQ1x1MDQzRlx1MDQzRVx1MDQ0MFx1MDQ0MiBcdTA0MzhcdTA0MzdcdTA0M0VcdTA0MzFcdTA0NDBcdTA0MzBcdTA0MzZcdTA0MzVcdTA0M0RcdTA0MzhcdTA0MzkgXHUwNDNGXHUwNDQwXHUwNDM1XHUwNDM0XHUwNDNFXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDMyXHUwNDNCXHUwNDRGXHUwNDM1XHUwNDQyXHUwNDQxXHUwNDRGIFx1MDQzRVx1MDQ0Mlx1MDQzNFx1MDQzNVx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQ0Qlx1MDQzQyBcdTA0NDBcdTA0MzBcdTA0NDFcdTA0NDhcdTA0MzhcdTA0NDBcdTA0MzVcdTA0M0RcdTA0MzhcdTA0MzVcdTA0M0MuXCIsXG4gICAgbm90aWNlX2NvcGllZDogXCJcdTA0MjFcdTA0M0FcdTA0M0VcdTA0M0ZcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0M0RcdTA0M0UgXHUwNDMyIFx1MDQzMVx1MDQ0M1x1MDQ0NFx1MDQzNVx1MDQ0MCBcdTA0M0VcdTA0MzFcdTA0M0NcdTA0MzVcdTA0M0RcdTA0MzBcIiwgbm90aWNlX2NvcHlfZmFpbGVkOiBcIlx1MDQxRVx1MDQ0OFx1MDQzOFx1MDQzMVx1MDQzQVx1MDQzMCBcdTA0M0FcdTA0M0VcdTA0M0ZcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0M0RcdTA0MzhcdTA0NEZcIiwgZXhwb3J0X3NhdmVfcG5nOiBcIlx1MDQyMVx1MDQzRVx1MDQ0NVx1MDQ0MFx1MDQzMFx1MDQzRFx1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0M0FcdTA0MzBcdTA0M0EgUE5HXCIsIGV4cG9ydF9zYXZlX3N2ZzogXCJcdTA0MjFcdTA0M0VcdTA0NDVcdTA0NDBcdTA0MzBcdTA0M0RcdTA0MzhcdTA0NDJcdTA0NEMgXHUwNDNBXHUwNDMwXHUwNDNBIFNWR1wiLCBleHBvcnRfY29weV9wbmc6IFwiXHUwNDFBXHUwNDNFXHUwNDNGXHUwNDM4XHUwNDQwXHUwNDNFXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFBORyBcdTA0MzIgXHUwNDMxXHUwNDQzXHUwNDQ0XHUwNDM1XHUwNDQwIFx1MDQzRVx1MDQzMVx1MDQzQ1x1MDQzNVx1MDQzRFx1MDQzMFwiLCBleHBvcnRfc2F2ZWQ6IFwiXHUwNDIxXHUwNDNFXHUwNDQ1XHUwNDQwXHUwNDMwXHUwNDNEXHUwNDM1XHUwNDNEXHUwNDNFIHswfVwiLCBleHBvcnRfZmFpbGVkOiBcIlx1MDQxRVx1MDQ0OFx1MDQzOFx1MDQzMVx1MDQzQVx1MDQzMCBcdTA0NERcdTA0M0FcdTA0NDFcdTA0M0ZcdTA0M0VcdTA0NDBcdTA0NDJcdTA0MzA6IHswfVwiLCBleHBvcnRfbm90X3N1cHBvcnRlZDogXCJcdTA0MUFcdTA0M0VcdTA0M0ZcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0M0RcdTA0MzhcdTA0MzUgXHUwNDM4XHUwNDM3XHUwNDNFXHUwNDMxXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM5IFx1MDQzRFx1MDQzNSBcdTA0M0ZcdTA0M0VcdTA0MzRcdTA0MzRcdTA0MzVcdTA0NDBcdTA0MzZcdTA0MzhcdTA0MzJcdTA0MzBcdTA0MzVcdTA0NDJcdTA0NDFcdTA0NEYgXHUwNDNEXHUwNDMwIFx1MDQ0RFx1MDQ0Mlx1MDQzRVx1MDQzQyBcdTA0NDNcdTA0NDFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0MzlcdTA0NDFcdTA0NDJcdTA0MzJcdTA0MzUuXCIsIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiXHUwNDE4XHUwNDM3XHUwNDNFXHUwNDMxXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1IFx1MDQ0MVx1MDQzQVx1MDQzRVx1MDQzRlx1MDQzOFx1MDQ0MFx1MDQzRVx1MDQzMlx1MDQzMFx1MDQzRFx1MDQzRVwiLFxuICAgIHVpX2NvcHlfdGFibGU6IFwiXHUwNDFBXHUwNDNFXHUwNDNGXHUwNDM4XHUwNDQwXHUwNDNFXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0Mlx1MDQzMFx1MDQzMVx1MDQzQlx1MDQzOFx1MDQ0Nlx1MDQ0MyAoTWFya2Rvd24pXCIsIHVpX2NvcHlfZXhwcjogXCJcdTA0MUFcdTA0M0VcdTA0M0ZcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0NDJcdTA0NEMgXHUwNDMyXHUwNDRCXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDRGIChMYVRlWClcIiwgdWlfY29weV9tZXJtYWlkOiBcIlx1MDQxQVx1MDQzRVx1MDQzRlx1MDQzOFx1MDQ0MFx1MDQzRVx1MDQzMlx1MDQzMFx1MDQ0Mlx1MDQ0QyBcdTA0MzRcdTA0MzhcdTA0MzBcdTA0MzNcdTA0NDBcdTA0MzBcdTA0M0NcdTA0M0NcdTA0NDMgKE1lcm1haWQpXCIsIHVpX3N0ZXBzOiBcIlx1MDQxRlx1MDQzRVx1MDQzQVx1MDQzMFx1MDQzN1x1MDQzMFx1MDQ0Mlx1MDQ0QyBcdTA0M0ZcdTA0M0VcdTA0NDhcdTA0MzBcdTA0MzNcdTA0M0VcdTA0MzJcdTA0M0VcdTA0MzUgXHUwNDQxXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDMwXHUwNDQ5XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1XCIsIHVpX2NpcmN1aXQ6IFwiXHUwNDIxXHUwNDQ1XHUwNDM1XHUwNDNDXHUwNDMwXCIsIHVpX3JlZHVjZWQ6IFwiXHUwNDIxXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDMwXHUwNDQ5XHUwNDM1XHUwNDNEXHUwNDNFXCIsXG4gICAgaGVscF90aXRsZTogXCJcdTA0MjFcdTA0M0ZcdTA0NDBcdTA0MzBcdTA0MzJcdTA0M0FcdTA0MzAgTG9naWMgR3JhcGhcIiwgaGVscF9zZWNfZ2F0ZXM6IFwiXHUwNDEyXHUwNDM1XHUwNDNEXHUwNDQyXHUwNDM4XHUwNDNCXHUwNDM4XCIsIGhlbHBfc2VjX2dhdGVzX2Rlc2M6IFwiXHUwNDFFXHUwNDM0XHUwNDM4XHUwNDNEIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0QyBcdTA0M0RcdTA0MzAgXHUwNDQxXHUwNDQyXHUwNDQwXHUwNDNFXHUwNDNBXHUwNDQzOiAoXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0XHUwNDRCKSBcdTA0MTJcdTA0MTVcdTA0MURcdTA0MjJcdTA0MThcdTA0MUJcdTA0MkMgKFx1MDQzMlx1MDQ0Qlx1MDQ0NVx1MDQzRVx1MDQzNCkuIFx1MDQxNFx1MDQzRSA2IFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMi5cIiwgaGVscF9zZWNfc3ludGF4OiBcIlx1MDQxRFx1MDQzMFx1MDQzRlx1MDQzOFx1MDQ0MVx1MDQzMFx1MDQzRFx1MDQzOFx1MDQzNSBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcIiwgaGVscF9zZWNfZGlyZWN0aXZlczogXCJcdTA0MTRcdTA0MzhcdTA0NDBcdTA0MzVcdTA0M0FcdTA0NDJcdTA0MzhcdTA0MzJcdTA0NEIgKFx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzMlx1MDQ0Qlx1MDQzNSBcdTA0NDFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0MzgpXCIsIGhlbHBfc2VjX2NsaWNrOiBcIlx1MDQxOFx1MDQzRFx1MDQ0Mlx1MDQzNVx1MDQ0MFx1MDQzMFx1MDQzQVx1MDQ0Mlx1MDQzOFx1MDQzMlx1MDQzRFx1MDQ0Qlx1MDQzNSBcdTA0NERcdTA0M0JcdTA0MzVcdTA0M0NcdTA0MzVcdTA0M0RcdTA0NDJcdTA0NEJcIiwgaGVscF9zZWNfY21kOiBcIlx1MDQxQVx1MDQzRVx1MDQzQ1x1MDQzMFx1MDQzRFx1MDQzNFx1MDQ0QiAoQ3RybC9DbWQgKyBQKVwiLCBoZWxwX3NlY19zZXQ6IFwiXHUwNDFEXHUwNDMwXHUwNDQxXHUwNDQyXHUwNDQwXHUwNDNFXHUwNDM5XHUwNDNBXHUwNDM4XCIsXG4gICAgaGVscF9kZXNjX2FuZDogXCJcdTA0MTJcdTA0NEJcdTA0NDVcdTA0M0VcdTA0MzQgXHUwNDQwXHUwNDMwXHUwNDMyXHUwNDM1XHUwNDNEIDEsIFx1MDQ0Mlx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQzQVx1MDQzRSBcdTA0MzVcdTA0NDFcdTA0M0JcdTA0MzggXHUwNDMyXHUwNDQxXHUwNDM1IFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQ0QiBcdTA0NDBcdTA0MzBcdTA0MzJcdTA0M0RcdTA0NEIgMS5cIiwgaGVscF9kZXNjX29yOiBcIlx1MDQxMlx1MDQ0Qlx1MDQ0NVx1MDQzRVx1MDQzNCBcdTA0NDBcdTA0MzBcdTA0MzJcdTA0MzVcdTA0M0QgMSwgXHUwNDM1XHUwNDQxXHUwNDNCXHUwNDM4IFx1MDQ0NVx1MDQzRVx1MDQ0Mlx1MDQ0RiBcdTA0MzFcdTA0NEIgXHUwNDNFXHUwNDM0XHUwNDM4XHUwNDNEIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNCBcdTA0NDBcdTA0MzBcdTA0MzJcdTA0MzVcdTA0M0QgMS5cIiwgaGVscF9kZXNjX25hbmQ6IFwiQU5ELCBcdTA0MzdcdTA0MzAgXHUwNDNBXHUwNDNFXHUwNDQyXHUwNDNFXHUwNDQwXHUwNDRCXHUwNDNDIFx1MDQ0MVx1MDQzQlx1MDQzNVx1MDQzNFx1MDQ0M1x1MDQzNVx1MDQ0MiBOT1QuXCIsIGhlbHBfZGVzY19ub3I6IFwiT1IsIFx1MDQzN1x1MDQzMCBcdTA0M0FcdTA0M0VcdTA0NDJcdTA0M0VcdTA0NDBcdTA0NEJcdTA0M0MgXHUwNDQxXHUwNDNCXHUwNDM1XHUwNDM0XHUwNDQzXHUwNDM1XHUwNDQyIE5PVC5cIiwgaGVscF9kZXNjX3hvcjogXCJcdTA0MTJcdTA0NEJcdTA0NDVcdTA0M0VcdTA0MzQgXHUwNDQwXHUwNDMwXHUwNDMyXHUwNDM1XHUwNDNEIDEsIFx1MDQzNVx1MDQ0MVx1MDQzQlx1MDQzOCBcdTA0M0RcdTA0MzVcdTA0NDdcdTA0MzVcdTA0NDJcdTA0M0RcdTA0M0VcdTA0MzUgXHUwNDNBXHUwNDNFXHUwNDNCXHUwNDM4XHUwNDQ3XHUwNDM1XHUwNDQxXHUwNDQyXHUwNDMyXHUwNDNFIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiBcdTA0NDBcdTA0MzBcdTA0MzJcdTA0M0RcdTA0M0UgMS5cIiwgaGVscF9kZXNjX3hub3I6IFwiXHUwNDEyXHUwNDRCXHUwNDQ1XHUwNDNFXHUwNDM0IFx1MDQ0MFx1MDQzMFx1MDQzMlx1MDQzNVx1MDQzRCAxLCBcdTA0MzVcdTA0NDFcdTA0M0JcdTA0MzggXHUwNDQ3XHUwNDM1XHUwNDQyXHUwNDNEXHUwNDNFXHUwNDM1IFx1MDQzQVx1MDQzRVx1MDQzQlx1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQ0Mlx1MDQzMlx1MDQzRSBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0M0VcdTA0MzIgXHUwNDQwXHUwNDMwXHUwNDMyXHUwNDNEXHUwNDNFIDEuXCIsIGhlbHBfZGVzY19ub3Q6IFwiXHUwNDE4XHUwNDNEXHUwNDMyXHUwNDM1XHUwNDQwXHUwNDQyXHUwNDM4XHUwNDQwXHUwNDQzXHUwNDM1XHUwNDQyIFx1MDQ0MVx1MDQzMlx1MDQzRVx1MDQzOSBcdTA0MzVcdTA0MzRcdTA0MzhcdTA0M0RcdTA0NDFcdTA0NDJcdTA0MzJcdTA0MzVcdTA0M0RcdTA0M0RcdTA0NEJcdTA0MzkgXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0LlwiLCBoZWxwX2Rlc2NfYnVmOiBcIlx1MDQxQVx1MDQzRVx1MDQzRlx1MDQzOFx1MDQ0MFx1MDQ0M1x1MDQzNVx1MDQ0MiBcdTA0NDFcdTA0MzJcdTA0M0VcdTA0MzkgXHUwNDM1XHUwNDM0XHUwNDM4XHUwNDNEXHUwNDQxXHUwNDQyXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDNEXHUwNDRCXHUwNDM5IFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNCAoXHUwNDMxXHUwNDQzXHUwNDQ0XHUwNDM1XHUwNDQwKS5cIiwgaGVscF9kZXNjX211eDogXCJcdTA0MUNcdTA0NDNcdTA0M0JcdTA0NENcdTA0NDJcdTA0MzhcdTA0M0ZcdTA0M0JcdTA0MzVcdTA0M0FcdTA0NDFcdTA0M0VcdTA0NDAuIFx1MDQxMlx1MDQ0Qlx1MDQzMVx1MDQzOFx1MDQ0MFx1MDQzMFx1MDQzNVx1MDQ0MiBcdTA0M0VcdTA0MzRcdTA0MzhcdTA0M0QgXHUwNDM4XHUwNDM3IFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiBcdTA0MzRcdTA0MzBcdTA0M0RcdTA0M0RcdTA0NEJcdTA0NDUgXHUwNDNEXHUwNDMwIFx1MDQzRVx1MDQ0MVx1MDQzRFx1MDQzRVx1MDQzMlx1MDQzNSBcdTA0NDFcdTA0MzVcdTA0M0JcdTA0MzVcdTA0M0FcdTA0NDJcdTA0M0VcdTA0NDBcdTA0M0RcdTA0NEJcdTA0NDUgXHUwNDMxXHUwNDM4XHUwNDQyXHUwNDNFXHUwNDMyLlwiLFxuICAgIGhlbHBfbmFtZV9zZXZlcmFsOiBcIlx1MDQxRFx1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQzQVx1MDQzRSBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzVcdTA0MzlcIiwgaGVscF9kZXNjX3NldmVyYWw6IFwiXHUwNDIxXHUwNDM4XHUwNDMzXHUwNDNEXHUwNDMwXHUwNDNCXHUwNDRCLCBcdTA0M0FcdTA0M0VcdTA0NDJcdTA0M0VcdTA0NDBcdTA0NEJcdTA0M0NcdTA0MzggXHUwNDNEXHUwNDM1IFx1MDQ0M1x1MDQzRlx1MDQ0MFx1MDQzMFx1MDQzMlx1MDQzQlx1MDQ0Rlx1MDQzNVx1MDQ0MiBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0NEMsIFx1MDQ0Rlx1MDQzMlx1MDQzQlx1MDQ0Rlx1MDQ0RVx1MDQ0Mlx1MDQ0MVx1MDQ0RiBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0MzBcdTA0M0NcdTA0MzguIFx1MDQxRFx1MDQzNVx1MDQzOFx1MDQ0MVx1MDQzRlx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQzN1x1MDQ0M1x1MDQzNVx1MDQzQ1x1MDQ0Qlx1MDQzNSBcdTA0NDFcdTA0MzhcdTA0MzNcdTA0M0RcdTA0MzBcdTA0M0JcdTA0NEIgXHUyMDE0IFx1MDQzMlx1MDQ0Qlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQ0Qi5cIiwgaGVscF9uYW1lX3dpZGU6IFwiXHUwNDI4XHUwNDM4XHUwNDQwXHUwNDNFXHUwNDNBXHUwNDM4XHUwNDM1IFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQzOFwiLCBoZWxwX2Rlc2Nfd2lkZTogXCJcdTA0MTJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzggXHUwNDNDXHUwNDNFXHUwNDMzXHUwNDQzXHUwNDQyIFx1MDQzOFx1MDQzQ1x1MDQzNVx1MDQ0Mlx1MDQ0QyBcdTA0M0VcdTA0NDIgMiBcdTA0MzRcdTA0M0UgNiBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0M0VcdTA0MzIuXCIsIGhlbHBfbmFtZV9wcm9nOiBcIlx1MDQxRlx1MDQ0MFx1MDQzRVx1MDQzM1x1MDQ0MFx1MDQzMFx1MDQzQ1x1MDQzQ1x1MDQzOFx1MDQ0MFx1MDQ0M1x1MDQzNVx1MDQzQ1x1MDQ0Qlx1MDQzOSBNVVhcIiwgaGVscF9kZXNjX3Byb2c6IFwiXHUwNDFFXHUwNDNGXHUwNDQwXHUwNDM1XHUwNDM0XHUwNDM1XHUwNDNCXHUwNDM4XHUwNDQyXHUwNDM1IFx1MDQzRlx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQzN1x1MDQzRVx1MDQzMlx1MDQzMFx1MDQ0Mlx1MDQzNVx1MDQzQlx1MDQ0Q1x1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzOSBNVVgsIFx1MDQzOFx1MDQ0MVx1MDQzRlx1MDQzRVx1MDQzQlx1MDQ0Q1x1MDQzN1x1MDQ0M1x1MDQ0RiBcdTA0NDFcdTA0NDJcdTA0MzVcdTA0M0ZcdTA0MzVcdTA0M0RcdTA0NEMgXHUwNDM0XHUwNDMyXHUwNDNFXHUwNDM5XHUwNDNBXHUwNDM4IFx1MDQzRVx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzMFx1MDQ0Nlx1MDQzOFx1MDQzOSAoMiwgNCwgOCkuXCIsIGhlbHBfbmFtZV9jb21tOiBcIlx1MDQxQVx1MDQzRVx1MDQzQ1x1MDQzQ1x1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzMFx1MDQ0MFx1MDQzOFx1MDQzOFwiLCBoZWxwX2Rlc2NfY29tbTogXCJcdTA0MTJcdTA0NDFcdTA0MzUsIFx1MDQ0N1x1MDQ0Mlx1MDQzRSBcdTA0M0ZcdTA0M0VcdTA0NDFcdTA0M0JcdTA0MzUgIyBcdTA0MzhcdTA0M0JcdTA0MzggLy8sIFx1MDQzOFx1MDQzM1x1MDQzRFx1MDQzRVx1MDQ0MFx1MDQzOFx1MDQ0MFx1MDQ0M1x1MDQzNVx1MDQ0Mlx1MDQ0MVx1MDQ0Ri5cIixcbiAgICBoZWxwX2Rlc2NfaGVscDogXCJcdTA0MUZcdTA0M0VcdTA0M0FcdTA0MzBcdTA0MzdcdTA0NEJcdTA0MzJcdTA0MzBcdTA0MzVcdTA0NDIgXHUwNDREXHUwNDQyXHUwNDQzIFx1MDQ0MVx1MDQzRlx1MDQ0MFx1MDQzMFx1MDQzMlx1MDQzQVx1MDQ0MyBcdTA0M0RcdTA0MzBcdTA0MzQgXHUwNDQxXHUwNDQ1XHUwNDM1XHUwNDNDXHUwNDNFXHUwNDM5LlwiLCBoZWxwX2Rlc2NfaGlkZTogXCJcdTA0MjFcdTA0M0FcdTA0NDBcdTA0NEJcdTA0NDJcdTA0NEMgXHUwNDM4XHUwNDNCXHUwNDM4IFx1MDQzRlx1MDQzRVx1MDQzQVx1MDQzMFx1MDQzN1x1MDQzMFx1MDQ0Mlx1MDQ0QzogdGFibGUsIGV4cHIsIGRpYWdyYW0sIGttYXAsIHRpbWluZy5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5OiBcIlx1MDQyMFx1MDQzOFx1MDQ0MVx1MDQ0M1x1MDQzNVx1MDQ0MiBcdTA0NDFcdTA0M0VcdTA0M0FcdTA0NDBcdTA0MzBcdTA0NDlcdTA0MzVcdTA0M0RcdTA0M0RcdTA0NDNcdTA0NEUgXHUwNDQxXHUwNDQ1XHUwNDM1XHUwNDNDXHUwNDQzIFx1MDQzOCBcdTA0M0ZcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzVcdTA0NDBcdTA0NEZcdTA0MzVcdTA0NDIgXHUwNDM1XHUwNDM1IFx1MDQ0RFx1MDQzQVx1MDQzMlx1MDQzOFx1MDQzMlx1MDQzMFx1MDQzQlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzRFx1MDQzRVx1MDQ0MVx1MDQ0Mlx1MDQ0Qy5cIiwgaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQ6IFwiXHUwNDEyXHUwNDNFXHUwNDQxXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDNEXHUwNDMwXHUwNDMyXHUwNDNCXHUwNDM4XHUwNDMyXHUwNDMwXHUwNDM1XHUwNDQyIFx1MDQ0NFx1MDQ0M1x1MDQzRFx1MDQzQVx1MDQ0Nlx1MDQzOFx1MDQ0RSBcdTA0M0FcdTA0MzBcdTA0M0EgTkFORC1OQU5EIFx1MDQzOFx1MDQzNyBcdTA0M0NcdTA0MzhcdTA0M0RcdTA0MzhcdTA0M0NcdTA0MzBcdTA0M0JcdTA0NENcdTA0M0RcdTA0M0VcdTA0MzNcdTA0M0UgXHUwNDNGXHUwNDNFXHUwNDNBXHUwNDQwXHUwNDRCXHUwNDQyXHUwNDM4XHUwNDRGLlwiLCBoZWxwX2Rlc2NfYnViYmxlczogXCJcdTA0MUZcdTA0NDBcdTA0M0VcdTA0MzRcdTA0MzJcdTA0MzhcdTA0MzZcdTA0MzVcdTA0M0RcdTA0MzhcdTA0MzUgXHUwNDNGXHUwNDQzXHUwNDM3XHUwNDRCXHUwNDQwXHUwNDRDXHUwNDNBXHUwNDNFXHUwNDMyOiBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzggXHUwNDQwXHUwNDM4XHUwNDQxXHUwNDQzXHUwNDRFXHUwNDQyXHUwNDQxXHUwNDRGIFx1MDQ0MSBcdTA0MzhcdTA0NDUgXHUwNDQxXHUwNDM4XHUwNDNDXHUwNDMyXHUwNDNFXHUwNDNCXHUwNDNFXHUwNDNDIFx1MDQxNFx1MDQzNSBcdTA0MUNcdTA0M0VcdTA0NDBcdTA0MzNcdTA0MzBcdTA0M0RcdTA0MzAuXCIsIGhlbHBfZGVzY19jb21wYWN0OiBcIlx1MDQxRVx1MDQzMVx1MDQ0QVx1MDQzNVx1MDQzNFx1MDQzOFx1MDQzRFx1MDQ0Rlx1MDQzNVx1MDQ0MiBcdTA0NDFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0MzggXHUwNDQyXHUwNDMwXHUwNDMxXHUwNDNCXHUwNDM4XHUwNDQ2XHUwNDRCIFx1MDQzOFx1MDQ0MVx1MDQ0Mlx1MDQzOFx1MDQzRFx1MDQzRFx1MDQzRVx1MDQ0MVx1MDQ0Mlx1MDQzOCwgXHUwNDNBXHUwNDNFXHUwNDQyXHUwNDNFXHUwNDQwXHUwNDRCXHUwNDM1IFx1MDQzRFx1MDQzNSBcdTA0MzdcdTA0MzBcdTA0MzJcdTA0MzhcdTA0NDFcdTA0NEZcdTA0NDIgXHUwNDNFXHUwNDQyIFx1MDQzRFx1MDQzNVx1MDQzQVx1MDQzRVx1MDQ0Mlx1MDQzRVx1MDQ0MFx1MDQ0Qlx1MDQ0NSBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0M0VcdTA0MzIuXCIsIGhlbHBfZGVzY19kZWxheTogXCJcdTA0MTdcdTA0MzBcdTA0MzRcdTA0MzVcdTA0NDBcdTA0MzZcdTA0M0FcdTA0MzAgXHUwNDMyIFx1MDQ0MVx1MDQzNVx1MDQzQVx1MDQ0M1x1MDQzRFx1MDQzNFx1MDQzMFx1MDQ0NSBcdTA0M0RcdTA0MzAgXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDQyXHUwNDM4XHUwNDNCXHUwNDRDIChcdTA0M0VcdTA0NDIgMCBcdTA0MzRcdTA0M0UgMzApLCBcdTA0NDFcdTA0M0JcdTA0NDNcdTA0NDdcdTA0MzBcdTA0MzlcdTA0M0RcdTA0MzBcdTA0NEYgXHUwNDM4XHUwNDNCXHUwNDM4IFx1MDQzMlx1MDQ0Qlx1MDQzQVx1MDQzQlx1MDQ0RVx1MDQ0N1x1MDQzNVx1MDQzRFx1MDQzMC5cIiwgaGVscF9kZXNjX3RpbWluZ19ncmFwaDogXCJcdTA0MTdcdTA0MzBcdTA0MzRcdTA0MzVcdTA0NDBcdTA0MzZcdTA0M0FcdTA0MzggXHUwNDMyXHUwNDNBXHUwNDNCXHUwNDRFXHUwNDQ3XHUwNDM1XHUwNDNEXHUwNDRCLCBcdTA0NDEgXHUwNDMzXHUwNDQwXHUwNDMwXHUwNDQ0XHUwNDM4XHUwNDNBXHUwNDNFXHUwNDNDIFx1MDQ0MVx1MDQzOFx1MDQzRFx1MDQ0NVx1MDQ0MFx1MDQzRVx1MDQzRFx1MDQzOFx1MDQzN1x1MDQzMFx1MDQ0Nlx1MDQzOFx1MDQzOC5cIiwgaGVscF9kZXNjX3RpbWluZ19hbmltOiBcIlx1MDQxN1x1MDQzMFx1MDQzNFx1MDQzNVx1MDQ0MFx1MDQzNlx1MDQzQVx1MDQzOCBcdTA0MzJcdTA0M0FcdTA0M0JcdTA0NEVcdTA0NDdcdTA0MzVcdTA0M0RcdTA0NEIsIFx1MDQ0MSBcdTA0MzFcdTA0MzhcdTA0NDJcdTA0MzBcdTA0M0NcdTA0MzgsIFx1MDQzNFx1MDQzMlx1MDQzOFx1MDQzNlx1MDQ0M1x1MDQ0OVx1MDQzOFx1MDQzQ1x1MDQzOFx1MDQ0MVx1MDQ0RiBcdTA0M0ZcdTA0M0UgXHUwNDNGXHUwNDQwXHUwNDNFXHUwNDMyXHUwNDNFXHUwNDM0XHUwNDMwXHUwNDNDLlwiLCBoZWxwX2Rlc2NfdGltaW5nX2JvdGg6IFwiXHUwNDEzXHUwNDQwXHUwNDMwXHUwNDQ0XHUwNDM4XHUwNDNBIFx1MDQzOCBcdTA0MzBcdTA0M0RcdTA0MzhcdTA0M0NcdTA0MzBcdTA0NDZcdTA0MzhcdTA0NEYgXHUwNDMyXHUwNDNDXHUwNDM1XHUwNDQxXHUwNDQyXHUwNDM1LlwiLFxuICAgIGhlbHBfbmFtZV9pbnB1dHM6IFwiXHUwNDFGXHUwNDNFXHUwNDNCXHUwNDRGIFx1MDQzMlx1MDQzMlx1MDQzRVx1MDQzNFx1MDQzMFwiLCBoZWxwX2Rlc2NfaW5wdXRzOiBcIlx1MDQxRFx1MDQzMFx1MDQzNlx1MDQzQ1x1MDQzOFx1MDQ0Mlx1MDQzNSBcdTA0M0RcdTA0MzAgXHUwNDNGXHUwNDNFXHUwNDNCXHUwNDM1IFx1MDQ0MVx1MDQzQlx1MDQzNVx1MDQzMlx1MDQzMCwgXHUwNDQ3XHUwNDQyXHUwNDNFXHUwNDMxXHUwNDRCIFx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzNVx1MDQzQVx1MDQzQlx1MDQ0RVx1MDQ0N1x1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0NERcdTA0NDJcdTA0M0VcdTA0NDIgXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0IFx1MDQzQ1x1MDQzNVx1MDQzNlx1MDQzNFx1MDQ0MyAwIFx1MDQzOCAxLlwiLCBoZWxwX25hbWVfcm93czogXCJcdTA0MjFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0MzggXHUwNDQyXHUwNDMwXHUwNDMxXHUwNDNCXHUwNDM4XHUwNDQ2XHUwNDRCIFx1MDQzOFx1MDQ0MVx1MDQ0Mlx1MDQzOFx1MDQzRFx1MDQzRFx1MDQzRVx1MDQ0MVx1MDQ0Mlx1MDQzOFwiLCBoZWxwX2Rlc2Nfcm93czogXCJcdTA0MURcdTA0MzBcdTA0MzZcdTA0M0NcdTA0MzhcdTA0NDJcdTA0MzUgXHUwNDNEXHUwNDMwIFx1MDQ0MVx1MDQ0Mlx1MDQ0MFx1MDQzRVx1MDQzQVx1MDQ0MywgXHUwNDQ3XHUwNDQyXHUwNDNFXHUwNDMxXHUwNDRCIFx1MDQ0M1x1MDQ0MVx1MDQ0Mlx1MDQzMFx1MDQzRFx1MDQzRVx1MDQzMlx1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0MzJcdTA0NDVcdTA0M0VcdTA0MzRcdTA0NEIgXHUwNDM0XHUwNDNCXHUwNDRGIFx1MDQ0RFx1MDQ0Mlx1MDQzRVx1MDQzOSBcdTA0NDFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0MzguXCIsIGhlbHBfbmFtZV9rbWFwOiBcIlx1MDQyRlx1MDQ0N1x1MDQzNVx1MDQzOVx1MDQzQVx1MDQzOCBcdTA0M0FcdTA0MzBcdTA0NDBcdTA0NDJcdTA0NEIgXHUwNDFBXHUwNDMwXHUwNDQwXHUwNDNEXHUwNDNFXCIsIGhlbHBfZGVzY19rbWFwOiBcIlx1MDQxRFx1MDQzMFx1MDQzNlx1MDQzQ1x1MDQzOFx1MDQ0Mlx1MDQzNSBcdTA0M0RcdTA0MzAgXHUwNDRGXHUwNDQ3XHUwNDM1XHUwNDM5XHUwNDNBXHUwNDQzLCBcdTA0NDdcdTA0NDJcdTA0M0VcdTA0MzFcdTA0NEIgXHUwNDQzXHUwNDQxXHUwNDQyXHUwNDMwXHUwNDNEXHUwNDNFXHUwNDMyXHUwNDM4XHUwNDQyXHUwNDRDIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQ0QiBcdTA0MzRcdTA0M0JcdTA0NEYgXHUwNDREXHUwNDQyXHUwNDNFXHUwNDM5IFx1MDQ0Rlx1MDQ0N1x1MDQzNVx1MDQzOVx1MDQzQVx1MDQzOC5cIiwgaGVscF9uYW1lX2dhdGVzOiBcIlx1MDQxMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQzOCBcdTA0MzIgXHUwNDQwXHUwNDM1XHUwNDM2XHUwNDM4XHUwNDNDXHUwNDM1IEBidWJibGVzXCIsIGhlbHBfZGVzY19nYXRlczogXCJcdTA0MURcdTA0MzBcdTA0MzZcdTA0M0NcdTA0MzhcdTA0NDJcdTA0MzUgXHUwNDNEXHUwNDMwIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0QywgXHUwNDQ3XHUwNDQyXHUwNDNFXHUwNDMxXHUwNDRCIFx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzNVx1MDQzQVx1MDQzQlx1MDQ0RVx1MDQ0N1x1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0MzVcdTA0MzNcdTA0M0UgXHUwNDNDXHUwNDM1XHUwNDM2XHUwNDM0XHUwNDQzIFx1MDQzNFx1MDQzMlx1MDQ0M1x1MDQzQ1x1MDQ0RiBcdTA0NDFcdTA0MzhcdTA0M0NcdTA0MzJcdTA0M0VcdTA0M0JcdTA0MzBcdTA0M0NcdTA0MzggXHUwNDE0XHUwNDM1IFx1MDQxQ1x1MDQzRVx1MDQ0MFx1MDQzM1x1MDQzMFx1MDQzRFx1MDQzMC5cIiwgaGVscF9kZXNjX2V4cG9ydDogXCJcdTA0MjFcdTA0M0VcdTA0NDVcdTA0NDBcdTA0MzBcdTA0M0RcdTA0MzhcdTA0NDJcdTA0NEMgXHUwNDNBXHUwNDMwXHUwNDNBIFBORyBcdTA0MzhcdTA0M0JcdTA0MzggU1ZHIFx1MDQzMiBcdTA0MzJcdTA0MzBcdTA0NDhcdTA0MzUgXHUwNDQ1XHUwNDQwXHUwNDMwXHUwNDNEXHUwNDM4XHUwNDNCXHUwNDM4XHUwNDQ5XHUwNDM1LCBcdTA0MzhcdTA0M0JcdTA0MzggXHUwNDQxXHUwNDNBXHUwNDNFXHUwNDNGXHUwNDM4XHUwNDQwXHUwNDNFXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFBORy5cIiwgaGVscF9uYW1lX2NvcHk6IFwiXHUwNDFBXHUwNDNEXHUwNDNFXHUwNDNGXHUwNDNBXHUwNDM4IFx1MDQzQVx1MDQzRVx1MDQzRlx1MDQzOFx1MDQ0MFx1MDQzRVx1MDQzMlx1MDQzMFx1MDQzRFx1MDQzOFx1MDQ0RlwiLCBoZWxwX2Rlc2NfY29weTogXCJcdTA0MUFcdTA0M0VcdTA0M0ZcdTA0MzhcdTA0NDBcdTA0M0VcdTA0MzJcdTA0MzBcdTA0NDJcdTA0NEMgXHUwNDQyXHUwNDMwXHUwNDMxXHUwNDNCXHUwNDM4XHUwNDQ2XHUwNDQzIFx1MDQzOFx1MDQ0MVx1MDQ0Mlx1MDQzOFx1MDQzRFx1MDQzRFx1MDQzRVx1MDQ0MVx1MDQ0Mlx1MDQzOCwgXHUwNDMyXHUwNDRCXHUwNDQwXHUwNDMwXHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDRGIFx1MDQzOFx1MDQzQlx1MDQzOCBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NDMuXCIsXG4gICAgaGVscF9uYW1lX2NtZF9pbnNlcnQ6IFwiTG9naWMgR3JhcGg6IFx1MDQxMlx1MDQ0MVx1MDQ0Mlx1MDQzMFx1MDQzMlx1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0M0JcdTA0M0VcdTA0MzNcdTA0MzhcdTA0NDdcdTA0MzVcdTA0NDFcdTA0M0FcdTA0MzhcdTA0MzkgXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNBXCIsIGhlbHBfZGVzY19jbWRfaW5zZXJ0OiBcIlx1MDQxMlx1MDQ0MVx1MDQ0Mlx1MDQzMFx1MDQzMlx1MDQzQlx1MDQ0Rlx1MDQzNVx1MDQ0MiBcdTA0M0ZcdTA0NDBcdTA0MzhcdTA0M0NcdTA0MzVcdTA0NDAgXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNBXHUwNDMwLlwiLCBoZWxwX25hbWVfY21kX3RlbXBsYXRlOiBcIkxvZ2ljIEdyYXBoOiBcdTA0MTJcdTA0NDFcdTA0NDJcdTA0MzBcdTA0MzJcdTA0MzhcdTA0NDJcdTA0NEMgXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNBIFx1MDQzOFx1MDQzNyBcdTA0NDhcdTA0MzBcdTA0MzFcdTA0M0JcdTA0M0VcdTA0M0RcdTA0MzBcdTIwMjZcIiwgaGVscF9kZXNjX2NtZF90ZW1wbGF0ZTogXCJcdTA0MUZcdTA0M0VcdTA0M0JcdTA0NDNcdTA0NDFcdTA0NDNcdTA0M0NcdTA0M0NcdTA0MzBcdTA0NDJcdTA0M0VcdTA0NDAsIFx1MDQzRlx1MDQzRVx1MDQzQlx1MDQzRFx1MDQ0Qlx1MDQzOSBcdTA0NDFcdTA0NDNcdTA0M0NcdTA0M0NcdTA0MzBcdTA0NDJcdTA0M0VcdTA0NDAsIFx1MDQzQ1x1MDQ0M1x1MDQzQlx1MDQ0Q1x1MDQ0Mlx1MDQzOFx1MDQzRlx1MDQzQlx1MDQzNVx1MDQzQVx1MDQ0MVx1MDQzRVx1MDQ0MCBcdTA0MzggXHUwNDQyLlx1MDQzNC5cIiwgaGVscF9uYW1lX2NtZF93cmFwOiBcIkxvZ2ljIEdyYXBoOiBcdTA0MUVcdTA0MzFcdTA0MzVcdTA0NDBcdTA0M0RcdTA0NDNcdTA0NDJcdTA0NEMgXHUwNDMyXHUwNDRCXHUwNDM0XHUwNDM1XHUwNDNCXHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1IFx1MDQzMiBcdTA0M0JcdTA0M0VcdTA0MzNcdTA0MzhcdTA0NDdcdTA0MzVcdTA0NDFcdTA0M0FcdTA0MzhcdTA0MzkgXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNBXCIsIGhlbHBfZGVzY19jbWRfd3JhcDogXCJcdTA0MUZcdTA0NDBcdTA0MzVcdTA0MzJcdTA0NDBcdTA0MzBcdTA0NDlcdTA0MzBcdTA0MzVcdTA0NDIgXHUwNDMyXHUwNDRCXHUwNDM0XHUwNDM1XHUwNDNCXHUwNDM1XHUwNDNEXHUwNDNEXHUwNDRCXHUwNDM5IFx1MDQ0Mlx1MDQzNVx1MDQzQVx1MDQ0MVx1MDQ0MiBcdTA0MzIgXHUwNDMxXHUwNDNCXHUwNDNFXHUwNDNBLlwiLCBoZWxwX25hbWVfY21kX2dhdGU6IFwiTG9naWMgR3JhcGg6IFx1MDQxMlx1MDQ0MVx1MDQ0Mlx1MDQzMFx1MDQzMlx1MDQzOFx1MDQ0Mlx1MDQ0QyBcdTA0NDFcdTA0NDJcdTA0NDBcdTA0M0VcdTA0M0FcdTA0NDMgXHUwNDMyXHUwNDM1XHUwNDNEXHUwNDQyXHUwNDM4XHUwNDNCXHUwNDRGIC8gXHUwNDM0XHUwNDM4XHUwNDQwXHUwNDM1XHUwNDNBXHUwNDQyXHUwNDM4XHUwNDMyXHUwNDQzXCIsIGhlbHBfZGVzY19jbWRfZ2F0ZTogXCJcdTA0MUVcdTA0MzRcdTA0M0RcdTA0MzAgXHUwNDNBXHUwNDNFXHUwNDNDXHUwNDMwXHUwNDNEXHUwNDM0XHUwNDMwIFx1MDQzNFx1MDQzQlx1MDQ0RiBcdTA0M0FcdTA0MzBcdTA0MzZcdTA0MzRcdTA0M0VcdTA0MzNcdTA0M0UgXHUwNDQyXHUwNDM4XHUwNDNGXHUwNDMwIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0RiBcdTA0MzggXHUwNDM0XHUwNDM4XHUwNDQwXHUwNDM1XHUwNDNBXHUwNDQyXHUwNDM4XHUwNDMyXHUwNDRCLlwiLFxuICAgIGhlbHBfbmFtZV9zZXRfbGltOiBcIlx1MDQxQlx1MDQzOFx1MDQzQ1x1MDQzOFx1MDQ0Mlx1MDQ0QlwiLCBoZWxwX2Rlc2Nfc2V0X2xpbTogXCJcdTA0MUNcdTA0MzBcdTA0M0FcdTA0NDEuIFx1MDQzMlx1MDQ0NVx1MDQzRVx1MDQzNFx1MDQzRVx1MDQzMiwgXHUwNDNDXHUwNDMwXHUwNDNBXHUwNDQxLiBcdTA0MzJcdTA0MzVcdTA0M0RcdTA0NDJcdTA0MzhcdTA0M0JcdTA0MzVcdTA0MzksIFx1MDQzQ1x1MDQzMFx1MDQzQVx1MDQ0MS4gXHUwNDMyXHUwNDQ1XHUwNDNFXHUwNDM0XHUwNDNFXHUwNDMyIE1VWC5cIiwgaGVscF9uYW1lX3NldF9kaXNwOiBcIlx1MDQxRVx1MDQ0Mlx1MDQzRVx1MDQzMVx1MDQ0MFx1MDQzMFx1MDQzNlx1MDQzNVx1MDQzRFx1MDQzOFx1MDQzNVwiLCBoZWxwX2Rlc2Nfc2V0X2Rpc3A6IFwiXHUwNDFGXHUwNDNFXHUwNDNBXHUwNDMwXHUwNDM3XHUwNDRCXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0Mlx1MDQzMFx1MDQzMVx1MDQzQlx1MDQzOFx1MDQ0Nlx1MDQ0MyAvIFx1MDQzMlx1MDQ0Qlx1MDQ0MFx1MDQzMFx1MDQzNlx1MDQzNVx1MDQzRFx1MDQzOFx1MDQ0RiAvIFx1MDQzQVx1MDQzMFx1MDQ0MFx1MDQ0Mlx1MDQ0QiwgXHUwNDNBXHUwNDNFXHUwNDNDXHUwNDNGXHUwNDMwXHUwNDNBXHUwNDQyXHUwNDNEXHUwNDQzXHUwNDRFIFx1MDQ0Mlx1MDQzMFx1MDQzMVx1MDQzQlx1MDQzOFx1MDQ0Nlx1MDQ0MywgXHUwNDNGXHUwNDQwXHUwNDNFXHUwNDM0XHUwNDMyXHUwNDM4XHUwNDM2XHUwNDM1XHUwNDNEXHUwNDM4XHUwNDM1IFx1MDQzRlx1MDQ0M1x1MDQzN1x1MDQ0Qlx1MDQ0MFx1MDQ0Q1x1MDQzQVx1MDQzRVx1MDQzMi5cIiwgaGVscF9uYW1lX3NldF90aW1lOiBcIlx1MDQyMlx1MDQzMFx1MDQzOVx1MDQzQ1x1MDQzOFx1MDQzRFx1MDQzM1wiLCBoZWxwX2Rlc2Nfc2V0X3RpbWU6IFwiXHUwNDE3XHUwNDMwXHUwNDM0XHUwNDM1XHUwNDQwXHUwNDM2XHUwNDNBXHUwNDMwIFx1MDQzMlx1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzOFx1MDQzQlx1MDQ0RiBcdTA0MzggXHUwNDMyXHUwNDM4XHUwNDM0IFx1MDQ0Mlx1MDQzMFx1MDQzOVx1MDQzQ1x1MDQzOFx1MDQzRFx1MDQzM1x1MDQzMCBcdTA0M0ZcdTA0M0UgXHUwNDQzXHUwNDNDXHUwNDNFXHUwNDNCXHUwNDQ3XHUwNDMwXHUwNDNEXHUwNDM4XHUwNDRFLlwiLCBoZWxwX25hbWVfc2V0X2dyYXBoOiBcIlx1MDQxM1x1MDQ0MFx1MDQzMFx1MDQ0NFx1MDQzOFx1MDQ0N1x1MDQzNVx1MDQ0MVx1MDQzQVx1MDQzOFx1MDQzNSBcdTA0MzdcdTA0M0RcdTA0MzBcdTA0NDdcdTA0MzVcdTA0M0RcdTA0MzhcdTA0NEZcIiwgaGVscF9kZXNjX3NldF9ncmFwaDogXCJcdTA0MTNcdTA0M0VcdTA0NDBcdTA0MzhcdTA0MzdcdTA0M0VcdTA0M0RcdTA0NDJcdTA0MzBcdTA0M0JcdTA0NENcdTA0M0RcdTA0NEJcdTA0MzkgXHUwNDM4IFx1MDQzMlx1MDQzNVx1MDQ0MFx1MDQ0Mlx1MDQzOFx1MDQzQVx1MDQzMFx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQ0Qlx1MDQzOSBcdTA0MzhcdTA0M0RcdTA0NDJcdTA0MzVcdTA0NDBcdTA0MzJcdTA0MzBcdTA0M0IuXCIsIGhlbHBfbmFtZV9zZXRfZXhwOiBcIlx1MDQyRFx1MDQzQVx1MDQ0MVx1MDQzRlx1MDQzNVx1MDQ0MFx1MDQzOFx1MDQzQ1x1MDQzNVx1MDQzRFx1MDQ0Mlx1MDQzMFx1MDQzQlx1MDQ0Q1x1MDQzRFx1MDQzRVwiLCBoZWxwX2Rlc2Nfc2V0X2V4cDogXCJcdTA0MTJcdTA0NDFcdTA0MzVcdTA0MzNcdTA0MzRcdTA0MzAgXHUwNDQwXHUwNDM4XHUwNDQxXHUwNDNFXHUwNDMyXHUwNDMwXHUwNDQyXHUwNDRDIFx1MDQ0MVx1MDQzRVx1MDQzQVx1MDQ0MFx1MDQzMFx1MDQ0OVx1MDQzNVx1MDQzRFx1MDQzRFx1MDQ0M1x1MDQ0RSBcdTA0NDFcdTA0NDVcdTA0MzVcdTA0M0NcdTA0NDMuXCJcbiAgfSxcbiAgemg6IHtcbiAgICBzZXRfZGVzYzogXCJcdTY2RjRcdTY1MzlcdTdBQ0JcdTUzNzNcdTVFOTRcdTc1MjhcdTRFOEVcdTYyNTNcdTVGMDBcdTc2ODRcdTdCMTRcdThCQjBcdTMwMDJcdTU0MTFcdTkwM0JcdThGOTFcdTU3NTdcdTZERkJcdTUyQTAgQGhlbHAgXHU0RUU1XHU4M0I3XHU1M0Q2XHU1QjhDXHU2NTc0XHU1M0MyXHU4MDAzXHUzMDAyXCIsXG4gICAgc2V0X2xhbmd1YWdlOiBcIlx1OEJFRFx1OEEwMFwiLCBzZXRfbGFuZ3VhZ2VfZGVzYzogXCJcdTkwMDlcdTYyRTlcdTYzRDJcdTRFRjZcdTc1NENcdTk3NjJcdTc2ODRcdThCRURcdThBMDBcdTMwMDJcdUZGMDhcdTkwM0JcdThGOTFcdThCRURcdTZDRDVcdTRGRERcdTYzMDFcdTgyRjFcdTY1ODdcdUZGMDlcdTMwMDJcIixcbiAgICBzZXRfbGFuZ19hdXRvOiBcIlx1ODFFQVx1NTJBOCAoXHU4RERGXHU5NjhGIE9ic2lkaWFuKVwiLCBzZXRfbGFuZ19lbjogXCJFbmdsaXNoXCIsIHNldF9sYW5nX2l0OiBcIkl0YWxpYW5vXCIsIHNldF9sYW5nX2VzOiBcIkVzcGFcdTAwRjFvbFwiLCBzZXRfbGFuZ19mcjogXCJGcmFuXHUwMEU3YWlzXCIsIHNldF9sYW5nX2RlOiBcIkRldXRzY2hcIiwgc2V0X2xhbmdfcnU6IFwiXHUwNDIwXHUwNDQzXHUwNDQxXHUwNDQxXHUwNDNBXHUwNDM4XHUwNDM5XCIsIHNldF9sYW5nX3poOiBcIlx1NEUyRFx1NjU4N1wiLFxuICAgIGNtZF9pbnNlcnQ6IFwiXHU2M0QyXHU1MTY1XHU5MDNCXHU4RjkxXHU1NzU3XCIsIGNtZF9oZWxwOiBcIlx1NjNEMlx1NTE2NVx1NUUyRVx1NTJBOVx1NTc1NyAoQGhlbHApXCIsIGNtZF90ZW1wbGF0ZTogXCJcdTRFQ0VcdTZBMjFcdTY3N0ZcdTYzRDJcdTUxNjVcdTkwM0JcdThGOTFcdTU3NTdcdTIwMjZcIiwgY21kX3dyYXA6IFwiXHU1QzA2XHU5MDA5XHU0RTJEXHU2NTg3XHU2NzJDXHU1MzA1XHU4OEY5XHU1NzI4XHU5MDNCXHU4RjkxXHU1NzU3XHU0RTJEXCIsIGNtZF9uYXR1cmFsOiBcIlx1NzUyOFx1ODFFQVx1NzEzNlx1OEJFRFx1OEEwMFx1N0YxNlx1NTE5OVx1NzUzNVx1OERFRlwiLCBjbWRfZ2F0ZTogXCJcdTYzRDJcdTUxNjVcdTk1RThcdTc1MzVcdThERUZcdTg4NEM6IHswfVwiLCBjbWRfZGlyZWN0aXZlOiBcIlx1NjNEMlx1NTE2NVx1NjMwN1x1NEVFNDogezB9XCIsXG4gICAgbmxwX3RpdGxlOiBcIlx1NzUyOFx1ODFFQVx1NzEzNlx1OEJFRFx1OEEwMFx1N0YxNlx1NTE5OVx1NzUzNVx1OERFRlwiLCBubHBfZGVzYzogXCJcdTYzQ0ZcdThGRjBcdTYwQThcdTc2ODRcdTc1MzVcdThERUYgKFx1NEY4Qlx1NTk4MiAnXHU0RTAwXHU0RTJBXHU1MTc3XHU2NzA5XHU4RjkzXHU1MTY1YVx1NTQ4Q2JcdTc2ODRcdTRFMEVcdTk1RThcdUZGMENcdTVDMDZcdTUxNzZcdTUzRDFcdTkwMDFcdTUyMzBcdTUxNzdcdTY3MDljXHU3Njg0XHU2MjE2XHU5NUU4Jyk6XCIsIG5scF9idG46IFwiXHU3NTFGXHU2MjEwXHU3NTM1XHU4REVGXCIsIG5scF9lcnI6IFwiXHU2NUUwXHU2Q0Q1XHU4OUUzXHU2NzkwOiB7MH1cIixcbiAgICBzZXRfbGltaXRzOiBcIlx1OTY1MFx1NTIzNlwiLCBzZXRfbWF4X2lucHV0czogXCJcdTU0MENcdTY1RjZcdTY3MDBcdTU5MjdcdThGOTNcdTUxNjVcdTY1NzBcIiwgc2V0X21heF9pbnB1dHNfZGVzYzogXCJcdThGOTNcdTUxNjVcdTY2RjRcdTU5MUFcdTc2ODRcdTc1MzVcdThERUZcdTRGMUFcdTY2M0VcdTc5M0FcdTk1MTlcdThCRUZcdTMwMDIxIFx1NTIzMCB7MH1cdTMwMDJcdTc3MUZcdTUwM0NcdTg4NjhcdTY3MDBcdTU5MUFcdTY1MkZcdTYzMDEgezF9IFx1NEUyQVx1OEY5M1x1NTE2NVx1MzAwMlwiLCBzZXRfbWF4X2dhdGVzOiBcIlx1NTQwQ1x1NjVGNlx1NjcwMFx1NTkyN1x1OTVFOFx1NzUzNVx1OERFRlx1NjU3MFwiLCBzZXRfbWF4X2dhdGVzX2Rlc2M6IFwiMSBcdTUyMzAgezB9XHUzMDAyXCIsIHNldF9tYXhfbXV4OiBcIlx1NjcwMFx1NTkyN01VWFx1OEY5M1x1NTE2NVx1NjU3MFwiLCBzZXRfbWF4X211eF9kZXNjOiBcIlx1NTM1NVx1NEUyQU1VWFx1OTVFOFx1NzUzNVx1OERFRlx1NTNFRlx1NEVFNVx1NjNBNVx1NTNEN1x1NzY4NFx1NjcwMFx1NTkyN1x1OEY5M1x1NTE2NVx1NjU3MFx1MzAwMjIgXHU1MjMwIHswfVx1MzAwMlwiLFxuICAgIHNldF9kaXNwbGF5OiBcIlx1NjYzRVx1NzkzQVwiLCBzZXRfc2hvd190YWJsZTogXCJcdTgxRUFcdTUyQThcdTY2M0VcdTc5M0FcdTc3MUZcdTUwM0NcdTg4NjhcIiwgc2V0X3Nob3dfdGFibGVfZGVzYzogXCJcdTZCQ0ZcdTRFMkFcdTU3NTdcdTUzRUZcdTRFRTVcdTRGN0ZcdTc1MjggXFxcIkBoaWRlIHRhYmxlXFxcIiBcdTYyMTYgXFxcIkBzaG93IHRhYmxlXFxcIiBcdTg5ODZcdTc2RDZcdTMwMDJcIiwgc2V0X3Nob3dfZXhwcjogXCJcdTY2M0VcdTc5M0FcdTVFMDNcdTVDMTRcdTg4NjhcdThGQkVcdTVGMEZcIiwgc2V0X3Nob3dfa21hcDogXCJcdTY2M0VcdTc5M0FcdTUzNjFcdThCRkFcdTU2RkVcIiwgc2V0X3Nob3dfa21hcF9kZXNjOiBcIjIgXHU1MjMwIDYgXHU0RTJBXHU4RjkzXHU1MTY1XHUzMDAyXHU1MjA2XHU3RUM0XHU2NzY1XHU4MUVBIFF1aW5lLU1jQ2x1c2tleSBcdTdFRDNcdTY3OUNcdTMwMDJcIiwgc2V0X2NvbXBhY3Q6IFwiXHU2Mjk4XHU1M0UwXHU3NzFGXHU1MDNDXHU4ODY4XHU0RTJEXHU3Njg0XHUyMDFDXHU2NUUwXHU1MTczXHU5ODc5XHUyMDFEXHU4ODRDXCIsIHNldF9jb21wYWN0X2Rlc2M6IFwiXHU4RjkzXHU1MUZBXHU0RTBEXHU0RjlEXHU4RDU2XHU0RThFXHU2N0QwXHU0RTlCXHU4RjkzXHU1MTY1XHU3Njg0XHU4ODRDXHU4OEFCXHU1NDA4XHU1RTc2XHU1RTc2XHU2NjNFXHU3OTNBXHU0RTNBIFhcdTMwMDJcIiwgc2V0X2J1YmJsZXM6IFwiXHU2QzE0XHU2Q0UxXHU2M0E4XHU2MzI0XHU4OUM2XHU1NkZFXCIsIHNldF9idWJibGVzX2Rlc2M6IFwiXHU0RjdGXHU3NTI4XHU1RkI3XHU2NDY5XHU2ODM5XHU3QjI2XHU1M0Y3XHU3RUQ4XHU1MjM2XHU2QkNGXHU0RTJBXHU5NUU4XHVGRjBDXHU0RjdGXHU1MTc2XHU2QzE0XHU2Q0UxXHU0RTBFXHU0RTBCXHU0RTAwXHU0RTJBXHU5NUU4XHU1MzM5XHU5MTREXHUzMDAyXCIsXG4gICAgc2V0X3RpbWluZzogXCJcdTY1RjZcdTVFOEZcIiwgc2V0X2RlbGF5OiBcIlx1NkEyMVx1NjJERlx1OTVFOFx1NUVGNlx1OEZERlwiLCBzZXRfZGVsYXlfZGVzYzogXCJcdTRGRTFcdTUzRjdcdTkwMTBcdTZCNjVcdTkwMUFcdThGQzdcdTk1RThcdTc1MzVcdThERUZcdTRGMjBcdTY0QURcdTMwMDJcIiwgc2V0X2RlbGF5X3NlYzogXCJcdTZCQ0ZcdTRFMkFcdTk1RThcdTc2ODRcdTVFRjZcdThGREZcdUZGMDhcdTc5RDJcdUZGMDlcIiwgc2V0X2RlbGF5X3NlY19kZXNjOiBcIjAgXHU1MjMwIDMwXHUzMDAyXHU0RjdGXHU3NTI4IC0xIFx1ODg2OFx1NzkzQSAwIFx1NTIzMCA1IFx1NzlEMlx1NEU0Qlx1OTVGNFx1NzY4NFx1OTY4Rlx1NjczQVx1NUVGNlx1OEZERlx1MzAwMlwiLCBzZXRfdGltaW5nX3ZpZXc6IFwiXHU2NUY2XHU1RThGXHU4OUM2XHU1NkZFXCIsIHNldF90aW1pbmdfdmlld19kZXNjOiBcIlx1NTZGRVx1ODg2OCA9IFx1NkNFMlx1NUY2Mlx1MzAwMlx1NTJBOFx1NzUzQiA9IFx1NEY0RFx1NkNCRlx1Nzc0MFx1NUJGQ1x1N0VCRlx1NEYyMFx1NjRBRFx1MzAwMlwiLFxuICAgIHNldF9ncmFwaGljOiBcIlx1NTZGRVx1NUY2Mlx1NjU3MFx1NTAzQ1wiLCBzZXRfaHNwYWNpbmc6IFwiXHU2QzM0XHU1RTczXHU5NUY0XHU4REREXCIsIHNldF9oc3BhY2luZ19kZXNjOiBcIlx1OTVFOFx1NTIxN1x1NEU0Qlx1OTVGNFx1NzY4NFx1OERERFx1NzlCQlx1RkYwOFx1NTBDRlx1N0QyMFx1NjIxNlx1OTg3NVx1OTc2Mlx1NUJCRFx1NUVBNlx1NzY4NFx1NzY3RVx1NTIwNlx1NkJENFx1RkYwOVx1MzAwMlwiLCBzZXRfdnNwYWNpbmc6IFwiXHU1NzgyXHU3NkY0XHU5NUY0XHU4REREIChweClcIiwgc2V0X3ZzcGFjaW5nX2Rlc2M6IFwiXHU1NDBDXHU0RTAwXHU1MjE3XHU0RTJEXHU5NUU4XHU0RTRCXHU5NUY0XHU3Njg0XHU4REREXHU3OUJCXHUzMDAyMCBcdTUyMzAgMjAwXHUzMDAyXCIsXG4gICAgc2V0X2V4cDogXCJcdTVCOUVcdTlBOENcdTYwMjdcdUZGMUFcdTc1MzVcdThERUZcdTdDQkVcdTdCODBcIiwgc2V0X2V4cF9zaW1wbGlmeTogXCJcdTU5Q0JcdTdFQzhcdTdFRDhcdTUyMzZcdTdDQkVcdTdCODBcdTU0MEVcdTc2ODRcdTc1MzVcdThERUZcIiwgc2V0X2V4cF9zaW1wbGlmeV9kZXNjOiBcIlx1OUVEOFx1OEJBNFx1NTE3M1x1OTVFRFx1MzAwMlx1NkJDRlx1NEUyQVx1N0NCRVx1N0I4MFx1NTQwRVx1NzY4NFx1NzUzNVx1OERFRlx1NTcyOFx1NjYzRVx1NzkzQVx1NTI0RFx1OTBGRFx1NEYxQVx1OEZEQlx1ODg0Q1x1OUE4Q1x1OEJDMVx1MzAwMlwiLCBzZXRfcmVkdWNlX21ldGhvZDogXCJcdTdDQkVcdTdCODBcdTY1QjlcdTZDRDVcIiwgc2V0X3JlZHVjZV9tZXRob2RfZGVzYzogXCJTdHJ1Y3R1cmFsIFx1NEYxQVx1OTFDRFx1NTE5OVx1NjBBOFx1NUY1M1x1NTI0RFx1NzY4NFx1NzUzNVx1OERFRlx1MzAwMlx1NEUyNFx1N0VBN1x1NjVCOVx1NkNENVx1NTdGQVx1NEU4RSBRdWluZS1NY0NsdXNrZXkgXHU5MUNEXHU2NUIwXHU2Nzg0XHU1RUZBXHUzMDAyXCIsXG4gICAgc2V0X2ltcG9ydDogXCJcdTRFQ0VcdTU2RkVcdTUwQ0ZcdTVCRkNcdTUxNjVcIiwgc2V0X2ltcG9ydF9pbnN0YWxsZWQ6IFwiXHU1REYyXHU1Qjg5XHU4OEM1XHUyMDFDTG9naWMgR3JhcGggLSBJbWFnZSBJbXBvcnRcdTIwMURcdTYyNjlcdTVDNTVcdTMwMDJcIiwgc2V0X2ltcG9ydF9ub3RfaW5zdGFsbGVkOiBcIlx1NTZGRVx1NTBDRlx1NUJGQ1x1NTE2NVx1NzUzMVx1NTM1NVx1NzJFQ1x1NzY4NFx1NjI2OVx1NUM1NVx1NjNEMFx1NEY5Qlx1MzAwMlwiLFxuICAgIG5vdGljZV9jb3BpZWQ6IFwiXHU1REYyXHU1OTBEXHU1MjM2XHU1MjMwXHU1MjZBXHU4RDM0XHU2NzdGXCIsIG5vdGljZV9jb3B5X2ZhaWxlZDogXCJcdTU5MERcdTUyMzZcdTU5MzFcdThEMjVcIiwgZXhwb3J0X3NhdmVfcG5nOiBcIlx1NEZERFx1NUI1OFx1NEUzQSBQTkdcIiwgZXhwb3J0X3NhdmVfc3ZnOiBcIlx1NEZERFx1NUI1OFx1NEUzQSBTVkdcIiwgZXhwb3J0X2NvcHlfcG5nOiBcIlx1NTkwRFx1NTIzNiBQTkcgXHU1MjMwXHU1MjZBXHU4RDM0XHU2NzdGXCIsIGV4cG9ydF9zYXZlZDogXCJcdTVERjJcdTRGRERcdTVCNTggezB9XCIsIGV4cG9ydF9mYWlsZWQ6IFwiXHU1QkZDXHU1MUZBXHU1OTMxXHU4RDI1OiB7MH1cIiwgZXhwb3J0X25vdF9zdXBwb3J0ZWQ6IFwiXHU2QjY0XHU4QkJFXHU1OTA3XHU0RTBEXHU2NTJGXHU2MzAxXHU1OTBEXHU1MjM2XHU1NkZFXHU1MENGXHUzMDAyXCIsIGV4cG9ydF9pbWFnZV9jb3BpZWQ6IFwiXHU1NkZFXHU1MENGXHU1REYyXHU1OTBEXHU1MjM2XCIsXG4gICAgdWlfY29weV90YWJsZTogXCJcdTU5MERcdTUyMzZcdTg4NjhcdTY4M0MgKE1hcmtkb3duKVwiLCB1aV9jb3B5X2V4cHI6IFwiXHU1OTBEXHU1MjM2XHU4ODY4XHU4RkJFXHU1RjBGIChMYVRlWClcIiwgdWlfY29weV9tZXJtYWlkOiBcIlx1NTkwRFx1NTIzNlx1NTZGRVx1ODg2OCAoTWVybWFpZClcIiwgdWlfc3RlcHM6IFwiXHU2NjNFXHU3OTNBXHU1MjA2XHU2QjY1XHU3Q0JFXHU3QjgwXHU4RkM3XHU3QTBCXCIsIHVpX2NpcmN1aXQ6IFwiXHU3NTM1XHU4REVGXCIsIHVpX3JlZHVjZWQ6IFwiXHU1REYyXHU3Q0JFXHU3QjgwXCIsXG4gICAgaGVscF90aXRsZTogXCJMb2dpYyBHcmFwaCBcdTUzQzJcdTgwMDNcIiwgaGVscF9zZWNfZ2F0ZXM6IFwiXHU5MDNCXHU4RjkxXHU5NUU4XCIsIGhlbHBfc2VjX2dhdGVzX2Rlc2M6IFwiXHU2QkNGXHU4ODRDXHU0RTAwXHU0RTJBXHU5NUU4XHVGRjFBKFx1OEY5M1x1NTE2NSkgXHU5NUU4IChcdThGOTNcdTUxRkEpXHUzMDAyXHU2QkNGXHU0RTJBXHU5NUU4XHU2NzAwXHU1OTFBNlx1NEUyQVx1OEY5M1x1NTE2NVx1MzAwMlwiLCBoZWxwX3NlY19zeW50YXg6IFwiXHU3RjE2XHU1MTk5XHU3NTM1XHU4REVGXCIsIGhlbHBfc2VjX2RpcmVjdGl2ZXM6IFwiXHU2MzA3XHU0RUU0IChcdTU3NTdcdTc2ODRcdTUyNERcdTUxRTBcdTg4NEMpXCIsIGhlbHBfc2VjX2NsaWNrOiBcIlx1NTNFRlx1NzBCOVx1NTFGQlx1NzY4NFx1NTE4NVx1NUJCOVwiLCBoZWxwX3NlY19jbWQ6IFwiXHU1NDdEXHU0RUU0IChDdHJsL0NtZCArIFApXCIsIGhlbHBfc2VjX3NldDogXCJcdThCQkVcdTdGNkVcIixcbiAgICBoZWxwX2Rlc2NfYW5kOiBcIlx1NEVDNVx1NUY1M1x1NjI0MFx1NjcwOVx1OEY5M1x1NTE2NVx1NEUzQTFcdTY1RjZcdUZGMENcdThGOTNcdTUxRkFcdTYyNERcdTRFM0ExXHUzMDAyXCIsIGhlbHBfZGVzY19vcjogXCJcdTVGNTNcdTgxRjNcdTVDMTFcdTRFMDBcdTRFMkFcdThGOTNcdTUxNjVcdTRFM0ExXHU2NUY2XHVGRjBDXHU4RjkzXHU1MUZBXHU0RTNBMVx1MzAwMlwiLCBoZWxwX2Rlc2NfbmFuZDogXCJBTkQgXHU1NDBFXHU2M0E1IE5PVFx1MzAwMlwiLCBoZWxwX2Rlc2Nfbm9yOiBcIk9SIFx1NTQwRVx1NjNBNSBOT1RcdTMwMDJcIiwgaGVscF9kZXNjX3hvcjogXCJcdTVGNTNcdThGOTNcdTUxNjVcdTRFMkQxXHU3Njg0XHU0RTJBXHU2NTcwXHU0RTNBXHU1OTQ3XHU2NTcwXHU2NUY2XHVGRjBDXHU4RjkzXHU1MUZBXHU0RTNBMVx1MzAwMlwiLCBoZWxwX2Rlc2NfeG5vcjogXCJcdTVGNTNcdThGOTNcdTUxNjVcdTRFMkQxXHU3Njg0XHU0RTJBXHU2NTcwXHU0RTNBXHU1MDc2XHU2NTcwXHU2NUY2XHVGRjBDXHU4RjkzXHU1MUZBXHU0RTNBMVx1MzAwMlwiLCBoZWxwX2Rlc2Nfbm90OiBcIlx1NTNDRFx1OEY2Q1x1NTE3Nlx1NTM1NVx1NEUyQVx1OEY5M1x1NTE2NVx1MzAwMlwiLCBoZWxwX2Rlc2NfYnVmOiBcIlx1NTkwRFx1NTIzNlx1NTE3Nlx1NTM1NVx1NEUyQVx1OEY5M1x1NTE2NVx1RkYwOFx1N0YxM1x1NTFCMlx1NTY2OFx1RkYwOVx1MzAwMlwiLCBoZWxwX2Rlc2NfbXV4OiBcIlx1NTkxQVx1OERFRlx1NTkwRFx1NzUyOFx1NTY2OFx1MzAwMlx1NjgzOVx1NjM2RVx1OTAwOVx1NjJFOVx1NEY0RFx1OTAwOVx1NjJFOVx1NTE3Nlx1NEUyRFx1NEUwMFx1NEUyQVx1NjU3MFx1NjM2RVx1OEY5M1x1NTE2NVx1MzAwMlwiLFxuICAgIGhlbHBfbmFtZV9zZXZlcmFsOiBcIlx1NTkxQVx1NEUyQVx1OTVFOFwiLCBoZWxwX2Rlc2Nfc2V2ZXJhbDogXCJcdTZDQTFcdTY3MDlcdTRFRkJcdTRGNTVcdTk1RThcdTlBNzFcdTUyQThcdTc2ODRcdTRGRTFcdTUzRjdcdTY2MkZcdThGOTNcdTUxNjVcdTMwMDJcdTZDQTFcdTY3MDlcdTRFRkJcdTRGNTVcdTU3MzBcdTY1QjlcdTRGN0ZcdTc1MjhcdTc2ODRcdTRGRTFcdTUzRjdcdTY2MkZcdThGOTNcdTUxRkFcdTMwMDJcIiwgaGVscF9uYW1lX3dpZGU6IFwiXHU1QkJEXHU5NUU4XCIsIGhlbHBfZGVzY193aWRlOiBcIlx1OTVFOFx1NTNFRlx1NEVFNVx1NjNBNVx1NTNENzJcdTUyMzA2XHU0RTJBXHU4RjkzXHU1MTY1XHUzMDAyXCIsIGhlbHBfbmFtZV9wcm9nOiBcIlx1NTNFRlx1N0YxNlx1N0EwQiBNVVhcIiwgaGVscF9kZXNjX3Byb2c6IFwiXHU0RjdGXHU3NTI4Mlx1NzY4NFx1NUU0Mlx1NkIyMVx1NEUyQVx1NjRDRFx1NEY1Q1x1RkYwODJcdTMwMDE0XHUzMDAxOFx1RkYwOVx1NUI5QVx1NEU0OVx1ODFFQVx1NUI5QVx1NEU0OSBNVVhcdTMwMDJcIiwgaGVscF9uYW1lX2NvbW06IFwiXHU2Q0U4XHU5MUNBXCIsIGhlbHBfZGVzY19jb21tOiBcIiMgXHU2MjE2IC8vIFx1NEU0Qlx1NTQwRVx1NzY4NFx1NjI0MFx1NjcwOVx1NTE4NVx1NUJCOVx1OTBGRFx1NUMwNlx1ODhBQlx1NUZGRFx1NzU2NVx1MzAwMlwiLFxuICAgIGhlbHBfZGVzY19oZWxwOiBcIlx1NTcyOFx1NzUzNVx1OERFRlx1NEUwQVx1NjVCOVx1NjYzRVx1NzkzQVx1NkI2NFx1NTNDMlx1ODAwM1x1MzAwMlwiLCBoZWxwX2Rlc2NfaGlkZTogXCJcdTk2OTBcdTg1Q0ZcdTYyMTZcdTY2M0VcdTc5M0FcdUZGMUF0YWJsZSwgZXhwciwgZGlhZ3JhbSwga21hcCwgdGltaW5nXHUzMDAyXCIsIGhlbHBfZGVzY19zaW1wbGlmeTogXCJcdTdFRDhcdTUyMzZcdTdDQkVcdTdCODBcdTU0MEVcdTc2ODRcdTc1MzVcdThERUZcdTVFNzZcdTY4QzBcdTY3RTVcdTUxNzZcdTY2MkZcdTU0MjZcdTdCNDlcdTY1NDhcdTMwMDJcIiwgaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQ6IFwiXHU0RUNFXHU2NzAwXHU1QzBGXHU4OTg2XHU3NkQ2XHU5MUNEXHU1RUZBXHU0RTNBIE5BTkQtTkFORCBcdTUxRkRcdTY1NzBcdTMwMDJcIiwgaGVscF9kZXNjX2J1YmJsZXM6IFwiXHU2QzE0XHU2Q0UxXHU2M0E4XHU2MzI0XHVGRjFBXHU0RjdGXHU3NTI4XHU1RkI3XHU2NDY5XHU2ODM5XHU3QjI2XHU1M0Y3XHU3RUQ4XHU1MjM2XHU2QkNGXHU0RTJBXHU5NUU4XHUzMDAyXCIsIGhlbHBfZGVzY19jb21wYWN0OiBcIlx1NTQwOFx1NUU3Nlx1NEUwRFx1NEY5RFx1OEQ1Nlx1NEU4RVx1NjdEMFx1NEU5Qlx1OEY5M1x1NTE2NVx1NzY4NFx1NzcxRlx1NTAzQ1x1ODg2OFx1ODg0Q1x1MzAwMlwiLCBoZWxwX2Rlc2NfZGVsYXk6IFwiXHU2QkNGXHU0RTJBXHU5NUU4XHU3Njg0XHU1RUY2XHU4RkRGXHU3OUQyXHU2NTcwXHVGRjA4MCBcdTUyMzAgMzBcdUZGMDlcdUZGMENcdTk2OEZcdTY3M0FcdUZGMENcdTYyMTZcdTUxNzNcdTk1RURcdTMwMDJcIiwgaGVscF9kZXNjX3RpbWluZ19ncmFwaDogXCJcdTVGMDBcdTU0MkZcdTVFRjZcdThGREZcdUZGMENcdTY2M0VcdTc5M0FcdTY1RjZcdTVFOEZcdTU2RkVcdTMwMDJcIiwgaGVscF9kZXNjX3RpbWluZ19hbmltOiBcIlx1NUYwMFx1NTQyRlx1NUVGNlx1OEZERlx1RkYwQ1x1NjYzRVx1NzkzQVx1NEY0RFx1NkNCRlx1NUJGQ1x1N0VCRlx1NEYyMFx1NjRBRFx1MzAwMlwiLCBoZWxwX2Rlc2NfdGltaW5nX2JvdGg6IFwiXHU1NDBDXHU2NUY2XHU2NjNFXHU3OTNBXHU1NkZFXHU4ODY4XHU1NDhDXHU1MkE4XHU3NTNCXHUzMDAyXCIsXG4gICAgaGVscF9uYW1lX2lucHV0czogXCJcdThGOTNcdTUxNjVcdTY4NDZcIiwgaGVscF9kZXNjX2lucHV0czogXCJcdTcwQjlcdTUxRkJcdTVERTZcdTRGQTdcdTc2ODRcdTY4NDZcdTRFRTVcdTU3MjgwXHU1NDhDMVx1NEU0Qlx1OTVGNFx1NTIwN1x1NjM2Mlx1OEJFNVx1OEY5M1x1NTE2NVx1MzAwMlwiLCBoZWxwX25hbWVfcm93czogXCJcdTc3MUZcdTUwM0NcdTg4NjhcdTg4NENcIiwgaGVscF9kZXNjX3Jvd3M6IFwiXHU3MEI5XHU1MUZCXHU0RTAwXHU4ODRDXHU0RUU1XHU1QzA2XHU4RjkzXHU1MTY1XHU4QkJFXHU3RjZFXHU0RTNBXHU4QkU1XHU4ODRDXHUzMDAyXCIsIGhlbHBfbmFtZV9rbWFwOiBcIlx1NTM2MVx1OEJGQVx1NTZGRVx1NTM1NVx1NTE0M1x1NjgzQ1wiLCBoZWxwX2Rlc2Nfa21hcDogXCJcdTcwQjlcdTUxRkJcdTUzNTVcdTUxNDNcdTY4M0NcdTRFRTVcdTVDMDZcdThGOTNcdTUxNjVcdThCQkVcdTdGNkVcdTRFM0FcdThCRTVcdTUzNTVcdTUxNDNcdTY4M0NcdTMwMDJcIiwgaGVscF9uYW1lX2dhdGVzOiBcIkBidWJibGVzIFx1ODlDNlx1NTZGRVx1NEUyRFx1NzY4NFx1OTVFOFwiLCBoZWxwX2Rlc2NfZ2F0ZXM6IFwiXHU3MEI5XHU1MUZCXHU5NUU4XHU0RUU1XHU1NzI4XHU1MTc2XHU0RTI0XHU0RTJBXHU1RkI3XHU2NDY5XHU2ODM5XHU3QjI2XHU1M0Y3XHU0RTRCXHU5NUY0XHU1MjA3XHU2MzYyXHUzMDAyXCIsIGhlbHBfZGVzY19leHBvcnQ6IFwiXHU1QzA2IFBORyBcdTYyMTYgU1ZHIFx1NEZERFx1NUI1OFx1NTIzMFx1NjBBOFx1NzY4NFx1NUU5M1x1NEUyRFx1RkYwQ1x1NjIxNlx1NTkwRFx1NTIzNiBQTkdcdTMwMDJcIiwgaGVscF9uYW1lX2NvcHk6IFwiXHU1OTBEXHU1MjM2XHU2MzA5XHU5NEFFXCIsIGhlbHBfZGVzY19jb3B5OiBcIlx1NTkwRFx1NTIzNlx1NzcxRlx1NTAzQ1x1ODg2OFx1MzAwMVx1ODg2OFx1OEZCRVx1NUYwRlx1NjIxNlx1NzUzNVx1OERFRlx1MzAwMlwiLFxuICAgIGhlbHBfbmFtZV9jbWRfaW5zZXJ0OiBcIkxvZ2ljIEdyYXBoOiBcdTYzRDJcdTUxNjVcdTkwM0JcdThGOTFcdTU3NTdcIiwgaGVscF9kZXNjX2NtZF9pbnNlcnQ6IFwiXHU2M0QyXHU1MTY1XHU0RTAwXHU0RTJBXHU3OTNBXHU0RjhCXHU1NzU3XHUzMDAyXCIsIGhlbHBfbmFtZV9jbWRfdGVtcGxhdGU6IFwiTG9naWMgR3JhcGg6IFx1NEVDRVx1NkEyMVx1Njc3Rlx1NjNEMlx1NTE2NVx1OTAzQlx1OEY5MVx1NTc1N1x1MjAyNlwiLCBoZWxwX2Rlc2NfY21kX3RlbXBsYXRlOiBcIlx1NTM0QVx1NTJBMFx1NTY2OFx1MzAwMVx1NTE2OFx1NTJBMFx1NTY2OFx1MzAwMVx1NTkxQVx1OERFRlx1NTkwRFx1NzUyOFx1NTY2OFx1N0I0OVx1MzAwMlwiLCBoZWxwX25hbWVfY21kX3dyYXA6IFwiTG9naWMgR3JhcGg6IFx1NUMwNlx1OTAwOVx1NEUyRFx1NjU4N1x1NjcyQ1x1NTMwNVx1ODhGOVx1NTcyOFx1OTAzQlx1OEY5MVx1NTc1N1x1NEUyRFwiLCBoZWxwX2Rlc2NfY21kX3dyYXA6IFwiXHU1QzA2XHU5MDA5XHU0RTJEXHU3Njg0XHU2NTg3XHU2NzJDXHU4RjZDXHU2MzYyXHU0RTNBXHU1NzU3XHUzMDAyXCIsIGhlbHBfbmFtZV9jbWRfZ2F0ZTogXCJMb2dpYyBHcmFwaDogXHU2M0QyXHU1MTY1XHU5NUU4XHU3NTM1XHU4REVGXHU4ODRDIC8gXHU2MzA3XHU0RUU0XCIsIGhlbHBfZGVzY19jbWRfZ2F0ZTogXCJcdTRFM0FcdTZCQ0ZcdTc5Q0RcdTk1RThcdTdDN0JcdTU3OEJcdTU0OENcdTYzMDdcdTRFRTRcdTYzRDBcdTRGOUJcdTRFMDBcdTRFMkFcdTU0N0RcdTRFRTRcdTMwMDJcIixcbiAgICBoZWxwX25hbWVfc2V0X2xpbTogXCJcdTk2NTBcdTUyMzZcIiwgaGVscF9kZXNjX3NldF9saW06IFwiXHU2NzAwXHU1OTI3XHU4RjkzXHU1MTY1XHU2NTcwXHUzMDAxXHU2NzAwXHU1OTI3XHU5NUU4XHU2NTcwXHUzMDAxXHU2NzAwXHU1OTI3IE1VWCBcdThGOTNcdTUxNjVcdTY1NzBcdTMwMDJcIiwgaGVscF9uYW1lX3NldF9kaXNwOiBcIlx1NjYzRVx1NzkzQVwiLCBoZWxwX2Rlc2Nfc2V0X2Rpc3A6IFwiXHU2NjNFXHU3OTNBXHU4ODY4XHU2ODNDIC8gXHU4ODY4XHU4RkJFXHU1RjBGIC8gXHU1NkZFXHU4ODY4XHVGRjBDXHU3RDI3XHU1MUQxXHU4ODY4XHU2ODNDXHVGRjBDXHU2QzE0XHU2Q0UxXHU2M0E4XHU2MzI0XHUzMDAyXCIsIGhlbHBfbmFtZV9zZXRfdGltZTogXCJcdTY1RjZcdTVFOEZcIiwgaGVscF9kZXNjX3NldF90aW1lOiBcIlx1OTVFOFx1NUVGNlx1OEZERlx1NTQ4Q1x1OUVEOFx1OEJBNFx1NjVGNlx1NUU4Rlx1ODlDNlx1NTZGRVx1MzAwMlwiLCBoZWxwX25hbWVfc2V0X2dyYXBoOiBcIlx1NTZGRVx1NUY2Mlx1NjU3MFx1NTAzQ1wiLCBoZWxwX2Rlc2Nfc2V0X2dyYXBoOiBcIlx1NkMzNFx1NUU3M1x1NTQ4Q1x1NTc4Mlx1NzZGNFx1OTVGNFx1OERERFx1MzAwMlwiLCBoZWxwX25hbWVfc2V0X2V4cDogXCJcdTVCOUVcdTlBOENcdTYwMjdcIiwgaGVscF9kZXNjX3NldF9leHA6IFwiXHU1OUNCXHU3RUM4XHU3RUQ4XHU1MjM2XHU3Q0JFXHU3QjgwXHU1NDBFXHU3Njg0XHU3NTM1XHU4REVGXHUzMDAyXCJcbiAgfVxufTsiLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL2NvcmUvbmF0dXJhbC5qc1xuaW1wb3J0IHsgZ2V0TGFuZ3VhZ2UgfSBmcm9tIFwiLi4vaTE4bi5qc1wiO1xuaW1wb3J0IHsgTkxQX0dBVEVTIH0gZnJvbSBcIi4uL2xvY2FsZXMuanNcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlTmF0dXJhbFRleHQodGV4dCkge1xuICBsZXQgdCA9IHRleHQudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9bXmEtejAtOVxccyxcXHUwNDAwLVxcdTA0RkZcXHU0RTAwLVxcdTlGRkZdL2csICcgJyk7XG4gIFxuICBjb25zdCBsYW5nID0gZ2V0TGFuZ3VhZ2UoKTtcbiAgY29uc3QgZ2F0ZURpY3QgPSBOTFBfR0FURVNbbGFuZ10gfHwgTkxQX0dBVEVTWydlbiddO1xuXG4gIGNvbnN0IHNvcnRlZEVudHJpZXMgPSBPYmplY3QuZW50cmllcyhnYXRlRGljdCkuc29ydCgoYSwgYikgPT4gYlswXS5sZW5ndGggLSBhWzBdLmxlbmd0aCk7XG5cbiAgZm9yIChjb25zdCBbbG9jYWwsIGVuZ10gb2Ygc29ydGVkRW50cmllcykge1xuICAgIGlmIChsYW5nID09PSAnZW4nICYmIChsb2NhbCA9PT0gJ2FuZCcgfHwgbG9jYWwgPT09ICdvcicpKSBjb250aW51ZTtcbiAgICBcbiAgICBjb25zdCByZWdleCA9IG5ldyBSZWdFeHAoYCR7bG9jYWx9YCwgJ2dpJyk7XG4gICAgXG4gICAgdCA9IHQucmVwbGFjZShyZWdleCwgKG1hdGNoLCBvZmZzZXQsIHN0cmluZykgPT4ge1xuICAgICAgY29uc3QgYmVmb3JlID0gc3RyaW5nW29mZnNldCAtIDFdO1xuICAgICAgY29uc3QgYWZ0ZXIgPSBzdHJpbmdbb2Zmc2V0ICsgbWF0Y2gubGVuZ3RoXTtcbiAgICAgIFxuICAgICAgaWYgKGxvY2FsLm1hdGNoKC9bYS16QS1aXFx1MDQwMC1cXHUwNEZGXS8pKSB7XG4gICAgICAgIGNvbnN0IGlzTGV0dGVyID0gKGMpID0+IGMgJiYgYy5tYXRjaCgvW2EtekEtWlxcdTA0MDAtXFx1MDRGRl0vKTtcbiAgICAgICAgaWYgKGlzTGV0dGVyKGJlZm9yZSkgfHwgaXNMZXR0ZXIoYWZ0ZXIpKSB7XG4gICAgICAgICAgcmV0dXJuIG1hdGNoO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4gYCAke2VuZ30gYDtcbiAgICB9KTtcbiAgfVxuXG4gIHQgPSB0LnJlcGxhY2UoL1xcYihbYS16XSlcXHMrKEFORHxPUilcXHMrKFthLXpdKVxcYi9naSwgXCIkMSwgJDNcIik7XG5cbiAgY29uc3QgZ2F0ZVJlZ2V4ID0gL1xcYihhbmR8b3J8eG9yfG5hbmR8bm9yfHhub3J8bm90fGJ1ZikoPzpcXHMrZ2F0ZSk/XFxiL2dpO1xuICBjb25zdCBnYXRlcyA9IFtdO1xuICBsZXQgbWF0Y2g7XG4gIFxuICB3aGlsZSAoKG1hdGNoID0gZ2F0ZVJlZ2V4LmV4ZWModCkpICE9PSBudWxsKSB7XG4gICAgZ2F0ZXMucHVzaCh7XG4gICAgICB0eXBlOiBtYXRjaFsxXS50b1VwcGVyQ2FzZSgpLFxuICAgICAgaW5kZXg6IGdhdGVzLmxlbmd0aCArIDEsXG4gICAgICBpbnB1dHM6IFtdLFxuICAgICAgb3V0cHV0OiBgdCR7Z2F0ZXMubGVuZ3RoICsgMX1gXG4gICAgfSk7XG4gIH1cbiAgXG4gIGlmIChnYXRlcy5sZW5ndGggPT09IDApIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoXCJObyBsb2dpYyBnYXRlcyBmb3VuZCBpbiB0aGUgdGV4dC5cIik7XG4gIH1cblxuICBjb25zdCB2YXJzID0gWy4uLm5ldyBTZXQodC5tYXRjaCgvXFxiW2Etel1cXGIvZykgfHwgW10pXS5maWx0ZXIodiA9PiBcbiAgICAhWydpJywgJ28nLCAnZScsICd1JywgJ3knXS5pbmNsdWRlcyh2KSB8fCB0LmluY2x1ZGVzKGBpbnB1dCAke3Z9YCkgfHwgdC5pbmNsdWRlcyhgJHt2fSBhbmRgKSB8fCB0LmluY2x1ZGVzKGAke3Z9IG9yYClcbiAgKTtcbiAgXG4gIGNvbnN0IGF2YWlsYWJsZVZhcnMgPSB2YXJzLmxlbmd0aCA+IDAgPyB2YXJzIDogWydhJywgJ2InLCAnYycsICdkJ107XG4gIGxldCB2YXJJbmRleCA9IDA7XG4gIGNvbnN0IGxpbmVzID0gW107XG4gIFxuICBnYXRlcy5mb3JFYWNoKChnYXRlLCBpKSA9PiB7XG4gICAgbGV0IGlucyA9IFtdO1xuICAgIGNvbnN0IG51bUlucHV0cyA9IGdhdGUudHlwZSA9PT0gXCJOT1RcIiB8fCBnYXRlLnR5cGUgPT09IFwiQlVGXCIgPyAxIDogMjsgXG4gICAgXG4gICAgaWYgKGkgPiAwKSB7XG4gICAgICBpbnMucHVzaChnYXRlc1tpIC0gMV0ub3V0cHV0KTtcbiAgICB9XG4gICAgXG4gICAgd2hpbGUgKGlucy5sZW5ndGggPCBudW1JbnB1dHMpIHtcbiAgICAgIGlmICh2YXJJbmRleCA+PSBhdmFpbGFibGVWYXJzLmxlbmd0aCkgdmFySW5kZXggPSAwOyBcbiAgICAgIGlucy5wdXNoKGF2YWlsYWJsZVZhcnNbdmFySW5kZXgrK10pO1xuICAgIH1cbiAgICBcbiAgICBnYXRlLmlucHV0cyA9IGlucztcbiAgICBjb25zdCBpc0xhc3QgPSBpID09PSBnYXRlcy5sZW5ndGggLSAxO1xuICAgIGNvbnN0IG91dE5hbWUgPSBpc0xhc3QgPyBcInlcIiA6IGdhdGUub3V0cHV0O1xuICAgIFxuICAgIGxpbmVzLnB1c2goYCgke2dhdGUuaW5wdXRzLmpvaW4oXCIsXCIpfSkgJHtnYXRlLnR5cGV9ICgke291dE5hbWV9KWApO1xuICB9KTtcblxuICByZXR1cm4gbGluZXMuam9pbihcIlxcblwiKTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3NldHRpbmdzL3RhYi5qc1xuaW1wb3J0IHsgUGx1Z2luU2V0dGluZ1RhYiwgU2V0dGluZyB9IGZyb20gXCJvYnNpZGlhblwiO1xuaW1wb3J0IHsgXG4gIEhBUkRfTUFYX0lOUFVUUywgSEFSRF9NQVhfR0FURVMsIEFOQUxZU0lTX01BWF9JTlBVVFMsIFxuICBSRURVQ0VfTUVUSE9EUywgVElNSU5HX1ZJRVdTLCBIQVJEX01BWF9NVVhfSU5QVVRTIFxufSBmcm9tIFwiLi4vY29yZS9jb25zdGFudHMuanNcIjtcbmltcG9ydCB7IHBhcnNlU3BhY2luZyB9IGZyb20gXCIuL3NldHRpbmdzLmpzXCI7XG5pbXBvcnQgeyBNRVRIT0RfTEFCRUwgfSBmcm9tIFwiLi4vY29yZS9zeW50aGVzaXplLmpzXCI7XG5pbXBvcnQgeyBJTVBPUlRfRVhURU5TSU9OX0lEIH0gZnJvbSBcIi4vcHJvdmlkZXJzLmpzXCI7XG5pbXBvcnQgeyB0IH0gZnJvbSBcIi4uL2kxOG4uanNcIjtcblxuZXhwb3J0IGNsYXNzIExvZ2ljR3JhcGhTZXR0aW5nVGFiIGV4dGVuZHMgUGx1Z2luU2V0dGluZ1RhYiB7XG4gIGNvbnN0cnVjdG9yKGFwcCwgcGx1Z2luKSB7XG4gICAgc3VwZXIoYXBwLCBwbHVnaW4pO1xuICAgIHRoaXMucGx1Z2luID0gcGx1Z2luO1xuICB9XG4gIFxuICBkaXNwbGF5KCkge1xuICAgIGNvbnN0IHsgY29udGFpbmVyRWwgfSA9IHRoaXM7XG4gICAgY29uc3QgUCA9IHRoaXMucGx1Z2luLCBTID0gUC5zZXR0aW5ncztcbiAgICBjb250YWluZXJFbC5lbXB0eSgpO1xuICAgIFxuICAgIGNvbnN0IHNhdmUgPSBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCBQLnNhdmVTZXR0aW5ncygpO1xuICAgICAgUC5yZWZyZXNoQWxsKCk7XG4gICAgfTtcbiAgICBcbiAgICBjb25zdCBoZWFkaW5nID0gKG5hbWUpID0+IG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKG5hbWUpLnNldEhlYWRpbmcoKTtcbiAgICBjb25zdCBudW0gPSAoc2V0dGluZywga2V5LCBsbywgaGksIGlzSW50KSA9PiBzZXR0aW5nLmFkZFRleHQoKHRleHQpID0+IHRleHQuc2V0VmFsdWUoU3RyaW5nKFNba2V5XSkpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7XG4gICAgICBjb25zdCB4ID0gTnVtYmVyKHYpO1xuICAgICAgaWYgKHYudHJpbSgpID09PSBcIlwiIHx8ICFOdW1iZXIuaXNGaW5pdGUoeCkgfHwgeCA8IGxvIHx8IHggPiBoaSkgcmV0dXJuO1xuICAgICAgU1trZXldID0gaXNJbnQgPyBNYXRoLnJvdW5kKHgpIDogeDtcbiAgICAgIGF3YWl0IHNhdmUoKTtcbiAgICB9KSk7XG4gICAgXG4gICAgY29udGFpbmVyRWwuY3JlYXRlRWwoXCJwXCIsIHsgdGV4dDogYExvZ2ljIEdyYXBoIHYke1AubWFuaWZlc3QudmVyc2lvbn0uICR7dCgnc2V0X2Rlc2MnKX1gIH0pO1xuICAgIFxuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKVxuICAgICAgLnNldE5hbWUodCgnc2V0X2xhbmd1YWdlJykpXG4gICAgICAuc2V0RGVzYyh0KCdzZXRfbGFuZ3VhZ2VfZGVzYycpKVxuICAgICAgLmFkZERyb3Bkb3duKChkKSA9PiB7XG4gICAgICAgIGQuYWRkT3B0aW9uKFwiYXV0b1wiLCB0KCdzZXRfbGFuZ19hdXRvJykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcImVuXCIsIHQoJ3NldF9sYW5nX2VuJykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcIml0XCIsIHQoJ3NldF9sYW5nX2l0JykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcImVzXCIsIHQoJ3NldF9sYW5nX2VzJykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcImZyXCIsIHQoJ3NldF9sYW5nX2ZyJykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcImRlXCIsIHQoJ3NldF9sYW5nX2RlJykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcInJ1XCIsIHQoJ3NldF9sYW5nX3J1JykpO1xuICAgICAgICBkLmFkZE9wdGlvbihcInpoXCIsIHQoJ3NldF9sYW5nX3poJykpO1xuICAgICAgICBkLnNldFZhbHVlKFMubGFuZ3VhZ2UpO1xuICAgICAgICBkLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFxuICAgICAgICAgIFMubGFuZ3VhZ2UgPSB2OyBcbiAgICAgICAgICBhd2FpdCBzYXZlKCk7IFxuICAgICAgICAgIHRoaXMuZGlzcGxheSgpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgaGVhZGluZyh0KCdzZXRfbGltaXRzJykpO1xuICAgIG51bShcbiAgICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKHQoJ3NldF9tYXhfaW5wdXRzJykpLnNldERlc2ModCgnc2V0X21heF9pbnB1dHNfZGVzYycsIEhBUkRfTUFYX0lOUFVUUywgQU5BTFlTSVNfTUFYX0lOUFVUUykpLFxuICAgICAgXCJtYXhJbnB1dHNcIiwgMSwgSEFSRF9NQVhfSU5QVVRTLCB0cnVlXG4gICAgKTtcbiAgICBudW0obmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X21heF9nYXRlcycpKS5zZXREZXNjKHQoJ3NldF9tYXhfZ2F0ZXNfZGVzYycsIEhBUkRfTUFYX0dBVEVTKSksIFwibWF4R2F0ZXNcIiwgMSwgSEFSRF9NQVhfR0FURVMsIHRydWUpO1xuICAgIFxuICAgIG51bShcbiAgICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKHQoJ3NldF9tYXhfbXV4JykpLnNldERlc2ModCgnc2V0X21heF9tdXhfZGVzYycsIEhBUkRfTUFYX01VWF9JTlBVVFMpKSwgXG4gICAgICBcIm1heE11eElucHV0c1wiLCAyLCBIQVJEX01BWF9NVVhfSU5QVVRTLCB0cnVlXG4gICAgKTtcblxuICAgIGhlYWRpbmcodCgnc2V0X2Rpc3BsYXknKSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X3Nob3dfdGFibGUnKSkuc2V0RGVzYyh0KCdzZXRfc2hvd190YWJsZV9kZXNjJykpLmFkZFRvZ2dsZSgodG9nKSA9PiB0b2cuc2V0VmFsdWUoUy5zaG93VGFibGUpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuc2hvd1RhYmxlID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X3Nob3dfZXhwcicpKS5hZGRUb2dnbGUoKHRvZykgPT4gdG9nLnNldFZhbHVlKFMuc2hvd0V4cHIpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuc2hvd0V4cHIgPSB2OyBhd2FpdCBzYXZlKCk7IH0pKTtcbiAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZSh0KCdzZXRfc2hvd19rbWFwJykpLnNldERlc2ModCgnc2V0X3Nob3dfa21hcF9kZXNjJykpLmFkZFRvZ2dsZSgodG9nKSA9PiB0b2cuc2V0VmFsdWUoUy5zaG93S21hcCkub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5zaG93S21hcCA9IHY7IGF3YWl0IHNhdmUoKTsgfSkpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKHQoJ3NldF9jb21wYWN0JykpLnNldERlc2ModCgnc2V0X2NvbXBhY3RfZGVzYycpKS5hZGRUb2dnbGUoKHRvZykgPT4gdG9nLnNldFZhbHVlKFMuY29sbGFwc2VEb250Q2FyZSkub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5jb2xsYXBzZURvbnRDYXJlID0gdjsgYXdhaXQgc2F2ZSgpOyB9KSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2J1YmJsZXMnKSkuc2V0RGVzYyh0KCdzZXRfYnViYmxlc19kZXNjJykpLmFkZFRvZ2dsZSgodG9nKSA9PiB0b2cuc2V0VmFsdWUoUy5idWJibGVQdXNoaW5nKS5vbkNoYW5nZShhc3luYyAodikgPT4geyBTLmJ1YmJsZVB1c2hpbmcgPSB2OyBhd2FpdCBzYXZlKCk7IH0pKTtcbiAgICBcbiAgICBoZWFkaW5nKHQoJ3NldF90aW1pbmcnKSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2RlbGF5JykpLnNldERlc2ModCgnc2V0X2RlbGF5X2Rlc2MnKSkuYWRkVG9nZ2xlKCh0b2cpID0+IHRvZy5zZXRWYWx1ZShTLmRlbGF5RW5hYmxlZCkub25DaGFuZ2UoYXN5bmMgKHYpID0+IHsgUy5kZWxheUVuYWJsZWQgPSB2OyBhd2FpdCBzYXZlKCk7IH0pKTtcbiAgICBudW0obmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2RlbGF5X3NlYycpKS5zZXREZXNjKHQoJ3NldF9kZWxheV9zZWNfZGVzYycpKSwgXCJkZWxheVNlY29uZHNcIiwgLTEsIDMwLCBmYWxzZSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X3RpbWluZ192aWV3JykpLnNldERlc2ModCgnc2V0X3RpbWluZ192aWV3X2Rlc2MnKSkuYWRkRHJvcGRvd24oKGQpID0+IHtcbiAgICAgIGQuYWRkT3B0aW9uKFwiZ3JhcGhcIiwgXCJHcmFwaFwiKTtcbiAgICAgIGQuYWRkT3B0aW9uKFwiYW5pbWF0aW9uXCIsIFwiQW5pbWF0aW9uXCIpO1xuICAgICAgZC5hZGRPcHRpb24oXCJib3RoXCIsIFwiQm90aFwiKTtcbiAgICAgIGQuc2V0VmFsdWUoUy50aW1pbmdWaWV3KS5vbkNoYW5nZShhc3luYyAodikgPT4geyBTLnRpbWluZ1ZpZXcgPSB2OyBhd2FpdCBzYXZlKCk7IH0pO1xuICAgIH0pO1xuICAgIFxuICAgIGhlYWRpbmcodCgnc2V0X2dyYXBoaWMnKSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2hzcGFjaW5nJykpLnNldERlc2ModCgnc2V0X2hzcGFjaW5nX2Rlc2MnKSkuYWRkVGV4dCgodHh0KSA9PiB0eHQuc2V0VmFsdWUoU3RyaW5nKFMuaFNwYWNpbmcpKS5vbkNoYW5nZShhc3luYyAodikgPT4ge1xuICAgICAgaWYgKHBhcnNlU3BhY2luZyh2KSkgeyBTLmhTcGFjaW5nID0gdi50cmltKCk7IGF3YWl0IHNhdmUoKTsgfVxuICAgIH0pKTtcbiAgICBudW0obmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X3ZzcGFjaW5nJykpLnNldERlc2ModCgnc2V0X3ZzcGFjaW5nX2Rlc2MnKSksIFwidlNwYWNpbmdcIiwgMCwgMjAwLCB0cnVlKTtcbiAgICBcbiAgICBoZWFkaW5nKHQoJ3NldF9leHAnKSk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2V4cF9zaW1wbGlmeScpKS5zZXREZXNjKHQoJ3NldF9leHBfc2ltcGxpZnlfZGVzYycpKS5hZGRUb2dnbGUoKHRvZykgPT4gdG9nLnNldFZhbHVlKFMuZXhwU2ltcGxpZnkpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuZXhwU2ltcGxpZnkgPSB2OyBhd2FpdCBzYXZlKCk7IH0pKTtcbiAgICBuZXcgU2V0dGluZyhjb250YWluZXJFbCkuc2V0TmFtZSh0KCdzZXRfcmVkdWNlX21ldGhvZCcpKS5zZXREZXNjKHQoJ3NldF9yZWR1Y2VfbWV0aG9kX2Rlc2MnKSkuYWRkRHJvcGRvd24oKGQpID0+IHtcbiAgICAgIE9iamVjdC5rZXlzKE1FVEhPRF9MQUJFTCkuZm9yRWFjaCgoaykgPT4gZC5hZGRPcHRpb24oaywgTUVUSE9EX0xBQkVMW2tdKSk7XG4gICAgICBkLnNldFZhbHVlKFMuc2ltcGxpZnlNZXRob2QpLm9uQ2hhbmdlKGFzeW5jICh2KSA9PiB7IFMuc2ltcGxpZnlNZXRob2QgPSB2OyBhd2FpdCBzYXZlKCk7IH0pO1xuICAgIH0pO1xuICAgIFxuICAgIHRoaXMuZGlzcGxheUltcG9ydChjb250YWluZXJFbCwgc2F2ZSk7XG4gIH1cbiAgXG4gIGRpc3BsYXlJbXBvcnQoY29udGFpbmVyRWwsIHNhdmUpIHtcbiAgICBjb25zdCBQID0gdGhpcy5wbHVnaW47XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUodCgnc2V0X2ltcG9ydCcpKS5zZXRIZWFkaW5nKCk7XG4gICAgY29uc3QgaW5zdGFsbGVkID0gISEodGhpcy5hcHAucGx1Z2lucyAmJiB0aGlzLmFwcC5wbHVnaW5zLnBsdWdpbnMgJiYgdGhpcy5hcHAucGx1Z2lucy5wbHVnaW5zW0lNUE9SVF9FWFRFTlNJT05fSURdKTtcbiAgICBjb250YWluZXJFbC5jcmVhdGVFbChcInBcIiwge1xuICAgICAgY2xzOiBcImxnLW5vdGVcIixcbiAgICAgIHRleHQ6IGluc3RhbGxlZCA/IHQoJ3NldF9pbXBvcnRfaW5zdGFsbGVkJykgOiB0KCdzZXRfaW1wb3J0X25vdF9pbnN0YWxsZWQnKVxuICAgIH0pO1xuICB9XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9zZXR0aW5ncy9zZXR0aW5ncy5qc1xuaW1wb3J0IHsgXG4gIGNsYW1wLCBERUZBVUxUX01BWF9JTlBVVFMsIERFRkFVTFRfTUFYX0dBVEVTLCBcbiAgSEFSRF9NQVhfSU5QVVRTLCBIQVJEX01BWF9HQVRFUywgUkVEVUNFX01FVEhPRFMsIFRJTUlOR19WSUVXUyxcbiAgSEFSRF9NQVhfTVVYX0lOUFVUUywgREVGQVVMVF9NQVhfTVVYX0lOUFVUUyBcbn0gZnJvbSBcIi4uL2NvcmUvY29uc3RhbnRzLmpzXCI7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUUyA9IHtcbiAgbGFuZ3VhZ2U6IFwiYXV0b1wiLFxuICBtYXhJbnB1dHM6IERFRkFVTFRfTUFYX0lOUFVUUyxcbiAgbWF4R2F0ZXM6IERFRkFVTFRfTUFYX0dBVEVTLFxuICBtYXhNdXhJbnB1dHM6IERFRkFVTFRfTUFYX01VWF9JTlBVVFMsXG4gIHNob3dUYWJsZTogdHJ1ZSxcbiAgc2hvd0V4cHI6IHRydWUsXG4gIHNob3dLbWFwOiBmYWxzZSxcbiAgY29sbGFwc2VEb250Q2FyZTogZmFsc2UsXG4gIGRlbGF5RW5hYmxlZDogZmFsc2UsXG4gIGRlbGF5U2Vjb25kczogMSxcbiAgdGltaW5nVmlldzogXCJncmFwaFwiLFxuICBidWJibGVQdXNoaW5nOiBmYWxzZSxcbiAgZXhwU2ltcGxpZnk6IGZhbHNlLFxuICBzaW1wbGlmeU1ldGhvZDogXCJzdHJ1Y3R1cmFsXCIsXG4gIGhTcGFjaW5nOiBcIjkwXCIsXG4gIHZTcGFjaW5nOiAxNixcbiAgaW1wb3J0UHJvdmlkZXI6IFwibG9jYWxcIixcbiAga2V5czogeyBjbGF1ZGU6IFwiXCIsIGdlbWluaTogXCJcIiwgZ3JvazogXCJcIiwgZGVlcHNlZWs6IFwiXCIsIG9wZW5yb3V0ZXI6IFwiXCIgfSxcbiAgbW9kZWxzOiB7IGNsYXVkZTogXCJjbGF1ZGUtc29ubmV0LTQtNVwiLCBnZW1pbmk6IFwiXCIsIGdyb2s6IFwiXCIsIGRlZXBzZWVrOiBcIlwiLCBvcGVucm91dGVyOiBcIlwiIH1cbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBzYW5pdGl6ZVNldHRpbmdzKHJhdykge1xuICBjb25zdCBzID0gT2JqZWN0LmFzc2lnbih7fSwgREVGQVVMVFMsIHJhdyB8fCB7fSk7XG4gIHMubWF4SW5wdXRzID0gY2xhbXAoTWF0aC5yb3VuZChOdW1iZXIocy5tYXhJbnB1dHMpKSB8fCBERUZBVUxUUy5tYXhJbnB1dHMsIDEsIEhBUkRfTUFYX0lOUFVUUyk7XG4gIHMubWF4R2F0ZXMgPSBjbGFtcChNYXRoLnJvdW5kKE51bWJlcihzLm1heEdhdGVzKSkgfHwgREVGQVVMVFMubWF4R2F0ZXMsIDEsIEhBUkRfTUFYX0dBVEVTKTtcbiAgcy5tYXhNdXhJbnB1dHMgPSBjbGFtcChNYXRoLnJvdW5kKE51bWJlcihzLm1heE11eElucHV0cykpIHx8IERFRkFVTFRTLm1heE11eElucHV0cywgMiwgSEFSRF9NQVhfTVVYX0lOUFVUUyk7XG4gIFxuICBjb25zdCBkID0gTnVtYmVyKHMuZGVsYXlTZWNvbmRzKTtcbiAgcy5kZWxheVNlY29uZHMgPSBOdW1iZXIuaXNGaW5pdGUoZCkgPyBkIDwgMCA/IC0xIDogY2xhbXAoZCwgMCwgMzApIDogREVGQVVMVFMuZGVsYXlTZWNvbmRzO1xuICBjb25zdCB2ID0gTnVtYmVyKHMudlNwYWNpbmcpO1xuICBzLnZTcGFjaW5nID0gTnVtYmVyLmlzRmluaXRlKHYpID8gY2xhbXAoTWF0aC5yb3VuZCh2KSwgMCwgMjAwKSA6IERFRkFVTFRTLnZTcGFjaW5nO1xuICBcbiAgaWYgKCFwYXJzZVNwYWNpbmcocy5oU3BhY2luZykpIHMuaFNwYWNpbmcgPSBERUZBVUxUUy5oU3BhY2luZztcbiAgaWYgKCFSRURVQ0VfTUVUSE9EUy5pbmNsdWRlcyhzLnNpbXBsaWZ5TWV0aG9kKSkgcy5zaW1wbGlmeU1ldGhvZCA9IFwic3RydWN0dXJhbFwiO1xuICBpZiAoIVRJTUlOR19WSUVXUy5pbmNsdWRlcyhzLnRpbWluZ1ZpZXcpKSBzLnRpbWluZ1ZpZXcgPSBcImdyYXBoXCI7XG4gIFxuICBzLmtleXMgPSBPYmplY3QuYXNzaWduKHt9LCBERUZBVUxUUy5rZXlzLCByYXcgJiYgcmF3LmtleXMgfHwge30pO1xuICBzLm1vZGVscyA9IE9iamVjdC5hc3NpZ24oe30sIERFRkFVTFRTLm1vZGVscywgcmF3ICYmIHJhdy5tb2RlbHMgfHwge30pO1xuICBpZiAocmF3ICYmIHJhdy5hcGlLZXkgJiYgIXMua2V5cy5jbGF1ZGUpIHMua2V5cy5jbGF1ZGUgPSByYXcuYXBpS2V5O1xuICBpZiAocmF3ICYmIHJhdy5tb2RlbCAmJiAhKHJhdy5tb2RlbHMgJiYgcmF3Lm1vZGVscy5jbGF1ZGUpKSBzLm1vZGVscy5jbGF1ZGUgPSByYXcubW9kZWw7XG4gIFxuICBkZWxldGUgcy5hcGlLZXk7XG4gIGRlbGV0ZSBzLm1vZGVsO1xuICBpZiAoIVtcImxvY2FsXCIsIFwiY2xhdWRlXCIsIFwiZ2VtaW5pXCIsIFwiZ3Jva1wiLCBcImRlZXBzZWVrXCIsIFwib3BlbnJvdXRlclwiXS5pbmNsdWRlcyhzLmltcG9ydFByb3ZpZGVyKSkgcy5pbXBvcnRQcm92aWRlciA9IFwibG9jYWxcIjtcbiAgXG4gIHJldHVybiBzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VTcGFjaW5nKHN0cikge1xuICBjb25zdCBtID0gU3RyaW5nKHN0cikudHJpbSgpLm1hdGNoKC9eKFxcZCsoPzpcXC5cXGQrKT8pXFxzKiglfHB4KT8kL2kpO1xuICBpZiAoIW0pIHJldHVybiBudWxsO1xuICBjb25zdCB2ID0gcGFyc2VGbG9hdChtWzFdKTtcbiAgcmV0dXJuIG1bMl0gPT09IFwiJVwiID8geyBwY3Q6IGNsYW1wKHYsIDEwLCA0MDApIH0gOiB7IHB4OiBjbGFtcChNYXRoLnJvdW5kKHYpLCA0MCwgMWUzKSB9O1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9sYXRleC5qc1xuZXhwb3J0IGNvbnN0IG5tID0gKG4pID0+IC9eW0EtWmEtel0kLy50ZXN0KG4pID8gbiA6IGBcXFxcbWF0aHJteyR7bi5yZXBsYWNlKC9fL2csIFwiXFxcXF9cIil9fWA7XG5leHBvcnQgZnVuY3Rpb24gcmF3TGF0ZXgoYywgc2lnKSB7XG4gIGNvbnN0IG1lbW8gPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpO1xuICBjb25zdCBnbyA9ICh4KSA9PiB7XG4gICAgaWYgKG1lbW8uaGFzKHgpKSByZXR1cm4gbWVtby5nZXQoeCk7XG4gICAgY29uc3QgZyA9IGMuZHJpdmVyW3hdO1xuICAgIGxldCByO1xuICAgIGlmICghZykgciA9IHsgczogbm0oeCksIHA6IDUgfTtcbiAgICBlbHNlIHtcbiAgICAgIGNvbnN0IGtpZHMgPSBnLmlucy5tYXAoZ28pO1xuICAgICAgY29uc3Qgam9pbiA9IChvcCwgcCkgPT4ga2lkcy5tYXAoKGspID0+IGsucCA8IHAgPyBgXFxcXGxlZnQoJHtrLnN9XFxcXHJpZ2h0KWAgOiBrLnMpLmpvaW4ob3ApO1xuICAgICAgY29uc3QgQU5EID0gKCkgPT4gam9pbihcIiBcXFxcY2RvdCBcIiwgMyksIE9SID0gKCkgPT4gam9pbihcIiArIFwiLCAxKSwgWE9SID0gKCkgPT4gam9pbihcIiBcXFxcb3BsdXMgXCIsIDIpO1xuICAgICAgc3dpdGNoIChnLnR5cGUpIHtcbiAgICAgICAgY2FzZSBcIkFORFwiOlxuICAgICAgICAgIHIgPSB7IHM6IEFORCgpLCBwOiAzIH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgXCJPUlwiOlxuICAgICAgICAgIHIgPSB7IHM6IE9SKCksIHA6IDEgfTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSBcIlhPUlwiOlxuICAgICAgICAgIHIgPSB7IHM6IFhPUigpLCBwOiAyIH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgXCJOQU5EXCI6XG4gICAgICAgICAgciA9IHsgczogYFxcXFxvdmVybGluZXske0FORCgpfX1gLCBwOiA1IH07XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgXCJOT1JcIjpcbiAgICAgICAgICByID0geyBzOiBgXFxcXG92ZXJsaW5leyR7T1IoKX19YCwgcDogNSB9O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFwiWE5PUlwiOlxuICAgICAgICAgIHIgPSB7IHM6IGBcXFxcb3ZlcmxpbmV7JHtYT1IoKX19YCwgcDogNSB9O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlIFwiTk9UXCI6XG4gICAgICAgICAgciA9IHsgczogYFxcXFxvdmVybGluZXske2tpZHNbMF0uc319YCwgcDogNSB9O1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIHIgPSBraWRzWzBdO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoci5zLmxlbmd0aCA+IDJlMykgdGhyb3cgbmV3IEVycm9yKFwidG9vIGxvbmdcIik7XG4gICAgbWVtby5zZXQoeCwgcik7XG4gICAgcmV0dXJuIHI7XG4gIH07XG4gIHJldHVybiBnbyhzaWcpLnM7XG59XG5cbiIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9taW5pbWl6ZS5qc1xuaW1wb3J0IHsgbm0sIHJhd0xhdGV4IH0gZnJvbSBcIi4vbGF0ZXguanNcIjtcblxuZXhwb3J0IGNvbnN0IHBvcGNvdW50ID0gKHgpID0+IHtcbiAgbGV0IGsgPSAwO1xuICB3aGlsZSAoeCkge1xuICAgIGsgKz0geCAmIDE7XG4gICAgeCA+Pj49IDE7XG4gIH1cbiAgcmV0dXJuIGs7XG59O1xuXG5leHBvcnQgZnVuY3Rpb24gcHJpbWVJbXBsaWNhbnRzKG9uZXMpIHtcbiAgbGV0IGN1ciA9IG5ldyBNYXAob25lcy5tYXAoKG0pID0+IFttICsgXCI6MFwiLCB7IHY6IG0sIG1hc2s6IDAgfV0pKTtcbiAgY29uc3QgcHJpbWVzID0gW107XG4gIHdoaWxlIChjdXIuc2l6ZSkge1xuICAgIGNvbnN0IGdyb3VwcyA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgY3VyLnZhbHVlcygpKSB7XG4gICAgICBjb25zdCBrID0gdC5tYXNrICsgXCJ8XCIgKyBwb3Bjb3VudCh0LnYpO1xuICAgICAgaWYgKCFncm91cHMuaGFzKGspKSBncm91cHMuc2V0KGssIFtdKTtcbiAgICAgIGdyb3Vwcy5nZXQoaykucHVzaCh0KTtcbiAgICB9XG4gICAgY29uc3QgdXNlZCA9IG5ldyBTZXQoKSwgbmV4dCA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGNvbnN0IFtrLCBsaXN0XSBvZiBncm91cHMpIHtcbiAgICAgIGNvbnN0IFttYXNrLCBwXSA9IGsuc3BsaXQoXCJ8XCIpLm1hcChOdW1iZXIpO1xuICAgICAgY29uc3Qgb3RoZXIgPSBncm91cHMuZ2V0KG1hc2sgKyBcInxcIiArIChwICsgMSkpO1xuICAgICAgaWYgKCFvdGhlcikgY29udGludWU7XG4gICAgICBmb3IgKGNvbnN0IGEgb2YgbGlzdCkgZm9yIChjb25zdCBiIG9mIG90aGVyKSB7XG4gICAgICAgIGNvbnN0IGQgPSBhLnYgXiBiLnY7XG4gICAgICAgIGlmIChkICYmICEoZCAmIGQgLSAxKSkge1xuICAgICAgICAgIGNvbnN0IHQgPSB7IHY6IGEudiAmIGIudiwgbWFzazogYS5tYXNrIHwgZCB9O1xuICAgICAgICAgIG5leHQuc2V0KHQudiArIFwiOlwiICsgdC5tYXNrLCB0KTtcbiAgICAgICAgICB1c2VkLmFkZChhKTtcbiAgICAgICAgICB1c2VkLmFkZChiKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHQgb2YgY3VyLnZhbHVlcygpKSBpZiAoIXVzZWQuaGFzKHQpKSBwcmltZXMucHVzaCh0KTtcbiAgICBjdXIgPSBuZXh0O1xuICB9XG4gIHJldHVybiBwcmltZXM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjaG9vc2VDb3ZlcihwcmltZXMsIG9uZXMsIG52YXJzKSB7XG4gIGNvbnN0IE5PREVfTElNSVQgPSA2ZTQ7XG4gIGNvbnN0IGNvdmVycyA9IChwLCBtKSA9PiAobSAmIH5wLm1hc2spID09PSBwLnY7XG4gIGNvbnN0IGxpdHMgPSAocCkgPT4gbnZhcnMgLSBwb3Bjb3VudChwLm1hc2spO1xuICBjb25zdCBjb3N0ID0gKGxpc3QpID0+IFtsaXN0Lmxlbmd0aCwgbGlzdC5yZWR1Y2UoKGEsIHApID0+IGEgKyBsaXRzKHApLCAwKV07XG4gIGNvbnN0IGJldHRlciA9IChhLCBiKSA9PiBhWzBdICE9PSBiWzBdID8gYVswXSA8IGJbMF0gOiBhWzFdIDwgYlsxXTtcbiAgY29uc3QgYnlPcmRlciA9IChhLCBiKSA9PiBhLnYgLSBiLnYgfHwgYS5tYXNrIC0gYi5tYXNrO1xuICBjb25zdCBjaG9zZW4gPSBbXSwgbGVmdCA9IG5ldyBTZXQob25lcyk7XG4gIG9uZXMuZm9yRWFjaCgobSkgPT4ge1xuICAgIGNvbnN0IHBzID0gcHJpbWVzLmZpbHRlcigocCkgPT4gY292ZXJzKHAsIG0pKTtcbiAgICBpZiAocHMubGVuZ3RoID09PSAxICYmICFjaG9zZW4uaW5jbHVkZXMocHNbMF0pKSBjaG9zZW4ucHVzaChwc1swXSk7XG4gIH0pO1xuICBjaG9zZW4uZm9yRWFjaCgocCkgPT4gb25lcy5mb3JFYWNoKChtKSA9PiB7XG4gICAgaWYgKGNvdmVycyhwLCBtKSkgbGVmdC5kZWxldGUobSk7XG4gIH0pKTtcbiAgY29uc3QgcmVzdCA9IFsuLi5sZWZ0XTtcbiAgaWYgKCFyZXN0Lmxlbmd0aCkgcmV0dXJuIHsgY292ZXI6IGNob3Nlbi5zb3J0KGJ5T3JkZXIpLCBleGFjdDogdHJ1ZSB9O1xuICBjb25zdCBjYW5kID0gcHJpbWVzLmZpbHRlcigocCkgPT4gIWNob3Nlbi5pbmNsdWRlcyhwKSAmJiByZXN0LnNvbWUoKG0pID0+IGNvdmVycyhwLCBtKSkpO1xuICBjb25zdCBjb3ZlcmVycyA9IG5ldyBNYXAocmVzdC5tYXAoKG0pID0+IFttLCBjYW5kLmZpbHRlcigocCkgPT4gY292ZXJzKHAsIG0pKV0pKTtcbiAgbGV0IGJlc3RTZWwgPSBbXTtcbiAge1xuICAgIGNvbnN0IHVuYyA9IG5ldyBTZXQocmVzdCk7XG4gICAgd2hpbGUgKHVuYy5zaXplKSB7XG4gICAgICBsZXQgYnAgPSBudWxsLCBiYyA9IC0xO1xuICAgICAgY2FuZC5mb3JFYWNoKChwKSA9PiB7XG4gICAgICAgIGxldCBrID0gMDtcbiAgICAgICAgdW5jLmZvckVhY2goKG0pID0+IHtcbiAgICAgICAgICBpZiAoY292ZXJzKHAsIG0pKSBrKys7XG4gICAgICAgIH0pO1xuICAgICAgICBpZiAoayA+IGJjKSB7XG4gICAgICAgICAgYmMgPSBrO1xuICAgICAgICAgIGJwID0gcDtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBiZXN0U2VsLnB1c2goYnApO1xuICAgICAgWy4uLnVuY10uZm9yRWFjaCgobSkgPT4ge1xuICAgICAgICBpZiAoY292ZXJzKGJwLCBtKSkgdW5jLmRlbGV0ZShtKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuICBsZXQgYmVzdENvc3QgPSBjb3N0KGNob3Nlbi5jb25jYXQoYmVzdFNlbCkpO1xuICBsZXQgbm9kZXMgPSAwLCBleGFjdCA9IHRydWU7XG4gIGNvbnN0IHJlYyA9ICh1bmMsIHNlbCkgPT4ge1xuICAgIGlmICgrK25vZGVzID4gTk9ERV9MSU1JVCkge1xuICAgICAgZXhhY3QgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKCF1bmMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBjMiA9IGNvc3QoY2hvc2VuLmNvbmNhdChzZWwpKTtcbiAgICAgIGlmIChiZXR0ZXIoYzIsIGJlc3RDb3N0KSkge1xuICAgICAgICBiZXN0Q29zdCA9IGMyO1xuICAgICAgICBiZXN0U2VsID0gc2VsLnNsaWNlKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChjaG9zZW4ubGVuZ3RoICsgc2VsLmxlbmd0aCArIDEgPiBiZXN0Q29zdFswXSkgcmV0dXJuO1xuICAgIGxldCBwaWNrID0gdW5jWzBdLCBwYyA9IGNvdmVyZXJzLmdldChwaWNrKS5sZW5ndGg7XG4gICAgZm9yIChjb25zdCBtIG9mIHVuYykge1xuICAgICAgY29uc3QgayA9IGNvdmVyZXJzLmdldChtKS5sZW5ndGg7XG4gICAgICBpZiAoayA8IHBjKSB7XG4gICAgICAgIHBpY2sgPSBtO1xuICAgICAgICBwYyA9IGs7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IG9wdHMgPSBjb3ZlcmVycy5nZXQocGljaykuc2xpY2UoKS5zb3J0KChhLCBiKSA9PiB1bmMuZmlsdGVyKChtKSA9PiBjb3ZlcnMoYiwgbSkpLmxlbmd0aCAtIHVuYy5maWx0ZXIoKG0pID0+IGNvdmVycyhhLCBtKSkubGVuZ3RoKTtcbiAgICBmb3IgKGNvbnN0IHAgb2Ygb3B0cykge1xuICAgICAgc2VsLnB1c2gocCk7XG4gICAgICByZWModW5jLmZpbHRlcigobSkgPT4gIWNvdmVycyhwLCBtKSksIHNlbCk7XG4gICAgICBzZWwucG9wKCk7XG4gICAgICBpZiAobm9kZXMgPiBOT0RFX0xJTUlUKSByZXR1cm47XG4gICAgfVxuICB9O1xuICByZWMocmVzdCwgW10pO1xuICByZXR1cm4geyBjb3ZlcjogY2hvc2VuLmNvbmNhdChiZXN0U2VsKS5zb3J0KGJ5T3JkZXIpLCBleGFjdCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY292ZXJPZihhbGwsIG91dCwgdGFyZ2V0LCBkYyA9IG5ldyBTZXQoKSkge1xuICBjb25zdCBpZHggPSBbXTtcbiAgbGV0IGNvdW50MSA9IDA7XG4gIGFsbC5mb3JFYWNoKChyLCBpKSA9PiB7XG4gICAgaWYgKHJbb3V0XSkgY291bnQxKys7XG4gICAgaWYgKHJbb3V0XSA9PT0gKHRhcmdldCA9PT0gMCA/IDAgOiAxKSkgaWR4LnB1c2goaSk7XG4gIH0pO1xuICBpZiAoY291bnQxID09PSAwKSByZXR1cm4geyBjb25zdDogMCwgZXhhY3Q6IHRydWUgfTtcbiAgaWYgKGNvdW50MSA9PT0gYWxsLmxlbmd0aCkgcmV0dXJuIHsgY29uc3Q6IDEsIGV4YWN0OiB0cnVlIH07XG4gIFxuICBjb25zdCBudmFycyA9IE1hdGgucm91bmQoTWF0aC5sb2cyKGFsbC5sZW5ndGgpKTtcbiAgLy8gQWRkIGRvbid0IGNhcmVzIHRvIHRoZSBsaXN0IG9mIG9uZXMgdXNlZCBmb3IgcHJpbWUgaW1wbGljYW50c1xuICBjb25zdCBhbGxPbmVzID0gWy4uLmlkeCwgLi4uZGNdOyBcbiAgY29uc3QgeyBjb3ZlciwgZXhhY3QgfSA9IGNob29zZUNvdmVyKHByaW1lSW1wbGljYW50cyhhbGxPbmVzKSwgaWR4LCBudmFycyk7XG4gIHJldHVybiB7IG9uZXM6IGlkeCwgY292ZXIsIGV4YWN0IH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjdWJlTGl0ZXJhbHMoYywgY3ViZSkge1xuICBjb25zdCBuID0gYy5pbnB1dHMubGVuZ3RoLCBvdXQgPSBbXTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobmFtZSwgaykgPT4ge1xuICAgIGNvbnN0IGJpdCA9IDEgPDwgbiAtIDEgLSBrO1xuICAgIGlmICghKGN1YmUubWFzayAmIGJpdCkpIG91dC5wdXNoKHsgbmFtZSwgbmVnOiAhKGN1YmUudiAmIGJpdCkgfSk7XG4gIH0pO1xuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgY29uc3QgbGl0TGF0ZXggPSAobCkgPT4gbC5uZWcgPyBgXFxcXG92ZXJsaW5leyR7bm0obC5uYW1lKX19YCA6IG5tKGwubmFtZSk7XG5leHBvcnQgY29uc3QgY3ViZUxhdGV4ID0gKGMsIGN1YmUpID0+IGN1YmVMaXRlcmFscyhjLCBjdWJlKS5tYXAobGl0TGF0ZXgpLmpvaW4oXCIgXFxcXGNkb3QgXCIpO1xuZXhwb3J0IGNvbnN0IHNvcExhdGV4ID0gKGMsIGNvdikgPT4gY292LmNvbnN0ICE9PSB2b2lkIDAgPyBTdHJpbmcoY292LmNvbnN0KSA6IGNvdi5jb3Zlci5tYXAoKGNiKSA9PiBjdWJlTGF0ZXgoYywgY2IpKS5qb2luKFwiICsgXCIpO1xuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRFeHByZXNzaW9ucyhjLCBhbGwpIHtcbiAgcmV0dXJuIGMub3V0cHV0cy5tYXAoKG8pID0+IHtcbiAgICBsZXQgcmF3O1xuICAgIHRyeSB7XG4gICAgICByYXcgPSByYXdMYXRleChjLCBvKTtcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICByYXcgPSBudWxsO1xuICAgIH1cbiAgICBpZiAocmF3ICYmIHJhdy5sZW5ndGggPiA4MDApIHJhdyA9IG51bGw7XG4gICAgXG4gICAgbGV0IGNvdiA9IG51bGwsIG1pbiA9IG51bGw7XG4gICAgaWYgKGFsbCkge1xuICAgICAgY29uc3QgZGMgPSBuZXcgU2V0KCk7XG4gICAgICBhbGwuZm9yRWFjaCgociwgaSkgPT4geyBpZiAocltvXSA9PT0gLTEpIGRjLmFkZChpKTsgfSk7XG4gICAgICBcbiAgICAgIGNvdiA9IGNvdmVyT2YoYWxsLCBvLCAxLCBkYyk7XG4gICAgICBtaW4gPSBzb3BMYXRleChjLCBjb3YpO1xuICAgIH1cbiAgICByZXR1cm4geyBuYW1lOiBvLCByYXcsIG1pbiwgY292IH07XG4gIH0pO1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvY29yZS9zeW50aGVzaXplLmpzXG5pbXBvcnQgeyBNQVhfR0FURV9GQU5JTiB9IGZyb20gXCIuL2NvbnN0YW50cy5qc1wiO1xuaW1wb3J0IHsgQkFTRSB9IGZyb20gXCIuL2dhdGVzLmpzXCI7XG5pbXBvcnQgeyBjb3Zlck9mLCBjdWJlTGl0ZXJhbHMgfSBmcm9tIFwiLi9taW5pbWl6ZS5qc1wiO1xuaW1wb3J0IHsgYXNzZW1ibGUgfSBmcm9tIFwiLi9wYXJzZXIuanNcIjtcbmV4cG9ydCBjb25zdCBNRVRIT0RfTEFCRUwgPSB7XG4gIHN0cnVjdHVyYWw6IFwiU3RydWN0dXJhbCAocmV3cml0ZXMgeW91ciBhY3R1YWwgY2lyY3VpdClcIixcbiAgYmVzdDogXCJCZXN0IG9mIGFsbCBtZXRob2RzXCIsXG4gIHNvcDogXCJBTkQtT1IgKHN1bSBvZiBwcm9kdWN0cylcIixcbiAgcG9zOiBcIk9SLUFORCAocHJvZHVjdCBvZiBzdW1zKVwiLFxuICBuYW5kOiBcIk5BTkQtTkFORFwiLFxuICBub3I6IFwiTk9SLU5PUlwiXG59O1xuZXhwb3J0IGZ1bmN0aW9uIHN5bnRoZXNpemUoYywgYWxsLCBtZXRob2QpIHtcbiAgY29uc3QgbmFtZXMgPSAvKiBAX19QVVJFX18gKi8gbmV3IFNldChbLi4uYy5pbnB1dHMsIC4uLmMuZ2F0ZXMubWFwKChnKSA9PiBnLm91dCldKTtcbiAgY29uc3QgZ2Vuc3ltID0gKGJhc2UsIG51bWJlcmVkKSA9PiB7XG4gICAgaWYgKCFudW1iZXJlZCAmJiAhbmFtZXMuaGFzKGJhc2UpKSB7XG4gICAgICBuYW1lcy5hZGQoYmFzZSk7XG4gICAgICByZXR1cm4gYmFzZTtcbiAgICB9XG4gICAgbGV0IGsgPSBudW1iZXJlZCA/IDEgOiAyLCBubWU7XG4gICAgZG8ge1xuICAgICAgbm1lID0gYmFzZSArIGsrKztcbiAgICB9IHdoaWxlIChuYW1lcy5oYXMobm1lKSk7XG4gICAgbmFtZXMuYWRkKG5tZSk7XG4gICAgcmV0dXJuIG5tZTtcbiAgfTtcbiAgY29uc3QgZ2F0ZXMgPSBbXSwgY2FjaGUgPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpLCBub3RzID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXAoKSwgY29uc3RzID0ge307XG4gIGNvbnN0IGFkZEdhdGUgPSAodHlwZSwgaW5zLCBvdXQpID0+IHtcbiAgICBnYXRlcy5wdXNoKHsgdHlwZSwgaW5zLCBvdXQsIGxpbmU6IDAgfSk7XG4gICAgcmV0dXJuIG91dDtcbiAgfTtcbiAgY29uc3Qgc2hhcmVkID0gKHR5cGUsIGlucywgcHJlZml4KSA9PiB7XG4gICAgY29uc3Qga2V5ID0gdHlwZSArIFwifFwiICsgaW5zLmpvaW4oXCIsXCIpO1xuICAgIGlmICghY2FjaGUuaGFzKGtleSkpIGNhY2hlLnNldChrZXksIGFkZEdhdGUodHlwZSwgaW5zLCBnZW5zeW0ocHJlZml4LCB0cnVlKSkpO1xuICAgIHJldHVybiBjYWNoZS5nZXQoa2V5KTtcbiAgfTtcbiAgY29uc3Qgbm90T2YgPSAobmFtZSkgPT4ge1xuICAgIGlmICghbm90cy5oYXMobmFtZSkpIG5vdHMuc2V0KG5hbWUsIGFkZEdhdGUoXCJOT1RcIiwgW25hbWVdLCBnZW5zeW0obmFtZSArIFwiX25cIikpKTtcbiAgICByZXR1cm4gbm90cy5nZXQobmFtZSk7XG4gIH07XG4gIGNvbnN0IGxpdCA9IChsKSA9PiBsLm5lZyA/IG5vdE9mKGwubmFtZSkgOiBsLm5hbWU7XG4gIGNvbnN0IGNvbXAgPSAobCkgPT4gKHsgbmFtZTogbC5uYW1lLCBuZWc6ICFsLm5lZyB9KTtcbiAgY29uc3QgYnVpbGQgPSAodHlwZSwgaW5zLCBwcmVmaXgsIG91dCkgPT4ge1xuICAgIGNvbnN0IGJhc2UgPSBCQVNFW3R5cGVdO1xuICAgIGxldCBjdXIgPSBpbnM7XG4gICAgd2hpbGUgKGN1ci5sZW5ndGggPiBNQVhfR0FURV9GQU5JTikge1xuICAgICAgY29uc3QgbmV4dCA9IFtdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjdXIubGVuZ3RoOyBpICs9IE1BWF9HQVRFX0ZBTklOKSB7XG4gICAgICAgIGNvbnN0IGNodW5rID0gY3VyLnNsaWNlKGksIGkgKyBNQVhfR0FURV9GQU5JTik7XG4gICAgICAgIG5leHQucHVzaChjaHVuay5sZW5ndGggPT09IDEgPyBjaHVua1swXSA6IHNoYXJlZChiYXNlLCBjaHVuaywgXCJ0XCIpKTtcbiAgICAgIH1cbiAgICAgIGN1ciA9IG5leHQ7XG4gICAgfVxuICAgIHJldHVybiBvdXQgPyBhZGRHYXRlKHR5cGUsIGN1ciwgb3V0KSA6IHNoYXJlZCh0eXBlLCBjdXIsIHByZWZpeCk7XG4gIH07XG4gIGNvbnN0IHNpbmdsZSA9ICh0eXBlLCBMLCBvdXQpID0+IHtcbiAgICBpZiAoTC5sZW5ndGggPT09IDEpIGFkZEdhdGUoTFswXS5uZWcgPyBcIk5PVFwiIDogXCJCVUZcIiwgW0xbMF0ubmFtZV0sIG91dCk7XG4gICAgZWxzZSBidWlsZCh0eXBlLCBMLm1hcChsaXQpLCBcIlwiLCBvdXQpO1xuICB9O1xuICBjb25zdCBkdWFsID0gbWV0aG9kID09PSBcInBvc1wiIHx8IG1ldGhvZCA9PT0gXCJub3JcIjtcbiAgYy5vdXRwdXRzLmZvckVhY2goKG8pID0+IHtcbiAgICBjb25zdCBjb3YgPSBjb3Zlck9mKGFsbCwgbywgZHVhbCA/IDAgOiAxKTtcbiAgICBpZiAoY292LmNvbnN0ICE9PSB2b2lkIDApIHtcbiAgICAgIGNvbnN0c1tvXSA9IGNvdi5jb25zdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY3ViZXMgPSBjb3YuY292ZXI7XG4gICAgY29uc3QgbGl0cyA9IChjYikgPT4gZHVhbCA/IGN1YmVMaXRlcmFscyhjLCBjYikubWFwKGNvbXApIDogY3ViZUxpdGVyYWxzKGMsIGNiKTtcbiAgICBpZiAoY3ViZXMubGVuZ3RoID09PSAxKSB7XG4gICAgICBzaW5nbGUoZHVhbCA/IFwiT1JcIiA6IFwiQU5EXCIsIGxpdHMoY3ViZXNbMF0pLCBvKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKG1ldGhvZCA9PT0gXCJzb3BcIikge1xuICAgICAgYnVpbGQoXCJPUlwiLCBjdWJlcy5tYXAoKGNiKSA9PiB7XG4gICAgICAgIGNvbnN0IEwgPSBsaXRzKGNiKTtcbiAgICAgICAgcmV0dXJuIEwubGVuZ3RoID09PSAxID8gbGl0KExbMF0pIDogYnVpbGQoXCJBTkRcIiwgTC5tYXAobGl0KSwgXCJwXCIpO1xuICAgICAgfSksIFwiXCIsIG8pO1xuICAgIH0gZWxzZSBpZiAobWV0aG9kID09PSBcIm5hbmRcIikge1xuICAgICAgYnVpbGQoXCJOQU5EXCIsIGN1YmVzLm1hcCgoY2IpID0+IHtcbiAgICAgICAgY29uc3QgTCA9IGxpdHMoY2IpO1xuICAgICAgICByZXR1cm4gTC5sZW5ndGggPT09IDEgPyBMWzBdLm5lZyA/IExbMF0ubmFtZSA6IG5vdE9mKExbMF0ubmFtZSkgOiBidWlsZChcIk5BTkRcIiwgTC5tYXAobGl0KSwgXCJwXCIpO1xuICAgICAgfSksIFwiXCIsIG8pO1xuICAgIH0gZWxzZSBpZiAobWV0aG9kID09PSBcInBvc1wiKSB7XG4gICAgICBidWlsZChcIkFORFwiLCBjdWJlcy5tYXAoKGNiKSA9PiB7XG4gICAgICAgIGNvbnN0IEwgPSBsaXRzKGNiKTtcbiAgICAgICAgcmV0dXJuIEwubGVuZ3RoID09PSAxID8gbGl0KExbMF0pIDogYnVpbGQoXCJPUlwiLCBMLm1hcChsaXQpLCBcInNcIik7XG4gICAgICB9KSwgXCJcIiwgbyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGJ1aWxkKFwiTk9SXCIsIGN1YmVzLm1hcCgoY2IpID0+IHtcbiAgICAgICAgY29uc3QgTCA9IGxpdHMoY2IpO1xuICAgICAgICByZXR1cm4gTC5sZW5ndGggPT09IDEgPyBMWzBdLm5lZyA/IExbMF0ubmFtZSA6IG5vdE9mKExbMF0ubmFtZSkgOiBidWlsZChcIk5PUlwiLCBMLm1hcChsaXQpLCBcInNcIik7XG4gICAgICB9KSwgXCJcIiwgbyk7XG4gICAgfVxuICB9KTtcbiAgcmV0dXJuIHsgY2lyY3VpdDogZ2F0ZXMubGVuZ3RoID8gYXNzZW1ibGUoZ2F0ZXMsIGMuaW5wdXRzKSA6IG51bGwsIGNvbnN0cyB9O1xufVxuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3NldHRpbmdzL3Byb3ZpZGVycy5qc1xuZXhwb3J0IGNvbnN0IFBST1ZJREVSUyA9IHtcbiAgbG9jYWw6IHsgbmFtZTogXCJMb2NhbCByZWNvZ25pemVyIChvZmZsaW5lLCBJbWFnZSBJbXBvcnQgZXh0ZW5zaW9uKVwiIH0sXG4gIGNsYXVkZTogeyBuYW1lOiBcIkNsYXVkZSAoQW50aHJvcGljKVwiLCBrZXlIaW50OiBcInNrLWFudC1cXHUyMDI2XCIsIG1vZGVsSGludDogXCJtb2RlbCBuYW1lXCIgfSxcbiAgZ2VtaW5pOiB7IG5hbWU6IFwiR2VtaW5pIChHb29nbGUpXCIsIGtleUhpbnQ6IFwiQUl6YVxcdTIwMjZcIiwgbW9kZWxIaW50OiBcIm1vZGVsIG5hbWVcIiB9LFxuICBncm9rOiB7IG5hbWU6IFwiR3JvayAoeEFJKVwiLCBrZXlIaW50OiBcInhhaS1cXHUyMDI2XCIsIG1vZGVsSGludDogXCJtb2RlbCBuYW1lXCIgfSxcbiAgZGVlcHNlZWs6IHsgbmFtZTogXCJEZWVwU2Vla1wiLCBrZXlIaW50OiBcInNrLVxcdTIwMjZcIiwgbW9kZWxIaW50OiBcIm1vZGVsIG5hbWVcIiB9LFxuICBvcGVucm91dGVyOiB7IG5hbWU6IFwiT3BlblJvdXRlclwiLCBrZXlIaW50OiBcInNrLW9yLVxcdTIwMjZcIiwgbW9kZWxIaW50OiBcInByb3ZpZGVyL21vZGVsXCIgfVxufTtcbmV4cG9ydCBjb25zdCBJTVBPUlRfRVhURU5TSU9OX0lEID0gXCJsb2dpYy1ncmFwaC1pbXBvcnRcIjtcblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy90ZW1wbGF0ZXMuanNcbmltcG9ydCAqIGFzIGltcG9ydF9vYnNpZGlhbjIgZnJvbSBcIm9ic2lkaWFuXCI7XG5leHBvcnQgY29uc3QgVEVNUExBVEVTID0gW1xuICB7IG5hbWU6IFwiQmxhbmsgKHR3by1pbnB1dCBBTkQpXCIsIGNvZGU6IFwiKGEsYikgQU5EICh5KVwiIH0sXG4gIHsgbmFtZTogXCJIYWxmIGFkZGVyXCIsIGNvZGU6IFwiKGEsYikgWE9SIChzdW0pXFxuKGEsYikgQU5EIChjYXJyeSlcIiB9LFxuICB7IG5hbWU6IFwiRnVsbCBhZGRlclwiLCBjb2RlOiBcIihhLGIpIFhPUiAodClcXG4odCxjaW4pIFhPUiAoc3VtKVxcbihhLGIpIEFORCAoeClcXG4odCxjaW4pIEFORCAoeilcXG4oeCx6KSBPUiAoY291dClcIiB9LFxuICB7IG5hbWU6IFwiMi10by0xIG11bHRpcGxleGVyXCIsIGNvZGU6IFwiKHMpIE5PVCAobnMpXFxuKGEsbnMpIEFORCAoeClcXG4oYixzKSBBTkQgKHopXFxuKHgseikgT1IgKHkpXCIgfSxcbiAgeyBuYW1lOiBcIjItdG8tNCBkZWNvZGVyXCIsIGNvZGU6IFwiKGEpIE5PVCAobmEpXFxuKGIpIE5PVCAobmIpXFxuKG5hLG5iKSBBTkQgKHkwKVxcbihuYSxiKSBBTkQgKHkxKVxcbihhLG5iKSBBTkQgKHkyKVxcbihhLGIpIEFORCAoeTMpXCIgfSxcbiAgeyBuYW1lOiBcIjMtaW5wdXQgbWFqb3JpdHlcIiwgY29kZTogXCIoYSxiKSBBTkQgKHgpXFxuKGIsYykgQU5EICh5KVxcbihhLGMpIEFORCAoeilcXG4oeCx5LHopIE9SIChtYWopXCIgfSxcbiAgeyBuYW1lOiBcIjQtYml0IHBhcml0eSAoWE9SIHRyZWUpXCIsIGNvZGU6IFwiKGEsYikgWE9SIChwMSlcXG4oYyxkKSBYT1IgKHAyKVxcbihwMSxwMikgWE9SIChwYXJpdHkpXCIgfSxcbiAgeyBuYW1lOiBcIlhPUiBmcm9tIE5BTkQgZ2F0ZXNcIiwgY29kZTogXCIoYSxiKSBOQU5EIChuMSlcXG4oYSxuMSkgTkFORCAobjIpXFxuKGIsbjEpIE5BTkQgKG4zKVxcbihuMixuMykgTkFORCAoeSlcIiB9XG5dO1xuZXhwb3J0IGNvbnN0IGZlbmNlID0gKGNvZGUpID0+IFwiYGBgbG9naWNcXG5cIiArIGNvZGUgKyBcIlxcbmBgYFxcblwiO1xuZXhwb3J0IGNvbnN0IFRlbXBsYXRlTW9kYWwgPSBjbGFzcyBleHRlbmRzIGltcG9ydF9vYnNpZGlhbjIuRnV6enlTdWdnZXN0TW9kYWwge1xuICBjb25zdHJ1Y3RvcihhcHAsIG9uUGljaykge1xuICAgIHN1cGVyKGFwcCk7XG4gICAgdGhpcy5vblBpY2sgPSBvblBpY2s7XG4gICAgdGhpcy5zZXRQbGFjZWhvbGRlcihcIkNob29zZSBhIGNpcmN1aXQgdGVtcGxhdGVcXHUyMDI2XCIpO1xuICB9XG4gIGdldEl0ZW1zKCkge1xuICAgIHJldHVybiBURU1QTEFURVM7XG4gIH1cbiAgZ2V0SXRlbVRleHQodCkge1xuICAgIHJldHVybiB0Lm5hbWU7XG4gIH1cbiAgb25DaG9vc2VJdGVtKHQpIHtcbiAgICB0aGlzLm9uUGljayh0KTtcbiAgfVxufTtcblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9ibG9jay5qc1xuaW1wb3J0IHsgZmluaXNoUmVuZGVyTWF0aCB9IGZyb20gXCJvYnNpZGlhblwiO1xuaW1wb3J0IHsgQU5BTFlTSVNfTUFYX0lOUFVUUyB9IGZyb20gXCIuLi9jb3JlL2NvbnN0YW50cy5qc1wiO1xuaW1wb3J0IHsgcGFyc2UgfSBmcm9tIFwiLi4vY29yZS9wYXJzZXIuanNcIjtcbmltcG9ydCB7IHRydXRoVGFibGUgfSBmcm9tIFwiLi4vY29yZS9zaW0uanNcIjtcbmltcG9ydCB7IGJ1aWxkRXhwcmVzc2lvbnMgfSBmcm9tIFwiLi4vY29yZS9taW5pbWl6ZS5qc1wiO1xuaW1wb3J0IHsgbm0gfSBmcm9tIFwiLi4vY29yZS9sYXRleC5qc1wiO1xuaW1wb3J0IHsgcGFyc2VTcGFjaW5nIH0gZnJvbSBcIi4uL3NldHRpbmdzL3NldHRpbmdzLmpzXCI7XG5pbXBvcnQgeyByZWR1Y2VDaXJjdWl0IH0gZnJvbSBcIi4uL2NvcmUvcmVkdWNlLmpzXCI7XG5pbXBvcnQgeyBNRVRIT0RfTEFCRUwgfSBmcm9tIFwiLi4vY29yZS9zeW50aGVzaXplLmpzXCI7XG5pbXBvcnQgeyBoLCBtYXRoIH0gZnJvbSBcIi4vZG9tLmpzXCI7XG5pbXBvcnQgeyByZW5kZXJIZWxwIH0gZnJvbSBcIi4vaGVscC5qc1wiO1xuaW1wb3J0IHsgY3JlYXRlRGlhZ3JhbSB9IGZyb20gXCIuL2RpYWdyYW0uanNcIjtcbmltcG9ydCB7IGNyZWF0ZVRpbWluZyB9IGZyb20gXCIuL3RpbWluZy5qc1wiO1xuaW1wb3J0IHsgcmVuZGVyVGFibGUsIHRhYmxlVG9NYXJrZG93biB9IGZyb20gXCIuL3RhYmxlLmpzXCI7XG5pbXBvcnQgeyByZW5kZXJLbWFwcyB9IGZyb20gXCIuL2ttYXAuanNcIjtcbmltcG9ydCB7IGNvcHksIHRvTGF0ZXhTb3VyY2UsIHRvTWVybWFpZCB9IGZyb20gXCIuL2NvcHkuanNcIjtcbmltcG9ydCB7IHQgfSBmcm9tIFwiLi4vaTE4bi5qc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyQmxvY2soc3JjLCBlbCwgcGx1Z2luKSB7XG4gIGNvbnN0IFMgPSBwbHVnaW4uc2V0dGluZ3MsIGFwcCA9IHBsdWdpbi5hcHA7XG4gIGNvbnN0IHdyYXAgPSBoKFwiZGl2XCIsIFwibGctd3JhcFwiLCBlbCk7XG4gIGxldCBjO1xuICB0cnkge1xuICAgIGMgPSBwYXJzZShzcmMsIHsgbWF4SW5wdXRzOiBTLm1heElucHV0cywgbWF4R2F0ZXM6IFMubWF4R2F0ZXMsIG1heE11eElucHV0czogUy5tYXhNdXhJbnB1dHMgfSk7XG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBoKFwiZGl2XCIsIFwibGctZXJyb3JcIiwgd3JhcCwgZS5tZXNzYWdlKTtcbiAgICByZXR1cm4geyBkaXNwb3NlKCkge30gfTtcbiAgfVxuICBcbiAgY29uc3QgTyA9IGMub3B0cztcbiAgaWYgKE8uaGVscCkgcmVuZGVySGVscCh3cmFwLCBwbHVnaW4pO1xuICBpZiAoYy5lbXB0eSkgcmV0dXJuIHsgZGlzcG9zZSgpIHt9IH07XG4gIFxuICBjb25zdCBwYXJ0ID0gKG5hbWUsIGRlZikgPT4gTy5oaWRlLmhhcyhuYW1lKSA/IGZhbHNlIDogTy5zaG93LmhhcyhuYW1lKSA/IHRydWUgOiBkZWY7XG4gIGNvbnN0IGFuYWx5emFibGUgPSBjLmlucHV0cy5sZW5ndGggPD0gQU5BTFlTSVNfTUFYX0lOUFVUUztcbiAgY29uc3QgYWxsID0gYW5hbHl6YWJsZSA/IHRydXRoVGFibGUoYykgOiBudWxsO1xuICBjb25zdCBleHBycyA9IGJ1aWxkRXhwcmVzc2lvbnMoYywgYWxsKTtcbiAgY29uc3QgYnViYmxlcyA9IE8uYnViYmxlcyAhPT0gbnVsbCA/IE8uYnViYmxlcyA6IFMuYnViYmxlUHVzaGluZztcbiAgY29uc3QgbWV0aG9kID0gTy5zaW1wbGlmeSAhPT0gbnVsbCA/IE8uc2ltcGxpZnkgPT09IFwib2ZmXCIgPyBudWxsIDogTy5zaW1wbGlmeSA6IFMuZXhwU2ltcGxpZnkgPyBTLnNpbXBsaWZ5TWV0aG9kIDogbnVsbDtcbiAgY29uc3QgY29tcGFjdCA9IE8uY29tcGFjdCAhPT0gbnVsbCA/IE8uY29tcGFjdCA6IFMuY29sbGFwc2VEb250Q2FyZTtcbiAgY29uc3QgdmlldyA9IE8udGltaW5nIHx8IFMudGltaW5nVmlldztcbiAgbGV0IGRlbGF5U2VjID0gTy5kZWxheSAhPT0gbnVsbCA/IE8uZGVsYXkgOiBTLmRlbGF5RW5hYmxlZCA/IFMuZGVsYXlTZWNvbmRzIDogMDtcbiAgaWYgKE8udGltaW5nICYmIGRlbGF5U2VjID09PSAwKSBkZWxheVNlYyA9IDE7XG4gIGNvbnN0IGdldERlbGF5ID0gKCkgPT4gZGVsYXlTZWMgPCAwID8gTWF0aC5yYW5kb20oKSAqIDUgOiBkZWxheVNlYztcbiAgY29uc3Qgc2hvd0dyYXBoID0gZGVsYXlTZWMgIT09IDAgJiYgKHZpZXcgPT09IFwiZ3JhcGhcIiB8fCB2aWV3ID09PSBcImJvdGhcIikgJiYgcGFydChcInRpbWluZ1wiLCB0cnVlKTtcbiAgY29uc3QgYW5pbSA9IGRlbGF5U2VjICE9PSAwICYmICh2aWV3ID09PSBcImFuaW1hdGlvblwiIHx8IHZpZXcgPT09IFwiYm90aFwiKTtcbiAgY29uc3QgaHNwYWNpbmcgPSBwYXJzZVNwYWNpbmcoUy5oU3BhY2luZykgfHwgeyBweDogOTAgfTtcbiAgXG4gIGNvbnN0IGlucHV0U3RhdGUgPSB7fTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4geyBpbnB1dFN0YXRlW25dID0gMDsgfSk7XG4gIFxuICBjb25zdCBkaWFncmFtcyA9IFtdO1xuICBsZXQgbWFpbkRpYWdyYW0gPSBudWxsLCB0aW1pbmcgPSBudWxsLCB0YWJsZSA9IG51bGwsIGttYXBzID0gbnVsbDtcbiAgXG4gIGZ1bmN0aW9uIGhpZ2hsaWdodCgpIHtcbiAgICBjb25zdCBpZHggPSBjLmlucHV0cy5yZWR1Y2UoKGEsIG4pID0+IGEgKiAyICsgKGlucHV0U3RhdGVbbl0gPyAxIDogMCksIDApO1xuICAgIGlmICh0YWJsZSkgdGFibGUubWFya0FjdGl2ZShpZHgpO1xuICAgIGlmIChrbWFwcykga21hcHMubWFya0FjdGl2ZShpZHgpO1xuICB9XG4gIFxuICBmdW5jdGlvbiBzZXRJbnB1dHMocGF0Y2gpIHtcbiAgICBpZiAodGltaW5nICYmIG1haW5EaWFncmFtICYmIG1haW5EaWFncmFtLnNpbS5wZW5kaW5nKCkgPT09IDApIHRpbWluZy5iZWdpbihtYWluRGlhZ3JhbS5zaW0udmFscyk7XG4gICAgT2JqZWN0LmFzc2lnbihpbnB1dFN0YXRlLCBwYXRjaCk7XG4gICAgZGlhZ3JhbXMuZm9yRWFjaCgoZCkgPT4gZC5zaW0uc2V0SW5wdXRzKHBhdGNoKSk7XG4gICAgaGlnaGxpZ2h0KCk7XG4gIH1cbiAgXG4gIGNvbnN0IHRvZ2dsZSA9IChuKSA9PiB7XG4gICAgY29uc3QgY3VycmVudFZhbCA9IG1haW5EaWFncmFtID8gbWFpbkRpYWdyYW0uc2ltLnZhbHNbbl0gOiBpbnB1dFN0YXRlW25dO1xuICAgIHNldElucHV0cyh7IFtuXTogY3VycmVudFZhbCA/IDAgOiAxIH0pO1xuICB9O1xuICBcbiAgY29uc3QgcGlja0luZGV4ID0gKG0pID0+IHtcbiAgICBjb25zdCBwYXRjaCA9IHt9O1xuICAgIGMuaW5wdXRzLmZvckVhY2goKG4sIGspID0+IHsgcGF0Y2hbbl0gPSBtID4+IGMuaW5wdXRzLmxlbmd0aCAtIDEgLSBrICYgMTsgfSk7XG4gICAgc2V0SW5wdXRzKHBhdGNoKTtcbiAgfTtcbiAgXG4gIGNvbnN0IGJhc2UgPSB7IGFwcCwgaHNwYWNpbmcsIHZnYXA6IFMudlNwYWNpbmcsIGJ1YmJsZXMsIGFuaW0sIGdldERlbGF5LCBvblRvZ2dsZTogdG9nZ2xlIH07XG4gIFxuICBpZiAocGFydChcImRpYWdyYW1cIiwgdHJ1ZSkpIHtcbiAgICBjb25zdCBob2xkZXIgPSBoKFwiZGl2XCIsIFwiXCIsIHdyYXApO1xuICAgIG1haW5EaWFncmFtID0gY3JlYXRlRGlhZ3JhbShjLCBob2xkZXIsIE9iamVjdC5hc3NpZ24oe30sIGJhc2UsIHtcbiAgICAgIHRpdGxlOiB0KCd1aV9jaXJjdWl0JyksXG4gICAgICBleHBvcnROYW1lOiBcImNpcmN1aXRcIixcbiAgICAgIG9uQ2hhbmdlOiAoc2lnLCB2KSA9PiB7IGlmICh0aW1pbmcpIHRpbWluZy5yZWNvcmQoc2lnLCB2KTsgfVxuICAgIH0pKTtcbiAgICBpZiAoc2hvd0dyYXBoKSB7XG4gICAgICBjb25zdCBraW5kcyA9IHt9O1xuICAgICAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4geyBraW5kc1tuXSA9IFwiaW5cIjsgfSk7XG4gICAgICBjLm91dHB1dHMuZm9yRWFjaCgobikgPT4geyBraW5kc1tuXSA9IFwib3V0XCI7IH0pO1xuICAgICAgdGltaW5nID0gY3JlYXRlVGltaW5nKGhvbGRlciwgWy4uLmMuaW5wdXRzLCAuLi5jLm1pZGRsZXMsIC4uLmMub3V0cHV0c10sIGtpbmRzLCBhcHApO1xuICAgICAgdGltaW5nLnNldExhc3RWYWxzKCgpID0+IG1haW5EaWFncmFtLnNpbS52YWxzKTtcbiAgICAgIHRpbWluZy5iZWdpbihtYWluRGlhZ3JhbS5zaW0udmFscyk7XG4gICAgfVxuICAgIGRpYWdyYW1zLnB1c2gobWFpbkRpYWdyYW0pO1xuICB9XG4gIFxuICBpZiAobWV0aG9kICYmIHBhcnQoXCJkaWFncmFtXCIsIHRydWUpKSB7XG4gICAgaWYgKCFhbmFseXphYmxlICYmIG1ldGhvZCAhPT0gXCJzdHJ1Y3R1cmFsXCIpIHtcbiAgICAgIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIHdyYXAsIGBcIiR7bWV0aG9kfVwiIG5lZWRzIGF0IG1vc3QgJHtBTkFMWVNJU19NQVhfSU5QVVRTfSBpbnB1dHMuYCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxldCByID0gbnVsbDtcbiAgICAgIHRyeSB7XG4gICAgICAgIHIgPSByZWR1Y2VDaXJjdWl0KGMsIGFsbCwgbWV0aG9kKTtcbiAgICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgd3JhcCwgXCJSZWR1Y3Rpb24gZmFpbGVkOiBcIiArIGUubWVzc2FnZSk7XG4gICAgICB9XG4gICAgICBpZiAocikge1xuICAgICAgICBjb25zdCBjaG9zZW4gPSBtZXRob2QgPT09IFwiYmVzdFwiID8gYCAoJHtyLm1ldGhvZH0pYCA6IFwiXCI7XG4gICAgICAgIE9iamVjdC5rZXlzKHIuY29uc3RzKS5mb3JFYWNoKChvKSA9PiBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCB3cmFwLCBgJHtvfSByZWR1Y2VzIHRvIHRoZSBjb25zdGFudCAke3IuY29uc3RzW29dfWApKTtcbiAgICAgICAgXG4gICAgICAgIGlmIChyLnZlcmlmaWVkID09PSBcIkZBSUxFRFwiKSB7XG4gICAgICAgICAgaChcImRpdlwiLCBcImxnLWVycm9yXCIsIHdyYXAsIFwiVGhlIHJlZHVjZWQgY2lyY3VpdCBkaWQgbm90IG1hdGNoIHRoZSBvcmlnaW5hbCwgc28gaXQgaXMgbm90IHNob3duLiBQbGVhc2UgcmVwb3J0IHRoaXMgY2lyY3VpdC5cIik7XG4gICAgICAgIH0gZWxzZSBpZiAoci5jaXJjdWl0ICYmICEoci5tZXRob2QgPT09IFwic3RydWN0dXJhbFwiICYmIHIuYWZ0ZXIuZ2F0ZXMgPj0gci5iZWZvcmUuZ2F0ZXMpKSB7XG4gICAgICAgICAgY29uc3QgY2hlY2sgPSByLnZlcmlmaWVkID09PSBcImV4YWN0XCIgPyBcImNoZWNrZWQgb24gYWxsIGlucHV0c1wiIDogXCJjaGVja2VkIG9uIDQwOTYgcmFuZG9tIGlucHV0c1wiO1xuICAgICAgICAgIFxuICAgICAgICAgIGlmIChyLmNpcmN1aXQubG9nICYmIHIuY2lyY3VpdC5sb2cubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgY29uc3QgbG9nQm94ID0gaChcImRldGFpbHNcIiwgXCJcIiwgd3JhcCk7XG4gICAgICAgICAgICBsb2dCb3guc3R5bGUubWFyZ2luID0gXCIxZW0gMFwiO1xuICAgICAgICAgICAgbG9nQm94LnN0eWxlLnBhZGRpbmcgPSBcIjhweCAxMnB4XCI7XG4gICAgICAgICAgICBsb2dCb3guc3R5bGUuYmFja2dyb3VuZENvbG9yID0gXCJ2YXIoLS1iYWNrZ3JvdW5kLXNlY29uZGFyeSlcIjtcbiAgICAgICAgICAgIGxvZ0JveC5zdHlsZS5ib3JkZXJSYWRpdXMgPSBcIjZweFwiO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICBjb25zdCBzdW1tYXJ5ID0gaChcInN1bW1hcnlcIiwgXCJcIiwgbG9nQm94LCB0KCd1aV9zdGVwcycpKTtcbiAgICAgICAgICAgIHN1bW1hcnkuc3R5bGUuY3Vyc29yID0gXCJwb2ludGVyXCI7XG4gICAgICAgICAgICBzdW1tYXJ5LnN0eWxlLmZvbnRXZWlnaHQgPSBcIjYwMFwiO1xuICAgICAgICAgICAgc3VtbWFyeS5zdHlsZS5jb2xvciA9IFwidmFyKC0tdGV4dC1hY2NlbnQpXCI7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIGNvbnN0IGxvZ0xpc3QgPSBoKFwidWxcIiwgXCJcIiwgbG9nQm94KTtcbiAgICAgICAgICAgIGxvZ0xpc3Quc3R5bGUubWFyZ2luVG9wID0gXCI4cHhcIjtcbiAgICAgICAgICAgIGxvZ0xpc3Quc3R5bGUucGFkZGluZ0xlZnQgPSBcIjIwcHhcIjtcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgci5jaXJjdWl0LmxvZy5mb3JFYWNoKHN0ZXAgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBsaSA9IGgoXCJsaVwiLCBcIlwiLCBsb2dMaXN0KTtcbiAgICAgICAgICAgICAgbGkuaW5uZXJIVE1MID0gc3RlcDtcbiAgICAgICAgICAgICAgbGkuc3R5bGUubWFyZ2luQm90dG9tID0gXCI0cHhcIjtcbiAgICAgICAgICAgICAgbGkuc3R5bGUuZm9udFNpemUgPSBcIjAuOWVtXCI7XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBkaWFncmFtcy5wdXNoKGNyZWF0ZURpYWdyYW0oci5jaXJjdWl0LCB3cmFwLCBPYmplY3QuYXNzaWduKHt9LCBiYXNlLCB7XG4gICAgICAgICAgICB0aXRsZTogYCR7dCgndWlfcmVkdWNlZCcpfSwgJHtNRVRIT0RfTEFCRUxbci5tZXRob2RdfSR7Y2hvc2VufTogJHtyLmJlZm9yZS5nYXRlc30gdG8gJHtyLmFmdGVyLmdhdGVzfSBnYXRlcyAoJHtjaGVja30pYCxcbiAgICAgICAgICAgIGV4cG9ydE5hbWU6IFwiY2lyY3VpdC1yZWR1Y2VkXCJcbiAgICAgICAgICB9KSkpO1xuICAgICAgICAgIGlmIChyLmFmdGVyLmdhdGVzID4gci5iZWZvcmUuZ2F0ZXMpIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIHdyYXAsICdUaGlzIGZvcm0gaGFzIG1vcmUgZ2F0ZXMgdGhhbiB5b3VyIGNpcmN1aXQuIFRyeSBcInN0cnVjdHVyYWxcIiBvciBcImJlc3RcIi4nKTtcbiAgICAgICAgfSBlbHNlIGlmIChyLm1ldGhvZCA9PT0gXCJzdHJ1Y3R1cmFsXCIpIHtcbiAgICAgICAgICBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCB3cmFwLCBgTm8gc3RydWN0dXJhbCByZWR1Y3Rpb24gZm91bmQ6ICR7ci5iZWZvcmUuZ2F0ZXN9IGdhdGVzIGlzIGFscmVhZHkgbWluaW1hbC5gKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuICBcbiAgaWYgKHBhcnQoXCJleHByXCIsIFMuc2hvd0V4cHIpKSB7XG4gICAgY29uc3QgYm94ID0gaChcImRpdlwiLCBcImxnLWV4cHJcIiwgd3JhcCk7XG4gICAgZXhwcnMuZm9yRWFjaCgoZSkgPT4ge1xuICAgICAgY29uc3Qgc2FtZSA9IGUucmF3ID09PSBlLm1pbjtcbiAgICAgIGlmIChlLnJhdyAmJiAhc2FtZSkgbWF0aChgJHtubShlLm5hbWUpfSA9ICR7ZS5yYXd9YCwgaChcImRpdlwiLCBcImxnLWV4cHItcm93XCIsIGJveCkpO1xuICAgICAgaWYgKGUubWluICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IHIyID0gaChcImRpdlwiLCBcImxnLWV4cHItcm93XCIsIGJveCk7XG4gICAgICAgIG1hdGgoYCR7bm0oZS5uYW1lKX0gPSAke2UubWlufWAsIHIyKTtcbiAgICAgICAgaWYgKGUucmF3ICYmICFzYW1lKSBoKFwic3BhblwiLCBcImxnLWV4cHItdGFnXCIsIHIyLCBlLmNvdi5leGFjdCA9PT0gZmFsc2UgPyBcIiBzaW1wbGlmaWVkIChuZWFyLW1pbmltYWwpXCIgOiBcIiBzaW1wbGlmaWVkXCIpO1xuICAgICAgfSBlbHNlIGlmICghZS5yYXcpIHtcbiAgICAgICAgaChcImRpdlwiLCBcImxnLW5vdGVcIiwgYm94LCBgJHtlLm5hbWV9OiBleHByZXNzaW9uIHRvbyBsb25nIHRvIGRpc3BsYXlgKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBpZiAoIWFuYWx5emFibGUpIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIGJveCwgYE1vcmUgdGhhbiAke0FOQUxZU0lTX01BWF9JTlBVVFN9IGlucHV0czogb25seSB0aGUgc3RydWN0dXJhbCBleHByZXNzaW9uIGlzIHNob3duLmApO1xuICAgIGlmICh0eXBlb2YgZmluaXNoUmVuZGVyTWF0aCA9PT0gXCJmdW5jdGlvblwiKSBmaW5pc2hSZW5kZXJNYXRoKCk7XG4gIH1cbiAgXG4gIGlmIChhbmFseXphYmxlICYmIHBhcnQoXCJrbWFwXCIsIFMuc2hvd0ttYXApKSB7XG4gICAgY29uc3Qga2IgPSBoKFwiZGl2XCIsIFwibGcta21hcC13cmFwXCIsIHdyYXApO1xuICAgIGttYXBzID0gcmVuZGVyS21hcHMoa2IsIGMsIGFsbCwgZXhwcnMsIHsgYXBwLCBvblBpY2s6IHBpY2tJbmRleCB9KTtcbiAgICBpZiAodHlwZW9mIGZpbmlzaFJlbmRlck1hdGggPT09IFwiZnVuY3Rpb25cIikgZmluaXNoUmVuZGVyTWF0aCgpO1xuICB9XG4gIFxuICBjb25zdCBzaG93VGFibGUgPSBwYXJ0KFwidGFibGVcIiwgUy5zaG93VGFibGUpO1xuICBpZiAoYW5hbHl6YWJsZSAmJiBzaG93VGFibGUpIHtcbiAgICB0YWJsZSA9IHJlbmRlclRhYmxlKHdyYXAsIGMsIGFsbCwgY29tcGFjdCk7XG4gICAgdGFibGUudHJzLmZvckVhY2goKHRyLCBpKSA9PiB0ci5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4ge1xuICAgICAgY29uc3QgcGF0Y2ggPSB7fTtcbiAgICAgIGMuaW5wdXRzLmZvckVhY2goKG4pID0+IHtcbiAgICAgICAgY29uc3QgcCA9IHRhYmxlLnJvd3NbaV0ucGF0dGVybltuXTtcbiAgICAgICAgcGF0Y2hbbl0gPSBwID09PSBcIlhcIiA/IGlucHV0U3RhdGVbbl0gOiBwO1xuICAgICAgfSk7XG4gICAgICBzZXRJbnB1dHMocGF0Y2gpO1xuICAgIH0pKTtcbiAgfSBlbHNlIGlmICghYW5hbHl6YWJsZSAmJiBzaG93VGFibGUpIHtcbiAgICBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCB3cmFwLCBgVHJ1dGggdGFibGUgaGlkZGVuOiBtb3JlIHRoYW4gJHtBTkFMWVNJU19NQVhfSU5QVVRTfSBpbnB1dHMgKDJeJHtjLmlucHV0cy5sZW5ndGh9IHJvd3MpLmApO1xuICB9XG4gIFxuICBoaWdobGlnaHQoKTtcbiAgY29uc3QgYWN0aW9ucyA9IGgoXCJkaXZcIiwgXCJsZy1hY3Rpb25zXCIsIHdyYXApO1xuICBjb25zdCBidG4gPSAobGFiZWwsIGZuKSA9PiBoKFwiYnV0dG9uXCIsIFwiXCIsIGFjdGlvbnMsIGxhYmVsKS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4gY29weShmbigpKSk7XG4gIGlmICh0YWJsZSkgYnRuKHQoJ3VpX2NvcHlfdGFibGUnKSwgKCkgPT4gdGFibGVUb01hcmtkb3duKHRhYmxlLmNvbE5hbWVzLCB0YWJsZS5yb3dzLm1hcCgocikgPT4gci5jZWxscykpKTtcbiAgaWYgKGFuYWx5emFibGUpIGJ0bih0KCd1aV9jb3B5X2V4cHInKSwgKCkgPT4gdG9MYXRleFNvdXJjZShleHBycykpO1xuICBidG4odCgndWlfY29weV9tZXJtYWlkJyksICgpID0+IHRvTWVybWFpZChjKSk7XG4gIFxuICByZXR1cm4ge1xuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaWFncmFtcy5mb3JFYWNoKChkKSA9PiBkLmRpc3Bvc2UoKSk7XG4gICAgICBpZiAodGltaW5nKSB0aW1pbmcuZGlzcG9zZSgpO1xuICAgIH1cbiAgfTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL2NvcmUvc2ltLmpzXG5pbXBvcnQgeyBHQVRFUyB9IGZyb20gXCIuL2dhdGVzLmpzXCI7XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZShjLCBpbnB1dFZhbHMpIHtcbiAgY29uc3QgdiA9IE9iamVjdC5hc3NpZ24oe30sIGlucHV0VmFscyk7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4ge1xuICAgIHZbZy5vdXRdID0gK0dBVEVTW2cudHlwZV0uZm4oZy5pbnMubWFwKCh4KSA9PiAhIXZbeF0pKTtcbiAgfSk7XG4gIHJldHVybiB2O1xufVxuXG4vLyBleGVyY2lzZU1vZGU6IGlmIHRydWUsIGl0IHdpbGwgcmFuZG9tbHkgc2V0IHNvbWUgb3V0cHV0cyB0byAtMSAoRG9uJ3QgQ2FyZSlcbi8vIHNvIHRoZSB1c2VyIGNhbiBwcmFjdGljZSBmaWxsaW5nIHRoZW0gaW4uXG5leHBvcnQgZnVuY3Rpb24gdHJ1dGhUYWJsZShjLCBleGVyY2lzZU1vZGUgPSBmYWxzZSkge1xuICBjb25zdCBuID0gYy5pbnB1dHMubGVuZ3RoO1xuICBjb25zdCByb3dzID0gW107XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgMSA8PCBuOyBpKyspIHtcbiAgICBjb25zdCBpbnMgPSB7fTtcbiAgICBjLmlucHV0cy5mb3JFYWNoKCh4LCBrKSA9PiB7XG4gICAgICBpbnNbeF0gPSBpID4+IG4gLSAxIC0gayAmIDE7XG4gICAgfSk7XG4gICAgY29uc3Qgcm93ID0gZXZhbHVhdGUoYywgaW5zKTtcbiAgICBcbiAgICBpZiAoZXhlcmNpc2VNb2RlKSB7XG4gICAgICBjLm91dHB1dHMuZm9yRWFjaChvID0+IHtcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjE1KSByb3dbb10gPSAtMTsgLy8gMTUlIGNoYW5jZSB0byBoaWRlIGEgY2VsbFxuICAgICAgfSk7XG4gICAgfVxuICAgIFxuICAgIHJvd3MucHVzaChyb3cpO1xuICB9XG4gIHJldHVybiByb3dzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU2ltKGMsIGdldERlbGF5LCBvbkNoYW5nZSwgb25Xb3JrKSB7XG4gIGNvbnN0IHplcm8gPSB7fTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4ge1xuICAgIHplcm9bbl0gPSAwO1xuICB9KTtcbiAgY29uc3QgdmFscyA9IGV2YWx1YXRlKGMsIHplcm8pO1xuICBjb25zdCB0aW1lcnMgPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpO1xuICBjb25zdCBjb25zdW1lcnMgPSB7fTtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGMuZ2F0ZXMuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgobikgPT4ge1xuICAgIChjb25zdW1lcnNbbl0gPSBjb25zdW1lcnNbbl0gfHwgW10pLnB1c2goZyk7XG4gIH0pKTtcbiAgY29uc3Qgd29yayA9IChnKSA9PiB7XG4gICAgaWYgKCFkaXNwb3NlZCAmJiBvbldvcmspIG9uV29yayhnKTtcbiAgfTtcbiAgZnVuY3Rpb24gc2V0KHNpZywgdikge1xuICAgIGlmIChkaXNwb3NlZCB8fCB2YWxzW3NpZ10gPT09IHYpIHJldHVybjtcbiAgICB2YWxzW3NpZ10gPSB2O1xuICAgIG9uQ2hhbmdlKHNpZywgdik7XG4gICAgKGNvbnN1bWVyc1tzaWddIHx8IFtdKS5mb3JFYWNoKHJlZXZhbCk7XG4gIH1cbiAgZnVuY3Rpb24gcmVldmFsKGcpIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCB0YXJnZXQgPSArR0FURVNbZy50eXBlXS5mbihnLmlucy5tYXAoKHgpID0+ICEhdmFsc1t4XSkpO1xuICAgIGNvbnN0IHBlbmQgPSB0aW1lcnMuZ2V0KGcpO1xuICAgIGlmIChwZW5kKSB7XG4gICAgICBjbGVhclRpbWVvdXQocGVuZC5oKTtcbiAgICAgIHRpbWVycy5kZWxldGUoZyk7XG4gICAgfVxuICAgIGlmICh0YXJnZXQgPT09IHZhbHNbZy5vdXRdKSB7XG4gICAgICBpZiAocGVuZCkgd29yayhnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZCA9IGdldERlbGF5KCk7XG4gICAgaWYgKCEoZCA+IDApKSB7XG4gICAgICBzZXQoZy5vdXQsIHRhcmdldCk7XG4gICAgICBpZiAocGVuZCkgd29yayhnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgaDIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRpbWVycy5kZWxldGUoZyk7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICAgIHNldChnLm91dCwgdGFyZ2V0KTtcbiAgICAgIHdvcmsoZyk7XG4gICAgfSwgZCAqIDFlMyk7XG4gICAgdGltZXJzLnNldChnLCB7IGg6IGgyLCB0YXJnZXQgfSk7XG4gICAgd29yayhnKTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHZhbHMsXG4gICAgc2V0SW5wdXRzKHBhdGNoKSB7XG4gICAgICBPYmplY3Qua2V5cyhwYXRjaCkuZm9yRWFjaCgobikgPT4gc2V0KG4sIHBhdGNoW25dKSk7XG4gICAgfSxcbiAgICBwZW5kaW5nKCkge1xuICAgICAgcmV0dXJuIHRpbWVycy5zaXplO1xuICAgIH0sXG4gICAgd29ya2luZyhnKSB7XG4gICAgICBjb25zdCBwID0gdGltZXJzLmdldChnKTtcbiAgICAgIHJldHVybiBwID8gcC50YXJnZXQgOiBudWxsO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHRpbWVycy5mb3JFYWNoKChwKSA9PiBjbGVhclRpbWVvdXQocC5oKSk7XG4gICAgICB0aW1lcnMuY2xlYXIoKTtcbiAgICB9XG4gIH07XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL3JlZHVjZS5qc1xuaW1wb3J0IHsgTUFYX0dBVEVfRkFOSU4gfSBmcm9tIFwiLi9jb25zdGFudHMuanNcIjtcbmltcG9ydCB7IElOVkVSVElORywgQkFTRSwgSU5WRVJTRSB9IGZyb20gXCIuL2dhdGVzLmpzXCI7XG5pbXBvcnQgeyBldmFsdWF0ZSB9IGZyb20gXCIuL3NpbS5qc1wiO1xuaW1wb3J0IHsgc3ludGhlc2l6ZSB9IGZyb20gXCIuL3N5bnRoZXNpemUuanNcIjtcbmltcG9ydCB7IGFzc2VtYmxlIH0gZnJvbSBcIi4vcGFyc2VyLmpzXCI7XG5cbmV4cG9ydCB2YXIgY2lyY3VpdENvc3QgPSAoYykgPT4gKHsgZ2F0ZXM6IGMuZ2F0ZXMubGVuZ3RoLCBwaW5zOiBjLmdhdGVzLnJlZHVjZSgoYSwgZykgPT4gYSArIGcuaW5zLmxlbmd0aCwgMCkgfSk7XG5cbmV4cG9ydCBmdW5jdGlvbiByZWR1Y2VTdHJ1Y3R1cmFsKGMpIHtcbiAgbGV0IGdhdGVzID0gYy5nYXRlcy5tYXAoKGcpID0+ICh7IHR5cGU6IGcudHlwZSwgaW5zOiBnLmlucy5zbGljZSgpLCBvdXQ6IGcub3V0LCBsaW5lOiAwIH0pKTtcbiAgY29uc3QgaXNPdXQgPSBuZXcgU2V0KGMub3V0cHV0cyk7XG4gIGNvbnN0IGxvZyA9IFtdO1xuICBcbiAgY29uc3QgZHJ2ID0gKCkgPT4ge1xuICAgIGNvbnN0IGQgPSB7fTtcbiAgICBnYXRlcy5mb3JFYWNoKChnKSA9PiB7IGRbZy5vdXRdID0gZzsgfSk7XG4gICAgcmV0dXJuIGQ7XG4gIH07XG4gIGNvbnN0IGZhbm91dCA9ICgpID0+IHtcbiAgICBjb25zdCBmID0ge307XG4gICAgZ2F0ZXMuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgoeCkgPT4geyBmW3hdID0gKGZbeF0gfHwgMCkgKyAxOyB9KSk7XG4gICAgcmV0dXJuIGY7XG4gIH07XG4gIGNvbnN0IHJlbmFtZSA9IChmcm9tLCB0bykgPT4gZ2F0ZXMuZm9yRWFjaCgoZykgPT4ge1xuICAgIGcuaW5zID0gZy5pbnMubWFwKCh4KSA9PiB4ID09PSBmcm9tID8gdG8gOiB4KTtcbiAgfSk7XG4gIGNvbnN0IGxpdmUgPSAoZykgPT4gZ2F0ZXMuaW5jbHVkZXMoZyk7XG4gIFxuICBmb3IgKGxldCBpdGVyID0gMDsgaXRlciA8IDMwMDsgaXRlcisrKSB7XG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcbiAgICBcbiAgICBnYXRlcy5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBjb25zdCBiYXNlID0gQkFTRVtnLnR5cGVdO1xuICAgICAgaWYgKGJhc2UgPT09IFwiQU5EXCIgfHwgYmFzZSA9PT0gXCJPUlwiKSB7XG4gICAgICAgIGNvbnN0IHUgPSBbLi4ubmV3IFNldChnLmlucyldO1xuICAgICAgICBpZiAodS5sZW5ndGggIT09IGcuaW5zLmxlbmd0aCkge1xuICAgICAgICAgIGxvZy5wdXNoKGAqKklkZW1wb3RlbnQgTGF3OioqIFJlbW92ZWQgZHVwbGljYXRlIGlucHV0KHMpIG9uIFxcYCR7Zy5vdXR9XFxgICgke2cudHlwZX0pLmApO1xuICAgICAgICAgIGcuaW5zID0gdTtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZy5pbnMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgICAgbG9nLnB1c2goYCoqU2luZ2xlIElucHV0OioqIFNpbXBsaWZpZWQgXFxgJHtnLm91dH1cXGAgZnJvbSAke2cudHlwZX0gdG8gJHtJTlZFUlRJTkdbZy50eXBlXSA/IFwiTk9UXCIgOiBcIkJVRlwifS5gKTtcbiAgICAgICAgICBnLnR5cGUgPSBJTlZFUlRJTkdbZy50eXBlXSA/IFwiTk9UXCIgOiBcIkJVRlwiO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGJhc2UgPT09IFwiWE9SXCIpIHtcbiAgICAgICAgY29uc3QgY250ID0ge307XG4gICAgICAgIGcuaW5zLmZvckVhY2goKHgpID0+IHsgY250W3hdID0gKGNudFt4XSB8fCAwKSArIDE7IH0pO1xuICAgICAgICBjb25zdCBvZGQgPSBPYmplY3Qua2V5cyhjbnQpLmZpbHRlcigoeCkgPT4gY250W3hdICUgMiA9PT0gMSk7XG4gICAgICAgIGlmIChvZGQubGVuZ3RoID4gMCAmJiBvZGQubGVuZ3RoICE9PSBnLmlucy5sZW5ndGgpIHtcbiAgICAgICAgICBsb2cucHVzaChgKipYT1IgSWRlbnRpdHk6KiogU2ltcGxpZmllZCBYT1IgcGFyaXR5IG9uIFxcYCR7Zy5vdXR9XFxgLmApO1xuICAgICAgICAgIGcuaW5zID0gb2RkO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChnLmlucy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgICBsb2cucHVzaChgKipTaW5nbGUgSW5wdXQ6KiogU2ltcGxpZmllZCBcXGAke2cub3V0fVxcYCBmcm9tICR7Zy50eXBlfSB0byAke2cudHlwZSA9PT0gXCJYTk9SXCIgPyBcIk5PVFwiIDogXCJCVUZcIn0uYCk7XG4gICAgICAgICAgZy50eXBlID0gZy50eXBlID09PSBcIlhOT1JcIiA/IFwiTk9UXCIgOiBcIkJVRlwiO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGcgb2YgZ2F0ZXMuc2xpY2UoKSkge1xuICAgICAgaWYgKGcudHlwZSA9PT0gXCJCVUZcIiAmJiAhaXNPdXQuaGFzKGcub3V0KSkge1xuICAgICAgICBsb2cucHVzaChgKipCdWZmZXIgRWxpbWluYXRpb246KiogUmVtb3ZlZCBcXGAke2cub3V0fVxcYCBhbmQgcm91dGVkIHRoZSBzaWduYWwgZGlyZWN0bHkuYCk7XG4gICAgICAgIHJlbmFtZShnLm91dCwgZy5pbnNbMF0pO1xuICAgICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoeCkgPT4geCAhPT0gZyk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICBcbiAgICB7XG4gICAgICBjb25zdCBkID0gZHJ2KCksIGYgPSBmYW5vdXQoKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBnYXRlcy5zbGljZSgpKSB7XG4gICAgICAgIGlmIChnLnR5cGUgIT09IFwiTk9UXCIgfHwgIWxpdmUoZykpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBpbm5lciA9IGRbZy5pbnNbMF1dO1xuICAgICAgICBpZiAoIWlubmVyIHx8ICFsaXZlKGlubmVyKSkgY29udGludWU7XG4gICAgICAgIFxuICAgICAgICBpZiAoaW5uZXIudHlwZSA9PT0gXCJOT1RcIikge1xuICAgICAgICAgIGxvZy5wdXNoKGAqKkRvdWJsZSBOZWdhdGlvbjoqKiBcXGAke2lubmVyLm91dH1cXGAgd2FzIGludmVydGVkIHR3aWNlLiBSZXBsYWNlZCB3aXRoIGEgZGlyZWN0IGNvbm5lY3Rpb24uYCk7XG4gICAgICAgICAgZy50eXBlID0gXCJCVUZcIjtcbiAgICAgICAgICBnLmlucyA9IFtpbm5lci5pbnNbMF1dO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGlmIChJTlZFUlNFW2lubmVyLnR5cGVdICYmICFpc091dC5oYXMoaW5uZXIub3V0KSAmJiBmW2lubmVyLm91dF0gPT09IDEpIHtcbiAgICAgICAgICBsb2cucHVzaChgKipEZSBNb3JnYW4ncyBMYXc6KiogTWVyZ2VkIE5PVCBnYXRlIGludG8gXFxgJHtpbm5lci5vdXR9XFxgLCBjb252ZXJ0aW5nICR7aW5uZXIudHlwZX0gdG8gJHtJTlZFUlNFW2lubmVyLnR5cGVdfS5gKTtcbiAgICAgICAgICBnLnR5cGUgPSBJTlZFUlNFW2lubmVyLnR5cGVdO1xuICAgICAgICAgIGcuaW5zID0gaW5uZXIuaW5zLnNsaWNlKCk7XG4gICAgICAgICAgZ2F0ZXMgPSBnYXRlcy5maWx0ZXIoKHgpID0+IHggIT09IGlubmVyKTtcbiAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBcbiAgICB7XG4gICAgICBjb25zdCBkID0gZHJ2KCksIGYgPSBmYW5vdXQoKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBnYXRlcy5zbGljZSgpKSB7XG4gICAgICAgIGNvbnN0IGJhc2UgPSBCQVNFW2cudHlwZV07XG4gICAgICAgIGlmICghYmFzZSB8fCAhbGl2ZShnKSkgY29udGludWU7XG4gICAgICAgIGxldCBhZ2FpbiA9IHRydWU7XG4gICAgICAgIHdoaWxlIChhZ2Fpbikge1xuICAgICAgICAgIGFnYWluID0gZmFsc2U7XG4gICAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBnLmlucy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgY29uc3QgeCA9IGcuaW5zW2ldLCBpbm5lciA9IGRbeF07XG4gICAgICAgICAgICBpZiAoIWlubmVyIHx8ICFsaXZlKGlubmVyKSB8fCBpbm5lciA9PT0gZyB8fCBpbm5lci50eXBlICE9PSBiYXNlKSBjb250aW51ZTtcbiAgICAgICAgICAgIGlmIChpc091dC5oYXMoeCkgfHwgZlt4XSAhPT0gMSkgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBtZXJnZWQgPSBnLmlucy5zbGljZSgwLCBpKS5jb25jYXQoaW5uZXIuaW5zLCBnLmlucy5zbGljZShpICsgMSkpO1xuICAgICAgICAgICAgaWYgKG1lcmdlZC5sZW5ndGggPiBNQVhfR0FURV9GQU5JTikgY29udGludWU7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIGxvZy5wdXNoKGAqKkNhc2NhZGUgTWVyZ2U6KiogQ29tYmluZWQgY2FzY2FkaW5nICR7YmFzZX0gZ2F0ZXMgaW50byBhIHNpbmdsZSAke2Jhc2V9IGdhdGUuYCk7XG4gICAgICAgICAgICBnLmlucyA9IG1lcmdlZDtcbiAgICAgICAgICAgIGdhdGVzID0gZ2F0ZXMuZmlsdGVyKCh5KSA9PiB5ICE9PSBpbm5lcik7XG4gICAgICAgICAgICBmW3hdID0gMDtcbiAgICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgICAgYWdhaW4gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIFxuICAgIHtcbiAgICAgIGNvbnN0IGQgPSBkcnYoKSwgZiA9IGZhbm91dCgpO1xuICAgICAgZm9yIChjb25zdCBnIG9mIGdhdGVzLnNsaWNlKCkpIHtcbiAgICAgICAgY29uc3QgYmFzZSA9IEJBU0VbZy50eXBlXTtcbiAgICAgICAgaWYgKGJhc2UgIT09IFwiQU5EXCIgJiYgYmFzZSAhPT0gXCJPUlwiIHx8ICFsaXZlKGcpKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZHVhbCA9IGJhc2UgPT09IFwiQU5EXCIgPyBcIk9SXCIgOiBcIkFORFwiO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGcuaW5zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgeCA9IGcuaW5zW2ldLCBpbm5lciA9IGRbeF07XG4gICAgICAgICAgaWYgKCFpbm5lciB8fCAhbGl2ZShpbm5lcikgfHwgaW5uZXIudHlwZSAhPT0gZHVhbCB8fCBpc091dC5oYXMoeCkgfHwgZlt4XSAhPT0gMSkgY29udGludWU7XG4gICAgICAgICAgY29uc3Qgb3RoZXJzID0gZy5pbnMuZmlsdGVyKChfLCBrKSA9PiBrICE9PSBpKTtcbiAgICAgICAgICBpZiAoaW5uZXIuaW5zLnNvbWUoKHkpID0+IG90aGVycy5pbmNsdWRlcyh5KSkpIHtcbiAgICAgICAgICAgIGxvZy5wdXNoKGAqKkFic29ycHRpb24gTGF3OioqIFJlbW92ZWQgcmVkdW5kYW50IHN1Yi1leHByZXNzaW9uIGluIFxcYCR7Zy5vdXR9XFxgLmApO1xuICAgICAgICAgICAgZy5pbnMgPSBvdGhlcnM7XG4gICAgICAgICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoeSkgPT4geSAhPT0gaW5uZXIpO1xuICAgICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgXG4gICAge1xuICAgICAgY29uc3Qgc2VlbiA9IG5ldyBNYXAoKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBnYXRlcy5zbGljZSgpKSB7XG4gICAgICAgIGlmICghbGl2ZShnKSkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGtleSA9IGcudHlwZSArIFwifFwiICsgWy4uLmcuaW5zXS5zb3J0KCkuam9pbihcIixcIik7XG4gICAgICAgIGNvbnN0IHByZXYgPSBzZWVuLmdldChrZXkpO1xuICAgICAgICBpZiAoIXByZXYpIHtcbiAgICAgICAgICBzZWVuLnNldChrZXksIGcpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGxldCBrZWVwID0gcHJldiwgZHJvcCA9IGc7XG4gICAgICAgIGlmIChpc091dC5oYXMoZHJvcC5vdXQpKSB7XG4gICAgICAgICAgaWYgKGlzT3V0LmhhcyhrZWVwLm91dCkpIGNvbnRpbnVlO1xuICAgICAgICAgIGtlZXAgPSBnO1xuICAgICAgICAgIGRyb3AgPSBwcmV2O1xuICAgICAgICAgIHNlZW4uc2V0KGtleSwga2VlcCk7XG4gICAgICAgIH1cbiAgICAgICAgXG4gICAgICAgIGxvZy5wdXNoKGAqKkdhdGUgU2hhcmluZzoqKiBGb3VuZCBkdXBsaWNhdGUgJHtnLnR5cGV9IGdhdGVzLiBNZXJnZWQgXFxgJHtkcm9wLm91dH1cXGAgaW50byBcXGAke2tlZXAub3V0fVxcYC5gKTtcbiAgICAgICAgcmVuYW1lKGRyb3Aub3V0LCBrZWVwLm91dCk7XG4gICAgICAgIGdhdGVzID0gZ2F0ZXMuZmlsdGVyKCh5KSA9PiB5ICE9PSBkcm9wKTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIFxuICAgIHtcbiAgICAgIGNvbnN0IGYgPSBmYW5vdXQoKSwgbjAgPSBnYXRlcy5sZW5ndGg7XG4gICAgICBnYXRlcyA9IGdhdGVzLmZpbHRlcigoZykgPT4gaXNPdXQuaGFzKGcub3V0KSB8fCBmW2cub3V0XSk7XG4gICAgICBpZiAoZ2F0ZXMubGVuZ3RoICE9PSBuMCkge1xuICAgICAgICBsb2cucHVzaChgKipEZWFkIENvZGU6KiogUmVtb3ZlZCB1bnVzZWQgbG9naWMgZ2F0ZXMuYCk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICBcbiAgICBpZiAoIWNoYW5nZWQpIGJyZWFrO1xuICB9XG4gIFxuICBjb25zdCBmaW5hbENpcmN1aXQgPSBhc3NlbWJsZShnYXRlcywgYy5pbnB1dHMpO1xuICBmaW5hbENpcmN1aXQubG9nID0gbG9nO1xuICByZXR1cm4gZmluYWxDaXJjdWl0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdmVyaWZ5RXF1aXZhbGVudChjLCBjaXJjdWl0LCBjb25zdHMsIGFsbCkge1xuICBjb25zdHMgPSBjb25zdHMgfHwge307XG4gIGNvbnN0IGNoZWNrID0gKGlucywgcmVmKSA9PiB7XG4gICAgY29uc3QgdiA9IGNpcmN1aXQgPyBldmFsdWF0ZShjaXJjdWl0LCBpbnMpIDoge307XG4gICAgcmV0dXJuIGMub3V0cHV0cy5ldmVyeSgobykgPT4gKG8gaW4gY29uc3RzID8gY29uc3RzW29dIDogdltvXSkgPT09IHJlZltvXSk7XG4gIH07XG4gIGlmIChhbGwpIHtcbiAgICByZXR1cm4gYWxsLmV2ZXJ5KChyb3cpID0+IHtcbiAgICAgIGNvbnN0IGlucyA9IHt9O1xuICAgICAgYy5pbnB1dHMuZm9yRWFjaCgoeCkgPT4geyBpbnNbeF0gPSByb3dbeF07IH0pO1xuICAgICAgcmV0dXJuIGNoZWNrKGlucywgcm93KTtcbiAgICB9KSA/IFwiZXhhY3RcIiA6IFwiRkFJTEVEXCI7XG4gIH1cbiAgbGV0IHNlZWQgPSAxMjM0NTY3O1xuICBjb25zdCBybmQgPSAoKSA9PiAoc2VlZCA9IE1hdGguaW11bChzZWVkLCAxNjY0NTI1KSArIDEwMTM5MDQyMjMgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgZm9yIChsZXQgayA9IDA7IGsgPCA0MDk2OyBrKyspIHtcbiAgICBjb25zdCBpbnMgPSB7fTtcbiAgICBjLmlucHV0cy5mb3JFYWNoKCh4KSA9PiB7IGluc1t4XSA9IHJuZCgpIDwgMC41ID8gMCA6IDE7IH0pO1xuICAgIGlmICghY2hlY2soaW5zLCBldmFsdWF0ZShjLCBpbnMpKSkgcmV0dXJuIFwiRkFJTEVEXCI7XG4gIH1cbiAgcmV0dXJuIFwic2FtcGxlZFwiO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVkdWNlQ2lyY3VpdChjLCBhbGwsIG1ldGhvZCkge1xuICBjb25zdCBjYW5kcyA9IFtdO1xuICBjb25zdCBhZGQgPSAobSkgPT4ge1xuICAgIGNvbnN0IHIgPSBtID09PSBcInN0cnVjdHVyYWxcIiA/IHsgY2lyY3VpdDogcmVkdWNlU3RydWN0dXJhbChjKSwgY29uc3RzOiB7fSB9IDogc3ludGhlc2l6ZShjLCBhbGwsIG0pO1xuICAgIHIubWV0aG9kID0gbTtcbiAgICByLmFmdGVyID0gci5jaXJjdWl0ID8gY2lyY3VpdENvc3Qoci5jaXJjdWl0KSA6IHsgZ2F0ZXM6IDAsIHBpbnM6IDAgfTtcbiAgICBjYW5kcy5wdXNoKHIpO1xuICB9O1xuICBpZiAobWV0aG9kID09PSBcImJlc3RcIikge1xuICAgIGFkZChcInN0cnVjdHVyYWxcIik7XG4gICAgaWYgKGFsbCkgW1wic29wXCIsIFwicG9zXCIsIFwibmFuZFwiLCBcIm5vclwiXS5mb3JFYWNoKGFkZCk7XG4gIH0gZWxzZSB7XG4gICAgYWRkKG1ldGhvZCk7XG4gIH1cbiAgY2FuZHMuc29ydCgoYSwgYikgPT4gYS5hZnRlci5nYXRlcyAtIGIuYWZ0ZXIuZ2F0ZXMgfHwgYS5hZnRlci5waW5zIC0gYi5hZnRlci5waW5zKTtcbiAgY29uc3QgYmVzdCA9IGNhbmRzWzBdO1xuICBiZXN0LmJlZm9yZSA9IGNpcmN1aXRDb3N0KGMpO1xuICBiZXN0LnZlcmlmaWVkID0gdmVyaWZ5RXF1aXZhbGVudChjLCBiZXN0LmNpcmN1aXQsIGJlc3QuY29uc3RzLCBhbGwpO1xuICByZXR1cm4gYmVzdDtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2RvbS5qc1xuaW1wb3J0IHsgcmVuZGVyTWF0aCB9IGZyb20gXCJvYnNpZGlhblwiO1xuXG5leHBvcnQgY29uc3QgU1ZHTlMgPSBcImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCI7XG5cbmV4cG9ydCBmdW5jdGlvbiBoKHRhZywgY2xzLCBwYXJlbnQsIHRleHQpIHtcbiAgY29uc3QgZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQodGFnKTtcbiAgaWYgKGNscykgZS5jbGFzc05hbWUgPSBjbHM7XG4gIGlmICh0ZXh0ICE9PSB2b2lkIDApIGUudGV4dENvbnRlbnQgPSB0ZXh0O1xuICBpZiAocGFyZW50KSBwYXJlbnQuYXBwZW5kQ2hpbGQoZSk7XG4gIHJldHVybiBlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcyh0YWcsIGF0dHJzLCBwYXJlbnQsIHRleHQpIHtcbiAgY29uc3QgZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhTVkdOUywgdGFnKTtcbiAgZm9yIChjb25zdCBrIGluIGF0dHJzKSBlLnNldEF0dHJpYnV0ZShrLCBhdHRyc1trXSk7XG4gIGlmICh0ZXh0ICE9PSB2b2lkIDApIGUudGV4dENvbnRlbnQgPSB0ZXh0O1xuICBpZiAocGFyZW50KSBwYXJlbnQuYXBwZW5kQ2hpbGQoZSk7XG4gIHJldHVybiBlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2xpY2thYmxlKGVsLCBvbkFjdGl2YXRlKSB7XG4gIGVsLnNldEF0dHJpYnV0ZShcInRhYmluZGV4XCIsIFwiMFwiKTtcbiAgZWwuc2V0QXR0cmlidXRlKFwicm9sZVwiLCBcImJ1dHRvblwiKTtcbiAgZWwuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIG9uQWN0aXZhdGUpO1xuICBlbC5hZGRFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCAoZXZ0KSA9PiB7XG4gICAgaWYgKGV2dC5rZXkgPT09IFwiRW50ZXJcIiB8fCBldnQua2V5ID09PSBcIiBcIikge1xuICAgICAgZXZ0LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBvbkFjdGl2YXRlKGV2dCk7XG4gICAgfVxuICB9KTtcbiAgcmV0dXJuIGVsO1xufVxuXG5leHBvcnQgY29uc3QgbGF0ZXIgPSAoZm4pID0+IHR5cGVvZiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUgPT09IFwiZnVuY3Rpb25cIiA/IHJlcXVlc3RBbmltYXRpb25GcmFtZShmbikgOiBzZXRUaW1lb3V0KGZuLCAwKTtcblxuZXhwb3J0IGZ1bmN0aW9uIG1hdGgobGF0ZXgsIHBhcmVudCkge1xuICB0cnkge1xuICAgIGlmICh0eXBlb2YgcmVuZGVyTWF0aCA9PT0gXCJmdW5jdGlvblwiICYmIHdpbmRvdy5NYXRoSmF4Py50ZXgyY2h0bWwpIHtcbiAgICAgIHBhcmVudC5hcHBlbmRDaGlsZChyZW5kZXJNYXRoKGxhdGV4LCBmYWxzZSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgfSBjYXRjaCAoZSkge31cbiAgXG4gIHBhcmVudC5hcHBlbmRDaGlsZChkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShsYXRleCkpO1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvdWkvY29weS5qc1xuaW1wb3J0IHsgTm90aWNlIH0gZnJvbSBcIm9ic2lkaWFuXCI7XG5pbXBvcnQgeyBubSB9IGZyb20gXCIuLi9jb3JlL2xhdGV4LmpzXCI7XG5pbXBvcnQgeyB0IH0gZnJvbSBcIi4uL2kxOG4uanNcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIHRvTGF0ZXhTb3VyY2UoZXhwcnMpIHtcbiAgcmV0dXJuIGV4cHJzLm1hcCgoZSkgPT4ge1xuICAgIGNvbnN0IGxpbmVzID0gW107XG4gICAgaWYgKGUucmF3ICYmIGUucmF3ICE9PSBlLm1pbikgbGluZXMucHVzaChgJCQke25tKGUubmFtZSl9ID0gJHtlLnJhd30kJGApO1xuICAgIGlmIChlLm1pbiAhPT0gbnVsbCkgbGluZXMucHVzaChgJCQke25tKGUubmFtZSl9ID0gJHtlLm1pbn0kJGApO1xuICAgIHJldHVybiBsaW5lcy5qb2luKFwiXFxuXCIpO1xuICB9KS5qb2luKFwiXFxuXCIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gdG9NZXJtYWlkKGMpIHtcbiAgY29uc3QgaWQgPSB7fTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4geyBpZFtuXSA9IFwiaW5fXCIgKyBuOyB9KTtcbiAgYy5vcmRlci5mb3JFYWNoKChnLCBpKSA9PiB7IGlkW2cub3V0XSA9IFwiZ1wiICsgKGkgKyAxKTsgfSk7XG4gIGNvbnN0IG91dCA9IFtcImZsb3djaGFydCBMUlwiXTtcbiAgYy5pbnB1dHMuZm9yRWFjaCgobikgPT4gb3V0LnB1c2goYCAgJHtpZFtuXX0oWyR7bn1dKWApKTtcbiAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiBvdXQucHVzaChgICAke2lkW2cub3V0XX1bJHtnLnR5cGV9XWApKTtcbiAgYy5vdXRwdXRzLmZvckVhY2goKG4pID0+IG91dC5wdXNoKGAgIG91dF8ke259KFske259XSlgKSk7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4gZy5pbnMuZm9yRWFjaCgobikgPT4gb3V0LnB1c2goYy5kcml2ZXJbbl0gPyBgICAke2lkW25dfSAtLT58JHtufXwgJHtpZFtnLm91dF19YCA6IGAgICR7aWRbbl19IC0tPiAke2lkW2cub3V0XX1gKSkpO1xuICBjLm91dHB1dHMuZm9yRWFjaCgobikgPT4gb3V0LnB1c2goYCAgJHtpZFtuXX0gLS0+IG91dF8ke259YCkpO1xuICByZXR1cm4gXCJgYGBtZXJtYWlkXFxuXCIgKyBvdXQuam9pbihcIlxcblwiKSArIFwiXFxuYGBgXCI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb3B5KHRleHQpIHtcbiAgY29uc3QgZG9uZSA9ICgpID0+IG5ldyBOb3RpY2UodCgnbm90aWNlX2NvcGllZCcpKTtcbiAgY29uc3QgZmFpbCA9ICgpID0+IG5ldyBOb3RpY2UodCgnbm90aWNlX2NvcHlfZmFpbGVkJykpO1xuICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gXCJ1bmRlZmluZWRcIiAmJiBuYXZpZ2F0b3IuY2xpcGJvYXJkKSB7XG4gICAgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQodGV4dCkudGhlbihkb25lKS5jYXRjaChmYWlsKTtcbiAgfSBlbHNlIHtcbiAgICBkb25lKCk7XG4gIH1cbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2hlbHAuanNcbmltcG9ydCB7IGggfSBmcm9tIFwiLi9kb20uanNcIjtcbmltcG9ydCB7IGNvcHkgfSBmcm9tIFwiLi9jb3B5LmpzXCI7XG5pbXBvcnQgeyByZW5kZXJCbG9jayB9IGZyb20gXCIuL2Jsb2NrLmpzXCI7XG5pbXBvcnQgeyB0IH0gZnJvbSBcIi4uL2kxOG4uanNcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlckhlbHAocGFyZW50LCBwbHVnaW4pIHtcbiAgdmFyIEhBTEZfQURERVIgPSBcIihhLGIpIFhPUiAoc3VtKVxcbihhLGIpIEFORCAoY2FycnkpXCI7XG4gIFxuICB2YXIgSEVMUCA9IFtcbiAgICB7IHRpdGxlOiB0KCdoZWxwX3NlY19nYXRlcycpLCBub3RlOiB0KCdoZWxwX3NlY19nYXRlc19kZXNjJyksIGl0ZW1zOiBbXG4gICAgICBbXCJBTkRcIiwgdCgnaGVscF9kZXNjX2FuZCcpLCBcIihhLGIpIEFORCAoeSlcIl0sXG4gICAgICBbXCJPUlwiLCB0KCdoZWxwX2Rlc2Nfb3InKSwgXCIoYSxiKSBPUiAoeSlcIl0sXG4gICAgICBbXCJOQU5EXCIsIHQoJ2hlbHBfZGVzY19uYW5kJyksIFwiKGEsYikgTkFORCAoeSlcIl0sXG4gICAgICBbXCJOT1JcIiwgdCgnaGVscF9kZXNjX25vcicpLCBcIihhLGIpIE5PUiAoeSlcIl0sXG4gICAgICBbXCJYT1JcIiwgdCgnaGVscF9kZXNjX3hvcicpLCBcIihhLGIpIFhPUiAoeSlcIl0sXG4gICAgICBbXCJYTk9SXCIsIHQoJ2hlbHBfZGVzY194bm9yJyksIFwiKGEsYikgWE5PUiAoeSlcIl0sXG4gICAgICBbXCJOT1RcIiwgdCgnaGVscF9kZXNjX25vdCcpLCBcIihhKSBOT1QgKHkpXCJdLFxuICAgICAgW1wiQlVGXCIsIHQoJ2hlbHBfZGVzY19idWYnKSwgXCIoYSkgQlVGICh5KVwiXSxcbiAgICAgIFtcIk1VWFwiLCB0KCdoZWxwX2Rlc2NfbXV4JyksIFwiKGEsIGIsIHNlbCkgTVVYICh5KVwiXVxuICAgIF0gfSxcbiAgICB7IHRpdGxlOiB0KCdoZWxwX3NlY19zeW50YXgnKSwgaXRlbXM6IFtcbiAgICAgIFt0KCdoZWxwX25hbWVfc2V2ZXJhbCcpLCB0KCdoZWxwX2Rlc2Nfc2V2ZXJhbCcpLCBIQUxGX0FEREVSXSxcbiAgICAgIFt0KCdoZWxwX25hbWVfd2lkZScpLCB0KCdoZWxwX2Rlc2Nfd2lkZScpLCBcIihhLGIsYyxkKSBBTkQgKHkpXCJdLFxuICAgICAgW3QoJ2hlbHBfbmFtZV9wcm9nJyksIHQoJ2hlbHBfZGVzY19wcm9nJyksIFwiQWx1TXV4ID0gTVVYKGFuZCwgb3IsIHhvciwgbmFuZClcXG4oYSwgYiwgczAsIHMxKSBBbHVNdXggKHkpXCJdLFxuICAgICAgW3QoJ2hlbHBfbmFtZV9jb21tJyksIHQoJ2hlbHBfZGVzY19jb21tJyksIFwiKGEsYikgQU5EICh5KSAgIyBhIGNvbW1lbnRcXG4vLyBhbm90aGVyIGNvbW1lbnRcIl1cbiAgICBdIH0sXG4gICAgeyB0aXRsZTogdCgnaGVscF9zZWNfZGlyZWN0aXZlcycpLCBpdGVtczogW1xuICAgICAgW1wiQGhlbHBcIiwgdCgnaGVscF9kZXNjX2hlbHAnKSwgXCJAaGlkZSB0YWJsZVxcbihhLGIpIEFORCAoeSlcIl0sXG4gICAgICBbXCJAaGlkZSAvIEBzaG93XCIsIHQoJ2hlbHBfZGVzY19oaWRlJyksIFwiQGhpZGUgdGFibGVcXG5Ac2hvdyBrbWFwXFxuKGEsYixjKSBPUiAoeSlcIl0sXG4gICAgICBbXCJAc2ltcGxpZnkgLyBAcmVkdWNlXCIsIHQoJ2hlbHBfZGVzY19zaW1wbGlmeScpLCBcIkBzaW1wbGlmeSBzdHJ1Y3R1cmFsXFxuKGEpIE5PVCAobjEpXFxuKG4xKSBOT1QgKG4yKVxcbihuMixiKSBBTkQgKHkpXCJdLFxuICAgICAgW1wiQHNpbXBsaWZ5IG5hbmRcIiwgdCgnaGVscF9kZXNjX3NpbXBsaWZ5X25hbmQnKSwgXCJAc2ltcGxpZnkgbmFuZFxcbihhLGIpIEFORCAoeClcXG4oYixjKSBBTkQgKHkxKVxcbih4LHkxKSBPUiAoeSlcIl0sXG4gICAgICBbXCJAYnViYmxlc1wiLCB0KCdoZWxwX2Rlc2NfYnViYmxlcycpLCBcIkBidWJibGVzXFxuKGEsYikgTkFORCAocClcXG4oYyxkKSBOQU5EIChxKVxcbihwLHEpIE5BTkQgKHkpXCJdLFxuICAgICAgW1wiQGNvbXBhY3RcIiwgdCgnaGVscF9kZXNjX2NvbXBhY3QnKSwgXCJAY29tcGFjdFxcbihhLGIpIEFORCAoeClcXG4oeCxjKSBPUiAoeSlcIl0sXG4gICAgICBbXCJAZGVsYXlcIiwgdCgnaGVscF9kZXNjX2RlbGF5JyksIFwiQGRlbGF5IDAuNVxcbihhLGIpIEFORCAoYylcXG4oYykgTk9UICh5KVwiXSxcbiAgICAgIFtcIkB0aW1pbmctZ3JhcGhcIiwgdCgnaGVscF9kZXNjX3RpbWluZ19ncmFwaCcpLCBcIkB0aW1pbmctZ3JhcGhcXG5AZGVsYXkgMC41XFxuKGEsYikgQU5EIChjKVxcbihjLGIpIFhPUiAoeSlcIl0sXG4gICAgICBbXCJAdGltaW5nLWFuaW1hdGlvblwiLCB0KCdoZWxwX2Rlc2NfdGltaW5nX2FuaW0nKSwgXCJAdGltaW5nLWFuaW1hdGlvblxcbkBkZWxheSAxXFxuKGEsYikgQU5EIChjKVxcbihjLGIpIFhPUiAoeSlcIl0sXG4gICAgICBbXCJAdGltaW5nLWJvdGhcIiwgdCgnaGVscF9kZXNjX3RpbWluZ19ib3RoJyksIFwiQHRpbWluZy1ib3RoXFxuQGRlbGF5IDFcXG4oYSxiKSBBTkQgKGMpXFxuKGMsYikgWE9SICh5KVwiXVxuICAgIF0gfSxcbiAgICB7IHRpdGxlOiB0KCdoZWxwX3NlY19jbGljaycpLCBpdGVtczogW1xuICAgICAgW3QoJ2hlbHBfbmFtZV9pbnB1dHMnKSwgdCgnaGVscF9kZXNjX2lucHV0cycpLCBudWxsXSxcbiAgICAgIFt0KCdoZWxwX25hbWVfcm93cycpLCB0KCdoZWxwX2Rlc2Nfcm93cycpLCBudWxsXSxcbiAgICAgIFt0KCdoZWxwX25hbWVfa21hcCcpLCB0KCdoZWxwX2Rlc2Nfa21hcCcpLCBudWxsXSxcbiAgICAgIFt0KCdoZWxwX25hbWVfZ2F0ZXMnKSwgdCgnaGVscF9kZXNjX2dhdGVzJyksIG51bGxdLFxuICAgICAgW1wiZXhwb3J0XCIsIHQoJ2hlbHBfZGVzY19leHBvcnQnKSwgbnVsbF0sXG4gICAgICBbdCgnaGVscF9uYW1lX2NvcHknKSwgdCgnaGVscF9kZXNjX2NvcHknKSwgbnVsbF1cbiAgICBdIH0sXG4gICAgeyB0aXRsZTogdCgnaGVscF9zZWNfY21kJyksIGl0ZW1zOiBbXG4gICAgICBbdCgnaGVscF9uYW1lX2NtZF9pbnNlcnQnKSwgdCgnaGVscF9kZXNjX2NtZF9pbnNlcnQnKSwgbnVsbF0sXG4gICAgICBbdCgnaGVscF9uYW1lX2NtZF90ZW1wbGF0ZScpLCB0KCdoZWxwX2Rlc2NfY21kX3RlbXBsYXRlJyksIG51bGxdLFxuICAgICAgW3QoJ2hlbHBfbmFtZV9jbWRfd3JhcCcpLCB0KCdoZWxwX2Rlc2NfY21kX3dyYXAnKSwgbnVsbF0sXG4gICAgICBbdCgnaGVscF9uYW1lX2NtZF9nYXRlJyksIHQoJ2hlbHBfZGVzY19jbWRfZ2F0ZScpLCBudWxsXVxuICAgIF0gfSxcbiAgICB7IHRpdGxlOiB0KCdoZWxwX3NlY19zZXQnKSwgaXRlbXM6IFtcbiAgICAgIFt0KCdoZWxwX25hbWVfc2V0X2xpbScpLCB0KCdoZWxwX2Rlc2Nfc2V0X2xpbScpLCBudWxsXSxcbiAgICAgIFt0KCdoZWxwX25hbWVfc2V0X2Rpc3AnKSwgdCgnaGVscF9kZXNjX3NldF9kaXNwJyksIG51bGxdLFxuICAgICAgW3QoJ2hlbHBfbmFtZV9zZXRfdGltZScpLCB0KCdoZWxwX2Rlc2Nfc2V0X3RpbWUnKSwgbnVsbF0sXG4gICAgICBbdCgnaGVscF9uYW1lX3NldF9ncmFwaCcpLCB0KCdoZWxwX2Rlc2Nfc2V0X2dyYXBoJyksIG51bGxdLFxuICAgICAgW3QoJ2hlbHBfbmFtZV9zZXRfZXhwJyksIHQoJ2hlbHBfZGVzY19zZXRfZXhwJyksIG51bGxdXG4gICAgXSB9XG4gIF07XG5cbiAgY29uc3Qgem9uZSA9IGgoXCJkaXZcIiwgXCJsZy1oZWxwXCIsIHBhcmVudCk7XG4gIGgoXCJkaXZcIiwgXCJsZy1oZWxwLXRpdGxlXCIsIHpvbmUsIHQoJ2hlbHBfdGl0bGUnKSk7XG4gIEhFTFAuZm9yRWFjaCgoc2VjKSA9PiB7XG4gICAgY29uc3QgYm94ID0gaChcImRpdlwiLCBcImxnLWhlbHAtc2VjXCIsIHpvbmUpO1xuICAgIGgoXCJkaXZcIiwgXCJsZy10aXRsZVwiLCBib3gsIHNlYy50aXRsZSk7XG4gICAgaWYgKHNlYy5ub3RlKSBoKFwiZGl2XCIsIFwibGctbm90ZVwiLCBib3gsIHNlYy5ub3RlKTtcbiAgICBzZWMuaXRlbXMuZm9yRWFjaCgoW25hbWUsIGRlc2MsIGV4YW1wbGVdKSA9PiB7XG4gICAgICBpZiAoIWV4YW1wbGUpIHtcbiAgICAgICAgY29uc3Qgcm93ID0gaChcImRpdlwiLCBcImxnLWhlbHAtcm93XCIsIGJveCk7XG4gICAgICAgIGgoXCJiXCIsIFwiXCIsIHJvdywgbmFtZSk7XG4gICAgICAgIGgoXCJzcGFuXCIsIFwiXCIsIHJvdywgXCIgLSBcIiArIGRlc2MpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBkZXQgPSBoKFwiZGV0YWlsc1wiLCBcImxnLWhlbHAtaXRlbVwiLCBib3gpO1xuICAgICAgY29uc3Qgc3VtID0gaChcInN1bW1hcnlcIiwgXCJcIiwgZGV0KTtcbiAgICAgIGgoXCJiXCIsIFwiXCIsIHN1bSwgbmFtZSk7XG4gICAgICBoKFwic3BhblwiLCBcIlwiLCBzdW0sIFwiIC0gXCIgKyBkZXNjKTtcbiAgICAgIGxldCBkb25lID0gZmFsc2U7XG4gICAgICBkZXQuYWRkRXZlbnRMaXN0ZW5lcihcInRvZ2dsZVwiLCAoKSA9PiB7XG4gICAgICAgIGlmICghZGV0Lm9wZW4gfHwgZG9uZSkgcmV0dXJuO1xuICAgICAgICBkb25lID0gdHJ1ZTtcbiAgICAgICAgaChcInByZVwiLCBcImxnLWhlbHAtY29kZVwiLCBkZXQsIGV4YW1wbGUpO1xuICAgICAgICBoKFwiYnV0dG9uXCIsIFwibGctc21hbGxcIiwgZGV0LCBcImNvcHkgZXhhbXBsZVwiKS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4gY29weShcImBgYGxvZ2ljXFxuXCIgKyBleGFtcGxlICsgXCJcXG5gYGBcIikpO1xuICAgICAgICByZW5kZXJCbG9jayhleGFtcGxlLCBoKFwiZGl2XCIsIFwibGctaGVscC1saXZlXCIsIGRldCksIHBsdWdpbik7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfSk7XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy9jb3JlL2J1YmJsZXMuanNcbmltcG9ydCB7IEdBVEVTIH0gZnJvbSBcIi4vZ2F0ZXMuanNcIjtcbmV4cG9ydCBjb25zdCBEVUFMX1NIQVBFID0geyBBTkQ6IFwiT1JcIiwgT1I6IFwiQU5EXCIsIEJVRjogXCJCVUZcIiwgWE9SOiBcIlhPUlwiIH07XG5leHBvcnQgY29uc3QgYmFzZVJlcCA9IChnKSA9PiB7XG4gIGNvbnN0IHNwID0gR0FURVNbZy50eXBlXTtcbiAgcmV0dXJuIHsgc2hhcGU6IHNwLnNoYXBlLCBvdXQ6ICtzcC5pbnYsIGluczogZy5pbnMubWFwKCgpID0+IDApLCBmaXhlZDogc3Auc2hhcGUgPT09IFwiWE9SXCIgfTtcbn07XG5leHBvcnQgY29uc3QgZmxpcFJlcCA9IChyKSA9PiB7XG4gIHIuc2hhcGUgPSBEVUFMX1NIQVBFW3Iuc2hhcGVdO1xuICByLm91dCBePSAxO1xuICByLmlucyA9IHIuaW5zLm1hcCgoYikgPT4gYiBeIDEpO1xufTtcbmV4cG9ydCBmdW5jdGlvbiBidWJibGVGb3JtcyhjLCBmbGlwcykge1xuICBjb25zdCByZXBzID0gLyogQF9fUFVSRV9fICovIG5ldyBNYXAoKTtcbiAgYy5nYXRlcy5mb3JFYWNoKChnKSA9PiByZXBzLnNldChnLCBiYXNlUmVwKGcpKSk7XG4gIGNvbnN0IGNvbnMgPSB7fTtcbiAgYy5nYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKChuLCBpKSA9PiB7XG4gICAgKGNvbnNbbl0gPSBjb25zW25dIHx8IFtdKS5wdXNoKFtnLCBpXSk7XG4gIH0pKTtcbiAgZm9yIChsZXQgayA9IGMub3JkZXIubGVuZ3RoIC0gMTsgayA+PSAwOyBrLS0pIHtcbiAgICBjb25zdCBnID0gYy5vcmRlcltrXSwgciA9IHJlcHMuZ2V0KGcpO1xuICAgIGlmIChyLmZpeGVkKSBjb250aW51ZTtcbiAgICBjb25zdCBsaXN0ID0gY29uc1tnLm91dF0gfHwgW107XG4gICAgbGV0IG9uZXMgPSAwO1xuICAgIGxpc3QuZm9yRWFjaCgoW2NnLCBpXSkgPT4ge1xuICAgICAgb25lcyArPSByZXBzLmdldChjZykuaW5zW2ldO1xuICAgIH0pO1xuICAgIGNvbnN0IHdhbnQgPSBsaXN0Lmxlbmd0aCAmJiBvbmVzICogMiA+IGxpc3QubGVuZ3RoID8gMSA6IDA7XG4gICAgaWYgKHIub3V0ICE9PSB3YW50KSBmbGlwUmVwKHIpO1xuICB9XG4gIGlmIChmbGlwcykgZmxpcHMuZm9yRWFjaCgoZykgPT4ge1xuICAgIGNvbnN0IHIgPSByZXBzLmdldChnKTtcbiAgICBpZiAociAmJiAhci5maXhlZCkgZmxpcFJlcChyKTtcbiAgfSk7XG4gIHJldHVybiByZXBzO1xufVxuZXhwb3J0IGZ1bmN0aW9uIG1hdGNoZWRCdWJibGVOZXRzKGMsIHJlcHMpIHtcbiAgY29uc3QgbWF0Y2hlZCA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2V0KCk7XG4gIGMuZ2F0ZXMuZm9yRWFjaCgoZCkgPT4ge1xuICAgIGlmICghcmVwcy5nZXQoZCkub3V0KSByZXR1cm47XG4gICAgbGV0IG4gPSAwLCBvayA9IHRydWU7XG4gICAgYy5nYXRlcy5mb3JFYWNoKChnKSA9PiBnLmlucy5mb3JFYWNoKCh4LCBpKSA9PiB7XG4gICAgICBpZiAoeCAhPT0gZC5vdXQpIHJldHVybjtcbiAgICAgIG4rKztcbiAgICAgIGlmICghcmVwcy5nZXQoZykuaW5zW2ldKSBvayA9IGZhbHNlO1xuICAgIH0pKTtcbiAgICBpZiAobiAmJiBvaykgbWF0Y2hlZC5hZGQoZC5vdXQpO1xuICB9KTtcbiAgcmV0dXJuIG1hdGNoZWQ7XG59XG5cbiIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvdWkvbGF5b3V0LmpzXG5pbXBvcnQgeyBjbGFtcCB9IGZyb20gXCIuLi9jb3JlL2NvbnN0YW50cy5qc1wiO1xuXG5leHBvcnQgY29uc3QgTEVGVCA9IDkwO1xuZXhwb3J0IGNvbnN0IEdBVEVfVyA9IDY0O1xuZXhwb3J0IGNvbnN0IFRPUCA9IDM0O1xuZXhwb3J0IGNvbnN0IEJVQkJMRV9SID0gNS41O1xuZXhwb3J0IGNvbnN0IEFOSU1fTVMgPSA0NTA7XG5cbmV4cG9ydCBmdW5jdGlvbiBnYXRlUGF0aChzaGFwZSwgSCkge1xuICBjb25zdCByID0gSCAvIDI7XG4gIHN3aXRjaCAoc2hhcGUpIHtcbiAgICBjYXNlIFwiQU5EXCI6IHJldHVybiBgTTAsMCBIJHs1MiAtIHJ9IEEke3J9LCR7cn0gMCAwIDEgJHs1MiAtIHJ9LCR7SH0gSDAgWmA7XG4gICAgY2FzZSBcIk9SXCI6XG4gICAgY2FzZSBcIlhPUlwiOiByZXR1cm4gYE0wLDAgUTMyLDAgNTIsJHtyfSBRMzIsJHtIfSAwLCR7SH0gUTE0LCR7cn0gMCwwIFpgO1xuICAgIGNhc2UgXCJNVVhcIjogcmV0dXJuIGBNMCwwIEw1Miwke0ggKiAwLjJ9IEw1Miwke0ggKiAwLjh9IEwwLCR7SH0gWmA7XG4gICAgZGVmYXVsdDogcmV0dXJuIGBNMCwwIEw1Miwke3J9IEwwLCR7SH0gWmA7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IENIX0ZJUlNUID0gMTg7XG5leHBvcnQgY29uc3QgQ0hfU1RFUCA9IDY7XG5leHBvcnQgY29uc3QgQ0hfTUFSR0lOID0gMTQ7XG5leHBvcnQgY29uc3QgbGFuZVkgPSAobGFuZSkgPT4gNiArIDYgKiBsYW5lO1xuZXhwb3J0IGNvbnN0IGNoYW5uZWxOZWVkID0gKHRyYWNrcykgPT4gQ0hfRklSU1QgKyBDSF9TVEVQICogTWF0aC5tYXgoMCwgdHJhY2tzIC0gMSkgKyBDSF9NQVJHSU47XG5cbmV4cG9ydCBmdW5jdGlvbiBsYXlvdXQoYywgZ2VvKSB7XG4gIGNvbnN0IFNQID0gNDAgKyBnZW8udmdhcCwgR0FQID0gZ2VvLnZnYXAsIFQwID0gVE9QICsgKGdlby50b3BQYWQgfHwgMCk7XG4gIGNvbnN0IGxldmVsID0ge30sIGN5ID0ge307XG4gIGMuaW5wdXRzLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICBsZXZlbFtuXSA9IDA7XG4gICAgY3lbbl0gPSBUMCArIGkgKiBTUDtcbiAgfSk7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4ge1xuICAgIGcubGV2ZWwgPSAxICsgTWF0aC5tYXgoLi4uZy5pbnMubWFwKCh4KSA9PiBsZXZlbFt4XSkpO1xuICAgIGxldmVsW2cub3V0XSA9IGcubGV2ZWw7XG4gICAgZy5IID0gTWF0aC5tYXgoNDQsIDE0ICogKGcuaW5zLmxlbmd0aCArIDEpKTtcbiAgfSk7XG4gIGNvbnN0IG1heEwgPSBjLm9yZGVyLmxlbmd0aCA/IE1hdGgubWF4KC4uLmMub3JkZXIubWFwKChnKSA9PiBnLmxldmVsKSkgOiAwO1xuICBjb25zdCBjb2xYID0ge307XG4gIGZvciAobGV0IEwgPSAxOyBMIDw9IG1heEw7IEwrKykge1xuICAgIGNvbnN0IG5lZWQgPSBnZW8uZ2FwQmVmb3JlICYmIGdlby5nYXBCZWZvcmVbTF0gfHwgMDtcbiAgICBjb2xYW0xdID0gTCA9PT0gMSA/IExFRlQgKyBNYXRoLm1heCg3MCwgbmVlZCkgOiBjb2xYW0wgLSAxXSArIEdBVEVfVyArIE1hdGgubWF4KGdlby5oZ2FwLCBuZWVkKTtcbiAgfVxuICBjLm9yZGVyLmZvckVhY2goKGcpID0+IHsgZy54MCA9IGNvbFhbZy5sZXZlbF07IH0pO1xuICBsZXQgYm90dG9tID0gVDAgKyBNYXRoLm1heCgwLCBjLmlucHV0cy5sZW5ndGggLSAxKSAqIFNQICsgMTI7XG4gIGZvciAobGV0IEwgPSAxOyBMIDw9IG1heEw7IEwrKykge1xuICAgIGNvbnN0IGdzID0gYy5vcmRlci5maWx0ZXIoKGcpID0+IGcubGV2ZWwgPT09IEwpO1xuICAgIGdzLmZvckVhY2goKGcpID0+IHtcbiAgICAgIGcud2FudCA9IGcuaW5zLnJlZHVjZSgoYSwgeCkgPT4gYSArIGN5W3hdLCAwKSAvIGcuaW5zLmxlbmd0aDtcbiAgICB9KTtcbiAgICBncy5zb3J0KChhLCBiKSA9PiBhLndhbnQgLSBiLndhbnQpO1xuICAgIGxldCBwcmV2Qm90dG9tID0gLUluZmluaXR5O1xuICAgIGdzLmZvckVhY2goKGcpID0+IHtcbiAgICAgIGNvbnN0IHRvcCA9IE1hdGgubWF4KGcud2FudCAtIGcuSCAvIDIsIHByZXZCb3R0b20gKyBHQVAgKyAxNCk7XG4gICAgICBnLmN5ID0gdG9wICsgZy5IIC8gMjtcbiAgICAgIHByZXZCb3R0b20gPSB0b3AgKyBnLkg7XG4gICAgICBjeVtnLm91dF0gPSBnLmN5O1xuICAgICAgYm90dG9tID0gTWF0aC5tYXgoYm90dG9tLCBwcmV2Qm90dG9tKTtcbiAgICB9KTtcbiAgfVxuICBsZXQgcmlnaHQgPSBMRUZUICsgNDA7XG4gIGMub3JkZXIuZm9yRWFjaCgoZykgPT4geyByaWdodCA9IE1hdGgubWF4KHJpZ2h0LCBnLngwICsgR0FURV9XICsgMTYpOyB9KTtcbiAgYy5vdXRwdXRzLmZvckVhY2goKG4pID0+IHtcbiAgICByaWdodCA9IE1hdGgubWF4KHJpZ2h0LCBjLmRyaXZlcltuXS54MCArIEdBVEVfVyArIDUyICsgbi5sZW5ndGggKiA4ICsgMTIpO1xuICB9KTtcbiAgcmV0dXJuIHsgY3ksIG1heEwsIHdpZHRoOiByaWdodCwgaGVpZ2h0OiBib3R0b20gKyBUT1AgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHdpcmVDaGFubmVsKGcsIGksIGhnYXApIHtcbiAgY29uc3QgbiA9IGcuaW5zLmxlbmd0aCwgYXZhaWwgPSBNYXRoLm1heCgxMCwgaGdhcCAtIDYpLCBmaXJzdCA9IE1hdGgubWluKDIwLCBhdmFpbCAvIDIpO1xuICBjb25zdCBzdGVwID0gbiA+IDEgPyBNYXRoLm1pbig3LCAoYXZhaWwgLSBmaXJzdCkgLyAobiAtIDEpKSA6IDA7XG4gIHJldHVybiBnLngwIC0gZmlyc3QgLSBzdGVwICogaTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYW5Sb3V0ZXMoYywgTCwgaGdhcCkge1xuICBjb25zdCBib3hlcyA9IGMub3JkZXIubWFwKChnKSA9PiAoeyBnLCB4MDogZy54MCAtIDIsIHgxOiBnLngwICsgR0FURV9XICsgMiwgeTA6IGcuY3kgLSBnLkggLyAyIC0gMTQsIHkxOiBnLmN5ICsgZy5IIC8gMiArIDE2IH0pKTtcbiAgY29uc3Qgcm91dGVzID0gbmV3IE1hcCgpO1xuICBsZXQgbGFuZXMgPSAwO1xuICBjLm9yZGVyLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKHNpZywgaSkgPT4ge1xuICAgIGNvbnN0IGQgPSBjLmRyaXZlcltzaWddO1xuICAgIGNvbnN0IGF4ID0gZCA/IGQueDAgKyBHQVRFX1cgOiBMRUZULCBheSA9IGQgPyBkLmN5IDogTC5jeVtzaWddLCBteCA9IHdpcmVDaGFubmVsKGcsIGksIGhnYXApO1xuICAgIGlmIChib3hlcy5zb21lKChiKSA9PiBiLmcgIT09IGcgJiYgYi5nICE9PSBkICYmIGIueDEgPiBheCArIDIgJiYgYi54MCA8IG14ICYmIGF5ID4gYi55MCAmJiBheSA8IGIueTEpKSB7XG4gICAgICByb3V0ZXMuc2V0KGcub3V0ICsgXCI6XCIgKyBpLCB7IGxhbmU6IGxhbmVzICUgNSB9KTtcbiAgICAgIGxhbmVzKys7XG4gICAgfVxuICB9KSk7XG4gIHJldHVybiB7IHJvdXRlcywgbGFuZXM6IE1hdGgubWluKGxhbmVzLCA1KSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGxhbkNoYW5uZWxzKGMsIEwsIHBsYW4pIHtcbiAgY29uc3QgYnlMZXZlbCA9IG5ldyBNYXAoKTtcbiAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiB7XG4gICAgaWYgKCFieUxldmVsLmhhcyhnLmxldmVsKSkgYnlMZXZlbC5zZXQoZy5sZXZlbCwgW10pO1xuICAgIGJ5TGV2ZWwuZ2V0KGcubGV2ZWwpLnB1c2goZyk7XG4gIH0pO1xuICBjb25zdCB0cmFja09mID0gbmV3IE1hcCgpLCB0cmFja3MgPSB7fSwgbmV0cyA9IHt9O1xuICBmb3IgKGNvbnN0IFtsdmwsIGdhdGVzXSBvZiBieUxldmVsKSB7XG4gICAgY29uc3QgcGVyTmV0ID0gbmV3IE1hcCgpO1xuICAgIGdhdGVzLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKHNpZywgaSkgPT4ge1xuICAgICAgY29uc3Qga2V5ID0gZy5vdXQgKyBcIjpcIiArIGksIGQgPSBjLmRyaXZlcltzaWddLCByb3V0ZSA9IHBsYW4ucm91dGVzLmdldChrZXkpO1xuICAgICAgY29uc3QgYXkgPSByb3V0ZSA/IGxhbmVZKHJvdXRlLmxhbmUpIDogZCA/IGQuY3kgOiBMLmN5W3NpZ107XG4gICAgICBjb25zdCBweSA9IGcuY3kgLSBnLkggLyAyICsgZy5IICogKGkgKyAxKSAvIChnLmlucy5sZW5ndGggKyAxKTtcbiAgICAgIGlmICghcGVyTmV0LmhhcyhzaWcpKSBwZXJOZXQuc2V0KHNpZywgeyBzaWcsIGxvOiBJbmZpbml0eSwgaGk6IC1JbmZpbml0eSwga2V5czogW10sIHRyYWNrOiAwIH0pO1xuICAgICAgY29uc3QgbiA9IHBlck5ldC5nZXQoc2lnKTtcbiAgICAgIG4ubG8gPSBNYXRoLm1pbihuLmxvLCBheSwgcHkpO1xuICAgICAgbi5oaSA9IE1hdGgubWF4KG4uaGksIGF5LCBweSk7XG4gICAgICBuLmtleXMucHVzaChrZXkpO1xuICAgIH0pKTtcbiAgICBjb25zdCBsaXN0ID0gWy4uLnBlck5ldC52YWx1ZXMoKV0uc29ydCgoYSwgYikgPT4gYS5sbyAtIGIubG8gfHwgYS5oaSAtIGIuaGkpO1xuICAgIGNvbnN0IGVuZHMgPSBbXTtcbiAgICBsaXN0LmZvckVhY2goKG4pID0+IHtcbiAgICAgIGlmIChuLmhpIC0gbi5sbyA+PSAxKSB7XG4gICAgICAgIGxldCB0ID0gZW5kcy5maW5kSW5kZXgoKGVuZCkgPT4gZW5kIDwgbi5sbyAtIDUpO1xuICAgICAgICBpZiAodCA8IDApIHtcbiAgICAgICAgICB0ID0gZW5kcy5sZW5ndGg7XG4gICAgICAgICAgZW5kcy5wdXNoKC1JbmZpbml0eSk7XG4gICAgICAgIH1cbiAgICAgICAgZW5kc1t0XSA9IG4uaGk7XG4gICAgICAgIG4udHJhY2sgPSB0O1xuICAgICAgfVxuICAgICAgbi5rZXlzLmZvckVhY2goKGspID0+IHRyYWNrT2Yuc2V0KGssIG4udHJhY2spKTtcbiAgICB9KTtcbiAgICB0cmFja3NbbHZsXSA9IE1hdGgubWF4KDEsIGVuZHMubGVuZ3RoKTtcbiAgICBuZXRzW2x2bF0gPSBsaXN0O1xuICB9XG4gIHJldHVybiB7IHRyYWNrT2YsIHRyYWNrcywgbmV0cyB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc29sdmVHYXAoYywgdmdhcCwgdGFyZ2V0Vykge1xuICBjb25zdCBMMCA9IGxheW91dChjLCB7IGhnYXA6IDkwLCB2Z2FwIH0pO1xuICBpZiAoTDAubWF4TCA8IDIpIHJldHVybiA5MDtcbiAgcmV0dXJuIGNsYW1wKDkwICsgKHRhcmdldFcgLSBMMC53aWR0aCkgLyAoTDAubWF4TCAtIDEpLCA0MCwgMWUzKTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2V4cG9ydC1pbWFnZS5qc1xuaW1wb3J0IHsgTWVudSwgTm90aWNlIH0gZnJvbSBcIm9ic2lkaWFuXCI7XG5pbXBvcnQgeyBoLCBTVkdOUyB9IGZyb20gXCIuL2RvbS5qc1wiO1xuaW1wb3J0IHsgdCB9IGZyb20gXCIuLi9pMThuLmpzXCI7XG5cbnZhciBTVFlMRV9QUk9QUyA9IFtcbiAgXCJmaWxsXCIsIFwiZmlsbC1vcGFjaXR5XCIsIFwic3Ryb2tlXCIsIFwic3Ryb2tlLXdpZHRoXCIsIFwic3Ryb2tlLW9wYWNpdHlcIiwgXG4gIFwic3Ryb2tlLWxpbmVqb2luXCIsIFwic3Ryb2tlLWxpbmVjYXBcIiwgXCJzdHJva2UtZGFzaGFycmF5XCIsIFwib3BhY2l0eVwiLCBcbiAgXCJmb250LXNpemVcIiwgXCJmb250LWZhbWlseVwiLCBcImZvbnQtd2VpZ2h0XCIsIFwidGV4dC1hbmNob3JcIlxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIHN2Z1NuYXBzaG90KHN2Zykge1xuICBjb25zdCBjbG9uZSA9IHN2Zy5jbG9uZU5vZGUodHJ1ZSk7XG4gIGNvbnN0IHNyYyA9IFtzdmcsIC4uLnN2Zy5xdWVyeVNlbGVjdG9yQWxsKFwiKlwiKV0sIGRzdCA9IFtjbG9uZSwgLi4uY2xvbmUucXVlcnlTZWxlY3RvckFsbChcIipcIildO1xuICBzcmMuZm9yRWFjaCgoZWwsIGkpID0+IHtcbiAgICBjb25zdCBjcyA9IGdldENvbXB1dGVkU3R5bGUoZWwpO1xuICAgIFNUWUxFX1BST1BTLmZvckVhY2goKHApID0+IHtcbiAgICAgIGNvbnN0IHYgPSBjcy5nZXRQcm9wZXJ0eVZhbHVlKHApO1xuICAgICAgaWYgKHYpIGRzdFtpXS5zdHlsZS5zZXRQcm9wZXJ0eShwLCB2KTtcbiAgICB9KTtcbiAgICBkc3RbaV0ucmVtb3ZlQXR0cmlidXRlKFwiY2xhc3NcIik7XG4gIH0pO1xuICBjbG9uZS5zdHlsZS5yZW1vdmVQcm9wZXJ0eShcIm1heC13aWR0aFwiKTtcbiAgY29uc3QgdmIgPSBjbG9uZS5nZXRBdHRyaWJ1dGUoXCJ2aWV3Qm94XCIpLnNwbGl0KC9cXHMrLykubWFwKE51bWJlcik7XG4gIGNvbnN0IGJnID0gKGdldENvbXB1dGVkU3R5bGUoZG9jdW1lbnQuYm9keSkuZ2V0UHJvcGVydHlWYWx1ZShcIi0tYmFja2dyb3VuZC1wcmltYXJ5XCIpIHx8IFwiXCIpLnRyaW0oKSB8fCBcIiNmZmZmZmZcIjtcbiAgY29uc3QgcmVjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhTVkdOUywgXCJyZWN0XCIpO1xuICByZWN0LnNldEF0dHJpYnV0ZShcInhcIiwgMCk7XG4gIHJlY3Quc2V0QXR0cmlidXRlKFwieVwiLCAwKTtcbiAgcmVjdC5zZXRBdHRyaWJ1dGUoXCJ3aWR0aFwiLCB2YlsyXSk7XG4gIHJlY3Quc2V0QXR0cmlidXRlKFwiaGVpZ2h0XCIsIHZiWzNdKTtcbiAgcmVjdC5zZXRBdHRyaWJ1dGUoXCJmaWxsXCIsIGJnKTtcbiAgY2xvbmUuaW5zZXJ0QmVmb3JlKHJlY3QsIGNsb25lLmZpcnN0Q2hpbGQpO1xuICBjbG9uZS5zZXRBdHRyaWJ1dGUoXCJ4bWxuc1wiLCBTVkdOUyk7XG4gIGNsb25lLnNldEF0dHJpYnV0ZShcIndpZHRoXCIsIHZiWzJdKTtcbiAgY2xvbmUuc2V0QXR0cmlidXRlKFwiaGVpZ2h0XCIsIHZiWzNdKTtcbiAgcmV0dXJuIHsgdGV4dDogbmV3IFhNTFNlcmlhbGl6ZXIoKS5zZXJpYWxpemVUb1N0cmluZyhjbG9uZSksIHdpZHRoOiB2YlsyXSwgaGVpZ2h0OiB2YlszXSB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc3ZnVG9Qbmcoc25hcCwgc2NhbGUpIHtcbiAgY29uc3QgdXJsID0gVVJMLmNyZWF0ZU9iamVjdFVSTChuZXcgQmxvYihbc25hcC50ZXh0XSwgeyB0eXBlOiBcImltYWdlL3N2Zyt4bWw7Y2hhcnNldD11dGYtOFwiIH0pKTtcbiAgdHJ5IHtcbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBhd2FpdCBuZXcgUHJvbWlzZSgocmVzLCByZWopID0+IHtcbiAgICAgIGltZy5vbmxvYWQgPSByZXM7XG4gICAgICBpbWcub25lcnJvciA9ICgpID0+IHJlaihuZXcgRXJyb3IoXCJjb3VsZCBub3QgcmVuZGVyIHRoZSBpbWFnZVwiKSk7XG4gICAgICBpbWcuc3JjID0gdXJsO1xuICAgIH0pO1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoXCJjYW52YXNcIik7XG4gICAgY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZChzbmFwLndpZHRoICogc2NhbGUpO1xuICAgIGNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHNuYXAuaGVpZ2h0ICogc2NhbGUpO1xuICAgIGNhbnZhcy5nZXRDb250ZXh0KFwiMmRcIikuZHJhd0ltYWdlKGltZywgMCwgMCwgY2FudmFzLndpZHRoLCBjYW52YXMuaGVpZ2h0KTtcbiAgICByZXR1cm4gYXdhaXQgbmV3IFByb21pc2UoKHJlcykgPT4gY2FudmFzLnRvQmxvYihyZXMsIFwiaW1hZ2UvcG5nXCIpKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBVUkwucmV2b2tlT2JqZWN0VVJMKHVybCk7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVUb1ZhdWx0KGFwcCwgYmFzZU5hbWUsIGV4dCwgYnVmZmVyKSB7XG4gIGNvbnN0IHN0YW1wID0gKG5ldyBEYXRlKCkpLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTkpLnJlcGxhY2UoL1s6VF0vZywgXCItXCIpO1xuICBjb25zdCBmaWxlbmFtZSA9IGAke2Jhc2VOYW1lfS0ke3N0YW1wfS4ke2V4dH1gO1xuICBsZXQgcGF0aCA9IGZpbGVuYW1lO1xuICB0cnkge1xuICAgIGlmIChhcHAuZmlsZU1hbmFnZXIgJiYgYXBwLmZpbGVNYW5hZ2VyLmdldEF2YWlsYWJsZVBhdGhGb3JBdHRhY2htZW50KSB7XG4gICAgICBwYXRoID0gYXdhaXQgYXBwLmZpbGVNYW5hZ2VyLmdldEF2YWlsYWJsZVBhdGhGb3JBdHRhY2htZW50KGZpbGVuYW1lKTtcbiAgICB9XG4gIH0gY2F0Y2ggKGUpIHtcbiAgICBwYXRoID0gZmlsZW5hbWU7XG4gIH1cbiAgYXdhaXQgYXBwLnZhdWx0LmNyZWF0ZUJpbmFyeShwYXRoLCBidWZmZXIpO1xuICBuZXcgTm90aWNlKHQoJ2V4cG9ydF9zYXZlZCcsIHBhdGgpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFkZEV4cG9ydEJ1dHRvbihoZWFkLCBhcHAsIGdldFN2ZywgYmFzZU5hbWUpIHtcbiAgaWYgKCFhcHAgfHwgdHlwZW9mIE1lbnUgPT09IFwidW5kZWZpbmVkXCIpIHJldHVybjtcbiAgY29uc3QgYnRuID0gaChcImJ1dHRvblwiLCBcImxnLXNtYWxsXCIsIGhlYWQsIFwiZXhwb3J0XCIpO1xuICBidG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIChldnQpID0+IHtcbiAgICBjb25zdCBzdmcgPSBnZXRTdmcoKTtcbiAgICBpZiAoIXN2ZykgcmV0dXJuO1xuICAgIGNvbnN0IHJ1biA9IChmbikgPT4gYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgZm4oc3ZnU25hcHNob3Qoc3ZnKSk7XG4gICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgIG5ldyBOb3RpY2UodCgnZXhwb3J0X2ZhaWxlZCcsIGUubWVzc2FnZSkpO1xuICAgICAgfVxuICAgIH07XG4gICAgY29uc3QgbWVudSA9IG5ldyBNZW51KCk7XG4gICAgbWVudS5hZGRJdGVtKChpKSA9PiBpLnNldFRpdGxlKHQoJ2V4cG9ydF9zYXZlX3BuZycpKS5zZXRJY29uKFwiaW1hZ2VcIikub25DbGljayhydW4oYXN5bmMgKHNuYXApID0+IHtcbiAgICAgIGNvbnN0IGJsb2IgPSBhd2FpdCBzdmdUb1BuZyhzbmFwLCAyKTtcbiAgICAgIGF3YWl0IHNhdmVUb1ZhdWx0KGFwcCwgYmFzZU5hbWUsIFwicG5nXCIsIGF3YWl0IGJsb2IuYXJyYXlCdWZmZXIoKSk7XG4gICAgfSkpKTtcbiAgICBtZW51LmFkZEl0ZW0oKGkpID0+IGkuc2V0VGl0bGUodCgnZXhwb3J0X3NhdmVfc3ZnJykpLnNldEljb24oXCJmaWxlLWNvZGVcIikub25DbGljayhydW4oYXN5bmMgKHNuYXApID0+IHtcbiAgICAgIGF3YWl0IHNhdmVUb1ZhdWx0KGFwcCwgYmFzZU5hbWUsIFwic3ZnXCIsIG5ldyBUZXh0RW5jb2RlcigpLmVuY29kZShzbmFwLnRleHQpLmJ1ZmZlcik7XG4gICAgfSkpKTtcbiAgICBtZW51LmFkZEl0ZW0oKGkpID0+IGkuc2V0VGl0bGUodCgnZXhwb3J0X2NvcHlfcG5nJykpLnNldEljb24oXCJjb3B5XCIpLm9uQ2xpY2socnVuKGFzeW5jIChzbmFwKSA9PiB7XG4gICAgICBjb25zdCBibG9iID0gYXdhaXQgc3ZnVG9Qbmcoc25hcCwgMik7XG4gICAgICBpZiAodHlwZW9mIENsaXBib2FyZEl0ZW0gPT09IFwidW5kZWZpbmVkXCIgfHwgIW5hdmlnYXRvci5jbGlwYm9hcmQgfHwgIW5hdmlnYXRvci5jbGlwYm9hcmQud3JpdGUpIHtcbiAgICAgICAgbmV3IE5vdGljZSh0KCdleHBvcnRfbm90X3N1cHBvcnRlZCcpKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZShbbmV3IENsaXBib2FyZEl0ZW0oeyBcImltYWdlL3BuZ1wiOiBibG9iIH0pXSk7XG4gICAgICBuZXcgTm90aWNlKHQoJ2V4cG9ydF9pbWFnZV9jb3BpZWQnKSk7XG4gICAgfSkpKTtcbiAgICBtZW51LnNob3dBdE1vdXNlRXZlbnQoZXZ0KTtcbiAgfSk7XG59IiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS9kaWFncmFtLmpzXG5pbXBvcnQgeyBjcmVhdGVTaW0gfSBmcm9tIFwiLi4vY29yZS9zaW0uanNcIjtcbmltcG9ydCB7IGJ1YmJsZUZvcm1zLCBtYXRjaGVkQnViYmxlTmV0cywgYmFzZVJlcCB9IGZyb20gXCIuLi9jb3JlL2J1YmJsZXMuanNcIjtcbmltcG9ydCB7IGxheW91dCwgcGxhblJvdXRlcywgcGxhbkNoYW5uZWxzLCBjaGFubmVsTmVlZCwgR0FURV9XLCBMRUZULCBCVUJCTEVfUiwgQ0hfRklSU1QsIENIX1NURVAsIGdhdGVQYXRoLCBzb2x2ZUdhcCwgQU5JTV9NUyB9IGZyb20gXCIuL2xheW91dC5qc1wiO1xuaW1wb3J0IHsgaCwgcywgY2xpY2thYmxlLCBsYXRlciB9IGZyb20gXCIuL2RvbS5qc1wiO1xuaW1wb3J0IHsgYWRkRXhwb3J0QnV0dG9uIH0gZnJvbSBcIi4vZXhwb3J0LWltYWdlLmpzXCI7XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEaWFncmFtKGMsIHBhcmVudCwgY3R4KSB7XG4gIGNvbnN0IGZsaXBzID0gbmV3IFNldCgpO1xuICBsZXQgcmVwcyA9IG51bGwsIG1hdGNoZWQgPSBuZXcgU2V0KCk7XG4gIGNvbnN0IGNvbXB1dGVSZXBzID0gKCkgPT4ge1xuICAgIGlmIChjdHguYnViYmxlcykge1xuICAgICAgcmVwcyA9IGJ1YmJsZUZvcm1zKGMsIGZsaXBzKTtcbiAgICAgIG1hdGNoZWQgPSBtYXRjaGVkQnViYmxlTmV0cyhjLCByZXBzKTtcbiAgICB9XG4gIH07XG4gIGNvbXB1dGVSZXBzKCk7XG4gIGNvbnN0IHJlcE9mID0gKGcpID0+IHJlcHMgPyByZXBzLmdldChnKSA6IGJhc2VSZXAoZyk7XG4gIGNvbnN0IGZhbiA9IHt9O1xuICBjLmdhdGVzLmZvckVhY2goKGcpID0+IGcuaW5zLmZvckVhY2goKG4pID0+IHtcbiAgICBmYW5bbl0gPSAoZmFuW25dIHx8IDApICsgMTtcbiAgfSkpO1xuICBcbiAgY29uc3Qgc2ltID0gY3JlYXRlU2ltKFxuICAgIGMsXG4gICAgY3R4LmdldERlbGF5LFxuICAgIChzaWcsIHYpID0+IHtcbiAgICAgIHBhaW50KCk7XG4gICAgICBzcGF3bihzaWcsIHYpO1xuICAgICAgaWYgKGN0eC5vbkNoYW5nZSkgY3R4Lm9uQ2hhbmdlKHNpZywgdik7XG4gICAgfSxcbiAgICAoKSA9PiBwYWludCgpXG4gICk7XG4gIFxuICBjb25zdCBib3ggPSBoKFwiZGl2XCIsIFwibGctZGlhZ3JhbVwiLCBwYXJlbnQpO1xuICBjb25zdCBoZWFkID0gaChcImRpdlwiLCBcImxnLXRpdGxlXCIsIGJveCk7XG4gIGgoXCJzcGFuXCIsIFwiXCIsIGhlYWQsIGN0eC50aXRsZSB8fCBcIkNpcmN1aXRcIik7XG4gIGxldCBzdmdFbCA9IG51bGw7XG4gIFxuICBpZiAoY3R4LmJ1YmJsZXMpIHtcbiAgICBoKFwic3BhblwiLCBcImxnLW11dGVkLXRleHRcIiwgaGVhZCwgXCIgIGNsaWNrIGEgZ2F0ZSB0byBmbGlwIGl0cyBzeW1ib2wgXCIpO1xuICAgIGgoXCJidXR0b25cIiwgXCJsZy1zbWFsbFwiLCBoZWFkLCBcInJlc2V0XCIpLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiB7XG4gICAgICBmbGlwcy5jbGVhcigpO1xuICAgICAgY29tcHV0ZVJlcHMoKTtcbiAgICAgIGRyYXcoKTtcbiAgICAgIHBhaW50KCk7XG4gICAgfSk7XG4gIH1cbiAgXG4gIGFkZEV4cG9ydEJ1dHRvbihoZWFkLCBjdHguYXBwLCAoKSA9PiBzdmdFbCwgY3R4LmV4cG9ydE5hbWUgfHwgXCJjaXJjdWl0XCIpO1xuICBjb25zdCBzY3JvbGwgPSBoKFwiZGl2XCIsIFwibGctc2Nyb2xsXCIsIGJveCk7XG4gIGxldCBoZ2FwID0gY3R4LmhzcGFjaW5nLnB4IHx8IDkwO1xuICBsZXQgd2lyZXMgPSBbXSwgZG90cyA9IFtdLCBpbkJveGVzID0ge30sIG91dEJveGVzID0ge30sIGxhbXBzID0gW10sIHNwcml0ZXMgPSBbXSwgc3ByaXRlTGF5ZXIgPSBudWxsLCByYWYgPSAwO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgXG4gIGZ1bmN0aW9uIGRyYXcoKSB7XG4gICAgc2Nyb2xsLnRleHRDb250ZW50ID0gXCJcIjtcbiAgICB3aXJlcyA9IFtdO1xuICAgIGRvdHMgPSBbXTtcbiAgICBpbkJveGVzID0ge307XG4gICAgb3V0Qm94ZXMgPSB7fTtcbiAgICBsYW1wcyA9IFtdO1xuICAgIHNwcml0ZXMgPSBbXTtcbiAgICBcbiAgICBsZXQgTCA9IGxheW91dChjLCB7IGhnYXAsIHZnYXA6IGN0eC52Z2FwIH0pO1xuICAgIGNvbnN0IHBsYW4gPSBwbGFuUm91dGVzKGMsIEwsIGhnYXApO1xuICAgIGNvbnN0IHRvcFBhZCA9IHBsYW4ubGFuZXMgPyA4ICsgNiAqIHBsYW4ubGFuZXMgOiAwO1xuICAgIEwgPSBsYXlvdXQoYywgeyBoZ2FwLCB2Z2FwOiBjdHgudmdhcCwgdG9wUGFkIH0pO1xuICAgIGNvbnN0IGNoYW4gPSBwbGFuQ2hhbm5lbHMoYywgTCwgcGxhbik7XG4gICAgY29uc3QgZ2FwQmVmb3JlID0ge307XG4gICAgT2JqZWN0LmtleXMoY2hhbi50cmFja3MpLmZvckVhY2goKGwpID0+IHtcbiAgICAgIGdhcEJlZm9yZVtsXSA9IGNoYW5uZWxOZWVkKGNoYW4udHJhY2tzW2xdKTtcbiAgICB9KTtcbiAgICBMID0gbGF5b3V0KGMsIHsgaGdhcCwgdmdhcDogY3R4LnZnYXAsIHRvcFBhZCwgZ2FwQmVmb3JlIH0pO1xuICAgIFxuICAgIGNvbnN0IHN2ZyA9IHMoXCJzdmdcIiwgeyBjbGFzczogXCJsZy1zdmdcIiwgdmlld0JveDogYDAgMCAke0wud2lkdGh9ICR7TC5oZWlnaHR9YCwgd2lkdGg6IEwud2lkdGgsIGhlaWdodDogTC5oZWlnaHQgfSwgc2Nyb2xsKTtcbiAgICBzdmdFbCA9IHN2ZztcbiAgICBpZiAoY3R4LmhzcGFjaW5nLnBjdCA+IDEwMCkgc3ZnLnN0eWxlLm1heFdpZHRoID0gXCJub25lXCI7XG4gICAgY29uc3Qgd2lyZUxheWVyID0gcyhcImdcIiwge30sIHN2Zyk7XG4gICAgY29uc3QgZ2F0ZUxheWVyID0gcyhcImdcIiwge30sIHN2Zyk7XG4gICAgc3ByaXRlTGF5ZXIgPSBzKFwiZ1wiLCB7fSwgc3ZnKTtcbiAgICBcbiAgICBjb25zdCBzcmNQb2ludCA9IChuKSA9PiBjLmRyaXZlcltuXSA/IHsgeDogYy5kcml2ZXJbbl0ueDAgKyBHQVRFX1csIHk6IGMuZHJpdmVyW25dLmN5IH0gOiB7IHg6IExFRlQsIHk6IEwuY3lbbl0gfTtcbiAgICBjb25zdCBhZGRXaXJlID0gKHNpZywgZCkgPT4gd2lyZXMucHVzaCh7IHNpZywgZWw6IHMoXCJwYXRoXCIsIHsgY2xhc3M6IFwibGctd2lyZVwiLCBkIH0sIHdpcmVMYXllcikgfSk7XG4gICAgXG4gICAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBjb25zdCByID0gcmVwT2YoZyksIG4gPSBnLmlucy5sZW5ndGg7XG4gICAgICBnLmlucy5mb3JFYWNoKChzaWcsIGkpID0+IHtcbiAgICAgICAgY29uc3QgYSA9IHNyY1BvaW50KHNpZyk7XG4gICAgICAgIGNvbnN0IHB5ID0gZy5jeSAtIGcuSCAvIDIgKyBnLkggKiAoaSArIDEpIC8gKG4gKyAxKTtcbiAgICAgICAgY29uc3QgbXggPSBnLngwIC0gQ0hfRklSU1QgLSBDSF9TVEVQICogKGNoYW4udHJhY2tPZi5nZXQoZy5vdXQgKyBcIjpcIiArIGkpIHx8IDApO1xuICAgICAgICBjb25zdCBlbmR4ID0gci5pbnNbaV0gPyBnLngwIC0gMiAqIEJVQkJMRV9SIDogZy54MDtcbiAgICAgICAgY29uc3Qgcm91dGUgPSBwbGFuLnJvdXRlcy5nZXQoZy5vdXQgKyBcIjpcIiArIGkpO1xuICAgICAgICBpZiAocm91dGUpIHtcbiAgICAgICAgICBjb25zdCBseSA9IE1hdGgubWluKGEueSwgcHkpIC0gMTAgLSByb3V0ZS5sYW5lICogNjsgXG4gICAgICAgICAgY29uc3QgYzEgPSBhLnggKyAyMCArIDQgKiAocm91dGUubGFuZSAlIDMpO1xuICAgICAgICAgIGFkZFdpcmUoc2lnLCBgTSR7YS54fSwke2EueX0gSCR7YzF9IFYke2x5fSBIJHtteH0gViR7cHl9IEgke2VuZHh9YCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYWRkV2lyZShzaWcsIGBNJHthLnh9LCR7YS55fSBIJHtteH0gViR7cHl9IEgke2VuZHh9YCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHIuaW5zW2ldKSB7XG4gICAgICAgICAgcyhcImNpcmNsZVwiLCB7IGNsYXNzOiBcImxnLWJ1YmJsZVwiICsgKG1hdGNoZWQuaGFzKHNpZykgPyBcIiBtYXRjaFwiIDogXCJcIiksIGN4OiBnLngwIC0gQlVCQkxFX1IsIGN5OiBweSwgcjogQlVCQkxFX1IgfSwgZ2F0ZUxheWVyKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG4gICAgXG4gICAgT2JqZWN0LmtleXMoZmFuKS5mb3JFYWNoKChuKSA9PiB7XG4gICAgICBpZiAoZmFuW25dID4gMSkge1xuICAgICAgICBjb25zdCBhID0gc3JjUG9pbnQobik7XG4gICAgICAgIGRvdHMucHVzaCh7IHNpZzogbiwgZWw6IHMoXCJjaXJjbGVcIiwgeyBjbGFzczogXCJsZy1kb3RcIiwgY3g6IGEueCArIDEwLCBjeTogYS55LCByOiAzLjUgfSwgd2lyZUxheWVyKSB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBcbiAgICBjLmlucHV0cy5mb3JFYWNoKChuKSA9PiB7XG4gICAgICBjb25zdCB5ID0gTC5jeVtuXTtcbiAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGctbGFiZWxcIiwgeDogTEVGVCAtIDMwLCB5OiB5ICsgNCwgXCJ0ZXh0LWFuY2hvclwiOiBcImVuZFwiIH0sIGdhdGVMYXllciwgbik7XG4gICAgICBjb25zdCByZWN0ID0gcyhcInJlY3RcIiwgeyBjbGFzczogXCJsZy1ib3ggaW5cIiwgeDogTEVGVCAtIDI0LCB5OiB5IC0gMTAsIHdpZHRoOiAyNCwgaGVpZ2h0OiAyMCwgcng6IDQgfSwgZ2F0ZUxheWVyKTtcbiAgICAgIGNvbnN0IHRleHQgPSBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWJveHRleHRcIiwgeDogTEVGVCAtIDEyLCB5OiB5ICsgNCwgXCJ0ZXh0LWFuY2hvclwiOiBcIm1pZGRsZVwiIH0sIGdhdGVMYXllciwgXCIwXCIpO1xuICAgICAgY2xpY2thYmxlKHJlY3QsICgpID0+IGN0eC5vblRvZ2dsZShuKSk7XG4gICAgICBpbkJveGVzW25dID0geyByZWN0LCB0ZXh0IH07XG4gICAgfSk7XG4gICAgXG4gICAgYy5vcmRlci5mb3JFYWNoKChnKSA9PiB7XG4gICAgICBjb25zdCByID0gcmVwT2YoZyk7XG4gICAgICBjb25zdCBncnAgPSBzKFwiZ1wiLCB7IHRyYW5zZm9ybTogYHRyYW5zbGF0ZSgke2cueDB9LCR7Zy5jeSAtIGcuSCAvIDJ9KWAgfSwgZ2F0ZUxheWVyKTtcbiAgICAgIGNvbnN0IGZsaXBwYWJsZSA9IGN0eC5idWJibGVzICYmICFyLmZpeGVkO1xuICAgICAgY29uc3QgYm9keSA9IHMoXCJwYXRoXCIsIHsgY2xhc3M6IFwibGctZ2F0ZVwiICsgKGZsaXBwYWJsZSA/IFwiIGZsaXBcIiA6IFwiXCIpLCBkOiBnYXRlUGF0aChyLnNoYXBlLCBnLkgpIH0sIGdycCk7XG4gICAgICBpZiAoZmxpcHBhYmxlKSBjbGlja2FibGUoYm9keSwgKCkgPT4ge1xuICAgICAgICBpZiAoZmxpcHMuaGFzKGcpKSBmbGlwcy5kZWxldGUoZyk7XG4gICAgICAgIGVsc2UgZmxpcHMuYWRkKGcpO1xuICAgICAgICBjb21wdXRlUmVwcygpO1xuICAgICAgICBkcmF3KCk7XG4gICAgICAgIHBhaW50KCk7XG4gICAgICB9KTtcbiAgICAgIGlmIChyLnNoYXBlID09PSBcIlhPUlwiKSBzKFwicGF0aFwiLCB7IGNsYXNzOiBcImxnLWdhdGUtZXh0cmFcIiwgZDogYE0tNywwIFE3LCR7Zy5IIC8gMn0gLTcsJHtnLkh9YCB9LCBncnApO1xuICAgICAgaWYgKHIub3V0KSB7XG4gICAgICAgIHMoXCJjaXJjbGVcIiwgeyBjbGFzczogXCJsZy1idWJibGVcIiArIChtYXRjaGVkLmhhcyhnLm91dCkgPyBcIiBtYXRjaFwiIDogXCJcIiksIGN4OiA1MiArIEJVQkJMRV9SLCBjeTogZy5IIC8gMiwgcjogQlVCQkxFX1IgfSwgZ3JwKTtcbiAgICAgICAgYWRkV2lyZShnLm91dCwgYE0ke2cueDAgKyA1MiArIDIgKiBCVUJCTEVfUn0sJHtnLmN5fSBIJHtnLngwICsgR0FURV9XfWApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWRkV2lyZShnLm91dCwgYE0ke2cueDAgKyA1Mn0sJHtnLmN5fSBIJHtnLngwICsgR0FURV9XfWApO1xuICAgICAgfVxuICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1tdXRlZFwiLCB4OiAyNiwgeTogZy5IICsgMTIsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBncnAsIGcudHlwZSk7XG4gICAgICBpZiAoYy51c2VkLmhhcyhnLm91dCkpIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGctbXV0ZWRcIiwgeDogR0FURV9XICsgNCwgeTogZy5IIC8gMiAtIDcgfSwgZ3JwLCBnLm91dCk7XG4gICAgICBpZiAoY3R4LmFuaW0pIGxhbXBzLnB1c2goeyBnLCBib2R5LCBlbDogcyhcImNpcmNsZVwiLCB7IGNsYXNzOiBcImxnLWxhbXAgdjBcIiwgY3g6IDI2LCBjeTogLTksIHI6IDQuNSB9LCBncnApIH0pO1xuICAgIH0pO1xuICAgIFxuICAgIGMub3V0cHV0cy5mb3JFYWNoKChuKSA9PiB7XG4gICAgICBjb25zdCBnID0gYy5kcml2ZXJbbl0sIHggPSBnLngwICsgR0FURV9XO1xuICAgICAgYWRkV2lyZShuLCBgTSR7eH0sJHtnLmN5fSBIJHt4ICsgMjB9YCk7XG4gICAgICBjb25zdCByZWN0ID0gcyhcInJlY3RcIiwgeyBjbGFzczogXCJsZy1ib3hcIiwgeDogeCArIDIwLCB5OiBnLmN5IC0gMTAsIHdpZHRoOiAyNCwgaGVpZ2h0OiAyMCwgcng6IDQgfSwgZ2F0ZUxheWVyKTtcbiAgICAgIGNvbnN0IHRleHQgPSBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWJveHRleHRcIiwgeDogeCArIDMyLCB5OiBnLmN5ICsgNCwgXCJ0ZXh0LWFuY2hvclwiOiBcIm1pZGRsZVwiIH0sIGdhdGVMYXllciwgXCIwXCIpO1xuICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1sYWJlbFwiLCB4OiB4ICsgNTIsIHk6IGcuY3kgKyA0IH0sIGdhdGVMYXllciwgbik7XG4gICAgICBvdXRCb3hlc1tuXSA9IHsgcmVjdCwgdGV4dCB9O1xuICAgIH0pO1xuICB9XG4gIFxuICBmdW5jdGlvbiBwYWludCgpIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCB2ID0gc2ltLnZhbHM7XG4gICAgd2lyZXMuZm9yRWFjaCgodykgPT4gdy5lbC5jbGFzc0xpc3QudG9nZ2xlKFwib25cIiwgISF2W3cuc2lnXSkpO1xuICAgIGRvdHMuZm9yRWFjaCgoZCkgPT4gZC5lbC5jbGFzc0xpc3QudG9nZ2xlKFwib25cIiwgISF2W2Quc2lnXSkpO1xuICAgIGNvbnN0IHNldEJveCA9IChiLCB2YWwpID0+IHtcbiAgICAgIGIucmVjdC5jbGFzc0xpc3QudG9nZ2xlKFwib25cIiwgISF2YWwpO1xuICAgICAgYi50ZXh0LmNsYXNzTGlzdC50b2dnbGUoXCJvblwiLCAhIXZhbCk7XG4gICAgICBiLnRleHQudGV4dENvbnRlbnQgPSBTdHJpbmcodmFsKTtcbiAgICB9O1xuICAgIGMuaW5wdXRzLmZvckVhY2goKG4pID0+IHsgaWYgKGluQm94ZXNbbl0pIHNldEJveChpbkJveGVzW25dLCB2W25dKTsgfSk7XG4gICAgYy5vdXRwdXRzLmZvckVhY2goKG4pID0+IHsgaWYgKG91dEJveGVzW25dKSBzZXRCb3gob3V0Qm94ZXNbbl0sIHZbbl0pOyB9KTtcbiAgICBsYW1wcy5mb3JFYWNoKChsKSA9PiB7XG4gICAgICBjb25zdCB3ID0gc2ltLndvcmtpbmcobC5nKTtcbiAgICAgIGNvbnN0IHZhbCA9IHcgIT09IG51bGwgPyB3IDogdltsLmcub3V0XTtcbiAgICAgIGwuZWwuc2V0QXR0cmlidXRlKFwiY2xhc3NcIiwgYGxnLWxhbXAgJHt2YWwgPyBcInYxXCIgOiBcInYwXCJ9JHt3ICE9PSBudWxsID8gXCIgd29ya1wiIDogXCJcIn1gKTtcbiAgICAgIGNvbnN0IGZsaXBwYWJsZSA9IGN0eC5idWJibGVzICYmICFyZXBPZihsLmcpLmZpeGVkO1xuICAgICAgbC5ib2R5LnNldEF0dHJpYnV0ZShcImNsYXNzXCIsIFwibGctZ2F0ZVwiICsgKGZsaXBwYWJsZSA/IFwiIGZsaXBcIiA6IFwiXCIpICsgKHcgIT09IG51bGwgPyB3ID8gXCIgdzFcIiA6IFwiIHcwXCIgOiBcIlwiKSk7XG4gICAgfSk7XG4gIH1cbiAgXG4gIGZ1bmN0aW9uIHNwYXduKHNpZywgdikge1xuICAgIGlmICghY3R4LmFuaW0gfHwgIXNwcml0ZUxheWVyIHx8IHR5cGVvZiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUgIT09IFwiZnVuY3Rpb25cIiB8fCBkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChzcHJpdGVzLnNvbWUoKHNwKSA9PiBzcC5zaWcgPT09IHNpZykpIHJldHVybjtcbiAgICB3aXJlcy5mb3JFYWNoKCh3KSA9PiB7XG4gICAgICBpZiAody5zaWcgIT09IHNpZyB8fCBzcHJpdGVzLmxlbmd0aCA+IDI0MCkgcmV0dXJuO1xuICAgICAgbGV0IGxlbjtcbiAgICAgIHRyeSB7IGxlbiA9IHcuZWwuZ2V0VG90YWxMZW5ndGgoKTsgfSBjYXRjaCAoZSkgeyByZXR1cm47IH1cbiAgICAgIGlmICghKGxlbiA+IDApKSByZXR1cm47XG4gICAgICBjb25zdCBnID0gcyhcImdcIiwgeyBjbGFzczogXCJsZy1zcHJpdGUgdlwiICsgdiB9LCBzcHJpdGVMYXllcik7XG4gICAgICBzKFwiY2lyY2xlXCIsIHsgcjogNi41IH0sIGcpO1xuICAgICAgcyhcInRleHRcIiwgeyB5OiAzLjUsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBnLCBTdHJpbmcodikpO1xuICAgICAgc3ByaXRlcy5wdXNoKHsgc2lnLCBlbDogZywgcGF0aDogdy5lbCwgbGVuLCB0MDogcGVyZm9ybWFuY2Uubm93KCkgfSk7XG4gICAgfSk7XG4gICAgaWYgKCFyYWYgJiYgc3ByaXRlcy5sZW5ndGgpIHJhZiA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShzdGVwKTtcbiAgfVxuICBcbiAgZnVuY3Rpb24gc3RlcChub3cpIHtcbiAgICByYWYgPSAwO1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGZvciAobGV0IGkgPSBzcHJpdGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzcCA9IHNwcml0ZXNbaV07XG4gICAgICBjb25zdCBrID0gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgKG5vdyAtIHNwLnQwKSAvIEFOSU1fTVMpKTtcbiAgICAgIGNvbnN0IHB0ID0gc3AucGF0aC5nZXRQb2ludEF0TGVuZ3RoKGsgKiBzcC5sZW4pO1xuICAgICAgc3AuZWwuc2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIsIGB0cmFuc2xhdGUoJHtwdC54fSwke3B0Lnl9KWApO1xuICAgICAgaWYgKGsgPj0gMSkge1xuICAgICAgICBzcC5lbC5yZW1vdmUoKTtcbiAgICAgICAgc3ByaXRlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChzcHJpdGVzLmxlbmd0aCkgcmFmID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHN0ZXApO1xuICB9XG4gIFxuICBkcmF3KCk7XG4gIHBhaW50KCk7XG4gIFxuICBpZiAoY3R4LmhzcGFjaW5nLnBjdCkge1xuICAgIGNvbnN0IHRhcmdldCA9IHNjcm9sbC5jbGllbnRXaWR0aCAqIGN0eC5oc3BhY2luZy5wY3QgLyAxMDA7XG4gICAgaWYgKHRhcmdldCA+IDApIHtcbiAgICAgIGhnYXAgPSBzb2x2ZUdhcChjLCBjdHgudmdhcCwgdGFyZ2V0KTtcbiAgICAgIGRyYXcoKTtcbiAgICAgIHBhaW50KCk7XG4gICAgfVxuICB9XG4gIFxuICBsZXQgcm8gPSBudWxsO1xuICBpZiAoY3R4LmhzcGFjaW5nLnBjdCAmJiB0eXBlb2YgUmVzaXplT2JzZXJ2ZXIgIT09IFwidW5kZWZpbmVkXCIpIHtcbiAgICBsZXQgbGFzdFcgPSAwLCBwZW5kaW5nID0gZmFsc2U7XG4gICAgcm8gPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKGVudHJpZXMpID0+IHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgdyA9IGVudHJpZXNbMF0uY29udGVudFJlY3Qud2lkdGg7XG4gICAgICBpZiAoIXcgfHwgTWF0aC5hYnModyAtIGxhc3RXKSA8IDIgfHwgcGVuZGluZykgcmV0dXJuO1xuICAgICAgbGFzdFcgPSB3O1xuICAgICAgcGVuZGluZyA9IHRydWU7XG4gICAgICBsYXRlcigoKSA9PiB7XG4gICAgICAgIHBlbmRpbmcgPSBmYWxzZTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgICAgIGhnYXAgPSBzb2x2ZUdhcChjLCBjdHgudmdhcCwgdyAqIGN0eC5oc3BhY2luZy5wY3QgLyAxMDApO1xuICAgICAgICBkcmF3KCk7XG4gICAgICAgIHBhaW50KCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICByby5vYnNlcnZlKHNjcm9sbCk7XG4gIH1cbiAgXG4gIHJldHVybiB7XG4gICAgc2ltLFxuICAgIHBhaW50LFxuICAgIGdldFN2ZzogKCkgPT4gc3ZnRWwsXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHNpbS5kaXNwb3NlKCk7XG4gICAgICBpZiAocmFmKSBjYW5jZWxBbmltYXRpb25GcmFtZShyYWYpO1xuICAgICAgaWYgKHJvKSByby5kaXNjb25uZWN0KCk7XG4gICAgfVxuICB9O1xufSIsICIvLyBwYWNrYWdlcy9sb2dpYy1ncmFwaC9zcmMvdWkvdGltaW5nLmpzXG5pbXBvcnQgeyBoLCBzLCBsYXRlciB9IGZyb20gXCIuL2RvbS5qc1wiO1xuaW1wb3J0IHsgYWRkRXhwb3J0QnV0dG9uIH0gZnJvbSBcIi4vZXhwb3J0LWltYWdlLmpzXCI7XG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlVGltaW5nKHBhcmVudCwgc2lnbmFscywga2luZHMsIGFwcCkge1xuICBjb25zdCBib3ggPSBoKFwiZGl2XCIsIFwibGctdGltaW5nXCIsIHBhcmVudCk7XG4gIGNvbnN0IGhlYWQgPSBoKFwiZGl2XCIsIFwibGctdGl0bGVcIiwgYm94KTtcbiAgaChcInNwYW5cIiwgXCJcIiwgaGVhZCwgXCJUaW1pbmcgZ3JhcGhcIik7XG4gIGNvbnN0IGNsZWFyQnRuID0gaChcImJ1dHRvblwiLCBcImxnLXNtYWxsXCIsIGhlYWQsIFwiY2xlYXJcIik7XG4gIGNvbnN0IGhvc3QgPSBoKFwiZGl2XCIsIFwibGctc2Nyb2xsXCIsIGJveCk7XG4gIGxldCB0MCA9IHBlcmZvcm1hbmNlLm5vdygpLCBsYXN0ID0gMCwgaGlzdCA9IHt9LCBxdWV1ZWQgPSBmYWxzZSwgc3ZnRWwgPSBudWxsLCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbGFzdFZhbHMgPSAoKSA9PiAoe30pO1xuICBhZGRFeHBvcnRCdXR0b24oaGVhZCwgYXBwLCAoKSA9PiBzdmdFbCwgXCJ0aW1pbmctZ3JhcGhcIik7XG4gIGNvbnN0IHNjaGVkdWxlID0gKCkgPT4ge1xuICAgIGlmICghcXVldWVkKSB7XG4gICAgICBxdWV1ZWQgPSB0cnVlO1xuICAgICAgbGF0ZXIoKCkgPT4ge1xuICAgICAgICBxdWV1ZWQgPSBmYWxzZTtcbiAgICAgICAgaWYgKCFkaXNwb3NlZCkgZHJhdygpO1xuICAgICAgfSk7XG4gICAgfVxuICB9O1xuICBmdW5jdGlvbiBiZWdpbih2YWxzKSB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdDAgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBsYXN0ID0gMDtcbiAgICBoaXN0ID0ge307XG4gICAgc2lnbmFscy5mb3JFYWNoKChuKSA9PiB7XG4gICAgICBoaXN0W25dID0gW1swLCB2YWxzW25dXV07XG4gICAgfSk7XG4gICAgc2NoZWR1bGUoKTtcbiAgfVxuICBmdW5jdGlvbiByZWNvcmQoc2lnLCB2KSB7XG4gICAgaWYgKGRpc3Bvc2VkIHx8ICFoaXN0W3NpZ10pIHJldHVybjtcbiAgICBjb25zdCBoMiA9IGhpc3Rbc2lnXTtcbiAgICBpZiAoaDIubGVuZ3RoICYmIGgyW2gyLmxlbmd0aCAtIDFdWzFdID09PSB2KSByZXR1cm47XG4gICAgY29uc3QgdCA9IChwZXJmb3JtYW5jZS5ub3coKSAtIHQwKSAvIDFlMztcbiAgICBoMi5wdXNoKFt0LCB2XSk7XG4gICAgbGFzdCA9IE1hdGgubWF4KGxhc3QsIHQpO1xuICAgIHNjaGVkdWxlKCk7XG4gIH1cbiAgZnVuY3Rpb24gZHJhdygpIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBob3N0LnRleHRDb250ZW50ID0gXCJcIjtcbiAgICBjb25zdCBXID0gNjQwLCBMQkwgPSA4NCwgUkggPSAyMiwgUEFEID0gMTA7XG4gICAgY29uc3QgVCA9IE1hdGgubWF4KDEsIGxhc3QgKiAxLjEgKyAwLjIpO1xuICAgIGNvbnN0IEggPSBzaWduYWxzLmxlbmd0aCAqIFJIICsgMjg7XG4gICAgY29uc3QgeCA9ICh0KSA9PiBMQkwgKyB0IC8gVCAqIChXIC0gTEJMIC0gUEFEKTtcbiAgICBjb25zdCBzdmcgPSBzKFwic3ZnXCIsIHsgY2xhc3M6IFwibGctc3ZnXCIsIHZpZXdCb3g6IGAwIDAgJHtXfSAke0h9YCwgd2lkdGg6IFcsIGhlaWdodDogSCB9LCBob3N0KTtcbiAgICBzdmdFbCA9IHN2ZztcbiAgICBjb25zdCBzdGVwID0gWzAuMSwgMC4yLCAwLjUsIDEsIDIsIDUsIDEwLCAyMF0uZmluZCgoc3QpID0+IFQgLyBzdCA8PSAxMCkgfHwgMjA7XG4gICAgZm9yIChsZXQgdCA9IDA7IHQgPD0gVCArIDFlLTk7IHQgKz0gc3RlcCkge1xuICAgICAgcyhcImxpbmVcIiwgeyBjbGFzczogXCJsZy1ncmlkXCIsIHgxOiB4KHQpLCB4MjogeCh0KSwgeTE6IDQsIHkyOiBIIC0gMTggfSwgc3ZnKTtcbiAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGctbXV0ZWRcIiwgeDogeCh0KSwgeTogSCAtIDYsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBzdmcsIE1hdGgucm91bmQodCAqIDEwMCkgLyAxMDAgKyBcInNcIik7XG4gICAgfVxuICAgIHNpZ25hbHMuZm9yRWFjaCgobiwgaSkgPT4ge1xuICAgICAgY29uc3QgdG9wID0gNiArIGkgKiBSSCArIDMsIGJvdCA9IDYgKyBpICogUkggKyBSSCAtIDU7XG4gICAgICBjb25zdCB5ID0gKHYpID0+IHYgPyB0b3AgOiBib3Q7XG4gICAgICBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWxhYmVsXCIsIHg6IExCTCAtIDgsIHk6IGJvdCwgXCJ0ZXh0LWFuY2hvclwiOiBcImVuZFwiIH0sIHN2Zywgbik7XG4gICAgICBjb25zdCBwdHMgPSBbXTtcbiAgICAgIGZvciAoY29uc3QgW3QsIHZdIG9mIGhpc3Rbbl0gfHwgW10pIHtcbiAgICAgICAgY29uc3QgcHJldiA9IHB0c1twdHMubGVuZ3RoIC0gMV07XG4gICAgICAgIGlmIChwcmV2ICYmIHByZXZbMF0gPT09IHQgJiYgcHJldlsxXSA9PT0gdikgY29udGludWU7XG4gICAgICAgIGlmIChwcmV2ICYmIHByZXZbMF0gPT09IHQpIHByZXZbMV0gPSB2O1xuICAgICAgICBlbHNlIHB0cy5wdXNoKFt0LCB2XSk7XG4gICAgICB9XG4gICAgICBpZiAoIXB0cy5sZW5ndGgpIHJldHVybjtcbiAgICAgIGxldCBkID0gYE0ke3gocHRzWzBdWzBdKX0sJHt5KHB0c1swXVsxXSl9YDtcbiAgICAgIGZvciAobGV0IGsgPSAxOyBrIDwgcHRzLmxlbmd0aDsgaysrKSBkICs9IGAgSCR7eChwdHNba11bMF0pfSBWJHt5KHB0c1trXVsxXSl9YDtcbiAgICAgIGQgKz0gYCBIJHt4KFQpfWA7XG4gICAgICBzKFwicGF0aFwiLCB7IGNsYXNzOiBcImxnLXdhdmUgXCIgKyAoa2luZHNbbl0gfHwgXCJcIiksIGQgfSwgc3ZnKTtcbiAgICB9KTtcbiAgfVxuICBjbGVhckJ0bi5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4gYmVnaW4obGFzdFZhbHMoKSkpO1xuICByZXR1cm4ge1xuICAgIGJlZ2luLFxuICAgIHJlY29yZCxcbiAgICBzZXRMYXN0VmFscyhmbikge1xuICAgICAgbGFzdFZhbHMgPSBmbjtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgfVxuICB9O1xufVxuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL2NvcmUvY29tcGFjdC5qc1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXBhY3RSb3dzKGMsIGFsbCkge1xuICBjb25zdCBuID0gYy5pbnB1dHMubGVuZ3RoO1xuICBsZXQgY3VyID0gYWxsLm1hcCgociwgaSkgPT4gKHsgdjogaSwgbWFzazogMCwga2V5OiBjLm91dHB1dHMubWFwKChvKSA9PiByW29dKS5qb2luKFwiXCIpIH0pKTtcbiAgbGV0IGNoYW5nZWQgPSB0cnVlO1xuICB3aGlsZSAoY2hhbmdlZCkge1xuICAgIGNoYW5nZWQgPSBmYWxzZTtcbiAgICBjb25zdCBncm91cHMgPSAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpO1xuICAgIGN1ci5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICBjb25zdCBrID0gdC5tYXNrICsgXCJ8XCIgKyB0LmtleTtcbiAgICAgIGlmICghZ3JvdXBzLmhhcyhrKSkgZ3JvdXBzLnNldChrLCAvKiBAX19QVVJFX18gKi8gbmV3IE1hcCgpKTtcbiAgICAgIGdyb3Vwcy5nZXQoaykuc2V0KHQudiwgdCk7XG4gICAgfSk7XG4gICAgY29uc3QgbmV4dCA9IFtdLCB1c2VkID0gLyogQF9fUFVSRV9fICovIG5ldyBTZXQoKTtcbiAgICBmb3IgKGNvbnN0IGdycCBvZiBncm91cHMudmFsdWVzKCkpIHtcbiAgICAgIGZvciAoY29uc3QgdCBvZiBncnAudmFsdWVzKCkpIHtcbiAgICAgICAgaWYgKHVzZWQuaGFzKHQpKSBjb250aW51ZTtcbiAgICAgICAgbGV0IG1lcmdlZCA9IGZhbHNlO1xuICAgICAgICBmb3IgKGxldCBiID0gMDsgYiA8IG4gJiYgIW1lcmdlZDsgYisrKSB7XG4gICAgICAgICAgY29uc3QgYml0ID0gMSA8PCBiO1xuICAgICAgICAgIGlmICh0Lm1hc2sgJiBiaXQpIGNvbnRpbnVlO1xuICAgICAgICAgIGNvbnN0IHAgPSBncnAuZ2V0KHQudiBeIGJpdCk7XG4gICAgICAgICAgaWYgKHAgJiYgIXVzZWQuaGFzKHApKSB7XG4gICAgICAgICAgICB1c2VkLmFkZCh0KTtcbiAgICAgICAgICAgIHVzZWQuYWRkKHApO1xuICAgICAgICAgICAgbmV4dC5wdXNoKHsgdjogdC52ICYgfmJpdCwgbWFzazogdC5tYXNrIHwgYml0LCBrZXk6IHQua2V5IH0pO1xuICAgICAgICAgICAgbWVyZ2VkID0gY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmICghbWVyZ2VkKSB7XG4gICAgICAgICAgdXNlZC5hZGQodCk7XG4gICAgICAgICAgbmV4dC5wdXNoKHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGN1ciA9IG5leHQ7XG4gIH1cbiAgcmV0dXJuIGN1ci5zb3J0KChhLCBiKSA9PiBhLnYgLSBiLnYgfHwgYS5tYXNrIC0gYi5tYXNrKTtcbn1cblxuIiwgIi8vIHBhY2thZ2VzL2xvZ2ljLWdyYXBoL3NyYy91aS90YWJsZS5qc1xuaW1wb3J0IHsgaCB9IGZyb20gXCIuL2RvbS5qc1wiO1xuaW1wb3J0IHsgY29tcGFjdFJvd3MgfSBmcm9tIFwiLi4vY29yZS9jb21wYWN0LmpzXCI7XG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyVGFibGUocGFyZW50LCBjLCBhbGwsIGNvbXBhY3QpIHtcbiAgY29uc3QgbiA9IGMuaW5wdXRzLmxlbmd0aDtcbiAgY29uc3QgdGFibGUgPSBoKFwidGFibGVcIiwgXCJsZy10YWJsZVwiLCBwYXJlbnQpO1xuICBjb25zdCBoZWFkID0gaChcInRyXCIsIFwiXCIsIGgoXCJ0aGVhZFwiLCBcIlwiLCB0YWJsZSkpO1xuICBsZXQgY29scywgcm93cztcbiAgaWYgKGNvbXBhY3QpIHtcbiAgICBjb2xzID0gWy4uLmMuaW5wdXRzLm1hcCgoeCkgPT4gKHsgbjogeCwgY2xzOiBcIlwiIH0pKSwgLi4uYy5vdXRwdXRzLm1hcCgoeCwgaSkgPT4gKHsgbjogeCwgY2xzOiBpID09PSAwID8gXCJsZy1zZXBcIiA6IFwiXCIgfSkpXTtcbiAgICByb3dzID0gY29tcGFjdFJvd3MoYywgYWxsKS5tYXAoKHQpID0+IHtcbiAgICAgIGNvbnN0IHBhdHRlcm4gPSB7fTtcbiAgICAgIGMuaW5wdXRzLmZvckVhY2goKHgsIGspID0+IHtcbiAgICAgICAgY29uc3QgYml0ID0gMSA8PCBuIC0gMSAtIGs7XG4gICAgICAgIHBhdHRlcm5beF0gPSB0Lm1hc2sgJiBiaXQgPyBcIlhcIiA6IHQudiAmIGJpdCA/IDEgOiAwO1xuICAgICAgfSk7XG4gICAgICBjb25zdCByID0gYWxsW3Qudl07XG4gICAgICByZXR1cm4geyB2OiB0LnYsIG1hc2s6IHQubWFzaywgcGF0dGVybiwgY2VsbHM6IFsuLi5jLmlucHV0cy5tYXAoKHgpID0+IFN0cmluZyhwYXR0ZXJuW3hdKSksIC4uLmMub3V0cHV0cy5tYXAoKG8pID0+IFN0cmluZyhyW29dKSldIH07XG4gICAgfSk7XG4gIH0gZWxzZSB7XG4gICAgY29scyA9IFtcbiAgICAgIC4uLmMuaW5wdXRzLm1hcCgoeCkgPT4gKHsgbjogeCwgY2xzOiBcIlwiIH0pKSxcbiAgICAgIC4uLmMubWlkZGxlcy5tYXAoKHgsIGkpID0+ICh7IG46IHgsIGNsczogXCJsZy1taWRcIiArIChpID09PSAwID8gXCIgbGctc2VwXCIgOiBcIlwiKSB9KSksXG4gICAgICAuLi5jLm91dHB1dHMubWFwKCh4LCBpKSA9PiAoeyBuOiB4LCBjbHM6IGkgPT09IDAgPyBcImxnLXNlcFwiIDogXCJcIiB9KSlcbiAgICBdO1xuICAgIHJvd3MgPSBhbGwubWFwKChyLCBpKSA9PiB7XG4gICAgICBjb25zdCBwYXR0ZXJuID0ge307XG4gICAgICBjLmlucHV0cy5mb3JFYWNoKCh4KSA9PiB7XG4gICAgICAgIHBhdHRlcm5beF0gPSByW3hdO1xuICAgICAgfSk7XG4gICAgICByZXR1cm4geyB2OiBpLCBtYXNrOiAwLCBwYXR0ZXJuLCBjZWxsczogY29scy5tYXAoKGNvbCkgPT4gU3RyaW5nKHJbY29sLm5dKSkgfTtcbiAgICB9KTtcbiAgfVxuICBjb2xzLmZvckVhY2goKGNvbCkgPT4gaChcInRoXCIsIGNvbC5jbHMsIGhlYWQsIGNvbC5uKSk7XG4gIGNvbnN0IHRib2R5ID0gaChcInRib2R5XCIsIFwiXCIsIHRhYmxlKTtcbiAgY29uc3QgdHJzID0gcm93cy5tYXAoKHJvdykgPT4ge1xuICAgIGNvbnN0IHRyID0gaChcInRyXCIsIFwiXCIsIHRib2R5KTtcbiAgICByb3cuY2VsbHMuZm9yRWFjaCgodHh0LCBrKSA9PiBoKFwidGRcIiwgY29sc1trXS5jbHMsIHRyLCB0eHQpKTtcbiAgICByZXR1cm4gdHI7XG4gIH0pO1xuICByZXR1cm4ge1xuICAgIHRhYmxlLFxuICAgIHJvd3MsXG4gICAgdHJzLFxuICAgIGNvbE5hbWVzOiBjb2xzLm1hcCgoeCkgPT4geC5uKSxcbiAgICBtYXJrQWN0aXZlKGlkeCkge1xuICAgICAgcm93cy5mb3JFYWNoKChyLCBpKSA9PiB0cnNbaV0uY2xhc3NMaXN0LnRvZ2dsZShcImxnLWFjdGl2ZVwiLCAoaWR4ICYgfnIubWFzaykgPT09IHIudikpO1xuICAgIH1cbiAgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiB0YWJsZVRvTWFya2Rvd24oY29sTmFtZXMsIGNlbGxSb3dzKSB7XG4gIGNvbnN0IGVzYyA9IChzMikgPT4gU3RyaW5nKHMyKS5yZXBsYWNlKC9cXHwvZywgXCJcXFxcfFwiKTtcbiAgY29uc3Qgcm93ID0gKGNlbGxzKSA9PiBcInwgXCIgKyBjZWxscy5tYXAoZXNjKS5qb2luKFwiIHwgXCIpICsgXCIgfFwiO1xuICBjb25zdCBzZXAgPSBcInwgXCIgKyBjb2xOYW1lcy5tYXAoKCkgPT4gXCI6LTpcIikuam9pbihcIiB8IFwiKSArIFwiIHxcIjtcbiAgcmV0dXJuIFtyb3coY29sTmFtZXMpLCBzZXAsIC4uLmNlbGxSb3dzLm1hcChyb3cpXS5qb2luKFwiXFxuXCIpO1xufVxuXG4iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL2ttYXAuanNcbmltcG9ydCB7IG1hdGgsIHMsIGgsIGNsaWNrYWJsZSB9IGZyb20gXCIuL2RvbS5qc1wiO1xuaW1wb3J0IHsgYWRkRXhwb3J0QnV0dG9uIH0gZnJvbSBcIi4vZXhwb3J0LWltYWdlLmpzXCI7XG5pbXBvcnQgeyBjdWJlTGl0ZXJhbHMsIGN1YmVMYXRleCB9IGZyb20gXCIuLi9jb3JlL21pbmltaXplLmpzXCI7XG5cbmV4cG9ydCBjb25zdCBLR1JBWSA9IChrKSA9PiBrID09PSAwID8gWzBdIDogayA9PT0gMSA/IFswLCAxXSA6IFswLCAxLCAzLCAyXTtcbmV4cG9ydCBjb25zdCBLQ09MT1JTID0gW1wiI2U1NDg0ZFwiLCBcIiMzYjgyZjZcIiwgXCIjMzBhNDZjXCIsIFwiI2Y1YTUyNFwiLCBcIiM4ZTRlYzZcIiwgXCIjMTJhNTk0XCJdO1xuXG5leHBvcnQgZnVuY3Rpb24ga21hcEFyY3MoY3ViZSwgbiwgc3RhcnRWYXIsIGNvdW50KSB7XG4gIGNvbnN0IHNpemUgPSAxIDw8IGNvdW50LCBnID0gS0dSQVkoY291bnQpLCBwb3MgPSBbXTtcbiAgZm9yIChsZXQgcCA9IDA7IHAgPCBzaXplOyBwKyspIHtcbiAgICBsZXQgb2sgPSB0cnVlO1xuICAgIGZvciAobGV0IGogPSAwOyBqIDwgY291bnQgJiYgb2s7IGorKykge1xuICAgICAgY29uc3QgYml0ID0gMSA8PCBuIC0gMSAtIChzdGFydFZhciArIGopO1xuICAgICAgaWYgKGN1YmUubWFzayAmIGJpdCkgY29udGludWU7XG4gICAgICBpZiAoKGN1YmUudiAmIGJpdCA/IDEgOiAwKSAhPT0gKGdbcF0gPj4gY291bnQgLSAxIC0gaiAmIDEpKSBvayA9IGZhbHNlO1xuICAgIH1cbiAgICBpZiAob2spIHBvcy5wdXNoKHApO1xuICB9XG4gIGlmICghcG9zLmxlbmd0aCkgcmV0dXJuIFtdO1xuICBpZiAocG9zLmxlbmd0aCA9PT0gc2l6ZSkgcmV0dXJuIFt7IGE6IDAsIGI6IHNpemUgLSAxLCBvcGVuQTogZmFsc2UsIG9wZW5COiBmYWxzZSB9XTtcbiAgY29uc3QgcnVucyA9IFtdO1xuICBsZXQgc3QgPSBwb3NbMF0sIHByZXYgPSBwb3NbMF07XG4gIGZvciAobGV0IGkgPSAxOyBpIDwgcG9zLmxlbmd0aDsgaSsrKSB7XG4gICAgaWYgKHBvc1tpXSA9PT0gcHJldiArIDEpIHByZXYgPSBwb3NbaV07XG4gICAgZWxzZSB7XG4gICAgICBydW5zLnB1c2goW3N0LCBwcmV2XSk7XG4gICAgICBzdCA9IHBvc1tpXTtcbiAgICAgIHByZXYgPSBwb3NbaV07XG4gICAgfVxuICB9XG4gIHJ1bnMucHVzaChbc3QsIHByZXZdKTtcbiAgaWYgKHJ1bnMubGVuZ3RoID4gMSAmJiBydW5zWzBdWzBdID09PSAwICYmIHJ1bnNbcnVucy5sZW5ndGggLSAxXVsxXSA9PT0gc2l6ZSAtIDEpIHtcbiAgICByZXR1cm4gcnVucy5tYXAoKHIsIGkpID0+ICh7IGE6IHJbMF0sIGI6IHJbMV0sIG9wZW5BOiBpID09PSAwLCBvcGVuQjogaSA9PT0gcnVucy5sZW5ndGggLSAxIH0pKTtcbiAgfVxuICByZXR1cm4gcnVucy5tYXAoKHIpID0+ICh7IGE6IHJbMF0sIGI6IHJbMV0sIG9wZW5BOiBmYWxzZSwgb3BlbkI6IGZhbHNlIH0pKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG91dGxpbmVQYXRoKHgsIHksIHcsIGhoLCByLCBvTCwgb1IsIG9ULCBvQikge1xuICBjb25zdCByVEwgPSAhb1QgJiYgIW9MID8gciA6IDAsIHJUUiA9ICFvVCAmJiAhb1IgPyByIDogMCwgckJSID0gIW9CICYmICFvUiA/IHIgOiAwLCByQkwgPSAhb0IgJiYgIW9MID8gciA6IDA7XG4gIGNvbnN0IGQgPSBbXTtcbiAgaWYgKCFvVCkgZC5wdXNoKGBNJHt4ICsgclRMfSwke3l9IEwke3ggKyB3IC0gclRSfSwke3l9YCk7XG4gIGlmIChyVFIpIGQucHVzaChgTSR7eCArIHcgLSByVFJ9LCR7eX0gQSR7clRSfSwke3JUUn0gMCAwIDEgJHt4ICsgd30sJHt5ICsgclRSfWApO1xuICBpZiAoIW9SKSBkLnB1c2goYE0ke3ggKyB3fSwke3kgKyByVFJ9IEwke3ggKyB3fSwke3kgKyBoaCAtIHJCUn1gKTtcbiAgaWYgKHJCUikgZC5wdXNoKGBNJHt4ICsgd30sJHt5ICsgaGggLSByQlJ9IEEke3JCUn0sJHtyQlJ9IDAgMCAxICR7eCArIHcgLSByQlJ9LCR7eSArIGhofWApO1xuICBpZiAoIW9CKSBkLnB1c2goYE0ke3ggKyB3IC0gckJSfSwke3kgKyBoaH0gTCR7eCArIHJCTH0sJHt5ICsgaGh9YCk7XG4gIGlmIChyQkwpIGQucHVzaChgTSR7eCArIHJCTH0sJHt5ICsgaGh9IEEke3JCTH0sJHtyQkx9IDAgMCAxICR7eH0sJHt5ICsgaGggLSByQkx9YCk7XG4gIGlmICghb0wpIGQucHVzaChgTSR7eH0sJHt5ICsgaGggLSByQkx9IEwke3h9LCR7eSArIHJUTH1gKTtcbiAgaWYgKHJUTCkgZC5wdXNoKGBNJHt4fSwke3kgKyByVEx9IEEke3JUTH0sJHtyVEx9IDAgMCAxICR7eCArIHJUTH0sJHt5fWApO1xuICByZXR1cm4gZC5qb2luKFwiIFwiKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGttYXBQaWVjZXMoY3ViZSwgbiwgZ3JpZFZhcnMsIHJvd1ZhcnMsIGNvbFZhcnMsIGV4dHJhLCBzbGljZSkge1xuICBmb3IgKGxldCBqID0gMDsgaiA8IGV4dHJhOyBqKyspIHtcbiAgICBjb25zdCBiaXQgPSAxIDw8IG4gLSAxIC0gKGdyaWRWYXJzICsgaik7XG4gICAgaWYgKGN1YmUubWFzayAmIGJpdCkgY29udGludWU7XG4gICAgaWYgKChjdWJlLnYgJiBiaXQgPyAxIDogMCkgIT09IChzbGljZSA+PiBleHRyYSAtIDEgLSBqICYgMSkpIHJldHVybiBbXTtcbiAgfVxuICBjb25zdCByb3dzID0ga21hcEFyY3MoY3ViZSwgbiwgMCwgcm93VmFycyksIGNvbHMgPSBrbWFwQXJjcyhjdWJlLCBuLCByb3dWYXJzLCBjb2xWYXJzKTtcbiAgY29uc3Qgb3V0ID0gW107XG4gIHJvd3MuZm9yRWFjaCgocmEpID0+IGNvbHMuZm9yRWFjaCgoY2EpID0+IG91dC5wdXNoKHtcbiAgICByMDogcmEuYSxcbiAgICByMTogcmEuYixcbiAgICBjMDogY2EuYSxcbiAgICBjMTogY2EuYixcbiAgICBvVDogcmEub3BlbkEsXG4gICAgb0I6IHJhLm9wZW5CLFxuICAgIG9MOiBjYS5vcGVuQSxcbiAgICBvUjogY2Eub3BlbkJcbiAgfSkpKTtcbiAgcmV0dXJuIG91dDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlbmRlckttYXBzKHBhcmVudCwgYywgYWxsLCBleHBycywgY3R4KSB7XG4gIGNvbnN0IG4gPSBjLmlucHV0cy5sZW5ndGg7XG4gIGlmIChuIDwgMiB8fCBuID4gNikge1xuICAgIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIHBhcmVudCwgXCJLYXJuYXVnaCBtYXBzIGFyZSBkcmF3biBmb3IgMiB0byA2IGlucHV0cy5cIik7XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cbiAgY29uc3QgZ3JpZFZhcnMgPSBNYXRoLm1pbihuLCA0KSwgcm93VmFycyA9IE1hdGguZmxvb3IoZ3JpZFZhcnMgLyAyKSwgY29sVmFycyA9IGdyaWRWYXJzIC0gcm93VmFycywgZXh0cmEgPSBuIC0gZ3JpZFZhcnM7XG4gIGNvbnN0IG5SID0gMSA8PCByb3dWYXJzLCBuQyA9IDEgPDwgY29sVmFycztcbiAgY29uc3QgQ1cgPSA0NiwgQ0ggPSAzOCwgTEJMVyA9IDY0LCBIRFJIID0gNDQ7XG4gIGNvbnN0IGJpdHMgPSAodiwgaykgPT4gayA/IHYudG9TdHJpbmcoMikucGFkU3RhcnQoaywgXCIwXCIpIDogXCJcIjtcbiAgY29uc3QgY2VsbEluZGV4ID0gKHJnLCBjZywgc2xpY2UpID0+IHtcbiAgICBsZXQgbSA9IDA7XG4gICAgY29uc3QgcHV0ID0gKHZhbCwgc3RhcnRLLCBjb3VudCkgPT4ge1xuICAgICAgZm9yIChsZXQgaiA9IDA7IGogPCBjb3VudDsgaisrKSBtIHw9ICh2YWwgPj4gY291bnQgLSAxIC0gaiAmIDEpIDw8IG4gLSAxIC0gKHN0YXJ0SyArIGopO1xuICAgIH07XG4gICAgcHV0KHJnLCAwLCByb3dWYXJzKTtcbiAgICBwdXQoY2csIHJvd1ZhcnMsIGNvbFZhcnMpO1xuICAgIHB1dChzbGljZSwgZ3JpZFZhcnMsIGV4dHJhKTtcbiAgICByZXR1cm4gbTtcbiAgfTtcbiAgY29uc3QgYWN0aXZlcyA9IFtdO1xuICBleHBycy5mb3JFYWNoKChlKSA9PiB7XG4gICAgY29uc3QgYmxrID0gaChcImRpdlwiLCBcImxnLWttYXAtYmxvY2tcIiwgcGFyZW50KTtcbiAgICBjb25zdCBoZWFkID0gaChcImRpdlwiLCBcImxnLXRpdGxlXCIsIGJsayk7XG4gICAgaChcInNwYW5cIiwgXCJcIiwgaGVhZCwgYEthcm5hdWdoIG1hcDogJHtlLm5hbWV9YCk7XG4gICAgaWYgKGUuY292LmNvbnN0ICE9PSB2b2lkIDApIHtcbiAgICAgIGgoXCJkaXZcIiwgXCJsZy1ub3RlXCIsIGJsaywgYCR7ZS5uYW1lfSBpcyBjb25zdGFudCAke2UuY292LmNvbnN0fWApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBoKFwic3BhblwiLCBcImxnLW11dGVkLXRleHRcIiwgaGVhZCwgZS5jb3YuZXhhY3QgPyBcIiAgbWluaW1hbCBjb3ZlciBcIiA6IFwiICBuZWFyLW1pbmltYWwgY292ZXIgXCIpO1xuICAgIGNvbnN0IHN2Z3MgPSBbXTtcbiAgICBhZGRFeHBvcnRCdXR0b24oaGVhZCwgY3R4LmFwcCwgKCkgPT4gc3Znc1swXSwgXCJrYXJuYXVnaC1cIiArIGUubmFtZSk7XG4gICAgY29uc3QgbWFwcyA9IGgoXCJkaXZcIiwgXCJsZy1rbWFwc1wiLCBibGspO1xuICAgIGZvciAobGV0IHNsaWNlID0gMDsgc2xpY2UgPCAxIDw8IGV4dHJhOyBzbGljZSsrKSB7XG4gICAgICBjb25zdCBob2xkZXIgPSBoKFwiZGl2XCIsIFwibGcta21hcC1ob2xkZXJcIiwgbWFwcyk7XG4gICAgICBjb25zdCBXID0gTEJMVyArIG5DICogQ1cgKyA4LCBIID0gSERSSCArIG5SICogQ0ggKyA4O1xuICAgICAgY29uc3Qgc3ZnID0gcyhcInN2Z1wiLCB7IGNsYXNzOiBcImxnLXN2ZyBsZy1rbWFwXCIsIHZpZXdCb3g6IGAwIDAgJHtXfSAke0h9YCwgd2lkdGg6IFcsIGhlaWdodDogSCB9LCBob2xkZXIpO1xuICAgICAgc3Zncy5wdXNoKHN2Zyk7XG4gICAgICBzKFwibGluZVwiLCB7IGNsYXNzOiBcImxnLWtsaW5lXCIsIHgxOiAwLCB5MTogMCwgeDI6IExCTFcsIHkyOiBIRFJIIH0sIHN2Zyk7XG4gICAgICBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWtsYWJlbFwiLCB4OiBMQkxXIC0gNiwgeTogMTUsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBzdmcsIGMuaW5wdXRzLnNsaWNlKHJvd1ZhcnMsIGdyaWRWYXJzKS5qb2luKFwiXCIpKTtcbiAgICAgIHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGcta2xhYmVsXCIsIHg6IDYsIHk6IEhEUkggLSA3IH0sIHN2ZywgYy5pbnB1dHMuc2xpY2UoMCwgcm93VmFycykuam9pbihcIlwiKSk7XG4gICAgICBLR1JBWShjb2xWYXJzKS5mb3JFYWNoKChjZywgaikgPT4gcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1rY29kZVwiLCB4OiBMQkxXICsgKGogKyAwLjUpICogQ1csIHk6IEhEUkggLSA4LCBcInRleHQtYW5jaG9yXCI6IFwibWlkZGxlXCIgfSwgc3ZnLCBiaXRzKGNnLCBjb2xWYXJzKSkpO1xuICAgICAgS0dSQVkocm93VmFycykuZm9yRWFjaCgocmcsIGkpID0+IHMoXCJ0ZXh0XCIsIHsgY2xhc3M6IFwibGcta2NvZGVcIiwgeDogTEJMVyAtIDgsIHk6IEhEUkggKyAoaSArIDAuNSkgKiBDSCArIDQsIFwidGV4dC1hbmNob3JcIjogXCJlbmRcIiB9LCBzdmcsIGJpdHMocmcsIHJvd1ZhcnMpKSk7XG4gICAgICBcbiAgICAgIEtHUkFZKHJvd1ZhcnMpLmZvckVhY2goKHJnLCBpKSA9PiBLR1JBWShjb2xWYXJzKS5mb3JFYWNoKChjZywgaikgPT4ge1xuICAgICAgICBjb25zdCBtID0gY2VsbEluZGV4KHJnLCBjZywgc2xpY2UpLCB2YWwgPSBhbGxbbV1bZS5uYW1lXTtcbiAgICAgICAgY29uc3QgcmVjdCA9IHMoXCJyZWN0XCIsIHsgY2xhc3M6IFwibGcta2NlbGxcIiwgeDogTEJMVyArIGogKiBDVywgeTogSERSSCArIGkgKiBDSCwgd2lkdGg6IENXLCBoZWlnaHQ6IENIIH0sIHN2Zyk7XG4gICAgICAgIFxuICAgICAgICBjb25zdCBpc0RvbnRDYXJlID0gdmFsID09PSAtMTtcbiAgICAgICAgLy8gVXNlIFNWRy1zcGVjaWZpYyBjbGFzcyBmb3IgRG9uJ3QgQ2FyZSAoWClcbiAgICAgICAgY29uc3QgdGV4dENsYXNzID0gXCJsZy1rdmFsXCIgKyAodmFsID09PSAxID8gXCIgb25lXCIgOiBcIlwiKSArIChpc0RvbnRDYXJlID8gXCIgbGcta3ZhbC14XCIgOiBcIlwiKTtcbiAgICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogdGV4dENsYXNzLCB4OiBMQkxXICsgKGogKyAwLjUpICogQ1csIHk6IEhEUkggKyAoaSArIDAuNSkgKiBDSCArIDUsIFwidGV4dC1hbmNob3JcIjogXCJtaWRkbGVcIiB9LCBzdmcsIGlzRG9udENhcmUgPyBcIlhcIiA6IFN0cmluZyh2YWwpKTtcbiAgICAgICAgXG4gICAgICAgIC8vIEFkZCBjZWxsIG51bWJlciBpbiB0aGUgYm90dG9tIHJpZ2h0IGNvcm5lciB3aXRoIHRoZSBuZXcgaW52ZXJ0ZWQgY2xhc3NcbiAgICAgICAgcyhcInRleHRcIiwgeyBjbGFzczogXCJsZy1rbnVtXCIsIHg6IExCTFcgKyAoaiArIDEpICogQ1cgLSA0LCB5OiBIRFJIICsgKGkgKyAxKSAqIENIIC0gNCwgXCJ0ZXh0LWFuY2hvclwiOiBcImVuZFwiIH0sIHN2ZywgU3RyaW5nKG0pKTtcblxuICAgICAgICBjbGlja2FibGUocmVjdCwgKCkgPT4gY3R4Lm9uUGljayhtKSk7XG4gICAgICAgIGFjdGl2ZXMucHVzaCh7IHJlY3QsIG0gfSk7XG4gICAgICB9KSk7XG4gICAgICBcbiAgICAgIGUuY292LmNvdmVyLmZvckVhY2goKGNiLCBnaSkgPT4ge1xuICAgICAgICBjb25zdCBjb2xvciA9IEtDT0xPUlNbZ2kgJSBLQ09MT1JTLmxlbmd0aF0sIGluc2V0ID0gMyArIGdpICUgMyAqIDM7XG4gICAgICAgIGttYXBQaWVjZXMoY2IsIG4sIGdyaWRWYXJzLCByb3dWYXJzLCBjb2xWYXJzLCBleHRyYSwgc2xpY2UpLmZvckVhY2goKHApID0+IHtcbiAgICAgICAgICBjb25zdCB4MCA9IExCTFcgKyBwLmMwICogQ1cgKyAocC5vTCA/IDAgOiBpbnNldCksIHgxID0gTEJMVyArIChwLmMxICsgMSkgKiBDVyAtIChwLm9SID8gMCA6IGluc2V0KTtcbiAgICAgICAgICBjb25zdCB5MCA9IEhEUkggKyBwLnIwICogQ0ggKyAocC5vVCA/IDAgOiBpbnNldCksIHkxID0gSERSSCArIChwLnIxICsgMSkgKiBDSCAtIChwLm9CID8gMCA6IGluc2V0KTtcbiAgICAgICAgICBzKFwicmVjdFwiLCB7IGNsYXNzOiBcImxnLWtmaWxsXCIsIHg6IHgwLCB5OiB5MCwgd2lkdGg6IHgxIC0geDAsIGhlaWdodDogeTEgLSB5MCwgcng6IDgsIGZpbGw6IGNvbG9yIH0sIHN2Zyk7XG4gICAgICAgICAgcyhcInBhdGhcIiwgeyBjbGFzczogXCJsZy1rZ3JvdXBcIiwgZDogb3V0bGluZVBhdGgoeDAsIHkwLCB4MSAtIHgwLCB5MSAtIHkwLCA4LCBwLm9MLCBwLm9SLCBwLm9ULCBwLm9CKSwgc3Ryb2tlOiBjb2xvciB9LCBzdmcpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgaWYgKGV4dHJhKSBzKFwidGV4dFwiLCB7IGNsYXNzOiBcImxnLWtjb2RlXCIsIHg6IFcgLSA2LCB5OiAxNCwgXCJ0ZXh0LWFuY2hvclwiOiBcImVuZFwiIH0sIHN2ZywgYy5pbnB1dHMuc2xpY2UoZ3JpZFZhcnMpLmpvaW4oXCJcIikgKyBcIj1cIiArIGJpdHMoc2xpY2UsIGV4dHJhKSk7XG4gICAgfVxuICAgIGNvbnN0IGxlZ2VuZCA9IGgoXCJkaXZcIiwgXCJsZy1sZWdlbmRcIiwgYmxrKTtcbiAgICBlLmNvdi5jb3Zlci5mb3JFYWNoKChjYiwgZ2kpID0+IHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBoKFwic3BhblwiLCBcImxnLWxlZ2VuZC1pdGVtXCIsIGxlZ2VuZCk7XG4gICAgICBoKFwic3BhblwiLCBcImxnLXN3YXRjaFwiLCBpdGVtKS5zdHlsZS5iYWNrZ3JvdW5kID0gS0NPTE9SU1tnaSAlIEtDT0xPUlMubGVuZ3RoXTtcbiAgICAgIG1hdGgoY3ViZUxhdGV4KGMsIGNiKSwgaXRlbSk7XG4gICAgfSk7XG4gIH0pO1xuICByZXR1cm4geyBtYXJrQWN0aXZlKGlkeCkge1xuICAgIGFjdGl2ZXMuZm9yRWFjaCgoYSkgPT4gYS5yZWN0LmNsYXNzTGlzdC50b2dnbGUoXCJsZy1rYWN0aXZlXCIsIGEubSA9PT0gaWR4KSk7XG4gIH0gfTtcbn0iLCAiLy8gcGFja2FnZXMvbG9naWMtZ3JhcGgvc3JjL3VpL25hdHVyYWwtbW9kYWwuanNcbmltcG9ydCB7IE1vZGFsIH0gZnJvbSBcIm9ic2lkaWFuXCI7XG5pbXBvcnQgeyB0IH0gZnJvbSBcIi4uL2kxOG4uanNcIjtcblxuZXhwb3J0IGNsYXNzIE5hdHVyYWxMYW5ndWFnZU1vZGFsIGV4dGVuZHMgTW9kYWwge1xuICBjb25zdHJ1Y3RvcihhcHAsIG9uU3VibWl0KSB7XG4gICAgc3VwZXIoYXBwKTtcbiAgICB0aGlzLm9uU3VibWl0ID0gb25TdWJtaXQ7XG4gIH1cblxuICBvbk9wZW4oKSB7XG4gICAgY29uc3QgeyBjb250ZW50RWwgfSA9IHRoaXM7XG4gICAgY29udGVudEVsLmNyZWF0ZUVsKFwiaDJcIiwgeyB0ZXh0OiB0KCdubHBfdGl0bGUnKSB9KTtcbiAgICBjb250ZW50RWwuY3JlYXRlRWwoXCJwXCIsIHsgdGV4dDogdCgnbmxwX2Rlc2MnKSB9KTtcblxuICAgIGNvbnN0IHRleHRBcmVhID0gY29udGVudEVsLmNyZWF0ZUVsKFwidGV4dGFyZWFcIik7XG4gICAgdGV4dEFyZWEuc3R5bGUud2lkdGggPSBcIjEwMCVcIjtcbiAgICB0ZXh0QXJlYS5zdHlsZS5oZWlnaHQgPSBcIjEwMHB4XCI7XG4gICAgdGV4dEFyZWEuc3R5bGUubWFyZ2luQm90dG9tID0gXCIxZW1cIjtcbiAgICB0ZXh0QXJlYS5zdHlsZS5yZXNpemUgPSBcInZlcnRpY2FsXCI7XG4gICAgXG4gICAgY29uc3Qgc3VibWl0QnRuID0gY29udGVudEVsLmNyZWF0ZUVsKFwiYnV0dG9uXCIsIHsgdGV4dDogdCgnbmxwX2J0bicpIH0pO1xuICAgIHN1Ym1pdEJ0bi5hZGRDbGFzcyhcIm1vZC1jdGFcIik7XG5cbiAgICBjb25zdCBoYW5kbGVTdWJtaXQgPSAoKSA9PiB7XG4gICAgICBjb25zdCB0ZXh0ID0gdGV4dEFyZWEudmFsdWUudHJpbSgpO1xuICAgICAgaWYgKHRleHQpIHtcbiAgICAgICAgdGhpcy5jbG9zZSgpO1xuICAgICAgICB0aGlzLm9uU3VibWl0KHRleHQpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBzdWJtaXRCdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIGhhbmRsZVN1Ym1pdCk7XG4gICAgdGV4dEFyZWEuYWRkRXZlbnRMaXN0ZW5lcihcImtleWRvd25cIiwgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gXCJFbnRlclwiICYmICFlLnNoaWZ0S2V5KSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaGFuZGxlU3VibWl0KCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgXG4gICAgdGV4dEFyZWEuZm9jdXMoKTtcbiAgfVxuXG4gIG9uQ2xvc2UoKSB7XG4gICAgdGhpcy5jb250ZW50RWwuZW1wdHkoKTtcbiAgfVxufSJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUNBLElBQUFBLG1CQUE0Qzs7O0FDQXJDLElBQU0sUUFBUTtBQUFBLEVBQ25CLEtBQUssRUFBRSxLQUFLLEdBQUcsT0FBTyxPQUFPLEtBQUssT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFLE1BQU0sQ0FBQyxNQUFNLENBQUMsRUFBRTtBQUFBLEVBQ3RFLE1BQU0sRUFBRSxLQUFLLEdBQUcsT0FBTyxPQUFPLEtBQUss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QU0sRUFBRTtBQUMzRTtBQUVPLFNBQVMsWUFBWSxHQUFHLEdBQUcsR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSTtBQUMxRCxRQUFNLE1BQU0sQ0FBQyxNQUFNLENBQUMsS0FBSyxJQUFJLEdBQUcsTUFBTSxDQUFDLE1BQU0sQ0FBQyxLQUFLLElBQUksR0FBRyxNQUFNLENBQUMsTUFBTSxDQUFDLEtBQUssSUFBSSxHQUFHLE1BQU0sQ0FBQyxNQUFNLENBQUMsS0FBSyxJQUFJO0FBQzNHLFFBQU0sSUFBSSxDQUFDO0FBQ1gsTUFBSSxDQUFDO0FBQUksTUFBRSxLQUFLLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQyxLQUFLLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQyxFQUFFO0FBQ3ZELE1BQUk7QUFBSyxNQUFFLEtBQUssSUFBSSxJQUFJLElBQUksR0FBRyxJQUFJLENBQUMsS0FBSyxHQUFHLElBQUksR0FBRyxVQUFVLElBQUksQ0FBQyxJQUFJLElBQUksR0FBRyxFQUFFO0FBQy9FLE1BQUksQ0FBQztBQUFJLE1BQUUsS0FBSyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUksR0FBRyxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEVBQUU7QUFDaEUsTUFBSTtBQUFLLE1BQUUsS0FBSyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUcsVUFBVSxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksRUFBRSxFQUFFO0FBQ3pGLE1BQUksQ0FBQztBQUFJLE1BQUUsS0FBSyxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLEtBQUssSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFLEVBQUU7QUFDakUsTUFBSTtBQUFLLE1BQUUsS0FBSyxJQUFJLElBQUksR0FBRyxJQUFJLElBQUksRUFBRSxLQUFLLEdBQUcsSUFBSSxHQUFHLFVBQVUsQ0FBQyxJQUFJLElBQUksS0FBSyxHQUFHLEVBQUU7QUFDakYsTUFBSSxDQUFDO0FBQUksTUFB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QWlCLENBQUM7QUFBQSxRQUMxQixnQkFBZ0IsQ0FBQyxPQUFPLEdBQUcsaUJBQWlCLElBQUksSUFBSTtBQUFBLE1BQ3RELENBQUM7QUFBQSxJQUNILENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFQSxXQUFXO0FBQ1QsU0FBSyxXQUFXLFFBQVEsQ0FBQyxNQUFNO0FBQzdCLFVBQUksRUFBRTtBQUFTLFVBQUUsUUFBUTtBQUFBLElBQzNCLENBQUM7QUFDRCxTQUFLLFdBQVcsTUFBTTtBQUFBLEVBQ3hCO0FBQUEsRUFFQSxhQUFhO0FBQ1gsU0FBSyxJQUFJLFVBQVUsZ0JBQWdCLFVBQVUsRUFBRSxRQUFRLENBQUMsU0FBUztBQUMvRCxZQUFNLE9BQU8sS0FBSztBQUNsQixVQUFJLENBQUM7QUFBTTtBQUNYLFVBQUksS0FBSyxlQUFlLE9BQU8sS0FBSyxZQUFZLGFBQWEsWUFBWTtBQUN2RSxhQUFLLFlBQVksU0FBUyxJQUFJO0FBQUEsTUFDaEM7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFQSxNQUFNLGVBQWU7QUFDbkIsU0FBSyxXQUFXLGlCQUFpQixNQUFNLEtBQUssU0FBUyxDQUFDO0FBQ3RELGdCQUFZLEtBQUssU0FBUyxRQUFRO0FBQUEsRUFDcEM7QUFBQSxFQUVBLE1BQU0sZUFBZTtBQUNuQixTQUFLLFdBQVcsT0FBTyxPQUFPLEtBQUssVUFBVSxpQkFBaUIsS0FBSyxRQUFRLENBQUM7QUFDNUUsZ0JBQVksS0FBSyxTQUFTLFFBQVE7QUFDbEMsVUFBTSxLQUFLLFNBQVMsS0FBSyxRQUFRO0FBQUEsRUFDbkM7QUFDRjsiLAogICJuYW1lcyI6IFsiaW1wb3J0X29ic2lkaWFuIiwgInMiLCAidCIsICJtYXRjaCIsICJpbXBvcnRfb2JzaWRpYW4iLCAicyIsICJ0IiwgImltcG9ydF9vYnNpZGlhbjIiLCAidCIsICJpbXBvcnRfb2JzaWRpYW4iLCAiaW1wb3J0X29ic2lkaWFuIiwgImltcG9ydF9vYnNpZGlhbiIsICJ0IiwgImltcG9ydF9vYnNpZGlhbiIsICJ0IiwgInQiLCAidCIsICJpbXBvcnRfb2JzaWRpYW4iXQp9Cg==
