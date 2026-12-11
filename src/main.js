// packages/logic-graph/src/main.js
import { Plugin, loadMathJax, Notice } from "obsidian";
import { GATES } from "./core/gates.js";
import { parse } from "./core/parser.js";
import { parseNaturalText } from "./core/natural.js";
import { LogicGraphSettingTab } from "./settings/tab.js";
import { sanitizeSettings } from "./settings/settings.js";
import { PROVIDERS } from "./settings/providers.js";
import { fence, TemplateModal } from "./templates.js";
import { renderBlock } from "./ui/block.js";
import { NaturalLanguageModal } from "./ui/natural-modal.js";
import { t, setLanguage } from "./i18n.js";

export default class LogicGraphPlugin extends Plugin {
  constructor() {
    super(...arguments);
    this.liveBlocks = new Set();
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
          await loadMathJax();
        } catch (e) {}
        const handle = renderBlock(source, el, this);
        if (handle && handle.dispose) this.liveBlocks.add(handle);
      });
    });

    this.addCommand({
      id: "insert-block",
      name: t('cmd_insert'),
      editorCallback: (ed) => ed.replaceSelection(fence("(a,b) AND (c)\n(c,b) XOR (d)\n(d) NOT (y)"))
    });
    
    this.addCommand({
      id: "insert-help",
      name: t('cmd_help'),
      editorCallback: (ed) => ed.replaceSelection(fence("@help"))
    });
    
    this.addCommand({
      id: "insert-template",
      name: t('cmd_template'),
      editorCallback: (ed) => new TemplateModal(this.app, (tpl) => ed.replaceSelection(fence(tpl.code))).open()
    });
    
    this.addCommand({
      id: "wrap-selection",
      name: t('cmd_wrap'),
      editorCallback: (ed) => {
        const sel = ed.getSelection();
        ed.replaceSelection(fence(sel || "(a,b) AND (y)"));
      }
    });

    this.addCommand({
      id: "insert-natural-language",
      name: t('cmd_natural'),
      editorCallback: (ed) => {
        const selection = ed.getSelection();
        const processText = (text) => {
          if (!text) return;
          try {
            const logicCode = parseNaturalText(text);
            ed.replaceSelection(fence(logicCode));
          } catch (e) {
            new Notice(t('nlp_err', e.message));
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
        name: t('cmd_gate', type),
        editorCallback: (ed) => ed.replaceSelection(GATES[type].min === 1 ? `(a) ${type} (y)\n` : `(a,b) ${type} (y)\n`)
      });
    });

    ["@simplify structural", "@bubbles", "@timing-both", "@timing-graph", "@timing-animation", "@hide table", "@show kmap"].forEach((d) => {
      this.addCommand({
        id: "directive-" + d.slice(1).replace(/\s+/g, "-"),
        name: t('cmd_directive', d),
        editorCallback: (ed) => ed.replaceSelection(d + "\n")
      });
    });
  }

  onunload() {
    this.liveBlocks.forEach((b) => {
      if (b.dispose) b.dispose();
    });
    this.liveBlocks.clear();
  }

  refreshAll() {
    this.app.workspace.getLeavesOfType("markdown").forEach((leaf) => {
      const view = leaf.view;
      if (!view) return;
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
}