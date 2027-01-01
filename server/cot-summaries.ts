import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CoTBullet, CoTSection, CoTStatusTag, NodeCoTSummary, ProofNode } from '../src/types';
import { redactExpletives } from '../src/lib/expletiveFilter';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const SUMMARIES_PATH = path.resolve(DATA_DIR, 'cot-summaries.json');

const VALID_SECTIONS = new Set<CoTSection>([
  'current_focus',
  'what_holds',
  'dead_ends',
  'open_bottleneck',
  'needs_from_team',
]);

const VALID_TAGS = new Set<CoTStatusTag>(['SOLID', 'DEAD_END', 'NEEDS_CHECK', 'DISPUTED']);

/**
 * Deterministically redacts expletives and strips any accidental private audio URLs
 * or internal archive paths before any text can ever be stored in a CoT summary.
 */
export function sanitizeCoTText(raw: string): string {
  const withoutAudioUrls = raw
    .replace(/\/api\/voice-notes\/[a-zA-Z0-9_-]+\/audio/gi, '[audio-removed]')
    .replace(/server\/data\/voice-archive\/[^\s]*/gi, '[audio-removed]');
  return redactExpletives(withoutAudioUrls).text.trim();
}

function buildSeedSummaries(nodes: ProofNode[]): Record<string, NodeCoTSummary> {
  const seeded: Record<string, NodeCoTSummary> = {};
  const now = new Date().toISOString();

  for (const node of nodes.slice(0, 4)) {
    const bullets: CoTBullet[] = [];
    if (node.notes?.trim()) {
      const tag: CoTStatusTag =
        node.status === 'verified'
          ? 'SOLID'
          : node.type === 'dead_end'
            ? 'DEAD_END'
            : node.status === 'blocked'
              ? 'DISPUTED'
              : 'NEEDS_CHECK';
      const section: CoTSection =
        node.status === 'verified'
          ? 'what_holds'
          : node.type === 'dead_end'
            ? 'dead_ends'
            : node.status === 'blocked'
              ? 'open_bottleneck'
              : 'current_focus';
      bullets.push({
        id: `cot-seed-${node.id}-1`,
        section,
        tag,
        text: sanitizeCoTText(node.notes.slice(0, 260)),
        updatedBy: node.ownerId,
        updatedAt: node.updatedAt || now,
      });
    }
    if (node.priorArtRefs.length > 0) {
      bullets.push({
        id: `cot-seed-${node.id}-2`,
        section: 'needs_from_team',
        tag: 'NEEDS_CHECK',
        text: `Verify exact hypothesis alignment with ${node.priorArtRefs.join(', ')}.`,
        updatedBy: node.ownerId,
        updatedAt: node.updatedAt || now,
      });
    }
    if (bullets.length > 0) {
      seeded[node.id] = {
        nodeId: node.id,
        workstreamId: node.code || node.id,
        bullets,
        updatedAt: node.updatedAt || now,
        updatedBy: node.ownerId,
        activityCountAtLastUpdate: 0,
        generatedBy: 'human',
      };
    }
  }
  return seeded;
}

export function loadCoTSummaries(seedNodes: ProofNode[] = []): Record<string, NodeCoTSummary> {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(SUMMARIES_PATH)) {
    const initial = buildSeedSummaries(seedNodes);
    saveCoTSummaries(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(SUMMARIES_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, NodeCoTSummary>;
    }
  } catch {
    // fallback to seed
  }
  const initial = buildSeedSummaries(seedNodes);
  saveCoTSummaries(initial);
  return initial;
}

export function saveCoTSummaries(map: Record<string, NodeCoTSummary>): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${SUMMARIES_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(map, null, 2), 'utf-8');
  fs.renameSync(tmpPath, SUMMARIES_PATH);
}

export function normalizeBullets(
  rawBullets: Array<{
    id?: string;
    section: string;
    tag?: string;
    text: string;
    sourceVoiceNoteId?: string;
  }>,
  actorId: string
): CoTBullet[] {
  const now = new Date().toISOString();
  const clean: CoTBullet[] = [];
  for (const b of rawBullets) {
    const text = sanitizeCoTText(String(b.text ?? ''));
    if (!text) continue;
    const section: CoTSection = VALID_SECTIONS.has(b.section as CoTSection)
      ? (b.section as CoTSection)
      : 'current_focus';
    const tag: CoTStatusTag | undefined =
      b.tag && VALID_TAGS.has(b.tag as CoTStatusTag) ? (b.tag as CoTStatusTag) : undefined;
    clean.push({
      id:
        b.id && /^[a-zA-Z0-9_-]{4,80}$/.test(b.id)
          ? b.id
          : `cotb_${crypto.randomBytes(6).toString('hex')}`,
      section,
      ...(tag ? { tag } : {}),
      text: text.slice(0, 1200),
      ...(b.sourceVoiceNoteId && /^[a-zA-Z0-9_-]{6,80}$/.test(b.sourceVoiceNoteId)
        ? { sourceVoiceNoteId: b.sourceVoiceNoteId }
        : {}),
      updatedBy: actorId,
      updatedAt: now,
    });
  }
  return clean;
}

export function upsertNodeCoTSummary(params: {
  seedNodes: ProofNode[];
  nodeId: string;
  workstreamId: string;
  bullets: CoTBullet[];
  actorId: string;
  activityCountAtLastUpdate: number;
  generatedBy: 'human' | 'llm_confirmed';
}): NodeCoTSummary {
  const all = loadCoTSummaries(params.seedNodes);
  const record: NodeCoTSummary = {
    nodeId: params.nodeId,
    workstreamId: params.workstreamId,
    bullets: params.bullets,
    updatedAt: new Date().toISOString(),
    updatedBy: params.actorId,
    activityCountAtLastUpdate: params.activityCountAtLastUpdate,
    generatedBy: params.generatedBy,
  };
  all[params.nodeId] = record;
  saveCoTSummaries(all);
  return record;
}

export function appendVoiceBulletToCoTSummary(params: {
  seedNodes: ProofNode[];
  nodeId: string;
  workstreamId: string;
  section: CoTSection;
  tag?: CoTStatusTag;
  text: string;
  sourceVoiceNoteId: string;
  actorId: string;
  currentActivityCount: number;
}): NodeCoTSummary {
  const all = loadCoTSummaries(params.seedNodes);
  const now = new Date().toISOString();
  const safeText = sanitizeCoTText(params.text);
  if (!safeText) {
    throw new Error('Voice note transcript is empty after sanitization.');
  }

  const existing = all[params.nodeId];
  const newBullet: CoTBullet = {
    id: `cotb_${crypto.randomBytes(6).toString('hex')}`,
    section: VALID_SECTIONS.has(params.section) ? params.section : 'current_focus',
    ...(params.tag && VALID_TAGS.has(params.tag) ? { tag: params.tag } : {}),
    text: safeText.slice(0, 1200),
    sourceVoiceNoteId: params.sourceVoiceNoteId,
    updatedBy: params.actorId,
    updatedAt: now,
  };

  if (existing) {
    // Avoid duplicating the same voice note twice if re-clicked
    if (existing.bullets.some((b) => b.sourceVoiceNoteId === params.sourceVoiceNoteId)) {
      return existing;
    }
    const updated: NodeCoTSummary = {
      ...existing,
      bullets: [...existing.bullets, newBullet],
      updatedAt: now,
      updatedBy: params.actorId,
      // Keep staleness tracking accurate: if already synced, advance by 1 for this newly appended note
      activityCountAtLastUpdate:
        params.currentActivityCount <= existing.activityCountAtLastUpdate + 1
          ? params.currentActivityCount
          : existing.activityCountAtLastUpdate,
    };
    all[params.nodeId] = updated;
    saveCoTSummaries(all);
    return updated;
  }

  const created: NodeCoTSummary = {
    nodeId: params.nodeId,
    workstreamId: params.workstreamId,
    bullets: [newBullet],
    updatedAt: now,
    updatedBy: params.actorId,
    activityCountAtLastUpdate: params.currentActivityCount,
    generatedBy: 'human',
  };
  all[params.nodeId] = created;
  saveCoTSummaries(all);
  return created;
}
