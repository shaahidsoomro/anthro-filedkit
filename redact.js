// anthro-fieldkit: on-device identifier check.
// Pure functions, no network access. Suggestions are never applied automatically:
// the student reviews each one before the text is changed.
(function (root) {
  const PATTERNS = [
    { kind: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, suggestion: "[email]" },
    { kind: "phone", re: /\+?\d[\d\s-]{7,}\d/g, suggestion: "[phone]" },
    { kind: "url", re: /\bhttps?:\/\/\S+|\bwww\.\S+/gi, suggestion: "[website]" },
    {
      kind: "organization",
      re: /\b(?:[A-Z][\w&-]*\s){1,4}(?:Trust|Foundation|Institute|Society|Association|Collective|Network|Union|Council|Alliance|Organization|Organisation|Media|Press)\b/g,
      suggestion: "[organization]",
    },
    {
      kind: "possible name",
      // Two or three capitalised words in a row, e.g. "Sana Malik".
      re: /\b[A-Z][a-z]+\s[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b/g,
      suggestion: "[person]",
    },
  ];

  // knownNames: [{ realName, label }] for actors whose real names are stored.
  // Any match to a stored real name is flagged first, with its pseudonym as the suggestion.
  function findIdentifiers(text, knownNames = []) {
    const found = [];

    for (const actor of knownNames) {
      if (!actor.realName) continue;
      const escaped = actor.realName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "gi");
      let m;
      while ((m = re.exec(text)) !== null) {
        found.push({ start: m.index, end: m.index + m[0].length, match: m[0], kind: "stored name", suggestion: actor.label });
      }
    }

    for (const p of PATTERNS) {
      const re = new RegExp(p.re.source, p.re.flags);
      let m;
      while ((m = re.exec(text)) !== null) {
        found.push({ start: m.index, end: m.index + m[0].length, match: m[0], kind: p.kind, suggestion: p.suggestion });
      }
    }

    // Keep the first match at each position; drop overlaps (stored names win because they are added first).
    found.sort((a, b) => a.start - b.start || b.end - a.end);
    const kept = [];
    let lastEnd = -1;
    for (const f of found) {
      if (f.start >= lastEnd) {
        kept.push({ ...f, id: kept.length });
        lastEnd = f.end;
      }
    }
    return kept;
  }

  // accepted: array of finding objects the student approved.
  function applyRedactions(text, accepted) {
    const sorted = [...accepted].sort((a, b) => b.start - a.start);
    let out = text;
    for (const f of sorted) {
      out = out.slice(0, f.start) + f.suggestion + out.slice(f.end);
    }
    return out;
  }

  const api = { findIdentifiers, applyRedactions };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.redact = api;
})(typeof window !== "undefined" ? window : globalThis);
