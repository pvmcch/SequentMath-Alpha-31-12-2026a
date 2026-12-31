import type { ReasoningLens, ReasoningNotebook, ReasoningStageId } from '../types';

export interface ReasoningStageMeta {
  id: ReasoningStageId;
  order: number;
  title: string;
  shortTitle: string;
  summary: string;
  checklist: string[];
  placeholder: string;
}

export const REASONING_STAGES: ReasoningStageMeta[] = [
  {
    id: 'orientation',
    order: 1,
    title: 'Immediate Orientation & Parsing',
    shortTitle: 'Orientation',
    summary: 'Restate every quantifier, hypothesis, and boundary condition. Hunt immediately for degenerate cases or cheap counterexamples.',
    checklist: [
      'Verify quantifiers, uniformity constants, and implicit domain assumptions',
      'Check degenerate cases (small primes, n = 0, 1, empty set, non-compactness, char p)',
      'Ask explicitly: is the statement even true as written?',
    ],
    placeholder: 'Restate the target bound in your own words. Check boundary cases (e.g., p = 2, 3, 5, reducible S, non-symmetric generators)...',
  },
  {
    id: 'toy_cases',
    order: 2,
    title: 'Toy Cases & Pattern Extraction',
    shortTitle: 'Toy Cases',
    summary: 'Test small, concrete, or stripped-down models. Record what breaks and which invariant appears to survive.',
    checklist: [
      'Evaluate small finite instances or linearized/abelianized models',
      'Test under a strong temporary hypothesis (e.g., exact girth, symmetric probability measure)',
      'Isolate what breaks when the extra assumption is removed',
    ],
    placeholder: 'Test p = 5, 7, 11 or dihedral/abelian subgroups. Note which spectral/growth invariants survive...',
  },
  {
    id: 'translation',
    order: 3,
    title: 'Structural Translation & Analogy',
    shortTitle: 'Translation',
    summary: 'Compare 2–3 competing lines of attack across mathematical lenses before committing.',
    checklist: [
      'Translate into adjacent frameworks (spectral theory, additive combinatorics, representation theory)',
      'List 2–3 distinct strategies with required machinery',
      'State likely failure modes for each strategy before choosing one',
    ],
    placeholder: 'Compare Route A (Bourgain–Gamburd + Helfgott) vs. Route B (Selberg/automorphic) vs. Route C (elementary Cheeger)...',
  },
  {
    id: 'literature',
    order: 4,
    title: 'Prior Art & Literature Triage',
    shortTitle: 'Prior Art',
    summary: 'Separate verified citations from folklore needing arXiv, zbMATH, MathSciNet, or Mathlib checks. Flag barrier results.',
    checklist: [
      'Tag what is proven in literature vs. needs exact theorem/constant lookup',
      'Check Mathlib availability and commit assumptions',
      'Document known barrier results that rule out naive proofs',
    ],
    placeholder: 'List exact papers/lemmas, mark unverified constants with [NEEDS CHECK], and note barriers...',
  },
  {
    id: 'friction',
    order: 5,
    title: 'Exploratory Attempt & Honest Friction',
    shortTitle: 'Friction Log',
    summary: 'Push the chosen route forward step by step. Log reversed inequalities, unjustified limit swaps, weak hypotheses, or pivots.',
    checklist: [
      'Record exact points where an inequality flips or a constant explodes',
      'Flag unjustified swaps, hidden circularities, or missing measurability/finiteness',
      'Diagnose why a stall occurred before weakening the goal or pivoting',
    ],
    placeholder: 'Walk step by step through the L²-flattening step. Mark every unverified bound with [UNVERIFIED]...',
  },
  {
    id: 'subgoals',
    order: 6,
    title: 'Subgoal Decomposition & Verification Checks',
    shortTitle: 'Subgoals',
    summary: 'Isolate bottlenecks into crisp candidate lemmas with concrete sanity checks (numeric, edge case, dual, or Lean signature).',
    checklist: [
      'State self-contained candidate lemmas with explicit hypotheses',
      'Attach the sharpest sanity check to each lemma (numeric, edge case, formalization)',
      'Promote ready lemmas or dead ends directly to the Proof Mind Map',
    ],
    placeholder: 'List candidate lemmas (one per line starting with [CONJECTURE] or [NEEDS CHECK]) with sanity checks...',
  },
  {
    id: 'handoff',
    order: 7,
    title: 'Collaborative Handoff Notes',
    shortTitle: 'Handoff',
    summary: 'Distill what is solid, the exact blocking gap, targeted teammate questions, and the next concrete experiment or Lean check.',
    checklist: [
      'Clearly distinguish solid results from unverified heuristics',
      'Direct questions to specialists (literature, compute, formalization, audit)',
      'Specify one concrete next step the team can run immediately',
    ],
    placeholder: 'Optional narrative context supplementing the structured handoff brief below...',
  },
];

export const REASONING_LENSES: Array<{ id: ReasoningLens; label: string; focus: string }> = [
  { id: 'algebraist', label: 'Algebraist', focus: 'Subgroup lattice, representations, invariants, characteristic p' },
  { id: 'analyst', label: 'Analyst', focus: 'Spectral bounds, operator norms, L² flattening, asymptotic constants' },
  { id: 'probabilist', label: 'Probabilist', focus: 'Random walks, mixing times, convolution entropy, return probabilities' },
  { id: 'combinatorialist', label: 'Combinatorialist', focus: 'Additive/multiplicative growth, triple products, BSG energy' },
  { id: 'geometric_topologist', label: 'Geometric Topologist', focus: 'Girth, expansion, Cayley geometry, Bruhat–Tits / hyperbolic analogs' },
  { id: 'formalist', label: 'Formalist', focus: 'Lean 4 typing, Mathlib coverage, decidability, explicit finiteness' },
];

export const EPISTEMIC_MARKERS = [
  { tag: '[UNVERIFIED]', label: 'Unverified', tone: 'amber' as const, desc: 'Step assumed or sketched without proof check' },
  { tag: '[CONJECTURE]', label: 'Conjecture', tone: 'blue' as const, desc: 'Candidate claim requiring proof or counterexample' },
  { tag: '[NEEDS CHECK]', label: 'Needs Check', tone: 'rose' as const, desc: 'Constant, citation, edge case, or Lean signature to verify' },
] as const;

export type MarkerTag = (typeof EPISTEMIC_MARKERS)[number]['tag'];

export const HAND_WAVING_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'clearly', regex: /\bclearly\b/gi },
  { label: 'obviously', regex: /\bobviously\b/gi },
  { label: 'it follows easily', regex: /\bit follows easily\b/gi },
  { label: 'easily seen', regex: /\beasily seen\b/gi },
  { label: 'trivially', regex: /\btrivially\b/gi },
  { label: 'straightforwardly', regex: /\bstraightforwardly\b/gi },
  { label: 'of course', regex: /\bof course\b/gi },
  { label: 'without loss of generality', regex: /\bwithout loss of generality\b/gi },
  { label: 'wlog', regex: /\bwlog\b/gi },
];

export interface ExtractedMarker {
  stageId: ReasoningStageId;
  stageOrder: number;
  stageTitle: string;
  tag: MarkerTag;
  excerpt: string;
}

export interface HandWaveWarning {
  stageId: ReasoningStageId;
  stageOrder: number;
  stageTitle: string;
  phrase: string;
  excerpt: string;
}

export interface EpistemicAudit {
  completedStages: number;
  totalStages: number;
  markers: ExtractedMarker[];
  counts: {
    unverified: number;
    conjecture: number;
    needsCheck: number;
  };
  warnings: HandWaveWarning[];
}

function excerptAround(text: string, index: number, length: number): string {
  const lineStart = text.lastIndexOf('\n', index);
  const lineEnd = text.indexOf('\n', index + length);
  const start = lineStart === -1 ? 0 : lineStart + 1;
  const end = lineEnd === -1 ? text.length : lineEnd;
  const line = text.slice(start, end).replace(/^[-*•\s]+/, '').trim();
  return line.length > 180 ? `${line.slice(0, 177)}…` : line;
}

export function auditReasoningNotebook(notebook: ReasoningNotebook): EpistemicAudit {
  const markers: ExtractedMarker[] = [];
  const warnings: HandWaveWarning[] = [];
  let completedStages = 0;

  for (const stage of REASONING_STAGES) {
    const entry = notebook.stages[stage.id];
    const text = stage.id === 'handoff'
      ? [
          entry?.content ?? '',
          notebook.handoff.solid,
          notebook.handoff.bottleneck,
          notebook.handoff.questions,
          notebook.handoff.nextStep,
        ].filter(Boolean).join('\n')
      : entry?.content ?? '';

    if (text.trim().length >= 30) {
      completedStages += 1;
    }

    const lines = text.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.replace(/^[-*•\s]+/, '').trim();
      if (!line) continue;
      for (const m of EPISTEMIC_MARKERS) {
        if (line.includes(m.tag)) {
          markers.push({
            stageId: stage.id,
            stageOrder: stage.order,
            stageTitle: stage.shortTitle,
            tag: m.tag,
            excerpt: line.length > 180 ? `${line.slice(0, 177)}…` : line,
          });
        }
      }
    }

    for (const p of HAND_WAVING_PATTERNS) {
      p.regex.lastIndex = 0;
      const match = p.regex.exec(text);
      if (match) {
        warnings.push({
          stageId: stage.id,
          stageOrder: stage.order,
          stageTitle: stage.shortTitle,
          phrase: match[0],
          excerpt: excerptAround(text, match.index, match[0].length),
        });
      }
    }
  }

  const counts = {
    unverified: markers.filter((m) => m.tag === '[UNVERIFIED]').length,
    conjecture: markers.filter((m) => m.tag === '[CONJECTURE]').length,
    needsCheck: markers.filter((m) => m.tag === '[NEEDS CHECK]').length,
  };

  return {
    completedStages,
    totalStages: REASONING_STAGES.length,
    markers,
    counts,
    warnings,
  };
}

export function formatNotebookAsMarkdown(
  notebook: ReasoningNotebook,
  projectCode: string,
  targetNodeCode?: string
): string {
  const lensLabel = REASONING_LENSES.find((l) => l.id === notebook.lens)?.label ?? notebook.lens;
  const audit = auditReasoningNotebook(notebook);
  const parts: string[] = [
    `# ${notebook.title}`,
    `**Project:** ${projectCode}${targetNodeCode ? ` · **Linked Node:** ${targetNodeCode}` : ''} · **Primary Lens:** ${lensLabel}`,
    `**Epistemic Audit:** ${audit.completedStages}/${audit.totalStages} stages populated · ${audit.counts.unverified} [UNVERIFIED] · ${audit.counts.conjecture} [CONJECTURE] · ${audit.counts.needsCheck} [NEEDS CHECK] · ${audit.warnings.length} hand-waving warning(s)`,
    '',
    `**Problem Statement:** ${notebook.problemStatement}`,
    `**Team Context:** ${notebook.teamContext || 'None recorded.'}`,
    '',
  ];

  for (const stage of REASONING_STAGES) {
    parts.push(`## ${stage.order}. ${stage.title}`);
    const body = notebook.stages[stage.id]?.content?.trim();
    if (body) {
      parts.push(body);
    }
    if (stage.id === 'handoff') {
      parts.push(
        '',
        `- **What appears solid:** ${notebook.handoff.solid || '_Pending_'}`,
        `- **Exact open gap / bottleneck:** ${notebook.handoff.bottleneck || '_Pending_'}`,
        `- **Questions for teammates:** ${notebook.handoff.questions || '_Pending_'}`,
        `- **Next concrete step:** ${notebook.handoff.nextStep || '_Pending_'}`
      );
    } else if (!body) {
      parts.push('_Not yet populated._');
    }
    parts.push('');
  }

  return parts.join('\n').trim();
}
