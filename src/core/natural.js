// packages/logic-graph/src/core/natural.js
import { getLanguage } from "../i18n.js";
import { NLP_GATES } from "../locales.js";

export function parseNaturalText(text) {
  let t = text.toLowerCase().replace(/[^a-z0-9\s,\u0400-\u04FF\u4E00-\u9FFF]/g, ' ');
  
  const lang = getLanguage();
  const gateDict = NLP_GATES[lang] || NLP_GATES['en'];

  const sortedEntries = Object.entries(gateDict).sort((a, b) => b[0].length - a[0].length);

  for (const [local, eng] of sortedEntries) {
    if (lang === 'en' && (local === 'and' || local === 'or')) continue;
    
    const regex = new RegExp(`${local}`, 'gi');
    
    t = t.replace(regex, (match, offset, string) => {
      const before = string[offset - 1];
      const after = string[offset + match.length];
      
      if (local.match(/[a-zA-Z\u0400-\u04FF]/)) {
        const isLetter = (c) => c && c.match(/[a-zA-Z\u0400-\u04FF]/);
        if (isLetter(before) || isLetter(after)) {
          return match;
        }
      }
      return ` ${eng} `;
    });
  }

  t = t.replace(/\b([a-z])\s+(AND|OR)\s+([a-z])\b/gi, "$1, $3");

  const gateRegex = /\b(and|or|xor|nand|nor|xnor|not|buf)(?:\s+gate)?\b/gi;
  const gates = [];
  let match;
  
  while ((match = gateRegex.exec(t)) !== null) {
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

  const vars = [...new Set(t.match(/\b[a-z]\b/g) || [])].filter(v => 
    !['i', 'o', 'e', 'u', 'y'].includes(v) || t.includes(`input ${v}`) || t.includes(`${v} and`) || t.includes(`${v} or`)
  );
  
  const availableVars = vars.length > 0 ? vars : ['a', 'b', 'c', 'd'];
  let varIndex = 0;
  const lines = [];
  
  gates.forEach((gate, i) => {
    let ins = [];
    const numInputs = gate.type === "NOT" || gate.type === "BUF" ? 1 : 2; 
    
    if (i > 0) {
      ins.push(gates[i - 1].output);
    }
    
    while (ins.length < numInputs) {
      if (varIndex >= availableVars.length) varIndex = 0; 
      ins.push(availableVars[varIndex++]);
    }
    
    gate.inputs = ins;
    const isLast = i === gates.length - 1;
    const outName = isLast ? "y" : gate.output;
    
    lines.push(`(${gate.inputs.join(",")}) ${gate.type} (${outName})`);
  });

  return lines.join("\n");
}