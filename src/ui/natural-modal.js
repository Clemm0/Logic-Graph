// packages/logic-graph/src/ui/natural-modal.js
import { Modal } from "obsidian";
import { t } from "../i18n.js";

export class NaturalLanguageModal extends Modal {
  constructor(app, onSubmit) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: t('nlp_title') });
    contentEl.createEl("p", { text: t('nlp_desc') });

    const textArea = contentEl.createEl("textarea");
    textArea.style.width = "100%";
    textArea.style.height = "100px";
    textArea.style.marginBottom = "1em";
    textArea.style.resize = "vertical";
    
    const submitBtn = contentEl.createEl("button", { text: t('nlp_btn') });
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
}