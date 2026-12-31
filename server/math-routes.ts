import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import {
  heads,
  headMetadata,
  headTiers,
  MAX_SELECTED_HEADS,
  validateSelectedHeads,
  analyse,
  ledger,
} from './math-attention.mjs';

export const math = Router();
const LEDGER_FILE = 'server/data/math-attention.jsonl';
const log = () => ledger(LEDGER_FILE, process.env.SEQUENT_LEDGER_KEY);

const PREFS_FILE = path.resolve('server/data/math-head-prefs.json');
const DEFAULT_SELECTED = [0, 1, 2, 3, 4]; // Top 5 Essential heads

const DEMO_CONTRIBUTIONS = [
  {
    author: 'kenji',
    kind: 'Proof obligation',
    text: 'Formalization gap: CONJ-2 depends on a prerequisite lemma bounding L2 convolution norm over PSL(2, p). Open obligation unresolved in Lean 4 Mathlib; assume finite symmetric generating set S and prove goal for p >= 5.',
  },
  {
    author: 'amara',
    kind: 'Failed approaches',
    text: 'Dead end and obstruction: direct elementary Cheeger conductance failed as p grows. Also non-abelian BSG exponent loss contradicts our explicit epsilon target — possible counterexample regime if S is solvable. Goal hypothesis depends on Helfgott triple product lemma.',
  },
  {
    author: 'tomas',
    kind: 'Counterexamples',
    text: 'Audit review: verify hypothesis p >= 5 since p = 2 and p = 3 are false counterexamples (solvable PSL). Confirm whether the prerequisite Bourgain-Gamburd lemma depends on Zariski density and check failed assumptions in prior proof state.',
  },
  {
    author: 'elena',
    kind: 'Proof dependency',
    text: 'CONJ-2 L2-flattening goal depends on prerequisite lemma LEM-1 (Frobenius irrep degree) and open obligation LEM-5 (Helfgott growth). If the failed BSG exponent obstructs the bound, revise the proof state to decouple existential gap from explicit constant.',
  },
];

function readPrefs(): Record<string, number[]> {
  try {
    if (fs.existsSync(PREFS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Fallback to empty prefs map
  }
  return {};
}

function savePrefs(prefs: Record<string, number[]>): void {
  fs.mkdirSync(path.dirname(PREFS_FILE), { recursive: true });
  fs.writeFileSync(`${PREFS_FILE}.tmp`, JSON.stringify(prefs, null, 2));
  fs.renameSync(`${PREFS_FILE}.tmp`, PREFS_FILE);
}

function getMemberHeads(actor: string): number[] {
  const prefs = readPrefs();
  if (Array.isArray(prefs[actor])) {
    try {
      return validateSelectedHeads(prefs[actor]);
    } catch {
      return DEFAULT_SELECTED;
    }
  }
  return DEFAULT_SELECTED;
}

function openLedgerSafely() {
  const l = log();
  try {
    const rows = l.read();
    return { l, rows };
  } catch (err) {
    // In open-testing mode, an ephemeral SEQUENT_LEDGER_KEY changes on restart;
    // avoid locking out the demo if the previous ephemeral file cannot decrypt.
    const isOpenTesting = process.env.SEQUENT_OPEN_TESTING !== 'false';
    if (isOpenTesting && err instanceof Error && /unable to authenticate|integrity/i.test(err.message)) {
      if (fs.existsSync(LEDGER_FILE)) {
        fs.unlinkSync(LEDGER_FILE);
      }
      return { l, rows: [] };
    }
    throw err;
  }
}

function ensureDemoLayers(l: ReturnType<typeof ledger>, rows: any[]): any[] {
  const existingLayers = rows.filter((e) => e.type === 'layer');
  if (existingLayers.length > 0) return rows;

  const isOpenTesting = process.env.SEQUENT_OPEN_TESTING !== 'false';
  if (!isOpenTesting) return rows;

  let currentRows = [...rows];
  let previous: any = undefined;
  let corpus: any[] = [];
  for (let i = 0; i < DEMO_CONTRIBUTIONS.length; i++) {
    const c = DEMO_CONTRIBUTIONS[i];
    const contribution = {
      id: crypto.randomUUID(),
      author: c.author,
      text: c.text,
      kind: c.kind,
    };
    corpus = [...corpus, contribution];
    const event = l.append('layer', c.author, {
      label: `HMAL-${String(i + 1).padStart(4, '0')}`,
      parent: previous?.id,
      corpus,
      contribution,
    });
    currentRows.push(event);
    previous = event;
  }
  return currentRows;
}

math.get('/', (req, res) => {
  try {
    const actor = String((req as any).member?.id || 'default');
    const { l, rows } = openLedgerSafely();
    const seededRows = ensureDemoLayers(l, rows);
    res.json({
      heads,
      headMetadata,
      headTiers,
      maxSelectedHeads: MAX_SELECTED_HEADS,
      selectedHeads: getMemberHeads(actor),
      events: seededRows.map(({ payload, iv, tag, ...e }) => e),
    });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

math.post('/', (req, res) => {
  try {
    const actor = String((req as any).member.id);
    const b = req.body;

    if (b.action === 'select_heads') {
      const selected = validateSelectedHeads(b.heads);
      const prefs = readPrefs();
      prefs[actor] = selected;
      savePrefs(prefs);
      return void res.json({ selectedHeads: selected, maxSelectedHeads: MAX_SELECTED_HEADS });
    }

    const { l, rows: rawRows } = openLedgerSafely();
    const rows = ensureDemoLayers(l, rawRows);

    if (b.action === 'commit') {
      if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 20000)
        throw Error('Contribution required (max 20000 characters)');
      const previous = rows.filter((e) => e.type === 'layer').at(-1);
      const contribution = {
        id: crypto.randomUUID(),
        author: actor,
        text: b.text,
        kind: String(b.kind || '').slice(0, 100),
      };
      const corpus = [...(previous?.data.corpus || []), contribution];
      const event = l.append('layer', actor, {
        label: `HMAL-${String(rows.filter((e) => e.type === 'layer').length + 1).padStart(4, '0')}`,
        parent: previous?.id,
        corpus,
        contribution,
      });
      return void res.json(event);
    }

    if (b.action === 'run') {
      const layer = rows.find((e) => e.id === b.layer && e.type === 'layer');
      if (!layer) throw Error('No historical layer found. Commit a mathematical contribution first.');
      const q = String(b.query || layer.data.contribution.text).slice(0, 20000);
      const selected = Array.isArray(b.heads)
        ? validateSelectedHeads(b.heads)
        : getMemberHeads(actor);
      if (selected.length === 0) {
        throw Error('Toggle on at least 1 attention head before running analysis.');
      }
      const result = analyse(
        q,
        layer.data.corpus.filter((c: any) => c.author !== actor),
        selected,
        b.query ? '' : layer.data.contribution.kind
      );
      return void res.json(
        l.append('run', actor, {
          layer: layer.id,
          query: q,
          mode: b.query ? 'manual' : 'automatic',
          selectedHeads: selected,
          result,
        })
      );
    }

    if (b.action === 'decline') return void res.json(l.append('decline', actor, { layer: b.layer }));
    throw Error('Unknown action');
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});
