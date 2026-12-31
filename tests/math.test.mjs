import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  heads,
  MAX_SELECTED_HEADS,
  validateSelectedHeads,
  analyse,
  ledger,
} from '../server/math-attention.mjs';

test('30 ranked heads and real overlap scoring', () => {
  assert.equal(heads.length, 30);
  assert.equal(heads[0], 'Proof dependency');
  assert.equal(heads[1], 'Proof obligation');
  assert.equal(heads[5], 'Proof state');
  assert.equal(heads[6], 'Assumptions');
  assert.equal(heads[13], 'Verification status');
  assert.equal(heads[14], 'Literature');
  assert.equal(heads[20], 'Symmetries');
  assert.equal(heads[21], 'Numerical evidence');
  assert.equal(heads[22], 'Algebra and categories');
  assert.equal(heads[28], 'Token and sequence');
  assert.equal(heads[29], 'Canonical markup');

  const tokenHead = heads.indexOf('Token and sequence');
  const r = analyse('compact metric space', [{ text: 'compact metric space', author: 'B' }], [tokenHead]);
  assert.equal(r[0].matches[0].score, 1);
  assert.equal(r[0].matches[0].weight, 1);
});

test('maximum of 5 selected heads enforced', () => {
  assert.equal(MAX_SELECTED_HEADS, 5);
  assert.deepEqual(validateSelectedHeads([4, 0, 2, 2, 1, 3]), [0, 1, 2, 3, 4]);
  assert.throws(() => validateSelectedHeads([0, 1, 2, 3, 4, 5]), /maximum of 5/i);
});

test('encrypted ledger detects mutation', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'math-'));
  try {
    const file = path.join(dir, 'log');
    const l = ledger(file, 'ab'.repeat(32));
    l.append('layer', 'a', { text: 'secret' });
    l.append('run', 'b', { text: 'result' });
    assert.equal(l.read().length, 2);
    assert.ok(!fs.readFileSync(file, 'utf8').includes('secret'));
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('layer', 'other'));
    assert.throws(() => l.read(), /integrity/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('type tag never lowers a score', () => {
  const obligationHead = heads.indexOf('Proof obligation');
  const c = [{ text: 'lemma proof', author: 'B', kind: 'Proof obligation' }];
  const manual = analyse('lemma', c, [obligationHead])[0].matches[0].score;
  assert.equal(manual, 1);
  assert.equal(analyse('lemma', c, [obligationHead], 'Proof obligation')[0].matches[0].score, 1);
  assert.equal(analyse('nothing', c, [obligationHead], 'Proof obligation')[0].matches.length, 1);
});
