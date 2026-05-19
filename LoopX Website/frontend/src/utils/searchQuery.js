// Postman-style search query parser used by the Admin & Concierge dashboards.
//
// Supported syntax (case-insensitive, space-separated tokens):
//   plain word        -> matches any field via substring
//   key:value         -> matches only that field (substring)
//   key:"two words"   -> quoted values keep their spaces
//   -key:value        -> negation (exclude rows that match)
//   -word             -> negation on free text
//
// Field aliases are configured per table (see callers). Unknown keys fall back
// to a generic free-text match so users never get a silent empty result.

const TOKEN_RE = /-?(?:[\w.]+:)?(?:"[^"]*"|\S+)/g;

export function parseQuery(input) {
  const out = [];
  const raw = String(input || '').trim();
  if (!raw) return out;
  const tokens = raw.match(TOKEN_RE) || [];
  for (let t of tokens) {
    const negate = t.startsWith('-');
    if (negate) t = t.slice(1);
    const colon = t.indexOf(':');
    let key = null;
    let value = t;
    if (colon > 0) {
      key = t.slice(0, colon).toLowerCase();
      value = t.slice(colon + 1);
    }
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    value = value.toLowerCase();
    if (!value) continue;
    out.push({ key, value, negate });
  }
  return out;
}

/**
 * Build a row-matcher for a given field map.
 *
 * @param {string} input    The raw search box string.
 * @param {object} fieldMap { aliasKey: (row) => stringOrArray, ... }
 *                          Keys are what the user types before the colon.
 *                          The `_all` key (optional) provides the haystack
 *                          for plain (no-key) tokens; if omitted, all fields
 *                          are concatenated.
 * @returns {(row) => boolean}
 */
export function buildMatcher(input, fieldMap) {
  const tokens = parseQuery(input);
  if (tokens.length === 0) return () => true;

  const fieldKeys = Object.keys(fieldMap).filter((k) => k !== '_all');
  const allGetter =
    fieldMap._all ||
    ((row) => fieldKeys.map((k) => fieldMap[k](row)).flat().filter(Boolean).join(' '));

  const fieldVal = (row, key) => {
    const getter = fieldMap[key];
    if (!getter) return null;
    const v = getter(row);
    return Array.isArray(v) ? v.join(' ') : v;
  };

  return (row) => {
    for (const { key, value, negate } of tokens) {
      let hay;
      if (key) {
        const v = fieldVal(row, key);
        // Unknown field name -> fall back to all-fields haystack so users
        // aren't punished for typos like `mail:` instead of `email:`.
        hay = v != null ? v : allGetter(row);
      } else {
        hay = allGetter(row);
      }
      const hit = String(hay || '').toLowerCase().includes(value);
      if (negate ? hit : !hit) return false;
    }
    return true;
  };
}
