/**
 * Deterministic, LLM-independent expletive redaction filter.
 * Shared across browser live preview, edit-before-save, and server storage/dispatch.
 *
 * Replaces every matched expletive (including common inflections, spaced letters,
 * and basic punctuation/leetspeak obfuscations) with exactly `____`.
 * Uses strict word boundaries to avoid altering legitimate mathematical vocabulary.
 */

export interface RedactionResult {
  text: string;
  count: number;
  matched: boolean;
}

const REPLACEMENT = '____';

// Canonical word/phrase patterns (all case-insensitive, matched on full word boundaries).
// Carefully excludes substrings that appear inside standard English/math words
// (e.g., assume, class, compact, analysis, basis, assignment, pass, shell, expression).
const EXPLETIVE_PATTERNS: readonly RegExp[] = [
  // Multi-word phrases first so they redact cleanly
  /\bmother[\s._-]*f+[u*v@]+[\s._-]*c*[\s._-]*k+(?:er|ers|ed|ing)?\b/gi,
  /\bson\s+of\s+a\s+b[i1!*]+t+c*h+\b/gi,
  /\bpiece\s+of\s+sh[i1!*]+t+\b/gi,
  /\bf+[\s._-]*u+[\s._-]*c+[\s._-]*k+(?:er|ers|ed|ing|s|ups?|up|off)?\b/gi,
  /\bf[\s._*-]*[u*@#]+[\s._*-]*c*[\s._*-]*k+(?:er|ers|ed|ing|s)?\b/gi,
  /\bsh[i1!*]+t+(?:ty|tier|tiest|ting|ted|head|heads|show|storm|s)?\b/gi,
  /\bb[i1!*]+t+c*h+(?:es|ed|ing|y|ier|iest)?\b/gi,
  /\bb[a@*]+s+t+[a@*]+r+d+(?:s|ly)?\b/gi,
  /\ba[s$*]{2}h+[o0*]+l+e+(?:s)?\b/gi,
  /\ba[s$*]{2}(?:hat|hats|wipe|wipes|clown|clowns)\b/gi,
  /\bb[u*]+l+l+[\s._-]*sh[i1!*]+t+(?:ter|ters|ting|ted|s)?\b/gi,
  /\bd[a@*]+m+n+(?:ed|ing|it|s)?\b/gi,
  /\bd[i1!*]+c+k+(?:head|heads|wad|s|ed|ing)?\b/gi,
  /\bc[o0*]+c+k+(?:sucker|suckers|s|head|heads)?\b/gi,
  /\bp[u*]+s+s+y+(?:cat)?\b/gi,
  /\bc[u*]+n+t+(?:s|y)?\b/gi,
  /\bpr[i1!*]+c+k+(?:s)?\b/gi,
  /\btwat+(?:s)?\b/gi,
  /\bwank+(?:er|ers|ed|ing|s)?\b/gi,
  /\bbollocks\b/gi,
  /\bbugger+(?:ed|ing|s|off)?\b/gi,
  /\bbloody\s+hell\b/gi,
  /\bwh[o0*]+r+e+(?:s|d|ing)?\b/gi,
  /\bsl[u*]+t+(?:s|ty|tier)?\b/gi,
  /\bcr[a@*]+p+(?:py|pier|s)?\b/gi,
  /\bp[i1!*]+s+s+(?:ed|ing|er|ers|off)?\b/gi,
  /\bhell\b/gi,
  /\bars+e+h+[o0*]+l+e+(?:s)?\b/gi,
  /\bars+e+(?:d|s|hole|holes|wipe)?\b/gi,
  /\bshag+(?:ged|ging|ger|s)?\b/gi,
  /\bkn[o0*]+b+head+(?:s)?\b/gi,
  /\bd[o0*]+u+c+h+e+(?:bag|bags|s|y)?\b/gi,
  /\bjack[\s._-]*a[s$*]{2}(?:es)?\b/gi,
  /\bm[o0*]+f+[o0*]+(?:s)?\b/gi,
  /\bs+t+f+u+\b/gi,
  /\bg+t+f+o+\b/gi,
  /\bw+t+f+\b/gi,
  /\ba[s$]{2}\b/gi,
  /\bf\*+k(?:ed|ing|er|ers|s)?\b/gi,
  /\bs\*+t(?:ty|s)?\b/gi,
  /\bb\*+h(?:es|y)?\b/gi,
];

// Safe mathematical/academic exceptions that should never be flagged
// (e.g., "hell" inside "Hellinger" is already prevented by \b; standalone "Hell"
// stays redacted, while "ass" only triggers on exact standalone token \bass\b).
export function redactExpletives(input: string): RedactionResult {
  if (!input) {
    return { text: '', count: 0, matched: false };
  }

  let output = input;
  let count = 0;

  for (const pattern of EXPLETIVE_PATTERNS) {
    // Clone RegExp with fresh lastIndex to keep function pure and re-entrant
    const re = new RegExp(pattern.source, pattern.flags);
    output = output.replace(re, () => {
      count += 1;
      return REPLACEMENT;
    });
  }

  return {
    text: output,
    count,
    matched: count > 0,
  };
}
