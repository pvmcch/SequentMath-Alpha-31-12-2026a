import fs from 'node:fs';
import crypto from 'node:crypto';

export const MAX_SELECTED_HEADS = 5;

export const headTiers = [
  {
    id: 'essential',
    label: 'Essential',
    subtitle: 'Direct reasons for two people to talk',
    ranks: [1, 6],
  },
  {
    id: 'high',
    label: 'High',
    subtitle: 'Strong mathematical connections',
    ranks: [7, 14],
  },
  {
    id: 'useful',
    label: 'Useful in some problems',
    subtitle: 'Contextual structural signals',
    ranks: [15, 22],
  },
  {
    id: 'specialist',
    label: 'Specialist or supporting',
    subtitle: 'Domain-specific and lexical signals',
    ranks: [23, 30],
  },
];

export const headMetadata = [
  // Essential: direct reasons for two people to talk
  { rank: 1, name: 'Proof dependency', tier: 'essential', description: "One person's result is needed by another" },
  { rank: 2, name: 'Proof obligation', tier: 'essential', description: 'An open gap someone else may be able to fill' },
  { rank: 3, name: 'Semantic and equivalence', tier: 'essential', description: 'The same idea worded differently' },
  { rank: 4, name: 'Failed approaches', tier: 'essential', description: 'A dead end another person can avoid or repair' },
  { rank: 5, name: 'Counterexamples', tier: 'essential', description: "One finding undermines another's claim" },
  { rank: 6, name: 'Proof state', tier: 'essential', description: 'People facing the same or adjacent goals' },
  // High: strong mathematical connections
  { rank: 7, name: 'Assumptions', tier: 'high', description: 'Shared or conflicting hypotheses' },
  { rank: 8, name: 'Concepts', tier: 'high', description: 'Work on the same objects and definitions' },
  { rank: 9, name: 'Proof strategy', tier: 'high', description: 'A common plan of attack' },
  { rank: 10, name: 'Generalisation', tier: 'high', description: 'One result is a special case of another' },
  { rank: 11, name: 'Inference and tactics', tier: 'high', description: 'A technique that transfers' },
  { rank: 12, name: 'Analogy and abstraction', tier: 'high', description: 'Similar structure in different areas' },
  { rank: 13, name: 'Researcher expertise', tier: 'high', description: 'Who is likely to be able to help' },
  { rank: 14, name: 'Verification status', tier: 'high', description: 'What is safe to build on or needs checking' },
  // Useful in some problems
  { rank: 15, name: 'Literature', tier: 'useful', description: 'Shared theorems or references' },
  { rank: 16, name: 'Invariants', tier: 'useful', description: 'Common preserved quantities' },
  { rank: 17, name: 'Morphisms', tier: 'useful', description: 'Maps connecting different objects' },
  { rank: 18, name: 'Domain and constraints', tier: 'useful', description: 'Overlapping or incompatible conditions' },
  { rank: 19, name: 'Quantifier and scope', tier: 'useful', description: 'Differences between "for all" and "there exists"' },
  { rank: 20, name: 'Formal logic', tier: 'useful', description: 'Related implications and equivalences' },
  { rank: 21, name: 'Symmetries', tier: 'useful', description: 'Reductions that two problems share' },
  { rank: 22, name: 'Numerical evidence', tier: 'useful', description: 'Experiments that support or challenge a conjecture' },
  // Specialist or supporting
  { rank: 23, name: 'Algebra and categories', tier: 'specialist', description: 'Shared algebraic structures' },
  { rank: 24, name: 'Geometry and topology', tier: 'specialist', description: 'Shared spatial structures' },
  { rank: 25, name: 'Functional basis', tier: 'specialist', description: 'Common expansions, such as Fourier' },
  { rank: 26, name: 'Type theory', tier: 'specialist', description: 'Compatible formal definitions' },
  { rank: 27, name: 'Temporal state', tier: 'specialist', description: 'Which work is recent or superseded' },
  { rank: 28, name: 'Graph and tree', tier: 'specialist', description: 'Similar operators and brackets' },
  { rank: 29, name: 'Token and sequence', tier: 'specialist', description: 'Repeated words and symbols' },
  { rank: 30, name: 'Canonical markup', tier: 'specialist', description: 'Identical text once spaces are removed' },
];

export const heads = headMetadata.map((h) => h.name);

const vocabByName = {
  'Proof dependency': 'depends prerequisite lemma',
  'Proof obligation': 'goal obligation lemma unresolved',
  'Failed approaches': 'failed obstruction impossible',
  'Counterexamples': 'counterexample false contradict',
  'Proof state': 'goal hypothesis proof',
  'Assumptions': 'assume hypothesis given',
  'Concepts': 'definition concept',
  'Proof strategy': 'strategy contradiction induction cover',
  'Generalisation': 'generalisation special case stronger',
  'Inference and tactics': 'induction contradiction rewrite tactic',
  'Analogy and abstraction': 'analogy analogous abstraction',
  'Researcher expertise': 'expertise researcher specialty',
  'Verification status': 'verified conjectured reviewed',
  'Literature': 'literature theorem reference',
  'Invariants': 'invariant preserved',
  'Morphisms': 'morphism isomorphism map',
  'Domain and constraints': 'domain constraint boundary',
  'Quantifier and scope': 'forall exists every some',
  'Formal logic': 'implies iff therefore proposition',
  'Symmetries': 'symmetry action transformation',
  'Numerical evidence': 'numerical experiment computation',
  'Algebra and categories': 'group ring category functor',
  'Geometry and topology': 'metric compact topology geometry',
  'Functional basis': 'basis fourier expansion',
  'Type theory': 'type function set',
  'Temporal state': 'iteration recent revised',
};

const tokens = (s) => String(s).toLowerCase().match(/[\p{L}\p{N}_]+|[^\s]/gu) || [];

export function validateSelectedHeads(indices) {
  const unique = [
    ...new Set(
      (Array.isArray(indices) ? indices : []).filter(
        (x) => Number.isInteger(x) && Number(x) >= 0 && Number(x) < heads.length
      )
    ),
  ].sort((a, b) => a - b);
  if (unique.length > MAX_SELECTED_HEADS) {
    throw Error(`A maximum of ${MAX_SELECTED_HEADS} attention heads may be selected at a time.`);
  }
  return unique;
}

export function representation(h, c) {
  const name = heads[h];
  const t = tokens(c.text);
  if (name === 'Token and sequence') return t;
  if (name === 'Graph and tree') return t.filter((x) => /[+*/^=()−-]/.test(x));
  if (name === 'Semantic and equivalence') {
    return t.map(
      (x) =>
        ({ converges: 'convergence', convergent: 'convergence', sequences: 'sequence', compactness: 'compact' }[x] ||
          x)
    );
  }
  if (name === 'Canonical markup') return [String(c.text).replace(/\s+/g, '')];
  const words = (vocabByName[name] || '').split(' ').filter(Boolean);
  return [
    ...new Set([
      ...t.filter((x) => words.includes(x)),
      ...(c.kind === name && c.matchKind === c.kind ? [c.kind] : []),
    ]),
  ];
}

export function analyse(q, corpus, selected = heads.slice(0, MAX_SELECTED_HEADS).map((_, i) => i), queryKind = '') {
  return selected.map((h) => {
    const a = representation(h, { text: q, kind: queryKind, matchKind: queryKind });
    const matches = corpus
      .map((c) => {
        const b = representation(h, { ...c, matchKind: queryKind });
        const overlap = [...new Set(a)].filter((x) => b.includes(x));
        return {
          source: c,
          features: b,
          score: overlap.length / Math.max(1, new Set([...a, ...b]).size),
          overlap,
        };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
    const total = matches.reduce((s, m) => s + Math.exp(m.score), 0);
    return {
      head: h,
      method: 'local heuristic retrieval; not neural or proof verification',
      matches: matches.map((m) => ({
        ...m,
        weight: Math.exp(m.score) / total,
        key: `${m.source.author}: ${m.source.text}`,
        value: `Candidate relevance: shared features ${m.overlap.join(', ')}. Review source assumptions and applicability before use.`,
      })),
    };
  });
}

export function ledger(file, keyHex) {
  const key = Buffer.from(keyHex || '', 'hex');
  if (key.length !== 32) throw Error('Configure SEQUENT_LEDGER_KEY');
  const mac = (s) => crypto.createHmac('sha256', key).update(s).digest('hex');
  function read() {
    let prev = 'genesis';
    return (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean) : []).map(
      (line, i) => {
        const { digest, ...body } = JSON.parse(line);
        if (body.prev !== prev || body.seq !== i + 1 || mac(JSON.stringify(body)) !== digest)
          throw Error('Attention ledger integrity failure');
        prev = digest;
        const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(body.iv, 'hex'));
        d.setAuthTag(Buffer.from(body.tag, 'hex'));
        return {
          ...body,
          digest,
          data: JSON.parse(Buffer.concat([d.update(Buffer.from(body.payload, 'base64')), d.final()]).toString()),
        };
      }
    );
  }
  function append(type, actor, data) {
    const rows = read();
    const iv = crypto.randomBytes(12),
      c = crypto.createCipheriv('aes-256-gcm', key, iv);
    const payload = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
    const body = {
      seq: rows.length + 1,
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      type,
      actor,
      prev: rows.at(-1)?.digest || 'genesis',
      iv: iv.toString('hex'),
      tag: c.getAuthTag().toString('hex'),
      payload: payload.toString('base64'),
    };
    const digest = mac(JSON.stringify(body));
    const fd = fs.openSync(file, 'a', 0o600);
    try {
      fs.writeSync(fd, JSON.stringify({ ...body, digest }) + '\n');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    return { ...body, digest, data };
  }
  return { read, append };
}
