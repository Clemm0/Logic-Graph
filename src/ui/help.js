// packages/logic-graph/src/ui/help.js
import { h } from "./dom.js";
import { copy } from "./copy.js";
import { renderBlock } from "./block.js";
import { t } from "../i18n.js";

export function renderHelp(parent, plugin) {
  var HALF_ADDER = "(a,b) XOR (sum)\n(a,b) AND (carry)";
  
  var HELP = [
    { title: t('help_sec_gates'), note: t('help_sec_gates_desc'), items: [
      ["AND", t('help_desc_and'), "(a,b) AND (y)"],
      ["OR", t('help_desc_or'), "(a,b) OR (y)"],
      ["NAND", t('help_desc_nand'), "(a,b) NAND (y)"],
      ["NOR", t('help_desc_nor'), "(a,b) NOR (y)"],
      ["XOR", t('help_desc_xor'), "(a,b) XOR (y)"],
      ["XNOR", t('help_desc_xnor'), "(a,b) XNOR (y)"],
      ["NOT", t('help_desc_not'), "(a) NOT (y)"],
      ["BUF", t('help_desc_buf'), "(a) BUF (y)"],
      ["MUX", t('help_desc_mux'), "(a, b, sel) MUX (y)"]
    ] },
    { title: t('help_sec_syntax'), items: [
      [t('help_name_several'), t('help_desc_several'), HALF_ADDER],
      [t('help_name_wide'), t('help_desc_wide'), "(a,b,c,d) AND (y)"],
      [t('help_name_prog'), t('help_desc_prog'), "AluMux = MUX(and, or, xor, nand)\n(a, b, s0, s1) AluMux (y)"],
      [t('help_name_comm'), t('help_desc_comm'), "(a,b) AND (y)  # a comment\n// another comment"]
    ] },
    { title: t('help_sec_directives'), items: [
      ["@help", t('help_desc_help'), "@hide table\n(a,b) AND (y)"],
      ["@hide / @show", t('help_desc_hide'), "@hide table\n@show kmap\n(a,b,c) OR (y)"],
      ["@simplify / @reduce", t('help_desc_simplify'), "@simplify structural\n(a) NOT (n1)\n(n1) NOT (n2)\n(n2,b) AND (y)"],
      ["@simplify nand", t('help_desc_simplify_nand'), "@simplify nand\n(a,b) AND (x)\n(b,c) AND (y1)\n(x,y1) OR (y)"],
      ["@bubbles", t('help_desc_bubbles'), "@bubbles\n(a,b) NAND (p)\n(c,d) NAND (q)\n(p,q) NAND (y)"],
      ["@compact", t('help_desc_compact'), "@compact\n(a,b) AND (x)\n(x,c) OR (y)"],
      ["@delay", t('help_desc_delay'), "@delay 0.5\n(a,b) AND (c)\n(c) NOT (y)"],
      ["@timing-graph", t('help_desc_timing_graph'), "@timing-graph\n@delay 0.5\n(a,b) AND (c)\n(c,b) XOR (y)"],
      ["@timing-animation", t('help_desc_timing_anim'), "@timing-animation\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"],
      ["@timing-both", t('help_desc_timing_both'), "@timing-both\n@delay 1\n(a,b) AND (c)\n(c,b) XOR (y)"]
    ] },
    { title: t('help_sec_click'), items: [
      [t('help_name_inputs'), t('help_desc_inputs'), null],
      [t('help_name_rows'), t('help_desc_rows'), null],
      [t('help_name_kmap'), t('help_desc_kmap'), null],
      [t('help_name_gates'), t('help_desc_gates'), null],
      ["export", t('help_desc_export'), null],
      [t('help_name_copy'), t('help_desc_copy'), null]
    ] },
    { title: t('help_sec_cmd'), items: [
      [t('help_name_cmd_insert'), t('help_desc_cmd_insert'), null],
      [t('help_name_cmd_template'), t('help_desc_cmd_template'), null],
      [t('help_name_cmd_wrap'), t('help_desc_cmd_wrap'), null],
      [t('help_name_cmd_gate'), t('help_desc_cmd_gate'), null]
    ] },
    { title: t('help_sec_set'), items: [
      [t('help_name_set_lim'), t('help_desc_set_lim'), null],
      [t('help_name_set_disp'), t('help_desc_set_disp'), null],
      [t('help_name_set_time'), t('help_desc_set_time'), null],
      [t('help_name_set_graph'), t('help_desc_set_graph'), null],
      [t('help_name_set_exp'), t('help_desc_set_exp'), null]
    ] }
  ];

  const zone = h("div", "lg-help", parent);
  h("div", "lg-help-title", zone, t('help_title'));
  HELP.forEach((sec) => {
    const box = h("div", "lg-help-sec", zone);
    h("div", "lg-title", box, sec.title);
    if (sec.note) h("div", "lg-note", box, sec.note);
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
        if (!det.open || done) return;
        done = true;
        h("pre", "lg-help-code", det, example);
        h("button", "lg-small", det, "copy example").addEventListener("click", () => copy("```logic\n" + example + "\n```"));
        renderBlock(example, h("div", "lg-help-live", det), plugin);
      });
    });
  });
}