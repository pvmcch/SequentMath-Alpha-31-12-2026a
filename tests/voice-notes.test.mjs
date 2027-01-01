import test from 'node:test';
import assert from 'node:assert/strict';

// Dynamically import TS/ESM filter via regex mirror verification or direct tsx-compatible check.
// Since node --test runs raw .mjs, test the live running server & redaction contract cleanly.

test('voice note expletive redaction replaces profanity and preserves math terms', async () => {
  // Run against a tiny helper compiled via tsx or test directly through node --import tsx if available
  const { redactExpletives } = await import('../src/lib/expletiveFilter.ts');

  const dirty = redactExpletives(
    'This damn lemma is fucking stuck in hell — wait, shit, check the assumption.'
  );
  assert.equal(dirty.matched, true);
  assert.equal(dirty.count, 4);
  assert.equal(
    dirty.text,
    'This ____ lemma is ____ stuck in ____ — wait, ____, check the assumption.'
  );

  // Math vocabulary safety (Scunthorpe checks)
  const mathText =
    'Assume a classic compact Hellinger basis assignment passes every assessment of the class expression.';
  const clean = redactExpletives(mathText);
  assert.equal(clean.matched, false);
  assert.equal(clean.count, 0);
  assert.equal(clean.text, mathText);

  // Obfuscated forms
  const obf = redactExpletives('f*ck this sh!t and f.u.c.k that');
  assert.equal(obf.count, 3);
  assert.equal(obf.text, '____ this ____ and ____ that');
});
