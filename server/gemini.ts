import { modelCall } from './governance.mjs';
import type { ActiveProject, ProofNode, RagResultItem } from '../src/types';

export async function runRagSynthesis(params: {
  query: string;
  mode: 'premise_lookup' | 'cross_domain_analogy' | 'gap_critique';
  project: ActiveProject;
  retrieved: RagResultItem[];
}): Promise<{
  synthesis: string;
  crossDomainAnalogies: string[];
  suggestedNextChecks: string[];
}> {


  const contextLines = params.retrieved
    .map(
      (r, idx) =>
        `[${idx + 1}] (${r.doc.source} · ${r.doc.refId} · sim=${r.similarity.toFixed(3)}) ${r.doc.title}: ${r.doc.snippet} Formula/API: ${r.doc.leanOrTex}`
    )
    .join('\n');

  const modeGuidance =
    params.mode === 'premise_lookup'
      ? 'Focus on concrete Mathlib APIs, hypotheses, and exact lemma preconditions a human mathematician must manually verify.'
      : params.mode === 'cross_domain_analogy'
        ? 'Surface unexpected structural analogies across spectral theory, additive combinatorics, arithmetic geometry, and representation theory. Emphasize where analogies break down.'
        : 'Identify retrieval gaps, missing Lean 4 formalization prerequisites, potential counterexample traps, or dead ends to avoid.';

  const systemInstruction = `You are a rigorous mathematical research partner assisting human mathematicians inside Sequent.
Do NOT claim to automate away original proof discovery or output fabricated theorem proofs.
Act as a high-leverage cognitive partner: cite ONLY the retrieved references accurately by their refId, flag missing assumptions honestly, and propose concrete manual verification checks in Lean 4 / Mathlib.
Keep the synthesis concise, mathematically precise, and free of fluff.
${modeGuidance}`;

  const input = `Active Locked Project: ${params.project.title}
Target Bound: ${params.project.targetBound}
Lean Version: ${params.project.leanVersion} · Mathlib commit ${params.project.mathlibCommit}

Mathematician Query (${params.mode}):
${params.query}

Retrieved RAG Vector Corpus Matches:
${contextLines}

Respond with JSON matching the schema.`;

  const text = (await modelCall('rag', input, systemInstruction + ' Return JSON with synthesis, crossDomainAnalogies and suggestedNextChecks.')).trim().replace(/^```(?:json)?\s*|\s*```$/g,'');
  if (!text) {
    throw new Error('Model returned an empty response for RAG synthesis.');
  }

  return JSON.parse(text) as {
    synthesis: string;
    crossDomainAnalogies: string[];
    suggestedNextChecks: string[];
  };
}

export async function generateStatusSummaryDraft(params: {
  project: ActiveProject;
  nodes: ProofNode[];
  recentAuditSummaries: string[];
}): Promise<string> {


  const verified = params.nodes.filter((n) => n.status === 'verified').map((n) => `${n.code} ${n.label}`);
  const conjectured = params.nodes.filter((n) => n.status === 'conjectured').map((n) => `${n.code} ${n.label}`);
  const blocked = params.nodes.filter((n) => n.status === 'blocked').map((n) => `${n.code} ${n.label}`);

  const output = await modelCall('summary', JSON.stringify({project:params.project,verified,conjectured,blocked,recentAuditSummaries:params.recentAuditSummaries}), 'Draft a factual milestone summary; distinguish verified and unverified results.');
  if (!output) {
    throw new Error('Model returned an empty status summary draft.');
  }
  return output;
}

export async function runReasoningStageDraft(params: {
  stageId: string;
  stageTitle: string;
  stageSummary: string;
  lens: string;
  problemStatement: string;
  teamContext: string;
  existingContent: string;
  project: ActiveProject;
  retrieved: RagResultItem[];
}): Promise<string> {
  const contextLines = params.retrieved
    .map(
      (r, idx) =>
        `[${idx + 1}] (${r.doc.source} · ${r.doc.refId} · sim=${r.similarity.toFixed(3)}) ${r.doc.title}: ${r.doc.snippet}`
    )
    .join('\n');

  const systemInstruction = `You are a senior research mathematician collaborating within a multidisciplinary team.
Think out loud authentically to document internal chain of thought for collaborators. Do NOT skip straight to a polished textbook proof.
Expose heuristic, exploratory, and self-critical reasoning—including dead ends, sanity checks, and explicit handoffs.
STRICT DISCIPLINE:
- Never use hand-waving phrases such as "clearly", "obviously", "it follows easily", "trivially", or "straightforwardly".
- Explicitly tag every unverified step with [UNVERIFIED], candidate claim with [CONJECTURE], and constant/citation/edge-case lookup with [NEEDS CHECK].
- Cite ONLY the retrieved references below when referencing prior art; flag anything else as [NEEDS CHECK].
- Return plain Markdown bullet points ready to insert into Stage "${params.stageTitle}" (no outer title heading).`;

  const input = `Active Project: ${params.project.title} (${params.project.code})
Target Bound: ${params.project.targetBound}
Primary Lens: ${params.lens}
Stage Focus: ${params.stageTitle} — ${params.stageSummary}

Problem Statement:
${params.problemStatement}

Current Team Context / Partial Results:
${params.teamContext || 'None specified.'}

Existing Draft in This Stage:
${params.existingContent || '(empty)'}

Retrieved Vector Corpus Matches:
${contextLines || '(none)'}`;

  const output = (await modelCall('rag', input, systemInstruction)).trim();
  if (!output) {
    throw new Error('Model returned an empty reasoning stage draft.');
  }
  return output;
}

export async function runCotSummaryDraft(params: {
  nodeCode: string;
  nodeLabel: string;
  nodeStatus: string;
  nodeNotes: string;
  leanSignature: string;
  reasoningSnippets: string[];
  linkedMessages: string[];
  sharedVoiceNotes: string[];
}): Promise<
  Array<{
    section: 'current_focus' | 'what_holds' | 'dead_ends' | 'open_bottleneck' | 'needs_from_team';
    tag?: 'SOLID' | 'DEAD_END' | 'NEEDS_CHECK' | 'DISPUTED';
    text: string;
  }>
> {
  const systemInstruction = `You are drafting a concise, structured Chain-of-Thought summary for human mathematicians in SequentMath.
Preserve uncertainty rigorously. Do NOT claim unverified steps are proven.
Allowed sections: "current_focus", "what_holds", "dead_ends", "open_bottleneck", "needs_from_team".
Allowed tags: "SOLID", "DEAD_END", "NEEDS_CHECK", "DISPUTED".
Return ONLY a valid JSON array of objects: [{ "section": "...", "tag": "...", "text": "..." }].
Keep bullets short, factual, grounded strictly in the provided node context, and free of any audio URLs or unverified speculation.`;

  const input = JSON.stringify({
    node: `${params.nodeCode}: ${params.nodeLabel}`,
    status: params.nodeStatus,
    notes: params.nodeNotes,
    leanSignature: params.leanSignature,
    reasoningSnippets: params.reasoningSnippets.slice(0, 12),
    linkedMessages: params.linkedMessages.slice(0, 12),
    sharedVoiceNotes: params.sharedVoiceNotes.slice(0, 12),
  });

  const raw = (await modelCall('summary', input, systemInstruction))
    .trim()
    .replace(/^```(?:json)?\s*|\s*```$/g, '');
  if (!raw) {
    throw new Error('Model returned an empty CoT summary draft.');
  }
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Model draft did not return a JSON array of bullets.');
  }
  return parsed;
}
