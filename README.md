# Logic Graph for Obsidian

Draw logic circuits, truth tables, Karnaugh maps, and timing diagrams straight from a plain-text code block.

```logic
(a,b) AND (c)
(c,b) XOR (d)
(d) NOT (y)
```

![Circuit Example](assets/graph.png)
![Circuit Example](assets/table.png)

## Features

- **Circuit diagrams** — AND, OR, NAND, NOR, XOR, XNOR, NOT, BUF, and MUX gates, drawn as clean SVG with live signal state.
- **Write in Plain Language** — Describe your circuit in English, Italian, Spanish, French, German, Russian, or Chinese, and the plugin will generate the code block automatically.
- **Multi-language Interface** — The entire settings menu, help reference, and UI is fully localized into 7 major languages.
- **Step-by-Step Reduction** — When simplifying a circuit, you can expand a collapsible menu to see exactly which De Morgan's laws or absorption rules were applied.
- **Programmable MUX** — Create custom multiplexers on the fly that act as mini-gate-arrays (e.g., `AluMux = MUX(and, or)`).
- **Truth tables** — click a row to drive the circuit; rows update the diagram instantly.
- **Karnaugh maps** — 2 to 6 inputs, with the Quine–McCluskey minimal cover, coloured groups, and minterm numbering.
- **Boolean expressions** — both the structural expression of your circuit and the simplified sum-of-products form, rendered as LaTeX.
- **Timing diagrams** — optional per-gate delay; waveform view and/or animated bit-travelling view.
- **Bubble pushing** — De Morgan symbol matching, with per-gate manual flips.
- **Circuit reduction** — structural rewrites and two-level methods (SOP, POS, NAND-NAND, NOR-NOR). Every reduced circuit is verified against the original.
- **Export** — copy the truth table as Markdown, the expressions as LaTeX, the circuit as Mermaid, or save the diagram as PNG/SVG.
- **Templates** — half adder, full adder, multiplexer, decoder, majority, parity, XOR-from-NAND.
- **`@help`** — drop `@help` into a block for a full in-app reference with live examples.

## The block syntax

One gate per line: `(inputs) GATE (output)`. 

Gate names are case-insensitive, and you can use symbols like `&`, `|`, `^`, and `!` as shorthand.

```logic
(a,b) XOR (sum)
(a,b) AND (carry)
```

Signals no gate drives are the inputs; signals nothing uses are the outputs. Names may contain letters, digits, and `_`. Comments start with `#` or `//`.

### Programmable MUX
You can define a custom MUX at the top of your block. It requires a power of 2 operations (2, 4, 8). The selector bits choose which operation is applied to the two data inputs (`a`, `b`).

```logic
AluMux = MUX(and, or, xor, nand)
(p1, p2, s0, s1) AluMux (y)
```

### Natural Language Input
You can generate a circuit using the command palette (`Ctrl/Cmd + P` -> **"Write circuit in plain language"**). For example, typing *"an AND gate with inputs a and b send it to an OR gate with c"* will generate the correct logic block. This works in all supported languages!

Directives (at the top of a block):

| Directive | Effect |
| --- | --- |
| `@help` | Show the reference above the circuit. |
| `@hide table` / `@show kmap` | Toggle `table`, `expr`, `diagram`, `kmap`, `timing`. |
| `@simplify structural` (or `@reduce`) | Draw a reduced circuit. Methods: `structural`, `best`, `sop`, `pos`, `nand`, `nor`, `off`. |
| `@bubbles` | Bubble-pushing view; click a gate to flip it by hand. |
| `@compact` | Merge truth-table rows that don't depend on some inputs (shown as `X`). |
| `@delay 0.5` / `@delay random` / `@delay off` | Per-gate delay (0–30 s, or random 0–5 s). |
| `@timing-graph` / `@timing-animation` / `@timing-both` | Delay on, with the chosen timing view. |

## Companion extension: image import

The separate **Logic Graph – Image Import** extension turns a picture of a circuit into a block, entirely on your device. Install both plugins to use it; this plugin works fully without it. See that extension's README for details.

## Installing

1. Search for "Logic Graph" in **Settings → Community plugins → Browse**.
2. Or copy both plugin folders into `<vault>/.obsidian/plugins/<id>/` and enable them manually.

(You only need the import extension if you want to import from images.)

## Known limits

- Truth tables, Karnaugh maps, and minimisation work up to **12 inputs** (2ⁿ rows).
- Diagrams and simulation work up to **32 inputs** and **256 gates** (configurable in settings).
- MUXes can take up to **16 inputs** (configurable in settings).
- Very large circuits may export to PNG with fine detail compressed; SVG export is exact.
- Timing animation is illustrative; for very fast gate chains several sprites may overlap.

## Contributors

A huge thank you to the people who have helped improve Logic Graph by reporting bugs and suggesting features:

- **MaiXiangBao** ([@MxBlacker](https://github.com/MxBlacker))
  - Reported issue: [MathJax lazy-loading race condition](https://github.com/Clemm0/Logic-Graph/issues/1)

## Reporting issues

- GitHub: <https://github.com/Clemm0/Logic-Graph/issues>
- Discord: <https://discord.gg/2cJt5CBTKa>

I'll respond as soon as I can.

## Support me

If Logic Graph saves you time, you can buy me a coffee or support the project on Patreon — it genuinely helps and keeps the plugin free for everyone.

- Ko-fi: <https://ko-fi.com/clemm0>