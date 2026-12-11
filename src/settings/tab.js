// packages/logic-graph/src/settings/tab.js
import { PluginSettingTab, Setting } from "obsidian";
import { 
  HARD_MAX_INPUTS, HARD_MAX_GATES, ANALYSIS_MAX_INPUTS, 
  REDUCE_METHODS, TIMING_VIEWS, HARD_MAX_MUX_INPUTS 
} from "../core/constants.js";
import { parseSpacing } from "./settings.js";
import { METHOD_LABEL } from "../core/synthesize.js";
import { IMPORT_EXTENSION_ID } from "./providers.js";
import { t } from "../i18n.js";

export class LogicGraphSettingTab extends PluginSettingTab {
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
    
    const heading = (name) => new Setting(containerEl).setName(name).setHeading();
    const num = (setting, key, lo, hi, isInt) => setting.addText((text) => text.setValue(String(S[key])).onChange(async (v) => {
      const x = Number(v);
      if (v.trim() === "" || !Number.isFinite(x) || x < lo || x > hi) return;
      S[key] = isInt ? Math.round(x) : x;
      await save();
    }));
    
    containerEl.createEl("p", { text: `Logic Graph v${P.manifest.version}. ${t('set_desc')}` });
    
    new Setting(containerEl)
      .setName(t('set_language'))
      .setDesc(t('set_language_desc'))
      .addDropdown((d) => {
        d.addOption("auto", t('set_lang_auto'));
        d.addOption("en", t('set_lang_en'));
        d.addOption("it", t('set_lang_it'));
        d.addOption("es", t('set_lang_es'));
        d.addOption("fr", t('set_lang_fr'));
        d.addOption("de", t('set_lang_de'));
        d.addOption("ru", t('set_lang_ru'));
        d.addOption("zh", t('set_lang_zh'));
        d.setValue(S.language);
        d.onChange(async (v) => { 
          S.language = v; 
          await save(); 
          this.display();
        });
      });

    heading(t('set_limits'));
    num(
      new Setting(containerEl).setName(t('set_max_inputs')).setDesc(t('set_max_inputs_desc', HARD_MAX_INPUTS, ANALYSIS_MAX_INPUTS)),
      "maxInputs", 1, HARD_MAX_INPUTS, true
    );
    num(new Setting(containerEl).setName(t('set_max_gates')).setDesc(t('set_max_gates_desc', HARD_MAX_GATES)), "maxGates", 1, HARD_MAX_GATES, true);
    
    num(
      new Setting(containerEl).setName(t('set_max_mux')).setDesc(t('set_max_mux_desc', HARD_MAX_MUX_INPUTS)), 
      "maxMuxInputs", 2, HARD_MAX_MUX_INPUTS, true
    );

    heading(t('set_display'));
    new Setting(containerEl).setName(t('set_show_table')).setDesc(t('set_show_table_desc')).addToggle((tog) => tog.setValue(S.showTable).onChange(async (v) => { S.showTable = v; await save(); }));
    new Setting(containerEl).setName(t('set_show_expr')).addToggle((tog) => tog.setValue(S.showExpr).onChange(async (v) => { S.showExpr = v; await save(); }));
    new Setting(containerEl).setName(t('set_show_kmap')).setDesc(t('set_show_kmap_desc')).addToggle((tog) => tog.setValue(S.showKmap).onChange(async (v) => { S.showKmap = v; await save(); }));
    new Setting(containerEl).setName(t('set_compact')).setDesc(t('set_compact_desc')).addToggle((tog) => tog.setValue(S.collapseDontCare).onChange(async (v) => { S.collapseDontCare = v; await save(); }));
    new Setting(containerEl).setName(t('set_bubbles')).setDesc(t('set_bubbles_desc')).addToggle((tog) => tog.setValue(S.bubblePushing).onChange(async (v) => { S.bubblePushing = v; await save(); }));
    
    heading(t('set_timing'));
    new Setting(containerEl).setName(t('set_delay')).setDesc(t('set_delay_desc')).addToggle((tog) => tog.setValue(S.delayEnabled).onChange(async (v) => { S.delayEnabled = v; await save(); }));
    num(new Setting(containerEl).setName(t('set_delay_sec')).setDesc(t('set_delay_sec_desc')), "delaySeconds", -1, 30, false);
    new Setting(containerEl).setName(t('set_timing_view')).setDesc(t('set_timing_view_desc')).addDropdown((d) => {
      d.addOption("graph", "Graph");
      d.addOption("animation", "Animation");
      d.addOption("both", "Both");
      d.setValue(S.timingView).onChange(async (v) => { S.timingView = v; await save(); });
    });
    
    heading(t('set_graphic'));
    new Setting(containerEl).setName(t('set_hspacing')).setDesc(t('set_hspacing_desc')).addText((txt) => txt.setValue(String(S.hSpacing)).onChange(async (v) => {
      if (parseSpacing(v)) { S.hSpacing = v.trim(); await save(); }
    }));
    num(new Setting(containerEl).setName(t('set_vspacing')).setDesc(t('set_vspacing_desc')), "vSpacing", 0, 200, true);
    
    heading(t('set_exp'));
    new Setting(containerEl).setName(t('set_exp_simplify')).setDesc(t('set_exp_simplify_desc')).addToggle((tog) => tog.setValue(S.expSimplify).onChange(async (v) => { S.expSimplify = v; await save(); }));
    new Setting(containerEl).setName(t('set_reduce_method')).setDesc(t('set_reduce_method_desc')).addDropdown((d) => {
      Object.keys(METHOD_LABEL).forEach((k) => d.addOption(k, METHOD_LABEL[k]));
      d.setValue(S.simplifyMethod).onChange(async (v) => { S.simplifyMethod = v; await save(); });
    });
    
    this.displayImport(containerEl, save);
  }
  
  displayImport(containerEl, save) {
    const P = this.plugin;
    new Setting(containerEl).setName(t('set_import')).setHeading();
    const installed = !!(this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins[IMPORT_EXTENSION_ID]);
    containerEl.createEl("p", {
      cls: "lg-note",
      text: installed ? t('set_import_installed') : t('set_import_not_installed')
    });
  }
}