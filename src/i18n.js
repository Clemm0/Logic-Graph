// packages/logic-graph/src/i18n.js
import { moment } from "obsidian";
import { LOCALES } from "./locales.js";

let overrideLang = "auto";

export function setLanguage(lang) {
  overrideLang = lang || "auto";
}

export function getLanguage() {
  if (overrideLang !== "auto") return overrideLang;
  return moment.locale().slice(0, 2);
}

export function t(key, ...args) {
  const lang = getLanguage();
  const dict = LOCALES[lang] || LOCALES['en'];
  let text = dict[key] || LOCALES['en'][key] || key;
  
  args.forEach((arg, i) => {
    text = text.replace(`{${i}}`, arg);
  });
  
  return text;
}